# Maskountability

Company claims, tested against the evidence. Each entry is one specific public claim made by a company, with the evidence reviewed and a verdict.

**Live:** https://maskountability.julietous.workers.dev

## How it works

- `index.html` lists the published claims, and `case.html` shows one claim with its evidence and verdict.
- The cases live in `cases/` (`cases/index.json` is the index).
- `submit.html` lets anyone suggest a claim. The Worker (`src/worker.js`) stores submissions privately in a Cloudflare D1 database (`schema.sql`). Nothing is published automatically: every case is reviewed by hand first.
- `help.html` explains how to read, search and filter the records.

## Structure

```
index.html, case.html, submit.html, help.html   Static pages
404.html               Page for unknown addresses
_headers               Response headers for the static files
style.css              Shared by all pages: the paper, quote and stamp look
cases/                 Published cases as JSON (cases/index.json is the index)
src/worker.js          Cloudflare Worker: submit endpoint, serves the static files
schema.sql             D1 table for submissions
tests/api/, tests/ui/  Playwright tests
```

## Why it is built this way

- **Cases as JSON files, not a database:** published cases change rarely and are reviewed by hand, so plain files are simple, versioned in Git and served as fast static assets.
- **A database only for submissions:** suggestions from visitors are the only thing written at runtime. They go to a private D1 table and never appear on the site until reviewed, so nobody can publish a claim about a company directly.
- **One small Worker:** the API has a single job (accept a submission safely), which keeps the attack surface small and easy to test.

## Run locally

```bash
npx wrangler d1 execute maskountability-submissions --local --file schema.sql
npx wrangler dev
```

## Tests

**Screen formats (16 Dec 2026, 13 tests in `tests/formats/`):** Every page (the register empty and with a case, a case, the submit form and help) opens on the most used phones (Galaxy S24, iPhone SE, iPhone 15, Pixel 7, iPhone 15 Pro Max), tablets (iPad Mini, iPad upright and sideways) and desktop screens (1366×768 laptop, Full HD at 125% scaling, MacBook Air, Full HD, QHD). Screen by screen from top to bottom, each test checks that nothing scrolls sideways, no heading, button, link or form field is cut off at the edge, and on touch screens every button and field meets the WCAG 2.2 target size (24 px, or far enough from its neighbours). All 13 passed on the first run.

GitHub Actions (`.github/workflows/tests.yml`) runs the whole suite on every push, against a local copy of the app.

Playwright tests in TypeScript: `npm install`, then `npm test`. Playwright wipes a local state folder, creates the table from `schema.sql` in a local D1 and starts `wrangler dev`, so the tests never touch the real review queue. What got stored is checked by reading the local SQLite file read-only.

- `tests/api/`: the submit endpoint. What is stored (status "new", trimmed, control characters stripped, long fields cut), the 422 rules, the honeypot (looks accepted, stores nothing), malformed requests (405, 415, 400, 413), and that private files (`schema.sql`, `src/`, the tests) are never served.
- `tests/ui/`: the register with fictional cases (search, verdict filter, drafts never shown, text never run as HTML), a case page, the submit form (success, server reasons, offline), the theme key, the head tags, the 404 page, and axe scans of every page (best practices included).

93 tests, with axe scans of every page in light and dark mode. In v4 they found that the grey secondary text on the home and case pages had a contrast of 4.19:1, under the 4.5:1 of WCAG AA; fixed, and the axe scans now guard it.

## What changed in v7 (29 Dec 2026): paper, quote and stamp

All four pages now look like the share banner: the claim as a quote on a sheet of paper, the verdict as a stamp.

- **The home page shows what a record is.** It opens with a made-up example, labelled as such: a claim, the evidence for and against it, and the verdict. While nothing is published yet, that is more useful than an empty list.
- **A record leads with the claim and its verdict.** The evidence follows in rows that show at a glance which way each item points.
- **One stylesheet.** The four pages each had their own copy of the styles; they now share `style.css`.
- **No third-party fonts.** The pages use fonts that are already on the device, so reading the site contacts no other server.

Also on 29 Dec, with the look unchanged: an own 404 page (the claim "There is a page at this address", stamped Not supported), a description and share picture on every page instead of only the first, a home-screen icon, a browser bar in the colour of the theme, and a message where a page needs JavaScript.

## What changed in v6 (30 Nov 2026): mobile polish

Header nav links are 44px tall tap targets on every page (were about 38px).

## What changed in v5 (23 Nov 2026)

A polish release; each change has a regression test.

- **Form errors point at the field.** A refused submission now names the field at fault (`field` in the 422 answer). The form marks it as invalid, links the error message to it and moves focus there; the mark clears as soon as you edit the field.
- **Dark mode reaches the form controls.** The pages declare `color-scheme`, so the checkbox, the verdict menu and the scrollbars follow the theme instead of staying bright white.
- **No theme flash.** A saved light/dark choice is applied in the page head, before anything is drawn.
- **Safer case pages.** "Original post" only becomes a link for http(s) addresses; a record without evidence or history still renders, and unknown labels show their raw value instead of nothing. Long links wrap at phone width.
- **Calmer list for screen readers and reduced motion.** While you type in the search box only the count is announced, not the whole list again. Cards no longer lift on hover when reduced motion is on, and keyboard focus on a card is clearly visible.
- **Honest help text.** The FAQ said nothing is stored; it now explains that a sent claim (with an optional contact) is stored privately for review. Page titles all end in "· Maskountability", and the case page has the same footer as the others.

## Deployment

Cloudflare Worker with static assets and D1: `npx wrangler deploy`.
