"""REPS browser smoke test and README screenshots; no production database access."""
import datetime
import functools
import pathlib
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect

ROOT = pathlib.Path(__file__).resolve().parents[1]
MOCK = (ROOT / "tests" / "mock-supabase.js").read_text(encoding="utf-8")
OUT = ROOT / "test-output"
OUT.mkdir(exist_ok=True)
server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(SimpleHTTPRequestHandler, directory=ROOT / "web"))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{server.server_port}/"
def context(browser, *, worker="block", width=390, height=844, **options):
    c = browser.new_context(viewport={"width": width, "height": height}, **options, device_scale_factor=2, timezone_id="Asia/Tokyo", service_workers=worker)
    c.route("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@*/dist/umd/supabase.min.js", lambda route: route.fulfill(status=200, content_type="application/javascript", body=MOCK))
    # Block real database traffic even if our local fixture fails.
    c.route("https://*.supabase.co/**", lambda route: route.abort())
    return c
def open_page(c):
    page = c.new_page()
    page.clock.install(time=datetime.datetime(2026,12,26,13,0,tzinfo=datetime.timezone.utc))
    page.goto(URL)
    expect(page.locator("#conn")).to_have_text("Supabaseにつながっています")
    page.evaluate("document.fonts.ready")
    return page
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=__import__("os").getenv("CHROME"))
        c = context(browser)
        page = open_page(c)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        card=page.locator(".card").filter(has_text="ランニング")
        expect(page.locator("#toast")).to_be_hidden()
        expect(card.locator(".val")).to_have_text("4周")
        expect(card.locator("button")).to_have_text("+1周")
        expect(page.locator(".card").filter(has_text="スクワット").locator("button")).to_have_text("+50回")
        expect(page.locator(".card").filter(has_text="ダンベル").locator("button")).to_have_text("+5回")
        expect(page.locator(".card").filter(has_text="散歩").locator("button")).to_have_text("開始")
        expect(page.locator(".card").filter(has_text="睡眠").locator("button")).to_have_text("寝る")
        card.locator("button").click()
        expect(card.locator(".val")).to_have_text("5周")
        expect(page.locator("#toast")).to_be_visible()
        expect(page.locator("#toastText")).to_have_text("ランニング +1周 を記録しました")
        assert page.evaluate("testRows.at(-1).unit") == "周"
        assert page.evaluate("testRows.at(-1).value") == 1
        page.locator("#undoBtn").click()
        expect(card.locator(".val")).to_have_text("4周")
        page.locator("#addToday").click()
        page.locator("#edKind").select_option("ランニング")
        expect(page.locator("#edCountLabel")).to_have_text("周回数")
        expect(page.locator("#edCount")).to_have_value("1")
        page.locator("#edCount").fill("2"); page.locator("#edSave").click()
        expect(card.locator(".val")).to_have_text("6周")
        page.locator("#feedList li").filter(has_text="2周").get_by_role("button", name="直す").click()
        page.locator("#edCount").fill("3"); page.locator("#edSave").click()
        expect(card.locator(".val")).to_have_text("7周")
        assert page.evaluate("testRows.at(-1).unit") == "周"
        page.get_by_role("link", name="振り返り").click()
        for label in ("週", "月", "年"):
            page.get_by_role("button", name=label, exact=True).click()
            expect(page.locator("#hist .panel").filter(has_text="ランニング").locator("h3 span")).to_have_text("22周" if label == "週" else "26周")
        page.get_by_role("link", name="分析").click()
        expect(page.locator("#scatter")).to_be_visible()
        page.get_by_role("link", name="設定").click()
        expect(page.locator("#stepSq")).to_have_value("50")
        assert not errors, errors
        c.close()
        # Synthetic start times straddle 04:00, including a recorded zero.
        c = context(browser, width=320)
        fixture = MOCK + """
        window.testRows = [
          {id:1,kind:"散歩",at:ts(0,4,5),value:10},
          {id:2,kind:"散歩",at:ts(0,4,10),value:10},
          {id:3,kind:"散歩",at:ts(2,12,0),value:0},
          {id:4,kind:"睡眠",at:ts(0,8,0),value:480},
          {id:5,kind:"睡眠",at:ts(1,8,0),value:420},
          {id:6,kind:"睡眠",at:ts(2,8,0),value:360},
          {id:7,kind:"散歩",at:ts(4,12,0),value:20},
          {id:8,kind:"睡眠",at:ts(3,8,0),value:540},
          {id:9,kind:"睡眠",at:ts(4,8,0),value:300}
        ];
        """
        c.route("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@*/dist/umd/supabase.min.js",
                lambda route: route.fulfill(content_type="application/javascript", body=fixture))
        page = open_page(c)
        page.get_by_role("link", name="分析").click()
        for days in (90, 30, 7):
            page.locator(f'#days button[value="{days}"]').click()
            expect(page.locator("#daily tr")).to_have_count(days)
        expect(page.locator("#daily tr").first.locator("td")).to_have_text(["10分", "8時間"])
        expect(page.locator("#daily tr").nth(1).locator("td")).to_have_text(["0分", "7時間"])
        expect(page.locator("#daily tr").nth(2).locator("td")).to_have_text(["—", "6時間"])
        expect(page.locator("#totals tr").nth(1).locator("td")).to_have_text(["30分", "10分", "3日"])
        expect(page.locator("#scatter circle")).to_have_count(5)
        # Select a nearby point without hitting the small dot itself.
        scatter = page.locator("#scatter")
        scatter.scroll_into_view_if_needed()
        dot = scatter.locator("circle").first.bounding_box()
        page.mouse.click(dot["x"]+dot["width"]/2+12,dot["y"]+dot["height"]/2)
        expect(page.locator("#scatter .selected-point")).to_have_count(1)
        expect(page.locator("#scatterDetail")).to_contain_text("散歩 10分")
        expect(page.locator("#scatterDetail")).to_contain_text("睡眠 8時間")
        scatter.focus()
        scatter.press("ArrowRight")
        expect(page.locator("#scatterDetail")).to_contain_text("散歩 0分")
        scatter.press("ArrowRight")
        expect(page.locator("#scatterDetail")).to_contain_text("未記録（比較上0分）")
        scatter.locator("..").screenshot(path=OUT / "scatter-nearest.png", animations="disabled")
        scatter.press("End")
        expect(page.locator("#scatter .selected-point")).to_have_count(1)
        page.locator("#days button[value='30']").click()
        page.locator("#days button[value='7']").click()
        assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
        expect(page.locator("#stats b")).to_have_text(["0.88", "5日", "9.0時間", "6.5時間"])
        page.get_by_role("button", name="散歩日の前夜の睡眠").click()
        expect(page.locator("#daily tr").first.locator("td")).to_have_text(["10分", "7時間"])
        expect(page.locator("#night")).to_have_text("前日夜の睡眠")
        expect(page.locator("#scatter circle")).to_have_count(4)
        page.locator("#trendRange").evaluate("""el => {
          el.dispatchEvent(new TouchEvent("touchstart", {bubbles:true,touches:[new Touch({identifier:1,target:el,clientX:220})]}));
          el.dispatchEvent(new TouchEvent("touchend", {bubbles:true,changedTouches:[new Touch({identifier:1,target:el,clientX:20})]}));
        }""")
        expect(page.get_by_role("link", name="設定")).to_have_attribute("aria-current", "page")
        c.close()
        # Touch users can select near a point without capturing the native swipe.
        c = context(browser, width=390, has_touch=True, is_mobile=True, reduced_motion="reduce")
        page = open_page(c)
        page.get_by_role("link", name="分析").click()
        expect(page.locator("#scatter circle").first).to_be_visible()
        page.locator("#scatter circle").first.tap()
        expect(page.locator("#scatter .selected-point")).to_have_count(1)
        expect(page.locator("#scatterDetail")).to_contain_text("睡眠")
        c.close()
        # Capture new screenshots from an unmodified synthetic data set.
        c = context(browser)
        page = open_page(c)
        for name, file in (("今日", "today"), ("振り返り", "history"), ("分析", "analysis"), ("設定", "settings")):
            page.get_by_role("link", name=name).click()
            # Grow the window to the whole page, so the fixed tabs land at the bottom of the picture.
            page.set_viewport_size({"width": 390, "height": 844})
            page.set_viewport_size({"width": 390, "height": page.evaluate("document.documentElement.scrollHeight")})
            page.screenshot(path=OUT / f"{file}.png", animations="disabled")
        c.close()
        # Layout: nothing overflows or hides behind the bottom tabs, and every control is big enough to tap.
        for width, height in ((320, 568), (360, 740), (412, 915), (1280, 800)):
            phone = width < 860
            c = context(browser, width=width, height=height, has_touch=phone, is_mobile=phone)
            page = open_page(c)
            for name, file in (("今日", "today"), ("振り返り", "history"), ("分析", "analysis"), ("設定", "settings")):
                page.get_by_role("link", name=name).click()
                expect(page.get_by_role("link", name=name)).to_have_attribute("aria-current", "page")
                page.evaluate("document.getAnimations().forEach(a => a.finish())")
                assert page.evaluate("document.documentElement.scrollWidth - innerWidth") == 0, (width, name)
                small = page.evaluate("""[...document.querySelectorAll('nav a, .view.on button:not(.cal *), .view.on input:not([type=checkbox])')]
                    .filter(e => e.offsetWidth && Math.min(e.offsetHeight, e.offsetWidth) < 44).map(e => e.outerHTML.slice(0, 90))""")
                assert not small, (width, name, small)
                if phone:
                    page.evaluate("scrollTo(0, 1e6)")
                    gap = page.evaluate("document.querySelector('nav').getBoundingClientRect().top - document.querySelector('.view.on').getBoundingClientRect().bottom")
                    assert gap >= 0, (width, name, gap)
                if width == 1280:
                    page.screenshot(path=OUT / f"desktop-{file}.png", animations="disabled")
            c.close()
        # Quick repeated taps each count as one lap, and the toast never covers the tabs or blocks the next tap.
        c = context(browser, has_touch=True, is_mobile=True, reduced_motion="reduce")
        page = open_page(c)
        lap = page.locator(".card").filter(has_text="ランニング")
        for _ in range(3):
            lap.locator("button").tap()
        expect(lap.locator(".val")).to_have_text("7周")
        expect(page.locator("#toast")).to_be_visible()
        assert page.evaluate("document.querySelector('nav').getBoundingClientRect().top - document.querySelector('#toast').getBoundingClientRect().bottom") >= 0
        page.locator("#undoBtn").tap()
        expect(lap.locator(".val")).to_have_text("6周")
        # A running timer is shown by text and colour, and stopping it at once records nothing.
        walk = page.locator(".card").filter(has_text="散歩")
        walk.locator("button").tap()
        expect(walk.locator("button")).to_have_text("終了")
        expect(walk.locator(".sub")).to_contain_text("散歩中")
        page.screenshot(path=OUT / "timer.png", animations="disabled")
        walk.locator("button").tap()
        expect(page.locator("#toastText")).to_contain_text("1分未満")
        page.locator("#feedList button").first.tap()
        expect(page.locator("#editor")).to_be_visible()
        page.screenshot(path=OUT / "editor.png", animations="disabled")
        c.close()
        # Verify service worker installation, using an isolated fresh synthetic fixture.
        c = context(browser, worker="allow")
        page = open_page(c)
        assert page.evaluate("navigator.serviceWorker.ready.then(async r => !!r.active && (await caches.keys()).includes('reps-v14'))")
        c.close()
        browser.close()
        print("PASS: real Chromium mobile viewport, lap record, undo, add/edit, history, existing controls, analysis/settings, service worker, README screenshot capture.")
finally:
    server.shutdown()
