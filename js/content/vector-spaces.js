/* VisualCS content — Vector spaces: axioms, subspaces, linear combinations, span, linear independence, basis, dimension and coordinates (sections A–M). Simulation: js/viz/vector-spaces.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const LA = VCS.la;
  const PRESETS = {
    indep: { name: 'Two independent vectors', vs: [[2, 1], [1, 3]], target: [5, 5] },
    dep: { name: 'Dependent: v = 2u', vs: [[1, 2], [2, 4]], target: [3, 6] },
    three: { name: 'Three vectors in ℝ²', vs: [[2, 1], [1, 3], [4, 7]], target: [5, 5] }
  };
  /** Vectors as the columns of a matrix, row-reduced: rank, pivots and a dependency relation. */
  function independence(vs) {
    const A = vs[0].map((_, i) => vs.map(v => v[i])), R = LA.rref(A), ns = LA.nullspace(A);
    return { A, R, rank: R.rank, independent: R.rank === vs.length, pivots: R.pivots, relation: ns[0] || null, basis: R.pivots.map(c => vs[c]), dim: R.rank };
  }
  /** Coordinates of x in the basis (columns) by solving [B | x]; unique only for an independent spanning set. */
  function coords(vs, x) {
    const aug = vs[0].map((_, i) => [...vs.map(v => v[i]), x[i]]), R = LA.rref(aug, vs.length), n = vs.length;
    const consistent = !R.R.some(r => r.slice(0, n).every(LA.isZ) && !LA.isZ(r[n]));
    const unique = consistent && R.rank === n;
    const c = unique ? R.R.slice(0, n).map(r => r[n]) : null;
    return { R, consistent, unique, c };
  }
  /** Subsets of ℝ² and the three subspace tests with a counterexample when one fails. */
  const SUBSETS = [
    { id: 'line0', name: 'Line y = 2x', has: ([x, y]) => Math.abs(y - 2 * x) < 1e-9, zero: true, add: true, scal: true },
    { id: 'line1', name: 'Line y = 2x + 1', has: ([x, y]) => Math.abs(y - 2 * x - 1) < 1e-9, zero: false, add: false, scal: false, ex: { zero: '(0, 0) is not on it', add: '(0,1) + (1,3) = (1,4) is not on it' } },
    { id: 'quad', name: 'First quadrant x, y ≥ 0', has: ([x, y]) => x >= 0 && y >= 0, zero: true, add: true, scal: false, ex: { scal: '−1 · (1, 2) = (−1, −2) leaves it' } },
    { id: 'axes', name: 'Union of the two axes', has: ([x, y]) => x === 0 || y === 0, zero: true, add: false, scal: true, ex: { add: '(1, 0) + (0, 1) = (1, 1) is on neither axis' } }
  ];
  SUBSETS.forEach(s => { s.sub = s.zero && s.add && s.scal; });
  VCS.vsp = { PRESETS, independence, coords, SUBSETS };

  VCS.defineTopic('vector-spaces', {
    tagline: 'A <b>vector space</b> is any set you can add and scale without leaving it — arrows, polynomials, functions, signals. The <b>span</b> of some vectors is everything you can build from them; they are <b>independent</b> if none is redundant; an independent spanning set is a <b>basis</b>, and its size is the <b>dimension</b>.',
    A: {
      what: 'A vector space V over a field F is a set with vector addition and scalar multiplication satisfying ten axioms (an abelian group under +, plus compatible scaling and distributive laws). A subspace is a non-empty subset closed under + and scalar ×. A linear combination is c₁v₁ + … + cₖvₖ; the span is the set of all of them. Vectors are linearly independent if c₁v₁ + … + cₖvₖ = 0 forces every cᵢ = 0. A basis is an independent spanning set; every basis has the same number of vectors, the dimension. In a basis every vector has unique coordinates.',
      why: 'These ideas tell you how many numbers really describe your data, whether a set of features or equations has redundancy, whether a system can reach every target, and how to change coordinates — the backbone of graphics, signal processing, machine learning and differential equations.',
      problem: 'Decide whether a set is a subspace, whether vectors span a space, whether they are independent, find a basis and dimension, and compute coordinates.',
      where: 'Colour spaces (RGB basis), 3-D graphics (camera bases), Fourier series (basis of sines and cosines), polynomial fitting, feature redundancy in ML, solution spaces of ODEs, error-correcting codes.',
      happens: 'Put the vectors as columns of a matrix → row-reduce → pivot columns are independent and form a basis of the span → the number of pivots is the dimension → free columns give dependency relations → solve [B | x] for coordinates.',
      model: '<b>Paint mixing:</b> with red and blue paint you can mix every shade of purple (span); adding “purple” paint adds nothing new (dependent); red, green and blue lights together reach every colour on screen — they are a basis of colour space with dimension 3.',
      outcomes: ['Check the subspace conditions with counterexamples.', 'Compute linear combinations and describe a span.', 'Test linear independence by row reduction.', 'Find a basis and the dimension.', 'Find coordinates of a vector in a basis.', 'Recognise vector spaces of polynomials and functions.']
    },
    B: {
      title: 'Two joysticks, one drone',
      story: 'A drone’s horizontal movement is controlled by two thrusters. Thruster A pushes along (2, 1), thruster B along (1, 3). Any target, say (5, 5), can be reached by firing A for 2 seconds and B for 1 second: 2·(2, 1) + 1·(1, 3) = (5, 5). The two directions span the plane and are independent — a basis — so every target has exactly one firing plan (its coordinates). A cheaper model mounts thruster B along (2, 4) = 2 × (1, 2), parallel to A’s (1, 2): now the drone can only move along one line. Adding a third thruster (4, 7) to the first design adds nothing new: it equals 1·A + 2·B, so plans are no longer unique.',
      life: [['🎨', 'Mixing paints', 'Linear combination.'], ['🌈', 'All mixable colours', 'Span.'], ['🔁', 'A redundant paint', 'Dependent vector.'], ['🧭', 'North and east', 'A basis of the map.'], ['📍', 'Grid reference', 'Coordinates in a basis.']],
      tech: [['Span', 'All combinations', ''], ['Independent', 'Only trivial combo = 0', ''], ['Basis', 'Independent + spanning', ''], ['Dimension', 'Size of any basis', ''], ['Coordinates', 'Unique weights', '']],
      map: [['Thruster directions', 'Vectors', ''], ['Reachable targets', 'Span', ''], ['Parallel thrusters', 'Dependent', ''], ['Firing plan', 'Coordinates', '']],
      reality: 'Vectors need not be arrows: polynomials of degree ≤ 2 form a 3-dimensional space with basis {1, x, x²}; solutions of y″ − y′ − 6y = 0 form a 2-dimensional space with basis {e³ˣ, e⁻²ˣ}.'
    },
    C: {
      intro: 'From a set of vectors to a basis.',
      math: `<div class="formula">span{v₁,…,vₖ} = { c₁v₁ + … + cₖvₖ } &nbsp;&nbsp; independent ⇔ (c₁v₁ + … + cₖvₖ = 0 ⇒ all cᵢ = 0)</div>
        <div class="formula" style="font-size:1rem">basis = independent + spanning &nbsp;&nbsp; dim V = |basis| &nbsp;&nbsp; dim span = rank [v₁ … vₖ] &nbsp;&nbsp; x = Σ cᵢbᵢ, [x]_B = (c₁,…,cₙ)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Finding a basis', desc: 'Place the vectors as columns of a matrix and row-reduce. Pivot columns of the original matrix are independent and span the same space, so they form a basis; the number of pivots is the dimension. Each free column gives a dependency relation. Solving [B | x] gives the coordinates.',
        nodes: [['vs', 20, 80, 150, 60, 'Vectors', 'v₁ … vₖ', 'slate'], ['mat', 210, 80, 160, 60, 'Matrix A', 'vectors as columns', 'blue'], ['rr', 410, 80, 150, 60, 'RREF', 'row-reduce', 'purple'], ['piv', 600, 20, 200, 60, 'Pivot columns', 'basis, dim = rank', 'green'], ['fr', 600, 140, 200, 60, 'Free columns', 'dependency relations', 'red'], ['co', 840, 20, 200, 60, 'Coordinates', 'solve [B | x]', 'amber']],
        edges: [['vs', 'mat', ''], ['mat', 'rr', ''], ['rr', 'piv', ''], ['rr', 'fr', ''], ['piv', 'co', '']]
      },
      legend: [['green', 'Basis'], ['red', 'Redundant']]
    },
    D: {
      intro: 'Pick a set of vectors in the plane. Frames show the vectors, a linear combination built tip-to-tail (move the a and b sliders), the span (whole plane or only a line), the row reduction that decides independence, the skewed coordinate grid of the basis with the coordinates of a target point, and finally the subspace test on four subsets of ℝ².',
      whatif: 'Switch to “Dependent”: the span collapses to a line and targets off it are unreachable. Switch to “Three vectors”: the span is still the plane but coordinates stop being unique — the third vector is redundant.',
      reality: 'Independence and coordinates are computed with exact fractions by row-reducing the matrix whose columns are the vectors.'
    },
    E: [
      ['Vectors', 'Choose v₁,…,vₖ in ℝⁿ.', 'The building blocks.', 'You', 'Vectors', 'Set', 'Combine.'],
      ['Linear combination', 'Scale and add: c₁v₁ + … + cₖvₖ.', 'What can be built.', 'You', 'Weights', 'Vector', 'Span.'],
      ['Span', 'The set of all combinations — a subspace.', 'Reachable set.', 'Geometry', 'All weights', 'Line / plane / space', 'Independence.'],
      ['Independence', 'Row-reduce the column matrix; pivots in every column ⇔ independent.', 'Remove redundancy.', 'RREF', 'Matrix', 'Rank, relation', 'Basis.'],
      ['Basis and coordinates', 'Pivot columns form a basis; solve [B | x] for coordinates.', 'Unique description.', 'RREF', 'Basis, target', '[x]_B', 'Subspaces.'],
      ['Subspace test', 'Contains 0, closed under +, closed under scalar ×.', 'Which subsets are spaces.', 'You', 'Subset', '✔ / counterexample', 'Linear maps.']
    ],
    F: [
      { term: 'Vector space', alias: ['vector space', 'vector space axioms', 'linear space', 'polynomial space', 'function space', 'rn'], def: 'A set V with addition and scalar multiplication over a field F satisfying the axioms: (V,+) abelian group; a(u+v) = au+av; (a+b)u = au+bu; (ab)u = a(bu); 1u = u.', purpose: 'One theory for arrows, polynomials, functions, signals.', how: 'Check the axioms.', example: 'ℝⁿ, P₂ (polynomials of degree ≤ 2), C[0,1], m×n matrices.', related: 'Subspace', deep: '<p>The field matters: ℂ is 1-dimensional over ℂ but 2-dimensional over ℝ.</p>' },
      { term: 'Subspace', alias: ['subspace', 'subspace test', 'closed under addition', 'closed under scalar multiplication', 'zero vector'], def: 'A non-empty subset W ⊆ V closed under addition and scalar multiplication (so 0 ∈ W).', purpose: 'Smaller spaces inside spaces.', how: '0 ∈ W; u+v ∈ W; cu ∈ W.', example: 'Lines and planes through the origin; not y = 2x + 1.', related: 'Span', deep: '<p>Intersections of subspaces are subspaces; unions usually are not.</p>' },
      { term: 'Linear combination and span', alias: ['linear combination', 'span', 'spanning set', 'generate', 'spans'], def: 'c₁v₁+…+cₖvₖ is a linear combination; span{v₁,…,vₖ} is the set of all of them — the smallest subspace containing the vectors.', purpose: 'Everything reachable.', how: 'x ∈ span ⇔ [v₁ … vₖ | x] is consistent.', example: '(5,5) = 2(2,1) + 1(1,3).', related: 'Basis', deep: '<p>span ∅ = {0}.</p>' },
      { term: 'Linear independence', alias: ['linear independence', 'linearly independent', 'linearly dependent', 'dependency relation', 'redundant vector', 'trivial combination'], def: 'Vectors are independent if the only combination equal to 0 is the trivial one; otherwise one of them is a combination of the others.', purpose: 'No redundancy.', how: 'Row-reduce [v₁ … vₖ]: a pivot in every column.', example: '(2,1),(1,3),(4,7): 1·v₁ + 2·v₂ − v₃ = 0 → dependent.', related: 'Basis', deep: '<p>Any set containing 0 is dependent; more than n vectors in ℝⁿ are always dependent.</p>' },
      { term: 'Basis and dimension', alias: ['basis', 'dimension', 'standard basis', 'finite dimensional', 'extend to a basis', 'reduce to a basis'], def: 'A basis is an independent spanning set; all bases of V have the same size, dim V.', purpose: 'Minimal complete description.', how: 'Pivot columns; extend an independent set or reduce a spanning set.', example: 'dim ℝⁿ = n, dim P₂ = 3, dim (m×n matrices) = mn.', related: 'Coordinates', deep: '<p>In dimension n: n independent vectors automatically span, and n spanning vectors are automatically independent.</p>' },
      { term: 'Coordinates and change of basis', alias: ['coordinates', 'coordinate vector', 'change of basis', 'transition matrix'], def: 'If B = {b₁,…,bₙ} is a basis, every x = c₁b₁+…+cₙbₙ uniquely; [x]_B = (c₁,…,cₙ).', purpose: 'Describe vectors in a convenient basis.', how: 'Solve B c = x; change of basis matrix P = [b₁ … bₙ].', example: '[(5,5)]_B = (2, 1) for B = {(2,1),(1,3)}.', related: 'Linear maps', deep: '<p>[x]_B = P⁻¹x where P has the basis vectors as columns.</p>' }
    ],
    G: function () {
      const V = VCS.vsp, p = V.PRESETS.three, I = V.independence(p.vs), c = V.coords(V.PRESETS.indep.vs, [5, 5]), s = LA.str;
      return {
        intro: 'Are v₁ = (2, 1), v₂ = (1, 3), v₃ = (4, 7) independent? Find a basis of their span, its dimension, and the coordinates of (5, 5) in the basis {v₁, v₂}.',
        steps: [
          ['Columns', `<div class="calc">A = [v₁ v₂ v₃] = ${I.A.map(r => '[' + r.join(', ') + ']').join(' ')}</div>`],
          ['Row-reduce', `<div class="calc">${I.R.steps.map(t => t.text).join('\n')}\nRREF = ${I.R.R.map(r => '[' + r.map(s).join(', ') + ']').join(' ')}</div>`],
          ['Pivots', `<div class="calc">pivot columns ${I.pivots.map(c => 'v' + (c + 1)).join(', ')}; rank = ${I.rank} &lt; 3 vectors → <span class="hl">dependent</span></div>`],
          ['Dependency relation', `<div class="calc">null-space vector (${I.relation.map(s).join(', ')}): ${I.relation.map((x, i) => `${i ? (x.p < 0 ? ' − ' : ' + ') : (x.p < 0 ? '−' : '')}${s(LA.Q(Math.abs(x.p), x.q))}·v${i + 1}`).join('')} = 0 → v₃ = v₁ + 2v₂</div>`],
          ['Basis and dimension', `<div class="calc">basis {v₁, v₂}, <span class="hl">dim span = ${I.dim}</span> → the whole plane</div>`],
          ['Coordinates of (5, 5)', `<div class="calc">[v₁ v₂ | x] → ${c.R.R.map(r => '[' + r.map(s).join(', ') + ']').join(' ')}\n[x]_B = (<span class="hl">${c.c.map(s).join(', ')}</span>): (5,5) = 2·(2,1) + 1·(1,3)</div>`]
        ],
        result: '<p>The three vectors are <b>dependent</b> (v₃ = v₁ + 2v₂), span ℝ² with basis {v₁, v₂} (dimension 2), and (5, 5) has coordinates <b>(2, 1)</b>.</p>',
        interpret: 'Three vectors in a 2-dimensional space can never be independent — at least one is a combination of the others.',
        tryit: ['Are (1, 2, 3), (2, 4, 6) independent?', '<div class="calc">second = 2 × first → <span class="hl">dependent</span>, span is a line</div>']
      };
    },
    H: {
      tables: [
        { title: 'k vectors in ℝⁿ', head: ['Case', 'Independent?', 'Span ℝⁿ?'], rows: [['k < n', 'Possibly', 'Never'], ['k = n', 'Iff rank n (det ≠ 0)', 'Iff rank n'], ['k > n', 'Never', 'Possibly']] },
        { title: 'Examples of vector spaces', head: ['Space', 'Standard basis', 'Dimension'], rows: [['ℝⁿ', 'e₁,…,eₙ', 'n'], ['Pₙ (degree ≤ n)', '1, x, …, xⁿ', 'n + 1'], ['m×n matrices', 'Eᵢⱼ', 'mn'], ['Solutions of y″−y′−6y=0', 'e³ˣ, e⁻²ˣ', '2'], ['C[0,1]', '—', '∞']] }
      ],
      choose: { options: ['Independent', 'Spanning', 'Basis'], questions: [['(1,0,0), (0,1,0) in ℝ³', [3, 0, 0], [1, 0, 0], 'Independent, not spanning.'], ['(1,0), (0,1), (1,1) in ℝ²', [0, 3, 0], [0, 1, 0], 'Spanning, dependent.'], ['(1,1), (1,−1) in ℝ²', [1, 1, 3], [0, 0, 1], 'Both.']] }
    },
    I: {
      adv: [['Universal', 'Same ideas for any space.'], ['Compression', 'Dimension = minimal description.'], ['Algorithmic', 'Row reduction decides everything.'], ['Change of view', 'Pick a convenient basis.']],
      dis: [['Abstraction', 'Spaces of functions are less visual.'], ['Infinite dimensions', 'Need analysis (norms, convergence).'], ['Numerical rank', 'Floating point blurs independence.']],
      lim: [['Basis not unique', 'Only the dimension is.'], ['Field-dependent', 'Dimension depends on F.'], ['Nonlinear sets', 'Curves are not subspaces.']],
      apps: [['Graphics', ''], ['Fourier analysis', ''], ['ML features', ''], ['Coding theory', '']]
    },
    J: {
      defs: [['Span', `Set of all ${kw('linear combinations')}.`], ['Linearly independent', `Only the ${kw('trivial combination')} gives 0.`], ['Basis', `${kw('Independent spanning')} set.`]],
      two: [['Why is any set containing 0 dependent?', `<p>1·0 = 0 is a ${kw('non-trivial')} combination.</p>`], ['Is y = 2x + 1 a subspace?', `<p>No — ${kw('0 is not in it')}.</p>`], ['dim of 2×2 matrices?', `<p>${kw('4')}.</p>`]],
      five: [['Find a basis of span{(1,2,1),(2,4,2),(0,1,1)}.', '<p>Row-reduce; pivots columns 1 and 3 → basis {(1,2,1),(0,1,1)}, dim 2.</p>'], ['Show {1, 1+x, 1+x+x²} is a basis of P₂.', '<p>Coefficient matrix triangular with non-zero diagonal → independent; 3 vectors in a 3-dim space → basis.</p>']],
      ten: [['Prove every basis of a finite-dimensional space has the same number of elements.', '<p>Steinitz exchange: an independent set can’t be larger than a spanning set.</p>']],
      numerical: [['Coordinates of (4, 1) in basis {(1,1),(1,−1)}?', '<div class="calc">a + b = 4, a − b = 1 → <span class="hl">(2.5, 1.5)</span></div>'], ['Rank of columns (1,2),(2,4),(3,6)?', '<div class="calc"><span class="hl">1</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 3.</li><li>Row reduction: 4.</li><li>Conclusion: 3.</li></ul>',
      keywords: ['vector space', 'subspace', 'span', 'linear combination', 'independent', 'basis', 'dimension', 'coordinates', 'pivot', 'rank']
    },
    K: [
      { t: 'mcq', q: 'Which subset of ℝ² is a subspace?', o: ['y = 2x + 1', 'x, y ≥ 0', 'y = −3x', 'x = 0 or y = 0'], a: 2, why: 'Line through 0.', no: ['No 0.', 'Not closed under −1.', null, 'Not closed under +.'] },
      { t: 'tf', q: 'True or false: four vectors in ℝ³ are always linearly dependent.', a: true, why: 'More than n.' },
      { t: 'num', q: 'Dimension of span{(1,2,3), (2,4,6), (0,0,1)}?', a: 2, tol: 0, why: 'Second is 2× first.' },
      { t: 'num', q: 'Dimension of P₃ (polynomials of degree ≤ 3)?', a: 4, tol: 0, why: '1, x, x², x³.' },
      { t: 'mcq', q: 'Vectors placed as columns row-reduce to a pivot in every column. They are…', o: ['Dependent', 'Independent', 'A basis of ℝⁿ for sure', 'Zero'], a: 1, why: 'No free columns.', no: ['Opposite.', null, 'Only if also n of them.', 'No.'] },
      { t: 'scn', q: 'Three features x, y and x + y are fed to a linear model. What is the issue?', o: ['None', 'They are linearly dependent — redundant (collinear)', 'They span ℝ³', 'They are orthogonal'], a: 1, why: 'Rank 2.', no: ['Redundant.', null, 'Rank 2.', 'No.'] },
      { t: 'fill', q: 'An independent spanning set is a ____.', a: ['basis'], why: 'Basis.' },
      { t: 'order', q: 'Order the steps to find a basis of a span.', o: ['Write vectors as columns', 'Row-reduce to RREF', 'Locate pivot columns', 'Take those original vectors'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Span', 'All combinations'], ['Independent', 'No redundancy'], ['Basis', 'Independent + spanning'], ['Dimension', 'Size of a basis']], why: 'Definitions.' },
      { t: 'num', q: 'Coordinates of (5, 5) in basis {(2,1), (1,3)}: first coordinate?', a: 2, tol: 0, why: '2(2,1)+1(1,3).' },
      { t: 'tf', q: 'True or false: the union of two subspaces is always a subspace.', a: false, why: 'Axes example.' }
    ],
    L: { scenario: 'A data scientist asks why their regression software complains about “singular matrix” when the features are height in cm, height in inches and weight.', model: '<p>“Height in inches is just height in cm × 0.3937 — the two columns are <b>linearly dependent</b>. The feature columns span only a <b>2-dimensional</b> space even though there are 3 of them, so the coefficients aren’t <b>unique</b>, like coordinates in a set that isn’t a basis. Drop one of the height columns (keep a <b>basis</b> of the span), and the model has a unique solution again.”</p>', checklist: ['Dependency', 'Rank vs count', 'Non-unique coordinates', 'Basis', 'Fix'] },
    M: {
      myths: [['Vectors are arrows.', 'Polynomials and functions are vectors too.', ''], ['Any line is a subspace.', 'Only through the origin.', ''], ['Basis is unique.', 'Dimension is; bases are not.', ''], ['More vectors span more.', 'Not if dependent.', ''], ['Independent = orthogonal.', 'Orthogonal ⇒ independent, not conversely.', '']],
      sheet: { def: 'Span = all combinations; independent = no redundancy; basis = both; dimension = basis size.', flow: 'Columns → RREF → pivots (basis, dim) → free (relations) → [B|x] (coordinates)', points: ['Subspace: 0, +, ×.', 'rank = dim span.', '>n vectors dependent.', '<n vectors don’t span.', 'Coordinates unique in a basis.'], keywords: ['span', 'independent', 'basis', 'dimension', 'coordinates'], formula: 'x = Σ cᵢbᵢ' }
    }
  });
})();
