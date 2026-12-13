/* VisualCS simulation — AST construction: transduction rules, the stack of trees after every Read/BuildTree, the final AST, derivation tree vs AST, associativity shapes and post-order evaluation (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('ast-construction', function (kit) {
    const A = VCS.astc, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Building an abstract syntax tree with a stack of trees, compared with the derivation tree, and evaluating it');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const OPS = ['+', '−', '*', '/', '^', 'neg'];
    const ncol = n => (OPS.includes(n.label) ? (n.label === 'neg' ? AMBER : PURPLE) : /^[A-Z]$/.test(n.label) ? GREY : GREEN);
    let src = A.SAMPLE, R, Ev;
    function build() {
      R = A.build(src); Ev = R.ast ? A.evaluate(R.ast) : null;
      return [
        { s: 0, ph: 'rules', t: 'String-to-tree transduction grammar', x: 'Rules marked ⇒ N build a node N from the trees their right side produced; unmarked rules (E → T, P → ( E )) build nothing — they only route.' },
        { s: 1, ph: 'stack', t: `Stack of trees: ${R.ev.length} operations`, x: 'Read(x) pushes a one-node tree. BuildTree(N, n) pops the top n trees and pushes a new N node with them as children. Watch partial trees merge from the bottom up.' },
        { s: 2, ph: 'ast', t: R.ast ? `The AST: ${A.count(R.ast)} nodes` : 'Syntax error — no AST', x: 'Exactly one tree is left on the stack. Operators are internal nodes, operands are leaves; parentheses have disappeared into the shape.' },
        { s: 3, ph: 'dt', t: R.ast ? `Derivation tree (${A.count(R.dt)} nodes) vs AST (${A.count(R.ast)} nodes)` : 'Syntax error', x: 'The derivation tree keeps every chain E → T → F → P and every parenthesis. The AST keeps only what affects meaning.' },
        { s: 4, ph: 'assoc', t: 'Associativity comes from the grammar’s shape', x: 'The loop E → T (− T)* calls BuildTree after each term, so subtraction leans left. F → P ^ F recurses on the right, so ^ leans right.' },
        { s: 5, ph: 'eval', t: R.ast ? `Post-order evaluation = ${Ev.v}` : 'Syntax error', x: 'Each node is evaluated after its children — the same order as the BuildTree calls. Values: a=8 b=4 c=2 d=3 e=1 x=5 y=7 z=6.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${R.toks.length - 1} tokens</span>${R.ast ? `<span class="ht-pill b">AST ${A.count(R.ast)} nodes</span><span class="ht-pill">derivation tree ${A.count(R.dt)} nodes</span><span class="ht-pill g">value ${Ev.v}</span>` : `<span class="ht-pill">error: ${R.err[0]}</span>`}`;
      if (fr.ph === 'rules') {
        A.RULES.forEach((r, k) => plot.label(ctx, r, 30, 36 + k * 26, { size: 14, mono: true, weight: 700, color: r.includes('⇒') ? PURPLE : th.muted }));
        const n = Math.ceil(t * (R.toks.length - 1));
        plot.label(ctx, 'input tokens', 470, 36, { size: 13, weight: 800, color: th.muted });
        R.toks.slice(0, n).forEach((tk, k) => { const x = 470 + (k % 10) * 48, y = 52 + Math.floor(k / 10) * 36; ctx.fillStyle = VCS.rgba(OPS.includes(tk) || '()'.includes(tk) ? PURPLE : GREEN, 0.15); ctx.fillRect(x, y, 44, 28); plot.label(ctx, tk, x + 22, y + 19, { size: 14, mono: true, weight: 800, align: 'center' }); });
        plot.label(ctx, 'purple = builds a node · grey = routes only', 470, 200, { size: 12, weight: 800, color: th.muted });
        calc.textContent = 'E and T use loops (left associative); F → P ^ F is right recursive (right associative); P → − P builds a unary neg node';
        return;
      }
      if (fr.ph === 'stack') {
        if (!R.ev.length) { plot.label(ctx, 'nothing to build', 40, 200, { size: 16, color: RED }); return; }
        const k = Math.min(R.ev.length - 1, Math.floor(t * R.ev.length)), e = R.ev[k], st = e.stack;
        const from = Math.max(0, k - 13); R.ev.slice(from, k + 1).forEach((q, j) => plot.label(ctx, `${from + j + 1}. ${q.act}`, 20, 30 + j * 22, { size: 12, mono: true, weight: from + j === k ? 800 : 500, color: from + j === k ? (q.built ? PURPLE : GREEN) : th.text }));
        plot.line(ctx, [[230, 16], [230, 380]], th.axis, 1, [4, 4]);
        plot.label(ctx, 'stack of trees (bottom → top)', 250, 24, { size: 12, weight: 800, color: th.muted });
        const w = Math.min(240, 730 / Math.max(1, st.length));
        st.forEach((tr, j) => {
          const x = 250 + j * w, top = j === st.length - 1;
          ctx.fillStyle = VCS.rgba(top ? AMBER : GREY, top ? 0.12 : 0.06); ctx.fillRect(x, 36, w - 8, 340);
          plot.tree(ctx, tr, { x: x + 4, y: 44, w: w - 16, h: 320 }, { r: Math.min(13, w / 8), size: 10, color: ncol, maxDy: 48 });
        });
        calc.textContent = `${e.act}: stack now holds ${st.length} tree${st.length === 1 ? '' : 's'}` + (e.built ? ` — the top ${e.act.match(/, (\d)\)/)[1]} were joined under “${e.built}”` : ' — a new leaf');
        return;
      }
      if (!R.ast) { plot.label(ctx, `Syntax error: ${R.err[0]}`, 40, 200, { size: 16, weight: 800, color: RED }); calc.textContent = 'fix the expression to build an AST'; return; }
      if (fr.ph === 'ast') {
        plot.tree(ctx, R.ast, { x: 60, y: 20, w: 600, h: 320 }, { r: 18, upto: Math.ceil(t * A.count(R.ast)), color: ncol, maxDy: 70 });
        plot.label(ctx, 'fully parenthesised:', 700, 60, { size: 13, weight: 800 });
        const inf = A.infix(R.ast); for (let k = 0; k * 30 < inf.length; k++) plot.label(ctx, inf.slice(k * 30, k * 30 + 30), 700, 84 + k * 20, { size: 12, mono: true });
        plot.label(ctx, 'postfix (= BuildTree order):', 700, 200, { size: 13, weight: 800 });
        plot.label(ctx, A.postfix(R.ast).join(' '), 700, 224, { size: 13, mono: true, color: PURPLE });
        calc.textContent = `${A.count(R.ast)} nodes: ${A.postfix(R.ast).filter(x => OPS.includes(x)).length} operators, ${A.postfix(R.ast).filter(x => !OPS.includes(x)).length} operands`;
        return;
      }
      if (fr.ph === 'dt') {
        plot.label(ctx, `derivation tree — ${A.count(R.dt)} nodes`, 20, 20, { size: 13, weight: 800, color: th.muted });
        plot.tree(ctx, R.dt, { x: 10, y: 28, w: 640, h: 360 }, { r: 9, size: 8, upto: Math.ceil(t * A.count(R.dt)), color: ncol, maxDy: 32 });
        plot.line(ctx, [[665, 16], [665, 380]], th.axis, 1, [4, 4]);
        plot.label(ctx, `AST — ${A.count(R.ast)} nodes`, 680, 20, { size: 13, weight: 800, color: PURPLE });
        plot.tree(ctx, R.ast, { x: 680, y: 34, w: 310, h: 260 }, { r: 14, size: 10, color: ncol, maxDy: 56 });
        calc.textContent = `the AST is ${Math.round((1 - A.count(R.ast) / A.count(R.dt)) * 100)}% smaller: chains E → T → F → P, parentheses and operator leaves are folded away`;
        return;
      }
      if (fr.ph === 'assoc') {
        [['a − b − c', BLUE, 'loop: left associative'], ['c ^ d ^ e', RED, 'right recursion: right associative']].forEach(([s, col, why], k) => {
          const r = A.build(s), x0 = 30 + k * 500;
          plot.label(ctx, s, x0, 30, { size: 16, mono: true, weight: 800, color: col });
          plot.label(ctx, why, x0, 52, { size: 12, weight: 800, color: th.muted });
          plot.tree(ctx, r.ast, { x: x0 + 40, y: 70, w: 360, h: 230 }, { r: 18, upto: Math.ceil(t * A.count(r.ast)), color: ncol, maxDy: 80 });
          plot.label(ctx, `${A.infix(r.ast)} = ${A.evaluate(r.ast).v}`, x0, 350, { size: 14, mono: true, weight: 800, color: col });
          plot.label(ctx, r.ev.map(e => e.act.replace('BuildTree', 'BT').replace('Read', 'R')).join(' '), x0, 376, { size: 10, mono: true, color: th.muted });
        });
        plot.line(ctx, [[500, 20], [500, 380]], th.axis, 1, [4, 4]);
        calc.textContent = 'a − b − c = (8 − 4) − 2 = 2 (not 8 − (4 − 2) = 6); c ^ d ^ e = 2 ^ (3 ^ 1) = 8';
        return;
      }
      // eval
      const ord = Ev.order, k = Math.max(1, Math.ceil(t * ord.length)), done = new Map(ord.slice(0, k).map(o => [o.n, o.v])), cur = ord[k - 1];
      plot.tree(ctx, R.ast, { x: 60, y: 20, w: 600, h: 310 }, { r: 18, color: ncol, maxDy: 70, hl: n => cur && n === cur.n, sub: n => (done.has(n) ? '= ' + +done.get(n).toFixed(4) : '') });
      const x0 = 700; plot.label(ctx, 'post-order', x0, 40, { size: 13, weight: 800 });
      ord.slice(0, k).filter(o => o.n.kids.length).forEach((o, j) => plot.label(ctx, `${o.n.label}(${o.n.kids.map(c => +Ev.order.find(q => q.n === c).v.toFixed(4)).join(', ')}) = ${+o.v.toFixed(4)}`, x0, 66 + j * 22, { size: 12, mono: true, color: o === cur ? AMBER : th.text, weight: o === cur ? 800 : 500 }));
      calc.textContent = k === ord.length ? `result ${Ev.v} — each operator saw its operands’ values before computing its own` : `visiting ${cur.n.label} → ${+cur.v.toFixed(4)}`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'stack' || fr.ph === 'eval' ? 1700 : 1300, tt => draw(i, fr, tt)); }
    ['a − b − c * ( d + e ) ^ 2', '− − a + b', 'x * ( y − z ) / 2', 'a + * b'].forEach(s => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, s); b.addEventListener('click', () => { src = s; inp.value = s; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'expression'));
    const inp = kit.h('input', { type: 'text', value: src, style: 'width:14rem', 'aria-label': 'Expression' }); ctrl.appendChild(inp);
    inp.addEventListener('change', () => { src = inp.value.slice(0, 40) || A.SAMPLE; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
