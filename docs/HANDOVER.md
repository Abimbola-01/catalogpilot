# Handover

## Project and purpose
CatalogPilot turns messy product spreadsheets into accurate, consistent, SEO-friendly catalogues. Initial market: Nigerian gadget retailers and online sellers. Service first; first milestone $1,000 gross revenue.

## State
- Phases 0 to 4 approved. Phase 4 is d6874e9 on phase-4-ai; main is at 5c8241c (Phase 3).
- Phase 5: on branch phase-5-review (from phase-4-ai), check `git log` for commit and merge status.
- Repository: https://github.com/Abimbola-01/catalogpilot. Local: ~/Projects/catalogpilot

## Structure, versions, setup
client/src/ (ai, csv, quality, review, components), server/src/, shared/, samples/, docs/. Owner's Mac: Node 24.18.0, npm 11.16.0, macOS 12.7.6. No new dependencies.
`nvm use`, `npm ci`, `cp .env.example .env` (only if no .env), `npm run dev:server`, `npm run dev:client`.

## Implemented
Upload, mapping, quality report, cleanup, AI suggestions, review, approval, CSV export, validation report.
Files added: client/src/review/, components/Review.tsx. Updated: AiContent, QualityReport, README, docs. Decisions: DECISIONS.md.

## Tests
`npm run typecheck`, `npm test`, `npm run build`: passed in container (Node 22), 82 tests. Mac (Node 24): 82 tests, build and browser check passed.

## Limitations
Work is lost on reload, and if the name column is unmatched. No search or filter in review (5 per page). Report counts filled content fields, not AI-written ones separately. Real AI providers untested. No known bugs.

## Next: Phase 6 (scope to be set by the owner)
Suggested: trial with one real seller's catalogue, then fix what slows you down.

## Do not change
Qorvi projects, ~/Projects/catalogpilot-old, Git history, uploaded cell values. No commit, push or X post without approval.
