# georufino.com: Keynotes, Workshops & Engineering Portfolio

Source repository for **[georufino.com](https://georufino.com)**, the website of **Giovanni Rufino**, Software Engineer and AI Chapter Lead at Relias (Raleigh-Durham, NC).

The site presents plain-language AI keynotes, hands-on business workshops, and one-on-one walkthroughs, backed by a dedicated `/engineering` technical record and the standalone `/ai` starter playbook.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Angular 21 (standalone components, signals, `OnPush` change detection) |
| Rendering | Static build-time prerendering (`@angular/build` + `@angular/ssr`, `outputMode: "static"`) |
| Language | TypeScript 5.9 |
| Styling | Token-driven SCSS (`DESIGN.md`: Midnight Slate & Electric Cobalt) |
| Security | Post-build strict hash-based `Content-Security-Policy` (`'strict-dynamic'` + SHA-256 script hashes) |
| Testing | Vitest + `axe-core` accessibility checks + Node `:test` CSP unit tests |
| Playbook Pipeline | Python + Playwright HTML and PDF build (`playbook-src/`) with source-hash verification |
| Hosting & CI | Firebase Hosting + single-build GitHub Actions pipeline |

## Routes & Standalone Assets

| Path | Purpose |
|---|---|
| `/` | Keynote Stage home: positioning hero, teaching offers, keynote spotlight, proof bar |
| `/workshops` | Talks, business workshops, and 1:1 AI walkthroughs |
| `/speaking` | Organizer speaker kit: keynote abstracts, takeaways, and 50/150/300-word copy-paste bios |
| `/engineering` | Production engineering record, shipped systems, core stack, and Microsoft Azure certifications |
| `/writing` | Articles and AI explainers (build-time `dev.to` snapshot with live client refresh) |
| `/contact` | Three-track routed intake (Workshops & Walkthroughs, Book a Keynote, Engineering & Recruiting) |
| `/ai` | Standalone *AI Without the Hype* starter playbook (`playbook.html` + downloadable PDF) |
| `/terms`, `/privacy`, `/extrapair/privacy` | Legal and app privacy pages |
| `/llms.txt` | Plain-text summary for AI crawlers and assistants |

Legacy IDE-themed portfolio paths (`/dashboard`, `/experience.cs`, `/projects.py`, `/about`, `/about.json`, `/blog.md`) are preserved via HTTP 301 redirects in `firebase.json`.

## Project Structure

```text
├── DESIGN.md                  # Locked visual tokens, typography scale, and layout rules
├── playbook-src/              # Markdown source and Python/Playwright builder for /ai
├── public/                    # Static assets (resume PDF, OpenGraph card, robots.txt, sitemap.xml, llms.txt)
├── scripts/
│   ├── add-csp.mjs            # Injects strict hash-based CSP meta tags into prerendered HTML
│   ├── check-csp.mjs          # Verifies every prerendered page carries a valid strict CSP
│   ├── publish-playbook.mjs   # Verifies playbook source hash and publishes /ai assets when flagged on
│   └── sync-writing.mjs       # Refreshes the committed dev.to article snapshot
└── src/app/
    ├── components/
    │   ├── shared/            # Reusable cards, proof bar, copy button, steps list, CTA band, reel embed
    │   └── shell/             # Responsive sticky header (top-layer popover menu) and site footer
    ├── content/               # Typed, first-person site copy, speaker bios, and voice tests
    ├── pages/                 # Lazy-loaded route components (home, workshops, speaking, engineering, writing, contact, not-found, legal)
    ├── seo/                   # JSON-LD Person / Service structured data
    └── services/              # SeoService and navigation state
```

## Local Development

```bash
npm start            # ng serve -> http://localhost:4200
npm run build        # ng build + strict CSP injection + playbook publish + CSP check
npm test             # Node CSP unit tests + Vitest component, accessibility (axe), and voice specs
npx tsc --noEmit     # Full TypeScript typecheck
npm run sync:writing # Refresh the dev.to snapshot (also runs weekly in CI: .github/workflows/sync-writing.yml)
```

## Strict Content Security Policy (`scripts/add-csp.mjs`)

Angular 21's built-in `security.autoCsp` does not run alongside static SSR prerendering. Post-build, `scripts/add-csp.mjs` processes every prerendered `index.html` in `dist/personal-portfolio/browser`:

1. Replaces Beasties' `onload="this.media='all'"` stylesheet attribute with an `ngCspMedia` attribute and hashed listener script.
2. Replaces external module `<script src="...">` tags with a small inline loader so `'strict-dynamic'` trusts lazy-loaded chunks without host allowlists.
3. Computes SHA-256 hashes for every executable inline script and injects a `<meta http-equiv="Content-Security-Policy">` tag (`check-csp.mjs` fails the build if any page is missing its policy or retains inline event handlers).

`firebase.json` pairs `no-transform` in HTML `Cache-Control` (preventing CDN script injection that would break script hashes) with HTTP response headers including `Content-Security-Policy: frame-ancestors 'none'` (`frame-ancestors` must be sent as a header because browsers ignore it inside `<meta>` tags), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Cross-Origin-Opener-Policy: same-origin`.

## SEO & Social Metadata

Every route is **prerendered at build time** into its own `index.html`, so crawlers and link unfurlers (LinkedIn, X, Slack, iMessage) receive real markup instead of an empty `<app-root>`. No server is required at runtime; the output is plain static files.

| Piece | Where |
|---|---|
| Base description, Open Graph, Twitter card, canonical | `src/index.html` |
| JSON-LD structured data | `src/app/seo/structured-data.ts` |
| Per-route title + description | `data.description` on each route in `src/app/app.routes.ts` |
| Tag updates on navigation | `SeoService` (`src/app/services/seo.service.ts`) |
| Share card (1200x630) | `public/og-image.png` |
| Crawler directives & AI index | `public/robots.txt`, `public/sitemap.xml`, `public/llms.txt` |

`SeoService` runs during prerendering and on client-side navigation, so each route ships its own description, canonical URL, and OG/Twitter tags either way.

## Deployment

Hosted on **Firebase Hosting** serving `dist/personal-portfolio/browser`.

```bash
npm run build
firebase deploy
```

Use `npm run build`, not bare `ng build`, so the CSP pass, playbook hash check, and CSP verification all run.

### Continuous integration

`.github/workflows/ci.yml` is the single workflow. It fans out from one production build:

| Job | Runs on | Does |
|---|---|---|
| `test` | every PR, and push to `main` | `npm test` (the required status check on `main`) |
| `build` | every PR, and push to `main` | `npm run build`, uploads `dist/personal-portfolio/browser` as the `dist` artifact |
| `deploy_preview` | PRs from this repo | downloads `dist`, deploys to a Firebase preview channel |
| `deploy_live` | push to `main` | downloads `dist`, deploys to the configured Firebase channel |

`test` deliberately does not depend on `build`: `npm test` drives its own development build through `@angular/build:unit-test` against `tsconfig.spec.json`, which cannot consume a production `dist/`. The deploy jobs install nothing: they need only `firebase.json`, `.firebaserc`, and the downloaded build output, so they run no `npm ci` and set up no Node.

Build and deploy share one file because GitHub artifacts only travel within a single workflow run. Do not re-run `firebase init hosting:github` without deleting the duplicate workflow files it generates (`firebase-hosting-merge.yml`, `firebase-hosting-pull-request.yml`). Branch protection on `main` matches the check by job id (`test`).

### Caching

`firebase.json` sets `Cache-Control` per file type rather than relying on Firebase's one-hour default. Because `outputHashing: "all"` puts a content hash in every JS and CSS filename, those bundles are safe to cache forever; the prerendered HTML is not, since a stale shell would reference chunk hashes that a later deploy has already replaced.

| Pattern | `Cache-Control` |
|---|---|
| `**` (prerendered HTML, `robots.txt`, `sitemap.xml`, `site.webmanifest`) | `no-cache, no-transform` |
| `**/*.@(js\|css)` (hashed bundles) | `public, max-age=31536000, immutable` |
| Images and fonts (unhashed, copied from `public/`) | `public, max-age=604800` |
| `Giovanni_Rufino_Resume.pdf`, `ai-without-the-hype-starter-playbook.pdf`, `llms.txt` | `public, max-age=3600` |

Two details in that block matter:

- **The last matching entry wins.** The `**` catch-all is listed first so narrower asset globs override it.
- **Globs match the original request path, not the rewrite destination.** Expressing the HTML default as the catch-all covers `/` and extensionless routes like `/engineering`.

## Playbook handout (`/ai`)

A standalone page, separate from the Angular app, generated from `playbook-src/playbook_final.md`. Edit wording in that markdown file only, never in the generated HTML, then rebuild:

```bash
npm run playbook
```

`playbook-src/rebuild.sh` creates `playbook-src/.venv` with Playwright + Chromium on first run and runs `build.py` and `make_pdf.py`, which write `playbook.html` and `ai-without-the-hype-starter-playbook.pdf` into `playbook-src/`, then records a hash of their sources (`playbook_final.md`, `style.css`, `build.py`, `make_pdf.py`, `fonts/`) in `playbook-src/playbook.source-hash`. Commit all three: CI does not run Python. See `playbook-src/README.md` for the markdown conventions.

`npm run build` recomputes that hash and **fails if it doesn't match**, whatever the flag says. A wording change committed without `npm run playbook` fails CI on its own PR instead of quietly deploying the old page.

### Feature flag

The page is published only while `"playbook": true` in `feature-flags.json`. `npm run build` runs `scripts/publish-playbook.mjs` after `ng build`; with the flag on it copies both files to the root of the build output, and with it off it copies nothing. To check locally without touching the flag, run `PLAYBOOK=on npm run build`.

With the flag on, the build fails if the page still contains any Editor notes or `[link]` placeholders, so an unfinished handout cannot be deployed by accident. `firebase.json` rewrites `/ai` to `/playbook.html` and redirects `/ai/` to `/ai`, while unknown paths serve `404.html`.
