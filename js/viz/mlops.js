/* VisualCS simulation — MLOps: the maturity ladder (level 0 manual → level 1 automated training pipeline → level 2 CI/CD of pipelines) as a highlighted loop, a staged canary rollout (5% → 25% → 50% → 100%) with per-stage traffic split, errors, z-score against the rollback threshold and the promote / roll-back decision (sliders: new model error rate, z threshold), and a comparison of deployment strategies; from VCS.aml */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('mlops', function (kit) {
    const A = VCS.aml, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'MLOps');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let pNew = 0.07, zCrit = 2.33;
    const STEPS = [['Data + code', 0], ['CI tests', 2], ['Training pipeline', 1], ['Model registry', 1], ['CD: shadow → canary', 2], ['Serving', 0], ['Monitoring', 1], ['CT trigger', 1]];
    function build() {
      const f = [];
      [0, 1, 2].forEach(lv => f.push({ s: lv ? 1 : 0, lv, t: lv === 0 ? 'Level 0: data scientists train in notebooks and hand a model file to engineers; releases are rare and manual.' : lv === 1 ? 'Level 1: an automated training pipeline (with feature store, validation, registry) retrains continuously when data change or drift fires.' : 'Level 2: the pipelines themselves are built, tested and deployed by CI/CD, so many models iterate fast and safely.', x: 'Green steps are automated at this level.' }));
      const R = A.canary({ pNew, zCrit });
      R.log.forEach((l, k) => f.push({ s: l.fail ? 4 : 3, R, k, t: `Stage ${l.f * 100}%: new ${l.eN}/${l.nN} = ${(l.p1 * 100).toFixed(1)}%, old ${l.eO}/${l.nO} = ${(l.p0 * 100).toFixed(1)}%, z = ${l.z.toFixed(2)} ${l.fail ? `> ${zCrit} → ROLL BACK` : `≤ ${zCrit} → continue`}`, x: 'Two-proportion z-test on error rates at each stage.' }));
      f.push({ s: 4, R, k: R.log.length - 1, done: true, t: `Outcome: ${R.outcome}${R.outcome === 'rolled back' ? ` at ${R.at * 100}%; ${R.log.reduce((s, l) => s + l.nN, 0)} requests reached the new model` : ''}`, x: 'Bigger stages give more statistical power but expose more users.' });
      f.push({ s: 5, strat: true, t: 'Deployment strategies compared: traffic, risk and rollback.', x: 'Shadow for technical checks, canary for safe exposure, A/B for business impact, blue–green for instant switch-back.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.lv != null) {
        const cx = 500, cy = 210, R = 160;
        STEPS.forEach(([n, need], k) => { const a = -Math.PI / 2 + k / STEPS.length * 2 * Math.PI, x = cx + Math.cos(a) * R * 1.6, y = cy + Math.sin(a) * R, auto = fr.lv > 0 && fr.lv >= need, c = auto ? GREEN : th.muted; plot.label(ctx, n, x, y, { size: 14, weight: 800, align: 'center', color: c, bg: VCS.rgba(c, 0.14) }); const b = -Math.PI / 2 + (k + 1) / STEPS.length * 2 * Math.PI; plot.arrow(ctx, cx + Math.cos(a + 0.2) * R * 1.45, cy + Math.sin(a + 0.2) * R * 0.92, cx + Math.cos(b - 0.2) * R * 1.45, cy + Math.sin(b - 0.2) * R * 0.92, VCS.rgba(th.muted, 0.6), { w: 1.5 }); });
        plot.label(ctx, `Level ${fr.lv}`, cx, cy, { size: 26, weight: 800, align: 'center', color: PURPLE });
        head.innerHTML = `<span class="ht-pill">MATURITY</span><span class="ht-pill b">level ${fr.lv}</span><span class="ht-pill g">${fr.lv === 0 ? 'manual' : fr.lv === 1 ? 'CT' : 'CI/CD + CT'}</span>`;
      } else if (fr.R) {
        const L = fr.R.log, gw = 220, bx = 40;
        L.forEach((l, k) => { if (k > fr.k) return; const x = bx + k * gw, done = k < fr.k || fr.done, c = l.fail ? RED : GREEN;
          plot.label(ctx, `${l.f * 100}% canary`, x + 90, 40, { size: 15, weight: 800, align: 'center', color: PURPLE });
          const hN = l.nN / 2000 * 200, hO = l.nO / 2000 * 200; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.6); ctx.fillRect(x + 20, 260 - hO, 60, hO); ctx.fillStyle = VCS.rgba(AMBER, 0.7); ctx.fillRect(x + 100, 260 - hN, 60, hN); ctx.restore();
          plot.label(ctx, `old ${l.nO}`, x + 50, 278, { size: 11, align: 'center' }); plot.label(ctx, `new ${l.nN}`, x + 130, 278, { size: 11, align: 'center' });
          plot.label(ctx, `${(l.p0 * 100).toFixed(1)}%`, x + 50, 252 - hO, { size: 12, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, `${(l.p1 * 100).toFixed(1)}%`, x + 130, 252 - hN, { size: 12, weight: 800, align: 'center', color: AMBER });
          plot.label(ctx, `z = ${l.z.toFixed(2)}`, x + 90, 310, { size: 16, weight: 800, align: 'center', mono: true, color: c });
          plot.label(ctx, l.fail ? 'ROLL BACK' : 'continue', x + 90, 340, { size: 14, weight: 800, align: 'center', color: c, bg: VCS.rgba(c, 0.15) }); void done; });
        plot.label(ctx, `rollback if z > ${zCrit} · old model error 4.0% · new model true error ${(pNew * 100).toFixed(1)}%`, 40, 395, { size: 13, color: th.muted });
        if (fr.done) plot.label(ctx, fr.R.outcome.toUpperCase(), 960, 395, { size: 18, weight: 800, align: 'right', color: fr.R.outcome === 'rolled back' ? RED : GREEN });
        head.innerHTML = `<span class="ht-pill">CANARY</span><span class="ht-pill b">stage ${fr.k + 1}/${L.length}</span><span class="ht-pill g">z_crit ${zCrit}</span>`;
      } else if (fr.strat) {
        const rows = [['Strategy', 'Traffic to new model', 'Risk', 'Rollback'], ...A.STRATEGIES.map(s => [s.name, s.traffic, s.risk, s.rollback])];
        plot.table(ctx, 20, 20, rows, { colW: [130, 380, 250, 190], rowH: 46, head: true, size: 12 });
        head.innerHTML = '<span class="ht-pill">STRATEGIES</span><span class="ht-pill b">7 options</span><span class="ht-pill g">limit blast radius</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'new model error rate', 0.02, 0.1, 0.005, pNew, v => { pNew = Math.round(v * 1000) / 1000; kit.setFrames(build(), true); }, v => `${(v * 100).toFixed(1)}%`);
    kit.slider(ctrl, 'rollback threshold z', 1.64, 3.5, 0.01, zCrit, v => { zCrit = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    return { frames: build(), render };
  });
})();
