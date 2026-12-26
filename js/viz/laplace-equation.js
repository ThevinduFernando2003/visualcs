/* VisualCS simulation — Laplace’s equation on a square plate with a hot top edge: boundary values, the exact sinh–sine solution as a colour map, the five-point stencil, Jacobi and Gauss–Seidel filling the plate sweep by sweep, SOR with a chosen ω and log-scale convergence of all three, and the centre-line profile against the exact series (sliders: grid size, ω), from VCS.pde */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('laplace-equation', function (kit) {
    const P = VCS.pde, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Laplace equation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    let n = 10, om = 1.5;
    const SN = [1, 5, 20, 60];
    function build() {
      const f = [], J = P.relax(n, 'jacobi', 1, 1e-4, 20000, 100, SN), G = P.relax(n, 'gs', 1, 1e-4, 20000, 100, SN), S = P.relax(n, 'sor', om, 1e-4, 20000, 100, SN), wo = P.omegaOpt(n), So = P.relax(n, 'sor', wo), c = n / 2;
      f.push({ s: 0, kind: 'grids', grids: [[P.plate(n), 'boundary values']], t: `${n} × ${n} grid (h = ${(1 / n).toFixed(3)}): top edge 100, other edges 0, ${(n - 1) ** 2} unknown interior values`, x: 'Elliptic: only boundary data, no initial condition.' });
      const ex = Array.from({ length: n + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => j === n ? (i === 0 || i === n ? 50 : 100) : j === 0 || i === 0 || i === n ? 0 : P.laplaceExact(i / n, j / n)));
      f.push({ s: 1, kind: 'grids', grids: [[ex, 'exact series']], t: `exact: u = Σ_odd (400/nπ) sin nπx sinh nπy / sinh nπ → u(½, ½) = ${P.laplaceExact(0.5, 0.5).toFixed(3)}, u(½, ¾) = ${P.laplaceExact(0.5, 0.75).toFixed(3)}`, x: 'Four rotated copies of this plate add to a uniform 100, so the centre is exactly 25.' });
      f.push({ s: 2, kind: 'stencil', t: 'five-point stencil: (u_E + u_W + u_N + u_S − 4u)/h² = 0 ⇒ u = ¼(u_E + u_W + u_N + u_S)', x: 'A discrete mean-value property; each sweep applies it at every interior point.' });
      SN.forEach(k => f.push({ s: 3, kind: 'grids', grids: [[J.snaps[k] || J.u, `Jacobi, sweep ${Math.min(k, J.it)}`], [G.snaps[k] || G.u, `Gauss–Seidel, sweep ${Math.min(k, G.it)}`]], t: `after ${k} sweeps: centre Jacobi ${(J.snaps[k] || J.u)[c][c].toFixed(2)}, Gauss–Seidel ${(G.snaps[k] || G.u)[c][c].toFixed(2)} (target ${n % 2 ? '≈' : ''}25)`, x: 'Heat seeps in from the top edge one cell per sweep; Gauss–Seidel uses fresh values and gets there faster.' }));
      f.push({ s: 3, kind: 'grids', grids: [[J.u, `Jacobi converged: ${J.it} sweeps`], [G.u, `Gauss–Seidel converged: ${G.it} sweeps`]], t: `converged to 10⁻⁴: Jacobi ${J.it} sweeps, Gauss–Seidel ${G.it}; centre ${J.u[c][c].toFixed(3)}`, x: 'Same fixed point, different speed.' });
      f.push({ s: 4, kind: 'conv', hs: [[J.hist, BLUE, 'Jacobi'], [G.hist, GREEN, 'Gauss–Seidel'], [S.hist, AMBER, `SOR ω = ${om}`], [So.hist, PURPLE, `SOR ω_opt = ${wo.toFixed(3)}`]], t: `sweeps to 10⁻⁴: Jacobi ${J.it}, Gauss–Seidel ${G.it}, SOR(ω = ${om}) ${S.it}, SOR(ω_opt = ${wo.toFixed(3)}) ${So.it}`, x: 'Straight lines on a log scale: each sweep cuts the error by the spectral radius.' });
      const prof = Array.from({ length: n + 1 }, (_, j) => [j / n, So.u[j][c]]);
      f.push({ s: 5, kind: 'profile', prof, u: So.u, t: `centre line x = ½: grid vs exact; max difference ${Math.max(...prof.slice(1, -1).map(([y, v]) => Math.abs(v - P.laplaceExact(0.5, y)))).toFixed(3)} (discretisation error O(h²)); residual ${P.residual(So.u).toExponential(1)}`, x: 'Halving h cuts the difference by about four.', end: true });
      return f;
    }
    function heatmap(ctx, th, u, x0, y0, sz, lab) {
      const m = u.length - 1, cs = sz / (m + 1);
      for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) { ctx.fillStyle = P.heat(u[j][i] / 100); ctx.fillRect(x0 + i * cs, y0 + (m - j) * cs, cs + 0.5, cs + 0.5); }
      ctx.strokeStyle = th.axis; ctx.lineWidth = 1.5; ctx.strokeRect(x0, y0, sz, sz);
      if (m <= 12) for (let j = 1; j < m; j++) for (let i = 1; i < m; i++) plot.label(ctx, u[j][i].toFixed(0), x0 + (i + 0.5) * cs, y0 + (m - j + 0.5) * cs + 4, { size: 9, align: 'center', weight: 700, color: '#fff' });
      plot.label(ctx, lab, x0, y0 + sz + 20, { size: 13, weight: 800, color: th.text });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'grids') {
        const k = fr.grids.length, sz = k === 1 ? 360 : 340;
        fr.grids.forEach(([u, lab], j) => heatmap(ctx, th, u, k === 1 ? 60 : 60 + j * 460, 20, sz, lab));
        if (k === 1) { for (let v = 0; v <= 100; v += 10) { ctx.fillStyle = P.heat(v / 100); ctx.fillRect(480 + v * 3, 380, 31, 18); } plot.label(ctx, '0', 480, 418, { size: 11, color: th.muted }); plot.label(ctx, '100', 790, 418, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, 'top edge 100 °C', 480, 60, { size: 14, weight: 800, color: RED }); plot.label(ctx, 'other edges 0 °C', 480, 86, { size: 14, weight: 800, color: BLUE }); }
        head.innerHTML = `<span class="ht-pill">${fr.s === 0 ? 'BOUNDARY' : fr.s === 1 ? 'EXACT' : 'ITERATE'}</span><span class="ht-pill b">n = ${n}</span>`;
      } else if (fr.kind === 'stencil') {
        const cx = 300, cy = 210, d = 110;
        [[0, 0, 'u', 'i,j', RED], [d, 0, 'E', 'i+1,j', BLUE], [-d, 0, 'W', 'i−1,j', BLUE], [0, -d, 'N', 'i,j+1', BLUE], [0, d, 'S', 'i,j−1', BLUE]].forEach(([dx, dy, l, s, c]) => { if (dx || dy) plot.line(ctx, [[cx, cy], [cx + dx, cy + dy]], th.muted, 2); });
        [[0, 0, 'u', 'i,j', RED], [d, 0, 'E', 'i+1,j', BLUE], [-d, 0, 'W', 'i−1,j', BLUE], [0, -d, 'N', 'i,j+1', BLUE], [0, d, 'S', 'i,j−1', BLUE]].forEach(([dx, dy, l, s, c]) => { plot.circle(ctx, cx + dx, cy + dy, 30, c, { fill: VCS.rgba(c, 0.15), lw: 3 }); plot.label(ctx, l, cx + dx, cy + dy + 2, { size: 18, weight: 800, align: 'center', color: c }); plot.label(ctx, s, cx + dx, cy + dy + 18, { size: 10, align: 'center', color: th.muted }); plot.label(ctx, dx || dy ? '¼' : '', cx + dx * 0.5 + 10, cy + dy * 0.5 - 6, { size: 14, weight: 800, color: AMBER }); });
        [['u = ¼ (E + W + N + S)', RED], ['Jacobi: right side from the old sweep', BLUE], ['Gauss–Seidel: newest values as they appear', GREEN], ['SOR: u ← u + ω(u_GS − u)', AMBER], [`unknowns: (n − 1)² = ${(n - 1) ** 2}`, th.text]].forEach(([s, c], k) => plot.label(ctx, s, 520, 110 + k * 40, { size: 16, weight: 800, color: c }));
        head.innerHTML = '<span class="ht-pill">STENCIL</span><span class="ht-pill b">five-point</span>';
      } else if (fr.kind === 'conv') {
        const bx = { x: 90, y: 30, w: 560, h: 330 }, mx = Math.max(...fr.hs.map(h => h[0].length)), Xc = k => bx.x + k / mx * bx.w, Yc = v => bx.y + (2 - Math.log10(Math.max(v, 1e-5))) / 7 * bx.h;
        [2, 0, -2, -4].forEach(e => { plot.line(ctx, [[bx.x, Yc(10 ** e)], [bx.x + bx.w, Yc(10 ** e)]], th.grid, 1); plot.label(ctx, `1e${e}`, bx.x - 8, Yc(10 ** e) + 4, { size: 11, align: 'right', color: th.muted }); });
        plot.line(ctx, [[bx.x, Yc(1e-4)], [bx.x + bx.w, Yc(1e-4)]], RED, 1.5, [5, 4]);
        fr.hs.forEach(([h, c, lab], k) => { plot.line(ctx, h.map((v, j) => [Xc(j + 1), Yc(v)]), c, 3); plot.label(ctx, `${lab}: ${h.length}`, 690, 70 + k * 32, { size: 14, weight: 800, color: c }); });
        plot.label(ctx, 'max change per sweep (log) vs sweep number', bx.x, bx.y + bx.h + 26, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">CONVERGENCE</span><span class="ht-pill b">ω = ${om}</span><span class="ht-pill g">ω_opt = ${P.omegaOpt(n).toFixed(3)}</span>`;
      } else {
        heatmap(ctx, th, fr.u, 40, 20, 340, 'SOR solution');
        const bx = { x: 470, y: 30, w: 460, h: 320 }, Xp = y => bx.x + y * bx.w, Yp = v => bx.y + bx.h - v / 100 * bx.h;
        [0, 25, 50, 75, 100].forEach(v => { plot.line(ctx, [[bx.x, Yp(v)], [bx.x + bx.w, Yp(v)]], th.grid, 1); plot.label(ctx, String(v), bx.x - 6, Yp(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        const pts = []; for (let k = 0; k <= 200; k++) { const y = k / 200; pts.push([Xp(y), Yp(y === 1 ? 100 : P.laplaceExact(0.5, y))]); } plot.line(ctx, pts, GREEN, 3);
        fr.prof.forEach(([y, v]) => plot.circle(ctx, Xp(y), Yp(v), 5, BLUE, { fill: BLUE }));
        plot.label(ctx, 'u(½, y): ● grid  — exact', bx.x, bx.y + bx.h + 24, { size: 12, color: th.muted }); plot.label(ctx, 'y →', bx.x + bx.w - 20, bx.y + bx.h + 24, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">CHECK</span><span class="ht-pill g">centre ${fr.u[n / 2][n / 2].toFixed(3)}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'grid size n', 6, 24, 2, n, v => { n = Math.round(v / 2) * 2; kit.setFrames(build(), true); }, v => String(Math.round(v / 2) * 2));
    kit.slider(ctrl, 'SOR factor ω', 1, 1.95, 0.05, om, v => { om = Math.round(v * 20) / 20; kit.setFrames(build(), true); }, v => (Math.round(v * 20) / 20).toFixed(2));
    return { frames: build(), render };
  });
})();
