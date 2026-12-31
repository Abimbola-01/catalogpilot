# CatalogPilot

CatalogPilot is an AI-powered e-commerce catalogue improvement tool. It aims to help online retailers turn messy product spreadsheets into accurate, consistent, SEO-friendly product catalogues.

**Initial market:** Nigerian gadget retailers and online sellers.

## Status

Phases 0 to 4 are complete, including AI suggestions. Try it with `samples/quality-catalogue.csv`. There is no approval of AI text or export yet.

## Run locally

Needs Node 24 (`nvm use`). From the project folder:

    npm ci
    npm run dev:server   # Terminal window 1
    npm run dev:client   # Terminal window 2, then open http://localhost:5173

Checks: `npm run typecheck`, `npm test`, `npm run build`.

To try AI suggestions for free: `cp .env.example .env`, set `AI_PROVIDER=mock`, restart the server. For real AI see [Deployment](docs/DEPLOYMENT.md).

## Stack

React, TypeScript, Vite, Tailwind CSS, Node.js, Express, Supabase, Papa Parse, Zod and Vitest.

## Principles

- Original catalogue data is preserved.
- Product facts are never invented. Missing or contradictory details are flagged.
- AI suggestions are kept separate from original data.
- A person approves everything before export.

## Documentation

- [Product spec](docs/PRODUCT_SPEC.md)
- [Roadmap](docs/ROADMAP.md)
- [Progress](docs/PROGRESS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Testing](docs/TESTING.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Decisions](docs/DECISIONS.md)
- [Handover](docs/HANDOVER.md)

## Review and export
Review each product, approve it, then download the approved CSV and a validation report.

## Paid service
See [docs/SERVICE.md](docs/SERVICE.md). Prices are untested hypotheses.
