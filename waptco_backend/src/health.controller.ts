import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from './common/decorators/public.decorator';
@ApiTags('Health')
@Controller()
export class HealthController {
  @Get('health')
  @Public()
  health() {
    return { data: { status: 'ok' } };
  }
}
