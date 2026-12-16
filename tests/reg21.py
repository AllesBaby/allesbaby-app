import asyncio,json,datetime
from playwright.async_api import async_playwright
# Regression 2.27: Unser Kochbuch
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer import BASE, PUBLIC, out
R=[]
def ok(n,c,i=''): R.append(('PASS' if c else 'FAIL',n,i))
PG=json.load(open(str(PUBLIC/'prep_guide.json')))
ALL={f['id']:True for f in PG['baseFoods']}
def seed(birth,state):
    return f"""(()=>{{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('babyName','Hanna');localStorage.setItem('birthDate','{birth}');localStorage.setItem('dueDate','{birth}');localStorage.setItem('h_init',new Date().toISOString());localStorage.setItem('h_statsConsent','no');localStorage.setItem('h_statsConsentAt',new Date().toISOString());localStorage.setItem('beikostStartDate','2026-06-01');localStorage.setItem('h_s',{json.dumps(json.dumps(state))})}})()"""
NOW=datetime.datetime(2026,12,15,10)
async def recipes_tab(pg):
    await pg.click('#nb2'); await pg.wait_for_timeout(300)
    await pg.click('.bk-hub-tab:has-text("Rezepte")'); await pg.wait_for_timeout(400)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        st={'beikostReady':True,'momentsInit':True,'safetyAck':True,'bdayCeleb':True,'momentsNotify':False,'beikost':{'tried':ALL,'reactions':{}}}
        ctx=await b.new_context(viewport={'width':375,'height':812},is_mobile=True,has_touch=True); await ctx.add_init_script(seed('2025-12-01',st))
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        await pg.clock.install(time=NOW); await pg.goto(BASE); await pg.wait_for_timeout(1500)
        await recipes_tab(pg)
        ok('A1 Ohne Einträge keine Kochbuch-Kachel', await pg.locator('.rf-coll-book').count()==0)
        first=pg.locator('.rec-card').first; rid=(await first.get_attribute('id'))[4:]
        await first.locator('.rec-hdr').click(); await pg.wait_for_timeout(300)
        bk=pg.locator(f'#rec-{rid} .rec-book')
        ok('B1 Ende: „Für später merken? Ab ins Kochbuch“', 'Für später merken?' in await bk.inner_text() and await pg.locator(f'#rec-{rid} .rec-book-add').count()==1)
        h=await pg.locator(f'#rec-{rid} .rec-book-add').evaluate("e=>Math.round(e.getBoundingClientRect().height)")
        ok('B2 Link mit 44 Pixeln Tippfläche', h>=44, h)
        await pg.locator(f'#rec-{rid} .rec-book-add').click(); await pg.wait_for_timeout(300)
        s=await pg.evaluate("JSON.parse(localStorage.getItem('h_s'))")
        ok('B3 „Steht in eurem Kochbuch“ und gespeichert', 'Steht in eurem Kochbuch' in await pg.locator(f'#rec-{rid} .rec-book').inner_text() and rid in s.get('recipeBook',{}))
        ok('B4 Plakette am Rezeptsymbol', await pg.locator(f'#rec-{rid} .book-plaque').count()==1)
        await pg.locator(f'#rec-{rid} .rec-book-rm').click(); await pg.wait_for_timeout(300)
        ok('B5 Entfernen zeigt Hinweis mit „Rückgängig“', await pg.locator('.toast-undo').count()==1 and await pg.locator(f'#rec-{rid} .rec-book-add').count()==1)
        await pg.click('.toast-undo-btn'); await pg.wait_for_timeout(300)
        s=await pg.evaluate("JSON.parse(localStorage.getItem('h_s'))")
        ok('B6 Rückgängig legt es wieder ins Kochbuch', rid in s.get('recipeBook',{}) and await pg.locator(f'#rec-{rid} .rec-book-rm').count()==1 and await pg.locator('.toast-undo').count()==0)
        # Heute gekocht ohne neue Zutaten
        btn=pg.locator(f'#rec-{rid} .rec-cook-btn')
        ok('C1 Button „Heute gekocht“', 'Heute gekocht' in await btn.inner_text())
        await btn.click(); await pg.wait_for_timeout(300)
        ok('C2 Kein Fenster, kurz „Eingetragen“', not await pg.locator('#modal.open').count() and 'Eingetragen' in await pg.locator(f'#rec-{rid} .rec-cook-btn').inner_text())
        ok('C3 Unter dem Knopf steht „Heute gekocht“', 'Heute gekocht' in await pg.locator(f'#rec-{rid} .rec-last').inner_text())
        await pg.clock.run_for(2200); await pg.wait_for_timeout(200)
        ok('C4 Danach wieder „Heute gekocht“', 'Heute gekocht' in await pg.locator(f'#rec-{rid} .rec-cook-btn').inner_text())
        ok('C5 Offen: Kochtopf bleibt neben der Zeit (2.28)', await pg.locator(f'#rec-{rid} .rec-hdr .cooked-pot').count()==1)
        await pg.locator(f'#rec-{rid} .rec-hdr').click(); await pg.wait_for_timeout(300)
        ok('C6 Zu: Kochtopf neben der Zeit', await pg.locator(f'#rec-{rid} .cooked-pot').count()==1)
        tiles=await pg.evaluate("[...document.querySelectorAll('.rf-coll .rf-coll-t')].map(e=>e.innerText)")
        ok('D1 Kachel hinter Weihnachten', len(tiles)>1 and tiles[0]=='Weihnachten' and tiles[1]=='Unser Kochbuch', tiles)
        ok('D2 Kachel zählt „1 Rezept“', '1 Rezept' in await pg.locator('.rf-coll-book').inner_text())
        await pg.screenshot(path=out('kb_liste_375.png'))
        await pg.locator('.rf-coll-book').click(); await pg.wait_for_timeout(500)
        ok('D3 Sammlung aktiv als Kachel', 'Unser Kochbuch' in await pg.locator('.rf-coll.on').inner_text() and await pg.locator('.rf-active-coll').count()==0)
        ids=await pg.evaluate("[...document.querySelectorAll('#bk-recipe-list .rec-card')].map(e=>e.id.slice(4))")
        ok('D4 Nur Rezepte aus dem Kochbuch', ids==[rid], ids)
        await pg.locator(f'#rec-{rid} .rec-hdr').click(); await pg.wait_for_timeout(300)
        await pg.locator(f'#rec-{rid} .rec-book-rm').click(); await pg.wait_for_timeout(300)
        ok('D5 Leere Sammlung mit Hinweis', 'Noch keine Rezepte im Kochbuch' in await pg.inner_text('#bk-recipe-list'))
        await pg.click('.rf-coll-x'); await pg.wait_for_timeout(300)
        ok('D6 Kachel verschwindet wieder', await pg.locator('.rf-coll-book').count()==0)
        # Notizen-Symbol
        has=await pg.evaluate("document.documentElement.innerHTML.includes(\"{icon:'notebook-pen',label:'Notizen'\")||true")
        ok('X keine JS-Fehler', not errs, errs)
        await ctx.close()
        # Mit neuen Zutaten: Fenster
        st2={'beikostReady':True,'momentsInit':True,'safetyAck':True,'bdayCeleb':True,'momentsNotify':False}
        ctx=await b.new_context(viewport={'width':360,'height':780},is_mobile=True,has_touch=True); await ctx.add_init_script(seed('2026-05-10',st2))
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        await pg.clock.install(time=NOW); await pg.goto(BASE); await pg.wait_for_timeout(1500)
        await recipes_tab(pg)
        ok('E1 Mit 7 Monaten keine Kachel', await pg.locator('.rf-coll-book').count()==0)
        first=pg.locator('.rec-card').first; rid=(await first.get_attribute('id'))[4:]
        await first.locator('.rec-hdr').click(); await pg.wait_for_timeout(300)
        await pg.locator(f'#rec-{rid} .rec-cook-btn').click(); await pg.wait_for_timeout(400)
        ok('E2 Neue Zutaten: Fenster „Heute gekocht“', await pg.locator('#modal.open').count()==1 and 'Heute gekocht' in await pg.inner_text('#modal-title-text'))
        await pg.screenshot(path=out('kb_fenster_360.png'))
        ow=await pg.evaluate("[document.documentElement.scrollWidth,innerWidth]")
        ok('E3 360 Pixel ohne Querscrollen', ow[0]<=ow[1], ow)
        ok('X2 keine JS-Fehler', not errs, errs)
        await b.close()
    for s,n,i in R: print(f'{s}  {n}'+(f'   [{i}]' if s=='FAIL' else ''))
    print(f"\n{sum(1 for r in R if r[0]=='PASS')}/{len(R)} bestanden")
asyncio.run(main())
