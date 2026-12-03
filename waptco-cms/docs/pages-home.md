# Pages & Home

CMS route: `/dashboard/pages/`.
Hook: `src/hooks/usePagesHome.js`. Components: `PageEditorClient.jsx`, `PageEditorModal.jsx`, `PagesClient.jsx`.

## Workflow

The list opens fixed page editors. Editors load sections and a version timestamp, edit bilingual content, and save JSON or multipart images. Shared sections are managed through shared blocks; public page responses also assemble data from other modules. See `PageEditorClient.jsx` and `pageSchemas.js`.

## Queries and mutations

Exports: `usePagesHome`, `usePageHome`, `useUpdatePageHome`.

Query and invalidation keys appearing in the hook: `["pages-home"]`, `["pages-home", key]`, `["admin-dashboard"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /pages-home`
- `GET /pages-home/${key}`
- `PUT /pages-home/${key}`

This hook also sends multipart requests via `sendMultipart`; consult the hook for file field names and endpoint.

Backend contract, validation and business rules: [`waptco_backend/docs/pages-home.md`](../../waptco_backend/docs/pages-home.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).
