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
