/* VisualCS content — confidence intervals: for a mean (z and t), a proportion (Wald and Wilson), a variance (chi-square), and a difference of means; coverage shown by repeated sampling (sections A–M). Simulation: js/viz/confidence-intervals.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const Dt = VCS.dist;
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const normal = r => { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length, sd = a => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
  /* Bus journey times on route 1: true μ = 24 min, σ = 5 (unknown to the analyst). Route 2: μ = 21, σ = 4. On-time rate 0.78. */
  const POP = { mu: 24, sigma: 5, mu2: 21, sigma2: 4, p: 0.78 };
  const SAMPLE = [27.4, 19.8, 24.1, 30.2, 22.6, 18.9, 25.7, 28.8, 21.3, 26.4, 23.5, 31.1];
  const SAMPLE2 = [19.6, 22.4, 17.8, 24.9, 20.3, 21.7, 18.2, 23.6, 20.9, 22.1];
  function meanCI(x, level = 0.95, sigma = null) {
    const n = x.length, m = mean(x), s = sd(x), a = 1 - level;
    const crit = sigma ? Dt.norm.inv(1 - a / 2) : Dt.t.inv(1 - a / 2, n - 1), se = (sigma || s) / Math.sqrt(n);
    return { n, m, s, crit, se, lo: m - crit * se, hi: m + crit * se, kind: sigma ? 'z' : 't', df: n - 1 };
  }
  function propCI(x, n, level = 0.95) {
    const p = x / n, z = Dt.norm.inv(1 - (1 - level) / 2), se = Math.sqrt(p * (1 - p) / n);
    const den = 1 + z * z / n, c = (p + z * z / (2 * n)) / den, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den;
    return { p, z, se, wald: [p - z * se, p + z * se], wilson: [c - h, c + h] };
  }
  function varCI(x, level = 0.95) {
    const n = x.length, s2 = sd(x) ** 2, a = 1 - level, lo = Dt.chi2.inv(1 - a / 2, n - 1), hi = Dt.chi2.inv(a / 2, n - 1);
    return { s2, chiHi: lo, chiLo: hi, lo: (n - 1) * s2 / lo, hi: (n - 1) * s2 / hi, sdLo: Math.sqrt((n - 1) * s2 / lo), sdHi: Math.sqrt((n - 1) * s2 / hi) };
  }
  /** Welch interval for μ₁ − μ₂. */
  function diffCI(x, y, level = 0.95) {
    const m1 = mean(x), m2 = mean(y), v1 = sd(x) ** 2 / x.length, v2 = sd(y) ** 2 / y.length, se = Math.sqrt(v1 + v2);
    const df = (v1 + v2) ** 2 / (v1 * v1 / (x.length - 1) + v2 * v2 / (y.length - 1)), t = Dt.t.inv(1 - (1 - level) / 2, df);
    return { d: m1 - m2, se, df, t, lo: m1 - m2 - t * se, hi: m1 - m2 + t * se };
  }
  /** Repeated sampling: k samples of size n; fraction of intervals containing the true value. */
  function coverage(kind, n, level = 0.95, k = 100, seed = 4) {
    const r = rng(seed), out = [];
    for (let j = 0; j < k; j++) {
      if (kind === 'prop') { let x = 0; for (let q = 0; q < n; q++) if (r() < POP.p) x++; const c = propCI(x, n, level); out.push({ wald: c.wald, wilson: c.wilson, hitW: c.wald[0] <= POP.p && POP.p <= c.wald[1], hitS: c.wilson[0] <= POP.p && POP.p <= c.wilson[1] }); }
      else { const xs = Array.from({ length: n }, () => POP.mu + POP.sigma * normal(r)), c = meanCI(xs, level); out.push({ lo: c.lo, hi: c.hi, m: c.m, hit: c.lo <= POP.mu && POP.mu <= c.hi }); }
    }
    return out;
  }
  VCS.ci = { POP, SAMPLE, SAMPLE2, meanCI, propCI, varCI, diffCI, coverage, mean, sd, rng, normal };

  VCS.defineTopic('confidence-intervals', {
    tagline: 'A sample gives one estimate; a <b>confidence interval</b> says how far off it might be. Build intervals for a <b>mean</b> (z or t), a <b>proportion</b>, a <b>variance</b> (χ²) and a <b>difference of means</b> — and watch 100 repeated samples to see what “95% confidence” really means: about 95 of 100 intervals catch the true value.',
    A: {
      what: 'A confidence interval (CI) is a range computed from a sample by a procedure that, over repeated sampling, contains the true parameter with a chosen probability (the confidence level, e.g. 95%). Most intervals have the form estimate ± critical value × standard error. For a mean with known σ: x̄ ± z_{α/2} σ/√n. With σ unknown (the usual case) and normal data: x̄ ± t_{α/2, n−1} s/√n — the t distribution’s heavier tails pay for estimating σ. For a proportion: p̂ ± z √(p̂(1 − p̂)/n) (Wald), or the more accurate Wilson interval, especially for small n or p near 0 or 1. For a variance from normal data: [(n − 1)s²/χ²_{α/2}, (n − 1)s²/χ²_{1−α/2}] — not symmetric about s² because χ² is skewed. For a difference of two means: (x̄₁ − x̄₂) ± t·√(s₁²/n₁ + s₂²/n₂) with Welch’s degrees of freedom (or a pooled variance when σ₁ = σ₂ is reasonable); if the interval excludes 0 the difference is significant at that level. Width shrinks like 1/√n and grows with the confidence level. The confidence is a property of the procedure, not of one computed interval: a particular interval either contains μ or not.',
      why: 'A point estimate alone hides uncertainty. Intervals communicate precision, determine required sample sizes and are equivalent to two-sided hypothesis tests.',
      problem: 'Quantify how precisely a sample estimates a population mean, proportion, variance or difference.',
      where: 'Survey margins of error, A/B test results, quality control, clinical trials, benchmark reporting, any “±” in a report.',
      happens: 'Choose the parameter → check assumptions (normality, independence, sample size) → estimate and standard error → critical value (z, t, χ²) → interval → interpret (and decide sample size).',
      model: '<b>Fishing with a net:</b> the true value is a fish that does not move; each sample throws a net (the interval) around where you think it is. A 95% net-throwing method catches the fish 95% of the time — but any single throw either caught it or didn’t. A wider net (higher confidence) catches more often; more data lets you aim better (narrower net).',
      outcomes: ['Compute z and t intervals for a mean.', 'Compute Wald and Wilson intervals for a proportion.', 'Compute a χ² interval for a variance.', 'Compute a Welch interval for a difference of means.', 'Interpret confidence correctly via coverage.', 'Choose a sample size for a target margin.']
    },
    B: {
      title: 'How long is the bus journey?',
      story: 'Twelve journeys on route 1 take on average about 25 minutes with a sample standard deviation near 4. Because σ is unknown, the 95% interval uses t with 11 degrees of freedom (2.201, not 1.96), giving roughly 22.5 to 27.5 minutes. Of 150 journeys, 117 were on time (78%): the Wald interval is about 71% to 85%, and Wilson is similar here because n is large. The variance interval from the χ² distribution is lopsided — the upper limit is much further from s² than the lower. Route 2’s ten journeys average about 21 minutes; the Welch interval for the difference stays above zero, so route 1 really is slower. Finally, 100 simulated surveys of 12 journeys each produce 100 intervals: about 95 contain the true mean of 24 and a handful miss — exactly what 95% confidence promises.',
      life: [['🎣', 'A net thrown around a fish', 'Interval and coverage.'], ['📏', 'Measurement ± tolerance', 'Margin of error.'], ['🗳️', 'Poll: 52% ± 3%', 'Proportion CI.'], ['🔧', 'Machine precision range', 'Variance CI.'], ['🚌', 'Is route 1 slower?', 'Difference CI.']],
      tech: [['Standard error', 'σ/√n or s/√n', ''], ['Critical value', 'z, t, χ²', ''], ['Margin of error', 'crit × SE', ''], ['Coverage', 'Long-run hit rate', ''], ['Welch df', 'Unequal variances', '']],
      map: [['Fish', 'True parameter', ''], ['Net', 'Interval', ''], ['Bigger net', 'Higher confidence', ''], ['Better aim', 'Larger n', '']],
      reality: 'Reports often say “there is a 95% probability μ is in this interval” — that is the Bayesian credible interval’s meaning, not the frequentist CI’s. With skewed data and small n, use bootstrap intervals or transformations instead of normal-theory formulas.'
    },
    C: {
      intro: 'Estimate ± critical value × standard error.',
      math: `<div class="formula">mean: x̄ ± z σ/√n &nbsp;|&nbsp; x̄ ± t<sub>n−1</sub> s/√n &nbsp;&nbsp; proportion: p̂ ± z√(p̂(1 − p̂)/n) &nbsp;&nbsp; variance: [(n − 1)s²/χ²<sub>α/2</sub>, (n − 1)s²/χ²<sub>1−α/2</sub>]</div>
        <div class="formula" style="font-size:1rem">difference: (x̄₁ − x̄₂) ± t<sub>ν</sub>√(s₁²/n₁ + s₂²/n₂) &nbsp;&nbsp; sample size for margin E: n = (z σ / E)² &nbsp;&nbsp; for a proportion n = z² p(1 − p)/E²</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Choosing the interval', desc: 'The parameter and what is known about the population decide which sampling distribution supplies the critical value.',
        nodes: [['p', 10, 70, 160, 60, 'Parameter?', 'mean, p, σ², μ₁ − μ₂', 'slate'], ['z', 230, 10, 200, 50, 'Mean, σ known', 'z interval', 'blue'], ['t', 230, 75, 200, 50, 'Mean, σ unknown', 't interval, n − 1 df', 'blue'], ['pr', 230, 140, 200, 50, 'Proportion', 'Wald / Wilson (z)', 'purple'], ['v', 500, 10, 200, 50, 'Variance', 'χ²ₙ₋₁, asymmetric', 'amber'], ['d', 500, 120, 200, 60, 'Difference of means', 'Welch t', 'green'], ['i', 790, 70, 290, 60, 'Interpret', 'coverage, not P(μ ∈ this CI)', 'red']],
        edges: [['p', 'z', ''], ['p', 't', ''], ['p', 'pr', ''], ['p', 'v', ''], ['p', 'd', ''], ['t', 'i', ''], ['d', 'i', '']]
      },
      legend: [['blue', 'Means'], ['purple', 'Proportions'], ['amber', 'Variances'], ['green', 'Comparisons']]
    },
    D: {
      intro: 'Build a 95% t-interval from twelve journey times step by step, then draw 100 more samples and see which intervals miss the true mean, see how width depends on n and the confidence level, compare Wald and Wilson coverage for proportions, look at the lopsided variance interval, and compare two routes.',
      whatif: 'Lower n to 5: the t critical value jumps and intervals widen. Raise the level to 99%: intervals widen and fewer miss. For proportions with small n, Wald coverage drops below 95% while Wilson stays close.',
      reality: 'All intervals come from the formulas applied to actual simulated samples; coverage is counted, not assumed.'
    },
    E: [
      ['One sample', 'Mean, SD, standard error.', 'Raw material.', 'Standard error', 'Data', 'x̄, s, SE', 'Interval.'],
      ['Mean interval', 't critical value × SE.', 'Precision of the mean.', 't distribution', 'x̄, s, n', '[lo, hi]', 'Coverage.'],
      ['Coverage', '100 samples, 100 intervals.', 'Meaning of 95%.', 'Repeated sampling', 'Procedure', 'Hit rate', 'Width.'],
      ['Width', 'Effect of n and level.', 'Planning sample size.', 'Margin of error', 'n, level', 'Width curve', 'Proportions.'],
      ['Proportion and variance', 'Wald vs Wilson; χ² interval.', 'Other parameters.', 'Asymmetric intervals', 'Counts, s²', 'Intervals', 'Compare.'],
      ['Difference of means', 'Welch interval; does it include 0?', 'Compare groups.', 'Two-sample inference', 'Two samples', 'Decision', 'Report.']
    ],
    F: [
      { term: 'Confidence interval', alias: ['confidence interval', 'ci', 'confidence level', 'interval estimate'], def: 'A range from a procedure that captures the true parameter in a given fraction of repeated samples.', purpose: 'Express precision.', how: 'Estimate ± critical value × SE.', example: '95% CI 22.5–27.5 min.', related: 'Hypothesis test', deep: '<p>The 95% refers to the method, not to one interval.</p>' },
      { term: 'Standard error', alias: ['standard error', 'se', 'sampling distribution', 'margin of error'], def: 'Standard deviation of an estimator, e.g. σ/√n.', purpose: 'Scale the interval.', how: 'Shrinks like 1/√n.', example: 's/√12.', related: 'Central limit theorem', deep: '<p>Margin of error = critical value × SE.</p>' },
      { term: 't distribution', alias: ['t distribution', 'student t', 'degrees of freedom', 't interval'], def: 'Distribution of (x̄ − μ)/(s/√n) for normal data.', purpose: 'Intervals when σ is unknown.', how: 'n − 1 degrees of freedom.', example: 't₀.₀₂₅,₁₁ = 2.201.', related: 'Normal', deep: '<p>Approaches the normal as df grows.</p>' },
      { term: 'Proportion interval', alias: ['proportion confidence interval', 'wald interval', 'wilson interval', 'binomial proportion'], def: 'Interval for a population proportion.', purpose: 'Polls, conversion rates.', how: 'Wald p̂ ± z√(p̂q̂/n); Wilson corrects small-n coverage.', example: '78% ± 6.6%.', related: 'Binomial', deep: '<p>Wald fails badly near 0 or 1 and for small n.</p>' },
      { term: 'Variance interval', alias: ['variance confidence interval', 'chi-square interval', 'standard deviation interval'], def: '[(n − 1)s²/χ²_{α/2}, (n − 1)s²/χ²_{1−α/2}].', purpose: 'Precision of variability.', how: 'χ² with n − 1 df.', example: 'σ between about 3 and 7 min.', related: 'Chi-square', deep: '<p>Asymmetric; sensitive to non-normality.</p>' },
      { term: 'Difference of means', alias: ['two sample interval', 'welch', 'pooled variance', 'difference of means'], def: 'Interval for μ₁ − μ₂.', purpose: 'Compare groups.', how: 'Welch: √(s₁²/n₁ + s₂²/n₂), Welch df.', example: 'Excludes 0 ⇒ significant.', related: 'Two-sample t test', deep: '<p>Pooled only when variances are similar.</p>' }
    ],
    G: function () {
      const Ci = VCS.ci, M = Ci.meanCI(Ci.SAMPLE), Z = Ci.meanCI(Ci.SAMPLE, 0.95, 5), P = Ci.propCI(117, 150), V = Ci.varCI(Ci.SAMPLE), Df = Ci.diffCI(Ci.SAMPLE, Ci.SAMPLE2), cov = Ci.coverage('mean', 12);
      const f = (x, d = 2) => x.toFixed(d);
      return {
        intro: 'Twelve journey times on route 1 (minutes); 117 of 150 journeys on time; ten journeys on route 2.',
        steps: [
          ['Sample', `<div class="calc">x̄ = ${f(M.m)}, s = ${f(M.s)}, n = 12, SE = s/√n = ${f(M.se, 3)}</div>`],
          ['t interval (σ unknown)', `<div class="calc">t₀.₀₂₅,₁₁ = ${f(M.crit, 3)} → ${f(M.m)} ± ${f(M.crit * M.se)} = [${f(M.lo)}, ${f(M.hi)}]</div>`],
          ['z interval (if σ = 5 were known)', `<div class="calc">${f(M.m)} ± 1.960 × 5/√12 = [${f(Z.lo)}, ${f(Z.hi)}]</div>`],
          ['Proportion', `<div class="calc">p̂ = 117/150 = ${f(P.p, 3)}, SE = ${f(P.se, 4)}\nWald [${f(P.wald[0], 3)}, ${f(P.wald[1], 3)}]  Wilson [${f(P.wilson[0], 3)}, ${f(P.wilson[1], 3)}]</div>`],
          ['Variance', `<div class="calc">s² = ${f(V.s2)}; χ²₀.₀₂₅,₁₁ = ${f(V.chiHi, 3)}, χ²₀.₉₇₅,₁₁ = ${f(V.chiLo, 3)}\nσ² ∈ [${f(V.lo)}, ${f(V.hi)}] → σ ∈ [${f(V.sdLo)}, ${f(V.sdHi)}]</div>`],
          ['Route 1 − route 2 (Welch)', `<div class="calc">d = ${f(Df.d)}, SE = ${f(Df.se, 3)}, df = ${f(Df.df, 1)}, t = ${f(Df.t, 3)} → [${f(Df.lo)}, ${f(Df.hi)}]</div>`],
          ['Coverage (100 samples of 12)', `<div class="calc">${cov.filter(c => c.hit).length} of 100 intervals contain μ = 24</div>`]
        ],
        result: `<p>Mean journey [${f(M.lo)}, ${f(M.hi)}] min; on-time rate [${f(P.wilson[0] * 100, 1)}%, ${f(P.wilson[1] * 100, 1)}%]; route 1 is slower by [${f(Df.lo)}, ${f(Df.hi)}] min — the interval excludes 0. In repeated sampling ${cov.filter(c => c.hit).length}/100 intervals caught the truth.</p>`,
        interpret: 'The t critical value (2.201) is larger than z (1.960) to pay for estimating σ; here the t interval is still a little narrower only because this sample’s s happens to be below the true σ = 5. The variance interval is far from symmetric: the data cannot rule out a much larger σ.',
        tryit: ['Margin ±1 min wanted with σ ≈ 5 at 95%: n?', '<div class="calc">(1.96 × 5 / 1)² = 96.04 → <span class="hl">97</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Interval formulas', head: ['Parameter', 'Conditions', 'Interval'], rows: [['μ', 'σ known or n large', 'x̄ ± z σ/√n'], ['μ', 'σ unknown, normal data', 'x̄ ± t_{n−1} s/√n'], ['p', 'np̂, nq̂ ≥ 10', 'p̂ ± z√(p̂q̂/n) (Wilson better)'], ['σ²', 'Normal data', '[(n − 1)s²/χ²_{α/2}, (n − 1)s²/χ²_{1−α/2}]'], ['μ₁ − μ₂', 'Independent, normal', 'd ± t_ν √(s₁²/n₁ + s₂²/n₂)'], ['p₁ − p₂', 'Large samples', '(p̂₁ − p̂₂) ± z√(p̂₁q̂₁/n₁ + p̂₂q̂₂/n₂)']] },
        { title: 'What changes the width?', head: ['Change', 'Width'], rows: [['Larger n', 'Narrower (∝ 1/√n)'], ['Higher confidence', 'Wider'], ['More variable data', 'Wider'], ['σ unknown (t vs z)', 'Wider, especially small n']] }
      ],
      choose: { options: ['t interval', 'χ² interval', 'Wilson interval'], questions: [['Mean service time from 9 observations, σ unknown', [3, 0, 0], [1, 0, 0], 't.'], ['How consistent is a machine’s fill volume?', [0, 3, 0], [0, 1, 0], 'Variance.'], ['Defect rate from 40 items, 2 defective', [0, 0, 3], [0, 0, 1], 'Small n proportion.']] }
    },
    I: {
      adv: [['Shows precision', 'Not just a point.'], ['Links to tests', 'Excludes 0 ⇔ significant.'], ['Sample-size planning', 'n from margin.'], ['Interpretable units', 'Same units as data.']],
      dis: [['Often misinterpreted', 'Not P(μ in this CI).'], ['Assumptions', 'Normality, independence.'], ['Wald failures', 'Small n proportions.']],
      lim: [['Skewed data', 'Need bootstrap.'], ['Dependence', 'Time series inflate errors.'], ['Bias', 'CI does not fix biased sampling.']],
      apps: [['Polls', ''], ['A/B testing', ''], ['Quality control', ''], ['Clinical trials', '']]
    },
    J: {
      defs: [['Confidence interval', `A range from a procedure that captures the parameter in ${kw('a stated fraction of repeated samples')}.`], ['Standard error', `${kw('SD of an estimator')}, e.g. σ/√n.`], ['Margin of error', `${kw('Critical value × SE')}.`]],
      two: [['Why use t instead of z?', `<p>σ is ${kw('estimated')} by s, adding uncertainty.</p>`], ['Why is the variance CI asymmetric?', `<p>The ${kw('χ² distribution is skewed')}.</p>`], ['What does “95% confidence” mean?', `<p>${kw('95% of intervals')} from repeated samples contain μ.</p>`]],
      five: [['A sample of 16 gives x̄ = 50.2, s = 4.8. Find the 95% and 99% CIs for μ.', '<p>t₁₅ = 2.131, 2.947.</p>'], ['In a survey 230 of 400 support a plan. Find a 95% CI for p and the n needed for ±2%.', '<p>0.575 ± 0.048; n ≈ 2348.</p>']],
      ten: [['Derive and apply confidence intervals for a mean, a proportion, a variance and a difference of means for given data, stating assumptions and interpretations.', '<p>Four intervals with formulas and conclusions.</p>']],
      numerical: [['x̄ = 20, σ = 6, n = 36, 95% z-interval?', '<div class="calc">20 ± 1.96 = <span class="hl">[18.04, 21.96]</span></div>'], ['p̂ = 0.4, n = 100, 95% Wald margin?', '<div class="calc">1.96 × 0.049 = <span class="hl">0.096</span></div>']],
      marks: '<ul class="mb-0"><li>Correct distribution: 2.</li><li>Calculation: 5.</li><li>Interpretation + assumptions: 3.</li></ul>',
      keywords: ['confidence interval', 'standard error', 'margin of error', 't distribution', 'degrees of freedom', 'proportion', 'Wilson', 'chi-square', 'Welch', 'coverage']
    },
    K: [
      { t: 'num', q: 'x̄ = 50, σ = 10, n = 25: half-width of the 95% z-interval?', a: 3.92, tol: 0.01, why: '1.96 × 10/5.' },
      { t: 'mcq', q: 'σ unknown, n = 10, normal data. Critical value for 95%?', o: ['1.96', 't₉ = 2.262', 'χ²₉', '1.645'], a: 1, why: 't with n − 1 df.', no: ['σ unknown.', null, 'Variance.', '90% one-sided.'] },
      { t: 'tf', q: 'True or false: there is a 95% probability that μ lies in this particular computed interval.', a: false, why: 'Frequentist: the method captures μ 95% of the time.' },
      { t: 'num', q: 'To halve the width of an interval, multiply n by…', a: 4, tol: 0, why: 'Width ∝ 1/√n.' },
      { t: 'mcq', q: 'A 95% CI for μ₁ − μ₂ is [0.8, 4.1]. At α = 0.05…', o: ['No significant difference', 'The means differ significantly', 'Variances differ', 'Cannot tell'], a: 1, why: 'Excludes 0.', no: ['No.', null, 'No.', 'You can.'] },
      { t: 'fill', q: 'The interval for a variance uses the ____ distribution.', a: ['chi-square', 'chi square', 'χ²'], why: 'χ²ₙ₋₁.' },
      { t: 'num', q: 'p̂ = 0.5, n = 400, 95% Wald margin (3 dp)?', a: 0.049, tol: 0.001, why: '1.96 × 0.025.' },
      { t: 'scn', q: 'n = 20, 1 success. Which proportion interval?', o: ['Wald', 'Wilson', 'z for a mean', 'χ²'], a: 1, why: 'Wald coverage is poor.', no: ['Poor here.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order the steps.', o: ['Choose parameter and check assumptions', 'Compute estimate and SE', 'Find the critical value', 'Form the interval', 'Interpret'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Mean, σ known', 'z'], ['Mean, σ unknown', 't'], ['Variance', 'χ²'], ['Proportion', 'z (Wald/Wilson)']], why: 'Distributions.' },
      { t: 'tf', q: 'True or false: a 99% interval is wider than a 95% interval from the same data.', a: true, why: 'Larger critical value.' }
    ],
    L: { scenario: 'A manager asks what “the average journey is 25 minutes, 95% CI 22.5–27.5” actually means.', model: '<p>“The <b>sample mean</b> is 25. Because we only sampled 12 journeys there’s uncertainty, measured by the <b>standard error</b> s/√n; with σ unknown we multiply by a <b>t</b> critical value (11 df). The interval comes from a <b>method</b> that captures the true mean in <b>95% of repeated samples</b> — I can show 100 simulated surveys where about 95 intervals hit it. It is not a 95% probability for this one interval. More data narrows it like 1/√n.”</p>', checklist: ['Estimate', 'SE', 't vs z', 'Interval', 'Coverage meaning', '1/√n', 'Assumptions'] },
    M: {
      myths: [['95% CI means 95% probability for this interval.', 'It is the long-run hit rate of the method.', ''], ['Overlapping CIs mean no significant difference.', 'Use the CI of the difference.', ''], ['Bigger samples change the true mean.', 'They narrow the interval.', ''], ['Variance intervals are symmetric.', 'χ² is skewed.', ''], ['Wald is fine for any proportion.', 'Poor for small n or extreme p.', '']],
      sheet: { def: 'Estimate ± critical value × standard error.', flow: 'parameter → assumptions → estimate, SE → z/t/χ² → interval → interpret', points: ['t when σ unknown.', 'Width ∝ 1/√n.', 'Wilson for small-n proportions.', 'Variance CI asymmetric.', 'Difference CI excludes 0 ⇒ significant.'], keywords: ['CI', 'SE', 't', 'χ²', 'coverage'], formula: 'x̄ ± t_{n−1} s/√n' }
    }
  });
})();
