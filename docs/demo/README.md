# Demo and sample project

Everything here is **fictional**. It exists so you can show prospects what a delivery looks like, and so you can practise and time a whole job without touching anyone's real data.

| Item | Where | Notes |
| --- | --- | --- |
| Messy fictional input | `sample-data/messy-gadgets.csv` | 16 made-up products; includes shifted rows, missing prices, duplicates, spelling differences |
| Example deliverable (generated) | `sample-output/messy-gadgets/` | Catalogue CSV, validation report CSV, delivery note |
| Before/after summary (generated) | `sample-output/BEFORE_AFTER.md` | Created by `npm run sample` |
| Demonstration report (written for customers) | `docs/demo/DEMO_REPORT.md` | Numbers copied from the generated files |

## Rules for demos and test fixtures

- Never put a real customer's file, product list, price list, name, phone number, email or contact details in `sample-data/`, `sample-output/`, `docs/demo/`, `docs/templates/` or any test. A test (`server/src/privacyGuard.test.ts`) scans for emails and Nigerian phone-number patterns and checks the tracker templates contain headers only.
- Real files live only in `customer-jobs/`, which Git ignores.
- If a customer agrees to be a case study, ask for written permission, remove names and identifying details, and still keep the original file out of Git.

## How to practise the timed dry run

1. `cd ~/Projects/catalogpilot`, `pwd`, then `npm run new-job -- dry-run ng`.
2. Copy `sample-data/messy-gadgets.csv` into `customer-jobs/<date>-dry-run/01-received/`.
3. Process it in the app and fill in `time-log.csv` with real start and end times for each step.
4. Divide total minutes by the number of products you approved. That is your first measured minutes-per-product. It is a small, synthetic sample, so repeat on a larger file before pricing from it.
