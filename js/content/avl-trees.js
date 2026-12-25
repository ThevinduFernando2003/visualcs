/* VisualCS content — AVL trees: balance factors, the height bound from minimum-node (Fibonacci-like) trees, insertion with LL, RR, LR and RL rotations identified by the path from the first unbalanced ancestor, deletion with possible repeated rotations, and comparison with red-black trees (sections A–M). Simulation: js/viz/avl-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('avl-trees', {
    tagline: 'An <b>AVL tree</b> is a binary search tree in which every node’s <b>balance factor</b>, height(left) − height(right), is −1, 0 or +1. After an insert, the <b>nearest unbalanced ancestor</b> (balance factor ±2) is fixed by one of four rotations, <b>LL, RR, LR or RL</b>, named by the first two steps from it toward the new node. The height stays below 1.44 log₂ n.',
    A: {
      what: '<p>An <b>AVL tree</b> is a BST with the <b>AVL property</b>: at every node, |height(left) − height(right)| ≤ 1. The <b>balance factor</b> is bf = h(L) − h(R) ∈ {−1, 0, +1}.</p><p><b>Height bound.</b> Let N(h) be the fewest nodes in an AVL tree of height h. Then N(h) = N(h−1) + N(h−2) + 1, with N(1) = 1 and N(2) = 2, giving 1, 2, 4, 7, 12, 20, … This grows like φ<sup>h</sup>, so h &lt; 1.44 log₂(n + 2). Search, insert and delete are all <b>O(log n)</b>.</p><p><b>Insert:</b></p><ol><li>Insert as in a BST.</li><li>Walk back up updating heights. The first node A with bf = ±2 is fixed by a rotation chosen by the first two steps from A toward the new node:</li></ol><ul><li><b>LL</b> (left child’s left subtree): single <b>right</b> rotation at A.</li><li><b>RR</b>: single <b>left</b> rotation at A.</li><li><b>LR</b> (left child’s right subtree): left rotation at A’s left child, then right rotation at A. This is a double rotation.</li><li><b>RL</b>: right rotation at A’s right child, then left rotation at A.</li></ul><p>One rotation (single or double) restores the subtree’s original height, so <b>insert needs at most one rotation</b>.</p><p><b>Delete:</b> remove as in a BST, then walk up. Rotations (R0, R1 or R-1 by the sibling’s balance factor) may be needed at <b>several</b> ancestors, O(log n) in total.</p><p>Worked example: insert 30, 35, 40, 38, 36, 37, 32.</p><ul><li>40 unbalances 30, an RR case, so rotate left and 35 becomes the root.</li><li>36 unbalances 40 (LL), so rotate right and 38 takes 40’s place.</li><li>37 unbalances 35 (RL): a double rotation makes 36 the root.</li><li>32 unbalances 35 (LR): 32 takes 35’s place, with children 30 and 35.</li></ul><p>The final tree is 36 with subtrees 32(30, 35) and 38(37, 40), height 3.</p><p><b>AVL vs red-black:</b></p><ul><li>AVL is more strictly balanced (≤ 1.44 log n vs ≤ 2 log n), so searches are faster.</li><li>Red-black needs O(1) rotations per update, including deletes, so updates are faster.</li></ul>',
      why: 'AVL trees were the first self-balancing BSTs and remain a model answer for keeping search O(log n) under arbitrary insertion order; exam questions trace the rotations step by step.',
      problem: 'Keep a binary search tree balanced so that search, insert and delete stay O(log n) whatever the insertion order.',
      where: 'In-memory indexes and lookup tables with read-heavy workloads, language runtimes, databases (some ordered indexes), teaching balanced trees.',
      happens: 'BST insert → update heights on the way up → first |bf| = 2 node → classify LL/RR/LR/RL → rotate → done.',
      model: '<b>Balancing a mobile sculpture:</b> when one arm hangs two levels lower than the other, you rehang the heavy arm’s middle piece at the top, a rotation, and the whole mobile is level again.',
      outcomes: ['Compute balance factors.', 'Derive N(h) and the height bound.', 'Classify LL/RR/LR/RL cases.', 'Perform single and double rotations.', 'Trace a full insertion sequence.', 'Compare with red-black trees.']
    },
    B: {
      title: 'Sorted input that does not break the tree',
      story: 'A configuration store loaded keys in nearly sorted order, and its plain BST degenerated into a list: lookups took thousands of steps. Switching to an AVL tree, each insert that tipped a node out of balance triggered one rotation. On the sample sequence 30, 35, 40, 38, 36, 37, 32, four rotations kept the height at 3 for 7 keys. With a million sorted keys the AVL height stayed around 20, against a million for the plain BST.',
      life: [['🎐', 'Balancing a mobile', 'Rotations.'], ['⚖️', 'Two-pan scale', 'Balance factor.'], ['🧗', 'Rope team', 'Heights differ ≤ 1.'], ['📚', 'Re-shelving the middle book', 'Double rotation.'], ['🏗️', 'Crane counterweight', 'Restore level.']],
      tech: [['In-memory indexes', 'Read-heavy', ''], ['Language libraries', 'Ordered maps', ''], ['Databases', 'Some index variants', ''], ['Computational geometry', 'Sweep-line status', '']],
      map: [['Arm hangs low', 'bf = ±2', ''], ['Heavy side outer', 'LL / RR', ''], ['Heavy side inner', 'LR / RL', ''], ['Rehang', 'Rotation', '']],
      reality: 'Named after Adelson-Velsky and Landis (1962), AVL trees were the first data structure to guarantee O(log n) worst-case search with dynamic updates.'
    },
    C: {
      intro: 'Balance factors, minimum trees and rotations.',
      math: `<div class="formula">bf(x) = h(L) − h(R) ∈ {−1, 0, 1}</div>
        <div class="formula">N(h) = N(h−1) + N(h−2) + 1 → 1, 2, 4, 7, 12, 20 · h &lt; 1.44 log₂(n+2)</div>
        <div class="formula">LL → rotate right · RR → rotate left · LR → left then right · RL → right then left</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Choosing the rotation', desc: 'From the first unbalanced ancestor A.',
        nodes: [['i', 10, 90, 180, 60, 'BST insert', 'new leaf', 'slate'], ['u', 240, 90, 220, 60, 'Walk up, update h', 'find bf = ±2', 'blue'], ['ll', 520, 10, 260, 50, 'LL / RR', 'single rotation', 'green'], ['lr', 520, 90, 260, 50, 'LR / RL', 'double rotation', 'amber'], ['ok', 520, 170, 260, 50, 'No ±2', 'done', 'slate'], ['d', 840, 90, 250, 60, 'Height restored', 'at most one fix per insert', 'purple']],
        edges: [['i', 'u', ''], ['u', 'll', 'outer'], ['u', 'lr', 'inner'], ['u', 'ok', ''], ['ll', 'd', ''], ['lr', 'd', '']]
      },
      legend: [['blue', 'Detect'], ['green', 'Single'], ['amber', 'Double'], ['purple', 'Result']]
    },
    D: {
      intro: 'Insert keys one at a time with each node’s balance factor shown. When a node reaches ±2 it is highlighted with the case name, LL, RR, LR or RL, and the tree is shown before and after the rotation. A table of minimum-node AVL trees shows how the height bound grows. The slider chooses an extra key to insert at the end.',
      whatif: 'Why does an insertion never need more than one (single or double) rotation, while a deletion may need one at every level?',
      reality: 'Many libraries prefer red-black trees for write-heavy maps; AVL trees win when lookups dominate.'
    },
    E: [
      ['Balance factor', 'h(L) − h(R).', 'Detect imbalance.', 'bf ∈ {−1,0,1}', 'Heights', 'bf', 'Bound.'],
      ['Height bound', 'N(h) recurrence.', 'Guarantee O(log n).', 'N(5) = 12', 'h', 'min nodes', 'Insert.'],
      ['Insert & detect', 'BST insert, walk up.', 'Find A.', '40 unbalances 30', 'Key', 'A, path', 'Classify.'],
      ['Single rotations', 'LL right, RR left.', 'Outer cases.', 'RR at 30', 'A', 'Balanced', 'Double.'],
      ['Double rotations', 'LR, RL.', 'Inner cases.', 'RL at 35', 'A', 'Balanced', 'Delete.'],
      ['Delete & compare', 'Up to log n rotations; vs red-black.', 'Trade-offs.', 'height 3 for 7 keys', 'Tree', 'Choice', 'Use.']
    ],
    F: [
      { term: 'AVL tree', alias: ['avl tree', 'avl', 'height-balanced tree'], def: 'A BST with |h(L) − h(R)| ≤ 1 at every node.', purpose: 'O(log n) operations.', how: 'Rotations after updates.', example: '36 root after 7 inserts.', related: 'Balance factor', deep: '<p>Adelson-Velsky and Landis, 1962.</p>' },
      { term: 'Balance factor', alias: ['balance factor', 'bf', 'balance'], def: 'h(left) − h(right).', purpose: 'Detect imbalance.', how: 'Updated on the path to the root.', example: '±2 triggers a rotation.', related: 'AVL tree', deep: '<p>Stored as 2 bits per node in practice.</p>' },
      { term: 'LL rotation', alias: ['ll rotation', 'right rotation', 'single right rotation', 'll'], def: 'Single right rotation for an insertion into the left child’s left subtree.', purpose: 'Fix outer left imbalance.', how: 'Left child becomes subtree root.', example: 'LL at 40.', related: 'RR rotation', deep: '<p>Mirror of RR.</p>' },
      { term: 'RR rotation', alias: ['rr rotation', 'left rotation', 'single left rotation', 'rr'], def: 'Single left rotation for an insertion into the right child’s right subtree.', purpose: 'Fix outer right imbalance.', how: 'Right child becomes subtree root.', example: 'RR at 30.', related: 'LL rotation', deep: '<p>One pointer swap pattern.</p>' },
      { term: 'LR rotation', alias: ['lr rotation', 'left-right rotation', 'double rotation', 'lr'], def: 'Left rotation at the left child, then right rotation at A.', purpose: 'Fix inner left imbalance.', how: 'Grandchild becomes subtree root.', example: 'LR at 35 (32).', related: 'RL rotation', deep: '<p>Equivalent to one “double rotation” step.</p>' },
      { term: 'RL rotation', alias: ['rl rotation', 'right-left rotation', 'rl'], def: 'Right rotation at the right child, then left rotation at A.', purpose: 'Fix inner right imbalance.', how: 'Grandchild becomes subtree root.', example: 'RL at 35 (37 → 36 root).', related: 'LR rotation', deep: '<p>Mirror of LR.</p>' },
      { term: 'Minimum AVL tree', alias: ['minimum avl tree', 'fibonacci tree', 'n(h)'], def: 'The AVL tree of height h with the fewest nodes.', purpose: 'Prove the height bound.', how: 'N(h) = N(h−1) + N(h−2) + 1.', example: 'N(5) = 12.', related: 'AVL tree', deep: '<p>N(h) = F_{h+2} − 1.</p>' }
    ],
    G: function () {
      const D = VCS.ads, b = D.avlBuild(D.AVLSEQ), s = t => t ? `${t.k}${t.l || t.r ? `(${s(t.l) || '·'}, ${s(t.r) || '·'})` : ''}` : '';
      return {
        intro: `Insert ${D.AVLSEQ.join(', ')} into an empty AVL tree.`,
        steps: b.steps.map(st => [`Insert ${st.k}`, `<div class="calc">${st.rot ? `node ${st.rot.at} unbalanced → <b>${st.rot.type}</b> rotation` : 'no rotation needed'} → ${s(st.after)}</div>`]).concat([['Bound', `<div class="calc">height ${b.t.h} · N(h) for h = 1…6: ${[1, 2, 3, 4, 5, 6].map(D.avlMin).join(', ')} · valid AVL: ${D.avlOk(b.t)}</div>`]]),
        result: `<p>Four rotations (${b.steps.filter(x => x.rot).map(x => x.rot.type).join(', ')}) keep the height at ${b.t.h} with root ${b.t.k}.</p>`,
        interpret: 'Each rotation fixes the first unbalanced ancestor and restores the height of that subtree.',
        tryit: ['Fewest nodes in an AVL tree of height 6?', '<div class="calc">N(6) = 12 + 7 + 1 = <span class="hl">20</span></div>'],
        verify: { rots: b.steps.map(x => x.rot ? `${x.rot.type}@${x.rot.at}` : '-'), root: b.t.k, h: b.t.h, inorder: D.inorder(b.t), ok: D.avlOk(b.t), N: [1, 2, 3, 4, 5, 6].map(D.avlMin) }
      };
    },
    H: {
      tables: [
        { title: 'Rotation cases', head: ['Case', 'New node in', 'Fix'], rows: [['LL', 'left child’s left subtree', 'Rotate right at A'], ['RR', 'right child’s right subtree', 'Rotate left at A'], ['LR', 'left child’s right subtree', 'Left at child, right at A'], ['RL', 'right child’s left subtree', 'Right at child, left at A']] },
        { title: 'Minimum nodes N(h)', head: ['h', '1', '2', '3', '4', '5', '6'], rows: [['N(h)', '1', '2', '4', '7', '12', '20']] },
        { title: 'AVL vs red-black', head: ['Aspect', 'AVL', 'Red-black'], rows: [['Height bound', '≈ 1.44 log₂ n', '2 log₂ n'], ['Rotations per insert', '≤ 1 (single/double)', '≤ 2'], ['Rotations per delete', 'O(log n)', '≤ 3'], ['Best for', 'Lookups', 'Updates']] }
      ],
      choose: { options: ['AVL tree', 'Red-black tree', 'Plain BST'], questions: [['Read-mostly index, fastest searches', [3, 1, 0], [1, 0, 0], 'AVL.'], ['Write-heavy ordered map', [1, 3, 0], [0, 1, 0], 'Red-black.'], ['Random insert order, tiny data, simplicity', [0, 0, 3], [0, 0, 1], 'BST.']] }
    },
    I: {
      adv: [['Strict balance', 'Fast search.'], ['O(log n) worst case', 'All operations.'], ['≤ 1 rotation per insert', 'Cheap.'], ['Simple invariant', 'Heights.']],
      dis: [['Deletes may rotate often', 'Up to log n.'], ['Height bookkeeping', 'Per node.'], ['More rotations than red-black on updates', 'Writes.']],
      lim: [['Not cache-oblivious', 'Pointer chasing.'], ['No bulk ops', 'Join/split complex.'], ['Concurrency', 'Hard to lock-free.']],
      apps: [['Indexes', ''], ['Ordered maps', ''], ['Sweep lines', ''], ['Teaching', '']]
    },
    J: {
      defs: [['Balance factor', `${kw('h(L) − h(R)')} at a node.`], ['AVL property', `Every bf ∈ ${kw('{−1, 0, 1}')}.`], ['Double rotation', `${kw('Two')} single rotations (LR or RL).`]],
      two: [['Identify the rotation for an insert into the right child’s left subtree.', '<p>RL.</p>'], ['How many rotations can an insert need?', '<p>One (single or double).</p>'], ['Height bound of AVL trees?', '<p>&lt; 1.44 log₂(n+2).</p>']],
      five: [['Insert a given key sequence into an empty AVL tree showing each step and balance factor.', '<p>Worked in G.</p>'], ['Derive N(h).', '<p>Recurrence.</p>']],
      ten: [['Define AVL trees, derive the height bound, explain the four rotation cases and trace an insertion sequence.', '<p>Full answer.</p>']],
      numerical: [['N(5)?', '<div class="calc"><span class="hl">12</span></div>'], ['Root after inserting 30, 35, 40?', '<div class="calc"><span class="hl">35</span></div>'], ['Final height for the 7-key example?', '<div class="calc"><span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>Each insert step: 1.</li><li>Correct rotations: 3.</li><li>Final tree: 2.</li></ul>',
      keywords: ['AVL tree', 'balance factor', 'height', 'AVL property', 'N(h)', 'Fibonacci', '1.44 log n', 'LL', 'RR', 'LR', 'RL', 'single rotation', 'double rotation', 'first unbalanced ancestor', 'red-black']
    },
    K: [
      { t: 'num', q: 'Minimum number of nodes in an AVL tree of height 5?', a: 12, tol: 0, why: 'N(5) = 7 + 4 + 1.' },
      { t: 'num', q: 'Insert 30, 35, 40, 38, 36, 37, 32 into an empty AVL tree. Height of the result?', a: 3, tol: 0, why: '36(32(30,35), 38(37,40)).' },
      { t: 'num', q: 'Same sequence: key at the root of the final tree?', a: 36, tol: 0, why: 'After the RL rotation.' },
      { t: 'mcq', q: 'A node becomes unbalanced after inserting into its left child’s right subtree. Fix:', o: ['LR double rotation', 'LL single rotation', 'RR single rotation', 'No rotation'], a: 0, why: 'Inner left.', no: [null, 'Outer case.', 'Wrong side.', 'bf = ±2 must be fixed.'] },
      { t: 'tf', q: 'True or false: an AVL insertion needs at most one single or double rotation.', a: true, why: 'Height restored.' },
      { t: 'tf', q: 'True or false: AVL deletion also needs at most one rotation.', a: false, why: 'Possibly O(log n).' },
      { t: 'fill', q: 'The balance factor is height(left) minus height(____).', a: ['right'], why: 'Definition.' },
      { t: 'match', q: 'Match the case to its fix.', o: [['LL', 'rotate right at A'], ['RR', 'rotate left at A'], ['LR', 'rotate left at child, then right at A'], ['RL', 'rotate right at child, then left at A']], why: 'Cases.' },
      { t: 'scn', q: 'A read-heavy index needs the shortest possible search paths. Choose…', o: ['AVL tree', 'Red-black tree', 'Unbalanced BST', 'Linked list'], a: 0, why: 'Stricter balance.', no: [null, 'Taller up to 2 log n.', 'Can degenerate.', 'O(n).'] },
      { t: 'order', q: 'Order AVL insertion.', o: ['Insert as in a BST', 'Update heights walking up', 'Find the first node with bf = ±2', 'Classify LL/RR/LR/RL', 'Rotate'], why: 'Procedure.' }
    ],
    L: { scenario: 'Insert a sequence into an AVL tree, naming each rotation.', model: '<p>“An AVL tree is a BST with balance factor h(L) − h(R) ∈ {−1, 0, 1}. Minimum nodes N(h) = N(h−1) + N(h−2) + 1 gives h &lt; 1.44 log₂(n+2). On insert, walk up to the first node with |bf| = 2 and classify by the path to the new node: LL → right rotation, RR → left, LR → left at the child then right, RL → right at the child then left. For 30, 35, 40, 38, 36, 37, 32: 40 → <b>RR</b> at 30 (root 35); 36 → <b>LL</b> at 40; 37 → <b>RL</b> at 35 (root 36); 32 → <b>LR</b> at 35. Final: 36(32(30,35), 38(37,40)), height 3. One rotation per insert; deletes may need several.”</p>', checklist: ['Balance factor', 'Height bound', 'Find A', 'Classify', 'Rotations', 'Trace', 'Final tree', 'Delete note'] },
    M: {
      myths: [['AVL trees are perfectly balanced.', 'Heights may differ by 1.', ''], ['Rotate at the new node.', 'At the first unbalanced ancestor.', ''], ['LR means left then right at A.', 'Left at the child, right at A.', ''], ['Insert may cascade rotations.', 'At most one fix.', ''], ['AVL beats red-black everywhere.', 'Updates cost more.', '']],
      sheet: { def: 'BST with |bf| ≤ 1.', flow: 'insert → walk up → first ±2 → LL/RR/LR/RL → rotate', points: ['bf = h(L) − h(R).', 'N(h) = N(h−1)+N(h−2)+1.', 'h < 1.44 log₂ n.', 'Outer: single.', 'Inner: double.', 'Insert ≤ 1 fix.'], keywords: ['AVL', 'balance factor', 'rotation', 'LR'], formula: 'N(h) = N(h−1) + N(h−2) + 1' }
    }
  });
})();
