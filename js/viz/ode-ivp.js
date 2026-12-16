/* VisualCS simulation — IVP methods: Euler steps on a slope field, the four RK4 slopes, five methods compared, log–log error vs h, Euler instability on a stiff problem, and an RK4 predator–prey phase portrait (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('ode-ivp', function (kit) {
    const I = VCS.ivp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Numerical solution of an initial value problem by Euler, Runge–Kutta and Adams methods');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8', TEAL = '#0d9488';
    const MC = { euler: RED, heun: AMBER, rk4: GREEN, ab4: PURPLE, pc: TEAL };
    let h = 0.2, hs = 0.15, RES, O, ST, LV;
    function build() {
      RES = I.METHODS.map(([k, nm]) => ({ k, nm, s: I.solve(k, h) })); O = I.orders(); ST = I.stiff(15, hs); LV = I.lotka();
      return [
        { s: 0, ph: 'euler', t: `Euler with h = ${h}: error ${RES[0].s.err[RES[0].s.err.length - 1].toFixed(3)} at t = 2`, x: 'Short grey strokes show the slope y′ = y − t² + 1 everywhere. Euler follows the slope at the start of each step in a straight line; because the true curve bends upward, it falls further behind each step.' },
        { s: 1, ph: 'rk4', t: 'RK4: four slopes in one step', x: 'k₁ at the start, k₂ and k₃ at the midpoint (using half-steps with k₁ and k₂), k₄ at the end. The weighted average (k₁ + 2k₂ + 2k₃ + k₄)/6 lands almost exactly on the true curve.' },
        { s: 2, ph: 'all', t: `Five methods with h = ${h}`, x: 'Euler (red) lags far behind; Heun (amber) is close; RK4, Adams–Bashforth and the predictor–corrector are nearly on top of the exact curve (black).' },
        { s: 3, ph: 'order', t: 'Error at t = 2 vs step size', x: 'On log–log axes each method’s error falls along a line whose slope is its order: 1 for Euler, 2 for Heun, 4 for RK4 and the Adams methods.' },
        { s: 4, ph: 'stiff', t: `y′ = −15y with h = ${hs}: Euler ${ST.stable ? 'stable' : 'UNSTABLE'}`, x: 'The exact solution decays almost instantly. Euler multiplies by (1 − 15h) each step: if that has magnitude above 1 the numbers oscillate and grow. RK4 tolerates a somewhat larger step.' },
        { s: 5, ph: 'lv', t: 'Predator–prey cycles with RK4', x: 'Rabbits x and foxes y: x′ = 1.1x − 0.4xy, y′ = 0.1xy − 0.4y. Left: populations over time. Right: the phase plane, where the solution traces a closed loop.', end: true }
      ];
    }
    const box = (x0, y0, w, hh, xl, xh, yl, yh) => ({ X: x => x0 + (x - xl) / (xh - xl) * w, Y: y => y0 + hh - (y - yl) / (yh - yl) * hh, x0, y0, w, h: hh, xl, xh, yl, yh });
    function axes(ctx, b, xt, yt) { const th = plot.theme(); plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1); plot.line(ctx, [[b.x0, b.y0], [b.x0, b.y0 + b.h]], th.axis, 1); xt.forEach(x => plot.label(ctx, String(x), b.X(x), b.y0 + b.h + 15, { size: 10, align: 'center', color: th.muted })); yt.forEach(y => plot.label(ctx, String(y), b.x0 - 6, b.Y(y) + 4, { size: 10, align: 'right', color: th.muted })); }
    const dot = (ctx, x, y, col, r = 4.5) => { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); };
    function exactCurve(ctx, b) { const pts = []; for (let k = 0; k <= 200; k++) { const t = b.xl + (b.xh - b.xl) * k / 200; pts.push([b.X(t), b.Y(I.exact(t))]); } plot.line(ctx, pts, plot.theme().text, 2.4); }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), e2 = k => { const s = RES.find(r => r.k === k).s; return s.err[s.err.length - 1]; };
      head.innerHTML = `<span class="ht-pill">h = ${h}</span><span class="ht-pill r">Euler ${e2('euler').toExponential(1)}</span><span class="ht-pill">Heun ${e2('heun').toExponential(1)}</span><span class="ht-pill g">RK4 ${e2('rk4').toExponential(1)}</span><span class="ht-pill b">PC ${e2('pc').toExponential(1)}</span>`;
      if (fr.ph === 'euler') {
        const b = box(70, 20, 860, 330, 0, 2, 0, 6); axes(ctx, b, [0, 0.5, 1, 1.5, 2], [0, 2, 4, 6]);
        for (let tt = 0; tt <= 2; tt += 0.125) for (let y = 0.25; y <= 6; y += 0.5) { const m = I.f(tt, y), dx = 0.05, len = Math.hypot(b.X(dx) - b.X(0), b.Y(y + m * dx) - b.Y(y)); const sx = (b.X(dx) - b.X(0)) / len * 9, sy = (b.Y(y + m * dx) - b.Y(y)) / len * 9; plot.line(ctx, [[b.X(tt) - sx, b.Y(y) - sy], [b.X(tt) + sx, b.Y(y) + sy]], GREY, 1); }
        exactCurve(ctx, b); const s = RES[0].s, n = Math.ceil(t * (s.ts.length - 1));
        for (let k = 0; k < n; k++) { plot.line(ctx, [[b.X(s.ts[k]), b.Y(s.ys[k])], [b.X(s.ts[k + 1]), b.Y(s.ys[k + 1])]], RED, 2.6); dot(ctx, b.X(s.ts[k + 1]), b.Y(s.ys[k + 1]), RED); plot.line(ctx, [[b.X(s.ts[k + 1]), b.Y(s.ys[k + 1])], [b.X(s.ts[k + 1]), b.Y(I.exact(s.ts[k + 1]))]], VCS.rgba(RED, 0.4), 1, [3, 3]); }
        dot(ctx, b.X(0), b.Y(0.5), BLUE, 6);
        calc.textContent = `w₁ = 0.5 + ${h}·f(0, 0.5) = ${s.ys[1].toFixed(4)} vs exact ${I.exact(s.ts[1]).toFixed(4)} — dashed lines show the growing gap`;
        return;
      }
      if (fr.ph === 'rk4') {
        const S = I.rk4Stages(0, 0.5, 0.5), b = box(80, 20, 820, 340, -0.05, 0.6, 0.4, 1.6); axes(ctx, b, [0, 0.25, 0.5], [0.5, 0.75, 1, 1.25, 1.5]);
        exactCurve(ctx, b); const col = [RED, AMBER, PURPLE, BLUE], n = Math.ceil(t * 5);
        S.k.slice(0, Math.min(4, n)).forEach((k, j) => { const [tt, y] = S.pts[j], dt = 0.12; plot.line(ctx, [[b.X(tt - dt), b.Y(y - k * dt)], [b.X(tt + dt), b.Y(y + k * dt)]], col[j], 2.4); dot(ctx, b.X(tt), b.Y(y), col[j], 5); plot.label(ctx, `k${j + 1} = ${k.toFixed(3)}`, b.X(tt) + (j === 1 ? -10 : 10), b.Y(y) + (j === 2 ? 20 : -10), { size: 12, weight: 800, color: col[j], align: j === 1 ? 'right' : 'left' }); });
        if (n > 4) { plot.line(ctx, [[b.X(0), b.Y(0.5)], [b.X(0.5), b.Y(S.next)]], GREEN, 3); dot(ctx, b.X(0.5), b.Y(S.next), GREEN, 6); plot.label(ctx, `RK4: ${S.next.toFixed(5)}   exact: ${I.exact(0.5).toFixed(5)}`, b.X(0.5) - 10, b.Y(S.next) - 14, { size: 13, weight: 800, align: 'right', color: GREEN }); }
        calc.textContent = `one step of h = 0.5 from (0, 0.5): average slope (k₁ + 2k₂ + 2k₃ + k₄)/6 = ${((S.k[0] + 2 * S.k[1] + 2 * S.k[2] + S.k[3]) / 6).toFixed(4)}`;
        return;
      }
      if (fr.ph === 'all') {
        const b = box(70, 20, 640, 330, 0, 2, 0, 6); axes(ctx, b, [0, 0.5, 1, 1.5, 2], [0, 2, 4, 6]); exactCurve(ctx, b);
        RES.forEach((r, q) => { const n = Math.ceil(t * r.s.ts.length); plot.line(ctx, r.s.ts.slice(0, n).map((tt, k) => [b.X(tt), b.Y(r.s.ys[k])]), MC[r.k], 2); r.s.ts.slice(0, n).forEach((tt, k) => dot(ctx, b.X(tt), b.Y(r.s.ys[k]), MC[r.k], 3)); plot.label(ctx, `${r.nm}: ${r.s.ys[r.s.ys.length - 1].toFixed(5)}`, 740, 50 + q * 28, { size: 12, weight: 800, color: MC[r.k] }); });
        plot.label(ctx, `exact y(2) = ${I.exact(2).toFixed(5)}`, 740, 50 + 5 * 28, { size: 12, weight: 800 });
        calc.textContent = 'Adams methods reuse the last four slopes; the first three steps come from RK4';
        return;
      }
      if (fr.ph === 'order') {
        const X0 = 90, W = 780, Y0 = 350, H = 300, X = hh => X0 + (Math.log10(hh) - Math.log10(0.02)) / (Math.log10(0.25) - Math.log10(0.02)) * W, Y = e => Y0 - (Math.log10(e) + 9) / 9 * H;
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, Y0 - H]], th.axis, 1);
        [0.025, 0.05, 0.1, 0.2].forEach(hh => plot.label(ctx, String(hh), X(hh), Y0 + 15, { size: 10, align: 'center', color: th.muted })); [-8, -6, -4, -2, 0].forEach(p => plot.label(ctx, `1e${p}`, X0 - 6, Y(Math.pow(10, p)) + 4, { size: 10, align: 'right', color: th.muted }));
        O.forEach((o, q) => { const n = Math.ceil(t * o.hs.length); plot.line(ctx, o.hs.slice(0, n).map((hh, k) => [X(hh), Y(o.e[k])]), MC[o.k], 2.4); o.hs.slice(0, n).forEach((hh, k) => dot(ctx, X(hh), Y(o.e[k]), MC[o.k], 4)); plot.label(ctx, `${o.nm} (slope ≈ ${o.slope[o.slope.length - 1].toFixed(2)})`, X0 + W - 10, 40 + q * 20, { size: 11, weight: 800, align: 'right', color: MC[o.k] }); });
        plot.label(ctx, 'step size h', X0 + W, Y0 + 32, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, '|error at t = 2|', X0, 20, { size: 11, color: th.muted });
        calc.textContent = 'halving h: Euler error ÷2, Heun ÷4, RK4 ÷16';
        return;
      }
      if (fr.ph === 'stiff') {
        const b = box(80, 20, 840, 330, 0, 1.5, -3, 3), n = Math.ceil(t * ST.ts.length); axes(ctx, b, [0, 0.5, 1, 1.5], [-3, -1, 0, 1, 3]);
        plot.line(ctx, [[b.X(0), b.Y(0)], [b.X(1.5), b.Y(0)]], th.axis, 1);
        const pts = []; for (let k = 0; k <= 150; k++) { const tt = 1.5 * k / 150; pts.push([b.X(tt), b.Y(Math.exp(-15 * tt))]); } plot.line(ctx, pts, th.text, 2.4);
        const clip = v => Math.max(-3, Math.min(3, v));
        plot.line(ctx, ST.ts.slice(0, n).map((tt, k) => [b.X(tt), b.Y(clip(ST.ys[k]))]), RED, 2.4); ST.ts.slice(0, n).forEach((tt, k) => dot(ctx, b.X(tt), b.Y(clip(ST.ys[k])), RED));
        plot.line(ctx, ST.ts.slice(0, n).map((tt, k) => [b.X(tt), b.Y(clip(ST.yr[k]))]), GREEN, 2);
        plot.label(ctx, `Euler factor 1 − 15h = ${ST.factor.toFixed(2)}   (stable needs h ≤ ${(2 / 15).toFixed(3)})`, 100, 40, { size: 13, weight: 800, color: ST.stable ? GREEN : RED });
        calc.textContent = `Euler values: ${ST.ys.slice(0, 8).map(v => v.toFixed(2)).join(', ')}… · RK4 (green) is stable for h ≤ about 0.186 here`;
        return;
      }
      const n = Math.ceil(t * LV.length), b1 = box(60, 20, 430, 330, 0, 30, 0, 20), b2 = box(560, 20, 400, 330, 0, 20, 0, 12);
      axes(ctx, b1, [0, 10, 20, 30], [0, 5, 10, 15, 20]); axes(ctx, b2, [0, 5, 10, 15, 20], [0, 4, 8, 12]);
      plot.line(ctx, LV.slice(0, n).map((u, k) => [b1.X(k * 0.05), b1.Y(u[0])]), GREEN, 2); plot.line(ctx, LV.slice(0, n).map((u, k) => [b1.X(k * 0.05), b1.Y(u[1])]), RED, 2);
      plot.line(ctx, LV.slice(0, n).map(u => [b2.X(u[0]), b2.Y(u[1])]), PURPLE, 2); dot(ctx, b2.X(LV[Math.max(0, n - 1)][0]), b2.Y(LV[Math.max(0, n - 1)][1]), PURPLE, 6);
      plot.label(ctx, 'green: rabbits x · red: foxes y', 70, 14, { size: 12, weight: 800 }); plot.label(ctx, 'phase plane (x, y)', 570, 14, { size: 12, weight: 800, color: PURPLE });
      plot.label(ctx, 'time', 490, 380, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, 'rabbits', 960, 380, { size: 11, align: 'right', color: th.muted });
      calc.textContent = `RK4 with h = 0.05 for 30 time units (${LV.length - 1} steps); the orbit closes because the system conserves a quantity`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'lv' ? 2200 : 1600, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'step h', 0.05, 0.4, 0.05, h, v => { h = +v.toFixed(2); kit.setFrames(build(), true); });
    kit.slider(ctrl, 'stiff step h', 0.02, 0.2, 0.01, hs, v => { hs = +v.toFixed(2); kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
