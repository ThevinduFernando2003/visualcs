/* VisualCS content — Laplace’s equation u_xx + u_yy = 0: steady-state temperature and potential, the mean-value property and maximum principle, the exact sinh–sine series on a square plate, the five-point finite-difference stencil, and Jacobi, Gauss–Seidel and SOR iterations with convergence rates and the optimal relaxation factor (sections A–M). Simulation: js/viz/laplace-equation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('laplace-equation', {
    tagline: 'Once heat stops changing, temperature obeys <b>u<sub>xx</sub> + u<sub>yy</sub> = 0</b>. Every interior value is the <b>average of its surroundings</b>. On a grid this becomes the five-point rule u<sub>i,j</sub> = ¼(N + S + E + W), solved by sweeping the plate again and again. <b>Jacobi</b> needs 198 sweeps on a 10 × 10 grid, <b>Gauss–Seidel</b> 109 and <b>SOR</b> with the optimal ω ≈ 1.53 only 29.',
    A: {
      what: '<p><b>Where it comes from.</b> Laplace’s equation ∇²u = u<sub>xx</sub> + u<sub>yy</sub> = 0 is the <b>elliptic</b> prototype. It describes steady temperature (heat equation with u<sub>t</sub> = 0), electrostatic potential, ideal fluid flow, and the shape of a soap film over a slightly bent wire. Solutions are called <b>harmonic</b>.</p><p><b>Key properties of harmonic functions:</b></p><ul><li><b>Mean-value property</b>: u at a point equals its average on any circle around it.</li><li><b>Maximum principle</b>: the maximum and minimum occur on the boundary. A plate with edges between 0 and 100 never exceeds 100 inside.</li><li>So a Dirichlet problem (u given on the boundary) has a <b>unique</b> solution.</li></ul><p><b>Exact solution on a square.</b> Take the unit square with u = 100 on the top edge and 0 elsewhere. Separation u = X(x)Y(y) gives X = sin nπx and Y = sinh nπy:</p><ul><li>u = Σ<sub>n odd</sub> (400/(nπ)) sin(nπx) sinh(nπy)/sinh(nπ).</li><li>By symmetry and superposition, if all four edges were 100 the plate would be 100 everywhere. Each edge therefore contributes exactly <b>25 at the centre</b>.</li><li>u(½, ¾) ≈ 54.05.</li></ul><p><b>Discretisation.</b> On a grid with spacing h, the <b>five-point stencil</b> (u<sub>i+1,j</sub> + u<sub>i−1,j</sub> + u<sub>i,j+1</sub> + u<sub>i,j−1</sub> − 4u<sub>i,j</sub>)/h² = 0 gives u<sub>i,j</sub> = ¼(sum of the four neighbours). This is a discrete mean-value property. For an n × n grid there are (n − 1)² unknowns in a large, sparse, symmetric linear system Au = b.</p><p><b>Iterative solvers:</b></p><ul><li><b>Jacobi</b>: compute every new value from the old ones. Simple and parallel, but slow; the error shrinks by about cos(π/n) per sweep.</li><li><b>Gauss–Seidel</b>: use new values as soon as they are computed. This converges about twice as fast.</li><li><b>SOR</b> (successive over-relaxation): u ← u + ω(u<sub>GS</sub> − u) with 1 &lt; ω &lt; 2 overshoots on purpose. The optimal <b>ω = 2/(1 + sin(π/n))</b> (≈ 1.528 for n = 10) cuts the sweep count from O(n²) to O(n).</li><li>With tolerance 10⁻⁴ on a 10 × 10 grid: Jacobi 198 sweeps, Gauss–Seidel 109, SOR 29. All reach the centre value 25.00.</li></ul><p>Beyond these, <b>conjugate gradients</b> and <b>multigrid</b> are faster still. Multigrid attacks smooth errors on coarser grids, where they look rough and are quickly removed.</p>',
      why: 'Equilibrium problems — steady heat, voltage, pressure, potential flow — are all Laplace or Poisson equations, and the iterative solvers here are the starting point for the sparse linear algebra inside every engineering simulation.',
      problem: 'Find the steady state of a field fixed on its boundary, exactly on simple shapes and iteratively on grids, as fast as possible.',
      where: 'Heat sinks and building walls at steady state, electrostatics and capacitor design, groundwater and potential flow, image inpainting and seamless cloning, mesh smoothing.',
      happens: 'Fix boundary values → write the five-point stencil → start from a guess → sweep (Jacobi, Gauss–Seidel or SOR) until the largest change < tolerance → check against the series or the mean-value property.',
      model: '<b>A crowd agreeing on a temperature:</b> everyone repeatedly sets their opinion to the average of their four neighbours, while people on the edge never change their minds. Eventually everyone settles. Gauss–Seidel lets people use their neighbours’ updated opinions immediately; SOR has them overshoot a little to get there faster.',
      outcomes: ['Explain where Laplace’s equation arises and why it is elliptic.', 'State the mean-value property and maximum principle.', 'Solve the square-plate problem by separation.', 'Derive the five-point stencil.', 'Run Jacobi, Gauss–Seidel and SOR.', 'Choose the optimal relaxation factor and compare convergence.']
    },
    B: {
      title: 'Hot edge, cold plate',
      story: 'A design team needed the steady temperature across a square aluminium plate heated along one edge to 100 °C with the other edges held at 0 °C. A colleague asked for the centre temperature before running any code. The answer came from symmetry: four such problems, one per heated edge, add up to a plate at 100 °C everywhere, so each contributes 25 °C at the centre. The grid solver confirmed 25.00, and switching from Jacobi to SOR cut the run from 198 sweeps to 29.',
      life: [['🌡️', 'Steady wall temperature', 'Laplace.'], ['🫧', 'Soap film on a wire', 'Harmonic surface.'], ['⚡', 'Voltage between plates', 'Potential.'], ['🗳️', 'Neighbours averaging opinions', 'Jacobi.'], ['🖼️', 'Filling a hole in a photo', 'Inpainting.']],
      tech: [['FEM/FDM solvers', 'Sparse systems', ''], ['Multigrid', 'O(n) solves', ''], ['Image editing', 'Poisson blending', ''], ['Chip thermal analysis', 'Steady heat', '']],
      map: [['Average of neighbours', 'Five-point stencil', ''], ['Edge people', 'Boundary conditions', ''], ['Using fresh opinions', 'Gauss–Seidel', ''], ['Overshooting', 'SOR ω > 1', '']],
      reality: 'Before computers, engineers solved Laplace problems with electrolytic tanks and resistor networks, using the same averaging physics in hardware.'
    },
    C: {
      intro: 'Stencil, series and solvers.',
      math: `<div class="formula">∇²u = u_xx + u_yy = 0 · uᵢ,ⱼ = ¼(uᵢ₊₁,ⱼ + uᵢ₋₁,ⱼ + uᵢ,ⱼ₊₁ + uᵢ,ⱼ₋₁)</div>
        <div class="formula">top edge 100: u = Σ_{n odd} (400/nπ) sin nπx · sinh nπy / sinh nπ · u(½, ½) = 25</div>
        <div class="formula">SOR: u ← u + ω(u_GS − u) · ω_opt = 2/(1 + sin(π/n)) · sweeps: Jacobi ~ n², GS ~ n²/2, SOR ~ n</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Iterative solvers', desc: 'Same stencil, different update order.',
        nodes: [['b', 10, 80, 170, 60, 'Boundary values', 'top 100, others 0', 'slate'], ['j', 260, 10, 230, 60, 'Jacobi', 'old values only', 'blue'], ['g', 260, 150, 230, 60, 'Gauss–Seidel', 'newest values', 'green'], ['s', 570, 80, 230, 60, 'SOR', 'overshoot by ω', 'amber'], ['c', 880, 80, 210, 60, 'Converged', 'max change < tol', 'purple']],
        edges: [['b', 'j', ''], ['b', 'g', ''], ['g', 's', '×ω'], ['j', 'c', '198'], ['s', 'c', '29']]
      },
      legend: [['blue', 'Parallel, slow'], ['green', '2× faster'], ['amber', 'O(n) sweeps'], ['purple', 'Stop rule']]
    },
    D: {
      intro: 'Heat the top edge of a square plate and watch the temperature field fill in sweep by sweep as a colour map, with Jacobi, Gauss–Seidel and SOR side by side. Plot the largest change per sweep on a log scale to compare their convergence, then check the result against the exact sinh–sine series and the mean-value property. The sliders set the grid size and the SOR factor ω.',
      whatif: 'Set ω = 1. Which method does SOR become? Now try ω = 1.95: why does it converge more slowly again?',
      reality: 'For large 3D problems, preconditioned conjugate gradients or multigrid replace SOR, solving millions of unknowns in seconds.'
    },
    E: [
      ['Model', 'Steady state: ∇²u = 0.', 'Equilibrium.', 'top 100, rest 0', 'BCs', 'Harmonic u', 'Exact.'],
      ['Exact', 'sinh–sine series.', 'Benchmark.', 'u(½, ½) = 25', 'BCs', 'Series', 'Grid.'],
      ['Stencil', 'u = ¼(N + S + E + W).', 'Discretise.', '81 unknowns (n = 10)', 'Grid', 'Linear system', 'Iterate.'],
      ['Jacobi / GS', 'Sweep until converged.', 'Solve.', '198 vs 109 sweeps', 'Guess', 'u', 'Accelerate.'],
      ['SOR', 'Over-relax by ω.', 'Speed up.', 'ω = 1.528: 29 sweeps', 'ω', 'u', 'Check.'],
      ['Check', 'Series and mean value.', 'Trust.', 'u(½, ¾) ≈ 54', 'u', 'Error', 'Applications.']
    ],
    F: [
      { term: 'Laplace’s equation', alias: ['laplace equation', 'laplace’s equation', 'laplacian', '∇²u = 0'], def: 'u_xx + u_yy = 0.', purpose: 'Steady fields.', how: 'Heat with u_t = 0.', example: 'Plate temperature.', related: 'Harmonic function', deep: '<p>Poisson’s equation adds a source: ∇²u = f.</p>' },
      { term: 'Harmonic function', alias: ['harmonic function', 'mean value property', 'mean-value property'], def: 'Solution of Laplace’s equation; equals its local averages.', purpose: 'Characterise solutions.', how: 'Average on circles.', example: 'x² − y².', related: 'Maximum principle', deep: '<p>Infinitely smooth inside the domain.</p>' },
      { term: 'Maximum principle', alias: ['maximum principle', 'max principle'], def: 'Extremes occur on the boundary.', purpose: 'Bounds, uniqueness.', how: 'Mean-value property.', example: '0 ≤ u ≤ 100 inside.', related: 'Harmonic function', deep: '<p>Discrete version holds for the five-point stencil.</p>' },
      { term: 'Five-point stencil', alias: ['five-point stencil', '5-point stencil', 'finite difference laplacian'], def: 'u_{i,j} = ¼(four neighbours).', purpose: 'Discretise ∇².', how: 'Central differences in x and y.', example: 'Error O(h²).', related: 'Jacobi iteration', deep: '<p>Gives a sparse symmetric positive-definite system.</p>' },
      { term: 'Jacobi iteration', alias: ['jacobi', 'jacobi iteration', 'jacobi method'], def: 'Update all points from old values.', purpose: 'Simple parallel solver.', how: 'Copy, average, swap.', example: '198 sweeps.', related: 'Gauss–Seidel', deep: '<p>Spectral radius cos(π/n).</p>' },
      { term: 'Gauss–Seidel', alias: ['gauss-seidel', 'gauss seidel'], def: 'Use updated values immediately.', purpose: 'Faster than Jacobi.', how: 'In-place sweep.', example: '109 sweeps.', related: 'SOR', deep: '<p>Spectral radius cos²(π/n) for this problem.</p>' },
      { term: 'SOR', alias: ['sor', 'successive over-relaxation', 'over-relaxation', 'omega'], def: 'u ← u + ω(u_GS − u), 1 &lt; ω &lt; 2.', purpose: 'Accelerate Gauss–Seidel.', how: 'ω_opt = 2/(1 + sin(π/n)).', example: '29 sweeps.', related: 'Gauss–Seidel', deep: '<p>ω ≥ 2 diverges.</p>' }
    ],
    G: function () {
      const P = VCS.pde, J = P.relax(10, 'jacobi'), G = P.relax(10, 'gs'), w = P.omegaOpt(10), S = P.relax(10, 'sor', w), F = P.relax(20, 'sor', P.omegaOpt(20), 1e-6);
      return {
        intro: 'Unit square, top edge 100, other edges 0; grid n = 10 (h = 0.1, 81 unknowns); tolerance 10⁻⁴.',
        steps: [
          ['Exact', `<div class="calc">u(½, ½) = ${P.laplaceExact(0.5, 0.5).toFixed(4)} · u(½, ¾) = ${P.laplaceExact(0.5, 0.75).toFixed(4)} · u(½, 0.9) = ${P.laplaceExact(0.5, 0.9).toFixed(4)}</div>`],
          ['Jacobi', `<div class="calc">${J.it} sweeps → u(½, ½) = ${J.u[5][5].toFixed(4)}</div>`],
          ['Gauss–Seidel', `<div class="calc">${G.it} sweeps → u(½, ½) = ${G.u[5][5].toFixed(4)}</div>`],
          ['SOR', `<div class="calc">ω_opt = 2/(1 + sin(π/10)) = ${w.toFixed(4)} → ${S.it} sweeps → u(½, ½) = ${S.u[5][5].toFixed(4)}</div>`],
          ['Refine', `<div class="calc">n = 20: u(½, ¾) = ${F.u[15][10].toFixed(4)} vs exact ${P.laplaceExact(0.5, 0.75).toFixed(4)} · residual ${P.residual(F.u).toExponential(1)}</div>`]
        ],
        result: '<p>All three solvers agree on 25 at the centre; SOR is nearly seven times faster than Jacobi here.</p>',
        interpret: 'The grid solution differs from the exact one only by the O(h²) discretisation error.',
        tryit: ['ω_opt for n = 40?', '<div class="calc">2/(1 + sin(π/40)) ≈ <span class="hl">1.855</span></div>'],
        verify: { jit: J.it, git: G.it, sit: S.it, jc: +J.u[5][5].toFixed(4), sc: +S.u[5][5].toFixed(4), w: +w.toFixed(6), ex: +P.laplaceExact(0.5, 0.5).toFixed(6), e75: +P.laplaceExact(0.5, 0.75).toFixed(4), f75: +F.u[15][10].toFixed(4), res: P.residual(F.u) }
      };
    },
    H: {
      tables: [
        { title: 'Solvers on the 10 × 10 plate (tol 10⁻⁴)', head: ['Method', 'Sweeps', 'Centre', 'Notes'], rows: [['Jacobi', '198', '25.00', 'Parallel'], ['Gauss–Seidel', '109', '25.00', 'In place'], ['SOR ω = 1.528', '29', '25.00', 'Optimal ω'], ['Direct (banded LU)', '1', '25.00', 'O(n⁴) work in 2D']] },
        { title: 'Asymptotic sweeps to reduce error by a fixed factor', head: ['Method', 'Spectral radius', 'Sweeps'], rows: [['Jacobi', 'cos(π/n)', '~ n²'], ['Gauss–Seidel', 'cos²(π/n)', '~ n²/2'], ['SOR (ω_opt)', 'ω_opt − 1', '~ n'], ['Multigrid', 'independent of n', 'O(1)']] },
        { title: 'The three prototypes at steady state', head: ['Equation', 'At steady state', 'Becomes'], rows: [['Heat u_t = α∇²u', 'u_t = 0', 'Laplace'], ['Heat with source', 'u_t = 0', 'Poisson'], ['Wave', 'time-harmonic', 'Helmholtz']] }
      ],
      choose: { options: ['Jacobi', 'SOR', 'Multigrid / CG'], questions: [['Teaching, GPU-parallel, small grid', [3, 1, 0], [1, 0, 0], 'Simple.'], ['Medium 2D grid, simple code, fast enough', [0, 3, 1], [0, 1, 0], 'Optimal ω.'], ['10⁷ unknowns in 3D', [0, 0, 3], [0, 0, 1], 'Scales.']] }
    },
    I: {
      adv: [['Simple stencil', 'Easy to code.'], ['Robust physics', 'Max principle holds.'], ['Exact benchmarks', 'Series solutions.'], ['SOR is cheap speed-up', 'One parameter.']],
      dis: [['Slow basic iterations', 'O(n²) sweeps.'], ['ω must be tuned', 'Problem dependent.'], ['Rectangles easiest', 'Curved boundaries need care.']],
      lim: [['Dirichlet shown', 'Neumann needs ghost points.'], ['2D uniform grids', 'FEM for complex shapes.'], ['Linear problems', 'Nonlinear needs Newton.']],
      apps: [['Steady heat', ''], ['Electrostatics', ''], ['Potential flow', ''], ['Image blending', '']]
    },
    J: {
      defs: [['Harmonic function', `Satisfies ${kw('∇²u = 0')}; equals local averages.`], ['Five-point stencil', `${kw('u = ¼(N + S + E + W)')}.`], ['SOR', `Gauss–Seidel ${kw('over-relaxed')} by ω.`]],
      two: [['State the maximum principle.', '<p>Extremes on the boundary.</p>'], ['Why is the centre 25 with one hot edge?', '<p>Four rotated copies sum to a uniform 100.</p>'], ['Jacobi vs Gauss–Seidel?', '<p>Old values vs newest values.</p>']],
      five: [['Solve Laplace’s equation on a square with one heated edge by separation.', '<p>sinh–sine series.</p>'], ['Compare Jacobi, Gauss–Seidel and SOR on the plate problem.', '<p>Sweep counts and rates.</p>']],
      ten: [['Derive the five-point finite-difference scheme for Laplace’s equation and discuss iterative solution methods with convergence rates and the optimal SOR factor.', '<p>Full answer.</p>']],
      numerical: [['Unknowns for n = 10?', '<div class="calc"><span class="hl">81</span></div>'], ['ω_opt for n = 10?', '<div class="calc"><span class="hl">≈ 1.528</span></div>'], ['Centre temperature, one 100 °C edge?', '<div class="calc"><span class="hl">25</span></div>']],
      marks: '<ul class="mb-0"><li>Stencil: 3.</li><li>Iterations: 4.</li><li>Convergence / ω: 3.</li></ul>',
      keywords: ['Laplace’s equation', 'elliptic', 'harmonic', 'mean-value property', 'maximum principle', 'Dirichlet problem', 'separation of variables', 'sinh', 'five-point stencil', 'Jacobi', 'Gauss–Seidel', 'SOR', 'relaxation factor', 'spectral radius', 'multigrid']
    },
    K: [
      { t: 'num', q: 'Temperature at the centre of a square plate with one edge at 100 and three at 0?', a: 25, tol: 0.01, why: 'Symmetry and superposition.' },
      { t: 'mcq', q: 'The five-point stencil sets each interior value to…', o: ['the average of its four neighbours', 'the maximum neighbour', 'the boundary value', 'the sum of neighbours'], a: 0, why: 'Discrete mean value.', no: [null, 'No.', 'No.', 'Divide by 4.'] },
      { t: 'tf', q: 'True or false: a harmonic function can have a strict maximum inside the domain.', a: false, why: 'Maximum principle.' },
      { t: 'tf', q: 'True or false: SOR with ω = 1 is the Gauss–Seidel method.', a: true, why: 'No over-relaxation.' },
      { t: 'fill', q: 'The method that uses old values for every update in a sweep is the ____ iteration.', a: ['jacobi'], why: 'Jacobi.' },
      { t: 'num', q: 'Optimal SOR factor ω = 2/(1 + sin(π/n)) for n = 10 (3 d.p.)?', a: 1.528, tol: 0.002, why: 'sin(π/10) = 0.309.' },
      { t: 'mcq', q: 'How do sweep counts scale with grid size n for optimal SOR?', o: ['~ n', '~ n²', '~ log n', 'constant'], a: 0, why: 'ρ = ω − 1 ≈ 1 − 2π/n.', no: [null, 'Jacobi/GS.', 'No.', 'Multigrid.'] },
      { t: 'match', q: 'Match the method to its update.', o: [['Jacobi', 'All from old values'], ['Gauss–Seidel', 'Newest values in place'], ['SOR', 'Over-relax the GS change'], ['Multigrid', 'Correct on coarser grids']], why: 'Updates.' },
      { t: 'scn', q: 'Your SOR run with ω = 1.98 converges slower than with ω = 1.5. Why?', o: ['ω is past the optimum, so errors oscillate and decay slowly', 'ω must be below 1', 'The stencil is wrong', 'Rounding error'], a: 0, why: 'Spectral radius rises beyond ω_opt.', no: [null, 'Under-relaxation is slower.', 'No.', 'No.'] },
      { t: 'order', q: 'Order solving the plate problem numerically.', o: ['Set boundary values on the grid', 'Initialise interior values', 'Sweep the five-point update', 'Measure the largest change', 'Stop when below tolerance'], why: 'Procedure.' }
    ],
    L: { scenario: 'Explain how to find the steady temperature of a heated plate.', model: '<p>“At steady state the heat equation reduces to Laplace’s equation u<sub>xx</sub> + u<sub>yy</sub> = 0, an elliptic problem needing boundary values all round. Its solutions are harmonic: each value is the average of its surroundings, so extremes lie on the boundary. For a unit square with the top at 100 and other edges at 0, separation gives u = Σ<sub>odd n</sub> (400/nπ) sin nπx sinh nπy / sinh nπ, and symmetry gives 25 at the centre. Numerically, the five-point stencil u<sub>i,j</sub> = ¼(four neighbours) yields a sparse system. Jacobi updates from old values (198 sweeps on a 10 × 10 grid), Gauss–Seidel uses new values at once (109), and SOR over-relaxes with ω = 2/(1 + sin(π/n)) ≈ 1.53 (29 sweeps), all converging to 25.00.”</p>', checklist: ['Steady state', 'Elliptic + BCs', 'Mean value / max principle', 'Exact series', 'Centre = 25', 'Stencil', 'Jacobi/GS/SOR', 'ω_opt'] },
    M: {
      myths: [['Laplace problems need an initial condition.', 'Only boundary values.', ''], ['Interior can be hotter than every edge.', 'Maximum principle.', ''], ['Bigger ω is always faster.', 'Optimum, then slower; ω ≥ 2 diverges.', ''], ['Jacobi and Gauss–Seidel give different answers.', 'Same fixed point.', ''], ['Iteration count does not depend on grid size.', '~ n² for Jacobi.', '']],
      sheet: { def: '∇²u = 0; harmonic = mean of surroundings.', flow: 'BCs → stencil → sweep (Jacobi/GS/SOR) → tolerance → check', points: ['uᵢⱼ = ¼(N + S + E + W).', 'Max principle.', 'One hot edge → centre 25.', 'Jacobi ~ n², GS ~ n²/2.', 'SOR ω = 2/(1 + sin π/n).', 'SOR ~ n sweeps.'], keywords: ['harmonic', 'five-point', 'Gauss–Seidel', 'SOR'], formula: 'ω_opt = 2 / (1 + sin(π/n))' }
    }
  });
})();
