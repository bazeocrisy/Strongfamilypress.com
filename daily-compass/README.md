# My Daily Compass

*Christ-Centered Intentional Living · A Life Well Lived*

A personal, private, offline rule of life built on the Seven Pillars of Life.
It is a static Progressive Web App that lives in this folder only. It does not
change or link from the main Strong Family Press site or The Mountain, and it
is marked `noindex`.

**Proposed live URL (after the owner approves and merges):**
https://bazeocrisy.github.io/Strongfamilypress.com/daily-compass/

There are no accounts, scores, streaks, badges, advertising, analytics, paid
APIs or required tasks.

## What is inside

| Area | What it holds |
|---|---|
| **Today** | A personal dashboard, in this order in both Morning and Evening: a compact header (greeting, date, Morning/Evening switch); **Who I am** (the approved declaration's first sentence and the opening of the mission, with links to both in full); the **A Life Well Lived** house standing on "GOD — MY FOUNDATION"; **today's Scripture** with its devotional title and one optional thing to do; and a short way into the **morning practice** (`#/practice/morning`: prayer, ten-minute rhythm, intention) or **evening reflection** (`#/practice/evening`: gratitude, nine questions with optional Yes / Somewhat / Needs Attention, journal, tomorrow's intention, evening prayer). See `docs/REVISION-2-DASHBOARD.md`. |
| **My Compass** | Identity and declaration (Ephesians 2:10), mission, vision and motto, the foundation and the Identity → Legacy diagram, five principles, twelve values, the Seven Pillars, affirmations, the decision filter with four worked examples, boundaries, emotional maturity (12 scenarios), growth transitions (12), letter to myself, vision at 75, and the morning and evening prayers. |
| **Pillars** | Seven full pillar pages. Each has its purpose, long-term vision, KJV verse with context and meaning, 7 practical steps, a special section, examples, daily and weekly application, signs of growth, warning signs, reflection questions and a prayer. |
| **Journey** | Twelve monthly themes and 366 dated devotionals, including February 29, plus the Scripture Library (16 verses, each with context, meaning and application). You can read any day without marking anything. |
| **Reflect** | A local journal with morning, evening, weekly, monthly and general entries. You can browse, filter, search, edit and delete (with confirmation). Monthly entries show your earlier weekly and monthly entries so you can revisit them. |
| **More** | Appearance (theme, text size, morning/evening behaviour), portrait, export / import / delete, the privacy statement, iPhone install steps, and About. |

## Files

| Path | Purpose |
|---|---|
| `index.html` | App shell. Strict Content-Security-Policy (`connect-src 'none'`, no third-party anything) |
| `js/app.js` | Router, views, journal, settings, import/export, portrait, midnight refresh, service-worker registration |
| `js/content.js` | The owner's permanent text, word for word (identity, prayers, letter, questions and so on) |
| `js/theme-init.js` | Applies the saved theme before first paint |
| `data/*.js` | **Generated.** Devotionals, pillars, framework and verified scripture text |
| `content/*.json` | **Source of truth** for devotionals, pillars and framework. Edit these, then rebuild |
| `css/compass.css` | Design: royal purple, antique gold, sage, ivory and midnight plum, in light and dark |
| `fonts/` | Cormorant Garamond (SIL Open Font License, see `OFL-LICENSE.txt`), self-hosted |
| `img/` | Optimized art crops (text-free) and the symbolic health and legacy illustrations |
| `icons/` | Vector compass icon plus 192, 512, maskable and Apple touch PNGs rendered from it |
| `manifest.webmanifest` | PWA manifest (standalone, scope `./`) |
| `sw.js` | **Generated** service worker: scoped to this folder, versioned cache |
| `tools/build.py` | Verifies all scripture against three KJV sources and writes `data/`, `sw.js` and the registry |
| `tests/` | Content-integrity tests (Node) and end-to-end tests (Playwright/Chromium) |
| `docs/` | Architecture, traceability matrix, audit, privacy and security, scripture sources, owner acceptance tests, screenshots |

## Editing content

1. Edit `content/devotionals-MM.json`, `content/pillars.json` or `content/framework.json`.
2. Download the three KJV source files listed in `docs/SCRIPTURE-SOURCES.md` into a folder outside the repository.
3. Run `python3 daily-compass/tools/build.py --kjv-dir /path/to/that/folder`.
   The build fails if any verse disagrees between the sources, any date is missing,
   or any title or passage repeats.
4. Run the tests (below), then commit both `content/` and the generated `data/` and `sw.js`.
   The cache version changes automatically, so installed copies offer **Refresh**.

## Testing

```bash
node daily-compass/tests/data.test.js                     # content integrity, no dependencies
python3 -m http.server 8765 &                             # from the repository root
BASE=http://localhost:8765 OUT=/tmp/dc-evidence \
  AXE=/path/to/axe-core/axe.min.js node daily-compass/tests/e2e.test.js
```

The end-to-end suite needs Playwright with Chromium. `AXE` (axe-core 4.x) is optional and adds the accessibility and contrast checks.

## Privacy, in one paragraph

Journal entries and settings are saved in this browser's `localStorage` (key
`dailyCompass.v1`). The optional portrait is saved in IndexedDB. Neither is
encrypted, and the browser can clear them, so the app tells you to export
backups. Nothing is ever sent anywhere: the page's Content-Security-Policy
blocks all outgoing connections. No names, health history, finances or
photographs are part of the repository. Details are in `docs/AUDIT.md`.

## Install on iPhone

Open the URL in Safari, tap **Share**, then **Add to Home Screen**, then **Add**.
Open it once while online; after that it works offline. The Home Screen app and
Safari keep separate storage, so keep your journal in the one you use, or move it
with Export and Import.
