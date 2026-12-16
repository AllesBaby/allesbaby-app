import asyncio,datetime,json
from playwright.async_api import async_playwright
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer import BASE, PUBLIC, out
async def main():
    checks=[]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        # Onboarding (leerer Speicher)
        ctx=await b.new_context(viewport={'width':360,'height':740},is_mobile=True); pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:150]))
        await pg.goto(BASE); await pg.wait_for_timeout(1200); await pg.screenshot(path=out('sm_onb.png')); t=(await pg.inner_text('body'));checks.append(len(t)>20);print('onboarding visible text:',t[:80].replace('\n',' | '))
        await ctx.close()
        st={'beikostReady':True,'momentsInit':True,'safetyAck':True,'bdayCeleb':True,'momentsNotify':False}
        for W in (360,375):
            ctx=await b.new_context(viewport={'width':W,'height':780},is_mobile=True)
            await ctx.add_init_script("(()=>{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('babyName','Hanna');localStorage.setItem('birthDate','2025-12-15');localStorage.setItem('dueDate','2025-12-15');localStorage.setItem('h_init',new Date().toISOString());localStorage.setItem('h_statsConsent','no');localStorage.setItem('h_statsConsentAt',new Date().toISOString());localStorage.setItem('beikostStartDate','2026-06-15');localStorage.setItem('h_s',"+json.dumps(json.dumps(st))+")})()")
            pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)[:150]))
            await pg.clock.install(time=datetime.datetime(2026,12,3,10)); await pg.goto(BASE); await pg.wait_for_timeout(1500)
            for t in range(5):
                await pg.click(f'#nb{t}'); await pg.wait_for_timeout(400)
                gap=await pg.evaluate("(()=>Math.round(innerHeight-document.getElementById('nav').getBoundingClientRect().bottom))()")
                checks.append(gap==0)
                if gap: print(W,'tab',t,'gap',gap)
            await pg.click('#nb2'); await pg.wait_for_timeout(300); await pg.screenshot(path=out(f'sm_essen_{W}.png'))
            await pg.evaluate("openPrepSheet('kuerbis')"); await pg.wait_for_timeout(400); await pg.evaluate("closePrepSheet()")
            await pg.click('#nb4'); await pg.evaluate("openMehrSubPage('kita')"); await pg.wait_for_timeout(300); await pg.screenshot(path=out(f'sm_kita_{W}.png'))
            await pg.evaluate("openMehrSubPage('vorsorge')"); await pg.wait_for_timeout(300); await pg.evaluate("openVorsorge('u6')"); await pg.wait_for_timeout(300); await pg.screenshot(path=out(f'sm_vs_{W}.png'))
            await ctx.close()
        checks.append(not errs)
        print('errs',errs); await b.close()
        print(f"\n{sum(checks)}/{len(checks)} bestanden")
asyncio.run(main())
