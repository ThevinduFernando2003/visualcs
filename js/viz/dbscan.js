/* VisualCS simulation — DBSCAN: ε-circles, core/border/noise, expansion, k-distance graph */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('dbscan', function (kit) {
    const P = VCS.plot, A = VCS.algo, f2 = x => VCS.fmt(x, 2);
    const split = kit.h('div', { class: 'sim-split' });
    const lw = kit.h('div', {}, '<div class="sim-cap">● core · ◐ border · ✕ noise · circle = ε-neighbourhood</div>');
    const rw = kit.h('div', {}, '<div class="sim-cap">k-distance graph (k = MinPts): choose ε at the knee</div>');
    split.append(lw, rw); kit.stage.appendChild(split);
    const L = P.canvas(lw, 560, 440, 'Scatter plot with DBSCAN point types and clusters');
    const R = P.canvas(rw, 480, 440, 'Sorted k-distance graph with the current epsilon line');
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let preset = 'moons', eps = 0.55, minPts = 5, seed = 3, pts = [], res, kd = [];

    function data() {
      if (preset === 'density') return [...A.data.blobs(seed, [[2.6, 2.6]], 45, 0.35), ...A.data.blobs(seed + 9, [[6.8, 6.4]], 35, 1.1), ...A.data.noise(seed, 8, 0, 9, 0, 9)];
      if (preset === 'blobs') return [...A.data.blobs(seed, [[2.5, 6.8], [6.8, 6.8], [4.6, 2.6]], 26, 0.55), ...A.data.noise(seed + 4, 12, 0, 9, 0, 9)];
      if (preset === 'worked') return VCS.dbPoints.map(p => p.concat(0));
      return [...A.data.moons(seed, 55, 0.16), ...A.data.noise(seed + 2, 10, 0, 9, 1, 9)];
    }
    function build() {
      pts = data();
      res = A.dbscan(pts, eps, minPts);
      kd = pts.map(p => pts.map(q => A.dist(p, q)).sort((a, b) => a - b)[Math.min(minPts - 1, pts.length - 1)]).sort((a, b) => a - b);
      const ci = res.type.indexOf('core'), bi = res.type.indexOf('border'), ni = res.type.indexOf('noise');
      const frames = [{ s: 0, t: 'Parameters chosen', x: `ε = ${f2(eps)}, MinPts = ${minPts}. Every point will be judged by how many points lie inside a circle of radius ε around it (counting itself).`, view: 'plain' }];
      if (ci >= 0) frames.push({ s: 1, t: `P${ci + 1} is a CORE point`, x: `Its ε-circle contains <b>${res.nb[ci].length}</b> points ≥ MinPts = ${minPts}. Core points can start and extend clusters.`, view: 'one', i: ci });
      if (bi >= 0) frames.push({ s: 1, t: `P${bi + 1} is a BORDER point`, x: `Only ${res.nb[bi].length} points in its ε-circle (&lt; ${minPts}), but it lies inside the ε-circle of a core point — so it will join that cluster without extending it.`, view: 'one', i: bi });
      if (ni >= 0) frames.push({ s: 1, t: `P${ni + 1} is NOISE`, x: `${res.nb[ni].length} point(s) in its ε-circle and no core point within ε. It belongs to no cluster.`, view: 'one', i: ni });
      frames.push({ s: 2, t: 'Classify every point', x: `${res.type.filter(t => t === 'core').length} core, ${res.type.filter(t => t === 'border').length} border, ${res.type.filter(t => t === 'noise').length} noise points.`, view: 'types' });
      const batch = Math.max(1, Math.ceil(res.order.length / 12));
      for (let s = 0; s < res.order.length; s += batch) {
        const upto = Math.min(res.order.length, s + batch), last = res.order[upto - 1];
        frames.push({ s: 3, t: `Expanding cluster ${last.c >= 0 ? last.c + 1 : '—'}`, x: last.kind === 'seed' ? `An unvisited core point seeds <b>cluster ${last.c + 1}</b>; its neighbours join the queue.` : last.kind === 'core' ? 'A reached point is itself core, so its neighbours are added too — the cluster keeps growing along dense regions, whatever their shape.' : last.kind === 'border' ? 'A reached point is not core: it joins as a border point but the expansion stops there.' : 'A non-core point not reached by any cluster yet is tentatively marked noise.', view: 'expand', upto, cur: last.i });
      }
      frames.push({ s: 4, t: 'Remaining points are noise', x: `${res.lab.filter(l => l < 0).length} point(s) were never density-reachable from a core point: they stay noise (label −1).`, view: 'final' });
      const sil = A.silhouette(pts, res.lab);
      frames.push({ s: 5, t: `Result: ${res.clusters} cluster(s)`, x: `Mean silhouette (noise excluded) = ${f2(sil)}. Adjust ε with the k-distance graph: points right of the knee are in sparse regions.${preset === 'density' ? ' <b>Varying density</b>: a radius that captures the loose cluster merges noise into it, while a radius small enough for the tight cluster breaks the loose one apart.' : ''}`, view: 'final' });
      return frames;
    }

    function draw(i, f) {
      const th = P.theme(), ctx = L.ctx; L.clear();
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const lo = Math.min(Math.min(...xs), Math.min(...ys)) - 0.6, hi = Math.max(Math.max(...xs), Math.max(...ys)) + 0.6;
      const ax = P.axes(ctx, { x: 46, y: 12, w: 500, h: 390 }, [lo, hi], [lo, hi], { grid: false });
      const pxPerUnit = ax.box.w / (hi - lo);
      const assigned = new Map();
      if (f.view === 'expand') res.order.slice(0, f.upto).forEach(o => assigned.set(o.i, o.c));
      if (f.view === 'final') res.lab.forEach((l, j) => assigned.set(j, l));
      if (f.view === 'one' || f.view === 'expand') {
        const c = f.view === 'one' ? f.i : f.cur;
        P.circle(ctx, ax.X(pts[c][0]), ax.Y(pts[c][1]), eps * pxPerUnit, th.tp, { fill: VCS.rgba(th.tp || '#6d28d9', 0.08), lw: 2 });
        res.nb[c].forEach(j => P.line(ctx, [[ax.X(pts[c][0]), ax.Y(pts[c][1])], [ax.X(pts[j][0]), ax.Y(pts[j][1])]], VCS.rgba('#64748b', 0.5), 1));
      }
      pts.forEach((p, j) => {
        const x = ax.X(p[0]), y = ax.Y(p[1]), t = res.type[j];
        const showType = f.view !== 'plain';
        let col = th.faint;
        if (assigned.has(j)) col = assigned.get(j) >= 0 ? P.pal[assigned.get(j) % P.pal.length] : th.faint;
        else if (showType && f.view !== 'expand') col = t === 'core' ? '#475569' : t === 'border' ? '#94a3b8' : th.faint;
        if (!showType || (f.view === 'one' && j !== f.i)) { P.point(ctx, x, y, 'circle', '#94a3b8', 4.5); return; }
        if (t === 'noise' && (f.view !== 'expand' || assigned.has(j))) { P.point(ctx, x, y, 'cross', '#dc2626', 5); return; }
        if (t === 'border') { P.point(ctx, x, y, 'circle', col, 5.5, { hollow: true, lw: 2.4 }); return; }
        P.point(ctx, x, y, 'circle', col, 5.5);
      });
      if (f.view === 'one') { const p = pts[f.i]; P.label(ctx, `P${f.i + 1}: ${res.nb[f.i].length} in ε`, ax.X(p[0]) + 12, ax.Y(p[1]) - 12, { bg: th.surface, weight: 800, size: 12 }); }
      P.label(ctx, `ε = ${f2(eps)}  MinPts = ${minPts}  clusters = ${res.clusters}  noise = ${res.lab.filter(l => l < 0).length}`, ax.box.x + 8, ax.box.y + 18, { bg: th.surface, mono: true, size: 11 });
      // k-distance
      const c2 = R.ctx; R.clear();
      const ymax = Math.max(...kd) * 1.08;
      const kx = P.axes(c2, { x: 52, y: 14, w: 400, h: 380 }, [0, kd.length - 1], [0, ymax], { xlabel: 'points sorted by k-distance', ylabel: `distance to ${minPts}-th nearest neighbour`, fmt: v => +v.toFixed(2) + '' });
      P.line(c2, kd.map((d, j) => [kx.X(j), kx.Y(d)]), th.tp, 2.5);
      P.line(c2, [[kx.box.x, kx.Y(eps)], [kx.box.x + kx.box.w, kx.Y(eps)]], '#dc2626', 2, [6, 4]);
      P.label(c2, `ε = ${f2(eps)}  (${kd.filter(d => d > eps).length} points above → likely noise)`, kx.box.x + 6, kx.Y(eps) - 6, { color: '#dc2626', size: 11, bg: th.surface });
    }

    kit.caption('Dataset');
    const pb = {};
    [['moons', '🌙 Moons + noise'], ['blobs', '🫧 Blobs + noise'], ['density', '⚠ Varying density'], ['worked', '🧮 Worked example']].forEach(([id, l]) => {
      pb[id] = kit.button(l, () => {
        preset = id; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id]));
        if (id === 'worked') { eps = 0.8; minPts = 4; } else if (id === 'density') { eps = 0.45; minPts = 5; } else { eps = 0.55; minPts = 5; }
        eS.value = eps; mS.value = minPts; ctrl.querySelectorAll('output')[0].textContent = f2(eps); ctrl.querySelectorAll('output')[1].textContent = minPts;
        kit.setFrames(build());
      });
    });
    pb.moons.classList.add('on');
    kit.button('🎲 New data', () => { seed++; kit.setFrames(build()); });
    const eS = kit.slider(ctrl, 'ε', 0.1, 2, 0.05, eps, v => { eps = v; kit.setFrames(build()); kit.goTo(1e9); }, v => v.toFixed(2));
    const mS = kit.slider(ctrl, 'MinPts', 2, 12, 1, minPts, v => { minPts = v; kit.setFrames(build()); kit.goTo(1e9); });
    const frames = build();
    return { frames, render: draw };
  });
})();
