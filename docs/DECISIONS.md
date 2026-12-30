# Decisions

| # | Decision | Reason | Status |
|---|---|---|---|
| 1 | Restart from Phase 0 | Owner's choice | Decided |
| 2 | Use Node 24 | Already runs on this Mac. Risk: official support needs macOS 13.5+ | Decided |
| 3 | main stays stable; one branch per phase | Easy to review and undo | Decided |
| 4 | Hosted Supabase, no local Docker | Keeps the laptop setup light | Decided |
| 5 | TypeScript 6, not 7 | 7 ships a native compiler not checked on macOS 12 | Decided |
| 6 | No router or CORS package | Not needed yet | Decided |
| 7 | Parse CSV in the browser | Seller data stays on their computer; no upload handling or storage to secure | Proposed |
| 8 | No automatic column matching | Similar names do not guarantee the same meaning | Proposed |
| 9 | Only product name is required | Real seller files are often incomplete; other gaps are warnings | Proposed |
| 10 | No single quality score; show counts | A score would suggest accuracy the checks cannot measure | Proposed |
| 11 | Approved changes are stored separately from the file | Original preserved; every change can be undone | Proposed |
| 12 | Unusual prices are not judged; only unreadable, zero or negative | No clear rule for "too high" or "too low" | Proposed |
| 13 | Capitals follow the column's majority; ties and different wordings are only flagged | Avoid guessing a seller's naming | Proposed |

## Risks
- Phase 4 export must guard against spreadsheet formula injection (cells starting =, +, -, @).
- macOS 12 no longer gets Apple security updates.
- VS Code is deprecating macOS 12; updates are expected to stop.
- If Node 24 misbehaves, fall back to Node 22, which reaches end of life on 30 April 2027.
- The repository is public: no customer data, keys or private business files.

| # | Decision (Phase 4) | Reason | Status |
|---|---|---|---|
| 14 | AI before review and export | Owner instruction | Decided |
| 15 | Own provider interface, plain fetch, no AI SDK | Replaceable, no new dependencies | Decided |
| 16 | Unsupported claims are shown and marked, not silently edited | The person can see what the AI got wrong | Decided |
| 17 | SKU, URL, unmapped columns never sent; price only for captions | Send as little as possible | Decided |
| 18 | One product per request, 10 per click, no automatic retry | Cost control | Decided |

Risk: word checks miss inventions outside their lists, wrong word order or swapped meanings. Human review stays mandatory.

## Phase 5 (proposed)
- Export approved products only; new text goes in `catalogpilot_*` columns, originals are not overwritten.
- Approved cleanups do apply to original columns.
- Same separator, UTF-8 with BOM, CRLF, all cells quoted. Blank rows are left out; extra cells get “Extra column N”.
- Formula-like cells get a leading apostrophe, listed in the report.
