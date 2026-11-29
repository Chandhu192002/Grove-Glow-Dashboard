"""Browser checks for the production build (Playwright for Python).

Usage (from the repo root):
    npm run build && npx vite preview --port 4173 &
    python3 tests/e2e/browser_checks.py > docs/browser_check_results.json
Prints a JSON report of observed values; screenshots go to docs/screenshots/.
"""
import json, os, re, csv, io
from playwright.sync_api import sync_playwright

URL = os.environ.get("APP_URL", "http://localhost:4173/")
SHOTS = "docs/screenshots"
os.makedirs(SHOTS, exist_ok=True)
data = json.load(open("public/transactions.json"))
oct_rows = [t for t in data if t["order_date"].startswith("2026-10")]
oct_gross = sum(t["total_inr"] for t in oct_rows if t["status"] == "Completed")
R = {}

def fresh(browser, w=1440, h=900, theme="light", accept_downloads=False):
    ctx = browser.new_context(viewport={"width": w, "height": h}, accept_downloads=accept_downloads)
    p = ctx.new_page()
    logs = []
    p.on("console", lambda m: logs.append((m.type, m.text)))
    p.on("pageerror", lambda e: logs.append(("pageerror", str(e))))
    p.on("requestfailed", lambda r: logs.append(("requestfailed", r.url)))
    p.add_init_script(f"if(!localStorage.getItem('grove-glow-settings'))localStorage.setItem('grove-glow-settings',JSON.stringify({{theme:'{theme}'}}))")
    p.goto(URL)
    p.wait_for_selector("[role=region] tbody tr")
    return ctx, p, logs

def rows(p): return p.locator("[role=region] tbody tr").count()
def kpis(p): return p.evaluate("[...document.querySelectorAll('article h3')].map(h=>h.textContent+'='+h.nextElementSibling.textContent)")
def nav(p, label): p.locator(f'aside a[title="{label}"]').click(); p.wait_for_timeout(250)

with sync_playwright() as pw:
    b = pw.chromium.launch()

    # ---------- desktop functional run
    ctx, p, logs = fresh(b, accept_downloads=True)
    R["load"] = {"rows": rows(p), "kpis": kpis(p), "svg_charts": p.locator(".recharts-wrapper").count(),
                 "banner": p.locator("section[aria-label=Highlight] h2").inner_text(),
                 "kpi_deltas": p.evaluate("[...document.querySelectorAll('article')].map(a=>a.querySelector('p:nth-of-type(2)')?.textContent)"),
                 "bell_label": p.get_by_role("button", name=re.compile("^Notifications")).get_attribute("aria-label"),
                 "topbar_sticky": p.evaluate("getComputedStyle(document.querySelector('header')).position")}
    p.screenshot(path=f"{SHOTS}/desktop_1440.png")

    # hover / click feedback (computed styles before vs after hover) + DOM inline-style scan
    def bg(loc): return loc.evaluate("e=>getComputedStyle(e).backgroundColor")
    def hover_change(loc):
        before = bg(loc); loc.hover(); p.wait_for_timeout(250); after = bg(loc); return [before, after, before != after]
    R["hover"] = {"sort_button": hover_change(p.get_by_role("button", name=re.compile("^Date")).first),
                  "table_row": hover_change(p.locator("[role=region] tbody tr").nth(2)),
                  "nav_link": hover_change(p.locator('aside a[title="Products"]')),
                  "export_button": hover_change(p.get_by_role("button", name="Export CSV")),
                  "stat_card_lift": (lambda c: (c.hover(), p.wait_for_timeout(250), c.evaluate("e=>getComputedStyle(e).transform"))[2])(p.locator("article").first)}
    R["inline_style_scan"] = {"outside_charts": p.evaluate("[...document.querySelectorAll('[style]')].filter(e=>!e.closest('.recharts-wrapper')).map(e=>e.tagName+' '+e.getAttribute('style'))"),
                              "inside_charts_injected_by_recharts": p.evaluate("[...document.querySelectorAll('.recharts-wrapper [style], .recharts-wrapper')].filter(e=>e.getAttribute('style')).length")}
    p.mouse.move(0, 0)

    # period filter
    p.get_by_label("Reporting period").select_option("2026-10")
    p.wait_for_timeout(300)
    R["period_oct"] = {"rows": rows(p), "expected_rows": len(oct_rows), "kpis": kpis(p), "expected_gross": oct_gross,
                       "subtitle": p.locator("h1 + p").inner_text(), "month_disabled": p.get_by_role("button", name="Month").is_disabled(),
                       "validation_note_hidden": p.get_by_text("Validated from transaction records").count() == 0,
                       "count_text": p.locator("[role=status]").filter(has_text="Showing").first.inner_text()}
    p.get_by_label("Reporting period").select_option("2026-11")
    R["period_nov_delta"] = p.evaluate("[...document.querySelectorAll('article')][0].textContent")
    p.get_by_label("Reporting period").select_option("all"); p.wait_for_timeout(200)
    R["period_all_restored"] = {"rows": rows(p), "kpis": kpis(p)}

    # sales chart controls
    p.get_by_label("Metric", exact=True).select_option("orders"); p.get_by_role("button", name="Month").click(); p.wait_for_timeout(200)
    R["sales_chart"] = {"sr_rows_month_orders": p.locator(".sr-only table tbody tr").count(),
                        "sr_values": p.evaluate("[...document.querySelectorAll('.sr-only table tbody tr')].map(r=>r.textContent)"),
                        "month_pressed": p.get_by_role("button", name="Month").get_attribute("aria-pressed")}
    p.get_by_label("Metric", exact=True).select_option("revenue"); p.get_by_role("button", name="Week").click()
    R["sales_chart"]["week_total"] = sum(int(re.sub(r"\D", "", x.split("₹")[-1])) for x in p.evaluate("[...document.querySelectorAll('.sr-only table tbody tr td')].map(r=>r.textContent)"))

    # global search
    s = p.get_by_label("Search orders or products")
    s.fill("txn-260003"); p.wait_for_timeout(150)
    R["search"] = {"status_text": p.locator("[role=status]").filter(has_text="matching").first.inner_text()}
    p.get_by_role("button", name=re.compile("TXN-260003")).click(); p.wait_for_timeout(300)
    R["search"].update({"rows_after_pick": rows(p), "hash": p.evaluate("location.hash"), "table_query": p.get_by_label("Search orders", exact=True).input_value()})
    s.fill("zzzz"); p.wait_for_timeout(150)
    R["search"]["no_match_text"] = p.locator("[role=status]").filter(has_text="matching").first.inner_text()
    s.press("Escape"); R["search"]["escape_closes"] = p.locator("[role=status]").filter(has_text="matching").count() == 0
    s.fill("serum"); s.press("Enter"); p.wait_for_timeout(300)
    R["search"]["enter_rows_serum"] = rows(p)
    s.fill("")
    p.get_by_role("button", name="Clear filters").first.click()

    # notifications
    bell = p.get_by_role("button", name=re.compile("^Notifications"))
    bell.click()
    R["notifications"] = {"items": p.evaluate("[...document.querySelectorAll('[aria-label=Notifications] li')].map(l=>l.textContent)")}
    p.get_by_role("button", name=re.compile("orders pending")).click(); p.wait_for_timeout(300)
    R["notifications"].update({"rows_after_pending": rows(p), "status_select": p.get_by_label("Status", exact=True).input_value(),
                               "badge_after": p.get_by_role("button", name=re.compile("^Notifications")).get_attribute("aria-label")})
    p.get_by_role("button", name="Clear filters").first.click()

    # account menu + theme
    p.get_by_role("button", name="Account menu").click()
    R["account"] = {"open": p.get_by_role("link", name="Settings").nth(1).is_visible() if p.get_by_role("link", name="Settings").count() > 1 else None}
    p.keyboard.press("Escape")
    R["account"]["escape_closes"] = p.locator("[aria-label=Account]").count() == 0
    R["account"]["focus_returned"] = p.evaluate("document.activeElement.getAttribute('aria-label')")
    p.get_by_role("button", name="Dark", exact=True).click(); p.wait_for_timeout(300)
    R["theme"] = {"attr": p.evaluate("document.documentElement.dataset.theme"), "body_bg": p.evaluate("getComputedStyle(document.body).backgroundColor")}
    p.screenshot(path=f"{SHOTS}/desktop_1440_dark.png")
    p.reload(); p.wait_for_selector("[role=region] tbody tr")
    R["theme"]["persisted_after_reload"] = p.evaluate("document.documentElement.dataset.theme")
    p.get_by_role("button", name="Light", exact=True).click()

    # sidebar collapse
    w0 = p.evaluate("document.querySelector('aside').getBoundingClientRect().width")
    p.get_by_role("button", name="Collapse sidebar").click(); p.wait_for_timeout(200)
    w1 = p.evaluate("document.querySelector('aside').getBoundingClientRect().width")
    p.screenshot(path=f"{SHOTS}/desktop_collapsed.png")
    p.get_by_role("button", name="Expand sidebar").click()
    R["sidebar"] = {"expanded": w0, "collapsed": w1}

    # checklist: unique ids, status labels, empty state
    ids = p.locator("[role=region] tbody th").evaluate_all("els=>els.map(e=>e.childNodes[0].textContent.trim())")
    labels = sorted(set(p.locator("[role=region] tbody td span").evaluate_all("els=>els.map(e=>e.textContent)")) & {"Completed", "Pending", "Refunded"})
    p.get_by_label("Search orders", exact=True).fill("zzzz")
    R["checklist"] = {"rendered_ids": len(ids), "unique_ids": len(set(ids)), "status_labels": labels,
                      "empty_message": p.get_by_text("No transactions match these filters.").is_visible(), "table_gone_when_empty": rows(p) == 0}
    p.get_by_role("button", name="Clear filters").last.click()
    R["checklist"]["rows_after_clear"] = rows(p)

    # table sort + export
    amt = lambda: [int(re.sub(r"\D", "", x)) for x in p.locator("[role=region] tbody tr").evaluate_all("t=>t.map(r=>r.children[6].textContent)")]
    p.get_by_role("button", name=re.compile("^Amount")).click(); a = amt(); R["table"] = {"amount_asc": a == sorted(a)}
    p.get_by_role("button", name=re.compile("^Amount")).click(); a = amt(); R["table"]["amount_desc"] = a == sorted(a, reverse=True)
    p.get_by_label("Status", exact=True).select_option("Refunded")
    with p.expect_download() as dl:
        p.get_by_role("button", name="Export CSV").click()
    d = dl.value; path = d.path(); text = open(path, encoding="utf-8-sig").read()
    parsed = list(csv.reader(io.StringIO(text)))
    R["export"] = {"filename": d.suggested_filename, "lines": len(parsed), "header": parsed[0], "all_refunded": all(r[-1] == "Refunded" for r in parsed[1:]),
                   "sorted_desc_total": [int(r[9]) for r in parsed[1:]] == sorted([int(r[9]) for r in parsed[1:]], reverse=True)}
    p.get_by_role("button", name="Clear filters").first.click()
    with p.expect_download() as dl2:
        p.get_by_role("button", name="Export CSV").click()
    R["export"]["all_rows_lines"] = len(list(csv.reader(io.StringIO(open(dl2.value.path(), encoding="utf-8-sig").read()))))
    R["console_overview"] = logs[:]

    # original acceptance checks: duplicates, status/channel filters, date sorting, empty state, keyboard sorting
    from datetime import datetime
    ids = p.locator("[role=region] tbody th").evaluate_all("els=>els.map(e=>e.childNodes[0].textContent.trim())")
    R["req"] = {"rendered": len(ids), "unique_ids": len(set(ids)), "first_last": [ids[0], ids[-1]]}
    badges = lambda: p.locator("[role=region] tbody tr td:last-child").evaluate_all("tds=>[...new Set(tds.map(t=>t.textContent.trim()))]")
    for st in ("Completed", "Pending", "Refunded"):
        p.get_by_label("Status", exact=True).select_option(st); R["req"][f"status_{st}"] = [rows(p), badges()]
    p.get_by_label("Status", exact=True).select_option("All"); R["req"]["status_labels_all"] = sorted(badges())
    for ch in ("Website", "Marketplace", "Retail"):
        p.get_by_label("Channel", exact=True).select_option(ch)
        cells = p.locator("[role=region] tbody tr").evaluate_all("trs=>trs.map(t=>t.children[3].textContent.trim())")
        R["req"][f"channel_{ch}"] = [len(cells), set(cells) == {ch}]
    p.get_by_label("Channel", exact=True).select_option("All")
    p.get_by_label("Status", exact=True).select_option("Completed"); p.get_by_label("Channel", exact=True).select_option("Retail")
    R["req"]["completed_and_retail"] = rows(p)
    p.get_by_role("button", name="Clear filters").first.click()
    dates = lambda: [datetime.strptime(x, "%d %b %Y") for x in p.locator("[role=region] tbody tr").evaluate_all("t=>t.map(r=>r.children[1].textContent.trim())")]
    p.get_by_role("button", name=re.compile("^Date")).click(); d = dates()
    R["req"]["date_asc"] = [d == sorted(d), p.get_by_role("columnheader", name=re.compile("^Date")).get_attribute("aria-sort"), d[0].strftime("%d %b %Y"), d[-1].strftime("%d %b %Y")]
    p.get_by_role("button", name=re.compile("^Date")).click(); d = dates()
    R["req"]["date_desc"] = [d == sorted(d, reverse=True), p.get_by_role("columnheader", name=re.compile("^Date")).get_attribute("aria-sort"), d[0].strftime("%d %b %Y"), d[-1].strftime("%d %b %Y")]
    p.get_by_role("button", name=re.compile("^Amount")).focus(); p.keyboard.press("Enter"); a = amt()
    R["req"]["amount_asc_keyboard_enter"] = [a == sorted(a), a[0], a[-1]]
    p.get_by_role("button", name=re.compile("^Amount")).focus(); p.keyboard.press("Space"); a = amt()
    R["req"]["amount_desc_keyboard_space"] = [a == sorted(a, reverse=True), a[0], a[-1]]
    p.get_by_label("Search orders", exact=True).fill("zzzz"); p.wait_for_timeout(150)
    R["req"]["empty_state"] = [p.get_by_text("No transactions match these filters.").is_visible(), p.locator("[role=status]").filter(has_text="Showing").first.inner_text(), p.locator("[role=region] table").count()]
    p.get_by_role("button", name="Clear filters").last.click(); R["req"]["after_clear_rows"] = rows(p)
    p.get_by_role("button", name=re.compile("^Transaction|^Order ID")).first.focus()
    R["req"]["focus_ring_on_sort_button"] = p.evaluate("(()=>{const e=document.activeElement;const c=getComputedStyle(e);return [c.outlineStyle,c.outlineWidth]})()")

    # products
    nav(p, "Products")
    R["products"] = {"cards": p.locator("article").count(), "badges": p.evaluate("[...document.querySelectorAll('article span')].map(s=>s.textContent).filter(t=>['Bestseller','Top revenue','Most refunds'].includes(t))"),
                     "first_card": p.locator("article h3").first.inner_text()}
    p.get_by_label("Category").select_option("Skincare"); R["products"]["skincare_cards"] = p.locator("article").count()
    p.get_by_label("Sort by").select_option("product_name:asc"); R["products"]["first_az"] = p.locator("article h3").first.inner_text()
    p.screenshot(path=f"{SHOTS}/products_grid.png")
    p.get_by_role("button", name="Table").click()
    R["products"]["table_rows"] = rows(p)
    rev = [int(re.sub(r"\D", "", x)) for x in p.locator("[role=region] tbody tr").evaluate_all("t=>t.map(r=>r.lastElementChild.textContent)")]
    p.get_by_label("Category").select_option("All"); p.get_by_role("button", name="Grid").click()
    p.get_by_label("Sort by").select_option("revenue:desc")
    p.locator("article").first.get_by_role("button", name="View orders").click(); p.wait_for_timeout(400)
    R["products"].update({"view_orders_hash": p.evaluate("location.hash"), "view_orders_rows": rows(p), "view_orders_query": p.get_by_label("Search orders", exact=True).input_value()})
    p.get_by_role("button", name="Clear filters").first.click()

    # insights
    nav(p, "Insights"); p.wait_for_timeout(300)
    R["insights"] = {"gauges": p.evaluate("[...document.querySelectorAll('svg[role=img]')].map(s=>s.getAttribute('aria-label'))"),
                     "bar_cards": p.locator("section[aria-label^='Revenue'], section[aria-label^='Units']").count(),
                     "stack_sr_rows": p.locator(".sr-only table tbody tr").count()}
    p.screenshot(path=f"{SHOTS}/insights_1440.png")

    # settings
    nav(p, "Settings")
    p.get_by_label("Compact table rows").check(); p.get_by_label("Show validation notes on metric cards").uncheck()
    nav(p, "Overview"); p.wait_for_selector("[role=region] tbody tr")
    R["settings"] = {"validation_hidden": p.get_by_text("Validated from transaction records").count() == 0,
                     "compact_pad": p.locator("[role=region] tbody td").first.evaluate("e=>getComputedStyle(e).paddingTop")}
    nav(p, "Settings"); p.get_by_role("button", name="Reset to defaults").click(); nav(p, "Overview")
    R["settings"]["reset_pad"] = p.locator("[role=region] tbody td").first.evaluate("e=>getComputedStyle(e).paddingTop")
    R["settings"]["reset_validation"] = p.get_by_text("Validated from transaction records").count() == 4

    # keyboard
    p.goto(URL); p.wait_for_selector("[role=region] tbody tr"); seq = []
    for _ in range(9):
        p.keyboard.press("Tab")
        seq.append(p.evaluate("(()=>{const e=document.activeElement;return (e.getAttribute('aria-label')||e.getAttribute('title')||e.id||e.textContent.trim().slice(0,20))+'|'+getComputedStyle(e).outlineStyle+' '+getComputedStyle(e).outlineWidth})()"))
    R["keyboard_tab_sequence"] = seq
    R["console_all"] = logs[:]
    ctx.close()

    # ---------- deep links / back button
    ctx, p, logs = fresh(b)
    p.goto(URL + "#insights"); p.wait_for_selector("h1"); R["deeplink"] = {"insights": p.locator("h1").inner_text()}
    p.goto(URL + "#bogus"); p.wait_for_selector("[role=region] tbody tr"); R["deeplink"]["bogus"] = p.locator("h1").inner_text()
    p.locator('aside a[title="Products"]').click(); p.go_back(); p.wait_for_timeout(200)
    R["deeplink"]["back"] = p.locator("aside a[aria-current=page]").get_attribute("title")
    ctx.close()

    # ---------- responsive + theme matrix
    R["matrix"] = {}
    for theme in ("light", "dark"):
        for name, w, h in [("1440", 1440, 900), ("1024", 1024, 768), ("768", 768, 1024), ("390", 390, 844), ("320", 320, 640)]:
            ctx, p, logs = fresh(b, w, h, theme)
            entry = {}
            for label in ("Overview", "Products", "Insights", "Settings"):
                p.goto(URL + "#" + label.lower()); p.wait_for_selector("h1"); p.wait_for_timeout(300)
                entry[label] = p.evaluate("(()=>{const s=document.documentElement.scrollWidth;return s<=innerWidth})()")
            p.goto(URL + "#overview"); p.wait_for_selector("[role=region] tbody tr"); p.wait_for_timeout(300)
            info = p.evaluate("""()=>{const a=document.querySelector('aside').getBoundingClientRect();
              const cards=[...document.querySelectorAll('article')].map(e=>Math.round(e.getBoundingClientRect().top));
              return {sidebar_w:Math.round(a.width), sidebar_bottom_bar: getComputedStyle(document.querySelector('aside')).position==='fixed' && Math.round(a.bottom)===innerHeight,
                      cards_per_row:cards.filter(t=>t===cards[0]).length,
                      table_internal_scroll:(r=>[r.scrollWidth,r.clientWidth])(document.querySelector('[role=region]')),
                      offscreen:[...document.querySelectorAll('main *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1&&!e.closest('[role=region]')&&!e.closest('.recharts-wrapper')}).length}}""")
            entry.update(info)
            # popovers stay inside the viewport
            p.get_by_role("button", name=re.compile("^Notifications")).click()
            box = p.locator("[aria-label=Notifications]").bounding_box()
            entry["bell_panel_in_viewport"] = box["x"] >= 0 and box["x"] + box["width"] <= w
            p.keyboard.press("Escape")
            p.get_by_label("Search orders or products").fill("txn")
            sb = p.locator("[aria-label^=Search], div:has(> p[role=status])").first.bounding_box() if False else p.evaluate("(()=>{const e=document.querySelector('p[role=status]').parentElement.getBoundingClientRect();return [e.left,e.right]})()")
            entry["search_panel_in_viewport"] = sb[0] >= 0 and sb[1] <= w + 0.5
            p.keyboard.press("Escape")
            entry["console"] = logs[:]
            R["matrix"][f"{theme}_{name}"] = entry
            if theme == "light" and name in ("768", "390", "320"):
                p.goto(URL + "#overview"); p.wait_for_selector("[role=region] tbody tr"); p.wait_for_timeout(300)
                p.evaluate("window.scrollTo(0,0)"); p.screenshot(path=f"{SHOTS}/overview_{name}.png")
            if theme == "dark" and name == "390":
                p.screenshot(path=f"{SHOTS}/overview_390_dark.png")
            ctx.close()
    b.close()
print(json.dumps(R, indent=1, default=str))
