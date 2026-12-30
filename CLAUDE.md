# CLAUDE.md — Maskountability

Public register of company claims tested against evidence. Live: https://maskountability.julietous.workers.dev (Cloudflare Worker + static assets + D1). See README.md for the "why".

**Current version: v7** (paper, quote and stamp redesign, 29 Dec 2026; latest zip `Versions/maskountability/maskountability-v7-paper-and-stamp.zip`, v6 loose, v1–v5 in `maskountability-v1-v5.7z`). The version lives in the zip name and the portal entry (`apps/portal/site/apps.json`), not in the code; bump this line on each new zip.

## Purpose and customer needs

Draft of 30 Dec 2026, inferred from the docs; not yet confirmed by the owner or tested with users. A change should serve the goal or a need below. If it does not, say so before building it. If it touches "Not for", ask first.

- **Goal:** let anyone check whether a company's public claim holds up, with the evidence shown.
- **Customer:** critical consumers; second, journalists and people with evidence to share.
- **Needs:** the exact claim; evidence for and against; a careful verdict; visible corrections.
- **Not for:** judging character or intent, private people, or automatic publishing. The site carries no maker's name on purpose; keep it that way.

## Commands (run from this folder)

```powershell
npm install
npm run dev        # wrangler dev on http://127.0.0.1:8793 (create local table first, see below)
npm test           # all Playwright projects: api, chromium, mobile
npm run test:api   # API only
npm run test:ui    # chromium + mobile (mobile runs only tests tagged @mobile)
npx playwright test -g "honeypot"   # single test by title
```

Local DB for manual dev: `npx wrangler d1 execute maskountability-submissions --local --file schema.sql`.
No build step. Deploy: `npx wrangler deploy` (only when asked; also update the portal entry / GitHub repo per repo-wide conventions).

## Architecture

- **Static pages, vanilla JS inline** (no framework, no bundler): `index.html` (register, search + verdict filter), `case.html?id=<slug>` (one case), `submit.html` (suggest a claim), `help.html`.
- **`style.css`** is shared by all four pages (paper sheet, quote, stamp, after the share banner); bump its `?v=` in the pages on a change. Device fonts only (Georgia + system sans), so reading the site contacts no third party.
- **`404.html`** (status 404 through `not_found_handling`) uses `style.css` and root-relative links; **`_headers`** and **`apple-touch-icon.png`** (rendered from `favicon.svg`) sit in the same folder. Each page has its own canonical, description, og tags and two `theme-color` tags; the inline theme script sets both when a visitor picks a theme. `case.html` adds the id to its canonical.
- No link to the maker's other apps and no name on this site, on purpose.
- **Cases are JSON files** in `cases/`: `cases/index.json` is an array of ids; each case is `cases/<id>.json` with `subject{name,type}`, `claim{text,...}`, evidence, history, `verdict{result,reasoning,reviewer,decided}`. Verdict results: `supported`, `not_supported`, `insufficient_evidence`. Currently the index is empty (`[]`) — the empty state is a tested feature.
- **`src/worker.js`**: only `/api/submit` (POST JSON, ≤20 KB) is handled; everything else goes to `env.ASSETS`. Validates/cleans fields, honeypot field `website` (filled → fake 201, nothing stored), 422 responses carry `field` so the form can focus it. Inserts into D1 `submissions` with status `new`. Submissions are never published automatically.
- **`wrangler.jsonc`**: assets directory is the whole app folder (`./`); `.assetsignore` keeps src, tests, schema, config, node_modules etc. from being served — when adding non-public files, add them there (a test checks these paths are not served).

## Tests

**Last run: 29 Dec 2026, v7 — 93/93 passed** (`npx playwright test --reporter=line --workers=3`). If `npx` is not found, prepend `C:\Program Files\nodejs` to `PATH`.

- Playwright TS in `tests/api` and `tests/ui`; `tests/support/db.ts` reads the local D1 SQLite file **read-only** via `node:sqlite` to assert what was stored (don't run a second `wrangler d1 execute` during tests — it disturbs the server).
- `webServer` wipes `.wrangler/test-state`, creates the table, starts `wrangler dev --persist-to` it on port 8793 (`reuseExistingServer: false`, so stop any `npm run dev` first).
- Test output goes to `%TEMP%/maskountability-playwright` on purpose: writing inside the folder restarts `wrangler dev` mid-test.
- UI tests fake published cases with `page.route` (`**/cases/index.json`, `/cases/<id>.json`); use unique company names (`company()` helper) so parallel tests don't collide.
- Accessibility via `@axe-core/playwright`; tests named "(v5)" cover v5 fixes.

## Conventions

- Render user/case text with `textContent` / the `el()` helper, never `innerHTML` (XSS tests exist); non-http(s) sources show as text, not links.
- Respect `prefers-reduced-motion`; announce only result counts while typing (aria-live).
- English UI copy; keep help.html honest about what is stored.
