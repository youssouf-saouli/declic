// Slang, spellings and disguised words. The lists live in data/slang.json so that a school can review them without
// reading code. This file only knows how to apply them. Author: Youssouf SAOULI
import { normalise } from "./model.js";
import { BE, BOOST } from "./lexicon.js";

const LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s" };
const escape = s => normalise(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const any = list => list.map(escape).sort((a, b) => b.length - a.length).join("|");
// Numbers people really write: classes, hours, scores, sizes.
const PLAIN = /^(?:\d+[a-z]{0,3}|[a-z]\d+|mp\d|ps\d|[a-z]+\d+)$/;

export function compileSlang({ groups, spellings }) {
  const pick = (reading, use) => groups.filter(g => g.reading === reading && g.use === use), forms = (r, u) => pick(r, u).flatMap(g => g.forms);
  const end = "(?![a-z0-9'])", start = "(?<![a-z0-9'])";
  const describes = list => new RegExp(`${start}(?:${BE}) ?(?:${BOOST} ?){0,4}(?:${any(list)})${end}`, "g");
  const phrase = list => new RegExp(`${start}(?:${any(list)})${end}`, "g");
  const good = [describes(forms("friendly", "describes")), phrase(forms("friendly", "phrase"))];
  // "Shut up, you won?!" is joy. "Shut up, you" is not.
  const surprise = new RegExp(`^(?:(?:non|nan|mais|omg|no|way|wait|attends|oh|serieux|shut up) )*(?:${any(forms("friendly", "surprise"))})[ ,!.]*(?=.*(?:\\?!|!\\?|no way|t'as (?:eu|gagne|reussi)|tu as (?:eu|gagne|reussi)|c'est vrai|serieux \\?|you (?:won|got|passed|did it|made it)|really\\?|that'?s (?:amazing|so good|so cute)|trop (?:bien|beau|cool)|je suis (?:trop )?(?:content|fier|jaloux)|(?:so|too) (?:good|cute|talented|funny)))`);
  const address = new RegExp(`${start}(?:${any(forms("friendly", "address"))})${end}`, "g");
  const bad = [
    ...pick("hostile", "describes").flatMap(g => [{ w: g.weight, kind: "insult", re: new RegExp(describes(g.forms).source) }, { w: g.weight, kind: "insult", bare: true, re: new RegExp(`^(?:@?\\w+,? )?(?:quel(?:le)? |what )?(?:${any(g.forms)})[ !.]*$`) }]),
    ...pick("hostile", "phrase").map(g => ({ w: g.weight, kind: "putdown", bare: true, whole: true, re: new RegExp(phrase(g.forms).source) })),
  ];
  const emoji = pick("hostile", "emoji").flatMap(g => g.forms), emojiWeight = pick("hostile", "emoji")[0]?.weight ?? 0;
  const table = lang => new Map(Object.entries(spellings[lang])), fr = table("fr"), en = table("en");

  // Undoes disguises: l e t t e r s, n.u.l, cr3tin, kikoo spelling.
  function clean(text, lang) {
    let t = normalise(text).replace(/(?<![a-z0-9'])[a-z](?:[ .*_-][a-z]){2,}(?![a-z0-9'])/g, m => { const u = /^u r (?=. . )/.exec(m)?.[0] ?? ""; return u + m.slice(u.length).replace(/[ .*_-]/g, ""); });
    t = t.replace(/[a-z0-9@$]+/g, w => /[a-z]/.test(w) && /[013457@$]/.test(w) && w.length > 2 && !PLAIN.test(w) && !fr.has(w) && !en.has(w) ? w.replace(/[013457@$]/g, c => LEET[c]) : w);
    const main = lang === "en" ? en : fr, other = lang === "en" ? fr : en;
    t = t.replace(/[a-z0-9']+/g, w => main.get(w) ?? (w.length > 2 ? other.get(w) : null) ?? w);
    // "tes nul", "ta pas", "ta vu": the missing apostrophe of quick French.
    return t.replace(/\btes (?=(?:trop |vraiment |un |une |grave |pas |si )?(?:nulle?|moche|debile|bete|con|conne|relou|chiante?|ridicule|cheum|teube|une? \w+|le |la |fort|belle|beau)\b)/g, "t'es ").replace(/\bta (?=(?:pas|vu|rien|cru|aucun|toujours|encore|jamais|gere|dechire|tout)\b)/g, "t'as ");
  }
  return {
    clean,
    // Splits a message into what is friendly and what is left to judge.
    read(t) {
      let left = t.replace(surprise, " "), friendly = left !== t;
      for (const re of good) left = left.replace(re, () => { friendly = true; return " "; });
      left = left.replace(address, (m, at) => at === 0 || /[,!?.]\s*$|^\s*$/.test(left.slice(0, at)) || !left.slice(at + m.length).trim() ? " " : m).replace(/\s+/g, " ").trim();
      return { left, friendly, cues: bad.filter(b => b.re.test(b.whole ? t : left)), emoji: emoji.some(x => t.includes(x)) ? emojiWeight : 0 };
    },
  };
}
