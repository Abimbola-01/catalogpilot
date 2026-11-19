# Package settings (the one place to change prices and limits)

> **These are test offers, not proven market prices.** The prices are what you will *try* while learning whether anyone pays.
> Change a number here first, then check the places listed under "Where else to look" at the bottom.
> Every message template uses placeholders such as `[NG_PRICE]`; fill them in from this file when you send a message.

## Package A - Nigeria Catalogue Cleanup

| Setting | Value | Notes |
| --- | --- | --- |
| Package name | Nigeria Catalogue Cleanup | Shown on the delivery note. |
| Currency | NGN (₦) | |
| Test price range | ₦50,000 - ₦100,000 | Pick ONE price per quote from the test cells in `PRICING_TEST.md`. Never quote a range to a customer. |
| Product limit | up to 100 products | One product = one row of the customer's file (a colour or storage variant on its own row counts as its own product). |
| Free sample | up to 10 products | Delivered once per business. |
| Languages | English | Pidgin, Yoruba, Igbo or Hausa listings are out of scope for now. |
| Turnaround (target) | **[NG_TURNAROUND] business days** after a usable file is received and payment/deposit is confirmed | Leave blank until the timed dry run is done. Then use 1.5 x your measured working time, spread over the days you actually have. |
| Revision | ONE round, request within 7 days of delivery, on up to 20% of the products | Fixing my own mistakes (a wrong fact, a flagged text I missed) does not count as a revision. |
| Payment terms (test) | 50% deposit before work starts, 50% before the final files are sent | Change if it blocks every sale, and record why in `evidence-log.csv`. |
| Extra products | Quoted separately | Do not stretch the limit "just this once" without writing the extra price down. |

## Package B - International Catalogue Cleanup

| Setting | Value | Notes |
| --- | --- | --- |
| Package name | International Catalogue Cleanup | |
| Currency | USD ($) | |
| Test price range | $149 - $249 | One price per quote. |
| Product limit | up to 200 products | Same definition of a product as above. |
| Free sample | up to 10 products | Delivered once per business. |
| Languages | English only | |
| Turnaround (target) | **[INTL_TURNAROUND] business days** | Same rule as Package A. |
| Revision | ONE round, request within 7 days of delivery, on up to 20% of the products | |
| Payment terms (test) | Full payment (or 50% deposit) before the final files are sent | Choose a collection method you have confirmed works for you BEFORE quoting (see the playbook, section 2). |
| Extra products | Quoted separately | |

## What every package includes

1. A catalogue CSV: the customer's original columns exactly as sent, plus separate `cp_` columns (status, approved title, description, SEO title, meta description, who wrote it, checks, tidied values).
2. A row-by-row validation report CSV (errors, warnings, notes, most important first).
3. A short delivery note listing counts, rows left out, missing prices and possible duplicate groups.
4. One revision round (see above).

## What no package includes (exclusions)

- Changing or confirming prices, stock, warranty, condition, delivery promises or model numbers. These are always the customer's facts.
- Researching or adding specifications that are not in the customer's file (no looking up specs and no guessing).
- Product photos, image editing or alt text.
- Uploading to the customer's store, marketplace accounts or Google Business Profile.
- Merging or deleting duplicate products (duplicates are flagged for the customer to decide).
- Translation, WhatsApp/social captions, ad copy or a promise of search ranking, traffic or sales.
- Cleaning files with more than the product limit, or files that need to be rebuilt from scratch (for example PDFs or photos of price lists).
- Ongoing monthly work.

## Input requirements (what the customer must send)

- One CSV file (or an Excel file the customer saves as CSV), up to 2 MB, up to the product limit, up to 50 columns.
- One product per row; a header row with column names.
- At minimum: product name. Strongly wanted: brand, category, price, condition, storage/size, warranty, a model number or SKU.
- A statement that the customer owns the data and is allowed to share it.
- No customer names, phone numbers, addresses, bank details or order data in the file.
- Contact person and the way they want to receive the files.

## Where else to look when a number changes

- `docs/templates/` - messages use placeholders, so no price should be typed in there (a test enforces this).
- `docs/PRICING_TEST.md` - the test cells (which price goes to which prospect).
- `docs/OUTREACH_PLAN.md` - mentions packages by name only.
- The delivery note package name is typed into the export screen for each job; the sample deliverable uses the Package A name (`server/src/sample/generateSample.ts`).
