/* SIMULATED evaluation of the class view. No real learners. Usage: node tests/sim-class.js [--write]
   Each simulated class has 24 learners: a planted share hold the pack's main idea family, some hold a second family,
   some are competent, some guess at random. We ask: does the class view put the planted family first, and are the
   learners it groups really the ones who hold it? Compared with the grouping a gradebook allows: "the lowest scorers". */
'use strict';
const fs = require('fs');
const C = require('../src/classcore.js');
global.window = {}; require('../src/packs.js');
const PACKS = window.BT.PACKS;
const CLASSES = 300, N = 24;
const SETTINGS = [
  ['Typical: 40% main idea, 15% second idea, 25% competent, 20% guessing', (f) => [[0.4, 'family', f[0]], [0.15, 'family', f[1]], [0.25, 'competent'], [0.2, 'guesser']]],
  ['Guess-heavy: 25% main idea, 10% second idea, 25% competent, 40% guessing', (f) => [[0.25, 'family', f[0]], [0.1, 'family', f[1]], [0.25, 'competent'], [0.4, 'guesser']]],
  ['Second idea is the bigger one: 15% main, 35% second, 30% competent, 20% guessing', (f) => [[0.15, 'family', f[0]], [0.35, 'family', f[1]], [0.3, 'competent'], [0.2, 'guesser']]]
];
const pct = (x) => (isNaN(x) ? 'n/a' : Math.round(x * 100) + '%');
const rows = [];
for (const pack of PACKS) {
  const fams = Object.keys(pack.families);
  for (const [name, mixFn] of SETTINGS) {
    let firstRight = 0, aTP = 0, aAll = 0, abTP = 0, abAll = 0, planted = 0, abHit = 0, gbTP = 0, gbAll = 0, guessers = 0, guessHeld = 0, guessLikely = 0;
    for (let c = 0; c < CLASSES; c++) {
      const rs = C.simulateClass(pack, N, 1000 * (c + 1) + fams.length, mixFn(fams));
      const a = C.aggregate(pack, rs);
      const counts = {}; rs.forEach((r) => { if (fams.includes(r.truth)) counts[r.truth] = (counts[r.truth] || 0) + 1; });
      const biggest = Object.entries(counts).sort((x, y) => y[1] - x[1])[0];
      if (biggest && a.reteach[0] && a.reteach[0].id === biggest[0]) firstRight++;
      const top = a.reteach[0]; if (!top) continue;
      const truthOf = Object.fromEntries(rs.map((r) => [r.code, r.truth]));
      top.held.forEach((l) => { aAll++; if (truthOf[l] === top.id) aTP++; });
      const ab = top.held.concat(top.likely);
      ab.forEach((l) => { abAll++; if (truthOf[l] === top.id) abTP++; });
      const hold = rs.filter((r) => r.truth === top.id); planted += hold.length; abHit += hold.filter((r) => ab.includes(r.code)).length;
      // gradebook grouping: the same number of learners, taken from the bottom of the score list
      const bottom = a.learners.slice().sort((x, y) => x.score - y.score).slice(0, ab.length).map((l) => l.label);
      bottom.forEach((l) => { gbAll++; if (truthOf[l] === top.id) gbTP++; });
      a.learners.forEach((l, i) => { if (rs[i].truth === 'guesser') { guessers++; if (l.kind === 'held') guessHeld++; if (l.kind === 'likely') guessLikely++; } });
    }
    rows.push([pack.title, name, pct(firstRight / CLASSES), pct(aTP / aAll), pct(abTP / abAll), pct(abHit / planted), pct(gbTP / gbAll), pct(guessHeld / guessers), pct(guessLikely / guessers)]);
  }
}
const head = ['Pack', 'Class make-up (SIMULATED)', 'Reteach-first is the biggest planted idea', 'Group A ("holds it") precision', 'Groups A+B precision', 'Groups A+B recall', 'Gradebook bottom-N precision', 'Guessers called "holds it"', 'Guessers called "likely"'];
const md = ['# Class view: simulated evaluation', '',
  `SIMULATED. ${CLASSES} generated classes of ${N} learners per row, seeded and deterministic (\`node tests/sim-class.js\`). The learners follow the same answer model the engine assumes, so this is an upper bound that checks the logic, not evidence about real classrooms.`, '',
  '"Gradebook bottom-N" takes the same number of learners as groups A+B, but picks the lowest scorers, which is the only grouping a score-only gradebook allows.', '',
  '| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|', ...rows.map((r) => '| ' + r.join(' | ') + ' |'), ''].join('\n');
console.log(md);
if (process.argv.includes('--write')) fs.writeFileSync(__dirname + '/../docs/class-sim-results.md', md);
