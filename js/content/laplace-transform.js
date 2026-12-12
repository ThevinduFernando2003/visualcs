/* VisualCS content — Laplace Transform & ODEs (sections A–M). Simulation: js/viz/laplace-transform.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Complex helpers ---- */
  const C = (re, im) => ({ re, im: im || 0 });
  const cadd = (a, b) => C(a.re + b.re, a.im + b.im), csub = (a, b) => C(a.re - b.re, a.im - b.im);
  const cmul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
  const near = (a, b) => Math.hypot(a.re - b.re, a.im - b.im) < 1e-7;
  /* ---- Real polynomials, coefficients low → high ---- */
  const pmul = (p, q) => { const r = Array(p.length + q.length - 1).fill(0); p.forEach((a, i) => q.forEach((b, j) => { r[i + j] += a * b; })); return r; };
  const padd = (p, q) => Array.from({ length: Math.max(p.length, q.length) }, (_, i) => (p[i] || 0) + (q[i] || 0));
  const trim = p => { const r = p.slice(); while (r.length > 1 && Math.abs(r[r.length - 1]) < 1e-12) r.pop(); return r; };
  const num = (x, d) => { const v = +x.toFixed(d == null ? 4 : d); return Object.is(v, -0) ? 0 : v; };
  function pstr(p, v) {
    v = v || 's'; const terms = [];
    for (let i = p.length - 1; i >= 0; i--) {
      const c = num(p[i]); if (!c) continue;
      const mag = Math.abs(c), co = i && mag === 1 ? '' : String(mag), pw = i === 0 ? '' : i === 1 ? v : `${v}${'⁰¹²³⁴⁵⁶⁷⁸⁹'[i] || '^' + i}`;
      terms.push((c < 0 ? '− ' : '+ ') + co + pw);
    }
    if (!terms.length) return '0';
    const s = terms.join(' '); return s.startsWith('+ ') ? s.slice(2) : '−' + s.slice(2);
  }
  /* Taylor coefficients of a real polynomial about a complex point r: q_k = Σ_j C(j,k) p_j r^(j−k) */
  function shift(p, r, m) {
    const out = [];
    for (let k = 0; k < m; k++) {
      let acc = C(0); let binom = 1;
      for (let j = k; j < p.length; j++) {
        if (j > k) binom = binom * j / (j - k);
        let pw = C(1); for (let e = 0; e < j - k; e++) pw = cmul(pw, r);
        acc = cadd(acc, cmul(C(p[j] * binom), pw));
      }
      out.push(acc);
    }
    return out;
  }
  const smul = (a, b, m) => Array.from({ length: m }, (_, k) => { let s = C(0); for (let i = 0; i <= k; i++) s = cadd(s, cmul(a[i] || C(0), b[k - i] || C(0))); return s; });
  const sinv1 = (a0, m) => { const out = [], neg = C(-1); let t = cdiv(C(1), a0); for (let k = 0; k < m; k++) { out.push(t); t = cdiv(cmul(t, neg), a0); } return out; }; // 1/(a0 + u)
  /** Partial fractions of N(s) / Π (s − r_i)^{m_i} (strictly proper, monic denominator). */
  function partial(N, poles) {
    const terms = [];
    poles.forEach((P, idx) => {
      const m = P.m; let G = shift(N, P.r, m);
      poles.forEach((Q, j) => { if (j === idx) return; const inv = sinv1(csub(P.r, Q.r), m); for (let e = 0; e < Q.m; e++) G = smul(G, inv, m); });
      for (let j = 0; j < m; j++) terms.push({ r: P.r, k: m - j, c: G[j] });
    });
    return terms;
  }
  const fact = n => (n <= 1 ? 1 : n * fact(n - 1));
  /** Inverse transform of the partial-fraction terms, as a real function and a readable string. */
  function inverse(terms) {
    const real = terms.filter(t => Math.abs(t.r.im) < 1e-9), cpx = terms.filter(t => t.r.im > 1e-9);
    const parts = [];
    const sgn = x => (x < 0 ? '−' : '') + Math.abs(num(x));
    const co = (c, rest) => (!rest ? sgn(c) : num(c) === 1 ? '' : num(c) === -1 ? '−' : sgn(c) + '·');
    const tp = k => (k === 1 ? '' : k === 2 ? 't' : `t${'⁰¹²³⁴⁵⁶⁷⁸⁹'[k - 1]}`);
    const ex = a => (Math.abs(a) < 1e-9 ? '' : `e^(${num(a) === 1 ? '' : num(a) === -1 ? '−' : sgn(a)}t)`);
    real.forEach(t => {
      if (Math.abs(t.c.re) < 1e-9) return;
      const c = t.c.re / fact(t.k - 1), rest = [tp(t.k), ex(t.r.re)].filter(Boolean).join('·');
      parts.push({ s: co(c, rest) + rest, f: x => c * Math.pow(x, t.k - 1) * Math.exp(t.r.re * x) });
    });
    cpx.forEach(t => {
      const A = 2 * t.c.re / fact(t.k - 1), B = -2 * t.c.im / fact(t.k - 1), al = t.r.re, be = t.r.im;
      if (Math.abs(A) < 1e-9 && Math.abs(B) < 1e-9) return;
      const pre = [tp(t.k), ex(al)].filter(Boolean).join('·'), cs = `cos(${num(be)}t)`, sn = `sin(${num(be)}t)`;
      let str;
      if (Math.abs(B) < 1e-9) str = co(A, 1) + [pre, cs].filter(Boolean).join('·');
      else if (Math.abs(A) < 1e-9) str = co(B, 1) + [pre, sn].filter(Boolean).join('·');
      else { const g = `${co(A, 1)}${cs} ${B < 0 ? '−' : '+'} ${co(Math.abs(B), 1)}${sn}`; str = pre ? `${pre}·(${g})` : g; }
      parts.push({ s: str, f: x => Math.pow(x, t.k - 1) * Math.exp(al * x) * (A * Math.cos(be * x) + B * Math.sin(be * x)) });
    });
    const str = parts.map((p, i) => (i === 0 ? p.s : p.s.startsWith('−') ? ' − ' + p.s.slice(1) : ' + ' + p.s)).join('') || '0';
    return { parts, str, f: x => parts.reduce((s, p) => s + p.f(x), 0) };
  }
  const K1 = k => (k === 1 ? '' : k === -1 ? '−' : String(k).replace('-', '−'));
  const FORCING = {
    none: { name: 'none (homogeneous)', F: () => ({ n: [0], d: [1], roots: [] }), f: () => 0, tex: () => '0' },
    step: { name: 'constant K (step)', F: o => ({ n: [o.K], d: [0, 1], roots: [C(0)] }), f: o => () => o.K, tex: o => `${o.K}` },
    exp: { name: 'K·e^(ct)', F: o => ({ n: [o.K], d: [-o.c, 1], roots: [C(o.c)] }), f: o => t => o.K * Math.exp(o.c * t), tex: o => `${K1(o.K)}e^(${o.c}t)` },
    sin: { name: 'K·sin(ωt)', F: o => ({ n: [o.K * o.w], d: [o.w * o.w, 0, 1], roots: [C(0, o.w), C(0, -o.w)] }), f: o => t => o.K * Math.sin(o.w * t), tex: o => `${K1(o.K)}sin(${o.w}t)` },
    cos: { name: 'K·cos(ωt)', F: o => ({ n: [0, o.K], d: [o.w * o.w, 0, 1], roots: [C(0, o.w), C(0, -o.w)] }), f: o => t => o.K * Math.cos(o.w * t), tex: o => `${K1(o.K)}cos(${o.w}t)` }
  };
  /** Solve y'' + a y' + b y = forcing, y(0) = y0, y'(0) = y1 by Laplace transform. */
  function solveODE(o) {
    const { a, b, y0, y1 } = o, Fg = FORCING[o.force].F(o);
    const P = [b, a, 1], init = [a * y0 + y1, y0];               // (s + a)y0 + y1
    const N = trim(padd(pmul(init, Fg.d), Fg.n)), Dn = trim(pmul(P, Fg.d));
    const disc = a * a - 4 * b;
    const pr = disc >= 0 ? [C((-a + Math.sqrt(disc)) / 2), C((-a - Math.sqrt(disc)) / 2)] : [C(-a / 2, Math.sqrt(-disc) / 2), C(-a / 2, -Math.sqrt(-disc) / 2)];
    const poles = [];
    pr.concat(Fg.roots).forEach(r => { const q = poles.find(p => near(p.r, r)); if (q) q.m++; else poles.push({ r, m: 1 }); });
    const terms = partial(N, poles), inv = inverse(terms);
    // RK4 check
    const g = FORCING[o.force].f(o) || (() => 0), rk = [];
    let t = 0, y = y0, v = y1; const h = 0.01;
    const acc = (tt, yy, vv) => g(tt) - a * vv - b * yy;
    for (let i = 0; i <= 1000; i++) {
      if (i % 25 === 0) rk.push([t, y]);
      const k1y = v, k1v = acc(t, y, v), k2y = v + h / 2 * k1v, k2v = acc(t + h / 2, y + h / 2 * k1y, v + h / 2 * k1v);
      const k3y = v + h / 2 * k2v, k3v = acc(t + h / 2, y + h / 2 * k2y, v + h / 2 * k2v), k4y = v + h * k3v, k4v = acc(t + h, y + h * k3y, v + h * k3v);
      y += h / 6 * (k1y + 2 * k2y + 2 * k3y + k4y); v += h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v); t += h;
    }
    const err = Math.max(...rk.map(([tt, yy]) => Math.abs(inv.f(tt) - yy) / Math.max(1, Math.abs(yy)))); // relative
    return { N, D: Dn, P, Fg, poles, terms, inv, rk, err, disc };
  }
  /* ---- Transform table used by the “area” view ---- */
  const TABLE = {
    one: { name: '1', f: () => 1, F: s => 1 / s, Fs: '1/s', s0: 0 },
    t: { name: 't', f: t => t, F: s => 1 / (s * s), Fs: '1/s²', s0: 0 },
    t2: { name: 't²', f: t => t * t, F: s => 2 / s ** 3, Fs: '2/s³', s0: 0 },
    exp: { name: 'e^(0.5t)', f: t => Math.exp(0.5 * t), F: s => 1 / (s - 0.5), Fs: '1/(s − 0.5)', s0: 0.5 },
    sin: { name: 'sin 2t', f: t => Math.sin(2 * t), F: s => 2 / (s * s + 4), Fs: '2/(s² + 4)', s0: 0 },
    cos: { name: 'cos 2t', f: t => Math.cos(2 * t), F: s => s / (s * s + 4), Fs: 's/(s² + 4)', s0: 0 },
    step: { name: 'u(t − 2)', f: t => (t >= 2 ? 1 : 0), F: s => Math.exp(-2 * s) / s, Fs: 'e^(−2s)/s', s0: 0 }
  };
  function numericLT(f, s, s0) {
    const T = Math.min(80, 40 / Math.max(s - s0, 0.05)), n = 6000, h = T / n;
    let acc = f(0) + Math.exp(-s * T) * f(T);
    for (let i = 1; i < n; i++) { const t = i * h; acc += (i % 2 ? 4 : 2) * Math.exp(-s * t) * f(t); }
    return acc * h / 3;
  }
  const presets = {
    real: { name: 'Distinct real poles', o: { a: 5, b: 6, y0: 0, y1: 0, force: 'step', K: 12, c: 1, w: 1 }, note: 'y″ + 5y′ + 6y = 12, starting at rest.' },
    osc: { name: 'Damped oscillation', o: { a: 2, b: 5, y0: 1, y1: 0, force: 'none', K: 1, c: 1, w: 1 }, note: 'y″ + 2y′ + 5y = 0, released from y = 1.' },
    rep: { name: 'Repeated pole', o: { a: 2, b: 1, y0: 0, y1: 0, force: 'exp', K: 2, c: -1, w: 1 }, note: 'y″ + 2y′ + y = 2e^(−t): the forcing matches the natural mode, giving a triple pole at −1.' },
    res: { name: 'Resonance', o: { a: 0, b: 4, y0: 0, y1: 0, force: 'cos', K: 4, c: 1, w: 2 }, note: 'y″ + 4y = 4cos 2t: driving at the natural frequency — repeated complex poles ±2i and a growing t·sin 2t.' },
    grow: { name: 'Exponential forcing', o: { a: -4, b: 8, y0: 2, y1: -2, force: 'exp', K: 1, c: 2, w: 1 }, note: 'y″ − 4y′ + 8y = e^(2t), y(0) = 2, y′(0) = −2: unstable complex poles 2 ± 2i.' }
  };
  VCS.lap = { solveODE, partial, inverse, FORCING, TABLE, numericLT, presets, pstr, C };

  VCS.defineTopic('laplace-transform', {
    tagline: 'The Laplace transform turns calculus into algebra: derivatives become multiplication by s, so a differential equation becomes an equation you can solve for Y(s) — then <b>partial fractions</b> and a table bring you back to y(t).',
    A: {
      what: 'The Laplace transform F(s) = ∫₀^∞ e^(−st) f(t) dt maps a function of time to a function of a complex variable s. Linearity, L{f′} = sF(s) − f(0), and shift theorems turn linear ODEs with initial conditions into algebraic equations. The inverse transform is usually found by partial fractions and a table of standard pairs.',
      why: 'It solves initial-value problems in one pass (initial conditions are built in), handles discontinuous and impulsive inputs (unit step, Dirac delta, periodic waves), and its poles describe stability and oscillation — the language of control and circuit analysis.',
      problem: 'Solving linear differential (and integral) equations with given initial conditions and piecewise or periodic inputs, without guessing particular solutions.',
      where: 'Circuit analysis (RLC), control systems (transfer functions), mechanical vibration, beam deflection, signal processing, probability (moment generating functions) and engineering maths exams.',
      happens: 'Transform every term of the ODE using the derivative rule and the table → collect Y(s) = N(s)/D(s) → factor D(s): its roots are the poles → split into partial fractions (distinct, repeated, complex) → invert each fraction with the table and the first shifting theorem → y(t).',
      model: '<b>A translation dictionary:</b> translate the hard sentence (calculus) into a language where it is easy (algebra), solve it there, and translate back using a phrase book (the table).',
      outcomes: ['Compute Laplace transforms from the definition and the table.', 'Apply linearity, first and second shifting theorems, and the derivative/integral rules.', 'Find inverse transforms with partial fractions (distinct, repeated and complex poles).', 'Solve second-order initial-value problems and integral equations.', 'Relate pole locations to growth, decay and oscillation.']
    },
    B: {
      title: 'Weighing a signal through tinted glass',
      story: 'Imagine looking at a signal f(t) through glass whose tint grows exponentially darker with time: e^(−st). The total light that gets through — the area under e^(−st)f(t) — is F(s). Change the tint strength s and you get a different number; the whole curve F(s) is a fingerprint of f. Rapidly growing signals need very dark glass (large s) before the area is finite, which is why transforms exist only for s beyond some value.',
      life: [['🕶️', 'Tint strength', 's.'], ['🌗', 'Light through the glass', 'e^(−st)f(t).'], ['🧮', 'Total light', 'F(s) = area.'], ['📖', 'Phrase book', 'Transform table.'], ['🧩', 'Breaking a sentence into words', 'Partial fractions.']],
      tech: [['L{1} = 1/s', 's > 0', 'Constant.'], ['L{tⁿ} = n!/sⁿ⁺¹', 'Gamma function generalises', 'Powers.'], ['L{e^(at)} = 1/(s − a)', 's > a', 'Exponentials.'], ['L{sin ωt} = ω/(s² + ω²)', '', 'Oscillation.'], ['L{f′} = sF − f(0)', '', 'Derivatives → algebra.']],
      map: [['Damped spring released from rest', 'Complex poles with negative real part', 'Decaying oscillation.'], ['Pushing a swing at its natural rhythm', 'Repeated imaginary poles', 'Resonance, t·sin ωt growth.'], ['Switching a voltage on at t = 2', 'u(t − 2), e^(−2s)', 'Second shifting theorem.']],
      reality: 'Engineers rarely invert transforms by hand for big systems; they read behaviour from pole positions (s-plane) and use software. The hand method is what makes those plots meaningful.'
    },
    C: {
      intro: 'Solving an initial-value problem by Laplace transform.',
      math: `<div class="formula">F(s) = ∫₀^∞ e^(−st) f(t) dt &nbsp;&nbsp; L{y′} = sY − y(0) &nbsp;&nbsp; L{y″} = s²Y − s·y(0) − y′(0)</div>
        <div class="formula" style="font-size:1rem">First shift: L{e^(at)f(t)} = F(s − a) &nbsp;&nbsp; Second shift: L{u(t − a)f(t − a)} = e^(−as)F(s) &nbsp;&nbsp; L{t·f(t)} = −F′(s) &nbsp;&nbsp; L{∫₀ᵗ f} = F(s)/s</div>
        <div class="formula" style="font-size:1rem">Periodic (period T): F(s) = ∫₀ᵀ e^(−st)f(t) dt / (1 − e^(−sT)) &nbsp;&nbsp; Convolution: L{f ∗ g} = F(s)G(s)</div>`,
      diagram: {
        w: 1100, h: 230, title: 'Laplace method for ODEs', desc: 'The ODE in the time domain is transformed term by term into an algebraic equation in s, which is solved for Y(s). Y(s) is split into partial fractions using its poles, each fraction is inverted with the table, and the results add to y(t).',
        nodes: [['ode', 20, 85, 160, 64, 'ODE + ICs', 'y″ + ay′ + by = f', 'slate'], ['tr', 220, 85, 160, 64, 'Transform', 'derivative rule, table', 'blue'], ['alg', 420, 85, 160, 64, 'Solve for Y(s)', 'N(s)/D(s)', 'amber'], ['pf', 620, 85, 170, 64, 'Partial fractions', 'poles, residues', 'purple'], ['inv', 830, 85, 120, 64, 'Inverse', 'table + shifts', 'green'], ['y', 980, 85, 105, 64, 'y(t)', 'solution', 'slate']],
        edges: [['ode', 'tr', 'L'], ['tr', 'alg', ''], ['alg', 'pf', ''], ['pf', 'inv', ''], ['inv', 'y', 'L⁻¹']]
      },
      legend: [['amber', 'Pure algebra — no calculus'], ['purple', 'Poles decide the shape of y(t)']]
    },
    D: {
      intro: '<b>Transform as area</b>: choose f(t) and drag s. The shaded area under e^(−st)f(t) is computed numerically and compared with the table value F(s); the right panel traces F(s). <b>Solve an ODE</b>: y″ + ay′ + by = forcing. Step through the transformed equation, Y(s), its poles, the partial fractions and the inverse, then compare y(t) with an independent numerical (RK4) solution.',
      whatif: 'In the ODE view load “Resonance”: the forcing’s poles ±2i coincide with the system’s, so they become repeated poles and the inverse contains t·sin 2t — an amplitude that grows forever. Change b to 5 and the resonance disappears. In the area view, try e^(0.5t) with s close to 0.5: the area becomes huge — the transform only exists for s > 0.5.',
      reality: 'Partial fractions here are computed from residues with complex arithmetic, so any combination of distinct, repeated and complex poles works; hand methods (cover-up, comparing coefficients) give the same numbers.'
    },
    E: [
      ['Transform the equation', 'Apply L to every term: L{y″} = s²Y − sy(0) − y′(0), L{y′} = sY − y(0), forcing from the table.', 'Initial conditions enter automatically.', 'Derivative rule', 'ODE', 'Algebraic equation in Y', 'Solve for Y.'],
      ['Solve for Y(s)', 'Collect Y terms: (s² + as + b)Y = (s + a)y(0) + y′(0) + F(s).', 'Isolate the unknown transform.', 'Algebra', 'Transformed equation', 'Y(s) = N/D', 'Factor D.'],
      ['Find the poles', 'Roots of the characteristic polynomial and of the forcing’s denominator; note multiplicities.', 'Each pole gives one kind of term.', 'Quadratic formula', 'D(s)', 'Poles', 'Partial fractions.'],
      ['Partial fractions', 'Write Y as Σ cₖ/(s − r)ᵏ: cover-up for simple poles, derivatives or coefficient matching for repeated and complex ones.', 'Reduces Y to table entries.', 'Residues', 'N, poles', 'Coefficients', 'Invert.'],
      ['Invert term by term', 'c/(s − r)ᵏ → c tᵏ⁻¹e^(rt)/(k − 1)!; complex pairs → e^(αt)(A cos βt + B sin βt).', 'Back to the time domain.', 'Table + first shift', 'Fractions', 'y(t)', 'Check.'],
      ['Check', 'Verify y(0), y′(0) and substitute back (or compare with a numerical solution).', 'Catches algebra slips.', 'Student', 'y(t)', 'Confirmed solution', 'Interpret poles.']
    ],
    F: [
      { term: 'Laplace transform', alias: ['laplace', 'f(s)', 'transform', 'region of convergence'], def: 'F(s) = ∫₀^∞ e^(−st) f(t) dt, defined for s beyond the growth rate of f.', purpose: 'Turn ODEs into algebra.', how: 'Integrate, or use the table and properties.', example: 'L{e^(3t)} = 1/(s − 3), s > 3.', related: 'Inverse transform', deep: '<p>Exists for piecewise-continuous functions of exponential order.</p>' },
      { term: 'Linearity and table', alias: ['linearity', 'transform table', 'standard transforms'], def: 'L{af + bg} = aF + bG; standard pairs for 1, tⁿ, e^(at), sin, cos, sinh, cosh.', purpose: 'Transform without integrating.', how: 'Split, look up, combine.', example: 'L{3 + 2t} = 3/s + 2/s².', related: 'Shift theorems', deep: '<p>L{tⁿ} = Γ(n + 1)/sⁿ⁺¹ also works for non-integer n, e.g. L{t^(1/2)} = √π/(2s^(3/2)).</p>' },
      { term: 'First shifting theorem', alias: ['s-shifting', 'first shift', 'frequency shift'], def: 'L{e^(at)f(t)} = F(s − a).', purpose: 'Handle exponential factors and complete-the-square denominators.', how: 'Replace s by s − a.', example: 'L{e^(−t)sin 2t} = 2/((s + 1)² + 4).', related: 'Complex poles', deep: '<p>Inverse: complete the square in a quadratic denominator to read α and β.</p>' },
      { term: 'Second shifting theorem', alias: ['t-shifting', 'unit step', 'heaviside', 'u(t-a)', 'time delay'], def: 'L{u(t − a)f(t − a)} = e^(−as)F(s).', purpose: 'Switched and piecewise inputs.', how: 'Write the piecewise function with unit steps.', example: 'L{u(t − 2)} = e^(−2s)/s.', related: 'Periodic functions', deep: '<p>Rewrite f(t)u(t − a) as u(t − a)g(t − a) with g(t) = f(t + a) first.</p>' },
      { term: 'Derivative and integral rules', alias: ['transform of derivative', 'transform of integral', 'multiplication by t', 'division by t'], def: 'L{f′} = sF − f(0); L{f″} = s²F − sf(0) − f′(0); L{∫₀ᵗ f} = F/s; L{tf} = −F′(s); L{f/t} = ∫ₛ^∞ F.', purpose: 'Differential and integral equations.', how: 'Apply rule then table.', example: 'L{t sin t} = 2s/(s² + 1)².', related: 'IVP', deep: '<p>Integral equations such as y + ∫₀ᵗ y = t² become algebraic too.</p>' },
      { term: 'Partial fractions', alias: ['partial fraction', 'residue', 'cover up', 'repeated roots', 'complex roots'], def: 'Express N(s)/D(s) as a sum of simple fractions c/(s − r)ᵏ (or quadratic factors).', purpose: 'Reduce to table entries.', how: 'Cover-up for simple poles; differentiate or match coefficients for repeated ones.', example: '12/(s(s + 2)(s + 3)) = 2/s − 6/(s + 2) + 4/(s + 3).', related: 'Poles', deep: '<p>Residue of a simple pole r: N(r)/D′(r).</p>' },
      { term: 'Poles and stability', alias: ['pole', 'poles', 'transfer function', 's-plane', 'stability'], def: 'Roots of the denominator of Y(s); their real parts give growth/decay, imaginary parts oscillation.', purpose: 'Predict behaviour without inverting.', how: 'All poles with Re < 0 → decays.', example: '−1 ± 2i → e^(−t) oscillation at 2 rad/s.', related: 'Resonance', deep: '<p>The transfer function H(s) = Y/F (zero initial conditions) is the system’s fingerprint.</p>' },
      { term: 'Periodic functions and convolution', alias: ['periodic function', 'convolution', 'convolution theorem', 'gamma function'], def: 'Periodic: F(s) = ∫₀ᵀ e^(−st)f dt/(1 − e^(−sT)). Convolution: L{∫₀ᵗ f(τ)g(t − τ)dτ} = F(s)G(s).', purpose: 'Square/sawtooth waves; inverting products.', how: 'Integrate one period; or invert F·G by convolution.', example: 'Half-wave rectified sine.', related: 'Second shift', deep: '<p>Γ(n + 1) = n!, Γ(½) = √π extend L{tⁿ} to fractional powers.</p>' }
    ],
    G: function () {
      const L = VCS.lap, r = L.solveODE(presets.real.o), q = L.solveODE(presets.grow.o);
      const pf = R => R.terms.filter(t => Math.hypot(t.c.re, t.c.im) > 1e-9).map(t => `${VCS.fmt(t.c.re, 4)}${Math.abs(t.c.im) > 1e-9 ? (t.c.im >= 0 ? '+' : '−') + VCS.fmt(Math.abs(t.c.im), 4) + 'i' : ''} / (s − (${VCS.fmt(t.r.re, 3)}${Math.abs(t.r.im) > 1e-9 ? (t.r.im >= 0 ? '+' : '−') + VCS.fmt(Math.abs(t.r.im), 3) + 'i' : ''}))${t.k > 1 ? '^' + t.k : ''}`).join('\n');
      return {
        intro: 'Solve y″ + 5y′ + 6y = 12 with y(0) = 0, y′(0) = 0; then y″ − 4y′ + 8y = e^(2t), y(0) = 2, y′(0) = −2.',
        steps: [
          ['Transform', '<div class="calc">s²Y + 5sY + 6Y = 12/s   (zero initial conditions)</div>'],
          ['Solve for Y(s)', `<div class="calc">Y(s) = 12 / (s(s² + 5s + 6)) = 12 / (s(s + 2)(s + 3))\nexpanded denominator: ${L.pstr(r.D)}</div>`],
          ['Partial fractions (cover-up)', `<div class="calc">${pf(r)}</div>`],
          ['Invert', `<div class="calc">y(t) = <span class="hl">${r.inv.str}</span>\ncheck: y(0) = ${VCS.fmt(r.inv.f(0), 6)}; largest relative gap to an RK4 solution ${r.err.toExponential(1)}</div>`],
          ['Second problem — complex poles', `<div class="calc">s²Y − 2s + 2 − 4(sY − 2) + 8Y = 1/(s − 2)\n(s² − 4s + 8)Y = 2s − 10 + 1/(s − 2)\nY(s) = (${L.pstr(q.N)}) / (${L.pstr(q.D)})\npoles: ${q.poles.map(p => `${VCS.fmt(p.r.re, 3)}${Math.abs(p.r.im) > 1e-9 ? (p.r.im > 0 ? ' + ' : ' − ') + VCS.fmt(Math.abs(p.r.im), 3) + 'i' : ''}`).join(', ')}\ny(t) = <span class="hl">${q.inv.str}</span></div>`]
        ],
        result: `<p>First problem: <b>y(t) = ${r.inv.str}</b> — it settles at 2 because both natural modes (e^(−2t), e^(−3t)) decay. Second: poles 2 ± 2i have positive real part, so the solution oscillates with growing amplitude e^(2t).</p>`,
        interpret: 'The steady value 2 = 12/6 comes from the pole at s = 0 (the step input); the transients come from the system’s own poles. Reading the poles tells you the shape of the answer before doing any inversion.',
        tryit: ['Find L⁻¹{(s + 3)/((s + 1)² + 4)}.', '<p>(s + 1)/((s + 1)² + 4) + 2/((s + 1)² + 4) → <b>e^(−t)(cos 2t + sin 2t)</b> by the first shifting theorem.</p>']
      };
    },
    H: {
      tables: [{ title: 'Core transform pairs', head: ['f(t)', 'F(s)', 'Valid for'], rows: [['1', '1/s', 's > 0'], ['tⁿ', 'n!/sⁿ⁺¹', 's > 0'], ['e^(at)', '1/(s − a)', 's > a'], ['sin ωt', 'ω/(s² + ω²)', 's > 0'], ['cos ωt', 's/(s² + ω²)', 's > 0'], ['sinh at', 'a/(s² − a²)', 's > |a|'], ['cosh at', 's/(s² − a²)', 's > |a|'], ['u(t − a)', 'e^(−as)/s', 's > 0'], ['δ(t − a)', 'e^(−as)', 'all s'], ['t sin ωt', '2ωs/(s² + ω²)²', 's > 0']] },
        { title: 'Pole → term in y(t)', head: ['Pole(s)', 'Partial fraction', 'Time-domain term'], rows: [['Simple real r', 'A/(s − r)', 'A e^(rt)'], ['Repeated real r (k times)', 'A/(s − r)ᵏ', 'A t^(k−1) e^(rt)/(k − 1)!'], ['Complex α ± iβ', '(Bs + C)/((s − α)² + β²)', 'e^(αt)(A cos βt + B sin βt)'], ['Repeated ±iω', '…/(s² + ω²)²', 't·sin ωt — resonance']] }],
      choose: { options: ['Laplace transform', 'Undetermined coefficients', 'Numerical solver'], questions: [['Is the input piecewise, switched or impulsive?', [3, 0, 1], [0, 1, 0], 'Unit steps and deltas are natural in s.'], ['Is it a simple polynomial/exponential input with no ICs given?', [1, 3, 0], [0, 0, 1], 'Guessing a particular solution is quick.'], ['Is the ODE non-linear or with variable coefficients?', [0, 0, 3], [1, 1, 0], 'Laplace needs linear constant-coefficient equations.']] }
    },
    I: {
      adv: [['Initial conditions built in', 'One pass to the full solution.'], ['Handles discontinuities', 'Steps, impulses, periodic inputs.'], ['Algebraic', 'No guessing particular solutions.'], ['Pole insight', 'Stability at a glance.']],
      dis: [['Linear constant-coefficient only', 'Mostly.'], ['Partial fractions can be tedious', 'Especially repeated complex poles.'], ['Inverse needs a table', 'Or contour integration.']],
      lim: [['Exponential order', 'e^(t²) has no transform.'], ['Non-linear systems', 'Not applicable.'], ['Numerics', 'Large systems use software.']],
      apps: [['RLC circuits', 'Impedance in s.'], ['Control', 'Transfer functions, stability.'], ['Vibration', 'Spring–mass–damper.'], ['Beams', 'Deflection with distributed loads.']]
    },
    J: {
      defs: [['Laplace transform', `${kw('F(s) = ∫₀^∞ e^(−st) f(t) dt')}.`], ['First shifting theorem', `${kw('L{e^(at)f(t)} = F(s − a)')}.`], ['Pole', `A ${kw('root of the denominator')} of Y(s).`]],
      two: [['Give L{y″}.', `<p>${kw('s²Y − s y(0) − y′(0)')}.</p>`], ['Why does resonance give t·sin ωt?', `<p>Forcing and natural frequency coincide → ${kw('repeated poles ±iω')}.</p>`], ['Write the piecewise f = 0 (t < 2), t − 2 (t > 2) with a step.', `<p>${kw('(t − 2)u(t − 2)')} → e^(−2s)/s².</p>`]],
      five: [['Solve y″ + 5y′ + 6y = 12, y(0) = y′(0) = 0.', '<p>Section G: y = 2 − 6e^(−2t) + 4e^(−3t).</p>'], ['Find L{t e^(−2t) sin 3t}.', '<p>L{t sin 3t} = 6s/(s² + 9)²; shift s → s + 2: 6(s + 2)/((s + 2)² + 9)².</p>']],
      ten: [['Explain the Laplace transform method for IVPs and apply it to distinct, repeated and complex-pole cases.', '<p>Definition and existence → table and theorems → method steps → three worked examples (simulation presets) → pole interpretation → periodic/step inputs → conclusion.</p>']],
      numerical: [['L{3t² − 4e^(2t) + sin 5t}?', '<div class="calc">6/s³ − 4/(s − 2) + 5/(s² + 25)</div>'], ['L⁻¹{1/(s(s + 2)³)}: coefficient of 1/s?', '<div class="calc">cover-up: 1/(0 + 2)³ = <span class="hl">1/8</span></div>']],
      marks: '<ul class="mb-0"><li>Correct transform of the ODE: 3.</li><li>Y(s): 1.</li><li>Partial fractions: 3.</li><li>Inverse + check: 3.</li></ul>',
      keywords: ['Laplace transform', 'linearity', 'first shift', 'second shift', 'unit step', 'derivative rule', 'partial fractions', 'poles', 'inverse transform', 'initial conditions', 'convolution', 'periodic function']
    },
    K: [
      { t: 'mcq', q: 'L{e^(3t)} = ?', o: ['1/(s + 3)', '1/(s − 3)', '3/s', 's/(s − 3)'], a: 1, why: 'Standard pair, s > 3.', no: ['That is e^(−3t).', null, 'That is 3.', 'No.'] },
      { t: 'fill', q: 'L{y′} = sY(s) − ____.', a: ['y(0)', 'y0'], why: 'Derivative rule.' },
      { t: 'tf', q: 'True or false: L{e^(−t) sin 2t} = 2/((s + 1)² + 4).', a: true, why: 'First shifting theorem.' },
      { t: 'num', q: 'In 12/(s(s + 2)(s + 3)) the coefficient of 1/s is?', a: 2, tol: 0.001, why: 'Cover-up: 12/(2·3).' },
      { t: 'mcq', q: 'A pole at −2 + 3i (with its conjugate) produces which time behaviour?', o: ['Growing oscillation', 'Decaying oscillation at 3 rad/s', 'Pure exponential decay', 'Constant'], a: 1, why: 'e^(−2t)(A cos 3t + B sin 3t).', no: ['Real part is negative.', null, 'Imaginary part gives oscillation.', 'No.'] },
      { t: 'scn', q: 'A voltage is switched on at t = 3 s. How is it written for a Laplace solution?', o: ['V·t', 'V·u(t − 3)', 'V·δ(t)', 'V·e^(3t)'], a: 1, why: 'Unit step delayed by 3 → V e^(−3s)/s.', no: ['Ramp.', null, 'Impulse at 0.', 'Exponential.'] },
      { t: 'num', q: 'L{t³} evaluated at s = 2?', a: 0.375, tol: 0.0001, why: '3!/2⁴ = 6/16.' },
      { t: 'order', q: 'Order the Laplace method for an IVP.', o: ['Transform each term', 'Solve for Y(s)', 'Factor the denominator (poles)', 'Partial fractions', 'Inverse transform with the table'], why: 'Method steps.' },
      { t: 'match', q: 'Match the property.', o: [['L{e^(at)f(t)}', 'F(s − a)'], ['L{u(t − a)f(t − a)}', 'e^(−as)F(s)'], ['L{t f(t)}', '−F′(s)'], ['L{∫₀ᵗ f}', 'F(s)/s']], why: 'Standard theorems.' },
      { t: 'tf', q: 'True or false: the Laplace method requires guessing a particular solution.', a: false, why: 'Initial conditions and forcing are handled together.' },
      { t: 'mcq', q: 'y″ + 4y = cos 2t shows resonance because…', o: ['b is negative', 'Forcing poles ±2i coincide with the system poles', 'There is damping', 'y(0) = 0'], a: 1, why: 'Repeated imaginary poles.', no: ['b = 4.', null, 'No damping.', 'Irrelevant.'] }
    ],
    L: { scenario: 'A classmate asks why engineers love the Laplace transform when they could just solve differential equations directly.', model: '<p>“Differential equations are hard because they mix a function with its derivatives. The Laplace transform turns each derivative into ‘multiply by s, subtract the starting value’, so the whole equation becomes ordinary algebra — and the initial conditions are already inside it. You solve for Y(s) like a fraction, split it into simple pieces with partial fractions, and look each piece up in a table to get back to time. Even better, the denominator’s roots — the <b>poles</b> — tell you the answer’s shape before you finish: negative real parts mean it settles, imaginary parts mean it oscillates, a pole in the right half means it blows up. That is exactly what you want to know about a circuit or a control system.”</p>', checklist: ['Derivatives become algebra', 'Initial conditions included', 'Solve for Y(s)', 'Partial fractions + table', 'Poles describe behaviour', 'Engineering use'] },
    M: {
      myths: [['L{f·g} = F·G.', 'Products in s correspond to convolution in t.', ''], ['Every function has a transform.', 'Needs exponential order (e^(t²) does not).', ''], ['You can ignore initial conditions.', 'They appear in L{y′} and L{y″}.', ''], ['Repeated poles invert like simple ones.', 'They bring powers of t.', ''], ['The first and second shift theorems are the same.', 's-shift vs t-shift.', '']],
      sheet: { def: 'F(s) = ∫₀^∞ e^(−st)f(t)dt turns linear ODEs into algebra; invert with partial fractions and the table.', flow: 'ODE → L → Y(s) = N/D → poles → partial fractions → L⁻¹ → y(t)', points: ['L{tⁿ} = n!/sⁿ⁺¹, L{e^(at)} = 1/(s − a).', 'L{y″} = s²Y − sy(0) − y′(0).', 'e^(at)f ↔ F(s − a); u(t − a)f(t − a) ↔ e^(−as)F.', 'Repeated pole → t^(k−1)e^(rt)/(k − 1)!.', 'Re(pole) < 0 ⇒ decays.'], keywords: ['transform', 'shift', 'partial fractions', 'poles', 'IVP'], formula: 'L{y″} = s²Y − sy₀ − y₁' }
    }
  });
})();
