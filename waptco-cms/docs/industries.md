# Industries

CMS route: `/dashboard/industries/`.
Hook: `src/hooks/useIndustries.js`. Components: `IndustriesClient.jsx`, `IndustryEditorClient.jsx`.

## Workflow

The list opens fixed industry editors. `IndustryEditorClient.jsx` edits bilingual content and images; the hook sends multipart updates and refreshes list and detail queries.

## Queries and mutations

Exports: `useIndustries`, `useIndustry`, `useUpdateIndustry`.

Query and invalidation keys appearing in the hook: `["industries"]`, `["industries", key]`, `["industries", variables.key]`, `["admin-dashboard"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /industries`
- `GET /industries/${key}`

This hook also sends multipart requests via `sendMultipart`; consult the hook for file field names and endpoint.

Backend contract, validation and business rules: [`waptco_backend/docs/industries.md`](../../waptco_backend/docs/industries.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).
