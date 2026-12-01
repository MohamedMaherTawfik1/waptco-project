# Dashboard API

`GET /api/v1/admin/dashboard` requires an active admin session. The route carries `dashboard:read` for compatibility; the single Admin role has full access. The GET does not need CSRF and never opens or changes an enquiry. No tables or migrations are added. Swagger describes the response at `/docs` when enabled.

The response envelope is:

```json
{
  "data": {
    "cards": {
      "newEnquiries": 2,
      "enquiriesLast30Days": 12,
      "enquiriesSince": "2026-10-17",
      "publishedResources": 4,
      "resourcesWithoutEnglishFile": 1,
      "publishedPartners": 3,
      "technologyCategories": 5
    },
    "arabic": {
      "settings": { "status": "available", "missing": 0 },
      "resources": { "status": "available", "missing": 2 },
      "partnersTechnologies": { "status": "available", "missing": 0 },
      "chemicalCatalogue": { "status": "available", "missing": 1 },
      "pagesHome": { "status": "unavailable", "missing": null },
      "solutions": { "status": "available", "missing": 4 },
      "industriesApplications": { "status": "available", "missing": 6 },
      "seo": { "status": "available", "missing": 8 }
    },
    "latestEnquiries": [],
    "recentActivity": []
  }
}
```

The four main counts are `newEnquiries`, `enquiriesLast30Days`, `publishedResources`, and `publishedPartners`. The resource and partner fields alongside them provide the existing supporting counts. `newEnquiries` comes from the same `EnquiriesService.countNew()` as `/api/v1/admin/enquiries/new-count`; deleted enquiries are excluded. The 30-day period starts at Riyadh midnight 30 calendar days before today and ends at the request time: on 16 November 2026 the start is 17 October 2026. It can span portions of 31 calendar dates; see [Enquiries](enquiries.md). Counts come from separate reads, so concurrent changes can produce a transiently inconsistent snapshot.

`latestEnquiries` uses the existing enquiry response objects, ordered by receipt timestamp then reference ID descending, at most five; see [Enquiries](enquiries.md). `recentActivity` uses the existing Activity Log objects, ordered by timestamp then ID descending, at most five within the log's retention period. For the full log and its filters use `GET /api/v1/admin/activity-log`; see [Activity Log](activity-log.md).

Arabic `missing` counts are the existing saved-data counts for each implemented module, including Solutions and Industries; zero means no missing text under that module's rules. Unimplemented modules explicitly return `unavailable` with `missing: null`, not a completion claim. A failure of an implemented service fails the request rather than pretending its data is unavailable or complete.

The standalone WAP-4 specification was not available in the workspace during implementation. The four primary counts and supporting fields above follow the request and existing service contracts; confirm any additional presentation requirements with the team. Unit and HTTP tests use substitutes. Applying migrations and verifying aggregate queries, ordering, session access, and read-only behavior against a separate MySQL database remain necessary.
