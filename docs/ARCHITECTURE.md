# Architecture

    client/  React, TypeScript, Vite, Tailwind (port 5173)
    server/  Express, TypeScript, Zod (port 3001, this computer only)
    shared/  Type declarations used by both (no runtime code)

npm workspaces. In development Vite forwards `/api` to the server, so no CORS setup is needed.

- `server/src/app.ts`: routes. `index.ts`: starts listening.
- `config.ts`: validates environment variables. `errors.ts`: request validation and central error handling.
- Navigation uses the URL hash; no router library yet.

Supabase is not set up.

## CSV import (Phase 2)
Runs entirely in the browser. The file is not sent to the server and nothing is stored: reloading clears it.

    File -> checkFile (extension, size) -> decode (UTF-8, UTF-16, else Windows-1252 with a warning)
         -> parseCsv (Papa Parse, no header mode) -> preview -> mapping -> validateMapping

- `client/src/csv/parse.ts`: limits, decoding, parsing. `mapping.ts`: fields, Zod schema, checks.
- `client/src/components/`: Workspace, Upload, Preview, ColumnMapping.

### Data structures
- `Catalogue`: `headers`, `rows`, `columnCount`, `delimiter`, `warnings`.
- `Row`: `number` (as in a spreadsheet, header = 1) and `cells`, exactly as read.
- `Mapping`: standard field to column position. Positions are used because names can repeat.

Nothing trims, converts, renames or removes values. Blank rows are left out of the preview and counted in a warning; the chosen File is kept unchanged.

### Limits
5 MB, 5,000 rows (blank lines count towards the cut-off on very large files), 100 columns, one file at a time.

### Known limitations
- A file without a header row has its first product read as column names.
- Separator detection can guess wrong; the user can change it (comma, semicolon, tab, pipe).
- A non-UTF-8 file in an encoding other than Windows-1252 will show wrong characters.
- Price check accepts plain amounts with optional ₦, NGN, N, $ or USD. Formats such as "150k" are flagged.
- Parsing blocks the page briefly; no percentage progress bar.
- Mappings are not saved.

## Catalogue quality (Phase 3)
Runs in the browser. Flow: uploaded `Catalogue` -> `applyChanges(approvals)` -> current copy -> `analyse`, `findDuplicates`, `suggestChanges`.

- `quality/analyse.ts`: missing values and quality rules. `SHORT_DESCRIPTION` is 30 characters.
- `quality/duplicates.ts`: exact = every current cell identical. Possible = same SKU, same name, or same brand and model. `+` is significant.
- `quality/cleanup.ts`: spacing, majority capitals for brand and category, currency codes. Approvals are keyed `row:column` and keep the original value.
- `quality/text.ts`: tidying, currency and price reading.
- `components/QualityReport.tsx`, `Cleanup.tsx`: report and approval screen.
- `csv/mapping.ts` now checks only the column matching.

### Limitations
- Approvals and required-field choices are lost on reload, new upload or separator change.
- Required fields are not saved. No export yet.
- Duplicates are found only by the rules above: no fuzzy or spelling-mistake matching.
- Category similarity ignores capitals, punctuation, "&"/"and" and a final "s". It does not know synonyms.
- Broken-character detection covers common patterns only.
- The report shows up to 50 duplicate groups and 20 examples per issue.

## AI suggestions (Phase 4)
    approved catalogue copy -> productFacts (browser) -> POST /api/ai/generate -> Zod -> limiter
      -> provider adapter -> reply parsed with Zod -> factual guard -> side-by-side view

- `server/src/ai/`: `provider.ts` (interface), `adapters.ts` (anthropic, openai-compatible, mock), `index.ts` (selection), `generate.ts` (prompt, schemas), `guard.ts`, `limits.ts`.
- `GET /api/ai/status` reports the provider and model, never the key.
- New provider: implement `AiProvider`, add it to `index.ts` and `config.ts`.
- Suggestions live in browser memory and are lost on reload.

Limits: one product per request, 10 per click, 20 per minute and 100 per day (server memory, reset on restart), 2000 output tokens, 30 s timeout.
The guard is a word and number check, not proof of accuracy. It can also flag harmless wording. English only.

## Review and export (Phase 5)
`client/src/review/export.ts` holds the rules; `components/Review.tsx` the screen. An approval stores a signature of row data, text and issues, so any change cancels it. The client reuses `server/src/ai/guard.ts` to recheck edited text.
