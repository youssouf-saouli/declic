// Language of the page. Only the chosen language is kept in the browser. Author: Youssouf SAOULI
const cache = {}, listeners = [];
let current = "fr";
export const lang = () => current;
export const t = (key, vars = {}) => { const text = cache[current]?.[key] ?? key; return typeof text === "string" ? text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "") : text; };
export const onLang = f => listeners.push(f);
export const pct = x => x == null ? "–" : new Intl.NumberFormat(current, { style: "percent", maximumFractionDigits: 0 }).format(x);
async function setLang(next) {
  cache[next] ??= await (await fetch(`i18n/${next}.json`)).json();
  document.documentElement.lang = current = next;
  try { localStorage.setItem("lang", next); } catch { /* private mode */ }
  document.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === next)));
  // The translation files are ours: data-html marks the few that hold a link.
  document.querySelectorAll("[data-i18n]").forEach(e => { if ("html" in e.dataset) e.innerHTML = t(e.dataset.i18n); else e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll("[data-i18n-attr]").forEach(e => e.dataset.i18nAttr.split(",").forEach(p => { const [a, k] = p.split(":"); e.setAttribute(a, t(k)); }));
  document.title = t(document.body.dataset.title || "title");
  listeners.forEach(f => f());
}
export function startLang() {
  document.querySelectorAll("[data-lang]").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
  let saved; try { saved = new URLSearchParams(location.search).get("lang") || localStorage.getItem("lang"); } catch { /* private mode */ }
  return setLang(["en", "fr"].includes(saved) ? saved : (navigator.language || "fr").startsWith("en") ? "en" : "fr");
}
