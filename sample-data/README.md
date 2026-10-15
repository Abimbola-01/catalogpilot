# Sample data

`messy-gadgets.csv` is **synthetic**: invented products, prices, stock and warranty terms made up for
testing. It is not real store data and must not be used as a source of product facts.

It is deliberately messy. Expected result when uploaded in Phase 1a:
- 16 product rows, 10 columns, comma delimiter
- 2 structural issues: row 10 has 11 values (extra cell) and row 15 has 7 values (short row)
- The blank line (row 14) is skipped; row numbers still match a spreadsheet

Content problems (inconsistent casing, missing prices, near-duplicate rows, mixed price formats like
`₦585,000` vs `585000`) are intentionally NOT flagged yet. Those are Phase 1c and Phase 2 features.

`mapping-test.csv` is also synthetic. It tests column-mapping safety. Expected suggestions in Phase 1b:
- `Title` -> Product name (Suggested)
- `Brand Name` -> Brand (**Check this**; it is not mistaken for the product name)
- `Cost Price` -> not suggested (a cost is never offered as the selling price)
- `Selling Price` -> Selling price (Suggested)
- `Phone Storage` -> Storage (**Check this**)
- `Mystery` -> not suggested

`review-test.csv` is also synthetic. It demonstrates the Phase 2a catalogue review (map `Model` and the other columns as suggested):
- Missing: Brand 1 (row 5), Model number 3 (rows 4, 5, 6), Storage 1 (row 6), Warranty 2 (rows 4, 6), Description 2 (rows 3, 5)
- Spelling groups: Brand `Samsung` / `samsung`, Model `SM-A145F` / `sm-a145f`, Storage `64GB` / `64 GB`
- Condition wording to check: `Mint condition` (row 3)
- Extra spaces: Product name in row 4
- `Phone` vs `Phones` (row 5 vs the rest) is NOT grouped automatically; you will see both under "Values you use"

`duplicates-test.csv` is also synthetic. It demonstrates the Phase 2b duplicate groups (the suggested mapping is correct):
- Rows 2 and 4: same title, prices differ (exact)
- Rows 11 and 12: same SKU, different titles (very likely)
- Rows 5 and 6: same title but different condition and price (possible)
- Rows 9 and 10: "Anker Charger 20W" vs "Anker Charger 20W USB-C" (possible, similar titles; prices differ)
- Row 3 (iPhone 13 256GB) and rows 7 and 8 (Tecno models) are different products and must not be grouped

Phase 2c tidy-ups (preview only):
- `messy-gadgets.csv`: no extra-space fixes; spelling matches Brand "Apple" (row 3 `apple`), Brand "Samsung" (row 5 `SAMSUNG`), Category "Phones" (row 3 `phones`), Storage "128GB" (row 3 `128gb`). Nothing is offered for Condition.
- `review-test.csv`: extra spaces in the Product name of row 4; Brand "Samsung" (row 3), Storage "64GB" (row 3 `64 GB`). The model number `sm-a145f` is never offered.
