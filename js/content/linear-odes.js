/* VisualCS content — Systems of linear ODEs x′ = Ax: eigen-solutions, general solution, phase portraits and stability, the matrix exponential, Jordan form, generalised eigenvectors and the minimal polynomial (sections A–M). Simulation: js/viz/linear-odes.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const LA = VCS.la;
  const PRESETS = {
    saddle: { name: 'Saddle', A: [[1, 1], [4, 1]] },
    sink: { name: 'Stable node', A: [[-3, 1], [1, -3]] },
    spiral: { name: 'Stable spiral', A: [[-0.5, -2], [2, -0.5]] },
    centre: { name: 'Centre', A: [[0, -1], [1, 0]] },
    source: { name: 'Unstable node', A: [[2, 0], [1, 3]] },
    jordan: { name: 'Degenerate (Jordan)', A: [[-1, 1], [0, -1]] }
  };
  const r6 = v => Math.round(v * 1e6) / 1e6;
  /** Classify the origin of x′ = Ax from trace, determinant and discriminant. */
  function classify(A) {
    const tr = A[0][0] + A[1][1], det = A[0][0] * A[1][1] - A[0][1] * A[1][0], disc = tr * tr - 4 * det;
    let type, stable;
    if (det < 0) { type = 'saddle'; stable = 'unstable'; }
    else if (Math.abs(disc) < 1e-12) { type = 'degenerate node'; stable = tr < 0 ? 'asymptotically stable' : 'unstable'; }
    else if (disc > 0) { type = 'node'; stable = tr < 0 ? 'asymptotically stable' : 'unstable'; }
    else if (Math.abs(tr) < 1e-12) { type = 'centre'; stable = 'stable (not asymptotically)'; }
    else { type = 'spiral'; stable = tr < 0 ? 'asymptotically stable' : 'unstable'; }
    return { tr, det, disc, type, stable };
  }
  /** Matrix exponential by scaling and squaring with a Taylor series. */
  function expm(A, t) {
    let M = A.map(r => r.map(x => x * t)); const nrm = Math.max(...M.map(r => r.reduce((s, x) => s + Math.abs(x), 0))); let s = 0; while (nrm / 2 ** s > 0.5) s++;
    M = M.map(r => r.map(x => x / 2 ** s)); const n = A.length; let E = M.map((_, i) => M.map((__, j) => (i === j ? 1 : 0))), T = E.map(r => r.slice());
    for (let k = 1; k < 20; k++) { T = LA.mm(T, M).map(r => r.map(x => x / k)); E = E.map((r, i) => r.map((x, j) => x + T[i][j])); }
    for (let k = 0; k < s; k++) E = LA.mm(E, E);
    return E.map(r => r.map(r6));
  }
  const solve = (A, x0, t) => LA.mv(expm(A, t), x0).map(r6);
  /** Diagonalisable real case: x(t) = Σ cᵢ e^{λᵢt} vᵢ with c = P⁻¹x₀. Defective: Jordan chain. Complex: rotation–scaling. */
  function modes(A, x0) {
    const e = LA.eig2(A);
    if (e.complex) { const l = e.values[0]; return { kind: 'complex', alpha: r6(l.re), beta: r6(Math.abs(l.im)), e }; }
    if (!e.diagonalisable) {
      const l = e.values[0], N = [[A[0][0] - l, A[0][1]], [A[1][0], A[1][1] - l]], v = LA.nullspace(N.map(r => r.map(r6)))[0].map(LA.val);
      const aug = N.map((r, i) => [...r, v[i]]), R = LA.rref(aug, 2), w = [0, 0]; R.pivots.forEach((pc, i) => { w[pc] = LA.val(R.R[i][2]); });
      return { kind: 'jordan', l, v, w, J: [[l, 1], [0, l]], e };
    }
    const vs = e.vectors.map(x => { const nz = x.v.filter(c => Math.abs(c) > 1e-9), k = Math.min(...nz.map(Math.abs)) * Math.sign(nz[0]); return { l: x.l, v: x.v.map(c => r6(c / k) + 0) }; }), P = [[vs[0].v[0], vs[1].v[0]], [vs[0].v[1], vs[1].v[1]]];
    const d = P[0][0] * P[1][1] - P[0][1] * P[1][0], c = [r6((P[1][1] * x0[0] - P[0][1] * x0[1]) / d), r6((-P[1][0] * x0[0] + P[0][0] * x0[1]) / d)];
    return { kind: 'diag', vs, P, c, e };
  }
  /** Minimal polynomial of a 3×3 with eigenvalues {2 (alg 2), 3}: test (A−2I)(A−3I) = 0? */
  function minimal(A, ls) {
    const n = A.length, I = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0))), sh = l => A.map((r, i) => r.map((x, j) => x - (i === j ? l : 0))), isZ = M => M.every(r => r.every(x => Math.abs(x) < 1e-9));
    const cands = [[ls[0], ls[1]], [ls[0], ls[0], ls[1]]];
    for (const c of cands) { const P = c.reduce((M, l) => LA.mm(M, sh(l)), I); if (isZ(P)) return c; }
    return null;
  }
  const M3 = { def: [[2, 1, 0], [0, 2, 0], [0, 0, 3]], diag: [[2, 0, 0], [0, 2, 0], [0, 0, 3]] };
  VCS.ode = { PRESETS, classify, expm, solve, modes, minimal, M3, r6 };

  VCS.defineTopic('linear-odes', {
    tagline: 'A system x′ = Ax couples every variable to every other. In the <b>eigenbasis</b> it falls apart into separate equations yᵢ′ = λᵢyᵢ with solutions e<sup>λᵢt</sup>, so the eigenvalues decide everything: negative real parts decay (stable), positive grow, imaginary parts spin. When there are not enough eigenvectors, the <b>Jordan form</b> and the <b>matrix exponential</b> e<sup>At</sup> finish the job.',
    A: {
      what: 'For x′ = Ax with x(0) = x₀, the solution is x(t) = e<sup>At</sup>x₀ where e<sup>At</sup> = Σ (At)ᵏ/k!. If A = PDP⁻¹ then e<sup>At</sup> = Pe<sup>Dt</sup>P⁻¹ and x(t) = c₁e<sup>λ₁t</sup>v₁ + … + cₙe<sup>λₙt</sup>vₙ with c = P⁻¹x₀. Complex eigenvalues α ± iβ give e<sup>αt</sup>(cos βt, sin βt) spirals. If A is defective, A = PJP⁻¹ with Jordan blocks J = λI + N (N nilpotent), e<sup>Jt</sup> = e<sup>λt</sup>(I + Nt + …), and generalised eigenvectors satisfy (A − λI)w = v. In 2-D the trace and determinant classify the equilibrium: saddle (det &lt; 0), node, spiral, centre, degenerate node. The minimal polynomial — the lowest-degree polynomial with m(A) = 0 — has each eigenvalue to the power of its largest Jordan block.',
      why: 'Linearised dynamics are everywhere: circuits (RLC), mechanical vibration, population and epidemic models near equilibrium, control-system stability, chemical kinetics, Markov processes in continuous time. Eigenvalues tell an engineer at a glance whether a design oscillates, settles or blows up.',
      problem: 'Solve x′ = Ax, sketch its phase portrait, and decide stability — including when A is not diagonalisable.',
      where: 'Control engineering (pole placement), electrical circuits, structural vibration, predator–prey and SIR models linearised at equilibria, compartment models in pharmacology, robotics.',
      happens: 'Find eigenvalues and eigenvectors → write straight-line solutions e<sup>λt</sup>v → combine them with c = P⁻¹x₀ → read stability from the signs of Re λ → if defective, find a generalised eigenvector and use te<sup>λt</sup> terms → or compute e<sup>At</sup> directly.',
      model: '<b>Two connected water tanks:</b> water flows between them and out of the system. One pattern — both tanks draining together — dies away slowly; another — water sloshing from one tank to the other — dies away fast. Any starting state is a mix of these two eigen-patterns, each fading at its own rate.',
      outcomes: ['Write the general solution of x′ = Ax from eigenpairs.', 'Fit initial conditions with c = P⁻¹x₀.', 'Classify equilibria with trace and determinant.', 'Handle complex eigenvalues as spirals and centres.', 'Use generalised eigenvectors and Jordan blocks for defective A.', 'Compute and interpret e^{At} and the minimal polynomial.']
    },
    B: {
      title: 'Why the drone wobbles',
      story: 'A drone’s pitch controller linearised near hover gives x′ = Ax for (angle error, angular rate). With a weak damping gain, A has eigenvalues −0.5 ± 2i: every disturbance becomes a decaying wobble — a stable spiral — that rings for several seconds. Raising the damping gain moves the eigenvalues onto the real axis (a stable node): no wobble, just a smooth return. Push the gain too far the wrong way and one eigenvalue crosses to the right half-plane: a saddle — the drone flips. Engineers tune gains by watching where these two numbers sit.',
      life: [['💧', 'Two linked tanks', 'Coupled system.'], ['🎸', 'A plucked string fading', 'Stable spiral.'], ['⚖️', 'A pencil on its tip', 'Saddle (unstable).'], ['🥣', 'A marble in a bowl with friction', 'Stable node/spiral.'], ['🪐', 'Frictionless orbit', 'Centre.']],
      tech: [['e^{At}', 'Solution operator', ''], ['Re λ < 0', 'Stable', ''], ['Im λ ≠ 0', 'Oscillation', ''], ['det < 0', 'Saddle', ''], ['Jordan block', 'te^{λt} terms', '']],
      map: [['Wobble', 'Complex λ', ''], ['Smooth return', 'Real negative λ', ''], ['Flip', 'Positive λ', ''], ['Tuning gains', 'Moving eigenvalues', '']],
      reality: 'Real systems are nonlinear; this analysis applies to the linearisation near an equilibrium (Hartman–Grobman), except for borderline cases like centres.'
    },
    C: {
      intro: 'Solving x′ = Ax.',
      math: `<div class="formula">x(t) = e<sup>At</sup>x₀ &nbsp;&nbsp; A = PDP⁻¹ ⇒ x(t) = Σ cᵢ e<sup>λᵢt</sup> vᵢ, c = P⁻¹x₀ &nbsp;&nbsp; λ = α ± iβ ⇒ e<sup>αt</sup>(cos βt, sin βt)</div>
        <div class="formula" style="font-size:1rem">Jordan: x = c₁e<sup>λt</sup>v + c₂e<sup>λt</sup>(tv + w), (A − λI)w = v &nbsp;&nbsp; saddle det &lt; 0 · node tr² &gt; 4det · spiral tr² &lt; 4det · stable ⇔ tr &lt; 0, det &gt; 0</div>`,
      diagram: {
        w: 1100, h: 230, title: 'Classifying x′ = Ax', desc: 'Compute the eigenvalues. Real distinct eigenvalues of opposite sign give a saddle, of the same sign a node; complex eigenvalues give a spiral (or a centre if the real part is zero); a repeated eigenvalue without two eigenvectors gives a degenerate node solved with a Jordan chain. The sign of the real parts decides stability.',
        nodes: [['a', 20, 85, 110, 60, 'A', '2×2', 'slate'], ['l', 165, 85, 150, 60, 'Eigenvalues', 'tr, det, disc', 'blue'], ['re', 360, 10, 170, 56, 'Real distinct', 'node / saddle', 'purple'], ['cx', 360, 88, 170, 56, 'Complex α ± iβ', 'spiral / centre', 'purple'], ['rp', 360, 166, 170, 56, 'Repeated', 'Jordan if defective', 'amber'], ['st', 590, 85, 180, 60, 'Sign of Re λ', 'stable / unstable', 'green'], ['sol', 820, 85, 250, 60, 'x(t) = e^{At}x₀', 'eigen / Jordan modes', 'green']],
        edges: [['a', 'l', ''], ['l', 're', ''], ['l', 'cx', ''], ['l', 'rp', ''], ['re', 'st', ''], ['cx', 'st', ''], ['rp', 'st', ''], ['st', 'sol', '']]
      },
      legend: [['purple', 'Eigen-type'], ['green', 'Solution']]
    },
    D: {
      intro: 'Choose a system. Frames show the vector field, where the matrix sits on the trace–determinant map, the straight-line eigen-solutions, the solution from your starting point (angle slider) with x(t) and y(t) against time, the full phase portrait, and finally e<sup>At</sup> — including the Jordan chain when A has only one eigenvector.',
      whatif: 'Compare “Stable spiral” and “Centre”: the same rotation, but a negative real part pulls every orbit in. In “Saddle” almost every start escapes along the unstable eigenvector. In “Degenerate”, trajectories approach tangent to the single eigenvector.',
      reality: 'Trajectories use the exact solution x(t) = e<sup>At</sup>x₀, with e<sup>At</sup> computed by scaling-and-squaring Taylor series.'
    },
    E: [
      ['Vector field', 'At each point draw Ax — the velocity.', 'See the flow.', 'You', 'A', 'Arrows', 'Classify.'],
      ['Eigenvalues and type', 'tr, det, discriminant → node, saddle, spiral, centre.', 'Qualitative behaviour.', 'Algebra', 'A', 'Type, stability', 'Modes.'],
      ['Eigen-solutions', 'x = e^{λt}v moves along a straight line.', 'Building blocks.', 'Eigen', 'λ, v', 'Modes', 'Combine.'],
      ['Initial value problem', 'c = P⁻¹x₀; x(t) = Σcᵢe^{λᵢt}vᵢ.', 'Specific solution.', 'Linear algebra', 'x₀', 'x(t)', 'Portrait.'],
      ['Phase portrait', 'Many trajectories; long-run behaviour.', 'Global picture.', 'Solver', 'Starts', 'Portrait', 'e^{At}.'],
      ['Matrix exponential / Jordan', 'e^{At}, generalised eigenvectors, minimal polynomial.', 'Defective case.', 'Jordan form', 'A', 'e^{At}', 'Applications.']
    ],
    F: [
      { term: 'System of linear ODEs', alias: ['system of differential equations', 'linear ode', 'x prime = ax', 'first order system', 'coupled differential equations', 'state space'], def: 'x′(t) = Ax(t), x ∈ ℝⁿ; higher-order linear ODEs can be rewritten in this form.', purpose: 'Model coupled linear dynamics.', how: 'Eigen-decompose A or compute e^{At}.', example: 'x′ = x + y, y′ = 4x + y.', related: 'Eigenvalues', deep: '<p>y″ + ay′ + by = 0 ↔ x = (y, y′), A = [[0, 1], [−b, −a]].</p>' },
      { term: 'Eigen-solutions and general solution', alias: ['general solution', 'eigen solution', 'straight line solution', 'superposition', 'initial condition', 'fundamental matrix'], def: 'e^{λt}v solves x′ = Ax when Av = λv; with n independent eigenvectors the general solution is Σcᵢe^{λᵢt}vᵢ.', purpose: 'Explicit solutions.', how: 'Fit c = P⁻¹x₀.', example: 'x(t) = ½e^{3t}(1, 2) + ½e^{−t}(1, −2).', related: 'Diagonalisation', deep: '<p>The columns e^{λᵢt}vᵢ form a fundamental matrix.</p>' },
      { term: 'Phase portrait and stability', alias: ['phase portrait', 'phase plane', 'equilibrium', 'stability', 'stable', 'unstable', 'asymptotically stable', 'saddle point', 'node', 'spiral', 'focus', 'centre', 'center', 'trace determinant plane'], def: 'Trajectories in the plane; the origin is stable if all Re λ < 0, unstable if any Re λ > 0. Type from tr, det, tr² − 4det.', purpose: 'Qualitative behaviour without solving.', how: 'Trace–determinant plane.', example: 'det < 0 → saddle; tr < 0 < det, tr² < 4det → stable spiral.', related: 'Eigenvalues', deep: '<p>Centres (Re λ = 0) are neutrally stable and fragile under perturbation.</p>' },
      { term: 'Matrix exponential', alias: ['matrix exponential', 'e^at', 'exp(at)', 'propagator', 'state transition matrix'], def: 'e^{At} = I + At + (At)²/2! + …; x(t) = e^{At}x₀.', purpose: 'Closed-form solution operator.', how: 'Pe^{Dt}P⁻¹, Jordan, or numerically (scaling and squaring).', example: 'A = [[0,−1],[1,0]]: e^{At} = rotation by t.', related: 'Jordan form', deep: '<p>e^{A+B} = e^Ae^B only if AB = BA.</p>' },
      { term: 'Jordan form and generalised eigenvectors', alias: ['jordan form', 'jordan block', 'jordan decomposition', 'jordan chain', 'generalised eigenvector', 'generalized eigenvector', 'nilpotent', 'defective'], def: 'Every complex matrix is similar to a block-diagonal J of blocks λI + N; generalised eigenvectors w satisfy (A − λI)w = v.', purpose: 'Handle defective matrices.', how: 'Chains v, w with (A − λI)v = 0, (A − λI)w = v.', example: '[[−1,1],[0,−1]]: e^{At} = e^{−t}[[1, t], [0, 1]].', related: 'Minimal polynomial', deep: '<p>Number of blocks for λ = geometric multiplicity; total size = algebraic multiplicity.</p>' },
      { term: 'Minimal polynomial', alias: ['minimal polynomial', 'minimum polynomial', 'cayley hamilton', 'annihilating polynomial'], def: 'The monic polynomial m of least degree with m(A) = 0; it divides the characteristic polynomial (Cayley–Hamilton).', purpose: 'Detect diagonalisability.', how: 'Test products of (A − λᵢI).', example: 'diag(2,2,3): (λ−2)(λ−3); [[2,1,0],[0,2,0],[0,0,3]]: (λ−2)²(λ−3).', related: 'Jordan form', deep: '<p>A is diagonalisable ⇔ m has no repeated roots.</p>' }
    ],
    G: function () {
      const O = VCS.ode, A = PRESETS.saddle.A, m = O.modes(A, [1, 0]), c = O.classify(A), J = O.modes(PRESETS.jordan.A, [1, 1]), mn1 = O.minimal(O.M3.diag, [2, 3]), mn2 = O.minimal(O.M3.def, [2, 3]), x1 = O.solve(A, [1, 0], 1);
      const f = v => String(v).replace('-', '−');
      return {
        intro: 'Solve x′ = x + y, y′ = 4x + y with x(0) = (1, 0); classify the origin; then handle the defective system x′ = −x + y, y′ = −y; finally find two minimal polynomials.',
        steps: [
          ['Eigenvalues', `<div class="calc">tr = ${c.tr}, det = ${f(c.det)} → λ² − 2λ − 3 = 0 → λ = ${m.vs.map(v => f(v.l)).join(', ')}; det &lt; 0 → <span class="hl">${c.type}, ${c.stable}</span></div>`],
          ['Eigenvectors', `<div class="calc">${m.vs.map(v => `λ = ${f(v.l)}: v = (${v.v.map(f).join(', ')})`).join('\n')}</div>`],
          ['Fit x₀', `<div class="calc">P c = x₀ → c = (${m.c.map(f).join(', ')})\nx(t) = ½e^{3t}(1, 2) + ½e^{−t}(1, −2)</div>`],
          ['Check at t = 1', `<div class="calc">e^{A·1}x₀ = (${x1.map(v => +v.toFixed(4)).join(', ')}) = ½e³(1,2) + ½e⁻¹(1,−2) ✔</div>`],
          ['Defective system', `<div class="calc">λ = ${f(J.l)} (double), only v = (${J.v.join(', ')}); (A + I)w = v → w = (${J.w.join(', ')})\nx(t) = c₁e^{−t}v + c₂e^{−t}(t v + w): <span class="hl">degenerate stable node</span></div>`],
          ['Minimal polynomials', `<div class="calc">diag(2,2,3): (λ−${mn1[0]})(λ−${mn1[1]}) → diagonalisable\n[[2,1,0],[0,2,0],[0,0,3]]: (λ−2)²(λ−3) (degree ${mn2.length}) → Jordan block of size 2</div>`]
        ],
        result: '<p>The origin is a <b>saddle</b>: the e^{3t} mode along (1, 2) escapes while the e^{−t} mode along (1, −2) decays. The defective system decays like (c + t)e^{−t}.</p>',
        interpret: 'Stability depends only on the signs of the real parts of the eigenvalues; eigenvectors give the directions of approach or escape.',
        tryit: ['Classify x′ = −2x, y′ = −2y + x.', '<div class="calc">λ = −2 (double), one eigenvector → <span class="hl">degenerate stable node</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Equilibrium types for x′ = Ax (2×2)', head: ['Condition', 'Eigenvalues', 'Type', 'Stability'], rows: [['det < 0', 'Real, opposite signs', 'Saddle', 'Unstable'], ['tr² > 4det > 0', 'Real, same sign', 'Node', 'Stable if tr < 0'], ['tr² = 4det', 'Repeated', 'Star / degenerate node', 'Stable if tr < 0'], ['tr² < 4det, tr ≠ 0', 'Complex α ± iβ', 'Spiral', 'Stable if tr < 0'], ['tr = 0, det > 0', '±iβ', 'Centre', 'Neutral']] },
        { title: 'e^{At} for simple matrices', head: ['A', 'e^{At}'], rows: [['diag(λ₁, λ₂)', 'diag(e^{λ₁t}, e^{λ₂t})'], ['[[λ, 1], [0, λ]]', 'e^{λt}[[1, t], [0, 1]]'], ['[[α, −β], [β, α]]', 'e^{αt}[[cos βt, −sin βt], [sin βt, cos βt]]'], ['PDP⁻¹', 'Pe^{Dt}P⁻¹']] }
      ],
      choose: { options: ['Eigen-decomposition', 'Jordan chain', 'Trace–determinant only'], questions: [['Only need: will the system oscillate and is it stable?', [1, 0, 3], [0, 0, 1], 'Qualitative.'], ['A = [[2, 1], [0, 2]], need x(t)', [0, 3, 0], [0, 1, 0], 'Defective.'], ['A has distinct eigenvalues, need x(t)', [3, 0, 1], [1, 0, 0], 'Diagonalise.']] }
    },
    I: {
      adv: [['Complete theory', 'Every linear system solved.'], ['Stability at a glance', 'Signs of Re λ.'], ['Modes have meaning', 'Natural frequencies, decay rates.'], ['Basis of control theory', 'Pole placement.']],
      dis: [['Jordan form unstable numerically', 'Tiny changes change block structure.'], ['Complex arithmetic', 'Needs care.'], ['Only linear', 'Nonlinear systems need linearisation.']],
      lim: [['Local for nonlinear', 'Near equilibria only.'], ['Centres fragile', 'Nonlinear terms decide.'], ['Large n', 'Numerical e^{At} needed.']],
      apps: [['Control systems', ''], ['RLC circuits', ''], ['Vibration', ''], ['Epidemic models', '']]
    },
    J: {
      defs: [['Matrix exponential', `${kw('Σ (At)ᵏ/k!')}, solves x′ = Ax.`], ['Saddle', `Real eigenvalues of ${kw('opposite sign')}.`], ['Generalised eigenvector', `w with ${kw('(A − λI)w = v')}.`]],
      two: [['When is the origin asymptotically stable?', `<p>All eigenvalues have ${kw('negative real part')}.</p>`], ['What do complex eigenvalues produce?', `<p>${kw('Rotation')}: spirals or centres.</p>`], ['Why do te^{λt} terms appear?', `<p>A is ${kw('defective')} (Jordan block).</p>`]],
      five: [['Solve x′ = Ax for a 2×2 with distinct real eigenvalues and an initial condition.', '<p>Section G.</p>'], ['Classify the equilibria for several matrices using the trace–determinant plane.', '<p>Table in H.</p>']],
      ten: [['Solve x′ = 3x + y + t, y′ = 2x + 4y + t² (homogeneous by eigenvalues, particular by undetermined coefficients) and discuss stability.', '<p>λ = 5, 2 (unstable node); particular solution of polynomial form; general = homogeneous + particular.</p>']],
      numerical: [['tr = −4, det = 13. Type?', '<div class="calc">disc 16 − 52 &lt; 0, tr &lt; 0 → <span class="hl">stable spiral</span></div>'], ['tr = 1, det = −6. Type?', '<div class="calc">det &lt; 0 → <span class="hl">saddle</span></div>']],
      marks: '<ul class="mb-0"><li>Eigenpairs: 3.</li><li>General solution: 3.</li><li>Initial condition: 2.</li><li>Stability: 2.</li></ul>',
      keywords: ['x′ = Ax', 'eigen-solution', 'phase portrait', 'saddle', 'node', 'spiral', 'centre', 'stability', 'matrix exponential', 'Jordan', 'minimal polynomial']
    },
    K: [
      { t: 'mcq', q: 'x′ = Ax with eigenvalues 2 and −3. The origin is a…', o: ['Stable node', 'Saddle', 'Spiral', 'Centre'], a: 1, why: 'Opposite signs.', no: ['Needs both negative.', null, 'Needs complex.', 'Needs ±iβ.'] },
      { t: 'tf', q: 'True or false: eigenvalues −1 ± 3i give a stable spiral.', a: true, why: 'Negative real part, complex.' },
      { t: 'num', q: 'tr A = 0, det A = 9. Angular frequency β of the centre?', a: 3, tol: 0, why: 'λ = ±3i.' },
      { t: 'mcq', q: 'For a defective 2×2 with eigenvalue λ, solutions contain…', o: ['Only e^{λt}', 'te^{λt} terms', 'sin and cos', 'Constants only'], a: 1, why: 'Jordan block.', no: ['Not enough.', null, 'Complex case.', 'No.'] },
      { t: 'num', q: 'x′ = −2x, x(0) = 5. Value at t = 0 of x′?', a: -10, tol: 0, why: '−2 × 5.' },
      { t: 'scn', q: 'A controller’s closed-loop eigenvalues are −0.1 ± 5i. The response will…', o: ['Settle smoothly with no overshoot', 'Oscillate fast and decay slowly', 'Grow without bound', 'Stay constant'], a: 1, why: 'Small damping, high frequency.', no: ['That needs real λ.', null, 'Re < 0.', 'No.'] },
      { t: 'fill', q: 'The solution of x′ = Ax, x(0) = x₀ is x(t) = e^{__}x₀.', a: ['At', 'tA'], why: 'Matrix exponential.' },
      { t: 'order', q: 'Order the steps to solve x′ = Ax with x(0) given (diagonalisable).', o: ['Find eigenvalues', 'Find eigenvectors', 'Solve Pc = x₀', 'Write Σcᵢe^{λᵢt}vᵢ'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['det < 0', 'Saddle'], ['tr = 0, det > 0', 'Centre'], ['tr < 0, tr² < 4det', 'Stable spiral'], ['tr > 0, tr² > 4det > 0', 'Unstable node']], why: 'Trace–determinant.' },
      { t: 'tf', q: 'True or false: a matrix is diagonalisable iff its minimal polynomial has no repeated roots.', a: true, why: 'Standard theorem.' },
      { t: 'num', q: 'Degree of the minimal polynomial of [[2,1,0],[0,2,0],[0,0,3]]?', a: 3, tol: 0, why: '(λ−2)²(λ−3).' }
    ],
    L: { scenario: 'A teammate simulating a robot joint sees it oscillate for a long time after every bump and asks how to reason about it before tuning.', model: '<p>“Linearise the joint around rest to get x′ = Ax and look at the <b>eigenvalues</b>. They are a <b>complex pair</b> with a small negative real part — a <b>stable spiral</b>: the imaginary part sets the wobble frequency and the real part how fast it dies out. Increasing damping moves the eigenvalues left and towards the real axis; once the discriminant tr² − 4det becomes non-negative the response becomes a <b>node</b> with no oscillation. Never let any real part go positive — that is instability.”</p>', checklist: ['Linearise', 'Complex eigenvalues', 'Real part = decay', 'Imaginary = frequency', 'Damping → node'] },
    M: {
      myths: [['Complex eigenvalues mean unstable.', 'Sign of the real part decides.', ''], ['e^{A+B} = e^Ae^B.', 'Only if AB = BA.', ''], ['Repeated eigenvalue ⇒ te^{λt}.', 'Only if defective.', ''], ['Centres are robustly stable.', 'Fragile under nonlinear terms.', ''], ['Need all eigenvectors to solve.', 'Jordan chains/e^{At} handle the rest.', '']],
      sheet: { def: 'x(t) = e^{At}x₀ = Σcᵢe^{λᵢt}vᵢ; stability from Re λ; Jordan for defective A.', flow: 'λ → type (tr, det) → eigen-modes → c = P⁻¹x₀ → portrait → e^{At}', points: ['det < 0 saddle.', 'Complex → spiral/centre.', 'tr < 0 & det > 0 stable.', 'te^{λt} if defective.', 'Minimal poly: no repeats ⇔ diagonalisable.'], keywords: ['phase portrait', 'stability', 'e^{At}', 'Jordan', 'minimal polynomial'], formula: 'x = Σ cᵢ e^{λᵢt} vᵢ' }
    }
  });
})();
