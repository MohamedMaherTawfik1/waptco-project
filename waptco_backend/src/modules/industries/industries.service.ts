import {
  ConflictException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import path from 'path';
import { isDeepStrictEqual } from 'node:util';
import { EntityManager, In, Repository } from 'typeorm';
import { AppException } from '../../common/errors/app.exception';
import {
  consumeMediaDraft,
  createMediaDraft,
} from '../../common/storage/media-save-draft';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { SolutionsMediaService } from '../solutions/solutions-media.service';
import { missingSolutionArabic } from '../solutions/solutions.validation';
import { IndustryEntity } from './entities/industry.entity';
import {
  INDUSTRY_KEYS,
  IndustryKey,
  seedIndustries,
} from './industries.defaults';
import { validateIndustry } from './industries.validation';

@Injectable()
export class IndustriesService implements OnModuleInit {
  private readonly logger = new Logger(IndustriesService.name);
  constructor(
    @InjectRepository(IndustryEntity)
    private readonly repo: Repository<IndustryEntity>,
    private readonly media: SolutionsMediaService,
    private readonly activity: ActivityLogService,
  ) {}
  async onModuleInit() {
    await seedIndustries(this.repo.manager);
  }
  private key(value: string): IndustryKey {
    if (!(INDUSTRY_KEYS as readonly string[]).includes(value))
      throw new NotFoundException();
    return value as IndustryKey;
  }
  private view(row: IndustryEntity) {
    const key = this.key(row.key);
    let validationFields: Record<string, string | string[]> = {};
    try {
      validateIndustry(row.content, row.content.image, false);
    } catch (error) {
      if (error instanceof AppException) validationFields = error.fields ?? {};
      else throw error;
    }
    return {
      key,
      updatedAt: row.updatedAt?.toISOString() ?? null,
      lastUpdatedAt: row.updatedAt?.toISOString() ?? null,
      anchor: key,
      number: INDUSTRY_KEYS.indexOf(key) + 1,
      viewOnWebsite: `/en/industries/#${key}`,
      ...row.content,
      bulletsCount: row.content.bullets.length,
      highlightsCount: row.content.highlights.length,
      missingArabic: missingSolutionArabic(row.content),
      imageMissing: !row.content.image,
      validationFields,
    };
  }
  private async current(key: IndustryKey) {
    const row = await this.repo.findOne({ where: { key } });
    if (!row)
      throw new ServiceUnavailableException(
        'Industries initialization required',
      );
    return row;
  }
  async list() {
    const found = await this.repo.find({ where: { key: In([...INDUSTRY_KEYS]) } });
    const rows = INDUSTRY_KEYS.map((key) => {
      const row = found.find((item) => item.key === key);
      if (!row) throw new ServiceUnavailableException('Industries initialization required');
      return row;
    });
    return {
      data: rows.map((row) => this.view(row)),
      meta: {
        missingArabic: rows.reduce(
          (sum, row) => sum + missingSolutionArabic(row.content),
          0,
        ),
      },
    };
  }
  async get(raw: string) {
    return this.view(await this.current(this.key(raw)));
  }
  async dashboard() {
    return { missingArabic: (await this.list()).meta.missingArabic };
  }
  private async lock(manager: EntityManager, key: IndustryKey) {
    const row = await manager
      .getRepository(IndustryEntity)
      .createQueryBuilder('industry')
      .setLock('pessimistic_write')
      .where('industry.key = :key', { key })
      .getOne();
    if (!row)
      throw new ServiceUnavailableException(
        'Industries initialization required',
      );
    return row;
  }
  async save(
    rawKey: string,
    input: unknown,
    file: Express.Multer.File | undefined,
    actor: AdminEntity,
  ) {
    const key = this.key(rawKey),
      original = await this.current(key),
      snapshot = JSON.stringify(original.content);
    let content: ReturnType<typeof validateIndustry> | undefined;
    const fields: Record<string, string | string[]> = {};
    try {
      content = validateIndustry(input, original.content.image, !!file);
    } catch (error) {
      if (!(error instanceof AppException)) throw error;
      Object.assign(fields, error.fields);
    }
    let prepared: { data: Buffer; ext: string } | undefined;
    if (file)
      try {
        prepared = await this.media.prepare(file);
      } catch (error) {
        fields['industryDetails.image'] = [
          error instanceof Error &&
          error.message === 'Image is larger than 5 MB.'
            ? error.message
            : 'Please choose an image file.',
        ];
      }
    if (Object.keys(fields).length || !content)
      throw new AppException(
        'VALIDATION_ERROR',
        HttpStatus.BAD_REQUEST,
        fields,
      );
    content.imageName = file
      ? path.posix.basename(file.originalname.replace(/\\/g, '/')).slice(0, 255)
      : (original.content.imageName ?? null);
    let draft: string | undefined,
      image: string | undefined,
      publishing = false;
    const unchanged = (row: IndustryEntity) => {
      if (JSON.stringify(row.content) !== snapshot)
        throw new ConflictException('Industry changed; reload before saving');
    };
    try {
      if (prepared) {
        draft = await this.repo.manager.transaction(async (manager) => {
          unchanged(await this.lock(manager, key));
          return createMediaDraft(manager, 'industries', { key, content });
        });
        try {
          image = await this.media.write(prepared.data, prepared.ext);
        } catch {
          throw new ServiceUnavailableException(
            'Image storage failed; industry was not published.',
          );
        }
        content.image = image;
      }
      const savedContent = content;
      publishing = true;
      const result = await this.repo.manager.transaction(async (manager) => {
        const row = await this.lock(manager, key);
        unchanged(row);
        if (!draft && isDeepStrictEqual(row.content, savedContent))
          return this.view(row);
        if (draft) await consumeMediaDraft(manager, draft);
        row.content = savedContent;
        await manager.getRepository(IndustryEntity).save(row);
        await this.activity.record(
          {
            type: 'content_updated',
            adminId: actor.id,
            adminName: actor.fullName,
            itemName: savedContent.name.en,
            itemId: key,
          },
          manager,
        );
        return this.view(row);
      });
      if (image && original.content.image && original.content.image !== image)
        await this.media
          .remove(original.content.image)
          .catch(() =>
            this.logger.warn('Could not remove replaced industry image'),
          );
      return result;
    } catch (error) {
      if (image && publishing)
        await this.repo.manager
          .transaction(async (manager) => {
            const current = await this.lock(manager, key);
            if (current.content.image !== image)
              await this.media.remove(image!);
          })
          .catch(() => this.logger.warn('Could not reconcile industry image'));
      else if (image)
        await this.media
          .remove(image)
          .catch(() => this.logger.warn('Could not remove industry image'));
      if (draft)
        await this.repo.manager
          .query('DELETE FROM media_save_drafts WHERE id = ?', [draft])
          .catch(() => this.logger.warn('Could not discard industry draft'));
      throw error;
    }
  }
}
