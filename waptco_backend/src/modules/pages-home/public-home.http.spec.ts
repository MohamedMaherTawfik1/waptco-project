/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument */
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
import { Test } from '@nestjs/testing';
import { APP_GUARD } from '@nestjs/core';
import request from 'supertest';
import { ResponseEnvelopeInterceptor } from '../../common/interceptors/response-envelope.interceptor';
import { AuthService } from '../auth/auth.service';
import {
  CsrfGuard,
  PermissionsGuard,
  SessionAuthGuard,
} from '../auth/auth.guards';
import { defaultSolutions } from '../solutions/solutions.defaults';
import { defaultIndustries } from '../industries/industries.defaults';
import { PAGES, defaultContent } from './pages-home.defaults';
import { PagesHomeService } from './pages-home.service';
import { PublicPagesHomeController } from './pages-home.controller';

it('serves all nine home sections with public data and live CMS values', async () => {
  const home = defaultContent(PAGES.find((p) => p.key === 'home')!) as Record<
    string,
    any
  >;
  const shared = defaultContent(
    PAGES.find((p) => p.key === 'shared-blocks')!,
  ) as Record<string, any>;
  home.hero.backgroundImage =
    '/uploads/settings/12345678-1234-1234-1234-123456789abc.jpg';
  home.hero.button1.link = '/custom/?a=1#anchor';
  home.introBanner.label = { en: 'Intro', ar: 'مقدمة' };
  home.howWeDeliver.label = { en: 'Deliver', ar: 'إنجاز' };
  home.howWeDeliver.cardText = { en: 'Independent', ar: 'مستقل' };
  home.documentation.cards[0].tags = ' one, ,two , three ';
  home.documentation.privateSecret = 'secret';
  shared.contactCta.heading = { en: 'Shared', ar: 'مشترك' };
  const solutionRows = Object.entries(defaultSolutions())
    .reverse()
    .map(([key, content]) => ({
      ...content,
      key,
      validationFields: { hidden: 'secret' },
    }));
  solutionRows[0].homeCardLinks[0].link = '/custom/?q=2#x';
  solutionRows[0].image = '/etc/private.jpg';
  solutionRows[1].homeCardLinks = [];
  const industryRows = Object.entries(defaultIndustries())
    .reverse()
    .map(([key, content]) => ({
      ...content,
      key,
      validationFields: { hidden: 'secret' },
    }));
  const repo = {
    findOne: async ({ where }: any) => ({
      content: where.key === 'home' ? home : shared,
    }),
  };
  const service = new PagesHomeService(
    repo as any,
    {} as any,
    { list: async () => ({ data: solutionRows }) } as any,
    { list: async () => ({ data: industryRows }) } as any,
    {
      publicLibrary: () => {
        throw new Error('unexpected resources query');
      },
    } as any,
    {} as any,
    {
      publicSettings: async () => ({
        contactInfo: { phone: '123', privateSecret: 'secret' },
        notifications: { emails: ['secret'] },
      }),
    } as any,
    {} as any,
  );
  const module = await Test.createTestingModule({
    controllers: [PublicPagesHomeController],
    providers: [
      { provide: PagesHomeService, useValue: service },
      { provide: AuthService, useValue: {} },
      SessionAuthGuard,
      CsrfGuard,
      PermissionsGuard,
      { provide: APP_GUARD, useExisting: SessionAuthGuard },
      { provide: APP_GUARD, useExisting: CsrfGuard },
      { provide: APP_GUARD, useExisting: PermissionsGuard },
    ],
  }).compile();
  const app = module.createNestApplication();
  app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());
  await app.init();
  try {
    const server = app.getHttpServer() as import('http').Server;
    const result = await request(server)
      .get('/api/v1/public/pages-home/home')
      .expect(200);
    const sections = result.body.data.sections;
    expect(sections.map((s: any) => s.key)).toEqual([
      'hero',
      'introBanner',
      'aboutWaptco',
      'coreAreas',
      'howWeDeliver',
      'industries',
      'documentation',
      'ecosystem',
      'contact',
    ]);
    expect(sections[0].content.button1.link).toBe('/custom/?a=1#anchor');
    expect(sections[0].content.backgroundImage).toBe(home.hero.backgroundImage);
    expect(sections[2].content.steps).toHaveLength(3);
    expect(sections[3].external.map((s: any) => s.key)).toEqual([
      'technologies',
      'chemicals',
      'support',
    ]);
    expect(sections[3].external[2].homeCardLinks[0].link).toBe(
      '/custom/?q=2#x',
    );
    expect(sections[3].external[2].image).toBeNull();
    expect(sections[3].external[1].homeCardLinks).toEqual([]);
    expect(sections[4].content.label).toEqual({ en: 'Deliver', ar: 'إنجاز' });
    expect(sections[4].content.cardText.en).toBe('Independent');
    expect(sections[4].content.stats).toHaveLength(3);
    expect(sections[4].content.pillars.map((p: any) => p.number)).toEqual([
      '01',
      '02',
      '03',
    ]);
    expect(sections[5].external.map((s: any) => s.key)).toEqual([
      'industrial',
      'potable',
      'process',
    ]);
    expect(sections[6].content.cards).toHaveLength(4);
    expect(sections[6].content.cards[0].tags).toEqual(['one', 'two', 'three']);
    expect(sections[7].content.blocks).toHaveLength(2);
    expect(sections[8].content.heading.ar).toBe('مشترك');
    expect(JSON.stringify(result.body)).not.toContain('secret');
    home.howWeDeliver.cardText.en = 'Updated';
    const refreshed = await request(server)
      .get('/api/v1/public/pages-home/home')
      .expect(200);
    expect(refreshed.body.data.sections[4].content.cardText.en).toBe('Updated');
    home.aboutWaptco.steps.pop();
    await request(server).get('/api/v1/public/pages-home/home').expect(503);
  } finally {
    await app.close();
  }
});
