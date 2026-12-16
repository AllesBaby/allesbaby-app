"""Offline: Die App startet ohne Netz, wenn sie einmal geladen war.

Erster Start mit Netz (der Service Worker legt alle Dateien aus seiner Liste ab), dann wird
das Netz abgeschaltet und neu geladen. Geprüft wird, dass App, Rezepte, Lebensmittel,
Spielideen, Meilensteine und Tags ohne Netz da sind und jede Datei aus public/, die die App
lädt, in der Liste des Service Workers steht.
"""
import asyncio, datetime, json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer import BASE, TESTS, PUBLIC
from playwright.async_api import async_playwright

STAND = json.load(open(TESTS / 'daten' / 'stand_2_29.json', encoding='utf-8'))['localStorage']
R = []
def ok(n, c, i=''):
    R.append(('PASS' if c else 'FAIL', n, i))

def seed_script():
    items = {k: (json.dumps(v, ensure_ascii=False) if k == 'h_s' else v) for k, v in STAND.items()}
    return ("(()=>{if(localStorage.getItem('h_s'))return;"
            + "".join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v, ensure_ascii=False)});" for k, v in items.items())
            + "})()")

async def main():
    sw = (PUBLIC / 'sw.js').read_text(encoding='utf-8')
    assets = set(re.findall(r"'(/[^']*)'", sw[sw.index('ASSETS'):sw.index('];')]))
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 375, 'height': 800})
        await ctx.add_init_script(seed_script())
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        geladen = set()
        pg.on('request', lambda r: geladen.add(re.sub(r'^https?://[^/]+', '', r.url).split('?')[0]) if r.url.startswith(BASE.rstrip('/')) else None)
        await pg.goto(BASE); await pg.wait_for_timeout(1500)
        await pg.evaluate("navigator.serviceWorker.ready"); await pg.wait_for_timeout(800)
        await pg.reload(); await pg.wait_for_timeout(1500)  # zweiter Start: Service Worker steuert die Seite
        fehlt = sorted(f for f in geladen if f not in assets and f not in ('/sw.js',) and not f.startswith('/api/') and f != '/')
        ok('A1 Jede geladene Datei steht in der Liste des Service Workers', not fehlt, fehlt)
        await ctx.set_offline(True)
        await pg.reload(); await pg.wait_for_timeout(2000)
        started = await pg.evaluate("getComputedStyle(document.getElementById('app')).display!=='none'")
        ok('B1 App startet ohne Netz', started)
        await pg.evaluate("goTab(2);setBeikostHubTab('recipes')"); await pg.wait_for_timeout(400)
        n = await pg.evaluate("document.querySelectorAll('#bk-recipe-list .rec-card').length")
        ok('B2 Rezepte ohne Netz da', n > 50, n)
        await pg.evaluate("setBeikostHubTab('foods')"); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#cnt-inner')
        ok('B3 Lebensmittel ohne Netz da', 'Avocado' in t or 'Apfel' in t)
        await pg.evaluate("openSubPage('activities')"); await pg.wait_for_timeout(300)
        n = await pg.evaluate("document.querySelectorAll('#cnt-inner .idea-row, #cnt-inner [class*=idea]').length")
        ok('B4 Spielideen ohne Netz da', n > 5, n)
        await pg.evaluate("openSubPage('milestones')"); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#cnt-inner')
        ok('B5 Meilensteine ohne Netz da', 'Fixiert Gesichter' in t or 'Woche' in t)
        await pg.evaluate("goTab(2);setBeikostHubTab('recipes');openFilterSheet()"); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#modal')
        ok('B6 Tags ohne Netz da (Filterblatt)', 'Ohne' in t and 'Vegetarisch' in t and 'Waffeln' in t)
        ok('X keine JS-Fehler', not errs, errs)
        await b.close()
    for s, n, i in R:
        print(f'{s}  {n}' + (f'   [{i}]' if s == 'FAIL' else ''))
    print(f"\n{sum(1 for r in R if r[0] == 'PASS')}/{len(R)} bestanden")

asyncio.run(main())
