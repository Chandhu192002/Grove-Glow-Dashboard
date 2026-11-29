"""Real keyboard path through the Transactions toolbar and table headers (Tab + :focus-visible)."""
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page(viewport={"width":1440,"height":900}); p.goto("http://localhost:4173/#transactions"); p.wait_for_selector("[role=region] tbody tr"); p.wait_for_timeout(300)
    p.locator("#tx-search").focus(); p.evaluate("document.activeElement.blur()"); p.get_by_label("Search orders",exact=True).press("Tab") if False else None
    # real keyboard path: start at search box, Tab through every control in the table toolbar and headers
    p.get_by_label("Search orders",exact=True).click(); seq=[]
    for _ in range(12):
        p.keyboard.press("Tab")
        seq.append(p.evaluate("(()=>{const e=document.activeElement;const c=getComputedStyle(e);return [(e.getAttribute('aria-label')||e.id||e.textContent.trim().slice(0,18)), c.outlineStyle, c.outlineWidth, e.matches(':focus-visible')]})()"))
    import json; print(json.dumps(seq))
    b.close()
