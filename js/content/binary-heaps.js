/* VisualCS content — binary heaps and priority queues: the heap property, array layout (parent (i−1)/2, children 2i+1 and 2i+2), insert with sift-up, extract-min with sift-down, bottom-up heap construction in O(n), top-k with a bounded heap, decrease-key and real priority queues (sections A–M). Simulation: js/viz/binary-heaps.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('binary-heaps', {
    tagline: 'A <b>binary min-heap</b> is a complete binary tree stored in a plain array. Every parent is ≤ its children, so the smallest item is always at index 0. <b>Insert</b> adds at the end and <b>sifts up</b>: inserting 0 into a 9-item heap swaps 3 times, once per level. <b>Extract-min</b> moves the last item to the root and <b>sifts down</b>. Each costs O(log n). Building a heap from 1 000 random numbers bottom-up takes 739 swaps, against 1 247 for 1 000 separate inserts. On reverse-sorted input the gap widens to 992 against 7 987, because bottom-up construction is O(n). A heap of size k keeps the top k of a stream without sorting it.',
    A: {
      what: '<p>A <b>priority queue</b> is an abstract data type: insert items with priorities, and repeatedly remove the one with the smallest (or largest) priority. The standard implementation is the <b>binary heap</b>.</p><p>A binary heap is a <b>complete</b> binary tree: every level is full except possibly the last, which fills from the left. It satisfies the <b>heap property</b>: in a min-heap every parent is ≤ its children, so the minimum is at the root. Siblings are in no particular order, so a heap is not sorted and is not a search tree.</p><p>Because the tree is complete, it fits in an array with no pointers. The node at index i has its parent at ⌊(i − 1)/2⌋ and its children at 2i + 1 and 2i + 2 (0-based). The height is ⌊log₂ n⌋, so moving an item up or down one path costs O(log n).</p>',
      why: 'Many algorithms repeatedly need “the next most urgent item”: Dijkstra’s shortest paths, Prim’s spanning tree, A* search, event-driven simulation, schedulers, Huffman coding and merging k sorted lists. A heap answers that in O(log n) per operation with almost no memory overhead.',
      problem: 'Repeatedly insert items and remove the minimum (or maximum) efficiently, without keeping the whole collection sorted.',
      where: 'Operating-system and job schedulers, timers, Dijkstra, Prim and A*, event simulation, Python heapq, Java PriorityQueue, C++ std::priority_queue, top-k queries, median maintenance (two heaps) and heap sort.',
      happens: 'Insert: append at the end → swap with the parent while smaller. Extract-min: take the root → move the last item to the root → swap with the smaller child while larger. Build: sift down every parent from the last one to the root.',
      model: '<b>A hospital emergency department:</b> patients arrive in any order, but the most urgent is always seen next. Triage does not rank everyone. It only ensures that each nurse’s list starts with someone at least as urgent as everyone behind them.',
      outcomes: ['State the heap property and the shape property.', 'Map a heap to an array with parent and child index formulas.', 'Trace insert (sift-up) and extract-min (sift-down).', 'Explain why bottom-up heap construction is O(n).', 'Use a bounded heap for top-k and two heaps for running medians.', 'Choose a heap, a sorted array or a balanced BST for a priority workload.']
    },
    B: {
      title: 'The job runner that sorted everything',
      story: 'A build server kept waiting jobs in a list and sorted it by priority every time a job arrived, so with 20 000 queued jobs each arrival cost a full sort. Replacing the list with a binary heap made each arrival and each dispatch O(log n), about 15 steps. Later they needed “the 100 slowest builds today” from millions of records: a min-heap of size 100 kept only the current top 100, discarding anything smaller than its root, instead of sorting the whole day.',
      life: [['🚑', 'Emergency triage', 'Most urgent first.'], ['✈️', 'Boarding by priority group', 'Priority queue.'], ['🏆', 'Knockout tournament bracket', 'Tree of comparisons.'], ['⏰', 'Alarm clock with many timers', 'Earliest deadline first.'], ['📋', 'Keeping only the top 10 scores', 'Bounded heap.']],
      tech: [['Python heapq', 'Min-heap functions on a list', ''], ['Java PriorityQueue', 'Binary heap, natural ordering', ''], ['C++ std::priority_queue', 'Max-heap by default', ''], ['Kernel timers / event loops', 'Heaps or timer wheels for deadlines', '']],
      map: [['Most urgent patient', 'Root', ''], ['Triage nurse’s rule', 'Heap property', ''], ['New arrival', 'Insert + sift-up', ''], ['Next patient called', 'Extract-min', '']],
      reality: 'Standard library heaps usually lack decrease-key; Dijkstra implementations instead push duplicates and skip stale entries when popped.'
    },
    C: {
      intro: 'A complete tree in an array, repaired along one path.',
      math: `<div class="formula">min-heap: A[parent(i)] ≤ A[i] · parent(i) = ⌊(i − 1)/2⌋ · left(i) = 2i + 1 · right(i) = 2i + 2 · height = ⌊log₂ n⌋</div>
        <div class="formula">insert / extract-min / decrease-key: O(log n) · peek: O(1) · build-heap (sift down from ⌊n/2⌋ − 1 to 0): O(n)</div>
        <div class="formula">build cost ≤ Σ_h (n / 2^(h+1)) · h = O(n) — most nodes are near the leaves and move little</div>`,
      diagram: {
        w: 1100, h: 230, title: 'The heap [1, 3, 2, 4, 8, 7, 6, 9, 5] as a tree and an array', desc: 'Index i’s children sit at 2i + 1 and 2i + 2.',
        nodes: [['r', 500, 10, 100, 44, '1', 'i = 0', 'blue'], ['a', 280, 80, 100, 44, '3', 'i = 1', 'blue'], ['b', 720, 80, 100, 44, '2', 'i = 2', 'blue'], ['c', 160, 160, 90, 44, '4', 'i = 3', 'green'], ['d', 380, 160, 90, 44, '8', 'i = 4', 'green'], ['e', 640, 160, 90, 44, '7', 'i = 5', 'green'], ['f', 860, 160, 90, 44, '6', 'i = 6', 'green']],
        edges: [['r', 'a', ''], ['r', 'b', ''], ['a', 'c', ''], ['a', 'd', ''], ['b', 'e', ''], ['b', 'f', '']]
      },
      legend: [['blue', 'Upper levels'], ['green', 'Level 2 (9 and 5 sit below 4)']]
    },
    D: {
      intro: 'Build a min-heap from [9, 4, 7, 1, 8, 2, 6, 3, 5] bottom-up and see each parent sift down. Insert 0 and watch it climb to the root. Extract the minimum and watch the last item sink. Compare the work of bottom-up building with repeated inserts on 1 000 numbers. Finally, keep the top 5 of a stream with a heap of size 5. The slider sets the value inserted.',
      whatif: 'Insert a value larger than every item. How many swaps does it need, and where does it end up?',
      reality: 'd-ary heaps (4 or 8 children) reduce tree height and improve cache behaviour; Fibonacci and pairing heaps give cheaper decrease-key in theory.'
    },
    E: [
      ['Layout', 'Complete tree in an array.', 'No pointers.', 'children of i: 2i+1, 2i+2', 'Array', 'Implicit tree', 'Build.'],
      ['Build bottom-up', 'Sift down from the last parent.', 'O(n) construction.', '[9,4,7,1,8,2,6,3,5] → [1,3,2,4,8,7,6,9,5], 6 swaps', 'Array', 'Heap', 'Insert.'],
      ['Insert', 'Append, sift up.', 'Add an item.', 'insert 0: 3 swaps to the root', 'Heap, value', 'Heap', 'Extract.'],
      ['Extract-min', 'Last to root, sift down.', 'Remove the minimum.', 'pop 1: 5 moves to root, 1 swap', 'Heap', 'Min + heap', 'Compare.'],
      ['Build vs inserts', 'Count swaps.', 'Why O(n) matters.', '1 000 random: 739 vs 1 247 swaps', 'Data', 'Counts', 'Top-k.'],
      ['Top-k', 'Bounded min-heap of size k.', 'Largest k in O(n log k).', 'top 5 of 50 numbers', 'Stream', 'Top k', 'Use.']
    ],
    F: [
      { term: 'Heap property', alias: ['heap property', 'heap order', 'min-heap', 'max-heap'], def: 'Every parent is ≤ its children (min-heap) or ≥ them (max-heap).', purpose: 'The extreme item is at the root.', how: 'Restore by sifting after changes.', example: 'Root 1 ≤ 3 and 2.', related: 'Complete tree', deep: '<p>The property says nothing about siblings, so a heap is only partially ordered.</p>' },
      { term: 'Complete binary tree', alias: ['complete binary tree', 'shape property', 'array representation', 'implicit tree'], def: 'All levels full except the last, which fills from the left.', purpose: 'Fits an array with no gaps.', how: 'parent ⌊(i−1)/2⌋, children 2i+1, 2i+2.', example: '9 items: height 3.', related: 'Heap property', deep: '<p>With 1-based indexing the formulas are i/2, 2i and 2i+1.</p>' },
      { term: 'Sift-up', alias: ['sift up', 'bubble up', 'percolate up', 'heapify up', 'swim'], def: 'Swap an item with its parent while it is smaller.', purpose: 'Restore order after insert or decrease-key.', how: 'At most height swaps.', example: '0 climbs 3 levels.', related: 'Sift-down', deep: '<p>An optimisation moves the item once by shifting parents down instead of swapping.</p>' },
      { term: 'Sift-down', alias: ['sift down', 'bubble down', 'percolate down', 'heapify', 'sink'], def: 'Swap an item with its smaller child while it is larger.', purpose: 'Restore order after extract or build.', how: 'Two comparisons per level.', example: '5 at the root swaps with 2.', related: 'Build-heap', deep: '<p>Swapping with the smaller child (in a min-heap) is essential; the larger would break the property.</p>' },
      { term: 'Build-heap', alias: ['build heap', 'heapify', 'floyd build', 'bottom-up construction'], def: 'Turn an array into a heap by sifting down every parent from the last to the root.', purpose: 'O(n) construction.', how: 'For i = ⌊n/2⌋ − 1 down to 0: sift-down(i).', example: '739 swaps for 1 000 items.', related: 'Sift-down', deep: '<p>Repeated insertion is O(n log n) in the worst case: reverse-sorted input forces every new item to the root.</p>' },
      { term: 'Priority queue', alias: ['priority queue', 'pq', 'heapq', 'priorityqueue', 'decrease-key'], def: 'An ADT supporting insert and extract-min (or max).', purpose: 'Serve the most urgent item next.', how: 'Usually a binary heap.', example: 'Dijkstra’s frontier.', related: 'Heap property', deep: '<p>Without decrease-key, push a duplicate with the new priority and ignore stale entries when popped (lazy deletion).</p>' },
      { term: 'Top-k with a heap', alias: ['top k', 'k largest', 'bounded heap', 'running median', 'two heaps'], def: 'Keep the k largest items in a min-heap of size k.', purpose: 'Avoid sorting everything.', how: 'If x > root: replace root, sift down.', example: 'Top 5 of 50.', related: 'Priority queue', deep: '<p>A max-heap of the lower half and a min-heap of the upper half maintain a running median.</p>' }
    ],
    G: function () {
      const C = VCS.core, a = [9, 4, 7, 1, 8, 2, 6, 3, 5], b = C.buildHeap(a), ins = C.heapPush(b.h, 0), pop = C.heapPop(b.h);
      const big = C.rand(1000, 100000), B = C.buildHeap(big), I = C.buildByInsert(big), rs = [...Array(1000).keys()].reverse(), Br = C.buildHeap(rs), Ir = C.buildByInsert(rs);
      const st = C.rand(50, 1000), tk = C.topK(st, 5);
      return {
        intro: 'Min-heap, 0-based array. Data [9, 4, 7, 1, 8, 2, 6, 3, 5]; then 1 000 pseudo-random numbers and 0…999 in reverse order.',
        steps: [
          ['Build bottom-up', `<div class="calc">last parent = ⌊9/2⌋ − 1 = 3 · ${b.steps.map(s => `sift-down(${s[0]}) → [${s[1].join(', ')}]`).join('<br>')}<br><span class="hl">${b.swaps} swaps</span>, ${b.cmp} comparisons, heap valid: ${C.isHeap(b.h)}</div>`],
          ['Insert 0', `<div class="calc">append at index 9 · swaps ${ins.swaps.map(s => `(${s[1]}→${s[0]})`).join(' ')} → [${ins.h.join(', ')}] · ${ins.swaps.length} swaps = levels climbed</div>`],
          ['Extract-min', `<div class="calc">remove ${pop.top}; move last item 5 to the root; sift-down swaps ${pop.swaps.map(s => `(${s[0]}↔${s[1]})`).join(' ')} → [${pop.h.join(', ')}]</div>`],
          ['1 000 random numbers', `<div class="calc">bottom-up: ${B.swaps} swaps, ${B.cmp} comparisons · repeated insert: ${I.swaps} swaps, ${I.cmp} comparisons</div>`],
          ['1 000 numbers in reverse order (worst case for inserts)', `<div class="calc">bottom-up: <span class="hl">${Br.swaps}</span> swaps · repeated insert: <span class="hl">${Ir.swaps}</span> swaps (every item climbs to the root)</div>`],
          ['Top 5 of 50 numbers', `<div class="calc">min-heap of size 5, replace the root when a larger item arrives (${tk.ops} heap updates) → [${tk.top.join(', ')}]</div>`]
        ],
        result: `<p>The heap [${b.h.join(', ')}] keeps its minimum at index 0; insert and extract each touch one root-to-leaf path, and bottom-up building beats repeated inserts ${Br.swaps} to ${Ir.swaps} swaps on reverse-sorted input.</p>`,
        interpret: 'Use a heap when you only ever need the current extreme item, not a fully sorted order.',
        tryit: ['In the array [2, 5, 3, 9, 6, 4], what are the children of 5 and the parent of 4?', '<div class="calc">5 is at index 1 → children at 3, 4 = <span class="hl">9 and 6</span>; 4 is at index 5 → parent at 2 = <span class="hl">3</span></div>'],
        verify: { built: b.h, swaps: [b.swaps, b.cmp], ins: [ins.h, ins.swaps.length], pop: [pop.top, pop.h], rand: [B.swaps, I.swaps], rev: [Br.swaps, Ir.swaps], top: tk.top, sortedTop: st.slice().sort((x, y) => y - x).slice(0, 5) }
      };
    },
    H: {
      tables: [
        { title: 'Priority-queue implementations (n items)', head: ['Structure', 'Insert', 'Extract-min', 'Peek', 'Build'], rows: [['Binary heap', 'O(log n)', 'O(log n)', 'O(1)', 'O(n)'], ['Sorted array', 'O(n)', 'O(1) (from the end)', 'O(1)', 'O(n log n)'], ['Unsorted array', 'O(1)', 'O(n)', 'O(n)', 'O(1)'], ['Balanced BST', 'O(log n)', 'O(log n)', 'O(log n) or O(1) cached', 'O(n log n)'], ['Fibonacci heap', 'O(1) amortised', 'O(log n) amortised', 'O(1)', 'O(n)']] },
        { title: 'Heap versus binary search tree', head: ['Property', 'Heap', 'BST'], rows: [['Order', 'Parent ≤ children', 'Left < node < right'], ['Find minimum', 'O(1)', 'O(log n) (balanced)'], ['Search any key', 'O(n)', 'O(log n) (balanced)'], ['Storage', 'Array, no pointers', 'Nodes with pointers']] }
      ],
      choose: { options: ['Binary heap', 'Balanced BST / sorted set', 'Sorted array'], questions: [['Do you only ever need the minimum?', [3, 1, 0], [0, 2, 0], 'Heaps specialise in the extreme.'], ['Do you need to find or delete arbitrary keys quickly?', [0, 3, 0], [1, 0, 0], 'BSTs search.'], ['Is the data built once and then only read?', [0, 0, 3], [1, 1, 0], 'Sort once.'], ['Do you need items in sorted order, iterated?', [0, 3, 1], [1, 0, 0], 'Heaps are not sorted.']] }
    },
    I: {
      adv: [['O(log n) insert and extract', 'Predictable.'], ['O(1) peek', 'Minimum at index 0.'], ['O(n) build', 'From any array.'], ['Compact', 'Array, no pointers.']],
      dis: [['O(n) search', 'Not ordered beyond parent–child.'], ['No sorted iteration', 'Must extract repeatedly.'], ['Decrease-key needs positions', 'Extra index map.']],
      lim: [['Not stable', 'Equal priorities may reorder.'], ['Merging two heaps is O(n)', 'Use leftist or binomial heaps.'], ['Cache use at large n', 'Children far apart; d-ary heaps help.']],
      apps: [['Dijkstra and Prim', ''], ['Schedulers and timers', ''], ['Top-k and running medians', ''], ['Heap sort and k-way merge', '']]
    },
    J: {
      defs: [['Binary heap', `A ${kw('complete')} binary tree in an array with the ${kw('heap property')}.`], ['Sift-down', `Swap with the ${kw('smaller child')} until in order.`], ['Priority queue', `ADT with ${kw('insert and extract-min')}.`]],
      two: [['Why can a binary heap be stored in an array without pointers?', '<p>It is complete, so index formulas locate parents and children.</p>'], ['Why is a heap not suitable for searching?', '<p>Only parent–child order holds; a key could be in any subtree.</p>'], ['Why does sift-down swap with the smaller child in a min-heap?', '<p>Otherwise the new parent would exceed its other child.</p>']],
      five: [['Trace inserting 0 into the heap [1, 3, 2, 4, 8, 7, 6, 9, 5].', '<p>Append at index 9; parent 4 (value 8) → swap; parent 1 (value 3) → swap; parent 0 (value 1) → swap. Result [0, 1, 2, 4, 3, 7, 6, 9, 5, 8].</p>'], ['Explain why bottom-up heap construction is O(n).', '<p>About n/2^(h+1) nodes sit at height h and sift at most h levels; Σ h·n/2^(h+1) ≤ n.</p>']],
      ten: [['Describe the binary heap: its properties, array layout, insert, extract-min and build-heap with complexities, and its use as a priority queue in graph algorithms.', '']],
      numerical: [['A heap has 1 000 000 items. Maximum swaps for an insert?', '<div class="calc">height ⌊log₂ 10⁶⌋ = <span class="hl">19</span></div>'], ['0-based index 13: parent and children?', '<div class="calc">parent ⌊12/2⌋ = <span class="hl">6</span>; children 27 and 28</div>'], ['Top 100 of 10⁷ numbers with a size-100 heap: approximate heap operations in the worst case?', '<div class="calc">10⁷ × log₂ 100 ≈ <span class="hl">6.6 × 10⁷</span> comparisons, vs 10⁷ × log₂ 10⁷ ≈ 2.3 × 10⁸ for a full sort</div>']],
      marks: '<ul class="mb-0"><li>Properties and layout: 2.</li><li>Operations with traces: 4.</li><li>Build-heap analysis: 2.</li><li>Applications: 2.</li></ul>',
      keywords: ['priority queue', 'binary heap', 'heap property', 'complete binary tree', 'array', 'parent', 'children', 'sift-up', 'sift-down', 'extract-min', 'build-heap', 'O(log n)', 'O(n)', 'top-k', 'decrease-key']
    },
    K: [
      { t: 'mcq', q: 'In a 0-based array heap, where are the children of index 4?', o: ['9 and 10', '8 and 9', '5 and 6', '2 and 3'], a: 0, why: '2i + 1 and 2i + 2.', no: [null, '1-based formulas.', 'Siblings.', 'Not children.'] },
      { t: 'tf', q: 'True or false: a min-heap’s array is sorted in increasing order.', a: false, why: 'Only parent ≤ child holds.' },
      { t: 'num', q: 'What is the maximum number of swaps when inserting into a heap of 31 items (making 32)?', a: 5, tol: 0.001, why: 'Height of a 32-node complete tree is ⌊log₂ 32⌋ = 5.' },
      { t: 'fill', q: 'After removing the root, the last element is moved to the root and then sifted ____.', a: ['down'], why: 'It may be larger than its children.' },
      { t: 'mcq', q: 'What is the time to build a heap from n items bottom-up?', o: ['O(n)', 'O(n log n)', 'O(log n)', 'O(n²)'], a: 0, why: 'Most nodes are near the leaves.', no: [null, 'Repeated insert bound.', 'One operation.', 'Too slow.'] },
      { t: 'order', q: 'Order the steps of extract-min.', o: ['Save the root value', 'Move the last element to the root', 'Shrink the heap by one', 'Sift the new root down', 'Return the saved value'], why: 'Standard procedure.' },
      { t: 'scn', q: 'You need the 10 largest values from a stream of a billion numbers using little memory. What do you keep?', o: ['A min-heap of size 10', 'A max-heap of all values', 'A sorted array of all values', 'A stack of size 10'], a: 0, why: 'Its root is the smallest of the current top 10.', no: [null, 'Too much memory.', 'Too much memory.', 'No order.'] },
      { t: 'match', q: 'Match the operation to its cost in a binary heap.', o: [['Peek at the minimum', 'O(1)'], ['Insert', 'O(log n)'], ['Search for an arbitrary key', 'O(n)'], ['Build from n items', 'O(n) (bottom-up)']], why: 'Costs.' },
      { t: 'tf', q: 'True or false: Python’s heapq is a min-heap.', a: true, why: 'heapq.heappop returns the smallest item.' },
      { t: 'mcq', q: 'Dijkstra’s algorithm with a binary heap runs in…', o: ['O((V + E) log V)', 'O(V²) always', 'O(E) always', 'O(V log E²)'], a: 0, why: 'Each edge may push or decrease a key.', no: [null, 'Array version.', 'Too optimistic.', 'Not standard.'] }
    ],
    L: { scenario: 'Explain how a priority queue gives you the most urgent job quickly.', model: '<p>“Behind it is a binary heap: a complete binary tree stored in an array, where every parent is no larger than its children, so the smallest item is always at index 0. The node at index i has children at 2i + 1 and 2i + 2, so no pointers are needed. To add a job I append it and swap it with its parent while it is smaller; inserting 0 into a 9-item heap climbs 3 levels. To take the most urgent job I remove the root, move the last item into its place and swap it with its smaller child until it settles. Both operations walk one path, so they take O(log n), about 20 steps for a million jobs. Building a heap from an existing array is cheaper still: sifting every parent down from the last one is O(n). On 1 000 reverse-sorted numbers that took 992 swaps, against 7 987 for inserting them one by one. A heap is not sorted and cannot search for a key, so if I need those I use a balanced search tree.”</p>', checklist: ['Heap property', 'Array layout', 'Insert / sift-up', 'Extract / sift-down', 'O(log n)', 'O(n) build', 'Limits'] },
    M: {
      myths: [['A heap is a sorted array.', 'Only parent–child order holds.', ''], ['Building a heap is O(n log n).', 'Bottom-up construction is O(n).', ''], ['A heap is a binary search tree.', 'Different order rule; no search.', ''], ['Heaps need pointers.', 'The array layout is implicit.', ''], ['Priority queues are FIFO.', 'Equal priorities are not guaranteed FIFO.', '']],
      sheet: { def: 'Complete binary tree in an array with parent ≤ children.', flow: 'insert: append → sift-up · extract: root out, last in → sift-down · build: sift-down from ⌊n/2⌋−1', points: ['parent ⌊(i−1)/2⌋, children 2i+1, 2i+2.', 'Insert/extract O(log n); peek O(1).', 'Build-heap O(n).', 'Top-k: min-heap of size k.', 'Search is O(n).', 'Dijkstra, Prim, schedulers.'], keywords: ['heap property', 'sift-up', 'sift-down', 'build-heap', 'priority queue'] }
    }
  });
})();
