# SEO

CMS route: `/dashboard/seo/`.
Hook: `src/hooks/useSeo.js`. Components: `SeoClient.jsx`, `SeoEditorClient.jsx`, `SeoModal.jsx`, `SeoTable.jsx`.

## Workflow

The SEO table opens page editors. The save payload contains bilingual meta title and description plus the existing image when unchanged; a new image is multipart. Image removal uses a dedicated DELETE endpoint.

## Queries and mutations

Exports: `useSeoPages`, `useSeoPage`, `useUpdateSeoPage`, `useRemoveSeoImage`.

Query and invalidation keys appearing in the hook: `["seo"]`, `["seo", key]`, `["seo", variables.key]`, `["admin-dashboard"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /seo`
- `GET /seo/${key}`
- `DELETE /seo/${key}/image`

This hook also sends multipart requests via `sendMultipart`; consult the hook for file field names and endpoint.

Backend contract, validation and business rules: [`waptco_backend/docs/seo.md`](../../waptco_backend/docs/seo.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).
