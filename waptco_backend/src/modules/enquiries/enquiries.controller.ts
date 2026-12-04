import {
  Body,
  BadRequestException,
  HttpStatus,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { AuthenticatedRequest } from '../auth/auth.guards';
import { RequirePermission } from '../auth/permission.decorator';
import { CreateEnquiryDto } from './dto/create-enquiry.dto';
import { EnquiryQueryDto, EnquiryStatusDto } from './dto/enquiry-query.dto';
import { EnquiriesService } from './enquiries.service';
import { SettingsService } from '../settings/settings.service';
import { PagesHomeService } from '../pages-home/pages-home.service';
import { AppException } from '../../common/errors/app.exception';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { Throttle } from '@nestjs/throttler';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
@ApiTags('Public enquiries')
@Controller('api/v1/public/enquiries')
export class PublicEnquiriesController {
  constructor(private readonly enquiries: EnquiriesService, private readonly pages: PagesHomeService) {}
  @Public() @Post() @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Submit a public enquiry' })
  @ApiBody({ schema: { type: 'object', required: ['type','fullName','organisation','email','message','language'], properties: { type: { type: 'string' }, fullName: { type: 'string' }, organisation: { type: 'string' }, email: { type: 'string', format: 'email' }, telephone: { type: 'string' }, countryCity: { type: 'string' }, message: { type: 'string' }, technicalDetails: { type: 'string' }, language: { type: 'string', enum: ['EN','AR'] } } } })
  @ApiResponse({ status: 201, description: 'Reference and configured localized success message.' })
  @ApiResponse({ status: 400, description: 'VALIDATION_ERROR with localized field messages.' })
  @ApiResponse({ status: 429, description: 'RATE_LIMITED after five submissions per minute per IP.' })
  async create(@Body() raw: Record<string, unknown>) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, { _form: ['errors.enquiry.form'] });
    const dto = plainToInstance(CreateEnquiryDto, raw);
    const validation = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (validation.length) {
      const fields: Record<string, string[]> = { _form: ['errors.enquiry.form'] };
      for (const error of validation) {
        const value = raw?.[error.property];
        const required = ['type', 'fullName', 'organisation', 'email', 'message'].includes(error.property) && (typeof value !== 'string' || !value.trim());
        fields[error.property] = [required ? 'errors.enquiry.required' : error.property === 'email' && error.constraints?.isEmail ? 'errors.enquiry.email' : 'errors.enquiry.invalid'];
      }
      throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, fields);
    }
    const page = await this.pages.publicContact();
    const section = page.sections.find((s) => s.key === 'enquiryForm');
    const success = section?.content.successMessage as { en: string; ar: string } | undefined;
    try {
      const saved = await this.enquiries.create(dto);
      return { data: { ...saved, message: dto.language === 'AR' ? (success?.ar ?? '') : (success?.en ?? '') } };
    } catch (error) {
      if (error instanceof BadRequestException) throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, { type: ['errors.enquiry.type'], _form: ['errors.enquiry.form'] });
      throw error;
    }
  }
}
@Controller('enquiries')
export class EnquiriesController {
  constructor(
    private readonly enquiries: EnquiriesService,
    private readonly settings: SettingsService,
  ) {}
  @Get() @RequirePermission('enquiries:read') list(
    @Query() query: EnquiryQueryDto,
  ) {
    return this.enquiries.list(query);
  }
  @Get('new-count') @RequirePermission('enquiries:read') async newCount() {
    return { data: { count: await this.enquiries.countNew() } };
  }
  @Get('type-options') @RequirePermission('enquiries:read') async types() {
    return { data: await this.settings.typeOptions() };
  }
  @Get('dashboard') @RequirePermission('enquiries:read') async dashboard() {
    return { data: await this.enquiries.dashboard() };
  }
  @Get('export') @RequirePermission('enquiries:read') async export(
    @Query() query: EnquiryQueryDto,
    @Res() res: Response,
  ) {
    const csv = await this.enquiries.exportCsv(query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="enquiries.csv"',
    );
    res.setHeader('Cache-Control', 'no-store');
    res.send(csv);
  }
  @Get(':reference') @RequirePermission('enquiries:read') async get(
    @Param('reference') reference: string,
  ) {
    return { data: await this.enquiries.get(reference) };
  }
  @Post(':reference/open')
  @HttpCode(200)
  @RequirePermission('enquiries:read')
  async open(@Param('reference') reference: string) {
    return { data: await this.enquiries.open(reference) };
  }
  @Patch(':reference/status')
  @RequirePermission('enquiries:write')
  async status(
    @Param('reference') reference: string,
    @Body() dto: EnquiryStatusDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return {
      data: await this.enquiries.setStatus(
        reference,
        dto.status,
        req.authSession!.admin,
      ),
    };
  }
  @Delete(':reference')
  @HttpCode(204)
  @RequirePermission('enquiries:delete')
  async remove(
    @Param('reference') reference: string,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.enquiries.remove(reference, req.authSession!.admin);
  }
}
