import * as Joi from 'joi';
import { isIP } from 'node:net';
export const envValidationSchema = Joi.object({
  APP_ENV: Joi.string()
    .valid('local', 'staging', 'production')
    .default('local'),
  APP_PORT: Joi.number().port().default(3020),
  FRONTEND_ORIGINS: Joi.string().allow('').required(),
  TRUSTED_PROXY_IPS: Joi.string().allow('').custom((value: string, helpers) => {
    if (!value.trim()) return value;
    const valid = value.split(',').every((entry) => {
      const parts = entry.trim().split('/');
      const version = isIP(parts[0]);
      if (!version || parts.length > 2) return false;
      if (parts.length === 1) return true;
      if (!/^\d+$/.test(parts[1])) return false;
      const prefix = Number(parts[1]);
      return prefix > 0 && prefix <= (version === 4 ? 32 : 128);
    });
    return valid ? value : helpers.error('any.invalid');
  }),
  PUBLIC_SITE_URL: Joi.string().allow('').optional(),
  SWAGGER_ENABLED: Joi.boolean().default(false),
  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().port().default(3306),
  DB_DATABASE: Joi.string().required(),
  DB_USERNAME: Joi.string().required(),
  DB_PASSWORD: Joi.string().allow('').required(),
  SESSION_TTL_MINUTES: Joi.number().integer().positive().default(480),
  COOKIE_SECURE: Joi.boolean().optional(),
  COOKIE_SAME_SITE: Joi.string().valid('lax', 'strict', 'none').default('lax'),
  SMTP_URL: Joi.string().allow('').optional(),
  SMTP_FROM: Joi.string().email().allow('').optional(),
  CMS_ENQUIRY_URL_TEMPLATE: Joi.string().allow('').optional(),
  RESOURCE_PRIVATE_ROOT: Joi.string().default('./private/resources'),
  UPLOAD_ROOT: Joi.string().default('./public/uploads'),
  UPLOAD_MAX_BYTES: Joi.number().integer().positive().default(10485760),
  RATE_LIMIT_TTL: Joi.number().positive().default(60),
  RATE_LIMIT_LIMIT: Joi.number().integer().positive().default(100),
}).custom(
  (
    value: {
      APP_ENV: string;
      COOKIE_SECURE?: boolean;
      COOKIE_SAME_SITE: string;
    },
    helpers,
  ) => {
    const secure = value.COOKIE_SECURE ?? value.APP_ENV === 'production';
    if (
      (value.APP_ENV === 'production' || value.COOKIE_SAME_SITE === 'none') &&
      !secure
    )
      return helpers.error('any.invalid');
    return value;
  },
);
