/* VisualCS simulation — RPAL standardization: the parsed AST, the rule set, every rewrite firing (before → after), the standardized tree and its lambda-term reading (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('rpal-standardization', function (kit) {
    const R = VCS.rpal, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'An RPAL program’s abstract syntax tree rewritten step by step into its standardized tree');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const SUGAR = ['let', 'where', 'function_form', 'within', 'and', 'rec', '@', '='];
    const ncol = n => (n.label === 'gamma' ? BLUE : n.label === 'lambda' ? PURPLE : n.label === '<Y*>' ? RED : SUGAR.includes(n.label) ? AMBER : /^</.test(n.label) ? GREEN : GREY);
    const txt = n => R.short(n.label);
    let src = R.PROGRAMS.fact, P, err;
    function build() {
      err = null; try { P = R.pipeline(src); } catch (e) { err = e.message; P = null; }
      if (!P) return [{ s: 0, ph: 'err', t: 'Syntax error', x: err, end: true }];
      const fr = [
        { s: 0, ph: 'ast', t: `AST: ${R.size(P.ast)} nodes from ${P.tokens} tokens`, x: 'The recursive-descent parser builds a syntax-shaped tree. Amber nodes are binding sugar (let, where, function_form, rec, and, within, @, =) that the CSE machine cannot execute.' },
        { s: 1, ph: 'rules', t: 'The standardization rules', x: 'Each sugar node has exactly one rewrite. Highlighted rules are the ones this program needs, in the order the post-order walk will fire them.' }
      ];
      P.steps.forEach((s, k) => fr.push({ s: 2, ph: 'step', k, t: `Rewrite ${k + 1}/${P.steps.length}: ${s.rule}`, x: s.text }));
      fr.push({ s: 3, ph: 'st', t: `Standardized tree: ${R.size(P.st)} nodes`, x: 'Only γ (blue), λ (purple), Y* (red), operators, tuples and leaves remain. Every binding is now a λ waiting for a γ to supply its value.' });
      fr.push({ s: 4, ph: 'term', t: 'Reading the ST as a lambda term', x: 'γ(f, x) is the application (f x); λ(x, b) is the abstraction λx.b. The whole program is a single lambda-calculus expression.' });
      fr.push({ s: 5, ph: 'cmp', t: `AST ${R.size(P.ast)} → ST ${R.size(P.st)} nodes`, x: 'Side by side: the syntax-shaped tree and the evaluation-shaped tree compute the same thing.', end: true });
      return fr;
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.ph === 'err') { head.innerHTML = '<span class="ht-pill r">syntax error</span>'; plot.label(ctx, err, 30, 200, { size: 15, weight: 800, color: RED }); calc.textContent = 'fix the program and press Enter'; return; }
      head.innerHTML = `<span class="ht-pill">${P.tokens} tokens</span><span class="ht-pill">AST ${R.size(P.ast)}</span><span class="ht-pill b">${P.steps.length} rewrites</span><span class="ht-pill">ST ${R.size(P.st)}</span>${P.run ? `<span class="ht-pill g">runs → ${P.run.out.length ? 'prints ' + P.run.out.join(' ') : R.show(P.run.result)}</span>` : ''}`;
      const big = (tree, box, extra = {}) => plot.tree(ctx, tree, box, { r: 14, size: 10, color: ncol, text: txt, maxDy: 46, ...extra });
      if (fr.ph === 'ast') {
        big(P.ast, { x: 20, y: 18, w: 640, h: 360 }, { upto: Math.ceil(t * R.size(P.ast)) });
        plot.label(ctx, 'source', 690, 30, { size: 13, weight: 800 });
        const words = src.split(' '); let line = '', y = 52; words.forEach(w => { if ((line + w).length > 34) { plot.label(ctx, line, 690, y, { size: 12, mono: true }); y += 18; line = ''; } line += w + ' '; }); plot.label(ctx, line, 690, y, { size: 12, mono: true });
        plot.label(ctx, 'RPAL listing (first lines)', 690, y + 36, { size: 13, weight: 800 });
        R.dots(P.ast).slice(0, 13).forEach((l, k) => plot.label(ctx, l, 690, y + 58 + k * 17, { size: 11, mono: true, color: th.muted }));
        calc.textContent = `${R.size(P.ast)} nodes, of which ${(function c(n) { return (SUGAR.includes(n.label) ? 1 : 0) + n.kids.reduce((s, k) => s + c(k), 0); })(P.ast)} are binding sugar`;
        return;
      }
      if (fr.ph === 'rules') {
        const used = P.steps.map(s => s.rule);
        Object.entries(R.RULES).forEach(([k, v], j) => {
          const on = used.includes(k), y = 34 + j * 44, show = t * 8 > j;
          if (!show) return;
          ctx.fillStyle = VCS.rgba(on ? AMBER : GREY, on ? 0.16 : 0.06); ctx.fillRect(20, y - 20, 960, 36);
          plot.label(ctx, k, 34, y + 3, { size: 14, mono: true, weight: 800, color: on ? AMBER : th.muted });
          plot.label(ctx, v, 170, y + 3, { size: 14, mono: true, weight: on ? 800 : 500, color: on ? th.text : th.muted });
          if (on) plot.label(ctx, used.map((u, q) => (u === k ? '#' + (q + 1) : '')).filter(Boolean).join(' '), 960, y + 3, { size: 12, weight: 800, align: 'right', color: AMBER });
        });
        calc.textContent = `this program fires: ${used.join(' → ') || 'nothing (already standard)'}`;
        return;
      }
      if (fr.ph === 'step') {
        const s = P.steps[fr.k];
        plot.label(ctx, 'before', 20, 22, { size: 13, weight: 800, color: AMBER });
        big(s.before, { x: 20, y: 30, w: 420, h: 300 }, { maxDy: 52 });
        const ax = 470; plot.arrow(ctx, ax, 180, ax + 50 * Math.min(1, t * 2), 180, AMBER, { w: 3 });
        plot.label(ctx, s.rule, ax + 25, 160, { size: 12, mono: true, weight: 800, align: 'center', color: AMBER });
        plot.label(ctx, 'after', 550, 22, { size: 13, weight: 800, color: BLUE });
        if (t > 0.3) big(s.after, { x: 550, y: 30, w: 430, h: 300 }, { maxDy: 52, upto: Math.ceil(((t - 0.3) / 0.7) * R.size(s.after)) });
        plot.label(ctx, s.text, 500, 380, { size: 13, mono: true, weight: 800, align: 'center', color: th.text });
        calc.textContent = `${R.term(s.before).slice(0, 70)}  ⇒  ${R.term(s.after).slice(0, 70)}`;
        return;
      }
      if (fr.ph === 'st') {
        big(P.st, { x: 20, y: 18, w: 960, h: 360 }, { upto: Math.ceil(t * R.size(P.st)), maxDy: 38, hl: n => n.mark });
        const cnt = l => (function c(n) { return (n.label === l ? 1 : 0) + n.kids.reduce((s, k) => s + c(k), 0); })(P.st);
        calc.textContent = `γ ×${cnt('gamma')}, λ ×${cnt('lambda')}, Y* ×${cnt('<Y*>')} — thick outlines mark nodes produced by a rewrite`;
        return;
      }
      if (fr.ph === 'term') {
        const s = R.term(P.st), n = Math.ceil(t * s.length), shown = s.slice(0, n);
        plot.label(ctx, 'λ-calculus reading of the ST', 30, 36, { size: 14, weight: 800, color: PURPLE });
        for (let k = 0; k * 70 < shown.length; k++) plot.label(ctx, shown.slice(k * 70, k * 70 + 70), 30, 74 + k * 26, { size: 15, mono: true, weight: 700 });
        const yy = 74 + Math.ceil(s.length / 70) * 26 + 30;
        [['(f x)', 'γ — apply f to x', BLUE], ['λx.b', 'λ — a function of x with body b', PURPLE], ['Y*', 'fixed point: Y* F = F (Y* F)', RED]].forEach(([a, b, c], k) => { plot.label(ctx, a, 30, yy + k * 26, { size: 14, mono: true, weight: 800, color: c }); plot.label(ctx, b, 120, yy + k * 26, { size: 13, color: th.muted }); });
        calc.textContent = 'let X = E in P has become (λX.P) E — the meaning of “let” is “call a function”';
        return;
      }
      plot.label(ctx, `AST — ${R.size(P.ast)} nodes`, 20, 20, { size: 13, weight: 800, color: AMBER });
      big(P.ast, { x: 10, y: 28, w: 470, h: 350 }, { r: 12, size: 9, maxDy: 40 });
      plot.line(ctx, [[495, 14], [495, 386]], th.axis, 1, [4, 4]);
      plot.label(ctx, `ST — ${R.size(P.st)} nodes`, 510, 20, { size: 13, weight: 800, color: BLUE });
      big(P.st, { x: 510, y: 28, w: 480, h: 350 }, { r: 12, size: 9, maxDy: 34, upto: Math.ceil(t * R.size(P.st)) });
      calc.textContent = `binding sugar removed; ${P.deltas.length} control structures will be generated for the CSE machine`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'term' || fr.ph === 'st' ? 1700 : 1300, tt => draw(i, fr, tt)); }
    Object.entries({ factorial: 'fact', and: 'and', within: 'within', '@': 'at', where: 'where', tuple: 'tuple' }).forEach(([lab, k]) => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, lab); b.addEventListener('click', () => { src = R.PROGRAMS[k]; inp.value = src; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'program'));
    const inp = kit.h('input', { type: 'text', value: src, style: 'width:26rem', 'aria-label': 'RPAL program' }); ctrl.appendChild(inp);
    inp.addEventListener('change', () => { src = inp.value.slice(0, 160) || R.PROGRAMS.fact; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
