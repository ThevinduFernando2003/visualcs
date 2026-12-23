/* VisualCS simulation — complex integration: ∮ dz/z accumulating 2πi around a circle, path dependence for z² vs z̄, deforming a circle into a square, Cauchy’s integral formula with a movable point, a Taylor series converging only inside its disk, and Laurent coefficients in three annuli (all computed by VCS.cint) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cauchy-integrals', function (kit) {
    const I = VCS.cint, K = VCS.calc, Cx = K.C, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Contours, Cauchy’s theorem and integral formula, Taylor and Laurent series');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let x0 = 1; const PI = Math.PI, c = z => Cx.str(z, 4);
    const plane = (ox, oy, w, h, r) => ({ X: x => ox + w / 2 + x / r * w / 2, Y: y => oy + h / 2 - y / r * h / 2, ox, oy, w, h, r });
    function axes(ctx, P, lab) { const th = plot.theme(); ctx.save(); ctx.strokeStyle = th.grid; ctx.strokeRect(P.ox, P.oy, P.w, P.h); ctx.restore(); plot.line(ctx, [[P.ox, P.Y(0)], [P.ox + P.w, P.Y(0)]], th.axis, 1); plot.line(ctx, [[P.X(0), P.oy], [P.X(0), P.oy + P.h]], th.axis, 1); if (lab) plot.label(ctx, lab, P.ox, P.oy - 6, { size: 12, weight: 800 }); }
    const dot = (ctx, x, y, col, r = 6, hollow) => { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); if (hollow) { ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.stroke(); } else { ctx.fillStyle = col; ctx.fill(); } ctx.restore(); };
    const side = (ctx, lines, col, x = 560) => lines.forEach((s, q) => plot.label(ctx, s, x, 50 + q * 27, { size: 13.5, weight: q ? 600 : 800, mono: q > 0, color: q ? plot.theme().text : col }));
    function build() {
      return [
        { s: 0, ph: 'circ', t: '∮ dz/z sweeps out 2πi', x: 'On z = eⁱᵗ, dz/z = i dt: the integral just accumulates i × the angle turned. One full loop gives 2πi; every other power zⁿ integrates to 0.' },
        { s: 1, ph: 'paths', t: 'From 0 to 1 + i along two paths', x: 'z² has an antiderivative z³/3, so both paths give (−2 + 2i)/3. z̄ is not analytic and gives 1 on the diagonal but 1 + i on the bent path.' },
        { s: 2, ph: 'deform', t: 'Deforming the contour does not change the integral', x: 'A circle and a square around the origin both give ∮ dz/z = 2πi. A loop that does not enclose a singularity (here 1/(z − 2) on |z| = 1) gives 0.' },
        { s: 3, ph: 'cif', t: `Cauchy’s integral formula with z₀ = ${x0}`, x: 'Values of eᶻ on the circle |z| = 2 determine eᶻ at any point inside: (1/2πi)∮ eᶻ/(z − z₀) dz = e^{z₀}. Move z₀ outside the circle and the integral drops to 0.' },
        { s: 4, ph: 'taylor', t: 'Taylor series of 1/(1 − z) converge only for |z| < 1', x: 'Partial sums 1 + z + … + zᴺ on the real axis approach 1/(1 − x) inside (−1, 1) and blow up outside: the radius of convergence is the distance to the singularity at z = 1.' },
        { s: 5, ph: 'laurent', t: 'Laurent series of 1/((z − 1)(z − 2)) in three annuli', x: 'Each region between singularities has its own series. Coefficients computed numerically as cₙ = (1/2πi)∮ f(z)/zⁿ⁺¹ dz on a circle inside each region match the partial-fraction formulas.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">∮ dz/z = 2πi</span><span class="ht-pill g">analytic inside ⇒ 0</span><span class="ht-pill b">z₀ = ${x0}</span><span class="ht-pill">Taylor radius = nearest singularity</span>`;
      if (fr.ph === 'circ') {
        const P = plane(40, 30, 340, 340, 1.5); axes(ctx, P, 'contour |z| = 1'); const tt = Math.max(0.01, t) * 2 * PI, pts = []; for (let q = 0; q <= 120; q++) { const a = tt * q / 120; pts.push([P.X(Math.cos(a)), P.Y(Math.sin(a))]); } plot.line(ctx, pts, AMBER, 3); dot(ctx, P.X(0), P.Y(0), RED, 5);
        const v = K.contour(z => Cx.div([1, 0], z), I.circle(), 0, tt, 200); plot.label(ctx, `∫ dz/z so far = ${c(v)}`, 420, 80, { size: 16, weight: 800, color: AMBER });
        const rows = [['n', '∮ zⁿ dz'], ...I.powers().map(([n, val]) => [String(n), c(val)])]; plot.table(ctx, 420, 120, rows, { colW: [80, 160], rowH: 32, head: true, size: 13, fill: (r) => (r === 3 ? VCS.rgba(AMBER, 0.2) : null) });
        calc.textContent = `angle turned ${tt.toFixed(2)} → integral i × ${tt.toFixed(2)}`; return;
      }
      if (fr.ph === 'paths') {
        const P = plane(40, 30, 340, 340, 1.4); axes(ctx, P, 'paths 0 → 1 + i'); plot.line(ctx, [[P.X(0), P.Y(0)], [P.X(1), P.Y(1)]], BLUE, 3); plot.line(ctx, [[P.X(0), P.Y(0)], [P.X(1), P.Y(0)], [P.X(1), P.Y(1)]], RED, 3); dot(ctx, P.X(1), P.Y(1), PURPLE);
        const a = I.twoPaths(z => Cx.mul(z, z)), b = I.twoPaths(Cx.conj); plot.table(ctx, 440, 60, [['f', 'diagonal', 'bent path'], ['z²', c(a.line), c(a.bent)], ['z̄', c(b.line), c(b.bent)]], { colW: [80, 190, 190], rowH: 40, head: true, size: 13, color: (r, col) => (r && col === 1 ? BLUE : r && col === 2 ? RED : null) });
        calc.textContent = 'z² = d/dz (z³/3): path-independent · z̄ is not analytic: path-dependent'; return;
      }
      if (fr.ph === 'deform') {
        const P = plane(40, 30, 340, 340, 2.6); axes(ctx, P, 'circle vs square around 0'); const s = 1 + 0.6 * t, cir = []; for (let q = 0; q <= 120; q++) { const a = 2 * PI * q / 120; cir.push([P.X(Math.cos(a)), P.Y(Math.sin(a))]); } plot.line(ctx, cir, BLUE, 2.6); plot.line(ctx, [[1, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => [P.X(x * s), P.Y(y * s)]), PURPLE, 2.6); dot(ctx, P.X(0), P.Y(0), RED, 5); dot(ctx, P.X(2), P.Y(0), GREY, 6, true);
        side(ctx, ['Deformation', `circle: ${c(I.ointC(z => Cx.div([1, 0], z)))}`, `square: ${c(I.ointSquare(z => Cx.div([1, 0], z), s))}`, '', 'singularity outside:', `∮_{|z|=1} dz/(z − 2) = ${c(I.ointC(z => Cx.div([1, 0], Cx.sub(z, [2, 0]))))}`], PURPLE, 460);
        calc.textContent = 'red dot: singularity of 1/z inside both loops · grey ring: singularity of 1/(z − 2) outside the unit circle'; return;
      }
      if (fr.ph === 'cif') {
        const P = plane(40, 30, 340, 340, 3.4); axes(ctx, P, 'contour |z| = 2'); plot.circle(ctx, P.X(0), P.Y(0), P.w / 2 / 3.4 * 2, AMBER, { lw: 2.6 }); const inside = Math.abs(x0) < 2; dot(ctx, P.X(x0), P.Y(0), inside ? GREEN : RED, 7);
        const val = I.ointC(z => Cx.div(Cx.exp(z), Cx.sub(z, [x0, 0])), 2), over = Cx.div(val, [0, 2 * PI]);
        side(ctx, ['Cauchy’s integral formula', `∮ eᶻ/(z − ${x0}) dz = ${c(val)}`, `÷ 2πi = ${c(over)}`, `e^{z₀} = ${inside ? Math.exp(x0).toFixed(4) : '(z₀ outside)'}`, '', 'derivative form:', `∮ eᶻ/(z − 1)² dz = 2πi·e`, '∮ cos z/z³ dz = 2πi·(−1)/2! = −πi'], inside ? GREEN : RED, 460);
        calc.textContent = inside ? `z₀ inside: integral = 2πi e^{z₀} = ${c(Cx.mul([0, 2 * PI], [Math.exp(x0), 0]))}` : 'z₀ outside: the integrand is analytic inside the circle, so the integral is 0'; return;
      }
      if (fr.ph === 'taylor') {
        const b = { x0: 80, y0: 30, w: 820, h: 320 }, X = x => b.x0 + (x + 1.6) / 3.2 * b.w, Y = y => b.y0 + b.h / 2 - y / 12 * b.h; plot.line(ctx, [[b.x0, Y(0)], [b.x0 + b.w, Y(0)]], th.axis, 1);
        ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.1); ctx.fillRect(X(-1), b.y0, X(1) - X(-1), b.h); ctx.restore(); [-1, 1].forEach(x => plot.line(ctx, [[X(x), b.y0], [X(x), b.y0 + b.h]], GREEN, 1.5, [5, 4]));
        [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].forEach(x => plot.label(ctx, String(x), X(x), Y(0) + 15, { size: 10, align: 'center', color: th.muted }));
        ctx.save(); ctx.beginPath(); ctx.rect(b.x0, b.y0, b.w, b.h); ctx.clip(); const ex = []; for (let q = 0; q <= 300; q++) { const x = -1.6 + 3.2 * q / 300; if (Math.abs(x - 1) > 0.02) ex.push([X(x), Y(1 / (1 - x))]); } plot.line(ctx, ex.filter(p => p[0] < X(1)), th.text, 2.6); plot.line(ctx, ex.filter(p => p[0] > X(1)), th.text, 2.6);
        [2, 5, 10, 20].forEach((N, k) => { const pts = []; for (let q = 0; q <= 300; q++) { const x = -1.6 + 3.2 * q / 300; pts.push([X(x), Y(I.geo(x, N))]); } plot.line(ctx, pts, [AMBER, BLUE, PURPLE, RED][k], 1.8); plot.label(ctx, `N = ${N}`, 830, 50 + k * 20, { size: 12, weight: 800, color: [AMBER, BLUE, PURPLE, RED][k] }); }); ctx.restore();
        calc.textContent = `at x = 0.5: N = 10 gives ${I.geo(0.5, 10).toFixed(4)} vs 1/(1 − x) = 2 · at x = 1.2: N = 10 gives ${I.geo(1.2, 10).toFixed(1)} vs −5`; return;
      }
      const P = plane(40, 30, 340, 340, 3.4); axes(ctx, P, 'regions of 1/((z − 1)(z − 2))'); ctx.save(); [[3.3, 'rgba(124,58,237,0.08)'], [2, 'rgba(37,99,235,0.12)'], [1, 'rgba(22,163,74,0.18)']].forEach(([r, col]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(P.X(0), P.Y(0), P.w / 2 / 3.4 * r, 0, 7); ctx.fill(); }); ctx.restore(); dot(ctx, P.X(1), P.Y(0), RED, 6); dot(ctx, P.X(2), P.Y(0), RED, 6);
      const regs = [['|z| < 1', 0.5, 0, GREEN], ['1 < |z| < 2', 1.5, 1, BLUE], ['|z| > 2', 3, 2, PURPLE]], ns = [-3, -2, -1, 0, 1, 2];
      const rows = [['n', ...regs.map(r => r[0])], ...ns.map(n => [String(n), ...regs.map(([, r, reg]) => `${(+I.laurentNumeric(n, r)[0].toFixed(4)) + 0} (${(+I.laurentExact(n, reg).toFixed(4)) + 0})`)])];
      plot.table(ctx, 420, 40, rows, { colW: [60, 170, 170, 170], rowH: 36, head: true, size: 12.5, color: (r, col) => (r === 0 && col > 0 ? regs[col - 1][3] : null) });
      plot.label(ctx, 'numeric cₙ (formula)', 420, 310, { size: 12, color: th.muted });
      calc.textContent = 'partial fractions 1/(z − 2) − 1/(z − 1), each expanded as a geometric series in the right variable for each region';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate && (fr.ph === 'circ' || fr.ph === 'deform'), 2600, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'point z₀ on the real axis', -3, 3, 0.25, x0, v => { x0 = v; kit.setFrames(build(), true); }, v => v.toFixed(2));
    return { frames: build(), render };
  });
})();
