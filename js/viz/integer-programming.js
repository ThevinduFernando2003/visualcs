/* VisualCS simulation — integer programming: the LP relaxation among lattice points, rounding failures, branch and bound slicing the feasible region node by node while its tree grows, the optimal incumbent, and a binary capital-budgeting tree (all LPs solved by VCS.or) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('integer-programming', function (kit) {
    const O = VCS.or, X = VCS.ipEx, plot = VCS.plot, f = O.frac;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Branch and bound: feasible region slices and the search tree');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let budget = 45, LP, BB, CAP;
    const fx = v => f(+v.toFixed(6));
    function region(A, ops, b) {
      const L = A.map((a, i) => [a[0], a[1], b[i]]).concat([[1, 0, 0], [0, 1, 0]]), ok = p => p[0] > -1e-9 && p[1] > -1e-9 && A.every((a, i) => { const v = a[0] * p[0] + a[1] * p[1] - b[i]; return ops[i] === '<=' ? v < 1e-9 : v > -1e-9; }), pts = [];
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const d = L[i][0] * L[j][1] - L[i][1] * L[j][0]; if (Math.abs(d) < 1e-12) continue; const p = [(L[i][2] * L[j][1] - L[i][1] * L[j][2]) / d, (L[i][0] * L[j][2] - L[i][2] * L[j][0]) / d]; if (ok(p) && !pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9)) pts.push(p); }
      if (!pts.length) return { pts, ok };
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      return { pts: pts.sort((a, c) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(c[1] - cy, c[0] - cx)), ok };
    }
    const nodeLP = n => { const A = LP.A.slice(), ops = LP.ops.slice(), b = LP.b.slice(); n.bounds.forEach(([j, op, v]) => { A.push(j ? [0, 1] : [1, 0]); ops.push(op); b.push(v); }); return { A, ops, b }; };
    function build() {
      LP = Object.assign({}, X.IP, { b: [6, budget] }); BB = O.branchBound(LP); CAP = O.branchBound(X.CAP);
      const fr = [
        { s: 0, ph: 'form', t: 'Formulate: whole machines only', x: 'Profit 5 and 8 per machine; at most 6 machines fit and the budget is 5x₁ + 9x₂ ≤ ' + budget + '. The dots are the only allowed plans: integer points inside the region.' },
        { s: 1, ph: 'relax', t: `LP relaxation: (${BB.nodes[0].x.map(fx).join(', ')}), z = ${fx(BB.nodes[0].Z)}`, x: 'Dropping integrality gives a corner between the dots and an upper bound on any integer plan. Rounding it is risky: rounding up can break a constraint, rounding down wastes profit.' }
      ];
      BB.nodes.forEach((n, k) => fr.push({ s: n.fate === 'branched' ? 2 : 3, ph: 'node', k, t: `Node ${n.id}: ${n.label} → ${n.fate}${n.incumbent ? ' (new incumbent)' : ''}`, x: n.fate === 'branched' ? `The LP solution has ${LP.names[n.on]} = ${fx(n.x[n.on])}, so split into ${LP.names[n.on]} ≤ ${Math.floor(n.x[n.on])} and ${LP.names[n.on]} ≥ ${Math.floor(n.x[n.on]) + 1}. The strip between them contains no integer points.` : n.fate === 'integer' ? 'The LP optimum is already integer: no need to branch. It becomes the incumbent if it beats the best so far.' : n.fate === 'infeasible' ? 'The added bounds leave no feasible point: fathomed.' : 'The LP bound cannot beat the incumbent, so nothing below this node can either: pruned.' }));
      fr.push({ s: 4, ph: 'opt', t: `Optimal: x = (${BB.best.x.map(fx).join(', ')}), z = ${fx(BB.best.Z)}`, x: `No live nodes remain, so the incumbent is optimal. The LP bound ${fx(BB.nodes[0].Z)} and the optimum differ by ${fx(BB.nodes[0].Z - BB.best.Z)}: the optimality gap at the root.` });
      fr.push({ s: 5, ph: 'cap', t: `Binary capital budgeting: NPV ${fx(CAP.best.Z)}`, x: 'Four yes/no investments with a capital limit, at most one warehouse, and a warehouse only where a factory is built. Branching on binaries fixes them to 0 or 1.', end: true });
      return fr;
    }
    function layout(nodes) {
      const kids = {}; nodes.forEach(n => { if (n.parent !== null) (kids[n.parent] = kids[n.parent] || []).push(n.id); });
      const pos = {}; let leaf = 0;
      const walk = (id, d) => { const ch = kids[id] || []; if (!ch.length) { pos[id] = { x: leaf++, d }; return; } ch.forEach(c => walk(c, d + 1)); pos[id] = { x: ch.reduce((s, c) => s + pos[c].x, 0) / ch.length, d }; };
      walk(0, 0); return { pos, leaves: leaf, depth: Math.max(...Object.values(pos).map(p => p.d)) };
    }
    function tree(ctx, nodes, upto, x0, y0, w, h, names, cur) {
      const th = plot.theme(), L = layout(nodes), X_ = p => x0 + (L.leaves > 1 ? p.x / (L.leaves - 1) : 0.5) * (w - 110) + 55, Y_ = p => y0 + (L.depth ? p.d / L.depth : 0) * (h - 50) + 22;
      nodes.slice(0, upto + 1).forEach(n => { if (n.parent === null) return; const a = L.pos[n.parent], b = L.pos[n.id]; plot.line(ctx, [[X_(a), Y_(a) + 20], [X_(b), Y_(b) - 20]], th.axis, 1.5); plot.label(ctx, n.label, (X_(a) + X_(b)) / 2 + (X_(b) < X_(a) ? -4 : 4), (Y_(a) + Y_(b)) / 2 + 2, { size: 10, weight: 700, align: X_(b) < X_(a) ? 'right' : 'left', color: th.muted, bg: th.surface }); });
      nodes.slice(0, upto + 1).forEach(n => {
        const p = L.pos[n.id], col = n.fate === 'branched' ? AMBER : n.fate === 'integer' ? GREEN : RED, bw = names.length > 2 ? 100 : 104, bh = 40;
        ctx.save(); ctx.fillStyle = th.surface; ctx.strokeStyle = n.id === cur ? PURPLE : col; ctx.lineWidth = n.id === cur ? 3.5 : 2; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(X_(p) - bw / 2, Y_(p) - bh / 2, bw, bh, 8); else ctx.rect(X_(p) - bw / 2, Y_(p) - bh / 2, bw, bh); ctx.fill(); ctx.stroke(); ctx.fillStyle = VCS.rgba(col, n.incumbent && n.id === (BB.best && BB.best.id) && names === LP.names ? 0.28 : 0.1); ctx.fill(); ctx.restore();
        plot.label(ctx, n.fate === 'infeasible' ? `${n.id}: infeasible` : `${n.id}: z = ${(+n.Z.toFixed(2))}`, X_(p), Y_(p) - 3, { size: 11, weight: 800, align: 'center', color: col });
        plot.label(ctx, n.fate === 'infeasible' ? '—' : names.length > 2 ? n.x.map(v => (+v.toFixed(2))).join(',') : `(${n.x.map(v => (+v.toFixed(2))).join(', ')})`, X_(p), Y_(p) + 12, { size: 10, align: 'center', mono: true, color: th.text });
      });
    }
    function panel(ctx, cons, hl) {
      const x0 = 50, y0 = 20, w = 330, h = 330, xl = 0, xh = 7, yl = 0, yh = 6.5, X_ = x => x0 + (x - xl) / (xh - xl) * w, Y_ = y => y0 + h - (y - yl) / (yh - yl) * h, th = plot.theme();
      plot.line(ctx, [[x0, y0 + h], [x0 + w, y0 + h]], th.axis, 1); plot.line(ctx, [[x0, y0], [x0, y0 + h]], th.axis, 1);
      for (let v = 0; v <= 7; v++) plot.label(ctx, String(v), X_(v), y0 + h + 15, { size: 10, align: 'center', color: th.muted });
      for (let v = 0; v <= 6; v++) plot.label(ctx, String(v), x0 - 6, Y_(v) + 4, { size: 10, align: 'right', color: th.muted });
      plot.label(ctx, 'x₁', x0 + w, y0 + h + 30, { size: 12, weight: 800, align: 'right' }); plot.label(ctx, 'x₂', x0 - 30, y0 + 8, { size: 12, weight: 800 });
      const full = region(LP.A, LP.ops, LP.b), R = cons ? region(cons.A, cons.ops, cons.b) : full;
      const poly = (P, col, a) => { if (P.length < 3) { if (P.length === 2) plot.line(ctx, P.map(p => [X_(p[0]), Y_(p[1])]), col, 4); return; } ctx.save(); ctx.fillStyle = VCS.rgba(col, a); ctx.beginPath(); P.forEach((p, k) => (k ? ctx.lineTo(X_(p[0]), Y_(p[1])) : ctx.moveTo(X_(p[0]), Y_(p[1])))); ctx.closePath(); ctx.fill(); ctx.restore(); plot.line(ctx, P.concat([P[0]]).map(p => [X_(p[0]), Y_(p[1])]), VCS.rgba(col, 0.8), 1.4); };
      poly(full.pts, GREY, 0.1); if (cons) poly(R.pts, GREEN, 0.22);
      for (let a = 0; a <= 7; a++) for (let b = 0; b <= 6; b++) { const inF = full.ok([a, b]), inR = R.ok([a, b]); ctx.save(); ctx.fillStyle = inR ? GREEN : inF ? VCS.rgba(GREY, 0.9) : VCS.rgba(GREY, 0.25); ctx.beginPath(); ctx.arc(X_(a), Y_(b), inR ? 4 : 2.5, 0, 7); ctx.fill(); ctx.restore(); }
      (hl || []).forEach(([p, col, lab, hollow]) => { ctx.save(); ctx.beginPath(); ctx.arc(X_(p[0]), Y_(p[1]), 7, 0, 7); if (hollow) { ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke(); } else { ctx.fillStyle = col; ctx.fill(); } ctx.restore(); if (lab) plot.label(ctx, lab, X_(p[0]) + 10, Y_(p[1]) - 10, { size: 11, weight: 800, color: col, bg: th.surface }); });
      return { X_, Y_ };
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), root = BB.nodes[0];
      head.innerHTML = `<span class="ht-pill">LP bound ${fx(root.Z)}</span><span class="ht-pill g">integer optimum (${BB.best.x.map(fx).join(', ')}), z = ${fx(BB.best.Z)}</span><span class="ht-pill b">budget ${budget}</span><span class="ht-pill">${BB.nodes.length} nodes vs ${X.lattice(budget).length} lattice points</span>`;
      if (fr.ph === 'form') {
        panel(ctx, null, []);
        ['max z = 5x₁ + 8x₂', 'x₁ + x₂ ≤ 6         (floor space)', `5x₁ + 9x₂ ≤ ${budget}      (budget)`, 'x₁, x₂ ≥ 0 and integer', '', 'Binary devices for logical decisions:', '  Σ yⱼ ≤ k          at most k of n', '  y_B ≤ y_A         B only if A', '  x ≤ M·y, cost K·y  fixed charge', '  g₁ ≤ b₁ + My, g₂ ≤ b₂ + M(1 − y)  either-or'].forEach((s, k) => plot.label(ctx, s, 440, 40 + k * 30, { size: 14, mono: true, weight: k === 5 ? 800 : 600, color: k === 5 ? PURPLE : th.text }));
        calc.textContent = `${X.lattice(budget).length} integer points are feasible; complete enumeration would evaluate them all.`;
        return;
      }
      if (fr.ph === 'relax') {
        const rd = [[Math.round(root.x[0]), Math.round(root.x[1])], [Math.floor(root.x[0]), Math.floor(root.x[1])]], ok = p => p[0] + p[1] <= 6 && 5 * p[0] + 9 * p[1] <= budget;
        panel(ctx, null, [[root.x, PURPLE, `LP (${root.x.map(fx).join(', ')})`], ...rd.map((p, k) => [p, ok(p) ? AMBER : RED, `${k ? 'round down' : 'round'} (${p.join(', ')}) ${ok(p) ? 'z = ' + (5 * p[0] + 8 * p[1]) : 'infeasible'}`, true])]);
        const best = X.lattice(budget).sort((a, b) => b[2] - a[2]).slice(0, 5);
        plot.label(ctx, 'Best integer points (brute force):', 460, 60, { size: 14, weight: 800 });
        best.forEach((p, k) => plot.label(ctx, `(${p[0]}, ${p[1]})  z = ${p[2]}`, 480, 92 + k * 26, { size: 14, mono: true, color: k ? th.text : GREEN, weight: k ? 600 : 800 }));
        plot.label(ctx, `LP bound ${fx(root.Z)} ≥ every integer z`, 460, 250, { size: 14, weight: 800, color: PURPLE });
        calc.textContent = `relaxation z = ${fx(root.Z)}; rounding gives ${rd.map(p => (ok(p) ? 5 * p[0] + 8 * p[1] : 'infeasible')).join(' / ')}; the true optimum is ${fx(BB.best.Z)}`;
        return;
      }
      if (fr.ph === 'node' || fr.ph === 'opt') {
        const k = fr.ph === 'opt' ? BB.nodes.length - 1 : fr.k, n = fr.ph === 'opt' ? BB.best : BB.nodes[k], inc = BB.nodes.slice(0, k + 1).filter(q => q.fate === 'integer').sort((a, b) => b.Z - a.Z)[0];
        const hl = []; if (n.fate !== 'infeasible') hl.push([n.x, n.fate === 'integer' ? GREEN : n.fate === 'branched' ? AMBER : RED, `z = ${fx(n.Z)}`]); if (inc && inc !== n) hl.push([inc.x, GREEN, 'incumbent', true]);
        panel(ctx, fr.ph === 'opt' ? null : nodeLP(n), hl);
        tree(ctx, BB.nodes, k, 410, 10, 580, 330, LP.names, n.id);
        plot.label(ctx, '■ branched  ■ integer  ■ fathomed', 420, 385, { size: 11, weight: 700, color: th.muted });
        calc.textContent = `${n.bounds.length ? 'bounds: ' + n.bounds.map(([j, op, v]) => `${LP.names[j]} ${op === '<=' ? '≤' : '≥'} ${v}`).join(', ') + ' · ' : ''}${n.fate === 'infeasible' ? 'LP infeasible' : `LP x = (${n.x.map(fx).join(', ')}), z = ${fx(n.Z)}`} · incumbent ${inc ? `(${inc.x.map(fx).join(', ')}) z = ${fx(inc.Z)}` : 'none yet'}`;
        return;
      }
      ['max 9x₁ + 5x₂ + 6x₃ + 4x₄', '6x₁ + 3x₂ + 5x₃ + 2x₄ ≤ 10', 'x₃ + x₄ ≤ 1', 'x₃ ≤ x₁,  x₄ ≤ x₂', 'xⱼ ∈ {0, 1}', '', 'x₁, x₂: factory A, B', 'x₃, x₄: warehouse A, B', '', `best: (${CAP.best.x.map(v => Math.round(v)).join(', ')})`, `NPV ${fx(CAP.best.Z)} (LP bound ${fx(CAP.nodes[0].Z)})`].forEach((s, k) => plot.label(ctx, s, 20, 40 + k * 28, { size: 13, mono: true, weight: k >= 9 ? 800 : 600, color: k >= 9 ? GREEN : th.text }));
      tree(ctx, CAP.nodes, CAP.nodes.length - 1, 320, 10, 670, 360, X.CAP.names, CAP.best.id);
      calc.textContent = `${CAP.nodes.length} nodes instead of 2⁴ = 16 combinations; ${CAP.nodes.filter(n => n.fate !== 'branched').length} fathomed (${CAP.nodes.filter(n => n.fate === 'infeasible').length} infeasible, ${CAP.nodes.filter(n => n.fate === 'integer').length} integer, ${CAP.nodes.filter(n => n.fate.startsWith('pruned')).length} by bound)`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'budget b in 5x₁ + 9x₂ ≤ b', 30, 54, 1, budget, v => { budget = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
