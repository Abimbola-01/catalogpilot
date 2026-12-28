# Handover

## Project and purpose
CatalogPilot turns messy product spreadsheets into accurate, consistent, SEO-friendly catalogues. Initial market: Nigerian gadget retailers and online sellers. Service first; first milestone $1,000 gross revenue.

## State
- Completed and approved: Phase 0, Phase 1. Phase 2: verified on the owner's Mac. Check git log for commit and merge status.
- Repository: https://github.com/Abimbola-01/catalogpilot (public). Local: ~/Projects/catalogpilot
- Branch phase-2-csv, from main 7351597. Check `git log` for commit and merge status.

## Directory structure
    client/src/  App.tsx, csv/ (parse.ts, mapping.ts, tests), components/ (Workspace, Upload, Preview, ColumnMapping, test)
    server/src/  unchanged since Phase 1
    shared/      index.d.ts
    samples/     messy-catalogue.csv (made-up data)
    docs/

## Versions and dependencies
Owner's Mac: Node 24.18.0, npm 11.16.0, macOS 12.7.6. TypeScript 6. Added to client: papaparse 5.7, zod 4.6, @types/papaparse (dev). Exact versions in package-lock.json.

## Implemented
Phase 1 layout and `/api/health`. Phase 2: CSV/TSV upload (picker and drop), limits and errors, parsing, separator override, paged preview, warnings, manual column mapping, validation. No database, auth, AI or export.

## Architecture, limits and known limitations
See "CSV import (Phase 2)" in ARCHITECTURE.md. Decisions 7 to 9 in DECISIONS.md are proposed.

## Files changed
Added: client/src/csv/, client/src/components/, samples/. Updated: client/src/App.tsx, App.test.tsx, client/package.json, package-lock.json, README.md, docs/ (ARCHITECTURE, TESTING, PROGRESS, DECISIONS, HANDOVER).

## Setup and tests
`nvm use`, `npm ci`, `npm run dev:server`, `npm run dev:client`. Checks: `npm run typecheck`, `npm test`, `npm run build`. Container results (38 tests passed) are in TESTING.md; the Mac check passed (2026-12-28). No secrets yet.

## Outstanding bugs
Minor: the mapping list says "Column 8 (no name)" where the preview says "Extra column 8". No data affected.

## Next: Phase 3 (only after Phase 2 approval)
Missing-information and duplicate detection. Build on `Catalogue` and `Mapping`; lift them out of Workspace state if another screen needs them. Flag, never delete or merge automatically. No AI yet.

## Do not change
Qorvi projects, ~/Projects/catalogpilot-old, Git history. Original cell values. No commit, push or X post without approval.
