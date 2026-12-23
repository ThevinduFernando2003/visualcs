/* VisualCS simulation — cosmology and life: the cosmic timeline, the CMB blackbody, time dilation vs speed, look-back time to familiar objects, the evolution timeline, and the Drake equation with a civilisation-lifetime slider (all from VCS.cosmo / VCS.astro) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cosmology-life', function (kit) {
    const Cc = VCS.cosmo, A = VCS.astro, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'From the Big Bang to the search for life');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    let lgL = 4;
    const L = () => Math.round(Math.pow(10, lgL));
    const N = () => Cc.drake({ ...Cc.DRAKE.optimistic, L: L() });
    function build() {
      const f = [];
      Cc.TIMELINE.forEach(([t, e], k) => f.push({ s: k < 4 ? 1 : 3, ph: 'time', k, t: `t = ${t}: ${e}`, x: k < 3 ? 'In the first minutes the universe was hotter than a star’s core; only hydrogen, helium and a trace of lithium formed.' : k < 6 ? 'Heavier elements had to wait for stars: fusion made carbon, oxygen and iron, and supernovae scattered them.' : 'Our solar system formed from gas already enriched by earlier generations of stars.' }));
      f.push({ s: 1, ph: 'cmb', t: `The CMB: a 2.725 K blackbody peaking at ${(Cc.cmbPeak() * 1000).toFixed(2)} mm`, x: 'Released at 380 000 years when the universe cooled to ≈ 3 000 K and became transparent, then stretched about 1 100 times by expansion. It arrives equally from every direction — evidence of isotropy.' });
      f.push({ s: 2, ph: 'dil', t: 'Special relativity: moving clocks run slow by γ', x: 'The speed of light is the same for everyone, so time must stretch: γ = 1/√(1 − v²/c²). At 0.8c, ten years at home pass as six years on the ship.' });
      f.push({ s: 3, ph: 'look', t: 'Looking far is looking back in time', x: 'An alien 70 million light years away sees Earth as it was 70 million years ago — dinosaurs and all.' });
      f.push({ s: 4, ph: 'evo', t: 'Life: slow Darwinian evolution, then fast external transmission', x: 'Life appeared within ≈ 500 Myr of Earth cooling, but it took 2.5 Gyr to become multicellular. Writing now accumulates knowledge far faster than DNA changes (≈ 1 bit/year).' });
      f.push({ s: 5, ph: 'drake', t: `Drake equation: L = ${L().toLocaleString('en')} years → N = ${+N().toPrecision(3)}`, x: `With the optimistic factors (R* 10, fp 0.5, ne 2, fl 1, fi 0.01, fc 0.01), N = 0.001 L. Shorter-lived civilisations are rarer and farther apart. Move the slider.`, end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">age 13.8 Gyr</span><span class="ht-pill b">CMB 2.725 K</span><span class="ht-pill g">N = ${+N().toPrecision(3)}</span>`;
      if (fr.ph === 'time') {
        const lgs = [-36, 0, 2.26, 13.08, 15.8, 16.8, 17.46, 17.64], X = lg => 80 + (lg + 36) / 54 * 840;
        plot.line(ctx, [[80, 200], [920, 200]], th.axis, 2);
        const LP = [[X(lgs[0]), 170], [X(lgs[1]), 236], [X(lgs[2]), 170], [X(lgs[3]) - 40, 236], [700, 130], [790, 280], [870, 130], [945, 280]];
        Cc.TIMELINE.forEach(([t, e], k) => { const x = X(lgs[k]), on = k === fr.k, [lx, ly] = LP[k]; if (k >= 4) plot.line(ctx, [[x, 200], [lx, ly + (ly < 200 ? 6 : -14)]], th.muted, 1, [2, 3]); plot.point(ctx, x, 200, 'circle', on ? RED : k < fr.k ? BLUE : SLATE, on ? 9 : 6); plot.label(ctx, t, lx, ly, { size: on ? 13 : 11.5, weight: on ? 800 : 600, align: 'center', color: on ? RED : th.text }); });
        plot.label(ctx, 'seconds after the Big Bang (log scale): 10⁻³⁶ → 4 × 10¹⁷', 500, 300, { size: 12, align: 'center', color: th.muted });
        plot.label(ctx, Cc.TIMELINE[fr.k][1], 500, 80, { size: 15, weight: 800, align: 'center', color: RED });
        calc.textContent = `${Cc.TIMELINE[fr.k][0]} — ${Cc.TIMELINE[fr.k][1]}`; return;
      }
      if (fr.ph === 'cmb') {
        const X = mm => 100 + mm / 5 * 820, pl = mm => { const l = mm * 1e-3; return 1 / (l ** 5 * (Math.exp(0.014388 / (l * 2.725)) - 1)); }, pk = pl(Cc.cmbPeak() * 1000);
        plot.line(ctx, [[100, 350], [920, 350]], th.axis, 1.5); [0, 1, 2, 3, 4, 5].forEach(v => plot.label(ctx, `${v} mm`, X(v), 372, { size: 11, align: 'center', color: th.muted }));
        const pts = []; for (let mm = 0.12; mm <= 5; mm += 0.02) pts.push([X(mm), 350 - pl(mm) / pk * 280]); plot.line(ctx, pts, AMBER, 3);
        [0.5, 1, 1.5, 2.5, 3.5].forEach((mm, k) => plot.point(ctx, X(mm) + 2, 350 - pl(mm) / pk * 280 + (k % 2 ? -2 : 2), 'circle', BLUE, 5));
        const xp = X(Cc.cmbPeak() * 1000); plot.line(ctx, [[xp, 350], [xp, 70]], RED, 1.5, [5, 4]); plot.label(ctx, `peak ${(Cc.cmbPeak() * 1000).toFixed(2)} mm`, xp + 8, 80, { size: 13, weight: 800, color: RED });
        plot.label(ctx, 'blue dots: measurements (schematic) lie on a perfect 2.725 K blackbody', 520, 200, { size: 12.5, color: th.muted });
        calc.textContent = `λmax = 2.898 × 10⁻³ / 2.725 = ${(Cc.cmbPeak() * 1000).toFixed(3)} mm · at release T = 2.725 × (1 + 1 100) ≈ ${Cc.tempAt(1100).toFixed(0)} K`; return;
      }
      if (fr.ph === 'dil') {
        const X = b => 100 + b * 800, Y = g => 350 - (g - 1) / 6 * 290;
        plot.line(ctx, [[100, 350], [900, 350]], th.axis, 1.5); plot.line(ctx, [[100, 350], [100, 50]], th.axis, 1.5);
        [0, 0.2, 0.4, 0.6, 0.8, 1].forEach(b => plot.label(ctx, `${b}c`, X(b), 372, { size: 11, align: 'center', color: th.muted })); [1, 3, 5, 7].forEach(g => plot.label(ctx, `${g}`, 92, Y(g) + 4, { size: 11, align: 'right', color: th.muted })); plot.label(ctx, 'γ', 110, 46, { size: 13, weight: 800, color: th.muted });
        const pts = []; for (let b = 0; b <= 0.99; b += 0.005) pts.push([X(b), Y(A.gamma(b))]); plot.line(ctx, pts, PURPLE, 3);
        [[0.6, 1.25], [0.8, 5 / 3], [0.95, A.gamma(0.95)]].forEach(([b, g]) => { plot.point(ctx, X(b), Y(g), 'circle', RED, 6); plot.label(ctx, `${b}c: γ = ${g.toFixed(2)} → 10 y = ${(10 / g).toFixed(1)} y`, X(b) - 12, Y(g) - 10, { size: 12, weight: 700, align: 'right', color: RED }); });
        calc.textContent = `γ = 1/√(1 − v²/c²) · at 0.8c: γ = ${Cc.dilation(0.8, 10).gamma.toFixed(3)}, 10 home years = ${Cc.dilation(0.8, 10).moving.toFixed(1)} ship years`; return;
      }
      if (fr.ph === 'look') {
        const rows = [['Object', 'Distance', 'We see it as it was'], ['Moon', '1.3 light seconds', '1.3 s ago'], ['Sun', '8.3 light minutes', '8.3 min ago'], ['Proxima Centauri', '4.2 ly', '4.2 years ago'], ['Galactic centre', '26 000 ly', 'before farming began'], ['Andromeda', '2.5 million ly', 'when early humans lived'], ['Alien looking at Earth', '70 million ly', 'dinosaurs (70 Myr ago)'], ['CMB', '≈ 13.8 billion years of travel', '380 000 years after the Big Bang']];
        plot.table(ctx, 60, 20, rows, { colW: [240, 270, 370], rowH: 42, head: true, size: 13, fill: r => (r === 6 ? VCS.rgba(GREEN, 0.15) : null) });
        calc.textContent = 'look-back time = distance in light years (for nearby objects) · 70 million ly → 70 million years ago'; return;
      }
      if (fr.ph === 'evo') {
        const X = gyr => 80 + (4.6 - gyr) / 4.6 * 840;
        plot.line(ctx, [[80, 200], [920, 200]], th.axis, 2); [4.6, 3.5, 2.5, 1.5, 0.5, 0].forEach(g => plot.label(ctx, `${g} Gyr ago`, X(g), 226, { size: 11, align: 'center', color: th.muted }));
        [[4.6, 4.0, SLATE, 'Earth forms, cools'], [3.5, 1.0, GREEN, 'single cells (2.5 Gyr)'], [1.0, 0.1, BLUE, 'multicellular → mammals'], [0.1, 0, RED, 'mammals → us']].forEach(([a, b, c, n], k) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.35); ctx.fillRect(X(a), 160 - k * 8, X(b) - X(a), 30); ctx.restore(); plot.label(ctx, n, X(a) + 4, 150 - k * 30, { size: 12.5, weight: 700, color: c }); });
        plot.point(ctx, X(0.065), 200, 'circle', AMBER, 7); plot.label(ctx, 'impact 65 Myr ago', X(0.065) - 8, 260, { size: 11.5, align: 'right', color: AMBER });
        const d = Cc.dna(); plot.label(ctx, `DNA: 3 × 10⁹ bases (${d.raw.toExponential(0)} raw bits), ≈ 10⁸ useful bits (${d.pct.toFixed(1)}%) · evolution ≈ 1 bit/year · writing: knowledge doubles every 10–20 years`, 500, 320, { size: 12.5, align: 'center' });
        calc.textContent = 'Darwinian phase ≈ 3.5 Gyr → external transmission phase (last ≈ 10 000 years) → self-designed evolution?'; return;
      }
      const terms = [['R*', 10], ['fp', 0.5], ['ne', 2], ['fl', 1], ['fi', 0.01], ['fc', 0.01], ['L', L()]];
      let run = 1; terms.forEach(([n, v], k) => { run *= v; const x = 60 + k * 128; ctx.save(); ctx.fillStyle = VCS.rgba(k === 6 ? RED : BLUE, 0.14); ctx.fillRect(x, 60, 112, 80); ctx.restore(); plot.label(ctx, n, x + 56, 90, { size: 15, weight: 800, align: 'center' }); plot.label(ctx, v.toLocaleString('en'), x + 56, 120, { size: 13, align: 'center' }); plot.label(ctx, `→ ${+run.toPrecision(3)}`, x + 56, 165, { size: 11.5, align: 'center', color: th.muted }); });
      plot.label(ctx, `N = ${+N().toPrecision(3)} communicating civilisations`, 500, 230, { size: 20, weight: 800, align: 'center', color: N() >= 1 ? GREEN : RED });
      plot.label(ctx, N() >= 1 ? `typical separation ≈ ${Math.round(Cc.separation(N())).toLocaleString('en')} light years — a reply takes ${Math.round(2 * Cc.separation(N())).toLocaleString('en')} years` : 'fewer than one: probably just us right now', 500, 270, { size: 13.5, weight: 700, align: 'center' });
      plot.label(ctx, `pessimistic set (fi 0.001, L 500): N = ${Cc.drake(Cc.DRAKE.pessimistic)} · SETI water hole 1.42–1.66 GHz`, 500, 320, { size: 12.5, align: 'center', color: th.muted });
      calc.textContent = `N = 10 × 0.5 × 2 × 1 × 0.01 × 0.01 × ${L().toLocaleString('en')} = ${+N().toPrecision(4)}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'civilisation lifetime L (log)', 2, 7, 0.1, lgL, v => { lgL = v; kit.setFrames(build(), true); }, v => `${Math.round(Math.pow(10, v)).toLocaleString('en')} y`);
    return { frames: build(), render };
  });
})();
