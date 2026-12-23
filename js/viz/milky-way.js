/* VisualCS simulation — the Milky Way: Shapley's globular clusters centred on Sagittarius, an edge-on disk/bulge/halo, material arms winding up over time vs a density wave, flat vs Keplerian rotation curves with a radius slider and the dark fraction, and the orbit of S2 around Sgr A* (all from VCS.mway) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('milky-way', function (kit) {
    const W = VCS.mway, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Mapping and weighing our galaxy');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    let r = 20;
    const o = W.sunOrbit();
    function build() {
      const f = [{ s: 1, ph: 'gc', t: 'Globular clusters are centred on Sagittarius, not on the Sun', x: 'Shapley measured cluster distances with RR Lyrae and Cepheid variables. The clusters form a sphere whose centre lies about 8 kpc away — so the Sun is far from the middle.' },
        { s: 2, ph: 'edge', t: 'Edge-on: disk 50 kpc × 600 pc, bulge 2 kpc, halo', x: 'The disk holds young Population I stars, gas and dust; the bulge mixes populations; the halo holds old Population II stars and globular clusters.' }];
      [0, 100, 250, 500].forEach(t => f.push({ s: 4, ph: 'wind', tm: t, t: `If arms were material: after ${t} Myr the inner gas has made ${W.winding(t).toFixed(2)} extra turns`, x: t < 500 ? 'With a flat rotation curve, inner gas goes round in fewer years than outer gas, so a straight line of gas becomes a spiral that keeps winding tighter.' : 'After a few hundred million years such arms would be wound into a featureless disk. Real arms are density waves — patterns that gas passes through, like a traffic jam.' }));
      f.push({ s: 5, ph: 'rot', t: `Rotation at ${r} kpc: observed ${W.observed(r).toFixed(0)} km/s vs Keplerian ${W.keplerian(r).toFixed(0)} km/s`, x: `M(r) = v²r/G. Inside ${r} kpc the flat curve implies ${W.enclosed(r).toExponential(2)} M☉; light alone would predict ≈ ${W.enclosed(8).toExponential(1)} M☉. Move the slider.` });
      f.push({ s: 5, ph: 's2', t: `Star S2 weighs Sgr A*: M = a³/P² = ${(W.sgrA() / 1e6).toFixed(2)} million M☉`, x: 'S2 orbits the centre every 16 years on an ellipse about 1 000 AU across, reaching 5 000 km/s at closest approach. Only a black hole packs that much mass into so small a space.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">orbit ${o.P.toFixed(0)} Myr</span><span class="ht-pill b">r = ${r} kpc</span><span class="ht-pill g">dark ${(Math.max(0, W.darkFraction(r)) * 100).toFixed(0)}%</span>`;
      if (fr.ph === 'gc') {
        const cx = 560, cy = 200, sx = 260; ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, 340, 14, 0, 0, 2 * Math.PI); ctx.fillStyle = VCS.rgba(SLATE, 0.25); ctx.fill(); ctx.restore();
        for (let q = 0; q < 60; q++) { const a = q * 2.399, rr = 30 + (q * 61) % 160; plot.point(ctx, cx + rr * Math.cos(a), cy + rr * Math.sin(a) * 0.95, 'circle', AMBER, 4); }
        plot.point(ctx, cx, cy, 'circle', RED, 7); plot.label(ctx, 'centre (Sagittarius)', cx, cy - 22, { size: 12, weight: 800, align: 'center', color: RED });
        plot.point(ctx, sx, cy, 'circle', BLUE, 7); plot.label(ctx, 'Sun', sx, cy + 26, { size: 12, weight: 800, align: 'center', color: BLUE });
        plot.arrow(ctx, sx + 10, cy + 40, cx - 10, cy + 40, PURPLE, { w: 2 }); plot.label(ctx, '8 kpc ≈ 26 000 ly', (sx + cx) / 2, cy + 62, { size: 13, weight: 800, align: 'center', color: PURPLE });
        plot.label(ctx, 'dusty disk hides the centre in visible light', 80, 380, { size: 12, color: th.muted });
        calc.textContent = 'Globular clusters (amber) lie mostly in the halo above and below the dust, so they can be seen far away'; return;
      }
      if (fr.ph === 'edge') {
        const cx = 500, cy = 200; ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, 300, 170, 0, 0, 2 * Math.PI); ctx.fillStyle = VCS.rgba(PURPLE, 0.06); ctx.fill(); ctx.strokeStyle = VCS.rgba(PURPLE, 0.4); ctx.setLineDash([5, 4]); ctx.stroke(); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, 400, 10, 0, 0, 2 * Math.PI); ctx.fillStyle = VCS.rgba(BLUE, 0.4); ctx.fill(); ctx.beginPath(); ctx.ellipse(cx, cy, 30, 22, 0, 0, 2 * Math.PI); ctx.fillStyle = VCS.rgba(AMBER, 0.7); ctx.fill(); ctx.restore();
        for (let q = 0; q < 18; q++) { const a = q * 2.399, rr = 80 + (q * 41) % 200; plot.point(ctx, cx + rr * Math.cos(a) * 1.2, cy + rr * Math.sin(a) * 0.75, 'circle', AMBER, 3.5); }
        plot.point(ctx, cx - 160, cy, 'circle', '#facc15', 5); plot.label(ctx, 'Sun', cx - 160, cy + 24, { size: 11, weight: 700, align: 'center' });
        plot.label(ctx, 'disk 50 kpc × 600 pc (Population I)', cx + 140, cy + 34, { size: 12.5, weight: 700, color: BLUE }); plot.label(ctx, 'bulge 2 kpc', cx, cy - 32, { size: 12.5, weight: 700, align: 'center', color: AMBER }); plot.label(ctx, 'halo: Population II, globular clusters, dark matter', cx, 22, { size: 12.5, weight: 700, align: 'center', color: PURPLE });
        calc.textContent = '≈ 200 billion stars · barred spiral · Sun in the disk just outside the Orion arm'; return;
      }
      if (fr.ph === 'wind') {
        const cx = 330, cy = 200;
        plot.circle(ctx, cx, cy, 170, SLATE, { fill: VCS.rgba(SLATE, 0.06), lw: 1 });
        [0, Math.PI].forEach(a0 => { const pts = []; for (let rk = 1; rk <= 16; rk += 0.25) { const turns = fr.tm / W.sunOrbit(rk * 1000).P, a = a0 + turns * 2 * Math.PI; pts.push([cx + rk * 10.5 * Math.cos(a), cy + rk * 10.5 * Math.sin(a)]); } plot.line(ctx, pts, BLUE, 3); });
        plot.table(ctx, 580, 60, [['Radius', 'Period', `Turns in ${fr.tm} Myr`], ...[4, 8, 12].map(k => [`${k} kpc`, `${W.sunOrbit(k * 1000).P.toFixed(0)} Myr`, (fr.tm / W.sunOrbit(k * 1000).P).toFixed(2)])], { colW: [100, 110, 150], rowH: 38, head: true, size: 13 });
        calc.textContent = `extra turns (4 vs 8 kpc) = t × (1/P₄ − 1/P₈) = ${fr.tm} × (1/${W.sunOrbit(4000).P.toFixed(0)} − 1/${W.sunOrbit(8000).P.toFixed(0)}) = ${W.winding(fr.tm).toFixed(2)}`; return;
      }
      if (fr.ph === 'rot') {
        const X = k => 100 + k / 50 * 820, Y = v => 350 - v / 260 * 300;
        plot.line(ctx, [[100, 350], [920, 350]], th.axis, 1.5); plot.line(ctx, [[100, 350], [100, 40]], th.axis, 1.5);
        [0, 10, 20, 30, 40, 50].forEach(k => plot.label(ctx, `${k}`, X(k), 370, { size: 11, align: 'center', color: th.muted })); plot.label(ctx, 'radius (kpc)', 920, 392, { size: 12, align: 'right', color: th.muted });
        [0, 100, 200].forEach(v => plot.label(ctx, `${v}`, 92, Y(v) + 4, { size: 11, align: 'right', color: th.muted })); plot.label(ctx, 'v (km/s)', 110, 34, { size: 12, color: th.muted });
        const ob = [], kp = []; for (let k = 0.2; k <= 50; k += 0.2) { ob.push([X(k), Y(W.observed(k))]); kp.push([X(k), Y(W.keplerian(k))]); }
        plot.line(ctx, kp, AMBER, 2, [6, 4]); plot.line(ctx, ob, BLUE, 3);
        plot.label(ctx, 'observed (flat)', X(42), Y(220) - 10, { size: 12.5, weight: 800, color: BLUE }); plot.label(ctx, 'expected from visible matter (Keplerian)', X(26), Y(W.keplerian(30)) + 30, { size: 12.5, weight: 800, color: AMBER });
        plot.line(ctx, [[X(r), 350], [X(r), 50]], GREEN, 1.5, [3, 3]); plot.point(ctx, X(r), Y(W.observed(r)), 'circle', BLUE, 7); plot.point(ctx, X(r), Y(W.keplerian(r)), 'circle', AMBER, 7);
        plot.point(ctx, X(8), Y(220), 'circle', '#facc15', 6); plot.label(ctx, 'Sun', X(8), Y(220) - 12, { size: 11, weight: 700, align: 'center' });
        calc.textContent = `M(${r} kpc) = v²r/G = ${W.enclosed(r).toExponential(2)} M☉ · visible-matter estimate ≈ ${W.enclosed(Math.min(r, 8)).toExponential(2)} M☉ · dark fraction ${(Math.max(0, W.darkFraction(r)) * 100).toFixed(0)}%`; return;
      }
      const cx = 400, cy = 200, a = 220, e = 0.88, bb = a * Math.sqrt(1 - e * e), fx = cx + a * e;
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, a, bb, 0, 0, 2 * Math.PI); ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      plot.circle(ctx, fx, cy, 8, '#000', { fill: '#111827', lw: 2 }); plot.label(ctx, 'Sgr A*', fx + 14, cy - 10, { size: 13, weight: 800 });
      [0, 0.15, 0.35, 0.5, 0.65, 0.85, 0.95, 0.99].forEach(ph => { const E = ph * 2 * Math.PI; plot.point(ctx, cx + a * Math.cos(E), cy + bb * Math.sin(E), 'circle', RED, 4); });
      plot.label(ctx, 'S2: P ≈ 16 years, a ≈ 1 000 AU, up to 5 000 km/s at closest approach', 80, 380, { size: 12.5, weight: 700, color: RED });
      plot.table(ctx, 680, 60, [['Kepler III', ''], ['a', '1 000 AU'], ['P', '16 years'], ['M = a³/P²', `${(W.sgrA() / 1e6).toFixed(2)} × 10⁶ M☉`]], { colW: [120, 170], rowH: 34, head: true, size: 13, fill: r0 => (r0 === 3 ? VCS.rgba(GREEN, 0.15) : null) });
      calc.textContent = `M = 1 000³ / 16² = ${W.sgrA().toLocaleString('en')} M☉ (earlier estimate 3.7 × 10⁶; modern value ≈ 4.3 × 10⁶)`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'radius r', 2, 50, 1, r, v => { r = v; kit.setFrames(build(), true); }, v => `${v} kpc`);
    return { frames: build(), render };
  });
})();
