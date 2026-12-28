# CatalogPilot

CatalogPilot is an AI-powered e-commerce catalogue improvement tool. It aims to help online retailers turn messy product spreadsheets into accurate, consistent, SEO-friendly product catalogues.

**Initial market:** Nigerian gadget retailers and online sellers.

## Status

Phase 2 (CSV upload, column mapping, validation): verified on the owner's Mac. Try it with `samples/messy-catalogue.csv`.

## Run locally

Needs Node 24 (`nvm use`). From the project folder:

    npm ci
    npm run dev:server   # Terminal window 1
    npm run dev:client   # Terminal window 2, then open http://localhost:5173

Checks: `npm run typecheck`, `npm test`, `npm run build`.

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
