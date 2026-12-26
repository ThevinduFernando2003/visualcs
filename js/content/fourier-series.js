/* VisualCS content — Fourier series: periodic functions as sums of sines and cosines, the Euler coefficient formulas, odd/even symmetry, partial sums of square, sawtooth and triangle waves, convergence at jumps, the Gibbs overshoot of about 9 %, half-range expansions and Parseval’s identity (sections A–M). Simulation: js/viz/fourier-series.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('fourier-series', {
    tagline: 'Any reasonable 2π-periodic function is a sum of sines and cosines: f(x) = a₀/2 + Σ (aₙ cos nx + bₙ sin nx). Each coefficient is an integral of f against one wave. Adding terms makes a square wave appear out of smooth sines, but near each jump the sum always <b>overshoots by about 9 %</b> (the Gibbs phenomenon). That decomposition is exactly what solves the heat, wave and Laplace equations.',
    A: {
      what: '<p><b>The series.</b> A function f with period 2π has the <b>Fourier series</b> f(x) ~ a₀/2 + Σ<sub>n≥1</sub> (a<sub>n</sub> cos nx + b<sub>n</sub> sin nx).</p><p><b>Euler’s formulas</b> come from the orthogonality of sines and cosines over (−π, π):</p><ul><li>a<sub>n</sub> = (1/π) ∫ f(x) cos nx dx.</li><li>b<sub>n</sub> = (1/π) ∫ f(x) sin nx dx.</li><li>For period 2L, replace nx by nπx/L and 1/π by 1/L.</li></ul><p><b>Symmetry</b> saves work:</p><ul><li>An <b>odd</b> f has only sines (a<sub>n</sub> = 0).</li><li>An <b>even</b> f has only cosines (b<sub>n</sub> = 0).</li></ul><p><b>Three standard waves:</b></p><ul><li><b>Square wave</b> (±1): b<sub>n</sub> = 4/(nπ) for odd n, so f = (4/π)(sin x + sin 3x/3 + sin 5x/5 + …).</li><li><b>Sawtooth</b> f = x on (−π, π): b<sub>n</sub> = 2(−1)<sup>n+1</sup>/n.</li><li><b>Triangle</b> |x|: a₀ = π, a<sub>n</sub> = −4/(πn²) for odd n.</li><li>The coefficients decay like 1/n for functions with jumps and like 1/n² for continuous functions with corners. Smoother functions converge faster.</li></ul><p><b>Convergence (Dirichlet).</b> For piecewise smooth f, the series converges to f(x) where f is continuous, and to the <b>average of the left and right limits</b> at a jump. Near a jump, the partial sums overshoot by about <b>8.95 % of the jump</b> (peak ≈ 1.179 for the ±1 square wave). The overshoot narrows as more terms are added but never shrinks: this is the <b>Gibbs phenomenon</b>. Convergence in mean square still holds, and the error ∫ (f − S<sub>N</sub>)² → 0.</p><p><b>Parseval’s identity:</b> (1/π)∫ f² = a₀²/2 + Σ (a<sub>n</sub>² + b<sub>n</sub>²). The “energy” of f is split among its harmonics. For the square wave this gives π²/8 = 1 + 1/9 + 1/25 + ….</p><p><b>Half-range expansions.</b> A function given only on (0, L) can be extended as odd (a <b>sine series</b>) or even (a <b>cosine series</b>). Sine series fit zero-boundary problems such as a rod with ends at 0 °C or a string with fixed ends.</p>',
      why: 'Fourier series turn calculus problems into algebra on coefficients: derivatives multiply bₙ by n, and linear PDEs split into one simple ODE per frequency.',
      problem: 'Represent a periodic or interval-defined function as a sum of simple waves, and know when and how that sum converges.',
      where: 'Solving heat, wave and Laplace equations, signal processing and audio (spectra, filters), vibration analysis, image compression (cosine transforms), electrical circuits with periodic inputs.',
      happens: 'Choose the period → check symmetry → compute aₙ, bₙ by Euler’s formulas → add partial sums → read convergence (average at jumps, Gibbs overshoot) → use Parseval for energy.',
      model: '<b>A graphic equaliser:</b> each slider is one harmonic’s amplitude. Any repeating sound is a particular setting of the sliders; the Fourier coefficients are those settings.',
      outcomes: ['Compute Fourier coefficients with Euler’s formulas.', 'Use odd and even symmetry.', 'Write the series of square, sawtooth and triangle waves.', 'State the convergence theorem, including jumps.', 'Explain and measure the Gibbs phenomenon.', 'Apply Parseval’s identity and half-range expansions.']
    },
    B: {
      title: 'Why the square wave rings',
      story: 'An audio engineer generated a square wave by adding odd sine harmonics, and the oscilloscope showed small horns at every edge. Doubling the number of harmonics made the horns thinner, but they stayed exactly as tall. That was the Gibbs phenomenon: about 9 % overshoot that no finite sum removes. Filtering with smooth weights (σ-factors) traded the horns for slightly rounder edges.',
      life: [['🎚️', 'Graphic equaliser', 'Harmonic amplitudes.'], ['🎸', 'Guitar string', 'Fundamental + overtones.'], ['🌊', 'Tides', 'Sum of periodic components.'], ['🖼️', 'JPEG', 'Cosine coefficients.'], ['🔔', 'Bell ringing', 'Decaying harmonics.']],
      tech: [['FFT', 'Fast coefficient computation', ''], ['MP3/AAC', 'Frequency-domain coding', ''], ['Spectrum analysers', 'Show |bₙ|', ''], ['PDE solvers', 'Spectral methods', '']],
      map: [['Slider', 'Coefficient', ''], ['Pitch of slider', 'Frequency n', ''], ['Horns at edges', 'Gibbs', ''], ['Total loudness', 'Parseval', '']],
      reality: 'Fourier introduced these series in 1807 to solve the heat equation; their convergence puzzled mathematicians for a century and led to modern analysis.'
    },
    C: {
      intro: 'Coefficients, symmetry and convergence.',
      math: `<div class="formula">f(x) ~ a₀/2 + Σ (aₙ cos nx + bₙ sin nx) · aₙ = (1/π)∫_{−π}^{π} f cos nx dx · bₙ = (1/π)∫ f sin nx dx</div>
        <div class="formula">square: (4/π)Σ_{odd} sin nx / n · sawtooth: 2Σ(−1)^{n+1} sin nx / n · |x|: π/2 − (4/π)Σ_{odd} cos nx / n²</div>
        <div class="formula">at a jump: S_N → [f(x⁻) + f(x⁺)]/2 · Gibbs peak ≈ 1.179 (8.95 % of jump) · (1/π)∫f² = a₀²/2 + Σ(aₙ² + bₙ²)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'From function to series', desc: 'Symmetry first, then integrals.',
        nodes: [['f', 10, 80, 160, 60, 'f, period 2π', '', 'slate'], ['s', 230, 80, 190, 60, 'Symmetry?', 'odd → sines, even → cosines', 'amber'], ['c', 480, 80, 200, 60, 'Euler integrals', 'aₙ, bₙ', 'blue'], ['p', 740, 10, 160, 60, 'Partial sums S_N', '', 'green'], ['g', 740, 150, 160, 60, 'Jumps', 'average + Gibbs', 'red'], ['e', 960, 80, 130, 60, 'Parseval', 'energy', 'purple']],
        edges: [['f', 's', ''], ['s', 'c', ''], ['c', 'p', ''], ['c', 'g', ''], ['c', 'e', '']]
      },
      legend: [['amber', 'Symmetry'], ['blue', 'Coefficients'], ['green', 'Convergence'], ['red', 'Gibbs']]
    },
    D: {
      intro: 'Pick a square, sawtooth or triangle wave and add harmonics one at a time: watch each sine or cosine join the sum and the partial sum close in on the function. Measure the Gibbs peak as N grows, read the coefficient spectrum and its 1/n or 1/n² decay, and check Parseval’s identity numerically. The sliders choose the wave and the number of terms N.',
      whatif: 'Compare the square wave and the triangle wave at N = 5. Why does the triangle look almost perfect already?',
      reality: 'Engineers suppress Gibbs ringing with window functions (Fejér, Lanczos σ-factors) that taper high harmonics.'
    },
    E: [
      ['Function', 'Periodic f, symmetry.', 'Set up.', 'square: odd', 'f', 'Type', 'Coefficients.'],
      ['Coefficients', 'Euler integrals.', 'Amplitudes.', 'bₙ = 4/(nπ)', 'f', 'aₙ, bₙ', 'Sum.'],
      ['Partial sums', 'Add harmonics.', 'Approximate.', 'S₁, S₃, S₅…', 'Coefficients', 'S_N', 'Converge.'],
      ['Convergence', 'Average at jumps; Gibbs.', 'Quality.', 'peak 1.179', 'S_N', 'Error', 'Spectrum.'],
      ['Spectrum', '1/n vs 1/n² decay.', 'Smoothness.', 'triangle decays fast', 'aₙ, bₙ', 'Decay', 'Energy.'],
      ['Parseval', 'Energy per harmonic.', 'Check.', 'Σ = (1/π)∫f²', 'Coefficients', 'Energy', 'PDEs.']
    ],
    F: [
      { term: 'Fourier series', alias: ['fourier series', 'trigonometric series', 'harmonics'], def: 'Expansion of a periodic function in sines and cosines.', purpose: 'Decompose into frequencies.', how: 'a₀/2 + Σ(aₙ cos nx + bₙ sin nx).', example: 'Square wave.', related: 'Euler formulas', deep: '<p>Complex form: Σ cₙ e^{inx}.</p>' },
      { term: 'Euler formulas', alias: ['euler formulas', 'fourier coefficients', 'an bn'], def: 'aₙ = (1/π)∫ f cos nx, bₙ = (1/π)∫ f sin nx.', purpose: 'Compute coefficients.', how: 'Orthogonality.', example: 'bₙ = 4/(nπ).', related: 'Orthogonality', deep: '<p>For period 2L use nπx/L and 1/L.</p>' },
      { term: 'Orthogonality', alias: ['orthogonality', 'orthogonal functions'], def: '∫ sin mx sin nx = 0 for m ≠ n (and similar).', purpose: 'Isolate each coefficient.', how: 'Multiply and integrate.', example: '∫ sin x sin 2x = 0.', related: 'Euler formulas', deep: '<p>Sines and cosines form an orthogonal basis of L².</p>' },
      { term: 'Gibbs phenomenon', alias: ['gibbs phenomenon', 'gibbs', 'overshoot', 'ringing'], def: '≈ 9 % overshoot of partial sums at a jump.', purpose: 'Limits of pointwise convergence.', how: 'Peak → 1.179 for a ±1 jump.', example: 'Square wave horns.', related: 'Dirichlet convergence', deep: '<p>The overshoot narrows but does not shrink.</p>' },
      { term: 'Dirichlet convergence', alias: ['dirichlet conditions', 'convergence theorem', 'average at jump'], def: 'Converges to f, or to the jump average.', purpose: 'When the series equals f.', how: 'Piecewise smooth f.', example: 'Square wave at 0 → 0.', related: 'Gibbs phenomenon', deep: '<p>Uniform convergence needs continuity.</p>' },
      { term: 'Parseval’s identity', alias: ['parseval', 'parseval identity', 'energy'], def: '(1/π)∫f² = a₀²/2 + Σ(aₙ² + bₙ²).', purpose: 'Energy in harmonics.', how: 'Orthogonality.', example: 'π²/8 = Σ 1/(2k−1)².', related: 'Fourier series', deep: '<p>Gives sums like Σ 1/n² = π²/6.</p>' },
      { term: 'Half-range expansion', alias: ['half-range', 'half range', 'sine series', 'cosine series'], def: 'Extend f on (0, L) as odd or even.', purpose: 'Boundary-value problems.', how: 'bₙ = (2/L)∫₀^L f sin(nπx/L).', example: 'Rod with cold ends.', related: 'Fourier series', deep: '<p>The choice matches the boundary conditions.</p>' }
    ],
    G: function () {
      const P = VCS.pde, W = P.WAVES, c = P.coeffs(W.square.f, 5), g = P.gibbs(51), pv = P.parseval(W.square, 4000), m1 = P.meanSqErr(W.square, 5), m2 = P.meanSqErr(W.triangle, 5);
      return {
        intro: 'Square wave f = 1 on (0, π), −1 on (−π, 0).',
        steps: [
          ['Coefficients', `<div class="calc">numerical b₁…b₅ = ${c.b.map(v => v.toFixed(4)).join(', ')} · exact 4/(nπ) = ${[1, 3, 5].map(n => (4 / (n * Math.PI)).toFixed(4)).join(', ')} (odd n)</div>`],
          ['Partial sum at x = π/2', `<div class="calc">S₅ = ${P.partial(W.square, Math.PI / 2, 5).toFixed(4)} · S₂₁ = ${P.partial(W.square, Math.PI / 2, 21).toFixed(4)} → 1</div>`],
          ['At the jump x = 0', `<div class="calc">S_N(0) = ${P.partial(W.square, 0, 21).toFixed(4)} = (−1 + 1)/2</div>`],
          ['Gibbs', `<div class="calc">N = 51: peak ${g.peak.toFixed(4)} at x = ${g.at.toFixed(4)} → overshoot ${(g.overshoot * 100).toFixed(2)} % of the jump</div>`],
          ['Parseval', `<div class="calc">(1/π)∫f² = ${pv.lhs.toFixed(4)} · Σbₙ² = ${pv.rhs.toFixed(4)} · mean-square error S₅: square ${m1.toFixed(4)}, triangle ${m2.toFixed(5)}</div>`]
        ],
        result: '<p>The coefficients match 4/(nπ); partial sums converge except for the persistent overshoot at the jump.</p>',
        interpret: 'Smoothness controls decay: jumps give 1/n, corners 1/n², and the error shows it.',
        tryit: ['Use Parseval on the square wave to find Σ 1/(2k−1)².', '<div class="calc">2 = Σ 16/(n²π²) ⇒ Σ = <span class="hl">π²/8</span></div>'],
        verify: { b: c.b.map(v => +v.toFixed(5)), s5: +P.partial(W.square, Math.PI / 2, 5).toFixed(6), j0: +P.partial(W.square, 0, 21).toFixed(6), peak: +g.peak.toFixed(5), lhs: +pv.lhs.toFixed(5), rhs: +pv.rhs.toFixed(5), m1: +m1.toFixed(5), m2: +m2.toFixed(6) }
      };
    },
    H: {
      tables: [
        { title: 'Standard series on (−π, π)', head: ['f', 'Type', 'Coefficients', 'Decay'], rows: [['Square ±1', 'Odd', 'bₙ = 4/(nπ), n odd', '1/n'], ['Sawtooth x', 'Odd', 'bₙ = 2(−1)^{n+1}/n', '1/n'], ['Triangle |x|', 'Even', 'a₀ = π, aₙ = −4/(πn²), n odd', '1/n²'], ['x²', 'Even', 'a₀ = 2π²/3, aₙ = 4(−1)ⁿ/n²', '1/n²']] },
        { title: 'Symmetry shortcuts', head: ['f is', 'Keep', 'Formula'], rows: [['Odd', 'Sines', 'bₙ = (2/π)∫₀^π f sin nx'], ['Even', 'Cosines', 'aₙ = (2/π)∫₀^π f cos nx'], ['Neither', 'Both', 'Full integrals']] },
        { title: 'Gibbs peak vs N (square wave)', head: ['N', 'Peak', 'Overshoot'], rows: [['5', '1.188', '9.4 %'], ['21', '1.180', '9.0 %'], ['101', '1.179', '8.95 %'], ['∞', '1.1790', '8.95 %']] }
      ],
      choose: { options: ['Sine series', 'Cosine series', 'Full series'], questions: [['Rod with both ends held at 0', [3, 0, 0], [1, 0, 0], 'Odd extension.'], ['Insulated ends (zero flux)', [0, 3, 0], [0, 1, 0], 'Even extension.'], ['Truly periodic signal, no symmetry', [0, 0, 3], [0, 0, 1], 'Both.']] }
    },
    I: {
      adv: [['Turns PDEs into ODEs', 'One per mode.'], ['Physical meaning', 'Frequencies.'], ['Energy bookkeeping', 'Parseval.'], ['Fast numerics', 'FFT.']],
      dis: [['Gibbs at jumps', 'Overshoot.'], ['Slow decay for rough f', '1/n.'], ['Needs periodicity or extension', 'Choice matters.']],
      lim: [['Pointwise convergence can fail', 'Pathological f.'], ['Not local', 'One jump affects all coefficients.'], ['Non-periodic signals', 'Use transforms.']],
      apps: [['PDE solutions', ''], ['Audio and signals', ''], ['Vibrations', ''], ['Image compression', '']]
    },
    J: {
      defs: [['Fourier series', `Sum of ${kw('sines and cosines')} representing a periodic f.`], ['Gibbs phenomenon', `≈ ${kw('9 % overshoot')} near jumps.`], ['Parseval', `${kw('Energy')} equals the sum of squared coefficients.`]],
      two: [['Why does an odd function have no cosine terms?', '<p>f cos nx is odd, integrating to 0.</p>'], ['Value of the series at a jump?', '<p>Average of left and right limits.</p>'], ['Why does the triangle converge faster?', '<p>Continuous: coefficients ~ 1/n².</p>']],
      five: [['Find the Fourier series of the square wave and discuss convergence at x = 0.', '<p>(4/π)Σ sin nx / n; value 0.</p>'], ['Use Parseval on the sawtooth to evaluate Σ 1/n².', '<p>2π²/3 = Σ 4/n² ⇒ π²/6.</p>']],
      ten: [['Derive Euler’s formulas, compute series for two standard waves, and discuss convergence, Gibbs and Parseval.', '<p>Full answer.</p>']],
      numerical: [['b₃ of the square wave?', '<div class="calc"><span class="hl">4/(3π) ≈ 0.4244</span></div>'], ['a₀ of |x|?', '<div class="calc"><span class="hl">π</span></div>'], ['Gibbs peak (±1 wave)?', '<div class="calc"><span class="hl">≈ 1.179</span></div>']],
      marks: '<ul class="mb-0"><li>Coefficients: 4.</li><li>Series and sketch: 3.</li><li>Convergence: 3.</li></ul>',
      keywords: ['Fourier series', 'Euler formulas', 'orthogonality', 'odd', 'even', 'square wave', 'sawtooth', 'triangle wave', 'partial sum', 'Dirichlet conditions', 'jump average', 'Gibbs phenomenon', 'Parseval', 'half-range', 'sine series']
    },
    K: [
      { t: 'num', q: 'b₁ of the ±1 square wave (4 d.p.)?', a: 1.2732, tol: 0.0005, why: '4/π.' },
      { t: 'num', q: 'b₂ of the sawtooth f = x on (−π, π)?', a: -1, tol: 0.001, why: '2(−1)³/2.' },
      { t: 'mcq', q: 'An even function’s Fourier series contains…', o: ['only cosines (and a₀)', 'only sines', 'both', 'no constant term'], a: 0, why: 'f sin nx is odd.', no: [null, 'Odd functions.', 'No.', 'a₀ may be non-zero.'] },
      { t: 'tf', q: 'True or false: adding more terms makes the Gibbs overshoot disappear.', a: false, why: 'It narrows but stays ≈ 9 %.' },
      { t: 'tf', q: 'True or false: at a jump, the Fourier series converges to the average of the one-sided limits.', a: true, why: 'Dirichlet.' },
      { t: 'fill', q: 'The identity relating ∫f² to the sum of squared coefficients is named after ____.', a: ['parseval'], why: 'Parseval.' },
      { t: 'mcq', q: 'Coefficients of a continuous function with corners decay like…', o: ['1/n²', '1/n', 'e^{−n}', 'they do not decay'], a: 0, why: 'One more derivative of smoothness.', no: [null, 'Jumps.', 'Analytic f.', 'No.'] },
      { t: 'match', q: 'Match the wave to its series.', o: [['Square ±1', '(4/π)Σ_{odd} sin nx / n'], ['Sawtooth x', '2Σ(−1)^{n+1} sin nx / n'], ['Triangle |x|', 'π/2 − (4/π)Σ_{odd} cos nx / n²'], ['Constant c', 'a₀/2 = c']], why: 'Standard results.' },
      { t: 'scn', q: 'A rod on (0, L) has both ends held at 0 °C. Which expansion of the initial temperature fits?', o: ['Half-range sine series', 'Cosine series', 'Full series on (−L, L) with both', 'Taylor series'], a: 0, why: 'Sines vanish at 0 and L.', no: [null, 'Insulated ends.', 'Unneeded.', 'No.'] },
      { t: 'order', q: 'Order computing a Fourier series.', o: ['Identify the period', 'Check odd/even symmetry', 'Compute a₀, aₙ, bₙ', 'Write the partial sum', 'State convergence at jumps'], why: 'Procedure.' }
    ],
    L: { scenario: 'Explain Fourier series using the square wave.', model: '<p>“A 2π-periodic f is written a₀/2 + Σ(aₙ cos nx + bₙ sin nx), with aₙ = (1/π)∫ f cos nx and bₙ = (1/π)∫ f sin nx by orthogonality. The square wave is odd, so aₙ = 0 and bₙ = 4/(nπ) for odd n: f = (4/π)(sin x + sin 3x/3 + …). The series converges to f where f is continuous and to 0, the average, at the jumps; near the jumps partial sums overshoot to about 1.179, the Gibbs phenomenon, which narrows but never vanishes. Parseval gives 2 = Σ 16/(n²π²), so Σ 1/(2k−1)² = π²/8. Half-range sine series of this kind are exactly what solve the heat equation with zero-temperature ends.”</p>', checklist: ['Series form', 'Euler formulas', 'Symmetry', 'Square-wave result', 'Convergence at jumps', 'Gibbs', 'Parseval', 'Half-range'] },
    M: {
      myths: [['More terms remove the Gibbs overshoot.', 'It stays ≈ 9 %.', ''], ['The series equals f at a jump.', 'It gives the average.', ''], ['Every function needs sines and cosines.', 'Symmetry removes half.', ''], ['Coefficients depend on x.', 'They are numbers.', ''], ['Fourier series only work for smooth f.', 'Piecewise smooth is enough.', '']],
      sheet: { def: 'f ~ a₀/2 + Σ(aₙ cos nx + bₙ sin nx).', flow: 'period → symmetry → Euler integrals → partial sums → convergence', points: ['aₙ = (1/π)∫f cos nx.', 'Odd → sines; even → cosines.', 'Square: 4/(nπ), odd n.', 'Jump → average.', 'Gibbs ≈ 9 %.', 'Parseval: energy.'], keywords: ['Euler', 'Gibbs', 'Parseval', 'half-range'], formula: 'bₙ = (1/π)∫ f(x) sin nx dx' }
    }
  });
})();
