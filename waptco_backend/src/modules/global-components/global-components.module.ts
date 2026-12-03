import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { SolutionsModule } from '../solutions/solutions.module';
import { GlobalComponentsController } from './global-components.controller';
import { GlobalComponentsService } from './global-components.service';

@Module({
  imports: [SettingsModule, SolutionsModule],
  controllers: [GlobalComponentsController],
  providers: [GlobalComponentsService],
})
export class GlobalComponentsModule {}
