/* VisualCS content — splay trees: self-adjusting BSTs with no balance information, the splay operation and its zig, zig-zig and zig-zag cases, search/insert/delete/join/split by splaying, temporal locality, worst-case O(n) per operation but O(m lg n) for m operations, and the potential-function idea behind the amortised bound (sections A–M). Simulation: js/viz/splay-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Nodes { key, l, r, p }. Bottom-up splaying with a case log. */
  function makeTree() {
    const T = { root: null, log: [], rot: 0 };
    const rotate = x => { const p = x.p, g = p.p; if (p.l === x) { p.l = x.r; if (x.r) x.r.p = p; x.r = p; } else { p.r = x.l; if (x.l) x.l.p = p; x.l = p; } p.p = x; x.p = g; if (!g) T.root = x; else if (g.l === p) g.l = x; else g.r = x; T.rot++; };
    T.splay = (x, snap) => {
      while (x.p) {
        const p = x.p, g = p.p;
        if (!g) { T.log.push(`zig at ${x.key}`); rotate(x); snap && snap(`Zig: parent ${p.key} is the root — one rotation`, x.key); }
        else if ((g.l === p) === (p.l === x)) { const side = p.l === x ? 'left' : 'right'; T.log.push(`zig-zig at ${x.key}`); rotate(p); rotate(x); snap && snap(`Zig-zig: ${x.key} and ${p.key} are both ${side} children — rotate ${p.key} about ${g.key}, then ${x.key} about ${p.key}`, x.key); }
        else { T.log.push(`zig-zag at ${x.key}`); rotate(x); rotate(x); snap && snap(`Zig-zag: ${x.key} is an inner grandchild — rotate it about ${p.key}, then about ${g.key}`, x.key); }
      }
    };
    T.find = (k, snap) => { let x = T.root, last = null, depth = 0; while (x) { last = x; if (k === x.key) break; x = k < x.key ? x.l : x.r; depth++; } if (last) T.splay(last, snap); return { found: !!x, depth }; };
    T.insert = (k, snap) => { let p = null, x = T.root, depth = 0; while (x) { p = x; x = k < x.key ? x.l : x.r; depth++; } const z = { key: k, l: null, r: null, p }; if (!p) T.root = z; else if (k < p.key) p.l = z; else p.r = z; snap && snap(`Insert ${k} at depth ${depth} as in a BST`, k); T.splay(z, snap); return depth; };
    T.remove = (k, snap) => { const f = T.find(k, snap); if (!f.found) return false; const L = T.root.l, R = T.root.r; if (L) L.p = null; if (R) R.p = null; if (!L) { T.root = R; snap && snap(`Remove ${k}: no left subtree, the right subtree becomes the tree`, null); return true; } T.root = L; let m = L; while (m.r) m = m.r; T.splay(m, snap); m.r = R; if (R) R.p = m; snap && snap(`Join: splay the largest key ${m.key} of the left tree to its root, then hang the right tree from it`, m.key); return true; };
    return T;
  }
  const height = x => x ? 1 + Math.max(height(x.l), height(x.r)) : 0;
  const inorder = (x, a = []) => { if (x) { inorder(x.l, a); a.push(x.key); inorder(x.r, a); } return a; };
  const depth = (T, k) => { let x = T.root, d = 0; while (x && x.key !== k) { x = k < x.key ? x.l : x.r; d++; } return x ? d : -1; };
  /** Potential Φ = Σ log2(size of subtree) — the rank sum used in the amortised analysis. */
  const potential = x => { let s = 0; const sz = n => { if (!n) return 0; const v = 1 + sz(n.l) + sz(n.r); s += Math.log2(v); return v; }; sz(x); return s; };
  /** Build a left-leaning chain by inserting 1..n in increasing order (each insert splays the max to the root). */
  function chain(n) { const T = makeTree(); for (let k = 1; k <= n; k++) T.insert(k); return T; }
  /** Total depth cost of an access sequence. */
  function accessCost(T, seq) { let c = 0; seq.forEach(k => { c += T.find(k).depth + 1; }); return c; }
  VCS.splay = { makeTree, height, inorder, depth, potential, chain, accessCost };

  VCS.defineTopic('splay-trees', {
    tagline: 'A <b>splay tree</b> keeps no balance information: after every access it <b>splays</b> the node to the root with <b>zig, zig-zig and zig-zag</b> rotations. One operation can cost O(n), but any <b>m operations cost O(m lg n)</b> — and recently used keys stay near the top.',
    A: {
      what: 'Splay trees (Sleator and Tarjan) are binary search trees that are not necessarily balanced: individual operations can take linear time, and the tree can get deep. But they are self-adjusting — every access restructures the tree — and in the long run the amortised cost is O(lg n) per operation: any sequence of m operations on a tree with at most n nodes takes O(m lg n) time, the same total as m operations on a red-black tree, without storing colours, heights or priorities. Splaying also exploits the principle of locality. Spatial locality says future accesses will be near the current one; temporal locality says the current item will be accessed again soon. Because every access moves the item to the root, recently accessed items are found quickly again — splay trees exploit temporal locality. The key operation, SPLAY(x), brings node x to the root by rotations, applied in pairs from x upward. Let P be x’s parent and G its grandparent. Zig: P is the root — rotate x about P (left or right). Zig-zig: P is not the root and x and P are both left children or both right children — rotate P about G first, then x about P, in the same direction. Zig-zag: P is not the root and x is a right child while P is a left child, or vice versa — rotate x about P, then x about G in the other direction. The zig-zig order (parent first) is what distinguishes splaying from simply rotating x to the top; it roughly halves the depth of every node on the access path, which is why deep paths are paid for and flattened. Every operation, even a search, modifies the tree. Search(x): BST search, then splay x if found or splay the last node reached. Insert(x): BST insert, then splay x. Delete(x): splay x to the root and remove it, leaving left and right subtrees, then join them (or, equivalently, overwrite x with its predecessor or successor and delete that node). Join(S, T), where every key of S is smaller than every key of T: splay the largest item of S, which becomes S’s root with no right child, and attach T as its right subtree. Split(x): splay x; the left subtree holds the keys less than x and the right subtree the keys greater, giving two trees. The amortised analysis uses a potential function: give each node a rank r(x) = lg(size of its subtree) and let Φ be the sum of ranks. The access lemma shows that splaying x costs at most 3(r(root) − r(x)) + 1 = O(lg n) amortised: expensive splays on deep paths are paid for by a large drop in potential. Inserting 1, 2, …, n in increasing order leaves a chain (each new key is splayed to the root above the previous ones), and then accessing key 1 costs n — but that splay roughly halves the tree’s depth, and the total over any sequence stays O(m lg n + n lg n).',
      why: 'Splay trees show that amortised guarantees can replace per-operation balance, and they adapt to access patterns — frequently used items become cheap.',
      problem: 'Keep a dynamic ordered set efficient over a sequence of operations without storing balance information, and favour recently used keys.',
      where: 'Caches and memory allocators, network routers’ lookup tables, the Windows NT kernel’s virtual-memory structures, GCC and some garbage collectors, data compression, rope and link-cut trees.',
      happens: 'Access x by BST rules → splay x: zig (parent is root), zig-zig (same side: parent first), zig-zag (opposite sides) → x is the root.',
      model: '<b>A desk pile of papers:</b> whatever you use goes back on top. Things you use often are always near the top; something buried takes a long dig — but digging it out also lifts everything above it.',
      outcomes: ['Explain self-adjusting trees and temporal locality.', 'Perform zig, zig-zig and zig-zag splaying.', 'Implement search, insert, delete, join and split by splaying.', 'State the O(m lg n) amortised bound.', 'Explain the rank/potential idea behind it.']
    },
    B: {
      title: 'A chain that fixes itself',
      story: 'Inserting 1 to 15 in increasing order leaves a chain with 15 at the root and 1 at depth 14. Searching for 1 costs 15 node visits — the worst case — but the splay applies seven zig-zig steps that fold the chain: the height drops from 15 to 9. Searching for 2 then costs only a few visits. Over a run of accesses the average stays logarithmic, and a key that is used repeatedly stays at or near the root.',
      life: [['📄', 'Desk pile of papers', 'Used items go on top.'], ['📱', 'Recent apps list', 'Temporal locality.'], ['👕', 'Wardrobe front rail', 'Favourites near the front.'], ['📚', 'Library returns trolley', 'Popular books nearby.'], ['🧹', 'Tidying as you go', 'Self-adjusting.']],
      tech: [['Caches', 'Hot keys near the root', ''], ['Memory allocators', 'Free-block trees', ''], ['Link-cut trees', 'Dynamic connectivity', ''], ['Ropes', 'Text editors', '']],
      map: [['Top of pile', 'Root', ''], ['Pulling a paper out', 'Splay', ''], ['Digging', 'Deep access', ''], ['Pile gets tidier', 'Depth halves', '']],
      reality: 'Splay trees are conjectured to be dynamically optimal — within a constant factor of the best possible BST for every access sequence — one of the famous open problems in data structures.'
    },
    C: {
      intro: 'Pairs of rotations, chosen by shape, move the accessed node to the root.',
      math: `<div class="formula">rank r(x) = lg size(x) · Φ = Σ r(x) · amortised splay cost ≤ 3(r(root) − r(x)) + 1 = O(lg n)</div>
        <div class="formula">m operations: O(m lg n) total (worst single operation O(n))</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Splay cases', desc: 'From the accessed node, look at parent and grandparent to choose zig, zig-zig or zig-zag; repeat until it is the root.',
        nodes: [['a', 10, 70, 170, 60, 'Access x', 'BST search/insert', 'slate'], ['q', 220, 70, 170, 60, 'Parent is root?', '', 'amber'], ['z', 440, 10, 180, 56, 'Zig', 'one rotation', 'blue'], ['zz', 440, 74, 180, 52, 'Zig-zig', 'parent first', 'purple'], ['zg', 440, 136, 180, 56, 'Zig-zag', 'x twice', 'green'], ['r', 690, 70, 170, 60, 'x at root?', 'repeat', 'amber'], ['d', 910, 70, 170, 60, 'Done', 'x is root', 'slate']],
        edges: [['a', 'q', ''], ['q', 'z', 'yes'], ['q', 'zz', 'same side'], ['q', 'zg', 'opposite'], ['z', 'r', ''], ['zz', 'r', ''], ['zg', 'r', ''], ['r', 'd', '']]
      },
      legend: [['blue', 'Zig'], ['purple', 'Zig-zig'], ['green', 'Zig-zag']]
    },
    D: {
      intro: 'Build a chain by sorted insertion, then search for the deepest key and watch each zig-zig fold the chain; then search again, insert and delete.',
      whatif: 'Search for the same key twice in a row: what does the second search cost?',
      reality: 'Top-down splaying (splitting into left and right trees on the way down) is often used in practice; it gives the same tree shapes in most cases.'
    },
    E: [
      ['Self-adjusting', 'No balance info.', 'Amortised O(lg n).', 'Locality', 'Accesses', 'Tree', 'Splay.'],
      ['Zig', 'Parent is root.', 'Last step.', 'One rotation', 'x', 'x root', 'Zig-zig.'],
      ['Zig-zig', 'Same-side child.', 'Fold paths.', 'Parent first', 'x, P, G', 'x up 2', 'Zig-zag.'],
      ['Zig-zag', 'Opposite-side child.', 'Straighten.', 'x twice', 'x, P, G', 'x up 2', 'Operations.'],
      ['Operations', 'Search, insert, delete, join, split.', 'All by splaying.', 'Every op modifies', 'Keys', 'Tree', 'Analysis.'],
      ['Amortised bound', 'O(m lg n) for m ops.', 'Pay for deep paths.', 'Potential', 'Sequence', 'Cost', 'Done.']
    ],
    F: [
      { term: 'Splay tree', alias: ['splay tree', 'self-adjusting tree', 'self-adjusting bst'], def: 'A BST that moves each accessed node to the root by splaying.', purpose: 'Amortised O(lg n), locality.', how: 'Splay after every access.', example: 'Chain flattens after a search.', related: 'Amortised analysis', deep: '<p>Sleator & Tarjan, 1985.</p>' },
      { term: 'Splay', alias: ['splay', 'splaying', 'splay operation'], def: 'Bring node x to the root with zig, zig-zig and zig-zag steps.', purpose: 'Restructure towards balance.', how: 'Repeat until x is root.', example: 'Splay 1 in a chain.', related: 'Rotation', deep: '<p>Roughly halves path depths.</p>' },
      { term: 'Zig', alias: ['zig'], def: 'Single rotation when the parent is the root.', purpose: 'Final step.', how: 'Rotate x about P.', example: 'x becomes root.', related: 'Zig-zig', deep: '<p>At most once per splay.</p>' },
      { term: 'Zig-zig', alias: ['zig-zig', 'zigzig'], def: 'x and P are same-side children: rotate P about G, then x about P.', purpose: 'Fold long paths.', how: 'Parent first.', example: 'Left-left chain.', related: 'Zig-zag', deep: '<p>Distinguishes splaying from move-to-root.</p>' },
      { term: 'Zig-zag', alias: ['zig-zag', 'zigzag'], def: 'x is an inner grandchild: rotate x about P, then about G.', purpose: 'Straighten a bend.', how: 'x twice, opposite directions.', example: 'Left child’s right child.', related: 'Zig-zig', deep: '<p>Same as an AVL double rotation.</p>' },
      { term: 'Temporal locality', alias: ['temporal locality', 'principle of locality', 'spatial locality'], def: 'Recently accessed items are likely to be accessed again.', purpose: 'Why splaying pays.', how: 'Hot keys stay near the root.', example: 'Repeated lookups.', related: 'Caches', deep: '<p>Spatial: nearby items next.</p>' },
      { term: 'Join and split', alias: ['join', 'split', 'splay join', 'splay split'], def: 'Join: splay S’s maximum and attach T; Split: splay x and cut its subtrees.', purpose: 'Delete and range operations.', how: 'One splay each.', example: 'Delete via join.', related: 'Treaps', deep: '<p>Amortised O(lg n).</p>' }
    ],
    G: function () {
      const S = VCS.splay, T = S.chain(15), h0 = S.height(T.root), d1 = S.depth(T, 1); T.log = []; const f1 = T.find(1); const h1 = S.height(T.root), log1 = T.log.slice(); const f2 = T.find(2), f2b = T.find(2);
      const A = S.chain(31), B = S.chain(31); const rep = S.accessCost(A, Array(20).fill(1)), seqc = S.accessCost(B, Array.from({ length: 31 }, (_, i) => i + 1));
      return {
        intro: 'Splay the bottom of a 15-node chain; repeat accesses.',
        steps: [
          ['Chain', `<div class="calc">insert 1…15 → height ${h0}, key 1 at depth ${d1}</div>`],
          ['Search 1', `<div class="calc">cost ${f1.depth + 1} · ${log1.join(', ')}</div>`],
          ['After splay', `<div class="calc">height ${h1} (was ${h0})</div>`],
          ['Search 2 twice', `<div class="calc">first depth ${f2.depth}, second depth ${f2b.depth}</div>`],
          ['Sequences (31-node chain)', `<div class="calc">key 1 twenty times: ${rep} visits · keys 1…31 in order: ${seqc} visits (${(seqc / 31).toFixed(1)} per access)</div>`]
        ],
        result: `<p>One expensive splay (${f1.depth + 1}) cut the height from ${h0} to ${h1}; repeated access costs 1.</p>`,
        interpret: 'The cost of a deep access is repaid by flattening; the amortised analysis makes this precise.',
        tryit: ['A key at the root is searched. Cost?', '<div class="calc"><span class="hl">1</span> node visit, no rotations</div>'],
        verify: { h0, d1, c1: f1.depth + 1, h1, log1, f2: f2.depth, f2b: f2b.depth, rep, seqc }
      };
    },
    H: {
      tables: [
        { title: 'Splay cases', head: ['Case', 'When', 'Rotations'], rows: [['Zig', 'Parent is the root', 'x about P'], ['Zig-zig', 'x and P both left (or both right) children', 'P about G, then x about P'], ['Zig-zag', 'x right child of a left child (or vice versa)', 'x about P, then x about G']] },
        { title: 'Splay vs red-black vs treap', head: ['', 'Splay', 'Red-black', 'Treap'], rows: [['Per-op worst', 'O(n)', 'O(lg n)', 'O(n) unlikely'], ['Guarantee', 'Amortised O(lg n)', 'Worst-case', 'Expected'], ['Extra data', 'None', 'Colour', 'Priority'], ['Adapts to locality', 'Yes', 'No', 'No'], ['Search modifies tree', 'Yes', 'No', 'No']] }
      ],
      choose: { options: ['Splay tree', 'Red-black tree', 'Treap'], questions: [['Skewed access: a few keys are very popular', [3, 1, 1], [1, 0, 0], 'Locality.'], ['Real-time system: every operation must be fast', [0, 3, 1], [0, 1, 0], 'Worst case.'], ['Simple code, expected O(lg n), no adaptivity needed', [1, 1, 3], [0, 0, 1], 'Random.']] }
    },
    I: {
      adv: [['No balance data', 'Simple nodes.'], ['Amortised O(lg n)', 'Over any sequence.'], ['Adaptive', 'Hot keys near the root.'], ['Easy join/split', 'One splay.']],
      dis: [['O(n) single operations', 'Bad for real-time.'], ['Reads modify the tree', 'Concurrency is hard.'], ['More rotations', 'Even on searches.']],
      lim: [['Amortised only', 'No per-op bound.'], ['Uniform access', 'No locality to exploit.'], ['Cache behaviour', 'Pointer chasing.']],
      apps: [['Caches', ''], ['Allocators', ''], ['Link-cut trees', ''], ['Compression', '']]
    },
    J: {
      defs: [['Splay tree', `A ${kw('self-adjusting BST')} that splays each accessed node to the root.`], ['Zig-zig', `Same-side case: rotate the ${kw('parent first')}, then the node.`], ['Amortised cost', `Average cost per operation over a ${kw('worst-case sequence')}.`]],
      two: [['Worst-case cost of one splay-tree operation?', `<p>${kw('O(n)')}.</p>`], ['Cost of m operations?', `<p>${kw('O(m lg n)')}.</p>`], ['Which locality do splay trees exploit?', '<p>Temporal.</p>']],
      five: [['Describe the three splay cases.', '<p>Zig, zig-zig, zig-zag with conditions and rotations.</p>'], ['How are join and split done?', '<p>Splay max of S; splay x and cut.</p>']],
      ten: [['Explain splay trees: operations, amortised bound and when to prefer them.', '<p>Cases, operations, potential argument, comparison.</p>']],
      numerical: [['Insert 1…n in order, then search 1: cost?', '<div class="calc"><span class="hl">n</span> node visits</div>'], ['Search the root key: rotations?', '<div class="calc"><span class="hl">0</span></div>']],
      marks: '<ul class="mb-0"><li>Concept and locality: 2.</li><li>Splay cases: 4.</li><li>Operations and analysis: 4.</li></ul>',
      keywords: ['splay tree', 'self-adjusting', 'splay', 'zig', 'zig-zig', 'zig-zag', 'rotation', 'temporal locality', 'search', 'insert', 'delete', 'join', 'split', 'amortised', 'O(m lg n)', 'potential']
    },
    K: [
      { t: 'mcq', q: 'The amortised cost per operation of a splay tree is…', o: ['O(lg n)', 'O(1)', 'O(n)', 'O(n lg n)'], a: 0, why: 'O(m lg n) total.', no: [null, 'No.', 'Worst single op.', 'No.'] },
      { t: 'mcq', q: 'If x and its parent are both left children, splaying uses…', o: ['Zig-zig: rotate the parent first, then x', 'Zig-zag', 'Zig only', 'No rotation'], a: 0, why: 'Same side.', no: [null, 'Opposite sides.', 'Parent not root.', 'No.'] },
      { t: 'tf', q: 'True or false: a search in a splay tree can change the tree’s shape.', a: true, why: 'It splays.' },
      { t: 'mcq', q: 'Splay trees especially benefit workloads with…', o: ['Temporal locality', 'Uniform random access', 'Only insertions', 'Disk pages'], a: 0, why: 'Hot keys at the top.', no: [null, 'No advantage.', 'No.', 'B-trees.'] },
      { t: 'num', q: 'After inserting 1…15 in increasing order, how many nodes does a search for 1 visit?', a: 15, tol: 0, why: 'A chain.' },
      { t: 'order', q: 'Order deletion in a splay tree.', o: ['Splay x to the root', 'Remove x, leaving L and R', 'Splay the largest key of L', 'Attach R as its right child'], why: 'Join.' },
      { t: 'match', q: 'Match the splay case.', o: [['Parent is root', 'Zig'], ['Same-side child', 'Zig-zig'], ['Opposite-side child', 'Zig-zag']], why: 'Cases.' },
      { t: 'fill', q: 'Splay trees were introduced by Sleator and ____.', a: ['tarjan'], why: '1985.' },
      { t: 'scn', q: 'A key is searched twice in a row. The second search costs…', o: ['1 visit — it is the root', 'The same as the first', 'O(n)', 'O(lg n) rotations'], a: 0, why: 'Splayed to root.', no: [null, 'No.', 'No.', 'None needed.'] },
      { t: 'mcq', q: 'Join(S, T) with all keys of S smaller than T…', o: ['Splays the largest key of S and attaches T as its right child', 'Merges keys one by one', 'Splays the smallest key of T only', 'Requires rebuilding'], a: 0, why: 'Definition.', no: [null, 'No.', 'Symmetric alternative but not this.', 'No.'] }
    ],
    L: { scenario: 'Explain splay trees and their amortised performance.', model: '<p>“A <b>splay tree</b> is a <b>self-adjusting</b> BST with no balance data. After every access it <b>splays</b> the node to the root: <b>zig</b> when the parent is the root (one rotation), <b>zig-zig</b> when node and parent are same-side children (rotate the parent about the grandparent, then the node), and <b>zig-zag</b> when they are opposite (rotate the node twice). Search, insert and delete all splay; delete splays x, removes it and <b>joins</b> the subtrees by splaying the left tree’s maximum; <b>split</b> splays x and cuts. A single operation can be O(n), but with rank r(x) = lg size(x) and potential Φ = Σr, a splay costs O(lg n) amortised, so m operations cost <b>O(m lg n)</b>. Recently used keys stay near the root, exploiting <b>temporal locality</b>.”</p>', checklist: ['Self-adjusting', 'No balance info', 'Zig', 'Zig-zig', 'Zig-zag', 'Search', 'Insert', 'Delete', 'Join', 'Split', 'O(n) worst', 'O(m lg n)', 'Potential', 'Locality'] },
    M: {
      myths: [['Splay trees are always balanced.', 'They can be chains.', ''], ['Searches are read-only.', 'They splay.', ''], ['Zig-zig is two zigs on x.', 'Parent first.', ''], ['Every operation is O(lg n).', 'Amortised only.', ''], ['They need priorities.', 'No extra data.', '']],
      sheet: { def: 'Self-adjusting BST that splays accessed nodes to the root.', flow: 'access → zig / zig-zig / zig-zag … → x at root', points: ['Zig: parent root.', 'Zig-zig: parent first.', 'Zig-zag: x twice.', 'O(m lg n) for m ops.', 'Temporal locality.'], keywords: ['splay', 'zig-zig', 'amortised', 'locality'], formula: 'amortised splay ≤ 3(r(root) − r(x)) + 1' }
    }
  });
})();
