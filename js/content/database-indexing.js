/* VisualCS content — Database indexing with B+ trees (sections A–M). Simulation: js/viz/database-indexing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /** Minimal B+ tree (max keys per node = MAX) recording a snapshot after every insert. */
  VCS.bptree = function (keys, MAX = 3) {
    let id = 0; const mk = leaf => ({ id: id++, leaf, keys: [], children: [], next: null });
    let root = mk(true); const trace = [];
    function findLeaf(k, path) { let n = root; while (!n.leaf) { path && path.push(n); let i = n.keys.findIndex(x => k < x); if (i < 0) i = n.keys.length; n = n.children[i]; } path && path.push(n); return n; }
    function insertParent(left, key, right, path) {
      if (left === root) { const r = mk(false); r.keys = [key]; r.children = [left, right]; root = r; return; }
      const parent = path[path.indexOf(left) - 1];
      const i = parent.children.indexOf(left);
      parent.keys.splice(i, 0, key); parent.children.splice(i + 1, 0, right);
      if (parent.keys.length > MAX) {
        const mid = Math.floor(parent.keys.length / 2), up = parent.keys[mid], sib = mk(false);
        sib.keys = parent.keys.slice(mid + 1); sib.children = parent.children.slice(mid + 1);
        parent.keys = parent.keys.slice(0, mid); parent.children = parent.children.slice(0, mid + 1);
        insertParent(parent, up, sib, path);
        return 'internal';
      }
      return null;
    }
    const snap = () => JSON.parse(JSON.stringify(root, (k, v) => (k === 'next' ? (v ? v.id : null) : v)));
    keys.forEach(k => {
      const path = []; const leaf = findLeaf(k, path); let split = null;
      leaf.keys.push(k); leaf.keys.sort((a, b) => a - b);
      if (leaf.keys.length > MAX) {
        const mid = Math.ceil(leaf.keys.length / 2), sib = mk(true);
        sib.keys = leaf.keys.slice(mid); leaf.keys = leaf.keys.slice(0, mid);
        sib.next = leaf.next; leaf.next = sib; split = 'leaf';
        const s2 = insertParent(leaf, sib.keys[0], sib, path); if (s2) split = 'leaf+internal';
      }
      trace.push({ key: k, split, tree: snap() });
    });
    const search = k => { const path = []; const leaf = findLeaf(k, path); return { path: path.map(n => n.id), found: leaf.keys.includes(k), leafId: leaf.id }; };
    const range = (a, b) => { const path = []; let leaf = findLeaf(a, path); const visited = [], out = []; while (leaf) { visited.push(leaf.id); leaf.keys.forEach(k => { if (k >= a && k <= b) out.push(k); }); if (leaf.keys[leaf.keys.length - 1] > b) break; leaf = leaf.next; } return { path: path.map(n => n.id), visited, out }; };
    const height = () => { let h = 1, n = root; while (!n.leaf) { h++; n = n.children[0]; } return h; };
    return { trace, search, range, height, root: () => snap() };
  };
  VCS.bpKeys = [10, 20, 5, 6, 12, 30, 7, 17, 3, 25, 40, 35, 15, 8, 1, 22, 28, 33];

  VCS.defineTopic('database-indexing', {
    tagline: 'Without an index the database must read <b>every page</b> of the table. A <b>B+ tree</b> index keeps keys sorted in a short, wide tree so a lookup reads only a <b>few pages</b> — and range queries walk the linked leaves.',
    A: {
      what: 'A database index is an auxiliary data structure — usually a <b>B+ tree</b> — that maps column values to the locations of rows, so queries can find matching rows without scanning the whole table.',
      why: 'Tables live on disk in pages (e.g. 8 KB). Scanning millions of pages for one customer is slow. Bayer and McCreight (1970) designed B-trees for disk: very high fan-out keeps the tree only 3–4 levels deep even for billions of rows, minimising page reads.',
      problem: 'Fast lookups (WHERE id = 42), range queries (WHERE date BETWEEN …), ordered results and joins — trading extra storage and slower writes for much faster reads.',
      where: 'Every relational database: PostgreSQL and MySQL/InnoDB (primary keys are clustered B+ trees), SQL Server, Oracle, SQLite; also file systems (NTFS, ext4 directories) and key-value stores.',
      happens: 'The engine starts at the root page, compares the search key with separator keys to choose a child pointer, descends to a leaf containing the key and its row pointer, then reads the row. Range scans continue sideways through linked leaves.',
      model: '<b>The index at the back of a textbook — organised as a tree of signposts.</b> Instead of reading every page, you follow “A–F → this way, G–M → that way” until you reach the exact page.',
      outcomes: ['Explain why a full table scan is O(N) page reads and a B+ tree lookup is O(log N).', 'Insert keys into a B+ tree with leaf and internal splits.', 'Trace a point search and a range scan.', 'Compare clustered vs non-clustered indexes and B+ tree vs hash index.', 'Explain the write/storage cost of indexes and when NOT to index.']
    },
    B: {
      title: 'A textbook index',
      story: 'To find “photosynthesis” in a 900-page biology book you don’t read every page. You open the index, jump to “P”, scan a short list and get page 412. The index costs extra pages, and every time the book is revised the index must be updated too.',
      life: [['📕', 'Book pages', 'Table data pages.'], ['🔤', 'Alphabetical index', 'B+ tree sorted by key.'], ['🪧', '“P–R → page 3 of index”', 'Internal node separators.'], ['📍', '“photosynthesis: p. 412”', 'Leaf entry: key → row pointer.'], ['✍️', 'Updating the index on revision', 'Index maintenance on INSERT/UPDATE.']],
      tech: [['💾', 'Pages / blocks', 'Unit of disk I/O (e.g. 8 KB).'], ['🌳', 'B+ tree', 'Balanced, high fan-out search tree.'], ['🔑', 'Separator keys', 'In internal nodes, direct the search.'], ['🍃', 'Leaf nodes', 'Hold all keys + pointers, linked in order.'], ['🧭', 'Query planner', 'Chooses index scan vs table scan.']],
      map: [['Book index', 'Secondary (non-clustered) index', 'A clustered index stores the rows themselves in key order — like a dictionary, where the content is already alphabetical.'], ['Looking up a letter section', 'Descending internal nodes', 'Each node holds hundreds of keys in practice, not 3.'], ['Re-indexing after edits', 'Page splits on insert', 'Splits keep the tree balanced automatically; all leaves stay at the same depth.']],
      reality: 'Real B+ tree nodes are disk pages holding hundreds of keys (fan-out ~100–500), so height 3–4 covers billions of rows; the top levels are usually cached in memory, so a lookup often costs just 1–2 disk reads.'
    },
    C: {
      intro: 'Structure of a B+ tree index.',
      math: `<div class="formula" style="font-size:1.1rem">height ≈ ⌈log<sub>f</sub>(N)⌉ &nbsp;&nbsp;(f = fan-out)&nbsp;&nbsp;&nbsp; full scan = ⌈N / rows per page⌉ page reads&nbsp;&nbsp;&nbsp; index lookup ≈ height + 1 page reads</div>`,
      diagram: {
        w: 1100, h: 330, title: 'B+ tree index over a table', desc: 'A root node with separator keys points to internal nodes, which point to leaf nodes holding sorted keys with row pointers. Leaves are linked left to right for range scans. Row pointers lead into heap pages of the table.',
        nodes: [['root', 450, 20, 200, 60, 'Root page', '[ 20 ]', 'p', { d: 'Separator keys: < 20 go left, ≥ 20 go right.' }], ['i1', 200, 110, 220, 60, 'Internal page', '[ 6 | 12 ]', 'blue'], ['i2', 680, 110, 220, 60, 'Internal page', '[ 30 | 35 ]', 'blue'], ['l1', 20, 210, 160, 60, 'Leaf', '1 3 5', 'green'], ['l2', 200, 210, 160, 60, 'Leaf', '6 7 8 10', 'green'], ['l3', 380, 210, 160, 60, 'Leaf', '12 15 17', 'green'], ['l4', 560, 210, 160, 60, 'Leaf', '20 22 25 28', 'green'], ['l5', 740, 210, 160, 60, 'Leaf', '30 33', 'green'], ['l6', 920, 210, 160, 60, 'Leaf', '35 40', 'green'], ['heap', 380, 290, 340, 36, 'Table heap pages (rows)', '', 'slate']],
        edges: [['root', 'i1', '< 20'], ['root', 'i2', '≥ 20'], ['i1', 'l1', ''], ['i1', 'l2', ''], ['i1', 'l3', ''], ['i2', 'l4', ''], ['i2', 'l5', ''], ['i2', 'l6', ''], ['l1', 'l2', '→', { dash: true }], ['l2', 'l3', '→', { dash: true }], ['l3', 'l4', '→', { dash: true }], ['l4', 'l5', '→', { dash: true }], ['l5', 'l6', '→', { dash: true }], ['l3', 'heap', 'row ptr', { dash: true }]]
      },
      legend: [['p', 'Root'], ['blue', 'Internal (separators)'], ['green', 'Leaves (keys + row pointers, linked)']]
    },
    D: {
      intro: 'Watch a B+ tree (max 3 keys per node) being built one insert at a time — including leaf splits and splits that propagate upward — then search for a key and run a range query, counting page reads against a full table scan.',
      whatif: 'Notice the tree only grows in height when the root splits, so all leaves always stay at the same depth (balanced). Inserts that cause splits cost extra writes — the price of fast reads.',
      reality: 'PostgreSQL uses B-tree indexes by default (CREATE INDEX); InnoDB stores the table itself as a clustered B+ tree on the primary key, and secondary indexes store primary-key values as row pointers.'
    },
    E: [
      ['Start: rows in heap pages', 'Without an index, rows sit in pages in insertion order.', 'A query must scan every page: O(N).', 'Storage engine', 'Rows', 'Heap pages', 'Build an index.'],
      ['Insert keys into leaves', 'Each new key goes into the correct leaf in sorted order.', 'Leaves hold every key, sorted.', 'B+ tree insert', 'Key', 'Updated leaf', 'Split if full.'],
      ['Split a full leaf', 'An overfull leaf splits in two; the first key of the right half is copied up as a separator.', 'Keeps nodes within capacity.', 'Leaf split', 'Overfull leaf', 'Two leaves + new separator', 'Propagate.'],
      ['Split internal nodes / grow root', 'Overfull internal nodes split and push their middle key up; a root split adds a level.', 'Tree stays balanced; height grows logarithmically.', 'Internal split', 'Overfull internal node', 'Taller balanced tree', 'Search.'],
      ['Point search', 'From root, follow the child whose range contains the key, down to the leaf.', 'Reads only height-many pages.', 'Index lookup', 'Search key', 'Leaf entry → row', 'Range queries.'],
      ['Range scan via leaf links', 'Find the first key, then walk right through linked leaves until the upper bound.', 'Ordered results without re-descending.', 'Index range scan', 'Bounds', 'All keys in range', 'Planner decides when worth it.']
    ],
    F: [
      { term: 'Index', def: 'A data structure that speeds up finding rows by column values.', purpose: 'Avoid full table scans.', how: 'Maps key → row location; kept in sync on writes.', example: 'CREATE INDEX idx_email ON users(email);', related: 'Query planner', deep: '<p>Every index slows INSERT/UPDATE/DELETE (must be maintained) and costs storage; index columns used in frequent WHERE, JOIN and ORDER BY clauses.</p>' },
      { term: 'B+ tree', alias: ['b-tree', 'btree', 'b+tree'], def: 'A balanced search tree where internal nodes hold separator keys and all data entries are in linked leaves.', purpose: 'Logarithmic lookups and efficient range scans on disk.', how: 'High fan-out nodes = pages; splits on overflow keep it balanced.', example: 'Fan-out 400, height 3 → 64 million keys.', related: 'Page split', deep: '<p>B-tree (Bayer & McCreight, 1970) stores values in internal nodes too; B+ tree keeps them only in leaves, increasing fan-out and enabling leaf chaining.</p>' },
      { term: 'Full table scan', alias: ['sequential scan', 'table scan'], def: 'Reading every page of a table to evaluate a condition.', purpose: 'Baseline access path.', how: 'O(N) pages.', example: '1M rows, 100 rows/page → 10,000 page reads.', related: 'Selectivity', deep: '<p>For low-selectivity predicates (most rows match) a sequential scan can beat an index because sequential I/O is cheaper than many random reads.</p>' },
      { term: 'Clustered index', alias: ['clustered', 'non-clustered', 'secondary index'], def: 'An index whose leaf level IS the table, stored in key order (one per table).', purpose: 'Fast range scans on the key; no extra lookup.', how: 'InnoDB primary key; SQL Server clustered index.', example: 'Orders clustered by order_id.', related: 'Secondary index', deep: '<p>A non-clustered (secondary) index stores key + pointer; reading the row needs an extra lookup unless the index is <b>covering</b> (contains all needed columns).</p>' },
      { term: 'Page split', alias: ['split'], def: 'Dividing a full node into two and adding a separator to the parent.', purpose: 'Maintain capacity and balance.', how: 'Leaf: copy up first key of right half. Internal: move middle key up.', example: 'Inserting 30 into [10, 12, 20] splits it.', related: 'Fill factor', deep: '<p>Random-key inserts (e.g. UUIDv4) cause many splits and fragmentation; sequential keys append to the rightmost leaf.</p>' },
      { term: 'Selectivity & query planner', alias: ['selectivity', 'explain', 'query plan'], def: 'Selectivity = fraction of rows a predicate matches; the planner uses statistics to choose an index or table scan.', purpose: 'Pick the cheapest plan.', how: 'EXPLAIN shows Index Scan vs Seq Scan.', example: 'email = ? → index; country = ‘LK’ (90%) → seq scan.', related: 'Statistics', deep: '<p>Composite indexes (a, b) serve queries on a or (a, b) but not b alone — the leftmost-prefix rule.</p>' },
      { term: 'Hash index', def: 'Index using a hash table for equality lookups.', purpose: 'O(1) equality search.', how: 'hash(key) → bucket → row pointer.', example: 'Memory engines; PostgreSQL hash indexes.', related: 'B+ tree', deep: '<p>Hash indexes cannot serve range queries or ORDER BY, which is why B+ trees are the default.</p>' }
    ],
    G: function () {
      const t = VCS.bptree(VCS.bpKeys), s = t.search(25), r = t.range(7, 17);
      const N = 1e6, perPage = 100, fan = 300;
      const h = Math.ceil(Math.log(N) / Math.log(fan));
      return {
        intro: `Insert ${VCS.bpKeys.length} keys into a B+ tree with max 3 keys per node, then compare costs at realistic scale. Computed live.`,
        steps: [
          ['Inserts and splits', `<div class="calc">${t.trace.map(x => `insert ${String(x.key).padStart(2)}${x.split ? '  → ' + x.split + ' split' : ''}`).join('\n')}</div>`],
          ['Final height', `<div class="calc">height = <span class="hl">${t.height()}</span> levels for ${VCS.bpKeys.length} keys (fan-out ≤ 4)</div>`],
          ['Search for 25', `<div class="calc">pages visited: ${s.path.length} (root → … → leaf) · found: ${s.found}</div>`],
          ['Range 7 ≤ key ≤ 17', `<div class="calc">descend to the first leaf, then follow next-pointers across ${r.visited.length} leaf page(s)\nresult: ${r.out.join(', ')}</div>`],
          ['At scale: 1,000,000 rows', `<div class="calc">full scan = 1,000,000 / ${perPage} = <span class="hl">10,000</span> page reads\nB+ tree, fan-out ${fan}: height = ⌈log₃₀₀(10⁶)⌉ = ${h} → ≈ ${h} index pages + 1 table page = <span class="hl">${h + 1}</span> reads</div>`]
        ],
        result: `<p>One lookup: ~${h + 1} page reads instead of 10,000 — a ~${Math.round(10000 / (h + 1))}× reduction.</p>`,
        interpret: 'Because fan-out is huge, height grows extremely slowly: 10⁹ rows needs only about 4 levels at fan-out 300. That is why indexed lookups stay fast as tables grow.',
        tryit: ['With fan-out 200 and 8,000,000 keys, what is the B+ tree height? How many page reads does a full scan need at 80 rows/page?', '<div class="calc">200² = 40,000; 200³ = 8,000,000 → height = <span class="hl">3</span>\nfull scan = 8,000,000 / 80 = <span class="hl">100,000</span> pages</div>']
      };
    },
    H: {
      tables: [{ title: 'Access paths compared', head: ['Aspect', 'Full table scan', 'B+ tree index', 'Hash index'], rows: [['Equality lookup', 'O(N)', 'O(log N)', 'O(1) average'], ['Range query', 'O(N)', 'O(log N + k)', 'Not supported'], ['ORDER BY key', 'Needs sort', 'Already ordered', 'Needs sort'], ['Write cost', 'None extra', 'Maintain tree (splits)', 'Maintain buckets'], ['Storage', 'None extra', 'Extra pages', 'Extra pages']] }, { title: 'Clustered vs non-clustered index', head: ['Aspect', 'Clustered', 'Non-clustered'], rows: [['Leaf contains', 'The full rows', 'Key + pointer'], ['Per table', 'One', 'Many'], ['Range scans', 'Very fast', 'Extra lookups per row (unless covering)'], ['Example', 'InnoDB primary key', 'Index on email']] }],
      choose: { options: ['Add B+ tree index', 'No index (scan)', 'Hash index'], questions: [['Is the column used in frequent, selective WHERE/JOIN filters?', [3, 0, 2], [0, 2, 0], 'Selective predicates benefit most.'], ['Do you need range queries or ORDER BY on it?', [3, 0, 0], [1, 1, 2], 'Only ordered indexes help ranges.'], ['Is the table write-heavy with rare reads on that column?', [0, 3, 0], [2, 0, 1], 'Indexes slow writes.']] }
    },
    I: {
      adv: [['Fast lookups', 'O(log N) page reads.'], ['Range and order', 'Linked leaves give ordered scans.'], ['Joins', 'Index nested-loop joins become cheap.'], ['Constraints', 'Unique indexes enforce uniqueness.']],
      dis: [['Slower writes', 'Every insert/update maintains each index.'], ['Storage', 'Indexes can rival table size.'], ['Fragmentation', 'Random inserts cause splits.'], ['Planner complexity', 'Wrong statistics → bad plans.']],
      lim: [['Low-selectivity columns', 'Booleans/countries rarely benefit.'], ['Leading-wildcard LIKE ‘%abc’', 'Cannot use a B+ tree prefix.'], ['Functions on indexed columns', 'WHERE LOWER(email) = … needs an expression index.'], ['Tiny tables', 'A scan is already fast.']],
      apps: [['E-commerce', 'Lookup orders by id or customer.'], ['Authentication', 'Users by unique email.'], ['Banking', 'Transactions by account and date range.'], ['Search pagination', 'ORDER BY created_at with an index.'], ['File systems', 'Directory entries in B-trees.']]
    },
    J: {
      defs: [['Index', `A data structure that ${kw('speeds up retrieval')} of rows by column values at the cost of ${kw('extra storage')} and ${kw('slower writes')}.`], ['B+ tree', `A ${kw('balanced')}, high-${kw('fan-out')} tree with keys only in ${kw('linked leaves')}, giving ${kw('O(log N)')} search.`], ['Clustered index', `An index whose leaves ${kw('store the table rows')} in key order.`]],
      two: [['Why are B+ trees preferred over binary search trees on disk?', '<p>High <mark class="kw">fan-out</mark> → very <mark class="kw">shallow</mark> tree → few <mark class="kw">page reads</mark>.</p>'], ['Why do B+ tree leaves have links?', '<p>For efficient <mark class="kw">range scans</mark> without returning to the root.</p>'], ['Give one disadvantage of indexes.', '<p><mark class="kw">Slower writes</mark> (index maintenance) and extra storage.</p>']],
      five: [['Explain insertion into a B+ tree with splitting.', '<p>Insert into leaf in order → overflow → split leaf, copy up first key of right node → parent overflow → split internal, move middle key up → root split increases height. Illustrate with Section G inserts.</p>'], ['Compare clustered and non-clustered indexes.', '<p>Use the Section H table.</p>']],
      ten: [['Explain how indexing improves query performance. Describe the structure, search, insertion and range scan of B+ trees, and discuss trade-offs.', '<p>Introduction (pages, full scan cost) → B+ tree structure diagram → search algorithm → insertion with splits (worked) → range scans → cost calculation at scale (Section G) → clustered vs secondary, hash indexes → when not to index → conclusion.</p>']],
      compare: [['Compare B+ tree and hash indexes.', '<p>Use the access-path table in Section H.</p>']],
      numerical: [['A table has 2,000,000 rows, 50 rows per page. A B+ tree has fan-out 100. Compare page reads for a full scan and an index lookup.', '<div class="calc">full scan = 2,000,000 / 50 = <span class="hl">40,000</span> pages\nheight = ⌈log₁₀₀(2,000,000)⌉ = ⌈3.15⌉ = 4 → index ≈ 4 + 1 = <span class="hl">5</span> pages</div>']],
      marks: '<ul class="mb-0"><li>Why indexes (pages, O(N) vs O(log N)): 2.</li><li>B+ tree structure diagram: 2.</li><li>Search + insertion with split: 4.</li><li>Trade-offs: 2.</li></ul>',
      keywords: ['index', 'B+ tree', 'fan-out', 'page / block', 'leaf node', 'internal node', 'split', 'balanced', 'range scan', 'clustered index', 'full table scan', 'O(log N)']
    },
    K: [
      { t: 'mcq', q: 'Without an index, finding WHERE id = 42 in a large table requires…', o: ['O(1) page reads', 'O(log N) page reads', 'A full table scan, O(N) pages', 'Reading only the first page'], a: 2, why: 'Without any ordering structure every page must be checked.', no: ['Hash index behaviour.', 'B+ tree behaviour.', null, 'No.'] },
      { t: 'num', q: 'Fan-out 100: how many levels are needed to index 1,000,000 keys?', a: 3, tol: 0, why: '100³ = 1,000,000.' },
      { t: 'tf', q: 'True or false: in a B+ tree all leaves are at the same depth.', a: true, why: 'True — splits propagate upwards, so the tree stays balanced.' },
      { t: 'fill', q: 'When a B+ tree node exceeds its capacity it ____ into two nodes.', a: ['splits', 'split'], why: 'A page split.' },
      { t: 'scn', q: 'A query WHERE email LIKE "%@gmail.com" is slow despite an index on email. Why?', o: ['Index is corrupt', 'Leading wildcard prevents using the B+ tree prefix order', 'Too many indexes', 'Email is a primary key'], a: 1, why: 'The tree is ordered by the beginning of the string.', no: ['Unlikely.', null, 'Not the cause.', 'Irrelevant.'] },
      { t: 'scn', q: 'Bulk inserts became 3× slower after adding 6 new indexes. Explanation?', o: ['Disk failure', 'Each insert must update every index', 'Indexes compress data', 'Planner bug'], a: 1, why: 'Index maintenance is the write cost of faster reads.', no: ['Unrelated.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order a B+ tree point lookup.', o: ['Read the root page', 'Choose the child pointer using separator keys', 'Repeat down internal levels', 'Reach the leaf and find the key', 'Follow the row pointer to the table page'], why: 'Root → internal → leaf → row.' },
      { t: 'match', q: 'Match the index type to the query it serves best.', o: [['B+ tree', 'WHERE date BETWEEN a AND b'], ['Hash index', 'WHERE id = 42 only'], ['Clustered index', 'Range scans returning full rows'], ['No index', 'Tiny lookup tables']], why: 'Choose by access pattern.' },
      { t: 'num', q: 'Full scan page reads for 500,000 rows at 100 rows per page?', a: 5000, tol: 0, why: '500,000 / 100.' },
      { t: 'mcq', q: 'A composite index on (last_name, first_name) can efficiently serve…', o: ['WHERE first_name = ?', 'WHERE last_name = ?', 'WHERE age = ?', 'Any query'], a: 1, why: 'Leftmost-prefix rule.', no: ['Not the leftmost column.', null, 'Not indexed.', 'No.'] }
    ],
    L: { scenario: 'A startup’s “find user by email” query got slower and slower as they grew to 5 million users. The CTO asks you why and what to do.', model: '<p>“Without an index, the database reads every page of the users table to find one email — a <b>full table scan</b>, which grows linearly with users. Add an index: <code>CREATE UNIQUE INDEX ON users(email)</code>. The database builds a <b>B+ tree</b>: a sorted, very wide tree of pages. A lookup starts at the root and follows a few signposts down to the right <b>leaf</b> — about 3–4 page reads even for millions of users — instead of tens of thousands. It also enforces uniqueness. The cost: extra storage and slightly slower inserts, because the tree must be updated (sometimes <b>splitting</b> pages). Check with <code>EXPLAIN</code> that it switched from Seq Scan to Index Scan.”</p>', checklist: ['Full table scan is O(N)', 'B+ tree gives O(log N) lookups', 'Few page reads due to high fan-out', 'Write/storage trade-off', 'Unique index bonus', 'Verify with EXPLAIN'] },
    M: {
      myths: [['More indexes always make a database faster.', 'They speed some reads but slow every write.', ''], ['B-tree means binary tree.', 'B-trees have hundreds of children per node.', ''], ['An index is always used if it exists.', 'The planner may prefer a scan for low selectivity.', ''], ['B+ tree internal nodes hold the rows.', 'Data entries are in the leaves (or the table).', ''], ['Hash indexes are better for everything.', 'They cannot do ranges or ordering.', '']],
      sheet: { def: 'Auxiliary structure (usually a B+ tree) mapping keys to rows for O(log N) lookups and ordered range scans.', flow: 'query → planner (stats) → index scan: root → internal (separators) → leaf (key → row ptr) → row ; range: walk linked leaves ; insert: leaf split → copy up → internal split → root grows', points: ['Full scan O(N) pages; index ≈ height + 1.', 'High fan-out → height 3–4 for billions.', 'All leaves same depth (balanced).', 'Clustered = rows in leaves; secondary = pointers.', 'Indexes slow writes and use storage.'], keywords: ['B+ tree', 'fan-out', 'page split', 'range scan', 'clustered index'] }
    }
  });
})();
