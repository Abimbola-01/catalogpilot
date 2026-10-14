# Product Specification

## Users
- **Primary:** Nigerian gadget and electronics retailers and online sellers with messy product spreadsheets.
- **Later:** small agencies and international sellers.

## Problem
Product spreadsheets have inconsistent titles, missing fields, duplicates and weak descriptions.
This costs search visibility and sales, and fixing it by hand is slow.

## Core features (built in phases; none exist yet)
1. CSV import, column mapping and validation
2. Cleanup, missing-field warnings, duplicate candidates
3. Title, description, SEO title/meta and optional WhatsApp/social captions (AI, editable)
4. Human review and approval, then CSV export with validation report
5. Later: saved brand profiles, accounts, usage limits, payments

## Non-negotiable rules
- Never fabricate product facts. Never silently change model numbers, prices, storage,
  warranty, condition, availability or delivery promises.
- Missing, contradictory or ambiguous data is flagged for human review.
- Source data and AI suggestions are always visibly distinct.
- Human approval is required before export.
- Validate file type, size, row count and values. Do not send unnecessary personal data to AI providers.

## Acceptance criteria - Phase 0
- [x] `GET /api/health` returns `{"status":"ok", ...}` (confirmed by owner)
- [x] Web page shows API status (confirmed by owner)
- [x] Tests, typecheck and build pass on the owner's own machine (confirmed by owner)
