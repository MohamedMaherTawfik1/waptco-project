jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { ActivityLogService } from '../activity-log/activity-log.service';
import { ChemicalCatalogueService } from '../chemical-catalogue/chemical-catalogue.service';
import { EnquiriesService } from '../enquiries/enquiries.service';
import { PartnersTechnologiesService } from '../partners-technologies/partners-technologies.service';
import { ResourcesService } from '../resources/resources.service';
import { SettingsService } from '../settings/settings.service';
import { SolutionsService } from '../solutions/solutions.service';
import { IndustriesService } from '../industries/industries.service';
import { SeoService } from '../seo/seo.service';
import { PagesHomeService } from '../pages-home/pages-home.service';
import { DashboardService } from './dashboard.service';

it('aggregates the existing read services without changing enquiries and marks missing modules unavailable', async () => {
  const latest = [
    { reference: 'E2', status: 'New' },
    { reference: 'E1', status: 'Reviewed' },
  ];
  const activityRows = [{ id: 'newest' }, { id: 'older' }];
  const enquiries = {
    dashboard: jest.fn().mockResolvedValue({
      newCount: 2,
      last30Days: 9,
      since: '2026-10-17',
      latest,
    }),
    open: jest.fn(),
    setStatus: jest.fn(),
  };
  const resources = {
    dashboard: jest.fn().mockResolvedValue({
      published: 4,
      withoutEnglishFile: 1,
      missingArabic: 3,
    }),
  };
  const partners = {
    dashboard: jest.fn().mockResolvedValue({
      publishedPartners: 6,
      technologyCategories: 7,
      missingArabic: 2,
    }),
  };
  const settings = { admin: jest.fn().mockResolvedValue({ missingArabic: 0 }) };
  const catalogue = {
    dashboard: jest.fn().mockResolvedValue({ missingArabic: 5 }),
  };
  const activity = { recent: jest.fn().mockResolvedValue(activityRows) };
  const service = new DashboardService(
    enquiries as unknown as EnquiriesService,
    resources as unknown as ResourcesService,
    partners as unknown as PartnersTechnologiesService,
    settings as unknown as SettingsService,
    catalogue as unknown as ChemicalCatalogueService,
    activity as unknown as ActivityLogService,
    {
      dashboard: jest.fn().mockResolvedValue({ missingArabic: 4 }),
    } as unknown as SolutionsService,
    {
      dashboard: jest.fn().mockResolvedValue({ missingArabic: 6 }),
    } as unknown as IndustriesService,
    {
      dashboard: jest.fn().mockResolvedValue({ missingArabic: 8 }),
    } as unknown as SeoService,
    {
      dashboard: jest.fn().mockResolvedValue({ missingArabic: 7 }),
    } as unknown as PagesHomeService,
  );
  const result = await service.get();
  expect(result.cards).toEqual({
    newEnquiries: 2,
    enquiriesLast30Days: 9,
    enquiriesSince: '2026-10-17',
    publishedResources: 4,
    resourcesWithoutEnglishFile: 1,
    publishedPartners: 6,
    technologyCategories: 7,
  });
  expect(result.arabic).toEqual({
    settings: { status: 'available', missing: 0 },
    resources: { status: 'available', missing: 3 },
    partnersTechnologies: { status: 'available', missing: 2 },
    chemicalCatalogue: { status: 'available', missing: 5 },
    pagesHome: { status: 'available', missing: 7 },
    solutions: { status: 'available', missing: 4 },
    industriesApplications: { status: 'available', missing: 6 },
    seo: { status: 'available', missing: 8 },
  });
  expect(result.latestEnquiries).toEqual(latest);
  expect(result.recentActivity).toEqual(activityRows);
  expect(enquiries.open).not.toHaveBeenCalled();
  expect(enquiries.setStatus).not.toHaveBeenCalled();
});
