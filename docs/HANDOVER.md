# Handover

## Project and purpose
CatalogPilot turns messy product spreadsheets into accurate, consistent, SEO-friendly catalogues. Initial market: Nigerian gadget retailers and online sellers. Service first; first milestone $1,000 gross revenue.

## State
- Completed and approved: Phases 0 to 4.
- Phase 4: built on branch phase-4-ai, approved by the owner. Check `git log` for commit and merge status.
- Repository: https://github.com/Abimbola-01/catalogpilot (public). Local: ~/Projects/catalogpilot

## Directory structure
    client/src/  App.tsx, ai/ (facts, api), csv/, quality/, components/
    server/src/  app, config, errors, index, ai/
    shared/      index.d.ts
    samples/  docs/

## Versions and dependencies
Owner's Mac: Node 24.18.0, npm 11.16.0, macOS 12.7.6. TypeScript 6, React 19, Vite 8, Vitest 5, Tailwind 4, Papa Parse 5.7, Zod 4.6, Express 5. No dependencies added in Phase 4.

## Implemented
Upload, preview, mapping, quality report, approvable cleanup, AI suggestions. No database, auth, approval of AI text, or export.

## Decisions and limitations
DECISIONS.md 7 to 18. "AI suggestions (Phase 4)" in ARCHITECTURE.md.

## Files changed
Added: server/src/ai/, client/src/ai/, client/src/components/AiContent(.test).tsx.
Updated: server/src/ (app, config, errors, index, app.test), server/package.json, shared/index.d.ts, QualityReport.tsx, .env.example, README.md, docs/.

## Setup and tests
`nvm use`, `npm ci`, `cp .env.example .env`, `npm run dev:server`, `npm run dev:client`. Checks: `npm run typecheck`, `npm test`, `npm run build`. Container: 80 tests passed. Mac: 80 tests, build and browser check passed. AI settings: DEPLOYMENT.md.

## Outstanding bugs
None known.

## Known limitations
Guard misses claims outside its word lists. Suggestions, approvals and counters are in memory. Real providers untested.

## Next: Phase 5, review, approval and export (only when the owner asks)
- Lift `approvals`, `required` and AI `results` out of their components so an export screen can use them.
- Edit and approve each suggestion; a suggestion with problems cannot be approved without editing and rechecking. Out-of-date suggestions cannot be approved.
- Export with all columns in original order; decide blank rows, extra cells, separator.
- Guard against spreadsheet formula injection (cells starting =, +, -, @), especially in AI text, and show any change.
- Export a validation report.

## Do not change
Qorvi projects, ~/Projects/catalogpilot-old, Git history, uploaded cell values. No commit, push or X post without approval.
