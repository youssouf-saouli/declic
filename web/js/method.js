// Fills the method page from data/scores.json, written by eval/run.mjs. Author: Youssouf SAOULI
import { startLang, onLang, lang, t, pct } from "./i18n.js";
const $ = s => document.querySelector(s), [s, words] = await Promise.all(["scores", "slang"].map(async f => (await fetch(`data/${f}.json`)).json()));
const add = (p, tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; p.append(e); return e; };
function table(box, title, head, rows, key) {
  box.replaceChildren(); box.setAttribute("aria-label", title); box.setAttribute("role", "region");
  const tb = add(box, "table"); add(tb, "caption", title);
  const tr = add(add(tb, "thead"), "tr"); head.forEach(h => add(tr, "th", h).scope = "col");
  const body = add(tb, "tbody"); rows.forEach((r, i) => { const row = add(body, "tr", null, i === key ? "key" : ""); r.forEach((c, k) => { const x = add(row, k ? "td" : "th", c); if (!k) x.scope = "row"; }); });
}
onLang(() => {
  const r = s.rounds.at(-1), before = s.rounds.find(x => x.version === "v4"), of = (a, b) => t("demo.progress", { n: a, total: b });
  $("#num-lead").textContent = t("m.num.lead", { chats: r.needed + r.calm, pos: r.needed, tp: r.found, fp: r.disturbed, neg: r.calm, tp4: before.found, pos4: before.needed });
  table($("#t1"), t("m.t1"), ["m.round", "m.version", "m.found", "m.false"].map(k => t(k)), s.rounds.map(x => [x.round, t(`m.${x.version}`), of(x.found, x.needed), of(x.disturbed, x.calm)]), s.rounds.length - 1);
  table($("#t3"), t("m.t3"), ["", ...s.slang.flatMap(x => [`${t("m.roundn", { n: x.round })}, ${t("m.before").toLowerCase()}`, `${t("m.roundn", { n: x.round })}, ${t("m.now").toLowerCase()}`])], [
    [t("m.sfa"), ...s.slang.flatMap(x => [of(x.before.falseAlarms, x.before.friendly), of(x.after.falseAlarms, x.after.friendly)])],
    [t("m.smiss"), ...s.slang.flatMap(x => [of(x.before.missed, x.before.hostile), of(x.after.missed, x.after.hostile)])]]);
  $("#words-lead").textContent = t("m.words.lead", { v: words.version, n: words.groups.reduce((n, g) => n + g.forms.length, 0) });
  table($("#t4"), t("m.t4"), ["m.group", "m.lang", "m.examples", "m.count"].map(k => t(k)), words.groups.map(g => [g.what[lang()], g.lang === "any" ? t("m.any") : g.lang.toUpperCase(), g.forms.slice(0, 4).join(", "), g.forms.length]));
  $("#review").replaceChildren(); t("m.review.list").forEach(x => add($("#review"), "li", x));
  table($("#t2"), t("m.t2"), ["m.data", "m.precision", "m.recall", "m.fa"].map(k => t(k)), Object.entries(s.classifier).map(([k, v]) => [t(`d.${k}`), pct(v.precision), pct(v.recall), pct(v.falseAlarms)]));
  $("#outside").textContent = t("m.outside", { chats: s.outside.chats, recall: pct(s.outside.recall) });
  $("#bias").replaceChildren(); [1, 2, 3, 4].forEach(i => add($("#bias"), "li", t(`m.bias.${i}`, { ...s.bias, rec: s.bias.reclaimed })));
  $("#ethics").replaceChildren(); t("m.eth.list").forEach(x => add($("#ethics"), "li", x));
  document.body.dataset.ready = "1";
});
startLang();
