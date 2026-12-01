import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { validateSync } from 'class-validator';
import { Repository, SelectQueryBuilder } from 'typeorm';
import {
  ActivityLogService,
  saudiDayStart,
} from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { CreateEnquiryDto } from './dto/create-enquiry.dto';
import { EnquiryQueryDto } from './dto/enquiry-query.dto';
import { EnquiryEntity, EnquiryStatus } from './entities/enquiry.entity';
import {
  ENQUIRY_NOTIFIER,
  ENQUIRY_SETTINGS,
  EnquiryNotifier,
  EnquirySettings,
} from './enquiry-integrations';
const DAY = 86400000;
const SIZE = 50;
const ref = (id: number) => `E${id}`;
function referenceId(value: string): number {
  if (!/^E[1-9]\d{0,9}$/.test(value)) throw new NotFoundException();
  const n = Number(value.slice(1));
  if (!Number.isSafeInteger(n) || n > 4294967295) throw new NotFoundException();
  return n;
}
export function csvCell(value: string | null | undefined): string {
  let text = value ?? '';
  let i = 0;
  while (i < text.length && (text.charCodeAt(i) <= 32 || /\s/u.test(text[i])))
    i++;
  if (
    (text.length > 0 && text.charCodeAt(0) < 32) ||
    ('=+-@'.includes(text[i] ?? '\0') && i < text.length)
  )
    text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
export function saudiCsvDate(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}
@Injectable()
export class EnquiriesService {
  private readonly logger = new Logger(EnquiriesService.name);
  constructor(
    @InjectRepository(EnquiryEntity)
    private readonly enquiries: Repository<EnquiryEntity>,
    private readonly activity: ActivityLogService,
    @Inject(ENQUIRY_SETTINGS) private readonly settings: EnquirySettings,
    @Inject(ENQUIRY_NOTIFIER) private readonly notifier: EnquiryNotifier,
  ) {}
  private view(e: EnquiryEntity) {
    return {
      reference: ref(e.id),
      type: e.type,
      typeId: e.typeId,
      typeName: { en: e.type, ar: e.typeNameAr },
      fullName: e.fullName,
      organisation: e.organisation,
      email: e.email,
      telephone: e.telephone,
      countryCity: e.countryCity,
      message: e.message,
      technicalDetails: e.technicalDetails,
      language: e.language,
      status: e.status,
      receivedAt: e.receivedAt,
      updatedAt: e.updatedAt?.toISOString() ?? null,
    };
  }
  async create(dto: CreateEnquiryDto) {
    const { saved, recipients } = await this.enquiries.manager.transaction(
      async (manager) => {
        const resolved = await this.settings.resolve(dto.type, manager);
        if (!resolved.allowed)
          throw new BadRequestException('Invalid enquiry type');
        const repo = manager.getRepository(EnquiryEntity);
        const entity = repo.create({
          ...dto,
          type: resolved.typeName?.en ?? dto.type,
          typeId: resolved.typeId ?? null,
          typeNameAr: resolved.typeName?.ar ?? null,
          email: dto.email.toLowerCase(),
          telephone: dto.telephone || null,
          countryCity: dto.countryCity || null,
          technicalDetails: dto.technicalDetails || null,
          status: 'New',
          receivedAt: new Date(),
        });
        const saved = await repo.save(entity);
        return { saved, recipients: resolved.recipients };
      },
    );
    try {
      if (recipients.length)
        await this.notifier.send(recipients, ref(saved.id));
    } catch {
      this.logger.warn(
        'Enquiry notification failed after the enquiry was saved',
      );
    }
    return { reference: ref(saved.id) };
  }
  private checked(query: EnquiryQueryDto) {
    const dto = Object.assign(new EnquiryQueryDto(), query);
    if (
      validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }).length
    )
      throw new BadRequestException('Invalid enquiry filters');
    const today = new Date(Date.now() + 3 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const from = dto.from ? saudiDayStart(dto.from) : undefined;
    const to = dto.to ? saudiDayStart(dto.to) : undefined;
    if ((dto.from && dto.from > today) || (dto.to && dto.to > today))
      throw new BadRequestException('Date cannot be in the future');
    if (from && to && from > to)
      throw new BadRequestException(
        '“From” date must be on or before “To” date.',
      );
    return { dto, from, to };
  }
  private filtered(query: EnquiryQueryDto): SelectQueryBuilder<EnquiryEntity> {
    const { dto, from, to } = this.checked(query);
    const qb = this.enquiries.createQueryBuilder('e');
    const q = dto.q?.trim();
    if (q) {
      const escaped = q.replace(/[!%_]/g, (c) => '!' + c);
      qb.andWhere(
        "(e.fullName LIKE :q ESCAPE '!' OR e.email LIKE :q ESCAPE '!' OR e.organisation LIKE :q ESCAPE '!')",
        { q: `%${escaped}%` },
      );
    }
    if (dto.type) {
      if (/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(dto.type))
        qb.andWhere('e.typeId = :type', { type: dto.type });
      else
        qb.andWhere('e.typeId IS NULL AND e.type = :type', {
          type: dto.type.startsWith('legacy:') ? dto.type.slice(7) : dto.type,
        });
    }
    if (dto.status) qb.andWhere('e.status = :status', { status: dto.status });
    if (from) qb.andWhere('e.receivedAt >= :from', { from });
    if (to)
      qb.andWhere('e.receivedAt < :to', { to: new Date(to.getTime() + DAY) });
    return qb.orderBy('e.receivedAt', 'DESC').addOrderBy('e.id', 'DESC');
  }
  async list(query: EnquiryQueryDto) {
    const page = query.page ?? 1;
    const qb = this.filtered(query);
    const total = await this.enquiries.count();
    const filtered = await qb.getCount();
    const rows = await qb
      .skip((page - 1) * SIZE)
      .take(SIZE)
      .getMany();
    return {
      data: rows.map((e) => this.view(e)),
      meta: {
        total,
        filtered,
        page,
        perPage: SIZE,
        pages: Math.ceil(filtered / SIZE),
      },
    };
  }
  async get(reference: string) {
    const item = await this.enquiries.findOne({
      where: { id: referenceId(reference) },
    });
    if (!item) throw new NotFoundException();
    return this.view(item);
  }
  async open(reference: string) {
    const id = referenceId(reference);
    await this.enquiries
      .createQueryBuilder()
      .update(EnquiryEntity)
      .set({ status: 'Reviewed' })
      .where('id = :id AND status = :status AND deleted_at IS NULL', {
        id,
        status: 'New',
      })
      .execute();
    return this.get(reference);
  }
  async setStatus(
    reference: string,
    status: EnquiryStatus,
    actor: AdminEntity,
  ) {
    return this.enquiries.manager.transaction(async (manager) => {
      const repo = manager.getRepository(EnquiryEntity);
      const item = await repo
        .createQueryBuilder('e')
        .setLock('pessimistic_write')
        .where('e.id = :id', { id: referenceId(reference) })
        .getOne();
      if (!item) throw new NotFoundException();
      if (item.status !== status) {
        item.status = status;
        await repo.save(item);
        await this.activity.record(
          {
            type: 'enquiry_status_changed_manual',
            adminId: actor.id,
            adminName: actor.fullName,
            itemId: reference,
            enquiryReference: reference,
            enquiryStatus: status,
          },
          manager,
        );
      }
      return this.view(item);
    });
  }
  async remove(reference: string, actor: AdminEntity) {
    return this.enquiries.manager.transaction(async (manager) => {
      const repo = manager.getRepository(EnquiryEntity);
      const item = await repo
        .createQueryBuilder('e')
        .setLock('pessimistic_write')
        .where('e.id = :id', { id: referenceId(reference) })
        .getOne();
      if (!item) throw new NotFoundException();
      item.deletedAt = new Date();
      await repo.save(item);
      await this.activity.record(
        {
          type: 'enquiry_deleted',
          adminId: actor.id,
          adminName: actor.fullName,
          itemId: reference,
          enquiryReference: reference,
        },
        manager,
      );
    });
  }
  async restore(reference: string, actor: AdminEntity) {
    return this.enquiries.manager.transaction(async (manager) => {
      const repo = manager.getRepository(EnquiryEntity);
      const item = await repo
        .createQueryBuilder('e')
        .withDeleted()
        .setLock('pessimistic_write')
        .where('e.id = :id', { id: referenceId(reference) })
        .getOne();
      if (!item?.deletedAt || item.deletedAt.getTime() <= Date.now() - 30 * DAY)
        throw new NotFoundException();
      item.deletedAt = null;
      await repo.save(item);
      await this.activity.record(
        {
          type: 'item_restored',
          adminId: actor.id,
          adminName: actor.fullName,
          itemId: reference,
          itemName: `${item.fullName} — ${item.organisation}`,
        },
        manager,
      );
      return this.view(item);
    });
  }
  async exportCsv(query: EnquiryQueryDto): Promise<string> {
    const items = await this.filtered(query).getMany();
    const header = [
      'Reference',
      'Date',
      'Type',
      'Full name',
      'Organisation',
      'Email',
      'Telephone',
      'Country / City',
      'Status',
      'Message',
      'Technical details',
    ];
    const rows = items.map((e) =>
      [
        ref(e.id),
        saudiCsvDate(e.receivedAt),
        e.type,
        e.fullName,
        e.organisation,
        e.email,
        e.telephone,
        e.countryCity,
        e.status,
        e.message,
        e.technicalDetails,
      ]
        .map(csvCell)
        .join(','),
    );
    return (
      '\ufeff' + [header.map(csvCell).join(','), ...rows].join('\r\n') + '\r\n'
    );
  }
  async countNew(): Promise<number> {
    return this.enquiries.count({ where: { status: 'New' } });
  }
  async latestFive() {
    return (
      await this.enquiries.find({
        order: { receivedAt: 'DESC', id: 'DESC' },
        take: 5,
      })
    ).map((e) => this.view(e));
  }
  async dashboard(now = new Date()) {
    const today = new Date(now.getTime() + 3 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const start = new Date(saudiDayStart(today).getTime() - 30 * DAY);
    const last30Days = await this.enquiries
      .createQueryBuilder('e')
      .where('e.receivedAt >= :start AND e.receivedAt <= :now', { start, now })
      .getCount();
    return {
      newCount: await this.countNew(),
      last30Days,
      since: new Date(start.getTime() + 3 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10),
      latest: await this.latestFive(),
    };
  }
}
