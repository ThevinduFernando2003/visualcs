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
