/* VisualCS content — fuzzy c-means clustering: soft membership matrix with columns summing to 1, the objective J_m, the cluster-centre formula v_j = Σ u^m x / Σ u^m worked by hand, the membership update from distance ratios, the fuzzifier m, convergence, and comparison with k-means (sections A–M). Simulation: js/viz/fuzzy-c-means.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('fuzzy-c-means', {
    tagline: '<b>Fuzzy c-means (FCM)</b> lets each point belong to every cluster with a degree u<sub>ij</sub>, and each point’s degrees sum to 1. It alternates two steps until the memberships stop changing: <b>centres</b> become membership-weighted means, v<sub>j</sub> = Σ u<sub>ij</sub><sup>m</sup> x<sub>i</sub> / Σ u<sub>ij</sub><sup>m</sup>, and <b>memberships</b> come from relative distances, u<sub>ij</sub> = 1 / Σ<sub>k</sub> (d<sub>ij</sub>/d<sub>ik</sub>)<sup>2/(m−1)</sup>. The fuzzifier m &gt; 1 controls how soft the result is.',
    A: {
      what: '<p><b>Setting.</b> Data x₁…x<sub>n</sub> are to be split into c clusters. FCM keeps a <b>membership matrix</b> U (c × n) with u<sub>ij</sub> ∈ [0, 1], where each point’s memberships sum to 1 (Σ<sub>j</sub> u<sub>ij</sub> = 1). It also keeps the <b>centres</b> v₁…v<sub>c</sub>.</p><p><b>The objective</b> to minimise is J<sub>m</sub> = Σ<sub>j</sub> Σ<sub>i</sub> u<sub>ij</sub><sup>m</sup> ‖x<sub>i</sub> − v<sub>j</sub>‖². The <b>fuzzifier</b> m &gt; 1, usually 2, controls softness: as m → 1 FCM becomes k-means, and as m → ∞ every membership tends to 1/c.</p><p><b>The algorithm</b> (alternating optimisation, derived with Lagrange multipliers):</p><ol><li>Initialise U randomly, or as given, with each point’s memberships summing to 1.</li><li><b>Centre update:</b> v<sub>j</sub> = Σ<sub>i</sub> u<sub>ij</sub><sup>m</sup> x<sub>i</sub> / Σ<sub>i</sub> u<sub>ij</sub><sup>m</sup>. This is a weighted mean in which the weights are the memberships raised to m.</li><li><b>Membership update:</b> u<sub>ij</sub> = 1 / Σ<sub>k=1..c</sub> (d<sub>ij</sub> / d<sub>ik</sub>)<sup>2/(m−1)</sup>, where d<sub>ij</sub> = ‖x<sub>i</sub> − v<sub>j</sub>‖. If a point sits exactly on a centre, its membership there is 1.</li><li>Stop when max |U<sup>new</sup> − U<sup>old</sup>| &lt; ε. Otherwise return to step 2.</li></ol><p><b>Worked centre</b> (the typical exam question). The points are (1, 3), (1.5, 3.2), (1.3, 2.8) and (3, 1), with m = 2 and cluster-1 memberships 0.8, 0.9, 0.7, 0.1.</p><ul><li>Weights u² = 0.64, 0.81, 0.49, 0.01, summing to 1.95.</li><li>x: (0.64·1 + 0.81·1.5 + 0.49·1.3 + 0.01·3)/1.95 = 2.522/1.95 = <b>1.2933</b>.</li><li>y: 5.894/1.95 = <b>3.0226</b>.</li></ul><p>The centre is v₁ = (1.2933, 3.0226), pulled almost entirely toward the three left points.</p><p><b>FCM vs k-means.</b> FCM gives soft assignments and a smoother objective, so it is less brittle at boundaries, and the memberships themselves are informative. It still needs c in advance, is sensitive to initialisation and outliers (memberships must sum to 1, so an outlier is forced into some cluster), and costs more per iteration.</p>',
      why: 'Real data has overlapping groups and boundary points. Fuzzy memberships express “mostly cluster A, a bit B”, which is useful in image segmentation, customer segments and pattern recognition.',
      problem: 'Partition data into c clusters while allowing partial, graded membership, and find the cluster centres.',
      where: 'MRI tissue segmentation, colour quantisation, customer segmentation, pattern recognition, fuzzy rule generation from data.',
      happens: 'Initialise U → weighted-mean centres → distance-ratio memberships → repeat until U stabilises → (optionally) harden by max membership.',
      model: '<b>Gravity with shared loyalty:</b> each point splits a total vote of 1 among the centres, giving more to closer ones; each centre moves to the vote-weighted average of the points. Squaring the votes (m = 2) means half-hearted votes count much less.',
      outcomes: ['State the FCM objective and constraint.', 'Compute a cluster centre from a membership matrix.', 'Update memberships from distances.', 'Explain the role of m.', 'Run iterations to convergence.', 'Compare FCM with k-means.']
    },
    B: {
      title: 'Segmenting a brain scan',
      story: 'A pixel on the boundary between grey and white matter is genuinely both. When an imaging team ran k-means, it forced each boundary pixel to one side, which produced jagged edges and biased volume estimates. Fuzzy c-means gave such pixels memberships like 0.55 and 0.45, and the team computed tissue volumes as sums of memberships rather than pixel counts. On a four-point toy version used in training, the first centre update from memberships (0.8, 0.9, 0.7, 0.1) landed at (1.29, 3.02), and three iterations later the centres sat on the two natural groups.',
      life: [['🗳️', 'Split vote', 'Memberships sum to 1.'], ['🧲', 'Magnets pulling', 'Weighted centres.'], ['🎨', 'Colour blending', 'Boundary pixels.'], ['🏙️', 'Suburb between two cities', 'Belongs to both.'], ['🧪', 'Mixed solution', 'Partial composition.']],
      tech: [['scikit-fuzzy cmeans', 'Python', ''], ['MRI segmentation', 'FCM variants', ''], ['Colour quantisation', 'Soft palettes', ''], ['Rule extraction', 'Cluster → fuzzy rules', '']],
      map: [['Vote share', 'u_ij', ''], ['Vote power', 'u^m', ''], ['Magnet position', 'v_j', ''], ['Votes settle', 'Convergence', '']],
      reality: 'Possibilistic and kernel FCM variants relax the sum-to-one constraint or use kernels to handle outliers and non-spherical clusters.'
    },
    C: {
      intro: 'Objective, centre update, membership update.',
      math: `<div class="formula">J_m = Σ_j Σ_i u_ij^m ‖x_i − v_j‖² · Σ_j u_ij = 1</div>
        <div class="formula">v_j = Σ_i u_ij^m x_i / Σ_i u_ij^m</div>
        <div class="formula">u_ij = 1 / Σ_k (d_ij / d_ik)^(2/(m−1)) · stop when max|ΔU| &lt; ε</div>`,
      diagram: {
        w: 1100, h: 240, title: 'FCM loop', desc: 'Alternating optimisation.',
        nodes: [['i', 10, 90, 180, 60, 'Initial U', 'columns sum to 1', 'slate'], ['v', 250, 20, 240, 60, 'Centres v_j', 'Σu^m x / Σu^m', 'blue'], ['d', 250, 160, 240, 60, 'Distances d_ij', '‖x_i − v_j‖', 'amber'], ['u', 560, 90, 240, 60, 'New U', '1/Σ(d_ij/d_ik)^(2/(m−1))', 'green'], ['c', 860, 90, 220, 60, 'Converged?', 'max|ΔU| < ε', 'purple']],
        edges: [['i', 'v', ''], ['v', 'd', ''], ['d', 'u', ''], ['u', 'c', ''], ['c', 'v', 'no']]
      },
      legend: [['blue', 'Centres'], ['amber', 'Distances'], ['green', 'Memberships'], ['purple', 'Stop test']]
    },
    D: {
      intro: 'Start from the given membership matrix and step through the centre calculation term by term: weights u², weighted sums, division. Then watch memberships recolour each point from its distances, iterate until convergence while J falls, and compare with a hard k-means assignment. The slider sets the fuzzifier m.',
      whatif: 'What happens to the memberships of the outlier (3, 1) as m grows toward 5?',
      reality: 'm = 2 is the conventional default; values between 1.5 and 2.5 are typical in practice.'
    },
    E: [
      ['Membership matrix', 'c × n, columns sum to 1.', 'Soft assignment.', 'u₁ = .8,.9,.7,.1', 'Data, c', 'U', 'Centres.'],
      ['Centre update', 'Weighted mean with u^m.', 'Locate clusters.', 'v₁ = (1.2933, 3.0226)', 'U, X', 'V', 'Distances.'],
      ['Distances', '‖x − v‖.', 'Closeness.', 'd(x₄, v₂) small', 'X, V', 'D', 'Memberships.'],
      ['Membership update', 'Distance ratios^(2/(m−1)).', 'Reassign softly.', 'u = 1/Σ(d_ij/d_ik)²', 'D', 'New U', 'Repeat.'],
      ['Convergence', 'max|ΔU| < ε; J falls.', 'Stop.', '3 iterations', 'U history', 'Final U, V', 'Harden.'],
      ['m and k-means', 'm→1 ⇒ k-means.', 'Softness.', 'm = 2 default', 'm', 'Behaviour', 'Apply.']
    ],
    F: [
      { term: 'Fuzzy c-means', alias: ['fuzzy c-means', 'fcm', 'c-means', 'fuzzy clustering', 'soft clustering'], def: 'Clustering where each point has graded memberships in all clusters.', purpose: 'Soft partitions.', how: 'Alternate centre and membership updates.', example: 'Pixel 0.55 grey / 0.45 white.', related: 'Membership matrix', deep: '<p>Bezdek (1981) generalised Dunn’s fuzzy ISODATA.</p>' },
      { term: 'Membership matrix', alias: ['membership matrix', 'partition matrix', 'u matrix', 'u_ij'], def: 'c × n matrix of degrees; each column sums to 1.', purpose: 'Soft assignment.', how: 'Updated from distances.', example: '[[.8,.9,.7,.1],[.2,.1,.3,.9]].', related: 'Fuzzy c-means', deep: '<p>Partition coefficient Σu²/n measures crispness.</p>' },
      { term: 'Cluster centre (FCM)', alias: ['cluster centre', 'cluster center', 'centroid', 'v_j', 'prototype'], def: 'v_j = Σ u_ij^m x_i / Σ u_ij^m.', purpose: 'Cluster prototype.', how: 'Membership-weighted mean.', example: 'v₁ = (1.2933, 3.0226).', related: 'Fuzzifier', deep: '<p>Weights u^m suppress low memberships.</p>' },
      { term: 'Fuzzifier', alias: ['fuzzifier', 'm', 'weighting exponent', 'fuzziness'], def: 'Exponent m &gt; 1 controlling softness.', purpose: 'Tune fuzziness.', how: 'Exponent in J and updates.', example: 'm = 2.', related: 'Fuzzy c-means', deep: '<p>m → 1: hard; m → ∞: all 1/c.</p>' },
      { term: 'Membership update', alias: ['membership update', 'distance ratio', 'u update'], def: 'u_ij = 1 / Σ_k (d_ij/d_ik)^(2/(m−1)).', purpose: 'Reassign softly.', how: 'Closer centre → larger u.', example: 'x₄ → cluster 2 with 0.98.', related: 'Cluster centre (FCM)', deep: '<p>Derived from Lagrange multipliers on Σ_j u_ij = 1.</p>' },
      { term: 'FCM objective', alias: ['objective function', 'j_m', 'fcm objective', 'within-cluster'], def: 'J_m = Σ Σ u^m ‖x − v‖².', purpose: 'What FCM minimises.', how: 'Decreases each iteration.', example: 'J: 0.35 → 0.20.', related: 'Fuzzy c-means', deep: '<p>Local minima possible: restart with different U.</p>' },
      { term: 'Defuzzified clustering', alias: ['hardening', 'harden', 'max membership', 'crisp assignment'], def: 'Assign each point to its highest-membership cluster.', purpose: 'Crisp labels when needed.', how: 'argmax_j u_ij.', example: 'x₄ → cluster 2.', related: 'Membership matrix', deep: '<p>Keep soft values for uncertainty estimates.</p>' }
    ],
    G: function () {
      const F = VCS.fz, tr = F.centreTrace(F.FX, F.FU0[0]), V = F.centres(F.FX, F.FU0), h = F.fcm(F.FX, F.FU0), last = h[h.length - 1];
      return {
        intro: 'Points (1, 3), (1.5, 3.2), (1.3, 2.8), (3, 1); m = 2; initial memberships cluster 1 = [0.8, 0.9, 0.7, 0.1], cluster 2 = [0.2, 0.1, 0.3, 0.9].',
        steps: [
          ['Weights', `<div class="calc">u₁² = [${tr.w.join(', ')}] · Σ = ${tr.s}</div>`],
          ['Weighted sums', `<div class="calc">Σ u² x = ${tr.num[0]} · Σ u² y = ${tr.num[1]}</div>`],
          ['Centre 1', `<div class="calc">v₁ = (${tr.num[0]}/${tr.s}, ${tr.num[1]}/${tr.s}) = (${V[0].join(', ')})</div>`],
          ['Centre 2', `<div class="calc">u₂² = [0.04, 0.01, 0.09, 0.81], Σ = 0.95 → v₂ = (${V[1].join(', ')})</div>`],
          ['Update U', `<div class="calc">u₁ = [${h[0].U[0].join(', ')}] · J = ${h[0].J}</div>`],
          ['Converge', `<div class="calc">after ${h.length} iterations: v₁ = (${last.V[0].join(', ')}), v₂ = (${last.V[1].join(', ')}), J = ${last.J}</div>`]
        ],
        result: `<p>The first centre is (${V[0].join(', ')}); after convergence the centres sit on the two natural groups.</p>`,
        interpret: 'The tiny weight 0.01 of (3, 1) barely moves v₁: squaring memberships suppresses half-hearted members.',
        tryit: ['With m = 1 (hard), memberships [1, 1, 1, 0], what is v₁’s x?', '<div class="calc">(1 + 1.5 + 1.3)/3 = <span class="hl">1.2667</span></div>'],
        verify: { w: tr.w, s: tr.s, num: tr.num, V, u1: h[0].U[0], J1: h[0].J, iters: h.length, Vend: last.V, Jend: last.J }
      };
    },
    H: {
      tables: [
        { title: 'Centre of cluster 1 by hand', head: ['Point', 'u₁', 'u₁²', 'u₁²·x', 'u₁²·y'], rows: [['(1, 3)', '0.8', '0.64', '0.64', '1.92'], ['(1.5, 3.2)', '0.9', '0.81', '1.215', '2.592'], ['(1.3, 2.8)', '0.7', '0.49', '0.637', '1.372'], ['(3, 1)', '0.1', '0.01', '0.03', '0.01'], ['Σ', '', '1.95', '2.522', '5.894']] },
        { title: 'FCM vs k-means', head: ['Aspect', 'k-means', 'FCM'], rows: [['Assignment', 'Hard 0/1', 'Soft [0,1]'], ['Centre', 'Mean of members', 'u^m-weighted mean'], ['Boundary points', 'Forced', 'Shared'], ['Parameter', 'k', 'c, m'], ['Cost per iteration', 'O(nk)', 'O(nc²)']] },
        { title: 'Effect of m', head: ['m', 'Behaviour'], rows: [['→ 1', 'Hard (k-means)'], ['2', 'Standard soft'], ['→ ∞', 'All memberships 1/c, centres → global mean']] }
      ],
      choose: { options: ['Fuzzy c-means', 'k-means', 'DBSCAN'], questions: [['Tissue boundaries should be shared between classes', [3, 0, 0], [1, 0, 0], 'Soft.'], ['Millions of points, crisp labels, speed first', [0, 3, 1], [0, 1, 0], 'k-means.'], ['Arbitrary shapes and noise points', [0, 0, 3], [0, 0, 1], 'Density.']] }
    },
    I: {
      adv: [['Soft memberships', 'Boundary-aware.'], ['Smooth objective', 'Stable convergence.'], ['Informative output', 'Uncertainty per point.'], ['Simple updates', 'Closed form.']],
      dis: [['Needs c', 'Like k-means.'], ['Outlier-sensitive', 'Sum-to-one forces membership.'], ['Slower', 'More arithmetic.']],
      lim: [['Spherical clusters', 'Euclidean distance.'], ['Local minima', 'Initialisation.'], ['m to choose', 'Heuristic.']],
      apps: [['MRI segmentation', ''], ['Customer segments', ''], ['Colour quantisation', ''], ['Rule generation', '']]
    },
    J: {
      defs: [['Fuzzy c-means', `Clustering with ${kw('graded memberships')} summing to 1.`], ['Cluster centre', `${kw('Σ u^m x / Σ u^m')}.`], ['Fuzzifier', `Exponent ${kw('m > 1')} controlling softness.`]],
      two: [['Write the FCM objective.', '<p>J = ΣΣ u^m ‖x − v‖².</p>'], ['What constraint applies to U?', '<p>Each point’s memberships sum to 1.</p>'], ['Effect of m → 1?', '<p>Hard k-means.</p>']],
      five: [['Given points and a membership matrix, find the centre of cluster 1 (m = 2).', '<p>Worked in G: (1.2933, 3.0226).</p>'], ['Update the membership of one point from given centres.', '<p>Distance-ratio formula.</p>']],
      ten: [['Describe the fuzzy c-means algorithm, derive its updates intuitively, run one iteration on given data, and compare with k-means.', '<p>Full answer.</p>']],
      numerical: [['Σ u₁² for u₁ = [.8,.9,.7,.1]?', '<div class="calc"><span class="hl">1.95</span></div>'], ['v₁ x-coordinate?', '<div class="calc"><span class="hl">1.2933</span></div>'], ['v₁ y-coordinate?', '<div class="calc"><span class="hl">3.0226</span></div>']],
      marks: '<ul class="mb-0"><li>Weights: 2.</li><li>Sums: 4.</li><li>Centre: 4.</li></ul>',
      keywords: ['fuzzy c-means', 'FCM', 'membership matrix', 'sum to one', 'fuzzifier', 'm', 'objective J_m', 'cluster centre', 'weighted mean', 'membership update', 'distance ratio', 'convergence', 'ε', 'k-means', 'hardening']
    },
    K: [
      { t: 'num', q: 'Points (1,3), (1.5,3.2), (1.3,2.8), (3,1); m = 2; cluster-1 memberships 0.8, 0.9, 0.7, 0.1. x-coordinate of the centre (4 d.p.)?', a: 1.2933, tol: 0.001, why: '2.522/1.95.' },
      { t: 'num', q: 'Same data. y-coordinate of the centre (4 d.p.)?', a: 3.0226, tol: 0.001, why: '5.894/1.95.' },
      { t: 'num', q: 'Same data, cluster 2 memberships 0.2, 0.1, 0.3, 0.9. Σ u² ?', a: 0.95, tol: 0.001, why: '.04+.01+.09+.81.' },
      { t: 'mcq', q: 'In FCM the centre of cluster j is…', o: ['Σ u_ij^m x_i / Σ u_ij^m', 'mean of points with u > 0.5', 'the point with highest membership', 'median of all points'], a: 0, why: 'Weighted mean.', no: [null, 'That is hardening.', 'Not a mean.', 'No.'] },
      { t: 'tf', q: 'True or false: in FCM each point’s memberships over all clusters sum to 1.', a: true, why: 'Constraint.' },
      { t: 'tf', q: 'True or false: as m → ∞, FCM becomes k-means.', a: false, why: 'm → 1 does; m → ∞ gives 1/c.' },
      { t: 'fill', q: 'The exponent m in FCM is called the ____.', a: ['fuzzifier', 'weighting exponent', 'fuzziness parameter'], why: 'Fuzzifier.' },
      { t: 'match', q: 'Match the FCM element to its formula.', o: [['Objective', 'ΣΣ u^m‖x−v‖²'], ['Centre', 'Σu^m x / Σu^m'], ['Membership', '1/Σ(d_ij/d_ik)^(2/(m−1))'], ['Stop', 'max|ΔU| < ε']], why: 'Formulas.' },
      { t: 'scn', q: 'One far outlier gets membership ~0.5 in each of two clusters and drags both centres. Why?', o: ['Memberships must sum to 1, so it cannot belong to none', 'm is too small', 'Distances are wrong', 'FCM ignores outliers'], a: 0, why: 'Constraint → possibilistic c-means fixes it.', no: [null, 'Not the cause.', 'No.', 'It does not.'] },
      { t: 'order', q: 'Order one FCM iteration.', o: ['Raise memberships to m', 'Compute weighted-mean centres', 'Compute distances to centres', 'Update memberships from distance ratios', 'Check max|ΔU| < ε'], why: 'Loop.' }
    ],
    L: { scenario: 'Find a cluster centre with fuzzy c-means.', model: '<p>“FCM minimises J = ΣΣ u<sup>m</sup>‖x − v‖² with each point’s memberships summing to 1. The <b>centre</b> is v<sub>j</sub> = Σ u<sub>ij</sub><sup>m</sup>x<sub>i</sub> / Σ u<sub>ij</sub><sup>m</sup>. With m = 2 and memberships 0.8, 0.9, 0.7, 0.1 for (1,3), (1.5,3.2), (1.3,2.8), (3,1): weights 0.64, 0.81, 0.49, 0.01 (Σ = 1.95); Σu²x = 2.522, Σu²y = 5.894; so <b>v₁ = (1.2933, 3.0226)</b>. Memberships then update as u<sub>ij</sub> = 1/Σ<sub>k</sub>(d<sub>ij</sub>/d<sub>ik</sub>)<sup>2/(m−1)</sup>, repeating until U stabilises. Unlike k-means, boundary points share membership.”</p>', checklist: ['Objective', 'Constraint', 'Weights u^m', 'Weighted sums', 'Centre', 'Membership update', 'Convergence', 'vs k-means'] },
    M: {
      myths: [['FCM centres are plain means.', 'Weighted by u^m.', ''], ['Use u, not u^m, as weights.', 'Raise to m.', ''], ['Memberships are probabilities.', 'Degrees; constrained to sum to 1.', ''], ['FCM finds c itself.', 'c is given.', ''], ['Larger m = sharper clusters.', 'Softer.', '']],
      sheet: { def: 'Soft clustering with Σ_j u_ij = 1.', flow: 'U → V (weighted means) → D → U → … until ΔU < ε', points: ['J = ΣΣ u^m d².', 'v = Σu^m x / Σu^m.', 'u = 1/Σ(d_ij/d_ik)^(2/(m−1)).', 'm = 2 typical.', 'm→1 ⇒ k-means.', 'Harden by argmax.'], keywords: ['FCM', 'fuzzifier', 'centre', 'membership'], formula: 'v_j = Σ_i u_ij^m x_i / Σ_i u_ij^m' }
    }
  });
})();
