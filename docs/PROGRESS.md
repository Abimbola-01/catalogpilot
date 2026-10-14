# Progress

## Phase 0 - Foundation: VERIFIED on owner's machine (MacBook Air 2017, macOS 10.15.7)
Confirmed by the owner:
- Repository is `Abimbola-01/catalogpilot` (remote checked; not a Qorvi repo)
- Node v24.18.0 (nvm) and npm 11.16.0 run correctly
- `npm install` (209 packages), `npm test` (5/5 pass), `npm run typecheck`, `npm run build` all passed
- Dev server and client ran; `curl /api/health` and the browser page showed status ok

Verified in the assistant's sandbox only (owner to confirm on the Mac):
- Vitest 4.1.11 + @types/node 24 upgrade: 0 audit findings; tests, typecheck and build pass (Node 24.21.0, npm 11.21.0)

## Phase 1a - CSV upload and preview: BUILT, awaiting verification on the owner's Mac
Verified in the assistant's sandbox (Node 24.21.0, npm 11.21.0, Linux):
- `npm test`: 25 tests passed. Typecheck and build passed.
- Real servers: sample CSV through the Vite proxy returned 16 rows, 10 columns, issues on rows 10 and 15;
  415, 400 and 413 cases behaved correctly; no server code in the browser bundle.
- NOT tested: the upload screen in a real browser. Owner must run the manual steps in `docs/TESTING.md`.
- `npm audit` now reports 7 dev-tooling findings from Tailwind 3 (DECISIONS R3, accepted for now).

Owner's Mac, Phase 1a: `npm test` 25/25 passed; commit e974087 pushed. Browser screenshot showed Tailwind styling
working. It also showed raw "HTTP 500" messages when the API server was not running (Vite proxy behaviour);
fixed by mapping empty 5xx responses to a clear "server not running" message. Awaiting browser re-check.

## Lessons
- Do not paste `# comments` after commands in zsh; they break the command.
- Initial Node 18 assumption was wrong for this machine (see DECISIONS D1).

## Blockers
- None.

## Next step
1. Owner applies the Phase 1a zip, runs the checks and the manual browser steps, then commits.
2. Phase 1b: column mapping (map CSV columns to CatalogPilot fields).
3. Phase 1c: validation report (missing and invalid values, with original data untouched).
3. In parallel: begin customer outreach to Nigerian gadget sellers (no code needed).
