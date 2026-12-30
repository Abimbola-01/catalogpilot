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

## Phase 2 results (2026-12-28, Linux container, Node 22.24.0, not the owner's Mac)
- Typecheck and build: passed. `npm audit`: 0 vulnerabilities.
- Tests: 38 passed (35 client, 3 server).
- Chromium: uploaded, mapped, visited About and returned (mapping kept), loaded a 4.5 MB 5,000-row file, no sideways page scroll at 390 px, no console errors, no file sent to the server.
- Not checked: macOS 12, Node 24, Safari, a real drag from Finder.

## Manual check for Phase 2
Upload `samples/messy-catalogue.csv`. Expect 5 rows, 8 columns and 5 parsing warnings (two "Price" columns, unnamed column 6, one blank row, rows 5 and 7 with the wrong cell count). Map Item, Brand, the first Price and Link to Product name, Brand, Price and Product URL. Expect warnings for the empty name (row 4), empty brand (row 3), "call for price" (row 3), URLs (rows 3, 4, 5) and no currency.

## Phase 2 results on the owner's Mac (2026-12-28, macOS 12.7.6, Node 24.18.0)
- `npm ci` (0 vulnerabilities), typecheck and build: passed. Tests: 38 passed (35 client, 3 server).
- Chrome: drag from Finder, sample warnings, mapping checks, About and back, and image rejection confirmed by the owner.
- Safari not tested.

## Phase 3 results (2026-12-28, Linux container, Node 22.24.0, not the owner's Mac)
- Typecheck and build: passed. `npm audit`: 0 vulnerabilities.
- Tests: 51 passed (48 client, 3 server). Three old row-check tests in `mapping.test.ts` became one; row checks are tested in `quality/`.
- Chromium at 390 px: sample report correct, no sideways page scroll, no page errors. 5,000 rows: report in under 1 s, approving 25 changes under 0.3 s.
- Not checked: macOS 12, Node 24, Safari, wide desktop layout.

## Phase 3 results on the owner's Mac (2026-12-28, macOS 12.7.6, Node 24.18.0)
- First run: `npm ci` (0 vulnerabilities), typecheck, 51 tests and build passed, but React reported a duplicate key in two component tests.
- Cause: Preview and QualityReport shared a key. Fixed, with a regression test (52 tests in the container). Mac re-run passed: typecheck, 52 tests and build, no key warnings. Owner confirmed the browser check passed.

## Manual check for Phase 3
Upload `samples/quality-catalogue.csv` and match every column except Storage capacity (Name, Brand, Model, SKU, Category, Description, Price, Currency, Condition, Warranty, Availability, Link).
Expect: 5 products, 6 missing values, 6 quality issues, 3 products in duplicate candidates (rows 2 and 3 exact; rows 2, 3, 4 same brand and model), 5 suggestions. Approve one, check the original is shown, then undo it.

## Phase 4 results (2026-12-30, Linux container, Node 22, not the owner's Mac)
- Typecheck and build passed. Tests: 80 passed (51 client, 29 server). Providers are mocked.
- Headless Chromium at 390 px, mock provider: generated 2 selected products, no sideways scroll, no console errors.
- Not checked: macOS 12, Node 24, Safari, any real AI service.

## Manual check for Phase 4
Set `AI_PROVIDER=mock`, restart the server, upload `samples/quality-catalogue.csv`, map Name, Description and Price. Select rows 2 and 3, generate, compare, regenerate one. The preview table must not change. Stop the server and generate again: an error appears and earlier suggestions stay.

## Phase 4 results on the owner's Mac (2026-12-30)
- `npm ci` (0 vulnerabilities), typecheck and build: passed. Tests: 80 passed (51 client, 29 server).
- Browser check with the mock provider: passed (owner confirmed).
- Not checked: Safari, any real AI service.

## Phase 5 manual check
Upload `samples/quality-catalogue.csv`, map the name column, edit a title, approve, change it (approval cancels), approve again, download both files and compare.
