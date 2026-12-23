/* VisualCS content — measuring similarity and dissimilarity: data matrix vs dissimilarity matrix, nominal attributes (simple matching), binary attributes (contingency table, symmetric and asymmetric distance, Jaccard coefficient), numeric attributes (Minkowski: Manhattan, Euclidean, supremum; metric properties), ordinal attributes (rank → [0, 1]), mixed attribute types, and cosine similarity (sections A–M). Simulation: js/viz/proximity-measures.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Numeric example (textbook): four 2-D points. */
  const PTS = [[1, 2], [3, 5], [2, 0], [4, 5]];
  const minkowski = (x, y, h) => (h === Infinity ? Math.max(...x.map((v, f) => Math.abs(v - y[f]))) : Math.pow(x.reduce((s, v, f) => s + Math.abs(v - y[f]) ** h, 0), 1 / h));
  /** Lower-triangular dissimilarity matrix. */
  const matrix = (objs, d) => objs.map((a, i) => objs.slice(0, i).map(b => d(a, b)));
  /* Binary example (textbook): gender is symmetric; fever, cough and tests are asymmetric (Y/P = 1). */
  const PATIENTS = [['Jack', 'M', 'Y', 'N', 'P', 'N', 'N', 'N'], ['Mary', 'F', 'Y', 'N', 'P', 'N', 'P', 'N'], ['Jim', 'M', 'Y', 'P', 'N', 'N', 'N', 'N']];
  const BIN_ATTRS = ['gender', 'fever', 'cough', 'test-1', 'test-2', 'test-3', 'test-4'];
  const bits = p => p.slice(2).map(v => (v === 'Y' || v === 'P' ? 1 : 0));
  /** Contingency counts q (1,1), r (1,0), s (0,1), t (0,0). */
  function contingency(a, b) { let q = 0, r = 0, s = 0, t = 0; a.forEach((v, f) => { if (v && b[f]) q++; else if (v) r++; else if (b[f]) s++; else t++; }); return { q, r, s, t }; }
  const symmetric = c => (c.r + c.s) / (c.q + c.r + c.s + c.t), asymmetric = c => (c.r + c.s) / (c.q + c.r + c.s), jaccard = c => c.q / (c.q + c.r + c.s);
  /* Mixed example (textbook): test-1 nominal, test-2 ordinal, test-3 numeric. */
  const MIXED = [['A', 'excellent', 45], ['B', 'fair', 22], ['C', 'good', 64], ['A', 'excellent', 28]], ORDER = ['fair', 'good', 'excellent'];
  const nominal = (a, b) => (a === b ? 0 : 1);
  const ordinalZ = v => ORDER.indexOf(v) / (ORDER.length - 1);
  function mixed(objs = MIXED) {
    const nums = objs.map(o => o[2]), range = Math.max(...nums) - Math.min(...nums);
    const dn = matrix(objs, (a, b) => nominal(a[0], b[0])), dord = matrix(objs, (a, b) => Math.abs(ordinalZ(a[1]) - ordinalZ(b[1]))), dnum = matrix(objs, (a, b) => Math.abs(a[2] - b[2]) / range);
    return { range, dn, dord, dnum, d: dn.map((row, i) => row.map((v, j) => (v + dord[i][j] + dnum[i][j]) / 3)) };
  }
  /* Cosine example (textbook term-frequency vectors). */
  const D1 = [5, 0, 3, 0, 2, 0, 0, 2, 0, 0], D2 = [3, 0, 2, 0, 1, 1, 0, 1, 0, 1];
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), len = a => Math.sqrt(dot(a, a)), cosine = (a, b) => dot(a, b) / (len(a) * len(b));
  /** Metric axioms checked on a set of points. */
  function isMetric(objs, d) { const n = objs.length; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (d(objs[i], objs[j]) < -1e-12 || Math.abs(d(objs[i], objs[j]) - d(objs[j], objs[i])) > 1e-12) return false; for (let k = 0; k < n; k++) if (d(objs[i], objs[k]) > d(objs[i], objs[j]) + d(objs[j], objs[k]) + 1e-9) return false; } return true; }
  VCS.prox = { PTS, minkowski, matrix, PATIENTS, BIN_ATTRS, bits, contingency, symmetric, asymmetric, jaccard, MIXED, ORDER, nominal, ordinalZ, mixed, D1, D2, dot, len, cosine, isMetric };

  const f2 = v => v.toFixed(2), m2s = (M, labels) => M.map((row, i) => `${labels[i].padEnd(4)} ${row.map(v => f2(v).padStart(5)).join(' ')}`).slice(1).join('\n');
  VCS.defineTopic('proximity-measures', {
    tagline: 'Clustering, k-NN and outlier detection all ask one question: <b>how alike are two objects?</b> The answer depends on the attribute type — <b>simple matching</b> for nominal, <b>Jaccard</b> and asymmetric distance for binary, <b>Minkowski</b> (Manhattan, Euclidean, supremum) for numeric, <b>rank scaling</b> for ordinal, a weighted <b>mix</b> for everything at once, and <b>cosine</b> for documents.',
    A: {
      what: 'Similarity is a numerical measure of how alike two objects are (higher = more alike, often in [0, 1]); dissimilarity, usually a distance, measures how different they are (0 for identical objects); proximity means either. A data matrix stores n objects × p attributes (two modes); a dissimilarity matrix stores d(i, j) for every pair — a symmetric, lower-triangular n × n matrix with zeros on the diagonal (one mode). The measure depends on the attribute type. Nominal attributes (colour, test code): simple matching d(i, j) = (p − m)/p, where m is the number of matching attributes out of p; or encode each value as an asymmetric binary attribute. Binary attributes: build the contingency table — q attributes equal to 1 for both objects, r equal to 1 for i only, s for j only, t equal to 0 for both. For symmetric binary attributes (both outcomes equally important, like gender) d = (r + s)/(q + r + s + t). For asymmetric binary attributes (a positive result matters more, like a disease test), negative matches t are uninformative and are ignored: d = (r + s)/(q + r + s); the corresponding similarity q/(q + r + s) is the Jaccard coefficient. Numeric attributes are usually normalised first (min–max or z-score) so that one attribute’s scale does not dominate. The Minkowski distance d(i, j) = (Σ|x_if − x_jf|^h)^{1/h} gives the Manhattan (city-block, L₁) distance for h = 1, the Euclidean (L₂) distance for h = 2 and, as h → ∞, the supremum (Chebyshev, L∞) distance max_f |x_if − x_jf|. A metric satisfies positive definiteness (d ≥ 0, = 0 only for identical objects), symmetry d(i, j) = d(j, i) and the triangle inequality d(i, j) ≤ d(i, k) + d(k, j); every Minkowski distance with h ≥ 1 is a metric. Ordinal attributes (fair < good < excellent) have an order but no known spacing: replace each value by its rank r ∈ {1 … M} and map it to z = (r − 1)/(M − 1) ∈ [0, 1], then treat z as numeric. Mixed attribute types are combined attribute by attribute: d(i, j) = Σ_f δ_ij^(f) d_ij^(f) / Σ_f δ_ij^(f), where d^(f) is the type-appropriate dissimilarity on [0, 1] (numeric: |x_if − x_jf| / range_f) and the indicator δ^(f) is 0 when a value is missing or for a negative match of an asymmetric binary attribute. For sparse vectors such as documents’ term frequencies, cosine similarity cos(x, y) = x·y / (‖x‖‖y‖) ignores the many shared zeros and measures the angle, not the length; 1 means the same direction.',
      why: 'The choice of proximity measure decides what “similar” means for k-means, hierarchical clustering, DBSCAN, k-NN and LOF; the wrong measure (for example, counting shared negative test results) produces misleading clusters. Exams ask for contingency-table binary distances, Minkowski distances, ordinal scaling, mixed-type dissimilarity matrices and cosine similarity.',
      problem: 'Measure how alike two objects are when their attributes are nominal, binary, numeric, ordinal, mixed or sparse.',
      where: 'Clustering and nearest-neighbour methods, patient similarity in medical records, recommender systems (Jaccard over item sets), document retrieval (cosine), record linkage and duplicate detection, anomaly detection.',
      happens: 'Identify each attribute’s type → normalise numeric attributes → choose per-type dissimilarity (matching, binary contingency, Minkowski, rank scaling) → combine with weights for mixed data → build the dissimilarity matrix → feed it to clustering, k-NN or outlier detection.',
      model: '<b>Comparing two people:</b> sharing a blood type counts as a match (nominal); both testing positive for a rare allergy is strong evidence they are alike, but both testing negative tells you almost nothing (asymmetric binary); the difference in their heights is measured in centimetres (numeric) and their education level by how many steps apart it is (ordinal).',
      outcomes: ['Distinguish the data matrix from the dissimilarity matrix.', 'Compute simple-matching, symmetric and asymmetric binary distances and the Jaccard coefficient.', 'Compute Manhattan, Euclidean and supremum distances and state the metric properties.', 'Scale ordinal attributes and combine mixed attribute types.', 'Compute cosine similarity for term-frequency vectors.']
    },
    B: {
      title: 'Three patients, four points, two documents',
      story: 'Jack, Mary and Jim visit a clinic. Gender is a symmetric attribute and is set aside; fever, cough and four tests are asymmetric — a positive result (Y or P) counts as 1. Jack and Mary agree on two positives and differ on one test, so their distance is (0 + 1)/(2 + 0 + 1) = 0.33; Jack and Jim give 0.67 and Jim and Mary 0.75: Jack and Mary are most likely to have the same illness. Counting the many shared negatives as agreement (the symmetric formula) would make everyone look alike. Four points (1, 2), (3, 5), (2, 0) and (4, 5) give different distance matrices depending on h: Manhattan d(x₁, x₂) = 5, Euclidean 3.61, supremum 3. A table of three mixed attributes — a test code (nominal), a grade (ordinal: fair < good < excellent) and a score (numeric, range 42) — combines into a single matrix in which objects 1 and 4 are closest (0.13). Finally, two documents with term counts (5, 0, 3, 0, 2, 0, 0, 2, 0, 0) and (3, 0, 2, 0, 1, 1, 0, 1, 0, 1) have cosine similarity 0.94: they point in almost the same direction.',
      life: [['🩺', 'Both tested positive — that counts', 'Asymmetric binary.'], ['🚕', 'Driving distance in a grid city', 'Manhattan distance.'], ['🦅', 'As the crow flies', 'Euclidean distance.'], ['🏅', 'Grades fair, good, excellent', 'Ordinal scaling.'], ['📄', 'Same topic, different length', 'Cosine similarity.']],
      tech: [['Contingency table', 'q, r, s, t', ''], ['Jaccard', 'q / (q + r + s)', ''], ['Minkowski', '(Σ|Δ|^h)^{1/h}', ''], ['Ordinal z', '(r − 1)/(M − 1)', ''], ['Cosine', 'x·y / ‖x‖‖y‖', '']],
      map: [['Shared positive test', 'q', ''], ['Shared negative test', 't (ignored)', ''], ['City blocks', 'L₁', ''], ['Grade steps', 'Rank distance', '']],
      reality: 'scikit-learn’s pairwise_distances offers exactly these metrics (cityblock, euclidean, chebyshev, jaccard, cosine); Gower’s distance implements the mixed-type formula.'
    },
    C: {
      intro: 'Pick the measure by attribute type, then combine.',
      math: `<div class="formula">nominal: (p − m)/p &nbsp;&nbsp; binary: sym (r + s)/(q + r + s + t), asym (r + s)/(q + r + s), Jaccard q/(q + r + s)</div>
        <div class="formula" style="font-size:1rem">Minkowski (Σ_f |x_if − x_jf|^h)^{1/h}: h = 1 Manhattan, 2 Euclidean, ∞ max_f |Δ_f| &nbsp;&nbsp; ordinal z = (r − 1)/(M − 1) &nbsp;&nbsp; mixed d = Σ δ^(f) d^(f) / Σ δ^(f) &nbsp;&nbsp; cos = x·y / (‖x‖‖y‖)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Choosing a proximity measure', desc: 'Nominal attributes use simple matching, binary attributes use symmetric or asymmetric contingency-table distances, numeric attributes use normalised Minkowski distances, ordinal attributes are rank-scaled; mixed data combine per-attribute dissimilarities, and sparse vectors use cosine similarity. The result is a dissimilarity matrix for mining.',
        nodes: [['nom', 10, 0, 180, 46, 'Nominal', 'simple matching', 'blue'], ['bin', 10, 52, 180, 46, 'Binary', 'sym / asym / Jaccard', 'amber'], ['num', 10, 104, 180, 46, 'Numeric', 'Minkowski (normalised)', 'green'], ['ord', 10, 156, 180, 44, 'Ordinal', '(r − 1)/(M − 1)', 'purple'], ['mix', 300, 70, 200, 60, 'Mixed types', 'Σ δ d / Σ δ', 'slate'], ['cos', 300, 150, 200, 46, 'Sparse vectors', 'cosine', 'red'], ['dm', 600, 70, 200, 60, 'Dissimilarity matrix', 'n × n, symmetric', 'slate'], ['use', 880, 70, 210, 60, 'Mining', 'clustering, k-NN, LOF', 'green']],
        edges: [['nom', 'mix', ''], ['bin', 'mix', ''], ['num', 'mix', ''], ['ord', 'mix', ''], ['mix', 'dm', ''], ['cos', 'dm', ''], ['dm', 'use', '']]
      },
      legend: [['blue', 'Nominal'], ['amber', 'Binary'], ['green', 'Numeric'], ['purple', 'Ordinal'], ['red', 'Cosine']]
    },
    D: {
      intro: 'Change h to see Manhattan, Euclidean and supremum distances and their unit “circles”, build binary contingency tables for the three patients, rank-scale an ordinal attribute, combine a mixed-type dissimilarity matrix and measure the angle between two documents.',
      whatif: 'Move h from 1 to ∞: the unit ball turns from a diamond into a circle into a square, and the distance matrix shrinks. Pick another pair of patients to see q, r, s and t change.',
      reality: 'All matrices reproduce the textbook values (binary 0.33/0.67/0.75, mixed 0.85 … 0.79, cosine 0.94) and are recomputed from the tables shown.'
    },
    E: [
      ['Data vs dissimilarity matrix', 'n × p vs n × n.', 'Input to mining algorithms.', 'Two modes vs one mode', 'Objects', 'Matrix', 'Per type.'],
      ['Nominal and binary', 'Matching, contingency, Jaccard.', 'Categorical data.', 'Symmetric vs asymmetric', 'Attribute values', 'd(i, j)', 'Numeric.'],
      ['Numeric: Minkowski', 'L₁, L₂, L∞; normalisation.', 'Continuous data.', 'Metric properties', 'Vectors', 'Distances', 'Ordinal.'],
      ['Ordinal', 'Rank → [0, 1].', 'Ordered categories.', 'Equal steps assumed', 'Ranks', 'z values', 'Mixed.'],
      ['Mixed types', 'Average of per-type dissimilarities.', 'Real records.', 'Indicators δ', 'Mixed attributes', 'Combined matrix', 'Documents.'],
      ['Cosine', 'Angle between sparse vectors.', 'Text and baskets.', 'Ignore shared zeros', 'Term vectors', 'Similarity', 'Done.']
    ],
    F: [
      { term: 'Similarity and dissimilarity', alias: ['similarity', 'dissimilarity', 'proximity', 'distance measure', 'dissimilarity matrix', 'data matrix'], def: 'Similarity: how alike (higher = more alike). Dissimilarity: how different (0 = identical).', purpose: 'Basis of clustering, k-NN and outlier detection.', how: 'Store pairwise values in a lower-triangular dissimilarity matrix.', example: 'sim = 1 − d for measures on [0, 1].', related: 'Metric', deep: '<p>The data matrix is two-mode (objects × attributes); the dissimilarity matrix is one-mode (objects × objects).</p>' },
      { term: 'Nominal attributes', alias: ['nominal', 'simple matching', 'categorical attribute'], def: 'd(i, j) = (p − m)/p, m = number of matches among p attributes.', purpose: 'Unordered categories.', how: 'Count matches; or one-hot encode as asymmetric binary.', example: 'Codes A, B, C, A: d(1, 4) = 0.', related: 'One-hot encoding', deep: '<p>Weights can emphasise attributes with many states.</p>' },
      { term: 'Binary attributes and Jaccard', alias: ['binary attribute', 'symmetric binary', 'asymmetric binary', 'jaccard', 'jaccard coefficient', 'contingency table'], def: 'Contingency counts q, r, s, t. Symmetric: (r + s)/(q + r + s + t). Asymmetric: (r + s)/(q + r + s). Jaccard similarity: q/(q + r + s).', purpose: 'Yes/no data.', how: 'Ignore negative matches when the positive outcome is rare and important.', example: 'Jack–Mary 0.33.', related: 'Set similarity', deep: '<p>For sets A and B, Jaccard = |A ∩ B| / |A ∪ B|.</p>' },
      { term: 'Minkowski distance', alias: ['minkowski', 'manhattan', 'city block', 'euclidean', 'supremum', 'chebyshev', 'l1', 'l2', 'l infinity', 'lp norm'], def: '(Σ|x_if − x_jf|^h)^{1/h}; h = 1 Manhattan, 2 Euclidean, ∞ supremum.', purpose: 'Numeric attributes.', how: 'Normalise attributes first.', example: 'x₁, x₂: 5, 3.61, 3.', related: 'Mahalanobis distance', deep: '<p>As h grows, the largest coordinate difference dominates.</p>' },
      { term: 'Metric properties', alias: ['metric', 'triangle inequality', 'positive definiteness', 'symmetry'], def: 'd ≥ 0 with equality only for identical objects; d(i, j) = d(j, i); d(i, j) ≤ d(i, k) + d(k, j).', purpose: 'Guarantees used by indexes and algorithms.', how: 'Check all three.', example: 'Minkowski with h ≥ 1 is a metric.', related: 'Metric trees', deep: '<p>For h &lt; 1 the triangle inequality fails; cosine distance 1 − cos is not a metric either.</p>' },
      { term: 'Ordinal and mixed attributes', alias: ['ordinal', 'rank', 'mixed attributes', 'mixed type', 'gower distance'], def: 'Ordinal: z = (r − 1)/(M − 1). Mixed: d = Σ δ^(f) d^(f) / Σ δ^(f).', purpose: 'Real records with many types.', how: 'Each attribute’s dissimilarity in [0, 1], then a weighted average.', example: 'Objects 1 and 4: (0 + 0 + 0.40)/3 = 0.13.', related: 'Gower', deep: '<p>δ = 0 for missing values and for negative matches of asymmetric binary attributes.</p>' },
      { term: 'Cosine similarity', alias: ['cosine', 'cosine similarity', 'term frequency vector', 'angle'], def: 'cos(x, y) = x·y / (‖x‖‖y‖).', purpose: 'Sparse vectors such as documents.', how: 'Dot product over lengths.', example: 'D1, D2: 25 / (6.48 × 4.12) = 0.94.', related: 'tf-idf', deep: '<p>Insensitive to vector length and to shared zeros.</p>' }
    ],
    G: function () {
      const X = VCS.prox, P = X.PATIENTS, b = P.map(X.bits), pairs = [[0, 1], [0, 2], [2, 1]], cs = pairs.map(([i, j]) => X.contingency(b[i], b[j])), mx = X.mixed(), labs = ['x₁', 'x₂', 'x₃', 'x₄'], ol = ['1', '2', '3', '4'];
      const M1 = X.matrix(X.PTS, (a, c) => X.minkowski(a, c, 1)), M2 = X.matrix(X.PTS, (a, c) => X.minkowski(a, c, 2)), Mi = X.matrix(X.PTS, (a, c) => X.minkowski(a, c, Infinity));
      return {
        intro: 'Patients Jack (M Y N P N N N), Mary (F Y N P N P N), Jim (M Y P N N N N); points (1, 2), (3, 5), (2, 0), (4, 5); mixed objects (A, excellent, 45), (B, fair, 22), (C, good, 64), (A, excellent, 28); term vectors D1 and D2.',
        steps: [
          ['Asymmetric binary distances', `<div class="calc">${pairs.map(([i, j], k) => `${P[i][0]}–${P[j][0]}: q=${cs[k].q} r=${cs[k].r} s=${cs[k].s} t=${cs[k].t} → d = ${cs[k].r + cs[k].s}/${cs[k].q + cs[k].r + cs[k].s} = ${f2(X.asymmetric(cs[k]))}, Jaccard ${f2(X.jaccard(cs[k]))}`).join('\n')}</div>`],
          ['Minkowski matrices', `<div class="calc">Manhattan (h = 1):\n${m2s(M1, labs)}\nEuclidean (h = 2):\n${m2s(M2, labs)}\nsupremum (h = ∞):\n${m2s(Mi, labs)}</div>`],
          ['Ordinal and numeric parts', `<div class="calc">grades → z: ${X.MIXED.map(o => `${o[1]} ${f2(X.ordinalZ(o[1]))}`).join(', ')}\nordinal:\n${m2s(mx.dord, ol)}\nnumeric |Δ| / ${mx.range}:\n${m2s(mx.dnum, ol)}</div>`],
          ['Mixed dissimilarity', `<div class="calc">nominal:\n${m2s(mx.dn, ol)}\ncombined (average of three):\n${m2s(mx.d, ol)}</div>`],
          ['Cosine', `<div class="calc">D1·D2 = ${X.dot(X.D1, X.D2)}; ‖D1‖ = ${X.len(X.D1).toFixed(2)}, ‖D2‖ = ${X.len(X.D2).toFixed(2)}\ncos = ${X.dot(X.D1, X.D2)} / (${X.len(X.D1).toFixed(2)} × ${X.len(X.D2).toFixed(2)}) = ${X.cosine(X.D1, X.D2).toFixed(2)}</div>`]
        ],
        result: '<p>Jack and Mary are the most similar patients (0.33); x₂ and x₄ are the closest points under every Minkowski distance (1); objects 1 and 4 are the closest mixed records (0.13); the documents have cosine 0.94.</p>',
        interpret: 'Different attribute types need different measures — and ignoring negative matches is what stops healthy patients from all looking alike.',
        tryit: ['x = (2, 7), y = (5, 3). Manhattan, Euclidean and supremum distances?', '<div class="calc">3 + 4 = <span class="hl">7</span>; √(9 + 16) = <span class="hl">5</span>; max(3, 4) = <span class="hl">4</span></div>'],
        verify: { asym: cs.map(c => X.asymmetric(c)), sym: cs.map(c => X.symmetric(c)), M1, M2, Mi, mixed: mx.d, dord: mx.dord, dnum: mx.dnum, cos: X.cosine(X.D1, X.D2) }
      };
    },
    H: {
      tables: [
        { title: 'Which measure for which attribute?', head: ['Attribute type', 'Example', 'Dissimilarity'], rows: [['Nominal', 'colour, code', '(p − m)/p'], ['Symmetric binary', 'gender', '(r + s)/(q + r + s + t)'], ['Asymmetric binary', 'positive test', '(r + s)/(q + r + s)'], ['Numeric', 'height, income', 'Minkowski on normalised values'], ['Ordinal', 'grade, rank', '|z_i − z_j|, z = (r − 1)/(M − 1)'], ['Sparse vector', 'term counts', '1 − cosine']] },
        { title: 'Minkowski family', head: ['h', 'Name', 'Unit ball', 'x₁–x₂'], rows: [['1', 'Manhattan (L₁)', 'Diamond', '5'], ['2', 'Euclidean (L₂)', 'Circle', '3.61'], ['∞', 'Supremum (L∞)', 'Square', '3']] }
      ],
      choose: { options: ['Asymmetric binary / Jaccard', 'Euclidean on normalised data', 'Cosine'], questions: [['Patients described by many rare positive symptoms', [3, 0, 1], [1, 0, 0], 'Negative matches are uninformative.'], ['Customers by age, income and spend', [0, 3, 0], [0, 1, 0], 'Numeric, after normalisation.'], ['News articles as word counts', [1, 0, 3], [0, 0, 1], 'Sparse, length varies.']] }
    },
    I: {
      adv: [['Type-appropriate', 'Each attribute measured sensibly.'], ['Combines types', 'Mixed formula.'], ['Metric guarantees', 'Enable indexing and pruning.'], ['Cosine handles sparsity', 'Ignores shared zeros.']],
      dis: [['Scale sensitivity', 'Unnormalised numeric attributes dominate.'], ['Equal-step assumption', 'Ordinal scaling.'], ['Subjective weights', 'Mixed combinations.']],
      lim: [['High dimensions', 'Distances concentrate.'], ['Correlated attributes', 'Need Mahalanobis distance.'], ['Asymmetric vs symmetric choice', 'Changes results.']],
      apps: [['Clustering', ''], ['k-NN classification', ''], ['Record linkage', ''], ['Document similarity', '']]
    },
    J: {
      defs: [['Dissimilarity matrix', `An ${kw('n × n lower-triangular matrix')} of pairwise distances with zeros on the diagonal.`], ['Asymmetric binary attribute', `A binary attribute whose ${kw('positive outcome is more important')}, so negative matches are ignored.`], ['Jaccard coefficient', `Similarity ${kw('q / (q + r + s)')}, the shared positives over all attributes positive for either object.`]],
      two: [['Why ignore negative matches for asymmetric attributes?', `<p>Two objects both lacking a rare property are ${kw('not meaningfully similar')}.</p>`], ['What is the supremum distance?', `<p>The ${kw('largest difference over any attribute')}, the limit of Minkowski as h → ∞.</p>`], ['How is an ordinal value scaled?', `<p>${kw('z = (r − 1)/(M − 1)')}.</p>`]],
      five: [['Compute the asymmetric binary dissimilarities for Jack, Mary and Jim (fever, cough, tests 1–4; gender excluded).', '<p>d(Jack, Mary) = 1/3 = 0.33; d(Jack, Jim) = 2/3 = 0.67; d(Jim, Mary) = 3/4 = 0.75.</p>'], ['Compute the Manhattan, Euclidean and supremum distances between (1, 2) and (3, 5).', '<p>5; 3.61; 3.</p>']],
      ten: [['For objects with a nominal, an ordinal and a numeric attribute, compute each per-attribute dissimilarity matrix and the combined mixed-type matrix, and explain each step.', '<p>Nominal 0/1; ordinal z = 1, 0, 0.5, 1; numeric |Δ|/42; average → 0.85, 0.65, 0.83, 0.13, 0.71, 0.79.</p>']],
      numerical: [['q = 2, r = 1, s = 1, t = 6. Symmetric and asymmetric distances?', '<div class="calc">2/10 = <span class="hl">0.2</span>; 2/4 = <span class="hl">0.5</span></div>'], ['Ranks 1–5, value with rank 4. z?', '<div class="calc">3/4 = <span class="hl">0.75</span></div>']],
      marks: '<ul class="mb-0"><li>Binary/nominal: 3.</li><li>Numeric/ordinal: 4.</li><li>Mixed and cosine: 3.</li></ul>',
      keywords: ['similarity', 'dissimilarity matrix', 'simple matching', 'contingency table', 'symmetric binary', 'asymmetric binary', 'Jaccard', 'Minkowski', 'Manhattan', 'Euclidean', 'supremum', 'metric', 'ordinal scaling', 'mixed types', 'cosine']
    },
    K: [
      { t: 'num', q: 'q = 2, r = 0, s = 1 for two patients on asymmetric attributes. Dissimilarity?', a: 0.333, tol: 0.002, why: '(0 + 1)/(2 + 0 + 1).' },
      { t: 'mcq', q: 'For asymmetric binary attributes, which count is ignored?', o: ['q (both 1)', 'r', 's', 't (both 0)'], a: 3, why: 'Negative matches carry little information.', no: ['Most informative.', 'Used.', 'Used.', null] },
      { t: 'num', q: 'Euclidean distance between (1, 2) and (4, 6)?', a: 5, tol: 0.001, why: '√(9 + 16).' },
      { t: 'num', q: 'Supremum distance between (1, 2, 9) and (4, 6, 8)?', a: 4, tol: 0, why: 'max(3, 4, 1).' },
      { t: 'tf', q: 'True or false: the Manhattan distance is the Minkowski distance with h = 1.', a: true, why: 'L₁.' },
      { t: 'fill', q: 'The similarity q / (q + r + s) is the ____ coefficient.', a: ['jaccard', 'Jaccard'], why: 'Jaccard.' },
      { t: 'num', q: 'An ordinal attribute has 3 states; a value has rank 2. Its z?', a: 0.5, tol: 0.001, why: '(2 − 1)/(3 − 1).' },
      { t: 'scn', q: 'Customers: age (18–80) and income (Rs. 20 000–2 000 000). Before Euclidean distance you should…', o: ['Nothing', 'Normalise both attributes', 'Use only income', 'Square the ages'], a: 1, why: 'Income would dominate.', no: ['Scales differ hugely.', null, 'Loses information.', 'No.'] },
      { t: 'order', q: 'Order the Minkowski distances between the same two points from largest to smallest.', o: ['Manhattan (h = 1)', 'Euclidean (h = 2)', 'Supremum (h = ∞)'], why: 'Minkowski distance decreases as h grows.' },
      { t: 'match', q: 'Match.', o: [['Nominal', 'Simple matching'], ['Asymmetric binary', 'Ignore negative matches'], ['Ordinal', 'Rank scaled to [0, 1]'], ['Documents', 'Cosine']], why: 'Measures by type.' },
      { t: 'mcq', q: 'cos = 1 between two term vectors means…', o: ['Identical length', 'Same direction (proportional counts)', 'No shared words', 'Orthogonal'], a: 1, why: 'Angle 0.', no: ['Length is ignored.', null, 'That gives 0.', 'That gives 0.'] }
    ],
    L: { scenario: 'Explain how dissimilarity is measured for different attribute types and combined for mixed data.', model: '<p>“A <b>dissimilarity matrix</b> stores d(i, j) for every pair. For <b>nominal</b> attributes d = (p − m)/p. For <b>binary</b> attributes a contingency table gives q, r, s, t: <b>symmetric</b> attributes use (r + s)/(q + r + s + t), <b>asymmetric</b> ones ignore negative matches, (r + s)/(q + r + s), and q/(q + r + s) is the <b>Jaccard</b> similarity. <b>Numeric</b> attributes are normalised and compared with the <b>Minkowski</b> distance — Manhattan (h = 1), Euclidean (h = 2) or supremum (h → ∞) — all <b>metrics</b> (positivity, symmetry, triangle inequality). <b>Ordinal</b> values are replaced by z = (r − 1)/(M − 1). <b>Mixed</b> records average the per-attribute dissimilarities, each on [0, 1], with indicators for missing values. Sparse vectors such as documents use <b>cosine similarity</b>, which ignores length and shared zeros.”</p>', checklist: ['Dissimilarity matrix', 'Nominal matching', 'Contingency table', 'Symmetric vs asymmetric', 'Jaccard', 'Minkowski family', 'Metric properties', 'Ordinal scaling', 'Mixed formula', 'Cosine'] },
    M: {
      myths: [['Shared negatives make objects similar.', 'Not for asymmetric attributes.', ''], ['Euclidean works on raw mixed-scale data.', 'Normalise first.', ''], ['Ordinal values can be used as raw ranks.', 'Scale them to [0, 1].', ''], ['Cosine depends on document length.', 'It measures only the angle.', ''], ['Every distance is a metric.', 'Minkowski h < 1 and 1 − cos are not.', '']],
      sheet: { def: 'Measuring how alike objects are, by attribute type.', flow: 'type → per-attribute d on [0, 1] → combine → dissimilarity matrix', points: ['Nominal (p − m)/p.', 'Asym binary (r + s)/(q + r + s).', 'Minkowski h = 1, 2, ∞.', 'Ordinal z = (r − 1)/(M − 1).', 'cos = x·y / ‖x‖‖y‖.'], keywords: ['Jaccard', 'Minkowski', 'supremum', 'ordinal', 'cosine'], formula: 'd = (Σ |Δ_f|^h)^{1/h}' }
    }
  });
})();
