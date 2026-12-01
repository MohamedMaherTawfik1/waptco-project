import { PagesHomeModule } from '../pages-home/pages-home.module';
import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { ChemicalCatalogueModule } from '../chemical-catalogue/chemical-catalogue.module';
import { EnquiriesModule } from '../enquiries/enquiries.module';
import { PartnersTechnologiesModule } from '../partners-technologies/partners-technologies.module';
import { ResourcesModule } from '../resources/resources.module';
import { SettingsModule } from '../settings/settings.module';
import { SolutionsModule } from '../solutions/solutions.module';
import { IndustriesModule } from '../industries/industries.module';
import { SeoModule } from '../seo/seo.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [
    ActivityLogModule,
    ChemicalCatalogueModule,
    EnquiriesModule,
    PartnersTechnologiesModule,
    ResourcesModule,
    SettingsModule,
    SolutionsModule,
    IndustriesModule,
    SeoModule,
    PagesHomeModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
