/* VisualCS content — evaluation in research: why and what to evaluate, qualitative vs quantitative evaluation, the systematic approach (goals and system, outcomes, metrics, parameters, factors, techniques, experimental design, analysis, presentation), analytical modelling vs simulation vs measurement, factorial and two-phase designs, confidence intervals for repeated runs, classification metrics, and verification vs validation (sections A–M). Simulation: js/viz/research-evaluation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const STEPS = [['State goals and define the system', 'Boundaries depend on the goals'], ['Identify outcomes', 'e.g. correct output, incorrect output, no output'], ['Select metrics', 'Criteria to compare performance: speed, accuracy, availability'], ['Identify parameters', 'Everything that affects performance; keep a growing list'], ['Select factors to study', 'Parameters that are varied; choose high-impact ones'], ['Select evaluation techniques', 'Analytical modelling, simulation or measurement'], ['Design experiments', 'Maximum information for minimum effort'], ['Analyse and interpret data', 'Compare alternatives; use statistics for variability'], ['Present results', 'Simple, clear, logically ordered graphs and tables']];
  const TECH = [['Analytical modelling', 'Quick', 'Less accurate', 1, 1], ['Simulation', 'Medium effort', 'Medium accuracy', 2, 2], ['Measurement', 'Most effort', 'Most accurate', 3, 3]];
  /** Pick the cheapest technique that meets an accuracy need (1–3) within an effort budget (1–3). */
  function technique(accuracy, effort) { const ok = TECH.filter(t => t[4] >= accuracy && t[3] <= effort); return ok.length ? ok[0][0] : 'None fits — relax accuracy or add effort'; }
  /** Full factorial runs = product of levels × replications. */
  const runs = (levels, reps = 1) => levels.reduce((a, b) => a * b, 1) * reps;
  const FACTORS = [['Batch size', 3], ['Learning rate', 4], ['Model', 2], ['Dataset', 2]];
  /** Two-phase design: phase 1 screens k factors at 2 levels; phase 2 studies the important few at more levels. */
  const twoPhase = (k, few, levels) => ({ p1: 2 ** k, p2: levels ** few, full: levels ** k });
  /** Mean and 95% t confidence interval of repeated runs. */
  const T95 = { 2: 12.706, 3: 4.303, 4: 3.182, 5: 2.776, 6: 2.571, 7: 2.447, 8: 2.365, 9: 2.306, 10: 2.262 };
  function ci(xs) { const n = xs.length, m = xs.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (n - 1)), h = (T95[n] || 1.96) * sd / Math.sqrt(n); return { n, m, sd, lo: m - h, hi: m + h, h }; }
  const RUNS_A = [12.1, 11.8, 12.6, 12.0, 12.3], RUNS_B = [11.6, 12.4, 11.9, 12.2, 11.7];
  const overlap = (a, b) => a.lo <= b.hi && b.lo <= a.hi;
  /** Classification metrics from a confusion matrix. */
  function metrics(tp, fp, fn, tn) { const P = tp + fp ? tp / (tp + fp) : 0, R = tp + fn ? tp / (tp + fn) : 0; return { acc: (tp + tn) / (tp + fp + fn + tn), precision: P, recall: R, f1: P + R ? 2 * P * R / (P + R) : 0, specificity: tn + fp ? tn / (tn + fp) : 0 }; }
  /** Scored test set: [score, true label]. */
  const SCORES = [[0.95, 1], [0.91, 1], [0.88, 0], [0.84, 1], [0.8, 1], [0.76, 0], [0.71, 1], [0.66, 0], [0.62, 1], [0.55, 0], [0.5, 0], [0.47, 1], [0.41, 0], [0.36, 0], [0.3, 0], [0.26, 1], [0.2, 0], [0.15, 0], [0.1, 0], [0.05, 0]];
  function confusion(th, data = SCORES) { let tp = 0, fp = 0, fn = 0, tn = 0; data.forEach(([s, y]) => { const p = s >= th; if (p && y) tp++; else if (p) fp++; else if (y) fn++; else tn++; }); return { tp, fp, fn, tn, ...metrics(tp, fp, fn, tn) }; }
  VCS.reseval = { STEPS, TECH, technique, runs, FACTORS, twoPhase, T95, ci, RUNS_A, RUNS_B, overlap, metrics, SCORES, confusion };

  VCS.defineTopic('research-evaluation', {
    tagline: 'Evaluation is the <b>systematic assessment</b> of a solution: state goals, pick <b>metrics</b>, <b>factors</b> and a technique (model, simulate or measure), <b>design experiments</b> for most information at least effort, then compare alternatives with <b>statistics</b> — and both <b>verify</b> and <b>validate</b>.',
    A: {
      what: 'After finding literature, formulating the problem, writing the proposal and choosing a methodology, you must show that your solution works. Evaluation is the systematic assessment of the relevance, adequacy, progress, efficiency, effectiveness and impact of a procedure (adapted from the World Health Organization). Qualitative evaluation explores ideas and formulates a theory or hypothesis; it is analysed by summarising, categorising and interpreting, expressed mainly in words, and concerned with understanding context, complexity and subjectivity — it helps you understand something. Quantitative evaluation tests theories and hypotheses; it is analysed with mathematics and statistics, expressed in numbers, graphs and tables, and concerned with testing, measurement, objectivity and replicability — it confirms or tests something. The objectives are to select appropriate evaluation techniques and performance metrics, conduct measurements correctly, use proper statistics to compare alternatives, design measurement and simulation experiments that give the most information with the least effort, and perform simulations correctly. A systematic approach has nine steps. State the goals and define the system — the definition depends on the goals, so identify the system’s boundaries. Identify the possible outcomes (a correct output, an incorrect output, no output). Select metrics, the criteria to compare performance: network speed, accuracy, availability; accuracy for classifiers. Identify every parameter that affects performance — the list will not be complete at first, so keep a working list that grows as you progress. Select factors: divide parameters into those to be studied and those that are not; factors are the parameters varied during evaluation, chosen for their expected high impact. Select the evaluation technique according to time, resources and the accuracy needed: analytical modelling is quick but less accurate, simulation takes medium effort for medium accuracy, and measurement typically takes most effort and is most accurate. Design the experiments to maximise results with minimal effort: a full factorial design runs every combination of factor levels (3 × 4 × 2 × 2 = 48 configurations, 240 runs with five replications), so designs can be multiphase — phase 1 screens many factors at few levels (2⁶ = 64 runs for six factors at two levels), phase 2 studies the few important factors at more levels — paying attention to resources such as computing power and giving enough information for others to replicate the work. Analyse and interpret: compare alternatives while considering the variability of simulation and measurement results with statistics — the mean of repeated runs with a confidence interval m ± t·s/√n; if the intervals of two alternatives overlap substantially, the difference may not be significant — and remember that interpretation, turning results into conclusions, is key. Present results with simplicity and clarity: minimal statistical jargon, graphs with proper scaling, easily understandable, logically ordered from simple to complex, and with graphs, tables and findings explained. Validation compares the conceptual model with the real system (are we building the right thing?); verification compares two or more results to ensure accuracy (are we building it right?). For a binary classifier, predictions against ground truth give true positives, true negatives, false positives and false negatives, from which accuracy (TP + TN)/all, precision TP/(TP + FP), recall TP/(TP + FN) and F1 = 2PR/(P + R) are computed; moving the decision threshold trades precision for recall, and on imbalanced data accuracy alone misleads.',
      why: 'A result without a sound evaluation is an opinion; reviewers reject papers whose metrics, baselines or statistics are weak.',
      problem: 'Demonstrate, credibly and efficiently, how well a solution performs and whether it beats alternatives.',
      where: 'Experimental chapters, benchmarking, ML model evaluation, network and systems performance studies, user studies.',
      happens: 'Goals and system → outcomes → metrics → parameters → factors → technique → experimental design → analysis with statistics → presentation; verify and validate.',
      model: '<b>A car road test:</b> decide what matters (fuel economy, braking), what you will vary (load, speed), whether to calculate, simulate or drive it, repeat each run, and report averages with error bars.',
      outcomes: ['Define evaluation; contrast qualitative and quantitative.', 'Apply the nine-step systematic approach.', 'Choose between modelling, simulation and measurement.', 'Count factorial runs and design two-phase experiments.', 'Compare alternatives with confidence intervals and classifier metrics.']
    },
    B: {
      title: 'Is the new algorithm faster?',
      story: 'A student’s new scheduler runs in 12.16 s on average over five runs; the baseline averages 11.96 s. Before claiming anything, she computes 95% confidence intervals: 11.78–12.54 s and 11.54–12.38 s. They overlap heavily, so there is no evidence of a real difference. She then evaluates her classifier: at threshold 0.5 it gets precision 0.55 and recall 0.75 on a test set of 20; raising the threshold to 0.7 gives precision 0.71 but recall drops to 0.63.',
      life: [['🚗', 'A road test', 'Repeat runs.'], ['🍰', 'Baking trials', 'Factors and levels.'], ['🩺', 'Medical tests', 'Precision vs recall.'], ['🏁', 'Lap times', 'Confidence intervals.'], ['🧮', 'Back-of-envelope', 'Analytical model.']],
      tech: [['Simulators', 'ns-3, discrete-event', ''], ['Benchmarks', 'Standard workloads', ''], ['Statistics', 't intervals, tests', ''], ['ML metrics', 'Precision, recall, F1', '']],
      map: [['Fuel, braking', 'Metrics', ''], ['Load, speed', 'Factors', ''], ['Several drives', 'Replications', ''], ['Error bars', 'Confidence intervals', '']],
      reality: 'Reproducibility studies in ML and systems keep finding that claimed improvements vanish under proper baselines and repeated runs.'
    },
    C: {
      intro: 'Plan what to vary, repeat what you measure, compare with intervals.',
      math: `<div class="formula">runs = Π levelsᵢ × reps &nbsp;·&nbsp; 95% CI = m ± t₀.₉₇₅,ₙ₋₁·s/√n</div>
        <div class="formula">precision = TP/(TP + FP) · recall = TP/(TP + FN) · F1 = 2PR/(P + R) · accuracy = (TP + TN)/N</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Systematic evaluation', desc: 'Goals and system, metrics, factors, technique, experimental design, analysis and presentation; verification and validation alongside.',
        nodes: [['g', 10, 70, 160, 60, 'Goals & system', 'boundaries', 'slate'], ['m', 200, 70, 160, 60, 'Metrics', 'outcomes', 'blue'], ['f', 390, 70, 160, 60, 'Factors', 'parameters', 'purple'], ['t', 580, 70, 160, 60, 'Technique', 'model/sim/measure', 'amber'], ['d', 770, 10, 150, 54, 'Design', 'factorial', 'green'], ['a', 770, 136, 150, 54, 'Analyse', 'statistics', 'red'], ['p', 950, 70, 140, 60, 'Present', 'clear graphs', 'slate']],
        edges: [['g', 'm', ''], ['m', 'f', ''], ['f', 't', ''], ['t', 'd', ''], ['d', 'a', ''], ['a', 'p', '']]
      },
      legend: [['blue', 'Metrics'], ['purple', 'Factors'], ['amber', 'Technique'], ['green', 'Design'], ['red', 'Analysis']]
    },
    D: {
      intro: 'Walk the nine steps, compare techniques, count factorial runs, compare two algorithms with confidence intervals, and move a classifier threshold to see precision and recall trade off.',
      whatif: 'Lower the threshold to 0.2: what happens to recall and to precision?',
      reality: 'The t-interval assumes roughly normal run times; with few runs, more runs beat cleverer statistics.'
    },
    E: [
      ['Why evaluate', 'Systematic assessment of a procedure.', 'Credible claims.', 'WHO definition', 'Solution', 'Evidence', 'Steps.'],
      ['Nine steps', 'Goals to presentation.', 'Systematic.', 'Boundaries', 'Goals', 'Plan', 'Technique.'],
      ['Techniques', 'Model, simulate, measure.', 'Effort vs accuracy.', 'Trade-off', 'Budget', 'Choice', 'Design.'],
      ['Experimental design', 'Factorial, two-phase.', 'Most information, least effort.', 'Levels', 'Factors', 'Runs', 'Analyse.'],
      ['Analysis', 'Confidence intervals.', 'Variability.', 'Overlap', 'Runs', 'Comparison', 'Metrics.'],
      ['Metrics and V&V', 'Precision, recall; verify and validate.', 'Right thing, built right.', 'Threshold', 'Predictions', 'Scores', 'Done.']
    ],
    F: [
      { term: 'Evaluation', alias: ['evaluation', 'systematic evaluation', 'performance evaluation'], def: 'The systematic assessment of the relevance, adequacy, progress, efficiency, effectiveness and impact of a procedure.', purpose: 'Credible results.', how: 'Nine steps.', example: 'Scheduler runtime.', related: 'Methodology', deep: '<p>Qualitative or quantitative.</p>' },
      { term: 'Metric', alias: ['metric', 'metrics', 'performance metric'], def: 'A criterion for comparing performance.', purpose: 'Measure success.', how: 'Speed, accuracy, availability.', example: 'F1.', related: 'Outcome', deep: '<p>Choose from the goals.</p>' },
      { term: 'Parameters and factors', alias: ['parameter', 'factors', 'factor', 'levels'], def: 'Parameters affect performance; factors are those deliberately varied.', purpose: 'Control the experiment.', how: 'Pick high-impact factors.', example: 'Learning rate, 4 levels.', related: 'Factorial design', deep: '<p>Keep a growing list.</p>' },
      { term: 'Evaluation technique', alias: ['analytical modelling', 'analytical modeling', 'simulation', 'measurement'], def: 'Analytical modelling, simulation or measurement.', purpose: 'Balance effort and accuracy.', how: 'By time, resources, accuracy.', example: 'Simulate a network.', related: 'Validation', deep: '<p>Quick → medium → most accurate.</p>' },
      { term: 'Factorial design', alias: ['factorial design', 'full factorial', 'two-phase design', 'experimental design', 'design of experiments'], def: 'Running all combinations of factor levels.', purpose: 'Effects and interactions.', how: 'Π levels × reps; screen first.', example: '48 × 5 = 240.', related: 'Factors', deep: '<p>2ᵏ screening.</p>' },
      { term: 'Confidence interval of runs', alias: ['confidence interval', 'repeated runs', 'variability', 'error bars'], def: 'm ± t·s/√n for repeated measurements.', purpose: 'Compare alternatives honestly.', how: 'Overlap means no clear difference.', example: '11.78–12.54 s.', related: 'Hypothesis testing', deep: '<p>Report n and s.</p>' },
      { term: 'Verification and validation', alias: ['verification', 'validation', 'precision', 'recall', 'f1'], def: 'Verification checks results agree and are accurate; validation checks the model matches the real system.', purpose: 'Built right; right thing.', how: 'Compare results; compare with reality.', example: 'Simulator vs testbed.', related: 'Metrics', deep: '<p>Classifier metrics from TP, FP, FN, TN.</p>' }
    ],
    G: function () {
      const E = VCS.reseval, a = E.ci(E.RUNS_A), b = E.ci(E.RUNS_B), r = E.runs(E.FACTORS.map(f => f[1]), 5), tp = E.twoPhase(6, 2, 5), c5 = E.confusion(0.5), c7 = E.confusion(0.7), m = E.metrics(80, 20, 10, 890);
      return {
        intro: 'Runs, intervals and metrics.',
        steps: [
          ['Factorial', `<div class="calc">3 × 4 × 2 × 2 × 5 reps = ${r} runs</div>`],
          ['Two-phase', `<div class="calc">phase 1: 2⁶ = ${tp.p1}; phase 2: 5² = ${tp.p2} (vs 5⁶ = ${tp.full})</div>`],
          ['Intervals', `<div class="calc">A ${a.m.toFixed(2)} ± ${a.h.toFixed(2)} → [${a.lo.toFixed(2)}, ${a.hi.toFixed(2)}]\nB ${b.m.toFixed(2)} ± ${b.h.toFixed(2)} → [${b.lo.toFixed(2)}, ${b.hi.toFixed(2)}]\noverlap → ${E.overlap(a, b) ? 'no clear difference' : 'different'}</div>`],
          ['Threshold 0.5', `<div class="calc">TP ${c5.tp} FP ${c5.fp} FN ${c5.fn} TN ${c5.tn} → P ${c5.precision.toFixed(2)}, R ${c5.recall.toFixed(2)}, F1 ${c5.f1.toFixed(2)}</div>`],
          ['Imbalance', `<div class="calc">TP 80 FP 20 FN 10 TN 890 → accuracy ${m.acc.toFixed(2)} but precision ${m.precision.toFixed(2)}</div>`]
        ],
        result: `<p>${r} runs for the full design; the two algorithms are not distinguishable; at 0.7 precision rises to ${c7.precision.toFixed(2)} and recall falls to ${c7.recall.toFixed(2)}.</p>`,
        interpret: 'Always report variability, and pick metrics that match the cost of each error.',
        tryit: ['TP 30, FP 10, FN 20, TN 40: F1?', `<div class="calc">P 0.75, R 0.6 → <span class="hl">${E.metrics(30, 10, 20, 40).f1.toFixed(3)}</span></div>`],
        verify: { a, b, r, tp, c5, c7, m, ov: E.overlap(a, b), t3: E.metrics(30, 10, 20, 40), tech: E.technique(2, 3) }
      };
    },
    H: {
      tables: [
        { title: 'Evaluation techniques', head: ['Technique', 'Effort', 'Accuracy'], rows: VCS.reseval.TECH.map(t => t.slice(0, 3)) },
        { title: 'Qualitative vs quantitative evaluation', head: ['', 'Qualitative', 'Quantitative'], rows: [['Focus', 'Explore ideas, form hypotheses', 'Test theories and hypotheses'], ['Analysis', 'Summarise, categorise, interpret', 'Mathematics and statistics'], ['Expressed in', 'Words', 'Numbers, graphs, tables'], ['Key terms', 'Context, complexity, subjectivity', 'Measurement, objectivity, replicability']] }
      ],
      choose: { options: ['Analytical modelling', 'Simulation', 'Measurement'], questions: [['A quick estimate during design', [3, 1, 0], [1, 0, 0], 'Quick.'], ['A network of 10 000 nodes you cannot build', [1, 3, 0], [0, 1, 0], 'Simulate.'], ['Final claims about a deployed system', [0, 1, 3], [0, 0, 1], 'Most accurate.']] }
    },
    I: {
      adv: [['Credibility', 'Systematic and statistical.'], ['Efficiency', 'Designed experiments.'], ['Replicability', 'Enough detail.'], ['Clarity', 'Clear presentation.']],
      dis: [['Cost', 'Runs and hardware.'], ['Complexity', 'Many factors.'], ['Baselines', 'Fair comparisons need careful re-implementation.']],
      lim: [['Model assumptions', 'Analytical and simulated results need validation.'], ['Few runs', 'Wide intervals.'], ['Metric choice', 'Can hide failure modes.']],
      apps: [['ML benchmarks', ''], ['Systems performance', ''], ['Network studies', ''], ['User studies', '']]
    },
    J: {
      defs: [['Evaluation', `The ${kw('systematic assessment')} of the relevance, adequacy, progress, efficiency, effectiveness and impact of a procedure.`], ['Factor', `A parameter ${kw('deliberately varied')} in an evaluation.`], ['Validation', `Comparing the ${kw('conceptual model with the real system')}.`]],
      two: [['Three evaluation techniques?', `<p>${kw('Analytical modelling, simulation, measurement')}.</p>`], ['Verification vs validation?', '<p>Results agree/accurate vs model matches reality.</p>'], ['Why repeat runs?', '<p>Measure variability; confidence intervals.</p>']],
      five: [['List the steps of a systematic evaluation.', '<p>Nine steps.</p>'], ['Explain precision and recall.', '<p>Formulas; threshold trade-off; imbalance.</p>']],
      ten: [['Design an evaluation for a system you are building: metrics, factors, technique, experiments, analysis and presentation.', '<p>Nine steps applied; factorial count; CIs; V&V.</p>']],
      numerical: [['Factors with 2, 3, 3 levels, 4 reps: runs?', '<div class="calc"><span class="hl">72</span></div>'], ['TP 45, FP 5, FN 15: precision, recall?', '<div class="calc"><span class="hl">0.9, 0.75</span></div>']],
      marks: '<ul class="mb-0"><li>Definition and types: 2.</li><li>Steps and techniques: 4.</li><li>Design, statistics, metrics: 4.</li></ul>',
      keywords: ['evaluation', 'qualitative', 'quantitative', 'system boundaries', 'outcomes', 'metrics', 'parameters', 'factors', 'analytical modelling', 'simulation', 'measurement', 'factorial', 'two-phase', 'confidence interval', 'precision', 'recall', 'verification', 'validation']
    },
    K: [
      { t: 'mcq', q: 'Which evaluation technique is typically most accurate but takes most effort?', o: ['Measurement', 'Analytical modelling', 'Simulation', 'Guessing'], a: 0, why: 'Most effort, most accurate.', no: [null, 'Quick.', 'Medium.', 'No.'] },
      { t: 'num', q: 'Factors with 3, 4, 2 and 2 levels, full factorial, 5 replications. Runs?', a: 240, tol: 0, why: '48 × 5.' },
      { t: 'tf', q: 'True or false: if two alternatives’ 95% intervals overlap heavily, you should claim one is better.', a: false, why: 'No clear difference.' },
      { t: 'mcq', q: 'Validation means…', o: ['Comparing the conceptual model to the real system', 'Comparing two results for accuracy', 'Formatting graphs', 'Choosing factors'], a: 0, why: 'Right thing.', no: [null, 'Verification.', 'No.', 'No.'] },
      { t: 'num', q: 'TP 40, FP 10, FN 10. Precision?', a: 0.8, tol: 0.001, why: '40/50.' },
      { t: 'order', q: 'Order the systematic approach (first five).', o: ['State goals and define the system', 'Identify outcomes', 'Select metrics', 'Identify parameters', 'Select factors'], why: 'Steps.' },
      { t: 'match', q: 'Match the term.', o: [['Factor', 'A parameter varied in the study'], ['Metric', 'A criterion to compare performance'], ['Outcome', 'Correct, incorrect or no output'], ['Replication', 'Repeating a configuration']], why: 'Vocabulary.' },
      { t: 'fill', q: 'Phase 1 of a two-phase design screens many factors at ____ levels.', a: ['few', 'two', '2'], why: 'Screening.' },
      { t: 'scn', q: 'A classifier is 97% accurate on data with 9% positives but misses many positives. Report…', o: ['Precision and recall too', 'Only accuracy', 'Only training loss', 'Nothing'], a: 0, why: 'Imbalance.', no: [null, 'Misleading.', 'No.', 'No.'] },
      { t: 'mcq', q: 'Results should be presented…', o: ['Simply, clearly, logically ordered with explained graphs', 'With maximum jargon', 'Unscaled graphs', 'Without explanation'], a: 0, why: 'Clarity.', no: [null, 'No.', 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain how to evaluate a solution systematically in a research project.', model: '<p>“<b>Evaluation</b> is the systematic assessment of relevance, adequacy, progress, efficiency, effectiveness and impact — <b>qualitative</b> to understand, <b>quantitative</b> to test. I state goals and define the system’s boundaries, identify <b>outcomes</b>, select <b>metrics</b>, list <b>parameters</b> and choose high-impact <b>factors</b>. I pick a technique — <b>analytical modelling</b> (quick), <b>simulation</b> (medium) or <b>measurement</b> (most accurate) — and <b>design experiments</b>: a full factorial needs Π levels × replications runs, so I screen first in a <b>two-phase</b> design. I analyse with statistics, comparing <b>confidence intervals</b> of repeated runs, and for classifiers report <b>precision, recall and F1</b> as well as accuracy. Results are presented simply and clearly, and the work is <b>verified</b> and <b>validated</b>.”</p>', checklist: ['Definition', 'Qual vs quant', 'Goals and system', 'Outcomes', 'Metrics', 'Parameters', 'Factors', 'Technique', 'Design', 'Statistics', 'Classifier metrics', 'Presentation', 'V&V'] },
    M: {
      myths: [['One run proves it.', 'Repeat and report intervals.', ''], ['Accuracy is enough.', 'Precision and recall.', ''], ['Simulation equals reality.', 'Validate it.', ''], ['Vary everything.', 'Design experiments.', ''], ['More jargon impresses.', 'Simplicity and clarity.', '']],
      sheet: { def: 'Systematic assessment of how well a solution performs.', flow: 'goals → outcomes → metrics → parameters → factors → technique → design → analyse → present', points: ['Model/simulate/measure.', 'Π levels × reps.', 'm ± t·s/√n.', 'P, R, F1.', 'Verify and validate.'], keywords: ['metrics', 'factors', 'factorial', 'confidence interval'], formula: 'F1 = 2PR/(P + R)' }
    }
  });
})();
