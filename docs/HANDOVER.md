# Handover

## Project and purpose
CatalogPilot turns messy product spreadsheets into accurate, consistent, SEO-friendly catalogues. Initial market: Nigerian gadget retailers and online sellers. Service first; first milestone $1,000 gross revenue.

## State
- Completed and approved: Phase 0, Phase 1. Current: waiting to start Phase 2.
- Repository: https://github.com/Abimbola-01/catalogpilot (public). Local: ~/Projects/catalogpilot
- Phase 1 commit a94aa2e, pushed to branch phase-1-setup (from main f2cc290). Merge into main was pending when this was written: check `git log main`.

## Directory structure
    client/   index.html, vite.config.ts, src/ (main.tsx, App.tsx, App.test.tsx, index.css)
    server/   src/ (index.ts, app.ts, config.ts, errors.ts, app.test.ts)
    shared/   index.d.ts (types only)
    docs/     PRODUCT_SPEC, ROADMAP, PROGRESS, ARCHITECTURE, TESTING, DEPLOYMENT, DECISIONS, HANDOVER
    root      package.json, package-lock.json, tsconfig.base.json, .nvmrc, .env.example, README.md

## Versions and dependencies (exact versions in package-lock.json)
Node 24.18.0, npm 11.16.0, TypeScript 6.0.3.
- client: react and react-dom 19.3.1; dev: vite 8.4.6, @vitejs/plugin-react 6.4.0, tailwindcss and @tailwindcss/vite 4.3.5, vitest 5.1.2, jsdom 31.3.0, @testing-library/react 16.3.3 and dom 10.4.2
- server: express 5.3.0, zod 4.6.7; dev: tsx 4.23.16, vitest 5.1.2, supertest 7.3.2, type packages

## Implemented
Layout with Workspace/About navigation, empty workspace, server status, `GET /api/health`, JSON 404, central error handling, request validation helper, environment validation. No CSV, database, auth or AI.

## Decisions
npm workspaces; Vite proxies `/api` (no CORS package); hash navigation (no router); TypeScript 6, not 7; hosted Supabase later, no Docker; one branch per phase. See DECISIONS.md.

## Files changed in Phase 1
Added: client/, server/, shared/, package.json, package-lock.json, tsconfig.base.json, .nvmrc, .env.example. Updated: README.md, docs/ (not PRODUCT_SPEC or ROADMAP).

## Setup
`nvm use`, `npm ci`, then `npm run dev:server` and `npm run dev:client` in two Terminal windows; open http://localhost:5173. Optional `PORT` variable (.env is not loaded automatically; the Vite proxy expects 3001). No secrets yet.

## Tests (owner's Mac, macOS 12.7.6, 2026-12-27)
`npm run typecheck`, `npm test`, `npm run build`: all passed. 5 tests (2 client, 3 server). Browser checks confirmed by the owner, including "Server unavailable".

## Bugs and limitations
No known bugs. `npm start -w server` untried. No deployment; the `/api` proxy is development only. macOS 12 is out of Apple support.

## Next: Phase 2 (only after the owner says to start)
Check this file against the repository, confirm main contains Phase 1, and branch from main. Then: CSV upload, column mapping and validation. Preserve original data; flag missing or ambiguous values; never invent product details; no AI yet.

## Do not change
Qorvi projects, ~/Projects/catalogpilot-old, Git history. No commit, push or X post without approval.
