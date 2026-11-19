# Decisions

## D1 - Node 24 (via nvm) for local development
- **Original plan:** Node 18.20.8, on the assumption that Node 20+ does not support macOS 10.15.
- **What happened:** the owner's Mac (macOS 10.15.7) already ran Node 24.18.0 (installed via nvm) with
  npm 11.16.0. Node executed code, and `npm install`, tests, typecheck, build and both dev servers all
  worked. The Node 18 pin was too cautious, so it was dropped. Official support tables may still list a
  higher macOS minimum; this works in practice on this machine. If a future Node upgrade fails on this
  Mac, fall back to the last version that worked (24.18.0) and re-check.
- **Benefit:** Node 18 is end-of-life; Node 24 is a supported LTS line.

## D2 - Dependency versions
Vite 6.4.4, Vitest 4.1.11, Express 5.3.0, Zod 4.6.7, React 18.3.1, TypeScript 5.9.3 (pure-JS compiler;
TypeScript 7.x was avoided as an unverified compatibility risk), tsx 4.23.15, @types/node 24.x.
Versions are pinned exactly. Vite 7 needs Node 20.19+ and is now possible but not required; upgrade
deliberately, not as a side effect.

## D3 - Tailwind CSS 3.4.19 (added in Phase 1a)
Chosen over Tailwind 4 because 3.x is pure JavaScript, while 4.x ships native Rust binaries
(oxide, lightningcss) whose behaviour on macOS 10.15 could not be verified. Upgrade later as a
deliberate, separately tested change. See R3.

## D4 - npm workspaces, no extra tooling
One install, no Docker, no monorepo tool.

## D5 - Vite dev proxy instead of CORS
Avoids CORS config in development. Production CORS/hosting decided in Phase 6.

## D6 - CommonJS server output
Avoids ESM import-extension friction for a beginner; revisit if a dependency forces ESM.

## R1 - native build tools on macOS 10.15 (RESOLVED)
esbuild (Vite, tsx) and rollup use prebuilt native binaries. Confirmed working on the owner's Mac:
test, typecheck, build and both dev servers ran. Only an npm 11 `allow-scripts` notice for esbuild's
install script appeared; it is harmless, and `npm approve-scripts` is not needed.

## R2 - npm audit findings in Vitest 3 tooling (RESOLVED 2026-10-14)
Vitest 3.2.7 carried 3 audit findings (dev tooling only). Upgrading to Vitest 4.1.11 on Node 24 with
npm 11 gives 0 vulnerabilities and all tests pass (verified in the assistant's sandbox; owner to confirm
on the Mac). `npm audit fix --force` must NOT be used: it downgrades Vitest.
Note: npm 10.9.7 crashed on this upgrade (internal "edgesOut" error); use npm 11.

## D7 - CSV sent as a raw `text/csv` body, not multipart (Phase 1a)
Files are capped at 2 MB, so the browser reads the file as text and POSTs it. This avoids a multipart
dependency and keeps validation simple. Revisit if we need larger files, binary formats (xlsx) or streaming.

## D8 - Upload limits (Phase 1a)
2 MB, 5,000 product rows, 50 columns, 20-row preview, 100 issues returned (all counted). Enforced on the
server; mirrored in the client for quick feedback. Chosen for typical small-seller catalogues; adjust with evidence.

## D9 - The parser never alters data (Phase 1a)
Cells are returned exactly as uploaded: no trimming or case changes. Only trailing line breaks at the very
end of the file and a leading BOM are removed, because they are never data. Row numbers match a spreadsheet
(header = row 1; blank rows are skipped but still counted).

## R3 - npm audit findings from Tailwind 3 build tooling (OPEN, accepted for now, found 2026-10-14)
After adding Tailwind 3.4.19, `npm audit` reports 7 findings (2 moderate, 5 high) in transitive build-time
packages: `braces` (deeply nested glob patterns can exhaust the stack) and `postcss-selector-parser`
(slow on pathological selectors). Scope: development/build tooling that processes our own source files; not
shipped to browsers or used by the running server. No patched `braces` was available per npm's report; the
offered fix is a jump to Tailwind 4 (see D3). Do NOT run `npm audit fix --force`.
Mitigation: only build code you trust. Re-check before Phase 6 deployment, and test Tailwind 4 then.

## Future note - CSV formula injection (Phase 4)
When exporting CSV, cells starting with `=`, `+`, `-` or `@` can run as formulas in Excel. Phase 4 must
neutralise these on export without silently altering legitimate values; decide the exact rule then.

## D10 - Column suggestions are deterministic rules, not AI (Phase 1b)
Header matching uses exact names first, then curated partial terms; longer partial matches win; generic words
("name", "product", "item", "type", "code") only count when they are the whole header. Reasons: predictable,
free, testable, and no data leaves the server. AI can be considered later only if real files defeat the rules.

## D11 - Never suggest a cost-like column as the selling price (Phase 1b)
Headers containing cost, wholesale, purchase, buying, supplier, discount, compare or margin are blocked from the
price field. Mixing up cost and selling price silently would break the "never change prices" rule. The person can
still map such a column manually, since they are in control.

## D12 - Suggestion engine lives on the server, sends headers only (Phase 1b)
One implementation (unit-tested) instead of duplicating rules in the browser. Only header text is sent, never rows.
The mapping is client-state only for now; Phase 1c re-validates it server-side.

## D13 - Phase 1c scope follows the build order (Phase 1c)
1c validates whether a row is usable: product name present, price present and a clear amount, misaligned rows,
repeated SKU. Near-duplicate detection, broader missing-field warnings (brand, condition, warranty) and
inconsistent-spelling detection are Phase 2 per the roadmap, so they are not built yet.

## D14 - Mapping travels in the query string, CSV in the body (Phase 1c)
Reuses the existing `text/csv` body parser and its 2 MB limit instead of a larger JSON limit with escaped CSV.
The server parses and re-validates the mapping itself (browser checks are convenience only).

## D15 - Price reading is for checking only (Phase 1c)
Accepts 585000, 585,000, ₦585,000, N585,000, NGN 585,000 and decimals with up to 2 places. Comma groups must be
3 digits. Anything ambiguous (1.150.000, 12,50, 100k, negatives) is flagged for a person, never interpreted.
Rows that are entirely blank are skipped, as in the upload preview.

## D16 - Catalogue review is separate from the data check (Phase 2a)
The data check (1c) answers "is this row usable?". The review (2a) answers "how consistent and complete is the
catalogue?". Mixing them would bury real blockers under many optional notes (a blank storage cell is normal for
accessories). Brand, category and condition are marked "Review"; the rest are "Note".

## D17 - The review reports; it never decides or merges (Phase 2a)
Spelling groups only combine values that differ by capitalisation or spacing. "new" and "Brand new", or "Phone" and
"Phones", are NOT declared equal; they appear side by side under "Values you use" for a person to judge. Unrecognised
condition wording is listed, not rejected. This protects the rule that condition, model, storage, warranty and prices
are never silently changed. Ties in counts keep first-appearance order (no locale-dependent sorting).

## D18 - Pure view components for checking (Phase 2a)
`ReviewReportView` is a pure display of a report. It was rendered to HTML in the sandbox with real report data to check
the screen without a browser. This is a smoke check, not a replacement for the owner's browser verification.

## D19 - What makes two rows different products (Phase 2b)
Brand, model number and storage are hard conflicts: if both rows have a value and it differs (ignoring capitalisation and
punctuation), they are never grouped (unless they share a SKU). An empty value is unknown, not different. Titles whose
number-containing words conflict (13 vs 12, 128GB vs 256GB) are never grouped; one being a subset of the other is allowed
("A14 4/64GB" vs "A14 64GB"). Different condition wording only caps the group at "Possible" and adds a note, because
"new" and "Brand new" are common spellings of one thing, but "Brand new" and "UK used" may be different listings.

## D20 - Candidate finding is cheap, judging is strict (Phase 2b)
Comparing all pairs of 5,000 rows is 12.5 million comparisons. Instead: identical titles, identical SKUs and pairs sharing
two or more uncommon words (words in more than 100 rows are ignored) become candidates; each is then judged by the rules in
D19. Safety caps (40-row full pairing, 400,000 candidate pairs) keep worst cases fast; when a cap is hit the report says it
may be incomplete.

## D21 - A group is as confident as its weakest link (Phase 2b)
Rows are connected into groups with union-find. Because chains can link rows that are not themselves similar, a group's
confidence is the lowest confidence among the links that formed it.

## D22 - No keep/delete decisions yet (Phase 2b)
The screen only shows groups. Recording which row to keep belongs to the review-and-approval workflow (Phase 4), so no
merge, delete or "keep this one" controls exist, and the original rows are never altered.

## D23 - Only text-presentation fields can be tidied (Phase 2c)
Product name, brand, category, storage and description. SKU, model number, price, condition, warranty and stock are never
offered, and the server rejects them with 400 even if a request asks. "Condition" and "model" differences are shown in the
review for a person to judge, because changing them could change a product fact (for example model "SM-A145F" or "UK used").

## D24 - Spelling fixes only reuse the person's own spelling (Phase 2c)
The proposed target is the most-used spelling in the file (first seen if tied) and the person accepts or ignores each fix.
Nothing is ticked by default and CatalogPilot never invents a new spelling or guesses between different words ("Phone" vs
"Phones" are not grouped). A custom-target choice can be added if sellers ask for it.

## D25 - Preview first; the file is never modified (Phase 2c)
Tidy-ups are previewed as before/after with row, column and reason. The server owns the apply logic so the Phase 4 export
can reuse it. Selections live only in the browser until the export exists, which the screen says plainly.

## D26 - The default writer is a template, not AI (Phase 3a)
The build order asks for a replaceable provider. With no key and no decision on cost yet, the default `template` provider writes
plain drafts from the seller's fields only, labelled "Template draft (no AI)". It lets the whole workflow (generate, check, edit)
be built and demonstrated honestly, and it stays useful as a free fallback. It does not guess capitalisation, so "apple IPHONE 13"
stays as written; applying accepted tidy-ups before writing is a Phase 4 concern.

## D27 - Safeguards compare text with the seller's data (Phase 3a)
Numbers (with units), model-like tokens, prices, condition, warranty, stock/delivery promises and unverifiable claims are flagged
when they are not backed by the data. Bare numbers 1 to 10 and ordinals are ignored to limit noise. Limits are stated: an invented
word (for example a product edition name) can slip through, and "no flags" never means "true". A person must approve every draft
(Phase 4). The same checks run on human edits, so a person cannot accidentally introduce an unsupported claim without a warning.

## D28 - Data minimisation for AI providers (Phase 3a)
Providers receive only eight text fields; price, stock and SKU stay on the server; phone numbers, emails and links are removed
(twice: in the route and again inside the adapter, so a future caller cannot bypass it). Spreadsheet values are described to the
model as untrusted data, and the answer is validated and fact-checked, so a malicious product name cannot change what is approved.

## D29 - Cost protection (Phase 3a)
10 products per request (configurable to 25) and a daily cap (default 200) that applies only to AI providers and is counted in
memory (it resets when the server restarts). Real spend control is the provider's own dashboard limit. Server-side per-customer
limits come with accounts in Phase 8.

## D30 - Anthropic adapter uses fetch, no SDK, and is untested live (Phase 3a)
It was written from the public Messages API description and verified only with a stubbed fetch, plus one real request with a fake
key to the real endpoint, which was rejected and handled correctly. A successful AI answer has not been seen yet. Phase 3b is the
first live test with the owner's real key, starting with one or two products.

## D31 - /api/content/check trusts the facts the browser sends back (Phase 3a)
It is a quality check for the person's own edits, not a security boundary: sending false facts only weakens that person's own
warnings. Nothing is stored or authorised by it.

## D32 - Approval is explicit, per product, and invalidated by edits (Phase 4)
Nothing generated is exported unless a person approved it. Any edit sets the draft back to "Not reviewed" so approved text is exactly what
was read. A draft with automatic warnings needs "Approve anyway (I have checked the warnings)". Bulk approval exists only for drafts with
no warnings, asks for confirmation and says the checks do not prove truth. Rejected and not-reviewed drafts export with blank generated columns.

## D33 - The export never rewrites the seller's data (Phase 4)
Original columns are exported exactly as uploaded; everything CatalogPilot adds is in clearly named `cp_` columns (status, approved text,
checks, and one `cp_tidied_<field>` column per field with accepted tidy-ups). Rows whose cells may be shifted are left out because their
cells cannot be placed safely; each is an error in the report. Rows with no product name are exported as "blocked" without content.
The file is always comma-separated (even if the upload used semicolons) and fully quoted where needed; blank rows are not kept.

## D34 - Spreadsheet formula protection (Phase 4)
Cells starting with = + - @ tab or CR can be run as formulas when a CSV is opened in Excel or Sheets. Text CatalogPilot writes (generated
columns, tidied columns, the report) gets a leading apostrophe in that case. The seller's own cells are never altered (that would
silently change data); those that look risky (except plain negative numbers) are listed in the report as "Excel safety" warnings.

## D35 - UTF-8 with a byte-order mark and CRLF line ends (Phase 4)
Excel on older Macs and Windows misreads UTF-8 CSV without a mark and shows the naira sign as garbage. Both files start with the mark.
The same files read correctly in Python's separate CSV reader (checked), Numbers and Google Sheets.

## D36 - The server re-checks and derives the facts itself (Phase 4)
At export the server rebuilds each approved row's facts from the file and re-runs the safeguards, so `cp_checks` and the report reflect
the file's own data, not facts sent by the browser. Approved text that is incomplete, and reviews for rows that cannot have content,
are refused with 400. Warnings remaining on approved text are exported (the person approved knowingly) and listed in the report.

## D37 - The export request is JSON with its own size limit (Phase 4)
It must carry the file plus approved text, so it has a 16 MB parser mounted before the app-wide 100 KB one. A test confirms every other
route still stops at 100 KB.

## D38 - Decisions live in the browser only (Phase 4)
Drafts, approvals and tidy choices are React state in the page. Refreshing or changing the mapping clears them. That is acceptable for a
single working session with the owner present; saved projects come with Supabase persistence in Phase 7, driven by real usage.

## Phase 5 decisions (renumber to follow the existing list if you prefer)

**D-P5-1 Service-first, manual delivery.** Run paid clean-ups by hand with the tool. No billing system, website checkout or subscriptions until willingness to pay is shown. Reversible: nothing is built that depends on it.

**D-P5-2 Two test offers, one settings file.** Nigeria (up to 100 products, 50,000 to 100,000 naira) and International (up to 200 products, $149 to $249). These are test prices, not market prices. All numbers live in `docs/PACKAGES.md`; templates use placeholders, enforced by a test. The package name in the delivery note stays free text, so no code change is needed to rename a package.

**D-P5-3 One quote price per customer, rotated test cells.** Never quote a range. Rotate 50,000 / 75,000 / 100,000 naira and $149 / $199 / $249 by quote order, not by guessing wealth. Do not change prices on fewer than 5 quotes per package. Only money received counts as proof of willingness to pay.

**D-P5-4 Payment before final files.** Test terms: 50% deposit before work and the balance before final files (Nigeria); full or 50% deposit before final files (international). Collection method for international clients must be confirmed before quoting. Revisit if it blocks every sale.

**D-P5-5 Free sample limited to 10 products, once per business**, on the customer's own products, so proof is on their data. Real customer files are never used as demo or test data.

**D-P5-6 Real records stay out of Git.** Real prospects, jobs, evidence and customer files live in the git-ignored `customer-jobs/` tree. `docs/templates/` holds header-only templates. A test (`privacyGuard.test.ts`) scans demos, fixtures and docs for emails and Nigerian mobile numbers. `scripts/new-job.sh` refuses to run if `customer-jobs/` is not ignored.

**D-P5-7 Honest tool description.** Until Phase 3b is run and read line by line, drafts are template-written and hand-edited; do not describe the service as AI-written. No customer file is sent to an AI provider without written agreement.

**D-P5-8 Turnaround and price floor come from measurement.** `[NG_TURNAROUND]` and `[INTL_TURNAROUND]` stay blank until the timed dry run and the first real jobs give minutes per product. Hand-editing time before Phase 3b is priced in.

**D-P5-9 Employer conflict.** Remzy Consult data, accounts and contacts are not used for this service, and prospects who are direct competitors of the employer are not approached until the employment terms are checked.
