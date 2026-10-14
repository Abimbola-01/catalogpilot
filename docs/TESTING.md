# Testing

## Automated (run from the repository root)
```bash
npm test            # server: Vitest + Supertest
npm run typecheck   # server and client
npm run build       # server and client
```

Current tests (`server/src/health.test.ts`): health returns ok, no `x-powered-by` header,
unknown API route returns JSON 404, config defaults, invalid PORT rejected.

## Manual (Phase 0)
1. `npm run dev:server` in one terminal tab; expect "CatalogPilot API listening on http://localhost:3001".
2. `npm run dev:client` in a second tab; expect a Local URL of http://localhost:5173/.
3. `curl http://localhost:3001/api/health` returns JSON with `"status":"ok"`.
4. Browser at http://localhost:5173 shows "API status: ok (catalogpilot-api)".
5. Stop the server (Ctrl+C), refresh the page: it should show "API unreachable".
