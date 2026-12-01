import {
  Body,
  Controller,
  Get,
  Put,
  Req,
  UploadedFiles,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Public } from '../../common/decorators/public.decorator';
import { AuthenticatedRequest } from '../auth/auth.guards';
import { RequirePermission } from '../auth/permission.decorator';
import { BRAND_FIELDS } from './settings-media.service';
import { SettingsService } from './settings.service';
import type { SettingsSaveBodyDto } from './dto/save-settings.dto';
import type { SettingsBrandFilesDto } from './dto/settings-brand-files.dto';
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}
  @Get() @RequirePermission('settings:read') admin() {
    return this.settings.admin();
  }
  @Get('missing-arabic') @RequirePermission('settings:read') async missing() {
    const x = await this.settings.admin();
    return { data: { count: x.missingArabic } };
  }
  @Put()
  @RequirePermission('settings:write')
  @UseInterceptors(
    FileFieldsInterceptor(
      BRAND_FIELDS.map((name) => ({ name, maxCount: 1 })),
      {
        storage: memoryStorage(),
        limits: { files: 4, fileSize: 5 * 1024 * 1024 },
      },
    ),
  )
  save(
    @Body() body: SettingsSaveBodyDto,
    @UploadedFiles() files: SettingsBrandFilesDto | undefined,
    @Req() req: AuthenticatedRequest,
  ) {
    let payload: unknown = body;
    const rawBody = body as Record<string, unknown>;
    if (typeof rawBody.payload === 'string') {
      try {
        payload = JSON.parse(rawBody.payload) as unknown;
      } catch {
        throw new BadRequestException('Invalid JSON payload');
      }
    }
    return this.settings.save(payload, files ?? {}, req.authSession!.admin);
  }
}
@Controller('api/v1/public/settings')
export class PublicSettingsController {
  constructor(private readonly settings: SettingsService) {}
  @Public() @Get() async get() {
    return { data: await this.settings.publicSettings() };
  }
}
