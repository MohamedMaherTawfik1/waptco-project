# Resources

CMS route: `/dashboard/resources/`.
Hook: `src/hooks/useResources.js`. Components: `ResourceCategoriesModal.jsx`, `ResourceEditClient.jsx`, `ResourceFormPage.jsx`, `ResourceModal.jsx`, `ResourcesClient.jsx`, `ResourcesFilter.jsx`, `ResourcesTable.jsx`.

## Workflow

The resource list manages files and metadata; category management is separate. Resource mutations send `fileEn` and `fileAr` in multipart when supplied, otherwise JSON. The backend supplies the public library and controls file access.

## Queries and mutations

Exports: `useResources`, `useResourceNextOrder`, `useResourceDashboard`, `useResource`, `useCreateResource`, `useUpdateResource`, `useDeleteResource`, `useResourceCategories`, `useCategoryNextOrder`, `useCreateCategory`, `useUpdateCategory`, `useDeleteCategory`, `useCreateResourceCategory`, `useUpdateResourceCategory`, `useDeleteResourceCategory`.

Query and invalidation keys appearing in the hook: `["resources", params]`, `["resources", "next-order"]`, `["resources", "dashboard"]`, `["resources", id]`, `["resources"]`, `["admin-dashboard"]`, `["trash"]`, `["resources", "categories"]`, `["resources", "categories", "next-order"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /resources`
- `GET /resources/next-order`
- `GET /resources/dashboard`
- `GET /resources/${id}`
- `POST /resources`
- `PUT /resources/${id}`
- `DELETE /resources/${id}`
- `GET /resources/categories`
- `GET /resources/categories/next-order`
- `POST /resources/categories`
- `PUT /resources/categories/${id}`
- `DELETE /resources/categories/${id}`

This hook also sends multipart requests via `sendMultipart`; consult the hook for file field names and endpoint.

Backend contract, validation and business rules: [`waptco_backend/docs/resources.md`](../../waptco_backend/docs/resources.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).
