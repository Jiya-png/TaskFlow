# TaskFlow — Product Requirements Document (v2)

> **v2 changes:** added Landing, Profile, Change Password and session management; date-only due dates with per-user timezone; per-user resource limits; explicit edge-case rules; cold-start UX requirement. JavaScript (no TypeScript) throughout.

## 1. Product overview
TaskFlow is a responsive personal task and project management application built with the MERN stack (MongoDB, Express, React, Node.js, all JavaScript). It helps individuals organize work, prioritize tasks, and track progress without spreadsheets.

## 2. Goals and success criteria
- Users can register, log in, log out, and access only their own data.
- Users can create, edit, complete, delete, filter, and search tasks.
- Users can group tasks into projects and see completion statistics that respect their own timezone.
- Users can manage their profile, change their password, and end sessions on all devices.
- Primary workflows work on mobile and desktop.
- API integration tests cover authentication, sessions, authorization (cross-user access), and task/project CRUD.

## 3. User roles
| Role | Permissions |
| --- | --- |
| Guest | View landing page; register; log in. No access to private data. |
| Authenticated user | Manage own profile, password, sessions, projects and tasks; view own dashboard. |

No administrator, team sharing, or collaboration roles in MVP.

## 4. Functional requirements
| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| FR-01 | Registration | Must | Valid name, email and password create account and session; browser timezone captured; duplicate email rejected. |
| FR-02 | Login/logout | Must | Correct credentials create a server-side session; logout revokes that session server-side. |
| FR-03 | Profile page (`/profile`) | Must | User can view email and update display name and timezone. |
| FR-04 | Change password | Must | Requires current password; new password validated; all *other* sessions are revoked. |
| FR-05 | Log out everywhere | Should | One action revokes all of the user's sessions. |
| FR-06 | Landing page (`/`) | Must | Guests see value proposition, feature summary and Register/Login calls to action; authenticated users are redirected to `/dashboard`. |
| FR-07 | Task CRUD | Must | User can create, list, view, edit and delete own tasks. |
| FR-08 | Task fields | Must | Title, description, status, priority, due date (date-only), optional project. |
| FR-09 | Filtering/search/sort | Must | Filter by status, priority, project (incl. "no project"); search title/description; sort by due date, priority, created date. Filter state lives in the URL. |
| FR-10 | Project CRUD | Must | Create, rename, list (with task counts) and delete own projects. |
| FR-11 | Dashboard | Must | Total, todo, in-progress, done, overdue and due-today counts for own tasks. |
| FR-12 | Responsive, accessible UI | Must | Usable on phone and desktop; labelled forms, visible focus, keyboard navigation; axe checks pass on main pages. |
| FR-13 | Feedback states | Must | Loading, empty, success and error states, including a "server is waking up" state for slow first requests. |
| FR-14 | Not-found page | Should | Unknown routes render a friendly 404 page. |

## 5. User workflows
1. Guest visits landing page → registers → automatically signed in → lands on dashboard.
2. User creates a project → creates tasks assigned to it → changes task status → sees updated dashboard.
3. User filters tasks (URL updates, back button works) → opens a task → edits priority/due date → saves.
4. User deletes a project → associated tasks become unassigned, not deleted.
5. User changes timezone in profile → overdue/due-today figures recalculate.
6. User changes password → other devices are signed out; current device stays signed in.
7. User logs out → session revoked; protected pages require login.

## 6. Business rules
- Task title: 1–120 trimmed characters; description: max 2,000 characters.
- Status: `todo`, `in_progress`, `done`; priority: `low`, `medium`, `high`.
- Project name: 1–80 trimmed characters; unique per user ignoring case; description max 500.
- **Due date is a calendar date (`YYYY-MM-DD`), optional, with no time component.** Past dates are allowed on creation.
- **Overdue** = due date is earlier than *today in the user's timezone* and status is not `done`. A task due today is "due today", not overdue.
- User timezone is an IANA name (e.g. `Asia/Kolkata`), default `UTC`.
- A task's project, if provided, must belong to the current user.
- Password: 8–72 **bytes** (UTF-8). Email is case-insensitive.
- Per-user limits: 100 projects, 5,000 tasks (returns `LIMIT_REACHED`).
- All lists are user-scoped and paginated; default 20, maximum 100. `limit` above 100 is rejected; a page beyond the last returns an empty list with correct pagination metadata.
- Concurrent edits (two tabs) are last-write-wins in MVP.

## 7. Nonfunctional requirements
- Passwords hashed with native bcrypt (cost 12). Sessions are opaque random tokens in an HTTP-only, Secure, SameSite=Lax cookie; only a hash is stored server-side.
- Frontend and API are served from one browser origin (Vercel proxies `/api/*` to the API).
- Server-side input validation and authorization on every private route; CSRF defenses on every state-changing request.
- Consistent JSON errors; no sensitive information in error responses or logs.
- Cold-start tolerance: first request after idle may take 30–60 s on free hosting; UI must not appear broken.
- CI (lint, test, build) runs on every push. API test suite and frontend component tests; README includes local setup and screenshots.
- Environment-based configuration validated at boot; deployable frontend/backend.

## 8. Out of scope for MVP
Team collaboration, notifications, file uploads, recurring tasks, social login, password reset by email, email change/verification, account deletion, data export, native mobile apps, admin panel, offline mode.

## 9. Known limitations (document in README)
No email verification or password reset; no account deletion; free-tier cold starts; MongoDB Atlas M0 has no backups; last-write-wins on concurrent edits; Vercel preview deployments cannot use authenticated flows unless their origin is allow-listed.

## 10. Definition of done
Features implemented; tests and CI pass; manual workflow smoke tests pass on the deployed site; public repository includes README, screenshots/demo, and honest documentation of 3–5 CodeZero activities.
