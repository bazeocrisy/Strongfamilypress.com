# Self-audit, privacy and security report, limitations

> **Revision 2 (December 2026):** Today was redesigned as a personal dashboard. See `REVISION-2-DASHBOARD.md`. Latest results: 13/13 data and 38/38 end-to-end tests pass. The sections below describe the original release audit.

Date of audit: 30 November 2026.

Environment: Linux, Chromium via Playwright 1.63, Python 3, Node.

**Everything here was tested in Chromium. Mobile sizes were emulated. Nothing was tested on a physical iPhone or in Safari/WebKit.**

## 1. Results

| Suite | Result | Evidence |
|---|---|---|
| Build (`tools/build.py`, strict) | 366 devotionals, 399 passages verified against 3 KJV sources, 0 duplicates | Console output; `scripture-registry.json` |
| Content integrity (`tests/data.test.js`) | **13 / 13 pass** | `test-results-data.json` |
| End-to-end (`tests/e2e.test.js`) | **31 / 31 pass** | `test-results-e2e.json`, `screenshots/` |
| Accessibility (axe-core 4.10.2, inside A11Y-01) | 0 serious or critical violations across 20 page × theme combinations, colour contrast included | A11Y-01 |
| Responsive (VIS-01) | 13 routes × 6 widths × 2 themes = 156 checks with no overflow or clipped headings, buttons or column names | VIS-01 |

## 2. Content audit

- **Completeness.** There are 366 records, January 1 to December 31, including February 29. Every field is present, every reflection is a question, and every record has an optional action.
- **Duplicates.** All titles are unique, and every passage is unique with no overlapping verses across the year (DATA-03…05). Six writers worked in parallel at first, so 49 days reused a passage or title from another month. Those 49 days were rewritten with fresh passages, and the build now enforces uniqueness.
- **Scripture accuracy.** Every passage matches word for word in three independent KJV editions (`SCRIPTURE-SOURCES.md`). Passages the sources disagree on were excluded, including Psalm 24:1, 127:1, 131:1 and Luke 19:8.
- **Context and interpretation.** The writers worked under explicit rules: accurate context, no out-of-context use, no invented promises, no prosperity claims, no medical promises, and forgiveness never presented as tolerating mistreatment. I spot-checked a random sample for accuracy. **The tests cannot verify theology, so the owner should read a sample (acceptance test A4).**
- **Owner text.** Identity, declaration, mission, vision, motto, prayers, affirmations, boundaries, letter, vision at 75 and all questions are stored verbatim in `js/content.js` (DATA-10 checks counts and key lines).
- **Consistency.** Prayers address God as "You", matching the owner's prayers. 54 January–February prayers were normalised. A few devotionals use British spellings ("realise", "labour"); some titles deliberately echo KJV spelling.
- **Privacy in content.** There are no names, ages, number of children, employer, city, health history or figures. A scan for the owner's name, email and phone patterns finds nothing (DATA-11).

## 3. Functional audit (each operation tested)

- **Navigation.** All 5 tabs (with `aria-current`), 11 My Compass sections, 7 house columns, previous/next between pillars, 12 months, all 366 day pages, the library's 16 items, 6 More pages and the 404 page. Every expandable on the foundation page opens and closes.
- **Dates.**
  - The correct devotional shows in five time zones from UTC−10 to UTC+14.
  - The leap day appears on 2028-02-29.
  - 2027-02-28 rolls over to March 1 at midnight while the app is open.
  - Dec 31 rolls over to Jan 1.
  - Resuming three days later (focus event) refreshes the day.
  - The view switches to evening at 17:00 and can be switched manually.
- **Journal.** Save, reload and persist. Create and edit morning, evening, weekly, monthly and general entries. Filter, search, cancel a delete, confirm a delete. Monthly entries revisit earlier ones.
- **Data.**
  - Export, delete-all (confirmed), then import and merge restores entries.
  - Malformed JSON, a foreign file and a future format are each rejected with a clear message.
  - A hostile file with bad ids, types, dates and choices, duplicate ids and a `__proto__` key is filtered (1 entry kept, 6 skipped). Settings in it are whitelisted.
  - Cancelling an import writes nothing.
- **Settings.** Theme and text size persist and apply before first paint. A portrait can be chosen, displayed from a `blob:` URL and removed.
- **PWA.**
  - The manifest is valid and all icons resolve.
  - The worker's scope is exactly `/daily-compass/`, and it does not control The Mountain or the site root.
  - The app works offline after a reload, including in a new tab, with devotionals, pillar art and fonts.
  - A simulated deploy (new `sw.js` on disk) shows the update bar. **Refresh** activates the new version and the old cache is deleted.
- **Regression.** The Mountain and the main page load without errors. `git status` shows only `daily-compass/` added.

## 4. Defects found by this audit and fixed

1. **Journal appeared empty after every reload.** Stored entries were validated before the validation constants were initialised, so they were silently discarded *in memory*. Data on disk was intact. Fixed by moving `load()` after the definitions. Covered by JRN-01.
2. **The first install of the service worker reloaded the page** (`controllerchange` + `clients.claim`). Now the page reloads only after the person taps Refresh.
3. **Confirmation dialog resolution.** It now records the chosen button before closing, and Escape counts as Cancel.
4. **House column names were clipped** ("Fatherhood") on desktop and tablet. Fixed by changing the column size, breakpoint and stretch. VIS-01 now detects clipped text.
5. A focus ring showed around headings after navigation, and the identity grid was cramped on tablets. Both fixed.
6. **Test gap.** My test helper didn't re-render on same-URL navigation, so the first "evening" screenshots and evening accessibility checks actually showed the morning view. The helper now reloads, and VIS-01 asserts the evening view is really shown. All results above are from the corrected run.
7. Grammar: "1 are new" is now "1 is new". The day-page header showed the month theme and the pillar with the same word; it now reads "Theme: …".

## 5. Privacy and security report

| Area | Finding |
|---|---|
| Data at rest | Journal and settings are in `localStorage["dailyCompass.v1"]`; the portrait is in IndexedDB `dailyCompass/media`. **Neither is encrypted.** The app says so in More → Privacy, and also says the browser can clear the data and that Safari and the Home Screen app keep separate storage. |
| Data in transit | None. CSP `connect-src 'none'` blocks `fetch`/XHR/beacons (SEC-01), and every request in a full session is same-origin static files (PRIV-01). There are no forms that submit (`form-action 'none'`). |
| Third parties | None. Fonts are self-hosted. There are no CDNs, analytics, ads or embeds. `referrer` is `no-referrer` and `robots` is `noindex, nofollow`. |
| Rendering | Every dynamic string goes through `textContent`, and `innerHTML` is never used. The XSS payload test (SEC-02) passes. CSP `script-src 'self'` with no inline scripts. |
| Import | Size limit of 10 MB, app and format check, per-entry schema validation, whitelisted fields (no prototype pollution), confirmation before writing, and rollback if the save fails. |
| Portrait | Re-encoded on the device (which strips EXIF metadata such as GPS), never exported, never uploaded. The supplied approved portrait is **not committed** and stays private, as the handoff instructed. |
| Service worker | Scope `./` and same-origin GETs only. It caches only the app's public files, never personal data. Old caches are removed by prefix. |
| Repository | No secrets, credentials, names, health or financial details. `.gitignore` was untouched. |
| Public hosting | The app shell and devotionals are public text on GitHub Pages. Only the owner's device holds personal data. |

## 6. Known limitations

- **No physical iPhone testing.** Safari/WebKit, the real Home Screen install, safe areas on a notched device, and iOS storage eviction are untested (owner tests A9–A12). Emulation reports `env(safe-area-inset-bottom)` as 0, so the safe-area padding was checked by code inspection only.
- **Theology is reviewed by people, not machines.** The build guarantees the verse wording, not the interpretation.
- **No encryption and no sync.** These are deliberate, given the no-account and no-network requirements. Backups are manual exports.
- **iOS storage separation.** Safari and the Home Screen app have separate journals. iOS may clear storage for sites unused for a long time; an installed Home Screen app is generally exempt, but backups are still advised.
- **Low-resolution art.** The concept-board crops are used small and decoratively. There is no high-resolution original art.
- **The KJV source files are not committed** (about 17 MB). The README and `SCRIPTURE-SOURCES.md` say how to fetch them to rebuild.
- The test suite runs in Chromium only; WebKit is not installed in this environment.

## 7. Changed-file inventory

Every file is new and inside `daily-compass/`. No file outside the folder was modified.

```
daily-compass/
  index.html  manifest.webmanifest  sw.js(generated)  README.md
  css/compass.css
  js/app.js  js/content.js  js/theme-init.js
  data/devotionals.js  data/pillars.js  data/framework.js  data/scripture.js   (generated)
  content/devotionals-01..12.json  content/pillars.json  content/framework.json
  fonts/cormorant-garamond-latin-{500,600}-{normal,italic}.woff2  fonts/OFL-LICENSE.txt
  img/sunrise.webp  img/compass.webp  img/mountain-weekly.webp  img/valley-monthly.webp
  img/health-symbol.svg  img/legacy-symbol.svg
  icons/icon.svg  icons/icon-192.png  icons/icon-512.png  icons/maskable-512.png  icons/apple-touch-icon.png
  tools/build.py  tools/sw.template.js
  tests/data.test.js  tests/e2e.test.js
  docs/ARCHITECTURE.md  docs/TRACEABILITY.md  docs/AUDIT.md  docs/SCRIPTURE-SOURCES.md
  docs/OWNER-ACCEPTANCE.md  docs/scripture-registry.json  docs/test-results-*.json  docs/screenshots/*.webp
```
