import asyncio,json,datetime,re
from playwright.async_api import async_playwright
# Regression 2.24: Spielideen als runde Sache
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer import BASE, PUBLIC, out
R=[]
def ok(n,c,i=''): R.append(('PASS' if c else 'FAIL',n,i))
def seed(birth,state):
    return f"""(()=>{{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('babyName','Hanna');localStorage.setItem('birthDate','{birth}');localStorage.setItem('dueDate','{birth}');localStorage.setItem('h_init',new Date().toISOString());localStorage.setItem('h_statsConsent','no');localStorage.setItem('h_statsConsentAt',new Date().toISOString());localStorage.setItem('beikostStartDate','2026-09-01');localStorage.setItem('h_s',{json.dumps(json.dumps(state))})}})()"""
BAD=re.compile(r'\b[A-ZÄÖÜ][a-zäöüß]+-[A-ZÄÖÜa-zäöüß]')
ALLOWED={'Schwarz-Weiß','Silben-Ping'}
NOW=datetime.datetime(2026,12,14,10)
async def open_ideas(pg):
    await pg.click('#nb3'); await pg.click('.bk-hub-tab:has-text("Spielideen")'); await pg.wait_for_timeout(400)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        st={'beikostReady':True,'momentsInit':True,'safetyAck':True,'bdayCeleb':True,'momentsNotify':False,
            'evRanks':{'Tuch-Kuckuck':1},'ideaTried':{'Silbenpingpong':'2026-08-01','Wasserspaß zuhause':'2026-08-02'},'ideaFav':{'Wasserspaß zuhause':True}}
        ctx=await b.new_context(viewport={'width':375,'height':812},is_mobile=True,has_touch=True); await ctx.add_init_script(seed('2025-12-01',st))
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        await pg.clock.install(time=NOW); await pg.goto(BASE); await pg.wait_for_timeout(1500)
        s=await pg.evaluate("JSON.parse(localStorage.getItem('h_s'))")
        ok('M1 Umbenennung Silbenpingpong und Wasserspaß', 'Silben-Ping-Pong' in s['ideaTried'] and 'Becher in der Badewanne' in s['ideaTried'], s.get('ideaTried'))
        ok('M2 Alte Pfeil-Markierung macht nichts „ausprobiert“', 'Kuckuck mit dem Tuch' not in s['ideaTried'])
        await open_ideas(pg)
        t=await pg.inner_text('#cnt-inner')
        ok('A1 12 Monate: 14 Ideen, Zähler 0/14', len(await pg.query_selector_all('.idea-row'))==14 and '0/14' in t, t[:300])
        ok('A2 Keine Lieblinge, kein Herz', 'Lieblinge' not in t and await pg.evaluate("document.querySelectorAll('.idea-fav').length")==0)
        titles=await pg.evaluate("[...document.querySelectorAll('.idea-t')].map(e=>e.innerText)")
        hy=[x for x in BAD.findall(' '.join(titles)) if x not in ALLOWED]
        ok('A3 Titel ohne Bindestrich', not hy, hy)
        ok('A4 Neue Ideen da', all(x in titles for x in ['Was ist da?','Telefonieren','Puppe baden','Mit im Lernturm','Auf dem Spielplatz']), titles)
        sz=await pg.evaluate("(()=>{const r=e=>{const b=e.getBoundingClientRect();return[Math.round(b.width),Math.round(b.height)]};return{chk:r(document.querySelector('.idea-chk')),chip:document.querySelector('.idea-chip')?r(document.querySelector('.idea-chip')):null}})()")
        ok('A5 Tippfläche Kreis 44, keine Filterchips', sz['chk']==[44,44] and sz['chip'] is None, sz)
        first=titles[0]
        await pg.click('.idea-row >> nth=0 >> .idea-chk'); await pg.wait_for_timeout(400)
        t=await pg.inner_text('#cnt-inner')
        ok('B1 Abgehakt: Zähler steigt', '1/14' in t)
        st2=await pg.evaluate("(()=>{const r=document.querySelector('.idea-row');return[r.querySelector('.idea-t').innerText,r.classList.contains('done')]})()")
        ok('B2 Idee bleibt an ihrem Platz, grau', st2==[first,True], st2)
        ok('B3 Kein Hinweis, keine eigene Sektion', not await pg.is_visible('.toast-success') and 'Schon ausprobiert' not in t)
        await pg.screenshot(path=out('i_done_375.png'),full_page=False)
        cards=await pg.evaluate("[...document.querySelectorAll('.play-card')].map(c=>c.querySelector('.play-title').innerText)")
        ok('C1 Lieder und Spielzeug als eigene Karten', cards==['Lieder und Reime','Spielzeug für 12 bis 18 Monate'], cards)
        gap=await pg.evaluate("(()=>{const c=[...document.querySelectorAll('.play-card')];return Math.round(c[1].getBoundingClientRect().top-c[0].getBoundingClientRect().bottom)})()")
        ok('C2 Abstand zwischen den Karten 16', gap==16, gap)
        await pg.click('.play-head:has-text("Lieder")'); await pg.wait_for_timeout(300); t=await pg.inner_text('#cnt-inner')
        ok('D1 Lieder aufklappbar, ohne Bindestrich', 'Alle meine Entchen' in t and 'Kniereiter' in t.title() or 'KNIEREITER' in t.upper(), t[-400:])
        await pg.click('.play-head:has-text("Spielzeug")'); await pg.wait_for_timeout(300); t=await pg.inner_text('#cnt-inner')
        ok('D2 Spielzeug mit Erklärung und Tipp', 'Perlenlabyrinth:' in t and 'Aus dem Alltag' in t and 'Gut zu wissen:' in t)
        ok('D3 Reihenfolge: Spielideen vor Liedern', t.index('Spielideen für')<t.index('Lieder und Reime'))
        # Phase
        await pg.click('.bk-hub-tab:has-text("Phase")'); await pg.wait_for_timeout(300)
        btn=pg.locator('button:has-text("Alle 14 Spielideen ansehen")')
        ok('E1 Phase: Link auf alle Ideen', await btn.count()==1)
        await btn.click(); await pg.wait_for_timeout(400)
        ok('E2 Link öffnet Spielideen', await pg.evaluate("!!document.querySelector('.idea-card-v2')"))
        # Home
        await pg.click('#nb0'); await pg.wait_for_timeout(300)
        home=await pg.evaluate("document.querySelector('.phase-idea-title')?.innerText")
        tried=await pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('h_s')).ideaTried)")
        ok('F1 Idee für heute nicht ausprobiert', home and home not in tried, (home,tried))
        # Mehr > Spielideen (Unterseite)
        has_sub=await pg.evaluate("typeof window.openSub==='function'")
        ok('X keine JS-Fehler', not errs, errs)
        await ctx.close()
        # 7 Monate: 13 Ideen, 360 Pixel ohne Querscrollen
        ctx=await b.new_context(viewport={'width':360,'height':780},is_mobile=True,has_touch=True); await ctx.add_init_script(seed('2026-05-10',{'beikostReady':True,'momentsInit':True,'safetyAck':True,'momentsNotify':False}))
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        await pg.clock.install(time=NOW); await pg.goto(BASE); await pg.wait_for_timeout(1500)
        await open_ideas(pg); t=await pg.inner_text('#cnt-inner')
        ok('G1 7 Monate: 13 Ideen', '0/13' in t and 'Zusammen malen' in t and 'Becher in der Badewanne' in t, t[:200])
        ow=await pg.evaluate("[document.documentElement.scrollWidth,innerWidth]")
        ok('G3 360 Pixel: kein Querscrollen', ow[0]<=ow[1], ow)
        await pg.screenshot(path=out('i_list_360.png'))
        await pg.click('.play-head:has-text("Spielzeug")'); await pg.wait_for_timeout(300)
        ok('G2 Spielzeug 6 bis 9 Monate mit Klappenbuch', 'Klappenbuch:' in await pg.inner_text('#cnt-inner'))
        ok('X2 keine JS-Fehler', not errs, errs)
        # Geburtstagskarte: höchstens eine Woche nach dem Geburtstag
        for day,exp,lab in [(datetime.datetime(2026,12,6,10),True,'5 Tage danach sichtbar'),(datetime.datetime(2026,12,9,10),False,'8 Tage danach weg'),(datetime.datetime(2026,11,20,10),True,'11 Tage vorher sichtbar')]:
            c3=await b.new_context(viewport={'width':375,'height':812}); await c3.add_init_script(seed('2025-12-01',{'beikostReady':True,'momentsInit':True,'safetyAck':True,'bdayCeleb':True,'momentsNotify':False}))
            p3=await c3.new_page(); await p3.clock.install(time=day); await p3.goto(BASE); await p3.wait_for_timeout(1200)
            ok('H Geburtstagskarte '+lab, (await p3.evaluate("!!document.querySelector('.bday-card')"))==exp); await c3.close()
        await b.close()
    for s,n,i in R: print(f'{s}  {n}'+(f'   [{i}]' if s=='FAIL' else ''))
    print(f"\n{sum(1 for r in R if r[0]=='PASS')}/{len(R)} bestanden")
asyncio.run(main())
