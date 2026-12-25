/* VisualCS content — Spark ML pipelines: DataFrames, transformers and estimators, a text pipeline (Tokenizer, StopWordsRemover, CountVectorizer / HashingTF, VectorAssembler, StandardScaler, NaiveBayes), fit vs transform, cross-validation with a parameter grid, ALS recommendation, and the DataFrame vs RDD APIs (sections A–M). Simulation: js/viz/spark-mllib-pipelines.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('spark-mllib-pipelines', {
    tagline: 'Spark ML builds models as a <b>pipeline</b> of stages over a DataFrame. <b>Transformers</b> map one DataFrame to another; <b>estimators</b> learn from data and produce a transformer. Calling <code>fit</code> on the whole pipeline trains every estimator in order, and the fitted <code>PipelineModel</code> applies exactly the same steps to new data.',
    A: {
      what: '<p>Spark’s machine learning library (MLlib, the <code>spark.ml</code> package) works on <b>DataFrames</b>: distributed tables with named, typed columns. Every stage reads some columns and appends new ones. A <b>Transformer</b> has <code>transform(df)</code>: Tokenizer splits text into words, StopWordsRemover drops common words, HashingTF hashes words into a fixed-length count vector, VectorAssembler concatenates columns into one <code>features</code> vector, and a fitted model adds a <code>prediction</code> column. An <b>Estimator</b> has <code>fit(df)</code> and returns a Model, which is a transformer: CountVectorizer learns a vocabulary, StandardScaler learns each column’s mean and standard deviation, StringIndexer learns label codes, and LogisticRegression, NaiveBayes or RandomForestClassifier learn model parameters.</p><p>A <b>Pipeline</b> is a list of stages and is itself an estimator. <code>pipeline.fit(train)</code> runs each stage in order: transformers transform, estimators are fitted and then their models transform, so the next stage sees the new columns. The result is a <b>PipelineModel</b>, and <code>model.transform(test)</code> repeats the same steps with the learned vocabulary and scaling, which prevents training–serving skew and leakage. <b>CrossValidator</b> with a <b>ParamGridBuilder</b> tries every combination of parameters on k folds: a 3 × 2 grid with 3 folds fits 18 models plus one final refit. <b>ALS</b> (alternating least squares) factorises a sparse user–item rating matrix for recommendations, alternately solving for user factors and item factors in parallel. MLlib’s older RDD-based API (<code>spark.mllib</code>) is in maintenance mode; the DataFrame API benefits from the Catalyst optimiser and Tungsten execution and is the one to use.</p>',
      why: 'Real ML is mostly feature preparation. Pipelines make that preparation reproducible, distributed and identical between training and prediction.',
      problem: 'Train and apply feature engineering plus a model over data spread across a cluster, without hand-writing each step twice.',
      where: 'Text classification of documents or song lyrics, churn and fraud models on Spark, recommendation with ALS, Databricks notebooks, batch scoring jobs.',
      happens: 'Load DataFrame → define stages → pipeline.fit(train) → PipelineModel → transform(test) → evaluator → tune with CrossValidator → save model.',
      model: '<b>A recipe card for a kitchen line:</b> wash → chop → season to taste → cook. “Season to taste” must be learned once by tasting (estimator → fitted model); then the whole card, with the learned seasoning written in, is handed to every cook (PipelineModel), so every plate is prepared the same way.',
      outcomes: ['Distinguish transformers, estimators and models.', 'Trace columns through a text pipeline.', 'Explain fit vs transform and leakage.', 'Count cross-validation fits.', 'Explain ALS.', 'Prefer the DataFrame API.']
    },
    B: {
      title: 'Classifying song lyrics by genre',
      story: 'A music service wanted to tag lyrics as pop or country. Their DataFrame had a text column and a genre column. They built a pipeline: Tokenizer → StopWordsRemover → CountVectorizer (vocabulary size 8) → StringIndexer on genre → NaiveBayes. Calling fit on six training lyrics learned the vocabulary dance, trains, dusty, lonely, love, night, roads, stars (most frequent first), the label codes, and the word probabilities per genre. The fitted PipelineModel tagged a new line “dance under the stars tonight” as pop and “dusty trains at night” as country. To tune, they wrapped the pipeline in a CrossValidator with three vocabulary sizes and two smoothing values over three folds: 19 fits, run in parallel across the cluster. The same saved model then scored ten million lyrics overnight.',
      life: [['📋', 'Recipe card', 'Pipeline.'], ['👅', 'Season to taste', 'Estimator fit.'], ['🔪', 'Chop', 'Transformer.'], ['🍽️', 'Same dish every time', 'PipelineModel.'], ['🧪', 'Taste tests', 'Cross-validation.']],
      tech: [['spark.ml Pipeline', 'Stages', ''], ['CrossValidator', 'Tuning', ''], ['ALS', 'Recommender', ''], ['MLflow', 'Tracking and serving', '']],
      map: [['Step on card', 'Stage', ''], ['Learned seasoning', 'Fitted model', ''], ['Finished card', 'PipelineModel', ''], ['Ingredient tray', 'DataFrame column', ''], ['Taste test', 'Evaluator', '']],
      reality: 'Spark’s StopWordsRemover uses a fixed English list; the example here uses a small list of its own, so exact tokens may differ from Spark’s defaults.'
    },
    C: {
      intro: 'Each stage appends columns; estimators learn state on fit.',
      math: `<div class="formula">Estimator.fit(DataFrame) → Model (a Transformer) &nbsp;·&nbsp; Transformer.transform(DataFrame) → DataFrame</div>
        <div class="formula">z = (x − μ)/σ (StandardScaler) &nbsp;·&nbsp; P(w | c) = (count + α)/(total + α·|V|) (NaiveBayes)</div>
        <div class="formula">CrossValidator fits = folds × |grid| + 1 &nbsp;·&nbsp; ALS: R ≈ U Vᵀ, alternate least squares for U and V</div>`,
      diagram: {
        w: 1100, h: 220, title: 'A text classification pipeline', desc: 'Columns flow left to right; fit learns the estimator stages.',
        nodes: [['t', 10, 80, 160, 60, 'Tokenizer', 'text → words', 'blue'], ['s', 200, 80, 190, 60, 'StopWordsRemover', 'words → filtered', 'blue'], ['c', 420, 80, 190, 60, 'CountVectorizer', 'estimator: vocab', 'purple'], ['i', 640, 80, 180, 60, 'StringIndexer', 'estimator: labels', 'purple'], ['n', 850, 80, 220, 60, 'NaiveBayes', 'estimator → prediction', 'green']],
        edges: [['t', 's', ''], ['s', 'c', ''], ['c', 'i', ''], ['i', 'n', '']]
      },
      legend: [['blue', 'Transformer'], ['purple', 'Feature estimator'], ['green', 'Model estimator']]
    },
    D: {
      intro: 'Push six lyrics through Tokenizer, StopWordsRemover and CountVectorizer, see the vocabulary and count vectors, hash words with HashingTF instead, scale numeric columns, train naive Bayes and predict new lines, and count cross-validation fits. The sliders set the vocabulary size and the number of folds.',
      whatif: 'With vocabulary size 4, which words survive?',
      reality: 'HashingTF avoids storing a vocabulary but can collide; CountVectorizer is exact but must fit first.'
    },
    E: [
      ['DataFrame & stages', 'Columns in, columns out.', 'Abstraction.', 'text → words', 'DataFrame', 'New columns', 'Text.'],
      ['Text features', 'Tokenize, remove, count.', 'Vectors.', 'vocab of 8', 'Text', 'Count vectors', 'Scale.'],
      ['Assemble & scale', 'One features vector.', 'Numeric prep.', 'z = (x − μ)/σ', 'Columns', 'features', 'Fit.'],
      ['Fit vs transform', 'Estimators learn.', 'Training.', 'NaiveBayes', 'Train set', 'PipelineModel', 'Tune.'],
      ['Tuning', 'Grid × folds.', 'Model selection.', '3 × 6 + 1 = 19', 'Grid', 'Best model', 'ALS.'],
      ['ALS & APIs', 'Recommendations; DataFrame API.', 'Breadth.', 'R ≈ UVᵀ', 'Ratings', 'Factors', 'Done.']
    ],
    F: [
      { term: 'Transformer', alias: ['transformer', 'transform', 'tokenizer', 'hashingtf', 'vectorassembler', 'stopwordsremover'], def: 'A stage with transform(df) that appends columns.', purpose: 'Deterministic feature steps and fitted models.', how: 'Reads input columns, writes output columns.', example: 'Tokenizer, VectorAssembler.', related: 'Estimator', deep: '<p>A fitted model is also a transformer.</p>' },
      { term: 'Estimator', alias: ['estimator', 'fit', 'countvectorizer', 'standardscaler', 'stringindexer', 'logisticregression', 'naivebayes'], def: 'A stage with fit(df) that learns from data and returns a Model.', purpose: 'Learn vocabularies, scalings, model weights.', how: 'Passes over the data.', example: 'StandardScaler learns μ, σ.', related: 'Transformer', deep: '<p>Fitting only on training data prevents leakage.</p>' },
      { term: 'Pipeline', alias: ['pipeline', 'pipelinemodel', 'stages', 'ml pipeline'], def: 'An ordered list of stages that is itself an estimator; fitting it yields a PipelineModel.', purpose: 'Reproducible training and scoring.', how: 'fit runs stages in order.', example: 'Tokenizer → CountVectorizer → NaiveBayes.', related: 'CrossValidator', deep: '<p>Inspired by scikit-learn pipelines.</p>' },
      { term: 'CountVectorizer vs HashingTF', alias: ['countvectorizer', 'hashingtf', 'hashing trick', 'feature hashing', 'vocabulary'], def: 'CountVectorizer learns a vocabulary of top terms; HashingTF maps terms by hash into a fixed number of buckets.', purpose: 'Turn words into vectors.', how: 'Index by vocab position or hash mod n.', example: 'vocabSize = 8.', related: 'TF-IDF', deep: '<p>Hashing needs no fit but collisions merge words.</p>' },
      { term: 'VectorAssembler and StandardScaler', alias: ['vectorassembler', 'standardscaler', 'feature vector', 'standardisation', 'standardization', 'z-score'], def: 'Assembler concatenates columns into one vector; scaler standardises to zero mean and unit variance.', purpose: 'Models expect one numeric features column.', how: 'Concatenate; z = (x − μ)/σ.', example: '[age, income] → features.', related: 'Estimator', deep: '<p>Spark’s scaler uses the sample standard deviation and by default does not centre.</p>' },
      { term: 'CrossValidator', alias: ['crossvalidator', 'cross validation', 'paramgridbuilder', 'param grid', 'trainvalidationsplit', 'hyperparameter tuning'], def: 'Tries every parameter-grid combination on k folds and refits the best.', purpose: 'Choose hyperparameters fairly.', how: 'folds × grid fits + 1.', example: '3 folds × 6 = 18 + 1.', related: 'Pipeline', deep: '<p>Fits can run in parallel (parallelism parameter).</p>' },
      { term: 'ALS', alias: ['als', 'alternating least squares', 'matrix factorisation', 'matrix factorization', 'collaborative filtering', 'recommendation'], def: 'Factorises the user–item rating matrix R ≈ UVᵀ by alternately solving least squares for U and V.', purpose: 'Recommend items.', how: 'Fix V, solve U; fix U, solve V.', example: 'Song recommendations.', related: 'Collaborative filtering', deep: '<p>Each user’s (or item’s) solve is independent, so it parallelises.</p>' }
    ],
    G: function () {
      const B = VCS.bda, tk = B.DOCS.map(d => B.removeStop(B.tokenize(d[0]))), cv = B.countVectorizer(tk, 8), nb = B.naiveBayes(cv.vecs, B.DOCS.map(d => d[1])), vec = ws => cv.vocab.map(w => ws.filter(x => x === w).length);
      const p1 = nb.predict(vec(B.removeStop(B.tokenize('dance under the stars tonight')))), p2 = nb.predict(vec(B.removeStop(B.tokenize('dusty trains at night')))), sc = B.standardize([[1, 10], [2, 20], [3, 60]]), fits = B.cvFits(3, [3, 2]);
      return {
        intro: 'Six lyrics labelled pop or country; vocabulary size 8; Laplace smoothing α = 1.',
        steps: [
          ['Tokenize + remove stop words (doc 1)', `<div class="calc">${tk[0].join(' · ')}</div>`],
          ['CountVectorizer.fit → vocabulary', `<div class="calc">${cv.vocab.join(', ')}</div>`],
          ['Count vectors', `<div class="calc">${cv.vecs.map(v => `[${v.join(' ')}]`).join(' ')}</div>`],
          ['NaiveBayes.fit; predict', `<div class="calc">“dance under the stars tonight” → ${p1}; “dusty trains at night” → ${p2}</div>`],
          ['StandardScaler on [[1,10],[2,20],[3,60]]', `<div class="calc">μ = [${sc.mu.join(', ')}], σ = [${sc.sd.join(', ')}]; row 3 → [${sc.Z[2].join(', ')}]</div>`],
          ['CrossValidator 3 folds, grid 3 × 2', `<div class="calc">3 × 6 + 1 = ${fits} fits</div>`]
        ],
        result: `<p>The fitted pipeline predicts ${p1} and ${p2}; tuning costs ${fits} fits.</p>`,
        interpret: 'Every learned piece (vocabulary, μ and σ, word probabilities) lives inside the PipelineModel, so scoring repeats training exactly.',
        tryit: ['Fits for 5 folds and a 4 × 3 grid?', '<div class="calc">5 × 12 + 1 = <span class="hl">61</span></div>'],
        verify: { tok: tk[0], vocab: cv.vocab, vecs: cv.vecs, p: [p1, p2], mu: sc.mu, sd: sc.sd, z3: sc.Z[2], fits }
      };
    },
    H: {
      tables: [
        { title: 'Common stages', head: ['Stage', 'Kind', 'Learns'], rows: [['Tokenizer', 'Transformer', '—'], ['StopWordsRemover', 'Transformer', '—'], ['HashingTF', 'Transformer', '—'], ['CountVectorizer', 'Estimator', 'Vocabulary'], ['StringIndexer', 'Estimator', 'Label codes'], ['StandardScaler', 'Estimator', 'μ, σ'], ['VectorAssembler', 'Transformer', '—'], ['LogisticRegression / NaiveBayes', 'Estimator', 'Model weights']] },
        { title: 'DataFrame vs RDD API', head: ['Aspect', 'spark.ml (DataFrame)', 'spark.mllib (RDD)'], rows: [['Status', 'Primary', 'Maintenance'], ['Optimiser', 'Catalyst + Tungsten', 'None'], ['Pipelines', 'Yes', 'No'], ['Data', 'Named columns', 'LabeledPoint RDDs']] }
      ],
      choose: { options: ['Transformer', 'Estimator', 'Evaluator'], questions: [['Split text into words', [3, 0, 0], [1, 0, 0], 'No learning.'], ['Learn mean and standard deviation of each column', [0, 3, 0], [0, 1, 0], 'StandardScaler.'], ['Compute area under ROC of predictions', [0, 0, 3], [0, 0, 1], 'BinaryClassificationEvaluator.']] }
    },
    I: {
      adv: [['Reproducible', 'Same steps train and score.'], ['Distributed', 'Scales with the cluster.'], ['No leakage', 'Fit on train only.'], ['Tunable', 'CrossValidator.']],
      dis: [['Fewer algorithms than Python libraries', ''], ['JVM overhead for small data', ''], ['Debugging distributed stages', '']],
      lim: [['Iterative algorithms', 'Many passes.'], ['Deep learning', 'Use other frameworks.'], ['Hashing collisions', 'HashingTF.']],
      apps: [['Text classification', ''], ['Churn models', ''], ['Recommendations (ALS)', ''], ['Batch scoring', '']]
    },
    J: {
      defs: [['Transformer', `Stage with ${kw('transform')} that appends columns.`], ['Estimator', `Stage with ${kw('fit')} that returns a model.`], ['Pipeline', `Ordered ${kw('stages')}; fitting gives a PipelineModel.`]],
      two: [['Why is CountVectorizer an estimator?', '<p>It learns a vocabulary from data.</p>'], ['What does VectorAssembler do?', '<p>Concatenates columns into one features vector.</p>'], ['Why prefer spark.ml over spark.mllib?', '<p>DataFrames, Catalyst, pipelines; RDD API in maintenance.</p>']],
      five: [['Trace columns through a Tokenizer → StopWordsRemover → CountVectorizer → NaiveBayes pipeline.', '<p>text → words → filtered → features → prediction.</p>'], ['Count CrossValidator fits for 3 folds and a 3 × 2 grid.', '<p>19.</p>']],
      ten: [['Explain Spark ML pipelines, transformers and estimators, tuning, and ALS, with a worked text example.', '<p>Full answer.</p>']],
      numerical: [['μ, σ of [1, 2, 3]?', '<div class="calc"><span class="hl">2, 1</span></div>'], ['Fits for 3 folds, 6 combos?', '<div class="calc"><span class="hl">19</span></div>'], ['z of 3?', '<div class="calc"><span class="hl">1</span></div>']],
      marks: '<ul class="mb-0"><li>Stage kinds: 3.</li><li>Pipeline trace: 4.</li><li>Tuning and ALS: 3.</li></ul>',
      keywords: ['DataFrame', 'transformer', 'estimator', 'model', 'pipeline', 'PipelineModel', 'fit', 'transform', 'Tokenizer', 'StopWordsRemover', 'CountVectorizer', 'HashingTF', 'VectorAssembler', 'StandardScaler', 'StringIndexer', 'NaiveBayes', 'CrossValidator', 'ParamGridBuilder', 'ALS', 'spark.ml', 'spark.mllib']
    },
    K: [
      { t: 'num', q: 'CrossValidator with 3 folds and a 3 × 2 parameter grid: models fitted including the final refit?', a: 19, tol: 0, why: '3 × 6 + 1.' },
      { t: 'num', q: 'StandardScaler on [1, 2, 3]: z-score of 3 (sample σ)?', a: 1, tol: 0, why: '(3 − 2)/1.' },
      { t: 'mcq', q: 'Which stage is an estimator?', o: ['CountVectorizer', 'Tokenizer', 'VectorAssembler', 'HashingTF'], a: 0, why: 'Learns vocabulary.', no: [null, 'Transformer.', 'Transformer.', 'Transformer.'] },
      { t: 'tf', q: 'True or false: a fitted model in Spark ML is a transformer.', a: true, why: 'It adds a prediction column.' },
      { t: 'tf', q: 'True or false: you should fit the StandardScaler on train and test data together.', a: false, why: 'Leakage.' },
      { t: 'fill', q: 'Calling fit on a Pipeline returns a ____.', a: ['PipelineModel', 'pipelinemodel', 'pipeline model'], why: 'PipelineModel.' },
      { t: 'match', q: 'Match the stage to its job.', o: [['Tokenizer', 'Split text into words'], ['VectorAssembler', 'Combine columns into one vector'], ['StringIndexer', 'Encode labels as numbers'], ['ALS', 'Factorise a rating matrix']], why: 'Stages.' },
      { t: 'scn', q: 'Predictions in production disagree with validation because the vocabulary was rebuilt on new data. Fix?', o: ['Save and reuse the fitted PipelineModel', 'Refit CountVectorizer at scoring time', 'Use RDDs', 'Drop the tokenizer'], a: 0, why: 'Same learned state.', no: [null, 'Causes the skew.', 'No.', 'No.'] },
      { t: 'mcq', q: 'ALS alternates between…', o: ['Solving user factors with item factors fixed, and vice versa', 'Training and testing', 'Map and reduce', 'Two learning rates'], a: 0, why: 'Alternating least squares.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'order', q: 'Order a text pipeline.', o: ['Tokenizer', 'StopWordsRemover', 'CountVectorizer', 'NaiveBayes'], why: 'Words → filtered → vectors → model.' }
    ],
    L: { scenario: 'Explain how Spark ML pipelines work, using a text classifier.', model: '<p>“Spark ML works on <b>DataFrames</b>. <b>Transformers</b> (Tokenizer, StopWordsRemover, HashingTF, VectorAssembler) map a DataFrame to a new one by appending columns; <b>estimators</b> (CountVectorizer, StringIndexer, StandardScaler, NaiveBayes) learn from data with fit and return a model, itself a transformer. A <b>Pipeline</b> of stages is an estimator: fit runs them in order and returns a <b>PipelineModel</b> that repeats the same steps on new data, preventing leakage and skew. For six lyrics, CountVectorizer learned the vocabulary dance, trains, dusty, lonely, love, night, roads, stars; NaiveBayes then predicted pop for ‘dance under the stars’ and country for ‘dusty trains’. <b>CrossValidator</b> with 3 folds and a 3 × 2 grid fits 19 models. <b>ALS</b> factorises ratings for recommendations. The DataFrame API is preferred over the RDD-based one.”</p>', checklist: ['DataFrame', 'Transformer vs estimator', 'Pipeline + PipelineModel', 'Worked text example', 'Leakage', 'CrossValidator count', 'ALS', 'APIs'] },
    M: {
      myths: [['A pipeline only runs transformers.', 'It fits estimators too.', ''], ['Refit preprocessing at scoring time.', 'Reuse the fitted model.', ''], ['HashingTF is exact.', 'Collisions.', ''], ['spark.mllib is the current API.', 'spark.ml is.', ''], ['Cross-validation fits one model per fold.', 'One per fold per grid point.', '']],
      sheet: { def: 'Stages over DataFrames.', flow: 'stages → fit → PipelineModel → transform → evaluate → tune', points: ['Transformer: transform.', 'Estimator: fit → model.', 'Pipeline is an estimator.', 'Fit on train only.', 'folds × grid + 1.', 'ALS: R ≈ UVᵀ.'], keywords: ['transformer', 'estimator', 'pipeline', 'CrossValidator'], formula: 'fits = k·|grid| + 1' }
    }
  });
})();
