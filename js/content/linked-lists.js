/* VisualCS content — linked lists: nodes and pointers, singly, doubly and circular lists, insertion and deletion by pointer surgery, traversal cost versus arrays, in-place reversal, fast/slow pointers (middle, Floyd's cycle detection), sentinels and real uses (sections A–M). Simulation: js/viz/linked-lists.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('linked-lists', {
    tagline: 'A <b>linked list</b> stores each item in its own <b>node</b> with a pointer to the next one, so the items can sit anywhere in memory. Inserting 7 after the second node of 3 → 8 → 5 → 1 → 9 rewrites just <b>2 pointers</b>, where an array would shift every later element. The cost moves to <b>access</b>: reaching the middle of a list takes about n/2 hops, against one step for an array index. Reversing the list in place takes one pass with three pointers. Two pointers moving at different speeds find the middle node, and <b>Floyd’s algorithm</b> finds a cycle: in 1 → … → 8 → 3 they meet after 6 steps, and the cycle starts at node 3 and has length 6.',
    A: {
      what: '<p>A <b>linked list</b> is a sequence of <b>nodes</b>. Each node holds a value and a <b>pointer</b> (reference) to the next node. The list itself only remembers the <b>head</b>, and often the <b>tail</b>. The last node points to <b>null</b>.</p><p>In a <b>doubly linked list</b> each node also points to the previous node, so you can walk backwards and delete a node you already hold in O(1). In a <b>circular list</b> the last node points back to the first.</p><p>Because nodes are separate allocations, inserting or deleting at a known position only rewrites a couple of pointers. Nothing shifts. But there is no index arithmetic: to reach position k you must follow k pointers. Each node also carries pointer overhead, and scattered nodes use the CPU cache poorly.</p>',
      why: 'Linked lists are the simplest dynamic structure, and they are the building block of stacks, queues, hash-table chains, LRU caches, free lists in memory allocators and adjacency lists in graphs. Pointer surgery on lists is also the core skill behind trees and graphs.',
      problem: 'Store a sequence that grows and shrinks often, with cheap insertion and deletion at known positions, without moving existing elements.',
      where: 'Hash-table buckets (separate chaining), LRU caches (doubly linked list plus hash map), operating-system run queues and free lists, undo histories, adjacency lists, the Linux kernel’s intrusive <code>list_head</code>, and functional languages’ immutable lists.',
      happens: 'Start at the head → follow next pointers to the position → for insertion, point the new node at the successor, then point the predecessor at the new node → for deletion, point the predecessor past the node → update head or tail when the ends change.',
      model: '<b>A scavenger hunt:</b> each clue tells you where the next clue is hidden. Adding a clue means changing one clue to point to the new hiding place, and writing the old destination into the new clue. Nobody moves the other clues. But to find the tenth clue you must visit the first nine.',
      outcomes: ['Describe nodes, head, tail and null pointers in singly, doubly and circular lists.', 'Insert and delete by rewriting pointers in the right order.', 'Compare linked lists and arrays for access, insertion, deletion and memory.', 'Reverse a singly linked list in place in one pass.', 'Use fast and slow pointers to find the middle and detect cycles.', 'Choose a list, an array or a dynamic array for a workload.']
    },
    B: {
      title: 'The playlist that stuttered',
      story: 'A music app kept its queue in an array. Every time someone dragged a song to the top of a 5 000-song queue, the app shifted 5 000 entries and the interface stuttered. The team switched to a doubly linked list with a hash map from song id to node: moving a song became “unlink here, link there”, a handful of pointer writes. Later they noticed that showing “song 2 500” now walked 2 500 nodes, so they kept the array for the visible page and the list for reordering.',
      life: [['🔎', 'Scavenger-hunt clues', 'Each node points to the next.'], ['🚂', 'Train carriages', 'Couple or uncouple anywhere.'], ['🔙', 'Browser back and forward', 'Doubly linked history.'], ['🔁', 'Players taking turns round a table', 'Circular list.'], ['🎶', 'Reordering a playlist', 'Unlink and relink.']],
      tech: [['Java LinkedList / C++ std::list', 'Doubly linked lists in standard libraries', ''], ['LinkedHashMap / LRU caches', 'Hash map + doubly linked list', ''], ['Linux kernel list_head', 'Intrusive circular doubly linked lists', ''], ['Memory allocators', 'Free lists of blocks', '']],
      map: [['Clue', 'Node', ''], ['“Next clue is under the bench”', 'next pointer', ''], ['First clue', 'Head', ''], ['“The end”', 'null', '']],
      reality: 'On modern CPUs, scattered nodes cause cache misses, so a dynamic array often beats a list even for middle insertions on small or medium sizes. Measure before choosing.'
    },
    C: {
      intro: 'Nodes, pointers and the order of pointer writes.',
      math: `<div class="formula">insert X after P: X.next ← P.next; P.next ← X · delete after P: P.next ← P.next.next · both O(1) once P is known</div>
        <div class="formula">access k-th: k hops (O(n)) · array: O(1) · insert at front: list O(1), array O(n) shifts · append: O(1) with a tail pointer</div>
        <div class="formula">Floyd: slow 1 step, fast 2 steps; they meet inside the cycle; restart one at head, step both by 1 → meet at the cycle start</div>`,
      diagram: {
        w: 1100, h: 210, title: 'Inserting into a singly linked list', desc: 'The new node points to the successor first, then the predecessor points to the new node.',
        nodes: [['h', 10, 80, 100, 50, 'head', 'pointer', 'slate'], ['a', 160, 80, 130, 50, '3', 'next →', 'blue'], ['b', 340, 80, 130, 50, '8', 'next →', 'blue'], ['x', 430, 10, 130, 50, '7 (new)', '① next → 5', 'green'], ['c', 560, 80, 130, 50, '5', 'next →', 'blue'], ['d', 740, 80, 130, 50, '1', 'next →', 'blue'], ['n', 930, 80, 150, 50, '9 → null', 'tail', 'purple']],
        edges: [['h', 'a', ''], ['a', 'b', ''], ['b', 'x', '② 8.next → 7'], ['x', 'c', ''], ['c', 'd', ''], ['d', 'n', '']]
      },
      legend: [['blue', 'Existing nodes'], ['green', 'New node'], ['purple', 'Tail'], ['slate', 'Head pointer']]
    },
    D: {
      intro: 'Start with 3 → 8 → 5 → 1 → 9 stored at scattered memory slots. Insert 7 after position 1 and watch the two pointer writes. Delete a node by pointing its predecessor past it. Compare the work of the same operations on an array. Reverse the list with prev / cur / next, one node per step. Finally, run fast and slow pointers on a list whose tail loops back, and watch them meet. The slider sets where the tail’s pointer loops back to.',
      whatif: 'Do the two insertion writes in the opposite order: point 8 at 7 first. What happens to 5, 1 and 9?',
      reality: 'Most production code uses a library list or, more often, a dynamic array; hand-written pointer surgery appears in kernels, allocators and interview questions.'
    },
    E: [
      ['Layout', 'Nodes and next pointers.', 'Dynamic sequence.', '3 → 8 → 5 → 1 → 9', 'Values', 'Nodes', 'Insert.'],
      ['Insert', 'New.next, then pred.next.', 'O(1) at a known spot.', '2 writes, 1 hop to reach 8', 'Position', 'Longer list', 'Delete.'],
      ['Delete', 'pred.next = node.next.', 'Unlink.', 'delete 5: 1 write', 'Position', 'Shorter list', 'Compare.'],
      ['List vs array', 'Hops vs shifts.', 'Choose a structure.', 'front insert: 0 elements moved vs 5 shifted', 'Workload', 'Choice', 'Reverse.'],
      ['Reverse', 'prev / cur / next.', 'In place, one pass.', '9 → 1 → 5 → 8 → 3', 'List', 'Reversed list', 'Cycles.'],
      ['Fast & slow', 'Floyd’s tortoise and hare.', 'Middle and cycles.', 'meet after 6, start 3, length 6', 'List', 'Cycle facts', 'Use.']
    ],
    F: [
      { term: 'Node', alias: ['node', 'link', 'element', 'cell'], def: 'A record holding a value and one or more pointers to other nodes.', purpose: 'Unit of a linked structure.', how: '{ value, next } or { value, prev, next }.', example: '{ 8, next → 5 }', related: 'Head', deep: '<p>Intrusive lists embed the pointers inside the data object itself, avoiding a separate allocation.</p>' },
      { term: 'Head and tail', alias: ['head', 'tail', 'null', 'nil', 'sentinel', 'dummy node'], def: 'Pointers to the first and last nodes; the last node’s next is null.', purpose: 'Entry points and O(1) append.', how: 'Update when the ends change.', example: 'head → 3, tail → 9.', related: 'Sentinel', deep: '<p>A sentinel (dummy) head node removes the special case of inserting or deleting at the front.</p>' },
      { term: 'Doubly linked list', alias: ['doubly linked list', 'prev pointer', 'bidirectional', 'deque'], def: 'Each node also points to its predecessor.', purpose: 'Walk backwards; O(1) delete of a known node.', how: 'Four pointer writes per insert.', example: 'LRU cache order.', related: 'Circular list', deep: '<p>XOR linked lists store prev ⊕ next in one field to save memory, at the cost of clarity.</p>' },
      { term: 'Circular list', alias: ['circular linked list', 'ring', 'round robin'], def: 'The last node points back to the first.', purpose: 'Round-robin cycling.', how: 'Stop when you return to the start.', example: 'Players in turn order.', related: 'Doubly linked list', deep: '<p>Keeping only a tail pointer gives O(1) access to both ends: head = tail.next.</p>' },
      { term: 'Pointer surgery', alias: ['insertion', 'deletion', 'splice', 'unlink', 'relink'], def: 'Changing next/prev pointers to insert, delete or move nodes.', purpose: 'O(1) structural change.', how: 'Write the new node’s pointers before redirecting old ones.', example: '7.next ← 5; 8.next ← 7.', related: 'Node', deep: '<p>Wrong order loses the rest of the list; in C or C++ a forgotten free leaks memory.</p>' },
      { term: 'In-place reversal', alias: ['reverse', 'reversal', 'prev cur next'], def: 'Reverse a list by flipping each next pointer while walking it.', purpose: 'O(n) time, O(1) extra memory.', how: 'Save next, point cur at prev, advance both.', example: '3→8→5 becomes 5→8→3.', related: 'Pointer surgery', deep: '<p>A recursive version is shorter but uses O(n) stack.</p>' },
      { term: 'Floyd’s cycle detection', alias: ['floyd', 'tortoise and hare', 'fast and slow pointers', 'cycle detection', 'two pointers'], def: 'A slow pointer and a fast pointer (two steps) meet if and only if the list has a cycle.', purpose: 'Detect loops in O(1) memory.', how: 'After meeting, restart one at the head; they meet again at the cycle start.', example: 'Meet after 6 steps, start 3.', related: 'In-place reversal', deep: '<p>The same idea finds the middle node: when fast reaches the end, slow is halfway.</p>' }
    ],
    G: function () {
      const C = VCS.core, L = C.list([3, 8, 5, 1, 9]), ins = C.insertAt(L, 1, 7), del = C.deleteAt(L, 2), rev = C.reverse(L);
      const cyc = C.list([1, 2, 3, 4, 5, 6, 7, 8]); cyc.mem[7].next = 2; const fl = C.floyd(cyc), cs = C.costs(5);
      return {
        intro: 'List 3 → 8 → 5 → 1 → 9 (positions 0–4). A second list 1 → 2 → … → 8 whose last node points back to node 3.',
        steps: [
          ['Insert 7 after position 1', `<div class="calc">walk 1 hop to node 8 · 7.next ← 8.next (= 5) · 8.next ← 7 → ${C.walk(ins.L).join(' → ')} · <span class="hl">${ins.writes} pointer writes</span></div>`],
          ['Delete position 2 (value 5)', `<div class="calc">walk to node 8 (position 1) · 8.next ← 5.next (= 1) → ${C.walk(del.L).join(' → ')} · ${del.writes} write</div>`],
          ['Same operations on an array of 5', `<div class="calc">insert at front: array shifts ${cs.arr.front}, list 0 · access position 2: array 1 step, list 2 hops</div>`],
          ['Reverse in place', `<div class="calc">${rev.trace.map(r => `cur ${r.cur}: next ← ${r.prev === null ? 'null' : r.prev}`).join(' · ')} → <span class="hl">${C.walk(rev.L).join(' → ')}</span></div>`],
          ['Middle with fast and slow', `<div class="calc">fast moves 2, slow moves 1; when fast reaches the end, slow is at <span class="hl">${C.middle(L)}</span></div>`],
          ['Floyd on the looping list', `<div class="calc">(slow, fast) per step: ${fl.path.map(p => `(${p[0]}, ${p[1]})`).join(' ')} → meet at ${fl.meet} after ${fl.steps} steps · restart from head: cycle starts at <span class="hl">${fl.start}</span> (${fl.mu} nodes before it), length ${fl.lam}</div>`]
        ],
        result: `<p>Insertion and deletion at a known node cost ${ins.writes} and ${del.writes} pointer writes; reversal and cycle detection need only O(1) extra memory. Access by position costs hops, not one step.</p>`,
        interpret: 'Choose a linked list when you insert and delete at places you already hold; choose an array when you index or scan.',
        tryit: ['In a singly linked list you hold a pointer to node X (not the tail) but not its predecessor. How can you delete X in O(1)?', '<div class="calc">copy X.next’s value into X, then X.next ← X.next.next — you delete the <span class="hl">successor</span> instead</div>'],
        verify: { ins: C.walk(ins.L), del: C.walk(del.L), rev: C.walk(rev.L), mid: C.middle(L), floyd: [fl.meet, fl.steps, fl.start, fl.mu, fl.lam] }
      };
    },
    H: {
      tables: [
        { title: 'Linked list versus array (n elements)', head: ['Operation', 'Singly linked list', 'Dynamic array'], rows: [['Access k-th', 'O(k)', 'O(1)'], ['Insert / delete at front', 'O(1)', 'O(n)'], ['Insert / delete at a held node', 'O(1)', 'O(n) shifts'], ['Append', 'O(1) with tail', 'O(1) amortised'], ['Search', 'O(n)', 'O(n), or O(log n) if sorted'], ['Memory per item', 'value + pointer(s)', 'value (+ spare capacity)'], ['Cache behaviour', 'Poor (scattered)', 'Excellent (contiguous)']] },
        { title: 'List variants', head: ['Variant', 'Extra', 'Good for'], rows: [['Singly', 'next', 'Stacks, chains'], ['Doubly', 'prev + next', 'LRU, deques, O(1) delete'], ['Circular', 'tail → head', 'Round robin'], ['With sentinel', 'dummy head', 'Fewer edge cases']] }
      ],
      choose: { options: ['Dynamic array', 'Singly linked list', 'Doubly linked list'], questions: [['Do you mostly read items by index?', [3, 0, 0], [0, 1, 1], 'Arrays index in O(1).'], ['Must you remove an item you already hold, in O(1)?', [0, 0, 3], [1, 1, 0], 'Doubly linked lists can unlink a held node.'], ['Is it a stack (push and pop at one end only)?', [2, 2, 0], [0, 0, 1], 'Both work; arrays are usually faster.'], ['Do you splice whole sequences together often?', [0, 2, 3], [1, 0, 0], 'Lists splice in O(1).']] }
    },
    I: {
      adv: [['O(1) insert and delete at held nodes', 'No shifting.'], ['Grows one node at a time', 'No reallocation.'], ['Splicing', 'Join lists in O(1).'], ['Stable references', 'Nodes do not move.']],
      dis: [['O(n) access by index', 'Must walk.'], ['Pointer overhead', '8–16 bytes per node on 64-bit.'], ['Cache misses', 'Nodes are scattered.']],
      lim: [['No binary search', 'No random access.'], ['Easy to corrupt', 'Wrong write order loses nodes.'], ['Small data', 'Arrays usually win.']],
      apps: [['Hash-table chaining', ''], ['LRU caches', ''], ['Allocator free lists', ''], ['Graph adjacency lists', '']]
    },
    J: {
      defs: [['Linked list', `A sequence of ${kw('nodes')} joined by ${kw('pointers')}.`], ['Doubly linked list', `Nodes point to both ${kw('next and previous')}.`], ['Floyd’s algorithm', `Detects a cycle with a ${kw('slow and a fast pointer')}.`]],
      two: [['Why is insertion at a known node O(1) in a list but O(n) in an array?', '<p>The list rewrites two pointers; the array shifts every later element.</p>'], ['Why can a singly linked list not delete a node in O(1) given only that node?', '<p>It needs the predecessor to redirect its next pointer (unless the successor-copy trick is used).</p>'], ['What does a sentinel node simplify?', '<p>Insertion and deletion at the head need no special case.</p>']],
      five: [['Write the steps to reverse a singly linked list in place.', '<p>prev = null, cur = head; while cur: next = cur.next; cur.next = prev; prev = cur; cur = next; head = prev. O(n) time, O(1) space.</p>'], ['Explain Floyd’s cycle detection and how it finds the cycle start.', '<p>Slow moves 1, fast 2; they meet inside the cycle. If μ nodes precede the cycle, the meeting point is μ steps (mod λ) before the start, so restarting one pointer at the head and moving both by 1 meets at the start.</p>']],
      ten: [['Compare linked lists and arrays for common operations and memory, implement insertion, deletion and reversal, and explain fast/slow pointer techniques with an example.', '']],
      numerical: [['A singly list has 1 000 nodes and no tail pointer. How many hops to append?', '<div class="calc"><span class="hl">999</span> (walk to the last node)</div>'], ['64-bit pointers, 4-byte ints: bytes per doubly linked node (no padding)?', '<div class="calc">4 + 8 + 8 = <span class="hl">20</span> (24 with alignment)</div>'], ['List of 10 nodes; while fast and fast.next exist, fast moves 2 and slow moves 1. How many steps, and where does slow stop?', '<div class="calc">fast: 1 → 3 → 5 → 7 → 9 → null = <span class="hl">5 steps</span>; slow stops at node 6 (the second of the two middle nodes)</div>']],
      marks: '<ul class="mb-0"><li>Structure and variants: 2.</li><li>Operations with pointer order: 4.</li><li>Complexity versus arrays: 2.</li><li>Fast/slow pointers: 2.</li></ul>',
      keywords: ['node', 'pointer', 'head', 'tail', 'null', 'singly', 'doubly', 'circular', 'sentinel', 'insert', 'delete', 'reverse', 'fast and slow pointers', 'Floyd', 'O(1)', 'O(n)']
    },
    K: [
      { t: 'mcq', q: 'What is the time to access the k-th element of a singly linked list?', o: ['O(k)', 'O(1)', 'O(log k)', 'O(k²)'], a: 0, why: 'Follow k pointers.', no: [null, 'That is an array.', 'No index structure.', 'Too slow.'] },
      { t: 'tf', q: 'True or false: inserting at the front of a singly linked list is O(1).', a: true, why: 'New node points to the old head; head moves.' },
      { t: 'order', q: 'Order the steps to insert node X after node P.', o: ['Create X with its value', 'Set X.next to P.next', 'Set P.next to X'], why: 'Link the new node before redirecting P.' },
      { t: 'fill', q: 'In a doubly linked list each node stores next and ____ pointers.', a: ['prev', 'previous'], why: 'Two directions.' },
      { t: 'mcq', q: 'Reverse 4 → 7 → 2 in place. What is the result?', o: ['2 → 7 → 4', '4 → 2 → 7', '7 → 4 → 2', '2 → 4 → 7'], a: 0, why: 'Order flips.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'num', q: 'A list has 3 nodes before a cycle of 5 nodes. How many nodes are in the list?', a: 8, tol: 0.001, why: 'μ + λ = 3 + 5.' },
      { t: 'tf', q: 'True or false: if the fast pointer reaches null, the list has no cycle.', a: true, why: 'A cycle never ends.' },
      { t: 'match', q: 'Match the structure to its typical use.', o: [['Doubly linked list + hash map', 'LRU cache'], ['Circular list', 'Round-robin scheduling'], ['Singly linked list', 'Hash-table chain'], ['Dynamic array', 'Random access by index']], why: 'Uses.' },
      { t: 'scn', q: 'Code sets P.next = X and then X.next = P.next while inserting. What goes wrong?', o: ['X points to itself and the rest of the list is lost', 'Nothing', 'The list doubles', 'Only the head changes'], a: 0, why: 'P.next is already X.', no: [null, 'Order matters.', 'No.', 'No.'] },
      { t: 'mcq', q: 'Why are linked lists often slower than arrays in practice even for O(1) operations?', o: ['Scattered nodes cause cache misses', 'Pointers are slow to compare', 'They use recursion', 'They need sorting'], a: 0, why: 'Memory locality.', no: [null, 'No.', 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain linked lists to someone who knows arrays.', model: '<p>“An array keeps items side by side, so item k is one calculation away, but inserting near the front shifts everything after it. A linked list keeps each item in its own node with a pointer to the next one, and remembers only the head. To insert 7 after 8 in 3 → 8 → 5 → 1 → 9, I set 7’s next to 5 and then 8’s next to 7: two writes, nothing moves. Deleting 5 is one write: 8’s next skips to 1. The price is access: to reach position k I follow k pointers, and the nodes are scattered, so caches help less. A doubly linked list adds a prev pointer so I can unlink a node I already hold, which is how LRU caches work. Two pointer tricks matter: reversing in place with prev, cur and next, and fast and slow pointers. When fast reaches the end, slow is in the middle, and if there is a loop they must meet. On a list whose tail loops back to node 3 they meet after 6 steps, and restarting one pointer from the head finds the start of the loop.”</p>', checklist: ['Nodes and head', 'Insert in the right order', 'Delete', 'Array comparison', 'Doubly linked use', 'Reversal', 'Fast/slow pointers'] },
    M: {
      myths: [['Linked lists are always faster for insertion.', 'Only at a held node; finding the spot is O(n), and caches favour arrays.', ''], ['A linked list needs a tail pointer to work.', 'It is optional; it makes append O(1).', ''], ['Recursion is the best way to reverse a list.', 'It uses O(n) stack; the iterative version uses O(1).', ''], ['Detecting a cycle needs a set of visited nodes.', 'Floyd needs O(1) memory.', ''], ['Doubly linked lists are always better.', 'They cost an extra pointer per node and more writes.', '']],
      sheet: { def: 'Nodes joined by pointers; the list holds the head (and tail).', flow: 'walk to position → set new.next → set pred.next / pred.next = node.next', points: ['Access O(n); insert/delete at held node O(1).', 'Write new node’s pointer first.', 'Doubly: O(1) unlink of a held node.', 'Reverse: prev/cur/next, O(1) space.', 'Fast/slow: middle and cycles.', 'Arrays win on cache and indexing.'], keywords: ['node', 'head', 'doubly', 'reverse', 'Floyd'] }
    }
  });
})();
