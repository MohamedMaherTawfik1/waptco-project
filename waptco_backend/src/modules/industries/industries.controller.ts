import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Put,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Public } from '../../common/decorators/public.decorator';
import { AuthenticatedRequest } from '../auth/auth.guards';
import { RequirePermission } from '../auth/permission.decorator';
import { IndustriesService } from './industries.service';
@Controller('industries')
export class IndustriesController {
  constructor(private readonly service: IndustriesService) {}
  @Get() @RequirePermission('industries:read') list() {
    return this.service.list();
  }
  @Get(':key') @RequirePermission('industries:read') async get(
    @Param('key') key: string,
  ) {
    return { data: await this.service.get(key) };
  }
  @Put(':key')
  @RequirePermission('industries:write')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(),
      limits: { files: 1, fileSize: 10 * 1024 * 1024 },
    }),
  )
  async save(
    @Param('key') key: string,
    @Body() body: Record<string, unknown>,
    @UploadedFile() image: Express.Multer.File | undefined,
    @Req() req: AuthenticatedRequest,
  ) {
    let input: unknown = body;
    if (typeof body?.payload === 'string') {
      try {
        input = JSON.parse(body.payload) as unknown;
      } catch {
        throw new BadRequestException('Invalid JSON payload');
      }
    }
    return {
      data: await this.service.save(key, input, image, req.authSession!.admin),
    };
  }
}
@Controller('api/v1/public/industries')
export class PublicIndustriesController {
  constructor(private readonly service: IndustriesService) {}
  @Public() @Get() list() {
    return this.service.list();
  }
}
