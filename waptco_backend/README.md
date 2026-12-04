# waptco_backend

NestJS backend with MySQL and TypeORM, including admin management, database-backed sessions, Dashboard, Activity Log and Trash. The database must be available before the application starts; health is a process endpoint, not a database readiness probe.

## Local setup

1. Install a supported Node.js runtime and npm, and run `npm ci`.
2. Create a separate MySQL database and a dedicated user with access to it. Do not reuse the reference project's database or credentials.
3. Copy `.env.example` to `.env` and set the database credentials and frontend origins for your environment. Never commit `.env`.
4. Run `npm run start:dev`. The default health URL is `http://localhost:3020/api/v1/admin/health`; Swagger is at `http://localhost:3020/docs` when `SWAGGER_ENABLED=true`.

Run `npm run build`, `npm run lint`, and `npm test -- --runInBand` for checks. Migration commands are `npm run migration:run`, `migration:show`, and `migration:revert`. The CLI reads `.env` using `src/database/data-source.ts`; `synchronize` is disabled. Create and review migrations when adding entities. The migrations create the Activity Log, admin and session tables.

`src/config/constants.ts` contains API paths; `src/config/configuration.ts` and `env.validation.ts` define runtime configuration. `src/common` contains validation, localized DTOs, errors, response envelope, i18n, HTML sanitization, pagination, storage and file validation. Storage purpose rules in `disk-storage.service.ts` are reference defaults to review for each feature. The global storage module provides `DiskStorageService`.

## Adding another feature

Create `src/modules/<feature>/` with the module, controller and services in the module root. Put request/response DTO files under `dto/` and TypeORM entity files under `entities/`; create both directories for each module, even when one has no files yet. Keep internal types and helpers separate from DTOs. Define TypeORM entities, register them with `TypeOrmModule.forFeature([Entity])`, inject repositories into the service, register controller and service in the feature module, then import it in `AppModule`. Create a migration and tests for its behavior. Apply validation decorators to DTOs and decide permissions and file rules before exposing endpoints.

Session authentication, CSRF and single-role Admin authorization are enforced by the global guards. See [Admins](docs/admins.md) for the permission catalog and session policy. Add future feature-specific decorators and models with their owning features.

The new app only uses standard CORS origin checks; the reference additionally blocks unrecognized browser origins in middleware. Swagger, rate limiting and static uploads are configured in `main.ts` and `app.module.ts`; review their deployment policy before use.

[Reference documentation](docs/tamimi-backend-reference.md)

Run `npm run test:e2e -- --runInBand` for the isolated health HTTP test. It builds a test module without TypeORM and does not verify the full application or MySQL connection.

Activity Log foundation: see [service, retention and protected API](docs/activity-log.md). Activity Log reads require an active session and the activity-log:read permission.

## Admin bootstrap and sessions

Use a dedicated WAPTCO MySQL database. Run `npm run migration:run` before starting the app or creating the first admin. Provide `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NAME` and `BOOTSTRAP_ADMIN_PASSWORD` (12–1024 characters) privately in the environment or an ignored local `.env`, then run `npm run admin:create-first`. Never commit or print these values. The command refuses if any admin exists, uses a database advisory lock and hashes the password with Argon2. Remove bootstrap secrets afterward. All admins have full access; management and Trash restoration are described in [Admins](docs/admins.md).

`POST /api/v1/admin/auth/login` accepts email and password and returns an HttpOnly cookie and `data.csrfToken`. Sessions are stored as hashes with absolute expiry. `GET /api/v1/admin/auth/me` validates the active admin and rotates the CSRF token; use the newest token. Multiple tabs sharing a cookie can invalidate each other's CSRF token; refresh `/me` before retrying. `POST /api/v1/admin/auth/logout` needs `X-CSRF-Token` and revokes the session. Non-public state-changing routes require this header. Activity Log GET routes require `activity-log:read`; see its documentation for filters and responses.

Set `SESSION_TTL_MINUTES`, `COOKIE_SECURE` and `COOKIE_SAME_SITE` for deployment. Production requires secure cookies; SameSite=None also requires Secure. Cross-site frontend origins must be explicitly allowed by `FRONTEND_ORIGINS`, and clients must send credentials.

The existing in-process throttler defaults to `RATE_LIMIT_LIMIT=100` requests per `RATE_LIMIT_TTL=60` seconds per client IP and route; login has its own five-per-minute limit. It returns HTTP 429 with `RATE_LIMITED`. Limits apply independently to each application instance and do not cover static uploads. Configure TLS termination, edge rate limiting and DDoS protection at the reverse proxy/CDN, including request-body and connection limits. Multiple application instances need a shared edge limit (or shared throttler storage) for a cluster-wide limit.

For Home, About, Solutions, Industries, Partners, Resources, Header and Footer, optionally set `REDIS_URL` to a shared private Redis instance, `PUBLIC_CACHE_TTL_SECONDS` (default 300), `PUBLIC_RATE_LIMIT` (120) and `PUBLIC_RATE_WINDOW_SECONDS` (60). The public limit is shared across these endpoints and resource PDF preview/download requests per IP. PDF binaries are not cached. When Redis is unavailable, reads query the database and the existing in-process per-route throttler applies. Use a managed Redis service with authentication, TLS (`rediss://`), restricted network access and monitoring; do not expose it publicly. Admin updates to settings, solutions, industries, pages-home, resources, partners-technologies and chemical-catalogue, including related Trash operations, invalidate these public keys, and a version check prevents a concurrent old read from repopulating them. During Redis outages invalidation cannot be guaranteed across isolated instances; cached results can remain until TTL expiry after recovery. Keep edge rate limiting and DDoS protection enabled, especially during Redis outages.

By default forwarded IP headers are ignored, so requests behind a proxy share its IP. Set `TRUSTED_PROXY_IPS` to a comma-separated list of the actual immediate proxy IPs or narrow CIDRs (for example `127.0.0.1,10.0.0.0/24`) only after checking the deployment topology. Never trust arbitrary clients: proxies must remove untrusted incoming `X-Forwarded-For` values and set the correct chain, and direct access to the backend must be blocked. Empty configuration is safe by default; invalid addresses and `/0` networks fail startup. Incorrect trust can allow rate-limit spoofing or cause legitimate clients to share a limit. Check CDN/SSR egress IPs and traffic patterns before rollout.

Enquiries endpoints, Settings integration, SMTP and Trash integration: [Enquiries API](docs/enquiries.md).

Settings endpoints, approved assets and SMTP configuration: [Settings API](docs/settings.md).

Resources endpoints, private PDF storage and Trash integration: [Resources API](docs/resources.md).

Dashboard aggregation and response contract: [Dashboard API](docs/dashboard.md).
