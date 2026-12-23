/* VisualCS content — residue theory: isolated singularities (removable, poles, essential), computing residues, the residue theorem, and evaluating real integrals — trigonometric integrals over [0, 2π], improper rational integrals and Fourier-type integrals with Jordan’s lemma (sections A–M). Simulation: js/viz/residues.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const K = VCS.calc, Cx = K.C, PI = Math.PI;
  const inv = z => Cx.div([1, 0], z);
  /** Residue at z₀ by a small contour: (1/2πi)∮_{|z − z₀| = r} f dz. */
  const residueNumeric = (f, z0, r = 1e-2) => Cx.div(K.contour(f, t => [z0[0] + r * Math.cos(t), z0[1] + r * Math.sin(t)], 0, 2 * PI, 800), [0, 2 * PI]);
  const EX = {
    removable: { name: 'sin z / z', f: z => Cx.div(Cx.sin(z), z), z0: [0, 0], type: 'removable', res: 0 },
    pole2: { name: '1/z²', f: z => inv(Cx.mul(z, z)), z0: [0, 0], type: 'pole of order 2', res: 0 },
    simple: { name: 'eᶻ/(z − 1)', f: z => Cx.div(Cx.exp(z), Cx.sub(z, [1, 0])), z0: [1, 0], type: 'simple pole', res: Math.E },
    double: { name: 'eᶻ/z²', f: z => Cx.div(Cx.exp(z), Cx.mul(z, z)), z0: [0, 0], type: 'pole of order 2', res: 1 },
    essential: { name: 'e^{1/z}', f: z => Cx.exp(inv(z)), z0: [0, 0], type: 'essential', res: 1, r: 1 },
    cot: { name: 'cos z / sin z', f: z => Cx.div(Cx.cos(z), Cx.sin(z)), z0: [0, 0], type: 'simple pole', res: 1 }
  };
  /* Residue theorem example: f = (z + 1)/(z(z − 2)) on |z| = 3: Res₀ = −1/2, Res₂ = 3/2, ∮ = 2πi. */
  const RT = z => Cx.div(Cx.add(z, [1, 0]), Cx.mul(z, Cx.sub(z, [2, 0])));
  const rtContour = (r = 3) => K.contour(RT, t => [r * Math.cos(t), r * Math.sin(t)], 0, 2 * PI, 1200);
  /* Real integrals and their residue values. */
  const REAL = {
    trig: { name: '∫₀^{2π} dθ/(2 + cos θ)', exact: 2 * PI / Math.sqrt(3), numeric: () => K.simpson(t => 1 / (2 + Math.cos(t)), 0, 2 * PI, 400) },
    rat: { name: '∫_{−∞}^{∞} dx/(x² + 1)²', exact: PI / 2, numeric: () => K.simpson(x => 1 / (x * x + 1) ** 2, -200, 200, 40000) },
    quart: { name: '∫_{−∞}^{∞} dx/(x⁴ + 1)', exact: PI / Math.SQRT2, numeric: () => K.simpson(x => 1 / (x ** 4 + 1), -200, 200, 40000) },
    four: { name: '∫_{−∞}^{∞} cos x/(x² + 1) dx', exact: PI / Math.E, numeric: () => K.simpson(x => Math.cos(x) / (x * x + 1), -400, 400, 80000) + 2 * (Math.sin(400) / (400 * 400)) }
  };
  /** Contribution of the upper semicircular arc of radius R: ∫ f dz for f = 1/(z² + 1)² and e^{iz}/(z² + 1). */
  const arc = (f, R) => K.contour(f, t => [R * Math.cos(t), R * Math.sin(t)], 0, PI, 800);
  const fRat = z => inv(Cx.pow(Cx.add(Cx.mul(z, z), [1, 0]), 2)), fFour = z => Cx.div(Cx.exp(Cx.mul([0, 1], z)), Cx.add(Cx.mul(z, z), [1, 0]));
  /** Unit-circle substitution for 1/(2 + cos θ): integrand 2/(i(z² + 4z + 1)), poles −2 ± √3. */
  const trigPoles = [-2 + Math.sqrt(3), -2 - Math.sqrt(3)];
  VCS.residue = { residueNumeric, EX, RT, rtContour, REAL, arc, fRat, fFour, trigPoles };

  VCS.defineTopic('residues', {
    tagline: 'Around each <b>isolated singularity</b> an analytic function leaves a single number behind — its <b>residue</b>, the coefficient of 1/(z − z₀). The <b>residue theorem</b> says a loop integral is just 2πi times the sum of residues inside, which turns hard <b>real integrals</b> — of trigonometric functions, rational functions and Fourier integrals — into a few lines of algebra.',
    A: {
      what: 'A point z₀ is an isolated singularity of f if f is analytic in a punctured disk 0 < |z − z₀| < R but not at z₀; there f has a Laurent series Σ cₙ(z − z₀)ⁿ. The singularity is removable if the principal part (negative powers) vanishes (sin z/z at 0 — define f(0) = 1), a pole of order m if the principal part ends at (z − z₀)^{−m} (equivalently f = g/(z − z₀)^m with g analytic, g(z₀) ≠ 0; then |f| → ∞), and essential if infinitely many negative powers occur (e^{1/z} at 0; near it f takes nearly every value — Casorati–Weierstrass / Picard). The residue Res(f, z₀) is the coefficient c₋₁, so ∮_{small circle} f dz = 2πi·Res. Ways to compute it: read c₋₁ from a Laurent series; for a simple pole Res = lim_{z→z₀} (z − z₀) f(z), and if f = p/q with q(z₀) = 0, q′(z₀) ≠ 0, Res = p(z₀)/q′(z₀); for a pole of order m, Res = (1/(m − 1)!) lim d^{m−1}/dz^{m−1} [(z − z₀)^m f(z)]. The residue theorem: if f is analytic inside and on a simple closed contour C except at finitely many singular points z₁ … zₙ inside C, then ∮_C f dz = 2πi Σ Res(f, zₖ). Applications to real integrals: (1) trigonometric integrals ∫₀^{2π} R(cos θ, sin θ) dθ become contour integrals over |z| = 1 with z = e^{iθ}, cos θ = (z + 1/z)/2, sin θ = (z − 1/z)/2i, dθ = dz/(iz); (2) improper integrals ∫_{−∞}^{∞} P(x)/Q(x) dx with deg Q ≥ deg P + 2 and no real zeros of Q equal 2πi Σ residues in the upper half-plane, because the integral over a large semicircle tends to 0 (ML-bound ~ 1/R); (3) Fourier-type integrals ∫ P/Q · cos(ax) dx, ∫ P/Q · sin(ax) dx (a > 0) are the real and imaginary parts of ∫ P/Q · e^{iax} dx, and Jordan’s lemma makes the arc vanish even when deg Q = deg P + 1. Variants handle poles on the real axis (principal values with indented contours) and branch cuts (keyhole contours).',
      why: 'The residue theorem is one of the most practical results in mathematics: it evaluates integrals that resist every real technique, computes inverse Laplace and z-transforms (the poles of a transfer function determine a system’s response), and sums series.',
      problem: 'Evaluate closed contour integrals and difficult real definite integrals quickly and exactly.',
      where: 'Control engineering (poles and residues of transfer functions, partial fractions), signal processing (inverse z-transform), physics (Green’s functions, propagators), probability (characteristic functions), evaluating Fourier integrals.',
      happens: 'Find the singularities of f → classify them and keep those inside C → compute each residue (limit, p/q′, derivative formula or Laurent series) → ∮ = 2πi Σ Res → for real integrals, choose the contour (unit circle or semicircle), check the arc vanishes, take real or imaginary parts.',
      model: '<b>Toll booths on a ring road:</b> driving all the way round a ring road, the total toll is the sum of the booths you pass inside the ring — the road’s length and shape do not matter. Each singularity is a booth, its residue is the toll, and 2πi is the exchange rate.',
      outcomes: ['Classify isolated singularities as removable, poles (with order) or essential.', 'Compute residues at simple and higher-order poles.', 'Apply the residue theorem to closed contours.', 'Evaluate trigonometric integrals over [0, 2π] with z = e^{iθ}.', 'Evaluate improper rational integrals with a semicircular contour.', 'Evaluate Fourier-type integrals using Jordan’s lemma.']
    },
    B: {
      title: 'Toll booths and a semicircle',
      story: 'sin z/z looks singular at 0 but its Laurent series 1 − z²/6 + … has no negative powers: the singularity is removable. 1/z² blows up like 1/r² — a pole of order 2 — but its residue is 0; eᶻ/z² is also a double pole, with residue 1 (the coefficient of 1/z in (1 + z + z²/2 + …)/z²). e^{1/z} is wild: approaching 0 from the right it explodes, from the left it vanishes — an essential singularity with residue 1. For (z + 1)/(z(z − 2)) the residues are −1/2 at 0 and 3/2 at 2, so around |z| = 3 the integral is 2πi × 1; numerically integrating round the circle gives the same 6.2832i. The same machinery evaluates real integrals: ∫₀^{2π} dθ/(2 + cos θ) becomes a contour integral with one pole inside the unit circle at −2 + √3, giving 2π/√3 ≈ 3.628; ∫ dx/(x² + 1)² over the whole line equals 2πi × the residue at i, π/2; and ∫ cos x/(x² + 1) dx = Re ∫ e^{iz}/(z² + 1) = π/e ≈ 1.156, with the big semicircle contributing nothing as its radius grows.',
      life: [['🛣️', 'Toll booths on a ring road', 'Sum of residues inside.'], ['🎛️', 'Poles of a filter', 'System response.'], ['🌋', 'A spring vs a volcano', 'Pole vs essential singularity.'], ['🌈', 'An arc that shrinks to nothing', 'Jordan’s lemma.'], ['📐', 'Integrals from algebra', 'Real integrals by residues.']],
      tech: [['Removable / pole / essential', 'Classification', ''], ['Res = c₋₁', 'Residue', ''], ['p(z₀)/q′(z₀)', 'Simple pole formula', ''], ['2πi Σ Res', 'Residue theorem', ''], ['z = e^{iθ}', 'Trig substitution', '']],
      map: [['Toll booth', 'Singularity', ''], ['Toll', 'Residue', ''], ['Ring road', 'Contour', ''], ['Booths outside', 'Ignored', '']],
      reality: 'Control engineers find step responses by partial fractions — computing residues of Y(s)e^{st}; computer algebra systems evaluate definite integrals with the same contour methods.'
    },
    C: {
      intro: 'Find the poles, compute their residues, multiply by 2πi.',
      math: `<div class="formula">Res(f, z₀) = c₋₁ &nbsp;&nbsp; simple: lim (z − z₀)f = p(z₀)/q′(z₀) &nbsp;&nbsp; order m: (1/(m−1)!) d^{m−1}/dz^{m−1}[(z − z₀)ᵐ f] at z₀</div>
        <div class="formula" style="font-size:1rem">∮_C f dz = 2πi Σ Res &nbsp;&nbsp; ∫₀^{2π} R(cos θ, sin θ) dθ = ∮_{|z|=1} R(…) dz/(iz) &nbsp;&nbsp; ∫_{−∞}^{∞} P/Q dx = 2πi Σ_{Im zₖ > 0} Res</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Real integrals by residues', desc: 'Choose a contour: the unit circle for trigonometric integrals, an upper semicircle for integrals over the real line. Locate the poles inside, compute residues, apply the residue theorem, and show the extra arc vanishes; take real or imaginary parts for cosine and sine integrals.',
        nodes: [['i', 10, 70, 160, 60, 'Real integral', '', 'slate'], ['t', 210, 10, 190, 56, '[0, 2π] trig', 'z = e^{iθ}, unit circle', 'blue'], ['r', 210, 140, 190, 56, '(−∞, ∞)', 'semicircle radius R', 'blue'], ['p', 450, 70, 180, 60, 'Poles inside', 'classify', 'amber'], ['s', 680, 70, 180, 60, 'Residues', '2πi Σ Res', 'purple'], ['a', 900, 70, 180, 60, 'Arc → 0', 'ML / Jordan; Re / Im', 'green']],
        edges: [['i', 't', ''], ['i', 'r', ''], ['t', 'p', ''], ['r', 'p', ''], ['p', 's', ''], ['s', 'a', '']]
      },
      legend: [['blue', 'Contour choice'], ['amber', 'Singularities'], ['purple', 'Residue theorem'], ['green', 'Answer']]
    },
    D: {
      intro: 'Compare removable, pole and essential singularities, compute residues by formula and by tiny contours, apply the residue theorem on a circle enclosing two poles, and evaluate three real integrals with the unit circle and growing semicircles.',
      whatif: 'Grow the semicircle radius R: the arc contribution shrinks like 1/R³ for 1/(z² + 1)² and like 1/R for e^{iz}/(z² + 1), leaving exactly 2πi × the residue.',
      reality: 'Every residue is also computed numerically by integrating around a tiny circle, and every real integral by Simpson’s rule; they agree with the residue answers.'
    },
    E: [
      ['Classify singularities', 'Removable, pole (order m), essential.', 'Decides how to compute residues.', 'Principal part of the Laurent series', 'f, z₀', 'Type and order', 'Residues.'],
      ['Compute residues', 'Limit, p/q′, derivative formula, Laurent.', 'The only number that survives integration.', 'c₋₁', 'Pole and order', 'Res(f, z₀)', 'Add them up.'],
      ['Residue theorem', '∮ f dz = 2πi Σ Res inside.', 'Closed contour integrals by algebra.', 'Deformation to small circles', 'Contour, poles', 'Integral', 'Real integrals.'],
      ['Trigonometric integrals', 'z = e^{iθ} on the unit circle.', '∫₀^{2π} R(cos θ, sin θ) dθ.', 'cos θ = (z + 1/z)/2', 'Trig integrand', 'Rational in z', 'Infinite range.'],
      ['Rational integrals', 'Semicircle; arc → 0.', '∫_{−∞}^{∞} P/Q dx.', 'deg Q ≥ deg P + 2', 'P/Q', '2πi Σ upper residues', 'Oscillating.'],
      ['Fourier-type integrals', 'Use e^{iaz}; Jordan’s lemma.', '∫ P/Q cos ax dx.', 'Re / Im parts', 'P/Q · e^{iax}', 'Value', 'Done.']
    ],
    F: [
      { term: 'Isolated singularity', alias: ['isolated singularity', 'singular point', 'singularity', 'removable singularity', 'removable'], def: 'A point where f is not analytic but is analytic in a punctured neighbourhood.', purpose: 'Where residues live.', how: 'Classify by the principal part of the Laurent series.', example: 'sin z/z at 0 is removable.', related: 'Laurent series', deep: '<p>Branch points (√z at 0) are not isolated singularities of a single-valued function.</p>' },
      { term: 'Pole of order m', alias: ['pole', 'simple pole', 'double pole', 'order of a pole'], def: 'Principal part ends at (z − z₀)^{−m}; f = g/(z − z₀)ᵐ with g(z₀) ≠ 0.', purpose: 'Most common singularity in applications.', how: 'Order = multiplicity of the zero of the denominator (after cancelling).', example: '1/z² has a pole of order 2 at 0.', related: 'Transfer function poles', deep: '<p>Near a pole |f(z)| → ∞.</p>' },
      { term: 'Essential singularity', alias: ['essential singularity', 'essential', 'casorati weierstrass', 'picard'], def: 'Infinitely many negative powers in the Laurent series.', purpose: 'Wild behaviour.', how: 'e.g. e^{1/z} = Σ z^{−n}/n!.', example: 'e^{1/z}: Res = 1.', related: 'Picard’s theorem', deep: '<p>Near an essential singularity f takes every complex value, with at most one exception, infinitely often.</p>' },
      { term: 'Residue', alias: ['residue', 'residues', 'c-1', 'coefficient of 1/(z - z0)'], def: 'Res(f, z₀) = c₋₁ = (1/2πi)∮_{small circle} f dz.', purpose: 'Evaluate contour integrals.', how: 'Simple: p(z₀)/q′(z₀); order m: derivative formula.', example: 'eᶻ/z²: Res₀ = 1.', related: 'Residue theorem', deep: '<p>Residue at infinity: −c₋₁ of the expansion in 1/z; the sum of all residues including ∞ is 0.</p>' },
      { term: 'Residue theorem', alias: ['residue theorem', 'cauchy residue theorem', "cauchy's residue theorem"], def: '∮_C f dz = 2πi Σ Res(f, zₖ) over singularities inside C.', purpose: 'Closed contour integrals by algebra.', how: 'Locate, classify, compute, sum.', example: '(z + 1)/(z(z − 2)) on |z| = 3: 2πi.', related: 'Cauchy’s formula', deep: '<p>Cauchy’s integral formula is the special case of one simple pole.</p>' },
      { term: 'Trigonometric integrals by residues', alias: ['trigonometric integral', 'z = e^{i theta}', 'unit circle substitution'], def: '∫₀^{2π} R(cos θ, sin θ) dθ = ∮_{|z|=1} R((z + z⁻¹)/2, (z − z⁻¹)/2i) dz/(iz).', purpose: 'Exact values of periodic integrals.', how: 'Keep poles with |z| < 1.', example: '∫ dθ/(2 + cos θ) = 2π/√3.', related: 'Fourier series', deep: '<p>In general ∫₀^{2π} dθ/(a + b cos θ) = 2π/√(a² − b²) for a > |b|.</p>' },
      { term: 'Improper integrals and Jordan’s lemma', alias: ['improper integral', 'semicircle contour', 'jordan lemma', "jordan's lemma", 'fourier integral'], def: '∫_{−∞}^{∞} P/Q dx = 2πi Σ upper-half-plane residues when the arc integral → 0; with e^{iaz}, Jordan’s lemma ensures this for deg Q ≥ deg P + 1.', purpose: 'Integrals over the whole real line.', how: 'Close in the upper half-plane; take Re / Im.', example: '∫ cos x/(x² + 1) dx = π/e.', related: 'Fourier transform', deep: '<p>For e^{−iaz} (a > 0) close in the lower half-plane and change the sign.</p>' }
    ],
    G: function () {
      const R = VCS.residue, c = z => Cx.str(z, 4), f4 = v => v.toFixed(4), rt = R.rtContour();
      return {
        intro: 'Singularities of sin z/z, 1/z², eᶻ/z², e^{1/z}; residue theorem for (z + 1)/(z(z − 2)) on |z| = 3; three real integrals.',
        steps: [
          ['Classify and compute residues', `<div class="calc">${['removable', 'pole2', 'simple', 'double', 'essential', 'cot'].map(k => { const e = R.EX[k]; return `${e.name.padEnd(13)} at ${c(e.z0)}: ${e.type.padEnd(16)} Res = ${e.res === Math.E ? 'e' : e.res} (small circle: ${c(R.residueNumeric(e.f, e.z0, e.r))})`; }).join('\n')}</div>`],
          ['Residue theorem', `<div class="calc">f = (z + 1)/(z(z − 2)): Res₀ = (0 + 1)/(0 − 2) = −1/2, Res₂ = (2 + 1)/2 = 3/2\n∮_{|z|=3} f dz = 2πi(−1/2 + 3/2) = 2πi; numeric ${c(rt)}</div>`],
          ['∫₀^{2π} dθ/(2 + cos θ)', `<div class="calc">z = e^{iθ}: integrand → 2/(i(z² + 4z + 1)) dz, poles −2 ± √3\ninside: z₁ = −2 + √3 ≈ ${f4(R.trigPoles[0])}, Res = 2/(i·2√3) → 2πi · 1/(i√3) = 2π/√3 = ${f4(R.REAL.trig.exact)} (numeric ${f4(R.REAL.trig.numeric())})</div>`],
          ['∫ dx/(x² + 1)² and ∫ dx/(x⁴ + 1)', `<div class="calc">double pole at i: Res = d/dz (z + i)⁻² at i = −2/(2i)³ = −i/4 → 2πi(−i/4) = π/2 = ${f4(R.REAL.rat.exact)} (numeric ${f4(R.REAL.rat.numeric())})\nx⁴ + 1: poles e^{iπ/4}, e^{3iπ/4} in the upper half-plane → π/√2 = ${f4(R.REAL.quart.exact)} (numeric ${f4(R.REAL.quart.numeric())})</div>`],
          ['∫ cos x/(x² + 1) dx (Jordan)', `<div class="calc">∫ e^{iz}/(z² + 1): Res at i = e^{−1}/(2i) → 2πi · e^{−1}/(2i) = π/e = ${f4(R.REAL.four.exact)}\nnumeric ${f4(R.REAL.four.numeric())}; arc at R = 10: |∫| = ${Cx.abs(R.arc(R.fFour, 10)).toExponential(2)}</div>`]
        ],
        result: '<p>Every integral reduces to finding the poles inside a contour and evaluating one or two residues.</p>',
        interpret: 'A pole of order 2 can still have residue 0 (1/z²); what matters for integration is only the 1/(z − z₀) coefficient.',
        tryit: ['Res of 1/(z² + 4) at 2i?', '<div class="calc">p/q′ = 1/(2·2i) = <span class="hl">−i/4</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Singularities at a glance', head: ['Type', 'Laurent principal part', 'Behaviour near z₀', 'Example'], rows: [['Removable', 'None', 'Bounded; extend f', 'sin z/z'], ['Pole of order m', 'Ends at (z − z₀)^{−m}', '|f| → ∞', '1/z², eᶻ/(z − 1)'], ['Essential', 'Infinitely many terms', 'Takes almost every value', 'e^{1/z}']] },
        { title: 'Residue formulas', head: ['Case', 'Res(f, z₀)'], rows: [['Simple pole', 'lim (z − z₀) f(z)'], ['f = p/q, simple zero of q', 'p(z₀)/q′(z₀)'], ['Pole of order m', '(1/(m − 1)!) lim d^{m−1}/dz^{m−1}[(z − z₀)ᵐ f]'], ['Any isolated singularity', 'c₋₁ of the Laurent series'], ['Removable', '0']] }
      ],
      choose: { options: ['Unit circle z = e^{iθ}', 'Upper semicircle', 'Residue theorem directly'], questions: [['∫₀^{2π} dθ/(5 + 3 sin θ)', [3, 0, 0], [1, 0, 0], 'Trigonometric over a period.'], ['∫_{−∞}^{∞} x² dx/(x⁴ + 1)', [0, 3, 0], [0, 1, 0], 'Rational, whole line.'], ['∮_{|z|=2} z/(z² − 1) dz', [0, 0, 3], [0, 0, 1], 'Already a closed contour.']] }
    },
    I: {
      adv: [['Exact answers', 'Where real methods fail.'], ['Mechanical procedure', 'Find poles, compute residues.'], ['Connects to engineering', 'Poles of transfer functions.'], ['Handles whole families', 'General formulas.']],
      dis: [['Must justify the arc → 0', 'ML / Jordan conditions.'], ['Higher-order poles are laborious', 'Derivatives.'], ['Essential singularities need series', 'No closed formula.']],
      lim: [['Poles on the real axis', 'Principal values / indentation.'], ['Branch cuts', 'Keyhole contours.'], ['Non-isolated singularities', 'Theorem does not apply.']],
      apps: [['Definite integrals', ''], ['Inverse Laplace / z-transforms', ''], ['Control system response', ''], ['Summing series', '']]
    },
    J: {
      defs: [['Residue', `The coefficient ${kw('c₋₁')} of 1/(z − z₀) in the Laurent series of f at an isolated singularity.`], ['Residue theorem', `${kw('∮_C f dz = 2πi Σ Res')} over the singularities inside C.`], ['Pole of order m', `An isolated singularity whose principal part ${kw('ends at (z − z₀)^{−m}')}.`]],
      two: [['Classify the singularity of sin z/z at 0.', `<p>${kw('Removable')}: Laurent series 1 − z²/6 + … has no negative powers.</p>`], ['Residue of eᶻ/(z − 1) at 1?', `<p>${kw('e')}.</p>`], ['What is the residue of 1/z² at 0?', `<p>${kw('0')} — the series has no 1/z term.</p>`]],
      five: [['Evaluate ∮_{|z|=3} (z + 1)/(z(z − 2)) dz.', '<p>Res₀ = −1/2, Res₂ = 3/2; 2πi(1) = 2πi.</p>'], ['Evaluate ∫₀^{2π} dθ/(2 + cos θ).', '<p>z = e^{iθ}: ∮ 2 dz/(i(z² + 4z + 1)); only z₁ = −2 + √3 inside; Res = 2/(i(z₁ − z₂)) = 1/(i√3); 2πi · 1/(i√3) = 2π/√3.</p>']],
      ten: [['Using residues, evaluate ∫_{−∞}^{∞} dx/(x² + 1)² and ∫_{−∞}^{∞} cos x/(x² + 1) dx, justifying that the integrals over the semicircular arcs vanish.', '<p>Double pole at i: Res = −i/4 → π/2; arc ≤ πR/(R² − 1)² → 0. e^{iz}/(z² + 1): Res at i = 1/(2ie) → π/e; |e^{iz}| ≤ 1 in the upper half-plane, arc ≤ πR/(R² − 1) → 0; take the real part.</p>']],
      numerical: [['Res of cot z at 0?', '<div class="calc">cos 0 / (sin)′(0) = <span class="hl">1</span></div>'], ['∫₀^{2π} dθ/(5 + 4 cos θ)?', '<div class="calc">2π/√(25 − 16) = <span class="hl">2π/3</span></div>']],
      marks: '<ul class="mb-0"><li>Singularities and residues: 4.</li><li>Contour set-up and arc estimate: 3.</li><li>Evaluation: 3.</li></ul>',
      keywords: ['isolated singularity', 'removable', 'pole', 'order', 'essential', 'residue', 'residue theorem', 'unit circle', 'semicircle', 'Jordan’s lemma']
    },
    K: [
      { t: 'mcq', q: 'The singularity of e^{1/z} at 0 is…', o: ['Removable', 'A simple pole', 'A pole of order 2', 'Essential'], a: 3, why: 'Infinitely many negative powers.', no: ['No.', 'No.', 'No.', null] },
      { t: 'num', q: 'Residue of eᶻ/z² at 0?', a: 1, tol: 0, why: 'Coefficient of 1/z in (1 + z + …)/z².' },
      { t: 'tf', q: 'True or false: a pole of order 2 always has a non-zero residue.', a: false, why: '1/z² has residue 0.' },
      { t: 'fill', q: 'Residue theorem: ∮_C f dz = 2πi × the sum of the ____ inside C.', a: ['residues'], why: 'Definition.' },
      { t: 'num', q: '∫₀^{2π} dθ/(2 + cos θ) (3 d.p.)?', a: 3.628, tol: 0.001, why: '2π/√3.' },
      { t: 'num', q: '∫_{−∞}^{∞} dx/(x² + 1)² (3 d.p.)?', a: 1.571, tol: 0.001, why: 'π/2.' },
      { t: 'scn', q: 'For ∫_{−∞}^{∞} cos(2x)/(x² + 9) dx, which function and half-plane do you use?', o: ['cos(2z)/(z² + 9), upper', 'e^{2iz}/(z² + 9), upper, then take the real part', 'e^{−2iz}/(z² + 9), upper', 'sin(2z)/(z² + 9), lower'], a: 1, why: '|e^{2iz}| ≤ 1 in the upper half-plane.', no: ['cos grows off the real axis.', null, 'Grows in the upper half-plane.', 'No.'] },
      { t: 'order', q: 'Order the evaluation of ∫_{−∞}^{∞} P(x)/Q(x) dx.', o: ['Close the real line with an upper semicircle', 'Find the poles of P/Q in the upper half-plane', 'Compute their residues and multiply the sum by 2πi', 'Show the arc integral → 0 as R → ∞'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['sin z / z at 0', 'Removable'], ['1/(z − 1)³ at 1', 'Pole of order 3'], ['e^{1/z} at 0', 'Essential'], ['p/q at a simple zero of q', 'p/q′']], why: 'Classification.' },
      { t: 'mcq', q: '∮_{|z|=3} (z + 1)/(z(z − 2)) dz equals…', o: ['0', '2πi', 'πi', '−πi'], a: 1, why: '2πi(−1/2 + 3/2).', no: ['Poles are inside.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: singularities outside the contour do not contribute.', a: true, why: 'Only those inside.' }
    ],
    L: { scenario: 'Explain how the residue theorem is used to evaluate a real integral such as ∫_{−∞}^{∞} dx/(x² + 1)².', model: '<p>“At an <b>isolated singularity</b> the Laurent series’ <b>c₋₁</b> coefficient is the <b>residue</b>, and the <b>residue theorem</b> says ∮ f dz = <b>2πi Σ Res</b> over the singularities inside. I classify singularities — <b>removable</b>, <b>poles</b> of order m, or <b>essential</b> — and compute residues with lim (z − z₀)f, p/q′ or the derivative formula. For the real integral I close the real segment [−R, R] with an <b>upper semicircle</b>; the only pole inside is the double pole at i with residue −i/4, so the closed integral is π/2. The <b>arc</b> is bounded by πR/(R² − 1)², which tends to 0, so the real integral is π/2. For cosines I use e^{iz} and <b>Jordan’s lemma</b>; for ∫₀^{2π} I substitute <b>z = e^{iθ}</b>.”</p>', checklist: ['Residue definition', 'Classification', 'Residue formulas', 'Residue theorem', 'Contour choice', 'Arc → 0', 'Real / imaginary parts'] },
    M: {
      myths: [['Every singularity has a non-zero residue.', 'Removable singularities and 1/z² have residue 0.', ''], ['Use cos z directly for Fourier integrals.', 'cos z grows in the upper half-plane; use e^{iz}.', ''], ['All poles of P/Q count.', 'Only those inside the contour (upper half-plane).', ''], ['The arc always vanishes.', 'Check degrees (ML) or use Jordan’s lemma.', ''], ['Residues need full Laurent series.', 'Formulas exist for poles.', '']],
      sheet: { def: 'Contour integrals via residues.', flow: 'find singularities → classify → residues → 2πi Σ Res → (real integrals) arc → 0, Re/Im', points: ['Res = c₋₁.', 'Simple: p(z₀)/q′(z₀).', 'Order m: (1/(m−1)!) dᵐ⁻¹[(z − z₀)ᵐ f].', 'Trig: z = e^{iθ}, dθ = dz/(iz).', 'Whole line: upper-half-plane residues.'], keywords: ['residue', 'pole', 'essential', 'residue theorem', 'Jordan'], formula: '∮ f dz = 2πi Σ Res' }
    }
  });
})();
