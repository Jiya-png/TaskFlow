# TaskFlow progress

Phase 0 repository setup is complete. G0 is closed. Current phase is Phase 1, approved by the user.
Update this file after each task and phase with evidence, issues and the next action.

## Completed

- P0-01 Reviewed all five specifications. Approved clarifications below apply where v2 differs.

- P0-02 Preserved Git and confirmed both private npm workspaces.

- P0-03 Configured ESM, ESLint, Prettier, Vitest and workspace scripts. npm install passed.

- P0-04 Scaffolded client and server directories. Both Vitest smoke tests and Vite build passed.

- P0-05 Added README, safe env templates and Git exclusions. Verified ignored paths.

- P0-06 Added GitHub Actions for pushes and pull requests. Local checks passed on Node 22.14.0 with npm 11.12.1. Clean install, lint, formatting, two workspace smoke tests, Vite build and audit (zero vulnerabilities).

- Committed the architecture and setup in 64ec8a9. [GitHub Actions run 1](https://github.com/Jiya-png/TaskFlow/actions/runs/49180538400) passed on main.

- P0-07 Completed the [CodeZero inspection](docs/CODEZERO_LOG.md#p0-07-checkout-inspection). CodeZero 2.3.2 installed, Codex CLI signed in and Frigga login confirmed by the user. CodeZero indexed 20 files and Codex inspected the checkout in Planned mode.

- P1-01 Separated app factory and listener.

- P1-02 Added strict startup configuration.

- P1-03 Configured pool of 10, shutdown and fatal error handling.

- P1-04 Added request IDs, restricted logs, Helmet, JSON limit, cookie parsing, origin checks and error responses.

- P1-05 Added independent liveness and readiness endpoints.

- P1-06 Defined users, sessions, projects and tasks with Database v2 indexes.

- P1-07 Added repeatable index creation without dropping unrelated indexes. All 19 server tests passed with MongoDB 8.2.11.

- P1-08 Local portion complete. Vite forwards paths, headers and cookies in the loopback test. Added a readiness screen and Vercel template. Lint, build and 21 tests passed with MongoDB 8.3.16. Upgraded the test package to v12 and npm reported zero vulnerabilities.

## Approved decisions

- C01-02 Project options alone skip pagination (100 maximum). Phase 4 delivers core workflows and Phase 5 completes mandatory features.
- C03 Only UNAUTHENTICATED clears a session. INVALID_CREDENTIALS stays on the form.
- C04-06 Require JSON headers on all documented writes. Apply IP limits before authentication and user limits afterward. Malformed IDs return 400, missing or non-owned records 404.
- C07-08 Optimistic status changes can wait. Document readiness failure as 503.
- M01-03 Use CSS Modules and global tokens, define visual identity before Phase 4 and lock compatible dependencies.
- M04-07 Specify public fields with id, choose the pool size in Phase 1, use jsdom and axe for UI tests and return zero pages for empty lists.
- M08-10 Refresh counts at local midnight, enforce caps under concurrency and specify oversized request errors before API implementation.
- M11-12 Treat dangling projects as unassigned in filters and reads. Use an accessible task details modal under /tasks.

## Pending

- P1-08 Prepared the free Render Blueprint. Provider connections, deployment and live verification remain outstanding.

- P1-08 Hosted deployment, cookie round trip, measured proxy hops and cold-start checks. Phases 2-7 remain pending per [roadmap](docs/ROADMAP.md).

## Known bugs and blockers

Atlas, Render and Vercel are unprovisioned. Hosted checks pending.

## Next task

P1-08 Provision Atlas, Render and Vercel following the [deployment guide](docs/DEPLOYMENT.md). G1 stays open until live checks pass.
