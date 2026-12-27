/* VisualCS content — collaborative filtering: the user–item rating matrix, cosine versus Pearson similarity over co-rated items, user-based prediction from mean-centred neighbour ratings, item-based prediction with adjusted cosine, sparsity, popularity bias and cold start (sections A–M). Simulation: js/viz/collaborative-filtering.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('collaborative-filtering', {
    tagline: 'Recommend what <b>similar people liked</b>, with no need to know what the items are. U6 loved Star Drift and disliked two romances. The two users whose taste correlates best with U6 (Pearson 0.82) both loved Moon Heist. Mean-centred, their ratings predict <b>3.97</b> for U6, against <b>1.0</b> for Deep Reef. Item-based filtering reaches the same ranking by comparing films instead of people.',
    A: {
      what: '<p><b>Setting.</b> A rating matrix R has users as rows and items as columns. Most entries are <b>missing</b>, and real matrices are over 99 % empty. The task is to predict the missing entries and recommend each user’s highest predictions. <b>Collaborative filtering (CF)</b> uses only the pattern of ratings, not item content.</p><p><b>Similarity</b> is computed only over items both users rated:</p><ul><li><b>Cosine</b> treats rating vectors as directions. With all-positive 1–5 ratings, though, everyone looks fairly similar. U1 and U3 have opposite tastes, yet their cosine is 0.52.</li><li><b>Pearson correlation</b> subtracts each user’s mean first, so it compares <i>deviations</i>: “likes it more than usual”. U1 and U3 score <b>−0.97</b>, correctly opposite.</li></ul><p><b>User-based CF</b>: to predict r(u, i), take the k most similar users who rated i and combine their mean-centred ratings:</p><div class="formula">r̂(u, i) = r̄ᵤ + Σᵥ sim(u, v)·(r(v, i) − r̄ᵥ) / Σᵥ |sim(u, v)|</div><p>For U6 (mean 2.67), the neighbours are U2 (0.824, mean 3.2, rated Moon Heist 5) and U1 (0.821, mean 3.2, rated it 4). The prediction is 2.67 + (0.824·1.8 + 0.821·0.8)/1.645 = <b>3.97</b>. For Deep Reef they gave 1 and 2, which predicts below 1 and is clipped to 1.0.</p><p><b>Item-based CF</b> instead finds items similar to i and averages the user’s own ratings of them. Item similarity uses <b>adjusted cosine</b>, which subtracts each user’s mean. Moon Heist is most like Star Drift (0.735), which U6 rated 5. Item similarities are more stable than user similarities and can be precomputed, which is why large shops adopted item-to-item CF.</p><p><b>Problems:</b></p><ul><li><b>Sparsity</b>: few co-rated items make similarities noisy. Shrink them, or require a minimum overlap.</li><li><b>Cold start</b>: a new user or item has no ratings. Fall back to popularity or content features.</li><li><b>Popularity bias</b>: popular items dominate the neighbourhoods.</li><li><b>Scale</b>: finding all pairs is O(n²); approximate nearest-neighbour search helps.</li></ul><p><b>Matrix factorisation</b> (the next topic) addresses sparsity by learning hidden taste factors.</p>',
      why: 'Recommendations drive a large share of what people watch, buy and read online, and collaborative filtering is the original, still widely used, way to personalise them from behaviour alone.',
      problem: 'Predict how much a user will like items they have not rated, using other users’ ratings.',
      where: 'Streaming “because you watched”, shop “customers who bought this also bought”, music playlists, news feeds, learning-content and job suggestions.',
      happens: 'Build the rating matrix → compute similarities (Pearson for users, adjusted cosine for items) → choose top-k neighbours → predict with mean-centred weighted average → recommend highest predictions → evaluate on held-out ratings.',
      model: '<b>Asking friends with your taste:</b> you would not trust a film tip from someone who loves everything. You ask the friends whose likes and dislikes track yours, and you note whether they rated it <i>above their own usual</i>. That is Pearson-weighted, mean-centred user-based CF.',
      outcomes: ['Represent ratings as a sparse user–item matrix.', 'Compute cosine and Pearson similarity over co-rated items and explain the difference.', 'Predict a rating with user-based CF.', 'Predict with item-based CF and adjusted cosine.', 'Explain sparsity, cold start and popularity bias.', 'Compare user- and item-based approaches.']
    },
    B: {
      title: 'The film club spreadsheet',
      story: 'A community film club kept a spreadsheet of members’ ratings and wanted to suggest the next screening to each member. A volunteer first matched people by raw cosine similarity and found that everyone was “90 % similar” to everyone else, because all ratings were positive numbers. Switching to correlation of each person’s ratings around their own average separated the thriller fans from the romance fans at once. The suggestions — a heist film for one group, a romance for the other — matched what members said they wanted.',
      life: [['👥', 'Friends with similar taste', 'User-based.'], ['🛒', '“Bought this, also bought”', 'Item-based.'], ['📚', 'Library “readers also borrowed”', 'Co-occurrence.'], ['🎵', 'Playlist radio from a song', 'Item neighbours.'], ['🆕', 'New member with no ratings', 'Cold start.']],
      tech: [['Item-to-item CF in online shops', 'Precomputed item similarity', ''], ['Surprise / LensKit libraries', 'k-NN baselines', ''], ['Approximate nearest neighbours (FAISS)', 'Fast similarity search', ''], ['Implicit feedback (clicks, plays)', 'Binary signals', '']],
      map: [['Friend with your taste', 'Neighbour', ''], ['Their usual mood', 'User mean', ''], ['Above their usual', 'Mean-centred rating', ''], ['Trust in a friend', 'Similarity weight', '']],
      reality: 'Most real systems learn from implicit feedback — clicks, plays, purchases — rather than star ratings, which changes the maths but not the idea.'
    },
    C: {
      intro: 'Similar users, similar items.',
      math: `<div class="formula">cos(a, b) = Σ aₖbₖ / (‖a‖‖b‖) · pearson(a, b) = Σ (aₖ − ā)(bₖ − b̄) / √(Σ(aₖ − ā)² Σ(bₖ − b̄)²) over co-rated k</div>
        <div class="formula">user-based: r̂(u, i) = r̄ᵤ + Σᵥ s(u, v)(r(v, i) − r̄ᵥ) / Σᵥ |s(u, v)|</div>
        <div class="formula">item-based: r̂(u, i) = Σⱼ s(i, j) r(u, j) / Σⱼ |s(i, j)| · adjusted cosine subtracts each user’s mean</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Two neighbourhoods', desc: 'Compare rows (users) or columns (items).',
        nodes: [['r', 10, 80, 180, 60, 'Rating matrix', 'users × items, sparse', 'slate'], ['us', 260, 10, 220, 60, 'User similarity', 'Pearson on rows', 'blue'], ['is', 260, 150, 220, 60, 'Item similarity', 'adjusted cosine on columns', 'green'], ['un', 550, 10, 220, 60, 'Top-k users', 'who rated i', 'blue'], ['in', 550, 150, 220, 60, 'Top-k items', 'u has rated', 'green'], ['p', 850, 80, 240, 60, 'Prediction r̂(u, i)', 'rank, recommend', 'amber']],
        edges: [['r', 'us', ''], ['r', 'is', ''], ['us', 'un', ''], ['is', 'in', ''], ['un', 'p', 'mean-centred'], ['in', 'p', 'weighted']]
      },
      legend: [['blue', 'User-based'], ['green', 'Item-based'], ['amber', 'Output']]
    },
    D: {
      intro: 'Explore a 6-user × 6-film rating matrix with its gaps. Compare cosine and Pearson similarity for every pair of users, and see why cosine calls opposite tastes similar. Pick a target user and watch the nearest neighbours’ mean-centred ratings combine into predictions for each unseen film. Then repeat with item-based neighbours. The sliders choose the target user and the neighbourhood size k.',
      whatif: 'Set k = 5 for U6. Negative-similarity users are excluded — why might including them with negative weight help or hurt?',
      reality: 'With millions of users, neighbourhoods are found with approximate nearest-neighbour indexes rather than exhaustive comparison.'
    },
    E: [
      ['Matrix', 'Users × items, gaps.', 'Data.', '6 × 6, 8 gaps', 'Ratings', 'Sparse R', 'Similarity.'],
      ['Similarity', 'Cosine vs Pearson.', 'Find neighbours.', 'U1–U3: 0.52 vs −0.97', 'Rows', 'Similarities', 'Neighbours.'],
      ['Neighbours', 'Top-k who rated i.', 'Relevant voices.', 'U2 0.824, U1 0.821', 'Similarities', 'k users', 'Predict.'],
      ['Predict (user)', 'Mean-centred weighted sum.', 'Estimate.', 'Moon Heist 3.97', 'Neighbours', 'r̂', 'Items.'],
      ['Predict (item)', 'Similar items u rated.', 'Stable alternative.', 'Deep Reef 1.39', 'Item sims', 'r̂', 'Rank.'],
      ['Recommend', 'Rank unseen items.', 'Top-N list.', 'Moon Heist, Night Shift', 'r̂', 'List', 'Factorise.']
    ],
    F: [
      { term: 'Collaborative filtering', alias: ['collaborative filtering', 'cf', 'recommender', 'recommender system'], def: 'Predict preferences from other users’ behaviour.', purpose: 'Personalise without item content.', how: 'Neighbours or latent factors.', example: 'Moon Heist for U6.', related: 'Matrix factorisation', deep: '<p>Content-based filtering uses item features instead; hybrids combine both.</p>' },
      { term: 'Rating matrix', alias: ['rating matrix', 'user-item matrix', 'utility matrix', 'sparsity'], def: 'Users × items, mostly missing.', purpose: 'Input to CF.', how: 'Store sparse.', example: '8 of 36 missing.', related: 'Cold start', deep: '<p>Real density is often below 1 %.</p>' },
      { term: 'Pearson similarity', alias: ['pearson', 'pearson correlation', 'mean-centred'], def: 'Correlation of co-rated deviations.', purpose: 'Taste agreement.', how: 'Subtract each mean.', example: 'U1–U3 = −0.97.', related: 'Cosine similarity', deep: '<p>Shrink by overlap size to avoid noisy high values.</p>' },
      { term: 'Cosine similarity', alias: ['cosine', 'cosine similarity', 'adjusted cosine'], def: 'Angle between rating vectors.', purpose: 'Similarity.', how: 'Dot product / norms.', example: 'U1–U3 = 0.52 (misleading).', related: 'Pearson similarity', deep: '<p>Adjusted cosine subtracts user means for item–item similarity.</p>' },
      { term: 'User-based CF', alias: ['user-based', 'user based collaborative filtering', 'neighbourhood'], def: 'Predict from similar users.', purpose: 'Personal tips.', how: 'Top-k, mean-centred.', example: '3.97.', related: 'Item-based CF', deep: '<p>User neighbourhoods change as users rate more.</p>' },
      { term: 'Item-based CF', alias: ['item-based', 'item to item', 'item-item'], def: 'Predict from items similar to the target.', purpose: 'Stable, precomputable.', how: 'Similar items u rated.', example: 'Moon Heist ~ Star Drift.', related: 'User-based CF', deep: '<p>Scales well when items ≪ users.</p>' },
      { term: 'Cold start', alias: ['cold start', 'new user', 'new item'], def: 'No ratings for a new user/item.', purpose: 'Known CF weakness.', how: 'Popularity, content, onboarding questions.', example: 'New member.', related: 'Rating matrix', deep: '<p>Hybrid models use item features to bootstrap.</p>' }
    ],
    G: function () {
      const R = VCS.rec, M = R.M, u = 5, sims = M.map(r => R.pearson(M[u], r)), preds = [1, 4, 5].map(i => [i, R.predictUser(M, u, i, 2)]), ib = [1, 4, 5].map(i => [i, R.predictItem(M, u, i, 2)]), p = preds[0][1];
      return {
        intro: 'Target U6 (rated Star Drift 5, Love in Lisbon 2, Paper Hearts 1; mean 2.67). Predict Moon Heist, Deep Reef and Night Shift with k = 2.',
        steps: [
          ['Pearson with U6', `<div class="calc">${R.USERS.map((n, v) => `${n} ${sims[v].toFixed(3)}`).join(' · ')}</div>`],
          ['Why not cosine', `<div class="calc">U1 vs U3: cosine ${R.cosine(M[0], M[2]).toFixed(3)}, Pearson ${R.pearson(M[0], M[2]).toFixed(3)}</div>`],
          ['Moon Heist', `<div class="calc">2.667 + (${p.nb.map(x => `${x.s.toFixed(3)}·(${x.r} − ${x.m.toFixed(1)})`).join(' + ')}) / ${p.den.toFixed(3)} = <span class="hl">${p.pred.toFixed(3)}</span></div>`],
          ['All three (user-based)', `<div class="calc">${preds.map(([i, q]) => `${R.ITEMS[i]} ${q.pred.toFixed(2)}`).join(' · ')}</div>`],
          ['Item-based', `<div class="calc">${ib.map(([i, q]) => `${R.ITEMS[i]} ${q.pred.toFixed(2)} (from ${q.nb.map(x => R.ITEMS[x.j] + ' ' + x.s.toFixed(2)).join(', ')})`).join('<br>')}</div>`]
        ],
        result: '<p>Both methods rank Moon Heist and Night Shift well above Deep Reef for U6.</p>',
        interpret: 'With only two neighbours and a few co-rated films the numbers are rough; real systems use larger k, shrinkage and many more ratings.',
        tryit: ['Neighbours with sims 0.9 and 0.6 rated an item 1.0 and −0.5 above their means; user mean 3. Prediction?', '<div class="calc">3 + (0.9 − 0.3)/1.5 = <span class="hl">3.4</span></div>'],
        verify: { sims: sims.map(v => +v.toFixed(4)), cos13: +R.cosine(M[0], M[2]).toFixed(4), p13: +R.pearson(M[0], M[2]).toFixed(4), ub: preds.map(([, q]) => +q.pred.toFixed(4)), ib: ib.map(([, q]) => +q.pred.toFixed(4)) }
      };
    },
    H: {
      tables: [
        { title: 'User-based vs item-based', head: ['Aspect', 'User-based', 'Item-based'], rows: [['Similarity of', 'Users (rows)', 'Items (columns)'], ['Stability', 'Changes as users rate', 'Stable, precompute'], ['Scale', 'Many users: costly', 'Items ≪ users: cheap'], ['Explanation', '“People like you…”', '“Because you liked X”']] },
        { title: 'U6 predictions (k = 2)', head: ['Film', 'User-based', 'Item-based'], rows: [['Moon Heist', '3.97', '5.00'], ['Deep Reef', '1.00', '1.39'], ['Night Shift', '3.97', '5.00']] },
        { title: 'Similarity measures', head: ['Measure', 'Centres?', 'U1 vs U3'], rows: [['Cosine', 'No', '0.52'], ['Pearson', 'Yes (each user)', '−0.97'], ['Adjusted cosine (items)', 'Yes (each user)', '—']] }
      ],
      choose: { options: ['User-based CF', 'Item-based CF', 'Popularity', 'Content-based'], questions: [['Millions of users, thousands of products, fast pages', [0, 3, 1, 0], [0, 1, 0, 0], 'Precomputed item sims.'], ['Brand-new user, no history', [0, 0, 3, 1], [0, 0, 1, 0], 'Cold start.'], ['New item with a rich description, no ratings', [0, 0, 0, 3], [0, 0, 0, 1], 'Features.'], ['Small community, rich overlap', [3, 2, 0, 0], [1, 0, 0, 0], 'Neighbours meaningful.']] }
    },
    I: {
      adv: [['No item content needed', 'Works for anything.'], ['Explainable', '“Because you liked…”'], ['Simple', 'Few parameters.'], ['Serendipity', 'Finds cross-genre picks.']],
      dis: [['Sparsity', 'Noisy similarities.'], ['Cold start', 'No data, no tips.'], ['Popularity bias', 'Rich get richer.']],
      lim: [['O(n²) similarities', 'Needs indexing.'], ['Explicit ratings rare', 'Implicit data differs.'], ['Shilling attacks', 'Fake profiles.']],
      apps: [['E-commerce', ''], ['Streaming', ''], ['News', ''], ['Learning platforms', '']]
    },
    J: {
      defs: [['Collaborative filtering', `Recommends using ${kw('other users’ ratings')}, not item content.`], ['Pearson similarity', `Correlation of ${kw('mean-centred')} co-ratings.`], ['Cold start', `No ${kw('history')} for a new user or item.`]],
      two: [['Why prefer Pearson to cosine for users?', '<p>Removes rating-scale bias.</p>'], ['Why is item-based CF popular in shops?', '<p>Stable, precomputable.</p>'], ['How to handle cold start?', '<p>Popularity, content, onboarding.</p>']],
      five: [['Compute a user-based CF prediction.', '<p>Similarities, neighbours, formula.</p>'], ['Compare user- and item-based CF.', '<p>Table.</p>']],
      ten: [['Explain neighbourhood collaborative filtering with similarity measures, prediction formulas, a worked example and limitations.', '<p>Full answer.</p>']],
      numerical: [['Pearson of (5, 3, 1) and (4, 3, 2)?', '<div class="calc"><span class="hl">1</span></div>'], ['Mean of ratings 5, 2, 1?', '<div class="calc"><span class="hl">2.67</span></div>'], ['Density of a 6 × 6 matrix with 27 ratings?', '<div class="calc"><span class="hl">75 %</span></div>']],
      marks: '<ul class="mb-0"><li>Similarity: 3.</li><li>Prediction: 4.</li><li>Issues: 3.</li></ul>',
      keywords: ['collaborative filtering', 'rating matrix', 'sparsity', 'cosine', 'Pearson', 'mean-centring', 'neighbourhood', 'top-k', 'user-based', 'item-based', 'adjusted cosine', 'cold start', 'popularity bias', 'implicit feedback', 'recommendation']
    },
    K: [
      { t: 'mcq', q: 'Why can cosine similarity on raw 1–5 ratings mislead?', o: ['All vectors are positive, so even opposite tastes look similar', 'It ignores co-rated items', 'It is not symmetric', 'It requires dense data'], a: 0, why: 'No centring.', no: [null, 'Computed on co-rated.', 'It is symmetric.', 'Works on sparse.'] },
      { t: 'num', q: 'User mean 3; one neighbour (sim 1) rated the item 2 above their own mean. Prediction?', a: 5, tol: 0.001, why: '3 + 2.' },
      { t: 'tf', q: 'True or false: collaborative filtering needs a description of each item’s content.', a: false, why: 'Only ratings.' },
      { t: 'tf', q: 'True or false: item-based similarities can usually be precomputed offline.', a: true, why: 'They change slowly.' },
      { t: 'fill', q: 'A new user with no ratings causes the ____ start problem.', a: ['cold'], why: 'Cold start.' },
      { t: 'num', q: 'Pearson similarity of ratings (1, 2, 3) and (3, 2, 1)?', a: -1, tol: 0.001, why: 'Perfectly opposite.' },
      { t: 'mcq', q: 'User-based CF combines neighbours’ ratings after…', o: ['subtracting each neighbour’s mean', 'sorting them', 'multiplying by item popularity', 'rounding'], a: 0, why: 'Mean-centring.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'match', q: 'Match the term.', o: [['Pearson', 'Mean-centred correlation'], ['Adjusted cosine', 'Item similarity minus user means'], ['Cold start', 'No history'], ['Sparsity', 'Most entries missing']], why: 'Terms.' },
      { t: 'scn', q: 'Two users share only one co-rated film and get Pearson 1.0. What is the issue?', o: ['Similarity from tiny overlap is unreliable; shrink or require more overlap', 'Pearson cannot be 1', 'They must be identical users', 'Nothing'], a: 0, why: 'Significance weighting.', no: [null, 'It can.', 'No.', 'It is a real problem.'] },
      { t: 'order', q: 'Order user-based prediction.', o: ['Compute similarity to all users', 'Keep users who rated the item', 'Pick the top-k most similar', 'Average their mean-centred ratings, weighted', 'Add the target user’s mean'], why: 'Procedure.' }
    ],
    L: { scenario: 'Explain how collaborative filtering recommends items.', model: '<p>“Collaborative filtering predicts missing entries of a sparse user–item rating matrix from other users’ behaviour. Similarity is computed over co-rated items; cosine on raw ratings makes everyone look similar, so Pearson correlation subtracts each user’s mean — U1 and U3 go from 0.52 cosine to −0.97 Pearson. User-based CF takes the top-k similar users who rated the item and adds their weighted, mean-centred ratings to the target’s mean: for U6 (mean 2.67) the neighbours U2 and U1 give Moon Heist 3.97 and Deep Reef 1.0. Item-based CF compares items with adjusted cosine and averages the user’s own ratings of similar items; it is stable and precomputable. Weaknesses are sparsity, cold start and popularity bias, which matrix factorisation and hybrid models address.”</p>', checklist: ['Rating matrix', 'Co-rated similarity', 'Cosine vs Pearson', 'User-based formula', 'Worked prediction', 'Item-based', 'Cold start', 'Sparsity'] },
    M: {
      myths: [['Recommenders need to understand the items.', 'CF uses only behaviour.', ''], ['Cosine on ratings is fine.', 'Centre first.', ''], ['More neighbours is always better.', 'Weak neighbours add noise.', ''], ['CF works for brand-new users.', 'Cold start.', ''], ['High similarity from one shared item is meaningful.', 'Needs overlap.', '']],
      sheet: { def: 'Predict ratings from similar users or items.', flow: 'matrix → similarity → top-k → mean-centred weighted sum → rank', points: ['Pearson for users.', 'Adjusted cosine for items.', 'r̂ = r̄ᵤ + Σ s·(r − r̄ᵥ)/Σ|s|.', 'Item-based: precompute.', 'Cold start → popularity/content.', 'Shrink small overlaps.'], keywords: ['Pearson', 'neighbours', 'item-based', 'cold start'], formula: 'r̂ = r̄ᵤ + Σ s(r − r̄ᵥ)/Σ|s|' }
    }
  });
})();
