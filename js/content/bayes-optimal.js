/* VisualCS content — Bayes theorem, Bayes decision theory (posterior, decision regions, Bayes error, costs) and the Bayes optimal classifier vs MAP (sections A–M). Simulation: js/viz/bayes-optimal.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const N = VCS.dist.norm;
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const r6 = v => Math.round(v * 1e6) / 1e6;
  /** Two 1-D Gaussian classes. p1 = prior of class 1; c01 = cost of a false alarm (say 1 when 0), c10 = cost of a miss (say 0 when 1). */
  const DEF = { m0: 0, s0: 1, m1: 2.5, s1: 1, p1: 0.3, c01: 1, c10: 1 };
  const PRESETS = {
    equal: { name: 'Equal spreads', P: { ...DEF } },
    rare: { name: 'Rare class', P: { ...DEF, p1: 0.05 } },
    wide: { name: 'Unequal spreads', P: { ...DEF, s1: 2.2, p1: 0.4 } },
    costly: { name: 'Costly misses', P: { ...DEF, c10: 5 } }
  };
  const lpdf = (x, m, s) => -0.5 * ((x - m) / s) ** 2 - Math.log(s) - 0.5 * Math.log(2 * Math.PI);
  /** Joint densities [π₀f₀(x), π₁f₁(x)]. */
  const joint = (P, x) => [(1 - P.p1) * N.pdf(x, P.m0, P.s0), P.p1 * N.pdf(x, P.m1, P.s1)];
  /** Posterior P(class 1 | x). */
  const posterior = (P, x) => { const j = joint(P, x); return j[1] / (j[0] + j[1]); };
  /** Log discriminant: positive ⇒ the Bayes rule says class 1 (cost-weighted). */
  const g = (P, x) => Math.log(P.c10 * P.p1) + lpdf(x, P.m1, P.s1) - Math.log(P.c01 * (1 - P.p1)) - lpdf(x, P.m0, P.s0);
  /** Decision thresholds (roots of g) on [lo, hi]. */
  function cuts(P, lo = -10, hi = 14) {
    const out = [], h = 0.01;
    for (let x = lo; x < hi; x += h) {
      let a = x, b = x + h, ga = g(P, a), gb = g(P, b);
      if (ga === 0) { out.push(a); continue; }
      if (ga * gb < 0) { for (let k = 0; k < 60; k++) { const m = (a + b) / 2, gm = g(P, m); if (ga * gm <= 0) { b = m; gb = gm; } else { a = m; ga = gm; } } out.push((a + b) / 2); }
    }
    return out;
  }
  /** Intervals where the rule decides class 1. */
  function regions(P) {
    const c = cuts(P), pts = [-Infinity, ...c, Infinity], R = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], mid = a === -Infinity ? b - 1 : b === Infinity ? a + 1 : (a + b) / 2;
      if (g(P, isFinite(mid) ? mid : 0) > 0) R.push([a, b]);
    }
    return R;
  }
  const cdf = (x, m, s) => (x === Infinity ? 1 : x === -Infinity ? 0 : N.cdf(x, m, s));
  const mass = (R, m, s) => R.reduce((t, [a, b]) => t + cdf(b, m, s) - cdf(a, m, s), 0);
  /** Error and risk of a rule given its class-1 regions R. */
  function evaluate(P, R) {
    const fa = (1 - P.p1) * mass(R, P.m0, P.s0), miss = P.p1 * (1 - mass(R, P.m1, P.s1));
    return { fa: r6(fa), miss: r6(miss), error: r6(fa + miss), risk: r6(P.c01 * fa + P.c10 * miss) };
  }
  /** Bayes rule summary. */
  function bayes(P) { const c = cuts(P), R = regions(P); return { cuts: c.map(r4), R, ...evaluate(P, R) }; }
  /** A simple threshold rule "say 1 if x > t". */
  const thresholdRule = (P, t) => evaluate(P, [[t, Infinity]]);
  /** Closed-form threshold for equal spreads. */
  const closedForm = P => (P.m0 + P.m1) / 2 + P.s0 ** 2 * Math.log(P.c01 * (1 - P.p1) / (P.c10 * P.p1)) / (P.m1 - P.m0);
  /** Bayes theorem for a diagnostic test, as natural frequencies out of n. */
  function test(prev = 0.02, sens = 0.9, spec = 0.9, n = 1000) {
    const ill = prev * n, tp = sens * ill, fn = ill - tp, ok = n - ill, fp = (1 - spec) * ok, tn = ok - fp;
    return { n, ill, ok, tp: r4(tp), fn: r4(fn), fp: r4(fp), tn: r4(tn), ppv: r6(tp / (tp + fp)), npv: r6(tn / (tn + fn)), pPos: r6((tp + fp) / n) };
  }
  /** Bayes optimal classifier: weight each hypothesis's vote by its posterior. */
  const HYP = [{ h: 'h₁', post: 0.4, pred: '+' }, { h: 'h₂', post: 0.3, pred: '−' }, { h: 'h₃', post: 0.3, pred: '−' }];
  function optimal(H = HYP) {
    const vote = {}; H.forEach(x => { vote[x.pred] = r6((vote[x.pred] || 0) + x.post); });
    const best = Object.keys(vote).sort((a, b) => vote[b] - vote[a])[0], map = H.slice().sort((a, b) => b.post - a.post)[0];
    return { vote, optimal: best, map: map.h, mapPred: map.pred };
  }
  VCS.bdt = { DEF, PRESETS, joint, posterior, g, cuts, regions, evaluate, bayes, thresholdRule, closedForm, test, HYP, optimal, r4, r6 };

  VCS.defineTopic('bayes-optimal', {
    tagline: 'Before any model is trained there is a hard limit on how well <b>any</b> classifier can do. <b>Bayes theorem</b> turns class densities and priors into a <b>posterior</b>; picking the class with the larger posterior (weighted by the <b>cost</b> of each mistake) is the <b>Bayes decision rule</b>, and its error, the <b>Bayes error</b>, is the floor no model can beat.',
    A: {
      what: 'Bayes theorem says P(c | x) = p(x | c) P(c) / p(x): the posterior probability of class c after seeing feature x is the class-conditional density (likelihood) times the prior, normalised by the evidence p(x) = Σ_c p(x | c) P(c). The Bayes decision rule picks the class with the largest posterior — equivalently the largest π_c f_c(x). With costs λ (λ₁₀ for a miss, λ₀₁ for a false alarm) it says “class 1” when λ₁₀ π₁ f₁(x) &gt; λ₀₁ π₀ f₀(x). The points where the two sides are equal are the decision boundary. The expected error of this rule, ∫ min(π₀f₀, π₁f₁) dx, is the Bayes error: no classifier using x can do better. The Bayes optimal classifier extends the idea to learning: instead of trusting the single most probable hypothesis (MAP), it lets every hypothesis vote, weighted by its posterior.',
      why: 'It tells you what is achievable. If two classes overlap, even a perfect model makes mistakes, so chasing 100% accuracy is pointless. It explains why base rates matter (a 90%-accurate test for a rare disease gives mostly false positives), why thresholds should move with class priors and costs, and why averaging models (ensembles) often beats picking one. Naive Bayes, LDA/QDA and logistic regression are all approximations of this rule.',
      problem: 'Given what we know about each class and how common it is, decide the class of a new observation so that the expected error — or the expected cost — is as small as possible.',
      where: 'Medical screening, spam filtering, fraud alerts, quality control, speech and handwriting recognition, any classifier threshold tuning, model averaging and Bayesian ensembles.',
      happens: 'Model each class (f₀, f₁) → multiply by priors π₀, π₁ → normalise to posteriors → compare (with costs) → the crossing points are the thresholds → integrate the smaller curve to get the Bayes error → for learning, average hypotheses by posterior instead of picking one.',
      model: '<b>A doctor and a lab result:</b> a high reading is more typical of illness, but if the illness is rare, most high readings still come from healthy people. The doctor weighs “how typical is this reading for each group” against “how big is each group”, and leans towards caution if missing the illness is costly.',
      outcomes: ['Apply Bayes theorem with priors, likelihoods and evidence.', 'Use natural frequencies to see the base-rate effect.', 'Derive the Bayes decision rule and its threshold.', 'Compute the Bayes error and explain why it is a lower bound.', 'Shift a threshold for unequal priors and costs.', 'Contrast the Bayes optimal classifier with MAP and ML hypotheses.']
    },
    B: {
      title: 'A screening test that is “90% accurate”',
      story: 'A clinic screens 1000 people for a condition that 2% of them have. The test catches 90% of real cases and correctly clears 90% of healthy people. Of the 20 ill people, 18 test positive. Of the 980 healthy ones, 98 also test positive. So of 116 positive results only 18 are real — a positive test means a 15.5% chance of illness, not 90%. When a blood marker is used instead of a yes/no test, the clinic must choose a cut-off. The Bayes rule puts it where the weighted curves for “ill” and “healthy” cross; because missing a case is far worse than a follow-up test, the clinic moves the cut-off lower and accepts more false alarms.',
      life: [['🩺', 'Rare-disease test', 'Base rate dominates.'], ['📧', 'Spam filter', 'Posterior from word likelihoods.'], ['🌧️', 'Taking an umbrella', 'Cost of being wrong shifts the decision.'], ['🗳️', 'Asking several experts', 'Bayes optimal = weighted vote.'], ['🔍', 'Airport security', 'Low threshold: misses are expensive.']],
      tech: [['P(c)', 'Prior', ''], ['p(x | c)', 'Likelihood', ''], ['P(c | x)', 'Posterior', ''], ['x*', 'Decision threshold', ''], ['Bayes error', 'Irreducible error', '']],
      map: [['Group size', 'Prior', ''], ['How typical the reading is', 'Likelihood', ''], ['Chance of illness after the result', 'Posterior', ''], ['Cut-off', 'Decision boundary', '']],
      reality: 'Real class densities are unknown. Every practical classifier estimates them (generative: naive Bayes, LDA) or estimates the posterior directly (discriminative: logistic regression, neural networks). The Bayes rule is the target they approximate.'
    },
    C: {
      intro: 'From Bayes theorem to the decision rule.',
      math: `<div class="formula">P(c | x) = p(x | c) P(c) / p(x) &nbsp;&nbsp; p(x) = Σ_c p(x | c) P(c)</div>
        <div class="formula" style="font-size:1rem">decide 1 ⇔ λ₁₀ π₁ f₁(x) &gt; λ₀₁ π₀ f₀(x) &nbsp;&nbsp; equal σ: x* = (μ₀+μ₁)/2 + σ² ln(λ₀₁π₀ / λ₁₀π₁)/(μ₁−μ₀) &nbsp;&nbsp; Bayes error = ∫ min(π₀f₀, π₁f₁) dx</div>
        <div class="formula" style="font-size:1rem">Bayes optimal: argmax_v Σ_h P(v | h) P(h | D) &nbsp;&nbsp; MAP: h = argmax_h P(D | h) P(h) &nbsp;&nbsp; ML: argmax_h P(D | h)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Bayes decision pipeline', desc: 'Class densities and priors combine into joint densities; normalising gives posteriors; comparing them (with costs) gives the decision regions; the overlap that cannot be separated is the Bayes error.',
        nodes: [['f', 20, 30, 170, 56, 'Likelihoods f₀, f₁', 'class models', 'blue'], ['pi', 20, 140, 170, 56, 'Priors π₀, π₁', 'base rates', 'blue'], ['j', 240, 80, 170, 60, 'Joint πc·fc(x)', 'evidence = sum', 'purple'], ['post', 460, 80, 170, 60, 'Posterior P(c|x)', 'normalise', 'purple'], ['cost', 460, 0, 170, 50, 'Costs λ₀₁, λ₁₀', 'miss vs alarm', 'amber'], ['rule', 680, 80, 180, 60, 'Decision rule', 'threshold x*', 'green'], ['err', 910, 80, 170, 60, 'Bayes error', 'floor for any model', 'red']],
        edges: [['f', 'j', ''], ['pi', 'j', ''], ['j', 'post', ''], ['post', 'rule', ''], ['cost', 'rule', ''], ['rule', 'err', '']]
      },
      legend: [['purple', 'Probability'], ['green', 'Decision'], ['red', 'Lower bound']]
    },
    D: {
      intro: 'Start with 1000 people and a screening test, counted as natural frequencies. Then switch to a continuous reading x: watch the two class curves get weighted by their priors, turn into a posterior, and split the line into decision regions. Drag your own threshold to see that every other cut-off has a higher error, then make misses more costly.',
      whatif: 'Choose “Rare class”: the class-1 hump almost disappears after weighting and the threshold slides right. “Unequal spreads” gives two thresholds — the wide class wins on both sides. “Costly misses” moves the cut-off left: more false alarms, fewer misses, lower total cost.',
      reality: 'Thresholds are found by bisection on the log-discriminant; errors are exact areas under the normal curves (via the error function), not simulations.'
    },
    E: [
      ['Bayes theorem', 'Count natural frequencies: ill/healthy × positive/negative.', 'Base rates.', 'Probability', 'Prevalence, sensitivity, specificity', 'P(ill | +)', 'Continuous x.'],
      ['Class densities', 'Model how x is distributed in each class.', 'Likelihood.', 'Generative', 'μ, σ per class', 'f₀, f₁', 'Weight.'],
      ['Weight by priors', 'Multiply each density by its class prior.', 'Joint density.', 'Bayes numerator', 'π', 'π₀f₀, π₁f₁', 'Normalise.'],
      ['Posterior and regions', 'P(1 | x) = π₁f₁ / (π₀f₀ + π₁f₁); decide where it passes ½.', 'Decision boundary.', 'MAP rule', 'Joint', 'x*, regions', 'Error.'],
      ['Bayes error', 'Area under the smaller weighted curve.', 'Lower bound.', 'Integral', 'Rule', 'Error, any other threshold worse', 'Costs.'],
      ['Costs and model averaging', 'Weight mistakes by cost; vote over hypotheses by posterior.', 'Real decisions.', 'Risk', 'λ, P(h | D)', 'Shifted x*, optimal vote', 'Practice.']
    ],
    F: [
      { term: 'Bayes theorem', alias: ['bayes theorem', 'bayes rule', 'prior', 'likelihood', 'posterior', 'evidence', 'marginal likelihood'], def: 'P(c | x) = p(x | c) P(c) / p(x): posterior = likelihood × prior / evidence.', purpose: 'Update beliefs with data.', how: 'Multiply, then normalise so the posteriors sum to 1.', example: 'Prevalence 2%, sensitivity 90%, specificity 90% → P(ill | +) = 18/116 = 15.5%.', related: 'Naive Bayes', deep: '<p>The evidence p(x) is the same for every class, so it can be ignored when only comparing classes.</p>' },
      { term: 'Base-rate fallacy', alias: ['base rate', 'base rate fallacy', 'natural frequencies', 'positive predictive value', 'ppv', 'false positive paradox'], def: 'Ignoring the prior and reading P(+ | ill) as if it were P(ill | +).', purpose: 'Avoid over-reacting to tests for rare things.', how: 'Count out of 1000 people.', example: '90% sensitive test, 2% prevalence: most positives are false.', related: 'Bayes theorem', deep: '<p>PPV rises sharply with prevalence — re-testing positives raises the prior for the second test.</p>' },
      { term: 'Bayes decision rule', alias: ['bayes decision rule', 'bayes classifier', 'map decision', 'decision boundary', 'decision region', 'discriminant function', 'threshold'], def: 'Choose the class with the largest posterior (or largest πc fc(x)); boundaries are where these are equal.', purpose: 'Minimum-error classification.', how: 'Log-discriminant g(x) = ln π₁f₁ − ln π₀f₀; decide 1 if g &gt; 0.', example: 'μ = 0, 2.5, σ = 1, π₁ = 0.3: x* ≈ 1.589.', related: 'LDA / QDA', deep: '<p>Equal covariances give linear boundaries (LDA); unequal give quadratic ones (QDA), possibly with two cut-offs in 1-D.</p>' },
      { term: 'Bayes error', alias: ['bayes error', 'bayes error rate', 'irreducible error', 'bayes risk', 'optimal error'], def: 'The error of the Bayes rule, ∫ min(π₀f₀, π₁f₁) dx — the lowest possible error for these features.', purpose: 'Know when to stop tuning.', how: 'Integrate the smaller weighted density.', example: 'Default classes: ≈ 9.4%.', related: 'Bias–variance', deep: '<p>Only better features (more information) can lower it; a better model cannot.</p>' },
      { term: 'Cost-sensitive decisions', alias: ['loss matrix', 'cost matrix', 'misclassification cost', 'risk', 'expected cost', 'cost sensitive'], def: 'Minimise expected cost: decide 1 when λ₁₀π₁f₁ &gt; λ₀₁π₀f₀; equivalently posterior &gt; λ₀₁/(λ₀₁ + λ₁₀).', purpose: 'Real mistakes are not equally bad.', how: 'Posterior threshold = λ₀₁/(λ₀₁+λ₁₀).', example: 'Miss costs 5×: threshold on P(1 | x) drops from 0.5 to 1/6.', related: 'ROC curve', deep: '<p>Changing costs or priors moves along the same ROC curve; the best point depends on the cost ratio.</p>' },
      { term: 'Bayes optimal classifier vs MAP', alias: ['bayes optimal classifier', 'map hypothesis', 'maximum a posteriori', 'maximum likelihood hypothesis', 'gibbs classifier', 'model averaging', 'bayesian model averaging'], def: 'Predict argmax_v Σ_h P(v | h)P(h | D) — all hypotheses vote, weighted by posterior. MAP uses only the single most probable h; ML ignores the prior.', purpose: 'Best possible prediction given the hypothesis space and data.', how: 'Sum posterior weight per predicted label.', example: 'P(h₁)=0.4 says +, h₂, h₃ (0.3 each) say − → MAP says +, Bayes optimal says − (0.6).', related: 'Ensembles', deep: '<p>No other method using the same hypothesis space and prior does better on average. The Gibbs classifier (sample one h by posterior) has at most twice its expected error.</p>' }
    ],
    G: function () {
      const B = VCS.bdt, T = B.test(), P = DEF, S = B.bayes(P), alt = B.thresholdRule(P, 1.25), C = B.bayes({ ...DEF, c10: 5 }), O = B.optimal(), r = B.r4, keep = B.thresholdRule({ ...DEF, c10: 5 }, S.cuts[0]);
      return {
        intro: 'Screening test with prevalence 2%, sensitivity 90%, specificity 90%; then a reading x with healthy ~ N(0, 1), ill ~ N(2.5, 1), P(ill) = 0.3.',
        steps: [
          ['Natural frequencies', `<div class="calc">1000 people → ${T.ill} ill, ${T.ok} healthy\nill: ${T.tp} positive, ${T.fn} negative;  healthy: ${T.fp} positive, ${T.tn} negative</div>`],
          ['Posterior', `<div class="calc">P(ill | +) = ${T.tp} / (${T.tp} + ${T.fp}) = <span class="hl">${r(T.ppv * 100)}%</span>;  P(healthy | −) = ${r(T.npv * 100)}%</div>`],
          ['Threshold', `<div class="calc">x* = (0 + 2.5)/2 + 1² · ln(0.7/0.3) / 2.5 = 1.25 + ${r(Math.log(7 / 3) / 2.5)} = <span class="hl">${S.cuts[0]}</span></div>`],
          ['Bayes error', `<div class="calc">false alarms π₀·P(x &gt; x* | 0) = ${r(S.fa)}\nmisses π₁·P(x &lt; x* | 1) = ${r(S.miss)}\nBayes error = <span class="hl">${r(S.error)}</span>  (midpoint 1.25 would give ${r(alt.error)})</div>`],
          ['Costly misses', `<div class="calc">λ₁₀ = 5: x* = 1.25 + ln(0.7/1.5)/2.5 = ${C.cuts[0]};  posterior threshold 1/(1+5) = 0.1667\nrisk = <span class="hl">${r(C.risk)}</span> vs ${r(keep.risk)} if we kept x* = ${S.cuts[0]} (error rises to ${r(C.error)}, cost falls)</div>`],
          ['Bayes optimal vs MAP', `<div class="calc">P(h₁|D) = 0.4 → +;  P(h₂|D) = P(h₃|D) = 0.3 → −\nvotes: + ${O.vote['+']}, − ${O.vote['−']} → Bayes optimal <span class="hl">${O.optimal}</span>; MAP (${O.map}) says ${O.mapPred}</div>`]
        ],
        result: `<p>A positive screening result means only a <b>${r(T.ppv * 100)}%</b> chance of illness. For the reading x the best cut-off is <b>${S.cuts[0]}</b> with Bayes error <b>${r(S.error * 100)}%</b>; making misses 5× costlier moves it to ${C.cuts[0]}.</p>`,
        interpret: 'Priors and costs belong in every decision. No classifier on the same feature can beat the Bayes error; only more informative features can.',
        tryit: ['Two equally likely classes N(0, 1) and N(4, 1), equal costs. Threshold?', '<div class="calc">ln(1) = 0 → <span class="hl">x* = 2</span>, the midpoint</div>']
      };
    },
    H: {
      tables: [
        { title: 'Three ways to pick a prediction', head: ['', 'ML', 'MAP', 'Bayes optimal'], rows: [['Uses prior?', 'No', 'Yes', 'Yes'], ['Uses', 'Best-fitting h', 'Most probable h', 'All h, weighted'], ['Output', 'One hypothesis', 'One hypothesis', 'A prediction (may match no single h)'], ['Cost', 'Cheap', 'Cheap', 'Expensive (sum over h)'], ['Optimality', '—', '—', 'Best on average']] },
        { title: 'What moves the threshold', head: ['Change', 'Effect on x* (class 1 to the right)'], rows: [['Class 1 becomes rarer', 'Moves right (towards class 1)'], ['Misses cost more', 'Moves left'], ['False alarms cost more', 'Moves right'], ['Means further apart', 'Prior effect shrinks (σ²/(μ₁−μ₀))'], ['Unequal variances', 'Quadratic: can give two thresholds']] }
      ],
      choose: { options: ['Use 0.5 posterior threshold', 'Lower the threshold', 'Raise the threshold'], questions: [['Cancer screening where a miss is catastrophic', [0, 3, 0], [0, 1, 0], 'Misses cost more → lower.'], ['Spam filter where losing a real email is worse than seeing spam', [0, 0, 3], [0, 0, 1], 'False alarms cost more → raise.'], ['Equal costs, calibrated posteriors', [3, 0, 0], [1, 0, 0], 'Minimum error.']] }
    },
    I: {
      adv: [['Provably optimal', 'Minimum error / risk.'], ['Makes priors and costs explicit', 'Transparent decisions.'], ['Gives the floor', 'Bayes error.'], ['Unifies classifiers', 'NB, LDA, QDA, logistic regression.']],
      dis: [['Needs true densities', 'Unknown in practice.'], ['Density estimation is hard in high dimensions', 'Curse of dimensionality.'], ['Bayes optimal classifier is expensive', 'Sum over all hypotheses.']],
      lim: [['Priors may shift', 'Deployment base rates differ from training.'], ['Costs are often guesses', 'Sensitivity analysis needed.'], ['Assumes features are fixed', 'Bayes error depends on them.']],
      apps: [['Medical screening thresholds', ''], ['Fraud and spam filters', ''], ['Bayesian model averaging', ''], ['Benchmarking classifiers', '']]
    },
    J: {
      defs: [['Posterior', `${kw('P(c | x)')}: class probability after seeing x.`], ['Bayes error', `The ${kw('minimum achievable')} error for given features.`], ['Bayes optimal classifier', `${kw('Posterior-weighted vote')} of all hypotheses.`]],
      two: [['Why can a 90%-accurate test give mostly false positives?', `<p>Low ${kw('prior')}: false positives from the large healthy group outnumber true positives.</p>`], ['Effect of making misses costlier?', `<p>Posterior threshold drops to ${kw('λ₀₁/(λ₀₁+λ₁₀)')}; more cases called positive.</p>`], ['MAP vs ML?', `<p>MAP ${kw('includes the prior')}; ML does not.</p>`]],
      five: [['Derive the threshold for two equal-variance Gaussian classes with priors.', '<p>Set π₀f₀ = π₁f₁, take logs, solve the linear equation.</p>'], ['Show that the Bayes optimal prediction can differ from the MAP hypothesis’s prediction.', '<p>Section G: 0.4 vs 0.3 + 0.3.</p>']],
      ten: [['Explain the Bayes decision rule with costs, prove it minimises expected risk, compute the Bayes error for two Gaussian classes, and discuss how practical classifiers approximate it.', '<p>Pointwise minimisation of conditional risk; error integral; generative vs discriminative approximations.</p>']],
      numerical: [['Prevalence 1%, sensitivity 99%, specificity 95%. P(ill | +)?', '<div class="calc">0.0099 / (0.0099 + 0.0495) = <span class="hl">16.7%</span></div>'], ['λ₀₁ = 1, λ₁₀ = 3. Posterior threshold?', '<div class="calc">1/(1+3) = <span class="hl">0.25</span></div>']],
      marks: '<ul class="mb-0"><li>Bayes theorem: 2.</li><li>Rule/threshold: 3.</li><li>Error/risk: 3.</li><li>Optimal vs MAP: 2.</li></ul>',
      keywords: ['prior', 'likelihood', 'posterior', 'evidence', 'Bayes rule', 'decision boundary', 'Bayes error', 'loss matrix', 'MAP', 'Bayes optimal classifier']
    },
    K: [
      { t: 'mcq', q: 'In P(c | x) = p(x | c)P(c)/p(x), the term p(x | c) is the…', o: ['Prior', 'Likelihood', 'Posterior', 'Evidence'], a: 1, why: 'Class-conditional density.', no: ['P(c).', null, 'Left side.', 'p(x).'] },
      { t: 'num', q: 'Prevalence 10%, sensitivity 80%, specificity 90%. P(ill | +) to 2 decimals?', a: 0.47, tol: 0.01, why: '0.08 / (0.08 + 0.09) = 0.4706.' },
      { t: 'tf', q: 'True or false: a better learning algorithm can push the error below the Bayes error on the same features.', a: false, why: 'Bayes error is a floor.' },
      { t: 'num', q: 'Equal priors and costs, N(1, 1) vs N(5, 1). Threshold x*?', a: 3, tol: 0, why: 'Midpoint.' },
      { t: 'mcq', q: 'Class 1 becomes rarer (π₁ falls). The threshold x* (class 1 on the right)…', o: ['Moves left', 'Moves right', 'Stays', 'Disappears'], a: 1, why: 'Need stronger evidence for a rare class.', no: ['Opposite.', null, 'ln(π₀/π₁) changes.', 'Still exists.'] },
      { t: 'num', q: 'Miss cost 4, false-alarm cost 1. Posterior threshold for “class 1”?', a: 0.2, tol: 0.001, why: '1/(1+4).' },
      { t: 'scn', q: 'Hypotheses: h₁ (posterior 0.45) predicts A; h₂, h₃ (0.3, 0.25) predict B. Bayes optimal prediction?', o: ['A', 'B', 'Tie', 'Cannot tell'], a: 1, why: 'B gets 0.55.', no: ['That is MAP.', null, '0.55 vs 0.45.', 'It can.'] },
      { t: 'mcq', q: 'Two classes with unequal variances in 1-D can have…', o: ['No boundary ever', 'Up to two thresholds (quadratic boundary)', 'Only a linear boundary', 'Infinitely many thresholds'], a: 1, why: 'Log-ratio is quadratic in x.', no: ['They cross.', null, 'Only for equal variances.', 'A quadratic has at most two roots.'] },
      { t: 'fill', q: 'MAP stands for maximum a ____.', a: ['posteriori', 'posterior'], why: 'Maximum a posteriori.' },
      { t: 'order', q: 'Order the steps of the Bayes decision rule.', o: ['Model class likelihoods', 'Multiply by priors', 'Normalise to posteriors (optionally weight by costs)', 'Pick the class with the larger value'], why: 'Pipeline.' },
      { t: 'match', q: 'Match.', o: [['ML hypothesis', 'Ignores the prior'], ['MAP hypothesis', 'Most probable single h'], ['Bayes optimal', 'Posterior-weighted vote'], ['Gibbs classifier', 'Samples one h at random by posterior']], why: 'Definitions.' }
    ],
    L: { scenario: 'A product owner says “our fraud model is 99% accurate, why are most alerts false?” Explain and suggest a fix.', model: '<p>“Fraud is rare — say 0.5% of transactions. Even a model that catches most fraud and wrongly flags only 1% of good transactions will flag about <b>twice as many good ones</b> as fraudulent ones, because the good group is 200 times bigger. That is <b>Bayes theorem</b>: the <b>posterior</b> depends on the <b>prior</b>. Accuracy hides it. We should look at <b>precision</b>, and choose the alert threshold from the <b>costs</b>: if a missed fraud costs 50× an analyst’s check, flag when P(fraud | x) &gt; 1/51. Better <b>features</b> are the only way to lower the overlap itself — the <b>Bayes error</b>.”</p>', checklist: ['Base rate', 'Posterior vs likelihood', 'Precision not accuracy', 'Cost-based threshold', 'Bayes error limits'] },
    M: {
      myths: [['P(+ | ill) = P(ill | +).', 'Confuses likelihood and posterior.', ''], ['A threshold of 0.5 is always right.', 'Only for equal costs and calibrated posteriors.', ''], ['Enough data gives 100% accuracy.', 'Not if classes overlap.', ''], ['MAP is the best prediction.', 'Bayes optimal averages.', ''], ['Priors are optional.', 'They change decisions.', '']],
      sheet: { def: 'Posterior = likelihood × prior / evidence; pick the largest (cost-weighted); its error is the floor.', flow: 'f₀, f₁ → ×π → normalise → compare (×λ) → x* → Bayes error', points: ['Base rates matter.', 'x* = midpoint + σ² ln(λ₀₁π₀/λ₁₀π₁)/(μ₁−μ₀).', 'Posterior threshold λ₀₁/(λ₀₁+λ₁₀).', 'Bayes error = ∫ min(π₀f₀, π₁f₁).', 'Bayes optimal = weighted vote.'], keywords: ['prior', 'posterior', 'Bayes error', 'MAP', 'Bayes optimal'], formula: 'P(c|x) ∝ p(x|c)P(c)' }
    }
  });
})();
