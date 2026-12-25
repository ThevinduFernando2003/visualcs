/* VisualCS simulation — the abstract stack machine: instruction set, post-order code for an expression, statement schemes, the generated for-loop code of program Two, backpatching the exit jump, and execution step by step with pc, stack and output (slider: loop limit), from VCS.cd */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('stack-machine-codegen', function (kit) {
    const D = VCS.cd, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Stack machine code generation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let N = 3;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function listing(ctx, th, code, pc, x, y, notes, hole) {
      code.forEach((c, k) => { const yy = y + k * 26, on = pc === k + 1; if (on) { ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.3); ctx.fillRect(x - 6, yy - 18, 300, 24); ctx.restore(); } const txt = hole && k === 6 ? 'iffalse ?' : c.join(' '); plot.label(ctx, String(k + 1).padStart(2, ' '), x, yy, { size: 14, mono: true, color: th.muted }); plot.label(ctx, txt, x + 36, yy, { size: 15, mono: true, weight: on ? 800 : 600, color: hole && k === 6 ? RED : th.text }); if (notes) plot.label(ctx, notes[k], x + 170, yy, { size: 12, color: th.muted }); });
    }
    function build() {
      const code = D.forLoop(N), r = D.runSM(code), f = [];
      f.push({ s: 0, kind: 'isa', t: 'Instruction set: push (lit, load, read), pop (save, print), operate (add, subtract, equal, lessequal, negate, not), jump (goto, iffalse, iftrue), stop', x: 'Every operator takes its operands from the top of the stack.' });
      f.push({ s: 1, kind: 'expr', t: 'Expression n + 1 ≤ 3 in post-order: load 1 · lit 1 · add · lit 3 · lessequal', x: 'Children first, then the operator: reverse Polish order.' });
      f.push({ s: 2, kind: 'schemes', t: 'Statement schemes: assignment ends in save; if/while use iffalse to skip; loops jump back with goto', x: 'One template per construct, filled recursively.' });
      f.push({ s: 3, kind: 'code', code, t: `for n = 1 to ${N} do writeln(n) → ${code.length} instructions`, x: 'Initialise, test at the top, body, increment, jump back.' });
      f.push({ s: 4, kind: 'patch', code, t: 'iffalse is emitted at 7 before the exit address is known; after goto 4 is emitted, the hole is patched to 15', x: 'Backpatching keeps code generation to one pass.' });
      const shown = r.trace.length > 70 ? r.trace.filter((_, k) => k < 35 || k >= r.trace.length - 35) : r.trace;
      shown.forEach((st, k) => f.push({ s: 5, kind: 'run', code, st, n: k + 1, total: r.steps, t: `pc ${st.pc}: ${st.op} → stack [${st.stack.join(', ')}] · output ${st.out.join(' ') || '—'}`, x: `Limit ${N}: ${r.steps} steps (11N + 8), output ${r.out.join(' ') || 'nothing'}.`, end: k === shown.length - 1 }));
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'isa') {
        const G = [['push', BLUE, ['lit n', 'load a', 'read']], ['pop', PURPLE, ['save a', 'print']], ['operate', GREEN, ['add', 'subtract', 'equal', 'lessequal', 'negate', 'not']], ['jump', AMBER, ['goto L', 'iffalse L', 'iftrue L', 'stop']]];
        G.forEach(([g, c, ins], k) => { const x = 40 + k * 240; box(ctx, x, 40, 220, 50, c, g, '', th, 0.2); ins.forEach((s, j) => box(ctx, x, 110 + j * 46, 220, 38, c, s, '', th, 0.06)); });
        head.innerHTML = '<span class="ht-pill">ISA</span><span class="ht-pill b">15 instructions</span><span class="ht-pill g">no registers</span>';
      } else if (fr.kind === 'expr') {
        const T = { le: [300, 60, '≤'], add: [200, 160, '+'], n: [140, 260, 'n'], one: [260, 260, '1'], three: [400, 160, '3'] };
        [['le', 'add'], ['le', 'three'], ['add', 'n'], ['add', 'one']].forEach(([a, b]) => plot.line(ctx, [[T[a][0], T[a][1] + 22], [T[b][0], T[b][1] - 22]], SLATE, 2));
        Object.values(T).forEach(([x, y, s]) => { plot.circle(ctx, x, y, 24, PURPLE, { fill: VCS.rgba(PURPLE, 0.12), lw: 2 }); plot.label(ctx, s, x, y + 6, { size: 18, weight: 800, align: 'center', color: th.text }); });
        ['load 1', 'lit 1', 'add', 'lit 3', 'lessequal'].forEach((s, k) => { box(ctx, 560, 40 + k * 64, 180, 48, k === 2 || k === 4 ? GREEN : BLUE, s, '', th); plot.label(ctx, ['[n]', '[n, 1]', '[n+1]', '[n+1, 3]', '[bool]'][k], 770, 70 + k * 64, { size: 15, mono: true, color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">POST-ORDER</span><span class="ht-pill b">operands first</span><span class="ht-pill g">operator last</span>';
      } else if (fr.kind === 'schemes') {
        [['x := e', 'code(e) · save a(x)'], ['if e then S', 'code(e) · iffalse E · code(S) · E:'], ['while e do S', 'L: code(e) · iffalse E · code(S) · goto L · E:'], ['repeat S until e', 'L: code(S) · code(e) · iffalse L'], ['for v = e₁ to e₂ do S', 'code(e₁) save v · L: load v code(e₂) lessequal iffalse E · code(S) · v := v+1 · goto L · E:']].forEach(([a, b], k) => { const y = 30 + k * 76; box(ctx, 40, y, 240, 58, PURPLE, a, '', th); plot.label(ctx, b, 300, y + 35, { size: 15, mono: true, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">SCHEMES</span><span class="ht-pill b">templates</span><span class="ht-pill g">recursive</span>';
      } else if (fr.kind === 'code' || fr.kind === 'patch') {
        listing(ctx, th, fr.code, fr.kind === 'patch' ? 7 : 0, 60, 34, D.FOR_NOTES, false);
        [[4, 7, 'test', AMBER], [8, 9, 'body', GREEN], [10, 14, 'increment + loop', PURPLE]].forEach(([a, b, l, c]) => { const y1 = 34 + (a - 1) * 26 - 18, y2 = 34 + (b - 1) * 26 + 6; ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(560, y1); ctx.lineTo(570, y1); ctx.lineTo(570, y2); ctx.lineTo(560, y2); ctx.stroke(); ctx.restore(); plot.label(ctx, l, 584, (y1 + y2) / 2 + 5, { size: 14, weight: 800, color: c }); });
        if (fr.kind === 'patch') { plot.arrow(ctx, 760, 34 + 6 * 26 - 6, 760, 34 + 14 * 26 - 6, RED, { w: 2.5, label: 'patched → 15' }); plot.arrow(ctx, 880, 34 + 13 * 26 - 6, 880, 34 + 3 * 26 - 6, BLUE, { w: 2.5, label: 'goto 4' }); }
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'patch' ? 'BACKPATCH' : 'CODE'}</span><span class="ht-pill b">${fr.code.length} instr</span><span class="ht-pill g">limit ${N}</span>`;
      } else if (fr.kind === 'run') {
        listing(ctx, th, fr.code, fr.st.pc, 40, 34, null, false);
        plot.label(ctx, 'stack', 470, 34, { size: 13, weight: 800, color: th.muted });
        fr.st.stack.forEach((v, k) => box(ctx, 440, 380 - (k + 1) * 50, 140, 44, k === 0 ? PURPLE : BLUE, String(v), k === 0 ? 'cell 1 = n' : '', th, 0.15));
        plot.line(ctx, [[430, 384], [590, 384]], th.axis, 2);
        plot.label(ctx, 'output', 660, 34, { size: 13, weight: 800, color: th.muted });
        fr.st.out.forEach((v, k) => box(ctx, 660 + k * 60, 50, 50, 44, GREEN, String(v), '', th, 0.2));
        plot.label(ctx, `step ${fr.n} of ${fr.total}`, 660, 160, { size: 18, weight: 800, color: th.text });
        plot.label(ctx, fr.st.op, 660, 200, { size: 22, weight: 800, mono: true, color: AMBER });
        head.innerHTML = `<span class="ht-pill">RUN</span><span class="ht-pill b">pc ${fr.st.pc}</span><span class="ht-pill g">depth ${fr.st.stack.length}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'loop limit', 0, 5, 1, N, v => { N = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
