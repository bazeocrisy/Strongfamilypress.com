/* Content integrity tests. Run: node daily-compass/tests/data.test.js
   No dependencies. Loads the generated data files exactly as the browser would. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const ctx = { window: {} }; ctx.window.DC = undefined; vm.createContext(ctx);
["js/content.js", "data/scripture.js", "data/pillars.js", "data/framework.js", "data/devotionals.js"].forEach(f => {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8").replace(/window\.DC = window\.DC \|\| \{\};/, "var DC = window.DC = window.DC || {};"), ctx);
});
const DC = ctx.window.DC;
let pass = 0, fail = 0; const results = [];
function t(id, name, fn) {
  try { fn(); pass++; results.push({ id, name, ok: true }); console.log("PASS", id, name); }
  catch (e) { fail++; results.push({ id, name, ok: false, error: String(e.message || e) }); console.log("FAIL", id, name, "\n   ", e.message); }
}
function assert(c, m) { if (!c) throw new Error(m); }

const D = DC.devotionals, S = DC.scripture, P = DC.pillars, F = DC.framework, C = DC.content;
const days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const expected = []; days.forEach((n, m) => { for (let d = 1; d <= n; d++) expected.push(String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0")); });

t("DATA-01", "exactly 366 devotional records including 02-29", () => {
  assert(D.length === 366, "count " + D.length);
  assert(JSON.stringify(D.map(d => d.date)) === JSON.stringify(expected), "dates not exactly Jan 1..Dec 31 with Feb 29");
});
t("DATA-02", "every record has all fields, non-trivial lengths", () => {
  const min = { title: 4, context: 100, explanation: 140, application: 100, example: 100, prayer: 80, reflection: 15, action: 20 };
  D.forEach(d => Object.keys(min).forEach(k => assert(typeof d[k] === "string" && d[k].length >= min[k], d.date + " " + k)));
  D.forEach(d => assert(/\?$/.test(d.reflection.trim()), d.date + " reflection is not a question"));
});
t("DATA-03", "titles unique", () => { const s = new Set(D.map(d => d.title.toLowerCase())); assert(s.size === 366, "dupes: " + (366 - s.size)); });
t("DATA-04", "passages unique across all 366 days", () => { const s = new Set(D.map(d => d.ref)); assert(s.size === 366, "dupes: " + (366 - s.size)); });
t("DATA-05", "no overlapping verse ranges between days", () => {
  const seen = {};
  D.forEach(d => {
    const m = d.ref.match(/^(.*) (\d+):(\d+)(?:–(\d+))?$/); assert(m, "ref format " + d.ref);
    for (let v = +m[3]; v <= +(m[4] || m[3]); v++) { const k = m[1] + " " + m[2] + ":" + v; assert(!seen[k], k + " in " + seen[k] + " and " + d.date); seen[k] = d.date; }
  });
});
t("DATA-06", "every referenced passage has verified KJV text", () => {
  const refs = [].concat(D.map(d => d.ref), P.map(p => p.ref), F.principles.map(x => x.ref), F.values.map(x => x.ref), F.emotional.map(x => x.ref), F.transitions.map(x => x.ref), F.library.map(x => x.ref), [C.declarationRef]);
  refs.forEach(r => assert(S[r] && S[r].text && S[r].text.length > 10, "missing scripture " + r));
});
t("DATA-07", "pillars: 7 exact titles and mottos, full structure", () => {
  const want = [["faith", "My Relationship With God", "Wisdom before action", "Proverbs 3:5–6"], ["marriage", "My Marriage", "Love intentionally", "Ephesians 5:25"],
    ["fatherhood", "My Fatherhood", "Connection before correction", "Ephesians 6:4"], ["health", "My Health and Peace", "Consistency over intensity", "1 Corinthians 6:19–20"],
    ["finances", "My Financial Freedom", "Build freedom, not just wealth", "Proverbs 21:20"], ["purpose", "My Purpose and Growth", "Finish what matters", "Ecclesiastes 3:1"],
    ["legacy", "My Memories and Legacy", "Be present while I can", "Psalm 78:4"]];
  assert(P.length === 7, "7 pillars");
  P.forEach((p, i) => {
    assert(p.id === want[i][0] && p.title === want[i][1] && p.motto === want[i][2] && p.ref === want[i][3], "pillar " + i + " " + p.title + " / " + p.motto + " / " + p.ref);
    assert(p.steps.length >= 6 && p.steps.length <= 8, p.id + " steps");
    ["purpose", "vision", "context", "meaning", "prayer"].forEach(k => assert(p[k].length > 60, p.id + " " + k));
    assert(p.examples.length >= 2 && p.daily.length >= 3 && p.weekly.length >= 2 && p.growth.length >= 4 && p.warnings.length >= 4 && p.reflection.length >= 3, p.id + " lists");
    assert(p.extra && p.extra.title && p.extra.detail.length > 100, p.id + " extra");
  });
  const extras = P.map(p => p.extra.title.toLowerCase()).join("|");
  ["pray", "fun without instruction", "rest", "nutrition", "budget", "celebrat", "values"].forEach(w => assert(extras.indexOf(w) >= 0, "required extra topic: " + w));
});
t("DATA-08", "framework counts: 5 principles, 12 values, 12 maturity, 12 transitions, 4 decision examples, 9 library", () => {
  assert(F.principles.length === 5 && F.values.length === 12 && F.emotional.length === 12 && F.transitions.length === 12 && F.decisionExamples.length === 4 && F.library.length === 9, "counts");
  assert(F.values.map(v => v.name).join() === "Faith,Integrity,Wisdom,Patience,Humility,Discipline,Love,Gratitude,Accountability,Compassion,Peace,Consistency", "value names");
  assert(F.decisionExamples.map(x => x.area).join() === "Work,Family,Business,Conflict", "decision areas");
  F.decisionExamples.forEach(x => assert(x.walkthrough.length === 8, "walkthrough length"));
  assert(F.library.map(x => x.ref).join("|") === "Matthew 6:33|Psalm 90:12|Mark 8:36|Ephesians 5:15–16|Ephesians 2:10|Proverbs 3:5–6|Psalm 46:10|James 1:19|Micah 6:8", "library refs");
});
t("DATA-09", "monthly themes and every month touches all seven pillars", () => {
  for (let m = 1; m <= 12; m++) {
    const ps = new Set(D.filter(d => +d.date.slice(0, 2) === m).map(d => d.pillar));
    assert(ps.size === 7, "month " + m + " covers " + ps.size + " pillars");
  }
  assert(C.monthThemes.length === 12, "themes");
});
t("DATA-10", "owner text preserved verbatim", () => {
  assert(C.identity.length === 16 && C.identity[0][0] === "My Creator" && C.identity[15][1] === "A faithful, balanced and meaningful life", "identity");
  assert(C.morningPrayer.length === 9 && C.eveningPrayer.length === 8, "prayers");
  assert(C.affirmations.length === 12 && C.boundaries.length === 7 && C.vision75.length === 9 && C.letter.length === 10, "lists");
  assert(C.motto === "I will continue to build, but I will not forget to live.", "motto");
  assert(C.identityAffirmation === "My personal identity is powerful." && C.declaration[0] === "I am a man of God, a husband, a father, a servant, a steward, a builder and a lifelong learner.", "affirmation added; declaration unchanged");
  assert(C.eveningQuestions.length === 9 && C.weeklyQuestions.length === 8 && C.monthlyQuestions.length === 5 && C.decisionFilter.length === 8, "questions");
});
t("DATA-11", "no gamification, HTML or private-detail markers in content", () => {
  const all = JSON.stringify([D, P, F, C]);
  assert(!/<[a-z\/]/i.test(all), "HTML found");
  const bad = all.match(/\b(streaks?|leaderboard|badges?|points earned|your score|scored? \d)\b/i); assert(!bad, "gamification word: " + (bad && bad[0]));
  assert(!/Bazemore|Christopher|@gmail|\b\d{3}[-.]\d{3}[-.]\d{4}\b/.test(all), "personal detail found");
});
t("DATA-12", "KJV only: no modern-translation markers in verse text", () => {
  Object.keys(S).forEach(r => assert(!/\b(you'll|don't|Yahweh)\b/.test(S[r].text), "non-KJV wording in " + r));
});
t("DATA-13", "scripture registry matches shipped text and records sources", () => {
  const reg = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/scripture-registry.json"), "utf8"));
  assert(reg.sources.length === 3 && reg.sources.every(s => /^[0-9a-f]{64}$/.test(s.sha256)), "sources");
  assert(reg.count === Object.keys(S).length, "registry count " + reg.count + " vs " + Object.keys(S).length);
  reg.passages.forEach(p => assert(S[p.ref] && S[p.ref].text === p.text, "registry mismatch " + p.ref));
});

console.log(`\n${pass} passed, ${fail} failed`);
if (process.env.RESULTS) fs.writeFileSync(process.env.RESULTS, JSON.stringify(results, null, 1));
process.exit(fail ? 1 : 0);
