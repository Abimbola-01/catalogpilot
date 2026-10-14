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

## D3 - Tailwind CSS 3.4.19 (added in Phase 1a)
Chosen over Tailwind 4 because 3.x is pure JavaScript, while 4.x ships native Rust binaries
(oxide, lightningcss) whose behaviour on macOS 10.15 could not be verified. Upgrade later as a
deliberate, separately tested change. See R3.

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

## D7 - CSV sent as a raw `text/csv` body, not multipart (Phase 1a)
Files are capped at 2 MB, so the browser reads the file as text and POSTs it. This avoids a multipart
dependency and keeps validation simple. Revisit if we need larger files, binary formats (xlsx) or streaming.

## D8 - Upload limits (Phase 1a)
2 MB, 5,000 product rows, 50 columns, 20-row preview, 100 issues returned (all counted). Enforced on the
server; mirrored in the client for quick feedback. Chosen for typical small-seller catalogues; adjust with evidence.

## D9 - The parser never alters data (Phase 1a)
Cells are returned exactly as uploaded: no trimming or case changes. Only trailing line breaks at the very
end of the file and a leading BOM are removed, because they are never data. Row numbers match a spreadsheet
(header = row 1; blank rows are skipped but still counted).

## R3 - npm audit findings from Tailwind 3 build tooling (OPEN, accepted for now, found 2026-10-14)
After adding Tailwind 3.4.19, `npm audit` reports 7 findings (2 moderate, 5 high) in transitive build-time
packages: `braces` (deeply nested glob patterns can exhaust the stack) and `postcss-selector-parser`
(slow on pathological selectors). Scope: development/build tooling that processes our own source files; not
shipped to browsers or used by the running server. No patched `braces` was available per npm's report; the
offered fix is a jump to Tailwind 4 (see D3). Do NOT run `npm audit fix --force`.
Mitigation: only build code you trust. Re-check before Phase 6 deployment, and test Tailwind 4 then.

## Future note - CSV formula injection (Phase 4)
When exporting CSV, cells starting with `=`, `+`, `-` or `@` can run as formulas in Excel. Phase 4 must
neutralise these on export without silently altering legitimate values; decide the exact rule then.
