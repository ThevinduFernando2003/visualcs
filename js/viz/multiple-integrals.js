/* VisualCS simulation — multiple integrals: midpoint Riemann sums converging, vertical vs horizontal strips over a curved region, polar cells tiling a disk, a dome/ball/cone in cylindrical and spherical coordinates, a uv-grid mapped by a Jacobian, and a centroid (all computed by VCS.mint) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('multiple-integrals', function (kit) {
    const M = VCS.mint, K = VCS.calc, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Riemann sums, regions, polar cells and Jacobians');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let n = 6; const f4 = v => v.toFixed(4), E = M.EX;
    const heat = v => `hsla(${220 - 200 * Math.max(0, Math.min(1, v))}, 80%, 55%, 0.75)`;
    const box = (x0, y0, w, h, xl, xh, yl, yh) => ({ X: x => x0 + (x - xl) / (xh - xl) * w, Y: y => y0 + h - (y - yl) / (yh - yl) * h, x0, y0, w, h, xl, xh, yl, yh });
    function axes(ctx, b, xt, yt) { const th = plot.theme(); plot.line(ctx, [[b.X(b.xl), b.Y(b.yl)], [b.X(b.xh), b.Y(b.yl)]], th.axis, 1); plot.line(ctx, [[b.X(b.xl), b.Y(b.yl)], [b.X(b.xl), b.Y(b.yh)]], th.axis, 1); xt.forEach(x => plot.label(ctx, String(x), b.X(x), b.Y(b.yl) + 15, { size: 10, align: 'center', color: th.muted })); yt.forEach(y => plot.label(ctx, String(y), b.X(b.xl) - 6, b.Y(y) + 4, { size: 10, align: 'right', color: th.muted })); }
    const side = (ctx, lines, col) => lines.forEach((s, k) => plot.label(ctx, s, 600, 50 + k * 27, { size: 13.5, weight: k ? 600 : 800, mono: k > 0, color: k ? plot.theme().text : col }));
    function build() {
      return [
        { s: 0, ph: 'riem', t: 'Midpoint Riemann sums of xy² over [0, 2] × [0, 3]', x: 'Each cell contributes f(midpoint) × area. Colour shows f. As the grid refines, the sum approaches the exact double integral 18 — the volume under z = xy².' },
        { s: 1, ph: 'order', ord: 1, t: 'Type I: vertical strips, y from x² to √x', x: 'For each x in [0, 1], y runs from the lower curve to the upper curve. Integrate in y first, then x.' },
        { s: 1, ph: 'order', ord: 2, t: 'Type II: horizontal strips, x from y² to √y', x: 'Reversing the order means reading the same region sideways: for each y, x runs from y² to √y. Both give ∬ xy dA = 1/12.' },
        { s: 2, ph: 'polar', t: 'Polar cells tile a disk', x: 'Cells between radii r and r + Δr and angles θ and θ + Δθ have area ≈ r Δr Δθ — outer cells are bigger. Summing e^{−r²} × cell area converges to π(1 − e^{−4}).' },
        { s: 3, ph: 'solid', t: 'Solids in cylindrical and spherical coordinates', x: 'A dome under z = 4 − r² (cylindrical), a ball with density ρ² and a 45° cone (spherical). Their limits are constants, so each triple integral splits into simple factors.' },
        { s: 4, ph: 'jac', t: 'Change of variables: u = x + y, v = x − y', x: 'A square grid in the uv-plane (left) maps onto a tilted square in the xy-plane (right). Each cell shrinks to half its area, so dA = ½ du dv.' },
        { s: 5, ph: 'cent', t: 'Area and centroid of a region', x: 'The centroid is the balance point: moments ∬ x dA and ∬ y dA divided by the area. By symmetry about y = x it lies on that line, at (9/20, 9/20).', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">grid n = ${n}</span><span class="ht-pill b">∬ xy² = 18</span><span class="ht-pill g">polar: π(1 − e⁻⁴) ≈ 3.084</span><span class="ht-pill">|J| = ½</span>`;
      if (fr.ph === 'riem') {
        const b = box(60, 20, 340, 340, 0, 2, 0, 3), hx = 2 / n, hy = 3 / n; for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) { const x = (a + 0.5) * hx, y = (c + 0.5) * hy; ctx.save(); ctx.fillStyle = heat(E.rect.f(x, y) / 18); ctx.fillRect(b.X(a * hx), b.Y((c + 1) * hy), hx / 2 * 340, hy / 3 * 340); ctx.strokeStyle = th.surface; ctx.strokeRect(b.X(a * hx), b.Y((c + 1) * hy), hx / 2 * 340, hy / 3 * 340); ctx.restore(); }
        axes(ctx, b, [0, 1, 2], [0, 1, 2, 3]);
        side(ctx, ['Midpoint sums', ...[2, 4, 8, 16, 32].map(m => `n = ${String(m).padStart(2)}: ${f4(M.riemann(E.rect.f, 0, 2, 0, 3, m))}`), 'exact: 18'], BLUE);
        calc.textContent = `n = ${n}: sum ${f4(M.riemann(E.rect.f, 0, 2, 0, 3, n))}, error ${(18 - M.riemann(E.rect.f, 0, 2, 0, 3, n)).toFixed(4)}`; return;
      }
      if (fr.ph === 'order') {
        const b = box(80, 20, 340, 340, 0, 1, 0, 1), up = [], lo = []; for (let k = 0; k <= 100; k++) { const x = k / 100; up.push([b.X(x), b.Y(Math.sqrt(x))]); lo.push([b.X(x), b.Y(x * x)]); }
        ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.15); ctx.beginPath(); up.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); lo.slice().reverse().forEach(p => ctx.lineTo(p[0], p[1])); ctx.fill(); ctx.restore();
        const m = Math.max(3, n); for (let k = 0; k < m; k++) { const s = (k + 0.5) / m; if (fr.ord === 1) plot.line(ctx, [[b.X(s), b.Y(s * s)], [b.X(s), b.Y(Math.sqrt(s))]], AMBER, 3); else plot.line(ctx, [[b.X(s * s), b.Y(s)], [b.X(Math.sqrt(s)), b.Y(s)]], PURPLE, 3); }
        plot.line(ctx, up, BLUE, 2.4); plot.line(ctx, lo, RED, 2.4); axes(ctx, b, [0, 0.5, 1], [0, 0.5, 1]);
        plot.label(ctx, 'y = √x', b.X(0.25), b.Y(0.55), { size: 12, weight: 800, color: BLUE }); plot.label(ctx, 'y = x²', b.X(0.62), b.Y(0.3), { size: 12, weight: 800, color: RED });
        side(ctx, fr.ord === 1 ? ['Type I', '∫₀¹ ∫_{x²}^{√x} xy dy dx', '= ∫₀¹ x(x − x⁴)/2 dx', '= ½(1/3 − 1/6) = 1/12', `numeric ${f4(M.typeI())}`] : ['Type II', '∫₀¹ ∫_{y²}^{√y} xy dx dy', '= ∫₀¹ y(y − y⁴)/2 dy', '= 1/12', `numeric ${f4(M.typeII())}`], fr.ord === 1 ? AMBER : PURPLE);
        calc.textContent = 'same region, same integrand, different order of integration → same value'; return;
      }
      if (fr.ph === 'polar') {
        const cx = 230, cy = 200, S = 85, nr = Math.max(2, n), nt = 4 * nr; for (let a = 0; a < nr; a++) for (let c = 0; c < nt; c++) { const r0 = 2 * a / nr, r1 = 2 * (a + 1) / nr, t0 = 2 * Math.PI * c / nt, t1 = 2 * Math.PI * (c + 1) / nt; ctx.save(); ctx.fillStyle = heat(Math.exp(-(((r0 + r1) / 2) ** 2))); ctx.beginPath(); ctx.arc(cx, cy, r1 * S, -t1, -t0); ctx.arc(cx, cy, r0 * S, -t0, -t1, true); ctx.closePath(); ctx.fill(); ctx.strokeStyle = th.surface; ctx.stroke(); ctx.restore(); }
        side(ctx, ['Polar sums of e^{−r²}', ...[2, 4, 8, 32].map(m => `${String(m).padStart(2)} rings: ${f4(M.polarSum(E.polar.f, 2, m, 4 * m))}`), `exact ${f4(E.polar.exact)}`, '', 'cell area ≈ r Δr Δθ'], BLUE);
        calc.textContent = `${nr} rings × ${nt} sectors: ${f4(M.polarSum(E.polar.f, 2, nr, nt))}`; return;
      }
      if (fr.ph === 'solid') {
        const P = K.proj(0.6, 0.4, 44, 0, 0), sh = (dx, dy) => p => { const q = P(p); return [q[0] + dx, q[1] + dy]; };
        const dome = sh(150, 300); for (let k = 0; k <= 8; k++) { const z = 4 * k / 8, r = Math.sqrt(4 - z), pts = []; for (let a = 0; a <= 60; a++) { const th2 = 2 * Math.PI * a / 60; pts.push(dome([r * Math.cos(th2), r * Math.sin(th2), z * 0.6])); } plot.line(ctx, pts, VCS.rgba(BLUE, 0.6), 1.4); }
        const ball = sh(430, 210); for (let k = 1; k < 8; k++) { const ph = Math.PI * k / 8, pts = []; for (let a = 0; a <= 60; a++) { const th2 = 2 * Math.PI * a / 60; pts.push(ball([2 * Math.sin(ph) * Math.cos(th2), 2 * Math.sin(ph) * Math.sin(th2), 2 * Math.cos(ph)])); } plot.line(ctx, pts, VCS.rgba(PURPLE, 0.5), 1.2); }
        const cone = sh(720, 300); for (let k = 1; k <= 6; k++) { const rr = 2 * k / 6, pts = []; for (let a = 0; a <= 60; a++) { const th2 = 2 * Math.PI * a / 60, z = rr / Math.SQRT2 * (k === 6 ? 1 : 1); pts.push(cone([rr * Math.sin(Math.PI / 4) * Math.cos(th2), rr * Math.sin(Math.PI / 4) * Math.sin(th2), rr * Math.cos(Math.PI / 4)])); } plot.line(ctx, pts, VCS.rgba(AMBER, 0.7), 1.3); }
        [['dome under z = 4 − r²', `8π = ${f4(E.paraboloid.exact)}`, 150, BLUE], ['ball ρ ≤ 2, density ρ²', `128π/5 = ${f4(E.ballMass.exact)}`, 430, PURPLE], ['cone φ ≤ 45°, ρ ≤ 2', `${f4(E.cone.exact)}`, 720, AMBER]].forEach(([a, b2, x, col]) => { plot.label(ctx, a, x, 360, { size: 13, weight: 800, align: 'center', color: col }); plot.label(ctx, b2, x, 382, { size: 13, align: 'center', mono: true }); });
        calc.textContent = 'dome ∫₀^{2π}∫₀²(4 − r²) r dr dθ · ball ∫∫∫ ρ⁴ sin φ dρ dφ dθ · cone ∫₀^{2π}∫₀^{π/4}∫₀² ρ² sin φ dρ dφ dθ'; return;
      }
      if (fr.ph === 'jac') {
        const U = box(40, 40, 300, 300, 0.5, 3.5, -0.5, 2.5), Xb = box(560, 40, 380, 300, 0, 3.2, -1.6, 1.6), m = Math.max(2, n);
        for (let a = 0; a <= m; a++) { const u = 1 + 2 * a / m, v = 2 * a / m; plot.line(ctx, [[U.X(u), U.Y(0)], [U.X(u), U.Y(2)]], BLUE, 1.4); plot.line(ctx, [[U.X(1), U.Y(v)], [U.X(3), U.Y(v)]], RED, 1.4); plot.line(ctx, [[Xb.X((u + 0) / 2), Xb.Y(u / 2)], [Xb.X((u + 2) / 2), Xb.Y((u - 2) / 2)]], BLUE, 1.4); plot.line(ctx, [[Xb.X((1 + v) / 2), Xb.Y((1 - v) / 2)], [Xb.X((3 + v) / 2), Xb.Y((3 - v) / 2)]], RED, 1.4); }
        axes(ctx, U, [1, 2, 3], [0, 1, 2]); axes(ctx, Xb, [0, 1, 2, 3], [-1, 0, 1]);
        plot.label(ctx, 'uv-plane: square [1, 3] × [0, 2]', U.x0, 30, { size: 12, weight: 800 }); plot.label(ctx, 'xy-plane: x = (u + v)/2, y = (u − v)/2', Xb.x0, 30, { size: 12, weight: 800 });
        plot.arrow(ctx, 360, 200, 540, 200, PURPLE, { w: 2.6 }); plot.label(ctx, '|J| = ½', 450, 190, { size: 14, weight: 800, align: 'center', color: PURPLE });
        calc.textContent = `∂(x, y)/∂(u, v) = (½)(−½) − (½)(½) = −½ · ∬(x² − y²) dA = ∫₁³∫₀² uv·½ dv du = ${f4(M.jacobian())} · uv-area 4 → xy-area 2`; return;
      }
      const ce = M.centroid(), b = box(80, 20, 340, 340, 0, 1, 0, 1), up = [], lo = []; for (let k = 0; k <= 100; k++) { const x = k / 100; up.push([b.X(x), b.Y(Math.sqrt(x))]); lo.push([b.X(x), b.Y(x * x)]); }
      ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.2); ctx.beginPath(); up.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); lo.slice().reverse().forEach(p => ctx.lineTo(p[0], p[1])); ctx.fill(); ctx.restore(); plot.line(ctx, up, BLUE, 2.2); plot.line(ctx, lo, RED, 2.2); plot.line(ctx, [[b.X(0), b.Y(0)], [b.X(1), b.Y(1)]], GREY, 1, [4, 4]); axes(ctx, b, [0, 0.5, 1], [0, 0.5, 1]);
      ctx.save(); ctx.fillStyle = PURPLE; ctx.beginPath(); ctx.arc(b.X(ce.xbar), b.Y(ce.ybar), 8, 0, 7); ctx.fill(); ctx.restore(); plot.label(ctx, '⚖ centroid', b.X(ce.xbar) + 12, b.Y(ce.ybar) + 5, { size: 13, weight: 800, color: PURPLE, bg: th.surface });
      side(ctx, ['Area and moments', `A = ∫₀¹(√x − x²) dx = 1/3`, `Mᵧ = ∬ x dA = 2/5 − 1/4 = 3/20`, `x̄ = (3/20)/(1/3) = 9/20`, `ȳ = 9/20 (symmetry)`, `numeric (${f4(ce.xbar)}, ${f4(ce.ybar)})`], PURPLE);
      calc.textContent = 'centroid = (∬ x dA, ∬ y dA) / area';
    }
    function render(i, fr) { draw(i, fr, 1); }
    kit.slider(ctrl, 'grid resolution n', 2, 32, 1, n, v => { n = v; kit.rerender(); }, v => String(v));
    return { frames: build(), render };
  });
})();
