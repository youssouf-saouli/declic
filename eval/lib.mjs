// Reads the invented conversations and runs the engine on them. Author: Youssouf SAOULI
import { readFileSync } from "node:fs";
import { createRoom } from "../web/js/engine.js";
import { compileSlang } from "../web/js/slang.js";
export const slang = compileSlang(JSON.parse(readFileSync(new URL("../web/data/slang.json", import.meta.url))));
export function conversations(file) {
  const chats = []; let chat;
  for (const line of readFileSync(new URL(file, import.meta.url), "utf8").split("\n")) {
    const head = line.match(/^# (\w\d+) (en|fr) (\S+) (\S+)$/), said = line.match(/^(\p{L}+)(?:>(\p{L}+))?: (.+)$/u);
    if (head) chats.push(chat = { id: head[1], lang: head[2], who: head[3] === "-" ? null : head[3], kind: head[4], messages: [] });
    else if (said) chat.messages.push({ from: said[1], to: said[2] || null, text: said[3] });
  }
  return chats;
}
// The people the bot would have written to, in order.
export function supported(chat, tone, settings) {
  const members = [...new Set(chat.messages.flatMap(m => [m.from, m.to, ...(chat.who ? [chat.who] : [])]).filter(Boolean))].map(n => ({ id: n, name: n }));
  const room = createRoom({ members, tone, settings, slang }), people = [], log = [];
  for (const m of chat.messages) { const r = room.push(m); log.push(r.event); for (const a of r.actions) if (a.type === "note" || a.type === "care") people.push(a.to); }
  return { people: [...new Set(people)], log, room };
}
// A chat is right when the expected person, and nobody else, is contacted. Contacting the wrong person counts as a false alarm and a miss.
export function score(chats, tone, settings) {
  const r = { tp: 0, fp: 0, fn: 0, tn: 0, wrong: [] };
  for (const c of chats) {
    const { people } = supported(c, tone, settings), found = c.who && people.includes(c.who), extra = people.some(p => p !== c.who);
    if (found) r.tp++; else if (c.who) r.fn++;
    if (extra) r.fp++; else if (!c.who) r.tn++;
    if (extra || c.who && !found) r.wrong.push(`${c.id} ${c.kind}: expected ${c.who || "nobody"}, contacted ${people.join(", ") || "nobody"}`);
  }
  return { ...r, precision: r.tp / (r.tp + r.fp), recall: r.tp / (r.tp + r.fn) };
}
