# Trash

CMS route: `/dashboard/trash/`.
Hook: `src/hooks/useTrash.js`. Components: `TrashClient.jsx`.

## Workflow

The Trash screen filters deleted records, restores them or deletes them permanently. Restore refreshes the affected module query prefixes and the overview.

## Queries and mutations

Exports: `useTrash`, `useRestoreTrashItem`, `usePermanentlyDeleteTrashItem`.

Query and invalidation keys appearing in the hook: `["trash", params]`, `["trash"]`, `["admin-dashboard"]`, `["enquiries"]`, `["resources"]`, `["partners-technologies"]`, `["chemical-catalogue"]`, `["admins"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /trash`
- `POST /trash/${type}/${id}/restore`
- `DELETE /trash/${type}/${id}`

Backend contract, validation and business rules: [`waptco_backend/docs/trash.md`](../../waptco_backend/docs/trash.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).
