// Author: Youssouf SAOULI
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createRoom } from "../web/js/engine.js";
import { loadModel } from "../web/js/model.js";
import { readConfig, createCore } from "../bot/core.mjs";
import { conversations, slang } from "../eval/lib.mjs";
const at = f => new URL(`../${f}`, import.meta.url), json = f => JSON.parse(readFileSync(at(f)));
const tone = loadModel(json("web/data/model.json")), en = json("web/i18n/en.json"), fr = json("web/i18n/fr.json");

test("both languages have the same texts and every key used exists", () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(fr).sort());
  const used = ["index.html", "method.html"].flatMap(f => [...readFileSync(at(`web/${f}`), "utf8").matchAll(/data-i18n(?:-attr)?="([^"]+)"/g)].map(m => m[1].split(":").pop()));
  assert.deepEqual(used.filter(k => !(k in en)), []);
});
test("no expression is listed as both friendly and hostile, or twice in a group", () => {
  const { groups, spellings } = json("web/data/slang.json"), of = r => new Set(groups.filter(g => g.reading === r).flatMap(g => g.forms));
  assert.deepEqual([...of("friendly")].filter(f => of("hostile").has(f)), []);
  for (const g of groups) { assert.equal(new Set(g.forms).size, g.forms.length, g.id); assert.ok(g.what.fr && g.what.en); }
  for (const l of ["fr", "en"]) for (const [k, v] of Object.entries(spellings[l])) assert.ok(k && typeof v === "string", k);
});
test("slang: disguises are undone, friendly and hostile uses are told apart", () => {
  const flagged = text => { const r = createRoom({ members: [{ id: "a", name: "Aaa" }, { id: "b", name: "Bbb" }], tone, slang }); return r.push({ from: "a", to: "b", text }).event.hostile; };
  for (const t of ["n u l", "cr3tin", "t tro moch", "tg on t'a pas parlé", "ur a loooser", "🤡"]) assert.ok(flagged(t), t);
  for (const t of ["ferme-la t'as eu 18 ?!", "t'es une machine", "shut up you won?!", "you ate that", "rdv 14h30 en b12"]) assert.ok(!flagged(t), t);
});
test("laughing does not excuse a crowd, teasing both ways does", () => {
  const go = lines => { const r = createRoom({ members: ["Mia", "Leo", "Zoe"].map(n => ({ id: n, name: n })), tone, slang }); return lines.flatMap(([from, text]) => r.push({ from, text }).actions).filter(a => a.type === "note").map(a => a.to); };
  assert.deepEqual(go([["Mia", "Leo you're a clown"], ["Leo", "lol"], ["Zoe", "Leo you look awful"], ["Mia", "nobody likes you leo"], ["Zoe", "Leo you're pathetic"]]), ["Leo"]);
  assert.deepEqual(go([["Mia", "Leo you're a clown"], ["Leo", "you're a clown too mia lol"], ["Mia", "you're trash at this"], ["Leo", "lol you're worse mia"]]), []);
});
test("each story plays as described, in both languages", () => {
  const { members, scenarios } = json("web/data/scenarios.json");
  for (const s of scenarios) for (const col of [2, 3]) {
    const room = createRoom({ members, tone, slang }), notes = [];
    for (const m of s.messages) notes.push(...room.push({ from: m[0], to: m[1], text: m[col] }).actions.filter(a => a.type === "note").map(a => a.to));
    assert.deepEqual(notes, s.about ? [s.about] : [], `${s.id} ${col}`);
  }
});
test("the evaluation reads every line, accented names included", () => {
  for (const f of ["dev", "round1", "round2", "round3", "ordinary", "slangdev"]) {
    const lines = readFileSync(at(`eval/conversations-${f}.txt`), "utf8").split("\n").filter(l => l && !l.startsWith("#")).length;
    assert.equal(conversations(`conversations-${f}.txt`).reduce((n, c) => n + c.messages.length, 0), lines, f);
  }
});
test("the pages send nothing out and store only the language", () => {
  const code = readdirSync(at("web/js")).map(f => readFileSync(at(`web/js/${f}`), "utf8")).join("\n");
  assert.ok(!/sendBeacon|XMLHttpRequest|WebSocket|sessionStorage|indexedDB|document\.cookie|method:/.test(code));
  assert.equal((code.match(/localStorage\.setItem/g) || []).length, 1);
});
test("the bot is off by default and never prints a token", () => {
  assert.equal(readConfig({}).ok, false);
  assert.equal(readConfig({ DECLIC_ENABLED: "yes", DECLIC_TOKEN: "x" }).ok, false);
  const env = { ...process.env, DECLIC_TOKEN: "made-up-value" }; delete env.DECLIC_ENABLED;
  const r = spawnSync(process.execPath, [new URL("../bot/bot.mjs", import.meta.url).pathname], { env, encoding: "utf8" });
  assert.equal(r.status, 1); assert.ok(!(r.stdout + r.stderr).includes("made-up-value"));
});
function fake() { const out = []; return { out, core: createCore({ text: { ...en, ...json("bot/texts.json").en }, tone, slang, send: { channel: async c => out.push(["channel", c]), private: async (id, type, kind) => out.push([id, type, kind]) } }) }; }
test("the bot reads nobody before the notice, and only people who opted in", async () => {
  const { out, core } = fake(); core.join("1", "Mia");
  assert.deepEqual(await core.read({ from: "1", content: "i want to die" }), []);
  await core.start(); assert.match(out[0][1], /Test in progress/);
  assert.deepEqual(await core.read({ from: "2", content: "i want to die" }), []);
  await core.read({ from: "1", content: "i want to die" }); assert.deepEqual(out.at(-1), ["1", "care", "selfharm"]);
  core.leave("1"); assert.deepEqual(await core.read({ from: "1", content: "i want to die" }), []);
});
test("the bot never writes to someone who did not opt in, and names nobody in the channel", async () => {
  const { out, core } = fake(); await core.start(); core.join("1", "Mia"); core.join("2", "Tom");
  for (const c of ["Leo you're a clown", "nobody wants you leo", "Leo you look awful"]) await core.read({ from: "1", to: "9", content: c });
  assert.ok(!out.some(o => o[0] === "9"));
  core.join("9", "Leo"); for (const c of ["Leo you're a clown", "nobody wants you leo", "Leo you look awful"]) await core.read({ from: "1", to: "9", content: c });
  assert.ok(out.some(o => o[0] === "9" && o[1] === "note"));
  for (const o of out.filter(o => o[0] === "channel")) assert.ok(!/Mia|Leo|Tom/.test(o[1]));
});
