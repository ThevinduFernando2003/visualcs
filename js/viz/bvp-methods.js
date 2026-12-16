/* VisualCS simulation — boundary value problems: the two-ended problem, linear shooting’s two IVPs and their combination, secant shooting for a nonlinear BVP, the finite-difference grid and tridiagonal matrix, and errors vs h for both methods (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('bvp-methods', function (kit) {
    const B = VCS.bvp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Shooting and finite-difference methods for two-point boundary value problems');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let N = 10, L, F, NS, O;
    function build() {
      L = B.linearShooting(B.LIN, N); F = B.finiteDiff(B.LIN, N - 1); NS = B.nonlinearShooting(); O = B.orders();
      return [
        { s: 0, ph: 'prob', t: 'A boundary value problem: y(1) = 1 and y(2) = 2', x: 'The solution must pass through both end points. Unlike an initial value problem, the starting slope is unknown, so we cannot simply march forward.' },
        { s: 1, ph: 'lin', t: `Linear shooting: y = y₁ + ${L.k.toFixed(3)}·y₂`, x: 'y₁ (blue) solves the full equation starting flat at height 1; y₂ (purple) solves the homogeneous equation starting at 0 with slope 1. Because the equation is linear, the right multiple of y₂ added to y₁ hits y(2) = 2 exactly (green).' },
        { s: 2, ph: 'nl', t: `Nonlinear shooting: ${NS.shots.length} shots`, x: 'For y″ = (32 + 2x³ − yy′)/8 each shot is an RK4 integration from y(1) = 17 with a trial slope. The secant method uses the two latest misses to aim the next shot until it lands on y(3) = 43/3.' },
        { s: 3, ph: 'fd', t: `Finite differences: ${N - 1} interior unknowns, h = ${(1 / N).toFixed(3)}`, x: 'Replace y″ and y′ by central differences at each grid point. Each equation involves only a point and its two neighbours, so the matrix is tridiagonal.' },
        { s: 4, ph: 'cmp', t: 'Shooting vs finite differences against the exact solution', x: 'Both methods are close to the exact curve; the error plot underneath shows shooting (RK4) is far more accurate for the same h.' },
        { s: 5, ph: 'ord', t: 'Error vs h: order 4 vs order 2', x: 'Max error on log–log axes. Halving h divides the shooting error by about 16 and the finite-difference error by about 4.', end: true }
      ];
    }
    const box = (x0, y0, w, hh, xl, xh, yl, yh) => ({ X: x => x0 + (x - xl) / (xh - xl) * w, Y: y => y0 + hh - (y - yl) / (yh - yl) * hh, x0, y0, w, h: hh, xl, xh, yl, yh });
    function axes(ctx, b, xt, yt) { const th = plot.theme(); plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1); plot.line(ctx, [[b.x0, b.y0], [b.x0, b.y0 + b.h]], th.axis, 1); xt.forEach(x => plot.label(ctx, String(x), b.X(x), b.y0 + b.h + 15, { size: 10, align: 'center', color: th.muted })); yt.forEach(y => plot.label(ctx, String(y), b.x0 - 6, b.Y(y) + 4, { size: 10, align: 'right', color: th.muted })); }
    const dot = (ctx, x, y, col, r = 5) => { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); };
    const curve = (ctx, b, f, col, w = 2.4) => { const pts = []; for (let k = 0; k <= 200; k++) { const x = b.xl + (b.xh - b.xl) * k / 200; pts.push([b.X(x), b.Y(f(x))]); } plot.line(ctx, pts, col, w); };
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), mx = a => Math.max(...a);
      head.innerHTML = `<span class="ht-pill">h = ${(1 / N).toFixed(3)}</span><span class="ht-pill g">shooting error ${mx(L.err).toExponential(1)}</span><span class="ht-pill b">FD error ${mx(F.err).toExponential(1)}</span><span class="ht-pill">nonlinear slope ${NS.best.t.toFixed(4)}</span>`;
      if (fr.ph === 'prob') {
        const b = box(80, 20, 840, 330, 1, 2, 0.8, 2.2); axes(ctx, b, [1, 1.25, 1.5, 1.75, 2], [1, 1.5, 2]);
        dot(ctx, b.X(1), b.Y(1), RED, 8); dot(ctx, b.X(2), b.Y(2), RED, 8);
        if (t > 0.4) curve(ctx, b, x => B.exactLin(x), GREEN, 3);
        [0.5, 1.5, 2.5].forEach((sl, k) => { if (t > 0.15 + k * 0.1) plot.line(ctx, [[b.X(1), b.Y(1)], [b.X(1.15), b.Y(1 + sl * 0.15)]], GREY, 2, [5, 4]); });
        plot.label(ctx, 'y″ = −(2/x)y′ + (2/x²)y + sin(ln x)/x²', 100, 40, { size: 15, mono: true, weight: 800 });
        plot.label(ctx, 'which starting slope? (grey guesses) — the solution (green) is fixed by both ends', 100, 66, { size: 12, color: th.muted });
        calc.textContent = 'boundary conditions: y(1) = 1 and y(2) = 2';
        return;
      }
      if (fr.ph === 'lin') {
        const b = box(80, 20, 840, 330, 1, 2, -0.1, 2.2); axes(ctx, b, [1, 1.25, 1.5, 1.75, 2], [0, 0.5, 1, 1.5, 2]);
        const n = Math.ceil(t * L.xs.length), seg = (arr, col, w) => plot.line(ctx, L.xs.slice(0, n).map((x, k) => [b.X(x), b.Y(arr[k])]), col, w);
        seg(L.y1, BLUE, 2.4); seg(L.y2, PURPLE, 2.4); if (t > 0.5) { seg(L.ys, GREEN, 3.2); L.xs.slice(0, n).forEach((x, k) => dot(ctx, b.X(x), b.Y(L.ys[k]), GREEN, 3.5)); }
        dot(ctx, b.X(2), b.Y(2), RED, 7);
        plot.label(ctx, `y₁(2) = ${L.y1[L.y1.length - 1].toFixed(4)}`, b.X(2) - 10, b.Y(L.y1[L.y1.length - 1]) + 18, { size: 12, weight: 800, align: 'right', color: BLUE }); plot.label(ctx, `y₂(2) = ${L.y2[L.y2.length - 1].toFixed(4)}`, b.X(2) - 10, b.Y(L.y2[L.y2.length - 1]) - 8, { size: 12, weight: 800, align: 'right', color: PURPLE });
        calc.textContent = `k = (2 − ${L.y1[L.y1.length - 1].toFixed(4)}) / ${L.y2[L.y2.length - 1].toFixed(4)} = ${L.k.toFixed(5)} · max error vs exact ${mx(L.err).toExponential(2)}`;
        return;
      }
      if (fr.ph === 'nl') {
        const b = box(80, 20, 840, 330, 1, 3, 4, 24); axes(ctx, b, [1, 1.5, 2, 2.5, 3], [5, 10, 15, 20]);
        curve(ctx, b, B.NL.exact, VCS.rgba(GREEN, 0.4), 8); dot(ctx, b.X(1), b.Y(17), RED, 7); dot(ctx, b.X(3), b.Y(43 / 3), RED, 7);
        const n = Math.ceil(t * NS.shots.length), cols = [GREY, BLUE, PURPLE, AMBER, RED, GREEN, GREEN];
        NS.shots.slice(0, n).forEach((s, k) => { plot.line(ctx, s.s.xs.map((x, j) => [b.X(x), b.Y(Math.max(4, Math.min(24, s.s.us[j][0])))]), cols[k % cols.length], k === n - 1 ? 3 : 1.6); plot.label(ctx, `t${k} = ${s.t.toFixed(3)} → y(3) = ${s.s.us[s.s.us.length - 1][0].toFixed(4)}`, 640, 40 + k * 20, { size: 11, mono: true, weight: 700, color: cols[k % cols.length] }); });
        calc.textContent = `secant update tₖ₊₁ = tₖ − miss·(tₖ − tₖ₋₁)/(missₖ − missₖ₋₁) · exact slope −14`;
        return;
      }
      if (fr.ph === 'fd') {
        const b = box(60, 20, 420, 330, 1, 2, 0.8, 2.2); axes(ctx, b, [1, 1.5, 2], [1, 1.5, 2]);
        F.xs.forEach((x, k) => { plot.line(ctx, [[b.X(x), b.Y(0.8)], [b.X(x), b.Y(2.2)]], VCS.rgba(GREY, 0.4), 1); if (t * F.xs.length > k) dot(ctx, b.X(x), b.Y(F.ws[k]), k === 0 || k === F.xs.length - 1 ? RED : BLUE, 4.5); });
        const m = F.sys.B.length, cw = Math.min(46, 460 / m), x0 = 520, y0 = 30, rows = Math.ceil(t * m);
        for (let r = 0; r < rows; r++) for (let c = 0; c < m; c++) { const v = c === r ? F.sys.B[r] : c === r - 1 ? F.sys.A[r] : c === r + 1 ? F.sys.C[r] : 0; ctx.fillStyle = VCS.rgba(v ? (c === r ? PURPLE : BLUE) : GREY, v ? 0.3 : 0.05); ctx.fillRect(x0 + c * cw, y0 + r * cw * 0.8, cw - 2, cw * 0.8 - 2); if (v && cw > 30) plot.label(ctx, v.toFixed(2), x0 + c * cw + cw / 2, y0 + r * cw * 0.8 + cw * 0.5, { size: 8, mono: true, align: 'center' }); }
        plot.label(ctx, 'tridiagonal matrix', x0, y0 + m * cw * 0.8 + 24, { size: 12, weight: 800, color: PURPLE });
        calc.textContent = `−(1 + h pᵢ/2) wᵢ₋₁ + (2 + h² qᵢ) wᵢ − (1 − h pᵢ/2) wᵢ₊₁ = −h² rᵢ · diagonal ≈ 2, off-diagonals ≈ −1`;
        return;
      }
      if (fr.ph === 'cmp') {
        const b = box(80, 20, 840, 200, 1, 2, 0.9, 2.1); axes(ctx, b, [1, 1.25, 1.5, 1.75, 2], [1, 1.5, 2]);
        curve(ctx, b, B.exactLin, th.text, 2); L.xs.forEach((x, k) => dot(ctx, b.X(x), b.Y(L.ys[k]), GREEN, 4)); F.xs.forEach((x, k) => dot(ctx, b.X(x) + 4, b.Y(F.ws[k]), BLUE, 3));
        const e = box(80, 260, 840, 110, 1, 2, -8, -3); plot.label(ctx, 'log₁₀ |error|', 84, 256, { size: 11, color: th.muted });
        const n = Math.ceil(t * L.xs.length), lg = v => Math.max(-8, Math.log10(Math.max(v, 1e-12)));
        plot.line(ctx, L.xs.slice(0, n).map((x, k) => [e.X(x), e.Y(lg(L.err[k]))]), GREEN, 2.2); plot.line(ctx, F.xs.slice(0, n).map((x, k) => [e.X(x), e.Y(lg(F.err[k]))]), BLUE, 2.2);
        [-7, -5, -3].forEach(p => plot.label(ctx, `1e${p}`, e.x0 - 6, e.Y(p) + 4, { size: 10, align: 'right', color: th.muted }));
        calc.textContent = `green: linear shooting (RK4) · blue: finite differences · max errors ${mx(L.err).toExponential(2)} vs ${mx(F.err).toExponential(2)}`;
        return;
      }
      const X0 = 90, W = 780, Y0 = 350, H = 300, X = hh => X0 + (Math.log10(hh) - Math.log10(0.02)) / (Math.log10(0.25) - Math.log10(0.02)) * W, Y = ev => Y0 - (Math.log10(ev) + 10) / 7 * H, k = Math.ceil(t * O.length);
      plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, Y0 - H]], th.axis, 1);
      [0.025, 0.05, 0.1, 0.2].forEach(hh => plot.label(ctx, String(hh), X(hh), Y0 + 15, { size: 10, align: 'center', color: th.muted })); [-10, -8, -6, -4].forEach(p => plot.label(ctx, `1e${p}`, X0 - 6, Y(Math.pow(10, p)) + 4, { size: 10, align: 'right', color: th.muted }));
      [['shoot', GREEN, 'shooting (RK4)'], ['fd', BLUE, 'finite differences']].forEach(([key, col, nm], q) => { plot.line(ctx, O.slice(0, k).map(o => [X(o.h), Y(o[key])]), col, 2.6); O.slice(0, k).forEach(o => dot(ctx, X(o.h), Y(o[key]), col)); plot.label(ctx, nm, X0 + W - 10, 40 + q * 20, { size: 12, weight: 800, align: 'right', color: col }); });
      calc.textContent = `ratios per halving — shooting: ${O.slice(1).map((o, j) => (O[j].shoot / o.shoot).toFixed(1)).join(', ')}; FD: ${O.slice(1).map((o, j) => (O[j].fd / o.fd).toFixed(1)).join(', ')}`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1700, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'intervals N (h = 1/N)', 4, 20, 1, N, v => { N = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
