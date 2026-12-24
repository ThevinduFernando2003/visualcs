/* VisualCS simulation — classical optimisation: banded contour maps of x³ + y³ − 3xy with its saddle and minimum and their Hessian discriminants; the KKT problem max −x² − y² + 8x + 10y s.t. 3x + 2y ≤ b with the feasible region, the unconstrained peak, the KKT point and parallel gradients (slider: b), the optimal value f*(b) whose slope is λ; and economic dispatch with incremental-cost lines meeting at λ (slider: load); from VCS.aor */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('classical-optimisation', function (kit) {
    const A = VCS.aor, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Classical optimisation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let b = 6, load = 800;
    const cubic = (x, y) => x ** 3 + y ** 3 - 3 * x * y, conc = (x, y) => -x * x - y * y + 8 * x + 10 * y;
    function heat(ctx, f, box, X0, Y0, W, H, bands = 14) {
      const [x0, x1, y0, y1] = box, n = 90, m = 70, vals = []; let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const v = f(x0 + (i + 0.5) / n * (x1 - x0), y0 + (j + 0.5) / m * (y1 - y0)); vals.push(v); lo = Math.min(lo, v); hi = Math.max(hi, v); }
      const clip = v => Math.max(lo, Math.min(hi, v)); let k = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++, k++) { const t = (clip(vals[k]) - lo) / (hi - lo), band = Math.floor(t * bands) / bands; ctx.fillStyle = VCS.rgba(band > 0.5 ? AMBER : BLUE, 0.08 + Math.abs(band - 0.5) * 0.8); ctx.fillRect(X0 + i / n * W, Y0 + H - (j + 1) / m * H, W / n + 1, H / m + 1); }
      return { X: x => X0 + (x - x0) / (x1 - x0) * W, Y: y => Y0 + H - (y - y0) / (y1 - y0) * H };
    }
    function build() {
      const f = [], cr = A.cubicCrit(), k = A.kktOne({ b }), dp = A.dispatch(A.DATA.dispatch.gens, load);
      f.push({ s: 0, cub: true, cr, show: 0, t: 'f(x, y) = x³ + y³ − 3xy. ∇f = (3x² − 3y, 3y² − 3x) = 0 gives the critical points (0, 0) and (1, 1).', x: 'Bands are contour levels: blue low, amber high.' });
      f.push({ s: 1, cub: true, cr, show: 2, t: `Hessian [[6x, −3], [−3, 6y]]: (0, 0) D = ${cr[0].D} → ${cr[0].type}; (1, 1) D = ${cr[1].D}, f_xx = 6 → ${cr[1].type} (f = ${cr[1].f}).`, x: 'At a saddle the surface rises in one direction and falls in another.' });
      f.push({ s: 2, kkt: k, stage: 0, t: `Unconstrained peak of −x² − y² + 8x + 10y at (4, 5): 3·4 + 2·5 = 22 ${22 > b ? '>' : '≤'} b = ${b}.`, x: 'If the unconstrained optimum is feasible, the constraint is slack and λ = 0.' });
      f.push({ s: 3, kkt: k, stage: 1, t: k.active ? `Constraint binds: x* = (${k.x.map(v => v.toFixed(3)).join(', ')}), λ = ${k.lambda.toFixed(4)} ≥ 0, f* = ${k.f.toFixed(3)}. ∇f = λ∇g: the contour touches the line.` : `Slack: optimum (4, 5) is feasible, λ = 0, f* = ${k.f.toFixed(2)}.`, x: 'KKT: stationarity, feasibility, λ ≥ 0, λ(g − b) = 0.' });
      f.push({ s: 4, curve: true, k, t: `Optimal value f*(b) as the constraint is relaxed. Slope at b = ${b}: λ = ${k.lambda.toFixed(3)}. Beyond b = 22 the curve is flat: λ = 0.`, x: 'λ is the shadow price: extra objective per extra unit of the resource.' });
      f.push({ s: 5, dp, t: `Load ${load} MW: λ = ${dp.lam.toFixed(3)} $/MWh, P = (${dp.P.map(v => v.toFixed(1)).join(', ')}) MW, cost ${dp.cost.toFixed(1)} $/h.`, x: 'Equal incremental cost: every generator’s marginal cost line meets the same λ.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.cub) {
        const T = heat(ctx, cubic, [-1.2, 1.8, -1.2, 1.8], 60, 20, 520, 390);
        plot.line(ctx, [[T.X(-1.2), T.Y(0)], [T.X(1.8), T.Y(0)]], VCS.rgba(th.muted, 0.6), 1); plot.line(ctx, [[T.X(0), T.Y(-1.2)], [T.X(0), T.Y(1.8)]], VCS.rgba(th.muted, 0.6), 1);
        fr.cr.forEach((c, k) => { const col = k ? GREEN : RED; plot.circle(ctx, T.X(c.x), T.Y(c.y), 9, col, { fill: col }); if (fr.show) plot.label(ctx, `${c.type} D = ${c.D}`, T.X(c.x) + 14, T.Y(c.y) - 12, { size: 13, weight: 800, color: col, bg: th.bg }); });
        if (fr.show) { plot.arrow(ctx, T.X(0), T.Y(0), T.X(0.5), T.Y(0.5), AMBER, { w: 2, label: 'down' }); plot.arrow(ctx, T.X(0), T.Y(0), T.X(-0.6), T.Y(0.6), PURPLE, { w: 2, label: 'up' }); }
        plot.table(ctx, 620, 60, [['point', 'f_xx', 'f_yy', 'f_xy', 'D', 'type'], ...fr.cr.map(c => [`(${c.x}, ${c.y})`, c.H[0][0], c.H[1][1], c.H[0][1], fr.show ? c.D : '?', fr.show ? c.type : '?'])], { colW: [70, 45, 45, 45, 45, 110], rowH: 36, head: true, size: 12 });
        head.innerHTML = `<span class="ht-pill">HESSIAN TEST</span><span class="ht-pill b">2 critical points</span><span class="ht-pill g">D = f_xx f_yy − f_xy²</span>`;
      } else if (fr.kkt) {
        const k = fr.kkt, T = heat(ctx, conc, [-1, 7, -1, 8], 60, 20, 520, 390); ctx.save(); ctx.beginPath(); ctx.rect(60, 20, 520, 390); ctx.clip();
        const box = [[-1, -1], [7, -1], [7, 8], [-1, 8]], g = ([x, y]) => 3 * x + 2 * y - b, poly = [];
        box.forEach((p, n) => { const q = box[(n + 1) % 4], gp = g(p), gq = g(q); if (gp <= 0) poly.push(p); if (gp * gq < 0) { const t = gp / (gp - gq); poly.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } });
        if (poly.length) { ctx.save(); ctx.beginPath(); poly.forEach(([x, y], n) => (n ? ctx.lineTo(T.X(x), T.Y(y)) : ctx.moveTo(T.X(x), T.Y(y)))); ctx.closePath(); ctx.fillStyle = VCS.rgba(GREEN, 0.16); ctx.fill(); ctx.restore(); }
        const yAt = x => (b - 3 * x) / 2; plot.line(ctx, [[T.X(-1), T.Y(yAt(-1))], [T.X(7), T.Y(yAt(7))]], GREEN, 3); plot.label(ctx, `3x + 2y = ${b}`, T.X(-0.8), T.Y(yAt(-0.8)) - 10, { size: 13, weight: 800, color: GREEN, bg: th.bg });
        plot.circle(ctx, T.X(4), T.Y(5), 8, AMBER, { fill: AMBER }); plot.label(ctx, 'unconstrained (4, 5)', T.X(4) + 12, T.Y(5) - 10, { size: 12, weight: 800, color: AMBER, bg: th.bg });
        if (fr.stage) { const [x, y] = k.x; plot.circle(ctx, T.X(x), T.Y(y), 9, RED, { fill: RED }); plot.label(ctx, `x* (${x.toFixed(2)}, ${y.toFixed(2)})`, T.X(x) + 12, T.Y(y) + 22, { size: 13, weight: 800, color: RED, bg: th.bg });
          if (k.active) { const gx = -2 * x + 8, gy = -2 * y + 10, s = 0.3, ox = -0.25, oy = 0.38; plot.arrow(ctx, T.X(x), T.Y(y), T.X(x + gx * s), T.Y(y + gy * s), PURPLE, { w: 3, label: '∇f' }); plot.arrow(ctx, T.X(x + ox), T.Y(y + oy), T.X(x + ox + 3 * s * k.lambda), T.Y(y + oy + 2 * s * k.lambda), GREEN, { w: 2, dash: [5, 4], label: 'λ∇g (same)' }); } }
        ctx.restore();
        plot.table(ctx, 620, 60, [['quantity', 'value'], ['b', b], ['active?', k.active ? 'binding' : 'slack'], ['λ', k.lambda.toFixed(4)], ['x*', k.x.map(v => v.toFixed(3)).join(', ')], ['f*', k.f.toFixed(3)]], { colW: [120, 200], rowH: 38, head: true, size: 13 });
        head.innerHTML = `<span class="ht-pill">KKT</span><span class="ht-pill b">b = ${b}</span><span class="ht-pill g">λ = ${k.lambda.toFixed(3)}</span>`;
      } else if (fr.curve) {
        const L = 80, R = 900, T = 40, B = 370, bs = Array.from({ length: 61 }, (_, j) => j * 0.5), vals = bs.map(v => A.kktOne({ b: v }).f), X = v => L + v / 30 * (R - L), Y = v => B - (v + 5) / 50 * (B - T);
        plot.line(ctx, [[L, B], [R, B]], th.muted, 1); plot.line(ctx, [[L, T], [L, B]], th.muted, 1);
        plot.line(ctx, bs.map((v, j) => [X(v), Y(vals[j])]), PURPLE, 3);
        const k = fr.k; plot.circle(ctx, X(b), Y(k.f), 8, RED, { fill: RED }); plot.line(ctx, [[X(b - 4), Y(k.f - 4 * k.lambda)], [X(b + 4), Y(k.f + 4 * k.lambda)]], RED, 2, [6, 4]);
        plot.label(ctx, `slope λ = ${k.lambda.toFixed(3)}`, X(b) + 12, Y(k.f) + 22, { size: 14, weight: 800, color: RED, bg: th.bg });
        plot.line(ctx, [[X(22), T], [X(22), B]], VCS.rgba(AMBER, 0.6), 1, [4, 4]); plot.label(ctx, 'b = 22: constraint stops binding', X(22) + 6, T + 14, { size: 12, color: AMBER });
        [0, 10, 20, 30].forEach(v => plot.label(ctx, String(v), X(v), B + 18, { size: 11, align: 'center', color: th.muted })); plot.label(ctx, 'b (resource available)', (L + R) / 2, B + 38, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'f*(b)', L - 10, T - 6, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">SHADOW PRICE</span><span class="ht-pill b">λ = df*/db</span><span class="ht-pill g">complementary slackness</span>';
      } else if (fr.dp) {
        const g = A.DATA.dispatch.gens, cols = [BLUE, GREEN, AMBER], L = 80, R = 900, T = 40, B = 360, X = p => L + p / 600 * (R - L), Y = v => B - (v - 5) / 8 * (B - T);
        plot.line(ctx, [[L, B], [R, B]], th.muted, 1); plot.line(ctx, [[L, T], [L, B]], th.muted, 1);
        g.forEach((gg, k) => { const pEnd = Math.min(600, (13 - gg.b) / (2 * gg.c)); plot.line(ctx, [[X(0), Y(gg.b)], [X(pEnd), Y(gg.b + 2 * gg.c * pEnd)]], cols[k], 2.5); const p = fr.dp.P[k]; plot.circle(ctx, X(p), Y(fr.dp.lam), 7, cols[k], { fill: cols[k] }); plot.line(ctx, [[X(p), Y(fr.dp.lam)], [X(p), B]], VCS.rgba(cols[k], 0.5), 1, [3, 3]); plot.label(ctx, `P${k + 1} = ${p.toFixed(0)}`, X(p), B + 18, { size: 12, weight: 800, align: 'center', color: cols[k] }); plot.label(ctx, `dC${k + 1}/dP = ${gg.b} + ${2 * gg.c}P`, X(pEnd) - 6, Y(gg.b + 2 * gg.c * pEnd) + 4, { size: 11, weight: 700, align: 'right', color: cols[k], bg: th.bg }); });
        plot.line(ctx, [[L, Y(fr.dp.lam)], [R, Y(fr.dp.lam)]], RED, 2, [6, 4]); plot.label(ctx, `λ = ${fr.dp.lam.toFixed(2)} $/MWh`, R, Y(fr.dp.lam) - 8, { size: 14, weight: 800, align: 'right', color: RED });
        [5, 7, 9, 11, 13].forEach(v => plot.label(ctx, String(v), L - 8, Y(v) + 4, { size: 11, align: 'right', color: th.muted })); plot.label(ctx, 'incremental cost', L, T - 10, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">DISPATCH</span><span class="ht-pill b">${load} MW</span><span class="ht-pill g">ΣP = ${fr.dp.P.reduce((s, v) => s + v, 0).toFixed(0)}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'constraint level b', 0, 30, 1, b, v => { b = +v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'load (MW)', 300, 1100, 50, load, v => { load = +v; kit.setFrames(build(), true); }, v => `${v} MW`);
    return { frames: build(), render };
  });
})();
