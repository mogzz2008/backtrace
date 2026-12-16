/* Class view UI. Builds DOM with textContent only (receipt text can never run as script). Nothing leaves the tab. */
(function () {
  'use strict';
  const { PACKS, h, classcore: C } = window.BT;
  const app = document.getElementById('app');
  const st = { packId: PACKS[0].id, text: '', result: null, errors: [], mixed: 0 };
  const KIND = {
    held: ['Holds it', 'firm', 'Picked answers this idea produces on 2+ questions, every time certain, and it explains a large share of their misses.'],
    likely: ['Likely', 'wob', 'The pattern is there on 2+ questions but they were not certain every time. Worth reteaching; confirm with one question.'],
    unsure: ['Check in person', 'chk', 'Something is off, but it looks like guessing, or misses spread across many ideas no more than chance would. A short conversation beats another worksheet.'],
    lead: ['One sign', 'lead', 'Only one answer points at an idea. Not enough to act on.'],
    gaps: ['Gaps', 'lead', 'Wrong answers with no known pattern behind them.'],
    clear: ['Clear', 'fixed', 'No wrong answers.']
  };
  const pct = (x) => Math.round(x * 100) + '%';
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  function run(receipts) {
    const pack = PACKS.find((p) => p.id === st.packId);
    const mine = receipts.filter((r) => C.packFor(PACKS, r) === pack);
    st.mixed = receipts.length - mine.length;
    st.result = mine.length ? C.aggregate(pack, mine) : null;
    if (!mine.length) st.errors.push(receipts.length ? `None of these receipts are for ${pack.title}. Pick the other pack above.` : 'No receipts to read.');
    render();
    const out = document.getElementById('out'); if (out) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function readText() { const r = C.parseReceipts(st.text); st.errors = r.errors.slice(0, 5); run(r.receipts); }
  function sample() {
    const pack = PACKS.find((p) => p.id === st.packId);
    const rs = C.simulateClass(pack, 24, 11);
    st.text = JSON.stringify(rs.map(({ truth, ...r }) => r), null, 1); st.errors = []; run(rs);
  }
  async function readFiles(files) {
    const all = [];
    for (const f of [...files].slice(0, 200)) { if (f.size > 500000) { st.errors.push(`${f.name} is too large to be a receipt.`); continue; } all.push(await f.text()); }
    st.text = all.join('\n'); readText();
  }

  function input() {
    const ta = h('textarea', { id: 'paste', rows: 6, spellcheck: 'false', 'aria-label': 'Paste receipts', placeholder: 'Paste one or more backtrace-receipt.json files here…' });
    ta.value = st.text; ta.addEventListener('input', () => { st.text = ta.value; });
    const file = h('input', { type: 'file', id: 'files', accept: '.json,application/json', multiple: true, class: 'sr' });
    file.addEventListener('change', () => readFiles(file.files));
    const drop = h('label', { for: 'files', class: 'drop', id: 'drop' }, h('b', {}, 'Drop receipt files here'), h('span', { class: 'muted' }, ' or click to choose. Learners download theirs from “Make a learning receipt”.'));
    ['dragenter', 'dragover'].forEach((e) => drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.add('on'); }));
    ['dragleave', 'drop'].forEach((e) => drop.addEventListener(e, () => drop.classList.remove('on')));
    drop.addEventListener('drop', (ev) => { ev.preventDefault(); readFiles(ev.dataTransfer.files); });
    return h('section', { class: 'card cvin', 'aria-label': 'Load receipts' },
      h('div', { class: 'row' }, h('span', { class: 'muted' }, 'Pack:'),
        PACKS.map((p) => h('button', { type: 'button', class: 'btn sm ' + (p.id === st.packId ? '' : 'ghost'), 'aria-pressed': String(p.id === st.packId), 'data-pack': p.id, onclick: () => { st.packId = p.id; st.result = null; st.errors = []; render(); } }, p.title))),
      drop, file, ta,
      h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', id: 'read', onclick: readText }, 'Read receipts'),
        h('button', { class: 'btn ghost', type: 'button', id: 'sample', onclick: sample }, 'Try a sample class (simulated)')),
      st.errors.length ? h('ul', { class: 'warn', id: 'errors' }, st.errors.map((e) => h('li', {}, e))) : null,
      st.mixed ? h('p', { class: 'muted' }, `${plural(st.mixed, 'receipt was', 'receipts were')} for the other pack and left out.`) : null,
      h('p', { class: 'muted small' }, 'Privacy: receipts carry no names, emails or accounts. They are read in this tab and never uploaded or saved. Ask learners to add a first name or code themselves only if your school allows it.'));
  }

  function stack(c, total) {
    const bar = h('div', { class: 'stack', role: 'img', 'aria-label': `${c.misconception} wrong idea, ${c.gap} gap, ${c.shaky} shaky, ${c.solid} solid` });
    [['misconception', 'k-m'], ['gap', 'k-g'], ['shaky', 'k-s'], ['solid', 'k-o']].forEach(([k, cls]) => { if (!c[k]) return; const i = h('i', { class: cls }); i.style.width = (c[k] / total) * 100 + '%'; bar.append(i); });
    return bar;
  }
  const chips = (names) => h('div', { class: 'chips2' }, names.map((n) => h('span', { class: 'who' }, n)));

  function output(a) {
    const pack = PACKS.find((p) => p.id === st.packId);
    const below = a.learners.filter((l) => l.score < 0.5).length;
    const top = a.reteach[0];
    const second = a.closeCall ? a.reteach[1] : null;
    const cnt = (f) => f.held.length + f.likely.length;
    const ideaCounts = (fid) => {
      const c = {};
      a.learners.forEach((l) => { if (l.family === fid && (l.kind === 'held' || l.kind === 'likely')) (l.ideas || []).forEach((m) => { c[m] = (c[m] || 0) + 1; }); });
      return Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([m, n]) => `${pack.misconceptions[m].name} (${n})`);
    };
    const summary = [
      `Backtrace class view · ${a.pack} · ${a.n} learners${a.simulated ? ' · SIMULATED sample' : ''}`,
      `Gradebook view: average ${pct(a.meanScore)}, ${below} below 50%.`,
      ...(second ? [`Close call: ${top.name} (${cnt(top)}) and ${second.name} (${cnt(second)}) are within 2 learners. Plan to cover both.`] : []),
      ...a.reteach.map((f, i) => `${i + 1}. Reteach ${f.name}: ${f.held.length} hold it, ${f.likely.length} likely. [${f.held.concat(f.likely).join(', ')}]`),
      `Check in person: ${a.noPattern.length ? a.noPattern.join(', ') : 'nobody'}.`,
      `Certain but wrong: ${pct(a.overconfidence)} of "certain" answers.`
    ].join('\n');
    const msg = h('span', { class: 'muted', 'aria-live': 'polite' });
    return h('div', { id: 'out' },
      a.simulated ? h('p', { class: 'simflag', id: 'simflag' }, 'SIMULATED sample class. These 24 learners were generated by a script (about 40% planted with one idea, the rest competent, guessing, or holding a second idea). They are not real students.') : null,
      h('h2', { class: 'sec' }, 'Same class, two views'),
      h('div', { class: 'vs' },
        h('section', { class: 'card gb', 'aria-label': 'What a gradebook shows' }, h('p', { class: 'eyebrow dim' }, 'A gradebook shows'),
          h('p', { class: 'big' }, pct(a.meanScore)), h('p', {}, `class average · ${below} of ${a.n} below 50%`),
          h('p', { class: 'muted' }, 'Who is behind. Not why, and not what to teach on Monday.')),
        h('section', { class: 'card rootcard', id: 'reteach-first', 'aria-label': 'What Backtrace shows' }, h('p', { class: 'eyebrow' }, second ? 'Backtrace shows · close call, two ideas' : 'Backtrace shows · reteach first'),
          top ? [h('h3', { class: 'rt' }, second ? [top.name, h('span', { class: 'amp' }, ' + '), second.name] : top.name),
            second ? h('p', { class: 'closenote', id: 'close-call' }, `${cnt(top)} learners point at ${top.name}, ${cnt(second)} at ${second.name}. With a gap of 2 or fewer, the order is not reliable, so plan to cover both.`) : null,
            h('p', {}, h('b', {}, `${top.held.length} hold it`), `, ${top.likely.length} more likely. `, `${top.wrongAnswers} of the class's ${a.wrongTotal} wrong answers point at it.`),
            ideaCounts(top.id).length ? h('p', { class: 'muted' }, 'Most common forms: ' + ideaCounts(top.id).join(' · ')) : null]
            : h('p', {}, 'No shared wrong idea. Misses look individual, so small-group or one-to-one help fits better than a whole-class reteach.'))),
      h('h2', { class: 'sec' }, 'Reteach plan'),
      h('p', { class: 'muted' }, 'Ordered by how many learners hold or likely hold each idea. Ties go to the idea that sits earlier in the prerequisite map, because fixing a root clears what depends on it. Each group gets the repair card from the learner app.'),
      a.reteach.length ? h('ol', { class: 'plan' }, a.reteach.map((f) => h('li', { class: 'card' },
        h('h3', {}, f.name, ' ', h('span', { class: 'pill firm' }, `${f.held.length} hold`), ' ', h('span', { class: 'pill wob' }, `${f.likely.length} likely`)),
        h('p', { class: 'muted' }, pack.families[f.id].desc),
        f.held.length ? [h('p', { class: 'lbl' }, 'Group A · holds it (start here, use the repair card, then the re-test)'), chips(f.held)] : null,
        f.likely.length ? [h('p', { class: 'lbl' }, 'Group B · likely (ask one quick question to confirm first)'), chips(f.likely), f.oneSign.length ? h('p', { class: 'muted small' }, `${f.oneSign.length} of these showed it once, certain, on an idea this pack asks about only twice, and got almost everything else right: ${f.oneSign.join(', ')}.`) : null] : null)))
        : h('p', {}, 'Nobody holds a shared idea.'),
      h('h2', { class: 'sec' }, 'Check in person'),
      h('p', { class: 'muted' }, KIND.unsure[2] + ' Backtrace deliberately does not put a label on these learners.'),
      a.noPattern.length ? chips(a.noPattern) : h('p', {}, 'Nobody.'),
      h('h2', { class: 'sec' }, 'Where in the map it breaks'),
      h('p', { class: 'muted' }, 'Concepts in prerequisite order (foundations first). Bar = learners per status.'),
      h('div', { class: 'legend' }, [['k-m', 'wrong idea'], ['k-g', 'gap'], ['k-s', 'right but guessing'], ['k-o', 'solid']].map(([c, t]) => h('span', {}, h('i', { class: c }), t))),
      h('div', { class: 'cmap' }, a.concepts.map((c) => h('div', { class: 'crow' }, h('span', { class: 'cname' }, c.name), stack(c, a.n)))),
      a.splitters.length ? [h('h2', { class: 'sec' }, 'Questions to discuss with the whole class'),
        h('p', { class: 'muted' }, 'The questions most often answered wrong with "certain". Putting these on the board and asking "who is sure, and why?" surfaces the idea in the learners\' own words.'),
        h('ol', { class: 'splits' }, a.splitters.map((q) => h('li', {}, h('b', {}, q.prompt), h('br'), h('span', { class: 'muted' }, `${q.certainWrong} certain and wrong` + (q.topTagName ? ` · most from: ${q.topTagName}` : '')))))] : null,
      h('h2', { class: 'sec' }, 'Confidence'),
      h('p', {}, h('b', {}, pct(a.overconfidence)), ` of "certain" answers were wrong (${a.certainTotal} certain answers). ` + (a.overconfidence > 0.3 ? 'That is high: this class is often sure of wrong ideas, which is exactly what a misconception looks like.' : 'Most confident answers were right.')),
      h('details', { class: 'card' }, h('summary', {}, `Every learner (${a.n})`),
        h('div', { class: 'tblwrap' }, h('table', { class: 'lt' }, h('thead', {}, h('tr', {}, ['Learner', 'Score', 'Verdict', 'Idea'].map((t) => h('th', {}, t)))),
          h('tbody', {}, a.learners.map((l) => h('tr', {}, h('td', {}, l.label), h('td', {}, `${l.correct}/${l.total}`), h('td', {}, h('span', { class: 'pill ' + KIND[l.kind][1], title: KIND[l.kind][2] }, KIND[l.kind][0])), h('td', {}, l.family && (l.kind === 'held' || l.kind === 'likely') ? pack.families[l.family].name : '·'))))))),
      h('details', { class: 'card' }, h('summary', {}, 'What the verdicts mean'), h('ul', {}, Object.values(KIND).map(([t, , d]) => h('li', {}, h('b', {}, t + ': '), d)))),
      h('div', { class: 'row' }, h('button', { class: 'btn ghost', type: 'button', id: 'copy-sum', onclick: async () => { try { await navigator.clipboard.writeText(summary); msg.textContent = 'Copied.'; } catch (e) { msg.textContent = 'Copy blocked. Select the text below instead.'; } } }, 'Copy summary'), msg),
      h('pre', { class: 'receipt', id: 'class-summary' }, summary),
      h('p', { class: 'muted small' }, 'How far to trust this: the rules were checked on simulated learners only (see How we know). On simulated classes no random guesser landed in "holds it" and about 1 in 25 landed in "likely". That is why "likely" asks for one confirming question and only "holds it" is a firm call.'));
  }

  function render() {
    app.replaceChildren(
      h('p', { class: 'eyebrow' }, 'Class view · for teachers and tutors'),
      h('h1', {}, 'One reteach that fixes the most, and who needs it'),
      h('p', { class: 'lead' }, 'A gradebook tells you who scored low. Paste your learners\' Backtrace receipts and see the wrong idea behind the class\'s misses, which learners hold it, which ones are only guessing, and which question to put on the board.'),
      input(), st.result ? output(st.result) : null);
    window.BT.classState = st.result ? { n: st.result.n, top: st.result.reteach[0] && st.result.reteach[0].id, simulated: st.result.simulated } : null;
  }
  window.BT.classReady = true;
  render();
})();
