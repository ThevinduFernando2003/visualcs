/* VisualCS content — priority search trees: a heap on y combined with a search tree on x (radix PST over a fixed x-range), insertion by swapping the smaller-y point upward, three-sided range queries x ∈ [xL, xR], y ≤ yT with pruning, deletion by promoting the smaller-y child, and O(log n + k) bounds (sections A–M). Simulation: js/viz/priority-search-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('priority-search-trees', {
    tagline: 'A <b>priority search tree</b> is a heap on y and a search tree on x at the same time. Each node keeps the smallest-y point of its x-range and passes the rest down to the left or right half. This lets it answer <b>three-sided queries</b>, x in [x<sub>L</sub>, x<sub>R</sub>] and y ≤ y<sub>T</sub>, in <b>O(log n + k)</b> time and O(n) space.',
    A: {
      what: '<p>A <b>three-sided range query</b> asks for points with x<sub>L</sub> ≤ x ≤ x<sub>R</sub> and y ≤ y<sub>T</sub>. Examples:</p><ul><li>Jobs that arrive in a time window and have a deadline before T.</li><li>Rectangles in a window, for VLSI design checks.</li><li>Stabbing many intervals [a, b] at x, which maps to a ≤ x ≤ b, i.e. points (a, b) with a ≤ x and −b ≤ −x.</li></ul><p>A <b>priority search tree</b> (PST, McCreight 1985) answers it in O(log n + k) with O(n) space.</p><p><b>Radix PST:</b></p><ul><li>Each node covers an x-range [lo, hi). The root covers the whole domain, here [0, 64). Children cover the halves [lo, m) and [m, hi).</li><li>Each node stores <b>one point</b>: the point with <b>minimum y</b> among those in its subtree. That is the <b>heap property</b> on y.</li><li>Every other point lives in the child whose half contains its x. That is the <b>search property</b> on x.</li><li>The <b>height is bounded by the log of the x-domain</b>, here 6, so no rebalancing is needed.</li></ul><p><b>Insert p:</b></p><ul><li>At a node, if p has a smaller y than the stored point, <b>swap</b> them, so p stays and the old point continues downward.</li><li>Then descend into the half containing the travelling point’s x. Place it at an empty spot.</li></ul><p><b>Query (x<sub>L</sub>, x<sub>R</sub>, y<sub>T</sub>):</b></p><ul><li>Visit a node. If its point has y &gt; y<sub>T</sub>, <b>stop</b>: by the heap property, everything below is higher still.</li><li>Otherwise report the point if its x is in range, and recurse into each child whose x-range meets [x<sub>L</sub>, x<sub>R</sub>].</li><li>The visited nodes are the two boundary paths plus nodes that report or are immediately pruned, so the cost is <b>O(log n + k)</b>.</li></ul><p><b>Delete p:</b></p><ul><li>Find its node.</li><li>Replace it with the child point of smaller y, then recursively delete that point from the child’s subtree. This is like pulling up a heap hole along the smaller children.</li></ul><p><b>Worked example</b>, inserting (7,44), (35,12), (18,4), (57,15), (26,58), (12,31) into [0, 64):</p><ul><li>(18,4) ends at the root.</li><li>(12,31) is at [0,32), (7,44) at [0,16) and (26,58) at [16,32).</li><li>(35,12) is at [32,64) and (57,15) at [48,64).</li><li>Query x ∈ [10, 40], y ≤ 35 visits 5 nodes, prunes at (7,44) and (26,58), and reports (18,4), (12,31) and (35,12).</li><li>Deleting (12,31) promotes (7,44) into [0,32).</li></ul><p>The <b>Cartesian tree / treap</b> is the balanced-BST version, keyed by x with a heap on y. <b>Range trees</b> answer four-sided queries at O(n log n) space.</p>',
      why: 'Three-sided queries appear in scheduling, databases and geometry, and the PST answers them as fast as a 2-D range tree while using only linear space.',
      problem: 'Report points in an x-interval below a y-threshold quickly, with linear space and support for insert/delete.',
      where: 'Interval stabbing via the (a, b) mapping, windowing queries, deadline scheduling, VLSI layout checks, memory allocators (best-fit address ranges).',
      happens: 'Insert by swapping down on y and routing by x → query by pruning on y and splitting on x → delete by promoting smaller-y children.',
      model: '<b>A league ladder by region:</b> each region’s trophy goes to its best (lowest) score, and the rest of the players are sent into the east or west half. To find everyone in a range of regions scoring under T, stop as soon as a region’s best is above T.',
      outcomes: ['State the heap and search properties.', 'Insert points into a radix PST.', 'Answer a three-sided query with pruning.', 'Delete a point.', 'Argue O(log n + k).', 'Map interval stabbing to a PST query.']
    },
    B: {
      title: 'Urgent jobs in a time window',
      story: 'A job scheduler needed, every second, all jobs arriving between two times whose deadline fell before a cutoff. A sorted list by arrival returned the window but then scanned every job in it. A PST keyed by arrival time with a heap on deadline answered the query by stopping wherever the earliest deadline below a node was already too late. With six jobs on a 64-tick axis, the query x ∈ [10, 40], y ≤ 35 touched only 5 nodes and returned the 3 urgent jobs.',
      life: [['🏆', 'Best per region', 'Heap on y.'], ['🗺️', 'East/west halves', 'Search on x.'], ['⏱️', 'Jobs due soon in a window', 'Three-sided.'], ['🛑', 'Stop when too late', 'Pruning.'], ['⬆️', 'Promotion after leaving', 'Delete.']],
      tech: [['Schedulers', 'Deadline windows', ''], ['Interval stabbing', '(a, b) points', ''], ['GIS', 'Windowing', ''], ['Allocators', 'Address-range best fit', '']],
      map: [['Trophy holder', 'Node point (min y)', ''], ['Region', 'x-range [lo, hi)', ''], ['Score cutoff', 'y_T', ''], ['Region range', '[x_L, x_R]', '']],
      reality: 'McCreight’s 1985 PST is balanced by a red-black skeleton; the radix version here fixes the x-domain to avoid rebalancing.'
    },
    C: {
      intro: 'Heap on y, search tree on x.',
      math: `<div class="formula">heap: y(node) ≤ y(any descendant) · search: left subtree x &lt; m ≤ right subtree x</div>
        <div class="formula">query(x_L, x_R, y_T): stop if y &gt; y_T; report if x ∈ [x_L, x_R]; recurse into overlapping halves</div>
        <div class="formula">time O(log n + k) (radix: O(log U + k)) · space O(n)</div>`,
      diagram: {
        w: 1100, h: 250, title: 'PST over [0, 64)', desc: 'Each node keeps its subtree’s min-y point.',
        nodes: [['r', 470, 10, 170, 55, '(18,4)', '[0,64)', 'blue'], ['a', 200, 95, 170, 55, '(12,31)', '[0,32)', 'blue'], ['b', 740, 95, 170, 55, '(35,12)', '[32,64)', 'blue'], ['c', 60, 185, 170, 55, '(7,44)', '[0,16)', 'slate'], ['d', 320, 185, 170, 55, '(26,58)', '[16,32)', 'slate'], ['e', 860, 185, 170, 55, '(57,15)', '[48,64)', 'green']],
        edges: [['r', 'a', ''], ['r', 'b', ''], ['a', 'c', ''], ['a', 'd', ''], ['b', 'e', '']]
      },
      legend: [['blue', 'Reported by x ∈ [10,40], y ≤ 35'], ['slate', 'Pruned (y > 35)'], ['green', 'Outside x-range']]
    },
    D: {
      intro: 'Insert six points and watch smaller-y points swap upward while the others route down by x. Then set the query window with the sliders (x<sub>L</sub>, x<sub>R</sub>, y<sub>T</sub>): visited nodes light up, pruned ones grey out, and reported points turn green, alongside the plotted points and the three-sided region. Finally delete a point and see a child promoted.',
      whatif: 'Why can the query stop at a node whose y exceeds y<sub>T</sub>, even if its x is in range?',
      reality: 'Treaps and Cartesian trees use the same heap-plus-search idea with random priorities for balancing.'
    },
    E: [
      ['Problem', 'x in [x_L, x_R], y ≤ y_T.', 'Three-sided query.', '[10,40] × y ≤ 35', 'Points', 'Query', 'Structure.'],
      ['Structure', 'Heap on y + search on x.', 'Both at once.', 'root (18,4)', 'Points', 'PST', 'Insert.'],
      ['Insert', 'Swap smaller y up, route by x.', 'Build.', '6 inserts', 'Point', 'Updated tree', 'Query.'],
      ['Query', 'Prune on y, split on x.', 'O(log n + k).', '3 reported, 5 visited', 'Window', 'Points', 'Delete.'],
      ['Delete', 'Promote smaller-y child.', 'Maintain heap.', '(12,31) → (7,44) up', 'Point', 'Tree', 'Bounds.'],
      ['Bounds & uses', 'O(n) space, O(log n + k).', 'Compare.', 'vs range tree', 'Needs', 'Choice', 'Apply.']
    ],
    F: [
      { term: 'Priority search tree', alias: ['priority search tree', 'pst', 'priority search trees'], def: 'Tree that is a heap on y and a search tree on x.', purpose: 'Three-sided queries in linear space.', how: 'Each node holds its subtree’s min-y point.', example: 'Root (18,4).', related: 'Three-sided query', deep: '<p>McCreight 1985.</p>' },
      { term: 'Three-sided query', alias: ['three-sided query', 'three sided query', '3-sided range query'], def: 'x in [x_L, x_R] and y ≤ y_T.', purpose: 'Window + threshold.', how: 'PST pruning.', example: '[10,40] × y ≤ 35.', related: 'Priority search tree', deep: '<p>One side open.</p>' },
      { term: 'Heap property', alias: ['heap property', 'min y', 'heap order'], def: 'A node’s y is ≤ every descendant’s y.', purpose: 'Enables pruning.', how: 'Swap on insert.', example: '4 ≤ 31 ≤ 44.', related: 'Priority search tree', deep: '<p>Like a min-heap.</p>' },
      { term: 'Radix PST', alias: ['radix pst', 'radix priority search tree', 'fixed domain'], def: 'PST whose x-split points halve a fixed domain.', purpose: 'No rebalancing.', how: 'Midpoints of [lo, hi).', example: '[0,64) → [0,32), [32,64).', related: 'Priority search tree', deep: '<p>Height log U.</p>' },
      { term: 'Pruning', alias: ['pruning', 'prune', 'cutoff'], def: 'Skipping a subtree whose root y exceeds y_T.', purpose: 'Output-sensitive time.', how: 'Heap property.', example: '(7,44) pruned.', related: 'Heap property', deep: '<p>Each pruned node charged to a parent.</p>' },
      { term: 'Range tree', alias: ['range tree', 'range trees', 'four-sided query'], def: 'Multi-level BST for orthogonal range queries.', purpose: 'Four-sided queries.', how: 'Secondary trees per node.', example: 'O(n log n) space.', related: 'Priority search tree', deep: '<p>Fractional cascading → O(log n + k).</p>' },
      { term: 'Cartesian tree', alias: ['cartesian tree', 'treap'], def: 'BST on x with heap order on y.', purpose: 'Same idea, balanced by priorities.', how: 'Rotations.', example: 'Treap.', related: 'Priority search tree', deep: '<p>Differs: PST nodes need not be in x-order.</p>' }
    ],
    G: function () {
      const D = VCS.ads, log = []; let t = null;
      D.PTS.forEach(p => { t = D.pstInsert(t, p, 0, 64, log); });
      const vis = [], res = D.pstQuery(t, 10, 40, 35, vis), brute = D.PTS.filter(([x, y]) => x >= 10 && x <= 40 && y <= 35);
      const nodes = []; (function go(n) { if (!n) return; nodes.push(`(${n.p}) [${n.lo},${n.hi})`); go(n.l); go(n.r); })(t);
      const t2 = D.pstDelete(D.clone(t), [12, 31]);
      return {
        intro: `Insert ${D.PTS.map(p => `(${p})`).join(', ')} into a radix PST over [0, 64).`,
        steps: [
          ['Inserts', `<div class="calc">${log.join('<br>')}</div>`],
          ['Tree', `<div class="calc">${nodes.join(' · ')}</div>`],
          ['Query', `<div class="calc">x ∈ [10, 40], y ≤ 35 · visit ${vis.map(p => `(${p})`).join(', ')} · report ${res.map(p => `(${p})`).join(', ')}</div>`],
          ['Check', `<div class="calc">brute force: ${brute.map(p => `(${p})`).join(', ')}</div>`],
          ['Delete (12,31)', `<div class="calc">[0,32) now holds (${t2.l.p}); [0,16) ${t2.l.l ? `(${t2.l.l.p})` : 'empty'}</div>`]
        ],
        result: '<p>The smallest-y point floats to the root, and the query skips subtrees whose top point is already above the threshold.</p>',
        interpret: 'Only boundary paths and reporting nodes are visited, giving O(log n + k).',
        tryit: ['Query x ∈ [0, 63], y ≤ 15?', '<div class="calc"><span class="hl">(18,4), (35,12), (57,15)</span></div>'],
        verify: { root: t.p, left: t.l.p, right: t.r.p, res: res.map(p => p.join(',')).sort(), brute: brute.map(p => p.join(',')).sort(), visited: vis.length, afterDel: t2.l.p, all15: D.pstQuery(t, 0, 63, 15).map(p => p.join(',')).sort() }
      };
    },
    H: {
      tables: [
        { title: 'Range query structures', head: ['Structure', 'Query type', 'Space', 'Time'], rows: [['Priority search tree', '3-sided', 'O(n)', 'O(log n + k)'], ['Range tree', '4-sided', 'O(n log n)', 'O(log² n + k)'], ['k-d tree', '4-sided', 'O(n)', 'O(√n + k)'], ['Interval tree', 'Stabbing', 'O(n)', 'O(log n + k)']] },
        { title: 'Query x ∈ [10, 40], y ≤ 35', head: ['Node', 'Point', 'Action'], rows: [['[0,64)', '(18,4)', 'report; both halves overlap'], ['[0,32)', '(12,31)', 'report; recurse both'], ['[0,16)', '(7,44)', 'prune (y > 35)'], ['[16,32)', '(26,58)', 'prune (y > 35)'], ['[32,64)', '(35,12)', 'report; [48,64) outside x-range']] },
        { title: 'PST vs treap', head: ['Aspect', 'PST', 'Treap'], rows: [['Heap key', 'y (data)', 'random priority'], ['x-order of nodes', 'Not in-order', 'In-order BST'], ['Purpose', '3-sided queries', 'Balanced BST']] }
      ],
      choose: { options: ['Priority search tree', 'Range tree', 'k-d tree'], questions: [['x-window with a y upper bound, linear space', [3, 1, 1], [1, 0, 0], 'PST.'], ['Full rectangle queries, fastest, memory ok', [0, 3, 1], [0, 1, 0], 'Range tree.'], ['Rectangles in higher dimensions, simple build', [0, 1, 3], [0, 0, 1], 'k-d tree.']] }
    },
    I: {
      adv: [['Linear space', 'O(n).'], ['Output-sensitive', 'O(log n + k).'], ['Dynamic', 'Insert/delete O(log n).'], ['Interval stabbing via mapping', 'Versatile.']],
      dis: [['Only three-sided', 'Not full rectangles.'], ['Balanced version complex', 'Rotations move points.'], ['Radix needs a bounded domain', 'Fixed U.']],
      lim: [['2-D only', 'Extensions costly.'], ['Ties in y', 'Need tie-breaks.'], ['Cache behaviour', 'Pointers.']],
      apps: [['Deadline scheduling', ''], ['Interval stabbing', ''], ['GIS windows', ''], ['Memory allocation', '']]
    },
    J: {
      defs: [['Priority search tree', `${kw('Heap on y')} and ${kw('search on x')}.`], ['Three-sided query', `x in ${kw('[x_L, x_R]')}, y ≤ ${kw('y_T')}.`], ['Pruning', `Stop when node ${kw('y > y_T')}.`]],
      two: [['Space of a PST?', '<p>O(n).</p>'], ['Why stop at y > y_T?', '<p>Heap: descendants are larger.</p>'], ['Insert rule?', '<p>Keep smaller y, push the other down by x.</p>']],
      five: [['Insert given points into a PST and draw it.', '<p>Swaps and routing.</p>'], ['Answer a three-sided query showing visited and pruned nodes.', '<p>Walk.</p>']],
      ten: [['Explain priority search trees: properties, insertion, deletion, three-sided queries and complexity.', '<p>Full answer.</p>']],
      numerical: [['Root after the six inserts?', '<div class="calc"><span class="hl">(18,4)</span></div>'], ['Points reported for [10,40], y ≤ 35?', '<div class="calc"><span class="hl">3</span></div>'], ['Height bound over [0,64)?', '<div class="calc"><span class="hl">6</span></div>']],
      marks: '<ul class="mb-0"><li>Properties: 2.</li><li>Inserts: 5.</li><li>Query: 3.</li></ul>',
      keywords: ['priority search tree', 'heap on y', 'search on x', 'three-sided query', 'radix PST', 'swap on insert', 'route by x', 'pruning', 'delete promote', 'O(log n + k)', 'O(n) space', 'range tree', 'Cartesian tree', 'treap', 'interval stabbing']
    },
    K: [
      { t: 'num', q: 'After inserting (7,44), (35,12), (18,4), (57,15), (26,58), (12,31) into a radix PST over [0,64), what is the root’s y?', a: 4, tol: 0, why: 'Min y.' },
      { t: 'num', q: 'How many points satisfy x ∈ [10, 40], y ≤ 35 in that set?', a: 3, tol: 0, why: '(18,4), (12,31), (35,12).' },
      { t: 'num', q: 'Maximum height of a radix PST over an x-domain of size 64?', a: 6, tol: 0, why: 'log₂ 64.' },
      { t: 'mcq', q: 'In a PST query, a node’s y exceeds y_T. What happens?', o: ['Skip the node and its whole subtree', 'Report it anyway', 'Visit only the left child', 'Restart from the root'], a: 0, why: 'Heap property.', no: [null, 'y too large.', 'Both pruned.', 'No.'] },
      { t: 'tf', q: 'True or false: a PST uses O(n log n) space.', a: false, why: 'O(n): one point per node.' },
      { t: 'tf', q: 'True or false: in a PST, the stored points are not necessarily in x-order under an in-order traversal.', a: true, why: 'Heap swaps break it.' },
      { t: 'fill', q: 'A PST answers ____-sided range queries.', a: ['three', '3'], why: 'Three-sided.' },
      { t: 'match', q: 'Match the operation to its rule.', o: [['Insert', 'keep smaller y, route the other by x'], ['Query', 'prune where y > y_T'], ['Delete', 'promote smaller-y child'], ['Split', 'midpoint of [lo, hi)']], why: 'Rules.' },
      { t: 'scn', q: 'You must find intervals [a, b] containing x with a PST. Mapping?', o: ['Point (a, −b); query a ≤ x and −b ≤ −x', 'Point (b, a)', 'Store midpoints', 'Not possible'], a: 0, why: 'Three-sided.', no: [null, 'Wrong sides.', 'No.', 'It is.'] },
      { t: 'order', q: 'Order a PST insertion step at a node.', o: ['Compare y with the stored point', 'Keep the smaller-y point here', 'Compute the node midpoint', 'Send the other point to the half containing its x'], why: 'Insert.' }
    ],
    L: { scenario: 'Explain priority search trees with an example.', model: '<p>“A <b>priority search tree</b> is a <b>heap on y</b> and a <b>search tree on x</b>: each node covers an x-range and stores the minimum-y point of its subtree; the rest go to the half containing their x. Insert keeps the smaller-y point and pushes the other down; inserting (7,44), (35,12), (18,4), (57,15), (26,58), (12,31) over [0,64) puts (18,4) at the root, (12,31) and (35,12) below. A <b>three-sided query</b> x ∈ [10,40], y ≤ 35 reports a node if in range, <b>prunes</b> any node with y &gt; 35, and descends into overlapping halves, returning (18,4), (12,31), (35,12) after 5 visits: O(log n + k) time, O(n) space. Delete promotes the smaller-y child.”</p>', checklist: ['Two properties', 'Node ranges', 'Insert swap', 'Routing', 'Query pruning', 'Bounds', 'Delete', 'Applications'] },
    M: {
      myths: [['A PST is a BST in x-order.', 'Heap swaps break order.', ''], ['It answers any rectangle.', 'Three-sided only.', ''], ['Queries scan the x-range.', 'Prune on y.', ''], ['It needs O(n log n) space.', 'O(n).', ''], ['Delete just removes a node.', 'Promote children.', '']],
      sheet: { def: 'Heap on y + search tree on x.', flow: 'insert swap down → query prune/split → delete promote', points: ['One point per node.', 'Min y at the root.', 'Prune y > y_T.', 'O(log n + k).', 'O(n) space.', 'Stabbing via (a, −b).'], keywords: ['PST', 'heap', 'three-sided', 'pruning'], formula: 'O(log n + k)' }
    }
  });
})();
