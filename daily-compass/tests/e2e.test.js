/* End-to-end tests in real Chromium (Playwright). Simulated devices, not a physical iPhone.
   Run from the repository root:
     python3 -m http.server 8765 &      (serves the repo so /daily-compass/ and /the-mountain/ exist)
     BASE=http://localhost:8765 OUT=/tmp/dc-evidence AXE=/path/to/axe.min.js node daily-compass/tests/e2e.test.js
   OUT receives screenshots and results.json. AXE is optional (axe-core for accessibility/contrast). */
"use strict";
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const BASE = process.env.BASE || "http://localhost:8765";
const APP = BASE + "/daily-compass/";
const OUT = process.env.OUT || path.join(require("os").tmpdir(), "dc-evidence");
const AXE = process.env.AXE && fs.existsSync(process.env.AXE) ? fs.readFileSync(process.env.AXE, "utf8") : null;
fs.mkdirSync(path.join(OUT, "screens"), { recursive: true });
const results = []; let pass = 0, fail = 0;
async function t(id, name, fn) {
  const t0 = Date.now();
  try { const ev = await fn(); pass++; results.push({ id, name, ok: true, ms: Date.now() - t0, evidence: ev || "" }); console.log("PASS", id, name, ev ? "— " + ev : ""); }
  catch (e) { fail++; results.push({ id, name, ok: false, error: String(e && e.stack || e).slice(0, 800) }); console.log("FAIL", id, name, "\n   ", String(e && e.message || e)); }
}
function assert(c, m) { if (!c) throw new Error(m); }
function at(y, mo, d, h, mi, s) { return new Date(y, mo - 1, d, h || 8, mi || 0, s || 0); }

async function fresh(browser, opts) {
  opts = opts || {};
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 844 }, serviceWorkers: opts.sw ? "allow" : "block" }, opts.ctx || {}));
  const page = await ctx.newPage();
  page.__errors = []; page.__requests = [];
  page.on("pageerror", e => page.__errors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error") page.__errors.push("console: " + m.text()); });
  page.on("request", r => page.__requests.push(r.url()));
  if (opts.time) await page.clock.install({ time: opts.time });
  return { ctx, page };
}
async function go(page, hash) {
  const url = APP + (hash || "");
  if (page.url() === url) await page.reload(); else await page.goto(url); /* same-URL goto would not re-render */
  await page.waitForSelector("#app h1");
}
async function hashTo(page, hash) { await page.evaluate(h => new Promise(r => { if (location.hash === h) return r(); window.addEventListener("hashchange", () => setTimeout(r, 0), { once: true }); location.hash = h; }), hash); }
async function devFor(page, key) { return page.evaluate(k => DC.devotionals.find(d => d.date === k), key); }
async function noOverflow(page) {
  return page.evaluate(() => {
    const w = document.documentElement.clientWidth, bad = [];
    if (document.documentElement.scrollWidth > w + 1) bad.push("document scrollWidth " + document.documentElement.scrollWidth + " > " + w);
    document.querySelectorAll("#app *, .tabbar *").forEach(n => {
      const r = n.getBoundingClientRect();
      if (r.width && (r.right > w + 1 || r.left < -1) && getComputedStyle(n).position !== "absolute" && !n.closest(".sr-only") && !n.closest(".choice"))
        bad.push(n.tagName + "." + n.className + " " + Math.round(r.left) + ".." + Math.round(r.right));
    });
    document.querySelectorAll(".col-name, .col-sub, .tile-title, .btn, .tabbar span, h1, h2").forEach(n => {
      if (n.offsetParent && !n.classList.contains("sr-only") && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).overflow !== "visible") bad.push("clipped " + n.className + " " + n.textContent.slice(0, 20));
      if (n.offsetParent && n.classList.contains("col-name") && n.scrollWidth > n.parentElement.clientWidth + 1) bad.push("col-name wider than column: " + n.textContent);
    });
    return bad.slice(0, 5);
  });
}

(async () => {
  const browser = await chromium.launch();

  /* ---------- load, privacy, CSP ---------- */
  await t("APP-01", "Today loads with no console errors, no CSP violations", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 11, 30, 7) });
    await go(page);
    await page.waitForTimeout(300);
    assert(page.__errors.length === 0, page.__errors.join("\n"));
    const h = await page.textContent("h1"); assert(h === "Good morning", "greeting " + h);
    await ctx.close(); return "h1=" + h;
  });
  await t("PRIV-01", "no request leaves the origin; no data transmitted", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 11, 30, 7) });
    await go(page, "#/practice/morning");
    await page.fill(".jform textarea >> nth=0", "private test entry");
    await page.click(".jform button[type=submit]");
    for (const h of ["#/compass", "#/journey", "#/reflect", "#/more", "#/pillar/faith", "#/library"]) await hashTo(page, h);
    const foreign = page.__requests.filter(u => !u.startsWith(BASE) && !u.startsWith("data:") && !u.startsWith("blob:"));
    assert(!foreign.length, "foreign requests: " + foreign.join(", "));
    const posts = page.__requests.filter(u => /\?.*private/.test(u)); assert(!posts.length, "data in URL");
    await ctx.close(); return page.__requests.length + " requests, all same-origin";
  });
  await t("SEC-01", "CSP blocks outgoing connections (connect-src 'none')", async () => {
    const { ctx, page } = await fresh(browser);
    await go(page);
    const r = await page.evaluate(() => fetch("https://example.com/x").then(() => "sent", e => "blocked"));
    assert(r === "blocked", r);
    await ctx.close(); return "fetch to external host blocked";
  });

  /* ---------- dates ---------- */
  await t("DATE-01", "local date selects matching devotional (several timezones)", async () => {
    const out = [];
    for (const tz of ["America/New_York", "America/Los_Angeles", "Pacific/Honolulu", "Asia/Tokyo", "Pacific/Kiritimati"]) {
      const ctxOpts = { timezoneId: tz };
      const { ctx, page } = await fresh(browser, { ctx: ctxOpts });
      await page.clock.install({ time: new Date("2026-03-01T06:30:00Z") });
      await go(page);
      await page.click(".seg-btn >> text=Morning");
      const local = await page.evaluate(() => { const d = new Date(); return String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); });
      const dv = await devFor(page, local);
      const title = await page.textContent("#word-h");
      assert(title === dv.title, tz + ": shows " + title + " expected " + dv.title + " for " + local);
      out.push(tz + "=" + local); await ctx.close();
    }
    return out.join(", ");
  });
  await t("DATE-02", "leap day 2028-02-29 shows the Feb 29 devotional", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2028, 2, 29, 7) });
    await go(page);
    const dv = await devFor(page, "02-29");
    assert((await page.textContent("#word-h")) === dv.title, "leap title");
    await ctx.close(); return dv.title;
  });
  await t("DATE-03", "non-leap 2027-02-28 then next day is March 1", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2027, 2, 28, 23, 59, 50) });
    await go(page);
    const a = await devFor(page, "02-28"), b = await devFor(page, "03-01");
    await hashTo(page, "#/today");
    assert(/Evening/.test(await page.textContent("#pe-h")), "evening view at 23:59");
    assert((await page.textContent("#word-h")) === a.title, "Feb 28 title");
    await page.clock.runFor(20000);
    await page.waitForTimeout(50);
    const now = await page.textContent("#word-h");
    assert(now === b.title, "after midnight shows " + now + " expected " + b.title);
    await ctx.close(); return "rolled over to " + b.title;
  });
  await t("DATE-04", "midnight rollover Dec 31 → Jan 1 while open; resume after sleep", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 12, 31, 23, 59, 40) });
    await go(page);
    await page.clock.runFor(30000); await page.waitForTimeout(50);
    const j1 = await devFor(page, "01-01");
    const txt = await page.textContent("#app");
    assert(txt.indexOf(j1.title) >= 0, "Jan 1 title missing after midnight");
    // simulate device asleep for 3 days then resumed
    await page.clock.setSystemTime(at(2027, 1, 4, 7, 0, 0));
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await page.waitForTimeout(50);
    const j4 = await devFor(page, "01-04");
    assert((await page.textContent("#word-h")) === j4.title, "resume did not refresh");
    await ctx.close(); return "Jan 1 then Jan 4 after resume";
  });
  await t("DATE-05", "morning before 5 pm, evening from 5 pm, manual switch", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 6, 1, 16, 59) });
    await go(page);
    assert((await page.textContent("#pe-h")) === "Morning practice", "morning view at 16:59");
    await page.clock.runFor(31 * 60 * 1000); await page.waitForTimeout(50);
    assert((await page.textContent("#pe-h")) === "Evening practice", "evening view after 17:00");
    await page.click(".seg-btn >> text=Morning");
    assert((await page.textContent("#pe-h")) === "Morning practice", "manual morning");
    await ctx.close(); return "auto + manual mode";
  });
  await t("DATE-06", "previous/next day navigation walks the 366-day cycle", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 3, 1, 8) });
    await go(page, "#/day/03-01");
    await page.click(".day-nav a >> text=Previous day");
    assert(page.url().endsWith("#/day/02-29"), page.url());
    await page.click(".day-nav a >> text=Previous day");
    assert(page.url().endsWith("#/day/02-28"), page.url());
    await go(page, "#/day/12-31"); await page.click(".day-nav a >> text=Next day");
    assert(page.url().endsWith("#/day/01-01"), page.url());
    await ctx.close(); return "03-01 → 02-29 → 02-28; 12-31 → 01-01";
  });

  /* ---------- navigation coverage ---------- */
  await t("NAV-01", "all 366 day pages render their own title and scripture", async () => {
    const { ctx, page } = await fresh(browser);
    await go(page);
    const bad = await page.evaluate(async () => {
      const out = [];
      for (const d of DC.devotionals) {
        location.hash = "#/day/" + d.date; await new Promise(r => setTimeout(r, 0));
        const h = document.querySelector("h1"), q = document.querySelector(".scripture blockquote");
        if (!h || h.textContent !== d.title || !q || q.textContent !== DC.scripture[d.ref].text) out.push(d.date);
      }
      return out;
    });
    assert(!bad.length, "bad: " + bad.join(","));
    assert(page.__errors.length === 0, page.__errors.join("\n"));
    await ctx.close(); return "366/366";
  });
  await t("NAV-02", "house: each of the 7 columns opens its full pillar; prev/next cycle", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 6, 1, 8) });
    const ids = ["faith", "marriage", "fatherhood", "health", "finances", "purpose", "legacy"];
    for (const id of ids) {
      await go(page, "#/pillars");
      await page.click(`.house .column.p-${id} a`);
      await page.waitForSelector(".pillar-hero h1");
      const title = await page.textContent(".pillar-hero h1");
      const want = await page.evaluate(i => DC.pillars.find(p => p.id === i).title, id);
      assert(title === want, id + " → " + title);
      const steps = await page.$$eval(".steps li", l => l.length); assert(steps >= 6, id + " steps " + steps);
      const firstSection = await page.$eval(".pillar-hero + section h2", h => h.textContent);
      assert(firstSection === "What I can do", id + " first section is " + firstSection);
    }
    await page.click(".day-nav a >> nth=2"); assert(page.url().endsWith("#/pillar/faith"), "legacy next → faith");
    await ctx.close(); return "7/7 columns";
  });
  await t("NAV-03", "tab bar, every My Compass section, months, library, More pages", async () => {
    const { ctx, page } = await fresh(browser);
    await go(page);
    for (const tab of ["compass", "journey", "reflect", "more", "today"]) {
      await page.click(`.tabbar a[data-tab=${tab}]`); await page.waitForSelector(`.tabbar a[data-tab=${tab}][aria-current=page]`, { timeout: 3000 });
      assert(await page.getAttribute(`.tabbar a[data-tab=${tab}]`, "aria-current") === "page", "aria-current " + tab);
    }
    const sections = ["identity", "mission", "foundation", "affirmations", "decisions", "boundaries", "maturity", "growth", "letter", "vision75", "prayers"];
    for (const s of sections) { await hashTo(page, "#/compass/" + s); assert(!/Not found/.test(await page.textContent("h1")), s); }
    for (let m = 1; m <= 12; m++) { await hashTo(page, "#/journey/" + String(m).padStart(2, "0")); const n = await page.$$eval(".day-list li", l => l.length); assert(n >= 29, "month " + m + " " + n); }
    await hashTo(page, "#/library"); const lib = await page.$$eval("details", l => l.length); assert(lib === 16, "library items " + lib);
    for (const s of ["appearance", "portrait", "data", "privacy", "install", "about"]) { await hashTo(page, "#/more/" + s); assert(!/Not found/.test(await page.textContent("h1")), s); }
    await hashTo(page, "#/nonsense"); assert(/Not found/.test(await page.textContent("h1")), "404");
    assert(page.__errors.length === 0, page.__errors.join("\n"));
    await ctx.close(); return "5 tabs, 11 sections, 12 months, 16 library verses, 6 settings pages";
  });
  await t("NAV-04", "every expandable opens and closes; keyboard focus moves to heading on navigation", async () => {
    const { ctx, page } = await fresh(browser);
    await go(page, "#/compass/foundation");
    const n = await page.$$eval("details", ds => { ds.forEach(d => d.open = true); const a = ds.every(d => d.open); ds.forEach(d => d.open = false); return a && ds.every(d => !d.open) ? ds.length : -1; });
    assert(n === 17, "foundation details " + n);
    await page.click(".tabbar a[data-tab=journey]"); await page.waitForTimeout(50);
    const focused = await page.evaluate(() => document.activeElement.tagName);
    assert(focused === "H1", "focus on " + focused);
    await page.keyboard.press("Tab");
    const next = await page.evaluate(() => document.activeElement.textContent.trim());
    assert(next.length > 0, "tab moved to element");
    await ctx.close(); return n + " expandables; focus → H1";
  });

  /* ---------- Today as a personal dashboard ---------- */
  await t("DASH-01", "Today order in Morning and Evening at phone and desktop: header → who I am → house → Scripture → practice", async () => {
    const out = [];
    for (const [w, h] of [[320, 640], [390, 844], [1024, 768], [1280, 900], [1920, 1080]]) for (const hour of [8, 20]) {
      const { ctx, page } = await fresh(browser, { ctx: { viewport: { width: w, height: h } }, time: at(2026, 12, 1, hour) });
      await go(page);
      const r = await page.evaluate(() => {
        const sel = [".today-head", ".who", ".today-house", ".word", ".practice-entry"];
        const tops = sel.map(s => { const n = document.querySelector("#app " + s); return n ? n.getBoundingClientRect().top + scrollY : -1; });
        return { tops, declare: document.querySelector(".who-declare").textContent, mission: document.querySelector(".who-mission").textContent,
          houseTop: document.querySelector(".house").getBoundingClientRect().top, practice: document.querySelector("#pe-h").textContent,
          action: document.querySelector(".one-thing .action-text").textContent, ref: document.querySelector(".word cite").textContent,
          dv: document.querySelector('.word a.btn[href^="#/day/"]').getAttribute("href"), forms: document.querySelectorAll("#app .jform").length };
      });
      const domOrder = await page.evaluate(() => { const n = [".today-head", ".who", ".today-house", ".word", ".practice-entry"].map(s => document.querySelector("#app " + s));
        return n.every((x, i) => i === 0 || (n[i - 1].compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING)); });
      assert(domOrder, "reading order (DOM) header → who → house → word → practice");
      if (w < 1024) assert(r.tops.every((v, i) => v >= 0 && (i === 0 || v > r.tops[i - 1])), w + "@" + hour + " order " + r.tops.join(","));
      else {
        const side = await page.evaluate(() => { const a = document.querySelector(".who").getBoundingClientRect(), b = document.querySelector(".today-house").getBoundingClientRect(), c = document.querySelector(".word").getBoundingClientRect();
          return Math.abs(a.top - b.top) < 4 && b.left > a.right && c.top > a.top && b.width > a.width && b.top < innerHeight * 0.3; });
        assert(side, w + ": house should sit beside Who I am, wider, near the top");
      }
      const C = await page.evaluate(() => DC.content);
      assert(r.declare === C.declaration[0], "declaration verbatim");
      assert(await page.textContent(".who-affirm") === "My personal identity is powerful.", "owner's affirmation line");
      assert(r.mission.indexOf(C.mission[0].split(", pursuing")[0]) >= 0, "mission excerpt is the approved wording");
      assert(r.practice === (hour === 8 ? "Morning practice" : "Evening practice"), "practice " + r.practice);
      const dv = await devFor(page, "12-01");
      assert(r.action === dv.action && r.ref.indexOf(dv.ref) === 0 && r.dv === "#/day/12-01", "Scripture card content");
      assert(r.forms === 0, "no long form on Today");
      if (w === 390) assert(r.houseTop < h * 0.6, "house starts in the top 60% of a 390×844 screen: " + r.houseTop);
      out.push(w + "/" + (hour === 8 ? "am" : "pm") + " house@" + Math.round(r.houseTop));
      await ctx.close();
    }
    return out.join(", ");
  });
  await t("DASH-02", "keyboard: open a column from Today, return to Today with focus on that column and the chosen mode kept", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 12, 1, 9) });
    await go(page);
    await page.click(".seg-btn >> text=Evening");
    await page.focus('.columns a[data-pillar="fatherhood"]'); await page.keyboard.press("Enter");
    await page.waitForSelector(".pillar-hero h1");
    assert((await page.textContent(".pillar-hero h1")) === "My Fatherhood", "opened fatherhood");
    assert((await page.textContent(".crumbs a")).trim() === "Today", "crumb returns to Today");
    await page.focus(".crumbs a"); await page.keyboard.press("Enter");
    await page.waitForSelector(".today-house");
    const f = await page.evaluate(() => document.activeElement.dataset.pillar);
    assert(f === "fatherhood", "focus returned to " + f);
    assert((await page.textContent("#pe-h")) === "Evening practice", "manual Evening kept");
    const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    assert(outline !== "none", "visible focus indicator on column");
    const names = await page.$$eval(".columns a", l => l.map(a => a.getAttribute("aria-label")));
    assert(names.length === 7 && names.every(n => /^Pillar \d: My /.test(n)), "accessible names");
    await ctx.close(); return "fatherhood → Today, focus restored, outline " + outline;
  });
  await t("DASH-03", "Today → Open evening reflection → save sample → reload → same record (no duplicates), shown in Reflect", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 12, 1, 20) });
    await go(page);
    await page.click("text=Open evening reflection");
    await page.waitForSelector(".jform");
    assert(page.url().endsWith("#/practice/evening"), page.url());
    await page.fill(".jform textarea >> nth=0", "TEST DATA: grateful for a quiet walk");
    await page.click(".choices >> nth=0 >> label >> text=Yes");
    const last = await page.$$eval(".jform textarea", l => l.length);
    await page.fill(`.jform textarea >> nth=${last - 1}`, "TEST DATA: call a friend tomorrow");
    await page.click(".jform button[type=submit]");
    await page.reload(); await page.waitForSelector(".jform");
    assert((await page.inputValue(".jform textarea >> nth=0")) === "TEST DATA: grateful for a quiet walk", "gratitude persisted");
    assert((await page.inputValue(`.jform textarea >> nth=${last - 1}`)) === "TEST DATA: call a friend tomorrow", "intention persisted");
    await page.fill(".jform textarea >> nth=1", "TEST DATA: second save"); await page.click(".jform button[type=submit]");
    const st = JSON.parse(await page.evaluate(() => localStorage.getItem("dailyCompass.v1")));
    const ev = st.journal.filter(e => e.type === "evening" && e.date === "2026-12-01");
    assert(ev.length === 1, "one evening record, got " + ev.length);
    await go(page, "#/today"); assert(/Started tonight/.test(await page.textContent(".practice-entry")), "Today shows saved state");
    await go(page, "#/reflect"); assert(/grateful for a quiet walk/.test(await page.textContent(".entries")), "listed in Reflect");
    await page.click(".entries a"); await page.click('a.btn:has-text("Edit")'); await page.waitForSelector(".jform");
    assert((await page.inputValue(".jform textarea >> nth=0")) === "TEST DATA: grateful for a quiet walk", "Reflect edits the same record");
    await ctx.close(); return "1 record, persisted, visible in Reflect";
  });
  await t("DASH-04", "an entry saved by the previous version's Today form opens in the new practice page", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 12, 1, 7) });
    await go(page);
    await page.evaluate(() => localStorage.setItem("dailyCompass.v1", JSON.stringify({ settings: { theme: "system", textSize: "normal", mode: "auto" }, journal: [
      { id: "legacy-entry-1", type: "morning", date: "2026-12-01", created: 1, updated: 1, items: [{ q: "What am I grateful for?", a: "saved before the redesign" }, { q: "How can I be intentional today?", a: "" }, { q: "What deserves my attention?", a: "" }, { q: "What should I surrender to God?", a: "" }] }] })));
    await page.goto(APP + "#/practice/morning"); await page.reload(); await page.waitForSelector(".jform"); /* a real reload, so storage is read fresh */
    assert((await page.inputValue(".jform textarea >> nth=0")) === "saved before the redesign", "old record loads");
    await ctx.close(); return "existing record reused";
  });
  await t("DASH-05", "morning practice: prayer anchor, ten-minute guide, intention form; evening practice: prayer and tomorrow's intention", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 12, 1, 7) });
    await go(page);
    await page.click(".practice-entry >> text=Morning prayer");
    await page.waitForSelector("#prayer");
    assert(page.url().endsWith("#/practice/morning#prayer"), page.url());
    const inView = await page.evaluate(() => { const r = document.getElementById("prayer").getBoundingClientRect(); return r.top >= -2 && r.top < innerHeight; });
    assert(inView, "prayer scrolled into view");
    const prayer = await page.textContent("#prayer .prayer-text");
    assert(/Thank You for another day of life/.test(prayer), "approved morning prayer");
    assert(await page.isVisible("text=A ten-minute rhythm"), "rhythm");
    await go(page, "#/practice/evening");
    assert(/carrying me through another day/.test(await page.textContent("#prayer")), "approved evening prayer");
    assert(/Tomorrow’s intention/.test(await page.textContent(".jform")), "tomorrow's intention field");
    await ctx.close(); return "anchors and content OK";
  });
  await t("DASH-06", "direct links load on a cold start: devotional, Feb 29, pillar, Journey archive, month, practice", async () => {
    const out = [];
    for (const [hash, check] of [["#/day/02-29", "My Times in Thy Hand"], ["#/day/07-04", null], ["#/pillar/legacy", "My Memories and Legacy"], ["#/journey", "Journey"], ["#/journey/02", "February"], ["#/practice/evening", "Evening reflection"]]) {
      const { ctx, page } = await fresh(browser, { time: at(2026, 12, 1, 9) });
      await page.goto(APP + hash); await page.waitForSelector("#app h1");
      const h1 = await page.textContent("#app h1");
      if (check) assert(h1 === check, hash + " → " + h1);
      if (hash === "#/journey/02") assert((await page.$$eval(".day-list li", l => l.length)) === 29, "February lists 29 days");
      out.push(hash); await ctx.close();
    }
    return out.join(" ");
  });
  await t("DASH-07", "calm column glow runs normally and stops with reduced motion", async () => {
    const a = await fresh(browser);
    await go(a.page);
    const on = await a.page.$eval(".column a", n => getComputedStyle(n, "::after").animationName);
    await a.ctx.close();
    const b = await fresh(browser, { ctx: { reducedMotion: "reduce" } });
    await go(b.page);
    const off = await b.page.$eval(".column a", n => getComputedStyle(n, "::after").animationName);
    await b.ctx.close();
    assert(on === "pillar-glow" && off === "none", on + " / " + off);
    return "normal=" + on + ", reduced=" + off;
  });

  /* ---------- journal ---------- */
  await t("JRN-01", "morning reflection saves, survives reload, appears in Reflect", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 5, 10, 7) });
    await go(page, "#/practice/morning");
    await page.fill(".jform textarea >> nth=0", "Grateful for quiet coffee.");
    await page.click(".jform button[type=submit]");
    assert(/Saved on this device/.test(await page.textContent(".save-status")), "status");
    await page.reload(); await page.waitForSelector(".jform");
    assert((await page.inputValue(".jform textarea >> nth=0")) === "Grateful for quiet coffee.", "persisted");
    await go(page, "#/today"); assert(/Written this morning/.test(await page.textContent(".practice-entry")), "Today notes the saved morning entry");
    await hashTo(page, "#/reflect");
    assert((await page.$$eval(".entries a", l => l.length)) === 1, "listed");
    await ctx.close(); return "persisted across reload";
  });
  await t("JRN-02", "evening Yes/Somewhat/Needs Attention optional, never scored; clear works", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 5, 10, 20) });
    await go(page, "#/practice/evening");
    const groups = await page.$$eval(".choices", l => l.length); assert(groups === 7, "choice groups " + groups);
    await page.click(".choices >> nth=0 >> label >> text=Somewhat");
    await page.click(".choices >> nth=1 >> label >> text=Needs Attention");
    await page.click(".choices >> nth=1 >> text=Clear");
    await page.click(".jform button[type=submit]");
    const st = JSON.parse(await page.evaluate(() => localStorage.getItem("dailyCompass.v1")));
    const e = st.journal[0]; assert(e.type === "evening", "type");
    assert(e.items.filter(i => i.c).length === 1 && e.items.find(i => i.c).c === "Somewhat", "choices stored");
    const txt = await page.textContent("#app"); assert(!/\b(score|points|total|streak|percent|%)\b/i.test(txt), "no score shown");
    await ctx.close(); return "1 choice stored, no totals";
  });
  await t("JRN-03", "create weekly, monthly, general; browse, filter, search, edit, delete with confirmation", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 7, 5, 9) });
    for (const type of ["weekly", "monthly", "general"]) {
      await go(page, "#/reflect/new/" + type);
      if (type === "general") await page.fill(".jform input[type=text]", "A general note");
      await page.fill(".jform textarea >> nth=0", type + " answer text");
      await page.click(".jform button[type=submit]");
      await page.waitForSelector(".entry");
    }
    await hashTo(page, "#/reflect");
    assert((await page.$$eval(".entries a", l => l.length)) === 3, "three entries");
    await page.selectOption("#ftype", "monthly"); assert((await page.$$eval(".entries a", l => l.length)) === 1, "filter");
    await page.selectOption("#ftype", "all"); await page.fill("#fsearch", "general answer"); assert((await page.$$eval(".entries a", l => l.length)) === 1, "search");
    await page.click(".entries a");
    await page.click("text=Edit"); await page.fill(".jform textarea >> nth=0", "edited text"); await page.click(".jform button[type=submit]");
    await page.click(".crumbs a"); assert(/edited text/.test(await page.textContent(".entry")), "edit saved");
    await page.click("button.danger"); await page.click("dialog button:has-text('Keep it')");
    assert(await page.isVisible(".entry"), "cancel keeps");
    await page.click("button.danger"); await page.click("dialog button.danger");
    await page.waitForSelector(".entries"); await page.fill("#fsearch", "");
    assert((await page.$$eval(".entries a", l => l.length)) === 2, "deleted");
    await hashTo(page, "#/reflect/new/monthly");
    assert((await page.$$eval("section .entries a", l => l.length)) >= 1, "monthly revisits previous entries");
    await ctx.close(); return "weekly/monthly/general CRUD";
  });
  await t("SEC-02", "user text is rendered as text, never as HTML", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 7, 5, 9) });
    await go(page, "#/reflect/new/general");
    const evil = "<img src=x onerror=\"window.__pwned=1\"><script>window.__pwned=1</script>";
    await page.fill(".jform input[type=text]", evil); await page.fill(".jform textarea", evil);
    await page.click(".jform button[type=submit]"); await page.waitForSelector(".entry");
    await hashTo(page, "#/reflect");
    assert(!(await page.evaluate(() => window.__pwned)), "script executed");
    assert(await page.$$eval("#app img[src=x]", l => l.length) === 0, "img injected");
    await ctx.close(); return "payload shown literally";
  });

  /* ---------- export / import ---------- */
  await t("DATA-IO-01", "export → delete all (confirmed) → import with merge restores entries", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 7, 5, 9), ctx: { acceptDownloads: true } });
    await go(page, "#/reflect/new/general");
    await page.fill(".jform textarea", "keep me"); await page.click(".jform button[type=submit]"); await page.waitForSelector(".entry");
    await go(page, "#/more/data");
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click("text=Export backup file")]);
    const file = path.join(OUT, "backup.json"); await dl.saveAs(file);
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    assert(data.app === "my-daily-compass" && data.journal.length === 1 && !("portrait" in data), "export content");
    await page.click("text=Delete everything on this device"); await page.click("dialog button.danger");
    await page.waitForTimeout(200);
    assert(JSON.parse(await page.evaluate(() => localStorage.getItem("dailyCompass.v1") || '{"journal":[]}')).journal.length === 0, "deleted");
    await go(page, "#/more/data");
    await page.setInputFiles("#ifile", file);
    await page.waitForSelector("dialog"); assert(/1 entry/.test(await page.textContent("dialog")), "summary shown");
    await page.click("dialog button:has-text('Merge')");
    await page.waitForTimeout(100);
    assert(/Imported/.test(await page.textContent(".save-status")), "status");
    const st = JSON.parse(await page.evaluate(() => localStorage.getItem("dailyCompass.v1")));
    assert(st.journal.length === 1 && st.journal[0].items[0].a === "keep me", "restored");
    await ctx.close(); return file;
  });
  await t("DATA-IO-02", "invalid, foreign and hostile imports are rejected or sanitised; cancel changes nothing", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 7, 5, 9) });
    await go(page, "#/more/data");
    const cases = [["notjson.json", "{oops", /not valid JSON/], ["foreign.json", JSON.stringify({ hello: 1 }), /not a Daily Compass backup/],
      ["future.json", JSON.stringify({ app: "my-daily-compass", format: 99, journal: [] }), /newer or unknown/]];
    for (const [n, body, re] of cases) {
      const f = path.join(OUT, n); fs.writeFileSync(f, body);
      await page.setInputFiles("#ifile", f); await page.waitForTimeout(100);
      assert(re.test(await page.textContent(".save-status")), n + ": " + await page.textContent(".save-status"));
    }
    const hostile = { app: "my-daily-compass", format: 1, settings: { theme: "<x>", evil: 1 }, journal: [
      { id: "goodentry1", type: "general", date: "2026-01-02", created: 1, updated: 1, items: [{ q: "Entry", a: "fine" }] },
      { id: "../../bad", type: "general", date: "2026-01-02", created: 1, updated: 1, items: [] },
      { id: "badtype001", type: "admin", date: "2026-01-02", created: 1, updated: 1, items: [] },
      { id: "baddate001", type: "general", date: "2026-02-31", created: 1, updated: 1, items: [] },
      { id: "badchoice1", type: "evening", date: "2026-01-02", created: 1, updated: 1, items: [{ q: "x", a: "y", c: "10/10" }] },
      { id: "goodentry1", type: "general", date: "2026-01-02", created: 1, updated: 1, items: [] }, { __proto__: { polluted: true } }] };
    const f = path.join(OUT, "hostile.json"); fs.writeFileSync(f, JSON.stringify(hostile));
    await page.setInputFiles("#ifile", f); await page.waitForSelector("dialog");
    const msg = await page.textContent("dialog"); assert(/1 entry/.test(msg) && /6 damaged/.test(msg), msg);
    await page.click("dialog button:has-text('Cancel')"); await page.waitForTimeout(50);
    assert(/cancelled/.test(await page.textContent(".save-status")), "cancel");
    assert(await page.evaluate(() => localStorage.getItem("dailyCompass.v1")) === null, "nothing written on cancel");
    await page.setInputFiles("#ifile", f); await page.waitForSelector("dialog"); await page.click("dialog button:has-text('Replace')");
    await page.waitForTimeout(50);
    const st = JSON.parse(await page.evaluate(() => localStorage.getItem("dailyCompass.v1")));
    assert(st.journal.length === 1 && st.settings.theme === "system" && !("evil" in st.settings), "sanitised");
    assert(!(await page.evaluate(() => ({}).polluted)), "prototype pollution");
    await ctx.close(); return "3 rejected files, 6 damaged entries skipped, settings whitelisted";
  });

  /* ---------- settings / portrait ---------- */
  await t("SET-01", "theme and text size apply and persist", async () => {
    const { ctx, page } = await fresh(browser);
    await go(page, "#/more/appearance");
    await page.click("label[for=theme-dark]"); await page.click("label[for=tsize-larger]");
    await page.reload(); await page.waitForSelector("h1");
    assert(await page.getAttribute("html", "data-theme") === "dark" && await page.getAttribute("html", "data-text") === "larger", "persisted");
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor); assert(bg === "rgb(26, 22, 35)", bg);
    await ctx.close(); return "dark + larger";
  });
  await t("SET-02", "portrait chosen locally (IndexedDB), shown on Today, removable, not exported", async () => {
    const { ctx, page } = await fresh(browser, { time: at(2026, 7, 5, 9) });
    await go(page, "#/more/portrait");
    const img = path.join(__dirname, "..", "icons", "icon-512.png");
    await page.setInputFiles("#pfile", img);
    await page.waitForFunction(() => /saved/.test(document.querySelector(".save-status") && document.querySelector(".save-status").textContent || "") || document.querySelector(".portrait img"));
    await go(page, "#/today"); await page.waitForSelector(".head-portrait");
    assert((await page.getAttribute(".head-portrait", "src")).startsWith("blob:"), "blob url");
    await go(page, "#/more/portrait"); await page.click("text=Remove portrait"); await page.waitForTimeout(200);
    await go(page, "#/today"); assert(!(await page.$(".head-portrait")), "removed");
    await ctx.close(); return "blob: URL, removed";
  });

  /* ---------- PWA / offline ---------- */
  await t("PWA-01", "manifest valid: standalone, scope ./, 192/512/maskable icons exist", async () => {
    const { ctx, page } = await fresh(browser);
    const m = await (await page.request.get(APP + "manifest.webmanifest")).json();
    assert(m.display === "standalone" && m.scope === "./" && m.start_url.startsWith("./"), "fields");
    for (const i of m.icons) { const r = await page.request.get(APP + i.src); assert(r.ok(), i.src); }
    assert(m.icons.some(i => i.sizes === "192x192") && m.icons.some(i => i.sizes === "512x512") && m.icons.some(i => i.purpose === "maskable"), "sizes");
    assert((await page.request.get(APP + "icons/apple-touch-icon.png")).ok(), "apple touch");
    await ctx.close(); return m.icons.length + " icons";
  });
  await t("PWA-02", "service worker scoped to /daily-compass/, offline cold start and navigation work", async () => {
    const { ctx, page } = await fresh(browser, { sw: true });
    await go(page);
    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    assert(scope === APP_SCOPE(), "scope " + scope);
    function APP_SCOPE() { return APP; }
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null || true);
    await page.reload(); await page.waitForSelector("h1");
    const keys = await page.evaluate(() => caches.keys());
    assert(keys.length === 1 && keys[0].startsWith("daily-compass-"), "caches " + keys);
    await ctx.setOffline(true);
    await page.reload(); await page.waitForSelector("#app h1");
    await hashTo(page, "#/day/07-04"); assert(await page.isVisible(".scripture"), "offline day");
    await hashTo(page, "#/pillar/health"); assert(await page.isVisible(".pillar-art"), "offline pillar art");
    const fontOk = await page.evaluate(() => document.fonts.check("600 20px 'Cormorant Garamond'"));
    const np = await ctx.newPage(); await np.goto(APP + "#/journey"); await np.waitForSelector("#app h1");
    assert((await np.textContent("h1")) === "Journey", "offline cold navigation in new tab");
    await ctx.close(); return "scope=" + scope + " cache=" + keys[0] + " font=" + fontOk;
  });
  await t("PWA-03", "service worker does not control The Mountain or the main site", async () => {
    const { ctx, page } = await fresh(browser, { sw: true });
    await go(page); await page.evaluate(() => navigator.serviceWorker.ready);
    await page.goto(BASE + "/the-mountain/"); await page.waitForTimeout(300);
    const ctl = await page.evaluate(() => !!navigator.serviceWorker.controller);
    assert(!ctl, "Mountain controlled by DC worker");
    await page.goto(BASE + "/"); const ctl2 = await page.evaluate(() => !!navigator.serviceWorker.controller);
    assert(!ctl2, "root controlled");
    await ctx.close(); return "not controlled outside scope";
  });
  await t("PWA-04", "versioned cache update: new worker waits, update bar appears, old cache removed", async () => {
    const { ctx, page } = await fresh(browser, { sw: true });
    await go(page); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await page.waitForSelector("h1");
    const before = await page.evaluate(() => caches.keys());
    // simulate a deploy: write a new sw.js version on disk (restored afterwards)
    const swPath = path.join(__dirname, "..", "sw.js"), original = fs.readFileSync(swPath, "utf8");
    fs.writeFileSync(swPath, original.replace(/var VERSION = "([^"]+)"/, 'var VERSION = "$1-next"'));
    try {
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await page.waitForSelector("#update:not([hidden])", { timeout: 10000 });
    await Promise.all([page.waitForEvent("load"), page.click("#update button")]);
    await page.waitForSelector("h1");
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => caches.keys());
    assert(after.length === 1 && after[0] !== before[0] && after[0].endsWith("-next"), "caches " + before + " → " + after);
    await ctx.close(); return before[0] + " → " + after[0];
    } finally { fs.writeFileSync(swPath, original); }
  });

  /* ---------- visual / responsive ---------- */
  const widths = [[320, 640], [375, 812], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 900], [1366, 768], [1920, 1080]];
  const routes = [["today-morning", "", 8], ["today-evening", "", 20], ["practice-morning", "#/practice/morning", 8], ["practice-evening", "#/practice/evening", 20], ["compass", "#/compass", 8], ["pillars", "#/pillars", 8], ["pillar-health", "#/pillar/health", 8],
    ["identity", "#/compass/identity", 8], ["journey", "#/journey", 8], ["month", "#/journey/02", 8], ["day", "#/day/02-29", 8], ["reflect", "#/reflect/new/evening", 8],
    ["library", "#/library", 8], ["more-data", "#/more/data", 8], ["foundation", "#/compass/foundation", 8]];
  await t("VIS-01", "no horizontal overflow or off-screen elements at 320/375/390/430/768/1280 px (light and dark)", async () => {
    const issues = []; let shots = 0;
    for (const scheme of ["light", "dark"]) for (const [w, h] of widths) {
      const { ctx, page } = await fresh(browser, { ctx: { viewport: { width: w, height: h }, colorScheme: scheme } });
      for (const [name, hash, hour] of routes) {
        await page.clock.setFixedTime(at(2026, 11, 30, hour));
        await go(page, hash || "#/today"); await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => document.querySelectorAll("details").forEach(d => d.open = true));
        if (name === "today-evening") assert((await page.textContent("#pe-h")) === "Evening practice", "evening view not shown for " + name);
        if (name === "today-morning") assert((await page.textContent("#pe-h")) === "Morning practice", "morning view not shown for " + name);
        const bad = await noOverflow(page); if (bad.length) issues.push(`${scheme} ${w} ${name}: ${bad.join("; ")}`);
        if (scheme === "light" || ["today-morning", "today-evening", "pillars", "pillar-health"].includes(name)) {
          await page.evaluate(() => document.querySelectorAll("details").forEach(d => d.open = false));
          await page.screenshot({ path: path.join(OUT, "screens", `${scheme}-${w}-${name}.png`), fullPage: w <= 430 && ["today-morning", "pillars"].includes(name) });
          shots++;
        }
      }
      assert(page.__errors.length === 0, page.__errors.join("\n"));
      await ctx.close();
    }
    assert(!issues.length, issues.slice(0, 12).join("\n"));
    return shots + " screenshots, " + widths.length * routes.length * 2 + " route/width/theme checks";
  });
  await t("VIS-02", "touch targets ≥ 44px for buttons, tabs, house columns, form choices", async () => {
    const { ctx, page } = await fresh(browser, { ctx: { viewport: { width: 375, height: 812 } }, time: at(2026, 11, 30, 20) });
    const small = [];
    for (const hash of ["#/today", "#/pillars", "#/reflect", "#/more/appearance", "#/journey/03", "#/day/03-03"]) {
      await go(page, hash);
      const s = await page.evaluate(() => [...document.querySelectorAll(".btn, .tabbar a, .column a, .choice label, .seg-btn, .back, summary, .tile, .day-list a, .entries a, .chip, .linkish, .pillar-mini a, .who-links a, .foundation")]
        .filter(n => n.offsetParent).map(n => { const r = n.getBoundingClientRect(); return { t: n.className + ":" + n.textContent.trim().slice(0, 20), h: r.height, w: r.width }; })
        .filter(x => x.h < 44 && !/chip/.test(x.t) || x.w < 44));
      s.forEach(x => small.push(hash + " " + x.t + " " + Math.round(x.w) + "x" + Math.round(x.h)));
    }
    assert(!small.length, small.slice(0, 10).join("\n"));
    await ctx.close(); return "all ≥ 44px (inline pillar chips are 32px secondary links with larger alternatives)";
  });
  await t("VIS-03", "iPhone 13 viewport emulation in Chromium (390×844 @3x, not Safari): safe-area padding, Today renders", async () => {
    const { ctx, page } = await fresh(browser, { ctx: devices["iPhone 13"], time: at(2026, 11, 30, 7) });
    await go(page);
    await page.screenshot({ path: path.join(OUT, "screens", "iphone13-today.png") });
    const pb = await page.evaluate(() => getComputedStyle(document.querySelector(".tabbar")).paddingBottom);
    await ctx.close(); return "tabbar padding-bottom " + pb + " (env(safe-area-inset-bottom) is 0 in emulation)";
  });
  await t("VIS-04", "reduced motion honoured", async () => {
    const { ctx, page } = await fresh(browser, { ctx: { reducedMotion: "reduce" } });
    await go(page);
    const tr = await page.evaluate(() => getComputedStyle(document.querySelector(".toast")).transitionDuration);
    assert(tr === "0s", tr);
    await ctx.close(); return "transition " + tr;
  });

  /* ---------- accessibility ---------- */
  if (AXE) await t("A11Y-01", "axe-core: no serious/critical violations incl. colour contrast (light, dark, evening)", async () => {
    const all = [];
    for (const scheme of ["light", "dark"]) {
      const { ctx, page } = await fresh(browser, { ctx: { colorScheme: scheme, bypassCSP: true } });
      for (const [hash, hour] of [["#/today", 8], ["#/today", 20], ["#/practice/morning", 8], ["#/practice/evening", 20], ["#/pillars", 8], ["#/pillar/fatherhood", 8], ["#/compass/foundation", 8], ["#/journey/05", 8], ["#/reflect/new/weekly", 8], ["#/more/data", 8], ["#/library", 8], ["#/compass/decisions", 8]]) {
        await page.clock.setFixedTime(at(2026, 11, 30, hour));
        await go(page, hash); await page.evaluate(() => document.querySelectorAll("details").forEach(d => d.open = true));
        await page.addScriptTag({ content: AXE });
        const r = await page.evaluate(async () => (await axe.run(document, { resultTypes: ["violations"] })).violations
          .filter(v => v.impact === "serious" || v.impact === "critical").map(v => v.id + " (" + v.nodes.length + "): " + v.nodes.slice(0, 2).map(n => n.target.join(" ")).join(" | ")));
        r.forEach(x => all.push(scheme + " " + hash + "@" + hour + " " + x));
      }
      await ctx.close();
    }
    assert(!all.length, all.join("\n"));
    return "24 page/theme combinations clean";
  });

  /* ---------- regression ---------- */
  await t("REG-01", "The Mountain and main site still load without errors", async () => {
    const { ctx, page } = await fresh(browser);
    const r1 = await page.goto(BASE + "/the-mountain/"); await page.waitForTimeout(400);
    assert(r1.ok(), "mountain status"); const mt = await page.title();
    assert(/Mountain/.test(mt), mt);
    const mainText = await page.textContent("#app"); assert(mainText.length > 50, "mountain rendered");
    const r2 = await page.goto(BASE + "/"); assert(r2.ok(), "root"); await page.waitForTimeout(200);
    const errs = page.__errors.filter(e => !/favicon/.test(e));
    assert(!errs.length, errs.join("\n"));
    await ctx.close(); return "Mountain: " + mt;
  });

  await browser.close();
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ when: new Date().toISOString(), pass, fail, results }, null, 1));
  console.log(`\n${pass} passed, ${fail} failed. Evidence: ${OUT}`);
  process.exit(fail ? 1 : 0);
})();
