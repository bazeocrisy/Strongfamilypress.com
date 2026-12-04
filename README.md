# Strong Family Press — Website

The website for *Seven Steps to a Strong Family* by Christopher L. Bazemore I.

Plain HTML, CSS, and JavaScript. No frameworks, no build step, no
dependencies. If you can edit a text file, you can edit this site.

---

## File structure

```
/
├── index.html          All page content
├── css/style.css       All styling
├── js/script.js        Mobile menu, buy bar, email forms
├── Assets/             Images go here
├── fonts/              Self-hosted heading font
├── README.md           This file
└── .gitignore          Keeps the manuscript out of the repo
```

**Important:** GitHub Pages runs on Linux, which treats `Assets/` and
`assets/` as two different folders. Windows does not. Always match the
capital `A` in `Assets/` exactly, or images will work on your computer and
break once published.

---

## ⚠️ The manuscript must never enter this repository

`.gitignore` blocks the manuscript by folder and by filename. Keep working
copies in a `Manuscript/` folder and they can't be committed by accident.

Before every push, run `git status` and confirm no manuscript file is listed.

Note that `*.pdf` is **not** blocked, because a sample chapter, media kit,
or the assessment may need to be published later from `Assets/downloads/`.
This means the protection depends on filenames and folders — check your
`git status`.

---

## What's on the page (2026 redesign)

Editorial-luxury, mobile-first sales page: hero with the book, a scrolling
band of the seven steps, the problem, the method (tap-to-open steps), why the
order matters, the book "product page" ($9.99), the author, the free
assessment, speaking, and a closing call to action. On phones a slim
"Buy — $9.99" bar slides up once you scroll past the hero.

| Item | Where to change it |
|---|---|
| Price ($9.99) | Search `index.html` for `9.99` (also in the structured data at the bottom) |
| Buy link | Search `index.html` for `gumroad.com/l/mmdkju` |
| Contact email | `CONTACT_EMAIL` at the top of `js/script.js`, plus the `mailto:` links in `index.html` |
| Author photo | `Assets/christopher-bazemore.webp` + `.jpg` (made from `Assets/Pic1.png`) |
| Book cover | The cover is drawn in HTML/CSS (`.book` / `.book-cover`). When a real cover exists, add `Assets/book-cover.jpg` and swap the `.book-cover` contents for an `<img>` |
| Social preview | `Assets/social-share.jpg` (1200x630) |
| Fonts | `fonts/` — Cormorant Garamond (headings) and Jost (text), self-hosted, both SIL Open Font License |

### Forms

Both forms (free assessment and speaking inquiry) open the visitor's email
app with a pre-filled message to `contact@strongfamilypress.net`. Nothing is
stored on the site. To switch to a form service later (e.g. Formspree), give
the `<form>` an `action` and `method="POST"` and remove its `id` so the
script stops handling it.

### Still to do

- Confirm `contact@strongfamilypress.net` exists and is monitored.
- Have the Strong Family Assessment ready to email to people who ask for it.
- Privacy policy page (once a form service or analytics is added).

---

## Testing locally (PowerShell)

From `C:\7 Steps to a Strong Family`:

```powershell
# If Python is installed — visit http://localhost:8000
python -m http.server 8000

# Or simply open the file directly
start index.html
```

Check the site at browser widths of 320, 375, 768, and 1024 pixels.
Press Tab through the whole page and confirm every link, button, and field
shows a visible outline.

## Publishing (PowerShell)

```powershell
cd "C:\7 Steps to a Strong Family"

git status                    # confirm no manuscript file is listed
git add .
git commit -m "Rebuild homepage: full site structure and content"
git push origin main
```

Then in GitHub: **Settings → Pages → Source: Deploy from a branch →
`main` / `root` → Save.** The site appears within a few minutes.

**Note on the live site.** `strongfamilypress.net` currently serves a
Durable-built site. Publishing this repo to GitHub Pages does not replace it
automatically — the domain has to be repointed. Do that only when you're
ready to switch, and keep a copy of the Durable content first.

**Note on the repository name.** The repo is named
`Strongfamilypress.com`, so GitHub Pages will serve the site from a
subfolder path until a custom domain is connected. Every path in this site
is relative (`css/style.css`, not `/css/style.css`), so it will work
either way — but don't add leading slashes to any path.

---

## Design notes

- **Colours** — ivory `#F5F0E8`, ink `#161513`, bronze `#85653A` for
  accents, and warm tan `#CFB393` taken from the author photograph.
- **Type** — Cormorant Garamond for headings, Jost for text and small
  letter-spaced labels. Both are self-hosted: no external font service, which
  keeps the site fast and avoids third-party tracking.
- **The step numbering is deliberate.** The order genuinely matters in this
  framework, so every step carries its number.
- **Accessibility** — semantic landmarks, skip link, keyboard-operable
  menu, visible focus, 48px minimum touch targets, reduced-motion support,
  no meaning conveyed by colour alone.
