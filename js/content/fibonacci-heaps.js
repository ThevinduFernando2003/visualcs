/* VisualCS content — Fibonacci heaps: lazy root lists, decrease-key by cutting with the ChildCut (mark) bit and cascading cuts, delete-min with pairwise combining by degree, arbitrary delete, the log_φ n degree bound from Fibonacci numbers, and amortized costs (sections A–M). Simulation: js/viz/fibonacci-heaps.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('fibonacci-heaps', {
    tagline: 'A <b>Fibonacci heap</b> is a lazy binomial heap that also supports <b>decrease-key in O(1) amortized</b>. Lowering a key <b>cuts</b> that node’s subtree to the root list. A <b>ChildCut</b> bit per node remembers whether it has already lost a child, and a second loss triggers a <b>cascading cut</b> up the tree. Delete-min still pairwise-combines by degree, in O(log n) amortized.',
    A: {
      what: '<p>A <b>min Fibonacci heap</b> is a collection of heap-ordered trees in a circular root list, with a min pointer. Each node stores a degree and a <b>ChildCut</b> boolean, also called the <b>mark</b>. ChildCut is <b>true</b> if the node has lost a child since it became a child of its current parent; it is undefined for roots.</p><p><b>Operations:</b></p><ul><li><b>Insert / meld:</b> add trees to the root list. O(1).</li><li><b>Delete-min:</b> remove the min root, add its children to the root list, then <b>pairwise combine</b> roots of equal degree using a degree table, as in binomial heaps. A node that becomes a child gets ChildCut = false. O(log n) amortized.</li><li><b>Decrease-key(x, k):</b><ol><li>Set x’s key to k. If heap order still holds (k ≥ parent), stop.</li><li>Otherwise <b>cut</b> x, with its subtree, from its parent p and add it to the root list.</li><li><b>Cascading cut:</b> if p is a root, stop. If ChildCut(p) is false, set it true and stop. If it is true, cut p too, add it to the root list and repeat at p’s parent.</li></ol></li><li><b>Arbitrary delete(x):</b> decrease x to −∞ and then delete-min; or cut x, add its children to the root list, and cascade.</li></ul><p><b>Why “Fibonacci”?</b> Cascading cuts let a node lose at most one child before it is itself cut. So a node of degree k has at least <b>F<sub>k+2</sub> ≥ φ<sup>k</sup></b> descendants, and the maximum degree is <b>O(log<sub>φ</sub> n) ≈ 1.44 log₂ n</b>, which bounds the delete-min combining.</p><p><b>Amortized costs:</b></p><ul><li>Insert, meld, find-min and decrease-key: O(1).</li><li>Delete-min and delete: O(log n).</li></ul><p>The analysis uses Φ = #trees + 2·#marked nodes. This makes Dijkstra O(E + V log V) and Prim O(E + V log V).</p><p>Worked example: the heap has roots 2, 5 and 10, with a deep chain 9 → 11 → 18 → 23 → 27, where 9 has ChildCut false and 11 and 18 have it true.</p><ul><li><b>Decrease 23 to 3</b>: cut 3; 18 is marked, so cut it; 11 is marked, so cut it; 9 is unmarked, so mark it and stop. Three new roots appear: 3, 18 and 11.</li><li><b>Delete-min</b> then removes 2 and combines the roots into four trees, of degrees 0, 1, 2 and 3. The new min is 3.</li></ul>',
      why: 'Shortest-path and minimum-spanning-tree algorithms perform far more decrease-keys than delete-mins; Fibonacci heaps make each decrease-key O(1) amortized, improving their theoretical bounds.',
      problem: 'A priority queue with O(1) amortized insert, meld and decrease-key, and O(log n) amortized delete-min.',
      where: 'Dijkstra and Prim on dense graphs (theory), network optimisation, as the reference structure for amortized analysis.',
      happens: 'Insert: append → decrease-key: cut + cascading cuts via ChildCut → delete-min: spill children, pairwise combine, new min.',
      model: '<b>Two strikes and you are out:</b> a parent that loses one child gets a warning (ChildCut = true). If it loses a second, it is cut loose to the root list itself, and its own parent gets a strike. This keeps trees bushy enough for the degree bound.',
      outcomes: ['Describe the root list, degrees and ChildCut.', 'Perform decrease-key with cascading cuts.', 'Perform delete-min with pairwise combining.', 'Explain the F_{k+2} size bound.', 'State the amortized costs.', 'Use them in Dijkstra/Prim analysis.']
    },
    B: {
      title: 'Re-ranking without rebuilding',
      story: 'A routing engine kept tentative distances to thousands of nodes. Every time a shorter route was found, a distance dropped. With an array heap, each drop cost a sift-up of O(log n). With a Fibonacci heap, the node was simply cut off and placed in the root list. Occasionally its former parent, already marked from an earlier loss, was cut too. Most of these updates cost a couple of pointer changes. The expensive tidying-up happened only when the closest node was extracted, and over the whole run the total work met the O(E + V log V) bound.',
      life: [['⚾', 'Two strikes rule', 'ChildCut.'], ['✂️', 'Snip a branch', 'Cut.'], ['🧹', 'Tidy only when needed', 'Lazy delete-min.'], ['🌀', 'Golden ratio growth', 'Degree bound.'], ['🗺️', 'Route updates', 'Decrease-key.']],
      tech: [['Dijkstra (theory)', 'O(E + V log V)', ''], ['Prim', 'Same bound', ''], ['Boost Graph Library', 'fibonacci_heap', ''], ['Amortized analysis', 'Potential with marks', '']],
      map: [['Strike', 'ChildCut = true', ''], ['Out', 'Cascading cut', ''], ['Snipped branch', 'New root', ''], ['Tidy up', 'Pairwise combine', '']],
      reality: 'Despite the better bounds, Fibonacci heaps are often slower than pairing or binary heaps in practice because of large constants and pointer chasing.'
    },
    C: {
      intro: 'Cuts, marks and combining.',
      math: `<div class="formula">decrease-key: cut x → root; while ChildCut(p): cut p, p ← parent(p); then ChildCut(p) ← true</div>
        <div class="formula">size(degree k) ≥ F_{k+2} ≥ φ^k ⇒ max degree ≤ log_φ n ≈ 1.44 log₂ n</div>
        <div class="formula">Φ = #trees + 2·#marked · insert, meld, decrease-key O(1) · delete-min O(log n) amortized</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Decrease-key with cascading cut', desc: 'ChildCut logic.',
        nodes: [['d', 10, 90, 200, 60, 'Decrease x', 'k < parent key?', 'blue'], ['c', 260, 90, 200, 60, 'Cut x', 'subtree → root list', 'red'], ['p', 510, 90, 220, 60, 'Parent p a root?', 'yes → stop', 'slate'], ['m', 780, 20, 300, 60, 'ChildCut(p) = false', 'set true, stop', 'green'], ['t', 780, 160, 300, 60, 'ChildCut(p) = true', 'cut p, continue upward', 'amber']],
        edges: [['d', 'c', 'yes'], ['c', 'p', ''], ['p', 'm', 'no'], ['p', 't', 'no'], ['t', 'p', 'repeat']]
      },
      legend: [['blue', 'Update'], ['red', 'Cut'], ['green', 'Mark'], ['amber', 'Cascade']]
    },
    D: {
      intro: 'Start from a heap with marked (T) and unmarked (F) nodes. Decrease a deep key and watch the cut followed by each cascading cut, each new root appearing, and the first unmarked ancestor getting marked. Then delete the minimum and follow the pairwise combines by degree to the final root list. The slider chooses the new key value.',
      whatif: 'What would go wrong with the degree bound if cascading cuts were skipped?',
      reality: 'Strict and rank-relaxed variants (e.g. strict Fibonacci heaps, 2012) achieve the same bounds in the worst case.'
    },
    E: [
      ['Structure', 'Root list, degree, ChildCut.', 'Lazy heap.', '2, 5, 10 roots', 'Trees', 'Heap', 'Decrease.'],
      ['Cut', 'Move x’s subtree to the root list.', 'Fix heap order.', 'cut 3 from 18', 'x', 'New root', 'Cascade.'],
      ['Cascading cut', 'Marked parents are cut too.', 'Bound tree loss.', '18, 11 cut; 9 marked', 'ChildCuts', 'Roots', 'Delete.'],
      ['Delete-min', 'Remove min, spill children.', 'Extract.', 'remove 2', 'Heap', 'Root list', 'Combine.'],
      ['Pairwise combine', 'Equal degrees link.', 'Consolidate.', 'degrees 0,1,2,3', 'Roots', 'Trees', 'Analyse.'],
      ['Bounds', 'F_{k+2} sizes; potential.', 'Amortized costs.', 'decrease-key O(1)', 'Analysis', 'Costs', 'Apply.']
    ],
    F: [
      { term: 'Fibonacci heap', alias: ['fibonacci heap', 'f-heap', 'fib heap'], def: 'A lazy heap of heap-ordered trees with cuts and ChildCut marks.', purpose: 'O(1) amortized decrease-key.', how: 'Cut, cascade, combine on delete-min.', example: 'Dijkstra’s theoretical best PQ.', related: 'ChildCut', deep: '<p>Fredman and Tarjan (1984).</p>' },
      { term: 'ChildCut', alias: ['childcut', 'mark', 'marked node', 'mark bit'], def: 'True if a node lost a child since becoming a child itself.', purpose: 'Trigger cascading cuts.', how: 'Set on first loss; cut on second.', example: '9: F → T.', related: 'Cascading cut', deep: '<p>Undefined for roots; reset to false when linked as a child.</p>' },
      { term: 'Cascading cut', alias: ['cascading cut', 'cascade', 'cascading'], def: 'Cutting marked ancestors after a cut.', purpose: 'Keep trees bushy.', how: 'While parent marked: cut it.', example: 'Cut 18 then 11.', related: 'ChildCut', deep: '<p>Gives size ≥ F_{k+2} for degree k.</p>' },
      { term: 'Decrease-key', alias: ['decrease-key', 'decrease key', 'decreasekey'], def: 'Lower a node’s key, cutting it if heap order breaks.', purpose: 'Graph algorithms.', how: 'Cut + cascade.', example: '23 → 3.', related: 'Cascading cut', deep: '<p>O(1) amortized.</p>' },
      { term: 'Consolidate', alias: ['consolidate', 'pairwise combine', 'link'], def: 'Combine roots of equal degree until all differ.', purpose: 'Bound the root list after delete-min.', how: 'Degree table.', example: '3 adopts 10.', related: 'Delete-min', deep: '<p>Same as binomial heaps.</p>' },
      { term: 'Degree bound (Fibonacci)', alias: ['golden ratio', 'log phi', 'f_k+2'], def: 'Degree-k node has ≥ F_{k+2} descendants ⇒ degree ≤ log_φ n.', purpose: 'Bounds consolidation.', how: 'Each child lost at most one of its own children.', example: '≈ 1.44 log₂ n.', related: 'Cascading cut', deep: '<p>φ = (1 + √5)/2 ≈ 1.618.</p>' },
      { term: 'Arbitrary delete', alias: ['delete', 'remove node', 'arbitrary delete'], def: 'Remove any node.', purpose: 'Cancel entries.', how: 'Decrease to −∞ then delete-min, or cut and splice children.', example: 'Delete 10.', related: 'Decrease-key', deep: '<p>O(log n) amortized.</p>' }
    ],
    G: function () {
      const D = VCS.ads, F0 = D.fibExample(), dk = D.fibDecrease(F0, 23, 3), dm = D.fibDeleteMin(dk.roots);
      return {
        intro: 'Roots 2, 5, 10; chain 2 → 9(F) → 11(T) → 18(T) → 23(T) → 27(T). Decrease 23 to 3, then delete-min.',
        steps: [
          ['Decrease 23 → 3', `<div class="calc">${dk.log.join('<br>')}</div>`],
          ['Root list', `<div class="calc">${dk.roots.map(r => r.k).join(', ')}</div>`],
          ['Delete-min', `<div class="calc">${dm.log[0]}</div>`],
          ['Combine', `<div class="calc">${dm.log.slice(1).join('<br>')}</div>`],
          ['Result', `<div class="calc">roots ${dm.roots.map(r => `${r.k} (deg ${r.c.length})`).join(', ')} · new min ${Math.min(...dm.roots.map(r => r.k))} · heap order ${D.heapOrdered(dm.roots)}</div>`]
        ],
        result: '<p>One decrease-key caused two cascading cuts; one delete-min then tidied eight roots (five survivors plus the three children of 2) into four trees of distinct degree.</p>',
        interpret: 'Cheap cuts now, structured clean-up later: O(1) amortized decrease-key.',
        tryit: ['Min nodes in a Fibonacci-heap tree of degree 4?', '<div class="calc">F₆ = <span class="hl">8</span></div>'],
        verify: { cuts: dk.log.filter(l => l.startsWith('cut')).length, roots1: dk.roots.map(r => r.k), min: dm.min, roots2: dm.roots.map(r => [r.k, r.c.length]), ordered: D.heapOrdered(dm.roots), n: D.fKeys(dm.roots).length }
      };
    },
    H: {
      tables: [
        { title: 'Amortized costs', head: ['Operation', 'Binary heap', 'Binomial (lazy)', 'Fibonacci'], rows: [['Insert', 'O(log n)', 'O(1)', 'O(1)'], ['Find-min', 'O(1)', 'O(1)', 'O(1)'], ['Delete-min', 'O(log n)', 'O(log n)', 'O(log n)'], ['Decrease-key', 'O(log n)', 'O(log n)', 'O(1)'], ['Meld', 'O(n)', 'O(1)', 'O(1)']] },
        { title: 'Cascading-cut rules', head: ['Parent state', 'Action'], rows: [['Root', 'Stop'], ['ChildCut false', 'Set true; stop'], ['ChildCut true', 'Cut parent; move up']] },
        { title: 'Min size by degree', head: ['Degree k', 'F_{k+2}'], rows: [['0', '1'], ['1', '2'], ['2', '3'], ['3', '5'], ['4', '8'], ['5', '13']] }
      ],
      choose: { options: ['Fibonacci heap', 'Pairing heap', 'Binary heap'], questions: [['Proving the best asymptotic bound for Dijkstra', [3, 1, 0], [1, 0, 0], 'Fibonacci.'], ['Fast in practice with many decrease-keys', [1, 3, 1], [0, 1, 0], 'Pairing.'], ['Simple, compact, few decrease-keys', [0, 0, 3], [0, 0, 1], 'Binary.']] }
    },
    I: {
      adv: [['O(1) decrease-key', 'Amortized.'], ['O(1) meld/insert', 'Lazy.'], ['Best bounds for Dijkstra/Prim', 'Theory.'], ['Elegant analysis', 'Potential.']],
      dis: [['Large constants', 'Slow in practice.'], ['Complex code', 'Many pointers.'], ['Amortized only', 'Spikes.']],
      lim: [['Memory per node', 'Degree, mark, 4 pointers.'], ['Cache-unfriendly', 'Linked lists.'], ['Hard to parallelise', 'Shared root list.']],
      apps: [['Dijkstra', ''], ['Prim', ''], ['Network flow', ''], ['Teaching amortization', '']]
    },
    J: {
      defs: [['ChildCut', `True if the node has ${kw('lost a child')} since becoming a child.`], ['Cascading cut', `Cut ${kw('marked ancestors')} after a cut.`], ['Degree bound', `Degree k ⇒ ≥ ${kw('F_{k+2}')} nodes.`]],
      two: [['What does ChildCut record?', '<p>One child already lost.</p>'], ['Why cascade cuts?', '<p>Keep subtree sizes Fibonacci-large.</p>'], ['Amortized cost of decrease-key?', '<p>O(1).</p>']],
      five: [['Perform decrease-key on a given Fibonacci heap showing ChildCut values.', '<p>Cut, cascade, mark.</p>'], ['Perform delete-min on the result.', '<p>Spill children, pairwise combine.</p>']],
      ten: [['Describe Fibonacci heaps, all operations including cascading cuts, the degree bound and the amortized analysis.', '<p>Full answer.</p>']],
      numerical: [['Cuts when decreasing 23 → 3 here?', '<div class="calc"><span class="hl">3</span></div>'], ['F₇ (min size at degree 5)?', '<div class="calc"><span class="hl">13</span></div>'], ['Trees after delete-min here?', '<div class="calc"><span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>Cut: 2.</li><li>Cascade + ChildCut labels: 4.</li><li>Delete-min combine: 4.</li></ul>',
      keywords: ['Fibonacci heap', 'root list', 'min pointer', 'degree', 'ChildCut', 'mark', 'cut', 'cascading cut', 'decrease-key', 'delete-min', 'pairwise combine', 'arbitrary delete', 'F_{k+2}', 'golden ratio', 'amortized']
    },
    K: [
      { t: 'num', q: 'Minimum number of nodes in a Fibonacci-heap tree whose root has degree 4?', a: 8, tol: 0, why: 'F₆.' },
      { t: 'num', q: 'In the worked example, how many roots are cut in total when 23 is decreased to 3?', a: 3, tol: 0, why: '3, 18, 11.' },
      { t: 'num', q: 'Worked example: how many roots are in the root list right after decreasing 23 to 3?', a: 6, tol: 0, why: '2, 5, 10 plus 3, 18, 11.' },
      { t: 'mcq', q: 'During a cascading cut, a parent with ChildCut = false…', o: ['gets ChildCut = true and the cascade stops', 'is cut', 'is deleted', 'swaps with its child'], a: 0, why: 'First strike.', no: [null, 'Only if true.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: a node’s ChildCut is set to false when it becomes a child during combining.', a: true, why: 'Fresh child.' },
      { t: 'tf', q: 'True or false: Fibonacci heaps are usually the fastest priority queue in practice.', a: false, why: 'Large constants.' },
      { t: 'fill', q: 'A degree-k node in a Fibonacci heap has at least F_{____} descendants (including itself).', a: ['k+2', 'k + 2'], why: 'Fibonacci bound.' },
      { t: 'match', q: 'Match the operation to its amortized cost.', o: [['Insert', 'O(1)'], ['Decrease-key', 'O(1)'], ['Delete-min', 'O(log n)'], ['Meld', 'O(1)']], why: 'Costs.' },
      { t: 'scn', q: 'You decrease a key; its parent is a root. What happens?', o: ['Cut the node; stop (roots have no ChildCut)', 'Cut the root too', 'Mark the root', 'Nothing'], a: 0, why: 'Roots stop the cascade.', no: [null, 'No.', 'Undefined for roots.', 'Order broken → cut.'] },
      { t: 'order', q: 'Order decrease-key(x, k) when k < parent key.', o: ['Set key', 'Cut x to the root list', 'Inspect parent’s ChildCut', 'Cut marked parents upward', 'Mark the first unmarked non-root ancestor'], why: 'Procedure.' }
    ],
    L: { scenario: 'Perform decrease-key and delete-min on a Fibonacci heap.', model: '<p>“A Fibonacci heap is a lazy forest of heap-ordered trees with a min pointer; each node has a degree and a <b>ChildCut</b> bit. <b>Decrease-key</b> lowers the key; if order breaks, <b>cut</b> the subtree to the root list, then <b>cascade</b>: a marked parent is cut too, the first unmarked non-root parent is marked. Decreasing 23 to 3 cuts 3, then 18 and 11 (marked), and marks 9. <b>Delete-min</b> removes 2, spills its children, and <b>pairwise combines</b> equal degrees, here leaving roots of degree 0, 1, 2, 3 with min 3. Cascading cuts guarantee degree-k subtrees have ≥ F<sub>k+2</sub> nodes, so degree ≤ log<sub>φ</sub> n; amortized: decrease-key O(1), delete-min O(log n).”</p>', checklist: ['Structure', 'ChildCut', 'Cut', 'Cascade', 'Delete-min', 'Combine', 'Degree bound', 'Costs'] },
    M: {
      myths: [['Marks apply to roots.', 'Undefined for roots.', ''], ['Decrease-key sifts up.', 'It cuts.', ''], ['Every cut cascades to the root.', 'Stops at the first unmarked node.', ''], ['Fibonacci heaps are always fastest.', 'Rarely in practice.', ''], ['Delete-min is O(1).', 'O(log n) amortized.', '']],
      sheet: { def: 'Lazy heap with cuts and marks.', flow: 'decrease: cut → cascade → mark · delete-min: spill → combine', points: ['ChildCut true = lost a child.', 'Second loss ⇒ cut.', 'Roots stop cascade.', 'Combine equal degrees.', 'Size ≥ F_{k+2}.', 'Decrease-key O(1) am.'], keywords: ['ChildCut', 'cascading cut', 'combine', 'decrease-key'], formula: 'max degree ≤ log_φ n' }
    }
  });
})();
