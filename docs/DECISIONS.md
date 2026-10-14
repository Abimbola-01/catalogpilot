# Decisions

## D1 - Node 24 (via nvm) for local development
- **Original plan:** Node 18.20.8, on the assumption that Node 20+ does not support macOS 10.15.
- **What happened:** the owner's Mac (macOS 10.15.7) already ran Node 24.18.0 (installed via nvm) with
  npm 11.16.0. Node executed code, and `npm install`, tests, typecheck, build and both dev servers all
  worked. The Node 18 pin was too cautious, so it was dropped. Official support tables may still list a
  higher macOS minimum; this works in practice on this machine. If a future Node upgrade fails on this
  Mac, fall back to the last version that worked (24.18.0) and re-check.
- **Benefit:** Node 18 is end-of-life; Node 24 is a supported LTS line.

## D2 - Dependency versions
Vite 6.4.4, Vitest 4.1.11, Express 5.3.0, Zod 4.6.7, React 18.3.1, TypeScript 5.9.3 (pure-JS compiler;
TypeScript 7.x was avoided as an unverified compatibility risk), tsx 4.23.15, @types/node 24.x.
Versions are pinned exactly. Vite 7 needs Node 20.19+ and is now possible but not required; upgrade
deliberately, not as a side effect.

## D3 - Tailwind CSS deferred to Phase 1
Not needed for a health page. Tailwind 3.4.x supports Node 18; Tailwind 4 engine requirements
were not confirmed, so check before adding.

## D4 - npm workspaces, no extra tooling
One install, no Docker, no monorepo tool.

## D5 - Vite dev proxy instead of CORS
Avoids CORS config in development. Production CORS/hosting decided in Phase 6.

## D6 - CommonJS server output
Avoids ESM import-extension friction for a beginner; revisit if a dependency forces ESM.

## R1 - native build tools on macOS 10.15 (RESOLVED)
esbuild (Vite, tsx) and rollup use prebuilt native binaries. Confirmed working on the owner's Mac:
test, typecheck, build and both dev servers ran. Only an npm 11 `allow-scripts` notice for esbuild's
install script appeared; it is harmless, and `npm approve-scripts` is not needed.

## R2 - npm audit findings in Vitest 3 tooling (RESOLVED 2026-10-14)
Vitest 3.2.7 carried 3 audit findings (dev tooling only). Upgrading to Vitest 4.1.11 on Node 24 with
npm 11 gives 0 vulnerabilities and all tests pass (verified in the assistant's sandbox; owner to confirm
on the Mac). `npm audit fix --force` must NOT be used: it downgrades Vitest.
Note: npm 10.9.7 crashed on this upgrade (internal "edgesOut" error); use npm 11.
