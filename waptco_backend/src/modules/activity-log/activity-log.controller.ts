import { Controller, Get, Query } from '@nestjs/common';
import { RequirePermission } from '../auth/permission.decorator';
import { ActivityLogService } from './activity-log.service';
import { ActivityLogQueryDto } from './dto/activity-log-query.dto';
@Controller('activity-log')
@RequirePermission('activity-log:read')
export class ActivityLogController {
  constructor(private readonly activity: ActivityLogService) {}
  @Get('recent') async recent() {
    return { data: await this.activity.recent() };
  }
  @Get() list(@Query() query: ActivityLogQueryDto) {
    return this.activity.list(query);
  }
}
