/* VisualCS content — calculus of vector-valued functions: parametric space curves, velocity and acceleration, arc length and arc-length parametrisation, the unit tangent, normal and binormal (TNB frame), curvature, the osculating circle and torsion (sections A–M). Simulation: js/viz/space-curves.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const K = VCS.calc;
  const CURVES = {
    helix: { name: 'helix (3 cos t, 3 sin t, 4t)', r: t => [3 * Math.cos(t), 3 * Math.sin(t), 4 * t] },
    cubic: { name: 'twisted cubic (t, t², t³)', r: t => [t, t * t, t * t * t] },
    exam: { name: 'r(t) = (t + 1, 2t, t²)', r: t => [t + 1, 2 * t, t * t] }
  };
  /** Derivatives r′, r″, r‴ by central differences. */
  function derivs(r, t, h = 1e-3) { const a = r(t - 2 * h), b = r(t - h), c = r(t), d = r(t + h), e = r(t + 2 * h); return { r: c, d1: c.map((_, k) => (d[k] - b[k]) / (2 * h)), d2: c.map((_, k) => (d[k] - 2 * c[k] + b[k]) / (h * h)), d3: c.map((_, k) => (e[k] - 2 * d[k] + 2 * b[k] - a[k]) / (2 * h * h * h)) }; }
  /** Frenet–Serret quantities at t: speed, T, N, B, curvature κ, torsion τ, radius of curvature. */
  function frame(r, t) {
    const { r: p, d1, d2, d3 } = derivs(r, t), sp = K.norm(d1), cr = K.cross(d1, d2), cn = K.norm(cr), T = d1.map(v => v / sp), B = cn > 1e-12 ? cr.map(v => v / cn) : [0, 0, 0], N = K.cross(B, T);
    const kappa = cn / Math.pow(sp, 3), tau = cn > 1e-12 ? K.dot(cr, d3) / (cn * cn) : 0;
    return { p, v: d1, a: d2, speed: sp, T, N, B, kappa, tau, R: kappa > 1e-12 ? 1 / kappa : Infinity };
  }
  /** Arc length ∫|r′(t)| dt and the inscribed-polygon approximation with n segments. */
  const arcLength = (r, a, b) => K.simpson(t => derivs(r, t).d1 && K.norm(derivs(r, t).d1), a, b, 400);
  function polygon(r, a, b, n) { let L = 0; for (let k = 0; k < n; k++) { const p = r(a + (b - a) * k / n), q = r(a + (b - a) * (k + 1) / n); L += K.norm(p.map((v, j) => q[j] - v)); } return L; }
  /* Plane curve y = x²: κ = 2/(1 + 4x²)^{3/2}, osculating circle centre. */
  const parab = { kappa: x => 2 / Math.pow(1 + 4 * x * x, 1.5), centre: x => { const k = 2 / Math.pow(1 + 4 * x * x, 1.5), R = 1 / k, n = [-2 * x, 1].map(v => v / Math.hypot(2 * x, 1)); return [x + R * n[0], x * x + R * n[1]]; } };
  VCS.curves = { CURVES, derivs, frame, arcLength, polygon, parab };

  const f3 = v => (+v.toFixed(4)).toString(), vec = a => `(${a.map(f3).join(', ')})`;
  VCS.defineTopic('space-curves', {
    tagline: 'A vector function r(t) traces a <b>curve</b> through space like a moving particle. Its derivative is the <b>velocity</b>, its length comes from integrating the <b>speed</b>, and three unit vectors — <b>tangent, normal and binormal</b> — ride along it, measuring how sharply it bends (<b>curvature</b>) and twists (<b>torsion</b>).',
    A: {
      what: 'A vector-valued function r(t) = ⟨x(t), y(t), z(t)⟩ assigns a position to each parameter value t; as t varies, its tip traces a space curve (a line r = r₀ + tv, a helix ⟨a cos t, a sin t, bt⟩, a twisted cubic ⟨t, t², t³⟩). Limits, continuity, derivatives and integrals are taken component by component: r′(t) = ⟨x′, y′, z′⟩ is the velocity (tangent) vector, |r′(t)| the speed and r″(t) the acceleration; differentiation rules include (u·v)′ = u′·v + u·v′ and (u × v)′ = u′ × v + u × v′, and if |r(t)| is constant then r·r′ = 0. A curve is smooth when r′ is continuous and never zero. Its arc length from a to b is L = ∫ₐᵇ |r′(t)| dt — the limit of inscribed polygon lengths — and s(t) = ∫ₐᵗ |r′(u)| du is the arc-length parameter; re-parametrising by s gives a unit-speed curve. The unit tangent is T = r′/|r′|; the principal unit normal N = T′/|T′| points towards the centre of bending; the binormal B = T × N completes a right-handed orthonormal frame (the TNB or Frenet frame). Curvature κ = |dT/ds| measures how fast the direction turns per unit length: κ = |r′ × r″|/|r′|³ (for a plane curve y = f(x), κ = |f″|/(1 + f′²)^{3/2}); a circle of radius a has κ = 1/a, a line κ = 0. The osculating circle at a point lies in the plane of T and N, has radius ρ = 1/κ (radius of curvature) and centre r + ρN. Torsion τ = (r′ × r″)·r‴/|r′ × r″|² measures how fast the curve twists out of that plane; the Frenet–Serret formulas are T′ = κN, N′ = −κT + τB, B′ = −τN (derivatives with respect to s). A helix has constant curvature a/(a² + b²) and constant torsion b/(a² + b²).',
      why: 'Curves describe trajectories of particles, vehicles and robot arms, road and railway design (transition curves limit curvature changes), computer graphics and CAD (splines), DNA and protein backbones. Speed, curvature and the TNB frame give the physics: centripetal acceleration is κ·speed², and the frame orients cameras and tools along a path.',
      problem: 'Describe motion along a curve: how fast, how far, which direction, and how sharply it bends and twists.',
      where: 'Kinematics and orbital mechanics, road and rail transition curves, roller-coaster design, CNC tool paths, camera rails in animation, molecular geometry.',
      happens: 'Write r(t) → differentiate to get velocity, speed and acceleration → integrate speed for arc length → normalise to get T → differentiate T for N and κ → B = T × N → torsion from r‴.',
      model: '<b>Driving a car along a mountain road:</b> the bonnet points along T; the steering wheel turns you towards N; your seat’s up-and-sideways axis is B. How hard you turn the wheel is the curvature; how much the road banks and climbs out of the turning plane is the torsion. The odometer reading is the arc length.',
      outcomes: ['Parametrise lines and space curves and differentiate vector functions.', 'Compute velocity, speed and acceleration.', 'Compute arc length and re-parametrise by arc length.', 'Find T, N and B at a point.', 'Compute curvature, radius of curvature and the osculating circle.', 'Compute torsion and interpret the Frenet–Serret formulas.']
    },
    B: {
      title: 'A spiral staircase',
      story: 'A handrail spirals around a column of radius 3 m, rising 4 m for every radian: r(t) = (3 cos t, 3 sin t, 4t). Its velocity (−3 sin t, 3 cos t, 4) always has length 5, so one full turn of the rail is 5 × 2π ≈ 31.4 m long — a polygon of 8 straight segments already gets 31.1 m. The unit tangent leans upwards at the same angle everywhere; the normal N always points horizontally at the column’s axis; the binormal B is tilted the other way. Because the rail bends and climbs at a constant rate, its curvature is 3/25 = 0.12 per metre (an osculating circle of radius 8.33 m — larger than the column because the rail also climbs) and its torsion 4/25 = 0.16. A flat parabolic arch y = x², by contrast, bends sharply at its top (κ = 2, radius 0.5) and almost not at all far out.',
      life: [['🌀', 'Spiral staircase handrail', 'Helix.'], ['🚗', 'Steering on a curve', 'Curvature.'], ['🎢', 'Roller-coaster banking', 'Torsion.'], ['🛣️', 'Odometer reading', 'Arc length.'], ['🎥', 'Camera following a path', 'TNB frame.']],
      tech: [['Velocity', 'r′(t)', ''], ['Arc length', '∫|r′| dt', ''], ['Unit tangent', 'T = r′/|r′|', ''], ['Curvature', '|r′ × r″|/|r′|³', ''], ['Torsion', '(r′ × r″)·r‴/|r′ × r″|²', '']],
      map: [['Bonnet direction', 'T', ''], ['Steering direction', 'N', ''], ['Seat’s up axis', 'B', ''], ['Odometer', 's', ''], ['Turning radius', '1/κ', '']],
      reality: 'Highway design uses clothoid (Euler spiral) transitions whose curvature grows linearly with arc length; CAD systems compute curvature combs along splines to check smoothness.'
    },
    C: {
      intro: 'From a parametrisation to the full geometric description of a curve.',
      math: `<div class="formula">L = ∫ₐᵇ |r′(t)| dt &nbsp;&nbsp; T = r′/|r′| &nbsp;&nbsp; N = T′/|T′| &nbsp;&nbsp; B = T × N</div>
        <div class="formula" style="font-size:1rem">κ = |r′ × r″|/|r′|³ &nbsp;&nbsp; τ = (r′ × r″)·r‴/|r′ × r″|² &nbsp;&nbsp; plane: κ = |y″|/(1 + y′²)^{3/2} &nbsp;&nbsp; ρ = 1/κ</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From r(t) to the Frenet frame', desc: 'Differentiate the position to get velocity and acceleration; integrate speed for arc length; normalise velocity for T; differentiate T for N and curvature; cross for B; the third derivative gives torsion.',
        nodes: [['r', 10, 70, 140, 60, 'r(t)', 'position', 'slate'], ['v', 190, 10, 160, 56, 'r′(t)', 'velocity, speed', 'blue'], ['a', 190, 140, 160, 56, 'r″, r‴', 'acceleration', 'blue'], ['s', 400, 10, 160, 56, 'Arc length', '∫|r′| dt', 'green'], ['T', 400, 140, 160, 56, 'T, N, B', 'Frenet frame', 'purple'], ['k', 610, 70, 180, 60, 'κ and ρ = 1/κ', 'bending', 'amber'], ['t', 840, 70, 200, 60, 'τ', 'twisting', 'red']],
        edges: [['r', 'v', 'd/dt'], ['v', 'a', 'd/dt'], ['v', 's', '∫'], ['v', 'T', 'normalise'], ['a', 'T', ''], ['T', 'k', ''], ['k', 't', 'r‴']]
      },
      legend: [['blue', 'Derivatives'], ['green', 'Length'], ['purple', 'Frame'], ['amber', 'Curvature'], ['red', 'Torsion']]
    },
    D: {
      intro: 'Watch a helix being traced, its velocity and acceleration vectors, polygons converging to its length, the TNB frame riding along it, the osculating circle rolling over a parabola, and curvature and torsion compared for a helix and a twisted cubic.',
      whatif: 'Move the t slider: on the helix every quantity stays the same (constant speed, κ and τ); on the parabola the osculating circle shrinks at the vertex and grows far away.',
      reality: 'Derivatives are computed numerically from r(t) and match the exact formulas (helix: speed 5, κ = 0.12, τ = 0.16).'
    },
    E: [
      ['Trace the curve', 'r(t) component by component.', 'Turn motion into vectors.', 'Parametrisation', 'x(t), y(t), z(t)', 'Space curve', 'Differentiate.'],
      ['Velocity and acceleration', 'r′(t), |r′|, r″(t).', 'Direction and speed of motion.', 'Componentwise derivative', 'r(t)', 'v, a', 'Measure length.'],
      ['Arc length', 'L = ∫|r′| dt.', 'Distance along the curve.', 'Limit of polygons', 'Speed', 'L, s(t)', 'Unit-speed form.'],
      ['TNB frame', 'T = r′/|r′|, N = T′/|T′|, B = T × N.', 'A frame moving with the curve.', 'Orthonormal basis', 'r′, r″', 'T, N, B', 'Bending.'],
      ['Curvature', 'κ = |r′ × r″|/|r′|³, ρ = 1/κ.', 'How sharply it turns.', 'Osculating circle', 'r′, r″', 'κ, ρ, centre', 'Twisting.'],
      ['Torsion', 'τ = (r′ × r″)·r‴/|r′ × r″|².', 'How it leaves the osculating plane.', 'Frenet–Serret', 'r′, r″, r‴', 'τ', 'Done.']
    ],
    F: [
      { term: 'Vector-valued function', alias: ['vector valued function', 'vector function', 'parametric curve', 'space curve', 'parametrisation', 'parametrization'], def: 'r(t) = ⟨x(t), y(t), z(t)⟩: a position for each t.', purpose: 'Describe curves and motion.', how: 'Limits, derivatives and integrals componentwise.', example: 'Line through (2, −1, 3) and (1, 4, −3): r(t) = ⟨2 − t, −1 + 5t, 3 − 6t⟩.', related: 'Line equation', deep: '<p>The same curve has many parametrisations; arc length is independent of the choice.</p>' },
      { term: 'Velocity, speed and acceleration', alias: ['velocity', 'speed', 'acceleration', 'derivative of vector function', 'tangent vector'], def: 'v = r′(t), speed |r′(t)|, a = r″(t).', purpose: 'Kinematics.', how: 'Differentiate each component.', example: 'Helix speed 5.', related: 'Tangential/normal acceleration', deep: '<p>a = (d|v|/dt)T + κ|v|²N: tangential and centripetal parts.</p>' },
      { term: 'Arc length', alias: ['arc length', 'arc-length parametrisation', 'arc length parameter', 'unit speed'], def: 'L = ∫ₐᵇ |r′(t)| dt; s(t) = ∫ₐᵗ |r′| du.', purpose: 'Distance along the curve; unit-speed parametrisation.', how: 'Integrate speed; invert s(t).', example: 'One helix turn: 10π ≈ 31.42.', related: 'Polygon approximation', deep: '<p>Helix by arc length: r(s) = ⟨3 cos(s/5), 3 sin(s/5), 4s/5⟩.</p>' },
      { term: 'TNB (Frenet) frame', alias: ['tnb frame', 'frenet frame', 'unit tangent', 'unit normal', 'principal normal', 'binormal'], def: 'T = r′/|r′|, N = T′/|T′|, B = T × N.', purpose: 'Local coordinate system along the curve.', how: 'Normalise and cross.', example: 'Mid-paper curve at t: T = ⟨1, 2, 2t⟩/√(5 + 4t²).', related: 'Osculating plane', deep: '<p>T and N span the osculating plane; B is its normal.</p>' },
      { term: 'Curvature', alias: ['curvature', 'kappa', 'radius of curvature', 'osculating circle'], def: 'κ = |dT/ds| = |r′ × r″|/|r′|³.', purpose: 'How sharply the curve bends.', how: 'Plane: |y″|/(1 + y′²)^{3/2}; ρ = 1/κ.', example: 'Helix 3/25; parabola vertex 2.', related: 'Centripetal acceleration', deep: '<p>The osculating circle has the same position, tangent and curvature as the curve at that point.</p>' },
      { term: 'Torsion', alias: ['torsion', 'tau', 'frenet serret', 'frenet-serret formulas'], def: 'τ = (r′ × r″)·r‴/|r′ × r″|².', purpose: 'How fast the curve leaves its osculating plane.', how: 'B′ = −τN.', example: 'Helix 4/25; plane curves 0.', related: 'Helix', deep: '<p>κ(s) and τ(s) determine a curve up to a rigid motion.</p>' },
      { term: 'Smooth curve', alias: ['smooth', 'smooth curve', 'regular curve', 'cusp'], def: 'r′ continuous and never zero.', purpose: 'T defined everywhere.', how: 'Check r′(t) ≠ 0.', example: '⟨t³, t²⟩ has a cusp at t = 0.', related: 'Parametrisation', deep: '<p>Where r′ = 0 the curve can turn sharply (cusp) even if r is differentiable.</p>' }
    ],
    G: function () {
      const V = VCS.curves, H = V.CURVES.helix.r, f = V.frame(H, 1), L = V.arcLength(H, 0, 2 * Math.PI), e = V.frame(V.CURVES.exam.r, 1), c0 = V.frame(V.CURVES.cubic.r, 0);
      return {
        intro: 'Helix r(t) = (3 cos t, 3 sin t, 4t); mid-paper curve r(t) = (t + 1, 2t, t²); twisted cubic (t, t², t³).',
        steps: [
          ['Velocity and speed (helix, t = 1)', `<div class="calc">r′(t) = (−3 sin t, 3 cos t, 4) = ${vec(f.v)}\n|r′| = √(9 sin²t + 9 cos²t + 16) = ${f3(f.speed)}\nr″(t) = (−3 cos t, −3 sin t, 0) = ${vec(f.a)}</div>`],
          ['Arc length of one turn', `<div class="calc">L = ∫₀^{2π} 5 dt = 10π = ${L.toFixed(4)}\npolygons: 4 segments ${V.polygon(H, 0, 2 * Math.PI, 4).toFixed(3)}, 8 → ${V.polygon(H, 0, 2 * Math.PI, 8).toFixed(3)}, 64 → ${V.polygon(H, 0, 2 * Math.PI, 64).toFixed(3)}</div>`],
          ['TNB frame at t = 1', `<div class="calc">T = ${vec(f.T)}\nN = ${vec(f.N)} (points at the axis)\nB = ${vec(f.B)}</div>`],
          ['Curvature and torsion', `<div class="calc">helix: κ = |r′ × r″|/|r′|³ = 15/125 = ${f3(f.kappa)}, ρ = ${f3(f.R)}, τ = ${f3(f.tau)}\ntwisted cubic at t = 0: κ = ${f3(c0.kappa)}, τ = ${f3(c0.tau)}\nparabola y = x² at x = 0: κ = ${V.parab.kappa(0)}, ρ = 0.5</div>`],
          ['Unit tangent of the mid-paper curve', `<div class="calc">r′ = (1, 2, 2t), |r′| = √(5 + 4t²)\nT = (1, 2, 2t)/√(5 + 4t²); at t = 1: ${vec(e.T)}</div>`]
        ],
        result: '<p>The helix has constant speed 5, length 10π per turn, curvature 0.12 and torsion 0.16 — the same at every point.</p>',
        interpret: 'Curvature 0.12 means the rail bends like a circle of radius 8.33 m; torsion 0.16 means it climbs out of that circle’s plane as it goes.',
        tryit: ['Circle r(t) = (2 cos t, 2 sin t, 0). Speed and curvature?', '<div class="calc">speed 2; κ = |r′ × r″|/|r′|³ = 4/8 = <span class="hl">0.5</span> = 1/radius</div>']
      };
    },
    H: {
      tables: [
        { title: 'Formulas at a glance', head: ['Quantity', 'Any parameter t', 'Arc length s'], rows: [['Unit tangent', 'r′/|r′|', 'dr/ds'], ['Curvature', '|r′ × r″|/|r′|³', '|dT/ds|'], ['Normal', 'T′/|T′|', '(dT/ds)/κ'], ['Binormal', 'T × N', 'T × N'], ['Torsion', '(r′ × r″)·r‴/|r′ × r″|²', '−(dB/ds)·N']] },
        { title: 'Curvature of common curves', head: ['Curve', 'κ', 'τ'], rows: [['Line', '0', '0'], ['Circle radius a', '1/a', '0'], ['Helix ⟨a cos t, a sin t, bt⟩', 'a/(a² + b²)', 'b/(a² + b²)'], ['Parabola y = x² at vertex', '2', '0'], ['Twisted cubic at t = 0', '2', '3']] }
      ],
      choose: { options: ['Arc length', 'Curvature', 'Torsion'], questions: [['How long is the cable along a spiral ramp?', [3, 0, 0], [1, 0, 0], 'Integrate speed.'], ['How tight is the bend for a train at this point?', [0, 3, 0], [0, 1, 0], 'κ.'], ['Does the path stay in one plane?', [0, 1, 3], [0, 0, 1], 'τ = 0 everywhere.']] }
    },
    I: {
      adv: [['Componentwise calculus', 'Reuse one-variable rules.'], ['Parameter-free geometry', 'κ, τ, L independent of parametrisation.'], ['Physical meaning', 'Speed, centripetal acceleration.'], ['Frenet frame', 'Natural local axes.']],
      dis: [['Messy algebra', 'Normalising T is tedious.'], ['Arc-length parametrisation often impossible in closed form', 'Numerical integration.'], ['Undefined at r′ = 0', 'Cusps.']],
      lim: [['N undefined where κ = 0', 'Straight segments.'], ['Numerical derivatives amplify noise', 'Measured data need smoothing.'], ['Local description', 'Global shape needs more.']],
      apps: [['Road and rail design', ''], ['Robot and CNC paths', ''], ['Orbits and trajectories', ''], ['Computer graphics', '']]
    },
    J: {
      defs: [['Arc length', `${kw('L = ∫|r′(t)| dt')}, the distance travelled along the curve.`], ['Curvature', `${kw('κ = |dT/ds|')} = |r′ × r″|/|r′|³, the rate at which the tangent direction turns.`], ['TNB frame', `Unit ${kw('tangent')}, principal ${kw('normal')} and ${kw('binormal')} vectors forming a right-handed frame.`]],
      two: [['Why is r·r′ = 0 when |r(t)| is constant?', `<p>Differentiate r·r = c: ${kw('2r·r′ = 0')}.</p>`], ['What is the curvature of a straight line?', `<p>${kw('0')} — T never changes.</p>`], ['What does τ = 0 everywhere mean?', `<p>The curve lies in a ${kw('plane')}.</p>`]],
      five: [['Find T, N, B, κ and τ for r(t) = ⟨3 cos t, 3 sin t, 4t⟩.', '<p>r′ = ⟨−3 sin t, 3 cos t, 4⟩, |r′| = 5; T = ⟨−3 sin t, 3 cos t, 4⟩/5; N = ⟨−cos t, −sin t, 0⟩; B = ⟨4 sin t, −4 cos t, 3⟩/5; κ = 3/25; τ = 4/25.</p>'], ['Find the arc length of r(t) = ⟨t, 2t, t²⟩ … set up and evaluate for 0 ≤ t ≤ 1.', '<p>|r′| = √(5 + 4t²); L = ∫₀¹ √(5 + 4t²) dt ≈ 2.5059 (numerically).</p>']],
      ten: [['For the helix, derive velocity, speed, arc length per turn, the arc-length parametrisation, the TNB frame, curvature, radius of curvature and torsion, and interpret each physically.', '<p>Speed 5, L = 10π, r(s) = ⟨3 cos(s/5), 3 sin(s/5), 4s/5⟩, frame as above, κ = 0.12, ρ = 25/3, τ = 0.16; interpretation: constant bending and climbing.</p>']],
      numerical: [['Curvature of y = x² at x = 1?', '<div class="calc">2/(1 + 4)^{3/2} = <span class="hl">0.179</span></div>'], ['Speed of r(t) = ⟨t², 2t, ln t⟩ at t = 1?', '<div class="calc">|⟨2, 2, 1⟩| = <span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>Derivatives: 3.</li><li>Frame and curvature: 5.</li><li>Interpretation: 2.</li></ul>',
      keywords: ['vector function', 'velocity', 'speed', 'arc length', 'unit tangent', 'normal', 'binormal', 'curvature', 'osculating circle', 'torsion']
    },
    K: [
      { t: 'num', q: 'Speed of r(t) = ⟨3 cos t, 3 sin t, 4t⟩?', a: 5, tol: 0, why: '√(9 + 16).' },
      { t: 'mcq', q: 'The unit tangent of r(t) = ⟨t + 1, 2t, t²⟩ is…', o: ['⟨1, 1, 2t⟩/√(2 + 4t²)', '⟨1, 2, 2t⟩/√(5 + 4t²)', '⟨1, 2, t⟩/√(5 + t²)', '⟨t, 2t, t²⟩'], a: 1, why: 'r′/|r′|.', no: ['Wrong derivative.', null, 'Wrong derivative.', 'That is r − (1, 0, 0).'] },
      { t: 'tf', q: 'True or false: a circle of radius 4 has curvature 4.', a: false, why: '1/4.' },
      { t: 'fill', q: 'Arc length is the integral of the ____ |r′(t)|.', a: ['speed'], why: 'L = ∫|r′| dt.' },
      { t: 'num', q: 'Curvature of y = x² at x = 0?', a: 2, tol: 0, why: '|y″|/(1 + y′²)^{3/2} = 2.' },
      { t: 'scn', q: 'A path lies entirely in the plane z = 2. Its torsion is…', o: ['Undefined', '0', 'Equal to its curvature', '2'], a: 1, why: 'Plane curves do not twist.', no: ['Defined where κ ≠ 0.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order the computation of the TNB frame.', o: ['Differentiate r to get r′', 'Normalise: T = r′/|r′|', 'Differentiate T and normalise: N = T′/|T′|', 'B = T × N'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['κ', 'Bending'], ['τ', 'Twisting'], ['|r′|', 'Speed'], ['∫|r′| dt', 'Arc length']], why: 'Definitions.' },
      { t: 'num', q: 'Arc length of r(t) = ⟨3 cos t, 3 sin t, 4t⟩ for 0 ≤ t ≤ 2 (2 d.p.)?', a: 10, tol: 0, why: '5 × 2.' },
      { t: 'tf', q: 'True or false: the radius of curvature is 1/κ.', a: true, why: 'Osculating circle.' },
      { t: 'mcq', q: 'Line through (2, −1, 3) and (1, 4, −3)?', o: ['r(t) = ⟨2 + 2t, −1 − 5t, 3 + 6t⟩', 'r(t) = ⟨2 + t, −1 − 5t, 3 + 6t⟩', 'r(t) = ⟨2 + 2t, −2 − 5t, 3 + 6t⟩', 'None of these'], a: 1, why: 'Direction (2 − 1, −1 − 4, 3 + 3) = (1, −5, 6) works with +t.', no: ['Direction not parallel to (1, −5, 6).', null, 'Does not pass through (2, −1, 3).', 'Option b works.'] }
    ],
    L: { scenario: 'Explain how to describe the geometry of a curve given by a vector function.', model: '<p>“The <b>velocity</b> r′(t) points along the curve and its length is the <b>speed</b>; integrating speed gives the <b>arc length</b>. Normalising velocity gives the <b>unit tangent</b> T; differentiating T and normalising gives the <b>principal normal</b> N towards the centre of bending, and <b>B = T × N</b> completes the frame. <b>Curvature</b> κ = |r′ × r″|/|r′|³ tells how sharply the curve bends — the <b>osculating circle</b> has radius 1/κ — and <b>torsion</b> τ tells how fast it twists out of the T–N plane. For a helix all of these are constant.”</p>', checklist: ['Velocity and speed', 'Arc length', 'T', 'N', 'B', 'Curvature / osculating circle', 'Torsion'] },
    M: {
      myths: [['Curvature depends on how fast you move.', 'It is geometric — same for any parametrisation.', ''], ['N is r″ normalised.', 'Only for unit-speed curves; in general N = T′/|T′|.', ''], ['A helix bends with the radius of its column.', 'ρ = (a² + b²)/a is larger.', ''], ['Torsion is the same as curvature.', 'Bending vs twisting out of the plane.', ''], ['Arc length is |r(b) − r(a)|.', 'That is the chord length.', '']],
      sheet: { def: 'Calculus of curves r(t).', flow: 'r → r′ (speed) → L = ∫|r′| → T → N → B → κ → τ', points: ['T = r′/|r′|.', 'κ = |r′ × r″|/|r′|³; ρ = 1/κ.', 'τ = (r′ × r″)·r‴/|r′ × r″|².', 'Plane: κ = |y″|/(1 + y′²)^{3/2}.', 'Helix: κ = a/(a² + b²), τ = b/(a² + b²).'], keywords: ['arc length', 'TNB', 'curvature', 'torsion', 'osculating circle'], formula: 'κ = |r′ × r″| / |r′|³' }
    }
  });
})();
