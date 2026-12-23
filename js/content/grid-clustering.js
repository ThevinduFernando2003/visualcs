/* VisualCS content — grid-based clustering: quantising the space into cells, STING (statistical information grid: hierarchical cell statistics computed bottom-up, top-down query answering with pruning), CLIQUE (dense units per dimension, Apriori-style candidate generation of higher-dimensional dense units, clusters as connected dense units, minimal DNF descriptions) and the trade-offs of grid methods (sections A–M). Simulation: js/viz/grid-clustering.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const W = 10;
  /** A round blob, an elongated horizontal band and uniform noise in [0, 10)². */
  function data() {
    const r = VCS.rng(21), P = [], clip = v => Math.min(W - 1e-6, Math.max(0, v));
    for (let i = 0; i < 60; i++) P.push([clip(r.normal(2.5, 0.6)), clip(r.normal(7, 0.6))]);
    for (let i = 0; i < 70; i++) P.push([r.range(5.2, 9.2), clip(r.normal(2.5, 0.45))]);
    for (let i = 0; i < 30; i++) P.push([r.range(0, W), r.range(0, W)]);
    return P;
  }
  const P = data();
  /* ---- STING ---- */
  /** Statistics of a set of points for attribute x (index 0) plus count. */
  function stats(pts) { const n = pts.length; if (!n) return { n: 0, m: 0, s: 0, min: null, max: null }; const m = pts.reduce((a, p) => a + p[0], 0) / n; return { n, m, s: Math.sqrt(pts.reduce((a, p) => a + (p[0] - m) ** 2, 0) / n), min: Math.min(...pts.map(p => p[0])), max: Math.max(...pts.map(p => p[0])) }; }
  /** Combine child statistics into the parent's (no access to the raw points). */
  function merge(ch) { const n = ch.reduce((a, c) => a + c.n, 0); if (!n) return { n: 0, m: 0, s: 0, min: null, max: null }; const m = ch.reduce((a, c) => a + c.m * c.n, 0) / n, e2 = ch.reduce((a, c) => a + (c.s * c.s + c.m * c.m) * c.n, 0) / n, nz = ch.filter(c => c.n); return { n, m, s: Math.sqrt(Math.max(0, e2 - m * m)), min: Math.min(...nz.map(c => c.min)), max: Math.max(...nz.map(c => c.max)) }; }
  /** Build the hierarchy: level L has 2^L × 2^L cells; the bottom level from points, upper levels by merging. */
  function sting(D = P, depth = 3) {
    const g = 1 << depth, cw = W / g, bottom = [];
    for (let i = 0; i < g; i++) { bottom.push([]); for (let j = 0; j < g; j++) bottom[i].push(stats(D.filter(p => Math.floor(p[0] / cw) === i && Math.floor(p[1] / cw) === j))); }
    const levels = [bottom];
    for (let L = depth - 1; L >= 0; L--) { const prev = levels[0], m = 1 << L, cur = []; for (let i = 0; i < m; i++) { cur.push([]); for (let j = 0; j < m; j++) cur[i].push(merge([prev[2 * i][2 * j], prev[2 * i + 1][2 * j], prev[2 * i][2 * j + 1], prev[2 * i + 1][2 * j + 1]])); } levels.unshift(cur); }
    return { levels, depth, size: L => W / (1 << L) };
  }
  /** Top-down query: cells whose density (points per unit area) ≥ delta at the bottom level. A cell is pruned when even all its points packed into one bottom cell could not reach delta. */
  function query(S, delta) {
    const a = S.size(S.depth) ** 2, need = delta * a, log = []; let cand = [[0, 0]];
    for (let L = 0; L <= S.depth; L++) {
      const keep = [], drop = []; cand.forEach(([i, j]) => (S.levels[L][i][j].n >= need ? keep : drop).push([i, j])); log.push({ L, keep, drop });
      if (L < S.depth) cand = keep.flatMap(([i, j]) => [[2 * i, 2 * j], [2 * i + 1, 2 * j], [2 * i, 2 * j + 1], [2 * i + 1, 2 * j + 1]]);
    }
    const examined = log.reduce((s, l) => s + l.keep.length + l.drop.length, 0), total = [0, 1, 2, 3].slice(0, S.depth + 1).reduce((s, L) => s + 4 ** L, 0);
    return { log, cells: log[S.depth].keep, examined, total, need };
  }
  /* ---- CLIQUE ---- */
  /** ξ intervals per dimension, density threshold τ (points per unit). */
  function clique(D = P, xi = 10, tau = 8) {
    const w = W / xi, u = (v) => Math.min(xi - 1, Math.floor(v / w));
    const hx = Array(xi).fill(0), hy = Array(xi).fill(0); D.forEach(p => { hx[u(p[0])]++; hy[u(p[1])]++; });
    const dx = hx.map((c, i) => (c >= tau ? i : -1)).filter(i => i >= 0), dy = hy.map((c, i) => (c >= tau ? i : -1)).filter(i => i >= 0);
    const count = (i, j) => D.filter(p => u(p[0]) === i && u(p[1]) === j).length;
    const cand = dx.flatMap(i => dy.map(j => ({ i, j, n: count(i, j) }))), dense = cand.filter(c => c.n >= tau);
    /* connected components of dense 2-D units (sharing a face) */
    const key = (i, j) => i + ',' + j, set = new Map(dense.map(c => [key(c.i, c.j), c])), comp = new Map(); let nc = 0;
    dense.forEach(c => { if (comp.has(key(c.i, c.j))) return; const st = [c]; comp.set(key(c.i, c.j), nc); while (st.length) { const q = st.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const k2 = key(q.i + a, q.j + b); if (set.has(k2) && !comp.has(k2)) { comp.set(k2, nc); st.push(set.get(k2)); } }); } nc++; });
    const clusters = [...Array(nc)].map((_, c) => dense.filter(d => comp.get(key(d.i, d.j)) === c));
    /* greedy cover by maximal rectangles → DNF description */
    const describe = cl => { const left = new Set(cl.map(c => key(c.i, c.j))), has = (i, j) => cl.some(c => c.i === i && c.j === j), rects = []; while (left.size) { const [s0] = left, [i0, j0] = s0.split(',').map(Number); let i1 = i0; while (has(i1 + 1, j0)) i1++; let j1 = j0; const rowOK = j => { for (let i = i0; i <= i1; i++) if (!has(i, j)) return false; return true; }; while (rowOK(j1 + 1)) j1++; let jb = j0; while (rowOK(jb - 1)) jb--; rects.push([i0 * w, (i1 + 1) * w, jb * w, (j1 + 1) * w]); for (let i = i0; i <= i1; i++) for (let j = jb; j <= j1; j++) left.delete(key(i, j)); } return rects; };
    return { xi, tau, w, hx, hy, dx, dy, cand, dense, clusters, desc: clusters.map(describe), points: clusters.map(cl => cl.reduce((s, c) => s + c.n, 0)) };
  }
  const dnf = rs => rs.map(([a, b, c, d]) => `(${a} ≤ x < ${b} ∧ ${c} ≤ y < ${d})`).join(' ∨ ');
  VCS.gridc = { W, data, P, stats, merge, sting, query, clique, dnf };

  const f2 = v => v.toFixed(2);
  VCS.defineTopic('grid-clustering', {
    tagline: 'Stop comparing points with points: lay a <b>grid</b> over the space and work with <b>cells</b>. <b>STING</b> keeps statistics in a hierarchy of cells and answers density queries top-down, pruning whole regions; <b>CLIQUE</b> finds <b>dense units</b> one dimension at a time, grows them Apriori-style into higher dimensions and describes each cluster as a short logical formula.',
    A: {
      what: 'Grid-based clustering quantises the object space into a finite number of cells and performs all clustering operations on the cells, so processing time depends on the number of cells rather than the number of objects. STING (STatistical INformation Grid; Wang, Yang and Muntz, 1997) divides the spatial area into rectangular cells at several resolution levels: each cell at one level is split into four (or more) child cells at the next. For every cell it precomputes statistical parameters — count n, mean m, standard deviation s, min, max and the type of distribution (normal, uniform, …) — for each attribute. Bottom-level parameters are computed from the data; higher-level ones are computed from their children alone: n = Σnᵢ, m = Σnᵢmᵢ/n, s = √(Σnᵢ(sᵢ² + mᵢ²)/n − m²), min = min(minᵢ), max = max(maxᵢ). A query (for example “regions with at least δ objects per unit area”) is answered top-down: start at a coarse layer, decide for each cell whether it is relevant (STING uses the statistics and a confidence interval), remove irrelevant cells, and examine only the children of relevant cells at the next level; at the bottom, connected relevant cells form the answer, and raw data are retrieved only if needed. STING is query-independent, easy to parallelise and to update incrementally, and runs in O(K) for K bottom cells after one O(n) pass; but all cluster boundaries are horizontal or vertical, and quality depends on the granularity of the lowest level. CLIQUE (CLustering In QUEst; Agrawal et al., 1998) is both grid-based and density-based, and finds clusters in subspaces of high-dimensional data. It partitions each dimension into ξ equal intervals, giving units; a unit is dense if the fraction (or number) of objects in it exceeds a threshold τ. It uses the Apriori property — a k-dimensional unit can only be dense if all its (k − 1)-dimensional projections are dense — to generate candidate k-dimensional units by joining dense (k − 1)-dimensional units that share k − 2 dimensions, then counts them. A cluster is a maximal set of connected dense units in a subspace (connected = sharing a common face). Each cluster is then described by a minimal cover of maximal regions (axis-parallel rectangles), written as a DNF expression such as (6 ≤ x &lt; 9 ∧ 2 ≤ y &lt; 3). CLIQUE scales linearly with the data size, is insensitive to the order of input, finds clusters in subspaces automatically and produces interpretable descriptions; but accuracy may suffer because of the simple grid, and the results depend on ξ and τ.',
      why: 'Distance-based methods cost O(n²) or need many iterations; grid methods make one pass over the data and then work with a fixed number of cells, which suits huge spatial databases and high-dimensional subspace search. Exams ask you to describe STING’s hierarchy and query processing, CLIQUE’s steps with the Apriori principle, and the strengths and weaknesses of both.',
      problem: 'Cluster very large or high-dimensional data quickly by summarising it in grid cells, and find dense regions in subspaces.',
      where: 'Spatial databases and GIS (density queries over maps), sensor and trajectory data, high-dimensional subspace clustering in bioinformatics and customer data, multi-resolution analysis (WaveCluster), OLAP-style summaries.',
      happens: 'STING: grid at several levels → bottom statistics from data → parent statistics from children → query top-down, pruning irrelevant cells → connected relevant cells. CLIQUE: ξ intervals per dimension → dense 1-D units → candidate 2-D (…k-D) units from dense projections → count, keep dense → connect into clusters → minimal DNF description.',
      model: '<b>Population maps:</b> instead of measuring the distance between every pair of houses, a country publishes the population of each province, each district and each town (STING’s hierarchy). To find crowded areas, you skip any province whose population is too small to contain a crowded town. CLIQUE is like noticing that crowded towns can only lie on crowded roads in both directions — check the roads first, then only their crossings.',
      outcomes: ['Explain how grid methods quantise space and why their cost depends on cells.', 'Compute parent cell statistics from child statistics in STING.', 'Answer a density query top-down with pruning.', 'Apply CLIQUE: dense units, Apriori-style candidates, connected clusters, DNF descriptions.', 'Compare STING and CLIQUE with partitioning and density-based methods.']
    },
    B: {
      title: 'A blob, a band and some noise',
      story: 'One hundred and sixty points lie in a 10 × 10 square: a round blob of 60 around (2.5, 7), a horizontal band of 70 between x = 5.2 and 9.2 at y ≈ 2.5, and 30 scattered points. STING lays grids of 1, 4, 16 and 64 cells over the square; only the 64 bottom cells are counted from the data, the other 21 come from adding up their children. Asked for regions holding at least 4 points per unit area, it starts with the single top cell and keeps only cells that could still contain such a region, examining 45 of the 85 cells to find the dense bottom cells. CLIQUE cuts each axis into 10 intervals and calls a unit dense if it holds at least 8 points. Along x, the dense intervals are where the blob and the band sit; along y, the same. Only the crossings of dense x- and dense y-intervals can be dense in 2-D — the Apriori principle — so just those candidates are counted. The dense units fall into two connected groups: the blob and the band, each described by a short formula such as (6 ≤ x &lt; 9 ∧ 2 ≤ y &lt; 3).',
      life: [['🗺️', 'Population of every province, district and town', 'STING hierarchy.'], ['✂️', 'Skip provinces too small to hold a crowded town', 'Pruning.'], ['🛣️', 'Crowded crossings lie on crowded roads', 'Apriori property.'], ['🧩', 'Neighbouring crowded blocks form a city', 'Connected dense units.'], ['📝', '“Between 5th and 9th Street, 2nd and 3rd Avenue”', 'DNF description.']],
      tech: [['Cell', 'Grid unit', ''], ['STING statistics', 'n, mean, s, min, max, distribution', ''], ['Dense unit', 'Count ≥ τ', ''], ['Apriori property', 'Dense ⇒ all projections dense', ''], ['DNF description', 'OR of axis-parallel boxes', '']],
      map: [['Province / district / town', 'Levels of cells', ''], ['Population totals', 'Cell statistics', ''], ['Crowded roads', 'Dense 1-D units', ''], ['Street description', 'Minimal cover', '']],
      reality: 'Spatial databases build similar multi-resolution summaries (quad-trees, geohash grids); CLIQUE inspired a family of subspace clustering methods such as ENCLUS, MAFIA and SUBCLU.'
    },
    C: {
      intro: 'Quantise → summarise cells → work with cells only.',
      math: `<div class="formula">STING parent: n = Σnᵢ, m = Σnᵢmᵢ / n, s = √(Σnᵢ(sᵢ² + mᵢ²)/n − m²), min = min minᵢ, max = max maxᵢ &nbsp;&nbsp; cost O(K) after one O(n) pass</div>
        <div class="formula" style="font-size:1rem">CLIQUE: unit dense ⇔ count ≥ τ &nbsp;&nbsp; k-D unit dense ⇒ every (k−1)-D projection dense &nbsp;&nbsp; cluster = maximal connected dense units &nbsp;&nbsp; description = ⋁ (aᵢ ≤ x &lt; bᵢ ∧ cᵢ ≤ y &lt; dᵢ)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'STING and CLIQUE', desc: 'Both quantise space into a grid. STING stores statistics in a cell hierarchy built bottom-up and answers queries top-down with pruning. CLIQUE finds dense units per dimension, generates higher-dimensional candidates with the Apriori property, connects dense units into clusters and describes them in DNF.',
        nodes: [['grid', 10, 70, 140, 60, 'Grid', 'quantise space', 'slate'], ['sb', 200, 10, 190, 56, 'STING bottom-up', 'child → parent stats', 'blue'], ['sq', 440, 10, 190, 56, 'STING top-down', 'query, prune cells', 'blue'], ['c1', 200, 130, 190, 56, 'CLIQUE 1-D', 'dense units', 'amber'], ['ck', 440, 130, 190, 56, 'CLIQUE k-D', 'Apriori candidates', 'purple'], ['cc', 680, 130, 190, 56, 'Connect', 'clusters', 'green'], ['ans', 680, 10, 190, 56, 'Relevant cells', 'query answer', 'green'], ['dnf', 920, 130, 170, 56, 'DNF description', 'minimal cover', 'red']],
        edges: [['grid', 'sb', ''], ['sb', 'sq', ''], ['sq', 'ans', ''], ['grid', 'c1', ''], ['c1', 'ck', 'join'], ['ck', 'cc', ''], ['cc', 'dnf', '']]
      },
      legend: [['blue', 'STING'], ['amber', '1-D units'], ['purple', 'Candidates'], ['green', 'Clusters / answer'], ['red', 'Description']]
    },
    D: {
      intro: 'Step through STING’s four levels and a top-down density query, then CLIQUE’s 1-D histograms, 2-D candidate units, dense units, clusters and their DNF descriptions.',
      whatif: 'Raise τ: fewer intervals are dense, so fewer candidates, and the band may break into pieces. Lower δ in the STING query: more cells survive pruning.',
      reality: 'All counts and statistics come from the plotted points; parent statistics computed from children are checked against direct computation.'
    },
    E: [
      ['Grid quantisation', 'Cells instead of points.', 'Cost independent of n after one pass.', 'Granularity', 'Data, cell size', 'Grid', 'STING.'],
      ['STING hierarchy', 'Cell statistics bottom-up.', 'Precomputed summaries.', 'Mergeable statistics', 'Bottom cells', 'All levels', 'Query.'],
      ['STING query', 'Top-down relevance, pruning.', 'Fast answers.', 'Prune irrelevant cells', 'Query, hierarchy', 'Relevant cells', 'CLIQUE.'],
      ['CLIQUE dense units', 'ξ intervals, threshold τ.', 'Find dense 1-D units.', 'Density per unit', 'Data', 'Dense units', 'Candidates.'],
      ['Apriori candidates and clusters', 'Join, count, connect.', 'Subspace clusters.', 'Monotonicity', 'Dense (k−1)-D units', 'Clusters', 'Describe.'],
      ['Descriptions and trade-offs', 'Minimal DNF cover; pros and cons.', 'Interpretability.', 'Axis-parallel boxes', 'Clusters', 'Formula', 'Done.']
    ],
    F: [
      { term: 'Grid-based clustering', alias: ['grid based clustering', 'grid-based method', 'quantise', 'cell', 'wavecluster'], def: 'Clustering performed on a grid of cells that quantises the object space.', purpose: 'Speed independent of the number of objects.', how: 'One pass to assign objects to cells; then work on cells.', example: 'STING, CLIQUE, WaveCluster.', related: 'Density-based clustering', deep: '<p>WaveCluster applies a wavelet transform to the grid to find clusters at several resolutions.</p>' },
      { term: 'STING', alias: ['sting', 'statistical information grid'], def: 'A hierarchical grid storing statistical parameters in every cell.', purpose: 'Answer spatial queries quickly.', how: 'Bottom statistics from data; parent statistics from children; top-down queries.', example: '1, 4, 16, 64 cells.', related: 'Quad-tree', deep: '<p>Statistics include count, mean, standard deviation, min, max and distribution type.</p>' },
      { term: 'Mergeable cell statistics', alias: ['cell statistics', 'parent statistics', 'aggregate statistics'], def: 'Parameters of a parent cell computed only from its children’s parameters.', purpose: 'Build higher levels without rescanning data.', how: 'n = Σnᵢ; m = Σnᵢmᵢ/n; s² = Σnᵢ(sᵢ² + mᵢ²)/n − m².', example: 'Checked against direct computation on this page.', related: 'Distributive measures', deep: '<p>Count, sum, min and max are distributive; mean and variance are algebraic (computable from a fixed number of distributive values).</p>' },
      { term: 'Top-down query processing', alias: ['top down', 'relevant cell', 'irrelevant cell', 'pruning', 'confidence interval'], def: 'Start at a coarse level, keep relevant cells and refine only them.', purpose: 'Avoid examining every bottom cell.', how: 'Relevance from cell statistics (with a confidence interval in STING).', example: '45 of 85 cells examined.', related: 'Index search', deep: '<p>Here a cell is pruned when even all its points packed into one bottom cell could not reach the density threshold, so pruning never loses an answer.</p>' },
      { term: 'CLIQUE', alias: ['clique', 'clustering in quest', 'subspace clustering', 'dense unit'], def: 'Grid- and density-based subspace clustering using dense units and the Apriori property.', purpose: 'Find clusters in subspaces of high-dimensional data.', how: 'Dense 1-D units → candidate k-D units → dense k-D units → connect → describe.', example: 'Two clusters: blob and band.', related: 'Apriori', deep: '<p>A unit is dense if the fraction of objects in it exceeds the threshold τ.</p>' },
      { term: 'Apriori property in CLIQUE', alias: ['monotonicity', 'apriori principle', 'candidate unit', 'projection'], def: 'If a k-dimensional unit is dense, all its (k−1)-dimensional projections are dense.', purpose: 'Prune candidate units.', how: 'Join dense (k−1)-D units sharing k−2 dimensions.', example: '2-D candidates only where a dense x-interval meets a dense y-interval.', related: 'Apriori itemsets', deep: '<p>Exactly the same downward-closure argument as frequent itemsets.</p>' },
      { term: 'Minimal description (DNF)', alias: ['dnf', 'minimal cover', 'maximal region', 'cluster description'], def: 'A cluster described as an OR of maximal axis-parallel regions.', purpose: 'Interpretable clusters.', how: 'Greedy cover with maximal rectangles (finding the minimum cover is NP-hard).', example: '(6 ≤ x < 9 ∧ 2 ≤ y < 3).', related: 'Decision rules', deep: '<p>CLIQUE uses a greedy heuristic because the minimal cover problem is NP-hard.</p>' }
    ],
    G: function () {
      const G = VCS.gridc, S = G.sting(), q = G.query(S, 4), c = G.clique(), top = S.levels[0][0][0], chk = G.stats(G.P);
      const L1 = S.levels[1];
      return {
        intro: '160 points in [0, 10)²: a blob of 60 around (2.5, 7), a band of 70 at y ≈ 2.5 for 5.2 ≤ x ≤ 9.2, and 30 uniform points. STING: 4 levels (1, 4, 16, 64 cells). CLIQUE: ξ = 10, τ = 8.',
        steps: [
          ['STING statistics (attribute x)', `<div class="calc">level 1 counts: ${L1.map(col => col.map(s => s.n).join(' / ')).join(' | ')}\ntop cell from children: n = ${top.n}, mean x = ${f2(top.m)}, s = ${f2(top.s)}, min ${f2(top.min)}, max ${f2(top.max)}\ndirect from the data:   n = ${chk.n}, mean x = ${f2(chk.m)}, s = ${f2(chk.s)}</div>`],
          ['STING query: density ≥ 4 per unit²', `<div class="calc">bottom cell area ${f2(S.size(3) ** 2)} → a cell needs n ≥ ${f2(q.need)}\n${q.log.map(l => `level ${l.L}: keep ${l.keep.length}, prune ${l.drop.length}`).join('\n')}\nexamined ${q.examined} of ${q.total} cells → ${q.cells.length} dense bottom cells</div>`],
          ['CLIQUE 1-D dense units', `<div class="calc">x counts: ${c.hx.join(' ')} → dense ${c.dx.map(i => `[${i},${i + 1})`).join(' ')}\ny counts: ${c.hy.join(' ')} → dense ${c.dy.map(i => `[${i},${i + 1})`).join(' ')}</div>`],
          ['CLIQUE 2-D units', `<div class="calc">${c.cand.length} candidates (dense x × dense y) instead of 100 cells\n${c.dense.length} dense: ${c.dense.map(u => `(${u.i},${u.j}):${u.n}`).join(' ')}</div>`],
          ['Clusters and descriptions', `<div class="calc">${c.clusters.map((cl, j) => `cluster ${j + 1}: ${cl.length} units, ${c.points[j]} points\n  ${G.dnf(c.desc[j])}`).join('\n')}</div>`]
        ],
        result: `<p>STING answers the density query after examining ${q.examined} of ${q.total} cells; CLIQUE finds ${c.clusters.length} clusters from ${c.cand.length} candidate units, each described by axis-parallel boxes.</p>`,
        interpret: 'Neither method ever compares two points: everything is done with cell counts, so the cost depends on the grid, not on the 160 points.',
        tryit: ['Two child cells: n = 10, mean 2, s = 1 and n = 30, mean 4, s = 1. Parent mean and s?', '<div class="calc">m = (20 + 120)/40 = <span class="hl">3.5</span>; s² = (10·5 + 30·17)/40 − 12.25 = 1.75 → s ≈ <span class="hl">1.32</span></div>'],
        verify: { top: [top.n, top.m, top.s, top.min, top.max], direct: [chk.n, chk.m, chk.s, chk.min, chk.max], examined: q.examined, cells: q.cells.length, clusters: c.clusters.length, points: c.points, cand: c.cand.length, dense: c.dense.length }
      };
    },
    H: {
      tables: [
        { title: 'STING vs CLIQUE', head: ['', 'STING', 'CLIQUE'], rows: [['Grid', 'Hierarchical, multi-resolution', 'Flat, ξ intervals per dimension'], ['Stored per cell', 'n, mean, s, min, max, distribution', 'Count'], ['Main idea', 'Query top-down with pruning', 'Dense units + Apriori property'], ['Subspaces', 'No', 'Yes, automatically'], ['Output', 'Relevant cells / regions', 'Clusters + DNF descriptions'], ['Weakness', 'Axis-parallel boundaries', 'Depends on ξ and τ; coarse boundaries']] },
        { title: 'Grid vs other clustering families', head: ['', 'Partitioning (k-means)', 'Density (DBSCAN)', 'Grid (STING, CLIQUE)'], rows: [['Cost', 'O(nkt)', 'O(n log n) with index', 'O(n) + O(cells)'], ['Cluster shapes', 'Convex', 'Arbitrary', 'Unions of cells'], ['Needs k', 'Yes', 'No', 'No'], ['Parameters', 'k', 'ε, MinPts', 'Cell size, threshold']] }
      ],
      choose: { options: ['STING', 'CLIQUE', 'k-means'], questions: [['Repeated density queries over a huge spatial database', [3, 1, 0], [1, 0, 0], 'Precomputed hierarchy.'], ['Clusters that exist only in a few of 50 dimensions', [0, 3, 0], [0, 1, 0], 'Subspace search.'], ['Small data, k known, round clusters', [0, 0, 3], [0, 0, 1], 'Simple partitioning.']] }
    },
    I: {
      adv: [['Fast', 'One pass, then cells.'], ['Incremental and parallel', 'Cells update independently.'], ['Subspace clusters (CLIQUE)', 'High-dimensional data.'], ['Interpretable', 'DNF descriptions.']],
      dis: [['Axis-parallel boundaries', 'No diagonal edges.'], ['Granularity trade-off', 'Coarse: inaccurate; fine: many cells.'], ['Parameter sensitive', 'ξ, τ, cell size.']],
      lim: [['Curse of dimensionality', 'Cells grow exponentially in full space.'], ['Uniform intervals', 'Ignore data distribution.'], ['Minimal cover is NP-hard', 'Greedy descriptions.']],
      apps: [['Spatial density queries', ''], ['Subspace clustering', ''], ['Sensor grids', ''], ['Multi-resolution summaries', '']]
    },
    J: {
      defs: [['Grid-based clustering', `Clustering on a ${kw('grid of cells')} that quantises the space, so cost depends on the number of cells.`], ['STING', `A ${kw('hierarchical statistical grid')} whose cells store count, mean, standard deviation, min, max and distribution type.`], ['Dense unit (CLIQUE)', `A grid unit whose ${kw('count exceeds the threshold τ')}.`]],
      two: [['How are STING’s higher-level statistics computed?', `<p>From the ${kw('children’s statistics')} only, e.g. n = Σnᵢ, m = Σnᵢmᵢ/n.</p>`], ['Which property does CLIQUE borrow from Apriori?', `<p>A dense k-D unit has ${kw('all (k−1)-D projections dense')}.</p>`], ['Main weakness of STING?', `<p>Cluster boundaries are ${kw('only horizontal or vertical')}.</p>`]],
      five: [['Describe STING’s query-answering procedure.', '<p>Start at a pre-selected coarse layer; for each cell compute relevance (confidence interval) from its statistics; drop irrelevant cells; go down using only children of relevant cells; at the bottom, combine relevant cells (retrieve data if needed).</p>'], ['List the steps of CLIQUE.', '<p>Partition each dimension into ξ intervals; find dense 1-D units; generate candidate k-D units from dense (k−1)-D units (Apriori), count and keep dense; connect dense units into clusters; produce a minimal DNF description.</p>']],
      ten: [['Explain STING and CLIQUE with an example, including how statistics are aggregated and how candidate units are generated, and compare them.', '<p>Cell hierarchy with mergeable statistics and top-down pruning; dense units, Apriori candidates, connected components, DNF; table of strengths and weaknesses.</p>']],
      numerical: [['A 2-D space has 10 intervals per dimension. Dense x-intervals: 4, dense y-intervals: 3. How many 2-D candidates?', '<div class="calc">4 × 3 = <span class="hl">12</span> (instead of 100)</div>'], ['Children counts 12, 0, 7, 21. Parent count?', '<div class="calc"><span class="hl">40</span></div>']],
      marks: '<ul class="mb-0"><li>Grid idea: 2.</li><li>STING: 4.</li><li>CLIQUE: 4.</li></ul>',
      keywords: ['grid', 'cell', 'STING', 'statistical parameters', 'hierarchy', 'top-down query', 'CLIQUE', 'dense unit', 'Apriori property', 'subspace', 'connected units', 'DNF']
    },
    K: [
      { t: 'mcq', q: 'The cost of grid-based clustering mainly depends on…', o: ['The number of objects', 'The number of cells', 'The number of clusters', 'The number of iterations'], a: 1, why: 'After one pass, only cells are processed.', no: ['Only the first pass.', null, 'Not directly.', 'No iterations.'] },
      { t: 'tf', q: 'True or false: in STING, parent cell statistics can be computed from the children’s statistics without the raw data.', a: true, why: 'Mergeable statistics.' },
      { t: 'num', q: 'Children counts 5, 15, 0, 20. Parent count?', a: 40, tol: 0, why: 'Sum.' },
      { t: 'fill', q: 'CLIQUE uses the ____ property: a k-D unit can be dense only if all its (k−1)-D projections are dense.', a: ['apriori', 'Apriori'], why: 'Downward closure.' },
      { t: 'mcq', q: 'A weakness of STING is that…', o: ['It needs k', 'Cluster boundaries are only horizontal or vertical', 'It rescans the data for every query', 'It cannot be parallelised'], a: 1, why: 'Grid cells.', no: ['No k.', null, 'Precomputed statistics.', 'Easy to parallelise.'] },
      { t: 'scn', q: 'Clusters exist only in 3 of 40 attributes. Which method is designed for this?', o: ['STING', 'CLIQUE', 'k-means', 'Single-link'], a: 1, why: 'Subspace clustering.', no: ['Full space.', null, 'Full space.', 'Full space.'] },
      { t: 'order', q: 'Order CLIQUE.', o: ['Partition each dimension into intervals', 'Find dense 1-D units', 'Generate and count candidate higher-dimensional units', 'Connect dense units and describe clusters'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['STING', 'Hierarchical cell statistics'], ['CLIQUE', 'Dense units in subspaces'], ['WaveCluster', 'Wavelet transform of the grid'], ['DNF', 'Cluster description']], why: 'Terms.' },
      { t: 'num', q: 'Two child cells: n = 10, mean 2 and n = 30, mean 4. Parent mean?', a: 3.5, tol: 0.001, why: '(20 + 120)/40.' },
      { t: 'tf', q: 'True or false: CLIQUE’s result depends on the order in which objects are read.', a: false, why: 'Counts do not depend on order.' },
      { t: 'mcq', q: 'In CLIQUE, two dense units are connected if they…', o: ['Have the same count', 'Share a common face', 'Are in the same dimension', 'Overlap a centroid'], a: 1, why: 'Adjacent units.', no: ['Irrelevant.', null, 'All units are.', 'No centroids.'] }
    ],
    L: { scenario: 'Explain grid-based clustering using STING and CLIQUE.', model: '<p>“Grid-based methods <b>quantise the space into cells</b> and cluster the cells, so after one pass the cost depends on the number of cells, not objects. <b>STING</b> builds a <b>hierarchy</b> of cells; each stores <b>count, mean, standard deviation, min, max and distribution type</b>. Bottom statistics come from the data and parent statistics are <b>computed from the children</b>. Queries are answered <b>top-down</b>: relevant cells are refined, irrelevant ones pruned. It is fast, incremental and parallel, but boundaries are axis-parallel. <b>CLIQUE</b> splits each dimension into ξ intervals; units with more than τ objects are <b>dense</b>. Using the <b>Apriori property</b>, candidate k-dimensional units are generated only from dense (k−1)-dimensional ones; dense units that <b>share a face</b> form clusters, described by a minimal <b>DNF</b> cover. It finds clusters in <b>subspaces</b> and scales linearly, but depends on ξ and τ.”</p>', checklist: ['Quantisation and cost', 'STING statistics', 'Bottom-up aggregation', 'Top-down query', 'Dense units', 'Apriori property', 'Connected units and DNF', 'Strengths and weaknesses'] },
    M: {
      myths: [['Grid methods compare points pairwise.', 'They work only with cells.', ''], ['STING rescans data for each level.', 'Upper levels come from children.', ''], ['CLIQUE checks every k-D cell.', 'Only candidates whose projections are dense.', ''], ['Grid clusters can have any boundary.', 'Unions of axis-parallel cells.', ''], ['Finer grids are always better.', 'More cells, sparser counts, more cost.', '']],
      sheet: { def: 'Clustering on quantised cells.', flow: 'STING: bottom stats → merge up → query down with pruning. CLIQUE: dense 1-D → Apriori candidates → dense k-D → connect → DNF', points: ['Cost ~ cells.', 'n = Σnᵢ, m = Σnᵢmᵢ/n.', 'Dense ⇔ count ≥ τ.', 'Dense k-D ⇒ dense projections.', 'Axis-parallel boundaries.'], keywords: ['STING', 'CLIQUE', 'dense unit', 'Apriori', 'DNF'], formula: 's² = Σnᵢ(sᵢ² + mᵢ²)/n − m²' }
    }
  });
})();
