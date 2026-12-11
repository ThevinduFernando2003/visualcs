/* VisualCS content — Association rules (sections A–M). Simulation: js/viz/association-rules.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.defineTopic('association-rules', {
    tagline: 'Turn frequent itemsets into rules <b>X → Y</b> (“customers who buy X also buy Y”) and judge them with <b>support</b>, <b>confidence</b> and <b>lift</b>.',
    A: {
      what: 'An association rule X → Y states that transactions containing itemset X tend to also contain itemset Y. Rules are generated from frequent itemsets and filtered by interestingness measures.',
      why: 'Knowing that items are frequent together is not actionable by itself; retailers need directional, quantified statements (“70% of people who buy nappies also buy wipes”) to design promotions and layouts.',
      problem: 'Find strong, non-obvious co-occurrence patterns and quantify how much better they are than chance.',
      where: 'Supermarket shelf placement and coupons, Amazon-style “frequently bought together”, streaming “people who watched X watched Y”, medical co-occurrence of conditions, website navigation design.',
      happens: 'For each frequent itemset, every split into antecedent X and consequent Y is evaluated; rules with confidence ≥ min_conf (and often lift > 1) are kept and ranked.',
      model: '<b>“If… then usually…” statements with a reliability score.</b> Support says how often the whole pattern happens; confidence says how often the “then” follows the “if”; lift says whether that is more than coincidence.',
      outcomes: ['Compute support, confidence and lift for any rule.', 'Generate all rules from a frequent itemset.', 'Interpret lift < 1, = 1, > 1.', 'Explain why high confidence can still be misleading.', 'Apply min_sup and min_conf thresholds.']
    },
    B: {
      title: 'A café owner’s notebook',
      story: 'A café owner notes what each customer orders. She notices: “of the 40 people who ordered a croissant, 30 also ordered coffee.” That sounds strong — until she remembers that 80% of <i>all</i> customers order coffee anyway. Croissant buyers are actually slightly <i>less</i> likely than average to order coffee.',
      life: [['🥐', 'Croissant buyers', 'Antecedent X.'], ['☕', 'Also ordered coffee', 'Consequent Y.'], ['📊', '30 of 40', 'Confidence 75%.'], ['🌍', '80% order coffee anyway', 'Baseline P(Y).'], ['🤔', 'Is it more than chance?', 'Lift = 0.75 / 0.80 < 1.']],
      tech: [['➡️', 'X → Y', 'Rule with disjoint itemsets.'], ['🧮', 'support', 'P(X ∪ Y).'], ['🎯', 'confidence', 'P(Y | X).'], ['📈', 'lift', 'P(Y | X) / P(Y).'], ['🧾', 'Frequent itemsets', 'From Apriori/FP-Growth.']],
      map: [['“Also ordered”', 'Confidence', 'Confidence is conditional probability, not causation.'], ['“More than usual”', 'Lift', 'Lift is symmetric: lift(X→Y) = lift(Y→X).'], ['Notebook pages', 'Transactions', 'Rules describe co-occurrence within a basket, not order or quantity.']],
      reality: 'Rules show <b>correlation</b>, not causation, and with thousands of items many rules are spurious. Use lift (or conviction, leverage) and statistical significance, then test with real promotions.'
    },
    C: {
      intro: 'The three measures every exam expects.',
      math: `<div class="formula"><span class="fp c1" data-tip="<b>Support</b>How often the whole pattern X∪Y occurs.">support(X→Y)</span> = count(X ∪ Y) / N</div>
        <div class="formula"><span class="fp c3" data-tip="<b>Confidence</b>Of the transactions with X, the fraction that also contain Y.">confidence(X→Y)</span> = support(X ∪ Y) / support(X) = P(Y | X)</div>
        <div class="formula"><span class="fp c5" data-tip="<b>Lift</b>How much more likely Y is given X than in general. 1 = independent.">lift(X→Y)</span> = confidence(X→Y) / support(Y) = P(X ∪ Y) / (P(X) · P(Y))</div>
        <div class="fp-legend"><div class="c3"><b>lift &gt; 1</b> positive association</div><div class="c6"><b>lift = 1</b> independent</div><div class="c2"><b>lift &lt; 1</b> negative association</div></div>`,
      diagram: {
        w: 1100, h: 200, title: 'Rule generation pipeline', desc: 'Transactions go to frequent itemset mining; each frequent itemset is split into antecedent and consequent; confidence and lift are computed; rules above thresholds are ranked and acted on.',
        nodes: [['tx', 20, 60, 150, 80, 'Transactions', 'baskets', 'slate'], ['fi', 200, 60, 170, 80, 'Frequent itemsets', 'Apriori / FP-Growth', 'green'], ['split', 400, 60, 170, 80, 'Split X ∪ Y', 'all non-empty X', 'blue'], ['meas', 600, 60, 170, 80, 'Measure', 'confidence · lift', 'amber'], ['filt', 800, 60, 130, 80, 'Filter', 'min_conf, lift > 1', 'red'], ['act', 960, 60, 120, 80, 'Act', 'bundles, layout', 'purple']],
        edges: [['tx', 'fi', ''], ['fi', 'split', ''], ['split', 'meas', ''], ['meas', 'filt', ''], ['filt', 'act', '']]
      },
      legend: [['green', 'Mining'], ['blue', 'Rule generation'], ['amber', 'Measures']]
    },
    D: {
      intro: 'Rules generated from the textbook dataset’s frequent itemsets (min_sup = 2 of 9). Step through how one itemset becomes six rules, then filter all rules with the sliders.',
      whatif: 'Raise min_conf to 100% and see which rules survive; raise min_lift above 1 to hide coincidental rules.',
      reality: 'Tools: mlxtend’s association_rules (Python), arules (R), Spark MLlib FPGrowth (which outputs confidence and lift).'
    },
    E: [
      ['Start from a frequent itemset', 'Take a frequent itemset, e.g. {I1, I2, I5}.', 'Rules built from frequent sets automatically satisfy min_sup.', 'Frequent itemset miner', 'Lₖ', 'Itemset S', 'Enumerate splits.'],
      ['Enumerate antecedent/consequent splits', 'For each non-empty proper subset X of S, form X → S − X.', 'Every direction is a different rule.', 'Rule generator', 'S', '2^|S| − 2 rules', 'Compute measures.'],
      ['Compute confidence', 'conf = support(S)/support(X).', 'Reliability of the “if → then”.', 'Measure calculator', 'Supports', 'Confidence per rule', 'Compute lift.'],
      ['Compute lift', 'lift = conf / support(Y).', 'Corrects for how common Y already is.', 'Measure calculator', 'Confidence, support(Y)', 'Lift', 'Filter.'],
      ['Filter and rank', 'Keep rules with conf ≥ min_conf (and lift > 1); sort by lift or confidence.', 'Remove weak and coincidental rules.', 'Analyst thresholds', 'All rules', 'Strong rules', 'Act and test.']
    ],
    F: [
      { term: 'Antecedent / consequent', alias: ['antecedent', 'consequent', 'lhs', 'rhs'], def: 'In X → Y, X is the antecedent (if-part) and Y the consequent (then-part).', purpose: 'Gives the rule a direction.', how: 'X and Y are disjoint itemsets.', example: '{Bread, Eggs} → {Milk}.', related: 'Rule', deep: '<p>Also called LHS (left-hand side) and RHS.</p>' },
      { term: 'Support', def: 'Fraction of transactions containing X ∪ Y.', purpose: 'Frequency/importance of the rule.', how: 'count(X ∪ Y)/N.', example: '2 of 9 baskets → 22.2%.', related: 'min_sup', deep: '<p>Rules with tiny support may be statistically unreliable even with high confidence.</p>' },
      { term: 'Confidence', def: 'P(Y | X) = support(X ∪ Y)/support(X).', purpose: 'Reliability of the implication.', how: 'Divide joint count by antecedent count.', example: '{I1,I5} → I2: 2/2 = 100%.', related: 'Lift', deep: '<p>Confidence is not symmetric: conf(X→Y) ≠ conf(Y→X). It ignores how common Y is, which lift fixes.</p>' },
      { term: 'Lift', def: 'conf(X→Y)/support(Y) = P(X∪Y)/(P(X)P(Y)).', purpose: 'Detects true association beyond chance.', how: '> 1 positive, = 1 independent, < 1 negative.', example: 'conf 75%, P(Y) 80% → lift 0.94 (no real association).', related: 'Correlation', deep: '<p>Lift is symmetric. Other measures: <b>leverage</b> = P(X∪Y) − P(X)P(Y); <b>conviction</b> = (1 − P(Y))/(1 − conf).</p>' },
      { term: 'Strong rule', def: 'A rule meeting both min_sup and min_conf.', purpose: 'Standard definition of interesting in Han & Kamber.', how: 'Filter after generation.', example: 'min_sup 2, min_conf 70%.', related: 'Interestingness', deep: '<p>“Strong” rules can still be misleading (lift < 1) — Han & Kamber’s basketball/cereal example.</p>' },
      { term: 'Market basket analysis', alias: ['basket'], def: 'Applying association rules to retail transactions.', purpose: 'Cross-selling, layout, promotions.', how: 'Mine baskets, generate rules, act.', example: 'Place jam near bread.', related: 'Apriori', deep: '<p>Results must be validated with experiments (A/B tests) before large changes.</p>' }
    ],
    G: function () {
      const A = VCS.algo, T = A.basket.tx.map(t => t[1]), N = T.length;
      const res = A.apriori(T, 2); const S = ['I1', 'I2', 'I5'];
      const rules = A.rules(res, N).filter(r => r.X.concat(r.Y).sort().join() === S.join());
      const s = x => '{' + x.join(',') + '}', f = x => VCS.fmt(x, 3);
      return {
        intro: 'Frequent itemset {I1, I2, I5} (Bread, Milk, Eggs) has support count 2 of N = 9. Generate and evaluate all its rules (computed live).',
        steps: [
          ['Supports needed', `<div class="calc">count(I1,I2,I5) = 2\n${['I1', 'I2', 'I5', 'I1,I2', 'I1,I5', 'I2,I5'].map(k => `count(${k}) = ${res.count(k.split(','))}`).join('\n')}</div>`],
          ['All 2³ − 2 = 6 rules', `<div class="table-wrap"><table class="data"><thead><tr><th>Rule</th><th class="num">support</th><th class="num">confidence</th><th class="num">lift</th></tr></thead><tbody>${rules.map(r => `<tr><td>${s(r.X)} → ${s(r.Y)}</td><td class="num">${f(r.sup)}</td><td class="num">${r.n}/${r.sx} = ${f(r.conf)}</td><td class="num">${f(r.conf)} / (${r.sy}/9) = ${f(r.lift)}</td></tr>`).join('')}</tbody></table></div>`],
          ['Filter with min_conf = 70%', `<div class="calc">${rules.map(r => `${s(r.X)} → ${s(r.Y)}: ${f(r.conf)} ${r.conf >= 0.7 ? '<span class="ok">✔ strong</span>' : '<span class="bad">✘</span>'}`).join('\n')}</div>`]
        ],
        result: `<p><b>${rules.filter(r => r.conf >= 0.7).length} strong rules</b>, e.g. {I1, I5} → {I2} (Bread & Eggs → Milk) with confidence 100% and lift ${f(rules.find(r => r.X.join() === 'I1,I5').lift)}.</p>`,
        interpret: 'Every basket with bread and eggs also had milk. Lift above 1 means milk is more likely than its baseline 7/9 in those baskets — but with only 2 supporting baskets this is a hint to test, not a certainty.',
        tryit: ['In 1,000 baskets, 200 contain cereal, 600 contain milk, 150 contain both. Compute support, confidence and lift of cereal → milk.', '<div class="calc">support = 150/1000 = <span class="hl">0.15</span>\nconfidence = 150/200 = <span class="hl">0.75</span>\nlift = 0.75 / 0.60 = <span class="hl">1.25</span> → positive association</div>']
      };
    },
    H: {
      tables: [{ title: 'Interestingness measures', head: ['Measure', 'Formula', 'Range', 'Tells you'], rows: [['Support', 'P(X∪Y)', '0–1', 'How common the pattern is'], ['Confidence', 'P(Y|X)', '0–1', 'Reliability of X → Y'], ['Lift', 'P(X∪Y)/(P(X)P(Y))', '0–∞', 'Association beyond chance (1 = none)'], ['Leverage', 'P(X∪Y) − P(X)P(Y)', '−0.25–0.25', 'Absolute extra co-occurrence'], ['Conviction', '(1 − P(Y))/(1 − conf)', '0–∞', 'Dependence on X; ∞ for 100% rules']] }, { title: 'Association rules vs classification rules', head: ['Aspect', 'Association rules', 'Classification rules'], rows: [['Target', 'Any item can be consequent', 'Fixed class attribute'], ['Learning', 'Unsupervised', 'Supervised'], ['Output', 'Many co-occurrence rules', 'Model to predict class'], ['Evaluation', 'Support, confidence, lift', 'Accuracy, precision, recall']] }],
      choose: { options: ['Confidence', 'Lift'], questions: [['Is the consequent item very common already (e.g. milk, bags)?', [0, 3], [2, 1], 'Confidence is inflated by popular consequents; lift corrects it.'], ['Do you need a simple “how often does Y follow X” number for a report?', [3, 0], [0, 2], 'Confidence is directly interpretable as a percentage.']] }
    },
    I: {
      adv: [['Interpretable', 'If-then rules anyone understands.'], ['Unsupervised', 'No labels needed.'], ['Actionable', 'Promotions, layout, recommendations.'], ['Quantified', 'Support, confidence, lift.']],
      dis: [['Rule explosion', 'Thousands of rules to sift.'], ['Spurious rules', 'Chance co-occurrence at scale.'], ['Correlation only', 'Does not prove causation.'], ['Threshold sensitivity', 'min_sup/min_conf choices drive results.']],
      lim: [['Rare-item patterns', 'High min_sup hides them; low min_sup explodes rules.'], ['Quantities, prices, time order', 'Need quantitative or sequential rule mining.'], ['Causal decisions', 'Run experiments.']],
      apps: [['Retail', 'Cross-selling and bundle pricing.'], ['E-commerce', '“Frequently bought together”.'], ['Media', 'Co-watched content.'], ['Healthcare', 'Co-occurring diagnoses.'], ['Telecom', 'Service add-ons bought together.']]
    },
    J: {
      defs: [['Association rule', `An implication ${kw('X → Y')} where X and Y are ${kw('disjoint itemsets')}, measured by ${kw('support')} and ${kw('confidence')}.`], ['Lift', `${kw('confidence / support(consequent)')}; >1 positive, =1 ${kw('independent')}, <1 negative association.`], ['Strong rule', `A rule satisfying both ${kw('min_sup')} and ${kw('min_conf')}.`]],
      two: [['Define support and confidence.', '<p>Support = P(X ∪ Y); confidence = P(Y | X) = support(X ∪ Y)/support(X).</p>'], ['What does lift = 1 mean?', '<p>X and Y are <mark class="kw">independent</mark>: knowing X does not change the probability of Y.</p>'], ['How many rules can a 3-itemset generate?', '<p>2³ − 2 = <mark class="kw">6</mark>.</p>']],
      five: [['Explain why a rule with high confidence can be misleading. Use lift.', '<ul><li>Confidence ignores the base rate of Y.</li><li>Example: conf(croissant → coffee) = 75%, but P(coffee) = 80%.</li><li>Lift = 0.75/0.80 = 0.94 &lt; 1 → <mark class="kw">negative association</mark>.</li><li>Use lift/leverage to detect true dependence.</li><li>Han & Kamber’s basketball → cereal example.</li></ul>'], ['Describe the two steps of association rule mining.', '<ul><li>Step 1: find all <mark class="kw">frequent itemsets</mark> (Apriori/FP-Growth) with min_sup.</li><li>Step 2: generate <mark class="kw">strong rules</mark> from each frequent itemset meeting min_conf.</li><li>Step 1 is computationally dominant.</li><li>Rules automatically satisfy min_sup.</li><li>Optionally filter by lift.</li></ul>']],
      ten: [['Generate association rules from the frequent itemset {I1, I2, I5} and evaluate them using support, confidence and lift (min_conf = 70%).', '<p>Follow Section G: list supports, enumerate 6 rules, compute each confidence and lift, apply the threshold, interpret the strong rules and discuss limitations (correlation vs causation, small support).</p>']],
      compare: [['Compare association rules and classification rules.', '<p>Use the Section H table.</p>']],
      numerical: [['N = 5,000 transactions; count(A) = 1,000; count(B) = 2,000; count(A∪B) = 600. Compute support, confidence and lift for A → B and B → A.', '<div class="calc">support = 600/5000 = <span class="hl">0.12</span> (both directions)\nconf(A→B) = 600/1000 = <span class="hl">0.60</span>;  conf(B→A) = 600/2000 = <span class="hl">0.30</span>\nlift = 0.60 / (2000/5000) = 0.60/0.40 = <span class="hl">1.5</span> (same both ways)</div>']],
      marks: '<ul class="mb-0"><li>Formulas: 3.</li><li>Correct calculations: 4.</li><li>Interpretation incl. lift: 2.</li><li>Conclusion: 1.</li></ul>',
      keywords: ['antecedent', 'consequent', 'support', 'confidence', 'lift', 'strong rule', 'min_sup', 'min_conf', 'frequent itemset', 'market basket analysis']
    },
    K: [
      { t: 'num', q: '100 baskets: 40 contain bread, 30 contain butter, 20 contain both. Confidence of bread → butter (decimal)?', a: 0.5, tol: 0.001, why: '20/40 = 0.5.' },
      { t: 'num', q: 'Same data: lift of bread → butter?', a: 1.6667, tol: 0.01, why: '0.5 / 0.30 = 1.667 → positive association.' },
      { t: 'mcq', q: 'Lift < 1 indicates…', o: ['Strong positive association', 'Independence', 'Negative association', 'An error'], a: 2, why: 'X makes Y less likely than its baseline.', no: ['That is > 1.', 'That is = 1.', null, 'It is valid.'] },
      { t: 'tf', q: 'True or false: confidence(X → Y) always equals confidence(Y → X).', a: false, why: 'False. The denominators differ: support(X) vs support(Y). Lift, however, is symmetric.' },
      { t: 'fill', q: 'In the rule X → Y, X is called the ____.', a: ['antecedent', 'lhs', 'left-hand side'], why: 'Y is the consequent.' },
      { t: 'num', q: 'How many rules can be generated from a frequent 4-itemset?', a: 14, tol: 0, why: '2⁴ − 2 = 14.' },
      { t: 'scn', q: 'A rule “buys anything → buys a shopping bag” has 95% confidence. Is it useful?', o: ['Yes, very strong', 'Probably not: bags are in 95% of baskets, so lift ≈ 1', 'Yes, because support is high', 'Cannot tell'], a: 1, why: 'High confidence driven by a very common consequent; lift reveals no association.', no: ['Confidence alone misleads.', null, 'Support says frequent, not associated.', 'Lift answers it.'] },
      { t: 'match', q: 'Match the measure to its formula.', o: [['Support', 'P(X ∪ Y)'], ['Confidence', 'P(Y | X)'], ['Lift', 'P(X ∪ Y)/(P(X)·P(Y))'], ['Leverage', 'P(X ∪ Y) − P(X)·P(Y)']], why: 'Standard rule measures.' },
      { t: 'order', q: 'Order association-rule mining.', o: ['Collect transactions', 'Find frequent itemsets with min_sup', 'Generate candidate rules from each itemset', 'Compute confidence and lift', 'Keep rules above thresholds and rank'], why: 'Itemsets first, then rules.' },
      { t: 'tf', q: 'True or false: a strong rule proves that buying X causes buying Y.', a: false, why: 'False. Rules show co-occurrence, not causation.' }
    ],
    L: { scenario: 'A shop owner saw the rule “people who buy chips also buy soda (confidence 80%)” and wants to give a discount on soda to chip buyers. What should they check first?', model: '<p>“80% <b>confidence</b> means 8 out of 10 chip buyers also bought soda. But check how many customers buy soda anyway — if it’s 85% of everyone, chip buyers are actually slightly <b>less</b> likely to buy soda, and the <b>lift</b> is below 1. Lift = confidence ÷ how common soda is. Also check <b>support</b>: if only 5 baskets had chips, the pattern might be luck. And a rule shows things happen together, not that one causes the other — so try the discount in a few stores first and compare.”</p>', checklist: ['Confidence as conditional probability', 'Base rate of consequent', 'Lift interpretation', 'Support / sample size', 'Correlation ≠ causation', 'Test before acting'] },
    M: {
      myths: [['High confidence = good rule.', 'Check lift; popular consequents inflate confidence.', ''], ['Lift is directional.', 'Lift is symmetric; confidence is not.', ''], ['Rules imply causation.', 'They describe co-occurrence.', ''], ['Association rules need labels.', 'They are unsupervised.', ''], ['More rules = better analysis.', 'Rule explosion hides useful rules; filter and rank.', '']],
      sheet: { def: 'Rules X → Y from frequent itemsets, evaluated by support, confidence and lift.', flow: 'transactions → frequent itemsets (min_sup) → split each S into X → S−X → conf = sup(S)/sup(X) → lift = conf/sup(Y) → keep conf ≥ min_conf & lift > 1', points: ['support = P(X∪Y); confidence = P(Y|X); lift = P(X∪Y)/(P(X)P(Y)).', 'k-itemset → 2ᵏ − 2 rules.', 'Lift > 1 positive, = 1 independent, < 1 negative.', 'Confidence asymmetric, lift symmetric.', 'Correlation, not causation.'], keywords: ['support', 'confidence', 'lift', 'antecedent', 'strong rule'], formula: 'lift = conf(X→Y) / support(Y)' }
    }
  });
})();
