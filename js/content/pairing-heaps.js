/* VisualCS content — pairing heaps: a single multiway heap-ordered tree, compare-link meld, O(1) insert, two-pass remove-min (left-to-right pairing, then right-to-left melding), multipass as an alternative, decrease-key by cutting, and amortized behaviour vs Fibonacci heaps (sections A–M). Simulation: js/viz/pairing-heaps.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('pairing-heaps', {
    tagline: 'A <b>pairing heap</b> is one heap-ordered tree with any number of children per node. <b>Meld</b> compares the two roots and makes the loser the winner’s leftmost child, so insert is O(1). <b>Remove-min</b> deletes the root and rebuilds from its children in <b>two passes</b>: first pair them up left to right, then meld the pairs right to left. It is simple, fast in practice and O(log n) amortized.',
    A: {
      what: '<p>A <b>min pairing heap</b> is a single multiway tree in which every node’s key is ≤ its children’s keys. It is usually stored as a binary tree, with left child = first child and right = next sibling.</p><p><b>Compare-link (meld)</b> of two trees: the root with the larger key becomes the <b>leftmost child</b> of the smaller root. This is O(1).</p><p><b>Operations:</b></p><ul><li><b>Insert(x)</b>: meld with a single node x. O(1).</li><li><b>Find-min</b>: the root. O(1).</li><li><b>Meld</b>: compare-link the roots. O(1).</li><li><b>Remove-min, two-pass:</b><ol><li>Delete the root, leaving its subtrees S₁, S₂, …, S<sub>k</sub> in order.</li><li><b>Pass 1</b>, left to right: meld S₁ with S₂, S₃ with S₄, and so on. An odd one out stays as it is.</li><li><b>Pass 2</b>, right to left: start from the last tree and meld each earlier one into the accumulated tree.</li></ol></li><li><b>Multipass</b> is an alternative: keep a FIFO queue of trees and meld the front two until one remains. It is simpler but has weaker bounds.</li><li><b>Decrease-key(x)</b>: cut x’s subtree from its parent, lower the key and meld it with the root.</li><li><b>Arbitrary remove(x)</b>: cut x’s subtree, remove-min on it, and meld the result back.</li></ul><p><b>Worked example</b> (min heap). Inserting 30, 45, 22, 50, 12, 55, 60, 52, 18 gives root 12 with children, leftmost first, 18, 52, 60, 55 and 22, where 22 has children 50 and 30[45].</p><ul><li>Pass 1 pairs (18, 52) → 18 and (60, 55) → 55, and leaves 22 alone.</li><li>Pass 2 melds 55 into 22 → 22, then 18 into 22 → <b>18</b>.</li><li>The new root is 18, with children 22 and 52.</li></ul><p><b>Complexity:</b></p><ul><li>Insert and meld are O(1).</li><li>Remove-min is O(log n) amortized.</li><li>Decrease-key is O(log n) amortized proven, conjectured o(log n), with a known lower bound of Ω(log log n).</li></ul><p>Despite the weaker theory, experiments show pairing heaps beating Fibonacci heaps in practice.</p>',
      why: 'Pairing heaps give near-Fibonacci performance with a fraction of the code and memory, which is why libraries use them for graph algorithms and schedulers.',
      problem: 'A simple self-adjusting meldable priority queue with fast insert, meld and decrease-key in practice.',
      where: 'GNU libstdc++ pb_ds pairing heap, Boost pairing_heap, Dijkstra/Prim implementations, event queues.',
      happens: 'Insert: compare-link → remove-min: drop root, pass 1 pair left→right, pass 2 meld right→left → new root.',
      model: '<b>A knockout tournament replayed after the champion retires:</b> the remaining contenders play in neighbouring pairs, then the pair winners are folded in from the right until a new champion stands.',
      outcomes: ['Describe the multiway tree and its binary representation.', 'Perform compare-link and insert.', 'Run two-pass remove-min step by step.', 'Contrast multipass.', 'Implement decrease-key by cut and meld.', 'Compare with Fibonacci heaps.']
    },
    B: {
      title: 'The scheduler that got faster by doing less',
      story: 'A job scheduler’s team replaced its Fibonacci heap with a pairing heap of about one tenth the code. Inserts became single comparisons. When the most urgent job was dispatched, its waiting children were paired off and folded back into one tree in two sweeps. Benchmarks on real workloads, with many priority bumps, ran faster, because there were no marks, degree tables or circular lists to maintain.',
      life: [['🏆', 'Champion retires', 'Remove-min.'], ['🤝', 'Pair off neighbours', 'Pass 1.'], ['🪭', 'Fold from the right', 'Pass 2.'], ['🥊', 'Challenge the champ', 'Compare-link.'], ['📌', 'Promote a ticket', 'Decrease-key.']],
      tech: [['Boost', 'pairing_heap', ''], ['libstdc++', 'pb_ds pairing_heap_tag', ''], ['Graph algorithms', 'Fast decrease-key', ''], ['Network simulators', 'Event queues', '']],
      map: [['Champion', 'Root', ''], ['Challenger', 'Melded tree', ''], ['Neighbour bouts', 'Pass 1', ''], ['Fold-in', 'Pass 2', '']],
      reality: 'Pairing heaps were introduced in 1986 as a simpler self-adjusting alternative to Fibonacci heaps; their exact decrease-key complexity was an open problem for decades.'
    },
    C: {
      intro: 'Compare-link and two-pass remove-min.',
      math: `<div class="formula">link(A, B): larger root → leftmost child of smaller root · O(1)</div>
        <div class="formula">remove-min: S₁…S_k → pass 1: (S₁S₂)(S₃S₄)… → pass 2: right-to-left meld</div>
        <div class="formula">insert/meld O(1) · remove-min O(log n) am. · decrease-key O(log n) am. (lower bound Ω(log log n))</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Two-pass remove-min', desc: 'Pairing then folding.',
        nodes: [['r', 10, 90, 180, 60, 'Delete root', 'subtrees S₁…S_k', 'red'], ['p', 250, 90, 260, 60, 'Pass 1 (left → right)', 'meld S₁S₂, S₃S₄, …', 'blue'], ['q', 570, 90, 260, 60, 'Pass 2 (right → left)', 'fold into last tree', 'green'], ['n', 890, 90, 200, 60, 'New root', 'heap restored', 'purple']],
        edges: [['r', 'p', ''], ['p', 'q', ''], ['q', 'n', '']]
      },
      legend: [['red', 'Delete'], ['blue', 'Pairing'], ['green', 'Folding'], ['purple', 'Result']]
    },
    D: {
      intro: 'Insert keys one at a time and watch each compare-link: either the new key becomes a child of the root, or the old root becomes its child. Then remove the minimum and follow pass 1 pairing the root’s children left to right, and pass 2 folding them right to left into the new tree. The slider picks how many keys are inserted.',
      whatif: 'Why does a single right-to-left or left-to-right pass of melds give much worse amortized bounds than two passes?',
      reality: 'Benchmarks often find pairing heaps the fastest pointer-based heap for Dijkstra on sparse graphs.'
    },
    E: [
      ['Structure', 'One multiway heap-ordered tree.', 'Simplicity.', 'child-sibling links', 'Nodes', 'Tree', 'Link.'],
      ['Compare-link', 'Loser → leftmost child.', 'O(1) meld.', '12 adopts 22', 'Two trees', 'One tree', 'Insert.'],
      ['Insert', 'Meld with a singleton.', 'O(1).', '9 inserts', 'Key', 'Tree', 'Remove.'],
      ['Pass 1', 'Pair children left → right.', 'Halve the count.', '(18,52), (60,55), 22', 'Subtrees', 'Pairs', 'Pass 2.'],
      ['Pass 2', 'Meld right → left.', 'One tree.', 'root 18', 'Pairs', 'Heap', 'Decrease.'],
      ['Decrease-key & costs', 'Cut and meld; amortized bounds.', 'Practice vs theory.', 'O(log n) am.', 'Node', 'Heap', 'Use.']
    ],
    F: [
      { term: 'Pairing heap', alias: ['pairing heap', 'two-pass pairing heap'], def: 'A heap-ordered multiway tree with compare-link meld and two-pass remove-min.', purpose: 'Simple fast meldable PQ.', how: 'Child-sibling binary representation.', example: 'Root 12 with five children.', related: 'Two-pass', deep: '<p>Self-adjusting, like splay trees.</p>' },
      { term: 'Compare-link', alias: ['compare-link', 'link', 'meld'], def: 'Make the root with the larger key the leftmost child of the other.', purpose: 'O(1) meld and insert.', how: 'One comparison.', example: '12 adopts 22.', related: 'Pairing heap', deep: '<p>Leftmost placement matters for the analysis.</p>' },
      { term: 'Two-pass remove-min', alias: ['two-pass', 'two pass', 'remove-min', 'delete-min'], def: 'Pair subtrees left to right, then meld right to left.', purpose: 'Rebuild after removing the root.', how: 'Pass 1 then pass 2.', example: 'New root 18.', related: 'Multipass', deep: '<p>O(log n) amortized.</p>' },
      { term: 'Multipass', alias: ['multipass', 'multi-pass', 'fifo pairing'], def: 'Repeatedly meld the first two trees of a FIFO queue.', purpose: 'Alternative remove-min.', how: 'Until one tree.', example: 'Queue of subtrees.', related: 'Two-pass remove-min', deep: '<p>Weaker proven bounds.</p>' },
      { term: 'Decrease-key (pairing)', alias: ['decrease-key', 'decrease key'], def: 'Cut the node’s subtree, lower the key, meld with the root.', purpose: 'Graph algorithms.', how: 'Cut + compare-link.', example: 'Promote a job.', related: 'Compare-link', deep: '<p>Amortized complexity between Ω(log log n) and O(2^{2√(log log n)}).</p>' },
      { term: 'Child-sibling representation', alias: ['child-sibling', 'left-child right-sibling', 'binary representation'], def: 'Store a multiway tree with first-child and next-sibling pointers.', purpose: 'Constant-size nodes.', how: 'Left = child, right = sibling.', example: 'Pairing heap nodes.', related: 'Pairing heap', deep: '<p>Add a back pointer for decrease-key.</p>' },
      { term: 'Self-adjusting heap', alias: ['self-adjusting', 'self adjusting heap'], def: 'A heap with no balance information that restructures during operations.', purpose: 'Simplicity with amortized bounds.', how: 'Pairing, skew heaps.', example: 'No ranks or marks.', related: 'Pairing heap', deep: '<p>Analysis by potential functions.</p>' }
    ],
    G: function () {
      const D = VCS.ads, B = D.pairingBuild(D.PSEQ), r = D.pairingRemoveMin(B.h);
      return {
        intro: `Insert ${D.PSEQ.join(', ')} into an empty min pairing heap, then remove-min.`,
        steps: [
          ['Inserts', `<div class="calc">${B.snaps.map(s => `+${s.k} → root ${s.h.k}`).join(' · ')}</div>`],
          ['Before remove', `<div class="calc">root ${B.h.k}; children (left to right) ${B.h.c.map(c => c.k).join(', ')}</div>`],
          ['Pass 1', `<div class="calc">${r.log.filter(l => l.startsWith('pass 1')).join('<br>')} → [${r.pass1.join(', ')}]</div>`],
          ['Pass 2', `<div class="calc">${r.log.filter(l => l.startsWith('pass 2')).join('<br>')}</div>`],
          ['Result', `<div class="calc">removed ${r.min}; new root ${r.h.k} with children ${r.h.c.map(c => c.k).join(', ')}</div>`]
        ],
        result: '<p>Five subtrees became three after pass 1 and one after pass 2, with 18 as the new minimum.</p>',
        interpret: 'Each remove-min roughly halves the root’s fan-out, which is where the O(log n) amortized bound comes from.',
        tryit: ['How many melds does two-pass do for k = 7 subtrees?', '<div class="calc">pass 1: 3, pass 2: 3 → <span class="hl">6</span> = k − 1</div>'],
        verify: { root: B.h.k, kids: B.h.c.map(c => c.k), pass1: r.pass1, min: r.min, root2: r.h.k, kids2: r.h.c.map(c => c.k), melds: r.log.length - 1 }
      };
    },
    H: {
      tables: [
        { title: 'Pairing vs Fibonacci', head: ['Aspect', 'Pairing heap', 'Fibonacci heap'], rows: [['Structure', 'One tree', 'Root list'], ['Extra fields', 'None', 'Degree, mark'], ['Insert', 'O(1)', 'O(1)'], ['Remove-min', 'O(log n) am.', 'O(log n) am.'], ['Decrease-key', 'O(log n) am. (Ω(log log n))', 'O(1) am.'], ['Practice', 'Usually faster', 'Large constants']] },
        { title: 'Two-pass on the example', head: ['Step', 'Trees'], rows: [['After deleting 12', '18, 52, 60, 55, 22'], ['Pass 1', '18[52], 55[60], 22'], ['Pass 2: 55 into 22', '18[52], 22[55, …]'], ['Pass 2: 18 into 22', '18[22, 52]']] },
        { title: 'Remove-min variants', head: ['Variant', 'Method', 'Bound'], rows: [['Two-pass', 'Pair L→R, fold R→L', 'O(log n) am.'], ['Multipass', 'FIFO melds', 'O(log n) am. (weaker constants)'], ['One-pass', 'Fold only', 'Can be Θ(n) am.']] }
      ],
      choose: { options: ['Pairing heap', 'Fibonacci heap', 'Binary heap'], questions: [['Library PQ with frequent melds and decrease-keys, speed matters', [3, 1, 0], [1, 0, 0], 'Pairing.'], ['Textbook proof of O(1) decrease-key', [0, 3, 0], [0, 1, 0], 'Fibonacci.'], ['No melds, array storage', [0, 0, 3], [0, 0, 1], 'Binary.']] }
    },
    I: {
      adv: [['Very simple', 'Few lines.'], ['Fast in practice', 'Benchmarks.'], ['O(1) insert/meld', 'One comparison.'], ['No extra fields', 'Compact.']],
      dis: [['Bounds only amortized', 'Spikes possible.'], ['Decrease-key not O(1)', 'Proven lower bound.'], ['Pointer-based', 'Cache misses.']],
      lim: [['Wide root after many inserts', 'First remove-min costly.'], ['Analysis subtle', 'Open problems.'], ['Needs parent pointers for decrease-key', 'Memory.']],
      apps: [['Dijkstra/Prim', ''], ['Schedulers', ''], ['Event queues', ''], ['Libraries (Boost)', '']]
    },
    J: {
      defs: [['Compare-link', `Larger root becomes ${kw('leftmost child')}.`], ['Two-pass', `Pair ${kw('left to right')}, meld ${kw('right to left')}.`], ['Pairing heap', `${kw('Single')} heap-ordered multiway tree.`]],
      two: [['How is insert done?', '<p>Compare-link with a singleton.</p>'], ['What does pass 1 do?', '<p>Melds neighbouring subtrees.</p>'], ['Decrease-key?', '<p>Cut, lower, meld with root.</p>']],
      five: [['Insert a given key sequence into an empty pairing heap, showing each step.', '<p>Compare-link each time.</p>'], ['Perform two-pass remove-min on a given heap.', '<p>Pass 1, then pass 2.</p>']],
      ten: [['Describe pairing heaps, all operations, two-pass vs multipass, complexities and practical comparison with Fibonacci heaps.', '<p>Full answer.</p>']],
      numerical: [['New root after removing 12 here?', '<div class="calc"><span class="hl">18</span></div>'], ['Trees after pass 1 (5 subtrees)?', '<div class="calc"><span class="hl">3</span></div>'], ['Melds for k subtrees?', '<div class="calc"><span class="hl">k − 1</span></div>']],
      marks: '<ul class="mb-0"><li>Inserts: 4.</li><li>Pass 1: 3.</li><li>Pass 2: 3.</li></ul>',
      keywords: ['pairing heap', 'multiway tree', 'compare-link', 'leftmost child', 'insert O(1)', 'meld', 'remove-min', 'two-pass', 'pass 1', 'pass 2', 'multipass', 'decrease-key', 'child-sibling', 'self-adjusting', 'amortized']
    },
    K: [
      { t: 'num', q: 'Two-pass remove-min on a root with 7 subtrees: total melds?', a: 6, tol: 0, why: '3 + 3.' },
      { t: 'num', q: 'Worked example: number of trees after pass 1 (5 subtrees)?', a: 3, tol: 0, why: '(18,52), (60,55), 22.' },
      { t: 'num', q: 'Comparisons needed to insert into a pairing heap?', a: 1, tol: 0, why: 'One compare-link.' },
      { t: 'mcq', q: 'In compare-link, the tree with the larger root becomes…', o: ['the leftmost child of the other root', 'the rightmost child', 'a sibling of the root', 'discarded'], a: 0, why: 'Leftmost.', no: [null, 'Leftmost by convention.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: pass 2 of two-pass remove-min melds from right to left.', a: true, why: 'Fold from the last tree.' },
      { t: 'tf', q: 'True or false: pairing heaps have proven O(1) amortized decrease-key.', a: false, why: 'Ω(log log n) lower bound.' },
      { t: 'fill', q: 'Pairing heaps store their multiway tree using first-child and next-____ pointers.', a: ['sibling'], why: 'Child-sibling.' },
      { t: 'match', q: 'Match the operation to its method.', o: [['Insert', 'compare-link with a single node'], ['Meld', 'compare-link the roots'], ['Remove-min', 'two-pass pairing'], ['Decrease-key', 'cut subtree and meld with root']], why: 'Operations.' },
      { t: 'scn', q: 'A library needs a fast, simple meldable heap with frequent decrease-key. Choose:', o: ['Pairing heap', 'Sorted linked list', 'AVL tree', 'Unsorted array'], a: 0, why: 'Practical winner.', no: [null, 'O(n) insert.', 'No O(1) meld.', 'O(n) remove-min.'] },
      { t: 'order', q: 'Order two-pass remove-min.', o: ['Remove the root', 'Pass 1: meld subtree pairs left to right', 'Pass 2: meld results right to left', 'The final tree is the heap'], why: 'Steps.' }
    ],
    L: { scenario: 'Insert into and remove-min from a pairing heap.', model: '<p>“A min pairing heap is one heap-ordered multiway tree. <b>Compare-link</b> makes the larger root the leftmost child of the smaller: insert and meld are O(1). Inserting 30, 45, 22, 50, 12, 55, 60, 52, 18 gives root 12 with children 18, 52, 60, 55, 22. <b>Two-pass remove-min</b>: delete 12; <b>pass 1</b> melds neighbours left to right: (18,52)→18, (60,55)→55, 22 alone; <b>pass 2</b> folds right to left: 55 into 22 → 22, then 18 into 22 → <b>18</b>. Remove-min is O(log n) amortized; decrease-key cuts the subtree and melds it with the root. Pairing heaps are simpler and usually faster than Fibonacci heaps in practice.”</p>', checklist: ['Structure', 'Compare-link', 'Insert sequence', 'Pass 1', 'Pass 2', 'Result', 'Decrease-key', 'Complexity'] },
    M: {
      myths: [['Pass 2 goes left to right.', 'Right to left.', ''], ['Pairing heaps are binary heaps.', 'Multiway, single tree.', ''], ['Insert is O(log n).', 'O(1).', ''], ['Decrease-key is O(1) proven.', 'Not proven; lower bound Ω(log log n).', ''], ['Need degree tables.', 'No extra fields.', '']],
      sheet: { def: 'One heap-ordered multiway tree.', flow: 'link: loser → leftmost child · remove-min: pair L→R, fold R→L', points: ['Insert O(1).', 'Meld O(1).', 'Remove-min O(log n) am.', 'Two-pass > one-pass.', 'Decrease-key: cut + meld.', 'Fast in practice.'], keywords: ['pairing heap', 'compare-link', 'two-pass', 'multipass'], formula: 'melds per remove-min = k − 1' }
    }
  });
})();
