"""Gallery screenshots at 3:2 (1500x1000). Usage: python tests/shots.py <base-url> <outdir>"""
import asyncio, os, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
def ic(q): return next(i for i, o in enumerate(q['options']) if o.get('correct'))
def im(q, ms):
    for m in ms:
        for i, o in enumerate(q['options']):
            if o.get('m') == m: return i
    return ic(q)
async def quiz(pg, pack, pick, stop=None):
    await pg.click(f'[data-pack="{pack}"]')
    qs = await pg.evaluate('window.BT.PACKS.find(p=>p.id===%r).questions' % pack)
    for i, q in enumerate(qs):
        await pg.click(f'.opt[data-idx="{pick(q)}"]')
        if stop == i: return
        await pg.click('.chip[data-conf="2"]'); await pg.wait_for_timeout(50)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        for (w, h, tag) in [(1500, 1000, 'd'), (390, 844, 'm')]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1 if w > 1000 else 2)
            pg = await ctx.new_page(); await pg.goto(BASE); await pg.wait_for_function('window.BT && window.BT.ready'); await pg.wait_for_timeout(2900)
            await pg.screenshot(path=f'{OUT}/{tag}1-home.png')
            await pg.evaluate('document.querySelector(".packs").scrollIntoView({block:"start"})'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/{tag}1b-packs.png')
            await pg.evaluate('window.scrollTo(0,0)')
            WNB = ['m_longer', 'm_bigden', 'm_digits', 'm_addparts', 'm_ops']
            await pg.click('[data-pack="numbers"]')
            qs = await pg.evaluate('window.BT.PACKS[0].questions')
            for i, q in enumerate(qs[:2]):
                await pg.click(f'.opt[data-idx="{im(q, WNB)}"]')
                if i == 1: break
                await pg.click('.chip[data-conf="2"]')
            await pg.click('.chip[data-conf="2"]')
            await pg.click(f'.opt[data-idx="{im(qs[2], WNB)}"]'); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'{OUT}/{tag}2-quiz.png')
            # finish
            await pg.click('.chip[data-conf="2"]')
            for q in qs[3:]:
                await pg.click(f'.opt[data-idx="{im(q, WNB)}"]'); await pg.click('.chip[data-conf="2"]'); await pg.wait_for_timeout(40)
            await pg.wait_for_selector('.rootcard'); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'{OUT}/{tag}3-result.png')
            await pg.evaluate('document.querySelector(".graph-wrap").scrollIntoView({block:"center"})'); await pg.wait_for_timeout(600)
            await pg.screenshot(path=f'{OUT}/{tag}4-graph.png')
            await pg.click('.tab[data-tab="score"]'); await pg.wait_for_timeout(400); await pg.screenshot(path=f'{OUT}/{tag}3b-score.png'); await pg.click('.tab[data-tab="bt"]')
            await pg.click('#start-repair'); await pg.wait_for_timeout(400); await pg.screenshot(path=f'{OUT}/{tag}5-repair1.png')
            await pg.click('#next-poke'); await pg.wait_for_selector('.widget'); await pg.wait_for_timeout(300)
            await pg.click('.wg-nl .btn') if await pg.locator('.wg-nl .btn').count() else None
            await pg.wait_for_timeout(900); await pg.screenshot(path=f'{OUT}/{tag}6-poke.png')
            await pg.click('#next-retest')
            await pg.click('.opt >> nth=0'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/{tag}7-retest.png')
            if tag == 'd':
                await pg.click('#brand')
                CY = ['m_padlock', 'm_shield', 'm_urgent', 'm_hashenc', 'm_complex']
                await quiz(pg, 'cyber', lambda q: im(q, CY))
                await pg.wait_for_selector('.rootcard'); await pg.wait_for_timeout(1500)
                await pg.screenshot(path=f'{OUT}/{tag}8-cyber.png')
                await pg.evaluate('document.querySelector(".graph-wrap").scrollIntoView({block:"center"})'); await pg.wait_for_timeout(600)
                await pg.screenshot(path=f'{OUT}/{tag}8b-cyber-graph.png')
                await pg.click('#start-repair')
                for _ in range(8):
                    await pg.click('#next-poke'); await pg.wait_for_selector('.widget'); await pg.wait_for_timeout(500)
                    if await pg.locator('.wg-hash').count():
                        await pg.fill('.wg-hash input', 'hunter2'); await pg.wait_for_timeout(500)
                        await pg.screenshot(path=f'{OUT}/{tag}9-hash.png'); 
                    if await pg.locator('.wg-guess').count():
                        await pg.locator('.wg-guess input[type=range]').nth(1).fill('5'); await pg.wait_for_timeout(300)
                        await pg.screenshot(path=f'{OUT}/{tag}9b-guess.png')
                    if await pg.locator('.wg-url').count():
                        for _i in range(3): await pg.click('.wg-url .btn')
                        await pg.wait_for_timeout(500); await pg.screenshot(path=f'{OUT}/{tag}9c-url.png')
                    await pg.click('#next-retest')
                    qd = await pg.evaluate('(t)=>{const m=Object.values(window.BT.PACKS[1].misconceptions).find(v=>v.name===t);return m.retest.options.findIndex(o=>o.correct)}', await pg.inner_text('.rtitle'))
                    await pg.click(f'.opt[data-idx="{qd}"]'); await pg.click('.chip[data-conf="2"]'); await pg.wait_for_selector('#repair-next'); 
                    if _ == 0: await pg.wait_for_timeout(200); await pg.screenshot(path=f'{OUT}/{tag}9d-repaired.png')
                    await pg.click('#repair-next'); await pg.wait_for_timeout(200)
                    if not await pg.locator('#next-poke').count(): break
                await pg.wait_for_timeout(1200); await pg.screenshot(path=f'{OUT}/{tag}9e-cyber-after.png', full_page=False)
            await ctx.close()
        await b.close()
asyncio.run(main())
