/* VisualCS content — discrete distributions: Bernoulli trials, binomial, geometric (memoryless), negative binomial and hypergeometric (sampling without replacement), each simulated and compared with its exact pmf (sections A–M). Simulation: js/viz/discrete-distributions.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const lg = x => VCS.dist.lgamma(x);
  const lC = (n, k) => (k < 0 || k > n ? -Infinity : lg(n + 1) - lg(k + 1) - lg(n - k + 1));
  const PMF = {
    binom: (x, n, p) => Math.exp(lC(n, x) + x * Math.log(p) + (n - x) * Math.log(1 - p)),
    geom: (x, p) => (x < 1 ? 0 : Math.pow(1 - p, x - 1) * p),
    negbin: (x, r, p) => (x < r ? 0 : Math.exp(lC(x - 1, r - 1) + r * Math.log(p) + (x - r) * Math.log(1 - p))),
    hyper: (x, N, K, n) => Math.exp(lC(K, x) + lC(N - K, n - x) - lC(N, n)),
    pois: (x, l) => Math.exp(x * Math.log(l) - l - lg(x + 1))
  };
  const MOM = {
    binom: (n, p) => [n * p, n * p * (1 - p)], geom: p => [1 / p, (1 - p) / (p * p)], negbin: (r, p) => [r / p, r * (1 - p) / (p * p)],
    hyper: (N, K, n) => [n * K / N, n * (K / N) * (1 - K / N) * (N - n) / (N - 1)], pois: l => [l, l]
  };
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  /** Real experiments: Bernoulli trials until the r-th success; urn draws without replacement. */
  function trialsUntil(r, p, rand) { let n = 0, s = 0; while (s < r) { n++; if (rand() < p) s++; } return n; }
  function urn(N, K, n, rand) { const a = Array.from({ length: N }, (_, i) => i < K); for (let i = 0; i < n; i++) { const j = i + Math.floor(rand() * (N - i)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n).filter(Boolean).length; }
  function simulate(kind, args, runs = 2000, seed = 5) {
    const rand = rng(seed), xs = [];
    for (let k = 0; k < runs; k++) xs.push(kind === 'geom' ? trialsUntil(1, args.p, rand) : kind === 'negbin' ? trialsUntil(args.r, args.p, rand) : kind === 'hyper' ? urn(args.N, args.K, args.n, rand) : Array.from({ length: args.n }, () => rand() < args.p).filter(Boolean).length);
    const mean = xs.reduce((s, x) => s + x, 0) / runs, v = xs.reduce((s, x) => s + (x - mean) ** 2, 0) / (runs - 1);
    const freq = {}; xs.forEach(x => { freq[x] = (freq[x] || 0) + 1; });
    return { xs, mean, v, freq, runs };
  }
  /** Memorylessness of the geometric: P(X > s + t | X > s) vs P(X > t), from samples. */
  function memoryless(xs, s, t) { const gtS = xs.filter(x => x > s), cond = gtS.filter(x => x > s + t).length / gtS.length, base = xs.filter(x => x > t).length / xs.length; return { cond, base, n: gtS.length }; }
  /* Scenario: QR tickets from a printer; each is defective with p = 0.1. A batch of 50 contains 6 defective; an inspector samples 10. */
  const SC = { p: 0.1, r: 3, N: 50, K: 6, n: 10 };
  VCS.ddist = { PMF, MOM, rng, trialsUntil, urn, simulate, memoryless, SC };

  VCS.defineTopic('discrete-distributions', {
    tagline: 'Count things that happen in <b>Bernoulli trials</b>: how many successes in n tries (<b>binomial</b>), how many tries until the first success (<b>geometric</b>, memoryless) or the r-th (<b>negative binomial</b>), and how many defectives in a sample drawn <b>without replacement</b> (<b>hypergeometric</b>). Each one is simulated from real random experiments and matched to its formula.',
    A: {
      what: 'A discrete random variable takes countable values with a probability mass function (pmf) p(x) = P(X = x), mean E[X] = Σ x p(x) and variance Var(X) = E[X²] − E[X]². Many arise from Bernoulli trials — independent trials each succeeding with probability p. The binomial B(n, p) counts successes in a fixed number n of trials: P(X = x) = C(n, x) pˣ(1 − p)ⁿ⁻ˣ, mean np, variance np(1 − p). The geometric distribution counts trials until the first success: P(X = x) = (1 − p)ˣ⁻¹ p for x = 1, 2, …, mean 1/p, variance (1 − p)/p²; it is memoryless — having already failed s times does not change the chance of needing t more. The negative binomial counts trials until the r-th success: P(X = x) = C(x − 1, r − 1) pʳ(1 − p)ˣ⁻ʳ for x ≥ r, mean r/p, variance r(1 − p)/p²; it is a sum of r independent geometrics. The hypergeometric distribution counts successes when n items are drawn without replacement from N items of which K are successes: P(X = x) = C(K, x) C(N − K, n − x) / C(N, n), mean nK/N, variance n(K/N)(1 − K/N)(N − n)/(N − 1) — the binomial variance times the finite-population correction. When N is large compared with n, hypergeometric ≈ binomial; when n is large and p small, binomial ≈ Poisson(np).',
      why: 'Quality inspection, reliability, retries in networks, sampling from finite lots, A/B tests and queueing all need the right counting model; choosing binomial when sampling without replacement, or forgetting memorylessness, gives wrong probabilities.',
      problem: 'Compute probabilities, means and variances for counts arising from repeated trials or from sampling a finite population.',
      where: 'Acceptance sampling and quality control, network retransmissions (geometric), sales calls until k orders (negative binomial), card games and lotteries (hypergeometric), audits of finite batches.',
      happens: 'Identify the experiment (fixed trials? until a success? without replacement?) → choose the distribution → parameters → pmf, cdf, mean, variance → check with simulation or data.',
      model: '<b>Inspecting printed tickets:</b> test tickets one at a time until the first faulty one (geometric) or the third (negative binomial); or pull 10 from a box of 50 that holds 6 faulty ones and count them (hypergeometric) — unlike rolling a die, each pull changes what is left in the box.',
      outcomes: ['Identify which discrete distribution fits a situation.', 'Compute pmf values, means and variances.', 'Explain and verify memorylessness of the geometric.', 'Relate negative binomial to geometric.', 'Use the finite-population correction.', 'Approximate hypergeometric by binomial and binomial by Poisson.']
    },
    B: {
      title: 'Faulty QR tickets',
      story: 'A ticket printer produces faulty QR codes 10% of the time. An inspector scans tickets until the first faulty one: the number scanned is geometric with mean 1/0.1 = 10. If the inspector instead waits for the third faulty ticket the count is negative binomial with mean 3/0.1 = 30 — exactly three geometric waits added together. Simulating 2,000 inspectors gives averages and histograms that sit on top of the formulas. Then a box of 50 tickets is known to contain 6 faulty ones; the inspector samples 10 without putting any back. The number of faulty ones is hypergeometric: mean 10 × 6/50 = 1.2, and its variance is smaller than the binomial’s by the factor (50 − 10)/(50 − 1) because each draw leaves fewer faulty tickets. Finally the simulation confirms memorylessness: among inspectors who have already scanned 5 good tickets, the chance of needing more than 5 more equals the original chance of needing more than 5.',
      life: [['🎟️', 'Scanning tickets until a bad one', 'Geometric.'], ['📞', 'Sales calls until the third sale', 'Negative binomial.'], ['🃏', 'Drawing cards without replacement', 'Hypergeometric.'], ['🎯', 'Fixed number of free throws', 'Binomial.'], ['🎲', 'A die has no memory', 'Memoryless.']],
      tech: [['pmf', 'P(X = x)', ''], ['Bernoulli trial', 'Success with p', ''], ['Geometric', 'Trials to 1st success', ''], ['Negative binomial', 'Trials to r-th success', ''], ['Hypergeometric', 'Without replacement', '']],
      map: [['Scan until bad', 'Geometric', ''], ['Until 3rd bad', 'Negative binomial', ''], ['Pull from box', 'Hypergeometric', ''], ['Fixed scans', 'Binomial', '']],
      reality: 'Some textbooks define the geometric and negative binomial by the number of failures before the success instead of the number of trials; the shapes are identical but means shift by 1 (or by r). Always check which convention a formula uses.'
    },
    C: {
      intro: 'Four counting models.',
      math: `<div class="formula">Geom: (1 − p)ˣ⁻¹p, μ = 1/p, σ² = (1 − p)/p² &nbsp;&nbsp; NegBin: C(x − 1, r − 1)pʳ(1 − p)ˣ⁻ʳ, μ = r/p, σ² = r(1 − p)/p²</div>
        <div class="formula" style="font-size:1rem">Hyper: C(K, x)C(N − K, n − x)/C(N, n), μ = nK/N, σ² = n(K/N)(1 − K/N)·(N − n)/(N − 1) &nbsp;&nbsp; Binom: C(n, x)pˣ(1 − p)ⁿ⁻ˣ</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Choosing a discrete distribution', desc: 'Bernoulli trials with a fixed count give the binomial; waiting for the first or r-th success gives geometric or negative binomial; drawing without replacement from a finite population gives the hypergeometric; rare events in many trials give the Poisson.',
        nodes: [['b', 10, 70, 160, 60, 'Bernoulli trials', 'success prob p', 'slate'], ['bi', 230, 10, 190, 50, 'Binomial', 'fixed n trials', 'blue'], ['g', 230, 75, 190, 50, 'Geometric', 'until 1st success', 'purple'], ['nb', 230, 140, 190, 50, 'Negative binomial', 'until r-th success', 'purple'], ['h', 500, 10, 200, 50, 'Hypergeometric', 'no replacement', 'amber'], ['po', 500, 140, 200, 50, 'Poisson', 'rare events, λ = np', 'green'], ['m', 780, 75, 300, 50, 'Memoryless', 'only the geometric (discrete)', 'red']],
        edges: [['b', 'bi', ''], ['b', 'g', ''], ['b', 'nb', ''], ['h', 'bi', 'N large'], ['bi', 'po', 'n large, p small'], ['g', 'nb', 'sum of r'], ['g', 'm', '']]
      },
      legend: [['blue', 'Fixed trials'], ['purple', 'Waiting times'], ['amber', 'Finite population'], ['green', 'Rare events']]
    },
    D: {
      intro: 'Watch Bernoulli trials happen one by one, then 2,000 simulated inspectors: histograms of trials until the first and the r-th faulty ticket against the geometric and negative binomial formulas, urn draws without replacement against the hypergeometric (with the binomial for comparison), and a direct check of memorylessness. Change p and r.',
      whatif: 'Raise p: waits shrink and the histograms pile up near the left. Raise r: the negative binomial becomes more symmetric (it is a sum of r geometrics, so the central limit theorem kicks in).',
      reality: 'Every histogram comes from simulated random experiments; every curve from the exact pmf.'
    },
    E: [
      ['Bernoulli trials', 'Independent successes with probability p.', 'Building block.', 'Independence', 'p', 'Trial sequence', 'Count.'],
      ['Geometric', 'Trials until the first success.', 'Waiting times.', 'Geometric law', 'p', 'pmf, 1/p', 'Sum.'],
      ['Negative binomial', 'Trials until the r-th success.', 'Longer waits.', 'Sum of geometrics', 'r, p', 'pmf, r/p', 'Finite pop.'],
      ['Hypergeometric', 'Draws without replacement.', 'Finite lots.', 'FPC', 'N, K, n', 'pmf, nK/N', 'Memory.'],
      ['Memorylessness', 'P(X > s + t | X > s) = P(X > t).', 'No ageing.', 'Memoryless property', 'Samples', 'Check', 'Summary.'],
      ['Summary', 'Means, variances, approximations.', 'Pick the right model.', 'Approximation', 'All', 'Table', 'Apply.']
    ],
    F: [
      { term: 'Probability mass function', alias: ['pmf', 'probability mass function', 'discrete random variable', 'expected value', 'variance'], def: 'p(x) = P(X = x) for a discrete random variable.', purpose: 'Describe the distribution.', how: 'Σ p(x) = 1; μ = Σ x p(x).', example: 'Geometric p(3) = 0.9²·0.1 = 0.081.', related: 'cdf', deep: '<p>Var(X) = E[X²] − μ².</p>' },
      { term: 'Geometric distribution', alias: ['geometric', 'geometric distribution', 'first success', 'memoryless', 'memorylessness'], def: 'Trials until the first success: (1 − p)ˣ⁻¹p.', purpose: 'Waiting times in discrete steps.', how: 'Mean 1/p, variance (1 − p)/p².', example: 'Mean 10 scans when p = 0.1.', related: 'Exponential', deep: '<p>The only memoryless discrete distribution.</p>' },
      { term: 'Negative binomial', alias: ['negative binomial', 'pascal distribution', 'r-th success'], def: 'Trials until the r-th success.', purpose: 'Waiting for several successes.', how: 'C(x − 1, r − 1)pʳ(1 − p)ˣ⁻ʳ, mean r/p.', example: 'Mean 30 scans for 3 faults.', related: 'Geometric', deep: '<p>Sum of r independent geometrics; also used for over-dispersed counts.</p>' },
      { term: 'Hypergeometric distribution', alias: ['hypergeometric', 'hypergeometric distribution', 'without replacement', 'finite population correction', 'fpc'], def: 'Successes in n draws without replacement from N with K successes.', purpose: 'Finite lots, audits, cards.', how: 'C(K, x)C(N − K, n − x)/C(N, n).', example: 'P(0 faulty in 10 of 50 with 6 faulty).', related: 'Binomial', deep: '<p>Variance has the factor (N − n)/(N − 1).</p>' },
      { term: 'Binomial distribution', alias: ['binomial', 'binomial distribution', 'bernoulli trial', 'bernoulli'], def: 'Successes in n independent trials.', purpose: 'Fixed-count experiments.', how: 'C(n, x)pˣ(1 − p)ⁿ⁻ˣ, mean np.', example: 'Faulty among 10 independent tickets.', related: 'Poisson', deep: '<p>Approximates the hypergeometric when N ≫ n.</p>' },
      { term: 'Poisson approximation', alias: ['poisson', 'poisson distribution', 'poisson approximation', 'rare events'], def: 'Binomial with large n and small p ≈ Poisson(λ = np).', purpose: 'Rare events.', how: 'e^(−λ)λˣ/x!.', example: 'Defects per 1,000 tickets.', related: 'Exponential', deep: '<p>Mean = variance = λ.</p>' }
    ],
    G: function () {
      const Dd = VCS.ddist, S = Dd.SC, g = Dd.simulate('geom', S), nb = Dd.simulate('negbin', S), hy = Dd.simulate('hyper', S), mem = Dd.memoryless(g.xs, 5, 5);
      const [hm, hv] = Dd.MOM.hyper(S.N, S.K, S.n), [bm, bv] = Dd.MOM.binom(S.n, S.K / S.N);
      return {
        intro: 'p = 0.1 faulty; r = 3; a box of N = 50 with K = 6 faulty, sample n = 10. 2,000 simulated inspectors each.',
        steps: [
          ['Geometric', `<div class="calc">P(X = 3) = 0.9² × 0.1 = ${Dd.PMF.geom(3, S.p).toFixed(4)}\nμ = 1/0.1 = 10, σ² = 0.9/0.01 = 90\nsimulated mean ${g.mean.toFixed(2)}, variance ${g.v.toFixed(1)}</div>`],
          ['Negative binomial (r = 3)', `<div class="calc">P(X = 20) = C(19, 2) 0.1³ 0.9¹⁷ = ${Dd.PMF.negbin(20, 3, S.p).toFixed(4)}\nμ = 3/0.1 = 30, σ² = 3 × 0.9/0.01 = 270\nsimulated mean ${nb.mean.toFixed(2)}, variance ${nb.v.toFixed(0)}</div>`],
          ['Hypergeometric', `<div class="calc">P(X = 0) = C(6,0)C(44,10)/C(50,10) = ${Dd.PMF.hyper(0, S.N, S.K, S.n).toFixed(4)}  (binomial: ${Dd.PMF.binom(0, S.n, S.K / S.N).toFixed(4)})\nμ = 10 × 6/50 = ${hm}, σ² = ${hv.toFixed(4)} vs binomial ${bv.toFixed(4)} (factor 40/49 = ${(40 / 49).toFixed(4)})\nsimulated mean ${hy.mean.toFixed(3)}, variance ${hy.v.toFixed(3)}</div>`],
          ['Memorylessness', `<div class="calc">P(X > 10 | X > 5) = ${mem.cond.toFixed(3)} (from ${mem.n} runs)\nP(X > 5) = ${mem.base.toFixed(3)}   exact 0.9⁵ = ${Math.pow(0.9, 5).toFixed(3)}</div>`]
        ],
        result: `<p>Simulated means ${g.mean.toFixed(2)}, ${nb.mean.toFixed(2)} and ${hy.mean.toFixed(2)} match 10, 30 and 1.2; sampling without replacement shrinks the variance to ${hv.toFixed(3)} from ${bv.toFixed(3)}.</p>`,
        interpret: 'The waiting-time models only need p; the hypergeometric needs the whole population because each draw changes what remains.',
        tryit: ['P(first success on trial 4) with p = 0.2?', '<div class="calc">0.8³ × 0.2 = <span class="hl">0.1024</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Which distribution?', head: ['Situation', 'Distribution', 'Mean', 'Variance'], rows: [['Successes in n independent trials', 'Binomial', 'np', 'np(1 − p)'], ['Trials until first success', 'Geometric', '1/p', '(1 − p)/p²'], ['Trials until r-th success', 'Negative binomial', 'r/p', 'r(1 − p)/p²'], ['Successes in n draws without replacement', 'Hypergeometric', 'nK/N', 'n(K/N)(1 − K/N)(N − n)/(N − 1)'], ['Count of rare events in an interval', 'Poisson', 'λ', 'λ']] },
        { title: 'Approximations', head: ['Exact', 'Approximation', 'When'], rows: [['Hypergeometric', 'Binomial(n, K/N)', 'n ≤ 5% of N'], ['Binomial', 'Poisson(np)', 'n ≥ 20, p ≤ 0.05'], ['Binomial', 'Normal(np, np(1 − p))', 'np and n(1 − p) ≥ 5'], ['Negative binomial', 'Normal', 'r large']] }
      ],
      choose: { options: ['Geometric', 'Hypergeometric', 'Binomial'], questions: [['Number of attempts until a password guess succeeds (p fixed)', [3, 0, 0], [1, 0, 0], 'First success.'], ['Defective chips in 5 drawn from a tray of 20 with 3 defective', [0, 3, 1], [0, 1, 0], 'No replacement.'], ['Heads in 12 coin tosses', [0, 0, 3], [0, 0, 1], 'Fixed n.']] }
    },
    I: {
      adv: [['Exact probabilities', 'No approximation needed.'], ['Simple parameters', 'p, r, N, K, n.'], ['Building blocks', 'For queues, reliability, tests.'], ['Approximations', 'Poisson and normal shortcuts.']],
      dis: [['Assumptions', 'Independence and constant p.'], ['Conventions differ', 'Trials vs failures.'], ['Large factorials', 'Need logs.']],
      lim: [['Real p varies', 'Over-dispersion.'], ['Dependence', 'Breaks binomial.'], ['Unknown N', 'Hypergeometric needs it.']],
      apps: [['Quality control', ''], ['Network retries', ''], ['Audits and lotteries', ''], ['A/B testing', '']]
    },
    J: {
      defs: [['Geometric distribution', `Number of trials until the ${kw('first success')}.`], ['Negative binomial', `Number of trials until the ${kw('r-th success')}.`], ['Hypergeometric', `Successes in draws ${kw('without replacement')}.`]],
      two: [['State the memoryless property.', `<p>${kw('P(X > s + t | X > s) = P(X > t)')}.</p>`], ['When does hypergeometric ≈ binomial?', `<p>When the population is ${kw('much larger')} than the sample.</p>`], ['Relation between geometric and negative binomial?', `<p>NegBin(r) is a ${kw('sum of r geometrics')}.</p>`]],
      five: [['A call centre converts 15% of calls. Find P(first sale on the 5th call) and the expected number of calls for 4 sales.', '<p>0.85⁴ × 0.15 ≈ 0.0783; 4/0.15 ≈ 26.7.</p>'], ['A lot of 40 has 5 defectives; 8 are inspected. Find P(at most 1 defective) and compare with the binomial.', '<p>Hypergeometric sums vs binomial(8, 0.125).</p>']],
      ten: [['Derive mean and variance of the geometric distribution, prove memorylessness, and apply geometric, negative binomial and hypergeometric models to a quality-inspection scenario.', '<p>Series sums; conditional probability; numbers.</p>']],
      numerical: [['Geometric p = 0.25: P(X = 3)?', '<div class="calc">0.75² × 0.25 = <span class="hl">0.1406</span></div>'], ['Hypergeometric N = 20, K = 4, n = 5: mean?', '<div class="calc">5 × 4/20 = <span class="hl">1</span></div>']],
      marks: '<ul class="mb-0"><li>Model choice: 2.</li><li>Formula and calculation: 5.</li><li>Interpretation: 3.</li></ul>',
      keywords: ['pmf', 'Bernoulli', 'binomial', 'geometric', 'memoryless', 'negative binomial', 'hypergeometric', 'without replacement', 'finite population correction', 'Poisson']
    },
    K: [
      { t: 'num', q: 'Geometric with p = 0.2: P(X = 2)?', a: 0.16, tol: 0.0001, why: '0.8 × 0.2.' },
      { t: 'num', q: 'Negative binomial r = 4, p = 0.25: mean number of trials?', a: 16, tol: 0, why: 'r/p.' },
      { t: 'mcq', q: 'Drawing 5 cards from a deck and counting hearts follows…', o: ['Binomial', 'Hypergeometric', 'Geometric', 'Poisson'], a: 1, why: 'Without replacement.', no: ['Would need replacement.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: the geometric distribution is memoryless.', a: true, why: 'P(X > s + t | X > s) = P(X > t).' },
      { t: 'num', q: 'Hypergeometric N = 50, K = 10, n = 5: mean?', a: 1, tol: 0, why: '5 × 10/50.' },
      { t: 'mcq', q: 'The finite population correction factor is…', o: ['(N − n)/(N − 1)', 'n/N', '1 − p', 'N/n'], a: 0, why: 'Multiplies the binomial variance.', no: [null, 'Sampling fraction.', 'No.', 'No.'] },
      { t: 'fill', q: 'The number of trials until the r-th success has a ____ binomial distribution.', a: ['negative'], why: 'Negative binomial.' },
      { t: 'scn', q: 'A batch of 10,000 has 2% defective; you inspect 20. Hypergeometric or binomial?', o: ['Must use hypergeometric', 'Binomial is an excellent approximation', 'Geometric', 'Poisson only'], a: 1, why: 'n ≪ N.', no: ['Exact but unnecessary.', null, 'No.', 'Also OK but binomial is closer.'] },
      { t: 'num', q: 'Geometric p = 0.1: variance?', a: 90, tol: 0.001, why: '(1 − p)/p².' },
      { t: 'order', q: 'Order the steps for modelling a count.', o: ['Describe the experiment (fixed trials, waiting, or no replacement)', 'Choose the distribution', 'Identify its parameters', 'Compute pmf, mean and variance', 'Check against data or simulation'], why: 'Model first, then compute.' },
      { t: 'match', q: 'Match.', o: [['Until first success', 'Geometric'], ['Until r-th success', 'Negative binomial'], ['Without replacement', 'Hypergeometric'], ['Fixed n trials', 'Binomial']], why: 'Models.' },
      { t: 'tf', q: 'True or false: hypergeometric variance is larger than the binomial variance with p = K/N.', a: false, why: 'Smaller by the FPC.' }
    ],
    L: { scenario: 'Explain to a QA engineer which distribution to use for different inspection questions.', model: '<p>“If you inspect a <b>fixed number</b> of independent items, the count of faults is <b>binomial</b>. If you inspect <b>until the first fault</b>, the number inspected is <b>geometric</b> with mean 1/p — and it’s <b>memoryless</b>. Until the <b>r-th fault</b>: <b>negative binomial</b>, mean r/p. If you sample a <b>finite batch without replacement</b>, use the <b>hypergeometric</b>; its variance is smaller by (N − n)/(N − 1), and for a huge batch the binomial is a fine approximation.”</p>', checklist: ['Binomial', 'Geometric', 'Memoryless', 'Negative binomial', 'Hypergeometric', 'FPC', 'Approximation'] },
    M: {
      myths: [['After many failures a success is “due”.', 'Memoryless: the chance does not change.', ''], ['Sampling without replacement is binomial.', 'It is hypergeometric (approx. binomial only if N ≫ n).', ''], ['All geometric formulas agree.', 'Trials vs failures conventions differ by 1.', ''], ['Variance of counts is always np(1 − p).', 'Finite population and waiting-time models differ.', ''], ['Poisson needs a fixed n.', 'It models rare events per interval.', '']],
      sheet: { def: 'Counting models for Bernoulli trials and finite populations.', flow: 'experiment → model → pmf → mean, variance → check', points: ['Geom: (1 − p)ˣ⁻¹p, μ = 1/p.', 'NegBin: μ = r/p.', 'Hyper: μ = nK/N with FPC.', 'Memoryless geometric.', 'Approximations.'], keywords: ['geometric', 'negative binomial', 'hypergeometric', 'memoryless', 'FPC'], formula: 'P(X = x) = C(K, x)C(N − K, n − x)/C(N, n)' }
    }
  });
})();
