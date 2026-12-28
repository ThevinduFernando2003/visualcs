/* VisualCS content — evaluating LLM applications: golden sets, normalised exact match and token F1, LLM-as-judge scoring checked against human labels with agreement and Cohen's kappa, verbosity and position bias with order swapping, paired bootstrap confidence intervals and sample size, and per-category regression gates (sections A–M). Simulation: js/viz/llm-evaluation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('llm-evaluation', {
    tagline: 'A prompt change makes version B “feel better”. Measure it instead. On a 20-question <b>golden set</b>, A scores 70 % exact match and B 50 %. But exact match marks “100 °C” wrong against “100”, which humans rate perfect. A stand-in <b>LLM judge</b> agrees with human pass/fail labels 87.5 % of the time (κ = 0.63), yet gives a long answer 5/5 when humans gave it 2. Asked “which is better?”, it picks A <b>17 times when A is shown first but only 7 times when A is second</b>. The 20-point gap between versions has a 95 % interval of <b>−15 to +50 points</b>, so 20 items cannot settle it. Detecting a 5-point change needs about 1 000.',
    A: {
      what: '<p>LLM outputs are free text and non-deterministic, so “it looks good” is not evidence. <b>Evaluation</b> means fixed test data, automatic metrics, careful use of model judges, and statistics.</p><ul><li><b>Golden set</b>: representative inputs with reference answers or rubrics, versioned and kept out of prompts and training data. Group items by category so problems are not averaged away.</li><li><b>Reference metrics</b>: <b>exact match</b> after normalisation (case, punctuation, articles) and <b>token F1</b> (overlap of words) suit short answers. They are cheap and reproducible but miss paraphrases and units.</li><li><b>LLM-as-judge</b>: another model scores answers against a rubric or compares two answers. It scales to open-ended tasks, but has known biases: <b>verbosity</b> (preferring long answers), <b>position</b> (preferring the first or second answer shown) and <b>self-preference</b>. So <b>validate the judge against human labels</b> (agreement, <b>Cohen’s κ</b>) and <b>swap the order</b> in pairwise comparisons.</li><li><b>Statistics</b>: small sets give wide intervals. Use a <b>paired bootstrap</b> on per-item differences for a confidence interval, and size the set for the effect you need to detect.</li><li><b>Regression testing</b>: run the suite in CI on every prompt, model or retrieval change, and <b>gate</b> on per-category drops, not just the overall mean.</li></ul><p>Online, add user feedback, A/B tests and monitoring, because offline sets age.</p>',
      why: 'Every change to prompts, models, retrieval or tools can silently break something. A trustworthy evaluation loop is what lets teams ship LLM features quickly without regressions.',
      problem: 'Decide reliably whether a change to an LLM system makes it better or worse, and where.',
      where: 'Prompt and model upgrades, RAG pipelines (retrieval and answer quality), agents (task success), safety and refusal testing, vendor comparisons, CI pipelines for AI features.',
      happens: 'Build a categorised golden set → choose metrics (EM/F1, rubric judge, pairwise) → validate any judge against human labels → run both versions → swap orders, aggregate per category → bootstrap the difference → gate the release on regressions → keep adding failures found in production.',
      model: '<b>Marking exam scripts:</b> a strict answer key (exact match) fails “100 °C” for “100”. A tired second marker (the judge) gives long answers extra credit and favours whichever script is on top of the pile. A head examiner checks a sample against their own marks, shuffles the order, and will not declare one class better than another on twenty scripts.',
      outcomes: ['Design a categorised golden set.', 'Compute normalised exact match and token F1.', 'Validate an LLM judge with agreement and Cohen’s κ.', 'Detect and correct position and verbosity bias.', 'Use a paired bootstrap and sample-size reasoning.', 'Set up per-category regression gates in CI.']
    },
    B: {
      title: 'The upgrade that broke JSON',
      story: 'A team switched their assistant to a newer, chattier prompt. Spot checks looked great and the average judge score barely moved. A week later the billing system started rejecting replies, because the new prompt wrapped answers in sentences instead of returning the bare value the parser expected. A per-category regression suite would have caught it: format questions fell from 100 % to 50 % while factual questions did not change. They added that category gate to CI and a weekly batch of real failures to the golden set.',
      life: [['📝', 'Answer key', 'Reference answers.'], ['✅', 'Strict marking', 'Exact match.'], ['🧑‍🏫', 'Second marker', 'LLM judge.'], ['🔀', 'Shuffling scripts', 'Order swapping.'], ['📊', '“Is the difference real?”', 'Bootstrap CI.']],
      tech: [['Evaluation harnesses', 'Datasets, scorers, reports', ''], ['LLM-as-judge rubrics', 'Scoring open-ended answers', ''], ['RAG metrics', 'Retrieval hit rate, faithfulness', ''], ['CI integration', 'Gate merges on regressions', '']],
      map: [['Answer key', 'Golden set', ''], ['Marker bias', 'Judge bias', ''], ['Moderation sample', 'Human labels', ''], ['Class comparison', 'Version comparison', '']],
      reality: 'The most valuable test items are real failures from production, turned into regression cases so they never return.'
    },
    C: {
      intro: 'Metrics, agreement and uncertainty.',
      math: `<div class="formula">EM = [norm(out) = norm(ref)] · F1 = 2PR/(P + R), P = overlap/|out tokens|, R = overlap/|ref tokens|</div>
        <div class="formula">Cohen’s κ = (p_o − p_e) / (1 − p_e) · p_e = p₁q₁ + (1 − p₁)(1 − q₁)</div>
        <div class="formula">paired bootstrap: resample items with replacement, recompute mean(A − B), take 2.5 % and 97.5 % quantiles · n ≈ (z_{α/2} + z_β)² · 2p(1 − p) / Δ²</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Evaluation loop', desc: 'Fixed data, validated scorers, statistics, gates.',
        nodes: [['g', 10, 80, 170, 60, 'Golden set', 'categorised items', 'slate'], ['run', 230, 80, 170, 60, 'Run A and B', 'same inputs', 'blue'], ['m', 450, 10, 200, 60, 'Reference metrics', 'EM, F1', 'green'], ['j', 450, 150, 200, 60, 'LLM judge', 'validated, swapped', 'purple'], ['st', 710, 80, 180, 60, 'Statistics', 'bootstrap CI', 'amber'], ['gate', 940, 80, 150, 60, 'Gate', 'per category', 'red']],
        edges: [['g', 'run', ''], ['run', 'm', ''], ['run', 'j', ''], ['m', 'st', ''], ['j', 'st', ''], ['st', 'gate', 'ship?']]
      },
      legend: [['green', 'Cheap and exact'], ['purple', 'Scalable but biased'], ['amber', 'Uncertainty'], ['red', 'Decision']]
    },
    D: {
      intro: 'Score two versions of an assistant on a 20-question golden set. Step through exact match and token F1 item by item. Then compare a stand-in LLM judge with human labels to find its agreement, κ and verbosity bias. Run pairwise comparisons in both orders to expose position bias. Bootstrap the difference between versions to see how uncertain 20 items are, and how many you would need. Finally, gate the release per category. The sliders set the regression tolerance and the effect size you want to detect.',
      whatif: 'Set the tolerance to 15 points: which categories still fail, and would you ship?',
      reality: 'Judges are models too: pin their version, log their prompts, and re-validate when either changes.'
    },
    E: [
      ['Golden set', 'Categorised items + references.', 'Fixed yardstick.', '20 items: fact, math, format', 'Real tasks', 'Dataset', 'Score.'],
      ['Reference metrics', 'Normalised EM, token F1.', 'Cheap, exact.', 'A 70 % vs B 50 % EM', 'Outputs', 'Scores', 'Judge.'],
      ['Validate judge', 'Agreement and κ vs humans.', 'Trust the scorer.', '87.5 %, κ = 0.63', 'Judge + human labels', 'κ', 'Bias.'],
      ['Position bias', 'Swap order, compare.', 'Fair pairwise.', 'A wins 17 vs 7 by position', 'Pairs', 'Debiased verdicts', 'Stats.'],
      ['Uncertainty', 'Paired bootstrap, sample size.', 'Real or noise?', 'CI −0.15 … +0.50; n ≈ 1 005', 'Per-item diffs', 'Interval', 'Gate.'],
      ['Gate', 'Per-category drops.', 'Block regressions.', 'format −50 pts → fail', 'Category scores', 'Ship / block', 'Monitor.']
    ],
    F: [
      { term: 'Golden set', alias: ['golden set', 'eval set', 'test set', 'benchmark', 'evaluation dataset'], def: 'Fixed inputs with references or rubrics.', purpose: 'Comparable measurements.', how: 'Curate, categorise, version.', example: '20 items in 3 categories.', related: 'Regression gate', deep: '<p>Keep it out of prompts and fine-tuning data to avoid contamination.</p>' },
      { term: 'Exact match', alias: ['exact match', 'em', 'normalisation', 'normalization'], def: 'Output equals reference after normalising.', purpose: 'Strict, cheap scoring.', how: 'Lower-case, strip punctuation and articles.', example: '“100 °C” ≠ “100”.', related: 'Token F1', deep: '<p>Normalisation choices change scores: decide them up front.</p>' },
      { term: 'Token F1', alias: ['token f1', 'f1', 'overlap', 'squad f1'], def: 'Harmonic mean of token precision and recall.', purpose: 'Partial credit.', how: 'Count shared tokens.', example: '0.67 for “100 °C”.', related: 'Exact match', deep: '<p>Rewards overlap, not correctness: “not 12” vs “12” overlaps.</p>' },
      { term: 'LLM-as-judge', alias: ['llm as judge', 'llm-as-judge', 'judge', 'model grader', 'rubric'], def: 'A model scores or compares outputs.', purpose: 'Scale open-ended evaluation.', how: 'Rubric prompt, scores or pairwise.', example: 'Agreement 87.5 %.', related: 'Cohen’s kappa', deep: '<p>Ask for reasons before the score, and use clear rubrics.</p>' },
      { term: 'Cohen’s kappa', alias: ['kappa', 'cohen kappa', 'cohen’s kappa', 'inter-rater agreement', 'agreement'], def: 'Agreement corrected for chance.', purpose: 'Validate a judge.', how: '(p_o − p_e)/(1 − p_e).', example: '0.63 judge, 0.49 EM.', related: 'LLM-as-judge', deep: '<p>κ above about 0.6 is usually called substantial agreement.</p>' },
      { term: 'Position bias', alias: ['position bias', 'order bias', 'verbosity bias', 'self-preference', 'swap'], def: 'Verdict depends on order or length, not quality.', purpose: 'Known judge flaw.', how: 'Swap order; count only consistent wins.', example: '9 of 20 verdicts flip.', related: 'LLM-as-judge', deep: '<p>Length-controlled win rates adjust for verbosity.</p>' },
      { term: 'Paired bootstrap', alias: ['bootstrap', 'paired bootstrap', 'confidence interval', 'significance', 'sample size'], def: 'Resample items to get an interval for A − B.', purpose: 'Is the gap real?', how: '2 000 resamples, 2.5 / 97.5 % quantiles.', example: '[−0.15, 0.50].', related: 'Golden set', deep: '<p>Pairing on the same items removes item-difficulty noise.</p>' }
    ],
    G: function () {
      const E = VCS.leval, S = E.scores(), sum = k => S.reduce((a, s) => a + s[k], 0), J = [...S.map(s => +(s.jA >= 4)), ...S.map(s => +(s.jB >= 4))], Hh = [...S.map(s => +(s.ha >= 4)), ...S.map(s => +(s.hb >= 4))], EMk = [...S.map(s => s.emA), ...S.map(s => s.emB)];
      const kj = E.kappa(J, Hh), ke = E.kappa(EMk, Hh), pw = E.pairwise(), bs = E.bootstrap(S.map(s => s.emA), S.map(s => s.emB)), gate = E.gate(S, 0.1);
      return {
        intro: '20 golden items (7 fact, 7 math, 6 format) answered by versions A and B; human 1–5 scores; a stand-in judge.',
        steps: [
          ['Reference metrics', `<div class="calc">EM: A ${sum('emA')}/20, B ${sum('emB')}/20 · mean F1: A ${(sum('f1A') / 20).toFixed(3)}, B ${(sum('f1B') / 20).toFixed(3)}<br>item 1: “100 °C” vs “100” → EM 0, F1 ${S[0].f1A.toFixed(2)} (human 5)</div>`],
          ['Judge vs human (pass = score ≥ 4, 40 answers)', `<div class="calc">agreement p_o = ${kj.po.toFixed(3)}, chance p_e = ${kj.pe.toFixed(3)} → κ = <span class="hl">${kj.k.toFixed(2)}</span> · exact match vs human: p_o ${ke.po.toFixed(3)}, κ ${ke.k.toFixed(2)}</div>`],
          ['Verbosity bias', `<div class="calc">“${S[15].q}” B: “${S[15].b}” → judge ${S[15].jB}, human ${S[15].hb}</div>`],
          ['Position bias', `<div class="calc">A wins ${pw.aWhenFirst}/20 when shown first, ${pw.aWhenSecond}/20 when second → ${pw.inconsistent} verdicts flip; consistent A wins: ${pw.consistentA}</div>`],
          ['Is A really better?', `<div class="calc">mean EM difference ${bs.mean.toFixed(2)}; paired bootstrap 95 % CI [<span class="hl">${bs.lo.toFixed(2)}, ${bs.hi.toFixed(2)}</span>] includes 0 · to detect 5 points at 80 %: n ≈ ${E.sampleSize(0.8, 0.05)} per version</div>`],
          ['Regression gate (tolerance 10 points)', `<div class="calc">${gate.map(g => `${g.cat}: ${(g.a * 100).toFixed(0)} % → ${(g.b * 100).toFixed(0)} % ${g.fail ? '✗ FAIL' : '✓'}`).join(' · ')}</div>`]
        ],
        result: '<p>B is not proven worse overall on 20 items, but it clearly breaks format compliance. That category gate, not the mean, blocks the release.</p>',
        interpret: 'Treat any single score with suspicion: check the scorer, check the order, check the interval and look per category.',
        tryit: ['Two raters agree on 90 % of items; chance agreement is 50 %. κ?', '<div class="calc">(0.9 − 0.5)/(1 − 0.5) = <span class="hl">0.8</span></div>'],
        verify: { em: [sum('emA'), sum('emB')], f1: [+(sum('f1A') / 20).toFixed(3), +(sum('f1B') / 20).toFixed(3)], kj: [kj.po, +kj.k.toFixed(4)], ke: [ke.po, +ke.k.toFixed(4)], pw: [pw.aWhenFirst, pw.aWhenSecond, pw.inconsistent], bs: [bs.mean, bs.lo, bs.hi], n: [E.sampleSize(0.8, 0.05), E.sampleSize(0.8, 0.1)], gate: gate.map(g => g.fail), f0: +S[0].f1A.toFixed(4) }
      };
    },
    H: {
      tables: [
        { title: 'Scorers compared', head: ['Scorer', 'Cost', 'Open-ended?', 'Main risk'], rows: [['Exact match', 'Free', 'No', 'Too strict (units, wording)'], ['Token F1', 'Free', 'Partly', 'Rewards overlap, not truth'], ['LLM judge', 'Model calls', 'Yes', 'Verbosity, position bias'], ['Human review', 'High', 'Yes', 'Slow, inconsistent']] },
        { title: 'Results on the golden set', head: ['Measure', 'A', 'B'], rows: [['Exact match', '14/20', '10/20'], ['Mean token F1', '0.792', '0.592'], ['Judge pass (≥ 4)', '17', '15'], ['Human pass (≥ 4)', '17', '14']] },
        { title: 'Per-category gate (10-point tolerance)', head: ['Category', 'A', 'B', 'Gate'], rows: [['fact', '29 %', '29 %', 'pass'], ['math', '86 %', '71 %', 'FAIL'], ['format', '100 %', '50 %', 'FAIL']] }
      ],
      choose: { options: ['Exact match / F1', 'LLM judge (rubric)', 'Pairwise judge (swapped)', 'Human review'], questions: [['Short factual answers with known references', [3, 1, 0, 0], [1, 0, 0, 0], 'Cheap and exact.'], ['Grade 5 000 support replies for helpfulness nightly', [0, 3, 1, 1], [0, 1, 0, 0], 'Scale.'], ['Choose between two prompt versions on open-ended tasks', [0, 1, 3, 1], [0, 0, 1, 0], 'Pairwise, swapped.'], ['Calibrate a new judge before trusting it', [0, 0, 0, 3], [0, 0, 0, 1], 'Ground truth.']] }
    },
    I: {
      adv: [['Catches regressions early', 'CI gates.'], ['Comparable over time', 'Fixed set.'], ['Scales with judges', 'Open-ended tasks.'], ['Quantifies uncertainty', 'Bootstrap.']],
      dis: [['Building sets takes effort', 'Curation.'], ['Judges are biased', 'Need validation.'], ['Metrics can be gamed', 'Overfitting to the set.']],
      lim: [['Small sets are noisy', '20 items → ±30 points.'], ['Offline ≠ online', 'Needs monitoring.'], ['Contamination', 'Sets leaking into training.']],
      apps: [['Prompt and model upgrades', ''], ['RAG quality', ''], ['Agent task success', ''], ['Safety testing', '']]
    },
    J: {
      defs: [['Golden set', `A ${kw('fixed, categorised')} set of inputs with references.`], ['LLM-as-judge', `Using a model to ${kw('score or compare')} outputs.`], ['Cohen’s κ', `Agreement ${kw('corrected for chance')}.`]],
      two: [['Why swap answer order for a pairwise judge?', '<p>Cancel position bias.</p>'], ['Why is exact match not enough?', '<p>Misses paraphrase, units.</p>'], ['Why report per-category results?', '<p>Averages hide regressions.</p>']],
      five: [['Compute κ from an agreement table.', '<p>p_o, p_e.</p>'], ['Explain a paired bootstrap.', '<p>Resample items.</p>']],
      ten: [['Design an evaluation process for an LLM application: data, metrics, judge validation, bias control, statistics and release gates.', '<p>Full answer.</p>']],
      numerical: [['p_o = 0.875, p_e = 0.665: κ?', '<div class="calc"><span class="hl">0.63</span></div>'], ['Output “a red car”, reference “red car”: EM after removing articles?', '<div class="calc"><span class="hl">1</span></div>'], ['Pass rate 80 %, detect 10 points: n per version?', '<div class="calc"><span class="hl">252</span></div>']],
      marks: '<ul class="mb-0"><li>Data and metrics: 3.</li><li>Judge validation and bias: 4.</li><li>Statistics and gates: 3.</li></ul>',
      keywords: ['golden set', 'reference answer', 'exact match', 'normalisation', 'token F1', 'LLM-as-judge', 'rubric', 'human labels', 'Cohen’s kappa', 'position bias', 'verbosity bias', 'pairwise', 'bootstrap', 'confidence interval', 'regression gate']
    },
    K: [
      { t: 'mcq', q: 'A pairwise judge prefers A when A is shown first and B when B is shown first. What is this?', o: ['Position bias', 'Verbosity bias', 'Overfitting', 'Data leakage'], a: 0, why: 'Order effect.', no: [null, 'Length effect.', 'No.', 'No.'] },
      { t: 'num', q: 'Raters agree on 80 % of items; chance agreement is 60 %. Cohen’s κ?', a: 0.5, tol: 0.001, why: '0.2/0.4.' },
      { t: 'tf', q: 'True or false: a 20-item golden set is usually enough to prove a 5-point improvement.', a: false, why: 'Needs ~1 000.' },
      { t: 'tf', q: 'True or false: an LLM judge should be checked against human labels before it is trusted.', a: true, why: 'Validation.' },
      { t: 'fill', q: 'Resampling items with replacement to estimate an interval is the ____.', a: ['bootstrap', 'paired bootstrap'], why: 'Bootstrap.' },
      { t: 'num', q: 'Output “blue whale” vs reference “the blue whale”. Token F1 after removing articles?', a: 1, tol: 0.001, why: 'Identical tokens.' },
      { t: 'mcq', q: 'The overall score is flat but format answers fell 50 points. What should a release gate do?', o: ['Block: a category regressed beyond tolerance', 'Ship: the mean is flat', 'Ignore format', 'Lower the tolerance to 60 points'], a: 0, why: 'Per-category gate.', no: [null, 'Mean hides it.', 'No.', 'No.'] },
      { t: 'match', q: 'Match the scorer to its weakness.', o: [['Exact match', 'Fails correct paraphrases'], ['Token F1', 'Rewards overlap, not truth'], ['LLM judge', 'Prefers long answers'], ['Human review', 'Slow and costly']], why: 'Trade-offs.' },
      { t: 'scn', q: 'Version B beats A by 4 points on 30 items. What do you report?', o: ['The difference with a confidence interval, noting it likely includes 0', '“B is better”', '“A is better”', 'Nothing'], a: 0, why: 'Uncertainty.', no: [null, 'Overclaims.', 'Wrong.', 'Hides information.'] },
      { t: 'order', q: 'Order an evaluation loop.', o: ['Build a categorised golden set', 'Run both versions on it', 'Score with metrics and a validated judge', 'Bootstrap the difference', 'Gate the release per category'], why: 'Process.' }
    ],
    L: { scenario: 'Explain how you would evaluate a change to an LLM application.', model: '<p>“I would run both versions on a fixed, categorised golden set. For short answers I use normalised exact match and token F1 — here A scores 14/20 and B 10/20 — while noting EM fails correct answers like ‘100 °C’ for ‘100’. For open-ended quality I use an LLM judge, but only after checking it against human labels: this one agrees 87.5 % of the time, κ = 0.63, better than exact match’s 0.49, yet it rewards a wordy reply humans scored 2. In pairwise mode it picks A 17 times when A is first but 8 when second, so I always swap orders and count consistent wins. A paired bootstrap gives the 20-point gap a 95 % interval of −0.15 to 0.50 — not conclusive; detecting 5 points needs about 1 000 items. Finally I gate per category: format answers fell from 100 % to 50 %, so the change is blocked.”</p>', checklist: ['Golden set', 'EM and F1', 'Judge validation, κ', 'Bias and swapping', 'Bootstrap and sample size', 'Category gates'] },
    M: {
      myths: [['If it looks good in a demo, it is better.', 'Measure on a fixed set.', ''], ['LLM judges are neutral.', 'Position and verbosity bias.', ''], ['A higher mean means a better version.', 'Check the interval.', ''], ['Exact match is objective, so it is right.', 'Too strict.', ''], ['Averages are enough.', 'Gate per category.', '']],
      sheet: { def: 'Fixed data + validated scorers + statistics + gates.', flow: 'golden set → run A, B → EM/F1 + judge → swap → bootstrap → gate', points: ['Normalise before EM.', 'F1 = 2PR/(P + R).', 'κ = (p_o − p_e)/(1 − p_e).', 'Swap pairwise order.', 'Paired bootstrap CI.', 'Per-category tolerance.'], keywords: ['golden set', 'LLM judge', 'kappa', 'bootstrap', 'regression'] }
    }
  });
})();
