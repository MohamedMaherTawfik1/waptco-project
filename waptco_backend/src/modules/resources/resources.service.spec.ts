jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { ResourceCategoryEntity } from './entities/resource-category.entity';
import { ResourceEntity, ResourceFile } from './entities/resource.entity';
import { ResourceStorageService } from './resource-storage.service';
import { ResourcesService } from './resources.service';
const actor = {
  id: '00000000-0000-4000-8000-000000000001',
  fullName: 'Editor',
} as AdminEntity;
class FakeRepo<T extends { id: string; deletedAt: Date | null }> {
  rows: T[] = [];
  create(): T {
    return { id: randomUUID(), deletedAt: null } as T;
  }
  save(item: T): Promise<T> {
    const i = this.rows.findIndex((x) => x.id === item.id);
    if (i < 0) this.rows.push(item);
    else this.rows[i] = item;
    return Promise.resolve(item);
  }
  findOne(options: {
    where: Partial<T>;
    withDeleted?: boolean;
  }): Promise<T | null> {
    return Promise.resolve(
      this.rows.find(
        (x) =>
          (options.withDeleted || !x.deletedAt) &&
          Object.entries(options.where).every(
            ([k, v]) => x[k as keyof T] === v,
          ),
      ) ?? null,
    );
  }
  find(options?: { where?: Partial<T> }): Promise<T[]> {
    return Promise.resolve(
      this.rows
        .filter(
          (x) =>
            !x.deletedAt &&
            Object.entries(options?.where ?? {}).every(
              ([k, v]) => x[k as keyof T] === v,
            ),
        )
        .sort(
          (a, b) =>
            Number((a as T & { order: number }).order) -
            Number((b as T & { order: number }).order),
        ),
    );
  }
  async count(options?: { where?: Partial<T> }): Promise<number> {
    return (await this.find(options)).length;
  }
  createQueryBuilder() {
    let q = '',
      categoryId = '';
    const b = {
      leftJoinAndSelect: () => b,
      andWhere: (_sql: string, args: { q?: string; categoryId?: string }) => {
        q = args.q?.slice(1, -1) ?? q;
        categoryId = args.categoryId ?? categoryId;
        return b;
      },
      orderBy: () => b,
      addOrderBy: () => b,
      select: () => b,
      getMany: async () =>
        (await this.find()).filter((row) => {
          const x = row as T & { title: { en: string }; categoryId: string };
          return (
            (!q || x.title.en.includes(q)) &&
            (!categoryId || x.categoryId === categoryId)
          );
        }),
      getRawOne: async () => ({
        maximum: Math.max(
          0,
          ...(await this.find()).map((x) =>
            Number((x as T & { order: number }).order),
          ),
        ),
      }),
    };
    return b;
  }
}
function setup() {
  const resource = new FakeRepo<ResourceEntity>(),
    category = new FakeRepo<ResourceCategoryEntity>();
  const activity = { record: jest.fn(() => Promise.resolve({})) };
  const storage = {
    prepare: jest.fn(() =>
      Promise.resolve({ data: Buffer.from('pdf'), name: 'file.pdf', size: 3 }),
    ),
    write: jest.fn(() =>
      Promise.resolve({ key: 'new.pdf', name: 'file.pdf', size: 3 }),
    ),
    remove: jest.fn(() => Promise.resolve()),
    open: jest.fn(() => Promise.resolve({})),
  };
  let queue = Promise.resolve();
  const manager = {
    query: () => Promise.resolve([{ id: 1 }]),
    getRepository: (entity: unknown) =>
      entity === ResourceEntity ? resource : category,
  };
  const transaction = <T>(
    fn: (m: typeof manager) => Promise<T>,
  ): Promise<T> => {
    const action = queue.then(async () => {
      const beforeR = structuredClone(resource.rows),
        beforeC = structuredClone(category.rows);
      try {
        return await fn(manager);
      } catch (e) {
        resource.rows = beforeR;
        category.rows = beforeC;
        throw e;
      }
    });
    queue = action.then(
      () => undefined,
      () => undefined,
    );
    return action;
  };
  Object.assign(resource, { manager: { transaction } });
  const service = new ResourcesService(
    resource as unknown as Repository<ResourceEntity>,
    category as unknown as Repository<ResourceCategoryEntity>,
    activity as unknown as ActivityLogService,
    storage as unknown as ResourceStorageService,
  );
  return { service, resource, category, activity, storage };
}
const categoryDto = (order: number, slug = `category-${order}`) => ({
  name: { en: `Category ${order}`, ar: `فئة ${order}` },
  slug,
  order,
});
const resourceDto = (
  categoryId: string,
  order: number,
  featured = false,
  status: 'Published' | 'Hidden' = 'Published',
) => ({
  title: { en: `File ${order}`, ar: `ملف ${order}` },
  description: { en: '', ar: '' },
  categoryId,
  order,
  featured,
  status,
});
const upload = {
  fileEn: [
    {
      originalname: 'file.pdf',
      mimetype: 'application/pdf',
      buffer: Buffer.from('pdf'),
      size: 3,
    } as Express.Multer.File,
  ],
};
describe('Resources service', () => {
  it('rejects duplicate Order and Slug and blocks category deletion with hidden resources', async () => {
    const x = setup();
    const c = await x.service.saveCategory(categoryDto(1), actor);
    await expect(
      x.service.saveCategory(categoryDto(1, 'other'), actor),
    ).rejects.toMatchObject({
      fields: {
        order: [
          'Order 1 is already used by “Category 1”. Choose another number.',
        ],
      },
    });
    await expect(
      x.service.saveCategory(categoryDto(2, 'category-1'), actor),
    ).rejects.toMatchObject({
      fields: { slug: ['This slug is already used by “Category 1”.'] },
    });
    await x.service.saveResource(
      resourceDto(c.id, 1, false, 'Hidden'),
      {},
      actor,
    );
    await expect(x.service.deleteCategory(c.id, actor)).rejects.toMatchObject({
      fields: {
        category: [
          '“Category 1” has 1 file(s). Move them to another category first.',
        ],
      },
    });
    await expect(
      x.service.saveResource(resourceDto(c.id, 1), {}, actor),
    ).rejects.toMatchObject({
      fields: {
        order: ['Order 1 is already used by “File 1”. Choose another number.'],
      },
    });
  });
  it('serializes concurrent featured additions including hidden resources', async () => {
    const x = setup();
    const c = await x.service.saveCategory(categoryDto(1), actor);
    await x.service.saveResource(resourceDto(c.id, 1, true), {}, actor);
    await x.service.saveResource(
      resourceDto(c.id, 2, true, 'Hidden'),
      {},
      actor,
    );
    const result = await Promise.allSettled([
      x.service.saveResource(resourceDto(c.id, 3, true), {}, actor),
      x.service.saveResource(resourceDto(c.id, 4, true), {}, actor),
    ]);
    expect(result.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await x.resource.count({ where: { featured: true } })).toBe(3);
  });
  it('serializes file creation against category deletion and rejects duplicate concurrent order', async () => {
    const x = setup();
    const c = await x.service.saveCategory(categoryDto(1), actor);
    const results = await Promise.allSettled([
      x.service.saveResource(resourceDto(c.id, 1), {}, actor),
      x.service.deleteCategory(c.id, actor),
    ]);
    expect(results.map((r) => r.status)).toEqual(['fulfilled', 'rejected']);
    const conflict = await Promise.allSettled([
      x.service.saveResource(resourceDto(c.id, 2), {}, actor),
      x.service.saveResource(resourceDto(c.id, 2), {}, actor),
    ]);
    expect(conflict.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });
  it('filters the admin list without changing totals and preserves a category slug on rename', async () => {
    const x = setup();
    const c = await x.service.saveCategory(categoryDto(1), actor);
    await x.service.saveResource(resourceDto(c.id, 1, true), {}, actor);
    await x.service.saveResource(resourceDto(c.id, 2), {}, actor);
    const list = await x.service.list({ q: 'File 2', categoryId: c.id });
    expect(list.meta).toEqual({ displayed: 1, total: 2, featured: 1 });
    const updated = await x.service.saveCategory(
      { name: { en: 'Renamed', ar: 'اسم' }, order: 1 },
      actor,
      c.id,
    );
    expect(updated.slug).toBe('category-1');
  });
  it('only exposes published files and implements EN required, AR fallback and Listing', async () => {
    const x = setup();
    const c = await x.service.saveCategory(categoryDto(1), actor);
    const ar: ResourceFile = { key: 'ar.pdf', name: 'ar.pdf', size: 10 };
    const en: ResourceFile = { key: 'en.pdf', name: 'en.pdf', size: 20 };
    const r = await x.service.saveResource(
      resourceDto(c.id, 1, true),
      {},
      actor,
    );
    const saved = x.resource.rows.find((v) => v.id === r.id)!;
    saved.fileAr = ar;
    let library = await x.service.publicLibrary();
    expect(library.resources[0].fileState).toBe('File not yet supplied');
    expect(library.resources[0].files.AR).toBeNull();
    await expect(x.service.publicFile(r.id, 'AR')).rejects.toThrow();
    saved.fileEn = en;
    saved.fileAr = null;
    await x.service.publicFile(r.id, 'AR');
    expect(x.storage.open).toHaveBeenLastCalledWith(en);
    saved.format = 'Listing';
    saved.pages = 7;
    library = await x.service.publicLibrary();
    expect(library.resources[0].pages).toBeNull();
    expect(library.resources[0].files.EN).toBeNull();
    await expect(x.service.publicFile(r.id, 'EN')).rejects.toThrow();
    saved.format = 'PDF';
    saved.status = 'Hidden';
    await expect(x.service.publicFile(r.id, 'EN')).rejects.toThrow();
    expect((await x.service.publicLibrary()).resources).toHaveLength(0);
  });
  it('deletes new files after failed save and retains old attachments', async () => {
    const x = setup();
    const c = await x.service.saveCategory(categoryDto(1), actor);
    const r = await x.service.saveResource(resourceDto(c.id, 1), {}, actor);
    const old: ResourceFile = { key: 'old.pdf', name: 'old.pdf', size: 10 };
    x.resource.rows[0].fileEn = old;
    x.activity.record.mockRejectedValueOnce(new Error('audit failed'));
    await expect(
      x.service.saveResource(resourceDto(c.id, 1), upload, actor, r.id),
    ).rejects.toThrow('audit failed');
    expect(x.resource.rows[0].fileEn).toEqual(old);
    expect(x.storage.remove).toHaveBeenCalledWith({
      key: 'new.pdf',
      name: 'file.pdf',
      size: 3,
    });
    expect(x.storage.remove).not.toHaveBeenCalledWith(old);
  });
  it('retains attachments in Trash and moves a restored resource with reused order', async () => {
    const x = setup();
    const c = await x.service.saveCategory(categoryDto(1), actor);
    const r = await x.service.saveResource(resourceDto(c.id, 1), {}, actor);
    const file: ResourceFile = { key: 'keep.pdf', name: 'keep.pdf', size: 3 };
    x.resource.rows[0].fileEn = file;
    await x.service.deleteResource(r.id, actor);
    expect(x.resource.rows[0].fileEn).toEqual(file);
    await expect(x.service.publicFile(r.id, 'EN')).rejects.toThrow();
    await x.service.saveResource(resourceDto(c.id, 1), {}, actor);
    const restored = await x.service.restoreResource(r.id, actor);
    expect(restored.order).toBe(2);
    expect(restored.adjustments).toEqual([
      'Its order number was taken, so it moved to the end (Order 2).',
    ]);
    expect(restored.fileEn).toEqual({ name: 'keep.pdf', size: 3 });
  });
  it('prevents restoration after 30 days and rejects a reused category slug', async () => {
    const x = setup();
    const c = await x.service.saveCategory(categoryDto(1), actor);
    await x.service.deleteCategory(c.id, actor);
    await x.service.saveCategory(categoryDto(2, c.slug), actor);
    await expect(x.service.restoreCategory(c.id, actor)).rejects.toMatchObject({
      fields: {
        slug: [
          'Can’t restore “Category 1”: its slug “category-1” is now used by “Category 2”. Change that category’s slug first.',
        ],
      },
    });
    x.category.rows.find((row) => row.id === c.id)!.deletedAt = new Date(
      Date.now() - 30 * 86400000,
    );
    await expect(x.service.restoreCategory(c.id, actor)).rejects.toThrow();
  });
  it('corrects both reused order and the featured limit during restoration', async () => {
    const x = setup();
    const c = await x.service.saveCategory(categoryDto(1), actor);
    const deleted = await x.service.saveResource(
      resourceDto(c.id, 1, true),
      {},
      actor,
    );
    await x.service.deleteResource(deleted.id, actor);
    await x.service.saveResource(resourceDto(c.id, 1, true), {}, actor);
    await x.service.saveResource(
      resourceDto(c.id, 2, true, 'Hidden'),
      {},
      actor,
    );
    await x.service.saveResource(resourceDto(c.id, 3, true), {}, actor);
    const restored = await x.service.restoreResource(deleted.id, actor);
    expect(restored).toMatchObject({
      order: 4,
      featured: false,
      adjustments: [
        'Its order number was taken, so it moved to the end (Order 4).',
        '“Featured” was turned off because 3 items already use it.',
      ],
    });
    expect(x.activity.record).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'item_restored', itemId: deleted.id }),
      expect.anything(),
    );
  });
  it('requires the category to be restored before a deleted resource', async () => {
    const x = setup();
    const c = await x.service.saveCategory(categoryDto(1), actor);
    const r = await x.service.saveResource(resourceDto(c.id, 1), {}, actor);
    await x.service.deleteResource(r.id, actor);
    await x.service.deleteCategory(c.id, actor);
    await expect(x.service.restoreResource(r.id, actor)).rejects.toMatchObject({
      fields: {
        categoryId: [
          'Restore the category “Category 1” first. This file belongs to it.',
        ],
      },
    });
  });
  it('keeps public and dashboard counts aligned and excludes Listing from missing EN', async () => {
    const x = setup();
    const c = await x.service.saveCategory(categoryDto(1), actor);
    await x.service.saveResource(resourceDto(c.id, 1, true), {}, actor);
    await x.service.saveResource(
      { ...resourceDto(c.id, 2), format: 'Listing' },
      {},
      actor,
    );
    await x.service.saveResource(
      resourceDto(c.id, 3, false, 'Hidden'),
      {},
      actor,
    );
    const dashboard = await x.service.dashboard(),
      library = await x.service.publicLibrary(),
      categories = await x.service.listCategories();
    expect(dashboard).toEqual({
      published: 2,
      withoutEnglishFile: 2,
      missingArabic: 0,
    });
    expect(library.resources).toHaveLength(2);
    expect(library.hero).toHaveLength(1);
    expect(library.categories[0].published).toBe(2);
    expect(categories[0]).toMatchObject({ total: 3, published: 2 });
  });
});
