# TaskFlow — Detailed MERN Development Roadmap (v3)

**Project:** TaskFlow — Personal Task & Project Management  
**Stack:** MongoDB Atlas, Express 5, React (Vite), Node.js; JavaScript ESM throughout  
**Hosting:** Vercel (React and same-origin `/api/*` rewrite), Render (API), MongoDB Atlas  
**Target:** Functional MVP by Phase 4; full assessment submission by Phase 7  
**Planning estimate:** 9–12 focused development days (estimates, not commitments)  
**Source of truth:** `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md`. If file paths differ, locate these documents before implementing.

## 1. Delivery principles

1. Build small, independently testable vertical slices. Each task has a bounded file set, prerequisites, tests, and an exit condition.
2. **Deploy early.** Verify proxy, cookie passthrough, cold starts, and proxy IP handling in Phase 1.
3. Keep all business rules, authorization, and validation authoritative on the server.
4. Maintain green lint, tests, and builds after each phase; review diffs before merging.
5. Track CodeZero activities honestly; never record unperformed agent actions or unrun tests as complete.
6. Do not expand MVP scope to collaboration, notifications, recurring tasks, password-reset email, or offline mode.

## 2. Architecture and SOLID rules for every coding agent

- **S — Single Responsibility:** routes bind middleware; controllers translate HTTP; services enforce business rules; Mongoose models define persistence; React components focus on presentation or one workflow.
- **O — Open/Closed:** extend features through focused modules/helpers, not changes to unrelated code.
- **L — Liskov Substitution:** any substituted implementation must honor the same inputs, outputs, and error semantics; do not invent inheritance hierarchies.
- **I — Interface Segregation:** prefer narrow component props, service dependencies, and focused modules over large multipurpose interfaces.
- **D — Dependency Inversion:** keep domain logic independent of Express `req`/`res`; inject narrow dependencies where that materially improves testing. Avoid gratuitous abstraction layers.

**Mandatory engineering constraints:** JavaScript ESM only; Express 5 native async error propagation; strict Zod validation for body/params/query; all private queries owner-scoped; `YYYY-MM-DD` due-date strings; consistent API success/error envelopes; no sensitive data in logs; no architectural or dependency changes without approval. Client-side validation improves UX but never replaces server validation.

### Agent task contract

For each task below, give the coding agent:

- **Task ID and objective**
- **Read first:** relevant sections of PRD/Architecture/Database/API
- **Prerequisites:** completed task IDs and working environment
- **Allowed files:** exact module or directory boundaries
- **Implementation steps and API contract**
- **SOLID constraints and security invariants**
- **Tests:** success, validation, auth/ownership, failure/edge cases as applicable
- **Definition of done**
- **Out of scope**
- **Required report:** changed files, test commands/results, assumptions, risks, remaining work, and actual CodeZero evidence

Agents should not claim completion unless they have run the specified checks or explicitly documented why a check could not run.

---

## Phase 0 — Planning, tooling, and repository setup

**Estimate:** Day 1, 0.5–1 day  
**Goal:** Reproducible workspace and approved implementation contracts.

### Features and exact tasks

| ID | Task | Output |
|---|---|---|
| P0-01 | Review PRD, architecture, database, and API documents; identify and resolve contradictory decisions before coding. | Approved decision checklist |
| P0-02 | Initialize Git repository and npm workspaces (`client`, `server`). | Workspace root |
| P0-03 | Configure JavaScript ESM, ESLint, Prettier, scripts, and coding conventions. | Consistent tooling |
| P0-04 | Scaffold feature-based client/server directories and `docs/`. | Project skeleton |
| P0-05 | Add `.gitignore`, environment templates, README scaffold; exclude secrets. | Safe configuration |
| P0-06 | Set up GitHub Actions for install, lint, tests, and build. | Initial CI |
| P0-07 | Install CodeZero, sign into Frigga, index checkout, select a working provider, and use Planned mode. | CodeZero workflow |

**Likely files:** root `package.json`, `client/package.json`, `server/package.json`, `eslint.config.js`, `.prettierrc`, `.gitignore`, `client/.env.example`, `server/.env.example`, `.github/workflows/ci.yml`, `README.md`, `docs/{PRD,ARCHITECTURE,DATABASE,API,ROADMAP,CODEZERO_LOG}.md`.

**Dependencies:** Node.js LTS, npm, Git, VS Code, approved specification documents.  
**Tests:** workspace install succeeds; lint, test, and build commands run on skeleton; CI completes.  
**Done when:** repository initialized, architecture committed, CI green, CodeZero can inspect repository.  
**Risks:** workspace script mismatch, dependency conflicts, unresolved contract discrepancies.

## Phase 1 — Backend foundation, database, and deployed walking skeleton

**Estimate:** Days 1–2, 1–1.5 days  
**Goal:** Prove Express/MongoDB and hosting topology before feature development.

### Features and exact tasks

| ID | Task | Output |
|---|---|---|
| P1-01 | Separate Express `app.js` from server bootstrap/listener. | Testable app |
| P1-02 | Validate env configuration with Zod and fail fast. | Config module |
| P1-03 | Connect Mongoose; set pool size; handle SIGTERM and unhandled rejections. | DB lifecycle |
| P1-04 | Configure request IDs, redacted pino logging, Helmet, 10 KB JSON body limit, simple query parser, origin guard, 404/error handlers. | Middleware foundation |
| P1-05 | Implement `GET /api/v1/health` and `/health/ready`. | Liveness/readiness |
| P1-06 | Define User, Session, Project, and Task models, constraints, and indexes per Database v2. | Persistence models |
| P1-07 | Create index sync script and `MongoMemoryReplSet` test setup. | Repeatable DB testing |
| P1-08 | Deploy minimal Vite frontend and API, configure Vercel rewrite to Render, verify cookie/header passthrough with a temporary protected-session probe; empirically determine proxy hops and cold-start behavior. Remove or secure temporary probe before proceeding. | Deployed walking skeleton |

**Likely files:** `server/src/{app.js,server.js}`, `config/{env,db,logger}.js`, `middleware/{requestId,originGuard,errorHandler,notFound}.js`, `modules/health/*`, `modules/{users/user.model,auth/session.model,projects/project.model,tasks/task.model}.js`, `utils/AppError.js`, `server/scripts/sync-indexes.js`, `server/tests/setup.js`, `client/vercel.json`, minimal client entry.

**Dependencies:** Phase 0; Atlas, Render, Vercel provisioned.  
**Tests:** health 200 independently of DB; readiness 200/503 according to DB state; env failures prevent startup; schema/index tests; deployed `/api/*` rewrite works; origin checks and cookie forwarding verified; `req.ip` observed and tested; cold-start behavior measured.  
**Done when:** deployed client reaches API via same-origin rewrite, MongoDB works, tests pass.  
**Risks:** Atlas networking, Render cold starts, Vercel proxy timeout, incorrect trust proxy, cookie forwarding. **Stop/go:** if rewrite fails under cold starts, resolve using documented same-site subdomain fallback before Phase 2.

## Phase 2 — Authentication, authorization, and sessions

**Estimate:** Days 3–4, 1–1.5 days  
**Goal:** Secure identity, server-side sessions, and owner context.

### Features and exact tasks

| ID | Task | Output |
|---|---|---|
| P2-01 | Define strict Zod schemas for registration, login, profile, and password change. | Auth validation |
| P2-02 | Implement native bcrypt cost 12, UTF-8 8–72-byte password validation, generic credential errors and dummy compare for unknown email. | Credential security |
| P2-03 | Generate opaque random session tokens; store SHA-256 hashes only; enforce 7-day sliding idle expiry and 30-day absolute expiry, hourly refresh, TTL index. | Session service |
| P2-04 | Implement register/login endpoints, issue proper dev/prod cookies. | Auth creation |
| P2-05 | Implement `requireAuth` and `GET /auth/me`. | Auth context |
| P2-06 | Implement logout and session revocation. | Logout |
| P2-07 | Implement logout-all, update name/timezone, change password while retaining current session and revoking other sessions. | Account APIs |
| P2-08 | Enforce Origin, JSON content type and `X-Requested-With: taskflow` on writes; add endpoint-specific rate limits. | CSRF/abuse defense |
| P2-09 | Write comprehensive Supertest integration tests. | Auth evidence |

**Likely files:** `server/src/modules/auth/{auth.routes,auth.controller,auth.service,auth.schemas,auth.test}.js`, `modules/users/{user.routes,user.controller,user.service,user.schemas,user.test}.js`, `middleware/{requireAuth,validate,limiters}.js`, `utils/{cookies,tokens}.js`.

**Dependencies:** Phase 1 models, middleware, verified cookie routing.  
**Tests:** duplicate email, invalid credentials, unknown email, invalid password bytes, missing/revoked/expired session, CSRF rejection, rate limits, password change session behavior, malformed/NoSQL-shaped input, secret redaction.  
**Done when:** all endpoints in API v2 auth/users catalog return specified status codes; sessions work through deployed proxy; tests green.  
**Risks:** fixation, cookie misconfiguration, session expiration bugs, auth bypass, information leakage.

## Phase 3 — Projects, tasks, and dashboard backend APIs

**Estimate:** Days 4–5, 1–1.5 days  
**Goal:** Complete server-side MVP business workflows.

### Features and exact tasks

| ID | Task | Output |
|---|---|---|
| P3-01 | Build project strict schemas, create/read/update/delete and owner checks. | Project CRUD |
| P3-02 | Add paginated project listing with aggregated `taskCount`/`doneCount`, options view, case-insensitive uniqueness and 100-project cap. | Project queries |
| P3-03 | Delete project transactionally, unassign its tasks, and handle dangling project reads. | Data integrity |
| P3-04 | Implement task schemas, CRUD, project ownership validation, 5,000-task cap and `applyDerivedFields`. | Task CRUD |
| P3-05 | Implement owner-filtered task search, filters, pagination, priority sorting, due-date nulls-last sorting and stable `_id` tiebreakers. | Task queries |
| P3-06 | Implement dashboard status counts, overdue and due-today using user's IANA timezone. | Dashboard API |
| P3-07 | Add two-user IDOR tests, validation, sorting, pagination, transactional delete and timezone edge tests. | Integration coverage |
| P3-08 | Verify API contract responses; optionally generate OpenAPI from Zod if time permits. | Contract evidence |

**Likely files:** `server/src/modules/projects/{project.routes,project.controller,project.service,project.schemas,project.test}.js`, equivalent files under `modules/tasks/`, `modules/dashboard/{dashboard.routes,dashboard.controller,dashboard.service,dashboard.test}.js`, `server/src/utils/{dates,escapeRegex}.js`.

**Dependencies:** Phase 2 auth middleware and user context; Phase 1 models.  
**Tests:** CRUD and response envelopes; duplicate projects; cross-user isolation; project ownership; delete unassigns tasks; PATCH null/empty behavior; status `completedAt`; strict query validation; priority and due-date sorting; pagination past end; caps; UTC vs Asia/Kolkata boundary; transactions.  
**Done when:** all project/task/dashboard endpoints pass integration tests and match API v2.  
**Risks:** IDOR, stale derived fields, date math, unstable sorting, concurrent delete races.

## Phase 4 — React application and functional MVP

**Estimate:** Days 5–8, 2–2.5 days  
**Goal:** Full browser workflow using real APIs and persistent data.

### Features and exact tasks

| ID | Task | Output |
|---|---|---|
| P4-01 | Set up React Router, TanStack Query, Axios, app providers and error boundary. | Client foundation |
| P4-02 | Create shared HTTP client with relative `/api/v1`, custom request header, credentials and safe error mapping. | API client |
| P4-03 | Implement AuthContext, startup `/auth/me`, 401 handling, protected routes, 60-second timeout and waking-server feedback after 3 seconds. | Session-aware navigation |
| P4-04 | Build landing, login and registration screens; capture browser timezone during registration. | Onboarding |
| P4-05 | Build shared navigation, layout, form controls, modal, toast and loading components. | UI primitives |
| P4-06 | Build project list/cards, create/edit/delete forms, task counts and project options fetch. | Project UI |
| P4-07 | Build task list/cards, create/edit/delete forms, status changes and confirmation. | Task UI |
| P4-08 | Sync task filters/search/sort/page to URL, debounce search 300 ms, handle pagination and empty results. | Task discovery |
| P4-09 | Build dashboard summary cards and mutation invalidation. | Progress UI |
| P4-10 | Add mobile responsiveness, error/loading/empty states, and component tests. | Usable MVP |

**Likely files:** `client/src/app/{router,providers,ErrorBoundary}.jsx`, `lib/{http,dates,constants}.js`, `features/landing/*`, `features/auth/{api,hooks,schemas}.js` and `{AuthContext,ProtectedRoute,LoginPage,RegisterPage}.jsx`, analogous `features/projects/*`, `features/tasks/*`, `features/dashboard/*`, `components/ui/*`, `components/layout/*`.

**Dependencies:** Phases 2–3 APIs and contracts.  
**Tests:** session restore and 401 redirects; login/register validation; form submissions and server errors; project/task CRUD; mutation cache invalidation; URL back/forward filters; debounce; mobile layout; cold-start and network failure; React Testing Library and axe where applicable.  
**Done when (MVP GATE):** new user registers → creates project → creates/edits/completes/deletes tasks → filters/searches tasks → sees dashboard → logs out; changes persist after refresh; user isolation is verified.  
**Risks:** contract drift, cache staleness, auth loops, date conversion, URL state inconsistencies.

## Phase 5 — Profile, session controls, and UX completion

**Estimate:** Days 8–9, 0.5–1 day  
**Goal:** Complete remaining PRD account and usability requirements.

### Features and exact tasks

| ID | Task | Output |
|---|---|---|
| P5-01 | Build profile display and name/timezone edit form. | Profile UI |
| P5-02 | Build change-password form with validation and server error handling. | Password UI |
| P5-03 | Add logout-all action and session-state cleanup. | Session controls |
| P5-04 | Finish waking-server, toast, retry, loading and error feedback. | Feedback states |
| P5-05 | Add 404 page, empty states, destructive-action confirmations. | UI completeness |
| P5-06 | Test responsive layout, labels, keyboard focus and axe accessibility. | Accessibility evidence |

**Likely files:** `client/src/features/profile/{ProfilePage,ChangePasswordForm,TimezoneSelect}.jsx`, `features/profile/{api,hooks,schemas}.js`, `components/ui/{Toast,ConfirmDialog,EmptyState,Spinner}.jsx`, `components/layout/NotFoundPage.jsx`, tests.

**Dependencies:** Phase 4 frontend shell and Phase 2 account APIs.  
**Tests:** profile persists; timezone changes dashboard counts; password change revokes other sessions but retains current; logout-all revokes all; accessibility and mobile checks.  
**Done when:** every PRD must-have user workflow is available and tested.  
**Risks:** stale auth state, timezone mismatches, inaccessible modal focus behavior.

## Phase 6 — QA, hardening, and production verification

**Estimate:** Days 9–10, about 1 day  
**Goal:** Release confidence across functionality, security, and deployment.

### Features and exact tasks

| ID | Task | Output |
|---|---|---|
| P6-01 | Run backend integration suite. | Backend report |
| P6-02 | Run frontend component and accessibility suite. | Frontend report |
| P6-03 | Smoke test deployed register → project → task → complete → timezone → password → logout-all → login. | E2E checklist |
| P6-04 | Review CSRF, ownership, sessions, rate limits, redaction and input validation. | Security review |
| P6-05 | Verify production cookies, CSP/security headers, env config, DB indexes, proxy and cold starts. | Deployment report |
| P6-06 | Run lint, build, dependency audit, and resolve release blockers. | Green CI |
| P6-07 | Use CodeZero Bug Hunter, Test Writer, Security Reviewer and PR Reviewer as appropriate; independently verify findings. | Review evidence |

**Likely files:** existing tests, CI workflow, test helpers, configuration fixes, `docs/CODEZERO_LOG.md`.  
**Dependencies:** Phases 0–5.  
**Tests:** two-account isolation, auth revocation/expiry, invalid requests, deletion semantics, timezone boundaries, network errors, production cookie attributes (`__Host-`, Secure, HttpOnly, SameSite=Lax), mobile browser smoke tests.  
**Done when:** all required suites and CI pass; deployed smoke test succeeds; no unresolved critical/high security findings.  
**Risks:** production-only auth errors, regressions, untested failure paths, cold-start timeouts.

## Phase 7 — Documentation, demo, and public GitHub submission

**Estimate:** Days 10–12, 0.5–1 day plus contingency  
**Goal:** Reviewer-ready submission with reproducible evidence.

### Features and exact tasks

| ID | Task | Output |
|---|---|---|
| P7-01 | Complete README: description, features, stack, architecture. | Documentation |
| P7-02 | Document install, env setup, commands, tests and deployment. | Reproducible setup |
| P7-03 | Capture screenshots or a short demo of core workflows. | Demo evidence |
| P7-04 | Finalize 3–5 truthful CodeZero activity records with prompts, changed files, independent checks and outcomes. | AI usage evidence |
| P7-05 | Document limitations and tradeoffs. | Scope transparency |
| P7-06 | Publish public GitHub repo; verify visibility and no secrets. | Repository link |
| P7-07 | Verify deployed app and demo links from an unauthenticated browser. | Submission-ready release |

**Likely files:** `README.md`, `docs/CODEZERO_LOG.md`, `docs/screenshots/*`, optional `docs/openapi.yaml`, `.github/workflows/ci.yml`.  
**Dependencies:** Phase 6 release gate.  
**Tests:** fresh-clone setup, README command checks, links, demo, secret scanning.  
**Done when:** public repository, working deployed app, README, screenshots/demo, known limitations, and actual CodeZero records are accessible.  
**Risks:** missing instructions, broken links, leaked secrets, fabricated AI evidence.

---

## 4. CodeZero: definition, setup, and usage throughout

**CodeZero (Code0)** is Frigga's AI engineering workspace for VS Code. It indexes repository structure into a code graph, traces dependencies/functions, supports visual Git workflows, and provides planned tasks and specialist reviewers. It can drive a supported local coding-agent CLI (including OpenAI Codex CLI) or use a configured OpenRouter provider. The Codex VS Code extension alone does **not** guarantee the Codex CLI is installed and authenticated.

**Setup:** install `frigga.code0` from the VS Code Marketplace; sign into Frigga; add the Git checkout to the team's graph; check indexing status; select a provider; select **Planned** mode. Review and approve plans before edits. Use CodeZero to inspect code and dependencies before each change, implement bounded tasks, review diffs and tests, and log verified outcomes.

### Planned CodeZero evidence (do not mark complete until actually performed)

| # | Phase | Activity and suggested prompt | Independently verify | Evidence to record |
|---|---|---|---|---|
| 1 | 0 | Ask CodeZero to inspect the repository and propose a plan consistent with PRD/API. | Compare to approved documents. | Plan, corrections, date |
| 2 | 1 | Ask CodeZero to implement Mongoose models and indexes. | Schema/index tests and DB inspection. | Files, test output, outcome |
| 3 | 2 | Ask CodeZero to implement sessions, auth and CSRF checks. | Supertest auth, IDOR and CSRF tests. | Prompt, diffs, results |
| 4 | 4 | Ask CodeZero to build task form/API integration. | Browser smoke test and component tests. | Screenshots, changed files |
| 5 | 6 | Ask Bug Hunter/Test Writer/PR Reviewer to analyze a defect or change. | Reproduce and rerun tests; inspect patch. | Findings, fix, test results |

**Log template for `docs/CODEZERO_LOG.md`:** date/time; task ID; exact prompt; provider/mode; CodeZero tools/specialists used; files changed; independent verification commands and results; final outcome; limitations; evidence link/screenshot. Never invent use or test results.

## 5. Quality gates and milestones

- [ ] **G0:** Repo initialized, CI green, CodeZero connected.
- [ ] **G1:** Express/MongoDB and deployed proxy verified.
- [ ] **G2:** Auth, sessions, CSRF and security tests pass.
- [ ] **G3:** Project, task and dashboard API integration tests pass.
- [ ] **G4 — MVP:** Complete core React workflow works with persistent data.
- [ ] **G5:** Profile, password and accessibility workflows complete.
- [ ] **G6:** Production security, regression tests and CI pass.
- [ ] **G7:** Public GitHub, README, demo and CodeZero evidence verified.

**Release blocker policy:** Never defer authorization, password/session security, data integrity, required validation, or core workflow correctness. If time is tight, defer optional OpenAPI generation, optimistic UI updates, optional observability, and post-MVP enhancements first. Logout-all is lower priority than core auth but should be retained to satisfy the finalized account workflow where feasible.

## 6. Key risks and mitigations

| Risk | Severity | Mitigation |
|---|---|---|
| Vercel proxy and Render cold-start mismatch | High | Validate Phase 1; documented same-site subdomain fallback |
| Authentication/session flaw | High | Session integration tests before private data features |
| Cross-user data exposure (IDOR) | Critical | Owner-filter all queries; two-user tests |
| Transaction/index issues | High | `MongoMemoryReplSet`, index synchronization verification |
| Frontend/API contract drift | Medium | Strict schemas, contract tests, narrow feature APIs |
| AI-generated overengineering | Medium | Small task contracts, SOLID review, diff approval |
| Missing CodeZero assessment evidence | High | Record actual activities as they happen |
| Deployment/docs schedule slip | Medium | Deploy early; reserve contingency |

## 7. Explicit known limitations and post-MVP backlog

If unchanged at submission, document: no email verification/reset, no account deletion, no collaboration or offline mode, free-tier cold starts, no Atlas M0 backups, last-write-wins concurrent edits, and preview-origin restrictions. Post-MVP options include password reset/email verification, account deletion/export, optimistic concurrency, Atlas Search, Redis-backed rate limiting at scale, recurring tasks and notifications.

## 8. Immediate next action

Begin **P0-01 (contract review)**. Then initialize the repository and CI, ask CodeZero to create an approved Planned-mode plan with one task per ID, and build the **deployed walking skeleton first**. Do not start the full React task UI until backend contracts and auth/data isolation are verified.
