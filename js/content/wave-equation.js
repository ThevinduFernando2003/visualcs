/* VisualCS content — the wave equation u_tt = c² u_xx: the vibrating string, d’Alembert’s travelling-wave solution with the odd periodic extension for fixed ends, standing waves and normal modes with frequencies nc/2L, the plucked string’s Fourier coefficients and harmonic energy, the leapfrog finite-difference scheme and the CFL condition cΔt/Δx ≤ 1 (sections A–M). Simulation: js/viz/wave-equation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('wave-equation', {
    tagline: 'A taut string obeys <b>u<sub>tt</sub> = c² u<sub>xx</sub></b>. Its acceleration follows its curvature. Every solution is two shapes sliding apart at speed c (<b>d’Alembert</b>). With fixed ends it is also a sum of <b>standing waves</b> sin(nπx/L)cos(nπct/L), the harmonics you hear. On a grid, the leapfrog scheme is exact at Courant number cΔt/Δx = 1 and <b>blows up if it exceeds 1</b> (the CFL condition).',
    A: {
      what: '<p><b>Derivation.</b> A string under tension T with linear density ρ: Newton’s law on a small piece gives <b>u<sub>tt</sub> = c² u<sub>xx</sub></b>, with wave speed c = √(T/ρ). It is <b>hyperbolic</b>, with characteristics x ± ct = constant. It is second order in time, so it needs an initial <b>position</b> u(x, 0) = f(x) and <b>velocity</b> u<sub>t</sub>(x, 0) = g(x).</p><p><b>D’Alembert’s solution</b> on the whole line: u = ½[f(x − ct) + f(x + ct)] + (1/2c)∫<sub>x−ct</sub><sup>x+ct</sup> g(s) ds.</p><ul><li>The initial shape splits into two half-height copies travelling left and right without changing shape.</li><li>The value at (x, t) depends only on data in the <b>domain of dependence</b> [x − ct, x + ct]. Signals travel at finite speed c.</li><li>For fixed ends u(0) = u(L) = 0, use the <b>odd 2L-periodic extension</b> of f. Waves then reflect at each end <b>upside down</b>.</li><li>For a string plucked at x = 0.3 with height 1 on (0, 1) and c = 1, at t = 1 the shape is the mirror image −f(1 − x), and at t = 2 it is back to f.</li></ul><p><b>Normal modes.</b> Separation u = X(x)T(t) gives X<sub>n</sub> = sin(nπx/L) and T<sub>n</sub> = A<sub>n</sub> cos ω<sub>n</sub>t + B<sub>n</sub> sin ω<sub>n</sub>t, with <b>ω<sub>n</sub> = nπc/L</b>.</p><ul><li>Each mode is a <b>standing wave</b> with n − 1 nodes. Its frequency is f<sub>n</sub> = nc/(2L), an integer multiple of the <b>fundamental</b> c/(2L). That is why strings sound musical.</li><li>For the plucked string with zero initial velocity, A<sub>n</sub> = 2 sin(nπp)/(n²π² p(1 − p)), and the energy in mode n is proportional to n²A<sub>n</sub>².</li><li>Plucking at p = 0.3 puts about 63 % of the energy in the fundamental and 22 % in the second harmonic. Any mode with a node at the plucking point is missing, which is why plucking near the middle sounds mellow.</li></ul><p><b>Numerics: leapfrog.</b> u<sub>i</sub><sup>k+1</sup> = 2u<sub>i</sub><sup>k</sup> − u<sub>i</sub><sup>k−1</sup> + C²(u<sub>i−1</sub><sup>k</sup> − 2u<sub>i</sub><sup>k</sup> + u<sub>i+1</sub><sup>k</sup>), where the <b>Courant number</b> is C = cΔt/Δx.</p><ul><li>Start with u<sup>1</sup> = u<sup>0</sup> + ½C²δ²u<sup>0</sup> for zero initial velocity.</li><li>Von Neumann analysis gives |G| = 1 for C ≤ 1 and growth for C &gt; 1. This is the <b>CFL condition</b>: the numerical domain of dependence must contain the true one, so information must not travel more than one cell per step.</li><li>At exactly C = 1 the scheme reproduces d’Alembert <b>exactly</b> on the grid (the “magic time step”).</li><li>At C = 0.5 it is stable but <b>dispersive</b>: short waves travel slightly too slowly, so sharp corners develop ripples.</li><li>At C = 1.1 the solution reaches about 10²⁰ in 60 steps.</li></ul>',
      why: 'Waves carry sound, light, earthquakes and signals; the wave equation explains musical harmonics, and the CFL condition is the most important rule in simulating anything that travels.',
      problem: 'Predict how a disturbance propagates and vibrates, exactly through travelling or standing waves, and numerically without violating the speed limit of information.',
      where: 'Musical instruments, acoustics and room design, seismology, electromagnetic waves, transmission lines, structural vibration, ultrasound imaging.',
      happens: 'Model the string → initial position and velocity → d’Alembert (travelling) or modes (standing) → frequencies and energy per harmonic → leapfrog scheme with C ≤ 1 → compare with exact.',
      model: '<b>A stadium wave:</b> each person copies their neighbour a moment later, so the wave travels at a fixed speed without anyone moving sideways. If the camera snaps photos too far apart (C > 1), it cannot tell which way the wave moved, and the reconstruction falls apart.',
      outcomes: ['Derive the wave equation and the wave speed c = √(T/ρ).', 'Apply d’Alembert’s formula and odd extensions.', 'Find normal modes and frequencies nc/2L.', 'Compute harmonic amplitudes for a plucked string.', 'Implement the leapfrog scheme.', 'State and explain the CFL condition.']
    },
    B: {
      title: 'Where to pluck',
      story: 'A guitarist noticed that plucking near the bridge gave a bright, thin tone while plucking over the sound hole sounded warm. A Fourier analysis of the plucked shape explained it. Near the bridge (p ≈ 0.1), energy spreads into many high harmonics. Near the middle, every even harmonic has a node at the plucking point and is missing, so the fundamental dominates. The same maths told a sound engineer how far apart in time a string simulation could take its snapshots: no more than one grid cell of travel per step.',
      life: [['🎸', 'Guitar string', 'Modes and harmonics.'], ['🏟️', 'Stadium wave', 'Travelling wave.'], ['🪢', 'Shaking a rope', 'Reflection at a fixed end.'], ['🌊', 'Ripples', '2D waves.'], ['🔔', 'Bell', 'Overtones.']],
      tech: [['Seismic imaging', 'Wave simulation', ''], ['Audio synthesis', 'Physical modelling', ''], ['FDTD', 'Electromagnetic waves', ''], ['Ultrasound', 'Acoustic waves', '']],
      map: [['Copying neighbours', 'Coupled points', ''], ['Speed of the wave', 'c', ''], ['Snapshot spacing', 'Δt', ''], ['Too far apart', 'CFL violated', '']],
      reality: 'D’Alembert published the travelling-wave solution in 1747; the debate with Euler and Bernoulli over whether sums of sines could represent any shape led directly to Fourier series.'
    },
    C: {
      intro: 'Two pictures of the same solution.',
      math: `<div class="formula">u_tt = c² u_xx · c = √(T/ρ) · u = ½[f(x − ct) + f(x + ct)] + (1/2c)∫_{x−ct}^{x+ct} g</div>
        <div class="formula">u = Σ (Aₙ cos ωₙt + Bₙ sin ωₙt) sin(nπx/L) · ωₙ = nπc/L · fₙ = nc/2L</div>
        <div class="formula">leapfrog: uᵢ^{k+1} = 2uᵢᵏ − uᵢ^{k−1} + C² δ²uᵢᵏ · C = cΔt/Δx ≤ 1 (CFL)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Travelling vs standing', desc: 'D’Alembert and Fourier describe the same motion.',
        nodes: [['i', 10, 80, 170, 60, 'f(x), g(x)', 'pluck shape', 'slate'], ['d', 260, 10, 280, 60, 'D’Alembert', 'two copies at ±c, reflect inverted', 'blue'], ['m', 260, 150, 280, 60, 'Normal modes', 'Σ Aₙ sin(nπx) cos(nπct)', 'green'], ['n', 620, 80, 220, 60, 'Leapfrog', 'C = cΔt/Δx', 'amber'], ['c', 900, 80, 190, 60, 'CFL', 'C ≤ 1 stable', 'red']],
        edges: [['i', 'd', ''], ['i', 'm', ''], ['d', 'n', 'check'], ['m', 'n', 'check'], ['n', 'c', '']]
      },
      legend: [['blue', 'Travelling'], ['green', 'Standing'], ['amber', 'Numerical'], ['red', 'Stability']]
    },
    D: {
      intro: 'Pluck a string and watch it split into two half-height bumps that run apart, flip upside down at the fixed ends and recombine. Then see the same motion as a sum of standing waves with the energy in each harmonic, and step the leapfrog scheme with Courant number below, at and above 1. The sliders set the plucking point and the Courant number C.',
      whatif: 'Pluck at exactly the middle. Which harmonics disappear, and why?',
      reality: 'Real strings are slightly stiff, so high harmonics run sharp (inharmonicity); piano tuners stretch the octaves to compensate.'
    },
    E: [
      ['Model', 'u_tt = c²u_xx.', 'String physics.', 'c = √(T/ρ)', 'Tension, density', 'PDE', 'Travelling.'],
      ['D’Alembert', 'Two shapes at ±c.', 'Exact solution.', 't = 1: −f(1 − x)', 'f, g', 'u(x, t)', 'Reflect.'],
      ['Reflection', 'Odd extension, inverted.', 'Fixed ends.', 'period 2L/c = 2', 'Extension', 'Bounces', 'Modes.'],
      ['Modes', 'sin(nπx) cos(nπct).', 'Harmonics.', 'fₙ = n/2', 'BCs', 'Aₙ, fₙ', 'Energy.'],
      ['Leapfrog', 'Three-level scheme.', 'Numerics.', 'C = 1 exact', 'Grid', 'uᵢᵏ', 'CFL.'],
      ['CFL', 'C ≤ 1.', 'Stability.', 'C = 1.1 → 10²⁰', 'C', 'Stable?', 'Laplace.']
    ],
    F: [
      { term: 'Wave equation', alias: ['wave equation', 'u_tt = c² u_xx', 'vibrating string'], def: 'u_tt = c² u_xx.', purpose: 'Model waves.', how: 'Newton’s law on a string element.', example: 'Guitar string.', related: 'D’Alembert’s formula', deep: '<p>Energy ∫(u_t² + c²u_x²) is conserved.</p>' },
      { term: 'D’Alembert’s formula', alias: ['d’alembert', "d'alembert", 'dalembert', 'travelling wave'], def: 'u = ½[f(x−ct) + f(x+ct)] + (1/2c)∫g.', purpose: 'Exact solution.', how: 'Change to x ± ct.', example: 'Two half-height bumps.', related: 'Characteristics', deep: '<p>Fixed ends: odd periodic extension.</p>' },
      { term: 'Normal mode', alias: ['normal mode', 'standing wave', 'harmonic', 'overtone'], def: 'sin(nπx/L) cos(nπct/L).', purpose: 'Frequencies of vibration.', how: 'Separation of variables.', example: 'n = 2: one node.', related: 'Fundamental frequency', deep: '<p>Integer multiples → musical pitch.</p>' },
      { term: 'Fundamental frequency', alias: ['fundamental frequency', 'fundamental', 'nc/2l'], def: 'f₁ = c/2L.', purpose: 'Pitch.', how: 'Lowest mode.', example: 'Shorter string → higher.', related: 'Normal mode', deep: '<p>Doubling tension raises pitch by √2.</p>' },
      { term: 'Courant number', alias: ['courant number', 'cfl number', 'c = cΔt/Δx'], def: 'C = cΔt/Δx.', purpose: 'Stability measure.', how: 'Cells travelled per step.', example: 'C = 0.5.', related: 'CFL condition', deep: '<p>C = 1 is exact for leapfrog in 1D.</p>' },
      { term: 'CFL condition', alias: ['cfl condition', 'courant-friedrichs-lewy', 'cfl'], def: 'Explicit wave schemes need C ≤ 1.', purpose: 'Stability.', how: 'Numerical domain ⊇ true domain of dependence.', example: 'C = 1.1 blows up.', related: 'Courant number', deep: '<p>Necessary, not always sufficient.</p>' },
      { term: 'Numerical dispersion', alias: ['numerical dispersion', 'dispersion', 'phase error'], def: 'Grid waves travel at the wrong speed by wavelength.', purpose: 'Accuracy limit.', how: 'Ripples behind sharp fronts.', example: 'C = 0.5 corners.', related: 'Courant number', deep: '<p>Use ≥ 10 points per wavelength.</p>' }
    ],
    G: function () {
      const P = VCS.pde, xs = P.grid(20), w0 = xs.map(x => P.pluck(x)), W1 = P.waveFD(w0, 1, 40), Wh = P.waveFD(w0, 0.5, 80), Wb = P.waveFD(w0, 1.1, 60), e = P.energyShare(6);
      const err = (Wk, t) => Math.max(...xs.map((x, i) => Math.abs(Wk[i] - P.dAlembert(P.pluck, x, t))));
      return {
        intro: 'String on [0, 1], c = 1, plucked at p = 0.3 to height 1, released from rest; Δx = 0.05.',
        steps: [
          ['D’Alembert at t = 1', `<div class="calc">u(0.7, 1) = ${P.dAlembert(P.pluck, 0.7, 1).toFixed(4)} = −f(0.3) · u(0.3, 1) = ${P.dAlembert(P.pluck, 0.3, 1).toFixed(4)} = −f(0.7)</div>`],
          ['Period', `<div class="calc">u(x, 2) = f(x): max deviation ${Math.max(...xs.map(x => Math.abs(P.dAlembert(P.pluck, x, 2) - P.pluck(x)))).toExponential(1)}</div>`],
          ['Modes', `<div class="calc">A₁…A₆ = ${[1, 2, 3, 4, 5, 6].map(n => P.pluckB(n).toFixed(4)).join(', ')} · energy shares ${e.map(v => (v * 100).toFixed(1) + ' %').join(', ')}</div>`],
          ['Leapfrog', `<div class="calc">C = 1, 20 steps (t = 1): max error ${err(W1[20], 1).toExponential(1)} · C = 0.5, 80 steps (t = 2): max error ${err(Wh[80], 2).toFixed(4)}</div>`],
          ['CFL violated', `<div class="calc">C = 1.1, 60 steps: max |u| = ${Math.max(...Wb[60].map(Math.abs)).toExponential(2)}</div>`]
        ],
        result: '<p>At C = 1 the grid solution matches d’Alembert to rounding error; at C = 0.5 dispersion leaves a small error at the corners; at C = 1.1 it explodes.</p>',
        interpret: 'Explicit schemes must not let information outrun the grid.',
        tryit: ['Fundamental of a 0.65 m string with c = 286 m/s?', '<div class="calc">286 / 1.3 ≈ <span class="hl">220 Hz</span></div>'],
        verify: { u07: +P.dAlembert(P.pluck, 0.7, 1).toFixed(6), u03: +P.dAlembert(P.pluck, 0.3, 1).toFixed(6), A: [1, 2, 3, 4, 5, 6].map(n => +P.pluckB(n).toFixed(6)), e1: +e[0].toFixed(4), err1: err(W1[20], 1), errh: +err(Wh[80], 2).toFixed(5), blow: Math.max(...Wb[60].map(Math.abs)) > 1e6 }
      };
    },
    H: {
      tables: [
        { title: 'Plucked at p = 0.3: harmonic content', head: ['n', 'Aₙ', 'Energy share', 'Frequency'], rows: [['1', '0.781', '≈ 63 %', 'c/2L'], ['2', '0.229', '≈ 22 %', '2c/2L'], ['3', '0.033', '≈ 1 %', '3c/2L'], ['4', '−0.035', '≈ 2 %', '4c/2L'], ['5', '−0.039', '≈ 4 %', '5c/2L']] },
        { title: 'Leapfrog vs Courant number', head: ['C', 'Stability', 'Accuracy'], rows: [['&lt; 1', 'Stable', 'Dispersive ripples'], ['= 1', 'Stable', 'Exact in 1D'], ['&gt; 1', 'Unstable', 'Grows exponentially']] },
        { title: 'Heat vs wave', head: ['', 'Heat', 'Wave'], rows: [['Type', 'Parabolic', 'Hyperbolic'], ['Data', 'u(x, 0)', 'u and u_t at t = 0'], ['Mode time factor', 'e^{−n²π²αt}', 'cos(nπct)'], ['Signal speed', 'Infinite', 'c'], ['Explicit limit', 'αΔt/Δx² ≤ ½', 'cΔt/Δx ≤ 1']] }
      ],
      choose: { options: ['D’Alembert', 'Fourier modes', 'Leapfrog'], questions: [['Infinite string, see the shape travel', [3, 0, 1], [1, 0, 0], 'Travelling.'], ['Which pitches does a plucked string produce?', [0, 3, 0], [0, 1, 0], 'Modes.'], ['Variable density along the string', [0, 0, 3], [0, 0, 1], 'Numerical.']] }
    },
    I: {
      adv: [['Two exact pictures', 'Travelling and standing.'], ['Physical insight', 'Harmonics, reflections.'], ['Simple explicit scheme', 'Leapfrog.'], ['Energy conservation', 'No damping.']],
      dis: [['CFL limit', 'Δt ∝ Δx.'], ['Dispersion', 'Ripples.'], ['Needs two initial conditions', 'Position and velocity.']],
      lim: [['Ideal string', 'No stiffness or damping.'], ['Linear small amplitude', 'Large swings are nonlinear.'], ['1D shown', '2D membranes have Bessel modes.']],
      apps: [['Instruments', ''], ['Seismology', ''], ['Electromagnetics', ''], ['Structural dynamics', '']]
    },
    J: {
      defs: [['D’Alembert solution', `${kw('½[f(x − ct) + f(x + ct)]')} for zero initial velocity.`], ['Normal mode', `Standing wave ${kw('sin(nπx/L) cos(nπct/L)')}.`], ['CFL condition', `${kw('cΔt/Δx ≤ 1')} for explicit wave schemes.`]],
      two: [['Why does a wave reflect inverted at a fixed end?', '<p>The odd extension keeps u(0) = 0.</p>'], ['Why are string frequencies harmonic?', '<p>ωₙ = nπc/L, integer multiples.</p>'], ['State the CFL condition.', '<p>C = cΔt/Δx ≤ 1.</p>']],
      five: [['Solve the plucked-string problem by d’Alembert and describe the motion over one period.', '<p>Split, reflect inverted, recombine at t = 2L/c.</p>'], ['Derive the leapfrog scheme and its stability condition.', '<p>Central differences; C ≤ 1.</p>']],
      ten: [['Analyse the vibrating string: derivation, d’Alembert and Fourier solutions, harmonics, and a stable finite-difference method.', '<p>Full answer.</p>']],
      numerical: [['Period of motion for L = 1, c = 1?', '<div class="calc"><span class="hl">2</span></div>'], ['C for c = 2, Δt = 0.01, Δx = 0.05?', '<div class="calc"><span class="hl">0.4</span></div>'], ['A₁ for p = 0.3?', '<div class="calc"><span class="hl">≈ 0.780</span></div>']],
      marks: '<ul class="mb-0"><li>Derivation: 2.</li><li>Exact solutions: 4.</li><li>Numerics and CFL: 4.</li></ul>',
      keywords: ['wave equation', 'wave speed', 'hyperbolic', 'characteristics', 'd’Alembert', 'odd extension', 'reflection', 'standing wave', 'normal mode', 'fundamental', 'harmonics', 'leapfrog', 'Courant number', 'CFL condition', 'dispersion']
    },
    K: [
      { t: 'num', q: 'Courant number C = cΔt/Δx for c = 1, Δt = 0.025, Δx = 0.05?', a: 0.5, tol: 0.001, why: '0.025/0.05.' },
      { t: 'mcq', q: 'For zero initial velocity, d’Alembert’s solution is…', o: ['½[f(x − ct) + f(x + ct)]', 'f(x − ct)', 'f(x) cos ct', 'f(x + ct) − f(x − ct)'], a: 0, why: 'Two half copies.', no: [null, 'Only one direction.', 'Only for a single mode.', 'No.'] },
      { t: 'tf', q: 'True or false: the leapfrog scheme is stable for Courant number 1.2.', a: false, why: 'CFL: C ≤ 1.' },
      { t: 'tf', q: 'True or false: a wave reflects upside down at a fixed end.', a: true, why: 'Odd extension.' },
      { t: 'fill', q: 'The stability rule cΔt/Δx ≤ 1 is called the ____ condition.', a: ['cfl', 'courant', 'courant-friedrichs-lewy'], why: 'CFL.' },
      { t: 'num', q: 'Fundamental frequency (Hz) of a string with L = 0.5 m and c = 200 m/s?', a: 200, tol: 0, why: 'c/2L.' },
      { t: 'mcq', q: 'Plucking a string exactly at its midpoint removes…', o: ['all even harmonics', 'all odd harmonics', 'the fundamental', 'nothing'], a: 0, why: 'sin(nπ/2) = 0 for even n.', no: [null, 'Opposite.', 'No.', 'No.'] },
      { t: 'match', q: 'Match the quantity to its formula.', o: [['Wave speed', '√(T/ρ)'], ['Mode frequency', 'nc/2L'], ['Courant number', 'cΔt/Δx'], ['Period of a plucked string', '2L/c']], why: 'Formulas.' },
      { t: 'scn', q: 'A seismic simulation doubles its spatial resolution. What must happen to Δt?', o: ['Halve it to keep C ≤ 1', 'Quarter it', 'Nothing', 'Double it'], a: 0, why: 'C ∝ Δt/Δx.', no: [null, 'That is heat (r ∝ Δt/Δx²).', 'C doubles.', 'Worse.'] },
      { t: 'order', q: 'Order the motion of a plucked string (L = 1, c = 1) from release.', o: ['Shape splits into two half-height copies', 'Copies reach the fixed ends', 'They reflect upside down', 'At t = 1 the inverted mirror shape forms', 'At t = 2 the original shape returns'], why: 'D’Alembert.' }
    ],
    L: { scenario: 'Explain the vibrating string, exactly and numerically.', model: '<p>“Newton’s law gives u<sub>tt</sub> = c²u<sub>xx</sub>, c = √(T/ρ), a hyperbolic equation needing initial position and velocity. D’Alembert: u = ½[f(x − ct) + f(x + ct)] for zero velocity, so the pluck splits into two half copies moving at ±c; with fixed ends we use the odd periodic extension, so they reflect inverted, and the motion has period 2L/c. Separation gives standing waves sin(nπx/L)cos(nπct/L) with frequencies nc/2L — the harmonics; for a pluck at 0.3 about 63 % of the energy is in the fundamental. Numerically, leapfrog u<sup>k+1</sup> = 2u<sup>k</sup> − u<sup>k−1</sup> + C²δ²u<sup>k</sup> is stable only for C = cΔt/Δx ≤ 1 (CFL); at C = 1 it is exact, at C &lt; 1 dispersive, at C &gt; 1 it explodes.”</p>', checklist: ['Derivation', 'Conditions', 'D’Alembert', 'Reflection', 'Modes', 'Harmonics', 'Leapfrog', 'CFL'] },
    M: {
      myths: [['Waves on a string carry the string sideways.', 'Points move up and down only.', ''], ['Reflections keep the same sign.', 'Fixed ends invert.', ''], ['Smaller Δt always helps.', 'C = 1 is exact; smaller adds dispersion.', ''], ['CFL is the same as the heat limit.', 'Δt ∝ Δx, not Δx².', ''], ['All harmonics are always present.', 'Nodes at the pluck point remove some.', '']],
      sheet: { def: 'u_tt = c²u_xx; c = √(T/ρ).', flow: 'pluck → split ±c → reflect inverted → recombine; modes nc/2L; leapfrog with C ≤ 1', points: ['½[f(x−ct) + f(x+ct)].', 'Odd extension for fixed ends.', 'Period 2L/c.', 'fₙ = nc/2L.', 'C = cΔt/Δx ≤ 1.', 'C = 1 exact in 1D.'], keywords: ['d’Alembert', 'normal modes', 'CFL', 'leapfrog'], formula: 'uᵢᵏ⁺¹ = 2uᵢᵏ − uᵢᵏ⁻¹ + C²δ²uᵢᵏ' }
    }
  });
})();
