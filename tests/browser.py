"""End-to-end browser checks. Usage: python tests/browser.py <base-url>
Needs: pip install playwright, and a Chrome/Chromium (set CHROME=/path if not /usr/bin/google-chrome)."""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
fails, passes = [], 0
def check(cond, msg):
    global passes
    if cond: passes += 1
    else: fails.append(msg); print('FAIL', msg)

async def run_quiz(pg, pack, pick):
    """pick(i) -> 'right' | m-tag index; we choose by option text map."""
    await pg.click(f'[data-pack="{pack}"]')
    n = await pg.evaluate('window.BT.PACKS.find(p=>p.id===%r).questions.length' % pack)
    for i in range(n):
        q = await pg.evaluate('(([p,i])=>{const q=window.BT.PACKS.find(x=>x.id===p).questions[i];return q})', [pack, i])
        want = pick(i, q)
        await pg.click(f'.opt[data-idx="{want}"]')
        await pg.click('.chip[data-conf="2"]')
        await pg.wait_for_timeout(60)

def idx_correct(q): return next(i for i, o in enumerate(q['options']) if o.get('correct'))
def idx_m(q, ms):
    for m in ms:
        for i, o in enumerate(q['options']):
            if o.get('m') == m: return i
    return idx_correct(q)

EDGE_JS = '''(() => { const box = document.querySelector('.graph'); const nodes = [...box.querySelectorAll('.node')].map(n => ({id: n.dataset.id, x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight}));
  const bad = []; box.querySelectorAll('path.edge').forEach(p => { const L = p.getTotalLength(); for (let i = 3; i < L - 6; i += 3) { const pt = p.getPointAtLength(i); for (const n of nodes) { if (n.id === p.dataset.from || n.id === p.dataset.to) continue; if (pt.x > n.x - 1 && pt.x < n.x + n.w + 1 && pt.y > n.y - 1 && pt.y < n.y + n.h + 1) { bad.push(p.dataset.from + '->' + p.dataset.to + ' hits ' + n.id); break; } } } });
  return [...new Set(bad)]; })()'''
async def check_edges(pg, label):
    await pg.wait_for_selector('.node'); await pg.wait_for_timeout(700)
    bad = await pg.evaluate(EDGE_JS)
    check(not bad, f'{label}: no edge passes behind a node {bad}')
    ovf = await pg.evaluate('[...document.querySelectorAll(".graph .node")].filter(n=>[...n.children].some(c=>{const a=c.getBoundingClientRect(),b=n.getBoundingClientRect();return a.right>b.right+0.5||a.bottom>b.bottom+0.5||a.top<b.top-0.5||c.scrollWidth>c.clientWidth+1})).map(n=>n.dataset.id)')
    check(not ovf, f'{label}: no text overflows its node {ovf}')

async def scenario(browser, vw, label):
    ctx = await browser.new_context(viewport={'width': vw, 'height': 900 if vw > 600 else 780}, device_scale_factor=1)
    pg = await ctx.new_page()
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)))
    pg.on('requestfailed', lambda r: logs.append('REQFAIL ' + r.url))
    await pg.goto(BASE); await pg.wait_for_function('window.BT && window.BT.ready')
    check(await pg.locator('h1').count() == 1, f'{label}: one h1 on home')
    check(await pg.locator('.pack').count() == 2, f'{label}: two packs')
    sw = await pg.evaluate('document.documentElement.scrollWidth'); check(sw <= vw + 1, f'{label}: no horizontal overflow home ({sw}>{vw})')
    # math: whole-number-bias learner
    WNB = ['m_longer', 'm_bigden', 'm_digits', 'm_addparts', 'm_ops']
    await run_quiz(pg, 'numbers', lambda i, q: idx_m(q, WNB))
    await pg.wait_for_selector('.rootcard')
    t = await pg.inner_text('.rootcard')
    check('Whole-number thinking' in t, f'{label}: root cause names whole-number thinking')
    nw = await pg.evaluate('(()=>{const W=["m_longer","m_bigden","m_digits","m_addparts","m_ops"];return window.BT.PACKS[0].questions.filter(q=>q.options.some(o=>W.includes(o.m))).length})()')
    check(f'{nw} of your {nw}' in t, f'{label}: {nw} of {nw} explained ({t[:160]!r})')
    check('root cause found' in t.lower(), f'{label}: confirmed root cause for a certain, repeated pattern')
    sw = await pg.evaluate('document.documentElement.scrollWidth'); check(sw <= vw + 1, f'{label}: no overflow results ({sw})')
    await pg.wait_for_selector('.node'); await pg.wait_for_timeout(900)
    check(await pg.locator('.node').count() == 8, f'{label}: 8 graph nodes')
    check(await pg.locator('.node.root').count() >= 1, f'{label}: a root node is marked')
    # nodes don't overlap and are inside the box
    boxes = await pg.evaluate('[...document.querySelectorAll(".node")].map(n=>{const r=n.getBoundingClientRect();const g=document.querySelector(".graph").getBoundingClientRect();return [r.left-g.left,r.top-g.top,r.width,r.height,g.width,g.height]})')
    ok = all(b[0] >= -1 and b[0] + b[2] <= b[4] + 1 and b[1] >= -1 and b[1] + b[3] <= b[5] + 1 for b in boxes); check(ok, f'{label}: nodes inside graph box')
    ov = any(a is not b and not (a[0]+a[2] <= b[0]+1 or b[0]+b[2] <= a[0]+1 or a[1]+a[3] <= b[1]+1 or b[1]+b[3] <= a[1]+1) for a in boxes for b in boxes)
    check(not ov, f'{label}: nodes do not overlap')
    await check_edges(pg, f'{label} math')
    await pg.screenshot(path=f'/tmp/ct-{label}-results.png', full_page=True)
    await pg.click('.tab[data-tab="score"]'); check('/16' in await pg.inner_text('.scorecard'), f'{label}: score tab shows a score')
    await pg.click('.tab[data-tab="bt"]')
    # repair loop for all
    await pg.click('#start-repair')
    nrep = 0
    while await pg.locator('#next-poke').count():
        nrep += 1
        await pg.click('#next-poke')
        await pg.wait_for_selector('.widget')
        if nrep == 1: await pg.screenshot(path=f'/tmp/ct-{label}-widget.png')
        await pg.click('#next-retest')
        qd = await pg.evaluate('(()=>{const m=window.BT.PACKS[0].misconceptions;return Object.fromEntries(Object.entries(m).map(([k,v])=>[k,v.retest.options.findIndex(o=>o.correct)]))})()')
        title = await pg.inner_text('.rtitle')
        mid = await pg.evaluate('(t)=>Object.entries(window.BT.PACKS[0].misconceptions).find(([k,v])=>v.name===t)[0]', title)
        # first repair: answer wrong first to test the retry branch
        if nrep == 1:
            wrong = await pg.evaluate('(m)=>window.BT.PACKS[0].misconceptions[m].retest.options.findIndex(o=>!o.correct)', mid)
            await pg.click(f'.opt[data-idx="{wrong}"]'); await pg.click('.chip[data-conf="2"]')
            await pg.wait_for_selector('#retest-result'); check('not yet' in (await pg.inner_text('#retest-result')).lower(), f'{label}: wrong retest says not yet')
            await pg.click('text=Poke the demo again'); await pg.click('#next-retest')
        await pg.click(f'.opt[data-idx="{qd[mid]}"]'); await pg.click('.chip[data-conf="2"]')
        await pg.wait_for_selector('#repair-next'); await pg.click('#repair-next')
        await pg.wait_for_timeout(100)
    check(nrep == 5, f'{label}: five repairs ran (got {nrep})')
    await pg.wait_for_selector('.rootcard'); await pg.wait_for_timeout(1000)
    check(await pg.locator('.node.repaired').count() >= 4, f'{label}: repaired nodes appear')
    check('repaired' in (await pg.inner_text('.mlist')).lower(), f'{label}: misconceptions marked repaired')
    check(await pg.locator('#start-repair').count() == 0, f'{label}: no repair CTA left')
    await pg.screenshot(path=f'/tmp/ct-{label}-after.png', full_page=True)
    # receipt
    await pg.click('text=Learning receipt'); await pg.wait_for_selector('#receipt-text')
    rt = await pg.inner_text('#receipt-text'); check('repaired and re-tested' in rt and '@' not in rt, f'{label}: receipt ok, no email')
    async with pg.expect_download() as dl: await pg.click('text=Download JSON')
    rjson = open(await (await dl.value).path()).read()
    check('"packId": "numbers"' in rjson, f'{label}: receipt JSON carries the pack id')
    check(await pg.locator('#to-class').count() == 1, f'{label}: receipt links to the class view')
    # persistence
    await pg.reload(); await pg.wait_for_function('window.BT && window.BT.ready')
    check(await pg.locator('text=See my last result').count() == 1, f'{label}: result persisted after reload')
    await pg.click('text=See my last result'); await pg.wait_for_selector('.rootcard')
    # cyber quiz with perfect run -> no wrong ideas
    await pg.click('#brand')
    await run_quiz(pg, 'cyber', lambda i, q: idx_correct(q))
    await pg.wait_for_selector('.rootcard'); check('No wrong ideas found' in await pg.inner_text('.rootcard'), f'{label}: perfect cyber run')
    await pg.click('#brand')
    await run_quiz(pg, 'cyber', lambda i, q: idx_m(q, ['m_padlock', 'm_shield', 'm_urgent', 'm_lookalike', 'm_complex']))
    await pg.wait_for_selector('.rootcard'); await pg.wait_for_timeout(900)
    check('Badge thinking' in await pg.inner_text('.rootcard'), f'{label}: cyber badge thinking found')
    await check_edges(pg, f'{label} cyber')
    await pg.screenshot(path=f'/tmp/ct-{label}-cyber.png', full_page=True)
    await pg.click('.node.root >> nth=0'); check(await pg.locator('.detail .evid li').count() >= 1, f'{label}: node detail shows evidence')
    # widgets in cyber repair
    await pg.click('#start-repair')
    seen = set()
    for _ in range(8):
        if not await pg.locator('#next-poke').count(): break
        await pg.click('#next-poke'); await pg.wait_for_selector('.widget')
        cls = await pg.evaluate('document.querySelector(".widget > div").className'); seen.add(cls)
        check(await pg.locator('.sources a[href^="https://"]').count() >= 1, f'{label}: repair card lists https sources')
        if await pg.locator('.wg-dom').count():
            await pg.fill('.wg-dom input', 'https://login.shop.example/signin'); await pg.wait_for_timeout(100)
            check('shop.example' in await pg.inner_text('.wg-dom .wg-big'), f'{label}: domain reader finds the real domain')
        for b in await pg.locator('.widget button.btn').all():
            for _i in range(5):
                if await b.is_visible(): await b.click()
        if await pg.locator('.widget input[type=range]').count(): await pg.locator('.widget input[type=range]').first.fill('6')
        if await pg.locator('.wg-hash').count():
            await pg.wait_for_timeout(300); check(len(await pg.inner_text('.wg-hash .hex >> nth=0')) == 64, f'{label}: hash demo prints 64 hex')
        await pg.click('#next-retest')
        qd = await pg.evaluate('(t)=>{const m=Object.values(window.BT.PACKS[1].misconceptions).find(v=>v.name===t);return m.retest.options.findIndex(o=>o.correct)}', await pg.inner_text('.rtitle'))
        await pg.click(f'.opt[data-idx="{qd}"]'); await pg.click('.chip[data-conf="2"]'); await pg.wait_for_selector('#repair-next'); await pg.click('#repair-next')
    check(len(seen) >= 3, f'{label}: several widget kinds exercised {seen}')
    # keyboard: 1 picks first option, 2 = pretty sure
    await pg.click('#brand'); await pg.click('[data-pack="numbers"]'); await pg.keyboard.press('1'); await pg.keyboard.press('2')
    check('question 2 of 16' in (await pg.inner_text('.eyebrow')).lower(), f'{label}: keyboard answers a question')
    # evidence page
    await pg.goto(BASE + 'evidence.html'); await pg.wait_for_selector('table')
    check(await pg.locator('h1').count() == 1 and await pg.locator('table').count() == 6, f'{label}: evidence page renders its tables')
    sw = await pg.evaluate('document.documentElement.scrollWidth'); check(sw <= vw + 1, f'{label}: no horizontal overflow on evidence page ({sw})')
    bad = await pg.evaluate('[...document.querySelectorAll("main i")].filter(e=>e.getBoundingClientRect().height>12).length'); check(bad == 0, f'{label}: no <i> inside evidence copy picks up bar-chart styling')
    check('has not been done' in (await pg.inner_text('main')).lower() or 'planned, not done' in (await pg.inner_text('main')).lower(), f'{label}: evidence page says the pilot is not done')
    # class view: simulated sample, both packs, then a real downloaded receipt pasted with a hostile code label
    await pg.goto(BASE + 'class.html'); await pg.wait_for_function('window.BT && window.BT.classReady')
    check(await pg.locator('h1').count() == 1, f'{label}: class view has one h1')
    await pg.click('#sample'); await pg.wait_for_selector('#reteach-first')
    check(await pg.locator('#simflag').count() == 1 and 'SIMULATED' in await pg.inner_text('#simflag'), f'{label}: sample class is labelled simulated')
    check('Whole-number thinking' in await pg.inner_text('#reteach-first'), f'{label}: class view reteach-first on sample fractions class')
    check(await pg.locator('.plan > li').count() >= 1 and await pg.locator('.crow').count() == 8, f'{label}: reteach plan and concept map render')
    check('Gradebook view' in await pg.inner_text('#class-summary'), f'{label}: class summary text present')
    sw = await pg.evaluate('document.documentElement.scrollWidth'); check(sw <= vw + 1, f'{label}: no horizontal overflow on class view ({sw})')
    await pg.screenshot(path=f'/tmp/ct-{label}-class.png', full_page=True)
    await pg.click('[data-pack="cyber"]'); await pg.click('#sample'); await pg.wait_for_selector('#reteach-first')
    check('Badge thinking' in await pg.inner_text('#reteach-first'), f'{label}: class view reteach-first on sample cyber class')
    await pg.click('[data-pack="numbers"]')
    rj = json.loads(rjson); rj2 = dict(rj); rj2['code'] = '<img src=x onerror=window.__xss=2>'
    await pg.fill('#paste', json.dumps(rj) + '\n' + json.dumps(rj2) + '\n{"app":"Nope"}'); await pg.click('#read'); await pg.wait_for_selector('#reteach-first')
    check(await pg.locator('#simflag').count() == 0, f'{label}: real receipts are not labelled simulated')
    check(await pg.locator('#errors li').count() == 1, f'{label}: non-receipt reported, receipts still read')
    check(await pg.evaluate('window.__xss') is None and '<img' in await pg.inner_text('main'), f'{label}: receipt code label cannot inject markup')
    check(await pg.evaluate('window.BT.classState.n') == 2, f'{label}: two pasted receipts counted')
    await pg.goto(BASE); await pg.wait_for_function('window.BT && window.BT.ready')
    # custom pack + XSS
    await pg.click('#brand'); await pg.click('.custom summary')
    await pg.fill('#custom-json', '{bad'); await pg.click('#custom-go'); check(await pg.locator('.errs li').count() == 1, f'{label}: invalid JSON reported')
    await pg.evaluate("document.getElementById('custom-json').value=''")
    await pg.click('text=Insert template')
    tpl = await pg.input_value('#custom-json')
    d = json.loads(tpl); d['title'] = '<img src=x onerror=window.__xss=1>'; d['questions'][0]['prompt'] = '<script>window.__xss=1</script>Q?'
    await pg.fill('#custom-json', json.dumps(d)); await pg.click('#custom-go'); await pg.wait_for_selector('.qcard')
    check(await pg.evaluate('window.__xss') is None, f'{label}: pasted pack cannot inject script')
    check('<script>' in await pg.inner_text('.qprompt'), f'{label}: markup is shown as text')
    d['questions'][0]['options'] = [{'text': 'x'}]
    await pg.click('#brand'); await pg.click('.custom summary'); await pg.fill('#custom-json', json.dumps(d)); await pg.click('#custom-go'); check(await pg.locator('.errs li').count() >= 1, f'{label}: invalid pack rejected')
    await pg.screenshot(path=f'/tmp/ct-{label}-home.png', full_page=True)
    sw = await pg.evaluate('document.documentElement.scrollWidth'); check(sw <= vw + 1, f'{label}: no overflow at end')
    check(not logs, f'{label}: console clean {logs}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        for vw, label in [(1280, 'desktop'), (375, 'mobile'), (320, 'small')]: await scenario(b, vw, label)
        await b.close()
    print(f'passed {passes}, failed {len(fails)}')
    sys.exit(1 if fails else 0)
asyncio.run(main())
