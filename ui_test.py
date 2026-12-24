from playwright.sync_api import sync_playwright, expect
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); errors = []
    g.on("pageerror", lambda e: errors.append(str(e)))
    tab = lambda n: g.locator("nav").get_by_role("button", name=n).click()
    g.goto("http://127.0.0.1:5173"); g.wait_for_timeout(800); g.screenshot(path="/tmp/home.png")
    g.get_by_role("button", name="Start my credit journey").click()
    g.get_by_label("Card balance").fill("30000"); g.get_by_role("button", name="Save balance").click()
    expect(g.get_by_text("▲ 38 points")).to_be_visible()
    tab("Quests"); g.get_by_role("button", name="40%").click(); expect(g.get_by_text("Done for today")).to_be_visible(); g.screenshot(path="/tmp/quests.png")
    tab("Goals"); g.get_by_role("button", name="Review my credit report").click(); g.get_by_role("button", name="Log a milestone").click(); expect(g.get_by_label("25% complete")).to_be_visible()
    tab("Simulator"); g.get_by_role("button", name="Miss a payment").click(); expect(g.get_by_text("A missed payment")).to_be_visible()
    g.get_by_role("button", name="Open Credit Buddy").click(force=True); g.get_by_label("Ask Credit Buddy").fill("Does checking my report lower it?")
    g.get_by_role("button", name="Ask", exact=True).click(); expect(g.get_by_text("free full credit report")).to_be_visible()
    g.set_viewport_size({"width": 375, "height": 740}); g.get_by_role("button", name="Minimise Credit Buddy").click(force=True); tab("My credit"); g.wait_for_timeout(900); g.screenshot(path="/tmp/mobile.png")
    assert g.evaluate("document.documentElement.scrollWidth") <= 376, "sideways scroll"
    assert not errors, errors; print("UI journey passed"); b.close()
