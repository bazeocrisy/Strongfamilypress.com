# Architecture

## Constraints that shaped it

- **GitHub Pages, static only.** No server, no build service, no paid API. Every path is relative, so the app works under `/Strongfamilypress.com/daily-compass/`, under a custom domain, or locally.
- **Private by construction.** Personal data never leaves the device. This is enforced by the page's Content-Security-Policy (`connect-src 'none'`), not only by policy.
- **Isolated from the rest of the site.** Everything lives in `daily-compass/`. No file outside the folder was changed. The service worker's scope is the folder.
- **No dependencies at runtime.** Plain HTML, CSS and JavaScript (ES5-compatible syntax, no framework), like The Mountain next door.

## Layers

```
content/*.json  ──tools/build.py──▶  data/*.js  ─┐
(KJV ×3 sources, not committed) ─────▶ verify ──▶ │  docs/scripture-registry.json
js/content.js  (owner's verbatim text) ─────────┤
                                                 ▼
index.html → theme-init.js → content.js, data/*.js → app.js → DOM
                                                 │
                     localStorage "dailyCompass.v1" (journal, settings)
                     IndexedDB "dailyCompass"/media  (portrait only)
sw.js  (scope ./, cache "daily-compass-<version>-<hash>")
```

### Content pipeline
- **`content/devotionals-01..12.json`** hold 366 records with the fields date, title, theme, pillar, ref, context, explanation, application, example, prayer, reflection and action.
- **`content/pillars.json`** holds the seven pillars. **`content/framework.json`** holds the principles, values, emotional maturity scenarios, growth transitions, decision examples and the library.
- **`tools/build.py`** resolves each reference and requires the verse text to match in three independently maintained KJV editions. It then checks for 366 complete dates, unique titles and passages, and the right month themes. Finally it writes:
  - `data/scripture.js`, which maps each reference to its text. Pages never store verse text themselves; they look it up here, so a reference always shows its verified wording.
  - `data/devotionals.js`, `data/pillars.js` and `data/framework.js`.
  - `docs/scripture-registry.json`, which records provenance: source SHA-256 hashes, the verses behind each passage, and where each passage is used.
  - `sw.js`, from `tools/sw.template.js`, with the precache list and a cache version built from the content hash.

### Application (`js/app.js`)
- **Router.** A hash router: `#/today`, `#/day/MM-DD`, `#/compass[/section]`, `#/pillars`, `#/pillar/:id`, `#/journey[/MM]`, `#/library`, `#/reflect[/new/:type | /entry/:id | /edit/:id]` and `#/more[/section]`. On each navigation it scrolls to the top and moves focus to the page's `<h1>` for screen readers.
- **Rendering.** Every node is built by a small `el()` helper that sets text through `textContent`. The code never assigns `innerHTML`, so journal text and imported files cannot inject markup.
- **Dates.** Dates always come from the device's local calendar (`getFullYear/getMonth/getDate`) and are never parsed through UTC, so they don't drift across time zones. The devotional key is `MM-DD`, so February 29 has its own record, which appears on leap years and is readable any time from Journey. Previous and next walk a 366-day cycle.
- **Rollover.** A timer re-checks at local midnight and every 30 minutes. It also re-checks on `visibilitychange`, `pageshow` and `focus`, which covers an iPhone waking from sleep or a PWA resuming. If the date changed and you are on Today, it re-renders, unless you are typing in a field.
- **Morning and evening.** Morning runs from 3 am until 5 pm and evening from 5 pm, or whatever you choose in Appearance. A toggle on Today switches views.
- **Journal entries.** An entry is `{id, type, date, created, updated, title?, items:[{q, a, c?}]}`. Each answer stores its own question text, so exports stay readable even if the questions change later.
- **Import.** The import accepts only `app: "my-daily-compass"` with `format: 1`. It validates each entry: id pattern, type list, a real calendar date, lengths, and allowed choices. It drops damaged entries and duplicates, copies only known fields (no prototype pollution), and whitelists settings. It shows a summary and asks you to choose Merge, Replace or Cancel. If the save fails, it rolls back.
- **Portrait.** It is downscaled on the device to at most 900 px, saved as a JPEG blob in IndexedDB and shown through a `blob:` URL. It is never exported or uploaded.

### Service worker
- It is registered as `sw.js` with scope `./`, so it controls only `/…/daily-compass/`. A test confirms it does not control The Mountain or the site root.
- On install it pre-caches the whole app, including all devotionals, so the first launch after install works offline. On activate it deletes older `daily-compass-*` caches only.
- It serves navigations from the cached shell and other in-scope GETs cache-first. It doesn't touch requests outside its scope.
- **Updates.** A new version installs and waits. The page then shows "An update is ready" with a **Refresh** button. Refresh sends `skipWaiting` and reloads once. The first install never reloads the page.

## Design decisions (with reasons)

| Decision | Why |
|---|---|
| The seven-column house is built in HTML/CSS, not the board image | It needs real links, readable text, keyboard focus and a stacked layout under 640 px. The concept board is a flattened, low-resolution image. |
| Health and Legacy use the supplied symbolic SVGs; the other pillars use line icons | The owner asked for no people in pillars 4 and 7. Representation of people in the concept board's other panels couldn't be confirmed, so the handoff says to use symbols. |
| Only text-free crops of the board are used (sunrise, compass, mountain, valley) | The crops with words in them would duplicate or replace real text. Crops showing people were not used. |
| The portrait is chosen by the owner on the device; the supplied portrait is not committed | The handoff says to keep it out of public hosting without explicit publication approval. |
| Cormorant Garamond is self-hosted for headings; the system sans is used for body text | An elegant serif with readable body copy. Hosting it ourselves keeps the CSP strict and avoids calls to a font CDN. |
| `connect-src 'none'` | This turns "never send data" into something the browser enforces. The app needs no network calls of its own; the service worker fetches through its own context. |
| Evening answers are stored as text choices with no numbers | The owner asked for no scores. Nothing totals, counts or charts the answers. |
| Generated data is committed alongside the JSON source | GitHub Pages has no build step. The JSON stays the editable source of truth. |
