/* VisualCS content — complex integration: contours and contour integrals, the ML-bound, path independence and antiderivatives, the Cauchy–Goursat theorem and deformation of contours, Cauchy’s integral formula and its derivative form, Taylor series and radius of convergence, and Laurent series in annuli (sections A–M). Simulation: js/viz/cauchy-integrals.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const K = VCS.calc, Cx = K.C, PI = Math.PI;
  const circle = (r = 1, c = [0, 0]) => t => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)];
  /** ∮ over the circle |z − c| = r (counter-clockwise). */
  const ointC = (f, r = 1, c = [0, 0], n = 800) => K.contour(f, circle(r, c), 0, 2 * PI, n);
  /** ∮ (z − z₀)ⁿ dz on |z − z₀| = 1 for several n. */
  const powers = () => [-3, -2, -1, 0, 1, 2].map(n => [n, ointC(z => Cx.pow(z, n))]);
  /** Square contour with corners ±s ± si (counter-clockwise). */
  function ointSquare(f, s = 1) { const P = [[s, -s], [s, s], [-s, s], [-s, -s], [s, -s]]; let I = [0, 0]; for (let k = 0; k < 4; k++) { const a = P[k], b = P[k + 1]; I = Cx.add(I, K.contour(f, t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], 0, 1, 400)); } return I; }
  /** Integral from 0 to 1 + i along the straight line and along 0 → 1 → 1 + i. */
  function twoPaths(f) { const line = K.contour(f, t => [t, t], 0, 1, 200), bent = Cx.add(K.contour(f, t => [t, 0], 0, 1, 200), K.contour(f, t => [1, t], 0, 1, 200)); return { line, bent }; }
  /** Cauchy’s integral formula: (1/2πi) ∮ f(z)/(z − z₀)^{n+1} dz · n! = f⁽ⁿ⁾(z₀). */
  const cif = (f, z0, n = 0, r = 2) => { let fact = 1; for (let k = 2; k <= n; k++) fact *= k; return Cx.scale(Cx.div(ointC(z => Cx.div(f(z), Cx.pow(Cx.sub(z, z0), n + 1)), r), [0, 2 * PI]), fact); };
  /** Partial sums of the geometric series 1 + x + … + xᴺ. */
  const geo = (x, N) => { let s = 0, p = 1; for (let k = 0; k <= N; k++) { s += p; p *= x; } return s; };
  /* Laurent series of f(z) = 1/((z − 1)(z − 2)) in its three regions. */
  const LF = z => Cx.div([1, 0], Cx.mul(Cx.sub(z, [1, 0]), Cx.sub(z, [2, 0])));
  /** Coefficient cₙ = (1/2πi) ∮_{|z|=r} f(z)/zⁿ⁺¹ dz. */
  const laurentNumeric = (n, r) => Cx.div(ointC(z => Cx.div(LF(z), Cx.pow(z, n + 1)), r), [0, 2 * PI]);
  function laurentExact(n, region) {
    if (region === 0) return n >= 0 ? 1 - Math.pow(2, -n - 1) : 0;
    if (region === 1) return n >= 0 ? -Math.pow(2, -n - 1) : -1;
    return n <= -2 ? Math.pow(2, -n - 1) - 1 : 0;
  }
  VCS.cint = { circle, ointC, powers, ointSquare, twoPaths, cif, geo, LF, laurentNumeric, laurentExact };

  VCS.defineTopic('cauchy-integrals', {
    tagline: 'Integrate a complex function along a path in the plane. For <b>analytic</b> functions something remarkable happens: integrals around closed loops vanish (<b>Cauchy–Goursat</b>), loops can be <b>deformed</b> freely, and the values inside a loop are fixed by the values on it (<b>Cauchy’s integral formula</b>) — which is why analytic functions have <b>Taylor</b> and <b>Laurent</b> series.',
    A: {
      what: 'A contour C is a piecewise-smooth curve z(t), a ≤ t ≤ b; the contour integral is ∫_C f(z) dz = ∫ₐᵇ f(z(t)) z′(t) dt. It is linear, reverses sign with orientation and satisfies the ML-inequality |∫_C f dz| ≤ M·L, where M bounds |f| on C and L is the length of C. The key example: on the circle |z − z₀| = r, ∮ (z − z₀)ⁿ dz = 2πi if n = −1 and 0 for every other integer n. If f has an antiderivative F on a domain (F′ = f), then ∫_C f dz = F(end) − F(start) for every contour in it — path independence (true for z², eᶻ, but not for 1/z around the origin, whose “antiderivative” log z is multivalued, nor for z̄, which is not analytic). The Cauchy–Goursat theorem: if f is analytic on and inside a simple closed contour C, then ∮_C f dz = 0. Consequently (deformation of contours) the integral around a closed curve is unchanged when the curve is continuously deformed without crossing a singularity: a square around the origin gives the same ∮ dz/z = 2πi as a circle. Cauchy’s integral formula: if f is analytic inside and on C and z₀ is inside, f(z₀) = (1/2πi)∮_C f(z)/(z − z₀) dz, and more generally f⁽ⁿ⁾(z₀) = (n!/2πi)∮_C f(z)/(z − z₀)ⁿ⁺¹ dz — so an analytic function is infinitely differentiable, and integrals of this form can be evaluated by differentiation (e.g. ∮_{|z|=2} eᶻ/(z − 1) dz = 2πie). Consequences include Liouville’s theorem (bounded entire functions are constant) and the fundamental theorem of algebra. Power series: f analytic in |z − z₀| < R has a Taylor series Σ aₙ(z − z₀)ⁿ with aₙ = f⁽ⁿ⁾(z₀)/n!, converging inside the largest disk avoiding singularities (radius of convergence = distance to the nearest singularity; 1/(1 − z) has R = 1). In an annulus r₁ < |z − z₀| < r₂ where f is analytic, it has a Laurent series Σ_{n=−∞}^{∞} cₙ(z − z₀)ⁿ with cₙ = (1/2πi)∮ f(z)/(z − z₀)ⁿ⁺¹ dz; the negative powers form the principal part. The same function has different Laurent series in different annuli (1/((z − 1)(z − 2)) has three: |z| < 1, 1 < |z| < 2, |z| > 2), usually found with partial fractions and geometric series.',
      why: 'Contour integration turns hard real integrals into algebra (via residues), proves deep properties of analytic functions, and powers inverse Laplace and z-transforms, Fourier analysis and asymptotics. Series expansions are how analytic functions are computed and approximated.',
      problem: 'Evaluate integrals of complex functions along paths, and understand why analytic functions are determined by their boundary values and expand into series.',
      where: 'Inverse Laplace and z-transforms in control and signals, evaluating real integrals, potential flow, quantum mechanics (propagators), numerical evaluation of special functions.',
      happens: 'Parametrise the contour or find an antiderivative → if f is analytic inside, the loop integral is 0 → if not, deform to small circles around singularities → use Cauchy’s formula for factors 1/(z − z₀)ⁿ⁺¹ → for series, use geometric series and partial fractions in the right annulus.',
      model: '<b>A soap film on a wire loop:</b> the film’s height inside is completely determined by the wire’s shape — you cannot poke the middle without changing the rim. Analytic functions behave the same way: their values on a loop fix every value inside (Cauchy’s formula). Bending the wire without passing through any obstacle changes nothing that is measured on it (deformation).',
      outcomes: ['Evaluate contour integrals by parametrisation and use the ML-bound.', 'Use antiderivatives and recognise path independence.', 'Apply the Cauchy–Goursat theorem and deformation of contours.', 'Evaluate integrals with Cauchy’s integral formula and its derivative form.', 'Find Taylor series and radii of convergence.', 'Find Laurent series in different annuli.']
    },
    B: {
      title: 'Walking around the origin',
      story: 'Walk once anticlockwise around the unit circle integrating powers of z: z², z, 1, z⁻², z⁻³ all give exactly 0; only z⁻¹ gives 2πi — the integral counts how many times the path winds around the origin. Walk round a square instead of a circle: still 2πi, because the path was deformed without crossing the singularity at 0. From 0 to 1 + i, z² gives (−2 + 2i)/3 along the diagonal and along the bent path 0 → 1 → 1 + i — it has an antiderivative z³/3 — whereas z̄ gives 1 along the diagonal and 1 + i along the bent path: for a non-analytic function the value depends on the route. Cauchy’s formula reads values off the loop: ∮_{|z|=2} eᶻ/(z − 1) dz = 2πi·e ≈ 17.08i, and moving the point outside the loop makes it 0. Finally, 1/((z − 1)(z − 2)) has a Taylor series near 0 that stops converging at |z| = 1, a Laurent series in the ring 1 < |z| < 2 with infinitely many negative powers, and another outside |z| = 2 — the coefficients computed by contour integrals match the partial-fraction formulas.',
      life: [['🧼', 'Soap film on a wire', 'Boundary determines inside.'], ['🌀', 'Counting laps around a pole', '∮ dz/z = 2πi × winding number.'], ['🪢', 'Reshaping a rope loop around a post', 'Deformation of contours.'], ['🔍', 'Zooming into a function', 'Taylor series.'], ['💍', 'Rings around singularities', 'Laurent annuli.']],
      tech: [['∫_C f dz', 'Contour integral', ''], ['|∫| ≤ ML', 'ML-inequality', ''], ['∮ f dz = 0', 'Cauchy–Goursat', ''], ['f(z₀) = (1/2πi)∮ f/(z − z₀)', 'Integral formula', ''], ['Σ cₙ(z − z₀)ⁿ', 'Laurent series', '']],
      map: [['Wire loop', 'Contour', ''], ['Soap film height', 'f inside', ''], ['Post', 'Singularity', ''], ['Laps around the post', 'Winding number', '']],
      reality: 'Numerical inverse Laplace transforms (Talbot’s method) deform the Bromwich contour; complex-step and contour-integral methods compute derivatives and special functions to machine precision.'
    },
    C: {
      intro: 'Analyticity inside a loop makes loop integrals collapse to values at singular points.',
      math: `<div class="formula">∫_C f dz = ∫ₐᵇ f(z(t)) z′(t) dt &nbsp;&nbsp; ∮ (z − z₀)ⁿ dz = 2πi (n = −1), 0 otherwise &nbsp;&nbsp; f analytic inside ⇒ ∮ f dz = 0</div>
        <div class="formula" style="font-size:1rem">f⁽ⁿ⁾(z₀) = (n!/2πi)∮ f(z)/(z − z₀)ⁿ⁺¹ dz &nbsp;&nbsp; Laurent: cₙ = (1/2πi)∮ f(z)/(z − z₀)ⁿ⁺¹ dz</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Evaluating ∮_C f(z) dz', desc: 'If f is analytic inside the contour the integral is zero. Otherwise identify the singular points inside, deform the contour to small circles around them and evaluate each with Cauchy’s integral formula (or residues). Series follow from the same formula.',
        nodes: [['c', 10, 70, 150, 60, 'Contour C', 'closed, oriented', 'slate'], ['a', 200, 70, 170, 60, 'Analytic inside?', 'singularities?', 'amber'], ['z', 420, 0, 170, 56, '∮ = 0', 'Cauchy–Goursat', 'green'], ['d', 420, 140, 170, 56, 'Deform', 'circles round z₀', 'blue'], ['f', 640, 140, 200, 56, 'Integral formula', '2πi f⁽ⁿ⁾(z₀)/n!', 'purple'], ['s', 890, 70, 190, 60, 'Series', 'Taylor / Laurent', 'purple']],
        edges: [['c', 'a', ''], ['a', 'z', 'yes'], ['a', 'd', 'no'], ['d', 'f', ''], ['f', 's', 'same formula']]
      },
      legend: [['amber', 'Check'], ['green', 'Zero'], ['blue', 'Deform'], ['purple', 'Formula / series']]
    },
    D: {
      intro: 'Watch ∮ dz/z sweep out 2πi, compare path-independent and path-dependent integrals, deform a circle into a square, move a point in and out of a contour in Cauchy’s formula, see a Taylor series converge only inside its disk, and check Laurent coefficients by contour integration.',
      whatif: 'Move z₀ with the slider: while it is inside |z| = 2, ∮ eᶻ/(z − z₀) dz = 2πi e^{z₀}; once outside, the integral is 0.',
      reality: 'All contour integrals are computed numerically from parametrisations and agree with the theorems to about 10⁻¹⁰.'
    },
    E: [
      ['Contour integrals', '∫ f(z(t)) z′(t) dt; ∮ (z − z₀)ⁿ.', 'The basic computation.', 'Only n = −1 survives', 'f, contour', 'Value', 'Shortcuts.'],
      ['Antiderivatives', 'F(end) − F(start).', 'Path independence.', 'F′ = f', 'Analytic f', 'Same value any path', 'Closed loops.'],
      ['Cauchy–Goursat and deformation', '∮ f dz = 0 if analytic inside.', 'Simplify and reshape contours.', 'No singularity crossed', 'Loop, singularities', '0 or same value', 'Values inside.'],
      ['Cauchy’s integral formula', 'f(z₀) = (1/2πi)∮ f/(z − z₀).', 'Evaluate integrals; derivatives.', 'Boundary determines interior', 'f, z₀ inside', '2πi f⁽ⁿ⁾(z₀)/n!', 'Series.'],
      ['Taylor series', 'Σ f⁽ⁿ⁾(z₀)/n! (z − z₀)ⁿ.', 'Local polynomial approximations.', 'R = distance to nearest singularity', 'Analytic f', 'Series, radius', 'Beyond the disk.'],
      ['Laurent series', 'Σ cₙ(z − z₀)ⁿ in an annulus.', 'Expansions around singularities.', 'Principal part', 'Annulus', 'Coefficients', 'Residues.']
    ],
    F: [
      { term: 'Contour integral', alias: ['contour integral', 'complex line integral', 'contour', 'ml inequality', 'ml-inequality'], def: '∫_C f dz = ∫ₐᵇ f(z(t)) z′(t) dt.', purpose: 'Integrate complex functions along paths.', how: 'Parametrise; |∫| ≤ ML bounds it.', example: '∮_{|z|=1} dz/z = 2πi.', related: 'Line integral', deep: '<p>Writing f = u + iv and dz = dx + i dy turns it into two real line integrals.</p>' },
      { term: 'Path independence', alias: ['path independence', 'antiderivative', 'primitive', 'fundamental theorem of contour integration'], def: 'If F′ = f on a domain, ∫_C f dz = F(end) − F(start).', purpose: 'Avoid parametrising.', how: 'Find F.', example: '∫ z² dz from 0 to 1 + i = (1 + i)³/3.', related: 'Conservative field', deep: '<p>1/z has no single-valued antiderivative around 0, so its loop integral need not vanish.</p>' },
      { term: 'Cauchy–Goursat theorem', alias: ['cauchy goursat', 'cauchy-goursat', 'cauchy theorem', "cauchy's theorem"], def: 'f analytic on and inside a simple closed contour ⇒ ∮ f dz = 0.', purpose: 'Foundation of complex integration.', how: 'Check for singularities inside.', example: '∮_{|z|=1} dz/(z − 2) = 0.', related: 'Green’s theorem', deep: '<p>With continuous f′ it follows from Green’s theorem and Cauchy–Riemann; Goursat removed that assumption.</p>' },
      { term: 'Deformation of contours', alias: ['deformation', 'deformation of contours', 'winding number'], def: 'Loop integrals are unchanged by deforming the loop without crossing singularities.', purpose: 'Replace awkward contours by circles.', how: 'Shrink to small circles round each singularity.', example: 'Square and circle round 0 both give 2πi for 1/z.', related: 'Residue theorem', deep: '<p>(1/2πi)∮ dz/(z − z₀) is the winding number of C about z₀.</p>' },
      { term: 'Cauchy’s integral formula', alias: ['cauchy integral formula', "cauchy's integral formula", 'integral formula for derivatives'], def: 'f⁽ⁿ⁾(z₀) = (n!/2πi)∮_C f(z)/(z − z₀)ⁿ⁺¹ dz for z₀ inside C.', purpose: 'Evaluate integrals; prove infinite differentiability.', how: 'Identify f and n from the integrand.', example: '∮_{|z|=2} eᶻ/(z − 1) dz = 2πie.', related: 'Liouville', deep: '<p>Implies Liouville’s theorem and the maximum-modulus principle.</p>' },
      { term: 'Taylor series and radius of convergence', alias: ['taylor series', 'power series', 'radius of convergence', 'maclaurin'], def: 'f(z) = Σ f⁽ⁿ⁾(z₀)/n! (z − z₀)ⁿ inside the largest disk where f is analytic.', purpose: 'Local approximation and computation.', how: 'R = distance to the nearest singularity.', example: '1/(1 − z) = Σ zⁿ, R = 1.', related: 'Laurent series', deep: '<p>On the real line 1/(1 + x²) has R = 1 because of the complex singularities ±i.</p>' },
      { term: 'Laurent series', alias: ['laurent series', 'principal part', 'annulus', 'laurent'], def: 'Σ_{n=−∞}^{∞} cₙ(z − z₀)ⁿ valid in an annulus where f is analytic.', purpose: 'Expansions around singularities.', how: 'Partial fractions + geometric series in the right region.', example: '1/((z − 1)(z − 2)): three different series.', related: 'Residue = c₋₁', deep: '<p>c₋₁ is the residue — the only coefficient that survives integration.</p>' }
    ],
    G: function () {
      const I = VCS.cint, c = z => Cx.str(z, 4), tp = I.twoPaths(z => Cx.mul(z, z)), tb = I.twoPaths(Cx.conj), e = Math.E;
      return {
        intro: 'Unit circle |z| = 1 (anticlockwise), square with corners ±1 ± i, circle |z| = 2; f(z) = 1/((z − 1)(z − 2)) for series.',
        steps: [
          ['∮ zⁿ dz on the unit circle', `<div class="calc">z = eⁱᵗ, dz = ieⁱᵗ dt: ∫₀^{2π} i e^{i(n+1)t} dt = 2πi if n = −1, else 0\n${I.powers().map(([n, v]) => `n = ${n}: ${c(v)}`).join('   ')}</div>`],
          ['Path (in)dependence from 0 to 1 + i', `<div class="calc">z²: line ${c(tp.line)}, bent ${c(tp.bent)} = (1 + i)³/3 = (−2 + 2i)/3\nz̄: line ${c(tb.line)}, bent ${c(tb.bent)} (not analytic — depends on path)</div>`],
          ['Goursat and deformation', `<div class="calc">∮_{|z|=1} dz/(z − 2) = ${c(I.ointC(z => Cx.div([1, 0], Cx.sub(z, [2, 0]))))} (singularity outside)\n∮ dz/z: circle ${c(I.ointC(z => Cx.div([1, 0], z)))}, square ${c(I.ointSquare(z => Cx.div([1, 0], z)))}</div>`],
          ['Cauchy’s integral formula', `<div class="calc">∮_{|z|=2} eᶻ/(z − 1) dz = 2πi·e = ${c(Cx.scale(I.cif(Cx.exp, [1, 0]), 1))} × 2πi → ${c(Cx.mul([0, 2 * PI], [e, 0]))}\n∮_{|z|=2} eᶻ/(z − 1)² dz = 2πi·e (derivative form)\n∮_{|z|=2} cos z / z³ dz = (2πi/2!)·(−cos 0) = −πi</div>`],
          ['Laurent coefficients of 1/((z − 1)(z − 2))', `<div class="calc">partial fractions: 1/(z − 2) − 1/(z − 1)\n|z| &lt; 1: cₙ = 1 − 2^{−n−1}: c₀ = ${c(I.laurentNumeric(0, 0.5))}, c₁ = ${c(I.laurentNumeric(1, 0.5))}\n1 &lt; |z| &lt; 2: c₋₁ = ${c(I.laurentNumeric(-1, 1.5))}, c₀ = ${c(I.laurentNumeric(0, 1.5))}\n|z| &gt; 2: c₋₂ = ${c(I.laurentNumeric(-2, 3))}, c₋₃ = ${c(I.laurentNumeric(-3, 3))}</div>`]
        ],
        result: '<p>Only z⁻¹ survives a loop; analytic functions integrate to zero around loops and to F(end) − F(start) along paths; Cauchy’s formula and the Laurent coefficients are all the same contour integral.</p>',
        interpret: 'Before computing, ask: is the integrand analytic inside the loop? If so the answer is 0; if not, only its singular points matter.',
        tryit: ['∮_{|z|=3} z/(z − 1) dz?', '<div class="calc">f(z) = z, z₀ = 1 inside → 2πi·1 = <span class="hl">2πi</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Which tool for ∮_C f dz?', head: ['Situation', 'Tool', 'Result'], rows: [['f analytic inside and on C', 'Cauchy–Goursat', '0'], ['f = g/(z − z₀), g analytic, z₀ inside', 'Integral formula', '2πi g(z₀)'], ['f = g/(z − z₀)ⁿ⁺¹', 'Derivative formula', '2πi g⁽ⁿ⁾(z₀)/n!'], ['Several singularities inside', 'Deform / residues', '2πi Σ Res'], ['Open path, F′ = f', 'Antiderivative', 'F(B) − F(A)']] },
        { title: 'Series of 1/((z − 1)(z − 2))', head: ['Region', 'Series'], rows: [['|z| < 1', 'Σ (1 − 2^{−n−1}) zⁿ (Taylor)'], ['1 < |z| < 2', '−Σ z^{−n−1} − Σ zⁿ/2^{n+1}'], ['|z| > 2', 'Σ (2ⁿ − 1) z^{−n−1}']] }
      ],
      choose: { options: ['Cauchy–Goursat (0)', 'Integral formula', 'Antiderivative'], questions: [['∮_{|z|=1} e^{z²} dz', [3, 0, 0], [1, 0, 0], 'Entire.'], ['∮_{|z|=2} sin z/(z − 1) dz', [0, 3, 0], [0, 1, 0], 'Point inside.'], ['∫ from i to 2 of z³ dz along any path', [0, 0, 3], [0, 0, 1], 'z⁴/4.']] }
    },
    I: {
      adv: [['Turns integrals into evaluation', '2πi f(z₀).'], ['Freedom to deform paths', 'Choose easy contours.'], ['Explains series', 'Radius = nearest singularity.'], ['Deep consequences', 'Liouville, fundamental theorem of algebra.']],
      dis: [['Needs analyticity checks', 'Singularities must be located.'], ['Orientation and winding', 'Sign errors.'], ['Laurent series depend on region', 'Choose correctly.']],
      lim: [['Branch cuts complicate contours', 'Keyhole contours.'], ['Essential singularities', 'Formula needs a pole form.'], ['Numerical evaluation near singularities', 'Ill-conditioned.']],
      apps: [['Inverse Laplace / z-transforms', ''], ['Real integrals (via residues)', ''], ['Series expansions', ''], ['Potential theory', '']]
    },
    J: {
      defs: [['Cauchy–Goursat theorem', `If f is ${kw('analytic on and inside')} a simple closed contour C, then ${kw('∮_C f dz = 0')}.`], ['Cauchy’s integral formula', `${kw('f(z₀) = (1/2πi)∮_C f(z)/(z − z₀) dz')} for z₀ inside C.`], ['Laurent series', `A series in ${kw('positive and negative powers')} of (z − z₀), valid in an ${kw('annulus')}.`]],
      two: [['Value of ∮_{|z|=1} dz/z?', `<p>${kw('2πi')}.</p>`], ['Radius of convergence of the Taylor series of 1/(1 + z²) about 0?', `<p>${kw('1')} — distance to ±i.</p>`], ['Why is ∮_{|z|=1} dz/(z − 2) zero?', `<p>The singularity z = 2 lies ${kw('outside')} the contour.</p>`]],
      five: [['Evaluate ∮_{|z|=2} eᶻ/(z − 1)² dz.', '<p>Derivative form with n = 1, f = eᶻ: 2πi f′(1)/1! = 2πie.</p>'], ['Find the Laurent series of 1/((z − 1)(z − 2)) for 1 < |z| < 2.', '<p>1/(z − 2) = −½ Σ (z/2)ⁿ; −1/(z − 1) = −(1/z) Σ (1/z)ⁿ; sum: −Σ z^{−n−1} − Σ zⁿ/2^{n+1}.</p>']],
      ten: [['State and illustrate the Cauchy–Goursat theorem, deformation of contours and Cauchy’s integral formula (with derivatives), using ∮ zⁿ dz, ∮ dz/z on a circle and a square, and ∮_{|z|=2} eᶻ/(z − 1) dz; then derive the Taylor and Laurent series of 1/((z − 1)(z − 2)) in each region.', '<p>Only n = −1 gives 2πi; circle and square both 2πi; 2πie; three series as in the table with coefficients confirmed by cₙ = (1/2πi)∮ f/zⁿ⁺¹.</p>']],
      numerical: [['∮_{|z|=1} z̄ dz?', '<div class="calc">z̄ = 1/z on |z| = 1 → <span class="hl">2πi</span></div>'], ['ML-bound for ∮_{|z|=2} dz/(z² + 1)?', '<div class="calc">|z² + 1| ≥ 3, M = 1/3, L = 4π → ≤ <span class="hl">4π/3</span></div>']],
      marks: '<ul class="mb-0"><li>Theorems stated: 3.</li><li>Integrals evaluated: 4.</li><li>Series: 3.</li></ul>',
      keywords: ['contour integral', 'ML-inequality', 'antiderivative', 'Cauchy–Goursat', 'deformation', 'winding number', 'Cauchy integral formula', 'Taylor series', 'radius of convergence', 'Laurent series']
    },
    K: [
      { t: 'mcq', q: '∮_{|z|=1} z⁻² dz equals…', o: ['2πi', '0', '−2πi', 'πi'], a: 1, why: 'Only n = −1 survives.', no: ['That is n = −1.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: if f is entire, ∮_C f dz = 0 for every closed contour C.', a: true, why: 'Cauchy–Goursat.' },
      { t: 'fill', q: 'Cauchy’s formula: f(z₀) = (1/2πi)∮ f(z)/(z − ____) dz.', a: ['z0', 'z₀', 'z_0'], why: 'Point inside.' },
      { t: 'num', q: 'Imaginary part of ∮_{|z|=2} eᶻ/(z − 1) dz (2 d.p.)?', a: 17.08, tol: 0.01, why: '2πe.' },
      { t: 'num', q: 'Radius of convergence of the Taylor series of 1/(z − 3) about z = 1?', a: 2, tol: 0, why: 'Distance to 3.' },
      { t: 'scn', q: 'f has singularities at 0 and 4; C is |z| = 2. Which matter?', o: ['Both', 'Only 0', 'Only 4', 'Neither'], a: 1, why: '4 is outside.', no: ['No.', null, 'Outside.', '0 is inside.'] },
      { t: 'order', q: 'Order evaluating ∮ g(z)/(z − z₀)³ dz.', o: ['Check g is analytic inside C', 'Check z₀ is inside C', 'Compute g″(z₀)', 'Multiply by 2πi/2!'], why: 'Derivative formula, n = 2.' },
      { t: 'match', q: 'Match.', o: [['Analytic inside', '∮ = 0'], ['1/(z − z₀), z₀ inside', '2πi'], ['Taylor radius', 'Nearest singularity'], ['c₋₁', 'Residue']], why: 'Key facts.' },
      { t: 'tf', q: 'True or false: a function has the same Laurent series in every annulus.', a: false, why: 'Different regions, different series.' },
      { t: 'mcq', q: '∫ z² dz from 0 to 1 + i along any path equals…', o: ['(1 + i)³/3', '(1 + i)²/2', '0', 'Depends on the path'], a: 0, why: 'Antiderivative z³/3.', no: [null, 'Wrong antiderivative.', 'Not a loop.', 'Analytic: path-independent.'] },
      { t: 'num', q: '∮_{|z|=1} dz/(z − 0.5) divided by π (imaginary part)?', a: 2, tol: 0, why: '2πi.' }
    ],
    L: { scenario: 'Explain Cauchy’s theorem and Cauchy’s integral formula and how they are used to evaluate contour integrals.', model: '<p>“A <b>contour integral</b> is ∫ f(z(t)) z′(t) dt. If f is <b>analytic on and inside</b> a closed contour, <b>Cauchy–Goursat</b> says the integral is <b>zero</b>; so contours can be <b>deformed</b> without changing the integral as long as no singularity is crossed. Around a singularity, <b>Cauchy’s integral formula</b> gives f(z₀) = (1/2πi)∮ f(z)/(z − z₀) dz, and with higher powers the derivatives: ∮ f/(z − z₀)ⁿ⁺¹ = 2πi f⁽ⁿ⁾(z₀)/n!. The same formula gives <b>Taylor</b> coefficients inside the largest disk free of singularities and <b>Laurent</b> coefficients in annuli, where the negative powers form the principal part.”</p>', checklist: ['Contour integral definition', 'Cauchy–Goursat', 'Deformation', 'Integral formula', 'Derivative form', 'Taylor radius', 'Laurent annuli'] },
    M: {
      myths: [['∮ f dz = 0 for every function.', 'Only if f is analytic inside.', ''], ['Singularities outside the contour matter.', 'Only those inside count.', ''], ['∮ dz/z depends on the circle’s radius.', 'Always 2πi for any loop winding once.', ''], ['Taylor series converge wherever f is defined.', 'Only up to the nearest singularity.', ''], ['A function has one Laurent series.', 'One per annulus.', '']],
      sheet: { def: 'Integration of analytic functions.', flow: 'analytic inside? → 0 : deform → integral formula → series', points: ['∮ zⁿ = 2πi only for n = −1.', 'Analytic inside ⇒ ∮ = 0.', 'f(z₀) = (1/2πi)∮ f/(z − z₀).', 'f⁽ⁿ⁾(z₀) = (n!/2πi)∮ f/(z − z₀)ⁿ⁺¹.', 'Laurent cₙ by the same integral.'], keywords: ['Cauchy–Goursat', 'deformation', 'integral formula', 'Taylor', 'Laurent'], formula: 'f(z₀) = (1/2πi) ∮ f(z)/(z − z₀) dz' }
    }
  });
})();
