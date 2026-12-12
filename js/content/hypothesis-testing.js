/* VisualCS content — Hypothesis Testing (sections A–M). Simulation: js/viz/hypothesis-testing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const D = VCS.dist, f = (x, d) => VCS.fmt(x, d == null ? 4 : d);

  /* ---- Test catalogue: each returns the statistic, its null distribution and the arithmetic shown to the learner ---- */
  const T = {
    z1: { name: 'One-sample z (σ known)', par: 'μ', fields: [['xbar', 'sample mean x̄'], ['mu0', 'hypothesised μ₀'], ['sigma', 'population σ'], ['n', 'sample size n']],
      run: v => { const se = v.sigma / Math.sqrt(v.n), z = (v.xbar - v.mu0) / se; return { stat: z, sym: 'z', dist: { k: 'norm' }, h0: `μ = ${v.mu0}`, steps: [['Standard error', `σ/√n = ${v.sigma}/√${v.n} = ${f(se)}`], ['Test statistic', `z = (x̄ − μ₀)/SE = (${v.xbar} − ${v.mu0})/${f(se)} = ${f(z)}`]] }; } },
    t1: { name: 'One-sample t (σ unknown)', par: 'μ', fields: [['xbar', 'sample mean x̄'], ['mu0', 'hypothesised μ₀'], ['s', 'sample s'], ['n', 'sample size n']],
      run: v => { const se = v.s / Math.sqrt(v.n), t = (v.xbar - v.mu0) / se; return { stat: t, sym: 't', dist: { k: 't', df: v.n - 1 }, h0: `μ = ${v.mu0}`, steps: [['Standard error', `s/√n = ${v.s}/√${v.n} = ${f(se)}`], ['Test statistic', `t = (${v.xbar} − ${v.mu0})/${f(se)} = ${f(t)}, df = n − 1 = ${v.n - 1}`]] }; } },
    tp: { name: 'Two-sample t (pooled, equal σ²)', par: 'μ₁ − μ₂', fields: [['x1', 'x̄₁'], ['s1', 's₁'], ['n1', 'n₁'], ['x2', 'x̄₂'], ['s2', 's₂'], ['n2', 'n₂']],
      run: v => { const df = v.n1 + v.n2 - 2, sp2 = ((v.n1 - 1) * v.s1 ** 2 + (v.n2 - 1) * v.s2 ** 2) / df, se = Math.sqrt(sp2 * (1 / v.n1 + 1 / v.n2)), t = (v.x1 - v.x2) / se;
        return { stat: t, sym: 't', dist: { k: 't', df }, h0: 'μ₁ = μ₂', steps: [['Pooled variance', `s²ₚ = [(${v.n1}−1)${v.s1}² + (${v.n2}−1)${v.s2}²]/${df} = ${f(sp2)}`], ['Standard error', `√(s²ₚ(1/${v.n1} + 1/${v.n2})) = ${f(se)}`], ['Test statistic', `t = (${v.x1} − ${v.x2})/${f(se)} = ${f(t)}, df = ${df}`]] }; } },
    tw: { name: 'Two-sample t (Welch, unequal σ²)', par: 'μ₁ − μ₂', fields: [['x1', 'x̄₁'], ['s1', 's₁'], ['n1', 'n₁'], ['x2', 'x̄₂'], ['s2', 's₂'], ['n2', 'n₂']],
      run: v => { const a = v.s1 ** 2 / v.n1, b = v.s2 ** 2 / v.n2, se = Math.sqrt(a + b), t = (v.x1 - v.x2) / se, df = (a + b) ** 2 / (a * a / (v.n1 - 1) + b * b / (v.n2 - 1));
        return { stat: t, sym: 't', dist: { k: 't', df }, h0: 'μ₁ = μ₂', steps: [['Standard error', `√(s₁²/n₁ + s₂²/n₂) = √(${f(a)} + ${f(b)}) = ${f(se)}`], ['Welch–Satterthwaite df', `(s₁²/n₁ + s₂²/n₂)² / [(s₁²/n₁)²/(n₁−1) + (s₂²/n₂)²/(n₂−1)] = ${f(df, 2)}`], ['Test statistic', `t = (${v.x1} − ${v.x2})/${f(se)} = ${f(t)}`]] }; } },
    paired: { name: 'Paired t (before / after)', par: 'μ_d', fields: [['before', 'before (list)', 'list'], ['after', 'after (list)', 'list'], ['d0', 'hypothesised mean difference d₀']],
      run: v => { const d = v.before.map((b, i) => b - v.after[i]), n = d.length, m = d.reduce((s, x) => s + x, 0) / n, sd = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1)), se = sd / Math.sqrt(n), t = (m - v.d0) / se;
        return { stat: t, sym: 't', dist: { k: 't', df: n - 1 }, h0: `μ_d = ${v.d0}`, steps: [['Differences d = before − after', d.join(', ')], ['Mean and SD of d', `d̄ = ${f(m)}, s_d = ${f(sd)}`], ['Test statistic', `t = (d̄ − d₀)/(s_d/√n) = (${f(m)} − ${v.d0})/${f(se)} = ${f(t)}, df = ${n - 1}`]] }; } },
    p1: { name: 'One proportion z', par: 'p', fields: [['x', 'successes x'], ['n', 'sample size n'], ['p0', 'hypothesised p₀']],
      run: v => { const ph = v.x / v.n, se = Math.sqrt(v.p0 * (1 - v.p0) / v.n), z = (ph - v.p0) / se; return { stat: z, sym: 'z', dist: { k: 'norm' }, h0: `p = ${v.p0}`, steps: [['Sample proportion', `p̂ = ${v.x}/${v.n} = ${f(ph)}`], ['Standard error under H₀', `√(p₀(1 − p₀)/n) = ${f(se)}`], ['Test statistic', `z = (${f(ph)} − ${v.p0})/${f(se)} = ${f(z)}`], ['Normal approximation check', `np₀ = ${f(v.n * v.p0, 1)}, n(1 − p₀) = ${f(v.n * (1 - v.p0), 1)} ${v.n * v.p0 >= 10 && v.n * (1 - v.p0) >= 10 ? '≥ 10 ✔' : '< 10 ⚠ approximation weak'}`]] }; } },
    p2: { name: 'Two proportions z', par: 'p₁ − p₂', fields: [['x1', 'successes x₁'], ['n1', 'n₁'], ['x2', 'successes x₂'], ['n2', 'n₂']],
      run: v => { const a = v.x1 / v.n1, b = v.x2 / v.n2, p = (v.x1 + v.x2) / (v.n1 + v.n2), se = Math.sqrt(p * (1 - p) * (1 / v.n1 + 1 / v.n2)), z = (a - b) / se;
        return { stat: z, sym: 'z', dist: { k: 'norm' }, h0: 'p₁ = p₂', steps: [['Sample proportions', `p̂₁ = ${f(a)}, p̂₂ = ${f(b)}`], ['Pooled proportion', `p̂ = (${v.x1} + ${v.x2})/(${v.n1} + ${v.n2}) = ${f(p)}`], ['Test statistic', `z = (p̂₁ − p̂₂)/√(p̂(1−p̂)(1/n₁ + 1/n₂)) = ${f(z)}`]] }; } },
    chi: { name: 'Variance χ² (one sample)', par: 'σ²', fields: [['s2', 'sample variance s²'], ['n', 'sample size n'], ['v0', 'hypothesised σ₀²']],
      run: v => { const c = (v.n - 1) * v.s2 / v.v0; return { stat: c, sym: 'χ²', dist: { k: 'chi2', df: v.n - 1 }, h0: `σ² = ${v.v0}`, steps: [['Test statistic', `χ² = (n − 1)s²/σ₀² = ${v.n - 1} × ${v.s2}/${v.v0} = ${f(c)}, df = ${v.n - 1}`]] }; } },
    F: { name: 'Two variances F', par: 'σ₁²/σ₂²', fields: [['s1', 'sample variance s₁²'], ['n1', 'n₁'], ['s2', 'sample variance s₂²'], ['n2', 'n₂']],
      run: v => { const F = v.s1 / v.s2; return { stat: F, sym: 'F', dist: { k: 'f', d1: v.n1 - 1, d2: v.n2 - 1 }, h0: 'σ₁² = σ₂²', steps: [['Test statistic', `F = s₁²/s₂² = ${v.s1}/${v.s2} = ${f(F)}, df = (${v.n1 - 1}, ${v.n2 - 1})`]] }; } }
  };
  const cdfOf = d => (d.k === 'norm' ? x => D.norm.cdf(x) : d.k === 't' ? x => D.t.cdf(x, d.df) : d.k === 'chi2' ? x => D.chi2.cdf(x, d.df) : x => D.f.cdf(x, d.d1, d.d2));
  const invOf = d => (d.k === 'norm' ? p => D.norm.inv(p) : d.k === 't' ? p => D.t.inv(p, d.df) : d.k === 'chi2' ? p => D.chi2.inv(p, d.df) : p => D.f.inv(p, d.d1, d.d2));
  const pdfOf = d => (d.k === 'norm' ? x => D.norm.pdf(x) : d.k === 't' ? x => D.t.pdf(x, d.df) : d.k === 'chi2' ? x => D.chi2.pdf(x, d.df) : x => D.f.pdf(x, d.d1, d.d2));
  function decide(r, tail, alpha) {
    const cdf = cdfOf(r.dist), inv = invOf(r.dist), F = cdf(r.stat);
    let p, crit;
    if (tail === 'two') { p = Math.min(1, 2 * Math.min(F, 1 - F)); crit = [inv(alpha / 2), inv(1 - alpha / 2)]; }
    else if (tail === 'right') { p = 1 - F; crit = [null, inv(1 - alpha)]; }
    else { p = F; crit = [inv(alpha), null]; }
    const reject = p <= alpha;
    return { p, crit, reject, alpha, tail };
  }
  /** Power of a one-sample z test when the true mean is mu1. */
  function power(v, tail, alpha, mu1) {
    const se = v.sigma / Math.sqrt(v.n), shift = (mu1 - v.mu0) / se, N = D.norm;
    if (tail === 'right') { const c = N.inv(1 - alpha); return { beta: N.cdf(c - shift), shift }; }
    if (tail === 'left') { const c = N.inv(alpha); return { beta: 1 - N.cdf(c - shift), shift }; }
    const c = N.inv(1 - alpha / 2); return { beta: N.cdf(c - shift) - N.cdf(-c - shift), shift };
  }
  const presets = {
    cafe: { name: 'Café wait time (t)', test: 't1', tail: 'right', alpha: 0.05, v: { xbar: 5.6, mu0: 5, s: 1.2, n: 16 }, note: 'A café claims the mean wait is at most 5 minutes. A sample of 16 visits averages 5.6 min (s = 1.2). Is the claim too optimistic?' },
    fill: { name: 'Bottle filling (z)', test: 'z1', tail: 'two', alpha: 0.05, v: { xbar: 498.2, mu0: 500, sigma: 4, n: 25 }, note: 'A machine should fill 500 ml with known σ = 4 ml. 25 bottles average 498.2 ml. Is it off target?' },
    fert: { name: 'Two fertilisers (pooled t)', test: 'tp', tail: 'two', alpha: 0.05, v: { x1: 24.1, s1: 3.2, n1: 10, x2: 21.3, s2: 2.9, n2: 12 }, note: 'Yields (kg/plot) under fertiliser A and B. Do the mean yields differ?' },
    diet: { name: 'Training programme (paired t)', test: 'paired', tail: 'right', alpha: 0.05, v: { before: [82, 91, 77, 88, 95, 79, 85, 90], after: [79, 86, 76, 83, 90, 78, 81, 86], d0: 0 }, note: 'Body mass (kg) of 8 people before and after a programme. Did it reduce mass on average?' },
    home: { name: 'Home ownership (proportion)', test: 'p1', tail: 'two', alpha: 0.05, v: { x: 152, n: 200, p0: 0.7 }, note: 'Historically 70% of families own their home. A new survey finds 152 owners out of 200.' },
    vari: { name: 'Process variance (χ²)', test: 'chi', tail: 'two', alpha: 0.05, v: { s2: 1200, n: 7, v0: 750 }, note: 'A process should have variance 750. Seven measurements give s² = 1200.' },
    ftest: { name: 'Two machines’ spread (F)', test: 'F', tail: 'two', alpha: 0.1, v: { s1: 9.6, n1: 9, s2: 3.1, n2: 11 }, note: 'Variances of part lengths from machine 1 and machine 2. Are they equally consistent?' }
  };
  function analyse(id, tail, alpha, v) { const r = T[id].run(v); return Object.assign(r, decide(r, tail, alpha)); }
  VCS.ht = { T, decide, power, analyse, presets, pdfOf, cdfOf, invOf };

  VCS.defineTopic('hypothesis-testing', {
    tagline: 'Is the difference you see a real effect or just sampling noise? A <b>hypothesis test</b> asks how surprising the data would be if nothing were going on — and rejects “nothing” only when the answer is “very”.',
    A: {
      what: 'A hypothesis test decides between a null hypothesis H₀ (no effect, a stated parameter value) and an alternative H₁ using sample data. A test statistic (z, t, χ², F) measures how far the sample is from H₀ in standard-error units; its sampling distribution under H₀ gives a p-value — the probability of a result at least as extreme. If p ≤ α (the significance level) we reject H₀; otherwise we fail to reject it.',
      why: 'Samples vary. Without a formal rule we would “see” effects in noise or miss real ones. Testing controls the false-alarm rate (Type I error α) and, through sample size, the missed-effect rate (Type II error β).',
      problem: 'Deciding from a limited sample whether a population parameter differs from a claimed value, with a known risk of being wrong.',
      where: 'Quality control (is the machine on target?), A/B tests, clinical trials, engineering acceptance tests, research papers, process capability and variance checks.',
      happens: 'State H₀ and H₁ (one- or two-tailed) and α → choose the test from the parameter and what is known (σ known → z; σ unknown → t; proportions → z; variances → χ² or F) → compute the statistic → find the critical value(s) or p-value → decide and state the conclusion in context.',
      model: '<b>A courtroom:</b> H₀ is “innocent”. The data are evidence. We convict (reject H₀) only if the evidence would be very unlikely for an innocent person. Convicting an innocent person is a Type I error; acquitting a guilty one is Type II.',
      outcomes: ['Write H₀ and H₁ and choose one- or two-tailed tests.', 'Select the correct test (z, t, pooled/Welch, paired, proportion, χ², F).', 'Compute the statistic, critical value and p-value.', 'Make and word the decision correctly.', 'Explain Type I/II errors, α, β and power, and how n affects power.']
    },
    B: {
      title: 'The suspicious coin',
      story: 'A friend’s coin lands heads 9 times in 10 flips. Is it biased? If the coin were fair (H₀), 9 or more heads happens only about 1% of the time — so the data are surprising under H₀, and you would reject “fair” at the 5% level. With 6 heads in 10, the same reasoning gives about 38% — entirely ordinary for a fair coin, so you keep H₀. You have not proved the coin is fair; you just lack evidence that it is not.',
      life: [['🪙', '“The coin is fair”', 'Null hypothesis H₀.'], ['🎯', '“It favours heads”', 'Alternative H₁ (one-tailed).'], ['😲', 'How surprising 9/10 heads is', 'p-value.'], ['📏', 'Your “too surprising” line, 5%', 'Significance level α.'], ['⚖️', 'Accusing a fair coin', 'Type I error.']],
      tech: [['Test statistic', 'Distance from H₀ in SE units', 'z, t, χ², F.'], ['Critical value', 'Boundary of the rejection region', 'From tables / inverse cdf.'], ['p-value', 'P(result this extreme | H₀)', 'Reject if ≤ α.'], ['Power', '1 − β', 'Chance of detecting a real effect.'], ['Degrees of freedom', 'Shape parameter', 'n − 1, n₁ + n₂ − 2, …']],
      map: [['9 heads out of 10', 'Small p-value', 'Reject H₀.'], ['6 heads out of 10', 'Large p-value', 'Fail to reject.'], ['Flipping 1000 times', 'Larger n', 'More power to detect small bias.']],
      reality: '“Not significant” does not mean “no effect” — it may mean the sample was too small. Good practice reports the effect size and a confidence interval alongside p.'
    },
    C: {
      intro: 'Choosing and running a test.',
      math: `<div class="formula">z = (x̄ − μ₀)/(σ/√n) &nbsp;&nbsp; t = (x̄ − μ₀)/(s/√n), df = n − 1 &nbsp;&nbsp; z = (p̂ − p₀)/√(p₀(1 − p₀)/n)</div>
        <div class="formula" style="font-size:1rem">pooled: s²ₚ = [(n₁−1)s₁² + (n₂−1)s₂²]/(n₁+n₂−2), t = (x̄₁ − x̄₂)/(sₚ√(1/n₁ + 1/n₂)) &nbsp;&nbsp; χ² = (n − 1)s²/σ₀² &nbsp;&nbsp; F = s₁²/s₂²</div>
        <div class="formula" style="font-size:1rem">two-tailed p = 2·min(F(x), 1 − F(x)) &nbsp;&nbsp; reject H₀ ⇔ p ≤ α ⇔ statistic in the critical region</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Hypothesis-testing procedure', desc: 'State the hypotheses and significance level, choose the test from the parameter and assumptions, compute the test statistic, compare it with the critical region or compute the p-value, and conclude by rejecting or failing to reject the null hypothesis.',
        nodes: [['h', 20, 90, 150, 64, 'Hypotheses', 'H₀, H₁, α', 'slate'], ['ch', 210, 90, 170, 64, 'Choose test', 'z · t · χ² · F', 'blue'], ['st', 420, 90, 160, 64, 'Statistic', '(estimate − H₀)/SE', 'blue'], ['cr', 620, 20, 170, 60, 'Critical value', 'region of size α', 'amber'], ['pv', 620, 160, 170, 60, 'p-value', 'tail area', 'amber'], ['rej', 840, 20, 200, 60, 'Reject H₀', 'significant at α', 'red'], ['keep', 840, 160, 200, 60, 'Fail to reject', 'insufficient evidence', 'green']],
        edges: [['h', 'ch', ''], ['ch', 'st', ''], ['st', 'cr', ''], ['st', 'pv', ''], ['cr', 'rej', 'in region'], ['pv', 'rej', 'p ≤ α'], ['pv', 'keep', 'p > α']]
      },
      legend: [['red', 'Probability α of doing this when H₀ is true'], ['green', 'Probability β of doing this when H₁ is true']]
    },
    D: {
      intro: 'Pick a scenario or a test, set the tail and α, and edit the numbers. Step through: hypotheses → arithmetic of the statistic → critical region (red) → p-value (blue area) → decision. For the one-sample z test a final step shows the power curve against a true mean you choose.',
      whatif: 'In “Bottle filling” switch the tail from two to left: the same z = −2.25 now has half the p-value. Raise α to 0.10 in “Home ownership”: the decision flips from “fail to reject” to “reject” — the evidence did not change, only your threshold. In the power step, double n: β shrinks because the sampling distributions get narrower.',
      reality: 'Exact distributions are computed numerically (incomplete beta and gamma functions), so p-values are more precise than table look-ups; textbook tables round critical values to 3 decimals.'
    },
    E: [
      ['State hypotheses', 'H₀ contains the equality (μ = μ₀); H₁ is ≠ (two-tailed), > or < (one-tailed), chosen before seeing the data.', 'Defines what counts as evidence.', 'Analyst', 'Research question', 'H₀, H₁, α', 'Choose the test.'],
      ['Choose the test', 'Parameter and assumptions: σ known → z; unknown → t; two groups → pooled or Welch; same subjects → paired; proportions → z; variances → χ² / F.', 'The null distribution must match the statistic.', 'Analyst', 'Data type, design', 'Test + distribution', 'Compute.'],
      ['Compute the statistic', '(estimate − hypothesised value) / standard error (or variance ratio).', 'Puts the evidence on a standard scale.', 'Formula', 'Sample summaries', 'z / t / χ² / F', 'Locate it.'],
      ['Critical region', 'Values of the statistic with total probability α under H₀ (split α/2 per tail when two-tailed).', 'Fixes the Type I error rate.', 'Inverse cdf / table', 'α, tail, df', 'Critical value(s)', 'Compare.'],
      ['p-value', 'Probability under H₀ of a statistic at least as extreme as observed.', 'Measures strength of evidence.', 'cdf', 'Statistic', 'p', 'Decide.'],
      ['Decide and conclude', 'Reject H₀ if p ≤ α; state the conclusion in context, never “accept H₀”.', 'Communicates the result honestly.', 'Analyst', 'p, α', 'Conclusion', 'Report effect size / CI.']
    ],
    F: [
      { term: 'Null and alternative hypotheses', alias: ['h0', 'h1', 'null hypothesis', 'alternative hypothesis', 'ha'], def: 'H₀: the default claim, containing equality; H₁: what we seek evidence for.', purpose: 'Frame the decision.', how: 'H₀: μ = 500; H₁: μ ≠ 500.', example: '“At least 110” → H₀: μ ≥ 110, H₁: μ < 110.', related: 'One- vs two-tailed', deep: '<p>The burden of proof is on H₁: failing to reject H₀ is not evidence for it.</p>' },
      { term: 'Significance level and p-value', alias: ['alpha', 'significance level', 'p-value', 'p value'], def: 'α = maximum acceptable Type I error probability; p = probability, under H₀, of data at least as extreme as observed.', purpose: 'Decision rule: reject if p ≤ α.', how: 'p from the cdf of the null distribution.', example: 'z = −2.25 two-tailed → p = 0.024.', related: 'Type I error', deep: '<p>p is not the probability that H₀ is true.</p>' },
      { term: 'Type I and Type II errors', alias: ['type i error', 'type ii error', 'beta', 'false positive', 'false negative'], def: 'Type I: rejecting a true H₀ (probability α). Type II: failing to reject a false H₀ (probability β).', purpose: 'Quantify the two risks.', how: 'Lower α raises β for fixed n.', example: 'Recalling a good batch (I) vs shipping a bad one (II).', related: 'Power', deep: '<p>Only increasing n (or the effect size) lowers both at once.</p>' },
      { term: 'Power', alias: ['power of a test', '1 - beta', 'sample size'], def: 'Power = 1 − β = probability of rejecting H₀ when a specific alternative is true.', purpose: 'Plan sample sizes.', how: 'Depends on effect size, σ, n and α.', example: 'Aim for 0.8 power at the smallest effect that matters.', related: 'Type II error', deep: '<p>Power curves plot power against the true parameter value.</p>' },
      { term: 'z and t tests', alias: ['z test', 't test', 'student t', 'one sample t test', 'degrees of freedom'], def: 'z when σ is known (or n large); t when σ is estimated by s, with n − 1 degrees of freedom.', purpose: 'Test means.', how: 't has heavier tails, approaching z as df grows.', example: 't₀.₀₂₅,₁₉ = 2.093 vs z = 1.960.', related: 'Two-sample tests', deep: '<p>t assumes normal populations; it is robust to mild non-normality, especially with moderate n.</p>' },
      { term: 'Two-sample and paired tests', alias: ['pooled t test', 'welch t test', 'paired t test', 'independent samples'], def: 'Independent groups: pooled t (equal variances) or Welch t (unequal); the same subjects measured twice: paired t on the differences.', purpose: 'Compare two means correctly.', how: 'Pairing removes between-subject variation.', example: 'Before/after weights → paired.', related: 'F test', deep: '<p>Welch is the safer default when variances may differ.</p>' },
      { term: 'Proportion tests', alias: ['one proportion z test', 'two proportion z test', 'pooled proportion'], def: 'z tests for p using the normal approximation to the binomial.', purpose: 'Rates, shares, conversion.', how: 'SE uses p₀ (one sample) or the pooled p̂ (two samples).', example: '152/200 vs 0.70.', related: 'z test', deep: '<p>Check np₀ ≥ 10 and n(1 − p₀) ≥ 10.</p>' },
      { term: 'χ² and F variance tests', alias: ['chi-square test', 'chi square', 'f test', 'variance test'], def: 'χ² = (n − 1)s²/σ₀² tests one variance; F = s₁²/s₂² compares two.', purpose: 'Consistency / precision of processes.', how: 'Skewed distributions — two-tailed critical values are not symmetric.', example: 'χ²₀.₀₂₅,₆ = 1.237, χ²₀.₉₇₅,₆ = 14.449.', related: 'Normality', deep: '<p>Variance tests are sensitive to non-normality.</p>' }
    ],
    G: function () {
      const H = VCS.ht, P = presets, a = H.analyse('t1', 'right', 0.05, P.cafe.v), b = H.analyse('z1', 'two', 0.05, P.fill.v), c = H.analyse('p1', 'two', 0.05, P.home.v), d = H.analyse('chi', 'two', 0.05, P.vari.v);
      const pw = H.power(P.fill.v, 'two', 0.05, 497);
      return {
        intro: 'Four scenarios from the simulation, each at α = 0.05.',
        steps: [
          ['Café (one-sample t, right-tailed)', `<div class="calc">H₀: μ ≤ 5, H₁: μ > 5\n${a.steps.map(s => s[1]).join('\n')}\ncritical t₀.₀₅,₁₅ = ${f(a.crit[1], 3)}; p = ${f(a.p)} → <span class="hl">${a.reject ? 'reject H₀' : 'fail to reject H₀'}</span></div>`],
          ['Bottle filling (z, two-tailed)', `<div class="calc">H₀: μ = 500, H₁: μ ≠ 500\n${b.steps.map(s => s[1]).join('\n')}\ncritical ±${f(b.crit[1], 3)}; p = ${f(b.p)} → <span class="hl">${b.reject ? 'reject H₀' : 'fail to reject H₀'}</span></div>`],
          ['Home ownership (proportion)', `<div class="calc">H₀: p = 0.7, H₁: p ≠ 0.7\n${c.steps.slice(0, 3).map(s => s[1]).join('\n')}\np = ${f(c.p)} → <span class="hl">${c.reject ? 'reject H₀' : 'fail to reject H₀'}</span></div>`],
          ['Process variance (χ²)', `<div class="calc">H₀: σ² = 750, H₁: σ² ≠ 750\n${d.steps[0][1]}\ncritical ${f(d.crit[0], 3)} and ${f(d.crit[1], 3)}; p = ${f(d.p)} → <span class="hl">${d.reject ? 'reject H₀' : 'fail to reject H₀'}</span></div>`],
          ['Power of the filling test', `<div class="calc">If the true mean is 497 ml: shift = (497 − 500)/0.8 = ${f(pw.shift, 3)} SE\nβ = Φ(1.96 − shift) − Φ(−1.96 − shift) = ${f(pw.beta)}  → power = ${f(1 - pw.beta)}</div>`]
        ],
        result: `<p>Café: t = ${f(a.stat, 3)}, p = ${f(a.p, 4)} — <b>${a.reject ? 'evidence the mean wait exceeds 5 min' : 'no evidence against the claim'}</b>. Filling: z = ${f(b.stat, 3)}, p = ${f(b.p, 4)} — <b>${b.reject ? 'the machine is off target' : 'no evidence of drift'}</b>. Ownership: p = ${f(c.p, 3)} — ${c.reject ? 'reject' : 'not significant at 5%'}. Variance: p = ${f(d.p, 3)} — ${d.reject ? 'reject' : 'consistent with 750'}.</p>`,
        interpret: 'The same arithmetic pattern repeats: estimate minus hypothesised value, divided by its standard error. What changes is the reference distribution (z, t with its df, χ², F) and whether one or both tails count as “extreme”.',
        tryit: ['n = 36, x̄ = 52, σ = 6, H₀: μ = 50 vs H₁: μ > 50 at α = 0.05. Decision?', `<p>z = 2/(6/6) = 2.00 &gt; 1.645; p = ${f(1 - VCS.dist.norm.cdf(2), 4)} → <b>reject H₀</b>.</p>`]
      };
    },
    H: {
      tables: [{ title: 'Which test?', head: ['Question', 'Condition', 'Test', 'Distribution'], rows: [['One mean', 'σ known', 'z', 'N(0, 1)'], ['One mean', 'σ unknown', 't', 't(n − 1)'], ['Two independent means', 'equal variances', 'pooled t', 't(n₁ + n₂ − 2)'], ['Two independent means', 'unequal variances', 'Welch t', 't(Satterthwaite df)'], ['Before/after on same units', 'differences ≈ normal', 'paired t', 't(n − 1)'], ['One / two proportions', 'np ≥ 10', 'z', 'N(0, 1)'], ['One variance', 'normal data', 'χ²', 'χ²(n − 1)'], ['Two variances', 'normal data', 'F', 'F(n₁ − 1, n₂ − 1)']] },
        { title: 'Decision outcomes', head: ['', 'H₀ true', 'H₀ false'], rows: [['Reject H₀', 'Type I error (α)', 'Correct (power 1 − β)'], ['Fail to reject H₀', 'Correct (1 − α)', 'Type II error (β)']] }],
      choose: { options: ['Paired t', 'Welch t', 'Pooled t'], questions: [['Are the two measurements on the same subjects?', [3, 0, 0], [0, 1, 1], 'Pair them.'], ['Could the groups have different spreads?', [0, 3, 0], [1, 0, 1], 'Welch makes no equal-variance assumption.'], ['Are the groups independent with similar variances (checked)?', [0, 1, 3], [1, 0, 0], 'Pooling gives more df.']] }
    },
    I: {
      adv: [['Controls false alarms', 'Type I rate fixed at α.'], ['Standardised', 'Same logic for many parameters.'], ['Objective rule', 'Decision fixed before the data.'], ['Plannable', 'Power analysis sets n.']],
      dis: [['Binary verdict', 'Hides effect size.'], ['Misread p-values', 'Not P(H₀ true).'], ['Assumptions', 'Normality, independence.'], ['Multiple testing', 'Many tests → false positives.']],
      lim: [['Small samples', 'Low power.'], ['Huge samples', 'Trivial effects become “significant”.'], ['Non-normal variances', 'χ²/F not robust.']],
      apps: [['Quality control', 'Mean/variance on target?'], ['A/B testing', 'Conversion proportions.'], ['Engineering trials', 'Paired before/after.'], ['Research', 'Comparing treatments.']]
    },
    J: {
      defs: [['p-value', `Probability, ${kw('assuming H₀ is true')}, of a result ${kw('at least as extreme')} as observed.`], ['Type I error', `${kw('Rejecting a true H₀')}; probability α.`], ['Power', `${kw('1 − β')}: probability of rejecting a false H₀.`]],
      two: [['When use t instead of z?', `<p>When ${kw('σ is unknown')} and estimated by s.</p>`], ['Why use a paired test for before/after data?', `<p>Removes ${kw('between-subject variation')}; the differences are the data.</p>`], ['What does “fail to reject H₀” mean?', `<p>${kw('Insufficient evidence')} against H₀ — not proof it is true.</p>`]],
      five: [['Carry out a one-sample t test (state hypotheses, statistic, critical value, decision).', '<p>Section G café example: t = 2.0, df 15, t₀.₀₅ = 1.753, reject.</p>'], ['Explain Type I/II errors and power with a sketch.', '<p>Two overlapping sampling distributions; α in H₀ tail, β under H₁ left of the critical value; n narrows both.</p>']],
      ten: [['Explain hypothesis testing and apply it to means, proportions and variances with worked examples.', '<p>Framework → errors and power → test selection table → worked z, t, paired, proportion, χ² examples (Section G) → p-value interpretation → assumptions and pitfalls.</p>']],
      numerical: [['x̄ = 108, μ₀ = 110, s = 10, n = 20, H₁: μ < 110, α = 0.01. Decision?', `<div class="calc">t = −2/(10/√20) = ${f(-2 / (10 / Math.sqrt(20)), 3)}; t₀.₀₁,₁₉ = −${f(VCS.dist.t.inv(0.99, 19), 3)} → <span class="hl">fail to reject</span> (p = ${f(VCS.dist.t.cdf(-2 / (10 / Math.sqrt(20)), 19), 3)})</div>`], ['Two-tailed z = 1.80. p-value?', `<div class="calc">2(1 − Φ(1.80)) = <span class="hl">${f(2 * (1 - VCS.dist.norm.cdf(1.8)), 4)}</span></div>`]],
      marks: '<ul class="mb-0"><li>Hypotheses with correct tail: 2.</li><li>Correct test and statistic: 3.</li><li>Critical value / p-value: 2.</li><li>Decision + contextual conclusion: 3.</li></ul>',
      keywords: ['null hypothesis', 'alternative', 'test statistic', 'critical region', 'p-value', 'significance level', 'Type I', 'Type II', 'power', 'degrees of freedom', 'one-tailed', 'two-tailed', 'paired', 'pooled', 'Welch', 'χ²', 'F']
    },
    K: [
      { t: 'mcq', q: 'A p-value of 0.03 at α = 0.05 means…', o: ['H₀ is true with probability 0.03', 'Reject H₀', 'Fail to reject H₀', 'The effect is large'], a: 1, why: 'p ≤ α → reject.', no: ['Misinterpretation.', null, 'p is below α.', 'p says nothing about size.'] },
      { t: 'num', q: 'z test: x̄ = 52, μ₀ = 50, σ = 6, n = 36. Value of z?', a: 2, tol: 0.001, why: '2/(6/6) = 2.' },
      { t: 'tf', q: 'True or false: failing to reject H₀ proves H₀ is true.', a: false, why: 'Only insufficient evidence against it.' },
      { t: 'fill', q: 'The probability of rejecting a false H₀ is called the ____ of the test.', a: ['power'], why: 'Power = 1 − β.' },
      { t: 'mcq', q: 'Which test fits weights of the same 8 people before and after a programme?', o: ['Pooled t', 'Welch t', 'Paired t', 'F test'], a: 2, why: 'Same subjects → paired.', no: ['Assumes independence.', 'Assumes independence.', null, 'Variances.'] },
      { t: 'num', q: 'Degrees of freedom for a pooled two-sample t with n₁ = 10, n₂ = 12?', a: 20, tol: 0, why: '10 + 12 − 2.' },
      { t: 'scn', q: 'A study of 200 000 users finds a 0.1% conversion lift with p = 0.001. Best interpretation?', o: ['Huge effect', 'Statistically significant but possibly too small to matter', 'Not significant', 'Type II error'], a: 1, why: 'Large n detects tiny effects; judge practical significance.', no: ['Effect size is small.', null, 'p is tiny.', 'No.'] },
      { t: 'mcq', q: 'Lowering α from 0.05 to 0.01 with the same n…', o: ['Lowers β', 'Raises β (less power)', 'Does not change β', 'Raises α'], a: 1, why: 'Smaller rejection region → harder to detect effects.', no: ['Opposite.', null, 'It does.', 'Nonsense.'] },
      { t: 'order', q: 'Order the steps of a hypothesis test.', o: ['State H₀, H₁ and α', 'Choose the test', 'Compute the statistic', 'Find the critical value or p-value', 'Decide and conclude in context'], why: 'Standard procedure.' },
      { t: 'match', q: 'Match the situation to the statistic.', o: [['Mean, σ known', 'z'], ['Mean, σ unknown', 't'], ['One variance', 'χ²'], ['Ratio of two variances', 'F']], why: 'Test selection.' },
      { t: 'tf', q: 'True or false: for the same |statistic|, a one-tailed p-value (in the predicted direction) is half the two-tailed one for z and t.', a: true, why: 'Symmetric distributions.' }
    ],
    L: { scenario: 'A product manager says an A/B test “proved” the new button has no effect because p = 0.3.', model: '<p>“The test asked: if the new button really made no difference, how often would we see a gap this big just by chance? About 30% of the time — so the data are perfectly ordinary under ‘no effect’ and we cannot claim the button helps. But that is not proof it does nothing. With a small sample, a real but modest improvement could easily hide in the noise — that risk is the <b>Type II error</b>, and our test may simply have had low <b>power</b>. Before concluding ‘no effect’, check how big an improvement this sample size could reliably detect, and look at the confidence interval for the difference.”</p>', checklist: ['p-value meaning', 'Fail to reject ≠ prove H₀', 'Type II error', 'Power and sample size', 'Effect size / confidence interval', 'Plain language'] },
    M: {
      myths: [['p is the probability H₀ is true.', 'It is P(data this extreme | H₀).', ''], ['p > 0.05 means no effect.', 'Absence of evidence ≠ evidence of absence.', ''], ['Significant means important.', 'Statistical vs practical significance.', ''], ['Choose one- or two-tailed after looking at data.', 'Decide before; switching inflates α.', ''], ['t and z are interchangeable.', 'For small n, t’s heavier tails matter.', '']],
      sheet: { def: 'Test H₀ against H₁ by comparing a standardised statistic with its null distribution; reject if p ≤ α.', flow: 'H₀/H₁/α → test → statistic → critical value / p → decision', points: ['z (σ known), t (σ unknown, df n − 1).', 'Paired t on differences; pooled vs Welch for independent groups.', 'Proportion z uses √(p₀(1 − p₀)/n).', 'χ² = (n − 1)s²/σ₀²; F = s₁²/s₂².', 'α = P(Type I); power = 1 − β.'], keywords: ['H₀', 'p-value', 'α', 'power', 'df'], formula: 'stat = (estimate − H₀ value)/SE' }
    }
  });
})();
