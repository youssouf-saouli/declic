// The demo page. Everything runs here: no message leaves the browser, none is stored. Author: Youssouf SAOULI
import { startLang, onLang, lang, t } from "./i18n.js";
import { createRoom } from "./engine.js";
import { compileSlang } from "./slang.js";
import { loadModel } from "./model.js";
import { drawMap } from "./map.js";

const $ = s => document.querySelector(s), json = async f => (await fetch(`data/${f}.json`)).json();
const add = (parent, tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; parent.append(e); return e; };
const [{ members, scenarios }, model, words, scores] = await Promise.all([json("scenarios"), json("model"), json("slang"), json("scores")]);
const tone = loadModel(model), slang = compileSlang(words), name = id => members.find(m => m.id === id)?.name || "", calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let scene = scenarios[0], room, said, step, timer = null, note, quizAt = 0;

function start(next, upTo = 0) {
  stop(); scene = next; step = 0; said = []; note = null;
  room = createRoom({ members, tone, slang });
  $("#care").hidden = true;
  while (step < upTo) advance(true);
  render();
}
const line = m => ({ from: m[0], to: m[1], text: lang() === "fr" ? m[3] : m[2] });
function say(message) {
  const { event, actions } = room.push(message);
  said.push({ ...message, event, nudge: actions.some(a => a.type === "nudge") });
  const care = actions.find(a => a.type === "care"), fresh = actions.find(a => a.type === "note");
  if (care) showCare(care.kind);
  if (fresh) note = { ...fresh, at: event.n, answer: null };
  return { event, care, fresh };
}
function advance(quiet) {
  if (step >= scene.messages.length) return stop();
  const message = line(scene.messages[step++]), { fresh } = say(message);
  if (!quiet) { render(); $("#live").textContent = `${name(message.from)}: ${message.text}. ${fresh ? t("live.note", { name: name(fresh.to) }) : ""}`; }
  if (step >= scene.messages.length) stop();
}
function stop() { clearInterval(timer); timer = null; if ($("#play").textContent) controls(); }

function render() { chat(); map(); side(); controls(); }
function controls() {
  const done = step >= scene.messages.length;
  $("#next").disabled = done; $("#play").disabled = done;
  $("#play").textContent = timer ? t("demo.pause") : t("demo.play");
  $("#progress").textContent = t("demo.progress", { n: step, total: scene.messages.length });
  document.querySelectorAll("#scenes button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === scene.id)));
  $("#scene-name").textContent = t(`scene.${scene.id}.about`);
}
function chat() {
  const log = $("#log"); log.replaceChildren();
  said.forEach((m, i) => {
    const li = add(log, "li", null, m.from === said[i - 1]?.from && !said[i - 1].nudge ? "again" : ""); li.id = `m${m.event.n}`;
    add(li, "span", name(m.from)[0], "avatar").setAttribute("aria-hidden", "true");
    const b = add(li, "div", null, "bubble"), head = add(b, "p", null, "by");
    add(head, "b", name(m.from)); if (m.to) add(head, "span", t("log.to", { name: name(m.to) }));
    add(head, "span", m.event.n, "n");
    add(b, "p", m.text, "words");
    if (m.nudge) { const n = add(log, "li", null, "bot"); const c = add(n, "div", null, "bubble"); add(c, "p", t("bot.name"), "by"); add(c, "p", t("bot.nudge"), "words"); }
  });
  if (!said.length) add(log, "li", t("log.empty"), "blank");
  log.scrollTop = log.scrollHeight;
}
function map() {
  const jabs = said.filter(m => m.event.hostile).length;
  drawMap($("#map"), members, said.map(m => m.event), t("map.alt", { n: said.length, jabs }), pick);
}
function pick(n) {
  const li = $(`#m${n}`); if (!li) return;
  const log = $("#log"); log.scrollTo({ top: li.offsetTop - log.offsetTop - 80, behavior: calm ? "auto" : "smooth" });
  document.querySelectorAll(".picked").forEach(e => e.classList.remove("picked")); li.classList.add("picked");
}
function reason(e) {
  if (e.danger) return null;                       // danger opens the help card, never a reading
  const vars = { from: name(e.from), to: name(e.target) };
  if (e.hostile) return t("seen.jab", { ...vars, what: e.cues.map(c => t(`cue.${c}`)).join(", ") });
  if (e.banter) return t("seen.banter", vars);
  if (e.friendly) return t("seen.friendly", vars);
  if (e.echo) return t("seen.echo", vars);
  if (e.help) return t("seen.help", vars);
  if (e.excused) return t(`seen.${e.excused}`, vars);
  if (e.defend) return t("seen.defend", vars);
  if (e.distress) return t("seen.distress", vars);
  if (e.cues.includes("hint")) return t("seen.hint", vars);
  return null;
}
function side() {
  const list = $("#seen"); list.replaceChildren();
  for (const { event } of said) { const why = reason(event); if (!why) continue; const li = add(list, "li"), b = add(li, "button", t("seen.message", { n: event.n })); b.type = "button"; b.addEventListener("click", () => pick(event.n)); add(li, "span", why); }
  for (const m of members) { const s = room.about(m.id); if (s.jabs.length && s.plays && !s.patterns.length) add(list, "li", t("seen.plays", { name: m.name }), "sum"); }
  $("#seen-empty").hidden = list.children.length > 0;
  const box = $("#note"); box.replaceChildren();
  if (!note) { box.className = "private empty"; add(box, "h3", t("note.none")); add(box, "p", t(said.length ? "note.quiet" : "note.wait"), "note"); return; }
  box.className = "private"; const who = name(note.to);
  add(box, "p", t("note.only", { name: who }), "only");
  add(box, "h3", t("note.hello", { name: who }));
  add(box, "p", t(`note.${note.pattern}`));
  if (note.answer) {
    add(box, "p", t(`reply.${note.answer}`), "reply");
    if (note.answer === "words") { const ul = add(box, "ul"); t("reply.words.list").forEach(w => add(ul, "li", w)); }
    if (note.answer === "talk") { const a = add(box, "a", t("care.call", { n: "3018" }), "call"); a.href = "tel:3018"; add(box, "p", t("help.3018"), "note"); }
    const back = add(box, "button", t("note.back"), "plain"); back.type = "button"; back.addEventListener("click", () => { note.answer = null; side(); $("#note button")?.focus(); });
    return;
  }
  const choices = add(box, "div", null, "choices");
  for (const a of ["words", "talk", "joke", "nothing"]) { const b = add(choices, "button", t(`choice.${a}`)); b.type = "button"; b.addEventListener("click", () => { note.answer = a; if (a === "joke" || a === "nothing") room.settle(note.to); side(); $("#note button")?.focus(); }); }
  add(box, "p", t("note.why", { list: about(note) }), "note");
}
const about = n => t(n.pattern === "help" ? "why.help" : "why.count", { jabs: n.jabs.length, people: n.people });
function showCare(kind) {
  stop(); const box = $("#care"); box.replaceChildren(); box.hidden = false;
  add(box, "h3", t("care.title")); add(box, "p", t(`care.${kind}`));
  const row = add(box, "div", null, "calls");
  for (const n of kind === "blackmail" ? ["3018", "17"] : kind === "danger" ? ["17", "112", "119"] : ["3114", "3018", "112"]) { const a = add(row, "a", null, "call"); a.href = `tel:${n}`; add(a, "b", n); add(a, "span", t(`care.n${n}`)); }
  add(box, "p", t("care.adult"), "note");
  const b = add(box, "button", t("care.close"), "plain"); b.type = "button"; b.addEventListener("click", () => { box.hidden = true; $("#text").focus(); });
  if (matchMedia("(max-width: 1100px)").matches) box.scrollIntoView({ block: "center" });
}

function quiz() {
  const box = $("#quiz"), items = t("quiz.items"); box.replaceChildren();
  if (quizAt >= items.length) { add(box, "h3", t("quiz.end")); const b = add(box, "button", t("quiz.again"), "go"); b.type = "button"; b.addEventListener("click", () => { quizAt = 0; quiz(); }); return; }
  const q = items[quizAt]; add(box, "p", t("quiz.count", { n: quizAt + 1, total: items.length }), "note"); add(box, "h3", q.ask);
  const row = add(box, "div", null, "choices"), out = add(box, "div"); out.setAttribute("aria-live", "polite");
  q.options.forEach((o, i) => { const b = add(row, "button", o); b.type = "button"; b.addEventListener("click", () => {
    [...row.children].forEach((x, k) => { x.disabled = true; if (k === q.best) x.classList.add("best"); }); out.replaceChildren();
    add(out, "p", `${t(i === q.best ? "quiz.yes" : "quiz.almost")} ${q.why}`, "reply"); const n = add(out, "button", t("quiz.next"), "go"); n.type = "button"; n.addEventListener("click", () => { quizAt++; quiz(); $("#quiz button")?.focus(); }); n.focus(); }); });
}

function build() {
  const s = $("#scenes"); s.replaceChildren();
  for (const x of scenarios) { const b = add(s, "button", t(`scene.${x.id}`)); b.type = "button"; b.dataset.id = x.id; b.addEventListener("click", () => start(x, 1)); }
  const from = $("#from").value || "tom", to = $("#to").value;
  $("#from").replaceChildren(...members.map(m => new Option(m.name, m.id))); $("#from").value = from;
  $("#to").replaceChildren(new Option(t("write.all"), ""), ...members.map(m => new Option(m.name, m.id))); $("#to").value = to;
  const list = $("#numbers"); list.replaceChildren();
  for (const n of ["3018", "3114", "119", "17", "114"]) { const li = add(list, "li"), a = add(li, "a", t(`help.${n}.label`)); a.href = n === "114" ? "sms:114" : `tel:${n}`; add(li, "p", t(`help.${n}`)); }
  const needs = $("#needs"); needs.replaceChildren();
  for (const n of t("school.needs")) { const d = add(needs, "div"); add(d, "dt", n.what); add(d, "dd", n.how); }
  const last = scores.rounds.at(-1); $("#finding").textContent = t("limits.finding", last);
  $("#limits").replaceChildren(); t("limits.list").forEach(x => add($("#limits"), "li", x));
  quiz();
}
$("#next").addEventListener("click", () => { stop(); advance(); });
$("#play").addEventListener("click", () => { if (timer) return stop(); timer = setInterval(advance, 1900); advance(); });
$("#restart").addEventListener("click", () => start(scene, 1));
$("#write").addEventListener("submit", e => {
  e.preventDefault(); const text = $("#text").value.trim(); if (!text) return $("#text").focus();
  stop(); const to = $("#to").value, from = $("#from").value, r = say({ from, to: to && to !== from ? to : null, text });
  $("#text").value = ""; render(); if (!r.care) $("#live").textContent = reason(r.event) || t("seen.nothing");
});
let first = true;
onLang(() => { build(); start(scene, first ? 5 : Math.max(1, step)); first = false; document.body.dataset.ready = "1"; });
startLang();
