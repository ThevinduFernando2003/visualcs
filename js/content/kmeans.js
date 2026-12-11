/* VisualCS content — K-Means (sections A–M). Simulation: js/viz/kmeans.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Worked-example points (customers: annual spend k$, visits/month). */
  VCS.kmPoints = [[1, 1], [1.5, 2], [3, 4], [5, 7], [3.5, 5], [4.5, 5], [3.5, 4.5]];

  VCS.defineTopic('kmeans', {
    tagline: 'Pick <b>k</b> centroids, give every point to its nearest centroid, move each centroid to the <b>mean</b> of its points — repeat until nothing changes.',
    A: {
      what: 'K-Means is an <b>unsupervised clustering algorithm</b> that partitions data into <b>k</b> groups so that each point belongs to the cluster with the nearest centroid (cluster mean).',
      why: 'Analysts needed a fast, simple way to find natural groups in unlabelled numeric data. Lloyd’s algorithm (1957, published 1982) iteratively refines groupings and scales to millions of points.',
      problem: 'Segmenting unlabelled data into compact groups: customer segments, colour quantisation, document groups, sensor regimes.',
      where: 'Customer segmentation in retail and telecoms, image compression (reducing colours), grouping news articles, initial clustering for anomaly detection, vector quantisation in signal processing.',
      happens: 'Two steps alternate: assignment (each point → nearest centroid) and update (each centroid → mean of its points), each lowering the within-cluster sum of squares until convergence.',
      model: '<b>Pizza shops choosing locations.</b> Customers go to the nearest shop; each shop then moves to the centre of its customers; repeat until no customer switches shop.',
      outcomes: ['Run K-Means by hand for two iterations with exact distances and means.', 'Explain why WCSS never increases and the algorithm converges.', 'Choose k with the elbow method and silhouette score.', 'Explain random vs k-means++ initialisation and local minima.', 'Identify failure cases: non-spherical clusters, different densities, outliers, unscaled features.']
    },
    B: {
      title: 'Opening pizza shops',
      story: 'A chain will open 3 pizza shops in a town. They drop 3 pins on the map at random. Each household orders from its nearest pin. Then each shop moves to the average location of its households. Some households now have a different nearest shop and switch. After a few rounds nobody switches and the shops stop moving.',
      life: [['🏠', 'Households', 'Points to group.'], ['📍', 'Shop pins', 'Centroids.'], ['🚶', 'Order from nearest shop', 'Assignment step.'], ['🚚', 'Move shop to the middle of its customers', 'Update step.'], ['🛑', 'Nobody switches', 'Convergence.']],
      tech: [['●', 'Data points xᵢ', 'Numeric feature vectors.'], ['★', 'Centroids μⱼ', 'Mean of the cluster’s points.'], ['📏', 'argmin‖xᵢ − μⱼ‖²', 'Squared Euclidean distance.'], ['∑', 'μⱼ = mean of Cⱼ', 'Minimises squared error for fixed assignments.'], ['📉', 'WCSS', 'Σ‖xᵢ − μ_c(i)‖² decreases every step.']],
      map: [['Households', 'Data points', 'Points may have many dimensions, not just map coordinates.'], ['Shop moving to the middle', 'Centroid = arithmetic mean', 'The mean may be a location where no point exists (not a medoid).'], ['Nearest shop', 'Euclidean distance', 'Other distances change the algorithm (K-Medians, K-Medoids).'], ['Random first pins', 'Initialisation', 'Bad starting pins can trap the chain in a poor layout (local minimum).'], ['Number of shops', 'k (chosen in advance)', 'K-Means cannot decide k by itself.']],
      reality: 'K-Means minimises the within-cluster sum of squares, which implicitly assumes <b>roughly spherical, similarly sized clusters</b>. It always converges, but only to a <b>local</b> optimum — libraries run it several times (scikit-learn n_init) with k-means++ seeding and keep the best.'
    },
    C: {
      intro: 'Objective and the two alternating steps.',
      math: `<div class="formula" role="img" aria-label="Minimise J equals the sum over clusters j of the sum over points in cluster j of the squared distance to mu j">
        <span class="fp c6" data-tip="<b>Objective J (WCSS / inertia)</b>Total squared distance of every point to its cluster centroid.">J</span> = Σ<sub>j=1..k</sub> Σ<sub><span class="fp c1">x ∈ C<sub>j</sub></span></sub> ‖<span class="fp c1">x</span> − <span class="fp c4" data-tip="<b>Centroid</b>Mean of the points in cluster j.">μ<sub>j</sub></span>‖²</div>
        <div class="grid g-2"><div class="formula" style="font-size:1.15rem"><b>Assign:</b> c(i) = argmin<sub>j</sub> ‖x<sub>i</sub> − μ<sub>j</sub>‖²</div><div class="formula" style="font-size:1.15rem"><b>Update:</b> μ<sub>j</sub> = (1/|C<sub>j</sub>|) Σ<sub>x∈C<sub>j</sub></sub> x</div></div>
        <div class="callout"><b>Why it converges:</b> the assignment step cannot increase J (each point picks its closest centroid) and the update step cannot increase J (the mean minimises squared distances). J is bounded below by 0 and there are finitely many partitions, so the algorithm stops.</div>`,
      diagram: {
        w: 1100, h: 230, title: 'K-Means loop', desc: 'Choose k and initialise centroids, assign each point to its nearest centroid, update centroids to cluster means, check for changes; loop until no assignment changes, then evaluate.',
        nodes: [['k', 20, 70, 160, 80, 'Choose k', 'elbow / silhouette', 'slate', { d: 'k is a hyper-parameter set by you.' }], ['init', 210, 70, 170, 80, 'Initialise', 'random / k-means++', 'amber', { d: 'Pick k starting centroids.' }], ['as', 410, 70, 170, 80, 'Assign', 'nearest centroid', 'blue', { d: 'Each point joins the cluster of its closest centroid.' }], ['up', 610, 70, 170, 80, 'Update', 'centroid = mean', 'green', { d: 'Recompute each centroid as the mean of its points.' }], ['chk', 810, 70, 130, 80, 'Changed?', 'assignments / shift', 'red', { d: 'Stop when no point changes cluster (or shift < tolerance / max iterations).' }], ['done', 970, 70, 120, 80, 'Output', 'clusters + WCSS', 'purple', { d: 'Final labels and centroids.' }]],
        edges: [['k', 'init', ''], ['init', 'as', ''], ['as', 'up', ''], ['up', 'chk', ''], ['chk', 'as', 'yes → repeat', { via: [[875, 195], [495, 195]] }], ['chk', 'done', 'no']]
      },
      legend: [['blue', 'Assignment step'], ['green', 'Update step'], ['red', 'Convergence test']]
    },
    D: {
      intro: 'Watch every assignment and update. Lines connect points to their centroid during assignment; centroid trails show how they moved. The right panel shows WCSS for k = 1…8 (elbow) and the current silhouette.',
      whatif: 'Try <b>Bad init</b> (two centroids start in one blob → stuck in a poor local minimum), <b>Moons</b> (non-spherical shapes K-Means cannot capture), and switch to <b>k-means++</b> initialisation.',
      reality: 'Production implementations use k-means++ (default in scikit-learn), multiple restarts, and mini-batch variants for very large data.'
    },
    E: [
      ['Choose k and initialise centroids', 'Pick k; place k initial centroids (random points or k-means++).', 'The algorithm needs starting centres; k is not learned.', 'Analyst + initialiser', 'Data, k', 'k centroids', 'Assign points.'],
      ['Assignment step', 'Compute each point’s distance to every centroid and assign it to the nearest.', 'Minimises J for fixed centroids.', 'Distance computation', 'Points, centroids', 'Cluster labels', 'Update centroids.'],
      ['Update step', 'Move each centroid to the mean of its assigned points.', 'Minimises J for fixed assignments.', 'Mean computation', 'Labels, points', 'New centroids', 'Check for changes.'],
      ['Repeat until convergence', 'Alternate assign and update until no label changes (or centroids move < tolerance).', 'J strictly decreases until a fixed point.', 'Loop control', 'Old vs new labels', 'Stable clusters', 'Evaluate.'],
      ['Evaluate the clustering', 'Compute WCSS, compare k values (elbow) and the silhouette coefficient.', 'Checks that k and the result are sensible.', 'Evaluation metrics', 'Final clusters', 'WCSS, silhouette', 'Interpret / act.']
    ],
    F: [
      { term: 'Centroid', def: 'The mean position of all points in a cluster.', purpose: 'Represents the cluster; used for assignment.', how: 'μ = (1/n)Σx per dimension.', example: 'Points (1,1),(1.5,2) → centroid (1.25, 1.5).', related: 'Medoid', deep: '<p>Because it is a mean, a centroid is pulled by outliers. K-Medoids uses an actual data point (medoid) and is more robust.</p>' },
      { term: 'WCSS (inertia)', alias: ['wcss', 'inertia', 'sse'], def: 'Within-cluster sum of squared distances to centroids.', purpose: 'K-Means’ objective; measures compactness.', how: 'Σᵢ ‖xᵢ − μ_c(i)‖².', example: 'WCSS falls from 60 to 15 as k goes 1 → 3, then flattens.', related: 'Elbow method', deep: '<p>WCSS always decreases as k increases (k = n gives 0), so it cannot choose k alone — look for the elbow.</p>' },
      { term: 'Elbow method', alias: ['elbow'], def: 'Plot WCSS against k and pick the k where the decrease sharply slows.', purpose: 'Heuristic for choosing k.', how: 'Run K-Means for k = 1..K and look for the bend.', example: 'Bend at k = 3 → choose 3 clusters.', related: 'Silhouette', deep: '<p>Elbows are often ambiguous; combine with silhouette, gap statistic, or domain knowledge.</p>' },
      { term: 'Silhouette coefficient', alias: ['silhouette'], def: 's(i) = (b − a)/max(a, b), where a = mean distance to own cluster, b = mean distance to the nearest other cluster.', purpose: 'Measures how well each point fits its cluster (−1 … 1).', how: 'Average s(i) over points; higher is better.', example: 'Mean silhouette 0.72 = well-separated clusters.', related: 'Cluster validity', deep: '<p>s ≈ 1: well clustered; ≈ 0: on a boundary; &lt; 0: probably in the wrong cluster.</p>' },
      { term: 'k-means++', alias: ['kmeans++'], def: 'An initialisation that spreads initial centroids: each new centroid is chosen with probability ∝ D(x)², its squared distance to the nearest chosen centroid.', purpose: 'Better starts, fewer bad local minima, faster convergence.', how: 'First centroid random; subsequent ones favour far points.', example: 'Avoids two centroids starting in the same blob.', related: 'Local minimum', deep: '<p>Arthur & Vassilvitskii (2007) proved an expected O(log k) approximation of the optimal WCSS.</p>' },
      { term: 'Local minimum', def: 'A clustering where no single assign/update step improves J, but a better clustering exists.', purpose: 'Explains why results depend on initialisation.', how: 'Lloyd’s algorithm is greedy.', example: 'Two centroids share one blob, a third covers two blobs.', related: 'Restarts', deep: '<p>Finding the global optimum is NP-hard in general; restarts (n_init) mitigate it.</p>' },
      { term: 'Feature scaling', alias: ['scaling'], def: 'Rescaling features so they contribute comparably to distance.', purpose: 'Without it, large-range features dominate clusters.', how: 'Standardise (z-score) or min–max before clustering.', example: 'Income in rupees vs age in years.', related: 'Normalisation', deep: '<p>K-Means is not scale-invariant; always scale numeric features unless they share units.</p>' }
    ],
    G: function () {
      const P = VCS.kmPoints, f2 = x => VCS.fmt(x, 2);
      const tr = VCS.algo.kmeansTrace(P, 2, { centroids: [[1, 1], [5, 7]], maxIter: 10 });
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const steps = [];
      steps.push(['Data and initial centroids (k = 2)', `<div class="calc">${P.map((p, i) => `P${i + 1} (${p[0]}, ${p[1]})`).join('   ')}\nInitial centroids: μ1 = (1, 1) [P1], μ2 = (5, 7) [P4]</div>`]);
      let it = 1;
      for (let t = 1; t < tr.length; t++) {
        const f = tr[t];
        if (f.phase === 'assign' || f.phase === 'converged') {
          const C = tr[t - 1].C;
          steps.push([`Iteration ${it}: assignment`, `<div class="table-wrap"><table class="data"><thead><tr><th>Point</th><th class="num">d to μ1 (${f2(C[0][0])}, ${f2(C[0][1])})</th><th class="num">d to μ2 (${f2(C[1][0])}, ${f2(C[1][1])})</th><th>Cluster</th></tr></thead><tbody>${P.map((p, i) => `<tr><td>P${i + 1}</td><td class="num">${f2(d(p, C[0]))}</td><td class="num">${f2(d(p, C[1]))}</td><td>${f.lab[i] + 1}</td></tr>`).join('')}</tbody></table></div><p>${f.phase === 'converged' ? '<b>No point changed cluster → converged.</b>' : `${f.moved} point(s) changed cluster.`}</p>`]);
        } else if (f.phase === 'update') {
          const C = f.C; const m = j => P.filter((_, i) => f.lab[i] === j);
          steps.push([`Iteration ${it}: update`, `<div class="calc">${[0, 1].map(j => `μ${j + 1} = mean of {${m(j).map(p => `(${p.join(',')})`).join(' ')}} = (${f2(C[j][0])}, ${f2(C[j][1])})`).join('\n')}\nWCSS = <span class="hl">${f2(f.wcss)}</span></div>`]);
          it++;
        }
      }
      const last = tr[tr.length - 1];
      return {
        intro: 'Seven customers described by (annual spend in $1,000, visits per month). Distances are Euclidean; all numbers are computed live by the same code as the simulation.',
        steps,
        result: `<p>Final clusters: <b>C1 = {${P.map((p, i) => last.lab[i] === 0 ? 'P' + (i + 1) : '').filter(Boolean).join(', ')}}</b>, <b>C2 = {${P.map((p, i) => last.lab[i] === 1 ? 'P' + (i + 1) : '').filter(Boolean).join(', ')}}</b>; centroids (${f2(last.C[0][0])}, ${f2(last.C[0][1])}) and (${f2(last.C[1][0])}, ${f2(last.C[1][1])}); WCSS = ${f2(last.wcss)}.</p>`,
        interpret: 'Two segments: occasional low spenders and frequent higher spenders. The result depends on the initial centroids; different starts could converge elsewhere.',
        tryit: ['Using the final centroids, which cluster would a new customer (2, 2.5) join?', `<div class="calc">d to μ1 = ${f2(d([2, 2.5], last.C[0]))}, d to μ2 = ${f2(d([2, 2.5], last.C[1]))} → cluster <span class="hl">${d([2, 2.5], last.C[0]) < d([2, 2.5], last.C[1]) ? 1 : 2}</span></div>`]
      };
    },
    H: {
      tables: [{ title: 'K-Means vs DBSCAN vs hierarchical clustering', head: ['Aspect', 'K-Means', 'DBSCAN', 'Hierarchical (agglomerative)'], rows: [['Need k?', 'Yes', 'No (needs ε, MinPts)', 'No (cut the dendrogram)'], ['Cluster shapes', 'Convex, spherical', 'Arbitrary', 'Depends on linkage'], ['Outliers', 'Pulled into clusters', 'Labelled as noise', 'Often become singletons'], ['Complexity', 'O(n·k·t) — fast', 'O(n log n) with index, O(n²) worst', 'O(n²)–O(n³) memory/time'], ['Deterministic?', 'No (initialisation)', 'Yes (except border ties)', 'Yes'], ['Best for', 'Large data, compact blobs', 'Noisy data, odd shapes', 'Small data, need hierarchy']] }],
      visual: '<p class="muted">The Clustering Overview page runs all three algorithms on the same dataset side by side.</p>',
      choose: { options: ['K-Means', 'DBSCAN', 'Hierarchical'], questions: [['Do you know (roughly) how many clusters you want?', [3, 0, 1], [0, 2, 2], 'K-Means needs k up front.'], ['Are clusters irregular shapes with noise/outliers?', [0, 3, 1], [2, 0, 1], 'Density-based clustering handles both.'], ['Is the dataset very large (millions of points)?', [3, 1, 0], [1, 1, 2], 'K-Means (or mini-batch) scales best.'], ['Do you want a full hierarchy (taxonomy) of groups?', [0, 0, 3], [1, 1, 0], 'A dendrogram shows nested groupings.']] }
    },
    I: {
      adv: [['Simple and fast', 'Linear in n per iteration.'], ['Scales', 'Works on millions of points (mini-batch).'], ['Guaranteed convergence', 'WCSS decreases monotonically.'], ['Interpretable', 'Centroids summarise each segment.']],
      dis: [['Must choose k', 'Elbow/silhouette are heuristics.'], ['Initialisation-dependent', 'Local minima; needs restarts.'], ['Sensitive to outliers', 'Means are pulled by extremes.'], ['Scale-sensitive', 'Requires feature scaling.']],
      lim: [['Non-spherical shapes (moons, rings)', 'Use DBSCAN or spectral clustering.'], ['Very different cluster sizes/densities', 'K-Means splits big clusters.'], ['Categorical data', 'Use K-Modes.'], ['Noise-heavy data', 'Outliers distort centroids.']],
      apps: [['Retail', 'Customer segmentation for targeted marketing.'], ['Image processing', 'Colour quantisation / compression.'], ['Document clustering', 'Grouping news articles by topic (TF-IDF vectors).'], ['Telecom', 'Usage-pattern segments.'], ['Vector databases', 'IVF indexes cluster embeddings with K-Means to speed up search.']]
    },
    J: {
      defs: [['K-Means', `An ${kw('unsupervised')}, ${kw('partitioning')} clustering algorithm that divides data into ${kw('k clusters')} by iteratively ${kw('assigning points to the nearest centroid')} and ${kw('updating centroids to cluster means')}.`], ['WCSS', `${kw('Within-cluster sum of squares')}, the objective K-Means minimises.`], ['Elbow method', `Choosing k at the ${kw('bend')} of the WCSS-vs-k curve.`]],
      two: [['State two limitations of K-Means.', '<p>Requires <mark class="kw">k in advance</mark>; sensitive to <mark class="kw">initialisation and outliers</mark>; assumes <mark class="kw">spherical</mark> clusters (any two).</p>'], ['What is a centroid?', '<p>The <mark class="kw">mean</mark> of all points in a cluster, used to represent it.</p>'], ['Why does K-Means always converge?', '<p>Both steps <mark class="kw">never increase WCSS</mark>, and there are finitely many partitions, so it reaches a fixed point (a <mark class="kw">local minimum</mark>).</p>']],
      five: [['Explain the K-Means algorithm with a flowchart.', '<h4>Diagram cue</h4><pre>Start → choose k → init centroids → assign to nearest → update = mean → changed? —yes→ assign\n                                                                   —no→ stop</pre><p>Write each step with the formula and one line of purpose (1 mark each).</p>'], ['How do you choose k?', '<ul><li><mark class="kw">Elbow method</mark>: WCSS vs k bend.</li><li><mark class="kw">Silhouette</mark>: maximise mean s(i).</li><li>Gap statistic.</li><li>Domain knowledge (e.g. 3 product tiers).</li><li>Note WCSS always falls with k, so do not minimise it directly.</li></ul>']],
      ten: [['Explain K-Means clustering with a numerical example of two iterations. Discuss its strengths, weaknesses and how to choose k.', '<h4>Introduction</h4><p>Unsupervised partitioning; objective WCSS.</p><h4>Algorithm</h4><p>Initialise, assign (argmin distance), update (mean), repeat.</p><h4>Example</h4><p>Use the 7-point example in Section G: show distance tables, new centroids, WCSS.</p><h4>Diagram</h4><p>Scatter plot with centroids moving.</p><h4>Choosing k</h4><p>Elbow, silhouette.</p><h4>Strengths/weaknesses</h4><p>Fast, simple vs k, initialisation, outliers, shapes; k-means++ and restarts.</p><h4>Conclusion</h4><p>Excellent baseline for compact numeric clusters; use alternatives for noise and arbitrary shapes.</p>']],
      compare: [['Compare K-Means and DBSCAN.', '<p>Use the Section H table: need for k, shapes, outliers, determinism, complexity (1 mark each).</p>']],
      numerical: [['Points A(2,10), B(2,5), C(8,4), D(5,8), E(7,5), F(6,4), G(1,2), H(4,9). Initial centroids A, D, G (k = 3). Perform one assignment and update.', (() => {
        const P = [[2, 10], [2, 5], [8, 4], [5, 8], [7, 5], [6, 4], [1, 2], [4, 9]], N = 'ABCDEFGH', C = [[2, 10], [5, 8], [1, 2]];
        const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
        const lab = P.map(p => { const ds = C.map(c => d(p, c)); return ds.indexOf(Math.min(...ds)); });
        const NC = C.map((c, j) => { const m = P.filter((_, i) => lab[i] === j); return [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length]; });
        return `<div class="calc">${P.map((p, i) => `${N[i]}: ${C.map(c => VCS.fmt(d(p, c), 2)).join(' | ')} → C${lab[i] + 1}`).join('\n')}\nC1 = {${N.split('').filter((_, i) => lab[i] === 0).join(',')}} → μ1 = (${NC[0].map(v => VCS.fmt(v, 2)).join(', ')})\nC2 = {${N.split('').filter((_, i) => lab[i] === 1).join(',')}} → μ2 = (${NC[1].map(v => VCS.fmt(v, 2)).join(', ')})\nC3 = {${N.split('').filter((_, i) => lab[i] === 2).join(',')}} → μ3 = (${NC[2].map(v => VCS.fmt(v, 2)).join(', ')})</div><p class="exam-tip">Classic Han & Kamber-style exercise; distances are Euclidean.</p>`;
      })()]],
      marks: '<ul class="mb-0"><li>Definition/objective: 2.</li><li>Algorithm steps/flowchart: 3.</li><li>Correct numerical iteration: 3.</li><li>Choosing k + limitations: 2.</li></ul>',
      keywords: ['unsupervised', 'partitioning', 'centroid', 'k', 'Euclidean distance', 'assignment step', 'update step', 'WCSS', 'convergence', 'local minimum', 'elbow method', 'k-means++']
    },
    K: [
      { t: 'order', q: 'Order the K-Means steps.', o: ['Choose k', 'Initialise k centroids', 'Assign each point to the nearest centroid', 'Recompute centroids as cluster means', 'Repeat until assignments stop changing'], why: 'Lloyd’s algorithm alternates assignment and update after initialisation.' },
      { t: 'num', q: 'Centroid of (2, 4), (4, 6) and (6, 8)? Give the x-coordinate.', a: 4, tol: 0, why: '(2 + 4 + 6)/3 = 4 (y = 6).' },
      { t: 'mcq', q: 'K-Means minimises…', o: ['Number of clusters', 'Within-cluster sum of squared distances', 'Between-cluster distance only', 'Classification error'], a: 1, why: 'Its objective is WCSS (inertia).', no: ['k is fixed.', null, 'Not directly.', 'There are no labels.'] },
      { t: 'tf', q: 'True or false: K-Means always finds the globally optimal clustering.', a: false, why: 'False. It converges to a local minimum that depends on initialisation.' },
      { t: 'scn', q: 'Your data forms two crescent moons; K-Means with k = 2 cuts each moon in half. Best fix?', o: ['Increase k', 'Use DBSCAN or spectral clustering', 'Use k-means++', 'Scale the features'], a: 1, why: 'K-Means assumes convex/spherical clusters; density-based methods follow shapes.', no: ['More pieces, still wrong.', null, 'Better init, same convex bias.', 'Scaling does not change the shape bias.'] },
      { t: 'fill', q: 'The initialisation that chooses each new centroid with probability proportional to squared distance is called k-means____.', a: ['++', 'plus plus', 'k-means++'], why: 'k-means++ spreads the initial centroids.' },
      { t: 'num', q: 'Distance from (1, 1) to (4, 5)?', a: 5, tol: 0.001, why: '√(3² + 4²) = 5.' },
      { t: 'match', q: 'Match the term to its meaning.', o: [['Centroid', 'Mean of a cluster’s points'], ['WCSS', 'Objective that K-Means minimises'], ['Elbow', 'Bend in WCSS-vs-k curve'], ['Silhouette', 'Fit of a point to its own vs nearest cluster'], ['Inertia', 'Another name for WCSS']], why: 'Core vocabulary.' },
      { t: 'scn', q: 'Income (thousands) and age (years) are clustered; all clusters split only by income. What went wrong?', o: ['k too small', 'Features were not scaled', 'Too many iterations', 'Wrong initialisation only'], a: 1, why: 'Large-range features dominate Euclidean distance.', no: ['Not the main issue.', null, 'Iterations do not cause this.', 'Initialisation is not the root cause.'] },
      { t: 'tf', q: 'True or false: WCSS always decreases (or stays equal) when k increases, if the optimum is found for each k.', a: true, why: 'True. More centroids can only reduce squared distances; at k = n it is 0. That is why you look for an elbow.' }
    ],
    L: { scenario: 'A small online bookshop wants to email different offers to different “types” of customers but has no labels. Explain K-Means to the owner.', model: '<p>“We describe each customer by a few numbers — say how much they spend and how often they visit — and pick how many groups we want, say 3. The computer drops 3 ‘group centres’ and every customer joins the <b>nearest</b> centre. Then each centre moves to the <b>average</b> of its customers. Some customers are now closer to another centre and switch. We repeat until nobody switches. Each final centre describes a segment, like ‘rare big spenders’. We check whether 3 was a good choice with an <b>elbow</b> chart, and we must put spend and visits on the same scale first. It works best for round, compact groups and can be thrown off by a few extreme customers.”</p>', checklist: ['k chosen in advance', 'Assign to nearest centroid', 'Centroid = mean, recomputed', 'Repeat until stable', 'Choosing k (elbow/silhouette)', 'Scaling and outlier/shape limitations'] },
    M: {
      myths: [['K-Means finds the true number of clusters.', 'k is supplied by you; elbow/silhouette only guide it.', 'Know the heuristics.'], ['Centroids are actual data points.', 'Centroids are means; medoids are data points.', 'K-Medoids differs here.'], ['It finds the global optimum.', 'Only a local optimum; use restarts and k-means++.', ''], ['Works for any shape.', 'Assumes roughly spherical, similar-size clusters.', 'Use DBSCAN for odd shapes.'], ['Scaling does not matter.', 'Distances are dominated by large-range features.', 'Standardise first.']],
      sheet: { def: 'Unsupervised partitioning into k clusters minimising WCSS by alternating nearest-centroid assignment and mean update.', flow: 'choose k → init (random / k-means++) → assign argmin‖x−μ‖² → update μ = mean → repeat until no change → evaluate (WCSS, elbow, silhouette)', points: ['Objective J = Σ‖x − μ‖² (WCSS).', 'Both steps never increase J → converges (local min).', 'k-means++ & restarts reduce bad minima.', 'Choose k: elbow, silhouette.', 'Fails on non-spherical shapes, outliers, unscaled data.'], keywords: ['centroid', 'WCSS', 'elbow', 'k-means++', 'local minimum'], formula: 'J = Σⱼ Σ_{x∈Cⱼ} ‖x − μⱼ‖²' }
    }
  });
})();
