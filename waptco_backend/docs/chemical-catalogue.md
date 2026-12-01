# Chemical Catalogue API

Run `1760000007000-CreateChemicalCatalogue` after the preceding migrations. It creates the rows table with an active-only unique order and a singleton state row. All authenticated active admins have access; route permission names remain for compatibility. Admin routes use the existing session and CSRF guards; see [Admins](admins.md).

| Method | Route | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `/api/v1/admin/chemical-catalogue` | read | Ordered active rows, total and Updated date |
| GET | `/api/v1/admin/chemical-catalogue/next-order` | read | Current maximum active order + 1 |
| GET | `/api/v1/admin/chemical-catalogue/dashboard` | read | Total missing Arabic fields |
| GET | `/api/v1/admin/chemical-catalogue/:id` | read | Row detail |
| POST | `/api/v1/admin/chemical-catalogue` | write | Create |
| PUT | `/api/v1/admin/chemical-catalogue/:id` | write | Update |
| DELETE | `/api/v1/admin/chemical-catalogue/:id` | delete | Soft delete, returns 204 |
| GET | `/api/v1/public/chemical-catalogue` | public | Ordered active rows and Updated date for Solutions |

POST and PUT accept JSON like:

```json
{
  "category": {"en":"Membrane chemicals", "ar":"كيماويات الأغشية"},
  "families": [{"en":"Antiscalants", "ar":"مانعات الترسب"}],
  "availability":"On enquiry",
  "order":1
}
```

Category and every family require nonblank EN and AR, and at least one family is required. Family array order is preserved. Field errors use paths such as `category.ar`, `families.0.en`, and `families.0.ar` (zero-based). Availability codes are `On enquiry`, `In stock`, and `Custom`; responses contain `{code,en,ar}` using the fixed translations. Each row includes `missingArabic`, counted per category or family text with English and no Arabic, for legacy data. List responses include `meta.total`; the dashboard excludes deleted rows. No search, filter, export or pagination is provided.

The independent singleton state is updated in the same transaction as every successful create, edit or soft delete, along with its Activity Log entry. It remains available after deletion of the last row. `meta.updatedAt` is a UTC ISO instant, and `meta.updatedMonth` contains `en` and `ar` Gregorian month/year strings in Asia/Riyadh; both are null before the first change. An order conflict, validation error or transaction rollback does not change the state. All writes acquire the singleton state row lock and active-only unique index enforces order as a second safeguard.

Trash uses type `chemical-catalogue` and the category English name. Restore acquires the same lock, retains all row data, moves the row to `MAX(order)+1` if needed and reports the adjustment. It logs once in the same transaction. Restore and manual or automatic permanent deletion do not change Updated. See [Trash](trash.md). The surrounding Catalogue Information copy, image and button belong to Pages & Home.
