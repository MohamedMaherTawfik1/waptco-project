# Dashboard

CMS route: `/dashboard/`.
Hook: `src/hooks/useDashboard.js`. Components: see the route and dashboard components.

## Workflow

The overview combines cards, Arabic completion indicators, latest enquiries and recent activity from the backend dashboard endpoint. Its React Query key is `admin-dashboard`.

## Queries and mutations

Exports: `useDashboardData`.

Query and invalidation keys appearing in the hook: `["admin-dashboard"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /dashboard`

Backend contract, validation and business rules: [`waptco_backend/docs/dashboard.md`](../../waptco_backend/docs/dashboard.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).
