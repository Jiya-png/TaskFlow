# TaskFlow

A personal task and project manager planned for React, Express 5 and MongoDB Atlas. Phase 1 provides a connection status page and an Express API with liveness and readiness endpoints.

## Local setup

Use Git and Node.js 22 LTS (22.14 or newer in the 22 series) with npm. From the repository root run

```sh
npm ci
npm run lint
npm run format:check
npm test
npm run build
```

The build writes client/dist. Run npm run test:client or npm run test:server separately for individual suites. Use npm run format to apply Prettier. On Windows use npm.cmd if PowerShell blocks npm.ps1.

## Conventions

Use JavaScript ESM, single quotes and LF. Keep client workflows in client/src/features and API domains in server/src/modules. Controllers handle HTTP, services enforce business rules and models define persistence. Keep one root lockfile and install dependencies in the workspace that uses them.

Tests require no credentials. The first install or test run downloads a MongoDB binary. For local development copy server/.env.example to server/.env and set MONGODB_URI to a development replica set. Run npm run db:sync-indexes to create missing indexes. Existing unrelated indexes are retained. Run npm run dev:server and npm run dev:client in separate terminals and open http://localhost:5173. See the [deployment guide](docs/DEPLOYMENT.md). Keep database credentials out of Git and the client. The local proxy hop count is for direct access only.

Review the [roadmap](docs/ROADMAP.md), [architecture](docs/ARCHITECTURE.md) and [approved decisions](progress.md). Update progress.md after every task and phase. Record verified CodeZero work in [the activity log](docs/CODEZERO_LOG.md).
