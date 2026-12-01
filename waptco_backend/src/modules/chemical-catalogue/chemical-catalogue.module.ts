import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import {
  ChemicalCatalogueController,
  PublicChemicalCatalogueController,
} from './chemical-catalogue.controller';
import { ChemicalCatalogueService } from './chemical-catalogue.service';
import { ChemicalCatalogueRowEntity } from './entities/chemical-catalogue-row.entity';
import { ChemicalCatalogueStateEntity } from './entities/chemical-catalogue-state.entity';
@Module({
  imports: [
    TypeOrmModule.forFeature([
      ChemicalCatalogueRowEntity,
      ChemicalCatalogueStateEntity,
    ]),
    ActivityLogModule,
  ],
  controllers: [ChemicalCatalogueController, PublicChemicalCatalogueController],
  providers: [ChemicalCatalogueService],
  exports: [ChemicalCatalogueService],
})
export class ChemicalCatalogueModule {}
