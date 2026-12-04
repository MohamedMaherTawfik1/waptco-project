/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument */
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/typeorm', () => ({ InjectRepository: () => () => undefined }));
jest.mock('../../common/html/sanitize-rich-text', () => ({ sanitizeRichText: (value: string) => value }));
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { ResponseEnvelopeInterceptor } from '../../common/interceptors/response-envelope.interceptor';
import { GlobalExceptionFilter } from '../../common/filters/http-exception.filter';
import { SanitizeBodyPipe } from '../../common/html/sanitize-body.pipe';
import { AuthService } from '../auth/auth.service';
import { CsrfGuard, PermissionsGuard, SessionAuthGuard } from '../auth/auth.guards';
import { EnquiriesService } from '../enquiries/enquiries.service';
import { PublicEnquiriesController } from '../enquiries/enquiries.controller';
import { PAGES, defaultContent } from './pages-home.defaults';
import { PagesHomeService } from './pages-home.service';
import { PagesHomeController, PublicPagesHomeController } from './pages-home.controller';

it('serves safe bilingual contact content and validates anonymous submissions', async () => {
  const page = defaultContent(PAGES.find((p) => p.key === 'contact')!) as Record<string, any>;
  page.intro.heading = { en: 'Contact', ar: '' };
  page.enquiryForm.successMessage = { en: 'Thank you', ar: 'شكراً' };
  const settings = { publicContactSettings: jest.fn(async () => ({ enquiryTypes: [ { slug: 'technical-support', name: { en: 'Support', ar: '' }, description: { en: 'Help', ar: '' }, secret: 'private-secret' }, { slug: 'general-enquiry', name: { en: 'General', ar: 'عام' }, description: { en: '', ar: '' } } ], contactInfo: { headOffice: { en: 'Office', ar: '' }, businessHours: { en: 'Hours', ar: 'ساعات' }, phone: '', publicEmail: '', mapLink: '', secret: 'private-secret' }, notifications: { emails: ['private-secret'] } })) };
  const repo = { findOne: jest.fn(async () => ({ content: page })) };
  const pages = new PagesHomeService(repo as any, {} as any, {} as any, {} as any, {} as any, {} as any, settings as any, {} as any);
  const enquiries = { create: jest.fn(async (dto: any) => { if (dto.type !== 'technical-support') throw new BadRequestException('Invalid enquiry type'); return { reference: 'E1000' }; }) };
  const module = await Test.createTestingModule({ controllers: [PagesHomeController, PublicPagesHomeController, PublicEnquiriesController], providers: [
    { provide: PagesHomeService, useValue: pages }, { provide: EnquiriesService, useValue: enquiries }, { provide: AuthService, useValue: {} }, SessionAuthGuard, CsrfGuard, PermissionsGuard,
    { provide: APP_GUARD, useExisting: SessionAuthGuard }, { provide: APP_GUARD, useExisting: CsrfGuard }, { provide: APP_GUARD, useExisting: PermissionsGuard },
  ] }).compile();
  const app = module.createNestApplication(); app.useGlobalInterceptors(new ResponseEnvelopeInterceptor()); app.useGlobalFilters(new GlobalExceptionFilter()); app.useGlobalPipes(new SanitizeBodyPipe()); await app.init();
  try {
    const server = app.getHttpServer() as import('http').Server;
    const get = await request(server).get('/api/v1/public/pages-home/contact').set('Accept-Language', 'ar').expect(200);
    const sections = get.body.data.sections;
    expect(sections.map((s: any) => s.key)).toEqual(['intro', 'enquiryForm', 'sideNotes']);
    expect(sections[0].content.heading).toEqual({ en: 'Contact', ar: 'Contact' });
    expect(sections[0].content.stepLabels).toHaveLength(3);
    expect(sections[1].content.fields.map((f: any) => f.key)).toEqual(['fullName','organisation','businessEmail','telephone','countryCity','message','technicalDetails']);
    expect(sections[1].defaultTypeSlug).toBe('general-enquiry');
    expect(sections[1].external[0].name.ar).toBe('Support');
    expect(sections[2].external.headOffice.ar).toBe('Office');
    expect(JSON.stringify(get.body)).not.toContain('private-secret');
    settings.publicContactSettings.mockResolvedValueOnce({ enquiryTypes: [{ slug: 'custom', name: { en: 'Custom', ar: '' }, description: { en: '', ar: '' }, secret: 'private-secret' }], contactInfo: { headOffice: { en: 'Office', ar: '' }, businessHours: { en: 'Hours', ar: 'ساعات' }, phone: '', publicEmail: '', mapLink: '', secret: 'private-secret' }, notifications: { emails: ['private-secret'] } });
    const fallback = await request(server).get('/api/v1/public/pages-home/contact').set('Accept-Language', 'en').expect(200);
    expect(fallback.body.data.sections[1].defaultTypeSlug).toBe('custom');
    const valid = { type: ' technical-support ', fullName: ' Ahmed ', organisation: ' Company ', email: ' a@example.com ', message: ' Hi ', telephone: 'free form', language: 'AR' };
    const success = await request(server).post('/api/v1/public/enquiries').send(valid).expect(201);
    expect(success.body.data).toEqual({ reference: 'E1000', message: 'شكراً' });
    expect(enquiries.create).toHaveBeenCalledWith(expect.objectContaining({ type: 'technical-support', fullName: 'Ahmed', email: 'a@example.com', telephone: 'free form' }));
    for (const key of ['type','fullName','organisation','email','message']) {
      const bad = await request(server).post('/api/v1/public/enquiries').send({ ...valid, [key]: '   ' }).expect(400);
      expect(bad.body.error.fields[key]).toContain('This field is required.');
    }
    const email = await request(server).post('/api/v1/public/enquiries').send({ ...valid, email: 'bad' }).expect(400);
    expect(email.body.error.fields.email).toContain('Enter a valid email address, for example name@company.com.');
    const arabic = await request(server).post('/api/v1/public/enquiries').set('Accept-Language', 'ar').send({ ...valid, fullName: ' ' }).expect(400);
    expect(arabic.body.error.fields.fullName).toContain('هذا الحقل مطلوب.');
    const unknown = await request(server).post('/api/v1/public/enquiries').send({ ...valid, type: 'deleted' }).expect(400);
    expect(unknown.body.error.fields.type).toBeDefined();
    await request(server).post('/api/v1/public/enquiries').send({ ...valid, status: 'Closed' }).expect(400);
    await request(server).post('/api/v1/public/enquiries').send({ ...valid, message: '<script>x</script>' }).expect(400);
    await request(server).put('/pages-home/contact').send({}).expect(401);
    page.intro.stepLabels.pop(); await request(server).get('/api/v1/public/pages-home/contact').expect(503);
  } finally { await app.close(); }
});

it('limits public submissions to five per minute per IP', async () => {
  const module = await Test.createTestingModule({ imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }])], controllers: [PublicEnquiriesController], providers: [
    { provide: PagesHomeService, useValue: { publicContact: async () => ({ sections: [{ key: 'enquiryForm', content: { successMessage: { en: 'Thanks', ar: 'شكراً' } } }] }) } },
    { provide: EnquiriesService, useValue: { create: async () => ({ reference: 'E1' }) } },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ] }).compile();
  const app = module.createNestApplication(); app.useGlobalFilters(new GlobalExceptionFilter()); await app.init();
  try {
    const server = app.getHttpServer() as import('http').Server;
    const body = { type: 'technical-support', fullName: 'Name', organisation: 'Company', email: 'a@example.com', message: 'Hello', language: 'EN' };
    for (let i = 0; i < 5; i++) await request(server).post('/api/v1/public/enquiries').send(body).expect(201);
    const result = await request(server).post('/api/v1/public/enquiries').send(body).expect(429);
    expect(result.body.error.code).toBe('RATE_LIMITED');
  } finally { await app.close(); }
});
