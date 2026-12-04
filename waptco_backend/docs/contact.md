# Contact public APIs

## Contact page

`GET /api/v1/public/pages-home/contact` is anonymous and returns one `{data}` envelope. The response always includes both EN and AR; it does not vary by `Accept-Language`. Empty Arabic values fall back to the English value in this response only. The `intro`, `enquiryForm`, and `sideNotes` sections are ordered. Page fields come from Pages & Home → Contact; enquiry types and contact info come from Settings. The Settings query selects only `contactInfo` and `enquiryTypes`, not notification recipients or enquiry records.

```json
{"data":{"key":"contact","name":"Contact","path":"/en/contact/","sections":[
{"key":"intro","name":"Intro","content":{"heading":{"en":"Contact","ar":"تواصل"},"intro":{"en":"Get in touch","ar":"تواصل معنا"},"stepLabels":[{"en":"Type","ar":"النوع"},{"en":"Details","ar":"التفاصيل"},{"en":"Review","ar":"المراجعة"}]},"external":null},
{"key":"enquiryForm","name":"Enquiry form","content":{"step1Question":{"en":"How can we help?","ar":"كيف نساعدك؟"},"fields":[{"key":"fullName","label":{"en":"Name","ar":"الاسم"},"hint":{"en":"","ar":""}},{"key":"organisation","label":{"en":"Organisation","ar":"الجهة"},"hint":{"en":"","ar":""}},{"key":"businessEmail","label":{"en":"Email","ar":"البريد"},"hint":{"en":"","ar":""}},{"key":"telephone","label":{"en":"Telephone","ar":"الهاتف"},"hint":{"en":"","ar":""}},{"key":"countryCity","label":{"en":"Location","ar":"الموقع"},"hint":{"en":"","ar":""}},{"key":"message","label":{"en":"Message","ar":"الرسالة"},"hint":{"en":"","ar":""}},{"key":"technicalDetails","label":{"en":"Technical details","ar":"التفاصيل الفنية"},"hint":{"en":"","ar":""}}],"sendButtonLabel":{"en":"Send","ar":"إرسال"},"successMessage":{"en":"Thank you","ar":"شكراً"}},"external":[{"id":"00000000-0000-4000-8000-000000000001","slug":"technical-support","name":{"en":"Technical support","ar":"الدعم الفني"},"description":{"en":"Help","ar":"مساعدة"}},{"id":"00000000-0000-4000-8000-000000000002","slug":"general-enquiry","name":{"en":"General enquiry","ar":"استفسار عام"},"description":{"en":"","ar":""}}],"defaultTypeSlug":"general-enquiry"},
{"key":"sideNotes","name":"Side notes","content":{"whatHappensNextTitle":{"en":"What happens next","ar":"ماذا بعد"},"whatHappensNextText":{"en":"We will respond","ar":"سنرد"},"urgentSupportTitle":{"en":"Urgent support","ar":"الدعم العاجل"},"urgentSupportText":{"en":"Contact us","ar":"تواصل معنا"}},"external":{"headOffice":{"en":"Jubail","ar":"الجبيل"},"businessHours":{"en":"Sun–Thu","ar":"الأحد–الخميس"},"phone":"","publicEmail":"","mapLink":""}}
]}}
```

There are exactly three ordered step labels and seven ordered field definitions; invalid stored counts return 503. `external` on the form contains the configured active Settings list in its stored order. Each type has an ID for compatibility, but radio values must use `slug`. `defaultTypeSlug` is `general-enquiry` when present, otherwise the first configured slug, or null if no types exist. Slugs are not a hardcoded allowlist. Empty optional contact strings can be hidden. Breadcrumb, eyebrow and the not-yet-approved privacy notice are static frontend content.

## Enquiry submission

`POST /api/v1/public/enquiries` is anonymous and CSRF-exempt. The existing contract uses `type` for the Settings type slug (or existing type ID for compatibility), `email` for business email, and required `language` (`EN` or `AR`). `businessEmail` is the GET field identifier, not the POST property.

```json
{"type":"technical-support","fullName":"Ahmed Mohamed","organisation":"Example Company","email":"ahmed@example.com","telephone":"+966500000000","countryCity":"Riyadh","message":"We need support.","technicalDetails":"Additional details.","language":"EN"}
```

HTTP 201: `{"data":{"reference":"E1000","message":"Thank you"}}`. For `language: "AR"`, `message` contains the configured Arabic success message, falling back to English when blank. A request is validated before the success text is read and before persistence. Settings must have been saved and the selected type must still exist. Type names are snapshotted in the enquiry, status is `New`, `receivedAt` is UTC, and the CMS uses Asia/Riyadh for display. The existing New count endpoint supplies the sidebar badge.

`type`, `fullName`, `organisation`, `email`, `message`, and `language` are required. Text is trimmed; whitespace-only required values fail. Limits are respectively 120, 160, 200, 255, 20000, and 2 characters; telephone is optional free text up to 40, countryCity up to 200, technicalDetails up to 20000. Email must be valid. Unknown body properties are rejected, and clients cannot assign IDs, status or dates. HTML tags are rejected by the global body sanitizer. Errors use localized fields, for example HTTP 400:

```json
{"error":{"code":"VALIDATION_ERROR","fields":{"_form":["Please complete the highlighted fields."],"email":["Enter a valid email address, for example name@company.com."]}}}
```

`Accept-Language: ar` or `X-Locale: ar` localizes errors, e.g. `{"error":{"code":"VALIDATION_ERROR","fields":{"_form":["يرجى إكمال الحقول المحددة."],"fullName":["هذا الحقل مطلوب."]}}}`. Unknown/deleted type values return a field error. Sanitizer errors use the same envelope.

Settings recipients and the historical type are read in the persistence transaction. After commit, the existing SMTP notifier sends a generic English notice and a configured CMS enquiry link; it includes no submitted personal details. Set `CMS_ENQUIRY_URL_TEMPLATE` to the deployed CMS origin followed by `/dashboard/enquiries/view/?id={reference}`; older templates using `/dashboard/enquiries/{reference}` need updating for static export. Mail failure is logged without the message or recipients and does not undo the saved enquiry. There is no queue or retry mechanism. An interrupted response after commit can still prompt a duplicate submission; no idempotency key or CAPTCHA is implemented. Keep edge anti-spam measures in place.

The GET uses the existing Redis cache and shared public rate limit (default TTL 300 seconds and 120 requests/minute/IP); Settings and Pages & Home writes invalidate it. Both languages share one cache key because both are present in every response. POST is never cached and has an in-memory per-route limit of 5 requests/minute/IP. Multi-instance deployments need an edge limit for POST. Redis outages fall back to database and the in-memory limiter; invalidation during an outage can leave stale content until TTL expiry after recovery. Default Express JSON body limit is 100 KB; enforce matching edge limits and use trusted proxies as documented in README.

Frontend responsibilities: preselect a matching `?type=slug` or use `defaultTypeSlug`, retain one selection when types exist, show the three steps and summary, count the five required inputs (type, name, organisation, email and message), bind field errors, prevent invalid or repeated submissions while pending, show the configured success message, and hide empty optional contact details. Do not display private Settings notification recipients.

GET uses one page query and one Settings query; POST uses these two reads before the existing transactional Settings/type lookup and insert. Real MySQL and Redis integration was not verified in the isolated test suite; SMTP needs deployment configuration. The supplied reference page could not be reached during review.
