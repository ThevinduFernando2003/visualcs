/* VisualCS content — functions of a complex variable: mappings of the plane, limits and continuity, complex derivatives, analytic functions and the Cauchy–Riemann equations, harmonic functions and conjugates, and the elementary functions exp, log (branches), powers and trigonometric/hyperbolic functions (sections A–M). Simulation: js/viz/complex-functions.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const Cx = VCS.calc.C;
  const FUN = {
    sq: { name: 'z²', f: z => Cx.mul(z, z), analytic: true },
    exp: { name: 'eᶻ', f: Cx.exp, analytic: true },
    inv: { name: '1/z', f: z => Cx.div([1, 0], z), analytic: true },
    conj: { name: 'z̄', f: Cx.conj, analytic: false },
    abs2: { name: '|z|²', f: z => [z[0] * z[0] + z[1] * z[1], 0], analytic: false },
    sin: { name: 'sin z', f: Cx.sin, analytic: true }
  };
  /** Partial derivatives of u and v at (x, y) and the Cauchy–Riemann residuals. */
  function cauchyRiemann(f, x, y, h = 1e-5) {
    const F = (a, b) => f([a, b]), ux = (F(x + h, y)[0] - F(x - h, y)[0]) / (2 * h), uy = (F(x, y + h)[0] - F(x, y - h)[0]) / (2 * h), vx = (F(x + h, y)[1] - F(x - h, y)[1]) / (2 * h), vy = (F(x, y + h)[1] - F(x, y - h)[1]) / (2 * h);
    return { ux, uy, vx, vy, cr1: ux - vy, cr2: uy + vx, ok: Math.abs(ux - vy) < 1e-6 && Math.abs(uy + vx) < 1e-6, deriv: [ux, vx] };
  }
  /** Difference quotient (f(z₀ + Δz) − f(z₀))/Δz for Δz approaching along direction θ. */
  const quotient = (f, z0, theta, r = 1e-4) => { const dz = [r * Math.cos(theta), r * Math.sin(theta)]; return Cx.div(Cx.sub(f(Cx.add(z0, dz)), f(z0)), dz); };
  /** z̄/z along the ray at angle θ: e^{−2iθ}, so the limit at 0 does not exist. */
  const barOverZ = theta => Cx.div(Cx.conj([Math.cos(theta), Math.sin(theta)]), [Math.cos(theta), Math.sin(theta)]);
  /** Laplacian of a real function by central differences. */
  const laplace = (u, x, y, h = 1e-3) => (u(x + h, y) + u(x - h, y) + u(x, y + h) + u(x, y - h) - 4 * u(x, y)) / (h * h);
  const HARM = { u: (x, y) => x * x - y * y, v: (x, y) => 2 * x * y, u2: (x, y) => Math.exp(x) * Math.cos(y), v2: (x, y) => Math.exp(x) * Math.sin(y) };
  /** Principal logarithm and principal power zʷ = e^{w Log z}. */
  const Log = z => Cx.log(z), powP = (z, w) => Cx.exp(Cx.mul(w, Cx.log(z)));
  VCS.cfun = { FUN, cauchyRiemann, quotient, barOverZ, laplace, HARM, Log, powP };

  const c = z => Cx.str(z, 4);
  VCS.defineTopic('complex-functions', {
    tagline: 'A complex function w = f(z) maps one plane onto another, bending grids into curves. It is <b>analytic</b> when it has a derivative that does not depend on the direction of approach — exactly when its real and imaginary parts obey the <b>Cauchy–Riemann equations</b>, which also makes them <b>harmonic</b>. eᶻ, Log z, zʷ and sin z extend familiar functions with surprising new behaviour.',
    A: {
      what: 'A function of a complex variable w = f(z) = u(x, y) + i v(x, y), z = x + iy, sends points of the z-plane to the w-plane; it is visualised by how it maps lines, circles and regions (z² doubles angles and squares lengths, eᶻ sends horizontal lines to rays and vertical lines to circles, 1/z turns circles and lines into circles and lines). Limits are taken as z → z₀ from every direction in the plane: lim f(z) = L if |f(z) − L| can be made small for all z close to z₀, so a limit fails to exist if two paths give different values (z̄/z equals e^{−2iθ} along the ray at angle θ, so it has no limit at 0). Continuity follows the real definition. The derivative f′(z₀) = lim_{Δz→0} [f(z₀ + Δz) − f(z₀)]/Δz must be the same for every direction of Δz — a much stronger requirement than real differentiability. Writing it along the real and imaginary directions gives the Cauchy–Riemann equations uₓ = v_y and u_y = −vₓ; if the partial derivatives are continuous and satisfy them, f is differentiable and f′ = uₓ + i vₓ (in polar form u_r = v_θ/r, v_r = −u_θ/r). A function is analytic (holomorphic) at z₀ if it is differentiable in a neighbourhood of z₀ and entire if analytic everywhere; polynomials, eᶻ, sin z and cos z are entire, rational functions are analytic except at zeros of the denominator, while z̄, |z|², Re z are nowhere analytic (|z|² is differentiable only at 0). Points where f fails to be analytic but is analytic nearby are singular points. If f = u + iv is analytic then u and v are harmonic (uₓₓ + u_yy = 0) and v is a harmonic conjugate of u; their level curves cross at right angles. Elementary functions: eᶻ = eˣ(cos y + i sin y) is periodic with period 2πi and never zero; the logarithm log z = ln|z| + i arg z is multivalued (adding 2πik), the principal value Log z = ln|z| + i Arg z with −π < Arg z ≤ π has a branch cut on the negative real axis and is analytic elsewhere with derivative 1/z; complex powers zʷ = e^{w log z} (e.g. iⁱ = e^{−π/2} for the principal value); sin z = (e^{iz} − e^{−iz})/2i and cos z are unbounded (|sin z|² = sin²x + sinh²y), and sinh z, cosh z relate by sin(iz) = i sinh z.',
      why: 'Analytic functions are the backbone of complex analysis and of 2-D potential theory: their real and imaginary parts solve Laplace’s equation, so they model steady heat flow, electrostatics and ideal fluid flow, and conformal mappings transform hard geometries into easy ones. Signal processing (Laplace and z-transforms), control theory and quantum mechanics all rely on them.',
      problem: 'Understand how complex functions behave and recognise when they are differentiable (analytic).',
      where: 'Potential flow around wings (Joukowski map), electrostatics and heat conduction in 2-D, control and signal processing (poles of transfer functions), fractals and dynamics, quantum mechanics.',
      happens: 'Write f(z) = u + iv → test limits along paths → compute uₓ, u_y, vₓ, v_y → check Cauchy–Riemann → if satisfied (continuously), f′ = uₓ + ivₓ → u, v harmonic; for exp/log/powers choose branches carefully.',
      model: '<b>A rubber sheet:</b> a complex function stretches and rotates a rubber sheet with a grid painted on it. An analytic function stretches each tiny square into another tiny square — same amount in every direction, just rotated and scaled — so right angles stay right angles. z̄ flips the sheet over like a mirror, which no analytic function can do.',
      outcomes: ['Write f(z) as u + iv and visualise mappings.', 'Show that a limit does not exist using two paths.', 'Apply the Cauchy–Riemann equations to test analyticity and compute f′.', 'Verify that u is harmonic and find a harmonic conjugate.', 'Evaluate eᶻ, Log z and principal powers, identifying branch cuts.', 'Use complex trigonometric and hyperbolic identities.']
    },
    B: {
      title: 'Stretching a rubber sheet',
      story: 'Paint a square grid on a rubber sheet and apply w = z²: every small square becomes a small curved square, twice the angle around the origin and stretched by 2|z| — but its corners stay right angles. The same grid under z̄ is mirrored, and near 0 the quotient z̄/z points in the direction e^{−2iθ}: approaching along the real axis gives 1, along the imaginary axis −1, along y = x gives −i — no single limit, so z̄ has no derivative anywhere. For z² the partial derivatives satisfy uₓ = 2x = v_y and u_y = −2y = −vₓ at every point, so z² is entire with derivative 2z; u = x² − y² and v = 2xy are harmonic, and their level curves cross at right angles. eᶻ wraps the plane around the origin with period 2πi; its inverse, the principal logarithm, jumps by 2πi across the negative real axis. And the bounded-looking sin z is anything but: at z = 1 + 2i, |sin z| ≈ 3.72.',
      life: [['🧽', 'Stretching a painted rubber sheet', 'Mapping.'], ['🪞', 'A mirror flip', 'z̄ is not analytic.'], ['🌡️', 'Steady heat in a plate', 'Harmonic functions.'], ['✈️', 'Airflow around a wing', 'Conformal maps.'], ['🔁', 'A spiral staircase of values', 'Branches of log.']],
      tech: [['f = u + iv', 'Real and imaginary parts', ''], ['uₓ = v_y, u_y = −vₓ', 'Cauchy–Riemann', ''], ['f′ = uₓ + ivₓ', 'Derivative', ''], ['∇²u = 0', 'Harmonic', ''], ['Log z', 'ln|z| + i Arg z', '']],
      map: [['Rubber sheet', 'Complex plane', ''], ['Squares stay squares', 'Conformal (analytic, f′ ≠ 0)', ''], ['Mirror flip', 'z̄', ''], ['Temperature in a plate', 'Harmonic u', '']],
      reality: 'Engineers use conformal mapping (e.g. the Joukowski transform) to compute flow and fields around shapes; numerical libraries implement complex log and powers with the principal branch and a cut on the negative real axis.'
    },
    C: {
      intro: 'From a formula to analyticity and its consequences.',
      math: `<div class="formula">f′(z) = lim_{Δz→0} [f(z + Δz) − f(z)]/Δz &nbsp;&nbsp; Cauchy–Riemann: uₓ = v_y, u_y = −vₓ &nbsp;&nbsp; f′ = uₓ + i vₓ</div>
        <div class="formula" style="font-size:1rem">eᶻ = eˣ(cos y + i sin y) &nbsp;&nbsp; Log z = ln|z| + i Arg z &nbsp;&nbsp; zʷ = e^{w Log z} &nbsp;&nbsp; |sin z|² = sin²x + sinh²y</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Testing and using analyticity', desc: 'Split f into u and v, compute the four partial derivatives and test the Cauchy–Riemann equations. Analytic functions have derivatives, harmonic real and imaginary parts and angle-preserving maps.',
        nodes: [['f', 10, 70, 140, 60, 'f(z)', 'formula', 'slate'], ['uv', 190, 70, 160, 60, 'u + iv', 'split', 'blue'], ['pd', 390, 70, 170, 60, 'uₓ, u_y, vₓ, v_y', 'partials', 'blue'], ['cr', 600, 70, 170, 60, 'Cauchy–Riemann?', 'uₓ = v_y, u_y = −vₓ', 'amber'], ['an', 820, 10, 260, 56, 'Analytic', 'f′ = uₓ + ivₓ · harmonic · conformal', 'green'], ['na', 820, 140, 260, 56, 'Not analytic', 'e.g. z̄, |z|²', 'red']],
        edges: [['f', 'uv', ''], ['uv', 'pd', ''], ['pd', 'cr', ''], ['cr', 'an', 'yes'], ['cr', 'na', 'no']]
      },
      legend: [['blue', 'Compute'], ['amber', 'Test'], ['green', 'Analytic'], ['red', 'Not analytic']]
    },
    D: {
      intro: 'Watch z² bend a grid, see z̄/z give different limits along different rays, check the Cauchy–Riemann equations for several functions at a point you choose, draw the orthogonal level curves of a harmonic pair, follow eᶻ and the logarithm’s branch cut, and see sin z grow off the real axis.',
      whatif: 'Move the evaluation point: the Cauchy–Riemann residuals stay 0 for z², eᶻ, 1/z and sin z and are non-zero for z̄ and |z|² (except at the origin for |z|²).',
      reality: 'Partial derivatives are computed by central differences; mapped grids are images of real grid lines under the actual functions.'
    },
    E: [
      ['Mappings', 'See how f moves lines and regions.', 'Geometric intuition.', 'w = f(z)', 'Grid in z-plane', 'Image grid', 'Limits.'],
      ['Limits along paths', 'Value must not depend on direction.', 'Basis of continuity and derivatives.', 'Two-path test', 'f, z₀', 'Limit or no limit', 'Derivatives.'],
      ['Cauchy–Riemann', 'uₓ = v_y, u_y = −vₓ.', 'Test analyticity, compute f′.', 'Direction-free derivative', 'u, v', 'Analytic or not', 'Consequences.'],
      ['Harmonic functions', '∇²u = 0; find conjugate v.', 'Solve Laplace’s equation.', 'Orthogonal level curves', 'u', 'v, f = u + iv', 'Elementary functions.'],
      ['Exp and log', 'eᶻ periodic; Log with a branch cut.', 'Inverse functions need branches.', 'Arg ∈ (−π, π]', 'z', 'eᶻ, Log z, zʷ', 'Trig.'],
      ['Complex trig', 'sin z, cos z, sinh z unbounded.', 'New behaviour off the real axis.', 'Euler’s formula', 'z = x + iy', '|sin z|² = sin²x + sinh²y', 'Done.']
    ],
    F: [
      { term: 'Complex function and mapping', alias: ['complex function', 'mapping', 'w = f(z)', 'conformal map', 'conformal mapping'], def: 'w = f(z) = u(x, y) + i v(x, y), viewed as a map from the z-plane to the w-plane.', purpose: 'Visualise and model 2-D problems.', how: 'Track images of grid lines.', example: 'z² doubles angles.', related: 'Conformal map', deep: '<p>Analytic maps with f′ ≠ 0 preserve angles (conformal).</p>' },
      { term: 'Limit (two-path test)', alias: ['limit', 'complex limit', 'two path test', 'continuity'], def: 'f(z) → L as z → z₀ from every direction.', purpose: 'Define continuity and derivatives.', how: 'Different limits along two paths ⇒ no limit.', example: 'z̄/z: 1 on the real axis, −1 on the imaginary axis.', related: 'Derivative', deep: '<p>In polar form z̄/z = e^{−2iθ} depends only on the angle.</p>' },
      { term: 'Cauchy–Riemann equations', alias: ['cauchy riemann', 'cauchy-riemann', 'c-r equations', 'cr equations'], def: 'uₓ = v_y and u_y = −vₓ.', purpose: 'Necessary (and with continuity, sufficient) for differentiability.', how: 'Compute four partials.', example: 'z²: 2x = 2x, −2y = −2y.', related: 'Analytic', deep: '<p>Polar form: u_r = v_θ/r, v_r = −u_θ/r.</p>' },
      { term: 'Analytic (holomorphic) function', alias: ['analytic', 'holomorphic', 'entire function', 'entire', 'singular point'], def: 'Differentiable at every point of a neighbourhood; entire if analytic on all of ℂ.', purpose: 'Central class of complex analysis.', how: 'C-R with continuous partials on an open set.', example: 'eᶻ, sin z, polynomials are entire.', related: 'Singularity', deep: '<p>|z|² is differentiable only at 0, so it is analytic nowhere.</p>' },
      { term: 'Harmonic function and conjugate', alias: ['harmonic', 'harmonic function', 'harmonic conjugate', 'laplace equation'], def: 'u with uₓₓ + u_yy = 0; v is a conjugate if u + iv is analytic.', purpose: 'Steady heat, potential flow, electrostatics.', how: 'Integrate v_y = uₓ, then fix with vₓ = −u_y.', example: 'u = x² − y² → v = 2xy.', related: 'Laplace equation', deep: '<p>Level curves of u and v are orthogonal where f′ ≠ 0.</p>' },
      { term: 'Complex logarithm and branch cut', alias: ['complex logarithm', 'log z', 'principal value', 'branch cut', 'branch', 'arg'], def: 'log z = ln|z| + i(Arg z + 2πk); Log z uses Arg ∈ (−π, π].', purpose: 'Invert eᶻ.', how: 'Choose a branch; Log is analytic off the cut (−∞, 0].', example: 'Log(−1) = iπ.', related: 'Complex powers', deep: '<p>zʷ = e^{w log z} inherits the branch: iⁱ = e^{−π/2 − 2πk}.</p>' },
      { term: 'Complex exponential and trig functions', alias: ['complex exponential', 'e^z', 'euler formula', 'sin z', 'cos z', 'sinh', 'cosh'], def: 'eᶻ = eˣ(cos y + i sin y); sin z = (e^{iz} − e^{−iz})/2i.', purpose: 'Extend elementary functions.', how: 'Use Euler’s formula.', example: '|sin(1 + 2i)| ≈ 3.72.', related: 'Hyperbolic functions', deep: '<p>eᶻ has period 2πi; sin z and cos z are unbounded on ℂ (Liouville).</p>' }
    ],
    G: function () {
      const F = VCS.cfun, z0 = [1, 0.5], cr = k => F.cauchyRiemann(F.FUN[k].f, ...z0), f4 = v => (+v.toFixed(4)).toString(), s = VCS.calc.C.sin([1, 2]);
      return {
        intro: 'Point z₀ = 1 + 0.5i; functions z², eᶻ, 1/z, z̄, |z|²; harmonic u = x² − y².',
        steps: [
          ['Limit of z̄/z at 0', `<div class="calc">along the real axis: ${c(F.barOverZ(0))}\nalong the imaginary axis: ${c(F.barOverZ(Math.PI / 2))}\nalong y = x: ${c(F.barOverZ(Math.PI / 4))} → no limit</div>`],
          ['Cauchy–Riemann at z₀', `<div class="calc">${['sq', 'exp', 'inv', 'conj', 'abs2'].map(k => { const r = cr(k); return `${F.FUN[k].name.padEnd(4)} uₓ ${f4(r.ux)}, v_y ${f4(r.vy)}, u_y ${f4(r.uy)}, −vₓ ${f4(-r.vx)} → ${r.ok ? `analytic, f′ = ${c(r.deriv)}` : 'fails'}`; }).join('\n')}</div>`],
          ['Harmonic conjugate', `<div class="calc">u = x² − y²: uₓₓ + u_yy = 2 − 2 = 0\nv_y = uₓ = 2x → v = 2xy + g(x); vₓ = 2y + g′ = −u_y = 2y → g = C\nf = u + iv = z²</div>`],
          ['Exponential, logarithm and powers', `<div class="calc">e^{1 + iπ/2} = ${c(VCS.calc.C.exp([1, Math.PI / 2]))}\nLog(−1) = ${c(F.Log([-1, 0]))};  Log(1 + i) = ${c(F.Log([1, 1]))}\niⁱ (principal) = ${c(F.powP([0, 1], [0, 1]))} = e^{−π/2}</div>`],
          ['Complex sine', `<div class="calc">sin(1 + 2i) = sin 1 cosh 2 + i cos 1 sinh 2 = ${c(s)}\n|sin z|² = ${f4(s[0] ** 2 + s[1] ** 2)} = sin²1 + sinh²2 = ${f4(Math.sin(1) ** 2 + Math.sinh(2) ** 2)}</div>`]
        ],
        result: '<p>z², eᶻ and 1/z pass the Cauchy–Riemann test (derivatives 2z, eᶻ, −1/z²); z̄ and |z|² fail.</p>',
        interpret: 'Analytic means “depends on z alone”, not on z̄: any formula involving z̄ (like |z|² = z z̄) is a warning sign.',
        tryit: ['Is f(z) = x² + iy² analytic anywhere?', '<div class="calc">uₓ = 2x, v_y = 2y, u_y = 0 = −vₓ → only on the line y = x: differentiable there but <span class="hl">analytic nowhere</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Common functions', head: ['f(z)', 'u, v', 'Analytic?', 'f′'], rows: [['z²', 'x² − y², 2xy', 'Entire', '2z'], ['eᶻ', 'eˣ cos y, eˣ sin y', 'Entire', 'eᶻ'], ['1/z', 'x/|z|², −y/|z|²', 'ℂ \\ {0}', '−1/z²'], ['Log z', 'ln|z|, Arg z', 'Off (−∞, 0]', '1/z'], ['z̄', 'x, −y', 'Nowhere', '—'], ['|z|²', 'x² + y², 0', 'Nowhere (differentiable at 0)', '—']] },
        { title: 'Real vs complex differentiability', head: ['Property', 'Real f(x)', 'Complex f(z)'], rows: [['Approach directions', 'Two (left/right)', 'Infinitely many'], ['Differentiable once ⇒', 'Nothing more', 'Infinitely differentiable (analytic)'], ['Bounded on whole domain, differentiable everywhere', 'Possible (sin x)', 'Only constants (Liouville)'], ['Real & imaginary parts', '—', 'Harmonic']] }
      ],
      choose: { options: ['Analytic', 'Not analytic', 'Analytic except at points'], questions: [['sin z cosh z', [3, 0, 0], [1, 0, 0], 'Products of entire functions.'], ['Re(z)·z', [0, 3, 0], [0, 1, 0], 'Involves z̄.'], ['(z + 1)/(z² + 4)', [0, 0, 3], [0, 0, 1], 'Singular at ±2i.']] }
    },
    I: {
      adv: [['Strong structure', 'One derivative implies all.'], ['Solves Laplace’s equation', 'Harmonic parts.'], ['Conformal maps', 'Transform geometries.'], ['Compact formulas', 'Euler’s formula.']],
      dis: [['Multivalued inverses', 'Branches of log, roots, powers.'], ['Counter-intuitive behaviour', 'sin z unbounded.'], ['Strict condition', 'Many smooth real maps are not analytic.']],
      lim: [['Only 2-D', 'No direct 3-D analogue.'], ['Branch cuts are conventions', 'Must be stated.'], ['Singularities', 'Exclude points.']],
      apps: [['Potential flow and aerodynamics', ''], ['2-D heat and electrostatics', ''], ['Signals and control', ''], ['Fractals', '']]
    },
    J: {
      defs: [['Analytic function', `A function ${kw('differentiable in a neighbourhood')} of each point of its domain.`], ['Cauchy–Riemann equations', `${kw('uₓ = v_y')} and ${kw('u_y = −vₓ')}, conditions for complex differentiability.`], ['Harmonic function', `A twice-differentiable u with ${kw('uₓₓ + u_yy = 0')}.`]],
      two: [['Show lim_{z→0} z̄/z does not exist.', `<p>Real axis gives ${kw('1')}, imaginary axis gives ${kw('−1')}.</p>`], ['Why is |z|² not analytic?', `<p>C-R hold ${kw('only at z = 0')}, not in any neighbourhood.</p>`], ['What is Log(−1)?', `<p>${kw('iπ')} (principal value).</p>`]],
      five: [['Show that u = x² − y² is harmonic and find its harmonic conjugate.', '<p>uₓₓ + u_yy = 2 − 2 = 0; v_y = 2x ⇒ v = 2xy + g(x); vₓ = 2y + g′ = −u_y = 2y ⇒ g constant; f = z² + iC.</p>'], ['Prove |sin z|² = sin²x + sinh²y.', '<p>sin z = sin x cosh y + i cos x sinh y; |sin z|² = sin²x cosh²y + cos²x sinh²y = sin²x(1 + sinh²y) + cos²x sinh²y = sin²x + sinh²y.</p>']],
      ten: [['Discuss differentiability of complex functions: define the derivative, derive the Cauchy–Riemann equations, test z², eᶻ, z̄ and |z|², show the real and imaginary parts of an analytic function are harmonic, and explain the principal logarithm.', '<p>Limit along real and imaginary directions → C-R; z², eᶻ pass; z̄ fails, |z|² only at 0; uₓₓ = v_yx = v_xy = −u_yy; Log z = ln|z| + i Arg z, cut on (−∞, 0], derivative 1/z.</p>']],
      numerical: [['|e^{2 + 3i}|?', '<div class="calc">e² ≈ <span class="hl">7.389</span></div>'], ['Arg(−1 − i)?', '<div class="calc"><span class="hl">−3π/4</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 2.</li><li>C-R derivation and tests: 5.</li><li>Harmonic / log: 3.</li></ul>',
      keywords: ['complex function', 'limit', 'derivative', 'Cauchy–Riemann', 'analytic', 'entire', 'harmonic', 'harmonic conjugate', 'principal logarithm', 'branch cut']
    },
    K: [
      { t: 'mcq', q: 'Which function is entire?', o: ['z̄', '|z|²', 'eᶻ', 'Log z'], a: 2, why: 'Analytic everywhere.', no: ['Nowhere analytic.', 'Nowhere analytic.', null, 'Branch cut.'] },
      { t: 'tf', q: 'True or false: if f is analytic, its real part is harmonic.', a: true, why: 'From C-R.' },
      { t: 'fill', q: 'Cauchy–Riemann: uₓ = v_y and u_y = ____.', a: ['-vx', '−vₓ', '-v_x', '−vx', '- vx'], why: 'Second equation.' },
      { t: 'num', q: 'Imaginary part of Log(−1) (2 d.p.)?', a: 3.14, tol: 0.01, why: 'π.' },
      { t: 'num', q: 'Principal value of iⁱ (3 d.p.)?', a: 0.208, tol: 0.001, why: 'e^{−π/2}.' },
      { t: 'scn', q: 'Two different paths into z₀ give different limits of f. What can you conclude?', o: ['f is continuous at z₀', 'The limit does not exist', 'f is analytic', 'Use L’Hôpital'], a: 1, why: 'Two-path test.', no: ['No.', null, 'No.', 'Irrelevant.'] },
      { t: 'order', q: 'Order a test for analyticity.', o: ['Write f = u + iv', 'Compute uₓ, u_y, vₓ, v_y', 'Check uₓ = v_y and u_y = −vₓ on an open set', 'If they hold with continuous partials, f′ = uₓ + ivₓ'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['z²', '2z'], ['eᶻ', 'eᶻ'], ['1/z', '−1/z²'], ['Log z', '1/z']], why: 'Derivatives.' },
      { t: 'tf', q: 'True or false: sin z is bounded on the complex plane.', a: false, why: '|sin z|² = sin²x + sinh²y grows.' },
      { t: 'mcq', q: 'Harmonic conjugate of u = x² − y²?', o: ['x² + y²', '2xy', '−2xy', 'xy'], a: 1, why: 'u + iv = z².', no: ['Not harmonic conj.', null, 'Sign.', 'Factor.'] },
      { t: 'num', q: 'Modulus of sin(1 + 2i) (2 d.p.)?', a: 3.72, tol: 0.01, why: '√(sin²1 + sinh²2).' }
    ],
    L: { scenario: 'Explain what it means for a complex function to be analytic and how to test it.', model: '<p>“A complex derivative f′(z) = lim [f(z + Δz) − f(z)]/Δz must give the <b>same limit from every direction</b>. Taking Δz real and then imaginary and equating gives the <b>Cauchy–Riemann equations</b> uₓ = v_y, u_y = −vₓ; with continuous partials they guarantee differentiability, and then f′ = uₓ + ivₓ. A function differentiable on a neighbourhood is <b>analytic</b>: polynomials, eᶻ and sin z everywhere, rational functions except at poles, Log z off its <b>branch cut</b>, but z̄ and |z|² nowhere. The real and imaginary parts of an analytic function are <b>harmonic</b>, and analytic maps preserve angles.”</p>', checklist: ['Direction-independent limit', 'C-R derivation', 'f′ = uₓ + ivₓ', 'Examples and non-examples', 'Harmonic parts', 'Branch cut for Log'] },
    M: {
      myths: [['Smooth u and v make f analytic.', 'They must satisfy Cauchy–Riemann.', ''], ['Log z is a single function.', 'It is multivalued; Log is one branch.', ''], ['sin z is between −1 and 1.', 'Only on the real axis.', ''], ['Differentiable at one point means analytic there.', 'Needs a whole neighbourhood.', ''], ['eᶻ can be zero.', 'Never — |eᶻ| = eˣ > 0.', '']],
      sheet: { def: 'Calculus of f(z) = u + iv.', flow: 'split u, v → partials → C-R → analytic → f′, harmonic parts', points: ['uₓ = v_y, u_y = −vₓ.', 'f′ = uₓ + ivₓ.', 'Analytic ⇒ u, v harmonic.', 'Log z = ln|z| + i Arg z, cut on (−∞, 0].', '|sin z|² = sin²x + sinh²y.'], keywords: ['analytic', 'C-R', 'harmonic', 'Log', 'branch'], formula: 'uₓ = v_y, u_y = −vₓ' }
    }
  });
})();
