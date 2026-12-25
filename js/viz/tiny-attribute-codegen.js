/* VisualCS simulation — Tiny code generation by attribute grammar: the AST of a repeat loop, the starting attributes, each node with next/top in and out and the instructions it generates, the full code, the left-to-right dependency chain, and the run (sliders: loop step and end value), from VCS.cd */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('tiny-attribute-codegen', function (kit) {
    const D = VCS.cd, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Tiny attribute-grammar code generation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let step = 2, endV = 7;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    const lab = t => t.op === 'int' ? String(t.v) : t.op === 'id' ? t.v : t.op === 'sub' ? '−' : t.op;
    function tree(ctx, th, root, hi) {
      const L = plot.treeLayout(root).nodes, nl = Math.max(...L.map(r => r.x)) + 1, dmax = Math.max(...L.map(r => r.depth));
      const X = r => 50 + (r.x + 0.5) * (900 / nl), Y = r => 40 + r.depth * (340 / Math.max(1, dmax));
      L.forEach(r => { if (r.parent) plot.line(ctx, [[X(r.parent), Y(r.parent) + 14], [X(r), Y(r) - 14]], SLATE, 1.5); });
      L.forEach(r => { const on = hi && hi.has(r.n), leaf = r.n.op === 'int' || r.n.op === 'id'; plot.label(ctx, lab(r.n), X(r), Y(r) + 5, { size: 14, weight: 800, align: 'center', mono: true, color: on ? AMBER : leaf ? GREEN : PURPLE, bg: on ? VCS.rgba(AMBER, 0.25) : undefined }); });
    }
    function build() {
      const src = `program loop: assign j := 1; repeat output j; assign j := j + ${step} until j = ${endV} end loop.`;
      const T = D.tinyParse(src), g = D.tinyGen(T), r = D.runSM(g.code), f = [];
      const nodes = []; (function walk(t) { nodes.push(t); (t.op === 'program' || t.op === 'assign' ? [t.kids[1]] : t.kids || []).forEach(walk); })(T);
      f.push({ s: 0, kind: 'ast', T, t: src, x: 'Abstract syntax: program → ; → assign, repeat(body, condition).' });
      f.push({ s: 1, kind: 'start', T, t: 'Attributes: code (instruction file), next (next address), top (stack depth). program starts with next = 1, top = 0.', x: 'next and top go down and right (inherited) and come back up (synthesised).' });
      g.attrs.forEach((a, k) => { const lines = a.lines.map(n => `${n} ${g.code[n - 1].join(' ')}`); f.push({ s: 2, kind: 'node', T, a, nd: nodes[k], g, k, t: `<${a.label}>  in: next ${a.nextIn}, top ${a.topIn}  →  out: next ${a.nextOut}, top ${a.topOut}${lines.length ? '  ·  gen ' + lines.join(', ') : ''}${a.note ? '  ·  ' + a.note : ''}`, x: 'Each rule transforms (code, next, top) on the way through the node.' }); });
      f.push({ s: 3, kind: 'code', g, t: `${g.code.length} instructions; j lives in cell ${g.sym.j}`, x: 'The first assignment allocates j where its value already sits (top), so it emits no save.' });
      f.push({ s: 4, kind: 'deps', g, t: 'Functional graph: every attribute depends only on the parent and left siblings → one left-to-right pass (L-attributed)', x: 'An acyclic dependency graph guarantees an evaluation order exists.' });
      const stopped = r.trace.length && r.trace[r.trace.length - 1].op === 'stop';
      f.push({ s: 5, kind: 'run', r, stopped, t: stopped ? `Run: output ${r.out.join(' ')} in ${r.steps} steps` : `Run: j never equals ${endV} — the loop does not stop (cut off after ${r.steps} steps; output starts ${r.out.slice(0, 8).join(' ')} …)`, x: 'repeat tests at the bottom; the body always runs at least once.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'ast') { tree(ctx, th, fr.T, null); head.innerHTML = '<span class="ht-pill">AST</span><span class="ht-pill b">Tiny</span><span class="ht-pill g">repeat loop</span>'; }
      else if (fr.kind === 'start') {
        tree(ctx, th, fr.T, new Set([fr.T]));
        box(ctx, 40, 330, 280, 60, BLUE, 'next↓ = 1 · top↓ = 0', 'inherited by program', th); box(ctx, 360, 330, 280, 60, GREEN, 'code = ⟨⟩', 'empty file', th); box(ctx, 680, 330, 280, 60, PURPLE, 'symbols = {}', 'no variables yet', th);
        head.innerHTML = '<span class="ht-pill">ATTRIBUTES</span><span class="ht-pill b">code · next · top</span><span class="ht-pill g">threaded</span>';
      } else if (fr.kind === 'node') {
        ctx.save(); ctx.translate(0, -10); ctx.scale(1, 0.72); tree(ctx, th, fr.T, new Set([fr.nd])); ctx.restore();
        const a = fr.a;
        box(ctx, 40, 320, 200, 60, BLUE, `next ${a.nextIn} · top ${a.topIn}`, 'in (↓)', th);
        plot.arrow(ctx, 250, 350, 300, 350, th.muted, { w: 2 });
        box(ctx, 310, 320, 360, 60, AMBER, a.lines.length ? a.lines.map(n => `${n}: ${fr.g.code[n - 1].join(' ')}`).join('  ') : (a.note || 'no code here'), `<${a.label}>`, th, 0.18);
        plot.arrow(ctx, 680, 350, 730, 350, th.muted, { w: 2 });
        box(ctx, 740, 320, 220, 60, GREEN, `next ${a.nextOut} · top ${a.topOut}`, 'out (↑)', th);
        head.innerHTML = `<span class="ht-pill">NODE</span><span class="ht-pill b">${fr.k + 1}/${fr.g.attrs.length}</span><span class="ht-pill g">&lt;${a.label}&gt;</span>`;
      } else if (fr.kind === 'code') {
        fr.g.code.forEach((c, k) => plot.label(ctx, `${String(k + 1).padStart(2, ' ')}  ${c.join(' ')}`, 80 + Math.floor(k / 12) * 300, 40 + (k % 12) * 30, { size: 17, mono: true, color: c[0] === 'iffalse' || c[0] === 'stop' ? RED : th.text }));
        const back = fr.g.code.find(c => c[0] === 'iffalse');
        if (back) plot.label(ctx, `iffalse ${back[1]} jumps back to the start of the repeat body`, 420, 400, { size: 14, color: th.muted });
        head.innerHTML = `<span class="ht-pill">CODE</span><span class="ht-pill b">${fr.g.code.length} instr</span><span class="ht-pill g">j → cell ${fr.g.sym.j}</span>`;
      } else if (fr.kind === 'deps') {
        const A = fr.g.attrs.filter(a => a.lines.length || a.note), w = Math.min(120, 920 / A.length);
        A.forEach((a, k) => { const x = 40 + k * w; box(ctx, x, 150, w - 14, 70, PURPLE, `<${a.label}>`, `${a.nextIn},${a.topIn} → ${a.nextOut},${a.topOut}`, th, 0.1); if (k) plot.arrow(ctx, x - 14, 185, x, 185, BLUE, { w: 2 }); });
        plot.label(ctx, '(next, top) flows left → right through code-generating nodes', 500, 280, { size: 15, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">DEPENDENCIES</span><span class="ht-pill b">acyclic</span><span class="ht-pill g">L-attributed</span>';
      } else if (fr.kind === 'run') {
        fr.r.out.slice(0, 14).forEach((v, k) => box(ctx, 60 + k * 64, 120, 54, 54, GREEN, String(v), '', th, 0.2));
        plot.label(ctx, fr.stopped ? `stopped after ${fr.r.steps} steps` : 'never stops: j skips the end value', 500, 260, { size: 22, weight: 800, align: 'center', color: fr.stopped ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">RUN</span><span class="ht-pill b">${fr.r.out.length} printed</span><span class="ht-pill g">${fr.stopped ? 'halts' : 'loops'}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'step (j := j + k)', 1, 3, 1, step, v => { step = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'until j =', 4, 10, 1, endV, v => { endV = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
