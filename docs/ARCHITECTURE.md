# Architecture

## Layout
- `client/` - React 18 + TypeScript + Vite. Talks only to `/api/*`.
- `server/` - Express 5 + TypeScript (CommonJS output). Validates env with Zod at startup.
- npm workspaces: one `npm install` at the root covers both.

## Data flow (Phase 0)
Browser -> `GET /api/health` -> Vite dev proxy -> Express (port 3001) -> JSON `{status, service, timestamp}`.
The proxy means no CORS setup is needed in development.

## Server structure
- `src/app.ts` - builds the Express app (no listening; test-friendly)
- `src/index.ts` - loads `.env`, validates config, starts listening
- `src/config.ts` - Zod-validated environment
- `src/routes/` - one file per route group (`health.ts`, `csv.ts`)
- `src/csv/` - `limits.ts`, `types.ts`, `parseCsv.ts`, `requestBody.ts`
- `src/mapping/` - field rules, suggestions, mapping validation
- `src/validation/` - row checks and price reading
- `src/review/` - quality review (missing fields, spellings, values in use)
- `src/duplicates/` - possible-duplicate grouping
- `src/tidy/` - safe tidy-up suggestions and preview
- `src/text/` - shared text helpers (`clean`, `variantKey`)
- `src/export/` - catalogue and report builder, CSV text helpers
- `src/content/` - provider interface, template and Anthropic providers, safeguards, redaction, AI config, daily limit

## CSV preview flow (Phase 1a)
Browser reads the chosen file as text -> `POST /api/csv/preview` (`Content-Type: text/csv`, raw body) ->
Express `text` body parser enforces the 2 MB limit -> `parseCsvPreview()` (Papa Parse, `header: false`)
-> JSON with headers, counts, first 20 rows and structural issues. The parser is a pure function in
`server/src/csv/parseCsv.ts`, unit-tested without HTTP. Nothing is stored. The client imports only
*types* from `server/src/csv/types.ts` (erased at build time; verified no server code in the bundle).

## Column mapping flow (Phase 1b)
After a successful preview, `MappingPanel` sends only the column headers to `POST /api/mapping/suggest`.
The server (`server/src/mapping/`) normalises each header, matches it against per-field rules
(`fields.ts`: exact names, partial terms and blocked terms) and returns the field list plus one suggestion
per column (`suggestMapping.ts`). Each field is suggested for at most one column. The person adjusts the
mapping in the browser; for now the confirmed mapping lives in client state. Phase 1c will send it to the
server, which will re-validate it (required field, no duplicates) before using it.

## Data check flow (Phase 1c)
After the mapping is confirmed, the browser sends the original CSV text (body, `text/csv`) and the confirmed
mapping (query string, e.g. `?mapping=sku,productName,,price`; empty = ignored column) to
`POST /api/validation/report`. The server re-parses the whole file (`parseCsvDocument`), re-validates the mapping
(`mapping/validateMapping.ts`), then `validation/validate.ts` checks each row and returns counts, a per-type
summary and the first 500 issues. `validation/parsePrice.ts` reads prices only to check them; values are never
rewritten. Nothing is stored.

## Catalogue review flow (Phase 2a)
Same request as the data check (`POST /api/review/report`, CSV body + `?mapping=`; shared parsing and mapping
re-validation in `routes/catalogueRequest.ts`). `review/review.ts` skips shifted rows, then reports blank cells for
mapped fields, spelling groups (same value after lowercasing and collapsing spaces; storage and model also ignore
spaces), the distinct values in use, unrecognised condition wording and extra spaces. It only reports. Row lists are
capped (20 per finding, 5 per variant) while counts are complete.

## Possible-duplicates flow (Phase 2b)
Same request as the other reports (`POST /api/duplicates/report`). `duplicates/duplicates.ts` (1) finds candidate pairs
cheaply: identical titles, identical SKUs, or two or more shared words (words used by more than 100 rows are ignored;
identical-title or same-SKU sets over 40 rows are compared against their first row only; over 400,000 candidate pairs the
report is flagged `incomplete`), (2) judges each pair strictly (brand, model and storage must not conflict; titles' numbers
must be compatible; Jaccard word overlap sets the tier; different conditions cap the tier at "possible"), then (3) groups
connected rows with union-find, each group as confident as its weakest link. Nothing is stored or changed.

## Tidy-up flow (Phase 2c)
`POST /api/tidy/suggest` (same request shape as the other reports) returns what could be tidied: cells with extra spaces
per safe field, and spelling groups for brand, category and storage (same value after lowercasing and collapsing spaces;
storage also ignores spaces) with the most-used spelling as the proposed target. `POST /api/tidy/preview` adds the choices
(`?spaces=productName,brand&spelling=brand.0,storage.0`; ids are ordinal per field and stable for the same file) and returns
every resulting change as before/after with the reason, capped at 200 listed and fully counted. The safe-field list
(`tidy/tidy.ts` `TIDY_FIELDS`) is enforced on the server: any other field in a choice is rejected with 400. The file is
never modified; the same apply logic will be reused by the Phase 4 export. Selections live in the browser only for now.

## Content writing flow (Phase 3a)
`POST /api/content/generate` (CSV body + `?mapping=`, plus `offset`, `limit` and `captions=whatsapp`) picks usable rows (aligned,
with a product name), builds a `SourceFacts` snapshot per row and asks the configured `ContentProvider` for a draft. The provider
only receives `ProviderInput` (product name, brand, model, category, storage, condition, warranty, description), with phone
numbers, emails and links removed. Price, stock and SKU never leave the server's memory. Each result goes through
`content/safeguards.ts` `checkContent`, and flags travel with it. `POST /api/content/check` re-runs the same checks on text a
person edited (JSON `{facts, content}`; the facts come from the earlier response and this is a quality check, not a security
boundary). Providers: `templateProvider.ts` (default; plain facts-only drafts, no AI) and `anthropicProvider.ts` (Messages API
via `fetch`, JSON answer validated with Zod, key from `ANTHROPIC_API_KEY`, 30 s timeout, 401/403 treated as fatal for the batch).
`aiConfig.ts` validates the AI settings at startup and builds the provider; `DailyLimit` caps AI-written products per UTC day.
Adding another provider means one new file implementing `ContentProvider` and one line in `createProvider`.

## Review and export flow (Phase 4)
The browser keeps the person's decisions in memory (tidy choices in `MappingPanel`, drafts with their approve/reject status in
`ContentPanel`'s parent state; both reset when the mapping changes). `POST /api/export` takes one JSON body: the original CSV text,
the mapping, the tidy choices and the reviews (row, status, and for approved rows the exact approved text and who wrote it). It has
its own 16 MB JSON parser and is mounted before the app-wide 100 KB one. The server re-parses the file, re-validates the mapping,
rejects reviews for rows that cannot have content or approved text that is incomplete, then `export/buildExport.ts`:
1. leaves out rows with shifted cells (they appear in the report as errors),
2. writes the original columns unchanged, then `cp_status`, `cp_title`, `cp_description`, `cp_seo_title`, `cp_meta_description`,
   optional `cp_whatsapp_caption`, `cp_written_by`, `cp_checks` (the safeguards re-run against the row's own data) and one
   `cp_tidied_<field>` column for each field with accepted tidy-ups (full values from `computeTidyEdits`, never the shortened preview),
3. neutralises formulas (`neutralizeFormula`) in everything CatalogPilot writes, and flags the seller's own risky cells in the report,
4. builds the report by combining the uncapped validation, review and duplicate results with the content decisions and applied
   tidy-ups, sorted error, warning, note.
Both files are returned as text with a UTF-8 byte-order mark and CRLF line ends; the browser saves them with a Blob. Nothing is stored.

Client components: `UploadPanel` (file choice, client-side pre-checks, results) and `PreviewTable`, `MappingPanel`, `ValidationPanel`, `ReviewPanel` (fetching) with the pure `ReviewReportView`, `DuplicatePanel` with the pure `DuplicateReportView`, `TidyPanel` with the pure `TidyView`, `ContentPanel` with the pure `ContentCard` (approve/reject), `ExportPanel` with the pure `ExportView`.

## Planned (not built)
CSV pipeline -> validation -> cleanup -> AI adapter (server-side, swappable) -> review -> export.
Supabase only from Phase 7.
