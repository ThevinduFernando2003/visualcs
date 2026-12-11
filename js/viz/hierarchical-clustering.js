/* VisualCS simulation — agglomerative clustering with a growing dendrogram and live distance matrix */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('hierarchical-clustering', function (kit) {
    const P = VCS.plot, A = VCS.algo, f2 = x => VCS.fmt(x, 2);
    const split = kit.h('div', { class: 'sim-split' });
    const lw = kit.h('div', {}, '<div class="sim-cap">Points and clusters formed so far</div>');
    const rw = kit.h('div', {}, '<div class="sim-cap">Dendrogram (height = merge distance) · dashed line = cut</div>');
    split.append(lw, rw); kit.stage.appendChild(split);
    const L = P.canvas(lw, 520, 420, 'Scatter plot with merged clusters');
    const R = P.canvas(rw, 520, 420, 'Dendrogram');
    const ctrl = kit.h('div', { class: 'sliders' }); const mat = kit.h('div', { style: 'padding:.3rem .9rem .8rem' });
    kit.below.append(ctrl, mat);
    let preset = 'worked', linkage = 'single', cutK = 2, pts = [], names = [], merges = [];

    function data() {
      if (preset === 'blobs') { const b = A.data.blobs(4, [[2, 2], [6.5, 2.5], [4.2, 6.5]], 6, 0.7); return b.map(p => p.slice(0, 2)); }
      if (preset === 'chain') { const o = [[1, 4], [1.6, 4.3], [1.2, 3.5], [0.8, 4.6], [7, 4], [7.6, 4.4], [7.2, 3.4], [6.7, 4.8]]; for (let i = 0; i < 6; i++) o.push([2.3 + i * 0.75, 4 + (i % 2 ? 0.15 : -0.15)]); return o; }
      return VCS.hcPoints.map(p => p.slice());
    }
    function linkDist(a, b) {
      if (linkage === 'ward') { const ca = cen(a), cb = cen(b); return Math.sqrt((2 * a.length * b.length) / (a.length + b.length)) * A.dist(ca, cb); }
      const ds = []; a.forEach(i => b.forEach(j => ds.push(A.dist(pts[i], pts[j]))));
      return linkage === 'single' ? Math.min(...ds) : linkage === 'complete' ? Math.max(...ds) : ds.reduce((s, d) => s + d, 0) / ds.length;
    }
    const cen = m => [m.reduce((s, i) => s + pts[i][0], 0) / m.length, m.reduce((s, i) => s + pts[i][1], 0) / m.length];
    function build() {
      pts = data();
      names = pts.length <= 8 && preset === 'worked' ? VCS.hcNames.slice(0, pts.length) : pts.map((_, i) => 'P' + (i + 1));
      merges = A.agglomerative(pts, linkage);
      const frames = [{ s: 0, t: 'Every point starts as its own cluster', x: `${pts.length} singleton clusters. The distance matrix below holds every pairwise Euclidean distance.`, m: 0 }];
      merges.forEach((m, k) => {
        const lbl = id => (id < pts.length ? names[id] : '{' + merges.find(x => x.id === id).members.map(i => names[i]).join(',') + '}');
        if (k === 0) frames.push({ s: 1, t: 'Find the closest pair', x: `The smallest entry in the matrix is ${lbl(m.a)}–${lbl(m.b)} = <b>${f2(m.d)}</b>.`, m: 0, hi: m });
        frames.push({ s: k === 0 ? 2 : 3, t: `Merge ${k + 1}: ${lbl(m.a)} + ${lbl(m.b)}`, x: `${k === 0 ? 'Merge them into one cluster and update its distance to every other cluster using ' + linkage + ' linkage. ' : ''}Joined at height <b>${f2(m.d)}</b>. ${pts.length - k - 1} cluster(s) remain.`, m: k + 1 });
      });
      const gaps = merges.map((m, k) => (k ? m.d - merges[k - 1].d : 0));
      const big = gaps.indexOf(Math.max(...gaps));
      frames.push({ s: 4, t: `Cut the dendrogram into ${cutK} clusters`, x: `A horizontal cut between heights ${f2(merges[merges.length - cutK].d)} and ${f2(merges[merges.length - cutK + 1] ? merges[merges.length - cutK + 1].d : merges[merges.length - 1].d)} gives ${cutK} clusters. The biggest gap in merge heights is before merge ${big + 1} (suggests k = ${pts.length - big}).`, m: merges.length, cut: true });
      return frames;
    }
    // leaf order for dendrogram
    function leafOrder() {
      const root = merges[merges.length - 1].id; const out = [];
      const rec = id => { if (id < pts.length) { out.push(id); return; } const m = merges.find(x => x.id === id); rec(m.a); rec(m.b); };
      rec(root); return out;
    }
    function draw(i, f) {
      const th = P.theme();
      const k = pts.length - f.m;
      const lab = f.cut ? A.cutTree(pts.length, merges, cutK) : A.cutTree(pts.length, merges, Math.max(1, k));
      // scatter
      const ctx = L.ctx; L.clear();
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const ax = P.axes(ctx, { x: 40, y: 12, w: 466, h: 370 }, [Math.min(...xs) - 1, Math.max(...xs) + 1], [Math.min(...ys) - 1, Math.max(...ys) + 1], { grid: false });
      const groups = {}; lab.forEach((l, j) => { (groups[l] = groups[l] || []).push(j); });
      Object.values(groups).forEach(g => {
        if (g.length < 2) return; const c = cen(g); const r = Math.max(...g.map(j => A.dist(pts[j], c))) + 0.35;
        P.circle(ctx, ax.X(c[0]), ax.Y(c[1]), r * (ax.box.w / (Math.max(...xs) - Math.min(...xs) + 2)), P.pal[lab[g[0]] % 8], { fill: VCS.rgba(P.pal[lab[g[0]] % 8], 0.08), dash: [5, 4] });
      });
      if (f.hi) P.line(ctx, [[ax.X(pts[f.hi.a][0]), ax.Y(pts[f.hi.a][1])], [ax.X(pts[f.hi.b][0]), ax.Y(pts[f.hi.b][1])]], th.tp, 3);
      pts.forEach((p, j) => { P.point(ctx, ax.X(p[0]), ax.Y(p[1]), P.shapes[lab[j] % 8], P.pal[lab[j] % 8], 6); P.label(ctx, names[j], ax.X(p[0]) + 8, ax.Y(p[1]) - 8, { size: 11, weight: 700 }); });
      // dendrogram
      const c2 = R.ctx; R.clear();
      const order = leafOrder(); const maxH = merges[merges.length - 1].d * 1.08;
      const dx = P.axes(c2, { x: 46, y: 14, w: 456, h: 360 }, [0, order.length + 1], [0, maxH], { xticks: 1, yticks: 4, ylabel: 'merge height', fmt: v => +v.toFixed(2) + '', grid: false });
      const pos = {}; order.forEach((id, j) => { pos[id] = { x: dx.X(j + 1), h: 0 }; c2.save(); c2.fillStyle = th.text; c2.font = '700 11px sans-serif'; c2.textAlign = 'center'; c2.fillText(names[id], dx.X(j + 1), dx.Y(0) + 26); c2.restore(); });
      merges.slice(0, f.m).forEach((m, k) => {
        const a = pos[m.a], b = pos[m.b], y = m.d;
        const col = k === f.m - 1 ? th.tp : th.muted;
        P.line(c2, [[a.x, dx.Y(a.h)], [a.x, dx.Y(y)], [b.x, dx.Y(y)], [b.x, dx.Y(b.h)]], col, k === f.m - 1 ? 3 : 1.8);
        pos[m.id] = { x: (a.x + b.x) / 2, h: y };
      });
      if (f.cut) {
        const hi = merges[merges.length - cutK].d, lo = merges[merges.length - cutK - 1] ? merges[merges.length - cutK - 1].d : 0;
        const yc = (hi + lo) / 2;
        P.line(c2, [[dx.box.x, dx.Y(yc)], [dx.box.x + dx.box.w, dx.Y(yc)]], '#dc2626', 2, [7, 5]);
        P.label(c2, `cut → ${cutK} clusters`, dx.box.x + dx.box.w - 4, dx.Y(yc) - 6, { align: 'right', color: '#dc2626', bg: th.surface, size: 11 });
      }
      // matrix
      if (pts.length <= 8) {
        const cl = Object.values(groups);
        const name = g => (g.length === 1 ? names[g[0]] : '{' + g.map(j => names[j]).join('') + '}');
        let best = [0, 1, Infinity];
        for (let a = 0; a < cl.length; a++) for (let b = a + 1; b < cl.length; b++) { const d = linkDist(cl[a], cl[b]); if (d < best[2]) best = [a, b, d]; }
        mat.innerHTML = cl.length > 1 ? `<div class="sim-cap">Current ${linkage}-linkage distance matrix (${cl.length} clusters) — highlighted = next merge</div><div class="table-wrap"><table class="data"><thead><tr><th></th>${cl.map(g => `<th class="num">${name(g)}</th>`).join('')}</tr></thead><tbody>${cl.map((g, a) => `<tr><td><b>${name(g)}</b></td>${cl.map((h, b) => `<td class="num ${(a === best[0] && b === best[1]) || (a === best[1] && b === best[0]) ? 'hl' : ''}">${a === b ? '0' : f2(linkDist(g, h))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="muted">One cluster remains — the dendrogram is complete.</p>';
      } else mat.innerHTML = '<p class="faint">Distance matrix shown for datasets of up to 8 points (use the Worked example preset).</p>';
    }
    kit.caption('Data');
    const pb = {};
    [['worked', '🧮 Worked example (A–F)'], ['blobs', '🫧 3 groups'], ['chain', '⛓ Chain']].forEach(([id, l]) => { pb[id] = kit.button(l, () => { preset = id; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build()); }); });
    pb.worked.classList.add('on');
    kit.caption('Linkage');
    const lb = {};
    ['single', 'complete', 'average', 'ward'].forEach(l => { lb[l] = kit.button(l, () => { linkage = l; Object.values(lb).forEach(b => b.classList.toggle('on', b === lb[l])); kit.setFrames(build(), true); }); });
    lb.single.classList.add('on');
    kit.slider(ctrl, 'cut k', 1, 6, 1, cutK, v => { cutK = Math.min(v, pts.length); kit.setFrames(build()); kit.goTo(1e9); });
    const frames = build();
    return { frames, render: draw };
  });
})();
