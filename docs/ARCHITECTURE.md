# Architecture (proposed, not built)

    client/  React + TypeScript + Vite + Tailwind
    server/  Node + TypeScript + Express
    docs/

One repository using npm workspaces. The browser calls the server; only the server holds API keys and talks to the AI provider. Supabase (hosted) is added when accounts or saved data are needed. No Docker or microservices.
