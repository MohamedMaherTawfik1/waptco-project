import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { AppException } from '../../common/errors/app.exception';
import { AuthService } from './auth.service';
import { AuthenticatedRequest, SESSION_COOKIE } from './auth.guards';
import { LoginDto } from './dto/login.dto';
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}
  private cookieOptions() {
    return {
      httpOnly: true,
      secure: this.config.get<boolean>('auth.cookieSecure', false),
      sameSite: this.config.get<'lax' | 'strict' | 'none'>(
        'auth.cookieSameSite',
        'lax',
      ),
      path: '/',
    } as const;
  }
  @Public()
  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    let result: Awaited<ReturnType<AuthService['login']>>;
    try {
      result = await this.auth.login(dto);
    } catch (error) {
      if (error instanceof UnauthorizedException)
        throw new AppException('UNAUTHENTICATED', HttpStatus.UNAUTHORIZED, {
          _form: ['Email or password is incorrect.'],
        });
      throw error;
    }
    res.cookie(SESSION_COOKIE, result.raw, {
      ...this.cookieOptions(),
      expires: result.expiresAt,
    });
    return { data: this.auth.view(result.admin, result.csrf) };
  }
  @Get('me') async me(@Req() req: AuthenticatedRequest) {
    const session = req.authSession!;
    return {
      data: this.auth.view(session.admin, await this.auth.rotateCsrf(session)),
    };
  }
  @Post('logout') @HttpCode(204) async logout(
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.logout(req.authSession!);
    res.clearCookie(SESSION_COOKIE, this.cookieOptions());
  }
}
