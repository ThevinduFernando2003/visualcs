/* VisualCS content — interval heaps: double-ended priority queues stored as a complete binary tree of intervals [a, b] whose left ends form a min heap and right ends a max heap, insert by bubbling up one side, delete-min / delete-max by trickling down with end-point swaps, and comparison with min-max heaps and dual heaps (sections A–M). Simulation: js/viz/interval-heaps.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('interval-heaps', {
    tagline: 'An <b>interval heap</b> is a <b>double-ended priority queue</b> that finds and removes both the minimum and the maximum in O(log n). Each node of a complete binary tree holds an interval [a, b] that <b>contains all intervals below it</b>. So the left ends form a min heap and the right ends a max heap, and the root holds the min and the max.',
    A: {
      what: '<p>A <b>double-ended priority queue (DEPQ)</b> supports insert, get-min, get-max, delete-min and delete-max. Applications include external quicksort, sliding-window medians, and bounded buffers that drop the lowest or highest priority item.</p><p><b>Interval heap structure</b> (n elements):</p><ul><li>A <b>complete binary tree</b> with ⌈n/2⌉ nodes stored in an array.</li><li>Every node holds two elements a ≤ b. The last node holds one element if n is odd.</li><li>Node [a, b] <b>contains</b> every interval in its subtree: for every child [c, d], a ≤ c and d ≤ b.</li><li>Equivalently, the left ends form a <b>min heap</b> and the right ends a <b>max heap</b>.</li><li>The root’s left end is the minimum and its right end is the maximum.</li></ul><p><b>Insert(x)</b>:</p><ol><li>Place x in the last node (or a new node).</li><li>If x &lt; the parent’s left end, bubble x up the <b>min heap</b> of left ends, moving smaller-side values down.</li><li>Else if x &gt; the parent’s right end, bubble x up the <b>max heap</b>.</li><li>Otherwise it fits. O(log n).</li></ol><p><b>Delete-min</b>:</p><ol><li>Remove the root’s left end.</li><li>Take out the last element y and reinsert it from the root down the min side: at each node, move up the smaller left end of the children while y is larger.</li><li>After moving into a child, if y &gt; that child’s right end, <b>swap</b> y with the right end and continue with the swapped value.</li></ol><p><b>Delete-max</b> is symmetric on the right ends. Both are O(log n).</p><p>Worked example: inserting 30, 2, 14, 25, 8, 19, 4, 27, 11, 16, 6, 21 gives [2,30], [4,27], [6,21], [14,25], [11,16], [8,19].</p><ul><li><b>Insert 1</b> creates a seventh node [1]. Since 1 &lt; 6 and then 1 &lt; 2, both left ends move down and 1 reaches the root: [1,30].</li><li><b>Delete-min</b> on the original removes 2 and reinserts 19: 4 moves up, 11 moves up, then 19 &gt; 16, so they swap. The result is [4,30], [11,27], [6,21], [14,25], [16,19], [8].</li></ul><p><b>Alternatives:</b></p><ul><li><b>Min-max heaps</b>: alternating min and max levels.</li><li><b>Dual heaps</b> or <b>total correspondence</b>: two heaps with cross-links. These use twice the space or more complex code.</li></ul><p>Interval heaps are simple, space-efficient and fast.</p>',
      why: 'Many algorithms need both ends of an ordered set at once; an interval heap gives both in one compact array with heap-like code.',
      problem: 'Support insert, get/delete-min and get/delete-max all in O(log n), with O(1) access to both extremes.',
      where: 'External quicksort (middle group buffer), bounded priority buffers, sliding-window statistics, branch and bound keeping best and worst.',
      happens: 'Insert: place at end, bubble up the min or max side → delete-min/max: remove a root end, reinsert the last element down one side with swaps.',
      model: '<b>Nested price ranges:</b> each department’s price range lies inside its division’s range, which lies inside the company’s range. The company range shows the cheapest and dearest item in the whole store at a glance.',
      outcomes: ['Define a DEPQ and the interval heap property.', 'Insert by bubbling up a side.', 'Delete-min with end-point swaps.', 'Delete-max symmetrically.', 'Validate an interval heap.', 'Compare with min-max and dual heaps.']
    },
    B: {
      title: 'Keeping the best and the worst bids',
      story: 'An ad exchange held a bounded buffer of bids. When it was full, the lowest bid had to be dropped; when a slot opened, the highest bid had to win. Two separate heaps doubled memory and needed cross-pointers to stay in sync. An interval heap kept both in one array. The root showed the lowest and highest bid at once, and each update touched only one root-to-leaf path of about 17 nodes for 100,000 bids.',
      life: [['🏷️', 'Nested price ranges', 'Containment.'], ['🎚️', 'Volume limits', 'Min and max.'], ['🧺', 'Bounded basket', 'Drop worst / take best.'], ['🌡️', 'Daily min/max thermometer', 'Both ends.'], ['🪆', 'Nesting dolls', 'Intervals inside intervals.']],
      tech: [['External quicksort', 'Middle group DEPQ', ''], ['Bounded buffers', 'Evict min or max', ''], ['Branch and bound', 'Best and worst', ''], ['Order books', 'Bid/ask extremes', '']],
      map: [['Company range', 'Root interval', ''], ['Department range', 'Node interval', ''], ['Cheapest item', 'Left end of root', ''], ['Dearest item', 'Right end of root', '']],
      reality: 'Interval heaps were proposed in 1988 as the space-efficient choice among DEPQ structures and remain a favourite for their simplicity.'
    },
    C: {
      intro: 'Nested intervals, two heaps in one.',
      math: `<div class="formula">node [a, b], a ≤ b · child [c, d] ⇒ a ≤ c and d ≤ b</div>
        <div class="formula">left ends: min heap · right ends: max heap · root = [min, max]</div>
        <div class="formula">insert / delete-min / delete-max O(log n) · get-min / get-max O(1) · ⌈n/2⌉ nodes</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Delete-min in an interval heap', desc: 'Trickle down the min side.',
        nodes: [['r', 10, 90, 200, 60, 'Remove root left end', 'the minimum', 'red'], ['l', 260, 90, 220, 60, 'Take last element y', 'shrink last node', 'slate'], ['m', 530, 90, 260, 60, 'Move smaller child left end up', 'while y is larger', 'blue'], ['s', 840, 90, 250, 60, 'y > right end?', 'swap and continue', 'amber']],
        edges: [['r', 'l', ''], ['l', 'm', ''], ['m', 's', ''], ['s', 'm', 'next level']]
      },
      legend: [['red', 'Extract'], ['blue', 'Min side'], ['amber', 'Swap rule']]
    },
    D: {
      intro: 'Build an interval heap and see each node’s interval nested inside its parent’s. Insert a small key and watch it climb the left ends; insert a large key and watch it climb the right ends. Then delete-min and delete-max with every move and swap highlighted. The slider chooses the key to insert.',
      whatif: 'Why must the reinserted element sometimes swap with a right end during delete-min?',
      reality: 'Interval heaps also support O(log n) arbitrary delete and change-priority, given handles to the elements.'
    },
    E: [
      ['DEPQ', 'Min and max both.', 'Both ends.', 'get-min, get-max', 'Operations', 'Requirements', 'Structure.'],
      ['Interval heap', 'Nested intervals in a complete tree.', 'One array.', '[2,30] root', 'Elements', 'Tree', 'Insert.'],
      ['Insert', 'Bubble up min or max side.', 'Add.', 'insert 1 → root', 'x', 'Heap', 'Delete-min.'],
      ['Delete-min', 'Trickle down left ends.', 'Extract min.', 'swap 19 ↔ 16', 'Heap', 'Heap′', 'Delete-max.'],
      ['Delete-max', 'Trickle down right ends.', 'Extract max.', 'remove 30', 'Heap', 'Heap′', 'Check.'],
      ['Validity & alternatives', 'Containment check; min-max heaps.', 'Correctness.', 'valid ✓', 'Heap', 'Verdict', 'Use.']
    ],
    F: [
      { term: 'Double-ended priority queue', alias: ['double-ended priority queue', 'depq', 'double ended pq'], def: 'A PQ supporting both min and max operations.', purpose: 'Access both extremes.', how: 'Interval, min-max or dual heaps.', example: 'Bounded bid buffer.', related: 'Interval heap', deep: '<p>Used in external quicksort.</p>' },
      { term: 'Interval heap', alias: ['interval heap', 'interval heaps'], def: 'A complete binary tree of intervals, each containing its children’s intervals.', purpose: 'Compact DEPQ.', how: 'Left ends min heap, right ends max heap.', example: '[2,30] at the root.', related: 'Double-ended priority queue', deep: '<p>Uses n/2 nodes for n elements.</p>' },
      { term: 'Containment property', alias: ['containment', 'nested intervals', 'interval containment'], def: 'Each node’s interval contains every interval in its subtree.', purpose: 'Root holds min and max.', how: 'a ≤ c and d ≤ b for child [c, d].', example: '[4,27] ⊇ [14,25].', related: 'Interval heap', deep: '<p>A single-element last node counts as [x, x].</p>' },
      { term: 'Bubble up (interval)', alias: ['bubble up', 'sift up', 'insert interval heap'], def: 'Move a new element up the min or max side.', purpose: 'Insert.', how: 'Compare with parent’s left or right end.', example: '1 climbs to the root.', related: 'Interval heap', deep: '<p>Only one side is touched.</p>' },
      { term: 'Trickle down (interval)', alias: ['trickle down', 'sift down', 'delete-min interval heap', 'delete-max interval heap'], def: 'Reinsert the last element from the root down one side.', purpose: 'Delete-min / delete-max.', how: 'Move children’s ends up; swap with the other end if needed.', example: '19 ↔ 16 swap.', related: 'Bubble up (interval)', deep: '<p>The swap keeps a ≤ b in each node.</p>' },
      { term: 'Min-max heap', alias: ['min-max heap', 'minmax heap'], def: 'A heap whose levels alternate between min and max ordering.', purpose: 'Alternative DEPQ.', how: 'Grandparent comparisons.', example: 'Min at root, max at a child.', related: 'Interval heap', deep: '<p>Slightly more complex comparisons.</p>' },
      { term: 'Dual heap', alias: ['dual heap', 'twin heap', 'total correspondence'], def: 'Two heaps (min and max) with cross pointers.', purpose: 'DEPQ from ordinary heaps.', how: 'Keep both in sync.', example: 'Twice the memory.', related: 'Double-ended priority queue', deep: '<p>Total correspondence halves the space.</p>' }
    ],
    G: function () {
      const D = VCS.ads, H = D.ivBuild(D.IVSEQ), s = h => h.map(v => `[${v.join(',')}]`).join(' '), H1 = D.clone(H), l1 = D.ivInsert(H1, 1), H2 = D.clone(H), dm = D.ivDeleteMin(H2), H3 = D.clone(H), dx = D.ivDeleteMax(H3);
      return {
        intro: `Insert ${D.IVSEQ.join(', ')} into an empty interval heap.`,
        steps: [
          ['Heap', `<div class="calc">${s(H)} · valid: ${D.ivValid(H)}</div>`],
          ['Insert 1', `<div class="calc">${l1.join('<br>')}<br>→ ${s(H1)}</div>`],
          ['Delete-min', `<div class="calc">${dm.log.join('<br>')}<br>→ ${s(H2)}</div>`],
          ['Delete-max', `<div class="calc">${dx.log.join('<br>')}<br>→ ${s(H3)}</div>`],
          ['Check', `<div class="calc">valid after each: ${[D.ivValid(H1), D.ivValid(H2), D.ivValid(H3)].join(', ')}</div>`]
        ],
        result: '<p>The root always shows the current minimum and maximum, and each update touched one root-to-leaf path.</p>',
        interpret: 'Two heaps share one array: left ends for min, right ends for max.',
        tryit: ['Nodes needed for 13 elements?', '<div class="calc">⌈13/2⌉ = <span class="hl">7</span> (last node holds one)</div>'],
        verify: { H, ins1: H1, dmin: dm.min, afterMin: H2, dmax: dx.max, afterMax: H3, valid: [D.ivValid(H), D.ivValid(H1), D.ivValid(H2), D.ivValid(H3)] }
      };
    },
    H: {
      tables: [
        { title: 'DEPQ structures', head: ['Structure', 'Space', 'Insert', 'Delete-min/max', 'Code'], rows: [['Interval heap', 'n', 'O(log n)', 'O(log n)', 'Simple'], ['Min-max heap', 'n', 'O(log n)', 'O(log n)', 'Moderate'], ['Dual heaps', '2n', 'O(log n)', 'O(log n)', 'Cross-links'], ['Balanced BST', 'n + pointers', 'O(log n)', 'O(log n)', 'Complex']] },
        { title: 'Insert decision', head: ['Case', 'Action'], rows: [['x < parent left end', 'Bubble up left ends'], ['x > parent right end', 'Bubble up right ends'], ['Otherwise', 'Stays where placed']] },
        { title: 'Delete-min on the example', head: ['Step', 'Effect'], rows: [['Remove 2', 'Root left end empty'], ['Take last 19', '[8,19] → [8]'], ['Move 4, 11 up', 'Down the min side'], ['19 > 16', 'Swap: node [16,19]']] }
      ],
      choose: { options: ['Interval heap', 'Binary min heap', 'Balanced BST'], questions: [['Need both min and max in a compact array', [3, 0, 1], [1, 0, 0], 'Interval.'], ['Only the minimum is ever needed', [0, 3, 0], [0, 1, 0], 'Min heap.'], ['Need range queries and rank too', [0, 0, 3], [0, 0, 1], 'BST.']] }
    },
    I: {
      adv: [['Both ends O(1)', 'Root.'], ['Compact array', 'No pointers.'], ['Heap-like code', 'Familiar.'], ['O(log n) updates', 'One path.']],
      dis: [['Two-sided cases', 'More branches.'], ['Swaps on trickle-down', 'Subtle.'], ['No meld', 'Array-based.']],
      lim: [['No order statistics', 'Only extremes.'], ['Rebuild to meld', 'O(n).'], ['Handles needed for arbitrary delete', 'Bookkeeping.']],
      apps: [['External quicksort', ''], ['Bounded buffers', ''], ['Order books', ''], ['Branch and bound', '']]
    },
    J: {
      defs: [['Interval heap', `Complete tree of ${kw('nested intervals')}.`], ['DEPQ', `Supports ${kw('min and max')} operations.`], ['Containment', `Child interval lies ${kw('inside')} parent’s.`]],
      two: [['Where are the min and max?', '<p>Root left and right ends.</p>'], ['How does insert choose a side?', '<p>Compare with parent ends.</p>'], ['Why swap during delete-min?', '<p>Keep a ≤ b in the node.</p>']],
      five: [['Insert given keys into an interval heap, showing each step.', '<p>Bubble up the correct side.</p>'], ['Delete-min from the result, showing each step.', '<p>Trickle down with swaps.</p>']],
      ten: [['Define DEPQs and interval heaps, and describe insert, delete-min and delete-max with an example and complexities.', '<p>Full answer.</p>']],
      numerical: [['Nodes for 12 elements?', '<div class="calc"><span class="hl">6</span></div>'], ['Root after inserting 1 here?', '<div class="calc"><span class="hl">[1, 30]</span></div>'], ['Root after delete-max here?', '<div class="calc"><span class="hl">[2, 27]</span></div>']],
      marks: '<ul class="mb-0"><li>Inserts: 4.</li><li>Delete-min: 4.</li><li>Final heap: 2.</li></ul>',
      keywords: ['double-ended priority queue', 'DEPQ', 'interval heap', 'complete binary tree', 'interval [a,b]', 'containment', 'left ends min heap', 'right ends max heap', 'insert', 'bubble up', 'delete-min', 'delete-max', 'trickle down', 'swap', 'min-max heap']
    },
    K: [
      { t: 'num', q: 'How many nodes does an interval heap with 13 elements use?', a: 7, tol: 0, why: '⌈13/2⌉.' },
      { t: 'num', q: 'Worked example: left end of the root after inserting 1?', a: 1, tol: 0, why: 'Bubbles to the root.' },
      { t: 'num', q: 'Worked example: right end of the root after delete-max?', a: 27, tol: 0, why: 'Next largest.' },
      { t: 'mcq', q: 'In an interval heap, the right end-points form…', o: ['a max heap', 'a min heap', 'a sorted list', 'a BST'], a: 0, why: 'Max side.', no: [null, 'Left ends.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: an interval heap returns both the minimum and maximum in O(1).', a: true, why: 'Root ends.' },
      { t: 'tf', q: 'True or false: insert in an interval heap may bubble up both the min and max sides.', a: false, why: 'Only one side.' },
      { t: 'fill', q: 'Every node’s interval must ____ the intervals of its children.', a: ['contain', 'include', 'enclose'], why: 'Containment.' },
      { t: 'match', q: 'Match the operation to its action.', o: [['Insert small key', 'bubble up left ends'], ['Insert large key', 'bubble up right ends'], ['Delete-min', 'trickle down left ends'], ['Delete-max', 'trickle down right ends']], why: 'Sides.' },
      { t: 'scn', q: 'A bounded buffer must evict the lowest bid and serve the highest. Structure?', o: ['Interval heap', 'Min heap only', 'FIFO queue', 'Stack'], a: 0, why: 'DEPQ.', no: [null, 'No max.', 'No priority.', 'No priority.'] },
      { t: 'order', q: 'Order delete-min.', o: ['Remove the root’s left end', 'Remove the last element y', 'Move smaller child left ends up while y is larger', 'Swap y with a right end if y exceeds it', 'Place y'], why: 'Procedure.' }
    ],
    L: { scenario: 'Explain interval heaps with insert and delete-min.', model: '<p>“A <b>DEPQ</b> supports min and max. An <b>interval heap</b> is a complete binary tree where each node holds [a, b] containing its children’s intervals: left ends form a min heap, right ends a max heap; the root is [min, max]. <b>Insert</b>: place in the last node; if smaller than the parent’s left end, bubble up the left ends; if larger than the right end, bubble up the right ends. <b>Delete-min</b>: remove the root’s left end, reinsert the last element down the left ends, swapping with a right end when it is larger. From 30, 2, 14, 25, 8, 19, 4, 27, 11, 16, 6, 21, delete-min removes 2 and yields [4,30], [11,27], [6,21], [14,25], [16,19], [8]. All updates O(log n).”</p>', checklist: ['DEPQ', 'Structure', 'Containment', 'Insert sides', 'Delete-min', 'Swap rule', 'Delete-max', 'Complexity'] },
    M: {
      myths: [['Insert touches both sides.', 'Only one.', ''], ['Needs two arrays.', 'One array of pairs.', ''], ['Delete-min never swaps.', 'Swap with right end when needed.', ''], ['Root holds only the min.', 'Min and max.', ''], ['Same as a min-max heap.', 'Different layout.', '']],
      sheet: { def: 'Complete tree of nested intervals.', flow: 'insert: bubble one side · delete: trickle one side + swaps', points: ['Root = [min, max].', 'Left ends min heap.', 'Right ends max heap.', '⌈n/2⌉ nodes.', 'O(log n) updates.', 'O(1) extremes.'], keywords: ['interval heap', 'DEPQ', 'containment', 'trickle down'], formula: 'child [c,d] ⊆ parent [a,b]' }
    }
  });
})();
