/* VisualCS content — Inner products, norms and angles, orthogonal projection and best approximation, Gram–Schmidt and QR, orthogonal polynomials, and least squares (sections A–M). Simulation: js/viz/gram-schmidt.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const LA = VCS.la;
  const SETS = {
    indep: { name: 'Independent: (1,1,0), (1,0,1), (0,1,1)', vs: [[1, 1, 0], [1, 0, 1], [0, 1, 1]] },
    skew: { name: 'Skewed: (3,0,0), (2,2,0), (1,1,2)', vs: [[3, 0, 0], [2, 2, 0], [1, 1, 2]] },
    dep: { name: 'Dependent: v₃ = v₁ + v₂', vs: [[1, 1, 0], [1, 0, 1], [2, 1, 1]] }
  };
  const POINTS = [[1, 2], [2, 3], [3, 5], [4, 4], [5, 6]];
  /** Projection of b onto the line through a: (a·b / a·a) a. */
  const projLine = (b, a) => { const c = LA.dot(a, b) / LA.dot(a, a); return { c, p: a.map(x => x * c), e: b.map((x, i) => x - c * a[i]) }; };
  /** Least-squares line y = c0 + c1 x via the normal equations AᵀA c = Aᵀy (exact). */
  function leastSquares(pts) {
    const A = pts.map(([x]) => [1, x]), y = pts.map(p => p[1]), AT = LA.T(A), ATA = LA.mm(AT, A), ATy = LA.mv(AT, y);
    const R = LA.rref(ATA.map((r, i) => [...r, ATy[i]]), 2), c = R.R.map(r => r[2]);
    const cn = c.map(LA.val), fit = pts.map(([x]) => cn[0] + cn[1] * x), res = y.map((v, i) => v - fit[i]);
    return { A, y, ATA, ATy, c, cn, fit, res, sse: res.reduce((s, r) => s + r * r, 0), orth: [LA.dot(res, A.map(r => r[0])), LA.dot(res, A.map(r => r[1]))] };
  }
  /** Gram–Schmidt on polynomials {1, x, x², …} with ⟨f, g⟩ = ∫₋₁¹ f g dx, exactly (coefficients low → high). */
  function legendre(n) {
    const ip = (f, g) => { let s = LA.Q(0); f.forEach((a, i) => g.forEach((b, j) => { const k = i + j; if (k % 2 === 0) s = LA.add(s, LA.mul(LA.mul(a, b), LA.Q(2, k + 1))); })); return s; };
    const out = [];
    for (let k = 0; k < n; k++) {
      let v = Array(k + 1).fill(LA.Q(0)); v[k] = LA.Q(1);
      out.forEach(u => { const c = LA.div(ip(v, u), ip(u, u)); v = v.map((x, i) => (i < u.length ? LA.sub(x, LA.mul(c, u[i])) : x)); });
      out.push(v);
    }
    return { polys: out, ip };
  }
  const polyStr = p => p.map((c, i) => (LA.isZ(c) ? '' : `${c.p < 0 ? ' − ' : ' + '}${Math.abs(c.p) === 1 && c.q === 1 && i ? '' : LA.str(LA.Q(Math.abs(c.p), c.q))}${i ? (i === 1 ? 'x' : 'x' + '⁰¹²³⁴'[i]) : ''}`)).reverse().join('').replace(/^ \+ /, '').replace(/^ − /, '−') || '0';
  VCS.gs = { SETS, POINTS, projLine, leastSquares, legendre, polyStr };

  VCS.defineTopic('gram-schmidt', {
    tagline: 'An <b>inner product</b> gives lengths and angles. <b>Projecting</b> onto a subspace gives the closest point in it — the best approximation. <b>Gram–Schmidt</b> subtracts those projections one vector at a time to turn any basis into an <b>orthonormal</b> one (that is <b>QR</b>), and <b>least squares</b> is just projecting the data onto the column space.',
    A: {
      what: 'An inner product ⟨u, v⟩ on a real vector space is symmetric, linear in each argument and positive definite; it defines the norm ‖v‖ = √⟨v, v⟩, angles via cos θ = ⟨u, v⟩/(‖u‖‖v‖) (Cauchy–Schwarz guarantees |cos θ| ≤ 1), and orthogonality ⟨u, v⟩ = 0. The orthogonal projection of b onto a subspace W is the unique p ∈ W with b − p ⊥ W, and it is the best approximation: ‖b − p‖ ≤ ‖b − w‖ for all w ∈ W. Gram–Schmidt: u₁ = v₁, uₖ = vₖ − Σⱼ&lt;ₖ proj_{uⱼ} vₖ, eₖ = uₖ/‖uₖ‖ — giving A = QR. Least squares solves AᵀA x̂ = Aᵀb, i.e. projects b onto the column space of A.',
      why: 'Orthonormal bases make computation trivial (coordinates are dot products, inverses are transposes) and numerically stable. Projection is the mathematics of fitting models to noisy data, compressing signals (Fourier series) and finding the closest feasible point. QR is how libraries solve least-squares and compute eigenvalues.',
      problem: 'Measure lengths and angles, project onto subspaces, build orthonormal bases, and fit models by least squares.',
      where: 'Linear regression, signal processing (Fourier, wavelets), computer graphics (orthonormal camera frames), GPS and surveying adjustments, QR in numerical libraries, orthogonal polynomials in numerical integration, recommender systems.',
      happens: 'Take v₁ as the first direction → for each next vector subtract its projections on the directions so far → what remains is orthogonal → normalise → collect into Q, the projection coefficients into R → to fit data, solve AᵀAx = Aᵀb or Rx = Qᵀb.',
      model: '<b>The shadow at noon:</b> the shadow of a pole on flat ground is its projection — the closest point on the ground to the pole’s tip; the pole minus its shadow stands straight up (orthogonal). Gram–Schmidt repeatedly “removes the shadow” of each new vector on what you already have.',
      outcomes: ['Compute inner products, norms, angles and check orthogonality.', 'Project a vector onto a line and onto a subspace.', 'Explain projection as best approximation.', 'Run Gram–Schmidt and form A = QR.', 'Solve least squares with the normal equations.', 'Use inner products on functions (orthogonal polynomials).']
    },
    B: {
      title: 'The line that best misses every point',
      story: 'Five measurements of a spring: loads 1–5 kg give extensions 2, 3, 5, 4, 6 cm. No straight line passes through all five, so “solve for the line” has no exact answer — the system is inconsistent. Least squares asks instead for the closest achievable vector of predictions: project the data vector y onto the plane spanned by (1, 1, 1, 1, 1) and (1, 2, 3, 4, 5). The projection gives y = 1.3 + 0.9x, and the leftover residuals are exactly perpendicular to both columns — which is what the normal equations say. The same idea, run on columns one by one, is Gram–Schmidt.',
      life: [['☀️', 'Shadow on the ground', 'Projection.'], ['📏', 'Shortest distance to a wall', 'Orthogonal residual.'], ['🧭', 'North, east, up', 'Orthonormal basis.'], ['🔭', 'Removing the part you’ve already explained', 'Gram–Schmidt step.'], ['📈', 'Best-fit line', 'Least squares.']],
      tech: [['⟨u,v⟩', 'Inner product', ''], ['proj', '(a·b/a·a) a', ''], ['Q', 'Orthonormal columns', ''], ['R', 'Upper triangular', ''], ['AᵀAx = Aᵀb', 'Normal equations', '']],
      map: [['Pole tip', 'b', ''], ['Ground', 'Subspace W', ''], ['Shadow', 'proj_W b', ''], ['Upright pole', 'Residual ⊥ W', '']],
      reality: 'Classical Gram–Schmidt loses orthogonality in floating point for nearly dependent vectors; libraries use modified Gram–Schmidt or Householder reflections.'
    },
    C: {
      intro: 'One Gram–Schmidt step.',
      math: `<div class="formula">proj_u v = (⟨v,u⟩ / ⟨u,u⟩) u &nbsp;&nbsp; uₖ = vₖ − Σ proj_{uⱼ} vₖ &nbsp;&nbsp; eₖ = uₖ / ‖uₖ‖ &nbsp;&nbsp; A = QR, R = QᵀA</div>
        <div class="formula" style="font-size:1rem">|⟨u,v⟩| ≤ ‖u‖‖v‖ &nbsp;&nbsp; best approximation p = proj_W b, b − p ⊥ W &nbsp;&nbsp; least squares AᵀA x̂ = Aᵀb</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Gram–Schmidt and QR', desc: 'Each new vector has its projections onto the already-built orthogonal directions subtracted. The remainder is orthogonal to all of them; normalising gives the next orthonormal vector. The projection coefficients fill the upper-triangular R, the orthonormal vectors the columns of Q.',
        nodes: [['v', 20, 80, 150, 60, 'vₖ', 'next input', 'slate'], ['pr', 210, 80, 200, 60, 'Projections', '⟨vₖ, eⱼ⟩ eⱼ for j < k', 'blue'], ['sub', 450, 80, 170, 60, 'Subtract', 'uₖ ⊥ e₁…eₖ₋₁', 'purple'], ['nm', 660, 80, 160, 60, 'Normalise', 'eₖ = uₖ/‖uₖ‖', 'green'], ['q', 870, 20, 200, 56, 'Q', 'columns e₁…eₙ', 'green'], ['r', 870, 140, 200, 56, 'R', 'rⱼₖ = ⟨eⱼ, vₖ⟩', 'amber']],
        edges: [['v', 'pr', ''], ['pr', 'sub', ''], ['sub', 'nm', ''], ['nm', 'q', ''], ['pr', 'r', 'coeffs'], ['nm', 'v', 'k + 1']]
      },
      legend: [['blue', 'Projection'], ['green', 'Orthonormal']]
    },
    D: {
      intro: 'Three vectors in ℝ³ drawn in perspective (turn the view slider). Frames build u₁, then remove v₂’s shadow on u₁, then remove v₃’s shadows on u₁ and u₂, then normalise to Q and show R. The last frame is least squares: the best-fit line is the projection of the data onto the column space, with residuals orthogonal to it.',
      whatif: 'Choose the dependent set: v₃’s projections remove all of it — u₃ = 0, so the span is only a plane. Drag the slider on the last frame to move one data point and watch the fit and residuals respond.',
      reality: 'Projections and Q, R are computed in floating point; the least-squares coefficients are exact fractions from the normal equations.'
    },
    E: [
      ['Inputs', 'Vectors v₁, v₂, v₃ and the dot product.', 'The basis to straighten.', 'You', 'Vectors', 'Set', 'First direction.'],
      ['First direction', 'u₁ = v₁; e₁ = u₁/‖u₁‖.', 'Start somewhere.', 'GS', 'v₁', 'e₁', 'Project v₂.'],
      ['Remove one shadow', 'u₂ = v₂ − proj_{u₁} v₂.', 'Orthogonal to u₁.', 'GS', 'v₂', 'u₂', 'Next.'],
      ['Remove all shadows', 'u₃ = v₃ − proj_{u₁} v₃ − proj_{u₂} v₃.', 'Orthogonal to both.', 'GS', 'v₃', 'u₃', 'Normalise.'],
      ['Normalise → QR', 'eₖ = uₖ/‖uₖ‖; Q = [e₁ e₂ e₃], R = QᵀA.', 'Orthonormal basis.', 'GS', 'u’s', 'Q, R', 'Least squares.'],
      ['Least squares', 'Project data onto col(A): AᵀAx̂ = Aᵀb.', 'Best fit.', 'Normal equations', 'Data', 'x̂, residuals', 'SVD/PCA.']
    ],
    F: [
      { term: 'Inner product, norm and angle', alias: ['inner product', 'dot product', 'norm', 'length', 'angle between vectors', 'inner product space', 'cauchy schwarz', 'triangle inequality'], def: 'A symmetric, bilinear, positive-definite ⟨·,·⟩; ‖v‖ = √⟨v,v⟩; cos θ = ⟨u,v⟩/(‖u‖‖v‖).', purpose: 'Geometry in any vector space.', how: 'Dot product in ℝⁿ; ∫ f g on functions.', example: '⟨(1,2,2),(2,0,1)⟩ = 4; ‖(1,2,2)‖ = 3.', related: 'Orthogonality', deep: '<p>Cauchy–Schwarz |⟨u,v⟩| ≤ ‖u‖‖v‖ makes angles well-defined.</p>' },
      { term: 'Orthogonal and orthonormal', alias: ['orthogonal', 'orthonormal', 'orthogonal basis', 'orthonormal basis', 'perpendicular', 'orthogonal matrix', 'orthogonal complement'], def: 'Orthogonal: ⟨u,v⟩ = 0. Orthonormal: orthogonal unit vectors. A square matrix with orthonormal columns has Qᵀ = Q⁻¹.', purpose: 'Coordinates are just inner products.', how: 'Check ⟨eᵢ,eⱼ⟩ = δᵢⱼ.', example: '[x]_e = (⟨x,e₁⟩, …, ⟨x,eₙ⟩).', related: 'Gram–Schmidt', deep: '<p>Orthogonal non-zero vectors are automatically independent. W⊥ = {v : v ⊥ W}, V = W ⊕ W⊥.</p>' },
      { term: 'Orthogonal projection and best approximation', alias: ['projection', 'orthogonal projection', 'best approximation', 'closest point', 'projection matrix', 'shadow'], def: 'proj_W b is the unique p ∈ W with b − p ⊥ W; it minimises ‖b − w‖ over w ∈ W.', purpose: 'Closest point in a subspace.', how: 'Σ ⟨b,eᵢ⟩eᵢ with an orthonormal basis of W; P = A(AᵀA)⁻¹Aᵀ.', example: 'proj of (1,1,1) onto the xy-plane = (1,1,0).', related: 'Least squares', deep: '<p>P² = P and Pᵀ = P characterise orthogonal projection matrices.</p>' },
      { term: 'Gram–Schmidt process', alias: ['gram schmidt', 'gram-schmidt', 'orthogonalisation', 'orthogonalization', 'modified gram schmidt'], def: 'Turn independent v₁…vₖ into orthonormal e₁…eₖ with the same nested spans by subtracting projections and normalising.', purpose: 'Build orthonormal bases.', how: 'uₖ = vₖ − Σ⟨vₖ,eⱼ⟩eⱼ; eₖ = uₖ/‖uₖ‖.', example: '(1,1,0),(1,0,1) → (1,1,0)/√2, (1,−1,2)/√6.', related: 'QR', deep: '<p>If some uₖ = 0, vₖ was dependent on the earlier vectors.</p>' },
      { term: 'QR decomposition', alias: ['qr decomposition', 'qr factorisation', 'qr factorization', 'householder', 'q matrix', 'r matrix'], def: 'A = QR with Q orthonormal columns and R upper triangular, rᵢⱼ = ⟨eᵢ, vⱼ⟩.', purpose: 'Stable least squares and eigenvalue algorithms.', how: 'Gram–Schmidt (or Householder).', example: 'Least squares: R x̂ = Qᵀb.', related: 'Least squares', deep: '<p>The QR algorithm iterates A ← RQ to find eigenvalues.</p>' },
      { term: 'Least squares and normal equations', alias: ['least squares', 'normal equations', 'linear regression', 'residual', 'sum of squared errors', 'overdetermined system', 'line of best fit'], def: 'For inconsistent Ax = b, choose x̂ minimising ‖b − Ax‖; then AᵀA x̂ = Aᵀb and the residual is ⊥ col(A).', purpose: 'Fit models to noisy data.', how: 'Normal equations or QR.', example: 'Points (1,2),(2,3),(3,5),(4,4),(5,6) → y = 1.3 + 0.9x.', related: 'Regression', deep: '<p>Residuals sum to zero when the model has an intercept (residual ⊥ the ones column).</p>' }
    ],
    G: function () {
      const W = VCS.gs, G = LA.gramSchmidt(SETS.indep.vs), r = v => +v.toFixed(4), L = W.leastSquares(POINTS), P = W.legendre(3);
      const v2 = SETS.indep.vs[1], pr = W.projLine(v2, G.u[0]);
      return {
        intro: 'Orthonormalise v₁ = (1, 1, 0), v₂ = (1, 0, 1), v₃ = (0, 1, 1); then fit a line to (1,2), (2,3), (3,5), (4,4), (5,6); then orthogonalise {1, x, x²} on [−1, 1].',
        steps: [
          ['u₁', `<div class="calc">u₁ = v₁ = (1, 1, 0), ‖u₁‖ = √2 → e₁ = (${G.e[0].map(r).join(', ')})</div>`],
          ['u₂', `<div class="calc">proj = (v₂·u₁ / u₁·u₁) u₁ = (1/2)(1, 1, 0) = (${pr.p.join(', ')})\nu₂ = v₂ − proj = (${G.u[1].map(r).join(', ')}) → e₂ = (${G.e[1].map(r).join(', ')})</div>`],
          ['u₃', `<div class="calc">u₃ = v₃ − (v₃·u₁/u₁·u₁)u₁ − (v₃·u₂/u₂·u₂)u₂ = (${G.u[2].map(r).join(', ')}) → e₃ = (${G.e[2].map(r).join(', ')})</div>`],
          ['R = QᵀA', `<div class="calc">${G.R.map(row => '[' + row.map(r).join(', ') + ']').join('\n')}</div>`],
          ['Least squares', `<div class="calc">AᵀA = [[${L.ATA[0].join(', ')}], [${L.ATA[1].join(', ')}]], Aᵀy = (${L.ATy.join(', ')})\n→ c₀ = ${LA.str(L.c[0])}, c₁ = ${LA.str(L.c[1])}: <span class="hl">y = ${L.cn[0]} + ${L.cn[1]}x</span>; residuals (${L.res.map(r).join(', ')}) ⊥ both columns</div>`],
          ['Orthogonal polynomials', `<div class="calc">⟨f,g⟩ = ∫₋₁¹ f g dx: {1, x, x²} → {${P.polys.map(W.polyStr).join(', ')}}</div>`]
        ],
        result: `<p>Q has columns e₁, e₂, e₃ and A = QR. The best-fit line is <b>y = ${L.cn[0]} + ${L.cn[1]}x</b> with residual sum of squares ${r(L.sse)}. On [−1, 1] the orthogonalised monomials are the (unscaled) Legendre polynomials.</p>`,
        interpret: 'Every step is the same move — subtract the part already explained by earlier directions.',
        tryit: ['Project b = (2, 3) onto a = (1, 1).', '<div class="calc">(5/2)(1, 1) = <span class="hl">(2.5, 2.5)</span>, residual (−0.5, 0.5) ⊥ a</div>']
      };
    },
    H: {
      tables: [
        { title: 'Inner products in practice', head: ['Space', '⟨u, v⟩', 'Orthogonal basis'], rows: [['ℝⁿ', 'Σ uᵢvᵢ', 'Standard basis'], ['ℝⁿ weighted', 'Σ wᵢuᵢvᵢ', 'Depends on w'], ['C[−1,1]', '∫ f g dx', 'Legendre polynomials'], ['C[−π,π]', '∫ f g dx', '1, cos kx, sin kx (Fourier)'], ['[0,∞) with e⁻ˣ', '∫ e⁻ˣ f g dx', 'Laguerre polynomials']] },
        { title: 'Solving least squares', head: ['Method', 'Cost', 'Stability'], rows: [['Normal equations', 'Cheapest', 'Squares the condition number'], ['QR (Householder)', 'Moderate', 'Good — standard choice'], ['SVD', 'Most expensive', 'Best; handles rank deficiency']] }
      ],
      choose: { options: ['Projection', 'Gram–Schmidt', 'Least squares'], questions: [['Closest point on a plane to a given point', [3, 0, 1], [1, 0, 0], 'Projection.'], ['Need an orthonormal basis for a camera frame from two non-perpendicular vectors', [0, 3, 0], [0, 1, 0], 'GS.'], ['Fit a quadratic to 50 noisy measurements', [1, 1, 3], [0, 0, 1], 'Least squares.']] }
    },
    I: {
      adv: [['Orthonormal = easy', 'Coordinates by dot products, Q⁻¹ = Qᵀ.'], ['Best approximation', 'Guaranteed closest point.'], ['Stable algorithms', 'QR beats normal equations.'], ['Works for functions', 'Fourier, Legendre.']],
      dis: [['Classical GS unstable', 'Loss of orthogonality.'], ['Normal equations', 'Condition number squared.'], ['Outliers', 'Squares amplify large errors.']],
      lim: [['Needs an inner product', 'Choice matters.'], ['Linear in parameters', 'Least squares fits linear models.'], ['Dependent inputs', 'Produce zero vectors.']],
      apps: [['Regression', ''], ['Signal compression', ''], ['Graphics frames', ''], ['GPS', '']]
    },
    J: {
      defs: [['Orthonormal', `Unit vectors with ${kw('⟨eᵢ, eⱼ⟩ = 0')} for i ≠ j.`], ['Projection', `p ∈ W with ${kw('b − p ⊥ W')}.`], ['Normal equations', `${kw('AᵀA x̂ = Aᵀb')}.`]],
      two: [['Why is the projection the best approximation?', `<p>Pythagoras: ‖b − w‖² = ‖b − p‖² + ‖p − w‖² ≥ ‖b − p‖² since ${kw('b − p ⊥ p − w')}.</p>`], ['What if uₖ = 0 in Gram–Schmidt?', `<p>vₖ was ${kw('dependent')} on earlier vectors.</p>`], ['Inverse of an orthogonal matrix?', `<p>${kw('Qᵀ')}.</p>`]],
      five: [['Apply Gram–Schmidt to three vectors in ℝ³ and give QR.', '<p>Section G.</p>'], ['Fit y = a + bx by least squares to given data.', '<p>Normal equations; residual check.</p>']],
      ten: [['Prove the best-approximation theorem and use it to find the closest polynomial of degree ≤ 1 to x² on [−1, 1].', '<p>Project onto span{1, x} with Legendre basis: ⟨x²,1⟩/⟨1,1⟩ = 1/3, ⟨x², x⟩ = 0 → p = 1/3.</p>']],
      numerical: [['Angle between (1, 0) and (1, 1)?', '<div class="calc">cos θ = 1/√2 → <span class="hl">45°</span></div>'], ['proj of (3, 4) onto (1, 0)?', '<div class="calc"><span class="hl">(3, 0)</span></div>']],
      marks: '<ul class="mb-0"><li>Projections: 3.</li><li>Orthogonality checks: 2.</li><li>Normalisation: 2.</li><li>Interpretation: 3.</li></ul>',
      keywords: ['inner product', 'norm', 'orthogonal', 'orthonormal', 'projection', 'Gram–Schmidt', 'QR', 'least squares', 'normal equations', 'residual']
    },
    K: [
      { t: 'num', q: '⟨(1, 2, 3), (4, −1, 0)⟩ = ?', a: 2, tol: 0, why: '4 − 2 + 0.' },
      { t: 'num', q: '‖(2, 3, 6)‖ = ?', a: 7, tol: 0, why: '√49.' },
      { t: 'mcq', q: 'In Gram–Schmidt, u₂ = v₂ − …', o: ['proj_{v₂} u₁', '(v₂·u₁ / u₁·u₁) u₁', 'u₁', '‖v₂‖ u₁'], a: 1, why: 'Remove v₂’s component along u₁.', no: ['Wrong way round.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: orthogonal non-zero vectors are linearly independent.', a: true, why: 'Dot with each.' },
      { t: 'mcq', q: 'In least squares the residual b − Ax̂ is…', o: ['Zero', 'Orthogonal to the column space of A', 'Parallel to b', 'In the null space of A'], a: 1, why: 'Normal equations.', no: ['Only if consistent.', null, 'No.', 'No.'] },
      { t: 'num', q: 'Project (4, 2) onto (1, 1): first coordinate?', a: 3, tol: 0, why: '(6/2)(1,1).' },
      { t: 'scn', q: 'A Gram–Schmidt run gives u₃ ≈ (0, 0, 0). What does it mean?', o: ['A bug', 'v₃ lies in span{v₁, v₂}', 'v₃ is orthogonal to v₁', 'The inner product is wrong'], a: 1, why: 'Dependent.', no: ['Not necessarily.', null, 'Then u₃ = v₃.', 'No.'] },
      { t: 'fill', q: 'A matrix with orthonormal columns satisfies QᵀQ = ____.', a: ['I', 'identity'], why: 'Identity.' },
      { t: 'order', q: 'Order one Gram–Schmidt step for vₖ.', o: ['Compute ⟨vₖ, eⱼ⟩ for earlier eⱼ', 'Subtract Σ⟨vₖ, eⱼ⟩eⱼ', 'Compute ‖uₖ‖', 'Divide to get eₖ'], why: 'Step.' },
      { t: 'match', q: 'Match.', o: [['Q', 'Orthonormal columns'], ['R', 'Upper triangular'], ['AᵀAx = Aᵀb', 'Normal equations'], ['Legendre', 'Orthogonal on [−1, 1]']], why: 'Terms.' },
      { t: 'num', q: 'Least-squares slope for (0, 0), (1, 1), (2, 1)?', a: 0.5, tol: 0.001, why: 'x̄=1, ȳ=2/3; Sxy=1, Sxx=2.' }
    ],
    L: { scenario: 'An intern fits a line by solving the 5 equations c₀ + c₁xᵢ = yᵢ with “the inverse” and gets an error: the matrix isn’t square.', model: '<p>“Five equations, two unknowns — the system is <b>overdetermined</b> and the points aren’t collinear, so there is <b>no exact solution</b>. Least squares finds the closest achievable predictions: the <b>projection</b> of y onto the column space of A. Solve the <b>normal equations</b> AᵀA c = Aᵀy (2×2, invertible), or better use <b>QR</b>: R c = Qᵀy. Here that gives y = 1.3 + 0.9x, with residuals perpendicular to both columns.”</p>', checklist: ['Overdetermined', 'No exact solution', 'Projection', 'Normal equations', 'QR']},
    M: {
      myths: [['Orthogonal means independent and vice versa.', 'Independent vectors need not be orthogonal.', ''], ['Least squares passes through the points.', 'It minimises squared residuals.', ''], ['Gram–Schmidt order doesn’t matter.', 'Different order → different basis.', ''], ['Dot product is the only inner product.', 'Weighted and integral ones too.', ''], ['Normal equations are always fine.', 'Ill-conditioned; prefer QR.', '']],
      sheet: { def: 'Inner product → norms/angles; projection = best approximation; GS → orthonormal basis (QR); least squares = projection onto col(A).', flow: 'v₁ → e₁ → subtract projections → normalise → Q, R → solve Rx = Qᵀb', points: ['proj = (a·b/a·a)a.', 'Residual ⊥ subspace.', 'QᵀQ = I.', 'AᵀAx = Aᵀb.', 'Legendre on [−1,1].'], keywords: ['inner product', 'projection', 'Gram–Schmidt', 'QR', 'least squares'], formula: 'uₖ = vₖ − Σ⟨vₖ,eⱼ⟩eⱼ' }
    }
  });
})();
