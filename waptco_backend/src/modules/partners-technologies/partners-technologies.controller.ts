import {
  ArgumentsHost,
  BadRequestException,
  Body,
  Controller,
  Catch,
  Delete,
  Get,
  ExceptionFilter,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  PayloadTooLargeException,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
  UseFilters,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { memoryStorage } from 'multer';
import type { Request, Response } from 'express';
import { resolveLocale, t } from '../../common/i18n/i18n.util';
import { Public } from '../../common/decorators/public.decorator';
import { AppException } from '../../common/errors/app.exception';
import { collectValidationErrors } from '../../common/utils/validation.util';
import { AuthenticatedRequest } from '../auth/auth.guards';
import { RequirePermission } from '../auth/permission.decorator';
import {
  CategoryInputDto,
  LanguageQueryDto,
  PartnerInputDto,
  PartnerQueryDto,
} from './dto/partner-input.dto';
import { PartnersTechnologiesService } from './partners-technologies.service';
@Catch(PayloadTooLargeException)
class LogoSizeFilter implements ExceptionFilter {
  catch(_error: PayloadTooLargeException, host: ArgumentsHost) {
    const req = host.switchToHttp().getRequest<Request>();
    const locale = resolveLocale(req.headers['accept-language'], req.headers['x-locale']);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(413)
      .json({
        error: {
          code: 'FILE_TOO_LARGE',
          fields: { logo: [t('errors.partner.logo_size', locale)] },
        },
      });
  }
}
function parse(body: Record<string, unknown>): PartnerInputDto {
  let value: unknown = body;
  if (typeof body.payload === 'string') {
    try {
      value = JSON.parse(body.payload) as unknown;
    } catch {
      throw new BadRequestException('Invalid JSON payload');
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new BadRequestException('Invalid payload');
  const dto = plainToInstance(PartnerInputDto, value);
  const errors = validateSync(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  if (errors.length)
    throw new AppException(
      'VALIDATION_ERROR',
      HttpStatus.BAD_REQUEST,
      collectValidationErrors(errors),
    );
  return dto;
}
const upload = FileInterceptor('logo', {
  storage: memoryStorage(),
  limits: { files: 1, fileSize: 5 * 1024 * 1024 + 1 },
});
@Controller('partners-technologies')
export class PartnersTechnologiesController {
  constructor(private readonly service: PartnersTechnologiesService) {}
  @Get('partners') @RequirePermission('partners-technologies:read') list(
    @Query() query: PartnerQueryDto,
  ) {
    return this.service.list(query);
  }
  @Get('partners/next-order')
  @RequirePermission('partners-technologies:read')
  async next() {
    return { data: await this.service.nextOrder('partner') };
  }
  @Get('dashboard')
  @RequirePermission('partners-technologies:read')
  async dashboard() {
    return { data: await this.service.dashboard() };
  }
  @Get('categories')
  @RequirePermission('partners-technologies:read')
  categories() {
    return this.service.listCategories();
  }
  @Get('categories/next-order')
  @RequirePermission('partners-technologies:read')
  async categoryNext() {
    return { data: await this.service.nextOrder('category') };
  }
  @Post('categories')
  @RequirePermission('partners-technologies:write')
  async addCategory(@Body() dto: CategoryInputDto) {
    return { data: await this.service.saveCategory(dto) };
  }
  @Put('categories/:id')
  @RequirePermission('partners-technologies:write')
  async updateCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CategoryInputDto,
  ) {
    return { data: await this.service.saveCategory(dto, id) };
  }
  @Delete('categories/:id')
  @HttpCode(204)
  @RequirePermission('partners-technologies:delete')
  async deleteCategory(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.deleteCategory(id);
  }
  @Get('partners/:id')
  @RequirePermission('partners-technologies:read')
  async get(@Param('id', ParseUUIDPipe) id: string) {
    return { data: await this.service.get(id) };
  }
  @Post('partners')
  @RequirePermission('partners-technologies:write')
  @UseFilters(LogoSizeFilter)
  @UseInterceptors(upload)
  async add(
    @Body() body: Record<string, unknown>,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.service.savePartner(
        parse(body),
        file,
        req.authSession!.admin,
      ),
    };
  }
  @Put('partners/:id')
  @RequirePermission('partners-technologies:write')
  @UseFilters(LogoSizeFilter)
  @UseInterceptors(upload)
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Record<string, unknown>,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.service.savePartner(
        parse(body),
        file,
        req.authSession!.admin,
        id,
      ),
    };
  }
  @Delete('partners/:id')
  @HttpCode(204)
  @RequirePermission('partners-technologies:delete')
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.service.deletePartner(id, req.authSession!.admin);
  }
}
@Controller('api/v1/public/partners-technologies')
export class PublicPartnersTechnologiesController {
  constructor(private readonly service: PartnersTechnologiesService) {}
  @Public() @Get() async directory(@Query() query: LanguageQueryDto) {
    return { data: await this.service.publicDirectory(query.lang) };
  }
  @Public() @Get('partners/:id') async profile(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return { data: await this.service.publicProfile(id) };
  }
}
