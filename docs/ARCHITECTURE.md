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

Client components: `UploadPanel` (file choice, client-side pre-checks, results) and `PreviewTable`, `MappingPanel`, `ValidationPanel`, `ReviewPanel` (fetching) with the pure `ReviewReportView`, `DuplicatePanel` with the pure `DuplicateReportView`, `TidyPanel` with the pure `TidyView`.

## Planned (not built)
CSV pipeline -> validation -> cleanup -> AI adapter (server-side, swappable) -> review -> export.
Supabase only from Phase 7.
