/* VisualCS simulation — complex functions: grids mapped by z² and eᶻ, z̄/z giving different limits along different rays, Cauchy–Riemann checks at a chosen point, orthogonal level curves of a harmonic pair, the principal logarithm’s branch cut, and |sin z| growing off the real axis (all computed by VCS.cfun / VCS.calc.C) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('complex-functions', function (kit) {
    const F = VCS.cfun, Cx = VCS.calc.C, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Complex mappings, Cauchy–Riemann equations and harmonic functions');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let a = 1; const f4 = v => (+v.toFixed(4)).toString();
    const plane = (x0, y0, w, h, r) => ({ X: x => x0 + w / 2 + x / r * w / 2, Y: y => y0 + h / 2 - y / r * h / 2, x0, y0, w, h, r });
    function axes(ctx, P, lab) { const th = plot.theme(); ctx.save(); ctx.strokeStyle = th.grid; ctx.strokeRect(P.x0, P.y0, P.w, P.h); ctx.restore(); plot.line(ctx, [[P.x0, P.Y(0)], [P.x0 + P.w, P.Y(0)]], th.axis, 1); plot.line(ctx, [[P.X(0), P.y0], [P.X(0), P.y0 + P.h]], th.axis, 1); if (lab) plot.label(ctx, lab, P.x0, P.y0 - 6, { size: 12, weight: 800 }); }
    function gridImage(ctx, P, f, xr, yr, n, clip = true) {
      ctx.save(); if (clip) { ctx.beginPath(); ctx.rect(P.x0, P.y0, P.w, P.h); ctx.clip(); }
      for (let k = 0; k <= n; k++) { const x = xr[0] + (xr[1] - xr[0]) * k / n, y = yr[0] + (yr[1] - yr[0]) * k / n, vx = [], hz = []; for (let q = 0; q <= 80; q++) { const s = q / 80, w1 = f([x, yr[0] + (yr[1] - yr[0]) * s]), w2 = f([xr[0] + (xr[1] - xr[0]) * s, y]); vx.push([P.X(w1[0]), P.Y(w1[1])]); hz.push([P.X(w2[0]), P.Y(w2[1])]); } plot.line(ctx, vx, VCS.rgba(BLUE, 0.75), 1.4); plot.line(ctx, hz, VCS.rgba(RED, 0.75), 1.4); }
      ctx.restore();
    }
    function build() {
      return [
        { s: 0, ph: 'map', f: 'sq', t: 'w = z² bends the grid but keeps right angles', x: 'Vertical lines (blue) and horizontal lines (red) of the z-plane become parabolas in the w-plane. Where they cross they still cross at 90° — analytic maps with f′ ≠ 0 are conformal.' },
        { s: 1, ph: 'limit', t: 'z̄/z near 0: the answer depends on the direction', x: 'Along the ray at angle θ, z̄/z = e^{−2iθ}. The real axis gives 1, the imaginary axis −1, the line y = x gives −i — so the limit does not exist.' },
        { s: 2, ph: 'cr', t: `Cauchy–Riemann at z₀ = ${a} + 0.5i`, x: 'For each function compare uₓ with v_y and u_y with −vₓ. Analytic functions match exactly and their derivative is uₓ + ivₓ; z̄ and |z|² fail.' },
        { s: 3, ph: 'harm', t: 'Harmonic pair: u = x² − y² and v = 2xy', x: 'Both satisfy Laplace’s equation. Their level curves (hyperbolas) cross at right angles: v is the harmonic conjugate of u, and u + iv = z².' },
        { s: 4, ph: 'exp', t: 'eᶻ wraps the plane; Log z needs a branch cut', x: 'eᶻ sends vertical lines to circles and horizontal lines to rays, repeating every 2πi. Going round a circle, Arg z jumps from π to −π at the negative real axis — the principal Log’s branch cut.' },
        { s: 5, ph: 'sin', t: '|sin z| grows off the real axis', x: 'On the real axis sin stays between −1 and 1, but |sin(x + iy)|² = sin²x + sinh²y grows exponentially with |y| — an entire function cannot be bounded unless it is constant.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), z0 = [a, 0.5];
      head.innerHTML = `<span class="ht-pill">z₀ = ${a} + 0.5i</span><span class="ht-pill g">z², eᶻ, 1/z, sin z analytic</span><span class="ht-pill r">z̄, |z|² not</span><span class="ht-pill b">Log(−1) = iπ</span>`;
      if (fr.ph === 'map') { const L = plane(40, 30, 340, 340, 1.6), R = plane(540, 30, 420, 340, 3); axes(ctx, L, 'z-plane'); axes(ctx, R, 'w = z²'); gridImage(ctx, L, z => z, [0.2, 1.4], [-1.2, 1.2], 8); gridImage(ctx, R, F.FUN.sq.f, [0.2, 1.4], [-1.2, 1.2], 8); plot.arrow(ctx, 395, 200, 525, 200, PURPLE, { w: 2.4 }); calc.textContent = 'z = x + iy ↦ (x² − y²) + i(2xy): angles at the origin double, lengths square'; return; }
      if (fr.ph === 'limit') {
        const P = plane(40, 30, 340, 340, 1.2); axes(ctx, P, 'z-plane: rays into 0'); const rays = [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4, Math.PI, -Math.PI / 4], cols = [BLUE, PURPLE, RED, AMBER, GREEN, GREY];
        rays.forEach((th2, k) => { plot.line(ctx, [[P.X(Math.cos(th2)), P.Y(Math.sin(th2))], [P.X(0), P.Y(0)]], cols[k], 2.4); const w = F.barOverZ(th2); plot.label(ctx, `→ ${Cx.str(w, 3)}`, P.X(1.05 * Math.cos(th2)), P.Y(1.05 * Math.sin(th2)), { size: 12, weight: 800, color: cols[k], align: Math.cos(th2) < -0.1 ? 'right' : 'left', bg: th.surface }); });
        const W = plane(560, 30, 340, 340, 1.4); axes(ctx, W, 'values of z̄/z'); plot.circle(ctx, W.X(0), W.Y(0), W.w / 2 / 1.4, GREY, { dash: [4, 4] }); rays.forEach((th2, k) => { const w = F.barOverZ(th2); ctx.save(); ctx.fillStyle = cols[k]; ctx.beginPath(); ctx.arc(W.X(w[0]), W.Y(w[1]), 7, 0, 7); ctx.fill(); ctx.restore(); });
        calc.textContent = 'z̄/z = re^{−iθ}/re^{iθ} = e^{−2iθ}: independent of r, dependent on θ → no limit at 0'; return;
      }
      if (fr.ph === 'cr') {
        const keys = ['sq', 'exp', 'inv', 'sin', 'conj', 'abs2'], rows = [['f(z)', 'uₓ', 'v_y', 'u_y', '−vₓ', 'analytic?', 'f′(z₀)'], ...keys.map(k => { const r = F.cauchyRiemann(F.FUN[k].f, ...z0); return [F.FUN[k].name, f4(r.ux), f4(r.vy), f4(r.uy), f4(-r.vx), r.ok ? 'yes' : 'no', r.ok ? Cx.str(r.deriv, 3) : '—']; })];
        plot.table(ctx, 40, 30, rows, { colW: [90, 110, 110, 110, 110, 110, 170], rowH: 40, head: true, size: 13, fill: (r, c) => (r && c === 5 ? VCS.rgba(rows[r][5] === 'yes' ? GREEN : RED, 0.15) : null) });
        calc.textContent = `checks at z₀ = ${a} + 0.5i · e.g. (z²)′ = 2z₀ = ${Cx.str(Cx.scale(z0, 2))}`; return;
      }
      if (fr.ph === 'harm') {
        const P = plane(40, 30, 340, 340, 2); axes(ctx, P, 'level curves of u (blue) and v (red)');
        ctx.save(); ctx.beginPath(); ctx.rect(P.x0, P.y0, P.w, P.h); ctx.clip();
        [-3, -2, -1, -0.4, 0.4, 1, 2, 3].forEach(c => {
          const r = Math.sqrt(Math.abs(c)), hyp = sg => [...Array(121)].map((_, q) => { const s2 = (q - 60) / 30; return c > 0 ? [P.X(sg * r * Math.cosh(s2)), P.Y(r * Math.sinh(s2))] : [P.X(r * Math.sinh(s2)), P.Y(sg * r * Math.cosh(s2))]; });
          plot.line(ctx, hyp(1), VCS.rgba(BLUE, 0.7), 1.6); plot.line(ctx, hyp(-1), VCS.rgba(BLUE, 0.7), 1.6);
          [1, -1].forEach(sg => plot.line(ctx, [...Array(200)].map((_, q) => { const x = sg * (0.02 + 2 * q / 199); return [P.X(x), P.Y(c / (2 * x))]; }), VCS.rgba(RED, 0.7), 1.6));
        });
        ctx.restore();
        const side = ['u = x² − y²: uₓₓ + u_yy = 2 − 2 = 0', 'v = 2xy: vₓₓ + v_yy = 0 + 0 = 0', 'v_y = 2x = uₓ, vₓ = 2y = −u_y', '→ f = u + iv = z²', '', 'u = eˣ cos y ↔ v = eˣ sin y (f = eᶻ)', `∇²u at (1, 2) = ${f4(F.laplace(F.HARM.u2, 1, 2))}`];
        side.forEach((s, k) => plot.label(ctx, s, 440, 60 + k * 30, { size: 14, mono: true, weight: k === 3 ? 800 : 600, color: k === 3 ? GREEN : th.text }));
        calc.textContent = '∇u · ∇v = uₓvₓ + u_yv_y = uₓvₓ − vₓuₓ = 0: the level curves are orthogonal'; return;
      }
      if (fr.ph === 'exp') {
        const L = plane(40, 30, 300, 340, Math.PI + 0.4), R = plane(380, 30, 300, 340, 3.2); axes(ctx, L, 'z-plane strip'); axes(ctx, R, 'w = eᶻ'); gridImage(ctx, L, z => z, [-1, 1], [-Math.PI, Math.PI], 8); gridImage(ctx, R, Cx.exp, [-1, 1], [-Math.PI, Math.PI], 8);
        const A = { x0: 730, y0: 60, w: 240, h: 260 }, X = s => A.x0 + s / (2 * Math.PI) * A.w, Y = v => A.y0 + A.h / 2 - v / Math.PI * A.h / 2;
        plot.line(ctx, [[A.x0, Y(0)], [A.x0 + A.w, Y(0)]], th.axis, 1); const pts = []; for (let q = 0; q <= 200; q++) { const s = 2 * Math.PI * q / 200, arg = Cx.arg([Math.cos(s), Math.sin(s)]); pts.push([X(s), Y(arg)]); } for (let q = 1; q < pts.length; q++) if (Math.abs(pts[q][1] - pts[q - 1][1]) < 50) plot.line(ctx, [pts[q - 1], pts[q]], PURPLE, 2.4);
        plot.label(ctx, 'Arg z around |z| = 1', A.x0, A.y0 - 8, { size: 12, weight: 800, color: PURPLE }); plot.label(ctx, 'jump at θ = π (cut)', X(Math.PI) + 4, Y(0) - 6, { size: 11, weight: 800, color: RED });
        calc.textContent = `Log(−1) = ${Cx.str(F.Log([-1, 0]))} · Log(1 + i) = ${Cx.str(F.Log([1, 1]))} · iⁱ = ${Cx.str(F.powP([0, 1], [0, 1]))}`; return;
      }
      const x0 = 90, y0 = 30, w = 820, h = 300, X = y => x0 + (y + 3) / 6 * w, Y = v => y0 + h - v / 11 * h; plot.line(ctx, [[x0, y0 + h], [x0 + w, y0 + h]], th.axis, 1); plot.line(ctx, [[X(0), y0], [X(0), y0 + h]], th.axis, 1);
      [-3, -2, -1, 0, 1, 2, 3].forEach(y => plot.label(ctx, String(y), X(y), y0 + h + 15, { size: 10, align: 'center', color: th.muted })); [0, 5, 10].forEach(v => plot.label(ctx, String(v), x0 - 6, Y(v) + 4, { size: 10, align: 'right', color: th.muted }));
      const pts = []; for (let q = 0; q <= 200; q++) { const y = -3 + 6 * q / 200; pts.push([X(y), Y(Cx.abs(Cx.sin([a, y])))]); } plot.line(ctx, pts, PURPLE, 2.6); plot.line(ctx, [[x0, Y(1)], [x0 + w, Y(1)]], GREY, 1, [5, 4]);
      plot.label(ctx, `|sin(${a} + iy)|`, X(1.6), Y(Cx.abs(Cx.sin([a, 1.6]))) - 10, { size: 13, weight: 800, color: PURPLE });
      const s = Cx.sin([1, 2]); calc.textContent = `sin(1 + 2i) = ${Cx.str(s, 4)}, |sin|² = ${f4(s[0] ** 2 + s[1] ** 2)} = sin²1 + sinh²2 = ${f4(Math.sin(1) ** 2 + Math.sinh(2) ** 2)}`;
    }
    function render(i, fr) { draw(i, fr, 1); }
    kit.slider(ctrl, 'x-coordinate a of z₀ = a + 0.5i', -2, 2, 0.25, a, v => { a = v; kit.setFrames(build(), true); }, v => v.toFixed(2));
    return { frames: build(), render };
  });
})();
