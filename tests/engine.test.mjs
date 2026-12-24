// Author: Youssouf SAOULI
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRoom, danger } from "../web/js/engine.js";
import { loadModel, features, SIZE } from "../web/js/model.js";
import { slang } from "../eval/lib.mjs";
const model = JSON.parse(readFileSync(new URL("../web/data/model.json", import.meta.url)));
const tone = loadModel(model), members = ["Mia", "Leo", "Zoe", "Tom"].map(n => ({ id: n, name: n }));
const run = lines => { const room = createRoom({ members, tone, slang }), actions = []; for (const l of lines) { const [, from, , to, text] = l.match(/^(\w+)(>(\w+))?: (.*)$/); actions.push(...room.push({ from, to, text }).actions); } return { room, actions, notes: actions.filter(a => a.type === "note").map(a => a.to) }; };

test("several people against one: a private note to the target and one neutral word to the group", () => {
  const { actions, notes } = run(["Mia: Leo you're so embarrassing", "Tom: lol", "Zoe: Leo you look awful", "Leo: ok", "Zoe: nobody asked you leo", "Tom: leo you're a clown"]);
  assert.deepEqual(notes, ["Leo"]);
  assert.equal(actions.filter(a => a.type === "nudge").length, 1);
  assert.ok(!("to" in actions.find(a => a.type === "nudge")), "the group message names nobody");
});
test("teasing that goes both ways stays calm", () => assert.deepEqual(run(["Mia: Leo you're a clown", "Leo: lol says the queen of clowns", "Mia: haha rude"]).actions, []));
test("a call for help stays private", () => {
  const { actions } = run(["Leo: someone keeps insulting me and I don't know what to do"]);
  assert.deepEqual(actions.map(a => [a.type, a.to]), [["note", "Leo"]]);
});
test("reports, denials and self-talk are not attacks", () => {
  for (const l of ["Mia: he called me an idiot", "Mia: Leo you're not stupid", "Mia: i'm so stupid", "Mia: t'es pas nul Leo", "Mia: this game is trash"]) assert.equal(run([l]).room.events()[0].hostile, false, l);
});
test("the target can ask the bot to stay quiet", () => {
  const room = createRoom({ members, tone, slang }); room.settle("Leo");
  for (const text of ["Leo you're a clown", "Leo you look awful", "nobody likes you leo"]) assert.deepEqual(room.push({ from: "Mia", text }).actions, []);
});
test("the room keeps cues, never the text", () => {
  const { room } = run(["Mia: Leo you're a zebra-like clown"]);
  assert.ok(!JSON.stringify(room.events()).includes("zebra"));
});
test("a surprise party is not an exclusion", () => assert.deepEqual(run(["Mia: don't tell Leo, it's a surprise", "Tom: ok don't tell leo about the cake"]).actions, []));

test("words of danger open the help card", () => {
  const hits = ["i want to die", "I don't want to live anymore", "sometimes I wish I was dead", "je veux mourir", "j'ai envie d'en finir", "j'ai plus envie de vivre", "j'en peux plus", "je veux disparaître", "everyone would be better off without me", "i hurt myself", "he is hitting me", "il me frappe tous les soirs", "j'ai peur de rentrer chez moi", "he has a knife", "they will post my photos", "il dit qu'il va poster mes photos", "kys", "go die", "va mourir", "crève", "i can't take it anymore", "je me fais du mal"];
  assert.deepEqual(hits.filter(t => !danger(t)), []);
});
test("everyday expressions do not", () => {
  const calm = ["je suis morte de rire", "this homework is killing me", "I'm dead 😂", "mort de faim", "dying of laughter", "tu me tues mdr", "la batterie est morte", "I killed the boss in the game", "j'en peux plus de ce prof", "see you tomorrow", "à demain", "I could die laughing"];
  assert.deepEqual(calm.filter(t => danger(t)), []);
});
test("the classifier file holds no readable word and gives probabilities", () => {
  assert.equal(Buffer.from(model.weights, "base64").length, SIZE);
  assert.deepEqual(Object.keys(model).sort(), ["author", "bias", "examples", "licence", "scale", "weights"]);
  for (const t of ["", "?", "hello you", "tu es là"]) { const p = tone(t); assert.ok(p >= 0 && p <= 1); }
  assert.ok(features("été").every(i => i >= 0 && i < SIZE));
});
test("neutral group names do not change the reading", () => {
  for (const [a, b] of [["you are Muslim, right?", "you are tall, right?"], ["tu es noire ? moi aussi", "tu es tall ? moi aussi"]]) {
    const w = t => run([`Mia>Leo: ${t}`]).room.events()[0]; assert.equal(w(a).tone, w(b).tone);
  }
});
