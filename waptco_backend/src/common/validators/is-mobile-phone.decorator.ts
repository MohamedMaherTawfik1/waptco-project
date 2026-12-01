import { applyDecorators } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { registerDecorator, ValidationOptions } from 'class-validator';

export const MOBILE_PHONE_REGEX = /^[0-9]{9,12}$/;

/**
 * Validates the optional `mobile` phone field (TT-10):
 * - Optional: missing / null / undefined is accepted.
 * - When provided: must be a string consisting of 9 to 12 digits (0-9 only).
 * - Preserves leading zeros.
 * - Rejects +, spaces, symbols, letters, fractions, numbers.
 * - Invalid value returns HTTP 400 with VALIDATION_ERROR.
 */
export function IsValidMobilePhone(validationOptions?: ValidationOptions) {
  return applyDecorators(
    ApiPropertyOptional({
      type: String,
      nullable: true,
      example: '0501234567',
      description:
        'Optional mobile number (9 to 12 English digits [0-9] only, no +, spaces or symbols)',
    }),
    function (object: object, propertyName: string) {
      registerDecorator({
        name: 'isValidMobilePhone',
        target: object.constructor,
        propertyName,
        options: {
          message: 'errors.mobile.invalid',
          ...validationOptions,
        },
        validator: {
          validate(value: unknown) {
            // Optional: null and undefined pass
            if (value === null || value === undefined) {
              return true;
            }
            // Must be a string (reject number, boolean, array, object)
            if (typeof value !== 'string') {
              return false;
            }
            // Must match 9 to 12 English digits [0-9] only
            return MOBILE_PHONE_REGEX.test(value);
          },
        },
      });
    },
  );
}
