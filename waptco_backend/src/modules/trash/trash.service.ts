import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isUUID } from 'class-validator';
import { randomUUID } from 'crypto';
import { EntityManager, Repository } from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { EnquiriesService } from '../enquiries/enquiries.service';
import { EnquiryEntity } from '../enquiries/entities/enquiry.entity';
import { PartnersTechnologiesService } from '../partners-technologies/partners-technologies.service';
import { PartnersMediaService } from '../partners-technologies/partners-media.service';
import { PartnerEntity } from '../partners-technologies/entities/partner.entity';
import { TechnologyCategoryEntity } from '../partners-technologies/entities/technology-category.entity';
import { ResourcesService } from '../resources/resources.service';
import {
  ResourceEntity,
  ResourceFile,
} from '../resources/entities/resource.entity';
import { ResourceCategoryEntity } from '../resources/entities/resource-category.entity';
import { ResourceStorageService } from '../resources/resource-storage.service';
import { TrashQueryDto, TrashType } from './dto/trash-query.dto';
import { ChemicalCatalogueRowEntity } from '../chemical-catalogue/entities/chemical-catalogue-row.entity';
import { ChemicalCatalogueService } from '../chemical-catalogue/chemical-catalogue.service';
import { AdminsService } from '../admins/admins.service';

const RETENTION = 30 * 86400000;
type TrashRow = {
  id: string;
  type: TrashType;
  module: string;
  name: string;
  deletedAt: Date;
  updatedAt: Date;
};
const labels: Record<TrashType, string> = {
  enquiry: 'Enquiries',
  resource: 'Resources',
  'resource-category': 'Resource categories',
  partner: 'Partners & Technologies',
  'technology-category': 'Technology categories',
  'chemical-catalogue': 'Chemical Catalogue',
  admin: 'Admins',
};
@Injectable()
export class TrashService implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  private running = false;
  private readonly logger = new Logger(TrashService.name);
  constructor(
    @InjectRepository(EnquiryEntity)
    private readonly enquiries: Repository<EnquiryEntity>,
    @InjectRepository(ResourceEntity)
    private readonly resources: Repository<ResourceEntity>,
    @InjectRepository(ResourceCategoryEntity)
    private readonly resourceCategories: Repository<ResourceCategoryEntity>,
    @InjectRepository(PartnerEntity)
    private readonly partners: Repository<PartnerEntity>,
    @InjectRepository(TechnologyCategoryEntity)
    private readonly technologyCategories: Repository<TechnologyCategoryEntity>,
    private readonly enquiryService: EnquiriesService,
    private readonly resourceService: ResourcesService,
    private readonly partnerService: PartnersTechnologiesService,
    private readonly activity: ActivityLogService,
    private readonly resourceStorage: ResourceStorageService,
    private readonly partnerMedia: PartnersMediaService,
    @InjectRepository(ChemicalCatalogueRowEntity)
    private readonly catalogueRows: Repository<ChemicalCatalogueRowEntity>,
    private readonly catalogue: ChemicalCatalogueService,
    @InjectRepository(AdminEntity)
    private readonly admins: Repository<AdminEntity>,
    private readonly adminsService: AdminsService,
  ) {}
  onModuleInit() {
    void this.runCleanup();
    this.timer = setInterval(() => void this.runCleanup(), 60 * 60 * 1000);
    this.timer.unref();
  }
  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }
  private async all(): Promise<TrashRow[]> {
    const [
      enquiries,
      resources,
      categories,
      partners,
      technologies,
      catalogue,
      admins,
    ] = await Promise.all([
      this.enquiries.find({ withDeleted: true }),
      this.resources.find({ withDeleted: true }),
      this.resourceCategories.find({ withDeleted: true }),
      this.partners.find({ withDeleted: true }),
      this.technologyCategories.find({ withDeleted: true }),
      this.catalogueRows.find({ withDeleted: true }),
      this.admins.find({
        withDeleted: true,
        select: ['id', 'fullName', 'email', 'deletedAt', 'updatedAt'],
      }),
    ]);
    const row = (
      type: TrashType,
      id: string,
      name: string,
      deletedAt: Date | null,
      updatedAt: Date | null,
    ): TrashRow | null =>
      deletedAt
        ? { type, id, name, module: labels[type], deletedAt, updatedAt: updatedAt ?? deletedAt }
        : null;
    return [
      ...enquiries.map((e) =>
        row(
          'enquiry',
          `E${e.id}`,
          `${e.fullName} — ${e.organisation}`,
          e.deletedAt,
          e.updatedAt,
        ),
      ),
      ...resources.map((e) => row('resource', e.id, e.title.en, e.deletedAt, e.updatedAt)),
      ...categories.map((e) =>
        row('resource-category', e.id, e.name.en, e.deletedAt, e.updatedAt),
      ),
      ...partners.map((e) => row('partner', e.id, e.name.en, e.deletedAt, e.updatedAt)),
      ...technologies.map((e) =>
        row('technology-category', e.id, e.name.en, e.deletedAt, e.updatedAt),
      ),
      ...catalogue.map((e) =>
        row('chemical-catalogue', e.id, e.category.en, e.deletedAt, e.updatedAt),
      ),
      ...admins.map((e) =>
        row('admin', e.id, `${e.fullName} (${e.email})`, e.deletedAt, e.updatedAt),
      ),
    ].filter((r): r is TrashRow => r !== null);
  }
  async list(query: TrashQueryDto = {}, now = new Date()) {
    const items = (await this.all())
      .filter((r) => r.deletedAt.getTime() + RETENTION > now.getTime())
      .sort(
        (a, b) =>
          b.deletedAt.getTime() - a.deletedAt.getTime() ||
          a.type.localeCompare(b.type) ||
          a.id.localeCompare(b.id),
      );
    const modules = [...new Set(items.map((x) => x.module))].sort();
    const q = query.q?.trim().toLocaleLowerCase();
    const filtered = items.filter(
      (x) =>
        (!q || x.name.toLocaleLowerCase().includes(q)) &&
        (!query.module || query.module === x.module),
    );
    const dateTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Riyadh',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    const date = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Riyadh',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    return {
      data: filtered.map((x) => ({
        ...x,
        expiresAt: new Date(x.deletedAt.getTime() + RETENTION),
        deletedAtRiyadh: dateTime.format(x.deletedAt),
        expiresAtRiyadh: date.format(
          new Date(x.deletedAt.getTime() + RETENTION),
        ),
      })),
      meta: { displayed: filtered.length, total: items.length, modules },
    };
  }
  private validateId(type: TrashType, id: string) {
    if (type === 'enquiry') {
      if (!/^E[1-9]\d{0,9}$/.test(id) || Number(id.slice(1)) > 4294967295)
        throw new NotFoundException();
    } else if (!isUUID(id)) throw new NotFoundException();
  }
  async restore(type: TrashType, id: string, actor: AdminEntity) {
    this.validateId(type, id);
    if (type === 'enquiry') {
      const item = await this.enquiryService.restore(id, actor);
      return {
        name: `${item.fullName} — ${item.organisation}`,
        adjustments: [],
      };
    }
    if (type === 'resource') {
      const item = await this.resourceService.restoreResource(id, actor);
      return { name: item.title.en, adjustments: item.adjustments };
    }
    if (type === 'resource-category') {
      const item = await this.resourceService.restoreCategory(id, actor);
      return { name: item.name.en, adjustments: item.adjustments };
    }
    if (type === 'partner') {
      const item = await this.partnerService.restorePartner(id, actor);
      return { name: item.name.en, adjustments: item.adjustments };
    }
    if (type === 'chemical-catalogue') {
      const item = await this.catalogue.restore(id, actor);
      return { name: item.category.en, adjustments: item.adjustments };
    }
    if (type === 'admin') {
      const item = await this.adminsService.restore(id, actor);
      return {
        name: `${item.fullName} (${item.email})`,
        adjustments: item.adjustments,
      };
    }
    const item = await this.partnerService.restoreCategory(id, actor);
    return { name: item.name.en, adjustments: item.adjustments };
  }
  private async enqueue(
    manager: EntityManager,
    storage: 'resource' | 'partner',
    data: ResourceFile | string,
  ) {
    await manager.query(
      'INSERT INTO trash_file_cleanup (id, storage_type, file_data, created_at) VALUES (?, ?, ?, ?)',
      [
        randomUUID(),
        storage,
        JSON.stringify(typeof data === 'string' ? { url: data } : data),
        new Date(),
      ],
    );
  }
  async permanentlyDelete(
    type: TrashType,
    id: string,
    actor?: AdminEntity,
    expiredOnly = false,
    now = new Date(),
  ) {
    this.validateId(type, id);
    await this.enquiries.manager.transaction(async (manager) => {
      if (type === 'resource' || type === 'resource-category') {
        const lock = await manager.query<unknown[]>(
          'SELECT id FROM resource_mutation_lock WHERE id = 1 FOR UPDATE',
        );
        if (lock.length !== 1) throw new Error('Resource lock row missing');
      }
      if (type === 'partner' || type === 'technology-category') {
        const lock = await manager.query<unknown[]>(
          'SELECT id FROM partners_mutation_lock WHERE id = 1 FOR UPDATE',
        );
        if (lock.length !== 1) throw new Error('Partners lock row missing');
      }
      if (type === 'chemical-catalogue') {
        const lock = await manager.query<unknown[]>(
          'SELECT id FROM chemical_catalogue_state WHERE id = 1 FOR UPDATE',
        );
        if (lock.length !== 1)
          throw new Error('Chemical catalogue state row missing');
      }
      if (type === 'admin') {
        const lock = await manager.query<unknown[]>(
          'SELECT id FROM admin_mutation_lock WHERE id = 1 FOR UPDATE',
        );
        if (lock.length !== 1) throw new Error('Admin lock row missing');
      }
      let name: string;
      if (type === 'enquiry') {
        const repo = manager.getRepository(EnquiryEntity);
        const item = await repo
          .createQueryBuilder('e')
          .withDeleted()
          .setLock('pessimistic_write')
          .where('e.id = :id', { id: Number(id.slice(1)) })
          .getOne();
        this.assertDeleted(item?.deletedAt, expiredOnly, now);
        name = `${item!.fullName} — ${item!.organisation}`;
        await repo.delete(item!.id);
      } else if (type === 'resource') {
        const repo = manager.getRepository(ResourceEntity);
        const item = await repo.findOne({ where: { id }, withDeleted: true });
        this.assertDeleted(item?.deletedAt, expiredOnly, now);
        name = item!.title.en;
        for (const file of [item!.fileEn, item!.fileAr])
          if (file) await this.enqueue(manager, 'resource', file);
        await repo.delete(id);
      } else if (type === 'resource-category') {
        const repo = manager.getRepository(ResourceCategoryEntity);
        const item = await repo.findOne({ where: { id }, withDeleted: true });
        this.assertDeleted(item?.deletedAt, expiredOnly, now);
        name = item!.name.en;
        if (
          await manager
            .getRepository(ResourceEntity)
            .count({ where: { categoryId: id }, withDeleted: true })
        )
          throw new ConflictException(
            'This category still has associated resources.',
          );
        await repo.delete(id);
      } else if (type === 'partner') {
        const repo = manager.getRepository(PartnerEntity);
        const item = await repo.findOne({ where: { id }, withDeleted: true });
        this.assertDeleted(item?.deletedAt, expiredOnly, now);
        name = item!.name.en;
        await this.enqueue(manager, 'partner', item!.logo);
        await repo.delete(id);
      } else if (type === 'admin') {
        const repo = manager.getRepository(AdminEntity);
        const item = await repo.findOne({
          where: { id },
          withDeleted: true,
          lock: { mode: 'pessimistic_write' },
        });
        this.assertDeleted(item?.deletedAt, expiredOnly, now);
        name = `${item!.fullName} (${item!.email})`;
        await repo.delete(id);
      } else if (type === 'chemical-catalogue') {
        const repo = manager.getRepository(ChemicalCatalogueRowEntity);
        const item = await repo.findOne({ where: { id }, withDeleted: true });
        this.assertDeleted(item?.deletedAt, expiredOnly, now);
        name = item!.category.en;
        await repo.delete(id);
      } else {
        const repo = manager.getRepository(TechnologyCategoryEntity);
        const item = await repo.findOne({ where: { id }, withDeleted: true });
        this.assertDeleted(item?.deletedAt, expiredOnly, now);
        name = item!.name.en;
        await repo.delete(id);
      }
      if (actor)
        await this.activity.record(
          {
            type: 'item_permanently_deleted',
            itemId: id,
            itemName: name,
            adminId: actor.id,
            adminName: actor.fullName,
          },
          manager,
        );
    });
    await this.cleanFiles().catch((error) =>
      this.logger.warn(
        `File cleanup will be retried: ${error instanceof Error ? error.message : 'unknown error'}`,
      ),
    );
  }
  private assertDeleted(
    deletedAt: Date | null | undefined,
    expiredOnly: boolean,
    now: Date,
  ) {
    if (
      !deletedAt ||
      (expiredOnly && deletedAt.getTime() + RETENTION > now.getTime())
    )
      throw new NotFoundException();
  }
  async cleanFiles() {
    const pending = await this.enquiries.manager.query<Array<{ id: string }>>(
      'SELECT id FROM trash_file_cleanup ORDER BY created_at, id LIMIT 100',
    );
    for (const candidate of pending) {
      try {
        await this.enquiries.manager.transaction(async (manager) => {
          const rows = await manager.query<
            Array<{
              id: string;
              storage_type: string;
              file_data: string | ResourceFile;
            }>
          >(
            'SELECT id, storage_type, file_data FROM trash_file_cleanup WHERE id = ? FOR UPDATE',
            [candidate.id],
          );
          if (!rows.length) return false;
          const row = rows[0];
          const data: unknown =
            typeof row.file_data === 'string'
              ? JSON.parse(row.file_data)
              : row.file_data;
          if (
            row.storage_type === 'partner' &&
            data &&
            typeof data === 'object' &&
            'url' in data &&
            typeof data.url === 'string'
          )
            await this.partnerMedia.remove(data.url);
          else if (
            row.storage_type === 'resource' &&
            data &&
            typeof data === 'object' &&
            'key' in data &&
            typeof data.key === 'string'
          )
            await this.resourceStorage.remove(data as ResourceFile);
          else throw new Error('Invalid cleanup record');
          await manager.query('DELETE FROM trash_file_cleanup WHERE id = ?', [
            row.id,
          ]);
          return true;
        });
      } catch (error) {
        this.logger.warn(
          `File cleanup will be retried: ${error instanceof Error ? error.message : 'unknown error'}`,
        );
      }
    }
  }
  async runCleanup(now = new Date()) {
    if (this.running) return;
    this.running = true;
    try {
      const expired = (await this.all())
        .filter((x) => x.deletedAt.getTime() + RETENTION <= now.getTime())
        .sort(
          (a, b) =>
            (a.type === 'resource-category' ? 1 : 0) -
            (b.type === 'resource-category' ? 1 : 0),
        );
      for (const item of expired) {
        try {
          await this.permanentlyDelete(
            item.type,
            item.id,
            undefined,
            true,
            now,
          );
        } catch (error) {
          if (!(error instanceof NotFoundException))
            this.logger.warn(
              `Trash cleanup deferred for ${item.type}: ${error instanceof Error ? error.message : 'unknown error'}`,
            );
        }
      }
      await this.cleanFiles();
    } catch (error) {
      this.logger.error(
        `Trash cleanup failed: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    } finally {
      this.running = false;
    }
  }
}
