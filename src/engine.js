/* Backtrace diagnostic engine. Pure functions, no DOM, no network. UMD so it runs in the browser and in Node tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BT = Object.assign(root.BT || {}, factory());
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // How much a wrong answer counts as evidence, by the learner's stated confidence.
  // 0 = guessing, 1 = pretty sure, 2 = certain. A confident wrong answer is a held belief; a guess is a gap.
  const CONF_WEIGHT = [0.4, 0.7, 1.0];
  // Minimum share of all wrong answers that must carry the same misconception tag before it is called a held belief.
  const CONCENTRATION_MIN = 0.4;
  // Minimum share of all wrong answers carried by the misconception's family, as an alternative route to a held belief.
  const FAMILY_CONCENTRATION_MIN = 0.85;
  const WIDGETS = ['placetable', 'numberline', 'cutter', 'fracadd', 'strips', 'urlbar', 'steps', 'hashdemo', 'guesscalc', 'domainread'];

  function validatePack(p) {
    const errs = [];
    const isStr = (s, max) => typeof s === 'string' && s.length > 0 && s.length <= (max || 600);
    if (!p || typeof p !== 'object') return ['Pack must be a JSON object.'];
    if (!isStr(p.id, 40) || !/^[a-z0-9_-]+$/i.test(p.id || '')) errs.push('id: short letters/numbers string required.');
    if (!isStr(p.title, 80)) errs.push('title: required (max 80 chars).');
    if (!Array.isArray(p.concepts) || p.concepts.length < 2 || p.concepts.length > 14) errs.push('concepts: 2-14 required.');
    if (!Array.isArray(p.questions) || p.questions.length < 2 || p.questions.length > 30) errs.push('questions: 2-30 required.');
    if (!p.misconceptions || typeof p.misconceptions !== 'object') errs.push('misconceptions: object required.');
    if (!p.families || typeof p.families !== 'object') errs.push('families: object required.');
    if (errs.length) return errs;

    const cids = new Set();
    p.concepts.forEach((c, i) => {
      if (!isStr(c.id, 30) || !/^[a-z0-9_-]+$/i.test(c.id)) errs.push(`concepts[${i}].id invalid`);
      else if (cids.has(c.id)) errs.push(`duplicate concept id ${c.id}`);
      else cids.add(c.id);
      if (!isStr(c.name, 60)) errs.push(`concepts[${i}].name required`);
      if (c.prereqs && !Array.isArray(c.prereqs)) errs.push(`concepts[${i}].prereqs must be an array`);
    });
    p.concepts.forEach((c) => (c.prereqs || []).forEach((r) => {
      if (!cids.has(r)) errs.push(`concept ${c.id}: unknown prereq ${r}`);
      if (r === c.id) errs.push(`concept ${c.id}: lists itself as prereq`);
    }));
    if (!errs.length) { try { topoOrder(p); } catch (e) { errs.push(e.message); } }

    for (const [fid, f] of Object.entries(p.families)) {
      if (!isStr(f.name, 60) || !isStr(f.desc, 400)) errs.push(`family ${fid}: name/desc required`);
    }
    for (const [mid, m] of Object.entries(p.misconceptions)) {
      if (!isStr(m.name, 80)) errs.push(`misconception ${mid}: name required`);
      if (!p.families[m.family]) errs.push(`misconception ${mid}: unknown family ${m.family}`);
      for (const k of ['feels', 'breaks', 'fix']) if (!isStr(m[k], 500)) errs.push(`misconception ${mid}: ${k} required`);
      if (m.sources && (!Array.isArray(m.sources) || m.sources.some((x) => !isStr(x.label, 200) || !/^https:\/\//.test(x.url || ''))) ) errs.push(`misconception ${mid}: sources need a label and an https url`);
      if (m.widget && !WIDGETS.includes(m.widget.type)) errs.push(`misconception ${mid}: unknown widget ${m.widget.type}`);
      if (m.retest) errs.push(...checkQ(m.retest, `retest of ${mid}`, p, false));
      else errs.push(`misconception ${mid}: retest question required`);
    }
    const qids = new Set();
    p.questions.forEach((q, i) => {
      if (qids.has(q.id)) errs.push(`duplicate question id ${q.id}`);
      qids.add(q.id);
      errs.push(...checkQ(q, `question ${q.id || i}`, p, true));
      if (q.concept && !cids.has(q.concept)) errs.push(`question ${q.id}: unknown concept ${q.concept}`);
    });
    return errs;
  }

  function checkQ(q, label, p, needConcept) {
    const e = [];
    if (!q || typeof q.prompt !== 'string' || !q.prompt) return [`${label}: prompt required`];
    if (needConcept && !q.concept) e.push(`${label}: concept required`);
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 5) return e.concat(`${label}: 2-5 options required`);
    const right = q.options.filter((o) => o.correct);
    if (right.length !== 1) e.push(`${label}: exactly one correct option required`);
    q.options.forEach((o, i) => {
      if (typeof o.text !== 'string' || !o.text || o.text.length > 200) e.push(`${label}: option ${i} text invalid`);
      if (o.m && !p.misconceptions[o.m]) e.push(`${label}: option ${i} names unknown misconception ${o.m}`);
      if (o.m && o.correct) e.push(`${label}: correct option cannot carry a misconception`);
    });
    if (typeof q.explain !== 'string' || !q.explain) e.push(`${label}: explain required`);
    return e;
  }

  function topoOrder(p) {
    const byId = Object.fromEntries(p.concepts.map((c) => [c.id, c]));
    const seen = {}, out = [];
    const visit = (id, stack) => {
      if (seen[id] === 2) return;
      if (seen[id] === 1) throw new Error('Concept graph has a cycle at ' + id);
      seen[id] = 1;
      (byId[id].prereqs || []).forEach((r) => visit(r, stack));
      seen[id] = 2; out.push(id);
    };
    p.concepts.forEach((c) => visit(c.id));
    return out;
  }

  function depths(p) {
    const byId = Object.fromEntries(p.concepts.map((c) => [c.id, c]));
    const d = {};
    topoOrder(p).forEach((id) => {
      const pr = byId[id].prereqs || [];
      d[id] = pr.length ? 1 + Math.max(...pr.map((r) => d[r])) : 0;
    });
    return d;
  }

  function ancestors(p, id) {
    const byId = Object.fromEntries(p.concepts.map((c) => [c.id, c]));
    const out = new Set();
    const go = (x) => (byId[x].prereqs || []).forEach((r) => { if (!out.has(r)) { out.add(r); go(r); } });
    go(id);
    return out;
  }

  /** answers: { [qid]: { choice: index, conf: 0|1|2 } }   repaired: array of misconception ids */
  function diagnose(p, answers, repaired) {
    repaired = new Set(repaired || []);
    const qById = Object.fromEntries(p.questions.map((q) => [q.id, q]));
    const res = { total: 0, correct: 0, wrongQ: [], shakyQ: [], misconceptions: {}, families: {}, concepts: {}, order: topoOrder(p) };
    const cs = {};
    p.concepts.forEach((c) => { cs[c.id] = { id: c.id, qids: [], wrong: [], tagged: [], status: 'untested' }; });

    for (const q of p.questions) {
      const a = answers && answers[q.id];
      if (!a) continue;
      const opt = q.options[a.choice];
      if (!opt) continue;
      res.total++;
      const c = cs[q.concept];
      c.qids.push(q.id);
      if (opt.correct) {
        res.correct++;
        if (a.conf === 0) res.shakyQ.push(q.id);
      } else {
        res.wrongQ.push(q.id);
        c.wrong.push(q.id);
        if (opt.m) {
          c.tagged.push({ qid: q.id, m: opt.m, conf: a.conf });
          const m = res.misconceptions[opt.m] || (res.misconceptions[opt.m] = { id: opt.m, weight: 0, qids: [], confs: [] });
          m.weight += CONF_WEIGHT[a.conf]; m.qids.push(q.id); m.confs.push(a.conf);
        }
      }
    }
    // Misconception summaries
    Object.values(res.misconceptions).forEach((m) => {
      m.weight = Math.round(m.weight * 100) / 100;
      // One confident miss is a lead. A held belief needs the same idea on at least two different questions, all rated certain.
      m.lead = m.qids.length < 2;
      const certainAll = m.confs.reduce((s, x) => s + CONF_WEIGHT[x], 0) / m.confs.length >= 0.95;
      // Concentration: a held idea shows up as a large share of the learner's wrong answers. A learner who guesses at
      // random spreads wrong answers over many tags, so even when two of them match and are rated "certain", this idea
      // explains only a small share. Without this, overconfident random guessers were labelled "held belief" 51% / 72%.
      m.share = res.wrongQ.length ? m.qids.length / res.wrongQ.length : 0;
      m.certainAll = certainAll;
      m.firm = false; m.scattered = false;
      m.family = p.misconceptions[m.id].family;
      m.repaired = repaired.has(m.id);
    });
    // Families
    Object.values(res.misconceptions).forEach((m) => {
      const f = res.families[m.family] || (res.families[m.family] = { id: m.family, weight: 0, qids: new Set(), mids: [] });
      f.weight += m.weight; m.qids.forEach((x) => f.qids.add(x)); f.mids.push(m.id);
    });
    Object.values(res.families).forEach((f) => { f.weight = Math.round(f.weight * 100) / 100; f.qids = [...f.qids]; });
    // Held belief, part 3: concentration. Either this one idea accounts for >= 40% of the wrong answers, or its whole
    // family (a shared underlying habit, e.g. whole-number thinking shown as several different specific ideas) accounts
    // for >= 85% of them. Random guessing spreads wrong answers over many ideas and families.
    Object.values(res.misconceptions).forEach((m) => {
      const fam = res.families[m.family];
      m.familyShare = res.wrongQ.length && fam ? fam.qids.length / res.wrongQ.length : 0;
      const concentrated = m.share >= CONCENTRATION_MIN || m.familyShare >= FAMILY_CONCENTRATION_MIN;
      m.scattered = !m.lead && m.certainAll && !concentrated;
      m.firm = !m.lead && m.certainAll && concentrated;
    });
    const famList = Object.values(res.families).sort((a, b) => b.weight - a.weight);
    res.rootFamily = famList[0] || null;
    res.explained = res.rootFamily && res.wrongQ.length ? res.rootFamily.qids.length : 0;
    res.familyList = famList;

    // Concept status
    for (const c of Object.values(cs)) {
      if (!c.qids.length) continue;
      if (!c.wrong.length) { c.status = c.qids.some((id) => answers[id].conf === 0) ? 'shaky' : 'solid'; continue; }
      const firm = c.tagged.some((t) => t.conf >= 1);
      c.status = c.tagged.length && firm ? 'misconception' : 'gap';
      if (c.status === 'misconception' && c.tagged.length === c.wrong.length && c.tagged.every((t) => repaired.has(t.m))) c.status = 'repaired';
    }
    // Root vs downstream
    const trouble = (id) => ['misconception', 'gap'].includes(cs[id].status);
    for (const c of Object.values(cs)) {
      c.root = false; c.downstream = false;
      if (!trouble(c.id)) continue;
      const anc = ancestors(p, c.id);
      if ([...anc].some(trouble)) c.downstream = true; else c.root = true;
    }
    res.concepts = cs;
    res.rootConcepts = res.order.filter((id) => cs[id].root);

    // Repair queue: misconception that shows up earliest in the prerequisite chain first, then by evidence weight
    const topoIdx = Object.fromEntries(res.order.map((id, i) => [id, i]));
    const firstIdx = (m) => Math.min(...m.qids.map((qid) => topoIdx[qById[qid].concept]));
    res.repairQueue = Object.values(res.misconceptions)
      .sort((a, b) => firstIdx(a) - firstIdx(b) || b.weight - a.weight)
      .map((m) => m.id);
    res.untaggedWrong = res.wrongQ.filter((qid) => !qById[qid].options.some((o, i) => answers[qid].choice === i && o.m));
    return res;
  }

  /** Mean of correct answers weighted nothing: a plain score, the thing Backtrace argues is not enough. */
  function plainScore(res) { return res.total ? Math.round((100 * res.correct) / res.total) : 0; }

  return { CONF_WEIGHT, CONCENTRATION_MIN, FAMILY_CONCENTRATION_MIN, WIDGETS, validatePack, topoOrder, depths, ancestors, diagnose, plainScore };
});
