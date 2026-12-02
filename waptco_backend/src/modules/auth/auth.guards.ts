import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator';
import { AppException } from '../../common/errors/app.exception';
import { PERMISSION_KEY } from './permission.decorator';
import { SessionEntity } from './entities/session.entity';
import { AuthService } from './auth.service';
export type AuthenticatedRequest = Request & { authSession?: SessionEntity };
export const SESSION_COOKIE = 'waptco_session';
@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const res = context.switchToHttp().getResponse<Response>();
    if (req.url?.includes('/auth/')) {
      res.setHeader(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, private',
      );
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    const cookies = req.cookies as Record<string, unknown> | undefined;
    const raw = cookies?.[SESSION_COOKIE];
    if (typeof raw !== 'string' || !raw) throw new UnauthorizedException();
    const session = await this.auth.findSession(raw);
    if (!session)
      throw new AppException('SESSION_EXPIRED', HttpStatus.UNAUTHORIZED);
    req.authSession = session;
    return true;
  }
}
@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (
      ['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase()) ||
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ])
    )
      return true;
    if (!req.authSession) throw new UnauthorizedException();
    if (!this.auth.verifyCsrf(req.authSession, req.header('x-csrf-token')))
      throw new AppException('CSRF_INVALID', HttpStatus.FORBIDDEN);
    return true;
  }
}
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string>(PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) return true;
    const session = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>().authSession;
    if (!session) throw new UnauthorizedException();
    // Every authenticated active account has the sole Admin role.
    if (
      !session.admin ||
      session.admin.status !== 'active' ||
      session.admin.deletedAt
    )
      throw new AppException('SESSION_EXPIRED', HttpStatus.UNAUTHORIZED);
    return true;
  }
}
