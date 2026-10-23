# Deployment

**Not deployed. No hosting chosen yet.** Hosting is decided in Phase 6 after checking
current pricing, Nigerian latency and commercial-use terms.

## Environment variables (server)
| Name | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test` or `production` |
| `PORT` | `3001` | API port |

| `AI_PROVIDER` | `template` | `template` (no AI, no key, no cost) or `anthropic` |
| `ANTHROPIC_API_KEY` | not set | Required when `AI_PROVIDER=anthropic`. Server only. Never commit it. |
| `AI_MODEL` | `claude-haiku-5-5` | Model used for AI writing. Check current names and prices at https://docs.claude.com before relying on it. |
| `AI_MAX_ROWS_PER_REQUEST` | `10` | Products written per button press (1 to 25) |
| `AI_DAILY_ROW_LIMIT` | `200` | Products AI may write per day (UTC), counted in server memory; it resets on restart and applies only to AI providers |

Future variables (Supabase keys) will be server-only and never committed.

### Using AI writing
1. Create an API key with your provider and set a spending limit in the provider's own dashboard. Do not rely only on `AI_DAILY_ROW_LIMIT`.
2. Put the key in `server/.env` (git-ignored), set `AI_PROVIDER=anthropic`, restart the server. It prints "Content writer: AI (model)".
3. If the key is wrong the app shows "The AI provider rejected the server's API key". The key is never printed or sent to the browser.
4. Check that your card can pay the provider (some providers bill in US dollars) before promising AI-written work to customers.

### What is sent to an AI provider
Only: product name, brand, model, category, storage, condition, warranty and the seller's description (first 1,500 characters), with
phone numbers, emails and links removed. Price, stock and SKU are never sent. Tell customers in your service terms that product text is
processed by a third-party AI provider. The provider's own data-retention terms apply, so read them for the plan you use.

## Production build
`npm run build` produces `server/dist` (run with `npm run start -w server`) and `client/dist` (static files).
Production hosting should use a currently supported Node LTS version (the project requires Node 20.19 or newer).


## Export size and memory
`POST /api/export` accepts up to a 16 MB JSON body (the 2 MB file, which grows when escaped, plus approved text for up to 5,000 products). All
other routes accept 100 KB of JSON. Nothing is stored on the server; the files are built in memory and returned. Decisions live in the browser
only, so refreshing the page loses them until saved projects arrive in Phase 7.
