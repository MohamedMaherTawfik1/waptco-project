import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Put,
  Req,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { Public } from '../../common/decorators/public.decorator';
import { AuthenticatedRequest } from '../auth/auth.guards';
import { RequirePermission } from '../auth/permission.decorator';
import { SavePagesHomeDto } from './dto/save-pages-home.dto';
import { PagesHomeService } from './pages-home.service';
import { publicDiscussApplication } from './public-home';
import { homeResponseSchema, aboutResponseSchema, solutionsResponseSchema, industriesResponseSchema, partnersResponseSchema, resourcesResponseSchema, contactResponseSchema } from './public-home.swagger';
@ApiTags('Pages & Home')
@Controller('pages-home')
export class PagesHomeController {
  constructor(private readonly service: PagesHomeService) {}
  @Get()
  @RequirePermission('pages-home:read')
  @ApiOperation({ summary: 'List fixed pages and shared blocks' })
  @ApiOkResponse({
    description:
      'data: ordered rows with key, name, path, sections, missingArabic and lastUpdatedAt.',
  })
  list() {
    return this.service.list();
  }
  @Get(':key')
  @RequirePermission('pages-home:read')
  @ApiOperation({ summary: 'Read a page editor' })
  @ApiParam({
    name: 'key',
    enum: [
      'home',
      'about',
      'solutions',
      'industries',
      'partners',
      'resources',
      'contact',
      'shared-blocks',
    ],
  })
  @ApiOkResponse({
    description:
      'data: editable content, ordered sections, external sources, missing Arabic field paths and version.',
  })
  get(@Param('key') key: string) {
    return this.service.get(key);
  }
  @Put(':key')
  @RequirePermission('pages-home:write')
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({
    type: SavePagesHomeDto,
    description:
      'For multipart, send JSON as payload and images named content.<section>.<field>; retain the current image URL in JSON.',
  })
  @ApiOkResponse({ description: 'Saved page editor and new version.' })
  @ApiBadRequestResponse({
    description: 'VALIDATION_ERROR with fields keyed by content path.',
  })
  @ApiConflictResponse({ description: 'CONFLICT when lastUpdatedAt is stale.' })
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: memoryStorage(),
      limits: { files: 12, fileSize: 5 * 1024 * 1024 },
    }),
  )
  save(
    @Param('key') key: string,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
    @Req() req: AuthenticatedRequest,
  ) {
    let input: unknown = body;
    if (typeof body.payload === 'string') {
      try {
        input = JSON.parse(body.payload) as unknown;
      } catch {
        throw new BadRequestException('Invalid JSON payload');
      }
    }
    return this.service.save(key, input, files ?? [], req.authSession!.admin);
  }
}
@ApiTags('Pages & Home')
@Controller('api/v1/public/pages-home')
export class PublicPagesHomeController {
  constructor(private readonly service: PagesHomeService) {}
  @Public()
  @Get(':key')
  @ApiOperation({ summary: 'Read published page content' })
  @ApiParam({
    name: 'key',
    enum: [
      'home',
      'about',
      'solutions',
      'industries',
      'partners',
      'resources',
      'contact',
    ],
  })
  @ApiOkResponse({
    description:
      'Bilingual public page content. See module documentation for each contract.',
    schema: { oneOf: [homeResponseSchema, aboutResponseSchema, solutionsResponseSchema, industriesResponseSchema, partnersResponseSchema, resourcesResponseSchema, contactResponseSchema] },
  })
  async get(@Param('key') key: string) {
    if (key === 'shared-blocks')
      throw new BadRequestException(
        'Shared blocks are available through their pages',
      );
    if (key === 'home') return this.service.publicHome();
    if (key === 'about') return this.service.publicAbout();
    if (key === 'solutions') return this.service.publicSolutions();
    if (key === 'industries') return this.service.publicIndustries();
    if (key === 'partners') return this.service.publicPartners();
    if (key === 'resources') return this.service.publicResources();
    if (key === 'contact') return this.service.publicContact();
    const page = await this.service.get(key);
    return {
      key: page.key,
      name: page.name,
      path: page.path,
      sections: page.sections.map(({ key: sectionKey, name, content, external, sharedBlock }) => {
        if (sharedBlock === 'discussApplication') {
          const block = publicDiscussApplication({ discussApplication: content });
          return { key: sectionKey, name, content: block.content, external: block };
        }
        return { key: sectionKey, name, content, external };
      }),
    };
  }
}
