# Outreach plan

Goal: get real catalogue files from real sellers for a free sample, then paid jobs. One message does not make a pipeline: one message and no reply so far tells you nothing yet.
Message wording is in `docs/templates/outreach-messages.md`. Prices are never in first messages.

## 1. Targets for the first two weeks

| Segment | Who | Target contacted | Why |
| --- | --- | --- | --- |
| A. Nigerian gadget retailers | Phone, laptop, accessory and gadget sellers with an online presence (Instagram, Facebook, WhatsApp Business, their own store, marketplace shops) in Lagos and other cities | 20 | Closest to your knowledge and language |
| B. International small e-commerce | Small online stores selling electronics or gadgets (Shopify, WooCommerce and similar) with messy public listings | 15 | Package B reaches $1,000 with fewer customers |

Pace: 5 well-personalised messages per working day, about 45 minutes. Use the rest of your development time for code only after those are sent.
If you have sent fewer than 10 messages in a week, outreach is the task, not code.

## 2. Rules before sending

- **Remzy Consult:** do not use Remzy's customers, supplier contacts, files or accounts. Do not pitch direct competitors of your employer until you have checked your employment terms.
- Send **individually**, never in bulk, never to groups, never to lists you bought or scraped. Use a business's public business contact (business WhatsApp, Instagram DM, a business email such as info@ or hello@).
- Say who you are and that it is a small service. Offer an easy way to say no. If someone says stop, record `opted_out` and never message again.
- Personalise with something **true and respectful** that you can see publicly. Never mock their listings.
- Never claim results, rankings, customers or experience you do not have. You can say: "I am starting this service and am offering a free sample for feedback."
- International emails: identify yourself clearly, no deceptive subject lines, include a one-line opt-out. Rules differ by country; this is not legal advice.

## 3. Finding and qualifying prospects (20 minutes per 5 prospects)

Sources: Instagram and Facebook business pages, marketplace shop pages (check the marketplace's rules about contacting sellers), Google search for gadget stores, store directories, public Shopify/WooCommerce stores.
Qualify only if they: sell 20 to 200+ products; have visible catalogue issues; can be reached on a business channel.

Visible, respectful observations (write down exactly what you saw):
- Same product listed twice with different titles.
- Inconsistent capitalisation or spelling of brands and storage (iphone / iPhone, 128gb / 128GB).
- Products with no description or a copied supplier description.
- Missing storage, condition or model in titles.
- No meta description or very long product titles (visible in page source or search results).

Record each prospect in `customer-jobs/_tracking/prospects.csv` (template: `docs/templates/prospects.csv`).

## 4. Cadence for each prospect

| Day | Action |
| --- | --- |
| 0 | First message (personalised, one observation, free sample offer of up to 10 of THEIR products) |
| 3 | Follow-up 1 (add one new useful point, not "just checking in") |
| 7 | Follow-up 2 (short, gives them an easy exit) |
| After | Stop. Mark `no_reply`. You may try once more after 60 days with something new |
| On reply | Reply within a few hours; ask for a small CSV (or screenshot list of 10 products) and offer the intake checklist |
| Sample delivered | Ask for feedback and the "what would you expect to pay?" question before quoting (see `PRICING_TEST.md`) |
| 24 hours after quote | Short check; one more after 3 days; then stop |

## 5. If a prospect sends a catalogue for a sample

1. Confirm it is their data and they may share it. Ask them to remove personal data.
2. `npm run new-job -- <short-name> ng` (or `intl`) and keep their file only in that folder.
3. Process only up to 10 products. Time it.
4. Deliver the same kind of files as a paid job, with the delivery note.
5. Ask the one price question, then the feedback form. Record everything.

## 6. Handling common replies

| They say | You say (adapt) |
| --- | --- |
| "How much?" | "I am testing prices. Could you tell me roughly how many products you have and what you'd expect to pay for something like this? I'll send a sample on 10 of your products first, free." |
| "Do you use AI?" | Tell the truth for the current state: "I use a tool to check the file and draft text from the facts in your own file, and I edit and check every text myself. I do not send your file to an AI service." (Change only after Phase 3b and with the customer's agreement.) |
| "Can you improve my sales?" | "I can make your listings consistent and complete. I cannot promise sales or rankings." |
| "I can do it myself" | "Of course. If you would like a second pair of eyes, I'll check 10 products free and show what I found." |
| "Send me samples of your work" | Send the fictional demo (`sample-output/` and `docs/demo/DEMO_REPORT.md`), clearly labelled as made-up data. |
| "Not now" | Thank them; set a reminder in 60 days. |

## 7. What to track

Contacted, replied, sample requested, sample delivered, quote sent, paid, delivered, feedback, lost with reason. Weekly numbers go in the Sunday review. Targets are activity targets (messages sent, samples delivered); the revenue target is a goal, not a guarantee.

## 8. Checkpoints (stop and change the approach if)

- 20 messages sent and 0 replies: change the message or segment (send 10 more with a new first line before touching code).
- Replies but nobody sends a file: your sample ask is too big. Offer to start from 5 products or a list of titles.
- Samples delivered but no quotes accepted: run the price conversation in `PRICING_TEST.md`; interview the people who declined.
- Paid jobs but time per product is high: fix step 8 of the runbook (Phase 3b may be justified).
