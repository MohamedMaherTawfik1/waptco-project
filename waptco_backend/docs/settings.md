# Settings API

## Status and initialization

Run the migrations on the WAPTCO database before starting this version. The settings migration creates a singleton initialized with the English values in the specification, the four enquiry options in their stated order, LinkedIn and X defaults, and the specified notification email. `lastUpdatedAt` is null until the first successful save. The three required branding files are absent and Arabic text defaults are blank: these are **not approved assets or translations**. Supply approved logos, share image and Arabic text before first save. The public Contact endpoint continues to return 503 until a valid first save.

All authenticated active admins have access to Settings. Permission names remain on routes for compatibility; see [Admins](admins.md).

## Admin API

- `GET /api/v1/admin/settings` requires `settings:read`, returning `{data:{branding,contactInfo,socialLinks,footer,enquiryTypes,notifications},lastUpdatedAt,missingArabic}`. The null timestamp lets the client hide Last updated. The response is the saved baseline for client-side dirty tracking, Discard and leave confirmation.
- `GET /api/v1/admin/settings/missing-arabic` requires `settings:read` and returns `{data:{count}}` calculated from saved data. A text is missing only when English is nonempty and Arabic is blank. The CMS can calculate the same rule locally for unsaved edits.
- `PUT /api/v1/admin/settings` requires `settings:write`, an active session, and `X-CSRF-Token`. Send all six sections together as JSON or as multipart/form-data with `payload` containing the JSON and optional file fields `headerLogo`, `footerLogo`, `favicon`, `defaultShareImage`. Every branding property is required in payload: keep the URL from the last read to retain an image, use `null` to remove, or supply the file field to replace. Existing URLs cannot be fabricated. New image fields may have null payload placeholders. The three required assets must exist after replacement/removal.

All sections and images are validated in memory. The frontend should preview selected files locally and submit them with Save; there is no separate upload on selection. Apply `1760000009000-CreateMediaSaveDrafts` before deploying. For a save with files, the validated data is first committed as a non-public MySQL draft, then the files are written. A second transaction checks for concurrent edits and publishes the settings, type identities, timestamp and Activity Log entry together, consuming the draft. The old images remain referenced until publication succeeds. Storage failure returns 503 without changing the published settings; a stale edit returns 409. No file is written if validation or draft commit fails. For saves without files, the existing single transaction is used.

Validation errors use `{error:{code:"VALIDATION_ERROR",fields:{"contactInfo.phone":["..."],"enquiryTypes.1.slug":["..."]}}}`; dotted numeric positions are zero-based. On a publication error, a new transaction locks and checks the published references before removing unreferenced new files; if the database cannot be reached, the files are retained to avoid breaking a possibly committed reference. Failed cleanup or process interruption can leave orphan files; operators should reconcile storage against committed references before removing them. Unconsumed drafts are removed on a later upload after 24 hours. This path supports images only, not video.

Shape example (all English and Arabic fields must be completed before saving):

```json
{
  "branding":{"headerLogo":null,"footerLogo":null,"favicon":null,"defaultShareImage":null},
  "contactInfo":{"headOffice":{"en":"Office","ar":"المكتب"},"businessHours":{"en":"Hours","ar":"الأوقات"},"phone":"","publicEmail":"","mapLink":""},
  "socialLinks":{"linkedin":"","x":"","instagram":"","youtube":"","facebook":""},
  "footer":{"tagline":{"en":"Tagline","ar":"نبذة"},"enquiriesText":{"en":"","ar":""},"copyright":{"en":"© {year}","ar":"© {year}"}},
  "enquiryTypes":[{"name":{"en":"Technical Support","ar":"الدعم الفني"},"slug":"technical-support","description":{"en":"Description","ar":"وصف"}}],
  "notifications":{"emails":["enquiries@waptco.com.sa"]}
}
```

The example uses null branding placeholders and **must be accompanied by the three required files**. It is illustrative, not approved Arabic copy or approved branding.

An existing enquiry type must retain its returned `id`; a new type omits `id`, and the server assigns a UUID. Omit `slug` for a new type to generate it from the English name; omit it on an existing type to retain the old slug. A supplied slug must be lowercase letters, digits and hyphens, unique in the current ordered list. A removed ID cannot be reused. Send array order as the desired order. The CMS may prefill a new slug while typing, but must not regenerate a manually edited or existing slug merely because the name changes. Types are independent of Solutions. A site can resolve `/contact/?type=technical-support` against the current public array by slug and submit its ID or slug.

## Media constraints

Header and footer logos accept PNG with actual alpha transparency or a strictly checked SVG; favicon is PNG exactly 512×512, share image is PNG/JPEG/WebP exactly 1200×630. Every file is capped at 5 MiB and checked against decoded content and claimed MIME/extension. The SVG validator rejects scripts, active elements, styles, external references, DTD/entities and other elements/attributes outside a restricted vector subset; some otherwise valid SVGs may need simplification. Existing media responses carry the existing sandboxed CSP. White footer-logo appearance and whether transparency is actually a background rather than an unrelated pixel cannot be established reliably from bytes; these require editorial review. Requests exceeding the multipart parser's safety ceiling may receive a parser error before field aggregation.

## Public settings and Contact

`GET /api/v1/public/settings` is public and returns only branding, contactInfo, socialLinks, footer and ordered current enquiryTypes. It excludes notifications, audit and administrative metadata. Empty optional contact/social values tell the website to hide those elements. Public footer copyright replaces each `{year}` with the current year in Saudi Arabia; a literal year remains unchanged. A page without an SEO share image should use `branding.defaultShareImage`.

After a valid first save, `POST /api/v1/public/enquiries` validates the submitted type ID or current slug against Settings and stores the stable ID and English/Arabic names as snapshots. Old rows retain their existing type text and have null type ID. Renames and deletions do not change old rows; reuse of a slug creates a distinct ID. `GET /api/v1/admin/enquiries/type-options` returns current, historical removed and legacy type options; filter new records using the returned UUID, and legacy records using the returned `legacy:` ID. Only historical IDs with enquiries appear as removed. See [enquiries.md](enquiries.md).

## SMTP configuration

Configure `SMTP_URL` (smtp or smtps, with private credentials if needed), `SMTP_FROM`, and `CMS_ENQUIRY_URL_TEMPLATE` containing `{reference}` and an HTTPS details URL, for example `https://cms.example.test/dashboard/enquiries/{reference}`. SMTP enforces TLS (STARTTLS for smtp). The email has a generic English subject and text and the details URL only, with no sender or enquiry content. The CMS login must preserve the destination for redirect after login. Missing configuration or SMTP failure does not roll back a saved enquiry and emits a generic warning; there is no outbox/retry in this stage. Tests use a fake transporter and do not send email.

MySQL integration remains to be tested when an independent database is available, including migrations, concurrent type changes, rollback with Activity Log, media lifecycle and the actual public Contact route. Unit/HTTP tests with substitutes are not proof of MySQL behavior.
