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
