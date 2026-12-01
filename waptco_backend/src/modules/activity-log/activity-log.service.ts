import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isUUID, validateSync } from 'class-validator';
import { EntityManager, LessThanOrEqual, Repository } from 'typeorm';
import { ActivityLogQueryDto } from './dto/activity-log-query.dto';
import { RecordActivityDto } from './dto/record-activity.dto';
import {
  ACTIVITY_TYPES,
  ActivityLogEntity,
} from './entities/activity-log.entity';

export const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const SAUDI_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

function nonEmpty(value: unknown, max: number): value is string {
  return (
    typeof value === 'string' && value.trim().length > 0 && value.length <= max
  );
}

// Riyadh is UTC+03:00; calculate an exclusive next-day bound, including all milliseconds.
export function saudiDayStart(date: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match)
    throw new BadRequestException('Invalid date; expected YYYY-MM-DD');
  const year = Number(match[1]),
    month = Number(match[2]),
    day = Number(match[3]);
  const utc = new Date(0);
  utc.setUTCFullYear(year, month - 1, day);
  utc.setUTCHours(0, 0, 0, 0);
  if (
    year < 1000 ||
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    throw new BadRequestException('Invalid calendar date');
  }
  return new Date(utc.getTime() - SAUDI_OFFSET_MS);
}

export function describeActivity(a: ActivityLogEntity): string {
  const name = a.itemName ?? '';
  switch (a.type) {
    case 'content_updated':
      return `Updated ${name}`;
    case 'partner_added':
      return `Added partner “${name}”`;
    case 'resource_added':
      return `Added file “${name}”`;
    case 'partner_updated':
      return `Updated partner “${name}”`;
    case 'resource_updated':
      return `Updated file “${name}”`;
    case 'resource_category_added':
      return `Added category “${name}”`;
    case 'resource_category_updated':
      return `Updated category “${name}”`;
    case 'item_deleted':
      return `Deleted ${a.itemType} “${name}”`;
    case 'item_restored':
      return `Restored “${name}”`;
    case 'item_permanently_deleted':
      return `Permanently deleted “${name}”`;
    case 'enquiry_status_changed_manual':
      return `Marked enquiry ${a.enquiryReference} as ${a.enquiryStatus}`;
    case 'enquiry_deleted':
      return `Deleted enquiry ${a.enquiryReference}`;
    case 'catalogue_row_added':
      return 'Added a Chemical Catalogue row';
    case 'catalogue_updated':
      return 'Updated Chemical Catalogue';
    case 'seo_updated':
      return `Updated SEO for ${name}`;
    case 'admin_added':
      return `Added admin “${name}”`;
    case 'admin_updated':
      return `Updated admin “${name}”`;
    case 'admin_deleted':
      return `Deleted admin “${name}”`;
    default:
      throw new Error('Unknown activity type');
  }
}

@Injectable()
export class ActivityLogService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ActivityLogService.name);
  private timer?: ReturnType<typeof setInterval>;
  private cleaning = false;

  constructor(
    @InjectRepository(ActivityLogEntity)
    private readonly logs: Repository<ActivityLogEntity>,
  ) {}

  onModuleInit(): void {
    void this.runCleanup();
    this.timer = setInterval(() => void this.runCleanup(), CLEANUP_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async runCleanup(): Promise<void> {
    if (this.cleaning) return;
    this.cleaning = true;
    try {
      await this.deleteExpired();
    } catch (error) {
      this.logger.error(
        'Activity log cleanup failed',
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      this.cleaning = false;
    }
  }

  async record(
    input: RecordActivityDto,
    manager?: EntityManager,
  ): Promise<ActivityLogEntity> {
    const fields = [
      input.itemId,
      input.itemType,
      input.itemName,
      input.enquiryReference,
    ];
    const limits = [120, 80, 400, 120];
    if (
      !ACTIVITY_TYPES.includes(input.type) ||
      !isUUID(input.adminId) ||
      !nonEmpty(input.adminName, 120) ||
      fields.some((v, i) => v !== undefined && !nonEmpty(v, limits[i]))
    ) {
      throw new BadRequestException('Invalid activity data');
    }
    const requiresName = ![
      'catalogue_row_added',
      'catalogue_updated',
      'enquiry_status_changed_manual',
      'enquiry_deleted',
    ].includes(input.type);
    if (
      (requiresName && !nonEmpty(input.itemName, 400)) ||
      (input.type === 'item_deleted' && !nonEmpty(input.itemType, 80)) ||
      (input.type === 'enquiry_deleted' &&
        !nonEmpty(input.enquiryReference, 120)) ||
      (input.type === 'enquiry_status_changed_manual' &&
        (!nonEmpty(input.enquiryReference, 120) ||
          !['New', 'Reviewed', 'Closed'].includes(input.enquiryStatus ?? '')))
    ) {
      throw new BadRequestException('Missing activity details');
    }
    const logs = manager ? manager.getRepository(ActivityLogEntity) : this.logs;
    const entity = logs.create({
      type: input.type,
      occurredAt: new Date(),
      adminId: input.adminId,
      adminName: input.adminName.trim(),
      itemId: input.itemId ?? null,
      itemType: input.itemType ?? null,
      itemName: input.itemName ?? null,
      enquiryReference: input.enquiryReference ?? null,
      enquiryStatus: input.enquiryStatus ?? null,
    });
    return logs.save(entity);
  }

  async deleteExpired(now = new Date()): Promise<number> {
    const result = await this.logs.delete({
      occurredAt: LessThanOrEqual(new Date(now.getTime() - RETENTION_MS)),
    });
    return result.affected ?? 0;
  }

  private base(now: Date) {
    return this.logs
      .createQueryBuilder('activity')
      .where('activity.occurredAt > :cutoff', {
        cutoff: new Date(now.getTime() - RETENTION_MS),
      })
      .andWhere('activity.occurredAt <= :now', { now });
  }

  private serialize(row: ActivityLogEntity) {
    return {
      id: row.id,
      type: row.type,
      occurredAt: row.occurredAt,
      adminId: row.adminId,
      adminName: row.adminName,
      itemId: row.itemId,
      itemType: row.itemType,
      itemName: row.itemName,
      enquiryReference: row.enquiryReference,
      enquiryStatus: row.enquiryStatus,
      description: describeActivity(row),
    };
  }

  async recent() {
    const rows = await this.base(new Date())
      .orderBy('activity.occurredAt', 'DESC')
      .addOrderBy('activity.id', 'DESC')
      .take(5)
      .getMany();
    return rows.map((row) => this.serialize(row));
  }

  async list(query: ActivityLogQueryDto = {}) {
    const dto = Object.assign(new ActivityLogQueryDto(), query);
    if (
      validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }).length
    )
      throw new BadRequestException('Invalid activity filters');
    const now = new Date();
    const today = new Date(now.getTime() + SAUDI_OFFSET_MS)
      .toISOString()
      .slice(0, 10);
    const todayStart = saudiDayStart(today).getTime();
    const from = dto.from ? saudiDayStart(dto.from) : undefined;
    const to = dto.to ? saudiDayStart(dto.to) : undefined;
    if (
      (from &&
        (from.getTime() < todayStart - RETENTION_MS ||
          from.getTime() > todayStart)) ||
      (to &&
        (to.getTime() < todayStart - RETENTION_MS || to.getTime() > todayStart))
    )
      throw new BadRequestException('Date outside allowed range');
    if (from && to && from > to)
      throw new BadRequestException(
        '“From” date must be on or before “To” date.',
      );
    const all = this.base(now);
    const filtered = this.base(now);
    if (dto.adminId)
      filtered.andWhere('activity.adminId = :adminId', {
        adminId: dto.adminId,
      });
    if (from) filtered.andWhere('activity.occurredAt >= :from', { from });
    if (to)
      filtered.andWhere('activity.occurredAt < :to', {
        to: new Date(to.getTime() + DAY_MS),
      });
    const total = await all.getCount();
    const admins = await this.base(now)
      .andWhere(
        `NOT EXISTS (SELECT 1 FROM activity_logs newer
        WHERE newer.admin_id = activity.admin_id
        AND newer.occurred_at > :cutoff AND newer.occurred_at <= :now
        AND (newer.occurred_at > activity.occurred_at OR
          (newer.occurred_at = activity.occurred_at AND newer.id > activity.id)))`,
      )
      .select(['activity.adminId', 'activity.adminName'])
      .orderBy('activity.occurredAt', 'DESC')
      .addOrderBy('activity.id', 'DESC')
      .getMany();
    const displayed = await filtered.getCount();
    const rows = await filtered
      .orderBy('activity.occurredAt', 'DESC')
      .addOrderBy('activity.id', 'DESC')
      .getMany();
    return {
      data: rows.map((row) => this.serialize(row)),
      displayed,
      total,
      admins: admins.map(({ adminId: id, adminName: name }) => ({ id, name })),
    };
  }
}
