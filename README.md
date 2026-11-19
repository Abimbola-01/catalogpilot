# CatalogPilot

AI-powered e-commerce catalogue improvement tool. It helps online stores turn messy product
spreadsheets into accurate, consistent, SEO-friendly and sales-ready catalogues.
First market: Nigerian gadget retailers and online sellers.

**Status: Phase 0 verified. Phase 1 in progress: Phases 0 to 3a verified; Phase 4 (approve, export catalogue and validation report) built.**
No accounts, saving or payments yet, accounts, database or payments yet. See `docs/PROGRESS.md` for the real status.

## Requirements

- **Node.js 24** (see `.nvmrc`; minimum 20.19). Verified working on macOS 10.15.7 with Node 24.18.0
  and npm 11.16.0. See `docs/DECISIONS.md`.
- npm 11 (ships with Node 24)
- Git

## Setup

```bash
# from the repository root
npm install
cp server/.env.example server/.env   # optional: defaults work without it
```

## Commands (run from the repository root)

| Command | What it does |
| --- | --- |
| `npm run dev:server` | Starts the API on http://localhost:3001 (auto-restarts on changes) |
| `npm run dev:client` | Starts the web app on http://localhost:5173 |
| `npm test` | Runs the server tests (Vitest + Supertest) |
| `npm run typecheck` | Type-checks server and client |
| `npm run build` | Builds server (`server/dist`) and client (`client/dist`) |

Run `dev:server` and `dev:client` in **two separate terminal tabs**.

Tip: when pasting commands into zsh (the macOS default shell), do not paste trailing `# comments`;
zsh passes them to the command and breaks it.

## Verify it works

1. Start both dev commands.
2. Open http://localhost:5173 - you should see "API status: ok (catalogpilot-api)".
3. Open http://localhost:3001/api/health - you should see JSON with `"status":"ok"`.

## Try it with sample data

With both dev servers running, open http://localhost:5173, click **Choose CSV file** and pick
`sample-data/messy-gadgets.csv` (synthetic, deliberately messy; see `sample-data/README.md`). Then review the
column mapping below the preview, confirm it, and press **Check my data** to see the data check and catalogue review. `sample-data/review-test.csv` shows the review findings and `sample-data/duplicates-test.csv` the duplicate groups. Section 6 previews optional tidy-ups and section 7 writes draft titles, descriptions and SEO text. Section 8 exports your catalogue and a validation report.

## Export

After you approve or reject each draft, section 8 prepares two CSV files: your **catalogue** (your original columns exactly as uploaded, plus separate `cp_` columns for status, approved text and accepted tidy-ups) and a row-by-row **validation report**. Only approved text is exported. Decisions live in the browser only: refreshing the page or changing the column mapping clears them, so export before you close the page.

## AI writing (optional)

By default drafts come from plain templates built only from your data: no AI, no key, no cost. To use AI, set `AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY` in `server/.env` (see `server/.env.example` and `docs/DEPLOYMENT.md`). The key stays on the server. Every draft, AI or template, is checked against your data for invented numbers, model numbers, prices, condition, warranty and delivery claims. `sample-data/mapping-test.csv` shows the mapping safety checks.

## Project structure

```
catalogpilot/
  client/   React + TypeScript + Vite web app
  server/   Node + TypeScript + Express API
  sample-data/  synthetic CSV files for testing
  docs/     product, architecture, testing, deployment and decision docs
```

## Security basics

- Secrets live only in `server/.env` (git-ignored). Never commit `.env` files.
- Only `server/.env.example` (no real values) is committed.
- AI provider keys, when added, stay on the server and never reach the browser bundle.

## Documentation

`docs/PRODUCT_SPEC.md`, `docs/ROADMAP.md`, `docs/PROGRESS.md`, `docs/ARCHITECTURE.md`,
`docs/TESTING.md`, `docs/DEPLOYMENT.md`, `docs/DECISIONS.md`

## Selling the service by hand (Phase 5)

CatalogPilot is first used as a paid, manual catalogue clean-up service. There is no website checkout, billing or subscription.

- Packages, limits and test prices: `docs/PACKAGES.md` (the one place to change them).
- How to run a job: `docs/SERVICE_PLAYBOOK.md`. Messages, checklists and trackers: `docs/templates/`.
- Outreach: `docs/OUTREACH_PLAN.md`. Willingness-to-pay test: `docs/PRICING_TEST.md`.
- Demo for prospects (fictional data only): `sample-output/` and `docs/demo/DEMO_REPORT.md`.

Commands (from the repository root):

- `npm run sample` regenerates `sample-output/` from the fictional sample file.
- `npm run new-job -- <short-name> ng` (or `intl`) creates a private job folder under `customer-jobs/`, which Git ignores. Never commit customer files.
