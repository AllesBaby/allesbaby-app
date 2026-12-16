"""Bildschirmfotos vorher und nachher vergleichen (für Umbauten ohne sichtbare Änderung).

Ablauf bei einem Umbau:
  1. Mit dem alten Stand:  BASE_URL=<Adresse alter Stand> python3 tests/fotos.py --referenz
     (oder `npm test -- fotos` vor dem Umbau, siehe unten)
  2. Umbau machen.
  3. Mit dem neuen Stand:  python3 tests/fotos.py
     vergleicht jedes Foto Pixel für Pixel mit der Referenz.

Gibt es noch keine Referenz, legt der Test sie an und meldet das (zählt dann als bestanden).
Die Fotos liegen in tests/_out/fotos/ (aktuell) und tests/_out/fotos_referenz/ (Referenz).
Die App startet mit dem befüllten Stand aus tests/daten/stand_2_29.json und fester Uhrzeit.
"""
import asyncio, datetime, json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer import BASE, TESTS, OUT
from playwright.async_api import async_playwright

REF = OUT / 'fotos_referenz'
CUR = OUT / ('fotos_referenz' if '--referenz' in sys.argv else 'fotos')
CUR.mkdir(parents=True, exist_ok=True)
STAND = json.load(open(TESTS / 'daten' / 'stand_2_29.json', encoding='utf-8'))['localStorage']
NOW = datetime.datetime(2026, 12, 15, 10, 0)

# Name: Befehl in der App (JavaScript) vor dem Foto
SEITEN = [
    ('home', "goTab(0)"),
    ('schlaf', "goTab(1)"),
    ('essen_lebensmittel', "goTab(2);setBeikostHubTab('foods')"),
    ('essen_rezepte', "goTab(2);setBeikostHubTab('recipes')"),
    ('rezept_offen', "goTab(2);setBeikostHubTab('recipes');toggleRecipeExpand('bratapfel-kleinkind')"),
    ('filter', "goTab(2);setBeikostHubTab('recipes');openFilterSheet()"),
    ('entwicklung', "closeModal();goTab(3)"),
    ('spielideen', "openSubPage('activities')"),
    ('meilensteine', "openSubPage('milestones')"),
    ('mehr', "goTab(4)"),
    ('notizen', "openSubPage('notes')"),
    ('profil', "openSubPage('profile')"),
    ('vorsorge', "openSubPage('vorsorge')"),
    ('kita', "openSubPage('kita')"),
    ('momente', "openSubPage('memories')"),
    ('zahnen', "openSubPage('teething')"),
]
SCROLL = [0, 700, 1400]

def seed_script():
    items = {k: (json.dumps(v, ensure_ascii=False) if k == 'h_s' else v) for k, v in STAND.items()}
    return ("(()=>{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();"
            + "".join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v, ensure_ascii=False)});" for k, v in items.items())
            + "})()")

async def main():
    R = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 375, 'height': 800}, is_mobile=True, has_touch=True, timezone_id='Europe/Berlin', locale='de-DE')
        await ctx.add_init_script(seed_script())
        # Wetter und Ortsnamen kommen nie aus dem Netz, damit die Fotos gleich bleiben
        await ctx.route('**/*open-meteo.com/**', lambda r: r.abort())
        await ctx.route('**/*openstreetmap.org/**', lambda r: r.abort())
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.clock.install(time=NOW)
        await pg.goto(BASE); await pg.wait_for_timeout(1800)
        # Übergänge und Animationen aus, sonst fotografiert man Zwischenstände
        await pg.add_style_tag(content='*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}')
        for name, js in SEITEN:
            await pg.evaluate("document.getElementById('cnt').scrollTop=0"); await pg.wait_for_timeout(200)
            await pg.evaluate(f"(()=>{{{js}}})()"); await pg.wait_for_timeout(500)
            for y in SCROLL:
                await pg.evaluate(f"(()=>{{const m=document.querySelector('#modal.open .modal-box');const c=m||document.getElementById('cnt');c.scrollTop={y}}})()")
                await pg.wait_for_timeout(450)
                f = f'{name}_{y}.png'
                await pg.screenshot(path=str(CUR / f))
        await b.close()
    if CUR == REF:
        print(f'Referenz angelegt: {len(list(REF.glob("*.png")))} Fotos')
        print(f'\n1/1 bestanden')
        return
    if not REF.exists() or not any(REF.glob('*.png')):
        import shutil
        shutil.copytree(CUR, REF, dirs_exist_ok=True)
        print('Noch keine Referenz vorhanden, aktuelle Fotos als Referenz gespeichert.')
        print(f'\n1/1 bestanden')
        return
    from PIL import Image, ImageChops
    for f in sorted(CUR.glob('*.png')):
        r = REF / f.name
        if not r.exists():
            R.append(('FAIL', f.name, 'keine Referenz')); continue
        a, c = Image.open(r).convert('RGB'), Image.open(f).convert('RGB')
        same = a.size == c.size and ImageChops.difference(a, c).getbbox() is None
        R.append(('PASS' if same else 'FAIL', f.name, '' if same else 'Unterschied, siehe tests/_out/fotos/'))
    R.append(('PASS' if not errs else 'FAIL', 'keine JS-Fehler', errs))
    for s, n, i in R:
        print(f'{s}  {n}' + (f'   [{i}]' if s == 'FAIL' else ''))
    print(f"\n{sum(1 for r in R if r[0] == 'PASS')}/{len(R)} bestanden")

asyncio.run(main())
