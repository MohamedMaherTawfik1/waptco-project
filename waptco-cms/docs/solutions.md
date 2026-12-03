# Solutions

CMS route: `/dashboard/solutions/`.
Hook: `src/hooks/useSolutions.js`. Components: `SolutionEditorClient.jsx`, `SolutionsClient.jsx`.

## Workflow

The list opens fixed solution editors. `SolutionEditorClient.jsx` uses `solutionValidation.js` and repeatable controls; the update hook sends the payload and image files as multipart. Backend validation remains authoritative.

## Queries and mutations

Exports: `useSolutions`, `useSolution`, `useUpdateSolution`.

Query and invalidation keys appearing in the hook: `["solutions"]`, `["solutions", key]`, `["solutions", variables.key]`, `["admin-dashboard"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /solutions`
- `GET /solutions/${key}`

This hook also sends multipart requests via `sendMultipart`; consult the hook for file field names and endpoint.

Backend contract, validation and business rules: [`waptco_backend/docs/solutions.md`](../../waptco_backend/docs/solutions.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).
