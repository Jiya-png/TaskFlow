# TaskFlow progress

Current phase - Phase 0, repository setup. Phase 1 requires separate approval.
Update this file after each task and phase with evidence, issues and the next action.

## Completed

- P0-01 Reviewed all five specifications. Approved clarifications below apply where v2 differs.

- P0-02 Preserved Git and confirmed both private npm workspaces.

- P0-03 Configured ESM, ESLint, Prettier, Vitest and workspace scripts. npm install passed.

- P0-04 Scaffolded client and server directories. Both Vitest smoke tests and Vite build passed.

- P0-05 Added README, safe env templates and Git exclusions. Verified ignored paths.

- P0-06 Added GitHub Actions for pushes and pull requests. Local checks passed on Node 22.14.0 with npm 11.12.1. Clean install, lint, formatting, two workspace smoke tests, Vite build and audit (zero vulnerabilities).

- Committed the architecture and setup in 64ec8a9. [GitHub Actions run 1](https://github.com/Jiya-png/TaskFlow/actions/runs/49180538400) passed on main.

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

- P0-07 CodeZero 2.3.2 installed and Codex CLI signed in. Frigga login confirmed by user. Verify checkout indexing, selected provider and Planned mode inspection in VS Code. Record actual evidence in docs/CODEZERO_LOG.md.
- Phases 1-7 remain pending per [roadmap](docs/ROADMAP.md).

## Known bugs and blockers

No known skeleton bugs. G0 remains open because CodeZero inspection is unverified.

## Next task

P0-07 Run Code Zero: Show Indexing Status in VS Code. Confirm TaskFlow is indexed, then open CodeZero chat with Codex in Planned mode and use the proposed prompt in [the log](docs/CODEZERO_LOG.md). Verify the response against the checkout before recording it.
