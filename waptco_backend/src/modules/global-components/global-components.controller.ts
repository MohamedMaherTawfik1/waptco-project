import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { GlobalComponentsService } from './global-components.service';
import { FooterResponseDto, HeaderResponseDto } from './global-components.dto';

@ApiTags('Public global components')
@Controller('api/v1/public/global')
export class GlobalComponentsController {
  constructor(private readonly service: GlobalComponentsService) {}

  @Public()
  @Get('header')
  @ApiOperation({ summary: 'Public header branding and solutions' })
  @ApiOkResponse({
    description: 'Bilingual header content in the data envelope.',
    type: HeaderResponseDto,
  })
  async header() {
    return { data: await this.service.header() };
  }

  @Public()
  @Get('footer')
  @ApiOperation({ summary: 'Public footer content and solutions' })
  @ApiOkResponse({
    description: 'Bilingual footer content in the data envelope.',
    type: FooterResponseDto,
  })
  async footer() {
    return { data: await this.service.footer() };
  }
}
