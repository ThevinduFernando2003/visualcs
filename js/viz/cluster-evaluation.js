/* VisualCS simulation — cluster evaluation: Hopkins statistic with random-point and data-point nearest-neighbour distances, the elbow curve, mean silhouette vs k, a silhouette plot, and an extrinsic comparison with ground truth (contingency table, purity, BCubed, Rand) for a k slider (all computed by VCS.clEval) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cluster-evaluation', function (kit) {
    const E = VCS.clEval, plot = VCS.plot, S = E.sweep(), P = S.P, T = S.T, h = E.hopkins(P), hu = E.hopkins(E.uniform());
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Clustering tendency, choosing k, silhouette and extrinsic measures');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const COL = ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#db2777', '#65a30d'];
    const SH = ['circle', 'tri', 'square'];
    let k = 3;
    const X = x => 30 + x * 54, Y = y => 390 - y * 45;
    const dot = (c, x, y, r, col) => plot.circle(c, x, y, r, col, { fill: VCS.rgba(col, 0.75) });
    function build() {
      const K = S.K[k];
      return [
        { s: 1, ph: 'hop', t: `Clustering tendency: Hopkins H = ${h.H.toFixed(3)}`, x: 'Red: 20 random points in the bounding box and their distance to the nearest data point (x). Blue: 20 data points and their distance to the nearest other data point (y). The blue segments are much shorter, so H = Σy / (Σx + Σy) is well below 0.5.' },
        { s: 2, ph: 'elbow', t: `Elbow: WCSS at k = ${k} is ${K.wcss.toFixed(1)}`, x: 'WCSS always falls as k grows. The big drops end at k = 3; after that each extra cluster buys little — the elbow.' },
        { s: 3, ph: 'silk', t: `Mean silhouette at k = ${k}: ${K.sil.mean.toFixed(3)}`, x: 'The mean silhouette rewards compact, well-separated clusters and peaks at k = 3.' },
        { s: 3, ph: 'silplot', t: `Silhouette plot, k = ${k}`, x: 'One bar per point, grouped by cluster and sorted. Long bars: deep inside the cluster. Short or negative bars: on a border or in the wrong cluster. The dashed line is the mean.' },
        { s: 4, ph: 'ext', t: `Against ground truth, k = ${k}`, x: 'Rows are clusters and columns are true classes. Splitting a class into several clusters spreads a column over several rows and lowers BCubed recall; merging classes puts several columns in one row and lowers precision.', end: true }
      ];
    }
    function scatter(ctx, lab) { P.forEach((p, i) => plot.point(ctx, X(p[0]), Y(p[1]), SH[T[i]], COL[lab[i] % COL.length], 5)); }
    function curve(ctx, th, x0, y0, w, hgt, ks, vals, cur, col, lab, fmt) {
      const mx = Math.max(...vals), mn = Math.min(0, ...vals), Xc = q => x0 + (q - ks[0]) / (ks[ks.length - 1] - ks[0]) * w, Yc = v => y0 + hgt - (v - mn) / (mx - mn) * hgt;
      plot.line(ctx, [[x0, y0 + hgt], [x0 + w, y0 + hgt]], th.axis, 1); plot.line(ctx, [[x0, y0], [x0, y0 + hgt]], th.axis, 1);
      plot.line(ctx, ks.map((q, j) => [Xc(q), Yc(vals[j])]), col, 2.5);
      ks.forEach((q, j) => { plot.circle(ctx, Xc(q), Yc(vals[j]), q === cur ? 7 : 4, col, { fill: q === cur ? col : th.bg }); plot.label(ctx, String(q), Xc(q), y0 + hgt + 16, { size: 11, align: 'center', color: th.muted }); if (q === cur) plot.label(ctx, fmt(vals[j]), Xc(q) + 10, Yc(vals[j]) - 10, { size: 12, weight: 800, color: col }); });
      plot.label(ctx, lab, x0, y0 - 10, { size: 13, weight: 800, color: col }); plot.label(ctx, 'k', x0 + w + 12, y0 + hgt + 4, { size: 12, color: th.muted });
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), K = S.K[k];
      head.innerHTML = `<span class="ht-pill">Hopkins ${h.H.toFixed(2)} (uniform ${hu.H.toFixed(2)})</span><span class="ht-pill b">k = ${k}</span><span class="ht-pill g">silhouette ${K.sil.mean.toFixed(3)}</span><span class="ht-pill">BCubed P ${K.ext.bp.toFixed(3)} · R ${K.ext.br.toFixed(3)}</span>`;
      if (fr.ph === 'hop') {
        const [x0, x1, y0, y1] = h.box; ctx.save(); ctx.strokeStyle = th.axis; ctx.setLineDash([5, 4]); ctx.strokeRect(X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1)); ctx.restore();
        P.forEach(p => dot(ctx, X(p[0]), Y(p[1]), 3, GREY));
        h.U.forEach((u, q) => { const p = P[h.X[q][1]]; plot.line(ctx, [[X(u[0]), Y(u[1])], [X(p[0]), Y(p[1])]], RED, 1.6); dot(ctx, X(u[0]), Y(u[1]), 4.5, RED); });
        h.qi.forEach((id, q) => { const p = P[h.Y[q][1]]; plot.line(ctx, [[X(P[id][0]), Y(P[id][1])], [X(p[0]), Y(p[1])]], BLUE, 2.4); dot(ctx, X(P[id][0]), Y(P[id][1]), 4.5, BLUE); });
        [['Σx (random → data)', h.sx.toFixed(2), RED], ['Σy (data → data)', h.sy.toFixed(2), BLUE], ['H = Σy / (Σx + Σy)', h.H.toFixed(3), PURPLE], ['same test on uniform data', hu.H.toFixed(3), th.muted]].forEach(([a, b, col], q) => { plot.label(ctx, a, 560, 70 + q * 64, { size: 14, weight: 800, color: col }); plot.label(ctx, b, 560, 96 + q * 64, { size: 18, weight: 800, mono: true, color: col }); });
        plot.label(ctx, '≈ 0.5 random · → 0 clustered (Han’s convention)', 560, 350, { size: 12, color: th.muted });
        calc.textContent = `H = ${h.sy.toFixed(2)} / (${h.sx.toFixed(2)} + ${h.sy.toFixed(2)}) = ${h.H.toFixed(3)}`; return;
      }
      if (fr.ph === 'elbow') { scatter(ctx, K.lab); K.C.forEach((c, j) => { plot.label(ctx, '✚', X(c[0]), Y(c[1]) + 6, { size: 20, weight: 800, align: 'center', color: COL[j % COL.length] }); }); const ks = [1, 2, 3, 4, 5, 6, 7, 8]; curve(ctx, th, 560, 50, 400, 290, ks, ks.map(q => S.K[q].wcss), k, AMBER, 'WCSS (within-cluster sum of squares)', v => v.toFixed(1)); calc.textContent = ks.map(q => `${q}: ${S.K[q].wcss.toFixed(0)}`).join(' · ') + ` · rule of thumb √(n/2) = ${Math.sqrt(P.length / 2).toFixed(1)}`; return; }
      if (fr.ph === 'silk') { scatter(ctx, K.lab); const ks = [2, 3, 4, 5, 6, 7, 8]; curve(ctx, th, 560, 50, 400, 290, ks, ks.map(q => S.K[q].sil.mean), k, PURPLE, 'mean silhouette', v => v.toFixed(3)); calc.textContent = ks.map(q => `${q}: ${S.K[q].sil.mean.toFixed(3)}`).join(' · '); return; }
      if (fr.ph === 'silplot') {
        const per = K.sil.per, order = [...per.keys()].sort((a, b) => K.lab[a] - K.lab[b] || per[b].s - per[a].s), bh = 340 / order.length, X0 = 620, Wd = 330, Xs = v => X0 + v * Wd;
        scatter(ctx, K.lab);
        order.forEach((id, q) => { const v = per[id].s, col = COL[K.lab[id] % COL.length]; ctx.save(); ctx.fillStyle = VCS.rgba(v < 0 ? RED : col, 0.8); ctx.fillRect(Math.min(Xs(0), Xs(v)), 30 + q * bh, Math.abs(Xs(v) - Xs(0)), Math.max(1, bh - 0.6)); ctx.restore(); });
        plot.line(ctx, [[Xs(0), 26], [Xs(0), 374]], th.axis, 1.2); plot.line(ctx, [[Xs(K.sil.mean), 26], [Xs(K.sil.mean), 374]], RED, 1.6, [5, 4]); [-0.2, 0, 0.5, 1].forEach(v => plot.label(ctx, String(v), Xs(v), 390, { size: 11, align: 'center', color: th.muted }));
        const neg = per.filter(p => p.s < 0).length; calc.textContent = `mean s = ${K.sil.mean.toFixed(3)} · ${neg} point(s) with negative silhouette · min ${Math.min(...per.map(p => p.s)).toFixed(3)}`; return;
      }
      const ext = K.ext, rows = [['cluster', 'class ●', 'class ▲', 'class ■', 'size'], ...ext.ct.M.map((r, j) => [`C${j + 1}`, ...r.map(String), String(r.reduce((a, b) => a + b, 0))])];
      plot.table(ctx, 20, 26, rows, { colW: [80, 80, 80, 80, 70], rowH: Math.min(40, 330 / rows.length), head: true, size: 13, mono: true, fill: (q, j) => { if (!q || !j || j > 3) return null; const r = ext.ct.M[q - 1], v = r[j - 1]; return v ? VCS.rgba(v === Math.max(...r) ? GREEN : AMBER, 0.12 + 0.5 * v / 25) : null; } });
      const ks = [2, 3, 4, 5, 6, 7, 8], x0 = 500, bw = 18;
      plot.label(ctx, 'BCubed precision (blue) and recall (amber) by k', x0, 40, { size: 13, weight: 800 });
      ks.forEach((q, j) => { const e = S.K[q].ext, xb = x0 + 10 + j * 64, Yb = v => 320 - v * 240; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, q === k ? 0.9 : 0.4); ctx.fillRect(xb, Yb(e.bp), bw, 320 - Yb(e.bp)); ctx.fillStyle = VCS.rgba(AMBER, q === k ? 0.9 : 0.4); ctx.fillRect(xb + bw + 2, Yb(e.br), bw, 320 - Yb(e.br)); ctx.restore(); plot.label(ctx, `k=${q}`, xb + bw, 338, { size: 11, align: 'center', weight: q === k ? 800 : 400 }); });
      plot.line(ctx, [[x0, 320], [x0 + 460, 320]], th.axis, 1);
      calc.textContent = `k = ${k}: purity ${ext.purity.toFixed(3)} · BCubed P ${ext.bp.toFixed(3)}, R ${ext.br.toFixed(3)}, F ${ext.f.toFixed(3)} · Rand ${ext.rand.toFixed(3)}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'k (clusters)', 2, 8, 1, k, v => { k = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
