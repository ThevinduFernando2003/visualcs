/* VisualCS content — PDE foundations: order, linearity and superposition, classification of second-order equations by the discriminant B² − 4AC into elliptic, parabolic and hyperbolic with characteristics, well-posed boundary and initial conditions, and separation of variables for the heat equation on a rod leading to an eigenvalue problem and a Fourier sine series (sections A–M). Simulation: js/viz/pde-classification-separation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('pde-classification-separation', {
    tagline: 'A second-order PDE A u<sub>xx</sub> + B u<sub>xy</sub> + C u<sub>yy</sub> + … = 0 is <b>elliptic</b>, <b>parabolic</b> or <b>hyperbolic</b> according to the sign of B² − 4AC. The type tells you what conditions it needs and how information travels. For linear equations on simple domains, <b>separation of variables</b> u = X(x)T(t) splits the PDE into ODEs. The boundary conditions then pick out <b>eigenvalues</b>, and superposition adds the modes into a Fourier series.',
    A: {
      what: '<p><b>Vocabulary.</b></p><ul><li>A PDE relates a function of several variables to its partial derivatives.</li><li>Its <b>order</b> is the highest derivative.</li><li>It is <b>linear</b> if u and its derivatives appear linearly. Then <b>superposition</b> holds: sums of solutions of the homogeneous equation are solutions.</li></ul><p><b>Classification.</b> For A u<sub>xx</sub> + B u<sub>xy</sub> + C u<sub>yy</sub> + (lower order) = 0, the discriminant <b>Δ = B² − 4AC</b> decides the type:</p><ul><li><b>Hyperbolic</b> (Δ &gt; 0): the wave equation u<sub>tt</sub> = c² u<sub>xx</sub>. Two families of <b>characteristics</b> dy/dx = (B ± √Δ)/(2A) carry signals at finite speed. It needs initial position and velocity.</li><li><b>Parabolic</b> (Δ = 0): the heat equation u<sub>t</sub> = α u<sub>xx</sub>. One characteristic family; disturbances spread instantly but are smoothed. It needs one initial condition plus boundary conditions.</li><li><b>Elliptic</b> (Δ &lt; 0): Laplace u<sub>xx</sub> + u<sub>yy</sub> = 0. No real characteristics; it describes equilibrium. It needs boundary conditions all round and no initial data.</li><li>With variable coefficients the type can change from region to region. For example, the Tricomi equation y u<sub>xx</sub> + u<sub>yy</sub> = 0 is elliptic for y &gt; 0 and hyperbolic for y &lt; 0.</li><li>A problem is <b>well-posed</b> (Hadamard) if a solution exists, is unique, and depends continuously on the data. The wrong conditions, such as initial data for Laplace, break this.</li></ul><p><b>Separation of variables</b>, for u<sub>t</sub> = α u<sub>xx</sub> on 0 &lt; x &lt; L with u(0, t) = u(L, t) = 0 and u(x, 0) = f(x):</p><ol><li>Try u = X(x)T(t). Then X T′ = α X″ T, so T′/(αT) = X″/X = −λ, a constant, because the left side depends only on t and the right only on x.</li><li>The space problem X″ + λX = 0, X(0) = X(L) = 0 has non-zero solutions only for <b>eigenvalues</b> λ<sub>n</sub> = (nπ/L)², with <b>eigenfunctions</b> X<sub>n</sub> = sin(nπx/L).</li><li>The time problem gives T<sub>n</sub> = e<sup>−α(nπ/L)² t</sup>.</li><li>Superposition: u = Σ b<sub>n</sub> e<sup>−α(nπ/L)² t</sup> sin(nπx/L).</li><li>The initial condition fixes b<sub>n</sub> as the <b>half-range sine coefficients</b> of f: b<sub>n</sub> = (2/L)∫₀<sup>L</sup> f sin(nπx/L) dx.</li></ol><p>For a tent-shaped initial temperature peaking at 100 on a unit rod, b<sub>n</sub> = 800 sin(nπ/2)/(n²π²). That gives b₁ ≈ 81.06, b₃ ≈ −9.01, and even modes 0. Higher modes decay like e<sup>−n²π²t</sup>, so the solution quickly looks like a single sine arch.</p><p>Changing the boundary conditions changes the eigenfunctions. Insulated ends (u<sub>x</sub> = 0) give cosines and λ₀ = 0, a constant mode.</p>',
      why: 'Classification tells you which physics you have and what data a solver needs; separation of variables is the exact method behind most textbook solutions and the benchmark for numerical solvers.',
      problem: 'Decide the nature of a second-order PDE and the conditions that make it well-posed, and solve linear PDEs on simple domains exactly.',
      where: 'Heat conduction, vibrating strings and membranes, electrostatics and steady temperature, quantum mechanics (Schrödinger), acoustics, finance (Black–Scholes is parabolic).',
      happens: 'Read off A, B, C → compute B² − 4AC → choose conditions → assume u = X·T → separate into ODEs with a constant −λ → solve the eigenvalue problem from the boundary conditions → superpose modes → fit the initial data with Fourier coefficients.',
      model: '<b>Three kinds of news:</b> a hyperbolic PDE is a shout that travels at fixed speed (wave); a parabolic one is gossip that reaches everyone immediately but fades (heat); an elliptic one is a settled agreement where every point depends on the whole boundary (equilibrium).',
      outcomes: ['Determine order and linearity of a PDE.', 'Classify second-order PDEs with B² − 4AC.', 'Find characteristic directions for hyperbolic equations.', 'Match each type to well-posed conditions.', 'Separate variables for the heat equation and solve the eigenvalue problem.', 'Build the series solution from the initial condition.']
    },
    B: {
      title: 'The equation that changed type',
      story: 'An engineering student modelled air flow over a wing and found the solver worked in one region and produced nonsense in another. The steady flow equation has coefficient (1 − M²) in front of one second derivative, where M is the Mach number. Below the speed of sound it is elliptic, like Laplace; above, it is hyperbolic, like the wave equation, with shock waves travelling along characteristics. Once the equation was classified point by point, the student switched to a method suited to each region.',
      life: [['📢', 'A shout down a corridor', 'Hyperbolic: finite speed.'], ['☕', 'Coffee cooling', 'Parabolic: diffusion.'], ['🧱', 'Settled wall temperature', 'Elliptic: equilibrium.'], ['🎸', 'Plucked string modes', 'Eigenfunctions.'], ['🎛️', 'Mixing tones', 'Superposition.']],
      tech: [['CFD', 'Type decides the scheme', ''], ['Black–Scholes', 'Parabolic', ''], ['Electrostatics', 'Elliptic', ''], ['Seismology', 'Hyperbolic', '']],
      map: [['Speed of news', 'Characteristics', ''], ['Data needed', 'Initial/boundary conditions', ''], ['Pure tones', 'Eigenfunctions', ''], ['Chord', 'Superposition', '']],
      reality: 'The names come from conic sections: Ax² + Bxy + Cy² = 1 is an ellipse, parabola or hyperbola by the same discriminant.'
    },
    C: {
      intro: 'Classification and the separation pipeline.',
      math: `<div class="formula">A u_xx + B u_xy + C u_yy + … = 0 · Δ = B² − 4AC: &gt; 0 hyperbolic, = 0 parabolic, &lt; 0 elliptic</div>
        <div class="formula">characteristics: A (dy)² − B dx dy + C (dx)² = 0 ⇒ dy/dx = (B ± √Δ)/(2A)</div>
        <div class="formula">u = X T ⇒ X″ + λX = 0, T′ + αλT = 0 · λₙ = (nπ/L)² · u = Σ bₙ e^{−α(nπ/L)²t} sin(nπx/L)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Separation of variables', desc: 'From PDE to series.',
        nodes: [['p', 10, 80, 170, 60, 'PDE + BCs + IC', '', 'slate'], ['s', 230, 80, 170, 60, 'u = X(x)T(t)', 'ratio = −λ', 'blue'], ['e', 450, 10, 210, 60, 'X″ + λX = 0', 'BCs → λₙ, sin', 'amber'], ['t', 450, 150, 210, 60, 'T′ + αλT = 0', 'e^{−αλt}', 'green'], ['m', 720, 80, 170, 60, 'Superpose', 'Σ bₙ Xₙ Tₙ', 'purple'], ['f', 940, 80, 150, 60, 'Fit IC', 'Fourier bₙ', 'red']],
        edges: [['p', 's', ''], ['s', 'e', ''], ['s', 't', ''], ['e', 'm', ''], ['t', 'm', ''], ['m', 'f', '']]
      },
      legend: [['amber', 'Eigenvalue problem'], ['green', 'Time ODE'], ['purple', 'Linearity'], ['red', 'Initial data']]
    },
    D: {
      intro: 'Set A, B and C and watch the discriminant classify the equation, with its characteristic directions drawn as line families (two, one, or none). Then separate the heat equation on a rod: see the eigenfunctions sin(nπx/L) that fit the boundary conditions, the tent-shaped initial temperature built from them, and the modes decaying at their own rates as the solution cools. The sliders set B (with A = 1) and C.',
      whatif: 'Set B = 2 and C = 1. The discriminant is 0. How many characteristic directions are there, and which famous equation has this type?',
      reality: 'Separation works only for special geometries (rectangles, discs, spheres); general shapes need numerical methods, which are tested against these exact solutions.'
    },
    E: [
      ['Classify', 'B² − 4AC sign.', 'Know the type.', 'heat: Δ = 0', 'A, B, C', 'Type', 'Characteristics.'],
      ['Characteristics', 'dy/dx = (B ± √Δ)/2A.', 'Signal paths.', 'wave: ±1', 'Coefficients', 'Slopes', 'Separate.'],
      ['Separate', 'u = X T, ratio −λ.', 'Split into ODEs.', 'X″/X = T′/(αT)', 'PDE', 'Two ODEs', 'Eigen.'],
      ['Eigenproblem', 'BCs select λₙ.', 'Modes.', 'sin(nπx), λ = n²π²', 'X ODE + BCs', 'λₙ, Xₙ', 'Fit.'],
      ['Fit IC', 'Fourier sine coefficients.', 'Match data.', 'b₁ = 81.06', 'f(x)', 'bₙ', 'Evolve.'],
      ['Evolve', 'Modes decay e^{−n²π²αt}.', 'Solution.', 'u(½, 0.1) ≈ 30.2', 'bₙ, t', 'u(x, t)', 'Numerics.']
    ],
    F: [
      { term: 'Discriminant', alias: ['discriminant', 'b2-4ac', 'b² − 4ac', 'classification'], def: 'Δ = B² − 4AC for A u_xx + B u_xy + C u_yy.', purpose: 'Classify the PDE.', how: 'Sign decides the type.', example: 'Laplace: −4.', related: 'Characteristics', deep: '<p>Invariant under non-singular changes of variables.</p>' },
      { term: 'Elliptic / parabolic / hyperbolic', alias: ['elliptic', 'parabolic', 'hyperbolic', 'pde types'], def: 'Δ &lt; 0 / = 0 / &gt; 0.', purpose: 'Equilibrium / diffusion / waves.', how: 'Canonical forms u_ξξ + u_ηη, u_ξξ, u_ξη.', example: 'Laplace, heat, wave.', related: 'Discriminant', deep: '<p>Type may vary with position.</p>' },
      { term: 'Characteristics', alias: ['characteristics', 'characteristic curves', 'characteristic lines'], def: 'Curves along which information propagates.', purpose: 'Signal speed and direction.', how: 'A dy² − B dx dy + C dx² = 0.', example: 'x ± ct = const.', related: 'Elliptic / parabolic / hyperbolic', deep: '<p>Discontinuities travel along them.</p>' },
      { term: 'Well-posed problem', alias: ['well-posed', 'well posed', 'hadamard'], def: 'Exists, unique, stable under data changes.', purpose: 'Meaningful models.', how: 'Match conditions to type.', example: 'Heat: IC + BCs.', related: 'Boundary conditions', deep: '<p>Backward heat is ill-posed.</p>' },
      { term: 'Separation of variables', alias: ['separation of variables', 'product solution', 'u = x t'], def: 'Assume u = X(x)T(t) to split the PDE.', purpose: 'Exact solutions.', how: 'Set each side to −λ.', example: 'Heat on a rod.', related: 'Eigenvalue problem', deep: '<p>Needs linear homogeneous PDE and BCs.</p>' },
      { term: 'Eigenvalue problem', alias: ['eigenvalue problem', 'sturm-liouville', 'eigenfunction', 'eigenvalues'], def: 'X″ + λX = 0 with BCs; non-zero X only for λₙ.', purpose: 'Select modes.', how: 'Apply BCs to the general solution.', example: 'λₙ = (nπ/L)².', related: 'Separation of variables', deep: '<p>Sturm–Liouville theory guarantees orthogonal eigenfunctions.</p>' },
      { term: 'Superposition', alias: ['superposition', 'linearity', 'linear pde'], def: 'Sums of solutions are solutions.', purpose: 'Build general solutions.', how: 'Σ bₙ Xₙ Tₙ.', example: 'Series solution.', related: 'Separation of variables', deep: '<p>Fails for nonlinear PDEs.</p>' }
    ],
    G: function () {
      const P = VCS.pde, cl = P.EXAMPLES.map(e => [e[0], P.classify(e[1], e[2], e[3])]), b = [1, 2, 3, 5].map(n => P.sineCoef(P.tent, n)), ex = P.heatExact(0.5, 0.1);
      return {
        intro: 'Classify six equations, then separate u_t = u_xx on (0, 1) with u = 0 at both ends and a tent of height 100.',
        steps: [
          ['Classify', `<div class="calc">${cl.map(([n, c]) => `${n}: Δ = ${c.D} → ${c.type}`).join('<br>')}</div>`],
          ['Characteristics', `<div class="calc">u_xx + 4u_xy + 3u_yy: dy/dx = ${P.classify(1, 4, 3).slopes.join(' and ')} → y − 3x, y − x constant</div>`],
          ['Eigenvalues', `<div class="calc">X″ + λX = 0, X(0) = X(1) = 0 ⇒ λₙ = (nπ)² = ${[1, 2, 3].map(n => ((n * Math.PI) ** 2).toFixed(3)).join(', ')} …</div>`],
          ['Coefficients', `<div class="calc">bₙ = 2∫₀¹ f sin(nπx) dx: b₁ = ${b[0].toFixed(4)}, b₂ = ${b[1].toFixed(4)}, b₃ = ${b[2].toFixed(4)}, b₅ = ${b[3].toFixed(4)} (exact 800 sin(nπ/2)/(n²π²))</div>`],
          ['Solution', `<div class="calc">u(½, 0.1) = Σ bₙ e^{−n²π²·0.1} sin(nπ/2) = ${ex.toFixed(4)}; first term alone ${(b[0] * Math.exp(-(Math.PI ** 2) * 0.1)).toFixed(4)}</div>`]
        ],
        result: '<p>By t = 0.1 the first mode carries nearly all of the temperature; higher modes have decayed by factors of e^{−9π²·0.1} ≈ 1.4 × 10⁻⁴ and smaller.</p>',
        interpret: 'The slowest-decaying mode dominates late times: diffusion smooths shapes into the fundamental arch.',
        tryit: ['Type of 2u_xx + 3u_xy + u_yy?', '<div class="calc">9 − 8 = 1 &gt; 0 → <span class="hl">hyperbolic</span></div>'],
        verify: { types: cl.map(c => c[1].type), D: cl.map(c => c[1].D), slopes: P.classify(1, 4, 3).slopes, b: b.map(v => +v.toFixed(5)), u: +ex.toFixed(5) }
      };
    },
    H: {
      tables: [
        { title: 'The three types', head: ['Type', 'Δ', 'Prototype', 'Conditions', 'Behaviour'], rows: [['Hyperbolic', '&gt; 0', 'u_tt = c²u_xx', 'u, u_t at t = 0 + BCs', 'Finite speed, no smoothing'], ['Parabolic', '= 0', 'u_t = αu_xx', 'u at t = 0 + BCs', 'Instant spread, smoothing'], ['Elliptic', '&lt; 0', 'u_xx + u_yy = 0', 'BCs on the whole boundary', 'Equilibrium, smooth']] },
        { title: 'Boundary conditions → eigenfunctions on (0, L)', head: ['Ends', 'Condition', 'Xₙ', 'λₙ'], rows: [['Fixed (Dirichlet)', 'X(0) = X(L) = 0', 'sin(nπx/L)', '(nπ/L)², n ≥ 1'], ['Insulated (Neumann)', 'X′(0) = X′(L) = 0', 'cos(nπx/L)', '(nπ/L)², n ≥ 0'], ['Mixed', 'X(0) = 0, X′(L) = 0', 'sin((2n−1)πx/2L)', '((2n−1)π/2L)²']] },
        { title: 'Tent initial condition: mode amplitudes', head: ['n', 'bₙ', 'Decay e^{−n²π²t} at t = 0.1'], rows: [['1', '81.06', '0.373'], ['3', '−9.01', '1.4 × 10⁻⁴'], ['5', '3.24', '1.9 × 10⁻¹¹'], ['even', '0', '—']] }
      ],
      choose: { options: ['Initial + boundary conditions', 'Boundary conditions only', 'Initial position and velocity + BCs'], questions: [['Laplace’s equation in a plate', [0, 3, 0], [0, 1, 0], 'Elliptic.'], ['Heat in a rod', [3, 0, 0], [1, 0, 0], 'Parabolic.'], ['Vibrating string', [0, 0, 3], [0, 0, 1], 'Hyperbolic, second order in t.']] }
    },
    I: {
      adv: [['Type predicts behaviour', 'Before solving.'], ['Exact solutions', 'Separation.'], ['Physical modes', 'Eigenfunctions.'], ['Benchmarks', 'Test numerical codes.']],
      dis: [['Simple domains only', 'Rectangles, discs.'], ['Linear only', 'Superposition.'], ['Infinite series', 'Truncation needed.']],
      lim: [['Variable-coefficient types change', 'Region by region.'], ['Inhomogeneous BCs', 'Need shifting first.'], ['Convergence near corners', 'Gibbs-like effects.']],
      apps: [['Heat conduction', ''], ['Vibrations', ''], ['Electrostatics', ''], ['Option pricing', '']]
    },
    J: {
      defs: [['Parabolic PDE', `${kw('B² − 4AC = 0')}, e.g. the heat equation.`], ['Separation of variables', `Assume ${kw('u = X(x)T(t)')} to split into ODEs.`], ['Eigenvalue', `A ${kw('λ')} for which X″ + λX = 0 has a non-zero solution meeting the BCs.`]],
      two: [['Classify u_xx − 4u_yy = 0.', '<p>0 + 16 &gt; 0: hyperbolic.</p>'], ['Why must T′/(αT) and X″/X equal a constant?', '<p>One depends only on t, the other only on x.</p>'], ['Why do even modes vanish for the tent?', '<p>Symmetry about x = ½.</p>']],
      five: [['Classify the three prototype PDEs and state suitable conditions for each.', '<p>Table above.</p>'], ['Solve the heat equation on (0, L) with zero ends by separation.', '<p>Steps 1–5.</p>']],
      ten: [['Explain the classification of second-order PDEs and solve the heat equation on a rod by separation of variables with a given initial temperature.', '<p>Full answer.</p>']],
      numerical: [['Δ for 3u_xx + 2u_xy + u_yy?', '<div class="calc"><span class="hl">4 − 12 = −8: elliptic</span></div>'], ['λ₂ for L = 2?', '<div class="calc"><span class="hl">π² ≈ 9.87</span></div>'], ['b₁ for the tent (height 100)?', '<div class="calc"><span class="hl">≈ 81.06</span></div>']],
      marks: '<ul class="mb-0"><li>Classification: 3.</li><li>Separation and eigenproblem: 4.</li><li>Series and coefficients: 3.</li></ul>',
      keywords: ['order', 'linear', 'superposition', 'discriminant', 'B² − 4AC', 'elliptic', 'parabolic', 'hyperbolic', 'characteristics', 'well-posed', 'separation of variables', 'eigenvalue', 'eigenfunction', 'sine series', 'boundary conditions']
    },
    K: [
      { t: 'mcq', q: 'The heat equation u_t = αu_xx is…', o: ['parabolic', 'elliptic', 'hyperbolic', 'nonlinear'], a: 0, why: 'Δ = 0.', no: [null, 'Δ &lt; 0.', 'Δ &gt; 0.', 'Linear.'] },
      { t: 'num', q: 'Discriminant B² − 4AC of u_xx + 4u_xy + 3u_yy?', a: 4, tol: 0, why: '16 − 12.' },
      { t: 'tf', q: 'True or false: Laplace’s equation needs an initial condition.', a: false, why: 'Elliptic: boundary data only.' },
      { t: 'tf', q: 'True or false: separation of variables relies on the PDE being linear.', a: true, why: 'Superposition.' },
      { t: 'fill', q: 'For X″ + λX = 0 with X(0) = X(L) = 0, the eigenfunctions are sin(nπx/L) with λₙ = (____ / L)².', a: ['nπ', 'n pi', 'npi'], why: 'Eigenvalues.' },
      { t: 'num', q: 'b₁ of the tent of height 100 on (0, 1) (1 d.p.)?', a: 81.1, tol: 0.1, why: '800/π².' },
      { t: 'mcq', q: 'Characteristics of the wave equation u_tt = c²u_xx are…', o: ['x ± ct = constant', 'x = constant', 'none', 't = constant'], a: 0, why: 'Two families.', no: [null, 'No.', 'Elliptic.', 'No.'] },
      { t: 'match', q: 'Match the type to its prototype.', o: [['Elliptic', 'Laplace'], ['Parabolic', 'Heat'], ['Hyperbolic', 'Wave'], ['Mixed (Tricomi)', 'Transonic flow']], why: 'Prototypes.' },
      { t: 'scn', q: 'A rod has insulated ends instead of fixed temperatures. What changes in the separated solution?', o: ['Sines become cosines and a constant mode appears', 'Nothing', 'Eigenvalues become negative', 'Time factor grows'], a: 0, why: 'Neumann BCs.', no: [null, 'BCs matter.', 'No.', 'No.'] },
      { t: 'order', q: 'Order separation of variables.', o: ['Assume u = X(x)T(t)', 'Separate into X″/X = −λ and T′/(αT) = −λ', 'Solve the eigenvalue problem with the BCs', 'Superpose the product solutions', 'Fit the initial condition with Fourier coefficients'], why: 'Procedure.' }
    ],
    L: { scenario: 'Classify PDEs and solve the heat equation by separation.', model: '<p>“For A u<sub>xx</sub> + B u<sub>xy</sub> + C u<sub>yy</sub> = 0, Δ = B² − 4AC is positive for hyperbolic (wave: two characteristic families, finite speed, needs u and u<sub>t</sub> initially), zero for parabolic (heat: diffusion, needs u initially plus BCs) and negative for elliptic (Laplace: equilibrium, BCs all round). For u<sub>t</sub> = αu<sub>xx</sub>, u(0) = u(L) = 0, set u = XT: X″/X = T′/(αT) = −λ. The BCs allow non-zero X only for λ<sub>n</sub> = (nπ/L)², X<sub>n</sub> = sin(nπx/L), and T<sub>n</sub> = e<sup>−αλₙt</sup>. By superposition u = Σ b<sub>n</sub> e<sup>−αλₙt</sup> sin(nπx/L), with b<sub>n</sub> the sine coefficients of f; for a tent of height 100, b₁ ≈ 81.06 and even modes vanish, and higher modes decay much faster.”</p>', checklist: ['Discriminant', 'Three types', 'Conditions', 'Characteristics', 'Separation', 'Eigenvalues', 'Superposition', 'Fourier fit'] },
    M: {
      myths: [['Type depends on lower-order terms.', 'Only on A, B, C.', ''], ['Separation works for any domain.', 'Simple geometries only.', ''], ['λ can be any number.', 'BCs select λₙ.', ''], ['Elliptic problems evolve in time.', 'They describe equilibrium.', ''], ['Heat equation needs initial velocity.', 'First order in t.', '']],
      sheet: { def: 'Δ = B² − 4AC classifies; separation u = XT solves.', flow: 'classify → conditions → X·T → eigenproblem → superpose → Fourier fit', points: ['Δ > 0 hyperbolic (wave).', 'Δ = 0 parabolic (heat).', 'Δ < 0 elliptic (Laplace).', 'λₙ = (nπ/L)², sin(nπx/L).', 'Tₙ = e^{−αλₙt}.', 'bₙ = (2/L)∫f sin.'], keywords: ['discriminant', 'characteristics', 'separation', 'eigenvalue'], formula: 'u = Σ bₙ e^{−α(nπ/L)²t} sin(nπx/L)' }
    }
  });
})();
