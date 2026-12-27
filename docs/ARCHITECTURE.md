# Architecture

    client/  React, TypeScript, Vite, Tailwind (port 5173)
    server/  Express, TypeScript, Zod (port 3001, this computer only)
    shared/  Type declarations used by both (no runtime code)

npm workspaces. In development Vite forwards `/api` to the server, so no CORS setup is needed.

- `server/src/app.ts`: routes. `index.ts`: starts listening.
- `config.ts`: validates environment variables. `errors.ts`: request validation and central error handling.
- Navigation uses the URL hash; no router library yet.

Supabase and AI are not set up.
