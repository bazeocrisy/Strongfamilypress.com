/* My Daily Compass — application.
   Privacy: everything stays on this device. No network requests are made by this file.
   Journal and settings live in localStorage (key below); the optional portrait lives in
   IndexedDB. Neither is encrypted. All user text is rendered with textContent, never HTML. */
(function () {
  "use strict";
  var C = DC.content, P = DC.pillars, F = DC.framework, S = DC.scripture, D = DC.devotionals;
  var KEY = "dailyCompass.v1";
  var VERSION = DC.meta.version;
  var PILLAR_BY_ID = {};
  P.forEach(function (p) { PILLAR_BY_ID[p.id] = p; });
  var DEV_BY_DATE = {};
  D.forEach(function (d) { DEV_BY_DATE[d.date] = d; });
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var app = document.getElementById("app");

  /* ---------------- DOM helpers ---------------- */
  function el(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === "text") n.textContent = v;
      else if (k === "class") n.className = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
      else if (v === true) n.setAttribute(k, "");
      else n.setAttribute(k, v);
    }
    for (var i = 2; i < arguments.length; i++) add(n, arguments[i]);
    return n;
  }
  function add(n, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(n, x); }); return; }
    n.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
  }
  var SVGNS = "http://www.w3.org/2000/svg";
  var ICONS = {
    faith: ["M4 6.5c2.8-1.3 5.6-1.3 8 .6v12.4c-2.4-1.9-5.2-1.9-8-.6z", "M20 6.5c-2.8-1.3-5.6-1.3-8 .6v12.4c2.4-1.9 5.2-1.9 8-.6z"],
    marriage: ["M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"],
    fatherhood: ["M8.5 9.5a3 3 0 1 0 0-.01z", "M17 11a2.2 2.2 0 1 0 0-.01z", "M3.5 19.5c.4-3.3 2.4-5.2 5-5.2s4.6 1.9 5 5.2", "M13.6 17c.6-1.7 1.9-2.7 3.4-2.7 2 0 3.3 1.6 3.6 4.2"],
    /* Pillar 4: heartbeat over hills (heartbeat/nature art, no people) */
    health: ["M2 21.5c3-2.4 6.3-3.6 10-3.6s7 1.2 10 3.6", "M2.5 9.5h4.5l2-4.5 3 9 2.5-6.5 1.5 3h5.5"],
    finances: ["M5 7c0-1.1 3.1-2 7-2s7 .9 7 2-3.1 2-7 2-7-.9-7-2z", "M5 7v4c0 1.1 3.1 2 7 2s7-.9 7-2V7", "M5 11v4c0 1.1 3.1 2 7 2s7-.9 7-2v-4", "M5 15v2.5c0 1.1 3.1 2 7 2s7-.9 7-2V15"],
    purpose: ["M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z", "M15.5 8.5l-2 5-5 2 2-5z"],
    /* Pillar 7: rooted tree (no people) */
    legacy: ["M12 2.8a5 4.4 0 0 0-4.8 5.8A3.5 3.5 0 0 0 8.3 14.6h7.4a3.5 3.5 0 0 0 1.1-6A5 4.4 0 0 0 12 2.8z", "M12 9.8v8.7", "M12 12.4l-2.3-1.7", "M12 11.4l2.3-1.7", "M12 18.5l-3.8 2.4", "M12 18.5l3.8 2.4", "M12 18.5v3"],
    compass: ["M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 1 0 0-19z", "M12 5.5l2 6.5-2 6.5-2-6.5z", "M5.5 12h13"],
    today: ["M12 4v2", "M12 18v2", "M4 12h2", "M18 12h2", "M6.3 6.3l1.4 1.4", "M16.3 16.3l1.4 1.4", "M6.3 17.7l1.4-1.4", "M16.3 7.7l1.4-1.4", "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7z"],
    journey: ["M4 19c3-1 4-4 7-4s4 2 6 1 2-4 3-6", "M4 19h16", "M17 5l3 3-3 3"],
    reflect: ["M5 4h10l4 4v12H5z", "M15 4v4h4", "M8 12h8", "M8 15.5h8"],
    more: ["M5 12h.01", "M12 12h.01", "M19 12h.01"],
    left: ["M15 5l-7 7 7 7"], right: ["M9 5l7 7-7 7"]
  };
  function icon(name, cls) {
    var s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    s.setAttribute("class", "icon " + (cls || ""));
    (ICONS[name] || []).forEach(function (d) {
      var p = document.createElementNS(SVGNS, "path"); p.setAttribute("d", d); s.appendChild(p);
    });
    return s;
  }

  /* ---------------- storage ---------------- */
  var storageOk = true;
  var state; /* loaded below, after the validation constants exist */
  function blank() { return { settings: { theme: "system", textSize: "normal", mode: "auto" }, journal: [] }; }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      var s = JSON.parse(raw), b = blank();
      if (!s || typeof s !== "object") return b;
      b.settings = cleanSettings(s.settings);
      b.journal = Array.isArray(s.journal) ? s.journal.filter(validEntry) : [];
      return b;
    } catch (e) { storageOk = false; return blank(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); storageOk = true; return true; }
    catch (e) { storageOk = false; toast("This device would not save. Storage may be full or turned off."); return false; }
  }
  function cleanSettings(s) {
    s = s && typeof s === "object" ? s : {};
    return {
      theme: ["system", "light", "dark"].indexOf(s.theme) >= 0 ? s.theme : "system",
      textSize: ["normal", "large", "larger"].indexOf(s.textSize) >= 0 ? s.textSize : "normal",
      mode: ["auto", "morning", "evening"].indexOf(s.mode) >= 0 ? s.mode : "auto"
    };
  }
  var TYPES = ["morning", "evening", "weekly", "monthly", "general"];
  var TYPE_LABEL = { morning: "Morning", evening: "Evening", weekly: "Weekly", monthly: "Monthly", general: "General" };
  var LIMIT_TEXT = 20000;
  function validEntry(e) {
    if (!e || typeof e !== "object") return false;
    if (typeof e.id !== "string" || !/^[a-z0-9-]{6,64}$/i.test(e.id)) return false;
    if (TYPES.indexOf(e.type) < 0) return false;
    if (typeof e.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || isNaN(parseISO(e.date))) return false;
    if (typeof e.created !== "number" || typeof e.updated !== "number") return false;
    if (e.title !== undefined && (typeof e.title !== "string" || e.title.length > 200)) return false;
    if (!Array.isArray(e.items) || e.items.length > 40) return false;
    for (var i = 0; i < e.items.length; i++) {
      var it = e.items[i];
      if (!it || typeof it.q !== "string" || typeof it.a !== "string" || it.q.length > 400 || it.a.length > LIMIT_TEXT) return false;
      if (it.c !== undefined && it.c !== "" && C.eveningOptions.indexOf(it.c) < 0) return false;
    }
    return true;
  }
  function newId() {
    var r = "";
    try { var a = new Uint32Array(2); crypto.getRandomValues(a); r = a[0].toString(36) + a[1].toString(36); }
    catch (e) { r = Math.random().toString(36).slice(2); }
    return (Date.now().toString(36) + "-" + r).slice(0, 40);
  }
  state = load();
  function findEntry(type, date) {
    for (var i = 0; i < state.journal.length; i++) if (state.journal[i].type === type && state.journal[i].date === date) return state.journal[i];
    return null;
  }
  function upsert(entry) {
    var i = state.journal.findIndex(function (x) { return x.id === entry.id; });
    if (i >= 0) state.journal[i] = entry; else state.journal.push(entry);
    return save();
  }

  /* ---------------- portrait (IndexedDB, device only) ---------------- */
  var portraitURL = null;
  function idb(fn) {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error("no idb"));
      var r = indexedDB.open("dailyCompass", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("media"); };
      r.onerror = function () { rej(r.error); };
      r.onsuccess = function () {
        var db = r.result, tx = db.transaction("media", "readwrite"), st = tx.objectStore("media");
        var q = fn(st);
        tx.oncomplete = function () { res(q && q.result); db.close(); };
        tx.onerror = function () { rej(tx.error); db.close(); };
      };
    });
  }
  function loadPortrait() {
    return idb(function (st) { return st.get("portrait"); }).then(function (blob) {
      if (portraitURL) URL.revokeObjectURL(portraitURL);
      portraitURL = blob instanceof Blob ? URL.createObjectURL(blob) : null;
    }).catch(function () { portraitURL = null; });
  }
  function setPortrait(file) {
    return downscale(file).then(function (blob) {
      return idb(function (st) { return st.put(blob, "portrait"); });
    }).then(loadPortrait);
  }
  function removePortrait() { return idb(function (st) { return st["delete"]("portrait"); }).then(loadPortrait); }
  function downscale(file) {
    return new Promise(function (res, rej) {
      if (!/^image\/(png|jpeg|webp|gif|heic|heif)$/.test(file.type) && !/\.(png|jpe?g|webp|heic|heif)$/i.test(file.name)) return rej(new Error("type"));
      if (file.size > 25 * 1024 * 1024) return rej(new Error("size"));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var max = 900, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error("encode")); }, "image/jpeg", 0.86);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("decode")); };
      img.src = url;
    });
  }

  /* ---------------- dates (always the device's local calendar) ---------------- */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parseISO(s) { var p = s.split("-").map(Number); var d = new Date(p[0], p[1] - 1, p[2]); return d.getMonth() === p[1] - 1 ? d : NaN; }
  function mmdd(d) { return pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function longDate(d) { return d.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" }); }
  function mdLabel(key) { var m = +key.slice(0, 2), d = +key.slice(3); return MONTHS[m - 1] + " " + d; }
  function now() { return new Date(); }
  function autoMode(d) { var h = d.getHours(); return h >= 17 || h < 3 ? "evening" : "morning"; }
  function greeting(d) { var h = d.getHours(); return h < 12 && h >= 3 ? "Good morning" : h < 17 && h >= 12 ? "Good afternoon" : "Good evening"; }
  /* Next/previous calendar key, walking the 366-day cycle (includes Feb 29). */
  function stepKey(key, delta) {
    var m = +key.slice(0, 2) - 1, d = +key.slice(3) + delta;
    while (d < 1) { m = (m + 11) % 12; d += DAYS_IN[m]; }
    while (d > DAYS_IN[m]) { d -= DAYS_IN[m]; m = (m + 1) % 12; }
    return pad(m + 1) + "-" + pad(d);
  }

  /* ---------------- theme ---------------- */
  function applySettings() {
    var r = document.documentElement;
    if (state.settings.theme === "system") r.removeAttribute("data-theme"); else r.setAttribute("data-theme", state.settings.theme);
    r.setAttribute("data-text", state.settings.textSize);
  }

  /* ---------------- shared components ---------------- */
  function ref(r) { return r.replace(/-/g, "–"); }
  function verse(r) { var v = S[r]; return v ? v.text : ""; }
  function scriptureBlock(r, opts) {
    opts = opts || {};
    return el("figure", { class: "scripture" + (opts.large ? " scripture-large" : "") },
      el("blockquote", { text: verse(r) }),
      el("figcaption", null, el("cite", { text: ref(r) }), el("span", { class: "kjv", text: " KJV" })));
  }
  function section(title, cls, children, level) {
    var id = "h-" + Math.random().toString(36).slice(2, 8);
    return el("section", { class: "card " + (cls || ""), "aria-labelledby": id }, el(level || "h2", { id: id, text: title }), children);
  }
  function lines(arr, cls) { return arr.map(function (t) { return el("p", { class: cls || null, text: t }); }); }
  function list(arr, ordered, cls) { return el(ordered ? "ol" : "ul", { class: cls || null }, arr.map(function (t) { return el("li", { text: t }); })); }
  function pageHead(kicker, title, sub) {
    return el("header", { class: "page-head" }, kicker ? el("p", { class: "kicker", text: kicker }) : null,
      el("h1", { tabindex: "-1", text: title }), sub ? el("p", { class: "lede", text: sub }) : null);
  }
  function back(href, label) { return el("a", { class: "back", href: href }, icon("left"), el("span", { text: label })); }
  function details(summary, body, open) {
    return el("details", { class: "fold", open: !!open }, el("summary", null, el("span", { text: summary })), el("div", { class: "fold-body" }, body));
  }
  function pillarChip(id) {
    var p = PILLAR_BY_ID[id];
    return el("a", { class: "chip p-" + id, href: "#/pillar/" + id }, icon(id), el("span", { text: p.short }));
  }

  /* The seven-pillar house. Seven real links on a foundation of God.
     Columns show icon + short name at every width; wider screens add the
     subtitle and motto. A full list follows on narrow screens. */
  function house(opts) {
    opts = opts || {};
    return el("div", { class: "house-wrap" },
      el("nav", { class: "house", "aria-label": "A Life Well Lived: the Seven Pillars of Life" },
        el("div", { class: "roof" },
          el("p", { class: "roof-title", text: C.journey }),
          el("p", { class: "roof-sub", text: "The Seven Pillars of Life" })),
        el("ul", { class: "columns" }, P.map(function (p) {
          return el("li", { class: "column p-" + p.id },
            el("a", { href: "#/pillar/" + p.id, "data-pillar": p.id, "aria-label": "Pillar " + p.number + ": " + p.title + ". " + p.motto },
              el("span", { class: "cap", "aria-hidden": "true" }),
              icon(p.id, "col-icon"),
              el("span", { class: "col-name", text: p.short }),
              el("span", { class: "col-sub", text: p.subtitle }),
              el("span", { class: "col-motto", text: p.motto }),
              el("span", { class: "col-base", "aria-hidden": "true" })));
        })),
        el("a", { class: "foundation", href: "#/compass/foundation", "aria-label": "God, my foundation: Scripture, prayer, wisdom and obedience hold up every pillar. Open my foundation." },
          el("span", { class: "found-title", text: "GOD — MY FOUNDATION" }),
          el("span", { class: "found-stones", "aria-hidden": "true" },
            ["Scripture", "Prayer", "Wisdom", "Obedience"].map(function (w) { return el("span", { class: "stone", text: w }); })))),
      el("p", { class: "house-caption", text: "Every pillar stands on God. Scripture, prayer, wisdom and obedience hold up all seven." }),
      opts.list === false ? null : el("ol", { class: "pillar-mini", "aria-label": "The seven pillars" }, P.map(function (p) {
        return el("li", null, el("a", { href: "#/pillar/" + p.id, class: "p-" + p.id, "aria-label": p.title + ": " + p.motto }, icon(p.id),
          el("span", null, el("strong", { text: p.short }), el("span", { class: "row-sub", text: p.motto }))));
      })));
  }
  function mottoBand() {
    return el("aside", { class: "motto-band", "aria-label": "Motto" }, el("p", { text: C.motto }));
  }
  function portraitFigure() {
    if (portraitURL) return el("figure", { class: "portrait" }, el("img", { src: portraitURL, alt: "My portrait" }));
    return el("figure", { class: "portrait portrait-empty" }, el("div", { class: "emblem" }, icon("compass")),
      el("figcaption", null, el("a", { href: "#/more/portrait", text: "Add a portrait" }), " — it stays on this device."));
  }
  function identityCard(compact) {
    return el("section", { class: "card identity", "aria-labelledby": "id-h" },
      el("h2", { id: "id-h", text: "Who I am" }),
      el("dl", { class: "id-grid" + (compact ? " compact" : "") }, C.identity.map(function (pair) {
        return el("div", null, el("dt", { text: pair[0] }), el("dd", { text: pair[1] }));
      })),
      el("p", { class: "worth", text: C.worth }));
  }

  /* ---------------- toast & dialog ---------------- */
  var toastEl = document.getElementById("toast"), toastT;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("show"); }, 3800); }
  function ask(title, body, buttons) {
    return new Promise(function (resolve) {
      var dlg = el("dialog", { class: "dialog", "aria-labelledby": "dlg-h" },
        el("h2", { id: "dlg-h", text: title }), lines([].concat(body)),
        el("div", { class: "dialog-actions" }, buttons.map(function (b) {
          return el("button", { type: "button", class: "btn " + (b.cls || ""), text: b.label, onclick: function () { chosen = b.value; dlg.close(); } });
        })));
      var chosen = null; /* Escape or closing without a button counts as cancel */
      dlg.addEventListener("close", function () { dlg.remove(); resolve(chosen); });
      document.body.appendChild(dlg);
      if (dlg.showModal) dlg.showModal(); else { dlg.setAttribute("open", ""); }
      var first = dlg.querySelector("button"); if (first) first.focus();
    });
  }

  /* ---------------- Today: a personal dashboard ----------------
     Order (both modes): compact header → who I am (declaration + mission
     excerpts) → the house → today's Scripture and one optional step →
     a short way into the morning or evening practice. Long reading and
     the full forms live one tap away (#/day/MM-DD, #/practice/…). */
  var viewMode = null; /* null = follow setting/auto */
  var returnPillar = null; /* the column last opened from Today, to restore focus on return */
  function currentMode(d) { return viewMode || (state.settings.mode === "auto" ? autoMode(d) : state.settings.mode); }
  function devotionalFor(d) { return DEV_BY_DATE[mmdd(d)]; }
  function dayIndex(d) { return Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 1)) / 864e5); }

  function todayHead(d, mode) {
    return el("header", { class: "today-head " + mode },
      el("div", { class: "today-head-inner" },
        portraitURL ? el("img", { class: "head-portrait", src: portraitURL, alt: "My portrait" }) : null,
        el("div", { class: "head-text" },
          el("h1", { tabindex: "-1", text: greeting(d) }),
          el("p", { class: "today-date" }, el("time", { datetime: iso(d), text: longDate(d) }))),
        el("div", { class: "seg", role: "group", "aria-label": "Morning or evening" },
          ["morning", "evening"].map(function (m) {
            return el("button", { type: "button", class: "seg-btn", "aria-pressed": String(mode === m), text: m === "morning" ? "Morning" : "Evening",
              onclick: function () { viewMode = m; render(); } });
          }))));
  }
  function whoIAm() {
    return el("section", { class: "card who", "aria-labelledby": "who-h" },
      el("h2", { id: "who-h", class: "kicker", text: "Who I am" }),
      el("p", { class: "who-affirm", text: C.identityAffirmation }),
      el("p", { class: "who-declare", text: C.declaration[0] }),
      /* excerpt of the approved mission: its opening words, unaltered, then a link to the whole */
      el("p", { class: "who-mission" }, el("span", { class: "who-label", text: "My mission: " }), C.mission[0].split(", pursuing")[0] + "…"),
      el("p", { class: "who-links" },
        el("a", { href: "#/compass/identity", text: "Full identity" }),
        el("a", { href: "#/compass/mission", text: "Mission and vision" })));
  }
  function todayHouse() {
    return el("section", { class: "today-house", "aria-labelledby": "house-h" },
      el("h2", { id: "house-h", class: "sr-only", text: "A Life Well Lived" }), house());
  }
  function todayWord(dv) {
    var p = PILLAR_BY_ID[dv.pillar];
    return el("section", { class: "card word", "aria-labelledby": "word-h" },
      el("p", { class: "kicker word-kicker" }, el("span", { text: "Today’s Scripture" }), el("span", { class: "sr-only", text: ". Pillar: " }), pillarChip(p.id)),
      el("h2", { id: "word-h", text: dv.title }),
      scriptureBlock(dv.ref),
      el("div", { class: "one-thing" },
        el("h3", { text: "One thing I can do today" }),
        el("p", { class: "action-text", text: dv.action }),
        el("p", { class: "optional", text: "Optional. Nothing is tracked." })),
      el("a", { class: "btn primary", href: "#/day/" + dv.date, text: "Read today’s devotional" }));
  }
  function morningEntry(d, dv) {
    var saved = findEntry("morning", iso(d));
    return el("section", { class: "card practice-entry", "aria-labelledby": "pe-h" },
      el("h2", { id: "pe-h", text: "Morning practice" }),
      el("p", { class: "practice-line", text: C.morningPrayer[1] }),
      el("div", { class: "cta-row" },
        el("a", { class: "btn primary", href: "#/practice/morning", text: saved ? "Open my morning reflection" : "Pray and set my intention" }),
        el("a", { class: "btn ghost", href: "#/practice/morning#prayer", text: "Morning prayer" })),
      saved ? el("p", { class: "note", text: "Written this morning and saved on this device." }) : null);
  }
  function eveningEntry(d, dv) {
    var saved = findEntry("evening", iso(d));
    var q = C.eveningQuestions[dayIndex(d) % C.eveningQuestions.length];
    return el("section", { class: "card practice-entry", "aria-labelledby": "pe-h" },
      el("h2", { id: "pe-h", text: "Evening practice" }),
      el("p", { class: "question", text: q }),
      el("div", { class: "cta-row" },
        el("a", { class: "btn primary", href: "#/practice/evening", text: "Open evening reflection" }),
        el("a", { class: "btn ghost", href: "#/practice/evening#prayer", text: "Evening prayer" })),
      el("p", { class: "note", text: saved ? "Started tonight and saved on this device." : "Gratitude, nine questions, journal, tomorrow’s intention and the evening prayer." }));
  }

  function viewToday() {
    var d = now(), mode = currentMode(d), dv = devotionalFor(d);
    document.body.dataset.mode = mode;
    /* One wrapper so wide screens can lay the same reading order out in two columns. */
    return el("div", { class: "dash" },
      todayHead(d, mode),
      whoIAm(),
      todayHouse(),
      todayWord(dv),
      mode === "morning" ? morningEntry(d, dv) : eveningEntry(d, dv),
      mottoBand(),
      dayNav(mmdd(d), true));
  }

  function devotionalArticle(dv, opts) {
    opts = opts || {};
    var p = PILLAR_BY_ID[dv.pillar];
    return el("article", { class: "card devotional", "aria-labelledby": "dv-h" },
      el("p", { class: "kicker" }, el("span", { text: "Theme: " + C.monthThemes[+dv.date.slice(0, 2) - 1] }), el("span", { class: "sr-only", text: ". Pillar: " }), pillarChip(p.id)),
      el(opts.h1 ? "h1" : "h2", { id: "dv-h", tabindex: opts.h1 ? "-1" : null, text: dv.title }),
      scriptureBlock(dv.ref, { large: true }),
      el("h3", { text: "Context" }), el("p", { text: dv.context }),
      el("h3", { text: "What it means" }), el("p", { text: dv.explanation }),
      el("h3", { text: "Living it today" }), el("p", { text: dv.application }),
      el("h3", { text: "A real-life example" }), el("p", { text: dv.example }),
      el("h3", { text: "Reflection" }), el("p", { class: "question", text: dv.reflection }));
  }
  function actionCard(dv) {
    return el("section", { class: "card action", "aria-labelledby": "act-h" },
      el("h2", { id: "act-h", text: "One small step" }), el("p", { class: "optional", text: "Optional. Nothing is tracked." }),
      el("p", { class: "action-text", text: dv.action }));
  }
  function prayerCard(title, arr, extra, id) {
    var hid = id || "pr-" + title.toLowerCase().replace(/[^a-z]+/g, "-");
    return el("section", { class: "card prayer", id: id || null, "aria-labelledby": hid + "-h" },
      el("h2", { id: hid + "-h", text: title }), el("div", { class: "prayer-text" }, lines(arr)),
      extra ? el("div", { class: "prayer-today" }, el("h3", { text: "Today’s prayer" }), el("p", { text: extra })) : null);
  }

  /* Full practices, one tap from Today. They use the same journalForm and the
     same saved record (one morning and one evening entry per date). */
  function viewPractice(which) {
    var d = now(), dv = devotionalFor(d), date = iso(d);
    if (which === "morning") {
      var mform = journalForm({
        type: "morning", date: date, existing: findEntry("morning", date),
        questions: C.morningQuestions.map(function (q) { return { q: q }; }),
        intro: "Optional. Answer one, all or none. Saved only on this device.",
        submit: "Save morning reflection"
      });
      return [el("div", { class: "crumbs" }, back("#/today", "Today")),
        pageHead(longDate(d), "Morning practice", "Stillness, prayer and one intention. Take as long as the morning allows."),
        details("A ten-minute rhythm (optional)", [
          el("ol", { class: "rhythm" }, C.tenMinutes.map(function (s) {
            return el("li", null, el("strong", { text: s[0] }), el("span", { class: "mins", text: " · about " + s[1] + " min" }), el("p", { text: s[2] }));
          })),
          el("p", { class: "note", text: C.tenMinutesNote })]),
        prayerCard("Morning prayer", C.morningPrayer, dv.prayer, "prayer"),
        section("Morning reflection and intention", "reflect-card", mform),
        el("p", { class: "center" }, el("a", { class: "btn ghost", href: "#/day/" + dv.date, text: "Today’s full devotional" }))];
    }
    if (which === "evening") {
      var eform = journalForm({
        type: "evening", date: date, existing: findEntry("evening", date),
        pre: [{ q: "Gratitude: what am I thankful for tonight?" }],
        questions: C.eveningQuestions.map(function (q, i) { return { q: q, choice: i < 7 }; }),
        post: [{ q: "Journal" }, { q: "Tomorrow’s intention" }],
        intro: "Optional. Answers are never scored or added up. Saved only on this device.",
        submit: "Save evening reflection"
      });
      return [el("div", { class: "crumbs" }, back("#/today", "Today")),
        pageHead(longDate(d), "Evening reflection", "Look back with grace, release the day to God, and rest."),
        section("Today’s devotional, in review", "review", [
          el("p", { class: "review-title" }, el("a", { href: "#/day/" + dv.date, text: dv.title })),
          scriptureBlock(dv.ref),
          el("p", { class: "question", text: dv.reflection }),
          el("p", { class: "note" }, el("strong", { text: "Today’s optional step: " }), dv.action)]),
        section("Evening reflection", "reflect-card", eform),
        prayerCard("Evening prayer", C.eveningPrayer, null, "prayer")];
    }
    return notFound();
  }

  /* Generic reflection form. Each question becomes {q, a, c}. */
  function journalForm(o) {
    var all = [].concat(o.pre || [], o.questions || [], o.post || []);
    var prev = {};
    if (o.existing) o.existing.items.forEach(function (it) { prev[it.q] = it; });
    var fields = [];
    var f = el("form", { class: "jform", novalidate: true });
    if (o.intro) f.appendChild(el("p", { class: "note", text: o.intro }));
    if (o.titleField) {
      var tId = "t-" + Math.random().toString(36).slice(2, 7);
      var tIn = el("input", { id: tId, type: "text", maxlength: "200", value: o.existing && o.existing.title || "", autocomplete: "off" });
      f.appendChild(el("div", { class: "field" }, el("label", { for: tId, text: "Title (optional)" }), tIn));
      fields.title = tIn;
    }
    all.forEach(function (item, i) {
      var id = "q-" + i + "-" + Math.random().toString(36).slice(2, 7), p = prev[item.q] || {};
      var ta = el("textarea", { id: id, rows: item.rows || 3, maxlength: String(LIMIT_TEXT) }); ta.value = p.a || "";
      var wrap = el("div", { class: "field" }, el("label", { for: id, text: item.q }));
      var choice = null;
      if (item.choice) {
        var name = "c-" + id;
        choice = el("fieldset", { class: "choices" }, el("legend", { class: "sr-only", text: "Optional answer for: " + item.q }),
          C.eveningOptions.map(function (opt) {
            var rid = name + "-" + opt.replace(/\W/g, "");
            var r = el("input", { type: "radio", name: name, id: rid, value: opt });
            if (p.c === opt) r.checked = true;
            return el("span", { class: "choice" }, r, el("label", { for: rid, text: opt }));
          }),
          el("button", { type: "button", class: "linkish", text: "Clear", onclick: function () { choice.querySelectorAll("input").forEach(function (x) { x.checked = false; }); } }));
        wrap.appendChild(choice);
      }
      wrap.appendChild(ta);
      f.appendChild(wrap);
      fields.push({ q: item.q, ta: ta, choice: choice });
    });
    var status = el("p", { class: "save-status", role: "status", "aria-live": "polite" });
    if (o.existing) status.textContent = "Last saved " + new Date(o.existing.updated).toLocaleString();
    f.appendChild(el("div", { class: "form-actions" }, el("button", { type: "submit", class: "btn primary", text: o.submit || "Save" }), status));
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var items = fields.map(function (x) {
        var c = x.choice ? x.choice.querySelector("input:checked") : null;
        var it = { q: x.q, a: x.ta.value.slice(0, LIMIT_TEXT) };
        if (x.choice) it.c = c ? c.value : "";
        return it;
      });
      var title = fields.title ? fields.title.value.trim().slice(0, 200) : undefined;
      var hasContent = items.some(function (it) { return it.a.trim() || it.c; }) || title;
      if (!hasContent) { status.textContent = "Nothing to save yet — and that is fine."; return; }
      var t = Date.now(), e = o.existing || { id: newId(), type: o.type, date: o.date, created: t };
      e.items = items; e.updated = t; if (title !== undefined) e.title = title;
      if (o.dateInput) e.date = o.dateInput.value || e.date;
      if (upsert(e)) {
        o.existing = e;
        status.textContent = "Saved on this device at " + new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + ".";
        if (o.after) o.after(e);
      }
    });
    return f;
  }

  function dayNav(key, isToday) {
    return el("nav", { class: "day-nav", "aria-label": "Other days" },
      el("a", { class: "btn ghost", href: "#/day/" + stepKey(key, -1) }, icon("left"), el("span", { text: "Previous day" })),
      isToday ? el("a", { class: "btn ghost", href: "#/journey", text: "All 366 days" }) : el("a", { class: "btn ghost", href: "#/today", text: "Today" }),
      el("a", { class: "btn ghost", href: "#/day/" + stepKey(key, 1) }, el("span", { text: "Next day" }), icon("right")));
  }

  function viewDay(key) {
    var dv = DEV_BY_DATE[key];
    if (!dv) return notFound();
    var leapNote = key === "02-29" ? el("p", { class: "note", text: "February 29 comes once every four years. On other years you can read it here any time." }) : null;
    return [
      el("div", { class: "crumbs" }, prevRoute === "today" || prevRoute === "practice" ? back("#/today", "Today") : back("#/journey/" + key.slice(0, 2), MONTHS[+key.slice(0, 2) - 1])),
      el("p", { class: "kicker center", text: mdLabel(key) }),
      leapNote,
      el("p", { class: "note center", text: "Reading another day does not mark or change anything." }),
      devotionalArticle(dv, { h1: true }),
      el("section", { class: "card prayer", "aria-labelledby": "dp-h" }, el("h2", { id: "dp-h", text: "Prayer" }), el("p", { text: dv.prayer })),
      actionCard(dv),
      dayNav(key, false)
    ];
  }

  /* ---------------- My Compass ---------------- */
  var COMPASS = [
    ["identity", "Identity", "Who I am, and my declaration"],
    ["mission", "Mission, Vision and Motto", "Why I live the way I do"],
    ["foundation", "Foundation, Principles and Values", "God beneath everything"],
    ["pillars", "The Seven Pillars", "The house of a life well lived"],
    ["affirmations", "Affirmations", "Twelve truths to choose"],
    ["decisions", "Decision Filter", "Eight questions before I say yes"],
    ["boundaries", "Boundaries", "Protecting peace with love"],
    ["maturity", "Emotional Maturity", "Responding, not reacting"],
    ["growth", "Growth Transitions", "Who I am becoming"],
    ["letter", "Letter to Myself", "Permission to live"],
    ["vision75", "Vision at 75", "Looking back on a life well lived"],
    ["prayers", "Morning and Evening Prayers", "Words to begin and end the day"]
  ];
  function viewCompass(sub) {
    if (!sub) {
      return [pageHead(C.philosophy, "My Compass", "The permanent framework beneath every day."),
        el("ul", { class: "tiles" }, COMPASS.map(function (c) {
          return el("li", null, el("a", { class: "tile", href: c[0] === "pillars" ? "#/pillars" : "#/compass/" + c[0] },
            el("span", { class: "tile-title", text: c[1] }), el("span", { class: "tile-sub", text: c[2] })));
        })),
        el("section", { class: "card closing", "aria-label": "Closing" }, lines(C.closing))];
    }
    var meta = COMPASS.filter(function (c) { return c[0] === sub; })[0];
    if (!meta) return notFound();
    var body = COMPASS_VIEWS[sub]();
    return [el("div", { class: "crumbs" }, back("#/compass", "My Compass")), pageHead(null, meta[1], meta[2])].concat(body);
  }
  var COMPASS_VIEWS = {
    identity: function () {
      return [identityCard(false),
        section("My declaration", "declaration", [el("p", { class: "who-affirm", text: C.identityAffirmation }), lines(C.declaration), scriptureBlock(C.declarationRef)])];
    },
    mission: function () {
      return [section("Mission", "", lines(C.mission)), section("Vision", "", lines(C.vision)),
        section("Motto", "motto-card", [el("p", { class: "motto-big", text: C.motto }), lines(C.mottoLines)])];
    },
    foundation: function () {
      return [
        section("God — my foundation", "", [el("p", { text: C.foundation.statement }), list(C.foundation.practices, false, "pills")]),
        section("How a life is built", "", [
          el("ol", { class: "flow", "aria-label": "Identity leads to values, principles, habits, character and legacy" },
            C.foundation.diagram.map(function (s) { return el("li", { text: s }); })),
          el("p", { class: "note", text: C.foundation.diagramNote })]),
        section("Five principles", "", F.principles.map(function (p, i) {
          return details((i + 1) + ". " + p.name, [el("p", { text: p.meaning }), scriptureBlock(p.ref),
            el("p", { class: "small" }, el("strong", { text: "Context: " }), p.context),
            el("h3", { text: "Application" }), el("p", { text: p.application }),
            el("h3", { text: "Example" }), el("p", { text: p.example }),
            el("p", { class: "question", text: p.reflection })]);
        })),
        section("Twelve values", "", F.values.map(function (v) {
          return details(v.name, [el("p", { text: v.meaning }), scriptureBlock(v.ref),
            el("h3", { text: "Example" }), el("p", { text: v.example }), el("p", { class: "question", text: v.reflection })]);
        }))
      ];
    },
    affirmations: function () { return [section("I choose", "affirm", list(C.affirmations, false, "affirm-list"))]; },
    decisions: function () {
      return [section("The filter", "", [list(C.decisionFilter, true, "filter"), el("p", { class: "motto-big small-motto", text: C.decisionNote })]),
        section("Worked examples", "", F.decisionExamples.map(function (x) {
          return details(x.area + ": " + x.situation, [
            el("ol", { class: "walk" }, C.decisionFilter.map(function (q, i) {
              return el("li", null, el("strong", { text: q + " " }), el("span", { text: x.walkthrough[i] }));
            })),
            el("p", { class: "outcome" }, el("strong", { text: "Outcome: " }), x.outcome)]);
        }))];
    },
    boundaries: function () { return [section("My boundaries", "", list(C.boundaries))]; },
    maturity: function () {
      return [el("p", { class: "note center", text: "Self-control is never the same as tolerating mistreatment. Boundaries, truth and asking for help belong to maturity too." }),
        section("When this happens, I choose", "", F.emotional.map(function (x) {
          return details(x.trigger + " → " + x.response, [
            el("h3", { text: "Example" }), el("p", { text: x.example }),
            el("h3", { text: "A constructive response" }), el("p", { text: x.constructive }),
            scriptureBlock(x.ref), el("p", { class: "note" }, el("strong", { text: "Small action: " }), x.action)]);
        }))];
    },
    growth: function () {
      return [el("p", { class: "note center", text: "Aspirations, not accusations." }),
        section("From → To", "", F.transitions.map(function (x) {
          return details(x.from + " → " + x.to, [el("p", { class: "aspire", text: x.aspiration }), scriptureBlock(x.ref),
            el("h3", { text: "Example" }), el("p", { text: x.example })]);
        }))];
    },
    letter: function () { return [el("section", { class: "card letter", "aria-label": "Letter to myself" }, lines(C.letter))]; },
    vision75: function () { return [section(C.vision75Intro, "vision75", list(C.vision75, false, "v75"))]; },
    prayers: function () { return [prayerCard("Morning prayer", C.morningPrayer), prayerCard("Evening prayer", C.eveningPrayer)]; }
  };

  /* ---------------- Pillars ---------------- */
  function viewPillars() {
    return [el("div", { class: "crumbs" }, back("#/compass", "My Compass")),
      pageHead("The Seven Pillars of Life", C.journey, "God is the foundation beneath all seven. Choose a column to open its pillar."),
      el("div", { class: "today-house" }, house({ list: false })),
      el("ol", { class: "pillar-list" }, P.map(function (p) {
        return el("li", null, el("a", { class: "pillar-row p-" + p.id, href: "#/pillar/" + p.id }, icon(p.id),
          el("span", null, el("strong", { text: p.number + ". " + p.title }), el("span", { class: "row-sub", text: p.motto }))));
      }))];
  }
  function pillarArt(p) {
    if (p.id === "health") return el("img", { class: "pillar-art", src: "img/health-symbol.svg", alt: "", width: "600", height: "400" });
    if (p.id === "legacy") return el("img", { class: "pillar-art", src: "img/legacy-symbol.svg", alt: "", width: "600", height: "400" });
    return el("div", { class: "pillar-emblem" }, icon(p.id));
  }
  function viewPillar(id) {
    var p = PILLAR_BY_ID[id]; if (!p) return notFound();
    var i = P.indexOf(p), prev = P[(i + 6) % 7], next = P[(i + 1) % 7];
    return [
      el("div", { class: "crumbs" }, prevRoute === "today" ? back("#/today", "Today") : back("#/pillars", "All seven pillars")),
      el("header", { class: "pillar-hero p-" + p.id },
        pillarArt(p),
        el("p", { class: "kicker", text: "Pillar " + p.number + " of 7 · " + p.short }),
        el("h1", { tabindex: "-1", text: p.title }),
        el("p", { class: "pillar-motto", text: p.motto }),
        el("p", { class: "pillar-sub", text: p.subtitle })),
      section("What I can do", "steps-card", [
        el("p", { class: "note", text: "Practical steps for this pillar. Choose one; none of them is required today." }),
        el("ol", { class: "steps" }, p.steps.map(function (s) {
          return el("li", null, el("strong", { text: s.title }), el("p", { text: s.detail }));
        }))]),
      section("Purpose", "", el("p", { text: p.purpose })),
      section("Long-term vision", "", el("p", { text: p.vision })),
      section("Scripture", "", [scriptureBlock(p.ref, { large: true }), el("h3", { text: "Context" }), el("p", { text: p.context }),
        el("h3", { text: "What it means here" }), el("p", { text: p.meaning })]),
      section(p.extra.title, "extra", el("p", { text: p.extra.detail })),
      section("Examples", "", p.examples.map(function (x) { return el("p", { class: "example", text: x }); })),
      el("div", { class: "two" },
        section("Daily", "", list(p.daily)),
        section("Weekly", "", list(p.weekly))),
      el("div", { class: "two" },
        section("Signs of growth", "growth", list(p.growth)),
        section("Warning signs", "warn", list(p.warnings))),
      section("Reflection", "", p.reflection.map(function (q) { return el("p", { class: "question", text: q }); })),
      prayerCard("Prayer", [p.prayer]),
      el("nav", { class: "day-nav", "aria-label": "Other pillars" },
        el("a", { class: "btn ghost", href: "#/pillar/" + prev.id }, icon("left"), el("span", { text: prev.short })),
        el("a", { class: "btn ghost", href: "#/today", text: "Today" }),
        el("a", { class: "btn ghost", href: "#/pillar/" + next.id }, el("span", { text: next.short }), icon("right")))
    ];
  }

  /* ---------------- Journey ---------------- */
  function viewJourney(month) {
    if (month) {
      var m = +month; if (!(m >= 1 && m <= 12)) return notFound();
      var days = D.filter(function (d) { return +d.date.slice(0, 2) === m; });
      var todayKey = mmdd(now());
      return [el("div", { class: "crumbs" }, back("#/journey", "Journey")),
        pageHead("Theme: " + C.monthThemes[m - 1], MONTHS[m - 1], days.length + " daily devotionals"),
        el("ol", { class: "day-list" }, days.map(function (d) {
          return el("li", null, el("a", { href: "#/day/" + d.date, class: d.date === todayKey ? "is-today" : null, "aria-current": d.date === todayKey ? "date" : null },
            el("span", { class: "dnum", text: String(+d.date.slice(3)) }),
            el("span", { class: "dtext" }, el("strong", { text: d.title }), el("span", { class: "row-sub", text: ref(d.ref) + " · " + PILLAR_BY_ID[d.pillar].short })),
            d.date === todayKey ? el("span", { class: "today-tag", text: "Today" }) : null));
        })),
        el("nav", { class: "day-nav", "aria-label": "Other months" },
          el("a", { class: "btn ghost", href: "#/journey/" + pad((m + 10) % 12 + 1) }, icon("left"), el("span", { text: MONTHS[(m + 10) % 12] })),
          el("a", { class: "btn ghost", href: "#/journey/" + pad(m % 12 + 1) }, el("span", { text: MONTHS[m % 12] }), icon("right")))];
    }
    var t = now();
    return [el("img", { class: "banner-art", src: "img/compass.webp", alt: "", width: "299", height: "163" }), pageHead(C.journey, "Journey", "Twelve monthly themes and 366 daily devotionals, one for every date including February 29."),
      el("div", { class: "cta-row" }, el("a", { class: "btn primary", href: "#/today", text: "Today’s devotional" }),
        el("a", { class: "btn", href: "#/library", text: "Scripture library" })),
      el("ul", { class: "months" }, MONTHS.map(function (name, i) {
        return el("li", null, el("a", { class: "month" + (i === t.getMonth() ? " is-now" : ""), href: "#/journey/" + pad(i + 1) },
          el("span", { class: "m-name", text: name }), el("span", { class: "m-theme", text: C.monthThemes[i] })));
      }))];
  }
  function viewLibrary() {
    var pillarItems = P.map(function (p) { return { ref: p.ref, title: p.title, context: p.context, meaning: p.meaning, pillar: p }; });
    return [el("div", { class: "crumbs" }, back("#/journey", "Journey")),
      pageHead("King James Version", "Scripture Library", "The verses beneath this rule of life, each with its context, meaning and application."),
      section("Foundational verses", "", F.library.map(function (x) {
        return details(ref(x.ref) + " — " + x.title, [scriptureBlock(x.ref), el("h3", { text: "Context" }), el("p", { text: x.context }),
          el("h3", { text: "Meaning" }), el("p", { text: x.meaning }), el("h3", { text: "Application" }), el("p", { text: x.application }),
          el("p", { class: "question", text: x.reflection })]);
      })),
      section("The seven pillar verses", "", pillarItems.map(function (x) {
        return details(ref(x.ref) + " — " + x.title, [scriptureBlock(x.ref), el("h3", { text: "Context" }), el("p", { text: x.context }),
          el("h3", { text: "Meaning" }), el("p", { text: x.meaning }),
          el("h3", { text: "Application" }), list(x.pillar.daily),
          el("p", { class: "question", text: x.pillar.reflection[0] }),
          el("p", null, el("a", { href: "#/pillar/" + x.pillar.id, text: "Open the " + x.pillar.short + " pillar" }))]);
      })),
      el("p", { class: "note center" }, "Every quotation is the King James Version (1769 text, public domain), checked against three independent sources. ",
        el("a", { href: "#/more/about", text: "About the text" }))];
  }

  /* ---------------- Reflect (journal) ---------------- */
  var filter = { type: "all", q: "" };
  function viewReflect(a, b) {
    if (a === "new") return newEntry(b);
    if (a === "entry") return entryView(b, false);
    if (a === "edit") return entryView(b, true);
    var entries = state.journal.slice().sort(function (x, y) { return x.date < y.date ? 1 : x.date > y.date ? -1 : y.updated - x.updated; });
    var listEl = el("ul", { class: "entries" });
    function fill() {
      listEl.textContent = "";
      var q = filter.q.toLowerCase();
      var shown = entries.filter(function (e) {
        if (filter.type !== "all" && e.type !== filter.type) return false;
        if (!q) return true;
        return (e.title || "").toLowerCase().indexOf(q) >= 0 || e.items.some(function (it) { return it.a.toLowerCase().indexOf(q) >= 0; });
      });
      if (!shown.length) listEl.appendChild(el("li", { class: "empty", text: entries.length ? "No entries match." : "No entries yet. Whenever you are ready." }));
      shown.forEach(function (e) {
        var firstText = e.title || (e.items.filter(function (it) { return it.a.trim(); })[0] || {}).a || "(choices only)";
        listEl.appendChild(el("li", null, el("a", { href: "#/reflect/entry/" + e.id },
          el("span", { class: "etype t-" + e.type, text: TYPE_LABEL[e.type] }),
          el("span", { class: "edate", text: parseISO(e.date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) }),
          el("span", { class: "eprev", text: firstText.slice(0, 120) }))));
      });
    }
    fill();
    var sel = el("select", { id: "ftype", onchange: function () { filter.type = sel.value; fill(); } },
      [el("option", { value: "all", text: "All entries" })].concat(TYPES.map(function (t) { return el("option", { value: t, text: TYPE_LABEL[t] }); })));
    sel.value = filter.type;
    var search = el("input", { id: "fsearch", type: "search", placeholder: "Search my entries", autocomplete: "off", oninput: function () { filter.q = search.value; fill(); } });
    search.value = filter.q;
    return [pageHead("Journal", "Reflect", "Morning, evening, weekly, monthly and general reflections. Optional, unscored, and kept on this device."),
      el("ul", { class: "new-grid" }, TYPES.map(function (t) {
        return el("li", null, el("a", { class: "btn" + (t === "weekly" || t === "monthly" ? " art-" + t : ""), href: "#/reflect/new/" + t, text: "New " + TYPE_LABEL[t].toLowerCase() }));
      })),
      el("div", { class: "filters" },
        el("div", { class: "field" }, el("label", { for: "ftype", text: "Show" }), sel),
        el("div", { class: "field" }, el("label", { for: "fsearch", text: "Search" }), search)),
      listEl,
      el("p", { class: "note" }, "Stored in this browser only, unencrypted. ", el("a", { href: "#/more/data", text: "Export a backup" }), " now and then.")];
  }
  function questionsFor(type) {
    if (type === "morning") return { questions: C.morningQuestions.map(function (q) { return { q: q }; }) };
    if (type === "evening") return { pre: [{ q: "Gratitude: what am I thankful for tonight?" }], questions: C.eveningQuestions.map(function (q, i) { return { q: q, choice: i < 7 }; }), post: [{ q: "Journal" }, { q: "Tomorrow’s intention" }] };
    if (type === "weekly") return { questions: C.weeklyQuestions.map(function (q) { return { q: q }; }), post: [{ q: "A prayer for the week (optional)" }, { q: "Next week’s intention" }] };
    if (type === "monthly") return { questions: C.monthlyQuestions.map(function (x) { return { q: x[0] + " — " + x[1] }; }) };
    return { titleField: true, questions: [{ q: "Entry", rows: 8 }] };
  }
  function newEntry(type, existing) {
    if (TYPES.indexOf(type) < 0) return notFound();
    var dId = "edate";
    var dateIn = el("input", { id: dId, type: "date", value: existing ? existing.date : iso(now()), required: true });
    var cfg = questionsFor(type);
    var art = type === "weekly" ? el("img", { class: "banner-art", src: "img/mountain-weekly.webp", alt: "", width: "175", height: "115" })
      : type === "monthly" ? el("img", { class: "banner-art", src: "img/valley-monthly.webp", alt: "", width: "175", height: "119" }) : null;
    var revisit = null;
    if (type === "monthly") {
      var prior = state.journal.filter(function (e) { return e.type === "monthly" || e.type === "weekly"; })
        .sort(function (a, b) { return a.date < b.date ? 1 : -1; }).filter(function (e) { return !existing || e.id !== existing.id; }).slice(0, 6);
      revisit = section("Revisit previous entries", "", prior.length ? el("ul", { class: "entries" }, prior.map(function (e) {
        return el("li", null, el("a", { href: "#/reflect/entry/" + e.id }, el("span", { class: "etype t-" + e.type, text: TYPE_LABEL[e.type] }),
          el("span", { class: "edate", text: parseISO(e.date).toLocaleDateString() })));
      })) : el("p", { class: "note", text: "Earlier weekly and monthly entries will appear here." }));
    }
    var form = journalForm({
      type: type, date: existing ? existing.date : iso(now()), existing: existing || null, dateInput: dateIn,
      titleField: cfg.titleField, pre: cfg.pre, questions: cfg.questions, post: cfg.post,
      intro: "Optional and never scored. Saved only on this device.", submit: existing ? "Save changes" : "Save entry",
      after: function (e) { if (!existing) location.hash = "#/reflect/entry/" + e.id; }
    });
    form.insertBefore(el("div", { class: "field" }, el("label", { for: dId, text: "Date" }), dateIn), form.firstChild.nextSibling);
    return [el("div", { class: "crumbs" }, back(existing ? "#/reflect/entry/" + existing.id : "#/reflect", existing ? "Entry" : "Reflect")),
      art, pageHead(TYPE_LABEL[type] + " reflection", existing ? "Edit entry" : "New " + TYPE_LABEL[type].toLowerCase() + " entry"),
      type === "weekly" || type === "monthly" ? prayerCard("A short prayer", ["Father God, show me what You have been teaching me, and give me grace to adjust without guilt. In Jesus' name, Amen."]) : null,
      el("section", { class: "card reflect-card" }, form), revisit];
  }
  function entryView(id, editing) {
    var e = state.journal.filter(function (x) { return x.id === id; })[0];
    if (!e) return notFound("That entry is not on this device.");
    if (editing) return newEntry(e.type, e);
    return [el("div", { class: "crumbs" }, back("#/reflect", "Reflect")),
      pageHead(TYPE_LABEL[e.type] + " · " + parseISO(e.date).toLocaleDateString(undefined, { dateStyle: "long" }), e.title || TYPE_LABEL[e.type] + " reflection"),
      el("section", { class: "card entry" }, e.items.filter(function (it) { return it.a.trim() || it.c; }).map(function (it) {
        return el("div", { class: "qa" }, el("h2", { class: "q", text: it.q }), it.c ? el("p", { class: "c", text: it.c }) : null,
          it.a ? el("p", { class: "a", text: it.a }) : null);
      })),
      el("p", { class: "note", text: "Created " + new Date(e.created).toLocaleString() + (e.updated !== e.created ? " · edited " + new Date(e.updated).toLocaleString() : "") }),
      el("div", { class: "cta-row" },
        el("a", { class: "btn primary", href: "#/reflect/edit/" + e.id, text: "Edit" }),
        el("button", { type: "button", class: "btn danger", text: "Delete", onclick: function () {
          ask("Delete this entry?", "It will be removed from this device. This cannot be undone.", [
            { label: "Keep it", value: false }, { label: "Delete", value: true, cls: "danger" }]).then(function (yes) {
            if (!yes) return;
            state.journal = state.journal.filter(function (x) { return x.id !== e.id; });
            if (save()) { toast("Entry deleted."); location.hash = "#/reflect"; }
          });
        } }))];
  }

  /* ---------------- More ---------------- */
  var MORE = [["appearance", "Appearance"], ["portrait", "Portrait"], ["data", "My data"], ["privacy", "Privacy and storage"], ["install", "Install on iPhone"], ["about", "About"]];
  function viewMore(sub) {
    if (!sub) return [pageHead(null, "More"),
      el("ul", { class: "tiles" }, MORE.map(function (m) { return el("li", null, el("a", { class: "tile", href: "#/more/" + m[0] }, el("span", { class: "tile-title", text: m[1] }))); }).concat(
        [el("li", null, el("a", { class: "tile", href: "#/compass/letter" }, el("span", { class: "tile-title", text: "Letter to myself" }))),
         el("li", null, el("a", { class: "tile", href: "#/compass/affirmations" }, el("span", { class: "tile-title", text: "Affirmations" }))),
         el("li", null, el("a", { class: "tile", href: "#/library" }, el("span", { class: "tile-title", text: "Scripture library" })))])),
      mottoBand()];
    var fn = MORE_VIEWS[sub]; if (!fn) return notFound();
    var label = MORE.filter(function (m) { return m[0] === sub; })[0][1];
    return [el("div", { class: "crumbs" }, back("#/more", "More")), pageHead(null, label)].concat(fn());
  }
  function radioGroup(legend, name, options, value, onchange) {
    return el("fieldset", { class: "radios" }, el("legend", { text: legend }), options.map(function (o) {
      var id = name + "-" + o[0];
      var r = el("input", { type: "radio", name: name, id: id, value: o[0], onchange: function () { onchange(o[0]); } });
      if (value === o[0]) r.checked = true;
      return el("span", { class: "choice" }, r, el("label", { for: id, text: o[1] }));
    }));
  }
  var MORE_VIEWS = {
    appearance: function () {
      return [el("section", { class: "card" },
        radioGroup("Theme", "theme", [["system", "Match my device"], ["light", "Light"], ["dark", "Dark"]], state.settings.theme, function (v) { state.settings.theme = v; save(); applySettings(); }),
        radioGroup("Text size", "tsize", [["normal", "Standard"], ["large", "Large"], ["larger", "Larger"]], state.settings.textSize, function (v) { state.settings.textSize = v; save(); applySettings(); }),
        radioGroup("Today opens in", "mode", [["auto", "Morning until 5 pm, then evening"], ["morning", "Always morning"], ["evening", "Always evening"]], state.settings.mode, function (v) { state.settings.mode = v; viewMode = null; save(); }))];
    },
    portrait: function () {
      var input = el("input", { id: "pfile", type: "file", accept: "image/*", class: "sr-only" });
      var status = el("p", { class: "save-status", role: "status", "aria-live": "polite" });
      input.addEventListener("change", function () {
        var f = input.files && input.files[0]; if (!f) return;
        status.textContent = "Preparing…";
        setPortrait(f).then(function () { status.textContent = "Portrait saved on this device."; render(); })
          .catch(function () { status.textContent = "That image could not be used. Try a JPEG or PNG photo."; });
      });
      return [el("section", { class: "card" }, portraitFigure(),
        el("p", { text: "Choose a photo to show on the Today screen. It is resized and kept only in this browser on this device. It is never uploaded, never included in exports, and never part of the public website." }),
        el("div", { class: "cta-row" }, el("label", { class: "btn primary", for: "pfile", text: portraitURL ? "Choose a different photo" : "Choose a photo" }), input,
          portraitURL ? el("button", { type: "button", class: "btn danger", text: "Remove portrait", onclick: function () {
            removePortrait().then(function () { toast("Portrait removed from this device."); render(); });
          } }) : null), status)];
    },
    data: function () {
      var input = el("input", { id: "ifile", type: "file", accept: "application/json,.json", class: "sr-only" });
      var status = el("p", { class: "save-status", role: "status", "aria-live": "polite" });
      input.addEventListener("change", function () { var f = input.files && input.files[0]; input.value = ""; if (f) importFile(f, status); });
      return [
        el("section", { class: "card" }, el("h2", { text: "Export a backup" }),
          el("p", { text: "Saves your journal entries and settings as a file you control. The portrait is not included." }),
          el("p", { class: "note", text: state.journal.length + " entr" + (state.journal.length === 1 ? "y" : "ies") + " on this device." }),
          el("button", { type: "button", class: "btn primary", text: "Export backup file", onclick: exportData })),
        el("section", { class: "card" }, el("h2", { text: "Import a backup" }),
          el("p", { text: "Choose a backup file exported from My Daily Compass. You will see what it contains and confirm before anything changes." }),
          el("label", { class: "btn", for: "ifile", text: "Choose backup file" }), input, status),
        el("section", { class: "card danger-zone" }, el("h2", { text: "Delete my data" }),
          el("p", { text: "Removes every journal entry, setting and the portrait from this device. Export first if you may want them later." }),
          el("button", { type: "button", class: "btn danger", text: "Delete everything on this device", onclick: function () {
            ask("Delete everything?", ["All journal entries, settings and the portrait will be removed from this device.", "This cannot be undone."], [
              { label: "Cancel", value: false }, { label: "Delete everything", value: true, cls: "danger" }]).then(function (yes) {
              if (!yes) return;
              try { localStorage.removeItem(KEY); } catch (e) { }
              state = blank(); applySettings();
              removePortrait().catch(function () { }).then(function () { toast("Everything on this device was deleted."); location.hash = "#/today"; render(); });
            });
          } }))];
    },
    privacy: function () {
      return [section("What stays where", "", list([
        "Your journal, settings and portrait are stored only in this browser on this device.",
        "This storage is not encrypted. Anyone who can unlock this device and open this browser may be able to read it.",
        "It can be lost if you clear website data, if the browser removes it to free space, if you use private browsing, or if the device is lost or reset. Export a backup now and then.",
        "Nothing is ever sent anywhere. The app makes no network requests for your data, has no account, no tracking, no analytics, no advertising and no third-party scripts. A strict Content-Security-Policy blocks outgoing connections.",
        "The devotionals, scripture and framework are the same public text for every visitor. Nothing personal is part of the website itself.",
        "On iPhone, Safari and an app added to the Home Screen keep separate storage. Entries made in one will not appear in the other."
      ])), storageOk ? null : el("p", { class: "warn-box", text: "This browser is not allowing storage right now, so entries may not be kept." })];
    },
    install: function () {
      return [section("Add to Home Screen (iPhone)", "", list([
        "Open this page in Safari.",
        "Tap the Share button (the square with an arrow).",
        "Scroll and tap “Add to Home Screen”.",
        "Keep the name “Daily Compass” and tap Add.",
        "Open it from the Home Screen. After the first visit it works offline."
      ], true)),
        section("Good to know", "", list([
          "The Home Screen app has its own storage, separate from Safari. Start your journal in the one you plan to keep using, or move it with Export and Import.",
          "When an update is available you will see a small notice. Tap Refresh to use it.",
          "These steps describe iOS 16 and later; wording can differ slightly between versions."
        ]))];
    },
    about: function () {
      return [section("My Daily Compass", "", [
        el("p", { text: "A personal, offline rule of life built on " + C.philosophy + " and the Seven Pillars of Life. Not a productivity product: there are no scores, streaks, badges or required tasks." }),
        el("p", { class: "note", text: "Version " + VERSION + " · " + D.length + " daily devotionals · " + Object.keys(S).length + " verified passages" })]),
        section("About the scripture text", "", [
          el("p", { text: "All scripture is the King James Version (the 1769 Oxford standard text), which is in the public domain. Every passage was checked word for word against three independently maintained digital editions before it was included. Words that some printings set in italics appear here in plain type." }),
          el("p", { text: "Devotional context and application are written as personal reflection on the text, not as additional scripture." })]),
        el("section", { class: "card closing", "aria-label": "Closing" }, lines(C.closing))];
    }
  };
  function exportData() {
    var payload = { app: "my-daily-compass", format: 1, exported: new Date().toISOString(), settings: state.settings, journal: state.journal };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var name = "daily-compass-backup-" + iso(new Date()) + ".json";
    try {
      var file = new File([blob], name, { type: "application/json" });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
        navigator.share({ files: [file], title: "My Daily Compass backup" }).catch(function () { });
        return;
      }
    } catch (e) { }
    var url = URL.createObjectURL(blob), a = el("a", { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    toast("Backup file created.");
  }
  function importFile(file, status) {
    if (file.size > 10 * 1024 * 1024) { status.textContent = "That file is too large to be a Daily Compass backup."; return; }
    var r = new FileReader();
    r.onerror = function () { status.textContent = "The file could not be read."; };
    r.onload = function () {
      var data;
      try { data = JSON.parse(String(r.result)); } catch (e) { status.textContent = "That file is not valid JSON, so nothing was changed."; return; }
      var v = validateImport(data);
      if (v.error) { status.textContent = v.error + " Nothing was changed."; return; }
      var ids = {}; state.journal.forEach(function (e) { ids[e.id] = e; });
      var fresh = v.journal.filter(function (e) { return !ids[e.id]; }).length;
      ask("Import this backup?", [
        "It contains " + v.journal.length + " entr" + (v.journal.length === 1 ? "y" : "ies") + (v.skipped ? " (" + v.skipped + " damaged entr" + (v.skipped === 1 ? "y" : "ies") + " will be skipped)" : "") + ".",
        fresh + (fresh === 1 ? " is" : " are") + " new to this device. Merge keeps everything here and adds the backup (the newer copy wins when the same entry exists in both). Replace removes what is here first."
      ], [{ label: "Cancel", value: null }, { label: "Merge", value: "merge", cls: "primary" }, { label: "Replace", value: "replace", cls: "danger" }]).then(function (how) {
        if (!how) { status.textContent = "Import cancelled. Nothing was changed."; return; }
        var before = JSON.stringify(state);
        if (how === "replace") { state.journal = v.journal; }
        else v.journal.forEach(function (e) { var cur = ids[e.id]; if (!cur) state.journal.push(e); else if (e.updated > cur.updated) state.journal[state.journal.indexOf(cur)] = e; });
        if (v.settings) state.settings = v.settings;
        if (save()) { applySettings(); status.textContent = "Imported. " + state.journal.length + " entries on this device now."; toast("Backup imported."); }
        else { state = JSON.parse(before); status.textContent = "This device could not save the import, so nothing was changed."; }
      });
    };
    r.readAsText(file);
  }
  function validateImport(d) {
    if (!d || typeof d !== "object" || Array.isArray(d)) return { error: "That file is not a Daily Compass backup." };
    if (d.app !== "my-daily-compass") return { error: "That file is not a Daily Compass backup." };
    if (d.format !== 1) return { error: "That backup was made by a newer or unknown version." };
    if (!Array.isArray(d.journal)) return { error: "The backup has no journal list." };
    if (d.journal.length > 20000) return { error: "The backup has too many entries." };
    var ok = [], skipped = 0, seen = {};
    d.journal.forEach(function (e) {
      if (validEntry(e) && !seen[e.id]) {
        seen[e.id] = 1;
        ok.push({ id: e.id, type: e.type, date: e.date, created: e.created, updated: e.updated, title: typeof e.title === "string" ? e.title : undefined,
          items: e.items.map(function (it) { var o = { q: it.q, a: it.a }; if (typeof it.c === "string") o.c = it.c; return o; }) });
      } else skipped++;
    });
    return { journal: ok, skipped: skipped, settings: d.settings ? cleanSettings(d.settings) : null };
  }

  function notFound(msg) {
    return [pageHead(null, "Not found", msg || "That page does not exist."), el("p", null, el("a", { class: "btn primary", href: "#/today", text: "Go to Today" }))];
  }

  /* ---------------- router ---------------- */
  var NAV = [["today", "Today"], ["compass", "My Compass"], ["journey", "Journey"], ["reflect", "Reflect"], ["more", "More"]];
  var SECTION_OF = { practice: "today", today: "today", day: "journey", compass: "compass", pillars: "compass", pillar: "compass", journey: "journey", library: "journey", reflect: "reflect", more: "more" };
  var nav = document.getElementById("tabbar");
  NAV.forEach(function (n) {
    nav.appendChild(el("a", { href: "#/" + n[0], "data-tab": n[0] }, icon(n[0] === "compass" ? "compass" : n[0]), el("span", { text: n[1] })));
  });
  var lastHash = null, prevRoute = null, curRoute = null;
  function render() {
    /* "#/practice/evening#prayer": route, then an optional in-page anchor */
    var raw = (location.hash || "#/today").replace(/^#\/?/, ""), anchor = null, k = raw.indexOf("#");
    if (k >= 0) { anchor = raw.slice(k + 1); raw = raw.slice(0, k); }
    var h = raw.split("/");
    var r = h[0] || "today", out;
    if (location.hash !== lastHash) { prevRoute = curRoute; curRoute = r; }
    if (r !== "today") document.body.dataset.mode = "";
    document.body.dataset.route = r;
    switch (r) {
      case "today": out = viewToday(); break;
      case "practice": out = viewPractice(h[1]); break;
      case "day": out = viewDay(h[1]); break;
      case "compass": out = viewCompass(h[1]); break;
      case "pillars": out = viewPillars(); break;
      case "pillar": out = viewPillar(h[1]); break;
      case "journey": out = viewJourney(h[1]); break;
      case "library": out = viewLibrary(); break;
      case "reflect": out = viewReflect(h[1], h[2]); break;
      case "more": out = viewMore(h[1]); break;
      default: out = notFound();
    }
    app.textContent = "";
    add(app, out);
    var sec = SECTION_OF[r] || "";
    nav.querySelectorAll("a").forEach(function (a) { if (a.dataset.tab === sec) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    var h1 = app.querySelector("h1");
    document.title = (h1 && r !== "today" ? h1.textContent + " · " : "") + "My Daily Compass";
    if (location.hash !== lastHash) {
      var target = anchor && document.getElementById(anchor);
      var col = r === "today" && returnPillar && (prevRoute === "pillar" || prevRoute === "pillars") ? app.querySelector('.columns a[data-pillar="' + returnPillar + '"]') : null;
      if (target) {
        target.scrollIntoView();
        var th = target.querySelector("h2"); if (th) { th.setAttribute("tabindex", "-1"); th.focus({ preventScroll: true }); }
      } else if (col) {
        col.scrollIntoView({ block: "center" }); col.focus({ preventScroll: true }); /* back on Today: keyboard lands on the column I opened */
      } else {
        window.scrollTo(0, 0);
        if (lastHash !== null && h1) h1.focus({ preventScroll: true });
      }
      if (r === "today") returnPillar = null;
      lastHash = location.hash;
    }
  }
  /* remember which column was opened from Today so focus can return to it */
  app.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest(".columns a[data-pillar], .pillar-mini a");
    if (a && curRoute === "today") returnPillar = a.dataset.pillar || (a.getAttribute("href") || "").split("/").pop();
  });
  /* The manual Morning/Evening choice lasts until the day changes, so opening a pillar and coming back keeps it. */
  window.addEventListener("hashchange", function () { render(); });

  /* ---------------- midnight / resume refresh ---------------- */
  var shownDay = iso(now()), shownMode = currentMode(now()), midnightT;
  function checkDay() {
    var d = now(), day = iso(d), mode = currentMode(d);
    var onToday = !location.hash || /^#\/?(today)?$/.test(location.hash);
    if (day !== shownDay || (!viewMode && mode !== shownMode)) {
      var typing = document.activeElement && /TEXTAREA|INPUT/.test(document.activeElement.tagName);
      if (day !== shownDay) viewMode = null;
      shownDay = day; shownMode = currentMode(d);
      if (onToday && !typing) render();
    }
    scheduleMidnight();
  }
  function scheduleMidnight() {
    clearTimeout(midnightT);
    var d = now(), next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 5);
    var ms = Math.min(next - d, 30 * 60 * 1000); /* also re-check every 30 min (mode changes at 5 pm) */
    midnightT = setTimeout(checkDay, Math.max(1000, ms));
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) checkDay(); });
  window.addEventListener("pageshow", checkDay);
  window.addEventListener("focus", checkDay);

  /* ---------------- service worker ---------------- */
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js", { scope: "./" }).then(function (reg) {
      function offer(w) {
        var bar = document.getElementById("update");
        bar.hidden = false;
        bar.querySelector("button").onclick = function () { userAskedRefresh = true; w.postMessage("skipWaiting"); };
      }
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener("updatefound", function () {
        var w = reg.installing;
        w && w.addEventListener("statechange", function () { if (w.state === "installed" && navigator.serviceWorker.controller) offer(w); });
      });
    }).catch(function () { });
    /* Reload only when the person chose Refresh; a first install taking control must not reload the page. */
    var userAskedRefresh = false, reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () { if (!userAskedRefresh || reloaded) return; reloaded = true; location.reload(); });
  }

  /* ---------------- start ---------------- */
  applySettings();
  if (!storageOk) toast("This browser is not allowing storage, so entries may not be kept.");
  loadPortrait().then(render, render);
  scheduleMidnight();
})();
