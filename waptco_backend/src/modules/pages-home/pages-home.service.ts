import {
  HttpStatus,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { isDeepStrictEqual } from 'node:util';
import sharp from 'sharp';
import { AppException } from '../../common/errors/app.exception';
import {
  createMediaDraft,
  consumeMediaDraft,
} from '../../common/storage/media-save-draft';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { SolutionsService } from '../solutions/solutions.service';
import { IndustriesService } from '../industries/industries.service';
import { ResourcesService } from '../resources/resources.service';
import { PartnersTechnologiesService } from '../partners-technologies/partners-technologies.service';
import { SettingsService } from '../settings/settings.service';
import { SolutionsMediaService } from '../solutions/solutions-media.service';
import { PagesHomeEntity } from './entities/pages-home.entity';
import { PAGES } from './pages-home.defaults';
import { publicAbout, publicHome, publicSolutions, publicIndustries, publicPartners, publicResources, publicContact } from './public-home';
import {
  inspectMissing,
  sectionFields,
  validateContent,
} from './pages-home.validation';
type Obj = Record<string, unknown>;
@Injectable()
export class PagesHomeService {
  constructor(
    @InjectRepository(PagesHomeEntity)
    private readonly repo: Repository<PagesHomeEntity>,
    private readonly activity: ActivityLogService,
    private readonly solutions: SolutionsService,
    private readonly industries: IndustriesService,
    private readonly resources: ResourcesService,
    private readonly partners: PartnersTechnologiesService,
    private readonly settings: SettingsService,
    private readonly media: SolutionsMediaService,
  ) {}
  private definition(key: string) {
    const page = PAGES.find((p) => p.key === key);
    if (!page) throw new NotFoundException();
    return page;
  }
  private async current(key: string) {
    const row = await this.repo.findOne({ where: { key } });
    if (!row)
      throw new ServiceUnavailableException('Pages & Home migration required');
    return row;
  }
  private async lock(manager: EntityManager, key: string) {
    const row = await manager
      .getRepository(PagesHomeEntity)
      .createQueryBuilder('page')
      .setLock('pessimistic_write')
      .where('page.key = :key', { key })
      .getOne();
    if (!row)
      throw new ServiceUnavailableException('Pages & Home migration required');
    return row;
  }
  private timestamp(row: PagesHomeEntity) {
    return row.updatedAt ? new Date(row.updatedAt).toISOString() : null;
  }
  async list() {
    const rows = await Promise.all(PAGES.map((p) => this.current(p.key)));
    const shared = rows.find((r) => r.key === 'shared-blocks')!;
    return {
      data: PAGES.map((p, i) => {
        const row = rows[i];
        const missing = p.sections.flatMap((s) =>
          inspectMissing(
            s.shared ? shared.content[s.shared] : row.content[s.key],
            `content.${s.key}`,
            { kind: 'object', fields: sectionFields(s) },
          ),
        );
        return {
          key: p.key,
          name: p.name,
          path: p.path,
          sections: p.sections.length,
          missingArabic: missing.length,
          updatedAt: this.timestamp(row),
          lastUpdatedAt: this.timestamp(row),
        };
      }),
    };
  }
  async dashboard() {
    const rows = await Promise.all(PAGES.map((p) => this.current(p.key)));
    return {
      missingArabic: rows.reduce(
        (n, row, i) =>
          n +
          PAGES[i].sections
            .filter((section) => !section.shared)
            .reduce(
              (count, section) =>
                count +
                inspectMissing(
                  row.content[section.key],
                  `content.${section.key}`,
                  { kind: 'object', fields: sectionFields(section) },
                ).length,
              0,
            ),
        0,
      ),
    };
  }
  async get(key: string) {
    const page = this.definition(key),
      row = await this.current(key);
    const shared =
      key === 'shared-blocks' ? row : await this.current('shared-blocks');
    const needs = (source: string) =>
      page.sections.some((s) => s.source === source);
    const [solutions, industries, resources, partnerEn, partnerAr, settings] =
      await Promise.all([
        needs('solutions') ? this.solutions.publicPage() : null,
        needs('industries') ? this.industries.list() : null,
        needs('resources') ? this.resources.publicLibrary() : null,
        needs('partners-technologies')
          ? this.partners.publicDirectory('en')
          : null,
        needs('partners-technologies')
          ? this.partners.publicDirectory('ar')
          : null,
        needs('settings') ||
        page.sections.some((s) => s.shared === 'contactCta')
          ? this.settings.publicSettings()
          : null,
      ]);
    const sections = page.sections.map((s) => {
      const content = s.shared ? shared.content[s.shared] : row.content[s.key];
      let external: unknown;
      if (s.shared)
        external = {
          block: s.shared,
          content,
          ...(s.shared === 'contactCta'
            ? { contactInfo: settings?.contactInfo }
            : {}),
        };
      else if (s.source === 'solutions')
        external =
          s.key === 'catalogueInformation'
            ? solutions?.catalogue
            : s.key === 'processFramework'
              ? solutions?.solutions.map((x) => ({
                  key: x.key,
                  shortName: x.shortName,
                }))
              : solutions?.solutions;
      else if (s.source === 'chemical-catalogue')
        external = solutions?.catalogue;
      else if (s.source === 'industries') external = industries?.data;
      else if (s.source === 'resources')
        external =
          s.key === 'hero'
            ? resources?.hero
            : s.key === 'categories'
              ? resources?.categories
              : resources?.resources;
      else if (s.source === 'partners-technologies')
        external =
          s.key === 'hero'
            ? { en: partnerEn?.hero, ar: partnerAr?.hero }
            : s.key === 'categories'
              ? partnerEn?.categories
              : partnerEn?.partners;
      else if (s.source === 'settings')
        external =
          s.key === 'contactCta'
            ? settings?.contactInfo
            : settings?.enquiryTypes;
      const missing = inspectMissing(content, `content.${s.key}`, {
        kind: 'object',
        fields: sectionFields(s),
      });
      return {
        key: s.key,
        name: s.name,
        source: s.source ?? null,
        sharedBlock: s.shared ?? null,
        content,
        external: external ?? null,
        missingArabic: missing.length,
        missingFields: missing,
      };
    });
    return {
      key: page.key,
      name: page.name,
      path: page.path,
      updatedAt: this.timestamp(row),
      lastUpdatedAt: this.timestamp(row),
      updatedById: row.updatedById,
      missingArabic: sections.reduce((n, s) => n + s.missingArabic, 0),
      sections,
      content: row.content,
    };
  }
  async publicHome() {
    const [home, shared, solutions, industries, settings] = await Promise.all([
      this.current('home'),
      this.current('shared-blocks'),
      this.solutions.list(),
      this.industries.list(),
      this.settings.publicSettings(),
    ]);
    return publicHome(home.content, shared.content, solutions.data, industries.data, settings.contactInfo);
  }
  async publicAbout() {
    const [rows, settings] = await Promise.all([
      this.repo.find({ where: { key: In(['about', 'shared-blocks']) }, select: { key: true, content: true } }),
      this.settings.publicSettings(),
    ]);
    const about = rows.find((row) => row.key === 'about');
    const shared = rows.find((row) => row.key === 'shared-blocks');
    if (!about || !shared) throw new ServiceUnavailableException('Pages & Home migration required');
    return publicAbout(about.content, shared.content, settings.contactInfo);
  }
  async publicSolutions() {
    const [page, sources] = await Promise.all([this.current('solutions'), this.solutions.publicPage()]);
    return publicSolutions(page.content, sources.solutions, sources.catalogue);
  }
  async publicIndustries() {
    const [rows, industries] = await Promise.all([
      this.repo.find({ where: { key: In(['industries', 'shared-blocks']) }, select: { key: true, content: true } }),
      this.industries.list(),
    ]);
    const page = rows.find((row) => row.key === 'industries');
    const shared = rows.find((row) => row.key === 'shared-blocks');
    if (!page || !shared) throw new ServiceUnavailableException('Pages & Home migration required');
    return publicIndustries(page.content, shared.content, industries.data);
  }
  async publicPartners() {
    const [rows, data] = await Promise.all([
      this.repo.find({ where: { key: In(['partners', 'shared-blocks']) }, select: { key: true, content: true } }),
      this.partners.publicPageData(),
    ]);
    const page = rows.find((row) => row.key === 'partners');
    const shared = rows.find((row) => row.key === 'shared-blocks');
    if (!page || !shared) throw new ServiceUnavailableException('Pages & Home migration required');
    return publicPartners(page.content, shared.content, data.partners, data.categories);
  }
  async publicResources() {
    const [rows, library] = await Promise.all([
      this.repo.find({ where: { key: In(['resources', 'shared-blocks']) }, select: { key: true, content: true } }),
      this.resources.publicLibrary(),
    ]);
    const page = rows.find((row) => row.key === 'resources');
    const shared = rows.find((row) => row.key === 'shared-blocks');
    if (!page || !shared) throw new ServiceUnavailableException('Pages & Home migration required');
    return publicResources(page.content, shared.content, library);
  }
  async publicContact() {
    const [page, settings] = await Promise.all([this.current('contact'), this.settings.publicContactSettings()]);
    return publicContact(page.content, settings);
  }
  async save(
    key: string,
    raw: unknown,
    files: Express.Multer.File[],
    actor: AdminEntity,
  ) {
    const page = this.definition(key);
    const original = await this.current(key);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
      throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, {
        _form: ['Expected an object.'],
      });
    const body = raw as Obj;
    if (
      !Object.prototype.hasOwnProperty.call(body, 'lastUpdatedAt') ||
      (body.lastUpdatedAt !== null && typeof body.lastUpdatedAt !== 'string')
    )
      throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, {
        lastUpdatedAt: ['A version timestamp or null is required.'],
      });
    if (body.lastUpdatedAt !== this.timestamp(original))
      throw new AppException('CONFLICT', HttpStatus.CONFLICT, {
        lastUpdatedAt: ['Content changed; reload before saving.'],
      });
    const paths = new Set<string>();
    const prepared = new Map<string, { data: Buffer; ext: string }>();
    const errors: Record<string, string[]> = {};
    for (const file of files) {
      const field = file.fieldname;
      if (paths.has(field)) {
        errors[field] = ['Only one file is allowed.'];
        continue;
      }
      paths.add(field);
      try {
        const image = await this.media.prepare(file);
        if (field === 'content.ecosystem.groupLogo') {
          // This field shares the CMS image picker formats. Preserve the
          // transparent-background requirement for PNG logos while allowing
          // JPEG and WebP images as the picker advertises.
          if (image.ext === '.png') {
            const alpha = await sharp(image.data)
              .ensureAlpha()
              .extractChannel('alpha')
              .raw()
              .toBuffer();
            if (!alpha.some((v) => v < 255))
              throw new Error('Logo must have a transparent background.');
          }
        }
        prepared.set(field, image);
      } catch (e) {
        errors[field] = [
          e instanceof Error &&
          [
            'Image is larger than 5 MB.',
            'Logo must have a transparent background.',
          ].includes(e.message)
            ? e.message
            : 'Please choose an image file.',
        ];
      }
    }
    if (Object.keys(errors).length)
      throw new AppException(
        'VALIDATION_ERROR',
        HttpStatus.BAD_REQUEST,
        errors,
      );
    const [settings, resources] = await Promise.all([
      this.settings.publicSettings(),
      this.resources.publicLibrary(),
    ]);
    const content = validateContent(
      key,
      body.content,
      original.content,
      paths,
      new Set(settings.enquiryTypes.map((x) => x.slug)),
      new Set(resources.categories.map((x) => x.slug)),
    );
    const unchanged = (row: PagesHomeEntity) => {
      if (
        this.timestamp(row) !== body.lastUpdatedAt ||
        JSON.stringify(row.content) !== JSON.stringify(original.content)
      )
        throw new AppException('CONFLICT', HttpStatus.CONFLICT, {
          lastUpdatedAt: ['Content changed; reload before saving.'],
        });
    };
    let draft: string | undefined;
    const written: string[] = [];
    let committed = false;
    try {
      if (prepared.size) {
        draft = await this.repo.manager.transaction(async (m) => {
          unchanged(await this.lock(m, key));
          return createMediaDraft(m, 'pages-home', { key });
        });
        for (const [field, img] of prepared) {
          const url = await this.media.write(img.data, img.ext);
          written.push(url);
          const [, section, name] = field.split('.');
          (content[section] as Obj)[name] = url;
        }
      }
      await this.repo.manager.transaction(async (m) => {
        const row = await this.lock(m, key);
        unchanged(row);
        if (!draft && isDeepStrictEqual(row.content, content)) return;
        if (draft) await consumeMediaDraft(m, draft);
        row.content = content;
        row.updatedAt = new Date(
          Math.max(Date.now(), (row.updatedAt?.getTime() ?? 0) + 1),
        );
        row.updatedById = actor.id;
        await m.getRepository(PagesHomeEntity).save(row);
        await this.activity.record(
          {
            type: 'content_updated',
            adminId: actor.id,
            adminName: actor.fullName,
            itemName: page.name,
            itemId: key,
          },
          m,
        );
      });
      committed = true;
    } catch (e) {
      if (!committed) {
        for (const url of written) {
          await this.repo.manager
            .transaction(async (m) => {
              const row = await this.lock(m, key);
              if (!JSON.stringify(row.content).includes(url))
                await this.media.remove(url);
            })
            .catch(() => undefined);
        }
        if (draft)
          await this.repo.manager
            .query('DELETE FROM media_save_drafts WHERE id = ?', [draft])
            .catch(() => undefined);
      }
      throw e;
    }
    for (const field of paths) {
      const [, section, name] = field.split('.');
      const old = (original.content[section] as Obj)?.[name];
      if (typeof old === 'string' && old !== (content[section] as Obj)[name])
        await this.media.remove(old).catch(() => undefined);
    }
    return this.get(key);
  }
}
