# TaskFlow — System Architecture (v2)

## 1. Architectural style
Two independently deployed applications behind **one browser origin**: a React SPA (Vite) on Vercel, and an Express 5 REST API on Render, backed by MongoDB Atlas. Vercel rewrites `/api/*` to the API, so the browser never makes a cross-site request. The backend is a feature-based modular monolith. All business rules and ownership enforcement live on the server. Language: **JavaScript (ESM) everywhere**; no TypeScript.

```mermaid
flowchart TD
  B[Browser] -->|HTTPS, same origin| V[Vercel: React SPA + rewrites]
  V -->|rewrite /api/*| E[Render: Express 5 API]
  E --> M[Middleware: security, origin/CSRF, rate limit, auth]
  M --> C[Module controllers]
  C --> S[Module services]
  S --> O[Mongoose models]
  O --> D[(MongoDB Atlas: users, sessions, projects, tasks)]
```

## 2. Repository layout (npm workspaces: `client`, `server`)
```text
taskflow/
├── client/
│   ├── src/
│   │   ├── app/                 # router, providers, QueryClient, ErrorBoundary, toasts
│   │   ├── features/
│   │   │   ├── landing/         # LandingPage
│   │   │   ├── auth/            # api.js, hooks.js, schemas.js, LoginPage, RegisterPage, AuthContext, ProtectedRoute
│   │   │   ├── profile/         # ProfilePage, ChangePasswordForm, TimezoneSelect
│   │   │   ├── tasks/           # api.js, hooks.js, schemas.js, TasksPage, TaskCard, TaskForm, FilterBar
│   │   │   ├── projects/        # api.js, hooks.js, schemas.js, ProjectsPage, ProjectCard, ProjectForm
│   │   │   └── dashboard/       # api.js, hooks.js, DashboardPage, StatCard
│   │   ├── components/ui/       # Button, Input, Modal, ConfirmDialog, EmptyState, Spinner, Toast
│   │   ├── components/layout/   # AppLayout, Navbar, NotFoundPage
│   │   ├── lib/                 # http client (axios), date helpers, constants
│   │   └── main.jsx
│   ├── vercel.json              # SPA fallback, /api rewrite, security headers (CSP)
│   ├── jsconfig.json
│   └── .env.example
├── server/
│   ├── src/
│   │   ├── config/              # env.js (Zod-validated), db.js, logger.js
│   │   ├── middleware/          # requireAuth, originGuard, validate, limiters, notFound, errorHandler, requestId
│   │   ├── modules/
│   │   │   ├── health/          # routes, controller
│   │   │   ├── auth/            # routes, controller, service, schemas, session.model, *.test.js
│   │   │   ├── users/           # routes, controller, service, schemas, user.model, *.test.js
│   │   │   ├── projects/        # routes, controller, service, schemas, model, *.test.js
│   │   │   ├── tasks/           # routes, controller, service, schemas, model, *.test.js
│   │   │   └── dashboard/       # routes, controller, service, *.test.js
│   │   ├── utils/               # AppError, cookies, tokens, dates (timezone), escapeRegex
│   │   ├── app.js               # express app (no listen)
│   │   └── server.js            # DB connect, listen, graceful shutdown
│   ├── scripts/                 # sync-indexes.js, seed.js
│   ├── tests/                   # setup (MongoMemoryReplSet), shared helpers
│   └── .env.example
├── .github/workflows/ci.yml     # lint + test + build
├── docs/                        # PRD, ARCHITECTURE, DATABASE, API, ROADMAP, CODEZERO_LOG, openapi.yaml
├── eslint.config.js, .prettierrc, package.json (workspaces), README.md, .gitignore
```

## 3. Frontend design
- **Routes:** `/` landing (redirects to `/dashboard` if authenticated), `/login`, `/register`, `/dashboard`, `/tasks`, `/projects`, `/profile`, `*` NotFound.
- **Auth:** `AuthContext` calls `GET /auth/me` on startup. The request uses a 60 s timeout and shows a "Waking up the server…" message after 3 s. A 401 from `/auth/me` means "guest". A response interceptor clears auth state on any other 401, and never redirects on `/auth/me` itself (prevents loops).
- **Server state:** TanStack Query, with invalidation of tasks, projects and dashboard after mutations; optimistic update for status toggles.
- **Forms:** React Hook Form + Zod. Client schemas live in each feature (`schemas.js`) and are for UX only; the server is authoritative. API contract tests catch drift.
- **URL state:** task filters, search, sort and page live in `useSearchParams`; search is debounced (300 ms).
- **Project names:** the task form and filter use `GET /projects?view=options` (cached), so they never depend on paginated project lists.
- **Dates:** due dates are plain `YYYY-MM-DD` strings, never converted through `Date` for display. Timezone comes from the user profile (defaulting to the browser's `Intl` value at registration).
- **Quality:** semantic HTML, labelled controls, visible focus, `ErrorBoundary`, toast system, no `dangerouslySetInnerHTML`, axe checks in component tests.

## 4. Backend design
- **Stack:** Node.js LTS (ESM), Express 5 (native async error handling, no `asyncHandler`), Mongoose, Zod, native `bcrypt`, cookie-parser, helmet, express-rate-limit, pino + pino-http.
- **Flow:** route → `validate` (Zod: params/query/body, strict) → `requireAuth` → controller → service → model. Controllers translate HTTP; services hold rules and owner-scoped queries.
- **Middleware order:** requestId → pino-http (redacted) → helmet → body limit (10 KB, JSON only) → cookie-parser → originGuard → rate limiters → routes → notFound → errorHandler. CORS is **disabled in production** (same origin); in development the Vite dev proxy keeps it same-origin too.
- **Query parsing:** `app.set('query parser', 'simple')` plus strict Zod string/enum schemas, so `status[$ne]=x` can never become an operator object.
- **Ownership:** every project/task query includes `owner: req.user.id`; updates and deletes are owner-filtered. `userId` is never accepted from clients. Non-owned resources return 404.
- **Derived fields** (`priorityRank`, `hasDueDate`, `completedAt`) are computed in one service helper (`applyDerivedFields`) used by create and update. This avoids stale values from `findOneAndUpdate`, which skips save hooks. Updates use `runValidators: true`.
- **Process hygiene:** env validated at boot (fail fast); graceful SIGTERM shutdown; `unhandledRejection` logged and exits; explicit Mongo `maxPoolSize`.

## 5. Authentication and sessions
- **Opaque server-side sessions.** Login/register generate a 32-byte random token (`crypto.randomBytes`), set it in the cookie, and store only its SHA-256 hash in `sessions`.
- **Cookie:** `__Host-taskflow_sid` in production (Secure, Path=/, no Domain, HttpOnly, SameSite=Lax). In local dev over HTTP the name is `taskflow_sid` without Secure. Cookie name and flags come from one `cookies.js` helper.
- **Lifetimes:** 7-day sliding idle expiry, 30-day absolute cap. `lastSeenAt`/`expiresAt` are refreshed at most once per hour (and the cookie re-issued then) to avoid a write on every request. A MongoDB TTL index on `expiresAt` removes expired sessions.
- **Revocation:** logout deletes the current session; "log out everywhere" deletes all of the user's sessions; password change deletes all *other* sessions; a new session is issued at login (no fixation).
- **`requireAuth`:** hash cookie token → find unexpired session → load user (`passwordHash` never selected) → `req.user`, `req.session`.
- **Login hardening:** generic `401 INVALID_CREDENTIALS`; dummy bcrypt compare when the email is unknown; limiter keyed per IP and per IP+email; password length checked in bytes (bcrypt truncates at 72 bytes).

## 6. CSRF and request-origin defense (concrete)
Applies to every `POST/PATCH/PUT/DELETE`, including login, register and logout:
1. `SameSite=Lax` cookie (possible because everything is same-site).
2. `Origin` header must exactly match an entry in `ALLOWED_ORIGINS`. A missing `Origin` is rejected in production.
3. `Content-Type: application/json` required for bodies.
4. Custom header `X-Requested-With: taskflow` required (forces a preflight for any cross-origin attempt).
Failures return `403 CSRF_REJECTED`. Health endpoints are exempt. Vercel preview origins are not allow-listed by default (documented limitation).

## 7. Rate limiting and abuse control
- `app.set('trust proxy', N)`: with Vercel → Render the client IP is in `X-Forwarded-For`. **Determine N empirically in the walking skeleton** (log `req.ip` from a real request) and cover it with a test; do not guess.
- Limits (initial): login 10 / 15 min per IP and 5 / 15 min per IP+email; register 5 / hour per IP; password change 5 / hour per user; all other writes 120 / min per user.
- Per-user resource caps (100 projects, 5,000 tasks) protect free-tier storage.
- In-memory store is per instance; move to Redis only if the API scales beyond one instance.

## 8. Other security controls
Helmet on the API; **Content-Security-Policy and security headers on the Vercel frontend** via `vercel.json`; strict Zod schemas that reject unknown fields; escaped regex for search; secrets only in env vars; pino redaction of cookies, auth headers, passwords; `npm audit`/Dependabot in CI with committed lockfiles; least-privilege Atlas user. Atlas network access will likely need `0.0.0.0/0` because Render's free tier has no static IPs — compensated by a long random DB password, a restricted DB user and TLS (documented tradeoff).

## 9. Data flow: update task
1. User edits a task in the React form (due date as `YYYY-MM-DD`).
2. Client sends `PATCH /api/v1/tasks/:id` (same origin, cookie auto-attached, `X-Requested-With` set).
3. Vercel proxies to Express; originGuard, limiter, Zod validation, `requireAuth` run.
4. Service verifies any target project belongs to the user, applies derived fields, updates filtered by `_id` + `owner`.
5. API returns the task; React Query invalidates tasks, projects (counts) and dashboard.

## 10. Deployment and configuration
- **Client (Vercel):** `vercel.json` rewrites, in order: `/api/:path*` → `https://<api-host>/api/:path*`, then everything else → `/index.html`. No `VITE_API_URL` needed (relative `/api/v1`).
- **Server (Render):** `MONGODB_URI`, `NODE_ENV`, `PORT`, `ALLOWED_ORIGINS`, `TRUST_PROXY_HOPS`, `LOG_LEVEL`. No `JWT_SECRET` (sessions are opaque).
- **Health:** `GET /api/v1/health` is liveness (process up; Render health check points here); `GET /api/v1/health/ready` checks the DB.
- **Indexes:** `autoIndex` off in production; `npm run db:sync-indexes` runs on deploy.
- **Cold starts:** documented; optional external uptime ping on `/health` every ~10 min.
- **Known risk:** Vercel's external rewrites have their own timeouts; a Render cold start may exceed them. Mitigation: the walking skeleton tests this in Phase 1. **Fallback:** custom domain with `app.` and `api.` subdomains (same site), keeping `SameSite=Lax`.
- Never commit `.env`; `.env.example` is kept in sync via the Zod env schema.

## 11. Testing and observability
- **Backend:** Vitest + Supertest with **`MongoMemoryReplSet`** (transactions require a replica set). Cover auth, sessions (expiry, revoke, password change), CSRF/origin rejection, validation, cross-user access (IDOR), CRUD, sorting/pagination, timezone overdue logic, project deletion.
- **Frontend:** Vitest + React Testing Library + axe for forms, route protection, loading/error/cold-start states.
- **CI:** GitHub Actions on push/PR: install, lint, test, build.
- **Logging:** structured pino logs with request IDs; no secrets. Optional Sentry free tier.

## 12. Decision log
| # | Decision | Rationale |
| --- | --- | --- |
| D1 | Vercel proxy, same origin, `SameSite=Lax`, `__Host-` cookie | Avoids third-party-cookie blocking and cross-site CSRF surface; no CORS |
| D2 | Opaque server-side sessions (not JWT) | Real logout, revoke-all, password-change invalidation; same per-request DB cost as the original design |
| D3 | JavaScript only; no shared TS package | MERN/JS requirement; server validation authoritative; client schemas are UX-only |
| D4 | Date-only `dueDate` + user `timezone` | Correct overdue semantics across timezones |
| D5 | Feature-based structure on client and server | Colocation of routes/service/model/tests; scales cleanly |
| D6 | Landing, Profile, Change Password added | Closes PRD gaps; basic account hygiene |
| D7 | Deploy a walking skeleton in Phase 1 | Proxy, cookies, cold starts and trust-proxy are the biggest risks |
