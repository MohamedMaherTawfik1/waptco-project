import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  NotFoundException,
  Body,
  Controller,
  ExceptionFilter,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  PayloadTooLargeException,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFiles,
  UseInterceptors,
  UseFilters,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import type { Response } from 'express';
import { memoryStorage } from 'multer';
import { AppException } from '../../common/errors/app.exception';
import { Public } from '../../common/decorators/public.decorator';
import { collectValidationErrors } from '../../common/utils/validation.util';
import { setMediaSecurityHeaders } from '../../common/storage/media-security';
import { AuthenticatedRequest } from '../auth/auth.guards';
import { RequirePermission } from '../auth/permission.decorator';
import { CategoryInputDto, ResourceInputDto } from './dto/resource-input.dto';
import {
  PublicResourceQueryDto,
  ResourceQueryDto,
} from './dto/resource-query.dto';
import { ResourcesService, UploadedResourceFiles } from './resources.service';
@Catch(PayloadTooLargeException)
class ResourceUploadSizeFilter implements ExceptionFilter {
  catch(_exception: PayloadTooLargeException, host: ArgumentsHost) {
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(413)
      .json({
        error: {
          code: 'FILE_TOO_LARGE',
          fields: { file: ['File is larger than 20 MB.'] },
        },
      });
  }
}
function parse<T extends object>(
  body: Record<string, unknown>,
  target: new () => T,
): T {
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
  const dto = plainToInstance(target, value, {
    enableImplicitConversion: false,
  });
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
@Controller('resources')
export class ResourcesController {
  constructor(private readonly service: ResourcesService) {}
  @Get() @RequirePermission('resources:read') list(
    @Query() q: ResourceQueryDto,
  ) {
    return this.service.list(q);
  }
  @Get('next-order') @RequirePermission('resources:read') async next() {
    return { data: await this.service.nextOrder('resource') };
  }
  @Get('dashboard') @RequirePermission('resources:read') async dashboard() {
    return { data: await this.service.dashboard() };
  }
  @Get('categories') @RequirePermission('resources:read') async categories() {
    return { data: await this.service.listCategories() };
  }
  @Get('categories/next-order')
  @RequirePermission('resources:read')
  async categoryNext() {
    return { data: await this.service.nextOrder('category') };
  }
  @Post('categories') @RequirePermission('resources:write') async addCategory(
    @Body() dto: CategoryInputDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.service.saveCategory(dto, req.authSession!.admin),
    };
  }
  @Put('categories/:id')
  @RequirePermission('resources:write')
  async updateCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CategoryInputDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.service.saveCategory(dto, req.authSession!.admin, id),
    };
  }
  @Delete('categories/:id')
  @HttpCode(204)
  @RequirePermission('resources:delete')
  async deleteCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.service.deleteCategory(id, req.authSession!.admin);
  }
  @Get(':id') @RequirePermission('resources:read') async get(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return { data: await this.service.get(id) };
  }
  @Post()
  @RequirePermission('resources:write')
  @UseFilters(ResourceUploadSizeFilter)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'fileEn', maxCount: 1 },
        { name: 'fileAr', maxCount: 1 },
      ],
      {
        storage: memoryStorage(),
        limits: { files: 2, fileSize: 21 * 1024 * 1024 },
      },
    ),
  )
  async create(
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files: UploadedResourceFiles | undefined,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.service.saveResource(
        parse(body, ResourceInputDto),
        files ?? {},
        req.authSession!.admin,
      ),
    };
  }
  @Put(':id')
  @RequirePermission('resources:write')
  @UseFilters(ResourceUploadSizeFilter)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'fileEn', maxCount: 1 },
        { name: 'fileAr', maxCount: 1 },
      ],
      {
        storage: memoryStorage(),
        limits: { files: 2, fileSize: 21 * 1024 * 1024 },
      },
    ),
  )
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files: UploadedResourceFiles | undefined,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.service.saveResource(
        parse(body, ResourceInputDto),
        files ?? {},
        req.authSession!.admin,
        id,
      ),
    };
  }
  @Delete(':id')
  @HttpCode(204)
  @RequirePermission('resources:delete')
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.service.deleteResource(id, req.authSession!.admin);
  }
}
@Controller('api/v1/public/resources')
export class PublicResourcesController {
  constructor(private readonly service: ResourcesService) {}
  @Public() @Get() async list(@Query() q: PublicResourceQueryDto) {
    return { data: await this.service.publicLibrary(q.category) };
  }
  @Public() @Get(':id/files/:language/:mode') async file(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('language') language: string,
    @Param('mode') mode: string,
    @Res() res: Response,
  ) {
    if (
      !['EN', 'AR'].includes(language) ||
      !['preview', 'download'].includes(mode)
    )
      throw new NotFoundException();
    const { stream, file } = await this.service.publicFile(
      id,
      language as 'EN' | 'AR',
    );
    const encoded = encodeURIComponent(file.name).replace(
      /['()*]/g,
      (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase(),
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `${mode === 'preview' ? 'inline' : 'attachment'}; filename="resource.pdf"; filename*=UTF-8''${encoded}`,
    );
    res.setHeader('Cache-Control', 'private, no-store');
    setMediaSecurityHeaders(res);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  }
}
