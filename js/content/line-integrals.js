/* VisualCS content — vector fields and line integrals: scalar line integrals, work integrals ∫F·dr, path dependence, conservative fields and potential functions, the fundamental theorem for line integrals, and Green’s theorem for circulation and area (sections A–M). Simulation: js/viz/line-integrals.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const K = VCS.calc;
  const FIELDS = {
    rot: { name: 'F = (−y, x)', F: (x, y) => [-y, x], curl: () => 2, conservative: false },
    grad: { name: 'F = (2xy, x²) = ∇(x²y)', F: (x, y) => [2 * x * y, x * x], curl: () => 0, conservative: true, phi: (x, y) => x * x * y },
    mix: { name: 'F = (xy, x²)', F: (x, y) => [x * y, x * x], curl: x => x, conservative: false }
  };
  /* Paths from (0, 0) to (1, 1). */
  const PATHS = {
    line: { name: 'straight line y = x', r: t => [t, t], t1: 1 },
    parab: { name: 'parabola y = x²', r: t => [t, t * t], t1: 1 },
    axes: { name: 'along the axes (x then y)', r: t => (t <= 1 ? [t, 0] : [1, t - 1]), t1: 2 },
    power: k => ({ name: `y = x^${k}`, r: t => [t, Math.pow(t, k)], t1: 1 })
  };
  /** Work ∫_C F·dr (the axes path is split at its corner). */
  function work(F, path) { if (path.t1 === 2) return K.lineIntegral(F, path.r, 0, 1, 200) + K.lineIntegral(F, path.r, 1, 2, 200); return K.lineIntegral(F, path.r, 0, path.t1, 400); }
  /** Exact work of (−y, x) along y = xᵏ: (k − 1)/(k + 1). */
  const rotPower = k => (k - 1) / (k + 1);
  /** Scalar line integral ∫_C f ds. */
  const scalar = (f, r, t0, t1) => K.simpson(t => { const h = 1e-5, p = r(t), q = r(t + h), m = r(t - h); return f(...p) * Math.hypot((q[0] - m[0]) / (2 * h), (q[1] - m[1]) / (2 * h)); }, t0, t1, 400);
  /** Green’s theorem: circulation ∮ F·dr around a curve vs ∬ (Qx − Py) dA over its interior. */
  function green() {
    const circ = K.lineIntegral(FIELDS.rot.F, t => [Math.cos(t), Math.sin(t)], 0, 2 * Math.PI, 400), dbl = 2 * Math.PI;
    const sq = [[t => [t, 0]], [t => [1, t]], [t => [1 - t, 1]], [t => [0, 1 - t]]].reduce((s, [r]) => s + K.lineIntegral(FIELDS.mix.F, r, 0, 1, 200), 0), sqD = K.simpson2((x) => x, 0, 1, () => 0, () => 1, 40);
    const ell = 0.5 * K.lineIntegral((x, y) => [-y, x], t => [3 * Math.cos(t), 2 * Math.sin(t)], 0, 2 * Math.PI, 400);
    return { circ, dbl, sq, sqD, ell };
  }
  /* 3-D field from the mid-semester paper: F = (2xy + z³, x², 3xz²), potential x²y + xz³. */
  const F3 = (x, y, z) => [2 * x * y + z * z * z, x * x, 3 * x * z * z], phi3 = (x, y, z) => x * x * y + x * z * z * z;
  function curl3(F, p, h = 1e-5) { const d = (i, j) => (F(...p.map((v, k) => (k === j ? v + h : v)))[i] - F(...p.map((v, k) => (k === j ? v - h : v)))[i]) / (2 * h); return [d(2, 1) - d(1, 2), d(0, 2) - d(2, 0), d(1, 0) - d(0, 1)]; }
  VCS.lineint = { FIELDS, PATHS, work, rotPower, scalar, green, F3, phi3, curl3 };

  const f4 = v => (+v.toFixed(4)).toString();
  VCS.defineTopic('line-integrals', {
    tagline: 'A <b>vector field</b> attaches an arrow — a force, a wind, a current — to every point. Integrating it along a path measures the <b>work</b> done or the <b>circulation</b>. In a <b>conservative</b> field only the endpoints matter, and <b>Green’s theorem</b> trades a loop integral for a double integral of the field’s <b>curl</b>.',
    A: {
      what: 'A vector field F(x, y) = ⟨P, Q⟩ (or ⟨P, Q, R⟩ in space) assigns a vector to each point: gravitational and electric fields, fluid velocities, gradients ∇f of scalar functions. For a smooth curve C given by r(t), a ≤ t ≤ b, the scalar line integral ∫_C f ds = ∫ₐᵇ f(r(t))|r′(t)| dt adds f along the curve (mass of a wire, area of a fence); the vector line integral ∫_C F·dr = ∫ₐᵇ F(r(t))·r′(t) dt = ∫_C P dx + Q dy (+ R dz) measures the work done by the force F along C, or the circulation of a flow. It depends on orientation (reversing C changes the sign) but not on the parametrisation, and is additive over piecewise-smooth curves. In general it depends on the path. A field is conservative if F = ∇φ for some potential φ; then the fundamental theorem for line integrals gives ∫_C ∇φ·dr = φ(end) − φ(start): the integral is path-independent and zero around every closed curve. On a simply connected domain, F = ⟨P, Q⟩ is conservative exactly when ∂P/∂y = ∂Q/∂x (in 3-D, when curl F = ∇ × F = 0); φ is found by integrating P with respect to x and matching the remaining terms. Green’s theorem links a line integral around a positively oriented (counter-clockwise) simple closed curve C to a double integral over the region D it bounds: ∮_C P dx + Q dy = ∬_D (∂Q/∂x − ∂P/∂y) dA. The integrand ∂Q/∂x − ∂P/∂y is the scalar curl (circulation density). Special choices give the area: A = ∮ x dy = −∮ y dx = ½∮ (x dy − y dx). Green’s theorem extends to regions with holes by integrating around all boundary curves with the region on the left.',
      why: 'Work by forces, circulation of fluids, voltage around circuits and potential energy are all line integrals. Knowing that a field is conservative saves huge computations, and Green’s theorem underlies planimeters, area formulas in computer graphics (the shoelace formula) and the 2-D versions of Stokes’ and Gauss’s theorems.',
      problem: 'Measure the work or circulation of a field along a path, decide whether the path matters, and convert loop integrals to area integrals.',
      where: 'Mechanics (work, potential energy), electromagnetism (EMF, Ampère’s law), fluid dynamics (circulation, lift), thermodynamics (state functions), computer graphics and GIS (polygon area), robotics path planning in potential fields.',
      happens: 'Parametrise the path → substitute r(t) into F and dot with r′(t) → integrate over t. Test ∂P/∂y = ∂Q/∂x; if conservative, find φ and use φ(B) − φ(A). For a closed curve, apply Green: compute ∂Q/∂x − ∂P/∂y and integrate over the interior.',
      model: '<b>Hiking in the wind:</b> the wind is the vector field. The effort you save is the work: wind at your back helps, side winds do nothing. On a windy mountain where the “wind” is really the slope of the land (a gradient), the total effort depends only on start and finish heights — any route gives the same answer. In a swirling wind it matters which way you go round, and Green’s theorem says the total push around a loop equals the swirl inside it.',
      outcomes: ['Sketch and interpret vector fields.', 'Evaluate scalar and vector line integrals by parametrisation.', 'Show that a line integral can depend on the path.', 'Test whether a field is conservative and find a potential function.', 'Use the fundamental theorem for line integrals.', 'Apply Green’s theorem for circulation and area.']
    },
    B: {
      title: 'Three routes across a field',
      story: 'A swirling current F = (−y, x) pushes boats anticlockwise around the origin. From (0, 0) to (1, 1), the straight route y = x gets no help at all (the current is always perpendicular to it): work 0. The parabola y = x² gains 1/3, and going along the x-axis then straight up gains 1 — the path matters. Along the curve y = xᵏ the work is (k − 1)/(k + 1). A different force F = (2xy, x²) is the gradient of φ = x²y, so every route gives exactly φ(1, 1) − φ(0, 0) = 1. Around the unit circle the swirling current does 2π of work — and Green’s theorem predicts it without parametrising anything: the curl ∂Q/∂x − ∂P/∂y = 2 everywhere, times the area π. The same idea measures land: walking around an ellipse with semi-axes 3 and 2 and accumulating ½(x dy − y dx) gives its area 6π.',
      life: [['🌬️', 'Wind on a hike', 'Work along a path.'], ['⛰️', 'Height gained, any route', 'Conservative field.'], ['🌀', 'Whirlpool', 'Circulation.'], ['📐', 'Planimeter tracing a boundary', 'Green’s area formula.'], ['🔋', 'Voltage around a circuit', 'Closed line integral.']],
      tech: [['∫_C f ds', 'Scalar line integral', ''], ['∫_C F·dr', 'Work / circulation', ''], ['∇φ', 'Gradient field', ''], ['Qx − Py', 'Scalar curl', ''], ['½∮(x dy − y dx)', 'Area', '']],
      map: [['Wind', 'Vector field', ''], ['Route', 'Oriented curve', ''], ['Help from wind', 'Work', ''], ['Height map', 'Potential φ', ''], ['Swirl inside a loop', '∬ curl dA', '']],
      reality: 'Finite-element and CAD tools compute circulation and flux numerically; the shoelace formula for polygon area used in GIS is Green’s theorem applied to straight edges.'
    },
    C: {
      intro: 'Parametrise, or use a potential, or trade the loop for an area integral.',
      math: `<div class="formula">∫_C F·dr = ∫ₐᵇ F(r(t))·r′(t) dt &nbsp;&nbsp; F = ∇φ ⇒ ∫_C F·dr = φ(B) − φ(A) &nbsp;&nbsp; test: ∂P/∂y = ∂Q/∂x</div>
        <div class="formula" style="font-size:1rem">Green: ∮_C P dx + Q dy = ∬_D (∂Q/∂x − ∂P/∂y) dA &nbsp;&nbsp; area = ½∮_C (x dy − y dx)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Choosing a method for ∫_C F·dr', desc: 'Test whether the field is conservative; if so use a potential function. If the curve is closed and bounds a region, Green’s theorem converts the loop into a double integral. Otherwise parametrise the curve and integrate directly.',
        nodes: [['F', 10, 70, 150, 60, 'Field F, curve C', '', 'slate'], ['t', 200, 70, 170, 60, 'Py = Qx ?', 'curl test', 'amber'], ['p', 420, 0, 190, 56, 'Potential φ', 'φ(B) − φ(A)', 'green'], ['c', 420, 140, 190, 56, 'Closed curve?', '', 'blue'], ['g', 660, 80, 200, 56, 'Green’s theorem', '∬ (Qx − Py) dA', 'purple'], ['d', 660, 150, 200, 50, 'Parametrise', '∫ F(r)·r′ dt', 'red']],
        edges: [['F', 't', ''], ['t', 'p', 'yes'], ['t', 'c', 'no'], ['c', 'g', 'yes'], ['c', 'd', 'no']]
      },
      legend: [['amber', 'Test'], ['green', 'Conservative'], ['purple', 'Green'], ['red', 'Direct']]
    },
    D: {
      intro: 'See a swirling field and a gradient field, watch work accumulate along a path, compare three routes, find a potential function, verify Green’s theorem around a circle and a square, and measure an ellipse’s area by walking its boundary.',
      whatif: 'Change k in the path y = xᵏ: the swirling field’s work (k − 1)/(k + 1) changes with the route, the gradient field’s work stays 1.',
      reality: 'Every line integral is computed numerically from the parametrisation (Simpson’s rule) and matches the exact values.'
    },
    E: [
      ['Vector fields', 'An arrow at every point.', 'Model forces and flows.', 'F = ⟨P, Q⟩', 'Formula', 'Arrow plot', 'Move along a path.'],
      ['Work along a path', '∫ F(r(t))·r′(t) dt.', 'Effort done by the field.', 'Tangential component', 'F, r(t)', 'Number (work)', 'Compare paths.'],
      ['Path dependence', 'Same endpoints, different work.', 'Not every field is conservative.', 'Circulation', 'Several paths', 'Different values', 'Test the field.'],
      ['Conservative fields', 'Py = Qx; find φ; φ(B) − φ(A).', 'Path-independent shortcut.', 'Fundamental theorem', 'F', 'φ, work', 'Closed curves.'],
      ['Green’s theorem', '∮ = ∬ (Qx − Py) dA.', 'Loop ↔ region.', 'Scalar curl', 'Closed curve, region', 'Circulation', 'Special F.'],
      ['Area by Green', '½∮ (x dy − y dx).', 'Measure area from the boundary.', 'Planimeter / shoelace', 'Boundary curve', 'Area', 'Done.']
    ],
    F: [
      { term: 'Vector field', alias: ['vector field', 'force field', 'gradient field', 'velocity field'], def: 'A function assigning a vector to each point: F = ⟨P, Q⟩ or ⟨P, Q, R⟩.', purpose: 'Model forces, flows, gradients.', how: 'Plot arrows on a grid.', example: '(−y, x) swirls; (2xy, x²) = ∇(x²y).', related: 'Gradient', deep: '<p>Field lines (streamlines) are curves tangent to F everywhere.</p>' },
      { term: 'Line integral', alias: ['line integral', 'work integral', 'scalar line integral', 'ds', 'f ds'], def: '∫_C f ds = ∫ f(r)|r′| dt; ∫_C F·dr = ∫ F(r)·r′ dt.', purpose: 'Mass of a wire; work; circulation.', how: 'Parametrise, substitute, integrate in t.', example: '(−y, x) along y = x²: 1/3.', related: 'Parametrisation', deep: '<p>Reversing orientation negates ∫F·dr but not ∫f ds.</p>' },
      { term: 'Conservative field and potential', alias: ['conservative', 'conservative field', 'potential function', 'scalar potential', 'path independence', 'independence of path'], def: 'F = ∇φ; line integrals depend only on endpoints.', purpose: 'Shortcut; energy conservation.', how: 'Test Py = Qx (curl F = 0) on a simply connected domain; integrate to find φ.', example: 'F = (2xy + z³, x², 3xz²): φ = x²y + xz³.', related: 'Fundamental theorem', deep: '<p>On domains with holes, zero curl is not enough: (−y, x)/(x² + y²) has zero curl but circulation 2π around the origin.</p>' },
      { term: 'Fundamental theorem for line integrals', alias: ['fundamental theorem for line integrals', 'gradient theorem'], def: '∫_C ∇φ·dr = φ(r(b)) − φ(r(a)).', purpose: 'Evaluate without parametrising.', how: 'Find φ, subtract endpoint values.', example: 'x²y from (0, 0) to (1, 1): 1.', related: 'FTC', deep: '<p>Consequently ∮ ∇φ·dr = 0 for every closed curve.</p>' },
      { term: 'Green’s theorem', alias: ['green', "green's theorem", 'greens theorem', 'circulation', 'scalar curl'], def: '∮_C P dx + Q dy = ∬_D (∂Q/∂x − ∂P/∂y) dA for positively oriented C.', purpose: 'Convert loop integrals to area integrals and back.', how: 'Region on the left as you traverse C.', example: '(−y, x) around the unit circle: 2 × π = 2π.', related: 'Stokes’ theorem', deep: '<p>Green is the planar case of Stokes; the flux form gives the 2-D divergence theorem.</p>' },
      { term: 'Area from the boundary', alias: ['area formula', 'planimeter', 'shoelace formula', 'green area'], def: 'A = ½∮ (x dy − y dx).', purpose: 'Area from a traced boundary.', how: 'Choose P, Q with Qx − Py = 1.', example: 'Ellipse a = 3, b = 2: 6π.', related: 'Polygon area', deep: '<p>For a polygon this becomes the shoelace formula ½Σ(xᵢyᵢ₊₁ − xᵢ₊₁yᵢ).</p>' },
      { term: 'Orientation', alias: ['orientation', 'positive orientation', 'counterclockwise', 'simple closed curve', 'jordan curve'], def: 'The direction of travel along a curve; positive = counter-clockwise (region on the left).', purpose: 'Signs of line integrals and Green’s theorem.', how: 'Reverse ⇒ negate ∫F·dr.', example: 'Clockwise around the circle: −2π.', related: 'Jordan curve', deep: '<p>A simple closed (Jordan) curve does not cross itself.</p>' }
    ],
    G: function () {
      const L = VCS.lineint, Fr = L.FIELDS.rot.F, Fg = L.FIELDS.grad.F, P = L.PATHS, g = L.green(), c = L.curl3(L.F3, [1, 2, 3]);
      return {
        intro: 'Fields F = (−y, x) and F = (2xy, x²); paths from (0, 0) to (1, 1): straight line, parabola y = x², along the axes.',
        steps: [
          ['Work of (−y, x) along y = x²', `<div class="calc">r(t) = (t, t²), r′ = (1, 2t), F(r) = (−t², t)\nF·r′ = −t² + 2t² = t² → ∫₀¹ t² dt = 1/3 (numeric ${f4(L.work(Fr, P.parab))})</div>`],
          ['Path dependence', `<div class="calc">(−y, x): line ${f4(L.work(Fr, P.line))}, parabola ${f4(L.work(Fr, P.parab))}, axes ${f4(L.work(Fr, P.axes))}\n(2xy, x²): line ${f4(L.work(Fg, P.line))}, parabola ${f4(L.work(Fg, P.parab))}, axes ${f4(L.work(Fg, P.axes))}</div>`],
          ['Potential functions', `<div class="calc">(2xy, x²): Py = 2x = Qx → φ = x²y, φ(1, 1) − φ(0, 0) = 1\n(2xy + z³, x², 3xz²): φ = ∫ P dx = x²y + xz³ + g(y, z); φy = x² ✓, φz = 3xz² ✓ → g = const\ncurl at (1, 2, 3) = (${c.map(v => f4(Math.abs(v) < 1e-6 ? 0 : v)).join(', ')})</div>`],
          ['Green’s theorem checks', `<div class="calc">(−y, x) round the unit circle: ∮ = ${f4(g.circ)}; ∬ 2 dA = 2π = ${f4(g.dbl)}\n(xy, x²) round the unit square: ∮ = ${f4(g.sq)}; ∬ (2x − x) dA = ${f4(g.sqD)}</div>`],
          ['Area of an ellipse', `<div class="calc">x = 3 cos t, y = 2 sin t: ½∮(x dy − y dx) = ½∫₀^{2π} 6 dt = 6π = ${f4(g.ell)}</div>`]
        ],
        result: '<p>The swirling field’s work depends on the route (0, 1/3, 1); the gradient field’s work is always 1. Green’s theorem reproduces every closed-loop value from the curl.</p>',
        interpret: 'Zero mixed-partial difference (zero curl) on a simply connected region means a potential exists — use it and skip the parametrisation.',
        tryit: ['F = (y, x) from (0, 0) to (2, 3)?', '<div class="calc">φ = xy → 6 − 0 = <span class="hl">6</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Line integral types', head: ['Integral', 'Formula', 'Meaning', 'Orientation matters?'], rows: [['∫_C f ds', '∫ f(r)|r′| dt', 'Mass / area of fence', 'No'], ['∫_C F·dr', '∫ F(r)·r′ dt', 'Work / circulation', 'Yes'], ['∫_C ∇φ·dr', 'φ(B) − φ(A)', 'Change in potential', 'Yes (sign)'], ['∮_C F·dr', 'Green: ∬ (Qx − Py)', 'Circulation', 'Yes']] },
        { title: 'Equivalent statements on a simply connected domain', head: ['Statement'], rows: [['F = ∇φ (conservative)'], ['∫_C F·dr is independent of path'], ['∮_C F·dr = 0 for every closed C'], ['∂P/∂y = ∂Q/∂x (curl F = 0)']] }
      ],
      choose: { options: ['Potential function', 'Green’s theorem', 'Direct parametrisation'], questions: [['F = (2xy, x²) from (0, 0) to (3, 1)', [3, 0, 1], [1, 0, 0], 'Conservative.'], ['Circulation of (x²y, xy²) around a disk boundary', [0, 3, 1], [0, 1, 0], 'Closed curve, easy curl.'], ['Work of (−y, x) along a parabola arc', [0, 0, 3], [0, 0, 1], 'Not conservative, not closed.']] }
    },
    I: {
      adv: [['Physical meaning', 'Work, circulation, potential energy.'], ['Shortcuts', 'Potentials and Green.'], ['Parametrisation-independent', 'Any valid r(t).'], ['Area from boundary', 'Planimeter, shoelace.']],
      dis: [['Parametrising can be messy', 'Piecewise curves.'], ['Orientation errors', 'Sign mistakes.'], ['Curl test needs simply connected domain', 'Holes break it.']],
      lim: [['Green only in the plane', 'Stokes in space.'], ['Needs a closed curve', 'Close it artificially and subtract.'], ['Singularities', 'Exclude points where F is undefined.']],
      apps: [['Work and energy', ''], ['Circulation and lift', ''], ['Electromagnetism', ''], ['Polygon area in GIS', '']]
    },
    J: {
      defs: [['Line integral of a vector field', `${kw('∫_C F·dr = ∫ₐᵇ F(r(t))·r′(t) dt')}, the work done by F along C.`], ['Conservative field', `A field equal to the ${kw('gradient of a potential')}; its line integrals are ${kw('path-independent')}.`], ['Green’s theorem', `${kw('∮_C P dx + Q dy = ∬_D (Qx − Py) dA')} for a positively oriented boundary.`]],
      two: [['How do you test whether F = ⟨P, Q⟩ is conservative?', `<p>Check ${kw('∂P/∂y = ∂Q/∂x')} on a simply connected domain.</p>`], ['What is ∮ F·dr for a conservative F?', `<p>${kw('Zero')} for every closed curve.</p>`], ['Give a line integral for the area of a region.', `<p>${kw('½∮ (x dy − y dx)')}.</p>`]],
      five: [['Show that F = (2xy + z³, x², 3xz²) is conservative and find its potential.', '<p>curl F = (0 − 0, 3z² − 3z², 2x − 2x) = 0; φ = x²y + xz³ + C.</p>'], ['Evaluate ∮ (xy dx + x² dy) around the unit square by Green’s theorem.', '<p>Qx − Py = 2x − x = x; ∬ x dA = 1/2.</p>']],
      ten: [['For F = (−y, x), compute the work from (0, 0) to (1, 1) along three paths, explain the differences, then verify Green’s theorem around the unit circle and use it to find the area of the ellipse x²/9 + y²/4 = 1.', '<p>0, 1/3, 1 — not conservative (Qx − Py = 2); ∮ = 2π = 2 · π; area = ½∮(x dy − y dx) = 6π.</p>']],
      numerical: [['∫ of ∇(xyz) from (0, 0, 0) to (1, 2, 3)?', '<div class="calc"><span class="hl">6</span></div>'], ['(−y, x) clockwise around a circle of radius 2?', '<div class="calc">−2 × area = <span class="hl">−8π</span></div>']],
      marks: '<ul class="mb-0"><li>Parametrisation: 3.</li><li>Conservative test / potential: 3.</li><li>Green’s theorem: 4.</li></ul>',
      keywords: ['vector field', 'line integral', 'work', 'orientation', 'conservative', 'potential function', 'path independence', 'curl', 'Green’s theorem', 'circulation']
    },
    K: [
      { t: 'num', q: 'Work of F = (−y, x) along y = x² from (0, 0) to (1, 1) (3 d.p.)?', a: 0.333, tol: 0.001, why: '∫₀¹ t² dt.' },
      { t: 'mcq', q: 'A potential function for F = (2xy + z³, x², 3xz²) is…', o: ['xy + xz³ + c', 'xy² + xz³ + c', 'x²y + xz² + c', 'x²y + xz³ + c'], a: 3, why: 'Check each partial derivative.', no: ['φx = y + z³ ≠ P.', 'φy = 2xy ≠ x².', 'φz = 2xz ≠ 3xz².', null] },
      { t: 'tf', q: 'True or false: if F is conservative, ∮_C F·dr = 0 for every closed curve C.', a: true, why: 'φ(A) − φ(A).' },
      { t: 'fill', q: 'Green’s theorem: ∮ P dx + Q dy = ∬ (∂Q/∂x − ∂P/∂____) dA.', a: ['y'], why: 'Scalar curl.' },
      { t: 'num', q: '∮ of (−y, x) counter-clockwise around a circle of radius 3, divided by π?', a: 18, tol: 0, why: '2 × 9π.' },
      { t: 'scn', q: 'You must find the work of F = (3x²y, x³) from (1, 0) to (2, 4) along a wiggly path. Best approach?', o: ['Parametrise the wiggly path', 'Notice F = ∇(x³y) and use φ(B) − φ(A)', 'Use Green’s theorem', 'Approximate with a straight line'], a: 1, why: 'Py = 3x² = Qx: 32 − 0 = 32.', no: ['Unnecessary.', null, 'Path not closed.', 'Only equal because conservative.'] },
      { t: 'order', q: 'Order the evaluation of ∫_C F·dr directly.', o: ['Parametrise C by r(t)', 'Compute r′(t)', 'Substitute to get F(r(t))·r′(t)', 'Integrate over t'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['∫ f ds', 'Mass of a wire'], ['∫ F·dr', 'Work'], ['Qx − Py', 'Circulation density'], ['½∮(x dy − y dx)', 'Area']], why: 'Meanings.' },
      { t: 'tf', q: 'True or false: reversing the direction of C changes the sign of ∫_C F·dr.', a: true, why: 'Orientation.' },
      { t: 'num', q: 'Area enclosed by x = 3 cos t, y = 2 sin t, divided by π?', a: 6, tol: 0, why: 'πab.' },
      { t: 'mcq', q: 'F = (−y, x) has scalar curl…', o: ['0', '1', '2', '−2'], a: 2, why: '1 − (−1).', no: ['Not conservative.', 'No.', null, 'Sign.'] }
    ],
    L: { scenario: 'Explain how to compute the work done by a force along a curve and when the path does not matter.', model: '<p>“Work is the <b>line integral</b> ∫_C F·dr: I <b>parametrise</b> the curve by r(t), compute F(r(t))·r′(t) and integrate over t — the integrand is the component of the force along the motion. In general the answer depends on the <b>path</b>. If F is <b>conservative</b> — on a simply connected region, ∂P/∂y = ∂Q/∂x — it is the gradient of a <b>potential</b> φ, and the work is just <b>φ(end) − φ(start)</b>, zero around any closed loop. For a closed curve in the plane, <b>Green’s theorem</b> replaces the loop integral by the double integral of <b>∂Q/∂x − ∂P/∂y</b> over the enclosed region, and with suitable P, Q it gives the <b>area</b>.”</p>', checklist: ['Parametrise and dot with r′', 'Path dependence', 'Conservative test', 'Potential and endpoints', 'Closed curves', 'Green’s theorem', 'Area formula'] },
    M: {
      myths: [['Line integrals never depend on the path.', 'Only for conservative fields.', ''], ['Zero curl always means conservative.', 'Only on simply connected domains.', ''], ['∫ f ds changes sign with orientation.', 'Only ∫ F·dr does.', ''], ['Green’s theorem works for any orientation.', 'Positive (counter-clockwise) orientation; otherwise negate.', ''], ['A straight path gives the least work.', 'Work can be zero, positive or negative on any path.', '']],
      sheet: { def: 'Integrals of fields along curves.', flow: 'parametrise → F(r)·r′ → ∫; or test Py = Qx → φ(B) − φ(A); closed → Green', points: ['∫F·dr = ∫F(r(t))·r′(t) dt.', 'Conservative ⇔ Py = Qx (simply connected).', '∫∇φ·dr = φ(B) − φ(A).', '∮P dx + Q dy = ∬(Qx − Py) dA.', 'Area = ½∮(x dy − y dx).'], keywords: ['work', 'potential', 'path independence', 'curl', 'Green'], formula: '∮ P dx + Q dy = ∬ (Qx − Py) dA' }
    }
  });
})();
