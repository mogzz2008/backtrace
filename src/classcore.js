/* Backtrace class view: pure functions that turn learning receipts into a teacher's summary. No DOM, no network.
   A receipt is the JSON a learner downloads from their own result screen. It holds no name, email or account. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.BT = Object.assign(root.BT || {}, { classcore: factory(root.BT) });
})(typeof self !== 'undefined' ? self : this, function (BT) {
  'use strict';
  const CONF = { guessing: 0, 'pretty sure': 1, certain: 2 };
  const MAX_RECEIPTS = 200;
  const CHANCE_MARGIN = 0.2; // chosen on simulated classes (0.15-0.3 tried), see docs/class-sim-results.md
  const NARROW_MAX_QUESTIONS = 2;
  const CLOSE_MARGIN = 2; // top two ideas within 2 learners: show both, do not pretend the order is certain // "narrow" = the pack probes this idea on at most 2 questions // chosen on simulated classes (0.15-0.3 tried), see docs/class-sim-results.md

  /** Accepts a JSON array, one object, or several objects pasted one after another. Returns { receipts, errors }. */
  function parseReceipts(text) {
    const out = [], errors = [];
    const t = String(text || '').trim();
    if (!t) return { receipts: out, errors: ['Nothing pasted yet.'] };
    if (t.length > 2000000) return { receipts: out, errors: ['That is too much text (over 2 MB).'] };
    const chunks = [];
    try { const v = JSON.parse(t); (Array.isArray(v) ? v : [v]).forEach((x) => chunks.push(x)); }
    catch (e) {
      // split top-level objects by brace depth (strings respected)
      let depth = 0, start = -1, inStr = false, esc = false;
      for (let i = 0; i < t.length; i++) {
        const c = t[i];
        if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
        if (c === '"') inStr = true;
        else if (c === '{') { if (depth === 0) start = i; depth++; }
        else if (c === '}') { depth--; if (depth === 0 && start >= 0) { try { chunks.push(JSON.parse(t.slice(start, i + 1))); } catch (e2) { errors.push(`Receipt ${chunks.length + errors.length + 1} is not valid JSON.`); } start = -1; } }
      }
      if (!chunks.length && !errors.length) errors.push('Could not read any receipts. Paste the JSON file contents.');
    }
    chunks.slice(0, MAX_RECEIPTS).forEach((r, i) => {
      if (!r || typeof r !== 'object' || r.app !== 'Backtrace' || !Array.isArray(r.responses)) errors.push(`Item ${i + 1} is not a Backtrace receipt.`);
      else out.push(r);
    });
    if (chunks.length > MAX_RECEIPTS) errors.push(`Only the first ${MAX_RECEIPTS} receipts were read.`);
    return { receipts: out, errors };
  }

  function packFor(packs, r) { return packs.find((p) => p.id === r.packId) || packs.find((p) => p.title === r.pack) || null; }

  /** Rebuilds the answer map from a receipt's responses. Invalid rows are skipped and counted. */
  function toAnswers(pack, r) {
    const qs = Object.fromEntries(pack.questions.map((q) => [q.id, q]));
    const ans = {}; let skipped = 0;
    for (const x of r.responses || []) {
      const q = qs[x && x.q], conf = CONF[x && x.confidence];
      if (!q || !Number.isInteger(x.choice) || x.choice < 0 || x.choice >= q.options.length || conf == null) { skipped++; continue; }
      ans[q.id] = { choice: x.choice, conf };
    }
    return { ans, skipped };
  }

  /** Per-learner verdict, mirroring the learner's own result card, plus one extra caution for a class view:
      a pattern built mostly from guesses, or from certain answers scattered across many ideas, is "unsure", not "likely". */
  function verdict(d, ans) {
    if (!d.wrongQ.length) return { kind: 'clear', family: null };
    if (!d.rootFamily) return { kind: 'gaps', family: null };
    const f = d.rootFamily, ms = Object.values(d.misconceptions).filter((m) => m.family === f.id);
    if (ms.some((m) => m.firm)) return { kind: 'held', family: f.id };
    const sure = f.qids.filter((q) => ans && ans[q] && ans[q].conf >= 1).length;
    // Control questions: ones where this family offers no tempting wrong answer. Someone who holds the idea still gets
    // most of those right; someone guessing does not.
    const ctrl = (d.pack || []).filter((q) => ans && ans[q.id] && !q.options.some((o) => o.m && d.famOf[o.m] === f.id));
    const ctrlRight = ctrl.filter((q) => q.options[ans[q.id].choice].correct).length;
    const offTarget = ctrl.length >= 2 && ctrlRight * 2 < ctrl.length;
    // Above chance: a random guesser's misses land in a family at about the share of wrong options that family owns,
    // so a family only counts as "likely" when it takes clearly more of the learner's misses than that.
    const base = d.famBase ? d.famBase[f.id] || 0 : 0;
    const belowChance = f.qids.length / d.wrongQ.length < Math.min(0.95, base + CHANCE_MARGIN);
    if (ms.some((m) => m.scattered) || offTarget || belowChance || (f.qids.length >= 2 && sure * 2 < f.qids.length)) return { kind: 'unsure', family: f.id, offTarget };
    if (f.qids.length >= 2) return { kind: 'likely', family: f.id };
    return { kind: 'lead', family: f.id };
  }

  /** Share of all wrong options that each family owns: what a random guesser's misses look like. */
  function baseRates(pack) {
    const c = {}; let t = 0;
    pack.questions.forEach((q) => q.options.forEach((o) => { if (o.correct) return; t++; if (o.m) { const f = pack.misconceptions[o.m].family; c[f] = (c[f] || 0) + 1; } }));
    Object.keys(c).forEach((f) => { c[f] /= t; }); return c;
  }

  /** receipts must all be for the same pack. labels: optional learner labels (default "Learner 1..n" or receipt.code). */
  function aggregate(pack, receipts) {
    const n = receipts.length;
    const learners = [], famStats = {}, conceptStats = {}, qStats = {};
    let certainTotal = 0, certainWrong = 0, wrongTotal = 0, scoreSum = 0, skipped = 0;
    Object.keys(pack.families).forEach((id) => { famStats[id] = { id, held: [], likely: [], oneSign: [], unsure: [], lead: [], wrongAnswers: 0 }; });
    pack.concepts.forEach((c) => { conceptStats[c.id] = { id: c.id, misconception: 0, gap: 0, shaky: 0, solid: 0, repaired: 0, untested: 0 }; });
    pack.questions.forEach((q) => { qStats[q.id] = { id: q.id, prompt: q.prompt, wrong: 0, certainWrong: 0, tags: {} }; });
    const famBase = baseRates(pack);
    receipts.forEach((r, i) => {
      const label = (typeof r.code === 'string' && r.code.trim() ? r.code.trim().slice(0, 24) : `Learner ${i + 1}`);
      const { ans, skipped: sk } = toAnswers(pack, r); skipped += sk;
      const d = BT.diagnose(pack, ans); d.pack = pack.questions; d.famOf = Object.fromEntries(Object.entries(pack.misconceptions).map(([k, m]) => [k, m.family])); d.famBase = famBase;
      const v = verdict(d, ans);
      const ideas = v.family ? Object.values(d.misconceptions).filter((m) => m.family === v.family).map((m) => m.id) : [];
      learners.push({ label, ideas, score: d.total ? d.correct / d.total : 0, correct: d.correct, total: d.total, ...v, simulated: !!r.simulated });
      if (d.total) scoreSum += d.correct / d.total;
      if (v.family && famStats[v.family]) famStats[v.family][v.kind].push(label);
      // Narrow idea, one certain sign: an idea the pack probes on only 2 questions cannot reach "2 questions" if the learner
      // slips once, so for the CLASS tally (not the learner's own label) a single certain sign counts as "likely" when the
      // learner got at least 80% of the other questions right. Guessers rarely get that many right.
      if (v.kind === 'lead' && v.family && famStats[v.family]) {
        const nq = pack.questions.filter((q) => q.options.some((o) => o.m && pack.misconceptions[o.m].family === v.family)).length;
        const qid = Object.values(d.misconceptions).find((m) => m.family === v.family).qids[0];
        const ctrl = pack.questions.filter((q) => ans[q.id] && q.id !== qid);
        const cr = ctrl.filter((q) => q.options[ans[q.id].choice].correct).length;
        if (nq <= NARROW_MAX_QUESTIONS && ans[qid] && ans[qid].conf === 2 && ctrl.length && cr / ctrl.length >= 0.8) {
          famStats[v.family].likely.push(label); famStats[v.family].oneSign.push(label);
          Object.assign(learners[learners.length - 1], { kind: 'likely', oneSign: true });
        }
      }
      Object.values(d.families).forEach((f) => { if (famStats[f.id]) famStats[f.id].wrongAnswers += f.qids.length; });
      Object.values(d.concepts).forEach((c) => { if (conceptStats[c.id]) conceptStats[c.id][c.status]++; });
      for (const q of pack.questions) {
        const a = ans[q.id]; if (!a) continue;
        const o = q.options[a.choice];
        if (a.conf === 2) { certainTotal++; if (!o.correct) certainWrong++; }
        if (!o.correct) { wrongTotal++; qStats[q.id].wrong++; if (a.conf === 2) qStats[q.id].certainWrong++; if (o.m) qStats[q.id].tags[o.m] = (qStats[q.id].tags[o.m] || 0) + 1; }
      }
    });
    // Reteach order: families with the most learners who hold or likely hold them; ties go to the family whose ideas sit
    // earliest in the prerequisite map (fixing a root clears its symptoms).
    const order = BT.topoOrder(pack), idx = Object.fromEntries(order.map((id, i) => [id, i]));
    const famFirst = (fid) => Math.min(...pack.questions.filter((q) => q.options.some((o) => o.m && pack.misconceptions[o.m].family === fid)).map((q) => idx[q.concept]).concat([1e9]));
    const families = Object.values(famStats).map((f) => ({ ...f, count: f.held.length + f.likely.length, name: pack.families[f.id].name, firstConcept: famFirst(f.id) }))
      .sort((a, b) => b.count - a.count || b.held.length - a.held.length || a.firstConcept - b.firstConcept);
    const reteach = families.filter((f) => f.count > 0);
    const closeCall = reteach.length >= 2 && reteach[0].count - reteach[1].count <= CLOSE_MARGIN ? [reteach[0].id, reteach[1].id] : null;
    const conceptsByName = order.map((id) => ({ ...conceptStats[id], name: pack.concepts.find((c) => c.id === id).name }));
    const splitters = Object.values(qStats).filter((q) => q.certainWrong > 0).sort((a, b) => b.certainWrong - a.certainWrong || b.wrong - a.wrong).slice(0, 3)
      .map((q) => ({ ...q, topTag: Object.entries(q.tags).sort((a, b) => b[1] - a[1])[0] || null }))
      .map((q) => ({ ...q, topTagName: q.topTag ? pack.misconceptions[q.topTag[0]].name : null }));
    const noPattern = learners.filter((l) => l.kind === 'gaps' || l.kind === 'lead' || l.kind === 'unsure').map((l) => l.label);
    const clear = learners.filter((l) => l.kind === 'clear').map((l) => l.label);
    return {
      n, pack: pack.title, closeCall, meanScore: n ? scoreSum / n : 0, learners, families, reteach, concepts: conceptsByName, splitters,
      noPattern, clear, wrongTotal, overconfidence: certainTotal ? certainWrong / certainTotal : 0, certainTotal, skipped,
      simulated: receipts.some((r) => r.simulated)
    };
  }

  /* ---------- a clearly-labelled SIMULATED sample class, so a teacher can see the view before using real receipts ---------- */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pickConf = (r, d) => { const x = r(); return x < d[0] ? 0 : x < d[0] + d[1] ? 1 : 2; };
  /** mix: array of [share, kind, familyOrMisconception]. kind: 'family' | 'idea' | 'competent' | 'guesser'. */
  function simulateClass(pack, n, seed, mix) {
    const r = rng(seed || 7);
    const fams = Object.keys(pack.families);
    mix = mix || [[0.4, 'family', fams[0]], [0.15, 'family', fams[1] || fams[0]], [0.25, 'competent'], [0.2, 'guesser']];
    const out = [];
    for (let i = 0; i < n; i++) {
      let x = r(), kind = 'competent', target = null;
      for (const [share, k, t] of mix) { if (x < share) { kind = k; target = t; break; } x -= share; }
      const ideas = kind === 'family' ? Object.keys(pack.misconceptions).filter((m) => pack.misconceptions[m].family === target) : kind === 'idea' ? [target] : [];
      const responses = pack.questions.map((q) => {
        const ci = q.options.findIndex((o) => o.correct);
        const trig = q.options.map((o, k) => (o.m && ideas.includes(o.m) ? k : -1)).filter((k) => k >= 0);
        let choice, conf;
        if (kind === 'guesser') { choice = Math.floor(r() * q.options.length); conf = pickConf(r, [0.5, 0.3, 0.2]); }
        else if (trig.length && r() < 0.8) { choice = trig[Math.floor(r() * trig.length)]; conf = pickConf(r, [0.1, 0.3, 0.6]); }
        else if (r() < (trig.length ? 0.7 : 0.9)) { choice = ci; conf = pickConf(r, [0.1, 0.35, 0.55]); }
        else { const oth = q.options.map((_, k) => k).filter((k) => k !== ci); choice = oth[Math.floor(r() * oth.length)]; conf = pickConf(r, [0.5, 0.35, 0.15]); }
        return { q: q.id, concept: q.concept, choice, correct: !!q.options[choice].correct, tag: q.options[choice].m || null, confidence: ['guessing', 'pretty sure', 'certain'][conf] };
      });
      out.push({ app: 'Backtrace', pack: pack.title, packId: pack.id, simulated: true, code: `Sim ${String(i + 1).padStart(2, '0')}`, truth: kind === 'family' ? target : kind, responses });
    }
    return out;
  }

  return { parseReceipts, packFor, toAnswers, verdict, aggregate, simulateClass, baseRates, CONF, CHANCE_MARGIN, NARROW_MAX_QUESTIONS, CLOSE_MARGIN };
});
