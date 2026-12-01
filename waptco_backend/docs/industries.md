# Industries & Applications API

Apply migrations in order through `1760000011000-CreateIndustries`, including `1760000009000-CreateMediaSaveDrafts`. Migration and startup initialization insert only missing rows and never overwrite existing edits. Fixed keys, order and anchors are `industrial` (01), `potable` (02), and `process` (03). There are no creation, deletion, Trash, reordering, search, filtering, pagination or export routes.

| Method | Path | Contract |
| --- | --- | --- |
| GET | `/api/v1/admin/industries` | `{data:[...],meta:{missingArabic}}` |
| GET | `/api/v1/admin/industries/:key` | `{data:industry}` |
| PUT | `/api/v1/admin/industries/:key` | `{data:savedIndustry}` |
| GET | `/api/v1/public/industries` | `{data:[...],meta:{missingArabic}}` in fixed order |

Admin routes require an active session; mutations need `X-CSRF-Token`. They carry `industries:read` and `industries:write` permission names under the single Admin role. Each record has immutable `key`, `anchor`, `number` and `viewOnWebsite`: `/en/industries/#industrial`, `/en/industries/#potable`, or `/en/industries/#process`.

The editable body has `name`, `sectionHeading`, `shortName`, `shortDescription`, `fullDescription`, `tag`, `tagSubtitle`, and `linkLabel` as `{en,ar}`; `bullets` is an ordered array of `{en,ar}`; `tagIcon` is an icon code; and `highlights` is an ordered array of `{icon,value:{en,ar},label:{en,ar}}`. `buttonLink` is a string. `image` is the current URL or null and `imageName` is the original filename when known. The response includes `bulletsCount`, `highlightsCount`, `missingArabic`, `imageMissing` and `validationFields` to show incomplete initial data. `missingArabic` counts each English-present Arabic-missing text, including bullet, highlight and home-link label fields. Dashboard uses the total.

Name, section heading, short name, both descriptions, bullets, home link label and button link are required. The short name is at most 20 characters per language. Bullets require at least one bilingual item; highlights allow zero to two, each with bilingual value and label. Optional English text requires Arabic. Icon codes are `No icon`, `Target`, `Loop`, `Check`, `Clock`, `Shield`, `Drop`, `Gauge`, and `Leaf`. These are prototype values pending design approval; omitted or null icons mean `No icon`. Errors use the common `VALIDATION_ERROR` envelope and dotted paths such as `industryDetails.bullets.0.ar`, `tagAndHighlights.highlights.0.value.en`, and `homeTab.buttonLink`.

PUT accepts a full JSON body when retaining the image, or `multipart/form-data` with JSON in `payload` and one `image` file. Preview locally in the frontend and send the file with Save. Retain the current image URL, or use null when sending a replacement; removing without replacement is rejected. JPG, PNG, WebP and safe SVG are accepted up to 5 MiB, with 1400 × 900 recommended rather than enforced. Very large requests may hit the multipart safety limit before field validation. Image bytes are checked in memory. A non-public MySQL draft commits before writing the file; a second transaction publishes data and one Activity Log event. The old image stays referenced on storage failure. If the final transaction fails, a locked reference check reconciles the new file; database failure can leave an orphan for safe operator reconciliation. Concurrent stale writes return 409.

Example editable body:

```json
{
  "name":{"en":"Industrial Water Treatment","ar":"معالجة المياه الصناعية"},
  "sectionHeading":{"en":"Industrial Water Treatment","ar":"معالجة المياه الصناعية"},
  "shortName":{"en":"Industrial","ar":"صناعي"},
  "shortDescription":{"en":"Example","ar":"مثال"},
  "fullDescription":{"en":"Example","ar":"مثال"},
  "image":null,
  "bullets":[{"en":"Example","ar":"مثال"}],
  "tagIcon":"No icon","tag":{"en":"","ar":""},"tagSubtitle":{"en":"","ar":""},
  "highlights":[],"linkLabel":{"en":"Explore","ar":"استكشف"},
  "buttonLink":"/industries/#industrial"
}
```

The example requires an `image` upload and is illustrative, not approved editorial content. Public consumers use `name` and `shortDescription` for hero cards and Home tabs; `sectionHeading` and `shortName` are independent section fields. Bullets are plain text. For an internal button link the frontend adds `/en` or `/ar` exactly once, preserving query and fragment, and opens all links in the same tab. For example `/industries/#potable` becomes `/en/industries/#potable` or `/ar/industries/#potable`; an already localized path must not get a second prefix. HTTPS links are used unchanged. Hero, Requirements Overview, Discovery and Explore Capabilities remain owned by future Pages & Home.

Initial descriptions, source images and most Arabic copy are not supplied by the specification or an approved project source. They remain empty and are exposed as missing to admins; public records may be incomplete until the team supplies them. English names, bullets, tags, highlights and home links, and the three short-name translations are seeded from the supplied specification. Tests use substitutes for MySQL; run migrations and verify locks, transactions, session access and image replacement on a separate MySQL database.
