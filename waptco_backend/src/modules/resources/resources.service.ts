import {
  BadRequestException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isDeepStrictEqual } from 'node:util';
import { EntityManager, Repository } from 'typeorm';
import { AppException } from '../../common/errors/app.exception';
import { adjustRestoredOrder } from '../../common/utils/restore-order.util';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { CategoryInputDto, ResourceInputDto } from './dto/resource-input.dto';
import { ResourceQueryDto } from './dto/resource-query.dto';
import {
  LocalizedResource,
  ResourceCategoryEntity,
} from './entities/resource-category.entity';
import { ResourceEntity, ResourceFile } from './entities/resource.entity';
import { ResourceStorageService } from './resource-storage.service';
export type UploadedResourceFiles = {
  fileEn?: Express.Multer.File[];
  fileAr?: Express.Multer.File[];
};
const RETENTION = 30 * 86400000;
const missing = (v: LocalizedResource) =>
  v.en?.trim() && !v.ar?.trim() ? 1 : 0;
const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
const conflict = (field: string, text: string): never => {
  throw new AppException('CONFLICT', HttpStatus.CONFLICT, { [field]: [text] });
};
const fieldError = (field: string, text: string): never => {
  throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, {
    [field]: [text],
  });
};
@Injectable()
export class ResourcesService {
  private readonly logger = new Logger(ResourcesService.name);
  constructor(
    @InjectRepository(ResourceEntity)
    private readonly resources: Repository<ResourceEntity>,
    @InjectRepository(ResourceCategoryEntity)
    private readonly categories: Repository<ResourceCategoryEntity>,
    private readonly activity: ActivityLogService,
    private readonly storage: ResourceStorageService,
  ) {}
  private async locked<T>(fn: (m: EntityManager) => Promise<T>): Promise<T> {
    return this.resources.manager.transaction(async (manager) => {
      const rows = await manager.query<Array<{ id: number }>>(
        'SELECT id FROM resource_mutation_lock WHERE id = 1 FOR UPDATE',
      );
      if (rows.length !== 1) throw new Error('Resource lock row missing');
      return fn(manager);
    });
  }
  private text(value: LocalizedResource, field: string) {
    if (!value?.en?.trim())
      fieldError(`${field}.en`, 'English text is required.');
    if (!value?.ar?.trim())
      fieldError(`${field}.ar`, 'Arabic text is required.');
    return { en: value.en.trim(), ar: value.ar.trim() };
  }
  private description(dto: ResourceInputDto): LocalizedResource {
    const en = dto.description?.en?.trim() ?? '',
      ar = dto.description?.ar?.trim() ?? '';
    if (en && !ar) fieldError('description.ar', 'Arabic text is required.');
    return { en, ar };
  }
  private async categoryById(
    repo: Repository<ResourceCategoryEntity>,
    id: string,
  ): Promise<ResourceCategoryEntity> {
    const category = await repo.findOne({ where: { id } });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }
  private async checkResourceOrder(
    repo: Repository<ResourceEntity>,
    order: number,
    id?: string,
  ) {
    const other = await repo.findOne({ where: { order } });
    if (other && other.id !== id)
      conflict(
        'order',
        `Order ${order} is already used by “${other.title.en}”. Choose another number.`,
      );
  }
  private async checkCategory(
    repo: Repository<ResourceCategoryEntity>,
    order: number,
    slug: string,
    id?: string,
  ) {
    const ord = await repo.findOne({ where: { order } });
    if (ord && ord.id !== id)
      conflict(
        'order',
        `Order ${order} is already used by “${ord.name.en}”. Choose another number.`,
      );
    const duplicate = await repo.findOne({ where: { slug } });
    if (duplicate && duplicate.id !== id)
      conflict('slug', `This slug is already used by “${duplicate.name.en}”.`);
  }
  private categorySlug(
    name: string,
    requested: string | undefined,
    previous?: string,
  ) {
    const slug =
      requested === undefined ? (previous ?? slugify(name)) : requested;
    if (!slug) fieldError('slug', 'Slug is required.');
    if (slug.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
      fieldError(
        'slug',
        'Use lowercase letters, numbers and hyphens only (e.g. safety-documentation).',
      );
    return slug;
  }
  private adminView(r: ResourceEntity) {
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      categoryId: r.categoryId,
      category: r.category
        ? { id: r.category.id, name: r.category.name, slug: r.category.slug }
        : null,
      format: r.format,
      pages: r.pages,
      featured: r.featured,
      status: r.status,
      order: r.order,
      fileEn: r.fileEn ? { name: r.fileEn.name, size: r.fileEn.size } : null,
      fileAr: r.fileAr ? { name: r.fileAr.name, size: r.fileAr.size } : null,
      fileState:
        r.format === 'Listing'
          ? 'No file needed'
          : r.fileEn
            ? 'Supplied'
            : 'Not supplied',
      updatedAt: r.updatedAt?.toISOString() ?? null,
      missingArabic: missing(r.title) + missing(r.description),
    };
  }
  private publicView(r: ResourceEntity) {
    const usable = r.format === 'PDF' && !!r.fileEn;
    const fileState =
      r.format === 'Listing'
        ? 'No file needed'
        : usable
          ? 'Available'
          : 'File not yet supplied';
    const links = (lang: 'EN' | 'AR') =>
      usable
        ? {
            preview: `/api/v1/public/resources/${r.id}/files/${lang}/preview`,
            download: `/api/v1/public/resources/${r.id}/files/${lang}/download`,
          }
        : null;
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      category: {
        id: r.category.id,
        name: r.category.name,
        slug: r.category.slug,
      },
      format: r.format,
      pages: r.format === 'PDF' ? r.pages : null,
      featured: r.featured,
      order: r.order,
      fileState,
      files: { EN: links('EN'), AR: links('AR') },
    };
  }
  async list(query: ResourceQueryDto) {
    const base = this.resources
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.category', 'category');
    if (query.q?.trim()) {
      const q = query.q.trim().replace(/[!%_]/g, (c) => '!' + c);
      base.andWhere(
        "JSON_UNQUOTE(JSON_EXTRACT(r.title, '$.en')) LIKE :q ESCAPE '!'",
        { q: `%${q}%` },
      );
    }
    if (query.categoryId)
      base.andWhere('r.categoryId = :categoryId', {
        categoryId: query.categoryId,
      });
    const [items, total, featured] = await Promise.all([
      base.orderBy('r.order', 'ASC').addOrderBy('r.id', 'ASC').getMany(),
      this.resources.count(),
      this.resources.count({ where: { featured: true } }),
    ]);
    return {
      data: items.map((r) => this.adminView(r)),
      meta: { displayed: items.length, total, featured },
    };
  }
  async get(id: string) {
    const r = await this.resources.findOne({
      where: { id },
      relations: ['category'],
    });
    if (!r) throw new NotFoundException();
    return this.adminView(r);
  }
  async nextOrder(kind: 'resource' | 'category') {
    const repo = kind === 'resource' ? this.resources : this.categories;
    const result = await repo
      .createQueryBuilder('r')
      .select('MAX(r.order)', 'maximum')
      .getRawOne<{ maximum: string | number | null }>();
    return { order: Number(result?.maximum ?? 0) + 1 };
  }
  async listCategories() {
    const [cats, items] = await Promise.all([
      this.categories.find({ order: { order: 'ASC', id: 'ASC' } }),
      this.resources.find(),
    ]);
    return cats.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      order: c.order,
      updatedAt: c.updatedAt?.toISOString() ?? null,
      missingArabic: missing(c.name),
      total: items.filter((r) => r.categoryId === c.id).length,
      published: items.filter(
        (r) => r.categoryId === c.id && r.status === 'Published',
      ).length,
    }));
  }
  async saveCategory(dto: CategoryInputDto, actor: AdminEntity, id?: string) {
    const name = this.text(dto.name, 'name');
    return this.locked(async (manager) => {
      const cats = manager.getRepository(ResourceCategoryEntity);
      const current = id ? await cats.findOne({ where: { id } }) : null;
      if (id && !current) throw new NotFoundException();
      const slug = this.categorySlug(name.en, dto.slug, current?.slug);
      await this.checkCategory(cats, dto.order, slug, id);
      const category = current ?? cats.create();
      const previous = current
        ? { name: current.name, slug: current.slug, order: current.order }
        : null;
      Object.assign(category, { name, slug, order: dto.order });
      const changed =
        !previous ||
        !isDeepStrictEqual(previous, {
          name: category.name,
          slug: category.slug,
          order: category.order,
        });
      if (changed) {
        await cats.save(category);
        await this.activity.record(
          {
            type: current
              ? 'resource_category_updated'
              : 'resource_category_added',
            adminId: actor.id,
            adminName: actor.fullName,
            itemId: category.id,
            itemName: name.en,
          },
          manager,
        );
      }
      return {
        id: category.id,
        name,
        slug,
        order: dto.order,
        updatedAt: category.updatedAt?.toISOString() ?? null,
      };
    });
  }
  async deleteCategory(id: string, actor: AdminEntity) {
    return this.locked(async (manager) => {
      const cats = manager.getRepository(ResourceCategoryEntity),
        resources = manager.getRepository(ResourceEntity);
      const cat = await this.categoryById(cats, id);
      const count = await resources.count({ where: { categoryId: id } });
      if (count)
        conflict(
          'category',
          `“${cat.name.en}” has ${count} file(s). Move them to another category first.`,
        );
      cat.deletedAt = new Date();
      await cats.save(cat);
      await this.activity.record(
        {
          type: 'item_deleted',
          adminId: actor.id,
          adminName: actor.fullName,
          itemType: 'category',
          itemName: cat.name.en,
          itemId: cat.id,
        },
        manager,
      );
    });
  }
  async saveResource(
    dto: ResourceInputDto,
    files: UploadedResourceFiles,
    actor: AdminEntity,
    id?: string,
  ) {
    const title = this.text(dto.title, 'title'),
      description = this.description(dto);
    if (
      (dto.removeEn && files.fileEn?.length) ||
      (dto.removeAr && files.fileAr?.length)
    )
      throw new BadRequestException('Cannot replace and remove the same file');
    const pending: { en?: ResourceFile; ar?: ResourceFile } = {};
    const created: ResourceFile[] = [];
    try {
      for (const [key, file] of [
        ['en', files.fileEn?.[0]],
        ['ar', files.fileAr?.[0]],
      ] as const)
        if (file) {
          const prepared = await this.storage.prepare(file);
          const saved = await this.storage.write(
            prepared.data,
            prepared.name,
            prepared.size,
          );
          pending[key] = saved;
          created.push(saved);
        }
      const result = await this.locked(async (manager) => {
        const repo = manager.getRepository(ResourceEntity),
          cats = manager.getRepository(ResourceCategoryEntity);
        const current = id ? await repo.findOne({ where: { id } }) : null;
        if (id && !current) throw new NotFoundException();
        const category = await this.categoryById(cats, dto.categoryId);
        await this.checkResourceOrder(repo, dto.order, id);
        const featured = dto.featured ?? current?.featured ?? false;
        if (
          featured &&
          !current?.featured &&
          (await repo.count({ where: { featured: true } })) >= 3
        )
          conflict(
            'featured',
            'Only 3 files can be featured. Un-feature another file first.',
          );
        const oldEn = current?.fileEn ?? null,
          oldAr = current?.fileAr ?? null;
        const previous = current
          ? {
              title: current.title,
              description: current.description,
              categoryId: current.categoryId,
              format: current.format,
              pages: current.pages,
              featured: current.featured,
              status: current.status,
              order: current.order,
              fileEn: current.fileEn,
              fileAr: current.fileAr,
            }
          : null;
        const resource = current ?? repo.create();
        Object.assign(resource, {
          title,
          description,
          categoryId: category.id,
          category,
          order: dto.order,
          format: dto.format ?? current?.format ?? 'PDF',
          pages: dto.pages !== undefined ? dto.pages : (current?.pages ?? null),
          featured,
          status: dto.status ?? current?.status ?? 'Published',
          fileEn: pending.en ?? (dto.removeEn ? null : oldEn),
          fileAr: pending.ar ?? (dto.removeAr ? null : oldAr),
        });
        const changed =
          !previous ||
          !isDeepStrictEqual(previous, {
            title: resource.title,
            description: resource.description,
            categoryId: resource.categoryId,
            format: resource.format,
            pages: resource.pages,
            featured: resource.featured,
            status: resource.status,
            order: resource.order,
            fileEn: resource.fileEn,
            fileAr: resource.fileAr,
          });
        if (changed) {
          await repo.save(resource);
          await this.activity.record(
            {
              type: current ? 'resource_updated' : 'resource_added',
              adminId: actor.id,
              adminName: actor.fullName,
              itemId: resource.id,
              itemName: title.en,
            },
            manager,
          );
        }
        return {
          resource,
          old: [
            oldEn !== resource.fileEn ? oldEn : null,
            oldAr !== resource.fileAr ? oldAr : null,
          ],
        };
      });
      for (const old of result.old)
        await this.storage
          .remove(old)
          .catch(() =>
            this.logger.warn('Unable to remove replaced resource file'),
          );
      return this.adminView(result.resource);
    } catch (error) {
      await Promise.all(
        created.map((f) =>
          this.storage
            .remove(f)
            .catch(() =>
              this.logger.warn('Unable to remove staged resource file'),
            ),
        ),
      );
      throw error;
    }
  }
  async deleteResource(id: string, actor: AdminEntity) {
    return this.locked(async (manager) => {
      const repo = manager.getRepository(ResourceEntity);
      const r = await repo.findOne({ where: { id } });
      if (!r) throw new NotFoundException();
      r.deletedAt = new Date();
      await repo.save(r);
      await this.activity.record(
        {
          type: 'item_deleted',
          adminId: actor.id,
          adminName: actor.fullName,
          itemType: 'file',
          itemName: r.title.en,
          itemId: r.id,
        },
        manager,
      );
    });
  }
  private validTrash(deletedAt: Date | null) {
    if (!deletedAt || deletedAt.getTime() <= Date.now() - RETENTION)
      throw new NotFoundException();
  }
  async restoreCategory(id: string, actor: AdminEntity) {
    return this.locked(async (manager) => {
      const repo = manager.getRepository(ResourceCategoryEntity);
      const c = await repo.findOne({ where: { id }, withDeleted: true });
      if (!c) throw new NotFoundException();
      this.validTrash(c.deletedAt);
      const other = await repo.findOne({ where: { slug: c.slug } });
      if (other)
        conflict(
          'slug',
          `Can’t restore “${c.name.en}”: its slug “${c.slug}” is now used by “${other.name.en}”. Change that category’s slug first.`,
        );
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
        id: c.id,
        name: c.name,
        slug: c.slug,
        order: c.order,
        adjustments: adjustment.message ? [adjustment.message] : [],
      };
    });
  }
  async restoreResource(id: string, actor: AdminEntity) {
    return this.locked(async (manager) => {
      const repo = manager.getRepository(ResourceEntity);
      const r = await repo.findOne({ where: { id }, withDeleted: true });
      if (!r) throw new NotFoundException();
      this.validTrash(r.deletedAt);
      const categoryRepo = manager.getRepository(ResourceCategoryEntity);
      const category = await categoryRepo.findOne({
        where: { id: r.categoryId },
        withDeleted: true,
      });
      if (!category || category.deletedAt)
        return conflict(
          'categoryId',
          `Restore the category “${category?.name.en ?? ''}” first. This file belongs to it.`,
        );
      const adjustment = await adjustRestoredOrder(repo, r.order);
      const adjustments = adjustment.message ? [adjustment.message] : [];
      r.order = adjustment.order;
      if (
        r.featured &&
        (await repo.count({ where: { featured: true } })) >= 3
      ) {
        r.featured = false;
        adjustments.push(
          '“Featured” was turned off because 3 items already use it.',
        );
      }
      r.deletedAt = null;
      r.category = category;
      await repo.save(r);
      await this.activity.record(
        {
          type: 'item_restored',
          adminId: actor.id,
          adminName: actor.fullName,
          itemId: r.id,
          itemName: r.title.en,
        },
        manager,
      );
      return { ...this.adminView(r), adjustments };
    });
  }
  async publicLibrary(slug?: string) {
    const [categories, items] = await Promise.all([
      this.categories.find({ order: { order: 'ASC', id: 'ASC' } }),
      this.resources.find({
        where: { status: 'Published' },
        relations: ['category'],
        order: { order: 'ASC', id: 'ASC' },
      }),
    ]);
    const available = items.filter(
      (r) => !!r.category && !r.category.deletedAt,
    );
    const counts = new Map<string, number>();
    for (const item of available) counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1);
    return {
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        order: c.order,
        published: counts.get(c.id) ?? 0,
      })),
      hero: available
        .filter((r) => r.featured)
        .slice(0, 3)
        .map((r) => this.publicView(r)),
      resources: available
        .filter((r) => !slug || r.category.slug === slug)
        .map((r) => this.publicView(r)),
    };
  }
  async publicFile(id: string, lang: 'EN' | 'AR') {
    const r = await this.resources.findOne({
      where: { id, status: 'Published' },
      relations: ['category'],
    });
    if (
      !r ||
      !r.category ||
      r.category.deletedAt ||
      r.format !== 'PDF' ||
      !r.fileEn
    )
      throw new NotFoundException();
    const file = lang === 'AR' ? (r.fileAr ?? r.fileEn) : r.fileEn;
    try {
      return { stream: await this.storage.open(file), file };
    } catch {
      throw new NotFoundException();
    }
  }
  async dashboard() {
    const [items, cats] = await Promise.all([
      this.resources.find(),
      this.categories.find(),
    ]);
    return {
      published: items.filter((x) => x.status === 'Published').length,
      withoutEnglishFile: items.filter((x) => x.format === 'PDF' && !x.fileEn)
        .length,
      missingArabic:
        items.reduce(
          (n, x) => n + missing(x.title) + missing(x.description),
          0,
        ) + cats.reduce((n, c) => n + missing(c.name), 0),
    };
  }
}
