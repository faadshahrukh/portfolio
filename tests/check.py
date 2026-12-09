"""Version E check: every route x both themes x 4 widths, screenshots + console errors.
Usage (dev server running):  python tests/check.py
Needs:  pip install playwright && python -m playwright install chromium
Screenshots go to tests/out/. The first-visit loader is skipped with ?noboot."""
import asyncio, os, sys
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:5173/")
OUT = os.path.join(os.path.dirname(__file__), "out")
ROUTES = ["", "work/", "work/trademind/", "process/", "playground/", "blog/", "about/", "contact/", "resume/", "now/"]
WIDTHS = [(1440, 900), (1024, 800), (820, 1000), (390, 844)]

async def main():
    os.makedirs(OUT, exist_ok=True)
    errors = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for theme in ["light", "dark"]:
            for w, h in WIDTHS:
                ctx = await b.new_context(viewport={"width": w, "height": h}, is_mobile=w < 500, has_touch=w < 500, color_scheme=theme)
                pg = await ctx.new_page()
                pg.on("pageerror", lambda e, w=w: errors.append(f"{theme} {w}px: {e}"))
                for r in ROUTES:
                    await pg.goto(BASE + r + "?noboot"); await pg.wait_for_timeout(900)
                    await pg.evaluate("document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in'))")
                    name = r.strip("/").replace("/", "-") or "home"
                    await pg.screenshot(path=f"{OUT}/{name}-{w}-{theme}.png")
                await ctx.close()
        await b.close()
    real = [e for e in errors if "Transition was aborted" not in e]
    print("errors:", real or "none")
    sys.exit(1 if real else 0)

asyncio.run(main())
