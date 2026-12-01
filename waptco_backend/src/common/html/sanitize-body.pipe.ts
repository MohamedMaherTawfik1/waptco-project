import {
  ArgumentMetadata,
  HttpStatus,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { AppException } from '../errors/app.exception';
import {
  HtmlNotAllowedError,
  sanitizeRequestBody,
} from './sanitize-request-body';

/**
 * Runs after multipart parsing (Multer), so `payload` is already on the body.
 * Express middleware is too early: company saves are FormData and req.body is
 * still empty at that point.
 */
@Injectable()
export class SanitizeBodyPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata) {
    if (
      metadata.type !== 'body' ||
      value === null ||
      typeof value !== 'object'
    ) {
      return value;
    }

    try {
      sanitizeRequestBody(value);
    } catch (error) {
      if (error instanceof HtmlNotAllowedError) {
        throw new AppException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, {
          [error.field]: ['errors.html.not_allowed'],
        });
      }
      throw error;
    }

    return value;
  }
}
