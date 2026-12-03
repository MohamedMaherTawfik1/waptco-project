export default () => ({
  app: {
    env: process.env.APP_ENV ?? 'local',
    port: Number(process.env.APP_PORT ?? 3020),
    frontendOrigins: (process.env.FRONTEND_ORIGINS ?? '')
      .split(',')
      .map((s) => s.trim().replace(/\/$/, ''))
      .filter(Boolean),
    swaggerEnabled: process.env.SWAGGER_ENABLED === 'true',
    publicSiteUrl: process.env.PUBLIC_SITE_URL,
    trustedProxies: (process.env.TRUSTED_PROXY_IPS ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 3306),
    database: process.env.DB_DATABASE,
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
  },
  auth: {
    sessionTtlMinutes: Number(process.env.SESSION_TTL_MINUTES ?? 480),
    cookieSecure:
      process.env.COOKIE_SECURE === 'true' ||
      (process.env.COOKIE_SECURE === undefined &&
        process.env.APP_ENV === 'production'),
    cookieSameSite: process.env.COOKIE_SAME_SITE ?? 'lax',
  },
  mail: {
    smtpUrl: process.env.SMTP_URL,
    from: process.env.SMTP_FROM,
    enquiryUrlTemplate: process.env.CMS_ENQUIRY_URL_TEMPLATE,
  },
  resources: {
    privateRoot: process.env.RESOURCE_PRIVATE_ROOT ?? './private/resources',
  },
  upload: {
    root: process.env.UPLOAD_ROOT ?? './public/uploads',
    maxBytes: Number(process.env.UPLOAD_MAX_BYTES ?? 10485760),
  },
  rateLimit: {
    ttl: Number(process.env.RATE_LIMIT_TTL ?? 60),
    limit: Number(process.env.RATE_LIMIT_LIMIT ?? 100),
  },
});
