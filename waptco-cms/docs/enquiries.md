# Enquiries

CMS route: `/dashboard/enquiries/`.
Hook: `src/hooks/useEnquiries.js`. Components: `EnquiriesClient.jsx`, `EnquiriesFilter.jsx`, `EnquiriesTable.jsx`, `EnquiryDetailClient.jsx`, `EnquiryDetailsOffcanvas.jsx`.

## Workflow

The inbox lists and filters enquiries, opens details and changes status. The hook also invalidates enquiry and dashboard data after relevant actions. CSV export is provided by the backend.

## Queries and mutations

Exports: `useEnquiries`, `useEnquiryNewCount`, `useEnquiryTypeOptions`, `useEnquiryDashboard`, `useEnquiry`, `useOpenEnquiry`, `useUpdateEnquiryStatus`, `useDeleteEnquiry`.

Query and invalidation keys appearing in the hook: `["enquiries", params]`, `["enquiries", "new-count"]`, `["enquiries", "type-options"]`, `["enquiries", "dashboard"]`, `["enquiries", reference]`, `["enquiries"]`, `["admin-dashboard"]`, `["trash"]`.

Direct API calls (relative to `/api/v1/admin`):
- `GET /enquiries`
- `GET /enquiries/new-count`
- `GET /enquiries/type-options`
- `GET /enquiries/dashboard`
- `GET /enquiries/${reference}`
- `POST /enquiries/${reference}/open`
- `PATCH /enquiries/${reference}/status`
- `DELETE /enquiries/${reference}`

Backend contract, validation and business rules: [`waptco_backend/docs/enquiries.md`](../../waptco_backend/docs/enquiries.md).

Common authentication, error handling and static export conventions are described in [architecture.md](architecture.md).

Received timestamps in the table and detail panel use `Asia/Riyadh`; the exported CSV filename uses the Riyadh calendar date. The backend formats the CSV's received timestamps in Riyadh time and applies Riyadh date boundaries to filters.
