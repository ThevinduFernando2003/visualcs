/* VisualCS simulation — the solar system: a log-scale orbit map with the frost line, a one-billionth scale model, Kepler's third law checked on all eight planets plus a movable test planet, the nebular formation sequence, and the Sun's fate (all from VCS.solsys / VCS.astro) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('solar-system', function (kit) {
    const S = VCS.solsys, A = VCS.astro, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Sun, planets and the frost line');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', CYAN = '#0891b2';
    const COL = { rocky: RED, 'gas giant': AMBER, 'ice giant': CYAN };
    let a = 2.8;
    const lx = au => 80 + (Math.log10(au) + 0.6) / 2.2 * 860;
    function build() {
      const f = [{ s: 0, ph: 'map', t: 'Eight planets on a logarithmic distance scale', x: 'Each tick is a factor of ten in distance. The frost line at about 2.7 AU separates the small rocky planets from the gas and ice giants.' },
        { s: 1, ph: 'scale', t: 'Shrink everything by a factor of 10⁹', x: 'The Sun becomes a 1.4 m ball, the Earth a 1.3 cm grape 150 m away and Neptune 4.5 km away. The nearest star is 40 000 km away, the Earth’s circumference.' }];
      f.push({ s: 2, ph: 'kepler', t: `Kepler’s third law: P² = a³ → a test planet at ${a} AU takes ${A.keplerP(a).toFixed(2)} years`, x: `Plotted on log–log axes, P² = a³ is a straight line of slope 3/2. Every planet sits on it. The test planet at ${a} AU is ${S.typeOf(a)}.` });
      S.FORMATION.forEach(([n, d], k) => f.push({ s: 3, ph: 'form', k, t: `Formation ${k + 1}/${S.FORMATION.length}: ${n}`, x: d }));
      S.FATE.forEach(([n, d], k) => f.push({ s: 5, ph: 'fate', k, t: `The Sun’s future: ${n}`, x: d, end: k === S.FATE.length - 1 }));
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">8 planets</span><span class="ht-pill b">test planet ${a} AU</span><span class="ht-pill g">P = ${A.keplerP(a).toFixed(2)} y</span>`;
      if (fr.ph === 'map') {
        const y = 200;
        ctx.save(); ctx.fillStyle = VCS.rgba(CYAN, 0.08); ctx.fillRect(lx(S.FROST_AU), 40, 940 - lx(S.FROST_AU), 300); ctx.restore();
        plot.line(ctx, [[lx(S.FROST_AU), 40], [lx(S.FROST_AU), 340]], CYAN, 2, [6, 4]); plot.label(ctx, 'frost line ≈ 2.7 AU', lx(S.FROST_AU) + 8, 58, { size: 12, weight: 700, color: CYAN });
        plot.line(ctx, [[lx(0.25), y], [lx(40), y]], th.axis, 1.5);
        [0.3, 1, 3, 10, 30].forEach(v => { plot.line(ctx, [[lx(v), y - 5], [lx(v), y + 5]], th.axis, 1.5); plot.label(ctx, v + ' AU', lx(v), 370, { size: 11, align: 'center', color: th.muted }); });
        S.PLANETS.forEach(([n, au, d, ty], k) => { const r = Math.max(5, Math.sqrt(d / 1000) * 3.2); plot.circle(ctx, lx(au), y, r, COL[ty], { fill: VCS.rgba(COL[ty], 0.55), lw: 2 }); plot.label(ctx, n, lx(au), y + (k % 2 ? r + 22 : -r - 12), { size: 12, weight: 700, align: 'center' }); });
        ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.25); ctx.fillRect(lx(2.1), y - 30, lx(3.3) - lx(2.1), 60); ctx.restore(); plot.label(ctx, 'asteroid belt', (lx(2.1) + lx(3.3)) / 2, y + 48, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, 'rocky dwarfs', 120, 90, { size: 14, weight: 800, color: RED }); plot.label(ctx, 'gas and ice giants', 720, 90, { size: 14, weight: 800, color: AMBER });
        calc.textContent = 'Inside the frost line: Mercury, Venus, Earth, Mars · outside: Jupiter, Saturn, Uranus, Neptune'; return;
      }
      if (fr.ph === 'scale') {
        const m = S.model();
        plot.table(ctx, 60, 30, [['Object', 'Real', 'Model (÷ 10⁹)'], ['Sun diameter', '1 392 700 km', m.sun.toFixed(2) + ' m'], ['Earth diameter', '12 742 km', (m.earth * 100).toFixed(1) + ' cm'], ['Earth–Moon', '384 400 km', (m.moonDist * 100).toFixed(0) + ' cm'], ['Earth–Sun (1 AU)', '149.6 million km', m.earthDist.toFixed(0) + ' m'], ['Jupiter diameter', '139 820 km', (m.jupiter * 100).toFixed(0) + ' cm'], ['Sun–Jupiter', '5.2 AU', m.jupiterDist.toFixed(0) + ' m'], ['Sun–Neptune', '30 AU', (m.neptuneDist / 1000).toFixed(1) + ' km'], ['Proxima Centauri', '4.25 ly', (m.proxima / 1e6 * 1000).toFixed(0) + ' km']], { colW: [260, 300, 300], rowH: 38, head: true, size: 13, fill: (r, k) => (r > 0 && k === 2 ? VCS.rgba(BLUE, 0.08) : null) });
        calc.textContent = `Light takes ${S.lightMinutes(1).toFixed(1)} minutes from the Sun to Earth and ${(S.lightMinutes(30.07) / 60).toFixed(1)} hours to Neptune`; return;
      }
      if (fr.ph === 'kepler') {
        const X = v => 120 + (Math.log10(v) + 0.6) / 2.2 * 760, Y = v => 350 - (Math.log10(v) + 0.9) / 3.4 * 310;
        plot.line(ctx, [[120, 350], [880, 350]], th.axis, 1.5); plot.line(ctx, [[120, 350], [120, 30]], th.axis, 1.5);
        [0.3, 1, 3, 10, 30].forEach(v => plot.label(ctx, String(v), X(v), 372, { size: 11, align: 'center', color: th.muted }));
        [0.3, 1, 10, 100].forEach(v => plot.label(ctx, String(v), 110, Y(v) + 4, { size: 11, align: 'right', color: th.muted }));
        plot.label(ctx, 'a (AU, log)', 880, 392, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'P (years, log)', 130, 24, { size: 12, color: th.muted });
        plot.line(ctx, [[X(0.27), Y(A.keplerP(0.27))], [X(40), Y(A.keplerP(40))]], BLUE, 2, [6, 4]);
        S.PLANETS.forEach(([n, au, d, ty]) => { plot.point(ctx, X(au), Y(A.keplerP(au)), 'circle', COL[ty], 6); plot.label(ctx, n, X(au) + 10, Y(A.keplerP(au)) + 16, { size: 11.5, weight: 700 }); });
        plot.point(ctx, X(a), Y(A.keplerP(a)), 'circle', GREEN, 9); plot.label(ctx, `test ${a} AU → ${A.keplerP(a).toFixed(2)} y`, X(a) - 14, Y(A.keplerP(a)) - 14, { size: 12.5, weight: 800, align: 'right', color: GREEN });
        calc.textContent = `P = √(a³) = √(${a}³) = √${(a ** 3).toFixed(2)} = ${A.keplerP(a).toFixed(3)} years · slope of log P vs log a = 3/2`; return;
      }
      if (fr.ph === 'form') {
        const k = fr.k, cx = 300, cy = 200;
        if (k === 0) { for (let q = 0; q < 70; q++) { const ang = q * 2.4, r = 30 + (q * 37) % 150; plot.point(ctx, cx + r * Math.cos(ang), cy + r * Math.sin(ang) * 0.9, 'circle', '#64748b', 3); } plot.arrow(ctx, cx + 170, cy, cx + 60, cy, BLUE, { w: 2 }); plot.arrow(ctx, cx - 170, cy, cx - 60, cy, BLUE, { w: 2 }); }
        else { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, 240, 50, 0, 0, 2 * Math.PI); ctx.fillStyle = VCS.rgba(AMBER, 0.12); ctx.fill(); ctx.restore(); plot.circle(ctx, cx, cy, k >= 2 ? 22 : 14, AMBER, { fill: k >= 2 ? '#fbbf24' : '#fcd34d', lw: 2 }); }
        if (k >= 1) { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, 120, 25, 0, 0, 2 * Math.PI); ctx.strokeStyle = CYAN; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.restore(); plot.label(ctx, 'frost line', cx + 125, cy - 18, { size: 11, color: CYAN }); }
        if (k >= 3) for (let q = 0; q < 24; q++) { const ang = q * 0.9, r = 40 + (q * 53) % 190; plot.point(ctx, cx + r * Math.cos(ang), cy + r * 0.2 * Math.sin(ang), 'circle', '#78716c', 2); }
        if (k >= 4) [[60, RED, 4], [80, RED, 5], [100, RED, 5]].forEach(([r, c, s]) => plot.point(ctx, cx + r, cy + 6, 'circle', c, s));
        if (k >= 5) [[160, AMBER, 13], [200, AMBER, 10], [228, CYAN, 7]].forEach(([r, c, s]) => plot.point(ctx, cx - r, cy - 4, 'circle', c, s));
        S.FORMATION.forEach(([n], q) => plot.label(ctx, `${q + 1}. ${n}`, 620, 60 + q * 42, { size: 13, weight: q === k ? 800 : 500, color: q === k ? BLUE : q < k ? th.text : th.muted }));
        calc.textContent = S.FORMATION[k][1]; return;
      }
      const k = fr.k, sizes = [44, 165, 60, 140, 0, 10], cols = ['#fbbf24', RED, '#f97316', RED, PURPLE, '#e2e8f0'];
      const r = sizes[k]; if (k === 4) { plot.circle(ctx, 260, 200, 170, PURPLE, { fill: VCS.rgba(PURPLE, 0.12), lw: 2 }); plot.circle(ctx, 260, 200, 10, '#94a3b8', { fill: '#e2e8f0', lw: 2 }); } else plot.circle(ctx, 260, 200, r, cols[k], { fill: VCS.rgba(cols[k], 0.75), lw: 2 });
      if (k === 1) [[0.39, 'Mercury'], [0.72, 'Venus'], [1, 'Earth']].forEach(([au, n], q) => { const x = 260 + au * 125; plot.point(ctx, x, 200, 'circle', BLUE, 4); plot.label(ctx, n, x, 214 + q * 14, { size: 10.5, align: 'center', color: '#fff' }); });
      S.FATE.forEach(([n], q) => plot.label(ctx, n, 520, 60 + q * 50, { size: 14, weight: q === k ? 800 : 500, color: q === k ? RED : q < k ? th.text : th.muted }));
      calc.textContent = S.FATE[k][1];
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'test planet distance a', 0.3, 40, 0.1, a, v => { a = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => `${v} AU`);
    return { frames: build(), render };
  });
})();
