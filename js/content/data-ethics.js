/* VisualCS content — Data ethics: bias, fairness metrics, mitigation and privacy (k-anonymity) (sections A–M). Simulation: js/viz/data-ethics.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const sig = z => 1 / (1 + Math.exp(-z));
  /**
   * Seeded synthetic loan applicants in two groups. Each has a true outcome y (1 = would repay)
   * and a model score in (0, 1). Group B has a lower base rate and scores shifted down — the kind
   * of gap produced by biased historical data and proxy features.
   */
  function population(seed) {
    const r = VCS.rng(seed || 21), P = [];
    const spec = { A: { n: 250, base: 0.6, mu1: 1.1, mu0: -1.0 }, B: { n: 250, base: 0.45, mu1: 0.55, mu0: -1.25 } };
    Object.entries(spec).forEach(([g, s]) => { for (let i = 0; i < s.n; i++) { const y = r.next() < s.base ? 1 : 0; P.push({ g, y, s: sig(r.normal(y ? s.mu1 : s.mu0, 1.1)) }); } });
    return P;
  }
  /** Confusion matrix and rates for one group at threshold t (approve if score ≥ t). */
  function groupStats(P, g, t) {
    const G = P.filter(p => p.g === g); let TP = 0, FP = 0, TN = 0, FN = 0;
    G.forEach(p => { const yhat = p.s >= t ? 1 : 0; if (yhat && p.y) TP++; else if (yhat) FP++; else if (p.y) FN++; else TN++; });
    const n = G.length;
    return { g, n, TP, FP, TN, FN, base: (TP + FN) / n, sel: (TP + FP) / n, tpr: TP + FN ? TP / (TP + FN) : 0, fpr: FP + TN ? FP / (FP + TN) : 0, ppv: TP + FP ? TP / (TP + FP) : 0, acc: (TP + TN) / n };
  }
  /** All fairness metrics for thresholds (tA, tB). */
  function metrics(P, tA, tB) {
    const A = groupStats(P, 'A', tA), B = groupStats(P, 'B', tB), N = A.n + B.n;
    return { A, B, acc: (A.TP + A.TN + B.TP + B.TN) / N, dp: A.sel - B.sel, di: Math.min(A.sel, B.sel) / (Math.max(A.sel, B.sel) || 1), eo: A.tpr - B.tpr, eodds: Math.max(Math.abs(A.tpr - B.tpr), Math.abs(A.fpr - B.fpr)), pp: A.ppv - B.ppv };
  }
  /** Find group B’s threshold that best matches a target statistic of group A. */
  function matchB(P, tA, key) {
    const target = groupStats(P, 'A', tA)[key]; let best = tA, bd = Infinity;
    for (let t = 0.02; t <= 0.98 + 1e-9; t += 0.005) { const d = Math.abs(groupStats(P, 'B', t)[key] - target); if (d < bd - 1e-12) { bd = d; best = Math.round(t * 1000) / 1000; } }
    return best;
  }
  /** Policies: one threshold for all, or per-group thresholds achieving a fairness criterion. */
  function policy(P, name, t) {
    if (name === 'parity') return { tA: t, tB: matchB(P, t, 'sel') };
    if (name === 'opportunity') return { tA: t, tB: matchB(P, t, 'tpr') };
    return { tA: t, tB: t };
  }
  /* ---- k-anonymity ---- */
  const RECORDS = [
    ['Nimal', 23, '10115', 'Flu'], ['Kasun', 27, '10118', 'Asthma'], ['Dilani', 29, '10112', 'Flu'], ['Ruwan', 34, '10250', 'Diabetes'],
    ['Sachini', 36, '10254', 'Flu'], ['Amaya', 31, '10257', 'Diabetes'], ['Tharindu', 45, '10115', 'Heart'], ['Ishara', 47, '10113', 'Heart'],
    ['Chamath', 42, '10119', 'Heart'], ['Hiruni', 58, '10251', 'Asthma'], ['Pasan', 53, '10259', 'Flu'], ['Nadeesha', 56, '10252', 'Diabetes']
  ].map(([name, age, zip, cond]) => ({ name, age, zip, cond }));
  const genAge = (a, lv) => (lv === 0 ? String(a) : lv === 1 ? `${Math.floor(a / 10) * 10}–${Math.floor(a / 10) * 10 + 9}` : a < 40 ? '< 40' : '≥ 40');
  const genZip = (z, lv) => (lv === 0 ? z : z.slice(0, 5 - lv) + '*'.repeat(lv));
  /** Generalise quasi-identifiers and measure k (smallest equivalence class) and l (fewest distinct conditions in a class). */
  function anonymise(ageLv, zipLv) {
    const rows = RECORDS.map(r => ({ ...r, qa: genAge(r.age, ageLv), qz: genZip(r.zip, zipLv) })), cls = {};
    rows.forEach(r => { const k = r.qa + '|' + r.qz; (cls[k] = cls[k] || []).push(r); });
    const groups = Object.values(cls);
    return { rows, groups, k: Math.min(...groups.map(g => g.length)), l: Math.min(...groups.map(g => new Set(g.map(r => r.cond)).size)) };
  }
  VCS.fair = { population, groupStats, metrics, matchB, policy, RECORDS, genAge, genZip, anonymise };

  VCS.defineTopic('data-ethics', {
    tagline: 'A model can be accurate and still unfair. Data ethics asks who is harmed, who is left out and who is accountable — and fairness metrics turn those questions into numbers: <b>demographic parity</b>, <b>disparate impact</b>, <b>equal opportunity</b>, <b>equalised odds</b>. Privacy tools such as <b>k-anonymity</b> protect the people inside the data.',
    A: {
      what: 'Data and AI ethics is the set of values, principles and techniques that guide right conduct in developing and using data-driven systems. Key concerns are bias and fairness (systematically favouring one group), privacy, ownership and consent, transparency and explainability, accountability, safety, and social effects such as job loss and surveillance. Group fairness metrics compare a model’s decisions or error rates across groups defined by a sensitive attribute; privacy techniques such as k-anonymity limit re-identification.',
      why: 'Data-driven systems now decide loans, hiring, policing, medical triage and what news we see. Historical data encodes past discrimination; models can reproduce and amplify it at scale and without anyone noticing — unless we measure.',
      problem: 'Build and deploy data systems that are fair, private, transparent and accountable, and detect harm before (and after) it happens.',
      where: 'Credit scoring, recruitment screening, recommender systems, face recognition, healthcare risk scores, predictive policing, insurance pricing, public-sector decision support.',
      happens: 'Frame the problem (who is affected?) → audit the data (representation, labels, proxies) → train → measure outcomes by group (confusion matrices) → compute fairness metrics → mitigate (re-sample/re-weight data, constrain training, or adjust thresholds) → document, explain, monitor, and provide recourse.',
      model: '<b>An exam marked with a biased answer key:</b> it can be applied perfectly consistently (high “accuracy”) and still be unfair to one group, because the key itself was written from a biased history.',
      outcomes: ['List the main ethical issues in data science and where bias enters a pipeline.', 'Compute selection rate, TPR, FPR and precision per group from confusion matrices.', 'Compute demographic parity difference, disparate impact (80% rule), equal opportunity and equalised odds.', 'Explain why fairness criteria conflict when base rates differ.', 'Apply k-anonymity by generalising quasi-identifiers, and state its limits (l-diversity).']
    },
    B: {
      title: 'The loan model that learned the past',
      story: 'A bank trains a model on ten years of approvals. In the past, people from one district were rarely approved, so the data shows them repaying less often — partly because they were given worse terms. The model never sees the district, but it sees the postcode, which is a perfect proxy. It is 80% accurate overall, yet approves one group at half the rate of the other, and rejects many of their applicants who would have repaid. Nobody wrote a biased rule; the bias was in the data.',
      life: [['🏦', 'Approval decision', 'Model prediction ŷ.'], ['👥', 'District / gender / ethnicity', 'Sensitive attribute.'], ['📮', 'Postcode', 'Proxy variable.'], ['📜', 'Past approvals', 'Biased historical labels.'], ['⚖️', 'Approval rate per group', 'Demographic parity.'], ['✅', 'Good payers approved per group', 'Equal opportunity (TPR).']],
      tech: [['Selection rate', '(TP + FP)/n', ''], ['TPR (recall)', 'TP/(TP + FN)', ''], ['FPR', 'FP/(FP + TN)', ''], ['Disparate impact', 'min rate / max rate', '< 0.8 flags concern'], ['k-anonymity', 'Each record hides among ≥ k', '']],
      map: [['“They approve us less”', 'Demographic parity gap', ''], ['“Good payers like me get rejected”', 'Equal-opportunity gap', ''], ['“Can I be identified in the data?”', 'k-anonymity', ''], ['“Why was I rejected?”', 'Explainability, recourse', '']],
      reality: 'Removing the sensitive attribute (“fairness through unawareness”) rarely works because of proxies; measuring fairness requires the attribute — under careful governance.'
    },
    C: {
      intro: 'Where bias enters, and the fairness metrics computed from per-group confusion matrices.',
      math: `<div class="formula">Selection rate = (TP + FP)/n &nbsp;·&nbsp; TPR = TP/(TP + FN) &nbsp;·&nbsp; FPR = FP/(FP + TN) &nbsp;·&nbsp; PPV = TP/(TP + FP)</div>
        <div class="formula" style="font-size:1rem">Demographic parity: P(ŷ=1|A) = P(ŷ=1|B) &nbsp; Disparate impact = min/max selection rate ≥ 0.8 &nbsp; Equal opportunity: TPR_A = TPR_B &nbsp; Equalised odds: TPR and FPR equal</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Where bias enters and how it is fixed', desc: 'Bias can enter through problem framing, unrepresentative or historically biased data and proxy features, model and tool choices, and deployment without monitoring. Mitigation can happen before training by re-sampling or re-weighting data, during training with fairness constraints, or after training by adjusting decision thresholds per group, followed by documentation, explanation and monitoring.',
        nodes: [['fr', 20, 20, 170, 56, 'Problem framing', 'who is affected?', 'red'], ['da', 210, 20, 170, 56, 'Data', 'history, proxies, gaps', 'red'], ['mo', 400, 20, 170, 56, 'Model / tools', 'bias-blind 3rd party', 'red'], ['de', 590, 20, 170, 56, 'Deployment', 'no monitoring', 'red'], ['pre', 210, 150, 170, 60, 'Pre-processing', 're-sample, re-weight', 'green'], ['in', 400, 150, 170, 60, 'In-processing', 'fairness constraints', 'green'], ['post', 590, 150, 170, 60, 'Post-processing', 'group thresholds', 'green'], ['gov', 830, 85, 230, 64, 'Governance', 'document · explain · audit', 'purple']],
        edges: [['fr', 'da', ''], ['da', 'mo', ''], ['mo', 'de', ''], ['da', 'pre', ''], ['mo', 'in', ''], ['de', 'post', ''], ['de', 'gov', ''], ['post', 'gov', '']]
      },
      legend: [['red', 'Where bias enters'], ['green', 'Mitigation'], ['purple', 'Accountability']]
    },
    D: {
      intro: '<b>Fairness</b>: 500 synthetic loan applicants in groups A and B with model scores. Step through per-group confusion matrices, selection rates (demographic parity, disparate impact) and error rates (equal opportunity, equalised odds). Then apply a policy — one threshold for everyone, per-group thresholds for parity, or for equal opportunity — and compare the trade-offs. <b>Privacy</b>: generalise age and postcode in a small medical table until every person hides in a group of at least k.',
      whatif: 'Move the threshold: one setting can never zero all gaps at once because the groups have different base rates. In the privacy mode, notice that a class can be 3-anonymous but everyone in it has the same condition — an attacker still learns it (l-diversity = 1).',
      reality: 'The data is synthetic and seeded. Group B has a lower repayment base rate and lower scores, as biased history and proxy features would produce. Per-group thresholds are found by scanning group B’s threshold to match group A’s rate.'
    },
    E: [
      ['Frame the problem and data', 'Who is affected, which harms matter, which attribute is sensitive; audit representation and labels.', 'Bias often starts here.', 'Team', 'Use case, data', 'Risk assessment', 'Measure.'],
      ['Measure outcomes by group', 'Confusion matrix for each group at the decision threshold.', 'Fairness is about distributions of errors and benefits.', 'Analyst', 'Predictions + labels', 'Per-group counts', 'Metrics.'],
      ['Group parity metrics', 'Selection rates, demographic parity difference, disparate impact (80% rule).', 'Equal access to the benefit.', 'Analyst', 'Counts', 'DP, DI', 'Error rates.'],
      ['Error-rate metrics', 'TPR and FPR gaps: equal opportunity, equalised odds; precision gap.', 'Equal treatment of the deserving.', 'Analyst', 'Counts', 'EO, EOdds', 'Mitigate.'],
      ['Mitigate', 'Pre-processing (re-weight), in-processing (constraints) or post-processing (group thresholds); weigh trade-offs.', 'Criteria conflict when base rates differ.', 'Team', 'Metrics', 'Adjusted system', 'Govern.'],
      ['Privacy and accountability', 'Remove identifiers, generalise quasi-identifiers (k-anonymity), document, explain, monitor.', 'Protect individuals; allow recourse.', 'Organisation', 'Data, model', 'Governed system', 'Deploy.']
    ],
    F: [
      { term: 'Bias and fairness', alias: ['bias', 'fairness', 'algorithmic bias', 'discrimination', 'historical bias', 'representation bias'], def: 'Bias: systematically favouring one group relative to another. Fairness: just and equitable treatment of individuals and groups.', purpose: 'Name the harm.', how: 'Define groups and outcomes, then measure.', example: 'A loan model approving one district far less.', related: 'Fairness metrics', deep: '<p>Sources: historical bias, representation (too little data on a minority), measurement (biased labels), aggregation and deployment bias.</p>' },
      { term: 'Demographic parity and disparate impact', alias: ['demographic parity', 'statistical parity', 'disparate impact', 'four fifths rule', '80% rule', 'selection rate'], def: 'Demographic parity: equal selection rates across groups. Disparate impact ratio: lower selection rate ÷ higher; below 0.8 is a common red flag.', purpose: 'Equal access to a benefit.', how: '(TP + FP)/n per group.', example: 'Rates 0.52 and 0.31 → DI = 0.60.', related: 'Equal opportunity', deep: '<p>Ignores whether people are qualified, so it can conflict with accuracy when base rates differ.</p>' },
      { term: 'Equal opportunity and equalised odds', alias: ['equal opportunity', 'equalized odds', 'equalised odds', 'true positive rate', 'false positive rate', 'error rate parity'], def: 'Equal opportunity: equal TPR across groups (qualified people equally likely to be approved). Equalised odds: equal TPR and FPR.', purpose: 'Equal treatment of people with the same true outcome.', how: 'TPR = TP/(TP + FN), FPR = FP/(FP + TN).', example: 'Good payers in B approved 55% vs 80% in A.', related: 'Classification metrics', deep: '<p>With different base rates, a non-perfect classifier cannot satisfy equalised odds and predictive parity simultaneously (Kleinberg; Chouldechova).</p>' },
      { term: 'Proxy variables and unawareness', alias: ['proxy', 'proxy variable', 'fairness through unawareness', 'redundant encoding'], def: 'Features correlated with a sensitive attribute (postcode, school, name) that let a model rediscover it.', purpose: 'Explain why deleting the attribute fails.', how: 'Check correlation of features with the sensitive attribute.', example: 'Postcode as a proxy for ethnicity.', related: 'Bias', deep: '<p>To measure and fix bias you usually need the sensitive attribute, stored and used under governance.</p>' },
      { term: 'Bias mitigation', alias: ['mitigation', 'reweighting', 'resampling', 'threshold adjustment', 'post-processing', 'pre-processing', 'in-processing', 'debiasing'], def: 'Pre-processing (fix the data), in-processing (add fairness constraints to training), post-processing (adjust decisions, e.g. group thresholds).', purpose: 'Reduce measured unfairness.', how: 'Choose a criterion, then a technique.', example: 'Lower group B’s threshold to equalise TPR.', related: 'Fairness metrics', deep: '<p>Every mitigation has costs; which criterion is right is a value judgement for stakeholders, not just engineers.</p>' },
      { term: 'Privacy and k-anonymity', alias: ['privacy', 'k-anonymity', 'k anonymity', 'quasi identifier', 'anonymisation', 'anonymization', 'l-diversity', 're-identification', 'generalisation'], def: 'A table is k-anonymous if every combination of quasi-identifiers (age, postcode, gender…) is shared by at least k records.', purpose: 'Prevent re-identification by linking.', how: 'Remove direct identifiers; generalise or suppress quasi-identifiers.', example: 'Age 34 → 30–39, postcode 10254 → 102**.', related: 'Data governance', deep: '<p>k-anonymity does not stop attribute disclosure if a class shares one sensitive value; l-diversity requires ≥ l distinct values per class. Differential privacy gives stronger, mathematical guarantees.</p>' },
      { term: 'Transparency, explainability and accountability', alias: ['transparency', 'explainability', 'interpretability', 'accountability', 'recourse', 'consent', 'ownership', 'model card', 'datasheet'], def: 'Transparency: openness about data and model. Explainability: predictions understandable in non-technical terms. Accountability: a responsible party and a route to challenge decisions.', purpose: 'Trust and redress.', how: 'Model cards, datasheets, audits, appeal processes.', example: '“You were declined because your debt-to-income ratio exceeds 45%.”', related: 'Governance', deep: '<p>Laws such as the EU GDPR and AI Act formalise rights to information, objection and human review.</p>' }
    ],
    G: function () {
      const F = VCS.fair, P = F.population(21), M = F.metrics(P, 0.5, 0.5), po = F.policy(P, 'opportunity', 0.5), M2 = F.metrics(P, po.tA, po.tB), K = F.anonymise(1, 2);
      const p = x => (Math.round(x * 1000) / 10) + '%', d = x => (Math.round(x * 1000) / 1000).toFixed(3).replace('-', '−');
      return {
        intro: '500 applicants (250 per group), one threshold of 0.5 for everyone. Then per-group thresholds for equal opportunity. Finally, anonymise a 12-row medical table.',
        steps: [
          ['Confusion matrices (t = 0.5)', `<div class="calc">A: TP ${M.A.TP}, FP ${M.A.FP}, FN ${M.A.FN}, TN ${M.A.TN}\nB: TP ${M.B.TP}, FP ${M.B.FP}, FN ${M.B.FN}, TN ${M.B.TN}</div>`],
          ['Selection rates and disparate impact', `<div class="calc">sel A = (${M.A.TP} + ${M.A.FP})/250 = ${p(M.A.sel)}\nsel B = (${M.B.TP} + ${M.B.FP})/250 = ${p(M.B.sel)}\nDP difference = ${d(M.dp)}, DI = ${d(M.di)} ${M.di < 0.8 ? '< 0.8 ⚠' : '≥ 0.8'}</div>`],
          ['Equal opportunity', `<div class="calc">TPR A = ${M.A.TP}/${M.A.TP + M.A.FN} = ${p(M.A.tpr)}\nTPR B = ${M.B.TP}/${M.B.TP + M.B.FN} = ${p(M.B.tpr)}\ngap = ${d(M.eo)}</div>`],
          ['Post-processing: match TPR', `<div class="calc">tA = ${po.tA}, tB = ${po.tB}\nTPR A ${p(M2.A.tpr)}, TPR B ${p(M2.B.tpr)}\naccuracy ${p(M.acc)} → ${p(M2.acc)}, DI ${d(M.di)} → ${d(M2.di)}</div>`],
          ['k-anonymity', `<div class="calc">age → 10-year bands, postcode → first 3 digits\nclasses: ${K.groups.map(g => g.length).join(', ')} → k = ${K.k}, l = ${K.l}</div>`]
        ],
        result: `<p>With one threshold, group B is approved at ${p(M.B.sel)} vs ${p(M.A.sel)} (DI = ${d(M.di)}) and its good payers are approved only ${p(M.B.tpr)} of the time vs ${p(M.A.tpr)}. A lower threshold for B (${po.tB}) closes the opportunity gap; overall accuracy moves from ${p(M.acc)} to ${p(M2.acc)} — fairness does not always cost accuracy. The generalised table is ${K.k}-anonymous.</p>`,
        interpret: 'No single number defines “fair”: equalising TPR leaves a gap in selection rates and precision because the base rates differ. Choosing the criterion is an ethical and legal decision that must be documented and justified — the metrics make the trade-off visible.',
        tryit: ['Group A: 120 of 300 approved; group B: 45 of 200. Disparate impact?', '<p>0.40 vs 0.225 → 0.225/0.40 = <b>0.5625</b> — below 0.8, a red flag.</p>']
      };
    },
    H: {
      tables: [
        { title: 'Fairness criteria', head: ['Criterion', 'Requires equal…', 'Intuition', 'Blind spot'], rows: [['Demographic parity', 'Selection rate', 'Same share gets the benefit', 'Ignores qualification'], ['Equal opportunity', 'TPR', 'Qualified people treated alike', 'Ignores false positives'], ['Equalised odds', 'TPR and FPR', 'Same errors for both outcomes', 'Often costs accuracy'], ['Predictive parity', 'Precision (PPV)', 'An approval means the same', 'Conflicts with odds when base rates differ']] },
        { title: 'Ethical issues and responses', head: ['Issue', 'Question', 'Response'], rows: [['Bias & fairness', 'Who is harmed?', 'Audit metrics, mitigation'], ['Privacy & ownership', 'Who owns the data? Opt-in?', 'Consent, k-anonymity, minimisation'], ['Explainability', 'Can a person understand the decision?', 'Interpretable models, explanations'], ['Accountability', 'Who answers when it goes wrong?', 'Governance, appeals, monitoring'], ['Societal impact', 'Jobs, surveillance, misinformation', 'Impact assessments, regulation']] }
      ],
      choose: { options: ['Demographic parity', 'Equal opportunity', 'k-anonymity'], questions: [['Qualified applicants must have the same chance in every group?', [1, 3, 0], [0, 1, 0], 'TPR.'], ['Publish a health dataset without exposing individuals?', [0, 0, 3], [0, 0, 1], 'Privacy.'], ['A scholarship must reach each region in proportion to applicants?', [3, 1, 0], [1, 0, 0], 'Selection rates.']] }
    },
    I: {
      adv: [['Makes harm visible', 'Numbers start conversations.'], ['Builds trust', 'Fair, explainable systems are adopted.'], ['Legal compliance', 'Anti-discrimination, data protection.'], ['Better products', 'Works for everyone.']],
      dis: [['Trade-offs', 'Accuracy vs fairness.'], ['Metric choice is political', 'Criteria conflict.'], ['Needs sensitive data', 'To measure bias.']],
      lim: [['Impossibility results', 'Cannot satisfy all criteria.'], ['Group vs individual fairness', 'Different notions.'], ['k-anonymity leaks', 'Homogeneity and background attacks.']],
      apps: [['Credit and hiring audits', 'Disparate impact.'], ['Healthcare', 'Equal error rates.'], ['Open data', 'Anonymisation.'], ['AI regulation', 'Risk assessments.']]
    },
    J: {
      defs: [['Bias', `${kw('Systematically favouring')} one group relative to another.`], ['Equal opportunity', `${kw('Equal true positive rates')} across groups.`], ['k-anonymity', `Each record is ${kw('indistinguishable from at least k − 1 others')} on quasi-identifiers.`]],
      two: [['Why doesn’t removing the sensitive attribute guarantee fairness?', `<p>${kw('Proxy variables')} reveal it.</p>`], ['What is the 80% rule?', `<p>Disparate impact ratio ${kw('below 0.8')} indicates adverse impact.</p>`], ['Name three stages for bias mitigation.', `<p>${kw('Pre-, in- and post-processing')}.</p>`]],
      five: [['Compute demographic parity and equal opportunity from two confusion matrices.', '<p>Section G.</p>'], ['Explain k-anonymity and its weakness.', '<p>Generalisation; homogeneity attack → l-diversity.</p>']],
      ten: [['Discuss the ethical issues of data science and how fairness can be measured and improved, with a numerical example.', '<p>Issues → sources of bias → metrics with numbers → conflicts → mitigation → privacy → governance.</p>']],
      numerical: [['TP 80, FN 20 (A); TP 50, FN 50 (B). Equal-opportunity gap?', '<div class="calc">0.8 − 0.5 = <span class="hl">0.30</span></div>'], ['Equivalence classes of sizes 4, 3, 5, 2. k?', '<div class="calc"><span class="hl">2</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 2.</li><li>Correct rates: 3.</li><li>Metric and interpretation: 3.</li><li>Mitigation/limitation: 2.</li></ul>',
      keywords: ['bias', 'fairness', 'demographic parity', 'disparate impact', 'equal opportunity', 'equalised odds', 'proxy', 'privacy', 'k-anonymity', 'accountability', 'explainability']
    },
    K: [
      { t: 'num', q: 'Group A: 60 of 100 approved. Group B: 30 of 100. Disparate impact ratio?', a: 0.5, tol: 0.001, why: '0.3/0.6.' },
      { t: 'num', q: 'Group B: TP = 40, FN = 60. TPR?', a: 0.4, tol: 0.001, why: '40/100.' },
      { t: 'mcq', q: 'Equal opportunity requires equal…', o: ['Selection rates', 'True positive rates', 'Accuracy', 'Group sizes'], a: 1, why: 'Definition.', no: ['Demographic parity.', null, 'Not a fairness criterion.', 'Irrelevant.'] },
      { t: 'tf', q: 'True or false: deleting the gender column guarantees a model cannot discriminate by gender.', a: false, why: 'Proxies.' },
      { t: 'mcq', q: 'A disparate impact ratio of 0.72 means…', o: ['Fair by the 80% rule', 'Potential adverse impact', 'The model is 72% accurate', 'k = 0.72'], a: 1, why: '< 0.8.', no: ['Below 0.8.', null, 'Unrelated.', 'Unrelated.'] },
      { t: 'fill', q: 'A postcode that reveals ethnicity is called a ____ variable.', a: ['proxy'], why: 'Definition.' },
      { t: 'num', q: 'Equivalence classes have sizes 3, 5, 2, 4. The table is k-anonymous for k = ?', a: 2, tol: 0, why: 'Smallest class.' },
      { t: 'scn', q: 'A 3-anonymous class contains three patients who all have HIV. Problem?', o: ['None', 'Attribute disclosure — l-diversity is 1', 'k is too large', 'It is not anonymised'], a: 1, why: 'Homogeneity attack.', no: ['Still leaks.', null, 'No.', 'It is k-anonymous.'] },
      { t: 'mcq', q: 'Lowering group B’s decision threshold is an example of…', o: ['Pre-processing', 'In-processing', 'Post-processing', 'Data collection'], a: 2, why: 'Adjusts decisions after training.', no: ['Data.', 'Training.', null, 'No.'] },
      { t: 'order', q: 'Order a fairness audit.', o: ['Define groups and harms', 'Compute per-group confusion matrices', 'Compute fairness metrics', 'Mitigate', 'Document and monitor'], why: 'Process.' },
      { t: 'match', q: 'Match.', o: [['Equal selection rates', 'Demographic parity'], ['Equal TPR and FPR', 'Equalised odds'], ['≥ k records per quasi-identifier combination', 'k-anonymity'], ['Correlated stand-in for a sensitive attribute', 'Proxy']], why: 'Definitions.' }
    ],
    L: { scenario: 'Your manager says: “Our hiring model is 85% accurate and never sees gender, so it can’t be biased.”', model: '<p>“Accuracy is an average — it can hide that one group gets most of the errors. And the model can still learn gender from <b>proxies</b> like the clubs or schools on a CV. Let’s compute a <b>confusion matrix for each group</b>: if women are shortlisted at under 80% of the men’s rate, that’s a <b>disparate impact</b> red flag, and if qualified women are passed over more often, the <b>equal-opportunity</b> gap shows it. Then we decide, openly, which fairness criterion fits this job and document the trade-off.”</p>', checklist: ['Accuracy hides group errors', 'Proxies', 'Per-group confusion matrix', 'Disparate impact', 'Equal opportunity', 'Documented choice'] },
    M: {
      myths: [['An accurate model is a fair model.', 'Errors can concentrate on one group.', ''], ['Removing the sensitive attribute removes bias.', 'Proxies remain.', ''], ['There is one correct fairness metric.', 'Criteria conflict; it is a value choice.', ''], ['Anonymised data cannot identify anyone.', 'Linking quasi-identifiers can.', ''], ['Algorithms are objective.', 'They inherit choices and data.', '']],
      sheet: { def: 'Data ethics: values and techniques for fair, private, transparent, accountable data systems.', flow: 'Frame → audit data → per-group confusion → metrics → mitigate → govern', points: ['DP: equal selection rates.', 'DI < 0.8 flags.', 'EO: equal TPR.', 'EOdds: TPR & FPR.', 'k-anonymity + l-diversity.'], keywords: ['bias', 'fairness', 'disparate impact', 'equal opportunity', 'k-anonymity'], formula: 'DI = min(sel)/max(sel)' }
    }
  });
})();
