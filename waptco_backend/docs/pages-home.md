# Pages & Home API

The migration creates seven fixed pages and `shared-blocks`; existing records are preserved. Empty defaults indicate content that needs editorial completion. `GET /api/v1/admin/pages-home` returns the fixed list. `GET /api/v1/admin/pages-home/:key` returns ordered sections, `source`, `external`, editable `content`, missing field paths and the version `lastUpdatedAt` (ISO UTC or null). The content key contains only fields owned by that screen; shared sections and module-sourced data are read-only. `GET /api/v1/public/pages-home/:key` returns page content with live sources. Keys are `home`, `about`, `solutions`, `industries`, `partners`, `resources`, `contact` and `shared-blocks` (admin only).

`PUT /api/v1/admin/pages-home/:key` requires an authenticated admin and CSRF token. Send the entire editable `content` exactly as returned, and `lastUpdatedAt` from the read. Example abbreviated for illustration only:

```json
{"lastUpdatedAt":null,"content":{"hero":{"heading":{"en":"Heading","ar":"عنوان"}}}}
```

A real save must include **all** editable sections and fixed entries returned by GET. To upload, send multipart `payload` containing the same JSON and use image file field names such as `content.hero.backgroundImage` and `content.whyWaptco.image`. Retain the current image URL or null in the JSON. A stale version returns 409 `CONFLICT` with `fields.lastUpdatedAt`; a validation failure returns 400, for example:

```json
{"error":{"code":"VALIDATION_ERROR","fields":{"content.howWeDeliver.heading.ar":["Arabic text is required."]}}}
```

Missing paths and section counts are computed on reads. Dashboard counts the shared blocks once. Source content stays in its owning module; SEO remains separately managed. Target image dimensions in the specification are recommendations. A group logo must be PNG with transparency or safe SVG. Default links containing category/type queries are validated against current resource categories and enquiry types on save.
