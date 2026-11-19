# Service playbook (Phase 5)

Goal: sell paid catalogue clean-ups that you deliver by hand with CatalogPilot, learn from the customers, and only then decide what to build.
No website, no checkout and no subscriptions are needed. Package limits and prices live in `docs/PACKAGES.md`.

## 1. What is and is not sold

**Sold:** a one-off clean-up of a customer's product CSV: a checked catalogue file (original columns untouched, new text in separate `cp_` columns), a validation report, a delivery note and one revision round.

**Not sold:** anything in the exclusions list in `PACKAGES.md`, and any promise about rankings, traffic or sales.

**Honest description of how the work is done today (say this when asked):** the tool checks and organises the file and drafts text from the facts already in it. Until Phase 3b is done and verified, there is **no AI** in the drafts: they come from a template writer and I edit them by hand, then approve them. Do not say "AI-written" until Phase 3b has been run and read line by line.

Claims you may make: consistent titles, missing information listed, possible duplicates flagged, original data untouched, every written text checked against the customer's own facts.
Claims you may NOT make: "more sales", "page one on Google", "guaranteed ranking", "AI-powered" (until 3b), "official/authentic/original" about any product unless the customer's file says so.

## 2. Before you sell anything (checklist - do these once)

- [ ] **Employment terms.** Read your contract with Remzy Consult (or ask your employer in writing). Check outside-work and conflict-of-interest clauses, especially about other electronics sellers. Do not use Remzy's data, accounts, templates, supplier details or customer contacts for this service. If a prospect is a direct competitor of your employer, get clarity first.
- [ ] **Data protection.** Nigeria's data protection law (the Nigeria Data Protection Act 2023 and the regulator's guidance) can apply when you handle personal data. Catalogues are mostly product data, but files sometimes contain supplier or customer details. Policy: the intake asks customers to remove personal data; if you find any, stop, tell them and delete it. Check current guidance from the Nigeria Data Protection Commission; this is not legal advice.
- [ ] **Written agreement.** Use `docs/templates/quote-and-terms.md` as a starting point. Have it read by someone qualified if you can. Even for the first pilots, send the terms by email or WhatsApp and get a "yes" in writing.
- [ ] **How you get paid.** Nigeria: bank transfer to an account you can show a receipt for. International: pick ONE collection method and confirm, before quoting, that it works for a Nigerian recipient, what it charges and how long money takes to arrive. Do not quote an international customer until you know this.
- [ ] **Invoices.** Keep a simple numbered invoice or receipt for every payment (date, customer, package, amount, currency).
- [ ] **Tax and records.** Keep records of all income. Check what registration or tax obligations apply to you; this is not tax advice.
- [ ] **AI and tools disclosure.** State in the terms what tools you use and that no customer file is sent to an AI provider unless the customer agreed first (Phase 3b onwards). Today none is.
- [ ] **Where files live.** Real customer files go only in `customer-jobs/` (ignored by Git). Never commit them, never paste them into a public chat or a demo, never use them as test data.

## 3. The workflow at a glance

Status values (use them in `jobs.csv`): `enquiry` > `sample_requested` > `sample_delivered` > `quoted` > `agreed` > `deposit_paid` > `received` > `in_progress` > `in_review` > `delivered` > `revision` > `closed` (or `lost`).

1. Enquiry or reply (see `OUTREACH_PLAN.md`).
2. Free sample on up to 10 of THEIR products (they send a small CSV). Deliver the same files as a real job.
3. Quote one price from `PACKAGES.md` and the terms (`templates/quote-and-terms.md`). Ask for a written yes.
4. Intake: send `templates/customer-intake-checklist.md`; wait for a file that passes it.
5. Deposit confirmed (or full payment, per package terms).
6. Create the job folder: `npm run new-job -- <short-name> ng` (or `intl`).
7. Process (runbook, section 5), quality-check (`templates/internal-job-checklist.md`), export.
8. Deliver (`templates/delivery-and-followup-messages.md`), after the final payment is confirmed.
9. One revision round if asked.
10. Ask for feedback (`templates/feedback-form.md`), record willingness to pay and what they would want next.
11. Update the trackers and the evidence log. Delete or archive the customer's files by the date promised in the terms.

## 4. Where records live

| Record | Template (committed) | Real data (NOT committed) |
| --- | --- | --- |
| Prospects | `docs/templates/prospects.csv` | `customer-jobs/_tracking/prospects.csv` |
| Jobs | `docs/templates/jobs.csv` | `customer-jobs/_tracking/jobs.csv` |
| Evidence log | `docs/templates/evidence-log.csv` | `customer-jobs/_tracking/evidence-log.csv` |
| Time log for one job | `docs/templates/job-time-log.csv` | `customer-jobs/<job>/time-log.csv` |

`npm run new-job` copies the templates into place and refuses to run if `customer-jobs/` is not ignored by Git.

## 5. Job runbook (in the tool)

Start both servers (`npm run dev:server`, `npm run dev:client`), open http://localhost:5173. Time every step in `time-log.csv`; the "measured" column is filled in by the dry run, not guessed.

| Step | What to do | Measured minutes |
| --- | --- | --- |
| 1. Intake check | Open the customer's CSV in a spreadsheet; check the intake checklist; confirm product count is within the package limit; look for personal data. | to measure |
| 2. Upload | Upload the CSV; check row and column counts match the spreadsheet. | to measure |
| 3. Mapping | Confirm each column mapping, especially price (never a cost column). | to measure |
| 4. Data check | Note blocked/shifted rows; ask the customer to fix and resend them, or leave them out and report. | to measure |
| 5. Catalogue review | Read missing-field and spelling findings; decide which tidy-ups to offer (nothing is ticked by default). | to measure |
| 6. Duplicates | List groups for the customer to decide. Never merge or delete. | to measure |
| 7. Tidy-ups | Tick only agreed ones; read the before/after preview. | to measure |
| 8. Drafts | Generate template drafts; **edit each one by hand** to the writing standard (section 6); read every warning. | to measure, **per product** |
| 9. Approve | Approve only texts you have read; reject or leave unapproved when facts are missing. | to measure |
| 10. Export | Fill customer name, your name, package name and feedback link; export; copy the delivery note. | to measure |
| 11. QA | Run the delivery QA checklist (section 7). | to measure |
| 12. Deliver | Send files and note, record the status and time. | to measure |

**Honest note on time:** until Phase 3b, step 8 is hand-editing and will be the largest block of time. Price it in (see `PRICING_TEST.md`). Decisions are held in the browser until Phase 7, so a refresh loses them: finish a job in one sitting, or export a partial result before you stop.

## 6. Writing standard for edited text

- Use only facts that are in the customer's file. Do not look anything up. Do not guess.
- Never change a model number, price, storage, warranty, condition, stock or delivery detail. Copy model numbers exactly.
- Title pattern: Brand + product line/model + the one or two specs that distinguish it + colour/variant, with the condition in brackets when the file gives it (for example `Apple iPhone 13 128GB Black (UK Used)`). Do not repeat words.
- No superlatives or hype ("best", "amazing", "top quality", "original", "authentic") unless the customer's own data says so.
- No promises about delivery, stock, returns or warranty unless that exact promise is in the file; if so, copy it, do not extend it.
- SEO title up to 60 characters, meta description up to 155 characters (the screen counts them).
- Plain, short sentences. Keep the file's own spelling of the product name where it is a model name.
- If the file is missing something the text would need (storage, condition, model), leave it out of the text and leave the draft unapproved with a note for the customer.
- If two columns disagree (title says 256GB, storage column says 128GB), do not choose. Flag it to the customer.

## 7. Delivery QA checklist (short form; the full one is `templates/internal-job-checklist.md`)

- [ ] Original columns in the catalogue CSV are identical to the received file (spot-check at least 10 rows, or all if fewer).
- [ ] Only approved rows have `cp_` text; every approved row says `OK` in `cp_checks`.
- [ ] No price, stock, warranty, condition or model value differs from the source.
- [ ] No invented numbers, claims or delivery promises in any text (read each one again).
- [ ] Left-out rows and missing prices in the note match the report.
- [ ] Both CSVs open correctly in Excel or Numbers or Google Sheets (naira sign shows, columns line up).
- [ ] Delivery note has the right customer, package, your name; no example text left.
- [ ] No other customer's data is in any file; files are named for this job only.
- [ ] Final payment confirmed (if required).

## 8. After delivery: learning rules (what decides what to build next)

Record every request in `evidence-log.csv`. Use these rules, not mood:

| What you observe | What it means | What to do |
| --- | --- | --- |
| Hand-editing text is >50% of job time for most jobs | The text step is the real bottleneck | Do Phase 3b (live AI test) next |
| 2 or more paying customers ask for the same missing thing (for example captions, Shopify import format, image alt text) | Repeated demand | Consider a paid add-on, then build it |
| Customers re-upload corrected files more than once | Intake is too loose | Tighten intake and add a validation step before quoting |
| Customers ask to keep working on one catalogue over months | Accounts and saved brand profiles may matter | Consider Phase 7, only after a second paid job |
| Customers say yes to the sample but never pay | Price, trust or payment method problem, not a feature problem | Run the price-test conversation in `PRICING_TEST.md` |
| Nobody replies to outreach | Message, list or channel problem | Fix outreach, not code |

Do not start Phases 6 to 10 until at least one customer has paid or clearly asked for them in writing.

## 9. Metrics (keep it to these)

Prospects contacted; replies; samples delivered; quotes sent; paid jobs; revenue in each currency and gross; minutes per product (measured); revisions requested; feedback score; willingness-to-pay answers.

## 10. Limits of the tool today (tell customers plainly when relevant)

- Decisions live in the browser only; a refresh loses them.
- Export is always comma-separated, UTF-8, blank rows dropped; rows that look shifted are left out and reported.
- Text is drafted from the file's own facts; it cannot add specifications. A thin file gives thin text.
- No AI is used in drafts yet; the Anthropic adapter has never been run live.
- No store upload, no images, no marketplace formats.
- Not tested on very messy real-world files yet; the sample file is synthetic.
- Opening the exports in Excel, Numbers or Google Sheets has not yet been confirmed on your Mac, so check every file yourself before you send it.
