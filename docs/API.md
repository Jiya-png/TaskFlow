# TaskFlow — REST API Specification (v2)

## 1. Conventions
Base path: `/api/v1`, served **same-origin** through the Vercel proxy. JSON request/response bodies. Private endpoints require the session cookie (`__Host-taskflow_sid` in production, `taskflow_sid` in local dev). All IDs are MongoDB ObjectId strings; timestamps are ISO 8601 UTC; **due dates are `YYYY-MM-DD`**.

**Required on every non-GET request** (except health): `Content-Type: application/json`, `X-Requested-With: taskflow`, and an `Origin` header present in `ALLOWED_ORIGINS`. Otherwise `403 CSRF_REJECTED`.

Success (single): `{ "success": true, "data": { ... } }`
List: `{ "success": true, "data": [ ... ], "pagination": { "page": 1, "limit": 20, "total": 35, "pages": 2 } }`
Error: `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Invalid request", "details": [] } }` (details only for safe validation errors).

**Status codes:** `200` read/update, `201` create, `204` delete/logout/password change (empty body), `400` malformed or invalid input (`VALIDATION_ERROR`), `401` unauthenticated, `403` CSRF/origin rejection, `404` missing or not-owned resource, `409` duplicate or limit reached, `429` rate limit, `500` unexpected. JSON bodies above 10 KB return `413 VALIDATION_ERROR`.

**Error codes:** `VALIDATION_ERROR`, `UNAUTHENTICATED`, `INVALID_CREDENTIALS`, `CSRF_REJECTED`, `NOT_FOUND`, `DUPLICATE_EMAIL`, `DUPLICATE_PROJECT`, `LIMIT_REACHED`, `RATE_LIMITED`, `INTERNAL_ERROR`.

**Lists:** `page` ≥ 1 (default 1), `limit` 1–100 (default 20; larger values are rejected). Sorting uses `sortBy` and `order=asc|desc` everywhere. A page past the end returns `data: []` with correct pagination.

**Public user object:** `{ id, name, email, timezone, createdAt }`.

## 2. Endpoint catalog
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | No | Liveness (process up) |
| GET | `/health/ready` | No | Readiness (DB connected) |
| POST | `/auth/register` | No | Create user and session |
| POST | `/auth/login` | No | Start session |
| POST | `/auth/logout` | Yes | Revoke current session |
| POST | `/auth/logout-all` | Yes | Revoke all of the user's sessions |
| GET | `/auth/me` | Yes | Current user |
| PATCH | `/users/me` | Yes | Update display name and/or timezone |
| PATCH | `/users/me/password` | Yes | Change password |
| GET | `/projects` | Yes | Paginated own projects with task counts |
| GET | `/projects?view=options` | Yes | All own projects as `{ id, name }` (no pagination) |
| POST | `/projects` | Yes | Create project |
| GET | `/projects/:id` | Yes | Get own project |
| PATCH | `/projects/:id` | Yes | Edit own project |
| DELETE | `/projects/:id` | Yes | Unassign tasks and delete project |
| GET | `/tasks` | Yes | Paginated/filterable own tasks |
| POST | `/tasks` | Yes | Create task |
| GET | `/tasks/:id` | Yes | Get own task |
| PATCH | `/tasks/:id` | Yes | Edit own task |
| DELETE | `/tasks/:id` | Yes | Delete own task |
| GET | `/dashboard/summary` | Yes | Counts by status, overdue, due today |

## 3. Health
- `GET /health` → `200 { "success": true, "data": { "status": "ok" } }`. No DB check; used by Render's health check.
- `GET /health/ready` → `200` when MongoDB is connected, otherwise `503` with error code `DB_UNAVAILABLE`. The success data is `{"status":"ready"}`.

## 4. Authentication
### POST `/auth/register`
Request: `{ "name": "Alex", "email": "alex@example.com", "password": "StrongPass123!", "timezone": "Asia/Kolkata" }` (`timezone` optional, default `UTC`).
Validation: name 2–80; valid email; password 8–72 **bytes**; timezone a valid IANA name. Returns `201`, public user, and `Set-Cookie`. Duplicate email: `409 DUPLICATE_EMAIL`.

### POST `/auth/login`
Request: `{ "email": "...", "password": "..." }` (strings only). Returns `200`, public user, new session cookie. Wrong credentials or unknown email: `401 INVALID_CREDENTIALS` with a generic message. Rate-limited per IP and per IP+email.

### POST `/auth/logout`
Returns `204`, deletes the session server-side and expires the cookie.

### POST `/auth/logout-all`
Returns `204`, deletes every session of the user and expires the cookie.

### GET `/auth/me`
Returns `200` public user. Missing, expired or revoked session: `401 UNAUTHENTICATED`.

## 5. Users
### PATCH `/users/me`
Request: any subset of `{ "name": "Alex Morgan", "timezone": "America/New_York" }` (at least one). Returns the updated public user. Email changes are not supported in MVP.

### PATCH `/users/me/password`
Request: `{ "currentPassword": "...", "newPassword": "..." }`. New password 8–72 bytes and different from the current one. Wrong current password: `401 INVALID_CREDENTIALS`. Returns `204`; all *other* sessions are revoked, the current one is kept. Rate-limited per user.

## 6. Projects
### POST `/projects`
Request: `{ "name": "Interview Prep", "description": "Assessment tasks" }`. Returns `201` project. Duplicate name for the same owner (case-insensitive): `409 DUPLICATE_PROJECT`. More than 100 projects: `409 LIMIT_REACHED`.

### GET `/projects`
Query: `page`, `limit`, `sortBy` (`createdAt|name`), `order`. Default `createdAt` / `desc`. Each item includes `taskCount` and `doneCount`.

### GET `/projects?view=options`
Returns `{ "success": true, "data": [ { "id": "...", "name": "..." } ] }`, all of the user's projects (bounded by the 100 cap), for dropdowns and filters.

### GET `/projects/:id`
Returns the project (with counts) if owned; otherwise `404`.

### PATCH `/projects/:id`
Any subset of `{ name, description }` (at least one). Name uniqueness enforced. Returns updated project.

### DELETE `/projects/:id`
Returns `204`; the project's tasks remain with `project: null` (transactional).

## 7. Tasks
### POST `/tasks`
```json
{
  "title": "Build login form",
  "description": "Add client-side validation",
  "status": "todo",
  "priority": "high",
  "dueDate": "2027-01-10",
  "project": "507f1f77bcf86cd799439012"
}
```
Only `title` required. `project` and `dueDate` may be null; past due dates are allowed. Returns `201` task (including derived `priorityRank` and `hasDueDate`, read-only). Invalid or non-owned project: `404 NOT_FOUND`. More than 5,000 tasks: `409 LIMIT_REACHED`.

### GET `/tasks`
| Param | Values |
| --- | --- |
| `page`, `limit` | default 1 / 20, limit max 100 |
| `status` | `todo`, `in_progress`, `done` |
| `priority` | `low`, `medium`, `high` |
| `project` | ObjectId or `none` |
| `search` | max 100 chars, matched against title and description |
| `sortBy` | `createdAt`, `dueDate`, `priority` (default `createdAt`) |
| `order` | `asc`, `desc` (default `desc`) |

Priority sorting ranks high > medium > low (`order=desc`). Due-date sorting always places tasks without a due date last. Every sort has an `_id` tiebreaker. Unknown or repeated/array-style query params are rejected.

### GET `/tasks/:id`
Returns the task if owned; otherwise `404`.

### PATCH `/tasks/:id`
Any subset of the create fields (at least one); unknown fields, derived fields and owner changes are rejected. `null` clears `project` and `dueDate`; `""` clears `description`. Changing status to `done` sets `completedAt` if not already done; reopening clears it. Returns updated task.

### DELETE `/tasks/:id`
Returns `204`. Missing or non-owned task: `404`.

## 8. Dashboard
### GET `/dashboard/summary`
```json
{
  "success": true,
  "data": {
    "total": 12,
    "byStatus": { "todo": 5, "in_progress": 3, "done": 4 },
    "overdue": 2,
    "dueToday": 1
  }
}
```
Counts are scoped to the authenticated user. "Today" is evaluated in the user's timezone. Overdue and due-today exclude `done` tasks.

## 9. Validation and security details
- Zod validates body, params and query; schemas are strict and reject unknown write fields. Query values are plain strings or enums; the server uses the simple query parser.
- Require valid ObjectId format; never reveal whether another user's resource exists (404 for both).
- Filter all private queries by authenticated owner.
- CSRF/origin controls, rate limits and body limit (10 KB) as described in `ARCHITECTURE.md` §6–§7.
- Error responses and logs never contain passwords, cookies or the database URI.

## 10. OpenAPI
`docs/openapi.yaml` is generated from the server Zod schemas (`@asteasolutions/zod-to-openapi`) via `npm run docs:openapi`, so docs cannot drift from validation. Optional but recommended.

## 11. Sample curl (cookie jar)
```bash
H='-H Content-Type:application/json -H X-Requested-With:taskflow -H Origin:http://localhost:5173'
curl -i -c cookies.txt $H -d '{"name":"Alex","email":"alex@example.com","password":"StrongPass123!","timezone":"Asia/Kolkata"}' \
  http://localhost:5000/api/v1/auth/register
curl -b cookies.txt http://localhost:5000/api/v1/tasks
curl -b cookies.txt $H -X POST -d '{"title":"First task","dueDate":"2027-01-10"}' http://localhost:5000/api/v1/tasks
```
Local dev sends the `Origin` of the Vite dev server (`http://localhost:5173`), which must be in `ALLOWED_ORIGINS`.
