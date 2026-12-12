/* VisualCS content — Singular value decomposition (rotate–stretch–rotate), low-rank approximation (Eckart–Young), pseudoinverse, and principal component analysis (sections A–M). Simulation: js/viz/svd-pca.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const LA = VCS.la;
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const PRESETS = {
    a: { name: '[[3, 0], [4, 5]]', A: [[3, 0], [4, 5]] },
    sym: { name: '[[2, 1], [1, 2]]', A: [[2, 1], [1, 2]] },
    shear: { name: 'Shear [[1, 1.5], [0, 1]]', A: [[1, 1.5], [0, 1]] },
    rank1: { name: 'Rank 1 [[1, 2], [0.5, 1]]', A: [[1, 2], [0.5, 1]] }
  };
  /** 2×2 SVD with consistent signs: A = U Σ Vᵀ, Vᵀ and U as rotation (or reflection) matrices. */
  function svd2(A) {
    const S = LA.svd(A), s0 = S.s, V0 = S.V, U0 = S.U.slice();
    if (!U0[1]) { const u = U0[0]; U0[1] = [-u[1], u[0]]; }
    const Um0 = [[U0[0][0], U0[1][0]], [U0[0][1], U0[1][1]]], Vm0 = [[V0[0][0], V0[1][0]], [V0[0][1], V0[1][1]]];
    const rec = LA.mm(LA.mm(Um0, [[s0[0], 0], [0, s0[1]]]), LA.T(Vm0)).map(r => r.map(x => r4(x) + 0));
    const R = M => M.map(r => r.map(x => r4(x) + 0));
    return { s: s0.map(r4), U: R(U0), V: R(V0), Um: R(Um0), Vm: R(Vm0), rec, rank: s0.filter(x => x > 1e-9).length, cond: s0[1] > 1e-9 ? r4(s0[0] / s0[1]) : Infinity, det: r4(s0[0] * s0[1]) };
  }
  /** A small synthetic greyscale image (smooth ring + gradient + a bar) with mild noise. */
  function image(n = 20, seed = 4) {
    const rng = VCS.rng(seed), c = (n - 1) / 2;
    return [...Array(n)].map((_, i) => [...Array(n)].map((__, j) => { const rr = Math.hypot(i - c, j - c); return r4(Math.max(0, Math.min(1, 0.85 * Math.exp(-((rr - 6) ** 2) / 3) + 0.25 * (j / n) + (i >= 3 && i <= 5 && j >= 4 && j <= 15 ? 0.6 : 0) + 0.04 * rng.normal()))); }));
  }
  /** Rank-k approximation via the SVD; error² = Σ_{i>k} σᵢ² (Eckart–Young). */
  function lowRank(M) {
    const S = LA.svd(M), s = S.s, tot = s.reduce((a, x) => a + x * x, 0);
    const approx = k => M.map((_, i) => M[0].map((__, j) => { let v = 0; for (let t = 0; t < k; t++) if (S.U[t]) v += s[t] * S.U[t][i] * S.V[t][j]; return v; }));
    const err = k => Math.sqrt(s.slice(k).reduce((a, x) => a + x * x, 0)), energy = k => s.slice(0, k).reduce((a, x) => a + x * x, 0) / tot;
    const fro = (A, B) => Math.sqrt(A.reduce((a, r, i) => a + r.reduce((b, x, j) => b + (x - B[i][j]) ** 2, 0), 0));
    return { s, approx, err, energy, fro, storage: k => k * (M.length + M[0].length + 1), full: M.length * M[0].length };
  }
  /** Correlated 2-D data for PCA. */
  function cloud(n = 60, seed = 7, rho = 0.8) {
    const rng = VCS.rng(seed);
    return [...Array(n)].map(() => { const a = rng.normal(), b = rng.normal(); return [r4(5 + 1.6 * a), r4(3 + 1.6 * rho * a + 1.6 * Math.sqrt(1 - rho * rho) * b * 0.8)]; });
  }
  /** PCA: centre, covariance, eigen-decomposition, explained variance, projections onto PC1. */
  function pca(P) {
    const n = P.length, mu = [0, 1].map(j => P.reduce((s, p) => s + p[j], 0) / n), X = P.map(p => [p[0] - mu[0], p[1] - mu[1]]);
    const Cv = [[0, 0], [0, 0]]; X.forEach(x => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) Cv[i][j] += x[i] * x[j] / (n - 1); });
    const E = LA.eigSym(Cv), tot = E.values[0] + E.values[1];
    const scores = X.map(x => LA.dot(x, E.vectors[0])), proj = scores.map(z => [mu[0] + z * E.vectors[0][0], mu[1] + z * E.vectors[0][1]]);
    const resid = P.reduce((s, p, i) => s + (p[0] - proj[i][0]) ** 2 + (p[1] - proj[i][1]) ** 2, 0) / (n - 1);
    return { mu: mu.map(r4), C: Cv.map(r => r.map(r4)), values: E.values.map(r4), vectors: E.vectors.map(v => v.map(r4)), ratio: E.values.map(l => r4(l / tot)), scores, proj, resid: r4(resid) };
  }
  VCS.svdp = { PRESETS, svd2, image, lowRank, cloud, pca, r4 };

  VCS.defineTopic('svd-pca', {
    tagline: 'Every matrix — any shape, any rank — is <b>rotate, stretch, rotate</b>: A = UΣVᵀ. The <b>singular values</b> in Σ say how much each direction is stretched, so keeping only the largest few gives the <b>best low-rank approximation</b> (image compression, denoising). Apply the same idea to the covariance of a data cloud and you get <b>PCA</b>: the directions of greatest variance.',
    A: {
      what: 'The singular value decomposition writes any m×n matrix as A = UΣVᵀ with U (m×m) and V (n×n) orthogonal and Σ diagonal with σ₁ ≥ σ₂ ≥ … ≥ 0. The columns of V are eigenvectors of AᵀA, σᵢ = √λᵢ(AᵀA), and uᵢ = Avᵢ/σᵢ. Geometrically A maps the unit sphere to an ellipsoid with semi-axes σᵢuᵢ. Truncating to the k largest terms Aₖ = Σᵢ≤ₖ σᵢuᵢvᵢᵀ gives the closest rank-k matrix (Eckart–Young), with error ‖A − Aₖ‖_F² = Σᵢ&gt;ₖ σᵢ². PCA centres the data, forms the covariance matrix C = XᵀX/(n − 1), and uses its eigenvectors (equivalently the right singular vectors of X) as new axes ordered by variance λᵢ.',
      why: 'SVD is the most reliable tool in numerical linear algebra: rank, condition number, least squares and pseudoinverses all come from it. Low-rank approximation underlies image and video compression, recommender systems (Netflix prize), latent semantic analysis and denoising. PCA is the standard first step to reduce, visualise and decorrelate high-dimensional data before machine learning.',
      problem: 'Decompose a matrix into rotations and stretches, approximate it with fewer numbers, and find the directions that capture most of the variation in data.',
      where: 'Image compression, recommender systems, face recognition (eigenfaces), genomics, finance (risk factors), NLP (LSA, embeddings), noise reduction, pseudoinverse solvers, robotics.',
      happens: 'Compute AᵀA → its eigenvectors are V, the square roots of its eigenvalues are σ → uᵢ = Avᵢ/σᵢ → keep the k largest σ for a compact approximation → for PCA: centre, covariance, eigenvectors, project onto the top components, report explained variance.',
      model: '<b>Squashing a balloon:</b> whatever way you press and twist a round balloon, it ends up as an ellipsoid. The SVD says the press is always “turn it, squeeze it along the axes, turn it again”. The longest axis is σ₁ — the direction the matrix cares about most.',
      outcomes: ['Explain A = UΣVᵀ as rotate–stretch–rotate.', 'Compute singular values from AᵀA.', 'Read rank and condition number from σ.', 'Build a rank-k approximation and its error.', 'Run PCA: centre, covariance, eigenvectors, explained variance.', 'Use PCA to reduce dimension and interpret components.']
    },
    B: {
      title: 'Sending a photo through a slow link',
      story: 'A field camera has to send a 20 × 20 greyscale image (400 numbers) over a slow radio link. Instead it computes the SVD. The first singular value carries most of the picture (the overall brightness gradient), the next few add the ring and the bar, and the rest are mostly sensor noise. Sending k = 4 terms costs 4 × (20 + 20 + 1) = 164 numbers and keeps almost all of the energy; the reconstruction even looks cleaner, because the dropped terms were noise. Back at base, an analyst runs PCA on two correlated sensor readings and finds one direction explains most of the variance — a single combined index is enough.',
      life: [['🎈', 'Squashed balloon', 'Circle → ellipse.'], ['🔄', 'Turn–squeeze–turn', 'U Σ Vᵀ.'], ['🖼️', 'Thumbnail that keeps the main shapes', 'Low-rank approximation.'], ['📊', 'The main trend in a scatter plot', 'First principal component.'], ['🔇', 'Dropping faint detail', 'Denoising.']],
      tech: [['σᵢ', 'Singular values', ''], ['vᵢ', 'Input directions', ''], ['uᵢ', 'Output directions', ''], ['Aₖ', 'Best rank-k', ''], ['PC', 'Eigenvector of covariance', '']],
      map: [['Image', 'Matrix A', ''], ['Main shapes', 'Large σ', ''], ['Noise', 'Small σ', ''], ['Combined index', 'PC1 score', '']],
      reality: 'Libraries compute the SVD with Golub–Kahan bidiagonalisation, not via AᵀA (which squares the condition number). Here AᵀA is used because it shows clearly where the decomposition comes from.'
    },
    C: {
      intro: 'SVD and PCA.',
      math: `<div class="formula">A = UΣVᵀ &nbsp;&nbsp; AᵀA vᵢ = σᵢ² vᵢ &nbsp;&nbsp; uᵢ = Avᵢ / σᵢ &nbsp;&nbsp; Aₖ = Σᵢ≤ₖ σᵢ uᵢ vᵢᵀ &nbsp;&nbsp; ‖A − Aₖ‖_F² = Σᵢ&gt;ₖ σᵢ²</div>
        <div class="formula" style="font-size:1rem">rank = #(σ &gt; 0) &nbsp;&nbsp; cond = σ₁/σₙ &nbsp;&nbsp; A⁺ = VΣ⁺Uᵀ &nbsp;&nbsp; PCA: C = XᵀX/(n−1) = QΛQᵀ, explained = λᵢ/Σλ</div>`,
      diagram: {
        w: 1100, h: 220, title: 'From matrix to SVD to PCA', desc: 'AᵀA is symmetric, so it has orthonormal eigenvectors V and non-negative eigenvalues σ². Dividing Av by σ gives U. Keeping the largest singular values gives the best low-rank approximation. For data, the centred data matrix’s SVD (or the covariance eigen-decomposition) gives the principal components.',
        nodes: [['a', 20, 80, 120, 60, 'A (m×n)', 'any matrix', 'slate'], ['ata', 175, 80, 150, 60, 'AᵀA', 'symmetric ≥ 0', 'blue'], ['v', 360, 20, 160, 56, 'V, σ² = λ', 'eigen-decomp.', 'purple'], ['u', 360, 140, 160, 56, 'U = AV/σ', 'output axes', 'purple'], ['ak', 570, 80, 180, 60, 'Aₖ (keep top k)', 'Eckart–Young', 'green'], ['pca', 800, 80, 270, 60, 'PCA: centred X', 'PCs = V, variance = σ²/(n−1)', 'amber']],
        edges: [['a', 'ata', ''], ['ata', 'v', ''], ['v', 'u', ''], ['u', 'ak', ''], ['v', 'ak', ''], ['ak', 'pca', 'data']]
      },
      legend: [['purple', 'Decomposition'], ['green', 'Approximation']]
    },
    D: {
      intro: 'Pick a 2×2 matrix and watch the unit circle travel through Vᵀ (rotate), Σ (stretch along the axes) and U (rotate) to land exactly on A·circle — an ellipse with semi-axes σ₁ and σ₂. Then compress a 20 × 20 image with a rank-k SVD (move the k slider) and run PCA on a correlated point cloud.',
      whatif: 'Try “Rank 1”: σ₂ = 0, the circle collapses to a segment. Try the shear: a determinant of 1 but σ₁/σ₂ = 2/0.5 = 4 — areas are preserved but the condition number is large. On the image, k = 3 or 4 already keeps nearly all the energy.',
      reality: 'The SVD is computed from the eigen-decomposition of AᵀA (Jacobi rotations); the image approximation error matches √(Σᵢ&gt;ₖ σᵢ²) exactly.'
    },
    E: [
      ['Unit circle and AᵀA', 'Find V and σ² as eigenpairs of AᵀA.', 'Input directions and stretches.', 'Eigen', 'A', 'V, σ', 'Rotate.'],
      ['Vᵀ: rotate', 'Turn the right singular vectors onto the axes.', 'Align with the stretch axes.', 'Orthogonal', 'Circle', 'Same circle, turned', 'Stretch.'],
      ['Σ: stretch', 'Scale axis i by σᵢ.', 'All the size change.', 'Diagonal', 'Circle', 'Axis-aligned ellipse', 'Rotate.'],
      ['U: rotate', 'Turn the ellipse into place: semi-axes σᵢuᵢ.', 'Output directions.', 'Orthogonal', 'Ellipse', 'A·circle', 'Truncate.'],
      ['Low-rank approximation', 'Keep the k largest σᵢuᵢvᵢᵀ.', 'Compression, denoising.', 'Eckart–Young', 'k', 'Aₖ, error', 'PCA.'],
      ['PCA', 'Centre → covariance → eigenvectors → project.', 'Reduce and explain data.', 'Statistics', 'Data', 'PCs, explained variance', 'ML.']
    ],
    F: [
      { term: 'Singular value decomposition', alias: ['svd', 'singular value decomposition', 'singular values', 'singular vectors', 'left singular vectors', 'right singular vectors', 'u sigma v transpose'], def: 'A = UΣVᵀ with orthogonal U, V and non-negative σ₁ ≥ σ₂ ≥ … on Σ’s diagonal; exists for every matrix.', purpose: 'Universal decomposition.', how: 'V, σ² from AᵀA; uᵢ = Avᵢ/σᵢ.', example: '[[3,0],[4,5]]: σ = √45 ≈ 6.708, √5 ≈ 2.236.', related: 'Eigenvalues', deep: '<p>For symmetric positive-semidefinite A, the SVD and eigen-decomposition coincide.</p>' },
      { term: 'Geometry: circle to ellipse', alias: ['rotate stretch rotate', 'unit circle', 'ellipse', 'condition number', 'operator norm', 'spectral norm'], def: 'A maps the unit sphere to an ellipsoid with semi-axes σᵢuᵢ; ‖A‖₂ = σ₁; cond(A) = σ₁/σₙ.', purpose: 'Size and sensitivity of a map.', how: 'Read σ.', example: 'Shear [[1,1.5],[0,1]]: σ = 2, 0.5 → det 1, cond 4.', related: 'Determinant', deep: '<p>|det A| = Πσᵢ for square A.</p>' },
      { term: 'Rank and pseudoinverse', alias: ['rank from svd', 'numerical rank', 'pseudoinverse', 'moore penrose', 'minimum norm solution'], def: 'rank = number of non-zero σ; A⁺ = VΣ⁺Uᵀ (invert non-zero σ) gives least-squares, minimum-norm solutions.', purpose: 'Robust solving.', how: 'Threshold tiny σ.', example: 'Rank-1 [[1,2],[0.5,1]]: σ₂ = 0.', related: 'Least squares', deep: '<p>Truncating tiny σ in A⁺ regularises ill-posed problems.</p>' },
      { term: 'Low-rank approximation (Eckart–Young)', alias: ['low rank approximation', 'eckart young', 'truncated svd', 'image compression', 'matrix compression', 'denoising'], def: 'Aₖ = Σᵢ≤ₖ σᵢuᵢvᵢᵀ is the closest rank-k matrix in Frobenius and spectral norm; error² = Σᵢ>ₖ σᵢ².', purpose: 'Compress and denoise.', how: 'Keep the top k terms.', example: '20×20 image, k = 4: 164 numbers instead of 400.', related: 'PCA', deep: '<p>Storage k(m + n + 1) versus mn.</p>' },
      { term: 'Principal component analysis', alias: ['pca', 'principal component analysis', 'principal components', 'covariance matrix', 'explained variance', 'scree plot', 'dimensionality reduction', 'loadings', 'scores'], def: 'Centre the data, find eigenvectors of the covariance (or right singular vectors of centred X); PC1 has the largest variance, each next PC is orthogonal with the next largest.', purpose: 'Reduce dimension, decorrelate, visualise.', how: 'C = XᵀX/(n−1) = QΛQᵀ; scores = XQ.', example: 'Two correlated sensors: PC1 explains ~90% of variance.', related: 'Eigenvalues', deep: '<p>Standardise first if variables have different units.</p>' },
      { term: 'Choosing k', alias: ['choose number of components', 'elbow', 'cumulative explained variance', 'energy'], def: 'Pick k where cumulative explained variance (Σσᵢ² share) reaches a target or the scree plot bends.', purpose: 'Balance size and fidelity.', how: 'Cumulative σ² share.', example: 'Keep 95% of energy.', related: 'Low-rank', deep: '<p>Cross-validate when PCA feeds a downstream model.</p>' }
    ],
    G: function () {
      const W = VCS.svdp, S = W.svd2(PRESETS.a.A), P = W.pca(W.cloud()), L = W.lowRank(W.image()), r = W.r4;
      return {
        intro: 'SVD of A = [[3, 0], [4, 5]]; then PCA of 60 correlated points; then the rank-k error for the 20 × 20 image.',
        steps: [
          ['AᵀA', '<div class="calc">AᵀA = [[3,4],[0,5]]·[[3,0],[4,5]] = [[25, 20], [20, 25]] → λ = 45, 5</div>'],
          ['Singular values and V', `<div class="calc">σ = √45 = ${S.s[0]}, √5 = ${S.s[1]}\nv₁ = (${S.V[0].join(', ')}), v₂ = (${S.V[1].join(', ')})</div>`],
          ['U', `<div class="calc">u₁ = Av₁/σ₁ = (${S.U[0].join(', ')}), u₂ = Av₂/σ₂ = (${S.U[1].join(', ')})\ncheck UΣVᵀ = [[${S.rec[0].join(', ')}], [${S.rec[1].join(', ')}]] ✔; |det| = σ₁σ₂ = ${S.det}</div>`],
          ['PCA covariance', `<div class="calc">mean (${P.mu.join(', ')}), C = [[${P.C[0].join(', ')}], [${P.C[1].join(', ')}]]</div>`],
          ['Components', `<div class="calc">λ = ${P.values.join(', ')} → PC1 = (${P.vectors[0].join(', ')}) explains <span class="hl">${r(P.ratio[0] * 100)}%</span> of variance</div>`],
          ['Low-rank image', `<div class="calc">σ₁…σ₆ = ${L.s.slice(0, 6).map(v => r(v)).join(', ')}\nk = 4: energy ${r(L.energy(4) * 100)}%, error ‖A − A₄‖_F = ${r(L.err(4))}, storage ${L.storage(4)} vs ${L.full}</div>`]
        ],
        result: `<p>A stretches by <b>${S.s[0]}</b> along v₁ and <b>${S.s[1]}</b> along v₂. PC1 alone keeps <b>${r(P.ratio[0] * 100)}%</b> of the data’s variance; rank 4 keeps ${r(L.energy(4) * 100)}% of the image’s energy with 41% of the numbers.</p>`,
        interpret: 'Singular values sort a matrix’s “importance” by direction; truncation keeps the important part with the smallest possible error.',
        tryit: ['Singular values of diag(3, −2)?', '<div class="calc"><span class="hl">3 and 2</span> (σ ≥ 0; the sign goes into U or V)</div>']
      };
    },
    H: {
      tables: [
        { title: 'Eigen-decomposition vs SVD', head: ['', 'Eigen', 'SVD'], rows: [['Applies to', 'Square, diagonalisable', 'Any m×n'], ['Form', 'PDP⁻¹', 'UΣVᵀ'], ['Bases', 'Not orthogonal in general', 'Always orthonormal'], ['Values', 'Possibly complex/negative', 'Real, ≥ 0'], ['Symmetric PSD', 'Same as SVD', 'Same']] },
        { title: 'Where SVD shows up', head: ['Task', 'Uses'], rows: [['Rank / condition', 'σ count, σ₁/σₙ'], ['Least squares', 'A⁺ = VΣ⁺Uᵀ'], ['Compression', 'Truncated SVD'], ['PCA', 'SVD of centred X'], ['Recommenders', 'Low-rank user × item'], ['LSA / embeddings', 'Truncated SVD of term–document matrix']] }
      ],
      choose: { options: ['Truncated SVD', 'PCA', 'Pseudoinverse'], questions: [['Reduce 50 correlated survey variables to a few indices', [1, 3, 0], [0, 1, 0], 'PCA.'], ['Store a large image with fewer numbers', [3, 1, 0], [1, 0, 0], 'Truncated SVD.'], ['Solve an under-determined system with the smallest-norm solution', [0, 0, 3], [0, 0, 1], 'A⁺.']] }
    },
    I: {
      adv: [['Exists for every matrix', 'No conditions.'], ['Optimal truncation', 'Eckart–Young.'], ['Numerically stable', 'Orthogonal factors.'], ['Interpretable', 'Directions ranked by importance.']],
      dis: [['Costly', 'O(mn²) for full SVD.'], ['Linear only', 'Curved structure needs kernels/autoencoders.'], ['PCA sensitive to scaling', 'Standardise.']],
      lim: [['Components can be hard to name', 'Mixtures of variables.'], ['Outliers', 'Distort variance.'], ['Sign ambiguity', 'Vectors defined up to ±.']],
      apps: [['Image compression', ''], ['Recommenders', ''], ['Eigenfaces', ''], ['Genomics', '']]
    },
    J: {
      defs: [['Singular values', `${kw('√ eigenvalues of AᵀA')}, sorted.`], ['Eckart–Young', `Truncated SVD is the ${kw('best rank-k')} approximation.`], ['PCA', `Eigenvectors of the ${kw('covariance matrix')} of centred data.`]],
      two: [['Rank from the SVD?', `<p>Number of ${kw('non-zero singular values')}.</p>`], ['Why centre data before PCA?', `<p>Otherwise PC1 points at the ${kw('mean')}, not the spread.</p>`], ['Meaning of σ₁/σₙ?', `<p>${kw('Condition number')}: sensitivity of Ax = b.</p>`]],
      five: [['Compute the SVD of a 2×2 matrix via AᵀA.', '<p>Section G.</p>'], ['Perform PCA on a small 2-D dataset and report explained variance.', '<p>Centre, covariance, eigenpairs, ratios.</p>']],
      ten: [['Explain the SVD geometrically and algebraically, prove the error formula for truncation, and apply it to image compression.', '<p>Rotate–stretch–rotate; orthogonality gives ‖Σᵢ>ₖ σᵢuᵢvᵢᵀ‖_F² = Σᵢ>ₖ σᵢ²; storage vs quality.</p>']],
      numerical: [['σ of [[0, 2], [0, 0]]?', '<div class="calc">AᵀA = [[0,0],[0,4]] → <span class="hl">2, 0</span></div>'], ['Eigenvalues 9 and 1 of a covariance. Variance explained by PC1?', '<div class="calc"><span class="hl">90%</span></div>']],
      marks: '<ul class="mb-0"><li>AᵀA and σ: 3.</li><li>U, V: 3.</li><li>Truncation/PCA: 3.</li><li>Interpretation: 1.</li></ul>',
      keywords: ['SVD', 'singular value', 'UΣVᵀ', 'AᵀA', 'low rank', 'Eckart–Young', 'condition number', 'pseudoinverse', 'PCA', 'explained variance']
    },
    K: [
      { t: 'mcq', q: 'Singular values of A are…', o: ['Eigenvalues of A', 'Square roots of eigenvalues of AᵀA', 'Diagonal entries of A', 'Always equal to |det A|'], a: 1, why: 'Definition.', no: ['Only for symmetric PSD.', null, 'No.', 'Product only.'] },
      { t: 'tf', q: 'True or false: every real matrix has an SVD.', a: true, why: 'Unlike diagonalisation.' },
      { t: 'num', q: 'σ₁ of [[3, 0], [0, −4]]?', a: 4, tol: 0, why: '|−4|.' },
      { t: 'num', q: 'A 100×80 matrix truncated to rank 5: numbers stored k(m + n + 1)?', a: 905, tol: 0, why: '5 × 181.' },
      { t: 'mcq', q: 'PC1 of a centred data cloud is…', o: ['The mean', 'The direction of greatest variance', 'The direction of least variance', 'The first data point'], a: 1, why: 'Top eigenvector.', no: ['Removed by centring.', null, 'Last PC.', 'No.'] },
      { t: 'num', q: 'Singular values 5, 3, 1. Squared error of the best rank-1 approximation?', a: 10, tol: 0, why: '9 + 1.' },
      { t: 'scn', q: 'Height in cm and weight in g are fed to PCA without scaling. Risk?', o: ['None', 'Weight’s large variance dominates PC1 purely due to units', 'PCA fails to run', 'Components become non-orthogonal'], a: 1, why: 'Standardise.', no: ['Units matter.', null, 'It runs.', 'Still orthogonal.'] },
      { t: 'fill', q: 'The best rank-k approximation theorem is named after Eckart and ____.', a: ['young'], why: 'Eckart–Young.' },
      { t: 'order', q: 'Order the PCA steps.', o: ['Centre (and scale) the data', 'Compute the covariance matrix', 'Eigen-decompose it', 'Project onto top components'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['V', 'Input (right) singular vectors'], ['U', 'Output (left) singular vectors'], ['Σ', 'Stretch factors'], ['σ₁/σₙ', 'Condition number']], why: 'SVD parts.' },
      { t: 'num', q: 'Covariance eigenvalues 6 and 2: fraction explained by PC1?', a: 0.75, tol: 0.001, why: '6/8.' }
    ],
    L: { scenario: 'A product manager asks whether 30 survey questions really measure 30 different things, and whether the dashboard could show fewer scores.', model: '<p>“Run <b>PCA</b> on the standardised answers. The covariance matrix’s <b>eigenvalues</b> show how much variation each component explains; if the first three components already explain, say, 80%, then the questions mostly measure three underlying things. Each component’s <b>loadings</b> tell us which questions drive it, so we can name them — for example ‘satisfaction’, ‘price sensitivity’, ‘support’. The dashboard can show those three <b>scores</b>; the rest is mostly noise. Mathematically it’s the <b>SVD</b> of the centred data matrix.”</p>', checklist: ['Standardise', 'Eigenvalues = variance', 'Explained-variance cut-off', 'Loadings', 'Scores'] },
    M: {
      myths: [['SVD only works for square matrices.', 'Any m×n.', ''], ['Singular values = eigenvalues.', 'Only for symmetric PSD.', ''], ['PCA finds causes.', 'It finds directions of variance.', ''], ['More components are always better.', 'Later ones are often noise.', ''], ['PCA doesn’t need scaling.', 'Units change the answer.', '']],
      sheet: { def: 'A = UΣVᵀ (rotate–stretch–rotate); truncate for best rank-k; PCA = eigenvectors of covariance.', flow: 'AᵀA → V, σ → U = AV/σ → Aₖ → error Σσ² → PCA on centred data', points: ['σᵢ = √λᵢ(AᵀA).', 'rank = #σ > 0.', 'cond = σ₁/σₙ.', 'Eckart–Young.', 'Explained = λᵢ/Σλ.'], keywords: ['SVD', 'singular values', 'low rank', 'PCA', 'explained variance'], formula: '‖A − Aₖ‖² = Σᵢ>ₖ σᵢ²' }
    }
  });
})();
