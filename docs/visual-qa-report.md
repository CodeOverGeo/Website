# Visual & Responsive QA Report (Issue #56)

**Date:** 2026-11-29  
**Branch:** `qa/56-visual-responsive-qa`  
**Environments Verified:**
- Angular dev server (`npx ng serve --port 4256`) — all 11 Angular routes
- Production static build (`dist/personal-portfolio/browser` served on port `4257` with `/ai -> /playbook.html` and `/extrapair/privacy -> /extrapair/privacy.html` rewrites) — both preserved standalone routes

**Inspection Tools:**
- Chrome Browser Use (`browser` subagent) across `1440x900`, `768x1024`, and `390x844`
- Chromium Playwright measurement & screenshot pass (`1440x900`, `768x1024`, and `390x844`, post-fix)

---

## 1. Horizontal Overflow Matrix (`scrollWidth` vs `innerWidth`)

Zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`) across every route and viewport:

| Route | Server | `1440x900` (`scrollWidth / innerWidth`) | `768x1024` (`scrollWidth / innerWidth`) | `390x844` (`scrollWidth / innerWidth`) | Overflow |
|---|---|---:|---:|---:|---|
| `/` | `:4256` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |
| `/speaking` | `:4256` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |
| `/consulting` | `:4256` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |
| `/engineering` | `:4256` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |
| `/writing` | `:4256` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |
| `/contact` | `:4256` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |
| `/contact?track=workshop` | `:4256` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |
| `/contact?track=keynote` | `:4256` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |
| `/contact?track=engineering` | `:4256` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |
| `/terms` | `:4256` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |
| `/privacy` | `:4256` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |
| `/ai` | `:4257` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |
| `/extrapair/privacy` | `:4257` | `1440 / 1440` | `768 / 768` | `390 / 390` | None |

---

## 2. Mobile Navigation Popover (`390x844`)

Verified on `http://localhost:4256/` at `390x844`:
- **Logo subtitle hidden below `36rem`:** `.site-logo .sub` (`keynotes · workshops`) is hidden (`display: none`, not visible) at `390px`, while remaining visible alongside `Menu` at `768px`.
- **`Menu` trigger sizing & position:** Fits comfortably within `390px` (`x: 264.03`, `width: 92.97px`, `height: 44px` / `min-block-size: 2.75rem`, `popovertarget="site-menu"`).
- **Popover open (`popover="auto"`):** Clicking `Menu` opens `#site-menu` (`:popover-open` matches, `width: 327.59px`, `height: 314px`).
- **Active indicator (`[aria-current="page"]`):** Active nav link displays a non-color indicator (`border-inline-start: 3px solid var(--accent-primary)`) alongside `--accent-primary` text and `--accent-soft` background.
- **Navigation & dismissal:** Clicking `Speaking` inside `#site-menu` navigated to `/speaking` and closed `#site-menu`; re-opening `#site-menu` and pressing `Escape` closed `#site-menu` and restored focus to `Menu`.

---

## 3. `/speaking` Bio Tabs & Copy Button (`1440x900` & `390x844`)

Verified on `http://localhost:4256/speaking`:
- **Tab switching:** Switching between `Short` (`50 words`), `Standard` (`150 words`), and `Extended` (`300 words`) updated `[aria-selected="true"]` on the active tab, applied the `3px` Electric Cobalt bottom border (`border-block-end-color: var(--accent-primary)`), and revealed only the corresponding bio panel while hiding the other two.
- **Mobile tab sizing (`390x844`):** `.bio-tab .mono` word-count labels hide below `36rem`, keeping all three tabs on a single line with `46.2px` height (`>= 2.75rem`).
- **Copy confirmation (`role="status"`):** Clicking the Copy button triggered `role="status"` (`.copy-status.is-visible`, `opacity: 1`, `"Copied to clipboard"`).

---

## 4. `/contact` 3-Track Flow & Validation (`1440x900` & `390x844`)

Verified on `http://localhost:4256/contact`:
- **Track switching & aside updates:**
  - `Workshops & Walkthroughs`: renders session type (`Team workshop` / `One-on-one walkthrough`), audience size, target window, existing AI tools, and outcome textarea; aside shows `Prefer to talk first?` with `Event & Workshop Intro Call` (`30 min · Free`).
  - `Book a Keynote`: renders host/organization, event name, event date, format (`In person` / `Online` / `Not sure yet`), expected audience size, city/venue, and audience textarea; aside shows `Prefer to talk first?` with `Event & Workshop Intro Call`.
  - `Engineering & Recruiting`: renders company, inquiry type (`Engineering role` / `Advisory conversation` / `Something else`), link to role/project, and details textarea; aside switches to `Mentoring sessions` (`Quick Chat`, `1:1 Mentorship`, `Career Guidance`).
- **Empty form validation:** Submitting with empty required fields:
  - Set `aria-invalid="true"` on `#name`, `#email`, `#sessionType-0`, `#sessionType-1`, and `#message`.
  - Rendered inline error messages (`"Enter your name."`, `"Enter an email address like name@example.com."`, `"Choose a workshop or a walkthrough."`, `"Tell me a little more (at least 20 characters)."`).
  - Moved focus to `#name` (`document.activeElement`).
  - Fired zero network requests to Formspree and did not render a success state.

---

## 5. Standalone Preserved Routes (`/ai` & `/extrapair/privacy`)

Verified on `http://localhost:4257` against the production static build (`dist/personal-portfolio/browser`):
- `/ai` (`playbook.html`): HTTP `200`, zero horizontal overflow at `1440px`, `768px`, and `390px`, full starter playbook content, interactive copy buttons, and styles intact.
- `/extrapair/privacy` (`extrapair/privacy.html`): HTTP `200`, zero horizontal overflow at `1440px`, `768px`, and `390px`, policy layout and links intact.

---

## 6. Fixes Applied

1. **`/contact` `<textarea>` shape & `.field-row` alignment (`src/app/pages/contact/contact-form/contact-form.component.scss`):**
   - `textarea` previously inherited `border-radius: var(--radius-btn)` (`999px`), turning the `9rem`-tall textarea into an oval whose bottom-right resize handle sat outside the rounded corner. Overrode `textarea` with `border-radius: var(--radius-card)` (`16px`) and `padding: 0.75rem 1rem`.
   - Added `padding-inline: 1.125rem` on inputs/selects for breathing room inside pill ends, and `align-items: start` on `.field-row` so `<select>` fields do not stretch vertically to match a sibling field's `.field-hint` height.
2. **Mobile touch-target compliance (`DESIGN.md` `min-block-size: 2.75rem` / `44px`):**
   - `src/app/components/shell/site-footer/site-footer.component.scss`: increased `.footer-links a` `min-block-size` from `2.25rem` (`36px`) to `2.75rem` (`44px`), and tightened row gap from `0.5rem` to `0.25rem`.
   - `src/app/components/shared/social-links/social-links.component.scss`: increased `.social` `min-block-size` from `2.5rem` (`40px`) to `2.75rem` (`44px`).

**Post-fix verification:** Re-ran Playwright across all 13 routes (`1440px`, `768px`, `390px`), confirmed `textarea` computed `borderRadius: 16px` and `44px` minimum height across `.footer-links a`, `.social`, and `Menu`, and re-captured all `1440px` and `390px` screenshot artifacts.
