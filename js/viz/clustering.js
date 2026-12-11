/* VisualCS simulation — same dataset clustered by K-Means, DBSCAN and agglomerative, side by side */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('clustering', function (kit) {
    const P = VCS.plot, A = VCS.algo, f2 = x => VCS.fmt(x, 2);
    const row = kit.h('div', { class: 'grid g-3' });
    const boxes = ['K-Means (k = 3 / 2)', 'DBSCAN (ε, MinPts)', 'Agglomerative (single link, cut at k)'].map(t => { const d = kit.h('div', {}, `<div class="sim-cap">${t}</div>`); row.appendChild(d); return d; });
    kit.stage.appendChild(row);
    const C = boxes.map((b, i) => P.canvas(b, 340, 320, ['K-Means result', 'DBSCAN result', 'Agglomerative result'][i]));
    const stats = kit.h('div', { class: 'stats-bar' }); kit.below.appendChild(stats);
    let preset = 'moons', pts = [], res = {};
    const cfg = { moons: { k: 2, eps: 0.55, m: 5 }, blobs: { k: 3, eps: 0.6, m: 5 }, density: { k: 2, eps: 0.5, m: 5 } };
    function data() {
      if (preset === 'blobs') return [...A.data.blobs(2, [[2.4, 6.8], [6.8, 6.8], [4.6, 2.6]], 22, 0.55), ...A.data.noise(8, 10, 0, 9, 0, 9)].map(p => p.slice(0, 2));
      if (preset === 'density') return [...A.data.blobs(3, [[2.6, 2.6]], 40, 0.35), ...A.data.blobs(12, [[6.8, 6.4]], 30, 1.1)].map(p => p.slice(0, 2));
      return A.data.moons(3, 45, 0.14).map(p => p.slice(0, 2));
    }
    function build() {
      pts = data(); const c = cfg[preset];
      const km = A.kmeansTrace(pts, c.k, { seed: 9, init: 'kpp' });
      res.km = km[km.length - 1].lab;
      res.db = A.dbscan(pts, c.eps, c.m).lab;
      res.hc = A.cutTree(pts.length, A.agglomerative(pts, 'single'), c.k);
      res.sil = { km: A.silhouette(pts, res.km), db: A.silhouette(pts, res.db), hc: A.silhouette(pts, res.hc) };
      return [
        { s: 0, t: 'One dataset, three algorithms', x: `${pts.length} points, features already on the same scale. Euclidean distance for all three methods.`, show: [0, 0, 0] },
        { s: 1, t: 'K-Means', x: `K-Means with k = ${c.k} (k-means++). It partitions space into convex regions around centroids.`, show: [1, 0, 0] },
        { s: 2, t: 'DBSCAN', x: `DBSCAN with ε = ${c.eps}, MinPts = ${c.m}. Clusters follow dense regions; ✕ marks noise.`, show: [1, 1, 0] },
        { s: 3, t: 'Agglomerative (single linkage)', x: `Single-linkage merges nearest neighbours first, so it can follow chains; the tree is cut at k = ${c.k}.`, show: [1, 1, 1] },
        { s: 4, t: 'Compare', x: preset === 'moons' ? 'K-Means cuts the moons straight across; DBSCAN and single linkage recover them. ' + (res.sil.km > Math.max(res.sil.db, res.sil.hc) ? 'Yet the silhouette still favours K-Means — internal indices share its convex bias, so always inspect visually.' : 'Here the silhouette agrees, but internal indices can share K-Means’ convex bias, so always inspect visually.') : preset === 'blobs' ? 'All three find the blobs, but only DBSCAN separates the scattered noise; single linkage leaves noise points as tiny clusters or chains them.' : 'Different densities: K-Means splits/merges awkwardly, DBSCAN’s single ε either fragments the loose cluster or labels much of it noise. Consider HDBSCAN.', show: [1, 1, 1], cmp: true }
      ];
    }
    function drawOne(cv, lab, on, noiseAware) {
      const th = P.theme(), ctx = cv.ctx; cv.clear();
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const ax = P.axes(ctx, { x: 14, y: 10, w: 312, h: 296 }, [Math.min(...xs) - 0.5, Math.max(...xs) + 0.5], [Math.min(...ys) - 0.5, Math.max(...ys) + 0.5], { grid: false, xticks: 1, yticks: 1, fmt: () => '' });
      pts.forEach((p, i) => {
        const l = on ? lab[i] : 0;
        if (!on) return P.point(ctx, ax.X(p[0]), ax.Y(p[1]), 'circle', '#94a3b8', 4);
        if (noiseAware && l < 0) return P.point(ctx, ax.X(p[0]), ax.Y(p[1]), 'cross', '#dc2626', 4.5);
        P.point(ctx, ax.X(p[0]), ax.Y(p[1]), P.shapes[l % 8], P.pal[l % 8], 4.5);
      });
      if (!on) P.label(ctx, 'not run yet', ax.box.x + ax.box.w / 2, ax.box.y + ax.box.h / 2, { align: 'center', color: th.faint, size: 13 });
    }
    function render(i, f) {
      drawOne(C[0], res.km, f.show[0]); drawOne(C[1], res.db, f.show[1], true); drawOne(C[2], res.hc, f.show[2]);
      const n = l => new Set(l.filter(x => x >= 0)).size;
      stats.innerHTML = [['K-Means', res.km, res.sil.km], ['DBSCAN', res.db, res.sil.db], ['Single link', res.hc, res.sil.hc]].map(([nm, l, s], k) => `<div class="stat"><div class="k">${nm}</div><div class="v">${f.show[k] ? `${n(l)} clusters · sil ${f2(s)}${nm === 'DBSCAN' ? ` · noise ${l.filter(x => x < 0).length}` : ''}` : '—'}</div></div>`).join('');
    }
    kit.caption('Dataset');
    const pb = {};
    [['moons', '🌙 Moons'], ['blobs', '🫧 Blobs + noise'], ['density', '⚖ Varying density']].forEach(([id, l]) => { pb[id] = kit.button(l, () => { preset = id; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build()); }); });
    pb.moons.classList.add('on');
    const frames = build();
    return { frames, render };
  });
})();
