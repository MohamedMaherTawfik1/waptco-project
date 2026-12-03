# Partners & Technologies

CMS route: `/dashboard/partners/`.
Hook: `src/hooks/usePartnersTechnologies.js`. Components: `PartnerEditClient.jsx`, `PartnerFormPage.jsx`, `PartnerModal.jsx`, `PartnersClient.jsx`, `PartnersFilter.jsx`, `PartnersTable.jsx`, `TechCategoriesModal.jsx`.

## Workflow

The Partners list manages profiles and technology categories. Partner create/update sends a `logo` file through multipart. PNG, JPEG/JPG/JFIF, WebP and safe SVG are accepted up to 5 MiB with a minimum width of 400px; existing logos remain on edits without a replacement; category mutations use JSON. Category changes affect the overview category count and Arabic indicator.

## Queries and mutations

Exports: `usePartners`, `usePartnerNextOrder`, `usePartnersDashboard`, `usePartner`, `useCreatePartner`, `useUpdatePartner`, `useDeletePartner`, `useTechCategories`, `useTechCategoryNextOrder`, `useCreateTechCategory`, `useUpdateTechCategory`, `useDeleteTechCategory`.

Query and invalidation keys appearing in the hook: `["partners-technologies", "partners", params]`, `["partners-technologies", "partners", "next-order"]`, `["partners-technologies", "dashboard"]`, `["partners-technologies", "partners", id]`, `["partners-technologies"]`, `["admin-dashboard"]`, `["partners-technologies", "partners"]`, `["trash"]`, `["partners-technologies", "categories"]`, `["partners-technologies", "categories", "next-order"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /partners-technologies/partners`
- `GET /partners-technologies/partners/next-order`
- `GET /partners-technologies/dashboard`
- `GET /partners-technologies/partners/${id}`
- `DELETE /partners-technologies/partners/${id}`
- `GET /partners-technologies/categories`
- `GET /partners-technologies/categories/next-order`
- `POST /partners-technologies/categories`
- `PUT /partners-technologies/categories/${id}`
- `DELETE /partners-technologies/categories/${id}`

This hook also sends multipart requests via `sendMultipart`; consult the hook for file field names and endpoint.

Backend contract, validation and business rules: [`waptco_backend/docs/partners-technologies.md`](../../waptco_backend/docs/partners-technologies.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).
