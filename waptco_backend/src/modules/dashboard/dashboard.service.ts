import { PagesHomeService } from '../pages-home/pages-home.service';
import { Injectable } from '@nestjs/common';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { ChemicalCatalogueService } from '../chemical-catalogue/chemical-catalogue.service';
import { EnquiriesService } from '../enquiries/enquiries.service';
import { PartnersTechnologiesService } from '../partners-technologies/partners-technologies.service';
import { ResourcesService } from '../resources/resources.service';
import { SettingsService } from '../settings/settings.service';
import { SolutionsService } from '../solutions/solutions.service';
import { IndustriesService } from '../industries/industries.service';
import { SeoService } from '../seo/seo.service';
import {
  ArabicIndicatorDto,
  DashboardResponseDto,
} from './dto/dashboard-response.dto';

const available = (missing: number): ArabicIndicatorDto => ({
  status: 'available',
  missing,
});

@Injectable()
export class DashboardService {
  constructor(
    private readonly enquiries: EnquiriesService,
    private readonly resources: ResourcesService,
    private readonly partners: PartnersTechnologiesService,
    private readonly settings: SettingsService,
    private readonly catalogue: ChemicalCatalogueService,
    private readonly activity: ActivityLogService,
    private readonly solutions: SolutionsService,
    private readonly industries: IndustriesService,
    private readonly seo: SeoService,
    private readonly pagesHome: PagesHomeService,
  ) {}

  async get(): Promise<DashboardResponseDto> {
    const [
      enquiries,
      resources,
      partners,
      settings,
      catalogue,
      activity,
      solutions,
      industries,
      seo,
      pagesHome,
    ] = await Promise.all([
      this.enquiries.dashboard(),
      this.resources.dashboard(),
      this.partners.dashboard(),
      this.settings.admin(),
      this.catalogue.dashboard(),
      this.activity.recent(),
      this.solutions.dashboard(),
      this.industries.dashboard(),
      this.seo.dashboard(),
      this.pagesHome.dashboard(),
    ]);
    return {
      cards: {
        newEnquiries: enquiries.newCount,
        enquiriesLast30Days: enquiries.last30Days,
        enquiriesSince: enquiries.since,
        publishedResources: resources.published,
        resourcesWithoutEnglishFile: resources.withoutEnglishFile,
        publishedPartners: partners.publishedPartners,
        technologyCategories: partners.technologyCategories,
      },
      arabic: {
        settings: available(settings.missingArabic),
        resources: available(resources.missingArabic),
        partnersTechnologies: available(partners.missingArabic),
        chemicalCatalogue: available(catalogue.missingArabic),
        pagesHome: available(pagesHome.missingArabic),
        solutions: available(solutions.missingArabic),
        industriesApplications: available(industries.missingArabic),
        seo: available(seo.missingArabic),
      },
      latestEnquiries: enquiries.latest,
      recentActivity: activity,
    };
  }
}
