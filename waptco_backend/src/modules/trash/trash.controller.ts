import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { AuthenticatedRequest } from '../auth/auth.guards';
import { RequirePermission } from '../auth/permission.decorator';
import { TrashQueryDto, TRASH_TYPES, TrashType } from './dto/trash-query.dto';
import { TrashService } from './trash.service';
function kind(value: string): TrashType {
  if (!(TRASH_TYPES as readonly string[]).includes(value))
    throw new BadRequestException('Invalid trash type');
  return value as TrashType;
}
@Controller('trash')
export class TrashController {
  constructor(private readonly service: TrashService) {}
  @Get() @RequirePermission('trash:read') list(@Query() query: TrashQueryDto) {
    return this.service.list(query);
  }
  @Post(':type/:id/restore') @RequirePermission('trash:restore') async restore(
    @Param('type') type: string,
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.service.restore(kind(type), id, req.authSession!.admin),
    };
  }
  @Delete(':type/:id') @RequirePermission('trash:delete') async remove(
    @Param('type') type: string,
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.service.permanentlyDelete(
      kind(type),
      id,
      req.authSession!.admin,
    );
    return { data: { deleted: true } };
  }
}
