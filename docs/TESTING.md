# Testing

## Automated (run from the repository root)
```bash
npm test            # server: Vitest + Supertest
npm run typecheck   # server and client
npm run build       # server and client
```

Current tests (65):
- `health.test.ts` (5): health ok, no `x-powered-by`, JSON 404, config defaults, invalid PORT
- `csv/parseCsv.test.ts` (14): exact cell preservation, BOM, quoted commas/newlines, semicolon and CRLF files,
  blank rows keep spreadsheet numbering, empty/duplicate headers, wrong row lengths, encoding warning,
  empty file, no data rows, too many rows/columns, preview and issue caps
- `mapping/suggestMapping.test.ts` (14): header normalisation, field rules complete, sample files map correctly,
  cost/wholesale/discount never suggested as price, "Brand Name" is not the product name, one column per field,
  empty headers, alternative spellings, confidence levels
- `mapping.route.test.ts` (4): suggestions returned, malformed/oversized bodies rejected with 400, no echo of input
- `validation/validate.test.ts` (11): price formats, known problems in the sample file, missing name, price
  problems keep original text, no price column means no price checks, repeated SKUs, misaligned rows skipped,
  one row counted once, issue cap with full counts, blank rows skipped, data never altered
- `mapping/validateMapping.test.ts` (5) and `validation.route.test.ts` (5): mapping parsing/validation, 400/415
  errors, no echo of file contents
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

## Manual (Phase 1b)
1. Upload `sample-data/messy-gadgets.csv`. Below the preview, "2. Match your columns" lists all 10 columns, each
   with examples and a dropdown, all marked "Suggested" (green). "Confirm mapping" is enabled.
2. Set the "Product Name" column to "Ignore this column". Expect an amber "Still needed: Product name" message
   and a disabled Confirm button.
3. On the "Description" column choose "Product name (required)". The earlier column loses the field (a field can
   be used once). Then set both back as you like and press Confirm.
4. Confirmed view: the table headers are CatalogPilot field names and the values are exactly as uploaded
   (for example `₦585,000`). "Edit mapping" returns to the dropdowns.
5. Upload `sample-data/mapping-test.csv`. Expect: Title = Product name (Suggested); Brand Name = Brand (Check
   this); Cost Price = no suggestion; Selling Price = Selling price (Suggested); Phone Storage = Storage
   (Check this); Mystery = no suggestion.
6. Upload the first file again: the mapping screen resets to fresh suggestions.

## Manual (Phase 1c)
1. Upload `sample-data/messy-gadgets.csv`, keep the suggested mapping, press **Confirm mapping**, then **Check my data**.
   Expect: 16 rows checked; Ready 12, Need review 2, Blocked 2.
   Summary: "Error: Rows with the wrong number of values: 2" and "Warning: Missing price: 2".
   Table: rows 5 and 7 (Price (NGN) missing), rows 10 and 15 (wrong number of values, highlighted red).
2. Press **Edit mapping**, set the "Price (NGN)" column to "Ignore this column", confirm and check again.
   Expect: the missing-price warnings disappear (no price column, so no price checks); the 2 blocked rows remain.
3. Upload `sample-data/mapping-test.csv`, confirm the suggested mapping and check. Expect: all 2 rows Ready,
   "No problems found by these checks."
4. Stop the API server and press **Check my data** again. Expect the "Could not reach the server" message.
