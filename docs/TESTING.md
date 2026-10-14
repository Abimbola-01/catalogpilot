# Testing

## Automated (run from the repository root)
```bash
npm test            # server: Vitest + Supertest
npm run typecheck   # server and client
npm run build       # server and client
```

Current tests (25):
- `health.test.ts` (5): health ok, no `x-powered-by`, JSON 404, config defaults, invalid PORT
- `csv/parseCsv.test.ts` (14): exact cell preservation, BOM, quoted commas/newlines, semicolon and CRLF files,
  blank rows keep spreadsheet numbering, empty/duplicate headers, wrong row lengths, encoding warning,
  empty file, no data rows, too many rows/columns, preview and issue caps
- `csv.route.test.ts` (6): sample file result, 415 wrong type, 400 empty, 413 too large, 422 too many rows,
  contents never echoed in errors

## Manual (Phase 0)
1. `npm run dev:server` in one terminal tab; expect "CatalogPilot API listening on http://localhost:3001".
2. `npm run dev:client` in a second tab; expect a Local URL of http://localhost:5173/.
3. `curl http://localhost:3001/api/health` returns JSON with `"status":"ok"`.
4. Browser at http://localhost:5173 shows "API status: ok (catalogpilot-api)".
5. Stop the server (Ctrl+C), refresh the page: it should show "API unreachable".

## Manual (Phase 1a)
Start both dev servers, open http://localhost:5173, then:
1. Choose `sample-data/messy-gadgets.csv`. Expect: 16 product rows, 10 columns, comma-separated;
   2 structural issues (row 10 has 11 values, row 15 has 7); price cell shows `₦585,000` exactly;
   rows 10 and 15 highlighted in the preview table.
2. Choose a `.txt` or `.xlsx` file. Expect: "Please choose a .csv file...".
3. Make an empty file named `empty.csv`. Expect: "That file is empty.".
4. Stop the server (Ctrl+C) and upload again. Expect: "Could not reach the server. Is it running? (Start it with: npm run dev:server)". (In development the Vite proxy returns an empty HTTP 500 when the API is down; the client turns that into this message.)
5. Re-save the sample in Excel as plain "CSV" (not UTF-8) if you can; if the ₦ symbols turn into
   garbage, expect an encoding warning.
