/* VisualCS simulation — attribute grammars: parse tree, attribute slots (inherited down, synthesized up), the dependency (functional) graph, data-flow passes, lazy evaluation with a stack, and the comparison (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('attribute-grammars', function (kit) {
    const A = VCS.attr, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'A binary numeral’s parse tree decorated with attributes, its dependency graph and two evaluation orders');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const ncol = n => (n.kind === 'B' ? GREEN : n.kind === 'L' ? BLUE : PURPLE);
    const acol = a => (a.kind === 'inh' ? AMBER : BLUE);
    let src = A.SAMPLE, R;
    const fmt = v => String(+(+v).toFixed(4));
    function build() {
      R = A.analyse(src);
      const nI = Object.keys(R.I).length;
      return [
        { s: 0, ph: 'tree', t: `Parse tree of ${src}`, x: 'N splits at the point into two bit lists. L is left recursive, so each list leans left; every leaf B is one bit. The grammar alone cannot tell a bit its place value.' },
        { s: 1, ph: 'slots', t: `Attribute slots: ${nI} instances`, x: 'Every node gets the attributes of its symbol. Amber (left of a node) = inherited scale, flowing down from the parent. Blue (right) = synthesized val and len, flowing up from the children.' },
        { s: 2, ph: 'graph', t: 'Dependency (functional) graph', x: 'Each semantic rule draws arrows from the attributes it reads to the one it defines. Note the fraction list: its len flows up, then turns into the scale flowing back down. The graph is acyclic, so it can be evaluated.' },
        { s: 3, ph: 'flow', t: `Data-flow evaluation: ${R.F.passes.length} passes, ${R.F.evals} values`, x: 'Each pass evaluates every function whose inputs were already known (constants first). No stack is needed, but every attribute is computed — needed or not.' },
        { s: 4, ph: 'lazy', t: `Lazy evaluation from N.val: ${R.Z.evals} values`, x: 'Start at the wanted attribute. If an input is missing, push it on the stack and chase it; when all inputs are known, compute and pop. Attributes nobody asks for stay grey.' },
        { s: 5, ph: 'cmp', t: `${src}₂ = ${fmt(R.value)}`, x: 'Both strategies give the same value — the meaning is fixed by the rules, not by the order. Lazy evaluation did less work; data flow needed no stack.', end: true }
      ];
    }
    function pos(Nodes) { const m = new Map(Nodes.map(q => [q.n.id, q])); return (key) => { const a = R.I[key], q = m.get(a.node.id); const dx = a.name === 'scale' ? -34 : 34, dy = a.name === 'len' ? 11 : a.name === 'val' && a.node.kind === 'L' ? -11 : 0; return [q.px + dx, q.py + dy]; }; }
    function chip(ctx, x, y, text, col, state) {
      const th = plot.theme(); ctx.font = '700 10px ui-monospace, Consolas, monospace'; const w = Math.max(34, ctx.measureText(text).width + 8);
      ctx.save(); ctx.fillStyle = th.surface; ctx.fillRect(x - w / 2, y - 9, w, 18); ctx.fillStyle = VCS.rgba(state === 'cur' ? RED : state === 'done' ? col : GREY, state === 'idle' ? 0.08 : 0.2); ctx.fillRect(x - w / 2, y - 9, w, 18);
      ctx.strokeStyle = state === 'cur' ? RED : state === 'idle' ? GREY : col; ctx.lineWidth = state === 'cur' ? 2.4 : 1.2; ctx.strokeRect(x - w / 2, y - 9, w, 18); ctx.restore();
      plot.label(ctx, text, x, y + 4, { size: 10, mono: true, weight: 800, align: 'center', color: state === 'idle' ? GREY : state === 'cur' ? RED : col });
    }
    const short = a => (a.name === 'scale' ? 's' : a.name === 'val' ? 'v' : 'len');
    function decorate(ctx, P, vals, cur, opt = {}) {
      Object.keys(R.I).forEach(k => {
        const a = R.I[k], [x, y] = P(k), has = k in vals;
        chip(ctx, x, y, `${short(a)}=${has ? fmt(vals[k]) : '?'}`, acol(a), k === cur ? 'cur' : has ? 'done' : opt.dim && opt.dim(k) ? 'idle' : 'idle');
      });
    }
    function edges(ctx, P, upto, hl) {
      let c = 0;
      Object.keys(R.I).forEach(k => R.I[k].deps.forEach(d => {
        if (c++ >= upto) return;
        const [x1, y1] = P(d), [x2, y2] = P(k), same = R.I[k].node === R.I[d].node, on = hl && hl(k, d);
        plot.arrow(ctx, x1, y1 + (same ? 9 : 0), x2, y2 + (same ? 9 : 0), on ? RED : VCS.rgba(R.I[k].kind === 'inh' ? AMBER : BLUE, hl ? 0.28 : 0.7), { r1: 14, r2: 16, w: on ? 2.4 : 1.3, bend: same ? -0.5 : 0, size: 10 });
      }));
      return c;
    }
    const BOX = { x: 40, y: 26, w: 650, h: 340 };
    const tree = (ctx, extra = {}) => plot.tree(ctx, R.T, BOX, { r: 14, color: ncol, maxDy: 64, text: n => n.label, ...extra });
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${Object.keys(R.I).length} attribute instances</span><span class="ht-pill b">data flow ${R.F.evals} evals / ${R.F.passes.length} passes</span><span class="ht-pill">lazy ${R.Z.evals} evals</span><span class="ht-pill g">value ${fmt(R.value)}</span>`;
      const X = 735;
      if (fr.ph === 'tree') {
        const n = plot.treeLayout(R.T).nodes.length; plot.tree(ctx, R.T, { x: 40, y: 26, w: 480, h: 340 }, { r: 16, color: ncol, maxDy: 64, upto: Math.ceil(t * n) }); const X = 580;
        plot.label(ctx, 'grammar and semantic rules', X, 30, { size: 13, weight: 800 });
        A.RULES.forEach(([p, r], k) => { plot.label(ctx, p, X, 58 + k * 52, { size: 13, mono: true, weight: 800, color: PURPLE }); r.split(';  ').forEach((s, j) => plot.label(ctx, s, X + 10 + (j % 2) * 200, 76 + k * 52 + Math.floor(j / 2) * 15, { size: 10, mono: true, color: th.muted })); });
        calc.textContent = `${R.T.kids.length === 2 ? 'integer part and fraction part' : 'integer part only'} — ${src.replace('.', '').length} bits as leaves`;
        return;
      }
      const Nodes = tree(ctx, { color: n => VCS.rgba(ncol(n), 0.9) }), P = pos(Nodes);
      if (fr.ph === 'slots') {
        const keys = Object.keys(R.I), k = Math.ceil(t * keys.length);
        keys.slice(0, k).forEach(key => { const a = R.I[key], [x, y] = P(key); chip(ctx, x, y, `${short(a)}=?`, acol(a), 'done'); });
        plot.label(ctx, 'inherited (from parent)', X, 50, { size: 13, weight: 800, color: AMBER }); plot.label(ctx, 's = scale: the power of 2 for this position', X, 70, { size: 11, color: th.muted }); plot.label(ctx, '⬇ flows down the tree', X, 90, { size: 12, weight: 800, color: AMBER });
        plot.label(ctx, 'synthesized (from children)', X, 140, { size: 13, weight: 800, color: BLUE }); plot.label(ctx, 'v = val: the number this subtree denotes', X, 160, { size: 11, color: th.muted }); plot.label(ctx, 'len: number of bits in a list', X, 178, { size: 11, color: th.muted }); plot.label(ctx, '⬆ flows up the tree', X, 198, { size: 12, weight: 800, color: BLUE });
        plot.label(ctx, `${keys.filter(q => R.I[q].kind === 'inh').length} inherited + ${keys.filter(q => R.I[q].kind === 'syn').length} synthesized`, X, 250, { size: 13, mono: true, weight: 800 });
        calc.textContent = 'every slot is still unknown — the rules say how to fill each one from its neighbours';
        return;
      }
      if (fr.ph === 'graph') {
        const total = Object.keys(R.I).reduce((s, k) => s + R.I[k].deps.length, 0);
        decorate(ctx, P, {}, null); edges(ctx, P, Math.ceil(t * total)); decorate(ctx, P, {}, null);
        const consts = Object.keys(R.I).filter(k => !R.I[k].deps.length);
        plot.label(ctx, `${Object.keys(R.I).length} functions, ${total} edges`, X, 40, { size: 13, weight: 800 });
        plot.label(ctx, 'sources (no inputs):', X, 70, { size: 12, weight: 800, color: th.muted }); consts.forEach((k, j) => plot.label(ctx, A.name(R.I, k), X + 10, 92 + j * 18, { size: 11, mono: true, color: acol(R.I[k]) }));
        plot.label(ctx, 'amber arrows: scale passed down', X, 100 + consts.length * 18 + 20, { size: 12, weight: 800, color: AMBER });
        plot.label(ctx, 'blue arrows: val/len passed up', X, 100 + consts.length * 18 + 40, { size: 12, weight: 800, color: BLUE });
        calc.textContent = 'acyclic ⇒ a topological order exists; B.val waits for B.scale, which waits for the list above it';
        return;
      }
      if (fr.ph === 'flow') {
        const np = R.F.passes.length, k = Math.max(1, Math.ceil(t * np)), done = {}, last = new Set(R.F.passes[k - 1]);
        R.F.passes.slice(0, k).flat().forEach(q => { done[q] = R.F.val[q]; });
        edges(ctx, P, 1e9, (to) => last.has(to));
        Object.keys(R.I).forEach(q => { const a = R.I[q], [x, y] = P(q), has = q in done; chip(ctx, x, y, `${short(a)}=${has ? fmt(done[q]) : '?'}`, acol(a), last.has(q) ? 'cur' : has ? 'done' : 'idle'); });
        plot.label(ctx, 'pass  new values', X, 36, { size: 12, weight: 800 });
        R.F.passes.forEach((p, j) => { const y = 58 + j * Math.min(22, 320 / np); ctx.fillStyle = VCS.rgba(j < k ? (j === k - 1 ? RED : GREEN) : GREY, 0.25); ctx.fillRect(X + 40, y - 11, p.length * 14, 14); plot.label(ctx, `${j + 1}`, X, y, { size: 11, mono: true, weight: 800 }); plot.label(ctx, `${p.length}`, X + 46 + p.length * 14, y, { size: 11, mono: true, color: th.muted }); });
        calc.textContent = `pass ${k}: computed ${[...last].map(q => A.name(R.I, q)).slice(0, 5).join(', ')}${last.size > 5 ? ` … (${last.size})` : ''}`;
        return;
      }
      if (fr.ph === 'lazy') {
        const tr = R.Z.trace, k = Math.max(1, Math.ceil(t * tr.length)), step = tr[k - 1], done = {};
        tr.slice(0, k).forEach(s => { if (s.done) done[s.done] = R.Z.val[s.done]; });
        const top = step.done || step.stack[step.stack.length - 1], onStack = new Set(step.stack);
        edges(ctx, P, 1e9, (to, from) => onStack.has(to) && onStack.has(from));
        Object.keys(R.I).forEach(q => { const a = R.I[q], [x, y] = P(q), has = q in done; chip(ctx, x, y, `${short(a)}=${has ? fmt(done[q]) : onStack.has(q) ? '…' : '?'}`, acol(a), q === top ? 'cur' : has ? 'done' : 'idle'); });
        plot.label(ctx, `step ${k}/${tr.length}: ${step.act.replace(/\d+\.[a-z]+/g, m => (R.I[m] ? A.name(R.I, m) : m))}`, X - 20, 36, { size: 11, mono: true, weight: 800, color: step.done ? GREEN : RED });
        plot.label(ctx, 'stack (top first)', X, 62, { size: 12, weight: 800, color: th.muted });
        step.stack.slice().reverse().slice(0, 13).forEach((q, j) => { ctx.fillStyle = VCS.rgba(j ? GREY : RED, 0.15); ctx.fillRect(X, 72 + j * 22, 200, 19); plot.label(ctx, A.name(R.I, q), X + 6, 86 + j * 22, { size: 11, mono: true, weight: 800, color: acol(R.I[q]) }); });
        if (!step.stack.length) plot.label(ctx, '(empty — done)', X, 90, { size: 12, color: GREEN, weight: 800 });
        calc.textContent = `${Object.keys(done).length} computed so far · stack depth ${step.stack.length}`;
        return;
      }
      // compare
      Object.keys(R.I).forEach(q => { const a = R.I[q], [x, y] = P(q), lz = q in R.Z.val; chip(ctx, x, y, `${short(a)}=${fmt(R.F.val[q])}`, acol(a), lz ? 'done' : 'idle'); });
      const tot = Object.keys(R.I).length, bw = 230;
      [['data flow', R.F.evals, BLUE], ['lazy', R.Z.evals, GREEN]].forEach(([nm, v, col], j) => { const y = 50 + j * 46; plot.label(ctx, nm, X, y, { size: 12, weight: 800 }); ctx.fillStyle = VCS.rgba(col, 0.8); ctx.fillRect(X, y + 6, bw * (v / tot) * Math.min(1, t * 1.4), 18); plot.label(ctx, `${v}/${tot}`, X + 6 + bw * (v / tot), y + 20, { size: 11, mono: true, weight: 800 }); });
      plot.label(ctx, 'grey chips: never needed by lazy', X, 160, { size: 11, weight: 800, color: GREY });
      const bits = Object.keys(R.I).filter(q => R.I[q].node.kind === 'B' && R.I[q].name === 'val').map(q => fmt(R.F.val[q]));
      plot.label(ctx, 'N.val = Σ bit · 2^scale', X, 200, { size: 13, weight: 800, color: PURPLE });
      for (let j = 0; j * 4 < bits.length; j++) plot.label(ctx, (j ? '+ ' : '= ') + bits.slice(j * 4, j * 4 + 4).join(' + '), X, 224 + j * 20, { size: 12, mono: true });
      plot.label(ctx, `= ${fmt(R.value)}`, X, 228 + Math.ceil(bits.length / 4) * 20, { size: 18, mono: true, weight: 800, color: GREEN });
      calc.textContent = `same answer ${fmt(R.value)}; lazy skipped ${R.Z.skipped.length} attribute${R.Z.skipped.length === 1 ? '' : 's'} (${R.Z.skipped.map(q => A.name(R.I, q)).join(', ') || 'none'})`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'flow' || fr.ph === 'lazy' ? 1700 : 1200, tt => draw(i, fr, tt)); }
    ['1101.01', '101.1', '11.11', '1.0001', '1101'].forEach(s => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, s); b.addEventListener('click', () => { src = s; inp.value = s; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'binary numeral'));
    const inp = kit.h('input', { type: 'text', value: src, style: 'width:8rem', 'aria-label': 'Binary numeral' }); ctrl.appendChild(inp);
    inp.addEventListener('change', () => { const v = inp.value.trim(); src = /^[01]{1,6}(\.[01]{1,5})?$/.test(v) ? v : A.SAMPLE; inp.value = src; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
