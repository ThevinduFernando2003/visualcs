/* VisualCS content — Naive Bayes (sections A–M). Simulation: js/viz/naive-bayes.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Play-Tennis data + categorical Naive Bayes with optional Laplace smoothing. */
  VCS.nb = {
    attrs: ['Outlook', 'Temperature', 'Humidity', 'Wind'],
    values: [['Sunny', 'Overcast', 'Rain'], ['Hot', 'Mild', 'Cool'], ['High', 'Normal'], ['Weak', 'Strong']],
    rows: [['Sunny', 'Hot', 'High', 'Weak', 'No'], ['Sunny', 'Hot', 'High', 'Strong', 'No'], ['Overcast', 'Hot', 'High', 'Weak', 'Yes'], ['Rain', 'Mild', 'High', 'Weak', 'Yes'], ['Rain', 'Cool', 'Normal', 'Weak', 'Yes'], ['Rain', 'Cool', 'Normal', 'Strong', 'No'], ['Overcast', 'Cool', 'Normal', 'Strong', 'Yes'], ['Sunny', 'Mild', 'High', 'Weak', 'No'], ['Sunny', 'Cool', 'Normal', 'Weak', 'Yes'], ['Rain', 'Mild', 'Normal', 'Weak', 'Yes'], ['Sunny', 'Mild', 'Normal', 'Strong', 'Yes'], ['Overcast', 'Mild', 'High', 'Strong', 'Yes'], ['Overcast', 'Hot', 'Normal', 'Weak', 'Yes'], ['Rain', 'Mild', 'High', 'Strong', 'No']],
    classes: ['Yes', 'No'],
    count(a, v, c) { return this.rows.filter(r => r[a] === v && r[4] === c).length; },
    nc(c) { return this.rows.filter(r => r[4] === c).length; },
    /** P(value | class) with Laplace α (0 = none). */
    lik(a, v, c, alpha = 0) { return (this.count(a, v, c) + alpha) / (this.nc(c) + alpha * this.values[a].length); },
    prior(c) { return this.nc(c) / this.rows.length; },
    /** Unnormalised and normalised posteriors for instance x (array of 4 values). */
    posterior(x, alpha = 0) {
      const s = this.classes.map(c => this.prior(c) * x.reduce((p, v, a) => p * this.lik(a, v, c, alpha), 1));
      const z = s.reduce((a, b) => a + b, 0);
      return { scores: s, post: s.map(v => (z ? v / z : 0)) };
    }
  };

  VCS.defineTopic('naive-bayes', {
    tagline: 'Use <b>Bayes’ theorem</b> to turn “how often does this evidence appear in each class?” into “how likely is each class given this evidence?” — assuming features are <b>independent</b> given the class.',
    A: {
      what: 'Naive Bayes is a family of <b>probabilistic classifiers</b> that apply Bayes’ theorem with the “naive” assumption that features are conditionally independent given the class.',
      why: 'Computing the joint probability of all feature combinations needs impossibly much data. Assuming conditional independence reduces it to counting each feature separately — fast, simple, and surprisingly accurate; it powered the first successful spam filters (late 1990s, Paul Graham’s “A Plan for Spam”, 2002).',
      problem: 'Fast classification from counts, especially with many features and little data — e.g. text classification with thousands of words.',
      where: 'Email spam filters, sentiment analysis, news topic classification, medical diagnosis from symptoms, real-time classification on low-power devices.',
      happens: 'From training data, count class frequencies (priors) and feature-value frequencies per class (likelihoods). For a new instance, multiply the prior by the likelihood of each observed feature for every class and pick the class with the highest product.',
      model: '<b>A detective weighing clues independently.</b> Each clue (muddy shoes, late arrival) makes each suspect more or less likely; the detective multiplies the evidence from every clue, ignoring how clues relate to each other.',
      outcomes: ['State Bayes’ theorem and identify prior, likelihood, evidence and posterior.', 'Build frequency and likelihood tables from data.', 'Classify a new instance by hand.', 'Explain the zero-frequency problem and Laplace smoothing.', 'Explain the independence assumption and when it hurts.']
    },
    B: {
      title: 'A doctor’s quick diagnosis',
      story: 'A doctor knows how common flu and cold are this season (priors) and how often each causes fever, cough or sore throat (likelihoods). For a patient with fever and cough, she multiplies: P(flu) × P(fever|flu) × P(cough|flu) and compares with the same for cold — treating symptoms as independent clues.',
      life: [['📅', 'How common each illness is', 'Prior P(class).'], ['🌡️', 'How often fever appears with flu', 'Likelihood P(feature | class).'], ['🧾', 'Patient’s symptoms', 'Evidence (feature values).'], ['🩺', 'Most probable illness', 'Maximum posterior.'], ['🤷', 'Ignoring symptom interactions', 'Naive independence.']],
      tech: [['P(C)', 'Prior', 'Class frequency in training data.'], ['P(xᵢ | C)', 'Likelihood', 'Per-feature conditional frequency.'], ['P(C | x)', 'Posterior', 'What we want.'], ['P(x)', 'Evidence', 'Same for all classes; can be ignored for argmax.'], ['α', 'Laplace smoothing', 'Pseudo-count to avoid zero probabilities.']],
      map: [['Clues considered separately', 'Conditional independence', 'Real features are often correlated (e.g. “free” and “offer”); NB double-counts such evidence.'], ['Doctor’s experience', 'Training counts', 'Probabilities come purely from frequencies in the training data.'], ['Unseen symptom combination', 'Zero-frequency problem', 'A value never seen with a class gives probability 0 and wipes out all other evidence — fixed by smoothing.']],
      reality: 'NB’s probability estimates are often poorly calibrated (too extreme) because of the independence assumption, yet its argmax decisions are frequently correct. Variants: Gaussian NB (continuous features), Multinomial NB (word counts), Bernoulli NB (word presence).'
    },
    C: {
      intro: 'Bayes’ theorem and the naive factorisation.',
      math: `<div class="formula"><span class="fp c5">P(C | x)</span> = <span class="fp c4" data-tip="<b>Prior</b>">P(C)</span> · <span class="fp c3" data-tip="<b>Likelihood</b>">P(x | C)</span> / <span class="fp c6" data-tip="<b>Evidence</b>Same for every class.">P(x)</span></div>
        <div class="formula">ĉ = argmax<sub>C</sub> P(C) · Π<sub>i</sub> P(x<sub>i</sub> | C)&nbsp;&nbsp;&nbsp;&nbsp; Laplace: P(x<sub>i</sub>=v | C) = (count(v, C) + α) / (count(C) + α·|V<sub>i</sub>|)</div>
        <div class="callout"><b>Why it works:</b> exact P(x₁,…,xₙ | C) needs a probability for every combination of feature values (exponential). Independence reduces it to a product of n one-feature tables (linear).</div>`,
      diagram: {
        w: 1100, h: 210, title: 'Naive Bayes pipeline', desc: 'Training data produces class priors and per-feature likelihood tables (optionally smoothed). For a new instance, each class score is the prior times the product of likelihoods; scores are normalised and the maximum is chosen.',
        nodes: [['d', 20, 60, 150, 80, 'Training data', 'labelled rows', 'slate'], ['pr', 200, 10, 160, 70, 'Priors', 'P(C) = count/N', 'amber'], ['lk', 200, 120, 160, 70, 'Likelihood tables', 'P(xᵢ | C)', 'blue'], ['sm', 390, 120, 150, 70, 'Laplace α', 'avoid zeros', 'teal'], ['sc', 580, 60, 170, 80, 'Score each class', 'P(C)·ΠP(xᵢ|C)', 'purple'], ['nm', 780, 60, 140, 80, 'Normalise', 'divide by sum', 'green'], ['y', 950, 60, 130, 80, 'argmax', 'predicted class', 'p']],
        edges: [['d', 'pr', ''], ['d', 'lk', ''], ['lk', 'sm', ''], ['pr', 'sc', ''], ['sm', 'sc', ''], ['sc', 'nm', ''], ['nm', 'y', '']]
      },
      legend: [['amber', 'Prior'], ['blue', 'Likelihood'], ['purple', 'Posterior score']]
    },
    D: {
      intro: 'Classic Play-Tennis data (14 days). Choose a new day’s conditions; the simulation builds every frequency table, converts counts to likelihoods, multiplies them with the priors and normalises. Toggle Laplace smoothing and try an Overcast day to see the zero-frequency problem.',
      whatif: 'Pick Outlook = Overcast: no “No” day was ever overcast, so P(Overcast | No) = 0 and the whole “No” score collapses to 0. Turn on Laplace (α = 1) to fix it.',
      reality: 'Text classifiers multiply hundreds of small probabilities, so implementations add <b>log</b> probabilities instead to avoid numerical underflow.'
    },
    E: [
      ['Count class priors', 'Count each class in training data.', 'Base rate of each class.', 'Counter', 'Labels', 'P(Yes) = 9/14, P(No) = 5/14', 'Count feature values per class.'],
      ['Build frequency tables', 'For each feature, count each value within each class.', 'Raw evidence for likelihoods.', 'Counter', 'Features + labels', 'Frequency tables', 'Convert to probabilities.'],
      ['Likelihood tables (with smoothing)', 'Divide counts by class totals (add α to avoid zeros).', 'P(xᵢ | C) per feature.', 'Probability estimator', 'Frequency tables', 'Likelihood tables', 'Score a new instance.'],
      ['Score each class', 'Multiply the prior by the likelihood of each observed value.', 'Naive independence makes this a simple product.', 'Classifier', 'Instance + tables', 'Unnormalised scores', 'Normalise.'],
      ['Normalise and decide', 'Divide each score by their sum; choose the largest.', 'Gives posterior probabilities; argmax is the prediction.', 'Decision rule', 'Scores', 'P(C | x), predicted class', 'Done.']
    ],
    F: [
      { term: 'Bayes’ theorem', alias: ['bayes theorem', 'bayes'], def: 'P(C | x) = P(x | C)·P(C) / P(x).', purpose: 'Reverse conditional probabilities.', how: 'Combines prior belief with evidence.', example: 'P(spam | “free”) from P(“free” | spam).', related: 'Posterior', deep: '<p>Base-rate neglect is a classic reasoning error: even accurate tests give mostly false positives for very rare conditions — Bayes’ theorem quantifies this.</p>' },
      { term: 'Prior probability', alias: ['prior'], def: 'P(C): probability of a class before seeing features.', purpose: 'Encodes base rates.', how: 'count(C)/N.', example: 'P(Yes) = 9/14 = 0.643.', related: 'Posterior', deep: '<p>Priors can be set from domain knowledge when training data is unrepresentative.</p>' },
      { term: 'Likelihood', def: 'P(xᵢ | C): probability of a feature value given the class.', purpose: 'Evidence each feature provides.', how: 'count(xᵢ = v, C)/count(C).', example: 'P(Sunny | No) = 3/5.', related: 'Frequency table', deep: '<p>Gaussian NB models continuous features with a normal density per class: mean and variance estimated per class.</p>' },
      { term: 'Posterior probability', alias: ['posterior'], def: 'P(C | x): probability of the class after seeing evidence.', purpose: 'Basis of the decision.', how: 'Proportional to prior × product of likelihoods; normalise.', example: 'P(No | Sunny, Cool, High, Strong) = 0.795.', related: 'MAP decision', deep: '<p>Choosing the max posterior class is the MAP (maximum a posteriori) rule.</p>' },
      { term: 'Conditional independence', alias: ['independence', 'naive assumption'], def: 'Assumption that features are independent of each other given the class.', purpose: 'Makes computation tractable.', how: 'P(x₁…xₙ | C) = Π P(xᵢ | C).', example: 'Humidity and Temperature treated as unrelated given Play.', related: 'Bayesian networks', deep: '<p>When strongly violated (duplicated features) NB over-counts evidence and becomes over-confident.</p>' },
      { term: 'Laplace smoothing', alias: ['zero frequency', 'additive smoothing', 'laplace'], def: 'Adding a pseudo-count α (usually 1) to every count.', purpose: 'Prevent zero probabilities from unseen value–class pairs.', how: '(count + α)/(N_C + α·k), k = number of values.', example: 'P(Overcast | No) = (0 + 1)/(5 + 3) = 0.125.', related: 'Zero-frequency problem', deep: '<p>α &lt; 1 is Lidstone smoothing; the choice of α can be tuned by validation.</p>' },
      { term: 'NB variants', alias: ['multinomial', 'gaussian', 'bernoulli'], def: 'Gaussian (continuous), Multinomial (counts), Bernoulli (binary presence).', purpose: 'Match the feature type.', how: 'Different likelihood models.', example: 'Multinomial NB for word counts in emails.', related: 'Text classification', deep: '<p>Complement NB improves Multinomial NB on imbalanced text data.</p>' }
    ],
    G: function () {
      const N = VCS.nb, x = ['Sunny', 'Cool', 'High', 'Strong'], f = v => VCS.fmt(v, 4);
      const r0 = N.posterior(x, 0), r1 = N.posterior(['Overcast', 'Hot', 'High', 'Weak'], 0), r2 = N.posterior(['Overcast', 'Hot', 'High', 'Weak'], 1);
      const line = c => `${f(N.prior(c))} × ${x.map((v, a) => `${N.count(a, v, c)}/${N.nc(c)}`).join(' × ')}`;
      return {
        intro: 'Will we play tennis on a Sunny, Cool, High-humidity, Strong-wind day? Computed live from the 14-day table.',
        steps: [
          ['Priors', `<div class="calc">P(Yes) = 9/14 = ${f(N.prior('Yes'))}    P(No) = 5/14 = ${f(N.prior('No'))}</div>`],
          ['Likelihoods needed', `<div class="table-wrap"><table class="data"><thead><tr><th>Feature = value</th><th class="num">P(· | Yes)</th><th class="num">P(· | No)</th></tr></thead><tbody>${x.map((v, a) => `<tr><td>${N.attrs[a]} = ${v}</td><td class="num">${N.count(a, v, 'Yes')}/9 = ${f(N.lik(a, v, 'Yes'))}</td><td class="num">${N.count(a, v, 'No')}/5 = ${f(N.lik(a, v, 'No'))}</td></tr>`).join('')}</tbody></table></div>`],
          ['Class scores', `<div class="calc">score(Yes) = ${line('Yes')} = <span class="hl">${f(r0.scores[0])}</span>\nscore(No)  = ${line('No')} = <span class="hl">${f(r0.scores[1])}</span></div>`],
          ['Normalise', `<div class="calc">P(Yes | x) = ${f(r0.scores[0])} / (${f(r0.scores[0])} + ${f(r0.scores[1])}) = <span class="hl">${f(r0.post[0])}</span>\nP(No | x)  = <span class="hl">${f(r0.post[1])}</span></div>`],
          ['Zero-frequency problem: an Overcast day', `<div class="calc">Overcast never occurs with No → P(Overcast | No) = 0/5 = 0\nwithout smoothing: P(No | Overcast, Hot, High, Weak) = ${f(r1.post[1])}  (any other evidence is ignored!)\nwith Laplace α = 1: P(Overcast | No) = (0+1)/(5+3) = 0.125 → P(No | x) = <span class="hl">${f(r2.post[1])}</span></div>`]
        ],
        result: `<p>Prediction: <b>${r0.post[1] > r0.post[0] ? 'No' : 'Yes'}</b> — P(No | x) = ${f(r0.post[1])}.</p>`,
        interpret: 'High humidity and strong wind are much more common on “No” days, which outweighs the higher prior of “Yes”. Smoothing keeps a single unseen value from vetoing all other evidence.',
        tryit: ['Classify Rain, Mild, Normal, Weak (no smoothing).', (() => { const r = N.posterior(['Rain', 'Mild', 'Normal', 'Weak'], 0); return `<div class="calc">score(Yes) = ${f(r.scores[0])}, score(No) = ${f(r.scores[1])}\nP(Yes | x) = <span class="hl">${f(r.post[0])}</span> → ${r.post[0] > 0.5 ? 'Yes' : 'No'}</div>`; })()]
      };
    },
    H: {
      tables: [{ title: 'Naive Bayes vs logistic regression vs decision tree', head: ['Aspect', 'Naive Bayes', 'Logistic regression', 'Decision tree'], rows: [['Type', 'Generative (models P(x|C))', 'Discriminative (models P(C|x))', 'Discriminative'], ['Training', 'Counting — one pass', 'Iterative optimisation', 'Greedy splitting'], ['Small data', 'Very good', 'Needs more data', 'Overfits'], ['Correlated features', 'Double-counts evidence', 'Handles', 'Handles'], ['Probabilities', 'Often over-confident', 'Well calibrated', 'Leaf frequencies']] }, { title: 'Variants', head: ['Variant', 'Feature type', 'Likelihood', 'Typical use'], rows: [['Gaussian NB', 'Continuous', 'Normal density per class', 'Sensor/medical measurements'], ['Multinomial NB', 'Counts', 'Multinomial over words', 'Document classification'], ['Bernoulli NB', 'Binary', 'Presence/absence', 'Short texts, binary features'], ['Categorical NB', 'Categories', 'Frequency tables', 'Play-Tennis style data']] }],
      choose: { options: ['Naive Bayes', 'Logistic regression', 'Decision tree'], questions: [['Very little training data and many features (text)?', [3, 1, 0], [0, 2, 2], 'NB needs few examples to estimate per-feature counts.'], ['Are features strongly correlated?', [0, 2, 2], [2, 1, 1], 'Independence assumption breaks.'], ['Need calibrated probabilities?', [0, 3, 1], [1, 0, 1], 'Logistic regression is better calibrated.']] }
    },
    I: {
      adv: [['Extremely fast', 'Training is counting; prediction is multiplication.'], ['Works with little data', 'Few parameters per feature.'], ['Scales to many features', 'Great for text.'], ['Handles missing values', 'Simply skip that feature’s factor.'], ['Incremental', 'Update counts as data arrives.']],
      dis: [['Independence assumption', 'Correlated features → overconfidence.'], ['Zero-frequency problem', 'Needs smoothing.'], ['Poor calibration', 'Probabilities too extreme.'], ['Limited expressiveness', 'Cannot model feature interactions.']],
      lim: [['Strong feature interactions (XOR-like)', 'Use trees or neural networks.'], ['When precise probabilities matter', 'Calibrate or use logistic regression.'], ['Continuous features with odd distributions', 'Gaussian assumption may fail; discretise or use KDE.']],
      apps: [['Spam filtering', 'Classic Bayesian filters.'], ['Sentiment analysis', 'Positive/negative reviews.'], ['News categorisation', 'Topic labels.'], ['Medical triage', 'Symptom-based risk.'], ['Real-time systems', 'Cheap inference on small devices.']]
    },
    J: {
      defs: [['Naive Bayes', `A ${kw('probabilistic classifier')} applying ${kw('Bayes’ theorem')} with the ${kw('conditional independence')} assumption.`], ['Posterior', `${kw('P(C | x)')} ∝ ${kw('prior × likelihood')}.`], ['Laplace smoothing', `Adding ${kw('pseudo-counts')} to avoid ${kw('zero probabilities')}.`]],
      two: [['State Bayes’ theorem.', '<p>P(C | x) = P(x | C)P(C)/P(x).</p>'], ['Why is it called “naive”?', '<p>It assumes features are <mark class="kw">conditionally independent</mark> given the class.</p>'], ['What is the zero-frequency problem?', '<p>An unseen value–class pair gives <mark class="kw">P = 0</mark>, zeroing the whole product; fixed by <mark class="kw">Laplace smoothing</mark>.</p>']],
      five: [['Explain the Naive Bayes classifier with its formula.', '<p>Bayes’ theorem → naive factorisation → priors and likelihood tables → argmax decision → mention log-probabilities and smoothing.</p>'], ['Explain Laplace smoothing with an example.', '<p>P(Overcast | No) = 0/5 → (0 + 1)/(5 + 3) = 0.125; effect on posterior; α choice.</p>']],
      ten: [['Using the Play-Tennis dataset, classify (Sunny, Cool, High, Strong) with Naive Bayes, showing all tables and calculations. Discuss the assumptions and limitations.', '<p>Follow Section G: priors, likelihood table, products, normalisation, decision (No, 0.795). Then discuss independence, zero frequency, calibration, and variants.</p>']],
      compare: [['Compare generative (Naive Bayes) and discriminative (logistic regression) classifiers.', '<p>Use the Section H table.</p>']],
      numerical: [['1% of emails are spam. “Free” appears in 60% of spam and 5% of ham. P(spam | “free”)?', '<div class="calc">P(free) = 0.01×0.60 + 0.99×0.05 = 0.006 + 0.0495 = 0.0555\nP(spam | free) = 0.006 / 0.0555 = <span class="hl">0.108</span></div><p>Only ~11%: the low prior dominates (base-rate effect).</p>']],
      marks: '<ul class="mb-0"><li>Bayes’ theorem + naive assumption: 2.</li><li>Tables: 3.</li><li>Calculation + decision: 3.</li><li>Limitations/smoothing: 2.</li></ul>',
      keywords: ['Bayes’ theorem', 'prior', 'likelihood', 'posterior', 'evidence', 'conditional independence', 'MAP', 'frequency table', 'Laplace smoothing', 'zero-frequency problem', 'Gaussian/Multinomial NB']
    },
    K: [
      { t: 'num', q: 'P(Yes) in Play-Tennis (9 Yes of 14)? 3 decimals.', a: 0.643, tol: 0.001, why: '9/14 = 0.643.' },
      { t: 'num', q: 'Laplace-smoothed P(Overcast | No) with α = 1 (5 No days, 3 outlook values)?', a: 0.125, tol: 0.001, why: '(0 + 1)/(5 + 3) = 0.125.' },
      { t: 'mcq', q: 'The “naive” assumption is that…', o: ['Classes are equally likely', 'Features are independent given the class', 'Features are normally distributed', 'There are only two classes'], a: 1, why: 'Conditional independence makes the likelihood a product.', no: ['Priors are estimated.', null, 'Only Gaussian NB assumes that.', 'NB is multi-class.'] },
      { t: 'tf', q: 'True or false: P(x) must be computed to find the predicted class.', a: false, why: 'False. It is the same for every class, so argmax can ignore it (only needed for calibrated posteriors).' },
      { t: 'fill', q: 'Adding 1 to every count to avoid zero probabilities is called ____ smoothing.', a: ['laplace', 'add-one', 'additive'], why: 'Laplace (add-one) smoothing.' },
      { t: 'scn', q: 'A spam filter sees a word never seen in ham; every email with it gets P(ham) = 0. Fix?', o: ['Remove the word', 'Laplace smoothing', 'Use more classes', 'Lower the threshold'], a: 1, why: 'Smoothing gives unseen pairs a small non-zero probability.', no: ['Loses information.', null, 'Irrelevant.', 'Zero is still zero.'] },
      { t: 'order', q: 'Order Naive Bayes classification.', o: ['Compute class priors', 'Build per-feature likelihood tables', 'Multiply prior by likelihoods for the new instance', 'Normalise the scores', 'Pick the class with the highest posterior'], why: 'Training counts → scoring → decision.' },
      { t: 'match', q: 'Match each term to its expression.', o: [['Prior', 'P(C)'], ['Likelihood', 'P(x | C)'], ['Posterior', 'P(C | x)'], ['Evidence', 'P(x)']], why: 'Bayes’ theorem components.' },
      { t: 'mcq', q: 'Why do implementations sum log-probabilities?', o: ['Faster counting', 'Avoid numerical underflow from multiplying many small numbers', 'Improve accuracy', 'Required by Bayes’ theorem'], a: 1, why: 'Products of hundreds of small probabilities underflow to 0 in floating point.', no: ['Not the reason.', null, 'Same argmax.', 'No.'] },
      { t: 'tf', q: 'True or false: Naive Bayes can perform well even when features are not truly independent.', a: true, why: 'True; decisions are often correct even if probability estimates are off.' }
    ],
    L: { scenario: 'Your younger sibling asks how their email app knows a message is spam without a human reading it.', model: '<p>“The app has seen thousands of emails labelled spam or not. It knows how common spam is overall (the <b>prior</b>) and how often each word appears in spam versus normal mail (the <b>likelihoods</b>) — ‘winner’ is far more common in spam. For a new email, it multiplies the prior by the likelihood of every word it sees, once assuming spam and once assuming normal mail, and picks whichever is bigger. That’s <b>Bayes’ theorem</b>. It’s ‘naive’ because it treats words as independent clues, which isn’t really true, but it works well and is super fast. If a word has never appeared in normal mail, it adds a tiny count (<b>smoothing</b>) so one new word can’t decide everything.”</p>', checklist: ['Prior and likelihoods from counts', 'Bayes’ theorem combines them', 'Product over features (naive independence)', 'Pick the higher posterior', 'Smoothing for unseen words', 'Fast but probabilities can be extreme'] },
    M: {
      myths: [['Naive Bayes requires independent features to work at all.', 'It often classifies well despite dependence; probabilities suffer more than decisions.', ''], ['The evidence P(x) changes the predicted class.', 'It is common to all classes; it only rescales.', ''], ['Zero counts are fine.', 'A single zero wipes out the product — smooth.', ''], ['NB is only for text.', 'Gaussian/categorical NB handle other data.', ''], ['NB outputs well-calibrated probabilities.', 'They are often over-confident.', '']],
      sheet: { def: 'Probabilistic classifier: posterior ∝ prior × product of per-feature likelihoods (conditional independence).', flow: 'counts → priors P(C) + likelihood tables P(xᵢ|C) (+ Laplace) → score(C) = P(C)ΠP(xᵢ|C) → normalise → argmax', points: ['P(C|x) = P(x|C)P(C)/P(x).', 'Naive: features independent given C.', 'Laplace: (n+α)/(N_C+αk).', 'Use log-probabilities to avoid underflow.', 'Fast, good with little data; over-confident probabilities.'], keywords: ['Bayes’ theorem', 'prior', 'likelihood', 'posterior', 'Laplace smoothing'], formula: 'ĉ = argmax P(C)·ΠP(xᵢ|C)' }
    }
  });
})();
