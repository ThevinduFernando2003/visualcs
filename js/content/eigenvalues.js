/* VisualCS content — Eigenvalues and eigenvectors: characteristic polynomial, eigenspaces, algebraic and geometric multiplicity, diagonalisation, powers, power iteration, Markov chains, spectral theorem and quadratic forms (sections A–M). Simulation: js/viz/eigenvalues.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const LA = VCS.la;
  const PRESETS = {
    sym: { name: 'Symmetric [[2,1],[1,2]]', M: [[2, 1], [1, 2]] },
    gen: { name: 'General [[4,1],[2,3]]', M: [[4, 1], [2, 3]] },
    markov: { name: 'Markov [[0.9,0.2],[0.1,0.8]]', M: [[0.9, 0.2], [0.1, 0.8]] },
    shear: { name: 'Defective [[1,1],[0,1]]', M: [[1, 1], [0, 1]] },
    rot: { name: 'Rotation [[0,−1],[1,0]]', M: [[0, -1], [1, 0]] }
  };
  const r6 = v => Math.round(v * 1e6) / 1e6;
  const eig2 = LA.eig2;
  /** A = P D P⁻¹ and A^k = P Dᵏ P⁻¹ for a diagonalisable 2×2 matrix. */
  function diagonalise(M) {
    const E = eig2(M); if (E.complex || !E.diagonalisable) return null;
    const vs = E.vectors.length === 1 ? [E.vectors[0], E.vectors[0]] : E.vectors;
    const P = [[vs[0].v[0], vs[1].v[0]], [vs[0].v[1], vs[1].v[1]]], D = [vs[0].l, vs[1].l];
    const det = P[0][0] * P[1][1] - P[0][1] * P[1][0], Pi = [[P[1][1] / det, -P[0][1] / det], [-P[1][0] / det, P[0][0] / det]];
    const pow = k => LA.mm(LA.mm(P, [[D[0] ** k, 0], [0, D[1] ** k]]), Pi).map(row => row.map(r6));
    return { P, D, Pi, pow };
  }
  /** Power iteration: x_{k+1} = A x_k / ‖A x_k‖, with Rayleigh quotient estimates. */
  function power(M, x0 = [1, 0], n = 12) {
    const out = []; let x = x0.slice();
    for (let k = 0; k <= n; k++) { const Ax = LA.mv(M, x), rq = LA.dot(x, Ax) / LA.dot(x, x); out.push({ k, x: x.map(r6), rq: r6(rq) }); const nn = Math.hypot(...Ax); if (nn < 1e-12) break; x = Ax.map(v => v / nn); }
    return out;
  }
  /** Markov chain: iterate p_{k+1} = M p_k from p0 and the steady state from the λ = 1 eigenvector. */
  function markov(M, p0 = [0, 1], n = 30) { const seq = [p0]; for (let k = 0; k < n; k++) seq.push(LA.mv(M, seq[k]).map(r6)); const E = eig2(M), v = E.vectors.find(e => Math.abs(e.l - 1) < 1e-9).v, s = v[0] + v[1]; return { seq, steady: v.map(x => r6(x / s)) }; }
  /** Quadratic form xᵀSx = 1 for symmetric S: principal axes from eigenvectors, semi-axes 1/√λ. */
  function quadForm(S) { const E = VCS.la.eigSym(S); return { values: E.values.map(r6), vectors: E.vectors.map(v => v.map(r6)), axes: E.values.map(l => (l > 0 ? r6(1 / Math.sqrt(l)) : null)), type: E.values.every(l => l > 0) ? 'ellipse' : E.values.some(l => l > 0) && E.values.some(l => l < 0) ? 'hyperbola' : 'degenerate / empty' }; }
  const QF = [[5, 2], [2, 2]];
  /** 3×3 multiplicity example: (λ−2)² (λ−3) with a single eigenvector for λ = 2. */
  const DEF3 = [[2, 1, 0], [0, 2, 0], [0, 0, 3]];
  VCS.eig = { PRESETS, eig2, diagonalise, power, markov, quadForm, QF, DEF3, r6 };

  VCS.defineTopic('eigenvalues', {
    tagline: 'Most vectors get turned by a matrix. <b>Eigenvectors</b> are the special directions that are only stretched: Av = λv, with stretch factor the <b>eigenvalue</b> λ. Find them from det(A − λI) = 0. With a full set of eigenvectors, A = PDP⁻¹ — in the eigenbasis the matrix is just scaling, so powers, long-run behaviour and quadratic forms become easy.',
    A: {
      what: 'For a square matrix A, λ is an eigenvalue and v ≠ 0 an eigenvector if Av = λv. Eigenvalues are the roots of the characteristic polynomial det(λI − A); for each, the eigenspace is the null space of A − λI. The algebraic multiplicity is λ’s multiplicity as a root, the geometric multiplicity is the dimension of its eigenspace (1 ≤ geo ≤ alg). A is diagonalisable (A = PDP⁻¹, P’s columns eigenvectors, D diagonal) iff geo = alg for every eigenvalue — guaranteed if the eigenvalues are distinct, or if A is real symmetric (spectral theorem: A = QΛQᵀ with orthonormal Q). Then Aᵏ = PDᵏP⁻¹.',
      why: 'Eigenvalues reveal what a linear system does in the long run: growth or decay rates, stability, vibration frequencies, steady states of Markov chains (PageRank), principal axes of ellipses and of data (PCA), and the modes of differential equations.',
      problem: 'Find eigenvalues and eigenvectors, decide diagonalisability, and use the eigenbasis to compute powers, steady states and principal axes.',
      where: 'Google PageRank, Markov models, vibration and bridge modes, quantum mechanics, stability of control systems, population models (Leslie matrices), PCA and spectral clustering, image compression.',
      happens: 'Form det(λI − A) → solve for λ → for each λ row-reduce A − λI to get eigenvectors → compare multiplicities → build P and D → compute Aᵏ = PDᵏP⁻¹, or iterate x ← Ax to find the dominant eigenvector numerically.',
      model: '<b>Kneading dough:</b> roll a ball of dough and most raisins move sideways as well as outward — but raisins lying exactly along the rolling direction only move further out along the same line (stretched by λ), and those across it stay on their line too. Those two lines are the eigenvectors.',
      outcomes: ['Compute the characteristic polynomial and eigenvalues.', 'Find eigenvectors as null spaces of A − λI.', 'Compare algebraic and geometric multiplicity.', 'Diagonalise and compute Aᵏ.', 'Run power iteration for the dominant eigenvalue.', 'Use the spectral theorem for quadratic forms and Markov steady states.']
    },
    B: {
      title: 'Where will the bikes end up?',
      story: 'A bike-share scheme has two stations, Hill and Harbour. Each day 10% of bikes at Hill are ridden down to Harbour, and 20% of Harbour’s bikes are ridden up to Hill. The daily update is p ← Mp with M = [[0.9, 0.2], [0.1, 0.8]]. Start with every bike at Harbour and iterate: the split creeps towards 2/3 at Hill, 1/3 at Harbour and stays there. Why? M has eigenvalue 1 with eigenvector (2, 1) — that mix is unchanged by a day — and eigenvalue 0.7: any other component shrinks by 30% each day. The operator plans rebalancing trucks from these two numbers alone.',
      life: [['🥖', 'Dough stretched along one line', 'Eigenvector.'], ['📏', 'How much it stretches', 'Eigenvalue.'], ['🚲', 'Bike split that doesn’t change', 'λ = 1 steady state.'], ['🔔', 'A bell’s pure tones', 'Vibration modes.'], ['🔁', 'Doing the same step many times', 'Powers Aᵏ.']],
      tech: [['Av = λv', 'Definition', ''], ['det(λI − A) = 0', 'Characteristic eq.', ''], ['PDP⁻¹', 'Diagonalisation', ''], ['QΛQᵀ', 'Spectral theorem', ''], ['x ← Ax/‖Ax‖', 'Power iteration', '']],
      map: [['Daily ride pattern', 'M', ''], ['Stable split', 'λ = 1 eigenvector', ''], ['Decay of imbalance', 'λ = 0.7', ''], ['Iterating days', 'Mᵏ', '']],
      reality: 'Large matrices are not solved via the characteristic polynomial; libraries use the QR algorithm or Lanczos/Arnoldi iterations. Power iteration is how PageRank was first computed.'
    },
    C: {
      intro: 'From matrix to eigen-decomposition.',
      math: `<div class="formula">Av = λv &nbsp;&nbsp; det(λI − A) = 0 &nbsp;&nbsp; 2×2: λ² − (tr A)λ + det A = 0 &nbsp;&nbsp; Σλ = tr A, Πλ = det A</div>
        <div class="formula" style="font-size:1rem">1 ≤ geo(λ) ≤ alg(λ) &nbsp;&nbsp; A = PDP⁻¹ ⇔ geo = alg ∀λ &nbsp;&nbsp; Aᵏ = PDᵏP⁻¹ &nbsp;&nbsp; A = Aᵀ ⇒ A = QΛQᵀ</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Finding an eigen-decomposition', desc: 'The characteristic polynomial gives the eigenvalues; each eigenvalue’s null space gives its eigenvectors. Comparing algebraic and geometric multiplicity decides whether A is diagonalisable. If so, A = PDP⁻¹ and powers are easy; if not, the Jordan form is needed.',
        nodes: [['a', 20, 80, 120, 60, 'A', 'n × n', 'slate'], ['cp', 175, 80, 180, 60, 'det(λI − A)', 'roots λᵢ (alg)', 'blue'], ['ns', 390, 80, 180, 60, 'null(A − λᵢI)', 'eigenvectors (geo)', 'purple'], ['ch', 605, 80, 150, 60, 'geo = alg?', 'for every λ', 'amber'], ['dg', 790, 20, 280, 56, 'A = PDP⁻¹', 'Aᵏ = PDᵏP⁻¹', 'green'], ['jo', 790, 140, 280, 56, 'Not diagonalisable', '→ Jordan form', 'red']],
        edges: [['a', 'cp', ''], ['cp', 'ns', ''], ['ns', 'ch', ''], ['ch', 'dg', 'yes'], ['ch', 'jo', 'no']]
      },
      legend: [['green', 'Diagonalisable'], ['red', 'Defective']]
    },
    D: {
      intro: 'Pick a matrix. A ring of unit vectors x and their images Ax shows that most directions turn — except the eigen-directions (move the angle slider to test one vector). Then: the characteristic polynomial and its roots, the eigenvectors, the diagonalisation with multiplicities, power iteration converging to the dominant eigenvector, and an application — a Markov steady state, powers Aᵏ, or the principal axes of a quadratic form.',
      whatif: 'Try the defective shear: λ = 1 twice but only one eigenvector — no eigenbasis. Try the rotation: no real eigenvector at all (complex λ = ±i), and power iteration never settles. Try Markov: every start converges to the λ = 1 eigenvector.',
      reality: 'Eigenvalues come from the 2×2 formula λ = (tr ± √(tr² − 4 det))/2; eigenvectors from exact null spaces of A − λI; power iteration and the Markov chain are iterated numerically.'
    },
    E: [
      ['Directions under A', 'Apply A to unit vectors; most turn, eigenvectors don’t.', 'What we look for.', 'You', 'A', 'Picture', 'Polynomial.'],
      ['Characteristic polynomial', 'det(λI − A) = 0 → eigenvalues.', 'Find the stretch factors.', 'Algebra', 'A', 'λᵢ', 'Eigenvectors.'],
      ['Eigenvectors', 'Null space of A − λI for each λ.', 'Find the directions.', 'RREF', 'λᵢ', 'Eigenspaces', 'Diagonalise.'],
      ['Diagonalise', 'P = eigenvectors, D = eigenvalues; check multiplicities.', 'Eigenbasis view.', 'You', 'Eigenpairs', 'PDP⁻¹', 'Iterate.'],
      ['Power iteration', 'x ← Ax/‖Ax‖ converges to the dominant eigenvector.', 'Numerical method.', 'Algorithm', 'x₀', 'λ₁, v₁', 'Apply.'],
      ['Apply', 'Aᵏ, Markov steady state, quadratic-form axes.', 'Use the eigenbasis.', 'You', 'P, D', 'Answers', 'ODEs, PCA.']
    ],
    F: [
      { term: 'Eigenvalue and eigenvector', alias: ['eigenvalue', 'eigenvector', 'eigenpair', 'eigen', 'characteristic value', 'av = lambda v'], def: 'v ≠ 0 with Av = λv; λ is the eigenvalue.', purpose: 'Directions a map only scales.', how: 'Solve det(λI − A) = 0, then (A − λI)v = 0.', example: '[[2,1],[1,2]]: λ = 3 with (1,1), λ = 1 with (1,−1).', related: 'Diagonalisation', deep: '<p>Eigenvectors for distinct eigenvalues are linearly independent.</p>' },
      { term: 'Characteristic polynomial', alias: ['characteristic polynomial', 'characteristic equation', 'det(a - lambda i)', 'trace', 'determinant and eigenvalues'], def: 'p(λ) = det(λI − A), degree n; its roots are the eigenvalues. For 2×2: λ² − (tr A)λ + det A.', purpose: 'Find eigenvalues.', how: 'Expand the determinant.', example: '[[4,1],[2,3]]: λ² − 7λ + 10 → 5, 2.', related: 'Eigenvalue', deep: '<p>Sum of eigenvalues = trace; product = determinant. Similar matrices share p(λ).</p>' },
      { term: 'Algebraic and geometric multiplicity', alias: ['algebraic multiplicity', 'geometric multiplicity', 'eigenspace', 'defective matrix', 'repeated eigenvalue'], def: 'alg(λ) = multiplicity as a root of p; geo(λ) = dim null(A − λI); 1 ≤ geo ≤ alg.', purpose: 'Decide diagonalisability.', how: 'Factor p; row-reduce A − λI.', example: '[[1,1],[0,1]]: alg 2, geo 1 → defective.', related: 'Jordan form', deep: '<p>Minimal multiplicity (power in the minimal polynomial) is the size of the largest Jordan block.</p>' },
      { term: 'Diagonalisation', alias: ['diagonalisation', 'diagonalization', 'diagonalisable', 'diagonalizable', 'pdp inverse', 'eigen decomposition', 'matrix powers'], def: 'A = PDP⁻¹ with eigenvectors as P’s columns and eigenvalues on D’s diagonal; possible iff there are n independent eigenvectors.', purpose: 'Powers, exponentials, decoupling.', how: 'Aᵏ = PDᵏP⁻¹.', example: '[[4,1],[2,3]]ᵏ = P diag(5ᵏ, 2ᵏ) P⁻¹.', related: 'Spectral theorem', deep: '<p>Diagonalisation is a change to the eigenbasis, where the map is pure scaling.</p>' },
      { term: 'Power iteration', alias: ['power iteration', 'power method', 'dominant eigenvalue', 'rayleigh quotient', 'pagerank'], def: 'Repeatedly multiply and normalise; converges to the eigenvector of the largest |λ| at rate |λ₂/λ₁|.', purpose: 'Largest eigenpair of huge matrices.', how: 'x ← Ax/‖Ax‖; λ ≈ xᵀAx.', example: 'PageRank: dominant eigenvector of the web’s link matrix.', related: 'Markov chains', deep: '<p>Fails to converge when two eigenvalues share the largest modulus (e.g. a rotation).</p>' },
      { term: 'Spectral theorem and quadratic forms', alias: ['spectral theorem', 'symmetric matrix', 'orthogonal diagonalisation', 'quadratic form', 'principal axes', 'positive definite', 'conic section'], def: 'A real symmetric matrix has real eigenvalues and orthonormal eigenvectors: A = QΛQᵀ. Then xᵀAx = Σλᵢyᵢ² in the eigen-coordinates y = Qᵀx.', purpose: 'Classify and draw conics/quadrics; positive definiteness.', how: 'Eigen-decompose the symmetric matrix of the form.', example: '5x² + 4xy + 2y² = 1: λ = 6, 1 → ellipse with semi-axes 1/√6, 1.', related: 'PCA', deep: '<p>All λ > 0 ⇔ positive definite ⇔ the form is a bowl.</p>' }
    ],
    G: function () {
      const E = VCS.eig, A = PRESETS.gen.M, e = E.eig2(A), D = E.diagonalise(A), mk = E.markov(PRESETS.markov.M), q = E.quadForm(E.QF), r = v => E.r6(v);
      return {
        intro: 'Eigen-decompose A = [[4, 1], [2, 3]], compute A³, then find the bike-share steady state and the axes of 5x² + 4xy + 2y² = 1.',
        steps: [
          ['Characteristic polynomial', `<div class="calc">λ² − (tr)λ + det = λ² − ${e.tr}λ + ${e.det} = (λ − 5)(λ − 2) → <span class="hl">λ = ${e.values.join(', ')}</span></div>`],
          ['Eigenvectors', `<div class="calc">λ = 5: A − 5I = [[−1, 1], [2, −2]] → v = (1, 1)\nλ = 2: A − 2I = [[2, 1], [2, 1]] → v = (1, −2)</div>`],
          ['Diagonalise', `<div class="calc">P = [[1, 1], [1, −2]], D = diag(5, 2), A = PDP⁻¹ (distinct eigenvalues → diagonalisable)</div>`],
          ['Power', `<div class="calc">A³ = P diag(125, 8) P⁻¹ = <span class="hl">[[${D.pow(3)[0].join(', ')}], [${D.pow(3)[1].join(', ')}]]</span></div>`],
          ['Markov steady state', `<div class="calc">M = [[0.9, 0.2], [0.1, 0.8]]: λ = 1 eigenvector ∝ (2, 1) → <span class="hl">(${mk.steady.map(v => r(v)).join(', ')})</span>; other λ = 0.7 decays</div>`],
          ['Quadratic form', `<div class="calc">S = [[5, 2], [2, 2]]: λ = ${q.values.join(', ')} → ${q.type}, semi-axes ${q.axes.join(', ')} along (${q.vectors[0].join(', ')}) and (${q.vectors[1].join(', ')})</div>`]
        ],
        result: '<p>A = P diag(5, 2) P⁻¹ and A³ follows without multiplying three times; the bikes settle at <b>2/3 : 1/3</b>; the quadratic form is an <b>ellipse</b> with axes along the eigenvectors.</p>',
        interpret: 'In the eigenbasis everything decouples: each coordinate is multiplied by its own λ every step.',
        tryit: ['Eigenvalues of [[3, 0], [0, −1]]?', '<div class="calc">diagonal → <span class="hl">3 and −1</span>, eigenvectors e₁, e₂</div>']
      };
    },
    H: {
      tables: [
        { title: 'What the eigenvalues of a 2×2 tell you', head: ['Eigenvalues', 'Geometry', 'Aᵏx as k → ∞'], rows: [['Real, |λ| < 1', 'Contraction', '→ 0'], ['λ₁ = 1, |λ₂| < 1', 'Projection onto steady state', '→ steady state'], ['Real, |λ₁| > 1', 'Stretch along v₁', 'Grows along v₁'], ['Complex, |λ| = 1', 'Rotation', 'Circles forever'], ['Repeated, 1 eigenvector', 'Shear-like', 'Polynomial growth × λᵏ']] },
        { title: 'Special matrices', head: ['Matrix', 'Eigenvalues', 'Eigenvectors'], rows: [['Symmetric', 'Real', 'Orthonormal basis'], ['Orthogonal (rotation)', '|λ| = 1', 'Complex in general'], ['Triangular', 'Diagonal entries', 'Back-substitute'], ['Stochastic (Markov)', 'λ = 1 is largest', 'Steady state ≥ 0'], ['Projection', '0 and 1', 'Image and kernel']] }
      ],
      choose: { options: ['Diagonalise', 'Power iteration', 'Spectral theorem'], questions: [['Find only the largest eigenvalue of a 10⁶ × 10⁶ sparse matrix', [0, 3, 0], [0, 1, 0], 'Power method.'], ['Compute A¹⁰⁰ for a 3×3 with distinct eigenvalues', [3, 1, 0], [1, 0, 0], 'PDᵏP⁻¹.'], ['Identify the conic 3x² + 2xy + 3y² = 4', [1, 0, 3], [0, 0, 1], 'Symmetric.']] }
    },
    I: {
      adv: [['Decoupling', 'Each mode evolves on its own.'], ['Long-run behaviour', 'Read off from λ.'], ['Compression', 'Few dominant eigenvectors.'], ['Geometry', 'Principal axes.']],
      dis: [['Not always diagonalisable', 'Defective matrices.'], ['Complex values', 'Real matrices can have complex λ.'], ['Sensitivity', 'Non-symmetric eigenvalues can be ill-conditioned.']],
      lim: [['Polynomial roots', 'No formula beyond degree 4.'], ['Square matrices only', 'Use SVD otherwise.'], ['Power method', 'Slow if |λ₂/λ₁| ≈ 1.']],
      apps: [['PageRank', ''], ['Vibration modes', ''], ['PCA', ''], ['Stability analysis', '']]
    },
    J: {
      defs: [['Eigenvector', `Non-zero v with ${kw('Av = λv')}.`], ['Geometric multiplicity', `${kw('dim null(A − λI)')}.`], ['Diagonalisable', `${kw('n independent eigenvectors')}.`]],
      two: [['Sum and product of eigenvalues?', `<p>${kw('Trace')} and ${kw('determinant')}.</p>`], ['Why are symmetric matrices always diagonalisable?', `<p>${kw('Spectral theorem')}: real λ, orthonormal eigenvectors.</p>`], ['When does power iteration fail?', `<p>Two eigenvalues of ${kw('equal largest modulus')}.</p>`]],
      five: [['Diagonalise a 2×2 matrix and compute A¹⁰.', '<p>Section G.</p>'], ['Show [[1,1],[0,1]] is not diagonalisable.', '<p>λ = 1 (alg 2); A − I = [[0,1],[0,0]] has nullity 1.</p>']],
      ten: [['Identify the surface 2x² + 12xy + y² − 4xz − 8yz − 3z² = 0 using the spectral theorem.', '<p>Write as xᵀSx, find eigenvalues of S, rotate to principal axes, read signs (cone/hyperboloid).</p>']],
      numerical: [['Eigenvalues of [[2, 3], [0, 5]]?', '<div class="calc">triangular → <span class="hl">2, 5</span></div>'], ['tr = 6, det = 8 for a 2×2. Eigenvalues?', '<div class="calc">λ² − 6λ + 8 → <span class="hl">4, 2</span></div>']],
      marks: '<ul class="mb-0"><li>Polynomial: 2.</li><li>Eigenvectors: 3.</li><li>Diagonalisation: 3.</li><li>Application: 2.</li></ul>',
      keywords: ['eigenvalue', 'eigenvector', 'characteristic polynomial', 'multiplicity', 'diagonalisation', 'PDP⁻¹', 'power iteration', 'spectral theorem', 'quadratic form', 'steady state']
    },
    K: [
      { t: 'num', q: 'Larger eigenvalue of [[4, 1], [2, 3]]?', a: 5, tol: 0, why: 'λ² − 7λ + 10.' },
      { t: 'tf', q: 'True or false: eigenvectors for distinct eigenvalues are linearly independent.', a: true, why: 'Standard theorem.' },
      { t: 'mcq', q: '[[1, 1], [0, 1]] is…', o: ['Diagonalisable with λ = 1', 'Defective: alg 2, geo 1', 'Has complex eigenvalues', 'Singular'], a: 1, why: 'One eigenvector.', no: ['No eigenbasis.', null, 'Real λ = 1.', 'det 1.'] },
      { t: 'num', q: 'A 3×3 matrix has eigenvalues 2, 3, 4. det A = ?', a: 24, tol: 0, why: 'Product.' },
      { t: 'num', q: 'Trace of a 2×2 with eigenvalues 7 and −2?', a: 5, tol: 0, why: 'Sum.' },
      { t: 'mcq', q: 'Real symmetric matrices always have…', o: ['Complex eigenvalues', 'Real eigenvalues and orthogonal eigenvectors', 'Only zero eigenvalues', 'Defective eigenspaces'], a: 1, why: 'Spectral theorem.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'scn', q: 'Power iteration on a 2-D rotation matrix keeps cycling. Why?', o: ['Bug in normalisation', 'Its eigenvalues are complex with equal modulus — no dominant real eigenvector', 'The matrix is singular', 'Start vector was an eigenvector'], a: 1, why: 'No dominance.', no: ['No.', null, 'det 1.', 'Rotation has none.'] },
      { t: 'fill', q: 'A = PDP⁻¹ ⇒ A⁵ = P D⁵ ____.', a: ['P⁻¹', 'P^-1', 'Pinverse', 'P inverse'], why: 'Telescoping.' },
      { t: 'order', q: 'Order to diagonalise A.', o: ['Solve det(λI − A) = 0', 'For each λ, find null(A − λI)', 'Check geo = alg for every λ', 'Form P and D'], why: 'Procedure.' },
      { t: 'match', q: 'Match matrix type to eigenvalues.', o: [['Triangular', 'Diagonal entries'], ['Projection', '0 and 1'], ['Markov (stochastic)', 'Includes 1'], ['Rotation by 90°', '±i']], why: 'Special matrices.' },
      { t: 'num', q: 'Markov M = [[0.9, 0.2], [0.1, 0.8]]: long-run share at state 1 (as a decimal, 3 dp)?', a: 0.667, tol: 0.001, why: '2/3.' }
    ],
    L: { scenario: 'An operations manager asks why the bike-share split always ends up near two-thirds at Hill no matter how the trucks restock in the morning.', model: '<p>“The daily movement matrix has <b>eigenvalue 1</b> with eigenvector (2, 1): a 2 : 1 split is <b>unchanged</b> by a day of riding. Its other eigenvalue is <b>0.7</b>, so any deviation from that split shrinks by 30% per day — after a week only 0.7⁷ ≈ 8% of it remains. Restocking only resets the start; the <b>dominant eigenvector</b> decides where it goes. To change the long-run split, the riding pattern (the matrix) has to change.”</p>', checklist: ['λ = 1 eigenvector', 'Steady state', 'Decay rate 0.7', 'Start doesn’t matter', 'Change the matrix'] },
    M: {
      myths: [['Every matrix is diagonalisable.', 'Defective ones are not.', ''], ['Real matrices have real eigenvalues.', 'Rotations don’t.', ''], ['Eigenvectors are unique.', 'Any non-zero multiple works.', ''], ['Repeated eigenvalue ⇒ defective.', 'Identity has λ = 1 repeated with a full eigenbasis.', ''], ['λ = 0 is not allowed.', 'It means A is singular; v ≠ 0 is what’s required.', '']],
      sheet: { def: 'Av = λv; λ from det(λI − A) = 0; v from null(A − λI); diagonalisable iff geo = alg.', flow: 'p(λ) → λᵢ → eigenspaces → multiplicities → PDP⁻¹ → Aᵏ / steady state / axes', points: ['Σλ = tr, Πλ = det.', 'Distinct λ ⇒ diagonalisable.', 'Symmetric ⇒ QΛQᵀ.', 'Power iteration → dominant.', 'Markov λ = 1.'], keywords: ['eigenvalue', 'eigenvector', 'multiplicity', 'diagonalise', 'spectral'], formula: 'Aᵏ = PDᵏP⁻¹' }
    }
  });
})();
