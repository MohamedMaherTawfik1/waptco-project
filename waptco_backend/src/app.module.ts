import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { PublicCacheService } from './common/public-cache/public-cache.service';
import { PublicCacheInterceptor } from './common/public-cache/public-cache.interceptor';
import { PublicThrottlerGuard } from './common/public-cache/public-throttler.guard';
import { TypeOrmModule } from '@nestjs/typeorm';
import configuration from './config/configuration';
import { envValidationSchema } from './config/env.validation';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';
import { SanitizeBodyPipe } from './common/html/sanitize-body.pipe';
import { ResponseEnvelopeInterceptor } from './common/interceptors/response-envelope.interceptor';
import { StorageModule } from './common/storage/storage.module';
import { HealthController } from './health.controller';
import { ActivityLogModule } from './modules/activity-log/activity-log.module';
import { AuthModule } from './modules/auth/auth.module';
import { EnquiriesModule } from './modules/enquiries/enquiries.module';
import { SettingsModule } from './modules/settings/settings.module';
import { ResourcesModule } from './modules/resources/resources.module';
import { PartnersTechnologiesModule } from './modules/partners-technologies/partners-technologies.module';
import { TrashModule } from './modules/trash/trash.module';
import { ChemicalCatalogueModule } from './modules/chemical-catalogue/chemical-catalogue.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { SolutionsModule } from './modules/solutions/solutions.module';
import { IndustriesModule } from './modules/industries/industries.module';
import { PagesHomeModule } from './modules/pages-home/pages-home.module';
import { GlobalComponentsModule } from './modules/global-components/global-components.module';
import { utcMysqlDriver } from './database/utc-mysql-driver';
import { SeoModule } from './modules/seo/seo.module';
import {
  SessionAuthGuard,
  CsrfGuard,
  PermissionsGuard,
} from './modules/auth/auth.guards';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema: envValidationSchema,
    }),
    StorageModule,
    AuthModule,
    ActivityLogModule,
    SettingsModule,
    EnquiriesModule,
    ResourcesModule,
    PartnersTechnologiesModule,
    TrashModule,
    ChemicalCatalogueModule,
    DashboardModule,
    SolutionsModule,
    IndustriesModule,
    SeoModule,
    PagesHomeModule,
    GlobalComponentsModule,
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => [
        {
          ttl: c.getOrThrow<number>('rateLimit.ttl') * 1000,
          limit: c.getOrThrow<number>('rateLimit.limit'),
        },
      ],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        type: 'mysql',
        timezone: 'Z',
        driver: utcMysqlDriver,
        connectorPackage: 'mysql2',
        host: c.getOrThrow<string>('db.host'),
        port: c.getOrThrow<number>('db.port'),
        username: c.getOrThrow<string>('db.username'),
        password: c.get<string>('db.password'),
        database: c.getOrThrow<string>('db.database'),
        autoLoadEntities: true,
        synchronize: false,
        logging: c.get<string>('app.env') === 'local',
      }),
    }),
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_PIPE, useClass: SanitizeBodyPipe },
    { provide: APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
    PublicCacheService,
    { provide: APP_INTERCEPTOR, useClass: PublicCacheInterceptor },
    { provide: APP_GUARD, useClass: PublicThrottlerGuard },
    { provide: APP_GUARD, useExisting: SessionAuthGuard },
    { provide: APP_GUARD, useExisting: CsrfGuard },
    { provide: APP_GUARD, useExisting: PermissionsGuard },
  ],
})
export class AppModule {}
