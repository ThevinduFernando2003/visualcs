/* VisualCS simulation — root finding: bisection brackets, the fixed-point cobweb, Newton tangents and secant chords, error decay on a log scale, Newton for a 2 × 2 system, and Newton basins of attraction for z³ = 1 (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('root-finding', function (kit) {
    const Rf = VCS.roots, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Root-finding methods converging on the root of x³ − 2x − 5');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let x0 = 3, B, P, N, S, NS, BAS;
    function build() {
      B = Rf.bisection(); P = Rf.fixedPoint(); N = Rf.newton(x0); S = Rf.secant(); NS = Rf.newtonSystem(); if (!BAS) BAS = Rf.basins(150, 70);
      return [
        { s: 0, ph: 'bis', t: `Bisection: ${B.length} halvings to 10⁻¹⁰`, x: 'The bracket [a, b] always contains a sign change. Each step tests the midpoint and keeps the half where the sign still changes.' },
        { s: 1, ph: 'cob', t: 'Fixed point: x = ∛(2x + 5) — the cobweb', x: 'Go up to the curve y = g(x), across to the line y = x, repeat. Because the curve is flatter than the line (|g′| ≈ 0.15), the cobweb spirals in.' },
        { s: 2, ph: 'newt', t: `Newton from x₀ = ${x0} (${N.length - 1} steps) and secant (${S.length - 2} steps)`, x: 'Left: each Newton step follows the tangent at the current point to the x-axis. Right: the secant uses the chord through the last two points instead.' },
        { s: 3, ph: 'err', t: 'Errors on a log scale', x: 'Straight lines mean linear convergence (bisection, fixed point). Curves that plunge faster and faster are superlinear (secant) and quadratic (Newton).' },
        { s: 4, ph: 'sys', t: 'Newton for x² + y² = 4 and eˣ + y = 1', x: 'The solutions are where the circle and the curve cross. Each step linearises both equations with the Jacobian and jumps to where the tangent planes meet.' },
        { s: 5, ph: 'bas', t: 'Newton basins for z³ = 1', x: 'Each pixel is a starting point in the complex plane, coloured by the cube root of 1 that Newton reaches (darker = more steps). The boundaries are fractal.', end: true }
      ];
    }
    const box = (x0b, y0b, w, h, xl, xh, yl, yh) => ({ X: x => x0b + (x - xl) / (xh - xl) * w, Y: y => y0b + h - (y - yl) / (yh - yl) * h, x0b, y0b, w, h, xl, xh, yl, yh });
    function axes(ctx, b, xt, yt) { const th = plot.theme(); plot.line(ctx, [[b.x0b, b.Y(0)], [b.x0b + b.w, b.Y(0)]], th.axis, 1); xt.forEach(x => plot.label(ctx, String(x), b.X(x), b.Y(0) + 15, { size: 10, align: 'center', color: th.muted })); (yt || []).forEach(y => plot.label(ctx, String(y), b.x0b - 6, b.Y(y) + 4, { size: 10, align: 'right', color: th.muted })); }
    function curve(ctx, b, fn, col, w = 2.4) { const pts = []; for (let k = 0; k <= 300; k++) { const x = b.xl + (b.xh - b.xl) * k / 300, y = fn(x); if (y >= b.yl && y <= b.yh) pts.push([b.X(x), b.Y(y)]); else if (pts.length) { plot.line(ctx, pts, col, w); pts.length = 0; } } plot.line(ctx, pts, col, w); }
    const dot = (ctx, x, y, col, r = 5) => { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); };
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">root ${Rf.ROOT.toFixed(10)}</span><span class="ht-pill">bisection ${B.length}</span><span class="ht-pill b">fixed point ${P.length - 1}</span><span class="ht-pill">secant ${S.length - 2}</span><span class="ht-pill g">Newton ${N.length - 1}</span>`;
      if (fr.ph === 'bis') {
        const b = box(60, 20, 880, 300, 1.9, 3.1, -6, 16), k = Math.min(B.length - 1, Math.floor(t * 12));
        axes(ctx, b, [2, 2.25, 2.5, 2.75, 3], [-5, 0, 5, 10, 15]); curve(ctx, b, Rf.f, BLUE);
        B.slice(0, k + 1).forEach((s, j) => { const y = 340 + 0; ctx.fillStyle = VCS.rgba(j === k ? AMBER : GREY, j === k ? 0.35 : 0.12); ctx.fillRect(b.X(s.a), b.Y(16) + j * 3, b.X(s.b) - b.X(s.a), 300 - j * 3); void y; });
        const s = B[k]; plot.line(ctx, [[b.X(s.x), b.Y(-6)], [b.X(s.x), b.Y(16)]], RED, 1.5, [4, 3]); dot(ctx, b.X(s.x), b.Y(Rf.f(s.x)), RED);
        plot.label(ctx, `step ${k + 1}: [${s.a.toFixed(6)}, ${s.b.toFixed(6)}], midpoint ${s.x.toFixed(6)}, f(m) = ${Rf.f(s.x).toFixed(4)}`, 60, 380, { size: 13, mono: true, weight: 800 });
        calc.textContent = `interval width ${(s.b - s.a).toExponential(2)} — halves every step; ${B.length} steps reach 10⁻¹⁰`;
        return;
      }
      if (fr.ph === 'cob') {
        const b = box(80, 20, 600, 340, 1.95, 2.25, 1.95, 2.25), n = Math.ceil(t * 8);
        plot.line(ctx, [[b.X(1.95), b.Y(1.95)], [b.X(2.25), b.Y(2.25)]], GREY, 1.6); curve(ctx, b, Rf.g, PURPLE);
        [1.95, 2.05, 2.15, 2.25].forEach(x => { plot.label(ctx, x.toFixed(2), b.X(x), b.Y(1.95) + 15, { size: 10, align: 'center', color: th.muted }); plot.label(ctx, x.toFixed(2), b.x0b - 6, b.Y(x) + 4, { size: 10, align: 'right', color: th.muted }); });
        let x = P[0].x; const pts = [[b.X(x), b.Y(1.95)]]; for (let k = 1; k <= n && k < P.length; k++) { pts.push([b.X(x), b.Y(Rf.g(x))]); x = P[k].x; pts.push([b.X(x), b.Y(x)]); } plot.line(ctx, pts, RED, 2);
        plot.label(ctx, 'y = g(x)', b.X(2.2), b.Y(Rf.g(2.2)) - 8, { size: 12, weight: 800, color: PURPLE }); plot.label(ctx, 'y = x', b.X(2.2), b.Y(2.2) + 18, { size: 12, weight: 800, color: GREY });
        P.slice(0, n + 1).forEach((s, k) => plot.label(ctx, `x${k} = ${s.x.toFixed(10)}`, 720, 40 + k * 26, { size: 12, mono: true }));
        calc.textContent = `|g′(p)| ≈ 0.152: each step multiplies the error by about 0.15 → linear convergence, ${P.length - 1} steps to 10⁻¹⁰`;
        return;
      }
      if (fr.ph === 'newt') {
        const bl = box(50, 20, 440, 320, 1.9, 3.6, -6, 30), br = box(540, 20, 440, 320, 1.9, 3.6, -6, 30);
        [[bl, 'Newton: tangents', N, GREEN], [br, 'Secant: chords', S, AMBER]].forEach(([b, nm, it, col], q) => {
          axes(ctx, b, [2, 2.5, 3, 3.5]); curve(ctx, b, Rf.f, BLUE, 2); plot.label(ctx, nm, b.x0b, 14, { size: 13, weight: 800, color: col });
          const steps = q === 0 ? it.slice(1) : it.slice(2), n = Math.ceil(t * steps.length);
          steps.slice(0, n).forEach((s, k) => {
            const a = q === 0 ? s.from : s.a, c = q === 0 ? s.from : s.b;
            if (a == null) return;
            if (q === 0) { const xa = Math.max(b.xl, Math.min(b.xh, a)); plot.line(ctx, [[b.X(xa), b.Y(Math.min(b.yh, Rf.f(xa)))], [b.X(Math.max(b.xl, Math.min(b.xh, s.x))), b.Y(0)]], col, 1.6); plot.line(ctx, [[b.X(Math.max(b.xl, Math.min(b.xh, s.x))), b.Y(0)], [b.X(Math.max(b.xl, Math.min(b.xh, s.x))), b.Y(Math.max(b.yl, Math.min(b.yh, Rf.f(s.x))))]], GREY, 1, [3, 3]); }
            else { plot.line(ctx, [[b.X(a), b.Y(Math.min(b.yh, Rf.f(a)))], [b.X(s.x), b.Y(0)]], col, 1.6); dot(ctx, b.X(c), b.Y(Math.min(b.yh, Rf.f(c))), col, 3.5); }
            dot(ctx, b.X(Math.max(b.xl, Math.min(b.xh, s.x))), b.Y(0), k === n - 1 ? RED : col, 4);
          });
          plot.label(ctx, it.slice(0, 6).map(s => s.x.toFixed(5)).join(' → '), b.x0b, 375, { size: 11, mono: true, color: th.muted });
        });
        calc.textContent = `Newton from ${x0}: ${N.slice(0, 6).map(s => s.x.toFixed(6)).join(' → ')}${Math.abs(Rf.df(x0)) < 0.2 ? ' — f′(x₀) ≈ 0 makes the first step huge' : ''}`;
        return;
      }
      if (fr.ph === 'err') {
        const series = [['bisection', B.map(s => Math.abs(s.x - Rf.ROOT)), GREY], ['fixed point', Rf.order(P).e, PURPLE], ['secant', Rf.order(S).e, AMBER], [`Newton (x₀=${x0})`, Rf.order(N).e, GREEN]];
        const X0 = 70, W = 860, Y0 = 350, H = 300, maxK = 35, X = k => X0 + k / maxK * W, Y = e => Y0 - (Math.log10(Math.max(e, 1e-16)) + 16) / 17 * H;
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); [1, -4, -8, -12, -16].forEach(p => plot.label(ctx, `1e${p}`, X0 - 6, Y(Math.pow(10, p)) + 4, { size: 10, align: 'right', color: th.muted })); [0, 10, 20, 30].forEach(k => plot.label(ctx, String(k), X(k), Y0 + 15, { size: 10, align: 'center', color: th.muted }));
        series.forEach(([nm, e, col], q) => { const n = Math.ceil(t * e.length); plot.line(ctx, e.slice(0, n).map((v, k) => [X(k), Y(v)]), col, 2.6); e.slice(0, n).forEach((v, k) => dot(ctx, X(k), Y(v), col, 3)); plot.label(ctx, nm, X0 + W - 160, 40 + q * 20, { size: 12, weight: 800, color: col }); });
        plot.label(ctx, 'iteration', X0 + W, Y0 + 30, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, '|error|', X0, 24, { size: 11, color: th.muted });
        calc.textContent = `measured orders — fixed point ${Rf.order(P).p.slice(0, 3).map(x => x.toFixed(2)).join(', ')}; secant ${Rf.order(S).p.slice(-3).map(x => x.toFixed(2)).join(', ')}; Newton ${Rf.order(Rf.newton()).p.map(x => x.toFixed(2)).join(', ')}`;
        return;
      }
      if (fr.ph === 'sys') {
        const b = box(250, 10, 380, 380, -2.6, 2.6, -2.6, 2.6);
        plot.line(ctx, [[b.X(-2.6), b.Y(0)], [b.X(2.6), b.Y(0)]], th.axis, 1); plot.line(ctx, [[b.X(0), b.Y(-2.6)], [b.X(0), b.Y(2.6)]], th.axis, 1);
        const circ = []; for (let k = 0; k <= 200; k++) { const a = 2 * Math.PI * k / 200; circ.push([b.X(2 * Math.cos(a)), b.Y(2 * Math.sin(a))]); } plot.line(ctx, circ, BLUE, 2.4);
        curve(ctx, b, x => 1 - Math.exp(x), PURPLE);
        plot.label(ctx, 'x² + y² = 4', b.X(-2.5), b.Y(2.1), { size: 12, weight: 800, color: BLUE }); plot.label(ctx, 'y = 1 − eˣ', b.X(1.1), b.Y(-2.4), { size: 12, weight: 800, color: PURPLE });
        const n = Math.ceil(t * NS.length); plot.line(ctx, NS.slice(0, n).map(s => [b.X(s.v[0]), b.Y(s.v[1])]), RED, 2); NS.slice(0, n).forEach((s, k) => dot(ctx, b.X(s.v[0]), b.Y(s.v[1]), k === n - 1 ? RED : AMBER, 4));
        const other = Rf.newtonSystem([-1.5, 1]); const o = other[other.length - 1].v; dot(ctx, b.X(o[0]), b.Y(o[1]), GREEN, 5); plot.label(ctx, 'second solution', b.X(o[0]) - 10, b.Y(o[1]) - 10, { size: 11, weight: 800, color: GREEN, align: 'right' });
        NS.slice(0, n).forEach((s, k) => plot.label(ctx, `x⁽${k}⁾ = (${s.v[0].toFixed(7)}, ${s.v[1].toFixed(7)})`, 660, 40 + k * 24, { size: 12, mono: true }));
        calc.textContent = `J(x) = [[2x, 2y], [eˣ, 1]]; solve JΔ = −F each step · solutions (${NS[NS.length - 1].v.map(v => v.toFixed(5)).join(', ')}) and (${o.map(v => v.toFixed(5)).join(', ')})`;
        return;
      }
      const cw = 960 / BAS.nx, rh = 380 / BAS.ny, n = Math.ceil(t * BAS.cells.length), col = [RED, GREEN, BLUE];
      BAS.cells.slice(0, n).forEach(c => { ctx.fillStyle = c.r < 0 ? '#000' : VCS.rgba(col[c.r], Math.max(0.15, 1 - c.k / 18)); ctx.fillRect(20 + c.i * cw, 10 + c.j * rh, cw + 0.5, rh + 0.5); });
      calc.textContent = 'red: z = 1 · green: z = e^{2πi/3} · blue: z = e^{−2πi/3}; near the boundaries a tiny change of start changes the destination';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'bas' ? 2000 : 1500, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'Newton start x₀', 0.5, 3.5, 0.02, x0, v => { x0 = +v.toFixed(2); kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
