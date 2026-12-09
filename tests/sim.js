'use strict';
/* Simulated-learner evaluation of the diagnosis engine. Run: node tests/sim.js [--write]
   IMPORTANT: this measures whether the engine recovers misconceptions that were deliberately planted in synthetic learners.
   The synthetic learners follow the same model the engine assumes, so the numbers are an upper bound, not a claim about real students. */
const BT = require('../src/engine.js');
global.window = {}; require('../src/packs.js');
const PACKS = window.BT.PACKS;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pickConf = (r, d) => { const x = r(); return x < d[0] ? 0 : x < d[0] + d[1] ? 1 : 2; };

function learner(pack, seeded, pApply, r) {
  const ans = {};
  for (const q of pack.questions) {
    const trig = q.options.map((o, i) => (o.m && seeded.includes(o.m) ? i : -1)).filter((i) => i >= 0);
    const ci = q.options.findIndex((o) => o.correct);
    let choice, conf;
    if (trig.length && r() < pApply) { choice = trig[Math.floor(r() * trig.length)]; conf = pickConf(r, [0.1, 0.3, 0.6]); }
    else if (r() < (trig.length ? 0.7 : 0.92)) { choice = ci; conf = pickConf(r, [0.1, 0.35, 0.55]); }
    else { const others = q.options.map((_, i) => i).filter((i) => i !== ci); choice = others[Math.floor(r() * others.length)]; conf = pickConf(r, [0.5, 0.35, 0.15]); }
    ans[q.id] = { choice, conf };
  }
  return ans;
}
function guesser(pack, r) {
  const ans = {};
  for (const q of pack.questions) ans[q.id] = { choice: Math.floor(r() * q.options.length), conf: pickConf(r, [0.6, 0.3, 0.1]) };
  return ans;
}
const firstWrongTag = (pack, ans) => { for (const q of pack.questions) { const a = ans[q.id], o = q.options[a.choice]; if (!o.correct && o.m) return o.m; } return null; };

function run(N = 400) {
  const rows = [], md = [];
  for (const pack of PACKS) {
    const mids = Object.keys(pack.misconceptions);
    for (const pApply of [0.9, 0.75, 0.6]) {
      let n = 0, top1 = 0, fam = 0, base = 0, rootHit = 0;
      mids.forEach((mid, k) => {
        const r = rng(1000 + k * 7 + Math.round(pApply * 100));
        for (let i = 0; i < N; i++) {
          const ans = learner(pack, [mid], pApply, r);
          const d = BT.diagnose(pack, ans);
          if (!d.wrongQ.length || !d.rootFamily) continue;
          // only count learners whose planted idea actually showed up in at least one wrong answer
          if (!d.misconceptions[mid]) continue;
          n++;
          const top = Object.values(d.misconceptions).sort((a, b) => b.weight - a.weight)[0];
          if (top.id === mid) top1++;
          if (d.rootFamily.id === pack.misconceptions[mid].family) fam++;
          if (firstWrongTag(pack, ans) === mid) base++;
          const firstConcept = pack.questions.filter((q) => q.options.some((o) => o.m === mid)).map((q) => q.concept);
          if (d.repairQueue[0] === mid || d.rootConcepts.some((c) => firstConcept.includes(c))) rootHit++;
        }
      });
      rows.push({ pack: pack.title, kind: 'single planted idea', pApply, n, top1: top1 / n, fam: fam / n, base: base / n, root: rootHit / n });
    }
    // pairs
    let pn = 0, both = 0;
    const r = rng(77);
    for (let a = 0; a < mids.length; a++) for (let b = a + 1; b < mids.length; b++) for (let i = 0; i < 80; i++) {
      const d = BT.diagnose(pack, learner(pack, [mids[a], mids[b]], 0.9, r));
      if (!(d.misconceptions[mids[a]] && d.misconceptions[mids[b]])) continue;
      pn++;
      const top2 = Object.values(d.misconceptions).sort((x, y) => y.weight - x.weight).slice(0, 2).map((m) => m.id);
      if (top2.includes(mids[a]) && top2.includes(mids[b])) both++;
    }
    rows.push({ pack: pack.title, kind: 'two planted ideas, both recovered in top 2', pApply: 0.9, n: pn, top1: both / pn });
    // learners with NO planted misconception: how often does each rule wrongly report a held belief?
    for (const [label, gen] of [['random guessers', (r) => guesser(pack, r)], ['competent learners (90% right, rest are slips)', (r) => learner(pack, [], 0, r)]]) {
      const r2 = rng(5); const N2 = 3000; const c = { tag: 0, conf1: 0, two: 0, full: 0, root2: 0 };
      for (let i = 0; i < N2; i++) {
        const ans = gen(r2), d = BT.diagnose(pack, ans), ms = Object.values(d.misconceptions);
        if (ms.length) c.tag++;                                              // tag-only: any tagged wrong answer
        if (ms.some((m) => m.confs.some((x) => x === 2))) c.conf1++;         // + confidence only (the earlier rule)
        if (ms.some((m) => m.qids.length >= 2)) c.two++;                     // + two-question rule only
        if (ms.some((m) => m.firm)) c.full++;                                // full rule: two questions AND all rated certain
        if (d.rootFamily && d.rootFamily.qids.length >= 2) c.root2++;        // a root-cause card backed by 2+ questions
      }
      rows.push({ pack: pack.title, kind: 'false-positive', who: label, n: N2, tag: c.tag / N2, conf1: c.conf1 / N2, two: c.two / N2, full: c.full / N2, root2: c.root2 / N2 });
    }
    // recall of the "held belief" label when the idea really is planted (applied 90% of the time)
    { let n = 0, hit = 0; const r3 = rng(11);
      mids.forEach((mid) => { for (let i = 0; i < 300; i++) { const d = BT.diagnose(pack, learner(pack, [mid], 0.9, r3)); if (!d.misconceptions[mid]) continue; n++; if (d.misconceptions[mid].firm) hit++; } });
      rows.push({ pack: pack.title, kind: 'firm-recall', n, v: hit / n }); }
  }
  return rows;
}
const pct = (x) => (100 * x).toFixed(0) + '%';
const rows = run();
const out = ['| Pack | Simulated learners | Planted idea applied | n | Top-1 correct (Backtrace) | Root family correct | "First wrong answer" baseline | Right place to start |', '|---|---|---|---|---|---|---|---|'];
for (const r of rows.filter((x) => x.kind === 'single planted idea')) out.push(`| ${r.pack} | one planted idea | ${pct(r.pApply)} of the time | ${r.n} | **${pct(r.top1)}** | **${pct(r.fam)}** | ${pct(r.base)} | ${pct(r.root)} |`);
out.push('', '| Pack | Test | n | Result |', '|---|---|---|---|');
for (const r of rows.filter((x) => x.kind.startsWith('two'))) out.push(`| ${r.pack} | ${r.kind} (applied 90%) | ${r.n} | **${pct(r.top1)}** |`);
for (const r of rows.filter((x) => x.kind === 'firm-recall')) out.push(`| ${r.pack} | planted idea correctly labelled "held belief" (applied 90%) | ${r.n} | **${pct(r.v)}** |`);
out.push('', '**False positives**: learners with no planted misconception who are wrongly told they hold one. Each column adds a rule.', '', '| Pack | Learner | n | Any tagged wrong answer (tag-only) | + confidence only | + two-question rule only | **Full rule: 2+ questions, all rated certain**|', '|---|---|---|---|---|---|---|');
for (const r of rows.filter((x) => x.kind === 'false-positive')) out.push(`| ${r.pack} | ${r.who} | ${r.n} | ${pct(r.tag)} | ${pct(r.conf1)} | ${pct(r.two)} | **${pct(r.full)}** |`);
console.log(out.join('\n'));
if (process.argv.includes('--write')) require('fs').writeFileSync(__dirname + '/../docs/sim-results.md', out.join('\n') + '\n');
