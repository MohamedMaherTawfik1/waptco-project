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
import { Public } from '../../common/decorators/public.decorator';
import { AppException } from '../../common/errors/app.exception';
import { collectValidationErrors } from '../../common/utils/validation.util';
import { AuthenticatedRequest } from '../auth/auth.guards';
import { RequirePermission } from '../auth/permission.decorator';
import { ChemicalCatalogueInputDto } from './dto/chemical-catalogue-input.dto';
import { ChemicalCatalogueService } from './chemical-catalogue.service';
function parse(value: unknown): ChemicalCatalogueInputDto {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new BadRequestException('Invalid payload');
  const dto = plainToInstance(ChemicalCatalogueInputDto, value, {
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
@Controller('chemical-catalogue')
export class ChemicalCatalogueController {
  constructor(private readonly service: ChemicalCatalogueService) {}
  @Get() @RequirePermission('chemical-catalogue:read') list() {
    return this.service.list();
  }
  @Get('next-order')
  @RequirePermission('chemical-catalogue:read')
  async next() {
    return { data: await this.service.nextOrder() };
  }
  @Get('dashboard')
  @RequirePermission('chemical-catalogue:read')
  async dashboard() {
    return { data: await this.service.dashboard() };
  }
  @Get(':id') @RequirePermission('chemical-catalogue:read') async get(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return { data: await this.service.get(id) };
  }
  @Post() @RequirePermission('chemical-catalogue:write') async add(
    @Body() body: Record<string, unknown>,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.service.save(parse(body), req.authSession!.admin),
    };
  }
  @Put(':id') @RequirePermission('chemical-catalogue:write') async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: Record<string, unknown>,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.service.save(parse(body), req.authSession!.admin, id),
    };
  }
  @Delete(':id')
  @HttpCode(204)
  @RequirePermission('chemical-catalogue:delete')
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.service.remove(id, req.authSession!.admin);
  }
}
@Controller('api/v1/public/chemical-catalogue')
export class PublicChemicalCatalogueController {
  constructor(private readonly service: ChemicalCatalogueService) {}
  @Public() @Get() list() {
    return this.service.list();
  }
}
