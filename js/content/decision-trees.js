/* VisualCS content — Decision trees (sections A–M). Simulation: js/viz/decision-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Quinlan's Play Tennis dataset and ID3 helpers (shared with the simulation). */
  VCS.dt = {
    attrs: ['Outlook', 'Temperature', 'Humidity', 'Wind'],
    rows: [['Sunny', 'Hot', 'High', 'Weak', 'No'], ['Sunny', 'Hot', 'High', 'Strong', 'No'], ['Overcast', 'Hot', 'High', 'Weak', 'Yes'], ['Rain', 'Mild', 'High', 'Weak', 'Yes'], ['Rain', 'Cool', 'Normal', 'Weak', 'Yes'], ['Rain', 'Cool', 'Normal', 'Strong', 'No'], ['Overcast', 'Cool', 'Normal', 'Strong', 'Yes'], ['Sunny', 'Mild', 'High', 'Weak', 'No'], ['Sunny', 'Cool', 'Normal', 'Weak', 'Yes'], ['Rain', 'Mild', 'Normal', 'Weak', 'Yes'], ['Sunny', 'Mild', 'Normal', 'Strong', 'Yes'], ['Overcast', 'Mild', 'High', 'Strong', 'Yes'], ['Overcast', 'Hot', 'Normal', 'Weak', 'Yes'], ['Rain', 'Mild', 'High', 'Strong', 'No']],
    entropy(rows) { const n = rows.length; if (!n) return 0; const c = {}; rows.forEach(r => { c[r[4]] = (c[r[4]] || 0) + 1; }); return -Object.values(c).reduce((s, k) => s + (k / n) * Math.log2(k / n), 0); },
    gini(rows) { const n = rows.length; if (!n) return 0; const c = {}; rows.forEach(r => { c[r[4]] = (c[r[4]] || 0) + 1; }); return 1 - Object.values(c).reduce((s, k) => s + (k / n) ** 2, 0); },
    /** Impurity reduction of splitting rows on attribute index a. */
    gain(rows, a, imp) { const I = VCS.dt[imp || 'entropy']; const vals = Array.from(new Set(rows.map(r => r[a]))); const parts = vals.map(v => rows.filter(r => r[a] === v)); return { gain: I(rows) - parts.reduce((s, p) => s + (p.length / rows.length) * I(p), 0), parts: vals.map((v, i) => ({ v, rows: parts[i], imp: I(parts[i]) })) }; },
    counts(rows) { const y = rows.filter(r => r[4] === 'Yes').length; return [y, rows.length - y]; }
  };

  VCS.defineTopic('decision-trees', {
    tagline: 'Ask the <b>most informative question</b> first, split the data, and repeat on each branch — until every leaf is (nearly) pure. <b>Entropy</b>, <b>information gain</b> and <b>Gini</b> decide each question.',
    A: {
      what: 'A decision tree is a <b>supervised model</b> that predicts by following a sequence of if-then tests on features, from the root to a leaf that holds the prediction (a class or a value).',
      why: 'People wanted models that are accurate yet <b>explainable</b> as rules. Ross Quinlan’s ID3 (1986), C4.5, and Breiman’s CART (1984) learn such trees automatically by choosing splits that best separate the classes.',
      problem: 'Learn readable decision rules from data that can mix categorical and numeric features, with no need for scaling.',
      where: 'Credit approval rules, medical triage protocols, customer-churn rules, as the building block of <b>Random Forests</b> and <b>gradient-boosted trees</b> (XGBoost, LightGBM) that win most tabular-data competitions.',
      happens: 'At each node, every candidate split is scored by how much it reduces impurity (entropy or Gini); the best split partitions the data; recursion continues on each child until a stopping rule creates a leaf.',
      model: '<b>The game “20 Questions”.</b> Good players ask the question that splits the remaining possibilities most evenly; each answer sends you down a branch until only one answer is left.',
      outcomes: ['Compute entropy, Gini and information gain for a split.', 'Build an ID3 tree by hand on the Play-Tennis dataset.', 'Explain stopping criteria and pruning to avoid overfitting.', 'Turn a tree into if-then rules and classify a new instance.', 'Compare ID3, C4.5 and CART.']
    },
    B: {
      title: '20 Questions',
      story: 'To guess an animal, a smart player asks “Does it live in water?” before “Is it a goldfish?” because the first question rules out about half the possibilities whatever the answer. A decision tree chooses questions the same way — the one that most reduces uncertainty about the answer.',
      life: [['❓', 'Question', 'Test on a feature at a node.'], ['🔀', 'Yes/no branch', 'Branch for each outcome.'], ['🎯', 'Final guess', 'Leaf prediction.'], ['🧠', 'Best first question', 'Highest information gain.'], ['🪓', 'Stop early', 'Pruning / max depth.']],
      tech: [['🌳', 'Root node', 'First split on the best feature.'], ['🔸', 'Internal node', 'A test like Humidity = High?'], ['🍃', 'Leaf', 'Class label (majority of its samples).'], ['📉', 'Entropy / Gini', 'Impurity of a node.'], ['📈', 'Information gain', 'Impurity drop from a split.']],
      map: [['Question order', 'Greedy split selection', 'Trees choose the best split locally; the globally best tree is NP-hard to find.'], ['Yes/no answers', 'Branches', 'ID3 makes one branch per category; CART always makes binary splits.'], ['Final guess', 'Majority class at leaf', 'Leaves can be impure; they predict the majority (or class probabilities).']],
      reality: 'Fully grown trees memorise training data (overfitting). Practitioners limit depth/leaf size or prune, and usually prefer ensembles (Random Forest, boosting) for accuracy while keeping single trees for explanation.'
    },
    C: {
      intro: 'Impurity measures and gain.',
      math: `<div class="formula"><span class="fp c2" data-tip="<b>Entropy</b>0 for a pure node, 1 for a 50/50 binary node.">H(S)</span> = − Σ<sub>c</sub> p<sub>c</sub> log₂ p<sub>c</sub>&nbsp;&nbsp;&nbsp;&nbsp;<span class="fp c4" data-tip="<b>Gini impurity</b>Probability two random samples from the node have different classes.">Gini(S)</span> = 1 − Σ<sub>c</sub> p<sub>c</sub>²</div>
        <div class="formula"><span class="fp c3" data-tip="<b>Information gain</b>Entropy before the split minus weighted entropy after.">Gain(S, A)</span> = H(S) − Σ<sub>v∈values(A)</sub> (|S<sub>v</sub>| / |S|) · H(S<sub>v</sub>)</div>
        <div class="callout"><b>C4.5 gain ratio</b> = Gain / SplitInfo, where SplitInfo = −Σ(|S<sub>v</sub>|/|S|) log₂(|S<sub>v</sub>|/|S|). It penalises attributes with many values (like a customer ID) that would otherwise get huge gain.</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Recursive tree induction', desc: 'For a node, compute impurity, evaluate every candidate split, choose the best, partition the data, and recurse on each child until a stopping condition creates a leaf; finally prune.',
        nodes: [['n', 20, 70, 150, 80, 'Node data S', 'samples here', 'slate'], ['imp', 200, 70, 150, 80, 'Impurity', 'entropy / Gini', 'red'], ['cand', 380, 70, 170, 80, 'Score every split', 'gain for each attribute', 'amber'], ['best', 580, 70, 150, 80, 'Best split', 'max gain', 'green'], ['stop', 760, 20, 150, 70, 'Stop?', 'pure · depth · min size', 'purple'], ['rec', 760, 120, 150, 70, 'Recurse', 'on each child', 'blue'], ['prune', 940, 70, 140, 80, 'Prune', 'remove weak branches', 'pink']],
        edges: [['n', 'imp', ''], ['imp', 'cand', ''], ['cand', 'best', ''], ['best', 'stop', ''], ['stop', 'rec', 'no'], ['rec', 'n', 'children', { via: [[835, 205], [95, 205]], dash: true }], ['stop', 'prune', 'yes → leaf']]
      },
      legend: [['red', 'Impurity'], ['amber', 'Split search'], ['green', 'Chosen split'], ['purple', 'Stopping']]
    },
    D: {
      intro: 'Watch ID3 build the Play-Tennis tree: at every node the gains of all remaining attributes are computed live and the best one is chosen. Switch to Gini to compare. The lower panel shows CART on 2-D numeric data — drag <b>max depth</b> to see underfitting and overfitting.',
      whatif: 'Set max depth to 1 (a “stump”) and then to 10: training accuracy climbs to 100% while test accuracy falls — the tree is memorising noise.',
      reality: 'scikit-learn implements an optimised CART: binary splits, Gini by default, numeric thresholds between sorted values, and cost-complexity pruning (ccp_alpha).'
    },
    E: [
      ['Start at the root with all data', 'The root holds all 14 days: 9 Yes, 5 No.', 'Begin with the full uncertainty.', 'Tree builder', 'Training set', 'Root node S', 'Measure impurity.'],
      ['Measure impurity', 'Compute entropy (or Gini) of the node.', 'Quantifies how mixed the classes are.', 'Impurity function', 'Class counts', 'H(S) = 0.940', 'Score candidate splits.'],
      ['Score every attribute', 'For each attribute, split S by its values and compute information gain.', 'The best question reduces uncertainty most.', 'Split evaluator', 'S, attributes', 'Gain per attribute', 'Choose the best.'],
      ['Split on the best attribute', 'Create a branch for each value and partition the samples.', 'Greedy step towards purer subsets.', 'Tree builder', 'Best attribute', 'Child nodes', 'Recurse.'],
      ['Recurse until stop', 'Repeat on each child with remaining attributes; stop when pure, no attributes, or limits reached.', 'Build the whole tree.', 'Recursion', 'Child data', 'Subtrees and leaves', 'Read rules / predict.'],
      ['Predict and control complexity', 'Classify a new day by following branches; limit depth or prune to generalise.', 'Deep trees overfit.', 'Inference + pruning', 'New instance', 'Prediction', 'Evaluate on test data.']
    ],
    F: [
      { term: 'Entropy', def: 'H(S) = −Σ pᶜ log₂ pᶜ: a measure of impurity/uncertainty of class labels in a node.', purpose: 'Basis of information gain (ID3/C4.5).', how: '0 when pure; 1 for a 50/50 binary node.', example: '9 Yes / 5 No → 0.940 bits.', related: 'Information gain', deep: '<p>From Shannon’s information theory: the average number of bits needed to encode a class label drawn from the node.</p>' },
      { term: 'Information gain', alias: ['gain'], def: 'Reduction in entropy achieved by splitting on an attribute.', purpose: 'Choose the split attribute.', how: 'Gain = H(parent) − weighted average H(children).', example: 'Gain(Outlook) = 0.246 at the Play-Tennis root.', related: 'Gain ratio', deep: '<p>Biased towards attributes with many distinct values; C4.5’s gain ratio corrects this.</p>' },
      { term: 'Gini impurity', alias: ['gini'], def: '1 − Σ pᶜ²: chance of misclassifying a random sample if labelled randomly by node proportions.', purpose: 'CART’s default split criterion.', how: '0 when pure, 0.5 maximum for two classes.', example: '9/5 split → 1 − (0.643² + 0.357²) = 0.459.', related: 'Entropy', deep: '<p>Gini and entropy usually choose the same splits; Gini is slightly faster (no logarithms).</p>' },
      { term: 'Root, internal node, leaf', alias: ['leaf', 'root', 'node'], def: 'Root = first test; internal nodes = further tests; leaves = predictions.', purpose: 'Tree structure.', how: 'Each path root→leaf is one rule.', example: 'Outlook=Sunny ∧ Humidity=High → No.', related: 'Depth', deep: '<p>Depth = length of the longest path; a depth-d binary tree has at most 2ᵈ leaves.</p>' },
      { term: 'Pruning', alias: ['pre-pruning', 'post-pruning', 'max depth'], def: 'Limiting or cutting back tree growth to improve generalisation.', purpose: 'Prevent overfitting.', how: 'Pre-pruning: max depth, min samples per leaf, min gain. Post-pruning: grow fully, then remove branches that do not help validation error (reduced-error, cost-complexity).', example: 'max_depth = 3.', related: 'Overfitting', deep: '<p>CART’s cost-complexity pruning minimises error + α × (number of leaves); α chosen by cross-validation.</p>' },
      { term: 'ID3 / C4.5 / CART', alias: ['id3', 'c4.5', 'cart'], def: 'Classic tree algorithms.', purpose: 'Know their differences for exams.', how: 'ID3: entropy, categorical, multiway. C4.5: gain ratio, numeric thresholds, missing values, pruning. CART: Gini (classification) / MSE (regression), binary splits.', example: 'scikit-learn = optimised CART.', related: 'Random forest', deep: '<p>CART also does regression trees, predicting the mean target in each leaf.</p>' },
      { term: 'Overfitting in trees', alias: ['overfitting'], def: 'A deep tree creates leaves for noise, achieving perfect training accuracy but poor test accuracy.', purpose: 'Main weakness of single trees.', how: 'Detect via validation; fix with pruning or ensembles.', example: 'Train 100%, test 72% at depth 12.', related: 'Bias–variance', deep: '<p>Single trees are high-variance: small data changes produce very different trees — the motivation for bagging (Random Forest).</p>' }
    ],
    G: function () {
      const D = VCS.dt, f = x => VCS.fmt(x, 3);
      const S = D.rows, H = D.entropy(S);
      const g = D.attrs.map((a, i) => ({ a, ...D.gain(S, i) }));
      const best = g.reduce((b, x) => (x.gain > b.gain ? x : b));
      const sunny = S.filter(r => r[0] === 'Sunny');
      const gs = D.attrs.map((a, i) => ({ a, ...D.gain(sunny, i) })).filter(x => x.a !== 'Outlook');
      const tbl = rows => `<div class="table-wrap"><table class="data"><thead><tr><th>Day</th>${D.attrs.map(a => `<th>${a}</th>`).join('')}<th>Play</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td>D${S.indexOf(r) + 1}</td>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      return {
        intro: 'Quinlan’s Play-Tennis data: should we play today? Every number is computed live.',
        steps: [
          ['The data (14 days)', tbl(S)],
          ['Root entropy', `<div class="calc">9 Yes, 5 No\nH(S) = −(9/14)log₂(9/14) − (5/14)log₂(5/14) = <span class="hl">${f(H)}</span></div>`],
          ['Gain of each attribute at the root', `<div class="calc">${g.map(x => `Gain(${x.a}) = ${f(H)} − [${x.parts.map(p => `${p.rows.length}/14×${f(p.imp)}`).join(' + ')}] = <span class="${x === best ? 'hl' : ''}">${f(x.gain)}</span>`).join('\n')}</div><p>Highest: <b>${best.a}</b> → root split.</p>`],
          ['Branch Outlook = Overcast', '<p>4 days, all Yes → entropy 0 → <b>leaf: Yes</b>.</p>'],
          ['Branch Outlook = Sunny (5 days: 2 Yes, 3 No)', `<div class="calc">H(Sunny) = ${f(D.entropy(sunny))}\n${gs.map(x => `Gain(${x.a}) = ${f(x.gain)}`).join('\n')}</div><p>Best: <b>Humidity</b> (High → No, Normal → Yes, both pure).</p>`],
          ['Branch Outlook = Rain (5 days: 3 Yes, 2 No)', (() => { const rain = S.filter(r => r[0] === 'Rain'); const gr = D.attrs.map((a, i) => ({ a, ...D.gain(rain, i) })).filter(x => x.a !== 'Outlook'); return `<div class="calc">H(Rain) = ${f(D.entropy(rain))}\n${gr.map(x => `Gain(${x.a}) = ${f(x.gain)}`).join('\n')}</div><p>Best: <b>Wind</b> (Weak → Yes, Strong → No).</p>`; })()]
        ],
        result: '<pre>Outlook = Overcast → Yes\nOutlook = Sunny  → Humidity = High → No ; Normal → Yes\nOutlook = Rain   → Wind = Weak → Yes ; Strong → No</pre>',
        interpret: 'Temperature never appears: once Outlook, Humidity and Wind are known it adds no information on this data. The tree classifies all 14 training days correctly — which is exactly why it must be checked on new days.',
        tryit: ['Classify a new day: Outlook = Sunny, Temperature = Cool, Humidity = High, Wind = Strong. Also compute the Gini impurity of the root.', `<p>Sunny → Humidity = High → <b>No</b>.</p><div class="calc">Gini(root) = 1 − (9/14)² − (5/14)² = <span class="hl">${f(D.gini(S))}</span></div>`]
      };
    },
    H: {
      tables: [{ title: 'ID3 vs C4.5 vs CART', head: ['Aspect', 'ID3', 'C4.5', 'CART'], rows: [['Split criterion', 'Information gain', 'Gain ratio', 'Gini (class) / MSE (regression)'], ['Split type', 'Multiway', 'Multiway; binary for numeric', 'Binary'], ['Numeric features', 'No', 'Yes (thresholds)', 'Yes'], ['Missing values', 'No', 'Yes', 'Surrogate splits'], ['Pruning', 'No', 'Error-based', 'Cost-complexity'], ['Regression', 'No', 'No', 'Yes']] }, { title: 'Decision tree vs random forest vs logistic regression', head: ['Aspect', 'Decision tree', 'Random forest', 'Logistic regression'], rows: [['Interpretability', 'High (rules)', 'Low–medium', 'High (coefficients)'], ['Boundary', 'Axis-aligned steps', 'Averaged steps (smoother)', 'Linear'], ['Variance', 'High', 'Low', 'Low'], ['Scaling needed', 'No', 'No', 'Yes (for GD)'], ['Accuracy on tabular data', 'Medium', 'High', 'Medium']] }],
      choose: { options: ['Single tree', 'Random forest / boosting', 'Logistic regression'], questions: [['Must humans follow the model as rules (e.g. a medical protocol)?', [3, 0, 1], [0, 2, 1], 'A shallow tree is a readable rule set.'], ['Is maximum accuracy on tabular data the goal?', [0, 3, 1], [2, 0, 1], 'Ensembles of trees are state-of-the-art on tables.'], ['Is the true boundary roughly linear and smooth?', [0, 1, 3], [2, 2, 0], 'Trees approximate lines with staircases.']] }
    },
    I: {
      adv: [['Interpretable', 'Directly readable if-then rules.'], ['No scaling', 'Splits use thresholds, not distances.'], ['Mixed data', 'Categorical and numeric features.'], ['Non-linear & interactions', 'Captures feature interactions automatically.'], ['Fast prediction', 'O(depth) per instance.']],
      dis: [['Overfitting', 'Deep trees memorise noise.'], ['Instability', 'Small data changes → different tree.'], ['Greedy', 'Locally optimal splits.'], ['Axis-aligned', 'Diagonal boundaries need many splits.']],
      lim: [['Smooth or linear relationships', 'Prefer linear models.'], ['Extrapolation', 'Trees predict constants beyond seen ranges.'], ['Maximum accuracy', 'Use ensembles.']],
      apps: [['Banking', 'Loan approval rules.'], ['Healthcare', 'Triage decision protocols.'], ['Marketing', 'Customer response rules.'], ['Manufacturing', 'Fault diagnosis.'], ['ML competitions', 'Trees inside XGBoost/LightGBM.']]
    },
    J: {
      defs: [['Decision tree', `A ${kw('supervised')} model of ${kw('hierarchical if-then tests')} from ${kw('root')} to ${kw('leaf')}.`], ['Entropy', `${kw('−Σ p log₂ p')}: impurity of class labels.`], ['Information gain', `${kw('Entropy reduction')} from splitting on an attribute.`]],
      two: [['Compute the entropy of a node with 4 Yes and 4 No.', '<p>H = −0.5log₂0.5 − 0.5log₂0.5 = <mark class="kw">1</mark> bit.</p>'], ['What is pruning?', '<p>Removing or limiting branches to <mark class="kw">reduce overfitting</mark>.</p>'], ['Why does ID3 prefer many-valued attributes?', '<p>They create many small pure subsets, inflating <mark class="kw">information gain</mark>; C4.5 uses <mark class="kw">gain ratio</mark>.</p>']],
      five: [['Explain the ID3 algorithm.', '<ul><li>Compute entropy of S.</li><li>Compute gain for each attribute.</li><li>Choose the attribute with maximum gain as the node.</li><li>Create branches per value; partition S.</li><li>Recurse until pure/no attributes; leaf = majority class.</li></ul>'], ['Compare entropy and Gini impurity.', '<p>Formulas, ranges (0–1 vs 0–0.5 for binary), algorithms (ID3/C4.5 vs CART), computational cost, usually similar splits.</p>']],
      ten: [['Construct a decision tree for the Play-Tennis dataset using ID3, showing all calculations, and discuss overfitting and pruning.', '<p>Follow Section G: root entropy 0.940, gains (Outlook 0.246 highest), recurse on Sunny (Humidity) and Rain (Wind), draw the tree, write rules, then discuss overfitting, pre/post-pruning and ensembles.</p>']],
      compare: [['Compare ID3, C4.5 and CART.', '<p>Use the Section H table.</p>']],
      numerical: [['A node has 6 positive and 2 negative examples. Split A gives children (4+, 0−) and (2+, 2−). Compute the information gain.', (() => { const H = (p, n) => { const t = p + n; return [p, n].filter(x => x).reduce((s, x) => s - (x / t) * Math.log2(x / t), 0); }; const h0 = H(6, 2), h1 = H(4, 0), h2 = H(2, 2); return `<div class="calc">H(parent) = ${VCS.fmt(h0, 3)}\nH(4+,0−) = ${VCS.fmt(h1, 3)}, H(2+,2−) = ${VCS.fmt(h2, 3)}\nweighted = 4/8×0 + 4/8×1 = 0.5\nGain = ${VCS.fmt(h0, 3)} − 0.5 = <span class="hl">${VCS.fmt(h0 - 0.5, 3)}</span></div>`; })()]],
      marks: '<ul class="mb-0"><li>Entropy formula and root value: 2.</li><li>Gains for all attributes: 3.</li><li>Recursive splits: 3.</li><li>Tree + rules + pruning discussion: 2.</li></ul>',
      keywords: ['root node', 'leaf node', 'entropy', 'information gain', 'Gini index', 'gain ratio', 'ID3', 'C4.5', 'CART', 'pruning', 'overfitting', 'greedy']
    },
    K: [
      { t: 'num', q: 'Entropy of a node with 3 Yes and 1 No (3 decimals)?', a: 0.811, tol: 0.002, why: '−0.75log₂0.75 − 0.25log₂0.25 = 0.311 + 0.5 = 0.811.' },
      { t: 'num', q: 'Gini impurity of a node with 3 Yes and 1 No?', a: 0.375, tol: 0.001, why: '1 − 0.75² − 0.25² = 1 − 0.5625 − 0.0625 = 0.375.' },
      { t: 'mcq', q: 'Which attribute is chosen at the Play-Tennis root by ID3?', o: ['Temperature', 'Outlook', 'Humidity', 'Wind'], a: 1, why: 'Outlook has the highest gain (0.246).', no: ['Lowest gain (0.029).', null, 'Second (0.151).', 'Low (0.048).'] },
      { t: 'tf', q: 'True or false: a pure node has entropy 0.', a: true, why: 'True. All samples share one class, so there is no uncertainty.' },
      { t: 'fill', q: 'C4.5 replaces information gain with the gain ____ to penalise many-valued attributes.', a: ['ratio'], why: 'Gain ratio = gain / split information.' },
      { t: 'scn', q: 'Your tree has 100% training accuracy and 65% test accuracy. Best fix?', o: ['Grow it deeper', 'Prune / limit depth or use a random forest', 'Remove the test set', 'Use more features only'], a: 1, why: 'Classic overfitting; reduce variance.', no: ['Worse.', null, 'Hides the issue.', 'Likely worse.'] },
      { t: 'order', q: 'Order ID3 at one node.', o: ['Compute entropy of the node', 'Compute information gain for each attribute', 'Select the attribute with maximum gain', 'Create a branch per value and partition data', 'Recurse on each child'], why: 'Impurity → gains → choose → split → recurse.' },
      { t: 'match', q: 'Match the algorithm to its criterion.', o: [['ID3', 'Information gain'], ['C4.5', 'Gain ratio'], ['CART classification', 'Gini impurity'], ['CART regression', 'Mean squared error']], why: 'Standard exam pairing.' },
      { t: 'mcq', q: 'Why don’t decision trees need feature scaling?', o: ['They normalise internally', 'Splits compare a feature with a threshold; scale does not change the ordering', 'They only use categorical data', 'They use cosine similarity'], a: 1, why: 'Monotonic rescaling preserves the order, so the same splits exist.', no: ['They do not.', null, 'They handle numeric too.', 'No distances are used.'] },
      { t: 'tf', q: 'True or false: Temperature appears in the ID3 Play-Tennis tree.', a: false, why: 'False. After Outlook, Humidity and Wind every leaf is pure, so Temperature is never needed.' }
    ],
    L: { scenario: 'A school counsellor wants a simple rule set to decide which students to invite to extra classes, and asks how a “decision tree” would build one from past data.', model: '<p>“The computer looks at past students and asks: which single question — like ‘attendance below 80%?’ or ‘failed the mock?’ — best separates students who passed from those who didn’t? It measures how mixed the groups are with <b>entropy</b> (or <b>Gini</b>) and picks the question with the biggest <b>information gain</b>. Then it repeats inside each group, building a tree of questions until the groups are almost all pass or all fail. You can read each path as a rule. But if we let it grow too deep it memorises individual students — <b>overfitting</b> — so we limit the depth or <b>prune</b> it and check it on students it hasn’t seen.”</p>', checklist: ['Best question = highest information gain', 'Entropy/Gini measure mixing', 'Recursive splitting', 'Paths are if-then rules', 'Overfitting risk', 'Pruning / max depth / test data'] },
    M: {
      myths: [['Information gain is always the best criterion.', 'It favours many-valued attributes; use gain ratio or Gini.', ''], ['Deeper trees are better.', 'Deeper trees overfit.', ''], ['Trees find the optimal tree.', 'Greedy, locally optimal splits.', ''], ['Every attribute appears in the tree.', 'Uninformative ones (Temperature) may never be used.', ''], ['Leaves are always pure.', 'With limits/pruning, leaves predict the majority.', '']],
      sheet: { def: 'Supervised model of recursive if-then splits chosen to maximise impurity reduction.', flow: 'node S → impurity H(S) or Gini → gain for each attribute → split on best → recurse → stop (pure/depth/min samples) → prune', points: ['H = −Σp log₂p; Gini = 1 − Σp².', 'Gain = H(parent) − Σ(|Sᵥ|/|S|)H(Sᵥ).', 'ID3 gain, C4.5 gain ratio, CART Gini/binary.', 'Interpretable, no scaling, handles interactions.', 'Overfits → prune, limit depth, ensembles.'], keywords: ['entropy', 'information gain', 'Gini', 'pruning', 'overfitting'], formula: 'Gain(S,A) = H(S) − Σ |Sᵥ|/|S| · H(Sᵥ)' }
    }
  });
})();
