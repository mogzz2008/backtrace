'use strict';
const test = require('node:test');
const assert = require('node:assert');
const BT = require('../src/engine.js');
global.window = {}; require('../src/packs.js');
const PACKS = window.BT.PACKS;
const math = PACKS[0], cyber = PACKS[1];

// Build answers: pick option by predicate for every question
const answerAll = (pack, pick, conf) => Object.fromEntries(pack.questions.map((q) => [q.id, { choice: pick(q), conf: conf === undefined ? 2 : conf }]));
const correctIdx = (q) => q.options.findIndex((o) => o.correct);
const tagIdx = (m) => (q) => { const i = q.options.findIndex((o) => o.m === m); return i >= 0 ? i : correctIdx(q); };

test('every built-in pack validates', () => {
  PACKS.forEach((p) => assert.deepStrictEqual(BT.validatePack(p), [], p.id));
});
test('every question has exactly one correct option and correct options carry no tag', () => {
  PACKS.forEach((p) => [...p.questions, ...Object.values(p.misconceptions).map((m) => m.retest)].forEach((q) => {
    assert.strictEqual(q.options.filter((o) => o.correct).length, 1, q.prompt);
    q.options.forEach((o) => { if (o.correct) assert.ok(!o.m); });
  }));
});
test('every misconception is reachable by at least one question and has a re-test with its own tag', () => {
  PACKS.forEach((p) => Object.keys(p.misconceptions).forEach((mid) => {
    assert.ok(p.questions.some((q) => q.options.some((o) => o.m === mid)), mid + ' unreachable');
    assert.ok(p.misconceptions[mid].retest.options.some((o) => o.m === mid), mid + ' retest cannot detect it');
  }));
});
test('every concept is covered by a question; prerequisites are acyclic', () => {
  PACKS.forEach((p) => { p.concepts.forEach((c) => assert.ok(p.questions.some((q) => q.concept === c.id), c.id)); BT.topoOrder(p); });
});
test('arithmetic facts behind the math pack are right', () => {
  assert.ok(0.5 > 0.45 && 1 / 5 > 1 / 8 && 1 / 4 === 0.25 && 3 / 5 === 0.6);
  assert.ok(Math.abs(1 / 2 + 1 / 3 - 5 / 6) < 1e-12 && 1 / 4 + 1 / 4 === 0.5 && 8 * 0.5 < 8 && 6 / (1 / 2) === 12);
  assert.deepStrictEqual([0.6, 0.06, 0.66, 0.606].sort((a, b) => a - b), [0.06, 0.6, 0.606, 0.66]);
  assert.ok(2 / 3 + 2 / 3 === 4 / 3 || Math.abs(2 / 3 + 2 / 3 - 4 / 3) < 1e-12);
  assert.ok(0.2 * 0.5 < 0.2 && 0.3 > 0.25 && 1 / 10 < 1 / 3);
});
test('the guess-space claim in the Cyber pack holds', () => {
  assert.ok(Math.pow(7776, 5) > 1e19 && Math.pow(94, 4) < 1e8);
});
test('a perfect, confident run finds nothing to repair', () => {
  const r = BT.diagnose(math, answerAll(math, correctIdx));
  assert.strictEqual(r.correct, math.questions.length); assert.strictEqual(r.rootFamily, null);
  assert.deepStrictEqual(r.repairQueue, []);
  assert.ok(Object.values(r.concepts).every((c) => c.status === 'solid'));
});
test('guessed-correct answers are flagged shaky, not solid', () => {
  const r = BT.diagnose(math, answerAll(math, correctIdx, 0));
  assert.strictEqual(r.shakyQ.length, math.questions.length);
  assert.ok(Object.values(r.concepts).every((c) => c.status === 'shaky'));
});
test('whole-number-bias learner: one root family explains every miss', () => {
  const ids = ['m_longer', 'm_bigden', 'm_digits', 'm_addparts', 'm_ops'];
  const r = BT.diagnose(math, answerAll(math, (q) => { for (const m of ids) { const i = q.options.findIndex((o) => o.m === m); if (i >= 0) return i; } return correctIdx(q); }));
  assert.strictEqual(r.rootFamily.id, 'wnb');
  assert.strictEqual(r.explained, r.wrongQ.length);
  assert.strictEqual(r.correct, 2); // only the two place-value questions are untouched by whole-number thinking
});
test('score alone cannot tell two different learners apart, Backtrace can', () => {
  const a = BT.diagnose(math, answerAll(math, (q) => (['q2', 'q6'].includes(q.id) ? tagIdx('m_longer')(q) : correctIdx(q))));
  const b = BT.diagnose(math, answerAll(math, (q) => (['q7', 'q8'].includes(q.id) ? tagIdx('m_addparts')(q) : correctIdx(q))));
  assert.strictEqual(BT.plainScore(a), BT.plainScore(b));
  assert.deepStrictEqual(a.repairQueue, ['m_longer']);
  assert.deepStrictEqual(b.repairQueue, ['m_addparts']);
});
test('confidence separates a held belief from a guess', () => {
  const firm = BT.diagnose(math, { q2: { choice: 0, conf: 2 }, q6: { choice: 0, conf: 2 } });
  const guess = BT.diagnose(math, { q2: { choice: 0, conf: 0 }, q6: { choice: 0, conf: 0 } });
  assert.ok(firm.misconceptions.m_longer.firm); assert.ok(!guess.misconceptions.m_longer.firm);
  assert.strictEqual(firm.concepts.cmpdec.status, 'misconception');
  assert.strictEqual(guess.concepts.cmpdec.status, 'gap');
  assert.ok(firm.misconceptions.m_longer.weight > guess.misconceptions.m_longer.weight);
});
test('one confident miss is only a lead; the same idea on two questions is a held belief', () => {
  const one = BT.diagnose(math, { q2: { choice: 0, conf: 2 } });
  assert.ok(one.misconceptions.m_longer.lead && !one.misconceptions.m_longer.firm);
  const two = BT.diagnose(math, { q2: { choice: 0, conf: 2 }, q6: { choice: 0, conf: 2 } });
  assert.ok(!two.misconceptions.m_longer.lead && two.misconceptions.m_longer.firm);
  const mixed = BT.diagnose(math, { q2: { choice: 0, conf: 2 }, q6: { choice: 0, conf: 1 } });
  assert.ok(!mixed.misconceptions.m_longer.firm, 'a "pretty sure" miss keeps it wobbly');
});
test('evidence depth: every concept and every misconception is probed by at least two questions', () => {
  PACKS.forEach((p) => {
    p.concepts.forEach((c) => assert.ok(p.questions.filter((q) => q.concept === c.id).length >= 2, `${p.id}/${c.id}`));
    Object.keys(p.misconceptions).forEach((m) => assert.ok(p.questions.filter((q) => q.options.some((o) => o.m === m)).length >= 2, `${p.id}/${m}`));
  });
});
test('every misconception cites at least one https source (Cyber pack: NIST, CISA, OWASP, FBI, EFF, Mozilla)', () => {
  Object.entries(cyber.misconceptions).forEach(([id, m]) => { assert.ok(m.sources && m.sources.length >= 1, id); m.sources.forEach((x) => assert.ok(/^https:\/\//.test(x.url))); });
});
test('upstream trouble is the root; downstream trouble is a symptom', () => {
  const r = BT.diagnose(math, { q1: { choice: 0, conf: 2 }, q2: { choice: 0, conf: 2 } });
  assert.deepStrictEqual(r.rootConcepts, ['place']);
  assert.ok(r.concepts.cmpdec.downstream && !r.concepts.cmpdec.root);
});
test('repair queue starts with the earliest prerequisite problem', () => {
  const r = BT.diagnose(math, { q1: { choice: 0, conf: 2 }, q10: { choice: 0, conf: 2 }, q4: { choice: 0, conf: 2 } });
  assert.deepStrictEqual(r.repairQueue, ['m_place', 'm_bigden', 'm_ops']);
});
test('repairing a misconception turns its concept to repaired', () => {
  const ans = { q2: { choice: 0, conf: 2 } };
  const r = BT.diagnose(math, ans, ['m_longer']);
  assert.strictEqual(r.concepts.cmpdec.status, 'repaired');
});
test('cyber: badge thinking is found as the root family', () => {
  const r = BT.diagnose(cyber, answerAll(cyber, (q) => { for (const m of ['m_padlock', 'm_shield', 'm_urgent']) { const i = q.options.findIndex((o) => o.m === m); if (i >= 0) return i; } return correctIdx(q); }));
  assert.strictEqual(r.rootFamily.id, 'badge');
  assert.ok(r.rootFamily.qids.length >= 5);
});
test('validator rejects malformed packs', () => {
  assert.ok(BT.validatePack(null).length);
  const bad = JSON.parse(JSON.stringify(math)); bad.questions[0].options.forEach((o) => delete o.correct);
  assert.ok(BT.validatePack(bad).some((e) => /exactly one correct/.test(e)));
  const bad2 = JSON.parse(JSON.stringify(math)); bad2.concepts[0].prereqs = ['cmpdec'];
  assert.ok(BT.validatePack(bad2).some((e) => /cycle/.test(e)));
  const bad3 = JSON.parse(JSON.stringify(math)); bad3.questions[0].options[0].m = 'nope';
  assert.ok(BT.validatePack(bad3).some((e) => /unknown misconception/.test(e)));
  const bad4 = JSON.parse(JSON.stringify(math)); bad4.misconceptions.m_ops.widget = { type: 'script' };
  assert.ok(BT.validatePack(bad4).some((e) => /unknown widget/.test(e)));
});
test('a repeated certain tag is not a held belief when most wrong answers point elsewhere (scattered guessing)', () => {
  // same idea twice, both certain, but 6 other wrong answers spread elsewhere
  const ans = { q2: { choice: 0, conf: 2 }, q6: { choice: 0, conf: 2 } };
  for (const id of ['q1', 'q5', 'q11', 'q14', 'q7', 'q9']) {
    const q = math.questions.find((x) => x.id === id);
    const i = q.options.findIndex((o) => !o.correct);   // other misses, from other ideas or untagged
    ans[id] = { choice: i, conf: 2 };
  }
  const d = BT.diagnose(math, ans);
  assert.ok(!d.misconceptions.m_longer.firm, 'scattered pattern must not be labelled held belief');
  assert.ok(d.misconceptions.m_longer.scattered);
  assert.ok(d.misconceptions.m_longer.share < BT.CONCENTRATION_MIN);
  assert.ok(d.misconceptions.m_longer.familyShare < BT.FAMILY_CONCENTRATION_MIN);
  // a learner who shows several different whole-number ideas, all certain, and whose misses are all in that family, still gets the label
  const W = ['m_longer', 'm_bigden', 'm_digits', 'm_addparts', 'm_ops'];
  const fam = {};
  for (const q of math.questions) {
    let i = -1;
    for (const m of W) { const k = q.options.findIndex((o) => o.m === m); if (k >= 0) { i = k; break; } }
    fam[q.id] = { choice: i >= 0 ? i : q.options.findIndex((o) => o.correct), conf: 2 };
  }
  const df = BT.diagnose(math, fam);
  assert.ok(Object.values(df.misconceptions).some((m) => m.firm), 'family-wide certain pattern is a held belief');
  // the same two certain answers with no other misses stay a held belief
  const clean = BT.diagnose(math, { q2: { choice: 0, conf: 2 }, q6: { choice: 0, conf: 2 } });
  assert.ok(clean.misconceptions.m_longer.firm && !clean.misconceptions.m_longer.scattered);
});
