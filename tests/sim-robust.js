'use strict';
/* Robustness check of the diagnosis engine on SIMULATED learners whose behaviour does NOT follow the model the engine assumes.
   Run: node tests/sim-robust.js [--write]
   The base simulation (tests/sim.js) generates learners from the same assumptions the engine uses, so it is an upper bound.
   Here the simulated learners break those assumptions in five ways. This is still simulation, not evidence about real students,
   but it shows how far the engine degrades when its assumptions are wrong. Seeds are fixed so results reproduce. */
const BT = require('../src/engine.js');
global.window = {}; require('../src/packs.js');
const PACKS = window.BT.PACKS;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pickConf = (r, d) => { const x = r(); return x < d[0] ? 0 : x < d[0] + d[1] ? 1 : 2; };
const CONF = { over: [0.02, 0.13, 0.85], normal: [0.1, 0.3, 0.6], under: [0.55, 0.35, 0.10] };

/* opts: pApply, confStyle, leak (chance the wrong answer is an untagged option), slipOther (chance of picking a wrong option tagged with a DIFFERENT idea),
   second: probability that a second, unrelated idea is also planted, careless (chance of a random answer on any question) */
function learner(pack, mid, r, o) {
  const ans = {};
  const seeded = [mid];
  if (o.second && r() < o.second) { const others = Object.keys(pack.misconceptions).filter((m) => m !== mid && pack.misconceptions[m].family !== pack.misconceptions[mid].family); seeded.push(others[Math.floor(r() * others.length)]); }
  for (const q of pack.questions) {
    const ci = q.options.findIndex((x) => x.correct);
    const trig = q.options.map((x, i) => (x.m && seeded.includes(x.m) ? i : -1)).filter((i) => i >= 0);
    const untagged = q.options.map((x, i) => (!x.correct && !x.m ? i : -1)).filter((i) => i >= 0);
    const otherTag = q.options.map((x, i) => (!x.correct && x.m && !seeded.includes(x.m) ? i : -1)).filter((i) => i >= 0);
    let choice, conf;
    if (o.careless && r() < o.careless) { choice = Math.floor(r() * q.options.length); conf = pickConf(r, [0.5, 0.35, 0.15]); }
    else if (trig.length && r() < (o.pApply ?? 0.85)) {
      const x = r();
      if (o.leak && untagged.length && x < o.leak) choice = untagged[Math.floor(r() * untagged.length)];
      else if (o.slipOther && otherTag.length && x < (o.leak || 0) + o.slipOther) choice = otherTag[Math.floor(r() * otherTag.length)];
      else choice = trig[Math.floor(r() * trig.length)];
      conf = pickConf(r, CONF[o.confStyle || 'normal']);
    } else if (r() < (trig.length ? 0.7 : 0.92)) { choice = ci; conf = pickConf(r, [0.1, 0.35, 0.55]); }
    else { const others = q.options.map((_, i) => i).filter((i) => i !== ci); choice = others[Math.floor(r() * others.length)]; conf = pickConf(r, [0.5, 0.35, 0.15]); }
    ans[q.id] = { choice, conf };
  }
  return ans;
}
const firstWrongTag = (pack, ans) => { for (const q of pack.questions) { const a = ans[q.id], x = q.options[a.choice]; if (!x.correct && x.m) return x.m; } return null; };

const SCEN = [
  ['Baseline: learner follows the engine\'s model', {}],
  ['Overconfident: wrong answers rated "certain" 85% of the time', { confStyle: 'over' }],
  ['Underconfident: wrong answers rated "guessing" 55% of the time', { confStyle: 'under' }],
  ['Leaky expression: 30% of the idea\'s wrong answers land on an untagged option', { leak: 0.3 }],
  ['Distractor pull: 25% of the idea\'s wrong answers land on an option tagged with a different idea', { slipOther: 0.25 }],
  ['Careless: 10% of all answers are random', { careless: 0.1 }],
  ['Two unrelated ideas, 40% of learners', { second: 0.4 }],
  ['Combined: underconfident + leaky + careless', { confStyle: 'under', leak: 0.3, careless: 0.1 }],
];
function wilson(k, n) { if (!n) return [0, 0]; const z = 1.96, p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - h) / d, (c + h) / d]; }
const pct = (x) => (100 * x).toFixed(0) + '%';
const out = ['| Pack | Scenario (simulated learners) | n | Top-1 = planted idea (95% CI) | Planted idea in top 2 | Root family correct | "First wrong answer" baseline | Planted idea labelled "held belief" |', '|---|---|---|---|---|---|---|---|'];
const fp = [];
for (const pack of PACKS) {
  const mids = Object.keys(pack.misconceptions);
  SCEN.forEach(([name, o], si) => {
    let n = 0, t1 = 0, t2 = 0, fam = 0, base = 0, firm = 0;
    mids.forEach((mid, k) => {
      const r = rng(4242 + k * 13 + si * 101);
      for (let i = 0; i < 500; i++) {
        const ans = learner(pack, mid, r, o), d = BT.diagnose(pack, ans);
        const sorted = Object.values(d.misconceptions).sort((a, b) => b.weight - a.weight);
        n++;
        if (sorted[0] && sorted[0].id === mid) t1++;
        if (sorted.slice(0, 2).some((m) => m.id === mid)) t2++;
        if (d.rootFamily && d.rootFamily.id === pack.misconceptions[mid].family) fam++;
        if (firstWrongTag(pack, ans) === mid) base++;
        if (d.misconceptions[mid] && d.misconceptions[mid].firm) firm++;
      }
    });
    const [lo, hi] = wilson(t1, n);
    out.push(`| ${pack.title} | ${name} | ${n} | **${pct(t1 / n)}** (${pct(lo)}-${pct(hi)}) | ${pct(t2 / n)} | ${pct(fam / n)} | ${pct(base / n)} | ${pct(firm / n)} |`);
  });
  // false positives under miscalibrated confidence: competent learners and guessers who over- or under-state confidence
  for (const style of ['normal', 'over']) {
    for (const [who, kind] of [['competent (90% right)', 'comp'], ['random guessers', 'guess']]) {
      const r = rng(99 + style.length); let n = 0, f = 0;
      for (let i = 0; i < 3000; i++) {
        const ans = {};
        for (const q of pack.questions) {
          const ci = q.options.findIndex((x) => x.correct);
          let choice, conf;
          if (kind === 'guess') { choice = Math.floor(r() * q.options.length); conf = pickConf(r, style === 'over' ? [0.1, 0.3, 0.6] : [0.6, 0.3, 0.1]); }
          else if (r() < 0.9) { choice = ci; conf = pickConf(r, [0.1, 0.35, 0.55]); }
          else { const oth = q.options.map((_, i) => i).filter((i) => i !== ci); choice = oth[Math.floor(r() * oth.length)]; conf = pickConf(r, style === 'over' ? [0.05, 0.25, 0.7] : [0.5, 0.35, 0.15]); }
          ans[q.id] = { choice, conf };
        }
        const d = BT.diagnose(pack, ans); n++;
        if (Object.values(d.misconceptions).some((m) => m.firm)) f++;
      }
      fp.push(`| ${pack.title} | ${who}, ${style === 'over' ? 'overconfident (60-70% of wrong answers rated certain)' : 'normal confidence'} | ${n} | **${pct(f / n)}** |`);
    }
  }
}
out.push('', '**False positives under miscalibrated confidence**: learners with no planted misconception who are wrongly labelled "held belief".', '', '| Pack | Learner | n | Wrongly labelled "held belief" |', '|---|---|---|---|', ...fp);
console.log(out.join('\n'));
if (process.argv.includes('--write')) require('fs').writeFileSync(__dirname + '/../docs/sim-robust-results.md', out.join('\n') + '\n');
