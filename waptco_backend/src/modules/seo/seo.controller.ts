import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Put,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { memoryStorage } from 'multer';
import { Public } from '../../common/decorators/public.decorator';
import { AuthenticatedRequest } from '../auth/auth.guards';
import { RequirePermission } from '../auth/permission.decorator';
import { SeoService } from './seo.service';
@Controller('seo')
export class SeoController {
  constructor(private readonly service: SeoService) {}
  @Get() @RequirePermission('seo:read') list() {
    return this.service.list();
  }
  @Get(':key') @RequirePermission('seo:read') async get(
    @Param('key') key: string,
  ) {
    return { data: await this.service.get(key) };
  }
  @Put(':key')
  @RequirePermission('seo:write')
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
  @Delete(':key/image')
  @RequirePermission('seo:write')
  async removeImage(
    @Param('key') key: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.service.removeImage(key, req.authSession!.admin),
    };
  }
}
@Controller('api/v1/public/seo')
export class PublicSeoController {
  constructor(private readonly service: SeoService) {}
  @Public() @Get(':key/:lang') async get(
    @Param('key') key: string,
    @Param('lang') lang: string,
  ) {
    return { data: await this.service.publicPage(key, lang) };
  }
}
@Controller()
export class CrawlerController {
  constructor(private readonly service: SeoService) {}
  @Public() @Get('sitemap.xml') sitemap(@Res() res: Response) {
    res.type('application/xml').send(this.service.sitemap());
  }
  @Public() @Get('robots.txt') robots(@Res() res: Response) {
    res.type('text/plain').send(this.service.robots());
  }
}
