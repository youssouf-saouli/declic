// Follows one conversation and looks for patterns: who is aimed at, by how many people, how often.
// Shared by the site, the tests, the evaluation and the optional bot. It keeps cues, never the text. Author: Youssouf SAOULI
import { normalise } from "./model.js";
import { HOSTILE, DISTRESS, HELP, DEFEND, KIND, GROUP, LAUGH, SORRY, DENIAL, REPORT, SELF, SECOND, THIRD, EVERYONE, PLAN, DANGER, withoutIdioms } from "./lexicon.js";

// Settings chosen on eval/conversations-dev.txt only.
export const SETTINGS = { window: 40, tone: { en: .75, fr: .9 }, hint: { en: .6, fr: .75 }, toneWeight: .45, hintWeight: .3, echo: .2, severalPeople: 2, severalWeight: 1, repeats: 3, repeatWeight: 1.1, exclusions: 2, coldFrom: .4, coldTalk: 3, cold: .35 };

// The classifier raises more false alarms in French, so its bar is higher there, and when the language is unclear.
const FR = /\b(?:je|j'\w+|tu|t'\w+|il|elle|on|nous|vous|le|la|les|un|une|des|du|de|et|est|es|c'est|pas|que|qui|dans|avec|pour|sur|trop|mais|toi|moi|ton|ta|tes|son|sa|ses|mdr|ouais|oui|non)\b/g;
const EN = /\b(?:i|i'm|you|you're|he|she|it|it's|we|they|the|an|and|is|are|was|not|that|this|what|who|in|with|for|to|of|so|but|your|my|his|her|just|yes|no|lol|u|ur|r|bro|bruh|fr|nobody|no1|likes?|off|she's|he's|i'm|get|go|your)\b/g;
export const language = text => { const t = normalise(text); return (t.match(EN) || []).length > (t.match(FR) || []).length ? "en" : "fr"; };

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Which kind of danger a message suggests, or null. Never turned into a score.
export function danger(text) {
  const t = withoutIdioms(normalise(text));
  return ["incited", "selfharm", "blackmail", "danger"].find(k => DANGER[k].test(t)) || null;
}

export function createRoom({ members, tone = null, settings = {}, slang }) {
  if (!slang) throw new Error("createRoom needs the slang list: compileSlang(data/slang.json)");
  const S = { ...SETTINGS, ...settings }, names = members.map(m => ({ id: m.id, re: new RegExp(`(?:^|[^a-z0-9])@?${escape(normalise(m.name))}(?![a-z0-9])`) }));
  let events = [], count = 0, focus = null;
  const settled = new Set();   // people who said "we are joking": the bot stays quiet about them
  const sent = new Map();      // person -> patterns already acted on

  function read({ from, to = null, text }) {
    const l = language(text), t = slang.clean(text, l), mentioned = names.filter(n => n.id !== from && n.re.test(t)).map(n => n.id);
    const last = events.at(-1), previous = [...events].reverse().find(e => e.from !== from);
    const word = slang.read(t), cues = [...HOSTILE.filter(c => c.re.test(word.left)), ...word.cues], second = SECOND.test(t), third = THIRD.test(t);
    const quotes = REPORT.test(t), denies = DENIAL.test(t), self = SELF.test(t) && !second && !third && !mentioned.length;
    // Who the message is about, from the clearest sign to the weakest.
    let target = mentioned[0] ?? null, how = target ? "name" : null;
    if (!target && to && to !== from) [target, how] = [to, "reply"];
    if (!target && second && !(EVERYONE.test(t) && !cues.length)) {
      if (last?.from === from && last.target) [target, how] = [last.target, "you"];
      else if (previous) [target, how] = [(previous.hostile || previous.echo) && previous.target !== from ? previous.target : previous.from, "you"];
    }
    // "He", "she" or a bare insult points at the person being talked about. "This game is trash" points at nobody.
    if (!target && focus && focus !== from && (third || cues.some(c => c.bare || c.kind === "exclusion"))) [target, how] = [focus, "context"];
    if (!target && previous && cues.some(c => c.bare)) [target, how] = [previous.from, "context"];
    const e = { n: ++count, from, target, how, previous: previous?.from ?? null, cues: [], weight: 0, hostile: false, laugh: LAUGH.test(t), echo: false, around: null, kind: KIND.test(t), sorry: SORRY.test(t),
      plan: PLAN.test(t), distress: DISTRESS.test(t), help: HELP.test(t), defend: DEFEND.test(t) && !cues.some(c => c.kind === "threat"), friendly: word.friendly && !cues.length, danger: danger(text), tone: tone && !(word.friendly && !cues.length) ? tone(word.left.replace(GROUP, "tall")) : 0 };
    const excluding = cues.some(c => c.kind === "exclusion");
    if (e.help || e.defend || quotes || denies && !excluding || self || SORRY.test(t) && !cues.some(c => c.w > .7)) e.excused = cues.length ? (quotes ? "report" : denies ? "denial" : self ? "self" : "other") : null;
    else if (target) {
      e.cues = [...new Set(cues.map(c => c.kind))];
      e.weight = cues.reduce((m, c) => Math.max(m, c.w), 0);
      // The classifier alone never makes a strong signal: a jab when it is sure, a hint when it hesitates.
      const aimed = (second || third || how === "name") && t.split(" ").length > 2;
      if (!e.weight && aimed && e.tone >= S.hint[l]) { e.weight = e.tone >= S.tone[l] ? S.toneWeight : S.hintWeight; e.cues.push(e.tone >= S.tone[l] ? "tone" : "hint"); }
      if (!e.weight && word.emoji && !e.friendly) { e.weight = word.emoji; e.cues.push("emoji"); }
      // Between two people who joke both ways, a rough word is a hint. A threat or an exclusion stays what it is.
      if (e.weight > S.hintWeight && !cues.some(c => c.w > .7 || c.kind === "exclusion") && banter(from, target)) { e.weight = S.hintWeight; e.banter = true; }
    }
    if (e.danger === "incited" && target) { e.cues.push("incited"); e.weight = 1; }
    // Laughing right after a jab, without a word for the person, adds a little weight.
    if (!e.weight && e.laugh && last && last.from !== from && (last.hostile || last.echo) && last.target !== from && !e.defend) Object.assign(e, { target: last.target, how: "context", weight: S.echo, echo: true });
    // "The dog left the room": no name, no pronoun, but still about the person everyone was talking about just before.
    const recent = events.slice(-2).map(x => x.target || x.around).filter(x => x && x !== from).at(-1);
    e.around = e.target || (mentioned.length ? mentioned[0] : recent) || null;
    e.hostile = e.weight > S.hintWeight;
    if (e.hostile) focus = e.target; else if (mentioned[0]) focus = mentioned[0];
    return e;
  }

  // Two people joke with each other when both have teased or praised, and neither has said stop.
  // Laughing is not enough: many people laugh to get it over with.
  function banter(a, b) {
    const warm = (x, y) => events.some(e => e.from === x && e.target === y && (e.friendly || e.weight > 0));
    return warm(a, b) && warm(b, a) && !events.some(e => (e.from === a || e.from === b) && (e.distress || e.help));
  }

  // The state of one person in the recent messages.
  function about(id) {
    const seen = events.filter(e => e.n > count - S.window), planned = e => e.cues.length === 1 && e.cues[0] === "exclusion" && seen.some(p => p.plan && Math.abs(p.n - e.n) <= 6);
    const aimed = seen.filter(e => e.target === id && e.from !== id && e.weight > 0 && !planned(e)), jabs = aimed.filter(e => e.hostile);
    const own = seen.filter(e => e.from === id), start = jabs[0]?.n ?? Infinity, by = {};
    for (const e of jabs) by[e.from] = (by[e.from] || 0) + 1;
    const each = Object.entries(Object.groupBy(aimed, e => e.from)).map(([, list]) => ({ times: list.filter(e => !e.echo).length, jabs: list.filter(e => e.hostile).length, weight: list.reduce((s, e) => s + e.weight, 0) }));
    const people = Object.keys(by), circle = new Set(aimed.map(e => e.from));
    const weight = aimed.reduce((s, e) => s + e.weight, 0), hurt = own.some(e => e.n > start && (e.distress || e.help));
    // Laughing once is no pass for the rest of the chat: after two more jabs without a playful answer, it stops counting.
    const fun = own.filter(e => e.n > start && (e.laugh || e.friendly || e.weight > 0 && people.includes(e.target))).at(-1)?.n;
    const plays = !hurt && fun !== undefined && jabs.filter(e => e.n > fun).length < 2;
    const severe = jabs.some(e => e.weight >= .9), excluded = aimed.filter(e => e.cues.includes("exclusion"));
    const patterns = [];
    if (own.some(e => e.help)) patterns.push("help");
    if (severe) patterns.push("threat");
    if (people.length && each.filter(p => p.times).length >= S.severalPeople && weight >= S.severalWeight && !plays) patterns.push("several");
    if (each.some(p => p.jabs && p.times >= S.repeats && p.weight >= S.repeatWeight) && !plays) patterns.push("repeated");
    if (excluded.length >= S.exclusions || excluded.length && jabs.length >= 2 && new Set(jabs.map(e => e.from)).size >= 2 && !plays) patterns.push("exclusion");
    if (hurt && !patterns.length) patterns.push("hurt");
    // No single message is clear, but the talk stays on one person, sounds cold, and they are not playing along.
    const talk = seen.filter(e => e.around === id && e.from !== id), cold = talk.reduce((sum, e) => sum + Math.max(0, Math.max(e.weight, e.tone * (e.echo || e.excused || e.defend || e.kind || e.friendly ? 0 : 1)) - S.coldFrom), 0);
    const easy = plays || own.some(e => e.laugh || e.sorry) || talk.some(e => e.kind || e.defend || e.friendly) || seen.some(e => e.plan);
    if (!patterns.length && !easy && talk.length >= S.coldTalk && cold >= S.cold) patterns.push("unsure");
    // Even when the person laughs along, a crowd deserves a quiet question.
    if (plays && people.length >= 3 && jabs.length >= 5 && !patterns.length) patterns.push("crowd");
    return { id, patterns, jabs: jabs.map(e => e.n), people: people.length, circle: circle.size, weight, plays, hurt, level: patterns.length ? "act" : jabs.length ? "watch" : "calm" };
  }

  return {
    push(message) {
      const event = read(message);
      events.push(event);
      if (events.length > S.window * 2) events = events.slice(-S.window);
      const actions = [];
      if (event.danger) actions.push({ type: "care", kind: event.danger, to: event.danger === "incited" ? event.target || event.previous : event.from });
      for (const { id } of members) {
        if (settled.has(id)) continue;
        const state = about(id), done = sent.get(id) || new Set(), fresh = state.patterns.filter(p => !done.has(p));
        if (!fresh.length) continue;
        // One private note per person, then only if something more serious appears.
        if (!done.size || fresh.some(p => p === "threat" || p === "help")) actions.push({ type: "note", to: id, pattern: fresh[0], ...state });
        // The group is only spoken to when it took part. A lone call for help is never made public.
        if (!done.has("nudged") && fresh.some(p => ["several", "repeated", "exclusion", "threat"].includes(p))) { actions.push({ type: "nudge" }); done.add("nudged"); }
        fresh.forEach(p => done.add(p)); sent.set(id, done);
      }
      return { event, actions };
    },
    settle(id) { settled.add(id); },
    about, events: () => events,
  };
}
