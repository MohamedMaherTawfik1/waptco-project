# CMS architecture and integration

The CMS is a Next.js App Router application. Routes live under `src/app`, business screens under `src/components/dashboard`, reusable form controls under `src/components/editor`, and API hooks under `src/hooks`. `src/providers` supplies authentication and React Query. `src/locales` contains English and Arabic UI and error strings. `src/utils/formatters.js` contains date formatting helpers.

## API and authentication

`src/app/api/api.js` creates the Axios client from `NEXT_PUBLIC_API_URL` (admin API prefix), sends credentials, applies locale headers and supplies the CSRF token for mutations. Login returns an HttpOnly session cookie and CSRF token. `/auth/me` rotates the token; the client refreshes and retries a request on `CSRF_INVALID`. The backend currently has one active Admin role with full access. Errors use `error.code` and may include `error.fields`; screens use shared helpers to display them.

JSON is used for ordinary updates. Image and file forms use `sendMultipart` with a JSON payload and files where their endpoints support multipart. The backend owns final validation and media storage. See the corresponding backend `docs/` module for detailed request rules.

## Routes and data

Dashboard screens live at `/dashboard/`. Pages & Home, Solutions, Industries and SEO use keyed editors; Catalogue, Partners, Resources and Admins include list and item workflows. The chemical edit export uses `/dashboard/chemical-catalogue/edit/?id=...`; `[id]/page.js` statically generates the `edit` route. Enquiries, Trash and Activity Log provide operational screens. Hooks identify React Query keys and invalidate caches after mutations.

| Module | Hook and principal query key | Admin API family |
| --- | --- | --- |
| Dashboard | `useDashboard`: `admin-dashboard` | `/dashboard` |
| Pages & Home | `usePagesHome`: `pages-home` | `/pages-home` |
| Solutions | `useSolutions`: `solutions` | `/solutions` |
| Industries | `useIndustries`: `industries` | `/industries` |
| Chemical Catalogue | `useChemicalCatalogue`: `chemical-catalogue` | `/chemical-catalogue` |
| Partners & Technologies | `usePartnersTechnologies`: `partners-technologies` | `/partners-technologies` |
| Resources | `useResources`: `resources` | `/resources` |
| Enquiries | `useEnquiries`: `enquiries` | `/enquiries` |
| SEO | `useSeo`: `seo` | `/seo` |
| Settings | `useSettings`: `settings` | `/settings` |
| Admins | `useUsers`: `admins` | `/admins` |
| Activity Log | `useActivityLog`: `activity-log`, `recent-activity` | `/activity-log` |
| Trash | `useTrash`: `trash` | `/trash` |

Content mutations invalidate their own module prefix. Mutations that affect overview data invalidate `admin-dashboard`; check each hook for exact detail updates and related invalidations before changing a workflow.

## Build and deployment

`next.config.mjs` enables `output: "export"`, trailing slashes and unoptimized images. `npm run build` creates the static export. `DEPLOY.md` describes cPanel packaging and the required build-time public API URL. The public API URL is embedded at build time; session cookies and CORS must match the deployment configuration.

## Timezone and dates

`formatDateTime` formats ISO instants in `Asia/Riyadh`; enquiry received dates and CSV filenames also use Riyadh time. The backend date filters use Riyadh calendar-day bounds. Database `datetime` values carry no timezone: TypeORM uses `Z` for UTC. The backend initializes each pooled MySQL session to `+00:00` on checkout; historical values written under a different convention may appear shifted. `DateRangeModal` derives today in Riyadh and uses local Date objects as calendar-day containers for its picker; no imports of this component were found in the current source.

## Contract review checklist

The endpoint families, query keys and feature entry points are mapped above and in the module pages. The following items still need a field-by-field comparison against their backend DTOs and service validation; a checked endpoint map alone is not a complete validation review.

- [ ] Pages & Home and shared blocks: all schema fields, media paths and version conflicts.
- [ ] Solutions and Industries: nested list validation, media and fixed item rules.
- [ ] Chemical Catalogue: bilingual rows, ordering and deletion constraints.
- [ ] Partners & Technologies and Resources: create/update fields, file validation, category constraints and soft deletion.
- [ ] Enquiries: filter and status validation, export and notifications.
- [ ] SEO and Settings: required fields, asset validation and cross-module references.
- [ ] Admins, Activity Log and Trash: account validation, filters, permissions, retention and restore constraints.
- [ ] Dashboard: aggregation consistency after all mutations.
