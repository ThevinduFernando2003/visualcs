/* VisualCS content — model explainability with Shapley values (SHAP): coalitions, exact Shapley formula, permutation sampling, waterfall, beeswarm, dependence plots and global importance (sections A–M). Simulation: js/viz/shap-explainability.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const NAMES = ['income', 'debt ratio', 'late payments', 'age'], SHORT = ['inc', 'debt', 'late', 'age'], M = 4, FACT = [1, 1, 2, 6, 24];
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  /** 200 background applicants: income (k), debt ratio, late payments, age. */
  function background(seed = 11) {
    const g = VCS.rng(seed), B = [];
    for (let i = 0; i < 200; i++) B.push([Math.round(cl(g.normal(55, 15), 15, 120)), Math.round(cl(g.normal(0.35, 0.12), 0.02, 0.9) * 100) / 100, Math.min(6, Math.floor(-Math.log(1 - g.next()))), Math.round(cl(g.normal(40, 11), 21, 75))]);
    return B;
  }
  /** Default-risk model in log-odds, with a late × high-debt interaction. */
  const model = x => -2.2 - 0.04 * (x[0] - 50) + 4 * (x[1] - 0.35) + 0.7 * x[2] + 0.6 * x[2] * (x[1] > 0.45 ? 1 : 0) - 0.02 * (x[3] - 40);
  const linear = x => -2.2 - 0.04 * (x[0] - 50) + 4 * (x[1] - 0.35) + 0.7 * x[2] - 0.02 * (x[3] - 40);
  const prob = z => 1 / (1 + Math.exp(-z));
  const bits = S => [0, 1, 2, 3].filter(j => S & (1 << j));
  /** v(S) = E_b[f(x_S, b_rest)] — interventional value of coalition S over the background. */
  function value(f, x, S, B) { let s = 0; B.forEach(b => { s += f(b.map((bv, j) => (S & (1 << j) ? x[j] : bv))); }); return s / B.length; }
  /** Exact Shapley values from all 2^M coalitions. */
  function shap(x, B, f = model) {
    const V = []; for (let S = 0; S < 16; S++) V.push(value(f, x, S, B));
    const phi = [0, 0, 0, 0], terms = [[], [], [], []];
    for (let i = 0; i < M; i++) for (let S = 0; S < 16; S++) if (!(S & (1 << i))) { const k = bits(S).length, w = FACT[k] * FACT[M - k - 1] / FACT[M], d = V[S | (1 << i)] - V[S]; phi[i] += w * d; terms[i].push({ S, k, w, d }); }
    return { V, phi, terms, base: V[0], fx: V[15] };
  }
  /** Monte-Carlo permutation estimate: running means after each random ordering. */
  function permutation(x, B, n = 200, seed = 4) {
    const g = VCS.rng(seed), V = shap(x, B).V, sum = [0, 0, 0, 0], hist = [], orders = [];
    for (let t = 1; t <= n; t++) {
      const o = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(g.next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      let S = 0; o.forEach(i => { sum[i] += V[S | (1 << i)] - V[S]; S |= 1 << i; });
      orders.push(o); hist.push(sum.map(s => s / t));
    }
    return { hist, orders };
  }
  const APPLICANT = [38, 0.52, 2, 29];
  /** SHAP for many applicants: beeswarm data, mean |φ| importance, dependence data. */
  function summary(B, n = 120) {
    const X = B.slice(0, n), P = X.map(x => shap(x, B).phi);
    const imp = [0, 1, 2, 3].map(j => r4(P.reduce((a, p) => a + Math.abs(p[j]), 0) / n));
    return { X, P, imp, order: [0, 1, 2, 3].sort((a, b) => imp[b] - imp[a]) };
  }
  const means = B => [0, 1, 2, 3].map(j => B.reduce((a, b) => a + b[j], 0) / B.length);
  /** Linear-model check: φᵢ = wᵢ (xᵢ − E[xᵢ]). */
  function linearCheck(x, B) { const w = [-0.04, 4, 0.7, -0.02], mu = means(B), S = shap(x, B, linear); return { exact: S.phi.map(r4), formula: w.map((wi, j) => r4(wi * (x[j] - mu[j]))), mu: mu.map(r4) }; }
  /** Two-player hand example. */
  const TOY = { v: { '': 0, A: 10, B: 20, AB: 40 }, phiA: 15, phiB: 25 };
  VCS.shapx = { NAMES, SHORT, background, model, linear, prob, bits, value, shap, permutation, APPLICANT, summary, means, linearCheck, TOY, r4 };

  VCS.defineTopic('shap-explainability', {
    tagline: 'Why did the model say <b>high risk</b>? <b>Shapley values</b> split a prediction fairly among the features: each feature gets its average marginal contribution over every order in which features could join. SHAP turns that into <b>waterfall</b>, <b>beeswarm</b> and <b>dependence</b> plots — with contributions that always add up exactly to the prediction.',
    A: {
      what: 'SHAP (SHapley Additive exPlanations) explains one prediction f(x) as a sum: f(x) = φ₀ + φ₁ + … + φ_M, where φ₀ = E[f(X)] is the average prediction over a background dataset and φᵢ is feature i’s contribution. φᵢ is the Shapley value from cooperative game theory: the features are players, the value of a coalition S is v(S) = E[f(x_S, X_rest)] (the prediction when only the features in S are known, the others averaged over the background), and φᵢ = Σ_S |S|!(M−|S|−1)!/M! · [v(S ∪ {i}) − v(S)], the weighted average of i’s marginal contribution over all coalitions — equivalently, the average over all M! orderings. It is the unique attribution with efficiency (sums to f(x) − φ₀), symmetry, dummy (a feature that never matters gets 0) and additivity. Exact computation needs 2^M coalitions; in practice SHAP uses permutation sampling, KernelSHAP (weighted regression) or TreeSHAP (exact and fast for tree ensembles).',
      why: 'Accurate models — boosted trees, neural networks — are hard to read. Lenders, doctors and regulators need to know why an individual decision was made and which features drive the model overall. SHAP gives a consistent, additive answer for both, and the same numbers power local explanations (waterfall), global importance (mean |φ|) and interaction discovery (dependence plots). Knowing what SHAP does not say — causation — matters just as much.',
      problem: 'Attribute one model output fairly to its input features, and aggregate those attributions into a global picture of the model.',
      where: 'Credit decisions and adverse-action reasons, medical risk models, churn and fraud models, model debugging and leakage detection, feature selection, fairness audits.',
      happens: 'Choose a background dataset → for the instance x, evaluate v(S) for coalitions (exactly or by sampling) → combine marginal contributions with Shapley weights → plot φ as a waterfall for x → repeat over many x for beeswarm, mean |φ| and dependence plots.',
      model: '<b>Splitting a taxi fare:</b> four friends share a taxi; the fare depends on who is in the car (detours). A fair split averages each friend’s extra cost over every order in which they could have been picked up. The shares always sum to the full fare, friends who cause equal detours pay equally, and someone who causes no detour pays nothing — exactly Shapley’s rules.',
      outcomes: ['Define the coalition value v(S) and the Shapley formula.', 'Compute Shapley values for 2–3 features by hand.', 'State efficiency, symmetry, dummy and additivity.', 'Read waterfall, beeswarm and dependence plots.', 'Explain permutation sampling, KernelSHAP and TreeSHAP at a high level.', 'Recognise SHAP’s limits: correlated features, background choice, not causal.']
    },
    B: {
      title: 'Why was this applicant flagged?',
      story: 'A lender’s default model gives applicant A (income 38k, debt ratio 0.52, 2 late payments, age 29) a much higher risk than the average applicant. SHAP starts from the average log-odds over 200 background applicants and asks, for every subset of features, how much the prediction moves when that subset is set to A’s values. Averaging each feature’s marginal moves over all orders gives the split: late payments and the high debt ratio add the most, low income adds some, young age a little. The four contributions add up exactly to the gap between A’s score and the average. Repeating this for 120 applicants shows that late payments matter most overall, and the dependence plot reveals that each late payment hurts more when debt is high — the interaction the model contains. None of this says that paying down debt would cause lower risk; it describes the model, not the world.',
      life: [['🚕', 'Splitting a shared taxi fare', 'Average marginal cost.'], ['⚽', 'Credit for a goal in team play', 'Contribution in every lineup.'], ['🧾', 'Itemised bill', 'Parts sum to the total.'], ['🔍', 'Debugging a surprise result', 'Which input drove it?'], ['📜', 'Reasons on a loan decision', 'Adverse-action notices.']],
      tech: [['Coalition value v(S)', 'Prediction knowing only S', ''], ['Shapley value φᵢ', 'Average marginal contribution', ''], ['Base value φ₀', 'Average prediction', ''], ['Waterfall plot', 'One explanation', ''], ['Beeswarm / mean |φ|', 'Global view', '']],
      map: [['Friends', 'Features', ''], ['Fare', 'Prediction minus average', ''], ['Pickup order', 'Permutation', ''], ['Fair share', 'φᵢ', '']],
      reality: 'Different background datasets and different ways of “removing” a feature (interventional vs conditional) give different, equally valid-looking explanations. With strongly correlated features the model may be evaluated on unrealistic combinations. SHAP explains the model, which may itself be wrong or biased.'
    },
    C: {
      intro: 'Coalitions and the Shapley formula.',
      math: `<div class="formula">φᵢ = Σ<sub>S ⊆ F∖{i}</sub> |S|! (M − |S| − 1)! / M! · [ v(S ∪ {i}) − v(S) ] &nbsp;&nbsp; v(S) = E<sub>b</sub>[ f(x<sub>S</sub>, b<sub>rest</sub>) ]</div>
        <div class="formula" style="font-size:1rem">efficiency: φ₀ + Σ φᵢ = f(x) &nbsp;&nbsp; φ₀ = E[f(X)] &nbsp;&nbsp; linear model, independent features: φᵢ = wᵢ (xᵢ − E[xᵢ])</div>`,
      diagram: {
        w: 1100, h: 220, title: 'From coalitions to plots', desc: 'Every coalition of known features gets a value by averaging the model over the background for the unknown ones. Shapley weights combine the marginal differences into one number per feature; per-instance values feed local plots, and many instances feed global plots.',
        nodes: [['x', 20, 80, 150, 60, 'Instance x', 'features', 'slate'], ['bg', 20, 160, 150, 50, 'Background', 'E[f] baseline', 'slate'], ['co', 220, 80, 200, 60, 'Coalitions S', '2^M values v(S)', 'blue'], ['sh', 470, 80, 200, 60, 'Shapley weights', 'φ₁ … φ_M', 'purple'], ['wf', 730, 20, 340, 56, 'Local: waterfall / force', 'φ₀ + Σφᵢ = f(x)', 'amber'], ['gl', 730, 140, 340, 56, 'Global: beeswarm, mean |φ|, dependence', 'many instances', 'green']],
        edges: [['x', 'co', ''], ['bg', 'co', ''], ['co', 'sh', ''], ['sh', 'wf', ''], ['sh', 'gl', '']]
      },
      legend: [['blue', 'Coalition values'], ['purple', 'Attribution'], ['amber', 'Local'], ['green', 'Global']]
    },
    D: {
      intro: 'A credit-risk model in log-odds with four features (income, debt ratio, late payments, age) and a built-in interaction (late payments hurt more when debt ratio > 0.45). 200 background applicants. See all 16 coalition values, watch permutation sampling converge to the exact values, build a waterfall, then the beeswarm, importance and dependence plots for 120 applicants.',
      whatif: 'Change the applicant with the sliders: the waterfall and coalition lattice update, and the bars always land exactly on f(x). Push debt above 0.45 and see the late-payment bar jump — the interaction. Compare the linear model check: there SHAP equals wᵢ(xᵢ − mean).',
      reality: 'Every number is computed exactly: 16 coalitions × 200 background rows per applicant. Real SHAP libraries use the same definition with sampling or tree-specific algorithms.'
    },
    E: [
      ['Coalition values', 'v(S) for all 16 subsets.', 'Define the game.', 'Interventional value', 'x, background', 'v(∅) … v(F)', 'Marginals.'],
      ['Permutations', 'Average marginal contribution over random orders.', 'Approximate cheaply.', 'Monte Carlo', 'Orders', 'Converging φ', 'Exact formula.'],
      ['Waterfall', 'Base value + each φᵢ = f(x).', 'Explain one prediction.', 'Efficiency', 'φ', 'Local explanation', 'Many instances.'],
      ['Beeswarm & importance', 'φ for 120 applicants, coloured by feature value; mean |φ|.', 'Global picture.', 'Aggregation', 'All φ', 'Ranking, direction', 'Dependence.'],
      ['Dependence', 'φ_late vs late payments, coloured by debt.', 'Find interactions.', 'Interaction', 'φ, values', 'Two slopes', 'Check.'],
      ['Sanity check & limits', 'Linear model: φ = w(x − μ); pitfalls.', 'Trust, but verify.', 'Axioms', 'Linear model', 'Agreement', 'Use responsibly.']
    ],
    F: [
      { term: 'Shapley value', alias: ['shapley value', 'shapley values', 'shap', 'shap values', 'shapley additive explanations', 'cooperative game theory'], def: 'The average marginal contribution of a player (feature) over all coalitions, weighted by |S|!(M−|S|−1)!/M!.', purpose: 'Fair, additive attribution.', how: 'Enumerate or sample coalitions/permutations.', example: 'v(A) = 10, v(B) = 20, v(AB) = 40 → φ_A = 15, φ_B = 25.', related: 'Coalition value', deep: '<p>Unique attribution satisfying efficiency, symmetry, dummy and additivity.</p>' },
      { term: 'Coalition value', alias: ['coalition', 'value function', 'characteristic function', 'background dataset', 'baseline', 'base value', 'expected value', 'interventional', 'conditional expectation'], def: 'v(S) = average model output when the features in S take x’s values and the rest come from background data.', purpose: 'Define “knowing only S”.', how: 'Average f over background rows with S replaced.', example: 'v(∅) = mean prediction (base value).', related: 'Background data', deep: '<p>Interventional (marginal) vs conditional expectations give different answers when features are correlated.</p>' },
      { term: 'SHAP axioms', alias: ['efficiency', 'local accuracy', 'symmetry', 'dummy', 'null player', 'additivity', 'linearity', 'consistency', 'missingness'], def: 'Efficiency: φ’s sum to f(x) − φ₀. Symmetry: equal contributors get equal φ. Dummy: no effect → 0. Additivity: φ of f + g = φ_f + φ_g.', purpose: 'Why Shapley values are “fair”.', how: 'Properties of the formula.', example: 'Waterfall bars always end at f(x).', related: 'Shapley value', deep: '<p>Additivity lets tree-ensemble SHAP be the sum of per-tree SHAP.</p>' },
      { term: 'Estimation methods', alias: ['permutation shap', 'sampling', 'kernelshap', 'kernel shap', 'treeshap', 'tree shap', 'deepshap', 'monte carlo', 'lime'], def: 'Permutation sampling averages marginals over random orders; KernelSHAP fits a weighted linear model on coalitions; TreeSHAP computes exact values in polynomial time for trees.', purpose: '2^M is too many for large M.', how: 'Sample or exploit model structure.', example: '200 permutations get within ~0.05 of exact here.', related: 'LIME', deep: '<p>LIME also fits a local linear surrogate but without Shapley weights and guarantees.</p>' },
      { term: 'SHAP plots', alias: ['waterfall plot', 'force plot', 'beeswarm', 'summary plot', 'dependence plot', 'feature importance', 'mean absolute shap', 'global importance'], def: 'Waterfall/force: one prediction. Beeswarm: φ for many instances coloured by feature value. Mean |φ|: global importance. Dependence: φᵢ vs xᵢ.', purpose: 'Local and global understanding.', how: 'Aggregate per-instance φ.', example: 'Late payments: highest mean |φ|.', related: 'Permutation importance', deep: '<p>Vertical spread in a dependence plot at fixed xᵢ signals interactions.</p>' },
      { term: 'Limitations', alias: ['correlated features', 'causality', 'not causal', 'explanation pitfalls', 'out of distribution', 'background choice'], def: 'SHAP explains the model, not reality; correlated features can be evaluated off-distribution; results depend on the background set.', purpose: 'Avoid over-interpretation.', how: 'Check data, choose background deliberately.', example: 'Large φ for debt ≠ reducing debt causes lower default.', related: 'Fairness', deep: '<p>Causal claims need causal models or experiments.</p>' }
    ],
    G: function () {
      const X = VCS.shapx, B = X.background(), x = X.APPLICANT, S = X.shap(x, B), lin = X.linearCheck(x, B), p = S.phi.map(r4);
      const nm = s => '{' + X.bits(s).map(j => X.SHORT[j]).join(', ') + '}';
      const late = S.terms[2].map(q => `${nm(q.S).padEnd(17)} w=${q.w.toFixed(4)}  Δ=${r4(q.d).toFixed(4)}`).join('\n');
      return {
        intro: `Applicant x = (income ${x[0]}k, debt ${x[1]}, late ${x[2]}, age ${x[3]}). Model output in log-odds; 200 background applicants.`,
        steps: [
          ['Base value and prediction', `<div class="calc">φ₀ = v(∅) = E[f] = ${r4(S.base)} (p = ${r4(X.prob(S.base))})\nf(x) = v(F) = ${r4(S.fx)} (p = ${r4(X.prob(S.fx))})\ngap to explain = <span class="hl">${r4(S.fx - S.base)}</span></div>`],
          ['Coalition values (selection)', `<div class="calc">v({late}) = ${r4(S.V[4])}\nv({debt}) = ${r4(S.V[2])}\nv({debt, late}) = ${r4(S.V[6])}\nv({inc, debt, late}) = ${r4(S.V[7])}</div>`],
          ['Shapley value of late payments', `<div class="calc">${late}\nφ_late = Σ w·Δ = <span class="hl">${p[2]}</span></div>`],
          ['All four values', `<div class="calc">φ_income = ${p[0]}, φ_debt = ${p[1]}, φ_late = ${p[2]}, φ_age = ${p[3]}\nsum = ${r4(p.reduce((a, b) => a + b, 0))} = f(x) − φ₀ ✓ (efficiency)</div>`],
          ['Linear sanity check', `<div class="calc">without the interaction, φᵢ = wᵢ(xᵢ − μᵢ), μ = (${lin.mu.join(', ')})\nformula: ${lin.formula.join(', ')}\nexact:   ${lin.exact.join(', ')}</div>`],
          ['Two-player toy game', '<div class="calc">v(∅) = 0, v(A) = 10, v(B) = 20, v(AB) = 40\nφ_A = ½(10 − 0) + ½(40 − 20) = 15, φ_B = ½(20 − 0) + ½(40 − 10) = 25, sum 40 ✓</div>']
        ],
        result: `<p>The applicant’s log-odds of ${r4(S.fx)} versus the average ${r4(S.base)} is explained as late payments ${p[2]}, debt ratio ${p[1]}, income ${p[0]} and age ${p[3]} — adding exactly to ${r4(S.fx - S.base)}.</p>`,
        interpret: 'Because debt is above 0.45, the late-payment × debt interaction exists for this applicant; Shapley splits the interaction’s credit between the two features.',
        tryit: ['Three players: v(∅)=0, v(A)=v(B)=v(C)=6, any pair 12, all three 30. φ_A?', '<div class="calc">by symmetry φ_A = φ_B = φ_C = 30/3 = <span class="hl">10</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Explanation methods', head: ['Method', 'Scope', 'Model-agnostic?', 'Note'], rows: [['Exact Shapley', 'Local', 'Yes', '2^M coalitions'], ['Permutation SHAP', 'Local', 'Yes', 'Monte Carlo'], ['KernelSHAP', 'Local', 'Yes', 'Weighted regression'], ['TreeSHAP', 'Local', 'Trees only', 'Exact, fast'], ['LIME', 'Local', 'Yes', 'No Shapley guarantees'], ['Permutation importance', 'Global', 'Yes', 'Drop in score'], ['Coefficients', 'Global', 'Linear only', 'Scale-dependent']] },
        { title: 'Which SHAP plot?', head: ['Question', 'Plot'], rows: [['Why this prediction?', 'Waterfall / force'], ['Which features matter overall?', 'Mean |φ| bar'], ['Direction and spread of effects?', 'Beeswarm'], ['How does a feature’s effect change with its value? Interactions?', 'Dependence']] }
      ],
      choose: { options: ['Waterfall plot', 'Beeswarm / mean |φ|', 'Dependence plot'], questions: [['A customer asks why their loan was declined', [3, 0, 1], [1, 0, 0], 'Local explanation.'], ['The risk committee wants the top drivers of the model', [0, 3, 1], [0, 1, 0], 'Global.'], ['A data scientist suspects age and income interact', [0, 1, 3], [0, 0, 1], 'Spread at fixed value.']] }
    },
    I: {
      adv: [['Additive and exact', 'Sums to the prediction.'], ['Theoretically grounded', 'Unique fair attribution.'], ['Local and global', 'Same numbers.'], ['Model-agnostic', 'Any f.']],
      dis: [['Expensive', '2^M coalitions.'], ['Background-dependent', 'Different baselines, different φ.'], ['Correlated features', 'Off-distribution evaluation.']],
      lim: [['Not causal', 'Describes the model.'], ['Can be gamed', 'Adversarial models hide bias.'], ['Hard for non-experts', 'Log-odds units.']],
      apps: [['Credit and insurance decisions', ''], ['Clinical risk scores', ''], ['Model debugging', ''], ['Fairness audits', '']]
    },
    J: {
      defs: [['Shapley value', `Average ${kw('marginal contribution')} over all coalitions.`], ['Efficiency', `φ’s ${kw('sum to f(x) − E[f]')}.`], ['Base value', `${kw('Average prediction')} over the background.`]],
      two: [['Why can SHAP be expensive?', `<p>${kw('2^M coalitions')}.</p>`], ['What does mean |φ| measure?', `<p>${kw('Global importance')}.</p>`], ['Does a large φ imply causation?', `<p>${kw('No')} — it explains the model.</p>`]],
      five: [['Compute Shapley values for a two-feature game.', '<p>Average both orders.</p>'], ['Explain how to read a beeswarm plot.', '<p>Position = φ, colour = feature value, rows ranked by mean |φ|.</p>']],
      ten: [['Explain how SHAP produces a local explanation for a credit decision and how the same values give a global view; discuss limitations.', '<p>Coalitions, weights, waterfall; aggregation; correlation, background, causality.</p>']],
      numerical: [['v(∅)=2, v(A)=5, v(B)=4, v(AB)=9. φ_A, φ_B?', '<div class="calc">φ_A = ½(3) + ½(5) = <span class="hl">4</span>; φ_B = ½(2) + ½(4) = <span class="hl">3</span></div>'], ['Shapley weight for |S| = 1 when M = 4?', '<div class="calc">1!·2!/4! = <span class="hl">1/12</span></div>']],
      marks: '<ul class="mb-0"><li>Formula/coalitions: 3.</li><li>Axioms: 2.</li><li>Plots: 3.</li><li>Limits: 2.</li></ul>',
      keywords: ['Shapley', 'coalition', 'marginal contribution', 'efficiency', 'base value', 'waterfall', 'beeswarm', 'dependence', 'TreeSHAP', 'not causal']
    },
    K: [
      { t: 'num', q: 'v(∅) = 0, v(A) = 4, v(B) = 6, v(AB) = 14. φ_A?', a: 6, tol: 0.001, why: '½·4 + ½·(14 − 6) = 6.' },
      { t: 'mcq', q: 'Which property guarantees the SHAP values sum to f(x) − E[f(X)]?', o: ['Symmetry', 'Efficiency', 'Dummy', 'Monotonicity'], a: 1, why: 'Efficiency (local accuracy).', no: ['Equal treatment.', null, 'Zero effect.', 'Not this.'] },
      { t: 'num', q: 'How many coalitions must be evaluated for exact SHAP with 10 features?', a: 1024, tol: 0, why: '2^10.' },
      { t: 'tf', q: 'True or false: a large positive SHAP value for “debt ratio” proves that reducing debt would lower default risk.', a: false, why: 'SHAP explains the model, not causality.' },
      { t: 'mcq', q: 'In a beeswarm plot, the colour of a point usually encodes…', o: ['The SHAP value', 'The feature’s value', 'The model error', 'The class label'], a: 1, why: 'x-position is φ, colour is feature value.', no: ['Position.', null, 'No.', 'No.'] },
      { t: 'fill', q: 'The average model prediction over the background data, φ₀, is called the ____ value.', a: ['base', 'expected', 'baseline'], why: 'Base value.' },
      { t: 'mcq', q: 'Which algorithm computes exact SHAP values efficiently for tree ensembles?', o: ['KernelSHAP', 'TreeSHAP', 'LIME', 'Grad-CAM'], a: 1, why: 'Exploits tree structure.', no: ['Model-agnostic sampling.', null, 'Not Shapley.', 'Images.'] },
      { t: 'scn', q: 'In a dependence plot for “late payments”, points at the same x-value split into two bands coloured by debt. This suggests…', o: ['A bug', 'An interaction between late payments and debt', 'Late payments do not matter', 'Debt is a dummy feature'], a: 1, why: 'Vertical spread at fixed value.', no: ['Expected.', null, 'φ is large.', 'It changes φ.'] },
      { t: 'num', q: 'Linear model w = 3 for feature x, x = 5, mean of x = 2, features independent. φ?', a: 9, tol: 0.001, why: '3·(5 − 2).' },
      { t: 'order', q: 'Order the steps to explain one prediction with exact SHAP.', o: ['Choose a background dataset', 'Evaluate v(S) for every coalition', 'Weight marginal contributions with |S|!(M−|S|−1)!/M!', 'Plot base value plus each φᵢ as a waterfall'], why: 'Pipeline.' },
      { t: 'match', q: 'Match plot to question.', o: [['Waterfall', 'Why this prediction?'], ['Mean |φ|', 'Most important features overall'], ['Beeswarm', 'Direction and spread of effects'], ['Dependence', 'Effect vs feature value, interactions']], why: 'Plots.' }
    ],
    L: { scenario: 'A regulator asks your team to justify an automated credit decline for one applicant and to show the model is driven by sensible factors. Present SHAP evidence.', model: '<p>“For the applicant we show a <b>waterfall</b>: starting from the <b>base value</b> (average risk over a documented <b>background</b> sample), late payments and debt ratio push the score up the most, and the bars sum exactly to the model output (<b>efficiency</b>). Globally, the <b>mean |SHAP|</b> ranking and <b>beeswarm</b> show late payments, debt and income as top drivers, all in sensible directions; a <b>dependence plot</b> reveals the expected late × debt interaction. We note that SHAP describes the model, not causation, that correlated features can distort attributions, and we check protected attributes and proxies separately.”</p>', checklist: ['Waterfall + base value', 'Efficiency', 'Global importance', 'Dependence/interaction', 'Background documented', 'Not causal / correlation caveat'] },
    M: {
      myths: [['SHAP shows causal effects.', 'It explains the model only.', ''], ['SHAP values are unique regardless of setup.', 'They depend on background and value function.', ''], ['Mean |φ| = coefficient size.', 'Only for linear models with scaled features.', ''], ['SHAP needs no computation shortcuts.', '2^M explodes.', ''], ['A feature with φ = 0 is useless everywhere.', 'Only for that instance.', '']],
      sheet: { def: 'Shapley values attribute f(x) − E[f] fairly to features via average marginal contributions over coalitions.', flow: 'background → v(S) → Shapley weights → waterfall → aggregate (beeswarm, importance, dependence)', points: ['φᵢ = Σ |S|!(M−|S|−1)!/M! Δᵢ(S).', 'Efficiency: Σφ = f(x) − φ₀.', 'Linear: φ = w(x − μ).', 'TreeSHAP exact for trees.', 'Not causal.'], keywords: ['Shapley', 'base value', 'efficiency', 'beeswarm', 'dependence'], formula: 'f(x) = φ₀ + Σ φᵢ' }
    }
  });
})();
