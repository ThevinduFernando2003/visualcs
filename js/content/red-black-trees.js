/* VisualCS content — red-black trees: the five red-black properties, black-height and the 2·lg(n+1) height bound, query operations in O(lg n), rotations, insertion as a red leaf followed by RB-INSERT-FIXUP's three cases (uncle red: recolour; uncle black, zig-zag: rotate; uncle black, straight: rotate and recolour), and where red-black trees are used (sections A–M). Simulation: js/viz/red-black-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** CLRS-style red-black tree with a shared NIL sentinel; insertion logs each fix-up case. */
  function makeTree() {
    const NIL = { red: false, key: null }; NIL.l = NIL.r = NIL.p = NIL;
    const T = { NIL, root: NIL, log: [], cases: [0, 0, 0] };
    const rotL = x => { const y = x.r; x.r = y.l; if (y.l !== NIL) y.l.p = x; y.p = x.p; if (x.p === NIL) T.root = y; else if (x === x.p.l) x.p.l = y; else x.p.r = y; y.l = x; x.p = y; };
    const rotR = x => { const y = x.l; x.l = y.r; if (y.r !== NIL) y.r.p = x; y.p = x.p; if (x.p === NIL) T.root = y; else if (x === x.p.r) x.p.r = y; else x.p.l = y; y.r = x; x.p = y; };
    T.insert = (key, snap) => {
      let z = { key, red: true, l: NIL, r: NIL, p: NIL }, y = NIL, x = T.root;
      while (x !== NIL) { y = x; x = key < x.key ? x.l : x.r; }
      z.p = y; if (y === NIL) T.root = z; else if (key < y.key) y.l = z; else y.r = z;
      T.log.push(`insert ${key} red`); snap && snap(`Insert ${key} as a red leaf`, key);
      while (z.p.red) {
        const left = z.p === z.p.p.l, u = left ? z.p.p.r : z.p.p.l;
        if (u.red) { z.p.red = false; u.red = false; z.p.p.red = true; T.cases[0]++; T.log.push(`case 1: recolour ${z.p.key}, ${u.key} black; ${z.p.p.key} red`); snap && snap(`Case 1 — uncle ${u.key} is red: recolour ${z.p.key} and ${u.key} black, ${z.p.p.key} red; move up to ${z.p.p.key}`, z.p.p.key); z = z.p.p; continue; }
        if (left ? z === z.p.r : z === z.p.l) { z = z.p; T.cases[1]++; T.log.push(`case 2: rotate ${left ? 'left' : 'right'} at ${z.key}`); left ? rotL(z) : rotR(z); snap && snap(`Case 2 — inner (zig-zag) child: rotate ${left ? 'left' : 'right'} at ${z.key} to make a straight line`, z.p.key); }
        z.p.red = false; z.p.p.red = true; const g = z.p.p; T.cases[2]++; T.log.push(`case 3: recolour, rotate ${left ? 'right' : 'left'} at ${g.key}`); left ? rotR(g) : rotL(g); snap && snap(`Case 3 — outer (straight) child: colour ${z.p.key} black, ${g.key} red, rotate ${left ? 'right' : 'left'} at ${g.key}`, z.p.key);
      }
      if (T.root.red) { T.root.red = false; T.log.push('root black'); snap && snap('Colour the root black (property 2)', T.root.key); }
    };
    T.search = key => { let x = T.root, n = 0; while (x !== NIL && x.key !== key) { n++; x = key < x.key ? x.l : x.r; } return { found: x !== NIL, comparisons: n + 1 }; };
    return T;
  }
  const height = (T, x = T.root) => x === T.NIL ? 0 : 1 + Math.max(height(T, x.l), height(T, x.r));
  /** Check the five properties; return black-height or -1 if violated. */
  function check(T) {
    const N = T.NIL; let ok = !T.root.red, redRed = false;
    const bh = x => { if (x === N) return 1; if (x.red && (x.l.red || x.r.red)) redRed = true; const a = bh(x.l), b = bh(x.r); if (a < 0 || b < 0 || a !== b) return -1; return a + (x.red ? 0 : 1); };
    const b = bh(T.root); return { rootBlack: ok, noRedRed: !redRed, blackHeight: b, valid: ok && !redRed && b > 0 };
  }
  const inorder = (T, x = T.root, a = []) => { if (x !== T.NIL) { inorder(T, x.l, a); a.push(`${x.key}${x.red ? 'R' : 'B'}`); inorder(T, x.r, a); } return a; };
  const bound = n => 2 * Math.log2(n + 1);
  const KEYS = [41, 38, 31, 12, 19, 8];
  const KEYS2 = [11, 2, 14, 1, 7, 15, 5, 8, 4];
  VCS.rbt = { makeTree, height, check, inorder, bound, KEYS, KEYS2 };

  VCS.defineTopic('red-black-trees', {
    tagline: 'A <b>red-black tree</b> is a BST whose nodes are coloured so that no path is more than twice as long as another: height ≤ <b>2·lg(n + 1)</b>, so every operation is <b>O(lg n)</b>. Insertion adds a red leaf and repairs violations with <b>recolouring and at most two rotations</b>.',
    A: {
      what: 'All basic BST operations are O(h) for height h; operations are fast when the tree is short but degrade to a linked list when it is tall. Red-black trees are balanced BSTs that guarantee O(lg n) time for n nodes in the worst case. They are everywhere: the C++ Standard Template Library’s set, multiset, map and multimap, Java’s TreeMap (a NavigableMap implementation), and the symbol tables of many language runtimes and of BSD Unix kernels. Each node carries one extra bit, its colour, red or black, and the leaves are NIL sentinels. A red-black tree satisfies five properties: (1) every node is either red or black; (2) the root is black; (3) every leaf (NIL) is black; (4) if a node is red, both its children are black — no two reds in a row; (5) for each node, all simple paths from it down to descendant leaves contain the same number of black nodes. That number, not counting the node itself, is its black-height bh(x). The height bound follows: a subtree rooted at x contains at least 2^bh(x) − 1 internal nodes (by induction on height), and because reds cannot be adjacent at least half the nodes on any root-to-leaf path are black, so bh(root) ≥ h/2. Hence n ≥ 2^(h/2) − 1, giving h ≤ 2 lg(n + 1). Query operations — SEARCH, MINIMUM, MAXIMUM, PREDECESSOR, SUCCESSOR — are unchanged from an ordinary BST and therefore run in O(lg n). The modifying operations INSERT and DELETE also run in O(lg n) but must restore the properties, using recolouring and rotations. A rotation is a local O(1) operation that changes a few pointers and preserves the BST property: LEFT-ROTATE(x) makes x’s right child y the root of the subtree, with x as y’s left child and y’s former left subtree becoming x’s right subtree; RIGHT-ROTATE is symmetric. To insert z, insert it as in a BST and colour it red. Properties 1, 3 and 5 still hold (a red node adds no black height); only property 2 (z is the root) or property 4 (z’s parent is red) can fail. RB-INSERT-FIXUP loops while z’s parent is red. Case 1: z’s uncle is red — recolour the parent and uncle black and the grandparent red, then move z up to the grandparent and continue (this pushes the problem up two levels and is the only case that loops). Case 2: the uncle is black and z is an inner child (a zig-zag: right child of a left child, or vice versa) — rotate at the parent to turn it into case 3. Case 3: the uncle is black and z is an outer child (a straight line) — colour the parent black and the grandparent red and rotate at the grandparent; the loop then ends. Finally colour the root black. Insertion therefore takes O(lg n) time with at most two rotations; deletion likewise takes O(lg n) with at most three rotations.',
      why: 'Red-black trees are the workhorse ordered map of systems software; understanding them explains the guarantees behind std::map, TreeMap and kernel schedulers.',
      problem: 'Guarantee O(lg n) worst-case search, insert and delete in a dynamic ordered set.',
      where: 'C++ std::map/set, Java TreeMap/TreeSet, Linux’s completely fair scheduler and memory maps, database and language-runtime symbol tables.',
      happens: 'Insert red leaf → while parent red: uncle red → recolour and move up (case 1); uncle black → rotate (case 2 then case 3) → root black.',
      model: '<b>A road network with toll gates:</b> black nodes are toll gates and every route from the city centre to the edge passes the same number of gates; red nodes are free roads, never two in a row — so no route can be more than twice as long as another.',
      outcomes: ['State the five red-black properties.', 'Define black-height and prove h ≤ 2 lg(n + 1).', 'Perform left and right rotations.', 'Insert using the three fix-up cases.', 'Explain where red-black trees are used and why.']
    },
    B: {
      title: 'Inserting 41, 38, 31, 12, 19, 8',
      story: 'Insert 41: it becomes the black root. 38 is a red child — fine. 31 makes a red-red line 41–38–31 with a black (NIL) uncle: case 3 recolours 38 black, 41 red and rotates right, so 38 is the root. 12 joins under 31; its uncle 41 is red, so case 1 recolours 31 and 41 black and 38 red — then the root is coloured black again. 19 is the right child of 12, a zig-zag with a black uncle: case 2 rotates left at 12, then case 3 rotates right at 31, putting 19 above 12 and 31. Finally 8 under 12 has a red uncle 31: case 1 recolours. Six keys, height 4, black-height 2, all properties hold.',
      life: [['🛣️', 'Toll gates on routes', 'Equal black count.'], ['🚦', 'No two reds in a row', 'Property 4.'], ['🔄', 'Re-routing a junction', 'Rotation.'], ['🎨', 'Repainting signs', 'Recolouring.'], ['📏', 'At most twice as long', 'Height bound.']],
      tech: [['C++ std::map / std::set', 'Red-black trees', ''], ['Java TreeMap', 'NavigableMap', ''], ['Linux CFS scheduler', 'Tasks by virtual runtime', ''], ['Linux VMAs', 'Memory areas', '']],
      map: [['Toll gate', 'Black node', ''], ['Free road', 'Red node', ''], ['Gate count', 'Black-height', ''], ['Re-routing', 'Rotation', '']],
      reality: 'Linux’s completely fair scheduler keeps runnable tasks in a red-black tree keyed by virtual runtime and always runs the leftmost.'
    },
    C: {
      intro: 'Colours enforce balance; recolouring and rotations restore it.',
      math: `<div class="formula">size(x) ≥ 2^bh(x) − 1 &nbsp;·&nbsp; bh(root) ≥ h/2 &nbsp;⇒&nbsp; n ≥ 2^(h/2) − 1 &nbsp;⇒&nbsp; h ≤ 2·lg(n + 1)</div>
        <div class="formula">insert/delete: O(lg n) · insert ≤ 2 rotations · delete ≤ 3 rotations</div>`,
      diagram: {
        w: 1100, h: 200, title: 'RB-INSERT-FIXUP', desc: 'Insert red; while the parent is red, the uncle decides the case.',
        nodes: [['i', 10, 70, 170, 60, 'Insert red leaf', 'BST insert', 'red'], ['q', 220, 70, 170, 60, 'Parent red?', 'else done', 'amber'], ['c1', 440, 10, 200, 56, 'Case 1: uncle red', 'recolour, move up', 'purple'], ['c2', 440, 134, 200, 56, 'Case 2: zig-zag', 'rotate at parent', 'blue'], ['c3', 690, 134, 200, 56, 'Case 3: straight', 'recolour + rotate', 'blue'], ['r', 920, 70, 160, 60, 'Root black', 'done', 'slate']],
        edges: [['i', 'q', ''], ['q', 'c1', 'uncle red'], ['q', 'c2', 'uncle black'], ['c1', 'q', 'loop'], ['c2', 'c3', ''], ['c3', 'r', '']]
      },
      legend: [['red', 'New red node'], ['purple', 'Recolour'], ['blue', 'Rotate'], ['slate', 'Finish']]
    },
    D: {
      intro: 'Insert keys one at a time and see each fix-up case recolour or rotate the tree; compare the height with the 2·lg(n + 1) bound.',
      whatif: 'Insert 1…n in sorted order: how does the height compare with a plain BST’s n?',
      reality: 'Deletion has four fix-up cases of its own; insertion shows the core ideas.'
    },
    E: [
      ['Why balance', 'O(h) operations.', 'Guarantee O(lg n).', 'Worst case', 'Keys', 'Tree', 'Properties.'],
      ['Five properties', 'Colours, black root, black leaves, no red-red, equal black count.', 'Shape control.', 'Black-height', 'Tree', 'Valid?', 'Height.'],
      ['Height bound', 'h ≤ 2 lg(n + 1).', 'Logarithmic.', 'Induction', 'bh', 'Bound', 'Rotations.'],
      ['Rotations', 'O(1), keep BST order.', 'Restructure.', 'Left/right', 'Node', 'Subtree', 'Insert.'],
      ['Insert and fix-up', 'Red leaf; cases 1–3.', 'Restore properties.', 'Uncle colour', 'Key', 'Tree', 'Root.'],
      ['Finish', 'Root black; O(lg n).', 'At most 2 rotations.', 'Delete: 3', 'Tree', 'Valid tree', 'Done.']
    ],
    F: [
      { term: 'Red-black tree', alias: ['red-black tree', 'red black tree', 'rb tree', 'rbt'], def: 'A BST with node colours satisfying five properties that bound its height.', purpose: 'Worst-case O(lg n).', how: 'Recolour and rotate on update.', example: 'std::map.', related: 'Treap', deep: '<p>Guibas & Sedgewick, 1978.</p>' },
      { term: 'Red-black properties', alias: ['red-black properties', 'five properties', 'no red-red'], def: 'Red/black nodes; black root; black NIL leaves; red nodes have black children; equal black counts on all paths.', purpose: 'Balance.', how: 'Checked after updates.', example: 'Red parent + red child violates 4.', related: 'Black-height', deep: '<p>Insertion can break only 2 or 4.</p>' },
      { term: 'Black-height', alias: ['black-height', 'black height', 'bh'], def: 'Number of black nodes on any path from a node down to a leaf, excluding the node.', purpose: 'Height proof.', how: 'Equal on all paths.', example: 'bh = 2.', related: 'Height bound', deep: '<p>size ≥ 2^bh − 1.</p>' },
      { term: 'Height bound', alias: ['height bound', '2 lg(n+1)', 'height of a red-black tree'], def: 'h ≤ 2 lg(n + 1).', purpose: 'O(lg n) guarantee.', how: 'Half the path is black.', example: 'n = 1 000 000 → h ≤ 40.', related: 'Black-height', deep: '<p>Proof by induction.</p>' },
      { term: 'Rotation', alias: ['rotation', 'left-rotate', 'right-rotate'], def: 'An O(1) pointer change preserving BST order.', purpose: 'Restructure.', how: 'Swap a parent and child.', example: 'Rotate right at 41.', related: 'Treaps', deep: '<p>Used in every balanced BST.</p>' },
      { term: 'Insert fix-up', alias: ['rb-insert-fixup', 'insert fixup', 'case 1', 'case 2', 'case 3', 'uncle'], def: 'Repair after inserting a red node.', purpose: 'Restore property 4.', how: 'Uncle red: recolour; black: rotate.', example: '19 uses cases 2 and 3.', related: 'Rotation', deep: '<p>Only case 1 loops.</p>' },
      { term: 'Symbol table', alias: ['symbol table', 'ordered map', 'treemap', 'std::map'], def: 'An ordered key–value map.', purpose: 'Fast ordered lookup.', how: 'Red-black tree inside.', example: 'Java TreeMap.', related: 'B-trees', deep: '<p>Also kernels and runtimes.</p>' }
    ],
    G: function () {
      const R = VCS.rbt, t = R.makeTree(); R.KEYS.forEach(k => t.insert(k)); const c = R.check(t), h = R.height(t);
      const t2 = R.makeTree(); R.KEYS2.forEach(k => t2.insert(k)); const c2 = R.check(t2);
      const s = R.makeTree(); for (let k = 1; k <= 1000; k++) s.insert(k); const hs = R.height(s), cs = R.check(s);
      return {
        intro: 'Insert six keys; check the properties; stress with sorted input.',
        steps: [
          ['Fix-up log', `<div class="calc">${t.log.join('\n')}</div>`],
          ['Result', `<div class="calc">${R.inorder(t).join(' ')} · root ${t.root.key}</div>`],
          ['Properties', `<div class="calc">root black ${c.rootBlack} · no red-red ${c.noRedRed} · black-height ${c.blackHeight - 1} · height ${h}</div>`],
          ['Bound', `<div class="calc">2·lg(7) = ${R.bound(6).toFixed(2)} ≥ ${h}</div>`],
          ['Sorted 1…1000', `<div class="calc">height ${hs} ≤ 2·lg(1001) = ${R.bound(1000).toFixed(1)} (plain BST: 1000) · valid ${cs.valid}</div>`]
        ],
        result: `<p>Height ${h} for 6 keys; 1000 sorted keys give height ${hs}, not 1000.</p>`,
        interpret: 'Colours limit how lopsided the tree can get; rotations fix it locally without rebuilding.',
        tryit: ['Maximum height of a red-black tree with 1 000 000 keys?', `<div class="calc">2·lg(1 000 001) ≈ <span class="hl">${R.bound(1e6).toFixed(1)}</span></div>`],
        verify: { log: t.log, inorder: R.inorder(t), c, h, c2, cases2: t2.cases, hs, cs, root: t.root.key }
      };
    },
    H: {
      tables: [
        { title: 'RB-INSERT-FIXUP cases (parent is a left child)', head: ['Case', 'Condition', 'Action'], rows: [['1', 'Uncle red', 'Parent, uncle black; grandparent red; z ← grandparent'], ['2', 'Uncle black, z right child', 'z ← parent; left-rotate(z) → case 3'], ['3', 'Uncle black, z left child', 'Parent black, grandparent red; right-rotate(grandparent)']] },
        { title: 'Balanced BSTs compared', head: ['', 'Red-black', 'Treap', 'Plain BST'], rows: [['Height', '≤ 2 lg(n + 1)', 'O(lg n) expected', 'Up to n'], ['Guarantee', 'Worst case', 'Expected', 'None'], ['Extra per node', '1 colour bit', 'Priority', 'None'], ['Insert rotations', '≤ 2', '< 2 expected', '0']] }
      ],
      choose: { options: ['Case 1', 'Case 2', 'Case 3'], questions: [['Parent red, uncle red', [3, 0, 0], [1, 0, 0], 'Recolour.'], ['Parent red left child, uncle black, z a right child', [0, 3, 1], [0, 1, 0], 'Zig-zag.'], ['Parent red left child, uncle black, z a left child', [0, 1, 3], [0, 0, 1], 'Straight line.']] }
    },
    I: {
      adv: [['Worst-case O(lg n)', 'Guaranteed.'], ['Few rotations', '≤ 2 insert, ≤ 3 delete.'], ['One bit per node', 'Cheap.'], ['Proven in practice', 'STL, JDK, kernels.']],
      dis: [['Complex code', 'Many cases, especially delete.'], ['Less balanced than AVL', 'Up to 2× optimal height.'], ['Pointer-heavy', 'Poor cache use vs B-trees.']],
      lim: [['In-memory', 'Disk needs B-trees.'], ['No locality adaptation', 'Splay trees adapt.'], ['Concurrency', 'Hard to lock finely.']],
      apps: [['Ordered maps', ''], ['Schedulers', ''], ['Memory managers', ''], ['Interval trees', '']]
    },
    J: {
      defs: [['Red-black tree', `A BST with ${kw('red/black colours')} obeying five properties so that ${kw('h ≤ 2 lg(n + 1)')}.`], ['Black-height', `Number of ${kw('black nodes')} on any downward path to a leaf, excluding the node.`], ['Rotation', `An ${kw('O(1)')} local restructuring preserving BST order.`]],
      two: [['Height of a red-black tree with n nodes?', `<p>${kw('O(lg n)')}; at most 2 lg(n + 1).</p>`], ['Colour of a newly inserted node?', `<p>${kw('Red')}.</p>`], ['Which property can insertion break?', '<p>2 (root black) or 4 (no red-red).</p>']],
      five: [['State the five red-black properties.', '<p>List with meaning.</p>'], ['Explain the three insertion fix-up cases.', '<p>Uncle red; zig-zag; straight.</p>']],
      ten: [['Insert a sequence of keys into an empty red-black tree, showing each case, and prove the height bound.', '<p>Worked insertions and the 2 lg(n + 1) proof.</p>']],
      numerical: [['Max height for n = 255?', '<div class="calc">2·lg 256 = <span class="hl">16</span></div>'], ['Min internal nodes with black-height 3?', '<div class="calc">2³ − 1 = <span class="hl">7</span></div>']],
      marks: '<ul class="mb-0"><li>Properties: 3.</li><li>Height proof: 3.</li><li>Insertion: 4.</li></ul>',
      keywords: ['red-black tree', 'colour', 'black root', 'NIL', 'no red-red', 'black-height', '2 lg(n+1)', 'rotation', 'insert', 'fix-up', 'uncle', 'recolour', 'case 1', 'case 2', 'case 3']
    },
    K: [
      { t: 'mcq', q: 'The height of a red-black tree with n nodes is at most…', o: ['2·lg(n + 1)', 'n', 'lg n exactly', 'n/2'], a: 0, why: 'Bound.', no: [null, 'Plain BST.', 'Too tight.', 'No.'] },
      { t: 'mcq', q: 'A newly inserted node is coloured…', o: ['Red', 'Black', 'Either at random', 'The parent’s colour'], a: 0, why: 'Keeps black-heights.', no: [null, 'Would break property 5.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: a red node may have a red child.', a: false, why: 'Property 4.' },
      { t: 'mcq', q: 'In RB-INSERT-FIXUP, if the uncle is red you…', o: ['Recolour parent and uncle black, grandparent red, and move up', 'Rotate at the grandparent', 'Delete the node', 'Stop immediately'], a: 0, why: 'Case 1.', no: [null, 'Case 3.', 'No.', 'No.'] },
      { t: 'num', q: 'Maximum height of a red-black tree holding 255 keys?', a: 16, tol: 0, why: '2·lg 256.' },
      { t: 'order', q: 'Order insertion into a red-black tree.', o: ['Insert as in a BST', 'Colour the new node red', 'Fix up while the parent is red', 'Colour the root black'], why: 'RB-INSERT.' },
      { t: 'match', q: 'Match the fix-up case.', o: [['Uncle red', 'Recolour and move up'], ['Uncle black, zig-zag', 'Rotate at parent'], ['Uncle black, straight', 'Recolour and rotate at grandparent']], why: 'Cases.' },
      { t: 'fill', q: 'The number of black nodes on a path from x down to a leaf (excluding x) is its black-____.', a: ['height'], why: 'Definition.' },
      { t: 'scn', q: 'Inserting 1…1000 in sorted order into a red-black tree gives a height of about…', o: ['Under 20', 'About 1000', 'About 500', 'Exactly 10'], a: 0, why: '≤ 2 lg 1001 ≈ 19.9.', no: [null, 'Plain BST.', 'No.', 'Too small.'] },
      { t: 'mcq', q: 'Which library uses red-black trees for its ordered map?', o: ['C++ STL std::map', 'Python dict', 'JavaScript Array', 'SQL SELECT'], a: 0, why: 'STL.', no: [null, 'Hash table.', 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain red-black trees, their height bound and insertion.', model: '<p>“A <b>red-black tree</b> is a BST in which every node is red or black, the <b>root</b> and the NIL <b>leaves</b> are black, a red node has only black children, and every downward path from a node to a leaf has the same number of black nodes — its <b>black-height</b>. A subtree contains at least 2^bh − 1 nodes and at least half of any path is black, so <b>h ≤ 2 lg(n + 1)</b> and all operations are O(lg n). <b>Rotations</b> are O(1) and keep BST order. To <b>insert</b>, add a red leaf; while its parent is red: if the <b>uncle</b> is red, recolour and move up (case 1); if black and z is an inner child, rotate at the parent (case 2); then recolour and rotate at the grandparent (case 3). Finally colour the root black — at most two rotations. Red-black trees underlie std::map, TreeMap and kernel schedulers.”</p>', checklist: ['Five properties', 'Black-height', 'Height proof', 'Queries O(lg n)', 'Rotations', 'Insert red', 'Case 1', 'Case 2', 'Case 3', 'Root black', 'Rotation count', 'Applications'] },
    M: {
      myths: [['Red-black trees are perfectly balanced.', 'Within a factor of 2.', ''], ['New nodes are black.', 'Red.', ''], ['Fix-up rotates many times.', 'At most twice.', ''], ['Searching needs colours.', 'Same as a BST.', ''], ['They suit disks.', 'B-trees do.', '']],
      sheet: { def: 'A colour-balanced BST with h ≤ 2 lg(n + 1).', flow: 'insert red → parent red? → uncle red: recolour up · uncle black: rotate (2 → 3) → root black', points: ['Five properties.', 'Black-height.', 'h ≤ 2 lg(n+1).', 'Rotations O(1).', '≤ 2 rotations per insert.'], keywords: ['red-black', 'black-height', 'rotation', 'fix-up'], formula: 'h ≤ 2·lg(n + 1)' }
    }
  });
})();
