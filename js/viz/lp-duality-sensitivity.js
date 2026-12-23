/* VisualCS simulation — duality and sensitivity: weak duality on a number line, shadow prices in the final tableau with resource usage bars, the optimal-profit value curve over raw material 2 with its range, the objective line rotating through its cost range, dual/primal re-optimisation tableaux, and complementary slackness (all computed by VCS.or) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('lp-duality-sensitivity', function (kit) {
    const O = VCS.or, D = VCS.duality, plot = VCS.plot, f = O.frac;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Duality and sensitivity analysis of the paint-mix linear programme');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const SE = O.sensitivity(D.PAINT), CURVE = D.valueCurve(1, 0, 10, 0.05), R1 = O.reoptimise(D.PAINT, { b: [24, 3, 1, 2] }), R2 = O.reoptimise(D.PAINT, { c: [6.5, 4] });
    let b2 = 6;
    function region(b) {
      const lp = Object.assign({}, D.PAINT, { b }), L = lp.A.map((a, i) => [a[0], a[1], lp.b[i]]).concat([[1, 0, 0], [0, 1, 0]]), ok = p => p[0] > -1e-9 && p[1] > -1e-9 && lp.A.every((a, i) => a[0] * p[0] + a[1] * p[1] <= lp.b[i] + 1e-9), pts = [];
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const d = L[i][0] * L[j][1] - L[i][1] * L[j][0]; if (Math.abs(d) < 1e-12) continue; const p = [(L[i][2] * L[j][1] - L[i][1] * L[j][2]) / d, (L[i][0] * L[j][2] - L[i][2] * L[j][0]) / d]; if (ok(p) && !pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9)) pts.push(p); }
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      return pts.sort((a, c) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(c[1] - cy, c[0] - cx));
    }
    const box = (x0, y0, w, h, xl, xh, yl, yh) => ({ X: x => x0 + (x - xl) / (xh - xl) * w, Y: y => y0 + h - (y - yl) / (yh - yl) * h, x0, y0, w, h, xl, xh, yl, yh });
    function axes(ctx, b, xt, yt, xl, yl) { const th = plot.theme(); plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1); plot.line(ctx, [[b.x0, b.y0], [b.x0, b.y0 + b.h]], th.axis, 1); xt.forEach(x => plot.label(ctx, String(x), b.X(x), b.y0 + b.h + 15, { size: 10, align: 'center', color: th.muted })); yt.forEach(y => plot.label(ctx, String(y), b.x0 - 6, b.Y(y) + 4, { size: 10, align: 'right', color: th.muted })); if (xl) plot.label(ctx, xl, b.x0 + b.w, b.y0 + b.h + 30, { size: 11, weight: 800, align: 'right' }); if (yl) plot.label(ctx, yl, b.x0, b.y0 - 6, { size: 11, weight: 800 }); }
    function regionPanel(ctx, b, bv, opt, objC) {
      const R = region(bv), th = plot.theme();
      ctx.save(); ctx.beginPath(); ctx.rect(b.x0, b.y0, b.w, b.h); ctx.clip();
      D.PAINT.A.forEach((a, i) => { const pts = Math.abs(a[1]) > 1e-12 ? [b.xl, b.xh].map(x => [b.X(x), b.Y((bv[i] - a[0] * x) / a[1])]) : [[b.X(bv[i] / a[0]), b.y0], [b.X(bv[i] / a[0]), b.y0 + b.h]]; plot.line(ctx, pts, i === 1 ? VCS.rgba(PURPLE, 0.8) : VCS.rgba(GREY, 0.8), i === 1 ? 2 : 1.2, i === 1 ? null : [4, 3]); });
      if (R.length > 2) { ctx.fillStyle = VCS.rgba(GREEN, 0.14); ctx.beginPath(); R.forEach((p, k) => (k ? ctx.lineTo(b.X(p[0]), b.Y(p[1])) : ctx.moveTo(b.X(p[0]), b.Y(p[1])))); ctx.closePath(); ctx.fill(); }
      if (objC && opt) { const z = objC[0] * opt[0] + objC[1] * opt[1]; plot.line(ctx, [b.xl, b.xh].map(x => [b.X(x), b.Y((z - objC[0] * x) / objC[1])]), AMBER, 2.4, [7, 4]); }
      ctx.restore();
      if (opt) { ctx.save(); ctx.fillStyle = PURPLE; ctx.beginPath(); ctx.arc(b.X(opt[0]), b.Y(opt[1]), 7, 0, 7); ctx.fill(); ctx.restore(); plot.label(ctx, `(${opt.map(v => f(+v.toFixed(6))).join(', ')})`, b.X(opt[0]) + 10, b.Y(opt[1]) - 10, { size: 11, weight: 800, color: PURPLE, bg: th.surface }); }
    }
    function tab(ctx, x, y, cols, st, opts = {}) {
      const rows = [['Basic', ...cols.map(c => c.name), 'RHS'], ['z', ...st.r.map(v => O.fmtP(v)), O.fmtP(st.z)], ...st.basis.map((b, i) => [cols[b].name, ...st.T[i].map(f), f(st.rhs[i])])];
      const ec = st.enter === undefined ? -1 : st.enter + 1, lr = st.leave === undefined ? -1 : st.leave + 2;
      return plot.table(ctx, x, y, rows, { colW: [52, ...cols.map(() => opts.w || 52), 56], rowH: 27, head: true, size: 12, fill: (i, j) => (i === lr && j === ec ? VCS.rgba(PURPLE, 0.35) : i === lr ? VCS.rgba(RED, 0.12) : j === ec && i > 0 ? VCS.rgba(AMBER, 0.16) : opts.hl && opts.hl(i, j) ? VCS.rgba(GREEN, 0.22) : i === 1 ? VCS.rgba(BLUE, 0.07) : null), color: (i, j) => (i > 1 && j === cols.length + 1 && st.rhs[i - 2] < -1e-9 ? RED : i === 1 && j > 0 && j <= cols.length && st.r[j - 1].c < -1e-9 ? RED : null) });
    }
    function build() {
      return [
        { s: 0, ph: 'weak', t: 'Weak duality: every dual-feasible price vector bounds the profit', x: 'Primal corners (blue) give profits below 21; dual-feasible price vectors (purple) give totals above 21. The two sides meet at exactly one value — strong duality — which certifies that both are optimal.' },
        { s: 1, ph: 'shadow', t: 'Shadow prices in the final tableau', x: 'The objective row under the slack columns holds y* = (3/4, 1/2, 0, 0). The bars show which constraints are binding: only binding constraints can have a positive price (complementary slackness).' },
        { s: 2, ph: 'rhs', t: 'RHS ranging: the value curve z*(b₂)', x: 'Optimal profit as raw material 2 varies. Between 4 and 20/3 (shaded) the basis stays the same and the slope is the shadow price 1/2. Outside, the slope changes: a new basis with a new price.' },
        { s: 3, ph: 'cost', t: 'Cost ranging: rotating the objective line', x: 'As the profit of exterior paint c₁ sweeps from 1 to 8, the optimal corner stays at (3, 3/2) while 2 ≤ c₁ ≤ 6 — the objective line is between the slopes of the two binding constraints. Outside it jumps to a neighbouring corner.' },
        ...R1.steps.map((st, k) => ({ s: 4, ph: 'reopt', run: R1, st, k, t: k ? 'After one dual simplex pivot: feasible again' : 'Raw material 2 falls to 3: B⁻¹b has a negative entry', x: k ? `The basis now has s₁ instead of x₂: make ${f(R1.x[0])} tons of exterior paint only, profit ${f(R1.Z)}. Reduced costs stayed ≥ 0 throughout.` : 'Optimality (objective row ≥ 0) still holds but x₂ = −3/4 is infeasible. The dual simplex removes x₂ (most negative RHS) and enters the column with the smallest |zⱼ − cⱼ| / |aᵣⱼ| over negative entries.' })),
        ...R2.steps.map((st, k) => ({ s: 4, ph: 'reopt', run: R2, st, k, t: k ? `After one primal pivot: x = (${R2.x.map(f).join(', ')}), z = ${f(R2.Z)}` : 'Exterior profit rises to 6.5 (above its range): a reduced cost turns negative', x: k ? 'All reduced costs are ≥ 0 again. Interior paint drops out: exterior paint is now so profitable that raw material 1 is better spent on it alone.' : 'The RHS column is unchanged and feasible, but the objective row now has a negative entry, so ordinary (primal) simplex pivots continue from this tableau.' })),
        { s: 5, ph: 'cs', t: 'Complementary slackness and pricing a new product', x: 'Each pair (primal slack, dual price) and (primal variable, dual surplus) has at least one zero. A new product is priced at its resource cost yᵀa: the primer’s resources are worth 2, so any profit above 2 makes it worth producing.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">z* = w* = 21</span><span class="ht-pill b">y* = (${SE.shadow.map(f).join(', ')})</span><span class="ht-pill g">b₂ ∈ [4, 20/3]</span><span class="ht-pill">c₁ ∈ [2, 6], c₂ ∈ [10/3, 10]</span>`;
      if (fr.ph === 'weak') {
        const X = v => 60 + v / 32 * 880, Y = 200; plot.line(ctx, [[X(0), Y], [X(32), Y]], th.axis, 2);
        for (let v = 0; v <= 32; v += 4) { plot.line(ctx, [[X(v), Y - 5], [X(v), Y + 5]], th.axis, 1); plot.label(ctx, String(v), X(v), Y + 22, { size: 11, align: 'center', color: th.muted }); }
        ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.08); ctx.fillRect(X(0), Y - 120, X(21) - X(0), 120); ctx.fillStyle = VCS.rgba(PURPLE, 0.08); ctx.fillRect(X(21), Y, X(32) - X(21), 120); ctx.restore();
        const n = Math.max(1, Math.ceil(t * 6));
        D.corners.slice(0, n).forEach((c, k) => { ctx.save(); ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(X(c.z), Y - 30 - (k % 3) * 26, 6, 0, 7); ctx.fill(); ctx.restore(); plot.label(ctx, `x = (${c.p.map(f).join(', ')}): ${c.z}`, X(c.z), Y - 42 - (k % 3) * 26, { size: 11, weight: 700, align: 'center', color: BLUE, bg: th.surface }); });
        D.dualPoints.slice(0, n).forEach((d, k) => { ctx.save(); ctx.fillStyle = PURPLE; ctx.beginPath(); ctx.arc(X(d.w), Y + 40 + (k % 3) * 26, 6, 0, 7); ctx.fill(); ctx.restore(); plot.label(ctx, `y = (${d.y.slice(0, 2).map(f).join(', ')}, 0, 0): ${d.w}`, X(d.w), Y + 60 + (k % 3) * 26, { size: 11, weight: 700, align: 'center', color: PURPLE, bg: th.surface }); });
        plot.line(ctx, [[X(21), 40], [X(21), 370]], GREEN, 3); plot.label(ctx, 'z* = w* = 21', X(21), 32, { size: 14, weight: 800, align: 'center', color: GREEN });
        plot.label(ctx, 'primal feasible: cᵀx ≤ 21', 70, 60, { size: 13, weight: 800, color: BLUE }); plot.label(ctx, 'dual feasible: bᵀy ≥ 21', 930, 360, { size: 13, weight: 800, align: 'right', color: PURPLE });
        calc.textContent = 'primal max 5x₁ + 4x₂ · dual min 24y₁ + 6y₂ + y₃ + 2y₄ s.t. 6y₁ + y₂ − y₃ ≥ 5, 4y₁ + 2y₂ + y₃ + y₄ ≥ 4, y ≥ 0';
        return;
      }
      if (fr.ph === 'shadow') {
        const ss = SE.res.phases[0].steps, st = ss[ss.length - 1];
        tab(ctx, 20, 30, SE.res.cols, st, { hl: (i, j) => i === 1 && j >= 3 && j <= 6 });
        plot.label(ctx, 'shadow prices = z-row under s₁…s₄', 20, 210, { size: 12, weight: 800, color: GREEN });
        const x = SE.res.x, used = D.PAINT.A.map(a => a[0] * x[0] + a[1] * x[1]);
        D.PAINT.b.forEach((b, k) => {
          const y = 60 + k * 80, X0 = 560, W = 380, base = k === 2 ? 2 : 0, sc = v => X0 + (v + base) / (Math.max(b, 6) + base) * W;
          plot.label(ctx, `${D.RES[k]}: used ${f(used[k])} of ${b}`, X0, y - 8, { size: 12, weight: 800 });
          ctx.save(); ctx.fillStyle = VCS.rgba(GREY, 0.18); ctx.fillRect(sc(-base), y, sc(b) - sc(-base), 22); ctx.fillStyle = Math.abs(used[k] - b) < 1e-9 ? VCS.rgba(RED, 0.7) : VCS.rgba(BLUE, 0.55); ctx.fillRect(sc(-base), y, sc(used[k]) - sc(-base), 22); ctx.restore();
          plot.label(ctx, Math.abs(used[k] - b) < 1e-9 ? `binding · y${k + 1} = ${f(SE.shadow[k])}` : `slack ${f(b - used[k])} · y${k + 1} = 0`, X0 + W, y + 40, { size: 12, weight: 800, align: 'right', color: Math.abs(used[k] - b) < 1e-9 ? RED : GREEN });
        });
        calc.textContent = `y* = c_BᵀB⁻¹ = (${SE.shadow.map(f).join(', ')}) · dual objective 24·3/4 + 6·1/2 = 21 = z*`;
        return;
      }
      if (fr.ph === 'rhs') {
        const b = box(70, 25, 470, 320, 0, 10, 0, 24); axes(ctx, b, [0, 2, 4, 6, 8, 10], [0, 6, 12, 18, 24], 'b₂ (raw material 2)', 'z*');
        const rg = SE.rhsRange[1]; ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.12); ctx.fillRect(b.X(rg.lo), b.y0, b.X(rg.hi) - b.X(rg.lo), b.h); ctx.restore();
        plot.line(ctx, CURVE.filter(p => p[1] !== null).map(p => [b.X(p[0]), b.Y(p[1])]), BLUE, 2.6);
        const cur = O.simplex(Object.assign({}, D.PAINT, { b: [24, b2, 1, 2] }), 'bigM');
        ctx.save(); ctx.fillStyle = PURPLE; ctx.beginPath(); ctx.arc(b.X(b2), b.Y(cur.Z), 7, 0, 7); ctx.fill(); ctx.restore();
        plot.label(ctx, `b₂ = ${b2}: z* = ${f(+cur.Z.toFixed(6))}`, b.X(b2) + 10, b.Y(cur.Z) + 22, { size: 12, weight: 800, color: PURPLE, bg: th.surface });
        plot.label(ctx, 'slope 1/2 = shadow price', b.X(5.3), b.Y(19.5) - 30, { size: 11, weight: 800, align: 'center', color: GREEN, bg: th.surface });
        const r = box(620, 25, 340, 320, 0, 5, 0, 3.2); axes(ctx, r, [0, 1, 2, 3, 4, 5], [0, 1, 2, 3], 'x₁', 'x₂'); regionPanel(ctx, r, [24, b2, 1, 2], cur.x, [5, 4]);
        const inR = b2 >= rg.lo - 1e-9 && b2 <= rg.hi + 1e-9;
        calc.textContent = `b₂ = ${b2}: ${inR ? `inside [4, 20/3] — same basis, z* = 21 + (b₂ − 6) × 1/2 = ${f(+(21 + (b2 - 6) / 2).toFixed(6))}` : 'outside the range — a different basis, so the shadow price changes'} · optimum (${cur.x.map(v => f(+v.toFixed(6))).join(', ')})`;
        return;
      }
      if (fr.ph === 'cost') {
        const c1 = 1 + 7 * t, cur = O.simplex(Object.assign({}, D.PAINT, { c: [c1, 4] }), 'bigM');
        const r = box(70, 25, 470, 320, 0, 5, 0, 3.2); axes(ctx, r, [0, 1, 2, 3, 4, 5], [0, 1, 2, 3], 'x₁', 'x₂'); regionPanel(ctx, r, D.PAINT.b, cur.x, [c1, 4]);
        const s = box(620, 120, 340, 60, 0, 9, 0, 1); plot.line(ctx, [[s.X(0), 160], [s.X(9), 160]], th.axis, 2);
        ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.25); ctx.fillRect(s.X(2), 146, s.X(6) - s.X(2), 28); ctx.restore();
        for (let v = 0; v <= 9; v++) plot.label(ctx, String(v), s.X(v), 192, { size: 10, align: 'center', color: th.muted });
        ctx.save(); ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(s.X(c1), 160, 8, 0, 7); ctx.fill(); ctx.restore();
        plot.label(ctx, `c₁ = ${c1.toFixed(2)}`, s.X(c1), 136, { size: 12, weight: 800, align: 'center', color: AMBER });
        plot.label(ctx, 'range of optimality for c₁: [2, 6]', 620, 100, { size: 13, weight: 800, color: GREEN });
        plot.label(ctx, 'slopes: −6/4 (raw material 1) ≤ −c₁/4 ≤ −1/2 (raw material 2)', 620, 230, { size: 12, color: th.muted });
        plot.label(ctx, `optimum (${cur.x.map(v => f(+v.toFixed(6))).join(', ')}), z = ${(+cur.Z.toFixed(3))}`, 620, 270, { size: 14, weight: 800, color: PURPLE });
        calc.textContent = `c₁ = ${c1.toFixed(2)} → ${c1 < 2 ? 'below the range: the line is flatter than raw material 2’s, (2, 2) wins' : c1 > 6 ? 'above the range: steeper than raw material 1’s, (4, 0) wins' : 'inside the range: (3, 3/2) stays optimal; only z changes'}`;
        return;
      }
      if (fr.ph === 'reopt') {
        const st = fr.st, g = tab(ctx, 20, 30, fr.run.cols, st);
        if (st.colRatios) plot.label(ctx, 'ratios |zⱼ − cⱼ| / |aᵣⱼ|: ' + st.colRatios.map((q, j) => (q == null ? null : `${fr.run.cols[j].name} ${f(q)}`)).filter(Boolean).join(', '), 20, g.bottom + 24, { size: 12, weight: 700, color: AMBER });
        if (st.enter !== undefined && st.leave !== undefined) plot.label(ctx, `leave ${fr.run.cols[st.basis[st.leave]].name}, enter ${fr.run.cols[st.enter].name}`, 20, g.bottom + 48, { size: 13, weight: 800, color: RED });
        const r = box(640, 25, 320, 320, 0, 5, 0, 3.2); axes(ctx, r, [0, 1, 2, 3, 4, 5], [0, 1, 2, 3], 'x₁', 'x₂');
        const bv = fr.run === R1 ? [24, 3, 1, 2] : D.PAINT.b, pt = [0, 1].map(j => { const q = st.basis.indexOf(j); return q < 0 ? 0 : st.rhs[q]; });
        regionPanel(ctx, r, bv, null, null);
        ctx.save(); ctx.beginPath(); ctx.arc(r.X(pt[0]), r.Y(Math.max(pt[1], -0.1)), 7, 0, 7); if (st.rhs.every(v => v > -1e-9)) { ctx.fillStyle = PURPLE; ctx.fill(); } else { ctx.strokeStyle = RED; ctx.lineWidth = 2.5; ctx.stroke(); } ctx.restore();
        plot.label(ctx, `(${pt.map(f).join(', ')})${st.rhs.every(v => v > -1e-9) ? '' : ' infeasible'}`, r.X(pt[0]) - 10, r.Y(Math.max(pt[1], 0)) - 14, { size: 11, weight: 800, align: 'right', color: st.rhs.every(v => v > -1e-9) ? PURPLE : RED, bg: th.surface });
        calc.textContent = `${fr.run === R1 ? 'b = (24, 3, 1, 2): new RHS = B⁻¹b' : 'c = (6.5, 4): new objective row'} · method: ${fr.run.method} simplex · ${st.status === 'optimal' ? `optimal x = (${fr.run.x.map(f).join(', ')}), z = ${f(fr.run.Z)}` : 'not yet optimal'}`;
        return;
      }
      const x = SE.res.x, s = D.PAINT.A.map((a, k) => D.PAINT.b[k] - a[0] * x[0] - a[1] * x[1]), y = SE.shadow, surplus = [6 * y[0] + y[1] - y[2] - 5, 4 * y[0] + 2 * y[1] + y[2] + y[3] - 4];
        const rows = [['pair', 'primal', 'dual', 'product'], ...s.map((v, k) => [`s${k + 1} · y${k + 1}`, f(v), f(y[k]), '0']), ...x.map((v, j) => [`x${j + 1} · surplus${j + 1}`, f(v), f(surplus[j]), '0'])];
        plot.table(ctx, 30, 30, rows, { colW: [170, 90, 90, 90], rowH: 30, head: true, size: 13, fill: (i, j) => (i > 0 && j > 0 && j < 3 && rows[i][j] === '0' ? VCS.rgba(GREEN, 0.2) : null) });
        const prices = [[2.5, '2.5'], [2, '2.0'], [1.5, '1.5']];
        plot.label(ctx, 'New product “primer”: uses 2 t raw material 1, 1 t raw material 2', 560, 50, { size: 13, weight: 800 });
        plot.label(ctx, 'resource cost yᵀa = 2 × 3/4 + 1 × 1/2 = 2', 560, 80, { size: 13, mono: true });
        prices.forEach(([c, lab], k) => { const rc = D.price([2, 1, 0, 0], c, y); plot.label(ctx, `profit ${lab}: yᵀa − c = ${f(rc)} → ${rc < -1e-9 ? 'produce it' : rc > 1e-9 ? 'do not produce' : 'indifferent'}`, 560, 130 + k * 34, { size: 13, weight: 700, color: rc < -1e-9 ? GREEN : rc > 1e-9 ? RED : AMBER }); });
        const nw = O.simplex({ names: ['x1', 'x2', 'x3'], sense: 'max', c: [5, 4, 2.5], A: [[6, 4, 2], [1, 2, 1], [-1, 1, 0], [0, 1, 0]], ops: ['<=', '<=', '<=', '<='], b: [24, 6, 1, 2] }, 'bigM');
        plot.label(ctx, `re-solved with primer at 2.5: x = (${nw.x.map(f).join(', ')}), z = ${f(nw.Z)}`, 560, 260, { size: 13, weight: 800, color: PURPLE });
        calc.textContent = 'Complementary slackness: every product in the table is 0. Pricing out: a new column enters if yᵀa − c < 0 (max).';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate && fr.ph !== 'reopt', fr.ph === 'cost' ? 3200 : 1400, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'raw material 2 available (b₂)', 2, 9, 0.25, b2, v => { b2 = v; kit.rerender(); }, v => v.toFixed(2));
    return { frames: build(), render };
  });
})();
