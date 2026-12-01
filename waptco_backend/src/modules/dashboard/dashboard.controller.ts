import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../auth/permission.decorator';
import { DashboardService } from './dashboard.service';
import { DashboardEnvelopeDto } from './dto/dashboard-response.dto';

@ApiTags('Dashboard')
@Controller('dashboard')
@RequirePermission('dashboard:read')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  @ApiOkResponse({ type: DashboardEnvelopeDto })
  async get(): Promise<DashboardEnvelopeDto> {
    return { data: await this.dashboard.get() };
  }
}
