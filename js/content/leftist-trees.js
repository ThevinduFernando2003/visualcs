/* VisualCS content — height-biased leftist trees: the s-value (shortest path to an external node), the leftist property that keeps the right path ≤ log₂(n+1), meld down the right spines with child swaps, and insert / delete-min as melds (sections A–M). Simulation: js/viz/leftist-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('leftist-trees', {
    tagline: 'A <b>leftist tree</b> is a heap-ordered binary tree in which every left child’s <b>s-value</b> (distance to the nearest empty spot) is at least the right child’s. This keeps the <b>right path short</b> (≤ log₂(n+1)), so two heaps <b>meld</b> in O(log n) by walking down their right spines. Insert and delete-min are both just melds.',
    A: {
      what: '<p>A <b>meldable priority queue</b> supports insert, delete-min and <b>meld</b> (combine two queues). An array heap needs O(n) to meld; a <b>leftist tree</b> does it in O(log n).</p><p><b>Definitions:</b></p><ul><li>Imagine <b>external nodes</b> in place of every missing child.</li><li><b>s(x)</b> is the length of the shortest path from x to an external node: s(external) = 0 and s(x) = 1 + min(s(left), s(right)).</li><li>A <b>height-biased leftist tree (HBLT)</b> has s(left(x)) ≥ s(right(x)) at every node. So s(x) = 1 + s(right(x)), and the rightmost path is a shortest root-to-external path.</li><li>A <b>min</b> leftist tree is also <b>heap-ordered</b>: every key ≤ its children’s keys.</li></ul><p><b>Key facts:</b></p><ul><li>A subtree rooted at x has at least 2<sup>s(x)</sup> − 1 nodes.</li><li>So the right path has length s(root) ≤ log₂(n + 1).</li></ul><p><b>Meld(A, B)</b> works recursively along the right paths:</p><ol><li>Make the root with the smaller key the result root.</li><li>Meld its right subtree with the other tree.</li><li>On the way back up, <b>swap the children</b> wherever s(left) &lt; s(right), and set s = s(right) + 1.</li></ol><p>Each step goes down one right path, so the cost is O(log m + log n).</p><p><b>Insert(x)</b> = meld(tree, single node x). <b>Delete-min</b> = remove the root and meld its two subtrees. Both take O(log n). <b>Initialize</b> from n keys in O(n) by putting n singletons in a FIFO queue and repeatedly melding the front two.</p><p>Worked example: inserting 12, 7, 20, 3, 15, 9, 25, 5 gives root 3 with s = 2.</p><ul><li>Insert(4) melds 4 into the right spine at 5: 4 &lt; 5, so 4 takes 5 as a child, and the children are swapped because s(left) was smaller.</li><li>Delete-min removes 3 and melds its subtrees, which are rooted at 7 and 5. 5 becomes the new root.</li></ul><p>A <b>weight-biased</b> variant (WBLT) uses subtree sizes instead of s and can meld top-down in one pass.</p>',
      why: 'Event simulation, graph algorithms and schedulers often merge priority queues; leftist trees make meld as cheap as insert, with simple pointer code.',
      problem: 'Support insert, delete-min and meld of priority queues, all in O(log n), with an explicit pointer structure.',
      where: 'Mergeable priority queues in functional languages, discrete-event simulators, branch-and-bound, as a building block before pairing/Fibonacci heaps.',
      happens: 'Compare roots → recurse into the smaller root’s right subtree → swap children where s(left) < s(right) → update s on the way back.',
      model: '<b>Zipping two lists down their short side:</b> each tree keeps its short side on the right, so merging only ever walks down two short right edges, like zipping two short zippers instead of two long ones.',
      outcomes: ['Compute s-values.', 'State and use the leftist property.', 'Meld two leftist trees.', 'Insert and delete-min by melding.', 'Bound the right path by log₂(n+1).', 'Initialise in O(n).']
    },
    B: {
      title: 'Merging two hospital queues',
      story: 'When two wards merged their triage lists overnight, the system had to combine two priority queues of patients ordered by urgency. Copying one array heap into the other was linear in the total and stalled the system at peak load. Switching to leftist trees made the merge walk only two right spines of about log₂ n nodes each. Merging lists of 50,000 patients took about 32 steps instead of 50,000.',
      life: [['🤐', 'Zipping short zippers', 'Right spines.'], ['🏥', 'Merging triage lists', 'Meld.'], ['📚', 'Two sorted piles', 'Smallest on top.'], ['🌳', 'Lopsided tree', 'Heavy left.'], ['🚶', 'Shortest exit', 's-value.']],
      tech: [['Functional PQs', 'Immutable melds', ''], ['Event simulation', 'Merge event lists', ''], ['Branch and bound', 'Merge frontiers', ''], ['Textbook baseline', 'Before Fibonacci heaps', '']],
      map: [['Short side', 'Right path', ''], ['Distance to exit', 's(x)', ''], ['Zip', 'Meld', ''], ['Swap sides', 'Child swap', '']],
      reality: 'Leftist heaps are a classic exercise in purely functional data structures because melding never needs to mutate shared nodes.'
    },
    C: {
      intro: 's-values, the leftist property and meld.',
      math: `<div class="formula">s(ext) = 0 · s(x) = 1 + min(s(L), s(R)) · leftist: s(L) ≥ s(R) ⇒ s(x) = 1 + s(R)</div>
        <div class="formula">n ≥ 2^{s(root)} − 1 ⇒ right path ≤ log₂(n+1)</div>
        <div class="formula">meld = O(log m + log n) · insert = meld(T, {x}) · deleteMin = meld(L, R)</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Meld along right spines', desc: 'Recursive meld.',
        nodes: [['a', 10, 90, 180, 60, 'Tree A', 'root a', 'blue'], ['b', 10, 170, 180, 60, 'Tree B', 'root b', 'green'], ['c', 260, 120, 240, 60, 'Smaller root wins', 'keep its left subtree', 'purple'], ['r', 560, 120, 240, 60, 'Meld right subtree', 'with the other tree', 'amber'], ['s', 860, 120, 230, 60, 'Swap if s(L) < s(R)', 's = s(R) + 1', 'red']],
        edges: [['a', 'c', ''], ['b', 'c', ''], ['c', 'r', ''], ['r', 's', ''], ['s', 'r', 'unwind']]
      },
      legend: [['blue', 'Input'], ['purple', 'Root choice'], ['amber', 'Recursion'], ['red', 'Fix-up']]
    },
    D: {
      intro: 'Build a min leftist tree from 12, 7, 20, 3, 15, 9, 25, 5 with s-values shown under every node, then step through Insert(k) as a meld down the right spine, with each child swap highlighted, and Delete-min as the meld of the root’s two subtrees. The slider chooses the key to insert.',
      whatif: 'Why melding along the right path, not the left, keeps the cost logarithmic.',
      reality: 'Skew heaps drop the s-values and always swap children, getting O(log n) amortized instead of worst case.'
    },
    E: [
      ['s-values', 'Distance to nearest external node.', 'Measure balance.', 's(leaf) = 1', 'Tree', 's(x)', 'Leftist.'],
      ['Leftist property', 's(L) ≥ s(R).', 'Short right path.', 'right path ≤ log₂(n+1)', 's-values', 'HBLT', 'Meld.'],
      ['Meld', 'Recurse on right spines.', 'Combine heaps.', 'smaller root wins', 'A, B', 'A ∪ B', 'Swap.'],
      ['Child swaps', 'Restore s(L) ≥ s(R).', 'Keep leftist.', 'swap at 4', 'Unwinding', 'Valid tree', 'Insert.'],
      ['Insert', 'meld(T, {x}).', 'Add a key.', 'insert 4', 'T, x', 'T′', 'Delete.'],
      ['Delete-min', 'meld(L, R).', 'Remove root.', 'new root 5', 'T', 'T′', 'Initialise.']
    ],
    F: [
      { term: 'Leftist tree', alias: ['leftist tree', 'leftist heap', 'hblt', 'height-biased leftist tree'], def: 'A binary tree with s(left) ≥ s(right) at every node.', purpose: 'Fast meld.', how: 'Keep the right path short.', example: 'Min leftist tree for a PQ.', related: 's-value', deep: '<p>WBLT uses subtree weights; both give O(log n) operations.</p>' },
      { term: 's-value', alias: ['s-value', 'shortest path', 'rank', 'null path length', 'npl'], def: 'Length of the shortest path from a node to an external node.', purpose: 'Defines the leftist property.', how: '1 + min(s(L), s(R)).', example: 's(leaf) = 1.', related: 'Leftist tree', deep: '<p>Also called rank or null-path length.</p>' },
      { term: 'Meld', alias: ['meld', 'merge heaps', 'union of heaps'], def: 'Combine two priority queues into one.', purpose: 'Merge queues; implement insert/delete.', how: 'Recurse down right paths, swap children.', example: 'meld(3…, 4).', related: 'Leftist tree', deep: '<p>O(log m + log n) for leftist trees vs O(m + n) for array heaps.</p>' },
      { term: 'Right path', alias: ['right path', 'right spine', 'rightmost path'], def: 'Path from the root following right children.', purpose: 'Bounded by log₂(n+1).', how: 'Leftist property.', example: 'Length 2 for 8 keys.', related: 's-value', deep: '<p>s(root) equals its length.</p>' },
      { term: 'External node', alias: ['external node', 'null node', 'empty subtree'], def: 'Imaginary node replacing each missing child.', purpose: 'Define s(x).', how: 's = 0.', example: 'Children of a leaf.', related: 's-value', deep: '<p>An n-node binary tree has n + 1 external nodes.</p>' },
      { term: 'Meldable priority queue', alias: ['meldable priority queue', 'mergeable heap'], def: 'A priority queue supporting meld efficiently.', purpose: 'Combine queues.', how: 'Leftist, binomial, pairing, Fibonacci heaps.', example: 'Merging event lists.', related: 'Meld', deep: '<p>Fibonacci heaps meld in O(1).</p>' },
      { term: 'Skew heap', alias: ['skew heap', 'self-adjusting heap'], def: 'Leftist-like heap that always swaps children during meld.', purpose: 'Simpler, amortized O(log n).', how: 'No s-values.', example: 'Self-adjusting variant.', related: 'Leftist tree', deep: '<p>Amortized analysis with heavy/light nodes.</p>' }
    ],
    G: function () {
      const D = VCS.ads, T = D.leftistBuild(D.LSEQ), ins = D.leftistInsert(T, 4), del = D.leftistDeleteMin(T);
      return {
        intro: 'Min leftist tree built by inserting 12, 7, 20, 3, 15, 9, 25, 5.',
        steps: [
          ['Build', `<div class="calc">root ${T.k}, s(root) = ${T.s}, right path length ${D.rightPath(T)} ≤ log₂(${D.size(T)}+1) = ${Math.log2(D.size(T) + 1).toFixed(2)}</div>`],
          ['Insert 4', `<div class="calc">${ins.log.join('<br>')}</div>`],
          ['After insert', `<div class="calc">root ${ins.t.k}, valid leftist: ${D.lCheck(ins.t)}</div>`],
          ['Delete-min', `<div class="calc">${del.log.join('<br>')}</div>`],
          ['After delete', `<div class="calc">removed ${del.min}; new root ${del.t.k}, s = ${del.t.s}, valid: ${D.lCheck(del.t)}</div>`]
        ],
        result: '<p>Every operation walked only right spines, and child swaps restored s(L) ≥ s(R).</p>',
        interpret: 'The right path stays logarithmic, so meld, insert and delete-min are all O(log n).',
        tryit: ['Minimum nodes in a leftist tree with s(root) = 4?', '<div class="calc">2⁴ − 1 = <span class="hl">15</span></div>'],
        verify: { root: T.k, s: T.s, rp: D.rightPath(T), n: D.size(T), insRoot: ins.t.k, insLog: ins.log.length, delMin: del.min, delRoot: del.t.k, delS: del.t.s, ok: [D.lCheck(T), D.lCheck(ins.t), D.lCheck(del.t)] }
      };
    },
    H: {
      tables: [
        { title: 'Meldable priority queues', head: ['Structure', 'Insert', 'Delete-min', 'Meld'], rows: [['Array heap', 'O(log n)', 'O(log n)', 'O(n)'], ['Leftist tree', 'O(log n)', 'O(log n)', 'O(log n)'], ['Binomial heap', 'O(1) am.', 'O(log n) am.', 'O(1)'], ['Fibonacci heap', 'O(1)', 'O(log n) am.', 'O(1)'], ['Pairing heap', 'O(1)', 'O(log n) am.', 'O(1)']] },
        { title: 'HBLT vs WBLT', head: ['Aspect', 'HBLT', 'WBLT'], rows: [['Measure', 's-value', 'subtree weight'], ['Property', 's(L) ≥ s(R)', 'w(L) ≥ w(R)'], ['Meld', 'Down then up', 'One top-down pass'], ['Bound', 'right path ≤ log₂(n+1)', 'same']] },
        { title: 'Operations', head: ['Operation', 'How'], rows: [['Insert(x)', 'meld(T, {x})'], ['Delete-min', 'meld(root.L, root.R)'], ['Meld(A, B)', 'Recurse on right spines, swap'], ['Initialise', 'FIFO of singletons, meld pairs: O(n)']] }
      ],
      choose: { options: ['Leftist tree', 'Array heap', 'Fibonacci heap'], questions: [['Frequent melds, simple pointer code, worst-case bounds', [3, 0, 1], [1, 0, 0], 'Leftist.'], ['No melds, compact memory, cache-friendly', [0, 3, 0], [0, 1, 0], 'Array.'], ['Many decrease-keys (Dijkstra on dense graphs)', [0, 0, 3], [0, 0, 1], 'Fibonacci.']] }
    },
    I: {
      adv: [['O(log n) meld', 'Unlike array heaps.'], ['Simple recursion', 'Few cases.'], ['Worst-case bounds', 'Not amortized.'], ['Functional-friendly', 'Path copying.']],
      dis: [['Pointers', 'More memory than arrays.'], ['Slower in practice', 'Cache misses.'], ['No fast decrease-key', 'Use Fibonacci.']],
      lim: [['Unbalanced shape', 'Left side can be long.'], ['s-values to maintain', 'Extra field.'], ['Recursion depth', 'Iterative versions help.']],
      apps: [['Event simulation', ''], ['Branch and bound', ''], ['Functional PQs', ''], ['Merging schedules', '']]
    },
    J: {
      defs: [['s-value', `Shortest distance to an ${kw('external node')}.`], ['Leftist property', `${kw('s(left) ≥ s(right)')} at every node.`], ['Meld', `Combine two heaps by ${kw('recursing on right paths')}.`]],
      two: [['Why is the right path short?', '<p>n ≥ 2^s − 1.</p>'], ['How is insert done?', '<p>meld with a single node.</p>'], ['Cost of meld?', '<p>O(log m + log n).</p>']],
      five: [['Insert a key into a given min leftist tree, showing each step.', '<p>Meld along the right spine, swap where needed.</p>'], ['Delete-min from a given tree.', '<p>Meld the two subtrees.</p>']],
      ten: [['Define HBLTs, prove the right-path bound, describe meld, insert, delete-min and initialisation with complexities.', '<p>Full answer.</p>']],
      numerical: [['s(root) for 8 keys here?', '<div class="calc"><span class="hl">2</span></div>'], ['Min nodes for s = 3?', '<div class="calc"><span class="hl">7</span></div>'], ['Right-path bound for n = 1023?', '<div class="calc"><span class="hl">10</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 3.</li><li>Meld steps: 5.</li><li>Result: 2.</li></ul>',
      keywords: ['leftist tree', 'HBLT', 'WBLT', 's-value', 'external node', 'right path', 'meld', 'child swap', 'insert', 'delete-min', 'initialise', 'O(log n)', 'min heap', 'skew heap', 'meldable priority queue']
    },
    K: [
      { t: 'num', q: 'Minimum number of nodes in a leftist tree whose root has s = 4?', a: 15, tol: 0, why: '2⁴ − 1.' },
      { t: 'num', q: 'Upper bound on the right-path length of a leftist tree with 1023 nodes?', a: 10, tol: 0, why: 'log₂ 1024.' },
      { t: 'num', q: 's-value of a leaf node?', a: 1, tol: 0, why: '1 + min(0, 0).' },
      { t: 'mcq', q: 'Delete-min in a leftist tree is implemented as…', o: ['meld of the root’s two subtrees', 'swap with the last node and sift down', 'rotate right', 'rebuild in O(n)'], a: 0, why: 'Meld.', no: [null, 'Array heap.', 'No.', 'Too slow.'] },
      { t: 'tf', q: 'True or false: in a leftist tree, s(x) = 1 + s(right child of x).', a: true, why: 'Leftist property.' },
      { t: 'tf', q: 'True or false: melding two array heaps takes O(log n).', a: false, why: 'O(n).' },
      { t: 'fill', q: 'During meld, children are swapped whenever s(left) is ____ than s(right).', a: ['smaller', 'less'], why: 'Restore property.' },
      { t: 'match', q: 'Match the operation to its implementation.', o: [['Insert', 'meld with a single node'], ['Delete-min', 'meld the two subtrees'], ['Meld', 'recurse on right paths'], ['Initialise', 'FIFO queue of pairwise melds']], why: 'Operations.' },
      { t: 'scn', q: 'A simulator merges two large event queues every tick. Which structure?', o: ['Leftist tree', 'Sorted array', 'Array binary heap', 'Unsorted list'], a: 0, why: 'O(log n) meld.', no: [null, 'O(n) merge.', 'O(n) meld.', 'Slow delete-min.'] },
      { t: 'order', q: 'Order the steps of meld(A, B).', o: ['Pick the smaller root as result', 'Meld its right subtree with the other tree', 'Swap children if s(L) < s(R)', 'Set s = s(R) + 1'], why: 'Recursive meld.' }
    ],
    L: { scenario: 'Explain leftist trees and perform insert and delete-min.', model: '<p>“A height-biased leftist tree has <b>s(left) ≥ s(right)</b> everywhere, where s is the shortest distance to an external node; with heap order it is a min leftist tree. Since a subtree with s(root) = s has ≥ 2<sup>s</sup> − 1 nodes, the <b>right path ≤ log₂(n+1)</b>. <b>Meld</b>: take the smaller root, meld its right subtree with the other tree, then swap children where s(L) &lt; s(R) and set s = s(R) + 1. <b>Insert</b> = meld with a single node; <b>delete-min</b> = meld the root’s subtrees; all O(log n). Example: from 12, 7, 20, 3, 15, 9, 25, 5, delete-min removes 3 and melds subtrees rooted at 7 and 5, giving root 5.”</p>', checklist: ['s-value', 'Leftist property', 'Right-path bound', 'Meld', 'Swaps', 'Insert', 'Delete-min', 'Complexity'] },
    M: {
      myths: [['Leftist trees are balanced.', 'Often very unbalanced to the left.', ''], ['s-value = height.', 'Shortest path, not longest.', ''], ['Meld walks both whole trees.', 'Only right paths.', ''], ['Insert sifts up like an array heap.', 'It melds.', ''], ['Swaps happen on the way down.', 'On the way back up.', '']],
      sheet: { def: 'Heap-ordered tree with s(L) ≥ s(R).', flow: 'compare roots → recurse right → swap if needed → update s', points: ['s(x) = 1 + s(R).', 'Right path ≤ log₂(n+1).', 'Meld O(log n).', 'Insert = meld.', 'Delete-min = meld(L, R).', 'Init O(n).'], keywords: ['leftist', 's-value', 'meld', 'right path'], formula: 'n ≥ 2^{s(root)} − 1' }
    }
  });
})();
