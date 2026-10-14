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
- `src/routes/` - one file per route group (`health.ts`, `csv.ts`)
- `src/csv/` - `limits.ts`, `types.ts`, `parseCsv.ts`

## CSV preview flow (Phase 1a)
Browser reads the chosen file as text -> `POST /api/csv/preview` (`Content-Type: text/csv`, raw body) ->
Express `text` body parser enforces the 2 MB limit -> `parseCsvPreview()` (Papa Parse, `header: false`)
-> JSON with headers, counts, first 20 rows and structural issues. The parser is a pure function in
`server/src/csv/parseCsv.ts`, unit-tested without HTTP. Nothing is stored. The client imports only
*types* from `server/src/csv/types.ts` (erased at build time; verified no server code in the bundle).

Client components: `UploadPanel` (file choice, client-side pre-checks, results) and `PreviewTable`.

## Planned (not built)
CSV pipeline -> validation -> cleanup -> AI adapter (server-side, swappable) -> review -> export.
Supabase only from Phase 7.
