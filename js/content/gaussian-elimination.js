/* VisualCS content — Gaussian and Gauss–Jordan elimination: elementary row operations, RREF, rank, pivots and free variables, solution sets, the four fundamental subspaces, and the inverse (sections A–M). Simulation: js/viz/gaussian-elimination.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const LA = VCS.la;
  const PRESETS = {
    unique: { name: 'Unique solution', A: [[0, 2, 1], [1, 1, 1], [2, -1, 3]], b: [7, 6, 9] },
    many: { name: 'Infinitely many', A: [[1, 2, -1], [2, 4, 1], [3, 6, 0]], b: [3, 9, 12] },
    none: { name: 'No solution', A: [[1, 1, 1], [1, -1, 2], [2, 0, 3]], b: [2, 1, 5] },
    inverse: { name: 'Inverse (Gauss–Jordan)', A: [[2, 1, 1], [1, 3, 2], [1, 0, 0]], inv: true }
  };
  const VARS = ['x', 'y', 'z', 'w'];
  /** Row-reduce [A | b] and classify the solution set; general solution = particular + span(null basis). */
  function solve(A, b) {
    const n = A[0].length, aug = A.map((r, i) => [...r, b[i]]), R = LA.rref(aug, n);
    const bad = R.R.findIndex(r => r.slice(0, n).every(LA.isZ) && !LA.isZ(r[n]));
    const kind = bad >= 0 ? 'none' : R.rank === n ? 'unique' : 'many';
    let particular = null, nullBasis = [];
    if (kind !== 'none') { particular = Array(n).fill(LA.Q(0)); R.pivots.forEach((pc, i) => { particular[pc] = R.R[i][n]; }); nullBasis = LA.nullspace(A); }
    return { R, n, kind, bad, particular, nullBasis, free: R.free };
  }
  /** Bases of the four fundamental subspaces of A. */
  function fourSubspaces(A) {
    const R = LA.rref(A), m = A.length, n = A[0].length, AT = A[0].map((_, j) => A.map(r => r[j]));
    return { m, n, rank: R.rank, row: R.R.slice(0, R.rank), col: R.pivots.map(c => A.map(r => LA.fromNum(r[c]))), nul: LA.nullspace(A), left: LA.nullspace(AT), pivots: R.pivots };
  }
  /** Stage of a logged step: forward elimination (below the pivot) vs back-substitution (above it). */
  const phase = (st, pivRow) => (st.op === 'add' && st.i < st.j ? 'back' : 'forward');
  VCS.ge = { PRESETS, solve, fourSubspaces, phase, VARS };

  VCS.defineTopic('gaussian-elimination', {
    tagline: 'Every system of linear equations can be solved with three moves — <b>swap</b> two rows, <b>scale</b> a row, <b>add</b> a multiple of one row to another. Row-reduce to <b>reduced row echelon form</b> and the answer is visible: the <b>pivots</b> give the rank, the <b>free variables</b> give the null space, and a row 0 = c (c ≠ 0) says there is no solution.',
    A: {
      what: 'Gaussian elimination turns the augmented matrix [A | b] into row echelon form with elementary row operations, which do not change the solution set; Gauss–Jordan continues to reduced row echelon form (RREF): each pivot is 1 and is the only non-zero entry in its column. The number of pivots is the rank r. With n unknowns: a row [0 … 0 | c≠0] means no solution; otherwise r = n gives a unique solution and r &lt; n gives infinitely many, parametrised by n − r free variables. Row-reducing [A | I] to [I | A⁻¹] computes the inverse.',
      why: 'Linear systems are everywhere: circuits, structures, economics, least squares, graphics, machine learning. Elimination is the algorithm behind solving them, computing rank, bases, determinants and inverses — and LU decomposition, used by every numerical library, is elimination recorded as a matrix factorisation.',
      problem: 'Solve Ax = b, classify the solution set, find rank and bases of the four fundamental subspaces, and invert A.',
      where: 'Circuit analysis (Kirchhoff), balancing chemical equations, traffic and network flow, structural analysis, computer graphics transforms, interpolation, LU solvers in NumPy/MATLAB/LAPACK.',
      happens: 'Write [A | b] → choose the leftmost non-zero column → swap a non-zero entry to the pivot position → scale it to 1 → eliminate every other entry in that column → repeat on the next row and column → read: inconsistent row? pivots = rank; free columns = parameters.',
      model: '<b>Untangling a knot of clues:</b> “Alice plus Bob is 6, Bob is twice Carol…” — you combine clues to eliminate one person at a time until each clue mentions one person. Swapping clues, doubling a clue or subtracting one clue from another never changes the truth, only how easy it is to read.',
      outcomes: ['Apply the three elementary row operations.', 'Reduce a matrix to RREF and identify pivots.', 'Classify solutions as none, one or infinitely many.', 'Write a general solution with free parameters.', 'Find bases for row, column, null and left null spaces.', 'Invert a matrix with Gauss–Jordan.']
    },
    B: {
      title: 'Three shops, three receipts',
      story: 'Three receipts: 2 coffees + 1 tea = 7; 1 bun + 1 coffee + 1 tea = 6; 2 buns − 1 coffee (a refund) + 3 teas = 9. What does each item cost? Elimination answers it methodically: the first receipt has no bun, so swap it down; use receipt 2 to remove buns from receipt 3; use the new receipt 2 to remove coffee from the others; and so on until each line names one price: bun 1, coffee 2, tea 3. If two receipts had been copies of each other, the prices would not be pinned down (infinitely many answers); if they contradicted each other, there would be no answer at all.',
      life: [['🔁', 'Reordering clues', 'Row swap.'], ['✖️', 'Doubling a clue', 'Row scaling.'], ['➖', 'Subtracting one clue from another', 'Row replacement.'], ['📌', 'A clue naming one item', 'Pivot.'], ['🎛️', 'An item you can choose freely', 'Free variable.']],
      tech: [['Pivot', 'Leading 1', ''], ['Rank', '# pivots', ''], ['Free variable', 'Non-pivot column', ''], ['RREF', 'Unique final form', ''], ['[A | I] → [I | A⁻¹]', 'Inverse', '']],
      map: [['Receipts', 'Equations', ''], ['Items', 'Unknowns', ''], ['Copied receipt', 'Dependent row', ''], ['Contradiction', '0 = c', '']],
      reality: 'Numerical solvers use partial pivoting (swap in the largest entry) to control rounding error and record the steps as A = PLU. This page uses exact fractions so every step is exact.'
    },
    C: {
      intro: 'From the augmented matrix to the solution set.',
      math: `<div class="formula">Row ops: Rᵢ ↔ Rⱼ · Rᵢ ← cRᵢ (c ≠ 0) · Rᵢ ← Rᵢ + cRⱼ &nbsp;&nbsp; rank = # pivots</div>
        <div class="formula" style="font-size:1rem">no solution ⇔ rank[A] &lt; rank[A|b] &nbsp;&nbsp; unique ⇔ rank = n &nbsp;&nbsp; x = x_p + t₁v₁ + … (n − r free) &nbsp;&nbsp; rank + nullity = n</div>`,
      diagram: {
        w: 1100, h: 230, title: 'Gauss–Jordan elimination', desc: 'The augmented matrix is reduced column by column: find a pivot, swap it into place, scale it to 1, and clear the rest of its column. The RREF then shows whether the system is inconsistent, has a unique solution, or has free variables that parametrise infinitely many solutions.',
        nodes: [['aug', 20, 85, 140, 60, 'Augmented [A | b]', '', 'slate'], ['piv', 195, 85, 150, 60, 'Find pivot', 'swap if needed', 'blue'], ['sc', 380, 85, 130, 60, 'Scale to 1', '', 'blue'], ['el', 545, 85, 150, 60, 'Clear column', 'Rᵢ − cRⱼ', 'purple'], ['rr', 730, 85, 120, 60, 'RREF', 'pivots, rank', 'green'], ['no', 890, 10, 180, 56, 'Row [0 … 0 | c]', 'no solution', 'red'], ['un', 890, 88, 180, 56, 'rank = n', 'unique', 'green'], ['ma', 890, 166, 180, 56, 'rank < n', 'free variables', 'amber']],
        edges: [['aug', 'piv', ''], ['piv', 'sc', ''], ['sc', 'el', ''], ['el', 'piv', 'next column'], ['el', 'rr', 'done'], ['rr', 'no', ''], ['rr', 'un', ''], ['rr', 'ma', '']]
      },
      legend: [['blue', 'Pivoting'], ['green', 'Result']]
    },
    D: {
      intro: 'Choose a system. Each frame is one elementary row operation on the augmented matrix: the row being changed is highlighted amber, the pivot row blue, the pivot cell circled. After RREF, the frames read off the rank and solution, then the four fundamental subspaces (or the inverse for the Gauss–Jordan preset).',
      whatif: 'Compare the three systems: they differ by one number on the right-hand side or one row, yet one has a single solution, one a line of solutions, one none. In “Infinitely many” watch row 3 become all zeros — it was row 1 + row 2.',
      reality: 'All arithmetic is exact rational arithmetic; the operation list is exactly the one a Gauss–Jordan implementation performs.'
    },
    E: [
      ['Set up', 'Write the augmented matrix [A | b].', 'Coefficients only.', 'You', 'Equations', 'Matrix', 'Pivot.'],
      ['Forward elimination', 'Swap, scale and clear entries below each pivot.', 'Echelon form.', 'Row ops', 'Matrix', 'REF', 'Back.'],
      ['Back-substitution (Jordan)', 'Clear entries above each pivot.', 'Reduced form.', 'Row ops', 'REF', 'RREF', 'Read.'],
      ['Read rank and pivots', 'Count pivots; find free columns; check for [0 … 0 | c].', 'Classify.', 'You', 'RREF', 'rank, free', 'Solve.'],
      ['Solution set', 'Express pivot variables in terms of free variables.', 'General solution.', 'You', 'RREF', 'x_p + span', 'Subspaces.'],
      ['Four subspaces / inverse', 'Row, column, null and left null spaces; or [I | A⁻¹].', 'Structure of A.', 'You', 'A, RREF', 'Bases', 'Linear maps.']
    ],
    F: [
      { term: 'Elementary row operations', alias: ['elementary row operations', 'row operation', 'row swap', 'row scaling', 'row replacement', 'row equivalent', 'elementary matrix'], def: 'Swap two rows; multiply a row by a non-zero scalar; add a multiple of one row to another. Each is invertible and keeps the solution set.', purpose: 'Simplify without changing the answer.', how: 'Each equals left-multiplying by an elementary matrix.', example: 'R2 ← R2 − 2R1.', related: 'RREF', deep: '<p>Row operations preserve the row space and the null space, but not the column space.</p>' },
      { term: 'Row echelon and RREF', alias: ['row echelon form', 'ref', 'reduced row echelon form', 'rref', 'pivot', 'leading entry', 'leading one', 'gauss jordan'], def: 'Echelon: zero rows at the bottom, each leading entry right of the one above. Reduced: every pivot is 1 and the only non-zero in its column. RREF is unique.', purpose: 'Read solutions directly.', how: 'Gauss (REF) + Jordan (clear above).', example: '[1 0 2 | 4; 0 1 −1 | 1; 0 0 0 | 0].', related: 'Rank', deep: '<p>REF is not unique; RREF is.</p>' },
      { term: 'Rank and free variables', alias: ['rank', 'free variable', 'basic variable', 'nullity', 'rank nullity', 'parameter'], def: 'Rank = number of pivots = dim of row space = dim of column space. Non-pivot columns are free variables; nullity = n − rank.', purpose: 'Size of the solution set.', how: 'Count pivots.', example: 'Rank 2 with 3 unknowns → 1 free variable → a line of solutions.', related: 'Null space', deep: '<p>Row rank = column rank for every matrix.</p>' },
      { term: 'Consistency and solution sets', alias: ['consistent', 'inconsistent', 'unique solution', 'infinitely many solutions', 'no solution', 'general solution', 'particular solution', 'homogeneous system'], def: 'Ax = b has no solution iff RREF has a row [0 … 0 | c≠0]; otherwise solutions = particular x_p + null-space combinations.', purpose: 'Classify and describe solutions.', how: 'Compare rank A with rank [A|b].', example: 'x = (2, 0, 1) + t(−2, 1, 0).', related: 'Null space', deep: '<p>Homogeneous Ax = 0 is always consistent (x = 0).</p>' },
      { term: 'Four fundamental subspaces', alias: ['four fundamental subspaces', 'null space', 'column space', 'row space', 'left null space', 'kernel', 'range'], def: 'Row space C(Aᵀ) and null space N(A) in ℝⁿ (orthogonal, dims r and n − r); column space C(A) and left null space N(Aᵀ) in ℝᵐ (orthogonal, dims r and m − r).', purpose: 'Complete picture of a matrix.', how: 'Non-zero RREF rows; pivot columns of A; free-variable vectors; null space of Aᵀ.', example: '3×3 rank 2: dims 2, 2, 1, 1.', related: 'Rank–nullity', deep: '<p>Ax = b solvable ⇔ b ⊥ left null space.</p>' },
      { term: 'Matrix inverse by Gauss–Jordan', alias: ['matrix inverse', 'inverse', 'invertible', 'singular', 'nonsingular', 'gauss jordan inverse'], def: 'Row-reduce [A | I]; if the left becomes I, the right is A⁻¹; if a zero row appears, A is singular.', purpose: 'Solve many systems with the same A.', how: 'Same row ops on both halves.', example: 'A⁻¹ for a 3×3 with det −1 has integer entries.', related: 'Determinant', deep: '<p>In practice, solve with LU rather than forming A⁻¹.</p>' }
    ],
    G: function () {
      const G = VCS.ge, P = G.PRESETS.unique, S = G.solve(P.A, P.b), M = G.PRESETS.many, T = G.solve(M.A, M.b), s = LA.str, row = r => '[' + r.map(s).join(', ') + ']';
      return {
        intro: 'Solve 2y + z = 7, x + y + z = 6, 2x − y + 3z = 9; then x + 2y − z = 3, 2x + 4y + z = 9, 3x + 6y = 12.',
        steps: [
          ['Augmented matrix', `<div class="calc">${P.A.map((r, i) => '[' + r.join(', ') + ' | ' + P.b[i] + ']').join('\n')}</div>`],
          ['Row operations', `<div class="calc">${S.R.steps.map((t, k) => `${k + 1}. ${t.text}`).join('\n')}</div>`],
          ['RREF', `<div class="calc">${S.R.R.map(row).join('\n')}\nrank ${S.R.rank} = n → unique: <span class="hl">x = ${s(S.particular[0])}, y = ${s(S.particular[1])}, z = ${s(S.particular[2])}</span></div>`],
          ['Second system: RREF', `<div class="calc">${T.R.R.map(row).join('\n')}\nrank ${T.R.rank} &lt; 3, free variable ${T.free.map(c => VCS.ge.VARS[c]).join(', ')}</div>`],
          ['General solution', `<div class="calc">x = (${T.particular.map(s).join(', ')}) + t·(${T.nullBasis[0].map(s).join(', ')})</div>`],
          ['Check a member', `<div class="calc">t = 1: (${T.particular.map((p, i) => s(LA.add(p, T.nullBasis[0][i]))).join(', ')}) satisfies all three equations</div>`]
        ],
        result: `<p>The first system has the unique solution <b>(${S.particular.map(s).join(', ')})</b>; the second has a line of solutions (rank 2, one free variable).</p>`,
        interpret: 'Row 3 of the second system is row 1 + row 2: it carries no new information, so it becomes a zero row.',
        tryit: ['Change the second system’s last right-hand side from 12 to 13. What happens?', '<div class="calc">last row becomes [0 0 0 | 1] → <span class="hl">no solution</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Reading the RREF of [A | b] (n unknowns)', head: ['RREF shows', 'Solutions'], rows: [['Row [0 … 0 | c], c ≠ 0', 'None (inconsistent)'], ['Pivot in every variable column', 'Exactly one'], ['Some free columns, consistent', 'Infinitely many (n − r parameters)']] },
        { title: 'Four fundamental subspaces of an m×n matrix of rank r', head: ['Subspace', 'Lives in', 'Dimension', 'Basis from'], rows: [['Row space', 'ℝⁿ', 'r', 'Non-zero RREF rows'], ['Null space', 'ℝⁿ', 'n − r', 'Free-variable vectors'], ['Column space', 'ℝᵐ', 'r', 'Pivot columns of A'], ['Left null space', 'ℝᵐ', 'm − r', 'Null space of Aᵀ']] }
      ],
      choose: { options: ['Unique', 'Infinitely many', 'None'], questions: [['RREF has a row [0 0 0 | 5]', [0, 0, 3], [0, 0, 1], 'Inconsistent.'], ['3 equations, 3 unknowns, rank 3', [3, 0, 0], [1, 0, 0], 'Unique.'], ['2 equations, 4 unknowns, consistent', [0, 3, 0], [0, 1, 0], 'Free variables.']] }
    },
    I: {
      adv: [['Always works', 'Any system, any size.'], ['Exact with fractions', 'No approximation needed.'], ['Gives structure', 'Rank, bases, inverse in one pass.'], ['Basis of LU', 'Fast repeated solves.']],
      dis: [['Rounding', 'Floating point needs pivoting.'], ['O(n³) cost', 'Large systems need iterative methods.'], ['Fill-in', 'Sparse matrices become dense.']],
      lim: [['Ill-conditioning', 'Small changes, big errors.'], ['Exact fractions grow', 'Coefficient blow-up.'], ['Not for nonlinear', 'Linear only.']],
      apps: [['Circuits', ''], ['Chemical balancing', ''], ['Graphics', ''], ['Least squares (via normal eqns / QR)', '']]
    },
    J: {
      defs: [['Rank', `Number of ${kw('pivots')} in the echelon form.`], ['RREF', `Pivots ${kw('1')}, ${kw('only non-zero')} in their columns.`], ['Free variable', `Variable of a ${kw('non-pivot column')}.`]],
      two: [['When is Ax = b inconsistent?', `<p>When RREF has ${kw('[0 … 0 | c≠0]')}.</p>`], ['Do row operations change the column space?', `<p>${kw('Yes')} (the null and row spaces are preserved).</p>`], ['Rank–nullity?', `<p>${kw('rank + nullity = n')}.</p>`]],
      five: [['Solve a 3×3 system by Gauss–Jordan, showing operations.', '<p>Section G.</p>'], ['Find bases of the four fundamental subspaces of a rank-2 3×3 matrix.', '<p>RREF rows, pivot columns of A, free-variable vector, null space of Aᵀ.</p>']],
      ten: [['Discuss the three possible solution sets of a linear system with geometric pictures in ℝ³ and the role of rank.', '<p>Planes meeting at a point / line / not at all; rank A vs rank [A|b].</p>']],
      numerical: [['Rank of [[1,2],[2,4]]?', '<div class="calc"><span class="hl">1</span></div>'], ['Inverse of [[2,1],[5,3]]?', '<div class="calc">det 1 → <span class="hl">[[3,−1],[−5,2]]</span></div>']],
      marks: '<ul class="mb-0"><li>Operations shown: 4.</li><li>RREF correct: 3.</li><li>Interpretation: 3.</li></ul>',
      keywords: ['row operation', 'pivot', 'RREF', 'rank', 'free variable', 'consistent', 'null space', 'column space', 'inverse', 'Gauss–Jordan']
    },
    K: [
      { t: 'mcq', q: 'Which is NOT an elementary row operation?', o: ['Swap two rows', 'Multiply a row by 3', 'Add 2 × row 1 to row 3', 'Multiply a row by 0'], a: 3, why: 'Scalar must be non-zero.', no: ['Allowed.', 'Allowed.', 'Allowed.', null] },
      { t: 'tf', q: 'True or false: a row [0 0 0 | 4] in RREF means no solution.', a: true, why: '0 = 4.' },
      { t: 'num', q: '4 unknowns, rank 2, consistent. How many free parameters?', a: 2, tol: 0, why: 'n − r.' },
      { t: 'num', q: 'Rank of [[1,2,3],[2,4,6],[1,0,1]]?', a: 2, tol: 0, why: 'Row 2 = 2 × row 1.' },
      { t: 'mcq', q: 'The null space basis comes from…', o: ['Pivot columns of A', 'Non-zero RREF rows', 'Free variables of RREF', 'Columns of Aᵀ'], a: 2, why: 'One vector per free variable.', no: ['Column space.', 'Row space.', null, 'No.'] },
      { t: 'scn', q: 'Row-reducing [A | I] produces a zero row on the left. Conclusion?', o: ['A⁻¹ is the right half', 'A is singular — no inverse', 'Swap rows and continue', 'A is the identity'], a: 1, why: 'Rank < n.', no: ['No.', null, 'Won’t help.', 'No.'] },
      { t: 'fill', q: 'rank + nullity = number of ____.', a: ['columns', 'unknowns', 'variables'], why: 'n.' },
      { t: 'order', q: 'Order Gauss–Jordan for one column.', o: ['Find a non-zero entry in the column', 'Swap it into the pivot row', 'Scale the pivot to 1', 'Clear the rest of the column'], why: 'Pivot step.' },
      { t: 'match', q: 'Match subspace with its dimension (m×n, rank r).', o: [['Row space', 'r'], ['Null space', 'n − r'], ['Left null space', 'm − r'], ['Column space', 'r (in ℝᵐ)']], why: 'Fundamental theorem.' },
      { t: 'num', q: 'Solve x + y = 5, x − y = 1. Value of x?', a: 3, tol: 0, why: 'Add: 2x = 6.' },
      { t: 'tf', q: 'True or false: RREF of a matrix is unique.', a: true, why: 'REF is not; RREF is.' }
    ],
    L: { scenario: 'A teammate’s circuit solver returns “matrix is singular” for a network with 3 loop equations. They ask what that means physically.', model: '<p>“Row-reducing the system gives only <b>rank 2</b>: one loop equation is a <b>combination of the other two</b> — you wrote Kirchhoff’s law for a loop that is just the sum of two others. The matrix has a free variable, so there are either <b>infinitely many</b> current solutions or (if the sources disagree) <b>none</b>. Replace the redundant loop with an independent one — then rank 3, a pivot in every column, and a <b>unique</b> solution.”</p>', checklist: ['Rank', 'Dependent equation', 'Infinite vs none', 'Independent replacement', 'Unique solution'] },
    M: {
      myths: [['Row ops preserve the column space.', 'They preserve the row and null spaces.', ''], ['More equations than unknowns → no solution.', 'Only if inconsistent.', ''], ['Echelon form is unique.', 'Only RREF is.', ''], ['Need A⁻¹ to solve Ax = b.', 'Elimination/LU is cheaper and stabler.', ''], ['Zero row ⇒ no solution.', 'Only [0 … 0 | c≠0].', '']],
      sheet: { def: 'Elimination with swap/scale/replace to RREF; pivots → rank; free columns → parameters; 0 = c → none.', flow: '[A|b] → pivot → scale → clear → RREF → classify → solution / subspaces', points: ['rank = #pivots.', 'n − r free.', 'x = x_p + null.', '[A|I] → [I|A⁻¹].', 'Row & null spaces preserved.'], keywords: ['pivot', 'RREF', 'rank', 'free', 'inverse'], formula: 'rank + nullity = n' }
    }
  });
})();
