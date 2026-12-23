/* VisualCS simulation — measuring stars: parallax geometry with a parallax-angle slider, the magnitude ladder, blackbody curves and Wien peaks, nine real stars placed on an H-R diagram with constant-radius lines, and the Betelgeuse radius calculation (all from VCS.stars / VCS.astro) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('measuring-stars', function (kit) {
    const S = VCS.stars, A = VCS.astro, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Distance, brightness, temperature and size');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed';
    const SPC = { O: '#60a5fa', B: '#93c5fd', A: '#cbd5e1', F: '#fde68a', G: '#facc15', K: '#fb923c', M: '#ef4444' };
    let p = 0.772;
    function build() {
      const px = S.parallax(p), f = [{ s: 0, ph: 'par', t: `Parallax p = ${p}″ → d = 1/p = ${px.pc.toFixed(2)} pc = ${px.ly.toFixed(2)} ly`, x: 'As the Earth moves from one side of its orbit to the other, a nearby star shifts against the distant background. Half the shift is the parallax angle. Move the slider: a smaller angle means a more distant star.' },
        { s: 1, ph: 'mag', t: 'Magnitudes: each step is ×2.512, five steps is ×100', x: 'Hipparchus graded stars from 1 (brightest) to 6 (faintest visible). Larger magnitude means fainter. The Sun (−26.7) is about 400 000 times brighter than the full Moon (−12.7).' },
        { s: 3, ph: 'wien', t: 'Colour gives temperature: λmax = 2.9 × 10⁻³ / T', x: 'Hotter blackbodies emit more at every wavelength, and their peak moves to shorter (bluer) wavelengths. The Sun at 5 800 K peaks near 500 nm; Betelgeuse at 3 500 K peaks in the infrared and looks red.' }];
      S.classify().forEach((c, k) => f.push({ s: 5, ph: 'hr', k, t: `H-R diagram: ${c.n} — ${c.sp}-type ${c.cls}, ${c.T.toLocaleString('en')} K, ${c.L} L☉`, x: `Radius from L ∝ R²T⁴: R = √${c.L} × (5 800/${c.T})² = ${c.R < 1 ? c.R.toFixed(3) : c.R.toFixed(1)} R☉.` }));
      f.push({ s: 5, ph: 'betel', t: 'How big is Betelgeuse? R = √(L/L☉) × (T☉/T)²', x: 'Betelgeuse emits 60 000 L☉ from a cool 3 500 K surface. Each square metre is only 13% as bright as the Sun’s, so the surface must be enormous: about 670 solar radii, larger than the orbit of Mars.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), px = S.parallax(p);
      head.innerHTML = `<span class="ht-pill">p = ${p}″</span><span class="ht-pill b">${px.pc.toFixed(2)} pc</span><span class="ht-pill g">${px.ly.toFixed(2)} ly</span>`;
      if (fr.ph === 'par') {
        const sx = 220, sy = 330, star = [sx, 330 - Math.min(280, 70 / p)];
        plot.circle(ctx, sx, sy, 16, AMBER, { fill: '#fbbf24', lw: 2 }); plot.label(ctx, 'Sun', sx, sy + 36, { size: 12, align: 'center', weight: 700 });
        ctx.save(); ctx.beginPath(); ctx.ellipse(sx, sy, 130, 24, 0, 0, 2 * Math.PI); ctx.strokeStyle = th.axis; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.restore();
        [[sx - 130, 'January'], [sx + 130, 'July']].forEach(([x, n]) => { plot.point(ctx, x, sy, 'circle', BLUE, 7); plot.label(ctx, n, x, sy + 26, { size: 11, align: 'center', color: BLUE }); plot.line(ctx, [[x, sy], star], BLUE, 1.5, [5, 4]); });
        plot.line(ctx, [[sx, sy], star], th.muted, 1, [2, 3]);
        plot.point(ctx, star[0], star[1], 'circle', RED, 7); plot.label(ctx, 'nearby star', star[0] + 12, star[1] - 6, { size: 12, weight: 700, color: RED });
        plot.label(ctx, 'p', sx + 10, star[1] + 40, { size: 14, weight: 800, color: PURPLE });
        plot.table(ctx, 520, 40, [['Parallax', 'Distance'], ['1″', '1 pc = 3.26 ly'], ['0.772″ (Proxima)', '1.30 pc = 4.2 ly'], ['0.5″', '2 pc = 6.52 ly'], ['0.1″', '10 pc = 32.6 ly'], ['0.01″', '100 pc = 326 ly'], [`${p}″ (slider)`, `${px.pc.toFixed(2)} pc = ${px.ly.toFixed(2)} ly`]], { colW: [190, 240], rowH: 38, head: true, size: 13, fill: (r) => (r === 6 ? VCS.rgba(GREEN, 0.14) : null) });
        calc.textContent = `d = 1/p = 1/${p} = ${px.pc.toFixed(3)} pc × 3.26 = ${px.ly.toFixed(2)} ly · 1 pc = 206 265 AU`; return;
      }
      if (fr.ph === 'mag') {
        S.ladder().forEach(([m, r], k) => { const x = 90 + k * 150, rad = 6 + Math.sqrt(r) * 3.2; plot.circle(ctx, x, 150, rad, AMBER, { fill: VCS.rgba(AMBER, 0.2 + 0.12 * (6 - m)), lw: 2 }); plot.label(ctx, `m = ${m}`, x, 260, { size: 14, weight: 800, align: 'center' }); plot.label(ctx, `${r.toFixed(1)}×`, x, 284, { size: 12.5, align: 'center', color: th.muted }); if (k < 5) plot.label(ctx, '÷2.512', x + 75, 100, { size: 11, align: 'center', color: BLUE }); });
        plot.label(ctx, 'brightness relative to a sixth-magnitude star', 500, 320, { size: 12.5, align: 'center', color: th.muted });
        plot.label(ctx, 'Sun −26.7 vs full Moon −12.7: 10^(0.4×14) ≈ 398 000×', 500, 360, { size: 14, weight: 800, align: 'center', color: RED });
        calc.textContent = `b₁/b₂ = 10^(0.4 (m₂ − m₁)) · one magnitude = ${A.fluxRatio(1).toFixed(3)} · five = ${A.fluxRatio(5).toFixed(0)}`; return;
      }
      if (fr.ph === 'wien') {
        const X = nm => 80 + nm / 3000 * 860, planck = (nm, T) => { const l = nm * 1e-9; return 1 / (l ** 5 * (Math.exp(0.014388 / (l * T)) - 1)); };
        const temps = [[12000, BLUE], [5800, AMBER], [3500, RED]], ref = planck(A.wien(12000) * 1e9, 12000);
        ctx.save(); const g = ctx.createLinearGradient(X(380), 0, X(750), 0); ['#7c3aed', '#2563eb', '#16a34a', '#eab308', '#f97316', '#dc2626'].forEach((c, k) => g.addColorStop(k / 5, c)); ctx.fillStyle = g; ctx.globalAlpha = 0.18; ctx.fillRect(X(380), 30, X(750) - X(380), 320); ctx.restore();
        plot.line(ctx, [[80, 350], [940, 350]], th.axis, 1.5);
        [0, 500, 1000, 1500, 2000, 2500, 3000].forEach(v => plot.label(ctx, v + '', X(v), 372, { size: 11, align: 'center', color: th.muted })); plot.label(ctx, 'wavelength (nm)', 940, 392, { size: 12, align: 'right', color: th.muted });
        temps.forEach(([T, col]) => { const pts = []; for (let nm = 60; nm <= 3000; nm += 15) pts.push([X(nm), 350 - Math.min(1.2, Math.pow(planck(nm, T) / ref, 0.35)) * 300]); plot.line(ctx, pts, col, 2.5); const pk = A.wien(T) * 1e9; plot.line(ctx, [[X(pk), 350], [X(pk), 350 - Math.pow(planck(pk, T) / ref, 0.35) * 300]], col, 1.2, [4, 4]); plot.label(ctx, `${T} K → ${pk.toFixed(0)} nm (${A.spectral(T)})`, X(pk) + 8, 350 - Math.pow(planck(pk, T) / ref, 0.35) * 300 - 8, { size: 12, weight: 800, color: col }); });
        calc.textContent = `λmax = 2.898 × 10⁻³ / T · 12 000 K → ${(A.wien(12000) * 1e9).toFixed(0)} nm · 5 800 K → ${(A.wien(5800) * 1e9).toFixed(0)} nm · 3 500 K → ${(A.wien(3500) * 1e9).toFixed(0)} nm (vertical scale compressed)`; return;
      }
      const X = T => 860 - (Math.log10(T) - Math.log10(2400)) / (Math.log10(30000) - Math.log10(2400)) * 720, Y = L => 360 - (Math.log10(L) + 3) / 9 * 330;
      plot.line(ctx, [[140, 360], [860, 360]], th.axis, 1.5); plot.line(ctx, [[140, 360], [140, 30]], th.axis, 1.5);
      [30000, 10000, 5000, 3000].forEach(T => plot.label(ctx, T.toLocaleString('en') + ' K', X(T), 380, { size: 11, align: 'center', color: th.muted }));
      [-2, 0, 2, 4, 6].forEach(e => plot.label(ctx, `10^${e}`, 132, Y(10 ** e) + 4, { size: 11, align: 'right', color: th.muted })); plot.label(ctx, 'L/L☉', 60, 30, { size: 12, color: th.muted }); plot.label(ctx, '← hotter', 150, 396, { size: 11, color: th.muted });
      [0.01, 1, 100, 1000].forEach(R => { const pts = []; for (let T = 2400; T <= 30000; T *= 1.08) { const L = R * R * (T / 5800) ** 4; if (L > 1e-3 && L < 1e6) pts.push([X(T), Y(L)]); } plot.line(ctx, pts, th.muted, 1, [3, 4]); if (pts.length) plot.label(ctx, `${R} R☉`, pts[pts.length - 1][0] - 4, pts[pts.length - 1][1] - 6, { size: 10.5, align: 'right', color: th.muted }); });
      const ms = []; for (let T = 3000; T <= 30000; T *= 1.1) ms.push([X(T), Y(Math.pow(T / 5800, 5.5))]); ctx.save(); ctx.globalAlpha = 0.25; plot.line(ctx, ms, BLUE, 22); ctx.restore(); plot.label(ctx, 'main sequence', X(15000), Y(Math.pow(15000 / 5800, 5.5)) + 30, { size: 12, weight: 700, color: BLUE });
      const cl = S.classify(), upto = fr.ph === 'hr' ? fr.k : cl.length - 1;
      cl.forEach((c, k) => { if (k > upto) return; const on = (fr.ph === 'hr' && k === fr.k) || (fr.ph === 'betel' && c.n === 'Betelgeuse'); plot.point(ctx, X(c.T), Y(c.L), 'circle', SPC[c.sp], on ? 10 : 7); plot.label(ctx, c.n, X(c.T) + 12, Y(c.L) + 4, { size: on ? 13 : 11, weight: on ? 800 : 600 }); });
      if (fr.ph === 'betel') { const b = cl.find(c => c.n === 'Betelgeuse'); plot.label(ctx, `R = √60 000 × (5 800/3 500)² ≈ ${b.R.toFixed(0)} R☉ ≈ 3.1 AU`, X(b.T) - 14, Y(b.L) + 30, { size: 13, weight: 800, align: 'right', color: RED }); calc.textContent = `R = √60 000 × (5 800/3 500)² = ${Math.sqrt(60000).toFixed(1)} × ${((5800 / 3500) ** 2).toFixed(3)} = ${b.R.toFixed(1)} R☉ ≈ 3.1 AU`; return; }
      const c = cl[fr.k]; calc.textContent = `${c.n}: L = ${c.L} L☉, T = ${c.T} K → R = ${c.R < 1 ? c.R.toFixed(3) : c.R.toFixed(1)} R☉, peak ${c.peak.toFixed(0)} nm → ${c.cls}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'parallax angle p', 0.01, 1, 0.001, p, v => { p = Math.round(v * 1000) / 1000; kit.setFrames(build(), true); }, v => `${v}″`);
    return { frames: build(), render };
  });
})();
