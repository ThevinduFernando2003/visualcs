/* VisualCS simulation — space curves: a helix traced in 3-D, velocity and acceleration vectors, inscribed polygons converging to arc length, the moving TNB frame, the osculating circle on a parabola, and curvature/torsion profiles (all computed by VCS.curves) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('space-curves', function (kit) {
    const V = VCS.curves, K = VCS.calc, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Helix, Frenet frame, arc length and curvature');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let u = 0.15; const H = V.CURVES.helix.r, f3 = v => (+v.toFixed(3)).toString(), vec = a => `(${a.map(f3).join(', ')})`;
    const P0 = K.proj(0.6, 0.45, 26, 270, 378), P = q => P0([q[0], q[1], q[2] * 0.45]);
    function axes3(ctx) { const th = plot.theme(); plot.label(ctx, 'vertical scale × 0.45', 20, 392, { size: 11, color: th.muted }); [[[0, 0, 0], [5, 0, 0], 'x'], [[0, 0, 0], [0, 5, 0], 'y'], [[0, 0, 0], [0, 0, 28], 'z']].forEach(([a, b, l]) => { const p = P(a), q = P(b); plot.line(ctx, [p, q], th.axis, 1, [3, 3]); plot.label(ctx, l, q[0] + 4, q[1], { size: 11, color: th.muted }); }); }
    function helix(ctx, t1 = 2 * Math.PI, col = BLUE) { const pts = []; for (let k = 0; k <= 300; k++) pts.push(P(H(t1 * k / 300))); plot.line(ctx, pts, col, 2.4); }
    const arrow3 = (ctx, p, v, col, k = 1, lab) => { const a = P(p), b = P(p.map((x, j) => x + k * v[j])); plot.arrow(ctx, a[0], a[1], b[0], b[1], col, { w: 2.6 }); if (lab) plot.label(ctx, lab, b[0] + 5, b[1] - 4, { size: 13, weight: 800, color: col, bg: plot.theme().surface }); };
    function build() {
      return [
        { s: 0, ph: 'trace', t: 'A helix traced by r(t) = (3 cos t, 3 sin t, 4t)', x: 'As t increases the point circles the z-axis while rising steadily: one turn per 2π, climbing 8π ≈ 25 units.' },
        { s: 1, ph: 'vel', t: 'Velocity and acceleration', x: 'r′(t) is tangent to the curve with constant length 5; r″(t) points horizontally at the axis — it only turns the motion, it does not speed it up.' },
        { s: 2, ph: 'arc', t: 'Arc length as the limit of polygons', x: 'Straight chords between points on the curve under-estimate its length; with more chords they approach L = ∫|r′| dt = 10π ≈ 31.416.' },
        { s: 3, ph: 'tnb', t: 'The TNB frame rides along the curve', x: 'T (blue) along the motion, N (red) towards the axis, B = T × N (green). Move t: the frame turns with the curve but keeps the same angles to it.' },
        { s: 4, ph: 'curv', t: 'Curvature and the osculating circle of y = x²', x: 'The osculating circle matches the curve’s position, direction and bending. At the vertex κ = 2 (radius 0.5); further out the curve straightens and the circle grows.' },
        { s: 5, ph: 'tors', t: 'Curvature and torsion profiles', x: 'The helix has constant κ = 0.12 and τ = 0.16. The twisted cubic (t, t², t³) bends and twists most at t = 0 (κ = 2, τ = 3) and less and less as |t| grows.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), tt = u * 2 * Math.PI, F = V.frame(H, tt);
      head.innerHTML = `<span class="ht-pill">speed 5</span><span class="ht-pill b">L(one turn) = 10π</span><span class="ht-pill g">κ = 3/25, τ = 4/25</span><span class="ht-pill">t = ${tt.toFixed(2)}</span>`;
      const side = (lines, col) => lines.forEach((s, k) => plot.label(ctx, s, 560, 50 + k * 28, { size: 13.5, weight: k ? 600 : 800, mono: k > 0, color: k ? th.text : col }));
      if (fr.ph === 'trace') { axes3(ctx); const t1 = Math.max(0.02, t) * 2 * Math.PI; helix(ctx, t1); const p = H(t1), a = P([0, 0, 0]), b = P(p); plot.arrow(ctx, a[0], a[1], b[0], b[1], AMBER, { w: 2 }); ctx.save(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(b[0], b[1], 6, 0, 7); ctx.fill(); ctx.restore(); side(['Position', `t = ${t1.toFixed(2)}`, `r(t) = ${vec(p)}`, '', 'x² + y² = 9 always', 'z grows by 4 per radian'], BLUE); calc.textContent = `r(${t1.toFixed(2)}) = ${vec(p)}`; return; }
      if (fr.ph === 'vel') { axes3(ctx); helix(ctx); arrow3(ctx, F.p, F.v, BLUE, 1, 'r′'); arrow3(ctx, F.p, F.a, RED, 1, 'r″'); side(['Velocity / acceleration', `r′ = ${vec(F.v)}`, `|r′| = ${f3(F.speed)}`, `r″ = ${vec(F.a)}`, `r′·r″ = ${f3(K.dot(F.v, F.a))}`, '(perpendicular: speed constant)'], BLUE); calc.textContent = `r′(t) = (−3 sin t, 3 cos t, 4), r″(t) = (−3 cos t, −3 sin t, 0)`; return; }
      if (fr.ph === 'arc') {
        axes3(ctx); helix(ctx, 2 * Math.PI, VCS.rgba(BLUE, 0.35)); const n = [2, 4, 8, 16, 64][Math.min(4, Math.floor(t * 5))], pts = [...Array(n + 1)].map((_, k) => P(H(2 * Math.PI * k / n)));
        plot.line(ctx, pts, AMBER, 2.4); pts.forEach(p => { ctx.save(); ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(p[0], p[1], 3.5, 0, 7); ctx.fill(); ctx.restore(); });
        side(['Polygon length', ...[2, 4, 8, 16, 64].map(m => `${String(m).padStart(2)} chords: ${V.polygon(H, 0, 2 * Math.PI, m).toFixed(4)}`), `exact 10π = ${(10 * Math.PI).toFixed(4)}`], AMBER);
        calc.textContent = `${n} chords: ${V.polygon(H, 0, 2 * Math.PI, n).toFixed(4)} · error ${(10 * Math.PI - V.polygon(H, 0, 2 * Math.PI, n)).toFixed(4)}`; return;
      }
      if (fr.ph === 'tnb') { axes3(ctx); helix(ctx, 2 * Math.PI, VCS.rgba(BLUE, 0.5)); arrow3(ctx, F.p, F.T, BLUE, 3.5, 'T'); arrow3(ctx, F.p, F.N, RED, 3.5, 'N'); arrow3(ctx, F.p, F.B, GREEN, 3.5, 'B'); side(['Frenet frame', `T = ${vec(F.T)}`, `N = ${vec(F.N)}`, `B = ${vec(F.B)}`, `T·N = ${f3(K.dot(F.T, F.N))}, |B| = ${f3(K.norm(F.B))}`], PURPLE); calc.textContent = 'T = (−3 sin t, 3 cos t, 4)/5 · N = (−cos t, −sin t, 0) · B = (4 sin t, −4 cos t, 3)/5'; return; }
      if (fr.ph === 'curv') {
        const x = -2 + 4 * u, X = v => 260 + v * 80, Y = v => 370 - v * 80; plot.line(ctx, [[X(-3), Y(0)], [X(3), Y(0)]], th.axis, 1); plot.line(ctx, [[X(0), Y(-0.5)], [X(0), Y(4.4)]], th.axis, 1);
        const pts = []; for (let k = 0; k <= 200; k++) { const xx = -2.1 + 4.2 * k / 200; pts.push([X(xx), Y(xx * xx)]); } plot.line(ctx, pts, BLUE, 2.6);
        const k = V.parab.kappa(x), c = V.parab.centre(x); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 540, 400); ctx.clip(); plot.circle(ctx, X(c[0]), Y(c[1]), 80 / k, PURPLE, { lw: 2 }); ctx.restore();
        ctx.save(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(X(x), Y(x * x), 6, 0, 7); ctx.fill(); ctx.fillStyle = PURPLE; ctx.beginPath(); ctx.arc(X(c[0]), Y(c[1]), 4, 0, 7); ctx.fill(); ctx.restore();
        const b = { x0: 600, y0: 200, w: 360, h: 150 }, BX = v => b.x0 + (v + 2) / 4 * b.w, BY = v => b.y0 + b.h - v / 2 * b.h; plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1); const kp = []; for (let q = 0; q <= 100; q++) { const xx = -2 + 4 * q / 100; kp.push([BX(xx), BY(V.parab.kappa(xx))]); } plot.line(ctx, kp, AMBER, 2.4); ctx.save(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(BX(x), BY(k), 5, 0, 7); ctx.fill(); ctx.restore(); plot.label(ctx, 'κ(x) = 2/(1 + 4x²)^{3/2}', b.x0, b.y0 - 8, { size: 12, weight: 800, color: AMBER });
        side(['Osculating circle', `x = ${x.toFixed(2)}, κ = ${k.toFixed(4)}`, `radius ρ = ${(1 / k).toFixed(3)}`, `centre (${c.map(v => v.toFixed(2)).join(', ')})`], PURPLE);
        calc.textContent = `y′ = ${(2 * x).toFixed(2)}, y″ = 2 → κ = 2/(1 + ${(4 * x * x).toFixed(2)})^{3/2} = ${k.toFixed(4)}`; return;
      }
      const b = { x0: 80, y0: 30, w: 820, h: 300 }, X = v => b.x0 + (v + 2) / 4 * b.w, Y = v => b.y0 + b.h - v / 3.2 * b.h; plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1); plot.line(ctx, [[b.x0, b.y0], [b.x0, b.y0 + b.h]], th.axis, 1);
      [-2, -1, 0, 1, 2].forEach(v => plot.label(ctx, String(v), X(v), b.y0 + b.h + 15, { size: 10, align: 'center', color: th.muted })); [0, 1, 2, 3].forEach(v => plot.label(ctx, String(v), b.x0 - 6, Y(v) + 4, { size: 10, align: 'right', color: th.muted }));
      const cube = V.CURVES.cubic.r, kk = [], tq = []; for (let q = 0; q <= 120; q++) { const s = -2 + 4 * q / 120, fr2 = V.frame(cube, s); kk.push([X(s), Y(fr2.kappa)]); tq.push([X(s), Y(fr2.tau)]); }
      plot.line(ctx, kk, AMBER, 2.6); plot.line(ctx, tq, RED, 2.6); plot.line(ctx, [[X(-2), Y(0.12)], [X(2), Y(0.12)]], BLUE, 2, [6, 4]); plot.line(ctx, [[X(-2), Y(0.16)], [X(2), Y(0.16)]], GREEN, 2, [6, 4]);
      [['twisted cubic κ', AMBER], ['twisted cubic τ', RED], ['helix κ = 0.12', BLUE], ['helix τ = 0.16', GREEN]].forEach(([s, c], q) => plot.label(ctx, s, 760, 50 + q * 22, { size: 12, weight: 800, color: c }));
      calc.textContent = `twisted cubic at t = 0: κ = ${f3(V.frame(cube, 0).kappa)}, τ = ${f3(V.frame(cube, 0).tau)}; at t = 1: κ = ${f3(V.frame(cube, 1).kappa)}, τ = ${f3(V.frame(cube, 1).tau)}`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate && (fr.ph === 'trace' || fr.ph === 'arc'), 3000, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'position along the curve', 0, 1, 0.01, u, v => { u = v; kit.rerender(); }, v => v.toFixed(2));
    return { frames: build(), render };
  });
})();
