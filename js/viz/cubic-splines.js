/* VisualCS simulation — cubic splines: pieces assembled through three points with value/slope/curvature matching, the tridiagonal system, clamped vs natural for eˣ, Runge’s phenomenon vs a spline, and O(h⁴) convergence (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cubic-splines', function (kit) {
    const P = VCS.spline, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Cubic spline interpolation compared with polynomial interpolation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let n = 10, S1, S2, N2, R, CV;
    function build() {
      S1 = P.spline(P.EX1.xs, P.EX1.ys); S2 = P.spline(P.EX2.xs, P.EX2.ys, 'clamped', 1, Math.exp(3)); N2 = P.spline(P.EX2.xs, P.EX2.ys); R = P.rungeCompare(n); CV = P.convergence();
      return [
        { s: 0, ph: 'pieces', t: 'Two cubics through (1, 2), (2, 3), (3, 5)', x: 'Each interval gets its own cubic. Their values, slopes and curvatures (second derivatives) are forced to agree at the shared knot x = 2; natural ends have zero curvature.' },
        { s: 1, ph: 'system', t: 'The tridiagonal system for the c coefficients', x: 'One equation per interior knot links cⱼ₋₁, cⱼ, cⱼ₊₁; the first and last rows come from the boundary conditions. Here (natural, 4 points of eˣ for comparison) it is solved by the Thomas algorithm.' },
        { s: 3, ph: 'derivs', t: 'S, S′ and S″ are continuous', x: 'Plots of the spline, its slope and its curvature for the three-point example: S″ is piecewise linear and continuous — but S‴ jumps at the knot.' },
        { s: 4, ph: 'eclamp', t: 'eˣ: clamped vs natural spline', x: 'With the true end slopes (clamped) the spline hugs eˣ; forcing zero curvature at the ends (natural) is wrong for eˣ and costs accuracy, especially at the right end.' },
        { s: 4, ph: 'runge', t: `Runge’s function with ${n + 1} equally spaced points`, x: `A single degree-${n} polynomial through the points (red) swings wildly near ±1; the natural cubic spline (green) stays close to the true curve (grey).` },
        { s: 5, ph: 'conv', t: 'Error vs spacing: slope 4', x: 'Max error of the clamped spline for eˣ against h on log–log axes. Each halving of h divides the error by about 16 — fourth-order accuracy.', end: true }
      ];
    }
    const box = (x0, y0, w, h, xl, xh, yl, yh) => ({ X: x => x0 + (x - xl) / (xh - xl) * w, Y: y => y0 + h - (y - yl) / (yh - yl) * h, x0, y0, w, h, xl, xh, yl, yh });
    function fn(ctx, b, f, col, w = 2.4, lo = b.xl, hi = b.xh, upto = 1) { const pts = []; const N = 300; for (let k = 0; k <= N * upto; k++) { const x = lo + (hi - lo) * k / N, y = f(x); if (y >= b.yl && y <= b.yh) pts.push([b.X(x), b.Y(y)]); else if (pts.length) { plot.line(ctx, pts, col, w); pts.length = 0; } } plot.line(ctx, pts, col, w); }
    const dot = (ctx, x, y, col, r = 6) => { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); };
    function axes(ctx, b, xt, yt) { const th = plot.theme(); plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1); plot.line(ctx, [[b.x0, b.y0], [b.x0, b.y0 + b.h]], th.axis, 1); xt.forEach(x => plot.label(ctx, String(x), b.X(x), b.y0 + b.h + 15, { size: 10, align: 'center', color: th.muted })); yt.forEach(y => plot.label(ctx, String(y), b.x0 - 6, b.Y(y) + 4, { size: 10, align: 'right', color: th.muted })); }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">c₁ = 0.75 (natural, 3 points)</span><span class="ht-pill b">Runge: polynomial ${R.eP.toFixed(2)} vs spline ${R.eS.toFixed(3)}</span><span class="ht-pill g">error ÷ ${(CV[3].e / CV[4].e).toFixed(1)} per halving</span>`;
      if (fr.ph === 'pieces') {
        const b = box(80, 20, 560, 330, 0.8, 3.2, 1, 5.6); axes(ctx, b, [1, 1.5, 2, 2.5, 3], [2, 3, 4, 5]);
        const sg = S1.seg, ev = (s, x) => { const u = x - s.x0; return s.a + s.b * u + s.c * u * u + s.d * u * u * u; };
        fn(ctx, b, x => ev(sg[0], x), BLUE, 2.8, 1, 2, Math.min(1, t * 2)); if (t > 0.5) fn(ctx, b, x => ev(sg[1], x), PURPLE, 2.8, 2, 3, Math.min(1, (t - 0.5) * 2));
        if (t > 0.3) fn(ctx, b, x => ev(sg[0], x), VCS.rgba(BLUE, 0.25), 1.5, 2, 3); if (t > 0.8) fn(ctx, b, x => ev(sg[1], x), VCS.rgba(PURPLE, 0.25), 1.5, 1, 2);
        P.EX1.xs.forEach((x, k) => dot(ctx, b.X(x), b.Y(P.EX1.ys[k]), RED));
        plot.label(ctx, 'S₀(x) = 2 + 0.75(x−1) + 0.25(x−1)³', 680, 60, { size: 13, mono: true, weight: 800, color: BLUE }); plot.label(ctx, 'S₁(x) = 3 + 1.5(x−2) + 0.75(x−2)² − 0.25(x−2)³', 660, 90, { size: 12, mono: true, weight: 800, color: PURPLE });
        [['value', 3, 3], ['slope', 1.5, 1.5], ['curvature', 1.5, 1.5]].forEach(([nm, a, c], k) => plot.label(ctx, `${nm} at x = 2:  S₀ → ${a}   S₁ → ${c}  ✔`, 680, 150 + k * 28, { size: 13, weight: 700 }));
        plot.label(ctx, 'natural ends: S″(1) = S″(3) = 0', 680, 250, { size: 13, color: th.muted });
        calc.textContent = 'faint lines show each cubic continued past its interval — the pieces only agree with each other at the knot';
        return;
      }
      if (fr.ph === 'system') {
        const sys = N2.system, m = sys.B.length, rows = Math.ceil(t * m);
        plot.label(ctx, 'natural spline for eˣ at x = 0, 1, 2, 3 (h = 1)', 40, 30, { size: 13, weight: 800 });
        for (let r = 0; r < rows; r++) { const y = 70 + r * 50; for (let c = 0; c < m; c++) { const v = c === r ? sys.B[r] : c === r - 1 ? sys.A[r] : c === r + 1 ? sys.C[r] : 0; ctx.fillStyle = VCS.rgba(v ? (c === r ? PURPLE : BLUE) : GREY, v ? 0.2 : 0.05); ctx.fillRect(60 + c * 70, y, 64, 40); plot.label(ctx, String(+v.toFixed(3)), 92 + c * 70, y + 26, { size: 14, mono: true, weight: 800, align: 'center' }); } plot.label(ctx, `c${r}`, 60 + m * 70 + 20, y + 26, { size: 14, mono: true, weight: 800 }); plot.label(ctx, `= ${(+sys.D[r].toFixed(4))}`, 60 + m * 70 + 70, y + 26, { size: 14, mono: true, weight: 800 }); }
        if (t > 0.9) plot.label(ctx, `solution c = (${N2.seg.map(s => s.c.toFixed(4)).concat([0]).join(', ')})`, 60, 300, { size: 14, mono: true, weight: 800, color: GREEN });
        calc.textContent = 'rows 0 and 3 encode the natural boundary condition (c₀ = c₃ = 0); diagonally dominant, so no pivoting is needed';
        return;
      }
      if (fr.ph === 'derivs') {
        [[S1.S, 'S(x)', BLUE, 1.5, 5.5, 20], [S1.dS, 'S′(x)', PURPLE, 0, 3, 145], [S1.d2S, 'S″(x)', AMBER, -0.2, 2, 270]].forEach(([f, nm, col, lo, hi, y0], k) => { const b = box(120, y0, 760, 105, 1, 3, lo, hi); if (t * 3 > k) { plot.line(ctx, [[b.X(1), b.Y(Math.max(lo, 0))], [b.X(3), b.Y(Math.max(lo, 0))]], th.axis, 1); fn(ctx, b, f, col, 2.6); plot.label(ctx, nm, 30, y0 + 55, { size: 14, weight: 800, color: col }); plot.line(ctx, [[b.X(2), y0], [b.X(2), y0 + 105]], GREY, 1, [4, 4]); } });
        calc.textContent = 'all three curves are continuous at x = 2 (dashed); the third derivative S‴ = 6dⱼ jumps from 1.5 to −1.5';
        return;
      }
      if (fr.ph === 'eclamp') {
        const b = box(70, 20, 860, 330, 0, 3, 0, 21); axes(ctx, b, [0, 0.5, 1, 1.5, 2, 2.5, 3], [0, 5, 10, 15, 20]);
        fn(ctx, b, Math.exp, GREY, 6); fn(ctx, b, S2.S, GREEN, 2.4, 0, 3, t); if (t > 0.4) fn(ctx, b, N2.S, RED, 2.2, 0, 3, Math.min(1, (t - 0.4) / 0.6));
        P.EX2.xs.forEach((x, k) => dot(ctx, b.X(x), b.Y(P.EX2.ys[k]), BLUE));
        plot.label(ctx, 'grey: eˣ · green: clamped (S′ = 1, e³ at the ends) · red: natural (S″ = 0 at the ends)', 80, 40, { size: 12, weight: 800 });
        let eC = 0, eN = 0; for (let k = 0; k <= 300; k++) { const x = 3 * k / 300; eC = Math.max(eC, Math.abs(S2.S(x) - Math.exp(x))); eN = Math.max(eN, Math.abs(N2.S(x) - Math.exp(x))); }
        calc.textContent = `max error: clamped ${eC.toFixed(4)}, natural ${eN.toFixed(4)}`;
        return;
      }
      if (fr.ph === 'runge') {
        const b = box(70, 20, 860, 330, -1, 1, -0.8, 2.2); axes(ctx, b, [-1, -0.5, 0, 0.5, 1], [-0.5, 0, 0.5, 1, 1.5, 2]);
        plot.line(ctx, [[b.X(-1), b.Y(0)], [b.X(1), b.Y(0)]], th.axis, 1);
        fn(ctx, b, P.runge, GREY, 6); fn(ctx, b, R.P, RED, 2.2, -1, 1, t); fn(ctx, b, R.Sp.S, GREEN, 2.4, -1, 1, Math.min(1, t * 1.4));
        R.xs.forEach((x, k) => dot(ctx, b.X(x), b.Y(R.ys[k]), BLUE, 4.5));
        calc.textContent = `max error — polynomial of degree ${n}: ${R.eP.toFixed(3)}; natural spline: ${R.eS.toFixed(4)}`;
        return;
      }
      const X0 = 100, W = 760, Y0 = 350, H = 300, lh = h => Math.log10(h), le = e => Math.log10(e), X = h => X0 + (lh(h) - lh(0.05)) / (lh(1.2) - lh(0.05)) * W, Y = e => Y0 - (le(e) + 7) / 6 * H, k = Math.ceil(t * CV.length);
      plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, Y0 - H]], th.axis, 1);
      [0.0625, 0.125, 0.25, 0.5, 1].forEach(h => plot.label(ctx, String(h), X(h), Y0 + 15, { size: 10, align: 'center', color: th.muted })); [-7, -5, -3, -1].forEach(p => plot.label(ctx, `1e${p}`, X0 - 6, Y(Math.pow(10, p)) + 4, { size: 10, align: 'right', color: th.muted }));
      plot.line(ctx, CV.slice(0, k).map(c => [X(c.h), Y(c.e)]), GREEN, 2.6); CV.slice(0, k).forEach(c => { dot(ctx, X(c.h), Y(c.e), GREEN, 5); plot.label(ctx, `n=${c.n}`, X(c.h) + 8, Y(c.e) - 6, { size: 11, weight: 800 }); });
      if (t > 0.6) { const c0 = CV[0]; plot.line(ctx, [[X(c0.h), Y(c0.e)], [X(c0.h / 16), Y(c0.e / 65536)]], GREY, 1.4, [5, 4]); plot.label(ctx, 'slope 4 reference', X(c0.h / 4) + 6, Y(c0.e / 256) + 20, { size: 11, color: th.muted }); }
      plot.label(ctx, 'h (knot spacing)', X0 + W, Y0 + 32, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, 'max |S − eˣ|', X0, 20, { size: 11, color: th.muted });
      calc.textContent = `ratios between successive errors: ${CV.slice(1).map((c, j) => (CV[j].e / c.e).toFixed(1)).join(', ')} → approaching 2⁴ = 16`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1600, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'Runge: intervals n', 4, 16, 1, n, v => { n = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
