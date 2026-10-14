# Architecture

## Layout
- `client/` - React 18 + TypeScript + Vite. Talks only to `/api/*`.
- `server/` - Express 5 + TypeScript (CommonJS output). Validates env with Zod at startup.
- npm workspaces: one `npm install` at the root covers both.

## Data flow (Phase 0)
Browser -> `GET /api/health` -> Vite dev proxy -> Express (port 3001) -> JSON `{status, service, timestamp}`.
The proxy means no CORS setup is needed in development.

## Server structure
- `src/app.ts` - builds the Express app (no listening; test-friendly)
- `src/index.ts` - loads `.env`, validates config, starts listening
- `src/config.ts` - Zod-validated environment
- `src/routes/` - one file per route group

## Planned (not built)
CSV pipeline -> validation -> cleanup -> AI adapter (server-side, swappable) -> review -> export.
Supabase only from Phase 7.
