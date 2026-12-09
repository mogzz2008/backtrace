/* Interactive "poke it" demos. Every widget builds DOM with textContent only (no innerHTML), so pack text can never run as script. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((c) => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }
  function s(tag, attrs, ...kids) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) el.setAttribute(k, v);
    kids.flat().forEach((c) => { if (c != null) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }
  const fmt = (n) => (Math.round(n * 1000) / 1000).toString();

  const W = {};

  W.placetable = (spec) => {
    const out = h('div', { class: 'wg-place' });
    const input = h('input', { type: 'text', value: spec.num || '3.762', maxlength: '9', inputmode: 'decimal', 'aria-label': 'Type a decimal number', class: 'wg-input' });
    const left = ['ones', 'tens', 'hundreds', 'thousands'], right = ['tenths', 'hundredths', 'thousandths', 'ten-thousandths', 'hundred-thousandths'];
    function draw() {
      out.querySelector('.wg-cells')?.remove();
      const v = input.value.trim();
      const cells = h('div', { class: 'wg-cells' });
      if (!/^\d{1,4}(\.\d{1,5})?$/.test(v)) { cells.append(h('p', { class: 'muted' }, 'Type a number like 3.762 (up to 4 digits, then up to 5 after the point).')); out.append(cells); return; }
      const [a, b = ''] = v.split('.');
      [...a].forEach((d, i) => cells.append(h('div', { class: 'cell' }, h('b', {}, d), h('small', {}, left[a.length - 1 - i]))));
      cells.append(h('div', { class: 'cell pt' }, h('b', {}, '.'), h('small', {}, 'point')));
      [...b].forEach((d, i) => cells.append(h('div', { class: 'cell frac', style: null }, h('b', {}, d), h('small', {}, right[i]))));
      cells.querySelectorAll('.frac').forEach((c, i) => { c.style.animationDelay = i * 90 + 'ms'; });
      out.append(cells);
    }
    input.addEventListener('input', draw);
    out.append(h('label', { class: 'wg-label' }, 'Try your own number ', input), h('p', { class: 'muted' }, 'Each step right of the point is ten times smaller than the one before.'));
    draw();
    return out;
  };

  W.numberline = (spec) => {
    const out = h('div', { class: 'wg-nl' });
    let zoomed = false;
    const btn = h('button', { class: 'btn ghost sm', type: 'button' }, 'Zoom in');
    const svgBox = h('div', { class: 'wg-nl-svg' });
    const cap = h('p', { class: 'muted wg-cap', 'aria-live': 'polite' });
    const sorted = [...spec.points].sort((a, b) => a.v - b.v);
    function draw() {
      const [lo, hi] = zoomed ? spec.zoom : [spec.min, spec.max];
      const X = (v) => 30 + ((v - lo) / (hi - lo)) * 540;
      const svg = s('svg', { viewBox: '0 0 600 150', role: 'img', 'aria-label': 'Number line' });
      svg.append(s('line', { x1: 20, y1: 80, x2: 580, y2: 80, class: 'nl-axis' }));
      for (let i = 0; i <= 10; i++) {
        const v = lo + ((hi - lo) * i) / 10, x = X(v);
        svg.append(s('line', { x1: x, y1: 74, x2: x, y2: 86, class: 'nl-tick' }), s('text', { x, y: 106, class: 'nl-num', 'text-anchor': 'middle' }, fmt(v)));
      }
      spec.points.forEach((p, i) => {
        const x = X(p.v), up = i % 2 === 0;
        const g = s('g', { class: 'nl-pt' });
        const outer = s('g', { transform: `translate(${x},0)` }, g);
        g.append(s('line', { x1: 0, y1: 80, x2: 0, y2: up ? 46 : 114, class: 'nl-stem' }), s('circle', { cx: 0, cy: 80, r: 8, class: 'c' + (i % 3) }), s('text', { x: 0, y: up ? 36 : 134, 'text-anchor': 'middle', class: 'nl-lab' }, p.label));
        g.style.animationDelay = i * 140 + 'ms';
        svg.append(outer);
      });
      svgBox.replaceChildren(svg);
      btn.textContent = zoomed ? 'Zoom out' : 'Zoom in';
      cap.textContent = 'Smallest to largest: ' + sorted.map((p) => p.label).join('  <  ') + '. Further right means bigger.';
    }
    btn.addEventListener('click', () => { zoomed = !zoomed; draw(); });
    out.append(svgBox, h('div', { class: 'wg-row' }, btn), cap);
    draw();
    return out;
  };

  W.cutter = () => {
    const out = h('div', { class: 'wg-cut' });
    const range = h('input', { type: 'range', min: 1, max: 12, value: 2, 'aria-label': 'Number of equal pieces', class: 'wg-range' });
    const bar = h('div', { class: 'cut-bar', role: 'img' });
    const txt = h('p', { class: 'wg-big', 'aria-live': 'polite' });
    function draw() {
      const n = +range.value;
      bar.replaceChildren(...Array.from({ length: n }, (_, i) => h('i', { class: i === 0 ? 'on' : '' })));
      bar.setAttribute('aria-label', `A bar cut into ${n} equal pieces, one piece highlighted`);
      txt.textContent = `1/${n} of the bar is ${fmt(100 / n)}%`;
    }
    range.addEventListener('input', draw);
    out.append(h('label', { class: 'wg-label' }, 'Cut the bar into ', range, ' pieces'), bar, txt, h('p', { class: 'muted' }, 'Drag the slider. The bottom number goes up, and the highlighted piece shrinks.'));
    draw();
    return out;
  };

  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  W.fracadd = (spec) => {
    const out = h('div', { class: 'wg-fa' });
    const sel = h('select', { class: 'wg-input', 'aria-label': 'Pick a sum' }, spec.pairs.map((p, i) => h('option', { value: i }, `${p[0]}/${p[1]} + ${p[2]}/${p[3]}`)));
    const bars = h('div', { class: 'fa-bars' }), msg = h('p', { class: 'wg-big', 'aria-live': 'polite' });
    const bar = (label, n, d, cls) => h('div', { class: 'fa-row ' + (cls || '') }, h('span', { class: 'fa-lab' }, label), h('div', { class: 'fa-bar', role: 'img', 'aria-label': `${label}: ${fmt((n / d) * 100)}% of a whole` }, h('i', { class: 'fa-fill' })), h('span', { class: 'fa-val' }, `${n}/${d}`));
    function draw() {
      const [a, b, c, d] = spec.pairs[+sel.value];
      const wn = a + c, wd = b + d;
      const l = (b * d) / gcd(b, d), cn = a * (l / b) + c * (l / d), g = gcd(cn, l);
      const rows = [bar(`${a}/${b}`, a, b), bar(`${c}/${d}`, c, d), bar('"Add tops and bottoms"', wn, wd, 'bad'), bar('Correct sum', cn / g, l / g, 'good')];
      bars.replaceChildren(...rows);
      rows.forEach((r, i) => { const f = r.querySelector('.fa-fill'); const val = [a / b, c / d, wn / wd, cn / l][i]; f.style.width = '0%'; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.width = Math.min(100, val * 100) + '%'; })); });
      const big = Math.max(a / b, c / d), w = wn / wd;
      msg.textContent = w < big - 1e-9 ? `Adding made it smaller: ${wn}/${wd} is less than ${a / b >= c / d ? a + '/' + b : c + '/' + d}.` : `The "tops and bottoms" answer ${wn}/${wd} is just ${a}/${b} again. Adding got us nowhere.`;
    }
    sel.addEventListener('change', draw);
    out.append(h('label', { class: 'wg-label' }, 'Pick a sum ', sel), bars, msg);
    draw();
    return out;
  };

  W.strips = (spec) => {
    const out = h('div', { class: 'wg-strips' });
    const total = h('p', { class: 'wg-big', 'aria-live': 'polite' });
    let counted = 0, max = 0;
    spec.strips.forEach((st) => {
      const row = h('div', { class: 'strip' }, h('b', {}, st.label));
      const wrap = h('div', { class: 'strip-wrap' });
      for (let w = 0; w < st.wholes; w++) {
        const box = h('div', { class: 'whole' });
        for (let p = 0; p < st.parts; p++) {
          max++;
          const pc = h('button', { type: 'button', class: 'piece', 'aria-label': 'Count this piece' });
          pc.addEventListener('click', () => { if (pc.classList.toggle('counted')) counted++; else counted--; upd(); });
          box.append(pc);
        }
        wrap.append(box);
      }
      row.append(wrap); out.append(row);
    });
    function upd() { total.textContent = counted ? `Counted ${counted} pieces so far.` : `Tap the pieces to count them. How many halves fit into ${spec.strips[0].wholes} wholes?`; }
    out.append(total, h('div', { class: 'wg-row' }, h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { out.querySelectorAll('.piece').forEach((p) => p.classList.add('counted')); counted = max; total.textContent = `${max} pieces. ${spec.strips[0].wholes} ÷ 1/${spec.strips[0].parts} = ${max}. Dividing by a fraction made the answer bigger.`; } }, 'Count them all')));
    upd();
    return out;
  };

  function stepper(items, render) {
    const out = h('div', { class: 'wg-steps' });
    let n = 0;
    const list = h('ol', { class: 'steps-list' });
    const btn = h('button', { class: 'btn ghost sm', type: 'button' });
    function draw() {
      list.replaceChildren(...items.slice(0, n).map((it, i) => { const li = render(it, i); li.classList.add('in'); return li; }));
      btn.textContent = n === 0 ? 'Start' : n < items.length ? 'Next step' : 'Replay';
    }
    btn.addEventListener('click', () => { n = n >= items.length ? 0 : n + 1; draw(); });
    out.append(list, h('div', { class: 'wg-row' }, btn));
    draw();
    return out;
  }
  W.steps = (spec) => stepper(spec.steps, (st, i) => h('li', {}, h('b', {}, st.title || 'Step ' + (i + 1)), h('span', {}, st.body)));

  W.urlbar = (spec) => {
    const out = h('div', { class: 'wg-url' });
    out.append(h('div', { class: 'urlbar', role: 'img', 'aria-label': 'Browser address bar showing a padlock and ' + spec.url }, h('span', { class: 'lock' }, spec.lock ? '🔒' : '⚠️'), h('span', { class: 'url' }, spec.url)));
    out.append(stepper(spec.steps.map((t) => ({ body: t })), (st, i) => h('li', {}, h('b', {}, 'Step ' + (i + 1)), h('span', {}, st.body))));
    return out;
  };

  W.hashdemo = () => {
    const out = h('div', { class: 'wg-hash' });
    const input = h('input', { class: 'wg-input', value: 'hunter2', maxlength: '40', 'aria-label': 'Text to hash' });
    const a = h('code', { class: 'hex' }), b = h('code', { class: 'hex' }), note = h('p', { class: 'wg-big', 'aria-live': 'polite' }), dec = h('p', { class: 'muted' });
    const hex = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, '0')).join('');
    async function draw() {
      if (!(window.crypto && crypto.subtle)) { note.textContent = 'This demo needs a secure browser context (HTTPS).'; return; }
      const t = input.value, t2 = t + '.';
      const [x, y] = await Promise.all([hex(t), hex(t2)]);
      a.replaceChildren(...[...x].map((c) => h('span', {}, c)));
      b.replaceChildren(...[...y].map((c, i) => h('span', { class: c === x[i] ? '' : 'diff' }, c)));
      const d = [...y].filter((c, i) => c !== x[i]).length;
      note.textContent = `Adding one "." changed ${d} of 64 characters.`;
    }
    input.addEventListener('input', draw);
    const tryBtn = h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { dec.textContent = 'There is no key to decrypt with. All an attacker can do is guess inputs, hash them, and compare. Try typing different text and see: nothing points back to the original.'; } }, 'Try to decrypt it');
    out.append(h('label', { class: 'wg-label' }, 'Type anything ', input), h('p', { class: 'muted' }, 'SHA-256 of your text (computed in your browser, never sent anywhere). SHA-256 is used here only to show one-way and the avalanche effect: real password storage uses slow, salted hashes such as Argon2id (OWASP).'), a, h('p', { class: 'muted' }, 'SHA-256 of your text plus one dot:'), b, note, h('div', { class: 'wg-row' }, tryBtn), dec);
    draw();
    return out;
  };

  W.domainread = (spec) => {
    const out = h('div', { class: 'wg-dom' });
    const input = h('input', { class: 'wg-input wide', value: spec.url, maxlength: '120', spellcheck: 'false', 'aria-label': 'Type or paste a web address' });
    const view = h('div', { class: 'dom-view', 'aria-live': 'polite' }), msg = h('p', { class: 'wg-big' });
    const TWO = new Set(['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'co.jp', 'co.in', 'com.br']);
    function draw() {
      let u; try { u = new URL(/^[a-z]+:\/\//i.test(input.value.trim()) ? input.value.trim() : 'https://' + input.value.trim()); } catch (e) { view.replaceChildren(h('span', { class: 'muted' }, 'Type a web address, for example https://login.shop.example/signin')); msg.textContent = ''; return; }
      const labels = u.hostname.split('.'), keep = labels.length > 2 && TWO.has(labels.slice(-2).join('.')) ? 3 : 2, cut = Math.max(0, labels.length - keep);
      const real = labels.slice(cut).join('.'), front = labels.slice(0, cut).join('.');
      view.replaceChildren(h('span', { class: 'dom-dim' }, u.protocol + '//'), front ? h('span', { class: 'dom-front' }, front + '.') : null, h('b', { class: 'dom-real' }, real), h('span', { class: 'dom-dim' }, u.pathname + u.search));
      msg.textContent = front ? `This is a page on ${real}. "${front}" is only a label in front of it.` : `This is ${real} itself.`;
    }
    input.addEventListener('input', draw);
    out.append(h('label', { class: 'wg-label' }, 'Paste an address ', input), view, msg, h('p', { class: 'muted' }, 'Rule of thumb: read the host from the right, stopping at the first single slash. This simple version handles common cases; browsers use the Public Suffix List for the exact answer.'));
    draw();
    return out;
  };

  W.guesscalc = () => {
    const out = h('div', { class: 'wg-guess' });
    const RATE = 1e10;
    const len = h('input', { type: 'range', min: 3, max: 16, value: 4, class: 'wg-range', 'aria-label': 'Password length in characters' });
    const set = h('select', { class: 'wg-input', 'aria-label': 'Character set' }, h('option', { value: 26 }, 'a-z (26)'), h('option', { value: 62 }, 'letters + digits (62)'), h('option', { value: 94, selected: true }, 'all keyboard symbols (94)'));
    const words = h('input', { type: 'range', min: 2, max: 8, value: 5, class: 'wg-range', 'aria-label': 'Number of random words' });
    const A = h('div', { class: 'gc-card' }), B = h('div', { class: 'gc-card' });
    const human = (sec) => {
      if (sec < 1) return 'under a second';
      const u = [['seconds', 60], ['minutes', 60], ['hours', 24], ['days', 365], ['years', 1e3], ['thousand years', 1e3], ['million years', 1e3], ['billion years', 1e3]];
      let v = sec, i = 0; for (; i < u.length - 1 && v >= u[i][1]; i++) v /= u[i][1];
      return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${u[i][0]}`;
    };
    function draw() {
      const g1 = Math.pow(+set.value, +len.value), g2 = Math.pow(7776, +words.value);
      const card = (el, title, g, cls) => { el.className = 'gc-card ' + cls; el.replaceChildren(h('b', {}, title), h('span', { class: 'gc-num' }, g.toExponential(1).replace('e+', ' × 10^')), h('span', { class: 'muted' }, 'possible passwords'), h('span', { class: 'gc-time' }, 'Worst case at 10 billion guesses/sec: ' + human(g / 2 / RATE))); };
      card(A, `${len.value} random characters`, g1, g1 / 2 / RATE < 3600 ? 'weak' : 'ok');
      card(B, `${words.value} random words`, g2, g2 / 2 / RATE < 3600 ? 'weak' : 'ok');
    }
    [len, set, words].forEach((e) => e.addEventListener('input', draw));
    out.append(h('div', { class: 'gc-ctl' }, h('label', { class: 'wg-label' }, 'Length ', len), h('label', { class: 'wg-label' }, 'Characters ', set), h('label', { class: 'wg-label' }, 'Words ', words)), h('div', { class: 'gc-grid' }, A, B), h('p', { class: 'muted' }, 'Assumptions: every character or word is picked at random, and the attacker can make 10 billion guesses per second against a poorly protected hash. Human-made patterns such as P@ssw0rd! are not random, and crackers try them first.'));
    draw();
    return out;
  };

  window.BT = window.BT || {};
  window.BT.h = h; window.BT.s = s;
  window.BT.renderWidget = (spec) => (W[spec.type] ? W[spec.type](spec) : h('p', { class: 'muted' }, 'No demo for this one.'));
})();
