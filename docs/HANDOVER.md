# Handover

## Project and purpose
CatalogPilot turns messy product spreadsheets into accurate, consistent, SEO-friendly catalogues. Initial market: Nigerian gadget retailers and online sellers. Service first; first milestone $1,000 gross revenue.

## State
- Completed and approved: Phases 0, 1, 2, 3 (Phase 2 is d05c59d on main).
- Phase 3: approved for commit and push. Merge into main is a separate step; check `git log`.
- Repository: https://github.com/Abimbola-01/catalogpilot (public). Local: ~/Projects/catalogpilot
- Branch: phase-3-quality, from main d05c59d. Check `git log` for commit and merge status.

## Directory structure
    client/src/  App.tsx, csv/ (parse, mapping), quality/ (analyse, duplicates, cleanup, text), components/ (Workspace, Upload, Preview, ColumnMapping, QualityReport, Cleanup)
    server/src/  unchanged since Phase 1
    shared/      index.d.ts
    samples/     messy-catalogue.csv, quality-catalogue.csv (made-up data)
    docs/

## Versions and dependencies
Owner's Mac: Node 24.18.0, npm 11.16.0, macOS 12.7.6. TypeScript 6, React 19, Vite 8, Vitest 5, Tailwind 4, Papa Parse 5.7, Zod 4.6. No dependencies added in Phase 3. Exact versions in package-lock.json.

## Implemented
Upload, preview, column mapping (Phase 2). Phase 3: required/optional fields, missing information, quality rules, duplicate candidates, approvable cleanup with undo, quality report. No database, auth, AI or export.

## Decisions and limitations
DECISIONS.md 7 to 13 (proposed). "Catalogue quality (Phase 3)" in ARCHITECTURE.md.

## Files changed
Added: client/src/quality/, components/QualityReport(.test).tsx, components/Cleanup.tsx, samples/quality-catalogue.csv.
Updated: csv/mapping(.test).ts, csv/parse.ts, components/ (ColumnMapping, Preview, Workspace, Workspace.test), README.md, docs/ (ARCHITECTURE, TESTING, PROGRESS, DECISIONS, HANDOVER).

## Setup and tests
`nvm use`, `npm ci`, `npm run dev:server`, `npm run dev:client`. Checks: `npm run typecheck`, `npm test`, `npm run build`. Container: 52 tests passed (Node 22). Mac (Node 24): 52 tests, build and browser check passed. No secrets yet.

## Outstanding bugs
None known.

## Next: Phase 4 (after Phase 3 is merged and the owner asks to start): review, approval and export
- Lift `approvals` and `required` out of QualityReport so an export screen can use them.
- Export `applyChanges(catalogue, approvals)`: all columns, original order. Decide how to treat blank rows, extra cells and the separator.
- Guard against spreadsheet formula injection (cells starting =, +, -, @) and make any such change visible.
- Allow manual edits to flagged values, kept separate from the original like approvals.
- Export a validation report. Require explicit approval before export.
- No AI yet (Phase 5).

## Do not change
Qorvi projects, ~/Projects/catalogpilot-old, Git history. Uploaded cell values. No commit, push or X post without approval.
