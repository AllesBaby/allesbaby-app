import asyncio,json,datetime,re
from playwright.async_api import async_playwright
R=[]
def ok(n,c,i=''): R.append(('PASS' if c else 'FAIL',n,i))
def seed(birth,state,extra=''):
    return f"""(()=>{{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('babyName','Hanna');localStorage.setItem('birthDate','{birth}');localStorage.setItem('dueDate','{birth}');localStorage.setItem('babyPronoun','sie');localStorage.setItem('h_init',new Date().toISOString());localStorage.setItem('h_statsConsent','no');localStorage.setItem('h_statsConsentAt',new Date().toISOString());localStorage.setItem('h_s',{json.dumps(json.dumps(state))});{extra}}})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        tried={k:True for k in ['karotte','pastinake','apfel','banane','salz','rapsol','muskat','gemusebruhe','backpulver']}
        st={'beikostReady':True,'momentsInit':True,'safetyAck':True,'bdayCeleb':True,'momentsNotify':False,'beikost':{'tried':tried},'homeHidden':[]}
        ctx=await b.new_context(viewport={'width':375,'height':812},is_mobile=True,has_touch=True); await ctx.add_init_script(seed('2025-11-25',st,"localStorage.setItem('beikostStartDate','2026-05-25');"))
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        await pg.clock.install(time=datetime.datetime(2026,12,3,10)); await pg.goto('http://localhost:8765/'); await pg.wait_for_timeout(1500)
        a,c=await pg.evaluate("[__ab.triedIds().length,__ab.getTriedFoodCount()]")
        ok('T1 Geburtstag und Übersicht zählen gleich', a==c, (a,c))
        await pg.evaluate("openBirthdayCelebration()"); await pg.wait_for_timeout(400)
        bt=await pg.inner_text('#bday-overlay'); ok('T2 Feier zeigt dieselbe Zahl', f'{c}\nLebensmittel probiert' in bt, bt[:200])
        await pg.evaluate("closeBirthdayCelebration()")
        t=await pg.inner_text('#cnt-inner')
        ok('H1 Kein Einzeln-einführen-Tipp mit 12 Monaten', 'Eins nach dem anderen' not in t and 'einzeln einführen' not in t)
        ok('H2 Schreibweisen', 'Rezeptvorschläge' in t and 'Rezept-Vorschläge' not in t and 'Fest-Rezept' not in t, )
        gap=await pg.evaluate("(()=>{const c=[...document.querySelectorAll('.home-recipe-suggestions .rec-card')].map(e=>e.getBoundingClientRect());return c.length>1?Math.round(c[1].top-c[0].bottom):null})()")
        ok('H3 Abstand zwischen Rezeptkarten 16 Pixel', gap==16, gap)
        await pg.click('#nb4'); await pg.wait_for_timeout(200); ok('H4 Mehr: Kitaeingewöhnung', 'Kitaeingewöhnung' in await pg.inner_text('#cnt-inner'))
        # Suche wird von Sammlung überschrieben
        await pg.click('#nb2'); await pg.evaluate("setBeikostHubTab('recipes')"); await pg.wait_for_timeout(300)
        await pg.fill('#bk-recipe-search, input[type=search]','tofu'); await pg.wait_for_timeout(400)
        await pg.click('#nb0'); await pg.wait_for_timeout(300); await pg.evaluate("openFestCollection()"); await pg.wait_for_timeout(500)
        t=await pg.inner_text('#cnt-inner'); q=await pg.evaluate("JSON.parse(localStorage.getItem('h_s')).beikostRecipeQuery"); ok('S1 Festrezepte nach alter Suche: Ergebnisse statt 0', not re.search(r'(^|\n)0 Rezepte',t) and q=='', (q,re.findall(r'\d+ Rezepte[^\n]*',t)[:3]))
        # Spielideen
        await pg.click('#nb3'); await pg.click('.bk-hub-tab:has-text("Spielideen")'); await pg.wait_for_timeout(300)
        n0=await pg.evaluate("document.querySelectorAll('.idea-card').length"); third=await pg.evaluate("document.querySelectorAll('.idea-card')[2].querySelector('span').innerText")
        await pg.click('.idea-card >> nth=2 >> .ev-rank button >> nth=0'); await pg.wait_for_timeout(300)
        first=await pg.evaluate("document.querySelectorAll('.idea-card')[0].querySelector('span').innerText")
        ok('I1 Merken: nach oben, markiert, Hinweis', first==third and await pg.is_visible('.ev-rank button.on') and await pg.is_visible('.toast-success'), (first,third))
        await pg.click('.idea-card >> nth=1 >> .ev-rank button >> nth=1'); await pg.wait_for_timeout(300)
        ok('I2 Ausblenden sofort, mit „wieder zeigen“', await pg.evaluate("document.querySelectorAll('.idea-card').length")==n0-1 and 'ausgeblendete Idee wieder zeigen' in await pg.inner_text('#cnt-inner'))
        await pg.click('.link-btn:has-text("wieder zeigen")'); await pg.wait_for_timeout(300)
        ok('I3 Wieder zeigen', await pg.evaluate("document.querySelectorAll('.idea-card').length")==n0)
        # Schuhe: Karte ganz unten im Outfit Guide
        sk=await pg.evaluate("__ab.stepsKey()")
        await pg.evaluate(f"(()=>{{const s=JSON.parse(localStorage.getItem('h_s'));s.ms={{'{sk}':true}};s.msDate={{'{sk}':'2026-11-20'}};localStorage.setItem('h_s',JSON.stringify(s))}})()"); await pg.reload(); await pg.wait_for_timeout(1500)
        await pg.evaluate("openSubPage('outfit')"); await pg.wait_for_timeout(700)
        pos=await pg.evaluate("(()=>{const c=document.querySelector('.shoe-card');const f=document.querySelector('.outfit-footer-note');return c&&f?c.compareDocumentPosition(f)&4:null})()")
        ok('O1 Schuhkarte als eigene Karte ganz unten', await pg.is_visible('.shoe-card') and pos==4)
        await pg.evaluate("setOutfitScenario('drinnen')"); await pg.wait_for_timeout(300); ok('O2 Auch drinnen sichtbar, mit barfuß', 'barfuß' in await pg.inner_text('.shoe-card'))
        await pg.evaluate("document.getElementById('cnt').scrollTop=99999"); await pg.wait_for_timeout(300); await pg.screenshot(path='o_shoe.png')
        ok('X keine JS-Fehler', not errs, errs)
        await b.close()
    for s,n,i in R: print(f'{s}  {n}'+(f'   [{i}]' if s=='FAIL' else ''))
    print(f"\n{sum(1 for r in R if r[0]=='PASS')}/{len(R)} bestanden")
asyncio.run(main())
