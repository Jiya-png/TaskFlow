# Phase 1 verification

The hosted checks remain open. Store secrets in provider settings. Never commit a database URI or a probe credential.

Use [the Render Blueprint](../render.yaml) from the repository root to create the free API service. Render supplies PORT. Enter MONGODB_URI, ALLOWED_ORIGINS and TRUST_PROXY_HOPS in Render. If the frontend origin is still pending, use `https://pending.invalid` to keep browser writes disabled until the actual origin is assigned. Set TRUST_PROXY_HOPS to 0 for initial measurement.

1. Provision an Atlas database named taskflow with a dedicated application user. Configure network access for the API service. Use a separate development database.
2. Create the Render Node service from the repository root. Build with `npm ci --omit=dev`. Start with `npm run db:sync-indexes && npm start -w server`. Health path is `/api/v1/health`. Use Node 22.14 or newer in the 22 series.
3. Create the Vercel project with root `client`, Vite build and output `dist`. Copy `client/vercel.example.json` to `client/vercel.json` and replace the placeholder origin with the assigned HTTPS Render origin before deploying. Preserve API rewrite order.
4. Set Render environment values from server/.env.example with production mode, the Atlas URI, the exact Vercel HTTPS origin without trailing slash, the service port and info logging. Start with forwarding disabled (0) for measurement only. Check the logs for the request ID and client IP from a known real request through Vercel. Verify the actual proxy chain before setting TRUST_PROXY_HOPS and add a regression test with the observed topology.
5. Confirm both health URLs through the frontend origin. Readiness must return HTTP 200 and status ready. Check direct navigation to a client path returns HTML.
6. During controlled verification only, use a temporary restricted probe with a disposable cookie to confirm the production cookie attributes, browser round trip, exact Origin and X-Requested-With forwarding. Remove it and confirm 404 afterward. The local automated probe is test-only and unavailable on the deployed API.
7. After idle, time a first request and a warm request through Vercel. Verify the waking message after three seconds and the one-minute client timeout. Record status, duration and any proxy timeout. Resolve failures before Phase 2. A subdomain fallback would require reviewing CORS and credentials first.

Record the deployed URLs, redacted verification outcomes and dates in progress.md. Do not record raw cookies or client IPs.
