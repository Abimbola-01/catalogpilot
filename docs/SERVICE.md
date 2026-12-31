# Paid service playbook

## Packages (price hypotheses, not validated)
| Package | Products | Price (NGN) | Turnaround* | Includes |
|---|---|---|---|---|
| Pilot (once per seller) | 10 | 5,000 | 2 working days | cleanup, titles, descriptions, report |
| Small cleanup | 25 | 20,000 | 3 days | cleanup, duplicate and missing-info report |
| Medium improvement | 100 | 65,000 | 5 days | Small + titles and descriptions |
| Large optimisation | 300 | 150,000 | 10 days | Medium + SEO titles and meta descriptions |
| Product SEO | 25 | 15,000 | 3 days | SEO titles and meta descriptions only |
| Premium preparation | 50 | 60,000 | 5 days | all content including WhatsApp and social captions |

*From receiving the file AND answers to our questions.
All packages: one revision round, requested within 7 days, limited to the delivered products. New products or changed facts are a new job.
Not included: photography, price or spec research, uploading to the store, any promise of ranking or sales.
Payment: pilot in full up front; others 50% to start, 50% before final files.

## Delivery
1. Agree package and price in writing. Get permission to process the file.
2. Save the original in `customer-jobs/CP-001/original/` (git-ignored). Never edit it.
3. Open the Job sheet, set reference and package, then upload a copy.
4. Map columns, check the quality report, send the seller one list of questions.
5. Edit, review and approve. Your approval is not the seller's: send them the CSV and report.
6. Tick the checklist, mark Delivered, save the CSV, report and job record in the job folder.
7. Review edits are lost on reload: finish and download in one sitting, or split large files.

## Customer files
- Ask only for product columns. No customer, staff, supplier-cost or payment data.
- AI suggestions send product details to the server and its provider: tell the seller first, or skip AI.
- Never use a seller's file as a demo without written permission.
- Delete job files 30 days after delivery. Check Nigeria Data Protection Act duties before scaling.

## Demonstration (5 minutes)
Use `samples/demo-before.csv`. Say "this is made-up sample data". Show upload, quality report, one duplicate, one edit, approval, then `demo-after.csv` and `demo-report.txt`.

## Outreach (first two weeks)
30 sellers: 10 Instagram gadget sellers, 8 independent electronics stores, 6 WooCommerce, 6 Shopify. 5 a day, personalised, one follow-up after 3 days and a last one after 7.
- Instagram / independent stores: ask how they keep prices and specs straight across posts and lists.
- WooCommerce / Shopify: point to one specific, visible problem on a product page. These stores can export a CSV.

**First message:** "Hello [name], I'm Abimbola. I help gadget sellers tidy product lists: duplicates, missing details, clearer titles. I noticed [specific thing]. Is keeping product info accurate a problem for you?"

**Follow-up:** "Hello [name], following up once. I can clean up 10 of your products for ₦5,000, and you approve every change. Would that be useful?"

**Last message:** "I'll leave it here, [name]. If your product list becomes a headache, message me any time."

**Pilot offer:** 10 products, ₦5,000, 2 working days, one revision, cleaned CSV and report. You approve everything. No sales or ranking promise.

## Interview questions
1. Where does your product list live, and who updates it?
2. Tell me about the last time wrong or missing product information caused trouble.
3. How long did you spend on listings last week?
4. What have you tried? What did it cost?
5. Have you paid anyone for this kind of work?
6. Can you send a file with 10 products? (A commitment test.)
7. The pilot is ₦5,000. Shall we start? (Then stop talking.)

## Feedback template
Job ref / What was useful / What was wrong / What did you still have to fix / Would you pay this price again (yes, no, why) / What would you pay for next / May we quote you (yes or no)

## Metrics
Log each seller in `customer-jobs/pipeline.csv`:
`code,segment,contacted,replied,meeting,sample_received,paid_pilot,revenue_ngn,delivery_minutes,repeat,feedback`
Review weekly: counts for each, revenue collected, average delivery minutes.
$1,000 is about ₦1.39m at the official rate of 29 December 2026 (₦1,390/$), for example about 21 Medium jobs.
Checkpoint after 30 contacts: no replies means change the message; replies but no payment means change the offer or segment.
