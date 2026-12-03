# Activity Log

CMS route: `/dashboard/activity-log/`.
Hook: `src/hooks/useActivityLog.js`. Components: `ActivityLogClient.jsx`.

## Workflow

The activity screen filters by admin and dates. The hook has separate list and recent-activity keys. Activity entries are produced by backend operations.

## Queries and mutations

Exports: `useActivityLog`, `useRecentActivity`.

Query and invalidation keys appearing in the hook: `["activity-log", { adminId, from, to }]`, `["recent-activity"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /activity-log`
- `GET /activity-log/recent`

Backend contract, validation and business rules: [`waptco_backend/docs/activity-log.md`](../../waptco_backend/docs/activity-log.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).
