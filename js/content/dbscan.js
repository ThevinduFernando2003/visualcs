/* VisualCS content — DBSCAN (sections A–M). Simulation: js/viz/dbscan.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.dbPoints = [[1, 1], [1.5, 1], [1, 1.5], [1.5, 1.5], [2.2, 0.9], [5, 5], [5.5, 5], [5, 5.5], [5.4, 5.6], [8, 1], [2.9, 1.0]];

  VCS.defineTopic('dbscan', {
    tagline: 'Clusters are <b>dense regions</b> separated by sparse ones. Points with at least <b>MinPts</b> neighbours within radius <b>ε</b> are <b>core</b>; clusters grow from core to core; isolated points are <b>noise</b>.',
    A: {
      what: 'DBSCAN (Density-Based Spatial Clustering of Applications with Noise) is an <b>unsupervised clustering algorithm</b> that groups points lying in dense regions and labels points in sparse regions as <b>noise</b>.',
      why: 'K-Means forces every point into a cluster, needs k in advance, and only finds round clusters. Ester, Kriegel, Sander and Xu (KDD 1996) proposed a density-based definition that finds clusters of arbitrary shape and detects outliers.',
      problem: 'Discover arbitrarily shaped clusters and outliers without specifying the number of clusters.',
      where: 'Geospatial clustering (GPS points into places/hotspots), anomaly and fraud detection, astronomy (grouping stars), image segmentation, network intrusion detection.',
      happens: 'For each point, count neighbours within ε. Core points start or extend clusters; clusters expand through chains of core points; non-core points near a core become border points; the rest are noise.',
      model: '<b>People at a festival.</b> Anyone with at least MinPts people within arm’s reach (ε) is in a crowd’s core; crowds connect through chains of such people; someone standing alone is noise.',
      outcomes: ['Classify points as core, border or noise for given ε and MinPts.', 'Trace cluster expansion via density-reachability.', 'Choose ε with a k-distance graph.', 'Explain why DBSCAN finds arbitrary shapes and noise.', 'Explain its weakness with clusters of varying density.']
    },
    B: {
      title: 'Crowds at a music festival',
      story: 'A drone photographs a festival field. A person is in the “middle of a crowd” if at least 4 people (including themselves) are within 2 metres. Crowds are everyone reachable by stepping from crowd-middle person to crowd-middle person. People at the edge of a crowd belong to it but cannot extend it. People standing alone are not in any crowd.',
      life: [['🧍', 'Person', 'A data point.'], ['📏', 'Arm’s reach (2 m)', 'The radius ε.'], ['👥', 'At least 4 nearby', 'MinPts threshold.'], ['🎪', 'Crowd', 'A cluster.'], ['🚶', 'Loner', 'Noise / outlier.']],
      tech: [['●', 'Core point', '|N_ε(p)| ≥ MinPts (counting p).'], ['◐', 'Border point', 'Not core, but in the ε-neighbourhood of a core.'], ['✕', 'Noise point', 'Neither core nor border.'], ['➡️', 'Directly density-reachable', 'q ∈ N_ε(p) and p is core.'], ['🔗', 'Density-connected', 'Both reachable from a common core point.']],
      map: [['Crowd middle', 'Core point', 'Depends entirely on ε and MinPts; change them and roles change.'], ['Crowd edge', 'Border point', 'A border point near two clusters is assigned to whichever reaches it first.'], ['Stepping person to person', 'Density-reachability chain', 'Only core points can extend a chain.'], ['Loner', 'Noise', 'Noise may be real anomalies or just sparse data.']],
      reality: 'With a spatial index (k-d tree, R*-tree) neighbourhood queries make DBSCAN roughly O(n log n); without one it is O(n²). HDBSCAN extends it to handle varying densities.'
    },
    C: {
      intro: 'Definitions that drive the algorithm.',
      math: `<div class="formula" role="img" aria-label="N epsilon of p is the set of points q with distance at most epsilon"><span class="fp c1" data-tip="<b>ε-neighbourhood</b>All points within distance ε of p, including p.">N<sub>ε</sub>(p)</span> = { q ∈ D : dist(p, q) ≤ <span class="fp c4" data-tip="<b>ε (eps)</b>Neighbourhood radius.">ε</span> }</div>
        <div class="fp-legend"><div class="c3"><b>Core</b>: |N<sub>ε</sub>(p)| ≥ MinPts</div><div class="c6"><b>Border</b>: not core, but p ∈ N<sub>ε</sub>(c) for some core c</div><div class="c2"><b>Noise</b>: neither core nor border</div><div class="c5"><b>Cluster</b>: maximal set of density-connected points</div></div>`,
      diagram: {
        w: 1100, h: 230, title: 'DBSCAN algorithm flow', desc: 'Choose epsilon and MinPts; for each unvisited point compute its neighbourhood; if it is a core point start a new cluster and expand through all density-reachable points; otherwise mark it as noise, which may later become a border point.',
        nodes: [['par', 20, 70, 150, 80, 'Choose ε, MinPts', 'k-distance graph', 'slate'], ['pick', 200, 70, 160, 80, 'Pick unvisited p', 'region query N_ε(p)', 'blue'], ['test', 390, 70, 150, 80, '|N_ε(p)| ≥ MinPts?', 'core test', 'amber'], ['grow', 570, 20, 190, 80, 'New cluster C', 'expand via core neighbours', 'green'], ['noise', 570, 140, 190, 80, 'Mark noise (for now)', 'may become border', 'red'], ['done', 800, 70, 150, 80, 'All visited?', '', 'purple'], ['out', 980, 70, 110, 80, 'Clusters + noise', '', 'p']],
        edges: [['par', 'pick', ''], ['pick', 'test', ''], ['test', 'grow', 'yes'], ['test', 'noise', 'no'], ['grow', 'done', ''], ['noise', 'done', ''], ['done', 'out', 'yes'], ['done', 'pick', 'no', { via: [[875, 215], [280, 215]], dash: true }]]
      },
      legend: [['green', 'Core → cluster'], ['red', 'Noise'], ['amber', 'Density test']]
    },
    D: {
      intro: 'Watch ε-circles, neighbour counts and cluster growth. The right panel is the <b>k-distance graph</b> used to choose ε: the “knee” suggests a good radius.',
      whatif: 'Shrink ε until everything becomes noise; grow it until everything merges. Try <b>Varying density</b>: no single ε works for both a tight and a loose cluster — DBSCAN’s main weakness.',
      reality: 'scikit-learn’s DBSCAN uses <code>eps</code> and <code>min_samples</code> (which counts the point itself), with ball-tree/k-d tree indexes.'
    },
    E: [
      ['Choose ε and MinPts', 'Set the radius and minimum neighbour count (rule of thumb MinPts ≥ dimensions + 1; ε from the k-distance knee).', 'They define what “dense” means.', 'Analyst', 'Data', 'ε, MinPts', 'Query neighbourhoods.'],
      ['ε-neighbourhoods and point types', 'For a point p, find all points within ε; compare the count with MinPts.', 'Density is measured locally per point.', 'Region query', 'p, ε', 'N_ε(p), core/not core', 'Classify every point.'],
      ['Classify all points', 'Mark every point as core, border or noise.', 'Only core points can grow clusters.', 'Core test', 'All neighbourhoods', 'Core / border / noise', 'Expand clusters.'],
      ['Expand clusters', 'Start from an unvisited core point and add every density-reachable point (breadth-first through core points).', 'Clusters are maximal density-connected sets — any shape.', 'Expansion loop', 'Seed core point', 'A complete cluster', 'Next unvisited core point.'],
      ['Label noise', 'Points not reachable from any core point remain noise.', 'Outliers are explicitly identified.', 'Final labelling', 'Unassigned points', 'Noise label −1', 'Evaluate.'],
      ['Evaluate and tune', 'Inspect cluster count, noise ratio, silhouette; adjust ε/MinPts.', 'Results are very sensitive to ε.', 'Analyst', 'Result', 'Final parameters', 'Use clusters.']
    ],
    F: [
      { term: 'ε (eps)', alias: ['epsilon', 'eps'], def: 'The radius of the neighbourhood around each point.', purpose: 'Defines the scale of “closeness”.', how: 'Two points are neighbours if dist ≤ ε.', example: 'ε = 0.6 km for GPS hotspots.', related: 'k-distance graph', deep: '<p>Too small → most points noise; too large → clusters merge. Choose ε at the knee of the sorted k-distance plot (k = MinPts).</p>' },
      { term: 'MinPts', alias: ['min_samples', 'minpts'], def: 'Minimum number of points (including the point itself) in an ε-neighbourhood for a core point.', purpose: 'Sets the density threshold and noise robustness.', how: 'Higher MinPts → fewer core points, more noise.', example: 'MinPts = 4 in 2-D (≥ dimensions + 1; 2·dim is common).', related: 'Core point', deep: '<p>MinPts = 1 or 2 degenerates to single-linkage hierarchical clustering cut at height ε.</p>' },
      { term: 'Core point', alias: ['core'], def: 'A point with at least MinPts points within ε.', purpose: 'Seeds and extends clusters.', how: '|N_ε(p)| ≥ MinPts.', example: 'A point with 5 neighbours when MinPts = 4.', related: 'Density-reachable', deep: '<p>Every cluster contains at least one core point; core points of the same cluster are mutually density-reachable.</p>' },
      { term: 'Border point', alias: ['border'], def: 'A non-core point within ε of a core point.', purpose: 'Belongs to a cluster but does not extend it.', how: 'Assigned to the cluster of a core point that reaches it.', example: 'Edge of a dense region.', related: 'Noise', deep: '<p>Border points reachable from two clusters are assigned by visit order — the only non-deterministic part of DBSCAN.</p>' },
      { term: 'Noise point', alias: ['noise', 'outlier'], def: 'A point that is neither core nor border.', purpose: 'Explicit outlier detection.', how: 'Labelled −1.', example: 'An isolated transaction far from any normal pattern.', related: 'Anomaly detection', deep: '<p>This is a big advantage over K-Means, which forces outliers into clusters and shifts centroids.</p>' },
      { term: 'Density-reachable', alias: ['density reachability', 'density-connected'], def: 'q is density-reachable from p if a chain of points p = p₁…pₙ = q exists where each pᵢ₊₁ is in N_ε(pᵢ) and every pᵢ (except possibly q) is core.', purpose: 'Defines how clusters grow and therefore their shape.', how: 'Breadth-first expansion through core neighbours.', example: 'A crescent-shaped chain of core points.', related: 'Density-connected', deep: '<p>Reachability is not symmetric (a border point cannot reach back), so clusters are defined by <b>density-connectedness</b>: both points reachable from a common core.</p>' },
      { term: 'k-distance graph', alias: ['k-distance'], def: 'Plot of each point’s distance to its k-th nearest neighbour, sorted.', purpose: 'Choose ε.', how: 'Pick ε at the knee where distances rise sharply (k = MinPts).', example: 'Knee at 0.45 → ε ≈ 0.45.', related: 'ε', deep: '<p>Points to the right of the knee are in sparse regions and will become noise.</p>' }
    ],
    G: function () {
      const P = VCS.dbPoints, eps = 0.8, minPts = 4, f2 = x => VCS.fmt(x, 2);
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const nb = P.map(p => P.map((q, j) => (d(p, q) <= eps ? j : -1)).filter(j => j >= 0));
      const core = nb.map(n => n.length >= minPts);
      const border = P.map((p, i) => !core[i] && nb[i].some(j => core[j]));
      const res = VCS.algo ? VCS.algo.dbscan(P.map(p => p.concat(0)), eps, minPts) : null;
      return {
        intro: `11 points, ε = ${eps}, MinPts = ${minPts} (counting the point itself).`,
        steps: [
          ['Points', `<div class="calc">${P.map((p, i) => `P${i + 1}(${p.join(', ')})`).join('  ')}</div>`],
          ['ε-neighbourhoods and counts', `<div class="table-wrap"><table class="data"><thead><tr><th>Point</th><th>N_ε (indices)</th><th class="num">count</th><th>Type</th></tr></thead><tbody>${P.map((p, i) => `<tr><td>P${i + 1}</td><td>${nb[i].map(j => 'P' + (j + 1)).join(', ')}</td><td class="num">${nb[i].length}</td><td>${core[i] ? '<b>core</b>' : border[i] ? 'border' : '<span class="bad">noise</span>'}</td></tr>`).join('')}</tbody></table></div>`],
          ['Example distance checks', `<div class="calc">d(P2, P5) = √((${P[4][0]}−${P[1][0]})² + (${P[4][1]}−${P[1][1]})²) = ${f2(d(P[1], P[4]))} ${d(P[1], P[4]) <= eps ? '≤' : '>'} ${eps}  → P5 is inside core P2’s ε-circle\nd(P5, P11) = ${f2(d(P[4], P[10]))} ${d(P[4], P[10]) <= eps ? '≤' : '>'} ${eps}  → P11 is inside P5’s circle, but P5 is not core\nd(P6, P9) = ${f2(d(P[5], P[8]))}</div>`],
          ['Expansion', `<p>Cluster 1 grows from the first core point through its core neighbours; cluster 2 grows from P6. ${res ? `Result: ${res.clusters} clusters; noise = {${res.lab.map((l, i) => (l < 0 ? 'P' + (i + 1) : '')).filter(Boolean).join(', ')}}.` : ''}</p>`]
        ],
        result: `<p><b>${res ? res.clusters : 2} clusters</b> (the two dense groups) and <b>noise</b> P10 and P11 — P11 is close to P5 but P5 is a border point, which cannot extend a cluster.</p>`,
        interpret: 'P11 shows density-reachability in action: being near a cluster is not enough — you must be within ε of a core point. K-Means with k = 2 would instead have forced P10 and P11 into clusters and shifted the centroids.',
        tryit: ['With the same data, what happens if MinPts = 3?', `<p>Then any point with 3 neighbours in ε is core, so P5 (${nb[4].length} neighbours) becomes core and P11 (within ${f2(d(P[4], P[10]))}${d(P[4], P[10]) <= eps ? ' ≤ ε' : ' > ε'}) ${d(P[4], P[10]) <= eps ? 'becomes a border point of cluster 1' : 'is still noise because it is farther than ε'}. Lower MinPts → fewer noise points.</p>`]
      };
    },
    H: {
      tables: [{ title: 'DBSCAN vs K-Means vs hierarchical', head: ['Aspect', 'DBSCAN', 'K-Means', 'Hierarchical'], rows: [['Parameters', 'ε, MinPts', 'k', 'Linkage + cut level'], ['Shapes', 'Arbitrary', 'Spherical/convex', 'Linkage-dependent'], ['Noise', 'Explicit noise label', 'None (forced into clusters)', 'Singletons'], ['Varying density', 'Weak (single ε)', 'Weak', 'Medium'], ['Scalability', 'Good with spatial index', 'Excellent', 'Poor (O(n²) memory)']] }],
      choose: { options: ['DBSCAN', 'K-Means', 'HDBSCAN / OPTICS'], questions: [['Do you expect noise/outliers you want flagged?', [3, 0, 3], [1, 2, 0], 'Density methods label noise explicitly.'], ['Are clusters very different in density?', [0, 0, 3], [2, 1, 0], 'HDBSCAN/OPTICS handle varying density; plain DBSCAN uses one ε.'], ['Do you already know the number of clusters and they are round?', [0, 3, 0], [2, 0, 2], 'K-Means is simplest then.']] }
    },
    I: {
      adv: [['No k needed', 'Number of clusters emerges from density.'], ['Arbitrary shapes', 'Follows chains of dense points.'], ['Noise detection', 'Outliers explicitly labelled.'], ['Mostly deterministic', 'Only border ties depend on order.']],
      dis: [['Parameter-sensitive', 'Small ε changes alter results drastically.'], ['Varying density', 'One global ε cannot fit all clusters.'], ['High dimensions', 'Distances become less meaningful (curse of dimensionality).'], ['Scaling needed', 'Uses distances.']],
      lim: [['Clusters of very different densities', 'Use HDBSCAN or OPTICS.'], ['High-dimensional text embeddings', 'Reduce dimensions first.'], ['When every point must be assigned', 'Noise points would need post-processing.']],
      apps: [['Geospatial analytics', 'Ride-hailing pickup hotspots from GPS points.'], ['Fraud detection', 'Isolated transactions flagged as noise.'], ['Astronomy', 'Grouping stars and galaxies.'], ['Image segmentation', 'Grouping pixels by colour/position.'], ['Network security', 'Unusual connection patterns.']]
    },
    J: {
      defs: [['DBSCAN', `${kw('Density-Based Spatial Clustering of Applications with Noise')}: groups ${kw('density-connected')} points using ${kw('ε')} and ${kw('MinPts')}, labelling sparse points as ${kw('noise')}.`], ['Core point', `A point with at least ${kw('MinPts')} points in its ${kw('ε-neighbourhood')}.`], ['Density-reachable', `Reachable through a ${kw('chain of core points')}, each within ε of the next.`]],
      two: [['Define core, border and noise points.', '<p><mark class="kw">Core</mark>: ≥ MinPts in ε; <mark class="kw">border</mark>: not core but within ε of a core; <mark class="kw">noise</mark>: neither.</p>'], ['Two advantages of DBSCAN over K-Means.', '<p>No need to specify <mark class="kw">k</mark>; finds <mark class="kw">arbitrary shapes</mark>; detects <mark class="kw">noise</mark> (any two).</p>'], ['How is ε chosen?', '<p>From the <mark class="kw">k-distance graph</mark>: sort distances to the k-th nearest neighbour and choose ε at the <mark class="kw">knee</mark>.</p>']],
      five: [['Explain the DBSCAN algorithm.', '<ul><li>Parameters ε, MinPts.</li><li>For each unvisited point compute N_ε(p).</li><li>If |N_ε(p)| ≥ MinPts: new cluster; <mark class="kw">expand</mark> by adding density-reachable points; recurse through core neighbours.</li><li>Else mark <mark class="kw">noise</mark> (may become border later).</li><li>Output clusters + noise. Diagram: points with ε-circles, core filled, border hollow, noise ×.</li></ul>'], ['Discuss the effect of ε and MinPts.', '<ul><li>Small ε → many noise points, fragmented clusters.</li><li>Large ε → clusters merge.</li><li>Large MinPts → stricter density, more noise, more robust.</li><li>Small MinPts → noise points form tiny clusters.</li><li>Varying densities cannot be handled with one setting.</li></ul>']],
      ten: [['Explain DBSCAN with a worked example. Compare it with K-Means and discuss its limitations.', '<h4>Introduction</h4><p>Density-based clustering (Ester et al., 1996).</p><h4>Concepts</h4><p>ε-neighbourhood, core/border/noise, directly density-reachable, density-reachable, density-connected.</p><h4>Algorithm</h4><p>Region queries and cluster expansion.</p><h4>Example</h4><p>The 11-point example (Section G) with the neighbourhood table.</p><h4>Comparison</h4><p>vs K-Means: k, shapes, noise, determinism.</p><h4>Limitations</h4><p>Parameter sensitivity, varying density, high dimensions; HDBSCAN/OPTICS as remedies.</p><h4>Conclusion</h4><p>Best for spatial data with noise and irregular shapes.</p>']],
      compare: [['Compare DBSCAN and K-Means.', '<p>Use the Section H table (parameters, shapes, noise, density, scalability).</p>']],
      numerical: [['Given ε = 1.5 and MinPts = 3, classify A(1,1), B(2,1), C(1,2), D(5,5), E(2,2.4). (Count includes the point itself.)', (() => {
        const P = { A: [1, 1], B: [2, 1], C: [1, 2], D: [5, 5], E: [2, 2.4] }, eps = 1.5, m = 3, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
        const N = {}; Object.keys(P).forEach(k => { N[k] = Object.keys(P).filter(j => d(P[k], P[j]) <= eps); });
        const core = k => N[k].length >= m;
        return `<div class="calc">${Object.keys(P).map(k => `N(${k}) = {${N[k].join(',')}} → ${N[k].length} → ${core(k) ? 'core' : N[k].some(core) ? 'border' : 'noise'}`).join('\n')}</div>`;
      })()]],
      marks: '<ul class="mb-0"><li>Definitions of ε, MinPts, core/border/noise: 3.</li><li>Algorithm: 3.</li><li>Worked example: 2.</li><li>Comparison/limitations: 2.</li></ul>',
      keywords: ['density-based', 'ε-neighbourhood', 'MinPts', 'core point', 'border point', 'noise', 'density-reachable', 'density-connected', 'arbitrary shape', 'k-distance graph']
    },
    K: [
      { t: 'mcq', q: 'A point has 3 points within ε (including itself) and MinPts = 4, but it lies within ε of a core point. It is…', o: ['Core', 'Border', 'Noise', 'Centroid'], a: 1, why: 'Not enough neighbours to be core, but reachable from a core → border.', no: ['Needs ≥ 4.', null, 'It is reachable from a core.', 'DBSCAN has no centroids.'] },
      { t: 'tf', q: 'True or false: DBSCAN requires the number of clusters in advance.', a: false, why: 'False. The number of clusters emerges from ε and MinPts.' },
      { t: 'fill', q: 'Points that are neither core nor border are labelled ____.', a: ['noise', 'outliers', 'outlier'], why: 'Noise points get label −1.' },
      { t: 'scn', q: 'Almost every point is labelled noise. What should you change?', o: ['Increase ε or decrease MinPts', 'Decrease ε', 'Increase MinPts', 'Add more clusters'], a: 0, why: 'The density threshold is too strict; loosen it.', no: [null, 'Even stricter.', 'Even stricter.', 'DBSCAN has no k.'] },
      { t: 'scn', q: 'One tight cluster and one sparse cluster: either the sparse one is noise or both merge with nearby noise. Best option?', o: ['Use K-Means', 'Use HDBSCAN/OPTICS (variable density)', 'Increase MinPts only', 'Remove the sparse cluster'], a: 1, why: 'A single ε cannot describe multiple densities; hierarchical density methods can.', no: ['Assumes spherical clusters.', null, 'Does not fix the single-ε problem.', 'Data loss.'] },
      { t: 'num', q: 'Points (0,0), (1,0), (0,1), (3,3). With ε = 1.0 and MinPts = 3, how many core points are there?', a: 1, tol: 0, why: 'Only (0,0) has 3 points within distance 1 (itself, (1,0), (0,1)); the distance between (1,0) and (0,1) is √2 > 1.' },
      { t: 'order', q: 'Order DBSCAN’s steps.', o: ['Choose ε and MinPts', 'Compute a point’s ε-neighbourhood', 'If core, start a new cluster', 'Expand through density-reachable points', 'Mark unreachable points as noise'], why: 'Parameters → region query → core test → expansion → noise.' },
      { t: 'match', q: 'Match each concept to its meaning.', o: [['ε', 'Neighbourhood radius'], ['MinPts', 'Density threshold'], ['Core point', 'Seeds/extends clusters'], ['Border point', 'In a cluster but cannot extend it'], ['k-distance graph', 'Tool for choosing ε']], why: 'Core vocabulary of DBSCAN.' },
      { t: 'tf', q: 'True or false: DBSCAN can find crescent-shaped clusters that K-Means cannot.', a: true, why: 'True. Clusters follow chains of dense points regardless of shape.' },
      { t: 'mcq', q: 'Without a spatial index, DBSCAN’s worst-case time is roughly…', o: ['O(n)', 'O(n log n)', 'O(n²)', 'O(2ⁿ)'], a: 2, why: 'Each of n region queries scans n points.', no: ['Too optimistic.', 'With an index (average case).', null, 'No.'] }
    ],
    L: { scenario: 'A food-delivery start-up has millions of GPS drop-off points and wants to find “hotspots” — but doesn’t know how many there are, and some points are GPS errors.', model: '<p>“Use <b>DBSCAN</b>. Pick a radius ε (say 150 m) and a minimum count (say 20 drop-offs). Any point with at least 20 drop-offs within 150 m is a <b>core</b> point — the middle of a hotspot. Hotspots grow by stepping from core point to core point, so they can be any shape, like a long street. Points at the edges join as <b>border</b> points; lonely points — like GPS glitches in the sea — are labelled <b>noise</b>. You don’t choose the number of hotspots. Pick ε using a k-distance plot, and be aware that a single ε struggles if the city centre is far denser than the suburbs.”</p>', checklist: ['ε and MinPts parameters', 'Core / border / noise', 'Clusters grow via density-reachability', 'Arbitrary shapes, no k', 'Noise detection', 'Varying-density limitation'] },
    M: {
      myths: [['Border points can grow clusters.', 'Only core points extend clusters.', 'Explains why P11 stays noise in Section G.'], ['DBSCAN needs k.', 'It needs ε and MinPts instead.', ''], ['Noise means bad data.', 'Noise means sparse relative to ε; it may be genuine anomalies.', ''], ['One ε fits all clusters.', 'Varying densities break DBSCAN.', 'HDBSCAN addresses this.'], ['MinPts excludes the point itself.', 'In the original definition and scikit-learn, the count includes the point.', 'State your convention in exams.']],
      sheet: { def: 'Density-based clustering: core points (≥ MinPts within ε) form clusters via density-reachability; border points attach; others are noise.', flow: 'choose ε, MinPts (k-distance knee) → for each point: region query → core? start/expand cluster : noise → border points absorbed → output clusters + noise', points: ['No k; arbitrary shapes; noise labelled.', 'Core: |N_ε| ≥ MinPts; border: near core; noise: neither.', 'Only core points extend clusters.', 'Very sensitive to ε; use k-distance graph.', 'Fails with varying density → HDBSCAN/OPTICS.'], keywords: ['ε', 'MinPts', 'core point', 'noise', 'density-reachable'] }
    }
  });
})();
