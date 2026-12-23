/* VisualCS content — evaluating clustering: assessing clustering tendency with the Hopkins statistic, choosing the number of clusters (rule of thumb, elbow method, cross-validation), intrinsic quality with the silhouette coefficient, and extrinsic quality against ground truth (purity, BCubed precision and recall, Rand index) with the four criteria of a good extrinsic measure (sections A–M). Simulation: js/viz/cluster-evaluation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /** Three overlapping Gaussian blobs with ground-truth labels. */
  function data(sd = 0.75) { const r = VCS.rng(11), C = [[2, 2], [6.2, 2.6], [4, 6.2]], P = [], T = []; C.forEach((c, k) => { for (let i = 0; i < 25; i++) { P.push([r.normal(c[0], sd), r.normal(c[1], sd)]); T.push(k); } }); return { P, T }; }
  /** Best of six k-means++ runs. */
  function km(P, k) { let best = null; for (let s = 1; s <= 6; s++) { const tr = VCS.algo.kmeansTrace(P, k, { seed: s, init: 'kpp', maxIter: 40 }), f = tr[tr.length - 1]; if (!best || f.wcss < best.wcss - 1e-9) best = { lab: f.lab.slice(), C: f.C, wcss: f.wcss }; } return best; }
  /** Silhouette: a = mean distance to own cluster, b = smallest mean distance to another cluster, s = (b − a)/max(a, b). */
  function silhouette(P, lab) {
    const ks = [...new Set(lab)];
    const per = P.map((p, i) => {
      const own = P.filter((q, j) => j !== i && lab[j] === lab[i]); if (!own.length) return { a: 0, b: 0, s: 0, nb: -1 };
      const a = own.reduce((t, q) => t + d(p, q), 0) / own.length; let b = Infinity, nb = -1;
      ks.filter(c => c !== lab[i]).forEach(c => { const o = P.filter((q, j) => lab[j] === c), m = o.reduce((t, q) => t + d(p, q), 0) / o.length; if (m < b) { b = m; nb = c; } });
      return { a, b, s: (b - a) / Math.max(a, b), nb };
    });
    return { per, mean: per.reduce((t, x) => t + x.s, 0) / per.length };
  }
  /** Hopkins statistic (Han's convention): H = Σy / (Σx + Σy); x = uniform point → nearest data point, y = data point → nearest other data point. ≈ 0.5 uniform, → 0 clustered. */
  function hopkins(P, m = 20, seed = 3) {
    const r = VCS.rng(seed), xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), U = [];
    for (let i = 0; i < m; i++) U.push([r.range(x0, x1), r.range(y0, y1)]);
    const pick = new Set(); while (pick.size < m) pick.add(Math.floor(r.next() * P.length)); const qi = [...pick];
    const near = (u, skip) => { let b = Infinity, bi = -1; P.forEach((p, j) => { if (j === skip) return; const v = d(u, p); if (v < b) { b = v; bi = j; } }); return [b, bi]; };
    const X = U.map(u => near(u, -1)), Y = qi.map(i => near(P[i], i)), sx = X.reduce((a, b) => a + b[0], 0), sy = Y.reduce((a, b) => a + b[0], 0);
    return { U, qi, X, Y, sx, sy, H: sy / (sx + sy), box: [x0, x1, y0, y1] };
  }
  function uniform(n = 75, seed = 5) { const r = VCS.rng(seed); return Array.from({ length: n }, () => [r.range(0.5, 7.8), r.range(0.5, 7.8)]); }
  function contingency(lab, T) { const ks = [...new Set(lab)].sort((a, b) => a - b), cs = [...new Set(T)].sort((a, b) => a - b); return { ks, cs, M: ks.map(k => cs.map(c => lab.filter((l, i) => l === k && T[i] === c).length)) }; }
  /** Extrinsic measures: purity, BCubed precision/recall/F, Rand index. */
  function external(lab, T) {
    const n = lab.length, ct = contingency(lab, T), purity = ct.M.reduce((s, row) => s + Math.max(...row), 0) / n; let bp = 0, br = 0, agree = 0, pairs = 0;
    for (let i = 0; i < n; i++) { let both = 0, c1 = 0, c2 = 0; for (let j = 0; j < n; j++) { const a = lab[j] === lab[i], b = T[j] === T[i]; if (a) c1++; if (b) c2++; if (a && b) both++; if (j > i) { pairs++; if (a === b) agree++; } } bp += both / c1; br += both / c2; }
    bp /= n; br /= n; return { ct, purity, bp, br, f: 2 * bp * br / (bp + br), rand: agree / pairs };
  }
  let cache = null;
  /** k-means for k = 1..8 with WCSS, silhouette and extrinsic scores. */
  function sweep() { if (cache) return cache; const { P, T } = data(), K = {}; for (let k = 1; k <= 8; k++) { const m = km(P, k); K[k] = { ...m, sil: k > 1 ? silhouette(P, m.lab) : null, ext: external(m.lab, T) }; } return (cache = { P, T, K }); }
  VCS.clEval = { data, km, silhouette, hopkins, uniform, contingency, external, sweep, dist: d };

  const f2 = v => v.toFixed(2), f3 = v => v.toFixed(3);
  VCS.defineTopic('cluster-evaluation', {
    tagline: 'A clustering algorithm always returns clusters — even on random noise. Ask three questions: is there <b>any structure</b> (Hopkins statistic)? <b>How many</b> clusters (elbow, silhouette)? And how <b>good</b> is the result — on its own (<b>silhouette</b>) or against known labels (<b>purity, BCubed, Rand index</b>)?',
    A: {
      what: 'Cluster evaluation has three parts. (1) Assessing clustering tendency: before clustering, check that the data is not uniformly random, because k-means will happily split uniform noise into k “clusters”. The Hopkins statistic samples n points p_i uniformly from the data space and records each one’s distance x_i to its nearest data object, samples n data objects q_i and records each one’s distance y_i to its nearest other object, and computes H = Σy / (Σx + Σy) (Han’s convention). For uniformly distributed data the two kinds of distance are similar and H ≈ 0.5; for clustered data the data points are much closer to each other than random points are to the data, so H is close to 0. (Some libraries use the reciprocal form Σx/(Σx + Σy), where clustered data gives H near 1.) (2) Determining the number of clusters: a rule of thumb sets k ≈ √(n/2); the elbow method plots the within-cluster sum of squares (WCSS) against k and picks the turning point where adding a cluster stops reducing it much; cross-validation clusters m − 1 folds and measures how well the held-out fold fits (sum of squared distances to the closest centroid); and the k with the highest average silhouette is another choice. (3) Measuring quality. Intrinsic (internal, unsupervised) measures use only the data: for object o, a(o) is its average distance to the other members of its cluster (compactness) and b(o) is the smallest average distance to the members of another cluster (separation); the silhouette coefficient s(o) = (b − a) / max(a, b) lies in [−1, 1] — near 1 means well inside its cluster, near 0 on a boundary, negative probably in the wrong cluster. The mean silhouette summarises a clustering. Extrinsic (external, supervised) measures compare with ground-truth classes. A good extrinsic measure satisfies four criteria: cluster homogeneity (purer clusters score higher), cluster completeness (objects of the same class should be in the same cluster), rag bag (putting a stray object into a pure cluster is penalised more than putting it into a miscellaneous “rag bag” cluster) and small-cluster preservation (splitting a small class into pieces is worse than splitting a large one). BCubed precision and recall satisfy all four: for each object, precision is the fraction of its cluster that shares its class, recall is the fraction of its class that shares its cluster, each averaged over all objects. Purity (each cluster counted as its majority class) and the Rand index (fraction of object pairs on which clustering and truth agree, same or different) are simpler alternatives; purity rewards many tiny clusters, which is why it is paired with a recall-like measure.',
      why: 'Without evaluation a clustering is just a picture: you cannot tell structure from noise, compare k values or algorithms, or defend a choice. Exams ask you to compute silhouette values and BCubed precision/recall, explain the Hopkins statistic and the elbow method, and state the four criteria.',
      problem: 'Decide whether the data has cluster structure, choose k, and score a clustering with or without ground truth.',
      where: 'Customer segmentation (choosing the number of segments), document clustering against topic labels, benchmarking new clustering algorithms on labelled data sets, image segmentation, bioinformatics (gene-expression clusters).',
      happens: 'Hopkins test → if H is near 0.5, stop → run the algorithm for several k → plot WCSS (elbow) and mean silhouette → pick k → compute intrinsic scores, and extrinsic ones if labels exist → interpret.',
      model: '<b>Seating guests at tables:</b> first check the guests actually form friend groups (Hopkins). Then decide how many tables (elbow — when an extra table stops making people noticeably happier). A guest is well seated if they are close to their own table and far from the nearest other table (silhouette). If you know the real friend groups, check that each table holds one group (precision) and each group sits at one table (recall).',
      outcomes: ['Explain and compute the Hopkins statistic.', 'Choose k with the elbow method, silhouette and the √(n/2) rule.', 'Compute a(o), b(o) and the silhouette coefficient.', 'Compute purity, BCubed precision and recall and the Rand index.', 'State the four criteria of a good extrinsic measure.']
    },
    B: {
      title: 'Seventy-five points, how many groups?',
      story: 'Seventy-five points come from three overlapping clouds of 25. First, are they clustered at all? Twenty random points dropped in the bounding box are on average much further from the data than twenty data points are from each other: H = 0.36, against 0.58 for uniformly scattered points. K-means is then run for k = 1 to 8. The WCSS falls from 593 to 319 to 86 and then only to 69 and 56 — a clear elbow at k = 3. The mean silhouette agrees: 0.47 at k = 2, 0.67 at k = 3, 0.57 at k = 4. Against the true labels, k = 3 gets purity 0.987 (one point from the overlap lands in the wrong cluster) and BCubed precision and recall of 0.974 each. At k = 4 precision barely changes but recall drops to 0.81 — a true group has been split — and the Rand index falls from 0.98 to 0.93. The rule of thumb √(75/2) ≈ 6 would have overshot.',
      life: [['🍽️', 'Do the guests form friend groups?', 'Clustering tendency.'], ['🪑', 'When does another table stop helping?', 'Elbow method.'], ['🙂', 'Close to own table, far from others', 'Silhouette.'], ['✅', 'One group per table, one table per group', 'Precision and recall.'], ['🎲', 'Groups in random noise', 'Why test tendency first.']],
      tech: [['Hopkins H', 'Clustered → 0, uniform → 0.5', ''], ['Elbow', 'WCSS vs k', ''], ['Silhouette', '(b − a)/max(a, b)', ''], ['BCubed P/R', 'Per-object precision/recall', ''], ['Rand index', 'Pair agreement', '']],
      map: [['Friend groups exist?', 'Hopkins statistic', ''], ['Number of tables', 'k', ''], ['Seated well', 's(o) near 1', ''], ['Groups split across tables', 'Low BCubed recall', '']],
      reality: 'scikit-learn’s silhouette_score and rand_score give exactly the values computed on this page for the same clusterings.'
    },
    C: {
      intro: 'Tendency, number of clusters, quality — intrinsic or extrinsic.',
      math: `<div class="formula">H = Σyᵢ / (Σxᵢ + Σyᵢ) &nbsp;&nbsp; WCSS(k) = Σ_c Σ_{o∈c} ‖o − μ_c‖² &nbsp;&nbsp; k ≈ √(n/2) &nbsp;&nbsp; s(o) = (b(o) − a(o)) / max(a(o), b(o))</div>
        <div class="formula" style="font-size:1rem">purity = (1/n) Σ_c max_t |c ∩ t| &nbsp;&nbsp; P_BC = avg_o |C(o) ∩ L(o)| / |C(o)| &nbsp;&nbsp; R_BC = avg_o |C(o) ∩ L(o)| / |L(o)| &nbsp;&nbsp; Rand = agreeing pairs / all pairs</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Evaluating a clustering', desc: 'Assess tendency with the Hopkins statistic; if structure exists, choose k with the elbow and silhouette, then measure quality intrinsically (silhouette) and, if ground truth exists, extrinsically (purity, BCubed, Rand).',
        nodes: [['data', 10, 70, 130, 60, 'Data', 'unlabelled', 'slate'], ['hop', 180, 70, 170, 60, 'Hopkins H', 'structure?', 'blue'], ['k', 400, 70, 180, 60, 'Choose k', 'elbow, silhouette, CV', 'amber'], ['int', 630, 10, 200, 56, 'Intrinsic', 'silhouette a, b', 'purple'], ['ext', 630, 130, 200, 56, 'Extrinsic', 'purity, BCubed, Rand', 'green'], ['dec', 880, 70, 200, 60, 'Interpret', 'compare k, algorithms', 'red']],
        edges: [['data', 'hop', ''], ['hop', 'k', 'H ≪ 0.5'], ['k', 'int', ''], ['k', 'ext', 'labels'], ['int', 'dec', ''], ['ext', 'dec', '']]
      },
      legend: [['blue', 'Tendency'], ['amber', 'Number of clusters'], ['purple', 'Intrinsic'], ['green', 'Extrinsic'], ['red', 'Decision']]
    },
    D: {
      intro: 'Run the Hopkins test on the data and on uniform noise, sweep k from 1 to 8 for the elbow and silhouette curves, inspect each point’s silhouette, and compare the clustering with the true labels.',
      whatif: 'Move the k slider: the elbow and silhouette curves highlight that k, the silhouette plot redraws and the contingency table shows clusters splitting (recall falls) or merging (precision falls).',
      reality: 'Every number is computed from the plotted points with the best of six k-means++ runs; silhouette and Rand values match scikit-learn.'
    },
    E: [
      ['Clustering tendency', 'Hopkins statistic.', 'Avoid clustering noise.', 'Random vs data nearest-neighbour distances', 'Data', 'H', 'Choose k.'],
      ['Number of clusters', 'Rule of thumb, elbow, cross-validation.', 'Pick k.', 'Diminishing WCSS returns', 'Clusterings for several k', 'k', 'Quality.'],
      ['Silhouette', 'a(o), b(o), s(o).', 'Intrinsic quality.', 'Compactness vs separation', 'Clustering', 'Per-object and mean s', 'Extrinsic.'],
      ['Extrinsic measures', 'Purity, BCubed, Rand.', 'Compare with ground truth.', 'Homogeneity and completeness', 'Clusters, labels', 'Scores', 'Criteria.'],
      ['Four criteria', 'Homogeneity, completeness, rag bag, small clusters.', 'Judge a measure.', 'Axioms', 'Measure', 'Suitability', 'Compare.'],
      ['Comparing results', 'Across k and algorithms.', 'Defend a choice.', 'Several measures together', 'Scores', 'Decision', 'Done.']
    ],
    F: [
      { term: 'Clustering tendency', alias: ['clustering tendency', 'hopkins statistic', 'hopkins', 'spatial randomness'], def: 'Whether the data has non-random structure; measured with the Hopkins statistic.', purpose: 'Avoid finding clusters in noise.', how: 'H = Σy/(Σx + Σy): x from random points to data, y from data to data.', example: 'H = 0.36 here vs 0.58 for uniform points.', related: 'Uniform distribution', deep: '<p>In Han’s convention clustered data gives H → 0; with the reciprocal convention clustered data gives H → 1. Always state which.</p>' },
      { term: 'Elbow method', alias: ['elbow method', 'elbow', 'wcss', 'within cluster sum of squares', 'number of clusters', 'rule of thumb'], def: 'Plot WCSS against k and choose the turning point.', purpose: 'Choose k.', how: 'Look for where the curve flattens.', example: '593 → 319 → 86 → 69: elbow at 3.', related: 'Silhouette', deep: '<p>WCSS always decreases with k (zero at k = n), so the minimum is useless — look for diminishing returns. Rule of thumb: k ≈ √(n/2).</p>' },
      { term: 'Silhouette coefficient', alias: ['silhouette', 'silhouette coefficient', 'silhouette score', 'a(o)', 'b(o)', 'intrinsic measure', 'internal measure'], def: 's(o) = (b − a)/max(a, b) with a the mean distance within the cluster and b the smallest mean distance to another cluster.', purpose: 'Intrinsic quality without labels.', how: 'Average s over all objects.', example: 'Mean 0.67 at k = 3.', related: 'Davies–Bouldin index', deep: '<p>s near 1: well clustered; near 0: on a border; negative: closer to another cluster.</p>' },
      { term: 'Purity', alias: ['purity', 'majority class'], def: 'Fraction of objects in their cluster’s majority class.', purpose: 'Simple extrinsic check.', how: 'Σ max per cluster ÷ n.', example: '0.987 at k = 3.', related: 'BCubed precision', deep: '<p>Purity is 1 when every object is its own cluster, so it must be balanced by a completeness measure.</p>' },
      { term: 'BCubed precision and recall', alias: ['bcubed', 'b-cubed', 'bcubed precision', 'bcubed recall', 'extrinsic measure', 'external measure'], def: 'Per-object precision (cluster-mates sharing its class) and recall (class-mates sharing its cluster), averaged.', purpose: 'Extrinsic measure satisfying all four criteria.', how: 'For each o: |C(o) ∩ L(o)|/|C(o)| and /|L(o)|.', example: 'k = 4: precision 0.975, recall 0.808.', related: 'F-measure', deep: '<p>Splitting clusters lowers recall; merging lowers precision.</p>' },
      { term: 'Rand index', alias: ['rand index', 'adjusted rand index', 'ari', 'pair counting'], def: 'Fraction of object pairs on which clustering and ground truth agree (both same or both different).', purpose: 'Pair-based agreement.', how: 'Agreeing pairs ÷ C(n, 2).', example: '0.982 at k = 3.', related: 'Adjusted Rand index', deep: '<p>The adjusted Rand index corrects for chance so random labellings score about 0.</p>' },
      { term: 'Criteria for extrinsic measures', alias: ['cluster homogeneity', 'cluster completeness', 'rag bag', 'small cluster preservation'], def: 'Homogeneity, completeness, rag bag and small-cluster preservation.', purpose: 'Judge whether a measure is sensible.', how: 'Check how it reacts to impure, split, rag-bag and small clusters.', example: 'BCubed satisfies all four.', related: 'BCubed', deep: '<p>Rag bag: a stray object in a pure cluster is worse than in a miscellaneous cluster. Small clusters: splitting a small class hurts more than splitting a large one.</p>' }
    ],
    G: function () {
      const E = VCS.clEval, S = E.sweep(), h = E.hopkins(S.P), hu = E.hopkins(E.uniform()), K3 = S.K[3], K4 = S.K[4], i0 = 0, s0 = K3.sil.per[i0];
      return {
        intro: '75 points from three Gaussian clouds (25 each, σ = 0.75) with known labels; k-means++ (best of six runs) for k = 1 … 8.',
        steps: [
          ['Hopkins statistic', `<div class="calc">20 uniform points → nearest data point: Σx = ${f2(h.sx)}\n20 data points → nearest other point: Σy = ${f2(h.sy)}\nH = ${f2(h.sy)} / (${f2(h.sx)} + ${f2(h.sy)}) = ${f3(h.H)}  (uniform data: ${f3(hu.H)})</div>`],
          ['Elbow', `<div class="calc">${[1, 2, 3, 4, 5, 6, 7, 8].map(k => `k=${k}: ${S.K[k].wcss.toFixed(1)}`).join('  ')}\nrule of thumb √(75/2) = ${Math.sqrt(37.5).toFixed(1)}</div>`],
          ['Silhouette of one point (k = 3)', `<div class="calc">point 0: a = ${f3(s0.a)} (own cluster), b = ${f3(s0.b)} (nearest other)\ns = (${f3(s0.b)} − ${f3(s0.a)}) / ${f3(Math.max(s0.a, s0.b))} = ${f3(s0.s)}\nmean silhouette: ${[2, 3, 4, 5].map(k => `k=${k} ${f3(S.K[k].sil.mean)}`).join(', ')}</div>`],
          ['Extrinsic, k = 3', `<div class="calc">contingency (clusters × classes): ${K3.ext.ct.M.map(r => '[' + r.join(' ') + ']').join(' ')}\npurity ${f3(K3.ext.purity)}, BCubed P ${f3(K3.ext.bp)}, R ${f3(K3.ext.br)}, Rand ${f3(K3.ext.rand)}</div>`],
          ['Extrinsic, k = 4', `<div class="calc">contingency: ${K4.ext.ct.M.map(r => '[' + r.join(' ') + ']').join(' ')}\npurity ${f3(K4.ext.purity)}, BCubed P ${f3(K4.ext.bp)}, R ${f3(K4.ext.br)} ← a class is split, Rand ${f3(K4.ext.rand)}</div>`]
        ],
        result: '<p>Structure exists (H well below 0.5), the elbow and the silhouette both pick k = 3, and against the truth k = 3 scores 0.97 BCubed precision and recall.</p>',
        interpret: 'Splitting a true class barely changes precision but cuts recall — which is why precision-only measures such as purity can be fooled by more clusters.',
        tryit: ['a(o) = 2, b(o) = 5. Silhouette? And if a = 5, b = 2?', '<div class="calc">(5 − 2)/5 = <span class="hl">0.6</span>; (2 − 5)/5 = <span class="hl">−0.6</span> (probably misassigned)</div>'],
        verify: { H: h.H, Hu: hu.H, wcss: [1, 2, 3, 4].map(k => S.K[k].wcss), sil: [2, 3, 4, 5].map(k => S.K[k].sil.mean), ext3: [K3.ext.purity, K3.ext.bp, K3.ext.br, K3.ext.rand], ext4: [K4.ext.bp, K4.ext.br, K4.ext.rand] }
      };
    },
    H: {
      tables: [
        { title: 'Intrinsic vs extrinsic evaluation', head: ['', 'Intrinsic', 'Extrinsic'], rows: [['Needs ground truth', 'No', 'Yes'], ['Measures', 'Compactness and separation', 'Agreement with classes'], ['Examples', 'Silhouette, Davies–Bouldin, WCSS', 'Purity, BCubed, Rand, NMI'], ['Use', 'Real unlabelled data, choosing k', 'Benchmarking algorithms']] },
        { title: 'Effect of splitting and merging', head: ['Change', 'BCubed precision', 'BCubed recall', 'Purity'], rows: [['Split a true class into two clusters', '≈ unchanged', 'Falls', '≈ unchanged'], ['Merge two true classes into one cluster', 'Falls', '≈ unchanged', 'Falls'], ['Every object its own cluster', '1', 'Very low', '1'], ['Everything in one cluster', 'Low', '1', 'Low']] }
      ],
      choose: { options: ['Hopkins statistic', 'Silhouette / elbow', 'BCubed / Rand'], questions: [['Not sure the data has groups at all', [3, 0, 0], [1, 0, 0], 'Tendency first.'], ['Unlabelled data, choose k', [0, 3, 0], [0, 1, 0], 'Intrinsic.'], ['Benchmark against known labels', [0, 1, 3], [0, 0, 1], 'Extrinsic.']] }
    },
    I: {
      adv: [['Avoids clustering noise', 'Tendency test.'], ['Principled k', 'Elbow and silhouette.'], ['Label-free quality', 'Silhouette.'], ['Fair benchmarks', 'BCubed criteria.']],
      dis: [['Elbows can be vague', 'Smooth WCSS curves.'], ['Silhouette favours convex clusters', 'Poor for density-shaped clusters.'], ['Ground truth rarely exists', 'Extrinsic needs labels.']],
      lim: [['Hopkins depends on sampling', 'Varies run to run.'], ['O(n²) silhouette', 'Large data needs sampling.'], ['Measures disagree', 'Report several.']],
      apps: [['Customer segmentation', ''], ['Document clustering', ''], ['Algorithm benchmarking', ''], ['Gene-expression analysis', '']]
    },
    J: {
      defs: [['Silhouette coefficient', `s(o) = ${kw('(b − a) / max(a, b)')}, comparing the mean distance within o’s cluster with the mean distance to the nearest other cluster.`], ['Hopkins statistic', `A test of ${kw('spatial randomness')} comparing nearest-neighbour distances of random points and data points.`], ['BCubed precision', `The average over objects of the ${kw('fraction of its cluster that shares its class')}.`]],
      two: [['Why test clustering tendency first?', `<p>Clustering algorithms ${kw('always return clusters')}, even on uniform noise.</p>`], ['Why not choose k by minimum WCSS?', `<p>WCSS ${kw('always decreases')} as k grows; look for the elbow.</p>`], ['What does a negative silhouette mean?', `<p>The object is ${kw('closer to another cluster')} than to its own.</p>`]],
      five: [['State the four criteria for extrinsic clustering quality.', '<p>Homogeneity, completeness, rag bag, small-cluster preservation.</p>'], ['Clusters {a, b, c} and {d, e}; classes {a, b} and {c, d, e}. BCubed precision and recall.', '<p>Precision: a, b 2/3, c 1/3, d, e 1 → (11/3)/5 ≈ 0.733. Recall: a, b 1, c 1/3, d, e 2/3 → (11/3)/5 ≈ 0.733.</p>']],
      ten: [['Describe how to assess clustering tendency, determine the number of clusters and measure quality intrinsically and extrinsically, with formulas.', '<p>Hopkins H; elbow, √(n/2), cross-validation, silhouette; s(o) = (b − a)/max(a, b); purity, BCubed P/R, Rand; four criteria.</p>']],
      numerical: [['n = 200. Rule-of-thumb k?', '<div class="calc">√100 = <span class="hl">10</span></div>'], ['Σx = 30, Σy = 10. Hopkins H (Han)?', '<div class="calc">10/40 = <span class="hl">0.25</span> → clustered</div>']],
      marks: '<ul class="mb-0"><li>Tendency and k: 3.</li><li>Silhouette: 3.</li><li>Extrinsic measures and criteria: 4.</li></ul>',
      keywords: ['clustering tendency', 'Hopkins statistic', 'elbow method', 'WCSS', 'rule of thumb', 'silhouette', 'intrinsic', 'extrinsic', 'purity', 'BCubed', 'Rand index', 'rag bag']
    },
    K: [
      { t: 'mcq', q: 'In Han’s convention, uniformly distributed data gives a Hopkins statistic of about…', o: ['0', '0.5', '1', '2'], a: 1, why: 'Random and data distances are similar.', no: ['Highly clustered.', null, 'Other convention, clustered.', 'Impossible.'] },
      { t: 'num', q: 'a(o) = 1.5, b(o) = 4.5. Silhouette s(o)?', a: 0.667, tol: 0.002, why: '3/4.5.' },
      { t: 'tf', q: 'True or false: WCSS always decreases (or stays) as k increases.', a: true, why: 'More centroids never increase it for the optimal clustering.' },
      { t: 'fill', q: 'Choosing k where the WCSS curve bends is the ____ method.', a: ['elbow'], why: 'Elbow method.' },
      { t: 'mcq', q: 'Splitting one true class into two clusters mostly lowers…', o: ['BCubed precision', 'BCubed recall', 'Purity', 'Hopkins H'], a: 1, why: 'Class-mates are no longer together.', no: ['Clusters stay pure.', null, 'Unchanged.', 'Unrelated.'] },
      { t: 'scn', q: 'Unlabelled customer data; you must choose between k = 4 and k = 6. Use…', o: ['Purity', 'BCubed recall', 'Mean silhouette', 'Rand index'], a: 2, why: 'Intrinsic, no labels.', no: ['Needs labels.', 'Needs labels.', null, 'Needs labels.'] },
      { t: 'order', q: 'Order a clustering evaluation.', o: ['Test clustering tendency (Hopkins)', 'Run the algorithm for several k', 'Pick k (elbow / silhouette)', 'Measure quality intrinsically or against labels'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Homogeneity', 'Clusters should be pure'], ['Completeness', 'A class should not be split'], ['Rag bag', 'Strays belong in a miscellaneous cluster'], ['Small-cluster preservation', 'Do not shatter small classes']], why: 'Four criteria.' },
      { t: 'num', q: 'n = 50 objects. Rule-of-thumb number of clusters?', a: 5, tol: 0, why: '√25.' },
      { t: 'tf', q: 'True or false: purity can be made 1 by putting every object in its own cluster.', a: true, why: 'Each singleton is pure — hence the need for recall.' },
      { t: 'mcq', q: 'A silhouette of −0.4 suggests the object is…', o: ['A cluster centre', 'On the border', 'Probably in the wrong cluster', 'An exact duplicate'], a: 2, why: 'Closer to another cluster.', no: ['That gives s near 1.', 'That gives s near 0.', null, 'Unrelated.'] }
    ],
    L: { scenario: 'Explain how to evaluate the result of a clustering algorithm.', model: '<p>“First assess <b>clustering tendency</b>: the <b>Hopkins statistic</b> compares the nearest-data distances of uniformly random points with those of data points — near 0.5 means random, near 0 (Han’s convention) means clustered — because algorithms find clusters even in noise. Next choose <b>k</b>: the rule of thumb √(n/2), the <b>elbow</b> of the WCSS curve, cross-validation, or the k with the highest mean <b>silhouette</b>. Quality is measured <b>intrinsically</b> with the silhouette s = (b − a)/max(a, b), where a is the mean distance within the cluster and b the mean distance to the nearest other cluster; or <b>extrinsically</b> against ground truth with purity, <b>BCubed precision and recall</b> or the Rand index. A good extrinsic measure satisfies <b>homogeneity, completeness, rag bag</b> and <b>small-cluster preservation</b>, which BCubed does.”</p>', checklist: ['Clustering tendency / Hopkins', 'Elbow and rule of thumb', 'Silhouette formula', 'Intrinsic vs extrinsic', 'BCubed precision and recall', 'Four criteria'] },
    M: {
      myths: [['The best k minimises WCSS.', 'WCSS always falls; use the elbow.', ''], ['Clustering proves groups exist.', 'Test tendency first.', ''], ['Purity alone is enough.', 'Singletons give purity 1.', ''], ['Silhouette works for any cluster shape.', 'It favours compact, convex clusters.', ''], ['Hopkins near 1 always means clustered.', 'Depends on the convention.', '']],
      sheet: { def: 'Checking that clusters exist, how many, and how good.', flow: 'Hopkins → sweep k → elbow / silhouette → intrinsic + extrinsic scores', points: ['H = Σy/(Σx + Σy); 0.5 random.', 'k ≈ √(n/2); elbow.', 's = (b − a)/max(a, b).', 'BCubed P/R per object.', 'Four criteria.'], keywords: ['Hopkins', 'elbow', 'silhouette', 'BCubed', 'purity'], formula: 's(o) = (b − a) / max(a, b)' }
    }
  });
})();
