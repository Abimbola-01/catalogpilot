# Handover

## Project
CatalogPilot turns messy product spreadsheets into accurate, consistent, SEO-friendly catalogues for Nigerian gadget sellers. Service first; first milestone $1,000 gross revenue.
Repository: https://github.com/Abimbola-01/catalogpilot. Local: ~/Projects/catalogpilot

## State
- Phases 0-5 merged into main (e2efa81).
- Phase 6 (paid service workflow): patch for branch phase-6-service, Mac checks passed. Check `git log`.

## Structure, stack, setup
client/src (ai, csv, quality, review, jobs, components), server/src, shared, samples, docs. React, TypeScript, Vite, Tailwind, Express, Zod, Papa Parse; no new dependencies. Owner's Mac: macOS 12.7.6, Node 24.18.0, npm 11.16.0.
`nvm use`, `npm ci`, `cp .env.example .env` (only if missing), `npm run dev:server`, `npm run dev:client`.

## Phase 6 changes
New: client/src/jobs/ (job.ts, job.test.ts), components/JobPanel.tsx, docs/SERVICE.md, samples/demo-*. Changed: components/Workspace.tsx, README.md, docs/PROGRESS.md, this file.
Decisions: the job sheet holds no product data and is kept in browser storage; one job at a time, archived by downloading its record; no accounts.

## Tests
`npm run typecheck`, `npm test`, `npm run build`: passed in a container (Node 22), 84 tests. Passed on the Mac (Node 24), including the seven-step browser check.

## Limitations and bugs
Review edits are lost on reload. No search in review. Real AI providers untested. Checklist is ticked by hand and is not linked to the uploaded file, so start a New job before each upload. No known bugs.

## Next: Phase 7
Contact 30 sellers using docs/SERVICE.md, run paid pilots, record real metrics, then fix only what slowed delivery. No customers or revenue yet.

## Do not change
Qorvi projects, ~/Projects/catalogpilot-old, Git history, uploaded cell values. No commit, push or X post without approval.
