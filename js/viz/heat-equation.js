/* VisualCS simulation — the heat equation: a tent of heat on a rod with cold ends drawn as a colour strip and a profile, the exact series at several times, explicit FTCS steps against the exact curve (sliders: r, grid intervals), the r = 0.6 run see-sawing out of control, amplification factors of FTCS, backward Euler and Crank–Nicolson against frequency, and a large-step comparison of the three schemes, from VCS.pde */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('heat-equation', function (kit) {
    const P = VCS.pde, plot = VCS.plot, PI = Math.PI;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Heat equation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let r = 0.4, n = 10;
    function build() {
      const x = P.grid(n), u0 = x.map(P.tent), dx = 1 / n, dt = r * dx * dx, f = [];
      f.push({ s: 0, kind: 'rod', xs: x, u: u0, tm: 0, t: 'u_t = α u_xx: a tent of heat (peak 100) on a rod whose ends are held at 0; heat flows down the gradient', x: 'Where the profile is curved down (peak), u_xx < 0 and the temperature falls.' });
      f.push({ s: 1, kind: 'exact', t: `exact series u = Σ bₙ e^{−n²π²t} sin nπx at t = 0, 0.01, 0.03, 0.1, 0.2: u(½) = ${[0, 0.01, 0.03, 0.1, 0.2].map(t => P.heatExact(0.5, t).toFixed(2)).join(', ')}`, x: 'The corner rounds off at once; then a single sine arch decays like e^{−π²t}.' });
      const K = Math.max(4, Math.round(0.1 / dt)), run = P.ftcs(u0, r, K);
      [0, Math.round(K / 8), Math.round(K / 4), Math.round(K / 2), K].forEach(k => { const t = k * dt, ex = P.heatExact(0.5, t), err = Math.max(...x.map((xi, i) => Math.abs(run[k][i] - P.heatExact(xi, t)))); f.push({ s: 2, kind: 'rod', xs: x, u: run[k], tm: t, ex: true, t: `FTCS, r = ${r} (Δx = ${dx.toFixed(3)}, Δt = ${dt.toExponential(2)}), step ${k}, t = ${t.toFixed(4)}: u(½) = ${run[k][Math.round(n / 2)].toFixed(3)} vs exact ${ex.toFixed(3)}; max error ${err < 1e4 ? err.toFixed(3) : err.toExponential(2)}`, x: r <= 0.5 ? 'Dots: the scheme. Line: the exact series.' : 'r > ½: watch the dots start to zig-zag.' }); });
      const bad = P.ftcs(u0, 0.6, 30);
      [6, 14, 22, 30].forEach(k => f.push({ s: 3, kind: 'rod', xs: x, u: bad[k], tm: k * 0.6 * dx * dx, ex: true, wild: true, t: `r = 0.6, step ${k}: max |u| = ${Math.max(...bad[k].map(Math.abs)).toExponential(2)} — the sawtooth mode grows by |1 − 4r| = 1.4 each step`, x: 'Each point overshoots the neighbour average and the error flips sign every step.' }));
      f.push({ s: 4, kind: 'amp', t: `amplification at r = ${r}: FTCS G(π) = ${(1 - 4 * r).toFixed(2)}, backward Euler ${(1 / (1 + 4 * r)).toFixed(3)}, Crank–Nicolson ${((1 - 2 * r) / (1 + 2 * r)).toFixed(3)}`, x: 'Stable means |G| ≤ 1 for every frequency θ; FTCS leaves the band once r > ½.' });
      const rb = 2, Kb = Math.round(0.4 / (rb * dx * dx)), cn = P.theta(u0, rb, Kb, 0.5), be = P.theta(u0, rb, Kb, 1), fe = P.ftcs(u0, rb, Math.min(Kb, 12));
      f.push({ s: 5, kind: 'implicit', xs: x, cn: cn[Kb], be: be[Kb], fe: fe[fe.length - 1], tb: Kb * rb * dx * dx, t: `r = 2 to t = ${(Kb * rb * dx * dx).toFixed(2)} (${Kb} steps): Crank–Nicolson u(½) = ${cn[Kb][Math.round(n / 2)].toFixed(3)}, backward Euler ${be[Kb][Math.round(n / 2)].toFixed(3)}, exact ${P.heatExact(0.5, Kb * rb * dx * dx).toFixed(3)}; FTCS diverged`, x: 'Implicit schemes solve a tridiagonal system per step (Thomas algorithm) and survive any r.', end: true });
      return f;
    }
    const box = { x: 70, y: 30, w: 600, h: 280 }, X = x => box.x + x * box.w;
    function frameAxes(ctx, th, yr) { const Y = v => box.y + box.h - (v - yr[0]) / (yr[1] - yr[0]) * box.h; plot.line(ctx, [[box.x, Y(0)], [box.x + box.w, Y(0)]], th.axis, 1.5); [0, 0.25, 0.5, 0.75, 1].forEach(v => plot.label(ctx, String(v), X(v), box.y + box.h + 16, { size: 11, align: 'center', color: th.muted })); const step = yr[1] - yr[0] === 120 ? 25 : yr[1] - yr[0] === 50 ? 10 : null; for (let v = step ? 0 : yr[0]; v <= yr[1] + 1e-9; v += step || (yr[1] - yr[0]) / 4) plot.label(ctx, v.toFixed(0), box.x - 8, Y(v) + 4, { size: 11, align: 'right', color: th.muted }); return Y; }
    function strip(ctx, th, x, u) { const y0 = 360; x.forEach((xi, i) => { if (i === x.length - 1) return; const v = (u[i] + u[i + 1]) / 2; ctx.fillStyle = Math.abs(v) > 200 ? '#111' : P.heat(v / 100); ctx.fillRect(X(xi), y0, X(x[i + 1]) - X(xi) + 0.5, 30); }); ctx.strokeStyle = th.axis; ctx.strokeRect(box.x, y0, box.w, 30); plot.label(ctx, 'rod (colour = temperature)', box.x, y0 + 50, { size: 12, color: th.muted }); }
    const exactCurve = (ctx, Y, t, col, w, dash) => { const pts = []; for (let k = 0; k <= 200; k++) pts.push([X(k / 200), Y(P.heatExact(k / 200, t))]); plot.line(ctx, pts, col, w, dash); };
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'rod') {
        const big = Math.max(...fr.u.map(Math.abs)), yr = fr.wild && big > 110 ? [-big * 1.1, big * 1.1] : [-10, 110], Y = frameAxes(ctx, th, yr);
        if (fr.ex) exactCurve(ctx, Y, fr.tm, GREEN, 2.5);
        else { exactCurve(ctx, Y, 0, SLATE, 2, [6, 4]); [[0.25, 1], [0.75, -1]].forEach(([xx, d]) => plot.arrow(ctx, X(xx), Y(P.tent(xx)) - 30, X(xx + d * 0.18 * -1), Y(P.tent(xx)) - 30, RED, { w: 2.5 })); plot.label(ctx, 'heat flows to the cold ends', X(0.5), Y(100) - 8, { size: 13, weight: 700, align: 'center', color: RED }); }
        plot.line(ctx, fr.xs.map((xi, k) => [X(xi), Y(fr.u[k])]), fr.wild ? RED : BLUE, 1.5);
        fr.xs.forEach((xi, k) => plot.circle(ctx, X(xi), Y(fr.u[k]), 4.5, fr.wild ? RED : BLUE, { fill: fr.wild ? RED : BLUE }));
        strip(ctx, th, fr.xs, fr.u);
        plot.label(ctx, `t = ${fr.tm.toFixed(4)}`, 720, 60, { size: 18, weight: 800, color: th.text });
        plot.label(ctx, fr.ex ? '● scheme  — exact' : 'initial temperature', 720, 90, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.wild ? 'UNSTABLE r = 0.6' : fr.ex ? 'FTCS' : 'MODEL'}</span><span class="ht-pill b">r = ${fr.wild ? 0.6 : r}</span><span class="ht-pill ${fr.wild || r > 0.5 ? 'r' : 'g'}">${fr.wild || r > 0.5 ? 'r > ½' : 'r ≤ ½'}</span>`;
      } else if (fr.kind === 'exact') {
        const Y = frameAxes(ctx, th, [-10, 110]), ts = [0, 0.01, 0.03, 0.1, 0.2], cols = [SLATE, RED, AMBER, GREEN, BLUE];
        ts.forEach((t, k) => { exactCurve(ctx, Y, t, cols[k], 3); plot.label(ctx, `t = ${t}`, 720, 60 + k * 28, { size: 14, weight: 800, color: cols[k] }); });
        head.innerHTML = '<span class="ht-pill">EXACT</span><span class="ht-pill b">Fourier sine series</span>';
      } else if (fr.kind === 'amp') {
        const bx = { x: 90, y: 30, w: 600, h: 340 }, Xt = th0 => bx.x + th0 / PI * bx.w, Yg = g => bx.y + bx.h / 2 - g / 2.2 * bx.h / 2;
        ctx.fillStyle = VCS.rgba(GREEN, 0.08); ctx.fillRect(bx.x, Yg(1), bx.w, Yg(-1) - Yg(1));
        [-2, -1, 0, 1, 2].forEach(g => { plot.line(ctx, [[bx.x, Yg(g)], [bx.x + bx.w, Yg(g)]], th.grid, 1); plot.label(ctx, String(g), bx.x - 8, Yg(g) + 4, { size: 11, align: 'right', color: th.muted }); });
        ['0', 'π/2', 'π'].forEach((s, k) => plot.label(ctx, s, bx.x + k * bx.w / 2, bx.y + bx.h + 16, { size: 12, align: 'center', color: th.muted }));
        plot.label(ctx, 'frequency θ (π = sawtooth mode)', bx.x + bx.w / 2, bx.y + bx.h + 36, { size: 12, align: 'center', color: th.muted });
        const cur = (g, col, lab, ly) => { const pts = []; for (let k = 0; k <= 200; k++) { const t0 = k / 200 * PI, v = g(t0); pts.push([Xt(t0), Yg(Math.max(-2.2, Math.min(2.2, v)))]); } plot.line(ctx, pts, col, 3); plot.label(ctx, lab, 730, ly, { size: 14, weight: 800, color: col }); };
        cur(t0 => 1 - 4 * r * Math.sin(t0 / 2) ** 2, RED, `FTCS  G(π) = ${(1 - 4 * r).toFixed(2)}`, 80);
        cur(t0 => 1 / (1 + 4 * r * Math.sin(t0 / 2) ** 2), PURPLE, 'backward Euler', 110);
        cur(t0 => (1 - 2 * r * Math.sin(t0 / 2) ** 2) / (1 + 2 * r * Math.sin(t0 / 2) ** 2), GREEN, 'Crank–Nicolson', 140);
        cur(t0 => Math.exp(-4 * r * Math.sin(t0 / 2) ** 2 * 1), SLATE, 'exact e^{−4r sin²(θ/2)}', 170);
        plot.label(ctx, 'green band: |G| ≤ 1 (stable)', 730, 220, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">VON NEUMANN</span><span class="ht-pill b">r = ${r}</span><span class="ht-pill ${r > 0.5 ? 'r' : 'g'}">FTCS ${r > 0.5 ? 'unstable' : 'stable'}</span>`;
      } else {
        const Y = frameAxes(ctx, th, [-10, 40]);
        exactCurve(ctx, Y, fr.tb, GREEN, 3);
        [[fr.cn, BLUE, 'Crank–Nicolson'], [fr.be, PURPLE, 'backward Euler']].forEach(([u, col, lab], k) => { plot.line(ctx, fr.xs.map((xi, j) => [X(xi), Y(u[j])]), col, 2, [5, 4]); fr.xs.forEach((xi, j) => plot.circle(ctx, X(xi), Y(u[j]), 4, col, { fill: col })); plot.label(ctx, `${lab}: ${u[Math.round(n / 2)].toFixed(3)}`, 720, 80 + k * 30, { size: 14, weight: 800, color: col }); });
        plot.label(ctx, `exact: ${P.heatExact(0.5, fr.tb).toFixed(3)}`, 720, 140, { size: 14, weight: 800, color: GREEN });
        plot.label(ctx, `FTCS: |u| ≈ ${Math.max(...fr.fe.map(Math.abs)).toExponential(1)} after ${Math.min(12, Math.round(fr.tb / (2 / n / n)))} steps`, 720, 170, { size: 14, weight: 800, color: RED });
        plot.label(ctx, 'all at r = 2 (Δt 4× the FTCS limit)', 720, 210, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">IMPLICIT</span><span class="ht-pill b">r = 2</span><span class="ht-pill g">stable</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'mesh ratio r = αΔt/Δx²', 0.1, 0.7, 0.05, r, v => { r = Math.round(v * 20) / 20; kit.setFrames(build(), true); }, v => (Math.round(v * 20) / 20).toFixed(2));
    kit.slider(ctrl, 'grid intervals', 6, 20, 2, n, v => { n = Math.round(v / 2) * 2; kit.setFrames(build(), true); }, v => String(Math.round(v / 2) * 2));
    return { frames: build(), render };
  });
})();
