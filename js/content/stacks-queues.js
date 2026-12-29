/* VisualCS content — stacks, queues and deques: LIFO and FIFO operations, bracket matching, the call stack, infix to postfix with the shunting-yard algorithm and postfix evaluation, monotonic stacks (next greater element), circular-buffer queues, deques and the sliding-window maximum (sections A–M). Simulation: js/viz/stacks-queues.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('stacks-queues', {
    tagline: 'A <b>stack</b> is last in, first out (LIFO). A <b>queue</b> is first in, first out (FIFO). A <b>deque</b> lets you add and remove at both ends. All their operations take O(1). A stack checks that brackets such as <code>{[()()]}</code> balance. It turns <code>3 + 4 × 2 / (1 − 5) ^ 2 ^ 3</code> into postfix, <code>3 4 2 × 1 5 − 2 3 ^ ^ / +</code>, and evaluates it to 3.000122. A <b>monotonic stack</b> finds the next greater element for every item in one pass, with at most one push and one pop per item. A queue in a <b>circular buffer</b> reuses its slots by wrapping its head and tail around. A deque finds the maximum of every window of 3 in 10 numbers with 17 deque operations, where rescanning each window takes 24 comparisons.',
    A: {
      what: '<p>A <b>stack</b> supports <b>push</b> (add on top), <b>pop</b> (remove the top) and <b>peek</b>. The last item pushed is the first popped. A <b>queue</b> supports <b>enqueue</b> (add at the back) and <b>dequeue</b> (remove from the front), so items leave in arrival order. A <b>deque</b> (double-ended queue) allows both at either end.</p><p>Each of these is an <b>abstract data type</b>: a set of operations with a promised behaviour. A dynamic array or a linked list can implement any of them with O(1) operations. Queues are often built as a <b>circular buffer</b>: a fixed array whose head and tail indices wrap around modulo its capacity.</p><p>Stacks appear whenever work must be resumed in reverse order: nested brackets, function calls, undo, and depth-first search. Queues appear whenever work must be served in arrival order: printing, network packets, breadth-first search and task schedulers.</p>',
      why: 'Choosing the right order of processing is half of many algorithms. Expression parsing, recursion, backtracking, BFS, schedulers and buffers between fast and slow components all rest on stacks and queues. The monotonic stack and the deque window are the standard O(n) answers to many “nearest” and “range” problems.',
      problem: 'Process items in last-in-first-out or first-in-first-out order with O(1) work per operation, and use that order to solve parsing and range problems in linear time.',
      where: 'Programming-language call stacks, compilers and calculators (shunting-yard), browser history and undo, DFS and BFS, operating-system run queues, message queues, keyboard and network buffers (ring buffers), and Python’s collections.deque.',
      happens: 'Choose the order (LIFO or FIFO) → push or enqueue as items arrive → pop or dequeue as they are processed → for a ring buffer, advance head and tail modulo the capacity → for monotonic structures, pop items that can never be an answer before pushing.',
      model: '<b>Plates and a ticket line:</b> you take the top plate from a stack of plates, the last one put there (LIFO). At a ticket counter the first person in line is served first (FIFO). A deque is a line where people may join or leave at either end.',
      outcomes: ['Define stack, queue and deque operations and their O(1) costs.', 'Check balanced brackets with a stack.', 'Convert infix to postfix with the shunting-yard algorithm and evaluate postfix.', 'Explain the call stack and why deep recursion overflows it.', 'Implement a queue as a circular buffer with wrapping indices.', 'Use a monotonic stack and a deque for next-greater-element and sliding-window maximum.']
    },
    B: {
      title: 'The calculator that ignored precedence',
      story: 'A spreadsheet plug-in evaluated formulas left to right, so “2 + 3 × 4” gave 20 instead of 14. The fix was Dijkstra’s shunting-yard algorithm: numbers go straight to the output, operators wait on a stack until a lower-precedence operator or a closing bracket arrives, and the result is postfix notation that a second stack evaluates in one pass. The same team later replaced an O(n·k) loop that recomputed the highest price in every 30-minute window with a deque that keeps only candidates that can still become the maximum, and the dashboard stopped lagging.',
      life: [['🍽️', 'Stack of plates', 'LIFO.'], ['🎟️', 'Ticket line', 'FIFO.'], ['↩️', 'Undo in an editor', 'Stack of edits.'], ['🖨️', 'Print queue', 'Jobs in arrival order.'], ['🎠', 'Carousel with fixed seats', 'Circular buffer.']],
      tech: [['Call stack', 'Frames for each active function', ''], ['collections.deque / ArrayDeque', 'O(1) at both ends', ''], ['Ring buffers', 'Audio, network and logging buffers', ''], ['Message queues', 'Kafka, RabbitMQ, SQS (FIFO per partition or queue)', '']],
      map: [['Top plate', 'Top of stack', ''], ['Front of the line', 'Queue head', ''], ['Joining the line', 'Enqueue', ''], ['Fixed carousel seats', 'Ring-buffer slots', '']],
      reality: 'Real message queues add durability, acknowledgements and redelivery; ordering is usually guaranteed only within one queue or partition.'
    },
    C: {
      intro: 'Two orders, a few classic algorithms.',
      math: `<div class="formula">stack: push, pop, peek — O(1) · queue: enqueue, dequeue — O(1) · deque: push/pop at front and back — O(1)</div>
        <div class="formula">ring buffer (capacity c): tail = (head + size) mod c · dequeue: head ← (head + 1) mod c · full when size = c</div>
        <div class="formula">shunting-yard: pop operators of higher precedence (or equal and left-associative) before pushing · ^ is right-associative</div>
        <div class="formula">monotonic stack / deque: each index pushed once and popped at most once ⇒ O(n) total</div>`,
      diagram: {
        w: 1100, h: 210, title: 'Stack, queue and deque', desc: 'Where items enter and leave each structure.',
        nodes: [['s', 20, 40, 240, 130, 'Stack', 'push / pop at the top', 'blue'], ['q', 330, 40, 360, 130, 'Queue', 'enqueue at back · dequeue at front', 'green'], ['d', 760, 40, 320, 130, 'Deque', 'both ends', 'purple']],
        edges: []
      },
      legend: [['blue', 'LIFO'], ['green', 'FIFO'], ['purple', 'Double-ended']]
    },
    D: {
      intro: 'Check a bracket string with a stack and see where a mismatch is caught. Convert an infix expression to postfix with the shunting-yard algorithm, token by token, then evaluate it with a second stack. Find the next greater element for each number with a monotonic stack. Run enqueues and dequeues on a 4-slot circular buffer and watch head and tail wrap around. Finally, compute the maximum of every window with a deque. The slider sets the window size.',
      whatif: 'Treat ^ as left-associative. What does 2 ^ 3 ^ 2 evaluate to, and why do most languages make it right-associative?',
      reality: 'Production parsers use precedence climbing or Pratt parsing, which are the shunting-yard idea in recursive form.'
    },
    E: [
      ['Brackets', 'Push openers, match closers.', 'Validate nesting.', '{[()()]} balanced · ([)] fails at 2', 'String', 'OK / error position', 'Parse.'],
      ['Shunting-yard', 'Operators wait on a stack.', 'Respect precedence.', '3 4 2 * 1 5 - 2 3 ^ ^ / +', 'Infix', 'Postfix', 'Evaluate.'],
      ['Evaluate postfix', 'Push numbers, apply operators.', 'One pass.', '= 3.000122', 'Postfix', 'Value', 'Monotonic.'],
      ['Monotonic stack', 'Pop smaller, then push.', 'Next greater element.', '[4,1,6,3,2,8,5] → [6,6,8,8,8,−1,−1]', 'Array', 'Answers', 'Queue.'],
      ['Circular buffer', 'Wrap indices mod capacity.', 'Fixed-size FIFO.', 'cap 4: tail wraps to slot 0', 'Ops', 'Buffer state', 'Deque.'],
      ['Window maximum', 'Deque of decreasing values.', 'Range answers in O(n).', 'k = 3: 17 deque ops vs 24 comparisons', 'Array, k', 'Maxima', 'Use.']
    ],
    F: [
      { term: 'Stack', alias: ['stack', 'lifo', 'push', 'pop', 'peek', 'top'], def: 'A collection where the last item added is the first removed.', purpose: 'Reverse-order processing.', how: 'Array with a top index, or a linked list.', example: 'Undo history.', related: 'Call stack', deep: '<p>Popping an empty stack is an underflow; pushing beyond a fixed capacity is an overflow.</p>' },
      { term: 'Queue', alias: ['queue', 'fifo', 'enqueue', 'dequeue'], def: 'A collection where items leave in arrival order.', purpose: 'Fair, ordered processing.', how: 'Circular buffer or linked list with head and tail.', example: 'Print jobs.', related: 'Circular buffer', deep: '<p>Implementing a queue with a plain array and shifting on dequeue is O(n) per operation; wrap the indices instead.</p>' },
      { term: 'Deque', alias: ['deque', 'double-ended queue', 'arraydeque'], def: 'A queue that supports insertion and removal at both ends.', purpose: 'Sliding windows, work stealing.', how: 'Ring buffer or doubly linked list.', example: 'collections.deque.', related: 'Monotonic stack', deep: '<p>Work-stealing schedulers give each thread a deque: the owner pops from one end, thieves steal from the other.</p>' },
      { term: 'Call stack', alias: ['call stack', 'stack frame', 'activation record', 'stack overflow', 'recursion depth'], def: 'The runtime stack of active function calls, each with its locals and return address.', purpose: 'Return to the caller in reverse order.', how: 'Push a frame on call, pop on return.', example: 'Recursion depth limit.', related: 'Stack', deep: '<p>CPython’s default recursion limit is 1 000 frames; native stacks are typically a few megabytes per thread.</p>' },
      { term: 'Shunting-yard algorithm', alias: ['shunting yard', 'infix to postfix', 'postfix', 'rpn', 'reverse polish notation', 'precedence'], def: 'Dijkstra’s algorithm that converts infix expressions to postfix using an operator stack.', purpose: 'Parse with precedence and brackets.', how: 'Pop operators of higher precedence before pushing.', example: '3 4 2 * 1 5 - 2 3 ^ ^ / +', related: 'Stack', deep: '<p>Postfix needs no brackets and evaluates with one stack in a single pass.</p>' },
      { term: 'Monotonic stack', alias: ['monotonic stack', 'next greater element', 'stock span', 'increasing stack', 'decreasing stack'], def: 'A stack kept in sorted order by popping items that can no longer be an answer.', purpose: 'Nearest greater/smaller queries in O(n).', how: 'While top < x: pop (x answers it); push x.', example: '[4,1,6,…] → [6,6,8,…]', related: 'Deque', deep: '<p>The same pattern solves the largest rectangle in a histogram.</p>' },
      { term: 'Circular buffer', alias: ['circular buffer', 'ring buffer', 'cyclic buffer', 'wraparound'], def: 'A fixed array used as a queue with head and tail indices that wrap around.', purpose: 'O(1) FIFO without shifting or allocation.', how: 'Indices modulo capacity; track size.', example: 'Capacity 4, tail wraps to 0.', related: 'Queue', deep: '<p>Single-producer single-consumer ring buffers can be lock-free with atomic head and tail indices.</p>' }
    ],
    G: function () {
      const C = VCS.core, b1 = C.brackets('{[()()]}'), b2 = C.brackets('([)]'), p = C.toPostfix('3 + 4 * 2 / ( 1 - 5 ) ^ 2 ^ 3'), ev = C.evalPostfix(p.out);
      const ng = C.nextGreater([4, 1, 6, 3, 2, 8, 5]), ring = C.ring(4, [['e', 10], ['e', 20], ['e', 30], ['d'], ['e', 40], ['e', 50], ['e', 60], ['d']]), wm = C.windowMax([3, 1, 4, 1, 5, 9, 2, 6, 5, 3], 3);
      return {
        intro: 'Expressions use + − * / ^ with the usual precedence; ^ is right-associative. Arrays: [4, 1, 6, 3, 2, 8, 5] and [3, 1, 4, 1, 5, 9, 2, 6, 5, 3].',
        steps: [
          ['Brackets', `<div class="calc">{[()()]}: ${b1.trace.map(t => `${t[1]} ${t[2]}`).join(', ')} → <span class="hl">balanced</span> · ([)]: “)” meets “[” at position ${b2.at} → mismatch</div>`],
          ['Shunting-yard', `<div class="calc">${p.trace.filter(t => '()^/-'.includes(t[0]) || t[0] === 'end').map(t => `after “${t[0]}”: out = ${t[1]} | ops = ${t[2] || '∅'}`).join('<br>')}</div>`],
          ['Evaluate postfix', `<div class="calc">${p.out.join(' ')} → stacks: ${ev.trace.filter(t => !/\d/.test(t[0])).map(t => `${t[0]} → [${t[1].map(v => +v.toFixed(6)).join(', ')}]`).join(' · ')} → <span class="hl">${+ev.value.toFixed(6)}</span></div>`],
          ['Next greater element', `<div class="calc">stack after each item: ${ng.trace.map(t => `[${t[2].join(',')}]`).join(' ')} → answers [${ng.res.join(', ')}] · ${ng.pushes} pushes, ${ng.pops} pops</div>`],
          ['Circular buffer, capacity 4', `<div class="calc">${ring.map(t => t.note).join(' · ')}</div>`],
          ['Window maximum, k = 3', `<div class="calc">maxima [${wm.res.join(', ')}] · deque operations ${wm.ops} vs naive comparisons ${wm.naive}</div>`]
        ],
        result: `<p>The postfix form ${p.out.join(' ')} evaluates to ${+ev.value.toFixed(6)}; the monotonic stack and deque answer all ${ng.res.length} and ${wm.res.length} queries in linear time.</p>`,
        interpret: 'If the answer for an item depends on the most recent unresolved item, think stack; if it depends on arrival order or a moving window, think queue or deque.',
        tryit: ['Convert (2 + 3) * 4 − 5 to postfix and evaluate it.', '<div class="calc">2 3 + 4 * 5 − → <span class="hl">15</span></div>'],
        verify: { b: [b1.ok, b2.ok, b2.at], post: p.out.join(' '), val: ev.value, ng: ng.res, ops: [ng.pushes, ng.pops], ring: ring.map(t => [t.head, t.tail, t.size]), wm: wm.res, wops: [wm.ops, wm.naive] }
      };
    },
    H: {
      tables: [
        { title: 'Implementations', head: ['Structure', 'Dynamic array', 'Linked list', 'Ring buffer'], rows: [['Stack', 'O(1) amortised push/pop at end', 'O(1) at head', 'O(1), fixed size'], ['Queue', 'O(n) dequeue if shifting', 'O(1) with head + tail', 'O(1), fixed size'], ['Deque', 'O(n) at front', 'O(1) (doubly)', 'O(1), fixed size']] },
        { title: 'Problems and the structure that solves them', head: ['Problem', 'Structure', 'Cost'], rows: [['Balanced brackets', 'Stack', 'O(n)'], ['Expression evaluation', 'Two stacks / shunting-yard', 'O(n)'], ['Next greater element', 'Monotonic stack', 'O(n)'], ['Sliding-window maximum', 'Monotonic deque', 'O(n)'], ['Breadth-first search', 'Queue', 'O(V + E)']] }
      ],
      choose: { options: ['Stack', 'Queue', 'Deque'], questions: [['Must the most recent item be handled first?', [3, 0, 1], [0, 2, 1], 'LIFO.'], ['Must items be served in arrival order?', [0, 3, 1], [1, 0, 0], 'FIFO.'], ['Do you add or remove at both ends?', [0, 0, 3], [1, 1, 0], 'Deque.'], ['Are you exploring a graph level by level?', [0, 3, 0], [2, 0, 0], 'BFS uses a queue; DFS a stack.']] }
    },
    I: {
      adv: [['O(1) operations', 'Simple and fast.'], ['Clear semantics', 'Order is guaranteed.'], ['Linear-time patterns', 'Monotonic stack and deque.'], ['Small memory', 'Ring buffers never reallocate.']],
      dis: [['Restricted access', 'No random access in the ADT.'], ['Fixed-capacity buffers can fill', 'Need a policy when full.'], ['Recursion depth limits', 'Call stack overflows.']],
      lim: [['Not for search', 'Use a map or set.'], ['Not for priorities', 'Use a heap.'], ['Concurrency', 'Shared queues need locks or lock-free designs.']],
      apps: [['Call stacks and recursion', ''], ['Expression parsing', ''], ['Schedulers and buffers', ''], ['BFS and DFS', '']]
    },
    J: {
      defs: [['Stack', `${kw('Last in, first out')} collection with push and pop.`], ['Queue', `${kw('First in, first out')} collection with enqueue and dequeue.`], ['Circular buffer', `Array queue whose indices ${kw('wrap around')}.`]],
      two: [['Why is shifting an array on every dequeue a bad queue implementation?', '<p>Each dequeue becomes O(n); a circular buffer makes it O(1).</p>'], ['Why does postfix need no brackets?', '<p>Operator order in the string already fixes the evaluation order.</p>'], ['Why is the monotonic stack O(n)?', '<p>Each index is pushed once and popped at most once.</p>']],
      five: [['Convert an infix expression to postfix with the shunting-yard algorithm.', '<p>Numbers to output; operators popped while the top has higher precedence (or equal and left-associative); “(” pushed; “)” pops to “(”; flush at end.</p>'], ['Explain the sliding-window maximum with a deque.', '<p>Keep indices with decreasing values; drop the front when it leaves the window; drop smaller values at the back before pushing; the front is the maximum.</p>']],
      ten: [['Explain stacks, queues and deques, their implementations and costs, and solve bracket matching, expression evaluation and a sliding-window problem with them.', '']],
      numerical: [['Ring buffer capacity 8, head = 6, size = 5. Where is the tail?', '<div class="calc">(6 + 5) mod 8 = <span class="hl">3</span></div>'], ['Evaluate the postfix 5 1 2 + 4 × + 3 −.', '<div class="calc">5 + (1 + 2) × 4 − 3 = <span class="hl">14</span></div>'], ['Array of 1 000, window 50: naive comparisons for all window maxima?', '<div class="calc">(1 000 − 50 + 1) × 50 = <span class="hl">47 550</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions and operations: 2.</li><li>Implementations and costs: 3.</li><li>Algorithms with traces: 4.</li><li>Uses: 1.</li></ul>',
      keywords: ['stack', 'queue', 'deque', 'LIFO', 'FIFO', 'push', 'pop', 'enqueue', 'dequeue', 'circular buffer', 'call stack', 'shunting-yard', 'postfix', 'monotonic stack', 'sliding window', 'O(1)']
    },
    K: [
      { t: 'mcq', q: 'Push 1, 2, 3 onto a stack, then pop twice. What is on top?', o: ['1', '2', '3', 'Nothing'], a: 0, why: 'Pop 3, pop 2.', no: [null, 'Popped.', 'Popped first.', 'One item remains.'] },
      { t: 'mcq', q: 'Enqueue 1, 2, 3, then dequeue once. What is at the front?', o: ['2', '1', '3', 'Nothing'], a: 0, why: '1 left first.', no: [null, 'Already dequeued.', 'At the back.', 'Two items remain.'] },
      { t: 'fill', q: 'Infix 2 + 3 × 4 in postfix is 2 3 4 × ____ .', a: ['+'], why: '× binds tighter.' },
      { t: 'num', q: 'Evaluate the postfix 6 2 / 3 ×.', a: 9, tol: 0.001, why: '(6 / 2) × 3.' },
      { t: 'tf', q: 'True or false: the next-greater-element algorithm with a monotonic stack runs in O(n).', a: true, why: 'Each item is pushed and popped at most once.' },
      { t: 'num', q: 'A ring buffer of capacity 5 has head = 3 and size = 4. What index will the next enqueue use?', a: 2, tol: 0.001, why: '(3 + 4) mod 5.' },
      { t: 'order', q: 'Order the stack contents check for “([])”.', o: ['Push (', 'Push [', 'Pop [ on ]', 'Pop ( on )', 'Stack empty: balanced'], why: 'Nested matching.' },
      { t: 'match', q: 'Match the algorithm to its structure.', o: [['Depth-first search', 'Stack'], ['Breadth-first search', 'Queue'], ['Sliding-window maximum', 'Deque'], ['Undo history', 'Stack of edits']], why: 'Order of processing.' },
      { t: 'scn', q: 'A recursive function crashes for inputs larger than 10 000 with “maximum recursion depth exceeded”. What is happening?', o: ['Each call adds a stack frame and the call stack runs out', 'The heap is full', 'The queue is empty', 'The function is not tail-recursive in the source code'], a: 0, why: 'Call-stack depth.', no: [null, 'Frames live on the stack.', 'No queue.', 'Most languages do not eliminate tail calls anyway.'] },
      { t: 'tf', q: 'True or false: with ^ right-associative, 2 ^ 3 ^ 2 = 512.', a: true, why: '2 ^ (3 ^ 2) = 2⁹.' }
    ],
    L: { scenario: 'Explain how a calculator evaluates 3 + 4 × 2 / (1 − 5) ^ 2 ^ 3.', model: '<p>“It uses stacks. The shunting-yard algorithm reads the tokens left to right: numbers go straight to the output, and operators wait on a stack. Before pushing an operator, it pops any operator with higher precedence, or equal precedence if the new one is left-associative. ^ is right-associative, so 2 ^ 3 waits for the second ^. A bracket is pushed and its contents are flushed when “)” arrives. The output is 3 4 2 × 1 5 − 2 3 ^ ^ / +. Evaluating postfix needs one more stack: push numbers, and for each operator pop two values and push the result. That gives 1 − 5 = −4, 2 ^ 3 = 8, (−4)^8 = 65 536, 4 × 2 = 8, 8 / 65 536 ≈ 0.000122, plus 3 = 3.000122. Stacks also check bracket balance and drive recursion through the call stack. Queues serve items in arrival order, which BFS and schedulers need, and a ring buffer keeps a queue O(1) by wrapping its indices.”</p>', checklist: ['LIFO vs FIFO', 'Shunting-yard rules', 'Associativity', 'Postfix evaluation', 'Brackets', 'Ring buffer'] },
    M: {
      myths: [['A queue is just a stack read backwards.', 'Their removal order differs for every interleaving of operations.', ''], ['Array queues must shift elements.', 'Circular indexing avoids shifting.', ''], ['Recursion has no cost.', 'Each call uses a stack frame and the stack has a limit.', ''], ['Expression parsing needs a full grammar.', 'Shunting-yard handles precedence with one stack.', ''], ['Sliding-window maximum needs O(n·k).', 'A monotonic deque makes it O(n).', '']],
      sheet: { def: 'LIFO stacks, FIFO queues and double-ended deques with O(1) operations.', flow: 'push/enqueue → process → pop/dequeue; ring buffer wraps indices', points: ['Stack: brackets, recursion, undo, DFS.', 'Queue: BFS, schedulers, buffers.', 'tail = (head + size) mod c.', 'Shunting-yard → postfix → one-stack eval.', 'Monotonic stack: next greater, O(n).', 'Deque: window max, O(n).'], keywords: ['LIFO', 'FIFO', 'ring buffer', 'postfix', 'monotonic'] }
    }
  });
})();
