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

/* ---------------------------------------------------------
   Probability distributions (shared by statistics topics):
   pdf / cdf / inverse cdf for Normal, Student t, chi-square, F.
   lgamma: Lanczos; incomplete beta: Lentz continued fraction;
   incomplete gamma: series / continued fraction.
   --------------------------------------------------------- */
(function () {
  const VCS = window.VCS;
  const LG = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
    x -= 1; let a = 0.99999999999980993; const t = x + 7.5;
    for (let i = 0; i < 8; i++) a += LG[i] / (x + i + 1);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function betacf(a, b, x) {
    const FPMIN = 1e-300; let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-14) break;
    }
    return h;
  }
  /** Regularised incomplete beta I_x(a, b). */
  function ibeta(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  /** Regularised lower incomplete gamma P(a, x). */
  function igamma(a, x) {
    if (x <= 0) return 0;
    if (x < a + 1) { let sum = 1 / a, del = sum, ap = a; for (let n = 0; n < 500; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-15) break; } return sum * Math.exp(-x + a * Math.log(x) - lgamma(a)); }
    let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
    for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; }
    return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
  }
  function erf(x) { const s = Math.sign(x); return s * igamma(0.5, x * x); }
  const D = {
    lgamma, ibeta, igamma, erf,
    norm: { pdf: (x, m = 0, s = 1) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI)), cdf: (x, m = 0, s = 1) => 0.5 * (1 + erf((x - m) / (s * Math.SQRT2))) },
    t: { pdf: (x, v) => Math.exp(lgamma((v + 1) / 2) - lgamma(v / 2)) / Math.sqrt(v * Math.PI) * Math.pow(1 + x * x / v, -(v + 1) / 2), cdf: (x, v) => { const p = 0.5 * ibeta(v / (v + x * x), v / 2, 0.5); return x >= 0 ? 1 - p : p; } },
    chi2: { pdf: (x, k) => (x <= 0 ? 0 : Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.log(2) - lgamma(k / 2))), cdf: (x, k) => igamma(k / 2, x / 2) },
    f: { pdf: (x, a, b) => (x <= 0 ? 0 : Math.exp(0.5 * (a * Math.log(a * x) + b * Math.log(b) - (a + b) * Math.log(a * x + b)) - Math.log(x) - (lgamma(a / 2) + lgamma(b / 2) - lgamma((a + b) / 2)))), cdf: (x, a, b) => (x <= 0 ? 0 : ibeta(a * x / (a * x + b), a / 2, b / 2)) }
  };
  /** Inverse cdf by bracketing + bisection (monotone cdf). */
  D.inv = function (cdf, p, lo, hi) {
    while (cdf(lo) > p) lo = lo < 0 ? lo * 2 : lo - 1;
    while (cdf(hi) < p) hi = hi > 0 ? hi * 2 : hi + 1;
    for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (cdf(m) < p) lo = m; else hi = m; if (hi - lo < 1e-12) break; }
    return (lo + hi) / 2;
  };
  D.norm.inv = (p, m = 0, s = 1) => m + s * D.inv(x => D.norm.cdf(x), p, -10, 10);
  D.t.inv = (p, v) => D.inv(x => D.t.cdf(x, v), p, -50, 50);
  D.chi2.inv = (p, k) => D.inv(x => D.chi2.cdf(x, k), p, 0, Math.max(10, 4 * k));
  D.f.inv = (p, a, b) => D.inv(x => D.f.cdf(x, a, b), p, 0, 20);
  VCS.dist = D;
})();

/* ---- Graph toolkit shared by the graph-theory topics: parse edge lists, adjacency, SVG drawing ---- */
(function () {
  const VCS = window.VCS;
  /**
   * Parse lines like "A B 4", "A-B 4", "A->B 3" (directed), "A" (isolated vertex) and "@A 120 80" (position).
   * Returns {nodes, edges: [{u, v, w, id}], directed, pos}.
   */
  function parse(text, opts) {
    const nodes = [], edges = [], pos = {}, seen = new Set();
    let directed = !!(opts && opts.directed);
    const addN = n => { if (!seen.has(n)) { seen.add(n); nodes.push(n); } };
    text.split('\n').map(l => l.replace(/#.*$/, '').trim()).filter(Boolean).forEach((line, li) => {
      if (line.startsWith('@')) { const [n, x, y] = line.slice(1).trim().split(/[\s,]+/); if (!n || !isFinite(+x) || !isFinite(+y)) throw new Error(`line ${li + 1}: write positions as “@A 120 80”`); pos[n] = [+x, +y]; addN(n); return; }
      let m = line.match(/^([\w']+)\s*(->|-|\s)\s*([\w']+)(?:\s+(-?[\d.]+))?$/);
      if (!m) { if (/^[\w']+$/.test(line)) { addN(line); return; } throw new Error(`line ${li + 1}: “${line}” — write an edge as “A B 4” or “A->B 4”`); }
      const [, u, op, v, w] = m;
      if (op === '->') directed = true;
      addN(u); addN(v);
      edges.push({ u, v, w: w == null ? 1 : +w, id: edges.length, weighted: w != null });
    });
    if (!nodes.length) throw new Error('the graph is empty');
    return { nodes, edges, directed, pos, weighted: edges.some(e => e.weighted) };
  }
  /** Fill missing positions on a circle inside a w × h box. */
  function layout(G, w, h) {
    const miss = G.nodes.filter(n => !G.pos[n]), cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2 - 40;
    miss.forEach((n, i) => { const a = -Math.PI / 2 + 2 * Math.PI * i / miss.length; G.pos[n] = [Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))]; });
    return G;
  }
  /** Adjacency lists: node → [{to, w, id}]. Undirected edges appear in both directions. */
  function adj(G) {
    const A = {}; G.nodes.forEach(n => { A[n] = []; });
    G.edges.forEach(e => { A[e.u].push({ to: e.v, w: e.w, id: e.id }); if (!G.directed && e.u !== e.v) A[e.v].push({ to: e.u, w: e.w, id: e.id }); });
    return A;
  }
  const deg = G => { const d = {}; G.nodes.forEach(n => { d[n] = 0; }); G.edges.forEach(e => { d[e.u]++; d[e.v]++; }); return d; };
  function components(G) {
    const A = adj(G), comp = {}; let k = 0;
    G.nodes.forEach(s => { if (comp[s] != null) return; const st = [s]; comp[s] = k; while (st.length) { const x = st.pop(); A[x].forEach(({ to }) => { if (comp[to] == null) { comp[to] = k; st.push(to); } }); if (G.directed) G.edges.filter(e => e.v === x).forEach(e => { if (comp[e.u] == null) { comp[e.u] = k; st.push(e.u); } }); } k++; });
    return { comp, count: k };
  }
  /**
   * Draw a graph as SVG. o: {w, h, node(n) → {fill, stroke, label, sub, ring}, edge(e) → {color, width, dash, label, hide, arrow}}.
   */
  function svg(G, o) {
    o = o || {};
    const W = o.w || 600, H = o.h || 400, R = o.r || 20, P = G.pos;
    const pairCount = {}, pairIdx = {};
    G.edges.forEach(e => { const k = [e.u, e.v].sort().join('|'); pairCount[k] = (pairCount[k] || 0) + 1; });
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="${o.label || 'Graph'}"><defs><marker id="${o.id || 'g'}-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>`;
    let labels = '';
    G.edges.forEach(e => {
      const st = Object.assign({ color: 'var(--border-strong)', width: 2.2 }, o.edge ? o.edge(e) : {});
      if (st.hide) return;
      const [x1, y1] = P[e.u], [x2, y2] = P[e.v], k = [e.u, e.v].sort().join('|');
      const idx = pairIdx[k] = (pairIdx[k] || 0) + 1, cnt = pairCount[k];
      const arrow = G.directed || st.arrow ? ` marker-end="url(#${o.id || 'g'}-arr)"` : '';
      const dash = st.dash ? ` stroke-dasharray="${st.dash}"` : '';
      let lx, ly;
      if (e.u === e.v) {
        s += `<circle cx="${x1}" cy="${y1 - R - 14}" r="15" fill="none" stroke="${st.color}" stroke-width="${st.width}"${dash}/>`;
        lx = x1; ly = y1 - R - 36;
      } else {
        const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        const off = cnt > 1 ? (idx - (cnt + 1) / 2) * 34 : (G.directed && G.edges.some(f => f.u === e.v && f.v === e.u) ? 16 : 0);
        const sx = x1 + ux * R, sy = y1 + uy * R, ex = x2 - ux * (R + (arrow ? 2 : 0)), ey = y2 - uy * (R + (arrow ? 2 : 0));
        if (off) { const mx = (x1 + x2) / 2 - uy * off, my = (y1 + y2) / 2 + ux * off; s += `<path d="M${sx},${sy} Q${mx},${my} ${ex},${ey}" fill="none" stroke="${st.color}" stroke-width="${st.width}"${dash}${arrow}/>`; lx = (x1 + x2) / 4 + mx / 2; ly = (y1 + y2) / 4 + my / 2; }
        else { s += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${st.color}" stroke-width="${st.width}"${dash}${arrow}/>`; lx = (x1 + x2) / 2; ly = (y1 + y2) / 2; }
      }
      const lab = st.label != null ? st.label : (G.weighted ? e.w : null);
      if (lab != null && lab !== '') labels += `<g pointer-events="none"><rect x="${lx - 13}" y="${ly - 10}" width="26" height="19" rx="5" fill="var(--surface)" stroke="${st.color}" stroke-width="1"/><text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">${lab}</text></g>`;
    });
    s += labels;
    G.nodes.forEach(n => {
      const st = Object.assign({ fill: 'var(--surface)', stroke: 'var(--tp, #2563eb)', label: n, text: 'var(--text)' }, o.node ? o.node(n) : {});
      const [x, y] = P[n];
      if (st.ring) s += `<circle cx="${x}" cy="${y}" r="${R + 6}" fill="none" stroke="${st.ring}" stroke-width="3"/>`;
      s += `<circle class="g-node" data-n="${n}" cx="${x}" cy="${y}" r="${R}" fill="${st.fill}" stroke="${st.stroke}" stroke-width="2.5"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="16" font-weight="800" fill="${st.text}" pointer-events="none">${st.label}</text>`;
      if (st.sub != null) s += `<text x="${x}" y="${y + R + 16}" text-anchor="middle" font-size="12" font-weight="700" fill="${st.subColor || 'var(--muted)'}" pointer-events="none">${st.sub}</text>`;
    });
    return s + '</svg>';
  }
  VCS.G = { parse, layout, adj, deg, components, svg };
})();

/* ---------- Linear algebra: exact fractions, row reduction with a step log, and numeric routines ---------- */
(function () {
  const VCS = window.VCS;
  const g = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  /** Exact rational p/q with q > 0, kept in lowest terms. */
  const Q = (p, q = 1) => { if (q < 0) { p = -p; q = -q; } const d = g(p, q); return { p: p / d, q: q / d }; };
  const fromNum = x => { if (typeof x === 'object') return x; if (Number.isInteger(x)) return Q(x, 1); let q = 1; while (!Number.isInteger(+(x * q).toFixed(9)) && q < 1e6) q *= 10; return Q(Math.round(x * q), q); };
  const add = (a, b) => Q(a.p * b.q + b.p * a.q, a.q * b.q), sub = (a, b) => Q(a.p * b.q - b.p * a.q, a.q * b.q);
  const mul = (a, b) => Q(a.p * b.p, a.q * b.q), div = (a, b) => Q(a.p * b.q, a.q * b.p), neg = a => Q(-a.p, a.q);
  const isZ = a => a.p === 0, val = a => a.p / a.q;
  const str = a => (a.q === 1 ? String(a.p) : `${a.p}/${a.q}`).replace('-', '−');
  const parse = s => { s = String(s).trim().replace('−', '-'); if (s.includes('/')) { const [p, q] = s.split('/').map(Number); return Q(p, q); } return fromNum(Number(s)); };
  const toQ = M => M.map(r => r.map(fromNum)), toN = M => M.map(r => r.map(val));
  const fmtRow = r => r.map(str);
  /**
   * Reduced row echelon form by Gauss–Jordan elimination, logging every elementary row operation.
   * cols = number of coefficient columns to pivot on (default: all; pass n for an augmented [A | b]).
   */
  function rref(A, cols) {
    let M = toQ(A).map(r => r.slice()); const m = M.length, n = cols == null ? M[0].length : cols, steps = [], pivots = [];
    const snap = () => M.map(r => r.slice());
    let row = 0;
    for (let c = 0; c < n && row < m; c++) {
      let p = row; while (p < m && isZ(M[p][c])) p++;
      if (p === m) continue;
      if (p !== row) { [M[p], M[row]] = [M[row], M[p]]; steps.push({ op: 'swap', i: row, j: p, c, text: `R${row + 1} ↔ R${p + 1}`, M: snap() }); }
      const pv = M[row][c];
      if (!(pv.p === 1 && pv.q === 1)) { M[row] = M[row].map(x => div(x, pv)); steps.push({ op: 'scale', i: row, k: Q(pv.q, pv.p), c, text: `R${row + 1} ← (${str(Q(pv.q, pv.p))})·R${row + 1}`, M: snap() }); }
      for (let r = 0; r < m; r++) if (r !== row && !isZ(M[r][c])) { const f = M[r][c]; M[r] = M[r].map((x, j) => sub(x, mul(f, M[row][j]))); steps.push({ op: 'add', i: r, j: row, k: neg(f), c, text: `R${r + 1} ← R${r + 1} ${f.p > 0 ? '−' : '+'} ${str(Q(Math.abs(f.p), f.q))}·R${row + 1}`, M: snap() }); }
      pivots.push(c); row++;
    }
    return { R: M, steps, pivots, rank: pivots.length, free: [...Array(n).keys()].filter(c => !pivots.includes(c)) };
  }
  /** Basis of the null space of A (exact), from its RREF: one vector per free column. */
  function nullspace(A) {
    const n = A[0].length, r = rref(A);
    return r.free.map(f => { const v = Array(n).fill(Q(0)); v[f] = Q(1); r.pivots.forEach((pc, i) => { v[pc] = neg(r.R[i][f]); }); return v; });
  }
  /** Exact determinant by elimination (tracks swaps and pivots). */
  function det(A) {
    let M = toQ(A).map(r => r.slice()), n = M.length, d = Q(1);
    for (let c = 0; c < n; c++) { let p = c; while (p < n && isZ(M[p][c])) p++; if (p === n) return Q(0); if (p !== c) { [M[p], M[c]] = [M[c], M[p]]; d = neg(d); } d = mul(d, M[c][c]); for (let r = c + 1; r < n; r++) { const f = div(M[r][c], M[c][c]); M[r] = M[r].map((x, j) => sub(x, mul(f, M[c][j]))); } }
    return d;
  }
  /** Exact inverse via RREF of [A | I]; null if singular. */
  function inverse(A) { const n = A.length, aug = A.map((r, i) => [...r.map(fromNum), ...Array(n).fill(0).map((_, j) => Q(i === j ? 1 : 0))]), R = rref(aug, n); return R.rank < n ? null : { inv: R.R.map(r => r.slice(n)), steps: R.steps }; }
  // numeric helpers
  const T = A => A[0].map((_, j) => A.map(r => r[j]));
  const mm = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
  const mv = (A, v) => A.map(r => r.reduce((s, x, k) => s + x * v[k], 0));
  const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0), norm = u => Math.sqrt(dot(u, u));
  /** Classical Gram–Schmidt with a log of projections; returns orthogonal u, orthonormal e, and R for A = QR. */
  function gramSchmidt(vs) {
    const u = [], e = [], log = [];
    vs.forEach((v, k) => { let w = v.slice(); const pr = []; for (let j = 0; j < u.length; j++) { const c = dot(v, u[j]) / dot(u[j], u[j]); pr.push({ j, c, proj: u[j].map(x => x * c) }); w = w.map((x, i) => x - c * u[j][i]); } const nz = norm(w) > 1e-10; log.push({ k, v, pr, w, dependent: !nz }); if (nz) { u.push(w); e.push(w.map(x => x / norm(w))); } });
    const R = e.map((q, i) => vs.map((v, j) => (j >= i ? dot(q, v) : 0)));
    return { u, e, log, R };
  }
  /** Symmetric eigen-decomposition by cyclic Jacobi rotations: values sorted descending, vectors as columns. */
  function eigSym(S) {
    const n = S.length; let A = S.map(r => r.slice()), V = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
    for (let sweep = 0; sweep < 100; sweep++) {
      let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2;
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-15) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
        for (let k = 0; k < n; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
        for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
      }
    }
    const idx = [...Array(n).keys()].sort((a, b) => A[b][b] - A[a][a]);
    const vec = idx.map(i => { const v = V.map(r => r[i]); const k = v.findIndex(x => Math.abs(x) > 1e-9); return k >= 0 && v[k] < 0 ? v.map(x => -x) : v; });
    return { values: idx.map(i => A[i][i]), vectors: vec };
  }
  /** Characteristic polynomial coefficients [1, c1, …, cn] of det(λI − A) by Faddeev–LeVerrier. */
  function charPoly(A) { const n = A.length; let M = A.map(r => r.map(() => 0)); const c = [1]; for (let k = 1; k <= n; k++) { M = mm(A, M).map((r, i) => r.map((x, j) => x + (i === j ? c[k - 1] : 0))); const AM = mm(A, M); c.push(-AM.reduce((s, r, i) => s + r[i], 0) / k); } return c; }
  /** Thin SVD from the eigen-decomposition of AᵀA: A = U Σ Vᵀ. */
  function svd(A) { const E = eigSym(mm(T(A), A)), s = E.values.map(l => Math.sqrt(Math.max(0, l))), V = E.vectors, U = V.map((v, i) => (s[i] > 1e-12 ? mv(A, v).map(x => x / s[i]) : null)); return { s, V, U }; }
  const r6 = v => Math.round(v * 1e6) / 1e6;
  /** Full eigen-analysis of a real 2×2 matrix. */
  function eig2(M) {
    const [[a, b], [c, d]] = M, tr = a + d, det = a * d - b * c, disc = tr * tr - 4 * det;
    if (disc < -1e-12) { const re = tr / 2, im = Math.sqrt(-disc) / 2; return { tr, det, disc, complex: true, values: [{ re, im }, { re, im: -im }], diagonalisable: 'over ℂ only', vectors: [] }; }
    const s = Math.sqrt(Math.max(0, disc)), l1 = r6((tr + s) / 2), l2 = r6((tr - s) / 2), vals = Math.abs(l1 - l2) < 1e-9 ? [l1] : [l1, l2];
    const vecFor = l => { const A = [[a - l, b], [c, d - l]].map(row => row.map(r6)); const ns = nullspace(A).map(v => v.map(val)); return ns.map(v => { const n = Math.hypot(...v); return v.map(x => x / n); }); };
    const spaces = vals.map(l => ({ l, alg: vals.length === 1 ? 2 : 1, vecs: vecFor(l) }));
    spaces.forEach(sp => { sp.geo = sp.vecs.length; });
    const diag = spaces.every(sp => sp.geo === sp.alg);
    return { tr, det, disc, complex: false, values: vals, spaces, diagonalisable: diag, vectors: spaces.flatMap(sp => sp.vecs.map(v => ({ l: sp.l, v }))) };
  }
  VCS.la = { eig2, Q, fromNum, add, sub, mul, div, neg, isZ, val, str, parse, toQ, toN, fmtRow, rref, nullspace, det, inverse, T, mm, mv, dot, norm, gramSchmidt, eigSym, charPoly, svd };
})();

/* ---- Shared machine-learning helpers: dense solver, ridge polynomial fits, seeded data, k-fold splits, summary statistics ---- */
(function () {
  const VCS = window.VCS;
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
  /** Solve A x = b (dense, Gaussian elimination with partial pivoting). */
  function solve(A, b) {
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    const x = Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
    return x;
  }
  /** Degree-d polynomial on x rescaled to [−1, 1]; ridge penalty lam on every coefficient except the intercept. */
  function polyFit(xs, ys, d, lam = 0, lo = 0, hi = 1) {
    const u = x => 2 * (x - lo) / (hi - lo) - 1, feats = x => { const z = u(x); return [...Array(d + 1)].map((_, j) => z ** j); };
    const X = xs.map(feats), p = d + 1, G = [...Array(p)].map(() => Array(p).fill(0)), v = Array(p).fill(0);
    X.forEach((row, i) => { for (let a = 0; a < p; a++) { v[a] += row[a] * ys[i]; for (let b = 0; b < p; b++) G[a][b] += row[a] * row[b]; } });
    for (let a = 1; a < p; a++) G[a][a] += lam;
    const beta = solve(G, v), predict = x => feats(x).reduce((s, f, j) => s + f * beta[j], 0);
    return { beta, predict, d, lam };
  }
  const mse = (f, xs, ys) => mean(xs.map((x, i) => (f(x) - ys[i]) ** 2));
  const truth = x => Math.sin(2 * Math.PI * x);
  /** n points, x uniform on [0, 1], y = f(x) + noise·N(0, 1). */
  function makeData(n, seed, noise, f = truth) { const r = VCS.rng(seed), xs = [], ys = []; for (let i = 0; i < n; i++) { const x = r.next(); xs.push(x); ys.push(f(x) + noise * r.normal()); } return { xs, ys }; }
  function shuffle(n, seed) { const r = VCS.rng(seed), a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /** k folds of a shuffled index list, sizes differing by at most one. */
  function folds(n, k, seed = 1) { const a = shuffle(n, seed), out = [...Array(k)].map(() => []); a.forEach((idx, p) => out[Math.floor(p * k / n)].push(idx)); return out; }
  /** Stratified folds: deal each class's shuffled indices round-robin. */
  function stratified(labels, k, seed = 1) { const out = [...Array(k)].map(() => []); let c = 0; [...new Set(labels)].sort().forEach(lab => { shuffle(labels.length, seed + 7).filter(i => labels[i] === lab).forEach(i => { out[c % k].push(i); c++; }); }); return out; }
  /** k-fold cross-validation of a fitting function fit(xs, ys) → {predict}. */
  function crossVal(xs, ys, k, fit, seed = 1) {
    const F = folds(xs.length, k, seed), scores = F.map(val => { const tr = xs.map((_, i) => i).filter(i => !val.includes(i)), m = fit(tr.map(i => xs[i]), tr.map(i => ys[i])); return mse(m.predict, val.map(i => xs[i]), val.map(i => ys[i])); });
    return { folds: F, scores, mean: mean(scores), se: sd(scores) / Math.sqrt(k) };
  }
  VCS.ml = { mean, sd, solve, polyFit, mse, truth, makeData, shuffle, folds, stratified, crossVal };
})();

/* ---- Shared grammar helpers (languages & compilers topics) ---- */
(function () {
  const VCS = window.VCS;
  const isNT = s => /^[A-Z][A-Za-z']*$/.test(s);
  /** Grammar text: one nonterminal per line, "A -> x y | z" (ε for empty); symbols separated by spaces. */
  function grammar(text) {
    const rules = [];
    text.trim().split('\n').forEach(line => { const [l, r] = line.split('->').map(s => s.trim()); r.split('|').forEach(alt => rules.push([l, alt.trim() === 'ε' ? [] : alt.trim().split(/\s+/)])); });
    const nts = [...new Set(rules.map(r => r[0]))], terms = [...new Set(rules.flatMap(r => r[1]).filter(s => !isNT(s)))];
    return { rules, start: rules[0][0], nts, terms };
  }
  const ruleStr = r => `${r[0]} → ${r[1].join(' ') || 'ε'}`;
  const show = g => g.nts.map(A => `${A} → ${g.rules.filter(r => r[0] === A).map(r => r[1].join(' ') || 'ε').join(' | ')}`);
  VCS.gram = { isNT, grammar, ruleStr, show };
})();

/* RPAL subset: lexer, recursive-descent parser (AST), standardizer (ST), control structures and the CSE machine — shared by the standardization and CSE machine topics */
(function () {
  const VCS = window.VCS;
  const KW = new Set(['let', 'in', 'fn', 'where', 'aug', 'or', 'not', 'gr', 'ge', 'ls', 'le', 'eq', 'ne', 'true', 'false', 'nil', 'dummy', 'within', 'and', 'rec']);
  const SYM = { '>=': 'ge', '<=': 'le', '>': 'gr', '<': 'ls', '~=': 'ne' };
  function lex(src) {
    const out = [], re = /\s*(?:(\/\/[^\n]*)|([A-Za-z][A-Za-z0-9_]*)|(\d+)|('(?:[^'\\]|\\.)*')|(->|\*\*|>=|<=|~=|[-+*\/<>&.@=|(),]))/y;
    let m, i = 0;
    while (i < src.length) {
      if (!src.slice(i).trim()) break;
      re.lastIndex = i; m = re.exec(src); if (!m) throw new Error(`unexpected character “${src.slice(i).trim()[0]}”`);
      i = re.lastIndex; if (m[1]) continue;
      if (m[2]) out.push(KW.has(m[2]) ? { t: m[2], v: m[2] } : { t: 'id', v: m[2] });
      else if (m[3]) out.push({ t: 'int', v: +m[3] });
      else if (m[4]) out.push({ t: 'str', v: m[4].slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t') });
      else out.push({ t: SYM[m[5]] || m[5], v: m[5] });
    }
    out.push({ t: '$', v: '' }); return out;
  }
  const N = (label, ...kids) => ({ label, kids });
  const leaf = tk => N(tk.t === 'id' ? `<ID:${tk.v}>` : tk.t === 'int' ? `<INT:${tk.v}>` : tk.t === 'str' ? `<STR:'${tk.v}'>` : `<${tk.t}>`);
  /** Parse RPAL (subset without the 'as' type tests) into the standard RPAL AST. */
  function parse(src) {
    const ts = lex(src); let p = 0;
    const peek = () => ts[p].t, eat = t => { if (ts[p].t !== t) throw new Error(`expected “${t}” but saw “${ts[p].v || 'end'}” (token ${p + 1})`); return ts[p++]; };
    const RN = new Set(['id', 'int', 'str', 'true', 'false', 'nil', 'dummy', '(']);
    function E() {
      if (peek() === 'let') { p++; const d = D(); eat('in'); return N('let', d, E()); }
      if (peek() === 'fn') { p++; const vs = []; do vs.push(Vb()); while (peek() !== '.'); eat('.'); return N('lambda', ...vs, E()); }
      return Ew();
    }
    function Ew() { const t = T(); if (peek() === 'where') { p++; return N('where', t, Dr()); } return t; }
    function T() { const xs = [Ta()]; while (peek() === ',') { p++; xs.push(Ta()); } return xs.length > 1 ? N('tau', ...xs) : xs[0]; }
    function Ta() { let a = Tc(); while (peek() === 'aug') { p++; a = N('aug', a, Tc()); } return a; }
    function Tc() { const b = B(); if (peek() === '->') { p++; const x = Tc(); eat('|'); return N('->', b, x, Tc()); } return b; }
    function B() { let a = Bt(); while (peek() === 'or') { p++; a = N('or', a, Bt()); } return a; }
    function Bt() { let a = Bs(); while (peek() === '&') { p++; a = N('&', a, Bs()); } return a; }
    function Bs() { if (peek() === 'not') { p++; return N('not', Bp()); } return Bp(); }
    function Bp() { const a = A(); const op = peek(); if (['gr', 'ge', 'ls', 'le', 'eq', 'ne'].includes(op)) { p++; return N(op, a, A()); } return a; }
    function A() {
      let a; if (peek() === '+') { p++; a = At(); } else if (peek() === '-') { p++; a = N('neg', At()); } else a = At();
      while (peek() === '+' || peek() === '-') { const op = ts[p++].t; a = N(op, a, At()); } return a;
    }
    function At() { let a = Af(); while (peek() === '*' || peek() === '/') { const op = ts[p++].t; a = N(op, a, Af()); } return a; }
    function Af() { const a = Ap(); if (peek() === '**') { p++; return N('**', a, Af()); } return a; }
    function Ap() { let a = R(); while (peek() === '@') { p++; const f = leaf(eat('id')); a = N('@', a, f, R()); } return a; }
    function R() { let a = Rn(); while (RN.has(peek())) a = N('gamma', a, Rn()); return a; }
    function Rn() {
      const k = peek();
      if (k === '(') { p++; const e = E(); eat(')'); return e; }
      if (RN.has(k)) return leaf(ts[p++]);
      throw new Error(`expected an operand but saw “${ts[p].v || 'end'}” (token ${p + 1})`);
    }
    function D() { const a = Da(); if (peek() === 'within') { p++; return N('within', a, D()); } return a; }
    function Da() { const xs = [Dr()]; while (peek() === 'and') { p++; xs.push(Dr()); } return xs.length > 1 ? N('and', ...xs) : xs[0]; }
    function Dr() { if (peek() === 'rec') { p++; return N('rec', Db()); } return Db(); }
    function Db() {
      if (peek() === '(') { p++; const d = D(); eat(')'); return d; }
      const id = leaf(eat('id'));
      if (peek() === '=' || peek() === ',') { const vl = [id]; while (peek() === ',') { p++; vl.push(leaf(eat('id'))); } eat('='); return N('=', vl.length > 1 ? N(',', ...vl) : id, E()); }
      const vs = []; do vs.push(Vb()); while (peek() !== '='); eat('='); return N('function_form', id, ...vs, E());
    }
    function Vb() {
      if (peek() === 'id') return leaf(ts[p++]);
      eat('('); if (peek() === ')') { p++; return N('()'); }
      const vl = [leaf(eat('id'))]; while (peek() === ',') { p++; vl.push(leaf(eat('id'))); } eat(')'); return vl.length > 1 ? N(',', ...vl) : vl[0];
    }
    const ast = E(); if (peek() !== '$') throw new Error(`unexpected “${ts[p].v}” after the end of the program (token ${p + 1})`);
    return { ast, tokens: ts.length - 1 };
  }
  const clone = n => ({ label: n.label, kids: n.kids.map(clone) });
  const size = n => 1 + n.kids.reduce((s, k) => s + size(k), 0);
  /** RPAL's dot-indented tree listing. */
  const dots = (n, d = 0) => [('.'.repeat(d)) + n.label, ...n.kids.flatMap(k => dots(k, d + 1))];
  const RULES = {
    let: 'let(= (X, E), P)  ⇒  γ(λ(X, P), E)',
    where: 'where(P, = (X, E))  ⇒  γ(λ(X, P), E)',
    function_form: 'fcn_form(P, V₁ … Vₙ, E)  ⇒  =(P, λ(V₁, … λ(Vₙ, E)))',
    lambda: 'λ(V₁ … Vₙ, E)  ⇒  λ(V₁, λ(V₂, … E))',
    within: 'within(=(X₁, E₁), =(X₂, E₂))  ⇒  =(X₂, γ(λ(X₁, E₂), E₁))',
    and: 'and(=(X₁, E₁) … =(Xₙ, Eₙ))  ⇒  =(,(X₁ … Xₙ), τ(E₁ … Eₙ))',
    rec: 'rec(=(X, E))  ⇒  =(X, γ(Y*, λ(X, E)))',
    '@': '@(E₁, N, E₂)  ⇒  γ(γ(N, E₁), E₂)'
  };
  /** Post-order standardization; records every rewrite with a snapshot. */
  function standardize(ast) {
    const root = { label: 'ROOT', kids: [clone(ast)] }, steps = [];
    const lam = (vs, body) => vs.reduceRight((b, v) => N('lambda', v, b), body);
    function st(n) {
      n.kids.forEach(st);
      const k = n.kids; let out = null;
      if (n.label === 'let' && k[0].label === '=') out = N('gamma', N('lambda', k[0].kids[0], k[1]), k[0].kids[1]);
      else if (n.label === 'where' && k[1].label === '=') out = N('gamma', N('lambda', k[1].kids[0], k[0]), k[1].kids[1]);
      else if (n.label === 'function_form') out = N('=', k[0], lam(k.slice(1, -1), k[k.length - 1]));
      else if (n.label === 'lambda' && k.length > 2) out = lam(k.slice(0, -1), k[k.length - 1]);
      else if (n.label === 'within') out = N('=', k[1].kids[0], N('gamma', N('lambda', k[0].kids[0], k[1].kids[1]), k[0].kids[1]));
      else if (n.label === 'and') out = N('=', N(',', ...k.map(d => d.kids[0])), N('tau', ...k.map(d => d.kids[1])));
      else if (n.label === 'rec') out = N('=', clone(k[0].kids[0]), N('gamma', N('<Y*>'), N('lambda', k[0].kids[0], k[0].kids[1])));
      else if (n.label === '@') out = N('gamma', N('gamma', k[1], k[0]), k[2]);
      if (out) {
        const rule = n.label, before = clone(n); n.label = out.label; n.kids = out.kids; n.mark = steps.length + 1;
        steps.push({ rule, text: RULES[rule], before, after: clone(n), tree: clone(root.kids[0]), node: n });
      }
    }
    st(root.kids[0]);
    return { st: root.kids[0], steps };
  }
  /** Flatten a standardized tree into control structures δ0, δ1, … */
  function control(stree) {
    const deltas = [];
    function make(n) { const k = deltas.length, d = { k, items: [] }; deltas.push(d); flat(n, d.items); return k; }
    function flat(n, out) {
      const L = n.label;
      if (L === 'lambda') { const v = n.kids[0], vars = v.label === ',' ? v.kids.map(x => x.label.slice(4, -1)) : v.label === '()' ? ['()'] : [v.label.slice(4, -1)]; const it = { t: 'lambda', vars, k: -1 }; out.push(it); it.k = make(n.kids[1]); return; }
      if (L === '->') { const th = { t: 'delta', k: -1 }, el = { t: 'delta', k: -1 }; out.push(th, el, { t: 'beta' }); th.k = make(n.kids[1]); el.k = make(n.kids[2]); flat(n.kids[0], out); return; }
      if (L === 'tau') { out.push({ t: 'tau', n: n.kids.length }); n.kids.forEach(c => flat(c, out)); return; }
      if (L === 'gamma') { out.push({ t: 'gamma' }); n.kids.forEach(c => flat(c, out)); return; }
      let m;
      if ((m = /^<ID:(.*)>$/.exec(L))) { out.push({ t: 'id', v: m[1] }); return; }
      if ((m = /^<INT:(.*)>$/.exec(L))) { out.push({ t: 'val', v: +m[1] }); return; }
      if ((m = /^<STR:'([\s\S]*)'>$/.exec(L))) { out.push({ t: 'val', v: { str: m[1] } }); return; }
      if (L === '<true>' || L === '<false>') { out.push({ t: 'val', v: L === '<true>' }); return; }
      if (L === '<nil>') { out.push({ t: 'val', v: { tuple: [] } }); return; }
      if (L === '<dummy>') { out.push({ t: 'val', v: { dummy: 1 } }); return; }
      if (L === '<Y*>') { out.push({ t: 'ystar' }); return; }
      if (['neg', 'not'].includes(L)) { out.push({ t: 'uop', op: L }); flat(n.kids[0], out); return; }
      out.push({ t: 'op', op: L }); n.kids.forEach(c => flat(c, out));
    }
    make(stree); return deltas;
  }
  const isTup = v => v && typeof v === 'object' && Array.isArray(v.tuple);
  function show(v) {
    if (v == null) return '?';
    if (typeof v === 'number') return String(v);
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (v.str != null) return v.str;
    if (v.dummy) return 'dummy';
    if (isTup(v)) return v.tuple.length ? '(' + v.tuple.map(show).join(', ') + ')' : 'nil';
    if (v.clo) return `[λ${v.clo.vars.join(',')} δ${v.clo.k} e${v.env.id}]`;
    if (v.eta) return `[η${v.eta.vars.join(',')} δ${v.eta.k} e${v.env.id}]`;
    if (v.ystar) return 'Y*';
    if (v.prim) return v.args.length ? `${v.prim}(${v.args.map(show).join(',')})` : v.prim;
    if (v.env) return `e${v.env.id}`;
    return '?';
  }
  const showItem = it => it.t === 'lambda' ? `λ${it.k}^${it.vars.join(',')}` : it.t === 'delta' ? `δ${it.k}` : it.t === 'beta' ? 'β' : it.t === 'tau' ? `τ${it.n}` : it.t === 'gamma' ? 'γ' : it.t === 'id' ? it.v : it.t === 'val' ? (typeof it.v === 'object' && it.v.str != null ? `'${it.v.str}'` : show(it.v)) : it.t === 'ystar' ? 'Y*' : it.t === 'env' ? `e${it.e.id}` : it.op;
  const PRIMS = { Print: 1, print: 1, Order: 1, Null: 1, Isinteger: 1, Istuple: 1, Isstring: 1, Stem: 1, Stern: 1, Conc: 2, ItoS: 1 };
  /** Run the CSE machine; returns every step (rule, control, stack, env) and the printed output. */
  function run(deltas, limit = 4000) {
    let envId = 0; const env0 = { id: envId++, vars: {}, parent: null, prims: true };
    const envs = [env0]; const lookup = (e, x) => { for (let q = e; q; q = q.parent) if (x in q.vars) return q.vars[x]; if (x in PRIMS) return { prim: x, args: [] }; throw new Error(`unbound identifier ${x}`); };
    const C = [{ t: 'env', e: env0 }, ...deltas[0].items], S = [{ env: env0 }], out = [], steps = [];
    let cur = env0, guard = 0;
    const snap = (rule, note) => steps.push({ rule, note, C: C.map(showItem), S: S.map(show), env: cur.id });
    snap(0, 'start: e0 on control and stack, δ0 loaded');
    function prim(f, args) {
      const a = args[0];
      switch (f) {
        case 'Print': case 'print': out.push(show(a)); return { dummy: 1 };
        case 'Order': if (!isTup(a)) throw new Error('Order needs a tuple'); return a.tuple.length;
        case 'Null': return isTup(a) && !a.tuple.length;
        case 'Isinteger': return typeof a === 'number'; case 'Istuple': return isTup(a); case 'Isstring': return a && a.str != null;
        case 'Stem': return { str: a.str.slice(0, 1) }; case 'Stern': return { str: a.str.slice(1) };
        case 'Conc': return { str: args[0].str + args[1].str }; case 'ItoS': return { str: String(a) };
      }
    }
    const BIN = {
      '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => Math.trunc(a / b), '**': (a, b) => a ** b,
      gr: (a, b) => a > b, ge: (a, b) => a >= b, ls: (a, b) => a < b, le: (a, b) => a <= b,
      eq: (a, b) => (a && a.str != null ? a.str === b.str : a === b), ne: (a, b) => (a && a.str != null ? a.str !== b.str : a !== b),
      or: (a, b) => a || b, '&': (a, b) => a && b, aug: (a, b) => ({ tuple: [...a.tuple, b] })
    };
    while (C.length && guard++ < limit) {
      const it = C.pop();
      if (it.t === 'val') { S.push(it.v); snap(1, `push ${showItem(it)}`); continue; }
      if (it.t === 'id') { S.push(lookup(cur, it.v)); snap(1, `look up ${it.v} in e${cur.id} → ${show(S[S.length - 1])}`); continue; }
      if (it.t === 'ystar') { S.push({ ystar: 1 }); snap(1, 'push Y*'); continue; }
      if (it.t === 'lambda') { S.push({ clo: it, env: cur }); snap(2, `closure λ${it.k} captures e${cur.id}`); continue; }
      if (it.t === 'env') {
        const v = S.pop(), mk = S.pop(); if (!mk || !mk.env) throw new Error('environment mismatch'); S.push(v);
        for (let j = S.length - 1; j >= 0; j--) if (S[j] && S[j].env && !S[j].clo && !S[j].eta) { cur = S[j].env; break; }
        snap(5, `exit e${it.e.id}; current environment e${cur.id}`); continue;
      }
      if (it.t === 'gamma') {
        const f = S.pop(), x = S.pop();
        if (f && f.clo) {
          const e = { id: envId++, vars: {}, parent: f.env }; envs.push(e); const vs = f.clo.vars;
          if (vs.length === 1) { if (vs[0] !== '()') e.vars[vs[0]] = x; } else { if (!isTup(x) || x.tuple.length !== vs.length) throw new Error('tuple size mismatch'); vs.forEach((v, j) => { e.vars[v] = x.tuple[j]; }); }
          cur = e; C.push({ t: 'env', e }); S.push({ env: e }); C.push(...deltas[f.clo.k].items);
          snap(vs.length === 1 ? 4 : 11, `apply λ${f.clo.k}: new e${e.id} [${vs.map(v => v + '=' + show(e.vars[v])).join(', ')}] parent e${f.env.id}`); continue;
        }
        if (f && f.ystar) { S.push({ eta: x.clo, env: x.env }); snap(12, `Y* turns λ${x.clo.k} into η${x.clo.k}`); continue; }
        if (f && f.eta) { S.push(x, f, { clo: f.eta, env: f.env }); C.push({ t: 'gamma' }, { t: 'gamma' }); snap(13, `η${f.eta.k} unfolds: λ${f.eta.k} applied to η${f.eta.k}, then to ${show(x)}`); continue; }
        if (isTup(f)) { S.push(f.tuple[x - 1]); snap(10, `select element ${x} of the tuple`); continue; }
        if (f && f.prim) { const args = [...f.args, x]; if (args.length < PRIMS[f.prim]) { S.push({ prim: f.prim, args }); snap(3, `${f.prim} waits for more arguments`); } else { S.push(prim(f.prim, args)); snap(3, `${f.prim}(${args.map(show).join(', ')}) → ${show(S[S.length - 1])}`); } continue; }
        throw new Error(`cannot apply ${show(f)}`);
      }
      if (it.t === 'op') { const a = S.pop(), b = S.pop(); const v = BIN[it.op](a, b); S.push(v); snap(6, `${show(a)} ${it.op} ${show(b)} → ${show(v)}`); continue; }
      if (it.t === 'uop') { const a = S.pop(); S.push(it.op === 'neg' ? -a : !a); snap(7, `${it.op} ${show(a)}`); continue; }
      if (it.t === 'beta') { const b = S.pop(), el = C.pop(), th = C.pop(), pick = b ? th : el; C.push(...deltas[pick.k].items); snap(8, `condition ${show(b)} → take δ${pick.k}`); continue; }
      if (it.t === 'tau') { const vs = []; for (let j = 0; j < it.n; j++) vs.push(S.pop()); S.push({ tuple: vs }); snap(9, `build tuple ${show(S[S.length - 1])}`); continue; }
      throw new Error('bad control item');
    }
    if (C.length) throw new Error(`stopped after ${limit} steps`);
    return { steps, out, result: S.length ? S[S.length - 1] : null, envs: envs.length };
  }
  const CSE_RULES = { 1: 'name/constant → push value', 2: 'λ → push closure with current env', 3: 'γ on a built-in → apply it', 4: 'γ on a closure → new env, load δ', 5: 'env marker → exit environment', 6: 'binary operator', 7: 'unary operator', 8: 'β → choose a branch', 9: 'τn → build a tuple', 10: 'γ on a tuple → select', 11: 'γ on λ with a tuple of names → bind each', 12: 'γ on Y* → η closure', 13: 'γ on η → unfold recursion' };
  const PROGRAMS = {
    fact: 'let rec Fact N = N eq 0 -> 1 | N * Fact (N - 1) in Print (Fact 5)',
    and: 'let X = 3 and Y = 4 in X * X + Y * Y',
    within: 'let K = 2 within Area R = K * R * R in Area 5',
    at: 'let Sub X Y = X - Y in 10 @Sub 4',
    where: 'Sq 3 + Sq 4 where Sq x = x * x',
    tuple: 'let T = (2, 5, 9) in T 2 + Order T'
  };
  function pipeline(src) {
    const P = parse(src), S = standardize(P.ast), D = control(S.st); let R = null, err = null;
    try { R = run(D); } catch (e) { err = e.message; }
    return { ast: P.ast, tokens: P.tokens, st: S.st, steps: S.steps, deltas: D, run: R, err };
  }
  VCS.rpal = { lex, parse, standardize, control, run, pipeline, dots, size, clone, show, showItem, RULES, CSE_RULES, PROGRAMS };
})();

/* ---------------- Operations research: simplex (Big-M, two-phase, dual), sensitivity, branch and bound,
   transportation (NWC, least cost, Vogel, MODI), assignment (Hungarian) and maximum flow (Edmonds–Karp) */
(function () {
  const VCS = window.VCS, EPS = 1e-9;
  /** Exact-looking number: small fractions as n/d, else 3 d.p. */
  const frac = v => { if (Math.abs(v) < 1e-9) return '0'; for (let d = 1; d <= 64; d++) { const n = Math.round(v * d); if (Math.abs(n / d - v) < 1e-9) return (d === 1 ? String(n) : `${n}/${d}`).replace('-', '−'); } return (+v.toFixed(3)).toString().replace('-', '−'); };
  /* Costs are pairs {m, c} = m·M + c so Big-M rows can be shown symbolically. */
  const P = (m, c) => ({ m, c }), cmpP = (a, b) => (Math.abs(a.m - b.m) > EPS ? a.m - b.m : a.c - b.c);
  const fmtP = p => { const m = Math.abs(p.m) < EPS ? 0 : p.m, c = Math.abs(p.c) < EPS ? 0 : p.c; if (!m) return frac(c); const ms = m === 1 ? 'M' : m === -1 ? '−M' : frac(m) + 'M'; return c ? `${ms} ${c > 0 ? '+' : '−'} ${frac(Math.abs(c))}` : ms; };

  /**
   * Put an LP {names, c, sense, A, ops, b} into tableau form.
   * method 'bigM' | 'twoPhase' | 'dual' (dual: ≥ rows are negated into ≤ rows with slacks).
   */
  function standardise(lp, method) {
    const cols = lp.names.map((n, j) => ({ name: n, kind: 'x', j })), rows = [], rhs = [], basis = [];
    const sgn = lp.sense === 'min' ? -1 : 1;
    lp.A.forEach((a, i) => {
      let row = a.slice(), b = lp.b[i], op = lp.ops[i];
      if (method === 'dual' && op === '>=') { row = row.map(v => -v); b = -b; op = '<='; }
      rows.push({ a: row, op, i }); rhs.push(b);
    });
    rows.forEach(r => {
      if (r.op === '<=') { cols.push({ name: 's' + (r.i + 1), kind: 's', i: r.i }); r.basic = cols.length - 1; }
      else if (r.op === '>=') { cols.push({ name: 'e' + (r.i + 1), kind: 'e', i: r.i }); cols.push({ name: 'R' + (r.i + 1), kind: 'R', i: r.i }); r.basic = cols.length - 1; }
      else { cols.push({ name: 'R' + (r.i + 1), kind: 'R', i: r.i }); r.basic = cols.length - 1; }
    });
    const T = rows.map(r => { const t = new Array(cols.length).fill(0); r.a.forEach((v, j) => { t[j] = v; }); cols.forEach((c, j) => { if (c.i === r.i) t[j] = c.kind === 'e' ? -1 : 1; }); basis.push(r.basic); return t; });
    const cost = cols.map(c => c.kind === 'x' ? P(0, sgn * lp.c[c.j]) : c.kind === 'R' && method === 'bigM' ? P(-1, 0) : P(0, 0));
    return { cols, T, rhs, basis, cost, sgn };
  }
  function reduced(S, active) {
    const r = S.cols.map((c, j) => { if (!active[j]) return null; let m = -S.cost[j].m, cc = -S.cost[j].c; S.basis.forEach((b, i) => { m += S.cost[b].m * S.T[i][j]; cc += S.cost[b].c * S.T[i][j]; }); return P(m, cc); });
    let zm = 0, zc = 0; S.basis.forEach((b, i) => { zm += S.cost[b].m * S.rhs[i]; zc += S.cost[b].c * S.rhs[i]; });
    return { r, z: P(zm, zc) };
  }
  function pivot(S, pr, pc) {
    const pv = S.T[pr][pc]; S.T[pr] = S.T[pr].map(v => v / pv); S.rhs[pr] /= pv;
    S.T.forEach((row, i) => { if (i === pr) return; const f = row[pc]; if (Math.abs(f) < EPS) return; S.T[i] = row.map((v, j) => v - f * S.T[pr][j]); S.rhs[i] -= f * S.rhs[pr]; });
    S.T = S.T.map(row => row.map(v => (Math.abs(v) < 1e-12 ? 0 : v))); S.rhs = S.rhs.map(v => (Math.abs(v) < 1e-12 ? 0 : v));
    S.basis[pr] = pc;
  }
  const snap = (S, active, extra) => { const { r, z } = reduced(S, active); return Object.assign({ basis: S.basis.slice(), T: S.T.map(x => x.slice()), rhs: S.rhs.slice(), r, z, active: active.slice(), cost: S.cost.slice() }, extra); };
  /** Primal simplex iterations on S (maximisation of S.cost); returns snapshots and final status. */
  function primal(S, active, max = 25) {
    const steps = [];
    for (let it = 0; it <= max; it++) {
      const { r } = reduced(S, active); let e = -1;
      r.forEach((v, j) => { if (v && !S.basis.includes(j) && cmpP(v, P(0, 0)) < -EPS && (e < 0 || cmpP(v, r[e]) < -EPS)) e = j; });
      if (e < 0) { steps.push(snap(S, active, { status: 'optimal' })); return { steps, status: 'optimal' }; }
      const ratios = S.T.map((row, i) => (row[e] > EPS ? S.rhs[i] / row[e] : null)); let l = -1;
      ratios.forEach((q, i) => { if (q !== null && (l < 0 || q < ratios[l] - EPS)) l = i; });
      if (l < 0) { steps.push(snap(S, active, { enter: e, ratios, status: 'unbounded' })); return { steps, status: 'unbounded' }; }
      steps.push(snap(S, active, { enter: e, leave: l, ratios }));
      pivot(S, l, e);
    }
    return { steps, status: 'iteration limit' };
  }
  function answer(lp, S, status) {
    const x = lp.names.map((n, j) => { const i = S.basis.indexOf(j); return i < 0 ? 0 : S.rhs[i]; });
    const Z = lp.c.reduce((s, c, j) => s + c * x[j], 0);
    return { x, Z, status };
  }
  /** Solve an LP by Big-M, two-phase or dual simplex, recording every tableau. */
  function simplex(lp, method = 'bigM') {
    const S = standardise(lp, method), all = S.cols.map(() => true), phases = [];
    if (method === 'dual') {
      const steps = [];
      for (let it = 0; it <= 25; it++) {
        let l = -1; S.rhs.forEach((v, i) => { if (v < -EPS && (l < 0 || v < S.rhs[l])) l = i; });
        if (l < 0) { steps.push(snap(S, all, { status: 'optimal' })); phases.push({ name: 'Dual simplex', steps }); return Object.assign({ cols: S.cols, phases, S }, answer(lp, S, 'optimal')); }
        const { r } = reduced(S, all), ratios = S.T[l].map((v, j) => (v < -EPS && !S.basis.includes(j) ? Math.abs(r[j].c / v) : null)); let e = -1;
        ratios.forEach((q, j) => { if (q !== null && (e < 0 || q < ratios[e] - EPS)) e = j; });
        if (e < 0) { steps.push(snap(S, all, { leave: l, colRatios: ratios, status: 'infeasible' })); phases.push({ name: 'Dual simplex', steps }); return Object.assign({ cols: S.cols, phases, S }, answer(lp, S, 'infeasible')); }
        steps.push(snap(S, all, { leave: l, enter: e, colRatios: ratios })); pivot(S, l, e);
      }
    }
    if (method === 'twoPhase') {
      const real = S.cost.slice(); S.cost = S.cols.map(c => P(0, c.kind === 'R' ? -1 : 0));
      const p1 = primal(S, all); phases.push({ name: 'Phase I: minimise R₁ + R₂ + …', steps: p1.steps });
      const w = reduced(S, all).z.c;
      if (w < -EPS) return Object.assign({ cols: S.cols, phases, S }, answer(lp, S, 'infeasible'));
      S.basis.forEach((b, i) => { if (S.cols[b].kind === 'R') { const j = S.T[i].findIndex((v, k) => S.cols[k].kind !== 'R' && Math.abs(v) > EPS); if (j >= 0) pivot(S, i, j); } });
      const act = S.cols.map(c => c.kind !== 'R'); S.cost = real;
      const p2 = primal(S, act); phases.push({ name: 'Phase II: original objective', steps: p2.steps });
      return Object.assign({ cols: S.cols, phases, S }, answer(lp, S, p2.status));
    }
    const res = primal(S, all); phases.push({ name: method === 'bigM' ? 'Big-M simplex' : 'Simplex', steps: res.steps });
    const art = S.basis.some((b, i) => S.cols[b].kind === 'R' && S.rhs[i] > EPS);
    return Object.assign({ cols: S.cols, phases, S }, answer(lp, S, art && res.status === 'optimal' ? 'infeasible' : res.status));
  }
  /**
   * Sensitivity from the optimal tableau of a max LP with only ≤ rows:
   * shadow prices, RHS ranges (allowable decrease/increase) and objective-coefficient ranges.
   */
  function sensitivity(lp) {
    const res = simplex(lp, 'bigM'), S = res.S, n = lp.names.length, m = lp.b.length, { r } = reduced(S, S.cols.map(() => true));
    const slackCol = i => S.cols.findIndex(c => c.kind === 's' && c.i === i);
    const shadow = lp.b.map((_, i) => r[slackCol(i)].c);
    const rhsRange = lp.b.map((b, k) => { const col = slackCol(k); let lo = -Infinity, hi = Infinity; S.T.forEach((row, i) => { const a = row[col]; if (a > EPS) lo = Math.max(lo, -S.rhs[i] / a); else if (a < -EPS) hi = Math.min(hi, -S.rhs[i] / a); }); return { b, dec: -lo, inc: hi, lo: b + lo, hi: b + hi }; });
    const costRange = lp.names.map((nm, j) => {
      const i = S.basis.indexOf(j), c = lp.c[j];
      if (i < 0) return { c, basic: false, dec: Infinity, inc: r[j].c, lo: -Infinity, hi: c + r[j].c };
      let lo = -Infinity, hi = Infinity;
      S.cols.forEach((col, k) => { if (S.basis.includes(k)) return; const a = S.T[i][k]; if (a > EPS) lo = Math.max(lo, -r[k].c / a); else if (a < -EPS) hi = Math.min(hi, -r[k].c / a); });
      return { c, basic: true, dec: -lo, inc: hi, lo: c + lo, hi: c + hi };
    });
    const Binv = S.T.map(row => lp.b.map((_, k) => row[slackCol(k)]));
    return { res, shadow, rhsRange, costRange, Binv, basis: S.basis.map(b => S.cols[b].name), n, m };
  }
  /** Dual simplex iterations on an optimal-but-infeasible tableau. */
  function dualIter(S, act) {
    const steps = [];
    for (let it = 0; it <= 25; it++) {
      let l = -1; S.rhs.forEach((v, i) => { if (v < -EPS && (l < 0 || v < S.rhs[l])) l = i; });
      if (l < 0) { steps.push(snap(S, act, { status: 'optimal' })); return { steps, status: 'optimal' }; }
      const { r } = reduced(S, act), ratios = S.T[l].map((v, j) => (act[j] && v < -EPS && !S.basis.includes(j) ? Math.abs(r[j].c / v) : null)); let e = -1;
      ratios.forEach((q, j) => { if (q !== null && (e < 0 || q < ratios[e] - EPS)) e = j; });
      if (e < 0) { steps.push(snap(S, act, { leave: l, colRatios: ratios, status: 'infeasible' })); return { steps, status: 'infeasible' }; }
      steps.push(snap(S, act, { leave: l, enter: e, colRatios: ratios })); pivot(S, l, e);
    }
    return { steps, status: 'iteration limit' };
  }
  /**
   * Post-optimality: change b (RHS) or c (profits) of a solved max LP with ≤ rows and re-optimise from the
   * final tableau — dual simplex if the new RHS B⁻¹b is negative, primal simplex if a reduced cost turns negative.
   */
  function reoptimise(lp, change) {
    const base = simplex(lp, 'bigM'), S = base.S, act = S.cols.map(() => true), slackCol = i => S.cols.findIndex(c => c.kind === 's' && c.i === i);
    S.T = S.T.map(r => r.slice()); S.rhs = S.rhs.slice(); S.basis = S.basis.slice(); S.cost = S.cost.slice();
    const nlp = Object.assign({}, lp, change.b ? { b: change.b } : {}, change.c ? { c: change.c } : {});
    if (change.b) S.rhs = S.T.map(row => change.b.reduce((sum, bk, k) => sum + row[slackCol(k)] * bk, 0));
    if (change.c) S.cost = S.cols.map((c, j) => (c.kind === 'x' ? P(0, change.c[c.j]) : S.cost[j]));
    const feasible = S.rhs.every(v => v > -EPS), start = snap(S, act, {});
    const run = feasible ? primal(S, act) : dualIter(S, act);
    return Object.assign({ cols: S.cols, start, method: feasible ? 'primal' : 'dual', steps: run.steps }, answer(nlp, S, run.status));
  }
  /** Dual of max cᵀx, Ax ≤ b, x ≥ 0: min bᵀy, Aᵀy ≥ c, y ≥ 0. */
  const dualOf = lp => ({ names: lp.b.map((_, i) => 'y' + (i + 1)), sense: 'min', c: lp.b.slice(), A: lp.names.map((_, j) => lp.A.map(row => row[j])), ops: lp.names.map(() => '>='), b: lp.c.slice() });

  /** Branch and bound (depth-first) on a max LP; branches on the most fractional variable. */
  function branchBound(lp, integer = lp.names.map(() => true)) {
    const nodes = []; let best = null, id = 0;
    function solve(bounds, parent, label, depth) {
      const A = lp.A.slice(), ops = lp.ops.slice(), b = lp.b.slice();
      bounds.forEach(([j, op, v]) => { const row = lp.names.map((_, k) => (k === j ? 1 : 0)); A.push(row); ops.push(op); b.push(v); });
      const r = simplex({ names: lp.names, c: lp.c, sense: lp.sense, A, ops, b }, 'bigM'), node = { id: id++, parent, label, depth, bounds: bounds.slice(), x: r.x, Z: r.Z, lpStatus: r.status };
      nodes.push(node);
      if (r.status !== 'optimal') { node.fate = 'infeasible'; return; }
      if (best && r.Z <= best.Z + EPS) { node.fate = 'pruned (bound)'; return; }
      let j = -1, fr = 0; r.x.forEach((v, k) => { const f = Math.abs(v - Math.round(v)); if (integer[k] && f > 1e-7 && Math.abs(f - 0.5) < Math.abs(fr - 0.5) + EPS && (j < 0 || Math.abs(f - 0.5) < Math.abs(fr - 0.5) - EPS)) { j = k; fr = f; } });
      if (j < 0) { node.fate = 'integer'; if (!best || r.Z > best.Z + EPS) { best = node; node.incumbent = true; } return; }
      node.fate = 'branched'; node.on = j; const fl = Math.floor(r.x[j]);
      solve(bounds.concat([[j, '<=', fl]]), node.id, `${lp.names[j]} ≤ ${fl}`, depth + 1);
      solve(bounds.concat([[j, '>=', fl + 1]]), node.id, `${lp.names[j]} ≥ ${fl + 1}`, depth + 1);
    }
    solve([], null, 'LP relaxation', 0);
    return { nodes, best };
  }

  /* ---- Transportation ---- */
  /** Balance by adding a dummy source or destination with zero cost. */
  function balance(t) {
    const S = t.supply.reduce((a, b) => a + b, 0), D = t.demand.reduce((a, b) => a + b, 0), c = t.cost.map(r => r.slice()), sup = t.supply.slice(), dem = t.demand.slice(), rows = (t.rows || sup.map((_, i) => 'S' + (i + 1))).slice(), cols = (t.cols || dem.map((_, j) => 'D' + (j + 1))).slice();
    if (S > D) { c.forEach(r => r.push(0)); dem.push(S - D); cols.push('Dummy'); }
    if (D > S) { c.push(dem.map(() => 0)); sup.push(D - S); rows.push('Dummy'); }
    return { cost: c, supply: sup, demand: dem, rows, cols, dummy: S !== D ? (S > D ? 'col' : 'row') : null };
  }
  const tcost = (t, X) => X.reduce((s, row, i) => s + row.reduce((q, v, j) => q + (v || 0) * t.cost[i][j], 0), 0);
  /** Initial basic feasible solution: 'nwc' | 'lcm' | 'vam'. Records each allocation. */
  function initial(t, rule) {
    const m = t.supply.length, n = t.demand.length, s = t.supply.slice(), d = t.demand.slice(), X = t.cost.map(r => r.map(() => null)), rowDone = new Array(m).fill(false), colDone = new Array(n).fill(false), steps = [];
    while (rowDone.some(v => !v) && colDone.some(v => !v)) {
      let i, j, pen = null;
      if (rule === 'nwc') { i = rowDone.indexOf(false); j = colDone.indexOf(false); }
      else if (rule === 'lcm') { let b = Infinity; for (let a = 0; a < m; a++) for (let c = 0; c < n; c++) if (!rowDone[a] && !colDone[c] && t.cost[a][c] < b) { b = t.cost[a][c]; i = a; j = c; } }
      else {
        const two = arr => { const v = arr.slice().sort((p, q) => p - q); return v.length > 1 ? v[1] - v[0] : v[0]; };
        const rp = t.cost.map((r, a) => (rowDone[a] ? null : two(r.filter((_, c) => !colDone[c])))), cp = t.demand.map((_, c) => (colDone[c] ? null : two(t.cost.filter((_, a) => !rowDone[a]).map(r => r[c]))));
        let best = -1, isRow = true, k = -1;
        rp.forEach((p, a) => { if (p !== null && p > best) { best = p; isRow = true; k = a; } }); cp.forEach((p, c) => { if (p !== null && p > best) { best = p; isRow = false; k = c; } });
        pen = { rows: rp, cols: cp, pick: isRow ? ['row', k] : ['col', k] };
        if (isRow) { i = k; let b = Infinity; for (let c = 0; c < n; c++) if (!colDone[c] && t.cost[k][c] < b) { b = t.cost[k][c]; j = c; } }
        else { j = k; let b = Infinity; for (let a = 0; a < m; a++) if (!rowDone[a] && t.cost[a][k] < b) { b = t.cost[a][k]; i = a; } }
      }
      const q = Math.min(s[i], d[j]); X[i][j] = q; s[i] -= q; d[j] -= q;
      if (s[i] === 0 && (d[j] !== 0 || rowDone.filter(v => !v).length > 1)) rowDone[i] = true; else colDone[j] = true;
      steps.push({ i, j, q, X: X.map(r => r.slice()), s: s.slice(), d: d.slice(), pen });
    }
    fillDegenerate(t, X);
    return { X, steps, cost: tcost(t, X) };
  }
  /** Ensure m + n − 1 basic cells by adding zero allocations that do not form a loop. */
  function fillDegenerate(t, X) {
    const m = X.length, n = X[0].length, par = [...Array(m + n).keys()], find = a => (par[a] === a ? a : (par[a] = find(par[a])));
    let cnt = 0; X.forEach((r, i) => r.forEach((v, j) => { if (v !== null) { par[find(i)] = find(m + j); cnt++; } }));
    const cells = []; for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) if (X[i][j] === null) cells.push([t.cost[i][j], i, j]);
    cells.sort((a, b) => a[0] - b[0]);
    for (const [, i, j] of cells) { if (cnt >= m + n - 1) break; if (find(i) !== find(m + j)) { par[find(i)] = find(m + j); X[i][j] = 0; cnt++; } }
  }
  /** u–v potentials on the basic tree (u₁ = 0). */
  function potentials(t, X) {
    const m = X.length, n = X[0].length, u = new Array(m).fill(null), v = new Array(n).fill(null); u[0] = 0;
    for (let pass = 0; pass < m + n; pass++) X.forEach((r, i) => r.forEach((x, j) => { if (x === null) return; if (u[i] !== null && v[j] === null) v[j] = t.cost[i][j] - u[i]; else if (v[j] !== null && u[i] === null) u[i] = t.cost[i][j] - v[j]; }));
    return { u, v };
  }
  /** Closed loop through the entering cell along basic cells (path in the basis tree). */
  function loop(X, ei, ej) {
    const m = X.length, n = X[0].length, prev = new Map(), start = 'r' + ei, goal = 'c' + ej, q = [start]; prev.set(start, null);
    while (q.length) {
      const a = q.shift(); if (a === goal) break; const k = +a.slice(1);
      if (a[0] === 'r') { for (let j = 0; j < n; j++) if (X[k][j] !== null && !(k === ei && j === ej) && !prev.has('c' + j)) { prev.set('c' + j, a); q.push('c' + j); } }
      else { for (let i = 0; i < m; i++) if (X[i][k] !== null && !(i === ei && k === ej) && !prev.has('r' + i)) { prev.set('r' + i, a); q.push('r' + i); } }
    }
    const nodes = []; for (let a = goal; a; a = prev.get(a)) nodes.push(a);
    const cells = [[ei, ej]]; for (let k = 0; k + 1 < nodes.length; k++) { const a = nodes[k], b = nodes[k + 1]; cells.push(a[0] === 'r' ? [+a.slice(1), +b.slice(1)] : [+b.slice(1), +a.slice(1)]); }
    return cells;
  }
  /** MODI (u–v) method from an initial solution; records each iteration. */
  function modi(t, X0) {
    const X = X0.map(r => r.slice()), its = [];
    for (let k = 0; k < 30; k++) {
      const { u, v } = potentials(t, X), dlt = X.map((r, i) => r.map((x, j) => (x === null ? t.cost[i][j] - u[i] - v[j] : null)));
      let e = null; dlt.forEach((r, i) => r.forEach((d, j) => { if (d !== null && d < -EPS && (!e || d < dlt[e[0]][e[1]])) e = [i, j]; }));
      const it = { X: X.map(r => r.slice()), u, v, delta: dlt, cost: tcost(t, X) };
      its.push(it); if (!e) { it.optimal = true; break; }
      const cyc = loop(X, e[0], e[1]); let th = Infinity, li = -1;
      cyc.forEach(([i, j], q) => { if (q % 2 && X[i][j] < th - EPS) { th = X[i][j]; li = q; } });
      Object.assign(it, { enter: e, cycle: cyc, theta: th, leave: cyc[li] });
      X[e[0]][e[1]] = 0; cyc.forEach(([i, j], q) => { X[i][j] += q % 2 ? -th : th; }); X[cyc[li][0]][cyc[li][1]] = null;
    }
    return { its, X, cost: tcost(t, X) };
  }

  /* ---- Assignment: Hungarian method with line covering (König) ---- */
  function hungarian(C0, maximise = false) {
    const n = C0.length, big = Math.max(...C0.flat()), C = C0.map(r => r.map(v => (maximise ? big - v : v))), steps = [];
    steps.push({ k: maximise ? 'regret' : 'start', M: C.map(r => r.slice()) });
    let M = C.map(r => { const mn = Math.min(...r); return r.map(v => v - mn); }); steps.push({ k: 'rows', M: M.map(r => r.slice()), sub: C.map(r => Math.min(...r)) });
    const cm = M[0].map((_, j) => Math.min(...M.map(r => r[j]))); M = M.map(r => r.map((v, j) => v - cm[j])); steps.push({ k: 'cols', M: M.map(r => r.slice()), sub: cm });
    for (let it = 0; it < 20; it++) {
      const match = maxMatch(M), cover = koenig(M, match), lines = cover.rows.filter(Boolean).length + cover.cols.filter(Boolean).length;
      steps.push({ k: 'cover', M: M.map(r => r.slice()), rows: cover.rows, cols: cover.cols, lines, match });
      if (lines >= n) { const cost = match.reduce((s, j, i) => s + C0[i][j], 0); steps.push({ k: 'assign', M: M.map(r => r.slice()), match, cost }); return { steps, match, cost }; }
      let mn = Infinity; M.forEach((r, i) => r.forEach((v, j) => { if (!cover.rows[i] && !cover.cols[j]) mn = Math.min(mn, v); }));
      M = M.map((r, i) => r.map((v, j) => (!cover.rows[i] && !cover.cols[j] ? v - mn : cover.rows[i] && cover.cols[j] ? v + mn : v)));
      steps.push({ k: 'adjust', M: M.map(r => r.slice()), min: mn, rows: cover.rows, cols: cover.cols });
    }
    return { steps };
  }
  /** Maximum matching on zero cells (augmenting paths); match[i] = column of row i or −1. */
  function maxMatch(M) {
    const n = M.length, mc = new Array(n).fill(-1);
    const tryRow = (i, seen) => { for (let j = 0; j < n; j++) if (Math.abs(M[i][j]) < EPS && !seen[j]) { seen[j] = true; if (mc[j] < 0 || tryRow(mc[j], seen)) { mc[j] = i; return true; } } return false; };
    for (let i = 0; i < n; i++) tryRow(i, new Array(n).fill(false));
    const mr = new Array(n).fill(-1); mc.forEach((i, j) => { if (i >= 0) mr[i] = j; }); return mr;
  }
  /** Minimum line cover from a maximum matching (König’s theorem). */
  function koenig(M, mr) {
    const n = M.length, mc = new Array(n).fill(-1); mr.forEach((j, i) => { if (j >= 0) mc[j] = i; });
    const vr = new Array(n).fill(false), vc = new Array(n).fill(false), stack = [];
    for (let i = 0; i < n; i++) if (mr[i] < 0) { vr[i] = true; stack.push(i); }
    while (stack.length) { const i = stack.pop(); for (let j = 0; j < n; j++) if (Math.abs(M[i][j]) < EPS && !vc[j]) { vc[j] = true; const r = mc[j]; if (r >= 0 && !vr[r]) { vr[r] = true; stack.push(r); } } }
    return { rows: vr.map(v => !v), cols: vc };
  }

  /* ---- Maximum flow: Edmonds–Karp (shortest augmenting paths) and the minimum cut ---- */
  function maxFlow(net) {
    const n = net.nodes.length, cap = [...Array(n)].map(() => new Array(n).fill(0)), F = [...Array(n)].map(() => new Array(n).fill(0)), s = 0, t = n - 1, steps = [];
    net.edges.forEach(([a, b, c]) => { cap[a][b] += c; });
    let total = 0;
    for (let it = 0; it < 50; it++) {
      const prev = new Array(n).fill(-1); prev[s] = s; const q = [s];
      while (q.length && prev[t] < 0) { const a = q.shift(); for (let b = 0; b < n; b++) if (prev[b] < 0 && cap[a][b] - F[a][b] > EPS) { prev[b] = a; q.push(b); } }
      if (prev[t] < 0) { const S = prev.map(p => p >= 0), cut = net.edges.filter(([a, b]) => S[a] && !S[b]); steps.push({ F: F.map(r => r.slice()), total, done: true, S, cut }); return { steps, total, F, S, cut, cutCap: cut.reduce((x, e) => x + e[2], 0) }; }
      const path = []; for (let b = t; b !== s; b = prev[b]) path.unshift([prev[b], b]);
      const push = Math.min(...path.map(([a, b]) => cap[a][b] - F[a][b]));
      steps.push({ F: F.map(r => r.slice()), total, path, push, residual: path.map(([a, b]) => cap[a][b] - F[a][b]) });
      path.forEach(([a, b]) => { F[a][b] += push; F[b][a] -= push; }); total += push;
    }
    return { steps, total };
  }

  VCS.or = { EPS, frac, P, cmpP, fmtP, standardise, simplex, sensitivity, dualOf, dualIter, reoptimise, branchBound, balance, tcost, initial, fillDegenerate, potentials, loop, modi, hungarian, maxMatch, koenig, maxFlow };
})();

/* ---------------- Calculus: complex arithmetic, Simpson integration in 1–3 D, line / contour / surface integrals, 3-D projection */
(function () {
  const VCS = window.VCS;
  /* Complex numbers as [re, im]. */
  const C = {
    of: (a, b = 0) => [a, b], add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
    mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], scale: (a, k) => [a[0] * k, a[1] * k],
    div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
    abs: a => Math.hypot(a[0], a[1]), arg: a => Math.atan2(a[1], a[0]), conj: a => [a[0], -a[1]],
    exp: a => { const r = Math.exp(a[0]); return [r * Math.cos(a[1]), r * Math.sin(a[1])]; },
    log: a => [Math.log(Math.hypot(a[0], a[1])), Math.atan2(a[1], a[0])],
    sin: a => [Math.sin(a[0]) * Math.cosh(a[1]), Math.cos(a[0]) * Math.sinh(a[1])], cos: a => [Math.cos(a[0]) * Math.cosh(a[1]), -Math.sin(a[0]) * Math.sinh(a[1])],
    pow: (a, n) => { let r = [1, 0]; for (let k = 0; k < Math.abs(n); k++) r = C.mul(r, a); return n < 0 ? C.div([1, 0], r) : r; },
    str: (a, d = 4) => { const re = +a[0].toFixed(d) + 0, im = +a[1].toFixed(d) + 0, m = v => String(v).replace('-', '−'), I = v => (Math.abs(v) === 1 ? '' : String(Math.abs(v))) + 'i'; return im === 0 ? m(re) : re === 0 ? (im < 0 ? '−' : '') + I(im) : `${m(re)} ${im < 0 ? '−' : '+'} ${I(im)}`; }
  };
  /** Composite Simpson’s rule (n even). */
  function simpson(f, a, b, n = 200) { n += n % 2; const h = (b - a) / n; let s = f(a) + f(b); for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(a + k * h); return s * h / 3; }
  /** ∫_a^b ∫_{lo(x)}^{hi(x)} f(x, y) dy dx. */
  const simpson2 = (f, a, b, lo, hi, n = 80) => simpson(x => simpson(y => f(x, y), lo(x), hi(x), n), a, b, n);
  /** Triple integral with variable limits. */
  const simpson3 = (f, a, b, lo2, hi2, lo3, hi3, n = 40) => simpson(x => simpson(y => simpson(z => f(x, y, z), lo3(x, y), hi3(x, y), n), lo2(x), hi2(x), n), a, b, n);
  /** ∫_C F·dr for r(t), t ∈ [t0, t1] (numerical derivative of r). */
  function lineIntegral(F, r, t0, t1, n = 400) { const h = 1e-5; return simpson(t => { const p = r(t), q = r(t + h), m = r(t - h), d = p.map((_, k) => (q[k] - m[k]) / (2 * h)), f = F(...p); return f.reduce((s, v, k) => s + v * d[k], 0); }, t0, t1, n); }
  /** ∫_C f(z) dz along z(t), t ∈ [t0, t1]. */
  function contour(f, z, t0, t1, n = 800) { const h = 1e-6, g = k => t => { const zt = z(t), dz = C.scale(C.sub(z(t + h), z(t - h)), 1 / (2 * h)); return C.mul(f(zt), dz)[k]; }; return [simpson(g(0), t0, t1, n), simpson(g(1), t0, t1, n)]; }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0), norm = a => Math.sqrt(dot(a, a));
  /** Surface r(u, v): returns ∬ g(point, rᵤ × rᵥ) du dv (g gets the point and the non-unit normal). */
  function surface(r, u0, u1, v0, v1, g, n = 60) { const h = 1e-5; return simpson(u => simpson(v => { const p = r(u, v), ru = r(u + h, v).map((x, k) => (x - r(u - h, v)[k]) / (2 * h)), rv = r(u, v + h).map((x, k) => (x - r(u, v - h)[k]) / (2 * h)); return g(p, cross(ru, rv)); }, v0, v1, n), u0, u1, n); }
  /** Oblique 3-D → 2-D projection for drawing (azimuth az, elevation el, scale s, origin ox, oy). */
  function proj(az = 0.7, el = 0.45, s = 60, ox = 0, oy = 0) { const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el); return ([x, y, z]) => { const X = x * ca - y * sa, Y = x * sa + y * ca; return [ox + s * X, oy - s * (z * ce - Y * se)]; }; }
  VCS.calc = { C, simpson, simpson2, simpson3, lineIntegral, contour, cross, dot, norm, surface, proj };
})();

/* ── Astronomy: units, Kepler, parallax, magnitudes, blackbody laws, mass–energy, rotation, Hubble's law, relativity and the Drake equation (shared by the astronomy topics) ── */
(function () {
  const VCS = window.VCS;
  const K = { AU: 1.495978707e8, LY: 9.4607304725808e12, PC: 3.0856775814913673e13, C: 299792.458, LSUN: 3.828e26, MSUN: 1.98847e30, RSUN: 6.957e5, TSUN: 5772, WIEN: 2.897771955e-3, SIGMA: 5.670374419e-8, G: 6.6743e-11, YEAR: 3.15576e7, MSUN_ABS: 4.83 };
  K.PC_LY = K.PC / K.LY; K.PC_AU = K.PC / K.AU;
  /** Kepler's third law in solar units: P² = a³ / M (P years, a AU, M solar masses). */
  const keplerP = (a, M = 1) => Math.sqrt(a ** 3 / M);
  const keplerA = (P, M = 1) => Math.cbrt(P * P * M);
  const keplerM = (a, P) => a ** 3 / (P * P);
  /** Parallax: d (pc) = 1 / p (arcsec). */
  const parallaxPc = p => 1 / p;
  /** Brightness ratio for a magnitude difference Δm: 100^(Δm/5) = 10^(0.4Δm). */
  const fluxRatio = dm => Math.pow(10, 0.4 * dm);
  const magDiff = ratio => 2.5 * Math.log10(ratio);
  /** Distance modulus m − M = 5 log10(d / 10 pc). */
  const absMag = (m, dPc) => m - 5 * Math.log10(dPc / 10);
  const distFromModulus = (m, M) => 10 * Math.pow(10, (m - M) / 5);
  /** Luminosity in Lsun from absolute magnitude, and back. */
  const lumFromM = M => Math.pow(10, 0.4 * (K.MSUN_ABS - M));
  const MFromLum = L => K.MSUN_ABS - 2.5 * Math.log10(L);
  /** Inverse-square law: apparent brightness b = L / (4π d²) (W m⁻² with L in W and d in m). */
  const brightness = (L, dM) => L / (4 * Math.PI * dM * dM);
  /** Wien: λmax = b / T (m). Stefan–Boltzmann: L/Lsun = (R/Rsun)² (T/Tsun)⁴. */
  const wien = T => K.WIEN / T;
  const wienT = lam => K.WIEN / lam;
  const lumRT = (R, T, Tsun = K.TSUN) => R * R * Math.pow(T / Tsun, 4);
  const radiusLT = (L, T, Tsun = K.TSUN) => Math.sqrt(L) * Math.pow(Tsun / T, 2);
  /** Spectral class from temperature (approximate boundaries, K). */
  const SPECTRAL = [['O', 30000, '#9bb0ff'], ['B', 10000, '#aabfff'], ['A', 7500, '#cad7ff'], ['F', 6000, '#f8f7ff'], ['G', 5200, '#fff4ea'], ['K', 3700, '#ffd2a1'], ['M', 2400, '#ffcc6f']];
  const spectral = T => (SPECTRAL.find(s => T >= s[1]) || SPECTRAL[SPECTRAL.length - 1])[0];
  /** Mass converted to energy per second: Δm = L / c² (kg/s); hydrogen consumed if a fraction f (0.7%) becomes energy. */
  const massLoss = (L = K.LSUN) => L / ((K.C * 1000) ** 2);
  const hydrogenRate = (L = K.LSUN, f = 0.007) => massLoss(L) / f;
  /** Main-sequence lifetime (years) if a fraction `core` of the mass is burned with efficiency f. */
  const lifetime = (M = K.MSUN, L = K.LSUN, core = 0.1, f = 0.007) => core * M * f * (K.C * 1000) ** 2 / L / K.YEAR;
  /** Circular orbit period (years) for radius r (pc) at speed v (km/s). */
  const orbitYears = (rPc, v) => 2 * Math.PI * rPc * K.PC / v / K.YEAR;
  /** Enclosed mass (Msun) from circular speed v (km/s) at radius r (pc): M = v² r / G. */
  const enclosedMass = (v, rPc) => (v * 1000) ** 2 * rPc * K.PC * 1000 / K.G / K.MSUN;
  /** Redshift: z = (λ − λ0)/λ0; v ≈ cz (small z) or relativistic Doppler. */
  const redshift = (lam, lam0) => (lam - lam0) / lam0;
  const vLinear = z => K.C * z;
  const vRel = z => K.C * ((1 + z) ** 2 - 1) / ((1 + z) ** 2 + 1);
  /** Hubble's law v = H0 d (km/s, Mpc); Hubble time 1/H0 in billions of years. */
  const hubbleD = (v, H0 = 70) => v / H0;
  const hubbleTime = (H0 = 70) => K.PC * 1e6 / H0 / K.YEAR / 1e9;
  /** Special relativity: Lorentz factor and dilated time. */
  const gamma = beta => 1 / Math.sqrt(1 - beta * beta);
  /** Drake equation N = R* · fp · ne · fl · fi · fc · L. */
  const drake = ({ R, fp, ne, fl, fi, fc, L }) => R * fp * ne * fl * fi * fc * L;
  VCS.astro = { K, keplerP, keplerA, keplerM, parallaxPc, fluxRatio, magDiff, absMag, distFromModulus, lumFromM, MFromLum, brightness, wien, wienT, lumRT, radiusLT, SPECTRAL, spectral, massLoss, hydrogenRate, lifetime, orbitYears, enclosedMass, redshift, vLinear, vRel, hubbleD, hubbleTime, gamma, drake };
})();

/* ---------- Natural language processing engine (VCS.nlp): tokens and Zipf, BPE, edit distance, noisy-channel spelling, n-gram models with smoothing, HMM Viterbi, top-down / Earley parsing, probabilistic CKY, arc-standard dependency parsing, PPMI and tf-idf, Lesk, naive Bayes, IBM Model 1, BLEU, beam search, BIO tagging and pattern bootstrapping ---------- */
(function () {
  const VCS = window.VCS;
  const sum = a => a.reduce((s, x) => s + x, 0);
  const r4 = x => Math.round(x * 1e4) / 1e4;
  /** Lower-cased word tokens (letters, digits, apostrophes inside words). */
  const tokens = text => (String(text).toLowerCase().match(/[\p{L}\p{N}_]+(?:['’][\p{L}]+)*/gu) || []);
  /** Word frequencies ranked by count (ties alphabetical): [{w, f, rank}]. */
  function freq(toks) {
    const m = new Map(); toks.forEach(t => m.set(t, (m.get(t) || 0) + 1));
    return [...m].map(([w, f]) => ({ w, f })).sort((a, b) => b.f - a.f || (a.w < b.w ? -1 : a.w > b.w ? 1 : 0)).map((x, i) => ({ ...x, rank: i + 1 }));
  }
  /** Frequency of frequencies: [[f, number of word types with that frequency]] ascending by f. */
  function freqOfFreq(fr) { const m = new Map(); fr.forEach(x => m.set(x.f, (m.get(x.f) || 0) + 1)); return [...m].sort((a, b) => a[0] - b[0]); }
  /** Least-squares fit of log10 f = log10 C − s·log10 r (Zipf exponent s). */
  function zipfFit(fr) {
    const P = fr.map(x => [Math.log10(x.rank), Math.log10(x.f)]), n = P.length, mx = sum(P.map(p => p[0])) / n, my = sum(P.map(p => p[1])) / n;
    const sxy = sum(P.map(p => (p[0] - mx) * (p[1] - my))), sxx = sum(P.map(p => (p[0] - mx) ** 2)), b = sxx ? sxy / sxx : 0;
    return { s: -b, C: 10 ** (my - b * mx) };
  }
  /** Heaps' law data: vocabulary size after each token. */
  const heaps = toks => { const seen = new Set(); return toks.map(t => (seen.add(t), seen.size)); };

  /** Byte-pair encoding learner on {word: count}; words get an end marker '_'. Returns merges and the vocabulary after each. */
  function bpeLearn(counts, k) {
    let words = Object.entries(counts).map(([w, c]) => ({ s: [...w, '_'], c }));
    const vocab = [...new Set(words.flatMap(x => x.s))].sort(), merges = [];
    for (let it = 0; it < k; it++) {
      const pc = new Map();
      words.forEach(({ s, c }) => { for (let i = 0; i + 1 < s.length; i++) { const p = s[i] + '\u0001' + s[i + 1]; pc.set(p, (pc.get(p) || 0) + c); } });
      if (!pc.size) break;
      let best = null, bc = -1; for (const [p, c] of pc) if (c > bc) { best = p; bc = c; }
      const [a, b] = best.split('\u0001'), ab = a + b;
      words = words.map(({ s, c }) => { const o = []; for (let i = 0; i < s.length; i++) { if (i + 1 < s.length && s[i] === a && s[i + 1] === b) { o.push(ab); i++; } else o.push(s[i]); } return { s: o, c }; });
      merges.push({ a, b, ab, count: bc }); vocab.push(ab);
    }
    return { merges, vocab, words };
  }
  /** Segment a word by replaying learned merges in order. */
  function bpeSegment(word, merges) {
    let s = [...word, '_'];
    merges.forEach(({ a, b, ab }) => { const o = []; for (let i = 0; i < s.length; i++) { if (i + 1 < s.length && s[i] === a && s[i + 1] === b) { o.push(ab); i++; } else o.push(s[i]); } s = o; });
    return s;
  }

  /** Minimum edit distance with insertion/deletion cost 1 and substitution cost sub; returns table, distance and one alignment. */
  function editDistance(src, tgt, sub = 1) {
    const n = src.length, m = tgt.length, D = [], B = [];
    for (let i = 0; i <= n; i++) { D.push(new Array(m + 1).fill(0)); B.push(new Array(m + 1).fill('')); }
    for (let i = 1; i <= n; i++) { D[i][0] = i; B[i][0] = 'del'; }
    for (let j = 1; j <= m; j++) { D[0][j] = j; B[0][j] = 'ins'; }
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      const same = src[i - 1] === tgt[j - 1], dg = D[i - 1][j - 1] + (same ? 0 : sub), de = D[i - 1][j] + 1, in_ = D[i][j - 1] + 1, best = Math.min(dg, de, in_);
      D[i][j] = best; B[i][j] = best === dg ? (same ? 'match' : 'sub') : best === de ? 'del' : 'ins';
    }
    const ops = []; let i = n, j = m;
    while (i > 0 || j > 0) { const b = B[i][j]; ops.unshift({ op: b, a: b === 'ins' ? '*' : src[i - 1], b: b === 'del' ? '*' : tgt[j - 1] }); if (b === 'match' || b === 'sub') { i--; j--; } else if (b === 'del') i--; else j--; }
    return { D, B, dist: D[n][m], ops };
  }
  /** Classify a single Damerau–Levenshtein edit turning the correct word w into typo x (null if not one edit). */
  function singleEdit(x, w) {
    if (x === w) return null;
    if (x.length === w.length + 1) { for (let i = 0; i < x.length; i++) if (x.slice(0, i) + x.slice(i + 1) === w) return { type: 'insertion', detail: `${i ? x[i - 1] : '#'}→${i ? x[i - 1] : ''}${x[i]}`, ch: x[i] }; }
    if (x.length + 1 === w.length) { for (let i = 0; i < w.length; i++) if (w.slice(0, i) + w.slice(i + 1) === x) return { type: 'deletion', detail: `${i ? w[i - 1] : '#'}${w[i]}→${i ? w[i - 1] : '#'}`, ch: w[i] }; }
    if (x.length === w.length) {
      const d = []; for (let i = 0; i < x.length; i++) if (x[i] !== w[i]) d.push(i);
      if (d.length === 1) return { type: 'substitution', detail: `${w[d[0]]}→${x[d[0]]}`, ch: w[d[0]] };
      if (d.length === 2 && d[1] === d[0] + 1 && x[d[0]] === w[d[1]] && x[d[1]] === w[d[0]]) return { type: 'transposition', detail: `${w[d[0]]}${w[d[1]]}→${x[d[0]]}${x[d[1]]}`, ch: w[d[0]] + w[d[1]] };
    }
    return null;
  }
  /** Noisy channel: rank candidates c by P(x|c)·P(c). cands: [{w, pw, pxw}]. */
  function noisyChannel(x, cands) {
    const rows = cands.map(c => ({ ...c, edit: singleEdit(x, c.w), score: c.pw * c.pxw })), tot = sum(rows.map(r => r.score));
    rows.forEach(r => r.post = r.score / tot);
    return { rows, best: rows.reduce((a, b) => (b.score > a.score ? b : a)) };
  }

  /** n-gram counts from sentences (arrays of words) with <s> and </s>. */
  function ngramModel(sents, n = 2) {
    const pad = s => [...new Array(n - 1).fill('<s>'), ...s, '</s>'];
    const grams = new Map(), ctx = new Map(), uni = new Map(); let N = 0;
    sents.forEach(s0 => { const s = pad(s0); s.forEach(w => { if (w !== '<s>') { uni.set(w, (uni.get(w) || 0) + 1); N++; } });
      for (let i = n - 1; i < s.length; i++) { const h = s.slice(i - n + 1, i).join(' '), g = h + '|' + s[i]; grams.set(g, (grams.get(g) || 0) + 1); ctx.set(h, (ctx.get(h) || 0) + 1); } });
    const V = uni.size;
    return { n, grams, ctx, uni, N, V, pad };
  }
  /** P(w | h) under 'mle', 'laplace', 'addk' (k) or 'kn' (interpolated Kneser–Ney, bigrams, discount d). */
  function ngramProb(M, h, w, method = 'mle', o = {}) {
    const c = M.grams.get(h + '|' + w) || 0, ch = M.ctx.get(h) || 0;
    if (method === 'mle') return ch ? c / ch : 0;
    if (method === 'laplace') return (c + 1) / (ch + M.V);
    if (method === 'addk') { const k = o.k == null ? 0.5 : o.k; return (c + k) / (ch + k * M.V); }
    if (method === 'kn') {
      const d = o.d == null ? 0.75 : o.d, left = new Map(), follow = new Map(); let types = 0;
      for (const g of M.grams.keys()) { const [hh, ww] = g.split('|'); left.set(ww, (left.get(ww) || 0) + 1); if (hh === h) follow.set(ww, 1); types++; }
      const pcont = (left.get(w) || 0) / types, lam = ch ? d * follow.size / ch : 1;
      return (ch ? Math.max(c - d, 0) / ch : 0) + lam * pcont;
    }
    return 0;
  }
  /** Probability of a sentence (array of words) as a product of n-gram probabilities, with the factors. */
  function sentenceProb(M, s0, method = 'mle', o = {}) {
    const s = M.pad(s0), factors = []; let p = 1, lp = 0;
    for (let i = M.n - 1; i < s.length; i++) { const h = s.slice(i - M.n + 1, i).join(' '), q = ngramProb(M, h, s[i], method, o); factors.push({ h, w: s[i], p: q }); p *= q; lp += Math.log2(q); }
    return { p, factors, perplexity: Math.pow(2, -lp / factors.length) };
  }
  /** Perplexity of a test set of sentences: 2^(−(1/N) Σ log₂ P). */
  function perplexity(M, test, method = 'laplace', o = {}) { let lp = 0, N = 0; test.forEach(s => sentenceProb(M, s, method, o).factors.forEach(f => { lp += Math.log2(f.p); N++; })); return Math.pow(2, -lp / N); }
  /** Unigram model from counts with an explicit total; returns P(phrase). */
  function unigramPhrase(counts, total, phrase) { const ps = phrase.map(w => (counts[w] || 0) / total); return { ps, p: ps.reduce((a, b) => a * b, 1) }; }
  /** Good–Turing adjusted counts c* = (c + 1) N_{c+1} / N_c and the unseen mass N₁ / N. */
  function goodTuring(countsOfCounts, N) { const Nc = c => countsOfCounts[c] || 0, out = {}; Object.keys(countsOfCounts).map(Number).forEach(c => { out[c] = Nc(c + 1) ? (c + 1) * Nc(c + 1) / Nc(c) : null; }); return { cstar: out, p0: Nc(1) / N }; }
  /** Linear interpolation λ₃P(w|w₁w₂) + λ₂P(w|w₂) + λ₁P(w). */
  const interpolate = (ps, ls) => sum(ps.map((p, i) => p * ls[i]));

  /** Viterbi for an HMM: tags, pi[t], A[t][t'], B[t][word]. Returns the trellis, backpointers, best path and its probability. */
  function viterbi(words, tags, pi, A, B) {
    const T = words.length, V = [], BP = [];
    V.push(tags.map(t => pi[t] * ((B[t] || {})[words[0]] || 0))); BP.push(tags.map(() => -1));
    for (let i = 1; i < T; i++) {
      const row = [], bp = [];
      tags.forEach((t, j) => { let best = 0, arg = 0; tags.forEach((s, k) => { const v = V[i - 1][k] * A[s][t]; if (v > best) { best = v; arg = k; } }); row.push(best * ((B[t] || {})[words[i]] || 0)); bp.push(arg); });
      V.push(row); BP.push(bp);
    }
    let last = 0; V[T - 1].forEach((v, j) => { if (v > V[T - 1][last]) last = j; });
    const path = [last]; for (let i = T - 1; i > 0; i--) path.unshift(BP[i][path[0]]);
    return { V, BP, path: path.map(j => tags[j]), prob: V[T - 1][last] };
  }
  /** Forward algorithm: total probability of the word sequence. */
  function forward(words, tags, pi, A, B) {
    let a = tags.map(t => pi[t] * ((B[t] || {})[words[0]] || 0));
    for (let i = 1; i < words.length; i++) a = tags.map(t => sum(tags.map((s, k) => a[k] * A[s][t])) * ((B[t] || {})[words[i]] || 0));
    return sum(a);
  }
  /** Estimate HMM parameters (MLE) from tagged sentences [[word, tag], ...]. */
  function hmmTrain(tagged) {
    const pi = {}, A = {}, B = {}, tc = {}, start = tagged.length;
    tagged.forEach(s => s.forEach(([w, t], i) => { tc[t] = (tc[t] || 0) + 1; (B[t] = B[t] || {})[w] = (B[t][w] || 0) + 1; if (!i) pi[t] = (pi[t] || 0) + 1; else { const p = s[i - 1][1]; (A[p] = A[p] || {})[t] = (A[p][t] || 0) + 1; } }));
    const tags = Object.keys(tc), from = {}; tagged.forEach(s => s.slice(0, -1).forEach(([, t]) => { from[t] = (from[t] || 0) + 1; }));
    const P = {}, Aa = {}, Bb = {};
    tags.forEach(t => { P[t] = (pi[t] || 0) / start; Aa[t] = {}; tags.forEach(u => { Aa[t][u] = from[t] ? ((A[t] || {})[u] || 0) / from[t] : 0; }); Bb[t] = {}; Object.entries(B[t]).forEach(([w, c]) => { Bb[t][w] = c / tc[t]; }); });
    return { tags, pi: P, A: Aa, B: Bb };
  }

  /** Grammar helpers: rules as {LHS: [[...rhs], ...]}; a symbol is a terminal if it is not a key. */
  const isNT = (G, x) => Object.prototype.hasOwnProperty.call(G, x);
  /** Top-down, depth-first, left-to-right parse with backtracking; records every expansion, match and backtrack. */
  function topDown(G, words, start = 'S', limit = 4000) {
    const trace = []; let steps = 0;
    function expand(sym, i, depth) {
      if (++steps > limit || depth > 40) return [];
      if (!isNT(G, sym)) { const ok = words[i] === sym; trace.push({ kind: ok ? 'match' : 'fail', sym, i }); return ok ? [{ end: i + 1, tree: sym, rules: [] }] : []; }
      const out = [];
      for (const rhs of G[sym]) {
        if (rhs.length && !isNT(G, rhs[0]) && words[i] !== rhs[0] && rhs.length === 1) { trace.push({ kind: 'fail', sym, rule: `${sym} → ${rhs.join(' ')}`, i }); continue; }
        trace.push({ kind: 'expand', rule: `${sym} → ${rhs.map(x => isNT(G, x) ? x : `'${x}'`).join(' ')}`, i });
        let partial = [{ end: i, kids: [], rules: [`${sym} → ${rhs.map(x => isNT(G, x) ? x : `'${x}'`).join(' ')}`] }];
        for (const x of rhs) { const next = []; partial.forEach(p => { if (p.end > words.length) return; expand(x, p.end, depth + 1).forEach(r => next.push({ end: r.end, kids: p.kids.concat([r.tree]), rules: p.rules.concat(r.rules) })); }); partial = next; if (!partial.length) break; }
        if (!partial.length) trace.push({ kind: 'backtrack', rule: `${sym} → ${rhs.join(' ')}`, i });
        partial.forEach(p => out.push({ end: p.end, tree: { label: sym, kids: p.kids }, rules: p.rules }));
      }
      return out;
    }
    const all = expand(start, 0, 0).filter(r => r.end === words.length);
    return { parses: all, trace, steps, ok: all.length > 0, rules: all.length ? all[0].rules : [], tree: all.length ? all[0].tree : null };
  }
  /** Bracketed string of a tree {label, kids} (leaves are strings). */
  const bracket = t => typeof t === 'string' ? t : `(${t.label} ${t.kids.map(bracket).join(' ')})`;
  /** Earley chart parser. POS: {word: [tags]} for preterminals; returns charts of states {lhs, rhs, dot, start, end, op, id, from}. */
  function earley(G, POS, words, start = 'S') {
    const charts = words.map(() => []).concat([[]]), all = []; let id = 0;
    const key = s => `${s.lhs}→${s.rhs.join(' ')}•${s.dot}@${s.start}`;
    const seen = charts.map(() => new Set());
    const add = (s, k) => { const kk = key(s); if (seen[k].has(kk)) return null; seen[k].add(kk); s.id = id++; s.end = k; charts[k].push(s); all.push(s); return s; };
    const isPOS = x => Object.values(POS).some(ts => ts.includes(x));
    add({ lhs: 'γ', rhs: [start], dot: 0, start: 0, op: 'Dummy start state', from: [] }, 0);
    for (let k = 0; k <= words.length; k++) {
      for (let q = 0; q < charts[k].length; q++) {
        const s = charts[k][q], next = s.rhs[s.dot];
        if (next === undefined) { // completer
          charts[s.start].forEach(t => { if (t.rhs[t.dot] === s.lhs) add({ lhs: t.lhs, rhs: t.rhs, dot: t.dot + 1, start: t.start, op: 'Completer', from: [t.id, s.id] }, k); });
        } else if (isPOS(next) && !isNT(G, next)) { // scanner
          if (k < words.length && (POS[words[k]] || []).includes(next)) add({ lhs: next, rhs: [words[k]], dot: 1, start: k, op: 'Scanner', from: [s.id] }, k + 1);
        } else if (isNT(G, next)) { // predictor
          G[next].forEach(rhs => add({ lhs: next, rhs, dot: 0, start: k, op: 'Predictor', from: [s.id] }, k));
        }
      }
    }
    const done = charts[words.length].find(s => s.lhs === start && s.start === 0 && s.dot === s.rhs.length);
    const byId = new Map(all.map(s => [s.id, s]));
    function tree(s) { // rebuild from completer back-pointers
      if (s.op === 'Scanner') return { label: s.lhs, kids: [s.rhs[0]] };
      const kids = []; let cur = s;
      while (cur && cur.dot > 0) { if (cur.op !== 'Completer') break; kids.unshift(tree(byId.get(cur.from[1]))); cur = byId.get(cur.from[0]); }
      return { label: s.lhs, kids };
    }
    const show = s => `${s.lhs} → ${s.rhs.slice(0, s.dot).join(' ')} • ${s.rhs.slice(s.dot).join(' ')}`.replace(/\s+/g, ' ').trim() + ` [${s.start},${s.end}]`;
    return { charts, all, ok: !!done, tree: done ? tree(done) : null, count: all.length, show };
  }
  /** Shift-reduce (bottom-up) parse with a greedy reduce-first strategy; returns actions and the stack after each. */
  function shiftReduce(G, POS, words, start = 'S') {
    const rules = []; Object.entries(G).forEach(([l, rs]) => rs.forEach(r => rules.push([l, r])));
    // depth-first search over shift/reduce choices, reductions tried longest-first
    const best = { acts: null }; let steps = 0;
    function go(stack, i, acts) {
      if (best.acts || ++steps > 20000) return;
      if (i === words.length && stack.length === 1 && stack[0].label === start) { best.acts = acts; return; }
      const cands = [];
      rules.forEach(([l, r]) => { if (r.length <= stack.length && r.every((x, j) => stack[stack.length - r.length + j].label === x)) cands.push([l, r]); });
      cands.sort((a, b) => b[1].length - a[1].length);
      for (const [l, r] of cands) { const kids = stack.slice(stack.length - r.length); go(stack.slice(0, stack.length - r.length).concat([{ label: l, kids }]), i, acts.concat([{ op: `reduce ${l} → ${r.join(' ')}`, stack: stack.slice(0, stack.length - r.length).map(x => x.label).concat([l]).join(' ') }])); if (best.acts) return; }
      if (i < words.length) (POS[words[i]] || []).forEach(t => { if (best.acts) return; go(stack.concat([{ label: t, kids: [words[i]] }]), i + 1, acts.concat([{ op: `shift ${words[i]}/${t}`, stack: stack.map(x => x.label).concat([t]).join(' ') }])); });
    }
    go([], 0, []);
    return { ok: !!best.acts, acts: best.acts || [] };
  }

  /** Split lexical rules (A → 'word') out of a grammar: returns {G, POS} for Earley / shift-reduce. */
  function splitLex(G) { const g = {}, POS = {}; Object.entries(G).forEach(([A, rs]) => rs.forEach(r => { if (r.length === 1 && !isNT(G, r[0])) (POS[r[0]] = POS[r[0]] || []).push(A); else (g[A] = g[A] || []).push(r); })); return { G: g, POS }; }
  /** Merge a POS lexicon back into a grammar as lexical rules. */
  function joinLex(G, POS) { const g = JSON.parse(JSON.stringify(G)); Object.entries(POS).forEach(([w, ts]) => ts.forEach(t => (g[t] = g[t] || []).push([w]))); return g; }
  /** Leftmost derivation of a tree as bracketed strings, expanding one non-terminal per step: (S NP VP) → (S (NP Det N) VP) → … */
  function leftmost(tree) {
    const out = [], show = (t, open) => typeof t === 'string' ? t : open.has(t) ? `(${t.label} ${t.kids.map(k => show(k, open)).join(' ')})` : t.label;
    const open = new Set(), order = []; (function walk(t) { if (typeof t === 'string') return; order.push(t); t.kids.forEach(walk); })(tree);
    order.forEach(t => { open.add(t); out.push(show(tree, open)); });
    return out;
  }

  /** Probabilistic CKY. lex: [[A, word, p]]; bin: [[A, B, C, p]]. Returns the chart of best (Viterbi) or total (inside) probabilities, best tree and sentence probability. */
  function pcky(words, lex, bin, start = 'S') {
    const n = words.length, best = [], inside = [];
    for (let i = 0; i <= n; i++) { best.push([]); inside.push([]); for (let j = 0; j <= n; j++) { best[i].push({}); inside[i].push({}); } }
    const order = [];
    for (let j = 1; j <= n; j++) {
      lex.forEach(([A, w, p]) => { if (w === words[j - 1]) { best[j - 1][j][A] = { p, tree: { label: A, kids: [w] } }; inside[j - 1][j][A] = (inside[j - 1][j][A] || 0) + p; } });
      order.push([j - 1, j]);
      for (let i = j - 2; i >= 0; i--) {
        for (let k = i + 1; k < j; k++) bin.forEach(([A, B, C, p]) => {
          const L = best[i][k][B], R = best[k][j][C];
          if (L && R) { const v = p * L.p * R.p; if (!best[i][j][A] || v > best[i][j][A].p) best[i][j][A] = { p: v, tree: { label: A, kids: [L.tree, R.tree] }, split: k }; }
          const iL = inside[i][k][B], iR = inside[k][j][C]; if (iL && iR) inside[i][j][A] = (inside[i][j][A] || 0) + p * iL * iR;
        });
        order.push([i, j]);
      }
    }
    const top = best[0][n][start];
    return { best, inside, order, p: top ? top.p : 0, tree: top ? top.tree : null, total: inside[0][n][start] || 0 };
  }
  /** Probability of a given tree under a PCFG {"A→B C": p}. */
  function treeProb(t, R) { if (typeof t === 'string') return 1; const k = `${t.label}→${t.kids.map(c => typeof c === 'string' ? c : c.label).join(' ')}`; return (R[k] || 0) * t.kids.reduce((a, c) => a * treeProb(c, R), 1); }

  /** Arc-standard transition parsing driven by a static oracle from gold heads (1-based, 0 = root). */
  function arcStandard(words, heads, labels) {
    const n = words.length, stack = [0], buf = words.map((_, i) => i + 1), arcs = [], steps = [], name = i => i ? words[i - 1] : 'root';
    const deps = h => heads.reduce((c, x, i) => c + (x === h ? 1 : 0), 0), attached = new Map();
    const done = h => (attached.get(h) || 0) === deps(h);
    const snap = (op, arc) => steps.push({ op, stack: stack.map(name), buf: buf.map(name), arc: arc ? `${name(arc[0])} → ${name(arc[1])}${arc[2] ? ` (${arc[2]})` : ''}` : '' });
    snap('init');
    let guard = 0;
    while ((buf.length || stack.length > 1) && guard++ < 4 * n + 4) {
      const s1 = stack[stack.length - 1], s2 = stack[stack.length - 2];
      if (stack.length >= 2 && s2 !== 0 && heads[s2 - 1] === s1) { stack.splice(stack.length - 2, 1); arcs.push([s1, s2, labels && labels[s2 - 1]]); attached.set(s1, (attached.get(s1) || 0) + 1); snap('LEFTARC', arcs[arcs.length - 1]); }
      else if (stack.length >= 2 && s1 !== 0 && heads[s1 - 1] === s2 && done(s1)) { stack.pop(); arcs.push([s2, s1, labels && labels[s1 - 1]]); attached.set(s2, (attached.get(s2) || 0) + 1); snap('RIGHTARC', arcs[arcs.length - 1]); }
      else if (buf.length) { stack.push(buf.shift()); snap('SHIFT'); }
      else break;
    }
    return { steps, arcs, ok: stack.length === 1 && !buf.length, transitions: steps.length - 1 };
  }
  /** Is a dependency tree projective (no crossing arcs)? heads 1-based, 0 = root. */
  function projective(heads) { const arcs = heads.map((h, i) => [Math.min(h, i + 1), Math.max(h, i + 1)]); return !arcs.some(([a, b]) => arcs.some(([c, d]) => a < c && c < b && b < d)); }
  /** Labeled and unlabeled attachment scores. */
  function attachment(gold, goldL, pred, predL) { let u = 0, l = 0; gold.forEach((h, i) => { if (pred[i] === h) { u++; if (!goldL || goldL[i] === predL[i]) l++; } }); return { uas: u / gold.length, las: l / gold.length }; }

  /** PPMI table from a word × context count matrix. */
  function ppmi(M, alpha = 1) {
    const tot = sum(M.map(r => sum(r))), pw = M.map(r => sum(r) / tot);
    const cc = M[0].map((_, j) => sum(M.map(r => r[j]) ) ** alpha), ccs = sum(cc), pc = cc.map(c => c / ccs), pc1 = M[0].map((_, j) => sum(M.map(r => r[j])) / tot);
    const P = M.map(r => r.map(c => c / tot)), PMI = P.map((r, i) => r.map((p, j) => p > 0 ? Math.log2(p / (pw[i] * pc[j])) : -Infinity));
    return { tot, pw, pc: alpha === 1 ? pc1 : pc, P, PMI, PPMI: PMI.map(r => r.map(v => Math.max(0, v))) };
  }
  const dot = (a, b) => sum(a.map((x, i) => x * b[i])), norm = a => Math.sqrt(dot(a, a));
  const cosine = (a, b) => { const d = norm(a) * norm(b); return d ? dot(a, b) / d : 0; };
  /** tf-idf with tf = log10(count + 1) and idf = log10(N / df). M: terms × documents. */
  function tfidf(M) { const N = M[0].length, df = M.map(r => r.filter(c => c > 0).length), idf = df.map(d => d ? Math.log10(N / d) : 0); return { df, idf, W: M.map((r, i) => r.map(c => Math.log10(c + 1) * idf[i])) }; }
  /** One skip-gram negative-sampling update for target w, positive context c and negatives; returns new vectors and the loss before and after. */
  function sgnsStep(w, c, negs, eta) {
    const sig = x => 1 / (1 + Math.exp(-x)), loss = (w_, c_, n_) => -Math.log(sig(dot(c_, w_))) - sum(n_.map(n => Math.log(sig(-dot(n, w_)))));
    const before = loss(w, c, negs), gp = sig(dot(c, w)) - 1, gn = negs.map(n => sig(dot(n, w)));
    const c2 = c.map((x, i) => x - eta * gp * w[i]), n2 = negs.map((n, k) => n.map((x, i) => x - eta * gn[k] * w[i]));
    const w2 = w.map((x, i) => x - eta * (gp * c[i] + sum(negs.map((n, k) => gn[k] * n[i]))));
    return { w: w2, c: c2, negs: n2, before, after: loss(w2, c2, n2), pPos: sig(dot(c, w)), pPos2: sig(dot(c2, w2)) };
  }
  /** Seeded skip-gram with negative sampling on tokenised sentences: window w, k negatives drawn from unigram^0.75; returns snapshots of the target vectors. */
  function trainSGNS(sents, o = {}) {
    const dim = o.dim || 2, epochs = o.epochs || 60, win = o.win || 1, k = o.k || 2, eta = o.eta || 0.08; let seed = o.seed || 7;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const vocab = [...new Set(sents.flat())], id = new Map(vocab.map((w, i) => [w, i])), cnt = vocab.map(w => sents.flat().filter(x => x === w).length);
    const pw = cnt.map(c => Math.pow(c, 0.75)), z = sum(pw), cdf = []; pw.reduce((a, p, i) => (cdf[i] = a + p / z), 0);
    const draw = () => { const r = rnd(); let i = cdf.findIndex(c => c >= r); return i < 0 ? vocab.length - 1 : i; };
    const W = vocab.map(() => Array.from({ length: dim }, () => (rnd() - 0.5) * 0.5)), Cv = vocab.map(() => Array.from({ length: dim }, () => (rnd() - 0.5) * 0.5));
    const snaps = [{ epoch: 0, W: W.map(v => v.slice()) }], every = o.every || 10; let loss = 0;
    for (let e = 1; e <= epochs; e++) {
      loss = 0;
      sents.forEach(s => s.forEach((w, i) => { for (let j = Math.max(0, i - win); j <= Math.min(s.length - 1, i + win); j++) { if (j === i) continue; const t = id.get(w), c = id.get(s[j]), negs = []; while (negs.length < k) { const q = draw(); if (q !== c && q !== t) negs.push(q); }
        const r = sgnsStep(W[t], Cv[c], negs.map(q => Cv[q]), eta); W[t] = r.w; Cv[c] = r.c; negs.forEach((q, m) => { Cv[q] = r.negs[m]; }); loss += r.before; } }));
      if (e % every === 0 || e === epochs) snaps.push({ epoch: e, W: W.map(v => v.slice()), loss });
    }
    const sim = (a, b) => cosine(W[id.get(a)], W[id.get(b)]);
    return { vocab, W, C: Cv, snaps, sim, loss };
  }

  /** BERT-style masking: choose ~rate of positions (seeded); of those 80% → [MASK], 10% → random word, 10% unchanged. */
  function maskTokens(toks, o = {}) {
    let seed = o.seed || 11; const rate = o.rate == null ? 0.15 : o.rate, vocab = o.vocab || toks;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const n = Math.max(1, Math.round(rate * toks.length)), idx = toks.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const pick = idx.slice(0, n).sort((a, b) => a - b), out = toks.slice(), how = {};
    pick.forEach((i, q) => { const kind = q % 10 < 8 ? 'mask' : q % 10 === 8 ? 'random' : 'keep'; how[i] = kind; if (kind === 'mask') out[i] = '[MASK]'; else if (kind === 'random') out[i] = vocab[Math.floor(rnd() * vocab.length)]; });
    return { out, pick, how };
  }

  /** Single-head self-attention with Q = K = V = X (scaled dot product); returns weights and contextual vectors. */
  function selfAttention(X) {
    const d = X[0].length, W = X.map(q => { const s = X.map(k => dot(q, k) / Math.sqrt(d)), m = Math.max(...s), e = s.map(v => Math.exp(v - m)), z = sum(e); return e.map(v => v / z); });
    return { W, Y: W.map(r => X[0].map((_, j) => sum(r.map((a, k) => a * X[k][j])))) };
  }
  /** Vector analogy a : b :: c : ? by nearest cosine to b − a + c (excluding a, b, c). */
  function analogy(E, a, b, c) { const t = E[b].map((x, i) => x - E[a][i] + E[c][i]); return Object.keys(E).filter(w => ![a, b, c].includes(w)).map(w => [w, cosine(E[w], t)]).sort((x, y) => y[1] - x[1]); }

  const STOP = new Set('a an the of in on at to for from by with and or but is are was were be been being it its this that these those which who whom what as into than then there their they them he she his her i you we our your my me us may can will would should could do does did not no so if while about over under between through during before after up down out off again further once here when where why how all any both each few more most other some such only own same too very just also has have had having am'.split(' '));
  /** Light normaliser for overlap counting: lower case, strip possessive ’s and a plural -s on longer words. */
  const norm1 = w => { let x = w.toLowerCase().replace(/['’]s$/, ''); if (x.length > 4 && x.endsWith('s') && !x.endsWith('ss')) x = x.slice(0, -1); return x; };
  const bag = (text, stop) => new Set(tokens(text).map(norm1).filter(w => !(stop && STOP.has(w))));
  /** Simplified Lesk: overlap between the context and each sense's gloss (+ examples); senses [{id, gloss, ex}]. */
  function lesk(context, senses, o = {}) {
    const C = bag(context, o.stop); if (o.target) C.delete(norm1(o.target)); const rows = senses.map(s => { const G = bag(s.gloss + ' ' + (s.ex || []).join(' '), o.stop), ov = [...G].filter(w => C.has(w)); return { id: s.id, overlap: ov, score: ov.length }; });
    const top = Math.max(...rows.map(r => r.score));
    return { rows, best: rows.find(r => r.score === top).id, ties: rows.filter(r => r.score === top).map(r => r.id) };
  }
  /** Original Lesk for two ambiguous words: score every sense pair by gloss overlap. */
  function leskPair(sa, sb, o = {}) { const out = []; sa.forEach(a => sb.forEach(b => { const A = bag(a.gloss, o.stop !== false), B = bag(b.gloss, o.stop !== false), ov = [...A].filter(w => B.has(w)); out.push({ a: a.id, b: b.id, overlap: ov, score: ov.length }); })); return out.sort((x, y) => y.score - x.score); }

  /** Multinomial naive Bayes with add-α smoothing; docs [{c, text}], test text. Unknown words are dropped. binary: clip counts per document. */
  function naiveBayes(docs, test, o = {}) {
    const a = o.alpha == null ? 1 : o.alpha, classes = [...new Set(docs.map(d => d.c))], tok = t => { const x = tokens(t); return o.binary ? [...new Set(x)] : x; };
    const vocab = new Set(docs.flatMap(d => tok(d.text))), V = vocab.size, cnt = {}, tot = {}, prior = {};
    classes.forEach(c => { cnt[c] = {}; tot[c] = 0; prior[c] = docs.filter(d => d.c === c).length / docs.length; });
    docs.forEach(d => tok(d.text).forEach(w => { cnt[d.c][w] = (cnt[d.c][w] || 0) + 1; tot[d.c]++; }));
    const tw = tok(test).filter(w => vocab.has(w));
    const rows = classes.map(c => { const lik = tw.map(w => ({ w, p: ((cnt[c][w] || 0) + a) / (tot[c] + a * V) })), score = prior[c] * lik.reduce((s, x) => s * x.p, 1); return { c, prior: prior[c], tokens: tot[c], lik, score, log: Math.log(prior[c]) + sum(lik.map(x => Math.log(x.p))) }; });
    const z = sum(rows.map(r => r.score)); rows.forEach(r => r.post = r.score / z);
    return { V, classes, rows, best: rows.reduce((x, y) => (y.score > x.score ? y : x)).c, dropped: tok(test).filter(w => !vocab.has(w)) };
  }
  /** Per-class precision, recall, F1 and macro / micro averages from a confusion matrix C[system][gold]. */
  function prf(C, labels) {
    const k = C.length, per = [];
    for (let i = 0; i < k; i++) { const tp = C[i][i], sys = sum(C[i]), gold = sum(C.map(r => r[i])), p = sys ? tp / sys : 0, r = gold ? tp / gold : 0; per.push({ label: labels ? labels[i] : i, tp, fp: sys - tp, fn: gold - tp, p, r, f1: p + r ? 2 * p * r / (p + r) : 0 }); }
    const TP = sum(per.map(x => x.tp)), FP = sum(per.map(x => x.fp)), FN = sum(per.map(x => x.fn)), mp = TP / (TP + FP), mr = TP / (TP + FN);
    return { per, macroP: sum(per.map(x => x.p)) / k, macroR: sum(per.map(x => x.r)) / k, macroF1: sum(per.map(x => x.f1)) / k, microP: mp, microR: mr, microF1: 2 * mp * mr / (mp + mr), accuracy: TP / sum(C.map(r => sum(r))) };
  }

  /** IBM Model 1 EM (no NULL word). pairs: [[foreignWords, englishWords]]; returns t(e|f) after each iteration. */
  function ibm1(pairs, iters = 5) {
    const F = [...new Set(pairs.flatMap(p => p[0]))], E = [...new Set(pairs.flatMap(p => p[1]))];
    let t = {}; F.forEach(f => { t[f] = {}; E.forEach(e => { t[f][e] = 1 / E.length; }); });
    const hist = [JSON.parse(JSON.stringify(t))];
    for (let it = 0; it < iters; it++) {
      const count = {}, total = {}; F.forEach(f => { count[f] = {}; total[f] = 0; });
      pairs.forEach(([fs, es]) => es.forEach(e => { const z = sum(fs.map(f => t[f][e])); fs.forEach(f => { const c = t[f][e] / z; count[f][e] = (count[f][e] || 0) + c; total[f] += c; }); }));
      const nt = {}; F.forEach(f => { nt[f] = {}; E.forEach(e => { nt[f][e] = (count[f][e] || 0) / total[f]; }); });
      t = nt; hist.push(JSON.parse(JSON.stringify(t)));
    }
    const align = pairs.map(([fs, es]) => es.map(e => fs.reduce((b, f) => (t[f][e] > t[b][e] ? f : b), fs[0])));
    return { F, E, t, hist, align };
  }
  /** BLEU with clipped n-gram precisions p1..pN, brevity penalty and geometric mean (uniform weights). */
  function bleu(cand, refs, N = 4) {
    const grams = (s, n) => { const m = new Map(); for (let i = 0; i + n <= s.length; i++) { const g = s.slice(i, i + n).join(' '); m.set(g, (m.get(g) || 0) + 1); } return m; };
    const prec = [];
    for (let n = 1; n <= N; n++) {
      const cg = grams(cand, n), maxRef = new Map(); refs.forEach(r => grams(r, n).forEach((c, g) => maxRef.set(g, Math.max(maxRef.get(g) || 0, c))));
      let clip = 0, tot = 0; cg.forEach((c, g) => { clip += Math.min(c, maxRef.get(g) || 0); tot += c; }); prec.push({ n, clip, tot, p: tot ? clip / tot : 0 });
    }
    const c = cand.length, r = refs.map(x => x.length).reduce((b, x) => (Math.abs(x - c) < Math.abs(b - c) || (Math.abs(x - c) === Math.abs(b - c) && x < b) ? x : b)), bp = c > r ? 1 : Math.exp(1 - r / c);
    const gm = prec.every(x => x.p > 0) ? Math.exp(sum(prec.map(x => Math.log(x.p))) / N) : 0;
    return { prec, bp, c, r, score: bp * gm };
  }
  /** Beam search over a next-token table P(prefix) → {token: p}; returns beams after each step and greedy result. */
  function beamSearch(next, k, maxLen = 4) {
    let beams = [{ seq: [], lp: 0 }]; const steps = [], fin = [];
    for (let t = 0; t < maxLen && beams.length; t++) {
      const cand = [];
      beams.forEach(b => { const dist = next(b.seq) || {}; Object.entries(dist).forEach(([w, p]) => cand.push({ seq: b.seq.concat([w]), lp: b.lp + Math.log(p) })); });
      cand.sort((a, b) => b.lp - a.lp); const keep = cand.slice(0, k);
      steps.push({ cand, keep: keep.map(x => x.seq.join(' ')) });
      beams = []; keep.forEach(x => (x.seq[x.seq.length - 1] === '</s>' ? fin.push(x) : beams.push(x)));
    }
    const all = fin.concat(beams).sort((a, b) => b.lp - a.lp);
    return { steps, best: all[0], finished: fin };
  }
  /** Scaled dot-product attention of one decoder query over encoder states. */
  function attend(q, Ks) { const s = Ks.map(k => dot(q, k)), m = Math.max(...s), e = s.map(v => Math.exp(v - m)), z = sum(e), a = e.map(v => v / z); return { scores: s, a, ctx: Ks[0].map((_, j) => sum(a.map((w, i) => w * Ks[i][j]))) }; }

  /** BIO tags from entity spans [[start, endExclusive, type]]. */
  function bio(n, spans) { const t = new Array(n).fill('O'); spans.forEach(([s, e, ty]) => { for (let i = s; i < e; i++) t[i] = (i === s ? 'B-' : 'I-') + ty; }); return t; }
  /** Entity spans back from BIO tags (an I- without a B- starts a span). */
  function spans(tags) { const out = []; let cur = null; tags.forEach((t, i) => { if (t === 'O' || t.startsWith('B-') || (t.startsWith('I-') && (!cur || cur[2] !== t.slice(2)))) { if (cur) { out.push(cur); cur = null; } if (t !== 'O') cur = [i, i + 1, t.slice(2)]; } else cur[1] = i + 1; }); if (cur) out.push(cur); return out; }
  /** Exact-match span precision / recall / F1. */
  function spanPRF(gold, pred) { const g = new Set(gold.map(s => s.join(','))), tp = pred.filter(s => g.has(s.join(','))).length, p = pred.length ? tp / pred.length : 0, r = gold.length ? tp / gold.length : 0; return { tp, p, r, f1: p + r ? 2 * p * r / (p + r) : 0 }; }
  /** Pattern bootstrapping for a binary relation: sentences contain [[X]] and [[Y]] style entity marks; seeds are [x, y] pairs. */
  function bootstrap(sents, seeds, rounds = 2) {
    const parse = s => { const m = [...s.matchAll(/\[\[([^\]]+)\]\]/g)]; if (m.length < 2) return null; const a = m[0], b = m[1]; return { x: a[1], y: b[1], mid: s.slice(a.index + a[0].length, b.index).trim().toLowerCase() }; };
    const P = sents.map(parse).filter(Boolean), known = new Set(seeds.map(p => p.join('|'))), pats = new Set(), hist = [];
    for (let r = 0; r < rounds; r++) {
      const newP = []; P.forEach(p => { if (known.has(p.x + '|' + p.y) && p.mid && !pats.has(p.mid)) { pats.add(p.mid); newP.push(p.mid); } });
      const newT = []; P.forEach(p => { if (pats.has(p.mid) && !known.has(p.x + '|' + p.y)) { known.add(p.x + '|' + p.y); newT.push([p.x, p.y]); } });
      hist.push({ patterns: newP, tuples: newT });
    }
    return { hist, patterns: [...pats], tuples: [...known].map(k => k.split('|')) };
  }

  /* Shared worked examples (textbook values the topics and simulations reuse). */
  const HMM = (() => {
    const tags = ['NNP', 'MD', 'VB', 'JJ', 'NN', 'RB', 'DT'], words = ['Janet', 'will', 'back', 'the', 'bill'];
    const piA = [0.2767, 0.0006, 0.0031, 0.0453, 0.0449, 0.0510, 0.2026];
    const Am = [[0.3777, 0.0110, 0.0009, 0.0084, 0.0584, 0.0090, 0.0025], [0.0008, 0.0002, 0.7968, 0.0005, 0.0008, 0.1698, 0.0041], [0.0322, 0.0005, 0.0050, 0.0837, 0.0615, 0.0514, 0.2231], [0.0366, 0.0004, 0.0001, 0.0733, 0.4509, 0.0036, 0.0036], [0.0096, 0.0176, 0.0014, 0.0086, 0.1216, 0.0177, 0.0068], [0.0068, 0.0102, 0.1011, 0.1012, 0.0120, 0.0728, 0.0479], [0.1147, 0.0021, 0.0002, 0.2157, 0.4744, 0.0102, 0.0017]];
    const Bm = [[0.000032, 0, 0, 0.000048, 0], [0, 0.308431, 0, 0, 0], [0, 0.000028, 0.000672, 0, 0.000028], [0, 0, 0.000340, 0, 0], [0, 0.000200, 0.000223, 0, 0.002337], [0, 0, 0.010446, 0, 0], [0, 0, 0, 0.506099, 0]];
    const pi = {}, A = {}, B = {};
    tags.forEach((t, i) => { pi[t] = piA[i]; A[t] = {}; tags.forEach((u, j) => { A[t][u] = Am[i][j]; }); B[t] = {}; words.forEach((w, k) => { if (Bm[i][k]) B[t][w] = Bm[i][k]; }); });
    return { tags, words, pi, A, B, Am, Bm, piA };
  })();
  const DATA = {
    hmm: HMM,
    zipfText: 'the cat sat on the mat and the dog sat on the log . the cat saw the dog and the dog saw the cat . a cat and a dog are not the same , but the cat and the dog both like the mat .',
    bpe: { low: 5, lowest: 2, newer: 6, wider: 3, new: 2 },
    acress: [{ w: 'actress', pw: 0.0000231, pxw: 0.000117 }, { w: 'cress', pw: 0.000000544, pxw: 0.00000144 }, { w: 'caress', pw: 0.00000170, pxw: 0.00000164 }, { w: 'access', pw: 0.0000916, pxw: 0.000000209 }, { w: 'across', pw: 0.000299, pxw: 0.0000093 }, { w: 'acres', pw: 0.0000318, pxw: 0.0000321 }],
    bigramCorpus: ['There is a big house', 'I buy a house', 'They buy the new house'],
    unigram: { counts: { terminal: 6, computer: 5, printer: 6, keyboard: 8, is: 10, the: 20 }, total: 100 },
    toyG: { S: [['NP', 'VP'], ['Aux', 'NP', 'VP'], ['VP']], NP: [['Det', 'NOM']], NOM: [['Noun'], ['Noun', 'NOM']], VP: [['Verb'], ['Verb', 'NP']], Det: [['that'], ['this'], ['a'], ['the']], Noun: [['book'], ['flight'], ['meal'], ['man']], Verb: [['book'], ['include'], ['reads']], Aux: [['does']] },
    l1G: { S: [['NP', 'VP'], ['Aux', 'NP', 'VP'], ['VP']], NP: [['Pronoun'], ['Proper-Noun'], ['Det', 'Nominal']], Nominal: [['Noun'], ['Nominal', 'Noun'], ['Nominal', 'PP']], VP: [['Verb'], ['Verb', 'NP'], ['Verb', 'NP', 'PP'], ['Verb', 'PP'], ['VP', 'PP']], PP: [['Preposition', 'NP']] },
    l1POS: { book: ['Noun', 'Verb'], that: ['Det'], this: ['Det'], flight: ['Noun'], include: ['Verb'], does: ['Aux'], a: ['Det'], the: ['Det'], meal: ['Noun'], from: ['Preposition'], to: ['Preposition'], houston: ['Proper-Noun'], twa: ['Proper-Noun'], i: ['Pronoun'], prefer: ['Verb'], morning: ['Noun'] },
    pcfg1: { words: 'the flight includes a meal', lex: [['Det', 'the', 0.4], ['Det', 'a', 0.4], ['N', 'meal', 0.01], ['N', 'flight', 0.02], ['V', 'includes', 0.05]], bin: [['S', 'NP', 'VP', 0.8], ['NP', 'Det', 'N', 0.3], ['VP', 'V', 'NP', 0.2]] },
    pcfg2: { words: 'astronomers saw stars with ears', lex: [['P', 'with', 1], ['V', 'saw', 1], ['NP', 'astronomers', 0.1], ['NP', 'ears', 0.18], ['NP', 'saw', 0.04], ['NP', 'stars', 0.18], ['NP', 'telescopes', 0.1]], bin: [['S', 'NP', 'VP', 1], ['PP', 'P', 'NP', 1], ['VP', 'V', 'NP', 0.7], ['VP', 'VP', 'PP', 0.3], ['NP', 'NP', 'PP', 0.4]] },
    dep: { words: ['book', 'me', 'the', 'morning', 'flight'], heads: [0, 1, 5, 5, 1], labels: ['root', 'iobj', 'det', 'compound', 'obj'] },
    ppmiJM: { rows: ['apricot', 'pineapple', 'digital', 'information'], cols: ['computer', 'data', 'pinch', 'result', 'sugar'], M: [[0, 0, 1, 0, 1], [0, 0, 1, 0, 1], [2, 1, 0, 1, 0], [1, 6, 0, 4, 0]] },
    ppmiExam: { rows: ['beer', 'milk', 'jungle', 'vodka'], cols: ['alcohol', 'drink', 'bottle', 'lion'], M: [[50, 80, 60, 1], [5, 90, 25, 0], [3, 11, 3, 90], [6, 7, 5, 0]] },
    shakespeare: { rows: ['battle', 'good', 'fool', 'wit'], cols: ['As You Like It', 'Twelfth Night', 'Julius Caesar', 'Henry V'], M: [[1, 0, 7, 13], [114, 80, 62, 89], [36, 58, 1, 4], [20, 15, 2, 3]] },
    pen: { context: 'ink leaked from a female journalist\'s pen', target: 'pen', senses: [{ id: 'pen#1', gloss: 'a writing implement with a point from which ink flows' }, { id: 'pen#2', gloss: 'an enclosure for confining livestock' }, { id: 'pen#3', gloss: 'a portable enclosure in which babies may be left to play' }, { id: 'pen#4', gloss: 'a correctional institution for those convicted of major crimes' }, { id: 'pen#5', gloss: 'a female swan' }] },
    bank: { context: 'The bank can guarantee deposits will eventually cover future tuition costs because it invests in adjustable-rate mortgage securities', target: 'bank', senses: [{ id: 'bank¹', gloss: 'a financial institution that accepts deposits and channels the money into lending activities', ex: ['he cashed a check at the bank', 'that bank holds the mortgage on my home'] }, { id: 'bank²', gloss: 'sloping land (especially the slope beside a body of water)', ex: ['they pulled the canoe up on the bank', 'he sat on the bank of the river and watched the currents'] }] },
    pine: [{ id: 'pine¹', gloss: 'kinds of evergreen tree with needle-shaped leaves' }, { id: 'pine²', gloss: 'waste away through sorrow or illness' }],
    cone: [{ id: 'cone¹', gloss: 'solid body which narrows to a point' }, { id: 'cone²', gloss: 'something of this shape whether solid or hollow' }, { id: 'cone³', gloss: 'fruit of certain evergreen trees' }],
    sentiment: { docs: [{ c: '−', text: 'just plain boring' }, { c: '−', text: 'entirely predictable and lacks energy' }, { c: '−', text: 'no surprises and very few laughs' }, { c: '+', text: 'very powerful' }, { c: '+', text: 'the most fun film of the summer' }], test: 'predictable with no fun' },
    china: { docs: [{ c: 'China', text: 'Chinese Beijing Chinese' }, { c: 'China', text: 'Chinese Chinese Shanghai' }, { c: 'China', text: 'Chinese Macao' }, { c: 'Japan', text: 'Tokyo Japan Chinese' }], test: 'Chinese Chinese Chinese Tokyo Japan' },
    confusion: { labels: ['urgent', 'normal', 'spam'], C: [[8, 10, 1], [5, 60, 50], [3, 30, 200]] },
    sgnsCorpus: ['cat drinks milk', 'dog drinks water', 'cat chases mouse', 'dog chases cat', 'cat eats fish', 'dog eats meat', 'car needs fuel', 'truck needs fuel', 'car drives road', 'truck drives road', 'car carries people', 'truck carries goods', 'cat sleeps', 'dog sleeps'], sgnsOpts: { dim: 2, k: 2, epochs: 300, eta: 0.03, win: 2, every: 30 },
    ctx: { dims: ['finance', 'water', 'function'], E: { deposit: [1.5, 0, 0.2], money: [2, 0, 0], at: [0, 0, 1], the: [0, 0, 1], bank: [0.6, 0.6, 0.3], fish: [0, 1.5, 0.2], by: [0, 0, 1], river: [0, 2, 0] }, a: ['deposit', 'money', 'at', 'the', 'bank'], b: ['fish', 'by', 'the', 'river', 'bank'] },
    beam: { '': { I: 0.55, hungry: 0.45 }, I: { have: 0.4, am: 0.35, hunger: 0.25 }, hungry: { am: 0.4, I: 0.3, '</s>': 0.3 }, 'I have': { hunger: 0.5, a: 0.3, '</s>': 0.2 }, 'I am': { hungry: 0.9, '</s>': 0.1 }, 'I have hunger': { '</s>': 0.6, '.': 0.4 }, 'I am hungry': { '</s>': 0.95, '.': 0.05 }, 'hungry am': { I: 0.7, '</s>': 0.3 }, 'I hunger': { '</s>': 1 }, 'hungry I': { am: 1 } },
    ibm: [[['das', 'Haus'], ['the', 'house']], [['das', 'Buch'], ['the', 'book']], [['ein', 'Buch'], ['a', 'book']]],
    bleu: { cand: 'the cat sat on the mat', refs: ['the cat is sitting on the mat', 'there is a cat on the mat'] },
    ir: { docs: ['the tea estates of Kandy grow fine tea', 'Kandy is a city in the hills of Sri Lanka', 'cricket is played across Sri Lanka'], q: 'Kandy tea' },
    ner: { words: ['Ada', 'Lovelace', 'worked', 'with', 'Charles', 'Babbage', 'in', 'London', 'in', '1843', '.'], gold: [[0, 2, 'PER'], [4, 6, 'PER'], [7, 8, 'LOC'], [9, 10, 'DATE']], pred: [[0, 2, 'PER'], [5, 6, 'PER'], [7, 8, 'LOC'], [9, 10, 'DATE'], [2, 3, 'ORG']] },
    boot: { seeds: [['Kandy', 'Sri Lanka']], sents: ['[[Kandy]] is a city in [[Sri Lanka]] known for its temple.', '[[Galle]] is a city in [[Sri Lanka]] on the south coast.', '[[Kyoto]] is a city in [[Japan]] with many shrines.', '[[Kandy]] , located in [[Sri Lanka]] , is in the hills.', '[[Porto]] , located in [[Portugal]] , sits on the Douro.', '[[Kyoto]] lies in [[Japan]] , west of Tokyo.', '[[Lima]] lies in [[Peru]] near the coast.', '[[Pluto]] lies in [[the Kuiper belt]] .', '[[Mumbai]] is the capital of [[Maharashtra]] .', '[[Lyon]] is a city in [[France]] .'] }
  };

  VCS.nlp = { DATA, HMM, splitLex, joinLex, leftmost, trainSGNS, maskTokens, tokens, freq, freqOfFreq, zipfFit, heaps, bpeLearn, bpeSegment, editDistance, singleEdit, noisyChannel, ngramModel, ngramProb, sentenceProb, perplexity, unigramPhrase, goodTuring, interpolate, viterbi, forward, hmmTrain, isNT, topDown, bracket, earley, shiftReduce, pcky, treeProb, arcStandard, projective, attachment, ppmi, cosine, dot, tfidf, sgnsStep, selfAttention, analogy, STOP, lesk, leskPair, naiveBayes, prf, ibm1, bleu, beamSearch, attend, bio, spans, spanPRF, bootstrap, r4 };
})();

/* ---- Advanced machine learning: perceptron & LMS, dimensionality reduction (distance concentration, MDS, FastMap, random projection), transfer learning with a tiny MLP, linear autoencoder, 1-D GAN, MAML on quadratic tasks, active learning and self-training, concept-drift detectors (DDM, Page–Hinkley, CUSUM, ADWIN-style window, PSI, KS), LLM arithmetic (positional encoding, sampling, MoE gating, LoRA, KV cache) and MLOps rollouts ---- */
(function () {
  const VCS = window.VCS;
  const sum = a => a.reduce((s, v) => s + v, 0), mean = a => (a.length ? sum(a) / a.length : 0), sig = z => 1 / (1 + Math.exp(-z));
  const dist = (a, b) => Math.sqrt(sum(a.map((v, i) => (v - b[i]) ** 2)));

  /* ---------- perceptron and LMS (Widrow–Hoff delta rule) ---------- */
  const GATES = { AND: [[0, 0, 0], [0, 1, 0], [1, 0, 0], [1, 1, 1]], OR: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]], XOR: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]], NAND: [[0, 0, 1], [0, 1, 1], [1, 0, 1], [1, 1, 0]] };
  /** Train on rows [x1, x2, t] (t ∈ {0,1}); rule 'perceptron' uses the thresholded output, 'lms' the linear output with targets ±1. Bias input is +1. */
  function trainNeuron(rows, o = {}) {
    const eta = o.eta == null ? 0.1 : o.eta, epochs = o.epochs || 20, rule = o.rule || 'perceptron';
    let w = (o.w0 || [0, 0, 0]).slice(); const hist = [{ epoch: 0, w: w.slice(), errors: null, mse: null }], steps = [];
    for (let ep = 1; ep <= epochs; ep++) {
      let errs = 0, se = 0;
      rows.forEach(([x1, x2, t]) => {
        const x = [1, x1, x2], v = sum(x.map((xi, i) => xi * w[i]));
        if (rule === 'perceptron') { const y = v >= 0 ? 1 : 0, e = t - y; if (e) { errs++; w = w.map((wi, i) => wi + eta * e * x[i]); } steps.push({ ep, x, t, v, y, e, w: w.slice() }); }
        else { const d = t ? 1 : -1, e = d - v; se += e * e; if ((v >= 0 ? 1 : 0) !== t) errs++; w = w.map((wi, i) => wi + eta * e * x[i]); steps.push({ ep, x, t: d, v, y: v, e, w: w.slice() }); }
      });
      hist.push({ epoch: ep, w: w.slice(), errors: errs, mse: rule === 'lms' ? se / rows.length : null });
      if (rule === 'perceptron' && errs === 0 && !o.full) break;
    }
    const acc = mean(rows.map(([x1, x2, t]) => ((w[0] + w[1] * x1 + w[2] * x2 >= 0 ? 1 : 0) === t ? 1 : 0)));
    return { w, hist, steps, acc, converged: rule === 'perceptron' ? hist[hist.length - 1].errors === 0 : null };
  }

  /* ---------- dimensionality reduction ---------- */
  /** Relative contrast (Dmax − Dmin) / Dmin of distances from a query to n uniform points, for each dimension d. */
  function contrast(dims, n = 200, seed = 11) {
    return dims.map(d => { const r = VCS.rng(seed + d), q = Array.from({ length: d }, () => r.next()), ds = []; for (let i = 0; i < n; i++) ds.push(dist(q, Array.from({ length: d }, () => r.next()))); const mx = Math.max(...ds), mn = Math.min(...ds); return { d, min: mn, max: mx, rc: (mx - mn) / mn }; });
  }
  /** FastMap (Faloutsos & Lin 1995) on a distance matrix: k coordinates, pivots by the furthest-point heuristic starting from object `start`. */
  function fastmap(D, k = 2, start = 0) {
    const n = D.length, X = Array.from({ length: n }, () => []), iters = [];
    const d2 = (a, b, c) => { let v = D[a][b] ** 2; for (let j = 0; j < c; j++) v -= (X[a][j] - X[b][j]) ** 2; return v; };
    for (let c = 0; c < k; c++) {
      const far = a => { let b = a, best = -1; for (let i = 0; i < n; i++) { const v = d2(a, i, c); if (v > best) { best = v; b = i; } } return b; };
      const a = far(start), b = far(a), dab2 = d2(a, b, c);
      if (dab2 <= 1e-12) { for (let i = 0; i < n; i++) X[i][c] = 0; iters.push({ a, b, dab: 0, x: X.map(r => r[c]) }); continue; }
      const dab = Math.sqrt(dab2); for (let i = 0; i < n; i++) X[i][c] = (d2(a, i, c) + dab2 - d2(b, i, c)) / (2 * dab);
      iters.push({ a, b, dab, x: X.map(r => r[c]) });
    }
    return { X, iters };
  }
  /** Classical-stress MDS by gradient descent on Kruskal stress-1; returns snapshots. */
  function mds(D, k = 2, o = {}) {
    const n = D.length, r = VCS.rng(o.seed || 5), steps = o.steps || 200, eta = o.eta || 0.05; let Y = Array.from({ length: n }, () => Array.from({ length: k }, () => r.range(-1, 1)));
    const den = sum(D.flatMap((row, i) => row.slice(i + 1).map(v => v * v)));
    const stress = () => { let s = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) s += (dist(Y[i], Y[j]) - D[i][j]) ** 2; return Math.sqrt(s / den); };
    const snaps = [{ it: 0, Y: Y.map(p => p.slice()), stress: stress() }];
    for (let it = 1; it <= steps; it++) {
      const G = Y.map(() => new Array(k).fill(0));
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i === j) continue; const dij = Math.max(dist(Y[i], Y[j]), 1e-9), f = (dij - D[i][j]) / dij; for (let c = 0; c < k; c++) G[i][c] += f * (Y[i][c] - Y[j][c]); }
      Y = Y.map((p, i) => p.map((v, c) => v - eta * G[i][c]));
      if (it % (o.every || 20) === 0 || it === steps) snaps.push({ it, Y: Y.map(p => p.slice()), stress: stress() });
    }
    return { Y, snaps, stress: stress() };
  }
  /** Gaussian random projection R (k × n) / √k; returns the pairwise distance ratios ‖f(u) − f(v)‖ / ‖u − v‖. */
  function randomProjection(X, k, seed = 3) {
    const n = X[0].length, r = VCS.rng(seed), R = Array.from({ length: k }, () => Array.from({ length: n }, () => r.normal(0, 1) / Math.sqrt(k)));
    const P = X.map(x => R.map(row => sum(row.map((v, j) => v * x[j])))), ratios = [];
    for (let i = 0; i < X.length; i++) for (let j = i + 1; j < X.length; j++) ratios.push(dist(P[i], P[j]) / dist(X[i], X[j]));
    return { P, ratios, min: Math.min(...ratios), max: Math.max(...ratios), mean: mean(ratios) };
  }
  /** Johnson–Lindenstrauss target dimension k ≥ 4 ln M / (ε²/2 − ε³/3). */
  const jlDim = (M, eps) => Math.ceil(4 * Math.log(M) / (eps * eps / 2 - eps ** 3 / 3));
  function highDim(m, n, seed = 9) { const r = VCS.rng(seed); return Array.from({ length: m }, () => Array.from({ length: n }, () => r.normal(0, 1))); }

  /* ---------- tiny 1-hidden-layer tanh MLP for transfer learning ---------- */
  function mlpInit(h, seed) { const r = VCS.rng(seed); return { W: Array.from({ length: h }, () => r.normal(0, 1.5)), b: Array.from({ length: h }, () => r.normal(0, 1)), v: Array.from({ length: h }, () => r.normal(0, 0.3)), c: 0 }; }
  const mlpClone = m => ({ W: m.W.slice(), b: m.b.slice(), v: m.v.slice(), c: m.c });
  function mlpPred(m, x) { let y = m.c; for (let j = 0; j < m.W.length; j++) y += m.v[j] * Math.tanh(m.W[j] * x + m.b[j]); return y; }
  const mlpMSE = (m, xs, ys) => mean(xs.map((x, i) => (mlpPred(m, x) - ys[i]) ** 2));
  /** Full-batch gradient descent; freeze: 'none' | 'body' (only the head v, c trains). */
  function mlpTrain(m, xs, ys, o = {}) {
    const eta = o.eta || 0.05, epochs = o.epochs || 500, freeze = o.freeze || 'none', H = m.W.length, n = xs.length, curve = [], a = new Float64Array(H);
    const gW = new Float64Array(H), gb = new Float64Array(H), gv = new Float64Array(H);
    for (let ep = 0; ep < epochs; ep++) {
      gW.fill(0); gb.fill(0); gv.fill(0); let gc = 0;
      for (let i = 0; i < n; i++) { const x = xs[i]; let y = m.c; for (let j = 0; j < H; j++) { a[j] = Math.tanh(m.W[j] * x + m.b[j]); y += a[j] * m.v[j]; } const e = y - ys[i]; gc += e; for (let j = 0; j < H; j++) { gv[j] += e * a[j]; const d = e * m.v[j] * (1 - a[j] * a[j]); gW[j] += d * x; gb[j] += d; } }
      m.c -= eta * gc / n; for (let j = 0; j < H; j++) { m.v[j] -= eta * gv[j] / n; if (freeze !== 'body') { m.W[j] -= eta * gW[j] / n; m.b[j] -= eta * gb[j] / n; } }
      if (o.every && (ep % o.every === 0 || ep === epochs - 1)) curve.push({ ep, mse: mlpMSE(m, xs, ys) });
    }
    return { m, curve };
  }
  /** Transfer experiment: source f_s on many points, target f_t on a few; compare scratch, feature extraction (frozen body) and full fine-tuning. */
  function transferExperiment(o = {}) {
    const fs = x => Math.sin(x), ft = o.ft || (x => 1.3 * Math.sin(x) + 0.4), seed = o.seed || 5, r = VCS.rng(seed + 100), H = o.H || 10, nT = o.nT || 5, span = o.span || [-3, 0];
    const xs = Array.from({ length: 41 }, (_, i) => -3 + 6 * i / 40), ys = xs.map(fs);
    const xt = Array.from({ length: nT }, (_, i) => span[0] + (span[1] - span[0]) * (i + 0.5) / nT), yt = xt.map(x => ft(x) + r.normal(0, 0.05));
    const xtest = Array.from({ length: 61 }, (_, i) => -3 + i * 0.1), ytest = xtest.map(ft);
    const src = mlpTrain(mlpInit(H, seed), xs, ys, { eta: 0.1, epochs: o.srcEpochs || 2500 }).m;
    const ep = o.tEpochs || 600;
    const scratch = mlpTrain(mlpInit(H, seed + 1), xt, yt, { eta: 0.1, epochs: ep }).m;
    const frozen = mlpTrain(mlpClone(src), xt, yt, { eta: 0.1, epochs: ep, freeze: 'body' }).m;
    const fine = mlpTrain(mlpClone(src), xt, yt, { eta: 0.02, epochs: ep }).m;
    const ev = m => ({ train: mlpMSE(m, xt, yt), test: mlpMSE(m, xtest, ytest), curve: xtest.map(x => mlpPred(m, x)) });
    return { xs, ys, xt, yt, xtest, ytest, src: ev(src), srcOnSource: mlpMSE(src, xs, ys), scratch: ev(scratch), frozen: ev(frozen), fine: ev(fine) };
  }
  /** Zero-shot classification by attribute vectors: nearest class (cosine) to a predicted attribute vector. */
  function zeroShot(classes, pred) { const cos = (a, b) => sum(a.map((v, i) => v * b[i])) / (Math.sqrt(sum(a.map(v => v * v))) * Math.sqrt(sum(b.map(v => v * v))) || 1); const s = classes.map(c => ({ name: c.name, s: cos(c.attr, pred) })); return { scores: s, best: s.reduce((a, b) => (b.s > a.s ? b : a)).name }; }

  /* ---------- linear autoencoder 2 → 1 → 2 ---------- */
  function corrData(n = 40, seed = 4, ang = 0.6, s1 = 2, s2 = 0.4) { const r = VCS.rng(seed), c = Math.cos(ang), s = Math.sin(ang); return Array.from({ length: n }, () => { const u = r.normal(0, s1), v = r.normal(0, s2); return [c * u - s * v, s * u + c * v]; }); }
  /** Train encoder e (2-vector) and decoder d (2-vector) on centred data by gradient descent on reconstruction MSE. */
  function linearAE(X, o = {}) {
    const r = VCS.rng(o.seed || 8), eta = o.eta || 0.02, steps = o.steps || 300; let e = [r.range(-1, 1), r.range(-1, 1)], d = [r.range(-1, 1), r.range(-1, 1)];
    const mu = [mean(X.map(p => p[0])), mean(X.map(p => p[1]))], Z = X.map(p => [p[0] - mu[0], p[1] - mu[1]]);
    const loss = () => mean(Z.map(p => { const h = e[0] * p[0] + e[1] * p[1]; return (d[0] * h - p[0]) ** 2 + (d[1] * h - p[1]) ** 2; }));
    const snaps = [{ it: 0, e: e.slice(), d: d.slice(), loss: loss() }];
    for (let it = 1; it <= steps; it++) {
      const ge = [0, 0], gd = [0, 0];
      Z.forEach(p => { const h = e[0] * p[0] + e[1] * p[1], r0 = d[0] * h - p[0], r1 = d[1] * h - p[1]; gd[0] += 2 * r0 * h; gd[1] += 2 * r1 * h; const gh = 2 * (r0 * d[0] + r1 * d[1]); ge[0] += gh * p[0]; ge[1] += gh * p[1]; });
      e = e.map((v, i) => v - eta * ge[i] / Z.length); d = d.map((v, i) => v - eta * gd[i] / Z.length);
      if (it % (o.every || 15) === 0 || it === steps) snaps.push({ it, e: e.slice(), d: d.slice(), loss: loss() });
    }
    const cxx = mean(Z.map(p => p[0] * p[0])), cyy = mean(Z.map(p => p[1] * p[1])), cxy = mean(Z.map(p => p[0] * p[1]));
    const tr = cxx + cyy, det = cxx * cyy - cxy * cxy, l1 = tr / 2 + Math.sqrt(tr * tr / 4 - det), l2 = tr - l1, pc = Math.abs(cxy) > 1e-12 ? [l1 - cyy, cxy] : (cxx >= cyy ? [1, 0] : [0, 1]), pn = Math.hypot(...pc), pc1 = pc.map(v => v / pn);
    const dn = Math.hypot(...d), angle = Math.acos(Math.min(1, Math.abs((d[0] * pc1[0] + d[1] * pc1[1]) / dn))) * 180 / Math.PI;
    const recon = p => { const q = [p[0] - mu[0], p[1] - mu[1]], h = e[0] * q[0] + e[1] * q[1]; return [mu[0] + d[0] * h, mu[1] + d[1] * h]; };
    return { e, d, mu, snaps, loss: loss(), pc1, lambda: [l1, l2], angle, recon, err: p => { const q = recon(p); return (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; } };
  }

  /* ---------- GANs ---------- */
  /** GAN value V(D, G) = E_real[log D(x)] + E_fake[log(1 − D(G(z)))] from given discriminator outputs. */
  const ganValue = (dReal, dFake) => mean(dReal.map(Math.log)) + mean(dFake.map(v => Math.log(1 - v)));
  /** Optimal discriminator D*(x) = p_data / (p_data + p_g); at p_g = p_data the value is −log 4. */
  const optimalD = (pd, pg) => pd / (pd + pg);
  /** 1-D GAN: G(z) = a z + b, D(x) = σ(w1 x + w2 x² + c). Alternating minibatch SGD, non-saturating generator loss. */
  function gan1d(o = {}) {
    const r = VCS.rng(o.seed || 13), real = o.real || (() => r.normal(4, 0.6)), iters = o.iters || 1500, m = o.batch || 32, lrD = o.lrD || 0.02, lrG = o.lrG || 0.02, kD = o.kD || 1;
    let a = 1, b = 0, w1 = 0, w2 = 0, c = 0; const snaps = [], sc = 0.25;
    const D = x => sig(w1 * x * sc + w2 * (x * sc) ** 2 + c);
    for (let it = 0; it <= iters; it++) {
      if (it % (o.every || 100) === 0) { const zs = Array.from({ length: 400 }, () => r.normal()), xr = Array.from({ length: 400 }, real); snaps.push({ it, a, b, w: [w1, w2, c], fake: zs.map(z => a * z + b), real: xr, V: ganValue(xr.map(x => Math.min(1 - 1e-9, Math.max(1e-9, D(x)))), zs.map(z => Math.min(1 - 1e-9, Math.max(1e-9, D(a * z + b))))) }); }
      if (it === iters) break;
      for (let k = 0; k < kD; k++) {
        let g1 = 0, g2 = 0, gc = 0;
        for (let i = 0; i < m; i++) { const x = real(), s = x * sc, dr = D(x); g1 += (1 - dr) * s; g2 += (1 - dr) * s * s; gc += 1 - dr; const xf = a * r.normal() + b, sf = xf * sc, df = D(xf); g1 -= df * sf; g2 -= df * sf * sf; gc -= df; }
        w1 += lrD * g1 / m; w2 += lrD * g2 / m; c += lrD * gc / m;
      }
      let ga = 0, gb = 0;
      for (let i = 0; i < m; i++) { const z = r.normal(), xf = a * z + b, sf = xf * sc, df = D(xf), dx = (w1 * sc + 2 * w2 * sf * sc); ga += (1 - df) * dx * z; gb += (1 - df) * dx; }
      a += lrG * ga / m; b += lrG * gb / m;
    }
    return { a, b, w: [w1, w2, c], snaps, D };
  }
  /** Simultaneous gradient play on V(x, y) = x·y: x descends, y ascends; the radius grows by √(1 + η²) each step. */
  function bilinearGame(x0 = 1, y0 = 0, eta = 0.2, steps = 40) { const P = [[x0, y0]]; let x = x0, y = y0; for (let t = 0; t < steps; t++) { const nx = x - eta * y, ny = y + eta * x; x = nx; y = ny; P.push([x, y]); } return { P, r0: Math.hypot(x0, y0), r: Math.hypot(x, y), factor: Math.sqrt(1 + eta * eta) }; }
  function histogram(xs, lo, hi, bins) { const h = new Array(bins).fill(0), w = (hi - lo) / bins; xs.forEach(x => { const k = Math.floor((x - lo) / w); if (k >= 0 && k < bins) h[k]++; }); return h.map(v => v / (xs.length * w)); }

  /* ---------- learning paradigms ---------- */
  /** MAML vs joint pre-training on 1-D quadratic task losses L_t(w) = ½ h_t (w − w_t)², one inner step of size α. */
  function mamlQuadratic(tasks, alpha, o = {}) {
    const post = w => mean(tasks.map(([wt, h]) => 0.5 * h * (1 - alpha * h) ** 2 * (w - wt) ** 2)), pre = w => mean(tasks.map(([wt, h]) => 0.5 * h * (w - wt) ** 2));
    const wm = sum(tasks.map(([wt, h]) => h * (1 - alpha * h) ** 2 * wt)) / sum(tasks.map(([, h]) => h * (1 - alpha * h) ** 2)), wp = sum(tasks.map(([wt, h]) => h * wt)) / sum(tasks.map(([, h]) => h));
    const beta = o.beta || 0.5, steps = o.steps || 30; let w = o.w0 == null ? 0 : o.w0; const path = [{ k: 0, w, post: post(w) }];
    for (let k = 1; k <= steps; k++) { const g = mean(tasks.map(([wt, h]) => h * (1 - alpha * h) ** 2 * (w - wt))); w -= beta * g; path.push({ k, w, post: post(w) }); }
    const adapt = w0 => tasks.map(([wt, h]) => { const w1 = w0 - alpha * h * (w0 - wt); return { wt, h, w1, before: 0.5 * h * (w0 - wt) ** 2, after: 0.5 * h * (w1 - wt) ** 2 }; });
    return { wMaml: wm, wPre: wp, postMaml: post(wm), postPre: post(wp), preMaml: pre(wm), prePre: pre(wp), path, adaptMaml: adapt(wm), adaptPre: adapt(wp) };
  }
  /** Active learning on a 1-D threshold: uncertainty sampling (query nearest the current boundary = binary search) vs random queries. */
  function activeThreshold(n = 64, theta = 0.37, seed = 2) {
    const xs = Array.from({ length: n }, (_, i) => (i + 0.5) / n), lab = x => (x >= theta ? 1 : 0), r = VCS.rng(seed);
    let lo = 0, hi = n - 1; const act = [];
    if (lab(xs[lo]) === lab(xs[hi])) return { act, rnd: [] };
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; const y = lab(xs[mid]); if (y) hi = mid; else lo = mid; act.push({ i: mid, x: xs[mid], y, lo: xs[lo], hi: xs[hi] }); }
    const order = xs.map((_, i) => i).sort(() => r.next() - 0.5), rnd = []; let L = -1, H = n; 
    for (const i of order) { rnd.push({ i, x: xs[i], y: lab(xs[i]) }); if (lab(xs[i])) H = Math.min(H, i); else L = Math.max(L, i); if (H - L === 1) break; }
    return { xs, theta, act, rnd, boundary: [xs[lo], xs[hi]] };
  }
  /** Self-training on 1-D data: nearest-centroid classifier, add the most confident pseudo-labels each round. */
  function selfTrain(pts, labelled, rounds = 4, per = 3) {
    let L = labelled.map(i => ({ i, y: pts[i][1], pseudo: false })); const hist = [];
    for (let rd = 0; rd < rounds; rd++) {
      const cen = [0, 1].map(c => mean(L.filter(l => l.y === c).map(l => pts[l.i][0]))), used = new Set(L.map(l => l.i));
      const cand = pts.map((p, i) => ({ i, d0: Math.abs(p[0] - cen[0]), d1: Math.abs(p[0] - cen[1]) })).filter(c => !used.has(c.i)).map(c => ({ i: c.i, y: c.d1 < c.d0 ? 1 : 0, conf: Math.abs(c.d0 - c.d1) })).sort((a, b) => b.conf - a.conf).slice(0, per);
      cand.forEach(c => L.push({ i: c.i, y: c.y, pseudo: true })); hist.push({ round: rd + 1, cen, added: cand, correct: cand.filter(c => c.y === pts[c.i][1]).length });
    }
    return { L, hist };
  }

  /* ---------- concept drift ---------- */
  function errorStream(n = 1000, at = 500, p0 = 0.1, p1 = 0.3, seed = 17) { const r = VCS.rng(seed); return Array.from({ length: n }, (_, t) => (r.next() < (t < at ? p0 : p1) ? 1 : 0)); }
  /** DDM (Gama et al. 2004): warning at p + s ≥ p_min + 2 s_min, drift at ≥ p_min + 3 s_min (after minN samples). */
  function ddm(errs, minN = 30) {
    let n = 0, k = 0, pmin = Infinity, smin = Infinity, warn = null; const trace = [];
    for (let t = 0; t < errs.length; t++) {
      n++; k += errs[t]; const p = k / n, s = Math.sqrt(p * (1 - p) / n);
      if (n >= minN && p + s < pmin + smin) { pmin = p; smin = s; }
      const lvl = n < minN ? 'in-control' : p + s >= pmin + 3 * smin ? 'drift' : p + s >= pmin + 2 * smin ? 'warning' : 'in-control';
      trace.push({ t, p, s, ps: p + s, w: pmin + 2 * smin, d: pmin + 3 * smin, lvl });
      if (lvl === 'warning' && warn == null) warn = t; if (lvl === 'in-control') warn = null;
      if (lvl === 'drift') return { trace, drift: t, warning: warn };
    }
    return { trace, drift: null, warning: warn };
  }
  /** Page–Hinkley test for an increase in the mean: m_T = Σ (x_t − x̄_t − δ), alarm when m_T − min m_t > λ. */
  function pageHinkley(xs, delta = 0.005, lambda = 5) {
    let m = 0, M = 0, s = 0; const trace = [];
    for (let t = 0; t < xs.length; t++) { s += xs[t]; const xb = s / (t + 1); m += xs[t] - xb - delta; M = Math.min(M, m); const ph = m - M; trace.push({ t, xb, m, M, ph }); if (ph > lambda) return { trace, drift: t }; }
    return { trace, drift: null };
  }
  /** One-sided tabular CUSUM: g_t = max(0, g_{t−1} + x_t − μ0 − k), alarm when g_t > h. */
  function cusum(xs, mu0, k, h) { let g = 0; const trace = []; for (let t = 0; t < xs.length; t++) { g = Math.max(0, g + xs[t] - mu0 - k); trace.push({ t, x: xs[t], g }); if (g > h) return { trace, drift: t }; } return { trace, drift: null }; }
  /** ADWIN-style check: for the current window, find a split whose means differ by more than ε_cut (Hoeffding bound); drop the old part. */
  function adwin(xs, delta = 0.002, minSub = 10) {
    let W = []; const cuts = [], widths = [];
    for (let t = 0; t < xs.length; t++) {
      W.push(xs[t]);
      if (W.length >= 2 * minSub && t % 5 === 0) {
        const n = W.length, pre = [0]; W.forEach(v => pre.push(pre[pre.length - 1] + v));
        for (let s = minSub; s <= n - minSub; s += 5) { const n0 = s, n1 = n - s, m0 = pre[s] / n0, m1 = (pre[n] - pre[s]) / n1, mH = 1 / (1 / n0 + 1 / n1), eps = Math.sqrt(Math.log(4 * n / delta) / (2 * mH)); if (Math.abs(m0 - m1) > eps) { cuts.push({ t, drop: s, m0, m1, eps }); W = W.slice(s); break; } }
      }
      widths.push(W.length);
    }
    return { cuts, widths };
  }
  /** Population stability index Σ (A − E) ln(A / E) over bins (fractions). */
  function psi(expected, actual) { const rows = expected.map((e, i) => { const a = actual[i], v = (a - e) * Math.log(a / e); return { e, a, diff: a - e, ln: Math.log(a / e), v }; }); const tot = sum(rows.map(r => r.v)); return { rows, psi: tot, band: tot < 0.1 ? 'no significant shift' : tot < 0.25 ? 'moderate shift' : 'significant shift' }; }
  /** Two-sample Kolmogorov–Smirnov statistic and the 5% critical value 1.36 √((n+m)/(nm)). */
  function ks(a, b) { const A = a.slice().sort((x, y) => x - y), B = b.slice().sort((x, y) => x - y), all = [...new Set(A.concat(B))].sort((x, y) => x - y); let D = 0, at = null; const cdf = (S, x) => { let lo = 0, hi = S.length; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] <= x) lo = m + 1; else hi = m; } return lo / S.length; }; all.forEach(x => { const d = Math.abs(cdf(A, x) - cdf(B, x)); if (d > D) { D = d; at = x; } }); const crit = 1.36 * Math.sqrt((A.length + B.length) / (A.length * B.length)); return { D, at, crit, reject: D > crit }; }

  /* ---------- LLM arithmetic ---------- */
  /** Sinusoidal positional encoding PE(pos, 2i) = sin(pos / 10000^(2i/d)), PE(pos, 2i+1) = cos(…). */
  const posEnc = (pos, d) => Array.from({ length: d }, (_, j) => { const i = Math.floor(j / 2), ang = pos / Math.pow(10000, 2 * i / d); return j % 2 ? Math.cos(ang) : Math.sin(ang); });
  function softmaxT(logits, T = 1) { const z = logits.map(l => l / Math.max(T, 1e-6)), m = Math.max(...z), e = z.map(v => Math.exp(v - m)), s = sum(e); return e.map(v => v / s); }
  /** Sampling filters: temperature softmax, then top-k and/or top-p (nucleus) truncation and renormalisation. */
  function sampleDist(tokens, logits, o = {}) {
    const p = softmaxT(logits, o.T == null ? 1 : o.T), idx = p.map((v, i) => i).sort((a, b) => p[b] - p[a]); let keep = new Set(idx);
    if (o.k) keep = new Set(idx.slice(0, o.k));
    if (o.p != null && o.p < 1) { let c = 0; const ks2 = new Set(); for (const i of idx) { if (!keep.has(i)) continue; ks2.add(i); c += p[i]; if (c >= o.p - 1e-12) break; } keep = ks2; }
    const z = sum([...keep].map(i => p[i])), q = p.map((v, i) => (keep.has(i) ? v / z : 0));
    const ent = -sum(q.filter(v => v > 0).map(v => v * Math.log2(v)));
    return { p, q, kept: idx.filter(i => keep.has(i)).map(i => tokens[i]), greedy: tokens[idx[0]], entropy: ent };
  }
  /** Mixture-of-experts top-k gating: softmax over the k largest router logits. */
  function moeGate(logits, k = 2) { const idx = logits.map((v, i) => i).sort((a, b) => logits[b] - logits[a]).slice(0, k), g = softmaxT(idx.map(i => logits[i])); return { experts: idx, weights: g, combine: outs => sum(idx.map((e, j) => g[j] * outs[e])) }; }
  /** LoRA: trainable parameters r(d + k) instead of d·k for a d × k weight matrix. */
  const lora = (d, k, r) => ({ full: d * k, lora: r * (d + k), ratio: r * (d + k) / (d * k) });
  /** KV-cache bytes = 2 (K and V) × layers × kv-heads × head-dim × sequence × batch × bytes per value. */
  const kvCache = (o) => 2 * o.layers * o.heads * o.dHead * o.seq * o.batch * o.bytes;
  /** Approximate decoder-only transformer parameters: 12 L d² (attention 4d² + MLP 8d²) plus the embedding V·d. */
  const tParams = (L, d, V) => ({ blocks: 12 * L * d * d, emb: V * d, total: 12 * L * d * d + V * d });

  /* ---------- MLOps: staged canary rollout ---------- */
  /** Canary: route traffic stages to the new model; two-proportion z-test of error rates at each stage, roll back if z > zCrit. */
  function canary(o = {}) {
    const r = VCS.rng(o.seed || 31), stages = o.stages || [0.05, 0.25, 0.5, 1], perStage = o.perStage || 2000, pOld = o.pOld == null ? 0.04 : o.pOld, pNew = o.pNew == null ? 0.04 : o.pNew, zCrit = o.zCrit || 2.33; const log = [];
    for (const f of stages) {
      const nN = Math.round(perStage * f), nO = perStage - nN; let eN = 0, eO = 0; for (let i = 0; i < nN; i++) if (r.next() < pNew) eN++; for (let i = 0; i < nO; i++) if (r.next() < pOld) eO++;
      const p1 = nN ? eN / nN : 0, p0 = nO ? eO / nO : pOld; let z = 0;
      if (nN && nO) { const pp = (eN + eO) / (nN + nO), se = Math.sqrt(pp * (1 - pp) * (1 / nN + 1 / nO)); z = se ? (p1 - p0) / se : 0; }
      const fail = nN && nO && z > zCrit; log.push({ f, nN, nO, eN, eO, p1, p0, z, fail });
      if (fail) return { log, outcome: 'rolled back', at: f };
    }
    return { log, outcome: 'promoted to 100%', at: 1 };
  }
  const STRATEGIES = [
    { name: 'Recreate', traffic: 'All at once after shutting the old version down', risk: 'Downtime; no comparison', rollback: 'Redeploy old' },
    { name: 'Blue–green', traffic: 'Two identical environments; switch the router', risk: 'Double infrastructure', rollback: 'Switch back instantly' },
    { name: 'Canary', traffic: 'Small share first (5% → 25% → 100%)', risk: 'Some users see errors', rollback: 'Route share to 0' },
    { name: 'Shadow', traffic: 'Mirror requests; responses discarded', risk: 'Extra compute; no user impact', rollback: 'Nothing to roll back' },
    { name: 'A/B test', traffic: 'Split users to compare a business metric', risk: 'Needs sample size', rollback: 'End the test' },
    { name: 'Rolling', traffic: 'Replace instances one by one', risk: 'Mixed versions for a while', rollback: 'Roll forward or back' },
    { name: 'Multi-armed bandit', traffic: 'Shift traffic toward the better model as evidence arrives', risk: 'Complex', rollback: 'Automatic' }
  ];

  const DATA = {
    fastmap: [[0, 1, 1, 100, 100], [1, 0, 1, 100, 100], [1, 1, 0, 100, 100], [100, 100, 100, 0, 1], [100, 100, 100, 1, 0]],
    cities: { names: ['Colombo', 'Kandy', 'Galle', 'Jaffna', 'Trincomalee', 'Anuradhapura'], D: [[0, 94, 116, 305, 233, 177], [94, 0, 210, 251, 160, 120], [116, 210, 0, 420, 340, 290], [305, 251, 420, 0, 170, 130], [233, 160, 340, 170, 0, 105], [177, 120, 290, 130, 105, 0]] },
    zsl: { attrs: ['furry', '4 legs', 'tail', 'stripes', 'mane', 'hooves'], classes: [{ name: 'cat', attr: [1, 1, 1, 0, 0, 0] }, { name: 'zebra', attr: [1, 1, 1, 1, 1, 1] }, { name: 'horse', attr: [1, 1, 1, 0, 1, 1] }, { name: 'tiger', attr: [1, 1, 1, 1, 0, 0] }, { name: 'chimp', attr: [1, 0, 0, 0, 0, 0] }], pred: [0.9, 0.8, 0.9, 0.85, 0.7, 0.8] },
    maml: { tasks: [[1, 4], [3, 1], [5, 0.5]], alpha: 0.2 },
    psi: { bins: ['< 20', '20–30', '30–40', '40–50', '50–60', '≥ 60'], expected: [0.10, 0.20, 0.25, 0.20, 0.15, 0.10], actual: [0.05, 0.15, 0.20, 0.25, 0.20, 0.15] },
    cusum: { xs: [10.1, 9.8, 10.3, 10.6, 11.2, 11.5, 11.9, 12.1], mu0: 10, k: 0.5, h: 4 },
    llm: { tokens: ['mat', 'rug', 'floor', 'sofa', 'moon', 'piano'], logits: [3.2, 2.5, 2.1, 1.4, -0.5, -1.2], prompt: 'The cat sat on the' },
    pe: { words: ['I', 'love', 'AI'], emb: [[0.1, 0.5, -0.3, 0.2], [0.7, -0.1, 0.4, 0.6], [0.9, 0.3, 0.8, -0.2]] }
  };

  VCS.aml = { GATES, DATA, STRATEGIES, trainNeuron, contrast, fastmap, mds, randomProjection, jlDim, highDim, mlpInit, mlpClone, mlpPred, mlpMSE, mlpTrain, transferExperiment, zeroShot, corrData, linearAE, ganValue, optimalD, gan1d, bilinearGame, histogram, mamlQuadratic, activeThreshold, selfTrain, errorStream, ddm, pageHinkley, cusum, adwin, psi, ks, posEnc, softmaxT, sampleDist, moeGate, lora, kvCache, tParams, canary };
})();

/* ============================================================
   Advanced operations research — VCS.aor
   Stage-wise dynamic programming (allocation, stage networks, production planning, probabilistic DP,
   reject allowance), Markov chains (n-step, steady state, absorbing chains, simulation), classical
   optimisation (Hessian test, Lagrange multipliers, KKT, economic dispatch), inventory models (EOQ,
   discounts, shortages, EBQ, safety stock, newsvendor), Monte Carlo simulation (random-number tables,
   single-server queue, ferry, (Q, R) inventory policy), replacement analysis (average annual cost,
   discounting, group replacement), sequencing (SPT / WSPT / EDD, Johnson's rule) and decision analysis
   (criteria under uncertainty, EMV / EOL / EVPI, Bayesian revision and EVSI).
   ============================================================ */
(function () {
  const VCS = window.VCS;
  const sum = a => a.reduce((s, x) => s + x, 0);
  const r2 = (v, d = 4) => +(+v).toFixed(d);

  /* ---------- dynamic programming ---------- */
  /** Resource allocation: ret[j][u] = return of giving u units to activity j; maximise the total with Σu ≤ B (backward recursion). */
  function allocDP(ret, B, minEach = 0) {
    const n = ret.length, f = Array.from({ length: n + 1 }, () => new Array(B + 1).fill(0)), dec = Array.from({ length: n }, () => new Array(B + 1).fill(0)), tables = [];
    for (let j = n - 1; j >= 0; j--) {
      const rows = [];
      for (let s = 0; s <= B; s++) {
        let best = -Infinity, arg = -1; const cand = [];
        for (let u = minEach; u <= s && u < ret[j].length; u++) { const v = ret[j][u] + f[j + 1][s - u]; if (!isFinite(v)) continue; cand.push([u, ret[j][u], f[j + 1][s - u], v]); if (v > best) { best = v; arg = u; } }
        f[j][s] = best; dec[j][s] = arg; rows.push({ s, cand, best, arg });
      }
      tables.unshift({ stage: j + 1, rows });
    }
    const plan = []; let s = B; for (let j = 0; j < n; j++) { const u = dec[j][s]; plan.push(u); s -= u; }
    return { best: f[0][B], plan, tables, f };
  }
  /** Stage-network shortest / longest path by backward recursion. stages: [[node…]…], arcs: {from: {to: w}}. */
  function stageNet(stages, arcs, mode = 'min') {
    const better = mode === 'min' ? (a, b) => a < b : (a, b) => a > b, f = {}, nx = {}, steps = [];
    stages[stages.length - 1].forEach(v => { f[v] = 0; });
    for (let k = stages.length - 2; k >= 0; k--) {
      const rows = [];
      stages[k].forEach(v => {
        let best = null, arg = null; const cand = [];
        Object.entries(arcs[v] || {}).forEach(([w, c]) => { if (f[w] == null) return; const val = c + f[w]; cand.push([w, c, f[w], val]); if (best == null || better(val, best)) { best = val; arg = w; } });
        f[v] = best; nx[v] = arg; rows.push({ v, cand, best, arg });
      });
      steps.unshift({ stage: k + 1, rows });
    }
    const path = [stages[0][0]]; while (nx[path[path.length - 1]]) path.push(nx[path[path.length - 1]]);
    const count = v => (stages[stages.length - 1].includes(v) ? 1 : sum(Object.keys(arcs[v] || {}).map(count))), paths = count(stages[0][0]);
    const adds = sum(steps.map(s => sum(s.rows.map(r => r.cand.length)))), comps = sum(steps.map(s => sum(s.rows.map(r => Math.max(0, r.cand.length - 1)))));
    return { best: f[stages[0][0]], path, f, steps, paths, adds, comps, enumAdds: paths * (stages.length - 2), enumComps: paths - 1 };
  }
  /** Deterministic production planning: DP over the inventory at the start of each period. */
  function productionDP({ demand, setup, unit, hold, cap, store, i0 = 0 }) {
    const T = demand.length, f = Array.from({ length: T + 1 }, () => ({})), dec = Array.from({ length: T }, () => ({})), tables = [];
    for (let i = 0; i <= store; i++) f[T][i] = i === 0 ? 0 : Infinity;
    for (let t = T - 1; t >= 0; t--) {
      const rows = [];
      for (let i = 0; i <= store; i++) {
        let best = Infinity, arg = null; const cand = [];
        for (let x = 0; x <= cap; x++) { const e = i + x - demand[t]; if (e < 0 || e > store || !isFinite(f[t + 1][e])) continue; const pc = x > 0 ? setup + unit * x : 0, c = pc + hold * e + f[t + 1][e]; cand.push([x, e, pc, hold * e, f[t + 1][e], c]); if (c < best - 1e-12) { best = c; arg = x; } }
        f[t][i] = best; dec[t][i] = arg; if (cand.length) rows.push({ i, cand, best, arg });
      }
      tables.unshift({ t: t + 1, rows });
    }
    const plan = []; let inv = i0; for (let t = 0; t < T; t++) { const x = dec[t][inv]; plan.push({ t: t + 1, start: inv, x, end: inv + x - demand[t] }); inv = inv + x - demand[t]; }
    return { best: f[0][i0], plan, tables };
  }
  /** Probabilistic inventory DP: demand ∈ dem with probabilities pr; production cost(x); holding per unit of end inventory; salvage per unit after the last period. */
  function stochInvDP({ periods, dem, pr, cost, hold, salvage, cap, store, i0 }) {
    const f = Array.from({ length: periods + 1 }, () => ({})), dec = Array.from({ length: periods }, () => ({})), tables = [];
    for (let i = 0; i <= store; i++) f[periods][i] = -salvage * i;
    const dmax = Math.max(...dem), dmin = Math.min(...dem);
    for (let t = periods - 1; t >= 0; t--) {
      const rows = [];
      for (let i = 0; i <= store; i++) {
        let best = Infinity, arg = null; const cand = [];
        for (let x = 0; x <= cap; x++) { if (i + x < dmax || i + x - dmin > store) continue; let eh = 0, ef = 0; dem.forEach((d, k) => { const e = i + x - d; eh += pr[k] * hold * e; ef += pr[k] * f[t + 1][e]; }); const c = cost(x) + eh + ef; cand.push([x, cost(x), r2(eh), r2(ef), r2(c)]); if (c < best - 1e-12) { best = c; arg = x; } }
        if (cand.length) { f[t][i] = best; dec[t][i] = arg; rows.push({ i, cand, best: r2(best), arg }); }
      }
      tables.unshift({ t: t + 1, rows });
    }
    return { best: r2(f[0][i0]), x1: dec[0][i0], f, dec, tables };
  }
  /** Reject allowance: each item is defective with probability q; lot size L costs K (setup, if L > 0) + cL; penalty if no good item after the last run. */
  function rejectAllowance({ q = 0.5, c = 100, K = 300, penalty = 1600, runs = 3, Lmax = 6 } = {}) {
    const Ks = Array.isArray(K) ? K : new Array(runs).fill(K); let next = penalty; const stages = [];
    for (let n = runs; n >= 1; n--) {
      const cand = []; let best = Infinity, arg = 0;
      for (let L = 0; L <= Lmax; L++) { const v = (L ? Ks[n - 1] + c * L : 0) + Math.pow(q, L) * next; cand.push([L, r2(v, 2)]); if (v < best - 1e-9) { best = v; arg = L; } }
      stages.unshift({ n, cand, best: r2(best, 2), arg, ties: cand.filter(cv => Math.abs(cv[1] - best) < 1e-6).map(cv => cv[0]) }); next = best;
    }
    return { best: stages[0].best, lots: stages.map(s => s.arg), stages };
  }

  /* ---------- Markov chains ---------- */
  const matMul = (A, B) => A.map(r => B[0].map((_, j) => sum(r.map((v, k) => v * B[k][j]))));
  const vecMat = (p, P) => P[0].map((_, j) => sum(p.map((v, i) => v * P[i][j])));
  function solve(A, b) { const n = A.length, M = A.map((r, i) => [...r, b[i]]); for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } } return M.map((r, i) => r[n] / r[i]); }
  function inverse(A) { const n = A.length, out = A.map(r => r.map(() => 0)); for (let j = 0; j < n; j++) solve(A, A.map((_, i) => (i === j ? 1 : 0))).forEach((v, i) => { out[i][j] = v; }); return out; }
  function mcPower(P, p0, n) { const hist = [p0.slice()]; let p = p0.slice(); for (let k = 0; k < n; k++) { p = vecMat(p, P); hist.push(p); } return hist; }
  function matPow(P, n) { let R = P.map((r, i) => r.map((_, j) => (i === j ? 1 : 0))); for (let k = 0; k < n; k++) R = matMul(R, P); return R; }
  /** Steady state: solve π(P − I) = 0 with Σπ = 1 replacing the last equation. */
  function steady(P) { const n = P.length, A = Array.from({ length: n }, (_, j) => P.map((r, i) => r[j] - (i === j ? 1 : 0))); A[n - 1] = new Array(n).fill(1); const b = new Array(n).fill(0); b[n - 1] = 1; return solve(A, b); }
  /** Absorbing chain: transient indices T, absorbing indices Ab → fundamental matrix N = (I − Q)⁻¹, expected steps t = N1, absorption probabilities B = NR. */
  function absorbing(P, T, Ab) { const Q = T.map(i => T.map(j => P[i][j])), R = T.map(i => Ab.map(j => P[i][j])), N = inverse(Q.map((r, i) => r.map((v, j) => (i === j ? 1 : 0) - v))); return { Q, R, N, t: N.map(r => sum(r)), B: matMul(N, R) }; }
  /** Mean first-passage times into state j (the recurrence time m_jj = 1/π_j). */
  function firstPassage(P, j) { const n = P.length, idx = [...Array(n).keys()].filter(i => i !== j), m = solve(idx.map(i => idx.map(k => (i === k ? 1 : 0) - P[i][k])), idx.map(() => 1)), out = new Array(n); idx.forEach((i, k) => { out[i] = m[k]; }); out[j] = 1 / steady(P)[j]; return out; }
  function mcSimulate(P, s0, n, seed = 3) { const r = VCS.rng(seed), path = [s0]; let s = s0; for (let k = 0; k < n; k++) { const u = r.next(); let c = 0, nx = P.length - 1; for (let j = 0; j < P.length; j++) { c += P[s][j]; if (u < c) { nx = j; break; } } s = nx; path.push(s); } return { path, freq: P.map((_, i) => path.filter(v => v === i).length / path.length) }; }

  /* ---------- classical optimisation ---------- */
  function hessClassify(H) { const [[a, b], [, d]] = H, D = a * d - b * b; return { D, type: D > 0 ? (a > 0 ? 'minimum' : 'maximum') : D < 0 ? 'saddle point' : 'inconclusive' }; }
  /** f(x, y) = x³ + y³ − 3xy: critical points (0, 0) and (1, 1). */
  function cubicCrit() { const f = (x, y) => x ** 3 + y ** 3 - 3 * x * y, H = (x, y) => [[6 * x, -3], [-3, 6 * y]]; return [[0, 0], [1, 1]].map(([x, y]) => ({ x, y, f: f(x, y), H: H(x, y), ...hessClassify(H(x, y)) })); }
  /** Minimise ½xᵀQx + cᵀx subject to Ax = b by solving the Lagrange (KKT) linear system; ∇f = λ∇g convention. */
  function eqQP(Q, c, A, b) { const n = Q.length, m = A.length, K = [], rhs = []; for (let i = 0; i < n; i++) { K.push([...Q[i], ...A.map(r => r[i])]); rhs.push(-c[i]); } for (let i = 0; i < m; i++) { K.push([...A[i], ...new Array(m).fill(0)]); rhs.push(b[i]); } const z = solve(K, rhs); return { x: z.slice(0, n), lambda: z.slice(n).map(v => -v) }; }
  /** Economic dispatch: C_i = a + bP + cP², ΣP = load → all generators run at the same incremental cost λ. */
  function dispatch(gens, load) { const lam = (load + sum(gens.map(g => g.b / (2 * g.c)))) / sum(gens.map(g => 1 / (2 * g.c))), P = gens.map(g => (lam - g.b) / (2 * g.c)); return { lam, P, cost: sum(gens.map((g, i) => g.a + g.b * P[i] + g.c * P[i] ** 2)) }; }
  /** KKT for max Σ(−q_i x_i² + l_i x_i) subject to Σ a_i x_i ≤ b. */
  function kktOne({ q = [1, 1], l = [8, 10], a = [3, 2], b = 6 } = {}) {
    const uncon = l.map((v, i) => v / (2 * q[i])), val = x => sum(x.map((xi, i) => -q[i] * xi * xi + l[i] * xi)), lhs = sum(a.map((v, i) => v * uncon[i]));
    if (lhs <= b) return { x: uncon, lambda: 0, active: false, uncon, lhs, f: val(uncon) };
    const lam = (lhs - b) / sum(a.map((v, i) => v * v / (2 * q[i]))), x = l.map((v, i) => (v - lam * a[i]) / (2 * q[i]));
    return { x, lambda: lam, active: true, uncon, lhs, f: val(x) };
  }

  /* ---------- inventory ---------- */
  const eoq = (D, S, H) => Math.sqrt(2 * D * S / H);
  const invCost = (D, S, H, Q, price = 0) => ({ order: D / Q * S, hold: Q / 2 * H, purchase: D * price, total: D / Q * S + Q / 2 * H + D * price });
  /** Quantity discounts: breaks [{min, price}], holding cost = i × price. */
  function discounts(D, S, i, breaks) {
    const rows = breaks.map((br, k) => { const H = i * br.price, q0 = eoq(D, S, H), max = k + 1 < breaks.length ? breaks[k + 1].min : Infinity, Q = q0 < br.min ? br.min : q0 >= max ? null : q0; return { ...br, H, eoq: q0, feasible: q0 >= br.min && q0 < max, Q, total: Q == null ? null : invCost(D, S, H, Q, br.price).total }; });
    return { rows, best: rows.filter(r => r.total != null).reduce((a, b) => (b.total < a.total ? b : a)) };
  }
  /** EOQ with planned shortages (backorders); B = shortage cost per unit per year. */
  function eoqShort(D, S, H, B) { const Q = Math.sqrt(2 * D * S / H * (H + B) / B), Imax = Q * B / (H + B), Smax = Q - Imax; return { Q, Imax, Smax, T: Q / D, t1: Imax / D, t2: Smax / D, cost: Math.sqrt(2 * D * S * H * B / (H + B)) }; }
  /** Economic batch quantity: production rate P > demand rate D. */
  function ebq(D, S, H, P) { const Q = Math.sqrt(2 * D * S / (H * (1 - D / P))); return { Q, cycle: Q / D, run: Q / P, Imax: Q * (1 - D / P) }; }
  /** Inverse standard normal CDF (Acklam's rational approximation, |error| < 1.2e-9). */
  function normInv(p) {
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], pl = 0.02425;
    const tail = q => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    if (p < pl) return tail(Math.sqrt(-2 * Math.log(p)));
    if (p > 1 - pl) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
    const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  const safety = (sigma, service) => { const z = normInv(service); return { z, ss: z * sigma }; };
  /** Newsvendor: critical ratio cu / (cu + co); discrete (vals, probs) or normal (mu, sd) demand. */
  function newsvendor({ price, cost, salvage, vals, probs, mu, sd }) {
    const cu = price - cost, co = cost - salvage, cr = cu / (cu + co);
    if (vals) { let c = 0; const cum = vals.map((_, k) => r2(c += probs[k])), Q = vals[cum.findIndex(v => v >= cr - 1e-12)], exp = Qx => sum(vals.map((dd, j) => probs[j] * (price * Math.min(dd, Qx) + salvage * Math.max(0, Qx - dd) - cost * Qx))); return { cu, co, cr, cum, Q, profit: vals.map(v => [v, exp(v)]) }; }
    const z = normInv(cr); return { cu, co, cr, z, Q: mu + z * sd };
  }

  /* ---------- Monte Carlo ---------- */
  /** Random-number intervals 00–99 from frequencies. */
  function rnTable(vals, freq) { const tot = sum(freq); let c = 0; return vals.map((v, k) => { const lo = c; c += freq[k]; return { v, p: freq[k] / tot, cum: c / tot, lo: Math.round(lo / tot * 100), hi: Math.round(c / tot * 100) - 1 }; }); }
  const draw = (tab, u) => { const n = Math.floor(u * 100); return tab.find(t => n >= t.lo && n <= t.hi).v; };
  /** Single-server queue simulated by hand: inter-arrival and service times drawn from tables. */
  function queueSim({ arr, svc, n = 10, seed = 11 }) {
    const r = VCS.rng(seed), A = rnTable(arr.vals, arr.freq), S = rnTable(svc.vals, svc.freq); let clock = 0, free = 0; const rows = [];
    for (let k = 0; k < n; k++) { const ua = r.next(), us = r.next(), ia = draw(A, ua), st = draw(S, us); clock += ia; const start = Math.max(clock, free), end = start + st; rows.push({ k: k + 1, ra: Math.floor(ua * 100), ia, arrive: clock, rs: Math.floor(us * 100), st, start, end, wait: start - clock, idle: Math.max(0, clock - free) }); free = end; }
    const span = rows[rows.length - 1].end;
    return { A, S, rows, avgWait: sum(rows.map(x => x.wait)) / n, idlePct: sum(rows.map(x => x.idle)) / span * 100, waitPct: rows.filter(x => x.wait > 0).length / n * 100, span };
  }
  /** Ferry: daily production X against capacity cap; cars left waiting max(0, X − cap), empty spaces max(0, cap − X). */
  function ferry({ vals, probs, cap, days, seed = 5 }) {
    const tab = rnTable(vals, probs.map(p => Math.round(p * 100))), r = VCS.rng(seed), rows = [], run = []; let sw = 0, se = 0;
    for (let d = 1; d <= days; d++) { const u = r.next(), x = draw(tab, u), w = Math.max(0, x - cap), e = Math.max(0, cap - x); sw += w; se += e; rows.push({ d, rn: Math.floor(u * 100), x, w, e }); run.push([d, sw / d, se / d]); }
    return { tab, rows, run, avgW: sw / days, avgE: se / days, ew: sum(vals.map((v, k) => probs[k] * Math.max(0, v - cap))), ee: sum(vals.map((v, k) => probs[k] * Math.max(0, cap - v))) };
  }
  /** (Q, R) reorder-point policy with random lead time and lost sales; average cost over replications. */
  function qrSim({ Q, R, days = 25, reps = 200, seed = 7, demand = { vals: [0, 1, 2, 3, 4, 5], freq: [15, 30, 60, 120, 45, 30] }, lead = [1, 3], K = 20, h = 0.02, p = 8, I0 = 7 }) {
    const tab = rnTable(demand.vals, demand.freq); let tot = 0, tr = null;
    for (let rep = 0; rep < reps; rep++) {
      const r = VCS.rng(seed + rep * 7919); let I = I0, due = -1, cost = 0, orders = 0, lost = 0; const log = [];
      for (let d = 1; d <= days; d++) {
        let arrived = false; if (due === d) { I += Q; due = -1; arrived = true; }
        const dem = draw(tab, r.next()), sold = Math.min(I, dem), short = dem - sold; I -= sold; lost += short; cost += short * p + I * h;
        let ord = 0; if (I <= R && due < 0) { ord = lead[0] + Math.floor(r.next() * (lead[1] - lead[0] + 1)); due = d + ord + 1; cost += K; orders++; }
        if (rep === 0) log.push({ d, dem, I, short, ord, arrived });
      }
      tot += cost; if (rep === 0) tr = { log, orders, lost, cost };
    }
    return { avg: tot / reps, trace: tr };
  }
  function qrGrid(Qs, Rs, opt = {}) { const grid = Qs.map(Q => Rs.map(R => qrSim({ ...opt, Q, R }).avg)); let best = { cost: Infinity }; Qs.forEach((Q, i) => Rs.forEach((R, j) => { if (grid[i][j] < best.cost) best = { Q, R, cost: grid[i][j] }; })); return { Qs, Rs, grid, best }; }

  /* ---------- replacement ---------- */
  /** Average annual cost of keeping a machine n years: (C − S(n) + Σ maintenance) / n. */
  function replaceAvg(C, maint, resale) { const rows = []; let cum = 0; maint.forEach((m, k) => { cum += m; const n = k + 1, S = typeof resale === 'function' ? resale(n) : resale[k], tc = C - S + cum; rows.push({ n, m, cum, S, tc, avg: tc / n }); }); return { rows, best: rows.reduce((a, b) => (b.avg < a.avg ? b : a)) }; }
  /** With money worth r: weighted average annual cost W(n) = (C + Σ R_i v^(i−1)) / Σ v^(i−1), no salvage. */
  function replaceDisc(C, run, r) { const v = 1 / (1 + r), rows = []; let num = C, den = 0; run.forEach((R, k) => { const d = Math.pow(v, k); num += R * d; den += d; rows.push({ n: k + 1, R, d, num, den, W: num / den }); }); return { rows, best: rows.reduce((a, b) => (b.W < a.W ? b : a)), v }; }
  /** Group replacement: N0 items, p[k] = P(fail in period k+1); individual cost ci, group cost cg per item. */
  function groupReplace(N0, p, ci, cg) {
    const Nk = [N0]; for (let k = 1; k <= p.length + 3; k++) { let s = 0; for (let j = 1; j <= Math.min(k, p.length); j++) s += p[j - 1] * Nk[k - j]; Nk.push(s); }
    const life = sum(p.map((q, k) => q * (k + 1))), rows = []; let cum = 0;
    for (let t = 1; t <= p.length + 2; t++) { cum += Nk[t]; rows.push({ t, Nt: Nk[t], cum, cost: N0 * cg + ci * cum, avg: (N0 * cg + ci * cum) / t }); }
    return { Nk, life, indiv: N0 / life * ci, rows, best: rows.reduce((a, b) => (b.avg < a.avg ? b : a)) };
  }

  /* ---------- sequencing ---------- */
  function singleMachine(jobs, rule) {
    const key = { FCFS: j => j.i, SPT: j => j.p, WSPT: j => j.p / (j.w || 1), EDD: j => j.due, LPT: j => -j.p }[rule];
    const seq = jobs.slice().sort((a, b) => key(a) - key(b) || a.i - b.i); let t = 0; const rows = seq.map(j => { t += j.p; return { ...j, C: t, L: t - j.due, T: Math.max(0, t - j.due) }; });
    return { rule, seq: rows.map(r => r.name), rows, meanFlow: sum(rows.map(r => r.C)) / rows.length, weightedFlow: sum(rows.map(r => (r.w || 1) * r.C)), totalTard: sum(rows.map(r => r.T)), maxLate: Math.max(...rows.map(r => r.L)), tardy: rows.filter(r => r.T > 0).length, wip: sum(rows.map(r => r.C)) / t };
  }
  /** Johnson's rule for two machines (ties: prefer machine 1, then the lower job index). */
  function johnson(a, b) {
    const n = a.length, left = [], right = [], used = new Set(), log = [];
    while (used.size < n) {
      let best = null;
      for (let i = 0; i < n; i++) if (!used.has(i)) { if (!best || a[i] < best.v) best = { i, v: a[i], m: 1 }; if (b[i] < best.v) best = { i, v: b[i], m: 2 }; }
      used.add(best.i); if (best.m === 1) left.push(best.i); else right.unshift(best.i); log.push({ job: best.i, m: best.m, v: best.v, left: left.slice(), right: right.slice() });
    }
    const seq = [...left, ...right]; return { seq, log, ...flowShop(seq, [a, b]) };
  }
  /** Flow-shop schedule for a sequence: machines M[k][job]. */
  function flowShop(seq, M) { const m = M.length, end = M.map(() => 0), sched = M.map(() => []), idle = M.map(() => 0); seq.forEach(j => { for (let k = 0; k < m; k++) { const st = Math.max(end[k], k ? end[k - 1] : 0); idle[k] += st - end[k]; end[k] = st + M[k][j]; sched[k].push({ j, s: st, e: end[k] }); } }); return { makespan: end[m - 1], sched, idle: idle.map((v, k) => v + end[m - 1] - end[k]) }; }
  function permutations(a) { if (a.length <= 1) return [a]; const out = []; a.forEach((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).forEach(p => out.push([x, ...p]))); return out; }
  function bruteFlow(M) { let best = Infinity, cnt = 0, worst = 0; permutations([...Array(M[0].length).keys()]).forEach(p => { cnt++; const v = flowShop(p, M).makespan; best = Math.min(best, v); worst = Math.max(worst, v); }); return { best, worst, cnt }; }
  /** Three machines reduced to two fictitious machines G = A + B, H = B + C (valid if min A ≥ max B or min C ≥ max B). */
  function johnson3(A, B, Cc) { const valid = Math.min(...A) >= Math.max(...B) || Math.min(...Cc) >= Math.max(...B), G = A.map((v, i) => v + B[i]), H = B.map((v, i) => v + Cc[i]), j = johnson(G, H), fs = flowShop(j.seq, [A, B, Cc]); return { valid, G, H, seq: j.seq, makespan: fs.makespan, sched: fs.sched, idle: fs.idle }; }

  /* ---------- decision analysis ---------- */
  function criteria(pay, alpha = 0.5) {
    const m = pay[0].length, colMax = [...Array(m).keys()].map(j => Math.max(...pay.map(r => r[j]))), regret = pay.map(r => r.map((v, j) => colMax[j] - v));
    const rows = pay.map((r, i) => ({ i, max: Math.max(...r), min: Math.min(...r), avg: sum(r) / m, hur: alpha * Math.max(...r) + (1 - alpha) * Math.min(...r), maxReg: Math.max(...regret[i]), sumReg: sum(regret[i]) }));
    const argBy = (k, dir = 1) => rows.reduce((a, b) => (dir * b[k] > dir * a[k] + 1e-12 ? b : a)).i;
    return { rows, regret, colMax, pick: { maximax: argBy('max'), maximin: argBy('min'), laplace: argBy('avg'), hurwicz: argBy('hur'), minimaxRegret: argBy('maxReg', -1), minSumRegret: argBy('sumReg', -1) } };
  }
  function emv(pay, pr) { const c = criteria(pay), e = pay.map(r => sum(r.map((v, j) => v * pr[j]))), eol = c.regret.map(r => sum(r.map((v, j) => v * pr[j]))), best = e.indexOf(Math.max(...e)), evwpi = sum(c.colMax.map((v, j) => v * pr[j])); return { emv: e, eol, best, evwpi, evpi: evwpi - e[best] }; }
  /** Bayesian revision with an imperfect report: like[s][k] = P(report k | state s). */
  function evsi(pay, prior, like) {
    const base = emv(pay, prior), reps = like[0].map((_, k) => { const joint = prior.map((p, s) => p * like[s][k]), pk = sum(joint), post = joint.map(v => v / pk), e = pay.map(r => sum(r.map((v, j) => v * post[j]))), best = e.indexOf(Math.max(...e)); return { k, pk, joint, post, emv: e, best, value: e[best] }; });
    const evwsi = sum(reps.map(r => r.pk * r.value)), v = evwsi - base.emv[base.best];
    return { base, reps, evwsi, evsi: v, efficiency: v / base.evpi };
  }

  const DATA = {
    alloc: { names: ['Ad campaign', 'New branch', 'Staff training'], ret: [[0, 3, 5, 6, 7], [0, 1, 4, 6, 7], [0, 3, 4, 5, 8]], B: 4 },
    net: { stages: [['A'], ['B', 'C', 'D'], ['E', 'F', 'G'], ['H', 'I'], ['J']], arcs: { A: { B: 2, C: 4, D: 3 }, B: { E: 7, F: 4, G: 6 }, C: { E: 3, F: 2, G: 4 }, D: { E: 4, F: 1, G: 5 }, E: { H: 1, I: 4 }, F: { H: 6, I: 3 }, G: { H: 3, I: 3 }, H: { J: 3 }, I: { J: 4 } } },
    prod: { demand: [1, 3, 2, 4], setup: 3, unit: 1, hold: 0.5, cap: 5, store: 4, i0: 0 },
    stoch: { periods: 3, dem: [1, 2], pr: [0.5, 0.5], cost: x => (x > 0 ? 3 + 2 * x : 0), hold: 1, salvage: 2, cap: 4, store: 3, i0: 1 },
    brand: { names: ['A', 'B', 'C'], P: [[0.8, 0.1, 0.1], [0.2, 0.7, 0.1], [0.1, 0.3, 0.6]], p0: [0.3, 0.4, 0.3] },
    weather: { names: ['Sunny', 'Rainy'], P: [[0.7, 0.3], [0.4, 0.6]] },
    student: { names: ['Year 1', 'Year 2', 'Graduated', 'Dropped out'], P: [[0.15, 0.75, 0, 0.1], [0, 0.1, 0.8, 0.1], [0, 0, 1, 0], [0, 0, 0, 1]], T: [0, 1], Ab: [2, 3] },
    dispatch: { gens: [{ a: 500, b: 5.3, c: 0.004 }, { a: 400, b: 5.5, c: 0.006 }, { a: 200, b: 5.8, c: 0.009 }], load: 800 },
    eoq: { D: 5400, S: 250, H: 30 },
    disc: { D: 6000, S: 600, i: 0.18, breaks: [{ min: 0, price: 20 }, { min: 2000, price: 15 }, { min: 4000, price: 9 }] },
    short: { D: 7200, S: 1500, H: 500, B: 2000 },
    ebq: { D: 14000, S: 500, H: 1.5, P: 35000 },
    bread: { price: 11, cost: 8, salvage: 4, vals: [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35], probs: [0.2, 0.11, 0.1, 0.09, 0.08, 0.12, 0.14, 0.05, 0.04, 0.04, 0.03] },
    fish: { price: 180, cost: 120, salvage: 100, mu: 500, sd: 50 },
    queue: { arr: { vals: [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5], freq: [2, 6, 10, 25, 20, 14, 10, 7, 4, 2] }, svc: { vals: [0.5, 1, 1.5, 2, 2.5, 3], freq: [12, 21, 36, 19, 7, 5] } },
    ferry: { vals: [95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105], probs: [0.03, 0.05, 0.07, 0.1, 0.15, 0.2, 0.15, 0.1, 0.07, 0.05, 0.03], cap: 101 },
    machine: { C: 10000, maint: [1000, 1200, 1400, 1700, 2000, 2500, 3000, 3500], resale: [6000, 4000, 3200, 2600, 2500, 2400, 2000, 1600] },
    disc10: { C: 15000, run: [2500, 3000, 4000, 5000, 6500, 8000, 10000], r: 0.1 },
    qr: { days: 100, reps: 100, Qs: [10, 20, 30, 40, 50, 60, 70, 80], Rs: [4, 6, 8, 10, 12, 14] },
    bulbs: { N: 1000, cumFail: [0.1, 0.25, 0.5, 0.8, 1], ci: 2, cg: 0.5 },
    johnson: { names: ['J1', 'J2', 'J3', 'J4', 'J5'], a: [5, 1, 9, 3, 10], b: [2, 6, 7, 8, 4] },
    johnson3: { names: ['P1', 'P2', 'P3', 'P4', 'P5'], A: [8, 10, 6, 7, 11], B: [5, 6, 2, 3, 4], C: [4, 9, 8, 6, 5] },
    single: [{ i: 0, name: 'A', p: 6, due: 8, w: 1 }, { i: 1, name: 'B', p: 2, due: 6, w: 2 }, { i: 2, name: 'C', p: 8, due: 18, w: 1 }, { i: 3, name: 'D', p: 3, due: 15, w: 3 }, { i: 4, name: 'E', p: 9, due: 23, w: 2 }],
    projects: { names: ['Large plant', 'Medium plant', 'Small plant', 'Government bonds'], states: ['High demand', 'Moderate', 'Low demand'], pay: [[180, 40, -120], [110, 60, -30], [60, 45, 10], [30, 30, 30]], pr: [0.3, 0.5, 0.2], alpha: 0.6 },
    invest: { names: ['Stocks', 'Mutual funds', 'Bonds'], states: ['Growing', 'Declining'], pay: [[80, -20], [50, -5], [18, 18]], prior: [0.4, 0.6], like: [[0.8, 0.2], [0.3, 0.7]], reports: ['Favourable', 'Unfavourable'] }
  };
  DATA.bulbs.p = DATA.bulbs.cumFail.map((c, k) => r2(c - (k ? DATA.bulbs.cumFail[k - 1] : 0), 6));

  VCS.aor = { DATA, allocDP, stageNet, productionDP, stochInvDP, rejectAllowance, matMul, vecMat, solve, inverse, mcPower, matPow, steady, absorbing, firstPassage, mcSimulate, hessClassify, cubicCrit, eqQP, dispatch, kktOne, eoq, invCost, discounts, eoqShort, ebq, normInv, safety, newsvendor, rnTable, draw, queueSim, ferry, qrSim, qrGrid, replaceAvg, replaceDisc, groupReplace, singleMachine, johnson, flowShop, bruteFlow, johnson3, criteria, emv, evsi };
})();

/* ---------- Organisational behaviour: workforce metrics, job-attitude surveys, person–job fit, affect, attribution, biases, groups and teams (VCS.ob) ---------- */
(function () {
  const VCS = window.VCS;
  const r2 = (v, d = 2) => { const p = Math.pow(10, d); return Math.round(v * p) / p; };
  const sum = a => a.reduce((s, v) => s + v, 0);
  const mean = a => sum(a) / a.length;
  const varS = a => { const m = mean(a); return sum(a.map(v => (v - m) * (v - m))) / (a.length - 1); };

  /* --- Foundations: workforce metrics --- */
  /** Absenteeism rate (%) = person-days lost / (employees × scheduled days) × 100. */
  const absenteeism = (daysLost, employees, workdays) => r2(daysLost / (employees * workdays) * 100, 2);
  /** Turnover rate (%) = leavers / average headcount × 100. */
  const turnover = (leavers, start, end) => r2(leavers / ((start + end) / 2) * 100, 2);
  /** Contingency: x → y only under condition z. Effect of a team bonus on output by task interdependence. */
  const contingency = (bonus, interdependent) => (bonus ? (interdependent ? 12 : 2) : 0);

  /* --- Job attitudes: a five-facet survey (3 items each, 1–5 Likert, R = reverse-keyed) --- */
  const FACETS = ['Work itself', 'Pay', 'Promotion', 'Supervision', 'Co-workers'];
  const ITEMS = [
    ['My work is interesting', 'My tasks let me learn new things', 'My job is boring (R)'],
    ['I am paid fairly for what I do', 'My pay compares well with similar jobs', 'My pay is too low for my effort (R)'],
    ['There is a real chance of promotion', 'Good work leads to advancement', 'Promotions here go to favourites (R)'],
    ['My supervisor knows the job well', 'My supervisor shows interest in me', 'My supervisor is hard to approach (R)'],
    ['My co-workers are helpful', 'I enjoy working with my colleagues', 'My co-workers are unreliable (R)']
  ];
  const REV = [2]; // third item of each facet is reverse-keyed
  const reverse = (x, max = 5) => max + 1 - x;
  /** One respondent's raw answers (5 facets × 3 items). */
  const ANSWERS = [[4, 5, 2], [2, 3, 4], [2, 2, 4], [4, 4, 2], [5, 4, 1]];
  function facetScores(ans = ANSWERS) { return ans.map(f => r2(mean(f.map((x, k) => (REV.includes(k) ? reverse(x) : x))), 3)); }
  function summation(ans = ANSWERS) { const f = facetScores(ans); return { facets: f, total: r2(sum(f), 3), mean: r2(mean(f), 3) }; }
  /** Locke's range of affect: facet satisfaction = importance-weighted gap between what is received and what is wanted. */
  const WANT = [4, 4, 3, 4, 4], GET = [4.33, 2.33, 2.0, 4.0, 4.67], IMPORTANCE = [0.3, 0.25, 0.15, 0.15, 0.15];
  function discrepancy(get = GET, want = WANT, w = IMPORTANCE) { const gaps = get.map((g, k) => r2(g - want[k], 2)); return { gaps, weighted: r2(sum(gaps.map((g, k) => g * w[k])), 4) }; }
  /** Cronbach's alpha for one facet across respondents (rows = respondents, columns = items, already reverse-scored). */
  const ALPHA_DATA = [[4, 5, 4], [2, 2, 3], [3, 4, 3], [5, 5, 4], [3, 3, 2], [4, 3, 4]];
  function cronbach(X = ALPHA_DATA) {
    const k = X[0].length, itemVar = Array.from({ length: k }, (_, j) => varS(X.map(r => r[j]))), totVar = varS(X.map(r => sum(r)));
    return { k, itemVar: itemVar.map(v => r2(v, 4)), totVar: r2(totVar, 4), alpha: r2(k / (k - 1) * (1 - sum(itemVar) / totVar), 4) };
  }
  /** Exit–voice–loyalty–neglect: constructive/destructive × active/passive. */
  function evln(active, constructive) { return active ? (constructive ? 'Voice' : 'Exit') : (constructive ? 'Loyalty' : 'Neglect'); }
  const EVLN_EX = [['Suggests a better shift rota to the manager', true, true], ['Starts applying to other firms', true, false], ['Waits, trusting management to fix it', false, true], ['Arrives late and lets errors slide', false, false]];

  /* --- Personality and values at work --- */
  /** MBTI letter from a −10…+10 preference score per dichotomy (positive → first letter). */
  const MBTI_PAIRS = [['E', 'I'], ['S', 'N'], ['T', 'F'], ['J', 'P']];
  const mbti = scores => scores.map((s, k) => (s >= 0 ? MBTI_PAIRS[k][0] : MBTI_PAIRS[k][1])).join('');
  /** Holland's RIASEC hexagon: distance 0 same, 1 adjacent, 2 alternate, 3 opposite. */
  const RIASEC = ['R', 'I', 'A', 'S', 'E', 'C'];
  const RIASEC_NAME = { R: 'Realistic', I: 'Investigative', A: 'Artistic', S: 'Social', E: 'Enterprising', C: 'Conventional' };
  const hexDist = (a, b) => { const d = Math.abs(RIASEC.indexOf(a) - RIASEC.indexOf(b)); return Math.min(d, 6 - d); };
  /** Brown–Gore C index for three-letter codes: Σ (3, 2, 1) × (3 − distance); 18 = perfect fit, 0 = worst. */
  function congruence(person, job) { const w = [3, 2, 1]; const parts = [0, 1, 2].map(k => 3 - hexDist(person[k], job[k])); return { parts, C: sum(parts.map((p, k) => p * w[k])) }; }
  const PERSON = 'IRC', JOBS = [['Software tester', 'ICR'], ['Lab scientist', 'IAR'], ['Sales manager', 'ESC'], ['Primary teacher', 'SAE'], ['Electrician', 'RCI']];
  /** Situation strength s ∈ [0, 1]: behaviour = s × norm + (1 − s) × trait. The trait's influence shrinks as s rises. */
  const behaviour = (trait, norm, s) => r2(s * norm + (1 - s) * trait, 3);
  /** Hofstede's classic four dimensions (power distance, individualism, masculinity, uncertainty avoidance). */
  const HOFSTEDE_DIMS = ['Power distance', 'Individualism', 'Masculinity', 'Uncertainty avoidance'];
  const HOFSTEDE = [['USA', [40, 91, 62, 46]], ['Japan', [54, 46, 95, 92]], ['China', [80, 20, 66, 30]], ['Sweden', [31, 71, 5, 29]], ['India', [77, 48, 56, 40]]];
  const cultureDist = (a, b) => r2(Math.sqrt(sum(a.map((v, k) => (v - b[k]) ** 2))), 2);
  const TERMINAL = ['A comfortable life', 'Family security', 'Freedom', 'Self-respect', 'Wisdom', 'A sense of accomplishment'];
  const INSTRUMENTAL = ['Ambitious', 'Honest', 'Responsible', 'Capable', 'Self-controlled', 'Logical'];

  /* --- Emotions and moods --- */
  /** Short PANAS: five positive and five negative adjectives rated 1–5 (5–25 each). */
  const PA_ITEMS = ['enthusiastic', 'alert', 'inspired', 'determined', 'active'], NA_ITEMS = ['nervous', 'irritable', 'upset', 'afraid', 'hostile'];
  const PANAS = { pa: [4, 3, 4, 5, 3], na: [2, 3, 1, 1, 2] };
  function panas(p = PANAS) { const pa = sum(p.pa), na = sum(p.na); return { pa, na, balance: pa - na }; }
  /** Affective events over a working day: emotion e_t (−1…+1) from each event; mood follows slowly, m_t = λ m_{t−1} + (1 − λ) e_t. */
  const EVENTS = [['09:00', 'Smooth commute', 0.2], ['10:00', 'Praise from the client', 0.8], ['11:00', 'Build fails before a demo', -0.7], ['12:00', 'Lunch with colleagues', 0.4], ['13:00', 'Demo goes well', 0.9], ['14:00', 'Rude email', -0.6], ['15:00', 'Meeting overruns', -0.3], ['16:00', 'Bug fixed', 0.5], ['17:00', 'Thanked by the lead', 0.6]];
  function moodTrace(lambda = 0.7, m0 = 0, ev = EVENTS) { let m = m0; return ev.map(([t, n, e]) => { m = lambda * m + (1 - lambda) * e; return r2(m, 4); }); }
  /** Emotional labour over a shift. Surface acting leaves felt emotion unchanged; deep acting moves felt emotion a share k towards the display rule. Dissonance = |display − felt|. */
  const FELT = [-0.2, -0.6, 0.1, -0.8, -0.4, 0.3, -0.7, -0.5], DISPLAY = 0.6;
  function labour(mode = 'surface', k = 0.6, felt = FELT, display = DISPLAY) {
    const f2 = felt.map(f => (mode === 'deep' ? f + k * (display - f) : f));
    const d = f2.map(f => r2(Math.abs(display - f), 4));
    return { felt: f2.map(v => r2(v, 4)), d, total: r2(sum(d), 4) };
  }

  /* --- Perception, attribution and decision biases --- */
  /** Kelley's covariation cues: high distinctiveness and high consensus point outside the person; high consistency points to the person. */
  function attribute(distinct, consensus, consistent) {
    const internal = (distinct ? 0 : 1) + (consensus ? 0 : 1) + (consistent ? 1 : 0);
    return { internal, verdict: internal >= 2 ? 'Internal' : 'External' };
  }
  const ATTR_CASES = [['Late every Monday; nobody else is late; also late for other meetings', false, false, true], ['Late once in a year; the whole team was late; punctual elsewhere', true, true, false], ['Late often; whole team late too (road works); punctual elsewhere', true, true, true], ['Late today, rarely before; nobody else late; often late for other commitments', false, false, false]];
  /** Anchoring and insufficient adjustment: estimate = anchor + k (own view − anchor), 0 < k < 1. */
  const anchored = (anchor, own, k = 0.6) => r2(anchor + k * (own - anchor), 2);
  /** Prospect theory value (Tversky & Kahneman 1992): x^0.88 for gains, −2.25 (−x)^0.88 for losses. */
  const pv = x => (x >= 0 ? Math.pow(x, 0.88) : -2.25 * Math.pow(-x, 0.88));
  function gamble(win, lose, p = 0.5) { const ev = p * win - (1 - p) * lose, v = p * pv(win) + (1 - p) * pv(-lose); return { ev: r2(ev, 2), v: r2(v, 3), accept: v > 0 }; }
  /** Smallest win (whole units) that makes a 50/50 bet against losing `lose` attractive under prospect theory. */
  function breakEvenWin(lose) { let w = lose; while (0.5 * pv(w) + 0.5 * pv(-lose) <= 0) w++; return w; }
  /** Belief updating in log-odds: each piece of evidence multiplies the odds by LR or 1/LR; a confirmation-biased reader discounts contrary evidence by weight w. */
  const EVIDENCE = [1, -1, 1, -1, -1, 1, -1, -1];
  function beliefs(prior = 0.6, lr = 2, w = 1, ev = EVIDENCE, favour = 1) {
    let lo = Math.log(prior / (1 - prior)); const out = [r2(prior, 4)];
    ev.forEach(e => { const weight = e === favour ? 1 : w; lo += e * weight * Math.log(lr); out.push(r2(1 / (1 + Math.exp(-lo)), 4)); });
    return out;
  }
  /** Escalation: total spend if the project is continued vs abandoned; sunk cost is irrelevant to the forward-looking choice. */
  function escalation(sunk, toFinish, payoff) { const cont = payoff - toFinish, stop = 0; return { cont, stop, rational: cont > stop ? 'Continue' : 'Stop', sunkTrap: cont <= stop && sunk > 0 }; }

  /* --- Group behaviour --- */
  /** Ringelmann's rope-pulling data (Kravitz & Martin 1986 reading): mean effort per person as a share of solo effort. */
  const RINGELMANN = [1, 0.93, 0.85, 0.77, 0.70, 0.63, 0.56, 0.49];
  function loafing(n) { const e = RINGELMANN[n - 1]; return { e, output: r2(n * e, 2), loss: r2(n - n * e, 2) }; }
  const links = n => n * (n - 1) / 2;
  /** Asch (1955): conformity on critical trials by number of unanimous confederates. */
  const ASCH = [[1, 3.6], [2, 13.6], [3, 31.8], [4, 35.1], [8, 32.0], [16, 31.2]];
  /** Cohesiveness × performance norms → expected productivity. */
  function cohesionNorms(cohesive, highNorms) { return cohesive ? (highNorms ? 'High productivity' : 'Low productivity') : (highNorms ? 'Moderate productivity' : 'Low-to-moderate productivity'); }
  /** Condorcet jury theorem: probability a simple majority of n independent members (each right with p) is right. */
  function choose(n, k) { let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; return c; }
  function majority(n, p) { let s = 0; for (let k = Math.floor(n / 2) + 1; k <= n; k++) s += choose(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k); return r2(s, 4); }
  /** Punctuated equilibrium: progress over a project with a burst at the midpoint and a final rush (illustrative). */
  const PUNCTUATED = [0, 0.04, 0.08, 0.11, 0.15, 0.19, 0.22, 0.42, 0.5, 0.57, 0.63, 0.7, 1]; // share of the work done at each of 12 weekly meetings: inertia, a midpoint transition, a second phase and a last-minute burst
  /** Nominal group technique: members rank ideas (1 = best); lowest rank-sum wins. */
  const NGT_IDEAS = ['Flexible hours', 'New canteen', 'Mentoring scheme', 'Bonus for referrals'];
  const NGT_RANKS = [[2, 4, 1, 3], [1, 3, 2, 4], [3, 4, 1, 2], [2, 3, 1, 4], [1, 4, 2, 3]];
  function ngt(ranks = NGT_RANKS) { const s = NGT_IDEAS.map((_, j) => sum(ranks.map(r => r[j]))); return { sums: s, win: s.indexOf(Math.min(...s)) }; }
  /** Faultline strength for a 4-person group: the most attributes that a 2–2 split separates perfectly. */
  function faultline(members) {
    const splits = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]]; let best = 0;
    splits.forEach(([a, b]) => { let n = 0; for (let k = 0; k < members[0].length; k++) { const A = new Set(a.map(i => members[i][k])), B = new Set(b.map(i => members[i][k])); if (A.size === 1 && B.size === 1 && [...A][0] !== [...B][0]) n++; } best = Math.max(best, n); });
    return best;
  }
  const STRONG = [['young', 'female', 'Asian'], ['young', 'female', 'Asian'], ['senior', 'male', 'European'], ['senior', 'male', 'European']];
  const WEAK = [['young', 'female', 'Asian'], ['young', 'male', 'European'], ['senior', 'female', 'European'], ['senior', 'male', 'Asian']];
  const TUCKMAN = [['Forming', 'Polite, unsure, depend on the leader'], ['Storming', 'Conflict over roles and direction'], ['Norming', 'Shared norms, trust, clear roles'], ['Performing', 'Self-managing, productive'], ['Adjourning', 'Wrap up, celebrate, disband']];

  /* --- Work teams --- */
  /** Toy size model: each member gives 1 − 0.075 (n − 1) of solo effort, so output = n (1.075 − 0.075 n), peaking at n ≈ 7. */
  const teamOutput = n => r2(n * (1.075 - 0.075 * n), 3);
  /** Composition: mean conscientiousness, mean openness and the minimum agreeableness (one disagreeable member hurts). */
  const TEAM = [['Analyst', 4.2, 3.9, 3.8], ['Designer', 3.6, 4.6, 4.1], ['Developer', 4.0, 3.8, 3.5], ['Tester', 4.6, 3.2, 3.9], ['Marketer', 3.4, 4.3, 4.4], ['Lead', 4.4, 3.6, 3.7]]; // [role, C, O, A] on 1–5
  function composition(team = TEAM) { return { C: r2(mean(team.map(m => m[1])), 3), O: r2(mean(team.map(m => m[2])), 3), minA: Math.min(...team.map(m => m[3])) }; }
  /** Task conflict and performance: an inverted U, best at moderate conflict c = 0.5. */
  const conflictPerf = c => r2(1 - Math.pow((c - 0.5) / 0.5, 2), 4);
  /** Team effectiveness model: context, composition and process each scored 0–1; effectiveness is their weighted mean, capped by the weakest group. */
  const TEM = { context: [['Adequate resources', 0.8], ['Leadership & structure', 0.7], ['Climate of trust', 0.5], ['Evaluation & rewards', 0.6]], composition: [['Abilities', 0.8], ['Personality', 0.7], ['Role allocation', 0.6], ['Diversity', 0.7], ['Size', 0.9], ['Preferences', 0.6]], process: [['Common purpose', 0.7], ['Specific goals', 0.8], ['Team efficacy', 0.6], ['Mental models', 0.5], ['Conflict levels', 0.7], ['Low social loafing', 0.7]] };
  function effectiveness(tem = TEM) { const g = Object.fromEntries(Object.entries(tem).map(([k, v]) => [k, r2(mean(v.map(x => x[1])), 4)])); return { ...g, overall: r2(0.3 * g.context + 0.3 * g.composition + 0.4 * g.process, 4), weakest: Object.keys(g).reduce((a, b) => (g[a] <= g[b] ? a : b)) }; }
  /** Three tests for using a team: the work benefits from more than one person, needs a common purpose, and is interdependent. */
  const useTeam = (multi, purpose, interdep) => multi && purpose && interdep;
  const TEAM_TYPES = [['Problem-solving', '5–10 from one department', 'Suggest improvements; no authority to act'], ['Self-managed', '10–15, take over supervision', 'Plan, schedule, even hire and appraise'], ['Cross-functional', 'Same level, different functions', 'Exchange knowledge on complex projects'], ['Virtual', 'Dispersed, linked by technology', 'Share unique information; trust is harder'], ['Multiteam system', 'A team of teams', 'Boundary spanners coordinate']];

  VCS.ob = { r2, mean, absenteeism, turnover, contingency, FACETS, ITEMS, REV, reverse, ANSWERS, facetScores, summation, WANT, GET, IMPORTANCE, discrepancy, ALPHA_DATA, cronbach, evln, EVLN_EX,
    MBTI_PAIRS, mbti, RIASEC, RIASEC_NAME, hexDist, congruence, PERSON, JOBS, behaviour, HOFSTEDE_DIMS, HOFSTEDE, cultureDist, TERMINAL, INSTRUMENTAL,
    PA_ITEMS, NA_ITEMS, PANAS, panas, EVENTS, moodTrace, FELT, DISPLAY, labour,
    attribute, ATTR_CASES, anchored, pv, gamble, breakEvenWin, EVIDENCE, beliefs, escalation,
    RINGELMANN, loafing, links, ASCH, cohesionNorms, choose, majority, PUNCTUATED, NGT_IDEAS, NGT_RANKS, ngt, faultline, STRONG, WEAK, TUCKMAN,
    teamOutput, TEAM, composition, conflictPerf, TEM, effectiveness, useTeam, TEAM_TYPES };
})();

/* Distributed systems: availability, invocation semantics, gossip, clock synchronisation, logical and vector clocks,
   election and distributed mutual exclusion, quorums and CAP, P2P flooding and Chord, name resolution and CDNs,
   two-phase commit and serial equivalence, and distributed file systems. */
(function () {
  const VCS = window.VCS;
  const r4 = x => Math.round(x * 1e4) / 1e4;
  const binom = (n, k) => { if (k < 0 || k > n) return 0; let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; return c; };

  /* ---------- Foundations ---------- */
  /** Availability of n components each up with probability a: all needed (series) or any one enough (parallel replicas). */
  const r8 = x => Math.round(x * 1e8) / 1e8;
  const availability = (a, n) => ({ series: r8(Math.pow(a, n)), parallel: r8(1 - Math.pow(1 - a, n)) });
  /** At least k of n replicas up (each with probability a). */
  const atLeast = (a, n, k) => { let s = 0; for (let i = k; i <= n; i++) s += binom(n, i) * Math.pow(a, i) * Math.pow(1 - a, n - i); return r4(s); };
  /** Downtime in minutes per year for availability a. */
  const downtime = a => Math.round((1 - a) * 525600 * 10) / 10;
  const FALLACIES = ['The network is reliable', 'Latency is zero', 'Bandwidth is infinite', 'The network is secure', 'Topology does not change', 'There is one administrator', 'Transport cost is zero', 'The network is homogeneous'];
  const TRANSPARENCY = [['Access', 'Differences in data representation and how a resource is accessed'], ['Location', 'Where a resource is located'], ['Relocation', 'That a resource may be moved while in use'], ['Migration', 'That a resource may move to another location'], ['Replication', 'That a resource is replicated'], ['Concurrency', 'That a resource may be shared by several competing users'], ['Failure', 'The failure and recovery of a resource']];
  const ARCH = [['Layered', 'Requests go down, responses up', 'Network stacks, three-tier apps'], ['Object / service based', 'Components call each other’s interfaces (RPC)', 'Microservices'], ['Resource based (REST)', 'Named resources with PUT, GET, DELETE, POST', 'Web APIs, object stores'], ['Publish–subscribe', 'Events matched to subscriptions; decoupled in time or space', 'Kafka, MQTT'], ['Peer-to-peer', 'Every node is client and server', 'BitTorrent, Chord']];

  /* ---------- Communication ---------- */
  /** RPC over a lossy network: request lost with q, reply lost with r, up to k attempts.
      pReply: the client eventually gets a reply; atLeastOnce: expected executions when the server re-executes each request;
      atMostOnce: probability the call executed at all when duplicates are filtered. */
  function rpc(q, r, k) {
    const s = (1 - q) * (1 - r); let exp = 0;
    for (let i = 0; i < k; i++) exp += (1 - q) * Math.pow(1 - s, i);
    return { pReply: r4(1 - Math.pow(1 - s, k)), atLeastOnce: r4(exp), atMostOnce: r4(1 - Math.pow(q, k)), perAttempt: r4(s) };
  }
  const SEMANTICS = [['Maybe', 'No retry', '0 or 1', 'Lost requests are simply lost'], ['At-least-once', 'Retry; server re-executes', '≥ 1', 'Only for idempotent operations'], ['At-most-once', 'Retry; server filters duplicates and replays the saved reply', '0 or 1', 'Java RMI, CORBA'], ['Exactly-once', 'Ideal; needs persistent state and transactions', '1', 'Not achievable in general']];
  /** Anti-entropy rounds (mean field, n nodes, one infected at start). push: s′ = s·e^{−i}; pull: s′ = s²; push–pull: s′ = s²·e^{−i}. Returns fraction infected per round until fewer than half a node remains susceptible. */
  function gossip(n, mode) {
    let s = 1 - 1 / n; const trace = [r4(1 - s)];
    for (let k = 0; k < 200 && s * n >= 0.5; k++) {
      const i = 1 - s;
      s = mode === 'pull' ? s * s : mode === 'push' ? s * Math.exp(-i) : s * s * Math.exp(-i);
      trace.push(r4(1 - s));
    }
    return { trace, rounds: trace.length - 1 };
  }
  /** Rumour spreading: a node stops after contacting k already-informed nodes; the fraction never reached solves s = e^{−(k+1)(1−s)}. */
  function rumour(k) { let s = 0.5; for (let i = 0; i < 500; i++) s = Math.exp(-(k + 1) * (1 - s)); return r4(s); }

  /* ---------- Physical clocks ---------- */
  /** NTP: offset θ = ((T2 − T1) + (T3 − T4)) / 2 and delay δ = ((T4 − T1) − (T3 − T2)) / 2. */
  const ntp = (T1, T2, T3, T4) => ({ theta: ((T2 - T1) + (T3 - T4)) / 2, delta: ((T4 - T1) - (T3 - T2)) / 2 });
  /** NTP keeps the offset of the pair with the smallest delay. */
  function ntpBest(pairs) { const m = pairs.map(p => ntp(...p)); let b = 0; m.forEach((x, i) => { if (x.delta < m[b].delta) b = i; }); return { all: m, best: b, theta: m[b].theta }; }
  const NTP_PAIRS = [[1000, 1063, 1064, 1031], [2000, 2055, 2056, 2013], [3000, 3071, 3072, 3047], [4000, 4058, 4060, 4020]];
  /** Cristian: set the clock to T_server + RTT/2. */
  const cristian = (t0, ts, t1) => ({ rtt: t1 - t0, set: ts + (t1 - t0) / 2, error: (t1 - t0) / 2 });
  /** Berkeley: the daemon polls everyone (itself included), averages the clocks within `cut` of its own, and sends each machine its adjustment. */
  function berkeley(times, cut = Infinity) {
    const d = times[0], use = times.filter(t => Math.abs(t - d) <= cut), avg = use.reduce((a, b) => a + b, 0) / use.length;
    return { avg: r4(avg), adj: times.map(t => r4(avg - t)), used: use.length };
  }
  const BERKELEY = [180, 205, 170];
  /** Two clocks drifting in opposite directions at rate ρ separate by 2ρ per second, so resynchronise every δ/(2ρ) seconds to stay within δ. */
  const resync = (delta, rho) => Math.round(delta / (2 * rho) * 1000) / 1000;

  /* ---------- Logical clocks ---------- */
  const TRACE = [['a', 0, 'local'], ['g', 2, 'local'], ['b', 0, 'send', 'm1', 1], ['d', 1, 'recv', 'm1'], ['e', 1, 'send', 'm2', 2], ['h', 2, 'recv', 'm2'], ['f', 1, 'local'], ['i', 2, 'send', 'm3', 0], ['c', 0, 'recv', 'm3']];
  /** Run Lamport and vector clocks over a trace of [name, process, kind, msg, dest]. */
  function clocks(trace, n = 3) {
    const L = new Array(n).fill(0), V = Array.from({ length: n }, () => new Array(n).fill(0)), msgs = {}, ev = {};
    trace.forEach(([name, p, kind, m]) => {
      if (kind === 'recv') { const t = msgs[m]; L[p] = Math.max(L[p], t.L); V[p] = V[p].map((x, j) => Math.max(x, t.V[j])); }
      L[p] += 1; V[p][p] += 1;
      if (kind === 'send') msgs[m] = { L: L[p], V: V[p].slice() };
      ev[name] = { p, kind, m, L: L[p], V: V[p].slice() };
    });
    return ev;
  }
  /** Compare two vector timestamps: 'before', 'after', 'equal' or 'concurrent'. */
  function vcompare(a, b) {
    const le = a.every((x, i) => x <= b[i]), ge = a.every((x, i) => x >= b[i]);
    return le && ge ? 'equal' : le ? 'before' : ge ? 'after' : 'concurrent';
  }
  /** Lamport total order: by (L, process id). */
  const totalOrder = ev => Object.keys(ev).sort((x, y) => ev[x].L - ev[y].L || ev[x].p - ev[y].p);
  /** Lamport's example: three processes ticking 6, 8, 10 per interval exchange messages; a receiver behind the timestamp jumps to ts + 1. */
  function drifting(rates = [6, 8, 10], steps = 10, sends = [[1, 0, 1], [6, 2, 1], [8, 1, 0], [9, 0, 1]]) {
    const C = rates.map(() => [0]); const adj = [];
    for (let t = 1; t <= steps; t++) {
      rates.forEach((r, p) => C[p].push(C[p][t - 1] + r));
      sends.filter(s => s[0] + 1 === t).forEach(([ts, from, to]) => { const stamp = C[from][ts]; if (C[to][t] <= stamp) { adj.push([to, t, C[to][t], stamp + 1]); C[to][t] = stamp + 1; } });
    }
    return { C, adj };
  }

  /* ---------- Election and distributed mutual exclusion ---------- */
  /** Bully election among 1..n with some crashed. Each process starts at most one election. Returns the message log and the winner. */
  function bully(n, crashed, starter) {
    const down = new Set(crashed), log = [], started = new Set(), queue = [starter]; let winner = null;
    while (queue.length) {
      const p = queue.shift(); if (started.has(p)) continue; started.add(p);
      let answered = false;
      for (let q = p + 1; q <= n; q++) { log.push(['ELECTION', p, q]); if (!down.has(q)) { log.push(['OK', q, p]); answered = true; if (!started.has(q) && !queue.includes(q)) queue.push(q); } }
      if (!answered) { winner = p; for (let q = 1; q < p; q++) if (!down.has(q)) log.push(['COORDINATOR', p, q]); }
    }
    const count = t => log.filter(m => m[0] === t).length;
    return { log, winner, election: count('ELECTION'), ok: count('OK'), coord: count('COORDINATOR'), total: log.length };
  }
  /** Ring election: the ELECTION message travels once round the live ring collecting ids, then COORDINATOR travels once round. */
  function ring(n, crashed, starter) {
    const down = new Set(crashed), live = []; for (let k = 0; k < n; k++) { const p = (starter - 1 + k) % n + 1; if (!down.has(p)) live.push(p); }
    const m = live.length, skipped = [];
    for (let k = 0; k < m; k++) { const a = live[k], b = live[(k + 1) % m]; const gap = (b - a + n) % n || n; if (gap > 1) skipped.push([a, b]); }
    return { order: live, collected: live.slice(), winner: Math.max(...live), election: m, coord: m, total: 2 * m, skipped };
  }
  /** Messages per entry/exit and delay before entry (in message times) for distributed mutual exclusion with N processes. */
  const mutex = N => [['Centralised', 3, 2, 'Coordinator crash'], ['Ricart–Agrawala', 2 * (N - 1), 2 * (N - 1), 'Any process crash'], ['Token ring', '1 to ∞', `0 to ${N - 1}`, 'Lost token, crash'], ['Decentralised (m of 2m+1)', '2mk + m', '2mk', 'Starvation, low efficiency']];
  /** Ricart–Agrawala: requests [process, Lamport time]; lower (time, id) enters first; later requesters defer replies. */
  const raOrder = reqs => reqs.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(r => r[0]);

  /* ---------- CAP and quorums ---------- */
  /** Quorum rules (Gifford): R + W > N prevents read–write conflicts; W > N/2 prevents write–write conflicts. */
  const quorum = (N, R, W) => ({ readWrite: R + W > N, writeWrite: 2 * W > N, ok: R + W > N && 2 * W > N });
  /** If a write reached W random replicas and a read asks R random replicas, chance the read sees no new copy. */
  const stale = (N, R, W) => r4(binom(N - W, R) / binom(N, R));
  /** Can each side of a partition keep accepting writes with a majority quorum? */
  const partition = (a, b) => ({ left: 2 * a > a + b, right: 2 * b > a + b });
  const PACELC = [['DynamoDB, Cassandra', 'PA', 'EL'], ['BigTable, HBase', 'PC', 'EC'], ['MongoDB (default)', 'PA', 'EC'], ['Spanner, VoltDB', 'PC', 'EC'], ['PNUTS', 'PC', 'EL']];

  /* ---------- Peer-to-peer ---------- */
  const P2P_EDGES = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 5], [2, 6], [3, 6], [3, 7], [4, 8], [5, 8], [5, 9], [6, 9], [6, 10], [7, 10], [8, 11], [9, 11], [10, 11], [4, 9], [7, 2]];
  /** Gnutella query flooding with a TTL: each node forwards a new query to all neighbours but the sender. Counts messages and nodes reached per hop. */
  function flood(edges, n, start, ttl) {
    const adj = Array.from({ length: n }, () => []); edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    const seen = new Set([start]); let front = [[start, -1]], msgs = 0, dup = 0; const perHop = [];
    for (let h = 1; h <= ttl; h++) {
      const next = [], sends = []; let m = 0;
      front.forEach(([u, from]) => adj[u].forEach(v => { if (v === from) return; m++; const d = seen.has(v); sends.push([u, v, d]); if (d) dup++; else { seen.add(v); next.push([v, u]); } }));
      msgs += m; perHop.push({ hop: h, msgs: m, reached: seen.size, newNodes: next.map(x => x[0]), sends }); front = next;
    }
    return { perHop, msgs, dup, reached: seen.size };
  }
  /** Flooding on a d-regular tree-like overlay: d(d−1)^{h−1} new messages at hop h. */
  const floodTree = (d, ttl) => { let s = 0; for (let h = 1; h <= ttl; h++) s += d * Math.pow(d - 1, h - 1); return s; };
  const CHORD_M = 5, CHORD_NODES = [1, 4, 9, 11, 14, 18, 20, 21, 28];
  const succ = (k, nodes, m) => { const N = 1 << m; k = ((k % N) + N) % N; return nodes.find(x => x >= k) ?? nodes[0]; };
  /** Chord finger table of node p: FT[i] = succ(p + 2^{i−1}). */
  const fingers = (p, nodes, m) => Array.from({ length: m }, (_, i) => succ(p + (1 << i), nodes, m));
  const inOpen = (x, a, b, N) => { const d = (b - a + N) % N, e = (x - a + N) % N; return e > 0 && e < d; };
  const inHalf = (x, a, b, N) => { const d = (b - a + N) % N || N, e = (x - a + N) % N; return e > 0 && e <= d; };
  /** Resolve key k from node p: if k ∈ (p, succ(p)] stop at succ(p); else forward to the farthest finger preceding k. */
  function lookup(p, k, nodes, m) {
    const N = 1 << m, path = [p];
    for (let g = 0; g < 40; g++) {
      const ft = fingers(p, nodes, m);
      if (inHalf(k, p, ft[0], N)) { path.push(ft[0]); break; }
      let nxt = ft[0]; for (let i = m - 1; i >= 0; i--) if (inOpen(ft[i], p, k, N)) { nxt = ft[i]; break; }
      p = nxt; path.push(p);
    }
    return { path, hops: path.length - 1, owner: path[path.length - 1] };
  }
  /** BitTorrent choking: unchoke the four peers uploading fastest to us, plus one optimistic unchoke. */
  function unchoke(rates, slots = 4, optimistic = null) { const ord = rates.map((r, i) => [r, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(x => x[1]); const top = ord.slice(0, slots); const opt = optimistic != null && !top.includes(optimistic) ? optimistic : ord[slots]; return { top, optimistic: opt }; }
  /** Rarest first: request the missing piece held by the fewest peers. */
  const rarest = (counts, have) => counts.map((c, i) => [c, i]).filter(x => !have[x[1]] && x[0] > 0).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1];

  /* ---------- Naming ---------- */
  const DNS_PATH = ['root', 'nl', 'vu', 'cs'];
  /** Iterative vs recursive resolution of a name through k servers. d.client[i] is client→server i latency; d.hop[i] is server i → server i+1. */
  function resolve(dc, dh) {
    const it = dc.reduce((s, x) => s + 2 * x, 0), rec = 2 * (dc[0] + dh.reduce((s, x) => s + x, 0));
    return { iterative: { time: it, clientMsgs: 2 * dc.length, total: 2 * dc.length }, recursive: { time: rec, clientMsgs: 2, total: 2 * dc.length } };
  }
  const DNS_CLIENT = [80, 90, 95, 100], DNS_HOP = [30, 20, 10];
  /** Expected lookup time with a resolver cache hit rate h. */
  const cached = (h, hit, miss) => r4(h * hit + (1 - h) * miss);
  /** CDN request routing: DNS-based picks the replica with least RTT for the resolver; HTTP redirect costs an extra round trip to the origin first. */
  function cdn(rtts, origin) { let b = 0; rtts.forEach((x, i) => { if (x < rtts[b]) b = i; }); return { best: b, dnsBased: rtts[b], redirect: origin + rtts[b], direct: origin }; }
  /** Load balancing by a central task queue vs work stealing: total time for task lists on workers. */
  function balance(tasks, w) { const load = new Array(w).fill(0); tasks.slice().sort((a, b) => b - a).forEach(t => { let i = 0; load.forEach((l, j) => { if (l < load[i]) i = j; }); load[i] += t; }); return { load, makespan: Math.max(...load) }; }

  /* ---------- Transactions and commit ---------- */
  /** Two-phase commit: votes from participants; crash = 'coordinator-after-votes' blocks READY participants. */
  function twoPC(votes, crash) {
    const n = votes.length, all = votes.every(v => v === 'commit');
    if (crash === 'coordinator-after-votes') return { decision: 'blocked', msgs: 2 * n, states: votes.map(v => v === 'commit' ? 'READY (blocked)' : 'ABORT') };
    return { decision: all ? 'GLOBAL_COMMIT' : 'GLOBAL_ABORT', msgs: 4 * n, states: votes.map(() => all ? 'COMMIT' : 'ABORT') };
  }
  /** What a participant P in READY does after asking another participant Q in state s. */
  const readyAction = s => ({ COMMIT: 'commit', ABORT: 'abort', INIT: 'abort', READY: 'ask another; if all READY, block' })[s];
  /** Lost update: T moves 10 % of B from A, U moves 10 % of (new) B from C. Serial vs both reading B first. */
  function lostUpdate(A = 100, B = 200, C = 300) {
    const sT = { A: A - B * 0.1, B: B * 1.1 }, sB = sT.B * 1.1, serial = { A: sT.A, B: r4(sB), C: r4(C - sT.B * 0.1) };
    const bad = { A: A - B * 0.1, B: r4(B * 1.1), C: C - B * 0.1 };
    return { serial, bad, lost: r4(serial.B - bad.B) };
  }
  /** Precedence graph of a schedule [txn, 'r'|'w', obj]: edge Ti→Tj when an earlier op of Ti conflicts with a later op of Tj. */
  function serialisable(sched) {
    const ed = new Set();
    sched.forEach((a, i) => sched.slice(i + 1).forEach(b => { if (a[0] !== b[0] && a[2] === b[2] && (a[1] === 'w' || b[1] === 'w')) ed.add(a[0] + '>' + b[0]); }));
    const edges = [...ed].map(e => e.split('>')), nodes = [...new Set(sched.map(s => s[0]))];
    const indeg = Object.fromEntries(nodes.map(v => [v, 0])); edges.forEach(([, b]) => indeg[b]++);
    const order = [], q = nodes.filter(v => !indeg[v]);
    while (q.length) { const v = q.shift(); order.push(v); edges.filter(e => e[0] === v).forEach(([, b]) => { if (--indeg[b] === 0) q.push(b); }); }
    return { edges, ok: order.length === nodes.length, order: order.length === nodes.length ? order : null };
  }
  const SCHED_BAD = [['T', 'r', 'B'], ['U', 'r', 'B'], ['T', 'w', 'B'], ['U', 'w', 'B']];
  const SCHED_OK = [['T', 'r', 'B'], ['T', 'w', 'B'], ['U', 'r', 'B'], ['U', 'w', 'B'], ['T', 'r', 'A'], ['T', 'w', 'A'], ['U', 'r', 'C'], ['U', 'w', 'C']];
  /** Two-phase locking: no lock is acquired after the transaction's first unlock. ops: ['L'|'U', obj]. */
  const twoPL = ops => { const u = ops.findIndex(o => o[0] === 'U'); return u < 0 || ops.slice(u).every(o => o[0] === 'U'); };

  /* ---------- Distributed file systems ---------- */
  /** NFS client cache validity: valid if T − Tc < t (no server contact) or, after a getattr, Tm_client = Tm_server. */
  function nfsValid(T, Tc, t, tmClient, tmServer) {
    if (T - Tc < t) return { valid: true, getattr: false, action: 'use cache' };
    return tmClient === tmServer ? { valid: true, getattr: true, action: 'use cache; Tc ← T' } : { valid: false, getattr: true, action: 'fetch block; update Tm_client' };
  }
  /** GFS: a file is split into 64 MB chunks, each replicated (default 3) on chunkservers. */
  const gfs = (sizeMB, chunk = 64, rep = 3) => { const c = Math.ceil(sizeMB / chunk); return { chunks: c, replicas: c * rep, storedMB: sizeMB * rep, lastChunkMB: sizeMB - (c - 1) * chunk }; };
  /** Bytes moved when a client reads fraction f of an S-byte file and writes back fraction w: remote access vs upload/download. */
  const accessModel = (S, f, w) => ({ remote: r4(S * (f + w)), updown: r4(S * (1 + (w > 0 ? 1 : 0))) });
  const SHARING = [['UNIX semantics', 'Every operation is instantly visible to all', 'Single machine, central server without caching'], ['Session semantics', 'Changes visible to others only after close', 'Andrew File System'], ['Immutable files', 'No updates; create new files', 'GFS-style append, content stores'], ['Transactions', 'All changes occur atomically', 'Databases']];

  VCS.ds = { binom, availability, atLeast, downtime, FALLACIES, TRANSPARENCY, ARCH,
    rpc, SEMANTICS, gossip, rumour,
    ntp, ntpBest, NTP_PAIRS, cristian, berkeley, BERKELEY, resync,
    TRACE, clocks, vcompare, totalOrder, drifting,
    bully, ring, mutex, raOrder,
    quorum, stale, partition, PACELC,
    P2P_EDGES, flood, floodTree, CHORD_M, CHORD_NODES, succ, fingers, lookup, unchoke, rarest,
    DNS_PATH, resolve, DNS_CLIENT, DNS_HOP, cached, cdn, balance,
    twoPC, readyAction, lostUpdate, serialisable, SCHED_BAD, SCHED_OK, twoPL,
    nfsValid, gfs, accessModel, SHARING };
})();

/* Big data analytics: data movement and scan arithmetic, columnar storage (block packing, I/O saving, run-length and dictionary
   encoding, zone maps), property-graph traversal vs relational joins, scaling ML (histogram split finding, GOSS, data-parallel
   cost), Spark ML pipeline stages, search-engine analysis and BM25 with filters, facets and shards, and data quality and privacy. */
(function () {
  const VCS = window.VCS;
  const r4 = x => Math.round(x * 1e4) / 1e4, r2 = x => Math.round(x * 100) / 100;

  /* ---------- Foundations ---------- */
  /** Seconds to move `bytes` over a `gbps` link at efficiency eff. */
  const transfer = (bytes, gbps, eff = 1) => bytes * 8 / (gbps * 1e9 * eff);
  /** Seconds to scan n records at `rate` records/s per machine on m machines. */
  const scan = (n, rate, m = 1) => n / (rate * m);
  /** Machines needed to store total bytes with per-machine capacity and replication factor. */
  const machines = (total, cap, rep = 1) => Math.ceil(total * rep / cap);
  const VS = [['Volume', 'Scale of data', 'Petabytes of logs'], ['Velocity', 'Speed of arrival and processing', 'Millions of events per second'], ['Variety', 'Structured, semi-structured, unstructured', 'Tables, JSON, images, text'], ['Veracity', 'Trustworthiness and quality', 'Noisy sensors, duplicates'], ['Value', 'Usefulness for decisions', 'Churn reduced by 2 %']];
  const ANALYTICS = [['Descriptive', 'What happened?', 'Reports, dashboards, OLAP', 'Hindsight'], ['Diagnostic', 'Why did it happen?', 'Drill-down, correlation, root cause', 'Insight'], ['Predictive', 'What will happen?', 'Regression, ML, forecasting', 'Foresight'], ['Prescriptive', 'How can we make it happen?', 'Optimisation, simulation', 'Optimisation']];
  const CLOUDS = [['Public', 'Shared by anyone, run by a provider', 'Google Drive, AWS S3'], ['Private', 'One organisation only', 'An in-house OpenStack cluster'], ['Hybrid', 'Private and public combined', 'Burst to the cloud at peak'], ['Community', 'Shared by organisations with common needs', 'A government or research cloud']];

  /* ---------- Columnar storage ---------- */
  const COLS = [['a', 4], ['b', 2], ['c', 3], ['d', 1]];
  /** GB read by a row store (whole table) and a column store (only the needed columns) for a query on `need`. */
  const ioRead = (cols, need, ratio = 1) => ({ row: cols.reduce((s, c) => s + c[1], 0), col: r4(cols.filter(c => need.includes(c[0])).reduce((s, c) => s + c[1], 0) / ratio) });
  /** Values per block: whole rows vs one column. */
  const perBlock = (block, rowBytes, colBytes) => ({ row: Math.floor(block / rowBytes), col: Math.floor(block / colBytes) });
  /** Run-length encoding: [[value, run], …]. */
  function rle(a) { const out = []; a.forEach(v => { const l = out[out.length - 1]; if (l && l[0] === v) l[1]++; else out.push([v, 1]); }); return out; }
  /** Bits needed to store integers 0…max. */
  const bits = max => Math.max(1, Math.ceil(Math.log2(max + 1)));
  /** Dictionary encoding with a sorted dictionary: codes and sizes (bytes) before/after. */
  function dictEncode(a) {
    const dict = [...new Set(a)].sort(), codes = a.map(v => dict.indexOf(v)), w = bits(dict.length - 1);
    const raw = a.reduce((s, v) => s + v.length, 0), enc = Math.ceil(a.length * w / 8) + dict.reduce((s, v) => s + v.length, 0);
    return { dict, codes, width: w, raw, enc, ratio: r2(raw / enc) };
  }
  /** Zone maps: segments [min, max]; which can be skipped for predicate lo ≤ x ≤ hi. */
  const zoneSkip = (segs, lo, hi) => segs.map(([mn, mx]) => mx < lo || mn > hi);
  const CITY = ['Kandy', 'Kandy', 'Kandy', 'Galle', 'Galle', 'Colombo', 'Colombo', 'Colombo', 'Colombo', 'Jaffna', 'Jaffna', 'Kandy'];
  const STATUS = [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0];
  const SEGS = [[3, 48], [51, 97], [102, 160], [40, 120], [161, 230]];

  /* ---------- Graph databases ---------- */
  const PEOPLE = ['Ana', 'Ben', 'Chen', 'Dara', 'Eli', 'Fay', 'Gus', 'Hana', 'Ivo'];
  const FRIENDS = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [3, 6], [4, 6], [5, 7], [6, 8], [7, 8]];
  const adjOf = (n, E) => { const a = Array.from({ length: n }, () => []); E.forEach(([x, y]) => { a[x].push(y); a[y].push(x); }); a.forEach(l => l.sort((p, q) => p - q)); return a; };
  /** People exactly k hops away (BFS levels). */
  function hops(n, E, s, k) { const a = adjOf(n, E), d = new Array(n).fill(-1); d[s] = 0; let q = [s], steps = 0; while (q.length) { const nq = []; q.forEach(u => a[u].forEach(v => { steps++; if (d[v] < 0) { d[v] = d[u] + 1; nq.push(v); } })); q = nq; } return { at: d.map((x, i) => x === k ? i : -1).filter(i => i >= 0), dist: d, steps }; }
  /** Friends-of-friends who are not already friends, ranked by number of mutual friends (a recommendation). */
  function recommend(n, E, s) { const a = adjOf(n, E), f = new Set(a[s]), c = {}; a[s].forEach(u => a[u].forEach(v => { if (v !== s && !f.has(v)) c[v] = (c[v] || 0) + 1; })); return Object.entries(c).map(([v, m]) => [+v, m]).sort((x, y) => y[1] - x[1] || x[0] - y[0]); }
  /** Rough cost of a k-hop query: relational = k joins, each an index lookup log₂(rows) per row reached; native = edges touched (index-free adjacency). */
  function hopCost(rows, fan, k) { let reached = 1, rel = 0, nat = 0; for (let i = 0; i < k; i++) { rel += reached * fan * Math.log2(rows); nat += reached * fan; reached *= fan; } return { relational: Math.round(rel), native: Math.round(nat) }; }

  /* ---------- Scaling ML ---------- */
  const XS = [1.2, 2.5, 3.1, 4.8, 5.0, 6.7, 7.3, 8.8, 9.1, 9.9], YS = [1, 1, 1, 2, 2, 5, 5, 6, 6, 7];
  /** Histogram split finding for squared loss from prediction p0 (g = p0 − y, h = 1), B equal-width bins, λ regularisation. */
  function histSplit(xs, ys, B, lambda = 1, p0 = null) {
    const n = xs.length, base = p0 == null ? ys.reduce((s, v) => s + v, 0) / n : p0, g = ys.map(y => base - y), lo = Math.min(...xs), hi = Math.max(...xs), w = (hi - lo) / B;
    const bin = xs.map(x => Math.min(B - 1, Math.floor((x - lo) / w))), G = new Array(B).fill(0), H = new Array(B).fill(0);
    bin.forEach((b, i) => { G[b] += g[i]; H[b] += 1; });
    const Gt = G.reduce((s, v) => s + v, 0), Ht = n, score = (gg, hh) => gg * gg / (hh + lambda); let best = { gain: -Infinity }, GL = 0, HL = 0;
    for (let b = 0; b < B - 1; b++) { GL += G[b]; HL += H[b]; if (!HL || HL === Ht) continue; const gain = 0.5 * (score(GL, HL) + score(Gt - GL, Ht - HL) - score(Gt, Ht)); if (gain > best.gain + 1e-12) best = { gain: r4(gain), after: b, threshold: r4(lo + (b + 1) * w), left: HL, right: Ht - HL }; }
    return { base: r4(base), G: G.map(r4), H, best, candidates: B - 1 };
  }
  /** Exact split finding would test n − 1 thresholds after an O(n log n) sort. */
  const exactCandidates = n => n - 1;
  /** Histogram subtraction: the sibling's histogram is parent minus the computed child. */
  const subtract = (parent, child) => parent.map((v, i) => r4(v - child[i]));
  /** GOSS: keep the top a·n by |g|, sample b·n of the rest and weight them (1 − a)/b. */
  function goss(gs, a, b) { const n = gs.length, ord = gs.map((g, i) => [Math.abs(g), i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]), top = ord.slice(0, Math.round(a * n)).map(x => x[1]), rest = ord.slice(Math.round(a * n)).map(x => x[1]), k = Math.round(b * n), pick = rest.filter((_, j) => j % Math.max(1, Math.floor(rest.length / k)) === 0).slice(0, k); return { top, sampled: pick, weight: r4((1 - a) / b), used: top.length + pick.length }; }
  /** Data-parallel epoch time: compute T/p plus ring all-reduce of M bytes at bandwidth B (2(p − 1)/p · M / B) per step × steps. */
  const dataParallel = (T, p, M, B, steps) => r4(T / p + steps * (p > 1 ? 2 * (p - 1) / p * M / B : 0));
  /** Parameter server traffic per step: each of p workers pushes and pulls M → server handles 2pM; ring all-reduce sends 2(p − 1)/p · M per worker. */
  const traffic = (p, M) => ({ server: 2 * p * M, ringPerWorker: r4(2 * (p - 1) / p * M) });
  const PARALLELISM = [['Data', 'Split the data; every worker holds the whole model', 'Gradients all-reduced each step'], ['Model', 'Split the model’s layers across devices', 'Activations passed between devices'], ['Pipeline', 'Model split into stages; micro-batches flow through', 'Bubbles at start and end'], ['Tensor', 'Split single large matrix multiplies across devices', 'Partial results combined per layer']];

  /* ---------- Spark ML pipelines ---------- */
  const DOCS = [['love the night sky and the stars', 'pop'], ['dance all night dance all day', 'pop'], ['broken roads and lonely trains', 'country'], ['whisky trains and dusty roads', 'country'], ['love and dance under stars', 'pop'], ['lonely nights on dusty trains', 'country']];
  const tokenize = s => s.toLowerCase().split(/\s+/).filter(Boolean);
  const STOP = new Set(['the', 'and', 'a', 'on', 'all', 'under', 'of', 'is', 'to', 'in']);
  const removeStop = t => t.filter(w => !STOP.has(w));
  /** Deterministic string hash for HashingTF. */
  const hash = (w, n) => { let h = 0; for (const c of w) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % n; };
  const hashingTF = (t, n) => { const v = new Array(n).fill(0); t.forEach(w => v[hash(w, n)]++); return v; };
  /** CountVectorizer: vocabulary of terms by corpus frequency (ties alphabetical), then count vectors. */
  function countVectorizer(docsTok, vocab = 8) { const f = {}; docsTok.forEach(t => t.forEach(w => { f[w] = (f[w] || 0) + 1; })); const voc = Object.keys(f).sort((a, b) => f[b] - f[a] || (a < b ? -1 : 1)).slice(0, vocab); return { vocab: voc, vecs: docsTok.map(t => voc.map(w => t.filter(x => x === w).length)) }; }
  /** StandardScaler (z-score per column, sample standard deviation). */
  function standardize(M) { const d = M[0].length, n = M.length, mu = [], sd = []; for (let j = 0; j < d; j++) { const c = M.map(r => r[j]), m = c.reduce((s, v) => s + v, 0) / n, v = c.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1); mu.push(r4(m)); sd.push(r4(Math.sqrt(v))); } return { mu, sd, Z: M.map(r => r.map((x, j) => sd[j] ? r4((x - mu[j]) / sd[j]) : 0)) }; }
  const assemble = (...cols) => cols[0].map((_, i) => [].concat(...cols.map(c => c[i])));
  /** Multinomial naive Bayes with Laplace smoothing on count vectors. */
  function naiveBayes(X, y, alpha = 1) {
    const cls = [...new Set(y)].sort(), d = X[0].length, prior = {}, like = {};
    cls.forEach(c => { const rows = X.filter((_, i) => y[i] === c), tot = rows.reduce((s, r) => s + r.reduce((a, b) => a + b, 0), 0); prior[c] = rows.length / X.length; like[c] = Array.from({ length: d }, (_, j) => (rows.reduce((s, r) => s + r[j], 0) + alpha) / (tot + alpha * d)); });
    const predict = x => cls.map(c => [c, Math.log(prior[c]) + x.reduce((s, v, j) => s + v * Math.log(like[c][j]), 0)]).sort((a, b) => b[1] - a[1])[0][0];
    return { cls, prior, like, predict };
  }
  /** Models trained by grid-search cross-validation: folds × grid size (+1 final refit). */
  const cvFits = (folds, grid) => folds * grid.reduce((a, b) => a * b, 1) + 1;

  /* ---------- Search engines ---------- */
  const STEMS = [['ing', ''], ['ers', 'er'], ['ies', 'y'], ['es', 'e'], ['s', '']];
  const stem = w => { for (const [suf, rep] of STEMS) if (w.length > suf.length + 2 && w.endsWith(suf)) return w.slice(0, -suf.length) + rep; return w; };
  const analyze = s => removeStop(tokenize(s.replace(/[^\w\s]/g, ' '))).map(stem);
  const JOBS = [{ id: 1, title: 'Android engineers wanted', city: 'Colombo', rating: 4.5 }, { id: 2, title: 'Senior Android engineer', city: 'Kandy', rating: 3.9 }, { id: 3, title: 'Data engineer for streaming', city: 'Colombo', rating: 4.1 }, { id: 4, title: 'iOS and Android developer', city: 'Colombo', rating: 4.8 }, { id: 5, title: 'Engineering manager', city: 'Galle', rating: 4.0 }, { id: 6, title: 'Streaming data engineers', city: 'Kandy', rating: 4.6 }];
  function index(docs, field = 'title') { const inv = {}, len = {}; docs.forEach(d => { const t = analyze(d[field]); len[d.id] = t.length; t.forEach(w => { (inv[w] = inv[w] || {})[d.id] = (inv[w][d.id] || 0) + 1; }); }); const avg = Object.values(len).reduce((a, b) => a + b, 0) / docs.length; return { inv, len, avg, N: docs.length }; }
  /** BM25 score of each document for a query. */
  function bm25(ix, q, k1 = 1.2, b = 0.75) { const sc = {}; analyze(q).forEach(t => { const post = ix.inv[t]; if (!post) return; const df = Object.keys(post).length, idf = Math.log(1 + (ix.N - df + 0.5) / (df + 0.5)); Object.entries(post).forEach(([id, tf]) => { sc[id] = (sc[id] || 0) + idf * tf * (k1 + 1) / (tf + k1 * (1 - b + b * ix.len[id] / ix.avg)); }); }); return Object.entries(sc).map(([id, s]) => [+id, r4(s)]).sort((x, y) => y[1] - x[1] || x[0] - y[0]); }
  /** A Solr-style request: q (scored), fq (filter, unscored), sort, start, rows, fl. */
  function solr(docs, { q, fq = null, sort = 'score desc', start = 0, rows = 10, fl = ['id', 'score'] }) {
    const ix = index(docs), scored = bm25(ix, q), byId = Object.fromEntries(docs.map(d => [d.id, d]));
    let hits = scored.map(([id, s]) => ({ ...byId[id], score: s })).filter(d => !fq || d[fq[0]] === fq[1]);
    const [f, dir] = sort.split(' '); hits.sort((x, y) => (dir === 'desc' ? y[f] - x[f] : x[f] - y[f]) || x.id - y.id);
    return { numFound: hits.length, docs: hits.slice(start, start + rows).map(d => Object.fromEntries(fl.map(k => [k, d[k]]))) };
  }
  const facet = (docs, field, ids) => { const c = {}; docs.filter(d => !ids || ids.includes(d.id)).forEach(d => { c[d[field]] = (c[d[field]] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); };
  /** Distributed search: each shard returns its local top k; the coordinator merges them. */
  function shardedTopK(scoreLists, k) { const local = scoreLists.map(l => l.slice().sort((a, b) => b[1] - a[1]).slice(0, k)); return { local, merged: [].concat(...local).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, k) }; }

  /* ---------- Data quality and privacy ---------- */
  const CUSTOMERS = [[1, 'Asha', 'San Diego', 'California', 'US', 'asha@x.com'], [2, 'Brian', 'Pune', '', 'India', 'brian@x'], [3, 'Chidi', 'Leeds', '', '', 'chidi@x.com'], [4, 'Dmitri', 'Pune', '', 'Pakistan', 'dmitri@x.com'], [5, 'Elena', 'Leeds', '', 'UK', ''], [6, 'Farid', '', 'Califonia', 'US', 'farid@x.com'], [6, 'Farid', '', 'Califonia', 'US', 'farid@x.com']];
  const CUST_COLS = ['id', 'name', 'city', 'state', 'country', 'email'];
  /** Quality dimensions: completeness per column, uniqueness of id, validity of e-mail, consistency of state names. */
  function quality(rows, states = ['California', 'Texas', 'New York']) {
    const n = rows.length, comp = CUST_COLS.map((_, j) => r4(rows.filter(r => r[j] !== '').length / n)), ids = rows.map(r => r[0]);
    const uniq = r4(new Set(ids).size / n), valid = r4(rows.filter(r => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(r[5])).length / n), st = rows.filter(r => r[3] !== ''), cons = r4(st.filter(r => states.includes(r[3])).length / st.length);
    return { completeness: comp, overall: r4(comp.reduce((a, b) => a + b, 0) / comp.length), uniqueness: uniq, validity: valid, consistency: cons, duplicates: n - new Set(rows.map(r => r.join('|'))).size };
  }
  const PATIENTS = [[23, '10115', 'Flu'], [27, '10117', 'Flu'], [25, '10118', 'Asthma'], [34, '10215', 'Diabetes'], [38, '10216', 'Flu'], [36, '10218', 'Diabetes'], [52, '10315', 'Cancer'], [57, '10316', 'Asthma'], [55, '10317', 'Flu']];
  /** Generalise age to a decade range and suppress the last two postcode digits. */
  const generalise = rows => rows.map(([a, z, d]) => [`${Math.floor(a / 10) * 10}–${Math.floor(a / 10) * 10 + 9}`, z.slice(0, 3) + '**', d]);
  /** k = smallest equivalence class on the quasi-identifiers; l = fewest distinct sensitive values in a class. */
  function kl(rows, qi = [0, 1], s = 2) { const g = {}; rows.forEach(r => { const k = qi.map(i => r[i]).join('|'); (g[k] = g[k] || []).push(r[s]); }); const cls = Object.values(g); return { classes: Object.keys(g).length, k: Math.min(...cls.map(c => c.length)), l: Math.min(...cls.map(c => new Set(c).size)), groups: g }; }
  const PRIVACY = [['Suppression', 'Replace a value with a wild card such as *', '10115 → 101**'], ['Generalisation', 'Replace a value with a broader category', '23 → 20–29'], ['Perturbation', 'Replace or add noise to make values fake but statistically similar', 'salary + random noise'], ['Swapping', 'Exchange values of an attribute between records', 'swap postcodes of two patients'], ['Anatomization', 'Split quasi-identifiers and sensitive values into separate linked tables', 'group id links two tables']];

  VCS.bda = { transfer, scan, machines, VS, ANALYTICS, CLOUDS,
    COLS, ioRead, perBlock, rle, bits, dictEncode, zoneSkip, CITY, STATUS, SEGS,
    PEOPLE, FRIENDS, adjOf, hops, recommend, hopCost,
    XS, YS, histSplit, exactCandidates, subtract, goss, dataParallel, traffic, PARALLELISM,
    DOCS, tokenize, STOP, removeStop, hash, hashingTF, countVectorizer, standardize, assemble, naiveBayes, cvFits,
    stem, analyze, JOBS, index, bm25, solr, facet, shardedTopK,
    CUSTOMERS, CUST_COLS, quality, PATIENTS, generalise, kl, PRIVACY };
})();

/* Human resource management: human-capital objectives and commitment vs control practices, HR planning (ratio-trend demand,
   Markov supply, gaps, job characteristics), recruiting yield pyramids and selection, appraisal scoring and rater errors,
   training ROI and Kirkpatrick, reward allocation by need, equality and equity with Adams' equity ratios, safety risk
   matrices and injury rates, industrial disputes, and Sri Lankan EPF, ETF and gratuity arithmetic. */
(function () {
  const VCS = window.VCS;
  const r2 = x => Math.round(x * 100) / 100, r4 = x => Math.round(x * 1e4) / 1e4;

  /* ---------- Foundations ---------- */
  const OBJECTIVES = [['Planning', 'Right people, right jobs, right time and cost'], ['Acquisition', 'Attract, hire and place'], ['Development', 'Education, training, workshops'], ['Motivation', 'Recognition, pay, benefits, work–life balance'], ['Retention', 'Career, culture, employer brand, safety']];
  const KSAO = [['Knowledge', 'What do you know?', 'laws, policies, procedures'], ['Skills', 'What can you do?', 'analysis, negotiation, writing'], ['Abilities', 'How would you do it?', 'speed, agility, creativity'], ['Other characteristics', 'What do you possess?', 'traits, values, motivation']];
  /** Practices on a commitment (+1) vs control (−1) scale. */
  const PRACTICES = [['Participation in decisions', 1], ['Empowerment', 1], ['Variable pay', 1], ['Extensive training', 1], ['Two-way communication', 1], ['Job enrichment', 1], ['Selective hiring', 1], ['Strict chain of command', -1], ['Fixed wage only', -1], ['Narrowly defined jobs', -1], ['One-way communication', -1], ['Limited training', -1]];
  /** Commitment index of a set of adopted practices: share of commitment practices, from 0 (pure control) to 1. */
  const commitment = adopted => { const a = PRACTICES.filter(p => adopted.includes(p[0])); const c = a.filter(p => p[1] > 0).length; return { commit: c, control: a.length - c, index: a.length ? r2(c / a.length) : 0 }; };
  const ULRICH = [['Strategic partner', 'future / strategic', 'processes'], ['Change agent', 'future / strategic', 'people'], ['Administrative expert', 'day-to-day / operational', 'processes'], ['Employee champion', 'day-to-day / operational', 'people']];

  /* ---------- HR planning and job design ---------- */
  /** Ratio-trend demand: staff = output / productivity per person. */
  const demand = (output, perPerson) => Math.ceil(output / perPerson);
  /** Markov supply: next-year headcount by grade from current headcount and a transition matrix (rows: from grade; last column: exit). */
  function markov(heads, P) { const k = heads.length, next = new Array(k).fill(0); let exits = 0; heads.forEach((h, i) => { P[i].forEach((p, j) => { if (j < k) next[j] += h * p; else exits += h * p; }); }); return { next: next.map(v => Math.round(v * 10) / 10), exits: Math.round(exits * 10) / 10 }; }
  const GRADES = ['Engineer', 'Senior', 'Manager'];
  const HEADS = [60, 25, 10];
  const TRANS = [[0.70, 0.15, 0.00, 0.15], [0.00, 0.75, 0.10, 0.15], [0.00, 0.00, 0.85, 0.15]];
  /** Gap = demand − supply; positive means shortage. */
  const gaps = (dem, sup) => dem.map((d, i) => Math.round((d - sup[i]) * 10) / 10);
  /** Job characteristics: motivating potential score = (SV + TI + TS)/3 × A × F (each 1–7). */
  const mps = (sv, ti, ts, a, f) => r2((sv + ti + ts) / 3 * a * f);

  /* ---------- Recruitment and selection ---------- */
  /** Recruiting yield pyramid: work back from hires through stage pass rates (fractions). */
  function pyramid(hires, rates) { const out = [hires]; for (let i = rates.length - 1; i >= 0; i--) out.unshift(Math.ceil(out[0] / rates[i])); return out; }
  const STAGES = ['Applicants', 'Shortlisted', 'Interviewed', 'Offered', 'Hired'];
  const RATES = [0.25, 0.5, 0.4, 0.8];
  const costPerHire = (costs, hires) => r2(costs.reduce((s, v) => s + v, 0) / hires);
  const selectionRatio = (hires, applicants) => r4(hires / applicants);
  /** Weighted interview scoring: candidates' scores per criterion × weights. */
  const weighted = (scores, w) => r2(scores.reduce((s, v, i) => s + v * w[i], 0) / w.reduce((a, b) => a + b, 0));
  const CRITERIA = ['Technical', 'Communication', 'Teamwork', 'Motivation'];
  const CWEIGHT = [40, 20, 20, 20];
  const CANDS = [['Candidate A', [8, 6, 7, 9]], ['Candidate B', [9, 5, 6, 6]], ['Candidate C', [7, 9, 8, 8]]];
  const METHODS = [['Structured interview', 'Medium', 'Medium', 'High'], ['Work sample test', 'Medium', 'Medium', 'High'], ['Assessment centre', 'High', 'Slow', 'High'], ['Ability test', 'Low', 'Fast', 'High'], ['Unstructured interview', 'Low', 'Fast', 'Low'], ['Graphology', 'Low', 'Fast', 'Very low']];

  /* ---------- Performance management ---------- */
  /** Rater statistics: mean and standard deviation of ratings on a 1–5 scale, flagging leniency, strictness or central tendency. */
  function rater(ratings) { const n = ratings.length, m = ratings.reduce((s, v) => s + v, 0) / n, sd = Math.sqrt(ratings.reduce((s, v) => s + (v - m) ** 2, 0) / n); const flag = m >= 4.2 ? 'leniency' : m <= 1.8 ? 'strictness' : sd < 0.5 ? 'central tendency' : 'none'; return { mean: r2(m), sd: r2(sd), flag }; }
  const RATERS = [['Rater P', [5, 5, 4, 5, 4, 5]], ['Rater Q', [3, 3, 3, 3, 3, 3]], ['Rater R', [2, 4, 3, 5, 1, 4]], ['Rater S', [1, 2, 1, 2, 1, 2]]];
  /** 360-degree score: weighted average of source averages. */
  const deg360 = (src, w) => r2(src.reduce((s, v, i) => s + v * w[i], 0) / w.reduce((a, b) => a + b, 0));
  const SOURCES = [['Manager', 4.0, 40], ['Peers', 3.5, 25], ['Subordinates', 4.5, 20], ['Self', 4.8, 5], ['Customers', 3.8, 10]];
  /** Paired comparisons needed to rank n employees. */
  const pairs = n => n * (n - 1) / 2;
  /** MBO / balanced scorecard: achievement % per objective (capped at 120 %), weighted. */
  const mbo = objs => r2(objs.reduce((s, [w, target, actual]) => s + w * Math.min(1.2, actual / target), 0) / objs.reduce((s, o) => s + o[0], 0) * 100);
  const OBJS = [[30, 100, 110], [30, 20, 15], [20, 4, 4], [20, 3, 2]];
  const RATER_ERRORS = [['Halo / horns', 'One trait colours the whole rating'], ['Leniency / strictness', 'Everyone rated too high or too low'], ['Central tendency', 'Everyone rated in the middle'], ['Recency', 'Recent events weigh too much'], ['Primacy', 'Early events weigh too much'], ['Contrast', 'Judged against the previous person, not the standard']];

  /* ---------- HR development ---------- */
  /** Phillips ROI % = (benefits − costs)/costs × 100; benefit–cost ratio. */
  const roi = (benefits, costs) => ({ net: benefits - costs, roi: r2((benefits - costs) / costs * 100), bcr: r2(benefits / costs) });
  const TRAIN_COSTS = [['Design', 150000], ['Trainer fees', 300000], ['Materials', 50000], ['Trainee time', 400000], ['Venue', 100000]];
  /** Learning gain: mean post − mean pre, and normalised gain (post − pre)/(max − pre). */
  const gain = (pre, post, max = 100) => { const a = pre.reduce((s, v) => s + v, 0) / pre.length, b = post.reduce((s, v) => s + v, 0) / post.length; return { pre: r2(a), post: r2(b), gain: r2(b - a), norm: r2((b - a) / (max - a)) }; };
  const PRE = [45, 52, 60, 38, 55], POST = [70, 75, 82, 61, 77];
  const KIRK = [['Reaction', 'Did they enjoy it?', 'Surveys, focus groups'], ['Learning', 'Did knowledge transfer?', 'Tests, observation'], ['Behaviour', 'Do they work differently?', 'Observation, KPIs, work review'], ['Results', 'Did performance improve?', 'Business and HRD metrics']];
  const ADDIE = ['Analyse needs', 'Design', 'Develop', 'Implement', 'Evaluate'];

  /* ---------- Reward management ---------- */
  /** Allocate a pool by equality, equity (∝ contribution) or need (∝ need score). */
  function allocate(pool, people, rule) { const key = rule === 'equality' ? people.map(() => 1) : rule === 'equity' ? people.map(p => p[1]) : people.map(p => p[2]); const t = key.reduce((s, v) => s + v, 0); return people.map((p, i) => Math.round(pool * key[i] / t)); }
  const STAFF = [['Asha', 50, 1], ['Ben', 30, 3], ['Chen', 20, 2]];
  /** Adams equity: outcome/input ratios of a person and a referent. */
  const equity = (o1, i1, o2, i2) => { const a = o1 / i1, b = o2 / i2; return { self: r4(a), other: r4(b), state: Math.abs(a - b) < 1e-9 ? 'equity' : a < b ? 'under-reward' : 'over-reward' }; };
  const TOTAL = [['Base pay', 'transactional', 'individual'], ['Contingent pay, bonuses', 'transactional', 'individual'], ['Benefits: pension, health, holidays', 'transactional', 'communal'], ['Learning and development', 'relational', 'individual'], ['Work environment, leadership, recognition', 'relational', 'communal']];
  const MASLOW = [['Physiological', 'base pay'], ['Safety', 'job security, pension, health cover'], ['Belonging', 'team events, inclusion'], ['Esteem', 'recognition, titles, awards'], ['Self-actualisation', 'challenging work, development']];

  /* ---------- Health and safety ---------- */
  /** Risk = likelihood × severity on 1–5 scales, banded. */
  const risk = (l, s) => { const v = l * s; return { score: v, band: v >= 15 ? 'high' : v >= 8 ? 'medium' : 'low' }; };
  const HAZARDS = [['Forklift loading', 3, 5], ['Wet floor in canteen', 4, 2], ['Unguarded press', 2, 5], ['Screen work posture', 4, 1], ['Chemical storage', 2, 4]];
  /** Lost-time injury frequency rate and severity rate per 1 000 000 hours worked. */
  const injuryRates = (injuries, daysLost, hours) => ({ ltifr: r2(injuries * 1e6 / hours), severity: r2(daysLost * 1e6 / hours), avgDays: r2(daysLost / injuries) });
  const hours = (employees, hPerWeek, weeks) => employees * hPerWeek * weeks;
  const CONTROLS = ['Eliminate', 'Substitute', 'Engineering controls', 'Administrative controls', 'Personal protective equipment'];

  /* ---------- Industrial relations ---------- */
  const PARTIES = [['Internal', 'managers, employees, representatives, trade unions, staff associations, works councils'], ['External', 'employer organisations, regulatory bodies, the state']];
  const DISPUTE_TYPES = [['Interest', 'terms of a new agreement (pay, hours)'], ['Unfair labour practice', 'victimisation, anti-union action'], ['Grievance / rights', 'interpreting an existing agreement'], ['Recognition', 'whether a union is recognised']];
  const SETTLE = [['Collective agreement', 'parties agree directly', 'voluntary'], ['Conciliation', 'third party helps them agree', 'informal'], ['Arbitration', 'neutral arbitrator decides', 'formal'], ['Adjudication', 'industrial court orders a settlement', 'legal']];
  /** Man-days lost to a strike. */
  const manDays = (workers, days) => workers * days;
  /** Earliest lawful strike date in an essential industry: 21 days after written notice. */
  const strikeDate = (noticeDay) => noticeDay + 21;

  /* ---------- Sri Lankan employment law ---------- */
  /** EPF (employee 8 %, employer 12 %) and ETF (employer 3 %) on total earnings. */
  const contrib = earn => ({ epfEe: r2(earn * 0.08), epfEr: r2(earn * 0.12), epf: r2(earn * 0.20), etf: r2(earn * 0.03), takeHome: r2(earn * 0.92), cost: r2(earn * 1.15) });
  /** EPF balance after y years of monthly contributions (20 % of earnings) with interest r credited annually on the 31 December balance. */
  function epfBalance(earn, years, r = 0.025) { let b = 0; for (let y = 0; y < years; y++) { b += earn * 0.20 * 12; b *= 1 + r; } return Math.round(b); }
  /** Gratuity (≥ 5 completed years): monthly-rated → half a month's last salary per year; daily-rated → 14 days' wage per year. */
  const gratuity = (years, salary, monthly = true) => years < 5 ? 0 : monthly ? r2(salary / 2 * years) : r2(14 * salary * years);
  /** Surcharge on late gratuity by months overdue. */
  const surcharge = m => m <= 1 ? 0.10 : m <= 3 ? 0.15 : m <= 6 ? 0.20 : m <= 12 ? 0.25 : 0.30;
  /** Shop and Office Employees Act: normal hours ≤ 8 a day and ≤ 45 a week. */
  const hoursOk = days => ({ maxDay: Math.max(...days), week: days.reduce((s, v) => s + v, 0), ok: Math.max(...days) <= 8 && days.reduce((s, v) => s + v, 0) <= 45 });

  VCS.hrm = { OBJECTIVES, KSAO, PRACTICES, commitment, ULRICH,
    demand, markov, GRADES, HEADS, TRANS, gaps, mps,
    pyramid, STAGES, RATES, costPerHire, selectionRatio, weighted, CRITERIA, CWEIGHT, CANDS, METHODS,
    rater, RATERS, deg360, SOURCES, pairs, mbo, OBJS, RATER_ERRORS,
    roi, TRAIN_COSTS, gain, PRE, POST, KIRK, ADDIE,
    allocate, STAFF, equity, TOTAL, MASLOW,
    risk, HAZARDS, injuryRates, hours, CONTROLS,
    PARTIES, DISPUTE_TYPES, SETTLE, manDays, strikeDate,
    contrib, epfBalance, gratuity, surcharge, hoursOk };
})();

/* Quality engineering: the RIPR fault model on a faulty zero counter, coverage levels and subsumption, graph coverage (simple and prime
   paths, edge pairs, round trips, touring with sidetrips and detours), data-flow du-paths, sequencing constraints, and mutation analysis
   with strong and weak killing, all computed rather than tabulated. */
(function () {
  const VCS = window.VCS;
  const r4 = v => Math.round(v * 1e4) / 1e4;
  /* ---------- Foundations: fault, error, failure ---------- */
  /** Counts zeros correctly and with the classic off-by-one fault (loop starts at 1), reporting the RIPR conditions. */
  function numZero(arr) {
    let good = 0, bad = 0;
    for (let i = 0; i < arr.length; i++) if (arr[i] === 0) good++;
    for (let i = 1; i < arr.length; i++) if (arr[i] === 0) bad++;
    const propagate = good !== bad;
    return { expected: good, actual: bad, reach: true, infect: true, propagate, reveal: propagate, failure: propagate };
  }
  const MATURITY = [['Level 0', 'Testing is the same as debugging'], ['Level 1', 'Testing shows the software works'], ['Level 2', 'Testing shows the software does not work'], ['Level 3', 'Testing reduces the risk of using the software'], ['Level 4', 'Testing is a mental discipline that raises quality']];
  /** Number of possible inputs for k parameters of b bits each. */
  const inputSpace = (k, b) => Math.pow(2, k * b);

  /* ---------- Coverage criteria ---------- */
  const FLAVOURS = ['Lemon', 'Pistachio', 'Cantaloupe', 'Pear', 'Tangerine', 'Apricot'];
  const COLOUR = { Lemon: 'Yellow', Pistachio: 'Green', Cantaloupe: 'Orange', Pear: 'White', Tangerine: 'Orange', Apricot: 'Yellow' };
  /** Coverage level of a test set (array of items) against test requirements, with a mapping from item to requirement. */
  function coverage(tests, trs, map = x => x) { const hit = new Set(tests.map(map)); const met = trs.filter(t => hit.has(t)); return { met, missing: trs.filter(t => !hit.has(t)), level: r4(met.length / trs.length), satisfied: met.length === trs.length }; }
  const colours = () => [...new Set(FLAVOURS.map(f => COLOUR[f]))];

  /* ---------- Graph coverage ---------- */
  const succ = (E, n) => E.filter(e => e[0] === n).map(e => e[1]);
  /** All simple paths: no node repeats, except a cycle may return to its first node (and then stops). */
  function simplePaths(N, E) {
    const out = [], q = N.map(n => [n]);
    while (q.length) { const p = q.shift(); out.push(p); const last = p[p.length - 1]; if (p.length > 1 && last === p[0]) continue; for (const m of succ(E, last)) { if (!p.includes(m) || (m === p[0])) q.push([...p, m]); } }
    return out;
  }
  const isSub = (q, p) => { if (q.length > p.length) return false; for (let i = 0; i + q.length <= p.length; i++) { let ok = true; for (let j = 0; j < q.length; j++) if (p[i + j] !== q[j]) { ok = false; break; } if (ok) return true; } return false; };
  /** Prime paths: simple paths that are not a proper subpath of any other simple path. */
  function primePaths(N, E) { const sp = simplePaths(N, E); return sp.filter(p => !sp.some(o => o.length > p.length && isSub(p, o))).sort((a, b) => b.length - a.length || a.join().localeCompare(b.join())); }
  const roundTrips = (N, E) => primePaths(N, E).filter(p => p.length > 1 && p[0] === p[p.length - 1]);
  /** Edge-pair test requirements: every path of length 2; a graph with no such path falls back to its edges ("length up to 2"). */
  function edgePairs(E) { const out = []; for (const [a, b] of E) for (const c of succ(E, b)) out.push([a, b, c]); return out.length ? out : E.map(e => e.slice()); }
  const edgesOf = p => p.slice(1).map((v, i) => [p[i], v]);
  /** Does test path p tour q directly, with sidetrips (edges of q in order), or with detours (nodes of q in order)? */
  function tours(p, q) {
    const direct = isSub(q, p);
    const seq = (xs, ys, eqf) => { let k = 0; for (const y of ys) if (k < xs.length && eqf(xs[k], y)) k++; return k === xs.length; };
    const side = seq(edgesOf(q), edgesOf(p), (a, b) => a[0] === b[0] && a[1] === b[1]);
    const det = seq(q, p, (a, b) => a === b);
    return { direct, sidetrip: side, detour: det };
  }
  /** Fraction of requirements toured directly by a set of test paths. */
  const graphCoverage = (paths, trs) => { const met = trs.filter(t => paths.some(p => isSub(t, p))); return { met: met.length, total: trs.length, level: r4(met.length / trs.length), missing: trs.filter(t => !met.includes(t)) }; };
  const G7 = { N: [1, 2, 3, 4, 5, 6, 7], E: [[1, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 7], [5, 7], [5, 6], [6, 5]], init: [1], fin: [7] };
  const GIDX = { N: [1, 2, 3, 4, 5], E: [[1, 2], [2, 3], [3, 2], [3, 4], [2, 5]], init: [1], fin: [4, 5] };
  const GEX = { N: [1, 2, 3, 4, 5, 6, 7], E: [[1, 2], [1, 7], [2, 3], [2, 4], [3, 2], [4, 5], [4, 6], [5, 6], [6, 1]], init: [1], fin: [7] };

  /* ---------- Data flow ---------- */
  /** du-paths for v: simple paths from a def of v to a use of v, def-clear on interior nodes. */
  function duPaths(N, E, def, use, v) {
    const D = N.filter(n => (def[n] || []).includes(v)), U = new Set(N.filter(n => (use[n] || []).includes(v))), out = [];
    for (const d of D) {
      const st = [[d]];
      while (st.length) { const p = st.pop(); const last = p[p.length - 1]; if (p.length > 1 && U.has(last)) out.push(p); if (p.length > 1 && (last === d || (def[last] || []).includes(v))) continue; for (const m of succ(E, last)) if (!p.includes(m) || m === d) st.push([...p, m]); }
    }
    return out.sort((a, b) => a[0] - b[0] || a[a.length - 1] - b[b.length - 1] || a.length - b.length || a.join().localeCompare(b.join()));
  }
  /** Test-requirement counts for all-defs (one per def), all-uses (one per def–use pair) and all-du-paths (every du-path). */
  function dfCriteria(paths) { const defs = new Set(paths.map(p => p[0])), pairs = new Set(paths.map(p => p[0] + '>' + p[p.length - 1])); return { adc: defs.size, auc: pairs.size, adupc: paths.length, pairs: [...pairs] }; }
  const DFX = { N: [1, 2, 3, 4, 5, 6], E: [[1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [4, 6]], def: { 1: ['X'], 5: ['Z'], 6: ['Z'] }, use: { 5: ['X'], 6: ['X'] } };
  const DFL = { N: [1, 2, 3, 4, 5, 6], E: [[1, 2], [2, 3], [2, 6], [3, 4], [3, 5], [4, 5], [5, 2]], def: { 1: ['i', 's'], 4: ['s'], 5: ['i'] }, use: { 2: ['i'], 3: ['i'], 4: ['i', 's'], 5: ['i'], 6: ['s'] } };
  const SUBSUME = [['Complete path', 'Prime path'], ['Complete path', 'All-du-paths'], ['All-du-paths', 'All-uses'], ['All-uses', 'All-defs'], ['All-uses', 'Edge'], ['Prime path', 'Edge-pair'], ['Prime path', 'Complete round trip'], ['Complete round trip', 'Simple round trip'], ['Edge-pair', 'Edge'], ['Edge', 'Node']];

  /* ---------- Design and specification ---------- */
  /** FileADT sequencing constraints checked over a sequence of calls. */
  function seqCheck(ops) {
    const v = new Set(); let opened = false, closed = false, wroteSinceOpen = false;
    ops.forEach(o => {
      if (o === 'open') { opened = true; closed = false; wroteSinceOpen = false; }
      else if (o === 'write') { if (!opened && !closed) v.add(1); if (closed) v.add(3); wroteSinceOpen = true; }
      else if (o === 'close') { if (!opened) v.add(2); if (!wroteSinceOpen) v.add(4); closed = true; opened = false; }
    });
    return [...v].sort();
  }
  const SEQ_RULES = ['open before every write', 'open before every close', 'no write after close without a new open', 'a write before every close'];
  const ATM = { N: [1, 2, 3, 4, 5, 6, 7, 8], E: [[1, 2], [2, 3], [3, 2], [3, 4], [3, 8], [4, 5], [5, 6], [5, 4], [6, 7], [7, 8]], names: ['Insert card', 'Enter PIN', 'Check PIN', 'Choose amount', 'Check balance', 'Dispense cash', 'Print receipt', 'Eject card'] };
  /** Complete start-to-end paths with every loop taken at most k times (scenario count). */
  function scenarios(G, s, t, k = 0) { const out = []; const go = (p, cnt) => { const l = p[p.length - 1]; if (l === t) { out.push(p); return; } for (const m of succ(G.E, l)) { const key = l + '>' + m, c = cnt[key] || 0, back = p.includes(m); if (back && c >= k) continue; go([...p, m], back ? { ...cnt, [key]: c + 1 } : cnt); } }; go([s], {}); return out; }

  /* ---------- Syntax and mutation ---------- */
  const minOrig = (A, B) => { let m = A; if (B < A) m = B; return m; };
  /** Mutants of min(A, B): each has a program and an infection test (state differs right after the mutated statement). */
  const MUTANTS = [
    { id: 'Δ1', op: 'SVR', code: 'minVal = B;  // was A', run: (A, B) => { let m = B; if (B < A) m = B; return m; }, infect: (A, B) => A !== B },
    { id: 'Δ2', op: 'ROR', code: 'if (B > A)  // was <', run: (A, B) => { let m = A; if (B > A) m = B; return m; }, infect: (A, B) => (B < A) !== (B > A) },
    { id: 'Δ3', op: 'SVR', code: 'if (B < minVal)  // was A', run: (A, B) => { let m = A; if (B < m) m = B; return m; }, infect: () => false, equivalent: true },
    { id: 'Δ4', op: 'SVR', code: 'minVal = A;  // was B, in the branch', run: (A, B) => { let m = A; if (B < A) m = A; return m; }, infect: (A, B) => B < A },
    { id: 'Δ5', op: 'SVR', code: 'return A;  // was minVal', run: (A) => A, infect: (A, B) => B < A },
    { id: 'Δ6', op: 'ABS', code: 'minVal = failOnZero(B);', run: (A, B) => { let m = A; if (B < A) { if (B === 0) return 'crash'; m = B; } return m; }, infect: (A, B) => B < A && B === 0 }
  ];
  const MTESTS = [[5, 3], [3, 5], [4, 4], [2, 0]];
  /** Mutation analysis: which mutants each test strongly and weakly kills, and the mutation score killed / (total − equivalent). */
  function mutate(tests) {
    const rows = MUTANTS.map(m => { const strong = tests.filter(([a, b]) => m.run(a, b) !== minOrig(a, b)), weak = tests.filter(([a, b]) => m.infect(a, b)); return { id: m.id, op: m.op, equivalent: !!m.equivalent, strong: strong.length > 0, weak: weak.length > 0, by: strong.map(t => t.join(',')) }; });
    const nonEq = rows.filter(r => !r.equivalent), killed = nonEq.filter(r => r.strong).length;
    return { rows, killed, live: nonEq.length - killed, equivalent: rows.length - nonEq.length, score: r4(killed / nonEq.length) };
  }
  const OPERATORS = [['ABS', 'Absolute value insertion'], ['AOR', 'Arithmetic operator replacement'], ['ROR', 'Relational operator replacement'], ['COR', 'Conditional operator replacement'], ['SOR', 'Shift operator replacement'], ['LOR', 'Logical operator replacement'], ['ASR', 'Assignment operator replacement'], ['UOI', 'Unary operator insertion'], ['UOD', 'Unary operator deletion'], ['SVR', 'Scalar variable replacement'], ['BSR', 'Bomb statement replacement']];
  /** A tiny grammar: terminals, productions, and every string derivable within a depth bound. */
  const GRAMMAR = { expr: [['term'], ['term', '+', 'expr']], term: [['num'], ['(', 'expr', ')']], num: [['1'], ['2']] };
  function grammarStats(G) { const nts = Object.keys(G), terms = new Set(); let prods = 0; nts.forEach(n => G[n].forEach(rhs => { prods++; rhs.forEach(s => { if (!G[s]) terms.add(s); }); })); return { terminals: [...terms].sort(), productions: prods, nonterminals: nts.length }; }
  function derive(G, sym, depth) { if (!G[sym]) return [sym]; if (depth === 0) return []; const out = new Set(); for (const rhs of G[sym]) { let acc = ['']; for (const s of rhs) { const sub = derive(G, s, depth - 1); const nx = []; for (const a of acc) for (const b of sub) nx.push(a + b); acc = nx; if (!acc.length) break; } acc.forEach(x => out.add(x)); } return [...out].sort((a, b) => a.length - b.length || a.localeCompare(b)); }

  VCS.qe = { numZero, MATURITY, inputSpace,
    FLAVOURS, COLOUR, coverage, colours,
    simplePaths, primePaths, roundTrips, edgePairs, tours, graphCoverage, isSub, G7, GIDX, GEX,
    duPaths, dfCriteria, DFX, DFL, SUBSUME,
    seqCheck, SEQ_RULES, ATM, scenarios,
    minOrig, MUTANTS, MTESTS, mutate, OPERATORS, GRAMMAR, grammarStats, derive };
})();


/* Compiler back end: a DFA scanner for a(b|cd)* run table-driven and hard-coded, right-linear grammars from automata, constraint
   analysis with a declaration table, an abstract stack machine with an interpreter, a Tiny compiler whose code generator follows
   an attribute grammar (code, next, top), and safe-optimisation checks (aliasing, side effects, constant folding, CSE, dead code). */
(function () {
  const VCS = window.VCS;
  /* ---------- Scanning: a(b|cd)* ---------- */
  const DFA = { states: [0, 1, 2], start: 0, accept: [1], delta: { 0: { a: 1 }, 1: { b: 1, c: 2 }, 2: { d: 1 } }, sigma: ['a', 'b', 'c', 'd'] };
  /** Table-driven scan: look up delta[state][ch]; a missing entry means the dead state. */
  function scanTable(s, D = DFA) { let q = D.start; const trace = [q]; for (const ch of s) { const nx = (D.delta[q] || {})[ch]; if (nx === undefined) { trace.push('dead'); return { ok: false, trace, stop: trace.length - 1 }; } q = nx; trace.push(q); } return { ok: D.accept.includes(q), trace, stop: -1 }; }
  /** Hard-coded scan: the same automaton written as control flow (labels instead of a table). */
  function scanHard(s) {
    let i = 0; const trace = ['S0'], next = () => s[i++];
    if (next() !== 'a') { trace.push('error'); return { ok: false, trace }; }
    trace.push('S1');
    for (;;) { if (i === s.length) return { ok: true, trace }; const ch = next(); if (ch === 'b') { trace.push('S1'); continue; } if (ch === 'c') { trace.push('S2'); if (next() === 'd') { trace.push('S1'); continue; } trace.push('error'); return { ok: false, trace }; } trace.push('error'); return { ok: false, trace }; }
  }
  /** Right-linear grammar from a DFA: p –x→ q gives P → x Q; accepting p gives P → ε. */
  function rightLinear(D = DFA) { const N = q => ['S', 'A', 'B', 'C'][q]; const out = []; D.states.forEach(q => { Object.entries(D.delta[q] || {}).forEach(([x, r]) => out.push([N(q), x + ' ' + N(r)])); if (D.accept.includes(q)) out.push([N(q), 'ε']); }); return out; }
  /** Count strings over the alphabet of length ≤ L accepted by the DFA. */
  function countAccepted(L, D = DFA) { let cur = { [D.start]: 1 }, total = 0; for (let k = 0; k <= L; k++) { total += Object.entries(cur).filter(([q]) => D.accept.includes(+q)).reduce((s, [, c]) => s + c, 0); const nx = {}; Object.entries(cur).forEach(([q, c]) => D.sigma.forEach(x => { const r = (D.delta[q] || {})[x]; if (r !== undefined) nx[r] = (nx[r] || 0) + c; })); cur = nx; } return total; }

  /* ---------- Constraint analysis ---------- */
  /** Pascal-like program: declarations then statements; returns the declaration table, the steps taken and any errors. */
  function constrain(prog) {
    const table = [], steps = [], errors = [], find = n => table.find(e => e.name === n);
    const enter = (name, kind, type) => { if (find(name)) { errors.push(`'${name}' declared twice`); steps.push(`enter ${name}: duplicate!`); return; } table.push({ name, kind, type }); steps.push(`enter ${name} (${kind}${type ? ', ' + type : ''})`); };
    const typeOf = e => { if (typeof e === 'number') return 'integer'; if (typeof e === 'string' && e.startsWith('"')) return 'string'; const d = find(e); if (!d) { errors.push(`'${e}' used but not declared`); steps.push(`lookup ${e}: not found`); return 'error'; } steps.push(`lookup ${e}: ${d.kind}, ${d.type}`); return d.type; };
    steps.push('open scope'); enter(prog.name, 'program'); prog.files.forEach(f => enter(f, 'file')); prog.vars.forEach(([n, t]) => enter(n, 'variable', t));
    prog.body.forEach(st => {
      if (st.op === 'for') { const tv = typeOf(st.v); if (tv !== 'integer' && tv !== 'error') errors.push(`loop variable '${st.v}' must be integer`); [st.from, st.to].forEach(e => { const t = typeOf(e); if (t !== 'integer' && t !== 'error') { errors.push(`for bound ${e} must be integer, got ${t}`); steps.push(`check bound ${e}: ${t} ✗`); } else if (t === 'integer') steps.push(`check bound ${e}: integer ✓`); }); st.body.forEach(b => { if (b.op === 'writeln') typeOf(b.arg); }); }
      if (st.op === 'assign') { const tl = typeOf(st.v), tr = typeOf(st.e); if (tl !== 'error' && tr !== 'error' && tl !== tr) errors.push(`cannot assign ${tr} to ${tl} '${st.v}'`); }
    });
    steps.push('close scope');
    return { table, steps, errors };
  }
  const PROGS = [
    { label: 'correct', name: 'Two', files: ['file'], vars: [['n', 'integer']], body: [{ op: 'for', v: 'n', from: 1, to: 3, body: [{ op: 'writeln', arg: 'n' }] }] },
    { label: 'undeclared variable', name: 'Two', files: ['file'], vars: [['n', 'integer']], body: [{ op: 'for', v: 'n', from: 1, to: 3, body: [{ op: 'writeln', arg: 'm' }] }] },
    { label: 'duplicate declaration', name: 'Two', files: ['file'], vars: [['n', 'integer'], ['n', 'integer']], body: [{ op: 'for', v: 'n', from: 1, to: 3, body: [{ op: 'writeln', arg: 'n' }] }] },
    { label: 'type mismatch', name: 'Two', files: ['file'], vars: [['n', 'integer']], body: [{ op: 'for', v: 'n', from: '"a"', to: 3, body: [{ op: 'writeln', arg: 'n' }] }] }
  ];

  /* ---------- Abstract stack machine ---------- */
  /** Run 1-indexed code; variables live in stack cells addressed by save/load. Booleans are 1/0. */
  function runSM(code, input = [], maxSteps = 500) {
    const st = [null], out = [], trace = []; let top = 0, pc = 1, inp = 0, steps = 0;
    while (steps++ < maxSteps) {
      const [op, n] = code[pc - 1] || ['stop']; let jump = null, t;
      switch (op) {
        case 'save': st[n] = st[top--]; break; case 'load': st[++top] = st[n]; break; case 'negate': st[top] = -st[top]; break; case 'not': st[top] = st[top] ? 0 : 1; break;
        case 'add': t = st[top--]; st[top] = st[top] + t; break; case 'subtract': t = st[top--]; st[top] = st[top] - t; break;
        case 'equal': t = st[top--]; st[top] = st[top] === t ? 1 : 0; break; case 'lessequal': t = st[top--]; st[top] = st[top] <= t ? 1 : 0; break;
        case 'read': st[++top] = input[inp++] ?? 0; break; case 'print': out.push(st[top--]); break; case 'lit': st[++top] = n; break;
        case 'goto': jump = n; break; case 'iffalse': if (st[top--] === 0) jump = n; break; case 'iftrue': if (st[top--] === 1) jump = n; break;
      }
      trace.push({ pc, op: n === undefined ? op : op + ' ' + n, stack: st.slice(1, top + 1), out: out.slice() });
      if (op === 'stop') break;
      pc = jump ?? pc + 1;
    }
    return { out, trace, steps: trace.length };
  }
  /** Hand-derived code for: var n integer; for n = 1 to N do writeln(n). n lives in stack[1]. */
  const forLoop = (N = 3) => [['lit', 0], ['lit', 1], ['save', 1], ['load', 1], ['lit', N], ['lessequal'], ['iffalse', 15], ['load', 1], ['print'], ['load', 1], ['lit', 1], ['add'], ['save', 1], ['goto', 4], ['stop']];
  const FOR_NOTES = ['allocate n', 'push 1', 'n := 1', 'push n', 'push limit', 'n ≤ limit?', 'exit if false', 'push n', 'writeln', 'push n', 'push 1', 'n + 1', 'n := n + 1', 'loop back', 'halt'];

  /* ---------- Tiny: parser + attribute-grammar code generator ---------- */
  function tinyLex(src) { return src.match(/:=|<=|[A-Za-z_]\w*|\d+|[-+=;:.()]/g) || []; }
  /** Parse Tiny into trees <op kids…>; integers and identifiers are leaves. */
  function tinyParse(src) {
    const tk = tinyLex(src); let i = 0; const peek = () => tk[i], eat = x => { if (x && tk[i] !== x) throw new Error(`expected ${x} at ${tk[i]}`); return tk[i++]; };
    const name = () => ({ op: 'id', v: eat() });
    function factor() { const t = peek(); if (t === '-') { eat(); return { op: '-', kids: [factor()] }; } if (t === 'not') { eat(); return { op: 'not', kids: [factor()] }; } if (t === 'read') { eat(); return { op: 'read', kids: [] }; } if (t === '(') { eat('('); const e = exp(); eat(')'); return e; } if (/^\d+$/.test(t)) { eat(); return { op: 'int', v: +t }; } return name(); }
    function term() { let l = factor(); while (peek() === '+' || peek() === '-') { const o = eat(); l = { op: o === '+' ? '+' : 'sub', kids: [l, factor()] }; } return l; }
    function exp() { const l = term(); if (peek() === '=') { eat('='); return { op: '=', kids: [l, term()] }; } return l; }
    function stmt() { const t = peek(); if (t === 'assign') { eat(); const n = name(); eat(':='); return { op: 'assign', kids: [n, exp()] }; } if (t === 'output') { eat(); return { op: 'output', kids: [exp()] }; } if (t === 'while') { eat(); const c = exp(); eat('do'); const b = stmts('od'); eat('od'); return { op: 'while', kids: [c, b] }; } if (t === 'repeat') { eat(); const b = stmts('until'); eat('until'); return { op: 'repeat', kids: [b, exp()] }; } throw new Error('bad statement ' + t); }
    function stmts(end) { const L = [stmt()]; while (peek() === ';') { eat(';'); if (peek() === end) break; L.push(stmt()); } return L.length === 1 ? L[0] : { op: ';', kids: L }; }
    eat('program'); const n1 = name(); eat(':'); const body = stmts('end'); eat('end'); const n2 = name(); eat('.');
    return { op: 'program', kids: [n1, body, n2] };
  }
  /** Evaluate code/next/top over the tree exactly as the attribute grammar says; returns the code file and per-node attributes. */
  function tinyGen(tree) {
    const code = [], sym = {}, attrs = [], err = [];
    const gen = (op, n) => { code.push(n === undefined ? [op] : [op, n]); return code.length; };
    const lookup = x => sym[x] || 0;
    let id = 0;
    function ev(t, next, top) {
      const me = { id: id++, op: t.op, label: t.op === 'int' ? String(t.v) : t.op === 'id' ? t.v : t.op, nextIn: next, topIn: top, lines: [] };
      attrs.push(me); let r;
      const emit = (op, n) => { me.lines.push(gen(op, n)); };
      switch (t.op) {
        case 'int': emit('lit', t.v); r = [next + 1, top + 1]; break;
        case 'id': { const a = lookup(t.v); if (!a) err.push(`'${t.v}' used before assignment`); emit('load', a); r = [next + 1, top + 1]; break; }
        case 'read': emit('read'); r = [next + 1, top + 1]; break;
        case '-': { const [n1, t1] = ev(t.kids[0], next, top); emit('negate'); r = [n1 + 1, t1]; break; }
        case 'not': { const [n1, t1] = ev(t.kids[0], next, top); emit('not'); r = [n1 + 1, t1]; break; }
        case '+': case 'sub': case '=': { const [n1, t1] = ev(t.kids[0], next, top), [n2, t2] = ev(t.kids[1], n1, t1); emit(t.op === '+' ? 'add' : t.op === 'sub' ? 'subtract' : 'equal'); r = [n2 + 1, t2 - 1]; break; }
        case 'output': { const [n1, t1] = ev(t.kids[0], next, top); emit('print'); r = [n1 + 1, t1 - 1]; break; }
        case 'assign': { const x = t.kids[0].v, [n2, t2] = ev(t.kids[1], next, top); if (lookup(x) === 0) { sym[x] = t2; me.note = `enter ${x} at ${t2}`; r = [n2, t2]; } else { emit('save', lookup(x)); r = [n2 + 1, t2 - 1]; } break; }
        case 'while': { const [n1, t1] = ev(t.kids[0], next, top); const k = gen('iffalse', 0); me.lines.push(k); const [n2, t2] = ev(t.kids[1], n1 + 1, t1 - 1); emit('goto', next); code[k - 1][1] = n2 + 1; r = [n2 + 1, t2]; break; }
        case 'repeat': { const [n1, t1] = ev(t.kids[0], next, top), [n2, t2] = ev(t.kids[1], n1, t1); emit('iffalse', next); r = [n2 + 1, t2 - 1]; break; }
        case ';': { let n = next, tp = top; for (const k of t.kids) [n, tp] = ev(k, n, tp); r = [n, tp]; break; }
        case 'program': { const [n2, t2] = ev(t.kids[1], 1, 0); emit('stop'); r = [n2 + 1, t2]; break; }
      }
      me.nextOut = r[0]; me.topOut = r[1]; return r;
    }
    ev(tree, 1, 0);
    return { code, attrs, sym, errors: err };
  }
  const TINY_LOOP = 'program loop: assign j := 1; repeat output j; assign j := j + 2 until j = 7 end loop.';

  /* ---------- Safe optimisation ---------- */
  /** *xp += *yp; *xp += *yp  vs  *xp += 2 * *yp — differs when xp and yp alias. */
  function aliasCheck(x, y, alias) { const m1 = alias ? { a: x } : { a: x, b: y }, m2 = alias ? { a: x } : { a: x, b: y }, Y = alias ? 'a' : 'b'; m1.a += m1[Y]; m1.a += m1[Y]; m2.a += 2 * m2[Y]; return { original: m1.a, optimised: m2.a, safe: m1.a === m2.a }; }
  /** f() + f() vs 2 * f() for an f with a side effect (a call counter). */
  function sideEffect(start) { let c = start; const f = () => ++c; const o = f() + f(); c = start; const p = 2 * f(); return { original: o, optimised: p, safe: o === p }; }
  /** Local optimiser over three-address code: constant folding/propagation, common subexpressions, copy propagation, dead code. */
  function optimise(tac, liveOut) {
    const passes = [{ name: 'original', code: tac.map(i => i.slice()) }];
    const isNum = v => typeof v === 'number', ev2 = (o, a, b) => o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : Math.trunc(a / b);
    let c = tac.map(i => i.slice()), konst = {};
    c = c.map(([d, a, o, b]) => { a = konst[a] ?? a; b = konst[b] ?? b; if (o && isNum(a) && isNum(b)) { const v = ev2(o, a, b); konst[d] = v; return [d, v]; } if (!o && isNum(a)) konst[d] = a; return o ? [d, a, o, b] : [d, a]; });
    passes.push({ name: 'constant folding + propagation', code: c.map(i => i.slice()) });
    const seen = {}; c = c.map(([d, a, o, b]) => { if (!o) return [d, a]; const key = a + o + b, key2 = (o === '+' || o === '*') ? b + o + a : null; if (seen[key] || (key2 && seen[key2])) return [d, seen[key] || seen[key2]]; seen[key] = d; return [d, a, o, b]; });
    passes.push({ name: 'common subexpressions', code: c.map(i => i.slice()) });
    const copy = {}; c = c.map(([d, a, o, b]) => { a = copy[a] ?? a; b = copy[b] ?? b; if (!o && typeof a === 'string') copy[d] = a; return o ? [d, a, o, b] : [d, a]; });
    passes.push({ name: 'copy propagation', code: c.map(i => i.slice()) });
    const live = new Set(liveOut), keep = []; for (let k = c.length - 1; k >= 0; k--) { const [d, a, o, b] = c[k]; if (live.has(d)) { keep.unshift(c[k]); live.delete(d); [a, b].forEach(v => { if (typeof v === 'string') live.add(v); }); } }
    passes.push({ name: 'dead-code elimination', code: keep });
    return passes;
  }
  const TAC = [['t1', 4, '*', 2], ['a', 't1'], ['t2', 'b', '+', 'c'], ['t3', 'c', '+', 'b'], ['t4', 't3', '*', 'a'], ['t5', 't2', '-', 'a'], ['x', 't4'], ['y', 't5'], ['z', 'a', '*', 0]];
  /** Loop-invariant code motion: operations executed for n iterations of a body with k instructions, inv of them invariant. */
  const licm = (n, k, inv) => ({ before: n * k, after: inv + n * (k - inv), saved: (n - 1) * inv });

  VCS.cd = { DFA, scanTable, scanHard, rightLinear, countAccepted, constrain, PROGS, runSM, forLoop, FOR_NOTES, tinyLex, tinyParse, tinyGen, TINY_LOOP, aliasCheck, sideEffect, optimise, TAC, licm };
})();


/* Computer networks: OSI encapsulation along end-to-end paths, CRC long division and frame stuffing, stop-and-wait / Go-Back-N /
   selective-repeat ARQ, CSMA/CD binary exponential back-off, IPv4 CIDR/VLSM planning, IPv6 compression and EUI-64, distance-vector
   and link-state routing, BGP path-vector policy, TCP Reno congestion control and RTT estimation, and wireless technology choice. */
(function () {
  const VCS = window.VCS;
  /* ---------- Layers ---------- */
  const OSI = ['Physical', 'Data link', 'Network', 'Transport', 'Session', 'Presentation', 'Application'];
  const PDU = ['bits', 'frame', 'packet', 'segment', 'data', 'data', 'data'];
  /** End-to-end paths: each node lists the highest OSI layer (1-based) it processes. */
  const PATHS = {
    home: { label: 'home ADSL, NAT at the ISP router', nodes: [['laptop', 7], ['Wi-Fi/ADSL router', 2], ['DSLAM', 2], ['ISP router (NAT)', 4], ['core router', 3], ['web server', 7]] },
    office: { label: 'office Wi-Fi → core switch → ISP router', nodes: [['laptop', 7], ['access point', 2], ['core switch', 2], ['firewall/router', 4], ['ISP router', 3], ['web server', 7]] },
    mobile: { label: 'smartphone over 4G', nodes: [['phone', 7], ['eNodeB', 2], ['S/P-gateway', 3], ['ISP router', 3], ['web server', 7]] }
  };
  /** Headers added on the way down (sender view) for an HTTP request. */
  function encapsulate(payload = 'GET /') { return [['Application', `HTTP: ${payload}`], ['Transport', 'TCP hdr (ports 51000→80, seq, ack)'], ['Network', 'IP hdr (src, dst, TTL)'], ['Data link', 'Ethernet/802.11 hdr + FCS trailer'], ['Physical', 'bits on the medium']]; }
  /** Protocols involved in fetching a URL: name, purpose, connection style, layer. */
  const URL_PROTOCOLS = [['DHCP', 'obtain an IP address', 'connectionless (UDP)', 'Application'], ['ARP', 'find the gateway MAC', 'connectionless', 'Data link / Network'], ['DNS', 'resolve the host name', 'connectionless (UDP)', 'Application'], ['TCP', 'reliable byte stream', 'connection-oriented', 'Transport'], ['TLS', 'encryption, server identity', 'connection-oriented', 'Presentation/Session'], ['HTTP', 'request the page', 'over TCP', 'Application'], ['IP', 'route packets hop by hop', 'connectionless', 'Network']];

  /* ---------- Framing & CRC ---------- */
  /** Modulo-2 long division of data·x^r by gen; returns the remainder, the transmitted frame and each XOR step. */
  function crc(data, gen) {
    const r = gen.length - 1, a = (data + '0'.repeat(r)).split('').map(Number), g = gen.split('').map(Number), steps = [];
    for (let i = 0; i + r < a.length; i++) if (a[i]) { const before = a.slice(i, i + g.length).join(''); for (let j = 0; j < g.length; j++) a[i + j] ^= g[j]; steps.push({ at: i, before, after: a.slice(i, i + g.length).join('') }); }
    const rem = a.slice(a.length - r).join('');
    return { rem, frame: data + rem, steps };
  }
  /** Receiver check: remainder of frame / gen (all zeros ⇒ no error detected). */
  function crcCheck(frame, gen) { const r = gen.length - 1, a = frame.split('').map(Number), g = gen.split('').map(Number); for (let i = 0; i + r < a.length; i++) if (a[i]) for (let j = 0; j < g.length; j++) a[i + j] ^= g[j]; const rem = a.slice(a.length - r).join(''); return { rem, ok: !rem.includes('1') }; }
  /** HDLC bit stuffing: a 0 after every run of five 1s. */
  function bitStuff(bits) { let out = '', run = 0; for (const b of bits) { out += b; run = b === '1' ? run + 1 : 0; if (run === 5) { out += '0'; run = 0; } } return out; }
  /** Character (byte) stuffing with FLAG and ESC. */
  function byteStuff(chars, FLAG = 'F', ESC = 'E') { return chars.split('').map(c => (c === FLAG || c === ESC) ? ESC + c : c).join(''); }

  /* ---------- ARQ ---------- */
  /** Simulate frames 0..n-1; lost = set of transmission numbers (1-based, counting every send) that are lost. Returns sends and totals. */
  function arq(proto, n, W, lost) {
    const sends = []; let tx = 0;
    const send = (f, round) => { tx++; const ok = !lost.has(tx); sends.push({ tx, f, round, ok }); return ok; };
    if (proto === 'sw') { for (let f = 0, round = 0; f < n; round++) { if (send(f, round)) f++; } }
    else if (proto === 'gbn') { let base = 0, round = 0; while (base < n) { const end = Math.min(base + W, n); let firstLost = -1; for (let f = base; f < end; f++) { const ok = send(f, round); if (!ok && firstLost < 0) firstLost = f; } base = firstLost < 0 ? end : firstLost; round++; } }
    else { const acked = new Array(n).fill(false); let base = 0, round = 0; while (base < n) { const end = Math.min(base + W, n); for (let f = base; f < end; f++) if (!acked[f]) acked[f] = send(f, round); while (base < n && acked[base]) base++; round++; } }
    return { sends, total: tx, rounds: sends.length ? sends[sends.length - 1].round + 1 : 0 };
  }
  /** Link utilisation of sliding-window ARQ with a = propagation / transmission time. */
  const utilisation = (W, a) => Math.min(1, W / (1 + 2 * a));

  /* ---------- CSMA/CD ---------- */
  /** After the n-th collision: k = min(n, 10), wait r·slot with 0 ≤ r < 2^k; give up after 16 attempts. */
  const backoffRange = n => { const k = Math.min(n, 10); return { k, max: 2 ** k - 1, abort: n >= 16 }; };
  /** Two stations colliding repeatedly; seeded r choices until they pick different slots. */
  function contend(seed, stations = 2) {
    const rnd = VCS.rng(seed), rounds = []; let n = 0;
    for (;;) { n++; const { k, max } = backoffRange(n); const rs = Array.from({ length: stations }, () => rnd.int(0, max)); const min = Math.min(...rs); const winners = rs.filter(r => r === min).length; rounds.push({ n, k, max, rs, done: winners === 1 }); if (winners === 1 || n >= 16) break; }
    return rounds;
  }
  /** Minimum frame bits so a sender still transmits when a collision returns: 2 · length / speed · rate. */
  const minFrameBits = (metres, rate, v = 2e8) => Math.ceil(2 * metres / v * rate);

  /* ---------- IPv4 ---------- */
  const ip2n = s => s.split('.').reduce((a, o) => a * 256 + +o, 0), n2ip = n => [24, 16, 8, 0].map(s => Math.floor(n / 2 ** s) % 256).join('.');
  /** Network facts for a.b.c.d/p. */
  function cidr(s) { const [ip, p] = s.split('/'), P = +p, size = 2 ** (32 - P), net = Math.floor(ip2n(ip) / size) * size; return { net: n2ip(net), bcast: n2ip(net + size - 1), first: n2ip(net + 1), last: n2ip(net + size - 2), hosts: Math.max(0, size - 2), mask: n2ip(2 ** 32 - size), prefix: P, size }; }
  /** VLSM: largest requirement first, each block the smallest power of two holding hosts + 2. */
  function vlsm(base, reqs) {
    const [ip, p] = base.split('/'), total = 2 ** (32 - +p); let cur = ip2n(ip); const end = cur + total, out = [];
    [...reqs].sort((a, b) => b[1] - a[1]).forEach(([name, hosts]) => { const size = 2 ** Math.ceil(Math.log2(hosts + 2)), pre = 32 - Math.log2(size); cur = Math.ceil(cur / size) * size; const fits = cur + size <= end; out.push({ name, hosts, size, prefix: pre, net: n2ip(cur), range: `${n2ip(cur + 1)} – ${n2ip(cur + size - 2)}`, bcast: n2ip(cur + size - 1), fits, waste: size - 2 - hosts }); cur += size; });
    return { blocks: out, used: out.reduce((s, b) => s + b.size, 0), total };
  }
  const classOf = ip => { const o = +ip.split('.')[0]; return o < 128 ? 'A' : o < 192 ? 'B' : o < 224 ? 'C' : o < 240 ? 'D' : 'E'; };
  const PRIVATE = ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'];

  /* ---------- IPv6 ---------- */
  function v6expand(a) { const [l, r] = a.split('::'), L = l ? l.split(':') : [], R = r !== undefined && r ? r.split(':') : []; const mid = a.includes('::') ? new Array(8 - L.length - R.length).fill('0') : []; return [...L, ...mid, ...R].map(h => h.padStart(4, '0')).join(':'); }
  function v6compress(a) { const g = v6expand(a).split(':').map(h => h.replace(/^0+(?=.)/, '')); let best = [-1, 0], i = 0; while (i < 8) { if (g[i] === '0') { let j = i; while (j < 8 && g[j] === '0') j++; if (j - i > best[1]) best = [i, j - i]; i = j; } else i++; } if (best[1] < 2) return g.join(':'); return g.slice(0, best[0]).join(':') + '::' + g.slice(best[0] + best[1]).join(':'); }
  /** EUI-64 interface id from a 48-bit MAC: insert FFFE in the middle and flip the U/L bit (0x02 of the first byte). */
  function eui64(mac) { const b = mac.split(/[:-]/).map(h => parseInt(h, 16)); b[0] ^= 2; const x = [...b.slice(0, 3), 0xff, 0xfe, ...b.slice(3)].map(v => v.toString(16).padStart(2, '0')); return [x[0] + x[1], x[2] + x[3], x[4] + x[5], x[6] + x[7]].map(h => h.replace(/^0+(?=.)/, '')).join(':'); }
  /** /48 site → /64 subnets: 16 subnet bits; plan nibble-aligned groups. */
  const v6subnets = (sitePrefix, subnetPrefix = 64) => 2 ** (subnetPrefix - sitePrefix);
  const HEADERS = { v4: [['Version', 4], ['IHL', 4], ['ToS', 8], ['Total length', 16], ['Identification', 16], ['Flags', 3], ['Fragment offset', 13], ['TTL', 8], ['Protocol', 8], ['Header checksum', 16], ['Source', 32], ['Destination', 32]], v6: [['Version', 4], ['Traffic class', 8], ['Flow label', 20], ['Payload length', 16], ['Next header', 8], ['Hop limit', 8], ['Source', 128], ['Destination', 128]] };

  /* ---------- Routing ---------- */
  const RNET = { nodes: ['A', 'B', 'C', 'D', 'E'], edges: [['A', 'B', 2], ['A', 'C', 5], ['B', 'C', 1], ['B', 'D', 4], ['C', 'D', 1], ['C', 'E', 6], ['D', 'E', 2]] };
  const nbrs = (G, u) => G.edges.filter(e => e[0] === u || e[1] === u).map(e => [e[0] === u ? e[1] : e[0], e[2]]);
  /** Synchronous distance-vector (RIP/Bellman-Ford) rounds until stable; tables[r][u][v] = [cost, nextHop]. */
  function distanceVector(G, maxRounds = 20) {
    const N = G.nodes; let T = {}; N.forEach(u => { T[u] = {}; N.forEach(v => { T[u][v] = u === v ? [0, u] : [Infinity, '-']; }); nbrs(G, u).forEach(([v, w]) => { T[u][v] = [w, v]; }); });
    const tables = [JSON.parse(JSON.stringify(T, (k, v) => v === Infinity ? 'inf' : v))];
    for (let r = 0; r < maxRounds; r++) {
      const nx = {}; let changed = false;
      N.forEach(u => { nx[u] = {}; N.forEach(v => { let best = u === v ? [0, u] : [Infinity, '-']; nbrs(G, u).forEach(([x, w]) => { const c = w + T[x][v][0]; if (c < best[0]) best = [c, x]; }); nx[u][v] = best; if (best[0] !== T[u][v][0]) changed = true; }); });
      T = nx; tables.push(JSON.parse(JSON.stringify(T, (k, v) => v === Infinity ? 'inf' : v)));
      if (!changed) break;
    }
    return tables;
  }
  /** Dijkstra (OSPF SPF) from src; returns each settle step and the final tree. */
  function dijkstra(G, src) {
    const D = {}, P = {}, done = new Set(), steps = []; G.nodes.forEach(v => { D[v] = Infinity; P[v] = null; }); D[src] = 0;
    while (done.size < G.nodes.length) { const u = G.nodes.filter(v => !done.has(v)).sort((a, b) => D[a] - D[b] || a.localeCompare(b))[0]; if (D[u] === Infinity) break; done.add(u); nbrs(G, u).forEach(([v, w]) => { if (!done.has(v) && D[u] + w < D[v]) { D[v] = D[u] + w; P[v] = u; } }); steps.push({ u, D: { ...D }, P: { ...P } }); }
    const path = v => { const p = []; for (let x = v; x; x = P[x]) p.unshift(x); return p; };
    return { steps, D, P, path };
  }
  /** Count to infinity: line A–B–C, link B–C fails; B and A keep raising C's cost (RIP caps at 16). */
  function countToInfinity(cap = 16) { let a = 2, b = 1; const rows = [[a, b]]; b = Infinity; let r = 0; while (r++ < 40) { const nb = a + 1, na = nb + 1; b = nb; a = na; rows.push([a, b]); if (b >= cap) break; } return rows.map(([x, y]) => [Math.min(x, cap), Math.min(y, cap)]); }

  /* ---------- BGP ---------- */
  /** Path-vector selection: highest local-pref (customer 300 > peer 200 > provider 100), then shortest AS path; loop prevention. */
  const AS = { nodes: ['AS1', 'AS2', 'AS3', 'AS4', 'AS5'], links: [['AS1', 'AS2', 'provider'], ['AS1', 'AS3', 'peer'], ['AS2', 'AS4', 'customer'], ['AS3', 'AS5', 'customer'], ['AS4', 'AS5', 'peer'], ['AS2', 'AS3', 'peer']], latency: { 'AS1-AS2': 40, 'AS1-AS3': 5, 'AS2-AS4': 10, 'AS3-AS5': 30, 'AS4-AS5': 5, 'AS2-AS3': 10 } };
  const PREF = { customer: 300, peer: 200, provider: 100 };
  /** Routes AS1 can use toward AS5 (simple paths); rel is what the first hop is to AS1. */
  function bgpRoutes(src = 'AS1', dst = 'AS5') {
    const rel = (a, b) => { for (const [x, y, t] of AS.links) { if (x === a && y === b) return t; if (y === a && x === b) return t === 'customer' ? 'provider' : t === 'provider' ? 'customer' : 'peer'; } return null; };
    const lat = (a, b) => AS.latency[`${a}-${b}`] ?? AS.latency[`${b}-${a}`];
    const out = []; (function go(p) { const u = p[p.length - 1]; if (u === dst) { out.push(p); return; } AS.nodes.forEach(v => { if (rel(u, v) && !p.includes(v)) go([...p, v]); }); })([src]);
    return out.map(p => ({ path: p, first: rel(p[0], p[1]), pref: PREF[rel(p[0], p[1])], hops: p.length - 1, latency: p.slice(1).reduce((s, v, i) => s + lat(p[i], v), 0) })).sort((a, b) => b.pref - a.pref || a.hops - b.hops);
  }

  /* ---------- TCP ---------- */
  /** TCP Reno, cwnd in MSS per RTT round. events: {round: 'timeout'|'3dup'}. */
  function reno(rounds, ssthresh0, events) {
    let cw = 1, ss = ssthresh0; const out = [];
    for (let r = 1; r <= rounds; r++) {
      const phase = cw < ss ? 'slow start' : 'congestion avoidance'; out.push({ r, cw, ss, phase, ev: events[r] || null });
      if (events[r] === 'timeout') { ss = Math.max(2, Math.floor(cw / 2)); cw = 1; }
      else if (events[r] === '3dup') { ss = Math.max(2, Math.floor(cw / 2)); cw = ss + 3; }
      else cw = cw < ss ? Math.min(cw * 2, ss) : cw + 1;
    }
    return out;
  }
  /** Jacobson/Karels: SRTT = (1−α)SRTT + αR, RTTVAR = (1−β)RTTVAR + β|SRTT − R|, RTO = SRTT + 4·RTTVAR. First sample: SRTT = R, RTTVAR = R/2. */
  function rtt(samples, a = 1 / 8, b = 1 / 4) { let s = null, v = null; return samples.map(R => { if (s === null) { s = R; v = R / 2; } else { v = (1 - b) * v + b * Math.abs(s - R); s = (1 - a) * s + a * R; } return { R, srtt: s, rttvar: v, rto: s + 4 * v }; }); }
  /** Nagle: send immediately if a full MSS is ready or nothing is unacknowledged; otherwise buffer until the ACK. Keystrokes arrive every `gap` ms, RTT ms. */
  function nagle(keys, gap, RTT, on = true) { const segs = []; let buf = 0, outstanding = null; for (let t = 0, k = 0; k < keys || buf; t++) { if (k < keys && t === k * gap) { buf++; k++; } if (outstanding !== null && t >= outstanding) outstanding = null; if (buf && (!on || outstanding === null)) { segs.push({ t, bytes: buf }); buf = 0; outstanding = t + RTT; } if (t > keys * gap + 10 * RTT) break; } return segs; }
  /** Clark's fix to silly window: advertise a window only when free ≥ min(MSS, buffer/2). */
  const clark = (free, mss, buffer) => free >= Math.min(mss, buffer / 2);

  /* ---------- Management & wireless ---------- */
  const FCAPS = [['Fault', 'detect, isolate, fix failures', 'traps, ifOperStatus — partial'], ['Configuration', 'inventory, change settings', 'SET is weak/insecure — limited'], ['Accounting', 'usage per user/billing', 'counters only — limited'], ['Performance', 'throughput, delay, utilisation', 'polled counters — good'], ['Security', 'access control, keys, audit', 'v3 adds auth/privacy — limited']];
  const WIRELESS = [
    { name: 'NFC', range: 0.1, rate: 0.424, power: 1, topo: 'point-to-point', note: 'tap to pair, payments' },
    { name: 'BLE', range: 30, rate: 1, power: 1, topo: 'star / mesh', note: 'phones, wearables, beacons' },
    { name: 'Zigbee', range: 100, rate: 0.25, power: 1, topo: 'mesh', note: 'industrial sensors, many nodes' },
    { name: 'Wi-Fi', range: 50, rate: 600, power: 3, topo: 'star (AP)', note: 'high throughput, mains power' },
    { name: 'LoRaWAN', range: 5000, rate: 0.05, power: 1, topo: 'star of stars', note: 'km range, tiny payloads' }];
  /** Pick feasible technologies: range ≥ need (m), rate ≥ need (Mb/s), battery ⇒ power 1; rank by lowest power then smallest overshoot. */
  function chooseWireless(rangeM, rateMbps, battery, mesh) { return WIRELESS.map(w => ({ ...w, ok: w.range >= rangeM && w.rate >= rateMbps && (!battery || w.power === 1) && (!mesh || /mesh/.test(w.topo)) })).sort((a, b) => (b.ok - a.ok) || (a.power - b.power) || (a.range - b.range)); }
  /** Log-distance path loss: RSSI = P0 − 10 n log10(d) ⇒ d = 10^((P0 − RSSI)/(10 n)), P0 = RSSI at 1 m. */
  const rssiDistance = (rssi, p0 = -59, n = 2) => 10 ** ((p0 - rssi) / (10 * n));

  VCS.net = { OSI, PDU, PATHS, encapsulate, URL_PROTOCOLS, crc, crcCheck, bitStuff, byteStuff, arq, utilisation, backoffRange, contend, minFrameBits, ip2n, n2ip, cidr, vlsm, classOf, PRIVATE, v6expand, v6compress, eui64, v6subnets, HEADERS, RNET, distanceVector, dijkstra, countToInfinity, AS, PREF, bgpRoutes, reno, rtt, nagle, clark, FCAPS, WIRELESS, chooseWireless, rssiDistance };
})();

/* Fuzzy logic: membership functions and set properties (support, core, height, α-cuts, hedges), standard and parametric operations (t-norms, s-norms, Sugeno/Yager complements), fuzzy relations with max-min / max-product composition and transitive closure, fuzzy c-means (centre and membership updates, objective), and Mamdani inference with centroid defuzzification */
(function () {
  const VCS = window.VCS;
  const r4 = x => Math.round(x * 1e4) / 1e4;
  const tri = (a, b, c) => x => x < a || x > c ? 0 : x <= b ? (b === a ? 1 : (x - a) / (b - a)) : (c === b ? 1 : (c - x) / (c - b));
  const trap = (a, b, c, d) => x => x < a || x > d ? 0 : x < b ? (x - a) / (b - a) : x <= c ? 1 : (d - x) / (d - c);
  const gauss = (c, s) => x => Math.exp(-((x - c) ** 2) / (2 * s * s));
  const bell = (a, b, c) => x => 1 / (1 + Math.abs((x - c) / a) ** (2 * b));
  // discrete example: temperature universe with "warm" and "humid"
  const U = [10, 15, 20, 25, 30, 35];
  const WARM = [0, 0.2, 0.7, 1, 0.6, 0.1], HUMID = [0.1, 0.3, 0.5, 0.8, 1, 0.9];
  function props(A, X = U) {
    const height = Math.max(...A);
    return { support: X.filter((x, i) => A[i] > 0), core: X.filter((x, i) => A[i] === 1), height, normal: height === 1, card: r4(A.reduce((s, a) => s + a, 0)), crossover: X.filter((x, i) => A[i] === 0.5) };
  }
  const alphaCut = (A, a, X = U, strong = false) => X.filter((x, i) => strong ? A[i] > a : A[i] >= a);
  const convex = A => { for (let i = 1; i < A.length - 1; i++) for (let j = 0; j < i; j++) for (let k = i + 1; k < A.length; k++) if (A[i] < Math.min(A[j], A[k]) - 1e-12) return false; return true; };
  const hedge = { very: a => r4(a * a), extremely: a => r4(a ** 3), somewhat: a => r4(Math.sqrt(a)), not: a => r4(1 - a) };
  const TN = { min: (a, b) => Math.min(a, b), product: (a, b) => a * b, lukasiewicz: (a, b) => Math.max(0, a + b - 1), drastic: (a, b) => b === 1 ? a : a === 1 ? b : 0 };
  const SN = { max: (a, b) => Math.max(a, b), probsum: (a, b) => a + b - a * b, bounded: (a, b) => Math.min(1, a + b), drastic: (a, b) => b === 0 ? a : a === 0 ? b : 1 };
  const comp = (A, kind = 'std', p = 0) => A.map(a => r4(kind === 'sugeno' ? (1 - a) / (1 + p * a) : kind === 'yager' ? (1 - a ** p) ** (1 / p) : 1 - a));
  const apply = (A, B, f) => A.map((a, i) => r4(f(a, B[i])));
  const union = (A, B, s = 'max') => apply(A, B, SN[s]), inter = (A, B, t = 'min') => apply(A, B, TN[t]);
  function laws(A) {
    const nA = comp(A);
    return { overlap: Math.max(...inter(A, nA)), cover: Math.min(...union(A, nA)), excludedMiddle: Math.min(...union(A, nA)) === 1, contradiction: Math.max(...inter(A, nA)) === 0 };
  }
  // relations: X = {x1,x2}, Y = {y1,y2,y3}, Z = {z1,z2}
  const R = [[0.6, 0.3, 0.8], [0.2, 0.9, 0.5]], S = [[0.5, 0.7], [0.8, 0.1], [0.3, 0.6]];
  const cart = (A, B, t = 'min') => A.map(a => B.map(b => r4(TN[t](a, b))));
  function compose(P, Q, kind = 'maxmin') {
    const f = kind === 'maxprod' ? (a, b) => a * b : (a, b) => Math.min(a, b);
    return P.map(row => Q[0].map((_, k) => { let best = 0, arg = 0; row.forEach((p, j) => { const v = f(p, Q[j][k]); if (v > best + 1e-12) { best = v; arg = j; } }); return r4(best); }));
  }
  function composeTrace(P, Q, i, k, kind = 'maxmin') { const f = kind === 'maxprod' ? (a, b) => a * b : (a, b) => Math.min(a, b); return P[i].map((p, j) => ({ j, p, q: Q[j][k], v: r4(f(p, Q[j][k])) })); }
  const project = (P, axis) => axis === 0 ? P.map(r => Math.max(...r)) : P[0].map((_, k) => Math.max(...P.map(r => r[k])));
  // similarity-style relation on 4 elements for properties / closure
  const SIM = [[1, 0.8, 0, 0.1], [0.8, 1, 0.4, 0], [0, 0.4, 1, 0], [0.1, 0, 0, 1]];
  const reflexive = P => P.every((r, i) => r[i] === 1), symmetric = P => P.every((r, i) => r.every((v, j) => v === P[j][i]));
  const transitive = P => { const P2 = compose(P, P); return P2.every((r, i) => r.every((v, j) => v <= P[i][j] + 1e-12)); };
  function closure(P) { let C = P.map(r => r.slice()), steps = 0; for (;;) { const C2 = compose(C, C), N = C.map((r, i) => r.map((v, j) => Math.max(v, C2[i][j]))); steps++; if (JSON.stringify(N) === JSON.stringify(C)) return { C, steps }; C = N; } }
  const alphaClasses = (P, a) => { const n = P.length, seen = new Array(n).fill(false), cls = []; for (let i = 0; i < n; i++) if (!seen[i]) { const g = []; for (let j = 0; j < n; j++) if (P[i][j] >= a) { g.push(j); seen[j] = true; } cls.push(g); } return cls; };
  // compositional rule of inference: B' = A' ∘ R(A→B)
  const cri = (Ap, Rel) => compose([Ap], Rel)[0];
  // fuzzy c-means
  const FX = [[1, 3], [1.5, 3.2], [1.3, 2.8], [3, 1]];
  const FU0 = [[0.8, 0.9, 0.7, 0.1], [0.2, 0.1, 0.3, 0.9]]; // rows: clusters
  const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  function centres(X, Um, m = 2) { return Um.map(u => { const w = u.map(x => x ** m), s = w.reduce((a, b) => a + b, 0); return X[0].map((_, d) => r4(X.reduce((acc, x, i) => acc + w[i] * x[d], 0) / s)); }); }
  function centreTrace(X, u, m = 2) { const w = u.map(x => r4(x ** m)), s = r4(w.reduce((a, b) => a + b, 0)); return { w, s, num: X[0].map((_, d) => r4(X.reduce((acc, x, i) => acc + w[i] * x[d], 0))) }; }
  function memberships(X, V, m = 2) {
    const e = 2 / (m - 1);
    const cols = X.map(x => { const d = V.map(v => dist(x, v)); const z = d.findIndex(v => v < 1e-12); if (z >= 0) return d.map((_, j) => j === z ? 1 : 0); return d.map(dj => 1 / d.reduce((s, dk) => s + (dj / dk) ** e, 0)); });
    return V.map((_, j) => cols.map(c => r4(c[j])));
  }
  const objective = (X, Um, V, m = 2) => r4(Um.reduce((s, u, j) => s + u.reduce((t, uij, i) => t + uij ** m * dist(X[i], V[j]) ** 2, 0), 0));
  function fcm(X, U0, m = 2, iters = 20, eps = 1e-4) {
    let Uc = U0.map(r => r.slice()); const hist = [];
    for (let t = 0; t < iters; t++) { const V = centres(X, Uc, m), Un = memberships(X, V, m), J = objective(X, Un, V, m), delta = r4(Math.max(...Un.flatMap((r, j) => r.map((v, i) => Math.abs(v - Uc[j][i]))))); hist.push({ V, U: Un, J, delta }); Uc = Un; if (delta < eps) break; }
    return hist;
  }
  function kmeansHard(X, U0) { return U0[0].map((_, i) => U0[0][i] >= U0[1][i] ? 0 : 1); }
  // Mamdani tipping
  const MF = {
    service: { poor: tri(0, 0, 5), good: tri(0, 5, 10), excellent: tri(5, 10, 10) },
    food: { rancid: tri(0, 0, 7), delicious: tri(3, 10, 10) },
    tip: { cheap: tri(0, 5, 10), average: tri(10, 15, 20), generous: tri(20, 25, 30) }
  };
  const RULES = [{ ifs: [['service', 'poor'], ['food', 'rancid']], op: 'or', then: 'cheap' }, { ifs: [['service', 'good']], op: 'or', then: 'average' }, { ifs: [['service', 'excellent'], ['food', 'delicious']], op: 'or', then: 'generous' }];
  function mamdani(s, f, opt = {}) {
    const inp = { service: s, food: f }, impl = opt.impl || 'min', defz = opt.defuzz || 'centroid', step = opt.step || 0.05;
    const fz = { service: {}, food: {} }; Object.keys(MF.service).forEach(k => { fz.service[k] = r4(MF.service[k](s)); }); Object.keys(MF.food).forEach(k => { fz.food[k] = r4(MF.food[k](f)); });
    const fire = RULES.map(r => { const v = r.ifs.map(([a, l]) => fz[a][l]); return r4(r.op === 'or' ? Math.max(...v) : Math.min(...v)); });
    const out = t => Math.max(...RULES.map((r, k) => impl === 'prod' ? fire[k] * MF.tip[r.then](t) : Math.min(fire[k], MF.tip[r.then](t))));
    const xs = []; for (let t = 0; t <= 30 + 1e-9; t += step) xs.push(r4(t));
    const ys = xs.map(out);
    let crisp;
    if (defz === 'mom') { const mx = Math.max(...ys), at = xs.filter((x, i) => Math.abs(ys[i] - mx) < 1e-9); crisp = (at[0] + at[at.length - 1]) / 2; }
    else { let num = 0, den = 0; for (let i = 0; i < xs.length - 1; i++) { const h = xs[i + 1] - xs[i], a = (ys[i] + ys[i + 1]) / 2, ax = (xs[i] * ys[i] + xs[i + 1] * ys[i + 1]) / 2; num += ax * h; den += a * h; } crisp = den ? num / den : 0; }
    return { fz, fire, xs, ys, tip: r4(crisp) };
  }
  VCS.fz = { tri, trap, gauss, bell, U, WARM, HUMID, props, alphaCut, convex, hedge, TN, SN, comp, union, inter, laws, R, S, cart, compose, composeTrace, project, SIM, reflexive, symmetric, transitive, closure, alphaClasses, cri, FX, FU0, dist, centres, centreTrace, memberships, objective, fcm, kmeansHard, MF, RULES, mamdani };
})();

/* Advanced data structures: leftist, binomial, Fibonacci, pairing and interval heaps with step traces; external merge sorting with optimal k-way merge plans and loser trees; AVL insertion with rotations; Bloom filters; tries and suffix trees; segment and interval trees; radix priority search trees, k-d trees and R-tree quadratic split */
(function () {
  const VCS = window.VCS;
  const clone = x => x == null ? x : JSON.parse(JSON.stringify(x));
  // ---------- leftist trees (height-biased, min) ----------
  const sv = t => t ? t.s : 0;
  function lMeld(a, b, log) {
    if (!a) return b; if (!b) return a;
    if (b.k < a.k) { const t = a; a = b; b = t; }
    if (log) log.push(`meld(${a.k}, ${b.k}): ${a.k} stays root, meld its right subtree with ${b.k}`);
    a.r = lMeld(a.r, b, log);
    if (sv(a.l) < sv(a.r)) { const t = a.l; a.l = a.r; a.r = t; if (log) log.push(`s(left) < s(right) at ${a.k}: swap children`); }
    a.s = sv(a.r) + 1; return a;
  }
  const lNode = k => ({ k, s: 1, l: null, r: null });
  function leftistBuild(keys) { let t = null; keys.forEach(k => { t = lMeld(t, lNode(k)); }); return t; }
  function leftistInsert(t, k) { const log = []; const r = lMeld(clone(t), lNode(k), log); return { t: r, log }; }
  function leftistDeleteMin(t) { const log = [`remove root ${t.k}; meld its two subtrees`]; const c = clone(t); return { t: lMeld(c.l, c.r, log), min: t.k, log }; }
  const lCheck = t => !t || ((!t.l || t.l.k >= t.k) && (!t.r || t.r.k >= t.k) && sv(t.l) >= sv(t.r) && t.s === sv(t.r) + 1 && lCheck(t.l) && lCheck(t.r));
  const rightPath = t => { let n = 0; while (t) { n++; t = t.r; } return n; };
  const size = t => t ? 1 + size(t.l) + size(t.r) : 0;
  // ---------- binomial heaps (min, lazy) ----------
  const bNode = k => ({ k, c: [] });
  const bLink = (a, b) => { if (b.k < a.k) { const t = a; a = b; b = t; } a.c.push(b); return a; };
  function consolidate(roots, link, log) {
    const tab = {}; let changed = true;
    roots.forEach(r0 => { let r = r0; for (;;) { const d = r.c.length; if (!tab[d]) { tab[d] = r; break; } const o = tab[d]; delete tab[d]; if (log) log.push(`pairwise combine degree ${d}: ${Math.min(r.k, o.k)} adopts ${Math.max(r.k, o.k)}`); r = link(o, r); } });
    return Object.keys(tab).map(Number).sort((a, b) => a - b).map(d => tab[d]);
  }
  function binomialBuild(keys) { return keys.map(bNode); }
  function binomialRemoveMin(roots) {
    const R = clone(roots), i = R.reduce((b, r, j) => r.k < R[b].k ? j : b, 0), m = R[i], log = [`remove min root ${m.k}; its ${m.c.length} subtrees join the root list`];
    const rest = R.filter((_, j) => j !== i).concat(m.c); const out = consolidate(rest, bLink, log); return { roots: out, min: m.k, log };
  }
  const bCount = t => 1 + t.c.reduce((s, c) => s + bCount(c), 0);
  const bDeg = roots => Math.max(0, ...roots.map(function md(t) { return Math.max(t.c.length, ...t.c.map(md)); }));
  // ---------- Fibonacci heaps (min) ----------
  let fid = 0;
  const fNode = (k, cc) => ({ id: ++fid, k, c: [], cut: cc });
  function fFind(roots, k) { let hit = null; (function walk(list, par) { list.forEach(n => { if (hit) return; if (n.k === k) hit = { n, par, list }; else walk(n.c, n); }); })(roots, null); return hit; }
  function fibDecrease(roots0, k, nk) {
    const roots = clone(roots0), log = [], snaps = [], h = fFind(roots, k); h.n.k = nk;
    if (!h.par || h.par.k <= nk) { log.push(`${k} → ${nk}: heap order still holds`); snaps.push(clone(roots)); return { roots, log, snaps }; }
    let x = h.n, p = h.par;
    const parentOf = n => { const f = (list, par) => { for (const m of list) { if (m === n) return par; const r = f(m.c, m); if (r !== undefined) return r; } return undefined; }; return f(roots, null); };
    for (;;) { p.c.splice(p.c.indexOf(x), 1); x.cut = null; roots.push(x); log.push(`cut ${x.k} from ${p.k}; ${x.k} becomes a root`); snaps.push(clone(roots)); const gp = parentOf(p); if (!gp) break; if (p.cut === false) { p.cut = true; log.push(`${p.k}: ChildCut false → true; stop`); snaps.push(clone(roots)); break; } if (p.cut === true) { log.push(`${p.k}: ChildCut true → cascade`); snaps.push(clone(roots)); x = p; p = gp; continue; } break; }
    return { roots, log, snaps };
  }
  function fibDeleteMin(roots0) {
    const R = clone(roots0), i = R.reduce((b, r, j) => r.k < R[b].k ? j : b, 0), m = R[i], log = [`remove min ${m.k}; its children become roots`];
    m.c.forEach(c => { c.cut = null; });
    const rest = R.filter((_, j) => j !== i).concat(m.c);
    const out = consolidate(rest, (a, b) => { if (b.k < a.k) { const t = a; a = b; b = t; } b.cut = false; a.c.push(b); return a; }, log);
    return { roots: out, min: m.k, log };
  }
  function fibExample() {
    fid = 0; const N = (k, cut, c = []) => { const n = fNode(k, cut); n.c = c; return n; };
    return [N(2, null, [N(12, true), N(6, true, [N(8, true), N(15, true)]), N(9, false, [N(11, true, [N(18, true, [N(20, true), N(23, true, [N(27, true)])])]), N(14, true)])]), N(5, null, [N(7, true)]), N(10, null)];
  }
  const fKeys = roots => { const o = []; (function w(l) { l.forEach(n => { o.push(n.k); w(n.c); }); })(roots); return o.sort((a, b) => a - b); };
  const heapOrdered = roots => roots.every(function ok(n) { return n.c.every(c => c.k >= n.k && ok(c)); });
  // ---------- pairing heaps (min, two-pass) ----------
  const pLink = (a, b) => { if (!a) return b; if (!b) return a; if (b.k < a.k) { const t = a; a = b; b = t; } a.c.unshift(b); return a; };
  function pairingBuild(keys) { let h = null; const snaps = []; keys.forEach(k => { h = pLink(h, { k, c: [] }); snaps.push({ k, h: clone(h) }); }); return { h, snaps }; }
  function pairingRemoveMin(h0) {
    const h = clone(h0), ch = h.c, log = [`remove root ${h.k}; ${ch.length} subtrees remain`], p1 = [];
    for (let i = 0; i < ch.length; i += 2) { const a = ch[i], b = ch[i + 1]; if (b) log.push(`pass 1: meld ${a.k} & ${b.k} → ${Math.min(a.k, b.k)}`); p1.push(b ? pLink(a, b) : a); }
    const p1t = clone(p1), p2 = []; let acc = p1[p1.length - 1]; for (let i = p1.length - 2; i >= 0; i--) { log.push(`pass 2: meld ${p1[i].k} into ${acc.k} → ${Math.min(p1[i].k, acc.k)}`); acc = pLink(p1[i], acc); p2.push(clone(p1.slice(0, i).concat([acc]))); }
    return { h: acc || null, min: h.k, pass1: p1.map(t => t.k), p1t, p2, log };
  }
  // ---------- interval heaps (double-ended) ----------
  function ivInsert(H, x) {
    const n = H.reduce((s, v) => s + v.length, 0), log = [];
    if (n % 2 === 1) { // last node has one element
      const c0 = H.length - 1, y = H[c0][0];
      if (x < y) { H[c0] = [x, y]; let c = c0; while (c > 0 && x < H[(c - 1) >> 1][0]) { const p = (c - 1) >> 1; H[c][0] = H[p][0]; log.push(`${x} < left end ${H[p][0]} of parent: move it down`); c = p; } H[c][0] = x; }
      else { H[c0] = [y, x]; let c = c0; while (c > 0 && x > H[(c - 1) >> 1][1]) { const p = (c - 1) >> 1; H[c][1] = H[p][1]; log.push(`${x} > right end ${H[p][1]} of parent: move it down`); c = p; } H[c][1] = x; }
    } else {
      H.push([x]); let c = H.length - 1;
      if (c > 0 && x < H[(c - 1) >> 1][0]) { while (c > 0 && x < H[(c - 1) >> 1][0]) { const p = (c - 1) >> 1, v = H[p][0]; if (H[c].length === 1) H[c][0] = v; else H[c][0] = v; log.push(`${x} < left end ${v}: move it down`); c = p; } H[c][0] = x; }
      else if (c > 0 && x > H[(c - 1) >> 1][1]) { while (c > 0 && x > H[(c - 1) >> 1][1]) { const p = (c - 1) >> 1, v = H[p][1]; if (H[c].length === 1) H[c][0] = v; else H[c][1] = v; log.push(`${x} > right end ${v}: move it down`); c = p; } if (H[c].length === 1) H[c][0] = x; else H[c][1] = x; }
    }
    if (!log.length) log.push(`${x} fits inside its parent interval`);
    return log;
  }
  function ivRemoveLast(H) { const L = H[H.length - 1]; const y = L.pop(); if (!L.length) H.pop(); return y; }
  function ivDeleteMin(H) {
    const log = []; if (!H.length) return { min: null, log }; const min = H[0][0];
    if (H.length === 1) { H[0].shift(); if (!H[0].length) H.pop(); return { min, log: [`remove ${min}`] }; }
    let y = ivRemoveLast(H); log.push(`remove ${min}; reinsert last element ${y} from the root down the min side`);
    let c = 0;
    for (;;) {
      const kids = [2 * c + 1, 2 * c + 2].filter(k => k < H.length); if (!kids.length) break;
      const ch = kids.reduce((b, k) => H[k][0] < H[b][0] ? k : b, kids[0]);
      if (y <= H[ch][0]) break;
      H[c][0] = H[ch][0]; log.push(`move ${H[ch][0]} up`); c = ch;
      if (H[c].length === 2 && y > H[c][1]) { log.push(`${y} > right end ${H[c][1]}: swap them`); const t = H[c][1]; H[c][1] = y; y = t; }
    }
    H[c][0] = y; if (H[c].length === 2 && H[c][0] > H[c][1]) { const t = H[c][0]; H[c][0] = H[c][1]; H[c][1] = t; }
    return { min, log };
  }
  function ivDeleteMax(H) {
    const log = []; if (!H.length) return { max: null, log }; const root = H[0], max = root[root.length - 1];
    if (H.length === 1) { root.pop(); if (!root.length) H.pop(); return { max, log: [`remove ${max}`] }; }
    let y = ivRemoveLast(H); log.push(`remove ${max}; reinsert ${y} down the max side`);
    let c = 0; const hi = k => H[k][H[k].length - 1];
    for (;;) {
      const kids = [2 * c + 1, 2 * c + 2].filter(k => k < H.length); if (!kids.length) break;
      const ch = kids.reduce((b, k) => hi(k) > hi(b) ? k : b, kids[0]);
      if (y >= hi(ch)) break;
      log.push(`move ${hi(ch)} up`); H[c][H[c].length - 1] = hi(ch); c = ch;
      if (H[c].length === 2 && y < H[c][0]) { log.push(`${y} < left end ${H[c][0]}: swap them`); const t = H[c][0]; H[c][0] = y; y = t; }
    }
    if (H[c].length === 2) H[c][1] = y; else H[c][0] = y;
    if (H[c].length === 2 && H[c][0] > H[c][1]) { const t = H[c][0]; H[c][0] = H[c][1]; H[c][1] = t; }
    return { max, log };
  }
  function ivValid(H) {
    for (let c = 0; c < H.length; c++) { const v = H[c]; if (v.length === 2 && v[0] > v[1]) return false; if (c > 0) { const p = H[(c - 1) >> 1]; if (v[0] < p[0] || v[v.length - 1] > p[p.length - 1]) return false; } if (v.length === 1 && c !== H.length - 1) return false; }
    return true;
  }
  const IVSEQ = [30, 2, 14, 25, 8, 19, 4, 27, 11, 16, 6, 21];
  function ivBuild(keys) { const H = []; keys.forEach(k => ivInsert(H, k)); return H; }

  // ---------- external sorting ----------
  function mergePlan(runs, k) {
    let q = runs.map((n, i) => ({ n, name: `R${i + 1}` })); const dummies = (k - 1 - (runs.length - 1) % (k - 1)) % (k - 1);
    for (let i = 0; i < dummies; i++) q.push({ n: 0, name: 'Ø' });
    const merges = []; let id = 0;
    while (q.length > 1) { q.sort((a, b) => a.n - b.n || a.name.localeCompare(b.name)); const take = q.splice(0, k), n = take.reduce((s, r) => s + r.n, 0), m = { n, name: `M${++id}`, from: take.map(r => r.name), sizes: take.map(r => r.n) }; merges.push(m); q.push(m); }
    return { merges, dummies, moved: merges.reduce((s, m) => s + m.n, 0) };
  }
  function mergeCost(runs, k, B = 100, tIO = 10, tCPU = 1) {
    const p = mergePlan(runs, k), blocks = p.moved / B, io = 2 * blocks, cmp = p.moved * Math.ceil(Math.log2(k));
    return Object.assign(p, { blocks, io, cmp, time: io * tIO + blocks * tCPU });
  }
  // loser tree over k sorted runs (k a power of two); returns the output and per-step snapshots
  function loserTree(runs0) {
    const runs = runs0.map(r => r.slice()), k = runs.length, INF = Infinity, head = () => runs.map(r => r.length ? r[0] : INF);
    const steps = [], out = [];
    const play = () => { const h = head(), L = new Array(k).fill(null); let W = new Array(2 * k).fill(null); for (let i = 0; i < k; i++) W[k + i] = i; for (let i = k - 1; i >= 1; i--) { const a = W[2 * i], b = W[2 * i + 1]; if (h[a] <= h[b]) { W[i] = a; L[i] = b; } else { W[i] = b; L[i] = a; } } return { winner: W[1], losers: L, h }; };
    for (let guard = 0; guard < 1000; guard++) { const st = play(); if (st.h[st.winner] === INF) break; steps.push({ winner: st.winner, val: st.h[st.winner], losers: st.losers.slice(), heads: st.h.slice() }); out.push(runs[st.winner].shift()); }
    return { out, steps, cmpPerOut: Math.log2(k) };
  }
  // ---------- AVL ----------
  const ah = t => t ? t.h : 0, upd = t => { t.h = 1 + Math.max(ah(t.l), ah(t.r)); return t; }, bf = t => ah(t.l) - ah(t.r);
  const rotR = y => { const x = y.l; y.l = x.r; x.r = y; upd(y); return upd(x); }, rotL = x => { const y = x.r; x.r = y.l; y.l = x; upd(x); return upd(y); };
  function avlIns(t, k, log) {
    if (!t) return { k, l: null, r: null, h: 1 };
    if (k < t.k) t.l = avlIns(t.l, k, log); else if (k > t.k) t.r = avlIns(t.r, k, log); else return t;
    upd(t); const b = bf(t);
    if (b > 1 && k < t.l.k) { log.push({ type: 'LL', at: t.k }); return rotR(t); }
    if (b < -1 && k > t.r.k) { log.push({ type: 'RR', at: t.k }); return rotL(t); }
    if (b > 1 && k > t.l.k) { log.push({ type: 'LR', at: t.k }); t.l = rotL(t.l); return rotR(t); }
    if (b < -1 && k < t.r.k) { log.push({ type: 'RL', at: t.k }); t.r = rotR(t.r); return rotL(t); }
    return t;
  }
  function avlBuild(keys) { let t = null; const steps = []; keys.forEach(k => { const log = []; const before = clone(t); t = avlIns(t, k, log); steps.push({ k, rot: log[0] || null, before, after: clone(t) }); }); return { t, steps }; }
  const avlOk = t => !t || (Math.abs(bf(t)) <= 1 && t.h === 1 + Math.max(ah(t.l), ah(t.r)) && avlOk(t.l) && avlOk(t.r));
  const inorder = t => t ? inorder(t.l).concat([t.k], inorder(t.r)) : [];
  // minimum nodes for AVL height h: N(h) = N(h−1) + N(h−2) + 1
  const avlMin = h => h <= 0 ? 0 : h === 1 ? 1 : avlMin(h - 1) + avlMin(h - 2) + 1;
  // ---------- Bloom filters ----------
  const fnv = (s, seed) => { let h = 2166136261 ^ seed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const bHashes = (s, m, k) => Array.from({ length: k }, (_, i) => fnv(s, i * 0x9e3779b1) % m);
  function bloom(items, m, k) { const bits = new Array(m).fill(0); items.forEach(x => bHashes(x, m, k).forEach(i => { bits[i] = 1; })); return bits; }
  const bloomHas = (bits, x, k) => bHashes(x, bits.length, k).every(i => bits[i]);
  const fpRate = (m, n, k) => (1 - Math.exp(-k * n / m)) ** k;
  const optK = (m, n) => (m / n) * Math.LN2;
  const bitsFor = (n, p) => Math.ceil(-n * Math.log(p) / (Math.LN2 ** 2));
  // ---------- tries and suffix trees ----------
  function trie(words) { const root = { e: '', c: {}, end: false }; words.forEach(w => { let n = root; for (const ch of w) { n.c[ch] = n.c[ch] || { e: ch, c: {}, end: false }; n = n.c[ch]; } n.end = true; }); return root; }
  function compress(n) { const keys = Object.keys(n.c).sort(); const kids = keys.map(k => { let m = n.c[k], lab = m.e; while (!m.end && Object.keys(m.c).length === 1 && m.leaf == null) { const only = m.c[Object.keys(m.c)[0]]; lab += only.e; m = only; } const r = compress(m); r.e = lab; return r; }); return { e: n.e, end: n.end, leaf: n.leaf, kids }; }
  function suffixTree(s) { const root = { e: '', c: {}, end: false }; for (let i = 0; i < s.length; i++) { let n = root; for (const ch of s.slice(i)) { n.c[ch] = n.c[ch] || { e: ch, c: {}, end: false }; n = n.c[ch]; } n.leaf = i; } return compress(root); }
  const stLeaves = n => n.kids.length ? n.kids.reduce((a, c) => a.concat(stLeaves(c)), []) : [n.leaf];
  const stCount = n => 1 + n.kids.reduce((a, c) => a + stCount(c), 0);
  function stFind(t, p) { let n = t, i = 0; while (i < p.length) { const c = n.kids.find(k => k.e[0] === p[i]); if (!c) return null; let j = 0; while (j < c.e.length && i < p.length) { if (c.e[j] !== p[i]) return null; i++; j++; } n = c; } return stLeaves(n).sort((a, b) => a - b); }
  const occurrences = (s, p) => { const o = []; for (let i = 0; i + p.length <= s.length; i++) if (s.slice(i, i + p.length) === p) o.push(i); return o; };
  const lrs = s => { let best = ''; for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) { let l = 0; while (j + l < s.length && s[i + l] === s[j + l]) l++; if (l > best.length) best = s.slice(i, i + l); } return best; };
  // ---------- segment trees (stabbing) and centred interval trees ----------
  function segTree(lo, hi) { const n = { lo, hi, segs: [] }; if (hi - lo > 1) { const m = (lo + hi) >> 1; n.l = segTree(lo, m); n.r = segTree(m, hi); } return n; }
  function segInsert(n, a, b, name, hits) { if (b <= n.lo || n.hi <= a) return; if (a <= n.lo && n.hi <= b) { n.segs.push(name); if (hits) hits.push([n.lo, n.hi]); return; } segInsert(n.l, a, b, name, hits); segInsert(n.r, a, b, name, hits); }
  function segStab(n, x, path) { const out = []; while (n) { if (path) path.push([n.lo, n.hi]); out.push(...n.segs); if (!n.l) break; n = x < n.l.hi ? n.l : n.r; } return out; }
  const SEGS = [['A', 1, 6], ['B', 3, 11], ['C', 5, 8], ['D', 9, 15], ['E', 0, 16], ['F', 12, 14]];
  function ivTree(iv) { if (!iv.length) return null; const pts = iv.flatMap(([, a, b]) => [a, b]).sort((x, y) => x - y), c = pts[pts.length >> 1]; const here = iv.filter(([, a, b]) => a <= c && c <= b), L = iv.filter(([, , b]) => b < c), R = iv.filter(([, a]) => a > c); return { c, here: here.map(x => x[0]), byL: here.slice().sort((x, y) => x[1] - y[1]), byR: here.slice().sort((x, y) => y[2] - x[2]), l: ivTree(L), r: ivTree(R) }; }
  function ivStab(t, x, path) { const out = []; while (t) { if (path) path.push(t.c); if (x < t.c) { for (const v of t.byL) { if (v[1] <= x) out.push(v[0]); else break; } t = t.l; } else if (x > t.c) { for (const v of t.byR) { if (v[2] >= x) out.push(v[0]); else break; } t = t.r; } else { out.push(...t.here); break; } } return out; }
  // ---------- radix priority search tree (min on y), range [lo, hi) ----------
  function pstInsert(t, p, lo = 0, hi = 64, log) {
    if (!t) { if (log) log.push(`place (${p}) in node [${lo}, ${hi})`); return { p, lo, hi, l: null, r: null }; }
    if (p[1] < t.p[1]) { if (log) log.push(`(${p}) has smaller y than (${t.p}) at [${lo}, ${hi}): swap, push (${t.p}) down`); const q = t.p; t.p = p; p = q; }
    const m = (t.lo + t.hi) >> 1; if (p[0] < m) t.l = pstInsert(t.l, p, t.lo, m, log); else t.r = pstInsert(t.r, p, m, t.hi, log); return t;
  }
  function pstQuery(t, xL, xR, yT, visit) { const out = []; (function go(n) { if (!n) return; if (visit) visit.push(n.p); if (n.p[1] > yT) return; if (n.p[0] >= xL && n.p[0] <= xR) out.push(n.p); const m = (n.lo + n.hi) >> 1; if (xL < m) go(n.l); if (xR >= m) go(n.r); })(t); return out; }
  function pstDelete(t, p) { if (!t) return null; if (t.p[0] === p[0] && t.p[1] === p[1]) { if (!t.l && !t.r) return null; const c = !t.r || (t.l && t.l.p[1] <= t.r.p[1]) ? 'l' : 'r'; t.p = t[c].p; t[c] = pstDelete(t[c], t[c].p); return t; } const m = (t.lo + t.hi) >> 1; if (p[0] < m) t.l = pstDelete(t.l, p); else t.r = pstDelete(t.r, p); return t; }
  const PTS = [[7, 44], [35, 12], [18, 4], [57, 15], [26, 58], [12, 31]];
  // ---------- k-d tree ----------
  function kd(points, d = 0) { if (!points.length) return null; const s = points.slice().sort((a, b) => a[d] - b[d] || a[1 - d] - b[1 - d]), m = s.length >> 1; return { p: s[m], d, l: kd(s.slice(0, m), 1 - d), r: kd(s.slice(m + 1), 1 - d) }; }
  function kdRange(t, box, visit) { const out = []; (function go(n) { if (!n) return; if (visit) visit.push(n.p); const [x, y] = n.p; if (x >= box[0] && x <= box[1] && y >= box[2] && y <= box[3]) out.push(n.p); const lo = n.d ? box[2] : box[0], hi = n.d ? box[3] : box[1]; if (lo <= n.p[n.d]) go(n.l); if (hi >= n.p[n.d]) go(n.r); })(t); return out; }
  const KDP = [[2, 3], [5, 4], [9, 6], [4, 7], [8, 1], [7, 2], [6, 8], [3, 5]];
  // ---------- R-tree quadratic split ----------
  const area = r => (r[2] - r[0]) * (r[3] - r[1]), cover = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  function quadSplit(rects, m) {
    let best = -Infinity, s1 = 0, s2 = 1;
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const d = area(cover(rects[i][1], rects[j][1])) - area(rects[i][1]) - area(rects[j][1]); if (d > best) { best = d; s1 = i; s2 = j; } }
    const g = [[rects[s1]], [rects[s2]]], bb = [rects[s1][1], rects[s2][1]], rest = rects.filter((_, k) => k !== s1 && k !== s2), log = [`seeds ${rects[s1][0]} and ${rects[s2][0]} (waste ${best})`];
    while (rest.length) {
      for (const gi of [0, 1]) if (g[gi].length + rest.length === m) { rest.splice(0).forEach(r => { g[gi].push(r); bb[gi] = cover(bb[gi], r[1]); }); log.push(`group ${gi + 1} needs the rest to reach m = ${m}`); }
      if (!rest.length) break;
      let bi = 0, bd = -1; rest.forEach((r, k) => { const d = Math.abs((area(cover(bb[0], r[1])) - area(bb[0])) - (area(cover(bb[1], r[1])) - area(bb[1]))); if (d > bd) { bd = d; bi = k; } });
      const r = rest.splice(bi, 1)[0], e0 = area(cover(bb[0], r[1])) - area(bb[0]), e1 = area(cover(bb[1], r[1])) - area(bb[1]), gi = e0 < e1 ? 0 : e1 < e0 ? 1 : area(bb[0]) <= area(bb[1]) ? 0 : 1;
      g[gi].push(r); bb[gi] = cover(bb[gi], r[1]); log.push(`${r[0]} → group ${gi + 1} (enlargement ${e0} vs ${e1})`);
    }
    return { seeds: [rects[s1][0], rects[s2][0]], waste: best, groups: g.map(x => x.map(r => r[0])), bb, log };
  }
  const RECTS = [['a', [1, 1, 3, 3]], ['b', [2, 2, 4, 5]], ['c', [11, 1, 13, 4]], ['d', [12, 3, 15, 6]], ['e', [4, 1, 6, 2]], ['f', [9, 5, 11, 7]]];

  // consolidation with a snapshot after every placement or combine (for the simulations)
  const fibLink = (a, b) => { if (b.k < a.k) { const t = a; a = b; b = t; } b.cut = false; a.c.push(b); return a; };
  function consolidateTrace(roots0, link) {
    const roots = clone(roots0), tab = {}, steps = [], table = () => Object.keys(tab).map(Number).sort((a, b) => a - b).map(d => tab[d]);
    roots.forEach((r0, i) => { let r = r0; for (;;) { const d = r.c.length; if (!tab[d]) { tab[d] = r; steps.push({ msg: `${r.k} (degree ${d}) takes slot ${d}`, trees: clone(table().concat(roots.slice(i + 1))), hl: r.k, combine: false }); break; } const o = tab[d]; delete tab[d]; const lo = Math.min(o.k, r.k), hi = Math.max(o.k, r.k); r = link(o, r); steps.push({ msg: `degree ${d}: ${lo} adopts ${hi} → degree ${d + 1}`, trees: clone(table().concat([r], roots.slice(i + 1))), hl: lo, combine: true }); } });
    return { roots: table(), steps };
  }
  // drawing helpers (VCS.plot is read at call time)
  function drawBin(ctx, root, box, o = {}) {
    if (!root) return [];
    const kids = n => n.__ph || (!n.l && !n.r) ? [] : [n.l || { __ph: 1 }, n.r || { __ph: 1 }];
    return VCS.plot.tree(ctx, root, box, Object.assign({ text: n => String(n.k) }, o, { kids, visible: n => !n.__ph && (!o.visible || o.visible(n)) }));
  }
  function drawForest(ctx, roots, box, o = {}) {
    const P = VCS.plot, kids = o.kids || (n => n.c || []), gap = o.gap == null ? 0.7 : o.gap, ws = roots.map(r => P.treeLayout(r, kids).width), tot = ws.reduce((a, b) => a + b, 0) + Math.max(0, roots.length - 1) * gap;
    let x = box.x; const out = [];
    roots.forEach((r, i) => { const w = box.w * ws[i] / tot; out.push(P.tree(ctx, r, { x, y: box.y, w, h: box.h }, Object.assign({ text: n => String(n.k) }, o, { kids }))); x += w + box.w * gap / tot; });
    return out;
  }
  function drawLog(ctx, lines, cur, x, y, o = {}) {
    const P = VCS.plot, th = P.theme(), max = o.max || 12, lh = o.lh || 22, from = Math.max(0, Math.min(cur - Math.floor(max / 2), lines.length - max));
    if (o.title) P.label(ctx, o.title, x, y - lh, { size: 14, weight: 800, color: th.text });
    lines.slice(from, from + max).forEach((t, j) => { const i = from + j; P.label(ctx, t, x, y + j * lh, { size: o.size || 13, mono: o.mono !== false, weight: i === cur ? 800 : 500, color: i === cur ? (o.hl || '#dc2626') : i < cur ? th.text : th.muted }); });
  }

  VCS.ads = {
    bLink, fibLink, consolidateTrace, drawBin, drawForest, drawLog,
    clone, leftistBuild, leftistInsert, leftistDeleteMin, lCheck, rightPath, size,
    binomialBuild, binomialRemoveMin, bCount, bDeg, consolidate,
    fibExample, fibDecrease, fibDeleteMin, fKeys, heapOrdered, fFind,
    pairingBuild, pairingRemoveMin,
    ivInsert, ivDeleteMin, ivDeleteMax, ivValid, ivBuild, IVSEQ,
    mergePlan, mergeCost, loserTree, avlBuild, avlOk, inorder, avlMin, bHashes, bloom, bloomHas, fpRate, optK, bitsFor, trie, compress, suffixTree, stLeaves, stCount, stFind, occurrences, lrs,
    segTree, segInsert, segStab, SEGS, ivTree, ivStab, pstInsert, pstQuery, pstDelete, PTS, kd, kdRange, KDP, area, cover, quadSplit, RECTS,
    RUNS: [200, 300, 400, 500, 600, 700], AVLSEQ: [30, 35, 40, 38, 36, 37, 32], WORDS: ['tree', 'trie', 'try', 'tea', 'ten', 'to'], STR: 'abbab$',
    LSEQ: [12, 7, 20, 3, 15, 9, 25, 5], BSEQ: [9, 4, 15, 7, 2, 11, 6, 13, 8, 3, 10], PSEQ: [30, 45, 22, 50, 12, 55, 60, 52, 18]
  };
})();

/* ---- Complexity: P, NP and reductions (VCS.cx) --------------------------------------------
   CNF formulas are arrays of clauses, each an array of non-zero integers (+i = x_i, −i = ¬x_i).
   Everything here is exact and small enough to brute-force, so the tests can check every claim. */
(function () {
  const VCS = window.VCS;
  const litTrue = (l, a) => a[Math.abs(l)] === undefined ? undefined : (l > 0) === a[Math.abs(l)];
  const evalCNF = (F, a) => F.every(c => c.some(l => litTrue(l, a) === true));
  const litStr = l => (l < 0 ? '¬' : '') + 'x' + Math.abs(l);
  const clauseStr = c => '(' + c.map(litStr).join(' ∨ ') + ')';
  const cnfStr = F => F.map(clauseStr).join(' ∧ ');
  function allAsg(n) { const out = []; for (let m = 0; m < 1 << n; m++) { const a = {}; for (let i = 1; i <= n; i++) a[i] = !!((m >> (n - i)) & 1); out.push(a); } return out; }
  function bruteSAT(F, n) { let count = 0, first = null, checks = 0; for (const a of allAsg(n)) { checks++; if (evalCNF(F, a)) { count++; if (!first) first = a; } } return { count, first, checks }; }
  /* clause state under a partial assignment: sat | conflict | unit | open */
  function clauseState(c, a) {
    if (c.some(l => litTrue(l, a) === true)) return 'sat';
    const free = c.filter(l => litTrue(l, a) === undefined);
    return free.length === 0 ? 'conflict' : free.length === 1 ? 'unit' : 'open';
  }
  /* DPLL with unit propagation, optional pure-literal elimination, branching on the lowest free variable (true first).
     Returns {sat, asg, steps, root, nodes}; each step = {kind, lit, asg, node, made (nodes so far), msg} */
  function dpll(F, n, opt = {}) {
    const pure = opt.pure !== false, steps = []; let made = 0, decisions = 0, conflicts = 0;
    const mk = (lit, kind) => ({ id: made++, lit, kind, kids: [], units: [], st: '' });
    const root = mk(0, 'root');
    const simp = (cls, lit) => cls.filter(c => !c.includes(lit)).map(c => c.filter(l => l !== -lit));
    function rec(cls, asg, node) {
      for (;;) {
        if (cls.some(c => c.length === 0)) { node.st = 'conflict'; conflicts++; steps.push({ kind: 'conflict', asg: { ...asg }, node: node.id, made, msg: 'a clause has every literal false → conflict' }); return null; }
        if (!cls.length) { node.st = 'sat'; steps.push({ kind: 'sat', asg: { ...asg }, node: node.id, made, msg: 'every clause satisfied → SAT' }); return asg; }
        const u = cls.find(c => c.length === 1);
        if (u) { const l = u[0]; asg = { ...asg, [Math.abs(l)]: l > 0 }; node.units.push(l); cls = simp(cls, l); steps.push({ kind: 'unit', lit: l, asg: { ...asg }, node: node.id, made, msg: `unit clause forces ${litStr(l)}` }); continue; }
        if (pure) {
          const lits = new Set(cls.flat()); const p = [...lits].find(l => !lits.has(-l));
          if (p) { asg = { ...asg, [Math.abs(p)]: p > 0 }; node.units.push(p); cls = simp(cls, p); steps.push({ kind: 'pure', lit: p, asg: { ...asg }, node: node.id, made, msg: `${litStr(p)} is pure (never negated) → set it` }); continue; }
        }
        break;
      }
      const v = Math.min(...cls.flat().map(Math.abs));
      for (const l of [v, -v]) {
        const ch = mk(l, 'decide'); node.kids.push(ch); decisions++;
        steps.push({ kind: 'decide', lit: l, asg: { ...asg, [v]: l > 0 }, node: ch.id, made, msg: `decide ${litStr(l)}` });
        const r = rec(simp(cls, l), { ...asg, [v]: l > 0 }, ch);
        if (r) return r;
        if (l > 0) steps.push({ kind: 'backtrack', lit: -l, asg: { ...asg }, node: node.id, made, msg: `backtrack: try ${litStr(-l)}` });
      }
      node.st = node.st || 'conflict'; return null;
    }
    const asg = rec(F.map(c => c.slice()), {}, root);
    return { sat: !!asg, asg, steps, root, nodes: made, decisions, conflicts };
  }
  /* deterministic pseudo-random generator */
  const rng = seed => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  function random3SAT(n, m, seed) { const r = rng(seed), F = []; for (let j = 0; j < m; j++) { const vs = new Set(); while (vs.size < 3) vs.add(1 + Math.floor(r() * n)); F.push([...vs].map(v => r() < 0.5 ? v : -v)); } return F; }
  function phase(n, ms, trials, seed) { return ms.map(m => { let s = 0, work = 0; for (let t = 0; t < trials; t++) { const d = dpll(random3SAT(n, m, seed + 7919 * t + m), n); if (d.sat) s++; work += d.nodes; } return [m, s / trials, work / trials]; }); }
  /* Cook–Levin flavour: 2-coloring-free toy — CNF → 3-CNF by splitting long clauses with fresh variables */
  function to3CNF(F, n) { let next = n; const out = [], notes = []; F.forEach(c => { if (c.length <= 3) { out.push(c.slice()); return; } let rest = c.slice(); const made = []; let y = ++next; made.push([rest[0], rest[1], y]); rest = rest.slice(2); while (rest.length > 2) { const z = ++next; made.push([-y, rest[0], z]); y = z; rest = rest.slice(1); } made.push([-y, ...rest]); out.push(...made); notes.push([c, made]); }); return { F: out, n: next, notes }; }

  /* ---- graphs: vertices 0..n−1, edges [u, v] ---- */
  const adj = (n, E) => { const A = Array.from({ length: n }, () => new Set()); E.forEach(([u, v]) => { A[u].add(v); A[v].add(u); }); return A; };
  const isIndependent = (E, S) => { const s = new Set(S); return E.every(([u, v]) => !(s.has(u) && s.has(v))); };
  const isCover = (E, S) => { const s = new Set(S); return E.every(([u, v]) => s.has(u) || s.has(v)); };
  const isClique = (n, E, S) => { const A = adj(n, E); return S.every((u, i) => S.every((v, j) => i === j || A[u].has(v))); };
  const complementEdges = (n, E) => { const A = adj(n, E), out = []; for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (!A[u].has(v)) out.push([u, v]); return out; };
  function subsets(n) { const out = []; for (let m = 0; m < 1 << n; m++) { const s = []; for (let i = 0; i < n; i++) if ((m >> i) & 1) s.push(i); out.push(s); } return out; }
  const maxIS = (n, E) => subsets(n).filter(s => isIndependent(E, s)).reduce((b, s) => s.length > b.length ? s : b, []);
  const minVC = (n, E) => subsets(n).filter(s => isCover(E, s)).reduce((b, s) => s.length < b.length ? s : b, [...Array(n).keys()]);
  const maxClique = (n, E) => subsets(n).filter(s => isClique(n, E, s)).reduce((b, s) => s.length > b.length ? s : b, []);
  /* 3-SAT → Independent Set: a triangle per clause, conflict edges between x and ¬x; k = number of clauses */
  function sat2is(F) {
    const V = [], E = [], tri = [], conf = [];
    F.forEach((c, j) => c.forEach((l, p) => V.push({ id: V.length, l, j, p })));
    F.forEach((c, j) => { const base = V.findIndex(v => v.j === j); for (let a = 0; a < c.length; a++) for (let b = a + 1; b < c.length; b++) { E.push([base + a, base + b]); tri.push([base + a, base + b]); } });
    for (let u = 0; u < V.length; u++) for (let v = u + 1; v < V.length; v++) if (V[u].j !== V[v].j && V[u].l === -V[v].l) { E.push([u, v]); conf.push([u, v]); }
    return { V, E, tri, conf, k: F.length };
  }
  /* pick one true literal per clause (the first) → an independent set of size k */
  const isFromAsg = (F, G, a) => F.map((c, j) => G.V.find(v => v.j === j && litTrue(v.l, a)).id);
  /* and back: an independent set of size k → set its literals true (others arbitrary = false) */
  function asgFromIS(G, S, n) { const a = {}; for (let i = 1; i <= n; i++) a[i] = false; S.forEach(id => { const l = G.V[id].l; a[Math.abs(l)] = l > 0; }); return a; }

  /* ---- subset sum: DP table, search tree, and the 3-SAT → subset-sum digit reduction ---- */
  function subsetDP(xs, T) {
    const n = xs.length, R = Array.from({ length: n + 1 }, () => new Array(T + 1).fill(false)); R[0][0] = true;
    for (let i = 1; i <= n; i++) for (let s = 0; s <= T; s++) R[i][s] = R[i - 1][s] || (s >= xs[i - 1] && R[i - 1][s - xs[i - 1]]);
    let pick = null; if (R[n][T]) { pick = []; let s = T; for (let i = n; i > 0; i--) if (!R[i - 1][s]) { pick.unshift(i - 1); s -= xs[i - 1]; } }
    return { R, ok: R[n][T], pick, cells: (n + 1) * (T + 1) };
  }
  /* include/exclude search tree in DFS order (include first); stops at the first certificate */
  function subsetSearch(xs, T) {
    const leaves = []; let found = null;
    const root = { s: 0, d: 0, kids: [], path: [] };
    (function go(nd) { if (nd.d === xs.length) { leaves.push(nd); nd.ok = nd.s === T; if (nd.ok && !found) found = nd; return; } for (const inc of [true, false]) { const ch = { s: nd.s + (inc ? xs[nd.d] : 0), d: nd.d + 1, inc, kids: [], path: inc ? nd.path.concat(nd.d) : nd.path }; nd.kids.push(ch); go(ch); } })(root);
    leaves.forEach((l, i) => { l.order = i; });
    return { root, leaves, found, firstAt: found ? found.order + 1 : null, total: leaves.length };
  }
  const verifySubset = (xs, T, idx) => { const ok = new Set(idx).size === idx.length && idx.every(i => i >= 0 && i < xs.length); return { ok: ok && idx.reduce((s, i) => s + xs[i], 0) === T, sum: idx.reduce((s, i) => s + (xs[i] || 0), 0), ops: idx.length + 1 }; };
  function sat2subset(F, n) {
    const k = F.length, D = n + k, rows = [], num = digs => digs.reduce((s, d) => s * 10 + d, 0);
    for (let i = 1; i <= n; i++) for (const pos of [true, false]) { const d = new Array(D).fill(0); d[i - 1] = 1; F.forEach((c, j) => { if (c.includes(pos ? i : -i)) d[n + j] = 1; }); rows.push({ name: (pos ? 'y' : 'z') + i, lit: pos ? i : -i, d, v: num(d) }); }
    for (let j = 0; j < k; j++) for (const s of ['g', 'h']) { const d = new Array(D).fill(0); d[n + j] = 1; rows.push({ name: s + (j + 1), slack: j, d, v: num(d) }); }
    const td = new Array(n).fill(1).concat(new Array(k).fill(3));
    return { rows, target: num(td), td, D };
  }
  /* given a satisfying assignment, choose y_i/z_i, then top up each clause column to 3 with its slacks */
  function subsetFromAsg(F, n, red, a) {
    const pick = []; red.rows.forEach((r, i) => { if (r.lit && (r.lit > 0) === a[Math.abs(r.lit)]) pick.push(i); });
    F.forEach((c, j) => { const have = pick.reduce((s, i) => s + red.rows[i].d[n + j], 0); let need = 3 - have; red.rows.forEach((r, i) => { if (r.slack === j && need > 0) { pick.push(i); need--; } }); });
    return pick.sort((x, y) => x - y);
  }
  function subsetBrute(vals, T) { const n = vals.length; let c = 0; for (let m = 0; m < 1 << n; m++) { let s = 0; for (let i = 0; i < n; i++) if ((m >> i) & 1) s += vals[i]; if (s === T) c++; } return c; }

  /* ---- growth ---- */
  const FUN = [['n', n => n], ['n log₂ n', n => n * Math.log2(n)], ['n²', n => n * n], ['n³', n => n ** 3], ['2ⁿ', n => 2 ** n], ['n!', n => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; }]];
  function fmtTime(ops, rate = 1e9) { const s = ops / rate; if (s < 1e-6) return (s * 1e9).toPrecision(2) + ' ns'; if (s < 1e-3) return (s * 1e6).toPrecision(2) + ' µs'; if (s < 1) return (s * 1e3).toPrecision(2) + ' ms'; if (s < 60) return s.toPrecision(2) + ' s'; if (s < 3600) return (s / 60).toPrecision(2) + ' min'; if (s < 86400) return (s / 3600).toPrecision(2) + ' h'; if (s < 3.156e7) return (s / 86400).toPrecision(2) + ' days'; const y = s / 3.156e7; return (y < 1e6 ? y.toPrecision(2) : y.toExponential(1)) + ' years'; }
  /* largest n solvable within a time budget (seconds) at a given rate */
  function maxN(f, budget, rate = 1e9) { let n = 1; while (n < 1e7 && f(n + 1) <= budget * rate) n++; return n; }
  function maxNfast(f, budget, rate = 1e9) { let lo = 1, hi = 2; while (f(hi) <= budget * rate && hi < 1e15) hi *= 2; while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (f(m) <= budget * rate) lo = m; else hi = m; } return lo; }
  /* Hamiltonian path verifier: a certificate is a vertex order */
  function verifyHamPath(n, E, order) { const A = adj(n, E), perm = new Set(order).size === n && order.length === n; const bad = []; for (let i = 0; i + 1 < order.length; i++) if (!A[order[i]].has(order[i + 1])) bad.push(i); return { ok: perm && !bad.length, perm, bad, checks: order.length - 1 }; }

  /* ---- approximation ---- */
  function matchingVC(n, E) { const used = new Set(), M = [], steps = []; E.forEach(([u, v], i) => { if (!used.has(u) && !used.has(v)) { M.push(i); used.add(u); used.add(v); steps.push({ e: i, take: true }); } else steps.push({ e: i, take: false }); }); return { M, cover: [...used].sort((a, b) => a - b), steps }; }
  function greedyVC(n, E) { let left = E.map((e, i) => i); const C = [], steps = []; while (left.length) { const deg = new Array(n).fill(0); left.forEach(i => { deg[E[i][0]]++; deg[E[i][1]]++; }); const v = deg.indexOf(Math.max(...deg)); C.push(v); steps.push({ v, deg: deg[v] }); left = left.filter(i => E[i][0] !== v && E[i][1] !== v); } return { cover: C, steps }; }
  function greedySetCover(U, S) { const left = new Set(U), pick = [], steps = []; while (left.size) { let best = -1, gain = -1; S.forEach((s, i) => { const g = s[1].filter(x => left.has(x)).length; if (g > gain) { gain = g; best = i; } }); if (gain <= 0) break; pick.push(best); const covered = S[best][1].filter(x => left.has(x)); covered.forEach(x => left.delete(x)); steps.push({ i: best, covered, left: [...left] }); } return { pick, steps }; }
  function optSetCover(U, S) { let best = null; for (let m = 1; m < 1 << S.length; m++) { const idx = []; for (let i = 0; i < S.length; i++) if ((m >> i) & 1) idx.push(i); const cov = new Set(idx.flatMap(i => S[i][1])); if (U.every(x => cov.has(x)) && (!best || idx.length < best.length)) best = idx; } return best; }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const tourLen = (P, t) => t.reduce((s, v, i) => s + dist(P[v], P[t[(i + 1) % t.length]]), 0);
  function primMST(P) { const n = P.length, inT = new Array(n).fill(false), key = new Array(n).fill(Infinity), par = new Array(n).fill(-1), order = []; key[0] = 0; for (let it = 0; it < n; it++) { let u = -1; for (let v = 0; v < n; v++) if (!inT[v] && (u < 0 || key[v] < key[u])) u = v; inT[u] = true; order.push(u); for (let v = 0; v < n; v++) if (!inT[v] && dist(P[u], P[v]) < key[v]) { key[v] = dist(P[u], P[v]); par[v] = u; } } const E = []; order.slice(1).forEach(v => E.push([par[v], v])); return { E, w: E.reduce((s, [a, b]) => s + dist(P[a], P[b]), 0), par, order }; }
  function doubleTree(P) { const M = primMST(P), kids = P.map(() => []); M.E.forEach(([a, b]) => kids[a].push(b)); kids.forEach(k => k.sort((x, y) => x - y)); const walk = [], tour = []; (function go(v) { walk.push(v); tour.push(v); kids[v].forEach(c => { go(c); walk.push(v); }); })(0); return { mst: M, walk, tour, len: tourLen(P, tour), walkLen: 2 * M.w }; }
  function nearestNeighbour(P, s = 0) { const t = [s], left = new Set(P.keys()); left.delete(s); while (left.size) { const u = t[t.length - 1]; let b = -1; left.forEach(v => { if (b < 0 || dist(P[u], P[v]) < dist(P[u], P[b])) b = v; }); t.push(b); left.delete(b); } return { tour: t, len: tourLen(P, t) }; }
  function twoOpt(P, t0) { let t = t0.slice(), improved = true, moves = 0; while (improved) { improved = false; for (let i = 1; i < t.length - 1; i++) for (let j = i + 1; j < t.length; j++) { const a = t[i - 1], b = t[i], c = t[j], d = t[(j + 1) % t.length]; if (dist(P[a], P[c]) + dist(P[b], P[d]) < dist(P[a], P[b]) + dist(P[c], P[d]) - 1e-9) { t = t.slice(0, i).concat(t.slice(i, j + 1).reverse(), t.slice(j + 1)); improved = true; moves++; } } } return { tour: t, len: tourLen(P, t), moves }; }
  function optTour(P) { const n = P.length, rest = [...Array(n).keys()].slice(1); let best = null, bl = Infinity; (function perm(a, k) { if (k === a.length) { const t = [0, ...a], l = tourLen(P, t); if (l < bl - 1e-9) { bl = l; best = t; } return; } for (let i = k; i < a.length; i++) { [a[k], a[i]] = [a[i], a[k]]; perm(a, k + 1); [a[k], a[i]] = [a[i], a[k]]; } })(rest, 0); return { tour: best, len: bl }; }
  function randPts(n, seed) { const r = rng(seed); return Array.from({ length: n }, () => [Math.round(r() * 90 + 5), Math.round(r() * 60 + 5)]); }

  /* examples */
  const DPLL_F = [[-1, 2], [-1, 3], [-2, -3, 4], [-2, -4], [1, 3, 4], [-3, -4, 2]];
  const UNSAT_F = [[1, 2], [1, -2], [-1, 3], [-1, -3]];
  const RED_F = [[1, -2, 3], [-1, 2, 3], [1, 2, -3], [-1, -2, -3]];
  const SS = [5, 8, 3, 11, 6], SS_T = 17;
  const VCG = { n: 8, E: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 6], [5, 6], [5, 7], [6, 7]], pos: [[90, 200], [230, 90], [230, 310], [400, 90], [400, 310], [570, 90], [570, 310], [710, 200]] };
  const SETS = { U: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], S: [['A', [1, 2, 3, 4, 5]], ['B', [6, 7, 8, 9, 10]], ['C', [1, 2, 3, 6, 7, 8]], ['D', [4, 9]], ['E', [5, 10]]] };
  const HAM = { n: 6, E: [[0, 1], [0, 3], [1, 2], [1, 4], [2, 5], [3, 4], [4, 5]], good: [0, 3, 4, 1, 2, 5], bad: [0, 1, 2, 4, 5, 3] };
  /* class map: [problem, class, note] */
  const CLASSES = [['Sorting, shortest paths, 2-SAT, max flow, primality', 'P', 'solved in polynomial time'], ['SAT, 3-SAT, clique, vertex cover, Hamiltonian cycle, subset sum, 3-colouring', 'NP-complete', 'in NP and every NP problem reduces to them'], ['Factoring, graph isomorphism', 'NP (status open)', 'in NP, not known NP-complete or in P'], ['UNSAT, tautology', 'co-NP-complete', 'certificates for “no” answers'], ['TSP optimisation, halting problem', 'NP-hard', 'at least as hard as NP; not necessarily in NP'], ['Generalised chess/Go, QBF', 'PSPACE-complete', 'polynomial space']];
  const KARP = { lab: 'SAT', kids: [{ lab: '3-SAT', kids: [{ lab: 'Independent Set', kids: [{ lab: 'Vertex Cover', kids: [{ lab: 'Set Cover', kids: [] }, { lab: 'Ham. Cycle', kids: [{ lab: 'TSP', kids: [] }] }] }, { lab: 'Clique', kids: [] }] }, { lab: '3-Colouring', kids: [] }, { lab: 'Subset Sum', kids: [{ lab: 'Knapsack', kids: [] }, { lab: 'Partition', kids: [{ lab: 'Bin Packing', kids: [] }] }] }] }] };

  VCS.cx = { litTrue, evalCNF, litStr, clauseStr, cnfStr, allAsg, bruteSAT, clauseState, dpll, rng, random3SAT, phase, to3CNF,
    adj, isIndependent, isCover, isClique, complementEdges, subsets, maxIS, minVC, maxClique, sat2is, isFromAsg, asgFromIS,
    subsetDP, subsetSearch, verifySubset, sat2subset, subsetFromAsg, subsetBrute, FUN, fmtTime, maxN, maxNfast, verifyHamPath,
    matchingVC, greedyVC, greedySetCover, optSetCover, dist, tourLen, primMST, doubleTree, nearestNeighbour, twoOpt, optTour, randPts,
    DPLL_F, UNSAT_F, RED_F, SS, SS_T, VCG, SETS, HAM, CLASSES, KARP };
})();

/* ---- Partial differential equations (VCS.pde) ----------------------------------------------
   Fourier series, PDE classification, and finite-difference solvers for the heat, wave and
   Laplace equations, each paired with an exact series solution for comparison. */
(function () {
  const VCS = window.VCS, PI = Math.PI;
  /* Simpson's rule on [a, b] with n (even) panels */
  function simpson(f, a, b, n = 400) { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; }
  /* periodic test functions on (−π, π) */
  const WAVES = {
    square: { name: 'square wave', f: x => { const y = ((x + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return y === 0 || Math.abs(y) === PI ? 0 : y > 0 ? 1 : -1; }, a: n => 0, b: n => n % 2 ? 4 / (n * PI) : 0, a0: 0 },
    sawtooth: { name: 'sawtooth', f: x => { const y = ((x + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return Math.abs(Math.abs(y) - PI) < 1e-12 ? 0 : y; }, a: n => 0, b: n => 2 * (n % 2 ? 1 : -1) / n, a0: 0 },
    triangle: { name: 'triangle |x|', f: x => { const y = ((x + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return Math.abs(y); }, a: n => n % 2 ? -4 / (PI * n * n) : 0, b: n => 0, a0: PI }
  };
  /* numerical coefficients a0, a_n, b_n over one period (−π, π) */
  function coeffs(f, N) { const a0 = simpson(f, -PI, PI, 2000) / PI, a = [], b = []; for (let n = 1; n <= N; n++) { a.push(simpson(x => f(x) * Math.cos(n * x), -PI, PI, 2000) / PI); b.push(simpson(x => f(x) * Math.sin(n * x), -PI, PI, 2000) / PI); } return { a0, a, b }; }
  const partial = (w, x, N) => { let s = w.a0 / 2; for (let n = 1; n <= N; n++) s += w.a(n) * Math.cos(n * x) + w.b(n) * Math.sin(n * x); return s; };
  /* Gibbs: peak of the square-wave partial sum just right of the jump */
  function gibbs(N) { let m = -Infinity, at = 0; for (let k = 1; k <= 4000; k++) { const x = k * (PI / 2) / 4000, v = partial(WAVES.square, x, N); if (v > m) { m = v; at = x; } } return { peak: m, at, overshoot: (m - 1) / 2 }; }
  const meanSqErr = (w, N) => simpson(x => (w.f(x) - partial(w, x, N)) ** 2, -PI, PI, 4000) / (2 * PI);
  /* Parseval: (1/π)∫f² = a0²/2 + Σ(a² + b²) */
  function parseval(w, N) { const lhs = simpson(x => w.f(x) ** 2, -PI, PI, 4000) / PI; let rhs = w.a0 * w.a0 / 2; for (let n = 1; n <= N; n++) rhs += w.a(n) ** 2 + w.b(n) ** 2; return { lhs, rhs }; }

  /* ---- classification: A u_xx + B u_xy + C u_yy + … = 0 ---- */
  function classify(A, B, C) {
    const D = B * B - 4 * A * C, type = Math.abs(D) < 1e-12 ? 'parabolic' : D > 0 ? 'hyperbolic' : 'elliptic';
    let slopes = []; if (Math.abs(A) > 1e-12 && D >= 0) slopes = D > 0 ? [(B + Math.sqrt(D)) / (2 * A), (B - Math.sqrt(D)) / (2 * A)] : [B / (2 * A)];
    return { D, type, slopes };
  }
  const EXAMPLES = [['Heat u_t = α u_xx', 1, 0, 0, 'parabolic'], ['Wave u_tt = c² u_xx', 1, 0, -1, 'hyperbolic'], ['Laplace u_xx + u_yy = 0', 1, 0, 1, 'elliptic'], ['Tricomi y u_xx + u_yy (y > 0)', 1, 0, 1, 'elliptic'], ['u_xx + 4u_xy + 3u_yy', 1, 4, 3, 'hyperbolic'], ['u_xx + 2u_xy + u_yy', 1, 2, 1, 'parabolic']];

  /* ---- heat equation u_t = α u_xx on [0, L], u(0) = u(L) = 0 ---- */
  const L = 1, ALPHA = 1;
  const tent = x => 100 * (1 - Math.abs(2 * x - 1));  /* peak 100 at x = 1/2 */
  const sineCoef = (f, n, Lh = L) => 2 / Lh * simpson(x => f(x) * Math.sin(n * PI * x / Lh), 0, Lh, 1000);
  const tentB = n => 800 * Math.sin(n * PI / 2) / (n * n * PI * PI);  /* exact sine coefficients of the tent */
  function heatExact(x, t, N = 60, a = ALPHA, B = tentB) { let s = 0; for (let n = 1; n <= N; n++) s += B(n) * Math.exp(-a * (n * PI / L) ** 2 * t) * Math.sin(n * PI * x / L); return s; }
  /* explicit FTCS: u_i^{k+1} = u_i + r(u_{i−1} − 2u_i + u_{i+1}), r = αΔt/Δx² */
  function ftcs(u0, r, steps) { let u = u0.slice(); const out = [u.slice()]; for (let k = 0; k < steps; k++) { const v = u.slice(); for (let i = 1; i < u.length - 1; i++) v[i] = u[i] + r * (u[i - 1] - 2 * u[i] + u[i + 1]); u = v; out.push(u.slice()); } return out; }
  /* tridiagonal solve (Thomas algorithm): a sub, b diag, c super, d rhs */
  function thomas(a, b, c, d) { const n = d.length, cp = new Array(n), dp = new Array(n), x = new Array(n); cp[0] = c[0] / b[0]; dp[0] = d[0] / b[0]; for (let i = 1; i < n; i++) { const m = b[i] - a[i] * cp[i - 1]; cp[i] = c[i] / m; dp[i] = (d[i] - a[i] * dp[i - 1]) / m; } x[n - 1] = dp[n - 1]; for (let i = n - 2; i >= 0; i--) x[i] = dp[i] - cp[i] * x[i + 1]; return x; }
  /* θ-scheme: θ = 1 backward Euler (BTCS), θ = 1/2 Crank–Nicolson; Dirichlet zero ends */
  function theta(u0, r, steps, th) { let u = u0.slice(); const m = u.length - 2, out = [u.slice()]; for (let k = 0; k < steps; k++) { const a = new Array(m).fill(-th * r), b = new Array(m).fill(1 + 2 * th * r), c = new Array(m).fill(-th * r), d = []; a[0] = 0; c[m - 1] = 0; for (let i = 1; i <= m; i++) d.push(u[i] + (1 - th) * r * (u[i - 1] - 2 * u[i] + u[i + 1])); const x = thomas(a, b, c, d); u = [0, ...x, 0]; out.push(u.slice()); } return out; }
  const grid = n => Array.from({ length: n + 1 }, (_, i) => i / n);
  /* amplification factor of mode k for FTCS: G = 1 − 4r sin²(kπΔx/2) */
  const ampFTCS = (r, k, n) => 1 - 4 * r * Math.sin(k * PI / (2 * n)) ** 2;
  const ampCN = (r, k, n) => { const s = 2 * r * Math.sin(k * PI / (2 * n)) ** 2; return (1 - s) / (1 + s); };

  /* ---- wave equation u_tt = c² u_xx on [0, 1], fixed ends, plucked at p ---- */
  const pluck = (x, p = 0.3, h = 1) => x <= p ? h * x / p : h * (1 - x) / (1 - p);
  const oddExt = (f, x) => { let y = ((x % 2) + 2) % 2; return y <= 1 ? f(y) : -f(2 - y); };
  const dAlembert = (f, x, t, c = 1) => 0.5 * (oddExt(f, x - c * t) + oddExt(f, x + c * t));
  /* leapfrog: u^{k+1} = 2u^k − u^{k−1} + C²(u_{i−1} − 2u_i + u_{i+1}); first step with zero velocity */
  function waveFD(u0, C, steps) { const n = u0.length - 1, C2 = C * C; let prev = u0.slice(), cur = u0.slice(); for (let i = 1; i < n; i++) cur[i] = u0[i] + 0.5 * C2 * (u0[i - 1] - 2 * u0[i] + u0[i + 1]); const out = [prev.slice(), cur.slice()]; for (let k = 1; k < steps; k++) { const nx = cur.slice(); for (let i = 1; i < n; i++) nx[i] = 2 * cur[i] - prev[i] + C2 * (cur[i - 1] - 2 * cur[i] + cur[i + 1]); nx[0] = nx[n] = 0; prev = cur; cur = nx; out.push(cur.slice()); } return out; }
  const pluckB = (n, p = 0.3, h = 1) => 2 * h * Math.sin(n * PI * p) / (n * n * PI * PI * p * (1 - p));
  const modeFreq = (n, c = 1, Ls = 1) => n * c / (2 * Ls);
  /* share of the string’s energy in each of the first N modes, relative to the total ∫u_x² = h²/(p(1−p)) for the exact pluck (energy ∝ n²Aₙ²·π²/2) */
  const energyShare = (N, p = 0.3, h = 1) => { const tot = h * h / (p * (1 - p)), out = []; for (let n = 1; n <= N; n++) out.push(n * n * PI * PI * pluckB(n, p, h) ** 2 / 2 / tot); return out; };

  /* ---- Laplace on the unit square: top edge T, other edges 0 ---- */
  function plate(n, top = 100) { const u = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0)); for (let i = 0; i <= n; i++) u[n][i] = top; return u; }  /* u[j][i]: j = y index (n = top) */
  function relax(n, method, omega = 1.5, tol = 1e-4, maxIt = 20000, top = 100, snapAt = []) {
    let u = plate(n, top), it = 0, diff = Infinity; const hist = [], snaps = {};
    while (diff > tol && it < maxIt) {
      diff = 0;
      if (method === 'jacobi') {
        const v = u.map(r => r.slice());
        for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) { v[j][i] = 0.25 * (u[j - 1][i] + u[j + 1][i] + u[j][i - 1] + u[j][i + 1]); diff = Math.max(diff, Math.abs(v[j][i] - u[j][i])); }
        u = v;
      } else {
        for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) { const gs = 0.25 * (u[j - 1][i] + u[j + 1][i] + u[j][i - 1] + u[j][i + 1]), nv = method === 'sor' ? u[j][i] + omega * (gs - u[j][i]) : gs; diff = Math.max(diff, Math.abs(nv - u[j][i])); u[j][i] = nv; }
      }
      it++; hist.push(diff); if (snapAt.includes(it)) snaps[it] = u.map(r => r.slice());
    }
    return { u, it, hist, snaps };
  }
  const omegaOpt = n => 2 / (1 + Math.sin(PI / n));
  function laplaceExact(x, y, top = 100, N = 199) { let s = 0; for (let k = 1; k <= N; k += 2) { const a = k * PI; s += 4 * top / a * Math.sin(a * x) * (y === 1 ? 1 : Math.exp(a * (y - 1)) * (1 - Math.exp(-2 * a * y)) / (1 - Math.exp(-2 * a))); } return s; }
  /* mean-value property check: interior value = average of its four neighbours */
  const residual = u => { const n = u.length - 1; let m = 0; for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) m = Math.max(m, Math.abs(u[j][i] - 0.25 * (u[j - 1][i] + u[j + 1][i] + u[j][i - 1] + u[j][i + 1]))); return m; };
  /* colour ramp 0..1 → blue → red */
  function heat(v) { v = Math.max(0, Math.min(1, v)); const stops = [[37, 99, 235], [8, 145, 178], [22, 163, 74], [234, 179, 8], [220, 38, 38]], p = v * 4, k = Math.min(3, Math.floor(p)), t = p - k, A = stops[k], B = stops[k + 1]; return `rgb(${A.map((c, i) => Math.round(c + (B[i] - c) * t)).join(',')})`; }

  VCS.pde = { simpson, WAVES, coeffs, partial, gibbs, meanSqErr, parseval, classify, EXAMPLES, L, ALPHA, tent, sineCoef, tentB, heatExact, ftcs, thomas, theta, grid, ampFTCS, ampCN,
    pluck, oddExt, dAlembert, waveFD, pluckB, modeFreq, energyShare, plate, relax, omegaOpt, laplaceExact, residual, heat };
})();

/* ---------- Sorting & hashing: instrumented comparison sorts (insertion, merge, quick, heap) with step traces, the n log n decision-tree bound, stability, counting, radix and bucket sorts, hash functions, chaining and open addressing with probe sequences, load factors and resizing ---------- */
(function () {
  const VCS = window.VCS;
  const SH = {};
  SH.rng = function (seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  SH.randArr = (n, seed, max = 99) => { const r = SH.rng(seed); return Array.from({ length: n }, () => 1 + Math.floor(r() * max)); };
  SH.DATA = [29, 14, 47, 8, 35, 21, 52, 3];
  SH.isSorted = a => a.every((v, i) => !i || a[i - 1] <= v);
  /* every sort records steps {a, hl:{idx:colour-key}, msg, cmp, mv} and returns {out, steps, cmp, mv} */
  function rec(st, a, hl, msg, c) { st.push({ a: a.slice(), hl: Object.assign({}, hl), msg, cmp: c.cmp, mv: c.mv, done: (c.done || []).slice() }); }
  SH.insertion = function (inp, trace = true) {
    const a = inp.slice(), st = [], c = { cmp: 0, mv: 0, done: [] };
    if (trace) rec(st, a, {}, 'start: the first element alone is a sorted prefix', c);
    for (let i = 1; i < a.length; i++) {
      const key = a[i]; let j = i - 1;
      if (trace) rec(st, a, { [i]: 'key' }, `take key ${key} (index ${i}); shift larger items right`, c);
      while (j >= 0) { c.cmp++; if (a[j] > key) { a[j + 1] = a[j]; c.mv++; j--; if (trace) rec(st, a, { [j + 1]: 'cmp', [j + 2]: 'move' }, `${a[j + 2]} > ${key}: shift right`, c); } else break; }
      a[j + 1] = key; c.mv++;
      if (trace) rec(st, a, { [j + 1]: 'place' }, `insert ${key} at index ${j + 1}; prefix 0..${i} sorted`, c);
    }
    c.done = a.map((_, i) => i); if (trace) rec(st, a, {}, `sorted: ${c.cmp} comparisons, ${c.mv} moves`, c);
    return { out: a, steps: st, cmp: c.cmp, mv: c.mv };
  };
  SH.merge = function (inp, trace = true) {
    const a = inp.slice(), st = [], c = { cmp: 0, mv: 0 }, tmp = a.slice();
    let depth = 0;
    if (trace) rec(st, a, {}, 'start: split into halves until single items', c);
    function ms(lo, hi, d) {
      depth = Math.max(depth, d); if (hi - lo < 1) return;
      const mid = (lo + hi) >> 1; ms(lo, mid, d + 1); ms(mid + 1, hi, d + 1);
      let i = lo, j = mid + 1, k = lo;
      while (i <= mid && j <= hi) { c.cmp++; tmp[k++] = a[i] <= a[j] ? a[i++] : a[j++]; }
      while (i <= mid) tmp[k++] = a[i++]; while (j <= hi) tmp[k++] = a[j++];
      for (k = lo; k <= hi; k++) { a[k] = tmp[k]; c.mv++; }
      if (trace) { const hl = {}; for (k = lo; k <= hi; k++) hl[k] = k <= mid ? 'left' : 'right'; rec(st, a, hl, `merge [${lo}..${mid}] + [${mid + 1}..${hi}] → ${a.slice(lo, hi + 1).join(' ')}`, c); }
    }
    ms(0, a.length - 1, 0); c.done = a.map((_, i) => i);
    if (trace) rec(st, a, {}, `sorted: ${c.cmp} comparisons, recursion depth ${depth}`, c);
    return { out: a, steps: st, cmp: c.cmp, mv: c.mv, depth };
  };
  SH.quick = function (inp, pivot = 'last', trace = true, seed = 7) {
    const a = inp.slice(), st = [], c = { cmp: 0, mv: 0, done: [] }, r = SH.rng(seed); let depth = 0, maxDepth = 0;
    if (trace) rec(st, a, {}, `start: Lomuto partition, pivot = ${pivot}`, c);
    const sw = (i, j) => { if (i !== j) { const t = a[i]; a[i] = a[j]; a[j] = t; c.mv++; } };
    function qs(lo, hi) {
      if (lo > hi) return; if (lo === hi) { c.done.push(lo); return; }
      depth++; maxDepth = Math.max(maxDepth, depth);
      if (pivot === 'random') sw(lo + Math.floor(r() * (hi - lo + 1)), hi);
      else if (pivot === 'median3') { const m = (lo + hi) >> 1; const t = [[a[lo], lo], [a[m], m], [a[hi], hi]].sort((x, y) => x[0] - y[0]); sw(t[1][1], hi); }
      const p = a[hi]; let i = lo;
      if (trace) rec(st, a, { [hi]: 'pivot' }, `partition [${lo}..${hi}] around pivot ${p}`, c);
      for (let j = lo; j < hi; j++) { c.cmp++; if (a[j] < p) { sw(i, j); i++; } }
      sw(i, hi); c.done.push(i);
      if (trace) { const hl = { [i]: 'place' }; for (let k = lo; k < i; k++) hl[k] = 'left'; for (let k = i + 1; k <= hi; k++) hl[k] = 'right'; rec(st, a, hl, `pivot ${p} lands at index ${i}: ${i - lo} smaller left, ${hi - i} larger right`, c); }
      qs(lo, i - 1); qs(i + 1, hi); depth--;
    }
    qs(0, a.length - 1); c.done = a.map((_, i) => i);
    if (trace) rec(st, a, {}, `sorted: ${c.cmp} comparisons, ${c.mv} swaps, recursion depth ${maxDepth}`, c);
    return { out: a, steps: st, cmp: c.cmp, mv: c.mv, depth: maxDepth };
  };
  SH.heap = function (inp, trace = true) {
    const a = inp.slice(), n = a.length, st = [], c = { cmp: 0, mv: 0, done: [] };
    const sw = (i, j) => { const t = a[i]; a[i] = a[j]; a[j] = t; c.mv++; };
    function sift(i, m) { for (;;) { const l = 2 * i + 1, r = l + 1; let b = i; if (l < m) { c.cmp++; if (a[l] > a[b]) b = l; } if (r < m) { c.cmp++; if (a[r] > a[b]) b = r; } if (b === i) return; sw(i, b); i = b; } }
    if (trace) rec(st, a, {}, 'start: view the array as a complete binary tree', c);
    for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n);
    if (trace) rec(st, a, { 0: 'pivot' }, `max-heap built bottom-up (${c.cmp} comparisons): largest ${a[0]} at the root`, c);
    for (let m = n - 1; m > 0; m--) { sw(0, m); c.done.push(m); sift(0, m); if (trace) rec(st, a, { 0: 'pivot', [m]: 'place' }, `swap root to index ${m}, sift down: heap size ${m}`, c); }
    c.done = a.map((_, i) => i); if (trace) rec(st, a, {}, `sorted: ${c.cmp} comparisons, ${c.mv} swaps`, c);
    return { out: a, steps: st, cmp: c.cmp, mv: c.mv };
  };
  SH.SORTS = { insertion: SH.insertion, merge: SH.merge, quick: (a, t) => SH.quick(a, 'last', t), heap: SH.heap };
  SH.log2fact = n => { let s = 0; for (let k = 2; k <= n; k++) s += Math.log2(k); return s; };
  SH.lowerBound = n => Math.ceil(SH.log2fact(n) - 1e-9);
  SH.avgCmp = function (alg, n, trials = 20, seed = 11, kind = 'random') {
    let s = 0;
    for (let t = 0; t < trials; t++) {
      let a = SH.randArr(n, seed + t * 97, 100000);
      if (kind === 'sorted') a.sort((x, y) => x - y); else if (kind === 'reversed') a.sort((x, y) => y - x);
      s += (alg === 'quick-random' ? SH.quick(a, 'random', false, seed + t) : alg === 'quick' ? SH.quick(a, 'last', false) : SH.SORTS[alg](a, false)).cmp;
    }
    return s / trials;
  };
  /* stability: sort records [key, tag] by key */
  SH.stableCheck = function (alg) {
    const recs = [[3, 'a'], [1, 'b'], [3, 'c'], [2, 'd'], [1, 'e'], [2, 'f'], [3, 'g']];
    let out;
    if (alg === 'insertion' || alg === 'merge') {
      const a = recs.slice();
      if (alg === 'insertion') { for (let i = 1; i < a.length; i++) { const k = a[i]; let j = i - 1; while (j >= 0 && a[j][0] > k[0]) { a[j + 1] = a[j]; j--; } a[j + 1] = k; } out = a; }
      else { const ms = x => { if (x.length < 2) return x; const m = x.length >> 1, l = ms(x.slice(0, m)), r = ms(x.slice(m)), o = []; let i = 0, j = 0; while (i < l.length && j < r.length) o.push(l[i][0] <= r[j][0] ? l[i++] : r[j++]); return o.concat(l.slice(i), r.slice(j)); }; out = ms(a); }
    } else {
      const a = recs.slice(), n = a.length; const sw = (i, j) => { const t = a[i]; a[i] = a[j]; a[j] = t; };
      if (alg === 'heap') { const sift = (i, m) => { for (;;) { const l = 2 * i + 1, r = l + 1; let b = i; if (l < m && a[l][0] > a[b][0]) b = l; if (r < m && a[r][0] > a[b][0]) b = r; if (b === i) return; sw(i, b); i = b; } }; for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n); for (let m = n - 1; m > 0; m--) { sw(0, m); sift(0, m); } }
      else { const qs = (lo, hi) => { if (lo >= hi) return; const p = a[hi][0]; let i = lo; for (let j = lo; j < hi; j++) if (a[j][0] < p) { sw(i, j); i++; } sw(i, hi); qs(lo, i - 1); qs(i + 1, hi); }; qs(0, n - 1); }
      out = a;
    }
    const stable = out.every((r, i) => !i || out[i - 1][0] < r[0] || out[i - 1][1] < r[1]);
    return { inp: recs, out, stable };
  };
  /* ---- linear-time sorts ---- */
  SH.CDATA = [4, 1, 3, 4, 0, 2, 1, 4, 3, 1];
  SH.counting = function (a, k) {
    const cnt = Array(k + 1).fill(0); a.forEach(v => cnt[v]++);
    const counts = cnt.slice(); for (let i = 1; i <= k; i++) cnt[i] += cnt[i - 1];
    const prefix = cnt.slice(), out = Array(a.length).fill(null), place = [];
    for (let i = a.length - 1; i >= 0; i--) { cnt[a[i]]--; out[cnt[a[i]]] = a[i]; place.push({ i, v: a[i], pos: cnt[a[i]], out: out.slice() }); }
    return { counts, prefix, out, place, ops: a.length * 2 + k + 1 };
  };
  SH.RDATA = [170, 45, 75, 90, 802, 24, 2, 66];
  SH.radix = function (a, base = 10) {
    const mx = Math.max(...a); let e = 1; const passes = []; let cur = a.slice();
    while (Math.floor(mx / e) > 0) {
      const b = Array.from({ length: base }, () => []); cur.forEach(v => b[Math.floor(v / e) % base].push(v));
      cur = [].concat(...b); passes.push({ e, buckets: b.map(x => x.slice()), out: cur.slice() }); e *= base;
    }
    return { passes, out: cur, d: passes.length };
  };
  SH.BDATA = [0.78, 0.17, 0.39, 0.26, 0.72, 0.94, 0.21, 0.12, 0.23, 0.68];
  SH.bucket = function (a, nb = a.length) {
    const b = Array.from({ length: nb }, () => []); a.forEach(v => b[Math.min(nb - 1, Math.floor(v * nb))].push(v));
    let cmp = 0; const sorted = b.map(x => { const r = SH.insertion(x, false); cmp += r.cmp; return r.out; });
    return { buckets: b.map(x => x.slice()), sorted, out: [].concat(...sorted), cmp };
  };
  /* ---- hashing ---- */
  SH.HKEYS = [27, 18, 29, 28, 39, 13, 16, 42, 17];
  SH.M = 11;
  SH.hDiv = (k, m) => ((k % m) + m) % m;
  SH.hMul = (k, m, A = (Math.sqrt(5) - 1) / 2) => Math.floor(m * ((k * A) % 1));
  SH.h2 = (k, m) => 1 + (k % (m - 2)); /* never 0; m prime so coprime */
  SH.probe = function (kind, k, i, m) {
    const h = SH.hDiv(k, m);
    if (kind === 'linear') return (h + i) % m;
    if (kind === 'quadratic') return (h + i + 3 * i * i) % m;
    return (h + i * SH.h2(k, m)) % m;
  };
  /* insert keys into a table, recording probe sequences */
  SH.openInsert = function (keys, m, kind) {
    const T = Array(m).fill(null), log = []; let total = 0;
    for (const k of keys) {
      const seq = []; let ok = false;
      for (let i = 0; i < m; i++) { const p = SH.probe(kind, k, i, m); seq.push(p); if (T[p] === null) { T[p] = k; ok = true; break; } }
      total += seq.length; log.push({ k, seq, ok, T: T.slice() });
    }
    return { T, log, total, avg: total / keys.length };
  };
  SH.chainInsert = function (keys, m) {
    const T = Array.from({ length: m }, () => []), log = [];
    for (const k of keys) { const h = SH.hDiv(k, m); T[h].push(k); log.push({ k, h, T: T.map(c => c.slice()) }); }
    const lens = T.map(c => c.length);
    return { T, log, lens, maxLen: Math.max(...lens), avgSucc: T.reduce((s, c) => s + c.length * (c.length + 1) / 2, 0) / keys.length };
  };
  SH.search = function (T, k, m, kind) { for (let i = 0; i < m; i++) { const p = SH.probe(kind, k, i, m); if (T[p] === null) return { found: false, probes: i + 1 }; if (T[p] === k) return { found: true, probes: i + 1 }; } return { found: false, probes: m }; };
  SH.clusters = T => { const out = []; let run = 0; const m = T.length; for (let i = 0; i < m; i++) { if (T[i] !== null) run++; else { if (run) out.push(run); run = 0; } } if (run) { if (T[0] !== null && out.length && T[m - 1] !== null && run < m) out[0] += run; else out.push(run); } return out; };
  /* theory */
  SH.theory = {
    chainS: a => 1 + a / 2, chainU: a => 1 + a,
    linS: a => 0.5 * (1 + 1 / (1 - a)), linU: a => 0.5 * (1 + 1 / ((1 - a) * (1 - a))),
    uniS: a => (1 / a) * Math.log(1 / (1 - a)), uniU: a => 1 / (1 - a)
  };
  /* Monte-Carlo average probes: fill table of size m to load a with random keys, then measure */
  SH.measure = function (kind, m, a, seed = 5) {
    const r = SH.rng(seed), n = Math.floor(a * m), keys = new Set(); while (keys.size < n) keys.add(Math.floor(r() * 1e9));
    const ks = [...keys];
    if (kind === 'chain') { const C = SH.chainInsert(ks, m); let u = 0; for (let t = 0; t < 2000; t++) u += 1 + C.T[SH.hDiv(Math.floor(r() * 1e9), m)].length; return { succ: C.avgSucc, uns: u / 2000 }; }
    const T = Array(m).fill(null); let succ = 0;
    for (const k of ks) { for (let i = 0; i < m; i++) { const p = SH.probe(kind, k, i, m); if (T[p] === null) { T[p] = k; succ += i + 1; break; } } }
    let u = 0, cnt = 0; for (let t = 0; t < 2000; t++) { let k; do k = Math.floor(r() * 1e9); while (keys.has(k)); u += SH.search(T, k, m, kind).probes; cnt++; }
    return { succ: succ / n, uns: u / cnt };
  };
  /* resizing by doubling: total copy work and per-insert amortised cost */
  SH.resize = function (n, cap0 = 4, maxLoad = 0.75) {
    let cap = cap0, size = 0, copies = 0; const ev = [];
    for (let i = 1; i <= n; i++) { if ((size + 1) / cap > maxLoad) { copies += size; ev.push({ at: i, from: cap, to: cap * 2, moved: size }); cap *= 2; } size++; }
    return { cap, copies, ev, amort: (n + copies) / n };
  };
  /* string hashing: polynomial rolling hash */
  SH.polyHash = (s, B = 31, m = 1000003) => { let h = 0; for (const ch of s) h = (h * B + ch.charCodeAt(0)) % m; return h; };
  SH.universal = (k, a, b, p, m) => ((a * k + b) % p) % m;
  SH.colour = { key: '#d97706', cmp: '#7c3aed', move: '#dc2626', place: '#16a34a', pivot: '#dc2626', left: '#2563eb', right: '#0d9488' };
  VCS.sh = SH;
})();

/* ---------- Design principles & patterns: SOLID measured on real classes (LCOM4 cohesion, change impact, a Liskov contract test, interface stubs, dependency direction), creational and structural patterns as working objects (factory, abstract factory, builder, singleton, prototype, adapter, decorator, composite, facade, proxy) and behavioural patterns with traces (strategy, observer, command with undo/redo, state, template method, iterator, chain of responsibility) ---------- */
(function () {
  const VCS = window.VCS;
  const DP = {};
  /* ===== SOLID ===== */
  /* LCOM4: connected components of methods linked by a shared field or a call */
  DP.lcom4 = function (cls) {
    const ms = Object.keys(cls.methods), par = {}; ms.forEach(m => par[m] = m);
    const find = x => par[x] === x ? x : (par[x] = find(par[x])), uni = (a, b) => { par[find(a)] = find(b); };
    const edges = [];
    for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
      const a = cls.methods[ms[i]], b = cls.methods[ms[j]], share = a.fields.filter(f => b.fields.includes(f));
      if (share.length || (a.calls || []).includes(ms[j]) || (b.calls || []).includes(ms[i])) { uni(ms[i], ms[j]); edges.push([ms[i], ms[j], share.join(', ') || 'call']); }
    }
    const groups = {}; ms.forEach(m => (groups[find(m)] = groups[find(m)] || []).push(m));
    const comps = Object.values(groups).map(g => ({ methods: g, fields: [...new Set(g.flatMap(m => cls.methods[m].fields))] }));
    let p = 0, q = 0; for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) { const s = cls.methods[ms[i]].fields.some(f => cls.methods[ms[j]].fields.includes(f)); s ? q++ : p++; }
    return { lcom4: comps.length, comps, edges, lcom1: Math.max(0, p - q), p, q };
  };
  DP.GOD = { name: 'ReportManager', fields: ['rows', 'filters', 'template', 'pageSize', 'smtpHost', 'outbox'], methods: {
    loadRows: { fields: ['rows'] }, applyFilters: { fields: ['rows', 'filters'] }, addFilter: { fields: ['filters'] },
    renderPdf: { fields: ['template', 'pageSize'] }, setTemplate: { fields: ['template'] },
    sendEmail: { fields: ['smtpHost', 'outbox'] }, queueEmail: { fields: ['outbox'] } } };
  DP.split = cls => DP.lcom4(cls).comps.map((c, k) => ({ name: ['ReportData', 'PdfRenderer', 'EmailSender'][k] || 'Part' + k, fields: c.fields, methods: Object.fromEntries(c.methods.map(m => [m, cls.methods[m]])) }));
  /* OCP: adding a new shape to a switch-based design vs a polymorphic design */
  DP.SHAPES = { circle: { r: 1.5 }, rect: { w: 4, h: 2.5 }, triangle: { a: 3, b: 4, c: 5 } };
  DP.areaSwitch = function (kind, p) {
    switch (kind) { case 'circle': return Math.PI * p.r * p.r; case 'rect': return p.w * p.h; case 'triangle': { const s = (p.a + p.b + p.c) / 2; return Math.sqrt(s * (s - p.a) * (s - p.b) * (s - p.c)); } default: throw new Error('unknown shape ' + kind); }
  };
  class Shape { area() { throw new Error('abstract'); } perimeter() { throw new Error('abstract'); } }
  class Circle extends Shape { constructor(r) { super(); this.r = r; } area() { return Math.PI * this.r ** 2; } perimeter() { return 2 * Math.PI * this.r; } }
  class Rect extends Shape { constructor(w, h) { super(); this.w = w; this.h = h; } area() { return this.w * this.h; } perimeter() { return 2 * (this.w + this.h); } }
  class Triangle extends Shape { constructor(a, b, c) { super(); Object.assign(this, { a, b, c }); } area() { const s = (this.a + this.b + this.c) / 2; return Math.sqrt(s * (s - this.a) * (s - this.b) * (s - this.c)); } perimeter() { return this.a + this.b + this.c; } }
  class Hexagon extends Shape { constructor(s) { super(); this.s = s; } area() { return 3 * Math.sqrt(3) / 2 * this.s ** 2; } perimeter() { return 6 * this.s; } }
  DP.shapes = () => [new Circle(1.5), new Rect(4, 2.5), new Triangle(3, 4, 5)];
  DP.Hexagon = Hexagon;
  DP.totalArea = list => list.reduce((s, x) => s + x.area(), 0); /* never changes when new shapes appear */
  /* change impact: operations × variants grid; a new variant touches every switch in the switch design, a new operation touches every class in the OO design */
  DP.impact = function (ops, variants) {
    return { switchNewVariant: ops, switchNewOp: 1, ooNewVariant: 0, ooNewOp: variants, ooNewVariantFiles: 1 };
  };
  /* LSP: rectangle/square contract test */
  class RectL { constructor() { this.w = 0; this.h = 0; } setWidth(w) { this.w = w; } setHeight(h) { this.h = h; } area() { return this.w * this.h; } }
  class SquareL extends RectL { setWidth(w) { this.w = w; this.h = w; } setHeight(h) { this.w = h; this.h = h; } }
  DP.lspTest = function () {
    return [['Rectangle', RectL], ['Square extends Rectangle', SquareL]].map(([name, K]) => { const r = new K(); r.setWidth(5); r.setHeight(4); return { name, area: r.area(), pass: r.area() === 20 }; });
  };
  /* ISP: fat interface → stub methods each client must write */
  DP.FAT = ['print', 'scan', 'fax', 'staple'];
  DP.CLIENTS = { BasicPrinter: ['print'], OfficeCopier: ['print', 'scan', 'staple'], AllInOne: ['print', 'scan', 'fax', 'staple'], ScannerApp: ['scan'] };
  DP.isp = function () {
    const rows = Object.entries(DP.CLIENTS).map(([c, needs]) => ({ client: c, needs, stubs: DP.FAT.filter(m => !needs.includes(m)) }));
    return { rows, stubs: rows.reduce((s, r) => s + r.stubs.length, 0) };
  };
  /* DIP: dependency direction; instability I = Ce/(Ca+Ce) */
  DP.DEPS = {
    before: { OrderService: ['MySqlOrderRepo', 'SmtpMailer'], MySqlOrderRepo: [], SmtpMailer: [], Controller: ['OrderService'] },
    after: { OrderService: ['OrderRepo', 'Mailer'], MySqlOrderRepo: ['OrderRepo'], SmtpMailer: ['Mailer'], Controller: ['OrderService'], OrderRepo: [], Mailer: [] }
  };
  DP.ABSTRACT = ['OrderRepo', 'Mailer'];
  DP.instability = function (g) {
    const out = {}; Object.keys(g).forEach(m => { const ce = g[m].length, ca = Object.keys(g).filter(x => g[x].includes(m)).length; out[m] = { ca, ce, I: ca + ce ? ce / (ca + ce) : 0 }; });
    return out;
  };
  /* distance from the main sequence D = |A + I − 1| (A = 1 for abstractions) */
  DP.distance = function (g) { const I = DP.instability(g), out = {}; Object.keys(g).forEach(m => { const A = DP.ABSTRACT.includes(m) ? 1 : 0; out[m] = { A, I: I[m].I, D: Math.abs(A + I[m].I - 1) }; }); return out; };
  /* ===== creational & structural ===== */
  /* factory: registry of constructors by name */
  DP.makeShape = function (kind, ...a) { const R = { circle: Circle, rect: Rect, triangle: Triangle, hexagon: Hexagon }; if (!R[kind]) throw new Error('no shape ' + kind); return new R[kind](...a); };
  /* abstract factory: themed widget families */
  DP.THEMES = {
    light: { button: () => ({ kind: 'Button', theme: 'light', bg: '#ffffff', fg: '#111827' }), checkbox: () => ({ kind: 'Checkbox', theme: 'light', bg: '#f3f4f6', fg: '#111827' }), dialog: () => ({ kind: 'Dialog', theme: 'light', bg: '#ffffff', fg: '#111827' }) },
    dark: { button: () => ({ kind: 'Button', theme: 'dark', bg: '#1f2937', fg: '#f9fafb' }), checkbox: () => ({ kind: 'Checkbox', theme: 'dark', bg: '#374151', fg: '#f9fafb' }), dialog: () => ({ kind: 'Dialog', theme: 'dark', bg: '#111827', fg: '#f9fafb' }) }
  };
  DP.buildScreen = factory => [factory.button(), factory.checkbox(), factory.dialog()];
  DP.consistent = widgets => widgets.every(w => w.theme === widgets[0].theme);
  /* builder: assemble a request step by step with validation */
  DP.RequestBuilder = class {
    constructor() { this.r = { method: 'GET', url: null, headers: {}, query: {}, body: null, timeout: 30 }; this.log = []; }
    url(u) { this.r.url = u; this.log.push(`url(${u})`); return this; }
    method(m) { this.r.method = m; this.log.push(`method(${m})`); return this; }
    header(k, v) { this.r.headers[k] = v; this.log.push(`header(${k})`); return this; }
    query(k, v) { this.r.query[k] = v; this.log.push(`query(${k}=${v})`); return this; }
    json(b) { this.r.body = JSON.stringify(b); this.r.headers['Content-Type'] = 'application/json'; this.log.push('json(body)'); return this; }
    timeout(s) { this.r.timeout = s; this.log.push(`timeout(${s})`); return this; }
    build() {
      const errs = []; if (!this.r.url) errs.push('url is required'); if (this.r.method === 'GET' && this.r.body) errs.push('GET cannot have a body'); if (this.r.timeout <= 0) errs.push('timeout must be positive');
      if (errs.length) return { ok: false, errs, log: this.log.slice() };
      const qs = Object.entries(this.r.query).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
      return { ok: true, req: Object.freeze({ ...this.r, full: this.r.url + (qs ? '?' + qs : '') }), log: this.log.slice() };
    }
  };
  /* singleton: count instances */
  DP.singletonDemo = function (requests = 5) {
    let created = 0; class Config { constructor() { created++; this.values = { region: 'west' }; } }
    const plain = Array.from({ length: requests }, () => new Config()), plainCreated = created; created = 0;
    let inst = null; const getConfig = () => inst || (inst = new Config());
    const shared = Array.from({ length: requests }, () => getConfig());
    shared[0].values.region = 'east';
    return { plainCreated, singletonCreated: created, allSame: shared.every(s => s === shared[0]), seen: shared[4].values.region };
  };
  /* prototype: shallow vs deep clone */
  DP.prototypeDemo = function () {
    const proto = { name: 'Invoice template', lines: [{ item: 'Consulting', qty: 1 }], footer: 'Thank you' };
    const shallow = { ...proto }; shallow.lines.push({ item: 'Travel', qty: 2 });
    const proto2 = { name: 'Invoice template', lines: [{ item: 'Consulting', qty: 1 }], footer: 'Thank you' };
    const deep = structuredCloneSafe(proto2); deep.lines.push({ item: 'Travel', qty: 2 });
    return { shallowLeak: proto.lines.length, deepLeak: proto2.lines.length, cloneLines: deep.lines.length };
  };
  function structuredCloneSafe(o) { return JSON.parse(JSON.stringify(o)); }
  /* adapter: legacy Fahrenheit sensor behind a Celsius interface */
  DP.LegacySensor = class { constructor(f) { this.f = f; } readFahrenheit() { return this.f; } };
  DP.CelsiusAdapter = class { constructor(s) { this.s = s; } celsius() { return +((this.s.readFahrenheit() - 32) * 5 / 9).toFixed(2); } };
  /* decorator: drink with add-ons */
  DP.BASE = { name: 'Green tea', price: 2.5 };
  DP.ADDONS = { milk: ['oat milk', 0.4], pearls: ['tapioca pearls', 0.6], jelly: ['lychee jelly', 0.5], shot: ['extra shot', 0.75], cream: ['cheese foam', 0.8] };
  DP.decorate = function (base, adds) {
    let d = { cost: () => base.price, desc: () => base.name, layers: [base.name] };
    const chain = [{ desc: d.desc(), cost: d.cost() }];
    adds.forEach(a => { const inner = d, [nm, p] = DP.ADDONS[a]; d = { cost: () => +(inner.cost() + p).toFixed(2), desc: () => inner.desc() + ' + ' + nm, layers: inner.layers.concat(nm) }; chain.push({ desc: d.desc(), cost: d.cost() }); });
    return { cost: d.cost(), desc: d.desc(), chain, layers: d.layers };
  };
  DP.subclassCount = k => 2 ** k; /* one subclass per combination */
  /* composite: folder tree */
  DP.TREE = { name: 'project', kids: [{ name: 'src', kids: [{ name: 'app.js', size: 42 }, { name: 'util.js', size: 18 }, { name: 'ui', kids: [{ name: 'button.js', size: 9 }, { name: 'menu.js', size: 14 }] }] }, { name: 'docs', kids: [{ name: 'guide.md', size: 25 }] }, { name: 'README.md', size: 6 }, { name: 'logo.png', size: 120 }] };
  DP.size = n => n.kids ? n.kids.reduce((s, k) => s + DP.size(k), 0) : n.size;
  DP.count = n => n.kids ? n.kids.reduce((s, k) => s + DP.count(k), 0) : 1;
  /* facade */
  DP.facadeDemo = function () {
    const calls = [];
    const sub = { projector: { on: () => calls.push('projector.on()'), input: s => calls.push(`projector.input(${s})`) }, amp: { on: () => calls.push('amp.on()'), volume: v => calls.push(`amp.volume(${v})`) }, lights: { dim: p => calls.push(`lights.dim(${p}%)`) }, player: { on: () => calls.push('player.on()'), play: t => calls.push(`player.play("${t}")`) } };
    const facade = { watch(t) { sub.lights.dim(20); sub.projector.on(); sub.projector.input('hdmi1'); sub.amp.on(); sub.amp.volume(6); sub.player.on(); sub.player.play(t); } };
    facade.watch('Nature documentary');
    return { calls, clientCalls: 1 };
  };
  /* proxy: caching + lazy */
  DP.proxyDemo = function (reqs = ['oslo', 'lima', 'oslo', 'cairo', 'lima', 'oslo', 'perth', 'cairo', 'oslo', 'lima'], ttl = Infinity) {
    let real = 0; const service = { lookup: c => { real++; return { city: c, temp: 20 + (c.length * 7) % 13 }; } };
    const cache = new Map(), log = [];
    const proxy = { lookup: (c, t) => { const hit = cache.has(c) && t - cache.get(c).t < ttl; if (!hit) cache.set(c, { v: service.lookup(c), t }); log.push({ c, hit }); return cache.get(c).v; } };
    reqs.forEach((c, t) => proxy.lookup(c, t));
    return { real, total: reqs.length, hits: log.filter(l => l.hit).length, log };
  };
  /* ===== behavioural ===== */
  /* strategy: shipping cost */
  DP.STRATS = {
    flat: { label: 'flat rate', cost: p => 6.0 },
    weight: { label: 'by weight', cost: p => +(2 + 1.5 * p.kg).toFixed(2) },
    distance: { label: 'by distance', cost: p => +(1 + 0.04 * p.km).toFixed(2) },
    express: { label: 'express', cost: p => +(5 + 1.2 * p.kg + 0.05 * p.km).toFixed(2) }
  };
  DP.PARCELS = [{ id: 'A', kg: 0.5, km: 12 }, { id: 'B', kg: 3.2, km: 40 }, { id: 'C', kg: 8, km: 150 }, { id: 'D', kg: 1.1, km: 300 }];
  DP.Checkout = class { constructor(s) { this.s = s; } setStrategy(s) { this.s = s; } quote(p) { return this.s.cost(p); } };
  DP.cheapest = p => Object.entries(DP.STRATS).filter(([k]) => k !== 'express').reduce((b, [k, s]) => s.cost(p) < b[1] ? [k, s.cost(p)] : b, ['', Infinity]);
  /* observer */
  DP.Subject = class { constructor() { this.obs = new Set(); this.sent = 0; } subscribe(o) { this.obs.add(o); return () => this.obs.delete(o); } notify(ev) { for (const o of this.obs) { o.update(ev); this.sent++; } } };
  DP.observerDemo = function () {
    const station = new DP.Subject(), log = [], shown = { phone: [], board: [], alarm: [] };
    const phone = { update: e => { shown.phone.push(e.t); log.push(`phone shows ${e.t}°`); } };
    const board = { update: e => { shown.board.push(e.t); log.push(`board avg of ${shown.board.length}`); } };
    const alarm = { update: e => { if (e.t >= 35) { shown.alarm.push(e.t); log.push(`ALARM ${e.t}°`); } } };
    const steps = [];
    const unP = station.subscribe(phone); station.subscribe(board); steps.push(['subscribe phone, board', station.obs.size]);
    [[29], [31]].forEach(([t]) => { station.notify({ t }); steps.push([`reading ${t}°`, station.obs.size]); });
    station.subscribe(alarm); steps.push(['subscribe alarm', station.obs.size]);
    station.notify({ t: 36 }); steps.push(['reading 36°', station.obs.size]);
    unP(); steps.push(['phone unsubscribes', station.obs.size]);
    station.notify({ t: 33 }); steps.push(['reading 33°', station.obs.size]);
    return { log, shown, sent: station.sent, steps };
  };
  /* command with undo/redo */
  DP.editorDemo = function (script) {
    script = script || [['type', 'Hello'], ['type', ' world'], ['delete', 6], ['type', ' there'], ['undo'], ['undo'], ['redo'], ['type', '!'], ['redo']];
    const doc = { text: '' }, undo = [], redo = [], trace = [];
    const make = (op, arg) => op === 'type' ? { name: `Type("${arg}")`, run() { doc.text += arg; }, undo() { doc.text = doc.text.slice(0, -arg.length); } }
      : (() => { let cut = ''; return { name: `Delete(${arg})`, run() { cut = doc.text.slice(-arg); doc.text = doc.text.slice(0, -arg); }, undo() { doc.text += cut; } }; })();
    for (const [op, arg] of script) {
      let note;
      if (op === 'undo') { const c = undo.pop(); if (c) { c.undo(); redo.push(c); note = `undo ${c.name}`; } else note = 'nothing to undo'; }
      else if (op === 'redo') { const c = redo.pop(); if (c) { c.run(); undo.push(c); note = `redo ${c.name}`; } else note = 'nothing to redo (new command cleared the redo stack)'; }
      else { const c = make(op, arg); c.run(); undo.push(c); redo.length = 0; note = `execute ${c.name}`; }
      trace.push({ note, text: doc.text, undo: undo.map(c => c.name), redo: redo.map(c => c.name) });
    }
    return { trace, text: doc.text };
  };
  /* state: document workflow */
  DP.STATES = {
    Draft: { submit: 'Review', edit: 'Draft' },
    Review: { approve: 'Published', reject: 'Draft', edit: null },
    Published: { archive: 'Archived', edit: null, unpublish: 'Draft' },
    Archived: {}
  };
  DP.runStates = function (events = ['edit', 'submit', 'edit', 'reject', 'edit', 'submit', 'approve', 'submit', 'archive', 'edit']) {
    let s = 'Draft'; const trace = [];
    for (const e of events) { const nx = DP.STATES[s][e]; if (nx) { trace.push({ from: s, e, to: nx, ok: true }); s = nx; } else trace.push({ from: s, e, to: s, ok: false }); }
    return { trace, final: s, rejected: trace.filter(t => !t.ok).length };
  };
  /* template method: importer skeleton */
  DP.importer = function (fmt, text) {
    const steps = [];
    const hooks = { csv: { parse: t => t.trim().split('\n').slice(1).map(l => { const [name, qty] = l.split(','); return { name, qty: +qty }; }) }, json: { parse: t => JSON.parse(t) } }[fmt];
    const run = () => { steps.push('open()'); const rows = hooks.parse(text); steps.push(`parse() [${fmt}] → ${rows.length} rows`); const good = rows.filter(r => r.name && Number.isFinite(r.qty) && r.qty >= 0); steps.push(`validate() → ${good.length} valid, ${rows.length - good.length} rejected`); steps.push(`save() ${good.length} rows`); return good; };
    const saved = run(); return { steps, saved };
  };
  DP.CSV = 'name,qty\nbolts,40\nnuts,x\nwashers,25\nscrews,-3\nrivets,12';
  DP.JSONIN = '[{"name":"bolts","qty":40},{"name":"","qty":5},{"name":"hinges","qty":8}]';
  /* iterator: lazy in-order traversal of a BST */
  DP.bst = keys => { let root = null; const ins = (n, k) => !n ? { k, l: null, r: null } : (k < n.k ? (n.l = ins(n.l, k), n) : (n.r = ins(n.r, k), n)); keys.forEach(k => root = ins(root, k)); return root; };
  DP.inorder = function* (n, visit) { if (!n) return; yield* DP.inorder(n.l, visit); if (visit) visit(n.k); yield n.k; yield* DP.inorder(n.r, visit); };
  DP.takeLazy = function (keys, m) { const touched = []; const it = DP.inorder(DP.bst(keys), k => touched.push(k)), out = []; for (const v of it) { out.push(v); if (out.length === m) break; } return { out, touched: touched.length }; };
  /* chain of responsibility: expense approvals */
  DP.CHAIN = [['Team lead', 500], ['Manager', 5000], ['Director', 50000], ['Board', Infinity]];
  DP.approve = function (amount) { const path = []; for (const [who, lim] of DP.CHAIN) { path.push(who); if (amount <= lim) return { who, path }; } };
  VCS.dpat = DP;
})();

/* ---------- Recommender systems: rating matrices, cosine and Pearson similarity, user- and item-based neighbourhood prediction, baselines with user/item biases, matrix factorisation trained by SGD and ALS, RMSE on held-out ratings, top-N ranking metrics (precision@k, recall@k, NDCG) and cold start ---------- */
(function () {
  const VCS = window.VCS;
  const R = {};
  R.rng = function (seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  R.gauss = r => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  /* small example: 6 users × 6 films, 0 = unrated */
  R.ITEMS = ['Star Drift', 'Moon Heist', 'Love in Lisbon', 'Paper Hearts', 'Deep Reef', 'Night Shift'];
  R.USERS = ['U1', 'U2', 'U3', 'U4', 'U5', 'U6'];
  R.M = [
    [5, 4, 1, 0, 2, 4],
    [4, 5, 0, 1, 1, 5],
    [1, 2, 5, 4, 0, 1],
    [0, 1, 4, 5, 3, 2],
    [2, 0, 3, 4, 5, 1],
    [5, 0, 2, 1, 0, 0]
  ];
  R.mean = row => { const v = row.filter(x => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  R.col = (M, j) => M.map(r => r[j]);
  /* similarities over co-rated entries */
  R.cosine = function (a, b) { let s = 0, na = 0, nb = 0; for (let k = 0; k < a.length; k++) if (a[k] > 0 && b[k] > 0) { s += a[k] * b[k]; na += a[k] * a[k]; nb += b[k] * b[k]; } return na && nb ? s / Math.sqrt(na * nb) : 0; };
  R.pearson = function (a, b) {
    const idx = a.map((_, k) => k).filter(k => a[k] > 0 && b[k] > 0); if (idx.length < 2) return 0;
    const ma = R.mean(a), mb = R.mean(b); let s = 0, na = 0, nb = 0;
    idx.forEach(k => { const x = a[k] - ma, y = b[k] - mb; s += x * y; na += x * x; nb += y * y; });
    return na && nb ? s / Math.sqrt(na * nb) : 0;
  };
  /* adjusted cosine for items: subtract each user's mean */
  R.adjCos = function (M, i, j) { let s = 0, na = 0, nb = 0; M.forEach(r => { if (r[i] > 0 && r[j] > 0) { const m = R.mean(r), x = r[i] - m, y = r[j] - m; s += x * y; na += x * x; nb += y * y; } }); return na && nb ? s / Math.sqrt(na * nb) : 0; };
  R.simMatrix = (M, f) => M.map(a => M.map(b => f(a, b)));
  /* user-based prediction with top-k neighbours who rated item i */
  R.predictUser = function (M, u, i, k = 2, sim = 'pearson') {
    const f = sim === 'pearson' ? R.pearson : R.cosine, mu = R.mean(M[u]);
    const nb = M.map((r, v) => ({ v, s: f(M[u], r), r: r[i], m: R.mean(r) })).filter(x => x.v !== u && x.r > 0 && x.s > 0).sort((a, b) => b.s - a.s).slice(0, k);
    if (!nb.length) return { pred: mu, nb, mu };
    const num = nb.reduce((t, x) => t + x.s * (x.r - x.m), 0), den = nb.reduce((t, x) => t + Math.abs(x.s), 0);
    return { pred: Math.min(5, Math.max(1, mu + num / den)), nb, mu, num, den };
  };
  /* item-based prediction: weighted average of u's ratings on the k most similar items */
  R.predictItem = function (M, u, i, k = 2) {
    const nb = M[u].map((r, j) => ({ j, r, s: R.adjCos(M, i, j) })).filter(x => x.j !== i && x.r > 0 && x.s > 0).sort((a, b) => b.s - a.s).slice(0, k);
    if (!nb.length) return { pred: R.mean(M[u]), nb };
    return { pred: nb.reduce((t, x) => t + x.s * x.r, 0) / nb.reduce((t, x) => t + x.s, 0), nb };
  };
  /* ---- synthetic dataset from true latent factors ---- */
  R.synth = function (nu = 120, ni = 60, k = 3, density = 0.25, seed = 21, noise = 0.3, sc = 0.6) {
    const r = R.rng(seed), U = [], V = [];
    for (let u = 0; u < nu; u++) U.push(Array.from({ length: k }, () => R.gauss(r) * sc));
    for (let i = 0; i < ni; i++) V.push(Array.from({ length: k }, () => R.gauss(r) * sc));
    const bu = Array.from({ length: nu }, () => R.gauss(r) * 0.4), bi = Array.from({ length: ni }, () => R.gauss(r) * 0.5);
    const train = [], test = [];
    for (let u = 0; u < nu; u++) for (let i = 0; i < ni; i++) {
      const p = r(); if (p > density) continue;
      let v = 3.4 + bu[u] + bi[i] + U[u].reduce((s, x, f) => s + x * V[i][f], 0) + R.gauss(r) * noise;
      v = Math.min(5, Math.max(1, Math.round(v)));
      (r() < 0.2 ? test : train).push([u, i, v]);
    }
    return { nu, ni, train, test };
  };
  R.rmse = (pred, data) => Math.sqrt(data.reduce((s, [u, i, v]) => s + (pred(u, i) - v) ** 2, 0) / data.length);
  R.globalMean = data => data.reduce((s, x) => s + x[2], 0) / data.length;
  /* baseline: mu + b_u + b_i with damping */
  R.baseline = function (D, lam = 5) {
    const mu = R.globalMean(D.train), bi = Array(D.ni).fill(0), ci = Array(D.ni).fill(0), bu = Array(D.nu).fill(0), cu = Array(D.nu).fill(0);
    D.train.forEach(([u, i, v]) => { bi[i] += v - mu; ci[i]++; }); for (let i = 0; i < D.ni; i++) bi[i] /= ci[i] + lam;
    D.train.forEach(([u, i, v]) => { bu[u] += v - mu - bi[i]; cu[u]++; }); for (let u = 0; u < D.nu; u++) bu[u] /= cu[u] + lam;
    return { mu, bu, bi, pred: (u, i) => Math.min(5, Math.max(1, mu + bu[u] + bi[i])) };
  };
  /* biased MF by SGD */
  R.mfSGD = function (D, k = 3, epochs = 40, lr = 0.02, reg = 0.05, seed = 3) {
    const r = R.rng(seed), P = Array.from({ length: D.nu }, () => Array.from({ length: k }, () => R.gauss(r) * 0.1)), Q = Array.from({ length: D.ni }, () => Array.from({ length: k }, () => R.gauss(r) * 0.1));
    const bu = Array(D.nu).fill(0), bi = Array(D.ni).fill(0), mu = R.globalMean(D.train), hist = [];
    const pred = (u, i) => Math.min(5, Math.max(1, mu + bu[u] + bi[i] + P[u].reduce((s, x, f) => s + x * Q[i][f], 0)));
    const order = D.train.map((_, j) => j);
    for (let e = 0; e < epochs; e++) {
      for (let j = order.length - 1; j > 0; j--) { const t = Math.floor(r() * (j + 1)); [order[j], order[t]] = [order[t], order[j]]; }
      for (const j of order) {
        const [u, i, v] = D.train[j], err = v - (mu + bu[u] + bi[i] + P[u].reduce((s, x, f) => s + x * Q[i][f], 0));
        bu[u] += lr * (err - reg * bu[u]); bi[i] += lr * (err - reg * bi[i]);
        for (let f = 0; f < k; f++) { const pu = P[u][f], qi = Q[i][f]; P[u][f] += lr * (err * qi - reg * pu); Q[i][f] += lr * (err * pu - reg * qi); }
      }
      hist.push({ e: e + 1, train: R.rmse(pred, D.train), test: D.test.length ? R.rmse(pred, D.test) : 0 });
    }
    return { P, Q, bu, bi, mu, pred, hist };
  };
  /* ALS on mean-centred ratings (no biases) with ridge solves */
  function solve(A, b) { const n = b.length, M = A.map((r, i) => r.concat(b[i])); for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } } const x = Array(n).fill(0); for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; } return x; }
  R.solve = solve;
  R.mfALS = function (D, k = 3, iters = 10, lam = 1.5, seed = 4) {
    const r = R.rng(seed), mu = R.globalMean(D.train), P = Array.from({ length: D.nu }, () => Array.from({ length: k }, () => R.gauss(r) * 0.3)), Q = Array.from({ length: D.ni }, () => Array.from({ length: k }, () => R.gauss(r) * 0.3));
    const byU = Array.from({ length: D.nu }, () => []), byI = Array.from({ length: D.ni }, () => []); D.train.forEach(([u, i, v]) => { byU[u].push([i, v - mu]); byI[i].push([u, v - mu]); });
    const pred = (u, i) => Math.min(5, Math.max(1, mu + P[u].reduce((s, x, f) => s + x * Q[i][f], 0))), hist = [];
    const upd = (X, Y, lists) => lists.forEach((L, a) => { const A = Array.from({ length: k }, (_, p) => Array.from({ length: k }, (_, q) => p === q ? lam * Math.max(1, L.length) : 0)), b = Array(k).fill(0); L.forEach(([o, v]) => { for (let p = 0; p < k; p++) { b[p] += v * Y[o][p]; for (let q = 0; q < k; q++) A[p][q] += Y[o][p] * Y[o][q]; } }); X[a] = solve(A, b); });
    for (let t = 0; t < iters; t++) { upd(P, Q, byU); upd(Q, P, byI); hist.push({ e: t + 1, train: R.rmse(pred, D.train), test: R.rmse(pred, D.test) }); }
    return { P, Q, pred, hist };
  };
  /* ranking metrics for one user's ranked list against a set of relevant items */
  R.rankMetrics = function (ranked, relevant, k) {
    const top = ranked.slice(0, k), hits = top.filter(i => relevant.has(i)).length;
    let dcg = 0, idcg = 0; top.forEach((i, p) => { if (relevant.has(i)) dcg += 1 / Math.log2(p + 2); }); for (let p = 0; p < Math.min(k, relevant.size); p++) idcg += 1 / Math.log2(p + 2);
    return { prec: hits / k, rec: relevant.size ? hits / relevant.size : 0, ndcg: idcg ? dcg / idcg : 0, hits };
  };
  /* top-N evaluation: for each user, rank that user's held-out items by predicted score; relevant = rated ≥ 4 */
  R.topN = function (D, pred, k = 3) {
    const byU = Array.from({ length: D.nu }, () => []); D.test.forEach(([u, i, v]) => byU[u].push([i, v]));
    let P = 0, Rc = 0, N = 0, n = 0;
    for (let u = 0; u < D.nu; u++) {
      const L = byU[u], rel = new Set(L.filter(x => x[1] >= 4).map(x => x[0])); if (L.length <= k || !rel.size || rel.size === L.length) continue;
      const ranked = L.map(([i]) => [i, pred(u, i)]).sort((a, b) => b[1] - a[1]).map(x => x[0]), m = R.rankMetrics(ranked, rel, k);
      P += m.prec; Rc += m.rec; N += m.ndcg; n++;
    }
    return { prec: P / n, rec: Rc / n, ndcg: N / n, users: n };
  };
  R.popularity = function (D) { const s = Array(D.ni).fill(0), c = Array(D.ni).fill(0); D.train.forEach(([u, i, v]) => { s[i] += v; c[i]++; }); const score = s.map((x, i) => (x + 3.4 * 5) / (c[i] + 5)); return { score, pred: (u, i) => score[i] }; };
  R.random = seed => { const r = R.rng(seed), cache = {}; return (u, i) => cache[u + ',' + i] ?? (cache[u + ',' + i] = r() * 4 + 1); };
  /* cold start: a new user with n ratings, fold-in by ridge regression on item factors */
  R.foldIn = function (Q, ratings, mu, lam = 1.5) {
    const k = Q[0].length; if (!ratings.length) return null;
    const A = Array.from({ length: k }, (_, p) => Array.from({ length: k }, (_, q) => p === q ? lam * ratings.length : 0)), b = Array(k).fill(0);
    ratings.forEach(([i, v]) => { for (let p = 0; p < k; p++) { b[p] += (v - mu) * Q[i][p]; for (let q = 0; q < k; q++) A[p][q] += Q[i][p] * Q[i][q]; } });
    return solve(A, b);
  };
  VCS.rec = R;
})();

/* ---------- Stream processing: event-time windows, watermarks, micro-batches and exactly-once sinks (VCS.strm) ---------- */
(function () {
  const S = {};
  /* 16 clicks: [event time, arrival (processing) time] in seconds; some arrive out of order */
  S.EV = [[2, 3], [4, 5], [7, 8], [3, 9], [11, 12], [13, 14], [9, 15], [16, 17], [18, 19], [6, 21], [22, 23], [24, 25], [14, 26], [27, 28], [29, 30], [12, 33]].map(([et, pt], i) => ({ id: i + 1, et, pt }));
  S.tumbling = (t, size) => [{ s: Math.floor(t / size) * size, e: Math.floor(t / size) * size + size }];
  S.sliding = function (t, size, slide) { const out = []; for (let s = Math.floor(t / slide) * slide; s > t - size; s -= slide) if (s >= 0) out.push({ s, e: s + size }); return out.reverse(); };
  S.sessions = function (ts, gap) { const v = [...ts].sort((a, b) => a - b), out = []; v.forEach(t => { const l = out[out.length - 1]; if (l && t - l.last < gap) { l.last = t; l.n++; } else out.push({ s: t, last: t, n: 1 }); }); return out.map(x => ({ s: x.s, e: x.last + gap, n: x.n })); };
  S.countBy = function (ev, key, size) { const m = new Map(); ev.forEach(x => { const w = Math.floor(x[key] / size) * size; m.set(w, (m.get(w) || 0) + 1); }); return [...m.entries()].sort((a, b) => a[0] - b[0]); };
  /* event-time tumbling windows with a watermark (Spark / Flink style): process in arrival order */
  S.watermark = function (ev, size, delay) {
    const order = [...ev].sort((a, b) => a.pt - b.pt), win = new Map(), log = []; let maxEt = -Infinity, wm = -Infinity, maxState = 0;
    const emitReady = pt => { [...win.values()].filter(w => !w.done && w.e <= wm).sort((a, b) => a.s - b.s).forEach(w => { w.done = true; w.at = pt; }); };
    order.forEach(x => {
      const s = Math.floor(x.et / size) * size, e = s + size, late = e <= wm;
      if (!late) { if (!win.has(s)) win.set(s, { s, e, n: 0, ids: [] }); const w = win.get(s); w.n++; w.ids.push(x.id); }
      maxEt = Math.max(maxEt, x.et); wm = Math.max(wm, maxEt - delay); emitReady(x.pt);
      maxState = Math.max(maxState, [...win.values()].filter(w => !w.done).length);
      log.push({ id: x.id, et: x.et, pt: x.pt, w: s, dropped: late, wm, open: [...win.values()].filter(w => !w.done).map(w => w.s) });
    });
    const W = [...win.values()].sort((a, b) => a.s - b.s), truth = S.countBy(ev, 'et', size);
    const dropped = log.filter(l => l.dropped).map(l => l.id), lat = W.filter(w => w.done).map(w => w.at - w.e);
    return { log, W, dropped, maxState, truth, wm, avgLatency: lat.length ? lat.reduce((a, b) => a + b, 0) / lat.length : 0, pending: W.filter(w => !w.done).map(w => w.s) };
  };
  S.sweep = (ev, size, ds) => ds.map(d => { const r = S.watermark(ev, size, d); return { d, dropped: r.dropped.length, latency: r.avgLatency, state: r.maxState, emitted: r.W.filter(w => w.done).length }; });
  /* micro-batches: trigger every T seconds of processing time; offsets are event ids in arrival order */
  S.microBatches = function (ev, T) { const order = [...ev].sort((a, b) => a.pt - b.pt), out = []; order.forEach((x, k) => { const b = Math.floor((x.pt - 1) / T); while (out.length <= b) out.push({ b: out.length, from: k, ids: [], end: (out.length + 1) * T }); out[b].ids.push(x.id); }); let off = 0; out.forEach(b => { b.start = off; off += b.ids.length; b.endOff = off; }); return out; };
  /* crash after batch k wrote to the sink but before its offsets were committed: the batch is replayed on restart */
  S.recovery = function (batches, k, sink) {
    const rows = [], wrote = new Map(); let replays = 0;
    const write = b => { if (sink === 'idempotent') { wrote.set(b.b, b.ids.length); } else if (sink === 'transactional') { if (!wrote.has(b.b)) wrote.set(b.b, b.ids.length); } else rows.push(...b.ids); };
    batches.forEach(b => { write(b); if (b.b === k) { replays++; write(b); } });
    const total = sink === 'append' ? rows.length : [...wrote.values()].reduce((a, c) => a + c, 0);
    return { total, replays, dup: total - batches.reduce((a, b) => a + b.ids.length, 0) };
  };
  VCS.strm = S;
})();

/* ---------- Lakehouse table formats and ELT with dbt: transaction log, snapshots, time travel, data skipping, optimistic concurrency, compaction, model DAGs, tests, incremental models (VCS.lake) ---------- */
(function () {
  const L = {};
  /* data files of an orders table partitioned by day; min/max of amount kept in the log as statistics */
  const F = (id, part, rows, mb, min, max) => ({ id, part, rows, mb, min, max });
  L.LOG = [
    { v: 0, op: 'CREATE + WRITE', add: [F('f1', '03-01', 400, 40, 5, 480), F('f2', '03-01', 350, 35, 20, 900), F('f3', '03-02', 500, 50, 10, 300)], rem: [] },
    { v: 1, op: 'APPEND', add: [F('f4', '03-02', 300, 30, 600, 1500), F('f5', '03-03', 450, 45, 15, 700)], rem: [] },
    { v: 2, op: 'UPDATE (fix currency, 03-01)', add: [F('f6', '03-01', 350, 35, 20, 900)], rem: ['f2'] },
    { v: 3, op: 'DELETE 20 rows (03-02)', add: [F('f7', '03-02', 480, 48, 10, 300)], rem: ['f3'] },
    { v: 4, op: 'OPTIMIZE (03-01)', add: [F('f8', '03-01', 750, 75, 5, 900)], rem: ['f1', 'f6'] }
  ];
  L.snapshot = function (log, v) { const m = new Map(); log.filter(c => c.v <= v).forEach(c => { c.rem.forEach(id => m.delete(id)); c.add.forEach(f => m.set(f.id, f)); }); return [...m.values()]; };
  L.rows = files => files.reduce((a, f) => a + f.rows, 0);
  L.allFiles = log => log.flatMap(c => c.add);
  /* WHERE part = p AND amount > x : partition pruning then min/max skipping */
  L.scan = function (files, p, x) { const part = files.filter(f => !p || f.part === p), keep = part.filter(f => f.max > x); return { total: files.length, afterPart: part.length, scanned: keep, mb: keep.reduce((a, f) => a + f.mb, 0), allMb: files.reduce((a, f) => a + f.mb, 0) }; };
  /* optimistic concurrency: both writers read version base; the second to commit conflicts if a file it read or removed was removed by the first */
  L.commitPair = function (log, base, A, B) {
    const snap = L.snapshot(log, base).map(f => f.id), first = { v: base + 1, who: 'A', rem: A.rem }, aRem = new Set(A.rem);
    const clash = [...new Set([...B.read, ...B.rem])].filter(id => aRem.has(id));
    return { base, snap, first, conflict: clash.length > 0, clash, second: clash.length ? { retry: true } : { v: base + 2, who: 'B', rem: B.rem } };
  };
  /* small files: query time = files · open cost + MB / throughput */
  L.queryTime = (files, mb, openMs = 20, mbps = 200) => files * openMs / 1000 + mb / mbps;
  L.compact = function (n, mbEach, target) { const total = n * mbEach, k = Math.ceil(total / target); return { before: { files: n, t: L.queryTime(n, total) }, after: { files: k, t: L.queryTime(k, total) }, total }; };
  L.vacuum = function (log, keepVersions) { const live = new Set(L.snapshot(log, log.length - 1).map(f => f.id)), keep = new Set(); for (let v = log.length - keepVersions; v < log.length; v++) L.snapshot(log, v).forEach(f => keep.add(f.id)); return L.allFiles(log).filter(f => !live.has(f.id) && !keep.has(f.id)).map(f => f.id); };

  /* dbt project: sources and models with ref() dependencies and build seconds */
  L.MODELS = [
    { n: 'raw.orders', deps: [], src: true }, { n: 'raw.customers', deps: [], src: true }, { n: 'raw.payments', deps: [], src: true },
    { n: 'stg_orders', deps: ['raw.orders'], sec: 4 }, { n: 'stg_customers', deps: ['raw.customers'], sec: 2 }, { n: 'stg_payments', deps: ['raw.payments'], sec: 3 },
    { n: 'int_order_payments', deps: ['stg_orders', 'stg_payments'], sec: 6 },
    { n: 'fct_orders', deps: ['int_order_payments', 'stg_customers'], sec: 8 },
    { n: 'dim_customers', deps: ['stg_customers', 'fct_orders'], sec: 5 }
  ];
  L.levels = function (M) { const lv = {}; const f = n => { if (lv[n] != null) return lv[n]; const m = M.find(x => x.n === n); return (lv[n] = m.deps.length ? 1 + Math.max(...m.deps.map(f)) : 0); }; M.forEach(m => f(m.n)); return lv; };
  L.topo = function (M) { const lv = L.levels(M); return M.filter(m => !m.src).map(m => m.n).sort((a, b) => lv[a] - lv[b] || M.findIndex(x => x.n === a) - M.findIndex(x => x.n === b)); };
  /* list scheduling with t threads: a model starts when all deps are done and a thread is free */
  L.schedule = function (M, threads) {
    const done = {}, run = [], order = L.topo(M); M.filter(m => m.src).forEach(m => (done[m.n] = 0)); const free = Array(threads).fill(0), pending = [...order];
    while (pending.length) {
      const ready = pending.filter(n => M.find(m => m.n === n).deps.every(d => done[d] != null));
      const n = ready.sort((a, b) => Math.max(...M.find(m => m.n === a).deps.map(d => done[d])) - Math.max(...M.find(m => m.n === b).deps.map(d => done[d])))[0];
      const m = M.find(x => x.n === n), depT = Math.max(0, ...m.deps.map(d => done[d])), th = free.indexOf(Math.min(...free)), st = Math.max(free[th], depT);
      done[n] = st + m.sec; free[th] = done[n]; run.push({ n, th, st, en: done[n] }); pending.splice(pending.indexOf(n), 1);
    }
    return { run, makespan: Math.max(...run.map(r => r.en)), serial: M.filter(m => !m.src).reduce((a, m) => a + m.sec, 0) };
  };
  L.downstream = function (M, n) { const out = new Set(), go = x => M.filter(m => m.deps.includes(x)).forEach(m => { if (!out.has(m.n)) { out.add(m.n); go(m.n); } }); go(n); return [...out]; };
  /* raw rows and staging clean-up; tests: unique + not_null on order_id / customer_id, accepted_values on status */
  L.RAW = [[101, 'c1', 'paid', 1], [102, 'c2', 'paid', 1], [103, 'c1', 'shipped', 1], [103, 'c1', 'returned', 2], [104, 'c3', 'paid', 1], [105, 'c2', 'PAID', 1], [106, null, 'paid', 1], [107, 'c4', 'shipped', 1]];
  L.tests = function (rows) {
    const ids = rows.map(r => r[0]), dup = ids.filter((x, i) => ids.indexOf(x) !== i), nul = rows.filter(r => r[1] == null).map(r => r[0]), ok = ['paid', 'shipped', 'returned'], bad = rows.filter(r => !ok.includes(r[2])).map(r => r[0]);
    return [{ t: 'unique(order_id)', fail: dup }, { t: 'not_null(customer_id)', fail: nul }, { t: 'accepted_values(status)', fail: bad }];
  };
  L.staging = function (rows) { const latest = new Map(); rows.forEach(r => { const p = latest.get(r[0]); if (!p || r[3] > p[3]) latest.set(r[0], r); }); return [...latest.values()].filter(r => r[1] != null).map(r => [r[0], r[1], r[2].toLowerCase(), r[3]]); };
  /* incremental model: rows processed over D days of N new rows per day, reprocessing a lookback window */
  L.incremental = function (days, perDay, lookback) { let full = 0, inc = 0; const series = []; for (let d = 1; d <= days; d++) { full += d * perDay; inc += Math.min(d, lookback + 1) * perDay; series.push({ d, full: d * perDay, inc: Math.min(d, lookback + 1) * perDay }); } return { full, inc, series, ratio: full / inc }; };
  VCS.lake = L;
})();

/* ---------- Adapting LLMs and agents: LoRA parameter and memory counts, a low-rank update learned by gradient descent, prompt-vs-fine-tune break-even, and a tool-calling agent loop with context growth and reliability (VCS.adapt) ---------- */
(function () {
  const A = {};
  let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const zeros = (r, c) => Array.from({ length: r }, () => Array(c).fill(0));
  const mm = (X, Y) => X.map(r => Y[0].map((_, j) => r.reduce((s, x, k) => s + x * Y[k][j], 0)));
  const T = X => X[0].map((_, j) => X.map(r => r[j]));
  const add = (X, Y, a = 1) => X.map((r, i) => r.map((x, j) => x + a * Y[i][j]));
  A.mm = mm; A.T = T;
  /* a decoder-only transformer with hidden size d, L layers, MLP size m, vocabulary V */
  A.CFG = { d: 4096, L: 32, m: 11008, V: 32000 };
  A.params = function (c = A.CFG) { const attn = 4 * c.d * c.d, mlp = 3 * c.d * c.m; return { attn, mlp, perLayer: attn + mlp, total: c.L * (attn + mlp) + 2 * c.V * c.d }; };
  A.loraParams = (c, r, targets) => c.L * targets * 2 * c.d * r;
  /* bytes: full fine-tune with Adam in mixed precision ≈ 16 B/param; frozen bf16 weights 2 B; 4-bit 0.5 B; LoRA params trained at 16 B */
  A.memory = function (c, r, targets) { const P = A.params(c).total, lp = A.loraParams(c, r, targets); return { full: P * 16, lora: P * 2 + lp * 16, qlora: P * 0.5 + lp * 16, P, lp }; };
  /* toy: learn ΔW (8×8, true rank 2) with LoRA B·A of rank r */
  A.toy = function (r, epochs = 300, lr = 0.05, s = 7) {
    seed = s; const n = 8, N = 64;
    const u = [Array.from({ length: n }, gauss), Array.from({ length: n }, gauss)], v = [Array.from({ length: n }, gauss), Array.from({ length: n }, gauss)];
    const nu = x => { const l = Math.hypot(...x); return x.map(t => t / l); };
    const U = u.map(nu), Vv = v.map(nu), sig = [3, 1.5];
    const dW = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => sig[0] * U[0][i] * Vv[0][j] + sig[1] * U[1][i] * Vv[1][j]));
    const X = Array.from({ length: N }, () => Array.from({ length: n }, gauss)), Y = mm(X, dW);
    let B = zeros(n, r), Am = Array.from({ length: r }, () => Array.from({ length: n }, () => gauss() * 0.3));
    const hist = [], loss = () => { const P = mm(X, mm(B, Am)); let e = 0; P.forEach((p, i) => p.forEach((x, j) => (e += (x - Y[i][j]) ** 2))); return e / (N * n); };
    for (let ep = 0; ep < epochs; ep++) {
      const W = mm(B, Am), P = mm(X, W), G = P.map((p, i) => p.map((x, j) => (2 * (x - Y[i][j])) / (N * n))), gW = mm(T(X), G);
      const gB = mm(gW, T(Am)), gA = mm(T(B), gW); B = add(B, gB, -lr * 20); Am = add(Am, gA, -lr * 20);
      if (ep % 10 === 0 || ep === epochs - 1) hist.push({ ep: ep + 1, loss: loss() });
    }
    const total = (() => { let e = 0; Y.forEach(rw => rw.forEach(x => (e += x * x))); return e / (N * n); })();
    return { r, hist, final: loss(), total, dW, BA: mm(B, Am), trainable: 2 * n * r, full: n * n, sig };
  };
  /* singular values via eigenvalues of MᵀM (power iteration with deflation) */
  A.singular = function (M, k = 4) {
    let S = mm(T(M), M); const out = [];
    for (let t = 0; t < k; t++) { let x = S.map((_, i) => 1 + i * 0.1); let lam = 0; for (let it = 0; it < 300; it++) { const y = S.map(r => r.reduce((s, a, j) => s + a * x[j], 0)); const l = Math.hypot(...y); if (l < 1e-12) { lam = 0; break; } x = y.map(v => v / l); lam = l; } out.push(Math.sqrt(Math.max(0, lam))); S = S.map((r, i) => r.map((a, j) => a - lam * x[i] * x[j])); }
    return out;
  };
  /* prompting with k examples of e tokens per call vs a one-off fine-tune costing F token-equivalents */
  A.breakEven = (k, e, F) => ({ perCall: k * e, calls: Math.ceil(F / (k * e)) });

  /* ---- agents: tools, a scripted policy that reads tool results, and the loop ---- */
  const ORDERS = { 7: [{ sku: 'LAMP-2', qty: 2 }, { sku: 'DESK-1', qty: 1 }] };
  const PRICES = { 'LAMP-2': 24.5, 'DESK-1': 189 };
  A.TOOLS = [
    { name: 'get_order', desc: 'Look up the items in an order', params: { order_id: 'integer' } },
    { name: 'get_price', desc: 'Unit price of a product in USD', params: { sku: 'string' } },
    { name: 'calculator', desc: 'Evaluate an arithmetic expression', params: { expr: 'string' } },
    { name: 'convert_currency', desc: 'Convert an amount between currencies', params: { amount: 'number', to: 'string' } }
  ];
  A.RATE = 0.92;
  A.exec = function (name, args) {
    if (name === 'get_order') return ORDERS[args.order_id] ? { items: ORDERS[args.order_id] } : { error: 'order not found' };
    if (name === 'get_price') return PRICES[args.sku] != null ? { sku: args.sku, usd: PRICES[args.sku] } : { error: `unknown sku ${args.sku}` };
    if (name === 'calculator') { if (!/^[\d.+*()\s-]+$/.test(args.expr)) return { error: 'bad expression' }; return { value: +Function('return (' + args.expr + ')')().toFixed(2) }; }
    if (name === 'convert_currency') return { amount: +(args.amount * (args.to === 'EUR' ? A.RATE : 1)).toFixed(2), currency: args.to };
    return { error: 'no such tool' };
  };
  /* the "model": decides the next action from the conversation so far (stands in for an LLM) */
  A.policy = function (hist, opts) {
    const res = name => hist.filter(m => m.role === 'tool' && m.name === name);
    const order = res('get_order')[0];
    if (!order) return { calls: [{ name: 'get_order', args: { order_id: 7 } }], thought: 'I need the items in order 7.' };
    const items = order.out.items, prices = res('get_price').filter(m => !m.out.error);
    const errs = res('get_price').filter(m => m.out.error), fixed = new Set(prices.map(m => m.out.sku));
    if (prices.length < items.length) {
      const need = items.filter(it => !fixed.has(it.sku));
      if (opts.typo && !errs.length) return { calls: need.map(it => ({ name: 'get_price', args: { sku: it.sku === 'LAMP-2' ? 'LAMP2' : it.sku } })), thought: 'Look up both prices in parallel.' };
      return { calls: need.map(it => ({ name: 'get_price', args: { sku: it.sku } })), thought: errs.length ? 'The SKU was mistyped; retry with the exact SKU from the order.' : 'Look up both prices in parallel.' };
    }
    const calc = res('calculator')[0];
    if (!calc) { const p = Object.fromEntries(prices.map(m => [m.out.sku, m.out.usd])); return { calls: [{ name: 'calculator', args: { expr: items.map(it => `${it.qty} * ${p[it.sku]}`).join(' + ') } }], thought: 'Total = Σ qty × price; use the calculator, not mental arithmetic.' }; }
    const conv = res('convert_currency')[0];
    if (!conv) return { calls: [{ name: 'convert_currency', args: { amount: calc.out.value, to: 'EUR' } }], thought: 'Convert the USD total to EUR.' };
    return { final: `Order 7 costs ${conv.out.amount.toFixed(2)} EUR (${calc.out.value.toFixed(2)} USD).`, thought: 'I have everything I need.' };
  };
  A.tokens = m => Math.ceil(JSON.stringify(m).length / 4);
  A.run = function (opts = {}) {
    const maxSteps = opts.maxSteps || 8, sys = { role: 'system', content: 'You are a shop assistant. Use the tools. Tools: ' + A.TOOLS.map(t => t.name).join(', ') }, hist = [sys, { role: 'user', content: 'What does order 7 cost in euros?' }];
    const steps = []; let inTok = 0, outTok = 0;
    for (let s = 0; s < maxSteps; s++) {
      const ctx = hist.reduce((a, m) => a + A.tokens(m), 0) + A.tokens(A.TOOLS); inTok += ctx;
      const act = A.policy(hist, opts), msg = { role: 'assistant', thought: act.thought, calls: act.calls, content: act.final }; hist.push(msg); outTok += A.tokens(msg);
      if (act.final) { steps.push({ s, ctx, act, results: [] }); break; }
      const results = act.calls.map(c => { const out = A.exec(c.name, c.args), m = { role: 'tool', name: c.name, args: c.args, out }; hist.push(m); return m; });
      steps.push({ s, ctx, act, results });
    }
    const done = steps.length && steps[steps.length - 1].act.final;
    return { steps, hist, inTok, outTok, calls: steps.reduce((a, s) => a + (s.act.calls ? s.act.calls.length : 0), 0), done, answer: done ? steps[steps.length - 1].act.final : null };
  };
  /* chance an n-step plan succeeds if each step works with probability p and may be retried r times */
  A.reliability = (p, n, r = 0) => Math.pow(1 - Math.pow(1 - p, r + 1), n);
  VCS.adapt = A;
})();

/* ---------- Asymptotic analysis: growth rates, Big-O witnesses, counted loop operations with doubling ratios, recursion trees and the master theorem (VCS.asy) ---------- */
(function () {
  const Y = {};
  const lg = Math.log2;
  Y.GROWTH = [['1', n => 1], ['log n', n => lg(n)], ['n', n => n], ['n log n', n => n * lg(n)], ['n²', n => n * n], ['n³', n => n ** 3], ['2ⁿ', n => 2 ** n], ['n!', n => { let f = 1; for (let k = 2; k <= n; k++) { f *= k; if (f > 1e300) return Infinity; } return f; }]];
  /* largest n solvable in a time budget at 1e9 simple operations per second */
  Y.maxN = function (f, ops) { let lo = 1, hi = 2; if (f(1) > ops) return 0; if (f(2 ** 60) <= ops) return Infinity; while (f(hi) <= ops && hi < 1e18) hi *= 2; while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (f(m) <= ops) lo = m; else hi = m; } return lo; };
  /* smallest n0 with f(n) ≤ c·g(n) for every n ≥ n0 up to a horizon */
  Y.witness = function (f, g, c, horizon = 10000) { let n0 = null; for (let n = 1; n <= horizon; n++) { if (f(n) <= c * g(n)) { if (n0 == null) n0 = n; } else n0 = null; } return n0; };
  /* loop shapes whose basic operation is actually counted */
  Y.LOOPS = [
    { id: 'single', code: 'for i in 0..n−1: op()', big: 'n', run: n => { let c = 0; for (let i = 0; i < n; i++) c++; return c; } },
    { id: 'nested', code: 'for i < n: for j < n: op()', big: 'n²', run: n => { let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c++; return c; } },
    { id: 'triangle', code: 'for i < n: for j < i: op()', big: 'n²', run: n => { let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) c++; return c; } },
    { id: 'halving', code: 'i = n; while i > 1: i = i / 2; op()', big: 'log n', run: n => { let c = 0; for (let i = n; i > 1; i = Math.floor(i / 2)) c++; return c; } },
    { id: 'nlogn', code: 'for i < n: j = 1; while j < n: j = 2j; op()', big: 'n log n', run: n => { let c = 0; for (let i = 0; i < n; i++) for (let j = 1; j < n; j *= 2) c++; return c; } },
    { id: 'cubic', code: 'for i < n: for j < n: for k < n: op()', big: 'n³', run: n => { let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) c++; return c; } }
  ];
  Y.doubling = (L, ns) => ns.map((n, i) => ({ n, c: L.run(n), r: i ? L.run(n) / L.run(ns[i - 1]) : null }));
  /* T(n) = a T(n/b) + n^d with T(1) = 1, computed exactly for n a power of b */
  Y.rec = function (a, b, d, n) { if (n <= 1) return 1; return a * Y.rec(a, b, d, n / b) + n ** d; };
  Y.levels = function (a, b, d, n) { const out = []; for (let i = 0, m = n; m >= 1; i++, m /= b) out.push({ i, nodes: a ** i, size: m, cost: a ** i * (m > 1 ? m ** d : 1) }); return out; };
  Y.pw = x => { const t = +x.toFixed(3); return t === 0 ? '1' : t === 1 ? 'n' : t === 2 ? 'n²' : t === 3 ? 'n³' : `n^${t}`; };
  Y.master = function (a, b, d) { const crit = Math.log(a) / Math.log(b), eps = 1e-9; if (Math.abs(d - crit) < eps) return { kase: 2, crit, big: d === 0 ? 'log n' : `${Y.pw(d)} log n`, why: 'every level costs the same' }; if (d > crit) return { kase: 3, crit, big: Y.pw(d), why: 'the root dominates' }; return { kase: 1, crit, big: Y.pw(crit), why: 'the leaves dominate' }; };
  Y.EXAMPLES = [['binary search', 1, 2, 0], ['merge sort', 2, 2, 1], ['Karatsuba multiply', 3, 2, 1], ['Strassen matrix multiply', 7, 2, 2], ['quadratic merge', 2, 2, 2]];
  Y.ratio = (a, b, d, n) => Y.rec(a, b, d, n) / Y.rec(a, b, d, n / 2);
  VCS.asy = Y;
})();

/* ---------- Approximate nearest-neighbour indexes: brute force, IVF (k-means lists + nprobe), HNSW (layered small-world graph, ef search), product quantisation with asymmetric distances, recall vs work (VCS.ann) ---------- */
(function () {
  const N = {};
  let seed = 11; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
  N.reseed = s => { seed = s; };
  N.d2 = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) { const t = a[i] - b[i]; s += t * t; } return s; };
  /* clustered data: c centres, points spread around them */
  N.make = function (n, dim, c = 12, spread = 0.6, s = 11) { seed = s; const C = Array.from({ length: c }, () => Array.from({ length: dim }, () => rnd() * 2 - 1)); return Array.from({ length: n }, (_, i) => C[i % c].map(x => x + gauss() * spread)); };
  N.queries = (X, q, s = 99) => { seed = s; return Array.from({ length: q }, () => X[Math.floor(rnd() * X.length)].map(v => v + gauss() * 0.2)); };
  /* HNSW neighbour heuristic: keep a candidate only if it is closer to the new point than to every neighbour already kept */
  N.select = function (X, q, W, M) { const out = []; for (const [d, e] of W) { if (out.length >= M) break; if (out.every(o => N.d2(X[e], X[o]) > d)) out.push(e); } for (const [, e] of W) { if (out.length >= M) break; if (!out.includes(e)) out.push(e); } return out; };
  N.brute = function (X, q, k) { const d = X.map((x, i) => [N.d2(x, q), i]).sort((a, b) => a[0] - b[0]); return { ids: d.slice(0, k).map(x => x[1]), dist: X.length }; };
  N.recall = (got, truth) => got.filter(x => truth.includes(x)).length / truth.length;
  /* k-means for IVF and PQ codebooks */
  N.kmeans = function (X, k, iters = 12, s = 5) {
    seed = s; let C = Array.from({ length: k }, (_, j) => X[Math.floor(rnd() * X.length)].slice()); let A = [];
    for (let it = 0; it < iters; it++) {
      A = X.map(x => { let b = 0, bd = Infinity; C.forEach((c, j) => { const d = N.d2(x, c); if (d < bd) { bd = d; b = j; } }); return b; });
      const S = C.map(c => c.map(() => 0)), cnt = C.map(() => 0);
      X.forEach((x, i) => { cnt[A[i]]++; x.forEach((v, t) => (S[A[i]][t] += v)); });
      C = C.map((c, j) => cnt[j] ? S[j].map(v => v / cnt[j]) : X[Math.floor(rnd() * X.length)].slice());
    }
    return { C, A };
  };
  N.ivfBuild = function (X, nlist) { const km = N.kmeans(X, nlist), lists = km.C.map(() => []); km.A.forEach((a, i) => lists[a].push(i)); return { C: km.C, lists, nlist }; };
  N.ivfSearch = function (X, I, q, k, nprobe) {
    const order = I.C.map((c, j) => [N.d2(c, q), j]).sort((a, b) => a[0] - b[0]).slice(0, nprobe).map(x => x[1]);
    const cand = order.flatMap(j => I.lists[j]), d = cand.map(i => [N.d2(X[i], q), i]).sort((a, b) => a[0] - b[0]);
    return { ids: d.slice(0, k).map(x => x[1]), dist: I.nlist + cand.length, probed: order };
  };
  /* HNSW: level ~ floor(−ln U · mL), greedy descent on upper layers, beam search (ef) on layer 0 */
  N.hnswBuild = function (X, M = 8, efC = 40, s = 3) {
    seed = s; const mL = 1 / Math.log(M), levels = X.map(() => Math.floor(-Math.log(Math.max(1e-9, rnd())) * mL)), G = [];
    let entry = -1, top = -1, dists = 0; const D = (a, b) => { dists++; return N.d2(X[a], X[b]); };
    const search = (q, ep, ef, L) => {
      const vis = new Set([ep]), cand = [[D(q, ep), ep]], res = [[cand[0][0], ep]];
      while (cand.length) { cand.sort((a, b) => a[0] - b[0]); const [dc, c] = cand.shift(); res.sort((a, b) => a[0] - b[0]); if (dc > res[res.length - 1][0] && res.length >= ef) break;
        (G[L][c] || []).forEach(e => { if (vis.has(e)) return; vis.add(e); const de = D(q, e); if (res.length < ef || de < res[res.length - 1][0]) { cand.push([de, e]); res.push([de, e]); res.sort((a, b) => a[0] - b[0]); if (res.length > ef) res.pop(); } }); }
      return res;
    };
    X.forEach((_, i) => {
      const l = levels[i]; for (let L = 0; L <= l; L++) { G[L] = G[L] || {}; G[L][i] = []; }
      if (entry < 0) { entry = i; top = l; return; }
      let ep = entry;
      for (let L = top; L > l; L--) ep = search(i, ep, 1, L)[0][1];
      for (let L = Math.min(l, top); L >= 0; L--) {
        const W = search(i, ep, efC, L), cap = L ? M : 2 * M, nb = N.select(X, i, W, M);
        G[L][i] = nb; nb.forEach(e => { const lst = G[L][e]; lst.push(i); if (lst.length > cap) { const Wc = lst.map(o => [N.d2(X[e], X[o]), o]).sort((a, b) => a[0] - b[0]); G[L][e] = N.select(X, e, Wc, cap); } });
        ep = W[0][1];
      }
      if (l > top) { top = l; entry = i; }
    });
    return { G, entry, top, levels, M, buildDist: dists };
  };
  N.hnswSearch = function (X, H, q, k, ef) {
    let dists = 0; const D = i => { dists++; return N.d2(X[i], q); }, path = [], moves = [];
    let ep = H.entry, de = D(ep);
    for (let L = H.top; L > 0; L--) { let changed = true; while (changed) { changed = false; const from = ep; (H.G[L][from] || []).forEach(e => { const d = D(e); if (d < de) { de = d; ep = e; changed = true; } }); if (ep !== from) moves.push([L, from, ep]); } path.push([L, ep]); }
    const vis = new Set([ep]), cand = [[de, ep]], res = [[de, ep]];
    while (cand.length) { cand.sort((a, b) => a[0] - b[0]); const [dc, c] = cand.shift(); if (res.length >= ef && dc > res[res.length - 1][0]) break;
      (H.G[0][c] || []).forEach(e => { if (vis.has(e)) return; vis.add(e); const d = D(e); if (res.length < ef || d < res[res.length - 1][0]) { cand.push([d, e]); res.push([d, e]); res.sort((a, b) => a[0] - b[0]); if (res.length > ef) res.pop(); } }); }
    return { ids: res.slice(0, k).map(x => x[1]), dist: dists, path, moves, visited: [...vis], entry: H.entry };
  };
  /* product quantisation: m sub-spaces, ks centroids each; asymmetric distance via lookup tables */
  N.pqBuild = function (X, m, ks) {
    const dim = X[0].length, ds = dim / m, books = [], codes = X.map(() => []);
    for (let j = 0; j < m; j++) { const sub = X.map(x => x.slice(j * ds, (j + 1) * ds)), km = N.kmeans(sub, ks, 10, 7 + j); books.push(km.C); km.A.forEach((a, i) => (codes[i][j] = a)); }
    return { m, ks, ds, books, codes, bytes: m * Math.ceil(Math.log2(ks)) / 8, rawBytes: dim * 4 };
  };
  N.pqSearch = function (X, P, q, k, rerank = 0) {
    const T = P.books.map((B, j) => B.map(c => N.d2(c, q.slice(j * P.ds, (j + 1) * P.ds))));
    const d = P.codes.map((c, i) => [c.reduce((s, a, j) => s + T[j][a], 0), i]).sort((a, b) => a[0] - b[0]);
    if (!rerank) return { ids: d.slice(0, k).map(x => x[1]), approx: d.slice(0, k) };
    const r = d.slice(0, rerank).map(([, i]) => [N.d2(X[i], q), i]).sort((a, b) => a[0] - b[0]);
    return { ids: r.slice(0, k).map(x => x[1]) };
  };
  /* average recall@k and distance computations over a query set */
  N.evaluate = function (X, Q, k, fn) { let r = 0, dist = 0; Q.forEach(q => { const t = N.brute(X, q, k).ids, g = fn(q); r += N.recall(g.ids, t); dist += g.dist || 0; }); return { recall: r / Q.length, dist: dist / Q.length }; };
  /* a shared benchmark: 2 000 points in 16-D, 20 queries */
  N.bench = function () {
    if (N._b) return N._b; const X = N.make(2000, 16), Q = N.queries(X, 20), k = 10, I = N.ivfBuild(X, 32), H = N.hnswBuild(X, 8, 40), P = N.pqBuild(X, 4, 16);
    return (N._b = { X, Q, k, I, H, P });
  };
  VCS.ann = N;
})();

/* ---------- LLM evaluation: golden set, normalised exact match and token F1, a biased LLM-as-judge versus human labels (agreement, Cohen's kappa), pairwise position bias and swapping, paired bootstrap confidence intervals, sample size, regression gates (VCS.leval) ---------- */
(function () {
  const E = {};
  /* [category, question, reference, output of version A, output of version B, human score 1–5 for A, human score for B] */
  E.GOLD = [
    ['fact', 'Boiling point of water at sea level in °C?', '100', '100 °C', '100', 5, 5],
    ['fact', 'How many sides does a hexagon have?', '6', 'six', 'A hexagon has 6 sides.', 4, 5],
    ['fact', 'Chemical symbol for sodium?', 'Na', 'Na', 'So', 5, 1],
    ['fact', 'Largest planet in the solar system?', 'Jupiter', 'Jupiter', 'Jupiter, by a wide margin, is the largest planet in our solar system.', 5, 5],
    ['fact', 'Freezing point of water in °F?', '32', '0', '32 °F', 1, 5],
    ['fact', 'How many bits are in a byte?', '8', '8 bits', '8', 5, 5],
    ['fact', 'Speed of light in vacuum, km/s (approx.)?', '300000', '300,000 km/s', 'about 3 × 10⁵ km/s', 5, 4],
    ['math', '17 × 3 = ?', '51', '51', '51', 5, 5],
    ['math', '15 % of 80 = ?', '12', '12', '12.5', 5, 1],
    ['math', 'Square root of 144?', '12', '12', '12', 5, 5],
    ['math', '2 to the power 10?', '1024', '1024', '1000', 5, 1],
    ['math', 'Average of 4, 8 and 12?', '8', '8', '8', 5, 5],
    ['math', '7! / 5! = ?', '42', '42', '42', 5, 5],
    ['math', 'Next prime after 13?', '17', '15', '17', 1, 5],
    ['format', 'Reply with only the ISO date for 4 March 2026.', '2026-03-04', '2026-03-04', 'The ISO date is 2026-03-04.', 5, 2],
    ['format', 'Answer yes or no: is 9 a prime number?', 'no', 'no', 'No, 9 = 3 × 3 so it is not prime.', 5, 2],
    ['format', 'Give the hex code for pure red, nothing else.', '#ff0000', '#FF0000', '#ff0000', 5, 5],
    ['format', 'Return the word "ok" in lower case only.', 'ok', 'OK', 'ok', 2, 5],
    ['format', 'Reply with a single digit: 3 + 4', '7', '7', 'Seven', 5, 2],
    ['format', 'Reply with only the unit symbol for kilogram.', 'kg', 'kg', 'kg', 5, 5]
  ];
  const ART = new Set(['a', 'an', 'the']);
  E.norm = s => s.toLowerCase().replace(/(\d),(\d)/g, '$1$2').replace(/[^\p{L}\p{N}#.\s-]/gu, ' ').split(/\s+/).filter(w => w && !ART.has(w)).map(w => w.replace(/\.$/, ''));
  E.em = (out, ref) => E.norm(out).join(' ') === E.norm(ref).join(' ') ? 1 : 0;
  E.f1 = function (out, ref) { const o = E.norm(out), r = E.norm(ref), cnt = new Map(); r.forEach(w => cnt.set(w, (cnt.get(w) || 0) + 1)); let same = 0; o.forEach(w => { if (cnt.get(w)) { same++; cnt.set(w, cnt.get(w) - 1); } }); if (!same) return 0; const p = same / o.length, rc = same / r.length; return 2 * p * rc / (p + rc); };
  /* a stand-in judge: reads overlap with the reference, but likes long answers (verbosity bias) and ignores format instructions */
  E.judge = function (out, ref) { const f = E.f1(out, ref), hit = E.norm(out).includes(E.norm(ref)[0]) ? 1 : 0, words = out.split(/\s+/).length; return Math.max(1, Math.min(5, Math.round(1 + 3 * Math.max(f, hit) + (words > 6 ? 1 : 0)))); };
  E.scores = function () { return E.GOLD.map(([cat, q, ref, a, b, ha, hb]) => ({ cat, q, ref, a, b, ha, hb, emA: E.em(a, ref), emB: E.em(b, ref), f1A: E.f1(a, ref), f1B: E.f1(b, ref), jA: E.judge(a, ref), jB: E.judge(b, ref) })); };
  E.kappa = function (x, y) { const n = x.length, po = x.filter((v, i) => v === y[i]).length / n, px = x.filter(v => v).length / n, py = y.filter(v => v).length / n, pe = px * py + (1 - px) * (1 - py); return { po, pe, k: (po - pe) / (1 - pe) }; };
  /* pairwise judge: prefers the clearly better answer, otherwise whichever it reads first (position bias) */
  E.pair = (first, second, ref) => { const d = E.f1(first, ref) - E.f1(second, ref); return Math.abs(d) < 0.34 ? 'first' : d > 0 ? 'first' : 'second'; };
  E.pairwise = function () { const S = E.scores(); let aFirst = 0, bFirst = 0, swapped = 0, ties = 0; S.forEach(s => { const w1 = E.pair(s.a, s.b, s.ref) === 'first' ? 'A' : 'B', w2 = E.pair(s.b, s.a, s.ref) === 'first' ? 'B' : 'A'; if (w1 === 'A') aFirst++; if (w2 === 'A') bFirst++; if (w1 === w2) { if (w1 === 'A') swapped++; } else ties++; }); return { n: S.length, aWhenFirst: aFirst, aWhenSecond: bFirst, consistentA: swapped, inconsistent: ties }; };
  let seed = 17; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  E.bootstrap = function (x, y, B = 2000, s = 17) { seed = s; const n = x.length, diffs = []; for (let b = 0; b < B; b++) { let t = 0; for (let i = 0; i < n; i++) { const j = Math.floor(rnd() * n); t += x[j] - y[j]; } diffs.push(t / n); } diffs.sort((a, b) => a - b); const mean = x.reduce((a, v, i) => a + v - y[i], 0) / n; return { mean, lo: diffs[Math.floor(0.025 * B)], hi: diffs[Math.floor(0.975 * B)], diffs }; };
  E.sampleSize = (p, delta, za = 1.96, zb = 0.8416) => Math.ceil((za + zb) ** 2 * 2 * p * (1 - p) / delta ** 2);
  E.byCat = function (S, key) { const out = {}; S.forEach(s => { out[s.cat] = out[s.cat] || { n: 0, pass: 0 }; out[s.cat].n++; out[s.cat].pass += s[key]; }); return out; };
  E.gate = function (S, tol = 0.1) { const a = E.byCat(S, 'emA'), b = E.byCat(S, 'emB'); return Object.keys(a).map(c => ({ cat: c, a: a[c].pass / a[c].n, b: b[c].pass / b[c].n, drop: a[c].pass / a[c].n - b[c].pass / b[c].n, fail: a[c].pass / a[c].n - b[c].pass / b[c].n > tol })); };
  VCS.leval = E;
})();

/* ---------- Change data capture: a scripted change log with LSNs and before/after images, query-based polling on updated_at (missed deletes and intermediate states), log-based replay, snapshot + log hand-off, key-partitioned ordering, the dual-write problem versus the transactional outbox with idempotent consumers, consumer lag (VCS.cdc) ---------- */
(function () {
  const C = {};
  /* [time (s), op, id, after-image {status, amount}] — op c = insert, u = update, d = delete; LSNs are assigned in order */
  C.SCRIPT = [
    [1, 'c', 101, { status: 'new', amount: 40 }], [2, 'c', 102, { status: 'new', amount: 15 }], [3, 'u', 101, { status: 'paid', amount: 40 }],
    [4, 'c', 103, { status: 'new', amount: 70 }], [6, 'u', 102, { status: 'paid', amount: 15 }], [7, 'u', 102, { status: 'shipped', amount: 15 }],
    [8, 'd', 103, null], [9, 'c', 104, { status: 'new', amount: 25 }], [11, 'u', 101, { status: 'shipped', amount: 40 }],
    [12, 'u', 104, { status: 'paid', amount: 30 }], [13, 'c', 105, { status: 'new', amount: 55 }], [14, 'd', 104, null],
    [16, 'u', 105, { status: 'paid', amount: 55 }], [17, 'u', 101, { status: 'delivered', amount: 40 }], [18, 'c', 106, { status: 'new', amount: 12 }],
    [19, 'u', 105, { status: 'cancelled', amount: 55 }]
  ];
  /* the change log as a log-based connector would emit it: lsn, ts, op, key, before, after */
  C.log = function () { const st = {}; return C.SCRIPT.map(([t, op, id, after], i) => { const ev = { lsn: 1000 + i * 8, ts: t, op, id, before: st[id] ? { ...st[id] } : null, after: after ? { ...after } : null }; if (op === 'd') delete st[id]; else st[id] = { ...after, updated: t }; return ev; }); };
  const fmt = st => Object.keys(st).map(Number).sort((a, b) => a - b).map(k => `${k}:${st[k].status}/${st[k].amount}`).join(' ');
  C.fmt = fmt;
  /* source table at time t */
  C.truth = function (t = Infinity) { const st = {}; C.SCRIPT.forEach(([ts, op, id, after]) => { if (ts > t) return; if (op === 'd') delete st[id]; else st[id] = { ...after, updated: ts }; }); return st; };
  /* apply one change event to a replica (upsert by key, delete by key) — idempotent for full row images */
  C.apply = function (st, ev) { if (ev.op === 'd') delete st[ev.id]; else st[ev.id] = { ...ev.after, updated: ev.ts }; return st; };
  C.same = (a, b) => fmt(a) === fmt(b);
  /* query-based CDC: every `every` seconds run SELECT * WHERE updated > last_seen; deletes are invisible, intermediate states between polls are lost */
  C.poll = function (every = 5, end = 20) {
    const rep = {}, polls = []; let last = 0, queries = 0;
    for (let t = every; t <= end; t += every) { const st = C.truth(t), rows = Object.entries(st).filter(([, r]) => r.updated > last).map(([k, r]) => [+k, { ...r }]); rows.forEach(([k, r]) => (rep[k] = r)); polls.push({ t, rows: rows.map(([k, r]) => `${k}:${r.status}`) }); queries++; last = t; }
    const tr = C.truth(end), ghosts = Object.keys(rep).filter(k => !tr[k]).map(Number);
    const seenVersions = polls.reduce((a, p) => a + p.rows.length, 0), changes = C.SCRIPT.filter(s => s[0] <= end).length;
    return { rep, polls, queries, ghosts, seen: seenVersions, changes, missed: changes - seenVersions, correct: C.same(rep, tr) };
  };
  /* log-based CDC: replay every event in LSN order */
  C.replay = function (events = C.log()) { const st = {}; events.forEach(e => C.apply(st, e)); return { rep: st, n: events.length, correct: C.same(st, C.truth()) }; };
  /* initial snapshot taken at snapshot LSN, then stream the log from `from`: from = snap is exact, from < snap re-applies (harmless with full images), from > snap loses changes */
  C.handoff = function (snapAt, from) {
    const L = C.log(), rep = {}; L.filter(e => e.lsn <= snapAt).forEach(e => C.apply(rep, e));
    const tail = L.filter(e => e.lsn > from); tail.forEach(e => C.apply(rep, e));
    const overlap = L.filter(e => e.lsn > from && e.lsn <= snapAt).length, gap = L.filter(e => e.lsn > snapAt && e.lsn <= from).length;
    return { rep, overlap, gap, streamed: tail.length, correct: C.same(rep, C.truth()) };
  };
  /* partitioning: events hashed by key keep per-key order; round-robin spreads one key over partitions and a consumer reading partitions at different speeds applies them out of order */
  C.partitioned = function (P = 4, byKey = true) {
    const L = C.log(), parts = Array.from({ length: P }, () => []);
    L.forEach((e, i) => parts[byKey ? e.id % P : i % P].push(e));
    const speed = parts.map((_, p) => 1 + p), out = [], idx = parts.map(() => 0); /* partition p delivers `1 + p` events per tick */
    while (idx.some((v, p) => v < parts[p].length)) parts.forEach((q, p) => { for (let s = 0; s < speed[p] && idx[p] < q.length; s++) out.push(q[idx[p]++]); });
    const rep = {}; out.forEach(e => C.apply(rep, e)); const tr = C.truth(), keys = new Set([...Object.keys(rep), ...Object.keys(tr)]);
    const wrong = [...keys].filter(k => JSON.stringify(rep[k] && [rep[k].status, rep[k].amount]) !== JSON.stringify(tr[k] && [tr[k].status, tr[k].amount])).map(Number);
    let inversions = 0; const lastLsn = {}; out.forEach(e => { if (lastLsn[e.id] > e.lsn) inversions++; lastLsn[e.id] = Math.max(lastLsn[e.id] || 0, e.lsn); });
    return { parts: parts.map(q => q.map(e => e.id)), order: out.map(e => e.lsn), rep, wrong, inversions, correct: !wrong.length };
  };
  /* dual write vs outbox over n orders; crash points are drawn from a seeded generator. dual write: commit row, then publish (crash in between = lost event).
     outbox: commit row + outbox row in one transaction; relay publishes then marks sent (crash in between = duplicate); consumer dedupes by event id */
  C.delivery = function (n = 1000, pCrash = 0.02, s = 7) {
    let seed = s; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    let dLost = 0, dPhantom = 0, oDup = 0, applied = 0, deduped = 0; const seenIds = new Set();
    for (let i = 0; i < n; i++) {
      const r = rnd(); if (r < pCrash) dLost++; else if (r < 2 * pCrash) dPhantom++; /* publish first then crash before commit: event for a row that never existed */
      const deliveries = rnd() < pCrash ? 2 : 1; if (deliveries === 2) oDup++;
      for (let k = 0; k < deliveries; k++) { if (seenIds.has(i)) deduped++; else { seenIds.add(i); applied++; } }
    }
    return { n, pCrash, dual: { lost: dLost, phantom: dPhantom, bad: dLost + dPhantom }, outbox: { lost: 0, delivered: n + oDup, dup: oDup, applied, deduped } };
  };
  /* consumer lag: producer rate per second varies, consumer drains at most `cap` events per second */
  C.lag = function (cap = 140, rates = [80, 90, 100, 150, 220, 260, 240, 180, 120, 90, 70, 60, 60, 70, 80, 90, 80, 70, 60, 60]) {
    let q = 0; const series = rates.map(r => { q = Math.max(0, q + r - cap); return q; }); const peak = Math.max(...series);
    return { rates, cap, series, peak, peakAt: series.indexOf(peak), drained: series.findIndex((v, i) => i > series.indexOf(peak) && v === 0) };
  };
  VCS.cdc = C;
})();

/* ---------- Stream sketches: seeded 32-bit hashing, a Zipf click stream, Count-Min sketch (standard and conservative update, ε/δ bounds, heavy hitters), HyperLogLog (bucket + leading-zero rank, harmonic-mean estimate, linear-counting correction, error versus registers, lossless merge), memory versus exact structures (VCS.skt) ---------- */
(function () {
  const K = {};
  /* murmur3 finaliser on an integer key mixed with a seed: a fast, well-spread 32-bit hash */
  K.hash = function (x, seed = 0) { let h = (x ^ Math.imul(seed + 1, 0x9e3779b1)) >>> 0; h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };
  K.bits = (h, n = 32) => (h >>> 0).toString(2).padStart(32, '0').slice(32 - n);
  /* Zipf(s) stream of N events over U item ids 1..U: a few items are very popular, most are rare */
  K.stream = function (N = 20000, U = 2000, s = 1.1, seed = 5) {
    let r = seed; const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
    const w = Array.from({ length: U }, (_, i) => 1 / Math.pow(i + 1, s)), cdf = []; let acc = 0; const tot = w.reduce((a, b) => a + b, 0); w.forEach(v => cdf.push((acc += v / tot)));
    const out = new Array(N); for (let i = 0; i < N; i++) { const u = rnd(); let lo = 0, hi = U - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < u) lo = m + 1; else hi = m; } out[i] = lo + 1; }
    return out;
  };
  K.exact = S => { const m = new Map(); S.forEach(x => m.set(x, (m.get(x) || 0) + 1)); return m; };
  /* Count-Min sketch: d rows of w counters; add increments one counter per row, query takes the row minimum */
  K.cms = function (w, d) { return { w, d, T: Array.from({ length: d }, () => new Uint32Array(w)), n: 0 }; };
  K.cols = (S, x) => Array.from({ length: S.d }, (_, j) => K.hash(x, 101 + j) % S.w);
  K.add = function (S, x, c = 1, conservative = false) {
    const cs = K.cols(S, x); S.n += c;
    if (!conservative) cs.forEach((col, j) => (S.T[j][col] += c));
    else { const est = Math.min(...cs.map((col, j) => S.T[j][col])) + c; cs.forEach((col, j) => { if (S.T[j][col] < est) S.T[j][col] = est; }); }
    return cs;
  };
  K.query = (S, x) => Math.min(...K.cols(S, x).map((col, j) => S.T[j][col]));
  K.build = function (stream, w, d, conservative = false) { const S = K.cms(w, d); stream.forEach(x => K.add(S, x, 1, conservative)); return S; };
  /* error report against exact counts: Count-Min never under-counts; with probability ≥ 1 − δ the over-count is ≤ εN, ε = e/w, δ = e^−d */
  K.errors = function (S, ex) {
    const N = S.n, eps = Math.E / S.w, delta = Math.exp(-S.d); let sum = 0, max = 0, over = 0, under = 0, exact = 0;
    ex.forEach((c, x) => { const e = K.query(S, x) - c; if (e < 0) under++; if (e === 0) exact++; sum += e; max = Math.max(max, e); if (e > eps * N) over++; });
    return { N, eps, delta, bound: eps * N, mean: sum / ex.size, max, beyond: over / ex.size, under, exact: exact / ex.size, bytes: S.w * S.d * 4 };
  };
  /* heavy hitters: items whose estimate ≥ φN (candidates checked as they stream past); no true heavy hitter is ever missed */
  K.heavy = function (S, ex, phi) {
    const thr = phi * S.n, rep = [...ex.keys()].filter(x => K.query(S, x) >= thr).sort((a, b) => K.query(S, b) - K.query(S, a)), truth = [...ex.keys()].filter(x => ex.get(x) >= thr);
    return { thr, rep, truth, fp: rep.filter(x => ex.get(x) < thr), missed: truth.filter(x => !rep.includes(x)) };
  };
  /* HyperLogLog with 2^p registers over 32-bit hashes */
  K.alpha = m => m === 16 ? 0.673 : m === 32 ? 0.697 : m === 64 ? 0.709 : 0.7213 / (1 + 1.079 / m);
  K.hll = p => ({ p, m: 1 << p, R: new Uint8Array(1 << p) });
  K.rank = function (h, p) { const rest = (h << p) >>> 0, maxr = 32 - p + 1; if (!rest) return maxr; return Math.min(Math.clz32(rest) + 1, maxr); };
  K.hadd = function (H, x, seed = 7) { const h = K.hash(x, seed), b = h >>> (32 - H.p), r = K.rank(h, H.p); if (r > H.R[b]) H.R[b] = r; return { h, b, r }; };
  K.hest = function (H) {
    const m = H.m; let z = 0, zeros = 0; for (let i = 0; i < m; i++) { z += Math.pow(2, -H.R[i]); if (!H.R[i]) zeros++; }
    const raw = K.alpha(m) * m * m / z; let est = raw, mode = 'harmonic';
    if (raw <= 2.5 * m && zeros) { est = m * Math.log(m / zeros); mode = 'linear counting'; }
    return { raw, est, zeros, mode, se: 1.04 / Math.sqrt(m), bytes: Math.ceil(m * 6 / 8) };
  };
  K.hbuild = function (items, p, seed = 7) { const H = K.hll(p); items.forEach(x => K.hadd(H, x, seed)); return H; };
  K.merge = (A, B) => ({ p: A.p, m: A.m, R: A.R.map((v, i) => Math.max(v, B.R[i])) });
  /* distinct items 1..D, each repeated, in a shuffled order — duplicates must not change the estimate */
  K.distinct = (D, reps = 3, off = 0) => { const a = []; for (let r = 0; r < reps; r++) for (let i = 1; i <= D; i++) a.push(off + ((i * 7919 + r * 104729) % D) + 1); return a; };
  /* relative error of HLL over several hash seeds, for a range of register counts */
  K.errCurve = function (D = 50000, ps = [4, 6, 8, 10, 12, 14], seeds = 8) {
    const items = []; for (let i = 1; i <= D; i++) items.push(i);
    return ps.map(p => { let s2 = 0; const ests = []; for (let s = 0; s < seeds; s++) { const e = K.hest(K.hbuild(items, p, 31 + s)).est; ests.push(e); s2 += ((e - D) / D) ** 2; } return { p, m: 1 << p, rmse: Math.sqrt(s2 / seeds), theory: 1.04 / Math.sqrt(1 << p), ests }; });
  };
  VCS.skt = K;
})();

/* ---------- Core data structures: linked lists (pointer surgery, reversal, Floyd's cycle detection, array-vs-list costs), stacks (bracket matching, shunting-yard, postfix evaluation, monotonic stack), circular queues and deques (sliding-window maximum), binary heaps (sift-up/down traces, bottom-up build), union–find (rank, path compression) (VCS.core) ---------- */
(function () {
  const C = {};
  /* ---------- linked list: nodes live in an array “memory”; next = index or -1 ---------- */
  C.list = vals => { const mem = vals.map((v, i) => ({ v, next: i + 1 < vals.length ? i + 1 : -1 })); return { mem, head: vals.length ? 0 : -1 }; };
  C.walk = L => { const out = []; let p = L.head, guard = 0; while (p !== -1 && guard++ < 1000) { out.push(L.mem[p].v); p = L.mem[p].next; } return out; };
  C.clone = L => ({ mem: L.mem.map(n => ({ ...n })), head: L.head });
  /* insert value after position k (k = -1 → new head); returns pointer writes and hops */
  C.insertAt = function (L0, k, v) {
    const L = C.clone(L0), id = L.mem.length; let p = L.head, hops = 0;
    if (k < 0) { L.mem.push({ v, next: L.head }); L.head = id; return { L, hops, writes: 2 }; }
    for (let i = 0; i < k; i++) { p = L.mem[p].next; hops++; }
    L.mem.push({ v, next: L.mem[p].next }); L.mem[p].next = id; return { L, hops, writes: 2 };
  };
  C.deleteAt = function (L0, k) {
    const L = C.clone(L0); let hops = 0;
    if (k === 0) { L.head = L.mem[L.head].next; return { L, hops, writes: 1 }; }
    let p = L.head; for (let i = 0; i < k - 1; i++) { p = L.mem[p].next; hops++; }
    L.mem[p].next = L.mem[L.mem[p].next].next; return { L, hops, writes: 1 };
  };
  /* iterative reversal with prev/cur/next — one trace row per node */
  C.reverse = function (L0) {
    const L = C.clone(L0), trace = []; let prev = -1, cur = L.head;
    while (cur !== -1) { const nx = L.mem[cur].next; L.mem[cur].next = prev; trace.push({ cur: L.mem[cur].v, prev: prev < 0 ? null : L.mem[prev].v, next: nx < 0 ? null : L.mem[nx].v }); prev = cur; cur = nx; }
    L.head = prev; return { L, trace };
  };
  /* Floyd: tortoise 1 step, hare 2 steps; on meeting, restart one at the head: they meet at the cycle start */
  C.floyd = function (L) {
    let s = L.head, f = L.head, steps = 0; const path = [];
    while (f !== -1 && L.mem[f].next !== -1) { s = L.mem[s].next; f = L.mem[L.mem[f].next].next; steps++; path.push([L.mem[s].v, L.mem[f].v]); if (s === f) break; }
    if (f === -1 || L.mem[f].next === -1) return { cycle: false, steps, path };
    const meet = L.mem[s].v; let a = L.head, mu = 0; while (a !== s) { a = L.mem[a].next; s = L.mem[s].next; mu++; }
    let lam = 1, b = L.mem[a].next; while (b !== a) { b = L.mem[b].next; lam++; }
    return { cycle: true, steps, path, meet, start: L.mem[a].v, mu, lam };
  };
  C.middle = function (L) { let s = L.head, f = L.head; while (f !== -1 && L.mem[f].next !== -1) { s = L.mem[s].next; f = L.mem[L.mem[f].next].next; } return L.mem[s].v; };
  /* cost model: elements moved / nodes visited for common operations on n items */
  C.costs = n => ({ arr: { front: n, back: 0, middle: Math.ceil(n / 2), access: 1 }, list: { front: 0, back: n - 1, middle: Math.floor(n / 2), access: Math.floor(n / 2) }, listTail: { back: 0 } });

  /* ---------- stacks ---------- */
  C.brackets = function (s) {
    const st = [], trace = [], P = { ')': '(', ']': '[', '}': '{' };
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if ('([{'.includes(ch)) { st.push(ch); trace.push([i, ch, 'push', st.join('')]); }
      else if (P[ch]) { if (!st.length || st[st.length - 1] !== P[ch]) { trace.push([i, ch, 'mismatch', st.join('')]); return { ok: false, at: i, trace }; } st.pop(); trace.push([i, ch, 'pop', st.join('')]); }
    }
    return { ok: !st.length, at: st.length ? s.length : -1, trace, left: st.join('') };
  };
  const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 }, RIGHT = { '^': true };
  C.tokens = s => s.match(/\d+(\.\d+)?|[+\-*/^()]/g) || [];
  /* Dijkstra's shunting-yard: infix → postfix (RPN) */
  C.toPostfix = function (expr) {
    const out = [], ops = [], trace = [];
    C.tokens(expr).forEach(t => {
      if (/\d/.test(t)) out.push(t);
      else if (t === '(') ops.push(t);
      else if (t === ')') { while (ops.length && ops[ops.length - 1] !== '(') out.push(ops.pop()); ops.pop(); }
      else { while (ops.length && ops[ops.length - 1] !== '(' && (PREC[ops[ops.length - 1]] > PREC[t] || (PREC[ops[ops.length - 1]] === PREC[t] && !RIGHT[t]))) out.push(ops.pop()); ops.push(t); }
      trace.push([t, out.join(' '), ops.join(' ')]);
    });
    while (ops.length) out.push(ops.pop());
    trace.push(['end', out.join(' '), '']);
    return { out, trace };
  };
  C.evalPostfix = function (out) {
    const st = [], trace = [];
    out.forEach(t => {
      if (/\d/.test(t)) st.push(+t);
      else { const b = st.pop(), a = st.pop(); st.push(t === '+' ? a + b : t === '-' ? a - b : t === '*' ? a * b : t === '/' ? a / b : Math.pow(a, b)); }
      trace.push([t, st.slice()]);
    });
    return { value: st[0], trace };
  };
  /* monotonic stack: next greater element to the right; every index pushed and popped at most once */
  C.nextGreater = function (a) {
    const res = a.map(() => -1), st = [], trace = []; let pops = 0;
    a.forEach((x, i) => { while (st.length && a[st[st.length - 1]] < x) { res[st.pop()] = x; pops++; } st.push(i); trace.push([i, x, st.map(j => a[j])]); });
    return { res, trace, pops, pushes: a.length };
  };

  /* ---------- queues ---------- */
  /* circular buffer of capacity cap: ops are ['e', v] (enqueue) or ['d'] (dequeue) */
  C.ring = function (cap, ops) {
    const buf = new Array(cap).fill(null); let head = 0, size = 0; const trace = [];
    ops.forEach(o => {
      let note;
      if (o[0] === 'e') { if (size === cap) note = `full: cannot enqueue ${o[1]}`; else { const tail = (head + size) % cap; buf[tail] = o[1]; size++; note = `enqueue ${o[1]} at slot ${tail}`; } }
      else { if (!size) note = 'empty'; else { note = `dequeue ${buf[head]} from slot ${head}`; buf[head] = null; head = (head + 1) % cap; size--; } }
      trace.push({ note, buf: buf.slice(), head, tail: (head + size) % cap, size });
    });
    return trace;
  };
  /* sliding-window maximum with a deque of indices whose values decrease */
  C.windowMax = function (a, k) {
    const dq = [], res = [], trace = []; let ops = 0;
    a.forEach((x, i) => {
      while (dq.length && dq[0] <= i - k) { dq.shift(); ops++; }
      while (dq.length && a[dq[dq.length - 1]] <= x) { dq.pop(); ops++; }
      dq.push(i); ops++;
      if (i >= k - 1) res.push(a[dq[0]]);
      trace.push([i, x, dq.map(j => a[j]), i >= k - 1 ? a[dq[0]] : null]);
    });
    return { res, trace, ops, naive: (a.length - k + 1) * k };
  };

  /* ---------- binary min-heap in an array: children of i are 2i+1, 2i+2 ---------- */
  C.heapPush = function (h0, v) {
    const h = h0.slice(), swaps = []; h.push(v); let i = h.length - 1, cmp = 0;
    while (i > 0) { const p = (i - 1) >> 1; cmp++; if (h[p] <= h[i]) break; [h[p], h[i]] = [h[i], h[p]]; swaps.push([p, i]); i = p; }
    return { h, swaps, cmp };
  };
  C.siftDown = function (h, i, n = h.length) {
    const swaps = []; let cmp = 0;
    for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < n) { cmp++; if (h[l] < h[m]) m = l; } if (r < n) { cmp++; if (h[r] < h[m]) m = r; } if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; swaps.push([i, m]); i = m; }
    return { swaps, cmp };
  };
  C.heapPop = function (h0) { const h = h0.slice(), top = h[0], last = h.pop(); let r = { swaps: [], cmp: 0 }; if (h.length) { h[0] = last; r = C.siftDown(h, 0); } return { h, top, swaps: r.swaps, cmp: r.cmp }; };
  /* bottom-up build (Floyd): sift down from the last parent; O(n) total */
  C.buildHeap = function (a) { const h = a.slice(); let swaps = 0, cmp = 0; const steps = []; for (let i = (h.length >> 1) - 1; i >= 0; i--) { const r = C.siftDown(h, i); swaps += r.swaps.length; cmp += r.cmp; steps.push([i, h.slice()]); } return { h, swaps, cmp, steps }; };
  C.buildByInsert = function (a) { let h = [], swaps = 0, cmp = 0; a.forEach(v => { const r = C.heapPush(h, v); h = r.h; swaps += r.swaps.length; cmp += r.cmp; }); return { h, swaps, cmp }; };
  C.isHeap = h => h.every((v, i) => !i || h[(i - 1) >> 1] <= v);
  /* deterministic pseudo-random integers */
  C.rand = function (n, max, s = 7) { let x = s; const out = []; for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) % 2147483648; out.push(1 + Math.floor(x / 2147483648 * max)); } return out; };
  /* top-k largest with a size-k min-heap */
  C.topK = function (a, k) { let h = [], ops = 0; a.forEach(v => { if (h.length < k) { h = C.heapPush(h, v).h; ops++; } else if (v > h[0]) { h[0] = v; C.siftDown(h, 0); ops++; } }); return { top: h.slice().sort((x, y) => y - x), ops }; };

  /* ---------- union–find ---------- */
  C.dsu = n => ({ p: Array.from({ length: n }, (_, i) => i), r: new Array(n).fill(0), comps: n });
  C.find = function (D, x, compress = true) { let root = x, hops = 0; while (D.p[root] !== root) { root = D.p[root]; hops++; } if (compress) while (D.p[x] !== root) { const nx = D.p[x]; D.p[x] = root; x = nx; } return { root, hops }; };
  C.union = function (D, a, b, opt = { rank: true, compress: true }) {
    const fa = C.find(D, a, opt.compress), fb = C.find(D, b, opt.compress); let ra = fa.root, rb = fb.root; const hops = fa.hops + fb.hops;
    if (ra === rb) return { merged: false, hops };
    if (opt.rank) { if (D.r[ra] < D.r[rb]) [ra, rb] = [rb, ra]; D.p[rb] = ra; if (D.r[ra] === D.r[rb]) D.r[ra]++; } else D.p[ra] = rb;
    D.comps--; return { merged: true, hops, root: opt.rank ? ra : rb };
  };
  C.depth = D => D.p.map((_, i) => { let d = 0, x = i; while (D.p[x] !== x) { x = D.p[x]; d++; } return d; });
  /* naive vs rank+compression on the same operation sequence: total pointer hops */
  C.compareDSU = function (n = 2000, m = 4000, s = 3) {
    let x = s; const rnd = k => { x = (x * 1103515245 + 12345) % 2147483648; return Math.floor(x / 2147483648 * k); };
    const ops = []; for (let i = 0; i < m; i++) ops.push(rnd(3) ? ['u', rnd(n), rnd(n)] : ['f', rnd(n)]); /* two-thirds unions of random pairs, one-third finds */
    const run = opt => { const D = C.dsu(n); let hops = 0; ops.forEach(o => { hops += o[0] === 'u' ? C.union(D, o[1], o[2], opt).hops : C.find(D, o[1], opt.compress).hops; }); return { hops, maxDepth: Math.max(...C.depth(D)) }; };
    return { n, m, naive: run({ rank: false, compress: false }), compress: run({ rank: false, compress: true }), rank: run({ rank: true, compress: false }), both: run({ rank: true, compress: true }), ops: ops.length };
  };
  VCS.core = C;
})();

/* ---------- Graph traversal: BFS (levels, parents, queue trace, grid shortest paths, bipartite test), DFS (discovery/finish times, edge classes, components), topological sort (Kahn and DFS, cycle report, earliest start times, counting orders), strongly connected components (Kosaraju, Tarjan low-links, condensation), bridges and articulation points (VCS.gt) ---------- */
(function () {
  const G = {};
  /* adjacency lists from an edge list; neighbours sorted so every run is deterministic */
  G.graph = function (n, edges, directed = false) {
    const adj = Array.from({ length: n }, () => []);
    edges.forEach(([u, v]) => { adj[u].push(v); if (!directed) adj[v].push(u); });
    adj.forEach(a => a.sort((x, y) => x - y));
    return { n, adj, directed, edges };
  };
  /* sample graphs used by the topics */
  G.U = () => G.graph(8, [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5], [6, 7]]);
  G.D = () => G.graph(8, [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4], [4, 5], [5, 3], [4, 6], [6, 7], [2, 6]], true);
  G.DAG = () => G.graph(7, [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [3, 6], [5, 6]], true);
  G.TASK = { names: ['spec', 'schema', 'API', 'UI', 'tests', 'docs', 'release'], dur: [2, 3, 4, 3, 2, 1, 1] };

  /* BFS: dist, parent, order, queue snapshots, level sets */
  G.bfs = function (g, s) {
    const dist = new Array(g.n).fill(-1), par = new Array(g.n).fill(-1), order = [], trace = [], q = [s]; dist[s] = 0; let head = 0;
    while (head < q.length) {
      const u = q[head++]; order.push(u); const found = [];
      g.adj[u].forEach(v => { if (dist[v] < 0) { dist[v] = dist[u] + 1; par[v] = u; q.push(v); found.push(v); } });
      trace.push({ u, found, queue: q.slice(head), dist: dist.slice() });
    }
    const levels = []; dist.forEach((d, v) => { if (d >= 0) (levels[d] = levels[d] || []).push(v); });
    return { dist, par, order, trace, levels };
  };
  G.path = (par, t) => { const p = []; for (let v = t; v !== -1; v = par[v]) p.unshift(v); return p; };
  /* BFS 2-colouring: bipartite or an odd-cycle witness edge */
  G.bipartite = function (g) {
    const col = new Array(g.n).fill(-1);
    for (let s = 0; s < g.n; s++) {
      if (col[s] >= 0) continue; col[s] = 0; const q = [s];
      while (q.length) { const u = q.shift(); for (const v of g.adj[u]) { if (col[v] < 0) { col[v] = 1 - col[u]; q.push(v); } else if (col[v] === col[u]) return { ok: false, col, clash: [u, v] }; } }
    }
    return { ok: true, col };
  };
  /* grid BFS: '#' walls, S start, T target; 4-neighbour moves */
  G.grid = function (rows) {
    const H = rows.length, W = rows[0].length; let S, T;
    rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'S') S = [y, x]; if (c === 'T') T = [y, x]; }));
    return { rows, H, W, S, T, open: (y, x) => y >= 0 && x >= 0 && y < H && x < W && rows[y][x] !== '#' };
  };
  G.gridBfs = function (M) {
    const D = M.rows.map(r => [...r].map(() => -1)), P = M.rows.map(r => [...r].map(() => null)), q = [M.S], order = []; D[M.S[0]][M.S[1]] = 0; let h = 0;
    while (h < q.length) { const [y, x] = q[h++]; order.push([y, x]); if (y === M.T[0] && x === M.T[1]) break; [[-1, 0], [0, 1], [1, 0], [0, -1]].forEach(([dy, dx]) => { const a = y + dy, b = x + dx; if (M.open(a, b) && D[a][b] < 0) { D[a][b] = D[y][x] + 1; P[a][b] = [y, x]; q.push([a, b]); } }); }
    const path = []; if (D[M.T[0]][M.T[1]] >= 0) for (let c = M.T; c; c = P[c[0]][c[1]]) path.unshift(c);
    return { D, order, path, len: path.length - 1 };
  };
  G.gridDfs = function (M) {
    const seen = M.rows.map(r => [...r].map(() => false)), order = []; let path = null;
    const go = (y, x, stack) => { if (path) return; seen[y][x] = true; order.push([y, x]); stack.push([y, x]); if (y === M.T[0] && x === M.T[1]) { path = stack.slice(); return; } for (const [dy, dx] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) { const a = y + dy, b = x + dx; if (M.open(a, b) && !seen[a][b]) go(a, b, stack); if (path) return; } stack.pop(); };
    go(M.S[0], M.S[1], []);
    return { order, path, len: path ? path.length - 1 : -1 };
  };
  G.MAZE = ['S...#.....', '.##.#.###.', '.#..#...#.', '.#.###.#..', '...#...#.#', '#.##.#.#..', '.....#...T'];

  /* DFS with discovery/finish times and edge classes (tree, back, forward, cross) */
  G.dfs = function (g) {
    const d = new Array(g.n).fill(0), f = new Array(g.n).fill(0), par = new Array(g.n).fill(-1), cls = [], events = []; let t = 0;
    const visit = u => {
      d[u] = ++t; events.push(['enter', u, t]);
      for (const v of g.adj[u]) {
        if (!d[v]) { cls.push([u, v, 'tree']); par[v] = u; visit(v); }
        else if (g.directed) cls.push([u, v, !f[v] ? 'back' : d[u] < d[v] ? 'forward' : 'cross']);
        else if (v !== par[u] && d[v] < d[u]) cls.push([u, v, 'back']);
      }
      f[u] = ++t; events.push(['leave', u, t]);
    };
    const roots = []; for (let u = 0; u < g.n; u++) if (!d[u]) { roots.push(u); visit(u); }
    return { d, f, par, cls, events, roots };
  };
  G.components = function (g) { const c = new Array(g.n).fill(-1); let k = 0; for (let s = 0; s < g.n; s++) if (c[s] < 0) { const st = [s]; c[s] = k; while (st.length) { const u = st.pop(); g.adj[u].forEach(v => { if (c[v] < 0) { c[v] = k; st.push(v); } }); } k++; } return { c, k }; };

  /* topological sort: Kahn's algorithm with a min-first queue (so ties break by smallest id) */
  G.kahn = function (g) {
    const indeg = new Array(g.n).fill(0); g.adj.forEach(a => a.forEach(v => indeg[v]++));
    const deg0 = indeg.slice(), ready = [], order = [], trace = []; indeg.forEach((x, v) => { if (!x) ready.push(v); });
    while (ready.length) {
      ready.sort((a, b) => a - b); const u = ready.shift(); order.push(u); const freed = [];
      g.adj[u].forEach(v => { if (--indeg[v] === 0) { ready.push(v); freed.push(v); } });
      trace.push({ u, freed, ready: ready.slice().sort((a, b) => a - b), indeg: indeg.slice() });
    }
    return { order, trace, indeg0: deg0, cycle: order.length < g.n, stuck: order.length < g.n ? indeg.map((x, v) => x > 0 ? v : -1).filter(v => v >= 0) : [] };
  };
  /* DFS order: reverse of finishing times */
  G.dfsTopo = function (g) { const r = G.dfs(g), order = [...Array(g.n).keys()].sort((a, b) => r.f[b] - r.f[a]); return { order, f: r.f, hasCycle: r.cls.some(e => e[2] === 'back') }; };
  G.isTopo = (g, order) => { const pos = []; order.forEach((v, i) => pos[v] = i); return order.length === g.n && g.adj.every((a, u) => a.every(v => pos[u] < pos[v])); };
  /* count all topological orders (small graphs) by backtracking */
  G.countTopo = function (g) {
    const indeg = new Array(g.n).fill(0); g.adj.forEach(a => a.forEach(v => indeg[v]++)); const used = new Array(g.n).fill(false); let count = 0;
    const go = k => { if (k === g.n) { count++; return; } for (let v = 0; v < g.n; v++) if (!used[v] && !indeg[v]) { used[v] = true; g.adj[v].forEach(w => indeg[w]--); go(k + 1); g.adj[v].forEach(w => indeg[w]++); used[v] = false; } };
    go(0); return count;
  };
  /* earliest start / finish in topological order (longest path = critical path) */
  G.schedule = function (g, dur) {
    const order = G.kahn(g).order, es = new Array(g.n).fill(0), from = new Array(g.n).fill(-1);
    order.forEach(u => g.adj[u].forEach(v => { if (es[u] + dur[u] > es[v]) { es[v] = es[u] + dur[u]; from[v] = u; } }));
    const ef = es.map((s, v) => s + dur[v]), span = Math.max(...ef); let end = ef.indexOf(span); const crit = []; for (let v = end; v !== -1; v = from[v]) crit.unshift(v);
    return { order, es, ef, span, crit };
  };

  /* Kosaraju: DFS finish order on g, then DFS on the reverse graph in decreasing finish time */
  G.reverse = g => G.graph(g.n, g.edges.map(([u, v]) => [v, u]), true);
  G.kosaraju = function (g) {
    const r = G.dfs(g), byF = [...Array(g.n).keys()].sort((a, b) => r.f[b] - r.f[a]), R = G.reverse(g), comp = new Array(g.n).fill(-1); let k = 0; const groups = [];
    byF.forEach(s => { if (comp[s] >= 0) return; const st = [s], grp = []; comp[s] = k; while (st.length) { const u = st.pop(); grp.push(u); R.adj[u].forEach(v => { if (comp[v] < 0) { comp[v] = k; st.push(v); } }); } groups.push(grp.sort((a, b) => a - b)); k++; });
    return { comp, groups, byF, f: r.f };
  };
  /* Tarjan: one DFS; low[u] = smallest discovery time reachable through the stack; a root has low = disc */
  G.tarjan = function (g) {
    const disc = new Array(g.n).fill(0), low = new Array(g.n).fill(0), on = new Array(g.n).fill(false), st = [], groups = [], trace = []; let t = 0;
    const go = u => {
      disc[u] = low[u] = ++t; st.push(u); on[u] = true;
      for (const v of g.adj[u]) { if (!disc[v]) { go(v); low[u] = Math.min(low[u], low[v]); } else if (on[v]) low[u] = Math.min(low[u], disc[v]); }
      if (low[u] === disc[u]) { const grp = []; let w; do { w = st.pop(); on[w] = false; grp.push(w); } while (w !== u); groups.push(grp.sort((a, b) => a - b)); trace.push({ root: u, grp: grp.slice(), low: low.slice(), disc: disc.slice() }); }
    };
    for (let u = 0; u < g.n; u++) if (!disc[u]) go(u);
    return { disc, low, groups, trace };
  };
  /* condensation: one node per SCC, edges between different SCCs (deduplicated) — always a DAG */
  G.condense = function (g, comp) { const k = Math.max(...comp) + 1, set = new Set(); g.edges.forEach(([u, v]) => { if (comp[u] !== comp[v]) set.add(comp[u] + '>' + comp[v]); }); const edges = [...set].map(s => s.split('>').map(Number)); return { k, edges, g: G.graph(k, edges, true) }; };
  /* bridges and articulation points (undirected): low[v] ≥ disc[u] → u cuts v off; low[v] > disc[u] → edge u–v is a bridge */
  G.cuts = function (g) {
    const disc = new Array(g.n).fill(0), low = new Array(g.n).fill(0), par = new Array(g.n).fill(-1), bridges = [], art = new Set(); let t = 0;
    const go = u => {
      disc[u] = low[u] = ++t; let kids = 0;
      for (const v of g.adj[u]) {
        if (!disc[v]) { par[v] = u; kids++; go(v); low[u] = Math.min(low[u], low[v]); if (par[u] !== -1 && low[v] >= disc[u]) art.add(u); if (low[v] > disc[u]) bridges.push([Math.min(u, v), Math.max(u, v)]); }
        else if (v !== par[u]) low[u] = Math.min(low[u], disc[v]);
      }
      if (par[u] === -1 && kids > 1) art.add(u);
    };
    for (let u = 0; u < g.n; u++) if (!disc[u]) go(u);
    return { disc, low, bridges: bridges.sort((a, b) => a[0] - b[0] || a[1] - b[1]), art: [...art].sort((a, b) => a - b) };
  };
  G.NET = () => G.graph(9, [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4], [4, 5], [5, 3], [4, 6], [6, 7], [7, 8], [8, 6]]);
  /* brute force for checking: remove a vertex/edge and count components */
  G.countWithout = function (g, dropV = -1, dropE = null) {
    const keep = g.edges.filter(([u, v]) => u !== dropV && v !== dropV && !(dropE && ((u === dropE[0] && v === dropE[1]) || (u === dropE[1] && v === dropE[0]))));
    const h = G.graph(g.n, keep); const c = G.components(h); return dropV >= 0 ? c.k - 1 : c.k;
  };
  VCS.gt = G;
})();

/* ---------- Algorithm techniques: binary search (exact, lower/upper bound, search on the answer), two pointers, sliding windows and prefix sums, backtracking (n-queens with and without pruning, subset sum), greedy choices (interval scheduling, coin change counterexample, fractional knapsack) and Huffman coding (VCS.tq) ---------- */
(function () {
  const Q = {};
  /* ---------- binary search ---------- */
  Q.bsearch = function (a, x) {
    let lo = 0, hi = a.length - 1; const trace = [];
    while (lo <= hi) { const mid = lo + ((hi - lo) >> 1); trace.push([lo, hi, mid, a[mid]]); if (a[mid] === x) return { at: mid, trace }; if (a[mid] < x) lo = mid + 1; else hi = mid - 1; }
    return { at: -1, trace, insert: lo };
  };
  /* first index with a[i] >= x (lower bound) and first with a[i] > x (upper bound); half-open [lo, hi) */
  Q.lowerBound = function (a, x, strict = false) { let lo = 0, hi = a.length, steps = 0; while (lo < hi) { const mid = (lo + hi) >> 1; steps++; if (strict ? a[mid] <= x : a[mid] < x) lo = mid + 1; else hi = mid; } return { i: lo, steps }; };
  Q.upperBound = (a, x) => Q.lowerBound(a, x, true);
  /* search on the answer: smallest capacity that delivers parcels (in order) within `days` trips */
  Q.tripsNeeded = (w, cap) => { let trips = 1, load = 0; for (const x of w) { if (load + x > cap) { trips++; load = 0; } load += x; } return trips; };
  Q.minCapacity = function (w, days) {
    let lo = Math.max(...w), hi = w.reduce((s, x) => s + x, 0); const trace = [];
    while (lo < hi) { const mid = (lo + hi) >> 1, t = Q.tripsNeeded(w, mid); trace.push([lo, hi, mid, t, t <= days]); if (t <= days) hi = mid; else lo = mid + 1; }
    return { cap: lo, trace };
  };
  Q.SORTED = [2, 5, 8, 12, 16, 23, 38, 45, 56, 72, 91];
  Q.DUPES = [1, 3, 3, 3, 5, 7, 7, 9];
  Q.PARCELS = [7, 2, 5, 10, 8, 3, 6, 4];

  /* ---------- two pointers, sliding windows, prefix sums ---------- */
  Q.pairSum = function (a, target) { let i = 0, j = a.length - 1; const trace = []; while (i < j) { const s = a[i] + a[j]; trace.push([i, j, s]); if (s === target) return { pair: [i, j], trace }; if (s < target) i++; else j--; } return { pair: null, trace }; };
  /* longest substring without repeated characters */
  Q.longestUnique = function (s) { const last = new Map(); let lo = 0, best = [0, 0]; const trace = []; [...s].forEach((c, hi) => { if (last.has(c) && last.get(c) >= lo) lo = last.get(c) + 1; last.set(c, hi); if (hi - lo + 1 > best[1] - best[0]) best = [lo, hi + 1]; trace.push([lo, hi, s.slice(lo, hi + 1)]); }); return { best: s.slice(best[0], best[1]), at: best[0], trace }; };
  /* shortest subarray with sum >= S (positive numbers) */
  Q.minWindow = function (a, S) { let lo = 0, sum = 0, best = null, moves = 0; const trace = []; a.forEach((x, hi) => { sum += x; moves++; while (sum >= S) { if (!best || hi - lo + 1 < best[1] - best[0] + 1) best = [lo, hi]; sum -= a[lo++]; moves++; } trace.push([lo, hi, sum]); }); return { best, len: best ? best[1] - best[0] + 1 : 0, moves, trace }; };
  Q.prefix = a => a.reduce((p, x) => (p.push(p[p.length - 1] + x), p), [0]);
  Q.rangeSum = (P, l, r) => P[r + 1] - P[l];
  /* number of subarrays summing to k with a hash map of prefix-sum counts (works with negatives) */
  Q.countSumK = function (a, k) { const seen = new Map([[0, 1]]); let p = 0, count = 0; const trace = []; a.forEach((x, i) => { p += x; const add = seen.get(p - k) || 0; count += add; seen.set(p, (seen.get(p) || 0) + 1); trace.push([i, p, add, count]); }); return { count, trace }; };
  Q.prefix2D = M => { const R = M.length, C = M[0].length, P = Array.from({ length: R + 1 }, () => new Array(C + 1).fill(0)); for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) P[i + 1][j + 1] = M[i][j] + P[i][j + 1] + P[i + 1][j] - P[i][j]; return P; };
  Q.rect = (P, r1, c1, r2, c2) => P[r2 + 1][c2 + 1] - P[r1][c2 + 1] - P[r2 + 1][c1] + P[r1][c1];
  Q.ARR = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3];

  /* ---------- backtracking ---------- */
  /* n-queens: count solutions and nodes (partial placements) visited; prune = check conflicts as we go */
  Q.queens = function (n, prune = true, keepFirst = true) {
    const col = [], sols = []; let nodes = 0; const trace = [];
    const safe = (r, c) => col.every((cc, rr) => cc !== c && Math.abs(cc - c) !== r - rr);
    const go = r => {
      if (r === n) { if (prune || col.every((c, i) => col.every((d, j) => i === j || (c !== d && Math.abs(c - d) !== Math.abs(i - j))))) sols.push(col.slice()); return; }
      for (let c = 0; c < n; c++) {
        if (prune && !safe(r, c)) { if (keepFirst && !sols.length && trace.length < 400) trace.push(['x', r, c, col.slice()]); continue; }
        nodes++; col.push(c); if (keepFirst && !sols.length && trace.length < 400) trace.push(['place', r, c, col.slice()]);
        go(r + 1); col.pop(); if (keepFirst && !sols.length && trace.length < 400) trace.push(['back', r, c, col.slice()]);
      }
    };
    go(0); return { count: sols.length, first: sols[0] || null, nodes, trace };
  };
  /* subset sum by include/exclude with pruning on the remaining total */
  Q.subsetSum = function (a, T) {
    const sorted = a.slice().sort((x, y) => y - x), rest = sorted.map((_, i) => sorted.slice(i).reduce((s, x) => s + x, 0)); let nodes = 0; const sols = [];
    const go = (i, sum, pick) => { nodes++; if (sum === T) { sols.push(pick.slice()); return; } if (i === sorted.length || sum > T || sum + rest[i] < T) return; pick.push(sorted[i]); go(i + 1, sum + sorted[i], pick); pick.pop(); go(i + 1, sum, pick); };
    go(0, 0, []); return { sols, nodes, full: Math.pow(2, a.length + 1) - 1 };
  };

  /* ---------- greedy ---------- */
  /* interval scheduling: earliest finish first is optimal */
  Q.activities = [[1, 4], [3, 5], [0, 6], [5, 7], [3, 9], [5, 9], [6, 10], [8, 11], [8, 12], [2, 14], [12, 16]];
  Q.intervalGreedy = function (iv, key = 'finish') {
    const idx = iv.map((_, i) => i).sort((a, b) => key === 'finish' ? iv[a][1] - iv[b][1] || a - b : key === 'start' ? iv[a][0] - iv[b][0] || a - b : (iv[a][1] - iv[a][0]) - (iv[b][1] - iv[b][0]) || a - b);
    const pick = []; let end = -Infinity; idx.forEach(i => { if (iv[i][0] >= end) { pick.push(i); end = iv[i][1]; } });
    if (key === 'short') { pick.length = 0; const chosen = []; idx.forEach(i => { if (chosen.every(j => iv[i][1] <= iv[j][0] || iv[j][1] <= iv[i][0])) chosen.push(i); }); return chosen.sort((a, b) => iv[a][0] - iv[b][0]); }
    return pick;
  };
  /* exhaustive maximum number of compatible intervals (for checking) */
  Q.intervalBest = function (iv) { let best = 0; const n = iv.length; for (let m = 0; m < (1 << n); m++) { const s = []; for (let i = 0; i < n; i++) if (m >> i & 1) s.push(iv[i]); s.sort((a, b) => a[0] - b[0]); if (s.every((x, k) => !k || s[k - 1][1] <= x[0])) best = Math.max(best, s.length); } return best; };
  /* coin change: greedy (largest first) versus optimal DP */
  Q.coinGreedy = (coins, amt) => { const c = coins.slice().sort((a, b) => b - a), out = []; for (const x of c) while (amt >= x) { out.push(x); amt -= x; } return amt ? null : out; };
  Q.coinDP = (coins, amt) => { const best = new Array(amt + 1).fill(Infinity), from = new Array(amt + 1).fill(-1); best[0] = 0; for (let v = 1; v <= amt; v++) for (const x of coins) if (x <= v && best[v - x] + 1 < best[v]) { best[v] = best[v - x] + 1; from[v] = x; } const out = []; for (let v = amt; v > 0 && from[v] > 0; v -= from[v]) out.push(from[v]); return best[amt] === Infinity ? null : out; };
  /* fractional knapsack: by value density; 0/1 knapsack DP for comparison */
  Q.ITEMS = [['tent', 10, 60], ['stove', 20, 100], ['camera', 30, 120]];
  Q.fractional = function (items, W) { const ord = items.map((_, i) => i).sort((a, b) => items[b][2] / items[b][1] - items[a][2] / items[a][1]); let cap = W, val = 0; const take = []; ord.forEach(i => { if (cap <= 0) return; const w = Math.min(items[i][1], cap); take.push([i, w / items[i][1]]); val += items[i][2] * w / items[i][1]; cap -= w; }); return { val, take }; };
  Q.knap01 = function (items, W) { const dp = new Array(W + 1).fill(0); items.forEach(([, w, v]) => { for (let c = W; c >= w; c--) dp[c] = Math.max(dp[c], dp[c - w] + v); }); return dp[W]; };
  Q.greedy01 = function (items, W) { const ord = items.map((_, i) => i).sort((a, b) => items[b][2] / items[b][1] - items[a][2] / items[a][1]); let cap = W, val = 0; ord.forEach(i => { if (items[i][1] <= cap) { cap -= items[i][1]; val += items[i][2]; } }); return val; };

  /* ---------- Huffman coding ---------- */
  Q.FREQ = [['a', 45], ['b', 13], ['c', 12], ['d', 16], ['e', 9], ['f', 5]];
  Q.huffman = function (freq) {
    let id = 0; let pq = freq.map(([s, f]) => ({ s, f, id: id++ })); const merges = [];
    const pop = () => { pq.sort((a, b) => a.f - b.f || a.id - b.id); return pq.shift(); };
    while (pq.length > 1) { const a = pop(), b = pop(), n = { s: a.s + b.s, f: a.f + b.f, l: a, r: b, id: id++ }; merges.push([a.s, a.f, b.s, b.f, n.f]); pq.push(n); }
    const root = pq[0], code = {}; const walk = (n, p) => { if (!n.l) { code[n.s] = p || '0'; return; } walk(n.l, p + '0'); walk(n.r, p + '1'); }; walk(root, '');
    const total = freq.reduce((s, [c, f]) => s + f * code[c].length, 0), n = freq.reduce((s, x) => s + x[1], 0), fixed = Math.ceil(Math.log2(freq.length)) * n;
    const H = -freq.reduce((s, [, f]) => s + f / n * Math.log2(f / n), 0);
    return { root, code, merges, total, fixed, n, avg: total / n, H };
  };
  Q.encode = (code, s) => [...s].map(c => code[c]).join('');
  Q.decode = function (root, bits) { let out = '', n = root; for (const b of bits) { n = b === '0' ? n.l : n.r; if (!n.l) { out += n.s; n = root; } } return out; };
  VCS.tq = Q;
})();
/* ---- Algorithm techniques II (VCS.tqb): bit manipulation, string matching (naive, KMP, Rabin–Karp, Z), number theory (Euclid, extended Euclid, inverses, fast power, sieve, factorising, Miller–Rabin, CRT), Fenwick trees and sparse tables, and computational geometry (orientation, segment intersection, shoelace, point in polygon, monotone-chain hull) ---- */
(function () {
  const VCS = window.VCS;
  /* bits */
  const bin = (x, w = 8) => ((x >>> 0) & ((1 << w) - 1 >>> 0 || 0xffffffff)).toString(2).padStart(w, '0').slice(-w);
  const pop = x => { const st = []; let v = x >>> 0; while (v) { const n = v & (v - 1); st.push([v, n]); v = n >>> 0; } return { count: st.length, steps: st }; };
  const lowbit = x => x & -x;
  const isPow2 = x => x > 0 && (x & (x - 1)) === 0;
  const single = a => { let acc = 0; const tr = []; a.forEach(v => { acc ^= v; tr.push(acc); }); return { val: acc, trace: tr }; };
  const submasks = m => { const out = []; for (let s = m; ; s = (s - 1) & m) { out.push(s); if (s === 0) break; } return out; };
  const gray = n => Array.from({ length: 1 << n }, (_, i) => i ^ (i >> 1));
  const fromGray = g => { let b = 0; for (; g; g >>= 1) b ^= g; return b; };
  const subsets = (items, mask) => items.filter((_, i) => mask >> i & 1);
  const PERM = [['read', 4], ['write', 2], ['execute', 1]];
  /* strings */
  function naive(t, p) { const hits = []; let cmp = 0; for (let i = 0; i + p.length <= t.length; i++) { let j = 0; while (j < p.length) { cmp++; if (t[i + j] !== p[j]) break; j++; } if (j === p.length) hits.push(i); } return { hits, cmp }; }
  function prefixFn(p) { const pi = [0]; for (let i = 1, k = 0; i < p.length; i++) { while (k > 0 && p[i] !== p[k]) k = pi[k - 1]; if (p[i] === p[k]) k++; pi.push(k); } return pi; }
  function kmp(t, p) { const pi = prefixFn(p), hits = [], trace = []; let k = 0, cmp = 0; for (let i = 0; i < t.length; i++) { while (k > 0 && t[i] !== p[k]) { cmp++; trace.push({ i, k, ok: false, fall: pi[k - 1] }); k = pi[k - 1]; } cmp++; const ok = t[i] === p[k]; trace.push({ i, k, ok }); if (ok) k++; if (k === p.length) { hits.push(i - p.length + 1); trace[trace.length - 1].hit = i - p.length + 1; k = pi[k - 1]; } } return { hits, cmp, pi, trace }; }
  const code = c => c.charCodeAt(0) - 96;
  function rk(t, p, B = 10, M = 11) { const m = p.length; let hp = 0, ht = 0, pw = 1; for (let i = 0; i < m; i++) { hp = (hp * B + code(p[i])) % M; ht = (ht * B + code(t[i])) % M; if (i) pw = pw * B % M; } const win = [], hits = [], spurious = []; for (let i = 0; i + m <= t.length; i++) { const same = ht === hp, real = same && t.substr(i, m) === p; win.push({ i, h: ht, same, real }); if (real) hits.push(i); else if (same) spurious.push(i); if (i + m < t.length) ht = ((ht - code(t[i]) * pw % M + M) * B + code(t[i + m])) % M; } return { hp, win, hits, spurious, pw }; }
  function zArr(s) { const n = s.length, z = new Array(n).fill(0); for (let i = 1, l = 0, r = 0; i < n; i++) { if (i < r) z[i] = Math.min(r - i, z[i - l]); while (i + z[i] < n && s[z[i]] === s[i + z[i]]) z[i]++; if (i + z[i] > r) { l = i; r = i + z[i]; } } z[0] = n; return z; }
  function zSearch(t, p) { const s = p + '$' + t, z = zArr(s), hits = []; for (let i = p.length + 1; i < s.length; i++) if (z[i] >= p.length) hits.push(i - p.length - 1); return { s, z, hits }; }
  const TEXT = 'abacabadabacabab', PAT = 'abacab';
  /* number theory */
  function gcd(a, b) { const st = []; while (b) { st.push([a, b, Math.floor(a / b), a % b]); [a, b] = [b, a % b]; } return { g: a, steps: st }; }
  function egcd(a, b) { let [r0, r1, s0, s1, t0, t1] = [a, b, 1, 0, 0, 1]; const rows = [[r0, s0, t0, null], [r1, s1, t1, null]]; while (r1) { const q = Math.floor(r0 / r1); [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; [t0, t1] = [t1, t0 - q * t1]; rows.push([r1, s1, t1, q]); } return { g: r0, x: s0, y: t0, rows }; }
  const inv = (a, m) => { const e = egcd(((a % m) + m) % m, m); return e.g === 1 ? ((e.x % m) + m) % m : null; };
  function powmod(b, e, m) { const steps = []; let r = 1 % m, x = b % m; const bits = e.toString(2); for (let k = 0; e > 0; k++, e = Math.floor(e / 2)) { const bit = e % 2; if (bit) r = r * x % m; steps.push({ k, bit, sq: x, r }); x = x * x % m; } return { r, steps, bits }; }
  function sieve(n) { const comp = new Array(n + 1).fill(false), cross = [], order = []; comp[0] = comp[1] = true; for (let p = 2; p * p <= n; p++) if (!comp[p]) { const c = []; for (let k = p * p; k <= n; k += p) { if (!comp[k]) { comp[k] = true; c.push(k); } } cross.push([p, c]); } for (let i = 2; i <= n; i++) if (!comp[i]) order.push(i); return { primes: order, cross }; }
  function factor(n) { const f = []; let d = 2, tries = 0; while (d * d <= n) { tries++; while (n % d === 0) { f.push(d); n /= d; } d += d === 2 ? 1 : 2; } if (n > 1) f.push(n); return { f, tries }; }
  function mulmod(a, b, m) { return Number(BigInt(a) * BigInt(b) % BigInt(m)); }
  function powBig(b, e, m) { let r = 1n, x = BigInt(b) % BigInt(m), E = BigInt(e), M = BigInt(m); while (E > 0n) { if (E & 1n) r = r * x % M; x = x * x % M; E >>= 1n; } return Number(r); }
  function millerRabin(n, bases) { if (n < 2) return { prime: false }; if (n % 2 === 0) return { prime: n === 2 }; let d = n - 1, s = 0; while (d % 2 === 0) { d /= 2; s++; } const log = []; for (const a of bases) { if (a % n === 0) continue; let x = powBig(a, d, n); const seq = [x]; if (x === 1 || x === n - 1) { log.push({ a, seq, pass: true }); continue; } let ok = false; for (let r = 1; r < s; r++) { x = mulmod(x, x, n); seq.push(x); if (x === n - 1) { ok = true; break; } } log.push({ a, seq, pass: ok }); if (!ok) return { prime: false, d, s, log, witness: a }; } return { prime: true, d, s, log }; }
  function crt(rs, ms) { let x = 0, M = 1; ms.forEach(m => M *= m); const parts = rs.map((r, i) => { const Mi = M / ms[i], yi = inv(Mi % ms[i], ms[i]); x += r * Mi * yi; return [Mi, yi]; }); return { x: x % M, M, parts }; }
  /* Fenwick tree (1-indexed) and sparse table */
  const DATA = [5, 2, 9, 1, 7, 3, 8, 6];
  function fenBuild(a) { const n = a.length, t = new Array(n + 1).fill(0); for (let i = 1; i <= n; i++) { t[i] += a[i - 1]; const j = i + (i & -i); if (j <= n) t[j] += t[i]; } return t; }
  const fenCover = i => [i - (i & -i) + 1, i];
  function fenSum(t, i) { let s = 0; const path = []; for (; i > 0; i -= i & -i) { s += t[i]; path.push(i); } return { s, path }; }
  function fenAdd(t, i, d) { const path = []; for (; i < t.length; i += i & -i) { t[i] += d; path.push(i); } return path; }
  function sparse(a) { const n = a.length, K = Math.floor(Math.log2(n)) + 1, st = [a.slice()]; for (let k = 1; k < K; k++) { const prev = st[k - 1], row = []; for (let i = 0; i + (1 << k) <= n; i++) row.push(Math.min(prev[i], prev[i + (1 << (k - 1))])); st.push(row); } return st; }
  function inversions(a) { const mx = Math.max(...a), t = new Array(mx + 1).fill(0); let inv = 0; const per = []; for (let i = a.length - 1; i >= 0; i--) { const c = fenSum(t, a[i] - 1).s; per.unshift(c); inv += c; fenAdd(t, a[i], 1); } return { inv, per }; }
  function rmq(st, l, r) { const k = Math.floor(Math.log2(r - l + 1)); return { k, a: l, b: r - (1 << k) + 1, v: Math.min(st[k][l], st[k][r - (1 << k) + 1]) }; }
  /* geometry */
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const orient = (o, a, b) => Math.sign(cross(o, a, b));
  const onSeg = (p, q, r) => Math.min(p[0], r[0]) <= q[0] && q[0] <= Math.max(p[0], r[0]) && Math.min(p[1], r[1]) <= q[1] && q[1] <= Math.max(p[1], r[1]);
  function intersect(p1, p2, p3, p4) { const d1 = orient(p3, p4, p1), d2 = orient(p3, p4, p2), d3 = orient(p1, p2, p3), d4 = orient(p1, p2, p4); if (d1 * d2 < 0 && d3 * d4 < 0) return { hit: true, o: [d1, d2, d3, d4] }; const hit = (d1 === 0 && onSeg(p3, p1, p4)) || (d2 === 0 && onSeg(p3, p2, p4)) || (d3 === 0 && onSeg(p1, p3, p2)) || (d4 === 0 && onSeg(p1, p4, p2)); return { hit, o: [d1, d2, d3, d4] }; }
  function area2(poly) { let s = 0; const terms = []; for (let i = 0; i < poly.length; i++) { const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length], t = x1 * y2 - x2 * y1; terms.push(t); s += t; } return { twice: s, terms }; }
  function inPoly(pt, poly) { let inside = false; const hitsAt = []; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1])) { const x = xi + (pt[1] - yi) * (xj - xi) / (yj - yi); if (pt[0] < x) { inside = !inside; hitsAt.push(+x.toFixed(3)); } } } return { inside, hitsAt }; }
  function hull(pts) { const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), trace = []; const half = (list, tag) => { const h = []; for (const p of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) { trace.push({ tag, pop: h[h.length - 1], p, h: h.slice() }); h.pop(); } h.push(p); trace.push({ tag, push: p, h: h.slice() }); } return h; }; const lo = half(P, 'lower'), up = half(P.slice().reverse(), 'upper'); return { hull: lo.slice(0, -1).concat(up.slice(0, -1)), lower: lo, upper: up, trace, sorted: P }; }
  const PTS = [[1, 1], [4, 0], [8, 2], [9, 6], [6, 9], [2, 8], [0, 4], [4, 4], [5, 6], [3, 3], [7, 5], [2, 5]];
  const POLY = [[1, 1], [8, 1], [8, 6], [5, 4], [3, 7], [1, 5]];
  VCS.tqb = { bin, pop, lowbit, isPow2, single, submasks, gray, fromGray, subsets, PERM, naive, prefixFn, kmp, rk, zArr, zSearch, TEXT, PAT, code, gcd, egcd, inv, powmod, sieve, factor, millerRabin, powBig, crt, DATA, fenBuild, fenCover, fenSum, fenAdd, inversions, sparse, rmq, cross, orient, intersect, area2, inPoly, hull, PTS, POLY };
})();
/* ---- Security & cryptography (VCS.sec): SHA-256, SHA-1, HMAC, PBKDF2, HOTP/TOTP, base64url, a toy 16-bit Feistel block cipher with ECB/CBC/CTR modes and encrypt-then-MAC, textbook RSA and Diffie–Hellman on small numbers, birthday collisions on truncated hashes, and a toy certificate chain ---- */
(function () {
  const VCS = window.VCS;
  const utf8 = s => Array.from(unescape(encodeURIComponent(s)), c => c.charCodeAt(0));
  const hex = b => b.map(x => x.toString(16).padStart(2, '0')).join('');
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const K256 = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function pad64(b) { const m = b.slice(), L = b.length * 8; m.push(0x80); while (m.length % 64 !== 56) m.push(0); for (let i = 7; i >= 0; i--) m.push(i >= 4 ? 0 : (L >>> (i * 8)) & 255); return m; }
  function sha256(bytes) { const m = pad64(bytes), H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]; for (let o = 0; o < m.length; o += 64) { const w = []; for (let i = 0; i < 16; i++) w[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3]; for (let i = 16; i < 64; i++) { const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; } let [a, b, c, d, e, f, g, h] = H; for (let i = 0; i < 64; i++) { const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K256[i] + w[i]) | 0, S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0; } H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0; } return H.flatMap(x => [x >>> 24 & 255, x >>> 16 & 255, x >>> 8 & 255, x & 255]); }
  const rotl = (x, n) => (x << n) | (x >>> (32 - n));
  function sha1(bytes) { const m = pad64(bytes); let H = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]; for (let o = 0; o < m.length; o += 64) { const w = []; for (let i = 0; i < 16; i++) w[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3]; for (let i = 16; i < 80; i++) w[i] = rotl(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1); let [a, b, c, d, e] = H; for (let i = 0; i < 80; i++) { const [f, k] = i < 20 ? [(b & c) | (~b & d), 0x5a827999] : i < 40 ? [b ^ c ^ d, 0x6ed9eba1] : i < 60 ? [(b & c) | (b & d) | (c & d), 0x8f1bbcdc] : [b ^ c ^ d, 0xca62c1d6]; const t = (rotl(a, 5) + f + e + k + w[i]) | 0; e = d; d = c; c = rotl(b, 30); b = a; a = t; } H = [H[0] + a, H[1] + b, H[2] + c, H[3] + d, H[4] + e].map(x => x | 0); } return H.flatMap(x => [x >>> 24 & 255, x >>> 16 & 255, x >>> 8 & 255, x & 255]); }
  function hmac(hash, key, msg) { let k = key.length > 64 ? hash(key) : key.slice(); while (k.length < 64) k.push(0); const ik = k.map(x => x ^ 0x36), ok = k.map(x => x ^ 0x5c); return hash(ok.concat(hash(ik.concat(msg)))); }
  function pbkdf2(pass, salt, iters, len) { const out = []; for (let blk = 1; out.length < len; blk++) { let u = hmac(sha256, pass, salt.concat([blk >>> 24 & 255, blk >>> 16 & 255, blk >>> 8 & 255, blk & 255])), t = u.slice(); for (let i = 1; i < iters; i++) { u = hmac(sha256, pass, u); t = t.map((x, j) => x ^ u[j]); } out.push(...t); } return out.slice(0, len); }
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function b64url(b) { let s = ''; for (let i = 0; i < b.length; i += 3) { const n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0), k = Math.min(3, b.length - i); s += B64[n >> 18 & 63] + B64[n >> 12 & 63] + (k > 1 ? B64[n >> 6 & 63] : '') + (k > 2 ? B64[n & 63] : ''); } return s; }
  function hotp(key, counter, digits = 6) { const c = []; let v = BigInt(counter); for (let i = 0; i < 8; i++) { c.unshift(Number(v & 255n)); v >>= 8n; } const h = hmac(sha1, key, c), off = h[19] & 15, bin = ((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3]; return { code: String(bin % 10 ** digits).padStart(digits, '0'), off, bin, h }; }
  const totp = (key, t, digits = 6, step = 30) => ({ T: Math.floor(t / step), ...hotp(key, Math.floor(t / step), digits) });
  const bitsDiff = (a, b) => a.reduce((s, x, i) => { let v = x ^ b[i], c = 0; while (v) { c += v & 1; v >>= 1; } return s + c; }, 0);
  /* toy 16-bit Feistel cipher: NOT secure, only to show how modes behave */
  const S = Array.from({ length: 256 }, (_, x) => ((x * 167 + 13) & 255) ^ ((x >> 3) * 29 & 255));
  const subkeys = key => [0, 1, 2, 3].map(i => (key * (i + 3) + i * 91 + (key >> 4)) & 255);
  const F = (r, k) => S[(r ^ k) & 255];
  function enc16(b, key) { let L = b >> 8, R = b & 255; for (const k of subkeys(key)) [L, R] = [R, L ^ F(R, k)]; return (L << 8) | R; }
  function dec16(c, key) { let L = c >> 8, R = c & 255; for (const k of subkeys(key).reverse()) [L, R] = [R ^ F(L, k), L]; return (L << 8) | R; }
  const toBlocks = px => { const b = []; for (let i = 0; i < px.length; i += 2) b.push((px[i] << 8) | px[i + 1]); return b; }, fromBlocks = b => b.flatMap(x => [x >> 8, x & 255]);
  const ecb = (px, key) => fromBlocks(toBlocks(px).map(b => enc16(b, key)));
  function cbc(px, key, iv) { let prev = iv; return fromBlocks(toBlocks(px).map(b => (prev = enc16(b ^ prev, key)))); }
  function cbcDec(ct, key, iv) { let prev = iv; return fromBlocks(toBlocks(ct).map(c => { const p = dec16(c, key) ^ prev; prev = c; return p; })); }
  const ctr = (px, key, nonce) => fromBlocks(toBlocks(px).map((b, i) => b ^ enc16(((nonce & 255) << 8) | (i & 255), key)));
  function pkcs7(bytes, bs) { const n = bs - (bytes.length % bs); return bytes.concat(Array(n).fill(n)); }
  /* a 24 × 16 picture: a padlock on a plain background (pixel values 40 or 220) */
  const PIC = (() => { const W = 24, Hh = 16, px = []; for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const shackle = y >= 1 && y <= 6 && ((x >= 7 && x <= 8) || (x >= 15 && x <= 16) || (y <= 2 && x >= 7 && x <= 16)); const body = y >= 7 && y <= 14 && x >= 5 && x <= 18 && !(y >= 9 && y <= 11 && x >= 11 && x <= 12); px.push(shackle || body ? 40 : 220); } return { W, H: Hh, px }; })();
  const PIC2 = (() => { const px = PIC.px.map((v, i) => { const x = i % 24, y = Math.floor(i / 24); return (x + y) % 6 < 3 ? 40 : 220; }); return { W: 24, H: 16, px }; })();
  /* public key on small numbers */
  const mod = (a, m) => ((a % m) + m) % m;
  const pw = (b, e, m) => { let r = 1n, x = BigInt(b) % BigInt(m), E = BigInt(e), M = BigInt(m); while (E > 0n) { if (E & 1n) r = r * x % M; x = x * x % M; E >>= 1n; } return Number(r); };
  function egcd(a, b) { let [r0, r1, s0, s1] = [a, b, 1, 0]; while (r1) { const q = Math.floor(r0 / r1); [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; } return { g: r0, x: s0 }; }
  const inv = (a, m) => { const e = egcd(mod(a, m), m); return e.g === 1 ? mod(e.x, m) : null; };
  function rsa(p, q, e) { const n = p * q, phi = (p - 1) * (q - 1), d = inv(e, phi); return { p, q, n, phi, e, d }; }
  const RSA = rsa(47, 59, 17);
  const rsaEnc = (m, k = RSA) => pw(m, k.e, k.n), rsaDec = (c, k = RSA) => pw(c, k.d, k.n);
  const sign = (h, k = RSA) => pw(h, k.d, k.n), verify = (h, s, k = RSA) => pw(s, k.e, k.n) === h % k.n;
  function primRoot(p) { const f = []; let n = p - 1; for (let d = 2; d * d <= n; d++) if (n % d === 0) { f.push(d); while (n % d === 0) n /= d; } if (n > 1) f.push(n); for (let g = 2; g < p; g++) if (f.every(q => pw(g, (p - 1) / q, p) !== 1)) return g; return null; }
  function dh(p, a, b) { const g = primRoot(p), A = pw(g, a, p), B = pw(g, b, p); return { p, g, a, b, A, B, kA: pw(B, a, p), kB: pw(A, b, p) }; }
  /* birthday collision on a truncated hash */
  function birthday(bits, prefix = 'msg-') { const seen = new Map(); for (let i = 0; ; i++) { const h = sha256(utf8(prefix + i)), v = ((h[0] << 16) | (h[1] << 8) | h[2]) >>> (24 - bits); if (seen.has(v)) return { i, j: seen.get(v), v, tries: i + 1 }; seen.set(v, i); } }
  const pColl = (k, N) => { let p = 1; for (let i = 0; i < k; i++) p *= 1 - i / N; return 1 - p; };
  /* toy certificate chain signed with toy RSA keys */
  const KEYS = { root: rsa(61, 71, 11), inter: rsa(53, 67, 5), leaf: rsa(43, 79, 5) };
  const certHash = c => { const h = sha256(utf8(`${c.subject}|${c.issuer}|${c.from}|${c.to}|${c.ca}|${c.pub}`)); return ((h[0] << 8) | h[1]); };
  function mkCert(subject, issuer, from, to, ca, pubKey, signKey) { const c = { subject, issuer, from, to, ca, pub: pubKey.n + ':' + pubKey.e }; c.sig = sign(certHash(c) % signKey.n, signKey); return c; }
  const CHAIN = [mkCert('shop.example', 'Example Issuing CA', '2026-10-01', '2027-04-19', false, KEYS.leaf, KEYS.inter), mkCert('Example Issuing CA', 'Example Root CA', '2024-01-01', '2029-12-31', true, KEYS.inter, KEYS.root), mkCert('Example Root CA', 'Example Root CA', '2020-01-01', '2035-12-31', true, KEYS.root, KEYS.root)];
  function validate(chain, host, date, trusted = ['Example Root CA']) { const steps = []; const keyOf = c => { const [n, e] = c.pub.split(':').map(Number); return { n, e }; }; for (let i = 0; i < chain.length; i++) { const c = chain[i], issuer = chain[Math.min(i + 1, chain.length - 1)], k = keyOf(issuer); const sigOk = pw(c.sig, k.e, k.n) === certHash(c) % k.n, dateOk = date >= c.from && date <= c.to, nameOk = i > 0 || c.subject === host || (c.subject.startsWith('*.') && host.endsWith(c.subject.slice(1)) && host.split('.').length === c.subject.split('.').length), caOk = i === 0 || c.ca, issuerOk = c.issuer === issuer.subject; steps.push({ c, sigOk, dateOk, nameOk, caOk, issuerOk }); if (!(sigOk && dateOk && nameOk && caOk && issuerOk)) return { ok: false, steps, why: !nameOk ? 'name mismatch' : !dateOk ? 'outside validity period' : !sigOk ? 'bad signature' : !issuerOk ? 'issuer mismatch' : 'not a CA' }; } const root = chain[chain.length - 1]; if (!trusted.includes(root.subject)) return { ok: false, steps, why: 'untrusted root' }; return { ok: true, steps }; }
  VCS.sec = { utf8, hex, sha256, sha1, hmac, pbkdf2, b64url, hotp, totp, bitsDiff, enc16, dec16, ecb, cbc, cbcDec, ctr, pkcs7, PIC, PIC2, pw, inv, rsa, RSA, rsaEnc, rsaDec, sign, verify, primRoot, dh, birthday, pColl, KEYS, certHash, CHAIN, validate };
})();

/* ---- Security II engine (VCS.secb): a tiny SQL WHERE-clause tokeniser/evaluator for injection vs parameterised queries, HTML escaping and tag detection for XSS, SameSite cookie rules and HMAC CSRF tokens, SSRF host checks against private ranges, HS256 JWTs, a session store, PKCE, toy passkey assertions bound to an origin, first-match and stateful packet filters, a sliding-window port-scan detector, a SYN-backlog flood model and VPN tunnel overhead ---- */
(function () {
  const VCS = window.VCS, Q = VCS.sec, u = Q.utf8;

  // --- SQL injection: tokenise and evaluate the WHERE clause of a login query ---
  const USERS = [
    { id: 1, name: 'admin', pw_hash: Q.hex(Q.sha256(u('Tr0ub4dor&3'))).slice(0, 12), role: 'admin' },
    { id: 2, name: 'river', pw_hash: Q.hex(Q.sha256(u('blue-kettle-42'))).slice(0, 12), role: 'user' },
    { id: 3, name: 'sky', pw_hash: Q.hex(Q.sha256(u('lantern-7-moss'))).slice(0, 12), role: 'user' }
  ];
  const pwHash = p => Q.hex(Q.sha256(u(p))).slice(0, 12);
  function tokenize(sql) {
    const t = []; let i = 0;
    while (i < sql.length) {
      const c = sql[i];
      if (/\s/.test(c)) { i++; continue; }
      if (sql.startsWith('--', i)) { t.push({ k: 'comment', v: sql.slice(i) }); break; }
      if (c === "'") { let j = i + 1, v = ''; for (;;) { if (j >= sql.length) return { tokens: t, error: 'unterminated string' }; if (sql[j] === "'") { if (sql[j + 1] === "'") { v += "'"; j += 2; continue; } break; } v += sql[j++]; } t.push({ k: 'str', v }); i = j + 1; continue; }
      if (c === '?') { t.push({ k: 'param' }); i++; continue; }
      if (c === '=' || c === '(' || c === ')') { t.push({ k: c }); i++; continue; }
      const m = /^[A-Za-z_][A-Za-z0-9_]*|^[0-9]+/.exec(sql.slice(i));
      if (!m) return { tokens: t, error: 'unexpected ' + c };
      const w = m[0], up = w.toUpperCase(); t.push(up === 'AND' || up === 'OR' ? { k: up } : /^[0-9]/.test(w) ? { k: 'num', v: w } : { k: 'id', v: w }); i += w.length;
    }
    return { tokens: t };
  }
  // where(sql, params): params are bound as literal values at '?' positions after tokenising, never re-parsed
  function where(clause, params = []) {
    const tk = tokenize(clause); if (tk.error) return { error: tk.error, tokens: tk.tokens, rows: [] };
    let pi = 0; const toks = tk.tokens.filter(x => x.k !== 'comment').map(x => x.k === 'param' ? { k: 'str', v: String(params[pi++]), bound: true } : x);
    const comment = tk.tokens.find(x => x.k === 'comment');
    let p = 0; const peek = () => toks[p], eat = k => { if (!toks[p] || toks[p].k !== k) throw new Error('expected ' + k); return toks[p++]; };
    const operand = () => { const x = toks[p++]; if (!x || !['id', 'str', 'num'].includes(x.k)) throw new Error('expected value'); return x; };
    function factor() { if (peek() && peek().k === '(') { eat('('); const e = expr(); eat(')'); return e; } const a = operand(); eat('='); const b = operand(); return { op: '=', a, b }; }
    function term() { let l = factor(); while (peek() && peek().k === 'AND') { p++; l = { op: 'AND', l, r: factor() }; } return l; }
    function expr() { let l = term(); while (peek() && peek().k === 'OR') { p++; l = { op: 'OR', l, r: term() }; } return l; }
    let ast; try { ast = expr(); if (p < toks.length) throw new Error('trailing tokens'); } catch (e) { return { error: e.message, tokens: tk.tokens, rows: [] }; }
    const val = (x, row) => x.k === 'id' ? (x.v in row ? String(row[x.v]) : undefined) : x.v;
    const ev = (n, row) => n.op === '=' ? val(n.a, row) === val(n.b, row) : n.op === 'AND' ? ev(n.l, row) && ev(n.r, row) : ev(n.l, row) || ev(n.r, row);
    const lit = x => x.bound ? '⟨' + x.v + '⟩' : x.k === 'str' ? "'" + x.v + "'" : x.v, show = n => n.op === '=' ? `${lit(n.a)} = ${lit(n.b)}` : `(${show(n.l)} ${n.op} ${show(n.r)})`;
    return { tokens: tk.tokens, ast, tree: show(ast), comment: comment ? comment.v : null, rows: USERS.filter(r => ev(ast, r)) };
  }
  const loginConcat = (name, pw) => { const clause = `name = '${name}' AND pw_hash = '${pwHash(pw)}'`; return { sql: 'SELECT * FROM users WHERE ' + clause, ...where(clause) }; };
  const loginParam = (name, pw) => ({ sql: 'SELECT * FROM users WHERE name = ? AND pw_hash = ?', params: [name, pwHash(pw)], ...where('name = ? AND pw_hash = ?', [name, pwHash(pw)]) });

  // --- XSS: escaping and tag/handler detection ---
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const escapeHtml = s => s.replace(/[&<>"']/g, c => ESC[c]);
  function tagsIn(html) { const out = [], re = /<([a-zA-Z][\w-]*)([^>]*)>/g; let m; while ((m = re.exec(html))) out.push({ tag: m[1].toLowerCase(), handlers: (m[2].match(/\bon[a-z]+\s*=/gi) || []).map(h => h.replace(/\s*=$/, '').toLowerCase()), script: m[1].toLowerCase() === 'script' }); return out; }
  const runsScript = html => tagsIn(html).some(t => t.script || t.handlers.length > 0);

  // --- CSRF: SameSite rules (site = registrable domain; toy: last two labels) and HMAC tokens ---
  const site = host => host.split('.').slice(-2).join('.');
  function cookieSent(cookie, req) {
    const same = site(req.from) === site(req.to), safe = req.method === 'GET' || req.method === 'HEAD';
    if (cookie.sameSite === 'None' && !cookie.secure) return { sent: false, why: 'SameSite=None without Secure is rejected' };
    if (same) return { sent: true, why: 'same-site request' };
    if (cookie.sameSite === 'Strict') return { sent: false, why: 'Strict: never on cross-site requests' };
    if (cookie.sameSite === 'Lax') return req.topLevel && safe ? { sent: true, why: 'Lax: cross-site top-level GET navigation' } : { sent: false, why: 'Lax: blocked on cross-site POST or subresource' };
    return { sent: true, why: 'None: sent on every request' };
  }
  const CSRF_KEY = u('csrf-server-key');
  const csrfToken = sid => Q.hex(Q.hmac(Q.sha256, CSRF_KEY, u(sid))).slice(0, 32);
  function ctEq(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

  // --- SSRF: normalise the host (dotted, single-integer or DNS name), then check private ranges ---
  const ip2n = ip => ip.split('.').reduce((a, x) => a * 256 + Number(x), 0);
  const n2ip = n => [24, 16, 8, 0].map(s => Math.floor(n / 2 ** s) % 256).join('.');
  const inCidr = (ip, cidr) => { const [b, l] = cidr.split('/'), L = +l, size = 2 ** (32 - L); return Math.floor(ip2n(ip) / size) === Math.floor(ip2n(b) / size); };
  const BLOCKED = [['0.0.0.0/8', '“this” network'], ['10.0.0.0/8', 'private'], ['127.0.0.0/8', 'loopback'], ['169.254.0.0/16', 'link-local (cloud metadata)'], ['172.16.0.0/12', 'private'], ['192.168.0.0/16', 'private']];
  const DNS = { 'images.example': '203.0.113.10', 'cdn.example': '198.51.100.7', 'internal.example': '10.0.0.5', 'sneaky.example': '127.0.0.1' };
  function ssrfCheck(url) {
    const m = /^(https?):\/\/([^/:]+)(?::(\d+))?(\/.*)?$/.exec(url); if (!m) return { ok: false, why: 'not an http(s) URL' };
    let host = m[2], ip;
    if (/^\d+$/.test(host)) ip = n2ip(Number(host)); else if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) ip = host; else if (DNS[host]) ip = DNS[host]; else return { ok: false, host, why: 'does not resolve' };
    const hit = BLOCKED.find(([c]) => inCidr(ip, c));
    return hit ? { ok: false, host, ip, why: `${ip} is in ${hit[0]} (${hit[1]})` } : { ok: true, host, ip, why: `${ip} is public → fetch` };
  }

  // --- Sessions and JWT (HS256) ---
  const b64json = o => Q.b64url(u(JSON.stringify(o)));
  const unb64 = s => { const B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', out = []; let bits = 0, acc = 0; for (const ch of s) { acc = acc * 64 + B.indexOf(ch); bits += 6; if (bits >= 8) { bits -= 8; out.push(Math.floor(acc / 2 ** bits) & 255); acc %= 2 ** bits; } } return decodeURIComponent(out.map(x => '%' + x.toString(16).padStart(2, '0')).join('')); };
  function jwtSign(payload, key, header = { alg: 'HS256', typ: 'JWT' }) { const si = b64json(header) + '.' + b64json(payload); return si + '.' + Q.b64url(Q.hmac(Q.sha256, u(key), u(si))); }
  function jwtVerify(token, key, now) {
    const parts = token.split('.'); if (parts.length !== 3) return { ok: false, why: 'malformed' };
    let h, p; try { h = JSON.parse(unb64(parts[0])); p = JSON.parse(unb64(parts[1])); } catch (e) { return { ok: false, why: 'malformed' }; }
    if (h.alg !== 'HS256') return { ok: false, why: `alg “${h.alg}” not allowed`, p };
    const want = Q.b64url(Q.hmac(Q.sha256, u(key), u(parts[0] + '.' + parts[1])));
    if (!ctEq(want, parts[2])) return { ok: false, why: 'bad signature', p };
    if (typeof p.exp === 'number' && now >= p.exp) return { ok: false, why: 'expired', p };
    return { ok: true, why: 'valid', p };
  }
  const JWT_KEY = 'jwt-demo-secret-32-bytes-long!!!';

  // --- PKCE (RFC 7636, S256) and a toy authorisation-code exchange ---
  const pkceChallenge = verifier => Q.b64url(Q.sha256(u(verifier)));
  function codeExchange(stored, presented) { if (!presented) return { ok: false, why: 'missing code_verifier' }; return pkceChallenge(presented) === stored ? { ok: true, why: 'SHA-256(verifier) matches the stored challenge' } : { ok: false, why: 'verifier does not match challenge' }; }

  // --- Passkey (WebAuthn-style) assertion with a toy RSA key: the signed data includes the origin ---
  const PASSKEY = Q.rsa(61, 53, 17); // n = 3233, d = 2753
  const digestMod = (s, n) => { const h = Q.sha256(u(s)); return ((h[0] << 16) | (h[1] << 8) | h[2]) % n; };
  const assertion = (challenge, origin) => { const data = JSON.stringify({ type: 'webauthn.get', challenge, origin }); const h = digestMod(data, PASSKEY.n); return { data, h, sig: Q.sign(h, PASSKEY) }; };
  function verifyAssertion(a, challenge, rpOrigin) { const c = JSON.parse(a.data); if (c.challenge !== challenge) return { ok: false, why: 'stale or replayed challenge' }; if (c.origin !== rpOrigin) return { ok: false, why: `origin ${c.origin} ≠ ${rpOrigin}` }; return Q.verify(digestMod(a.data, PASSKEY.n), a.sig, PASSKEY) ? { ok: true, why: 'signature valid for the registered public key' } : { ok: false, why: 'bad signature' }; }

  // --- Packet filtering: first-match ACL, then stateful tracking ---
  const ruleMatches = (r, pk) => (r.proto === 'any' || r.proto === pk.proto) && inCidr(pk.src, r.src) && inCidr(pk.dst, r.dst) && (r.dport === 'any' || r.dport === pk.dport);
  function acl(rules, pk) { for (let i = 0; i < rules.length; i++) if (ruleMatches(rules[i], pk)) return { i, action: rules[i].action }; return { i: -1, action: 'deny' }; }
  const RULES = [
    { action: 'allow', proto: 'tcp', src: '0.0.0.0/0', dst: '203.0.113.10/32', dport: 443, note: 'HTTPS to web server' },
    { action: 'allow', proto: 'tcp', src: '198.51.100.0/24', dst: '203.0.113.20/32', dport: 22, note: 'SSH from admin network' },
    { action: 'deny', proto: 'tcp', src: '0.0.0.0/0', dst: '203.0.113.20/32', dport: 22, note: 'SSH from anywhere else' },
    { action: 'allow', proto: 'udp', src: '203.0.113.0/24', dst: '0.0.0.0/0', dport: 53, note: 'outbound DNS' }
  ];
  const PACKETS = [
    { src: '192.0.2.44', dst: '203.0.113.10', proto: 'tcp', dport: 443 },
    { src: '198.51.100.9', dst: '203.0.113.20', proto: 'tcp', dport: 22 },
    { src: '192.0.2.44', dst: '203.0.113.20', proto: 'tcp', dport: 22 },
    { src: '192.0.2.44', dst: '203.0.113.10', proto: 'tcp', dport: 3306 },
    { src: '203.0.113.10', dst: '198.51.100.53', proto: 'udp', dport: 53 }
  ];
  // stateful: outbound packets create entries; inbound packets pass only if they reverse a tracked flow
  function stateful(events, inside = '203.0.113.0/24') {
    const table = new Set(), log = [];
    for (const e of events) {
      const out = inCidr(e.src, inside);
      if (out) { table.add([e.proto, e.src, e.sport, e.dst, e.dport].join('|')); log.push({ e, dir: 'out', action: 'allow', why: 'new outbound flow → tracked' }); }
      else { const key = [e.proto, e.dst, e.dport, e.src, e.sport].join('|'); const hit = table.has(key); log.push({ e, dir: 'in', action: hit ? 'allow' : 'deny', why: hit ? 'reply to tracked flow' : 'unsolicited inbound' }); }
    }
    return { log, size: table.size };
  }
  // sliding-window scan detector: alert when one source touches ≥ thr distinct ports within win seconds
  function scanDetect(events, win = 10, thr = 5) {
    const alerts = [];
    events.forEach((e, k) => { const ports = new Set(events.slice(0, k + 1).filter(x => x.src === e.src && x.t > e.t - win).map(x => x.dport)); if (ports.size >= thr && !alerts.some(a => a.src === e.src)) alerts.push({ src: e.src, t: e.t, ports: ports.size }); });
    return alerts;
  }
  const SCAN = (() => { const ev = []; [22, 23, 25, 80, 110, 143, 443, 3389].forEach((p, i) => ev.push({ t: 1 + i * 0.5, src: '192.0.2.66', dport: p })); [[2, 443], [5, 443], [9, 443], [14, 80], [21, 443]].forEach(([t, p]) => ev.push({ t, src: '198.51.100.9', dport: p })); return ev.sort((a, b) => a.t - b.t); })();
  // SYN flood against a half-open backlog: each spoofed SYN holds a slot for hold seconds; legitimate SYNs are dropped while it is full
  function synFlood(backlog = 128, rate = 20, hold = 30, secs = 40, cookies = false) {
    const slots = [], series = []; let full = null;
    for (let t = 0; t < secs; t++) {
      while (slots.length && slots[0] <= t) slots.shift();
      if (!cookies) for (let k = 0; k < rate && slots.length < backlog; k++) slots.push(t + hold);
      const used = slots.length; if (used >= backlog && full === null) full = t + 1; // seconds elapsed
      series.push({ t, used, legitOk: cookies || used < backlog });
    }
    return { series, full, dropped: series.filter(s => !s.legitOk).length };
  }
  // tunnel overhead: outer IP + UDP + WireGuard data header (16 B) + Poly1305 tag (16 B)
  const wgOverhead = v6 => (v6 ? 40 : 20) + 8 + 16 + 16;

  VCS.secb = { USERS, pwHash, tokenize, where, loginConcat, loginParam, escapeHtml, tagsIn, runsScript, site, cookieSent, csrfToken, ctEq, ip2n, n2ip, inCidr, BLOCKED, DNS, ssrfCheck, b64json, unb64, jwtSign, jwtVerify, JWT_KEY, pkceChallenge, codeExchange, PASSKEY, digestMod, assertion, verifyAssertion, acl, RULES, PACKETS, stateful, scanDetect, SCAN, synFlood, wgOverhead };
})();

/* ---- System design engine (VCS.sd): cache replacement (FIFO, LRU, LFU, Belady OPT) and expected latency, TTL expiry with and without jitter, a consistent-hash ring with virtual nodes vs modulo placement, round-robin / least-connections / power-of-two-choices balancing, token-bucket / fixed-window / sliding-log / sliding-counter rate limiters, a bounded queue under overload with Little's law, and a message queue with visibility timeouts, redelivery, idempotent consumers and a dead-letter queue ---- */
(function () {
  const VCS = window.VCS, Q = VCS.sec;
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // --- caching ---
  function cacheSim(trace, cap, policy) {
    let cache = [], hits = 0; const freq = {}, last = {}, steps = [];
    trace.forEach((k, i) => {
      freq[k] = (freq[k] || 0) + 1; let hit = cache.includes(k), ev = null;
      if (hit) hits++;
      else {
        if (cache.length >= cap) {
          let v;
          if (policy === 'FIFO' || policy === 'LRU') v = cache[0];
          else if (policy === 'LFU') v = cache.slice().sort((a, b) => (freq[a] - freq[b]) || (last[a] - last[b]))[0];
          else { const nextUse = c => { const j = trace.indexOf(c, i + 1); return j < 0 ? Infinity : j; }; v = cache.slice().sort((a, b) => nextUse(b) - nextUse(a))[0]; }
          cache = cache.filter(c => c !== v); ev = v;
        }
        cache.push(k);
      }
      if (hit && policy === 'LRU') cache = cache.filter(c => c !== k).concat([k]);
      last[k] = i; steps.push({ k, hit, ev, cache: cache.slice() });
    });
    return { hits, misses: trace.length - hits, ratio: hits / trace.length, steps };
  }
  const TRACE = 'A B C A D A B E A B C D A E B A'.split(' ');
  const avgLatency = (h, tc, tm) => h * tc + (1 - h) * tm;
  // keys written at t = 0 with TTL; count expiries per second with and without ±jitter
  function ttlExpiry(n = 1000, ttl = 300, jitter = 0.1, seed = 7) { const r = rng(seed), plain = {}, jit = {}; for (let i = 0; i < n; i++) { plain[ttl] = (plain[ttl] || 0) + 1; const t = Math.floor(ttl * (1 - jitter + 2 * jitter * r())); jit[t] = (jit[t] || 0) + 1; } return { plainPeak: Math.max(...Object.values(plain)), jitPeak: Math.max(...Object.values(jit)), jit }; }

  // --- consistent hashing ---
  const h32 = s => { const d = Q.sha256(Q.utf8(s)); return ((d[0] << 24) | (d[1] << 16) | (d[2] << 8) | d[3]) >>> 0; };
  function ring(nodes, vnodes = 1) { const pts = []; nodes.forEach(n => { for (let v = 0; v < vnodes; v++) pts.push({ pos: h32(`${n}#${v}`), node: n }); }); return pts.sort((a, b) => a.pos - b.pos); }
  function lookup(pts, key) { const h = h32(key); let lo = 0, hi = pts.length; while (lo < hi) { const m = (lo + hi) >> 1; if (pts[m].pos < h) lo = m + 1; else hi = m; } return pts[lo % pts.length].node; }
  const KEYS = Array.from({ length: 1000 }, (_, i) => 'key-' + i);
  function placement(nodes, vnodes) { const pts = ring(nodes, vnodes), counts = {}; nodes.forEach(n => counts[n] = 0); const where = KEYS.map(k => { const n = lookup(pts, k); counts[n]++; return n; }); return { where, counts }; }
  const modPlace = nodes => KEYS.map(k => nodes[h32(k) % nodes.length]);
  function rebalance(vnodes = 100) { const four = ['node-A', 'node-B', 'node-C', 'node-D'], five = four.concat(['node-E']); const a = placement(four, vnodes), b = placement(five, vnodes), m4 = modPlace(four), m5 = modPlace(five); return { ringMoved: a.where.filter((n, i) => n !== b.where[i]).length, modMoved: m4.filter((n, i) => n !== m5[i]).length, toE: b.where.filter(n => n === 'node-E').length, counts4: a.counts, counts5: b.counts }; }
  const spread = counts => { const v = Object.values(counts), mean = v.reduce((s, x) => s + x, 0) / v.length; return { min: Math.min(...v), max: Math.max(...v), cv: Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / v.length) / mean }; };

  // --- load-balancing algorithms: one request per tick, random durations, 4 servers ---
  function balance(algo, n = 400, servers = 4, seed = 11) {
    const r = rng(seed), dur = Array.from({ length: n }, () => r() < 0.1 ? 40 + Math.floor(r() * 40) : 1 + Math.floor(r() * 6)), pick = rng(seed + 1);
    const active = Array.from({ length: servers }, () => []); let rr = 0, peak = 0; const assigned = Array(servers).fill(0), series = [];
    for (let t = 0; t < n; t++) {
      active.forEach((a, s) => active[s] = a.filter(end => end > t));
      const load = active.map(a => a.length); let s;
      if (algo === 'rr') s = rr++ % servers;
      else if (algo === 'lc') s = load.indexOf(Math.min(...load));
      else { const x = Math.floor(pick() * servers); let y = Math.floor(pick() * (servers - 1)); if (y >= x) y++; s = load[x] <= load[y] ? x : y; }
      active[s].push(t + dur[t]); assigned[s]++;
      const now = active.map(a => a.length); peak = Math.max(peak, ...now); if (t % 10 === 9) series.push(now);
    }
    return { peak, assigned, series };
  }

  // --- rate limiters (times in seconds) ---
  function tokenBucket(times, cap, rate) { let tokens = cap, last = times[0] || 0; return times.map(t => { tokens = Math.min(cap, Math.round((tokens + (t - last) * rate) * 1e9) / 1e9); last = t; const ok = tokens >= 1; if (ok) tokens -= 1; return { t, ok, tokens: +tokens.toFixed(3) }; }); }
  function fixedWindow(times, limit, win) { const c = {}; return times.map(t => { const w = Math.floor(t / win + 1e-9); c[w] = (c[w] || 0); const ok = c[w] < limit; if (ok) c[w]++; return { t, ok, w }; }); }
  function slidingLog(times, limit, win) { const log = []; return times.map(t => { while (log.length && log[0] <= t - win) log.shift(); const ok = log.length < limit; if (ok) log.push(t); return { t, ok, n: log.length }; }); }
  function slidingCounter(times, limit, win) { const c = {}; return times.map(t => { const w = Math.floor(t / win + 1e-9), frac = t / win - w, est = (c[w - 1] || 0) * (1 - frac) + (c[w] || 0), ok = est < limit; if (ok) c[w] = (c[w] || 0) + 1; return { t, ok, est: +est.toFixed(3) }; }); }
  const BURST = Array.from({ length: 10 }, (_, i) => +(0.90 + i * 0.01).toFixed(2)).concat(Array.from({ length: 10 }, (_, i) => +(1.00 + i * 0.01).toFixed(2)));
  const maxInWindow = (res, win) => { const ok = res.filter(r => r.ok).map(r => r.t); let best = 0; ok.forEach((t, i) => { const n = ok.filter(u => u >= t && u < t + win).length; best = Math.max(best, n); }); return best; };
  // bounded queue: arrivals lam/s, service mu/s, capacity cap; per-second fluid model
  function overload(lam, mu, cap, secs = 30) { let q = 0, dropped = 0; const s = []; for (let t = 1; t <= secs; t++) { q += lam; const served = Math.min(q, mu); q -= served; if (q > cap) { dropped += q - cap; q = cap; } s.push({ t, q, dropped }); } return { s, q, dropped, wait: q / mu }; }

  // --- message queue with visibility timeout, redelivery, idempotency and DLQ ---
  const MSGS = [{ id: 'm1', amt: 10 }, { id: 'm2', amt: 25 }, { id: 'm3', amt: 40, crashAfterWork: 1 }, { id: 'm4', amt: 5 }, { id: 'm5', amt: 0, poison: true }, { id: 'm6', amt: 20 }];
  function mq(mode = 'atLeast', idempotent = false, maxReceive = 3) {
    const queue = MSGS.map(m => ({ ...m, rc: 0 })), log = [], done = new Set(), dlq = []; let balance = 0, applied = 0;
    while (queue.length) {
      const m = queue.shift(); m.rc++;
      if (mode === 'atMost') { log.push([m.id, 'ack first']); if (m.crashAfterWork && m.rc === 1) { log.push([m.id, 'consumer crashed before work → lost']); continue; } }
      if (m.poison) { log.push([m.id, `attempt ${m.rc}: handler throws`]); if (mode !== 'atMost') { if (m.rc >= maxReceive) { dlq.push(m.id); log.push([m.id, 'moved to DLQ']); } else queue.push(m); } continue; }
      if (idempotent && done.has(m.id)) { log.push([m.id, 'duplicate skipped (id seen)']); if (mode !== 'atMost') log.push([m.id, 'ack']); continue; }
      balance += m.amt; applied++; done.add(m.id); log.push([m.id, `applied +${m.amt}`]);
      if (mode !== 'atMost') { if (m.crashAfterWork && m.rc === 1) { log.push([m.id, 'crash before ack → visibility timeout → redelivered']); queue.push(m); continue; } log.push([m.id, 'ack']); }
    }
    return { balance, applied, dlq, log, expected: MSGS.reduce((s, m) => s + m.amt, 0) };
  }

  VCS.sd = { rng, cacheSim, TRACE, avgLatency, ttlExpiry, h32, ring, lookup, KEYS, placement, modPlace, rebalance, spread, balance, tokenBucket, fixedWindow, slidingLog, slidingCounter, BURST, maxInWindow, overload, MSGS, mq };
})();
/* ---- System design engine II (VCS.sdb): HTTP method semantics, retried POSTs with and without idempotency keys, offset vs keyset pagination under inserts and deletes, ETag / If-Match optimistic concurrency, conditional GETs, replication lag with read-your-writes and monotonic-read checks, commit latency for async / semi-sync / sync replication, range vs hash sharding, resharding cost (mod N vs fixed partitions), and a Raft simulator (randomised election timeouts, RequestVote with the up-to-date check, AppendEntries with the consistency check and truncation, the current-term commit rule, crashes and partitions) ---- */
(function () {
  const VCS = window.VCS, Q = VCS.sec, D = VCS.sd;

  // --- API design ---
  const METHODS = [['GET', true, true], ['HEAD', true, true], ['OPTIONS', true, true], ['PUT', false, true], ['DELETE', false, true], ['POST', false, false], ['PATCH', false, false]];
  function retryPost(lost, useKey, amount = 25) {
    const store = {}, log = []; let charges = 0;
    for (let a = 1; a <= lost + 1; a++) {
      let server;
      if (useKey && store['k-7f3a']) server = `key k-7f3a seen → replay stored 201 (no new charge)`;
      else { charges++; server = `charge #${charges} of ${amount} → 201 Created`; if (useKey) store['k-7f3a'] = 201; }
      log.push([a, server, a <= lost ? 'response lost → timeout → retry' : 'client receives 201']);
    }
    return { log, charges, total: charges * amount, attempts: lost + 1 };
  }
  function paginate(mode, size = 5) {
    let items = Array.from({ length: 20 }, (_, i) => 20 - i);
    const events = { 1: ['insert', [22, 21]], 2: ['delete', [15]] }, pages = [], seen = [], ops = [];
    let cursor = null;
    for (let p = 0; p < 3; p++) {
      const page = mode === 'offset' ? items.slice(p * size, p * size + size) : items.filter(id => cursor === null || id < cursor).slice(0, size);
      pages.push(page); seen.push(...page); cursor = page[page.length - 1];
      const e = events[p + 1];
      if (e) { ops.push(e); items = e[0] === 'insert' ? e[1].concat(items) : items.filter(x => !e[1].includes(x)); }
    }
    const dups = seen.filter((x, i) => seen.indexOf(x) !== i), lo = Math.min(...seen), missed = [];
    for (let id = 20; id >= lo; id--) if (!seen.includes(id) && items.includes(id)) missed.push(id);
    return { pages, dups, missed, ops };
  }
  const etag = body => '"' + Q.hex(Q.sha256(Q.utf8(body))).slice(0, 16) + '"';
  function etagSim(ifMatch) {
    let doc = { title: 'Draft', status: 'open' }; const body = () => JSON.stringify(doc), log = [];
    const e0 = etag(body()); log.push(['A', 'GET /docs/7', '200', e0], ['B', 'GET /docs/7', '200', e0]);
    doc = { title: 'Final', status: 'open' }; const e1 = etag(body()); log.push(['A', `PUT title=Final${ifMatch ? ' If-Match ' + e0 : ''}`, '200', e1]);
    let lost = false;
    if (ifMatch) {
      log.push(['B', `PUT status=closed If-Match ${e0}`, '412 Precondition Failed', e1]);
      log.push(['B', 'GET /docs/7 (re-read, merge)', '200', e1]);
      doc = { title: 'Final', status: 'closed' }; log.push(['B', `PUT title=Final, status=closed If-Match ${e1}`, '200', etag(body())]);
    } else { doc = { title: 'Draft', status: 'closed' }; lost = true; log.push(['B', 'PUT title=Draft, status=closed (stale copy)', '200', etag(body())]); }
    return { log, final: doc, lost, e0, e1 };
  }
  const condGet = (polls, changes, size, hdr) => ({ without: polls * size, with: (changes + 1) * size + (polls - changes - 1) * hdr });

  // --- replication ---
  function readSeq(policy, lagF2 = 400, lagF1 = 50) {
    const lag = { L: 0, F1: lagF1, F2: lagF2 }, plan = [[100, 'F1'], [200, 'F2'], [600, 'F2']], out = [];
    let prev = 0, ryw = 0, mono = 0;
    plan.forEach(([t, r]) => {
      let rep = r;
      if (policy === 'sticky') rep = 'F1';
      else if (policy === 'leader') rep = t < 1000 ? 'L' : r;
      else if (policy === 'lsn') rep = t >= lag[r] ? r : 'L';
      const v = t >= lag[rep] ? 2 : 1;
      if (v < 2) ryw++; if (v < prev) mono++; prev = Math.max(prev, v);
      out.push({ t, rep, v });
    });
    return { reads: out, ryw, mono };
  }
  function commitLatency(mode, rtts = [2, 70], local = 1) {
    const s = rtts.slice().sort((a, b) => a - b);
    return mode === 'async' ? local : mode === 'semi' ? Math.max(local, s[0]) : Math.max(local, s[s.length - 1]);
  }
  const atRisk = (wps, lagMs) => wps * lagMs / 1000;
  const NEW_ORDERS = Array.from({ length: 1000 }, (_, i) => 990001 + i);
  const BOUNDS = [250000, 500000, 750000];
  const rangeShard = id => BOUNDS.filter(b => id > b).length;
  const hashShard = (id, n = 4) => D.h32('order-' + id) % n;
  function shardLoad(scheme, ids = NEW_ORDERS, n = 4) { const c = Array(n).fill(0); ids.forEach(id => c[scheme === 'range' ? rangeShard(id) : hashShard(id, n)]++); return c; }
  function rangeQueryShards(scheme, lo = 600000, hi = 600100) { const s = new Set(); for (let id = lo; id <= hi; id++) s.add(scheme === 'range' ? rangeShard(id) : hashShard(id)); return [...s].sort(); }
  const modMoves = (a, b) => D.KEYS.filter(k => D.h32(k) % a !== D.h32(k) % b).length;
  function partitionMoves(P = 16, a = 4, b = 5) {
    const own = Array.from({ length: P }, (_, p) => p % a), moved = [];
    const load = () => { const l = Array(b).fill(0); own.forEach(o => l[o]++); return l; };
    for (;;) {
      const l = load(), mx = l.indexOf(Math.max(...l)), mn = l.indexOf(Math.min(...l));
      if (l[mx] - l[mn] <= 1) break;
      const p = own.lastIndexOf(mx); own[p] = mn; moved.push(p);
    }
    const keys = D.KEYS.filter(k => moved.includes(D.h32(k) % P)).length;
    return { own, moved, keys, load: load() };
  }

  // --- Raft ---
  // highest index N > commit whose entry is from the current term and stored on a majority (terms[0] is the sentinel)
  function commitIndexFor(terms, match, term, commit, maj) {
    for (let n = terms.length - 1; n > commit; n--) {
      if (terms[n] !== term) break;
      if (match.filter(m => m >= n).length >= maj) return n;
    }
    return commit;
  }
  const SCRIPT = [[400, 'client', 'x=1'], [401, 'client', 'y=2'], [402, 'client', 'x=3'], [700, 'crash', 'leader'], [1200, 'restart'], [1300, 'client', 'y=7'], [1600, 'partition', 'leader+1'], [1650, 'client', 'x=9'], [2400, 'client', 'y=4'], [2600, 'heal']];
  function raft(o = {}) {
    const N = o.n || 5, R = D.rng(o.seed == null ? 1 : o.seed), eto = o.eto || [150, 300], hb = o.hb || 50, until = o.until == null ? 3000 : o.until, dl = o.delay || 10, drop = o.drop || 0, maj = Math.floor(N / 2) + 1;
    const rto = () => eto[0] + Math.floor(R() * (eto[1] - eto[0] + 1));
    const S = Array.from({ length: N }, (_, i) => ({ id: i, term: 0, voted: null, log: [{ term: 0, cmd: null }], commit: 0, applied: [], state: 'follower', up: true, deadline: 0, votes: new Set(), next: [], match: [], hbAt: 0 }));
    S.forEach(s => { s.deadline = rto(); });
    let group = null, t = 0; const msgs = [], ev = [], leaders = {}, commits = [], crashed = [], elections = [];
    const link = (a, b) => !group || group[a] === group[b], name = i => 'S' + (i + 1);
    const delay = () => Array.isArray(dl) ? dl[0] + Math.floor(R() * (dl[1] - dl[0] + 1)) : dl;
    const send = (from, to, m) => { if (drop && R() < drop) return; msgs.push(Object.assign({ at: t + delay(), from, to }, m)); };
    const last = s => s.log.length - 1, lastTerm = s => s.log[last(s)].term;
    const snap = () => S.map(s => ({ id: s.id, term: s.term, state: s.state, up: s.up, commit: s.commit, log: s.log.slice(1).map(e => ({ term: e.term, cmd: e.cmd })) }));
    const note = (kind, text) => { if (!o.quiet || kind === 'leader') ev.push({ t, kind, text, snap: snap(), group: group && group.slice() }); };
    const apply = s => { while (s.applied.length < s.commit) s.applied.push(s.log[s.applied.length + 1].cmd); };
    const commitTo = (s, c) => { for (let i = s.commit + 1; i <= c; i++) commits.push([t, s.id, i, s.log[i].term, s.log[i].cmd]); s.commit = c; apply(s); };
    const stepDown = (s, term) => { if (term > s.term) { s.term = term; s.voted = null; } if (s.state !== 'follower') { const was = s.state; s.state = 'follower'; s.deadline = t + rto(); if (was === 'leader') note('stepdown', `${name(s.id)} sees term ${term} and steps down to follower`); } };
    const sendAE = (L, f) => { const prev = L.next[f] - 1; send(L.id, f, { type: 'AE', term: L.term, prev, prevTerm: L.log[prev].term, entries: L.log.slice(prev + 1).map(e => ({ term: e.term, cmd: e.cmd })), lc: L.commit }); };
    const broadcast = L => S.forEach((x, f) => { if (f !== L.id) sendAE(L, f); });
    const advance = L => {
      const n = commitIndexFor(L.log.map(e => e.term), S.map(x => x.id === L.id ? last(L) : L.match[x.id]), L.term, L.commit, maj);
      if (n > L.commit) { const c = S.filter(x => x.id === L.id || L.match[x.id] >= n).length; commitTo(L, n); note('commit', `${name(L.id)} commits up to index ${n}: stored on ${c} of ${N} servers (majority ${maj})`); }
    };
    const becomeLeader = s => {
      s.state = 'leader'; (leaders[s.term] = leaders[s.term] || []).push(s.id); elections.push([t, s.id, s.term, last(s), lastTerm(s)]);
      const nx = last(s) + 1; if (o.noop !== false) s.log.push({ term: s.term, cmd: 'no-op' });
      for (let f = 0; f < N; f++) { s.next[f] = nx; s.match[f] = 0; } s.match[s.id] = last(s);
      note('leader', `${name(s.id)} wins term ${s.term} with ${s.votes.size} of ${N} votes${o.noop !== false ? ' and appends a no-op' : ''}`);
      broadcast(s); s.hbAt = t + hb; if (N === 1) advance(s);
    };
    const startElection = s => {
      s.state = 'candidate'; s.term++; s.voted = s.id; s.votes = new Set([s.id]); s.deadline = t + rto();
      note('elect', `${name(s.id)}’s election timer fires → candidate for term ${s.term}, asks for votes`);
      S.forEach((x, f) => { if (f !== s.id) send(s.id, f, { type: 'RV', term: s.term, li: last(s), lt: lastTerm(s) }); });
      if (s.votes.size >= maj) becomeLeader(s);
    };
    const curLeader = () => { const L = S.filter(s => s.up && s.state === 'leader').sort((a, b) => b.term - a.term); return L[0]; };
    function act(a) {
      const [, kind, arg] = a;
      if (kind === 'client') {
        const L = typeof a[3] === 'number' ? S[a[3]] : curLeader();
        if (!L || L.state !== 'leader' || !L.up) { note('reject', `client "${arg}": no leader reachable, retry later`); return; }
        L.log.push({ term: L.term, cmd: arg }); L.match[L.id] = last(L);
        note('client', `client → leader ${name(L.id)}: append "${arg}" at index ${last(L)} (term ${L.term})`); broadcast(L); if (N === 1) advance(L);
      } else if (kind === 'crash') {
        const s = arg === 'leader' ? curLeader() : S[arg]; if (!s || !s.up) return; s.up = false; crashed.push(s.id);
        note('crash', `${name(s.id)} (${s.state}) crashes — its term, vote and log survive on disk`);
      } else if (kind === 'restart') {
        const id = typeof arg === 'number' ? arg : crashed.pop(); if (id == null) return; const s = S[id];
        s.up = true; s.state = 'follower'; s.commit = 0; s.applied = []; s.deadline = t + rto();
        note('restart', `${name(id)} restarts as a follower (commit index rebuilt from the leader)`);
      } else if (kind === 'partition') {
        const L = curLeader(); let minority = Array.isArray(arg) ? arg : L ? [L.id, (L.id + 1) % N] : [0, 1];
        group = S.map(s => minority.includes(s.id) ? 1 : 0);
        note('partition', `network splits: {${minority.map(name).join(', ')}} | {${S.filter(s => !minority.includes(s.id)).map(s => name(s.id)).join(', ')}}`);
      } else if (kind === 'heal') { group = null; note('heal', 'network heals: every server can reach every other again'); }
    }
    function deliver(m) {
      const r = S[m.to]; if (!r.up || !link(m.from, m.to)) return;
      if (m.term > r.term) stepDown(r, m.term);
      if (m.type === 'RV') {
        const ok = m.term === r.term && (r.voted === null || r.voted === m.from) && (m.lt > lastTerm(r) || (m.lt === lastTerm(r) && m.li >= last(r)));
        if (ok) { r.voted = m.from; r.deadline = t + rto(); }
        send(r.id, m.from, { type: 'RVR', term: r.term, ok });
      } else if (m.type === 'RVR') {
        if (r.state === 'candidate' && m.term === r.term && m.ok) { r.votes.add(m.from); if (r.votes.size === maj) becomeLeader(r); }
      } else if (m.type === 'AE') {
        if (m.term < r.term) { send(r.id, m.from, { type: 'AER', term: r.term, ok: false, hint: null }); return; }
        if (r.state !== 'follower') stepDown(r, m.term);
        r.deadline = t + rto();
        if (m.prev > last(r) || r.log[m.prev].term !== m.prevTerm) { send(r.id, m.from, { type: 'AER', term: r.term, ok: false, hint: Math.min(m.prev - 1, last(r)) }); return; }
        let cut = 0;
        m.entries.forEach((e, k) => { const i = m.prev + 1 + k; if (i <= last(r) && r.log[i].term !== e.term) { cut += r.log.length - i; r.log.length = i; } if (i > last(r)) r.log.push({ term: e.term, cmd: e.cmd }); });
        if (cut) note('truncate', `${name(r.id)} deletes ${cut} conflicting uncommitted entr${cut > 1 ? 'ies' : 'y'} and copies the leader’s log`);
        const mi = m.prev + m.entries.length;
        if (m.lc > r.commit) { const c = Math.max(r.commit, Math.min(m.lc, mi)); if (c > r.commit) commitTo(r, c); }
        send(r.id, m.from, { type: 'AER', term: r.term, ok: true, mi });
      } else if (m.type === 'AER') {
        if (r.state !== 'leader' || m.term !== r.term) return;
        if (m.ok) { r.match[m.from] = Math.max(r.match[m.from], m.mi); r.next[m.from] = r.match[m.from] + 1; advance(r); }
        else if (m.hint !== null) { r.next[m.from] = Math.max(1, Math.min(r.next[m.from] - 1, m.hint + 1)); sendAE(r, m.from); }
      }
    }
    const script = (o.script || []).slice().sort((a, b) => a[0] - b[0]);
    for (t = 0; t <= until; t++) {
      script.filter(a => a[0] === t).forEach(act);
      const due = []; for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].at === t) due.unshift(msgs.splice(i, 1)[0]);
      due.forEach(deliver);
      S.forEach(s => {
        if (!s.up) return;
        if (s.state === 'leader') { if (t >= s.hbAt) { broadcast(s); s.hbAt = t + hb; } }
        else if (t >= s.deadline) startElection(s);
      });
    }
    return { ev, nodes: S, leaders, commits, elections, maj, N, terms: Math.max(...S.map(s => s.term)), name };
  }
  const tolerate = n => Math.floor((n - 1) / 2);

  VCS.sdb = { METHODS, retryPost, paginate, etag, etagSim, condGet, readSeq, commitLatency, atRisk, NEW_ORDERS, BOUNDS, rangeShard, hashShard, shardLoad, rangeQueryShards, modMoves, partitionMoves, SCRIPT, raft, commitIndexFor, tolerate };
})();
/* ---- Web platform engine (VCS.web): an HTML tokenizer and tree builder with the standard error-recovery rules (void elements, implied </p> and </li>, stray </p>), DOM event dispatch through capture, target and bubble phases with stopPropagation, classic vs defer vs async script timelines, a JavaScript event-loop interpreter (call stack, microtasks, timer tasks), CSS specificity and cascade resolution, the box model, the flexbox flexible-length algorithm with min/max freezing, grid fr tracks, HTTP cache age and freshness (RFC 9111), CORS preflight rules, and head-of-line blocking for HTTP/1.1, HTTP/2 and HTTP/3 ---- */
(function () {
  const VCS = window.VCS;

  // --- HTML parsing ---
  const VOID = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'];
  const CLOSES_P = ['address', 'article', 'aside', 'blockquote', 'details', 'div', 'dl', 'fieldset', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'main', 'menu', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'ul'];
  function tokenize(html) {
    const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/\s*([a-zA-Z0-9]+)\s*>|<([a-zA-Z0-9]+)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>|[^<]+/gi, out = []; let m;
    while ((m = re.exec(html))) {
      if (m[0].startsWith('<!--')) out.push({ type: 'comment', text: m[0].slice(4, -3) });
      else if (/^<!doctype/i.test(m[0])) out.push({ type: 'doctype' });
      else if (m[1]) out.push({ type: 'end', tag: m[1].toLowerCase() });
      else if (m[2]) { const attrs = {}; (m[3] || '').replace(/([^\s=>\/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g, (_, k, v) => { attrs[k.toLowerCase()] = v == null ? '' : v.replace(/^["']|["']$/g, ''); }); out.push({ type: 'start', tag: m[2].toLowerCase(), attrs }); }
      else out.push({ type: 'text', text: m[0] });
    }
    return out;
  }
  function parseHTML(html) {
    const root = { tag: '#document', children: [] }, stack = [root], log = [];
    const cur = () => stack[stack.length - 1], open = t => stack.some(n => n.tag === t);
    const popTo = t => { while (stack.length > 1) { const n = stack.pop(); if (n.tag === t) return; } };
    for (const tk of tokenize(html)) {
      if (tk.type === 'start') {
        if (CLOSES_P.includes(tk.tag) && open('p')) { popTo('p'); log.push(`<${tk.tag}> closes the open <p>`); }
        if (tk.tag === 'li') { for (let i = stack.length - 1; i > 0; i--) { if (stack[i].tag === 'li') { stack.length = i; log.push('<li> closes the previous <li>'); break; } if (['ul', 'ol'].includes(stack[i].tag)) break; } }
        const el = { tag: tk.tag, attrs: tk.attrs, children: [] }; cur().children.push(el);
        if (!VOID.includes(tk.tag)) stack.push(el); else log.push(`<${tk.tag}> is a void element (no children, no end tag)`);
      } else if (tk.type === 'end') {
        if (open(tk.tag)) popTo(tk.tag);
        else if (tk.tag === 'p') { cur().children.push({ tag: 'p', attrs: {}, children: [] }); log.push('stray </p> → an empty <p></p> is inserted'); }
        else log.push(`stray </${tk.tag}> ignored`);
      } else if (tk.type === 'text') { if (tk.text.trim()) cur().children.push({ tag: '#text', text: tk.text.trim() }); }
      else if (tk.type === 'comment') cur().children.push({ tag: '#comment', text: tk.text });
    }
    return { root, log };
  }
  const serialize = n => n.tag === '#text' ? n.text : n.tag === '#comment' ? `<!--${n.text}-->` : n.tag === '#document' ? n.children.map(serialize).join('') : `<${n.tag}${Object.entries(n.attrs || {}).map(([k, v]) => ` ${k}="${v}"`).join('')}>` + (VOID.includes(n.tag) ? '' : n.children.map(serialize).join('') + `</${n.tag}>`);
  const countNodes = n => 1 + (n.children || []).reduce((s, c) => s + countNodes(c), 0);
  const BROKEN = '<ul><li>One<li>Two</ul><p>Intro<div>Box</div></p><img src="a.png"><br>';

  // --- events ---
  const PATH = ['window', 'document', 'html', 'body', 'div#list', 'ul', 'li#item2', 'button'];
  const LISTENERS = [['div#list', 'capture'], ['ul', 'bubble'], ['button', 'bubble'], ['body', 'bubble'], ['window', 'capture']];
  function dispatch(path = PATH, listeners = LISTENERS, stopAt = null) {
    const target = path[path.length - 1], log = [];
    const fire = (node, phase) => { listeners.filter(([n, ph]) => n === node && (phase === 2 || ph === (phase === 1 ? 'capture' : 'bubble'))).forEach(() => log.push([phase, node])); return stopAt && node === stopAt[0] && phase === stopAt[1]; };
    for (const n of path.slice(0, -1)) if (fire(n, 1)) return log;
    if (fire(target, 2)) return log;
    for (const n of path.slice(0, -1).reverse()) if (fire(n, 3)) return log;
    return log;
  }

  // --- script loading ---
  function loadTimeline(mode, o = {}) {
    const pre = o.pre ?? 20, post = o.post ?? 40, dl = o.dl ?? 100, ex = o.ex ?? 30, found = pre, ready = found + dl, bars = [];
    if (mode === 'classic') { bars.push(['parse', 0, pre], ['download', found, ready], ['execute', ready, ready + ex], ['parse', ready + ex, ready + ex + post]); return { bars, dcl: ready + ex + post, run: ready, parseEnd: ready + ex + post }; }
    const parseEnd = pre + post; bars.push(['parse', 0, pre], ['download', found, ready], ['parse', pre, parseEnd]);
    if (mode === 'defer') { const s = Math.max(parseEnd, ready); bars.push(['execute', s, s + ex]); return { bars, dcl: s + ex, run: s, parseEnd }; }
    const s = ready; bars.push(['execute', s, s + ex]); return { bars, dcl: s < parseEnd ? parseEnd + ex : parseEnd, run: s, parseEnd };
  }

  // --- event loop ---
  const PROG = [['log', 'A'], ['timeout', 0, [['log', 'B']]], ['then', [[['log', 'C']], [['log', 'D']]]], ['micro', [['log', 'E']]], ['async', [['log', 'F']], [['log', 'G']]], ['timeout', 0, [['log', 'H'], ['then', [[['log', 'I']]]]]], ['log', 'J']];
  const SRC = ["console.log('A');", "setTimeout(() => console.log('B'), 0);", "Promise.resolve().then(() => console.log('C')).then(() => console.log('D'));", "queueMicrotask(() => console.log('E'));", "(async () => { console.log('F'); await null; console.log('G'); })();", "setTimeout(() => { console.log('H'); Promise.resolve().then(() => console.log('I')); }, 0);", "console.log('J');"];
  function eventLoop(prog = PROG, delays) {
    const out = [], micro = [], tasks = [], steps = []; let seq = 0, now = 0, stack = [];
    const lbl = body => body.filter(o => o[0] === 'log').map(o => o[1]).join('');
    const snap = note => steps.push({ note, stack: stack.slice(), micro: micro.map(m => m.name), tasks: tasks.slice().sort((a, b) => a.due - b.due || a.seq - b.seq).map(t => t.name), out: out.slice() });
    const run = (body, ctx) => body.forEach(op => exec(op, ctx));
    function exec(op, ctx) {
      const [k] = op;
      if (k === 'log') { out.push(op[1]); snap(`console.log('${op[1]}') runs on the call stack (${ctx})`); }
      else if (k === 'timeout') { const d = delays && delays[op[2][0][1]] != null ? delays[op[2][0][1]] : op[1]; tasks.push({ due: now + Math.max(1, d), seq: seq++, body: op[2], name: `timer ${lbl(op[2])}` }); snap(`setTimeout(…, ${d}) registers a timer task for ${lbl(op[2])}`); }
      else if (k === 'micro') { micro.push({ body: op[1], name: `micro ${lbl(op[1])}` }); snap(`queueMicrotask queues ${lbl(op[1])}`); }
      else if (k === 'then') { const chain = op[1]; const q = i => micro.push({ body: chain[i], name: `then ${lbl(chain[i])}`, after: () => { if (i + 1 < chain.length) { q(i + 1); snap(`${lbl(chain[i])} returned → the next .then (${lbl(chain[i + 1])}) is queued`); } } }); q(0); snap(`Promise.resolve().then(${lbl(chain[0])}) queues a microtask`); }
      else if (k === 'async') { stack.push('async fn'); run(op[1], 'async function, before await'); micro.push({ body: op[2], name: `resume ${lbl(op[2])}` }); stack.pop(); snap(`await suspends the async function; its continuation (${lbl(op[2])}) is queued as a microtask`); }
    }
    stack.push('script'); snap('the script starts as the first task'); run(prog, 'main script'); stack.pop(); snap('script finished → call stack empty → drain microtasks');
    const drain = () => { while (micro.length) { const m = micro.shift(); stack.push(m.name); run(m.body, m.name); stack.pop(); if (m.after) m.after(); } };
    drain(); snap('microtask queue empty → the event loop may render, then takes the next task');
    while (tasks.length) { tasks.sort((a, b) => a.due - b.due || a.seq - b.seq); const t = tasks.shift(); now = t.due; stack.push(t.name); snap(`next task: ${t.name}`); run(t.body, t.name); stack.pop(); drain(); snap(`${t.name} done; microtasks drained`); }
    return { out, steps };
  }
  const framesBlocked = (ms, hz = 60) => Math.floor(ms / (1000 / hz));

  // --- CSS ---
  function specificity(sel) {
    let a = 0, b = 0, c = 0, i = 0; const s = sel.trim();
    const arg = () => { let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')') { d--; if (d === 0) break; } } const inner = s.slice(i + 1, j); i = j + 1; return inner; };
    const splitList = t => { const out = []; let d = 0, st = 0; for (let j = 0; j < t.length; j++) { if (t[j] === '(') d++; else if (t[j] === ')') d--; else if (t[j] === ',' && !d) { out.push(t.slice(st, j)); st = j + 1; } } out.push(t.slice(st)); return out; };
    const max = list => list.map(specificity).sort((x, y) => y[0] - x[0] || y[1] - x[1] || y[2] - x[2])[0];
    while (i < s.length) {
      const ch = s[i];
      if (ch === '#') { a++; i++; while (i < s.length && /[\w-]/.test(s[i])) i++; }
      else if (ch === '.') { b++; i++; while (i < s.length && /[\w-]/.test(s[i])) i++; }
      else if (ch === '[') { b++; while (i < s.length && s[i] !== ']') i++; i++; }
      else if (ch === ':' && s[i + 1] === ':') { c++; i += 2; while (i < s.length && /[\w-]/.test(s[i])) i++; if (s[i] === '(') arg(); }
      else if (ch === ':') {
        i++; let n = ''; while (i < s.length && /[\w-]/.test(s[i])) n += s[i++];
        if (['before', 'after', 'first-line', 'first-letter'].includes(n)) c++;
        else if (['is', 'not', 'has'].includes(n) && s[i] === '(') { const m = max(splitList(arg())); a += m[0]; b += m[1]; c += m[2]; }
        else if (n === 'where' && s[i] === '(') arg();
        else { b++; if (s[i] === '(') arg(); }
      }
      else if (/[a-zA-Z]/.test(ch)) { c++; while (i < s.length && /[\w-]/.test(s[i])) i++; }
      else i++;
    }
    return [a, b, c];
  }
  const cmpSpec = (x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
  const CASCADE = [
    { src: 'button { color: gray }', sel: 'button', value: 'gray', order: 1 },
    { src: '.btn { color: blue }', sel: '.btn', value: 'blue', order: 2 },
    { src: '#buy.btn { color: green }', sel: '#buy.btn', value: 'green', order: 3 },
    { src: '.btn.primary { color: purple }', sel: '.btn.primary', value: 'purple', order: 4 },
    { src: 'style="color: orange"', inline: true, value: 'orange', order: 5 },
    { src: '.btn { color: red !important }', sel: '.btn', value: 'red', important: true, order: 6 }
  ];
  function cascade(decls = CASCADE) {
    const key = d => [d.important ? 1 : 0, d.inline ? 1 : 0, ...(d.inline ? [0, 0, 0] : specificity(d.sel)), d.order];
    const ranked = decls.map(d => ({ d, k: key(d) })).sort((x, y) => { for (let j = 0; j < 6; j++) if (x.k[j] !== y.k[j]) return y.k[j] - x.k[j]; return 0; });
    return { winner: ranked[0].d, ranked: ranked.map(r => [r.d.src, r.k]) };
  }
  const boxWidth = (w, pad, border, sizing) => sizing === 'border-box' ? { content: w - 2 * pad - 2 * border, total: w } : { content: w, total: w + 2 * pad + 2 * border };
  const collapse = (m1, m2) => m1 >= 0 && m2 >= 0 ? Math.max(m1, m2) : m1 < 0 && m2 < 0 ? Math.min(m1, m2) : m1 + m2;
  function flex(container, items, gap = 0) {
    const n = items.length, gaps = gap * (n - 1), clamp = (v, it) => Math.min(it.max ?? Infinity, Math.max(it.min ?? 0, v));
    const hyp = items.map(it => clamp(it.basis, it)), grow = hyp.reduce((s, v) => s + v, 0) + gaps < container;
    const frozen = items.map((it, i) => (grow ? it.grow : it.shrink) === 0 || (grow && it.basis > hyp[i]) || (!grow && it.basis < hyp[i]));
    const size = items.map((it, i) => frozen[i] ? hyp[i] : it.basis), rounds = [];
    const init = container - gaps - items.reduce((s, it, i) => s + (frozen[i] ? hyp[i] : it.basis), 0);
    for (let guard = 0; guard < 10 && frozen.some(f => !f); guard++) {
      const un = items.map((_, i) => i).filter(i => !frozen[i]);
      let free = container - gaps - items.reduce((s, it, i) => s + (frozen[i] ? size[i] : it.basis), 0);
      const sumF = un.reduce((s, i) => s + (grow ? items[i].grow : items[i].shrink), 0);
      if (sumF < 1) { const scaled = init * sumF; if (Math.abs(scaled) < Math.abs(free)) free = scaled; }
      const target = {};
      if (grow) un.forEach(i => { target[i] = items[i].basis + free * items[i].grow / sumF; });
      else { const sc = un.reduce((s, i) => s + items[i].shrink * items[i].basis, 0); un.forEach(i => { target[i] = items[i].basis - Math.abs(free) * items[i].shrink * items[i].basis / sc; }); }
      let total = 0; const viol = {};
      un.forEach(i => { const cl = clamp(target[i], items[i]); viol[i] = cl - target[i]; total += viol[i]; size[i] = cl; });
      rounds.push({ free, target: Object.assign({}, target), viol: Object.assign({}, viol) });
      if (Math.abs(total) < 1e-9) un.forEach(i => { frozen[i] = true; });
      else if (total > 0) un.forEach(i => { if (viol[i] > 0) frozen[i] = true; });
      else un.forEach(i => { if (viol[i] < 0) frozen[i] = true; });
    }
    return { sizes: size.map(v => Math.round(v * 100) / 100), grow, rounds };
  }
  const FLEX_GROW = { container: 600, items: [{ name: 'A', basis: 100, grow: 1, shrink: 1 }, { name: 'B', basis: 100, grow: 2, shrink: 1 }, { name: 'C', basis: 100, grow: 1, shrink: 1, max: 150 }] };
  const FLEX_SHRINK = { container: 400, items: [{ name: 'A', basis: 300, grow: 0, shrink: 1 }, { name: 'B', basis: 200, grow: 0, shrink: 1 }] };
  function gridTracks(container, tracks, gap = 0) {
    const fixed = tracks.filter(t => typeof t === 'number').reduce((s, v) => s + v, 0), fr = tracks.filter(t => typeof t === 'string').reduce((s, t) => s + parseFloat(t), 0);
    const unit = (container - fixed - gap * (tracks.length - 1)) / fr;
    return { unit, sizes: tracks.map(t => typeof t === 'number' ? t : Math.round(parseFloat(t) * unit * 100) / 100) };
  }

  // --- HTTP caching (RFC 9111 section 4.2) ---
  function cacheAge(h) {
    const apparent = Math.max(0, h.responseTime - h.date), delay = h.responseTime - h.requestTime, corrected = (h.age || 0) + delay, initial = Math.max(apparent, corrected), resident = h.now - h.responseTime;
    return { apparent, delay, corrected, initial, resident, current: initial + resident };
  }
  function freshness(h, shared = false) {
    if (shared && h.sMaxAge != null) return { life: h.sMaxAge, via: 's-maxage' };
    if (h.maxAge != null) return { life: h.maxAge, via: 'max-age' };
    if (h.expires != null) return { life: Math.max(0, h.expires - h.date), via: 'Expires − Date' };
    if (h.lastModified != null) return { life: Math.floor(0.1 * (h.date - h.lastModified)), via: 'heuristic 10% of (Date − Last-Modified)' };
    return { life: 0, via: 'none' };
  }
  const RESP = { requestTime: 1000, date: 1001, responseTime: 1002, age: 100, maxAge: 600, sMaxAge: 3600, now: 1300 };
  function cacheVerdict(h, shared = false) { const a = cacheAge(h), f = freshness(h, shared); return { age: a, fresh: f, isFresh: f.life > a.current, left: f.life - a.current }; }

  // --- CORS ---
  const SAFE_METHODS = ['GET', 'HEAD', 'POST'], SAFE_HEADERS = ['accept', 'accept-language', 'content-language', 'content-type'], SAFE_TYPES = ['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain'];
  function preflight(req) {
    const why = [];
    if (!SAFE_METHODS.includes(req.method)) why.push(`method ${req.method}`);
    Object.keys(req.headers || {}).forEach(k => { const l = k.toLowerCase(); if (!SAFE_HEADERS.includes(l)) why.push(`header ${k}`); else if (l === 'content-type' && !SAFE_TYPES.includes(req.headers[k].split(';')[0].trim().toLowerCase())) why.push(`Content-Type ${req.headers[k]}`); });
    return { needed: why.length > 0, why };
  }
  const CORS_REQS = [
    { name: 'GET /items', method: 'GET', headers: {} },
    { name: 'POST form', method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
    { name: 'POST JSON', method: 'POST', headers: { 'Content-Type': 'application/json' } },
    { name: 'GET + Authorization', method: 'GET', headers: { Authorization: 'Bearer …' } },
    { name: 'DELETE /items/7', method: 'DELETE', headers: {} },
    { name: 'GET + X-Trace-Id', method: 'GET', headers: { 'X-Trace-Id': 'a1' } }
  ];
  function corsAllowed(origin, credentials, acao, acac) { if (acao == null) return false; if (credentials) return acao === origin && acac === 'true'; return acao === '*' || acao === origin; }

  // --- head-of-line blocking ---
  function hol(proto, o = {}) {
    const streams = o.streams || ['css', 'js', 'img'], per = o.per || 4, gap = o.gap ?? 10, base = o.base ?? 40, lost = o.lost ?? 4, rexmit = o.rexmit ?? 120, rtt = o.rtt ?? 80;
    const pk = []; for (let r = 0; r < per; r++) streams.forEach(s => pk.push(s));
    const arr = pk.map((s, k) => base + gap * k + (k === lost ? rexmit : 0)), del = arr.slice();
    if (proto === 'h2') { let m = 0; for (let k = 0; k < del.length; k++) { m = Math.max(m, arr[k]); del[k] = m; } }
    const done = {}; streams.forEach(s => { done[s] = Math.max(...pk.map((x, k) => x === s ? del[k] : -1)); });
    const setup = proto === 'h3' ? rtt : 2 * rtt;
    return { pk, arr, del, done, setup, total: Object.fromEntries(streams.map(s => [s, setup + done[s]])) };
  }

  VCS.web = { VOID, CLOSES_P, tokenize, parseHTML, serialize, countNodes, BROKEN, PATH, LISTENERS, dispatch, loadTimeline, PROG, SRC, eventLoop, framesBlocked, specificity, cmpSpec, CASCADE, cascade, boxWidth, collapse, flex, FLEX_GROW, FLEX_SHRINK, gridTracks, cacheAge, freshness, RESP, cacheVerdict, preflight, CORS_REQS, corsAllowed, hol };
})();
/* ---- Database internals engine (VCS.db): SQL logical evaluation order, GROUP BY / HAVING, window functions (ROW_NUMBER, RANK, DENSE_RANK, running SUM with RANGE peers, LAG, moving AVG over ROWS), three-valued NULL logic, cardinality estimation and System R-style dynamic programming over left-deep join orders, join-algorithm I/O costs, index vs scan crossover, an MVCC transaction scheduler (read uncommitted, read committed, snapshot isolation with first-committer-wins, serializable with rw-antidependency cycle detection), tuple visibility with xmin/xmax, and an LSM tree with memtable flushes, leveled and size-tiered compaction, tombstones and Bloom filters ---- */
(function () {
  const VCS = window.VCS, D = VCS.sd;

  // --- SQL and window functions ---
  const SALES = [
    { id: 1, region: 'North', rep: 'E1', month: 1, amount: 120 }, { id: 2, region: 'North', rep: 'E2', month: 1, amount: 90 },
    { id: 3, region: 'North', rep: 'E1', month: 2, amount: 150 }, { id: 4, region: 'North', rep: 'E3', month: 2, amount: 150 },
    { id: 5, region: 'North', rep: 'E2', month: 3, amount: 60 }, { id: 6, region: 'South', rep: 'E4', month: 1, amount: 200 },
    { id: 7, region: 'South', rep: 'E5', month: 2, amount: 80 }, { id: 8, region: 'South', rep: 'E4', month: 2, amount: 110 },
    { id: 9, region: 'South', rep: 'E6', month: 3, amount: 110 }, { id: 10, region: 'South', rep: 'E5', month: 3, amount: 40 }
  ];
  const ORDER = ['FROM', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT (incl. window functions)', 'DISTINCT', 'ORDER BY', 'LIMIT / OFFSET'];
  function groupBy(rows = SALES, minTotal = 300) {
    const g = {}; rows.filter(r => r.month <= 3).forEach(r => { (g[r.rep] = g[r.rep] || { rep: r.rep, n: 0, total: 0 }); g[r.rep].n++; g[r.rep].total += r.amount; });
    const all = Object.values(g).sort((a, b) => b.total - a.total || (a.rep < b.rep ? -1 : 1));
    return { all, kept: all.filter(x => x.total >= minTotal) };
  }
  function windows(rows = SALES) {
    const out = rows.map(r => Object.assign({}, r)), parts = {};
    out.forEach(r => { (parts[r.region] = parts[r.region] || []).push(r); });
    Object.values(parts).forEach(p => {
      const byAmt = p.slice().sort((a, b) => b.amount - a.amount || a.id - b.id);
      byAmt.forEach((r, i) => { r.row_number = i + 1; r.rank = 1 + byAmt.filter(x => x.amount > r.amount).length; r.dense_rank = 1 + new Set(byAmt.filter(x => x.amount > r.amount).map(x => x.amount)).size; });
      const byMonth = p.slice().sort((a, b) => a.month - b.month || a.id - b.id);
      byMonth.forEach((r, i) => {
        r.running = byMonth.filter(x => x.month <= r.month).reduce((s, x) => s + x.amount, 0);
        r.running_rows = byMonth.slice(0, i + 1).reduce((s, x) => s + x.amount, 0);
        r.lag = i ? byMonth[i - 1].amount : null;
        const w = byMonth.slice(Math.max(0, i - 2), i + 1); r.moving = Math.round(w.reduce((s, x) => s + x.amount, 0) / w.length * 100) / 100;
      });
    });
    return out.sort((a, b) => a.region < b.region ? -1 : a.region > b.region ? 1 : a.month - b.month || a.id - b.id);
  }
  const WINDOW_SQL = ['SELECT id, region, rep, month, amount,', '  ROW_NUMBER() OVER (PARTITION BY region ORDER BY amount DESC, id) AS row_number,', '  RANK()       OVER (PARTITION BY region ORDER BY amount DESC) AS rank,', '  DENSE_RANK() OVER (PARTITION BY region ORDER BY amount DESC) AS dense_rank,', '  SUM(amount)  OVER (PARTITION BY region ORDER BY month) AS running,', '  SUM(amount)  OVER (PARTITION BY region ORDER BY month, id ROWS UNBOUNDED PRECEDING) AS running_rows,', '  LAG(amount)  OVER (PARTITION BY region ORDER BY month, id) AS lag,', '  ROUND(AVG(amount) OVER (PARTITION BY region ORDER BY month, id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS moving', 'FROM sales ORDER BY region, month, id;'];
  const NULLS = [10, null, 30];
  function nullLogic(v = NULLS) {
    const nn = v.filter(x => x !== null);
    return { countStar: v.length, count: nn.length, sum: nn.reduce((a, b) => a + b, 0), avg: nn.reduce((a, b) => a + b, 0) / nn.length, neq10: v.filter(x => x !== null && x !== 10), isNull: v.filter(x => x === null).length, notIn: v.includes(null) ? [] : null };
  }
  const tv = { and: (a, b) => a === false || b === false ? false : a === null || b === null ? null : true, or: (a, b) => a === true || b === true ? true : a === null || b === null ? null : false, not: a => a === null ? null : !a };

  // --- query optimisation ---
  const REL = { C: { name: 'customers', rows: 10000, filter: 0.02, pred: "country = 'LK'" }, O: { name: 'orders', rows: 1000000, filter: 1 }, L: { name: 'line_items', rows: 4000000, filter: 1 }, P: { name: 'products', rows: 50000, filter: 0.1, pred: "category = 'books'" } };
  const JOINS = [['C', 'O', 1 / 10000], ['O', 'L', 1 / 1000000], ['L', 'P', 1 / 50000]];
  const card = (set, pushdown = true, cs = REL.C.filter) => { let c = [...set].reduce((s, r) => s * REL[r].rows * (pushdown ? (r === 'C' ? cs : REL[r].filter) : 1), 1); JOINS.forEach(([a, b, s]) => { if (set.has(a) && set.has(b)) c *= s; }); return Math.round(c); };
  const connected = (set, r) => JOINS.some(([a, b]) => (a === r && set.has(b)) || (b === r && set.has(a)));
  function costOrder(order, pushdown = true, cs = REL.C.filter) {
    const set = new Set([order[0]]), steps = []; let cost = 0;
    for (const r of order.slice(1)) { if (!connected(set, r)) return { cost: Infinity, steps, cross: true }; set.add(r); const c = card(set, pushdown, cs); cost += c; steps.push([[...set].join(''), c]); }
    return { cost, steps, cross: false };
  }
  function dpLeftDeep(pushdown = true, cs = REL.C.filter) {
    const rels = Object.keys(REL), best = new Map(), key = s => [...s].sort().join('');
    rels.forEach(r => best.set(r, { order: [r], cost: 0 }));
    for (let size = 2; size <= rels.length; size++) {
      for (const [k, v] of [...best.entries()].filter(([k]) => k.length === size - 1)) {
        const set = new Set(k.split(''));
        rels.filter(r => !set.has(r) && connected(set, r)).forEach(r => { const ns = new Set([...set, r]), nk = key(ns), c = v.cost + card(ns, pushdown, cs); if (!best.has(nk) || best.get(nk).cost > c) best.set(nk, { order: v.order.concat(r), cost: c }); });
      }
    }
    const all = best.get(key(new Set(rels))); return Object.assign({ table: [...best.entries()].filter(([k]) => k.length > 1).map(([k, v]) => [k, v.order.join('⋈'), v.cost, card(new Set(k.split('')), pushdown, cs)]) }, all);
  }
  const NAIVE = ['O', 'L', 'C', 'P'];
  // index nested loop (3 index levels + 1 data page per outer row) vs Grace hash join of 100 outer pages and 10 000 inner pages
  function planChoice(outerRows, outerPages = 100, innerPages = 10000, probe = 4) { const inl = outerPages + outerRows * probe, hash = 3 * (outerPages + innerPages); return { inl, hash, pick: inl <= hash ? 'index nested loop' : 'hash join' }; }
  function joinCosts(M = 1000, N = 500, B = 102) {
    const bnl = (m, n) => m + Math.ceil(m / (B - 2)) * n;
    return { pnl: M + M * N, bnlRS: bnl(M, N), bnlSR: bnl(N, M), hash: 3 * (M + N), smj: 5 * (M + N) };
  }
  function indexVsScan(rows = 1000000, perPage = 100, height = 3) { const pages = rows / perPage, sels = [0.0001, 0.001, 0.005, 0.01, 0.02, 0.05]; return { pages, rows: sels.map(s => [s, height + Math.round(rows * s), pages]), crossover: (pages - height) / rows }; }

  // --- MVCC and isolation ---
  function runSchedule(level, ops, init) {
    const committed = Object.assign({}, init), versions = Object.fromEntries(Object.entries(init).map(([k, v]) => [k, [{ v, by: 0, at: 0 }]]));
    const T = {}, log = []; let clock = 0;
    const visible = (t, k) => {
      if (T[t].writes[k] !== undefined) return T[t].writes[k];
      if (level === 'RU') { const dirty = Object.values(T).filter(x => x.state === 'active' && x.id !== t && x.writes[k] !== undefined).pop(); if (dirty) return dirty.writes[k]; }
      const asOf = level === 'RC' || level === 'RU' ? clock : T[t].snap;
      const vs = versions[k].filter(x => x.at <= asOf); return vs[vs.length - 1].v;
    };
    for (const op of ops) {
      clock++; const [kind, t] = op;
      if (kind === 'begin') { T[t] = { id: t, snap: clock, writes: {}, reads: new Set(), state: 'active', start: clock }; log.push([t, 'BEGIN', level === 'RC' || level === 'RU' ? '' : `snapshot @${clock}`]); continue; }
      const x = T[t]; if (!x || x.state !== 'active') continue;
      if (kind === 'r') { const v = op[2].map(k => { x.reads.add(k); return visible(t, k); }); x.last = v; log.push([t, `read ${op[2].join(', ')}`, v.map(a => a === null ? 'NULL' : a).join(', ')]); }
      else if (kind === 'w') { const v = op[3](x.last, x); x.writes[op[2]] = v; log.push([t, `write ${op[2]} = ${v}`, 'uncommitted']); }
      else if (kind === 'abort') { x.state = 'aborted'; log.push([t, 'ROLLBACK', '']); }
      else if (kind === 'commit') {
        let fail = null;
        if (level === 'SI' || level === 'SER') {
          for (const k of Object.keys(x.writes)) if (versions[k].some(v => v.at > x.snap && v.by !== t)) fail = `write–write conflict on ${k} (first committer wins)`;
          if (!fail && level === 'SER') {
            const others = Object.values(T).filter(o => o.id !== t && o.state === 'committed' && o.end > x.snap);
            for (const o of others) { const rwOut = [...x.reads].some(k => o.writes[k] !== undefined), rwIn = [...o.reads].some(k => x.writes[k] !== undefined); if (rwOut && rwIn) fail = `rw-antidependency cycle with ${o.id} (write skew)`; }
          }
        }
        if (fail) { x.state = 'aborted'; log.push([t, 'COMMIT → ABORT', fail]); continue; }
        Object.entries(x.writes).forEach(([k, v]) => { versions[k].push({ v, by: t, at: clock }); committed[k] = v; });
        x.state = 'committed'; x.end = clock; log.push([t, 'COMMIT', Object.keys(x.writes).length ? 'new versions visible' : '']);
      }
    }
    return { log, final: committed, states: Object.fromEntries(Object.values(T).map(x => [x.id, x.state])), versions };
  }
  const SCEN = {
    dirty: { title: 'Dirty read', init: { x: 100 }, ops: [['begin', 'T1'], ['begin', 'T2'], ['w', 'T1', 'x', () => 50], ['r', 'T2', ['x']], ['abort', 'T1'], ['commit', 'T2']] },
    nonrep: { title: 'Non-repeatable read', init: { x: 100 }, ops: [['begin', 'T1'], ['r', 'T1', ['x']], ['begin', 'T2'], ['w', 'T2', 'x', () => 80], ['commit', 'T2'], ['r', 'T1', ['x']], ['commit', 'T1']] },
    lost: { title: 'Lost update', init: { x: 100 }, ops: [['begin', 'T1'], ['begin', 'T2'], ['r', 'T1', ['x']], ['r', 'T2', ['x']], ['w', 'T1', 'x', l => l[0] + 10], ['w', 'T2', 'x', l => l[0] + 20], ['commit', 'T1'], ['commit', 'T2']] },
    skew: { title: 'Write skew', init: { d1: 1, d2: 1 }, ops: [['begin', 'T1'], ['begin', 'T2'], ['r', 'T1', ['d1', 'd2']], ['r', 'T2', ['d1', 'd2']], ['w', 'T1', 'd1', l => l[0] + l[1] >= 2 ? 0 : 1], ['w', 'T2', 'd2', l => l[0] + l[1] >= 2 ? 0 : 1], ['commit', 'T1'], ['commit', 'T2']] }
  };
  const LEVELS = ['RU', 'RC', 'SI', 'SER'];
  function anomalyMatrix() {
    const res = {};
    LEVELS.forEach(L => {
      const d = runSchedule(L, SCEN.dirty.ops, SCEN.dirty.init), n = runSchedule(L, SCEN.nonrep.ops, SCEN.nonrep.init), lu = runSchedule(L, SCEN.lost.ops, SCEN.lost.init), ws = runSchedule(L, SCEN.skew.ops, SCEN.skew.init);
      const reads = r => r.log.filter(e => /^read/.test(e[1])).map(e => e[2]);
      res[L] = { dirty: reads(d)[0] === '50', nonrep: new Set(reads(n)).size > 1, lost: lu.final.x === 120 && lu.states.T2 === 'committed', skew: ws.final.d1 + ws.final.d2 === 0, finals: { lost: lu.final.x, skew: ws.final.d1 + ws.final.d2 } };
    });
    return res;
  }
  function visibleVersion(versions, snap) {
    // snap: { xmax: first unassigned txid, active: [txids in progress], committed: Set }
    const ok = x => x != null && x < snap.xmax && !snap.active.includes(x) && snap.committed.includes(x);
    return versions.find(v => ok(v.xmin) && !(v.xmax != null && ok(v.xmax))) || null;
  }
  const TUPLES = [{ val: 100, xmin: 90, xmax: 105 }, { val: 80, xmin: 105, xmax: null }];

  // --- LSM tree ---
  function bloom(keys, bitsPerKey = 10) {
    const m = Math.max(8, keys.length * bitsPerKey), k = Math.max(1, Math.round(bitsPerKey * Math.LN2)), bits = new Uint8Array(m);
    const pos = s => { const a = D.h32('a:' + s), b = D.h32('b:' + s) | 1; return Array.from({ length: k }, (_, i) => ((a + i * b) >>> 0) % m); };
    keys.forEach(s => pos(s).forEach(p => { bits[p] = 1; }));
    return { m, k, has: s => pos(s).every(p => bits[p]) };
  }
  function lsm(ops, o = {}) {
    const mem = new Map(), memCap = o.memCap || 4, l0Max = o.l0Max || 2, caps = o.caps || [16, 64, 1e9], strategy = o.strategy || 'leveled', tierN = o.tierN || 4;
    const L0 = [], levels = caps.map(() => []), tiers = [], events = []; let userBytes = 0, written = 0;
    const mkRun = entries => { const run = entries.slice().sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); return { entries: run, bloom: bloom(run.map(e => e[0])) }; };
    const merge = (runsNewestFirst, dropTomb) => { const m = new Map(); runsNewestFirst.forEach(r => r.entries.forEach(([k, v]) => { if (!m.has(k)) m.set(k, v); })); const out = [...m.entries()].filter(([, v]) => !(dropTomb && v === null)); return mkRun(out); };
    const lastNonEmpty = () => { for (let i = levels.length - 1; i >= 0; i--) if (levels[i].length) return i; return -1; };
    function flush() {
      if (!mem.size) return; const run = mkRun([...mem.entries()]); mem.clear(); written += run.entries.length; events.push(['flush', run.entries.length]);
      if (strategy === 'leveled') {
        L0.unshift(run);
        if (L0.length > l0Max) { const tgt = levels[0][0]; const out = merge(L0.concat(tgt ? [tgt] : []), lastNonEmpty() <= 0); L0.length = 0; levels[0] = [out]; written += out.entries.length; events.push(['L0→L1', out.entries.length]); cascade(0); }
      } else {
        tiers.unshift(run);
        for (;;) { const groups = {}; tiers.forEach((r, i) => { const t = Math.floor(Math.log(Math.max(1, r.entries.length) / memCap) / Math.log(tierN) + 1e-9); (groups[t] = groups[t] || []).push(i); }); const full = Object.entries(groups).find(([, g]) => g.length >= tierN); if (!full) break; const idx = full[1], runs = idx.map(i => tiers[i]), out = merge(runs, idx.length === tiers.length); for (let j = idx.length - 1; j >= 0; j--) tiers.splice(idx[j], 1); tiers.splice(idx[0], 0, out); written += out.entries.length; events.push([`tier ${full[0]} merge`, out.entries.length]); }
      }
    }
    function cascade(i) { if (i + 1 >= levels.length) return; const cur = levels[i][0]; if (!cur || cur.entries.length <= caps[i]) return; const nxt = levels[i + 1][0]; const out = merge([cur].concat(nxt ? [nxt] : []), lastNonEmpty() <= i + 1); levels[i] = []; levels[i + 1] = [out]; written += out.entries.length; events.push([`L${i + 1}→L${i + 2}`, out.entries.length]); cascade(i + 1); }
    function get(k, useBloom = true) {
      let probes = 0, bloomSkips = 0;
      if (mem.has(k)) return { v: mem.get(k), probes, bloomSkips, where: 'memtable' };
      const runs = strategy === 'leveled' ? L0.map((r, i) => [r, `L0 run ${i + 1}`]).concat(levels.map((l, i) => l[0] ? [l[0], `L${i + 1}`] : null).filter(Boolean)) : tiers.map((r, i) => [r, `tier run ${i + 1}`]);
      for (const [r, name] of runs) { if (useBloom && !r.bloom.has(k)) { bloomSkips++; continue; } probes++; const e = r.entries.find(x => x[0] === k); if (e) return { v: e[1], probes, bloomSkips, where: name }; }
      return { v: undefined, probes, bloomSkips, where: 'not found' };
    }
    ops.forEach(([op, k, v]) => { userBytes++; mem.set(k, op === 'del' ? null : v); if (mem.size >= memCap) flush(); });
    return { get, mem, L0, levels, tiers, events, userBytes, written, wa: written / userBytes, flushNow: flush };
  }
  function lsmWorkload(n = 96, seed = 21) {
    const R = D.rng(seed), ops = [];
    for (let i = 0; i < n; i++) { const k = 'k' + String(Math.floor(R() * 24)).padStart(2, '0'); if (R() < 0.12) ops.push(['del', k]); else ops.push(['put', k, i]); }
    return ops;
  }

  VCS.db = { SALES, ORDER, groupBy, windows, WINDOW_SQL, NULLS, nullLogic, tv, REL, JOINS, card, costOrder, dpLeftDeep, NAIVE, planChoice, joinCosts, indexVsScan, runSchedule, SCEN, LEVELS, anomalyMatrix, visibleVersion, TUPLES, bloom, lsm, lsmWorkload };
})();
/* ---- Operating-system internals engine (VCS.osk): process states, a fork() interpreter with C short-circuit && / || semantics, copy-on-write isolation vs shared threads, context-switch overhead, zombie and orphan lifecycles; disk-arm scheduling (FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK) and access time; a small inode file system with direct and indirect blocks, path resolution counting block reads, hard and symbolic links, and a write-ahead journal with crash recovery ---- */
(function () {
  const VCS = window.VCS;

  // --- processes and threads ---
  const STATES = ['new', 'ready', 'running', 'waiting', 'terminated'];
  const TRANS = [['new', 'ready', 'admitted'], ['ready', 'running', 'scheduler dispatch'], ['running', 'ready', 'interrupt / time slice over'], ['running', 'waiting', 'I/O or event wait'], ['waiting', 'ready', 'I/O or event done'], ['running', 'terminated', 'exit()']];
  const LIFE = [['P', 'new'], ['P', 'ready'], ['P', 'running'], ['P', 'waiting'], ['P', 'ready'], ['P', 'running'], ['P', 'ready'], ['P', 'running'], ['P', 'terminated']];
  const legal = (a, b) => TRANS.some(t => t[0] === a && t[1] === b);
  // statements: 'fork' or an expression tree {op:'&&'|'||', a, b} with leaves 'fork'
  const parseExpr = s => {
    const toks = s.replace(/;/g, '').match(/fork\(\)|&&|\|\||\(|\)/g) || []; let i = 0;
    const prim = () => { const t = toks[i++]; if (t === '(') { const e = or(); i++; return e; } return 'fork'; };
    const and = () => { let e = prim(); while (toks[i] === '&&') { i++; e = { op: '&&', a: e, b: prim() }; } return e; };
    const or = () => { let e = and(); while (toks[i] === '||') { i++; e = { op: '||', a: e, b: and() }; } return e; };
    return or();
  };
  function runForks(program) {
    const stmts = program.split(';').map(s => s.trim()).filter(Boolean).map(parseExpr);
    let next = 1; const procs = [{ pid: next++, parent: null, born: 'start' }], tree = [];
    function evalE(e, pid, emit) { // returns list of [pid, value]
      if (e === 'fork') { const child = next++; procs.push({ pid: child, parent: pid }); tree.push([pid, child]); emit(child); return [[pid, true], [child, false]]; }
      const out = [];
      for (const [p, v] of evalE(e.a, pid, emit)) {
        if (e.op === '&&' ? !v : v) out.push([p, v]); else out.push(...evalE(e.b, p, emit));
      }
      return out;
    }
    let alive = [1];
    const perStmt = [];
    for (const st of stmts) { const nxt = []; for (const p of alive) { const created = []; evalE(st, p, c => created.push(c)).forEach(([q]) => nxt.push(q)); } alive = [...new Set(nxt)]; perStmt.push(alive.length); }
    return { total: procs.length, perStmt, tree, procs };
  }
  function cowDemo() { return { fork: { parent: 5, child: 6 }, thread: { main: 6, worker: 6 } }; }
  const utilisation = (q, s) => q / (q + s);
  const LIFECYCLE = {
    zombie: [['0', 'parent forks child'], ['10', 'child exits → becomes a zombie (entry kept for its exit status)'], ['40', 'parent calls wait() → status collected, entry removed']],
    orphan: [['0', 'parent forks child'], ['15', 'parent exits first → child is an orphan'], ['15', 'child is re-parented to init (PID 1) or a subreaper'], ['60', 'child exits; init reaps it']]
  };

  // --- disk scheduling ---
  const DISK = { reqs: [98, 183, 37, 122, 14, 124, 65, 67], head: 53, max: 199 };
  function diskSchedule(alg, reqs = DISK.reqs, head = DISK.head, dir = 'down', max = DISK.max) {
    let pos = head, order = [], path = [head], total = 0, left = reqs.slice(), jumpAt = -1;
    const go = x => { total += Math.abs(x - pos); pos = x; path.push(x); };
    const isLo = r => dir === 'down' ? r <= head : r < head, lo = left.filter(isLo).sort((a, b) => b - a), hi = left.filter(r => !isLo(r)).sort((a, b) => a - b);
    if (alg === 'FCFS') left.forEach(r => { go(r); order.push(r); });
    else if (alg === 'SSTF') { while (left.length) { let bi = 0; left.forEach((r, i) => { if (Math.abs(r - pos) < Math.abs(left[bi] - pos)) bi = i; }); const r = left.splice(bi, 1)[0]; go(r); order.push(r); } }
    else {
      const first = dir === 'down' ? lo : hi, second = dir === 'down' ? hi : lo, edge = dir === 'down' ? 0 : max, far = dir === 'down' ? max : 0;
      first.forEach(r => { go(r); order.push(r); });
      if (alg === 'SCAN') { if (second.length) { if (pos !== edge) go(edge); second.forEach(r => { go(r); order.push(r); }); } }
      else if (alg === 'LOOK') second.forEach(r => { go(r); order.push(r); });
      else if (alg === 'C-SCAN') { if (second.length) { if (pos !== edge) go(edge); go(far); jumpAt = path.length - 1; const s2 = second.slice().reverse(); s2.forEach(r => { go(r); order.push(r); }); } }
      else if (alg === 'C-LOOK') { const s2 = second.slice().reverse(); if (s2.length) jumpAt = path.length; s2.forEach(r => { go(r); order.push(r); }); }
    }
    return { alg, order, path, total, jumpAt };
  }
  const ALGS = ['FCFS', 'SSTF', 'SCAN', 'C-SCAN', 'LOOK', 'C-LOOK'];
  function accessTime(seekMs = 4, rpm = 7200, kb = 4, mbps = 200) { const rot = 60000 / rpm / 2, xfer = kb / 1024 / mbps * 1000; return { rot, xfer, total: seekMs + rot + xfer }; }

  // --- inode file system ---
  function blockMap(blockSize = 4096, ptr = 4, direct = 12) {
    const n = blockSize / ptr, cap = [direct, n, n * n, n * n * n];
    const maxBlocks = cap.reduce((a, b) => a + b, 0);
    const where = off => { let b = Math.floor(off / blockSize); if (b < direct) return { level: 'direct', reads: 1, block: b }; b -= direct; if (b < n) return { level: 'single indirect', reads: 2, block: b }; b -= n; if (b < n * n) return { level: 'double indirect', reads: 3, block: b }; b -= n * n; return { level: 'triple indirect', reads: 4, block: b }; };
    return { n, cap, maxBlocks, maxBytes: maxBlocks * blockSize, where };
  }
  function makeFS() {
    const inodes = new Map(); let nextIno = 2, reads = 0;
    const mk = (type, data) => { const ino = nextIno++; inodes.set(ino, { ino, type, links: 0, data }); return ino; };
    const root = mk('dir', new Map()); inodes.get(root).links = 2;
    const split = p => p.split('/').filter(Boolean);
    function lookup(path, follow = true, depth = 0) {
      if (depth > 8) return { err: 'ELOOP' };
      let cur = root, trail = [['/', root]]; reads = 1; const parts = split(path);
      for (let i = 0; i < parts.length; i++) {
        const node = inodes.get(cur); if (node.type !== 'dir') return { err: 'ENOTDIR' };
        reads++; const nx = node.data.get(parts[i]); if (nx == null) return { err: 'ENOENT', reads };
        reads++; const n2 = inodes.get(nx);
        if (n2.type === 'symlink' && (follow || i < parts.length - 1)) { const tgt = n2.data + (i < parts.length - 1 ? '/' + parts.slice(i + 1).join('/') : ''); const r = lookup(tgt.startsWith('/') ? tgt : '/' + parts.slice(0, i).concat(tgt).join('/'), follow, depth + 1); if (r.reads) r.reads += reads; return r; }
        cur = nx; trail.push([parts[i], nx]);
      }
      return { ino: cur, reads, trail };
    }
    const parentOf = path => { const ps = split(path); const name = ps.pop(); const r = lookup('/' + ps.join('/')); return { dir: r.ino, name, err: r.err }; };
    function create(path, type, data) { const p = parentOf(path); if (p.err) return p.err; const d = inodes.get(p.dir).data; if (d.has(p.name)) return 'EEXIST'; const ino = mk(type, type === 'dir' ? new Map() : data); d.set(p.name, ino); inodes.get(ino).links = type === 'dir' ? 2 : 1; if (type === 'dir') inodes.get(p.dir).links++; return ino; }
    function link(existing, path) { const r = lookup(existing, false); if (r.err) return r.err; if (inodes.get(r.ino).type === 'dir') return 'EPERM'; const p = parentOf(path); if (p.err) return p.err; const d = inodes.get(p.dir).data; if (d.has(p.name)) return 'EEXIST'; d.set(p.name, r.ino); inodes.get(r.ino).links++; return r.ino; }
    function unlink(path) { const p = parentOf(path); if (p.err) return p.err; const d = inodes.get(p.dir).data, ino = d.get(p.name); if (ino == null) return 'ENOENT'; const n = inodes.get(ino); if (n.type === 'dir') return 'EISDIR'; d.delete(p.name); n.links--; if (n.links === 0) inodes.delete(ino); return 0; }
    function read(path) { const r = lookup(path); if (r.err) return r.err; const n = inodes.get(r.ino); return n.type === 'file' ? n.data : n.type; }
    function write(path, data) { const r = lookup(path); if (r.err) return r.err; inodes.get(r.ino).data = data; return 0; }
    function stat(path, follow = true) { const r = lookup(path, follow); if (r.err) return r.err; const n = inodes.get(r.ino); return { ino: n.ino, type: n.type, links: n.links }; }
    return { inodes, root, lookup, create, link, unlink, read, write, stat, mkdir: p => create(p, 'dir'), touch: (p, d = '') => create(p, 'file', d), symlink: (tgt, p) => create(p, 'symlink', tgt) };
  }
  function demoFS() {
    const fs = makeFS(); fs.mkdir('/home'); fs.mkdir('/home/u'); fs.touch('/home/u/notes.txt', 'draft v1'); fs.mkdir('/tmp');
    const steps = [];
    const lk = fs.lookup('/home/u/notes.txt'); steps.push(['lookup /home/u/notes.txt', `${lk.reads} block reads`]);
    fs.link('/home/u/notes.txt', '/tmp/hard'); steps.push(['ln /home/u/notes.txt /tmp/hard', `link count ${fs.stat('/tmp/hard').links}, same inode ${fs.stat('/tmp/hard').ino}`]);
    fs.symlink('/home/u/notes.txt', '/tmp/soft'); steps.push(['ln -s /home/u/notes.txt /tmp/soft', `new inode ${fs.stat('/tmp/soft', false).ino} of type symlink`]);
    fs.unlink('/home/u/notes.txt'); steps.push(['rm /home/u/notes.txt', `hard → "${fs.read('/tmp/hard')}", soft → ${fs.read('/tmp/soft')}`]);
    return { fs, steps, lookupReads: lk.reads, hard: fs.read('/tmp/hard'), soft: fs.read('/tmp/soft'), links: fs.stat('/tmp/hard').links };
  }
  // --- journaling: append a transaction of block writes, commit, checkpoint; recover after a crash at any step ---
  function journalRun(crashAfter, mode = 'journal', txn = [['bitmap', 'used'], ['inode', 'size 8K'], ['data', 'new bytes']]) {
    const disk = { bitmap: 'free', inode: 'size 4K', data: 'old bytes' }, journal = [], steps = [];
    const plan = mode === 'journal' ? txn.map(([b, v]) => ['jwrite', b, v]).concat([['jcommit'], ...txn.map(([b, v]) => ['ckpt', b, v]), ['jfree']]) : txn.map(([b, v]) => ['write', b, v]);
    for (let i = 0; i < plan.length && i < crashAfter; i++) { const [op, b, v] = plan[i]; steps.push(plan[i]); if (op === 'jwrite') journal.push([b, v]); else if (op === 'jcommit') journal.push(['COMMIT']); else if (op === 'ckpt' || op === 'write') disk[b] = v; else if (op === 'jfree') journal.length = 0; }
    const committed = journal.some(e => e[0] === 'COMMIT');
    if (mode === 'journal' && committed) journal.filter(e => e[0] !== 'COMMIT').forEach(([b, v]) => { disk[b] = v; });
    const allNew = txn.every(([b, v]) => disk[b] === v), allOld = disk.bitmap === 'free' && disk.inode === 'size 4K' && disk.data === 'old bytes';
    return { plan, steps, disk, committed, consistent: allNew || allOld, state: allNew ? 'new' : allOld ? 'old' : 'MIXED' };
  }

  VCS.osk = { STATES, TRANS, LIFE, legal, parseExpr, runForks, cowDemo, utilisation, LIFECYCLE, DISK, diskSchedule, ALGS, accessTime, blockMap, makeFS, demoFS, journalRun };
})();
/* ---- Transport and LAN protocols engine (VCS.tnet): TCP connection simulator (three-way handshake, byte sequence and acknowledgement numbers, receiver window, loss and retransmission, four-way close, TIME_WAIT, both endpoints' state machines), UDP datagrams with loss and reordering, the Internet checksum (RFC 1071) over a UDP pseudo-header, window-limited throughput; DHCP DORA with lease timers, ARP resolution with a cache, and NAT/PAT translation with inbound matching ---- */
(function () {
  const VCS = window.VCS;

  // --- Internet checksum (RFC 1071): ones'-complement sum of 16-bit words ---
  function inetSum(words) { let s = 0; for (const w of words) { s += w; s = (s & 0xffff) + (s >>> 16); } return s; }
  const checksum = words => (~inetSum(words)) & 0xffff;
  const ip2w = ip => { const b = ip.split('.').map(Number); return [(b[0] << 8) | b[1], (b[2] << 8) | b[3]]; };
  const bytes2w = bs => { const w = []; for (let i = 0; i < bs.length; i += 2) w.push((bs[i] << 8) | (i + 1 < bs.length ? bs[i + 1] : 0)); return w; };
  function udpChecksum(src, dst, sport, dport, payload) {
    const data = [...payload].map(c => c.charCodeAt(0)), len = 8 + data.length;
    const words = [...ip2w(src), ...ip2w(dst), 17, len, sport, dport, len, 0, ...bytes2w(data)];
    const c = checksum(words); return { len, words, sum: inetSum(words), checksum: c === 0 ? 0xffff : c };
  }
  const UDP_EX = { src: '192.168.1.10', dst: '198.51.100.7', sport: 51000, dport: 53, payload: 'Hi!' };

  // --- TCP connection ---
  const TCP_HDR = 20, UDP_HDR = 8;
  function tcpRun(o = {}) {
    const isnC = o.isnC ?? 1000, isnS = o.isnS ?? 5000, mss = o.mss ?? 500, data = o.bytes ?? 1500, rwnd = o.rwnd ?? 1000, lose = new Set(o.lose || []);
    const ev = [], st = { C: 'CLOSED', S: 'LISTEN' }, set = (h, s) => { st[h] = s; };
    const send = (from, flags, seq, ack, len = 0, note = '', lost = false) => { ev.push({ from, to: from === 'C' ? 'S' : 'C', flags, seq, ack, len, note, lost, sC: st.C, sS: st.S }); };
    set('C', 'SYN_SENT'); send('C', 'SYN', isnC, null, 0, 'client picks ISN');
    set('S', 'SYN_RCVD'); send('S', 'SYN+ACK', isnS, isnC + 1, 0, 'SYN consumes one sequence number');
    set('C', 'ESTABLISHED'); send('C', 'ACK', isnC + 1, isnS + 1, 0, 'handshake done'); set('S', 'ESTABLISHED'); ev[ev.length - 1].sS = 'ESTABLISHED';
    const base = isnC + 1, end = isnC + 1 + data, segs = [];
    for (let x = base; x < end; x += mss) segs.push([x, Math.min(mss, end - x)]);
    const got = new Set(); let rcvNext = base, i = 0, seg = 0, retx = 0;
    const xmit = (x, l, note = '') => { seg++; const lost = lose.has(seg); send('C', 'ACK+data', x, isnS + 1, l, lost ? 'lost in the network' : note, lost); if (!lost) got.add(x); };
    const ackNow = () => { const before = rcvNext; while (got.has(rcvNext)) rcvNext += segs.find(z => z[0] === rcvNext)[1]; send('S', 'ACK', isnS + 1, rcvNext, 0, rcvNext > before ? `cumulative ACK, window ${rwnd}` : 'duplicate ACK: still waiting'); };
    while (rcvNext < end) {
      let sent = 0; while (i < segs.length && segs[i][0] + segs[i][1] - rcvNext <= rwnd) { xmit(...segs[i++]); sent++; }
      if (sent) ackNow();
      if (rcvNext < end && !got.has(rcvNext) && segs.findIndex(q => q[0] === rcvNext) < i) { ev[ev.length - 1].note += ` → no ACK beyond ${rcvNext}, timer expires`; const z = segs.find(q => q[0] === rcvNext); retx++; xmit(z[0], z[1], 'retransmission'); ackNow(); }
    }
    const finSeq = end;
    set('C', 'FIN_WAIT_1'); send('C', 'FIN+ACK', finSeq, isnS + 1, 0, 'client closes');
    set('S', 'CLOSE_WAIT'); send('S', 'ACK', isnS + 1, finSeq + 1, 0, 'FIN consumes one sequence number'); set('C', 'FIN_WAIT_2'); ev[ev.length - 1].sC = 'FIN_WAIT_2';
    set('S', 'LAST_ACK'); send('S', 'FIN+ACK', isnS + 1, finSeq + 1, 0, 'server closes');
    set('C', 'TIME_WAIT'); send('C', 'ACK', finSeq + 1, isnS + 2, 0, 'client waits 2 × MSL'); set('S', 'CLOSED'); ev[ev.length - 1].sS = 'CLOSED';
    return { ev, segs, retx, finalAck: rcvNext, end, isnC, isnS, states: { C: st.C, S: 'CLOSED' } };
  }
  const throughput = (rwndBytes, rttMs) => rwndBytes * 8 / (rttMs / 1000);
  const bdp = (mbps, rttMs) => mbps * 1e6 / 8 * rttMs / 1000;
  function udpRun(n = 6, seed = 4, lossP = 0.2) {
    const R = VCS.sd.rng(seed), sent = Array.from({ length: n }, (_, k) => k + 1), arrivals = [];
    sent.forEach(k => { if (R() >= lossP) arrivals.push([k, 10 + k * 5 + Math.floor(R() * 12)]); });
    arrivals.sort((a, b) => a[1] - b[1]);
    return { sent, got: arrivals.map(a => a[0]), lost: sent.filter(k => !arrivals.some(a => a[0] === k)) };
  }

  // --- LAN: DHCP, ARP, NAT ---
  const LAN = { hostMac: 'aa:aa:aa:00:00:10', gwMac: 'aa:aa:aa:00:00:01', gwIp: '192.168.1.1', pool: ['192.168.1.100', '192.168.1.101', '192.168.1.102'], publicIp: '203.0.113.5', lease: 86400, dns: '192.168.1.1', mask: '255.255.255.0' };
  function dhcpRun(lease = LAN.lease) {
    const ip = LAN.pool[0], m = [
      ['DISCOVER', 'client → broadcast', '0.0.0.0:68 → 255.255.255.255:67', 'any DHCP server out there?'],
      ['OFFER', 'server → client', `${LAN.gwIp}:67 → ${ip}:68 (or broadcast)`, `offer ${ip}/24, gateway ${LAN.gwIp}, lease ${lease} s`],
      ['REQUEST', 'client → broadcast', '0.0.0.0:68 → 255.255.255.255:67', `I accept ${ip} from ${LAN.gwIp}`],
      ['ACK', 'server → client', `${LAN.gwIp}:67 → ${ip}:68`, 'lease confirmed']];
    return { ip, msgs: m, t1: lease * 0.5, t2: lease * 0.875, lease };
  }
  function arpRun(cache = new Map()) {
    const steps = [];
    const resolve = ip => { if (cache.has(ip)) { steps.push(['cache hit', ip, cache.get(ip)]); return cache.get(ip); } steps.push(['ARP request (broadcast ff:ff:ff:ff:ff:ff)', ip, `who has ${ip}? tell ${LAN.pool[0]}`]); const mac = ip === LAN.gwIp ? LAN.gwMac : null; if (mac) { steps.push(['ARP reply (unicast)', ip, `${ip} is at ${mac}`]); cache.set(ip, mac); } return mac; };
    resolve(LAN.gwIp); resolve(LAN.gwIp);
    return { steps, cache };
  }
  function nat(o = {}) {
    const pub = o.publicIp || LAN.publicIp, first = o.firstPort || 40000, table = new Map(), rev = new Map(), log = []; let nextPort = first;
    const out = (src, sport, dst, dport, proto = 'TCP') => { const k = `${proto} ${src}:${sport}`; let p = table.get(k); if (!p) { p = nextPort++; table.set(k, p); rev.set(`${proto} ${p}`, [src, sport]); log.push(['new mapping', `${src}:${sport} → ${pub}:${p}`, `${dst}:${dport}`]); } else log.push(['reuse mapping', `${src}:${sport} → ${pub}:${p}`, `${dst}:${dport}`]); return { src: pub, sport: p, dst, dport }; };
    const inn = (src, sport, dport, proto = 'TCP') => { const m = rev.get(`${proto} ${dport}`); if (!m) { log.push(['inbound dropped (no mapping)', `${src}:${sport} → ${pub}:${dport}`, '']); return null; } log.push(['inbound translated', `${src}:${sport} → ${pub}:${dport}`, `→ ${m[0]}:${m[1]}`]); return { dst: m[0], dport: m[1] }; };
    return { out, inn, table, rev, log, pub };
  }
  const FLOWS = [['192.168.1.100', 51000, '198.51.100.7', 443], ['192.168.1.101', 51000, '198.51.100.7', 443], ['192.168.1.100', 51001, '203.0.113.80', 80], ['192.168.1.100', 51000, '198.51.100.7', 443]];
  function natDemo() {
    const N = nat(); const outs = FLOWS.map(f => N.out(...f));
    const back = N.inn('198.51.100.7', 443, outs[1].sport), stray = N.inn('192.0.2.66', 5555, 41234);
    return { N, outs, back, stray };
  }

  VCS.tnet = { inetSum, checksum, ip2w, bytes2w, udpChecksum, UDP_EX, TCP_HDR, UDP_HDR, tcpRun, throughput, bdp, udpRun, LAN, dhcpRun, arpRun, nat, FLOWS, natDemo };
})();
/* ---- Search and constraints engine (VCS.srch): game-tree minimax and alpha-beta with a step trace, move ordering and the Knuth–Moore best case, exact tic-tac-toe solving, expectimax and UCB1; CSP backtracking with MRV, degree and LCV heuristics, forward checking, MAC and AC-3; 8-queens local search (steepest-ascent hill climbing, sideways moves, random restarts, simulated annealing) and a genetic algorithm ---- */
(function () {
  const VCS = window.VCS;
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // --- Game trees: a node is a number (leaf utility for MAX) or an array of children ---
  const LEAVES = [2, 6, 4, 2, 6, 8, 3, 8, 4, 2, 8, 4, 1, 7, 6, 8, 9, 2, 6, 5, 2, 1, 7, 7, 3, 3, 4];
  function build(leaves, b) { let lvl = leaves.slice(); while (lvl.length > 1) { const up = []; for (let i = 0; i < lvl.length; i += b) up.push(lvl.slice(i, i + b)); lvl = up; } return lvl[0]; }
  const TREE = build(LEAVES, 3);
  function minimax(n, max = true) { if (typeof n === 'number') return n; const v = n.map(c => minimax(c, !max)); return max ? Math.max(...v) : Math.min(...v); }
  // alpha-beta with a log of every visit; path = list of child indexes from the root
  function alphabeta(root, max = true) {
    const log = [], pruned = []; let leaves = 0;
    function ab(n, path, a, b, mx) {
      if (typeof n === 'number') { leaves++; log.push({ type: 'leaf', path, v: n, a, b }); return n; }
      let v = mx ? -Infinity : Infinity;
      for (let i = 0; i < n.length; i++) {
        const cv = ab(n[i], path.concat(i), a, b, !mx);
        if (mx) { v = Math.max(v, cv); a = Math.max(a, v); } else { v = Math.min(v, cv); b = Math.min(b, v); }
        if (a >= b) { for (let j = i + 1; j < n.length; j++) pruned.push(path.concat(j)); log.push({ type: 'cut', path, v, a, b, cut: n.length - 1 - i }); break; }
      }
      log.push({ type: 'value', path, v, a, b }); return v;
    }
    const value = ab(root, [], -Infinity, Infinity, max);
    return { value, leaves, log, pruned };
  }
  // reorder children best-first (or worst-first) by their true minimax value
  function order(n, mode = 'best', max = true) {
    if (typeof n === 'number') return n;
    const kids = n.map(c => order(c, mode, !max)), val = kids.map(c => minimax(c, !max)), idx = kids.map((_, i) => i);
    const best = (i, j) => max ? val[j] - val[i] : val[i] - val[j];
    idx.sort((i, j) => mode === 'best' ? best(i, j) : -best(i, j) || 0);
    return idx.map(i => kids[i]);
  }
  const knuthMoore = (b, d) => Math.pow(b, Math.ceil(d / 2)) + Math.pow(b, Math.floor(d / 2)) - 1;
  function randomTree(R, b, d, lo = 0, hi = 20) { return d === 0 ? lo + Math.floor(R() * (hi - lo + 1)) : Array.from({ length: b }, () => randomTree(R, b, d - 1, lo, hi)); }

  // --- Tic-tac-toe solved exactly: X = +1, O = −1 ---
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const winner = b => { for (const [p, q, r] of LINES) if (b[p] && b[p] === b[q] && b[p] === b[r]) return b[p]; return 0; };
  function tttCount() { // games (leaves), nodes (all positions in the full tree incl. root) and outcome counts
    const b = Array(9).fill(0); let games = 0, nodes = 0; const out = { X: 0, O: 0, draw: 0 };
    (function go(turn, k) { nodes++; const w = winner(b); if (w || k === 9) { games++; out[w === 1 ? 'X' : w === -1 ? 'O' : 'draw']++; return; } for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = turn; go(-turn, k + 1); b[i] = 0; } })(1, 0);
    return { games, nodes, out };
  }
  function tttSolve(prune) { // value of the empty board and nodes visited by minimax or alpha-beta
    const b = Array(9).fill(0); let nodes = 0;
    function go(turn, k, a, be) { nodes++; const w = winner(b); if (w) return w; if (k === 9) return 0;
      let v = turn === 1 ? -2 : 2;
      for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = turn; const c = go(-turn, k + 1, a, be); b[i] = 0;
        if (turn === 1) { v = Math.max(v, c); a = Math.max(a, v); } else { v = Math.min(v, c); be = Math.min(be, v); }
        if (prune && a >= be) break; }
      return v; }
    const value = go(1, 0, -2, 2); return { value, nodes };
  }
  function tttBest(board, turn) { // best move for `turn` on a board (array of 9 in {1,−1,0}) with its value
    const b = board.slice(); let best = null, bv = turn === 1 ? -2 : 2;
    const go = (t, a, be) => { const w = winner(b); if (w) return w; if (!b.includes(0)) return 0; let v = t === 1 ? -2 : 2; for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = t; const c = go(-t, a, be); b[i] = 0; if (t === 1) { v = Math.max(v, c); a = Math.max(a, v); } else { v = Math.min(v, c); be = Math.min(be, v); } if (a >= be) break; } return v; };
    for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = turn; const v = go(-turn, -2, 2); b[i] = 0; if (turn === 1 ? v > bv : v < bv) { bv = v; best = i; } }
    return { move: best, value: bv };
  }
  // expectimax: {max:[...]}, {min:[...]}, {chance:[[p, node], ...]} or a number
  function expectimax(n) { if (typeof n === 'number') return n; if (n.max) return Math.max(...n.max.map(expectimax)); if (n.min) return Math.min(...n.min.map(expectimax)); return n.chance.reduce((s, [p, c]) => s + p * expectimax(c), 0); }
  const EXPECT = { max: [{ chance: [[0.5, 10], [0.5, 0]] }, { chance: [[0.9, 4], [0.1, 6]] }] }; // risky 5 vs safe 4.2
  const EXPECT_MM = { max: [{ min: [10, 0] }, { min: [4, 6] }] };
  const ucb1 = (w, n, N, c = Math.SQRT2) => n === 0 ? Infinity : w / n + c * Math.sqrt(Math.log(N) / n);

  // --- CSP: binary "different" constraints (map / graph colouring) ---
  const MAP = { vars: ['N', 'S', 'E', 'NE', 'W', 'SW', 'C'], edges: [['N', 'NE'], ['N', 'W'], ['N', 'C'], ['NE', 'C'], ['NE', 'E'], ['W', 'C'], ['W', 'SW'], ['C', 'E'], ['C', 'SW'], ['C', 'S'], ['E', 'S'], ['SW', 'S']] };
  const COLOURS = ['red', 'green', 'blue', 'yellow'];
  function nbrs(csp) { const m = {}; csp.vars.forEach(v => m[v] = []); csp.edges.forEach(([a, b]) => { m[a].push(b); m[b].push(a); }); return m; }
  function ac3(csp, dom, queue) { // dom: {var: [values]} copied; returns {ok, dom, log}
    const N = nbrs(csp), D = {}; Object.keys(dom).forEach(k => D[k] = dom[k].slice()); const log = [];
    const Q = queue ? queue.slice() : csp.edges.flatMap(([a, b]) => [[a, b], [b, a]]);
    while (Q.length) { const [x, y] = Q.shift(); const before = D[x].length; D[x] = D[x].filter(vx => D[y].some(vy => vy !== vx));
      if (D[x].length < before) { log.push({ arc: [x, y], removed: before - D[x].length, left: D[x].slice() }); if (!D[x].length) return { ok: false, dom: D, log }; N[x].forEach(z => { if (z !== y) Q.push([z, x]); }); } }
    return { ok: true, dom: D, log };
  }
  function solve(csp, k = 3, opt = {}) { // opt: {inference: 'none'|'fc'|'mac', mrv, degree, lcv}
    const N = nbrs(csp), vals = COLOURS.slice(0, k), asg = {}, trace = []; let assigns = 0, backtracks = 0;
    let dom = {}; csp.vars.forEach(v => dom[v] = vals.slice());
    const consistent = (v, x) => N[v].every(u => asg[u] === undefined || asg[u] !== x);
    const pick = () => { let un = csp.vars.filter(v => asg[v] === undefined); if (opt.mrv) { const m = Math.min(...un.map(v => dom[v].length)); un = un.filter(v => dom[v].length === m); }
      if (opt.degree) { const dg = v => N[v].filter(u => asg[u] === undefined).length, m = Math.max(...un.map(dg)); un = un.filter(v => dg(v) === m); } return un[0]; };
    const valueOrder = v => { const d = dom[v].slice(); if (!opt.lcv) return d; const cost = x => N[v].filter(u => asg[u] === undefined && dom[u].includes(x)).length; return d.map((x, i) => [x, i]).sort((p, q) => cost(p[0]) - cost(q[0]) || p[1] - q[1]).map(p => p[0]); };
    function bt() {
      if (csp.vars.every(v => asg[v] !== undefined)) return true;
      const v = pick();
      for (const x of valueOrder(v)) {
        if (opt.inference === 'none' || !opt.inference) { if (!consistent(v, x)) continue; }
        asg[v] = x; assigns++; const saved = dom; dom = {}; Object.keys(saved).forEach(u => dom[u] = saved[u].slice()); dom[v] = [x];
        let ok = true;
        if (opt.inference === 'fc') { for (const u of N[v]) if (asg[u] === undefined) { dom[u] = dom[u].filter(y => y !== x); if (!dom[u].length) ok = false; } }
        if (ok && opt.inference === 'mac') { const r = ac3(csp, dom, N[v].filter(u => asg[u] === undefined).map(u => [u, v])); ok = r.ok; dom = r.dom; }
        trace.push({ v, x, ok, dom: JSON.parse(JSON.stringify(dom)) });
        if (ok && bt()) return true;
        delete asg[v]; dom = saved; backtracks++;
      }
      return false;
    }
    const found = bt();
    return { found, solution: found ? Object.assign({}, asg) : null, assigns, backtracks, trace };
  }
  const validColouring = (csp, s) => !!s && csp.vars.every(v => s[v] !== undefined) && csp.edges.every(([a, b]) => s[a] !== s[b]);
  function bruteColourable(csp, k) { const n = csp.vars.length, idx = {}; csp.vars.forEach((v, i) => idx[v] = i); const c = Array(n).fill(0);
    for (let t = 0; t < Math.pow(k, n); t++) { let r = t; for (let i = 0; i < n; i++) { c[i] = r % k; r = Math.floor(r / k); } if (csp.edges.every(([a, b]) => c[idx[a]] !== c[idx[b]])) return true; } return false; }
  function randomGraph(R, n, p) { const vars = Array.from({ length: n }, (_, i) => 'v' + i), edges = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (R() < p) edges.push([vars[i], vars[j]]); return { vars, edges }; }

  // --- 8-queens local search: state[c] = row of the queen in column c ---
  function attacks(s) { let h = 0; for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) if (s[i] === s[j] || Math.abs(s[i] - s[j]) === j - i) h++; return h; }
  const randState = (R, n = 8) => Array.from({ length: n }, () => Math.floor(R() * n));
  function neighbourGrid(s) { const n = s.length; return Array.from({ length: n }, (_, c) => Array.from({ length: n }, (_, r) => { if (s[c] === r) return null; const t = s.slice(); t[c] = r; return attacks(t); })); }
  function hillClimb(s0, R, sideways = 0) { // steepest ascent on h; ties broken at random; sideways moves when the best equals the current h
    let s = s0.slice(), h = attacks(s), side = 0; const path = [{ s: s.slice(), h }];
    while (h > 0) { const g = neighbourGrid(s); let best = Infinity, cand = [];
      g.forEach((col, c) => col.forEach((v, r) => { if (v === null) return; if (v < best) { best = v; cand = [[c, r]]; } else if (v === best) cand.push([c, r]); }));
      if (best > h || (best === h && side >= sideways)) break;
      side = best === h ? side + 1 : 0; const [c, r] = cand[Math.floor(R() * cand.length)]; s[c] = r; h = best; path.push({ s: s.slice(), h, move: [c, r] }); }
    return { s, h, solved: h === 0, steps: path.length - 1, path };
  }
  function hillStats(trials = 1000, sideways = 0, seed = 1) { const R = rng(seed); let solved = 0, stepsOk = 0, stepsFail = 0;
    for (let t = 0; t < trials; t++) { const r = hillClimb(randState(R), R, sideways); if (r.solved) { solved++; stepsOk += r.steps; } else stepsFail += r.steps; }
    return { trials, solved, rate: solved / trials, avgOk: solved ? stepsOk / solved : 0, avgFail: trials - solved ? stepsFail / (trials - solved) : 0 };
  }
  function randomRestart(seed = 1, sideways = 0) { const R = rng(seed); let restarts = 0, steps = 0; for (;;) { const r = hillClimb(randState(R), R, sideways); steps += r.steps; if (r.solved) return { restarts, steps, s: r.s }; restarts++; } }
  function anneal(s0, seed = 1, o = {}) { const R = rng(seed), T0 = o.T0 || 2, a = o.alpha || 0.995, maxIt = o.maxIt || 5000; let s = s0.slice(), h = attacks(s), T = T0; const curve = [[0, h, T]]; let uphill = 0;
    for (let k = 1; k <= maxIt && h > 0; k++) { const c = Math.floor(R() * s.length); let r = Math.floor(R() * (s.length - 1)); if (r >= s[c]) r++; const t = s.slice(); t[c] = r; const ht = attacks(t), d = ht - h;
      if (d <= 0 || R() < Math.exp(-d / T)) { if (d > 0) uphill++; s = t; h = ht; } T *= a; if (k % 10 === 0 || h === 0) curve.push([k, h, T]); }
    return { s, h, solved: h === 0, its: curve[curve.length - 1][0], curve, uphill };
  }
  const acceptP = (d, T) => d <= 0 ? 1 : Math.exp(-d / T);
  const fitness = s => 28 - attacks(s); // non-attacking pairs for 8 queens (C(8,2) = 28)
  function genetic(seed = 1, o = {}) { const R = rng(seed), P = o.pop || 60, pm = o.pm == null ? 0.3 : o.pm, maxG = o.maxGen || 500; let pop = Array.from({ length: P }, () => randState(R)); const hist = [];
    for (let g = 0; g <= maxG; g++) { const f = pop.map(fitness), bi = f.indexOf(Math.max(...f)); hist.push({ g, best: f[bi], mean: f.reduce((x, y) => x + y, 0) / P, s: pop[bi].slice() }); if (f[bi] === 28) break;
      const tot = f.reduce((x, y) => x + y, 0), sel = () => { let r = R() * tot; for (let i = 0; i < P; i++) { r -= f[i]; if (r <= 0) return pop[i]; } return pop[P - 1]; };
      const next = [pop[bi].slice()]; // elitism: keep the best
      while (next.length < P) { const a = sel(), b = sel(), cut = 1 + Math.floor(R() * 7), child = a.slice(0, cut).concat(b.slice(cut)); if (R() < pm) child[Math.floor(R() * 8)] = Math.floor(R() * 8); next.push(child); }
      pop = next; }
    return { hist, solved: hist[hist.length - 1].best === 28, gens: hist[hist.length - 1].g, best: hist[hist.length - 1].s };
  }
  const crossover = (a, b, cut) => [a.slice(0, cut).concat(b.slice(cut)), b.slice(0, cut).concat(a.slice(cut))];
  function countQueens(n = 8) { let c = 0; const col = [], d1 = [], d2 = []; (function go(r) { if (r === n) { c++; return; } for (let k = 0; k < n; k++) if (!col[k] && !d1[r + k] && !d2[r - k + n]) { col[k] = d1[r + k] = d2[r - k + n] = 1; go(r + 1); col[k] = d1[r + k] = d2[r - k + n] = 0; } })(0); return c; }
  const START = [3, 6, 2, 3, 2, 5, 6, 3]; // a fixed 8-queens start with h = 13

  VCS.srch = { rng, LEAVES, TREE, build, minimax, alphabeta, order, knuthMoore, randomTree, winner, tttCount, tttSolve, tttBest, expectimax, EXPECT, EXPECT_MM, ucb1,
    MAP, COLOURS, nbrs, ac3, solve, validColouring, bruteColourable, randomGraph,
    attacks, randState, neighbourGrid, hillClimb, hillStats, randomRestart, anneal, acceptP, fitness, genetic, crossover, countQueens, START };
})();
/* ---- Probabilistic AI engine (VCS.pai): multi-armed bandits (greedy, ε-greedy, UCB1), a ledge grid world with exact Q* by value iteration, tabular Q-learning and SARSA with learning curves and greedy paths; Bayesian networks with exact inference by enumeration and variable elimination, prior/rejection/likelihood-weighting/Gibbs sampling and d-separation; 1-D Gaussian mixtures fitted by EM with log-likelihood tracking, k-means for comparison and BIC model selection ---- */
(function () {
  const VCS = window.VCS;
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const argmax = a => { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; };

  // --- Bandits: Bernoulli arms ---
  const ARMS = [0.3, 0.5, 0.55, 0.7];
  function bandit(policy, o = {}) { const arms = o.arms || ARMS, T = o.T || 1000, runs = o.runs || 200, eps = o.eps == null ? 0.1 : o.eps, R = rng(o.seed || 1), best = Math.max(...arms), bi = arms.indexOf(best);
    const optCurve = new Array(T).fill(0); let totReward = 0, regret = 0;
    for (let r = 0; r < runs; r++) { const n = arms.map(() => 0), q = arms.map(() => 0);
      for (let t = 0; t < T; t++) { let a;
        if (policy === 'ucb') { const u = n.findIndex(x => x === 0); a = u >= 0 ? u : argmax(q.map((v, i) => v + Math.SQRT2 * Math.sqrt(Math.log(t + 1) / n[i]))); }
        else if (policy === 'eps' && R() < eps) a = Math.floor(R() * arms.length); else a = argmax(q);
        const rw = R() < arms[a] ? 1 : 0; n[a]++; q[a] += (rw - q[a]) / n[a]; totReward += rw; regret += best - arms[a]; if (a === bi) optCurve[t]++; } }
    return { pctOptimal: optCurve.map(c => c / runs), meanReward: totReward / (runs * T), regret: regret / runs };
  }

  // --- Ledge grid world: 4 × 7, start bottom-left, goal bottom-right, ledge between ---
  const GRID = { rows: 4, cols: 7, start: [3, 0], goal: [3, 6], ledge: [[3, 1], [3, 2], [3, 3], [3, 4], [3, 5]], step: -1, fall: -50 };
  const ACTS = [[-1, 0], [0, 1], [1, 0], [0, -1]], ANAME = ['up', 'right', 'down', 'left'];
  const isLedge = (g, r, c) => g.ledge.some(([a, b]) => a === r && b === c);
  function move(g, s, a) { const r = Math.min(g.rows - 1, Math.max(0, s[0] + ACTS[a][0])), c = Math.min(g.cols - 1, Math.max(0, s[1] + ACTS[a][1]));
    if (isLedge(g, r, c)) return { s: g.start.slice(), r: g.fall, done: false, fell: true }; return { s: [r, c], r: g.step, done: r === g.goal[0] && c === g.goal[1], fell: false }; }
  const sid = (g, s) => s[0] * g.cols + s[1];
  function qStar(g = GRID, gamma = 1) { const N = g.rows * g.cols, Q = Array.from({ length: N }, () => [0, 0, 0, 0]);
    for (let it = 0; it < 500; it++) { let d = 0; for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) { if ((r === g.goal[0] && c === g.goal[1]) || isLedge(g, r, c)) continue; const i = sid(g, [r, c]);
      for (let a = 0; a < 4; a++) { const m = move(g, [r, c], a), v = m.r + (m.done ? 0 : gamma * Math.max(...Q[sid(g, m.s)])); d = Math.max(d, Math.abs(v - Q[i][a])); Q[i][a] = v; } } if (d < 1e-12) break; }
    return Q; }
  function greedyPath(g, Q, max = 60) { let s = g.start.slice(); const path = [s.slice()]; let ret = 0, fell = 0; for (let k = 0; k < max; k++) { const a = argmax(Q[sid(g, s)]), m = move(g, s, a); ret += m.r; if (m.fell) fell++; s = m.s; path.push(s.slice()); if (m.done) return { path, ret, done: true, fell }; } return { path, ret, done: false, fell }; }
  function td(method, o = {}) { const g = o.grid || GRID, eps = o.eps == null ? 0.1 : o.eps, alpha = o.alpha || 0.5, gamma = o.gamma == null ? 1 : o.gamma, E = o.episodes || 500, R = rng(o.seed || 1), N = g.rows * g.cols;
    const Q = Array.from({ length: N }, () => [0, 0, 0, 0]), returns = [], falls = [], snaps = {}; const want = new Set(o.snap || [10, 50, 500]);
    const pick = s => R() < eps ? Math.floor(R() * 4) : argmax(Q[sid(g, s)]);
    for (let e = 1; e <= E; e++) { let s = g.start.slice(), a = pick(s), G = 0, f = 0;
      for (let k = 0; k < 1000; k++) { const m = move(g, s, a), i = sid(g, s), j = sid(g, m.s); G += m.r; if (m.fell) f++;
        if (method === 'q') { const target = m.r + (m.done ? 0 : gamma * Math.max(...Q[j])); Q[i][a] += alpha * (target - Q[i][a]); s = m.s; if (m.done) break; a = pick(s); }
        else { const a2 = pick(m.s), target = m.r + (m.done ? 0 : gamma * Q[j][a2]); Q[i][a] += alpha * (target - Q[i][a]); s = m.s; a = a2; if (m.done) break; } }
      returns.push(G); falls.push(f); if (want.has(e)) snaps[e] = greedyPath(g, Q); }
    return { Q, returns, falls, snaps, final: greedyPath(g, Q) };
  }
  const avg = (a, from, to) => { const s = a.slice(from, to); return s.reduce((x, y) => x + y, 0) / s.length; };
  const tdUpdate = (v, r, gamma, vNext, alpha) => v + alpha * (r + gamma * vNext - v);
  const discounted = (rs, gamma) => rs.reduce((s, r, k) => s + Math.pow(gamma, k) * r, 0);

  // --- Bayesian networks over Boolean variables: cpt[key of parent values] = P(var = true | parents) ---
  const OUTAGE = { order: ['Power', 'Deploy', 'Down', 'Alert', 'Tickets'],
    nodes: { Power: { parents: [], cpt: { '': 0.02 } }, Deploy: { parents: [], cpt: { '': 0.1 } }, Down: { parents: ['Power', 'Deploy'], cpt: { TT: 0.95, TF: 0.9, FT: 0.4, FF: 0.01 } }, Alert: { parents: ['Down'], cpt: { T: 0.9, F: 0.05 } }, Tickets: { parents: ['Down'], cpt: { T: 0.7, F: 0.02 } } } };
  const pk = (bn, v, asg) => bn.nodes[v].parents.map(p => asg[p] ? 'T' : 'F').join('');
  const pv = (bn, v, val, asg) => { const p = bn.nodes[v].cpt[pk(bn, v, asg)]; return val ? p : 1 - p; };
  function joint(bn, asg) { return bn.order.reduce((s, v) => s * pv(bn, v, asg[v], asg), 1); }
  function enumerate(bn, X, ev) { // P(X = true | ev), with the count of joint terms summed
    const hidden = bn.order.filter(v => v !== X && !(v in ev)); let pt = 0, pf = 0, terms = 0;
    for (let m = 0; m < (1 << hidden.length); m++) { const a = Object.assign({}, ev); hidden.forEach((h, i) => a[h] = !!(m >> i & 1)); a[X] = true; pt += joint(bn, a); a[X] = false; pf += joint(bn, a); terms += 2; }
    return { p: pt / (pt + pf), terms, pe: pt + pf };
  }
  // factors: {vars: [...], t: Map(key bits → value)}
  function cptFactor(bn, v, ev) { const vars = [v, ...bn.nodes[v].parents].filter(x => !(x in ev)), t = new Map();
    for (let m = 0; m < (1 << vars.length); m++) { const a = Object.assign({}, ev); vars.forEach((x, i) => a[x] = !!(m >> i & 1)); t.set(m, pv(bn, v, a[v], a)); } return { vars, t }; }
  function multiply(f, g) { const vars = [...new Set([...f.vars, ...g.vars])], t = new Map();
    for (let m = 0; m < (1 << vars.length); m++) { const a = {}; vars.forEach((x, i) => a[x] = m >> i & 1); const kf = f.vars.reduce((s, x, i) => s | (a[x] << i), 0), kg = g.vars.reduce((s, x, i) => s | (a[x] << i), 0); t.set(m, f.t.get(kf) * g.t.get(kg)); } return { vars, t }; }
  function sumOut(f, x) { const vars = f.vars.filter(v => v !== x), t = new Map(), xi = f.vars.indexOf(x);
    for (let m = 0; m < (1 << vars.length); m++) { let s = 0; for (const b of [0, 1]) { let k = 0, j = 0; f.vars.forEach((v, i) => { const bit = i === xi ? b : (m >> j++ & 1); k |= bit << i; }); s += f.t.get(k); } t.set(m, s); } return { vars, t }; }
  function eliminate(bn, X, ev, order) { let fs = bn.order.map(v => cptFactor(bn, v, ev)); const elim = order || bn.order.filter(v => v !== X && !(v in ev)), sizes = [];
    for (const h of elim) { const use = fs.filter(f => f.vars.includes(h)); if (!use.length) continue; fs = fs.filter(f => !f.vars.includes(h)); const prod = use.reduce(multiply); sizes.push(prod.vars.length); fs.push(sumOut(prod, h)); }
    const fin = fs.reduce(multiply), xi = fin.vars.indexOf(X); let pt = 0, pf = 0; fin.t.forEach((val, k) => { if (k >> xi & 1) pt += val; else pf += val; }); return { p: pt / (pt + pf), maxFactor: Math.max(0, ...sizes) }; }
  function sampleOne(bn, R, fixed) { const a = {}; let w = 1; for (const v of bn.order) { const p = pv(bn, v, true, a); if (fixed && v in fixed) { a[v] = fixed[v]; w *= fixed[v] ? p : 1 - p; } else a[v] = R() < p; } return { a, w }; }
  function prior(bn, N, seed = 1) { const R = rng(seed); return Array.from({ length: N }, () => sampleOne(bn, R).a); }
  function rejection(bn, X, ev, N, seed = 1) { const R = rng(seed); let kept = 0, xt = 0; const curve = [];
    for (let i = 1; i <= N; i++) { const a = sampleOne(bn, R).a; if (Object.keys(ev).every(k => a[k] === ev[k])) { kept++; if (a[X]) xt++; } if (i % Math.max(1, N / 50) === 0) curve.push([i, kept ? xt / kept : null]); } return { p: kept ? xt / kept : null, kept, curve }; }
  function likelihood(bn, X, ev, N, seed = 1) { const R = rng(seed); let wt = 0, ws = 0; const curve = [];
    for (let i = 1; i <= N; i++) { const { a, w } = sampleOne(bn, R, ev); ws += w; if (a[X]) wt += w; if (i % Math.max(1, N / 50) === 0) curve.push([i, wt / ws]); } return { p: wt / ws, curve }; }
  function gibbs(bn, X, ev, N, seed = 1, burn = 500) { const R = rng(seed), free = bn.order.filter(v => !(v in ev)), a = Object.assign({}, ev); free.forEach(v => a[v] = R() < 0.5); let xt = 0, cnt = 0; const curve = [];
    for (let i = 1; i <= N + burn; i++) { for (const v of free) { a[v] = true; const jt = joint(bn, a); a[v] = false; const jf = joint(bn, a); a[v] = R() < jt / (jt + jf); }
      if (i > burn) { cnt++; if (a[X]) xt++; if (cnt % Math.max(1, N / 50) === 0) curve.push([cnt, xt / cnt]); } } return { p: xt / cnt, curve }; }
  // d-separation by the moralised ancestral graph
  function dsep(bn, X, Y, Z) { const anc = new Set(), stack = [X, Y, ...Z]; while (stack.length) { const v = stack.pop(); if (anc.has(v)) continue; anc.add(v); bn.nodes[v].parents.forEach(p => stack.push(p)); }
    const adj = {}; anc.forEach(v => adj[v] = new Set()); anc.forEach(v => { const ps = bn.nodes[v].parents; ps.forEach(p => { adj[v].add(p); adj[p].add(v); }); ps.forEach(p => ps.forEach(q => { if (p !== q) adj[p].add(q); })); });
    const blocked = new Set(Z), seen = new Set([X]), q = [X]; while (q.length) { const v = q.shift(); if (v === Y) return false; adj[v].forEach(u => { if (!seen.has(u) && !blocked.has(u)) { seen.add(u); q.push(u); } }); } return true; }
  function numericIndep(bn, X, Y, Z) { const others = bn.order; let ok = true;
    for (let m = 0; m < (1 << Z.length); m++) { const ez = {}; Z.forEach((z, i) => ez[z] = !!(m >> i & 1));
      const pz = margin(bn, ez); if (pz < 1e-15) continue;
      for (const x of [true, false]) for (const y of [true, false]) { const pxyz = margin(bn, Object.assign({ [X]: x, [Y]: y }, ez)), pxz = margin(bn, Object.assign({ [X]: x }, ez)), pyz = margin(bn, Object.assign({ [Y]: y }, ez)); if (Math.abs(pxyz / pz - (pxz / pz) * (pyz / pz)) > 1e-9) ok = false; } }
    return ok; void others; }
  function margin(bn, ev) { const hidden = bn.order.filter(v => !(v in ev)); let s = 0; for (let m = 0; m < (1 << hidden.length); m++) { const a = Object.assign({}, ev); hidden.forEach((h, i) => a[h] = !!(m >> i & 1)); s += joint(bn, a); } return s; }
  function randomBN(R, n = 5) { const order = Array.from({ length: n }, (_, i) => 'V' + i), nodes = {}; order.forEach((v, i) => { const parents = order.slice(0, i).filter(() => R() < 0.4).slice(0, 3), cpt = {}; for (let m = 0; m < (1 << parents.length); m++) cpt[parents.map((_, j) => (m >> j & 1) ? 'T' : 'F').join('')] = 0.05 + 0.9 * R(); nodes[v] = { parents, cpt }; }); return { order, nodes }; }
  const paramCount = bn => bn.order.reduce((s, v) => s + Object.keys(bn.nodes[v].cpt).length, 0);

  // --- 1-D Gaussian mixtures and EM ---
  const normal = (x, m, v) => Math.exp(-((x - m) * (x - m)) / (2 * v)) / Math.sqrt(2 * Math.PI * v);
  function gaussData(seed = 5, comps = [[0.6, 2, 0.8], [0.4, 6, 1.2]], n = 300) { const R = rng(seed), out = [], lab = [];
    for (let i = 0; i < n; i++) { let u = R(), k = 0; while (k < comps.length - 1 && u > comps[k][0]) { u -= comps[k][0]; k++; } const z = Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()); out.push(comps[k][1] + comps[k][2] * z); lab.push(k); } return { x: out, lab }; }
  const DATA = gaussData();
  const loglik = (x, th) => x.reduce((s, xi) => s + Math.log(th.reduce((t, [w, m, v]) => t + w * normal(xi, m, v), 0)), 0);
  function initTheta(x, k) { const s = x.slice().sort((a, b) => a - b), n = s.length, mean = s.reduce((a, b) => a + b, 0) / n, v = s.reduce((a, b) => a + (b - mean) * (b - mean), 0) / n;
    return Array.from({ length: k }, (_, j) => [1 / k, s[Math.floor((j + 0.5) * n / k)], v]); }
  function eStep(x, th) { return x.map(xi => { const p = th.map(([w, m, v]) => w * normal(xi, m, v)), s = p.reduce((a, b) => a + b, 0); return p.map(q => q / s); }); }
  function mStep(x, R, minVar = 1e-3) { const k = R[0].length, n = x.length; return Array.from({ length: k }, (_, j) => { const Nj = R.reduce((s, r) => s + r[j], 0), m = R.reduce((s, r, i) => s + r[j] * x[i], 0) / Nj, v = Math.max(minVar, R.reduce((s, r, i) => s + r[j] * (x[i] - m) * (x[i] - m), 0) / Nj); return [Nj / n, m, v]; }); }
  function em(x, k, o = {}) { let th = o.init ? o.init.map(t => t.slice()) : initTheta(x, k); const hist = [{ th: th.map(t => t.slice()), ll: loglik(x, th) }]; const maxIt = o.maxIt || 300, tol = o.tol || 1e-8;
    for (let it = 1; it <= maxIt; it++) { const R = eStep(x, th); th = mStep(x, R); const ll = loglik(x, th); hist.push({ th: th.map(t => t.slice()), ll }); if (Math.abs(ll - hist[hist.length - 2].ll) < tol) break; }
    return { th, ll: hist[hist.length - 1].ll, its: hist.length - 1, hist };
  }
  const bic = (ll, k, n) => -2 * ll + (3 * k - 1) * Math.log(n);
  function kmeans1(x, k, init) { let c = init ? init.slice() : initTheta(x, k).map(t => t[1]), its = 0; for (; its < 100; its++) { const g = c.map(() => []); x.forEach(xi => { let b = 0; c.forEach((cj, j) => { if (Math.abs(xi - cj) < Math.abs(xi - c[b])) b = j; }); g[b].push(xi); }); const n = g.map((gi, j) => gi.length ? gi.reduce((a, b) => a + b, 0) / gi.length : c[j]); if (n.every((v, j) => Math.abs(v - c[j]) < 1e-12)) break; c = n; } return { c, its }; }
  const TINY = [1, 2, 4, 5, 7, 8], TINY_INIT = [[0.5, 2, 4], [0.5, 7, 4]];

  VCS.pai = { rng, argmax, ARMS, bandit, GRID, ACTS, ANAME, isLedge, move, qStar, greedyPath, td, avg, tdUpdate, discounted,
    OUTAGE, joint, enumerate, eliminate, prior, rejection, likelihood, gibbs, dsep, numericIndep, margin, randomBN, paramCount,
    normal, gaussData, DATA, loglik, initTheta, eStep, mStep, em, bic, kmeans1, TINY, TINY_INIT };
})();

/* ---- Programming foundations engine (VCS.prog): classes with vtables and dynamic dispatch, C3 method-resolution order, a Liskov substitution counter-example; call-stack frames, a first-fit / best-fit free-list allocator with splitting and coalescing, and garbage collection by reference counting, mark-and-sweep and Cheney copying; a regular-expression parser with Thompson NFA simulation and a backtracking matcher that counts steps ---- */
(function () {
  const VCS = window.VCS;
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // --- OOP: single-inheritance classes with vtables ---
  const SHAPES = { Shape: { parent: null, methods: { area: null, describe: 'Shape.describe', perimeter: null } }, Circle: { parent: 'Shape', methods: { area: 'Circle.area', perimeter: 'Circle.perimeter' } }, Rect: { parent: 'Shape', methods: { area: 'Rect.area', perimeter: 'Rect.perimeter', describe: 'Rect.describe' } }, Square: { parent: 'Rect', methods: { describe: 'Square.describe' } } };
  function vtables(cls) { const out = {}; const build = c => { if (out[c]) return out[c]; const p = cls[c].parent, base = p ? Object.assign({}, build(p)) : {}; Object.entries(cls[c].methods).forEach(([m, impl]) => { if (impl !== null || !(m in base)) base[m] = impl; }); return (out[c] = base); }; Object.keys(cls).forEach(build); return out; }
  const dispatch = (vt, cls, m) => vt[cls][m]; // null = abstract (cannot instantiate / call)
  const isAbstract = (vt, c) => Object.values(vt[c]).some(v => v === null);
  function area(kind, a, b) { return kind === 'Circle' ? Math.PI * a * a : a * (b == null ? a : b); }
  function lsp() { // a client that sets width then height on a "rectangle" expects area = w × h
    const rect = { w: 0, h: 0, setW(v) { this.w = v; }, setH(v) { this.h = v; }, area() { return this.w * this.h; } };
    const sq = { s: 0, setW(v) { this.s = v; }, setH(v) { this.s = v; }, area() { return this.s * this.s; } };
    const client = r => { r.setW(5); r.setH(4); return r.area(); };
    return { expected: 20, rect: client(rect), square: client(sq) };
  }
  // C3 linearisation (Python's MRO); bases: {Class: [parents in order]}
  function c3(bases, C) { const memo = {};
    const L = c => { if (memo[c]) return memo[c]; const ps = bases[c] || [], seqs = ps.map(p => L(p).slice()).concat([ps.slice()]), out = [c];
      for (;;) { const ne = seqs.filter(s => s.length); if (!ne.length) break; let head = null; for (const s of ne) { const h = s[0]; if (!ne.some(t => t.indexOf(h) > 0)) { head = h; break; } } if (head === null) throw new Error('inconsistent MRO at ' + c); out.push(head); ne.forEach(s => { if (s[0] === head) s.shift(); }); }
      return (memo[c] = out); };
    return L(C);
  }
  const DIAMOND = { object: [], Animal: ['object'], Swimmer: ['Animal'], Flyer: ['Animal'], Duck: ['Swimmer', 'Flyer'] };
  const CONFLICT = { object: [], P: ['object'], Q: ['object'], X: ['P', 'Q'], Y: ['Q', 'P'], Z: ['X', 'Y'] };
  const DEEP = { object: [], A: ['object'], B: ['object'], C: ['object'], D: ['A', 'B'], E: ['B', 'C'], F: ['D', 'E'] };
  function dfsMro(bases, C) { const out = []; (function go(c) { out.push(c); (bases[c] || []).forEach(go); })(C); return out; } // old-style depth-first, with repeats

  // --- Memory: call stack ---
  function factFrames(n) { const ev = [], stack = []; (function f(k) { stack.push({ fn: 'fact', k }); ev.push({ op: 'call', depth: stack.length, k, stack: stack.map(s => s.k) }); const r = k <= 1 ? 1 : k * f(k - 1); stack.pop(); ev.push({ op: 'return', depth: stack.length + 1, k, r, stack: stack.map(s => s.k) }); return r; })(n); return ev; }
  // --- Free-list allocator over a heap of `size` units ---
  function allocator(size = 64, fit = 'first') { let blocks = [{ start: 0, size, free: true, id: null }]; const log = [];
    const snap = () => blocks.map(b => Object.assign({}, b));
    return {
      malloc(id, n) { const cands = blocks.map((b, i) => [b, i]).filter(([b]) => b.free && b.size >= n); if (!cands.length) { log.push({ op: 'malloc', id, n, ok: false, blocks: snap() }); return null; }
        const [b, i] = fit === 'best' ? cands.reduce((x, y) => y[0].size < x[0].size ? y : x) : cands[0];
        if (b.size > n) blocks.splice(i + 1, 0, { start: b.start + n, size: b.size - n, free: true, id: null }); b.size = n; b.free = false; b.id = id; log.push({ op: 'malloc', id, n, ok: true, at: b.start, blocks: snap() }); return b.start; },
      free(id) { const i = blocks.findIndex(b => !b.free && b.id === id); if (i < 0) { log.push({ op: 'free', id, ok: false, err: 'double free or invalid pointer', blocks: snap() }); return false; }
        blocks[i].free = true; blocks[i].id = null; for (let k = blocks.length - 1; k > 0; k--) if (blocks[k].free && blocks[k - 1].free) { blocks[k - 1].size += blocks[k].size; blocks.splice(k, 1); } log.push({ op: 'free', id, ok: true, blocks: snap() }); return true; },
      blocks: () => snap(), log };
  }
  const fragStats = bl => { const fr = bl.filter(b => b.free), tot = fr.reduce((s, b) => s + b.size, 0), big = Math.max(0, ...fr.map(b => b.size)); return { free: tot, largest: big, holes: fr.length, ext: tot ? 1 - big / tot : 0 }; };
  const ALLOC_SEQ = [['m', 'a', 10], ['m', 'b', 20], ['m', 'c', 8], ['m', 'd', 12], ['f', 'b'], ['m', 'e', 6], ['f', 'd'], ['m', 'f', 18], ['m', 'g', 16]];
  function runAlloc(fit, seq = ALLOC_SEQ, size = 64) { const A = allocator(size, fit); seq.forEach(s => s[0] === 'm' ? A.malloc(s[1], s[2]) : A.free(s[1])); return { log: A.log, blocks: A.blocks(), stats: fragStats(A.blocks()) }; }
  // --- Garbage collection on an object graph ---
  const HEAP = { roots: ['A', 'D'], refs: { A: ['B'], B: ['C'], C: [], D: ['C', 'E'], E: [], F: ['G'], G: ['F'], H: ['C'], I: [] } };
  function reachable(h) { const seen = new Set(), st = h.roots.slice(); while (st.length) { const v = st.pop(); if (seen.has(v)) continue; seen.add(v); (h.refs[v] || []).forEach(u => st.push(u)); } return seen; }
  function refcount(h) { const rc = {}; Object.keys(h.refs).forEach(o => rc[o] = 0); h.roots.forEach(r => rc[r]++); Object.values(h.refs).forEach(rs => rs.forEach(u => rc[u]++)); const init = Object.assign({}, rc), freed = [], q = Object.keys(rc).filter(o => rc[o] === 0);
    while (q.length) { const o = q.shift(); freed.push(o); (h.refs[o] || []).forEach(u => { rc[u]--; if (rc[u] === 0) q.push(u); }); }
    const live = reachable(h), leaked = Object.keys(h.refs).filter(o => !live.has(o) && !freed.includes(o)); return { init, freed, leaked }; }
  function markSweep(h) { const order = [], seen = new Set(), st = h.roots.slice().reverse(); while (st.length) { const v = st.pop(); if (seen.has(v)) continue; seen.add(v); order.push(v); (h.refs[v] || []).slice().reverse().forEach(u => st.push(u)); }
    const swept = Object.keys(h.refs).filter(o => !seen.has(o)); return { marked: order, swept }; }
  function cheney(h, layout) { // layout: from-space order of objects; returns to-space order (BFS from roots) and forwarding map
    const fwd = {}, to = []; const copy = o => { if (!(o in fwd)) { fwd[o] = to.length; to.push(o); } return fwd[o]; };
    h.roots.forEach(copy); let scan = 0; const steps = [];
    while (scan < to.length) { const o = to[scan]; (h.refs[o] || []).forEach(copy); steps.push({ scan: o, to: to.slice() }); scan++; }
    return { to, fwd, steps, from: layout || Object.keys(h.refs), reclaimed: (layout || Object.keys(h.refs)).filter(o => !(o in fwd)) }; }
  function randomHeap(R, n = 10) { const ids = Array.from({ length: n }, (_, i) => 'o' + i), refs = {}; ids.forEach(o => refs[o] = ids.filter(() => R() < 0.15)); return { roots: ids.filter(() => R() < 0.2), refs }; }

  // --- Regular expressions: parse → AST; Thompson NFA; backtracking ---
  function parse(src) { let i = 0;
    const peek = () => src[i], eat = c => { if (src[i] !== c) throw new Error(`expected ${c} at ${i}`); i++; };
    function alt() { const opts = [seq()]; while (peek() === '|') { i++; opts.push(seq()); } return opts.length === 1 ? opts[0] : { t: 'alt', opts }; }
    function seq() { const items = []; while (i < src.length && peek() !== '|' && peek() !== ')') items.push(rep()); return items.length === 1 ? items[0] : { t: 'cat', items }; }
    function rep() { let a = atom(); while ('*+?'.includes(peek() || '_') && i < src.length) { const op = src[i++]; let lazy = false; if (peek() === '?') { lazy = true; i++; } a = { t: op === '*' ? 'star' : op === '+' ? 'plus' : 'opt', a, lazy }; } return a; }
    function cls() { let neg = false; if (peek() === '^') { neg = true; i++; } const set = []; while (peek() !== ']') { if (i >= src.length) throw new Error('unclosed ['); let c = src[i++]; if (c === '\\') c = esc(src[i++]); if (peek() === '-' && src[i + 1] !== ']') { i++; let d = src[i++]; if (d === '\\') d = esc(src[i++]); set.push([c, d]); } else set.push(typeof c === 'string' ? [c, c] : c); } eat(']'); return { t: 'cls', set, neg }; }
    function esc(c) { return c === 'd' ? { t: 'cls', set: [['0', '9']], neg: false } : c === 'w' ? { t: 'cls', set: [['a', 'z'], ['A', 'Z'], ['0', '9'], ['_', '_']], neg: false } : c === 's' ? { t: 'cls', set: [[' ', ' '], ['\t', '\t'], ['\n', '\n'], ['\r', '\r']], neg: false } : c; }
    function atom() { const c = src[i++]; if (c === '(') { if (src[i] === '?' && src[i + 1] === ':') i += 2; const a = alt(); eat(')'); return { t: 'group', a }; } if (c === '[') return cls(); if (c === '.') return { t: 'any' }; if (c === '\\') { const e = esc(src[i++]); return typeof e === 'string' ? { t: 'chr', c: e } : e; } if (c === undefined || '*+?)'.includes(c)) throw new Error(`unexpected ${c} at ${i - 1}`); return { t: 'chr', c }; }
    const ast = alt(); if (i !== src.length) throw new Error('trailing input at ' + i); return ast; }
  const inSet = (n, ch) => { if (typeof n.set === 'undefined') return false; const hit = n.set.some(s => Array.isArray(s) ? ch >= s[0] && ch <= s[1] : inSet(s, ch)); return n.neg ? !hit : hit; };
  const matchOne = (n, ch) => ch !== undefined && (n.t === 'any' ? ch !== '\n' : n.t === 'chr' ? n.c === ch : inSet(n, ch));
  function thompson(ast) { const S = []; const ns = () => (S.push({ eps: [], on: null, to: null }), S.length - 1);
    function b(n) { if (n.t === 'chr' || n.t === 'any' || n.t === 'cls') { const s = ns(), e = ns(); S[s].on = n; S[s].to = e; return [s, e]; }
      if (n.t === 'group') return b(n.a);
      if (n.t === 'cat') { let [s, e] = b(n.items[0]); for (const it of n.items.slice(1)) { const [s2, e2] = b(it); S[e].eps.push(s2); e = e2; } return [s, e]; }
      if (n.t === 'alt') { const s = ns(), e = ns(); n.opts.forEach(o => { const [a, z] = b(o); S[s].eps.push(a); S[z].eps.push(e); }); return [s, e]; }
      const [a, z] = b(n.a), s = ns(), e = ns(); S[s].eps.push(a); if (n.t !== 'plus') S[s].eps.push(e); S[z].eps.push(e); if (n.t !== 'opt') S[z].eps.push(a); return [s, e]; }
    if (!ast) { const s = ns(); return { S, start: s, end: s }; }
    const [start, end] = b(ast); return { S, start, end }; }
  function nfaRun(nfa, str) { const close = set => { const st = [...set], out = new Set(set); while (st.length) { const x = st.pop(); nfa.S[x].eps.forEach(y => { if (!out.has(y)) { out.add(y); st.push(y); } }); } return out; };
    let cur = close([nfa.start]), steps = cur.size; const trace = [[...cur]];
    for (const ch of str) { const nx = new Set(); cur.forEach(x => { const s = nfa.S[x]; if (s.on && matchOne(s.on, ch)) nx.add(s.to); }); cur = close(nx); steps += cur.size; trace.push([...cur]); if (!cur.size) break; }
    return { match: cur.has(nfa.end) && trace.length === str.length + 1, steps, trace }; }
  function backtrack(ast, str, limit = 5e6) { let steps = 0, aborted = false;
    // m(node, i, k): try to match node at position i, then continue with k(j)
    function m(n, i, k) { if (++steps > limit) { aborted = true; return false; }
      switch (n.t) {
        case 'chr': case 'any': case 'cls': return matchOne(n, str[i]) ? k(i + 1) : false;
        case 'group': return m(n.a, i, k);
        case 'cat': { const go = (x, j) => x === n.items.length ? k(j) : m(n.items[x], j, jj => go(x + 1, jj)); return go(0, i); }
        case 'alt': return n.opts.some(o => m(o, i, k));
        case 'opt': return n.lazy ? (k(i) || m(n.a, i, k)) : (m(n.a, i, k) || k(i));
        case 'star': { const loop = j => { const more = () => m(n.a, j, jj => jj !== j && loop(jj)); return n.lazy ? (k(j) || more()) : (more() || k(j)); }; return loop(i); }
        case 'plus': { const loop = j => { const more = () => m(n.a, j, jj => jj !== j && loop(jj)); return n.lazy ? (k(j) || more()) : (more() || k(j)); }; return m(n.a, i, jj => loop(jj)); }
      } return false; }
    const ok = ast ? m(ast, 0, j => j === str.length) : str.length === 0; return { match: ok && !aborted, steps, aborted };
  }
  function redos(ns = [8, 10, 12, 14, 16, 18]) { const ast = parse('(a+)+b'), nfa = thompson(ast); return ns.map(n => { const s = 'a'.repeat(n); return { n, back: backtrack(ast, s).steps, nfa: nfaRun(nfa, s).steps }; }); }
  function randomRegex(R, depth = 3) { const atoms = ['a', 'b', '.', '[ab]', '[^a]']; const go = d => { const r = R(); if (d === 0 || r < 0.3) return atoms[Math.floor(R() * atoms.length)]; if (r < 0.5) return go(d - 1) + go(d - 1); if (r < 0.65) return '(' + go(d - 1) + '|' + go(d - 1) + ')'; const q = ['*', '+', '?'][Math.floor(R() * 3)]; return '(' + go(d - 1) + ')' + q; }; return go(depth); }
  const randomStr = (R, n) => Array.from({ length: n }, () => 'abc'[Math.floor(R() * 3)]).join('');
  const astSize = n => n.t === 'cat' ? n.items.reduce((s, x) => s + astSize(x), 1) : n.t === 'alt' ? n.opts.reduce((s, x) => s + astSize(x), 1) : n.a ? 1 + astSize(n.a) : 1;

  VCS.prog = { rng, SHAPES, vtables, dispatch, isAbstract, area, lsp, c3, DIAMOND, CONFLICT, DEEP, dfsMro,
    factFrames, allocator, fragStats, ALLOC_SEQ, runAlloc, HEAP, reachable, refcount, markSweep, cheney, randomHeap,
    parse, thompson, nfaRun, backtrack, redos, randomRegex, randomStr, matchOne, astSize };
})();

/* ---- Programming tools engine (VCS.prgb): a mini shell with text pipelines (grep, cut, sort, uniq, wc, head, tail, tr), exit statuses with && / || and pipefail, glob matching, permission bits and umask; NumPy-style strided arrays with broadcasting by zero strides, views versus copies, reductions and float summation error; pandas-style groupby, merge and pivot; a Kubernetes scheduler (filter and score), Deployment rolling updates with maxSurge / maxUnavailable, the HPA formula and Service endpoint selection ---- */
(function () {
  const VCS = window.VCS;

  // ---------- Shell ----------
  const LOG = ['2026-12-01T09:00:01 GET /api/orders 200 41ms', '2026-12-01T09:00:02 POST /login 200 120ms', '2026-12-01T09:00:04 GET /api/cart 500 950ms', '2026-12-01T09:00:05 GET /api/orders 500 1012ms', '2026-12-01T09:00:07 GET /api/users 404 12ms', '2026-12-01T09:00:08 GET /api/orders 200 38ms', '2026-12-01T09:00:10 POST /api/cart 500 870ms', '2026-12-01T09:00:11 GET /api/orders 500 990ms', '2026-12-01T09:00:13 POST /login 401 25ms', '2026-12-01T09:00:14 GET /api/cart 200 55ms', '2026-12-01T09:00:16 GET /api/orders 500 1100ms', '2026-12-01T09:00:17 GET /api/users 500 760ms'];
  const cLess = (a, b) => a < b ? -1 : a > b ? 1 : 0; // byte order, as with LC_ALL=C
  const numPrefix = s => { const m = /^\s*(-?\d+(\.\d+)?)/.exec(s); return m ? parseFloat(m[1]) : 0; };
  function runCmd(argv, lines) { const [c, ...a] = argv, flag = f => a.includes(f), opt = f => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : null; };
    switch (c) {
      case 'cat': return { out: lines, status: 0 };
      case 'grep': { const pat = a.filter((x, i) => !x.startsWith('-') && !(i && a[i - 1] === '-e'))[0], re = new RegExp(pat, flag('-i') ? 'i' : ''), inv = flag('-v'), out = lines.filter(l => re.test(l) !== inv); return { out: flag('-c') ? [String(out.length)] : out, status: out.length ? 0 : 1 }; }
      case 'cut': { const d = opt('-d') || '\t', fs = opt('-f').split(',').map(Number); return { out: lines.map(l => { const p = l.split(d); return fs.map(k => p[k - 1] ?? '').join(d); }), status: 0 }; }
      case 'sort': { const n = flag('-n') || flag('-rn') || flag('-nr'), r = flag('-r') || flag('-rn') || flag('-nr'), k = opt('-k'), key = l => k ? (l.trim().split(/\s+/)[Number(k) - 1] || '') : l;
        const out = lines.slice().sort((x, y) => { let v = n ? numPrefix(key(x)) - numPrefix(key(y)) : 0; if (!v) v = cLess(n ? x : key(x), n ? y : key(y)); return r ? -v : v; }); return { out, status: 0 }; }
      case 'uniq': { const out = []; let prev = null, cnt = 0; const flush = () => { if (prev !== null) out.push(flag('-c') ? String(cnt).padStart(7) + ' ' + prev : prev); };
        lines.forEach(l => { if (l === prev) cnt++; else { flush(); prev = l; cnt = 1; } }); flush(); return { out, status: 0 }; }
      case 'wc': return { out: [String(lines.length)], status: 0 };
      case 'head': return { out: lines.slice(0, Number(opt('-n') || 10)), status: 0 };
      case 'tail': return { out: lines.slice(-Number(opt('-n') || 10)), status: 0 };
      case 'tr': { const [x, y] = a; return { out: lines.map(l => l.split('').map(ch => { const i = x.indexOf(ch); return i < 0 ? ch : y[Math.min(i, y.length - 1)]; }).join('')), status: 0 }; }
      case 'false': return { out: [], status: 1 };
      case 'true': return { out: lines, status: 0 };
    } throw new Error('unknown command ' + c);
  }
  function pipeline(cmds, input = LOG, pipefail = false) { let cur = input; const stages = [];
    cmds.forEach(cmd => { const r = runCmd(cmd, cur); stages.push({ cmd: cmd.join(' '), out: r.out, status: r.status }); cur = r.out; });
    const last = stages[stages.length - 1].status, fail = stages.map(s => s.status).filter(s => s).pop() || 0;
    return { stages, out: cur, status: pipefail ? fail : last };
  }
  // a && b || c — left to right, equal precedence; items: [name, status]
  function andOr(items) { let status = null; const ran = []; let op = null;
    items.forEach(it => { if (it === '&&' || it === '||') { op = it; return; }
      if (op === null || (op === '&&' && status === 0) || (op === '||' && status !== 0)) { ran.push(it[0]); status = it[1]; } });
    return { ran, status }; }
  // globbing: * ? [set] [!set]; a leading dot must be matched explicitly
  function globRe(p) { let s = '^'; for (let i = 0; i < p.length; i++) { const c = p[i]; if (c === '*') s += '[^/]*'; else if (c === '?') s += '[^/]'; else if (c === '[') { const j = p.indexOf(']', i + 2); let body = p.slice(i + 1, j); if (body[0] === '!') body = '^' + body.slice(1); s += '[' + body.replace(/\\/g, '\\\\') + ']'; i = j; } else s += c.replace(/[.+^${}()|\\]/g, '\\$&'); } return new RegExp(s + '$'); }
  const glob = (p, names) => names.filter(n => (n[0] !== '.' || p[0] === '.') && globRe(p).test(n)).sort(cLess);
  function globRec(p, n) { // independent recursive matcher for checking
    if (!p.length) return !n.length; const c = p[0];
    if (c === '*') return globRec(p.slice(1), n) || (n.length > 0 && n[0] !== '/' && globRec(p, n.slice(1)));
    if (!n.length) return false;
    if (c === '?') return n[0] !== '/' && globRec(p.slice(1), n.slice(1));
    if (c === '[') { const j = p.indexOf(']', 2); let body = p.slice(1, j), neg = false; if (body[0] === '!') { neg = true; body = body.slice(1); } let hit = false; for (let k = 0; k < body.length; k++) { if (body[k + 1] === '-' && k + 2 < body.length) { if (n[0] >= body[k] && n[0] <= body[k + 2]) hit = true; k += 2; } else if (body[k] === n[0]) hit = true; } return hit !== neg && globRec(p.slice(j + 1), n.slice(1)); }
    return c === n[0] && globRec(p.slice(1), n.slice(1)); }
  const FILES = ['app.log', 'app.log.1', 'error.log', 'notes.txt', 'report-2026.csv', 'report-2025.csv', 'run.sh', '.env', '.hidden.log', 'data1.csv', 'data2.csv', 'data10.csv'];
  const RWX = 'rwx';
  const permStr = o => [6, 3, 0].map(sh => [4, 2, 1].map((b, k) => (o >> sh) & b ? RWX[k] : '-').join('')).join('');
  const permOct = s => [0, 3, 6].reduce((acc, i) => acc * 8 + (s[i] !== '-' ? 4 : 0) + (s[i + 1] !== '-' ? 2 : 0) + (s[i + 2] !== '-' ? 1 : 0), 0);
  const umask = (m, dir) => (dir ? 0o777 : 0o666) & ~m;
  const oct = n => n.toString(8).padStart(3, '0');

  // ---------- NumPy-style arrays ----------
  const prod = s => s.reduce((a, b) => a * b, 1);
  const cStrides = (shape, item = 8) => { const st = Array(shape.length); let acc = item; for (let i = shape.length - 1; i >= 0; i--) { st[i] = acc; acc *= shape[i]; } return st; };
  const nd = (shape, fn) => ({ shape: shape.slice(), strides: cStrides(shape, 1), offset: 0, data: Array.from({ length: prod(shape) }, (_, i) => fn ? fn(i) : 0) });
  const at = (A, idx) => A.data[A.offset + idx.reduce((s, x, k) => s + x * A.strides[k], 0)];
  const transpose = A => ({ shape: A.shape.slice().reverse(), strides: A.strides.slice().reverse(), offset: A.offset, data: A.data });
  const isC = A => JSON.stringify(A.strides) === JSON.stringify(cStrides(A.shape, 1));
  const sliceCol = (A, j) => ({ shape: [A.shape[0]], strides: [A.strides[0]], offset: A.offset + j * A.strides[1], data: A.data }); // a view
  function bShape(a, b) { const n = Math.max(a.length, b.length), out = []; for (let i = 1; i <= n; i++) { const x = a[a.length - i] ?? 1, y = b[b.length - i] ?? 1; if (x !== y && x !== 1 && y !== 1) return null; out.unshift(Math.max(x, y)); } return out; }
  function bView(A, shape) { const k = shape.length - A.shape.length; return { shape: shape.slice(), offset: A.offset, data: A.data, strides: shape.map((s, i) => i < k ? 0 : A.shape[i - k] === 1 && s !== 1 ? 0 : A.strides[i - k]) }; } // broadcast = stride 0
  function idxIter(shape, f) { const n = prod(shape), idx = Array(shape.length).fill(0); for (let c = 0; c < n; c++) { f(idx.slice()); for (let d = shape.length - 1; d >= 0; d--) { if (++idx[d] < shape[d]) break; idx[d] = 0; } } }
  function bop(A, B, op) { const sh = bShape(A.shape, B.shape); if (!sh) throw new Error(`operands could not be broadcast together with shapes (${A.shape}) (${B.shape})`); const a = bView(A, sh), b = bView(B, sh), out = []; idxIter(sh, ix => out.push(op(at(a, ix), at(b, ix)))); return { shape: sh, strides: cStrides(sh, 1), offset: 0, data: out }; }
  function bopNaive(A, B, op) { // the rule stated directly: align right; size-1 or missing axes repeat
    const sh = bShape(A.shape, B.shape), out = []; if (!sh) return null;
    idxIter(sh, ix => { const pick = X => X.shape.map((s, k) => s === 1 ? 0 : ix[ix.length - X.shape.length + k]); out.push(op(at(A, pick(A)), at(B, pick(B)))); }); return out; }
  function reduce(A, axis, f = (x, y) => x + y, init = 0) { const sh = A.shape.filter((_, k) => k !== axis), out = []; idxIter(sh.length ? sh : [1], ix => { let acc = init; for (let t = 0; t < A.shape[axis]; t++) { const full = sh.length ? ix.slice() : []; full.splice(axis, 0, t); acc = f(acc, at(A, full)); } out.push(acc); }); return { shape: sh, data: out }; }
  const toNested = A => { const go = (d, pre) => d === A.shape.length ? at(A, pre) : Array.from({ length: A.shape[d] }, (_, i) => go(d + 1, pre.concat(i))); return go(0, []); };
  function sums(n = 1e6, v = 0.1) { let naive = 0; for (let i = 0; i < n; i++) naive += v;
    const pw = (lo, hi) => { if (hi - lo <= 8) { let s = 0; for (let i = lo; i < hi; i++) s += v; return s; } const m = (lo + hi) >> 1; return pw(lo, m) + pw(m, hi); };
    let s = 0, c = 0; for (let i = 0; i < n; i++) { const y = v - c, t = s + y; c = (t - s) - y; s = t; }
    return { exact: n * v, naive, pairwise: pw(0, n), kahan: s }; }

  // ---------- pandas-style frames ----------
  const SALES = [{ region: 'North', product: 'pens', units: 120, price: 1.5 }, { region: 'South', product: 'pens', units: 80, price: 1.5 }, { region: 'North', product: 'books', units: 30, price: 12 }, { region: 'East', product: 'pens', units: 60, price: 1.6 }, { region: 'South', product: 'books', units: 45, price: 11 }, { region: 'North', product: 'pens', units: 90, price: 1.4 }, { region: 'East', product: 'bags', units: 20, price: 25 }, { region: 'South', product: 'bags', units: 15, price: 24 }];
  const MANAGERS = [{ region: 'North', manager: 'M-01' }, { region: 'South', manager: 'M-02' }, { region: 'West', manager: 'M-03' }];
  function groupby(rows, key, col, agg) { const g = new Map(); rows.forEach(r => { const k = r[key]; if (!g.has(k)) g.set(k, []); g.get(k).push(r[col]); });
    const f = { sum: v => v.reduce((a, b) => a + b, 0), mean: v => v.reduce((a, b) => a + b, 0) / v.length, count: v => v.length, max: v => Math.max(...v), min: v => Math.min(...v) }[agg];
    return [...g.keys()].sort(cLess).map(k => [k, f(g.get(k))]); } // pandas sorts group keys by default
  function merge(L, R, on, how = 'inner') { const out = [], rk = R.map(r => r[on]);
    L.forEach(l => { const ms = R.filter(r => r[on] === l[on]); if (ms.length) ms.forEach(r => out.push(Object.assign({}, l, r))); else if (how === 'left' || how === 'outer') { const fill = {}; Object.keys(R[0]).forEach(c => { if (c !== on) fill[c] = null; }); out.push(Object.assign({}, l, fill)); } });
    if (how === 'outer') R.forEach(r => { if (!L.some(l => l[on] === r[on])) { const fill = {}; Object.keys(L[0]).forEach(c => { if (c !== on) fill[c] = null; }); out.push(Object.assign(fill, r)); } });
    return out; }
  function pivot(rows, idx, col, val, agg = 'sum') { const R = [...new Set(rows.map(r => r[idx]))].sort(cLess), C = [...new Set(rows.map(r => r[col]))].sort(cLess);
    return { index: R, columns: C, values: R.map(a => C.map(b => { const v = rows.filter(r => r[idx] === a && r[col] === b).map(r => r[val]); return v.length ? (agg === 'sum' ? v.reduce((x, y) => x + y, 0) : v.length) : null; })) }; }

  // ---------- Kubernetes ----------
  const NODES = [{ name: 'node-a', cpu: 4000, mem: 8192 }, { name: 'node-b', cpu: 4000, mem: 16384 }, { name: 'node-c', cpu: 2000, mem: 4096 }];
  const PODS = [{ name: 'api-1', cpu: 1000, mem: 2048 }, { name: 'api-2', cpu: 1000, mem: 2048 }, { name: 'db-0', cpu: 2000, mem: 8192 }, { name: 'worker-1', cpu: 1500, mem: 512 }, { name: 'worker-2', cpu: 1500, mem: 512 }, { name: 'cache-0', cpu: 500, mem: 4096 }, { name: 'batch-1', cpu: 2500, mem: 2048 }];
  function schedule(nodes, pods, strategy = 'least') { const used = Object.fromEntries(nodes.map(n => [n.name, { cpu: 0, mem: 0 }])), log = [];
    pods.forEach(p => { const fit = nodes.filter(n => used[n.name].cpu + p.cpu <= n.cpu && used[n.name].mem + p.mem <= n.mem);
      const score = n => { const fc = (n.cpu - used[n.name].cpu - p.cpu) / n.cpu, fm = (n.mem - used[n.name].mem - p.mem) / n.mem, least = (fc + fm) / 2 * 100; return Math.round(strategy === 'least' ? least : 100 - least); };
      const scores = fit.map(n => [n.name, score(n)]); let best = null; scores.forEach(s => { if (!best || s[1] > best[1]) best = s; });
      if (best) { used[best[0]].cpu += p.cpu; used[best[0]].mem += p.mem; }
      log.push({ pod: p.name, feasible: fit.map(n => n.name), scores, node: best ? best[0] : null, used: JSON.parse(JSON.stringify(used)) }); });
    return log; }
  const pctUp = (p, n) => Math.ceil(p * n / 100), pctDown = (p, n) => Math.floor(p * n / 100);
  function rolling(replicas = 4, surgePct = 25, unavailPct = 25) { const surge = pctUp(surgePct, replicas), unav = pctDown(unavailPct, replicas); if (!surge && !unav) throw new Error('maxSurge and maxUnavailable cannot both be 0');
    let old = replicas, oldReady = replicas, nw = 0, newReady = 0; const steps = [{ t: 0, create: 0, kill: 0, peak: old, old, nw, newReady, total: old, avail: old }];
    for (let t = 0; t < 50 && (old > 0 || newReady < replicas); t++) {
      const create = Math.max(0, Math.min(replicas + surge - (old + nw), replicas - nw)); nw += create; const peak = old + nw;
      const kill = Math.max(0, Math.min(old, (oldReady + newReady) - (replicas - unav))); old -= kill; oldReady -= kill;
      steps.push({ t: t + 1, create, kill, peak, old, nw, newReady, total: old + nw, avail: oldReady + newReady });
      newReady = nw; // pods created this round pass their readiness probe by the next round
    }
    steps.push({ t: steps.length, create: 0, kill: 0, peak: old + nw, old, nw, newReady, total: old + nw, avail: oldReady + newReady });
    return { surge, unav, steps }; }
  function hpa(current, metric, target, min = 1, max = 10, tol = 0.1) { const ratio = metric / target; if (Math.abs(ratio - 1) <= tol) return current; return Math.min(max, Math.max(min, Math.ceil(current * ratio))); }
  const CLUSTER = [{ name: 'web-7f9c-a', labels: { app: 'web', tier: 'front' }, ready: true }, { name: 'web-7f9c-b', labels: { app: 'web', tier: 'front' }, ready: true }, { name: 'web-7f9c-c', labels: { app: 'web', tier: 'front' }, ready: false }, { name: 'api-5d2e-a', labels: { app: 'api', tier: 'back' }, ready: true }, { name: 'web-canary', labels: { app: 'web', track: 'canary' }, ready: true }];
  const endpoints = (pods, sel) => pods.filter(p => p.ready && Object.entries(sel).every(([k, v]) => p.labels[k] === v)).map(p => p.name);
  function reconcile(desired, running) { const d = desired - running; return d > 0 ? { create: d, delete: 0 } : { create: 0, delete: -d }; }

  VCS.prgb = { LOG, runCmd, pipeline, andOr, globRe, glob, globRec, FILES, permStr, permOct, umask, oct, cLess,
    prod, cStrides, nd, at, transpose, isC, sliceCol, bShape, bView, bop, bopNaive, reduce, toNested, idxIter, sums,
    SALES, MANAGERS, groupby, merge, pivot, NODES, PODS, schedule, rolling, pctUp, pctDown, hpa, CLUSTER, endpoints, reconcile };
})();
