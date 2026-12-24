/* VisualCS content — B-trees: balanced multi-way search trees for disks, the disk-access cost model, the five properties with minimum degree t (t−1 … 2t−1 keys per node), the height bound h ≤ log_t((n+1)/2), search, single-pass insertion with proactive splitting of full nodes, deletion's cases, and 2-3-4 trees (sections A–M). Simulation: js/viz/b-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** B-tree with minimum degree t (CLRS), insertion splitting full nodes on the way down. */
  function makeTree(t) {
    const T = { t, root: { keys: [], kids: [], leaf: true }, log: [], splits: 0, reads: 0 };
    const full = x => x.keys.length === 2 * t - 1;
    function split(x, i) {
      const y = x.kids[i], z = { keys: y.keys.slice(t), kids: y.leaf ? [] : y.kids.slice(t), leaf: y.leaf }, med = y.keys[t - 1];
      y.keys = y.keys.slice(0, t - 1); if (!y.leaf) y.kids = y.kids.slice(0, t);
      x.keys.splice(i, 0, med); x.kids.splice(i + 1, 0, z); T.splits++; T.log.push(`split [${y.keys.join(' ')} ${med} ${z.keys.join(' ')}] → promote ${med}`); return med;
    }
    T.insert = (k, snap) => {
      let r = T.root;
      if (full(r)) { const s = { keys: [], kids: [r], leaf: false }; T.root = s; const m = split(s, 0); snap && snap(`Root is full: split it around ${m} — the tree grows one level taller`, m); r = s; }
      let x = r;
      while (!x.leaf) { let i = x.keys.length - 1; while (i >= 0 && k < x.keys[i]) i--; i++; if (full(x.kids[i])) { const m = split(x, i); snap && snap(`Child on the way down is full: split around ${m} before descending`, m); if (k > x.keys[i]) i++; } x = x.kids[i]; }
      let i = x.keys.length; while (i > 0 && k < x.keys[i - 1]) i--; x.keys.splice(i, 0, k); T.log.push(`insert ${k} into leaf [${x.keys.join(' ')}]`); snap && snap(`Insert ${k} into a leaf that has room`, k);
    };
    T.search = k => { let x = T.root, nodes = 0, comps = 0; for (;;) { nodes++; let i = 0; while (i < x.keys.length && k > x.keys[i]) { i++; comps++; } if (i < x.keys.length) comps++; if (i < x.keys.length && k === x.keys[i]) return { found: true, nodes, comps }; if (x.leaf) return { found: false, nodes, comps }; x = x.kids[i]; } };
    return T;
  }
  const height = T => { let h = 0, x = T.root; while (!x.leaf) { h++; x = x.kids[0]; } return h; };
  function check(T) { const t = T.t; let leafDepth = -1, ok = true; const go = (x, d, isRoot) => { if (!isRoot && (x.keys.length < t - 1 || x.keys.length > 2 * t - 1)) ok = false; for (let i = 1; i < x.keys.length; i++) if (x.keys[i - 1] >= x.keys[i]) ok = false; if (x.leaf) { if (leafDepth < 0) leafDepth = d; else if (leafDepth !== d) ok = false; } else { if (x.kids.length !== x.keys.length + 1) ok = false; x.kids.forEach(c => go(c, d + 1, false)); } }; go(T.root, 0, true); return ok; }
  const count = (x) => x.keys.length + (x.leaf ? 0 : x.kids.reduce((a, c) => a + count(c), 0));
  const nodes = (x) => 1 + (x.leaf ? 0 : x.kids.reduce((a, c) => a + nodes(c), 0));
  /** Height bound h ≤ log_t((n + 1)/2); capacity of a full tree of height h with 2t−1 keys per node. */
  const hBound = (n, t) => Math.log((n + 1) / 2) / Math.log(t);
  const capacity = (h, t) => { let keys = 0, ns = 1; for (let d = 0; d <= h; d++) { keys += ns * (2 * t - 1); ns *= 2 * t; } return keys; };
  const minKeys = (h, t) => 2 * t ** h - 1;
  const LETTERS = 'F S Q K C L H T V W M R N P A B X Y D Z E'.split(' ');
  VCS.bt = { makeTree, height, check, count, nodes, hBound, capacity, minKeys, LETTERS };

  VCS.defineTopic('b-trees', {
    tagline: 'A <b>B-tree</b> packs many keys into each node so a node fills a <b>disk page</b>: with branching factor 1000 a tree of height 2 holds a billion keys. Every node has <b>t−1 … 2t−1</b> keys, all leaves sit at the same depth, and insertion <b>splits full nodes</b> on the way down.',
    A: {
      what: 'B-trees are balanced search trees designed for disks and other direct-access secondary storage. They resemble red-black trees but are better at minimising disk I/O, which is why database systems and file systems use them. Their performance is measured both by CPU time and by the number of disk accesses. In a typical application the data are far too large for main memory, so selected pages are copied from disk as needed and changed pages written back; a B-tree algorithm keeps only a constant number of pages in memory at a time, so memory size does not limit the tree size. The cost model is DISK-READ(x) before using node x and DISK-WRITE(x) after modifying it; because a disk access costs orders of magnitude more than CPU work, each node is made as large as a disk page, so the page size sets the number of children. Branching factors of 50 to 2000 are common: with 1000 keys per node, the root (kept permanently in memory) has 1001 children holding a million keys, and their children hold over a billion — any key is found with at most two disk accesses. A B-tree is a multi-way search tree with five properties. (1) Every node x stores x.n, its keys in ascending order, and a flag saying whether it is a leaf. (2) Every internal node has x.n + 1 child pointers. (3) The keys separate the ranges of keys stored in the subtrees: every key in the i-th subtree lies between keys i − 1 and i. (4) All leaves have the same depth, the tree height h. (5) With a fixed minimum degree t ≥ 2, every node other than the root has at least t − 1 keys (so at least t children), and every node has at most 2t − 1 keys (at most 2t children); a node with 2t − 1 keys is full. With t = 2 every internal node has 2, 3 or 4 children: the 2-3-4 tree, the simplest B-tree. Because the root has at least one key and every other node at least t − 1, depth 1 has at least 2 nodes and depth i at least 2t^(i−1), so n ≥ 2t^h − 1 and h ≤ log_t((n + 1)/2) = O(log_t n). B-TREE-SEARCH generalises BST search: in node x, scan (or binary-search) for the smallest i with k ≤ key_i; if equal, found; otherwise descend into child i — O(h) = O(log_t n) disk accesses and O(t·h) CPU time. Creating an empty tree is O(1). Insertion must keep nodes from overflowing. Find the leaf where the key belongs; if the leaf is full (2t − 1 keys), split it around its median into two nodes of t − 1 keys and promote the median into the parent — which might itself be full. To insert in a single downward pass, split every full node met on the way down, so a parent always has room for a promoted key. Splitting a full root creates a new root with one key: this is the only way a B-tree grows taller, and it grows at the top, keeping all leaves at the same depth. Insertion costs O(h) disk accesses and O(t·h) CPU time. Deletion is symmetric but has more cases: delete from a leaf with more than t − 1 keys directly; for an internal node, replace the key by its predecessor or successor from a child with at least t keys, or merge the two children around it if both have only t − 1; and before descending into a child with only t − 1 keys, either borrow a key from a sibling through the parent (a rotation) or merge with a sibling, so the descent never reaches an underfull node. If the root becomes empty, its only child becomes the new root and the tree shrinks by one level. Variants include B+-trees, which keep all records in linked leaves and only keys in internal nodes, ideal for range scans in databases.',
      why: 'Every relational database index and most file systems are B-trees or B+-trees: they turn a billion-row lookup into two or three disk reads.',
      problem: 'Search a huge ordered set stored on disk with as few disk accesses as possible.',
      where: 'Database indexes (B+-trees in MySQL InnoDB, PostgreSQL, SQLite), file systems (NTFS, ext4 directories, Btrfs, HFS+), key-value stores.',
      happens: 'Search: scan keys in a node, descend into the right child. Insert: split full nodes on the way down, insert into a leaf; a full root splits and the tree grows at the top.',
      model: '<b>A library catalogue drawer system:</b> the front cabinet has a few labelled drawers, each drawer holds hundreds of cards pointing to further drawers — two pulls of a drawer find any book among millions.',
      outcomes: ['Explain why B-trees suit disk-based storage.', 'State the B-tree properties and minimum degree t.', 'Derive h ≤ log_t((n + 1)/2).', 'Search and insert, splitting full nodes.', 'Outline B-tree deletion and B+-tree variants.']
    },
    B: {
      title: 'A billion keys, two disk reads',
      story: 'A database index stores 1000 keys per page. The root page lives in memory; it points to 1001 pages holding about a million keys, and those point to 1 002 001 leaves holding over a billion keys. Finding any key reads at most two pages from disk. When a leaf fills up to 1999 keys (t = 1000) and another key arrives, the leaf splits into two halves and its median moves up; only when the root itself splits does the tree become taller — and then every leaf is still at the same depth.',
      life: [['🗄️', 'Filing cabinets', 'Many cards per drawer.'], ['📚', 'Library catalogue', 'Index to shelves.'], ['🏢', 'Office directory', 'Floor → room → desk.'], ['📒', 'Phone book tabs', 'Ranges per page.'], ['✂️', 'Splitting a full folder', 'Node split.']],
      tech: [['B+-trees', 'Database indexes', ''], ['InnoDB, PostgreSQL, SQLite', 'Index pages', ''], ['NTFS, Btrfs, HFS+', 'File system metadata', ''], ['2-3-4 trees', 't = 2', '']],
      map: [['Drawer', 'Node / disk page', ''], ['Cards', 'Keys', ''], ['Tabs', 'Separating keys', ''], ['Splitting a drawer', 'Node split', '']],
      reality: 'A 4 KB page holding 8-byte keys and pointers fits a few hundred keys, so a B+-tree of height 3 or 4 indexes billions of rows.'
    },
    C: {
      intro: 'Wide nodes make the tree short; splits keep it balanced.',
      math: `<div class="formula">t − 1 ≤ keys per non-root node ≤ 2t − 1 &nbsp;·&nbsp; children = keys + 1 &nbsp;·&nbsp; n ≥ 2tʰ − 1 ⇒ h ≤ log_t((n + 1)/2)</div>
        <div class="formula">search / insert / delete: O(h) = O(log_t n) disk accesses, O(t·log_t n) CPU</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Single-pass B-tree insertion', desc: 'Split a full root, descend splitting any full child, insert into a leaf.',
        nodes: [['r', 10, 70, 170, 60, 'Root full?', 'split → taller', 'red'], ['d', 220, 70, 190, 60, 'Descend', 'choose child by keys', 'blue'], ['f', 450, 10, 190, 56, 'Child full?', '2t − 1 keys', 'amber'], ['s', 450, 134, 190, 56, 'Split', 'median moves up', 'purple'], ['l', 690, 70, 180, 60, 'Leaf reached', 'has room', 'green'], ['i', 910, 70, 170, 60, 'Insert key', 'sorted', 'green']],
        edges: [['r', 'd', ''], ['d', 'f', ''], ['f', 's', 'yes'], ['s', 'd', ''], ['f', 'l', 'leaf'], ['l', 'i', '']]
      },
      legend: [['red', 'Grow at root'], ['amber', 'Check'], ['purple', 'Split'], ['green', 'Insert']]
    },
    D: {
      intro: 'Insert letters one by one into a B-tree of minimum degree t and watch full nodes split and the root grow; change t to see the tree flatten.',
      whatif: 'Raise t from 2 to 4: what happens to the height for the same keys?',
      reality: 'Real nodes hold hundreds of keys; small t makes the splits visible.'
    },
    E: [
      ['Disks', 'Disk accesses dominate.', 'Minimise I/O.', 'Pages', 'Data on disk', 'Cost model', 'Shape.'],
      ['Multi-way nodes', 'Many keys per page.', 'Short trees.', 'Branching 50–2000', 'Page', 'Node', 'Properties.'],
      ['Properties', 't − 1 … 2t − 1 keys; equal leaf depth.', 'Balance.', '2-3-4 tree', 'Node', 'Valid tree', 'Height.'],
      ['Height', 'h ≤ log_t((n + 1)/2).', 'Few disk reads.', 'n ≥ 2tʰ − 1', 'n, t', 'h', 'Search.'],
      ['Insert', 'Split full nodes going down.', 'Never overflow.', 'Median up', 'Key', 'Tree', 'Grow.'],
      ['Grow and delete', 'Root split grows height; delete merges/borrows.', 'Balance kept.', 'Merge', 'Tree', 'Tree', 'Done.']
    ],
    F: [
      { term: 'B-tree', alias: ['b-tree', 'btree', 'multi-way search tree'], def: 'A balanced multi-way search tree whose nodes hold between t − 1 and 2t − 1 keys.', purpose: 'Minimise disk accesses.', how: 'Wide nodes, equal leaf depth.', example: 'Database index.', related: 'B+-tree', deep: '<p>Bayer & McCreight, 1972.</p>' },
      { term: 'Minimum degree', alias: ['minimum degree', 't', 'branching factor'], def: 't ≥ 2: non-root nodes have ≥ t − 1 keys and every node ≤ 2t − 1.', purpose: 'Bounds node size.', how: 'Chosen to fit a page.', example: 't = 1000.', related: 'Full node', deep: '<p>Children t … 2t.</p>' },
      { term: 'Full node', alias: ['full node', 'node split', 'split', 'median'], def: 'A node with 2t − 1 keys; split around its median.', purpose: 'Make room.', how: 'Two nodes of t − 1 keys; median up.', example: 'Split [C F K].', related: 'Insertion', deep: '<p>O(t) CPU.</p>' },
      { term: 'B-tree height', alias: ['b-tree height', 'height bound', 'log_t'], def: 'h ≤ log_t((n + 1)/2).', purpose: 'Few disk reads.', how: 'Count minimum nodes per level.', example: 'Billion keys, h = 2.', related: 'Disk access', deep: '<p>n ≥ 2tʰ − 1.</p>' },
      { term: 'B-tree insertion', alias: ['b-tree insert', 'insertion', 'single pass', 'proactive split'], def: 'Insert into a leaf, splitting full nodes on the way down.', purpose: 'One downward pass.', how: 'Split root first if full.', example: 'Tree grows at the top.', related: 'Split', deep: '<p>O(h) disk accesses.</p>' },
      { term: 'B-tree deletion', alias: ['b-tree delete', 'merge', 'borrow'], def: 'Remove a key while keeping ≥ t − 1 keys per node.', purpose: 'Avoid underflow.', how: 'Predecessor/successor, merge, borrow from sibling.', example: 'Root empties → shrink.', related: 'Insertion', deep: '<p>Single downward pass.</p>' },
      { term: '2-3-4 tree', alias: ['2-3-4 tree', '2-3 tree', 'b+-tree', 'b+ tree'], def: 'The B-tree with t = 2: 2, 3 or 4 children per internal node.', purpose: 'Simplest B-tree.', how: 'Same rules.', example: 'Equivalent to red-black trees.', related: 'Red-black tree', deep: '<p>B+-trees keep data in linked leaves.</p>' }
    ],
    G: function () {
      const B = VCS.bt, T = B.makeTree(2); B.LETTERS.forEach(k => T.insert(k)); const T3 = B.makeTree(3); B.LETTERS.forEach(k => T3.insert(k));
      const s = T.search('R'), cap = B.capacity(2, 1000), hb = B.hBound(1e9, 1000);
      return {
        intro: 'Insert 21 letters with t = 2 and t = 3; size a disk index.',
        steps: [
          ['t = 2 splits', `<div class="calc">${T.log.filter(l => l.startsWith('split')).join('\n')}</div>`],
          ['t = 2 tree', `<div class="calc">root [${T.root.keys.join(' ')}] · height ${B.height(T)} · ${B.nodes(T.root)} nodes · valid ${B.check(T)}</div>`],
          ['t = 3 tree', `<div class="calc">root [${T3.root.keys.join(' ')}] · height ${B.height(T3)} · ${T3.splits} splits · valid ${B.check(T3)}</div>`],
          ['Search R (t = 2)', `<div class="calc">found ${s.found} after reading ${s.nodes} nodes</div>`],
          ['Disk index', `<div class="calc">t = 1000, height 2: up to ${cap.toLocaleString()} keys · 10⁹ keys need h ≤ ${hb.toFixed(2)}</div>`]
        ],
        result: `<p>21 keys: height ${B.height(T)} with t = 2, ${B.height(T3)} with t = 3; a height-2 tree with t = 1000 holds ${(cap / 1e9).toFixed(1)} billion keys.</p>`,
        interpret: 'Every split promotes one key; the tree only grows at the root, so leaves stay level.',
        tryit: ['Minimum keys in a B-tree with t = 3 and height 2?', `<div class="calc">2·3² − 1 = <span class="hl">${B.minKeys(2, 3)}</span></div>`],
        verify: { h2: B.height(T), h3: B.height(T3), root2: T.root.keys, ok2: B.check(T), ok3: B.check(T3), splits2: T.splits, splits3: T3.splits, n2: B.count(T.root), s, cap, hb, mk: B.minKeys(2, 3) }
      };
    },
    H: {
      tables: [
        { title: 'B-tree operations', head: ['Operation', 'Disk accesses', 'CPU time'], rows: [['Search', 'O(log_t n)', 'O(t log_t n)'], ['Create', 'O(1)', 'O(1)'], ['Insert', 'O(log_t n)', 'O(t log_t n)'], ['Delete', 'O(log_t n)', 'O(t log_t n)']] },
        { title: 'B-tree vs red-black tree', head: ['', 'B-tree', 'Red-black tree'], rows: [['Keys per node', 't − 1 … 2t − 1', '1'], ['Height', 'log_t n', '≤ 2 lg(n + 1)'], ['Designed for', 'Disk pages', 'Main memory'], ['Grows', 'At the root', 'At the leaves']] }
      ],
      choose: { options: ['B-tree / B+-tree', 'Red-black tree', 'Hash table'], questions: [['A 500 GB table index on disk with range queries', [3, 0, 1], [1, 0, 0], 'Pages.'], ['An in-memory ordered map in C++', [1, 3, 1], [0, 1, 0], 'std::map.'], ['Exact-match lookups only, in memory', [0, 1, 3], [0, 0, 1], 'Hashing.']] }
    },
    I: {
      adv: [['Few disk reads', 'Height log_t n.'], ['Balanced always', 'Equal leaf depth.'], ['Range queries', 'Ordered keys (B+).'], ['Cache-friendly', 'Large contiguous nodes.']],
      dis: [['Complex deletion', 'Many cases.'], ['Space slack', 'Nodes can be half empty.'], ['Write amplification', 'Whole pages rewritten.']],
      lim: [['Node size tied to page', 'Tuning needed.'], ['Concurrency', 'Latching splits.'], ['Write-heavy loads', 'LSM-trees compete.']],
      apps: [['Database indexes', ''], ['File systems', ''], ['Key-value stores', ''], ['Search engines', '']]
    },
    J: {
      defs: [['B-tree', `A balanced ${kw('multi-way search tree')} with ${kw('t − 1 … 2t − 1')} keys per node and all leaves at the same depth.`], ['Minimum degree', `The parameter ${kw('t ≥ 2')} bounding keys per node.`], ['Node split', `Dividing a ${kw('full')} node around its ${kw('median')}, promoting it to the parent.`]],
      two: [['Height bound?', `<p>${kw('h ≤ log_t((n + 1)/2)')}.</p>`], ['Why wide nodes?', '<p>A node fills a disk page; fewer disk accesses.</p>'], ['How does a B-tree grow taller?', '<p>Only when the root splits.</p>']],
      five: [['State the B-tree properties.', '<p>Five properties with t.</p>'], ['Explain single-pass insertion.', '<p>Split full nodes going down; root split.</p>']],
      ten: [['Insert a sequence into a B-tree of minimum degree t, showing splits, and derive the height bound.', '<p>Worked splits and n ≥ 2tʰ − 1.</p>']],
      numerical: [['Max keys in a node with t = 4?', '<div class="calc"><span class="hl">7</span></div>'], ['t = 1000, height 2: max keys?', '<div class="calc">1999·(1 + 2000 + 2000²) ≈ <span class="hl">8.0 × 10⁹</span></div>']],
      marks: '<ul class="mb-0"><li>Motivation and properties: 3.</li><li>Height: 3.</li><li>Insertion and deletion: 4.</li></ul>',
      keywords: ['B-tree', 'disk access', 'page', 'branching factor', 'minimum degree', 'full node', 'split', 'median', 'leaf depth', 'height bound', 'search', 'insert', 'delete', 'merge', '2-3-4 tree', 'B+-tree']
    },
    K: [
      { t: 'mcq', q: 'B-trees are designed mainly to minimise…', o: ['Disk accesses', 'CPU registers', 'Network packets', 'Colour bits'], a: 0, why: 'Disk I/O.', no: [null, 'No.', 'No.', 'Red-black.'] },
      { t: 'num', q: 'Maximum number of keys in a B-tree node with minimum degree t = 3?', a: 5, tol: 0, why: '2t − 1.' },
      { t: 'tf', q: 'True or false: in a B-tree all leaves have the same depth.', a: true, why: 'Property 4.' },
      { t: 'mcq', q: 'A B-tree becomes taller when…', o: ['The root splits', 'A leaf splits', 'A key is deleted', 'A search fails'], a: 0, why: 'Grows at the top.', no: [null, 'Promotes to parent.', 'May shrink.', 'No.'] },
      { t: 'num', q: 'Minimum number of keys in a B-tree with t = 2 and height 3?', a: 15, tol: 0, why: '2·2³ − 1.' },
      { t: 'order', q: 'Order a B-tree insertion step on a full child.', o: ['Find the child to descend into', 'Notice it has 2t − 1 keys', 'Split it around the median', 'Promote the median to the parent', 'Descend into the correct half'], why: 'Proactive split.' },
      { t: 'match', q: 'Match the bound (minimum degree t).', o: [['Max keys per node', '2t − 1'], ['Min keys per non-root node', 't − 1'], ['Max children', '2t'], ['Children of a node with k keys', 'k + 1']], why: 'Properties.' },
      { t: 'fill', q: 'A B-tree with t = 2 is called a 2-3-____ tree.', a: ['4'], why: 'Children 2–4.' },
      { t: 'scn', q: 'An index has 1000 keys per page and the root is cached. How many disk reads to find a key among a billion?', o: ['At most 2', 'About 30', 'About 1000', 'A billion'], a: 0, why: 'Height 2.', no: [null, 'Binary tree.', 'No.', 'No.'] },
      { t: 'mcq', q: 'Why split full nodes on the way down during insertion?', o: ['So a promoted median always has room in the parent', 'To delete keys', 'To recolour nodes', 'To sort the disk'], a: 0, why: 'Single pass.', no: [null, 'No.', 'Red-black.', 'No.'] }
    ],
    L: { scenario: 'Explain B-trees and why databases use them.', model: '<p>“A <b>B-tree</b> is a balanced multi-way search tree designed to minimise <b>disk accesses</b>: each node fills a disk page and holds many keys, giving <b>branching factors</b> of 50–2000. With <b>minimum degree</b> t, every non-root node has t − 1 to 2t − 1 keys, an internal node with k keys has k + 1 children, keys separate the subtrees’ ranges and all <b>leaves are at the same depth</b>. Since n ≥ 2tʰ − 1, <b>h ≤ log_t((n + 1)/2)</b>, so a billion keys need height 2 with t = 1000. <b>Search</b> scans a node and descends: O(log_t n) disk reads. <b>Insert</b> descends once, <b>splitting full nodes</b> around their median and promoting it; a root split is the only way the tree grows taller. <b>Delete</b> keeps nodes from underflowing by borrowing or merging. B+-trees, with data in linked leaves, power database indexes and file systems.”</p>', checklist: ['Disk model', 'Wide nodes', 'Properties', 'Minimum degree', 'Height bound', 'Search', 'Insert', 'Split', 'Root growth', 'Delete', 'B+-tree', 'Applications'] },
    M: {
      myths: [['B means binary.', 'Multi-way; probably Bayer or balanced.', ''], ['B-trees grow at the leaves.', 'At the root.', ''], ['Bigger nodes are slower.', 'Fewer disk reads.', ''], ['Nodes are always full.', 'Half-full is allowed.', ''], ['Red-black trees suit disks too.', 'Too tall.', '']],
      sheet: { def: 'Balanced multi-way search tree for disks.', flow: 'root full? split → descend (split full children) → insert in leaf', points: ['t − 1 … 2t − 1 keys.', 'Equal leaf depth.', 'h ≤ log_t((n+1)/2).', 'Median promoted.', 'Grows at root.'], keywords: ['B-tree', 'split', 'minimum degree', 'disk'], formula: 'h ≤ log_t((n + 1)/2)' }
    }
  });
})();
