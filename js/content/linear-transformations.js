/* VisualCS content — Linear transformations: linearity, the matrix of a map, determinant as area scale, kernel and image, rank–nullity, composition, and the matrix in another basis (sections A–M). Simulation: js/viz/linear-transformations.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const LA = VCS.la;
  const r3 = v => Math.round(v * 1000) / 1000;
  const c30 = r3(Math.cos(Math.PI / 6)), s30 = 0.5;
  const PRESETS = {
    shear: { name: 'Shear', M: [[1, 1], [0, 1]] },
    rotate: { name: 'Rotate 30°', M: [[c30, -s30], [s30, c30]] },
    stretch: { name: 'Stretch', M: [[2, 0], [0, 0.5]] },
    reflect: { name: 'Reflect in y = x', M: [[0, 1], [1, 0]] },
    project: { name: 'Project onto x-axis', M: [[1, 0], [0, 0]] },
    rank1: { name: 'Rank 1: [[1, 2], [2, 4]]', M: [[1, 2], [2, 4]] }
  };
  const BASIS = [[1, 1], [-1, 1]];
  /** Everything about a 2×2 map: determinant, rank, kernel and image bases, rank–nullity. */
  function analyse(M) {
    const det = M[0][0] * M[1][1] - M[0][1] * M[1][0], R = LA.rref(M), rank = R.rank;
    const ker = LA.nullspace(M).map(v => v.map(LA.val)), img = R.pivots.map(c => M.map(r => r[c]));
    return { det: r3(det), rank, nullity: 2 - rank, ker, img, invertible: Math.abs(det) > 1e-12, orient: det > 1e-12 ? 'kept' : det < -1e-12 ? 'flipped' : 'collapsed' };
  }
  /** Matrix of the same map in basis B (columns b1, b2): [T]_B = P⁻¹ A P. */
  function inBasis(M, B = BASIS) {
    const P = [[B[0][0], B[1][0]], [B[0][1], B[1][1]]], d = P[0][0] * P[1][1] - P[0][1] * P[1][0], Pi = [[P[1][1] / d, -P[0][1] / d], [-P[1][0] / d, P[0][0] / d]];
    return { P, Pi, T: LA.mm(Pi, LA.mm(M, P)).map(r => r.map(r3)) };
  }
  /** Linearity check on sample vectors; a translation fails it. */
  function linear(f, u = [1, 2], v = [3, -1], c = 2) {
    const add = (a, b) => a.map((x, i) => x + b[i]), eq = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
    const zero = f([0, 0]), lhs = f(add(u, v)), rhs = add(f(u), f(v)), sl = f(u.map(x => x * c)), sr = f(u).map(x => x * c);
    return { zero, additive: eq(lhs, rhs), homogeneous: eq(sl, sr), lhs, rhs, sl, sr, linear: eq(zero, [0, 0]) && eq(lhs, rhs) && eq(sl, sr) };
  }
  const apply = (M, v) => LA.mv(M, v).map(r3);
  VCS.lmap = { PRESETS, BASIS, analyse, inBasis, linear, apply, r3 };

  VCS.defineTopic('linear-transformations', {
    tagline: 'A <b>linear map</b> keeps straight lines straight, parallel lines parallel and the origin fixed — so it is completely decided by where it sends the basis vectors. Those images are the <b>columns of its matrix</b>. The <b>determinant</b> is how much it scales area; the <b>kernel</b> is what it crushes to 0; the <b>image</b> is what it can reach; and <b>rank + nullity = dimension</b>.',
    A: {
      what: 'T : V → W is linear if T(u + v) = T(u) + T(v) and T(cu) = cT(u). Choosing bases, T is multiplication by a matrix A whose j-th column is T(bⱼ). The kernel ker T = {v : T(v) = 0} and image im T = {T(v)} are subspaces; dim ker + dim im = dim V (rank–nullity). Composition S∘T corresponds to the product BA. For a square matrix, det A is the signed factor by which areas (volumes) scale: 0 means T collapses space and is not invertible. In another basis with change-of-basis matrix P, the same map has matrix P⁻¹AP — a similar matrix.',
      why: 'Every 2-D and 3-D graphics transform, every layer of a neural network before its activation, every differentiation and integration operator, and every linear system Ax = b is a linear map. Thinking of matrices as maps explains why AB ≠ BA, why singular matrices lose information, and why changing basis can make a problem simple.',
      problem: 'Find the matrix of a linear map, its kernel, image, rank and determinant, and how it behaves under composition and change of basis.',
      where: 'Computer graphics (rotate, scale, shear, project), robotics frames, image warping, neural-network layers, differentiation on polynomials, signal filters, coordinate changes in physics.',
      happens: 'Apply T to each basis vector → write the results as columns → the matrix acts on any vector by combining those columns → area scale = det → kernel = null space of A → image = column space → compose by multiplying → change basis with P⁻¹AP.',
      model: '<b>A stretchy rubber sheet with a grid drawn on it:</b> pin the origin, then pull the two arrows along the axes to new positions. Every grid square follows along as the same parallelogram — knowing where the two arrows went tells you where every point went.',
      outcomes: ['Test whether a map is linear.', 'Build the matrix of a map from the images of basis vectors.', 'Interpret the determinant as area scale and orientation.', 'Find kernel and image and apply rank–nullity.', 'Compose maps as matrix products (order matters).', 'Find the matrix of a map in another basis.']
    },
    B: {
      title: 'Italic text in one matrix',
      story: 'A font renderer needs an italic version of every letter. Rather than redrawing glyphs, it applies a shear: x′ = x + 0.25y, y′ = y. Where do the basis vectors go? (1, 0) stays (1, 0); (0, 1) leans to (0.25, 1). Those two arrows are the columns of the matrix [[1, 0.25], [0, 1]], and the renderer multiplies every outline point by it. The determinant is 1, so letters keep their area. When a designer tries “flatten to a shadow” with [[1, 0], [0, 0]], the determinant is 0: the whole letter collapses onto a line, the vertical direction becomes the kernel, and there is no way to recover the original.',
      life: [['🧻', 'Rubber sheet', 'Linear map.'], ['📐', 'Where the corner arrows land', 'Columns of the matrix.'], ['🔲', 'Area of a stretched tile', '|det|.'], ['🪞', 'Mirror image', 'Negative det.'], ['🫓', 'Squashed flat', 'Kernel, det 0.']],
      tech: [['Matrix columns', 'T(e₁), T(e₂)', ''], ['det', 'Area scale', ''], ['ker', 'Sent to 0', ''], ['im', 'Reachable', ''], ['P⁻¹AP', 'Change of basis', '']],
      map: [['Italic', 'Shear', ''], ['Shadow', 'Projection', ''], ['Turn', 'Rotation', ''], ['Mirror', 'Reflection', '']],
      reality: 'Translations are not linear (they move the origin). Graphics adds a third homogeneous coordinate so translations become 3×3 matrices.'
    },
    C: {
      intro: 'From basis images to the whole map.',
      math: `<div class="formula">T linear: T(u+v) = Tu + Tv, T(cu) = cTu &nbsp;&nbsp; A = [T(e₁) T(e₂) … ] &nbsp;&nbsp; area scale = |det A|</div>
        <div class="formula" style="font-size:1rem">dim ker T + dim im T = dim V &nbsp;&nbsp; (S∘T) ↔ BA &nbsp;&nbsp; [T]_B = P⁻¹AP &nbsp;&nbsp; det(AB) = det A · det B</div>`,
      diagram: {
        w: 1100, h: 220, title: 'A linear map', desc: 'The domain V is mapped into W. The kernel (sent to zero) is a subspace of V; the image is a subspace of W. Rank–nullity ties their dimensions to dim V. Choosing bases turns T into a matrix whose columns are the images of the basis vectors.',
        nodes: [['v', 20, 80, 170, 60, 'Domain V', 'dim n', 'blue'], ['ker', 230, 10, 190, 56, 'Kernel ker T', 'T(v) = 0, dim n − r', 'red'], ['mat', 230, 150, 190, 56, 'Matrix A', 'columns T(bⱼ)', 'purple'], ['t', 470, 80, 150, 60, 'T', 'linear', 'slate'], ['img', 670, 80, 190, 60, 'Image im T', 'column space, dim r', 'green'], ['w', 900, 80, 170, 60, 'Codomain W', 'dim m', 'blue']],
        edges: [['v', 'ker', ''], ['v', 'mat', ''], ['v', 't', ''], ['t', 'img', ''], ['img', 'w', '⊆']]
      },
      legend: [['red', 'Kernel'], ['green', 'Image']]
    },
    D: {
      intro: 'Pick a map. The frames move the grid from the identity to the map (drag the morph slider to blend), show the columns as the images of e₁ and e₂, the unit square becoming a parallelogram of area |det|, the kernel and image, a composition in both orders, and the same map written in the basis {(1, 1), (−1, 1)}.',
      whatif: 'Try “Project onto x-axis” or “Rank 1”: det = 0, the plane collapses onto a line (the image) and a whole line (the kernel) is crushed to the origin. Try “Reflect”: det = −1 and the letter F appears mirror-reversed.',
      reality: 'Each grid point is multiplied by the matrix; kernel and image come from exact row reduction; the change-of-basis matrix is P⁻¹AP computed numerically.'
    },
    E: [
      ['Grid and basis', 'Draw the standard grid, e₁, e₂ and a test shape.', 'Reference picture.', 'You', 'ℝ²', 'Grid', 'Columns.'],
      ['Columns', 'T(e₁) and T(e₂) become the columns of A.', 'They decide everything.', 'You', 'T', 'Matrix', 'Transform.'],
      ['Transform and det', 'Every point moves to A·x; unit square → parallelogram of area |det A|.', 'Area and orientation.', 'Matrix', 'Grid', 'Image grid', 'Kernel.'],
      ['Kernel and image', 'Solve Ax = 0; span of pivot columns.', 'Lost vs reachable.', 'RREF', 'A', 'ker, im, rank–nullity', 'Compose.'],
      ['Composition', 'S∘T has matrix BA; order matters.', 'Chaining transforms.', 'Matrix product', 'A, B', 'BA vs AB', 'Basis.'],
      ['Change of basis', '[T]_B = P⁻¹AP in a new basis.', 'Simplify the matrix.', 'Similarity', 'P', 'Similar matrix', 'Eigenvalues.']
    ],
    F: [
      { term: 'Linear transformation', alias: ['linear transformation', 'linear map', 'linear operator', 'linearity', 'additive', 'homogeneous', 'superposition'], def: 'A map with T(u + v) = T(u) + T(v) and T(cu) = cT(u); in particular T(0) = 0.', purpose: 'Structure-preserving maps between vector spaces.', how: 'Check the two rules (or T(au + bv) = aT(u) + bT(v)).', example: 'Rotation, differentiation d/dx on polynomials; not x ↦ x + (1, 0).', related: 'Matrix of T', deep: '<p>Superposition in physics and signals is linearity.</p>' },
      { term: 'Matrix of a linear map', alias: ['matrix of a linear transformation', 'standard matrix', 'transformation matrix', 'columns', 'matrix representation'], def: 'With bases chosen, column j of A is the coordinate vector of T(bⱼ); then [T(x)] = A[x].', purpose: 'Compute T by multiplication.', how: 'Apply T to each basis vector.', example: 'Rotation by θ: [[cos θ, −sin θ], [sin θ, cos θ]].', related: 'Change of basis', deep: '<p>d/dx on P₂ with basis {1, x, x²}: [[0,1,0],[0,0,2],[0,0,0]].</p>' },
      { term: 'Determinant as area scale', alias: ['determinant', 'det', 'area scale', 'volume scale', 'orientation', 'singular matrix'], def: 'det A is the signed factor by which T scales areas (volumes); negative flips orientation; zero collapses dimension.', purpose: 'Invertibility test and geometric meaning.', how: 'ad − bc for 2×2; elimination in general.', example: 'Shear det 1; stretch (2, 0.5) det 1; projection det 0.', related: 'Invertible', deep: '<p>det(AB) = det A det B; det A⁻¹ = 1/det A.</p>' },
      { term: 'Kernel and image', alias: ['kernel', 'null space', 'image', 'range', 'column space', 'injective', 'surjective', 'one to one', 'onto'], def: 'ker T = {v : T(v) = 0}; im T = {T(v)}. T is one-to-one iff ker T = {0}; onto iff im T = W.', purpose: 'What is lost and what is reachable.', how: 'Null space and column space of A.', example: 'Projection onto x-axis: ker = y-axis, im = x-axis.', related: 'Rank–nullity', deep: '<p>For square A: one-to-one ⇔ onto ⇔ invertible ⇔ det ≠ 0.</p>' },
      { term: 'Rank–nullity theorem', alias: ['rank nullity', 'rank nullity theorem', 'dimension theorem', 'nullity'], def: 'dim ker T + dim im T = dim V.', purpose: 'Counting what is lost vs kept.', how: 'nullity = n − rank.', example: '[[1,2],[2,4]]: rank 1, nullity 1, 1 + 1 = 2.', related: 'Kernel', deep: '<p>A map from ℝ³ to ℝ² must have a non-zero kernel.</p>' },
      { term: 'Composition and change of basis', alias: ['composition', 'matrix multiplication', 'similar matrices', 'similarity', 'change of basis', 'p inverse a p'], def: 'S∘T ↔ BA (apply A first). In basis B with P = [b₁ b₂ …], [T]_B = P⁻¹AP; similar matrices share det, trace, rank and eigenvalues.', purpose: 'Chain maps; choose a nice basis.', how: 'Multiply; conjugate by P.', example: 'Reflection in y = x becomes diag(1, −1) in basis {(1,1), (−1,1)}.', related: 'Eigenvalues', deep: '<p>Diagonalisation is choosing the basis where the map only stretches.</p>' }
    ],
    G: function () {
      const L = VCS.lmap, A = L.PRESETS.rank1.M, a = L.analyse(A), R = L.inBasis(L.PRESETS.reflect.M), lin = L.linear(v => [v[0] + 1, v[1]]);
      return {
        intro: 'T(x, y) = (x + 2y, 2x + 4y). Find its matrix, determinant, kernel, image and check rank–nullity. Then write the reflection in y = x in the basis {(1, 1), (−1, 1)}, and test whether a translation is linear.',
        steps: [
          ['Columns', '<div class="calc">T(1, 0) = (1, 2), T(0, 1) = (2, 4) → A = [[1, 2], [2, 4]]</div>'],
          ['Determinant', `<div class="calc">det = 1·4 − 2·2 = <span class="hl">${a.det}</span> → the plane collapses onto a line</div>`],
          ['Kernel', `<div class="calc">x + 2y = 0 → ker T = span{(${a.ker[0].join(', ')})}, nullity ${a.nullity}</div>`],
          ['Image and rank–nullity', `<div class="calc">im T = span{(${a.img[0].join(', ')})}, rank ${a.rank};  ${a.rank} + ${a.nullity} = 2 = dim ℝ² ✔</div>`],
          ['Change of basis', `<div class="calc">P = [[1, −1], [1, 1]], P⁻¹AP for A = [[0,1],[1,0]] = <span class="hl">[[${R.T[0].join(', ')}], [${R.T[1].join(', ')}]]</span></div>`],
          ['Translation', `<div class="calc">f(x, y) = (x + 1, y): f(0, 0) = (${lin.zero.join(', ')}) ≠ 0 → <span class="hl">not linear</span></div>`]
        ],
        result: '<p>T has rank 1, kernel span{(−2, 1)}, image span{(1, 2)}, det 0. The reflection becomes <b>diag(1, −1)</b> in the new basis: it keeps (1, 1) and flips (−1, 1).</p>',
        interpret: 'A good basis turns a matrix with off-diagonal entries into a diagonal one — this is exactly what eigenvectors will do.',
        tryit: ['Matrix of rotation by 90°?', '<div class="calc">e₁ → (0, 1), e₂ → (−1, 0) → <span class="hl">[[0, −1], [1, 0]]</span>, det 1</div>']
      };
    },
    H: {
      tables: [
        { title: 'Common 2-D maps', head: ['Map', 'Matrix', 'det', 'Kernel'], rows: [['Rotation θ', '[[cos, −sin], [sin, cos]]', '1', '{0}'], ['Shear', '[[1, k], [0, 1]]', '1', '{0}'], ['Stretch', '[[a, 0], [0, b]]', 'ab', '{0} if ab ≠ 0'], ['Reflection', '[[0,1],[1,0]] etc.', '−1', '{0}'], ['Projection on x', '[[1, 0], [0, 0]]', '0', 'y-axis']] },
        { title: 'Invertible matrix theorem (n×n)', head: ['Equivalent statements'], rows: [['A invertible'], ['det A ≠ 0'], ['rank A = n'], ['ker A = {0}'], ['Columns span ℝⁿ'], ['Ax = b has a unique solution for every b']] }
      ],
      choose: { options: ['Invertible', 'Singular', 'Not linear'], questions: [['T(x, y) = (2x − y, x + 3y)', [3, 0, 0], [1, 0, 0], 'det 7.'], ['T(x, y) = (x + y, 2x + 2y)', [0, 3, 0], [0, 1, 0], 'det 0.'], ['T(x, y) = (xy, y)', [0, 0, 3], [0, 0, 1], 'Not linear.']] }
    },
    I: {
      adv: [['Geometric meaning', 'Matrices become motions.'], ['Compact', 'n² numbers define the map.'], ['Composable', 'Products chain transforms.'], ['Basis freedom', 'Choose the simplest view.']],
      dis: [['Order matters', 'AB ≠ BA.'], ['Not for translations', 'Need homogeneous coordinates.'], ['High dimensions', 'Harder to picture.']],
      lim: [['Only linear behaviour', 'Curves need nonlinear maps.'], ['Singular maps lose information', 'Kernel.'], ['Numerical det', 'Small ≠ singular.']],
      apps: [['Graphics', ''], ['Robotics', ''], ['Neural networks', ''], ['Image warping', '']]
    },
    J: {
      defs: [['Linear map', `${kw('T(au + bv) = aT(u) + bT(v)')}.`], ['Kernel', `Vectors with ${kw('T(v) = 0')}.`], ['Rank–nullity', `${kw('dim ker + dim im = dim V')}.`]],
      two: [['Why is translation not linear?', `<p>${kw('T(0) ≠ 0')}.</p>`], ['Meaning of det = −2?', `<p>Areas ×2, ${kw('orientation flipped')}.</p>`], ['Is AB = BA?', `<p>${kw('Not in general')}.</p>`]],
      five: [['Find kernel, image and rank of a 3×3 map.', '<p>Row-reduce; null space; pivot columns; check rank–nullity.</p>'], ['Find the matrix of d/dx on P₂ in basis {1, x, x²}.', '<p>[[0,1,0],[0,0,2],[0,0,0]], rank 2, kernel = constants.</p>']],
      ten: [['Explain similarity: why do P⁻¹AP and A represent the same map, and which properties do they share?', '<p>Change of coordinates; det, trace, rank, eigenvalues, characteristic polynomial.</p>']],
      numerical: [['det [[3, 1], [2, 4]]?', '<div class="calc"><span class="hl">10</span></div>'], ['T: ℝ⁴ → ℝ² onto. dim ker?', '<div class="calc">4 − 2 = <span class="hl">2</span></div>']],
      marks: '<ul class="mb-0"><li>Matrix: 2.</li><li>Kernel/image: 4.</li><li>Rank–nullity: 2.</li><li>Interpretation: 2.</li></ul>',
      keywords: ['linear map', 'matrix', 'columns', 'determinant', 'kernel', 'image', 'rank–nullity', 'composition', 'similar', 'change of basis']
    },
    K: [
      { t: 'mcq', q: 'Which map is linear?', o: ['(x, y) ↦ (x + 1, y)', '(x, y) ↦ (x², y)', '(x, y) ↦ (3x − y, 2y)', '(x, y) ↦ (|x|, y)'], a: 2, why: 'Only the matrix map.', no: ['Moves 0.', 'Not additive.', null, 'Not homogeneous.'] },
      { t: 'num', q: 'det of [[2, 3], [1, 4]]?', a: 5, tol: 0, why: '8 − 3.' },
      { t: 'tf', q: 'True or false: the columns of A are the images of the standard basis vectors.', a: true, why: 'Ae_j = column j.' },
      { t: 'num', q: 'T: ℝ⁵ → ℝ³ has rank 3. Nullity?', a: 2, tol: 0, why: '5 − 3.' },
      { t: 'mcq', q: 'A 2×2 map with det = 0…', o: ['Rotates the plane', 'Collapses the plane onto a line or point', 'Doubles areas', 'Flips orientation'], a: 1, why: 'Area → 0.', no: ['det 1.', null, 'det ±2.', 'det < 0.'] },
      { t: 'scn', q: 'A game applies rotation R then scale S to sprites but writes RS·x in code. Effect?', o: ['Same result', 'Scale happens first, then rotation — different if S is non-uniform', 'Nothing renders', 'Translation added'], a: 1, why: 'Rightmost acts first.', no: ['Not in general.', null, 'No.', 'No.'] },
      { t: 'fill', q: 'dim ker T + dim im T = dim of the ____.', a: ['domain', 'domain space'], why: 'Rank–nullity.' },
      { t: 'order', q: 'Order to find the matrix of T and its kernel.', o: ['Apply T to each basis vector', 'Write results as columns', 'Row-reduce A', 'Read free variables for the kernel'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Shear', 'det 1, kernel {0}'], ['Projection', 'det 0'], ['Reflection', 'det −1'], ['Stretch (2, 3)', 'det 6']], why: 'Maps.' },
      { t: 'tf', q: 'True or false: similar matrices have the same determinant.', a: true, why: 'det(P⁻¹AP) = det A.' },
      { t: 'num', q: 'The unit square is mapped by [[3, 0], [0, 2]]. Area of the image?', a: 6, tol: 0, why: '|det|.' }
    ],
    L: { scenario: 'A teammate’s image-warping code produces a blank line instead of the picture for one particular matrix and asks why.', model: '<p>“That matrix has <b>determinant 0</b>: its columns are parallel, so the map squashes the whole plane onto a <b>line</b> — its <b>image</b> is 1-dimensional and a whole direction (the <b>kernel</b>) is crushed to the origin. By rank–nullity, rank 1 + nullity 1 = 2. The information is gone and the map can’t be inverted. Check det before warping and use a matrix with non-zero determinant.”</p>', checklist: ['det = 0', 'Image is a line', 'Kernel', 'Rank–nullity', 'Not invertible'] },
    M: {
      myths: [['Any “nice” formula is linear.', 'Must keep 0 and respect + and ×.', ''], ['AB = BA.', 'Order matters.', ''], ['det measures length.', 'It measures area/volume.', ''], ['det 0 means the zero matrix.', 'Only that dimension collapses.', ''], ['A matrix is the map.', 'It is the map in a chosen basis.', '']],
      sheet: { def: 'Linear map: T(au+bv) = aTu + bTv; matrix columns = images of basis vectors.', flow: 'Basis images → matrix → det (area) → ker / im → compose → change basis', points: ['det = area scale.', 'det 0 ⇔ singular.', 'rank + nullity = n.', 'S∘T ↔ BA.', '[T]_B = P⁻¹AP.'], keywords: ['linear', 'matrix', 'det', 'kernel', 'image'], formula: 'dim ker + dim im = n' }
    }
  });
})();
