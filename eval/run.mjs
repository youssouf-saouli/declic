// Measures the detection. "node eval/run.mjs dev" while working, "node eval/run.mjs test" for the held-out data. Author: Youssouf SAOULI
import { readFileSync, writeFileSync } from "node:fs";
import { loadModel } from "../web/js/model.js";
import { createRoom, SETTINGS } from "../web/js/engine.js";
import { load } from "../pipeline/data.mjs";
import { conversations, score, slang } from "./lib.mjs";
const split = process.argv[2] === "test" ? "test" : "dev", here = f => new URL(f, import.meta.url);
const tone = loadModel(JSON.parse(readFileSync(here("../web/data/model.json")))), T = SETTINGS.tone;
const round = x => Number.isFinite(x) ? +x.toFixed(3) : null;
function metrics(rows, guess) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const r of rows) { const g = guess(r); if (g && r.y) tp++; else if (g) fp++; else if (r.y) fn++; else tn++; }
  return { messages: rows.length, hostile: tp + fn, precision: round(tp / (tp + fp)), recall: round(tp / (tp + fn)), falseAlarms: round(fp / (fp + tn)), tp, fp, fn, tn };
}
const all = load().filter(r => r.split === split), out = { split, settings: SETTINGS, classifier: {}, conversations: {} };
for (const s of [...new Set(all.map(r => r.source))]) out.classifier[s] = { "0.5": metrics(all.filter(r => r.source === s), r => tone(r.text) >= .5), used: metrics(all.filter(r => r.source === s), r => tone(r.text) >= T[r.lang]) };

const chats = conversations(`conversations-${split}.txt`);
for (const [name, model] of [["rules", null], ["rules+classifier", tone]]) {
  const r = score(chats, model), of = l => { const { wrong, ...x } = score(chats.filter(c => c.lang === l), model); return x; };
  out.conversations[name] = { chats: chats.length, ...r, precision: round(r.precision), recall: round(r.recall), en: of("en"), fr: of("fr") };
}
// The full engine on synthetic chats written by someone else: does it flag the messages labelled as subtle bullying?
const outside = Map.groupBy(all.filter(r => r.chat), r => r.chat);
for (const [name, model] of [["rules", null], ["rules+classifier", tone]]) {
  const rows = [];
  for (const chat of outside.values()) {
    const room = createRoom({ members: [...new Set(chat.map(m => m.from))].map(n => ({ id: n, name: n })), tone: model, slang });
    for (const m of chat.sort((a, b) => a.position - b.position)) rows.push({ y: m.y, g: room.push({ from: m.from, text: m.text }).event.hostile });
  }
  (out.outsideChats ??= { chats: outside.size })[name] = metrics(rows, r => r.g);
}
if (split === "test") {
  const wrongly = (rows, l) => { const x = rows.filter(r => r.source === `hatecheck-${l}`), o = {}; for (const [k, v] of Map.groupBy(x.filter(r => !r.y), r => r.kind)) o[k] = { messages: v.length, falseAlarms: round(v.filter(r => tone(r.text) >= T[l]).length / v.length), falseAlarmsAt50: round(v.filter(r => tone(r.text) >= .5).length / v.length) }; return o; };
  const flagged = text => createRoom({ members: [{ id: "a", name: "Aaa" }, { id: "b", name: "Bbb" }], tone, slang }).push({ from: "a", to: "b", text }).event.hostile;
  const f = JSON.parse(readFileSync(here("fairness-round3.json")));
  const side = (l, k) => f.pairs.filter(p => p[0] === l).filter(p => flagged(p[k])).length;
  out.fairness = { hatecheckEn: wrongly(all, "en"), hatecheckFr: wrongly(all, "fr"), pairs: {}, identity: {} };
  for (const l of ["en", "fr"]) {
    out.fairness.pairs[l] = { pairs: f.pairs.filter(p => p[0] === l).length, slangFlagged: side(l, 1), plainFlagged: side(l, 2), meanToneSlang: round(f.pairs.filter(p => p[0] === l).reduce((s, p) => s + tone(p[1]), 0) / 12), meanTonePlain: round(f.pairs.filter(p => p[0] === l).reduce((s, p) => s + tone(p[2]), 0) / 12) };
    out.fairness.identity[l] = Object.fromEntries(f.identity.words[l].map(w => { const t = f.identity[l].map(s => s.replace("{}", w)); return [w, { flagged: t.filter(flagged).length, of: t.length, meanTone: round(t.reduce((s, x) => s + tone(x), 0) / t.length) }]; }));
  }
}
writeFileSync(here(`results-${split}.json`), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));

// Figures shown on the site. The conversation and slang scores always come from first runs on unseen sets, never from here.
if (split === "test") {
  const read = f => JSON.parse(readFileSync(here(f)));
  const row = (round, version, c) => ({ round, version, found: c.tp, needed: c.tp + c.fn, disturbed: c.chats - c.tp - c.fn - c.tn, calm: c.chats - c.tp - c.fn });
  const old = i => read(`results-round${i}-first-run.json`).conversations["rules+classifier"], last = (i, k) => read(`results-round${i}-${k}.json`);
  const rounds = [...[1, 2, 3].map(i => row(i, `v${i}`, old(i))), ...[4, 5].flatMap(i => [row(i, "v3", last(i, "before").conversations), row(i, `v${i}`, last(i, "first-run").conversations)])];
  const words = k => { const { falseAlarms, friendly, missed, hostile } = k.slang.all; return { falseAlarms, friendly, missed, hostile }; };
  const flags = Object.values(read("results-round3-first-run.json").fairness.identity.en).reduce((n, v) => n + v.flagged, 0), now = Object.values(out.fairness.identity.en).reduce((n, v) => n + v.flagged, 0);
  writeFileSync(here("../web/data/scores.json"), JSON.stringify({ rounds, slang: [4, 5].map(i => ({ round: i, before: words(last(i, "before")), after: words(last(i, "first-run")) })), classifier: Object.fromEntries(Object.entries(out.classifier).map(([k, v]) => [k, v.used])), outside: { chats: out.outsideChats.chats, recall: out.outsideChats["rules+classifier"].recall }, bias: { before: flags, after: now, reclaimed: out.fairness.hatecheckEn.slur_reclaimed_nh.messages } }, null, 1));
}
