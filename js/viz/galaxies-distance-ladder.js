/* VisualCS simulation — galaxies and the distance ladder: Hubble's tuning fork, a Cepheid light curve with the period–luminosity relation, the ladder rungs on a log distance axis with a galaxy-distance slider, and Hubble's law with redshift for the chosen distance (all from VCS.galax / VCS.astro) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('galaxies-distance-ladder', function (kit) {
    const G = VCS.galax, A = VCS.astro, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Galaxy types and the distance ladder');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    const COLS = [BLUE, SLATE, AMBER, RED, PURPLE, GREEN];
    let lgd = 1; // log10 of distance in Mpc
    const dMpc = () => Math.round(Math.pow(10, lgd) * 100) / 100;
    function build() {
      const d = dMpc(), v = G.recession(d), f = [{ s: 1, ph: 'fork', t: 'Hubble’s tuning fork: E0–E7 → S0 → Sa–Sc / SBa–SBc', x: 'Ellipticals are graded by flatness, n = 10(1 − b/a). Spirals are graded by bulge size and how tightly the arms wind; barred spirals have a bar through the nucleus. Irregulars sit apart.' },
        { s: 3, ph: 'ceph', t: 'A Cepheid’s period reveals its luminosity', x: 'Longer-period Cepheids are more luminous. Measure the period from the light curve, read M from the relation, compare with the apparent magnitude m, and the distance follows from m − M = 5 log(d/10).' }];
      f.push({ s: 3, ph: 'ladder', t: `A galaxy at ${d} Mpc: reachable by ${G.methodsFor(d * 1e6).join(', ')}`, x: 'Each method works only out to a certain distance, so each rung is calibrated using the one below where they overlap. Move the slider to drag the galaxy outward.' });
      f.push({ s: 4, ph: 'hubble', t: `Hubble’s law: v = 71 × ${d} = ${v.toFixed(0)} km/s, z = ${G.zLinear(v).toFixed(4)}`, x: 'Galaxies recede at speeds proportional to their distance because space itself is expanding. The slope is H₀; its inverse, about 13.8 billion years, estimates the age of the universe.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), d = dMpc(), v = G.recession(d);
      head.innerHTML = `<span class="ht-pill">d = ${d} Mpc</span><span class="ht-pill b">v = ${v.toFixed(0)} km/s</span><span class="ht-pill g">z = ${G.zLinear(v).toFixed(4)}</span>`;
      if (fr.ph === 'fork') {
        const E = [0, 3, 7]; E.forEach((n, k) => { const x = 90 + k * 110, b = 34 * (1 - n / 10); ctx.save(); ctx.beginPath(); ctx.ellipse(x, 200, 34, b, 0, 0, 2 * Math.PI); ctx.fillStyle = VCS.rgba(AMBER, 0.55); ctx.fill(); ctx.restore(); plot.label(ctx, 'E' + n, x, 262, { size: 13, weight: 800, align: 'center' }); });
        ctx.save(); ctx.beginPath(); ctx.ellipse(420, 200, 40, 12, 0, 0, 2 * Math.PI); ctx.fillStyle = VCS.rgba(SLATE, 0.5); ctx.fill(); ctx.restore(); plot.label(ctx, 'S0', 420, 262, { size: 13, weight: 800, align: 'center' });
        plot.line(ctx, [[470, 200], [520, 200]], th.axis, 2); plot.line(ctx, [[520, 200], [560, 110]], th.axis, 2); plot.line(ctx, [[520, 200], [560, 300]], th.axis, 2);
        const spiral = (cx, cy, bulge, wind, bar, col) => { plot.circle(ctx, cx, cy, bulge, col, { fill: VCS.rgba(col, 0.7), lw: 1 }); if (bar) plot.line(ctx, [[cx - 22, cy], [cx + 22, cy]], col, 6); [0, Math.PI].forEach(a0 => { const pts = []; for (let t = 0; t < 2.6; t += 0.1) { const r = (bar ? 22 : bulge) + t * 12 * wind; pts.push([cx + r * Math.cos(a0 + t), cy + r * Math.sin(a0 + t) * 0.8]); } plot.line(ctx, pts, col, 3); }); };
        ['a', 'b', 'c'].forEach((s0, k) => { spiral(620 + k * 130, 110, 16 - k * 5, 1 + k * 0.5, false, BLUE); plot.label(ctx, 'S' + s0, 620 + k * 130, 176, { size: 13, weight: 800, align: 'center' }); spiral(620 + k * 130, 300, 12 - k * 3, 1 + k * 0.5, true, PURPLE); plot.label(ctx, 'SB' + s0, 620 + k * 130, 370, { size: 13, weight: 800, align: 'center' }); });
        plot.label(ctx, 'ellipticals ≈ 20%', 200, 110, { size: 13, weight: 800, align: 'center', color: AMBER }); plot.label(ctx, 'spirals + barred ≈ 77% · irregulars ≈ 3%', 760, 30, { size: 13, weight: 800, align: 'center', color: BLUE });
        calc.textContent = `Ellipticity class n = 10(1 − b/a): a galaxy with axes 10 × 4 is ${G.eClass(10, 4)}`; return;
      }
      if (fr.ph === 'ceph') {
        const X0 = 60, W = 420; plot.line(ctx, [[X0, 340], [X0 + W, 340]], th.axis, 1.5); plot.line(ctx, [[X0, 340], [X0, 60]], th.axis, 1.5);
        const pts = []; for (let t = 0; t <= 3; t += 0.01) { const ph = t % 1, b = ph < 0.25 ? ph / 0.25 : 1 - (ph - 0.25) / 0.75; pts.push([X0 + t / 3 * W, 300 - b * 200]); } plot.line(ctx, pts, AMBER, 2.5);
        plot.label(ctx, 'brightness', X0 + 6, 54, { size: 12, color: th.muted }); plot.label(ctx, 'time (three periods)', X0 + W, 362, { size: 12, align: 'right', color: th.muted });
        plot.arrow(ctx, X0 + W / 3 * 0.25, 80, X0 + W / 3 * 1.25, 80, RED, { w: 2 }); plot.label(ctx, 'period P', X0 + W / 3 * 0.75, 72, { size: 12, weight: 800, align: 'center', color: RED });
        const X = P => 580 + Math.log10(P) / 2 * 360, Y = M => 60 + (M + 8) / 6 * 280;
        plot.line(ctx, [[580, 340], [940, 340]], th.axis, 1.5); plot.line(ctx, [[580, 340], [580, 60]], th.axis, 1.5);
        [1, 3, 10, 30, 100].forEach(P => plot.label(ctx, `${P} d`, X(P), 360, { size: 11, align: 'center', color: th.muted })); [-7, -5, -3].forEach(M => plot.label(ctx, `${M}`, 572, Y(M) + 4, { size: 11, align: 'right', color: th.muted }));
        plot.line(ctx, [[X(1), Y(G.cepheidM(1))], [X(100), Y(G.cepheidM(100))]], BLUE, 2.5); plot.point(ctx, X(30), Y(G.cepheidM(30)), 'circle', RED, 7); plot.label(ctx, `P = 30 d → M = ${G.cepheidM(30).toFixed(2)}`, X(30) - 10, Y(G.cepheidM(30)) + 26, { size: 12.5, weight: 800, align: 'right', color: RED });
        plot.label(ctx, 'absolute magnitude M (brighter up)', 590, 52, { size: 12, color: th.muted });
        const dd = G.candle(25, G.cepheidM(30)); calc.textContent = `M = −2.43(log 30 − 1) − 4.05 = ${G.cepheidM(30).toFixed(2)} · m = 25.0 → d = 10 × 10^((m − M)/5) = ${(dd / 1e6).toFixed(2)} Mpc`; return;
      }
      if (fr.ph === 'ladder') {
        const X = lg => 80 + (lg - 1) / 9.2 * 860;
        plot.line(ctx, [[80, 350], [940, 350]], th.axis, 1.5);
        [[1, '10 pc'], [3, '1 kpc'], [6, '1 Mpc'], [9, '1 Gpc'], [10, '10 Gpc']].forEach(([lg, s]) => { plot.line(ctx, [[X(lg), 345], [X(lg), 355]], th.axis, 1.5); plot.label(ctx, s, X(lg), 374, { size: 11, align: 'center', color: th.muted }); });
        G.LADDER.forEach(([n, reach], k) => { const y = 40 + k * 48, x1 = X(Math.log10(reach)), x0 = X(k === 0 ? 0.5 : Math.log10(G.LADDER[k - 1][1]) - 1), ok = reach >= d * 1e6; ctx.save(); ctx.fillStyle = VCS.rgba(COLS[k], ok ? 0.55 : 0.18); ctx.fillRect(Math.max(80, x0), y, x1 - Math.max(80, x0), 34); ctx.restore(); plot.label(ctx, n, Math.max(86, x0 + 6), y + 22, { size: 12.5, weight: 800, color: ok ? '#fff' : th.text }); });
        const gx = X(Math.log10(d * 1e6)); plot.line(ctx, [[gx, 30], [gx, 350]], RED, 2, [5, 4]); plot.label(ctx, `galaxy at ${d} Mpc`, Math.min(gx + 6, 820), 24, { size: 12.5, weight: 800, color: RED });
        calc.textContent = `Methods reaching ${d} Mpc: ${G.methodsFor(d * 1e6).join(' · ')}`; return;
      }
      const X = m => 100 + m / 1000 * 820, Y = vv => 350 - vv / 75000 * 300;
      plot.line(ctx, [[100, 350], [920, 350]], th.axis, 1.5); plot.line(ctx, [[100, 350], [100, 40]], th.axis, 1.5);
      [0, 250, 500, 750, 1000].forEach(m => plot.label(ctx, `${m}`, X(m), 370, { size: 11, align: 'center', color: th.muted })); plot.label(ctx, 'distance (Mpc)', 920, 392, { size: 12, align: 'right', color: th.muted });
      [0, 25000, 50000, 75000].forEach(vv => plot.label(ctx, vv.toLocaleString('en'), 92, Y(vv) + 4, { size: 11, align: 'right', color: th.muted })); plot.label(ctx, 'v (km/s)', 110, 34, { size: 12, color: th.muted });
      plot.line(ctx, [[X(0), Y(0)], [X(1000), Y(71000)]], BLUE, 2.5);
      [[16, 1100], [90, 6900], [180, 12400], [300, 21800], [450, 31000], [600, 43500], [780, 54500], [900, 65000]].forEach(([m, vv]) => plot.point(ctx, X(m), Y(vv), 'circle', SLATE, 4));
      const dc = Math.min(d, 1000); plot.point(ctx, X(dc), Y(G.recession(dc)), 'circle', RED, 8); plot.label(ctx, `${d} Mpc → ${v.toFixed(0)} km/s`, X(dc) + 12, Y(G.recession(dc)) + 20, { size: 13, weight: 800, color: RED });
      const z2 = G.fromZ(0.2); plot.label(ctx, `z = 0.20 → ${z2.v.toFixed(0)} km/s → ${z2.d.toFixed(0)} Mpc`, 140, 70, { size: 12.5, weight: 700, color: PURPLE }); plot.label(ctx, `slope H₀ = 71 km/s/Mpc → 1/H₀ = ${A.hubbleTime(71).toFixed(2)} Gyr`, 140, 94, { size: 12.5, weight: 700, color: BLUE });
      calc.textContent = `v = H₀d = 71 × ${d} = ${v.toFixed(0)} km/s · z ≈ v/c = ${G.zLinear(v).toFixed(4)} · λ(Hα) = 656.3 × (1 + z) = ${(656.3 * (1 + G.zLinear(v))).toFixed(1)} nm`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'galaxy distance (log scale)', -1, 3.3, 0.05, lgd, v => { lgd = v; kit.setFrames(build(), true); }, v => `${(Math.round(Math.pow(10, v) * 100) / 100)} Mpc`);
    return { frames: build(), render };
  });
})();
