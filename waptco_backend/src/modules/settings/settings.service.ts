import {
  ConflictException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isDeepStrictEqual } from 'node:util';
import { EntityManager, Repository } from 'typeorm';
import {
  createMediaDraft,
  consumeMediaDraft,
} from '../../common/storage/media-save-draft';
import { AppException } from '../../common/errors/app.exception';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { EnquirySettings } from '../enquiries/enquiry-integrations';
import { EnquiryTypeIdentity } from './entities/enquiry-type-identity.entity';
import {
  BRAND_FIELDS,
  BrandField,
  SettingsMediaService,
} from './settings-media.service';
import { SettingsEntity } from './entities/settings.entity';
import { missingArabic, validateSettings } from './settings.validation';
import type { SettingsBrandFilesDto } from './dto/settings-brand-files.dto';
@Injectable()
export class SettingsService implements EnquirySettings {
  private readonly logger = new Logger(SettingsService.name);
  constructor(
    @InjectRepository(SettingsEntity)
    private readonly settings: Repository<SettingsEntity>,
    private readonly media: SettingsMediaService,
    private readonly activity: ActivityLogService,
  ) {}
  private async current(): Promise<SettingsEntity> {
    const row = await this.settings.findOne({ where: { id: 1 } });
    if (!row)
      throw new ServiceUnavailableException('Settings migration required');
    return row;
  }
  async admin() {
    const row = await this.current();
    return {
      data: row.payload,
      updatedAt: row.updatedAt?.toISOString() ?? null,
      lastUpdatedAt: row.updatedAt?.toISOString() ?? null,
      missingArabic: missingArabic(row.payload),
    };
  }
  async publicSettings() {
    const row = await this.current();
    const { branding, contactInfo, socialLinks, footer, enquiryTypes } =
      row.payload;
    const year = new Intl.DateTimeFormat('en', {
      timeZone: 'Asia/Riyadh',
      year: 'numeric',
    }).format(new Date());
    return {
      branding,
      contactInfo,
      socialLinks,
      footer: {
        ...footer,
        copyright: {
          en: footer.copyright.en.replaceAll('{year}', year),
          ar: footer.copyright.ar.replaceAll('{year}', year),
        },
      },
      enquiryTypes,
    };
  }
  async publicContactSettings() {
    const row = await this.settings.createQueryBuilder('settings')
      .select("JSON_EXTRACT(settings.payload, '$.contactInfo')", 'contactInfo')
      .addSelect("JSON_EXTRACT(settings.payload, '$.enquiryTypes')", 'enquiryTypes')
      .where('settings.id = :id', { id: 1 })
      .getRawOne<{ contactInfo: unknown; enquiryTypes: unknown }>();
    if (!row) throw new ServiceUnavailableException('Settings migration required');
    const parse = (value: unknown): unknown => {
      if (typeof value !== 'string') return value;
      try { return JSON.parse(value) as unknown; } catch { throw new ServiceUnavailableException('Settings data unavailable'); }
    };
    return { contactInfo: parse(row.contactInfo), enquiryTypes: parse(row.enquiryTypes) };
  }
  async resolve(type: string, manager?: EntityManager) {
    const row = manager
      ? await manager
          .getRepository(SettingsEntity)
          .createQueryBuilder('settings')
          .setLock('pessimistic_write')
          .where('settings.id = :id', { id: 1 })
          .getOne()
      : await this.current();
    if (!row)
      throw new ServiceUnavailableException('Settings migration required');
    if (!row.updatedAt)
      throw new ServiceUnavailableException(
        'Settings must be saved before accepting enquiries',
      );
    const found = row.payload.enquiryTypes.find(
      (t) => t.id === type || t.slug === type,
    );
    return {
      allowed: !!found,
      recipients: row.payload.notifications.emails,
      typeId: found?.id,
      typeName: found?.name,
    };
  }
  async save(input: unknown, files: SettingsBrandFilesDto, actor: AdminEntity) {
    const original = await this.current();
    const uploaded = new Set(
      Object.keys(files).filter((k) => BRAND_FIELDS.includes(k as BrandField)),
    );
    const parsed = validateSettings(input, original.payload, uploaded);
    const prepared = new Map<BrandField, { data: Buffer; ext: string }>();
    for (const field of BRAND_FIELDS) {
      const file = files[field]?.[0];
      if (!file) continue;
      try {
        prepared.set(field, await this.media.prepare(field, file));
      } catch (error) {
        (parsed.errors[`branding.${field}`] ??= []).push(
          error instanceof Error &&
            (error.message.includes('pixels') ||
              error.message.includes('background') ||
              error.message.includes('larger'))
            ? error.message
            : 'Please choose an image file.',
        );
      }
    }
    if (Object.keys(parsed.errors).length)
      throw new AppException(
        'VALIDATION_ERROR',
        HttpStatus.BAD_REQUEST,
        parsed.errors,
      );
    if (!parsed.value)
      throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, {
        _form: ['Invalid settings'],
      });
    const payload = parsed.value;
    const created: string[] = [];
    let draft: string | undefined;
    let publishing = false;
    try {
      if (prepared.size) {
        draft = await this.settings.manager.transaction(async (manager) => {
          const row = await manager
            .getRepository(SettingsEntity)
            .createQueryBuilder('settings')
            .setLock('pessimistic_write')
            .where('settings.id = :id', { id: 1 })
            .getOne();
          if (!row)
            throw new ServiceUnavailableException(
              'Settings migration required',
            );
          if (
            JSON.stringify(row.payload) !== JSON.stringify(original.payload) ||
            row.updatedAt?.getTime() !== original.updatedAt?.getTime()
          )
            throw new ConflictException(
              'Settings changed; reload before saving',
            );
          return createMediaDraft(manager, 'settings', payload);
        });
      }
      for (const [field, file] of prepared) {
        let url: string;
        try {
          url = await this.media.write(file.data, file.ext);
        } catch {
          throw new ServiceUnavailableException(
            'Image storage failed; settings were not published.',
          );
        }
        created.push(url);
        payload.branding[field] = url;
      }
      publishing = true;
      const updated = await this.settings.manager.transaction(
        async (manager) => {
          const repo = manager.getRepository(SettingsEntity);
          const row = await repo
            .createQueryBuilder('settings')
            .setLock('pessimistic_write')
            .where('settings.id = :id', { id: 1 })
            .getOne();
          if (!row)
            throw new ServiceUnavailableException(
              'Settings migration required',
            );
          if (
            JSON.stringify(row.payload) !== JSON.stringify(original.payload) ||
            row.updatedAt?.getTime() !== original.updatedAt?.getTime()
          )
            throw new ConflictException(
              'Settings changed; reload before saving',
            );
          if (draft) await consumeMediaDraft(manager, draft);
          if (!draft && isDeepStrictEqual(row.payload, payload)) return row;
          const types = manager.getRepository(EnquiryTypeIdentity);
          const existingTypes = await types.find();
          const nextTypes = new Map(
            payload.enquiryTypes.map((type) => [type.id, type]),
          );
          for (const identity of existingTypes) {
            const next = nextTypes.get(identity.id);
            const nameEn = next?.name.en ?? identity.nameEn;
            const nameAr = next?.name.ar ?? identity.nameAr;
            const active = Boolean(next);
            if (
              identity.nameEn !== nameEn ||
              identity.nameAr !== nameAr ||
              identity.active !== active
            ) {
              identity.nameEn = nameEn;
              identity.nameAr = nameAr;
              identity.active = active;
              await types.save(identity);
            }
            if (next) nextTypes.delete(identity.id);
          }
          if (nextTypes.size)
            await types.save(
              [...nextTypes.values()].map((type) =>
                types.create({
                  id: type.id,
                  nameEn: type.name.en,
                  nameAr: type.name.ar,
                  active: true,
                }),
              ),
            );
          row.payload = payload;
          row.updatedAt = new Date(
            Math.max(Date.now(), (row.updatedAt?.getTime() ?? 0) + 1),
          );
          row.updatedById = actor.id;
          await repo.save(row);
          await this.activity.record(
            {
              type: 'content_updated',
              adminId: actor.id,
              adminName: actor.fullName,
              itemName: 'Settings',
            },
            manager,
          );
          return row;
        },
      );
      const remaining = new Set(
        Object.values(payload.branding).filter((x): x is string => !!x),
      );
      for (const old of Object.values(original.payload.branding))
        if (old && !remaining.has(old))
          await this.media
            .remove(old)
            .catch(() =>
              this.logger.warn('Could not delete an old settings image'),
            );
      return {
        data: updated.payload,
        updatedAt: updated.updatedAt?.toISOString() ?? null,
        lastUpdatedAt: updated.updatedAt?.toISOString() ?? null,
        missingArabic: missingArabic(updated.payload),
      };
    } catch (error) {
      if (publishing && created.length) {
        await this.settings.manager
          .transaction(async (manager) => {
            const row = await manager
              .getRepository(SettingsEntity)
              .createQueryBuilder('settings')
              .setLock('pessimistic_write')
              .where('settings.id = :id', { id: 1 })
              .getOne();
            if (!row)
              throw new Error(
                'Settings row missing during file reconciliation',
              );
            const referenced = new Set(Object.values(row.payload.branding));
            for (const url of created)
              if (!referenced.has(url)) await this.media.remove(url);
          })
          .catch(() =>
            this.logger.warn('Could not reconcile new settings images'),
          );
      } else if (!publishing)
        await Promise.all(
          created.map((url) =>
            this.media
              .remove(url)
              .catch(() =>
                this.logger.warn('Could not delete a staged settings image'),
              ),
          ),
        );
      if (draft)
        await this.settings.manager
          .transaction(async (manager) => {
            await manager.query('DELETE FROM media_save_drafts WHERE id = ?', [
              draft,
            ]);
          })
          .catch(() => this.logger.warn('Could not discard media save draft'));
      throw error;
    }
  }
  async typeOptions() {
    const row = await this.current();
    const types = this.settings.manager.getRepository(EnquiryTypeIdentity);
    const old = await types
      .createQueryBuilder('t')
      .where('t.active = :active', { active: false })
      .andWhere('EXISTS (SELECT 1 FROM enquiries e WHERE e.type_id = t.id)')
      .orderBy('t.nameEn', 'ASC')
      .getMany();
    const legacy = await this.settings.manager.query<Array<{ type: string }>>(
      'SELECT DISTINCT type FROM enquiries WHERE type_id IS NULL ORDER BY type',
    );
    return {
      current: row.payload.enquiryTypes,
      inactive: old.map((x) => ({
        id: x.id,
        name: { en: x.nameEn, ar: x.nameAr },
        label: `${x.nameEn} (removed type)`,
        removed: true,
      })),
      legacy: legacy.map((x) => ({
        id: 'legacy:' + x.type,
        name: { en: x.type, ar: null },
        label: `${x.type} (removed type)`,
        removed: true,
      })),
    };
  }
}
