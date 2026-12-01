# WAPTCO CMS Dashboard

Administration Dashboard for **WAPTCO** (Water & Power Technologies Company), fully integrated with the WAPTCO NestJS backend.

## Getting Started

### Local Development

1. Configure environment:
   ```bash
   cp .env.example .env.local
   ```
   Ensure `NEXT_PUBLIC_API_URL` points to your WAPTCO NestJS backend (default: `http://localhost:3020/api/v1/admin`).

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run development server:
   ```bash
   npm run dev
   ```

4. Build production static export:
   ```bash
   npm run build
   ```

## Supported Modules

- **Dashboard Overview**: Real backend statistics, missing Arabic indicators, recent activity & latest enquiries.
- **Enquiries**: Inbound contact enquiries with status workflows (New → Reviewed → Closed), search, filtering, CSV export.
- **Resources**: Technical library PDF downloads, category management, featured resources (max 3).
- **Partners & Technologies**: Partner profiles, technology categories, hero partners (max 3).
- **Chemical Catalogue**: Chemical catalogue entries, availability status, families, Riyadh updated month.
- **Solutions**: Fixed solutions (`technologies`, `chemicals`, `support`) content management.
- **Industries**: Fixed industries (`industrial`, `potable`, `process`) content management.
- **Pages & Home**: 7 fixed pages (`home`, `about`, `solutions`, `industries`, `partners`, `resources`, `contact`) and shared blocks.
- **SEO**: Meta titles, descriptions, share images with automatic ` | WAPTCO` suffix.
- **Activity Log**: Audit events log with filtering by admin and date range.
- **Trash & Recovery**: Soft-delete recovery within 30-day window and permanent deletion.
- **Admins**: Admin user management with single-role security model and session revocation.
- **Settings**: System branding, contact info, social links, footer, enquiry types, notification recipients.
