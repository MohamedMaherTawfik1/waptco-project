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

The example requires an `image` upload and is illustrative, not approved editorial content. Public consumers use `name` and `shortDescription` for hero cards and Home tabs; `sectionHeading` and `shortName` are independent section fields. Bullets are plain text. For an internal button link the frontend adds `/en` or `/ar` exactly once, preserving query and fragment, and opens all links in the same tab. For example `/industries/#potable` becomes `/en/industries/#potable` or `/ar/industries/#potable`; an already localized path must not get a second prefix. HTTPS links are used unchanged.

## Public Industries page

`GET /api/v1/public/pages-home/industries` is anonymous and read-only, with no session or CSRF requirement. Six ordered sections are returned in one `data` envelope. Localized fields are `{en, ar}`; images are public relative `/uploads/settings/...` URLs or null, resolved against the backend origin. Saved button links retain their query and fragment. The following illustrative response shows all fields and fixed lists; incomplete seed data can have null images and empty Arabic text.

```json
{"data":{"key":"industries","name":"Industries & Applications","path":"/en/industries/","sections":[
{"key":"hero","name":"Hero","content":{"eyebrow":{"en":"Industries","ar":"القطاعات"},"heading":{"en":"Applications","ar":"التطبيقات"},"link":{"label":{"en":"Explore","ar":"استكشف"},"link":"/industries/#applications"}},"external":[{"key":"industrial","number":"01","anchor":"#industrial","name":{"en":"Industrial","ar":"صناعي"},"image":null},{"key":"potable","number":"02","anchor":"#potable","name":{"en":"Potable","ar":"الشرب"},"image":null},{"key":"process","number":"03","anchor":"#process","name":{"en":"Process","ar":"العمليات"},"image":null}]},
{"key":"requirementsOverview","name":"Requirements Overview","content":{"heading":{"en":"Requirements","ar":"المتطلبات"},"items":[{"title":{"en":"One","ar":"الأول"},"description":{"en":"Details","ar":"التفاصيل"}},{"title":{"en":"Two","ar":"الثاني"},"description":{"en":"Details","ar":"التفاصيل"}},{"title":{"en":"Three","ar":"الثالث"},"description":{"en":"Details","ar":"التفاصيل"}},{"title":{"en":"Four","ar":"الرابع"},"description":{"en":"Details","ar":"التفاصيل"}}]},"external":null},
{"key":"industrySections","name":"Industries (01–03)","content":{},"external":[
{"key":"industrial","number":"01","anchor":"#industrial","name":{"en":"Industrial","ar":"صناعي"},"sectionHeading":{"en":"Industrial water","ar":"المياه الصناعية"},"shortName":{"en":"Industrial","ar":"صناعي"},"shortDescription":{"en":"Description","ar":"الوصف"},"fullDescription":{"en":"Details","ar":"التفاصيل"},"image":null,"bullets":[{"en":"Boiler feed","ar":"تغذية الغلايات"}],"tagIcon":"Target","tag":{"en":"Systems","ar":"الأنظمة"},"tagSubtitle":{"en":"","ar":""},"highlights":[{"icon":"Target","value":{"en":"40%","ar":"٤٠٪"},"label":{"en":"Savings","ar":"التوفير"}}],"linkLabel":{"en":"Explore","ar":"استكشف"},"buttonLink":"/industries/#industrial"},
{"key":"potable","number":"02","anchor":"#potable","name":{"en":"Potable","ar":"الشرب"},"sectionHeading":{"en":"Potable water","ar":"مياه الشرب"},"shortName":{"en":"Potable","ar":"الشرب"},"shortDescription":{"en":"Description","ar":"الوصف"},"fullDescription":{"en":"Details","ar":"التفاصيل"},"image":null,"bullets":[{"en":"Supply","ar":"الإمداد"}],"tagIcon":"No icon","tag":{"en":"","ar":""},"tagSubtitle":{"en":"","ar":""},"highlights":[],"linkLabel":{"en":"Explore","ar":"استكشف"},"buttonLink":"/industries/#potable"},
{"key":"process","number":"03","anchor":"#process","name":{"en":"Process","ar":"العمليات"},"sectionHeading":{"en":"Process water","ar":"مياه العمليات"},"shortName":{"en":"Process","ar":"العمليات"},"shortDescription":{"en":"Description","ar":"الوصف"},"fullDescription":{"en":"Details","ar":"التفاصيل"},"image":null,"bullets":[{"en":"Reuse","ar":"إعادة الاستخدام"}],"tagIcon":"Loop","tag":{"en":"Closed loop","ar":"دائرة مغلقة"},"tagSubtitle":{"en":"","ar":""},"highlights":[],"linkLabel":{"en":"Explore","ar":"استكشف"},"buttonLink":"/industries/#process"}]},
{"key":"discovery","name":"Discovery","content":{"label":{"en":"Discovery","ar":"اكتشف"},"heading":{"en":"Questions","ar":"الأسئلة"},"intro":{"en":"Explore","ar":"استكشف"},"cards":[{"number":"01","title":{"en":"One","ar":"الأول"},"question":{"en":"How?","ar":"كيف؟"}},{"number":"02","title":{"en":"Two","ar":"الثاني"},"question":{"en":"How?","ar":"كيف؟"}},{"number":"03","title":{"en":"Three","ar":"الثالث"},"question":{"en":"How?","ar":"كيف؟"}},{"number":"04","title":{"en":"Four","ar":"الرابع"},"question":{"en":"How?","ar":"كيف؟"}}]},"external":null},
{"key":"capabilities","name":"Explore Capabilities","content":{"label":{"en":"Capabilities","ar":"القدرات"},"heading":{"en":"Explore","ar":"استكشف"},"subtext":{"en":"Learn more","ar":"اعرف المزيد"},"cards":[{"number":"01","title":{"en":"One","ar":"الأول"},"badge":{"en":"A","ar":"أ"},"description":{"en":"Details","ar":"التفاصيل"}},{"number":"02","title":{"en":"Two","ar":"الثاني"},"badge":{"en":"B","ar":"ب"},"description":{"en":"Details","ar":"التفاصيل"}},{"number":"03","title":{"en":"Three","ar":"الثالث"},"badge":{"en":"C","ar":"ج"},"description":{"en":"Details","ar":"التفاصيل"}}]},"external":null},
{"key":"callToAction","name":"Call to action","content":{"heading":{"en":"Discuss your application","ar":"ناقش تطبيقك"},"text":{"en":"Contact us","ar":"تواصل معنا"},"button":{"label":{"en":"Contact","ar":"تواصل"},"link":"/contact/"},"backgroundImage":null},"external":{"block":"discussApplication","content":{"heading":{"en":"Discuss your application","ar":"ناقش تطبيقك"},"text":{"en":"Contact us","ar":"تواصل معنا"},"button":{"label":{"en":"Contact","ar":"تواصل"},"link":"/contact/"},"backgroundImage":null}}}
]}}
```

The six sections come from Pages & Home → Industries; the Hero's three cards and `industrySections.external` use the same three fixed Industries records in `industrial`, `potable`, `process` order. The numeric strings and `#` anchors identify matching records. Requirements, Discovery and Capabilities have 4, 4 and 3 fixed ordered items, respectively. Images and industry names are required for a complete CMS save; dimensions 1400×900 are recommendations. Invalid or missing stored media yields null. Bullets are plain bilingual text. Tag values may be empty and `highlights` may be `[]`; the frontend can hide them. Icons use `No icon`, `Target`, `Loop`, `Check`, `Clock`, `Shield`, `Drop`, `Gauge`, `Leaf`; unknown stored icons map to `No icon`.

`callToAction` reads the single Shared Blocks → Discuss Your Application record, not Home/About's Contact CTA. `external.block` is `discussApplication` and `external.content` is the same allowlisted content. It is also used by Partners and Resources. The shared block's heading, text, button and background image are required by CMS validation; the default link is `/contact/`, and saved links take precedence. Breadcrumb, Discovery Explore button (`/contact/`) and Capabilities links (`/solutions/`) are static frontend content. Render English LTR and Arabic RTL, preserve saved links and open them in the same tab except Resources PDF Preview.

Pages and shared blocks are batched in one query, and the three industry rows are fetched once. Missing rows or invalid fixed list counts result in 503. Redis caching uses `PUBLIC_CACHE_TTL_SECONDS` (default 300); successful Industries and Pages & Home writes invalidate Home and Industries caches, including shared-block edits. The existing Redis public rate limit defaults to 120/minute/IP and falls back to the in-memory limit if Redis is unavailable; see README for hosting and the outage invalidation limitation. Swagger describes the route. MySQL and Redis integration have not been verified with real services.

Initial descriptions, source images and most Arabic copy are not supplied by the specification or an approved project source. They remain empty and are exposed as missing to admins; public records may be incomplete until the team supplies them. English names, bullets, tags, highlights and home links, and the three short-name translations are seeded from the supplied specification. Tests use substitutes for MySQL; run migrations and verify locks, transactions, session access and image replacement on a separate MySQL database.
