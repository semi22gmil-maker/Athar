# ATHAR ERD description

`User` is the account root. A user may own many `Report` records, author `StatusHistory` entries, add `Sighting` records, send `Message` records, receive `Notification` records, and create `ActivityLog` entries.

`Report` stores one missing-person or found-person case. It has many `ReportPhoto`, `StatusHistory`, `Sighting`, and `Message` records. A report may be the missing side or found side of many `Match` records. `reporterId` references the owner and is restrictive on delete so a user's reports cannot be cascade-deleted.

`Match` stores a unique `(missingReportId, foundReportId)` pair, a numeric score, a JSON explanation for each matching rule, and its authority review decision. `reviewedById` is nullable until a review occurs.

`ReportYearCounter` allocates unique sequential reference numbers per calendar year. `LoginAttempt` keeps short-lived, hashed IP counters for the login throttle. Neither table contains report contact details.

All main relations are indexed for report status/date searches, reporter ownership, sighting and message timelines, notification unread state, match review state, and recent activity.
