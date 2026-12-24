// Slang, message by message: false alarms on friendly lines, misses on hostile ones. "dev" or "test". Author: Youssouf SAOULI
import { readFileSync } from "node:fs";
import { loadModel } from "../web/js/model.js";
import { createRoom } from "../web/js/engine.js";
import { slang } from "./lib.mjs";
const tone = loadModel(JSON.parse(readFileSync(new URL("../web/data/model.json", import.meta.url))));
export function slangScore(file) {
  const rows = readFileSync(new URL(file, import.meta.url), "utf8").split("\n").map(l => l.match(/^(fr|en) (ok|bad) (.+)$/)).filter(Boolean).map(([, lang, label, text]) => ({ lang, label, text, flagged: createRoom({ members: [{ id: "a", name: "Aaa" }, { id: "b", name: "Bbb" }], tone, slang }).push({ from: "a", to: "b", text }).event.hostile }));
  const part = l => { const r = rows.filter(x => !l || x.lang === l), ok = r.filter(x => x.label === "ok"), bad = r.filter(x => x.label === "bad"); return { friendly: ok.length, falseAlarms: ok.filter(x => x.flagged).length, hostile: bad.length, missed: bad.filter(x => !x.flagged).length }; };
  return { all: part(), fr: part("fr"), en: part("en"), wrong: rows.filter(x => x.flagged !== (x.label === "bad")).map(x => `${x.label === "ok" ? "false alarm" : "missed"}: ${x.text}`) };
}
if (process.argv[1]?.endsWith("slang.mjs")) console.log(JSON.stringify(slangScore(`slang-${process.argv[2] === "test" ? "test" : "dev"}.txt`), null, 1));
