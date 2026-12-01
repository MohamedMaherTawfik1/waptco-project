import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { isDeepStrictEqual } from 'node:util';
import { AppException } from '../../common/errors/app.exception';
import { adjustRestoredOrder } from '../../common/utils/restore-order.util';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { ChemicalCatalogueInputDto } from './dto/chemical-catalogue-input.dto';
import {
  ChemicalCatalogueRowEntity,
  LocalizedText,
} from './entities/chemical-catalogue-row.entity';
import { ChemicalCatalogueStateEntity } from './entities/chemical-catalogue-state.entity';

const labels = {
  'On enquiry': { en: 'On enquiry', ar: 'عند الطلب' },
  'In stock': { en: 'In stock', ar: 'متوفر' },
  Custom: { en: 'Custom', ar: 'حسب الطلب' },
} as const;
const monthsEn = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const monthsAr = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];
const missing = (text: LocalizedText) =>
  text?.en?.trim() && !text?.ar?.trim() ? 1 : 0;
export function updatedView(date: Date | null) {
  if (!date) return { updatedAt: null, updatedMonth: null };
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Riyadh',
    month: 'numeric',
    year: 'numeric',
  }).formatToParts(date);
  const month = Number(parts.find((p) => p.type === 'month')?.value),
    year = Number(parts.find((p) => p.type === 'year')?.value);
  return {
    updatedAt: date.toISOString(),
    updatedMonth: {
      en: `${monthsEn[month - 1]} ${year}`,
      ar: `${monthsAr[month - 1]} ${year}`,
    },
  };
}
@Injectable()
export class ChemicalCatalogueService {
  constructor(
    @InjectRepository(ChemicalCatalogueRowEntity)
    private readonly rows: Repository<ChemicalCatalogueRowEntity>,
    @InjectRepository(ChemicalCatalogueStateEntity)
    private readonly state: Repository<ChemicalCatalogueStateEntity>,
    private readonly activity: ActivityLogService,
  ) {}
  private locked<T>(fn: (manager: EntityManager) => Promise<T>) {
    return this.rows.manager.transaction(async (manager) => {
      const lock = await manager.query<unknown[]>(
        'SELECT id FROM chemical_catalogue_state WHERE id = 1 FOR UPDATE',
      );
      if (lock.length !== 1)
        throw new Error('Chemical catalogue state row missing');
      return fn(manager);
    });
  }
  private async touch(manager: EntityManager) {
    await manager
      .getRepository(ChemicalCatalogueStateEntity)
      .update({ id: 1 }, { updatedAt: new Date() });
  }
  private validate(dto: ChemicalCatalogueInputDto) {
    const fields: Record<string, string[]> = {};
    const category = {
      en: dto.category?.en?.trim() ?? '',
      ar: dto.category?.ar?.trim() ?? '',
    };
    if (!category.en) fields['category.en'] = ['English text is required.'];
    if (!category.ar) fields['category.ar'] = ['Arabic text is required.'];
    if (!Array.isArray(dto.families) || !dto.families.length)
      fields.families = ['Add at least 1 item.'];
    const families = (dto.families ?? []).map((item, index) => {
      const value = { en: item?.en?.trim() ?? '', ar: item?.ar?.trim() ?? '' };
      if (!value.en)
        fields[`families.${index}.en`] = ['Fill in or remove empty rows.'];
      if (!value.ar)
        fields[`families.${index}.ar`] = [
          'Arabic text is required for every item.',
        ];
      return value;
    });
    if (!Object.prototype.hasOwnProperty.call(labels, dto.availability))
      fields.availability = ['Please select an option.'];
    if (!Number.isInteger(dto.order) || dto.order < 1)
      fields.order = [
        dto.order == null
          ? 'Order is required.'
          : 'Enter a whole number, 1 or more.',
      ];
    if (Object.keys(fields).length)
      throw new AppException(
        'VALIDATION_ERROR',
        HttpStatus.BAD_REQUEST,
        fields,
      );
    return { category, families };
  }
  private view(row: ChemicalCatalogueRowEntity) {
    return {
      id: row.id,
      updatedAt: row.updatedAt?.toISOString() ?? null,
      category: row.category,
      families: row.families,
      availability: { code: row.availability, ...labels[row.availability] },
      order: row.order,
      missingArabic:
        missing(row.category) +
        row.families.reduce((n, item) => n + missing(item), 0),
    };
  }
  async list() {
    const [rows, state] = await Promise.all([
      this.rows.find({ order: { order: 'ASC', id: 'ASC' } }),
      this.state.findOne({ where: { id: 1 } }),
    ]);
    if (!state) throw new Error('Chemical catalogue state row missing');
    return {
      data: rows.map((row) => this.view(row)),
      meta: { total: rows.length, ...updatedView(state.updatedAt) },
    };
  }
  async get(id: string) {
    const row = await this.rows.findOne({ where: { id } });
    if (!row) throw new NotFoundException();
    return this.view(row);
  }
  async nextOrder() {
    const value = await this.rows
      .createQueryBuilder('row')
      .select('MAX(row.order)', 'maximum')
      .getRawOne<{ maximum: number | null }>();
    return { order: Number(value?.maximum ?? 0) + 1 };
  }
  async save(dto: ChemicalCatalogueInputDto, actor: AdminEntity, id?: string) {
    const content = this.validate(dto);
    return this.locked(async (manager) => {
      const repo = manager.getRepository(ChemicalCatalogueRowEntity);
      const current = id ? await repo.findOne({ where: { id } }) : null;
      if (id && !current) throw new NotFoundException();
      const other = await repo.findOne({ where: { order: dto.order } });
      if (other && other.id !== id)
        throw new AppException('CONFLICT', HttpStatus.CONFLICT, {
          order: [
            `Order ${dto.order} is already used by “${other.category.en}”. Choose another number.`,
          ],
        });
      if (
        current &&
        isDeepStrictEqual(current.category, content.category) &&
        isDeepStrictEqual(current.families, content.families) &&
        current.order === dto.order &&
        current.availability === dto.availability
      )
        return this.view(current);
      const row = current ?? repo.create();
      Object.assign(row, content, {
        order: dto.order,
        availability: dto.availability,
      });
      await repo.save(row);
      await this.touch(manager);
      await this.activity.record(
        {
          type: current ? 'catalogue_updated' : 'catalogue_row_added',
          adminId: actor.id,
          adminName: actor.fullName,
          itemId: row.id,
          itemName: row.category.en,
        },
        manager,
      );
      return this.view(row);
    });
  }
  async remove(id: string, actor: AdminEntity) {
    return this.locked(async (manager) => {
      const repo = manager.getRepository(ChemicalCatalogueRowEntity);
      const row = await repo.findOne({ where: { id } });
      if (!row) throw new NotFoundException();
      row.deletedAt = new Date();
      await repo.save(row);
      await this.touch(manager);
      await this.activity.record(
        {
          type: 'item_deleted',
          itemType: 'catalogue row',
          itemName: row.category.en,
          itemId: row.id,
          adminId: actor.id,
          adminName: actor.fullName,
        },
        manager,
      );
    });
  }
  async restore(id: string, actor: AdminEntity) {
    return this.locked(async (manager) => {
      const repo = manager.getRepository(ChemicalCatalogueRowEntity);
      const row = await repo.findOne({ where: { id }, withDeleted: true });
      if (
        !row?.deletedAt ||
        row.deletedAt.getTime() <= Date.now() - 30 * 86400000
      )
        throw new NotFoundException();
      const adjustment = await adjustRestoredOrder(repo, row.order);
      row.order = adjustment.order;
      row.deletedAt = null;
      await repo.save(row);
      await this.touch(manager);
      await this.activity.record(
        {
          type: 'item_restored',
          itemName: row.category.en,
          itemId: row.id,
          adminId: actor.id,
          adminName: actor.fullName,
        },
        manager,
      );
      return {
        ...this.view(row),
        adjustments: adjustment.message ? [adjustment.message] : [],
      };
    });
  }
  async dashboard() {
    const rows = await this.rows.find();
    return {
      missingArabic: rows.reduce(
        (n, row) => n + this.view(row).missingArabic,
        0,
      ),
    };
  }
}
