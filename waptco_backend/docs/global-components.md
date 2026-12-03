# Public global components API

The public website can fetch the header and footer without an admin session or CSRF token. Both endpoints are read-only and return JSON in the standard `{ "data": ... }` envelope. They read current saved Settings and the three fixed Solutions directly; no CMS or public website code changes are required. Responses are not server-cached by these endpoints.

## GET /api/v1/public/global/header

```json
{
  "data": {
    "branding": { "logo": "/uploads/settings/header.svg" },
    "solutions": [
      { "key": "technologies", "anchor": "#technologies", "name": { "en": "Water Treatment Technologies", "ar": "تقنيات معالجة المياه" }, "menuLabel": { "en": "Core Systems", "ar": "الأنظمة الأساسية" } },
      { "key": "chemicals", "anchor": "#chemicals", "name": { "en": "Treatment Chemical Supply", "ar": "مواد المعالجة الكيميائية" }, "menuLabel": { "en": "Chemical Programme", "ar": "البرنامج الكيميائي" } },
      { "key": "support", "anchor": "#support", "name": { "en": "Technical Support", "ar": "الدعم الفني" }, "menuLabel": { "en": "Lifecycle Services", "ar": "خدمات دورة الحياة" } }
    ]
  }
}
```

## GET /api/v1/public/global/footer

```json
{
  "data": {
    "branding": { "logo": "/uploads/settings/footer.svg" },
    "content": {
      "tagline": { "en": "Water treatment solutions", "ar": "حلول معالجة المياه" },
      "enquiriesText": { "en": "Submit an enquiry", "ar": "أرسل استفساراً" },
      "copyright": { "en": "© 2026 WAPTCO", "ar": "© 2026 وابتيكو" }
    },
    "socialLinks": { "linkedin": "https://www.linkedin.com/company/waptco", "x": "", "instagram": "", "youtube": "", "facebook": "" },
    "solutions": [
      { "key": "technologies", "anchor": "#technologies", "name": { "en": "Water Treatment Technologies", "ar": "تقنيات معالجة المياه" } },
      { "key": "chemicals", "anchor": "#chemicals", "name": { "en": "Treatment Chemical Supply", "ar": "مواد المعالجة الكيميائية" } },
      { "key": "support", "anchor": "#support", "name": { "en": "Technical Support", "ar": "الدعم الفني" } }
    ]
  }
}
```

Examples are illustrative, not approved translations or asset paths. All displayed keys are present. `branding.logo` is a string path or `null` when no valid saved logo exists. Resolve `/uploads/settings/...` relative to the API origin. The CMS requires header/footer logos on a valid Settings save; initial content can lack them. Each localized object has `en` and `ar` string properties; initial or optional translations can be empty strings. No language parameter is required; choose `en` by default or `ar` for the Arabic RTL site. IDs and anchors are identical in both languages.

Footer social fields are strings: a valid absolute HTTPS URL without credentials, or `""` when absent or invalid. Hide icons for empty values. Footer text comes from saved Settings. The public Settings service replaces all `{year}` placeholders in each copyright language with the current `Asia/Riyadh` year; stored content retains its placeholders. `enquiriesText` may be empty. `solutions` always has the fixed order technologies, chemicals, support; names and menu labels come from Solutions, with no translated fallback.

The APIs expose no notification email configuration, admin metadata or internal file-system paths. If Settings or a fixed Solution record is unavailable, the backend returns an error response, typically HTTP 503 with `{ "error": { "code": "INTERNAL_ERROR" } }`; unexpected failures use HTTP 500 with the same code. HTTP 429 may return `{ "error": { "code": "RATE_LIMITED" } }`. Consult Swagger for response schemas when enabled.

## Public frontend navigation contract

- Logo goes to Home; main navigation goes to its corresponding pages.
- Header dropdown and footer solution links go to the matching anchor on the Solutions page.
- Request an Enquiry goes to Contact. The language switch keeps the current page in the other language (`/ar/` for Arabic).
- Inspire Studio links to `https://inspire.com.sa`. Links open in the same tab; Resources PDF Preview is the only exception.
- Company, Industries & Applications, Partners & Technologies, Technical Resources, Privacy Notice, Terms of Use and Inspire Studio presentation are frontend-owned static navigation or content. Empty social links hide their icons.
