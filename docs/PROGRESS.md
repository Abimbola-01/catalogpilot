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

## Phase 1a - verified on the owner's Mac
Owner's screenshot confirmed: API banner ok, sample uploaded as 16 rows / 10 columns, issues on rows 10 and 15,
`₦585,000` correct, row 10 highlighted, Tailwind styling working. Not yet reported: non-CSV rejection,
stopped-server message, git identity check, and the commit of the "server down" message fix.

## Phase 1b - column mapping: verified in the browser on the owner's Mac (screenshot)
Owner's screenshot of `mapping-test.csv` showed Title = Product name (Suggested), Brand Name = Brand (Check this),
Cost Price = ignored, Selling Price = Selling price (Suggested). Phone Storage and Mystery rows were out of frame.
Owner's git user.name is set correctly. Still unreported: `npm test` count on the Mac for 1b, the non-CSV and
stopped-server checks, whether the "server down" message fix was committed, and the stray `~/catalogpilot` folder.

Original 1b sandbox notes:
Verified in the assistant's sandbox (Node 24.21.0, npm 11.21.0): 43 tests pass, typecheck and build pass;
real servers via the Vite proxy returned the expected suggestions for the sample headers and for the cost-price
safety case; no server code in the browser bundle. NOT tested: the mapping screen in a real browser.

## Phase 1c - data check: VERIFIED on the owner's Mac (Phase 1 complete)
Owner's results: `npm test` 65/65 passed on the Mac (paths under Projects), typecheck and build passed, screenshot showed
Ready 12 / Need review 2 / Blocked 2 with rows 5, 7, 10 and 15 listed. Owner reports it is committed and pushed.

Original 1c sandbox notes:
Verified in the assistant's sandbox (Node 24.21.0, npm 11.21.0): 65 tests pass, typecheck and build pass; real servers
via the Vite proxy returned Ready 12 / Review 2 / Blocked 2 for the sample file; bad mapping rejected with 400; no
server code in the browser bundle. Three of my own tests initially failed because of bad test data (unquoted comma
in a price, a fully blank row); the code was right and the tests were corrected. NOT tested: the Data check screen
in a real browser.

## Phase 2a - catalogue review: VERIFIED on the owner's Mac
Owner's results: `npm test` 82/82 passed, typecheck and build passed, screenshot of section 4 matched the expected values
(14 rows reviewed / 2 skipped, Condition 1, Storage 4, Warranty 4, Description 5, Model number note, Brand spelling groups).
The rest of the spelling groups and `review-test.csv` were not in frame. The owner's `git commit` output was cut off after
"up to date with origin/main"; whether the 2a commit exists should be confirmed with `git log --oneline -3`.

Original 2a sandbox notes:
Scope: missing-field flags, same-value-different-spelling groups, values in use, unrecognised condition wording, extra
spaces. Flags only; nothing is changed.
Verified in the assistant's sandbox (Node 24.21.0, npm 11.21.0): 82 tests pass (17 new), typecheck and build pass; real
servers via the Vite proxy returned the expected findings for both sample files; the review view was rendered to HTML with
real data and 14 checks passed; no server code in the browser bundle. One real issue was found and fixed: ties between
equally common spellings were ordered with a locale-dependent sort; now first-appearance order. NOT tested: the review
screen in a real browser.

## Phase 2b - possible duplicates: VERIFIED on the owner's Mac (committed as 3eeb33f)
Owner's screenshot showed "11 rows compared", "4 groups of possible duplicates (8 rows)", Same title rows 2 and 4 with the price note,
Very likely Same SKU rows 11 and 12, Possible rows 5 and 6 with condition and price notes, Possible Similar titles for the Anker
charger, and highlighted differing cells. The 8 grouped rows mean rows 3, 7 and 8 were correctly left out. The owner's `npm test`
output for 2b was not pasted (the commit exists and the feature behaves correctly).

Original 2b sandbox notes:
Scope: groups of rows that might be the same product, with reasons, notes (different conditions or prices) and highlighted
differences. Flags only; nothing is merged or deleted.
Verified in the assistant's sandbox (Node 24.21.0, npm 11.21.0): 106 tests pass (24 new), typecheck and build pass; real
servers via the Vite proxy returned the expected four groups for `duplicates-test.csv`; the screen was rendered to HTML with
real data and 15 checks passed; no server code in the browser bundle. Two of my own tests failed first because of my test
data/expectations (an unquoted comma; a price note I forgot); the code was right. NOT tested: the screen in a real browser.

## Phase 2c - optional tidy-ups (preview only): VERIFIED on the owner's Mac
Owner's screenshot showed all four spelling fixes ticked, "4 cells in 2 rows would change", row 3 (apple to Apple, phones to Phones,
128gb to 128GB) and row 5 (SAMSUNG to Samsung), with condition never offered. The owner's `npm test` output and commit for 2c were
not reported.

Original 2c sandbox notes:
Scope: extra-space fixes and make-the-same-value-match fixes for product name, brand, category, storage and description. Nothing
ticked by default, every change previewed before/after, the file never modified, risky fields (price, model, SKU, condition,
warranty, stock) rejected by the server.
Verified in the assistant's sandbox (Node 24.21.0, npm 11.21.0): 130 tests pass (24 new), typecheck and build pass; real servers via
the Vite proxy returned the expected suggestions and previews, rejected `spaces=price` and an unknown fix with 400, and changed
nothing when nothing was chosen; the screen was rendered to HTML with real data and 19 checks passed; no server code in the browser
bundle. My first render check run showed 5 FAILs caused by my own tag-stripping (it inserted and collapsed spaces); the second run
used a faithful extraction. NOT tested: the screen in a real browser.

## Phase 3a - draft content writer with fact safeguards: VERIFIED on the owner's Mac
Owner's screenshot (row 18, MacBook Air M1 13in) showed the template label, "Edited by you" with "Reset to the original draft", the
warnings "6.7inch is not in your data" and the stock/delivery promise, counters 45/60 and 103/155, and the owner's data beside the draft.
It also showed the template repeating the condition in the meta description ("(UK used). UK used."); fixed in Phase 4's zip with a test.
The owner's `npm test` output and commit for 3a were not reported.

Original 3a sandbox notes:
Scope: provider interface, default template writer (no AI), Anthropic adapter, safeguards, privacy redaction, cost caps, editable
drafts with re-checking. No approval or export yet (Phase 4).
Verified in the assistant's sandbox (Node 24.21.0, npm 11.21.0): 190 tests pass, typecheck and build pass; real servers via the Vite
proxy returned template drafts with no flags and flagged a deliberately careless edit; the screen was rendered with real drafts and 12
checks passed; AI mode refuses to start without a key and never printed a secret; a FAKE key sent to the real Anthropic endpoint was
rejected and shown as a clear 502 without leaking the key; no provider or key code in the browser bundle.
NOT verified: a successful AI answer (needs the owner's key, Phase 3b), the screen in a real browser. Several of my own tests failed
first because of test mistakes (a shared "Brand new" sample text, a wrong expected string); the code was right each time.

## Phase 4 - approval, export and validation report: VERIFIED (the owner confirmed it works; the test output and screenshots were not pasted)
Scope: approve/reject per draft (edits remove approval), tidy choices and drafts lifted into one place, `POST /api/export`, catalogue CSV with
original columns untouched plus cp_ columns, row-by-row validation report CSV, formula protection, UTF-8 BOM, export screen.
Verified in the assistant's sandbox (Node 24.21.0, npm 11.21.0): 216 tests pass (the async-describe tests were confirmed to run and a wrong
expectation was confirmed to fail), typecheck and build pass; the screens were rendered with real data and 14 checks passed; the exported
files were read with Python's separate CSV reader: all 10 original columns identical, the 14 exportable rows preserved exactly, every row the
same width, both files start with the byte-order mark; a full round trip over real HTTP (write drafts, approve, export; an approved draft with
an invented claim is flagged; incomplete approvals and a review of a shifted row get 400; other routes still stop at 100 KB); no export code in
the browser bundle. NOT verified: the screens and the downloads in a real browser, and opening the files in the owner's Excel/Numbers.
Known limits: decisions live only in the browser (refresh loses them); the file is always comma-separated; blank rows are dropped.

## Phase 5 - paid-service workflow: code and documents VERIFIED on the owner's Mac; timed dry run, outreach and Excel/Numbers check still open
Code part (delivered earlier in catalogpilot-phase5.zip; the owner has not yet reported applying it or running `npm test`):
- Delivery note: `POST /api/export` also returns `deliveryNote`, a ready-to-send customer message built only from the export summary, with optional
  customer, sender, package and feedback-link fields; the export screen has the four inputs, a read-only box and a Copy button.
- Sample deliverable: `npm run sample` runs the REAL export code on the synthetic `sample-data/messy-gadgets.csv` and writes `sample-output/`; a test fails
  if the committed files drift from what the code produces.
- `customer-jobs/` is git-ignored and a test guards it.

Service-delivery part (documents, templates and a helper script; written in the assistant's sandbox):
- Two test offers, set in ONE file, `docs/PACKAGES.md`: Nigeria Catalogue Cleanup (up to 100 products, test price range 50,000 to 100,000 naira) and
  International Catalogue Cleanup (up to 200 products, test price range $149 to $249). These are test prices, not proven market prices.
- `docs/SERVICE_PLAYBOOK.md` (what is and is not sold, before-you-sell checklist, workflow and statuses, runbook with a blank "measured minutes" column,
  writing standard, delivery QA, learning rules, metrics, limits of the tool), `docs/PRICING_TEST.md` (evidence levels, price test cells, price floor,
  adjustment rules), `docs/OUTREACH_PLAN.md`, `docs/templates/` (outreach, intake checklist, internal job checklist, quote and simple terms, delivery and
  follow-up messages, feedback form, header-only trackers for prospects, jobs, evidence and a per-job time log), `docs/demo/` (demonstration report and
  sample-project guide).
- `scripts/new-job.sh` (`npm run new-job -- <short-name> ng|intl`) creates a private job folder and tracker files inside `customer-jobs/` and refuses to run
  if Git does not ignore that folder.
- `server/src/privacyGuard.test.ts` (6 tests): no emails except example domains, no Nigerian mobile numbers, tracker templates are headers only, no prices
  in the templates, the service documents exist.
- The sample deliverable's package name was changed from "Starter (up to 50 products)" to "Nigeria Catalogue Cleanup (up to 100 products)" in
  `generateSample.ts` and `sample-output/messy-gadgets/delivery-note.txt`, and the export-screen hint text was updated to match.
Sandbox checks actually run: the new `privacyGuard.test.ts` ran alone and passed (6 of 6), and was shown to fail when a fake email and phone number were
added; `new-job.sh` was run in a temporary Git repo (bad name, no name, success, duplicate folder and unignored-folder cases behaved as intended, and
`git status` showed nothing from `customer-jobs/`). NOT run in the sandbox: the full test suite, typecheck and build (the full repository was not in the zip),
so the package-name change and the 230 earlier tests are unconfirmed here. NOT verified: everything on the owner's Mac, the export screen in a browser,
opening exports in Excel or Numbers, and any real timing. The demonstration report's numbers were copied by hand from `sample-output/` and are not
checked by a test.
Verified by the owner on the Mac (2026-11-19 session): `npm test` 236 passed in 26 files, `npm run typecheck` and `npm run build` clean, committed and pushed
as 581252d; in the browser the export screen's package hint reads "for example Nigeria Catalogue Cleanup, up to 100 products" and the delivery note and
Copy button work. The stray ~/catalogpilot clone has a clean tree and is only behind origin (no unpushed work); not deleted. NOT yet verified: both
exported CSVs opening in Excel, Numbers or Google Sheets.
Still to do for Phase 5: the owner applies and checks this delivery, does the TIMED DRY RUN (`docs/demo/README.md`), and fills `[NG_TURNAROUND]` and
`[INTL_TURNAROUND]` in `docs/PACKAGES.md` from measured time. Until Phase 3b, text is hand-edited from template drafts, and that time must be priced in.

## Lessons
- Do not paste `# comments` after commands in zsh; they break the command.
- Initial Node 18 assumption was wrong for this machine (see DECISIONS D1).

## Blockers
- None.

## Next step
1. Owner opens both exported CSVs in Excel, Numbers or Google Sheets and reports what they see.
2. Owner does the timed dry run on the sample file and reports the minutes per step.
3. Outreach in parallel (no code needed): about 5 personalised messages per working day, free 10-product samples (`docs/OUTREACH_PLAN.md`).
4. Phase 3b when the owner has a key, a provider spending limit and a USD-capable card: live AI test on 1 or 2 products.
