(function () {
  'use strict';
  const { PACKS, validatePack, diagnose, plainScore, depths, h, s, renderWidget } = window.BT;
  const app = document.getElementById('app');
  const CONF = [{ k: 0, icon: '🎲', t: 'Guessing' }, { k: 1, icon: '🤔', t: 'Pretty sure' }, { k: 2, icon: '💪', t: 'Certain' }];
  const STATUS = {
    solid: ['Solid', 'You got it and you were confident.'], shaky: ['Shaky', 'Right, but you were guessing.'],
    misconception: ['Wrong idea', 'You were confident and wrong, a held belief.'], gap: ['Gap', 'Wrong, and not confident or no known pattern.'],
    repaired: ['Repaired', 'Fixed and re-tested.'], untested: ['Not tested', '']
  };
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st = { pack: null, custom: false, answers: {}, qi: 0, repaired: [], pending: [], ri: 0, rp: 0, tab: 'bt', sel: null, retry: 0 };

  /* ---------- storage (best effort, never required) ---------- */
  const KEY = (id) => 'backtrace.v1.' + id;
  const save = () => { if (st.custom || !st.pack) return; try { localStorage.setItem(KEY(st.pack.id), JSON.stringify({ answers: st.answers, repaired: st.repaired, pending: st.pending })); } catch (e) { /* storage blocked */ } };
  const load = (id) => { try { return JSON.parse(localStorage.getItem(KEY(id))); } catch (e) { return null; } };
  const wipe = (id) => { try { localStorage.removeItem(KEY(id)); } catch (e) { /* ignore */ } };

  /* ---------- helpers ---------- */
  const rng = (seed) => { let a = 0; for (const c of seed) a = (a * 31 + c.charCodeAt(0)) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffled = (n, seed) => { const r = rng(seed), a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const qById = () => Object.fromEntries(st.pack.questions.map((q) => [q.id, q]));
  const go = (fn) => { fn(); render(); app.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); };
  const el = (...a) => h(...a);

  /* ---------- confetti ---------- */
  function confetti(n = 90) {
    if (reduce) return;
    const cv = document.getElementById('confetti'), ctx = cv.getContext('2d');
    cv.width = innerWidth; cv.height = innerHeight; cv.classList.add('on');
    const cols = ['#c5ff4a', '#38e1ff', '#ff5c7a', '#8f7bff', '#ffc24a'];
    const ps = Array.from({ length: n }, () => ({ x: cv.width / 2 + (Math.random() - 0.5) * 120, y: cv.height * 0.6, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 3, c: cols[(Math.random() * cols.length) | 0], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, life: 0 }));
    let f = 0;
    (function tick() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ps.forEach((p) => { p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.rot += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); });
      if (++f < 110) requestAnimationFrame(tick); else { ctx.clearRect(0, 0, cv.width, cv.height); cv.classList.remove('on'); }
    })();
  }

  /* ---------- question component (quiz + re-test) ---------- */
  function questionCard(q, onDone, opts) {
    opts = opts || {};
    const order = shuffled(q.options.length, q.id + (opts.salt || ''));
    let pick = null;
    const conf = el('div', { class: 'conf', hidden: true }, el('p', { class: 'conf-q', id: 'conf-q' }, 'How sure are you?'),
      el('div', { class: 'chips', role: 'group', 'aria-labelledby': 'conf-q' }, CONF.map((c) => el('button', { class: 'chip', type: 'button', 'data-conf': c.k, onclick: () => { if (pick != null) onDone(pick, c.k); } }, el('span', { 'aria-hidden': 'true' }, c.icon), ' ', c.t))));
    const optBtns = order.map((oi, i) => el('button', { class: 'opt', type: 'button', 'data-idx': oi, 'aria-pressed': 'false', onclick: () => choose(oi) }, el('span', { class: 'k' }, String.fromCharCode(65 + i)), el('span', {}, q.options[oi].text)));
    function choose(oi) {
      pick = oi;
      optBtns.forEach((b) => { const on = +b.dataset.idx === oi; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
      conf.hidden = false; conf.classList.remove('pop'); void conf.offsetWidth; conf.classList.add('pop');
    }
    const card = el('section', { class: 'qcard', 'aria-label': 'Question' }, el('h2', { class: 'qprompt' }, q.prompt), el('div', { class: 'opts', role: 'group', 'aria-label': 'Answer choices' }, optBtns), conf);
    return card;
  }

  /* ---------- screens ---------- */
  function home() {
    const cards = PACKS.map((p, i) => {
      const saved = load(p.id);
      const has = saved && Object.keys(saved.answers || {}).length === p.questions.length;
      return el('article', { class: 'pack' }, el('div', { class: 'pack-ic', 'aria-hidden': 'true' }, p.icon), el('h3', {}, p.title), el('p', {}, p.blurb), el('p', { class: 'muted' }, p.audience),
        el('div', { class: 'row' },
          el('button', { class: 'btn', type: 'button', 'data-pack': p.id, onclick: () => go(() => start(p, true)) }, has ? 'Retake' : 'Start diagnosis', ' →'),
          has ? el('button', { class: 'btn ghost', type: 'button', onclick: () => go(() => { start(p, false); st.answers = saved.answers; st.repaired = saved.repaired || []; st.pending = saved.pending || []; st.screen = 'results'; }) }, 'See my last result') : null));
    });
    return el('div', { class: 'wrap home' },
      el('section', { class: 'hero' },
        el('p', { class: 'eyebrow' }, 'A diagnostic for understanding, not scores'),
        el('h1', {}, 'Don\'t just mark it wrong.', el('br'), el('span', { class: 'grad' }, 'Trace it back to the root.')),
        el('p', { class: 'lead' }, 'A quiz tells a learner they got 6 out of 10. It cannot say why. Backtrace asks how sure you are, finds the wrong idea behind your wrong answers, shows where it sits in the chain of prerequisites, and takes you through a repair and a re-test.'),
        heroTrace()),
      el('h2', { class: 'sec' }, 'Pick a diagnosis'),
      el('div', { class: 'packs' }, cards),
      el('section', { class: 'how' },
        el('h2', { class: 'sec' }, 'How it works'),
        el('ol', { class: 'steps3' },
          el('li', {}, el('b', {}, '1. Answer + say how sure'), 'Every wrong option is a specific misconception. A confident wrong answer is a held belief. A guess is just a gap.'),
          el('li', {}, el('b', {}, '2. See the root'), 'Misses are grouped by the idea behind them and placed on a prerequisite map. Upstream trouble is the root. Downstream trouble is a symptom.'),
          el('li', {}, el('b', {}, '3. Repair + re-test'), 'Why the idea feels right, where it breaks, a demo to poke, and a fresh question on a different surface.'))),
      customBox());
  }

  function heroTrace() {
    const lines = ['0.45 > 0.5 ✗', '1/8 > 1/5 ✗', '1/2 + 1/3 = 2/5 ✗', '1/4 = 0.4 ✗'];
    return el('div', { class: 'trace', 'aria-label': 'Four different wrong answers trace back to one root cause', role: 'img' },
      el('div', { class: 'trace-l' }, lines.map((t, i) => { const d = el('span', { class: 'miss' }, t); d.style.animationDelay = i * 0.35 + 's'; return d; })),
      (() => { const svg = s('svg', { viewBox: '0 0 120 140', class: 'trace-svg', 'aria-hidden': 'true' }); [20, 55, 90, 125].forEach((y, i) => { const p = s('path', { d: `M0 ${y} C 60 ${y}, 60 70, 120 70`, class: 'tp' }); p.style.animationDelay = 0.5 + i * 0.35 + 's'; svg.append(p); }); return svg; })(),
      el('div', { class: 'trace-r' }, el('small', {}, 'root cause'), el('b', {}, 'Whole-number thinking'), el('span', {}, 'treating the parts as separate whole numbers')));
  }

  function customBox() {
    const tpl = JSON.stringify(templatePack(), null, 2);
    const ta = el('textarea', { id: 'custom-json', rows: 8, spellcheck: 'false', 'aria-label': 'Pack JSON', placeholder: 'Paste a pack as JSON…' });
    const errs = el('ul', { class: 'errs', 'aria-live': 'polite' });
    return el('details', { class: 'custom' }, el('summary', {}, 'Teacher? Load your own pack (JSON)'),
      el('p', { class: 'muted' }, 'A pack is concepts with prerequisites, questions whose wrong options name a misconception, and a repair card for each. It is validated and rendered as plain text, so a pasted pack can never run code. Nothing is uploaded.'),
      ta, errs,
      el('div', { class: 'row' },
        el('button', { class: 'btn ghost sm', type: 'button', onclick: () => { ta.value = tpl; } }, 'Insert template'),
        el('button', { class: 'btn sm', type: 'button', id: 'custom-go', onclick: () => {
          errs.replaceChildren();
          let p; try { p = JSON.parse(ta.value); } catch (e) { errs.append(el('li', {}, 'Not valid JSON: ' + e.message)); return; }
          const e = validatePack(p);
          if (e.length) { e.slice(0, 8).forEach((m) => errs.append(el('li', {}, m))); return; }
          go(() => { start(p, true); st.custom = true; });
        } }, 'Validate & start')));
  }
  function templatePack() {
    const opt = (text, extra) => Object.assign({ text }, extra);
    return {
      id: 'mypack', title: 'My pack', families: { f1: { name: 'Example family', desc: 'A group of related wrong ideas.' } },
      concepts: [{ id: 'a', name: 'Basics', prereqs: [] }, { id: 'b', name: 'Next idea', prereqs: ['a'] }],
      misconceptions: { m1: { name: 'Example wrong idea', family: 'f1', feels: 'Why it seems right.', breaks: 'Where it fails.', fix: 'The correct rule.', widget: { type: 'steps', steps: [{ title: 'Idea', body: 'Show it step by step.' }],  },
        retest: { prompt: 'A fresh question on the same idea?', options: [opt('Wrong way', { m: 'm1' }), opt('Right way', { correct: true })], explain: 'Why.' } } },
      questions: [
        { id: 'q1', concept: 'a', prompt: 'First question?', options: [opt('Plausible but wrong', { m: 'm1' }), opt('Correct', { correct: true })], explain: 'Because.' },
        { id: 'q2', concept: 'b', prompt: 'Second question?', options: [opt('Correct', { correct: true }), opt('Plausible but wrong', { m: 'm1' })], explain: 'Because.' }
      ]
    };
  }

  function start(pack, fresh) {
    Object.assign(st, { pack, custom: false, answers: {}, qi: 0, repaired: [], pending: [], ri: 0, rp: 0, tab: 'bt', sel: null, retry: 0, screen: 'quiz' });
    if (fresh) wipe(pack.id);
  }

  function quiz() {
    const p = st.pack, q = p.questions[st.qi];
    const prog = el('div', { class: 'prog', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': p.questions.length, 'aria-valuenow': st.qi + 1, 'aria-label': 'Progress' }, p.questions.map((_, i) => el('i', { class: i < st.qi ? 'done' : i === st.qi ? 'now' : '' })));
    return el('div', { class: 'wrap narrow' },
      el('p', { class: 'eyebrow' }, `${p.title} · question ${st.qi + 1} of ${p.questions.length}`), prog,
      questionCard(q, (choice, conf) => {
        st.answers[q.id] = { choice, conf };
        if (st.qi + 1 < p.questions.length) go(() => { st.qi++; }); else go(() => { st.screen = 'results'; save(); });
      }),
      el('p', { class: 'muted hint' }, 'No feedback until the end. Pick an answer with 1–' + q.options.length + ' or click, then say how sure you are with 1–3.'));
  }

  function evBar(m, max) {
    const b = el('div', { class: 'ev' }, el('i'));
    b.firstChild.style.width = Math.min(100, (m.weight / max) * 100) + '%';
    return b;
  }

  function results() {
    const p = st.pack, r = diagnose(p, st.answers, st.repaired), wrong = r.wrongQ.length;
    const tabs = el('div', { class: 'tabs', role: 'tablist' },
      ['score', 'bt'].map((k) => el('button', { class: 'tab' + (st.tab === k ? ' on' : ''), role: 'tab', 'aria-selected': st.tab === k, 'data-tab': k, onclick: () => go(() => { st.tab = k; }) }, k === 'score' ? 'What a score says' : 'What Backtrace says')));
    let body;
    if (st.tab === 'score') {
      body = el('div', { class: 'scorecard' }, el('div', { class: 'big' }, `${r.correct}/${r.total}`), el('div', { class: 'pct' }, plainScore(r) + '%'),
        el('p', {}, wrong ? `${wrong} answers marked wrong. That is everything this number can tell you: no reason, no pattern, nowhere to start.` : 'Every answer was right.'),
        el('p', { class: 'muted' }, 'Two learners can both score 80% for completely different reasons. Switch tabs to see what is underneath.'));
    } else if (!wrong) {
      body = el('div', { class: 'rootcard ok' }, el('p', { class: 'eyebrow' }, 'Nothing to trace'), el('h2', {}, 'No wrong ideas found.'), el('p', {}, r.shakyQ.length ? `${r.shakyQ.length} correct answer${r.shakyQ.length > 1 ? 's were' : ' was'} a guess, so ${r.shakyQ.length > 1 ? 'those concepts are' : 'that concept is'} shaky. Retake it when you want to confirm.` : 'All answers were right and confident.'));
    } else if (!r.rootFamily) {
      body = el('div', { class: 'rootcard' }, el('p', { class: 'eyebrow' }, 'Gaps, not wrong ideas'), el('h2', {}, `${wrong} misses with no single pattern.`), el('p', {}, 'None of the wrong answers matched a known misconception, or they were guesses. These need teaching, not correcting.'));
    } else {
      const f = r.rootFamily, fam = p.families[f.id], ms = Object.values(r.misconceptions).filter((m) => m.family === f.id).sort((a, b) => b.weight - a.weight), max = Math.max(...Object.values(r.misconceptions).map((m) => m.weight));
      const confirmed = ms.some((m) => m.firm), strong = f.qids.length >= 2;
      body = el('div', { class: 'rootcard' + (confirmed ? '' : ' soft') }, el('p', { class: 'eyebrow' }, confirmed ? 'Root cause found' : strong ? 'Likely root cause' : 'A lead to check'), el('h2', {}, fam.name),
        el('p', { class: 'explained' }, el('b', {}, `${r.explained} of your ${wrong}`), ` wrong answer${wrong > 1 ? 's' : ''} trace back to this${r.explained === wrong ? ': all of them' : ''}.`),
        el('p', {}, fam.desc),
        f.qids.length < 2 ? el('p', { class: 'warn' }, 'Only one question points here, so treat this as a lead, not a verdict.') : (!confirmed ? el('p', { class: 'warn' }, ms.some((m) => m.scattered) && !ms.some((m) => !m.scattered && !m.lead && m.qids.length >= 2) ? 'The same idea shows up more than once and you were certain, but most of your wrong answers point elsewhere. That looks more like scattered guessing than one held idea, so treat it as a hint and confirm with the re-test.' : 'The pattern repeats, but you were not certain on every one of those answers. Treat it as a strong hint, and confirm with the re-test.') : null),
        el('ul', { class: 'mlist' }, ms.map((m) => el('li', {}, el('div', { class: 'mhead' }, el('b', {}, p.misconceptions[m.id].name), el('span', { class: 'pill ' + (m.repaired ? 'fixed' : m.firm ? 'firm' : 'wob') }, m.repaired ? 'repaired' : m.firm ? 'held belief' : m.lead ? 'one sign' : m.scattered ? 'scattered' : 'wobbly')), evBar(m, max), el('small', { class: 'muted' }, `${m.qids.length} question${m.qids.length > 1 ? 's' : ''}`)))),
        Object.values(r.families).length > 1 ? el('p', { class: 'muted' }, 'Also found: ' + r.familyList.slice(1).map((x) => p.families[x.id].name).join(', ') + '.') : null);
    }
    const left = st.repaired.length, queue = r.repairQueue.filter((m) => !st.repaired.includes(m));
    const cta = queue.length
      ? el('button', { class: 'btn big', type: 'button', id: 'start-repair', onclick: () => go(() => { st.screen = 'repair'; st.rq = [...queue]; st.ri = 0; st.rp = 0; st.retry = 0; }) }, `Fix the root first: ${queue.length} repair${queue.length > 1 ? 's' : ''} →`)
      : (wrong ? el('p', { class: 'win' }, '🎉 Every wrong idea found has been repaired and re-tested.') : null);
    return el('div', { class: 'wrap' },
      el('p', { class: 'eyebrow' }, `${p.title} · result`), tabs, body,
      st.tab === 'bt' ? [el('h2', { class: 'sec' }, 'Where it sits'), graphBlock(p, r)] : null,
      cta,
      el('div', { class: 'row end' }, el('button', { class: 'btn ghost sm', type: 'button', onclick: () => go(() => { st.screen = 'receipt'; }) }, 'Learning receipt'), el('button', { class: 'btn ghost sm', type: 'button', onclick: () => go(() => start(p, true)) }, 'Retake'), el('button', { class: 'btn ghost sm', type: 'button', onclick: () => go(() => { st.screen = 'home'; }) }, 'All packs')));
  }

  /* ---------- prerequisite graph ---------- */
  function graphBlock(p, r) {
    const wrap = el('div', { class: 'graph-wrap' });
    const box = el('div', { class: 'graph', role: 'group', 'aria-label': 'Prerequisite map. Arrows point from a prerequisite to the idea that builds on it.' });
    const detail = el('div', { class: 'detail', 'aria-live': 'polite' });
    const legend = el('ul', { class: 'legend' }, ['solid', 'shaky', 'misconception', 'gap', 'repaired', 'untested'].map((k) => el('li', {}, el('i', { class: 'dot ' + k }), STATUS[k][0])));
    wrap.append(box, legend, detail);
    const draw = () => {
      box.replaceChildren();
      const W = box.clientWidth || 360, vertical = W < 640, d = depths(p), maxD = Math.max(...Object.values(d)) + 1;
      const cols = Array.from({ length: maxD }, () => []);
      r.order.forEach((id) => cols[d[id]].push(id));
      // order each column by the average row of its prerequisites to keep edges from crossing
      const rowOf = {}; cols[0].forEach((id, i) => { rowOf[id] = i; });
      for (let ci = 1; ci < cols.length; ci++) { const bary = (id) => { const pr = p.concepts.find((c) => c.id === id).prereqs || []; return pr.length ? pr.reduce((a, x) => a + rowOf[x], 0) / pr.length : 0; }; cols[ci].sort((a, b) => bary(a) - bary(b)); cols[ci].forEach((id, i) => { rowOf[id] = i; }); }
      const maxRows = Math.max(...cols.map((c) => c.length));
      const NW = vertical ? Math.max(66, Math.min(130, (W - 44) / maxRows - 6)) : 158, NH = vertical ? 64 : 62, BAND = 38;
      const H = vertical ? maxD * (NH + BAND) + 10 : Math.max(210, maxRows * (NH + 18) + 16);
      box.style.height = H + 'px'; box.classList.toggle('tight', NW < 90);
      const pos = {};
      cols.forEach((c, ci) => c.forEach((id, ri) => {
        if (vertical) pos[id] = { x: 22 + ((W - 44) / c.length) * (ri + 0.5) - NW / 2, y: 5 + ci * (NH + BAND) };
        else pos[id] = { x: 6 + ci * ((W - NW - 12) / Math.max(1, maxD - 1)), y: (H / c.length) * (ri + 0.5) - NH / 2 };
      }));
      const svg = s('svg', { width: W, height: H, class: 'edges', 'aria-hidden': 'true' });
      svg.append(s('defs', {}, ...['n', 'hot'].map((k) => s('marker', { id: 'ah-' + k, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, s('path', { d: 'M0 0L10 5L0 10z', class: 'ah ' + k })))));
      const trouble = (id) => ['misconception', 'gap'].includes(r.concepts[id].status);
      const lanes = { a: 0, b: 0 };   // long edges ride in a free lane along the edge of the graph, never behind a node
      p.concepts.forEach((c) => (c.prereqs || []).forEach((pr) => {
        const a1 = pos[pr], b1 = pos[c.id], hot = trouble(pr) && trouble(c.id), span = d[c.id] - d[pr];
        let dd;
        if (vertical) {
          const x1 = a1.x + NW / 2, y1 = a1.y + NH, x2 = b1.x + NW / 2, y2 = b1.y;
          if (span <= 1) dd = `M${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2 - 2}`;
          else {
            const left = (x1 + x2) / 2 < W / 2, k = left ? lanes.a++ : lanes.b++, lx = left ? 6 + k * 5 : W - 6 - k * 5, m1 = y1 + BAND / 2, m2 = y2 - BAND / 2;
            dd = `M${x1} ${y1} C ${x1} ${m1}, ${lx} ${y1 + 4}, ${lx} ${m1 + 8} L ${lx} ${m2 - 8} C ${lx} ${y2 - 4}, ${x2} ${m2}, ${x2} ${y2 - 2}`;
          }
        } else {
          const x1 = a1.x + NW, y1 = a1.y + NH / 2, x2 = b1.x, y2 = b1.y + NH / 2;
          if (span <= 1) dd = `M${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2 - 2} ${y2}`;
          else {
            const top = (y1 + y2) / 2 < H / 2, k = top ? lanes.a++ : lanes.b++, ly = top ? 6 + k * 5 : H - 6 - k * 5;
            dd = `M${x1} ${y1} C ${x1 + 22} ${y1}, ${x1 + 14} ${ly}, ${x1 + 34} ${ly} L ${x2 - 34} ${ly} C ${x2 - 14} ${ly}, ${x2 - 22} ${y2}, ${x2 - 2} ${y2}`;
          }
        }
        svg.append(s('path', { d: dd, class: 'edge' + (hot ? ' hot' : ''), 'data-from': pr, 'data-to': c.id, 'marker-end': `url(#ah-${hot ? 'hot' : 'n'})` }));
      }));
      box.append(svg);
      let delay = 0;
      p.concepts.forEach((c) => {
        const cs = r.concepts[c.id], pp = pos[c.id];
        const b = el('button', { type: 'button', class: `node ${cs.status}${cs.root ? ' root' : ''}${cs.downstream ? ' down' : ''}${st.sel === c.id ? ' sel' : ''}`, 'data-id': c.id, 'aria-label': `${c.name}: ${STATUS[cs.status][0]}${cs.root ? ', root cause' : cs.downstream ? ', downstream symptom' : ''}`, onclick: () => { st.sel = c.id; box.querySelectorAll('.node').forEach((n) => n.classList.toggle('sel', n.dataset.id === c.id)); showDetail(p, r, c, detail); } },
          el('span', { class: 'nm' }, c.name), el('span', { class: 'sub' }, cs.root ? 'ROOT' : cs.downstream ? 'symptom' : STATUS[cs.status][0]));
        b.style.width = NW + 'px'; b.style.height = NH + 'px'; b.style.left = pp.x + 'px'; b.style.top = pp.y + 'px'; b.style.animationDelay = (delay++ * 70) + 'ms';
        box.append(b);
      });
    };
    requestAnimationFrame(() => { draw(); const first = r.rootConcepts[0] || (st.sel); if (first) { st.sel = first; showDetail(p, r, p.concepts.find((c) => c.id === first), detail); box.querySelector(`[data-id="${first}"]`)?.classList.add('sel'); } else detail.append(el('p', { class: 'muted' }, 'Tap a node to see the evidence.')); });
    let lastW = 0; const ro = new ResizeObserver(() => { const w = box.clientWidth; if (w && Math.abs(w - lastW) > 20 && lastW) draw(); lastW = w || lastW; });
    requestAnimationFrame(() => { lastW = box.clientWidth; ro.observe(box); });
    return wrap;
  }
  function showDetail(p, r, c, host) {
    const cs = r.concepts[c.id], qs = qById();
    host.replaceChildren(...[el('h3', {}, c.name), el('p', { class: 'status ' + cs.status }, STATUS[cs.status][0] + (cs.root ? ' · root cause' : cs.downstream ? ' · downstream symptom' : '')),
      cs.downstream ? el('p', { class: 'muted' }, 'A prerequisite is also in trouble: ' + [...window.BT.ancestors(p, c.id)].filter((a) => ['misconception', 'gap'].includes(r.concepts[a].status)).map((a) => p.concepts.find((x) => x.id === a).name).join(', ') + '. Fix that first and this may clear up on its own.') : null,
      cs.qids.length ? el('ul', { class: 'evid' }, cs.qids.map((id) => { const q = qs[id], a = st.answers[id], o = q.options[a.choice]; return el('li', { class: o.correct ? 'right' : 'wrongq' }, el('b', {}, q.prompt), el('span', {}, `You chose "${o.text}" (${CONF[a.conf].t.toLowerCase()}). `, o.correct ? 'Correct.' : o.m ? 'Pattern: ' + p.misconceptions[o.m].name + '.' : 'Not a known pattern.')); })) : el('p', { class: 'muted' }, 'Not tested in this round.')].filter(Boolean));
  }

  /* ---------- repair ---------- */
  function repair() {
    const p = st.pack, queue = st.rq || [], total = queue.length;
    if (st.ri >= queue.length) return endRepair();
    const mid = queue[st.ri], m = p.misconceptions[mid];
    const phases = ['Why it feels right', 'Poke it', 'Re-test'];
    const nav = el('ol', { class: 'phases' }, phases.map((t, i) => el('li', { class: i === st.rp ? 'now' : i < st.rp ? 'done' : '' }, t)));
    let body;
    if (st.rp === 0) body = [el('div', { class: 'two' }, el('div', { class: 'note feels' }, el('small', {}, 'Why it feels right'), el('p', {}, m.feels)), el('div', { class: 'note breaks' }, el('small', {}, 'Where it breaks'), el('p', {}, m.breaks))), el('button', { class: 'btn', type: 'button', id: 'next-poke', onclick: () => go(() => { st.rp = 1; }) }, 'Let me poke it →')];
    else if (st.rp === 1) body = [m.widget ? el('div', { class: 'widget' }, renderWidget(m.widget)) : null, el('div', { class: 'note fix' }, el('small', {}, 'The fix'), el('p', {}, m.fix)), sourceList(m), el('button', { class: 'btn', type: 'button', id: 'next-retest', onclick: () => go(() => { st.rp = 2; }) }, 'Re-test me →')];
    else body = [el('p', { class: 'muted' }, 'A fresh question on the same idea. Say how sure you are, honestly.'), questionCard(m.retest, (choice, conf) => {
      const o = m.retest.options[choice];
      if (o.correct) { if (!st.repaired.includes(mid)) st.repaired.push(mid); st.pending = st.pending.filter((x) => x !== mid); save(); confetti(); go(() => { st.rp = 3; st.lastOK = true; }); }
      else go(() => { st.rp = 3; st.lastOK = false; st.lastChoice = choice; });
    }, { salt: 'r' + st.retry })];
    if (st.rp === 3) {
      const ok = st.lastOK, wasLast = st.ri + 1 >= queue.length;
      body = [el('div', { class: 'note ' + (ok ? 'fix' : 'breaks'), id: 'retest-result' }, el('small', {}, ok ? 'Repaired' : 'Not yet'), el('p', {}, ok ? 'Re-test passed, and the map has been updated.' : 'That one still looks like the old idea. ' + m.retest.explain), ok ? el('p', {}, m.retest.explain) : null),
        el('div', { class: 'row' },
          !ok ? el('button', { class: 'btn ghost', type: 'button', onclick: () => go(() => { st.rp = 1; st.retry++; }) }, 'Poke the demo again') : null,
          !ok ? el('button', { class: 'btn ghost', type: 'button', onclick: () => go(() => { if (!st.pending.includes(mid)) st.pending.push(mid); save(); st.ri++; st.rp = 0; }) }, 'Come back to this later') : null,
          ok ? el('button', { class: 'btn', type: 'button', id: 'repair-next', onclick: () => go(() => { st.ri++; st.rp = 0; }) }, wasLast ? 'See the updated map →' : 'Next repair →') : null)];
    }
    return el('div', { class: 'wrap narrow' }, el('p', { class: 'eyebrow' }, `Repair ${Math.min(st.ri + 1, total)} of ${total} · ${p.families[m.family].name}`), el('h1', { class: 'rtitle' }, m.name), nav, el('div', { class: 'rbody' }, body));
  }
  function sourceList(m) {
    if (!m.sources || !m.sources.length) return null;
    return el('details', { class: 'sources' }, el('summary', {}, `Sources (${m.sources.length})`), el('ul', {}, m.sources.map((x) => el('li', {}, el('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, x.label)))));
  }
  function endRepair() { st.screen = 'results'; st.tab = 'bt'; return results(); }

  /* ---------- receipt ---------- */
  function receiptData() {
    const p = st.pack, r = diagnose(p, st.answers, st.repaired);
    return {
      app: 'Backtrace', pack: p.title, packId: p.id, date: new Date().toISOString().slice(0, 10),
      score: `${r.correct}/${r.total}`,
      rootCause: r.rootFamily ? { name: p.families[r.rootFamily.id].name, explains: `${r.explained} of ${r.wrongQ.length} wrong answers` } : null,
      misconceptions: Object.values(r.misconceptions).map((m) => ({ name: p.misconceptions[m.id].name, evidence: m.qids.length + ' question(s)', held: m.firm ? 'held belief' : m.lead ? 'one sign' : m.scattered ? 'scattered (certain, but most wrong answers point elsewhere)' : 'wobbly', status: st.repaired.includes(m.id) ? 'repaired and re-tested' : st.pending.includes(m.id) ? 'needs another look' : 'open' })),
      responses: p.questions.filter((q) => st.answers[q.id]).map((q) => ({ q: q.id, concept: q.concept, choice: st.answers[q.id].choice, correct: !!q.options[st.answers[q.id].choice].correct, tag: q.options[st.answers[q.id].choice].m || null, confidence: ['guessing', 'pretty sure', 'certain'][st.answers[q.id].conf] })),
      shakyAnswers: r.shakyQ.length, note: 'Generated in the learner\'s browser. Contains no name, email or account.'
    };
  }
  function receipt() {
    const d = receiptData();
    const text = [`Backtrace learning receipt · ${d.pack} · ${d.date}`, `Score: ${d.score}`, d.rootCause ? `Root cause: ${d.rootCause.name} (explains ${d.rootCause.explains})` : 'Root cause: none found', ...d.misconceptions.map((m) => `- ${m.name}: ${m.held}, ${m.status}`), `Correct answers that were guesses: ${d.shakyAnswers}`].join('\n');
    const msg = el('span', { class: 'muted', 'aria-live': 'polite' });
    return el('div', { class: 'wrap narrow' }, el('p', { class: 'eyebrow' }, 'Share with a teacher or tutor'), el('h1', { class: 'rtitle' }, 'Learning receipt'),
      el('pre', { class: 'receipt', id: 'receipt-text' }, text), el('p', { class: 'muted' }, d.note, ' Teachers: drop several of these files into the ', el('a', { href: 'class.html', id: 'to-class' }, 'class view'), ' to see what to reteach first.'),
      el('div', { class: 'row' },
        el('button', { class: 'btn', type: 'button', id: 'copy', onclick: async () => { try { await navigator.clipboard.writeText(text); msg.textContent = 'Copied.'; } catch (e) { msg.textContent = 'Copy blocked by the browser. Select the text instead.'; } } }, 'Copy'),
        el('button', { class: 'btn ghost', type: 'button', onclick: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })); a.download = 'backtrace-receipt.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); } }, 'Download JSON'),
        el('button', { class: 'btn ghost', type: 'button', onclick: () => window.print() }, 'Print'), msg),
      el('div', { class: 'row end' }, el('button', { class: 'btn ghost sm', type: 'button', onclick: () => go(() => { st.screen = 'results'; }) }, '← Back to result')));
  }

  /* ---------- router ---------- */
  function render() {
    st.screen = st.screen || 'home';
    let view;
    if (st.screen === 'quiz' && st.pack) view = quiz();
    else if (st.screen === 'results' && st.pack) view = results();
    else if (st.screen === 'repair' && st.pack) view = repair();
    else if (st.screen === 'receipt' && st.pack) view = receipt();
    else { st.screen = 'home'; view = home(); }
    app.replaceChildren(view);
    if (st.screen !== 'home' && st.screen !== 'repair') view.prepend(el('h1', { class: 'sr' }, { quiz: 'Diagnostic question', results: 'Your result', receipt: 'Learning receipt' }[st.screen] || 'Backtrace'));
    document.body.dataset.screen = st.screen;
    window.BT.state = { screen: st.screen, qi: st.qi, repaired: [...st.repaired] };
  }
  // Number keys: 1-5 pick an answer, then 1-3 pick confidence. Works whenever a question is on screen.
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    const card = document.querySelector('.qcard'); if (!card) return;
    const n = parseInt(e.key, 10); if (!(n >= 1 && n <= 5)) return;
    const opts = [...card.querySelectorAll('.opt')], conf = card.querySelector('.conf');
    if (conf.hidden && n <= opts.length) { opts[n - 1].click(); e.preventDefault(); }
    else if (!conf.hidden && n <= 3) { conf.querySelectorAll('.chip')[n - 1].click(); e.preventDefault(); }
  });
  document.getElementById('brand').addEventListener('click', () => go(() => { st.screen = 'home'; }));
  window.BT.ready = true;
  try { render(); } catch (e) { app.textContent = 'Something went wrong rendering the page: ' + e.message; throw e; }
})();
