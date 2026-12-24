// "Who aims at whom": one column per person, one row per message, an arrow from the writer to the person aimed at.
// The column of a person several arrows point to gets darker. Author: Youssouf SAOULI
const NS = "http://www.w3.org/2000/svg", ROW = 32, TOP = 34, GAP = 62, LEFT = 34;
const el = (name, attrs, parent) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.append(e); return e; };

export function drawMap(box, members, events, label, onPick) {
  const rows = Math.max(events.length, 8), width = LEFT * 2 + GAP * (members.length - 1), height = TOP + ROW * rows + 6;
  const x = id => LEFT + GAP * members.findIndex(m => m.id === id), y = k => TOP + ROW * (k + .5);
  const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": label }), hits = {};
  events.forEach(e => { if (e.hostile) hits[e.target] = (hits[e.target] || 0) + 1; });
  for (const m of members) {
    if (hits[m.id]) el("rect", { x: x(m.id) - 24, y: TOP, width: 48, height: height - TOP, class: "aimed", opacity: Math.min(1, .35 + hits[m.id] * .2) }, svg);
    el("text", { x: x(m.id), y: 18, class: hits[m.id] ? "person hot" : "person" }, svg).textContent = m.name;
    el("path", { d: `M${x(m.id)} ${TOP} V${height}`, class: "lane" }, svg);
  }
  events.forEach((e, k) => {
    const g = el("g", { class: "row" }, svg), a = x(e.from), Y = y(k);
    el("rect", { x: 0, y: Y - ROW / 2, width, height: ROW, class: "hit" }, g).addEventListener("click", () => onPick(e.n));
    if (e.target && e.target !== e.from && (e.hostile || e.echo)) {
      const b = x(e.target), s = Math.sign(b - a);
      el("path", { d: `M${a} ${Y} H${b - s * (e.hostile ? 11 : 4)}`, class: e.hostile ? "jab" : "soft" }, g);
      if (e.hostile) el("path", { d: `M${b - s * 12} ${Y - 6} L${b - s * 2} ${Y} L${b - s * 12} ${Y + 6} Z`, class: "tip" }, g);
    }
    if (e.help || e.distress) el("circle", { cx: a, cy: Y, r: 10, class: "asks" }, g);
    el("circle", { cx: a, cy: Y, r: 5, class: "dot" }, g);
  });
  box.replaceChildren(svg);
}
