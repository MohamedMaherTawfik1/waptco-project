# Partners & Technologies API

All admin routes below use the project's configured API prefix, session cookie and the indicated `partners-technologies:read`, `:write` or `:delete` permission. POST, PUT and DELETE also require `X-CSRF-Token`. The migration grants these permissions to the bootstrap admin; the bootstrap script includes them for a newly created first admin.

| Method | Admin route | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `/partners-technologies/partners?q=&relationshipType=` | read | List ordered partners; `meta.displayed`, `meta.total` and each `missingArabic` |
| GET | `/partners-technologies/partners/next-order` | read | Suggested order |
| GET | `/partners-technologies/partners/:id` | read | Detail |
| POST, PUT | `/partners-technologies/partners`, `/partners-technologies/partners/:id` | write | Create or update |
| DELETE | `/partners-technologies/partners/:id` | delete | Soft delete |
| GET | `/partners-technologies/categories` | read | Ordered categories, total and missing Arabic |
| GET | `/partners-technologies/categories/next-order` | read | Suggested order |
| POST, PUT | `/partners-technologies/categories`, `/partners-technologies/categories/:id` | write | Create or update |
| DELETE | `/partners-technologies/categories/:id` | delete | Soft delete |
| GET | `/partners-technologies/dashboard` | read | `publishedPartners`, `technologyCategories`, `missingArabic` |

Partner writes accept JSON, or multipart form data with a `payload` JSON string and a single `logo` file. The logo is required on creation and optional on update. A full write supplies `name`, `sector`, `description` as `{ "en": "...", "ar": "..." }`, `relationshipType` (`Group company`, `Authorised partner`, or `Technology partner`), and integer `order`. Optional localized objects are `group`, `basedIn`, `linkLabel`, `sourceNote`; send empty EN and AR to clear. Optional fields are `externalLink`, `published` and `showInHero`. Omitting group and basedIn on creation uses the specified defaults; omission on update retains existing values. Category writes use `name`, optional `description`, and `order`. Arabic is required when English is present, and name, sector and partner description require both languages. Public relationship labels are localized as `Tamimi Energy company` / `إحدى شركات تميمي للطاقة`, `Authorised partner` / `شريك معتمد`, and `Authorised technology partner` / `شريك تقني معتمد` for those three values respectively.

Upload verification reuses Settings' PNG decode, alpha check, SVG allowlist and storage. It checks file content, MIME and extension; the maximum is 5 MiB. For SVG, an explicit numeric pixel width (unitless or `px`) is used; if width is absent, the width of a valid `viewBox` is used. Other width units and percentages are rejected. The safe SVG is rasterized at a bounded preview size and at least one pixel must have alpha below 255. PNG is decoded and likewise must contain at least one non-opaque pixel. Both formats must be at least 400 pixels wide. This detects actual transparency, not the semantic intent of a background. URLs are under `/uploads/settings/` and receive the existing media security headers. Preview selection locally in the frontend and send the logo with Save; there is no separate selection upload. This path does not support video.

Apply `1760000009000-CreateMediaSaveDrafts` before deploying. A file save first commits validated partner data as a non-public draft, then writes the image, then rechecks conflicts and publishes the partner and Activity Log in a second transaction. Until publication the old logo remains referenced. Storage failure returns 503 and does not publish the partner; a concurrent change returns 409. Failed validation or draft commit writes no file. On a publication error, a new transaction locks and checks the partner, including Trash, before removing an unreferenced new file. If the database cannot be reached the file is retained to protect a possibly committed reference; failed cleanup or process interruption can leave orphans. Operators should reconcile storage against committed references before removing orphans. Unconsumed drafts are removed on a later upload after 24 hours.

Public routes are `GET /api/v1/public/partners-technologies?lang=en|ar` and `GET /api/v1/public/partners-technologies/partners/:id`. The directory includes ordered `partners`, localized `hero` strings and ordered `categories`; profile and directory exclude hidden and deleted partners. Category names/descriptions and partner fields are returned as EN/AR objects; relationship is the fixed bilingual website label. Other page text belongs to Pages & Home.

Orders are unique among nondeleted rows separately for partners and categories. The migration creates generated unique indexes and a lock row. All module writes and restores acquire that row in the same transaction, serializing the hero limit and order checks. Hidden partners count toward the three hero selections. Deleted entries retain all data and files for restoration. Missing Arabic counts each EN field with empty AR, excluding deleted entries.

Trash integrates with the exported restore services and logs restoration under the mutation lock. Order conflicts move the restored item to the end; a full Hero allocation disables that flag. See [Trash API](trash.md) for retention, permanent deletion and cleanup. The central [Dashboard](dashboard.md) uses this module's summary. Activity logs for partner creates, updates and deletes are written in the same database transaction using the session admin.
