# Product Specification

## Users
- **Primary:** Nigerian gadget and electronics retailers and online sellers with messy product spreadsheets.
- **Later:** small agencies and international sellers.

## Problem
Product spreadsheets have inconsistent titles, missing fields, duplicates and weak descriptions.
This costs search visibility and sales, and fixing it by hand is slow.

## Core features (built in phases; none exist yet)
1. CSV import, column mapping and validation
2. Cleanup, missing-field warnings, duplicate candidates
3. Title, description, SEO title/meta and optional WhatsApp/social captions (AI, editable)
4. Human review and approval, then CSV export with validation report
5. Later: saved brand profiles, accounts, usage limits, payments

## Non-negotiable rules
- Never fabricate product facts. Never silently change model numbers, prices, storage,
  warranty, condition, availability or delivery promises.
- Missing, contradictory or ambiguous data is flagged for human review.
- Source data and AI suggestions are always visibly distinct.
- Human approval is required before export.
- Validate file type, size, row count and values. Do not send unnecessary personal data to AI providers.

## Acceptance criteria - Phase 0
- [x] `GET /api/health` returns `{"status":"ok", ...}` (confirmed by owner)
- [x] Web page shows API status (confirmed by owner)
- [x] Tests, typecheck and build pass on the owner's own machine (confirmed by owner)

## Acceptance criteria - Phase 1a (CSV upload and preview)
- [ ] User can choose a `.csv` file and see row count, column count, detected delimiter and a preview of the first 20 rows
- [ ] Preview shows original values exactly as uploaded (no trimming, case changes or reformatting)
- [ ] Structural issues are listed with spreadsheet-style row numbers: rows with too many/few values, empty or duplicate headers, unreadable characters
- [ ] Non-CSV files, empty files, files over 2 MB, more than 5,000 product rows or more than 50 columns are rejected with a clear message
- [ ] Nothing is saved or logged server-side, and file contents are never echoed in error responses

## Acceptance criteria - Phase 1b (column mapping)
- [ ] After upload, each CSV column shows example values and a choice of CatalogPilot field (or "Ignore this column")
- [ ] Suggestions are rule-based and flagged: "Suggested" (exact header match) or "Check this" (partial match)
- [ ] A cost, wholesale, purchase or discount column is never suggested as the selling price
- [ ] A field can be assigned to only one column; choosing it for another column moves it
- [ ] Product name is required: the mapping cannot be confirmed without it
- [ ] Confirmed mapping shows the preview under CatalogPilot field names, with original values unchanged
- [ ] Only column headers (never product rows) are sent to the mapping endpoint

## Acceptance criteria - Phase 1c (data check)
Scope note: near-duplicate detection, broader missing-field warnings and safe cleanup belong to Phase 2.
- [ ] After confirming the mapping, "Check my data" shows counts of Ready, Need review and Blocked rows
- [ ] Rows with the wrong number of values are Blocked and their contents are not checked
- [ ] An empty product name is an error; a missing, unclear or zero price is a warning; a repeated SKU is a warning
- [ ] Prices written as 585000, 585,000, ₦585,000, N585,000 or NGN 585,000 are accepted; ambiguous ones (1.150.000, 12,50) are flagged, never "fixed"
- [ ] Each problem shows the spreadsheet row number, the column name, a plain message and the original value
- [ ] The check never changes, repairs or guesses any value
- [ ] The server re-validates the mapping (right column count, no repeated field, product name present)

## Acceptance criteria - Phase 2a (catalogue review)
- [ ] After "Check my data", a "Catalogue review" shows blank cells per mapped field (brand, category and condition are marked "Review"; others "Note") with row numbers
- [ ] Fields with no matching column are listed as "not matched", not as problems
- [ ] Values that differ only by capitalisation or spacing (for example Apple / apple, 128GB / 128gb) are shown as groups with counts and rows; CatalogPilot never picks one for you
- [ ] "Values you use" lists every distinct brand, category, condition, storage and warranty wording with counts, so differences like "new" and "Brand new" are visible without CatalogPilot claiming they are equal
- [ ] Condition wordings CatalogPilot does not recognise are listed for checking, not rejected
- [ ] Cells with extra spaces are counted; cells are never trimmed or changed
- [ ] Rows with shifted cells are skipped and the review says how many

## Acceptance criteria - Phase 2b (possible duplicates)
- [ ] After "Check my data", "Possible duplicates" shows groups of rows that might be the same product, strongest first, with the reason ("Same title", "Same SKU", "Similar titles")
- [ ] Rows with a different storage size, model number or brand are never grouped (an empty value counts as unknown, not different)
- [ ] Titles whose numbers conflict (iPhone 12 vs iPhone 13) are never grouped
- [ ] Rows with different condition wording are still shown but capped at "Possible" and noted, unless they share a SKU
- [ ] Price differences between grouped rows are noted, and cells that differ are highlighted
- [ ] Nothing is merged, deleted or ranked as "the right one"; original values are shown unchanged
- [ ] Very large or repetitive files finish quickly and say when some candidates may be missing

## Acceptance criteria - Phase 2c (optional tidy-ups, preview only)
- [ ] "Optional tidy-ups" lists two kinds of safe fix: extra spaces, and making the same value match (for example apple -> Apple)
- [ ] Nothing is ticked by default and nothing changes unless a box is ticked
- [ ] Only product name, brand, category, storage and description can be tidied; SKU, model number, price, condition, warranty and stock are never offered or changed
- [ ] Spelling fixes only use a spelling already in the file (the most used one); CatalogPilot never invents a spelling
- [ ] Ticking a box shows every change as before -> after with the row, column and reason, and a count of cells and rows
- [ ] The uploaded file and the tables above are never modified; the original value is always shown
- [ ] Descriptions keep their line breaks when spaces are tidied
- [ ] The screen says plainly that exporting a tidied file comes in a later step

## Acceptance criteria - Phase 3a (draft content writer with safeguards)
- [ ] "Product content (drafts)" writes a title, description, SEO title and meta description for each usable product, 10 at a time, with an optional WhatsApp caption
- [ ] The seller's own data is shown beside each draft; the draft is clearly labelled with who wrote it ("Template draft (no AI)" or the AI model)
- [ ] Every draft is checked against the seller's data and flagged for: numbers or model numbers not in the data, any price, a condition that contradicts the data, a warranty the data does not have, stock/delivery promises, claims that cannot be verified, over-length SEO fields, empty fields
- [ ] Drafts are editable; edits are re-checked with the same rules; "Reset to the original draft" restores the writer's version
- [ ] Prices, stock and SKU are never sent to an AI provider, and phone numbers, emails and links are removed first
- [ ] An AI provider's key stays on the server; a daily cap and a per-request cap limit cost
- [ ] One product failing does not lose the others; a rejected key stops the batch with a clear message
- [ ] The screen says nothing is approved, saved or exported yet

## Acceptance criteria - Phase 4 (approval, export, validation report)
- [ ] Every written draft can be approved or rejected; undecided drafts stay "Not reviewed"
- [ ] Editing a draft removes its approval, so what is approved is exactly what was read
- [ ] A draft with automatic warnings needs the explicit "Approve anyway (I have checked the warnings)" action
- [ ] Bulk approval exists only for drafts with no warnings and asks for confirmation first
- [ ] "Prepare the export" produces a catalogue CSV and a validation report CSV; both open in Excel with the naira sign shown correctly
- [ ] The catalogue contains the seller's original columns exactly as uploaded, followed by separate cp_ columns (status, title, description, SEO title, meta description, optional WhatsApp caption, written by, checks, and one cp_tidied_ column per field with accepted tidy-ups)
- [ ] Generated text appears only for approved products; rejected, not-reviewed and unwritten products have blank generated columns and a status
- [ ] Rows whose cells may be shifted are left out of the catalogue and listed as errors in the report; rows with no product name are exported as "blocked" without content
- [ ] The report lists, row by row: structure errors, missing or invalid price, repeated SKU, possible duplicates, missing information, spelling differences, unrecognised condition wording, extra spaces, content decisions and warnings on approved text, applied tidy-ups, and cells that start with = + - or @
- [ ] Text CatalogPilot writes is protected against spreadsheet formulas; the seller's own cells are never altered
- [ ] The server re-checks approved text against the file's own data and refuses incomplete approved text
- [ ] Changing any decision after preparing the export hides the prepared files so an out-of-date file cannot be downloaded

## Phase 5: manual paid-service workflow

**Users:** the operator (Abimbola) delivering paid clean-ups by hand; small online sellers (first Nigerian gadget retailers, then international small stores) who send a product CSV.

**Problem:** messy catalogues (inconsistent titles, missing details, duplicates) that sellers do not have time to fix.

**Offers (test prices, not proven):** Nigeria Catalogue Cleanup, up to 100 products, 50,000 to 100,000 naira; International Catalogue Cleanup, up to 200 products, $149 to $249. Settings live in `docs/PACKAGES.md`.

**Acceptance criteria:**
1. Package limits, prices, turnaround, revision policy, inputs and exclusions are defined in one file and the message templates contain no hard-coded prices.
2. An intake checklist (customer) and an internal checklist (processing, quality check, delivery) exist.
3. A job can be run end to end: receive a CSV, process, review and approve, export both CSV files and the delivery note, deliver by hand, record feedback.
4. A fictional sample project, sample deliverable and demonstration report exist; no real customer data is in demos, fixtures or documents (guarded by a test).
5. A prospect tracker, job tracker, evidence log and per-job time log exist as templates; real data stays in the git-ignored `customer-jobs/` folder.
6. An outreach plan with personalised templates and follow-up steps exists for both markets.
7. A willingness-to-pay test defines the evidence levels, the price test cells and rules for adjusting prices.
8. Nothing in the service promises ranking, traffic or sales, and no AI claim is made before Phase 3b is verified.
9. Measured minutes per product from a timed dry run replace the placeholders for turnaround and price floor.

**Out of scope for Phase 5:** billing, live website, automated checkout, subscriptions, accounts.
