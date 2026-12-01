import {
  ConflictException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import path from 'path';
import { isDeepStrictEqual } from 'node:util';
import { EntityManager, Repository } from 'typeorm';
import { AppException } from '../../common/errors/app.exception';
import {
  consumeMediaDraft,
  createMediaDraft,
} from '../../common/storage/media-save-draft';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { SettingsService } from '../settings/settings.service';
import { SolutionsMediaService } from '../solutions/solutions-media.service';
import { SeoPageEntity } from './entities/seo-page.entity';
import { SEO_PAGES, SeoKey, seedSeo } from './seo.defaults';
import { fullTitle, missingSeoArabic, validateSeo } from './seo.validation';

@Injectable()
export class SeoService implements OnModuleInit {
  private readonly logger = new Logger(SeoService.name);
  constructor(
    @InjectRepository(SeoPageEntity)
    private readonly repo: Repository<SeoPageEntity>,
    private readonly settings: SettingsService,
    private readonly media: SolutionsMediaService,
    private readonly activity: ActivityLogService,
    private readonly config: ConfigService,
  ) {}
  async onModuleInit() {
    await seedSeo(this.repo.manager);
  }
  private page(key: string) {
    const page = SEO_PAGES.find((item) => item.key === key);
    if (!page) throw new NotFoundException();
    return page;
  }
  private async current(key: SeoKey) {
    const row = await this.repo.findOne({ where: { key } });
    if (!row)
      throw new ServiceUnavailableException('SEO initialization required');
    return row;
  }
  private async fallback() {
    return (await this.settings.publicSettings()).branding.defaultShareImage;
  }
  private view(row: SeoPageEntity, fallback: string | null) {
    const page = this.page(row.key),
      en = fullTitle(row.content.metaTitle.en),
      ar = fullTitle(row.content.metaTitle.ar);
    let validationFields: Record<string, string | string[]> = {};
    try {
      validateSeo(row.content, row.content.image);
    } catch (e) {
      if (e instanceof AppException) validationFields = e.fields ?? {};
      else throw e;
    }
    return {
      key: page.key,
      updatedAt: row.updatedAt?.toISOString() ?? null,
      lastUpdatedAt: row.updatedAt?.toISOString() ?? null,
      name: page.name,
      paths: { en: `/en/${page.path}`, ar: `/ar/${page.path}` },
      ...row.content,
      fullTitle: { en, ar },
      fullTitleLength: { en: Array.from(en).length, ar: Array.from(ar).length },
      imageSource: row.content.image ? 'Own image' : 'Default',
      effectiveImage: row.content.image ?? fallback ?? null,
      missingArabic: missingSeoArabic(row.content),
      validationFields,
    };
  }
  async list() {
    const [rows, fallback] = await Promise.all([
      Promise.all(SEO_PAGES.map((p) => this.current(p.key))),
      this.fallback(),
    ]);
    return {
      data: rows.map((r) => this.view(r, fallback)),
      meta: {
        missingArabic: rows.reduce(
          (n, r) => n + missingSeoArabic(r.content),
          0,
        ),
      },
    };
  }
  async dashboard() {
    const rows = await Promise.all(SEO_PAGES.map((p) => this.current(p.key)));
    return {
      missingArabic: rows.reduce((n, r) => n + missingSeoArabic(r.content), 0),
    };
  }
  async get(key: string) {
    const page = this.page(key);
    const [row, fallback] = await Promise.all([
      this.current(page.key),
      this.fallback(),
    ]);
    return this.view(row, fallback);
  }
  async publicPage(key: string, lang: string) {
    if (lang !== 'en' && lang !== 'ar') throw new NotFoundException();
    const row = await this.get(key);
    return {
      key: row.key,
      path: row.paths[lang],
      title: row.fullTitle[lang],
      description: row.metaDescription[lang],
      image: row.effectiveImage,
    };
  }
  private async lock(manager: EntityManager, key: SeoKey) {
    const row = await manager
      .getRepository(SeoPageEntity)
      .createQueryBuilder('page')
      .setLock('pessimistic_write')
      .where('page.key = :key', { key })
      .getOne();
    if (!row)
      throw new ServiceUnavailableException('SEO initialization required');
    return row;
  }
  async save(
    key: string,
    input: unknown,
    file: Express.Multer.File | undefined,
    actor: AdminEntity,
  ) {
    const page = this.page(key),
      original = await this.current(page.key),
      snapshot = JSON.stringify(original.content);
    let content: ReturnType<typeof validateSeo> | undefined;
    const fields: Record<string, string | string[]> = {};
    try {
      content = validateSeo(input, original.content.image);
    } catch (e) {
      if (!(e instanceof AppException)) throw e;
      Object.assign(fields, e.fields);
    }
    let prepared: { data: Buffer; ext: string } | undefined;
    if (file)
      try {
        prepared = await this.media.prepare(file);
      } catch (e) {
        fields.image = [
          e instanceof Error && e.message === 'Image is larger than 5 MB.'
            ? e.message
            : 'Please choose an image file.',
        ];
      }
    if (Object.keys(fields).length || !content)
      throw new AppException(
        'VALIDATION_ERROR',
        HttpStatus.BAD_REQUEST,
        fields,
      );
    const fallback = await this.fallback();
    content.imageName = file
      ? path.posix.basename(file.originalname.replace(/\\/g, '/')).slice(0, 255)
      : content.image
        ? (original.content.imageName ?? null)
        : null;
    const unchanged = (row: SeoPageEntity) => {
      if (JSON.stringify(row.content) !== snapshot)
        throw new ConflictException('SEO changed; reload before saving');
    };
    let draft: string | undefined,
      image: string | undefined,
      publishing = false;
    try {
      if (prepared) {
        draft = await this.repo.manager.transaction(async (manager) => {
          unchanged(await this.lock(manager, page.key));
          return createMediaDraft(manager, 'seo', { key: page.key, content });
        });
        try {
          image = await this.media.write(prepared.data, prepared.ext);
        } catch {
          throw new ServiceUnavailableException(
            'Image storage failed; SEO was not published.',
          );
        }
        content.image = image;
      }
      const savedContent = content;
      publishing = true;
      const result = await this.repo.manager.transaction(async (manager) => {
        const row = await this.lock(manager, page.key);
        unchanged(row);
        if (!draft && isDeepStrictEqual(row.content, savedContent)) return row;
        if (draft) await consumeMediaDraft(manager, draft);
        row.content = savedContent;
        await manager.getRepository(SeoPageEntity).save(row);
        await this.activity.record(
          {
            type: 'seo_updated',
            adminId: actor.id,
            adminName: actor.fullName,
            itemName: page.name,
            itemId: page.key,
          },
          manager,
        );
        return row;
      });
      if (
        original.content.image &&
        original.content.image !== result.content.image
      )
        await this.media
          .remove(original.content.image)
          .catch(() => this.logger.warn('Could not remove replaced SEO image'));
      return this.view(result, fallback);
    } catch (error) {
      if (image && publishing)
        await this.repo.manager
          .transaction(async (manager) => {
            const row = await this.lock(manager, page.key);
            if (row.content.image !== image) await this.media.remove(image!);
          })
          .catch(() => this.logger.warn('Could not reconcile SEO image'));
      else if (image)
        await this.media
          .remove(image)
          .catch(() => this.logger.warn('Could not remove SEO image'));
      if (draft)
        await this.repo.manager
          .query('DELETE FROM media_save_drafts WHERE id = ?', [draft])
          .catch(() => this.logger.warn('Could not discard SEO draft'));
      throw error;
    }
  }
  async removeImage(key: string, actor: AdminEntity) {
    const page = this.page(key);
    const fallback = await this.fallback();
    const { row, removedUrl } = await this.repo.manager.transaction(
      async (manager) => {
        const current = await this.lock(manager, page.key);
        if (!current.content.image) {
          return { row: current, removedUrl: null as string | null };
        }
        const previousUrl = current.content.image;
        current.content = {
          ...current.content,
          image: null,
          imageName: null,
        };
        await manager.getRepository(SeoPageEntity).save(current);
        await this.activity.record(
          {
            type: 'seo_updated',
            adminId: actor.id,
            adminName: actor.fullName,
            itemName: page.name,
            itemId: page.key,
          },
          manager,
        );
        return { row: current, removedUrl: previousUrl };
      },
    );
    if (removedUrl) {
      await this.media
        .remove(removedUrl)
        .catch(() => this.logger.warn('Could not remove deleted SEO image'));
    }
    return this.view(row, fallback);
  }
  private siteOrigin() {
    try {
      const raw = this.config.get<string>('app.publicSiteUrl');
      if (!raw) throw new Error();
      const url = new URL(raw);
      if (
        !['https:', 'http:'].includes(url.protocol) ||
        !url.hostname ||
        url.username ||
        url.password ||
        url.pathname !== '/' ||
        url.search ||
        url.hash
      )
        throw new Error();
      return url.origin;
    } catch {
      throw new ServiceUnavailableException(
        'PUBLIC_SITE_URL must be configured as the public website origin.',
      );
    }
  }
  sitemap() {
    const origin = this.siteOrigin();
    const escape = (v: string) =>
      v
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    const urls = SEO_PAGES.flatMap((page) =>
      ['en', 'ar'].map(
        (lang) =>
          `  <url><loc>${escape(`${origin}/${lang}/${page.path}`)}</loc></url>`,
      ),
    );
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  }
  robots() {
    return `User-agent: *\nAllow: /\nSitemap: ${this.siteOrigin()}/sitemap.xml\n`;
  }
}
