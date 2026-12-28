# Architecture

    client/  React, TypeScript, Vite, Tailwind (port 5173)
    server/  Express, TypeScript, Zod (port 3001, this computer only)
    shared/  Type declarations used by both (no runtime code)

npm workspaces. In development Vite forwards `/api` to the server, so no CORS setup is needed.

- `server/src/app.ts`: routes. `index.ts`: starts listening.
- `config.ts`: validates environment variables. `errors.ts`: request validation and central error handling.
- Navigation uses the URL hash; no router library yet.

Supabase and AI are not set up.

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
