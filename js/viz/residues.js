/* VisualCS simulation — residues: removable vs pole vs essential behaviour near a singularity, residues by formula and by tiny contours, the residue theorem with two poles inside a circle, a trigonometric integral via the unit circle, and rational and Fourier integrals via growing semicircles (all computed by VCS.residue) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('residues', function (kit) {
    const R = VCS.residue, K = VCS.calc, Cx = K.C, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Singularities, residues and contour methods for real integrals');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let Rr = 4; const PI = Math.PI, c = z => Cx.str(z, 4), f4 = v => v.toFixed(4);
    const plane = (ox, oy, w, h, r) => ({ X: x => ox + w / 2 + x / r * w / 2, Y: y => oy + h / 2 - y / r * h / 2, ox, oy, w, h, r });
    function axes(ctx, P, lab) { const th = plot.theme(); ctx.save(); ctx.strokeStyle = th.grid; ctx.strokeRect(P.ox, P.oy, P.w, P.h); ctx.restore(); plot.line(ctx, [[P.ox, P.Y(0)], [P.ox + P.w, P.Y(0)]], th.axis, 1); plot.line(ctx, [[P.X(0), P.oy], [P.X(0), P.oy + P.h]], th.axis, 1); if (lab) plot.label(ctx, lab, P.ox, P.oy - 6, { size: 12, weight: 800 }); }
    const pole = (ctx, x, y, col = RED, lab) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x + 6, y + 6); ctx.moveTo(x + 6, y - 6); ctx.lineTo(x - 6, y + 6); ctx.stroke(); ctx.restore(); if (lab) plot.label(ctx, lab, x + 9, y - 8, { size: 11, weight: 800, color: col, bg: plot.theme().surface }); };
    const side = (ctx, lines, col, x = 520) => lines.forEach((s, q) => plot.label(ctx, s, x, 50 + q * 27, { size: 13.5, weight: q ? 600 : 800, mono: q > 0, color: q ? plot.theme().text : col }));
    function build() {
      return [
        { s: 0, ph: 'types', t: 'Three kinds of isolated singularity', x: 'On circles of shrinking radius around 0: sin z/z stays near 1 (removable), |1/z²| grows like 1/r² (pole of order 2), and e^{1/z} is huge in some directions and tiny in others (essential).' },
        { s: 1, ph: 'res', t: 'Residues by formula and by a tiny contour', x: 'The residue is the coefficient of 1/(z − z₀). Integrating f around a small circle and dividing by 2πi gives the same number as the formula — even for the double pole of 1/z², whose residue is 0.' },
        { s: 2, ph: 'thm', t: 'Residue theorem: ∮_{|z|=3} (z + 1)/(z(z − 2)) dz', x: 'Two simple poles are inside: residues −1/2 at 0 and 3/2 at 2. The contour integral is 2πi × (−1/2 + 3/2) = 2πi, exactly what direct numerical integration gives.' },
        { s: 3, ph: 'trig', t: '∫₀^{2π} dθ/(2 + cos θ) via the unit circle', x: 'With z = e^{iθ} the integral becomes ∮ 2 dz/(i(z² + 4z + 1)). Of the poles −2 ± √3 only −2 + √3 lies inside the unit circle; its residue gives 2π/√3.' },
        { s: 4, ph: 'semi', t: `∫ dx/(x² + 1)² with a semicircle of radius ${Rr}`, x: 'Close the real segment [−R, R] with an upper semicircle. Only the double pole at i is inside (residue −i/4). As R grows, the arc contribution vanishes like 1/R³ and the segment integral tends to π/2.' },
        { s: 5, ph: 'jordan', t: `∫ cos x/(x² + 1) dx via e^{iz}, R = ${Rr}`, x: 'Use e^{iz}/(z² + 1), bounded in the upper half-plane. The residue at i is 1/(2ie), so the closed integral is π/e. By Jordan’s lemma the arc vanishes; the real part gives ∫ cos x/(x² + 1) dx = π/e.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">∮ = 2πi Σ Res</span><span class="ht-pill b">2π/√3 = ${f4(2 * PI / Math.sqrt(3))}</span><span class="ht-pill g">π/2, π/e</span><span class="ht-pill">R = ${Rr}</span>`;
      if (fr.ph === 'types') {
        const rs = [0.8, 0.5, 0.3, 0.2, 0.1], fs = [['sin z / z', R.EX.removable.f, GREEN], ['1/z²', R.EX.pole2.f, AMBER], ['e^{1/z}', R.EX.essential.f, RED]];
        fs.forEach(([nm, f, col], q) => { const x0 = 40 + q * 320, b = { x0, y0: 60, w: 280, h: 260 }, X = a => x0 + a / (2 * PI) * 280, Y = v => b.y0 + b.h - (Math.log10(Math.max(1e-6, v)) + 6) / 18 * b.h; plot.line(ctx, [[x0, b.y0 + b.h], [x0 + 280, b.y0 + b.h]], th.axis, 1); plot.label(ctx, nm, x0, 44, { size: 14, weight: 800, color: col });
          rs.forEach((r, k) => { const pts = []; for (let a = 0; a <= 100; a++) { const ang = 2 * PI * a / 100, v = Cx.abs(f([r * Math.cos(ang), r * Math.sin(ang)])); pts.push([X(ang), Y(v)]); } plot.line(ctx, pts, VCS.rgba(col, 0.3 + 0.14 * k), 2); });
          [-6, 0, 6, 12].forEach(p => plot.label(ctx, `1e${p}`, x0 - 4, Y(Math.pow(10, p)) + 4, { size: 9, align: 'right', color: th.muted })); plot.label(ctx, '|f| around circles r = 0.8 … 0.1', x0, b.y0 + b.h + 16, { size: 10, color: th.muted }); });
        calc.textContent = 'removable: bounded · pole: |f| → ∞ uniformly · essential: depends wildly on direction (e^{1/z} = e^{(cos θ − i sin θ)/r})'; return;
      }
      if (fr.ph === 'res') {
        const keys = ['removable', 'pole2', 'simple', 'double', 'essential', 'cot'], rows = [['f(z)', 'z₀', 'type', 'formula', '(1/2πi)∮ small circle'], ...keys.map(k => { const e = R.EX[k]; return [e.name, c(e.z0), e.type, e.res === Math.E ? 'e' : String(e.res), c(R.residueNumeric(e.f, e.z0, e.r))]; })];
        plot.table(ctx, 30, 30, rows, { colW: [150, 70, 180, 110, 220], rowH: 40, head: true, size: 13 });
        plot.label(ctx, 'eᶻ/z² = (1 + z + z²/2 + …)/z² = 1/z² + 1/z + ½ + … → Res = 1', 30, 330, { size: 13, mono: true, color: PURPLE });
        calc.textContent = 'simple pole p/q: Res = p(z₀)/q′(z₀), e.g. cot z at 0: cos 0 / cos 0 = 1'; return;
      }
      if (fr.ph === 'thm') {
        const P = plane(40, 30, 340, 340, 4); axes(ctx, P, 'contour |z| = 3'); const n = Math.max(2, Math.ceil(t * 120)), pts = []; for (let q = 0; q <= n; q++) { const a = 2 * PI * q / 120; pts.push([P.X(3 * Math.cos(a)), P.Y(3 * Math.sin(a))]); } plot.line(ctx, pts, AMBER, 3);
        pole(ctx, P.X(0), P.Y(0), RED, 'Res −1/2'); pole(ctx, P.X(2), P.Y(0), RED, 'Res 3/2');
        const v = K.contour(R.RT, a => [3 * Math.cos(a), 3 * Math.sin(a)], 0, 2 * PI * n / 120, 400);
        side(ctx, ['Residue theorem', 'f = (z + 1)/(z(z − 2))', 'Res₀ = 1/(0 − 2) = −1/2', 'Res₂ = 3/2', '2πi(−1/2 + 3/2) = 2πi', `∫ so far: ${c(v)}`, `full loop: ${c(R.rtContour())}`], AMBER, 460);
        calc.textContent = 'the integral only “sees” the poles inside the contour'; return;
      }
      if (fr.ph === 'trig') {
        const P = plane(40, 30, 340, 340, 4.2); axes(ctx, P, 'unit circle z = e^{iθ}'); plot.circle(ctx, P.X(0), P.Y(0), P.w / 2 / 4.2, AMBER, { lw: 3 });
        pole(ctx, P.X(R.trigPoles[0]), P.Y(0), GREEN, 'inside'); pole(ctx, P.X(R.trigPoles[1]), P.Y(0), GREY, 'outside');
        side(ctx, ['∫₀^{2π} dθ/(2 + cos θ)', 'cos θ = (z + 1/z)/2, dθ = dz/(iz)', '→ ∮ 2 dz / (i(z² + 4z + 1))', `poles −2 ± √3: ${f4(R.trigPoles[0])}, ${f4(R.trigPoles[1])}`, 'Res at −2 + √3 = 1/(i√3)', `2πi · 1/(i√3) = 2π/√3 = ${f4(R.REAL.trig.exact)}`, `Simpson on [0, 2π]: ${f4(R.REAL.trig.numeric())}`], GREEN, 440);
        calc.textContent = 'general: ∫₀^{2π} dθ/(a + b cos θ) = 2π/√(a² − b²) for a > |b|'; return;
      }
      const jord = fr.ph === 'jordan', f = jord ? R.fFour : R.fRat, exact = jord ? PI / Math.E : PI / 2, P = plane(40, 30, 400, 340, 6), seg = K.contour(f, s => [s, 0], -Rr, Rr, 4000), ar = R.arc(f, Rr);
      axes(ctx, P, 'contour: [−R, R] + upper semicircle'); const arcPts = []; for (let q = 0; q <= 100; q++) { const a = PI * q / 100; arcPts.push([P.X(Math.min(6, Rr) * Math.cos(a)), P.Y(Math.min(6, Rr) * Math.sin(a))]); } plot.line(ctx, [[P.X(-Math.min(6, Rr)), P.Y(0)], [P.X(Math.min(6, Rr)), P.Y(0)]], BLUE, 3); plot.line(ctx, arcPts, PURPLE, 3);
      pole(ctx, P.X(0), P.Y(1), RED, jord ? 'i: Res 1/(2ie)' : 'i: double, Res −i/4'); pole(ctx, P.X(0), P.Y(-1), GREY, '−i (outside)');
      const g = { x0: 520, y0: 210, w: 440, h: 140 }, X = r => g.x0 + (r - 1.5) / 18.5 * g.w, Y = v => g.y0 + g.h - (Math.log10(Math.max(v, 1e-6)) + 5) / 5 * g.h; plot.line(ctx, [[g.x0, g.y0 + g.h], [g.x0 + g.w, g.y0 + g.h]], th.axis, 1); const cp = []; for (let r = 1.5; r <= 20; r += 0.5) cp.push([X(r), Y(Cx.abs(R.arc(f, r)))]); plot.line(ctx, cp, PURPLE, 2.4); ctx.save(); ctx.fillStyle = PURPLE; ctx.beginPath(); ctx.arc(X(Rr), Y(Cx.abs(ar)), 5, 0, 7); ctx.fill(); ctx.restore(); plot.label(ctx, '|arc integral| vs R (log)', g.x0, g.y0 - 6, { size: 12, weight: 800, color: PURPLE });
      side(ctx, [jord ? '∫ e^{iz}/(z² + 1) dz' : '∫ dz/(z² + 1)²', `segment [−R, R]: ${c(seg)}`, `arc: ${c(ar)}`, `sum: ${c(Cx.add(seg, ar))}`, `2πi Σ Res = ${f4(exact)}`], BLUE, 520);
      calc.textContent = jord ? `real part of the segment → ∫ cos x/(x² + 1) dx = π/e = ${f4(exact)} (Simpson ${f4(R.REAL.four.numeric())})` : `segment → π/2 = ${f4(exact)} as R → ∞ (Simpson ${f4(R.REAL.rat.numeric())})`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate && fr.ph === 'thm', 2600, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'semicircle radius R', 1.5, 20, 0.5, Rr, v => { Rr = v; kit.setFrames(build(), true); }, v => v.toFixed(1));
    return { frames: build(), render };
  });
})();
