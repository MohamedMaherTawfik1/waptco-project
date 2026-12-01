import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminEntity } from './entities/admin.entity';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { SessionEntity } from '../auth/entities/session.entity';
import { AdminsService } from './admins.service';
import { AdminsController } from './admins.controller';
@Module({
  imports: [
    TypeOrmModule.forFeature([AdminEntity, SessionEntity]),
    ActivityLogModule,
  ],
  controllers: [AdminsController],
  providers: [AdminsService],
  exports: [TypeOrmModule, AdminsService],
})
export class AdminsModule {}
