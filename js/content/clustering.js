/* VisualCS content — Clustering overview (sections A–M). Simulation: js/viz/clustering.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.defineTopic('clustering', {
    tagline: 'Group similar items <b>without labels</b>. Different families — <b>partitioning</b>, <b>density-based</b>, <b>hierarchical</b> — make different assumptions about what a “cluster” is.',
    A: {
      what: 'Clustering is <b>unsupervised learning</b> that divides data into groups (clusters) so that items in the same group are more similar to each other than to items in other groups.',
      why: 'Most real data has no labels (nobody tags each customer with a “segment”). Clustering lets us discover structure — segments, topics, anomalies — before we know what to look for.',
      problem: 'Exploratory grouping: segmenting customers, organising documents, compressing data, detecting outliers, and creating labels for later supervised learning.',
      where: 'Marketing segmentation, Google News grouping stories, image segmentation, genetics (similar gene profiles), anomaly detection in networks, recommendation systems.',
      happens: 'A similarity or distance measure is defined; an algorithm groups points by that measure under its own notion of “cluster”; validity indices judge the result.',
      model: '<b>Sorting a drawer of mixed socks without knowing the pairs.</b> Your result depends on what you treat as “similar” — colour, size, pattern — and on whether you insist on a fixed number of piles.',
      outcomes: ['Distinguish supervised from unsupervised learning.', 'Compute Euclidean, Manhattan and cosine distances.', 'Classify algorithms into partitioning, hierarchical, density-based, grid and model-based methods.', 'Predict which algorithm suits a dataset’s shape and noise.', 'Evaluate clusters with WCSS, silhouette and the elbow method.']
    },
    B: {
      title: 'Sorting a sock drawer',
      story: 'You dump unlabelled socks on the bed. One approach: decide on 3 piles and put each sock on the pile whose “average sock” it resembles most (partitioning). Another: find places where lots of similar socks lie together and call those piles, ignoring odd single socks (density). A third: first join the two most identical socks, then join pairs into small groups, and keep going to make a family tree of socks (hierarchical).',
      life: [['🧦', 'Socks', 'Data points.'], ['🎨', 'What counts as similar', 'Distance/similarity measure.'], ['🗂️', 'Fixed number of piles', 'Partitioning (K-Means).'], ['🫧', 'Dense heaps', 'Density-based (DBSCAN).'], ['🌳', 'Family tree of socks', 'Hierarchical clustering.']],
      tech: [['📍', 'Feature vectors', 'Numeric descriptions of items.'], ['📏', 'Distance metric', 'Euclidean, Manhattan, cosine…'], ['🎯', 'K-Means', 'k centroids, WCSS objective.'], ['🌌', 'DBSCAN', 'ε, MinPts, core/border/noise.'], ['🌲', 'Agglomerative', 'Linkage, dendrogram.']],
      map: [['Similar-looking socks', 'Small distance in feature space', 'Results depend heavily on feature choice and scaling.'], ['Pile', 'Cluster', 'Clusters are discovered, not “correct answers”; there may be several valid groupings.'], ['Odd single sock', 'Noise / outlier', 'Only some algorithms (DBSCAN) explicitly allow points to belong to no cluster.']],
      reality: 'There is no universally best clustering algorithm (a “no free lunch” result): each encodes assumptions about shape, density and size. Always visualise and validate.'
    },
    C: {
      intro: 'A taxonomy of clustering methods (Han & Kamber) and the distance measures they rely on.',
      math: `<div class="grid g-3"><div class="formula" style="font-size:1.05rem"><b>Euclidean</b><br>√Σ(xᵢ − yᵢ)²</div><div class="formula" style="font-size:1.05rem"><b>Manhattan</b><br>Σ|xᵢ − yᵢ|</div><div class="formula" style="font-size:1.05rem"><b>Cosine similarity</b><br>x·y / (‖x‖‖y‖)</div></div>`,
      diagram: {
        w: 1100, h: 320, title: 'Clustering method families', desc: 'Clustering methods divide into partitioning (K-Means, K-Medoids), hierarchical (agglomerative, divisive), density-based (DBSCAN, OPTICS, HDBSCAN), grid-based (STING, CLIQUE) and model-based (Gaussian mixture models).',
        nodes: [
          ['root', 450, 20, 200, 60, 'Clustering', 'unsupervised grouping', 'p'],
          ['part', 20, 150, 190, 70, 'Partitioning', 'K-Means · K-Medoids', 'blue', { d: 'Divide into k groups optimising an objective (e.g. WCSS). Fast; spherical clusters.' }],
          ['hier', 230, 150, 190, 70, 'Hierarchical', 'agglomerative · divisive', 'purple', { d: 'Build a tree of nested clusters; cut it for flat clusters.' }],
          ['dens', 440, 150, 200, 70, 'Density-based', 'DBSCAN · OPTICS · HDBSCAN', 'pink', { d: 'Clusters are dense regions; noise is sparse.' }],
          ['grid', 660, 150, 190, 70, 'Grid-based', 'STING · CLIQUE', 'teal', { d: 'Quantise space into cells; cluster dense cells. Fast on huge low-dimensional data.' }],
          ['model', 870, 150, 210, 70, 'Model-based', 'Gaussian mixtures (EM)', 'amber', { d: 'Assume data generated by a mixture of distributions; soft membership probabilities.' }],
          ['eval', 340, 250, 420, 56, 'Evaluation', 'WCSS · elbow · silhouette · Davies–Bouldin · external indices', 'green', { d: 'Internal indices use only the data; external indices compare with known labels.' }]
        ],
        edges: [['root', 'part', ''], ['root', 'hier', ''], ['root', 'dens', ''], ['root', 'grid', ''], ['root', 'model', '']]
      },
      legend: [['blue', 'Partitioning'], ['purple', 'Hierarchical'], ['pink', 'Density'], ['amber', 'Model-based']]
    },
    D: {
      intro: 'The <b>same dataset</b> is clustered three ways, side by side. Step through to run each algorithm, then compare silhouettes. Change the dataset to see which assumptions break.',
      whatif: 'On <b>Moons</b> K-Means fails while DBSCAN and single-linkage succeed; on <b>Blobs + noise</b> K-Means absorbs the noise; on <b>Varying density</b> everyone struggles.',
      reality: 'In practice you would also scale features, try several parameter values, and check stability across random seeds or bootstrap samples.'
    },
    E: [
      ['Represent and measure', 'Turn items into feature vectors and choose a distance (after scaling).', 'Clustering is only as good as its notion of similarity.', 'Feature engineering', 'Raw items', 'Scaled vectors + metric', 'Pick an algorithm family.'],
      ['Partitioning: K-Means', 'Assign to nearest of k centroids and update means until stable.', 'Fast, compact clusters.', 'K-Means', 'Vectors, k', 'k clusters', 'Try density-based.'],
      ['Density-based: DBSCAN', 'Grow clusters from core points; mark sparse points as noise.', 'Arbitrary shapes and noise.', 'DBSCAN', 'Vectors, ε, MinPts', 'Clusters + noise', 'Try hierarchical.'],
      ['Hierarchical: agglomerative', 'Merge closest clusters to build a dendrogram; cut at k.', 'Nested structure without fixing k first.', 'Agglomerative clustering', 'Vectors, linkage', 'Dendrogram → clusters', 'Compare.'],
      ['Evaluate and compare', 'Compute silhouette for each result; inspect visually.', 'No ground truth — use internal indices and domain sense.', 'Validity indices', 'Three clusterings', 'Scores, choice', 'Use the best-suited result.']
    ],
    F: [
      { term: 'Unsupervised learning', alias: ['unsupervised'], def: 'Learning patterns from data without target labels.', purpose: 'Discover structure.', how: 'Clustering, dimensionality reduction, association.', example: 'Segmenting customers without predefined segments.', related: 'Supervised learning', deep: '<p>Because there is no label, there is no single “accuracy”; evaluation uses internal indices, stability, and usefulness.</p>' },
      { term: 'Distance measure', alias: ['euclidean', 'manhattan', 'cosine', 'distance'], def: 'A function quantifying dissimilarity between two items.', purpose: 'Defines “similar”.', how: 'Euclidean (straight line), Manhattan (grid), cosine (angle, for text), Jaccard (sets).', example: 'd((1,2),(4,6)): Euclidean 5, Manhattan 7.', related: 'Feature scaling', deep: '<p>Cosine ignores vector length, so a short and a long document on the same topic are similar — ideal for TF-IDF or embeddings.</p>' },
      { term: 'Intra- vs inter-cluster distance', alias: ['cohesion', 'separation'], def: 'Intra = within a cluster (cohesion); inter = between clusters (separation).', purpose: 'Good clusters: small intra, large inter.', how: 'Silhouette combines both: (b − a)/max(a, b).', example: 'Tight, far-apart blobs → silhouette near 1.', related: 'Silhouette', deep: '<p>Davies–Bouldin index (lower is better) and Calinski–Harabasz (higher is better) also trade cohesion against separation.</p>' },
      { term: 'Hard vs soft clustering', alias: ['soft clustering', 'fuzzy'], def: 'Hard: each point in exactly one cluster; soft: degrees/probabilities of membership.', purpose: 'Represent ambiguity.', how: 'Gaussian mixture models (EM) and fuzzy c-means give soft memberships.', example: 'A customer 70% “bargain hunter”, 30% “premium”.', related: 'Model-based clustering', deep: '<p>K-Means is the hard-assignment limit of a Gaussian mixture with equal spherical covariances.</p>' },
      { term: 'Cluster validity', alias: ['silhouette', 'elbow', 'validity'], def: 'Measures of how good a clustering is.', purpose: 'Choose algorithms and parameters.', how: 'Internal (silhouette, WCSS, DB index) or external (purity, adjusted Rand index vs known labels).', example: 'Silhouette 0.65 vs 0.32 — prefer the first.', related: 'Elbow method', deep: '<p>Internal indices favour their own assumptions (e.g. silhouette favours convex clusters), so they can mislead on moons.</p>' }
    ],
    G: function () {
      const a = [1, 2], b = [4, 6], c = [5, 1];
      const eu = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1]), mh = (x, y) => Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]);
      const cos = (x, y) => (x[0] * y[0] + x[1] * y[1]) / (Math.hypot(...x) * Math.hypot(...y));
      const f = x => VCS.fmt(x, 3);
      return {
        intro: 'Three customers A(1, 2), B(4, 6), C(5, 1). Which pairs are “similar” depends on the measure.',
        steps: [
          ['Euclidean', `<div class="calc">d(A,B) = √(3² + 4²) = <span class="hl">${f(eu(a, b))}</span>\nd(A,C) = √(4² + 1²) = ${f(eu(a, c))}\nd(B,C) = √(1² + 5²) = ${f(eu(b, c))}</div>`],
          ['Manhattan', `<div class="calc">d(A,B) = 3 + 4 = ${mh(a, b)}\nd(A,C) = 4 + 1 = ${mh(a, c)}\nd(B,C) = 1 + 5 = ${mh(b, c)}</div>`],
          ['Cosine similarity (direction)', `<div class="calc">cos(A,B) = (4 + 12)/(√5·√52) = ${f(cos(a, b))}\ncos(A,C) = (5 + 2)/(√5·√26) = ${f(cos(a, c))}\ncos(B,C) = (20 + 6)/(√52·√26) = ${f(cos(b, c))}</div>`],
          ['Silhouette of one point', (() => { const own = [[1, 2], [1.5, 2.5]], other = [[4, 6], [5, 5]]; const p = [1, 2]; const aa = eu(p, own[1]); const bb = (eu(p, other[0]) + eu(p, other[1])) / 2; return `<div class="calc">Cluster 1 = {(1,2), (1.5,2.5)}, cluster 2 = {(4,6), (5,5)}\na = mean distance to own cluster = ${f(aa)}\nb = mean distance to nearest other cluster = ${f(bb)}\ns = (b − a)/max(a, b) = <span class="hl">${f((bb - aa) / Math.max(aa, bb))}</span></div>`; })()]
        ],
        result: '<p>Under Euclidean distance A is closest to C; under Manhattan A ties more closely with C as well; under cosine (which ignores magnitude) A is most similar to <b>B</b>, because they point in a similar direction.</p>',
        interpret: 'Choosing the distance measure is a modelling decision. For spending profiles where totals matter, use Euclidean on scaled data; for text or embeddings where direction matters, use cosine.',
        tryit: ['Compute the Manhattan and Euclidean distances between (2, 3) and (7, 15).', '<div class="calc">Manhattan = 5 + 12 = <span class="hl">17</span>\nEuclidean = √(25 + 144) = <span class="hl">13</span></div>']
      };
    },
    H: {
      tables: [{ title: 'Families at a glance', head: ['Method', 'Cluster notion', 'Needs', 'Shapes', 'Noise', 'Scale'], rows: [['K-Means', 'Nearest centroid', 'k', 'Convex', 'Absorbed', 'Very large'], ['K-Medoids (PAM)', 'Nearest medoid', 'k', 'Convex', 'More robust', 'Medium'], ['DBSCAN', 'Density-connected', 'ε, MinPts', 'Arbitrary', 'Labelled', 'Large (indexed)'], ['Agglomerative', 'Merge by linkage', 'Linkage, cut', 'Linkage-dependent', 'Singletons', 'Small'], ['Gaussian mixture', 'Probabilistic components', 'k', 'Elliptical', 'Low-probability', 'Medium']] }, { title: 'Supervised vs unsupervised learning', head: ['Aspect', 'Supervised', 'Unsupervised'], rows: [['Labels', 'Required', 'Not required'], ['Goal', 'Predict a target', 'Discover structure'], ['Examples', 'Classification, regression', 'Clustering, association, dimensionality reduction'], ['Evaluation', 'Accuracy, RMSE vs truth', 'Internal indices, usefulness']] }],
      choose: { options: ['K-Means', 'DBSCAN', 'Agglomerative', 'Gaussian mixture'], questions: [['Do you know the number of clusters?', [2, 0, 1, 2], [0, 2, 2, 0], 'K-Means/GMM need k; DBSCAN/hierarchical do not.'], ['Arbitrary shapes and noise?', [0, 3, 1, 0], [2, 0, 1, 1], 'Density-based methods.'], ['Need membership probabilities?', [0, 0, 0, 3], [1, 1, 1, 0], 'GMMs give soft assignments.'], ['Need a hierarchy for a small dataset?', [0, 0, 3, 0], [1, 1, 0, 1], 'Dendrograms.']] }
    },
    I: {
      adv: [['No labels needed', 'Works on raw data.'], ['Discovers structure', 'Segments, topics, anomalies.'], ['Pre-processing aid', 'Labels for later supervised models; data reduction.'], ['Many algorithm choices', 'Match assumptions to data.']],
      dis: [['No ground truth', 'Hard to know if clusters are “right”.'], ['Parameter-sensitive', 'k, ε, linkage change results.'], ['Scaling/feature dependent', 'Different features → different clusters.'], ['Curse of dimensionality', 'Distances lose meaning in high dimensions.']],
      lim: [['Labelled prediction tasks', 'Use classification instead.'], ['High-dimensional raw data', 'Reduce dimensions (PCA, embeddings) first.'], ['Uninterpretable features', 'Clusters may be impossible to explain.']],
      apps: [['Retail', 'Customer segmentation.'], ['News aggregation', 'Grouping articles about the same story.'], ['Biology', 'Gene-expression clusters.'], ['Security', 'Anomaly detection.'], ['Image processing', 'Segmentation and colour quantisation.']]
    },
    J: {
      defs: [['Clustering', `${kw('Unsupervised')} grouping of objects so that ${kw('intra-cluster similarity is high')} and ${kw('inter-cluster similarity is low')}.`], ['Silhouette', `s = (b − a)/max(a, b), measuring ${kw('cohesion')} versus ${kw('separation')}.`], ['Distance measure', `A function such as ${kw('Euclidean')}, ${kw('Manhattan')} or ${kw('cosine')} defining dissimilarity.`]],
      two: [['Differentiate classification and clustering.', '<p>Classification is <mark class="kw">supervised</mark> (predefined labels); clustering is <mark class="kw">unsupervised</mark> (groups discovered from data).</p>'], ['List the categories of clustering methods.', '<p>Partitioning, hierarchical, density-based, grid-based, model-based.</p>'], ['What makes a good clustering?', '<p>High <mark class="kw">intra-cluster similarity</mark> and low <mark class="kw">inter-cluster similarity</mark>.</p>']],
      five: [['Explain the requirements of clustering in data mining.', '<ul><li><mark class="kw">Scalability</mark>.</li><li>Ability to handle different attribute types.</li><li>Discovery of <mark class="kw">arbitrary shapes</mark>.</li><li>Minimal domain knowledge for parameters.</li><li>Ability to deal with <mark class="kw">noise</mark>, high dimensionality, interpretability.</li></ul>'], ['Compare partitioning, hierarchical and density-based methods.', '<p>Use the Section H table: cluster notion, parameters, shapes, noise, scalability.</p>']],
      ten: [['Discuss the major categories of clustering methods with an example algorithm for each, and explain how clusters are evaluated.', '<h4>Introduction</h4><p>Define clustering and its uses.</p><h4>Distance</h4><p>Euclidean, Manhattan, cosine with example (Section G).</p><h4>Categories</h4><p>Partitioning (K-Means), hierarchical (AGNES), density (DBSCAN), grid (STING), model-based (GMM) — idea, strength, weakness each.</p><h4>Diagram</h4><p>Taxonomy tree from Section C; sketch how each would cluster moons.</p><h4>Evaluation</h4><p>WCSS/elbow, silhouette, external indices.</p><h4>Conclusion</h4><p>Choose by data shape, noise, size and need for k.</p>']],
      compare: [['Compare K-Means, DBSCAN and hierarchical clustering.', '<p>Use the Section H table — one mark per correct contrast across 5 aspects.</p>']],
      numerical: [['Compute the Euclidean, Manhattan and cosine similarity between x = (3, 4) and y = (6, 8).', '<div class="calc">Euclidean = √(9 + 16) = <span class="hl">5</span>\nManhattan = 3 + 4 = <span class="hl">7</span>\ncosine = (18 + 32)/(5 × 10) = <span class="hl">1.0</span> (same direction)</div>']],
      marks: '<ul class="mb-0"><li>Definition: 2.</li><li>Categories with examples: 5.</li><li>Evaluation: 2.</li><li>Conclusion: 1.</li></ul>',
      keywords: ['unsupervised', 'similarity / distance', 'intra-cluster', 'inter-cluster', 'partitioning', 'hierarchical', 'density-based', 'silhouette', 'elbow']
    },
    K: [
      { t: 'mcq', q: 'Which algorithm labels outliers as noise?', o: ['K-Means', 'DBSCAN', 'Agglomerative (Ward)', 'K-Medoids'], a: 1, why: 'DBSCAN explicitly assigns noise label −1.', no: ['Forces every point into a cluster.', null, 'Every point ends in some cluster.', 'Every point is assigned.'] },
      { t: 'num', q: 'Manhattan distance between (1, 5) and (4, 1)?', a: 7, tol: 0, why: '|1−4| + |5−1| = 3 + 4 = 7.' },
      { t: 'num', q: 'Euclidean distance between (1, 5) and (4, 1)?', a: 5, tol: 0.001, why: '√(9 + 16) = 5.' },
      { t: 'tf', q: 'True or false: clustering requires labelled training data.', a: false, why: 'False. It is unsupervised.' },
      { t: 'fill', q: 'A clustering is good when intra-cluster similarity is high and inter-cluster similarity is ____.', a: ['low'], why: 'Tight within, well separated between.' },
      { t: 'match', q: 'Match the family to an example algorithm.', o: [['Partitioning', 'K-Means'], ['Hierarchical', 'AGNES (agglomerative)'], ['Density-based', 'DBSCAN'], ['Grid-based', 'STING'], ['Model-based', 'Gaussian mixture (EM)']], why: 'Han & Kamber’s taxonomy.' },
      { t: 'scn', q: 'Text documents of very different lengths should be grouped by topic. Which similarity is most suitable?', o: ['Euclidean on raw counts', 'Cosine similarity on TF-IDF/embeddings', 'Manhattan on raw counts', 'Hamming distance'], a: 1, why: 'Cosine ignores length and compares direction (topic mix).', no: ['Long documents look far from short ones.', null, 'Same length problem.', 'For equal-length binary strings.'] },
      { t: 'mcq', q: 'A silhouette value near −1 for a point means…', o: ['Perfectly clustered', 'On the boundary', 'Probably assigned to the wrong cluster', 'It is noise'], a: 2, why: 'b < a: it is closer to another cluster than its own.', no: ['That is near +1.', 'That is near 0.', null, 'Silhouette does not define noise.'] },
      { t: 'scn', q: 'Two interlocking crescents must be separated, with a few outliers. Best choice?', o: ['K-Means k = 2', 'DBSCAN', 'Ward linkage', 'Gaussian mixture'], a: 1, why: 'Density-based clustering follows non-convex shapes and labels outliers.', no: ['Cuts straight across.', null, 'Prefers spherical clusters.', 'Elliptical components.'] },
      { t: 'tf', q: 'True or false: scaling features can change the clusters found.', a: true, why: 'True. Distances depend on feature scales.' },
      { t: 'order', q: 'Order a sound clustering workflow.', o: ['Choose features that describe the items', 'Scale the features', 'Pick a distance measure and algorithm', 'Run the algorithm', 'Evaluate with silhouette/WCSS and inspect visually'], why: 'Representation and scaling come before any algorithm; evaluation closes the loop.' }
    ],
    L: { scenario: 'A friend in marketing asks: “What’s the best clustering algorithm?”', model: '<p>“There isn’t one best — each algorithm has its own idea of what a group is. <b>K-Means</b> makes k round groups around averages: fast, but you choose k and odd shapes break it. <b>DBSCAN</b> finds crowded regions of any shape and ignores loners as noise, but you must choose a radius and it struggles when some groups are much more spread out. <b>Hierarchical</b> clustering builds a family tree so you can choose the number of groups afterwards, but it’s slow for big data. First pick features that describe customers and put them on the same scale, try a couple of methods, and check with a <b>silhouette</b> score and common sense whether the groups make business sense.”</p>', checklist: ['Unsupervised — no labels', 'Different notions of cluster', 'K-Means: k, round clusters', 'DBSCAN: density, noise', 'Hierarchical: dendrogram, small data', 'Scaling + evaluation (silhouette)'] },
    M: {
      myths: [['Clustering finds the one true grouping.', 'Different valid groupings exist; results depend on features and algorithm.', ''], ['Higher silhouette always means better.', 'Silhouette favours convex clusters and can mislead on moons.', ''], ['Clustering and classification are the same.', 'Clustering has no labels.', ''], ['Distance choice doesn’t matter.', 'Euclidean vs cosine can produce different neighbours.', ''], ['All algorithms handle noise.', 'Only some (DBSCAN) label noise explicitly.', '']],
      sheet: { def: 'Unsupervised grouping maximising intra-cluster similarity and minimising inter-cluster similarity.', flow: 'features → scale → distance (Euclidean/Manhattan/cosine) → algorithm (partitioning/hierarchical/density/grid/model) → evaluate (WCSS, elbow, silhouette) → interpret', points: ['No labels; discover structure.', 'K-Means: k, convex; DBSCAN: ε/MinPts, shapes + noise; hierarchical: dendrogram.', 'Euclidean √Σd², Manhattan Σ|d|, cosine x·y/‖x‖‖y‖.', 'Silhouette s = (b − a)/max(a, b).', 'Scale features; validate visually and with indices.'], keywords: ['unsupervised', 'distance', 'silhouette', 'partitioning', 'density-based'] }
    }
  });
})();
