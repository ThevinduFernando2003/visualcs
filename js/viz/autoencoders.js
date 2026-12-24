/* VisualCS simulation — linear autoencoder 2 → 1 → 2: correlated points with their reconstructions on the decoder line, training snapshots with loss falling to the PCA limit λ₂ and the line rotating onto PC1, then anomaly scores — a movable test point (sliders: along / across the main axis) with its reconstruction error against the training error distribution; from VCS.aml */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('autoencoders', function (kit) {
    const A = VCS.aml, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Autoencoder');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    const X = A.corrData(), AE = A.linearAE(X), errs = X.map(AE.err), avg = errs.reduce((s, v) => s + v, 0) / errs.length, thr = errs.slice().sort((a, b) => a - b)[Math.floor(0.95 * errs.length)];
    let along = 1.5, across = 2.5;
    function testPoint() { const u = AE.pc1, v = [-u[1], u[0]]; return [AE.mu[0] + along * u[0] + across * v[0], AE.mu[1] + along * u[1] + across * v[1]]; }
    function build() {
      const f = [];
      AE.snaps.forEach((sn, q) => { if (q % 2 === 0 || q === AE.snaps.length - 1) f.push({ s: q === 0 ? 0 : 1, sn, t: `Step ${sn.it}: reconstruction MSE ${sn.loss.toFixed(4)} · encoder e = (${sn.e.map(v => v.toFixed(2)).join(', ')}), decoder d = (${sn.d.map(v => v.toFixed(2)).join(', ')})`, x: 'Each point is encoded to one number h = e·x and decoded to h·d; gradient descent shrinks the residuals.' }); });
      f.push({ s: 2, sn: AE.snaps[AE.snaps.length - 1], pca: true, t: `Decoder direction vs PC1: ${AE.angle.toFixed(2)}° apart; loss ${AE.loss.toFixed(4)} vs PCA limit λ₂ = ${AE.lambda[1].toFixed(4)}`, x: 'A linear autoencoder rediscovers the principal subspace.' });
      const p = testPoint(), e = AE.err(p);
      f.push({ s: 4, sn: AE.snaps[AE.snaps.length - 1], test: p, e, t: `Test point (${p.map(v => v.toFixed(2)).join(', ')}): reconstruction error ${e.toFixed(3)} = ${(e / avg).toFixed(1)}× the average; threshold (95th percentile of training error) ${thr.toFixed(3)} → ${e > thr ? 'ANOMALY' : 'normal'}`, x: 'Distance from the learned line matters, not distance from the centre.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), sn = fr.sn, bx = 40, by = 20, bw = 560, bh = 390, sc = 52, X0 = bx + bw / 2, Y0 = by + bh / 2, P = p => [X0 + p[0] * sc, Y0 - p[1] * sc];
      ctx.save(); ctx.strokeStyle = th.grid; ctx.strokeRect(bx, by, bw, bh); ctx.restore();
      const mu = AE.mu, dn = Math.hypot(sn.d[0], sn.d[1]) || 1, dir = [sn.d[0] / dn, sn.d[1] / dn];
      plot.line(ctx, [P([mu[0] - 6 * dir[0], mu[1] - 6 * dir[1]]), P([mu[0] + 6 * dir[0], mu[1] + 6 * dir[1]])], PURPLE, 3);
      if (fr.pca) plot.line(ctx, [P([mu[0] - 6 * AE.pc1[0], mu[1] - 6 * AE.pc1[1]]), P([mu[0] + 6 * AE.pc1[0], mu[1] + 6 * AE.pc1[1]])], GREEN, 2, [8, 6]);
      const rec = p => { const q = [p[0] - mu[0], p[1] - mu[1]], h = sn.e[0] * q[0] + sn.e[1] * q[1]; return [mu[0] + sn.d[0] * h, mu[1] + sn.d[1] * h]; };
      X.forEach(p => { const r = rec(p); plot.line(ctx, [P(p), P(r)], VCS.rgba(RED, 0.5), 1); plot.circle(ctx, ...P(p), 4.5, BLUE, { fill: VCS.rgba(BLUE, 0.8) }); plot.circle(ctx, ...P(r), 2.5, PURPLE, { fill: PURPLE }); });
      if (fr.test) { const r = rec(fr.test); plot.line(ctx, [P(fr.test), P(r)], RED, 3); plot.circle(ctx, ...P(fr.test), 9, fr.e > thr ? RED : GREEN, { fill: VCS.rgba(fr.e > thr ? RED : GREEN, 0.85), lw: 3 }); }
      plot.label(ctx, '● data   ● reconstruction   — decoder line' + (fr.pca ? '   - - PC1' : ''), bx + 8, by + bh - 10, { size: 12, color: th.muted });
      const S = AE.snaps, cx = 650, cy = 60, cw = 320, ch = 170, mx = S[0].loss;
      plot.label(ctx, 'reconstruction MSE', cx, cy - 16, { size: 13, weight: 800, color: th.muted });
      S.forEach((s, q) => { if (!q) return; const a = S[q - 1]; plot.line(ctx, [[cx + (q - 1) / (S.length - 1) * cw, cy + ch - a.loss / mx * ch], [cx + q / (S.length - 1) * cw, cy + ch - s.loss / mx * ch]], s.it <= sn.it ? PURPLE : VCS.rgba(PURPLE, 0.2), 2.5); });
      const yl = cy + ch - AE.lambda[1] / mx * ch; plot.line(ctx, [[cx, yl], [cx + cw, yl]], GREEN, 1.5, [5, 4]); plot.label(ctx, `PCA limit λ₂ = ${AE.lambda[1].toFixed(3)}`, cx + cw, yl - 6, { size: 11, align: 'right', color: GREEN, weight: 800 });
      if (fr.test) {
        const hx = 650, hy = 290, hw = 320, hh = 100, mxE = Math.max(fr.e, ...errs) * 1.05, bins = 24, h = new Array(bins).fill(0); errs.forEach(v => h[Math.min(bins - 1, Math.floor(v / mxE * bins))]++); const hm = Math.max(...h);
        h.forEach((v, q) => { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.7); ctx.fillRect(hx + q * hw / bins, hy + hh - v / hm * hh, hw / bins - 1, v / hm * hh); ctx.restore(); });
        const tx = hx + thr / mxE * hw, ex = hx + fr.e / mxE * hw; plot.line(ctx, [[tx, hy], [tx, hy + hh]], AMBER, 2, [4, 3]); plot.line(ctx, [[ex, hy - 6], [ex, hy + hh]], RED, 3);
        plot.label(ctx, 'training errors · threshold · test point', hx, hy - 14, { size: 12, weight: 800, color: th.muted });
      }
      head.innerHTML = fr.test ? `<span class="ht-pill">ANOMALY</span><span class="ht-pill b">error ${fr.e.toFixed(2)}</span><span class="ht-pill g">${fr.e > thr ? 'flagged' : 'normal'}</span>` : `<span class="ht-pill">LINEAR AE</span><span class="ht-pill b">step ${sn.it}</span><span class="ht-pill g">2 → 1 → 2</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'test point along main axis', -5, 5, 0.25, along, v => { along = +v; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    kit.slider(ctrl, 'test point across main axis', -3, 3, 0.25, across, v => { across = +v; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    return { frames: build(), render };
  });
})();
