/* VisualCS content — randomly built BSTs and treaps: why BST height matters, random permutation insertion and its expected O(lg n) height, treaps as BST-by-key plus heap-by-priority, uniqueness, insertion by leaf insert then rotate up, deletion by rotating down, rotations, and expected costs (sections A–M). Simulation: js/viz/treaps.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Nodes: { key, pri, l, r } — min-heap on priority. */
  const node = (key, pri) => ({ key, pri, l: null, r: null });
  const rotR = t => { const x = t.l; t.l = x.r; x.r = t; return x; };
  const rotL = t => { const x = t.r; t.r = x.l; x.l = t; return x; };
  /** Insert with rotation log. */
  function insert(t, key, pri, log = []) {
    if (!t) { log.push(`place ${key}:${pri} at a leaf`); return node(key, pri); }
    if (key < t.key) { t.l = insert(t.l, key, pri, log); if (t.l.pri < t.pri) { log.push(`rotate right at ${t.key} (${t.l.key}:${t.l.pri} < ${t.key}:${t.pri})`); t = rotR(t); } }
    else { t.r = insert(t.r, key, pri, log); if (t.r.pri < t.pri) { log.push(`rotate left at ${t.key} (${t.r.key}:${t.r.pri} < ${t.key}:${t.pri})`); t = rotL(t); } }
    return t;
  }
  /** Delete by rotating the node down towards the child with the smaller priority, then clipping the leaf. */
  function remove(t, key, log = []) {
    if (!t) return null;
    if (key < t.key) { t.l = remove(t.l, key, log); return t; }
    if (key > t.key) { t.r = remove(t.r, key, log); return t; }
    if (!t.l && !t.r) { log.push(`clip leaf ${key}`); return null; }
    if (!t.r || (t.l && t.l.pri < t.r.pri)) { log.push(`rotate ${key} down-right (left child ${t.l.key}:${t.l.pri} smaller)`); t = rotR(t); t.r = remove(t.r, key, log); }
    else { log.push(`rotate ${key} down-left (right child ${t.r.key}:${t.r.pri} smaller)`); t = rotL(t); t.l = remove(t.l, key, log); }
    return t;
  }
  const build = (items, log) => items.reduce((t, [k, p]) => insert(t, k, p, log), null);
  /** Plain BST insert (no priorities). */
  function bstInsert(t, key) { if (!t) return node(key, 0); if (key < t.key) t.l = bstInsert(t.l, key); else t.r = bstInsert(t.r, key); return t; }
  const height = t => t ? 1 + Math.max(height(t.l), height(t.r)) : 0;
  const inorder = (t, a = []) => { if (t) { inorder(t.l, a); a.push(t.key); inorder(t.r, a); } return a; };
  const preorder = (t, a = []) => { if (t) { a.push(`${t.key}:${t.pri}`); preorder(t.l, a); preorder(t.r, a); } return a; };
  function valid(t, lo = null, hi = null) { if (!t) return true; if ((lo !== null && !(t.key > lo)) || (hi !== null && !(t.key < hi))) return false; if (t.l && t.l.pri < t.pri) return false; if (t.r && t.r.pri < t.pri) return false; return valid(t.l, lo, t.key) && valid(t.r, t.key, hi); }
  const depthOf = (t, key, d = 0) => !t ? -1 : t.key === key ? d : depthOf(key < t.key ? t.l : t.r, key, d + 1);
  /** Seeded PRNG (mulberry32) for reproducible random permutations. */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /** Average height of BSTs built from random permutations of 1..n. */
  function avgRandomHeight(n, trials = 50, seed = 7) { const r = rng(seed); let s = 0; for (let k = 0; k < trials; k++) s += height(shuffle(Array.from({ length: n }, (_, i) => i + 1), r).reduce(bstInsert, null)); return s / trials; }
  /** The example from CLRS-style treap figures: keys with fixed priorities. */
  const ITEMS = [['G', 4], ['B', 7], ['H', 5], ['A', 10], ['E', 23], ['K', 65], ['I', 73]];
  const NEW = ['C', 25], NEW2 = ['D', 9], NEW3 = ['F', 2];
  VCS.treap = { node, rotL, rotR, insert, remove, build, bstInsert, height, inorder, preorder, valid, depthOf, rng, shuffle, avgRandomHeight, ITEMS, NEW, NEW2, NEW3 };

  VCS.defineTopic('treaps', {
    tagline: 'A BST is only as fast as it is short. Inserting keys in <b>random order</b> gives expected height <b>O(lg n)</b>; a <b>treap</b> gets that even when keys arrive one at a time, by giving each key a random <b>priority</b> and keeping BST order on keys and <b>heap order</b> on priorities.',
    A: {
      what: 'Every basic operation on a binary search tree — search, minimum, maximum, predecessor, successor, insert, delete — takes O(h) time for a tree of height h. The height can be anywhere from about lg n (perfectly balanced) to n − 1 (keys inserted in sorted order make a linked list), so the order of insertion decides performance. A randomly built BST — insert the n keys in a uniformly random order — tends to be balanced: its expected height is O(lg n). To build a balanced tree for a fixed set of items, randomly permute them and insert them in that order. But what if the items arrive one at a time? A treap (tree + heap; Aragon and Seidel’s randomised search tree) achieves the same effect online. Each node x has its key x.key and also a priority x.priority, a random number chosen independently when x is inserted; assume all keys and all priorities are distinct. The nodes are ordered so that the keys obey the binary-search-tree property (a left child has a smaller key, a right child a larger key) and the priorities obey the heap property (with a min-heap, a child has a larger priority than its parent). For a given set of nodes with distinct keys and priorities there is exactly one treap: the node with the smallest priority must be the root, the keys smaller than its key form the left subtree and the larger the right, and so on recursively. Equivalently, the treap is the BST you would get by inserting the nodes in increasing order of priority — and because the priorities are random, that is a random insertion order, so the treap’s expected height is O(lg n) and search, insert and delete take expected O(lg n) time, whatever order the keys arrive in. Rotations are the tool for restoring the heap property: a left or right rotation is a local operation that changes a constant number of pointers in O(1) time and preserves the BST property, moving one node up and its parent down. To insert x, assign it a random priority, insert it at the appropriate leaf by key as in an ordinary BST — the BST property holds but the heap property may not — then rotate x up while its parent has a larger priority, or until x becomes the root. Deletion inverts insertion: locate x, rotate it down until it becomes a leaf — at each step rotating so that the child with the smaller priority comes up, which keeps the heap order — and then clip the leaf away. The expected number of rotations per insertion is less than 2.',
      why: 'Treaps give balanced-tree performance with a few lines of code, and the randomised analysis behind them — randomness defeats adversarial input order — recurs throughout advanced algorithms.',
      problem: 'Keep a dynamic BST short without the complex rebalancing rules of deterministic balanced trees.',
      where: 'Ordered sets and maps, implicit treaps for sequences (split/merge), randomised data structures, competitive programming, persistent structures.',
      happens: 'Assign random priority → insert at leaf by key → rotate up while parent priority is larger; delete: rotate down toward smaller-priority child → clip leaf.',
      model: '<b>A queue of people sorted two ways:</b> by name left-to-right (BST) and by ticket number top-to-bottom (heap). Ticket numbers are drawn from a hat, so whoever lands on top is random — and the line never becomes lopsided for long.',
      outcomes: ['Explain why BST operations cost O(h) and how insertion order affects h.', 'State the expected height of a randomly built BST.', 'Define a treap and its two ordering properties.', 'Insert and delete in a treap using rotations.', 'Explain why a treap has expected O(lg n) height.']
    },
    B: {
      title: 'Inserting into a treap',
      story: 'A treap holds G:4 at the root, B:7 and H:5 as its children, then A:10, E:23, K:65 and I:73. Inserting C:25 puts it as the left child of E; 25 > 23, so no rotation is needed. Inserting D:9 lands below C; 9 beats 25 and then 23, so D rotates up twice to replace E, and since 9 > 7 it stops under B. Inserting F:2 starts as a leaf under E and, with the smallest priority of all, rotates all the way to the root. Every step keeps the keys in order A…K.',
      life: [['🎟️', 'Raffle tickets', 'Random priorities.'], ['📇', 'Alphabetical cards', 'BST by key.'], ['🏔️', 'Smallest at the top', 'Heap order.'], ['🔄', 'Swapping a parent and child', 'Rotation.'], ['🎲', 'Shuffling a deck', 'Random insertion order.']],
      tech: [['Ordered maps', 'Treap-based sets', ''], ['Implicit treaps', 'Split and merge sequences', ''], ['Persistent treaps', 'Functional data structures', ''], ['Randomised search trees', 'Aragon & Seidel', '']],
      map: [['Name order', 'Key (BST)', ''], ['Ticket number', 'Priority (heap)', ''], ['Swapping places', 'Rotation', ''], ['Hat draw', 'Random priority', '']],
      reality: 'Treaps are a favourite in competitive programming because split, merge and order statistics take a few lines, while red-black trees need pages.'
    },
    C: {
      intro: 'Two orders on one tree; rotations reconcile them.',
      math: `<div class="formula">BST: left.key &lt; key &lt; right.key &nbsp;·&nbsp; min-heap: child.priority &gt; parent.priority</div>
        <div class="formula">E[height] = O(lg n) &nbsp;·&nbsp; search, insert, delete: expected O(lg n) &nbsp;·&nbsp; E[rotations per insert] &lt; 2</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Treap insertion and deletion', desc: 'Random priority, leaf insertion by key, rotate up; deletion rotates down and clips the leaf.',
        nodes: [['p', 10, 70, 170, 60, 'Random priority', 'x.priority', 'amber'], ['l', 220, 70, 190, 60, 'Insert at leaf', 'by key (BST)', 'blue'], ['u', 450, 70, 200, 60, 'Rotate up', 'while parent larger', 'purple'], ['d', 700, 10, 180, 56, 'Delete: find', 'as in BST', 'red'], ['r', 700, 134, 180, 56, 'Rotate down', 'smaller child up', 'red'], ['c', 920, 70, 160, 60, 'Clip leaf', 'done', 'green']],
        edges: [['p', 'l', ''], ['l', 'u', ''], ['d', 'r', ''], ['r', 'c', '']]
      },
      legend: [['blue', 'BST step'], ['purple', 'Heap repair'], ['red', 'Deletion'], ['green', 'Finish']]
    },
    D: {
      intro: 'Compare a sorted-order BST with a random one, then insert C, D and F into a treap and watch each rotation; finally delete a node by rotating it down.',
      whatif: 'Insert keys 1…n in sorted order into a plain BST and into a treap: which height grows linearly?',
      reality: 'Real treaps draw priorities from a random generator; the example uses fixed priorities so the steps can be followed.'
    },
    E: [
      ['BST height', 'Operations are O(h).', 'Sorted input degrades to a list.', 'h from lg n to n', 'Keys', 'Tree', 'Random.'],
      ['Random BST', 'Insert in random order.', 'Expected O(lg n) height.', 'Permutation', 'Shuffled keys', 'Short tree', 'Treap.'],
      ['Treap', 'Key BST + priority heap.', 'Online randomisation.', 'Unique treap', 'Key, priority', 'Treap', 'Rotations.'],
      ['Rotations', 'O(1), preserve BST order.', 'Move a node up.', 'Left/right', 'Parent, child', 'Swapped', 'Insert.'],
      ['Insert', 'Leaf insert, rotate up.', 'Restore heap order.', '< 2 rotations expected', 'New key', 'Treap', 'Delete.'],
      ['Delete', 'Rotate down, clip leaf.', 'Inverse of insert.', 'Smaller child up', 'Key', 'Treap', 'Done.']
    ],
    F: [
      { term: 'Binary search tree', alias: ['binary search tree', 'bst', 'bst height'], def: 'A binary tree where left keys < node key < right keys.', purpose: 'Ordered search.', how: 'Operations follow one root-to-leaf path: O(h).', example: 'Sorted inserts → a list.', related: 'Treap', deep: '<p>h ranges from ⌊lg n⌋ to n − 1.</p>' },
      { term: 'Randomly built BST', alias: ['randomly built bst', 'random bst', 'random permutation'], def: 'A BST from inserting keys in a uniformly random order.', purpose: 'Balanced on average.', how: 'Shuffle, then insert.', example: 'Expected height O(lg n).', related: 'Treap', deep: '<p>Needs all keys up front.</p>' },
      { term: 'Treap', alias: ['treap', 'randomized search tree', 'randomised search tree'], def: 'A BST on keys that is also a heap on random priorities.', purpose: 'Random balance online.', how: 'Insert, then rotate up.', example: 'G:4 at the root.', related: 'Rotation', deep: '<p>Aragon & Seidel, 1989.</p>' },
      { term: 'Priority', alias: ['priority', 'heap property', 'heap order'], def: 'A random number per node; children have larger priorities (min-heap).', purpose: 'Decides shape.', how: 'Drawn at insertion.', example: 'F:2 becomes root.', related: 'Heap', deep: '<p>Distinct priorities → unique treap.</p>' },
      { term: 'Rotation', alias: ['rotation', 'left rotate', 'right rotate', 'left-rotate', 'right-rotate'], def: 'A local O(1) restructuring that preserves BST order.', purpose: 'Move a node up or down.', how: 'Re-link three pointers.', example: 'Rotate D above E.', related: 'Red-black trees', deep: '<p>Basis of all balanced trees.</p>' },
      { term: 'Treap insertion', alias: ['treap insert', 'rotate up'], def: 'Leaf insert by key, then rotate up while the parent’s priority is larger.', purpose: 'Restore heap order.', how: 'Repeat until root or ordered.', example: 'D:9 rotates twice.', related: 'Deletion', deep: '<p>Expected < 2 rotations.</p>' },
      { term: 'Treap deletion', alias: ['treap delete', 'rotate down'], def: 'Rotate the node down, raising the smaller-priority child, until it is a leaf; then remove it.', purpose: 'Inverse of insertion.', how: 'Compare children’s priorities.', example: 'Delete F:2.', related: 'Insertion', deep: '<p>Expected O(lg n).</p>' }
    ],
    G: function () {
      const T = VCS.treap, t = T.build(T.ITEMS), h0 = T.height(t); const lc = []; let t2 = T.insert(t, ...T.NEW, lc); const ld = []; t2 = T.insert(t2, ...T.NEW2, ld); const lf = []; t2 = T.insert(t2, ...T.NEW3, lf); const del = []; const t3 = T.remove(t2, 'F', del);
      const sorted = Array.from({ length: 63 }, (_, i) => i + 1).reduce(T.bstInsert, null), avg = T.avgRandomHeight(63);
      return {
        intro: 'Insert C:25, D:9 and F:2; delete F; compare heights.',
        steps: [
          ['Start', `<div class="calc">${T.preorder(T.build(T.ITEMS)).join(' ')} · height ${h0}</div>`],
          ['Insert C:25', `<div class="calc">${lc.join('\n')}</div>`],
          ['Insert D:9', `<div class="calc">${ld.join('\n')}</div>`],
          ['Insert F:2', `<div class="calc">${lf.join('\n')}\nroot = ${t2.key}:${t2.pri}</div>`],
          ['Delete F', `<div class="calc">${del.join('\n')}\nroot = ${t3.key}:${t3.pri}, valid ${T.valid(t3)}</div>`],
          ['Height', `<div class="calc">63 sorted keys → height ${T.height(sorted)}; random order → average ${avg.toFixed(1)} (lg 64 = 6)</div>`]
        ],
        result: `<p>F:2 rose to the root in ${lf.filter(s => s.startsWith('rotate')).length} rotations; deleting it restored root ${t3.key}.</p>`,
        interpret: 'Random priorities make the shape independent of key order, so adversarial input cannot force a tall tree.',
        tryit: ['Insert keys 1, 2, 3 with priorities 3, 2, 1. Root?', `<div class="calc"><span class="hl">3</span> (smallest priority)</div>`],
        verify: { h0, lc, ld, lf, del, root2: t2.key, root3: t3.key, valid3: T.valid(t3), inorder: T.inorder(t3), hs: T.height(sorted), avg, tiny: T.build([[1, 3], [2, 2], [3, 1]]).key }
      };
    },
    H: {
      tables: [
        { title: 'Plain BST vs randomly built BST vs treap', head: ['', 'Plain BST', 'Random BST', 'Treap'], rows: [['Height', 'O(n) worst', 'O(lg n) expected', 'O(lg n) expected'], ['Needs all keys first', 'No', 'Yes', 'No'], ['Extra field', 'None', 'None', 'Priority'], ['Rebalancing', 'None', 'None', 'Rotations']] },
        { title: 'Treap operations', head: ['Operation', 'Method', 'Expected time'], rows: [['Search', 'As in BST', 'O(lg n)'], ['Insert', 'Leaf insert + rotate up', 'O(lg n)'], ['Delete', 'Rotate down + clip', 'O(lg n)']] }
      ],
      choose: { options: ['Plain BST', 'Random-order BST', 'Treap'], questions: [['Fixed set of keys known in advance', [1, 3, 2], [0, 1, 0], 'Shuffle once.'], ['Keys arrive one at a time, possibly sorted', [0, 0, 3], [0, 0, 1], 'Online.'], ['Keys guaranteed random, simplest code', [3, 1, 1], [1, 0, 0], 'No overhead.']] }
    },
    I: {
      adv: [['Simple', 'Few lines of code.'], ['Expected O(lg n)', 'Whatever the input order.'], ['Split/merge', 'Easy sequence operations.'], ['Few rotations', 'Fewer than 2 per insert.']],
      dis: [['Only expected bounds', 'No worst-case guarantee.'], ['Extra field', 'Priority per node.'], ['Randomness needed', 'A good generator.']],
      lim: [['Bad luck', 'Tall trees possible, though unlikely.'], ['Not cache-friendly', 'Pointer-based.'], ['Distinct priorities assumed', 'Ties need breaking.']],
      apps: [['Ordered sets', ''], ['Implicit sequences', ''], ['Competitive programming', ''], ['Persistent maps', '']]
    },
    J: {
      defs: [['Treap', `A BST on ${kw('keys')} that is a ${kw('heap on random priorities')}.`], ['Rotation', `An ${kw('O(1)')} local change preserving ${kw('BST order')}.`], ['Randomly built BST', `A BST from inserting keys in a ${kw('uniformly random order')}.`]],
      two: [['Expected height of a treap?', `<p>${kw('O(lg n)')}.</p>`], ['Cost of a rotation?', `<p>${kw('O(1)')} — independent of tree size.</p>`], ['Worst-case and best-case BST height?', '<p>O(n) and O(lg n).</p>']],
      five: [['Explain treap insertion with an example.', '<p>Random priority, leaf insert, rotate up; e.g. D:9.</p>'], ['Why is a treap unique for given keys and priorities?', '<p>Min priority is the root; recurse on smaller/larger keys.</p>']],
      ten: [['Describe treaps: properties, insertion, deletion, and why their expected height is logarithmic.', '<p>Properties, uniqueness, equivalence to random insertion order, operations, costs.</p>']],
      numerical: [['Keys 1, 2, 3 with priorities 3, 2, 1: root and height?', '<div class="calc">root 3; chain 3 → 2 → 1: <span class="hl">height 3</span></div>'], ['Sorted 63 keys into a plain BST: height?', '<div class="calc"><span class="hl">63</span></div>']],
      marks: '<ul class="mb-0"><li>BST height: 2.</li><li>Treap properties: 3.</li><li>Operations: 5.</li></ul>',
      keywords: ['BST', 'height', 'randomly built BST', 'treap', 'priority', 'heap property', 'unique', 'rotation', 'insert', 'rotate up', 'delete', 'rotate down', 'expected O(lg n)']
    },
    K: [
      { t: 'mcq', q: 'What is the expected height of a treap with n nodes?', o: ['O(lg n)', 'O(n)', 'O(1)', 'O(n lg n)'], a: 0, why: 'Random priorities.', no: [null, 'Worst plain BST.', 'No.', 'No.'] },
      { t: 'mcq', q: 'A left rotation in a BST with n nodes and height h costs…', o: ['O(1)', 'O(h)', 'O(n)', 'O(lg n)'], a: 0, why: 'Constant pointers.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: for distinct keys and distinct priorities there is exactly one treap.', a: true, why: 'Uniqueness.' },
      { t: 'mcq', q: 'In a min-heap treap, which node is the root?', o: ['The one with the smallest priority', 'The median key', 'The first inserted', 'The largest key'], a: 0, why: 'Heap order.', no: [null, 'No.', 'Not necessarily.', 'No.'] },
      { t: 'num', q: 'Keys 1…63 inserted in sorted order into a plain BST. Height (nodes on longest path)?', a: 63, tol: 0, why: 'A chain.' },
      { t: 'order', q: 'Order treap insertion.', o: ['Assign a random priority', 'Insert at a leaf by key', 'Compare with the parent’s priority', 'Rotate up while the parent is larger'], why: 'Insert.' },
      { t: 'match', q: 'Match the property.', o: [['Keys', 'BST order'], ['Priorities', 'Heap order'], ['Rotation', 'Preserves BST order'], ['Deletion', 'Rotate down then clip']], why: 'Treap.' },
      { t: 'fill', q: 'Treap = tree + ____.', a: ['heap'], why: 'Name.' },
      { t: 'scn', q: 'Inserting D:9 below C:25, which is below E:23, which is below B:7. How many rotations?', o: ['2', '0', '1', '3'], a: 0, why: 'Beats 25 and 23, not 7.', no: [null, 'No.', 'Beats two.', 'Stops at 7.'] },
      { t: 'mcq', q: 'When deleting x from a treap, x is rotated down so that…', o: ['The child with the smaller priority moves up', 'The larger key moves up', 'The left child always moves up', 'Priorities are recomputed'], a: 0, why: 'Keep heap order.', no: [null, 'No.', 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain treaps and why they stay balanced.', model: '<p>“BST operations cost <b>O(h)</b>, and h can reach n − 1 for sorted input, while a <b>randomly built BST</b> has expected height <b>O(lg n)</b>. A <b>treap</b> obtains this online: each node has a key and a random <b>priority</b>; keys obey the <b>BST property</b> and priorities the <b>heap property</b>. For distinct keys and priorities the treap is <b>unique</b> — it equals the BST formed by inserting nodes in priority order, i.e. a random order — so its expected height is O(lg n). <b>Insert</b>: assign a random priority, insert at a leaf by key, then <b>rotate</b> up while the parent’s priority is larger. <b>Delete</b>: rotate the node down, raising the smaller-priority child, until it is a leaf, then clip it. Rotations are O(1) and preserve BST order; all operations take expected O(lg n).”</p>', checklist: ['O(h)', 'Sorted worst case', 'Random BST', 'Treap definition', 'BST property', 'Heap property', 'Uniqueness', 'Expected height', 'Rotation', 'Insert', 'Delete', 'Costs'] },
    M: {
      myths: [['Treaps guarantee O(lg n) worst case.', 'Only expected.', ''], ['Rotations cost O(h).', 'O(1).', ''], ['Insertion order changes a treap’s shape.', 'Priorities decide it.', ''], ['Treaps need all keys first.', 'That is the random BST.', ''], ['Deletion just removes the node.', 'Rotate down first.', '']],
      sheet: { def: 'A BST on keys and a heap on random priorities.', flow: 'priority → leaf insert → rotate up · delete: rotate down → clip', points: ['O(h) operations.', 'Random BST: O(lg n).', 'Unique treap.', 'Rotation O(1).', 'Expected O(lg n) all ops.'], keywords: ['treap', 'priority', 'rotation', 'heap order'], formula: 'E[h] = O(lg n)' }
    }
  });
})();
