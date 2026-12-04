import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { from, lastValueFrom } from 'rxjs';
import { PublicCacheService } from './public-cache.service';
@Injectable()
export class PublicCacheInterceptor implements NestInterceptor {
  constructor(private readonly cache: PublicCacheService) {}
  intercept(context: ExecutionContext, next: CallHandler) {
    const req = context.switchToHttp().getRequest<{ method: string; path: string }>();
    const path = req.path.replace(/\/$/, '');
    const cacheKey = ({ '/api/v1/public/pages-home/home': 'home', '/api/v1/public/pages-home/about': 'about', '/api/v1/public/pages-home/solutions': 'solutions-v3', '/api/v1/public/pages-home/industries': 'industries', '/api/v1/public/pages-home/partners': 'partners', '/api/v1/public/pages-home/resources': 'resources', '/api/v1/public/pages-home/contact': 'contact', '/api/v1/public/global/header': 'header', '/api/v1/public/global/footer': 'footer' } as Record<string, string>)[path];
    if (req.method === 'GET' && cacheKey) return from(this.cache.get(cacheKey, () => lastValueFrom(next.handle())));
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && /^\/api\/v1\/admin\/(settings|solutions|industries|pages-home|partners-technologies|chemical-catalogue|resources|trash\/(?:chemical-catalogue|partners|partner|technology-categories|technology-category|resource|resource-category))(?:\/|$)/.test(path)) return from((async () => { const result: unknown = await lastValueFrom(next.handle(), { defaultValue: undefined }); await this.cache.invalidate(); return result; })());
    return next.handle();
  }
}
