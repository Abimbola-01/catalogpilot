# Willingness-to-pay test and price adjustment

Goal: find out whether real businesses will pay for this, and roughly how much, with the least effort and no extra software.
Prices below come from `docs/PACKAGES.md`. They are test prices, not proven market prices. With only a handful of conversations, results are **anecdotes, not statistics**. Treat them as direction.

## 1. What counts as evidence (strongest to weakest)

| Level | Evidence | Counts as willingness to pay? |
| --- | --- | --- |
| 5 | Money received (deposit or full payment) | Yes - the only real proof |
| 4 | Written yes to a specific price and terms, and they ask for payment details | Yes, strong |
| 3 | After seeing their own sample they ask "how much?" and later reply to a quote with questions about scope, not whether | Moderate |
| 2 | Says it looks good, "maybe later", "send details" | Weak |
| 1 | Compliments, likes, "interesting" | Not evidence |

Report revenue and evidence by level. Do not count level 1 and 2 as demand.

## 2. The test, step by step

1. **Free sample first** (up to 10 of their products, once per business). It proves the work and gives you real time data.
2. **Ask before you reveal the price** (one question, in the sample delivery message): "If this were done for your whole catalogue of about [N] products, what would you expect to pay?" Write the answer down word for word. People often name a number lower or higher than yours.
3. **Quote ONE price** from the test cells below. Never quote a range. Send the terms with it.
4. **Say what is included and excluded** in one short paragraph so the price is compared to the right thing.
5. **Wait; follow up once** after 3 days and once more after 7 days, then stop.
6. **Record the outcome and the reason** in `evidence-log.csv` within the same day: paid, yes-no-payment, asked-for-lower, asked-for-more-scope, no-reply, declined (why).
7. **Run the 5-minute feedback conversation** with anyone who paid and with anyone who declined after seeing a sample (`templates/feedback-form.md`).

## 3. Price test cells (rotate, do not guess who "can afford" more)

Assign test cells in order of quotes sent, not by how wealthy someone seems.

| Quote number | Package A (NGN, up to 100 products) | Package B (USD, up to 200 products) |
| --- | --- | --- |
| 1st, 4th, 7th ... | ₦50,000 | $149 |
| 2nd, 5th, 8th ... | ₦75,000 | $199 |
| 3rd, 6th, 9th ... | ₦100,000 | $249 |

Do not change the cells until you have sent at least 6 quotes per package, unless a pattern is overwhelming (see section 5). Record the cell in `jobs.csv` (`quoted_price`).

## 4. Price floor (do not sell below your cost of time by accident)

1. Measure real minutes per product from the timed dry run, then from the first real jobs.
2. Hours per job = measured minutes per product x products in the package / 60.
3. Floor price = hours per job x your minimum hourly value + direct costs (data, internet, payment fees, any AI cost after Phase 3b) + a margin you choose.
4. If a test price is below the floor, either raise the price, shorten the product limit, or cut scope. Do not cut accuracy checks.

Worked illustration (every number is a **placeholder to replace**, not a measurement): if the measured time were 6 minutes per product, a 100-product job would take 10 hours. At a placeholder hourly value of ₦3,000 that is ₦30,000 of time before costs and margin. Your own measured time and your own hourly value replace these figures.

## 5. Path to $1,000 gross (arithmetic only)

Gross revenue is what customers pay, before fees and costs. Fill in today's exchange rate yourself; do not rely on a remembered one.

- Package B jobs needed: 1,000 / price. At $149, $199, $249 that is 7, 6 or 5 jobs (rounded up).
- Package A jobs needed: (1,000 x exchange rate) / price. With a purely illustrative rate of ₦1,500 per $1 (check the real rate), ₦50,000, ₦75,000 and ₦100,000 would be about 30, 20 and 15 jobs.
- A mix is likely. The arithmetic shows that, at these test prices, international jobs reach $1,000 with far fewer customers, and that Nigerian jobs need a lot more volume or a higher price or a bigger scope. Whether either is achievable is exactly what this test finds out.

## 6. How to adjust prices (guidance, not statistics)

| What you see | Likely meaning | Adjustment |
| --- | --- | --- |
| Several accepted at the top cell, no price questions | Priced low or value is clear | Test one step higher for the next 3 quotes; consider adding scope (more products, captions) at a higher price |
| Accepted at all three cells about equally | Price is not the deciding factor | Move toward the middle/top; focus on speed and trust |
| Most decline after the sample and cite price | Price above their budget | Offer a smaller package (fewer products), not a discount on the same scope |
| Most decline and cite trust ("how do I know?") or do not reply to the quote | Proof or payment trust problem | Improve proof: a sample on their products, a clear terms message, part-payment; do not lower the price yet |
| They want more products than the limit | Package is too small | Add a larger tier with a quoted price per extra block |
| They only want titles, not the whole file | Scope too broad for some | Offer a smaller package; record the request |
| Jobs take much longer than measured | Underpriced | Raise price or tighten input requirements |
| No one replies to outreach | Not a pricing problem | Fix list and message first (`OUTREACH_PLAN.md`) |

Rules:
- Never change a price because of one conversation. Need at least 5 quotes per package, or a clear repeated reason.
- Change one thing at a time (price, scope or message), and write the change and date in `evidence-log.csv`.
- Never discount to win a sale without recording it as a deliberate test.
- Do not tell a prospect a price that "other customers paid" until it is true.

## 7. Evidence to collect for every prospect who reaches a sample

- Business type, market, store platform, approximate product count.
- What problem they say they have (their words).
- Their answer to "what would you expect to pay?" (before they see your price).
- The price cell you quoted.
- Their reaction and the stated reason for the outcome.
- What they compared it to (doing it themselves, a staff member, a freelancer, a tool).
- Whether they would want it again (monthly/quarterly) and what they would want added.
- Time you spent (from `time-log.csv`).

## 8. Weekly review (15 minutes, every Sunday)

Update counts: prospects contacted, replies, samples, quotes, paid. Look at `evidence-log.csv`. Decide the next 7 days of outreach. If there are fewer than 10 outreach messages sent this week, that is the problem to fix first.
