# SEO API

Apply migrations in order through `1760000012000-CreateSeoPages` (including the media draft migration). Startup and migration insert missing fixed records without overwriting edits. The fixed order and routes are:

| Key | Page | EN path | AR path |
| --- | --- | --- | --- |
| home | Home | `/en/home` | `/ar/home` |
| about | About | `/en/about/` | `/ar/about/` |
| solutions | Solutions | `/en/solutions/` | `/ar/solutions/` |
| industries | Industries & Applications | `/en/industries/` | `/ar/industries/` |
| partners | Partners & Technologies | `/en/partners/` | `/ar/partners/` |
| resources | Resources | `/en/resources/` | `/ar/resources/` |
| contact | Contact | `/en/contact/` | `/ar/contact/` |

The English About path is stated in the specification; other English paths are referenced by existing WAPTCO links. The Arabic routes are inferred from the specified language prefix and corresponding English paths and need confirmation with frontend routing. There are no create, delete, Trash, Shared Blocks, search, filter, pagination, export or noindex routes.

| Method | Route | Response |
| --- | --- | --- |
| GET | `/api/v1/admin/seo` | `{data:[...],meta:{missingArabic}}` in fixed order |
| GET | `/api/v1/admin/seo/:key` | `{data:page}` |
| PUT | `/api/v1/admin/seo/:key` | `{data:savedPage}` |
| GET | `/api/v1/public/seo/:key/:lang` | `{data:{key,path,title,description,image}}`, `lang` is `en` or `ar` |
| GET | `/sitemap.xml` | XML sitemap |
| GET | `/robots.txt` | Plain text robots file |

Admin routes require a live session, and PUT needs `X-CSRF-Token`. Permission names are `seo:read` and `seo:write`; the existing single Admin role has access. Admin data includes `metaTitle` and `metaDescription` as `{en,ar}`, `fullTitle` and `fullTitleLength` in both languages, `paths`, `image`, `imageName`, `imageSource` (`Own image` or `Default`), `effectiveImage`, `missingArabic`, and `validationFields`. SEO Arabic missing counts required title and description separately even if English is also empty. Titles are stored without the exact trailing ` | WAPTCO`; repeated trailing suffixes are removed before validation and the suffix is added once when returning a nonempty title. Limits are 51 Unicode code points for each base title and 160 for each description. The unseeded titles are returned empty, not as a standalone suffix. Errors use the standard `VALIDATION_ERROR` envelope with paths such as `metaTitle.ar`.

PUT accepts JSON or multipart form data with `payload` containing the JSON and optional `image` file. Send `metaTitle`, `metaDescription` and `image`: retain the current own URL, use null to remove it, or supply a file with null/current URL to replace it. An omitted image keeps the current one. Images are optional, shared by both languages and validated from bytes: JPG, PNG, WebP or safe SVG up to 5 MiB; 1200 × 630 is recommended, not enforced. Very large requests can hit the multipart safety ceiling first. The frontend previews locally and sends the file with Save. The server validates in memory, commits a non-public MySQL draft, writes the file, then publishes the SEO row and one Activity Log event in another transaction. Failed storage retains the previous published image. A publication failure triggers locked reference reconciliation; a database outage or process interruption may leave an orphan to be reconciled safely. Without an own image, each read resolves the current Settings default; if neither exists, `effectiveImage` and public `image` are null.

The frontend should use public `title` for `<title>` and `og:title`, `description` for meta description and `og:description`, and `image` for the relevant OG tags. Image values are stored media paths; when needed for OG, the frontend must resolve them against the public media origin serving `/uploads/`, which can differ from the website origin. Page body and Shared Blocks remain in Pages & Home.

Set `PUBLIC_SITE_URL` to the exact public site origin, e.g. `https://www.example.com`, with no path, query, fragment or credentials. There is no guessed default. Until configured with a valid HTTP(S) origin, sitemap and robots return 503. The sitemap uses the same seven fixed page definitions for both languages, generating 14 absolute URLs; robots points to that origin's `/sitemap.xml`. If frontend and backend use different domains, proxy the two root routes from the public website origin to this backend. Confirm all paths before publishing or indexing. No administrative sitemap or robots settings are exposed.

The specification provides page labels but no approved current meta titles, descriptions or page-specific images. These fields start empty and are marked incomplete. A default share image must be supplied in Settings if required. Tests use substitutes for MySQL; test migrations, locks, save/replace/remove, activity and fallback on an independent MySQL database.
