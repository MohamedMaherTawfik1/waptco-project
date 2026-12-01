import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { EnquiriesModule } from '../enquiries/enquiries.module';
import { EnquiryEntity } from '../enquiries/entities/enquiry.entity';
import { ResourcesModule } from '../resources/resources.module';
import { ResourceEntity } from '../resources/entities/resource.entity';
import { ResourceCategoryEntity } from '../resources/entities/resource-category.entity';
import { PartnersTechnologiesModule } from '../partners-technologies/partners-technologies.module';
import { PartnerEntity } from '../partners-technologies/entities/partner.entity';
import { TechnologyCategoryEntity } from '../partners-technologies/entities/technology-category.entity';
import { TrashController } from './trash.controller';
import { TrashService } from './trash.service';
import { ChemicalCatalogueModule } from '../chemical-catalogue/chemical-catalogue.module';
import { ChemicalCatalogueRowEntity } from '../chemical-catalogue/entities/chemical-catalogue-row.entity';
import { AdminsModule } from '../admins/admins.module';
import { AdminEntity } from '../admins/entities/admin.entity';
@Module({
  imports: [
    TypeOrmModule.forFeature([
      EnquiryEntity,
      ResourceEntity,
      ResourceCategoryEntity,
      PartnerEntity,
      TechnologyCategoryEntity,
      ChemicalCatalogueRowEntity,
      AdminEntity,
    ]),
    ActivityLogModule,
    EnquiriesModule,
    ResourcesModule,
    PartnersTechnologiesModule,
    ChemicalCatalogueModule,
    AdminsModule,
  ],
  controllers: [TrashController],
  providers: [TrashService],
})
export class TrashModule {}
