/* VisualCS content — Hierarchical clustering (sections A–M). Simulation: js/viz/hierarchical-clustering.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.hcPoints = [[1, 1], [1.5, 1.5], [5, 5], [3, 4], [4, 4], [3, 3.5]];
  VCS.hcNames = ['A', 'B', 'C', 'D', 'E', 'F'];

  VCS.defineTopic('hierarchical-clustering', {
    tagline: 'Start with every point as its own cluster and repeatedly <b>merge the two closest clusters</b>. The record of merges is a tree — the <b>dendrogram</b> — that you can <b>cut</b> at any height.',
    A: {
      what: 'Hierarchical clustering builds a <b>hierarchy of nested clusters</b>. Agglomerative (bottom-up) merges the closest clusters step by step; divisive (top-down) splits clusters recursively.',
      why: 'Biologists building taxonomies and analysts exploring data wanted clusters at every level of detail, without choosing the number of clusters in advance, and a picture showing how groups relate.',
      problem: 'Discover nested group structure and let the analyst choose the level of granularity afterwards by cutting a dendrogram.',
      where: 'Phylogenetic trees in biology, gene-expression analysis, document and product taxonomies, customer hierarchies, social-network communities.',
      happens: 'A distance matrix is computed; the closest pair of clusters is merged; distances to the new cluster are updated with a linkage rule; this repeats until one cluster remains.',
      model: '<b>Building a family tree from the bottom up.</b> Siblings join first, then families, then clans — the height of each join shows how different the groups were.',
      outcomes: ['Run agglomerative clustering on a distance matrix by hand.', 'Compute single, complete, average and Ward linkage distances.', 'Draw and read a dendrogram and cut it into k clusters.', 'Explain the effect of linkage choice (chaining vs compact clusters).', 'Compare with K-Means and DBSCAN, including complexity.']
    },
    B: {
      title: 'Building a family tree',
      story: 'Given DNA similarity between 6 people, you first join the two most similar (siblings). Then you treat that pair as one family and join the next most similar pair — maybe a cousin to that family. You keep joining until everyone is in one tree. Drawing a horizontal line across the tree at some height splits everyone into families at that level.',
      life: [['🧬', 'Similarity between people', 'Distance matrix.'], ['👫', 'Join closest pair', 'Merge step.'], ['👪', 'Family = new unit', 'Merged cluster.'], ['🌳', 'Family tree', 'Dendrogram.'], ['📏', 'Horizontal line', 'Cut level → clusters.']],
      tech: [['🔢', 'Distance matrix', 'n × n pairwise distances.'], ['🔗', 'Linkage', 'How to measure distance between clusters.'], ['➕', 'Merge', 'Combine the closest two clusters.'], ['🌲', 'Dendrogram', 'Tree of merges; height = merge distance.'], ['✂️', 'Cut', 'Choose k or a distance threshold.']],
      map: [['Family similarity', 'Linkage distance', 'Several definitions exist (single, complete, average, Ward) and give different trees.'], ['Joining once', 'Greedy merge', 'Merges are never undone — an early mistake persists.'], ['Tree height', 'Merge distance', 'Height must be read on the dendrogram axis, not by counting levels.'], ['Cutting', 'Choosing k', 'Different cut heights give different numbers of clusters from the same tree.']],
      reality: 'Naive agglomerative clustering needs O(n²) memory for the matrix and O(n³) time (O(n² log n) with priority queues), so it is used on thousands, not millions, of points.'
    },
    C: {
      intro: 'Linkage definitions between clusters A and B.',
      math: `<div class="fp-legend"><div class="c1"><b>Single</b>: min d(a, b) — nearest pair; can “chain”.</div><div class="c2"><b>Complete</b>: max d(a, b) — farthest pair; compact clusters.</div><div class="c3"><b>Average (UPGMA)</b>: mean of all d(a, b).</div><div class="c5"><b>Ward</b>: increase in within-cluster variance when merged.</div></div>`,
      diagram: {
        w: 1100, h: 220, title: 'Agglomerative clustering loop', desc: 'Compute the distance matrix, find the closest pair of clusters, merge them, update distances with the linkage rule, repeat until one cluster remains, then cut the dendrogram.',
        nodes: [['dm', 20, 60, 170, 80, 'Distance matrix', 'n × n', 'slate'], ['find', 220, 60, 170, 80, 'Find closest pair', 'min entry', 'blue'], ['merge', 420, 60, 170, 80, 'Merge clusters', 'record height', 'green'], ['upd', 620, 60, 170, 80, 'Update distances', 'linkage rule', 'amber'], ['one', 820, 60, 120, 80, 'One cluster?', '', 'red'], ['cut', 970, 60, 120, 80, 'Cut tree', 'k clusters', 'purple']],
        edges: [['dm', 'find', ''], ['find', 'merge', ''], ['merge', 'upd', ''], ['upd', 'one', ''], ['one', 'find', 'no', { via: [[880, 190], [305, 190]], dash: true }], ['one', 'cut', 'yes']]
      },
      legend: [['blue', 'Search'], ['green', 'Merge'], ['amber', 'Linkage update']]
    },
    D: {
      intro: 'Left: points and the clusters formed so far. Right: the dendrogram growing merge by merge. Below: the live distance matrix (for small data). Switch linkage to see the tree change.',
      whatif: 'Use <b>single</b> linkage on the “chain” dataset to see chaining, then compare <b>complete</b> or <b>Ward</b>. Drag the cut slider to choose the number of clusters.',
      reality: 'SciPy’s <code>linkage</code> and scikit-learn’s <code>AgglomerativeClustering</code> implement these linkages efficiently; Ward is the default in scikit-learn.'
    },
    E: [
      ['Compute the distance matrix', 'Calculate the distance between every pair of points.', 'Merging decisions need all pairwise distances.', 'Distance function', 'Points', 'n × n matrix', 'Find the closest pair.'],
      ['Find the closest pair', 'Locate the smallest off-diagonal entry.', 'Greedy: merge what is most similar first.', 'Search over matrix', 'Matrix', 'Pair (i, j) and distance', 'Merge them.'],
      ['Merge and update distances', 'Replace the pair with one cluster; recompute its distance to others with the linkage rule.', 'Defines what “close” means for groups.', 'Linkage function', 'Merged cluster', 'Smaller matrix', 'Repeat.'],
      ['Repeat to build the dendrogram', 'Continue until one cluster remains, recording each merge height.', 'The full hierarchy is captured.', 'Loop', 'Matrix', 'Dendrogram', 'Cut.'],
      ['Cut the dendrogram', 'Draw a horizontal line (by height or k) to get flat clusters.', 'Choose granularity after seeing the structure.', 'Analyst', 'Dendrogram', 'Cluster labels', 'Interpret.']
    ],
    F: [
      { term: 'Agglomerative clustering', alias: ['agglomerative', 'bottom-up'], def: 'Bottom-up hierarchical clustering: start with singletons and merge.', purpose: 'Build a full hierarchy.', how: 'n − 1 merges of the closest clusters.', example: 'AGNES algorithm.', related: 'Divisive clustering', deep: '<p>Divisive (top-down, e.g. DIANA) starts with one cluster and splits; it is more expensive and less common.</p>' },
      { term: 'Dendrogram', def: 'A tree diagram showing the order and distance of merges.', purpose: 'Visualise hierarchy; choose clusters.', how: 'Leaves are points; joins are at height = merge distance.', example: 'Cut at height 2 → 2 clusters.', related: 'Cophenetic distance', deep: '<p>The <b>cophenetic distance</b> between two points is the height at which they first merge; correlation with original distances measures how faithful the tree is.</p>' },
      { term: 'Single linkage', alias: ['single link', 'min linkage'], def: 'Cluster distance = minimum distance between their members.', purpose: 'Finds elongated clusters.', how: 'd(A,B) = min d(a,b).', example: 'Chains of close points join early.', related: 'Chaining', deep: '<p>Equivalent to building a minimum spanning tree; prone to <b>chaining</b>, where a bridge of points merges distinct groups.</p>' },
      { term: 'Complete linkage', alias: ['complete link', 'max linkage'], def: 'Cluster distance = maximum distance between members.', purpose: 'Compact, similar-diameter clusters.', how: 'd(A,B) = max d(a,b).', example: 'Avoids chaining.', related: 'Diameter', deep: '<p>Sensitive to outliers because one far point increases the distance.</p>' },
      { term: 'Average linkage', alias: ['upgma', 'average link'], def: 'Cluster distance = mean of all pairwise distances.', purpose: 'Compromise between single and complete.', how: 'd(A,B) = (1/|A||B|) ΣΣ d(a,b).', example: 'UPGMA in phylogenetics.', related: 'Linkage', deep: '<p>Less sensitive to outliers than complete; less chaining than single.</p>' },
      { term: 'Ward’s method', alias: ['ward'], def: 'Merge the pair that least increases total within-cluster variance.', purpose: 'Compact, spherical clusters like K-Means.', how: 'Δ = (|A||B|/(|A|+|B|))‖μA − μB‖².', example: 'Default linkage in scikit-learn.', related: 'WCSS', deep: '<p>Ward requires Euclidean distances; its objective matches K-Means’ WCSS.</p>' },
      { term: 'Cutting the tree', alias: ['cut'], def: 'Choosing a height or k to convert the hierarchy into flat clusters.', purpose: 'Produce usable groups.', how: 'Each branch below the cut is a cluster.', example: 'Cut between the 2nd-largest and largest merge height.', related: 'Dendrogram', deep: '<p>A large vertical gap in the dendrogram suggests a natural number of clusters.</p>' }
    ],
    G: function () {
      const P = VCS.hcPoints, N = VCS.hcNames, f2 = x => VCS.fmt(x, 2);
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const merges = VCS.algo.agglomerative(P, 'single');
      const name = id => (id < P.length ? N[id] : '(' + merges.find(m => m.id === id).members.map(i => N[i]).sort().join('') + ')');
      const mat = `<div class="table-wrap"><table class="data"><thead><tr><th></th>${N.map(n => `<th class="num">${n}</th>`).join('')}</tr></thead><tbody>${P.map((p, i) => `<tr><td><b>${N[i]}</b></td>${P.map((q, j) => `<td class="num">${j < i ? f2(d(p, q)) : j === i ? '0' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      return {
        intro: 'Six points A–F, Euclidean distance, single linkage (computed live).',
        steps: [
          ['Points', `<div class="calc">${P.map((p, i) => `${N[i]}(${p.join(', ')})`).join('   ')}</div>`],
          ['Distance matrix (lower triangle)', mat],
          ['Merges (single linkage)', `<div class="calc">${merges.map((m, k) => `merge ${k + 1}: ${name(m.a)} + ${name(m.b)}  at height ${f2(m.d)}`).join('\n')}</div>`],
          ['Cut for 2 clusters', `<p>Cut just below the last merge (height ${f2(merges[merges.length - 1].d)}): clusters ${[0, 1].map(c => '{' + P.map((_, i) => (VCS.algo.cutTree(P.length, merges, 2)[i] === c ? N[i] : '')).filter(Boolean).join(', ') + '}').join(' and ')}.</p>`]
        ],
        result: `<p>The dendrogram has ${merges.length} merges; the largest gap between consecutive merge heights suggests the natural cut.</p>`,
        interpret: 'With single linkage, the cluster distance after a merge is the minimum of the members’ distances, so chained points (D, E, F) join each other before the faraway C.',
        tryit: ['Recompute merge 1 and merge 2 using <b>complete</b> linkage. Do they change?', `<div class="calc">${VCS.algo.agglomerative(P, 'complete').slice(0, 3).map((m, k) => `merge ${k + 1}: {${m.members.map(i => N[i]).join(',')}} at ${f2(m.d)}`).join('\n')}</div><p>The first merge is always the globally closest pair (identical for every linkage); later merges can differ.</p>`]
      };
    },
    H: {
      tables: [{ title: 'Linkage comparison', head: ['Linkage', 'Cluster distance', 'Shape tendency', 'Weakness'], rows: [['Single', 'Min pairwise', 'Elongated, chains', 'Chaining via bridges'], ['Complete', 'Max pairwise', 'Compact, equal diameter', 'Outlier sensitive'], ['Average', 'Mean pairwise', 'Balanced', 'Medium'], ['Ward', 'Variance increase', 'Spherical, equal size', 'Euclidean only']] }, { title: 'Hierarchical vs K-Means', head: ['Aspect', 'Hierarchical', 'K-Means'], rows: [['Output', 'Tree (all k at once)', 'One partition'], ['k needed', 'No (cut later)', 'Yes'], ['Deterministic', 'Yes', 'No'], ['Complexity', 'O(n²) memory, ≥ O(n²) time', 'O(nkt)'], ['Reversibility', 'Merges are final', 'Points can switch clusters']] }],
      choose: { options: ['Hierarchical', 'K-Means', 'DBSCAN'], questions: [['Is n small (< ~10,000) and do you want to see nested structure?', [3, 0, 0], [0, 2, 1], 'Dendrograms show every level.'], ['Must it scale to millions of points?', [0, 3, 1], [1, 0, 1], 'Hierarchical is quadratic in memory.'], ['Are there irregular shapes and noise?', [1, 0, 3], [1, 1, 0], 'Single linkage follows shapes but chains; DBSCAN also flags noise.']] }
    },
    I: {
      adv: [['No k up front', 'Choose by cutting the dendrogram.'], ['Rich output', 'Full hierarchy and visual dendrogram.'], ['Deterministic', 'Same data → same tree.'], ['Any distance', 'Works with arbitrary dissimilarities (except Ward).']],
      dis: [['Expensive', 'O(n²) memory, O(n²)–O(n³) time.'], ['Greedy', 'Merges cannot be undone.'], ['Linkage-sensitive', 'Different linkages give different trees.'], ['Noise', 'Outliers distort complete linkage.']],
      lim: [['Very large datasets', 'Use K-Means/mini-batch or BIRCH.'], ['Need to revise assignments', 'Use iterative methods.'], ['Single linkage with bridging noise', 'Produces chained clusters.']],
      apps: [['Biology', 'Phylogenetic trees and gene-expression heatmaps.'], ['Taxonomies', 'Product and document category trees.'], ['Marketing', 'Nested customer segments.'], ['Social networks', 'Community hierarchies.'], ['Finance', 'Asset correlation clustering for portfolios.']]
    },
    J: {
      defs: [['Hierarchical clustering', `Clustering that builds a ${kw('hierarchy')} of clusters, either ${kw('agglomerative')} (bottom-up) or ${kw('divisive')} (top-down), shown as a ${kw('dendrogram')}.`], ['Linkage', `The rule for the ${kw('distance between clusters')}: ${kw('single')}, ${kw('complete')}, ${kw('average')}, ${kw('Ward')}.`], ['Dendrogram', `A ${kw('tree')} whose join heights are ${kw('merge distances')}.`]],
      two: [['Differentiate agglomerative and divisive clustering.', '<p>Agglomerative starts with <mark class="kw">singletons and merges</mark>; divisive starts with <mark class="kw">one cluster and splits</mark>.</p>'], ['What is chaining?', '<p>With <mark class="kw">single linkage</mark>, a thin bridge of close points can merge two distinct groups into one long cluster.</p>'], ['How do you get k clusters from a dendrogram?', '<p><mark class="kw">Cut</mark> the tree horizontally where exactly k branches cross the line.</p>']],
      five: [['Explain agglomerative clustering with a dendrogram.', '<ul><li>Compute the <mark class="kw">distance matrix</mark>.</li><li>Merge the closest pair; update with the <mark class="kw">linkage</mark>.</li><li>Repeat n − 1 times.</li><li>Draw the <mark class="kw">dendrogram</mark> with merge heights.</li><li><mark class="kw">Cut</mark> to obtain flat clusters.</li></ul>'], ['Compare the four linkage methods.', '<p>Use the Section H linkage table: definition, shape tendency, weakness for each (5 × 1 mark).</p>']],
      ten: [['Apply single-linkage agglomerative clustering to the given points, draw the dendrogram and explain how linkage choice affects the result.', '<h4>Introduction</h4><p>Define hierarchical clustering.</p><h4>Distance matrix</h4><p>Compute all pairwise distances (Section G table).</p><h4>Merges</h4><p>List each merge with height; update rows with min distances.</p><h4>Dendrogram</h4><p>Draw leaves A–F with joins at the recorded heights.</p><h4>Linkage effects</h4><p>Single → chaining; complete → compact; average → balanced; Ward → variance-minimising.</p><h4>Cutting</h4><p>Choose k from the biggest gap.</p><h4>Conclusion</h4><p>Great for small data and interpretability; expensive for large data.</p>']],
      compare: [['Compare hierarchical clustering with K-Means.', '<p>Use the Section H table (output, k, determinism, complexity, reversibility).</p>']],
      numerical: [['Distances: d(P1,P2)=2, d(P1,P3)=6, d(P2,P3)=5, d(P1,P4)=10, d(P2,P4)=9, d(P3,P4)=4. Perform single-linkage clustering.', '<div class="calc">merge 1: P1+P2 at 2\nd({P1,P2},P3) = min(6,5) = 5;  d({P1,P2},P4) = min(10,9) = 9;  d(P3,P4) = 4\nmerge 2: P3+P4 at 4\nd({P1,P2},{P3,P4}) = min(5, 9) = 5\nmerge 3: all at <span class="hl">5</span></div><p>With complete linkage the last merge height would be max(6,5,10,9) = 10.</p>']],
      marks: '<ul class="mb-0"><li>Definition: 2.</li><li>Correct matrix updates: 4.</li><li>Dendrogram: 2.</li><li>Linkage discussion: 2.</li></ul>',
      keywords: ['agglomerative', 'divisive', 'distance matrix', 'linkage', 'single', 'complete', 'average', 'Ward', 'dendrogram', 'cut', 'chaining']
    },
    K: [
      { t: 'mcq', q: 'Single linkage defines the distance between two clusters as…', o: ['The distance between their centroids', 'The minimum distance between any two members', 'The maximum distance between members', 'The variance increase'], a: 1, why: 'Single = nearest neighbours between clusters.', no: ['That is centroid linkage.', null, 'That is complete.', 'That is Ward.'] },
      { t: 'num', q: 'Clusters {A,B} and {C}: d(A,C) = 4, d(B,C) = 7. What is the complete-linkage distance?', a: 7, tol: 0, why: 'Complete takes the maximum: max(4, 7) = 7.' },
      { t: 'num', q: 'Same data — average-linkage distance?', a: 5.5, tol: 0.001, why: '(4 + 7) / 2 = 5.5.' },
      { t: 'tf', q: 'True or false: the first merge is the same for single, complete and average linkage.', a: true, why: 'True. At the start every cluster is a single point, so all linkages reduce to the plain distance; the closest pair merges first.' },
      { t: 'fill', q: 'The tree diagram that records merges and their heights is called a ____.', a: ['dendrogram'], why: 'Heights equal merge distances.' },
      { t: 'scn', q: 'Two clearly separate groups are joined early because a few points form a bridge between them. Which linkage causes this and what is the fix?', o: ['Complete; switch to single', 'Single; switch to complete/average/Ward', 'Ward; switch to single', 'Average; increase k'], a: 1, why: 'Chaining is the classic single-linkage weakness.', no: ['Reversed.', null, 'Ward does not chain.', 'Not the cause.'] },
      { t: 'order', q: 'Order agglomerative clustering.', o: ['Compute pairwise distance matrix', 'Find the closest pair of clusters', 'Merge them and record the height', 'Update distances with the linkage rule', 'Repeat until one cluster; cut the dendrogram'], why: 'Matrix → search → merge → update → repeat → cut.' },
      { t: 'mcq', q: 'How many merges does agglomerative clustering perform on n points?', o: ['n', 'n − 1', 'log n', 'n²'], a: 1, why: 'Each merge reduces the number of clusters by one, from n to 1.', no: ['One too many.', null, 'No.', 'No.'] },
      { t: 'match', q: 'Match linkage to behaviour.', o: [['Single', 'Chaining, elongated clusters'], ['Complete', 'Compact clusters, outlier-sensitive'], ['Average', 'Compromise (UPGMA)'], ['Ward', 'Minimises variance increase']], why: 'Linkage choice controls cluster shape.' },
      { t: 'tf', q: 'True or false: hierarchical clustering scales easily to 10 million points.', a: false, why: 'False. The distance matrix alone would need ~10¹⁴ entries; use scalable methods.' }
    ],
    L: { scenario: 'A biology student asks how to group 30 plant species by similarity and wants to see which species are “closest relatives”.', model: '<p>“Use <b>agglomerative hierarchical clustering</b>. First compute how different every pair of species is (a <b>distance matrix</b>). Join the two most similar species, then treat them as one group and join the next closest pair or group, and so on, until everything is joined. The result is a <b>dendrogram</b> — a family tree where the height of each join shows how different the groups were. You don’t pick the number of groups first: draw a horizontal line across the tree to <b>cut</b> it at the level you want. Choose how to measure distance between groups (<b>linkage</b>) carefully — single linkage can chain groups together, complete or Ward give tighter groups. With 30 species it’s fast; with millions of items it wouldn’t be.”</p>', checklist: ['Distance matrix', 'Merge closest pair repeatedly', 'Linkage choice and its effect', 'Dendrogram heights', 'Cutting to choose clusters', 'Scalability limitation'] },
    M: {
      myths: [['The dendrogram level count equals distance.', 'Read the height axis; levels are just merge order.', ''], ['Hierarchical clustering needs k.', 'k is chosen after, by cutting.', ''], ['All linkages give the same tree.', 'Only the first merge is guaranteed to match.', ''], ['Merges can be undone if they turn out bad.', 'Agglomerative merges are greedy and final.', ''], ['Ward works with any distance.', 'Ward assumes Euclidean (variance-based).', '']],
      sheet: { def: 'Builds nested clusters by repeatedly merging the closest clusters (agglomerative) according to a linkage rule; results shown as a dendrogram.', flow: 'distance matrix → find min pair → merge (record height) → update with linkage (single=min, complete=max, average=mean, Ward=Δvariance) → repeat n−1 times → cut dendrogram', points: ['No k up front; cut the tree.', 'Single linkage chains; complete is compact.', 'n − 1 merges; first merge same for all linkages.', 'O(n²) memory → small/medium data.', 'Greedy, deterministic, merges irreversible.'], keywords: ['dendrogram', 'linkage', 'agglomerative', 'distance matrix', 'cut'] }
    }
  });
})();
