import asyncio,json,datetime
from playwright.async_api import async_playwright
# Regression 2.28: ruhige Rezeptkarte, kurze Zeit, kein Springen
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer import BASE, PUBLIC, out
R=[]
def ok(n,c,i=''): R.append(('PASS' if c else 'FAIL',n,i))
PG=json.load(open(str(PUBLIC/'prep_guide.json')))
REZ=json.load(open(str(PUBLIC/'rezepte.json')))
REZ=REZ if isinstance(REZ,list) else REZ.get('recipes')
ALL={f['id']:True for f in PG['baseFoods']}
NOW=datetime.datetime(2026,12,15,10)
def seed(birth,state):
    return f"""(()=>{{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('babyName','Hanna');localStorage.setItem('birthDate','{birth}');localStorage.setItem('dueDate','{birth}');localStorage.setItem('h_init',new Date().toISOString());localStorage.setItem('h_statsConsent','no');localStorage.setItem('h_statsConsentAt',new Date().toISOString());localStorage.setItem('beikostStartDate','2026-06-01');localStorage.setItem('h_s',{json.dumps(json.dumps(state))})}})()"""
bake=[r for r in REZ if 'Backzeit' in (r.get('prepTime') or '') and r.get('ergibt')][0]
kid=[r for r in REZ if r.get('portionen') and not (r['portionen'].get('erwachsene') or 0)>=1]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        cooked={bake['id']:'2026-12-12'}
        if kid: cooked[kid[0]['id']]='2026-12-14'
        st={'beikostReady':True,'momentsInit':True,'safetyAck':True,'bdayCeleb':True,'momentsNotify':False,'beikost':{'tried':ALL,'reactions':{}},'recipesCooked':cooked,'recipeBook':{bake['id']:'2026-12-10T10:00:00.000Z'}}
        for W in (360,375):
            ctx=await b.new_context(viewport={'width':W,'height':800},is_mobile=True,has_touch=True); await ctx.add_init_script(seed('2025-12-01',st))
            pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
            await pg.clock.install(time=NOW); await pg.goto(BASE); await pg.wait_for_timeout(1500)
            await pg.click('#nb2'); await pg.wait_for_timeout(300)
            await pg.click('.bk-hub-tab:has-text("Rezepte")'); await pg.wait_for_timeout(400)
            # alle Zeiten in der Liste ohne Plus
            t=await pg.evaluate("[...document.querySelectorAll('.rec-hdr .recipe-status')].map(e=>e.innerText)")
            ok(f'{W} A1 Liste zeigt nur die aktive Zeit', t and all('+' not in x and 'Backzeit' not in x for x in t), [x for x in t if '+' in x][:3])
            pots=await pg.evaluate("""[...document.querySelectorAll('.rec-hdr .cooked-pot')].map(p=>{const s=p.parentElement,r=document.createRange();r.selectNodeContents(s.firstChild);const a=r.getBoundingClientRect(),q=p.getBoundingClientRect();return [Math.round(q.left-a.right),Math.round(Math.abs((q.top+q.bottom)/2-(a.top+a.bottom)/2))]})""")
            ok(f'{W} A2 Kochtopf direkt hinter der Zeit', pots and all(0<=d<=14 and v<=3 for d,v in pots), pots)
            sid=bake['id']
            card=pg.locator(f'#rec-{sid}')
            await card.scroll_into_view_if_needed()
            g=lambda: pg.evaluate(f"""(()=>{{const c=document.getElementById('rec-{sid}');const h=c.querySelector('.rec-hdr').getBoundingClientRect(),b=c.querySelector('.rec-badge-wrap').getBoundingClientRect(),p=c.querySelector('.rec-hdr .cooked-pot').getBoundingClientRect();return [Math.round(h.height),Math.round(b.top-h.top),Math.round(p.left),Math.round(p.top-h.top)]}})()""")
            before=await g()
            await card.locator('.rec-hdr').click(); await pg.wait_for_timeout(300)
            after=await g()
            ok(f'{W} B1 Öffnen: Kopf, Symbol und Kochtopf bleiben stehen', before==after, [before,after])
            top=await pg.evaluate(f"""(()=>{{const c=document.getElementById('rec-{sid}');const q=x=>{{const e=c.querySelector(x);return e?e.innerText:''}};return {{last:q('.rec-last'),total:q('.rec-total'),right:q('.rec-sec-r'),rows:c.querySelectorAll('.ing-row').length,care:[...c.querySelectorAll('.recipe-section-label')].map(e=>e.innerText),sticky:getComputedStyle(c.querySelector('.rec-end')).position,sim:[...c.querySelectorAll('.rt-chip')].map(e=>e.innerText),head:[...c.querySelectorAll('.rec-hdr .rc-tag')].map(e=>e.innerText)}}}})()""")
            ok(f'{W} B2 „Zuletzt gekocht am“ unter dem Knopf, kein fester Fuß', 'Zuletzt gekocht am 12. Dezember' in top['last'] and top['sticky']=='static', top)
            ok(f'{W} B3 Ganze Zeit unter „Zubereitung“', top['total'].startswith('Insgesamt') and 'Backzeit' in top['total'], top['total'])
            ok(f'{W} B4 Menge an der Überschrift, Zutaten als Tabelle', top['right']=='für '+bake['ergibt'] and top['rows']==len(bake['ingredients']), top)
            ok(f'{W} B6 Ähnliche Rezepte: höchstens 6, ohne Merkmal aus dem Kopf', 0<len(top['sim'])<=6 and not (set(top['sim'])&set(top['head'][1:])), top)
            ORD=['ZUTATEN','FÜR HANNA BEACHTEN','ZUBEREITUNG','TIPPS UND VARIANTEN','ÄHNLICHE REZEPTE FINDEN']
            heads=[h.split('\n')[0].upper() for h in top['care'] if h.split('\n')[0].upper() in ORD]
            ok(f'{W} B7 Reihenfolge der Abschnitte', heads==sorted(heads,key=ORD.index) and heads[0]=='ZUTATEN', heads)
            await pg.screenshot(path=out(f'v228_offen_{W}.png'))
            if kid:
                kidid=kid[0]['id']
                await pg.locator(f'#rec-{kidid}').scroll_into_view_if_needed(); await pg.locator(f'#rec-{kidid} .rec-hdr').click(); await pg.wait_for_timeout(300)
                pi=await pg.evaluate(f"(()=>{{const e=document.querySelector('#rec-{kidid} .rec-sec-r');return e?e.innerText:''}})()")
                ok(f'{W} B5 Kinderportion an der Überschrift', pi=='eine Kinderportion für Hanna', pi)
            # Sammlung: kein verzögertes Springen
            await pg.click('#nb2'); await pg.wait_for_timeout(300)
            await pg.evaluate("document.getElementById('cnt').scrollTop=0")
            pos=await pg.evaluate("""(()=>{openBookCollection();const c=document.getElementById('cnt');const a=c.scrollTop;return new Promise(r=>setTimeout(()=>r([a,c.scrollTop]),200))})()""")
            ok(f'{W} C1 Sammlung: Ansicht steht sofort, kein Nachrücken', pos[0]==pos[1], pos)
            # Zeit und Topf als erste Zeile über dem Titel
            order=await pg.evaluate("[...document.querySelectorAll('#bk-recipe-list .rec-hdr-text')].slice(0,20).every(t=>t.firstElementChild.classList.contains('rec-topline')&&t.children[1].classList.contains('rec-title'))")
            ok(f'{W} F1 Zeit und Topf stehen über dem Titel', order)
            xs=await pg.evaluate("(()=>{const c=document.getElementById('cnt').getBoundingClientRect().top;return [...document.querySelectorAll('#bk-recipe-list .rec-card')].slice(0,30).map(k=>{const p=k.querySelector('.rec-hdr .cooked-pot');return p?[Math.round(p.getBoundingClientRect().top-k.getBoundingClientRect().top)]:null}).filter(Boolean)})()")
            ok(f'{W} F2 Topf in jeder Karte gleich hoch, egal wie lang der Titel', len(set(x[0] for x in xs))==1, xs[:6])
            # Zuklappen weiter oben: angetippte Karte bleibt stehen
            await pg.click('#nb2'); await pg.evaluate("rfReset()"); await pg.wait_for_timeout(300)
            cards=await pg.evaluate("[...document.querySelectorAll('#bk-recipe-list .rec-card')].slice(0,6).map(e=>e.id)")
            await pg.locator('#'+cards[0]+' .rec-hdr').click(); await pg.wait_for_timeout(300)
            await pg.evaluate(f"(()=>{{const c=document.getElementById('cnt'),e=document.getElementById('{cards[1]}');c.scrollTop+=e.getBoundingClientRect().top-350}})()"); await pg.wait_for_timeout(300)
            tgt=pg.locator('#'+cards[1]+' .rec-hdr')
            t0=await tgt.evaluate("e=>Math.round(e.getBoundingClientRect().top)")
            await tgt.click(); await pg.wait_for_timeout(300)
            t1=await tgt.evaluate("e=>Math.round(e.getBoundingClientRect().top)")
            ok(f'{W} F3 Oben zuklappen: angetippte Karte bleibt stehen', abs(t1-t0)<=1, [t0,t1])
            await tgt.click(); await pg.wait_for_timeout(300)
            # Vorschlag A: Kachel bleibt in der Reihe
            await pg.click('#nb2'); await pg.wait_for_timeout(300)
            await pg.evaluate("rfReset()"); await pg.wait_for_timeout(200)
            await pg.evaluate("(()=>{const c=document.getElementById('cnt'),l=document.querySelector('.rf-colls-l');c.scrollTop=l.getBoundingClientRect().top-c.getBoundingClientRect().top+c.scrollTop-40})()"); await pg.wait_for_timeout(400)
            y0=await pg.evaluate("[Math.round(document.querySelector('.rf-colls').getBoundingClientRect().top),Math.round(document.querySelector('.rf-coll-book').getBoundingClientRect().left)]")
            await pg.locator('.rf-coll-book').click(); await pg.wait_for_timeout(300)
            y1=await pg.evaluate("[Math.round(document.querySelector('.rf-colls').getBoundingClientRect().top),Math.round(document.querySelector('.rf-coll-book').getBoundingClientRect().left)]")
            ok(f'{W} E1 Sammlung wählen: Reihe bleibt exakt stehen', y0==y1, [y0,y1])
            ok(f'{W} E2 Gewählte Kachel mit Rahmen und Haken, keine Pille', await pg.locator('.rf-coll-book.on .rf-coll-ck').count()==1 and await pg.locator('.rf-active-coll').count()==0 and await pg.locator('.rf-bar .link-btn').count()==0)
            ids=await pg.evaluate("[...document.querySelectorAll('#bk-recipe-list .rec-card')].map(e=>e.id.slice(4))")
            ok(f'{W} E3 Liste zeigt nur das Kochbuch', ids==[bake['id']], ids)
            await pg.locator('.rf-coll-book').click(); await pg.wait_for_timeout(300)
            ok(f'{W} E4 Erneutes Tippen schließt', await pg.locator('.rf-coll.on').count()==0 and len(await pg.evaluate("[...document.querySelectorAll('#bk-recipe-list .rec-card')]"))>1)
            await pg.locator('.rf-coll', has_text='Familienessen').click(); await pg.wait_for_timeout(300)
            vis=await pg.evaluate("(()=>{const t=document.querySelector('.rf-coll.on'),r=t.parentElement.getBoundingClientRect(),b=t.getBoundingClientRect();return [t.innerText.split('\\n')[0],b.left>=r.left-1&&b.right<=r.right+1]})()")
            ok(f'{W} E5 Familienessen gewählt und ganz sichtbar', vis[1] and 'Familienessen' in vis[0], vis)
            await pg.screenshot(path=out(f'v228_sammlung_{W}.png'))
            await pg.evaluate("rfReset()"); await pg.click('#nb0'); await pg.wait_for_timeout(300)
            await pg.evaluate("openSeasonCollection('weihnachten')"); await pg.wait_for_timeout(300)
            r2=await pg.evaluate("(()=>{const t=document.querySelector('.rf-coll.on');const c=document.getElementById('cnt').getBoundingClientRect();return t?[t.innerText.split('\\n')[0],Math.round(t.getBoundingClientRect().top-c.top)]:null})()")
            ok(f'{W} E6 Von Home: Weihnachten als gewählte Kachel oben im Blick', r2 and 'Weihnachten' in r2[0] and 0<=r2[1]<=200, r2)
            ow=await pg.evaluate("[document.documentElement.scrollWidth,innerWidth]")
            ok(f'{W} D1 ohne Querscrollen', ow[0]<=ow[1], ow)
            ok(f'{W} X keine JS-Fehler', not errs, errs)
            await ctx.close()
        await b.close()
    for s,n,i in R: print(f'{s}  {n}'+(f'   [{i}]' if s=='FAIL' else ''))
    print(f"\n{sum(1 for r in R if r[0]=='PASS')}/{len(R)} bestanden")
asyncio.run(main())
