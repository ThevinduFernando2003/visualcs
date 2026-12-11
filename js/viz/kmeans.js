/* VisualCS simulation — K-Means assignment/update trace, elbow, silhouette, failure presets */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('kmeans', function (kit) {
    const P = VCS.plot, A = VCS.algo, f2 = x => VCS.fmt(x, 2);
    const split = kit.h('div', { class: 'sim-split' });
    const lw = kit.h('div', {}, '<div class="sim-cap">Data, clusters and centroids ★ (trails show centroid movement)</div>');
    const rw = kit.h('div', {}, '<div class="sim-cap">Elbow: WCSS for k = 1…8 · current run</div>');
    split.append(lw, rw); kit.stage.appendChild(split);
    const L = P.canvas(lw, 560, 440, 'Scatter plot of points coloured by cluster with centroids');
    const R = P.canvas(rw, 480, 440, 'Elbow chart of WCSS against k and WCSS per iteration');
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);

    let preset = 'blobs', k = 3, init = 'random', seed = 5, pts = [], trace = [], elbow = [];
    function makeData() {
      if (preset === 'moons') return A.data.moons(seed, 60, 0.28);
      if (preset === 'sizes') return [...A.data.blobs(seed, [[2.5, 2.5]], 70, 1.3), ...A.data.blobs(seed + 1, [[7.5, 7.2], [7.8, 2.6]], 12, 0.45)];
      if (preset === 'worked') return VCS.kmPoints.map(p => [p[0], p[1], 0]);
      return A.data.blobs(seed, [[2.5, 7], [7.2, 7.4], [5, 2.6]], 28, 0.85);
    }
    function computeElbow() {
      elbow = [];
      for (let kk = 1; kk <= 8; kk++) {
        let best = Infinity;
        for (let s = 1; s <= 3; s++) { const t = A.kmeansTrace(pts, Math.min(kk, pts.length), { seed: s * 17, init: 'kpp' }); best = Math.min(best, t[t.length - 1].wcss); }
        elbow.push(best);
      }
    }
    function build() {
      pts = makeData();
      const o = { seed: seed * 31 + 7, init, maxIter: 25 };
      if (preset === 'bad') o.centroids = [[2.0, 7.4], [3.0, 6.6], [6.0, 4.5]];
      if (preset === 'worked') { o.centroids = [[1, 1], [5, 7]]; }
      if (preset === 'bad') pts = A.data.blobs(seed, [[2.5, 7], [7.2, 7.4], [5, 2.6]], 28, 0.85);
      trace = A.kmeansTrace(pts, preset === 'worked' ? 2 : k, o);
      computeElbow();
      const frames = [];
      let firstAssign = true, firstUpdate = true;
      trace.forEach((tr, i) => {
        let s, t, x;
        if (tr.phase === 'init') { s = 0; t = `Initialise ${tr.C.length} centroids (${o.centroids ? 'fixed' : init === 'kpp' ? 'k-means++' : 'random points'})`; x = o.centroids ? 'Centroids are placed at the given positions.' : init === 'kpp' ? 'First centroid at a random point; each next one chosen with probability ∝ D(x)² — far points are favoured, spreading the centroids.' : `${tr.C.length} random data points become the starting centroids.`; }
        else if (tr.phase === 'assign') { s = firstAssign ? 1 : 3; firstAssign = false; t = `Iteration ${tr.it}: assign to nearest centroid`; x = `Every point computes its Euclidean distance to all centroids and joins the closest. <b>${tr.moved}</b> point(s) changed cluster. WCSS = ${f2(tr.wcss)}.`; }
        else if (tr.phase === 'update') { s = firstUpdate ? 2 : 3; firstUpdate = false; t = `Iteration ${tr.it}: move centroids to the mean`; x = `Each centroid jumps to the average of its points (total movement ${f2(tr.moved)}). WCSS drops to ${f2(tr.wcss)}.`; }
        else { s = 3; t = `Iteration ${tr.it}: no point changed — converged`; x = `Assignments are stable, so centroids will not move again. Final WCSS = ${f2(tr.wcss)}.`; }
        frames.push({ s, t, x, i, data: `centroids: ${tr.C.map(c => `(${f2(c[0])}, ${f2(c[1])})`).join(' ')}` });
      });
      const last = trace[trace.length - 1];
      const sil = A.silhouette(pts, last.lab);
      const warn = preset === 'moons' ? ' Notice how the moons are cut straight across: K-Means draws convex (Voronoi) boundaries.' : preset === 'bad' ? ' Two centroids got stuck inside one blob while one centroid covers two blobs — a <b>local minimum</b>. Try k-means++ or restarts.' : preset === 'sizes' ? ' The big diffuse cluster is split while small tight clusters merge — K-Means prefers equal-sized, spherical clusters.' : '';
      frames.push({ s: 4, t: 'Evaluate the result', x: `WCSS = ${f2(last.wcss)}, mean silhouette = ${f2(sil)} (1 = perfect separation, 0 = overlapping). The elbow chart compares k = 1…8.${warn}`, i: trace.length - 1, eval: true });
      return frames;
    }

    function draw(fi, f) {
      const tr = trace[f.i], th = P.theme();
      const ctx = L.ctx; L.clear();
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const pad = 0.8, xr = [Math.min(...xs) - pad, Math.max(...xs) + pad], yr = [Math.min(...ys) - pad, Math.max(...ys) + pad];
      const ax = P.axes(ctx, { x: 46, y: 12, w: 500, h: 390 }, xr, yr, { xlabel: preset === 'worked' ? 'spend ($1000)' : 'x₁', ylabel: preset === 'worked' ? 'visits / month' : 'x₂', grid: false });
      // Voronoi-ish background
      if (tr.phase !== 'init') {
        for (let px = ax.box.x; px < ax.box.x + ax.box.w; px += 10) for (let py = ax.box.y; py < ax.box.y + ax.box.h; py += 10) {
          const p = [ax.ix(px + 5), ax.iy(py + 5)]; let b = 0, bd = Infinity; tr.C.forEach((c, j) => { const d = A.dist(p, c); if (d < bd) { bd = d; b = j; } });
          ctx.fillStyle = VCS.rgba(P.pal[b], 0.07); ctx.fillRect(px, py, 10, 10);
        }
      }
      if (tr.phase === 'assign') pts.forEach((p, i) => P.line(ctx, [[ax.X(p[0]), ax.Y(p[1])], [ax.X(tr.C[tr.lab[i]][0]), ax.Y(tr.C[tr.lab[i]][1])]], VCS.rgba(P.pal[tr.lab[i]], 0.35), 1));
      pts.forEach((p, i) => { const l = tr.lab[i]; P.point(ctx, ax.X(p[0]), ax.Y(p[1]), l < 0 ? 'circle' : P.shapes[l], l < 0 ? th.faint : P.pal[l], pts.length < 12 ? 7 : 4.5); if (pts.length < 12) P.label(ctx, 'P' + (i + 1), ax.X(p[0]) + 8, ax.Y(p[1]) - 8, { size: 11 }); });
      // trails
      for (let j = 0; j < tr.C.length; j++) {
        const path = trace.slice(0, f.i + 1).map(t => [ax.X(t.C[j][0]), ax.Y(t.C[j][1])]);
        P.line(ctx, path, P.pal[j], 2, [4, 3]);
        P.point(ctx, ax.X(tr.C[j][0]), ax.Y(tr.C[j][1]), 'star', P.pal[j], 11, { stroke: th.text, lw: 2 });
      }
      P.label(ctx, `${tr.phase.toUpperCase()} · iteration ${tr.it} · WCSS ${isNaN(tr.wcss) ? '—' : f2(tr.wcss)}`, ax.box.x + 8, ax.box.y + 18, { bg: th.surface, size: 11, mono: true });

      // right: elbow + iteration WCSS
      const c2 = R.ctx; R.clear();
      const ex = P.axes(c2, { x: 52, y: 14, w: 400, h: 170 }, [1, 8], [0, Math.max(...elbow) * 1.05], { xticks: 7, yticks: 3, xlabel: 'k', ylabel: 'WCSS', fmt: v => (v >= 10 ? Math.round(v) + '' : +v.toFixed(1) + '') });
      P.line(c2, elbow.map((w, i) => [ex.X(i + 1), ex.Y(w)]), th.tp, 2.5);
      elbow.forEach((w, i) => P.point(c2, ex.X(i + 1), ex.Y(w), 'circle', i + 1 === tr.C.length ? th.tp : th.faint, i + 1 === tr.C.length ? 7 : 4));
      P.label(c2, `k = ${tr.C.length}`, ex.X(tr.C.length) + 8, ex.Y(elbow[tr.C.length - 1]) - 8, { bg: th.surface, size: 11, weight: 800 });
      const ws = trace.slice(1).map(t => t.wcss);
      if (ws.length) {
        const ix = P.axes(c2, { x: 52, y: 250, w: 400, h: 140 }, [1, Math.max(2, ws.length)], [0, Math.max(...ws) * 1.05], { xticks: Math.min(6, ws.length), yticks: 3, xlabel: 'step (assign/update)', ylabel: 'WCSS', fmt: v => (v >= 10 ? Math.round(v) + '' : +v.toFixed(1) + '') });
        const upto = Math.max(1, f.i);
        P.line(c2, ws.slice(0, upto).map((w, i) => [ix.X(i + 1), ix.Y(w)]), th.ts, 2.5);
        ws.slice(0, upto).forEach((w, i) => P.point(c2, ix.X(i + 1), ix.Y(w), 'circle', th.ts, 3.5));
      }
      if (f.eval) P.label(c2, `silhouette = ${f2(A.silhouette(pts, tr.lab))}`, 452, 236, { align: 'right', bg: th.surface, size: 12, weight: 800 });
    }

    kit.caption('Dataset');
    const pb = {};
    [['blobs', '🫧 3 blobs'], ['bad', '⚠ Bad init'], ['moons', '🌙 Moons'], ['sizes', '⚖ Unequal sizes'], ['worked', '🧮 Worked example']].forEach(([id, l]) => {
      pb[id] = kit.button(l, () => { preset = id; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); if (id === 'moons') { k = 2; kSl.value = 2; kSl.dispatchEvent(new Event('input')); } kit.setFrames(build()); });
    });
    pb.blobs.classList.add('on');
    const initB = kit.button('Init: random', () => { init = init === 'random' ? 'kpp' : 'random'; initB.textContent = 'Init: ' + (init === 'kpp' ? 'k-means++' : 'random'); kit.setFrames(build()); });
    kit.button('🎲 New data', () => { seed++; kit.setFrames(build()); });
    const kSl = kit.slider(ctrl, 'k', 1, 8, 1, k, v => { k = v; if (preset !== 'worked') kit.setFrames(build()); });

    const frames = build();
    return { frames, render: (i, f) => draw(i, f) };
  });
})();
