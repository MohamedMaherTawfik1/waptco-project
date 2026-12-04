# Resources API

## Setup and permissions

Run the WAPTCO migration `1760000004000-CreateResources` before using the module. It creates resource and category tables, active-only unique Order and Slug indexes, a foreign key, and a singleton transaction lock. All authenticated active admins have access; route permission names remain for compatibility. See [Admins](admins.md).

Set `RESOURCE_PRIVATE_ROOT` to a private persistent volume that no web server exposes. The default is `./private/resources`, outside `UPLOAD_ROOT`. Storage checks resolved real paths and refuses to write or read if the private root lies under the app's public uploads directory. Operators must also ensure reverse proxies, static servers and backups do not expose it. File keys and absolute paths are never included in API responses.

Every admin route below needs an active session and the indicated permission. Mutating requests also require `X-CSRF-Token`. Responses use the common `{data: ...}` envelope, except 204 deletions. No file/category administration route implements pagination or CSV export.

## Admin files

Base `/api/v1/admin/resources`:

- `GET /?q=...&categoryId=<uuid>` (`resources:read`): English-title search and category filter combine. Returns `{data:[...],meta:{displayed,total,featured}}`; total and featured count all active records including Hidden, before filtering. Each row has title and description in both languages, category, format, pages, Featured, status, Order, `fileEn` and `fileAr` metadata `{name,size}` or null, `fileState` and `missingArabic`.
- `GET /next-order` returns `{data:{order}}`, the current active maximum + 1. This is a suggestion, not a reservation.
- `GET /:id` returns the same admin shape.
- `POST /` and `PUT /:id` (`resources:write`) accept a JSON body, or multipart/form-data with a JSON string `payload` and optional `fileEn` and `fileAr` PDF files. The PUT supplies the complete title, categoryId and Order; omitted optional scalar fields retain their current values, except an omitted description becomes empty. Example payload:

```json
{"title":{"en":"Company profile","ar":"ملف الشركة"},"description":{"en":"","ar":""},"categoryId":"00000000-0000-4000-8000-000000000001","format":"PDF","pages":3,"featured":false,"status":"Published","order":1,"removeEn":false,"removeAr":false}
```

  Format defaults to `PDF`, status to `Published`, Featured to false, and Pages to null on creation. Title is required in both languages; optional descriptions are at most 180 characters per language and Arabic is required if English exists. Pages is an optional integer >=1. Include `removeEn` or `removeAr` true to explicitly remove a file; do not combine removal and replacement for the same language. Switching to Listing hides Pages and files publicly but keeps stored attachments until explicit removal. A PDF without EN is allowed. Uploads are limited to 20 MiB per file and checked using the PDF signature, EOF marker and PDF parser; encrypted or malformed PDFs that cannot be parsed are rejected. The file size and original name are stored for administration.
- `DELETE /:id` (`resources:delete`) soft-deletes the row and retains files. A successful add/update/delete writes the corresponding Activity Log event with the trusted session admin in the same transaction.
- `GET /dashboard` (`resources:read`) returns `{data:{published,withoutEnglishFile,missingArabic}}`. Missing file counts active PDF records in either status with no EN; Listing and optional Arabic PDF files are excluded. Missing Arabic counts textual title/description and category name fields where EN exists and AR is blank.

## Categories

- `GET /categories` (`resources:read`) returns active categories in Order with `total` active files, `published` files and `missingArabic`.
- `GET /categories/next-order` gives max Order + 1 for categories independently of resources.
- `POST /categories` and `PUT /categories/:id` (`resources:write`) accept `{"name":{"en":"Safety","ar":"السلامة"},"slug":"safety","order":1}`. Both names and Order are required. Omit slug on add to generate it from the English name; omit it on update to preserve it. The CMS may suggest the slug while adding and stop updating it once the admin edits it. Slugs contain lowercase ASCII letters, digits and hyphens. Changing a slug changes `/resources/?category=<slug>` and breaks old links until their owners update them.
- `DELETE /categories/:id` (`resources:delete`) fails with a conflict if any active resource, Hidden or Published, uses the category. Empty categories are soft-deleted.

Order is unique among active files and independently among active categories; active category slugs are unique. Hidden Featured resources count toward the maximum of three. All mutations, including category delete, acquire the same database row lock before checking and writing. Unique database indexes provide an additional guarantee for active Order and Slug; writes bypassing this service must honor the Featured limit and lock protocol. Conflicts use the messages specified for duplicate Order, duplicate Slug, maximum Featured, and a category containing files.

## Public library and PDF delivery

`GET /api/v1/public/resources?category=<slug>` returns `{data:{categories,hero,resources}}`: ordered active categories with published counts, the first three Published + Featured resources by Order, and Published resources filtered by category slug if given. Hero is independent of the library filter. Pages & Home owns the page's surrounding text. All these reads use the same active/published resource source.

For PDF with an English file, each language has Preview and Download URLs of the form `/api/v1/public/resources/:id/files/EN/preview`, `/EN/download`, `/AR/preview`, and `/AR/download`. Preview returns `Content-Disposition: inline`, Download `attachment`; opening a tab is the frontend's responsibility. For Arabic, the Arabic PDF is used when available, otherwise EN. If EN is missing, neither language has links even if AR exists, and state is `File not yet supplied`. Listing returns `No file needed`, null Pages and no links. Each file request rechecks that the resource and category are active, the resource is Published, its format is PDF, and EN exists; Hidden/deleted files return 404 even if an earlier URL is known. Responses carry a restrictive media CSP and `Cache-Control: private, no-store`.

### Public Resources page

`GET /api/v1/public/pages-home/resources` is anonymous and read-only. It returns four ordered sections in a single `data` envelope. All localized fields use `{en, ar}` strings; file URLs are relative to the backend origin. Example:

```json
{"data":{"key":"resources","name":"Resources","path":"/en/resources/","sections":[
{"key":"hero","name":"Hero","content":{"heading":{"en":"Resources","ar":"الموارد"},"intro":{"en":"Library","ar":"المكتبة"},"button1":{"label":{"en":"Browse","ar":"تصفح"},"link":"/resources/#library"},"button2":{"label":{"en":"Contact","ar":"تواصل"},"link":"/contact/"}},"external":[{"id":"00000000-0000-4000-8000-000000000001","title":{"en":"Guide","ar":"دليل"},"description":{"en":"Description","ar":"الوصف"},"category":{"id":"category-id","name":{"en":"Safety","ar":"السلامة"},"slug":"safety"},"format":"PDF","pages":3,"featured":true,"order":1,"fileState":"Available","files":{"EN":{"preview":"/api/v1/public/resources/00000000-0000-4000-8000-000000000001/files/EN/preview","download":"/api/v1/public/resources/00000000-0000-4000-8000-000000000001/files/EN/download"},"AR":{"preview":"/api/v1/public/resources/00000000-0000-4000-8000-000000000001/files/AR/preview","download":"/api/v1/public/resources/00000000-0000-4000-8000-000000000001/files/AR/download"}}}]},
{"key":"categories","name":"Library categories","content":{"heading":{"en":"Categories","ar":"التصنيفات"},"note":{"en":"Browse","ar":"تصفح"}},"external":[{"id":"category-id","name":{"en":"Safety","ar":"السلامة"},"slug":"safety","order":1,"published":1,"filterLink":"/resources/?category=safety#library"},{"id":"empty-id","name":{"en":"Empty","ar":"فارغ"},"slug":"empty","order":2,"published":0,"filterLink":"/resources/?category=empty#library"}]},
{"key":"library","name":"Resource library","content":{"heading":{"en":"Library","ar":"المكتبة"},"note":{"en":"Browse","ar":"تصفح"},"searchPlaceholder":{"en":"Search","ar":"بحث"}},"external":[{"id":"00000000-0000-4000-8000-000000000001","title":{"en":"Guide","ar":"دليل"},"description":{"en":"Description","ar":"الوصف"},"category":{"id":"category-id","name":{"en":"Safety","ar":"السلامة"},"slug":"safety"},"format":"PDF","pages":3,"featured":true,"order":1,"fileState":"Available","files":{"EN":{"preview":"/api/v1/public/resources/00000000-0000-4000-8000-000000000001/files/EN/preview","download":"/api/v1/public/resources/00000000-0000-4000-8000-000000000001/files/EN/download"},"AR":{"preview":"/api/v1/public/resources/00000000-0000-4000-8000-000000000001/files/AR/preview","download":"/api/v1/public/resources/00000000-0000-4000-8000-000000000001/files/AR/download"}}}],"total":1},
{"key":"callToAction","name":"Call to action","content":{"heading":{"en":"Discuss","ar":"ناقش"},"text":{"en":"Contact us","ar":"تواصل معنا"},"button":{"label":{"en":"Contact","ar":"تواصل"},"link":"/contact/"},"backgroundImage":null},"external":{"block":"discussApplication","content":{"heading":{"en":"Discuss","ar":"ناقش"},"text":{"en":"Contact us","ar":"تواصل معنا"},"button":{"label":{"en":"Contact","ar":"تواصل"},"link":"/contact/"},"backgroundImage":null}}}
]}}
```

Hero contains at most three Featured and Published active resources in display order. Categories include active empty categories, and `published` counts only active Published resources with active categories. The library contains all such resources and `total` is their count. PDF with missing EN file metadata returns `File not yet supplied` with both links null. Listing has `No file needed`, null `pages`, and null links. File availability in this metadata is based on the stored file record; if a recorded file is missing from the private volume, the actual file endpoint returns 404 even though metadata can temporarily show `Available`.

For the current small library, search titles in EN and AR and filter by category on the public frontend using this unfiltered list; the frontend reads `?category=slug`. This page endpoint uses one fixed cache key independent of query parameters. The separate `/api/v1/public/resources?category=...` endpoint retains its bounded category filter and existing contract. PDF Preview is the only link opened in a new tab; all other links use the same tab. Breadcrumb, eyebrow and card logo are static frontend elements. Hero button defaults are `/resources/#library` and `/contact/`; saved values take precedence. `callToAction` uses the same Shared Blocks → Discuss Your Application mapping as Industries and Partners.

The page and shared block are fetched together; the library reuses one ordered resource query with its category relation and one category query, with counts computed from already loaded published rows. The page caches public metadata only with `PUBLIC_CACHE_TTL_SECONDS` (default 300); resource/category and Pages & Home writes, including Trash restoration, invalidate it. The page and PDF endpoints use the shared configurable public rate limit (default 120 per IP/minute) with the existing in-memory fallback. PDF delivery is never cached and always rechecks database publication. As noted in README, Redis outage during a mutation can leave stale metadata until TTL expiry after recovery. Real Redis/MySQL integration is unverified.

## Trash and operational limits

`ResourcesService.restoreResource(id, actor)` and `restoreCategory(id, actor)` are called by Trash within 30 × 24 hours of deletion. They retain attachments and data and write the restoration Activity Log entry inside the transaction. A reused order moves the item to the end and a full Featured allocation turns Featured off; both adjustments are returned to the caller. A reused category slug or deleted parent category blocks restoration. See [Trash API](trash.md) for scheduling and permanent deletion.

New uploads are written to private storage before the database transaction, deleted on transaction failure and old replaced/removed files deleted only after commit. A filesystem cleanup failure is logged and may leave an inaccessible orphan; it does not invalidate the committed database record. Backup/restore must include the private volume. Run MySQL integration and race tests against a separate WAPTCO test database; fake-repository unit tests do not prove database lock, migration or cross-process behavior.
