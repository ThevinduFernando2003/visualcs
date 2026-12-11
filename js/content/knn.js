/* VisualCS content — K-Nearest Neighbours (sections A–M). Simulation: js/viz/knn.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.knnExample = { train: [[150, 7, 'Apple'], [170, 6, 'Apple'], [160, 8, 'Apple'], [120, 3, 'Orange'], [130, 2, 'Orange'], [125, 4, 'Orange'], [145, 5, 'Apple']], query: [140, 4.5] };
  VCS.defineTopic('knn', {
    tagline: 'To classify something new, find the <b>K most similar</b> labelled examples and let them <b>vote</b>. No training phase — the data <i>is</i> the model.',
    A: {
      what: 'K-Nearest Neighbours (KNN) is a <b>supervised, instance-based (lazy) learning</b> algorithm: it predicts the class of a new point by majority vote among the K closest training points (or the average of their values for regression).',
      why: 'Fix and Hodges (1951) and Cover and Hart (1967) formalised the intuitive idea that similar things have similar labels. It needs no assumptions about the shape of the decision boundary.',
      problem: 'Classification or regression when similar inputs should have similar outputs, without fitting an explicit model.',
      where: 'Recommendation (“customers similar to you bought…”), handwriting digit recognition, imputing missing values, anomaly detection, and nearest-neighbour search over embeddings in vector databases.',
      happens: 'Store all training points. For a query, compute the distance to every stored point, pick the K nearest, and output the majority class (optionally distance-weighted).',
      model: '<b>“Tell me who your neighbours are and I’ll tell you who you are.”</b> A new house’s price is estimated from the K most similar recently sold houses.',
      outcomes: ['Classify a point by hand with Euclidean distances and K = 3.', 'Explain the effect of K (overfitting at K = 1, underfitting at large K).', 'Explain why feature scaling is essential.', 'Describe lazy vs eager learning and KNN’s computational cost.', 'Explain the curse of dimensionality.']
    },
    B: {
      title: 'Choosing a restaurant',
      story: 'In a new city you ask the 5 people whose taste is most like yours where they ate. If 3 of the 5 loved the noodle bar, you go there. You never built a “theory of restaurants” — you just trusted your closest matches.',
      life: [['🧑‍🤝‍🧑', 'People with similar taste', 'Nearest neighbours.'], ['5️⃣', 'Ask 5 people', 'K = 5.'], ['🗳️', 'Most common recommendation', 'Majority vote.'], ['📏', 'How similar tastes are', 'Distance metric.'], ['📒', 'No theory, just asking', 'Lazy learning.']],
      tech: [['💾', 'Stored training set', 'The “model” is the data.'], ['📏', 'Distance', 'Euclidean, Manhattan, cosine…'], ['🔢', 'K', 'Number of neighbours that vote.'], ['🗳️', 'Vote / average', 'Classification / regression output.'], ['⚖️', 'Scaling', 'Features put on comparable scales.']],
      map: [['Similar taste', 'Small distance in feature space', 'Distance depends on which features you use and how they are scaled.'], ['Asking 5 people', 'K = 5', 'Odd K avoids ties in two-class problems.'], ['Majority vote', 'Mode of neighbours’ labels', 'Distance weighting lets closer neighbours count more.']],
      reality: 'Prediction requires comparing the query with every training point — O(n·d) per query — so large systems use indexes (k-d trees, ball trees) or approximate nearest-neighbour search (HNSW, IVF) to stay fast.'
    },
    C: {
      intro: 'The whole algorithm fits in three lines.',
      math: `<div class="formula">d(x, x<sub>i</sub>) = √Σ<sub>j</sub>(x<sub>j</sub> − x<sub>ij</sub>)²&nbsp;&nbsp;&nbsp; N<sub>K</sub>(x) = K nearest x<sub>i</sub>&nbsp;&nbsp;&nbsp; ŷ = mode{ y<sub>i</sub> : i ∈ N<sub>K</sub>(x) }</div>
        <div class="formula" style="font-size:1.05rem"><b>Distance-weighted vote:</b> score(c) = Σ<sub>i∈N<sub>K</sub>, y<sub>i</sub>=c</sub> 1/d(x, x<sub>i</sub>)&nbsp;&nbsp;&nbsp;&nbsp;<b>Min–max scaling:</b> x′ = (x − min)/(max − min)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'KNN prediction pipeline', desc: 'Training data is stored. A new query is scaled, distances to all stored points are computed, the K nearest are selected, and their labels vote to produce the prediction.',
        nodes: [['st', 20, 60, 150, 80, 'Store training set', 'no learning step', 'slate'], ['q', 200, 60, 150, 80, 'New query x', 'scaled like training', 'blue'], ['d', 380, 60, 160, 80, 'Distances', 'to every stored point', 'amber'], ['k', 570, 60, 150, 80, 'Pick K nearest', 'sort / index', 'green'], ['v', 750, 60, 150, 80, 'Vote', 'majority / weighted', 'purple'], ['y', 930, 60, 150, 80, 'Prediction', 'class or mean', 'p']],
        edges: [['st', 'd', '', { via: [[95, 165], [460, 165]] }], ['q', 'd', ''], ['d', 'k', ''], ['k', 'v', ''], ['v', 'y', '']]
      },
      legend: [['amber', 'Most of the computation'], ['purple', 'Decision']]
    },
    D: {
      intro: 'Click anywhere on the plot to move the query point ✚. Step through distance computation, neighbour selection and voting; then drag K and watch the decision regions change. Try the scaling preset to see one feature dominate distance.',
      whatif: 'K = 1 makes jagged islands around noisy points (overfitting); K = 25 smooths away real structure (underfitting). With <b>Unscaled</b> data, income in rupees swamps age in years.',
      reality: 'scikit-learn’s KNeighborsClassifier supports weights="distance", various metrics, and k-d/ball-tree indexes.'
    },
    E: [
      ['Store the training data', 'Keep every labelled example (after scaling).', 'KNN has no training phase — it is lazy.', 'Memory / index', 'Labelled data', 'Stored points (optionally indexed)', 'Wait for a query.'],
      ['Compute distances', 'Measure the distance from the query to every stored point.', 'Similarity drives the prediction.', 'Distance function', 'Query + stored points', 'n distances', 'Sort them.'],
      ['Select the K nearest', 'Sort distances and keep the K smallest.', 'Only the most similar examples vote.', 'Selector', 'Distances', 'K neighbours', 'Vote.'],
      ['Vote', 'Majority class (or distance-weighted, or mean for regression).', 'Aggregates neighbours’ labels.', 'Voting rule', 'Neighbours’ labels', 'Predicted class', 'Choose K wisely.'],
      ['Tune K and scaling', 'Evaluate several K with cross-validation; scale features.', 'K controls the bias–variance trade-off; scale changes distances.', 'Validation', 'Data', 'Best K', 'Deploy.']
    ],
    F: [
      { term: 'Lazy learning', alias: ['instance-based', 'lazy learner'], def: 'Deferring all computation until a prediction is requested.', purpose: 'No training cost; adapts instantly to new data.', how: 'Store data; compute at query time.', example: 'Adding a new labelled point immediately affects predictions.', related: 'Eager learning', deep: '<p>Eager learners (trees, logistic regression) build a model up front and predict quickly; lazy learners predict slowly but train instantly.</p>' },
      { term: 'K', alias: ['k value'], def: 'Number of neighbours consulted.', purpose: 'Controls smoothness of the decision boundary.', how: 'Small K → low bias, high variance; large K → high bias, low variance.', example: 'K = √n is a common starting point.', related: 'Cross-validation', deep: '<p>Choose K by cross-validation; use odd K for binary problems to avoid ties.</p>' },
      { term: 'Distance metric', alias: ['euclidean', 'manhattan', 'minkowski'], def: 'Function measuring dissimilarity.', purpose: 'Defines “near”.', how: 'Minkowski p = 2 (Euclidean), p = 1 (Manhattan); cosine for text/embeddings; Hamming for categorical.', example: 'd((1,2),(4,6)) = 5.', related: 'Feature scaling', deep: '<p>For mixed data types use Gower distance.</p>' },
      { term: 'Feature scaling', alias: ['scaling', 'normalisation'], def: 'Rescaling features to comparable ranges.', purpose: 'Prevent large-unit features dominating distance.', how: 'Min–max or z-score, fitted on training data only.', example: 'Income 0–200,000 vs age 18–90.', related: 'Normalisation', deep: '<p>Fit the scaler on training data and apply it to queries to avoid leakage.</p>' },
      { term: 'Curse of dimensionality', alias: ['dimensionality'], def: 'In high dimensions, distances between points become similar and data becomes sparse.', purpose: 'Explains KNN’s degradation with many features.', how: 'Reduce dimensions (PCA, feature selection, embeddings).', example: 'With 1,000 random features, nearest and farthest neighbours are almost equally far.', related: 'PCA', deep: '<p>The ratio (max distance − min distance)/min distance tends to 0 as dimension grows for many distributions.</p>' },
      { term: 'Weighted KNN', alias: ['distance weighting'], def: 'Neighbours vote with weight inversely related to their distance.', purpose: 'Closer neighbours matter more; reduces sensitivity to K.', how: 'weight = 1/d (or 1/d²).', example: 'A very close neighbour can outvote two far ones.', related: 'K', deep: '<p>If d = 0 (exact match) its label is used directly.</p>' }
    ],
    G: function () {
      const E = VCS.knnExample, f = x => VCS.fmt(x, 3);
      const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const raw = E.train.map((p, i) => ({ i, d: dist(p, E.query), c: p[2] })).sort((a, b) => a.d - b.d);
      const wMin = Math.min(...E.train.map(p => p[0])), wMax = Math.max(...E.train.map(p => p[0])), sMin = Math.min(...E.train.map(p => p[1])), sMax = Math.max(...E.train.map(p => p[1]));
      const sc = p => [(p[0] - wMin) / (wMax - wMin), (p[1] - sMin) / (sMax - sMin)];
      const scaled = E.train.map((p, i) => ({ i, d: dist(sc(p), sc(E.query)), c: p[2] })).sort((a, b) => a.d - b.d);
      const vote = arr => { const a = arr.slice(0, 3).filter(x => x.c === 'Apple').length; return a >= 2 ? 'Apple' : 'Orange'; };
      return {
        intro: 'Fruit with weight (g) and sweetness (1–10). Query: weight 140 g, sweetness 4.5. K = 3.',
        steps: [
          ['Training data', `<div class="table-wrap"><table class="data"><thead><tr><th>#</th><th class="num">weight</th><th class="num">sweetness</th><th>class</th></tr></thead><tbody>${E.train.map((p, i) => `<tr><td>F${i + 1}</td><td class="num">${p[0]}</td><td class="num">${p[1]}</td><td>${p[2]}</td></tr>`).join('')}</tbody></table></div>`],
          ['Raw Euclidean distances (unscaled)', `<div class="calc">${raw.map(r => `F${r.i + 1}: √((${E.train[r.i][0]}−140)² + (${E.train[r.i][1]}−4.5)²) = ${f(r.d)}  ${r.c}`).join('\n')}\nK = 3 nearest: ${raw.slice(0, 3).map(r => 'F' + (r.i + 1)).join(', ')} → <span class="hl">${vote(raw)}</span></div><p>Weight (range ${wMin}–${wMax}) dominates; sweetness barely matters.</p>`],
          ['After min–max scaling both features to [0, 1]', `<div class="calc">${scaled.map(r => `F${r.i + 1}: ${f(r.d)}  ${r.c}`).join('\n')}\nK = 3 nearest: ${scaled.slice(0, 3).map(r => 'F' + (r.i + 1)).join(', ')} → <span class="hl">${vote(scaled)}</span></div>`]
        ],
        result: `<p>Unscaled prediction: <b>${vote(raw)}</b>; scaled prediction: <b>${vote(scaled)}</b>. ${vote(raw) === vote(scaled) ? 'Here both agree, but the neighbour set changed.' : 'Scaling changed the answer.'}</p>`,
        interpret: 'Distances depend on units. Without scaling, a 10-gram difference outweighs the full range of sweetness — the model effectively ignores sweetness.',
        tryit: ['Using the scaled distances, what does K = 1 predict? Is K = 1 a good idea in general?', `<p>K = 1 → nearest is F${scaled[0].i + 1} → <b>${scaled[0].c}</b>. K = 1 is very sensitive to noise (high variance); choose K by cross-validation.</p>`]
      };
    },
    H: {
      tables: [{ title: 'KNN vs K-Means', head: ['Aspect', 'KNN', 'K-Means'], rows: [['Type', 'Supervised (classification/regression)', 'Unsupervised (clustering)'], ['K means', 'Number of neighbours', 'Number of clusters'], ['Training', 'None (lazy)', 'Iterative centroid fitting'], ['Output', 'Label for a query', 'Cluster assignment for all points']] }, { title: 'KNN vs logistic regression vs decision tree', head: ['Aspect', 'KNN', 'Logistic regression', 'Decision tree'], rows: [['Boundary', 'Any shape (local)', 'Linear', 'Axis-aligned'], ['Training cost', 'None', 'Low', 'Low'], ['Prediction cost', 'High (all distances)', 'Very low', 'Low'], ['Scaling needed', 'Yes', 'Helps', 'No'], ['Interpretability', 'Via neighbours', 'Coefficients', 'Rules']] }],
      choose: { options: ['KNN', 'Logistic regression', 'Decision tree / forest'], questions: [['Is the dataset small and low-dimensional?', [3, 1, 1], [0, 2, 2], 'KNN shines with small n and few features.'], ['Do you need very fast predictions at scale?', [0, 3, 2], [2, 0, 0], 'KNN computes distances to all points per query.'], ['Many irrelevant or high-dimensional features?', [0, 2, 3], [2, 0, 0], 'Distances degrade; trees select features.']] }
    },
    I: {
      adv: [['Simple', 'Easy to explain and implement.'], ['No training', 'Add data instantly.'], ['Flexible boundaries', 'Captures any shape locally.'], ['Multi-class and regression', 'Same algorithm.']],
      dis: [['Slow prediction', 'O(n·d) per query without an index.'], ['Memory', 'Stores the entire dataset.'], ['Scale-sensitive', 'Requires feature scaling.'], ['Noisy features', 'Irrelevant features distort distance.']],
      lim: [['High-dimensional data', 'Curse of dimensionality.'], ['Very large datasets', 'Use approximate nearest neighbours.'], ['Imbalanced classes', 'Majority class dominates neighbourhoods.']],
      apps: [['Recommendations', 'User/item similarity.'], ['Handwriting (MNIST)', 'Classic baseline.'], ['Missing-value imputation', 'KNNImputer.'], ['Vector search', 'Nearest embeddings in RAG systems.'], ['Anomaly detection', 'Large distance to neighbours = outlier.']]
    },
    J: {
      defs: [['KNN', `A ${kw('lazy')}, ${kw('instance-based')} supervised algorithm that predicts by ${kw('majority vote of the K nearest neighbours')}.`], ['Lazy learning', `${kw('No explicit training')}; computation happens at ${kw('query time')}.`], ['Curse of dimensionality', `In ${kw('high dimensions')}, distances become ${kw('less discriminative')}.`]],
      two: [['Why must features be scaled for KNN?', '<p>Distances are dominated by <mark class="kw">large-range features</mark>; scaling makes each feature contribute fairly.</p>'], ['Effect of a very small K?', '<p><mark class="kw">Overfitting</mark>/high variance: sensitive to noise.</p>'], ['Why is KNN called lazy?', '<p>It <mark class="kw">stores data</mark> and defers computation until prediction.</p>']],
      five: [['Explain the KNN algorithm with an example.', '<p>Steps (store, distance, select K, vote) + Section G fruit example (distances table and vote).</p>'], ['Discuss choosing K.', '<ul><li>Small K: complex boundary, overfitting.</li><li>Large K: smooth boundary, underfitting.</li><li>Odd K avoids ties.</li><li>Cross-validation to choose.</li><li>Distance weighting reduces sensitivity.</li></ul>']],
      ten: [['Explain KNN classification, including distance measures, choice of K, scaling, complexity and limitations, with a worked example.', '<p>Introduction → algorithm → distances (Euclidean/Manhattan) → worked example with scaling (Section G) → K trade-off → complexity & indexing → curse of dimensionality → applications → conclusion.</p>']],
      compare: [['Compare KNN and K-Means.', '<p>Use the Section H table.</p>']],
      numerical: [['Training points: A(1,1) class X, B(2,2) X, C(5,5) Y, D(6,5) Y, E(2,1) X. Classify Q(4,4) with K = 3 (Euclidean).', (() => { const P = { A: [1, 1, 'X'], B: [2, 2, 'X'], C: [5, 5, 'Y'], D: [6, 5, 'Y'], E: [2, 1, 'X'] }; const q = [4, 4]; const ds = Object.entries(P).map(([k, p]) => [k, Math.hypot(p[0] - q[0], p[1] - q[1]), p[2]]).sort((a, b) => a[1] - b[1]); return `<div class="calc">${ds.map(d => `d(Q,${d[0]}) = ${VCS.fmt(d[1], 3)} (${d[2]})`).join('\n')}\nK = 3: ${ds.slice(0, 3).map(d => d[0] + '(' + d[2] + ')').join(', ')} → <span class="hl">${ds.slice(0, 3).filter(d => d[2] === 'Y').length >= 2 ? 'Y' : 'X'}</span></div>`; })()]],
      marks: '<ul class="mb-0"><li>Algorithm: 3.</li><li>Distances + vote: 3.</li><li>K and scaling: 2.</li><li>Limitations: 2.</li></ul>',
      keywords: ['instance-based', 'lazy learning', 'K', 'Euclidean distance', 'majority vote', 'feature scaling', 'curse of dimensionality', 'distance weighting', 'cross-validation']
    },
    K: [
      { t: 'mcq', q: 'KNN with K = 1 tends to…', o: ['Underfit', 'Overfit', 'Ignore training data', 'Always be optimal'], a: 1, why: 'Each training point owns its own region, including noisy ones.', no: ['That is large K.', null, 'It uses only data.', 'No.'] },
      { t: 'num', q: 'Distance between (0, 0) and (3, 4)?', a: 5, tol: 0.001, why: '√(9 + 16) = 5.' },
      { t: 'tf', q: 'True or false: KNN has an expensive training phase.', a: false, why: 'False. It is lazy; the cost is at prediction time.' },
      { t: 'fill', q: 'KNN is called a ____ learner because it defers computation until a query arrives.', a: ['lazy', 'instance-based'], why: 'Lazy/instance-based.' },
      { t: 'scn', q: 'Your KNN model ignores customer age entirely; income is in rupees. Fix?', o: ['Increase K', 'Scale/standardise features', 'Use K = 1', 'Drop income'], a: 1, why: 'Income’s large range dominates Euclidean distance.', no: ['Does not fix the scale issue.', null, 'Same issue.', 'Loses information.'] },
      { t: 'num', q: 'Neighbour labels for K = 5: A, B, A, A, B. Predicted class (enter 1 for A, 2 for B)?', a: 1, tol: 0, why: 'A has 3 votes vs 2.' },
      { t: 'order', q: 'Order KNN prediction.', o: ['Scale the query like the training data', 'Compute distances to all stored points', 'Sort and select the K nearest', 'Take the majority vote'], why: 'Scale → distance → select → vote.' },
      { t: 'match', q: 'Match K to behaviour.', o: [['K = 1', 'Jagged boundary, high variance'], ['Moderate K', 'Balanced'], ['K = n', 'Always predicts the majority class'], ['Even K (binary)', 'Possible ties']], why: 'Bias–variance via K.' },
      { t: 'mcq', q: 'Which helps KNN most with 2,000 features?', o: ['Larger K', 'Dimensionality reduction (PCA/feature selection)', 'Manhattan distance', 'No scaling'], a: 1, why: 'Curse of dimensionality; reduce dimensions.', no: ['Does not fix distance concentration.', null, 'Helps little.', 'Worse.'] },
      { t: 'tf', q: 'True or false: KNN can be used for regression by averaging neighbours’ values.', a: true, why: 'True — KNN regression.' }
    ],
    L: { scenario: 'A friend wants to predict the selling price of their flat and asks how KNN would do it.', model: '<p>“List recently sold flats with features like size, floor and distance to town, and <b>scale</b> them so square feet don’t drown out the other features. For your flat, measure how similar it is to every sold flat (a <b>distance</b>), pick the <b>K</b> most similar — say 5 — and average their prices. Small K follows one unusual sale too closely; large K blurs in flats that aren’t really similar, so we test a few values of K. It needs no training, but with millions of flats it’s slow unless we use a search index.”</p>', checklist: ['Similarity via distance', 'Feature scaling', 'Choose K (bias–variance)', 'Vote/average of neighbours', 'Lazy learning (no training)', 'Speed/dimensionality limits'] },
    M: {
      myths: [['KNN and K-Means are the same.', 'KNN is supervised; K-Means is clustering.', ''], ['Bigger K is always better.', 'Too large K underfits.', ''], ['Scaling is optional.', 'Distance-based → scaling is essential.', ''], ['KNN trains a model.', 'It stores data (lazy).', ''], ['KNN works fine in any dimension.', 'High dimensions break distances.', '']],
      sheet: { def: 'Lazy, instance-based supervised learner predicting by majority vote (or mean) of the K nearest training points.', flow: 'store scaled data → query → distances to all points → K nearest → vote / average → prediction', points: ['Scale features first.', 'Small K overfits; large K underfits; odd K for binary.', 'Prediction cost O(n·d); use indexes/ANN.', 'Distance-weighted voting optional.', 'Curse of dimensionality.'], keywords: ['K', 'distance', 'lazy learning', 'majority vote', 'scaling'] }
    }
  });
})();
