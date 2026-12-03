import { RequestMethod, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { mkdirSync } from 'fs';
import { resolve } from 'path';
import { AppModule } from './app.module';
import { API_PREFIX, SWAGGER_PATH } from './config/constants';
import { setMediaSecurityHeaders } from './common/storage/media-security';
import type { ServerResponse } from 'http';
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const trustedProxies = config.get<string[]>('app.trustedProxies', []);
  if (trustedProxies.length) app.set('trust proxy', trustedProxies);
  const origins = config.get<string[]>('app.frontendOrigins', []);
  const root = resolve(config.get<string>('upload.root', './public/uploads'));
  mkdirSync(root, { recursive: true });
  app.setGlobalPrefix(API_PREFIX, {
    exclude: [
      { path: 'api/v1/public/enquiries', method: RequestMethod.POST },
      { path: 'api/v1/public/settings', method: RequestMethod.GET },
      { path: 'api/v1/public/global/header', method: RequestMethod.GET },
      { path: 'api/v1/public/global/footer', method: RequestMethod.GET },
      { path: 'api/v1/public/resources', method: RequestMethod.GET },
      { path: 'api/v1/public/chemical-catalogue', method: RequestMethod.GET },
      { path: 'api/v1/public/solutions', method: RequestMethod.GET },
      { path: 'api/v1/public/industries', method: RequestMethod.GET },
      { path: 'api/v1/public/seo/:key/:lang', method: RequestMethod.GET },
      { path: 'api/v1/public/pages-home/:key', method: RequestMethod.GET },
      { path: 'sitemap.xml', method: RequestMethod.GET },
      { path: 'robots.txt', method: RequestMethod.GET },
      {
        path: 'api/v1/public/partners-technologies',
        method: RequestMethod.GET,
      },
      {
        path: 'api/v1/public/partners-technologies/partners/:id',
        method: RequestMethod.GET,
      },
      {
        path: 'api/v1/public/resources/:id/files/:language/:mode',
        method: RequestMethod.GET,
      },
    ],
  });
  app.use(cookieParser());
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  );
  app.enableCors({
    origin: (origin, callback) =>
      callback(null, !!origin && origins.includes(origin.replace(/\/$/, ''))),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Accept',
      'Accept-Language',
      'X-Locale',
      'X-CSRF-Token',
      'Cache-Control',
      'Pragma',
    ],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useStaticAssets(root, {
    prefix: '/uploads/',
    index: false,
    dotfiles: 'deny',
    setHeaders: (res: ServerResponse) => setMediaSecurityHeaders(res),
  });
  if (config.get<boolean>('app.swaggerEnabled')) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('waptco_backend API')
        .setVersion('1.0')
        .build(),
    );
    SwaggerModule.setup(SWAGGER_PATH, app, document);
  }
  await app.listen(config.get<number>('app.port', 3020));
}
void bootstrap();
