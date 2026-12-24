// Trains the classifier in a few seconds on one core and writes web/data/model.json. Author: Youssouf SAOULI
import { writeFileSync } from "node:fs";
import { features, SIZE, loadModel } from "../web/js/model.js";
import { load } from "./data.mjs";
// The big dataset would drown the small ones: each source gets its own weight.
const WEIGHT = { "dghs-en": .5, "hatecheck-en": 1, "hatecheck-fr": 2.5, "synthetic-chats-en": 3, "invented": 8, "balance": 2, "slang": 8 };
const EPOCHS = 6, RATE = .12, L2 = 2e-6;

const rows = load().filter(r => r.split === "train").map(r => ({ ...r, f: features(r.text) })).filter(r => r.f.length);
const w = new Float32Array(SIZE), g = new Float32Array(SIZE).fill(1e-3);
let bias = 0, seed = 42;
const random = () => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
for (let e = 0; e < EPOCHS; e++) {
  for (let i = rows.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [rows[i], rows[j]] = [rows[j], rows[i]]; }
  for (const { f, y, source } of rows) {
    const x = 1 / Math.sqrt(f.length);
    let z = bias; for (const k of f) z += w[k] * x;
    const d = (1 / (1 + Math.exp(-z)) - y) * WEIGHT[source];
    bias -= .002 * d;
    for (const k of f) { const s = d * x + L2 * w[k]; g[k] += s * s; w[k] -= RATE * s / Math.sqrt(g[k]); }
  }
}
const top = w.reduce((m, v) => Math.max(m, Math.abs(v)), 0), scale = top / 127;
const model = { author: "Youssouf SAOULI", licence: "Trained on CC-BY-4.0 and MIT data, see DATA-LICENSES.md", examples: rows.length, bias: +bias.toFixed(5), scale: +scale.toFixed(6), weights: Buffer.from(Int8Array.from(w, v => Math.round(v / scale))).toString("base64") };
writeFileSync(new URL("../web/data/model.json", import.meta.url), JSON.stringify(model));
const p = loadModel(model);
for (const s of Object.keys(WEIGHT)) {
  const split = "dev", r = load().filter(x => x.source === s && x.split === split);
  if (r.length) console.log(s, split, r.length, "accuracy at 0.5:", (r.filter(x => (p(x.text) >= .5) === !!x.y).length / r.length).toFixed(3), "share hostile", (r.filter(x => x.y).length / r.length).toFixed(2));
}
