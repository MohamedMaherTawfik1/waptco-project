# WAPTCO Platform Monorepo

Monorepo for **WAPTCO** (Water & Power Technologies Company), containing the NestJS + MySQL/TypeORM backend API (`waptco_backend`) and the Next.js static-export bilingual Admin CMS (`waptco-cms`).

## Repository Structure

```text
.
├── waptco_backend/   # NestJS 11 REST API, TypeORM + MySQL/MariaDB, session/CSRF auth, media validation
├── waptco-cms/       # Next.js 16 (output: "export") bilingual EN/AR Admin CMS dashboard
├── .gitignore
└── README.md
```

### Core Modules
- **Dashboard Overview** — Aggregated KPIs, missing Arabic translation counters, latest enquiries, and recent activity
- **Pages & Home** — Fixed pages (`home`, `about`, `solutions`, `industries`, `partners`, `resources`, `contact`) and `shared-blocks`
- **Solutions** — Fixed solution pillars (`technologies`, `chemicals`, `support`)
- **Industries & Applications** — Fixed industries (`industrial`, `potable`, `process`)
- **Chemical Catalogue** — Bilingual categories, product families, availability statuses, and Riyadh updated month
- **Partners & Technologies** — Partner profiles (3 relationship types, Hero cap of 3) and Technology categories
- **Resources / Technical Library** — Private/downloadable PDFs, listings, categories, and Featured cap of 3
- **Enquiries** — Inbound enquiries workflow (`New` → `Reviewed` → `Closed`), filters, CSV export, and optional SMTP notifications
- **SEO & Settings** — Per-page SEO metadata, site branding, contact info, social links, footer, enquiry types, and notification recipients
- **Admins, Activity Log & Trash** — Single-role active Admin management, immutable audit log, and 30-day soft-delete recovery

---

## Prerequisites

- **Node.js**: 20+ LTS (matches `node:20-alpine` in `waptco-cms/Dockerfile`) and `npm`
- **Database**: MySQL 8+ or MariaDB 10.4+ with a dedicated database and user for `waptco_backend`

---

## Environment Setup

Copy the example templates and fill in your local values. Never commit `.env` or `.env.local`.

### 1. Backend (`waptco_backend`)

```bash
cd waptco_backend
cp .env.example .env
```

Key variables in `waptco_backend/.env.example`:
- `APP_ENV=local`, `APP_PORT=3020`, `SWAGGER_ENABLED=true`
- `FRONTEND_ORIGINS=http://localhost:3000` (comma-separated allowed CMS/site origins)
- `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`
- `UPLOAD_ROOT=./public/uploads`, `UPLOAD_MAX_BYTES=10485760`
- `RESOURCE_PRIVATE_ROOT=./private/resources` (must not be served publicly)
- `SESSION_TTL_MINUTES=480`, `COOKIE_SECURE=false` (`true` in HTTPS production), `COOKIE_SAME_SITE=lax`
- Optional: `PUBLIC_SITE_URL`, `SMTP_URL`, `SMTP_FROM`, `CMS_ENQUIRY_URL_TEMPLATE`

### 2. CMS (`waptco-cms`)

```bash
cd waptco-cms
cp .env.example .env.local
```

Key variable in `waptco-cms/.env.example`:
- `NEXT_PUBLIC_API_URL=http://localhost:3020/api/v1/admin`

> Note: `waptco-cms/.env.cpanel` contains only the public production `NEXT_PUBLIC_API_URL` (no secrets) and is read by `scripts/pack-deploy.mjs` when packaging static exports for cPanel.

---

## Running Locally

### 1. Install dependencies

```bash
cd waptco_backend && npm ci
cd ../waptco-cms && npm ci
```

### 2. Run database migrations (required before starting the backend)

```bash
cd waptco_backend
npm run migration:show
npm run migration:run
```

### 3. Create an initial Admin account

Set `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NAME`, and `BOOTSTRAP_ADMIN_PASSWORD` (12–1024 characters) in your environment and run:

```bash
cd waptco_backend
npm run admin:create-first
```

*(For local development seeding, `npm run seed:admin` is also available; see `waptco_backend/README.md` for full auth and session details.)*

### 4. Start development servers

```bash
# Terminal 1 — Backend API (default: http://localhost:3020)
cd waptco_backend
npm run start:dev

# Terminal 2 — CMS Dashboard (default: http://localhost:3000)
cd waptco-cms
npm run dev
```

- **Backend Health**: `http://localhost:3020/api/v1/admin/health`
- **Swagger Docs** (when `SWAGGER_ENABLED=true`): `http://localhost:3020/docs`
- **CMS Login**: `http://localhost:3000/login/`

---

## Testing & Production Builds

### Backend (`waptco_backend`)

```bash
cd waptco_backend
npm run build                    # Compile NestJS production bundle (dist/)
npm test                         # Run all Jest unit/service/controller test suites
npm run test:e2e -- --runInBand  # Run isolated health E2E spec
npm run lint                     # Run ESLint
```

### CMS (`waptco-cms`)

```bash
cd waptco-cms
npm test                         # Run Node test suites (test/**/*.test.mjs)
npm run build                    # Build Next.js static export (out/)
npm run lint                     # Run ESLint
```

---

## Deployment Notes

1. **Run migrations before backend startup**: TypeORM `synchronize` is disabled. Always run `npm run migration:run` (or `npm run migration:run:prod` after `npm run build`) before starting the production server (`npm run start:prod`).
2. **Cookies & CORS**: In HTTPS production, set `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=lax` (or `none` with `COOKIE_SECURE=true` for cross-site setups), and list exact allowed frontend origins in `FRONTEND_ORIGINS`.
3. **Timezone (`Asia/Riyadh`, UTC+3)**: Database timestamps are stored and returned as UTC ISO strings and displayed across the CMS (and Chemical Catalogue updated month) in **`Asia/Riyadh` (UTC+3)**. No-op saves preserve existing `updatedAt` timestamps.
4. **CMS static export deployment**: `waptco-cms` uses `output: "export"` and requires no Node.js runtime in production. Run `npm run build:deploy` inside `waptco-cms/` (reads `.env.cpanel`, builds `out/`, copies `scripts/htaccess.deploy` to `out/.htaccess`, and archives `waptco-fe-deploy.tar.gz`) and extract the archive contents into the CMS domain document root. See `waptco-cms/DEPLOY.md` for step-by-step cPanel instructions.
