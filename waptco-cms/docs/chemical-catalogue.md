# Chemical Catalogue

CMS route: `/dashboard/chemical-catalogue/`.
Hook: `src/hooks/useChemicalCatalogue.js`. Components: `ChemicalCatalogueClient.jsx`, `ChemicalCatalogueTable.jsx`, `ChemicalEditClient.jsx`, `ChemicalFormPage.jsx`, `ChemicalRowModal.jsx`.

## Workflow

The list supports catalogue row creation, editing and deletion. The exported edit path uses `edit/?id=...`; the form reads the ID in the browser. The API returns catalogue metadata as well as rows.

## Queries and mutations

Exports: `useChemicalCatalogue`, `useChemicalCatalogueNextOrder`, `useChemicalCatalogueDashboard`, `useChemicalCatalogueRow`, `useCreateChemicalRow`, `useUpdateChemicalRow`, `useDeleteChemicalRow`.

Query and invalidation keys appearing in the hook: `["chemical-catalogue"]`, `["chemical-catalogue", "next-order"]`, `["chemical-catalogue", "dashboard"]`, `["chemical-catalogue", id]`, `["admin-dashboard"]`, `["trash"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /chemical-catalogue`
- `GET /chemical-catalogue/next-order`
- `GET /chemical-catalogue/dashboard`
- `GET /chemical-catalogue/${id}`
- `POST /chemical-catalogue`
- `PUT /chemical-catalogue/${id}`
- `DELETE /chemical-catalogue/${id}`

Backend contract, validation and business rules: [`waptco_backend/docs/chemical-catalogue.md`](../../waptco_backend/docs/chemical-catalogue.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).
