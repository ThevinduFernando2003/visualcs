/* VisualCS content — the heat equation u_t = α u_xx: physical derivation from Fourier’s law, the exact series solution, the explicit FTCS finite-difference scheme and its stability limit r = αΔt/Δx² ≤ ½ via von Neumann analysis, the implicit backward-Euler and Crank–Nicolson schemes solved with the Thomas algorithm, and accuracy against the exact solution (sections A–M). Simulation: js/viz/heat-equation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('heat-equation', {
    tagline: 'Heat flows from hot to cold at a rate set by the temperature curvature: <b>u<sub>t</sub> = α u<sub>xx</sub></b>. On a computer, replace derivatives by differences. The explicit scheme u<sub>i</sub><sup>k+1</sup> = u<sub>i</sub> + r(u<sub>i−1</sub> − 2u<sub>i</sub> + u<sub>i+1</sub>) is simple but <b>blows up if r = αΔt/Δx² &gt; ½</b>. Implicit and <b>Crank–Nicolson</b> schemes solve a tridiagonal system each step and stay stable for any r.',
    A: {
      what: '<p><b>Derivation.</b> Combine conservation of energy in a thin rod with <b>Fourier’s law</b> q = −k u<sub>x</sub> (heat flows down the gradient). This gives <b>u<sub>t</sub> = α u<sub>xx</sub></b>, where α = k/(ρc) is the diffusivity. A point colder than the average of its neighbours (u<sub>xx</sub> &gt; 0) warms up. A peak cools.</p><p><b>Problem set-up.</b> On 0 &lt; x &lt; 1 with u(0, t) = u(1, t) = 0 and a tent-shaped initial temperature of height 100, separation of variables gives u = Σ b<sub>n</sub> e<sup>−n²π²αt</sup> sin nπx with b<sub>n</sub> = 800 sin(nπ/2)/(n²π²). This exact answer is the benchmark: u(½, 0.1) ≈ 30.21.</p><p><b>Grid.</b> Use points x<sub>i</sub> = iΔx and times t<sub>k</sub> = kΔt, with u<sub>i</sub><sup>k</sup> ≈ u(x<sub>i</sub>, t<sub>k</sub>). Approximate</p><ul><li>u<sub>t</sub> ≈ (u<sub>i</sub><sup>k+1</sup> − u<sub>i</sub><sup>k</sup>)/Δt (forward difference),</li><li>u<sub>xx</sub> ≈ (u<sub>i−1</sub> − 2u<sub>i</sub> + u<sub>i+1</sub>)/Δx² (central difference).</li></ul><p>Everything depends on the <b>mesh ratio r = αΔt/Δx²</b>.</p><p><b>Explicit FTCS</b> (forward time, centred space): u<sub>i</sub><sup>k+1</sup> = u<sub>i</sub><sup>k</sup> + r(u<sub>i−1</sub><sup>k</sup> − 2u<sub>i</sub><sup>k</sup> + u<sub>i+1</sub><sup>k</sup>).</p><ul><li>Each new value is computed directly. The error is O(Δt + Δx²).</li><li><b>Von Neumann stability</b>: a Fourier mode e<sup>ijθ</sup> is multiplied each step by G = 1 − 4r sin²(θ/2). Stability needs |G| ≤ 1 for every θ, which gives <b>r ≤ ½</b>.</li><li>With Δx = 0.1, r = 0.5 matches the exact u(½, 0.2) = 11.26 closely. At r = 0.6 the highest mode has G = −1.4 and the solution explodes to about 2.6 × 10⁵ in 40 steps.</li><li>The cost: halving Δx forces Δt down by 4.</li></ul><p><b>Implicit schemes.</b></p><ul><li><b>Backward Euler (BTCS)</b> evaluates the space difference at the new time: −r u<sub>i−1</sub><sup>k+1</sup> + (1 + 2r) u<sub>i</sub><sup>k+1</sup> − r u<sub>i+1</sub><sup>k+1</sup> = u<sub>i</sub><sup>k</sup>. Each step solves a <b>tridiagonal system</b> in O(n) with the <b>Thomas algorithm</b>. G = 1/(1 + 4r sin²(θ/2)), so it is <b>unconditionally stable</b>, but only first-order accurate in time.</li><li><b>Crank–Nicolson</b> averages the two time levels (θ = ½). It is second order in both Δt and Δx and unconditionally stable, with G = (1 − 2r sin²)/(1 + 2r sin²). For large r, G → −1 on sharp features, which can cause small oscillations.</li><li>Example with r = 2 and 20 steps to t = 0.4: exact u(½) = 1.564, CN gives 1.609, backward Euler 2.288.</li></ul>',
      why: 'Diffusion is everywhere — heat, pollutants, option prices, image smoothing — and the stability limit r ≤ ½ is the first real lesson in why a reasonable-looking numerical method can fail.',
      problem: 'Predict how temperature evolves in a body, exactly where possible and numerically otherwise, without the numerics going unstable.',
      where: 'Thermal design of electronics and buildings, metallurgy, drug diffusion, groundwater flow, Black–Scholes option pricing, image denoising (heat-kernel smoothing).',
      happens: 'Model (Fourier’s law + energy balance) → boundary and initial conditions → choose Δx, Δt → compute r → explicit if r ≤ ½, else implicit (Thomas) or Crank–Nicolson → compare with exact or refine.',
      model: '<b>Averaging with neighbours:</b> every second each point moves a fraction r of the way towards the average of its two neighbours. If r is too large, points overshoot the average and start see-sawing more each step.',
      outcomes: ['Derive the heat equation from Fourier’s law.', 'Write the exact series solution for zero-end conditions.', 'Apply the explicit FTCS scheme.', 'Derive the stability condition r ≤ ½ by von Neumann analysis.', 'Set up backward Euler and Crank–Nicolson as tridiagonal systems.', 'Compare scheme accuracy and cost.']
    },
    B: {
      title: 'The simulation that exploded',
      story: 'A student modelling a cooling metal bar refined the grid tenfold to get a smoother curve but kept the same time step. After a few hundred steps the temperature read −10¹⁸ °C. The ratio r = αΔt/Δx² had jumped from 0.2 to 20, far past the explicit limit of ½. Switching to Crank–Nicolson allowed the large time step and matched the exact series to three digits.',
      life: [['☕', 'Coffee cooling', 'Diffusion.'], ['🍳', 'Pan handle heating', 'Rod with source.'], ['🧊', 'Ice melting', 'Heat + phase change.'], ['🌫️', 'Ink in water', 'Same PDE.'], ['📷', 'Blurring a photo', 'Heat kernel.']],
      tech: [['Thermal FEM', 'Implicit time stepping', ''], ['Black–Scholes', 'Crank–Nicolson standard', ''], ['Image processing', 'Diffusion filters', ''], ['Climate models', 'Implicit vertical diffusion', '']],
      map: [['Neighbour averaging', 'Central difference', ''], ['Step size', 'r', ''], ['Overshoot', 'Instability', ''], ['Solving all at once', 'Implicit system', '']],
      reality: 'Crank and Nicolson published their scheme in 1947 while computing heat flow by hand-operated desk calculators.'
    },
    C: {
      intro: 'Stencils and amplification factors.',
      math: `<div class="formula">u_t = α u_xx · r = αΔt/Δx² · exact: u = Σ bₙ e^{−n²π²αt} sin nπx</div>
        <div class="formula">FTCS: uᵢ^{k+1} = uᵢ + r(uᵢ₋₁ − 2uᵢ + uᵢ₊₁) · G = 1 − 4r sin²(θ/2) · stable ⇔ r ≤ ½</div>
        <div class="formula">θ-scheme: −θr uᵢ₋₁^{k+1} + (1 + 2θr) uᵢ^{k+1} − θr uᵢ₊₁^{k+1} = uᵢ + (1 − θ) r δ²uᵢ · θ = 1 BTCS, θ = ½ CN</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Choosing a scheme', desc: 'Stability first, then accuracy.',
        nodes: [['g', 10, 80, 160, 60, 'Grid Δx, Δt', '', 'slate'], ['r', 230, 80, 170, 60, 'r = αΔt/Δx²', '', 'blue'], ['e', 470, 10, 240, 60, 'Explicit FTCS', 'r ≤ ½, O(Δt + Δx²)', 'amber'], ['b', 470, 150, 240, 60, 'Backward Euler', 'any r, O(Δt + Δx²)', 'purple'], ['c', 780, 80, 300, 60, 'Crank–Nicolson', 'any r, O(Δt² + Δx²), tridiagonal', 'green']],
        edges: [['g', 'r', ''], ['r', 'e', 'small r'], ['r', 'b', 'stiff'], ['r', 'c', 'accuracy']]
      },
      legend: [['amber', 'Conditional'], ['purple', 'Unconditional, 1st order'], ['green', 'Unconditional, 2nd order'], ['blue', 'Key ratio']]
    },
    D: {
      intro: 'Watch a tent of heat on a rod with ice-cold ends spread and sink, step by step, with the explicit scheme drawn over the exact series. Push r past ½ and see the highest-frequency mode see-saw and explode, then plot the amplification factor G against frequency to see why. Finally run backward Euler and Crank–Nicolson with a large time step and compare all three with the exact answer. The sliders set r and the number of grid intervals.',
      whatif: 'Set r = 0.5 exactly. Is the scheme stable? What happens to the highest mode, whose G is exactly −1?',
      reality: 'Production codes pick implicit methods for diffusion almost always, because the explicit time-step limit shrinks with the square of the grid spacing.'
    },
    E: [
      ['Model', 'Fourier’s law + energy.', 'Get u_t = αu_xx.', 'α = k/ρc', 'Physics', 'PDE', 'Exact.'],
      ['Exact', 'Series solution.', 'Benchmark.', 'u(½, 0.1) = 30.21', 'IC, BCs', 'u(x, t)', 'Discretise.'],
      ['Explicit', 'FTCS update.', 'Simple numerics.', 'r = 0.25 → 30.34', 'Grid, r', 'uᵢᵏ', 'Stability.'],
      ['Instability', 'r > ½ blows up.', 'Know the limit.', 'r = 0.6 → 10⁵', 'r', 'Oscillation', 'Analyse.'],
      ['Von Neumann', 'G(θ) per mode.', 'Prove r ≤ ½.', 'G = 1 − 4r sin²', 'Scheme', 'Condition', 'Implicit.'],
      ['Implicit / CN', 'Tridiagonal solve.', 'Any r.', 'CN 1.609 vs 1.564', 'r = 2', 'Stable u', 'Wave equation.']
    ],
    F: [
      { term: 'Heat equation', alias: ['heat equation', 'diffusion equation', 'u_t = alpha u_xx'], def: 'u_t = α u_xx.', purpose: 'Model diffusion.', how: 'Fourier’s law + conservation.', example: 'Cooling rod.', related: 'Mesh ratio', deep: '<p>Smooths any initial data instantly.</p>' },
      { term: 'Mesh ratio', alias: ['mesh ratio', 'r = αΔt/Δx²', 'courant number', 'diffusion number'], def: 'r = αΔt/Δx².', purpose: 'Controls stability and accuracy.', how: 'Compute from the grid.', example: 'Δx = 0.1, Δt = 0.005 → 0.5.', related: 'FTCS', deep: '<p>r = 1/6 cancels the leading error term of FTCS.</p>' },
      { term: 'FTCS', alias: ['ftcs', 'explicit scheme', 'forward time centred space', 'explicit method'], def: 'Forward time, centred space explicit update.', purpose: 'Simple stepping.', how: 'uᵢ + r δ²uᵢ.', example: 'r = 0.25.', related: 'Von Neumann stability', deep: '<p>Stable only for r ≤ ½.</p>' },
      { term: 'Von Neumann stability', alias: ['von neumann', 'stability analysis', 'amplification factor'], def: 'Check |G| ≤ 1 for every Fourier mode.', purpose: 'Prove stability.', how: 'Substitute e^{ijθ}.', example: 'G = 1 − 4r sin²(θ/2).', related: 'FTCS', deep: '<p>Lax equivalence: consistent + stable ⇔ convergent.</p>' },
      { term: 'Backward Euler (BTCS)', alias: ['backward euler', 'btcs', 'implicit method', 'fully implicit'], def: 'Space difference at the new time level.', purpose: 'Unconditional stability.', how: 'Tridiagonal solve.', example: 'r = 2 stable.', related: 'Crank–Nicolson', deep: '<p>Damps everything; first order in time.</p>' },
      { term: 'Crank–Nicolson', alias: ['crank-nicolson', 'crank nicolson', 'cn scheme', 'trapezoidal'], def: 'Average of explicit and implicit.', purpose: 'Second-order, stable.', how: 'θ = ½.', example: '1.609 vs exact 1.564.', related: 'Backward Euler (BTCS)', deep: '<p>Can ring for very large r on sharp data.</p>' },
      { term: 'Thomas algorithm', alias: ['thomas algorithm', 'tridiagonal', 'tdma'], def: 'O(n) Gaussian elimination for tridiagonal systems.', purpose: 'Fast implicit steps.', how: 'Forward sweep, back substitution.', example: 'Each CN step.', related: 'Crank–Nicolson', deep: '<p>Stable for diagonally dominant matrices.</p>' }
    ],
    G: function () {
      const P = VCS.pde, x = P.grid(10), u0 = x.map(P.tent), a = P.ftcs(u0, 0.25, 40), b = P.ftcs(u0, 0.5, 40), c = P.ftcs(u0, 0.6, 40), cn = P.theta(u0, 2, 20, 0.5), be = P.theta(u0, 2, 20, 1);
      return {
        intro: 'Rod 0 ≤ x ≤ 1, α = 1, tent of height 100, ends at 0; Δx = 0.1.',
        steps: [
          ['r = 0.25 (Δt = 0.0025), 40 steps → t = 0.1', `<div class="calc">FTCS u(½) = ${a[40][5].toFixed(4)} · exact ${P.heatExact(0.5, 0.1).toFixed(4)}</div>`],
          ['r = 0.5 (Δt = 0.005), 40 steps → t = 0.2', `<div class="calc">FTCS u(½) = ${b[40][5].toFixed(4)} · exact ${P.heatExact(0.5, 0.2).toFixed(4)}</div>`],
          ['r = 0.6, 40 steps → t = 0.24', `<div class="calc">FTCS u(½) = ${c[40][5].toExponential(3)} · exact ${P.heatExact(0.5, 0.24).toFixed(4)} · G(θ = π) = 1 − 4(0.6) = ${P.ampFTCS(0.6, 10, 10).toFixed(2)}</div>`],
          ['Implicit, r = 2 (Δt = 0.02), 20 steps → t = 0.4', `<div class="calc">Crank–Nicolson ${cn[20][5].toFixed(4)} · backward Euler ${be[20][5].toFixed(4)} · exact ${P.heatExact(0.5, 0.4).toFixed(4)}</div>`],
          ['Amplification at r = 2', `<div class="calc">highest mode: FTCS G = ${P.ampFTCS(2, 10, 10).toFixed(2)} · CN G = ${P.ampCN(2, 10, 10).toFixed(4)} · lowest mode CN ${P.ampCN(2, 1, 10).toFixed(4)} vs exact e^{−π²Δt} = ${Math.exp(-(Math.PI ** 2) * 0.02).toFixed(4)}</div>`]
        ],
        result: '<p>Within the limit FTCS tracks the exact solution; past it the top mode grows by 1.4 per step. Implicit schemes take ten-times-larger steps safely.</p>',
        interpret: 'Stability is about the worst mode, not the typical one: the sawtooth mode sets the limit.',
        tryit: ['Largest stable Δt for Δx = 0.02, α = 1?', '<div class="calc">Δt ≤ ½·0.0004 = <span class="hl">0.0002</span></div>'],
        verify: { a: +a[40][5].toFixed(5), b: +b[40][5].toFixed(5), blow: Math.abs(c[40][5]) > 1e4, cn: +cn[20][5].toFixed(5), be: +be[20][5].toFixed(5), e1: +P.heatExact(0.5, 0.1).toFixed(5), e2: +P.heatExact(0.5, 0.2).toFixed(5), e4: +P.heatExact(0.5, 0.4).toFixed(5), g: +P.ampFTCS(0.6, 10, 10).toFixed(6) }
      };
    },
    H: {
      tables: [
        { title: 'Schemes for u_t = αu_xx', head: ['Scheme', 'Stability', 'Order', 'Cost per step'], rows: [['FTCS (explicit)', 'r ≤ ½', 'O(Δt + Δx²)', 'O(n)'], ['Backward Euler', 'All r', 'O(Δt + Δx²)', 'O(n) Thomas'], ['Crank–Nicolson', 'All r', 'O(Δt² + Δx²)', 'O(n) Thomas'], ['Richardson (leapfrog)', 'Never', '—', '—']] },
        { title: 'FTCS at x = ½, Δx = 0.1, 40 steps', head: ['r', 'Time', 'FTCS', 'Exact'], rows: [['0.25', '0.10', '30.34', '30.21'], ['0.50', '0.20', '11.26', '11.26'], ['0.60', '0.24', '≈ 2.6 × 10⁵', '7.59']] },
        { title: 'Amplification of the highest mode (θ = π)', head: ['r', 'FTCS', 'BTCS', 'CN'], rows: [['0.25', '0', '0.5', '0.33'], ['0.5', '−1', '0.33', '0'], ['2', '−7', '0.11', '−0.6']] }
      ],
      choose: { options: ['Explicit FTCS', 'Crank–Nicolson', 'Backward Euler'], questions: [['Coarse grid, short run, easy code', [3, 1, 0], [1, 0, 0], 'r small enough.'], ['Fine grid, smooth data, accuracy matters', [0, 3, 1], [0, 1, 0], 'Second order.'], ['Very large steps, rough initial data, no oscillation', [0, 1, 3], [0, 0, 1], 'L-stable damping.']] }
    },
    I: {
      adv: [['Explicit is simple', 'No systems.'], ['Implicit is robust', 'Any time step.'], ['Exact benchmark exists', 'Series solution.'], ['Tridiagonal is cheap', 'O(n).']],
      dis: [['Explicit step limit', 'Δt ∝ Δx².'], ['Implicit needs solves', 'More code.'], ['CN can ring', 'Large r, sharp data.']],
      lim: [['1D shown', '2D/3D need sparse solvers or ADI.'], ['Linear constant α', 'Nonlinear needs iteration.'], ['Uniform grid', 'Adaptivity is harder.']],
      apps: [['Thermal design', ''], ['Option pricing', ''], ['Diffusion of pollutants', ''], ['Image smoothing', '']]
    },
    J: {
      defs: [['Mesh ratio', `${kw('r = αΔt/Δx²')}; governs stability.`], ['Unconditional stability', `Stable for ${kw('every')} Δt.`], ['Crank–Nicolson', `${kw('Average')} of explicit and implicit differences; second order.`]],
      two: [['State the FTCS update.', '<p>uᵢ + r(uᵢ₋₁ − 2uᵢ + uᵢ₊₁).</p>'], ['Why r ≤ ½?', '<p>|1 − 4r| ≤ 1 for the highest mode.</p>'], ['Why use the Thomas algorithm?', '<p>Implicit systems are tridiagonal: O(n).</p>']],
      five: [['Derive the stability condition for FTCS by von Neumann analysis.', '<p>G = 1 − 4r sin²(θ/2).</p>'], ['Formulate one Crank–Nicolson step as a linear system.', '<p>Tridiagonal with 1 + r on the diagonal.</p>']],
      ten: [['Solve the heat equation on a rod exactly and numerically; compare FTCS, backward Euler and Crank–Nicolson for stability and accuracy.', '<p>Full answer.</p>']],
      numerical: [['r for α = 1, Δx = 0.1, Δt = 0.004?', '<div class="calc"><span class="hl">0.4</span></div>'], ['FTCS G at θ = π for r = 0.4?', '<div class="calc"><span class="hl">−0.6</span></div>'], ['Max stable Δt for Δx = 0.05?', '<div class="calc"><span class="hl">0.00125</span></div>']],
      marks: '<ul class="mb-0"><li>Scheme: 3.</li><li>Stability: 4.</li><li>Comparison: 3.</li></ul>',
      keywords: ['heat equation', 'diffusivity', 'Fourier’s law', 'series solution', 'finite difference', 'FTCS', 'explicit', 'mesh ratio', 'r ≤ ½', 'von Neumann', 'amplification factor', 'backward Euler', 'Crank–Nicolson', 'tridiagonal', 'Thomas algorithm']
    },
    K: [
      { t: 'num', q: 'r = αΔt/Δx² for α = 1, Δt = 0.002, Δx = 0.1?', a: 0.2, tol: 0.001, why: '0.002/0.01.' },
      { t: 'mcq', q: 'The explicit FTCS scheme is stable when…', o: ['r ≤ ½', 'r ≤ 1', 'always', 'r ≥ ½'], a: 0, why: '|1 − 4r| ≤ 1.', no: [null, 'Wave equation CFL.', 'Implicit only.', 'Opposite.'] },
      { t: 'tf', q: 'True or false: Crank–Nicolson is unconditionally stable for the heat equation.', a: true, why: '|G| ≤ 1 for all r.' },
      { t: 'tf', q: 'True or false: halving Δx in FTCS lets you keep the same Δt.', a: false, why: 'r quadruples.' },
      { t: 'fill', q: 'Each implicit step solves a ____ linear system.', a: ['tridiagonal'], why: 'Three-point stencil.' },
      { t: 'num', q: 'FTCS amplification of the highest mode (θ = π) for r = 0.6?', a: -1.4, tol: 0.001, why: '1 − 4(0.6).' },
      { t: 'mcq', q: 'Order of accuracy of Crank–Nicolson?', o: ['O(Δt² + Δx²)', 'O(Δt + Δx²)', 'O(Δt + Δx)', 'O(Δt²)'], a: 0, why: 'Centred in time.', no: [null, 'FTCS/BTCS.', 'No.', 'Space too.'] },
      { t: 'match', q: 'Match the scheme to its property.', o: [['FTCS', 'Conditionally stable'], ['Backward Euler', 'Stable, first order in time'], ['Crank–Nicolson', 'Stable, second order'], ['Thomas algorithm', 'O(n) tridiagonal solve']], why: 'Properties.' },
      { t: 'scn', q: 'Your explicit simulation oscillates wildly after refining the grid. Best fix?', o: ['Reduce Δt so r ≤ ½, or switch to an implicit scheme', 'Refine the grid more', 'Use single precision', 'Increase α'], a: 0, why: 'r exceeded ½.', no: [null, 'Worse.', 'Irrelevant.', 'Worse.'] },
      { t: 'order', q: 'Order one Crank–Nicolson step.', o: ['Compute the right-hand side from uᵏ', 'Build the tridiagonal matrix', 'Forward-sweep (Thomas)', 'Back-substitute', 'Apply boundary values'], why: 'Procedure.' }
    ],
    L: { scenario: 'Explain how to solve the heat equation numerically and why stability matters.', model: '<p>“The heat equation u<sub>t</sub> = αu<sub>xx</sub> comes from Fourier’s law and energy balance; with zero-temperature ends its exact solution is a decaying sine series. Numerically, put a grid on x and t. <b>FTCS</b> uses a forward difference in time and a central difference in space: u<sub>i</sub><sup>k+1</sup> = u<sub>i</sub> + r(u<sub>i−1</sub> − 2u<sub>i</sub> + u<sub>i+1</sub>), r = αΔt/Δx². Von Neumann analysis gives the mode factor G = 1 − 4r sin²(θ/2), so |G| ≤ 1 requires <b>r ≤ ½</b>; at r = 0.6 the sawtooth mode grows by 1.4 every step. <b>Backward Euler</b> and <b>Crank–Nicolson</b> evaluate the space difference implicitly, solving a tridiagonal system by the Thomas algorithm each step, and are stable for any r; CN is second order in time, so with r = 2 it gives 1.609 against the exact 1.564.”</p>', checklist: ['Derivation', 'Exact solution', 'FTCS', 'Mesh ratio', 'Von Neumann', 'r ≤ ½', 'Implicit schemes', 'Thomas', 'Comparison'] },
    M: {
      myths: [['Smaller Δx always improves an explicit run.', 'Only if Δt shrinks as Δx².', ''], ['Implicit means inaccurate.', 'CN is second order.', ''], ['Stable means accurate.', 'Backward Euler is stable but diffusive.', ''], ['Instability is a bug in code.', 'It is a property of the scheme.', ''], ['r = ½ is unsafe.', 'It is the boundary; still stable.', '']],
      sheet: { def: 'u_t = αu_xx; r = αΔt/Δx².', flow: 'grid → r → FTCS (r ≤ ½) or implicit (Thomas) → compare with series', points: ['FTCS: uᵢ + rδ²uᵢ.', 'G = 1 − 4r sin²(θ/2).', 'Stable iff r ≤ ½.', 'BTCS: any r, 1st order.', 'CN: any r, 2nd order.', 'Thomas: O(n).'], keywords: ['FTCS', 'r ≤ ½', 'von Neumann', 'Crank–Nicolson'], formula: 'uᵢᵏ⁺¹ = uᵢᵏ + r(uᵢ₋₁ᵏ − 2uᵢᵏ + uᵢ₊₁ᵏ)' }
    }
  });
})();
