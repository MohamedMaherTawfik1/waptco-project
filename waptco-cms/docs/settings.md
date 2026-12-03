# Settings

CMS route: `/dashboard/settings/`.
Hook: `src/hooks/useSettings.js`. Components: `SettingsClient.jsx`.

## Workflow

Settings edits site configuration and branding. The hook chooses multipart when files are present and otherwise sends JSON; success invalidates settings and the overview.

## Queries and mutations

Exports: `useSettings`, `useUpdateSettings`.

Query and invalidation keys appearing in the hook: `["settings"]`, `["admin-dashboard"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /settings`
- `PUT /settings`

This hook also sends multipart requests via `sendMultipart`; consult the hook for file field names and endpoint.

Backend contract, validation and business rules: [`waptco_backend/docs/settings.md`](../../waptco_backend/docs/settings.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).
