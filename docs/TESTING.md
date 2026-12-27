# Testing

Needs Node 24 (`nvm use`). From the project folder:

    npm ci
    npm run dev:server   # Terminal window 1
    npm run dev:client   # Terminal window 2, then open http://localhost:5173

Checks: `npm run typecheck`, `npm test`, `npm run build`.

## Phase 1 results on the owner's Mac (2026-12-27, macOS 12.7.6, Node 24.18.0)
- `npm ci`: passed, 0 vulnerabilities (install-script warnings for esbuild and fsevents).
- Typecheck and build: passed. Tests: 5 passed (2 client, 3 server).
- Browser (screenshot): workspace shows "Server connected".
- Owner confirmed: About page, narrow window, and "Server unavailable" with the backend stopped.

## Earlier Phase 1 results (Linux container with Node 24.24.0, not the owner's Mac)
- Typecheck: passed. Build: passed.
- Tests: 5 passed (2 client, 3 server).
- Health check: answered directly and through the Vite proxy.
- Visual layout and macOS were not checked there.

`npm start -w server` (running the built server) was not tried.
