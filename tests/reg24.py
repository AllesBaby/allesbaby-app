"""Prüfungen zu 2.31: Sammlungskachel ohne Umbruch, Schlaf ab 9 Monaten, Alter einheitlich, probiert wieder entfernen."""
import asyncio, datetime, json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer import BASE, PUBLIC, out
from playwright.async_api import async_playwright

R = []
def ok(n, c, i=''):
    R.append(('PASS' if c else 'FAIL', n, i))
PG = json.load(open(PUBLIC / 'prep_guide.json', encoding='utf-8'))
ALL = {f['id']: True for f in PG['baseFoods']}
NOW = datetime.datetime(2026, 12, 16, 10, 0)

def seed(birth, due, state):
    return f"""(()=>{{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('babyName','Hanna');localStorage.setItem('birthDate','{birth}');localStorage.setItem('dueDate','{due}');localStorage.setItem('h_init',new Date().toISOString());localStorage.setItem('h_statsConsent','no');localStorage.setItem('h_statsConsentAt',new Date().toISOString());localStorage.setItem('beikostStartDate','2026-06-01');localStorage.setItem('h_s',{json.dumps(json.dumps(state))})}})()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        st = {'beikostReady': True, 'momentsInit': True, 'safetyAck': True, 'bdayCeleb': True, 'momentsNotify': False,
              'beikost': {'tried': {'banane': '2026-06-18', 'avocado': '2026-06-20'}, 'reactions': {'avocado': {'note': 'Ausschlag', 'date': '2026-06-20'}}},
              'recipeBook': {'bratapfel-kleinkind': '2026-12-10T10:00:00.000Z'}}
        for W in (360, 375):
            # Geburt nach dem Termin (wie im Bericht): kein korrigiertes Alter
            ctx = await b.new_context(viewport={'width': W, 'height': 800}, is_mobile=True, has_touch=True, timezone_id='Europe/Berlin')
            await ctx.add_init_script(seed('2025-11-24', '2025-11-10', st))
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await pg.clock.install(time=NOW); await pg.goto(BASE); await pg.wait_for_timeout(1500)

            # 1. Sammlungskacheln: Größe und Titelhöhe bleiben beim Antippen gleich
            await pg.evaluate("goTab(2);setBeikostHubTab('recipes')"); await pg.wait_for_timeout(400)
            names = await pg.evaluate("[...document.querySelectorAll('.rf-coll')].map(e=>e.querySelector('.rf-coll-t').innerText)")
            bad = []
            for i, n in enumerate(names):
                await pg.evaluate("rfReset()"); await pg.wait_for_timeout(150)
                g = "(n=>{const e=[...document.querySelectorAll('.rf-coll')].find(x=>x.querySelector('.rf-coll-t').innerText===n);const r=e.getBoundingClientRect(),t=e.querySelector('.rf-coll-t').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height),Math.round(t.height),Math.round(t.width)]})"
                before = await pg.evaluate(g + f"({json.dumps(n)})")
                await pg.locator('.rf-coll', has_text=n).first.click(); await pg.wait_for_timeout(250)
                after = await pg.evaluate(g + f"({json.dumps(n)})")
                xi = await pg.evaluate("(()=>{const e=document.querySelector('.rf-coll.on');if(!e)return null;const k=e.querySelector('.rf-coll-ck');if(!k)return false;const a=k.getBoundingClientRect(),r=e.getBoundingClientRect(),row=e.parentElement.getBoundingClientRect();return a.top<r.top&&a.right>r.right&&a.top>=row.top-0.5})()")
                if before != after or xi is False:
                    bad.append((n, before, after, xi))
            ok(f'{W} A1 Sammlungskacheln: Titel bricht nicht um, Kachel wächst nicht, Haken über der Ecke sichtbar ({len(names)} Kacheln)', not bad, bad)
            await pg.evaluate("rfReset()")
            await pg.screenshot(path=out(f'reg24_kacheln_{W}.png'))

            # 2. Schlaf mit 55 Wochen: 2 Schläfchen, Wachphase etwa 3 Stunden 15 Minuten
            await pg.evaluate("goTab(1)"); await pg.wait_for_timeout(300)
            t = await pg.inner_text('#cnt-inner')
            ok(f'{W} B1 Schlaf ab 9 Monaten: 2 Schläfchen, längere Wachphase', '2 Schläfchen, dazwischen 3 bis 3,5 Stunden wach' in t and 'nach 3 bis 3,5 Stunden Wachzeit' in t, [l for l in t.split('\n') if 'Schläfchen' in l][:3])

            # 3. Alter einheitlich: Eure Reise ohne Name und Alter, korrigiert nur bei Frühgeburt
            await pg.evaluate("goTab(3)"); await pg.wait_for_timeout(300)
            hdr = await pg.evaluate("(()=>{const c=document.getElementById('jy-card');return c?c.querySelector('.ct').innerText:''})()")
            ok(f'{W} C1 Eure Reise ohne Name und Monate', 'Hanna' not in hdr and 'Monate' not in hdr and 'Phase' in hdr, hdr)
            badge = await pg.inner_text('#age-badge')
            await pg.evaluate("openSubPage('profile')"); await pg.wait_for_timeout(300)
            t = await pg.inner_text('#cnt-inner')
            ok(f'{W} C2 Geburt nach dem Termin: korrigiertes Alter gleich dem echten', badge.split(' ')[0] + ' Wochen' in t and t.count(badge.split(' ·')[0]) >= 2, [badge, [l for l in t.split('\n') if 'Wochen' in l]])

            # 4. Probiert wieder entfernen
            await pg.evaluate("goTab(2);setBeikostHubTab('foods');openPrepSheet('banane')"); await pg.wait_for_timeout(500)
            lbl = await pg.inner_text('#prep-tried-btn')
            ok(f'{W} D1 Knopf zeigt „Schon probiert“ ohne Haken', lbl.strip() == 'Schon probiert' and await pg.locator('#prep-tried-btn svg').count() == 0 and await pg.get_attribute('#prep-tried-btn','aria-pressed') == 'true', lbl)
            await pg.click('#prep-tried-btn'); await pg.wait_for_timeout(300)
            s = await pg.evaluate("JSON.parse(localStorage.getItem('h_s')).beikost.tried.banane")
            ok(f'{W} D2 Markierung entfernt, Knopf wieder „Als probiert markieren“', not s and (await pg.inner_text('#prep-tried-btn')).strip() == 'Als probiert markieren', s)
            ok(f'{W} D3 Hinweis mit „Rückgängig“', await pg.locator('.toast-undo').count() == 1)
            await pg.click('.toast-undo-btn'); await pg.wait_for_timeout(300)
            s = await pg.evaluate("JSON.parse(localStorage.getItem('h_s')).beikost.tried.banane")
            ok(f'{W} D4 Rückgängig stellt Datum wieder her', s == '2026-06-18', s)
            await pg.evaluate("closePrepSheet()"); await pg.wait_for_timeout(300)
            await pg.evaluate("openPrepSheet('avocado')"); await pg.wait_for_timeout(500)
            d = await pg.evaluate("document.getElementById('prep-tried-btn').disabled")
            ok(f'{W} D5 Mit eingetragener Reaktion bleibt es probiert', d)
            ok(f'{W} X keine JS-Fehler', not errs, errs)
            await ctx.close()
        await b.close()
    for s, n, i in R:
        print(f'{s}  {n}' + (f'   [{i}]' if s == 'FAIL' else ''))
    print(f"\n{sum(1 for r in R if r[0] == 'PASS')}/{len(R)} bestanden")

asyncio.run(main())
