"""Drives the site in a real browser, checks it and takes the screenshots. Needs: pip install playwright. Author: Youssouf SAOULI"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8110"
OUT = Path(__file__).resolve().parent.parent / "docs" / "screenshots"
SIZES = {"desktop": (1440, 900), "tablet": (768, 1024), "mobile": (390, 844)}
DANGER = {"en": "i don't want to live anymore", "fr": "j'ai plus envie de vivre"}
# Text contrast of every visible text element against the nearest solid background.
CONTRAST = """() => {
  const rgb = c => c.match(/[\\d.]+/g).map(Number), lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const bad = [];
  for (const e of document.querySelectorAll("body *")) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || !e.checkVisibility() || e.closest(".sr, .skip, svg, option")) continue;
    let b = e; while (b && (rgb(getComputedStyle(b).backgroundColor)[3] ?? 1) === 0) b = b.parentElement;
    const s = getComputedStyle(e), x = lum(rgb(s.color)), y = lum(b ? rgb(getComputedStyle(b).backgroundColor) : [255, 255, 255]), k = (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
    if (k < 4.5) bad.push(`${k.toFixed(2)} ${e.className} ${e.textContent.slice(0, 30)}`);
  }
  return [...new Set(bad)];
}"""


def main():
    problems = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name, (width, height) in SIZES.items():
            for lang in ("en", "fr"):
                page = browser.new_context(viewport={"width": width, "height": height}, locale=lang, reduced_motion="reduce").new_page()
                where = f"{name} {lang}"
                outside = []
                page.on("pageerror", lambda e: problems.append(f"{where}: {e}"))
                page.on("console", lambda m: problems.append(f"{where}: {m.text}") if m.type == "error" else None)
                page.on("request", lambda r: outside.append((r.method, r.url)))

                def check(step):
                    wide = page.evaluate("document.documentElement.scrollWidth - innerWidth")
                    spill = page.evaluate("[...document.querySelectorAll('.stage > *, .below > *, #write, .write-row, .quiz .card, .table')].filter(e => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1).map(e => e.id || e.className)")
                    small = page.evaluate("[...document.querySelectorAll('button, select, input')].filter(e => e.checkVisibility() && !e.closest('.seen') && e.getBoundingClientRect().height < 43.5).map(e => e.textContent)")
                    for issue in ([f"overflow {wide}"] if wide > 0 else []) + [f"content spills out of {x}" for x in spill] + [f"small target {s}" for s in small] + page.evaluate(CONTRAST):
                        problems.append(f"{where} {step}: {issue}")

                def expect(ok, text):
                    if not ok:
                        problems.append(f"{where}: {text}")

                def shot(step, full=False):
                    page.screenshot(path=OUT / f"{name}-{lang}-{step}.png", full_page=full)

                page.goto(URL)
                page.wait_for_selector("[data-ready]")
                page.evaluate("document.fonts.ready")
                check("home")
                shot("home", name != "desktop")
                for story in ("tease", "leftout", "again", "help", "wrong"):
                    page.click(f"#scenes [data-id={story}]")
                    while page.is_enabled("#next"):
                        page.click("#next")
                    check(story)
                    expect((page.locator("#note .only").count() == 0) == (story == "tease"), f"{story}: wrong private note")
                    if story == "tease":
                        shot("teasing", name != "desktop")
                page.locator("#note .choices button").nth(2).click()
                expect(page.locator("#note .reply").count() == 1, "no answer after 'joking'")
                check("reply")
                page.click("#scenes [data-id=help]")
                while page.is_enabled("#next"):
                    page.click("#next")
                page.locator("#note .choices button").nth(1).click()
                page.locator(".stage").scroll_into_view_if_needed()
                shot("asks-for-help", name != "desktop")
                before = len(outside)
                page.fill("#text", DANGER[lang])
                page.press("#text", "Enter")
                page.wait_for_selector("#care:not([hidden])")
                check("care")
                expect("%" not in page.inner_text(".stage"), "a score is shown next to the help card")
                page.evaluate("document.querySelector('.stage').scrollIntoView()") if name == "desktop" else page.locator("#care").scroll_into_view_if_needed()
                shot("care")
                page.fill("#text", "<img src=x onerror=alert(1)> " + "a" * 200)
                page.press("#text", "Enter")
                expect(page.locator("#log img").count() == 0, "typed HTML was interpreted")
                check("long message")
                expect(len(outside) == before, "typing caused a request")
                expect(page.evaluate("Object.keys(localStorage).filter(k => k !== 'lang').length") == 0, "something was stored")
                for _ in range(4):
                    page.locator("#quiz .choices button").first.click()
                    check("quiz")
                    page.locator("#quiz .go").click()
                expect(page.locator("#quiz .choices").count() == 0, "the quiz does not end")
                if name == "desktop":
                    page.locator("#school").scroll_into_view_if_needed()
                    page.evaluate("document.querySelector('#school').scrollIntoView()")
                    shot("school")
                page.goto(URL + "/method.html")
                page.wait_for_selector("[data-ready]")
                check("method")
                expect("{" not in page.inner_text("main"), "an empty value on the method page")
                shot("method", True)
                expect(all(m == "GET" and u.startswith(URL) for m, u in outside), "a request left the site")
        # Play runs by itself, stops at the end, and the keyboard is enough.
        page = browser.new_context(viewport={"width": 1440, "height": 900}, locale="en").new_page()
        page.goto(URL)
        page.wait_for_selector("[data-ready]")
        page.focus("#scenes [data-id=help]")
        page.keyboard.press("Enter")
        page.focus("#play")
        page.keyboard.press("Enter")
        page.wait_for_timeout(5000)
        if page.is_enabled("#next") or page.inner_text("#play") != "Play":
            problems.append("play did not reach the end")
        page.click("[data-lang=fr]")
        page.wait_for_function("document.documentElement.lang === 'fr'")
        page.reload()
        page.wait_for_selector("[data-ready]")
        if page.evaluate("document.documentElement.lang") != "fr":
            problems.append("language not remembered")
        browser.close()
    print("\n".join(problems) or "all browser checks passed")
    sys.exit(bool(problems))


if __name__ == "__main__":
    main()
