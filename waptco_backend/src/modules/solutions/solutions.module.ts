import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { ChemicalCatalogueModule } from '../chemical-catalogue/chemical-catalogue.module';
import { SettingsMediaService } from '../settings/settings-media.service';
import { SolutionEntity } from './entities/solution.entity';
import { SolutionsMediaService } from './solutions-media.service';
import {
  PublicSolutionsController,
  SolutionsController,
} from './solutions.controller';
import { SolutionsService } from './solutions.service';
@Module({
  imports: [
    TypeOrmModule.forFeature([SolutionEntity]),
    ActivityLogModule,
    ChemicalCatalogueModule,
  ],
  controllers: [SolutionsController, PublicSolutionsController],
  providers: [SolutionsService, SolutionsMediaService, SettingsMediaService],
  exports: [SolutionsService],
})
export class SolutionsModule {}
