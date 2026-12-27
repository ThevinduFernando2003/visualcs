/* VisualCS content — matrix factorisation for recommendation: baselines with global mean and user/item biases, latent-factor models R ≈ PQᵀ trained by stochastic gradient descent and alternating least squares with regularisation, overfitting versus factor count, held-out RMSE, ranking metrics (precision@k, recall@k, NDCG) and folding in a cold-start user (sections A–M). Simulation: js/viz/matrix-factorisation-recsys.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('matrix-factorisation-recsys', {
    tagline: 'Give every user and every item a short vector of hidden “taste factors”, and predict a rating as <b>μ + bᵤ + bᵢ + pᵤ·qᵢ</b>. On 1 808 ratings from 120 users × 60 items the error on held-out ratings falls from <b>0.91</b> (global mean) to <b>0.77</b> (biases) to <b>0.60</b> (5 factors). Remove regularisation and 10 factors memorise the training set (train 0.11, test 0.72). The top-2 ranking improves too: NDCG <b>0.91</b>, against 0.54 for random.',
    A: {
      what: '<p><b>Idea.</b> Approximate the sparse rating matrix R (m users × n items) by the product of two thin matrices: <b>R ≈ P Qᵀ</b>, where P is m × k and Q is n × k with k ≪ m, n. Row pᵤ is a user’s taste vector and qᵢ an item’s profile. Their dot product scores the match. The factors are <b>learned</b>, but they often align with things like “action vs romance” or “mainstream vs niche”.</p><p><b>Model with biases</b> (because some users rate high and some items are loved by everyone):</p><div class="formula">r̂(u, i) = μ + bᵤ + bᵢ + pᵤ · qᵢ</div><p><b>Training</b> minimises squared error on the <i>observed</i> ratings plus an L2 penalty:</p><div class="formula">min Σ₍ᵤ,ᵢ₎∈obs (r − r̂)² + λ(‖pᵤ‖² + ‖qᵢ‖² + bᵤ² + bᵢ²)</div><ul><li><b>SGD</b>: for each rating compute e = r − r̂, then update bᵤ += η(e − λbᵤ), pᵤ += η(e·qᵢ − λpᵤ), qᵢ += η(e·pᵤ − λqᵢ). It is simple and handles huge data in streams.</li><li><b>ALS</b>: fix Q and each pᵤ becomes a small ridge-regression problem (pᵤ = (QᵤᵀQᵤ + λI)⁻¹Qᵤᵀrᵤ). Then fix P and solve for Q, and alternate. Each step is exactly solvable and parallel, and it suits implicit feedback (Spark MLlib uses ALS). Here ALS takes test RMSE from 0.93 to 0.64 in 10 sweeps.</li></ul><p><b>Results on held-out ratings</b> (120 users, 60 items, 25 % observed, 344 test ratings):</p><ul><li>Global mean 3.44: RMSE 0.914.</li><li>Item popularity: 0.818.</li><li>Biases only: 0.767.</li><li>Matrix factorisation with k = 5, λ = 0.1: <b>0.603</b>.</li><li>k = 10 with λ = 0 fits the training data almost perfectly (0.109) but tests at 0.717. This is <b>overfitting</b>, so k and λ are chosen by validation.</li></ul><p><b>Ranking</b> matters more than RMSE in practice. For each user, rank their held-out items and check where the liked ones (≥ 4 stars) land:</p><ul><li><b>Precision@k</b> = hits in the top k ÷ k.</li><li><b>Recall@k</b> = hits ÷ number of relevant items.</li><li><b>NDCG@k</b> rewards hits near the top with a log discount.</li><li>At k = 2: MF reaches precision 0.78 and NDCG 0.91, biases 0.66 and 0.77, random 0.50 and 0.54.</li></ul><p><b>Cold start.</b> A new user who rates three films can be <b>folded in</b>: solve one ridge regression for pᵤ against the fixed item factors, with no retraining.</p>',
      why: 'Latent-factor models handle sparsity far better than neighbourhoods, gave the biggest single gains in the famous public recommendation challenges, and remain the backbone (with neural extensions) of large production recommenders.',
      problem: 'Predict missing ratings and rank items for each user from a very sparse matrix, without overfitting.',
      where: 'Streaming and shop recommendations, Spark MLlib ALS, implicit-feedback models for clicks and plays, embeddings in two-tower neural recommenders.',
      happens: 'Split ratings into train/test → fit baselines (μ, bᵤ, bᵢ) → fit MF by SGD or ALS with λ → watch train/test RMSE per epoch → choose k, λ → evaluate ranking (precision, recall, NDCG) → fold in new users.',
      model: '<b>Describing taste with a few dials:</b> instead of remembering every rating, describe each person by how much they like action, romance and slow pacing, and each film by how much of each it has. A film suits a person when their dials point the same way.',
      outcomes: ['Write the biased MF model and its regularised loss.', 'Derive and apply the SGD updates.', 'Explain ALS as alternating ridge regressions.', 'Compare baselines and MF with held-out RMSE.', 'Detect overfitting from train/test curves and tune k, λ.', 'Compute precision@k, recall@k and NDCG@k, and fold in a new user.']
    },
    B: {
      title: 'Three numbers per viewer',
      story: 'A small streaming service had a neighbourhood recommender that struggled because most viewers had rated only a handful of titles. An engineer replaced it with a five-factor model trained on the same ratings. Held-out error fell by a fifth, and the top-two suggestions for each viewer contained a title they later rated 4 or 5 stars far more often. A first version with twenty factors and no regularisation had looked brilliant on training data and worse than the old system on new ratings — the validation curves caught it before launch.',
      life: [['🎛️', 'Taste described by a few dials', 'Factors.'], ['🍷', 'Wine notes: fruity, oaky, dry', 'Item profile.'], ['🧭', 'Pointing the same way', 'Dot product.'], ['🎓', 'Rote learning vs understanding', 'Overfitting.'], ['🆕', 'New member fills a quick quiz', 'Fold-in.']],
      tech: [['Spark MLlib ALS', 'Distributed factorisation', ''], ['implicit / LightFM libraries', 'Implicit feedback', ''], ['Two-tower neural models', 'Learned embeddings', ''], ['Vector search for serving', 'Top-k dot products', '']],
      map: [['Dial settings', 'Factor vector pᵤ', ''], ['Film profile', 'qᵢ', ''], ['Generous rater', 'User bias bᵤ', ''], ['Crowd favourite', 'Item bias bᵢ', '']],
      reality: 'Public recommendation competitions showed that biases plus latent factors, carefully regularised, captured most of the achievable accuracy; blends added the last few per cent.'
    },
    C: {
      intro: 'Low-rank approximation with biases.',
      math: `<div class="formula">r̂(u, i) = μ + bᵤ + bᵢ + Σ_f p_{u f} q_{i f} · loss = Σ_obs (r − r̂)² + λ(‖P‖² + ‖Q‖² + ‖b‖²)</div>
        <div class="formula">SGD: e = r − r̂; pᵤ ← pᵤ + η(e qᵢ − λ pᵤ); qᵢ ← qᵢ + η(e pᵤ − λ qᵢ) · ALS: pᵤ = (QᵤᵀQᵤ + λnᵤI)⁻¹ Qᵤᵀ(rᵤ − μ)</div>
        <div class="formula">P@k = hits/k · R@k = hits/|rel| · NDCG@k = Σ_{hit at p} 1/log₂(p + 1) ÷ ideal</div>`,
      diagram: {
        w: 1100, h: 220, title: 'From ratings to rankings', desc: 'Fit, validate, rank.',
        nodes: [['r', 10, 80, 160, 60, 'Ratings', 'train / test', 'slate'], ['b', 230, 10, 190, 60, 'Baseline', 'μ + bᵤ + bᵢ', 'blue'], ['mf', 230, 150, 190, 60, 'Factors P, Q', 'k dims', 'green'], ['opt', 480, 80, 190, 60, 'SGD / ALS', 'minimise + λ', 'amber'], ['v', 730, 10, 170, 60, 'Validate', 'test RMSE', 'purple'], ['rk', 730, 150, 170, 60, 'Rank', 'P@k, NDCG', 'red'], ['cs', 950, 80, 140, 60, 'Fold-in', 'new user', 'slate']],
        edges: [['r', 'b', ''], ['r', 'mf', ''], ['b', 'opt', ''], ['mf', 'opt', ''], ['opt', 'v', ''], ['opt', 'rk', ''], ['rk', 'cs', '']]
      },
      legend: [['blue', 'Biases'], ['green', 'Latent factors'], ['amber', 'Training'], ['purple', 'Accuracy'], ['red', 'Ranking']]
    },
    D: {
      intro: 'Train a matrix factorisation model on 1 808 ratings and watch training and test RMSE fall epoch by epoch, beside the global-mean and bias baselines. Turn regularisation off and add factors to see overfitting open a gap between the curves. Heat maps show the learned user and item factors, and ALS sweeps run alongside SGD. Then rank each user’s held-out items and compare precision and NDCG with a random ranking, and fold in a brand-new user without retraining. The sliders set the number of factors k and the regularisation λ.',
      whatif: 'Set k = 10 and λ = 0. At which epoch does the test error start rising, and what would early stopping do?',
      reality: 'Production systems often optimise ranking losses on implicit feedback (clicks) rather than rating RMSE, but the factor model is the same.'
    },
    E: [
      ['Baselines', 'μ, then + bᵤ + bᵢ.', 'Floor to beat.', '0.914 → 0.767', 'Ratings', 'Biases', 'Factors.'],
      ['Model', 'r̂ = μ + bᵤ + bᵢ + pᵤ·qᵢ.', 'Low rank.', 'k = 5', 'k', 'P, Q', 'Train.'],
      ['SGD', 'Per-rating updates.', 'Fit.', 'test 0.603', 'η, λ', 'Factors', 'Alternate.'],
      ['ALS / overfit', 'Ridge solves; λ = 0 overfits.', 'Generalise.', 'k = 10, λ = 0: 0.109 / 0.717', 'λ, k', 'Curves', 'Rank.'],
      ['Ranking', 'P@k, R@k, NDCG.', 'Useful lists.', 'NDCG@2 0.91 vs 0.54', 'Scores', 'Metrics', 'New users.'],
      ['Cold start', 'Fold in from a few ratings.', 'Onboard.', '3 ratings → pᵤ', 'Q fixed', 'pᵤ', 'Deploy.']
    ],
    F: [
      { term: 'Matrix factorisation', alias: ['matrix factorization', 'matrix factorisation', 'latent factor model', 'low-rank'], def: 'R ≈ PQᵀ with k hidden factors.', purpose: 'Predict missing ratings.', how: 'Minimise error on observed entries.', example: 'k = 5: RMSE 0.603.', related: 'SVD', deep: '<p>Unlike plain SVD it ignores missing entries instead of treating them as zero.</p>' },
      { term: 'Biases', alias: ['bias', 'user bias', 'item bias', 'baseline predictor'], def: 'μ + bᵤ + bᵢ.', purpose: 'Capture generous raters and popular items.', how: 'Regularised averages.', example: 'RMSE 0.767.', related: 'Matrix factorisation', deep: '<p>Often explain most of the variance alone.</p>' },
      { term: 'SGD for MF', alias: ['sgd', 'stochastic gradient descent', 'funk svd'], def: 'Update factors rating by rating.', purpose: 'Scalable training.', how: 'e = r − r̂; step along gradient.', example: 'η = 0.03, λ = 0.1.', related: 'ALS', deep: '<p>Shuffle each epoch; learning rate matters.</p>' },
      { term: 'ALS', alias: ['als', 'alternating least squares'], def: 'Alternately solve ridge regressions for P and Q.', purpose: 'Parallel, implicit data.', how: 'Closed-form per user/item.', example: '0.93 → 0.64.', related: 'SGD for MF', deep: '<p>Spark MLlib’s recommender.</p>' },
      { term: 'Regularisation λ', alias: ['regularisation', 'regularization', 'lambda', 'overfitting'], def: 'Penalty on factor size.', purpose: 'Prevent memorising.', how: 'Add λ‖·‖².', example: 'λ = 0 → test 0.717.', related: 'Validation', deep: '<p>Chosen by validation together with k.</p>' },
      { term: 'NDCG', alias: ['ndcg', 'dcg', 'discounted cumulative gain', 'precision at k', 'recall at k'], def: 'Rank metric discounting lower positions.', purpose: 'Evaluate lists.', how: 'Σ 1/log₂(p + 1) ÷ ideal.', example: '0.91 vs 0.54.', related: 'RMSE', deep: '<p>Precision@k and recall@k ignore order within the top k.</p>' },
      { term: 'Fold-in', alias: ['fold in', 'fold-in', 'cold start user'], def: 'Compute a new user’s factors from few ratings with Q fixed.', purpose: 'Instant onboarding.', how: 'One ridge regression.', example: '3 ratings.', related: 'Cold start', deep: '<p>No full retraining needed.</p>' }
    ],
    G: function () {
      const R = VCS.rec, D = R.synth(), gm = R.globalMean(D.train), B = R.baseline(D), Pp = R.popularity(D), S = R.mfSGD(D, 5, 60, 0.03, 0.1), S0 = R.mfSGD(D, 10, 60, 0.03, 0), A = R.mfALS(D, 5, 10, 0.1);
      const t = (f, d) => R.rmse(f, d), rk = [['MF', S.pred], ['biases', B.pred], ['random', R.random(9)]].map(([n, f]) => [n, R.topN(D, f, 2)]), ex = R.rankMetrics([3, 7, 1, 9, 4], new Set([7, 4, 8]), 5);
      const fi = R.foldIn(S.Q, [[0, 5], [1, 4], [2, 1]], S.mu), top = Array.from({ length: D.ni }, (_, i) => [i, S.mu + fi.reduce((s, x, f) => s + x * S.Q[i][f], 0)]).filter(([i]) => i > 2).sort((a, b) => b[1] - a[1]).slice(0, 3);
      return {
        intro: `Synthetic ratings: ${D.nu} users × ${D.ni} items, ${D.train.length + D.test.length} ratings (${((D.train.length + D.test.length) / D.nu / D.ni * 100).toFixed(0)} % dense), ${D.test.length} held out for testing.`,
        steps: [
          ['Baselines', `<div class="calc">μ = ${gm.toFixed(3)}: test RMSE ${t(() => gm, D.test).toFixed(3)} · popularity ${t(Pp.pred, D.test).toFixed(3)} · μ + bᵤ + bᵢ ${t(B.pred, D.test).toFixed(3)}</div>`],
          ['MF by SGD (k = 5, λ = 0.1)', `<div class="calc">train ${t(S.pred, D.train).toFixed(3)}, test <span class="hl">${t(S.pred, D.test).toFixed(3)}</span></div>`],
          ['Overfitting (k = 10, λ = 0)', `<div class="calc">train ${t(S0.pred, D.train).toFixed(3)}, test ${t(S0.pred, D.test).toFixed(3)}</div>`],
          ['ALS (k = 5, λ = 0.1)', `<div class="calc">test RMSE by sweep: ${A.hist.map(h => h.test.toFixed(3)).join(' → ')}</div>`],
          ['Ranking @2', `<div class="calc">${rk.map(([n, m]) => `${n}: P ${m.prec.toFixed(2)}, R ${m.rec.toFixed(2)}, NDCG ${m.ndcg.toFixed(3)}`).join(' · ')} (${rk[0][1].users} users)</div>`],
          ['Metric by hand', `<div class="calc">list 3, 7, 1, 9, 4; relevant {7, 4, 8}: P@5 = ${ex.prec}, R@5 = ${ex.rec.toFixed(3)}, NDCG@5 = (1/log₂3 + 1/log₂6)/(1 + 1/log₂3 + 1/2) = ${ex.ndcg.toFixed(3)}</div>`],
          ['Fold-in', `<div class="calc">new user rates items 0, 1, 2 as 5, 4, 1 → top picks ${top.map(([i, v]) => `item ${i} (${v.toFixed(2)})`).join(', ')}</div>`]
        ],
        result: '<p>Biases remove the easy part of the error, latent factors the next; regularisation keeps the model honest on new ratings.</p>',
        interpret: 'The right k and λ are the ones that minimise validation error, not training error.',
        tryit: ['Relevant items at positions 1 and 3 of a top-3 list; 2 relevant in total. NDCG@3?', '<div class="calc">(1 + 0.5)/(1 + 0.631) = <span class="hl">0.920</span></div>'],
        verify: { gm: +gm.toFixed(4), rg: +t(() => gm, D.test).toFixed(4), rb: +t(B.pred, D.test).toFixed(4), rm: +t(S.pred, D.test).toFixed(4), tr0: +t(S0.pred, D.train).toFixed(4), te0: +t(S0.pred, D.test).toFixed(4), als: A.hist.map(h => h.test), nd: rk.map(([, m]) => m.ndcg), ex: [ex.prec, ex.rec, ex.ndcg], n: [D.train.length, D.test.length] }
      };
    },
    H: {
      tables: [
        { title: 'Held-out RMSE (344 ratings)', head: ['Model', 'Train', 'Test'], rows: [['Global mean', '—', '0.914'], ['Item popularity', '—', '0.818'], ['μ + bᵤ + bᵢ', '—', '0.767'], ['MF k = 1, λ = 0.1', '—', '0.686'], ['MF k = 5, λ = 0.1', '0.333', '0.603'], ['MF k = 10, λ = 0', '0.109', '0.717 (overfit)'], ['ALS k = 5, 10 sweeps', '—', '0.642']] },
        { title: 'Top-2 ranking of held-out items', head: ['Model', 'Precision@2', 'Recall@2', 'NDCG@2'], rows: [['MF', '0.78', '0.77', '0.906'], ['Biases', '0.66', '0.65', '0.766'], ['Random', '0.50', '0.49', '0.542']] },
        { title: 'SGD vs ALS', head: ['Aspect', 'SGD', 'ALS'], rows: [['Update', 'Per rating', 'Per user/item solve'], ['Parallel', 'Harder', 'Easy'], ['Implicit data', 'Sampling needed', 'Natural'], ['Tuning', 'η, λ, epochs', 'λ, sweeps']] }
      ],
      choose: { options: ['Biases only', 'MF (SGD)', 'MF (ALS)', 'Item-based CF'], questions: [['Quick strong baseline, minutes to build', [3, 1, 0, 1], [1, 0, 0, 0], 'Biases.'], ['Explicit ratings, single machine, best accuracy', [0, 3, 2, 1], [0, 1, 0, 0], 'SGD.'], ['Billions of implicit clicks on a Spark cluster', [0, 1, 3, 0], [0, 0, 1, 0], 'ALS.'], ['Must explain “because you watched X”', [0, 0, 0, 3], [0, 0, 0, 1], 'Neighbours.']] }
    },
    I: {
      adv: [['Handles sparsity', 'Shares strength via factors.'], ['Accurate', 'Beats neighbourhoods.'], ['Compact', 'k numbers per user/item.'], ['Fast serving', 'Dot products.']],
      dis: [['Less explainable', 'Factors unnamed.'], ['Needs tuning', 'k, λ, η.'], ['Cold start remains', 'Needs some ratings.']],
      lim: [['Linear interactions', 'Neural models add more.'], ['RMSE ≠ user value', 'Ranking matters.'], ['Missing not at random', 'Biased observations.']],
      apps: [['Streaming', ''], ['E-commerce', ''], ['Ads', ''], ['Music', '']]
    },
    J: {
      defs: [['Matrix factorisation', `Approximate R by ${kw('P Qᵀ')} with k latent factors.`], ['Regularisation', `Penalise ${kw('large factors')} to avoid overfitting.`], ['NDCG', `Ranking metric with ${kw('logarithmic position discount')}.`]],
      two: [['Why include biases?', '<p>Generous users, popular items.</p>'], ['Why not plain SVD on R?', '<p>Missing entries are not zeros.</p>'], ['ALS advantage?', '<p>Closed-form, parallel, implicit data.</p>']],
      five: [['Derive the SGD update for biased MF.', '<p>Gradient of the loss.</p>'], ['Interpret train/test RMSE curves.', '<p>Overfitting, λ, k.</p>']],
      ten: [['Explain latent-factor recommender models: formulation, training by SGD and ALS, regularisation, evaluation by RMSE and ranking metrics, and cold start.', '<p>Full answer.</p>']],
      numerical: [['P@5 with 2 hits?', '<div class="calc"><span class="hl">0.4</span></div>'], ['Parameters for 1 000 users, 500 items, k = 10 (no biases)?', '<div class="calc"><span class="hl">15 000</span></div>'], ['r̂ with μ = 3.5, bᵤ = 0.2, bᵢ = −0.3, p·q = 0.4?', '<div class="calc"><span class="hl">3.8</span></div>']],
      marks: '<ul class="mb-0"><li>Model/loss: 3.</li><li>Training: 3.</li><li>Evaluation: 4.</li></ul>',
      keywords: ['matrix factorisation', 'latent factors', 'embedding', 'bias', 'SGD', 'ALS', 'ridge regression', 'regularisation', 'overfitting', 'RMSE', 'precision@k', 'recall@k', 'NDCG', 'fold-in', 'implicit feedback']
    },
    K: [
      { t: 'mcq', q: 'In biased MF, r̂(u, i) = …', o: ['μ + bᵤ + bᵢ + pᵤ·qᵢ', 'pᵤ + qᵢ', 'μ · bᵤ · bᵢ', 'max(pᵤ, qᵢ)'], a: 0, why: 'Biases plus dot product.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'num', q: 'μ = 3.5, bᵤ = 0.2, bᵢ = −0.3, pᵤ·qᵢ = 0.4. Predicted rating?', a: 3.8, tol: 0.001, why: 'Sum.' },
      { t: 'tf', q: 'True or false: training error that keeps falling while test error rises indicates overfitting.', a: true, why: 'Generalisation gap.' },
      { t: 'tf', q: 'True or false: matrix factorisation for recommendation fills missing ratings with zero before factorising.', a: false, why: 'Only observed entries enter the loss.' },
      { t: 'fill', q: 'Alternately solving for user factors and item factors is called alternating least ____.', a: ['squares'], why: 'ALS.' },
      { t: 'num', q: 'Top-5 list has relevant items at positions 2 and 5; 3 items are relevant overall. Recall@5?', a: 0.667, tol: 0.002, why: '2/3.' },
      { t: 'mcq', q: 'Which change most directly reduces overfitting in MF?', o: ['Increase λ', 'Increase k', 'Train for more epochs', 'Remove biases'], a: 0, why: 'Stronger penalty.', no: [null, 'More capacity.', 'Worse.', 'Hurts accuracy.'] },
      { t: 'match', q: 'Match the metric.', o: [['RMSE', 'Rating error'], ['Precision@k', 'Share of top k that are relevant'], ['Recall@k', 'Share of relevant found in top k'], ['NDCG@k', 'Position-discounted gain']], why: 'Metrics.' },
      { t: 'scn', q: 'A new user rates three films during sign-up. How do you recommend immediately without retraining?', o: ['Fold in: solve a ridge regression for their factors with item factors fixed', 'Retrain the whole model', 'Show random films', 'Copy another user’s factors'], a: 0, why: 'One small solve.', no: [null, 'Slow.', 'Wasteful.', 'Arbitrary.'] },
      { t: 'order', q: 'Order building an MF recommender.', o: ['Split ratings into train and test', 'Fit bias baseline', 'Train factors with SGD or ALS', 'Tune k and λ on validation error', 'Evaluate ranking and deploy'], why: 'Workflow.' }
    ],
    L: { scenario: 'Explain matrix factorisation for recommendation and how you evaluate it.', model: '<p>“Matrix factorisation models each user and item with k hidden factors and predicts r̂ = μ + bᵤ + bᵢ + pᵤ·qᵢ, fitted only on observed ratings by minimising squared error plus λ times the squared norms. SGD updates each rating’s factors along the error gradient; ALS alternates closed-form ridge regressions for users and items and parallelises well. On 1 808 ratings from 120 users and 60 items, held-out RMSE goes from 0.914 for the global mean to 0.767 with biases and 0.603 with five factors; ten factors without regularisation reach 0.109 on training but 0.717 on test — overfitting — so k and λ are tuned on validation data. Because users see lists, I also measure precision@k, recall@k and NDCG: at k = 2, NDCG is 0.91 against 0.54 for random. New users are folded in by one ridge regression against fixed item factors.”</p>', checklist: ['Model with biases', 'Loss + λ', 'SGD update', 'ALS', 'RMSE comparison', 'Overfitting', 'Ranking metrics', 'Fold-in'] },
    M: {
      myths: [['Lower training error means a better recommender.', 'Only held-out error counts.', ''], ['Missing ratings are dislikes.', 'Mostly unseen.', ''], ['More factors always help.', 'Overfit without λ.', ''], ['RMSE is all that matters.', 'Users see rankings.', ''], ['Factors have fixed meanings.', 'Learned, rotatable.', '']],
      sheet: { def: 'R ≈ μ + b + PQᵀ on observed entries.', flow: 'split → biases → SGD/ALS → tune k, λ → rank metrics → fold-in', points: ['r̂ = μ + bᵤ + bᵢ + pᵤ·qᵢ.', 'Loss + λ‖·‖².', 'SGD: e·q − λp.', 'ALS: ridge solves.', 'Watch train vs test.', 'P@k, R@k, NDCG.'], keywords: ['factors', 'biases', 'ALS', 'NDCG'], formula: 'r̂ = μ + bᵤ + bᵢ + pᵤ·qᵢ' }
    }
  });
})();
