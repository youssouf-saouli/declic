// Small text classifier: logistic regression on hashed word and letter groups. The hashing means no word can be read
// in the weights file. The same code trains the model (pipeline/train.mjs) and runs it in the browser. Author: Youssouf SAOULI
export const BITS = 15, SIZE = 1 << BITS;

export const normalise = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  .replace(/[’‘`´]/g, "'").replace(/œ/g, "oe").replace(/([a-z])\1{2,}/g, "$1").replace(/([!?.])\1+/g, "$1").replace(/\s+/g, " ").trim();

const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h ^ (h >>> 15)) & (SIZE - 1); };

export function features(text) {
  const words = normalise(text).match(/[a-z0-9']+|[^\sa-z0-9']/g) || [], found = new Set();
  words.forEach((w, i) => {
    found.add(hash("w" + w));
    if (i) found.add(hash("b" + words[i - 1] + " " + w));
    const p = `<${w}>`;
    if (w.length > 2) for (const n of [3, 4, 5]) for (let k = 0; k + n <= p.length; k++) found.add(hash("c" + p.slice(k, k + n)));
  });
  return [...found];
}

export function loadModel({ weights, scale, bias }) {
  const bytes = typeof Buffer === "undefined" ? Uint8Array.from(atob(weights), c => c.charCodeAt(0)) : Buffer.from(weights, "base64");
  const w = new Int8Array(bytes.buffer, bytes.byteOffset, bytes.length);
  return text => {
    const f = features(text);
    if (!f.length) return 0;
    let z = 0;
    for (const i of f) z += w[i];
    return 1 / (1 + Math.exp(-(bias + z * scale / Math.sqrt(f.length))));
  };
}
