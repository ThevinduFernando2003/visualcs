/* VisualCS simulation — line integrals: arrow plots of a swirling and a gradient field, work accumulating along a path, three routes compared, a potential function’s level curves, Green’s theorem around a circle with the curl shaded, and area from a boundary walk (all computed by VCS.lineint) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('line-integrals', function (kit) {
    const L = VCS.lineint, K = VCS.calc, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Vector fields, work along paths and Green’s theorem');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let k = 2; const f4 = v => (+v.toFixed(4)).toString(), Fr = L.FIELDS.rot.F, Fg = L.FIELDS.grad.F;
    const box = (x0, y0, w, h, xl, xh, yl, yh) => ({ X: x => x0 + (x - xl) / (xh - xl) * w, Y: y => y0 + h - (y - yl) / (yh - yl) * h, x0, y0, w, h, xl, xh, yl, yh });
    function quiver(ctx, b, F, col, step, sc) { for (let x = b.xl + step / 2; x < b.xh; x += step) for (let y = b.yl + step / 2; y < b.yh; y += step) { const [u, v] = F(x, y), m = Math.hypot(u, v) || 1, len = Math.min(1, m) * sc; plot.arrow(ctx, b.X(x), b.Y(y), b.X(x) + u / m * len, b.Y(y) - v / m * len, VCS.rgba(col, 0.55), { w: 1.2 }); } }
    function frameBox(ctx, b, label) { const th = plot.theme(); ctx.save(); ctx.strokeStyle = th.grid; ctx.strokeRect(b.x0, b.y0, b.w, b.h); ctx.restore(); plot.label(ctx, label, b.x0, b.y0 - 6, { size: 12, weight: 800 }); }
    const pathPts = (b, path, n = 120) => [...Array(n + 1)].map((_, q) => { const p = path.r(path.t1 * q / n); return [b.X(p[0]), b.Y(p[1])]; });
    const side = (ctx, lines, col, x = 600) => lines.forEach((s, q) => plot.label(ctx, s, x, 50 + q * 27, { size: 13.5, weight: q ? 600 : 800, mono: q > 0, color: q ? plot.theme().text : col }));
    function build() {
      return [
        { s: 0, ph: 'fields', t: 'Two vector fields', x: 'Left: F = (−y, x) swirls anticlockwise around the origin. Right: F = (2xy, x²) is the gradient of φ = x²y — its arrows point straight uphill on φ.' },
        { s: 1, ph: 'work', t: `Work of (−y, x) along y = x^${k}`, x: 'At each point the work rate is F·r′ — the part of the field along the direction of motion. Its running total (right) is the line integral.' },
        { s: 2, ph: 'paths', t: 'Same endpoints, three routes', x: 'For the swirling field the answer depends on the route: 0, 1/3, 1. For the gradient field every route gives 1 = φ(1, 1) − φ(0, 0).' },
        { s: 3, ph: 'pot', t: 'Conservative field: level curves of φ = x²y', x: 'Gradient arrows cross the level curves of φ at right angles. Work only depends on which level curves the path starts and ends on.' },
        { s: 4, ph: 'green', t: 'Green’s theorem around the unit circle', x: 'Circulation ∮F·dr around the circle equals the total curl inside: ∂Q/∂x − ∂P/∂y = 2 everywhere, times area π, gives 2π.' },
        { s: 5, ph: 'area', t: 'Area of an ellipse from its boundary', x: 'Walking around the boundary and accumulating ½(x dy − y dx) sweeps out the area: each step adds the area of a thin triangle from the origin. Total 6π.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), pk = L.PATHS.power(k);
      head.innerHTML = `<span class="ht-pill">(−y, x): path-dependent</span><span class="ht-pill g">(2xy, x²) = ∇(x²y)</span><span class="ht-pill b">y = x^${k}: work ${f4(L.rotPower(k))}</span><span class="ht-pill">∮ = 2π</span>`;
      if (fr.ph === 'fields') { const a = box(40, 30, 420, 340, -2, 2, -1.6, 1.6), b = box(540, 30, 420, 340, -2, 2, -1.6, 1.6); frameBox(ctx, a, 'F = (−y, x)'); frameBox(ctx, b, 'F = (2xy, x²) = ∇(x²y)'); quiver(ctx, a, Fr, BLUE, 0.4, 16); quiver(ctx, b, Fg, GREEN, 0.4, 16); calc.textContent = 'scalar curl ∂Q/∂x − ∂P/∂y: (−y, x) → 1 − (−1) = 2 · (2xy, x²) → 2x − 2x = 0'; return; }
      if (fr.ph === 'work') {
        const b = box(40, 30, 380, 340, -0.2, 1.3, -0.2, 1.3); frameBox(ctx, b, `path y = x^${k}`); quiver(ctx, b, Fr, BLUE, 0.15, 12); plot.line(ctx, pathPts(b, pk), AMBER, 3);
        const tt = Math.max(0.02, t), p = pk.r(tt), h = 1e-4, d = pk.r(tt + h).map((v, q) => (v - pk.r(tt - h)[q]) / (2 * h)), F = Fr(...p); ctx.save(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(b.X(p[0]), b.Y(p[1]), 6, 0, 7); ctx.fill(); ctx.restore();
        plot.arrow(ctx, b.X(p[0]), b.Y(p[1]), b.X(p[0] + F[0] * 0.25), b.Y(p[1] + F[1] * 0.25), BLUE, { w: 2.6 }); plot.arrow(ctx, b.X(p[0]), b.Y(p[1]), b.X(p[0] + d[0] * 0.15), b.Y(p[1] + d[1] * 0.15), AMBER, { w: 2.6 });
        const g = box(520, 40, 430, 300, 0, 1, Math.min(0, L.rotPower(k)) - 0.1, Math.max(0.4, L.rotPower(k) + 0.1)), pts = []; let acc = 0, prev = 0; for (let q = 0; q <= 100; q++) { const s = q / 100; if (s > tt) break; const w = K.lineIntegral(Fr, pk.r, 0, s, 60); pts.push([g.X(s), g.Y(w)]); acc = w; prev = s; }
        plot.line(ctx, [[g.x0, g.Y(0)], [g.x0 + g.w, g.Y(0)]], th.axis, 1); plot.line(ctx, pts, PURPLE, 2.6); plot.label(ctx, 'accumulated work', g.x0, g.y0 - 6, { size: 12, weight: 800, color: PURPLE });
        calc.textContent = `t = ${tt.toFixed(2)}: F·r′ = ${f4(F[0] * d[0] + F[1] * d[1])} · work so far ${f4(acc)} · total (k − 1)/(k + 1) = ${f4(L.rotPower(k))}`; void prev; return;
      }
      if (fr.ph === 'paths') {
        const a = box(40, 30, 300, 300, -0.1, 1.15, -0.1, 1.15), cols = [BLUE, AMBER, RED], ps = [L.PATHS.line, L.PATHS.parab, L.PATHS.axes]; frameBox(ctx, a, 'paths (0, 0) → (1, 1)'); quiver(ctx, a, Fr, GREY, 0.18, 10);
        ps.forEach((p, q) => plot.line(ctx, pathPts(a, p, 200), cols[q], 3));
        const rows = [['path', '(−y, x)', '(2xy, x²)'], ...ps.map(p => [p.name, f4(L.work(Fr, p)), f4(L.work(Fg, p))])];
        plot.table(ctx, 400, 40, rows, { colW: [240, 120, 120], rowH: 36, head: true, size: 13, color: (r, c) => (r && c === 0 ? cols[r - 1] : null) });
        calc.textContent = 'swirling field: route matters · gradient field: φ(1, 1) − φ(0, 0) = 1 every time'; return;
      }
      if (fr.ph === 'pot') {
        const b = box(40, 30, 420, 340, -2, 2, -1.6, 1.6); frameBox(ctx, b, 'level curves of φ = x²y with ∇φ');
        [-2, -1, -0.5, -0.2, 0.2, 0.5, 1, 2].forEach(c => { [-1, 1].forEach(sg => { const pts = []; for (let q = 1; q <= 200; q++) { const x = sg * (0.05 + 1.95 * q / 200), y = c / (x * x); if (Math.abs(y) <= 1.6) pts.push([b.X(x), b.Y(y)]); } plot.line(ctx, pts, VCS.rgba(c > 0 ? GREEN : RED, 0.6), 1.4); }); });
        quiver(ctx, b, Fg, PURPLE, 0.4, 14);
        side(ctx, ['Finding φ', 'Py = 2x = Qx ✓', 'φ = ∫ 2xy dx = x²y + g(y)', 'φy = x² + g′(y) = x² → g = c', '', '3-D (mid-paper):', 'F = (2xy + z³, x², 3xz²)', 'φ = x²y + xz³ + c'], GREEN, 520);
        calc.textContent = 'work along any path = φ(end) − φ(start); around any loop = 0'; return;
      }
      if (fr.ph === 'green') {
        const b = box(60, 30, 340, 340, -1.5, 1.5, -1.5, 1.5); ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.18); ctx.beginPath(); ctx.arc(b.X(0), b.Y(0), b.w / 3, 0, 7); ctx.fill(); ctx.restore(); quiver(ctx, b, Fr, BLUE, 0.3, 12);
        const n = Math.max(2, Math.ceil(t * 60)), pts = [...Array(n + 1)].map((_, q) => { const a = 2 * Math.PI * q / 60; return [b.X(Math.cos(a)), b.Y(Math.sin(a))]; }); plot.line(ctx, pts, AMBER, 3.2);
        const circ = K.lineIntegral(Fr, s => [Math.cos(s), Math.sin(s)], 0, 2 * Math.PI * n / 60, 200);
        side(ctx, ['Green’s theorem', `∮ F·dr so far = ${f4(circ)}`, '∬ (Qx − Py) dA = ∬ 2 dA', '= 2 × π = 6.2832', '', 'square, F = (xy, x²):', `∮ = ${f4(L.green().sq)} = ∬ x dA`], PURPLE, 480);
        calc.textContent = 'positive orientation: counter-clockwise, region on the left'; return;
      }
      const b = box(60, 40, 440, 300, -3.6, 3.6, -2.4, 2.4), n = Math.max(2, Math.ceil(t * 48)); ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.25); ctx.beginPath(); ctx.moveTo(b.X(0), b.Y(0)); for (let q = 0; q <= n; q++) { const a = 2 * Math.PI * q / 48; ctx.lineTo(b.X(3 * Math.cos(a)), b.Y(2 * Math.sin(a))); } ctx.closePath(); ctx.fill(); ctx.restore();
      const ell = []; for (let q = 0; q <= 120; q++) { const a = 2 * Math.PI * q / 120; ell.push([b.X(3 * Math.cos(a)), b.Y(2 * Math.sin(a))]); } plot.line(ctx, ell, BLUE, 2.4);
      const A = 0.5 * K.lineIntegral((x, y) => [-y, x], s => [3 * Math.cos(s), 2 * Math.sin(s)], 0, 2 * Math.PI * n / 48, 200);
      side(ctx, ['Area by Green', '½∮(x dy − y dx)', 'x = 3 cos t, y = 2 sin t', 'x dy − y dx = 6 dt', `swept so far ${f4(A)}`, `total 6π = ${f4(6 * Math.PI)}`], GREEN, 560);
      calc.textContent = 'each small step adds the triangle (origin, point, next point) — the shoelace formula in the limit';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate && ['work', 'green', 'area'].includes(fr.ph), 3000, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'path exponent k in y = xᵏ', 0.25, 5, 0.25, k, v => { k = v; kit.setFrames(build(), true); }, v => v.toFixed(2));
    return { frames: build(), render };
  });
})();
