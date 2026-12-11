/* VisualCS content — Data Mining & KDD (sections A–M). Simulation: js/viz/data-mining.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /** Messy two-source customer data used by the simulation and the worked example. */
  VCS.kdd = (function () {
    const crm = [[1, 34, 'Colombo'], [2, null, 'Kandy'], [3, 52, 'colmbo'], [4, 23, 'Galle'], [5, 41, 'Colombo'], [6, 29, 'Kandy'], [7, 61, 'Galle'], [8, 38, 'Colombo'], [8, 38, 'Colombo'], [9, 45, 'Kandy'], [10, 27, 'Galle']];
    const txn = [[1, 8, 42, 'N'], [2, 1, 9, 'Y'], [3, 6, 35, 'N'], [4, 2, 12, 'Y'], [5, 9, 51, 'N'], [6, 1, 7, 'Y'], [7, 3, 18, 'Y'], [8, 7, 40, 'N'], [9, 2, 15, 'Y'], [10, 2, 990, 'Y']];
    // cleaning
    const seen = new Set(); const crmD = crm.filter(r => { const k = r.join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
    const ages = crmD.map(r => r[1]).filter(a => a != null);
    const meanAge = Math.round(ages.reduce((a, b) => a + b, 0) / ages.length);
    const crmC = crmD.map(r => [r[0], r[1] == null ? meanAge : r[1], r[2].toLowerCase() === 'colmbo' ? 'Colombo' : r[2]]);
    const spends = txn.map(r => r[2]).sort((a, b) => a - b);
    const q1 = spends[Math.floor(spends.length * 0.25)], q3 = spends[Math.floor(spends.length * 0.75)], iqr = q3 - q1;
    const hi = q3 + 1.5 * iqr;
    const txnC = txn.filter(r => r[2] <= hi);
    // integration (inner join on id)
    const joined = crmC.map(c => { const t = txnC.find(x => x[0] === c[0]); return t ? { id: c[0], age: c[1], city: c[2], visits: t[1], spend: t[2], churn: t[3] } : null; }).filter(Boolean);
    // transformation
    const vmin = Math.min(...joined.map(r => r.visits)), vmax = Math.max(...joined.map(r => r.visits));
    const smin = Math.min(...joined.map(r => r.spend)), smax = Math.max(...joined.map(r => r.spend));
    const band = a => (a < 30 ? '<30' : a < 50 ? '30–49' : '50+');
    const trans = joined.map(r => Object.assign({}, r, { vN: (r.visits - vmin) / (vmax - vmin), sN: (r.spend - smin) / (smax - smin), ageBand: band(r.age) }));
    // mining: evaluate candidate rules
    const rules = [['visits ≤ 2', r => r.visits <= 2], ['visits ≤ 3', r => r.visits <= 3], ['spend < 20', r => r.spend < 20], ['age band = 50+', r => r.ageBand === '50+']].map(([name, f]) => {
      const cover = trans.filter(f), hit = cover.filter(r => r.churn === 'Y'), pos = trans.filter(r => r.churn === 'Y');
      return { name, cover: cover.length, hit: hit.length, support: hit.length / trans.length, confidence: cover.length ? hit.length / cover.length : 0, recall: hit.length / pos.length };
    });
    return { crm, txn, crmD, crmC, meanAge, q1, q3, iqr, hi, txnC, joined, trans, rules, vmin, vmax, smin, smax };
  })();

  VCS.defineTopic('data-mining', {
    tagline: '<b>Knowledge Discovery in Databases (KDD)</b>: clean, integrate, select and transform data, then <b>mine</b> it for patterns, <b>evaluate</b> which patterns are interesting, and <b>present</b> them as knowledge.',
    A: {
      what: 'Data mining is the process of <b>discovering interesting, useful and previously unknown patterns</b> from large amounts of data. It is the core step of the wider <b>KDD process</b>.',
      why: 'Organisations collected far more data than people could inspect (“data rich, information poor”). Simple SQL reports answer questions you already know to ask; data mining finds patterns you did not know existed.',
      problem: 'Turning raw, messy, distributed data into actionable knowledge: groups of similar customers, items bought together, rules that predict churn, unusual transactions.',
      where: 'Supermarket <b>market-basket analysis</b> (Walmart, Tesco Clubcard), bank <b>fraud detection</b>, telecom <b>churn prediction</b>, medical diagnosis support, recommendation engines (Amazon, Netflix).',
      happens: 'Data passes through cleaning, integration, selection and transformation; a mining algorithm (classification, clustering, association, outlier detection) extracts patterns; patterns are filtered by interestingness and presented.',
      model: '<b>Refining ore into gold.</b> Most effort goes into preparing the ore (often 60–80% of a project); the mining step is short; then you must check the nugget is real gold, not fool’s gold.',
      outcomes: ['List and order the 7 KDD steps (Han & Kamber).', 'Apply cleaning techniques: missing values, duplicates, inconsistent values, outliers.', 'Apply min–max normalisation and discretisation.', 'Name the main mining tasks and match algorithms to them.', 'Evaluate patterns with support, confidence and accuracy.']
    },
    B: {
      title: 'Gold mining',
      story: 'A mining company does not dig gold straight out of the ground. It surveys sites (select), washes away mud and stones (clean), combines ore from several pits (integrate), crushes it into a uniform powder (transform), extracts the gold (mine), assays it to check purity (evaluate) and finally casts bars a jeweller can use (present).',
      life: [['🗺️', 'Choosing sites', 'Pick where to dig.'], ['🚿', 'Washing ore', 'Remove dirt and stones.'], ['🧺', 'Combining ore from pits', 'One consistent batch.'], ['⚙️', 'Crushing to powder', 'Uniform form for extraction.'], ['🔬', 'Assaying purity', 'Is it really gold?']],
      tech: [['🎯', 'Selection', 'Choose task-relevant data.'], ['🧹', 'Cleaning', 'Missing, noisy, duplicate, inconsistent data.'], ['🔗', 'Integration', 'Combine sources, resolve conflicts.'], ['📐', 'Transformation', 'Normalise, aggregate, discretise, construct features.'], ['📊', 'Evaluation', 'Interestingness measures (support, confidence, accuracy, novelty).']],
      map: [['Digging', 'Mining algorithm', 'Algorithms are many (trees, clustering, Apriori…), chosen by task.'], ['Washing', 'Data cleaning', 'Cleaning choices (e.g. how to fill missing values) change results; they must be documented.'], ['Combining ore', 'Integration', 'Includes schema matching and entity resolution — not just concatenation.'], ['Assaying', 'Pattern evaluation', 'Interestingness is partly subjective: a pattern can be valid but obvious or not actionable.'], ['Gold bars', 'Knowledge presentation', 'Visualisations and rules must be understandable by decision-makers.']],
      reality: 'Industrial projects usually follow <b>CRISP-DM</b> (business understanding → data understanding → preparation → modelling → evaluation → deployment), an iterative cycle that overlaps heavily with KDD.'
    },
    C: {
      intro: 'The KDD process as described by Han, Kamber & Pei. Arrows show the main flow; in practice you loop back often.',
      diagram: {
        w: 1100, h: 340, title: 'The KDD process', desc: 'Databases and flat files go through cleaning and integration into a data warehouse, then selection and transformation produce task-relevant data, data mining extracts patterns, pattern evaluation filters them and knowledge presentation delivers knowledge. Feedback loops return to earlier steps.',
        nodes: [
          ['db', 14, 40, 130, 70, 'Databases', 'flat files, logs', 'slate', { d: 'Raw operational sources.' }],
          ['clean', 170, 40, 130, 70, '1. Cleaning', 'missing · noise · dups', 'red', { d: 'Handle missing values, smooth noise, remove duplicates, fix inconsistencies.' }],
          ['integ', 326, 40, 130, 70, '2. Integration', 'merge sources', 'orange', { d: 'Combine multiple sources; resolve schema and value conflicts; entity resolution.' }],
          ['wh', 482, 40, 130, 70, 'Data warehouse', 'integrated store', 'blue', { d: 'Often the integrated result lives in a warehouse.' }],
          ['sel', 638, 40, 130, 70, '3. Selection', 'task-relevant data', 'amber', { d: 'Pick the attributes and records relevant to the analysis task.' }],
          ['tr', 794, 40, 130, 70, '4. Transformation', 'normalise · discretise', 'teal', { d: 'Normalisation, aggregation, discretisation, feature construction, dimensionality reduction.' }],
          ['mine', 950, 40, 136, 70, '5. Data mining', 'find patterns', 'p', { d: 'Apply algorithms: classification, clustering, association, regression, outlier analysis.' }],
          ['eval', 794, 200, 130, 70, '6. Evaluation', 'interestingness', 'green', { d: 'Keep only patterns that are valid, novel, useful and understandable.' }],
          ['pres', 560, 200, 180, 70, '7. Knowledge presentation', 'visualise · report', 'purple', { d: 'Charts, rules and dashboards for decision makers.' }],
          ['kn', 330, 200, 170, 70, 'Knowledge', 'decisions', 'pink', { d: 'Actionable insight: e.g. target customers with ≤ 2 visits/month.' }]
        ],
        edges: [['db', 'clean', ''], ['clean', 'integ', ''], ['integ', 'wh', ''], ['wh', 'sel', ''], ['sel', 'tr', ''], ['tr', 'mine', ''], ['mine', 'eval', '', { via: [[1018, 235]] }], ['eval', 'pres', ''], ['pres', 'kn', ''], ['eval', 'sel', 'refine', { dash: true, curve: -30 }]]
      },
      legend: [['red', 'Pre-processing'], ['p', 'Mining'], ['green', 'Evaluation'], ['purple', 'Presentation']],
      notes: '<div class="table-wrap"><table><thead><tr><th>Mining task</th><th>Question it answers</th><th>Example algorithms</th></tr></thead><tbody><tr><td>Classification</td><td>Which class does this belong to?</td><td>Decision trees, Naive Bayes, KNN, SVM</td></tr><tr><td>Regression / prediction</td><td>What value will it have?</td><td>Linear regression, neural nets</td></tr><tr><td>Clustering</td><td>Which items are similar?</td><td>K-Means, DBSCAN, hierarchical</td></tr><tr><td>Association</td><td>What occurs together?</td><td>Apriori, FP-Growth</td></tr><tr><td>Outlier analysis</td><td>What is unusual?</td><td>Distance/density-based, isolation forest</td></tr></tbody></table></div>'
    },
    D: {
      intro: 'A telecom wants to know <b>who churns</b>. Two messy sources (CRM and transactions) go through every KDD step. Watch the table change — every value is computed from the raw data.',
      whatif: 'Notice how each cleaning decision (mean imputation, IQR outlier rule) changes the final rules. Data preparation is not neutral.',
      reality: 'Real projects use tools such as pandas, Spark or SQL for preparation and scikit-learn or Weka for mining, and iterate many times between steps.'
    },
    E: [
      ['Data cleaning', 'Remove duplicates, fill missing values, fix inconsistent spellings, handle outliers.', 'Garbage in, garbage out.', 'Pre-processing scripts', 'Raw CRM + transaction rows', 'Clean rows per source', 'Integrate sources.'],
      ['Data integration', 'Join the two sources on customer id.', 'Patterns need attributes from both systems.', 'Integration / ETL', 'Clean sources', 'One combined table', 'Select relevant data.'],
      ['Data selection', 'Keep the attributes and records relevant to churn.', 'Irrelevant attributes add noise and cost.', 'Analyst', 'Combined table', 'Task-relevant attributes', 'Transform.'],
      ['Data transformation', 'Min–max normalise visits and spend; discretise age into bands.', 'Algorithms need comparable scales and suitable types.', 'Pre-processing', 'Selected data', 'Normalised, discretised data', 'Mine.'],
      ['Data mining', 'Search for rules that predict churn.', 'This is where patterns are discovered.', 'Mining algorithm', 'Prepared data', 'Candidate patterns', 'Evaluate them.'],
      ['Pattern evaluation', 'Measure support, confidence and recall; discard weak or obvious rules.', 'Not every pattern is interesting or reliable.', 'Interestingness measures', 'Candidate rules', 'Selected rule(s)', 'Present.'],
      ['Knowledge presentation', 'Report the rule and its impact in plain language and charts.', 'Knowledge must drive decisions.', 'Visualisation / reporting', 'Selected rule', 'Actionable insight', 'Act and monitor.']
    ],
    F: [
      { term: 'KDD', alias: ['knowledge discovery'], def: 'Knowledge Discovery in Databases: the overall process of turning raw data into useful knowledge.', purpose: 'Frames data mining as one step in a larger pipeline.', how: 'Cleaning → integration → selection → transformation → mining → evaluation → presentation.', example: 'From raw call records to “low-usage customers churn”.', related: 'CRISP-DM', deep: '<p>Fayyad et al. (1996) defined KDD as “the non-trivial process of identifying valid, novel, potentially useful, and ultimately understandable patterns in data”. Memorise those four adjectives.</p>' },
      { term: 'Data cleaning', alias: ['cleaning', 'missing values'], def: 'Detecting and correcting errors and inconsistencies in data.', purpose: 'Improve data quality.', how: 'Missing values: ignore tuple, fill with mean/median/mode, predict; noise: binning, regression, outlier removal; duplicates; inconsistent codes.', example: 'Age missing → filled with the mean age.', related: 'Outlier', deep: '<p>Mean imputation keeps the mean but shrinks variance and can bias relationships; model-based imputation is often better. Always record what you changed.</p>' },
      { term: 'Data integration', alias: ['integration'], def: 'Combining data from multiple sources into a coherent store.', purpose: 'Analyse attributes that live in different systems.', how: 'Schema matching, entity resolution, conflict and redundancy handling (correlation, χ²).', example: 'CRM “cust_id” matched to billing “account_no”.', related: 'Data warehouse', deep: '<p>Redundant attributes can be detected with correlation analysis (numeric) or the χ² test (nominal).</p>' },
      { term: 'Normalisation', alias: ['min-max', 'z-score', 'normalization'], def: 'Rescaling numeric attributes to a common range.', purpose: 'Stop large-range attributes dominating distance-based methods.', how: 'Min–max: v′ = (v − min)/(max − min); z-score: v′ = (v − μ)/σ; decimal scaling.', example: 'Spend 35 with min 7, max 51 → (35−7)/44 = 0.636.', related: 'KNN, K-Means', deep: '<p>Min–max is sensitive to outliers (one huge value squashes the rest) — another reason to clean outliers first.</p>' },
      { term: 'Discretisation', alias: ['binning'], def: 'Converting continuous values into intervals or categories.', purpose: 'Required by some algorithms (Apriori, some trees); improves readability.', how: 'Equal-width or equal-frequency binning, or concept hierarchies.', example: 'Age → <30, 30–49, 50+.', related: 'Concept hierarchy', deep: '<p>Binning can also smooth noise: replace each value by its bin mean, median or boundary.</p>' },
      { term: 'Outlier', alias: ['noise'], def: 'A value that deviates markedly from others.', purpose: 'Could be an error to remove or an insight (fraud) to keep.', how: 'IQR rule: outside [Q1 − 1.5·IQR, Q3 + 1.5·IQR]; z-score > 3.', example: 'Spend 990 when others are 7–51: likely a data-entry error.', related: 'Outlier analysis', deep: '<p>In fraud detection the outliers <i>are</i> the target. Decide based on domain knowledge, not automatically.</p>' },
      { term: 'Interestingness', alias: ['support', 'confidence'], def: 'Measures of how valuable a discovered pattern is.', purpose: 'Filter thousands of patterns to the useful few.', how: 'Objective (support, confidence, accuracy, lift) and subjective (unexpected, actionable).', example: 'Rule “visits ≤ 3 → churn” with confidence 100%.', related: 'Association rules', deep: '<p>A pattern is interesting if it is <b>easily understood, valid on new data, potentially useful and novel</b> (Han & Kamber).</p>' },
      { term: 'Data mining tasks', alias: ['classification', 'clustering', 'association'], def: 'Descriptive tasks (clustering, association, summarisation) and predictive tasks (classification, regression).', purpose: 'Choose the right algorithm family.', how: 'Descriptive = characterise data; predictive = infer labels/values for new data.', example: 'Customer segments (descriptive) vs churn prediction (predictive).', related: 'Supervised vs unsupervised', deep: '<p>Supervised tasks need labelled data; unsupervised tasks do not.</p>' }
    ],
    G: function () {
      const K = VCS.kdd, f2 = x => VCS.fmt(x, 3);
      const r = K.rules;
      return {
        intro: 'The same telecom data as the simulation, computed live.',
        steps: [
          ['Cleaning', `<div class="calc">Duplicates: ${K.crm.length - K.crmD.length} removed (customer 8 appeared twice)\nMissing age (customer 2) → mean of known ages = <span class="hl">${K.meanAge}</span>\nInconsistent city "colmbo" → "Colombo"\nSpend outliers (IQR rule): Q1 = ${K.q1}, Q3 = ${K.q3}, IQR = ${K.iqr}, upper fence = ${K.q3} + 1.5×${K.iqr} = <span class="hl">${K.hi}</span>\n→ customer 10 (spend 990) removed</div>`],
          ['Integration', `<p>Inner join of ${K.crmC.length} clean CRM rows with ${K.txnC.length} clean transaction rows on <code>id</code> → <b>${K.joined.length}</b> customers.</p>`],
          ['Transformation (min–max)', `<div class="calc">visits: min ${K.vmin}, max ${K.vmax}  → v′ = (v − ${K.vmin}) / ${K.vmax - K.vmin}\nspend:  min ${K.smin}, max ${K.smax} → s′ = (s − ${K.smin}) / ${K.smax - K.smin}\ne.g. customer 3: visits 6 → ${f2((6 - K.vmin) / (K.vmax - K.vmin))}, spend 35 → ${f2((35 - K.smin) / (K.smax - K.smin))}</div>`],
          ['Mining & evaluation of candidate rules (target: churn = Y)', `<div class="table-wrap"><table class="data"><thead><tr><th>Rule IF … THEN churn</th><th class="num">covers</th><th class="num">correct</th><th class="num">support</th><th class="num">confidence</th><th class="num">recall</th></tr></thead><tbody>${r.map(x => `<tr><td>${x.name}</td><td class="num">${x.cover}</td><td class="num">${x.hit}</td><td class="num">${f2(x.support)}</td><td class="num">${f2(x.confidence)}</td><td class="num">${f2(x.recall)}</td></tr>`).join('')}</tbody></table></div>`]
        ],
        result: `<p>Best rules: <b>IF visits ≤ 3 per month THEN churn</b> (and the equivalent “spend <p>Best rule: <b>IF visits ≤ 3 per month THEN churn</b>lt; 20”) — confidence ${f2(r[1].confidence)}, recall ${f2(r[1].recall)}, support ${f2(r[1].support)}.</p>`,
        interpret: 'Low engagement predicts churn in this data. With only 9 customers this is a hypothesis, not a proven law — validate on new data before acting (e.g. a retention offer for customers with ≤ 3 visits).',
        tryit: ['Min–max normalise a spend of 29 using the cleaned min and max. Then z-score normalise it if μ = 25.4 and σ = 15.1.', `<div class="calc">min–max: (29 − ${K.smin}) / (${K.smax} − ${K.smin}) = <span class="hl">${f2((29 - K.smin) / (K.smax - K.smin))}</span>\nz-score: (29 − 25.4) / 15.1 = <span class="hl">${f2((29 - 25.4) / 15.1)}</span></div>`]
      };
    },
    H: {
      tables: [{ title: 'Data mining vs related ideas', head: ['Concept', 'Focus', 'Example'], rows: [['Data mining', 'Discover unknown patterns', 'Customers with ≤ 3 visits churn'], ['Querying / reporting (SQL, OLAP)', 'Answer known questions', 'Revenue by region'], ['Statistics', 'Inference with uncertainty from samples', 'Is the churn difference significant?'], ['Machine learning', 'Algorithms that learn from data (often the mining step)', 'Train a churn classifier'], ['KDD', 'The whole end-to-end process', 'Clean → … → present']] }, { title: 'KDD vs CRISP-DM', head: ['Aspect', 'KDD (Fayyad; Han & Kamber)', 'CRISP-DM'], rows: [['Origin', 'Academic', 'Industry consortium (1996–2000)'], ['Starts with', 'Data cleaning/selection', 'Business understanding'], ['Ends with', 'Knowledge presentation', 'Deployment'], ['Emphasis', 'Technical steps', 'Business process, iteration']] }],
      choose: { options: ['Classification', 'Clustering', 'Association rules', 'Outlier detection'], questions: [['Do you have historical labels (e.g. churned yes/no)?', [3, 0, 0, 1], [0, 2, 1, 1], 'Labels → supervised classification.'], ['Do you want to discover natural customer segments?', [0, 3, 0, 0], [1, 0, 1, 1], 'Grouping similar items without labels is clustering.'], ['Do you want “items bought together”?', [0, 0, 3, 0], [1, 1, 0, 1], 'Co-occurrence → association rules.'], ['Are you hunting rare, unusual events (fraud)?', [1, 0, 0, 3], [1, 1, 1, 0], 'Rare deviations → outlier analysis.']] }
    },
    I: {
      adv: [['Finds hidden patterns', 'Beyond what queries reveal.'], ['Supports decisions', 'Targeting, pricing, risk.'], ['Automates analysis', 'Scales to millions of records.'], ['Predictive power', 'Anticipate churn, fraud, demand.']],
      dis: [['Data-quality dependent', 'Poor data → misleading patterns.'], ['Spurious patterns', 'Large data yields chance correlations.'], ['Privacy concerns', 'Profiling individuals raises legal/ethical issues (GDPR).'], ['Expertise needed', 'Choosing and tuning methods is skilled work.']],
      lim: [['Correlation ≠ causation', 'Mined rules do not prove cause.'], ['Tiny or biased samples', 'Patterns will not generalise.'], ['Ill-defined goals', 'Without a business question results are unusable.'], ['Sensitive attributes', 'Using race/religion can create discriminatory models.']],
      apps: [['Retail', 'Market-basket analysis and loyalty-card segmentation.'], ['Banking', 'Fraud detection and credit scoring.'], ['Telecom', 'Churn prediction.'], ['Healthcare', 'Patient-risk and diagnosis support.'], ['E-commerce', 'Recommendations and personalised offers.']]
    },
    J: {
      defs: [['Data mining', `The process of discovering ${kw('interesting')}, ${kw('valid')}, ${kw('novel')} and ${kw('useful')} patterns from ${kw('large datasets')}.`], ['KDD', `${kw('Knowledge Discovery in Databases')}: cleaning, integration, selection, transformation, ${kw('data mining')}, ${kw('pattern evaluation')}, knowledge presentation.`], ['Data pre-processing', `Cleaning, integration, ${kw('reduction')} and ${kw('transformation')} applied before mining to improve ${kw('data quality')}.`]],
      two: [['Differentiate data mining and KDD.', '<p>KDD is the <mark class="kw">whole process</mark> from raw data to knowledge; data mining is <mark class="kw">one step</mark> that applies algorithms to extract patterns.</p>'], ['List three ways to handle missing values.', '<p>Ignore the tuple; fill with a <mark class="kw">global constant / mean / median</mark>; predict the value with a <mark class="kw">model</mark> (regression, decision tree).</p>'], ['Normalise 35 using min–max with min 7, max 51.', '<p>(35 − 7)/(51 − 7) = 28/44 = <mark class="kw">0.636</mark>.</p>']],
      five: [['Explain the KDD process with a neat diagram.', '<h4>Diagram cue</h4><pre>Databases → Cleaning → Integration → [Warehouse] → Selection → Transformation → Data Mining → Pattern Evaluation → Knowledge Presentation</pre><p>Describe each step in one line with an example; mention feedback loops; note that preparation takes most of the effort.</p>'], ['Explain data cleaning techniques.', '<ul><li><mark class="kw">Missing values</mark>: ignore, constant, mean/median, most probable value.</li><li><mark class="kw">Noisy data</mark>: binning, regression, clustering/outlier analysis.</li><li><mark class="kw">Duplicates</mark>: detect and remove.</li><li><mark class="kw">Inconsistencies</mark>: standardise codes and formats.</li><li>Example: IQR rule removes spend = 990.</li></ul>']],
      ten: [['Discuss the KDD process in detail. Illustrate each stage with an example and explain the role of data pre-processing.', '<h4>Introduction</h4><p>Definition of data mining and KDD (Fayyad’s “valid, novel, useful, understandable”).</p><h4>Stages</h4><p>Cleaning, integration, selection, transformation, mining, evaluation, presentation — each with the telecom example from Section G.</p><h4>Diagram</h4><p>Draw the pipeline with feedback.</p><h4>Pre-processing</h4><p>Why quality matters; techniques for missing, noisy, redundant data; normalisation; discretisation; reduction.</p><h4>Mining tasks</h4><p>Classification, clustering, association, outlier detection.</p><h4>Evaluation</h4><p>Support, confidence, accuracy, novelty.</p><h4>Conclusion</h4><p>KDD is iterative; most effort is preparation; results must be validated.</p>']],
      compare: [['Compare descriptive and predictive data mining.', '<div class="table-wrap"><table><thead><tr><th>Point</th><th>Descriptive</th><th>Predictive</th></tr></thead><tbody><tr><td>Goal</td><td>Characterise existing data</td><td>Predict unknown/future values</td></tr><tr><td>Labels</td><td>Not required</td><td>Required (supervised)</td></tr><tr><td>Tasks</td><td>Clustering, association, summarisation</td><td>Classification, regression</td></tr><tr><td>Example</td><td>Customer segments</td><td>Will this customer churn?</td></tr></tbody></table></div>']],
      numerical: [['Values: 4, 8, 15, 16, 23, 42. (a) Min–max normalise 16 to [0,1]. (b) Normalise 16 to [10, 20]. (c) Is 42 an outlier by the IQR rule if Q1 = 8 and Q3 = 23?', '<div class="calc">(a) (16 − 4)/(42 − 4) = 12/38 = <span class="hl">0.316</span>\n(b) 0.316 × (20 − 10) + 10 = <span class="hl">13.16</span>\n(c) IQR = 23 − 8 = 15; upper fence = 23 + 22.5 = 45.5 → 42 &lt; 45.5 → <span class="hl">not an outlier</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 2.</li><li>Ordered KDD stages with diagram: 4.</li><li>Pre-processing techniques with examples: 3.</li><li>Conclusion/evaluation: 1.</li></ul>',
      keywords: ['KDD', 'data cleaning', 'integration', 'selection', 'transformation', 'normalisation', 'data mining', 'pattern evaluation', 'interestingness', 'knowledge presentation']
    },
    K: [
      { t: 'order', q: 'Order the KDD steps (Han & Kamber).', o: ['Data cleaning', 'Data integration', 'Data selection', 'Data transformation', 'Data mining', 'Pattern evaluation', 'Knowledge presentation'], why: 'Preparation first, then mining, then evaluating and presenting.' },
      { t: 'num', q: 'Min–max normalise 30 when min = 10 and max = 60 (to [0, 1]).', a: 0.4, tol: 0.001, why: '(30 − 10)/(60 − 10) = 20/50 = 0.4.' },
      { t: 'mcq', q: 'Grouping customers into segments without labels is which task?', o: ['Classification', 'Clustering', 'Regression', 'Association'], a: 1, why: 'Clustering is unsupervised grouping by similarity.', no: ['Needs labels.', null, 'Predicts numbers.', 'Finds co-occurrence.'] },
      { t: 'tf', q: 'True or false: data mining is the same thing as the whole KDD process.', a: false, why: 'False. Data mining is one step (pattern extraction) within KDD.' },
      { t: 'fill', q: 'Replacing a missing age with the average age is called mean ____.', a: ['imputation', 'substitution', 'replacement'], why: 'Mean imputation keeps the mean but reduces variance.' },
      { t: 'num', q: 'Q1 = 10, Q3 = 30. What is the IQR upper fence?', a: 60, tol: 0, why: 'IQR = 20; Q3 + 1.5 × 20 = 60.' },
      { t: 'scn', q: 'A churn rule looks perfect on 9 customers but fails on next month’s data. What KDD step was weak?', o: ['Presentation', 'Pattern evaluation / validation on new data', 'Integration', 'Selection of colours'], a: 1, why: 'Patterns must be validated beyond the data that produced them.', no: ['Presentation does not create validity.', null, 'Integration joins data.', 'Not a KDD step.'] },
      { t: 'match', q: 'Match the problem to the pre-processing technique.', o: [['Missing values', 'Imputation'], ['Different scales', 'Normalisation'], ['Continuous age needed as categories', 'Discretisation'], ['Same customer twice', 'Deduplication'], ['“Cmb” vs “Colombo”', 'Standardising values']], why: 'Each technique fixes a specific data-quality issue.' },
      { t: 'mcq', q: 'Which is NOT part of Fayyad’s definition of a good pattern?', o: ['Valid', 'Novel', 'Potentially useful', 'Always causal'], a: 3, why: 'Mined patterns are associations; causality needs experiments or causal inference.', no: ['Part of it.', 'Part of it.', 'Part of it.', null] },
      { t: 'scn', q: 'Before running K-Means, income (0–200,000) dominates age (18–90). What should you do?', o: ['Nothing', 'Normalise/standardise both attributes', 'Drop age', 'Use more clusters'], a: 1, why: 'Distance-based methods need comparable scales.', no: ['Income would dominate distances.', null, 'Loses information.', 'Does not fix scaling.'] }
    ],
    L: { scenario: 'Your aunt runs a gym with a membership database and asks: “People say data mining can tell me who will quit. Do I just press a button?”', model: '<p>“Not quite — mining is one step of a longer process called <b>KDD</b>. First we <b>clean</b> your data: remove duplicate members, fill gaps like missing ages, fix typos, and check odd values. Then we <b>combine</b> your membership list with your check-in records, keep only the useful columns, and put numbers on similar scales. Only then does an algorithm <b>search for patterns</b> — for example, members visiting 3 times a month or less tend to leave. We then <b>test</b> whether that pattern is strong and holds on new months, and finally <b>present</b> it simply: ‘call members whose visits drop below 3’. Most of the work is the preparation, and a pattern shows a link, not proof of the cause.”</p>', checklist: ['Mining is one step of KDD', 'Cleaning (duplicates, missing, typos, outliers)', 'Integration of sources', 'Transformation (scaling)', 'Evaluation on new data', 'Correlation is not causation'] },
    M: {
      myths: [['Data mining = KDD.', 'Mining is one step within KDD.', 'Classic exam distinction.'], ['More data always fixes bad data.', 'Volume does not fix bias or errors.', 'Quality first.'], ['Outliers should always be deleted.', 'They may be errors or the most valuable signal (fraud).', 'Use domain knowledge.'], ['A strong pattern proves causation.', 'Mining finds associations, not causes.', 'Validate with experiments.'], ['Normalisation is optional for all algorithms.', 'Distance-based methods (KNN, K-Means) need it; trees mostly do not.', 'Know which algorithms care.']],
      sheet: { def: 'Discovering valid, novel, useful, understandable patterns in large data; the core step of KDD.', flow: 'Cleaning → Integration → Selection → Transformation → Data mining → Pattern evaluation → Knowledge presentation (iterate)', points: ['Pre-processing takes most effort.', 'Missing: ignore/mean/model; noise: binning/regression/outliers.', 'Min–max v′ = (v−min)/(max−min); z = (v−μ)/σ.', 'Tasks: classification, regression, clustering, association, outliers.', 'Evaluate with support, confidence, accuracy; validate on new data.'], keywords: ['KDD', 'pre-processing', 'normalisation', 'interestingness', 'pattern evaluation'], formula: "v' = (v − min)/(max − min)" }
    }
  });
})();
