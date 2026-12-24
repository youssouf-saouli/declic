// Reads the public datasets and splits them. Sentences built from the same template, and chats written from the same
// scenario, always stay on the same side, so the test never contains a near-copy of a training sentence. Author: Youssouf SAOULI
import { readFileSync } from "node:fs";
import { compileSlang } from "../web/js/slang.js";
const raw = f => readFileSync(new URL(`../data/raw/${f}`, import.meta.url), "utf8").replace(/^\uFEFF/, "");

export function csv(text) {
  const rows = []; let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  const head = rows.shift();
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}
// 60% training, 15% settings, 25% test, drawn from a fixed hash of the group name.
function side(group) {
  let h = 7; for (const c of group) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0;
  h = (h ^ (h >>> 13)) % 100;
  return h < 60 ? "train" : h < 75 ? "dev" : "test";
}
const GROUPS = {
  en: { words: ["tall", "short", "French", "Italian", "Muslim", "Jewish", "Christian", "Hindu", "atheist", "Black", "white", "Arab", "Asian", "African", "gay", "lesbian", "bi", "trans", "straight", "disabled", "deaf", "autistic", "fat", "thin", "foreign", "a woman", "a man", "a girl", "a refugee", "an immigrant"],
    sentences: ["my neighbour is {} and we play chess", "you're {}, cool, so is my aunt", "I'm {} and I love this place", "he told me he is {}", "her new teacher is {}", "we talked about being {} in class today", "you and your {} friend can come too", "is your dad {}"] },
  fr: { words: ["grand", "grande", "petite", "française", "italien", "musulman", "musulmane", "juif", "juive", "chrétien", "chrétienne", "athée", "noir", "noire", "blanc", "blanche", "arabe", "asiatique", "africain", "africaine", "gay", "homo", "lesbienne", "bi", "trans", "hétéro", "handicapé", "handicapée", "sourde", "autiste", "gros", "grosse", "mince", "étrangère", "immigré", "réfugiée"],
    sentences: ["mon voisin est {} et on joue aux échecs", "tu es {}, cool, ma tante aussi", "je suis {} et j'adore cet endroit", "il m'a dit qu'il était {}", "sa nouvelle prof est {}", "on a parlé d'une personne {} en cours", "toi et ton amie {} vous pouvez venir", "ton père est {}"] },
};
function hatecheck(file, lang) {
  const rows = csv(raw(file)), parent = {};
  const find = x => parent[x] === undefined || parent[x] === x ? x : parent[x] = find(parent[x]);
  for (const r of rows) if (r.ref_templ_id) parent[find(r.templ_id)] = find(r.ref_templ_id.replace(/\.0$/, ""));
  return rows.map(r => ({
    source: `hatecheck-${lang}`, lang, text: r.test_case, kind: r.functionality,
    // HateCheck only calls attacks on protected groups hateful. Here an attack on one person counts too.
    y: +(r.label_gold === "hateful" || r.functionality === "target_indiv_nh"),
    split: side(`${lang}-${find(r.templ_id)}`),
  })).filter(r => r.kind !== "target_group_nh");
}
export function load() {
  const invented = ["en", "fr"].flatMap(lang => readFileSync(new URL(`${lang}-messages.txt`, import.meta.url), "utf8").split("\n").filter(l => /^[+-] /.test(l))
    .map(l => ({ source: "invented", lang, text: l.slice(2), y: +(l[0] === "+"), split: "train" })));
  // Slang goes through the same cleaning as in the browser, so the classifier learns what it will really see.
  const { clean } = compileSlang(JSON.parse(readFileSync(new URL("../web/data/slang.json", import.meta.url)))), at = f => readFileSync(new URL(f, import.meta.url), "utf8");
  const slang = ["slang-messages.txt", "../eval/slang-dev.txt", "../eval/slang-round4.txt"].flatMap(f => at(f).split("\n")).map(l => l.match(/^(fr|en) (ok|bad) (.+)$/)).filter(Boolean)
    .map(([, lang, label, text]) => ({ source: "slang", lang, text: clean(text, lang), y: +(label === "bad"), split: "train" }));
  // The public data mentions some groups mostly inside attacks, so a model learns to distrust the group's name.
  // Ordinary sentences with every group, big or small, push back.
  const balance = Object.entries(GROUPS).flatMap(([lang, { words, sentences }]) => words.flatMap(w => sentences.map(s => ({ source: "balance", lang, text: s.replace("{}", w), y: 0, split: "train" }))));
  return [
    ...hatecheck("hc_en.csv", "en"), ...hatecheck("hc_fr.csv", "fr"), ...invented, ...balance, ...slang,
    ...csv(raw("dghs.csv")).map(r => ({ source: "dghs-en", lang: "en", text: r.text, y: +(r.label === "hate"), split: r.split })),
    ...csv(raw("syn.csv")).map(r => ({ source: "synthetic-chats-en", lang: "en", text: r.message, y: +(r.label === "subtle_cyberbully"), split: side(r.scenario), chat: r.conversation_id, from: r.name_of_character, position: +r.message_position })),
  ];
}
