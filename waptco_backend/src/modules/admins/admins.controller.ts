import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { AppException } from '../../common/errors/app.exception';
import { collectValidationErrors } from '../../common/utils/validation.util';
import { AuthenticatedRequest } from '../auth/auth.guards';
import { RequirePermission } from '../auth/permission.decorator';
import { AdminInputDto } from './dto/admin-input.dto';
import { AdminsService } from './admins.service';
function parse(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body))
    throw new BadRequestException('Invalid payload');
  const dto = plainToInstance(AdminInputDto, body, {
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
@Controller('admins')
export class AdminsController {
  constructor(private readonly service: AdminsService) {}
  @Get() @RequirePermission('admins:read') list(
    @Req() req: AuthenticatedRequest,
  ) {
    return this.service.list(req.authSession!.admin);
  }
  @Get(':id') @RequirePermission('admins:read') async get(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return { data: await this.service.get(id, req.authSession!.admin) };
  }
  @Post() @RequirePermission('admins:write') async create(
    @Body() body: Record<string, unknown>,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.service.create(parse(body), req.authSession!.admin),
    };
  }
  @Put(':id') @RequirePermission('admins:write') async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Record<string, unknown>,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.service.update(id, parse(body), req.authSession!.admin),
    };
  }
  @Delete(':id')
  @HttpCode(204)
  @RequirePermission('admins:delete')
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.service.remove(id, req.authSession!.admin);
  }
}
