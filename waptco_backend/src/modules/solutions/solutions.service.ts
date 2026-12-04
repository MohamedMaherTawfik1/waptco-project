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
import { EntityManager, In, Repository } from 'typeorm';
import path from 'path';
import { isDeepStrictEqual } from 'node:util';
import { AppException } from '../../common/errors/app.exception';
import {
  consumeMediaDraft,
  createMediaDraft,
} from '../../common/storage/media-save-draft';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AdminEntity } from '../admins/entities/admin.entity';
import { ChemicalCatalogueService } from '../chemical-catalogue/chemical-catalogue.service';
import { SolutionEntity } from './entities/solution.entity';
import {
  seedSolutions,
  SOLUTION_KEYS,
  SolutionKey,
} from './solutions.defaults';
import { SolutionsMediaService } from './solutions-media.service';
import {
  missingSolutionArabic,
  validateSolution,
} from './solutions.validation';

@Injectable()
export class SolutionsService implements OnModuleInit {
  private readonly logger = new Logger(SolutionsService.name);
  constructor(
    @InjectRepository(SolutionEntity)
    private readonly repo: Repository<SolutionEntity>,
    private readonly media: SolutionsMediaService,
    private readonly activity: ActivityLogService,
    private readonly catalogue: ChemicalCatalogueService,
  ) {}
  async onModuleInit() {
    await seedSolutions(this.repo.manager);
  }
  private key(key: string): SolutionKey {
    if (!(SOLUTION_KEYS as readonly string[]).includes(key))
      throw new NotFoundException();
    return key as SolutionKey;
  }
  private view(row: SolutionEntity) {
    const key = this.key(row.key);
    let validationFields: Record<string, string | string[]> = {};
    try {
      validateSolution(key, row.content, row.content.image, false);
    } catch (error) {
      if (error instanceof AppException) validationFields = error.fields ?? {};
      else throw error;
    }
    return {
      key,
      updatedAt: row.updatedAt?.toISOString() ?? null,
      lastUpdatedAt: row.updatedAt?.toISOString() ?? null,
      anchor: key,
      number: SOLUTION_KEYS.indexOf(key) + 1,
      viewOnWebsite: `/en/solutions/#${key}`,
      ...row.content,
      supportSteps: row.content.supportSteps?.map((step, i) => ({
        ...step,
        number: i + 1,
      })),
      missingArabic: missingSolutionArabic(row.content),
      imageMissing: !row.content.image,
      validationFields,
    };
  }
  private async current(key: SolutionKey) {
    const row = await this.repo.findOne({ where: { key } });
    if (!row)
      throw new ServiceUnavailableException(
        'Solutions initialization required',
      );
    return row;
  }
  async list() {
    const found = await this.repo.find({ where: { key: In([...SOLUTION_KEYS]) } });
    const rows = SOLUTION_KEYS.map((key) => {
      const row = found.find((item) => item.key === key);
      if (!row) throw new ServiceUnavailableException('Solutions initialization required');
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
  async publicPage() {
    const [solutions, catalogue] = await Promise.all([
      this.list(),
      this.catalogue.list(),
    ]);
    return { solutions: solutions.data, catalogue };
  }
  private async lock(manager: EntityManager, key: SolutionKey) {
    const row = await manager
      .getRepository(SolutionEntity)
      .createQueryBuilder('solution')
      .setLock('pessimistic_write')
      .where('solution.key = :key', { key })
      .getOne();
    if (!row)
      throw new ServiceUnavailableException(
        'Solutions initialization required',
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
      original = await this.current(key);
    const snapshot = JSON.stringify(original.content);
    let content: ReturnType<typeof validateSolution> | undefined;
    const fields: Record<string, string[]> = {};
    try {
      content = validateSolution(key, input, original.content.image, !!file);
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
    content.imageName = file
      ? path.posix.basename(file.originalname.replace(/\\/g, '/')).slice(0, 255)
      : (original.content.imageName ?? null);
    let draft: string | undefined,
      image: string | undefined,
      publishing = false;
    const unchanged = (row: SolutionEntity) => {
      if (JSON.stringify(row.content) !== snapshot)
        throw new ConflictException('Solution changed; reload before saving');
    };
    try {
      if (prepared) {
        draft = await this.repo.manager.transaction(async (manager) => {
          unchanged(await this.lock(manager, key));
          return createMediaDraft(manager, 'solutions', { key, content });
        });
        try {
          image = await this.media.write(prepared.data, prepared.ext);
        } catch {
          throw new ServiceUnavailableException(
            'Image storage failed; solution was not published.',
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
        await manager.getRepository(SolutionEntity).save(row);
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
            this.logger.warn('Could not remove replaced solution image'),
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
          .catch(() => this.logger.warn('Could not reconcile solution image'));
      else if (image)
        await this.media
          .remove(image)
          .catch(() => this.logger.warn('Could not remove solution image'));
      if (draft)
        await this.repo.manager
          .query('DELETE FROM media_save_drafts WHERE id = ?', [draft])
          .catch(() => this.logger.warn('Could not discard solution draft'));
      throw error;
    }
  }
}
