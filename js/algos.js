/* =========================================================
   VisualCS — shared algorithm implementations used by several
   simulations (clustering, KNN, datasets). Pure functions, no DOM.
   ========================================================= */
(function () {
  const VCS = (window.VCS = window.VCS || {});
  const A = {};
  /** Euclidean distance between two 2-D points [x, y, ...]. */
  A.dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  /* ---------------- datasets (seeded) ---------------- */
  A.data = {
    /** Gaussian blobs. */
    blobs(seed, centers, n, sd) { const r = VCS.rng(seed); const o = []; centers.forEach((c, k) => { for (let i = 0; i < n; i++) o.push([r.normal(c[0], sd), r.normal(c[1], sd), k]); }); return o; },
    /** Two interleaving half-moons (non-spherical clusters). */
    moons(seed, n, noise) {
      const r = VCS.rng(seed); const o = [];
      for (let i = 0; i < n; i++) { const t = Math.PI * r.next(); o.push([3 + 2.6 * Math.cos(t) + r.normal(0, noise), 5.2 + 2.6 * Math.sin(t) * 0.9 + r.normal(0, noise), 0]); }
      for (let i = 0; i < n; i++) { const t = Math.PI * r.next(); o.push([5.6 - 2.6 * Math.cos(t) + r.normal(0, noise), 4.8 - 2.6 * Math.sin(t) * 0.9 + r.normal(0, noise), 1]); }
      return o;
    },
    /** Uniform noise points in a box. */
    noise(seed, n, x0, x1, y0, y1) { const r = VCS.rng(seed); return Array.from({ length: n }, () => [r.range(x0, x1), r.range(y0, y1), -1]); }
  };

  /* ---------------- K-Means ---------------- */
  /**
   * Run K-Means and record every phase for animation.
   * @param {Array<number[]>} P points
   * @param {number} k
   * @param {{seed:number, init:'random'|'kpp', maxIter:number, centroids?:number[][]}} o
   * @returns {Array<{phase:string, it:number, C:number[][], lab:number[], wcss:number, moved:number}>}
   */
  A.kmeansTrace = function (P, k, o = {}) {
    const r = VCS.rng(o.seed || 1); const maxIter = o.maxIter || 20;
    let C;
    if (o.centroids) C = o.centroids.map(c => c.slice());
    else if (o.init === 'kpp') {
      C = [P[Math.floor(r.next() * P.length)].slice(0, 2)];
      while (C.length < k) {
        const d2 = P.map(p => Math.min(...C.map(c => A.dist(p, c) ** 2)));
        const sum = d2.reduce((a, b) => a + b, 0); let t = r.next() * sum, i = 0;
        while (t > d2[i] && i < P.length - 1) { t -= d2[i]; i++; }
        C.push(P[i].slice(0, 2));
      }
    } else { const idx = new Set(); while (idx.size < k) idx.add(Math.floor(r.next() * P.length)); C = Array.from(idx).map(i => P[i].slice(0, 2)); }
    const trace = [{ phase: 'init', it: 0, C: C.map(c => c.slice()), lab: P.map(() => -1), wcss: NaN, moved: NaN }];
    let lab = P.map(() => -1);
    for (let it = 1; it <= maxIter; it++) {
      const nl = P.map(p => { let b = 0, bd = Infinity; C.forEach((c, j) => { const d = A.dist(p, c); if (d < bd) { bd = d; b = j; } }); return b; });
      const changed = nl.filter((l, i) => l !== lab[i]).length;
      lab = nl;
      trace.push({ phase: 'assign', it, C: C.map(c => c.slice()), lab: lab.slice(), wcss: A.wcss(P, lab, C), moved: changed });
      if (changed === 0 && it > 1) { trace[trace.length - 1].phase = 'converged'; break; }
      const NC = C.map((c, j) => { const m = P.filter((_, i) => lab[i] === j); return m.length ? [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length] : c.slice(); });
      const shift = NC.reduce((s, c, j) => s + A.dist(c, C[j]), 0);
      C = NC;
      trace.push({ phase: 'update', it, C: C.map(c => c.slice()), lab: lab.slice(), wcss: A.wcss(P, lab, C), moved: shift });
    }
    return trace;
  };
  /** Within-cluster sum of squares. */
  A.wcss = (P, lab, C) => P.reduce((s, p, i) => s + (lab[i] >= 0 ? A.dist(p, C[lab[i]]) ** 2 : 0), 0);

  /* ---------------- DBSCAN ---------------- */
  /**
   * DBSCAN with a recorded expansion order.
   * @returns {{lab:number[], type:string[], order:Array<{i:number, kind:string, c:number, nbrs:number[]}>, clusters:number}}
   */
  A.dbscan = function (P, eps, minPts) {
    const n = P.length, lab = new Array(n).fill(undefined), type = new Array(n).fill('noise');
    const nb = P.map(p => P.map((q, j) => (A.dist(p, q) <= eps ? j : -1)).filter(j => j >= 0));
    nb.forEach((l, i) => { if (l.length >= minPts) type[i] = 'core'; });
    const order = []; let c = -1;
    for (let i = 0; i < n; i++) {
      if (lab[i] !== undefined) continue;
      if (type[i] !== 'core') { lab[i] = -1; order.push({ i, kind: 'noise?', c: -1, nbrs: nb[i] }); continue; }
      c++; lab[i] = c; order.push({ i, kind: 'seed', c, nbrs: nb[i] });
      const queue = nb[i].slice();
      while (queue.length) {
        const j = queue.shift();
        if (lab[j] === -1) { lab[j] = c; type[j] = 'border'; order.push({ i: j, kind: 'border', c, nbrs: nb[j] }); }
        if (lab[j] !== undefined) continue;
        lab[j] = c;
        if (type[j] === 'core') { order.push({ i: j, kind: 'core', c, nbrs: nb[j] }); nb[j].forEach(q => queue.push(q)); }
        else { type[j] = 'border'; order.push({ i: j, kind: 'border', c, nbrs: nb[j] }); }
      }
    }
    lab.forEach((l, i) => { if (l === -1) type[i] = 'noise'; });
    return { lab, type, order, clusters: c + 1, nb };
  };

  /* ---------------- Agglomerative ---------------- */
  /**
   * Agglomerative clustering; returns merges in order.
   * @param {'single'|'complete'|'average'|'ward'} linkage
   * @returns {Array<{a:number, b:number, d:number, id:number, members:number[]}>} cluster ids: 0..n-1 are points, n.. new clusters
   */
  A.agglomerative = function (P, linkage) {
    let clusters = P.map((p, i) => ({ id: i, members: [i] }));
    const merges = []; let next = P.length;
    const D = (A1, B1) => {
      if (linkage === 'ward') {
        const ca = centroid(A1.members), cb = centroid(B1.members);
        const na = A1.members.length, nb = B1.members.length;
        return Math.sqrt((2 * na * nb) / (na + nb)) * A.dist(ca, cb);
      }
      let best = linkage === 'single' ? Infinity : linkage === 'complete' ? -Infinity : 0;
      for (const i of A1.members) for (const j of B1.members) {
        const d = A.dist(P[i], P[j]);
        if (linkage === 'single') best = Math.min(best, d); else if (linkage === 'complete') best = Math.max(best, d); else best += d;
      }
      return linkage === 'average' ? best / (A1.members.length * B1.members.length) : best;
    };
    const centroid = m => [m.reduce((s, i) => s + P[i][0], 0) / m.length, m.reduce((s, i) => s + P[i][1], 0) / m.length];
    while (clusters.length > 1) {
      let bi = 0, bj = 1, bd = Infinity;
      for (let i = 0; i < clusters.length; i++) for (let j = i + 1; j < clusters.length; j++) { const d = D(clusters[i], clusters[j]); if (d < bd) { bd = d; bi = i; bj = j; } }
      const a = clusters[bi], b = clusters[bj];
      const m = { id: next++, members: a.members.concat(b.members) };
      merges.push({ a: a.id, b: b.id, d: bd, id: m.id, members: m.members.slice() });
      clusters = clusters.filter((_, k) => k !== bi && k !== bj); clusters.push(m);
    }
    return merges;
  };
  /** Labels from the first (n − k) merges. */
  A.cutTree = function (n, merges, k) {
    const parent = {}; for (let i = 0; i < n; i++) parent[i] = i;
    const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    merges.slice(0, n - k).forEach(m => { parent[m.id] = m.id; parent[find(m.a)] = m.id; parent[find(m.b)] = m.id; });
    const roots = {}; let c = 0;
    return Array.from({ length: n }, (_, i) => { const r = find(i); if (roots[r] === undefined) roots[r] = c++; return roots[r]; });
  };

  /* ---------------- evaluation ---------------- */
  /** Mean silhouette coefficient (noise label −1 ignored). */
  A.silhouette = function (P, lab) {
    const ks = Array.from(new Set(lab.filter(l => l >= 0)));
    if (ks.length < 2) return 0;
    let s = 0, n = 0;
    P.forEach((p, i) => {
      if (lab[i] < 0) return;
      const own = P.filter((q, j) => j !== i && lab[j] === lab[i]);
      if (!own.length) return;
      const a = own.reduce((t, q) => t + A.dist(p, q), 0) / own.length;
      const b = Math.min(...ks.filter(k => k !== lab[i]).map(k => { const o = P.filter((q, j) => lab[j] === k); return o.reduce((t, q) => t + A.dist(p, q), 0) / o.length; }));
      s += (b - a) / Math.max(a, b); n++;
    });
    return n ? s / n : 0;
  };

  /* ---------------- Apriori & association rules ---------------- */
  /** Classic Han & Kamber AllElectronics transactions (I1..I5). */
  A.basket = {
    names: { I1: 'Bread', I2: 'Milk', I3: 'Butter', I4: 'Jam', I5: 'Eggs' },
    tx: [['T100', ['I1', 'I2', 'I5']], ['T200', ['I2', 'I4']], ['T300', ['I2', 'I3']], ['T400', ['I1', 'I2', 'I4']], ['T500', ['I1', 'I3']], ['T600', ['I2', 'I3']], ['T700', ['I1', 'I3']], ['T800', ['I1', 'I2', 'I3', 'I5']], ['T900', ['I1', 'I2', 'I3']]]
  };
  const key = s => s.slice().sort().join(',');
  /**
   * Apriori with a full trace of join, prune, count and filter for every level.
   * @param {string[][]} T transactions (item arrays)
   * @param {number} minSup minimum support COUNT
   * @returns {{levels:Array<{k:number, joined:string[][], pruned:Array<{set:string[], bad:string[]}>, C:Array<{set:string[], n:number}>, L:Array<{set:string[], n:number}>}>, sup:Object}}
   */
  A.apriori = function (T, minSup) {
    const count = s => T.filter(t => s.every(i => t.includes(i))).length;
    const items = Array.from(new Set(T.flat())).sort();
    const levels = []; const sup = {};
    let C = items.map(i => [i]);
    let k = 1, prevL = null;
    while (true) {
      let joined = C, pruned = [];
      if (k > 1) {
        joined = [];
        for (let a = 0; a < prevL.length; a++) for (let b = a + 1; b < prevL.length; b++) {
          const x = prevL[a].set, y = prevL[b].set;
          if (x.slice(0, k - 2).join() === y.slice(0, k - 2).join() && x[k - 2] < y[k - 2]) joined.push(x.concat(y[k - 2]));
        }
        const Lkeys = new Set(prevL.map(l => key(l.set)));
        const keep = [];
        joined.forEach(s => {
          const bad = s.map((_, i) => s.filter((__, j) => j !== i)).find(sub => !Lkeys.has(key(sub)));
          if (bad) pruned.push({ set: s, bad }); else keep.push(s);
        });
        C = keep;
      }
      const Cc = C.map(s => ({ set: s, n: count(s) }));
      Cc.forEach(c => { sup[key(c.set)] = c.n; });
      const L = Cc.filter(c => c.n >= minSup);
      levels.push({ k, joined, pruned, C: Cc, L });
      if (!L.length) break;
      prevL = L; k++;
      if (k > items.length) break;
    }
    return { levels, sup, count };
  };
  /**
   * Generate association rules X → Y from all frequent itemsets of size ≥ 2.
   * @returns {Array<{X:string[], Y:string[], sup:number, conf:number, lift:number, n:number}>}
   */
  A.rules = function (res, N) {
    const out = [];
    res.levels.forEach(l => l.L.forEach(f => {
      if (f.set.length < 2) return;
      const s = f.set, m = s.length;
      for (let mask = 1; mask < (1 << m) - 1; mask++) {
        const X = s.filter((_, i) => mask & (1 << i)), Y = s.filter((_, i) => !(mask & (1 << i)));
        const sx = res.count(X), sy = res.count(Y);
        out.push({ X, Y, n: f.n, sup: f.n / N, conf: f.n / sx, lift: (f.n / N) / ((sx / N) * (sy / N)), sx, sy });
      }
    }));
    return out;
  };

  /* ---------------- CART for 2-D numeric data (used by Random Forest) ---------------- */
  const giniOf = s => { if (!s.length) return 0; const p1 = s.filter(p => p[2]).length / s.length; return 1 - p1 * p1 - (1 - p1) * (1 - p1); };
  /**
   * Grow a binary classification tree on points [x, y, label].
   * @param {Object} o {maxDepth, minSize, mtry (features tried per split), rng}
   */
  A.cart = function (s, o, d = 0) {
    const p1 = s.filter(p => p[2]).length;
    const node = { pred: p1 * 2 >= s.length ? 1 : 0, n: s.length, d };
    if (d >= (o.maxDepth || 8) || s.length < (o.minSize || 2) || giniOf(s) === 0) return node;
    const feats = o.mtry === 1 && o.rng ? [o.rng.next() < 0.5 ? 0 : 1] : [0, 1];
    let best = null;
    for (const f of feats) {
      const vals = Array.from(new Set(s.map(p => p[f]))).sort((a, b) => a - b);
      for (let i = 1; i < vals.length; i++) {
        const th = (vals[i - 1] + vals[i]) / 2, L = s.filter(p => p[f] <= th), R = s.filter(p => p[f] > th);
        const g = (L.length * giniOf(L) + R.length * giniOf(R)) / s.length;
        if (!best || g < best.g) best = { f, th, g, L, R };
      }
    }
    if (!best || best.g >= giniOf(s) - 1e-12) return node;
    node.f = best.f; node.th = best.th; node.gainImp = (giniOf(s) - best.g) * s.length;
    node.l = A.cart(best.L, o, d + 1); node.r = A.cart(best.R, o, d + 1);
    return node;
  };
  A.predictTree = (n, p) => (n.f === undefined ? n.pred : p[n.f] <= n.th ? A.predictTree(n.l, p) : A.predictTree(n.r, p));
  /** Sum impurity decrease per feature (for feature importance). */
  A.importance = (n, acc = [0, 0]) => { if (n.f !== undefined) { acc[n.f] += n.gainImp; A.importance(n.l, acc); A.importance(n.r, acc); } return acc; };

  VCS.algo = A;
})();
