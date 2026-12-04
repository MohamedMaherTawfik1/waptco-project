import {
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { isDeepStrictEqual } from 'node:util';
import { EntityManager, Repository } from 'typeorm';
import { AppException } from '../../common/errors/app.exception';
import {
  createMediaDraft,
  consumeMediaDraft,
} from '../../common/storage/media-save-draft';
import { adjustRestoredOrder } from '../../common/utils/restore-order.util';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import {
  CategoryInputDto,
  PartnerInputDto,
  PartnerQueryDto,
  TextDto,
} from './dto/partner-input.dto';
import { PartnerEntity, Text } from './entities/partner.entity';
import { TechnologyCategoryEntity } from './entities/technology-category.entity';
import { PartnersMediaService } from './partners-media.service';

const missing = (t: Text) => (t?.en?.trim() && !t?.ar?.trim() ? 1 : 0);
const error = (
  field: string,
  message: string,
  status = HttpStatus.BAD_REQUEST,
): never => {
  throw new AppException(
    status === HttpStatus.CONFLICT ? 'CONFLICT' : 'VALIDATION_ERROR',
    status,
    { [field]: [message] },
  );
};
const heroError =
  'Only 3 partners can be shown in the hero. Turn it off for another partner first.';
@Injectable()
export class PartnersTechnologiesService {
  private readonly logger = new Logger(PartnersTechnologiesService.name);
  constructor(
    @InjectRepository(PartnerEntity)
    private readonly partners: Repository<PartnerEntity>,
    @InjectRepository(TechnologyCategoryEntity)
    private readonly categories: Repository<TechnologyCategoryEntity>,
    private readonly activity: ActivityLogService,
    private readonly media: PartnersMediaService,
  ) {}
  private locked<T>(fn: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.partners.manager.transaction(async (manager) => {
      const rows = await manager.query<Array<{ id: number }>>(
        'SELECT id FROM partners_mutation_lock WHERE id = 1 FOR UPDATE',
      );
      if (rows.length !== 1) throw new Error('Partners lock row missing');
      return fn(manager);
    });
  }
  private text(
    value: TextDto | undefined,
    field: string,
    required = false,
  ): Text {
    const en = value?.en?.trim() ?? '',
      ar = value?.ar?.trim() ?? '';
    if (required && !en) error(`${field}.en`, 'English text is required.');
    if ((required || en) && !ar)
      error(`${field}.ar`, 'Arabic text is required.');
    if (field === 'name' && (en.length > 255 || ar.length > 255))
      error(field, 'Maximum 255 characters.');
    return { en, ar };
  }
  private missingPartner(p: PartnerEntity) {
    return [
      p.name,
      p.sector,
      p.description,
      p.group,
      p.basedIn,
      p.linkLabel,
      p.sourceNote,
    ].reduce((n, v) => n + missing(v), 0);
  }
  private adminView(p: PartnerEntity) {
    return {
      ...p,
      updatedAt: p.updatedAt?.toISOString() ?? null,
      missingArabic: this.missingPartner(p),
    };
  }
  private categoryView(c: TechnologyCategoryEntity) {
    return {
      ...c,
      updatedAt: c.updatedAt?.toISOString() ?? null,
      missingArabic: missing(c.name) + missing(c.description),
      nameArabicMissing: !!missing(c.name),
    };
  }
  private async checkOrder<T extends PartnerEntity | TechnologyCategoryEntity>(
    repo: Repository<T>,
    order: number,
    id?: string,
  ) {
    const other = await repo.findOne({ where: { order } as never });
    if (other && other.id !== id)
      error(
        'order',
        `Order ${order} is already used by “${other.name.en}”. Choose another number.`,
        HttpStatus.CONFLICT,
      );
  }
  async list(query: PartnerQueryDto) {
    const [all, total] = await Promise.all([
      this.partners.find({ order: { order: 'ASC', id: 'ASC' } }),
      this.partners.count(),
    ]);
    const q = query.q?.trim().toLowerCase();
    const data = all
      .filter(
        (p) =>
          (!q || p.name.en.toLowerCase().includes(q)) &&
          (!query.relationshipType ||
            p.relationshipType === query.relationshipType),
      )
      .map((p) => this.adminView(p));
    return { data, meta: { displayed: data.length, total } };
  }
  async get(id: string) {
    const p = await this.partners.findOne({ where: { id } });
    if (!p) throw new NotFoundException();
    return this.adminView(p);
  }
  async listCategories() {
    const data = (
      await this.categories.find({ order: { order: 'ASC', id: 'ASC' } })
    ).map((c) => this.categoryView(c));
    return { data, total: data.length };
  }
  async nextOrder(kind: 'partner' | 'category') {
    const repo = kind === 'partner' ? this.partners : this.categories;
    const row = await repo
      .createQueryBuilder('item')
      .select('MAX(item.order)', 'maximum')
      .getRawOne<{ maximum: number | null }>();
    return { order: Number(row?.maximum ?? 0) + 1 };
  }
  async savePartner(
    dto: PartnerInputDto,
    file: Express.Multer.File | undefined,
    actor: AdminEntity,
    id?: string,
  ) {
    const name = this.text(dto.name, 'name', true),
      sector = this.text(dto.sector, 'sector', true),
      description = this.text(dto.description, 'description', true);
    if (dto.externalLink?.trim()) {
      try {
        const u = new URL(dto.externalLink.trim());
        if (
          !dto.externalLink.trim().startsWith('https://') ||
          u.protocol !== 'https:' ||
          !u.hostname
        )
          throw new Error();
      } catch {
        error('externalLink', 'Enter a full URL starting with https://');
      }
    }
    const prepared = file ? await this.media.prepare(file) : undefined;
    let staged: string | undefined;
    let draft: string | undefined;
    let publishing = false;
    let original: string | undefined;
    const partnerId = id ?? randomUUID();
    try {
      const apply = async (manager: EntityManager, publish: boolean) => {
        const repo = manager.getRepository(PartnerEntity);
        const current = id ? await repo.findOne({ where: { id } }) : null;
        if (id && !current) throw new NotFoundException();
        if (!prepared && !current?.logo) error('logo', 'errors.partner.logo_required');
        if (publish && draft && JSON.stringify(current) !== original)
          throw new ConflictException('Partner changed; reload before saving');
        if (!publish) original = JSON.stringify(current);
        await this.checkOrder(repo, dto.order, id);
        const showInHero = dto.showInHero ?? current?.showInHero ?? false;
        if (
          showInHero &&
          !current?.showInHero &&
          (await repo.count({ where: { showInHero: true } })) >= 3
        )
          error('showInHero', heroError, HttpStatus.CONFLICT);
        const oldLogo = current?.logo;
        const p = current ? { ...current } : repo.create();
        if (!current) p.id = partnerId;
        Object.assign(p, {
          name,
          sector,
          description,
          relationshipType: dto.relationshipType,
          order: dto.order,
          logo: staged ?? oldLogo ?? '',
          published: dto.published ?? current?.published ?? true,
          showInHero,
          externalLink:
            dto.externalLink === undefined
              ? (current?.externalLink ?? null)
              : dto.externalLink?.trim() || null,
          group: this.text(
            dto.group ??
              current?.group ?? { en: 'Tamimi Energy', ar: 'تميمي للطاقة' },
            'group',
          ),
          basedIn: this.text(
            dto.basedIn ??
              current?.basedIn ?? {
                en: 'Saudi Arabia',
                ar: 'المملكة العربية السعودية',
              },
            'basedIn',
          ),
          linkLabel: this.text(
            dto.linkLabel ?? current?.linkLabel,
            'linkLabel',
          ),
          sourceNote: this.text(
            dto.sourceNote ?? current?.sourceNote,
            'sourceNote',
          ),
        });
        const editableValues = (item: PartnerEntity) => ({
          name: item.name,
          sector: item.sector,
          description: item.description,
          relationshipType: item.relationshipType,
          order: item.order,
          logo: item.logo,
          published: item.published,
          showInHero: item.showInHero,
          externalLink: item.externalLink,
          group: item.group,
          basedIn: item.basedIn,
          linkLabel: item.linkLabel,
          sourceNote: item.sourceNote,
        });
        const changed = !current || !isDeepStrictEqual(editableValues(current), editableValues(p));
        if (!publish) {
          return {
            p,
            oldLogo,
            draft: await createMediaDraft(manager, 'partner', { id, data: p }),
          };
        }
        if (draft) await consumeMediaDraft(manager, draft);
        if (changed) {
          await repo.save(p);
          await this.activity.record(
            {
              type: current ? 'partner_updated' : 'partner_added',
              adminId: actor.id,
              adminName: actor.fullName,
              itemId: p.id,
              itemName: p.name.en,
            },
            manager,
          );
        }
        return { p, oldLogo, draft: undefined };
      };
      if (prepared) {
        const pending = await this.locked((manager) => apply(manager, false));
        draft = pending.draft;
        try {
          staged = await this.media.write(prepared.data, prepared.ext);
        } catch {
          throw new ServiceUnavailableException(
            'Image storage failed; partner was not published.',
          );
        }
      }
      publishing = true;
      const result = await this.locked((manager) => apply(manager, true));
      if (staged && result.oldLogo)
        await this.media
          .remove(result.oldLogo)
          .catch(() => this.logger.warn('Unable to remove replaced logo'));
      return this.adminView(result.p);
    } catch (e) {
      if (staged && publishing) {
        await this.locked(async (manager) => {
          const current = await manager.getRepository(PartnerEntity).findOne({
            where: { id: partnerId },
            withDeleted: true,
          });
          if (current?.logo !== staged) await this.media.remove(staged!);
        }).catch(() =>
          this.logger.warn('Could not reconcile new partner logo'),
        );
      } else if (staged) {
        await this.media
          .remove(staged)
          .catch(() => this.logger.warn('Unable to remove staged logo'));
      }
      if (draft)
        await this.partners.manager
          .transaction(async (manager) => {
            await manager.query('DELETE FROM media_save_drafts WHERE id = ?', [
              draft,
            ]);
          })
          .catch(() => this.logger.warn('Could not discard media save draft'));
      throw e;
    }
  }
  async saveCategory(dto: CategoryInputDto, id?: string) {
    const name = this.text(dto.name, 'name', true),
      description = this.text(dto.description, 'description');
    return this.locked(async (manager) => {
      const repo = manager.getRepository(TechnologyCategoryEntity);
      const c = id ? await repo.findOne({ where: { id } }) : null;
      if (id && !c) throw new NotFoundException();
      await this.checkOrder(repo, dto.order, id);
      const item = c ?? repo.create();
      const previous = c
        ? { name: c.name, description: c.description, order: c.order }
        : null;
      Object.assign(item, { name, description, order: dto.order });
      if (
        !previous ||
        !isDeepStrictEqual(
          previous,
          { name: item.name, description: item.description, order: item.order },
        )
      )
        await repo.save(item);
      return this.categoryView(item);
    });
  }
  async deletePartner(id: string, actor: AdminEntity) {
    return this.locked(async (manager) => {
      const repo = manager.getRepository(PartnerEntity);
      const p = await repo.findOne({ where: { id } });
      if (!p) throw new NotFoundException();
      p.deletedAt = new Date();
      await repo.save(p);
      await this.activity.record(
        {
          type: 'item_deleted',
          itemType: 'partner',
          itemName: p.name.en,
          itemId: p.id,
          adminId: actor.id,
          adminName: actor.fullName,
        },
        manager,
      );
    });
  }
  async deleteCategory(id: string) {
    return this.locked(async (manager) => {
      const repo = manager.getRepository(TechnologyCategoryEntity);
      const c = await repo.findOne({ where: { id } });
      if (!c) throw new NotFoundException();
      c.deletedAt = new Date();
      await repo.save(c);
    });
  }
  private validTrash(date: Date | null) {
    if (!date || date.getTime() <= Date.now() - 30 * 86400000)
      throw new NotFoundException();
  }
  async restorePartner(id: string, actor: AdminEntity) {
    return this.locked(async (manager) => {
      const repo = manager.getRepository(PartnerEntity);
      const p = await repo.findOne({ where: { id }, withDeleted: true });
      if (!p) throw new NotFoundException();
      this.validTrash(p.deletedAt);
      const adjustment = await adjustRestoredOrder(repo, p.order);
      const adjustments = adjustment.message ? [adjustment.message] : [];
      p.order = adjustment.order;
      if (
        p.showInHero &&
        (await repo.count({ where: { showInHero: true } })) >= 3
      ) {
        p.showInHero = false;
        adjustments.push(
          '“Show in the Partners page hero” was turned off because 3 items already use it.',
        );
      }
      p.deletedAt = null;
      await repo.save(p);
      await this.activity.record(
        {
          type: 'item_restored',
          adminId: actor.id,
          adminName: actor.fullName,
          itemId: p.id,
          itemName: p.name.en,
        },
        manager,
      );
      return { ...this.adminView(p), adjustments };
    });
  }
  async restoreCategory(id: string, actor: AdminEntity) {
    return this.locked(async (manager) => {
      const repo = manager.getRepository(TechnologyCategoryEntity);
      const c = await repo.findOne({ where: { id }, withDeleted: true });
      if (!c) throw new NotFoundException();
      this.validTrash(c.deletedAt);
      const adjustment = await adjustRestoredOrder(repo, c.order);
      c.order = adjustment.order;
      c.deletedAt = null;
      await repo.save(c);
      await this.activity.record(
        {
          type: 'item_restored',
          adminId: actor.id,
          adminName: actor.fullName,
          itemId: c.id,
          itemName: c.name.en,
        },
        manager,
      );
      return {
        ...this.categoryView(c),
        adjustments: adjustment.message ? [adjustment.message] : [],
      };
    });
  }
  private publicView(p: PartnerEntity) {
    return {
      id: p.id,
      name: p.name,
      sector: p.sector,
      description: p.description,
      logo: p.logo,
      relationship:
        p.relationshipType === 'Group company'
          ? { en: 'Tamimi Energy company', ar: 'إحدى شركات تميمي للطاقة' }
          : p.relationshipType === 'Authorised partner'
            ? { en: 'Authorised partner', ar: 'شريك معتمد' }
            : { en: 'Authorised technology partner', ar: 'شريك تقني معتمد' },
      group: p.group,
      basedIn: p.basedIn,
      externalLink: p.externalLink,
      linkLabel: p.linkLabel,
      sourceNote: p.sourceNote,
      order: p.order,
    };
  }
  async publicDirectory(lang: 'en' | 'ar' = 'en') {
    const [items, categories] = await Promise.all([
      this.partners.find({
        where: { published: true },
        order: { order: 'ASC', id: 'ASC' },
      }),
      this.categories.find({ order: { order: 'ASC', id: 'ASC' } }),
    ]);
    return {
      partners: items.map((p) => this.publicView(p)),
      hero: items
        .filter((p) => p.showInHero)
        .slice(0, 3)
        .map((p) => `${p.sector[lang]} (${p.name[lang]})`),
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        order: c.order,
      })),
    };
  }
  async publicPageData() {
    const [partners, categories] = await Promise.all([
      this.partners.find({ where: { published: true }, select: { id: true, name: true, sector: true, description: true, logo: true, relationshipType: true, group: true, basedIn: true, externalLink: true, linkLabel: true, sourceNote: true, showInHero: true, order: true }, order: { order: 'ASC', id: 'ASC' } }),
      this.categories.find({ select: { id: true, name: true, description: true, order: true }, order: { order: 'ASC', id: 'ASC' } }),
    ]);
    return { partners, categories };
  }
  async publicProfile(id: string) {
    const p = await this.partners.findOne({ where: { id, published: true } });
    if (!p) throw new NotFoundException();
    return this.publicView(p);
  }
  async dashboard() {
    const [items, cats] = await Promise.all([
      this.partners.find(),
      this.categories.find(),
    ]);
    return {
      publishedPartners: items.filter((p) => p.published).length,
      technologyCategories: cats.length,
      missingArabic:
        items.reduce((n, p) => n + this.missingPartner(p), 0) +
        cats.reduce((n, c) => n + missing(c.name) + missing(c.description), 0),
    };
  }
}
