import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectThrottlerOptions, InjectThrottlerStorage, ThrottlerException, ThrottlerGuard, ThrottlerModuleOptions, ThrottlerStorage } from '@nestjs/throttler';
import { PublicCacheService } from './public-cache.service';
@Injectable()
export class PublicThrottlerGuard extends ThrottlerGuard {
  constructor(@InjectThrottlerOptions() options: ThrottlerModuleOptions, @InjectThrottlerStorage() storage: ThrottlerStorage, reflector: Reflector, private readonly cache: PublicCacheService) { super(options, storage, reflector); }
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<{ method: string; path: string; ip?: string }>();
    if (req.method === 'GET' && /^\/api\/v1\/public\/(?:pages-home\/(?:home|about|solutions|industries|partners|resources|contact)|resources\/[^/]+\/files\/(?:EN|AR)\/(?:preview|download)|global\/(?:header|footer))\/?$/.test(req.path)) {
      const allowed = await this.cache.rate(req.ip ?? 'unknown');
      if (allowed === false) throw new ThrottlerException();
      if (allowed === true) return true;
    }
    return super.canActivate(context);
  }
}
