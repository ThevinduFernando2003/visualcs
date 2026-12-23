/* VisualCS content — multiple integrals: double integrals as limits of Riemann sums, iterated integrals over type I and type II regions, polar coordinates, triple integrals in cylindrical and spherical coordinates, change of variables with Jacobians, and applications (area, volume, mass, centroids) (sections A–M). Simulation: js/viz/multiple-integrals.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const K = VCS.calc, PI = Math.PI;
  /** Midpoint Riemann sum of f over [a, b] × [c, d] with n × n cells. */
  function riemann(f, a, b, c, d, n) { const hx = (b - a) / n, hy = (d - c) / n; let s = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) s += f(a + (i + 0.5) * hx, c + (j + 0.5) * hy); return s * hx * hy; }
  const EX = {
    rect: { f: (x, y) => x * y * y, exact: 18 },
    region: { f: (x, y) => x * y, exact: 1 / 12 },
    polar: { f: r => Math.exp(-r * r), R: 2, exact: PI * (1 - Math.exp(-4)) },
    paraboloid: { exact: 8 * PI },
    ballMass: { exact: 128 * PI / 5 },
    cone: { exact: 16 * PI / 3 * (1 - 1 / Math.SQRT2) },
    jacobian: { exact: 4 }
  };
  /** The same integral in both orders over the region between y = x² and y = √x. */
  const typeI = (f = EX.region.f) => K.simpson2(f, 0, 1, x => x * x, x => Math.sqrt(x), 120), typeII = (f = EX.region.f) => K.simpson2((y, x) => f(x, y), 0, 1, y => y * y, y => Math.sqrt(y), 120);
  /** Polar sum with nr × nθ cells (midpoint, with the Jacobian r). */
  function polarSum(f, R, nr, nt) { let s = 0; const dr = R / nr, dt = 2 * PI / nt; for (let i = 0; i < nr; i++) { const r = (i + 0.5) * dr; s += nt * f(r) * r * dr * dt; } return s; }
  const paraboloid = () => K.simpson2((th, r) => (4 - r * r) * r, 0, 2 * PI, () => 0, () => 2, 60);
  const ballMass = () => K.simpson3((th, ph, rho) => rho * rho * rho * rho * Math.sin(ph), 0, 2 * PI, () => 0, () => PI, () => 0, () => 2, 30);
  const cone = () => K.simpson3((th, ph, rho) => rho * rho * Math.sin(ph), 0, 2 * PI, () => 0, () => PI / 4, () => 0, () => 2, 30);
  /** u = x + y, v = x − y on [1, 3] × [0, 2]: ∬ (x + y)(x − y) dA = ∬ uv |J| du dv with |J| = 1/2. */
  const jacobian = () => K.simpson2((u, v) => u * v * 0.5, 1, 3, () => 0, () => 2, 40);
  /** Area and centroid of the region between y = x² and y = √x. */
  function centroid() { const A = K.simpson2(() => 1, 0, 1, x => x * x, x => Math.sqrt(x), 120), mx = K.simpson2((x) => x, 0, 1, x => x * x, x => Math.sqrt(x), 120), my = K.simpson2((x, y) => y, 0, 1, x => x * x, x => Math.sqrt(x), 120); return { A, xbar: mx / A, ybar: my / A }; }
  VCS.mint = { riemann, EX, typeI, typeII, polarSum, paraboloid, ballMass, cone, jacobian, centroid };

  const f4 = v => v.toFixed(4);
  VCS.defineTopic('multiple-integrals', {
    tagline: 'Add up a quantity spread over an <b>area</b> or a <b>volume</b>: slice the region into tiny cells, multiply by the value in each, and take the limit. Choose the <b>order</b> and the <b>coordinates</b> — polar, cylindrical, spherical, or your own — that fit the shape, and pay for the change with a <b>Jacobian</b>.',
    A: {
      what: 'The double integral ∬_R f(x, y) dA is the limit of Riemann sums Σ f(xᵢ*, yⱼ*) ΔA as the cells shrink; for f ≥ 0 it is the volume under the surface z = f(x, y). Fubini’s theorem evaluates it as an iterated integral: on a rectangle ∫ₐᵇ∫꜀ᵈ f dy dx in either order; on a type I region a ≤ x ≤ b, g₁(x) ≤ y ≤ g₂(x) the inner limits depend on x, and on a type II region c ≤ y ≤ d, h₁(y) ≤ x ≤ h₂(y) on y — reversing the order means redrawing the region and rewriting the limits. Regions bounded by circles are easier in polar coordinates x = r cos θ, y = r sin θ with dA = r dr dθ (the extra r is the Jacobian). Triple integrals ∭_E f dV extend this to solids (volume when f = 1, mass when f is a density). Cylindrical coordinates (r, θ, z) with dV = r dz dr dθ suit solids with an axis of symmetry such as cylinders, cones and paraboloids; spherical coordinates (ρ, φ, θ) with x = ρ sin φ cos θ, y = ρ sin φ sin θ, z = ρ cos φ and dV = ρ² sin φ dρ dφ dθ suit balls and cones about the origin. In general a transformation x = g(u, v), y = h(u, v) maps a simple uv-region S to the xy-region R, and ∬_R f dA = ∬_S f(g, h) |∂(x, y)/∂(u, v)| du dv, where the Jacobian determinant ∂(x, y)/∂(u, v) = xᵤyᵥ − xᵥyᵤ is the local area-scaling factor (similarly a 3 × 3 Jacobian for triple integrals). Applications: area = ∬ 1 dA, volume, mass m = ∬ δ dA, moments and centroids x̄ = (1/m)∬ xδ dA, moments of inertia, average values and probabilities.',
      why: 'Mass, charge, heat, probability and volume are spread over regions. Multiple integrals compute totals, averages, centres of mass and moments of inertia in mechanics, electromagnetism, fluid flow and statistics — and the right coordinates often turn an impossible integral into a one-liner.',
      problem: 'Accumulate a quantity distributed over a 2-D or 3-D region and choose coordinates that make the calculation tractable.',
      where: 'Volumes of tanks and parts, centres of mass and moments of inertia in mechanical design, total charge and flux, probability over regions (joint densities), heat content, image processing (area integrals).',
      happens: 'Sketch the region → choose coordinates and order → write the limits (inner limits may depend on outer variables) → include the Jacobian (r, ρ² sin φ or |∂(x, y)/∂(u, v)|) → integrate inside out → interpret.',
      model: '<b>Counting the people in a city:</b> split the map into blocks, multiply each block’s area by its population density and add. A grid of streets suits a grid city (Cartesian); a city built in rings around a square suits polar blocks; the Jacobian says how big each block really is in square metres.',
      outcomes: ['Interpret a double integral as a limit of Riemann sums and a volume.', 'Set up iterated integrals over type I and type II regions and reverse the order.', 'Evaluate double integrals in polar coordinates.', 'Evaluate triple integrals in cylindrical and spherical coordinates.', 'Change variables using a Jacobian.', 'Compute areas, volumes, masses and centroids.']
    },
    B: {
      title: 'Snow, a dome and a cone',
      story: 'Snow lies on a 2 m × 3 m roof with depth proportional to xy²; dividing the roof into a 4 × 4 grid and adding cell depth × area gives 17.72, a 16 × 16 grid 17.98, and the exact double integral 18. A garden bed between the curves y = x² and y = √x can be swept with vertical strips or horizontal strips — both orders give ∬ xy dA = 1/12 — and its centroid is at (0.45, 0.45). A circular pond of radius 2 whose depth falls off as e^{−r²} holds π(1 − e^{−4}) ≈ 3.084 cubic units: in Cartesian coordinates the integral has no elementary antiderivative, in polar it is one line. A dome under z = 4 − r² holds 8π; a ball of radius 2 whose density grows like ρ² has mass 128π/5; an ice-cream cone of half-angle 45° and radius 2 has volume (16π/3)(1 − 1/√2) ≈ 4.91. Finally, the tilted square region with 1 ≤ x + y ≤ 3 and 0 ≤ x − y ≤ 2 becomes a plain square in u = x + y, v = x − y — each uv-cell covers half the area in xy, so |J| = 1/2 and ∬ (x² − y²) dA = 4.',
      life: [['🏙️', 'Population over a map', 'Density × area.'], ['⛺', 'Volume under a dome', 'Cylindrical coordinates.'], ['🌍', 'Mass of a planet with a dense core', 'Spherical coordinates.'], ['⚖️', 'Balancing point of a plate', 'Centroid.'], ['🗺️', 'Map projections and area distortion', 'Jacobian.']],
      tech: [['dA', 'dx dy = r dr dθ', ''], ['dV', 'r dz dr dθ = ρ² sin φ dρ dφ dθ', ''], ['Jacobian', '|∂(x, y)/∂(u, v)|', ''], ['Fubini', 'Iterated integrals', ''], ['Centroid', '∬ x dA / A', '']],
      map: [['City block', 'Cell ΔA', ''], ['Population density', 'Integrand f', ''], ['Ring-shaped blocks', 'Polar cells r Δr Δθ', ''], ['True block size', 'Jacobian', '']],
      reality: 'Engineering software computes volumes, masses and inertia tensors by numerical integration over meshes; Monte Carlo integration is used for high-dimensional integrals in physics and finance.'
    },
    C: {
      intro: 'One idea — sum value × size of cell — in several coordinate systems.',
      math: `<div class="formula">∬_R f dA = lim Σ f(xᵢ, yⱼ) ΔA &nbsp;&nbsp; type I: ∫ₐᵇ ∫_{g₁(x)}^{g₂(x)} f dy dx &nbsp;&nbsp; polar: dA = r dr dθ</div>
        <div class="formula" style="font-size:1rem">cylindrical: dV = r dz dr dθ &nbsp;&nbsp; spherical: dV = ρ² sin φ dρ dφ dθ &nbsp;&nbsp; ∬_R f dA = ∬_S f |∂(x, y)/∂(u, v)| du dv</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Setting up a multiple integral', desc: 'Sketch the region, choose coordinates that match its shape, write limits for the chosen order, include the Jacobian factor, integrate from the inside out and interpret the result.',
        nodes: [['sk', 10, 70, 150, 60, 'Sketch region', 'bounds, symmetry', 'slate'], ['co', 200, 70, 180, 60, 'Choose coordinates', 'xy · polar · cyl · sph', 'blue'], ['or', 420, 10, 170, 56, 'Order and limits', 'type I / II', 'purple'], ['ja', 420, 140, 170, 56, 'Jacobian', 'r, ρ² sin φ, |J|', 'amber'], ['in', 640, 70, 180, 60, 'Integrate', 'inside out', 'green'], ['ap', 870, 70, 210, 60, 'Interpret', 'volume, mass, centroid', 'green']],
        edges: [['sk', 'co', ''], ['co', 'or', ''], ['co', 'ja', ''], ['or', 'in', ''], ['ja', 'in', ''], ['in', 'ap', '']]
      },
      legend: [['blue', 'Coordinates'], ['purple', 'Limits'], ['amber', 'Jacobian'], ['green', 'Result']]
    },
    D: {
      intro: 'Watch Riemann sums converge, sweep a region with vertical and horizontal strips, tile a disk with polar cells, see a dome, a ball and a cone in cylindrical and spherical coordinates, map a uv-grid onto a tilted region with its Jacobian, and find a centroid.',
      whatif: 'Change the grid resolution: midpoint sums converge to the exact value with error shrinking like 1/n².',
      reality: 'Exact values are compared with Simpson-rule evaluations of the same iterated integrals.'
    },
    E: [
      ['Riemann sums', 'Σ f·ΔA over a grid.', 'Defines the double integral.', 'Limit of sums', 'f, rectangle, n', 'Approximation → exact', 'Iterate.'],
      ['Iterated integrals and order', 'Type I and type II limits.', 'Evaluate with one-variable calculus.', 'Fubini', 'Region bounds', 'Same value either order', 'Curved regions.'],
      ['Polar coordinates', 'dA = r dr dθ.', 'Circles and sectors become rectangles.', 'Jacobian r', 'Circular region', 'Simple integral', '3-D.'],
      ['Cylindrical and spherical', 'r dz dr dθ, ρ² sin φ dρ dφ dθ.', 'Volumes and masses of symmetric solids.', '3-D Jacobians', 'Solid region', 'Volume / mass', 'General maps.'],
      ['Change of variables', '|∂(x, y)/∂(u, v)|.', 'Turn awkward regions into rectangles.', 'Area scaling', 'Transformation', 'Simplified integral', 'Use it.'],
      ['Applications', 'Area, mass, centroid, inertia.', 'Physical meaning.', 'Moments', 'Density, region', 'm, x̄, ȳ', 'Done.']
    ],
    F: [
      { term: 'Double integral', alias: ['double integral', 'riemann sum', 'volume under surface'], def: 'Limit of Σ f(xᵢ, yⱼ)ΔA as cells shrink.', purpose: 'Total of a quantity over a region.', how: 'Evaluate as an iterated integral.', example: '∬ xy² over [0, 2] × [0, 3] = 18.', related: 'Fubini', deep: '<p>Midpoint sums have error O(1/n²) for smooth f.</p>' },
      { term: 'Iterated integral and order of integration', alias: ['iterated integral', 'fubini', 'order of integration', 'type i', 'type ii', 'reverse the order'], def: 'Integrate in one variable, then the other; inner limits may depend on the outer variable.', purpose: 'Compute double integrals.', how: 'Type I: y between curves; type II: x between curves.', example: 'Region between y = x² and y = √x.', related: 'Region sketch', deep: '<p>Reversing the order can turn an impossible inner integral (e.g. ∫ e^{x²} dx) into an easy one.</p>' },
      { term: 'Polar coordinates', alias: ['polar coordinates', 'polar integral', 'r dr dtheta'], def: 'x = r cos θ, y = r sin θ, dA = r dr dθ.', purpose: 'Disks, rings, sectors.', how: 'Remember the factor r.', example: '∬ e^{−(x²+y²)} over r ≤ 2 = π(1 − e^{−4}).', related: 'Jacobian', deep: '<p>The same trick proves ∫ e^{−x²} dx = √π over ℝ.</p>' },
      { term: 'Cylindrical coordinates', alias: ['cylindrical coordinates', 'cylindrical'], def: '(r, θ, z) with dV = r dz dr dθ.', purpose: 'Solids with an axis of symmetry.', how: 'Polar in the plane, z unchanged.', example: 'Under z = 4 − r²: 8π.', related: 'Polar', deep: '<p>Paraboloids, cylinders and cones about the z-axis.</p>' },
      { term: 'Spherical coordinates', alias: ['spherical coordinates', 'spherical', 'rho phi theta'], def: 'x = ρ sin φ cos θ, y = ρ sin φ sin θ, z = ρ cos φ; dV = ρ² sin φ dρ dφ dθ.', purpose: 'Balls and cones about the origin.', how: 'φ from the positive z-axis (0 to π).', example: 'Cone φ ≤ π/4, ρ ≤ 2: 4.91.', related: 'Jacobian', deep: '<p>Ball volume: ∫₀^{2π}∫₀^π∫₀^a ρ² sin φ = 4πa³/3.</p>' },
      { term: 'Jacobian', alias: ['jacobian', 'change of variables', 'jacobian determinant', 'transformation'], def: '∂(x, y)/∂(u, v) = xᵤyᵥ − xᵥyᵤ, the area-scaling factor of a transformation.', purpose: 'Change variables in multiple integrals.', how: 'dA = |J| du dv.', example: 'u = x + y, v = x − y: |J| = 1/2.', related: 'Determinant', deep: '<p>Compute ∂(u, v)/∂(x, y) and take its reciprocal if x, y are hard to isolate.</p>' },
      { term: 'Centroid and centre of mass', alias: ['centroid', 'centre of mass', 'center of mass', 'moment', 'moment of inertia', 'mass'], def: 'x̄ = (1/m)∬ xδ dA, ȳ = (1/m)∬ yδ dA.', purpose: 'Balancing point; mechanics.', how: 'Moments divided by mass.', example: 'Region between y = x² and y = √x: (9/20, 9/20).', related: 'Moments of inertia', deep: '<p>Moment of inertia about the z-axis: ∬ (x² + y²)δ dA.</p>' }
    ],
    G: function () {
      const M = VCS.mint, E = M.EX, ce = M.centroid();
      return {
        intro: 'Rectangle [0, 2] × [0, 3]; region between y = x² and y = √x; disk r ≤ 2; solids under z = 4 − r², ball ρ ≤ 2, cone φ ≤ π/4.',
        steps: [
          ['Riemann sums of xy² on [0, 2] × [0, 3]', `<div class="calc">n = 4: ${f4(M.riemann(E.rect.f, 0, 2, 0, 3, 4))}\nn = 16: ${f4(M.riemann(E.rect.f, 0, 2, 0, 3, 16))}\nexact: ∫₀² x dx · ∫₀³ y² dy = 2 · 9 = 18</div>`],
          ['Both orders over the region between y = x² and y = √x', `<div class="calc">type I: ∫₀¹ ∫_{x²}^{√x} xy dy dx = ∫₀¹ x(x − x⁴)/2 dx = 1/12 → ${f4(M.typeI())}\ntype II: ∫₀¹ ∫_{y²}^{√y} xy dx dy → ${f4(M.typeII())}</div>`],
          ['Polar', `<div class="calc">∫₀^{2π}∫₀² e^{−r²} r dr dθ = 2π · ½(1 − e^{−4}) = ${f4(E.polar.exact)}\n8 rings: ${f4(M.polarSum(E.polar.f, 2, 8, 16))}</div>`],
          ['Cylindrical and spherical', `<div class="calc">dome: ∫₀^{2π}∫₀² (4 − r²) r dr dθ = 8π = ${f4(E.paraboloid.exact)} (numeric ${f4(M.paraboloid())})\nball, density ρ²: ∫∫∫ ρ⁴ sin φ = 128π/5 = ${f4(E.ballMass.exact)} (numeric ${f4(M.ballMass())})\ncone: (2π)(1 − cos π/4)(8/3) = ${f4(E.cone.exact)} (numeric ${f4(M.cone())})</div>`],
          ['Jacobian and centroid', `<div class="calc">u = x + y, v = x − y → x = (u + v)/2, y = (u − v)/2, ∂(x, y)/∂(u, v) = −1/2\n∬ (x² − y²) dA = ∫₁³∫₀² uv · ½ dv du = ${f4(M.jacobian())}\ncentroid of the region: A = ${f4(ce.A)}, x̄ = ${f4(ce.xbar)}, ȳ = ${f4(ce.ybar)}</div>`]
        ],
        result: '<p>Every integral becomes a product of simple one-dimensional integrals once the coordinates match the region.</p>',
        interpret: 'If an integral looks impossible, change the order or the coordinates before reaching for numerical methods.',
        tryit: ['Volume of a ball of radius 3 in spherical coordinates?', '<div class="calc">∫₀^{2π}∫₀^π∫₀³ ρ² sin φ = 2π · 2 · 9 = <span class="hl">36π</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Which coordinates?', head: ['Region', 'Coordinates', 'Element'], rows: [['Rectangle / box', 'Cartesian', 'dx dy (dz)'], ['Disk, ring, sector', 'Polar', 'r dr dθ'], ['Cylinder, paraboloid, cone about z', 'Cylindrical', 'r dz dr dθ'], ['Ball, spherical shell, cone from origin', 'Spherical', 'ρ² sin φ dρ dφ dθ'], ['Parallelogram, curved strips', 'Custom u, v', '|J| du dv']] },
        { title: 'Applications', head: ['Quantity', 'Formula'], rows: [['Area', '∬ 1 dA'], ['Volume', '∬ f dA or ∭ 1 dV'], ['Mass', '∬ δ dA'], ['Centroid', '(∬ xδ, ∬ yδ)/m'], ['Moment of inertia about z', '∬ (x² + y²)δ dA'], ['Average value', '(1/A)∬ f dA']] }
      ],
      choose: { options: ['Polar / cylindrical', 'Spherical', 'Custom Jacobian'], questions: [['Water in a cylindrical tank with a paraboloid bottom', [3, 0, 0], [1, 0, 0], 'Axis of symmetry.'], ['Mass of a planet with radial density', [0, 3, 0], [0, 1, 0], 'Ball.'], ['Region bounded by x + y = 1, x + y = 3, x − y = 0, x − y = 2', [0, 0, 3], [0, 0, 1], 'Linear substitution.']] }
    },
    I: {
      adv: [['Unified idea', 'Sum value × cell size.'], ['Coordinates simplify', 'Polar/spherical tame curved regions.'], ['Physical quantities', 'Mass, centroid, inertia.'], ['Order flexibility', 'Choose the easier order.']],
      dis: [['Limits are error-prone', 'Must sketch the region.'], ['Jacobian easy to forget', 'Missing r or ρ² sin φ.'], ['Many regions need splitting', 'Piecewise boundaries.']],
      lim: [['No closed form for many integrands', 'Numerical integration.'], ['High dimensions', 'Monte Carlo instead.'], ['Improper integrals need care', 'Convergence.']],
      apps: [['Volumes and masses in engineering', ''], ['Centroids and inertia', ''], ['Probability over regions', ''], ['Charge and heat totals', '']]
    },
    J: {
      defs: [['Double integral', `The limit of ${kw('Riemann sums')} Σ f ΔA; for f ≥ 0 the ${kw('volume')} under z = f.`], ['Jacobian', `The determinant ${kw('∂(x, y)/∂(u, v)')}, the factor by which a transformation ${kw('scales area')}.`], ['Spherical coordinates', `(ρ, φ, θ) with ${kw('dV = ρ² sin φ dρ dφ dθ')}.`]],
      two: [['Why is there an r in dA = r dr dθ?', `<p>A polar cell is approximately an ${kw('r Δθ by Δr')} rectangle.</p>`], ['When can you swap the order of integration freely?', `<p>On a ${kw('rectangle')} (with continuous f); otherwise ${kw('rewrite the limits')}.</p>`], ['Volume of a solid by a triple integral?', `<p>${kw('∭_E 1 dV')}.</p>`]],
      five: [['Evaluate ∬_D xy dA where D lies between y = x² and y = √x, in both orders.', '<p>∫₀¹∫_{x²}^{√x} xy dy dx = ∫₀¹ (x² − x⁵)/2 dx = 1/12; ∫₀¹∫_{y²}^{√y} xy dx dy = 1/12.</p>'], ['Find the mass of a ball of radius 2 with density equal to the square of the distance from the centre.', '<p>∫₀^{2π}∫₀^π∫₀² ρ²·ρ² sin φ dρ dφ dθ = 2π · 2 · 32/5 = 128π/5.</p>']],
      ten: [['Using a suitable change of variables, evaluate ∬_R (x² − y²) dA over the region bounded by x + y = 1, x + y = 3, x − y = 0 and x − y = 2, explaining the Jacobian; then find the centroid of the region between y = x² and y = √x.', '<p>u = x + y, v = x − y, |J| = 1/2, integral = ∫₁³∫₀² uv/2 = 4; centroid (9/20, 9/20).</p>']],
      numerical: [['∬ over [0, 1] × [0, 2] of 6xy dA?', '<div class="calc">6 · ½ · 2 = <span class="hl">6</span></div>'], ['Area of a disk of radius 3 in polar coordinates?', '<div class="calc">∫₀^{2π}∫₀³ r dr dθ = <span class="hl">9π</span></div>']],
      marks: '<ul class="mb-0"><li>Sketch and limits: 4.</li><li>Jacobian / coordinates: 3.</li><li>Evaluation: 3.</li></ul>',
      keywords: ['Riemann sum', 'Fubini', 'type I', 'type II', 'polar', 'cylindrical', 'spherical', 'Jacobian', 'centroid', 'mass']
    },
    K: [
      { t: 'num', q: '∬ over [0, 2] × [0, 3] of xy² dA?', a: 18, tol: 0, why: '2 · 9.' },
      { t: 'mcq', q: 'In polar coordinates dA equals…', o: ['dr dθ', 'r dr dθ', 'r² dr dθ', 'θ dr'], a: 1, why: 'Jacobian r.', no: ['Missing r.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: in spherical coordinates dV = ρ² sin φ dρ dφ dθ.', a: true, why: 'Jacobian.' },
      { t: 'fill', q: 'The area-scaling factor of a change of variables is the absolute value of the ____.', a: ['jacobian', 'jacobian determinant'], why: '|∂(x, y)/∂(u, v)|.' },
      { t: 'num', q: 'Volume under z = 4 − x² − y² above z = 0, divided by π?', a: 8, tol: 0, why: '8π.' },
      { t: 'scn', q: 'You need the mass of a cone-shaped part with its tip at the origin. Best coordinates?', o: ['Cartesian', 'Polar', 'Spherical', 'Parametric line'], a: 2, why: 'Cone φ ≤ α about the origin.', no: ['Messy limits.', '2-D only.', null, 'No.'] },
      { t: 'order', q: 'Order the set-up of a triple integral.', o: ['Sketch the solid', 'Choose coordinates', 'Write the limits from inside to outside', 'Include the Jacobian and integrate'], why: 'Procedure.' },
      { t: 'match', q: 'Match the coordinates to the volume element.', o: [['Cartesian', 'dx dy dz'], ['Cylindrical', 'r dz dr dθ'], ['Spherical', 'ρ² sin φ dρ dφ dθ'], ['u = x + y, v = x − y', '½ du dv']], why: 'Jacobians.' },
      { t: 'num', q: 'Jacobian ∂(x, y)/∂(u, v) for x = 2u, y = 3v?', a: 6, tol: 0, why: '2 · 3.' },
      { t: 'tf', q: 'True or false: reversing the order of integration over a non-rectangular region keeps the same limits.', a: false, why: 'Limits must be rewritten.' },
      { t: 'mcq', q: 'Area of the region between y = x² and y = √x?', o: ['1/2', '1/3', '1/6', '1/12'], a: 1, why: '∫₀¹ (√x − x²) dx = 2/3 − 1/3.', no: ['No.', null, 'No.', 'That is ∬ xy.'] }
    ],
    L: { scenario: 'Explain how to set up and evaluate a double or triple integral, and how to decide which coordinates to use.', model: '<p>“A double integral is the limit of <b>Riemann sums</b>: value × cell area added over the region. To evaluate it I <b>sketch the region</b> and write it as an <b>iterated integral</b> — type I with y between two curves, or type II with x between two curves; inner limits may depend on the outer variable. If the region is round I switch to <b>polar</b> coordinates with <b>dA = r dr dθ</b>; for solids I use <b>cylindrical</b> (r dz dr dθ) or <b>spherical</b> (ρ² sin φ dρ dφ dθ). For other shapes I choose u, v that make the region a rectangle and multiply by the <b>Jacobian</b> |∂(x, y)/∂(u, v)|. Integrals of 1, of a density, and of x·density give area, mass and moments for the <b>centroid</b>.”</p>', checklist: ['Riemann sums', 'Sketch and limits', 'Type I / II', 'Polar r', 'Cylindrical / spherical', 'Jacobian', 'Applications'] },
    M: {
      myths: [['dA in polar is dr dθ.', 'It is r dr dθ.', ''], ['Order never matters.', 'Limits must be rewritten for non-rectangular regions.', ''], ['φ in spherical goes from 0 to 2π.', '0 to π; θ goes to 2π.', ''], ['The Jacobian can be negative in dA.', 'Use its absolute value.', ''], ['Centroid = centre of the bounding box.', 'Computed from moments.', '']],
      sheet: { def: 'Integrals over areas and volumes.', flow: 'sketch → coordinates → limits → Jacobian → integrate inside out', points: ['Type I: ∫∫_{g₁}^{g₂} dy dx.', 'Polar: r dr dθ.', 'Cylindrical: r dz dr dθ.', 'Spherical: ρ² sin φ dρ dφ dθ.', '|∂(x, y)/∂(u, v)| du dv.'], keywords: ['Fubini', 'polar', 'spherical', 'Jacobian', 'centroid'], formula: 'dV = ρ² sin φ dρ dφ dθ' }
    }
  });
})();
