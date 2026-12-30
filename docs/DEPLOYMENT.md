# Deployment

Nothing is deployed. The `/api` proxy exists only in development, so hosting must route `/api` to the server. Hosting will be chosen when there is something to host, after checking current terms allow commercial use.

Secrets go in environment variables, never in Git.

## AI setup
Copy `.env.example` to `.env` and set `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`. Set a spending limit in the provider's account. Restart the server after changes.

The API has no login. Do not put it on the public internet until accounts and per-user limits exist.

Phase 5 adds no settings. Export runs in the browser.
