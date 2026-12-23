/* VisualCS content — surface integrals and the big theorems: parametric surfaces, surface area, flux ∬F·n dS, divergence and curl, Stokes’ theorem and the divergence (Gauss) theorem, verified numerically (sections A–M). Simulation: js/viz/surface-integrals.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const K = VCS.calc, PI = Math.PI;
  const SURF = {
    parab: { name: 'paraboloid z = x² + y², z ≤ 1', r: (r, t) => [r * Math.cos(t), r * Math.sin(t), r * r], u: [0, 1], v: [0, 2 * PI] },
    sphere: a => ({ name: `sphere radius ${a}`, r: (p, t) => [a * Math.sin(p) * Math.cos(t), a * Math.sin(p) * Math.sin(t), a * Math.cos(p)], u: [0, PI], v: [0, 2 * PI] }),
    hemi: { name: 'upper unit hemisphere', r: (p, t) => [Math.sin(p) * Math.cos(t), Math.sin(p) * Math.sin(t), Math.cos(p)], u: [0, PI / 2], v: [0, 2 * PI] },
    cap: { name: 'cap z = 1 − r²', r: (r, t) => [r * Math.cos(t), r * Math.sin(t), 1 - r * r], u: [0, 1], v: [0, 2 * PI] }
  };
  const area = S => K.surface(S.r, S.u[0], S.u[1], S.v[0], S.v[1], (p, n) => K.norm(n), 60);
  /** Flux ∬ F·(rᵤ × rᵥ) du dv (orientation from the parametrisation). */
  const flux = (S, F) => K.surface(S.r, S.u[0], S.u[1], S.v[0], S.v[1], (p, n) => K.dot(F(...p), n), 60);
  /** Mesh approximation of area: sum of |rᵤ × rᵥ| Δu Δv at cell centres. */
  function meshArea(S, n) { const du = (S.u[1] - S.u[0]) / n, dv = (S.v[1] - S.v[0]) / n; let A = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const u = S.u[0] + (i + 0.5) * du, v = S.v[0] + (j + 0.5) * dv, eu = S.r(u + du / 2, v).map((x, k) => x - S.r(u - du / 2, v)[k]), ev = S.r(u, v + dv / 2).map((x, k) => x - S.r(u, v - dv / 2)[k]); A += K.norm(K.cross(eu, ev)); } return A; }
  const div = (F, p, h = 1e-5) => [0, 1, 2].reduce((s, k) => s + (F(...p.map((v, j) => (j === k ? v + h : v)))[k] - F(...p.map((v, j) => (j === k ? v - h : v)))[k]) / (2 * h), 0);
  function curl(F, p, h = 1e-5) { const d = (i, j) => (F(...p.map((v, k) => (k === j ? v + h : v)))[i] - F(...p.map((v, k) => (k === j ? v - h : v)))[i]) / (2 * h); return [d(2, 1) - d(1, 2), d(0, 2) - d(2, 0), d(1, 0) - d(0, 1)]; }
  const Fradial = (x, y, z) => [x, y, z], Fsq = (x, y, z) => [x * x, y * y, z * z], Frot = (x, y, z) => [-y, x, z];
  /** Divergence theorem on the unit cube for F = (x², y², z²): outward flux through each face. */
  function cubeFaces(F = Fsq) {
    const faces = [['x = 1', (u, v) => F(1, u, v)[0]], ['x = 0', (u, v) => -F(0, u, v)[0]], ['y = 1', (u, v) => F(u, 1, v)[1]], ['y = 0', (u, v) => -F(u, 0, v)[1]], ['z = 1', (u, v) => F(u, v, 1)[2]], ['z = 0', (u, v) => -F(u, v, 0)[2]]];
    const per = faces.map(([n, g]) => [n, K.simpson2(g, 0, 1, () => 0, () => 1, 20)]), vol = K.simpson3((x, y, z) => div(F, [x, y, z]), 0, 1, () => 0, () => 1, () => 0, () => 1, 12);
    return { per, total: per.reduce((s, f) => s + f[1], 0), vol };
  }
  /** Stokes: ∮ around the unit circle vs ∬ curl F·n over the hemisphere and over the cap. */
  function stokes(F = Frot) { const line = K.lineIntegral(F, t => [Math.cos(t), Math.sin(t), 0], 0, 2 * PI, 400); return { line, hemi: flux(SURF.hemi, (x, y, z) => curl(F, [x, y, z])), cap: flux(SURF.cap, (x, y, z) => curl(F, [x, y, z])) }; }
  VCS.surf = { SURF, area, flux, meshArea, div, curl, Fradial, Fsq, Frot, cubeFaces, stokes };

  const f4 = v => (+v.toFixed(4)).toString();
  VCS.defineTopic('surface-integrals', {
    tagline: 'Measure what flows <b>through</b> a surface. Parametrise the surface, use <b>rᵤ × rᵥ</b> for area and direction, and integrate a field’s normal component to get <b>flux</b>. Then two great theorems: <b>Stokes</b> — circulation around an edge equals the curl through any surface it bounds — and <b>Gauss</b> — flux out of a closed surface equals the divergence inside.',
    A: {
      what: 'A parametric surface is r(u, v) = ⟨x(u, v), y(u, v), z(u, v)⟩ over a parameter region D (a graph z = g(x, y), a sphere in spherical angles, a cylinder, a paraboloid in polar form). The tangent vectors rᵤ and rᵥ span the tangent plane; their cross product rᵤ × rᵥ is normal to the surface and its length is the area-scaling factor, so surface area = ∬_D |rᵤ × rᵥ| du dv (for a graph, ∬ √(1 + gₓ² + g_y²) dA). The surface integral of a scalar function is ∬_S f dS = ∬_D f(r(u, v))|rᵤ × rᵥ| du dv (mass of a shell, average temperature). For an oriented surface with unit normal n, the flux of F is ∬_S F·n dS = ∬_D F(r(u, v))·(rᵤ × rᵥ) du dv — the rate at which a fluid with velocity F crosses the surface; closed surfaces are oriented outward. Two derivatives of a vector field matter: the divergence ∇·F = Pₓ + Q_y + R_z (net outflow per unit volume — sources and sinks) and the curl ∇ × F (circulation per unit area and its axis). Stokes’ theorem: for an oriented surface S with boundary curve C oriented by the right-hand rule, ∮_C F·dr = ∬_S (∇ × F)·n dS; any two surfaces with the same boundary give the same flux of the curl, and Green’s theorem is the flat case. The divergence theorem (Gauss): for a solid E with closed outward-oriented boundary S, ∯_S F·n dS = ∭_E ∇·F dV. Together with the fundamental theorem of calculus and the fundamental theorem for line integrals, they all say the same thing: an integral of a derivative over a region equals an integral of the function over its boundary. Consequences: div(curl F) = 0, curl(∇f) = 0, Gauss’s law in electrostatics, conservation of mass (continuity equation), Ampère’s and Faraday’s laws in integral form.',
      why: 'Flux and the two theorems are the language of physics and engineering: electric and magnetic flux (Maxwell’s equations), fluid flow through pipes and membranes, heat flow, and conservation laws in computational fluid dynamics (finite-volume methods are the divergence theorem applied cell by cell).',
      problem: 'Compute areas of curved surfaces and the flow of a field through them, and swap hard surface or volume integrals for easier ones.',
      where: 'Electromagnetism (Gauss’s law, Faraday’s law), fluid mechanics (mass flow, vorticity), heat transfer, CFD finite-volume schemes, aerodynamics (circulation and lift), surface coatings and shell masses.',
      happens: 'Parametrise S → rᵤ × rᵥ (check orientation) → area or flux integral over D; or compute ∇·F and integrate over the solid (Gauss) / compute ∇ × F and pick the simplest surface with the same boundary (Stokes).',
      model: '<b>Rain through a net:</b> the flux is how much rain passes through a net per second — it depends on the rain’s speed, the net’s area and how the net is tilted (the normal). For a closed tent, the rain leaving through the walls must have been created inside (divergence). Stokes is the swirl of wind along the rim of a butterfly net — it equals the total swirl caught by the net, whatever shape of net hangs from that rim.',
      outcomes: ['Parametrise surfaces and compute rᵤ × rᵥ.', 'Compute surface areas and scalar surface integrals.', 'Compute flux with the correct orientation.', 'Compute divergence and curl and interpret them.', 'Apply and verify Stokes’ theorem.', 'Apply and verify the divergence theorem.']
    },
    B: {
      title: 'Nets, tents and a satellite dish',
      story: 'A satellite dish shaped like z = x² + y² up to height 1 needs coating: in polar parameters its area is π(5√5 − 1)/6 ≈ 5.330 m², and a 20 × 20 mesh of small parallelograms already gives 5.307. A point source of fluid, F = (x, y, z), pushes outward everywhere; through a sphere of radius 2 the flux is 32π — and the divergence theorem gets it without touching the sphere: ∇·F = 3, times the ball’s volume 32π/3. For F = (x², y², z²) on the unit cube, the three faces at x, y, z = 1 each pass 1 and the faces at 0 pass nothing: total 3, the same as ∭ (2x + 2y + 2z) dV. Finally, the swirling field F = (−y, x, z) circulates 2π around the unit circle; its curl (0, 0, 2) carries exactly 2π through the upper hemisphere — and also through the cap z = 1 − r², or any other surface with that rim.',
      life: [['🌧️', 'Rain through a net', 'Flux.'], ['⛺', 'Air leaving a tent', 'Divergence theorem.'], ['🦋', 'Swirl around a net’s rim', 'Stokes’ theorem.'], ['📡', 'Coating a dish', 'Surface area.'], ['⚡', 'Charge inside a closed surface', 'Gauss’s law.']],
      tech: [['rᵤ × rᵥ', 'Normal and area element', ''], ['∬ F·n dS', 'Flux', ''], ['∇·F', 'Divergence', ''], ['∇ × F', 'Curl', ''], ['∮ = ∬, ∯ = ∭', 'Stokes, Gauss', '']],
      map: [['Rain speed', 'F', ''], ['Net tilt', 'Normal n', ''], ['Rain created inside a tent', 'Divergence', ''], ['Rim swirl', 'Circulation', ''], ['Shape of the net', 'Any surface with that boundary', '']],
      reality: 'CFD codes conserve mass and momentum by balancing fluxes through cell faces (divergence theorem); electromagnetic solvers use the integral forms of Maxwell’s equations.'
    },
    C: {
      intro: 'All the big theorems: the integral of a derivative inside equals the integral on the boundary.',
      math: `<div class="formula">dS = |rᵤ × rᵥ| du dv &nbsp;&nbsp; flux = ∬ F·(rᵤ × rᵥ) du dv &nbsp;&nbsp; ∇·F = Pₓ + Q_y + R_z &nbsp;&nbsp; ∇ × F = (R_y − Q_z, P_z − Rₓ, Qₓ − P_y)</div>
        <div class="formula" style="font-size:1rem">Stokes: ∮_C F·dr = ∬_S (∇ × F)·n dS &nbsp;&nbsp; Gauss: ∯_S F·n dS = ∭_E ∇·F dV</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The family of fundamental theorems', desc: 'The fundamental theorem of calculus, the gradient theorem, Green’s theorem, Stokes’ theorem and the divergence theorem all equate an integral of a derivative over a region with an integral over its boundary.',
        nodes: [['ftc', 10, 70, 170, 60, 'FTC', '∫ f′ = f(b) − f(a)', 'slate'], ['gr', 210, 70, 180, 60, 'Gradient theorem', '∫ ∇φ·dr = φ(B) − φ(A)', 'blue'], ['gn', 420, 70, 170, 60, 'Green', '∮ = ∬ (Qx − Py)', 'purple'], ['st', 620, 10, 210, 56, 'Stokes', '∮ F·dr = ∬ curl F·n', 'amber'], ['dv', 620, 140, 210, 56, 'Divergence', '∯ F·n = ∭ div F', 'green'], ['ph', 870, 70, 210, 60, 'Physics', 'Gauss, Faraday, continuity', 'red']],
        edges: [['ftc', 'gr', '1-D'], ['gr', 'gn', '2-D'], ['gn', 'st', 'curved'], ['gn', 'dv', 'flux form'], ['st', 'ph', ''], ['dv', 'ph', '']]
      },
      legend: [['blue', 'Curves'], ['purple', 'Plane'], ['amber', 'Surfaces'], ['green', 'Solids'], ['red', 'Applications']]
    },
    D: {
      intro: 'See a parametric dish with its tangent vectors and normal, approximate its area with a mesh, watch outward flux through a sphere, check the divergence theorem face by face on a cube, and confirm Stokes’ theorem on two different surfaces with the same rim.',
      whatif: 'Change the mesh resolution: the sum of parallelogram areas converges to the exact surface area.',
      reality: 'Areas and fluxes are integrated numerically from the parametrisations and match the exact values (5.3304, 32π, 3, 2π).'
    },
    E: [
      ['Parametric surface', 'r(u, v), rᵤ, rᵥ, rᵤ × rᵥ.', 'Describe curved surfaces.', 'Tangent plane and normal', 'Surface', 'Normal field', 'Measure area.'],
      ['Surface area', '∬ |rᵤ × rᵥ| du dv.', 'Size of curved surfaces.', 'Area element dS', 'Parametrisation', 'Area', 'Add a field.'],
      ['Flux', '∬ F·(rᵤ × rᵥ) du dv.', 'Flow through a surface.', 'Orientation', 'F, surface', 'Flux', 'Closed surfaces.'],
      ['Divergence theorem', '∯ F·n dS = ∭ ∇·F dV.', 'Flux from sources inside.', 'Outward normal', 'Solid', 'Equal values', 'Circulation.'],
      ['Stokes’ theorem', '∮ F·dr = ∬ (∇ × F)·n dS.', 'Circulation from curl.', 'Right-hand rule', 'Surface + rim', 'Equal values', 'Big picture.'],
      ['One theorem, many forms', 'FTC → Green → Stokes / Gauss.', 'Unifies vector calculus.', 'Boundary ↔ derivative', '—', 'Physical laws', 'Done.']
    ],
    F: [
      { term: 'Parametric surface', alias: ['parametric surface', 'parametrization of surface', 'ru x rv', 'normal vector', 'tangent plane'], def: 'r(u, v) over a parameter region; rᵤ × rᵥ is a normal vector.', purpose: 'Describe and integrate over curved surfaces.', how: 'Graphs: (x, y, g(x, y)); spheres: spherical angles; paraboloids: polar.', example: 'Dish (r cos θ, r sin θ, r²).', related: 'Space curves', deep: '<p>Swapping u and v reverses the normal’s direction.</p>' },
      { term: 'Surface area', alias: ['surface area', 'area element', 'ds', 'dS'], def: '∬_D |rᵤ × rᵥ| du dv; for z = g(x, y): ∬ √(1 + gₓ² + g_y²) dA.', purpose: 'Area of curved surfaces.', how: 'Integrate the area-scaling factor.', example: 'Dish: π(5√5 − 1)/6.', related: 'Jacobian', deep: '<p>Sphere of radius a: |rᵤ × rᵥ| = a² sin φ, area 4πa².</p>' },
      { term: 'Flux', alias: ['flux', 'flux integral', 'surface integral of vector field', 'orientation of surface'], def: '∬_S F·n dS = ∬_D F(r)·(rᵤ × rᵥ) du dv.', purpose: 'Rate of flow through a surface.', how: 'Choose the normal direction (outward for closed surfaces).', example: '(x, y, z) through sphere radius 2: 32π.', related: 'Divergence theorem', deep: '<p>Möbius strips have no consistent orientation, so flux is undefined.</p>' },
      { term: 'Divergence', alias: ['divergence', 'div', 'source', 'sink', 'nabla dot'], def: '∇·F = Pₓ + Q_y + R_z.', purpose: 'Net outflow per unit volume.', how: 'Sum of partial derivatives.', example: '(x, y, z): 3; (x², y², z²): 2x + 2y + 2z.', related: 'Continuity equation', deep: '<p>Incompressible flows have ∇·F = 0; div(curl F) = 0 always.</p>' },
      { term: 'Curl', alias: ['curl', 'nabla cross', 'vorticity', 'irrotational'], def: '∇ × F = (R_y − Q_z, P_z − Rₓ, Qₓ − P_y).', purpose: 'Circulation per unit area and its axis.', how: 'Determinant with i, j, k.', example: '(−y, x, z): (0, 0, 2).', related: 'Stokes', deep: '<p>Irrotational (curl F = 0) on a simply connected region ⇔ conservative.</p>' },
      { term: 'Stokes’ theorem', alias: ['stokes', "stokes' theorem", 'stokes theorem'], def: '∮_C F·dr = ∬_S (∇ × F)·n dS with C oriented by the right-hand rule.', purpose: 'Circulation ↔ curl flux.', how: 'Pick the simplest surface spanning C.', example: 'Hemisphere and cap both give 2π.', related: 'Green', deep: '<p>Faraday’s law: EMF around a loop = −d/dt of magnetic flux through any surface it bounds.</p>' },
      { term: 'Divergence (Gauss) theorem', alias: ['divergence theorem', 'gauss theorem', "gauss's theorem", 'ostrogradsky'], def: '∯_S F·n dS = ∭_E ∇·F dV for outward-oriented closed S.', purpose: 'Flux ↔ sources inside.', how: 'Integrate the divergence over the solid.', example: 'Cube, (x², y², z²): 3 = 3.', related: 'Gauss’s law', deep: '<p>Gauss’s law: electric flux out of a closed surface = enclosed charge / ε₀.</p>' }
    ],
    G: function () {
      const S = VCS.surf, A = S.area(S.SURF.parab), sph = S.SURF.sphere(2), fl = S.flux(sph, S.Fradial), cu = S.cubeFaces(), st = S.stokes();
      return {
        intro: 'Dish z = x² + y², z ≤ 1; sphere of radius 2; unit cube; unit circle with the upper hemisphere and the cap z = 1 − r².',
        steps: [
          ['Area of the dish', `<div class="calc">r(r, θ) = (r cos θ, r sin θ, r²); rᵣ × r_θ = (−2r² cos θ, −2r² sin θ, r); |…| = r√(1 + 4r²)\nA = ∫₀^{2π}∫₀¹ r√(1 + 4r²) dr dθ = π(5√5 − 1)/6 = ${f4(PI * (5 * Math.sqrt(5) - 1) / 6)} (numeric ${f4(A)})</div>`],
          ['Flux of (x, y, z) out of the sphere', `<div class="calc">on the sphere F·n = |r| = 2, area 16π → flux 32π = ${f4(32 * PI)} (numeric ${f4(fl)})\ndivergence theorem: ∇·F = 3, ∭ 3 dV = 3 · 32π/3 = 32π</div>`],
          ['Divergence theorem on the cube, F = (x², y², z²)', `<div class="calc">${cu.per.map(([n, v]) => `${n}: ${f4(v)}`).join('   ')}\ntotal ${f4(cu.total)} = ∭ (2x + 2y + 2z) dV = ${f4(cu.vol)}</div>`],
          ['Stokes, F = (−y, x, z)', `<div class="calc">∇ × F = (0, 0, 2)\n∮ around the unit circle = ${f4(st.line)}\n∬ over the hemisphere = ${f4(st.hemi)};  over the cap z = 1 − r² = ${f4(st.cap)}</div>`]
        ],
        result: '<p>Flux 32π, cube total 3 and circulation 2π each come out the same whether computed on the boundary or from the derivative inside.</p>',
        interpret: 'For Stokes, choose the flattest surface spanning the curve; for Gauss, integrate the divergence instead of six face integrals.',
        tryit: ['Flux of F = (x, 0, 0) out of a ball of radius 1?', '<div class="calc">∇·F = 1 → volume <span class="hl">4π/3</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Common parametrisations and area elements', head: ['Surface', 'r(u, v)', '|rᵤ × rᵥ|'], rows: [['Graph z = g(x, y)', '(x, y, g)', '√(1 + gₓ² + g_y²)'], ['Sphere radius a', '(a sin φ cos θ, a sin φ sin θ, a cos φ)', 'a² sin φ'], ['Cylinder radius a', '(a cos θ, a sin θ, z)', 'a'], ['Paraboloid z = r²', '(r cos θ, r sin θ, r²)', 'r√(1 + 4r²)'], ['Plane region', '(x, y, c)', '1']] },
        { title: 'Which theorem?', head: ['You have', 'Use', 'Gives'], rows: [['Closed curve in a plane', 'Green', '∬ (Qx − Py) dA'], ['Closed curve in space', 'Stokes', '∬ curl F·n dS on any spanning surface'], ['Closed surface', 'Divergence', '∭ div F dV'], ['Open surface, field = curl G', 'Stokes backwards', '∮ G·dr on the rim']] }
      ],
      choose: { options: ['Divergence theorem', 'Stokes’ theorem', 'Direct parametrisation'], questions: [['Flux out of a cube of a field with simple divergence', [3, 0, 1], [1, 0, 0], 'Closed surface.'], ['Circulation around a tilted ellipse in space', [0, 3, 1], [0, 1, 0], 'Pick a flat spanning disk.'], ['Flux through one open hemisphere of a general field', [0, 1, 3], [0, 0, 1], 'Not closed, not a curl.']] }
    },
    I: {
      adv: [['Swap hard integrals for easy ones', 'Boundary ↔ interior.'], ['Physical laws', 'Integral forms of Maxwell and conservation.'], ['Surface independence (Stokes)', 'Choose a convenient surface.'], ['Numerical schemes', 'Finite volumes.']],
      dis: [['Orientation mistakes', 'Signs flip.'], ['Parametrisation algebra', 'Cross products are tedious.'], ['Need smoothness', 'Singularities inside break Gauss.']],
      lim: [['Closed surfaces only for Gauss', 'Close and subtract.'], ['Orientable surfaces only', 'No Möbius strips.'], ['Regularity conditions', 'Piecewise-smooth boundaries.']],
      apps: [['Gauss’s and Faraday’s laws', ''], ['Fluid mass and vorticity', ''], ['Heat flux', ''], ['Coating and shell mass', '']]
    },
    J: {
      defs: [['Flux', `${kw('∬_S F·n dS')}, the rate at which F crosses the oriented surface S.`], ['Stokes’ theorem', `${kw('∮_C F·dr = ∬_S (∇ × F)·n dS')} for a surface S with boundary C.`], ['Divergence theorem', `${kw('∯_S F·n dS = ∭_E ∇·F dV')} for a solid E with outward boundary S.`]],
      two: [['What does a positive divergence mean physically?', `<p>A ${kw('source')}: more flows out than in.</p>`], ['Why can Stokes’ theorem use any surface with the same boundary?', `<p>The ${kw('flux of a curl')} depends only on the boundary circulation.</p>`], ['Area element on a sphere of radius a?', `<p>${kw('a² sin φ dφ dθ')}.</p>`]],
      five: [['Find the surface area of z = x² + y² for z ≤ 1.', '<p>|rᵣ × r_θ| = r√(1 + 4r²); ∫₀^{2π}∫₀¹ r√(1 + 4r²) dr dθ = π(5√5 − 1)/6 ≈ 5.330.</p>'], ['Verify the divergence theorem for F = (x, y, z) on the ball of radius 2.', '<p>Surface: F·n = 2, area 16π → 32π. Volume: ∇·F = 3, 3 · 32π/3 = 32π.</p>']],
      ten: [['State Stokes’ and the divergence theorems, verify Stokes for F = (−y, x, z) on the upper unit hemisphere and the divergence theorem for F = (x², y², z²) on the unit cube, and explain the physical meaning of curl and divergence.', '<p>∮ = 2π = ∬ (0, 0, 2)·n dS; faces 1, 0, 1, 0, 1, 0 → 3 = ∭ 2(x + y + z) dV; curl = local rotation, div = local source strength.</p>']],
      numerical: [['div of (xy, yz, zx) at (1, 2, 3)?', '<div class="calc">y + z + x = <span class="hl">6</span></div>'], ['Area of a sphere of radius 3, divided by π?', '<div class="calc"><span class="hl">36</span></div>']],
      marks: '<ul class="mb-0"><li>Parametrisation / normal: 3.</li><li>Integral set-up: 4.</li><li>Theorem verification: 3.</li></ul>',
      keywords: ['parametric surface', 'normal', 'surface area', 'flux', 'orientation', 'divergence', 'curl', 'Stokes', 'divergence theorem', 'Gauss']
    },
    K: [
      { t: 'num', q: 'Surface area of the dish z = x² + y², z ≤ 1 (2 d.p.)?', a: 5.33, tol: 0.01, why: 'π(5√5 − 1)/6.' },
      { t: 'mcq', q: 'The divergence of F = (x², y², z²) is…', o: ['(2x, 2y, 2z)', '2x + 2y + 2z', '0', 'x² + y² + z²'], a: 1, why: 'Sum of ∂P/∂x, ∂Q/∂y, ∂R/∂z.', no: ['That is a vector.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: Stokes’ theorem gives the same answer for any surface with the same boundary curve.', a: true, why: 'Surface independence.' },
      { t: 'fill', q: 'The divergence theorem equates the outward flux through a closed surface with the triple integral of the ____.', a: ['divergence', 'div f', 'div'], why: 'Gauss.' },
      { t: 'num', q: 'Flux of F = (x, y, z) out of a sphere of radius 1, divided by π?', a: 4, tol: 0, why: '3 × 4π/3.' },
      { t: 'scn', q: 'You need ∮ F·dr around a complicated closed curve on a hemisphere’s rim. F has a simple curl. Best approach?', o: ['Parametrise the curve', 'Stokes with the flat disk spanning the rim', 'Divergence theorem', 'Green’s theorem in space'], a: 1, why: 'Easiest spanning surface.', no: ['Harder.', null, 'Needs a closed surface.', 'Green is planar.'] },
      { t: 'order', q: 'Order computing a flux directly.', o: ['Parametrise the surface r(u, v)', 'Compute rᵤ × rᵥ and check its direction', 'Substitute F(r(u, v))·(rᵤ × rᵥ)', 'Integrate over the parameter region'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['∇·F', 'Source strength'], ['∇ × F', 'Rotation'], ['|rᵤ × rᵥ|', 'Area scaling'], ['∯ F·n dS', 'Net outflow']], why: 'Meanings.' },
      { t: 'num', q: 'Curl of F = (−y, x, 0), z-component?', a: 2, tol: 0, why: 'Qx − Py = 1 + 1.' },
      { t: 'tf', q: 'True or false: div(curl F) = 0 for every smooth F.', a: true, why: 'Mixed partials cancel.' },
      { t: 'mcq', q: 'Area element of a sphere of radius a in spherical angles?', o: ['a dφ dθ', 'a² sin φ dφ dθ', 'sin φ dφ dθ', 'a² dφ dθ'], a: 1, why: '|r_φ × r_θ|.', no: ['No.', null, 'Unit sphere only.', 'Missing sin φ.'] }
    ],
    L: { scenario: 'Explain flux and the divergence and Stokes theorems.', model: '<p>“A surface is <b>parametrised</b> by r(u, v); <b>rᵤ × rᵥ</b> is a normal whose length scales area, so the <b>area</b> is ∬|rᵤ × rᵥ| du dv and the <b>flux</b> of F is ∬ F·(rᵤ × rᵥ) du dv — how much of the field passes through, with a chosen <b>orientation</b>. The <b>divergence</b> ∇·F measures sources, and the <b>divergence theorem</b> says the outward flux through a closed surface equals ∭ ∇·F dV. The <b>curl</b> measures rotation, and <b>Stokes’ theorem</b> says the circulation ∮F·dr around a curve equals the flux of the curl through <b>any</b> surface it bounds. Both, like Green’s theorem and the FTC, equate a derivative integrated inside with the function on the boundary.”</p>', checklist: ['Parametrisation and normal', 'Area', 'Flux and orientation', 'Divergence', 'Divergence theorem', 'Curl', 'Stokes and surface independence'] },
    M: {
      myths: [['Flux is the same as surface area.', 'It weights area by F·n.', ''], ['Orientation does not matter.', 'Reversing the normal flips the flux sign.', ''], ['Stokes needs the surface to be flat.', 'Any surface with that boundary works.', ''], ['The divergence theorem works for open surfaces.', 'Only closed ones.', ''], ['Zero divergence means zero flow.', 'It means no net sources — flow can still pass through.', '']],
      sheet: { def: 'Integrals over surfaces and the big theorems.', flow: 'r(u, v) → rᵤ × rᵥ → area / flux; Gauss: ∯ = ∭ div; Stokes: ∮ = ∬ curl', points: ['dS = |rᵤ × rᵥ| du dv.', 'Flux = ∬ F·(rᵤ × rᵥ) du dv.', 'div F = Pₓ + Q_y + R_z.', 'curl F = (R_y − Q_z, P_z − Rₓ, Qₓ − P_y).', 'Closed surfaces: outward normal.'], keywords: ['flux', 'divergence', 'curl', 'Stokes', 'Gauss'], formula: '∯ F·n dS = ∭ ∇·F dV' }
    }
  });
})();
