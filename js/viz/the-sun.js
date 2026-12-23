/* VisualCS simulation — the Sun: the p–p mass budget, a cut-away of interior and atmosphere layers, differential rotation shearing a line of sunspots, the 11/22-year cycle with polarity reversal, and main-sequence lifetime vs stellar mass with a mass slider (all from VCS.sun / VCS.astro) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('the-sun', function (kit) {
    const S = VCS.sun, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Our star from core to corona');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed';
    let M = 1;
    const d = S.defect(), b = S.budget();
    function build() {
      const f = [{ s: 1, ph: 'pp', t: '4 ¹H → ⁴He: 0.71% of the mass becomes energy', x: `Four hydrogen atoms weigh ${d.m4.toFixed(4)} u; a helium atom weighs 4.0026 u. The missing ${d.dm.toFixed(4)} u becomes ${d.MeV.toFixed(1)} MeV by E = mc².` },
        { s: 1, ph: 'budget', t: `Every second: ${(b.massLoss / 1e9).toFixed(2)} × 10⁹ kg to energy, ${(b.hydrogen / 1e9).toFixed(0)} million tonnes of hydrogen burned`, x: 'Dividing the luminosity by c² gives the mass lost each second. Because only 0.71% of the fuel’s mass is converted, the hydrogen burned is 140 times larger.' }];
      S.LAYERS.forEach(([n, a, z, T, p], k) => f.push({ s: k < 3 ? 2 : 3, ph: 'layer', k, t: `${n}: ${a} → ${z}, ${T}`, x: p + '.' }));
      [0, 10, 20, 30].forEach(t => f.push({ s: 5, ph: 'rot', tday: t, t: `Differential rotation after ${t} days`, x: t === 0 ? 'Start with a line of spots along one meridian. The equator turns in about 25 days, the poles in about 35.' : `The equator has gained ${S.lag(60, t).toFixed(0)}° on latitude 60° and ${S.lag(85, t).toFixed(0)}° on the near-polar zone. This shear winds up the magnetic field — the engine of the dynamo.` }));
      f.push({ s: 4, ph: 'cycle', t: '11-year sunspot cycle, 22-year magnetic cycle', x: 'Sunspot numbers peak every ~11 years. The leading-spot polarity in each hemisphere flips from one cycle to the next, so the magnetic pattern repeats only after 22 years.' });
      f.push({ s: 1, ph: 'mass', t: `A ${M} M☉ star: ${S.msLum(M).toFixed(M < 1 ? 3 : 1)} L☉, lifetime ≈ ${S.msLife(M).toFixed(S.msLife(M) < 1 ? 3 : 2)} Gyr`, x: 'Luminosity rises steeply with mass (L ∝ M^3.5), so heavy stars burn their fuel much faster: lifetime ∝ M/L ∝ M^-2.5. Move the slider.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">Δm ${(d.frac * 100).toFixed(2)}%</span><span class="ht-pill b">${(b.hydrogen / 1e9).toFixed(0)} Mt H/s</span><span class="ht-pill g">M = ${M} M☉</span>`;
      if (fr.ph === 'pp') {
        [0, 1, 2, 3].forEach(k => { plot.circle(ctx, 120 + (k % 2) * 70, 120 + Math.floor(k / 2) * 80, 26, RED, { fill: VCS.rgba(RED, 0.3), lw: 2 }); plot.label(ctx, '¹H', 120 + (k % 2) * 70, 126 + Math.floor(k / 2) * 80, { size: 13, weight: 800, align: 'center' }); });
        plot.label(ctx, `4 × 1.007825 = ${d.m4.toFixed(4)} u`, 155, 280, { size: 13, weight: 700, align: 'center' });
        plot.arrow(ctx, 260, 160, 400, 160, AMBER, { w: 3 }); plot.label(ctx, 'p–p chain', 330, 148, { size: 12, align: 'center', color: AMBER });
        plot.circle(ctx, 480, 160, 44, BLUE, { fill: VCS.rgba(BLUE, 0.25), lw: 2 }); plot.label(ctx, '⁴He', 480, 166, { size: 16, weight: 800, align: 'center' }); plot.label(ctx, '4.002603 u', 480, 240, { size: 13, weight: 700, align: 'center' });
        plot.label(ctx, '+ 2e⁺ + 2ν + γ', 600, 166, { size: 14, weight: 700, color: PURPLE });
        plot.table(ctx, 600, 230, [['Mass defect', `${d.dm.toFixed(4)} u`], ['Fraction', `${(d.frac * 100).toFixed(2)}%`], ['Energy', `${d.MeV.toFixed(1)} MeV`]], { colW: [160, 150], rowH: 34, size: 13, fill: r => (r === 2 ? VCS.rgba(AMBER, 0.15) : null) });
        calc.textContent = `Δm = ${d.m4.toFixed(4)} − 4.0026 = ${d.dm.toFixed(4)} u → E = Δm c² = ${d.dm.toFixed(4)} × 931.5 MeV = ${d.MeV.toFixed(2)} MeV`; return;
      }
      if (fr.ph === 'budget') {
        const rows = [['Luminosity L', '3.828 × 10²⁶ W', 1], ['Mass → energy, L/c²', `${b.massLoss.toExponential(2)} kg/s`, 0.15], ['Hydrogen burned', `${b.hydrogen.toExponential(2)} kg/s`, 1], ['Neutrinos', `${b.nu.toExponential(2)} /s`, 0.6], ['Neutrino flux at Earth', `${b.flux.toExponential(2)} /cm²/s`, 0.5], ['Lifetime (10% of mass)', `${(b.life / 1e9).toFixed(1)} billion years`, 0.8]];
        rows.forEach(([n, v, w], k) => { const y = 40 + k * 56; ctx.save(); ctx.fillStyle = VCS.rgba([AMBER, RED, BLUE, PURPLE, PURPLE, GREEN][k], 0.18); ctx.fillRect(320, y, 600 * w, 40); ctx.restore(); plot.label(ctx, n, 300, y + 26, { size: 13, weight: 700, align: 'right' }); plot.label(ctx, v, 334, y + 26, { size: 13.5, weight: 800 }); });
        calc.textContent = `ṁ = L/c² = ${b.massLoss.toExponential(3)} kg/s · ÷ ${d.frac.toFixed(5)} = ${b.hydrogen.toExponential(3)} kg/s of hydrogen`; return;
      }
      if (fr.ph === 'layer') {
        const cx = 280, cy = 200, R = 150;
        const rings = [[R + 45, VCS.rgba(GREEN, 0.14)], [R + 16, VCS.rgba(PURPLE, 0.3)], [R + 6, VCS.rgba(AMBER, 0.75)], [R, VCS.rgba('#f97316', 0.5)], [R * 0.71, '#fde68a'], [R * 0.25, VCS.rgba(RED, 0.85)]];
        rings.forEach(([r, c]) => { ctx.save(); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, Math.PI * 0.5, Math.PI * 1.5); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.restore(); });
        const rr = [R * 0.12, R * 0.48, R * 0.86, R + 3, R + 11, R + 32][fr.k];
        plot.arrow(ctx, 520, 60 + fr.k * 50, cx - rr * 0.2, cy - rr * 0.98 + 2, th.text, { w: 1.5 });
        S.LAYERS.forEach(([n, a, z, T], k) => plot.label(ctx, `${n} · ${T}`, 530, 64 + k * 50, { size: 13, weight: k === fr.k ? 800 : 500, color: k === fr.k ? RED : k < fr.k ? th.text : th.muted }));
        plot.label(ctx, '0.25 R☉', cx + 6, cy - R * 0.25 + 14, { size: 10.5, color: th.muted }); plot.label(ctx, '0.71 R☉', cx + 6, cy - R * 0.71 + 14, { size: 10.5, color: th.muted });
        calc.textContent = `${S.LAYERS[fr.k][0]}: ${S.LAYERS[fr.k][4]}`; return;
      }
      if (fr.ph === 'rot') {
        const cx = 300, cy = 200, R = 160;
        plot.circle(ctx, cx, cy, R, AMBER, { fill: VCS.rgba('#fbbf24', 0.35), lw: 2 });
        [-60, -30, 0, 30, 60].forEach(l => { const y = cy - R * Math.sin(l * Math.PI / 180), w = R * Math.cos(l * Math.PI / 180); plot.line(ctx, [[cx - w, y], [cx + w, y]], VCS.rgba(AMBER, 0.6), 1, [3, 3]); });
        for (let l = -80; l <= 80; l += 10) { const lon = Math.max(-Math.PI / 2, Math.PI / 4 - S.lag(Math.abs(l), fr.tday) * Math.PI / 180), x = cx + R * Math.cos(l * Math.PI / 180) * Math.sin(lon), y = cy - R * Math.sin(l * Math.PI / 180); plot.point(ctx, x, y, 'circle', '#1f2937', 4); }
        plot.table(ctx, 560, 60, [['Latitude', 'Period (d)', `Lag after ${fr.tday} d`], ...[0, 30, 60, 85].map(l => [`${l}°`, S.rotPeriod(l).toFixed(1), `${S.lag(l, fr.tday).toFixed(0)}°`])], { colW: [100, 110, 150], rowH: 38, head: true, size: 13 });
        calc.textContent = `P(φ) = 25 + 10 sin²φ days · the equator gains 360 t (1/25 − 1/P) degrees`; return;
      }
      if (fr.ph === 'cycle') {
        const X = y => 80 + (y - 1996) / 44 * 860, Y = n => 300 - n * 1.3;
        plot.line(ctx, [[80, 300], [940, 300]], th.axis, 1.5);
        const pts = []; for (let y = 1996; y <= 2040; y += 0.1) { const ph = ((y - 1996) % 11) / 11; pts.push([X(y), Y(180 * Math.pow(Math.sin(Math.PI * ph), 2))]); } plot.line(ctx, pts, AMBER, 2.5);
        [1996, 2007, 2018, 2029, 2040].forEach(y => plot.label(ctx, String(y), X(y), 322, { size: 11, align: 'center', color: th.muted }));
        [0, 1, 2, 3].forEach(k => { const xm = X(1996 + 11 * k + 5.5), n = k % 2 === 0; plot.label(ctx, n ? 'N: + −' : 'N: − +', xm, 350, { size: 12.5, weight: 800, align: 'center', color: n ? BLUE : RED }); plot.label(ctx, n ? 'S: − +' : 'S: + −', xm, 372, { size: 12.5, weight: 800, align: 'center', color: n ? RED : BLUE }); });
        ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.08); ctx.fillRect(X(1996), 40, X(2018) - X(1996), 260); ctx.restore(); plot.label(ctx, '22-year magnetic cycle', X(2007), 60, { size: 13, weight: 800, align: 'center', color: PURPLE });
        plot.label(ctx, 'sunspot number (schematic)', 90, 30, { size: 12, color: th.muted });
        calc.textContent = 'Leading-spot polarity flips every 11 years → the same magnetic pattern repeats after 2 × 11 = 22 years'; return;
      }
      const X = m => 120 + Math.log10(m / 0.3) / Math.log10(10 / 0.3) * 780, Y = t => 340 - (Math.log10(t) + 2) / 5 * 300;
      plot.line(ctx, [[120, 340], [900, 340]], th.axis, 1.5); plot.line(ctx, [[120, 340], [120, 40]], th.axis, 1.5);
      [0.3, 1, 3, 10].forEach(m => plot.label(ctx, `${m} M☉`, X(m), 362, { size: 11, align: 'center', color: th.muted }));
      [0.01, 0.1, 1, 10, 100].forEach(t => plot.label(ctx, `${t} Gyr`, 112, Y(t) + 4, { size: 11, align: 'right', color: th.muted }));
      const pts = []; for (let m = 0.3; m <= 10; m *= 1.05) pts.push([X(m), Y(S.msLife(m))]); plot.line(ctx, pts, BLUE, 2.5);
      plot.point(ctx, X(1), Y(10), 'circle', AMBER, 8); plot.label(ctx, 'Sun: 10 Gyr', X(1) + 12, Y(10) - 6, { size: 12, weight: 700, color: AMBER });
      plot.point(ctx, X(M), Y(S.msLife(M)), 'circle', RED, 9); plot.label(ctx, `${M} M☉ → ${S.msLife(M).toFixed(S.msLife(M) < 1 ? 3 : 2)} Gyr`, X(M) + 12, Y(S.msLife(M)) + 22, { size: 13, weight: 800, color: RED });
      calc.textContent = `L ∝ M^3.5 = ${S.msLum(M).toFixed(2)} L☉ · t = 10 Gyr × M^-2.5 = ${S.msLife(M).toFixed(3)} Gyr`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'star mass M', 0.5, 10, 0.1, M, v => { M = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => `${v} M☉`);
    return { frames: build(), render };
  });
})();
