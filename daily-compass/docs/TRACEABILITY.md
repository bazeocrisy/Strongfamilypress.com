# Requirements traceability matrix

Sources: `01-MASTER-PROMPT.md` (**M**, which takes precedence) and `02-IMPLEMENTATION-BRIEF.md` (**B**).

Test IDs refer to `tests/data.test.js` (DATA-…) and `tests/e2e.test.js` (everything else). Results are in `test-results-data.json` and `test-results-e2e.json`. Revision 2 run: **13/13 data and 38/38 end-to-end tests passing**.

Method key:
- **A** = automated test
- **I** = inspection / code review
- **V** = visual review of screenshots
- **O** = needs owner verification (see `OWNER-ACCEPTANCE.md`)

| ID | Requirement (source) | Implementation | Method · test | Result / limitation |
|---|---|---|---|---|
| R-01 | Full application, not a prototype (M) | `daily-compass/` complete PWA | A · all | Pass |
| R-02 | Destination `/daily-compass/` on existing Pages; preserve The Mountain and all pages; no changes outside the folder (B) | Only `daily-compass/` is added (`git status`) | A · REG-01, PWA-03; I | Pass; no file outside the folder changed |
| R-03 | Draft PR only, no merge or deploy (M, B) | Draft PR | I | Done; not merged or deployed |
| R-04 | Identity list (16 items) prominent right after the portrait; worth statement (M) | `content.js identity`, `identityCard()` placed after `portraitFigure()` on Today | A · DATA-10, APP-01; V | Pass |
| R-05 | Identity declaration + Ephesians 2:10 KJV (M) | `content.js declaration`, `#/compass/identity` | A · DATA-06, NAV-03 | Pass |
| R-06 | Mission (M wording), vision, motto with three lines (M) | `content.js`, `#/compass/mission` | A · DATA-10; I | Pass. The master-prompt mission wording is used where it differs from the brief |
| R-07 | Foundation: God beneath every pillar, 7 practices, Identity→Values→Principles→Habits→Character→Legacy, accomplishments not the foundation (M) | `#/compass/foundation` `.flow` | A · NAV-03; V | Pass |
| R-08 | Five principles, each with meaning, scripture, application, example, reflection (M, B) | `content/framework.json principles` | A · DATA-08, NAV-04 | Pass |
| R-09 | Twelve values with meaning, scripture, example (M) | `framework.json values` | A · DATA-08 | Pass |
| R-10 | Seven pillars: exact titles and mottos (M) | `content/pillars.json` | A · DATA-07 | Pass |
| R-11 | Each pillar has purpose, vision, full KJV verse, context, 6–8 steps, examples, daily and weekly application, growth, warnings, reflection, prayer (M, B) | `viewPillar()` | A · DATA-07, NAV-02 | Pass (7 steps each) |
| R-12 | Pillar extras: marriage prayer together, fatherhood fun without instruction, health rest and sustainable nutrition, finances budget for family experiences, purpose celebrate completed goals, legacy document values (M) | `pillar.extra` | A · DATA-07 | Pass (faith extra: stillness) |
| R-13 | Brief's steps, examples, growth and warning signs preserved in detail (B) | `pillars.json` | I | Pass. The writer was told to keep the brief's wording first in each list |
| R-14 | No medical promises (B) | Health pillar and May content | I · DATA-11 | Pass (inspection); medical questions are directed to a doctor |
| R-15 | Pillar 4 heartbeat/nature art, pillar 7 rooted tree art, no people (M) | `img/health-symbol.svg`, `img/legacy-symbol.svg` | A · PWA-02; V | Pass |
| R-16 | People imagery only with confirmed dignified Black representation, else symbols; don't imply illustrative people are family (M) | No people images used anywhere; line icons for the other pillars | I | Pass. No person imagery shipped |
| R-17 | Scripture library: 9 named verses + 7 pillar verses, each with full KJV, context, meaning, application, reflection (M) | `#/library` | A · DATA-08, NAV-03 (16 items) | Pass. Pillar verses reuse the pillar's context, meaning and daily application |
| R-18 | Verified KJV, source registry for every verse, no invented promises (M, B) | `tools/build.py` 3-source match; `docs/scripture-registry.json` | A · DATA-06, 12, 13 | Pass: 399 passages. Interpretation needs **O** (A4) |
| R-19 | Morning prayer preserved (M) | `content.morningPrayer` | A · DATA-10 | Pass |
| R-20 | Twelve affirmations (M) | `#/compass/affirmations` | A · DATA-10 | Pass |
| R-21 | 366 records incl. Feb 29; unique title, monthly theme, pillar, verse, context, explanation, application, example, prayer, reflection, action (M, B) | `content/devotionals-01..12.json` | A · DATA-01…05, 09; NAV-01 | Pass: 366 unique titles, 366 unique non-overlapping passages, every month covers all 7 pillars |
| R-22 | Monthly themes per brief (B) | `content.monthThemes`; build checks the theme per record | A · build | Pass |
| R-23 | Morning order (M). **Superseded by R-51** (owner revision 2): the house now comes before reading; the devotional, prayer and reflection are one tap away | `viewToday()`, `viewPractice()` | A · DASH-01 | Pass |
| R-24 | Ten-minute guide 1/1/2/2/2/2, no mandatory timer; 4 morning questions (M) | `content.tenMinutes`, `morningQuestions` | I; V | Pass, no timer |
| R-25 | Decision filter, 8 questions + note; work, family, business and conflict examples (M) | `#/compass/decisions` | A · DATA-08 | Pass |
| R-26 | Emotional maturity: 12 scenarios with example, constructive response, scripture, action; no tolerating mistreatment (M) | `#/compass/maturity` + note | A · DATA-08; I | Pass |
| R-27 | Boundaries (7) (M) | `#/compass/boundaries` | A · DATA-10 | Pass |
| R-28 | Growth transitions (12), aspirations not accusations, scripture and examples (M) | `#/compass/growth` | A · DATA-08 | Pass |
| R-29 | Evening: gratitude, devotional review, journal, prayer, tomorrow's intention; 9 questions; optional Yes/Somewhat/Needs Attention, never scored (M) | `evening()` | A · JRN-02, DATE-05 | Pass |
| R-30 | Evening prayer preserved (M) | `content.eveningPrayer` | A · DATA-10 | Pass |
| R-31 | Weekly (8 Qs + prayer + intention) and monthly (5 headings, revisit previous entries, no scores) (M) | `questionsFor()`, monthly "Revisit" | A · JRN-03 | Pass |
| R-32 | Letter to myself complete; vision at 75 (M) | `#/compass/letter`, `#/compass/vision75` | A · DATA-10 | Pass |
| R-33 | Purple/gold sanctuary, given palette, elegant serif, readable body, generous spacing, restrained motion, accessible contrast (M, B) | `css/compass.css`, Cormorant Garamond + system sans | A · A11Y-01 (axe contrast), VIS-04; V | Pass |
| R-34 | Concept board is reference only; all text and exactly seven pillars in accessible HTML; stacked equivalent on narrow screens; every column opens its pillar (M, B) | `house()` | A · NAV-02, VIS-01; V | Pass (stacked below 640 px) |
| R-35 | Navigation: Today, My Compass, Journey, Reflect, More (M) | `.tabbar` | A · NAV-03 | Pass |
| R-36 | Journal: morning/evening/weekly/monthly/general; browse, edit, delete (M) | `#/reflect` | A · JRN-01…03 | Pass |
| R-37 | Export/import with validation and confirmation; delete-data control (M, B) | `exportData`, `validateImport`, `importFile`, delete-all | A · DATA-IO-01, DATA-IO-02 | Pass |
| R-38 | Local portrait selection; portrait not committed (M) | `setPortrait` (IndexedDB) | A · SET-02; I | Pass; the supplied portrait is not in the repository |
| R-39 | No tracking, remote transmission, credentials, names or health history committed (M, B) | CSP `connect-src 'none'`; no third-party scripts | A · PRIV-01, SEC-01, DATA-11 | Pass |
| R-40 | Disclose unencrypted local storage and potential loss (M, B) | `#/more/privacy`, notes on Reflect and data pages | A · NAV-03; I | Pass |
| R-41 | PWA: offline, scoped worker, relative paths, 192/512, maskable, Apple touch, standalone, safe areas, reduced motion, versioned cache (M, B) | `manifest.webmanifest`, `sw.js`, `icons/`, `env(safe-area-inset-*)` | A · PWA-01…04, VIS-03, VIS-04 | Pass in Chromium; real iPhone needs **O** (A9–A11) |
| R-42 | No scores, streaks, gamification, ads, registration, paid API or mandatory activities (M, B) | — | A · DATA-11, JRN-02 | Pass |
| R-43 | Local date, midnight refresh, leap year, timezone, resume (M, B) | `mmdd()`, `checkDay()` | A · DATE-01…06 | Pass |
| R-44 | Read previous days without marking progress; pillars always reachable (B) | `#/day/MM-DD`; house on Today and in My Compass | A · NAV-01, DATE-06 | Pass |
| R-45 | Themes and text size (M) | Light/dark/system, 3 text sizes | A · SET-01 | Pass |
| R-46 | Visual: 320/375/390/430, tablet, desktop; no overflow, clipping or overlap; contrast; touch targets (M) | — | A · VIS-01 (156 checks), VIS-02, A11Y-01; V | Pass (emulated) |
| R-47 | Keyboard navigation, focus management (B) | Skip link, `:focus-visible`, focus on h1 after navigation | A · NAV-04 | Pass |
| R-48 | Security: safe imports and rendering, scoped worker, no secrets (M) | `textContent`-only rendering, import whitelist | A · SEC-01, SEC-02, DATA-IO-02, PWA-03 | Pass |
| R-49 | Compass icon from vector; don't upscale tiny crops (B) | `icons/icon.svg` → PNGs | I | Pass; only small crops used at native size |
| R-50 | Deliverables: docs, screenshots, tests, evidence, inventory, limitations, iPhone instructions, URL, owner tests (M) | `docs/`, `README.md` | I | Pass |

## Revision 2: Today as a personal dashboard (owner request, December 2026)

| ID | Requirement | Implementation | Method · test | Result / limitation |
|---|---|---|---|---|
| R-51 | Today order in both modes: compact header → identity and mission → house → Scripture, title and one optional action → short practice entry; the house before any long reading or form | `viewToday()` | A · DASH-01; V | Pass at 320, 390 and 1280 px, morning and evening |
| R-52 | Identity and mission use exact approved wording, first person; an excerpt links to the full text | `whoIAm()` | A · DASH-01 | Pass. "My personal identity is powerful" was not found in approved text, so it was not added (flagged) |
| R-53 | The full devotional is one tap away; the action is optional | `todayWord()` → `#/day/MM-DD` | A · DASH-01 | Pass |
| R-54 | Morning: access to the morning prayer and intention. Evening: one prompt plus "Open evening reflection"; the full form, journal, evening prayer and tomorrow's intention reachable from there | `morningEntry`, `eveningEntry`, `#/practice/*` | A · DASH-03, DASH-05 | Pass |
| R-55 | Moved entry points reach the same feature and the same saved records | One record per type and date via `findEntry` | A · DASH-03, DASH-04, JRN-01, JRN-02 | Pass |
| R-56 | House: deep purple and gold dominant, recognisable pillars, short readable labels; compact labels plus an accessible list on narrow screens; "God — My Foundation" prominent with Scripture, prayer, wisdom and obedience visibly beneath the pillars | `house()`, CSS `/* house */` | A · VIS-01, VIS-02, A11Y-01; V | Pass. Columns are about 37 px wide at 320 px, with full-size list targets below |
| R-57 | A calm glow that respects reduced motion | `@keyframes pillar-glow` | A · DASH-07, VIS-04 | Pass |
| R-58 | Columns open the pillar; keyboard focus and accessible names kept; easy return to Today | `data-pillar`, `returnPillar`, "Today" crumb and nav | A · NAV-02, DASH-02 | Pass |
| R-59 | Pillar page shows "What I can do" (the existing steps) near the top | `viewPillar()` | A · NAV-02 | Pass. All 7 pillars have 7 steps; none missing |
| R-60 | Pillar 4 heartbeat/nature art and Pillar 7 rooted-tree art, no people | Supplied SVGs on pillar pages; house icons updated | V | Pass. The reference came from the master prompt |
| R-61 | Destinations, deep links, 366 devotionals, scripture, prayers, storage, install support preserved; changes only in `daily-compass/` | — | A · full suite, DASH-06; I · `git status` | Pass |
