import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AppException } from '../errors/app.exception';
import { localizeFields, resolveLocale } from '../i18n/i18n.util';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const locale = resolveLocale(
      request.headers['accept-language'],
      request.headers['x-locale'],
    );

    if (request.url?.includes('/auth/')) {
      response.setHeader(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, private',
      );
      response.setHeader('Pragma', 'no-cache');
      response.setHeader('Expires', '0');
    }

    if (exception instanceof AppException) {
      const status = exception.getStatus();
      response.status(status).json({
        error: {
          code: exception.code,
          fields: localizeFields(exception.fields, locale),
        },
      });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();

      if (status === Number(HttpStatus.TOO_MANY_REQUESTS)) {
        response.status(status).json({ error: { code: 'RATE_LIMITED' } });
        return;
      }

      if (
        status === Number(HttpStatus.BAD_REQUEST) &&
        typeof body === 'object' &&
        body !== null &&
        'message' in body
      ) {
        const message = (body as { message: string | string[] }).message;
        const fields: Record<string, string[]> = {};
        const messages = Array.isArray(message) ? message : [message];
        fields._form = messages;
        response.status(status).json({
          error: { code: 'VALIDATION_ERROR', fields },
        });
        return;
      }

      if (status === Number(HttpStatus.UNAUTHORIZED)) {
        response.status(status).json({ error: { code: 'UNAUTHENTICATED' } });
        return;
      }

      if (status === Number(HttpStatus.FORBIDDEN)) {
        response.status(status).json({ error: { code: 'FORBIDDEN' } });
        return;
      }

      if (status === Number(HttpStatus.NOT_FOUND)) {
        response.status(status).json({ error: { code: 'NOT_FOUND' } });
        return;
      }

      if (status === Number(HttpStatus.CONFLICT)) {
        response.status(status).json({
          error: {
            code: 'CONFLICT',
            fields:
              typeof body === 'object' && body !== null && 'error' in body
                ? (body as Record<string, unknown>).error
                : undefined,
          },
        });
        return;
      }

      response.status(status).json({
        error: { code: 'INTERNAL_ERROR' },
      });
      return;
    }

    // Database unique constraint violations (e.g. concurrent slug or shortCode collision)
    const err = exception as Record<string, unknown> | null;
    const isDuplicate = Boolean(
      err &&
      (err.code === 'ER_DUP_ENTRY' ||
        err.errno === 1062 ||
        (err.driverError as Record<string, unknown>)?.code === 'ER_DUP_ENTRY' ||
        (err.driverError as Record<string, unknown>)?.errno === 1062 ||
        (typeof err.message === 'string' &&
          (err.message.includes('ER_DUP_ENTRY') ||
            err.message.includes('Duplicate entry') ||
            err.message.includes('UNIQUE constraint')))),
    );

    if (isDuplicate) {
      const rawMessage =
        err?.message ?? (err?.driverError as Record<string, unknown>)?.message;
      const msg = typeof rawMessage === 'string' ? rawMessage : '';
      if (/slug/i.test(msg)) {
        response.status(HttpStatus.CONFLICT).json({
          error: {
            code: 'CONFLICT',
            fields: {
              slug: 'This slug is already in use. Please enter a unique slug.',
            },
          },
        });
        return;
      }
      if (/short_code|shortCode/i.test(msg)) {
        response.status(HttpStatus.CONFLICT).json({
          error: {
            code: 'CONFLICT',
            fields: {
              shortCode: 'Short code already in use',
            },
          },
        });
        return;
      }
      response.status(HttpStatus.CONFLICT).json({
        error: {
          code: 'CONFLICT',
          fields: {
            _form: ['Duplicate entry conflict'],
          },
        },
      });
      return;
    }

    this.logger.error(
      `Unhandled error on ${request.method} ${request.url}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: { code: 'INTERNAL_ERROR' },
    });
  }
}
