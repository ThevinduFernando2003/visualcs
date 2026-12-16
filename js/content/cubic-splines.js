/* VisualCS content — cubic spline interpolation: natural and clamped splines via a tridiagonal system (Thomas algorithm), continuity of S, S′, S″, comparison with polynomial interpolation (Runge’s phenomenon) and O(h⁴) error convergence (sections A–M). Simulation: js/viz/cubic-splines.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Thomas algorithm for a tridiagonal system (sub a, diag b, super c, rhs d). */
  function thomas(a, b, c, d) { const n = b.length, cp = new Array(n), dp = new Array(n), x = new Array(n); cp[0] = c[0] / b[0]; dp[0] = d[0] / b[0]; for (let i = 1; i < n; i++) { const m = b[i] - a[i] * cp[i - 1]; cp[i] = c[i] / m; dp[i] = (d[i] - a[i] * dp[i - 1]) / m; } x[n - 1] = dp[n - 1]; for (let i = n - 2; i >= 0; i--) x[i] = dp[i] - cp[i] * x[i + 1]; return x; }
  /**
   * Cubic spline Sⱼ(x) = aⱼ + bⱼ(x − xⱼ) + cⱼ(x − xⱼ)² + dⱼ(x − xⱼ)³.
   * kind 'natural' (S″ = 0 at the ends) or 'clamped' (S′ given: fpa, fpb).
   */
  function spline(xs, ys, kind = 'natural', fpa = 0, fpb = 0) {
    const n = xs.length - 1, h = xs.slice(0, -1).map((x, i) => xs[i + 1] - x), A = new Array(n + 1).fill(0), B = new Array(n + 1).fill(0), Cc = new Array(n + 1).fill(0), D = new Array(n + 1).fill(0);
    for (let i = 1; i < n; i++) { A[i] = h[i - 1]; B[i] = 2 * (h[i - 1] + h[i]); Cc[i] = h[i]; D[i] = 3 * ((ys[i + 1] - ys[i]) / h[i] - (ys[i] - ys[i - 1]) / h[i - 1]); }
    if (kind === 'natural') { B[0] = 1; B[n] = 1; }
    else { B[0] = 2 * h[0]; Cc[0] = h[0]; D[0] = 3 * ((ys[1] - ys[0]) / h[0] - fpa); A[n] = h[n - 1]; B[n] = 2 * h[n - 1]; D[n] = 3 * (fpb - (ys[n] - ys[n - 1]) / h[n - 1]); }
    const c = thomas(A, B, Cc, D), seg = [];
    for (let j = 0; j < n; j++) { const b = (ys[j + 1] - ys[j]) / h[j] - h[j] * (2 * c[j] + c[j + 1]) / 3, d = (c[j + 1] - c[j]) / (3 * h[j]); seg.push({ x0: xs[j], x1: xs[j + 1], a: ys[j], b, c: c[j], d }); }
    const find = x => seg[Math.max(0, Math.min(n - 1, seg.findIndex(s => x <= s.x1) < 0 ? n - 1 : seg.findIndex(s => x <= s.x1)))];
    const S = x => { const s = find(x), t = x - s.x0; return s.a + s.b * t + s.c * t * t + s.d * t * t * t; };
    const dS = x => { const s = find(x), t = x - s.x0; return s.b + 2 * s.c * t + 3 * s.d * t * t; };
    const d2S = x => { const s = find(x), t = x - s.x0; return 2 * s.c + 6 * s.d * t; };
    return { seg, S, dS, d2S, system: { A, B, C: Cc, D }, h };
  }
  /** Lagrange polynomial through all points. */
  const lagrange = (xs, ys) => x => xs.reduce((s, xi, i) => s + ys[i] * xs.reduce((p, xj, j) => (j === i ? p : p * (x - xj) / (xi - xj)), 1), 0);
  const runge = x => 1 / (1 + 25 * x * x);
  const nodes = (n, lo = -1, hi = 1) => Array.from({ length: n + 1 }, (_, i) => lo + (hi - lo) * i / n);
  function rungeCompare(n = 10) { const xs = nodes(n), ys = xs.map(runge), P = lagrange(xs, ys), Sp = spline(xs, ys); let eP = 0, eS = 0; for (let k = 0; k <= 400; k++) { const x = -1 + 2 * k / 400; eP = Math.max(eP, Math.abs(P(x) - runge(x))); eS = Math.max(eS, Math.abs(Sp.S(x) - runge(x))); } return { xs, ys, P, Sp, eP, eS }; }
  /** Max error of the clamped spline of eˣ on [0, 3] for several n: slope ≈ 4 on log–log. */
  function convergence() { return [3, 6, 12, 24, 48].map(n => { const xs = nodes(n, 0, 3), sp = spline(xs, xs.map(Math.exp), 'clamped', 1, Math.exp(3)); let e = 0; for (let k = 0; k <= 600; k++) { const x = 3 * k / 600; e = Math.max(e, Math.abs(sp.S(x) - Math.exp(x))); } return { n, h: 3 / n, e }; }); }
  const EX1 = { xs: [1, 2, 3], ys: [2, 3, 5] };
  const EX2 = { xs: [0, 1, 2, 3], ys: [1, Math.E, Math.E ** 2, Math.E ** 3] };
  VCS.spline = { thomas, spline, lagrange, runge, nodes, rungeCompare, convergence, EX1, EX2 };

  VCS.defineTopic('cubic-splines', {
    tagline: 'Draw a smooth curve through data points the way a draughtsman bends a thin strip: a <b>cubic spline</b> joins one cubic per interval so that the curve, its slope and its curvature all match at every knot. Build <b>natural</b> and <b>clamped</b> splines by solving a <b>tridiagonal</b> system, watch high-degree polynomials wiggle (<b>Runge’s phenomenon</b>) where splines stay calm, and measure the <b>O(h⁴)</b> error.',
    A: {
      what: 'Interpolation constructs a function passing exactly through given data points (x₀, y₀), …, (xₙ, yₙ). A single polynomial of degree n (Lagrange or Newton form) does this, but for many equally spaced points it oscillates wildly near the ends (Runge’s phenomenon). Piecewise interpolation avoids this. A cubic spline S is made of cubic polynomials Sⱼ(x) = aⱼ + bⱼ(x − xⱼ) + cⱼ(x − xⱼ)² + dⱼ(x − xⱼ)³ on each interval [xⱼ, xⱼ₊₁] such that S interpolates the data and S, S′ and S″ are continuous at the interior knots. That gives 4n unknowns and 4n − 2 conditions; two boundary conditions complete the system: natural (free) boundary S″(x₀) = S″(xₙ) = 0, or clamped boundary S′(x₀) = f′(x₀), S′(xₙ) = f′(xₙ). Eliminating aⱼ = yⱼ, bⱼ and dⱼ leaves a tridiagonal, strictly diagonally dominant linear system for the cⱼ (half the second derivatives): hⱼ₋₁cⱼ₋₁ + 2(hⱼ₋₁ + hⱼ)cⱼ + hⱼcⱼ₊₁ = 3[(yⱼ₊₁ − yⱼ)/hⱼ − (yⱼ − yⱼ₋₁)/hⱼ₋₁], solved in O(n) by the Thomas algorithm; then bⱼ = (yⱼ₊₁ − yⱼ)/hⱼ − hⱼ(2cⱼ + cⱼ₊₁)/3 and dⱼ = (cⱼ₊₁ − cⱼ)/(3hⱼ). The natural and clamped splines exist and are unique. For a smooth f the clamped spline error is bounded by (5/384) max|f⁽⁴⁾| h⁴, so halving the spacing cuts the error about sixteenfold. The natural spline minimises the integral of (S″)² — the “bending energy” of a thin elastic strip, the physical spline that gave the method its name.',
      why: 'Smooth curves through data are needed everywhere: computer-aided design, font outlines, animation paths, resampling signals and images, and interpolating tables of measurements. Splines are smooth, stable and cheap to compute.',
      problem: 'Construct a smooth function through given points without the oscillations of high-degree polynomials.',
      where: 'CAD and graphics (cubic and B-splines, Bézier curves), animation and robotics trajectories, data interpolation in engineering tables, numerical solution of ODEs and integration, statistics (smoothing splines).',
      happens: 'Data points → interval widths hⱼ → tridiagonal system with boundary conditions → solve for cⱼ → compute aⱼ, bⱼ, dⱼ → evaluate Sⱼ on each interval → check smoothness and error.',
      model: '<b>A draughtsman’s spline:</b> a thin flexible strip held by weights (“ducks”) at the data points settles into the shape of least bending energy — a natural cubic spline. Clamping its ends at given angles gives the clamped spline.',
      outcomes: ['Explain Runge’s phenomenon and why piecewise interpolation helps.', 'State the conditions defining a cubic spline.', 'Set up the tridiagonal system for natural and clamped splines.', 'Compute spline coefficients for a small data set.', 'Evaluate a spline and its derivatives.', 'Use the O(h⁴) error bound.']
    },
    B: {
      title: 'Bending a strip through points',
      story: 'Three points (1, 2), (2, 3), (3, 5) give the natural spline S₀(x) = 2 + ¾(x − 1) + ¼(x − 1)³ and S₁(x) = 3 + 1.5(x − 2) + 0.75(x − 2)² − ¼(x − 2)³; at x = 2 both pieces have value 3, slope 1.5 and second derivative 1.5, and the curvature is zero at both ends. Through four points of eˣ the clamped spline (end slopes 1 and e³) matches eˣ to within about 0.04 everywhere, while the natural spline, wrongly forcing zero curvature at the ends, is off by almost 0.9 near x = 3. Then the classic warning: interpolating Runge’s function 1/(1 + 25x²) at 11 equally spaced points with a degree-10 polynomial produces wild swings near ±1 (errors near 2), while the natural cubic spline through the same points stays within about 0.02. Doubling the number of knots for eˣ cuts the clamped spline error by about 16 each time — the fourth-order convergence the theory predicts.',
      life: [['🛶', 'A boat-builder’s flexible batten', 'Physical spline.'], ['🔤', 'Smooth letter outlines in fonts', 'Spline curves.'], ['🎢', 'Rollercoaster track without jolts', 'Continuous curvature.'], ['🎬', 'Animation keyframes', 'Interpolated motion.'], ['📈', 'Overfitting a wiggly polynomial', 'Runge.']],
      tech: [['Knots', 'x₀ < … < xₙ', ''], ['Natural', 'S″ = 0 at ends', ''], ['Clamped', 'S′ given at ends', ''], ['Tridiagonal', 'Solve for cⱼ', ''], ['Error', 'O(h⁴)', '']],
      map: [['Batten', 'Spline', ''], ['Weights (ducks)', 'Data points', ''], ['Angle at the ends', 'Clamped condition', ''], ['Bending energy', '∫(S″)²', '']],
      reality: 'Graphics usually uses B-splines and NURBS (local control, no global linear system); “not-a-knot” end conditions are the default in many libraries (e.g. SciPy’s CubicSpline).'
    },
    C: {
      intro: 'n cubics, 4n conditions.',
      math: `<div class="formula">Sⱼ(x) = aⱼ + bⱼ(x − xⱼ) + cⱼ(x − xⱼ)² + dⱼ(x − xⱼ)³ &nbsp;&nbsp; S, S′, S″ continuous at interior knots</div>
        <div class="formula" style="font-size:1rem">hⱼ₋₁cⱼ₋₁ + 2(hⱼ₋₁ + hⱼ)cⱼ + hⱼcⱼ₊₁ = 3[(yⱼ₊₁ − yⱼ)/hⱼ − (yⱼ − yⱼ₋₁)/hⱼ₋₁] &nbsp;&nbsp; natural: c₀ = cₙ = 0 &nbsp;&nbsp; error ≤ 5M h⁴/384</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Building a cubic spline', desc: 'Data and interval widths give a tridiagonal system whose last rows come from the boundary conditions; solving it gives the c coefficients, from which b and d follow, giving one cubic per interval.',
        nodes: [['d', 10, 70, 150, 60, 'Data (xⱼ, yⱼ)', 'n + 1 knots', 'slate'], ['h', 200, 70, 140, 60, 'Widths hⱼ', 'xⱼ₊₁ − xⱼ', 'blue'], ['bc', 380, 10, 180, 56, 'Boundary conditions', 'natural / clamped', 'amber'], ['t', 380, 130, 180, 56, 'Tridiagonal system', 'for cⱼ', 'purple'], ['th', 610, 70, 170, 60, 'Thomas algorithm', 'O(n)', 'purple'], ['c', 830, 70, 250, 60, 'Cubics Sⱼ(x)', 'aⱼ, bⱼ, cⱼ, dⱼ', 'green']],
        edges: [['d', 'h', ''], ['h', 't', ''], ['bc', 't', ''], ['t', 'th', ''], ['th', 'c', '']]
      },
      legend: [['blue', 'Data'], ['amber', 'Ends'], ['purple', 'Linear algebra'], ['green', 'Curve']]
    },
    D: {
      intro: 'Watch a natural spline being assembled piece by piece through three points and check the matching of value, slope and curvature at the knot, see the tridiagonal system, compare clamped and natural splines for eˣ, race a degree-n polynomial against a spline on Runge’s function (choose n), and plot the error against the knot spacing.',
      whatif: 'Raise the number of points for Runge’s function: the polynomial gets worse near the ends while the spline gets better. Lower it to 4: both are poor — too few points to capture the peak.',
      reality: 'All coefficients come from solving the tridiagonal system; errors are measured on a fine grid.'
    },
    E: [
      ['Pieces and conditions', 'One cubic per interval; interpolation and continuity.', 'Count the unknowns.', '4n unknowns', 'Data', 'Conditions', 'System.'],
      ['Tridiagonal system', 'Equations for cⱼ; boundary rows.', 'Small, stable solve.', 'Thomas algorithm', 'hⱼ, yⱼ', 'cⱼ', 'Coefficients.'],
      ['Coefficients', 'aⱼ = yⱼ; bⱼ, dⱼ from cⱼ.', 'Explicit cubics.', 'Back substitution', 'cⱼ', 'Sⱼ(x)', 'Check.'],
      ['Smoothness check', 'S, S′, S″ match at knots.', 'Verify.', 'C² continuity', 'Sⱼ', 'Matches', 'Compare.'],
      ['Runge’s phenomenon', 'Polynomial vs spline.', 'Why piecewise.', 'Interpolation error', 'Equally spaced data', 'Max errors', 'Converge.'],
      ['Error convergence', 'Halve h → error ÷ 16.', 'Accuracy planning.', 'O(h⁴)', 'Several n', 'Log–log slope', 'Use.']
    ],
    F: [
      { term: 'Cubic spline', alias: ['cubic spline', 'spline', 'spline interpolation', 'piecewise cubic', 'knots'], def: 'Piecewise cubic interpolant with continuous S, S′ and S″.', purpose: 'Smooth interpolation without oscillation.', how: 'Solve a tridiagonal system for the cⱼ.', example: 'Through (1,2), (2,3), (3,5).', related: 'B-splines', deep: '<p>4n unknowns: n + 1 interpolation, 3(n − 1) continuity, 2 boundary conditions… after using aⱼ = yⱼ.</p>' },
      { term: 'Natural spline', alias: ['natural spline', 'free boundary', 'natural boundary condition'], def: 'Spline with S″ = 0 at both ends.', purpose: 'When end slopes are unknown.', how: 'c₀ = cₙ = 0.', example: 'Minimises ∫(S″)².', related: 'Clamped spline', deep: '<p>Less accurate near the ends if the true curvature is not zero.</p>' },
      { term: 'Clamped spline', alias: ['clamped spline', 'complete spline', 'clamped boundary condition'], def: 'Spline with prescribed end derivatives.', purpose: 'Higher accuracy when slopes are known.', how: 'Boundary rows use f′(x₀), f′(xₙ).', example: 'eˣ with slopes 1 and e³.', related: 'Natural spline', deep: '<p>Error ≤ (5/384) max|f⁽⁴⁾| h⁴.</p>' },
      { term: 'Tridiagonal system / Thomas algorithm', alias: ['tridiagonal', 'thomas algorithm', 'tdma', 'banded system'], def: 'Linear system with nonzeros only on three diagonals, solved in O(n).', purpose: 'Fast spline coefficients.', how: 'Forward sweep, back substitution.', example: 'For cⱼ.', related: 'LU decomposition', deep: '<p>Diagonal dominance makes it stable without pivoting.</p>' },
      { term: 'Runge’s phenomenon', alias: ['runge phenomenon', 'runge\'s phenomenon', 'polynomial interpolation', 'lagrange interpolation', 'oscillation'], def: 'High-degree interpolation on equally spaced points oscillates near the ends.', purpose: 'Motivates splines (or Chebyshev nodes).', how: 'Compare polynomial and spline errors.', example: '1/(1 + 25x²), n = 10.', related: 'Chebyshev nodes', deep: '<p>The error grows with n for this function on equispaced nodes.</p>' },
      { term: 'Interpolation error', alias: ['interpolation error', 'error bound', 'order h^4', 'convergence of splines'], def: 'Difference between f and its interpolant.', purpose: 'Choose spacing.', how: 'Clamped spline: O(h⁴).', example: 'Halve h → error ÷ 16.', related: 'Taylor series', deep: '<p>Natural spline is only O(h²) near the ends unless f″ = 0 there.</p>' }
    ],
    G: function () {
      const P = VCS.spline, S1 = P.spline(P.EX1.xs, P.EX1.ys), S2 = P.spline(P.EX2.xs, P.EX2.ys, 'clamped', 1, Math.exp(3)), N2 = P.spline(P.EX2.xs, P.EX2.ys), R = P.rungeCompare(10), cv = P.convergence();
      const f = (x, d = 4) => (+x.toFixed(d)).toString(), segs = sp => sp.seg.map((s, j) => `S${j}(x) = ${f(s.a)} + ${f(s.b)}(x − ${s.x0}) + ${f(s.c)}(x − ${s.x0})² + ${f(s.d)}(x − ${s.x0})³`).join('\n');
      const maxErr = sp => { let e = 0; for (let k = 0; k <= 300; k++) { const x = 3 * k / 300; e = Math.max(e, Math.abs(sp.S(x) - Math.exp(x))); } return e; };
      return {
        intro: 'Natural spline through (1, 2), (2, 3), (3, 5); clamped spline for eˣ at x = 0, 1, 2, 3.',
        steps: [
          ['System for c (natural, h = 1)', `<div class="calc">c₀ = 0, c₂ = 0, and 1·c₀ + 4c₁ + 1·c₂ = 3[(5 − 3) − (3 − 2)] = 3 → c₁ = 0.75</div>`],
          ['Natural spline', `<div class="calc">${segs(S1)}</div>`],
          ['Check at x = 2', `<div class="calc">S₀(2) = ${f(S1.seg[0].a + S1.seg[0].b + S1.seg[0].c + S1.seg[0].d)}, S₁(2) = ${f(S1.seg[1].a)}\nS₀′(2) = ${f(S1.seg[0].b + 2 * S1.seg[0].c + 3 * S1.seg[0].d)}, S₁′(2) = ${f(S1.seg[1].b)}\nS₀″(2) = ${f(2 * S1.seg[0].c + 6 * S1.seg[0].d)}, S₁″(2) = ${f(2 * S1.seg[1].c)}</div>`],
          ['Clamped spline for eˣ', `<div class="calc">${segs(S2)}\nmax error clamped ${maxErr(S2).toFixed(4)} vs natural ${maxErr(N2).toFixed(4)}</div>`],
          ['Runge, 11 equispaced points', `<div class="calc">degree-10 polynomial max error ${R.eP.toFixed(3)}; natural spline ${R.eS.toFixed(4)}</div>`],
          ['Convergence (clamped eˣ)', `<div class="calc">${cv.map((c, k) => `n=${c.n}: ${c.e.toExponential(2)}${k ? `  ratio ${(cv[k - 1].e / c.e).toFixed(1)}` : ''}`).join('\n')}</div>`]
        ],
        result: `<p>S₀(x) = 2 + 0.75(x − 1) + 0.25(x − 1)³ and S₁(x) = 3 + 1.5(x − 2) + 0.75(x − 2)² − 0.25(x − 2)³; the clamped eˣ spline is within ${maxErr(S2).toFixed(3)}; on Runge’s function the spline error is ${R.eS.toFixed(3)} against ${R.eP.toFixed(2)} for the polynomial; halving h divides the error by about ${(cv[3].e / cv[4].e).toFixed(0)}.</p>`,
        interpret: 'Global high-degree polynomials let one far-away point influence the whole curve; splines are local in effect and smooth by construction.',
        tryit: ['Natural spline through (0, 0), (1, 1), (2, 0): c₁?', '<div class="calc">4c₁ = 3[(−1) − 1] = −6 → <span class="hl">c₁ = −1.5</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Interpolation choices', head: ['Method', 'Smoothness', 'Behaviour', 'Cost'], rows: [['Single polynomial (Lagrange/Newton)', 'C∞', 'Oscillates for many equispaced points', 'O(n²)'], ['Piecewise linear', 'C⁰', 'Kinks at knots', 'O(n)'], ['Natural cubic spline', 'C²', 'Smooth; S″ = 0 at ends', 'O(n)'], ['Clamped cubic spline', 'C²', 'Most accurate if end slopes known', 'O(n)'], ['B-spline / Bézier', 'C² typical', 'Local control (graphics)', 'O(n)']] },
        { title: 'Boundary conditions', head: ['Type', 'Condition', 'Use when'], rows: [['Natural', 'S″(x₀) = S″(xₙ) = 0', 'End behaviour unknown'], ['Clamped', 'S′(x₀) = f′(x₀), S′(xₙ) = f′(xₙ)', 'End slopes known'], ['Not-a-knot', 'S‴ continuous at x₁ and xₙ₋₁', 'Library default'], ['Periodic', 'S, S′, S″ match at both ends', 'Closed curves']] }
      ],
      choose: { options: ['Natural spline', 'Clamped spline', 'Single polynomial'], questions: [['Smooth curve through 50 measured points, end slopes unknown', [3, 0, 0], [1, 0, 0], 'Natural.'], ['Interpolating eˣ where derivatives are available', [0, 3, 0], [0, 1, 0], 'Clamped.'], ['Exactly fitting 3 points with one formula', [0, 0, 3], [0, 0, 1], 'Low degree is fine.']] }
    },
    I: {
      adv: [['Smooth (C²)', 'No kinks.'], ['No Runge oscillation', 'Stable.'], ['O(n) to build', 'Tridiagonal.'], ['O(h⁴) accuracy', 'Clamped.']],
      dis: [['Global system', 'One change affects all coefficients slightly.'], ['End conditions matter', 'Natural less accurate.'], ['Overshoot', 'Not shape-preserving.']],
      lim: [['Needs ordered knots', 'For functions.'], ['Not monotone-preserving', 'Use PCHIP.'], ['Noisy data', 'Use smoothing splines.']],
      apps: [['CAD and fonts', ''], ['Animation paths', ''], ['Data interpolation', ''], ['Signal resampling', '']]
    },
    J: {
      defs: [['Cubic spline', `Piecewise cubic with ${kw('continuous S, S′, S″')}.`], ['Natural spline', `Spline with ${kw('S″ = 0 at both ends')}.`], ['Runge’s phenomenon', `${kw('Oscillation')} of high-degree equispaced interpolation.`]],
      two: [['How many unknowns for n intervals?', `<p>${kw('4n')} (aⱼ, bⱼ, cⱼ, dⱼ).</p>`], ['Natural vs clamped?', `<p>S″ = 0 vs ${kw('given S′')} at the ends.</p>`], ['Order of the clamped spline error?', `<p>${kw('O(h⁴)')}.</p>`]],
      five: [['Construct the natural cubic spline through (1, 2), (2, 3), (3, 5).', '<p>c₁ = 0.75; S₀, S₁ as above.</p>'], ['Explain Runge’s phenomenon and two remedies.', '<p>Splines; Chebyshev nodes.</p>']],
      ten: [['Derive the tridiagonal system for cubic spline coefficients, construct natural and clamped splines for given data, and discuss error and the comparison with polynomial interpolation.', '<p>Derivation + examples + error discussion.</p>']],
      numerical: [['Error 0.004 at h = 0.5 (O(h⁴)). At h = 0.25?', '<div class="calc">0.004/16 = <span class="hl">0.00025</span></div>'], ['Unknown cⱼ for a natural spline with 5 knots after boundary conditions?', '<div class="calc">c₁, c₂, c₃ → <span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>Conditions/system: 4.</li><li>Coefficients: 4.</li><li>Interpretation: 2.</li></ul>',
      keywords: ['interpolation', 'cubic spline', 'knots', 'continuity', 'natural', 'clamped', 'tridiagonal', 'Thomas algorithm', 'Runge', 'O(h⁴)']
    },
    K: [
      { t: 'mcq', q: 'A cubic spline has which derivatives continuous at interior knots?', o: ['S only', 'S and S′', 'S, S′ and S″', 'All derivatives'], a: 2, why: 'C² continuity.', no: ['Too few.', 'Too few.', null, 'S‴ jumps.'] },
      { t: 'num', q: 'Natural spline through (1, 2), (2, 3), (3, 5): the value of c₁?', a: 0.75, tol: 0.0001, why: '4c₁ = 3.' },
      { t: 'tf', q: 'True or false: increasing the degree of an equispaced interpolating polynomial always reduces the error.', a: false, why: 'Runge’s phenomenon.' },
      { t: 'fill', q: 'A spline with S″ = 0 at both ends is called a ____ spline.', a: ['natural', 'free'], why: 'Natural.' },
      { t: 'num', q: 'Clamped spline error is O(h⁴). Halving h divides the error by about…', a: 16, tol: 0, why: '2⁴.' },
      { t: 'mcq', q: 'The linear system for the spline coefficients is…', o: ['Dense', 'Tridiagonal', 'Upper-triangular only', 'Singular'], a: 1, why: 'Each cⱼ couples to neighbours.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'scn', q: 'You know the true end slopes of the data-generating function. Best choice?', o: ['Natural spline', 'Clamped spline', 'Degree-20 polynomial', 'Piecewise constant'], a: 1, why: 'Uses the extra information.', no: ['Ignores it.', null, 'Runge.', 'Crude.'] },
      { t: 'order', q: 'Order building a spline.', o: ['Compute interval widths hⱼ', 'Set up the tridiagonal system with boundary conditions', 'Solve for cⱼ', 'Compute bⱼ and dⱼ', 'Evaluate Sⱼ(x)'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['aⱼ', 'yⱼ'], ['cⱼ', 'Half of S″(xⱼ)'], ['Natural', 'S″ = 0 at ends'], ['Clamped', 'S′ given at ends']], why: 'Spline terms.' },
      { t: 'num', q: 'Number of cubic pieces for 6 knots?', a: 5, tol: 0, why: 'One per interval.' },
      { t: 'tf', q: 'True or false: the Thomas algorithm solves a tridiagonal system in O(n) operations.', a: true, why: 'Forward sweep + back substitution.' }
    ],
    L: { scenario: 'A designer asks why the software draws smooth curves through control points instead of one polynomial.', model: '<p>“A single <b>high-degree polynomial</b> through many equally spaced points tends to <b>oscillate</b> near the ends — <b>Runge’s phenomenon</b>. A <b>cubic spline</b> uses one cubic per interval and forces the value, slope and <b>curvature</b> to match at each point, so the curve is smooth (C²) and stays close to the data. The coefficients come from a small <b>tridiagonal system</b> solved in linear time; <b>natural</b> ends assume zero curvature, <b>clamped</b> ends use known slopes, and the error shrinks like <b>h⁴</b>.”</p>', checklist: ['Runge', 'Piecewise cubic', 'C² continuity', 'Tridiagonal', 'Natural/clamped', 'O(h⁴)'] },
    M: {
      myths: [['More polynomial degree always fits better.', 'Runge’s phenomenon.', ''], ['Splines are approximations that miss the points.', 'Interpolating splines pass through every point.', ''], ['Natural boundary is always best.', 'Clamped is better when slopes are known.', ''], ['Splines never overshoot.', 'They can; use monotone variants.', ''], ['Building a spline needs a dense solve.', 'Tridiagonal, O(n).', '']],
      sheet: { def: 'Piecewise cubic interpolant, C² smooth.', flow: 'hⱼ → tridiagonal (+ BCs) → cⱼ → bⱼ, dⱼ → Sⱼ', points: ['4n unknowns.', 'Natural: S″ = 0 at ends.', 'Clamped: S′ given.', 'Thomas O(n).', 'Error O(h⁴).'], keywords: ['spline', 'natural', 'clamped', 'tridiagonal', 'Runge'], formula: 'hⱼ₋₁cⱼ₋₁ + 2(hⱼ₋₁ + hⱼ)cⱼ + hⱼcⱼ₊₁ = 3Δ' }
    }
  });
})();
