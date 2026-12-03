# Admins

CMS route: `/dashboard/users/`.
Hook: `src/hooks/useUsers.js`. Components: `AdminEditClient.jsx`, `AdminFormPage.jsx`, `UserModal.jsx`, `UsersClient.jsx`, `UsersFilter.jsx`, `UsersTable.jsx`.

## Workflow

The Admins list and editor manage accounts through the admin API. The backend uses a single active Admin role; password and account rules are enforced server-side.

## Queries and mutations

Exports: `useUsers`, `useUser`, `useAddUser`, `useUpdateUser`, `useDeleteUser`.

Query and invalidation keys appearing in the hook: `["admins"]`, `["admins", id]`, `["trash"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /admins`
- `GET /admins/${id}`
- `POST /admins`
- `PUT /admins/${updated.id}`
- `DELETE /admins/${id}`

Backend contract, validation and business rules: [`waptco_backend/docs/admins.md`](../../waptco_backend/docs/admins.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).
