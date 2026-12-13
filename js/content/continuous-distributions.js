/* VisualCS content — continuous distributions: exponential (Poisson-process gaps, memoryless), gamma (time to the k-th event), chi-square (sum of squared standard normals) and Fisher’s F (ratio of sample variances), each simulated and matched to its pdf (sections A–M). Simulation: js/viz/continuous-distributions.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const Dt = VCS.dist;
  const PDF = {
    exp: (x, l) => (x < 0 ? 0 : l * Math.exp(-l * x)),
    gamma: (x, a, b) => (x <= 0 ? 0 : Math.exp(a * Math.log(b) + (a - 1) * Math.log(x) - b * x - Dt.lgamma(a))),
    chi2: (x, k) => Dt.chi2.pdf(x, k),
    f: (x, a, b) => Dt.f.pdf(x, a, b)
  };
  const CDF = { exp: (x, l) => (x < 0 ? 0 : 1 - Math.exp(-l * x)), gamma: (x, a, b) => (x <= 0 ? 0 : Dt.igamma(a, b * x)) };
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const normal = rand => { let u = 0; while (u === 0) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); };
  const expo = (rand, l) => -Math.log(1 - rand()) / l;
  /** A Poisson process of passengers (λ per minute) over T minutes. */
  function arrivals(l, T, seed = 2) { const r = rng(seed), out = []; let t = expo(r, l); while (t < T) { out.push(t); t += expo(r, l); } return out; }
  function sim(kind, prm, runs = 3000, seed = 7) {
    const r = rng(seed), xs = [];
    for (let k = 0; k < runs; k++) {
      if (kind === 'exp') xs.push(expo(r, prm.l));
      else if (kind === 'gamma') { let s = 0; for (let j = 0; j < prm.k; j++) s += expo(r, prm.l); xs.push(s); }
      else if (kind === 'chi2') { let s = 0; for (let j = 0; j < prm.k; j++) s += normal(r) ** 2; xs.push(s); }
      else { const sv = n => { const a = Array.from({ length: n }, () => 10 + 2 * normal(r)), m = a.reduce((s, x) => s + x, 0) / n; return a.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1); }; xs.push(sv(prm.n1) / sv(prm.n2)); }
    }
    const mean = xs.reduce((s, x) => s + x, 0) / runs, v = xs.reduce((s, x) => s + (x - mean) ** 2, 0) / (runs - 1);
    return { xs, mean, v, runs };
  }
  const MOM = { exp: l => [1 / l, 1 / (l * l)], gamma: (k, l) => [k / l, k / (l * l)], chi2: k => [k, 2 * k], f: (a, b) => [b > 2 ? b / (b - 2) : NaN, b > 4 ? 2 * b * b * (a + b - 2) / (a * (b - 2) ** 2 * (b - 4)) : NaN] };
  const SC = { l: 2, k: 3, df: 4, n1: 6, n2: 11 }; // 2 passengers per minute; 3rd arrival; χ²₄; F(5, 10)
  VCS.cdist = { PDF, CDF, rng, normal, expo, arrivals, sim, MOM, SC };

  VCS.defineTopic('continuous-distributions', {
    tagline: 'Passengers arrive at a bus stop at random: the gaps are <b>exponential</b> (and memoryless), the time until the k-th passenger is <b>gamma</b>. Square and add standard normals and you get <b>chi-square</b>; divide two sample variances and you get Fisher’s <b>F</b> — the distributions behind confidence intervals and tests.',
    A: {
      what: 'A continuous random variable has a probability density function f(x) with P(a ≤ X ≤ b) = ∫ f(x) dx and cumulative distribution F(x) = P(X ≤ x). The exponential distribution Exp(λ), f(x) = λe^(−λx) for x ≥ 0, mean 1/λ, variance 1/λ², models the time between events of a Poisson process with rate λ; it is the only continuous memoryless distribution: P(X > s + t | X > s) = P(X > t). The gamma distribution Gamma(α, β), f(x) = βᵅ xᵅ⁻¹ e^(−βx)/Γ(α), mean α/β, variance α/β², is the waiting time until the α-th event (for integer α, a sum of α independent exponentials — the Erlang distribution). The chi-square distribution with k degrees of freedom is the distribution of Z₁² + … + Z_k² for independent standard normals; it equals Gamma(k/2, 1/2), with mean k and variance 2k, and (n − 1)S²/σ² ~ χ²ₙ₋₁ for a normal sample — the basis of intervals and tests for a variance and of chi-square tests. Fisher’s F distribution with (d₁, d₂) degrees of freedom is (χ²_d₁/d₁)/(χ²_d₂/d₂); the ratio of two sample variances S₁²/S₂² from normal populations with equal variances is F(n₁ − 1, n₂ − 1) — the basis of tests comparing variances and of ANOVA.',
      why: 'Waiting times, lifetimes and service times are exponential or gamma; chi-square and F are the sampling distributions that make variance intervals, goodness-of-fit, independence tests and ANOVA possible.',
      problem: 'Model continuous waiting times and know the distributions of statistics built from normal samples.',
      where: 'Queueing and reliability (exponential, gamma), insurance claim sizes (gamma), quality control of variability (χ²), comparing machine precision or ANOVA (F), Bayesian conjugate priors (gamma).',
      happens: 'Identify the mechanism (gaps between random events? k-th event? squares of normals? ratio of variances?) → choose the distribution and parameters → pdf, cdf, mean, variance → probabilities and critical values.',
      model: '<b>A bus stop:</b> people turn up at random at 2 per minute. The gap to the next person never “gets due” (memoryless exponential); waiting for 3 people to form a queue takes a gamma time. A ticket machine whose service time varies is judged by its variance — with χ² — and two machines are compared by the ratio of variances — with F.',
      outcomes: ['Compute exponential probabilities and use memorylessness.', 'Relate Poisson counts and exponential gaps.', 'Use the gamma for k-th event times.', 'Explain χ² as a sum of squared normals; mean k, variance 2k.', 'Explain F as a ratio of scaled χ² variables.', 'Read critical values of χ² and F.']
    },
    B: {
      title: 'Passengers at a bus stop',
      story: 'Passengers arrive at random at 2 per minute. The gaps between them are exponential with mean 0.5 minutes: P(gap > 1 min) = e⁻² ≈ 0.135, and after someone has waited a minute without anyone arriving the chance of another minute’s wait is still 0.135. The time until the third passenger arrives is Gamma(3, 2) with mean 1.5 minutes — three exponential gaps added. Simulating 3,000 of each gives histograms that sit on the formulas. Next, squaring and adding four standard normal values builds a χ²₄ variable (mean 4, variance 8); and two ticket machines sampled 6 and 11 times give sample variances whose ratio follows F(5, 10) when the machines are equally consistent — so a ratio above 3.33 (the 95th percentile) would be evidence that the first machine is more variable.',
      life: [['🚏', 'People arriving at a stop', 'Poisson process.'], ['⏳', 'Waiting for the next one', 'Exponential.'], ['👥', 'Waiting until 3 are there', 'Gamma.'], ['🎯', 'Squared distance from the bullseye', 'χ².'], ['⚖️', 'Comparing two machines’ consistency', 'F.']],
      tech: [['pdf', 'Density f(x)', ''], ['Exponential', 'λe^(−λx)', ''], ['Gamma', 'Sum of α exponentials', ''], ['χ²ₖ', 'Σ Zᵢ²', ''], ['F(d₁, d₂)', 'Ratio of χ²/df', '']],
      map: [['Next passenger', 'Exponential', ''], ['Third passenger', 'Gamma', ''], ['Variance check', 'χ²', ''], ['Two machines', 'F', '']],
      reality: 'Real arrivals are not perfectly Poisson (rush hours change λ), lifetimes often wear out (Weibull rather than exponential), and χ²/F results assume normal data — checking assumptions matters as much as the formulas.'
    },
    C: {
      intro: 'One family tree.',
      math: `<div class="formula">Exp(λ) = Gamma(1, λ) &nbsp;&nbsp; Σ₁ᵏ Exp(λ) = Gamma(k, λ) &nbsp;&nbsp; χ²ₖ = Gamma(k/2, 1/2) = Σ Zᵢ² &nbsp;&nbsp; F(d₁, d₂) = (χ²_d₁/d₁)/(χ²_d₂/d₂)</div>
        <div class="formula" style="font-size:1rem">(n − 1)S²/σ² ~ χ²ₙ₋₁ &nbsp;&nbsp; S₁²/S₂² ~ F(n₁ − 1, n₂ − 1) if σ₁ = σ₂ &nbsp;&nbsp; P(X > s + t | X > s) = P(X > t) for the exponential</div>`,
      diagram: {
        w: 1100, h: 200, title: 'How the continuous distributions are related', desc: 'Exponential gaps sum to gamma waiting times; chi-square is a special gamma and also a sum of squared standard normals; F is a ratio of two scaled chi-squares; normal samples produce chi-square and F statistics.',
        nodes: [['p', 10, 70, 160, 60, 'Poisson process', 'rate λ', 'slate'], ['e', 210, 20, 160, 56, 'Exponential', 'gaps, memoryless', 'blue'], ['g', 410, 20, 160, 56, 'Gamma', 'k-th event', 'blue'], ['n', 210, 125, 160, 56, 'Normal', 'Z ~ N(0, 1)', 'purple'], ['c', 410, 125, 160, 56, 'Chi-square', 'Σ Z², Gamma(k/2, ½)', 'amber'], ['f', 640, 70, 180, 60, 'F distribution', 'ratio of χ²/df', 'green'], ['u', 870, 70, 210, 60, 'Uses', 'variance CI, χ² tests, ANOVA', 'red']],
        edges: [['p', 'e', 'gaps'], ['e', 'g', 'sum of k'], ['n', 'c', 'square, add'], ['g', 'c', 'α = k/2'], ['c', 'f', 'ratio'], ['f', 'u', ''], ['c', 'u', '']]
      },
      legend: [['blue', 'Waiting times'], ['purple', 'Normal'], ['amber', 'Variances'], ['green', 'Comparisons']]
    },
    D: {
      intro: 'Watch passengers arrive as a Poisson process, then 3,000 simulated values of each distribution built from its mechanism — exponential gaps, gamma k-th arrivals, sums of squared normals, ratios of sample variances — with the exact pdf drawn on top. Change λ, k and the degrees of freedom.',
      whatif: 'Raise k for the gamma or χ²: the skewed shape becomes more symmetric and bell-shaped (central limit theorem). Increase the second sample size for F: its tail shrinks.',
      reality: 'Histograms are from simulated mechanisms; curves are exact densities from the gamma-function formulas.'
    },
    E: [
      ['Poisson process', 'Random arrivals at rate λ.', 'Origin of exponential/gamma.', 'Poisson process', 'λ', 'Arrival times', 'Gaps.'],
      ['Exponential', 'Gaps between arrivals.', 'Waiting, lifetimes.', 'Memoryless', 'λ', 'pdf, 1/λ', 'Sum.'],
      ['Gamma', 'Time to the k-th arrival.', 'Longer waits.', 'Erlang', 'k, λ', 'pdf, k/λ', 'Normals.'],
      ['Chi-square', 'Sum of k squared normals.', 'Variance inference.', 'χ²ₖ', 'k', 'pdf, k, 2k', 'Ratios.'],
      ['F distribution', 'Ratio of sample variances.', 'Compare variances, ANOVA.', 'F(d₁, d₂)', 'n₁, n₂', 'pdf, critical value', 'Apply.'],
      ['Relationships', 'One family tree.', 'Choose correctly.', 'Gamma family', 'All', 'Table', 'Use.']
    ],
    F: [
      { term: 'Exponential distribution', alias: ['exponential', 'exponential distribution', 'rate', 'memoryless', 'inter-arrival time'], def: 'f(x) = λe^(−λx), x ≥ 0; mean 1/λ.', purpose: 'Waiting times, lifetimes without ageing.', how: 'P(X > x) = e^(−λx).', example: 'P(gap > 1 min) = e⁻² at λ = 2.', related: 'Poisson', deep: '<p>Only continuous memoryless distribution.</p>' },
      { term: 'Gamma distribution', alias: ['gamma', 'gamma distribution', 'erlang', 'shape', 'gamma function'], def: 'f(x) = βᵅxᵅ⁻¹e^(−βx)/Γ(α); mean α/β, variance α/β².', purpose: 'Time to the α-th event; positive skewed data.', how: 'Sum of α exponentials (integer α).', example: 'Third passenger ~ Gamma(3, 2).', related: 'Chi-square', deep: '<p>Γ(n) = (n − 1)! for integers.</p>' },
      { term: 'Chi-square distribution', alias: ['chi-square', 'chi square', 'χ²', 'chi2', 'degrees of freedom'], def: 'Distribution of the sum of k squared independent standard normals.', purpose: 'Variance intervals, goodness of fit, independence.', how: 'Mean k, variance 2k; (n − 1)S²/σ² ~ χ²ₙ₋₁.', example: 'χ²₄ has mean 4.', related: 'Gamma(k/2, 1/2)', deep: '<p>Right-skewed; tends to normal as k grows.</p>' },
      { term: 'F distribution', alias: ['f distribution', 'fisher', 'fisher f', 'variance ratio', 'f-test'], def: 'Ratio (χ²_d₁/d₁)/(χ²_d₂/d₂).', purpose: 'Compare variances; ANOVA.', how: 'S₁²/S₂² ~ F(n₁ − 1, n₂ − 1).', example: 'F₀.₀₅(5, 10) ≈ 3.33.', related: 'Chi-square', deep: '<p>1/F(d₁, d₂) ~ F(d₂, d₁).</p>' },
      { term: 'Probability density function', alias: ['pdf', 'density', 'probability density function', 'cdf', 'cumulative distribution'], def: 'f(x) with probabilities as areas.', purpose: 'Describe continuous variables.', how: 'P(a ≤ X ≤ b) = ∫ₐᵇ f.', example: 'P(X = exactly 1) = 0.', related: 'pmf', deep: '<p>Densities can exceed 1; areas cannot.</p>' },
      { term: 'Poisson process', alias: ['poisson process', 'random arrivals', 'arrival rate'], def: 'Events at random times, independent, at constant rate λ.', purpose: 'Arrivals, failures.', how: 'Counts ~ Poisson(λt); gaps ~ Exp(λ).', example: '2 passengers per minute.', related: 'Exponential', deep: '<p>Superposition of independent Poisson processes is Poisson.</p>' }
    ],
    G: function () {
      const Cd = VCS.cdist, S = Cd.SC, e = Cd.sim('exp', { l: S.l }), g = Cd.sim('gamma', { k: S.k, l: S.l }), c = Cd.sim('chi2', { k: S.df }), f = Cd.sim('f', { n1: S.n1, n2: S.n2 });
      const memo = (() => { const gt = e.xs.filter(x => x > 1); return gt.filter(x => x > 2).length / gt.length; })();
      return {
        intro: 'λ = 2 passengers/minute; third arrival; χ²₄; F(5, 10) from samples of 6 and 11. 3,000 simulations each.',
        steps: [
          ['Exponential', `<div class="calc">P(gap > 1) = e^(−2) = ${Math.exp(-2).toFixed(4)}; mean 1/λ = 0.5\nsimulated mean ${e.mean.toFixed(3)}, P(gap > 1) = ${(e.xs.filter(x => x > 1).length / e.runs).toFixed(4)}\nmemoryless: P(X > 2 | X > 1) = ${memo.toFixed(4)}</div>`],
          ['Gamma(3, 2)', `<div class="calc">mean 3/2 = 1.5, variance 3/4 = 0.75\nP(T ≤ 1) = ${Cd.CDF.gamma(1, 3, 2).toFixed(4)}\nsimulated mean ${g.mean.toFixed(3)}, variance ${g.v.toFixed(3)}</div>`],
          ['χ²₄', `<div class="calc">mean 4, variance 8, 95th percentile ${Dt.chi2.inv(0.95, 4).toFixed(3)}\nsimulated mean ${c.mean.toFixed(3)}, variance ${c.v.toFixed(3)}</div>`],
          ['F(5, 10)', `<div class="calc">mean 10/8 = 1.25, 95th percentile ${Dt.f.inv(0.95, 5, 10).toFixed(3)}\nsimulated mean ${f.mean.toFixed(3)}, P(F > 3.33) = ${(f.xs.filter(x => x > Dt.f.inv(0.95, 5, 10)).length / f.runs).toFixed(4)}</div>`]
        ],
        result: `<p>All four simulated means (${e.mean.toFixed(2)}, ${g.mean.toFixed(2)}, ${c.mean.toFixed(2)}, ${f.mean.toFixed(2)}) match 0.5, 1.5, 4 and 1.25; about 5% of equal-variance machine pairs exceed the F critical value, as designed.</p>`,
        interpret: 'Each distribution is not just a formula — it is the result of a mechanism (gaps, sums, squares, ratios), which is how you recognise which one a question needs.',
        tryit: ['Exp(λ = 0.5): P(X > 4)?', '<div class="calc">e^(−2) = <span class="hl">0.1353</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Continuous distributions', head: ['Distribution', 'pdf', 'Mean', 'Variance', 'Mechanism'], rows: [['Exponential(λ)', 'λe^(−λx)', '1/λ', '1/λ²', 'Gap between Poisson events'], ['Gamma(α, β)', 'βᵅxᵅ⁻¹e^(−βx)/Γ(α)', 'α/β', 'α/β²', 'Time to α-th event'], ['χ²ₖ', 'Gamma(k/2, 1/2)', 'k', '2k', 'Σ of k squared N(0, 1)'], ['F(d₁, d₂)', 'ratio of χ²/df', 'd₂/(d₂ − 2)', '—', 'Ratio of sample variances']] },
        { title: 'Where they are used', head: ['Distribution', 'Inference use'], rows: [['χ²ₙ₋₁', 'Confidence interval / test for one variance'], ['χ²', 'Goodness-of-fit and contingency tables'], ['F(n₁ − 1, n₂ − 1)', 'Test for equal variances'], ['F', 'ANOVA, regression significance'], ['Exponential/gamma', 'Queueing, reliability, survival']] }
      ],
      choose: { options: ['Exponential', 'Gamma', 'F'], questions: [['Time until the next server failure (constant rate)', [3, 1, 0], [1, 0, 0], 'Memoryless gap.'], ['Time until the 5th customer arrives', [0, 3, 0], [0, 1, 0], 'k-th event.'], ['Comparing the variability of two production lines', [0, 0, 3], [0, 0, 1], 'Variance ratio.']] }
    },
    I: {
      adv: [['Mechanistic', 'Arise from processes.'], ['Closed forms', 'Means, variances.'], ['Inference', 'χ² and F give exact tests for normal data.'], ['Related family', 'Easy to remember.']],
      dis: [['Assumptions', 'Constant rate; normality.'], ['Skewed', 'Need tables or software.'], ['Sensitive', 'F test is not robust to non-normality.']],
      lim: [['Real arrivals vary', 'Non-homogeneous rates.'], ['Ageing', 'Exponential assumes none.'], ['Outliers', 'Distort variance tests.']],
      apps: [['Queueing systems', ''], ['Reliability', ''], ['Variance tests', ''], ['ANOVA', '']]
    },
    J: {
      defs: [['Exponential distribution', `${kw('λe^(−λx)')}; time between Poisson events.`], ['Chi-square (k df)', `Sum of ${kw('k squared standard normals')}.`], ['F distribution', `Ratio of ${kw('two scaled chi-squares')}.`]],
      two: [['Prove the exponential is memoryless.', `<p>P(X > s + t)/P(X > s) = e^(−λ(s+t))/e^(−λs) = ${kw('e^(−λt)')}.</p>`], ['Mean and variance of χ²ₖ?', `<p>${kw('k and 2k')}.</p>`], ['Distribution of S₁²/S₂²?', `<p>${kw('F(n₁ − 1, n₂ − 1)')} if σ₁ = σ₂ (normal data).</p>`]],
      five: [['Calls arrive at 3 per minute. Find P(no call in 30 s) and the mean time to the 4th call.', '<p>e^(−1.5) = 0.223; 4/3 min.</p>'], ['Show that Gamma(1, λ) is exponential and Gamma(k/2, 1/2) is χ²ₖ.', '<p>Substitute into the pdf.</p>']],
      ten: [['Describe the exponential, gamma, chi-square and F distributions, their relationships and their use in statistical inference, with numerical examples.', '<p>Mechanisms, pdfs, moments, applications.</p>']],
      numerical: [['Exp(λ = 4): P(X ≤ 0.25)?', '<div class="calc">1 − e⁻¹ = <span class="hl">0.632</span></div>'], ['Gamma(4, 2): mean and variance?', '<div class="calc"><span class="hl">2 and 1</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 3.</li><li>Derivations: 3.</li><li>Calculations: 4.</li></ul>',
      keywords: ['pdf', 'exponential', 'memoryless', 'Poisson process', 'gamma', 'chi-square', 'degrees of freedom', 'F distribution', 'variance ratio']
    },
    K: [
      { t: 'num', q: 'Exponential with λ = 2: P(X > 1) (4 dp)?', a: 0.1353, tol: 0.0001, why: 'e⁻².' },
      { t: 'num', q: 'Gamma(3, 2): mean?', a: 1.5, tol: 0, why: 'α/β.' },
      { t: 'mcq', q: 'The sum of k squared independent standard normals follows…', o: ['Normal', 'Chi-square with k df', 'F', 'Exponential'], a: 1, why: 'Definition.', no: ['No.', null, 'Ratio.', 'Only for k = 2 (scaled).'] },
      { t: 'tf', q: 'True or false: the exponential distribution is memoryless.', a: true, why: 'e^(−λt) does not depend on s.' },
      { t: 'num', q: 'Variance of χ² with 6 df?', a: 12, tol: 0, why: '2k.' },
      { t: 'mcq', q: 'S₁²/S₂² from normal samples of size 8 and 13 with equal variances follows…', o: ['F(8, 13)', 'F(7, 12)', 't₁₉', 'χ²₇'], a: 1, why: 'n − 1 each.', no: ['Use n − 1.', null, 'No.', 'No.'] },
      { t: 'fill', q: 'The time between events of a Poisson process is ____ distributed.', a: ['exponentially', 'exponential'], why: 'Exponential.' },
      { t: 'scn', q: 'A machine has run 100 hours without failure; its lifetime is exponential with mean 500 h. P(it survives 50 more hours)?', o: ['Depends on the 100 hours already run', 'e^(−50/500) ≈ 0.905', '0.5', '0.1'], a: 1, why: 'Memoryless.', no: ['Not for exponential.', null, 'No.', 'No.'] },
      { t: 'num', q: 'Exponential λ = 0.2: mean?', a: 5, tol: 0, why: '1/λ.' },
      { t: 'order', q: 'Order these from building block to derived distribution.', o: ['Standard normal Z', 'Z² (χ² with 1 df)', 'Sum of k squared normals (χ²ₖ)', 'Ratio of two scaled χ² (F)'], why: 'Each is built from the previous.' },
      { t: 'match', q: 'Match.', o: [['Gap to next event', 'Exponential'], ['Time to k-th event', 'Gamma'], ['Σ Z²', 'Chi-square'], ['Variance ratio', 'F']], why: 'Mechanisms.' },
      { t: 'tf', q: 'True or false: χ² is a special case of the gamma distribution.', a: true, why: 'Gamma(k/2, 1/2).' }
    ],
    L: { scenario: 'Explain to a colleague how the exponential, gamma, chi-square and F distributions are connected.', model: '<p>“Random arrivals at rate λ form a <b>Poisson process</b>; the gaps are <b>exponential</b> with mean 1/λ and <b>memoryless</b>. Adding k gaps gives the <b>gamma</b> time to the k-th arrival. The <b>chi-square</b> with k df is a gamma with shape k/2 and rate 1/2 — equivalently a sum of k squared standard normals, which is why (n − 1)S²/σ² is χ²ₙ₋₁. Dividing two independent χ² variables by their df gives <b>F</b>, so a ratio of sample variances is F under equal variances — used in variance tests and ANOVA.”</p>', checklist: ['Poisson process', 'Exponential + memoryless', 'Gamma', 'Chi-square', 'Sample variance', 'F', 'Uses'] },
    M: {
      myths: [['A long wait makes the next arrival more likely soon.', 'Exponential gaps are memoryless.', ''], ['Densities are probabilities.', 'Areas are probabilities; f can exceed 1.', ''], ['χ² is symmetric.', 'Right-skewed, especially for small k.', ''], ['F tests are robust.', 'Sensitive to non-normality.', ''], ['Gamma is unrelated to χ².', 'χ²ₖ = Gamma(k/2, 1/2).', '']],
      sheet: { def: 'Exponential, gamma, χ² and F: waiting times and variance statistics.', flow: 'Poisson process → Exp → Gamma; Z → χ² → F', points: ['Exp mean 1/λ, memoryless.', 'Gamma mean α/β.', 'χ²ₖ mean k, var 2k.', '(n − 1)S²/σ² ~ χ²ₙ₋₁.', 'S₁²/S₂² ~ F(n₁ − 1, n₂ − 1).'], keywords: ['exponential', 'gamma', 'chi-square', 'F', 'memoryless'], formula: 'f(x) = λe^(−λx)' }
    }
  });
})();
