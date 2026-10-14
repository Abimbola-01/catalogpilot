# Deployment

**Not deployed. No hosting chosen yet.** Hosting is decided in Phase 6 after checking
current pricing, Nigerian latency and commercial-use terms.

## Environment variables (server)
| Name | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test` or `production` |
| `PORT` | `3001` | API port |

Future variables (AI provider key, Supabase keys) will be server-only and never committed.

## Production build
`npm run build` produces `server/dist` (run with `npm run start -w server`) and `client/dist` (static files).
Production hosting should use a currently supported Node LTS version (the project requires Node 20.19 or newer).
