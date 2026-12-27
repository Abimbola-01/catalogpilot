# Handover

## Project
CatalogPilot turns messy product spreadsheets into accurate, consistent, SEO-friendly catalogues. Initial market: Nigerian gadget retailers and online sellers. Service first; first milestone $1,000 gross revenue.

## State
- Phase 0: approved by the owner on 2026-12-27. Confirm the commit and push with `git log`.
- Completed before Phase 0: nothing in this repository (restarted from scratch).
- Repository: https://github.com/Abimbola-01/catalogpilot (public), branch main
- Local path: ~/Projects/catalogpilot
- Structure: README.md, .gitignore, docs/

## Environment
MacBook Air 2017 (Intel, 8 GB), macOS 12.7.6, Node v24.18.0 (nvm), npm 11.16.0, Git 2.54.0, VS Code in Downloads. No environment variables yet.

## Built so far
Documentation only. No dependencies, features or application code.

## Decisions
Node 24 (official support needs macOS 13.5+; fall back to Node 22 if it fails). One branch per phase, main stays stable. Hosted Supabase, no local Docker. See DECISIONS.md.

## Files changed in Phase 0
README.md updated; .gitignore added; docs/ added (PRODUCT_SPEC, ROADMAP, PROGRESS, ARCHITECTURE, TESTING, DEPLOYMENT, DECISIONS, HANDOVER).

## Tests
No test commands exist yet and no tests have been run. `git push --dry-run origin main` returned "Everything up-to-date".

## Bugs and limitations
No code, so no known bugs. macOS 12 is out of Apple support; VS Code updates for it are expected to stop.

## Next: Phase 1 (only after the owner says to start)
1. Read this file and check it against the repository, branch and working tree.
2. Create branch phase-1-setup.
3. Add .nvmrc and npm workspaces.
4. Create client (Vite, React, TypeScript, Tailwind) and server (Express, TypeScript).
5. Add a health-check route with a test, and one client test.
6. Mark Phase 0 approved in PROGRESS.md and decisions 2 to 4 as decided.

Done when install, tests, typecheck and build pass on the owner's Mac and the page shows the server's health status.

## Do not change
Qorvi projects, ~/Projects/catalogpilot-old, Git history. No commit, push or X post without approval.
