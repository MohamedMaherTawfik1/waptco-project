# Trash API

Admin routes use the session cookie, the existing CSRF guard on mutations, and the listed permissions. The prefix is `/api/v1/admin/trash`. The migration grants the bootstrap admin `trash:read`, `trash:restore`, and `trash:delete`; the first-admin bootstrap script grants them for new installations.

| Method | Path | Permission | Result |
| --- | --- | --- | --- |
| GET | `/` | trash:read | List with optional `q` and `module`; `meta` contains `displayed`, `total`, `modules` |
| POST | `/:type/:id/restore` | trash:restore | Restores and returns `{ name, adjustments: string[] }` |
| DELETE | `/:type/:id` | trash:delete | Permanently removes one item; the client should confirm first |

Types are `enquiry` (ID such as `E123`), `resource`, `resource-category`, `partner`, `technology-category`, `chemical-catalogue`, and `admin` (UUIDs). The module filter accepts the display name returned in `meta.modules`. Every list row has `type`, `id`, `name`, `module`, `deletedAt`, `expiresAt`, `deletedAtRiyadh`, and `expiresAtRiyadh`. ISO timestamps identify instants; formatted strings use Asia/Riyadh. An item expires exactly 30 × 24 hours after deletion. Expired items cannot be restored and are excluded from the list even before cleanup runs. Filters apply to display names, and module options ignore search filters.

Restore delegates to the original service and logs one `Restored “name”` event in its transaction. A reused order is replaced by the active maximum plus one; a full Featured or Hero allocation turns off that flag. Each change is reported in `adjustments`. Resource category slug reuse blocks restoration with both category names and the slug; a deleted parent category blocks file restoration with the parent's name. Existing generated unique indexes enforce active resource and partner orders and active resource category slugs. Restore clears the deletion timestamp while retaining publishing status, enquiry receipt date/status, and file references.

Manual permanent deletion locks the same module mutation row used by resource and partner writes, or the enquiry row itself. It checks the item is still deleted, inserts file-cleanup tasks and writes the audit entry in the same database transaction as the deletion. Resource categories with any dependent resource, including deleted resources, cannot be permanently removed until those resources are gone. No dependants are deleted early. Once the transaction commits, cleanup invokes the existing resource or partner storage service. Tasks persist in `trash_file_cleanup` until successful; cleanup claims each task with a database row lock, retries failures, and tolerates already-absent files.

An hourly task also runs at application startup, removes expired records without an admin audit event, rechecks deletion and expiry under the same locks, processes resources before categories, and retries deferred records and file tasks on later runs. Multiple application instances may run the task safely; row/module locks and the post-lock checks decide the winner. There is no bulk empty route. No permanent purge bypasses the parent foreign key.

Chemical Catalogue rows are connected through their original restore service and the catalogue state lock; neither restore nor permanent deletion changes its public Updated timestamp. See [Chemical Catalogue](chemical-catalogue.md). Deleted admins appear as `Full name (email)` and retain their password hash and status for restoration. If another active account uses the email, restoration is blocked with the specified message. Deletion revokes sessions and restoration never revives them; permanent deletion uses the same admin mutation lock. See [Admins](admins.md).

Apply migration `1760000006000-CreateTrashCleanup` before starting the upgraded application. The migration widens activity item names for enquiry display names; its down operation retains the widened column to avoid truncating audit history.
