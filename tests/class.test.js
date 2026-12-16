'use strict';
const test = require('node:test');
const assert = require('node:assert');
const C = require('../src/classcore.js');
global.window = {}; require('../src/packs.js');
const PACKS = window.BT.PACKS;
const math = PACKS[0], cyber = PACKS[1];
const CL = ['guessing', 'pretty sure', 'certain'];
const correctIdx = (q) => q.options.findIndex((o) => o.correct);
const receipt = (pack, pick, conf, extra) => ({ app: 'Backtrace', pack: pack.title, packId: pack.id, responses: pack.questions.map((q) => ({ q: q.id, choice: pick(q), confidence: CL[conf] })), ...extra });
const famIdx = (pack, fam) => (q) => { const i = q.options.findIndex((o) => o.m && pack.misconceptions[o.m].family === fam); return i >= 0 ? i : correctIdx(q); };

test('parseReceipts reads an array, one object, and objects pasted back to back', () => {
  const r = receipt(math, correctIdx, 2);
  assert.strictEqual(C.parseReceipts(JSON.stringify([r, r])).receipts.length, 2);
  assert.strictEqual(C.parseReceipts(JSON.stringify(r)).receipts.length, 1);
  const glued = C.parseReceipts(JSON.stringify(r, null, 2) + '\n\n' + JSON.stringify({ ...r, code: 'has } brace' }));
  assert.strictEqual(glued.receipts.length, 2); assert.deepStrictEqual(glued.errors, []);
  const bad = C.parseReceipts(JSON.stringify(r) + '{"app":"Other","responses":[]}');
  assert.strictEqual(bad.receipts.length, 1); assert.strictEqual(bad.errors.length, 1);
  assert.strictEqual(C.parseReceipts('').receipts.length, 0);
});

test('receipts are matched to their pack by id, falling back to title', () => {
  assert.strictEqual(C.packFor(PACKS, { packId: 'cyber' }), cyber);
  assert.strictEqual(C.packFor(PACKS, { pack: math.title }), math);
  assert.strictEqual(C.packFor(PACKS, { pack: 'Nope' }), null);
});

test('malformed responses are skipped, not trusted', () => {
  const r = receipt(math, correctIdx, 2);
  r.responses.push({ q: 'q1', choice: 99, confidence: 'certain' }, { q: 'zzz', choice: 0, confidence: 'certain' }, { q: 'q2', choice: 0, confidence: 'very' });
  const { skipped } = C.toAnswers(math, r);
  assert.strictEqual(skipped, 3);
});

test('a class where most hold whole-number thinking puts it first, with the right learners in group A', () => {
  const rs = [];
  for (let i = 0; i < 6; i++) rs.push(receipt(math, famIdx(math, 'wnb'), 2, { code: 'W' + i }));
  for (let i = 0; i < 4; i++) rs.push(receipt(math, correctIdx, 2, { code: 'C' + i }));
  const a = C.aggregate(math, rs);
  assert.strictEqual(a.reteach[0].id, 'wnb');
  assert.deepStrictEqual(a.reteach[0].held.sort(), ['W0', 'W1', 'W2', 'W3', 'W4', 'W5']);
  assert.deepStrictEqual(a.clear.sort(), ['C0', 'C1', 'C2', 'C3']);
  assert.strictEqual(a.simulated, false);
  assert.ok(a.overconfidence > 0.3);
});

test('a guess-heavy learner is sent to "check in person", not labelled', () => {
  const a = C.aggregate(math, [receipt(math, famIdx(math, 'wnb'), 0, { code: 'G' })]);
  assert.strictEqual(a.learners[0].kind, 'unsure');
  assert.deepStrictEqual(a.noPattern, ['G']);
  assert.strictEqual(a.reteach.length, 0);
});

test('a cyber learner who also misses unrelated questions is "unsure", not "likely"', () => {
  // badge answers on badge questions (pretty sure), but wrong on every control question too
  const pick = (q) => { const b = q.options.findIndex((o) => o.m && cyber.misconceptions[o.m].family === 'badge'); return b >= 0 ? b : (correctIdx(q) + 1) % q.options.length; };
  const a = C.aggregate(cyber, [receipt(cyber, pick, 1)]);
  assert.strictEqual(a.learners[0].kind, 'unsure');
});

test('simulated sample class is deterministic and flagged simulated', () => {
  const x = C.simulateClass(math, 24, 2026), y = C.simulateClass(math, 24, 2026);
  assert.deepStrictEqual(x, y);
  assert.ok(x.every((r) => r.simulated === true));
  const a = C.aggregate(math, x);
  assert.strictEqual(a.simulated, true);
  assert.strictEqual(a.reteach[0].id, 'wnb');
  assert.strictEqual(C.aggregate(cyber, C.simulateClass(cyber, 24, 2026)).reteach[0].id, 'badge');
});

test('a family only counts as "likely" when it takes clearly more misses than a random guesser would give it', () => {
  const base = C.baseRates(math);
  assert.ok(Math.abs(base.wnb - 16 / 35) < 1e-9 && Math.abs(base.lang - 6 / 35) < 1e-9);
  // pretty sure on every answer; 2 whole-number misses but 4 untagged misses: 33% share < 46% + 20%
  let w = 0, u = 0;
  const pick = (q) => {
    const t = q.options.findIndex((o) => o.m && math.misconceptions[o.m].family === 'wnb');
    if (t >= 0 && w < 2) { w++; return t; }
    const n = q.options.findIndex((o) => !o.correct && !o.m);
    if (n >= 0 && u < 4) { u++; return n; }
    return correctIdx(q);
  };
  const a = C.aggregate(math, [receipt(math, pick, 1)]);
  assert.strictEqual(a.learners[0].kind, 'unsure');
});

test('close call: when the top two ideas are within 2 learners, both are reported', () => {
  const rs = C.simulateClass(math, 24, 2026);
  const a = C.aggregate(math, rs);
  if (a.reteach.length >= 2) {
    const gap = (a.reteach[0].held.length + a.reteach[0].likely.length) - (a.reteach[1].held.length + a.reteach[1].likely.length);
    assert.deepStrictEqual(a.closeCall, gap <= 2 ? [a.reteach[0].id, a.reteach[1].id] : null);
  }
  const tie = [];
  for (let i = 0; i < 3; i++) tie.push(receipt(math, famIdx(math, 'wnb'), 2, { code: 'W' + i }));
  for (let i = 0; i < 3; i++) tie.push(receipt(math, famIdx(math, 'lang'), 2, { code: 'L' + i }));
  assert.strictEqual(C.aggregate(math, tie).closeCall.length, 2);
});

test('narrow idea: one certain sign with the rest right counts as "likely" for the class tally only', () => {
  // q1 wrong (certain), everything else right
  const pick = (q) => (q.id === 'q1' ? q.options.findIndex((o) => o.m) : correctIdx(q));
  const r = receipt(math, pick, 2, { code: 'N' });
  const a = C.aggregate(math, [r]);
  assert.strictEqual(a.learners[0].kind, 'likely');
  assert.strictEqual(a.learners[0].oneSign, true);
  assert.deepStrictEqual(a.reteach[0].oneSign, ['N']);
  // the same single miss rated "pretty sure" stays a lead
  const b = C.aggregate(math, [receipt(math, pick, 1, { code: 'P' })]);
  assert.notStrictEqual(b.learners[0].kind, 'likely');
});
