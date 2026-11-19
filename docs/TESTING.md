# Testing

## Automated (run from the repository root)
```bash
npm test            # server: Vitest + Supertest
npm run typecheck   # server and client
npm run build       # server and client
```

Current tests (230):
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
- `review/review.test.ts` (14): both sample files with hand-computed expectations (missing counts and rows, spelling
  groups, unrecognised condition, extra spaces), shifted rows skipped, no auto-grouping of different words, original
  text kept, row-list cap with full counts, whitespace-only cells treated as blank
- `review.route.test.ts` (3): review returned, 400/415 errors, no echo of file contents
- `duplicates/duplicates.test.ts` (21): both sample files with hand-computed groups, false-positive guards (different
  storage/model/brand, iPhone 12 vs 13, shared common words), empty value = unknown, capitalisation/punctuation/unit
  spacing ignored, weakest-link confidence, shifted rows skipped, original text kept, group cap, 300 identical rows,
  5,000 rows finish in under 4 seconds
- `duplicates.route.test.ts` (3): groups returned, 400/415 errors, no echo of file contents
- `tidy/tidy.test.ts` (18): space tidying (descriptions keep line breaks), spelling suggestions and ids for both sample files,
  condition/model/price/SKU/warranty/stock never offered, nothing changes until chosen, only chosen groups applied, spaces and
  spelling combine with the right reason labels, original text kept in "before", shifted rows skipped, blank cells untouched,
  forbidden fields and unknown fixes rejected, 300 changes listed as 200 but fully counted
- `tidy.route.test.ts` (6): suggest, preview, nothing chosen, 400 for price/condition/model/unknown ids, 400/415 errors, no echo
- `content/safeguards.test.ts`: clean text passes; invented numbers with units, model-like tokens, prices, condition and warranty
  contradictions, delivery/stock promises, unverifiable claims, length limits and empty fields are flagged; duplicates flagged once
- `content/redact.test.ts`: Nigerian phone formats, emails, links, international numbers removed; product numbers kept
- `content/templateProvider.test.ts`: labelled as not AI, facts-only drafts, no repeated brand/storage, seller marketing text never
  copied, limits respected, all 14 usable sample rows pass every safeguard
- `content/anthropicProvider.test.ts` (stubbed fetch only): key only in the header, minimal redacted request, prompt rules,
  JSON/fenced/chatty answers read, unreadable answers fail one product, 401/403 fatal, 429/5xx per product, timeout and network
  errors leak nothing
- `content/aiConfig.test.ts`: defaults, key required for Anthropic, empty .env values, bad values, daily limit and day rollover
- `content.route.test.ts`: paging, facts snapshot without price/stock, captions, bad input, careless writer flagged, provider
  receives only allowed fields with contact details removed, one failure isolated, 502 on rejected key, daily cap (AI only),
  `/api/content/check` valid and invalid input
- `export/buildExport.test.ts`: summary counts, byte-order mark, original columns identical and cp_ columns after them, shifted rows
  left out and reported as errors, generated text only for approved rows, tidy-ups in separate columns, sorted row-by-row report,
  formula-like original cells preserved and flagged, formulas neutralised in written text, approved text re-checked, incomplete or
  impossible reviews refused, blocked rows, column-name clashes, caption column only when needed, awkward cells round-trip exactly,
  full-length tidy values, 5,000 rows built quickly
- `export.route.test.ts`: both files returned, a large body accepted only on this route (other routes still stop at 100 KB), approved
  text and tidy-ups, 11 kinds of bad request rejected with 400, 2 MB limit, no echo of file contents
- `tidy/tidy.test.ts` also covers `computeTidyEdits` (full text vs shortened preview); `content/templateProvider.test.ts` also checks
  the meta description no longer repeats the condition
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

## Manual (Phase 2a)
Start both servers. Upload a file, confirm the mapping, press **Check my data**. Section "4. Catalogue review" appears
below the data check.
1. `sample-data/messy-gadgets.csv`: "14 rows reviewed; 2 skipped because their cells may be shifted".
   Missing information: Brand Complete, Category Complete, Condition Review 1 (row 16), Storage Note 4 (rows 11, 12, 13, 16),
   Warranty Note 4 (rows 5, 8, 9, 12), Description Note 5 (rows 3, 5, 9, 16, 17). Note: "No column was matched to: Model number".
   Same value, different spelling: Brand Apple x3 / apple x1 and Samsung x2 / SAMSUNG x1; Category Phones x5 / phones x1;
   Condition UK used x2 / uk used x1 and Brand new x6 / brand new x1; Storage 128GB x3 / 128gb x1.
   "Values you use" for Condition shows both "new" and "Brand new" (they are listed, not merged).
2. `sample-data/review-test.csv` (new): Brand Review 1 (row 5); Model number Note 3 (rows 4, 5, 6); spelling groups for Brand
   (Samsung / samsung), Model number (SM-A145F / sm-a145f) and Storage (64GB / 64 GB); "Condition wording to check":
   "Mint condition" x1 (row 3); "Extra spaces": Product name, 1 cell (row 4).
3. Confirm nothing in the preview or mapped tables changed: values stay exactly as uploaded.
4. Stop the API server and press **Check my data**: both sections should show the "Could not reach the server" message.

## Manual (Phase 2b)
Upload a file, confirm the mapping, press **Check my data**. Section "5. Possible duplicates" appears after the review.
1. `sample-data/messy-gadgets.csv`: "14 rows compared; 2 skipped"; "3 groups of possible duplicates (6 rows)".
   Group 1 "Same title" rows 2 and 3 (iphone 13 128gb black / IPHONE 13 128GB BLACK); group 2 "Same title" rows 8 and 9 (HP 15s);
   group 3 "Possible, Similar titles" rows 4 and 5 (Samsung Galaxy A14 4/64GB / Samsung galaxy a14 64gb) with the note
   "Conditions differ: “Brand new” and “new”". Cells that differ (for example SKU and Stock) are highlighted.
2. `sample-data/duplicates-test.csv` (new): 4 groups (8 rows): "Same title" rows 2 and 4 (note: Prices differ: 585000 and 595000);
   "Very likely, Same SKU" rows 11 and 12; "Possible" rows 5 and 6 (Infinix; conditions and prices differ);
   "Possible, Similar titles" rows 9 and 10 (Anker charger; prices differ).
   Rows 3 (iPhone 13 256GB), 7 and 8 (Tecno) must NOT appear in any group.
3. Confirm the preview and mapped tables are unchanged, and that there are no merge or delete buttons.
4. Stop the API server and press **Check my data**: sections 3, 4 and 5 should each show "Could not reach the server".

## Manual (Phase 2c)
Upload a file, confirm the mapping, press **Check my data**. Section "6. Optional tidy-ups" appears after the duplicates.
1. `sample-data/messy-gadgets.csv`: no "Extra spaces" part. "Make the same value match" lists: Brand: use "Apple" everywhere
   (changes 1 cell), Brand: use "Samsung" (1 cell), Category: use "Phones" (1 cell), Storage: use "128GB" (1 cell). No box is ticked and
   "What would change" says "Tick a tidy-up above...". Condition, price, SKU and the other fields never appear.
2. Tick only Brand "Apple": "1 cell in 1 row would change": row 3, Brand, apple -> Apple, "Matching spelling".
   Tick all four: "4 cells in 2 rows would change": row 3 (brand, category, storage) and row 5 (SAMSUNG -> Samsung).
   Untick everything: the message returns to "Tick a tidy-up above...".
3. `sample-data/review-test.csv`: "Extra spaces": Product name, 1 cell (row 4: "  Redmi 12 " -> "Redmi 12" with the spaces visible).
   Spelling: Brand "Samsung" (1 cell) and Storage "64GB" (1 cell). No fix is offered for the model number (sm-a145f stays as written).
   Tick all three: "3 cells in 2 rows would change".
4. Confirm the uploaded-data tables above still show the original values (for example `apple`, `128gb`), and that there is no download or save button.
5. Upload another file: the ticks reset. Stop the API server and press **Check my data**: section 6 shows "Could not reach the server".

## Manual (Phase 3a)
Upload a file, confirm the mapping, press **Check my data**. Section "7. Product content (drafts)" appears after the tidy-ups.
1. `sample-data/messy-gadgets.csv`: press "Write drafts for the first 10 products". "Written by: Template draft (no AI)" appears
   with the note that no AI is used. 10 cards appear (rows 2 to 9, 11 and 12); "10 of 14 products written". Each card has "Your data"
   on the left and editable Title, Description, SEO title (with a /60 counter) and Meta description (/155) on the right, and the green
   message "Automatic checks found nothing. A person must still read this before it is used."
   Titles keep your casing exactly (for example "apple IPHONE 13 128GB BLACK (uk used)"); templates do not guess capitalisation.
2. Press "Write the next 4 products" (rows 13, 16, 17, 18). The button then reads "All products written".
3. Edit a Description: add "with a 6.7 inch screen, free delivery" and click outside the box. Expect "Edited by you", then an amber
   "Please check:" list (a number not in your data, a stock or delivery promise). Press "Reset to the original draft": the warnings go.
4. Make the SEO title longer than 60 characters: the counter turns red and a length warning appears after you click out.
5. Reload, upload again, tick "Also write WhatsApp captions" BEFORE the first press: each card also shows a WhatsApp caption.
6. Stop the API server and press the button: "Could not reach the server".
7. Optional AI check (needs your own key, see docs/DEPLOYMENT.md): with `AI_PROVIDER=anthropic` set, section 7 should say
   "Written by: AI (model name)". Start with 1 or 2 products and read every line.

## Manual (Phase 4)
Upload `sample-data/messy-gadgets.csv`, confirm the mapping, press **Check my data**.
1. Section 7: press "Write drafts for the first 10 products". Every card now shows a grey "Not reviewed" badge with **Approve** and **Reject** buttons.
2. Approve row 2 (badge turns green "Approved"). Reject row 3 (red "Rejected"). Leave the others. Edit row 2's Title by one letter: its badge goes back
   to "Not reviewed" (editing removes approval). Approve it again.
3. Press "Approve the N drafts with no warnings": a confirmation appears. Press Cancel: nothing changes.
4. Section 6: tick the four spelling fixes.
5. Section 8 lists: Approved drafts 1, Rejected 1, Not reviewed 8, Tidy-ups ticked 4. Press **Prepare the export**. Expect: "14 of 16 rows exported; 2 left out";
   "1 approved, 1 rejected, 8 not reviewed, 4 without a draft"; "4 cells" of tidy-ups; two download buttons.
6. Download both files and open them in Excel or Numbers.
   - Catalogue: your 10 original columns exactly as uploaded (the naira amounts show as ₦585,000, and `apple` in row 3 is still `apple`); then cp_status,
     cp_title, cp_description, cp_seo_title, cp_meta_description, cp_written_by, cp_checks, cp_tidied_brand, cp_tidied_category, cp_tidied_storage. Only the
     row 2 product has text in cp_title. The Dell and Oppo products (rows 10 and 15) are not in the file. In row 3, cp_tidied_brand reads `Apple`.
   - Report: the first lines are errors for rows 10 and 15 ("NOT in the exported catalogue"), then warnings (missing price rows 5 and 7, duplicates, spelling),
     then notes (missing information, content decisions, applied tidy-ups).
7. After the files are ready, change any decision (for example approve another draft): the "Your files are ready" box disappears, so an out-of-date file cannot be downloaded. Prepare again.
8. Press "Edit mapping" and confirm again: drafts and decisions are cleared (they live only in the browser).
9. Stop the API server and press Prepare the export: "Could not reach the server".

## Automated tests added in Phase 5 (also run by `npm test`)
- `server/src/export/deliveryNote.test.ts`: delivery note contents and one-line sanitising.
- `server/src/sample/generateSample.test.ts`: committed `sample-output/` matches the generator (run `npm run sample` if it fails).
- `server/src/repo.test.ts`: `.gitignore` keeps `.env`, `node_modules/` and `customer-jobs/` out of Git.
- `server/src/privacyGuard.test.ts`: demos, fixtures and docs contain no emails (except example domains) or Nigerian mobile numbers; tracker templates are headers only; templates contain no prices.
Expected total: 230 plus the 6 in `privacyGuard.test.ts` = 236 (the 230 is a sandbox figure from before this delivery; report your real number).
If `privacyGuard.test.ts` fails, the message names the file and the text it matched. Remove the personal detail or replace it with an example.com address.

## Manual (Phase 5: service workflow)
1. `cd ~/Projects/catalogpilot`, `pwd` (must print /Users/apple/Projects/catalogpilot), then `npm run sample` and `git status`: nothing under `sample-output/` should show as changed except `delivery-note.txt` if you have not yet committed the package-name change.
2. Run `npm run new-job -- dry-run ng`. Expect "Created customer-jobs/<today>-dry-run". `git status` must NOT list `customer-jobs/`.
3. Run the same command again: expect "That job folder already exists".
4. Run `npm run new-job -- "Bad Name"`: expect the lowercase-letters message.
5. Start the app, upload `sample-data/messy-gadgets.csv`, go through to Export, fill the four note fields; the package hint should read "for example Nigeria Catalogue Cleanup, up to 100 products". Copy the note and check it.
6. Open both exported CSV files in Excel, Numbers or Google Sheets: naira signs and symbols display correctly and columns line up.
7. Read `docs/demo/DEMO_REPORT.md` next to `sample-output/BEFORE_AFTER.md`: the counts must agree.
