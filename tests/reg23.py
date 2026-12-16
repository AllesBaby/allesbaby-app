import asyncio,json,datetime,re
from playwright.async_api import async_playwright
# Regression 2.29: geöffnetes Rezept mit Hinweisen, Familientipp, Zeiten, Startseite
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer import BASE, PUBLIC, out
R=[]
def ok(n,c,i=''): R.append(('PASS' if c else 'FAIL',n,i))
PG=json.load(open(str(PUBLIC/'prep_guide.json')))
REZ=json.load(open(str(PUBLIC/'rezepte.json')))
ALL={f['id']:True for f in PG['baseFoods']}
NOW=datetime.datetime(2026,12,15,10)
def seed(birth,state):
    return f"""(()=>{{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('babyName','Hanna');localStorage.setItem('birthDate','{birth}');localStorage.setItem('dueDate','{birth}');localStorage.setItem('h_init',new Date().toISOString());localStorage.setItem('h_statsConsent','no');localStorage.setItem('h_statsConsentAt',new Date().toISOString());localStorage.setItem('beikostStartDate','2026-06-01');localStorage.setItem('h_s',{json.dumps(json.dumps(state))})}})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        st={'beikostReady':True,'momentsInit':True,'safetyAck':True,'bdayCeleb':True,'momentsNotify':False,'beikost':{'tried':ALL,'reactions':{}}}
        ctx=await b.new_context(viewport={'width':360,'height':780},is_mobile=True,has_touch=True); await ctx.add_init_script(seed('2025-06-01',st))
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        await pg.clock.install(time=NOW); await pg.goto(BASE); await pg.wait_for_timeout(1500)
        await pg.click('#nb2'); await pg.wait_for_timeout(300)
        await pg.click('.bk-hub-tab:has-text("Rezepte")'); await pg.wait_for_timeout(400)
        ids=await pg.evaluate("[...document.querySelectorAll('#bk-recipe-list .rec-card')].map(e=>e.id.slice(4))")
        ok('A0 Liste zeigt Rezepte', len(ids)>150, len(ids))
        res=[]
        for rid in ids:
            await pg.evaluate(f"toggleRecipeExpand('{rid}')")
            res.append(await pg.evaluate(f"""(()=>{{const c=document.getElementById('rec-{rid}');const t=c.querySelector('.rec-total');const labs=[...c.querySelectorAll('.recipe-section-label')].map(e=>e.firstChild.textContent.trim());const care=labs.indexOf('Für Hanna beachten');let n=0;if(care>=0){{n=c.querySelectorAll('.recipe-section-label')[care].nextElementSibling.children.length}}const tl=labs.indexOf('Tipps und Varianten');const first=tl>=0?c.querySelectorAll('.recipe-section-label')[tl].nextElementSibling.firstElementChild.innerHTML:'';return {{id:'{rid}',total:t?t.innerText:'',care:n,first,salt:c.innerText.includes('mit Salz und Gewürzen abschmecken'),body:c.querySelector('.rec-body').innerText}}}})()"""))
        by={r['id']:r for r in REZ}
        bad_t=[x for x in res if '+' in x['total'] or 'NaN' in x['total'] or 'undefined' in x['total']]
        ok('B1 Zeiten ohne Plus und ohne Fehler', not bad_t, bad_t[:3])
        multi=[x for x in res if ' + ' in by[x['id']]['prepTime'] or 'inklusive' in by[x['id']]['prepTime']]
        ok('B2 Jede Zusatzzeit erscheint unter „Zubereitung“', all(x['total'] for x in multi), [x['id'] for x in multi if not x['total']][:3])
        single=[x for x in res if ' + ' not in by[x['id']]['prepTime'] and 'inklusive' not in by[x['id']]['prepTime']]
        ok('B3 Ohne Zusatzzeit keine doppelte Zeile', all(not x['total'] for x in single))
        samples={x['id']:x['total'] for x in res}
        ok('B4 Beispiel Stunden', samples.get('overnight-oats-baby-grundrezept','')!='' , samples.get('overnight-oats-baby-grundrezept'))
        wrong=[x['id'] for x in res if x['care']!=len(by[x['id']].get('sicherheit',[]))]
        ok('C1 „Für Hanna beachten“ zeigt alle Hinweise', not wrong, wrong[:3])
        fam=[x for x in res if by[x['id']].get('familienTipp')]
        ok('C2 Familientipp als erster Tipp', fam and all(x['first'].startswith('<b>So essen alle mit:</b>') for x in fam), [x['id'] for x in fam if not x['first'].startswith('<b>')][:3])
        ok('C3 Allgemeiner Salzsatz kommt nicht mehr vor', not any(x['salt'] for x in res))
        ok('C4 Kein „Tipps & Varianten“ mit Und-Zeichen mehr', not any('Tipps & Varianten' in x['body'] for x in res))
        ok('X keine JS-Fehler', not errs, errs)
        # 2.30
        rid0=ids[0]
        await pg.evaluate(f"toggleRecipeExpand('{rid0}')")
        amt=await pg.evaluate("""[...document.querySelectorAll('.ing-amt')].map(a=>{const r=document.createRange();r.selectNodeContents(a);return Math.round(r.getBoundingClientRect().height)})""")
        ok('F1 Mengen einzeilig, Zusatz grau bei der Zutat', amt and max(amt)<=22, max(amt) if amt else None)
        gap=await pg.evaluate(f"""(()=>{{const c=document.getElementById('rec-{rid0}'),x=c.querySelector('.rec-endbox'),prev=x.previousElementSibling,next=x.nextElementSibling;const tb=e=>{{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()}};const pb=tb([...prev.querySelectorAll('li')].pop()||prev).bottom;const btn=x.querySelector('.rec-cook-btn').getBoundingClientRect();const bt=tb([...x.querySelectorAll('.rec-book span')].pop());return [Math.round(btn.top-pb),next?Math.round(tb(next.firstChild).top-bt.bottom):Math.round(btn.top-pb),getComputedStyle(x).backgroundImage]}})()""")
        ok('F2 Abschluss ohne Fläche, oben und unten gleich viel Luft', abs(gap[0]-gap[1])<=2 and gap[2]=='none', gap)
        await pg.evaluate("document.getElementById('cnt').scrollTop=0")
        h=await pg.evaluate("Math.round(document.getElementById('bk-recipe-search').getBoundingClientRect().height)")
        ok('F3 Suchfeld 44 Pixel mit Lupe', h==44 and await pg.locator('.bk-search-ic').count()==1, h)
        await pg.evaluate("openFilterSheet()"); await pg.wait_for_timeout(400)
        t=await pg.evaluate("[...document.querySelectorAll('.rf-sec')].map(s=>[s.querySelector('.rf-sec-t').innerText,[...s.querySelectorAll('.rf-chip span:first-of-type')].map(x=>x.innerText)])")
        ohne=[x for x in t if x[0].lower()=='ohne']
        ok('F4 Filter: „Ohne“ mit Ei, Milch, Gluten, Nüsse', ohne and not any(c.lower().startswith('ohne') for c in ohne[0][1]), t[:1])
        await pg.evaluate("document.querySelector('#modal .modal-box').scrollTop=300;closeModal()"); await pg.wait_for_timeout(400)
        await pg.evaluate("openFilterSheet()"); await pg.wait_for_timeout(400)
        ok('F5 Filterblatt beginnt immer oben', await pg.evaluate("document.querySelector('#modal .modal-box').scrollTop")==0)
        await pg.evaluate("closeModal()"); await pg.wait_for_timeout(300)
        # Startseite: kompakte Vorschläge
        await pg.click('#nb0'); await pg.wait_for_timeout(400)
        c=pg.locator('.rec-card-compact').first
        if await c.count():
            await c.locator('.rec-hdr').click(); await pg.wait_for_timeout(300)
            c=pg.locator('.rec-card-compact').first
            info=await c.evaluate("e=>({book:e.querySelectorAll('.rec-book').length,sim:e.querySelectorAll('.rt-chip').length,btn:e.querySelectorAll('.rec-cook-btn').length,tbl:e.querySelectorAll('.ing-row').length})")
            ok('D1 Startseite: Tabelle und Knopf, ohne Kochbuch und Chips', info['btn']==1 and info['tbl']>0 and info['book']==0 and info['sim']==0, info)
        ow=await pg.evaluate("[document.documentElement.scrollWidth,innerWidth]")
        ok('E1 360 Pixel ohne Querscrollen', ow[0]<=ow[1], ow)
        await b.close()
    for s,n,i in R: print(f'{s}  {n}'+(f'   [{i}]' if s=='FAIL' else ''))
    print(f"\n{sum(1 for r in R if r[0]=='PASS')}/{len(R)} bestanden")
asyncio.run(main())
