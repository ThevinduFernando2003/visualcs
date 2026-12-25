/* VisualCS content — segment trees and interval trees for stabbing queries: the segment tree over elementary intervals with each segment stored at O(log n) canonical nodes, root-to-leaf stabbing, and the centred interval tree with per-node lists sorted by left and right end (sections A–M). Simulation: js/viz/segment-interval-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('segment-interval-trees', {
    tagline: 'Given a set of intervals, which ones contain point x? This is a <b>stabbing query</b>. A <b>segment tree</b> stores each interval at the O(log n) tree nodes that exactly cover it, so the answer is collected on one root-to-leaf path. An <b>interval tree</b> hangs each interval on the first centre point it straddles and keeps sorted lists there. Both answer in <b>O(log n + k)</b>.',
    A: {
      what: '<p><b>The problem:</b> given n intervals [a, b], answer <b>stabbing queries</b>, that is, report all intervals containing a point x. Examples are which meetings are on at 10:30, which genes overlap a position, or which windows span a time.</p><p><b>Segment tree:</b></p><ul><li>Sort the endpoints to get elementary intervals, and build a balanced binary tree whose leaves are those intervals. Each node covers the union of its leaves, [lo, hi).</li><li><b>Insert [a, b)</b>: descend from the root. At a node fully inside [a, b), store the interval and stop. At a partially overlapped node, recurse into both children.</li><li>Each interval ends up at <b>at most 2 nodes per level</b>, its <b>canonical cover</b>, so space is O(n log n).</li><li><b>Stab x</b>: walk the single root-to-leaf path towards x and report every interval stored on it. That costs <b>O(log n + k)</b>.</li><li>Segment trees extend to counting, measure of the union (the area of rectangles), and range sum or min with lazy propagation.</li></ul><p><b>Centred interval tree:</b></p><ul><li>Pick a centre c, the median endpoint.</li><li>Intervals containing c are stored at this node in two lists, <b>sorted by left end</b> and <b>sorted by right end</b>.</li><li>Intervals wholly left of c go to the left subtree; those wholly right go to the right subtree.</li><li>Space is <b>O(n)</b>, and depth is O(log n).</li><li><b>Stab x</b>, for x &lt; c: scan the left-end list, reporting while a ≤ x, then recurse left. Symmetrically for x &gt; c using the right-end list. Each node reports only real hits, so the cost is O(log n + k).</li></ul><p><b>Worked example</b> on [0, 16) with A[1,6), B[3,11), C[5,8), D[9,15), E[0,16) and F[12,14):</p><ul><li>B is stored at canonical nodes [3,4), [4,8), [8,10) and [10,11).</li><li>Stabbing 7 walks [0,16) → [0,8) → [4,8) → [6,8) → [7,8) and reports E, B and C.</li></ul><p>The interval tree for the same set:</p><ul><li>The root centre is 9, holding B, D and E. The left child has centre 6, holding A and C. The right child has centre 14, holding F.</li><li>Stabbing 7 visits centres 9 and 6 and also reports E, B and C.</li></ul><p><b>Related structures:</b></p><ul><li><b>Augmented BSTs</b> (CLRS interval trees) store max-end in each node and find one overlap in O(log n).</li><li><b>Range trees</b> and <b>priority search trees</b> handle 2-D variants.</li></ul>',
      why: 'Scheduling, genomics, GIS and computational geometry constantly ask “what covers this point?”, and scanning every interval is too slow at scale.',
      problem: 'Report all intervals containing a query point in O(log n + k) time.',
      where: 'Calendars, genome browsers, windowing systems (which windows are under the cursor), rectangle-union area (sweep line + segment tree), collision detection.',
      happens: 'Build the tree over endpoints → insert intervals at canonical nodes (or at their centre node) → stab by walking one path and reporting stored intervals.',
      model: '<b>Library shelves labelled by year range:</b> each book spanning years is shelved on the few shelves whose labels it fully covers. To find books covering 1907, walk from “all years” to “1900–1949” to “1900–1909” and collect what sits on each shelf along the way.',
      outcomes: ['Build a segment tree over elementary intervals.', 'Find a segment’s canonical nodes.', 'Answer a stabbing query.', 'Build a centred interval tree.', 'Compare space and query bounds.', 'Apply stabbing queries.']
    },
    B: {
      title: 'Which shifts cover this alarm?',
      story: 'A hospital system logged staff shifts as time intervals. When an alarm fired at 07:00, it needed everyone on duty immediately. Scanning every shift each time was too slow once records reached millions. Indexing the shifts in a segment tree meant each alarm walked about 20 tree nodes and collected the shifts stored there. In a small version with shifts A–F on hours 0–16, an alarm at 7 walks five nodes and returns exactly E, B and C.',
      life: [['📚', 'Shelves by year range', 'Canonical nodes.'], ['⏰', 'Who is on shift now?', 'Stabbing.'], ['🧬', 'Genes at a position', 'Genome browser.'], ['🖱️', 'Windows under the cursor', 'GUI hit test.'], ['🗓️', 'Meetings at 10:30', 'Calendar.']],
      tech: [['Genome browsers', 'Interval indexes', ''], ['Databases', 'Temporal queries', ''], ['Graphics', 'Sweep-line union area', ''], ['Competitive programming', 'Lazy segment trees', '']],
      map: [['Shelf label', 'Node range [lo, hi)', ''], ['Books on shelf', 'Stored segments', ''], ['Walk down', 'Root-to-leaf path', ''], ['Middle year', 'Centre c', '']],
      reality: 'Segment trees were introduced by Bentley (1977) for rectangle problems; centred interval trees by Edelsbrunner and McCreight (1980).'
    },
    C: {
      intro: 'Two ways to answer stabbing queries.',
      math: `<div class="formula">segment tree: each interval at ≤ 2 nodes per level → O(n log n) space; stab O(log n + k)</div>
        <div class="formula">interval tree: node centre c; lists by left and by right end → O(n) space; stab O(log n + k)</div>
        <div class="formula">canonical cover of [a, b): maximal nodes with [lo, hi) ⊆ [a, b)</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Stab x = 7 in the segment tree', desc: 'Collect stored segments along one path.',
        nodes: [['r', 20, 90, 150, 60, '[0,16)', 'E', 'blue'], ['a', 210, 90, 150, 60, '[0,8)', '—', 'slate'], ['b', 400, 90, 150, 60, '[4,8)', 'B', 'blue'], ['c', 590, 90, 150, 60, '[6,8)', 'C', 'blue'], ['d', 780, 90, 150, 60, '[7,8)', '—', 'slate'], ['o', 960, 90, 130, 60, 'E, B, C', 'answer', 'green']],
        edges: [['r', 'a', ''], ['a', 'b', ''], ['b', 'c', ''], ['c', 'd', ''], ['d', 'o', '']]
      },
      legend: [['blue', 'Node holding segments'], ['slate', 'Empty node'], ['green', 'Result']]
    },
    D: {
      intro: 'Insert the six intervals into a segment tree over [0, 16) and watch each one land on its canonical nodes. Then drag the query point x: the tree highlights the root-to-leaf path, and the interval tree highlights the centres visited, with matching answers. The slider sets x.',
      whatif: 'Why can a segment be stored at two nodes on the same level but never at a node and its ancestor?',
      reality: 'For dynamic sets, an augmented balanced BST (max-end per node) is usually simpler than a segment tree.'
    },
    E: [
      ['Problem', 'Stabbing query.', 'Which intervals contain x?', 'stab 7', 'Intervals', 'Query', 'Build.'],
      ['Segment tree', 'Tree over elementary intervals.', 'Fixed skeleton.', '[0,16) with 16 leaves', 'Endpoints', 'Tree', 'Insert.'],
      ['Canonical cover', 'Store at maximal covered nodes.', '≤ 2 per level.', 'B → 4 nodes', 'Interval', 'Node lists', 'Query.'],
      ['Stab', 'Walk one path, report lists.', 'O(log n + k).', 'E, B, C', 'x', 'Hits', 'Alternative.'],
      ['Interval tree', 'Centre + sorted lists.', 'O(n) space.', 'c = 9 → B, D, E', 'Intervals', 'Tree', 'Compare.'],
      ['Compare', 'Space vs flexibility.', 'Choose.', 'n log n vs n', 'Needs', 'Choice', 'Apply.']
    ],
    F: [
      { term: 'Stabbing query', alias: ['stabbing query', 'stabbing', 'point enclosure'], def: 'Report all intervals containing a point.', purpose: 'Core interval query.', how: 'Segment or interval tree.', example: 'stab 7 → E, B, C.', related: 'Segment tree', deep: '<p>Dual of range reporting.</p>' },
      { term: 'Segment tree', alias: ['segment tree', 'segment trees'], def: 'Balanced tree over elementary intervals storing segments at canonical nodes.', purpose: 'Stabbing, union measure, range aggregates.', how: 'Insert by recursive cover.', example: '[0,16).', related: 'Canonical cover', deep: '<p>O(n log n) space for stabbing.</p>' },
      { term: 'Canonical cover', alias: ['canonical cover', 'canonical nodes', 'canonical subsets'], def: 'Maximal tree nodes whose ranges lie inside the interval.', purpose: 'Store each interval compactly.', how: 'Full cover → store; partial → recurse.', example: 'B → [3,4), [4,8), [8,10), [10,11).', related: 'Segment tree', deep: '<p>At most 2 per level.</p>' },
      { term: 'Elementary interval', alias: ['elementary interval', 'elementary intervals', 'leaf interval'], def: 'Pieces between consecutive endpoints.', purpose: 'Leaves of the segment tree.', how: 'Sort endpoints.', example: 'unit cells [i, i+1).', related: 'Segment tree', deep: '<p>2n + 1 at most.</p>' },
      { term: 'Interval tree', alias: ['interval tree', 'centred interval tree', 'centered interval tree'], def: 'Tree of centre points with intervals hung where they straddle.', purpose: 'O(n) space stabbing.', how: 'Lists sorted by left/right end.', example: 'root c = 9.', related: 'Stabbing query', deep: '<p>Scans stop at the first non-hit.</p>' },
      { term: 'Augmented BST', alias: ['augmented bst', 'max end', 'clrs interval tree'], def: 'BST on left end storing max right end per subtree.', purpose: 'Dynamic overlap queries.', how: 'Prune using max-end.', example: 'Red-black based.', related: 'Interval tree', deep: '<p>Finds one overlap in O(log n).</p>' },
      { term: 'Lazy propagation', alias: ['lazy propagation', 'range update', 'range sum'], def: 'Deferring range updates in a segment tree.', purpose: 'O(log n) range update + query.', how: 'Tags pushed down on access.', example: 'Add 5 to [3, 9].', related: 'Segment tree', deep: '<p>Same canonical-cover idea.</p>' }
    ],
    G: function () {
      const D = VCS.ads, t = D.segTree(0, 16), cover = {};
      D.SEGS.forEach(([n, a, b]) => { const h = []; D.segInsert(t, a, b, n, h); cover[n] = h; });
      const path = [], hit = D.segStab(t, 7, path), it = D.ivTree(D.SEGS), ip = [], ihit = D.ivStab(it, 7, ip);
      const brute = D.SEGS.filter(([, a, b]) => a <= 7 && 7 < b).map(s => s[0]).sort();
      return {
        intro: `Intervals ${D.SEGS.map(([n, a, b]) => `${n}[${a},${b})`).join(', ')} on [0, 16).`,
        steps: [
          ['Canonical covers', `<div class="calc">${D.SEGS.map(([n]) => `${n} → ${cover[n].map(([l, h]) => `[${l},${h})`).join(' ')}`).join('<br>')}</div>`],
          ['Stab 7 (segment tree)', `<div class="calc">path ${path.map(([l, h]) => `[${l},${h})`).join(' → ')} · report ${hit.join(', ')}</div>`],
          ['Interval tree', `<div class="calc">root c = ${it.c} holds ${it.here.join(', ')} · left c = ${it.l.c} holds ${it.l.here.join(', ')} · right c = ${it.r.c} holds ${it.r.here.join(', ')}</div>`],
          ['Stab 7 (interval tree)', `<div class="calc">centres ${ip.join(' → ')} · report ${ihit.join(', ')}</div>`],
          ['Check', `<div class="calc">brute force: ${brute.join(', ')}</div>`]
        ],
        result: '<p>Both structures return the same three intervals while visiting only a handful of nodes.</p>',
        interpret: 'The segment tree trades space for a single clean path; the interval tree uses linear space and sorted scans.',
        tryit: ['Which intervals contain 13?', '<div class="calc"><span class="hl">E, D, F</span></div>'],
        verify: { coverB: cover.B.map(([l, h]) => `${l}-${h}`), path: path.map(([l, h]) => `${l}-${h}`), stab7: hit.slice().sort(), iv7: ihit.slice().sort(), brute, rootC: it.c, rootHere: it.here, stab13: D.segStab(t, 13).sort() }
      };
    },
    H: {
      tables: [
        { title: 'Stabbing structures', head: ['Structure', 'Space', 'Query', 'Dynamic'], rows: [['Scan list', 'O(n)', 'O(n)', 'Yes'], ['Segment tree', 'O(n log n)', 'O(log n + k)', 'Fixed endpoints'], ['Centred interval tree', 'O(n)', 'O(log n + k)', 'Semi'], ['Augmented BST', 'O(n)', 'O(log n) per hit', 'Yes']] },
        { title: 'Canonical covers on [0, 16)', head: ['Interval', 'Stored at'], rows: [['A [1,6)', '[1,2) [2,4) [4,6)'], ['B [3,11)', '[3,4) [4,8) [8,10) [10,11)'], ['C [5,8)', '[5,6) [6,8)'], ['D [9,15)', '[9,10) [10,12) [12,14) [14,15)'], ['E [0,16)', '[0,16)'], ['F [12,14)', '[12,14)']] },
        { title: 'Interval tree nodes', head: ['Centre', 'Holds', 'Sub-intervals'], rows: [['9', 'B, D, E', 'left: A, C; right: F'], ['6', 'A, C', '—'], ['14', 'F', '—']] }
      ],
      choose: { options: ['Segment tree', 'Interval tree', 'Augmented BST'], questions: [['Static intervals, also need area of union of rectangles', [3, 1, 0], [1, 0, 0], 'Segment tree.'], ['Static, memory tight, report all hits', [1, 3, 1], [0, 1, 0], 'Interval tree.'], ['Frequent inserts and deletes of intervals', [0, 1, 3], [0, 0, 1], 'Augmented BST.']] }
    },
    I: {
      adv: [['Output-sensitive queries', 'O(log n + k).'], ['Segment tree is versatile', 'Aggregates, union.'], ['Interval tree linear space', 'O(n).'], ['Simple stabbing walk', 'One path.']],
      dis: [['Segment tree O(n log n) space', 'Copies.'], ['Fixed endpoints', 'Rebuild for new ones.'], ['Interval tree updates', 'Rebalancing tricky.']],
      lim: [['1-D only', 'Nest for 2-D.'], ['Open/closed endpoints', 'Care needed.'], ['Many duplicates', 'Space grows.']],
      apps: [['Scheduling', ''], ['Genome browsers', ''], ['GUI hit testing', ''], ['Rectangle union area', '']]
    },
    J: {
      defs: [['Stabbing query', `Report intervals ${kw('containing a point')}.`], ['Segment tree', `Stores each interval at its ${kw('canonical nodes')}.`], ['Interval tree', `Intervals hung at the ${kw('centre')} they straddle.`]],
      two: [['Why ≤ 2 canonical nodes per level?', '<p>Otherwise two siblings would merge into their parent.</p>'], ['Stab cost?', '<p>O(log n + k).</p>'], ['Space of a segment tree?', '<p>O(n log n).</p>']],
      five: [['Insert given intervals into a segment tree and show the result of a stabbing query.', '<p>Covers + path.</p>'], ['Compare segment trees and interval trees.', '<p>Space, query, dynamics.</p>']],
      ten: [['Explain segment trees and interval trees for stabbing queries, with construction, queries, complexity and applications.', '<p>Full answer.</p>']],
      numerical: [['Canonical nodes of B[3,11)?', '<div class="calc"><span class="hl">4</span></div>'], ['Stab 7?', '<div class="calc"><span class="hl">E, B, C</span></div>'], ['Path length for stab in [0,16)?', '<div class="calc"><span class="hl">5 nodes</span></div>']],
      marks: '<ul class="mb-0"><li>Tree: 3.</li><li>Covers: 4.</li><li>Query path: 3.</li></ul>',
      keywords: ['stabbing query', 'segment tree', 'elementary interval', 'canonical cover', 'two per level', 'O(n log n) space', 'root-to-leaf path', 'interval tree', 'centre', 'left-sorted list', 'right-sorted list', 'O(log n + k)', 'augmented BST', 'lazy propagation', 'sweep line']
    },
    K: [
      { t: 'num', q: 'In the segment tree on [0,16), at how many nodes is B[3,11) stored?', a: 4, tol: 0, why: '[3,4) [4,8) [8,10) [10,11).' },
      { t: 'num', q: 'How many intervals of A[1,6) B[3,11) C[5,8) D[9,15) E[0,16) F[12,14) contain 7?', a: 3, tol: 0, why: 'E, B, C.' },
      { t: 'num', q: 'How many nodes does a stabbing walk visit in a segment tree with 16 unit leaves?', a: 5, tol: 0, why: 'Depth 4 + root.' },
      { t: 'mcq', q: 'Space of a segment tree storing n intervals for stabbing?', o: ['O(n log n)', 'O(n)', 'O(n²)', 'O(log n)'], a: 0, why: 'O(log n) nodes each.', no: [null, 'That is the interval tree.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: in a segment tree an interval can be stored at both a node and one of its ancestors.', a: false, why: 'Descent stops at full cover.' },
      { t: 'tf', q: 'True or false: a centred interval tree uses linear space.', a: true, why: 'Each interval stored once (in two lists).' },
      { t: 'fill', q: 'The maximal nodes whose ranges lie inside an interval form its ____ cover.', a: ['canonical'], why: 'Canonical.' },
      { t: 'match', q: 'Match the structure to its trait.', o: [['Segment tree', 'O(n log n) space'], ['Centred interval tree', 'lists by left and right end'], ['Augmented BST', 'max end per subtree'], ['Lazy segment tree', 'range updates']], why: 'Traits.' },
      { t: 'scn', q: 'Compute the total area covered by many overlapping rectangles. Approach?', o: ['Sweep line with a segment tree counting cover', 'Brute-force grid', 'Hash the corners', 'Sort by area'], a: 0, why: 'Classic.', no: [null, 'Slow/inexact.', 'No.', 'No.'] },
      { t: 'order', q: 'Order a segment-tree stabbing query.', o: ['Start at the root', 'Report intervals stored here', 'Go to the child containing x', 'Repeat until a leaf'], why: 'Walk.' }
    ],
    L: { scenario: 'Explain segment and interval trees for stabbing queries.', model: '<p>“A <b>stabbing query</b> reports all intervals containing x. A <b>segment tree</b> is a balanced tree over the elementary intervals; inserting [a, b) stores it at every maximal node whose range lies inside it, its <b>canonical cover</b>, at most two per level, so O(n log n) space. Stabbing walks the single root-to-leaf path to x and reports every list on it in O(log n + k). On [0,16), B[3,11) sits at [3,4) [4,8) [8,10) [10,11), and stabbing 7 reports E, B, C. A <b>centred interval tree</b> stores each interval at the first centre it straddles, with lists sorted by left and right ends, giving O(n) space and O(log n + k) queries: root 9 holds B, D, E. Uses: scheduling, genomics, rectangle union with a sweep line.”</p>', checklist: ['Problem', 'Elementary intervals', 'Canonical cover', '≤ 2 per level', 'Stab walk', 'Interval tree', 'Bounds', 'Applications'] },
    M: {
      myths: [['Segment trees use linear space for stabbing.', 'O(n log n).', ''], ['Stabbing must visit all nodes.', 'One path.', ''], ['Interval tree lists are unsorted.', 'Sorted by each end.', ''], ['Segment trees only do sums.', 'Also stabbing, union.', ''], ['Endpoints can change freely.', 'Skeleton fixed.', '']],
      sheet: { def: 'Trees that answer which intervals contain x.', flow: 'build skeleton → store at canonical nodes → walk one path', points: ['≤ 2 nodes per level.', 'O(n log n) space.', 'Stab O(log n + k).', 'Interval tree O(n).', 'Lists by left/right end.', 'Union area via sweep.'], keywords: ['stabbing', 'canonical cover', 'segment tree', 'interval tree'], formula: 'O(log n + k)' }
    }
  });
})();
