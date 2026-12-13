# TaskFlow — MongoDB Database Design (v2)

## 1. Overview
MongoDB database: `taskflow`. Mongoose collections: `users`, `sessions`, `projects`, `tasks`. All private data is owned by a user via ObjectId reference. Instants (timestamps) are UTC `Date`s; due dates are **calendar dates stored as `YYYY-MM-DD` strings**.

## 2. `users`
| Field | Type | Constraints |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trim, 2–80 chars |
| `email` | String | Required, lowercased, trim, valid email, **unique index** |
| `passwordHash` | String | Required, bcrypt (cost 12), `select: false` |
| `timezone` | String | IANA name, default `UTC`, validated against `Intl` |
| `passwordChangedAt` | Date or null | Set on password change |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

Never return `passwordHash` in API responses.

## 3. `sessions`
| Field | Type | Constraints |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `user` | ObjectId ref User | Required |
| `tokenHash` | String | Required, SHA-256 hex of the cookie token, **unique** |
| `createdAt` | Date | Set at login |
| `lastSeenAt` | Date | Refreshed at most hourly |
| `expiresAt` | Date | Sliding (7 days idle), never beyond `absoluteExpiresAt` |
| `absoluteExpiresAt` | Date | `createdAt` + 30 days |
| `userAgent` | String | Optional, truncated to 200 chars |

Indexes: unique `{ tokenHash: 1 }`; `{ user: 1 }` (revoke-all); **TTL** `{ expiresAt: 1 }` with `expireAfterSeconds: 0`. Raw tokens are never stored.

## 4. `projects`
| Field | Type | Constraints |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `owner` | ObjectId ref User | Required, immutable |
| `name` | String | Required, trim, 1–80 chars |
| `description` | String | Optional, max 500, default empty |
| `createdAt`, `updatedAt` | Date | Timestamps |

Indexes: **unique `{ owner: 1, name: 1 }` with collation `{ locale: 'en', strength: 2 }`** (case-insensitive uniqueness without a hand-maintained `nameNormalized` field). `{ owner: 1, createdAt: -1 }` for listing. Queries on `name` must use the same collation. Per-user cap: 100 projects (enforced in service).

## 5. `tasks`
| Field | Type | Constraints |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `owner` | ObjectId ref User | Required, immutable |
| `project` | ObjectId ref Project or null | Optional; project owner must equal task owner |
| `title` | String | Required, trim, 1–120 chars |
| `description` | String | Optional, max 2000, default empty |
| `status` | String | Enum `todo`, `in_progress`, `done`; default `todo` |
| `priority` | String | Enum `low`, `medium`, `high`; default `medium` |
| `priorityRank` | Number | **Derived**: low 1, medium 2, high 3; used for sorting |
| `dueDate` | String or null | `YYYY-MM-DD` (regex + real-calendar check) or null |
| `hasDueDate` | Boolean | **Derived**: `dueDate !== null`; enables nulls-last sorting |
| `completedAt` | Date or null | Set when status becomes `done` (if not already); cleared on reopen |
| `createdAt`, `updatedAt` | Date | Timestamps |

`YYYY-MM-DD` strings sort chronologically as plain strings and carry no timezone ambiguity. Derived fields are written only by the service helper `applyDerivedFields` (used on create and every update) and are never accepted from clients. Per-user cap: 5,000 tasks.

**Indexes** (no standalone `owner` index; it is the prefix of these):
- `{ owner: 1, createdAt: -1, _id: -1 }` — default list order
- `{ owner: 1, status: 1, dueDate: 1 }` — status filter, overdue and dashboard
- `{ owner: 1, project: 1, createdAt: -1 }` — project filter and project task counts
- `{ owner: 1, priorityRank: -1, _id: -1 }` — priority sort
- `{ owner: 1, hasDueDate: -1, dueDate: 1, _id: 1 }` — due-date sort ascending, nulls last. Descending order with nulls last uses an owner-bounded in-memory sort, acceptable at per-user scale.

Every list sort ends with `_id` as a tiebreaker so offset pagination never duplicates or skips rows.

**Search (MVP):** escaped, case-insensitive regex on `title` and `description`, always combined with the `owner` filter (owner-bounded scan). Atlas Search is a later upgrade.

## 6. Relationships
```mermaid
erDiagram
  USER ||--o{ SESSION : has
  USER ||--o{ PROJECT : owns
  USER ||--o{ TASK : owns
  PROJECT o|--o{ TASK : groups
```
- A task belongs to zero or one project. MongoDB does not enforce foreign keys; cross-owner references are rejected in the service.
- Readers treat a task whose `project` no longer exists as having `project: null` (covers the delete race).

## 7. Integrity and lifecycle rules
- All writes filter by owner; `owner` cannot be reassigned.
- Assigning or changing `task.project` requires verifying project ownership.
- Deleting a project: in a **transaction** (Atlas supports them), set `project: null` on its tasks, then delete the project. A task created concurrently may still point at the deleted project; see the read rule above.
- Password change: update `passwordHash` and `passwordChangedAt`, then delete all sessions except the current one.
- **PATCH semantics:** omitted field = unchanged; `project: null` or `dueDate: null` clears it; `description: ""` clears the description; unknown fields are rejected.
- Deleting a task is permanent in MVP (UI confirmation). Account deletion is out of scope.
- Validation exists in both Zod request schemas and Mongoose constraints. Updates use `runValidators: true`.

## 8. Aggregations
- **Dashboard:** one `$match { owner }` then `$group` by `status` with a conditional sum for overdue: `status != 'done' AND dueDate != null AND dueDate < todayInUserTz`. `todayInUserTz` is computed in Node from the user's timezone, and `dueToday` is computed the same way.
- **Project list task counts:** `$lookup`-free approach: one `tasks` aggregation `$match { owner, project: { $in: pageProjectIds } }` → `$group` by `project`, merged in the service (avoids N+1).

## 9. Example task document
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "owner": "507f191e810c19729de860ea",
  "project": "507f1f77bcf86cd799439012",
  "title": "Prepare interview demo",
  "description": "Record TaskFlow walkthrough",
  "status": "in_progress",
  "priority": "high",
  "priorityRank": 3,
  "dueDate": "2027-01-10",
  "hasDueDate": true,
  "completedAt": null,
  "createdAt": "2027-01-01T10:00:00.000Z",
  "updatedAt": "2027-01-02T10:00:00.000Z"
}
```

## 10. Operational considerations
- Database URI only in server environment; separate dev, test and production databases.
- `autoIndex` disabled in production; run `npm run db:sync-indexes` on deploy.
- Set `maxPoolSize` explicitly (Atlas M0 caps connections).
- **Atlas M0 has no backups.** Document this, or use a paid tier / periodic `mongodump`.
- Monitor query performance and add indexes based on real usage.
