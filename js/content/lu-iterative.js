/* VisualCS content — solving linear systems numerically: LU and LUP decomposition, the small-pivot pitfall in finite precision, Jacobi, Gauss–Seidel and SOR iterations with convergence, and conditioning (sections A–M). Simulation: js/viz/lu-iterative.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const clone = M => M.map(r => r.slice());
  const A0 = [[4, -2, 1], [-2, 4, -2], [1, -2, 4]], B0 = [11, -16, 17];
  /** Doolittle LU (no pivoting) with every elimination step recorded. */
  function lu(A = A0) {
    const n = A.length, U = clone(A), L = A.map((_, i) => A.map((_, j) => (i === j ? 1 : 0))), steps = [];
    for (let k = 0; k < n; k++) for (let i = k + 1; i < n; i++) { const m = U[i][k] / U[k][k]; L[i][k] = m; for (let j = k; j < n; j++) U[i][j] -= m * U[k][j]; steps.push({ k, i, m, U: clone(U), L: clone(L) }); }
    return { L, U, steps };
  }
  /** LUP with partial pivoting. */
  function lup(A) {
    const n = A.length, U = clone(A), L = A.map(() => new Array(n).fill(0)), P = A.map((_, i) => i), swaps = [];
    for (let k = 0; k < n; k++) { let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(U[i][k]) > Math.abs(U[p][k])) p = i;
      if (p !== k) { [U[k], U[p]] = [U[p], U[k]]; [L[k], L[p]] = [L[p], L[k]]; [P[k], P[p]] = [P[p], P[k]]; swaps.push([k, p]); }
      for (let i = k + 1; i < n; i++) { const m = U[i][k] / U[k][k]; L[i][k] = m; for (let j = k; j < n; j++) U[i][j] -= m * U[k][j]; } }
    for (let i = 0; i < n; i++) L[i][i] = 1;
    return { L, U, P, swaps };
  }
  function solveLU(L, U, b) { const n = b.length, y = [], x = new Array(n); for (let i = 0; i < n; i++) y[i] = b[i] - L[i].slice(0, i).reduce((s, l, j) => s + l * y[j], 0); for (let i = n - 1; i >= 0; i--) x[i] = (y[i] - U[i].slice(i + 1).reduce((s, u, j) => s + u * x[i + 1 + j], 0)) / U[i][i]; return { y, x }; }
  /** Small-pivot pitfall: solve [[ε, 1], [1, 1]] x = [1, 2] keeping `digits` significant digits after every operation. */
  function pitfall(eps = 1e-5, digits = 4) {
    const r = v => (v === 0 ? 0 : +v.toPrecision(digits));
    const naive = () => { const m = r(1 / eps), u22 = r(1 - r(m * 1)), c2 = r(2 - r(m * 1)), x2 = r(c2 / u22), x1 = r(r(1 - x2) / eps); return [x1, x2, m]; };
    const piv = () => { const m = r(eps / 1), u22 = r(1 - r(m * 1)), c2 = r(1 - r(m * 2)), x2 = r(c2 / u22), x1 = r(2 - x2); return [x1, x2, m]; };
    const exact = [1 / (1 - eps), (1 - 2 * eps) / (1 - eps)];
    return { naive: naive(), pivot: piv(), exact, eps, digits };
  }
  /** Jacobi / Gauss–Seidel / SOR iterations with residual history. */
  function iterate(method = 'gs', A = A0, b = B0, w = 1, max = 300, tol = 1e-10) {
    const n = b.length; let x = new Array(n).fill(0); const hist = [{ x: x.slice(), r: res(A, b, x) }];
    for (let k = 0; k < max; k++) { const xn = x.slice();
      for (let i = 0; i < n; i++) { const src = method === 'jacobi' ? x : xn; let s = b[i]; for (let j = 0; j < n; j++) if (j !== i) s -= A[i][j] * src[j]; const gs = s / A[i][i]; xn[i] = method === 'sor' ? (1 - w) * x[i] + w * gs : gs; }
      x = xn; const r = res(A, b, x); hist.push({ x: x.slice(), r }); if (r < tol) break; }
    return hist;
  }
  function res(A, b, x) { return Math.sqrt(b.reduce((s, bi, i) => s + (bi - A[i].reduce((t, a, j) => t + a * x[j], 0)) ** 2, 0)); }
  function sorSweep(A = A0, b = B0) { const out = []; for (let w = 0.2; w <= 1.95 + 1e-9; w += 0.05) out.push({ w: +w.toFixed(2), its: iterate('sor', A, b, w, 200).length - 1 }); return out; }
  /* Conditioning: nearly parallel lines. */
  const ILL = { A: [[1, 1], [1, 1.001]], b: [2, 2.001], db: [0, 0.001] };
  function conditioning() {
    const solve2 = (A, b) => { const d = A[0][0] * A[1][1] - A[0][1] * A[1][0]; return [(b[0] * A[1][1] - A[0][1] * b[1]) / d, (A[0][0] * b[1] - b[0] * A[1][0]) / d]; };
    const x = solve2(ILL.A, ILL.b), xp = solve2(ILL.A, [ILL.b[0] + ILL.db[0], ILL.b[1] + ILL.db[1]]);
    const ninf = M => Math.max(...M.map(r => r.reduce((s, v) => s + Math.abs(v), 0))), d = ILL.A[0][0] * ILL.A[1][1] - ILL.A[0][1] * ILL.A[1][0], inv = [[ILL.A[1][1] / d, -ILL.A[0][1] / d], [-ILL.A[1][0] / d, ILL.A[0][0] / d]];
    const kappa = ninf(ILL.A) * ninf(inv), relB = Math.max(...ILL.db.map(Math.abs)) / Math.max(...ILL.b.map(Math.abs)), relX = Math.max(Math.abs(xp[0] - x[0]), Math.abs(xp[1] - x[1])) / Math.max(...x.map(Math.abs));
    return { x, xp, kappa, relB, relX, amp: relX / relB };
  }
  VCS.linsys = { A0, B0, lu, lup, solveLU, pitfall, iterate, sorSweep, ILL, conditioning };

  VCS.defineTopic('lu-iterative', {
    tagline: 'Solve Ax = b the way computers do: factor A = LU once and reuse it, <b>pivot</b> to dodge catastrophic rounding, or iterate with <b>Jacobi</b>, <b>Gauss–Seidel</b> and <b>SOR</b> for large sparse systems — and measure how <b>ill-conditioning</b> amplifies tiny errors into big ones.',
    A: {
      what: 'Direct methods solve Ax = b exactly (up to rounding) in a finite number of steps. Gaussian elimination records its multipliers in a unit lower-triangular L and leaves an upper-triangular U, so A = LU (Doolittle); solving then takes a forward substitution Ly = b and a back substitution Ux = y, and the factorisation (O(n³)) can be reused for many right-hand sides (O(n²) each). If a pivot is zero or tiny, elimination fails or multiplies rounding errors enormously; partial pivoting swaps rows to put the largest available entry on the diagonal, giving PA = LU (LUP). Iterative methods start from a guess and improve it: Jacobi updates every component from the previous iterate, Gauss–Seidel uses new values as soon as they are computed, and successive over-relaxation (SOR) extrapolates the Gauss–Seidel update by a factor ω (1 < ω < 2) to accelerate it. They converge for any start if the iteration matrix has spectral radius < 1 — guaranteed, for example, when A is strictly diagonally dominant (Jacobi, Gauss–Seidel) or symmetric positive definite (Gauss–Seidel, SOR with 0 < ω < 2) — and need only matrix–vector work, ideal for huge sparse systems from PDEs. The condition number κ(A) = ‖A‖‖A⁻¹‖ bounds how much relative errors in b (or A) can be amplified in x: with κ ≈ 10ᵏ you may lose k significant digits.',
      why: 'Linear systems are inside almost every numerical computation — finite elements, circuits, regression, implicit ODE steps. Reusing factorisations, pivoting for stability, iterating for scale and checking conditioning decide whether results are fast and trustworthy.',
      problem: 'Solve Ax = b accurately and efficiently, for small dense or huge sparse matrices, and know how reliable the answer is.',
      where: 'Finite-element and finite-difference solvers, circuit simulation (SPICE), least squares, computer graphics, machine learning (normal equations, Gaussian processes), economics input–output models.',
      happens: 'Dense: LUP factorise → forward/back substitute → reuse for new b. Sparse/large: choose Jacobi/GS/SOR (or CG) → iterate until the residual is small. Always: estimate κ(A) to judge accuracy.',
      model: '<b>Solving a crossword:</b> a direct method fills it methodically row by row and finishes; an iterative method pencils in guesses everywhere and keeps correcting them using the crossing answers — Gauss–Seidel uses each corrected letter immediately, Jacobi waits for the next pass. If two clues are almost identical (nearly parallel lines), a tiny change in a clue changes the answer a lot — that is ill-conditioning.',
      outcomes: ['Factor A = LU and solve by forward/back substitution.', 'Apply partial pivoting and explain why it is needed.', 'Run Jacobi, Gauss–Seidel and SOR iterations.', 'State convergence conditions (diagonal dominance, spectral radius).', 'Choose ω for SOR.', 'Compute and interpret a condition number.']
    },
    B: {
      title: 'Three equations, two philosophies',
      story: 'The system 4x − 2y + z = 11, −2x + 4y − 2z = −16, x − 2y + 4z = 17 has the solution (1, −2, 3). Elimination records multipliers −0.5 and 0.25 in L and produces an upper-triangular U; forward and back substitution then solve it in a few operations, and the same L and U solve any other right-hand side. Next, a cautionary tale: solving εx + y = 1, x + y = 2 with ε = 10⁻⁵ in 4-digit arithmetic without pivoting divides by ε, wipes out the information in the second equation and returns x = 0 — badly wrong — while swapping the rows first gives the correct x ≈ 1, y ≈ 1. Because the matrix is symmetric positive definite (and weakly diagonally dominant), the iterations converge from zero: Jacobi slowly (154 iterations to a residual of 10⁻¹⁰), Gauss–Seidel in 22, and SOR with ω ≈ 1.1 in 18 — the ω sweep shows a sharp minimum. Finally, two nearly parallel lines x + y = 2 and x + 1.001y = 2.001: changing the right-hand side by 0.05% moves the solution from (1, 1) to (0, 2) — the condition number of about 4,000 explains the amplification.',
      life: [['🧩', 'Methodical vs guess-and-correct crossword', 'Direct vs iterative.'], ['📐', 'Two nearly parallel roads', 'Ill-conditioning.'], ['🔁', 'Using new information immediately', 'Gauss–Seidel.'], ['🏃', 'Overshooting slightly to arrive sooner', 'SOR.'], ['🏗️', 'Pre-cut parts reused for many builds', 'LU reuse.']],
      tech: [['LU', 'A = LU', ''], ['Pivoting', 'PA = LU', ''], ['Jacobi', 'All from old values', ''], ['Gauss–Seidel', 'Newest values', ''], ['κ(A)', '‖A‖‖A⁻¹‖', '']],
      map: [['Methodical filling', 'Elimination', ''], ['Pencil guesses', 'Iterates', ''], ['Overshoot', 'ω > 1', ''], ['Similar clues', 'Large κ', '']],
      reality: 'Libraries (LAPACK) use blocked LUP with partial pivoting for dense systems; large sparse systems use preconditioned Krylov methods (conjugate gradients, GMRES), with Jacobi/Gauss–Seidel mostly as smoothers or preconditioners.'
    },
    C: {
      intro: 'Factor once, or iterate cheaply.',
      math: `<div class="formula">A = LU (PA = LU with pivoting) &nbsp;&nbsp; Ly = b, Ux = y &nbsp;&nbsp; Jacobi: xᵢ⁽ᵏ⁺¹⁾ = (bᵢ − Σⱼ≠ᵢ aᵢⱼxⱼ⁽ᵏ⁾)/aᵢᵢ</div>
        <div class="formula" style="font-size:1rem">Gauss–Seidel uses xⱼ⁽ᵏ⁺¹⁾ for j < i &nbsp;&nbsp; SOR: xᵢ ← (1 − ω)xᵢ + ω·x̃ᵢ(GS) &nbsp;&nbsp; ‖δx‖/‖x‖ ≤ κ(A)·‖δb‖/‖b‖, κ = ‖A‖‖A⁻¹‖</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Choosing a linear solver', desc: 'Small dense systems use LUP factorisation with forward and back substitution; large sparse systems use iterative methods whose convergence depends on the iteration matrix; conditioning bounds the attainable accuracy in either case.',
        nodes: [['a', 10, 70, 140, 60, 'Ax = b', 'size? sparsity?', 'slate'], ['d', 190, 10, 180, 56, 'LUP factorisation', 'O(n³), pivoting', 'blue'], ['s', 410, 10, 200, 56, 'Substitution', 'O(n²) per b', 'blue'], ['i', 190, 130, 180, 56, 'Jacobi / Gauss–Seidel', 'O(nnz) per sweep', 'purple'], ['w', 410, 130, 200, 56, 'SOR', 'choose ω', 'purple'], ['k', 660, 70, 190, 60, 'Condition number', 'digits lost ≈ log₁₀κ', 'amber'], ['x', 890, 70, 190, 60, 'Solution', 'with error bound', 'green']],
        edges: [['a', 'd', 'dense'], ['d', 's', ''], ['a', 'i', 'sparse'], ['i', 'w', ''], ['s', 'k', ''], ['w', 'k', ''], ['k', 'x', '']]
      },
      legend: [['blue', 'Direct'], ['purple', 'Iterative'], ['amber', 'Accuracy'], ['green', 'Result']]
    },
    D: {
      intro: 'Watch elimination fill L with multipliers and U with zeros below the diagonal, solve by substitution, see 4-digit arithmetic ruin an unpivoted solve, race Jacobi and Gauss–Seidel (and SOR with your ω), watch the iterates zig-zag towards a 2D solution, and see two nearly parallel lines swing their intersection when one is nudged.',
      whatif: 'Push ω above about 1.9: SOR slows down again, and at ω ≥ 2 it diverges. Set ω = 1: SOR is exactly Gauss–Seidel.',
      reality: 'Every factor, iterate, residual and condition number is computed from the matrices shown; the pitfall really rounds to 4 significant digits after each operation.'
    },
    E: [
      ['LU factorisation', 'Store multipliers in L, eliminate into U.', 'Reusable factors.', 'Doolittle', 'A', 'L, U', 'Solve.'],
      ['Substitution', 'Ly = b forward; Ux = y backward.', 'Cheap solves.', 'Triangular solves', 'L, U, b', 'x', 'Pivoting.'],
      ['Pivoting', 'Swap rows to use the largest pivot.', 'Stability.', 'Partial pivoting', 'A', 'PA = LU', 'Iterate.'],
      ['Jacobi and Gauss–Seidel', 'Sweep through equations.', 'Large sparse systems.', 'Diagonal dominance', 'A, b, x₀', 'Converging iterates', 'Accelerate.'],
      ['SOR', 'Over-relax with ω.', 'Fewer iterations.', 'Relaxation', 'ω', 'Iteration count', 'Accuracy.'],
      ['Conditioning', 'κ(A) amplifies relative errors.', 'Trust in results.', 'Condition number', 'A', 'Error bound', 'Report.']
    ],
    F: [
      { term: 'LU decomposition', alias: ['lu decomposition', 'lu factorisation', 'lu factorization', 'doolittle', 'crout', 'forward substitution', 'back substitution'], def: 'A = LU with L unit lower-triangular and U upper-triangular.', purpose: 'Solve many right-hand sides cheaply.', how: 'Multipliers of elimination fill L.', example: 'L₂₁ = −0.5.', related: 'Gaussian elimination', deep: '<p>Factor O(n³) once; each solve O(n²).</p>' },
      { term: 'Partial pivoting', alias: ['pivoting', 'partial pivoting', 'lup', 'plu', 'pivot', 'row interchange'], def: 'Swap rows so the largest available entry is the pivot.', purpose: 'Avoid division by small numbers and error growth.', how: 'PA = LU with a permutation P.', example: 'ε = 10⁻⁵ system.', related: 'Stability', deep: '<p>Multipliers then satisfy |m| ≤ 1.</p>' },
      { term: 'Jacobi method', alias: ['jacobi', 'jacobi iteration', 'simultaneous displacement'], def: 'Each component updated from the previous iterate only.', purpose: 'Simple, parallel iteration.', how: 'xᵢ = (bᵢ − Σ aᵢⱼxⱼ)/aᵢᵢ with old x.', example: 'Converges for diagonally dominant A.', related: 'Gauss–Seidel', deep: '<p>Converges iff spectral radius of D⁻¹(L + U) < 1.</p>' },
      { term: 'Gauss–Seidel method', alias: ['gauss seidel', 'gauss-seidel', 'successive displacement'], def: 'Uses each new component immediately.', purpose: 'Faster than Jacobi (often ≈ 2×).', how: 'Sequential sweep with newest values.', example: '22 iterations vs Jacobi’s 154 here.', related: 'SOR', deep: '<p>Converges for SPD and diagonally dominant matrices.</p>' },
      { term: 'SOR', alias: ['sor', 'successive over relaxation', 'over-relaxation', 'relaxation factor', 'omega'], def: 'Gauss–Seidel step scaled by ω and blended with the old value.', purpose: 'Accelerate convergence.', how: 'x ← (1 − ω)x + ω x̃.', example: 'Optimal ω ≈ 1.1–1.2 here.', related: 'Gauss–Seidel (ω = 1)', deep: '<p>Converges only for 0 < ω < 2 (SPD).</p>' },
      { term: 'Condition number', alias: ['condition number', 'ill-conditioned', 'ill conditioned', 'kappa', 'well-conditioned'], def: 'κ(A) = ‖A‖‖A⁻¹‖.', purpose: 'Sensitivity of x to data errors.', how: 'Relative error in x ≤ κ × relative error in b.', example: 'κ ≈ 4,000 for nearly parallel lines.', related: 'Rounding', deep: '<p>About log₁₀κ significant digits can be lost.</p>' }
    ],
    G: function () {
      const S = VCS.linsys, F = S.lu(), sol = S.solveLU(F.L, F.U, S.B0), Pf = S.pitfall(), J = S.iterate('jacobi'), GS = S.iterate('gs'), sw = S.sorSweep(), best = sw.reduce((a, b) => (b.its < a.its ? b : a)), K = S.conditioning(), M = m => m.map(r => '[' + r.map(v => (+v.toFixed(4)).toString().padStart(7)).join(' ') + ' ]').join('\n');
      return {
        intro: 'A = [[4, −2, 1], [−2, 4, −2], [1, −2, 4]], b = (11, −16, 17).',
        steps: [
          ['Elimination multipliers', `<div class="calc">${F.steps.map(s => `m${s.i + 1}${s.k + 1} = ${s.m.toFixed(4)}`).join(', ')}</div>`],
          ['L and U', `<div class="calc">L =\n${M(F.L)}\nU =\n${M(F.U)}</div>`],
          ['Substitution', `<div class="calc">Ly = b: y = (${sol.y.map(v => v.toFixed(4)).join(', ')})\nUx = y: x = (${sol.x.map(v => v.toFixed(4)).join(', ')})</div>`],
          ['Small pivot, 4 digits', `<div class="calc">exact x = (${Pf.exact.map(v => v.toFixed(6)).join(', ')})\nno pivoting (m = ${Pf.naive[2]}): x = (${Pf.naive[0]}, ${Pf.naive[1]})\nwith pivoting (m = ${Pf.pivot[2]}): x = (${Pf.pivot[0]}, ${Pf.pivot[1]})</div>`],
          ['Iterations to residual 10⁻¹⁰', `<div class="calc">Jacobi ${J.length - 1}, Gauss–Seidel ${GS.length - 1}, SOR best ω = ${best.w} → ${best.its}\nGS iterate 1: (${GS[1].x.map(v => v.toFixed(4)).join(', ')})</div>`],
          ['Conditioning', `<div class="calc">x = (${K.x.map(v => v.toFixed(3)).join(', ')}); with b + δb: (${K.xp.map(v => v.toFixed(3)).join(', ')})\nκ∞ = ${K.kappa.toFixed(0)}; relative change in b ${(K.relB * 100).toFixed(3)}% → in x ${(K.relX * 100).toFixed(0)}% (×${K.amp.toFixed(0)})</div>`]
        ],
        result: `<p>x = (${sol.x.map(v => v.toFixed(0)).join(', ')}). Jacobi needs ${J.length - 1} iterations, Gauss–Seidel ${GS.length - 1}, SOR ${best.its} at ω = ${best.w}. Pivoting rescues the ε-system; κ ≈ ${K.kappa.toFixed(0)} amplifies a 0.05% data change ×${K.amp.toFixed(0)}.</p>`,
        interpret: 'Pivoting and conditioning are different problems: pivoting fixes a bad algorithm; a large κ is a property of the problem itself, which no algorithm can fix.',
        tryit: ['One Jacobi step from 0 for 4x − y = 3, −x + 4y = 3?', '<div class="calc">x = 3/4, y = 3/4 → <span class="hl">(0.75, 0.75)</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Direct vs iterative', head: ['', 'LU / LUP', 'Jacobi / Gauss–Seidel / SOR'], rows: [['Cost', 'O(n³) factor, O(n²) per solve', 'O(nnz) per sweep × iterations'], ['Memory', 'Fill-in in L, U', 'Just A and vectors'], ['Accuracy', 'To rounding (with pivoting)', 'To chosen tolerance'], ['Convergence', 'Always (non-singular)', 'Needs ρ(iteration matrix) < 1'], ['Best for', 'Small/medium dense', 'Large sparse']] },
        { title: 'Convergence conditions', head: ['Method', 'Sufficient condition'], rows: [['Jacobi', 'Strict diagonal dominance'], ['Gauss–Seidel', 'Strict diagonal dominance or symmetric positive definite'], ['SOR', 'Symmetric positive definite and 0 < ω < 2'], ['Any', 'Spectral radius of iteration matrix < 1']] }
      ],
      choose: { options: ['LUP factorisation', 'Gauss–Seidel / SOR', 'Rethink the model'], questions: [['10 × 10 dense system, solve for 500 right-hand sides', [3, 0, 0], [1, 0, 0], 'Reuse factors.'], ['1,000,000 unknowns from a PDE grid, mostly zeros', [0, 3, 0], [0, 1, 0], 'Iterative.'], ['κ(A) ≈ 10¹⁵ in double precision', [0, 0, 3], [0, 0, 1], 'Ill-posed.']] }
    },
    I: {
      adv: [['LU reuse', 'Many right-hand sides.'], ['Pivoting stability', 'Bounded multipliers.'], ['Iterative scalability', 'Sparse systems.'], ['Error estimates', 'Residual, κ.']],
      dis: [['O(n³) direct cost', 'Large n.'], ['Iterations may diverge', 'Conditions needed.'], ['ω tuning', 'SOR.']],
      lim: [['Ill-conditioning', 'No method fixes it.'], ['Fill-in', 'Sparse LU.'], ['Slow convergence', 'Needs preconditioning.']],
      apps: [['Finite elements', ''], ['Circuit simulation', ''], ['Least squares', ''], ['PDE solvers', '']]
    },
    J: {
      defs: [['LU decomposition', `A = ${kw('LU')} with triangular factors.`], ['Partial pivoting', `Swap rows so the ${kw('largest pivot')} is used.`], ['Condition number', `${kw('κ = ‖A‖‖A⁻¹‖')}.`]],
      two: [['Gauss–Seidel vs Jacobi?', `<p>GS uses ${kw('new values immediately')}.</p>`], ['Why pivot?', `<p>Avoid ${kw('small pivots')} that amplify rounding errors.</p>`], ['Sufficient condition for Jacobi convergence?', `<p>${kw('Strict diagonal dominance')}.</p>`]],
      five: [['Find the LU decomposition of a 3 × 3 matrix and solve for a given b.', '<p>Multipliers, L, U, forward and back substitution.</p>'], ['Perform three Gauss–Seidel iterations and compare with Jacobi.', '<p>Tables of iterates.</p>']],
      ten: [['Discuss direct and iterative methods for linear systems: LU with pivoting, Jacobi, Gauss–Seidel, SOR, convergence and conditioning, with worked examples.', '<p>Theory + examples.</p>']],
      numerical: [['‖A‖∞ = 4, ‖A⁻¹‖∞ = 250: κ?', '<div class="calc"><span class="hl">1000</span> → lose ≈ 3 digits</div>'], ['Is [[3, 1], [1, 2]] diagonally dominant?', '<div class="calc">3 > 1 and 2 > 1 → <span class="hl">yes</span></div>']],
      marks: '<ul class="mb-0"><li>Method: 3.</li><li>Computation: 5.</li><li>Convergence/accuracy discussion: 2.</li></ul>',
      keywords: ['LU', 'Doolittle', 'pivoting', 'forward substitution', 'back substitution', 'Jacobi', 'Gauss–Seidel', 'SOR', 'diagonal dominance', 'condition number']
    },
    K: [
      { t: 'mcq', q: 'In Doolittle LU, L has…', o: ['Ones on the diagonal and the multipliers below', 'Zeros on the diagonal', 'The pivots on the diagonal', 'Random entries'], a: 0, why: 'Unit lower-triangular.', no: [null, 'No.', 'U has pivots.', 'No.'] },
      { t: 'num', q: 'A = [[2, 1], [6, 5]]: the multiplier l₂₁?', a: 3, tol: 0, why: '6/2.' },
      { t: 'tf', q: 'True or false: Gauss–Seidel always converges for any matrix.', a: false, why: 'Needs conditions (e.g. diagonal dominance, SPD).' },
      { t: 'num', q: 'One Jacobi step from (0, 0) for 5x + y = 10, x + 4y = 8: the new x?', a: 2, tol: 0, why: '10/5.' },
      { t: 'mcq', q: 'SOR with ω = 1 is…', o: ['Jacobi', 'Gauss–Seidel', 'Divergent', 'LU'], a: 1, why: 'No relaxation.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'fill', q: 'Swapping rows to use the largest pivot is called partial ____.', a: ['pivoting'], why: 'Pivoting.' },
      { t: 'scn', q: 'κ(A) ≈ 10⁸ and data are known to 6 digits. The solution is…', o: ['Accurate to 6 digits', 'Possibly meaningless', 'Exact', 'Improved by pivoting'], a: 1, why: 'Could lose 8 digits.', no: ['No.', null, 'No.', 'Pivoting doesn’t fix κ.'] },
      { t: 'num', q: 'LU factorisation done; cost order to solve for a new b with n = 1000?', a: 1000000, tol: 0, why: 'O(n²) = 10⁶.' },
      { t: 'order', q: 'Order solving Ax = b with LU.', o: ['Factor A = LU', 'Solve Ly = b (forward)', 'Solve Ux = y (backward)', 'Check the residual'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Jacobi', 'Old values only'], ['Gauss–Seidel', 'Newest values'], ['SOR', 'Relaxation factor ω'], ['LUP', 'Row permutation']], why: 'Methods.' },
      { t: 'tf', q: 'True or false: pivoting can fix an ill-conditioned matrix.', a: false, why: 'κ is a property of A.' }
    ],
    L: { scenario: 'A simulation team asks whether to use LU or an iterative solver for their system.', model: '<p>“For small or medium dense systems I’d use <b>LUP</b> — factor once with <b>partial pivoting</b> for stability, then <b>forward/back substitution</b> for each right-hand side. For huge <b>sparse</b> systems, <b>Gauss–Seidel</b> or <b>SOR</b> (or preconditioned CG) only need matrix–vector work; they converge when the matrix is <b>diagonally dominant</b> or SPD, and ω tuning speeds SOR up. Either way I’d estimate the <b>condition number</b>: with κ ≈ 10ᵏ we lose about k digits, and no algorithm can fix that.”</p>', checklist: ['LUP', 'Pivoting', 'Substitution', 'Iterative for sparse', 'Convergence conditions', 'ω', 'Condition number'] },
    M: {
      myths: [['Gaussian elimination never needs pivoting.', 'Small pivots destroy accuracy.', ''], ['Iterative methods always converge.', 'Need ρ < 1.', ''], ['A small residual means a small error.', 'Not if κ is large.', ''], ['Larger ω is always faster.', 'Optimal ω exists; ω ≥ 2 diverges.', ''], ['Inverting A is the best way to solve.', 'LU is cheaper and more accurate.', '']],
      sheet: { def: 'Direct (LU/LUP) and iterative (Jacobi, GS, SOR) solvers; conditioning.', flow: 'factor → substitute; or iterate → residual; check κ', points: ['A = LU, PA = LU.', 'Ly = b, Ux = y.', 'GS uses new values.', 'SOR 0 < ω < 2.', 'κ = ‖A‖‖A⁻¹‖.'], keywords: ['LU', 'pivoting', 'Gauss–Seidel', 'SOR', 'κ'], formula: '‖δx‖/‖x‖ ≤ κ ‖δb‖/‖b‖' }
    }
  });
})();
