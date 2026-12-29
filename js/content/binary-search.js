/* VisualCS content — binary search: halving a sorted range, loop invariants and off-by-one traps, lower and upper bounds for duplicates and insertion points, overflow-safe midpoints, and binary search on the answer over a monotone yes/no test (sections A–M). Simulation: js/viz/binary-search.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('binary-search', {
    tagline: '<b>Binary search</b> finds a value in a sorted array by checking the middle and throwing away the half that cannot contain it. It needs at most ⌊log₂ n⌋ + 1 probes: 4 for 11 items, 30 for a billion. The same halving finds the <b>first</b> position where a condition becomes true, which gives lower and upper bounds, insertion points and counts of duplicates. Applied to an answer instead of an array (“is capacity c enough?”), it finds that 18 units is the smallest truck capacity that delivers 8 parcels in 3 trips.',
    A: {
      what: '<p><b>Binary search</b> keeps a range [lo, hi] that must contain the target if the target is present at all. Each step compares the middle element:</p><ul><li>equal: found;</li><li>middle too small: the target can only be to the right, so lo = mid + 1;</li><li>middle too large: hi = mid − 1.</li></ul><p>The range halves every step, so the search takes O(log n) time. If the range becomes empty, the target is absent, and lo is where it would be inserted.</p><p>The more useful form searches for a <b>boundary</b>. Given a yes/no test that is false and then true along a sorted range (a <b>monotone predicate</b>), it finds the first “true”. With the test a[i] ≥ x this is the <b>lower bound</b> (first position not less than x). With a[i] &gt; x it is the <b>upper bound</b>, and upper − lower counts the copies of x. The range does not have to be an array: <b>binary search on the answer</b> tries a candidate value, asks whether it is feasible, and halves the range of candidates.</p>',
      why: 'Searching sorted data is everywhere: database indexes, dictionaries, version histories (git bisect finds the commit that introduced a bug), and any “smallest value that works” question, such as the smallest buffer, timeout, or capacity that meets a target.',
      problem: 'Find a value, or the first position where a condition holds, in O(log n) steps instead of scanning all n.',
      where: 'Library search routines (Python bisect, C++ lower_bound and upper_bound, Java Arrays.binarySearch), B-tree node search, git bisect, numeric root finding (bisection), tuning parameters, and capacity planning.',
      happens: 'Keep lo and hi with an invariant → compute mid = lo + (hi − lo) / 2 → compare (or test the predicate) → discard the half that cannot hold the answer → stop when the range is empty or one element → lo is the answer or the insertion point.',
      model: '<b>Guess the number between 1 and 100:</b> “higher” or “lower” after every guess. Guessing the middle each time always finishes within 7 guesses, because 2⁷ = 128 ≥ 100. Guessing from 1 upward could take 100.',
      outcomes: ['Trace binary search and count probes.', 'State the loop invariant and avoid off-by-one errors.', 'Compute lower and upper bounds and insertion points.', 'Explain the overflow-safe midpoint.', 'Recognise monotone predicates and binary search on the answer.', 'Know when binary search does not apply.']
    },
    B: {
      title: 'Finding the bad commit',
      story: 'A team noticed that page load time had doubled at some point among the last 1 000 commits. Testing them one by one would take days. They marked the newest commit as bad and one from a month earlier as good, and git bisect checked out the middle commit for them to test. Each answer halved the suspects, and after 10 tests (2¹⁰ = 1 024) it named the single commit that added a blocking network call to the start-up path.',
      life: [['📖', 'Opening a dictionary near the right letter', 'Halving the range.'], ['🔢', 'Guess the number: higher or lower', 'Probes ≈ log₂ n.'], ['🧪', 'Finding a bad commit', 'git bisect.'], ['🚚', 'Smallest truck that does the job in 3 trips', 'Search on the answer.'], ['🌡️', 'Narrowing down a fault in a cable', 'Bisection.']],
      tech: [['Python bisect', 'bisect_left = lower bound, bisect_right = upper bound', ''], ['C++ std::lower_bound / upper_bound', 'Half-open ranges', ''], ['git bisect', 'Binary search over history', ''], ['B-tree pages', 'Search inside each node', '']],
      map: [['Guess in the middle', 'mid', ''], ['“Higher” answer', 'lo = mid + 1', ''], ['Where it would go', 'Insertion point', ''], ['“Big enough?” question', 'Monotone predicate', '']],
      reality: 'Binary search needs random access and sorted (or monotone) data; on a linked list or unsorted data it is no faster than scanning.'
    },
    C: {
      intro: 'One invariant, one halving step, and the result is either the position or the insertion point.',
      math: `<div class="formula">invariant: if x is present, lo ≤ index(x) ≤ hi · mid = lo + ⌊(hi − lo)/2⌋ (avoids lo + hi overflowing)</div>
        <div class="formula">probes ≤ ⌊log₂ n⌋ + 1 · n = 11 → 4 · n = 10⁹ → 30</div>
        <div class="formula">first true of a monotone P on [lo, hi): while lo &lt; hi: mid = ⌊(lo + hi)/2⌋; if P(mid) hi = mid else lo = mid + 1</div>`,
      diagram: {
        w: 1100, h: 200, title: 'One step of binary search', desc: 'Compare the middle, keep the half that can still contain the target.',
        nodes: [['r', 20, 70, 200, 60, 'Range [lo, hi]', 'invariant holds', 'blue'], ['m', 290, 70, 190, 60, 'mid = lo + (hi − lo)/2', 'probe', 'amber'], ['l', 560, 10, 230, 56, 'a[mid] < x', 'lo = mid + 1', 'green'], ['h', 560, 130, 230, 56, 'a[mid] > x', 'hi = mid − 1', 'purple'], ['f', 870, 70, 210, 60, 'a[mid] = x or empty', 'found / insert at lo', 'red']],
        edges: [['r', 'm', ''], ['m', 'l', ''], ['m', 'h', ''], ['l', 'f', 'repeat'], ['h', 'f', 'repeat']]
      },
      legend: [['blue', 'Range'], ['amber', 'Probe'], ['green', 'Go right'], ['purple', 'Go left'], ['red', 'Stop']]
    },
    D: {
      intro: 'Search for a value in 11 sorted numbers and watch the range shrink, then search for a missing value and see where it would be inserted. Find the lower and upper bounds of a repeated value. Finally, search on the answer: find the smallest truck capacity that delivers 8 parcels, in order, within the allowed number of trips. The slider sets the number of trips allowed.',
      whatif: 'Allow 8 trips (one per parcel). What capacity does the search return, and why can it never go below the heaviest parcel?',
      reality: 'Many library bugs come from mixing closed [lo, hi] and half-open [lo, hi) ranges; pick one convention and keep its invariant.'
    },
    E: [
      ['Range', 'lo = 0, hi = n − 1.', 'Whole array.', '11 sorted numbers', 'Array', 'Range', 'Probe.'],
      ['Probe', 'Compare a[mid].', 'Halve the range.', 'find 72: 23 → 56 → 72 (3 probes)', 'Range', 'Smaller range', 'Missing.'],
      ['Missing value', 'Range becomes empty.', 'Insertion point.', '40: 4 probes, insert at 7', 'Range', 'lo', 'Bounds.'],
      ['Bounds', 'First a[i] ≥ x; first a[i] > x.', 'Duplicates.', '3 in [1,3,3,3,5,7,7,9]: [1, 4) → 3 copies', 'Array, x', 'Indices', 'Answer.'],
      ['Search on the answer', 'Test feasibility.', 'Smallest value that works.', 'capacity 18 → 3 trips, 17 → 4', 'Range of answers', 'Minimum', 'Check.'],
      ['Check', 'Monotone? Sorted?', 'Correctness.', 'more capacity never needs more trips', 'Predicate', 'Valid search', 'Use.']
    ],
    F: [
      { term: 'Binary search', alias: ['binary search', 'bisection search', 'half-interval search', 'logarithmic search'], def: 'Search a sorted range by comparing the middle and discarding half.', purpose: 'O(log n) lookup.', how: 'lo, hi, mid; repeat until found or empty.', example: '72 in 3 probes among 11 numbers.', related: 'Loop invariant', deep: '<p>It is optimal for comparison-based search: any method needs about log₂ n comparisons in the worst case.</p>' },
      { term: 'Loop invariant', alias: ['invariant', 'loop invariant', 'off by one', 'off-by-one'], def: 'A statement true before and after every iteration.', purpose: 'Prove correctness; avoid off-by-one bugs.', how: '“If x is present it lies in [lo, hi].”', example: 'lo = mid + 1 keeps it because a[mid] &lt; x.', related: 'Binary search', deep: '<p>Closed ranges use while lo ≤ hi; half-open ranges use while lo &lt; hi and hi = mid.</p>' },
      { term: 'Lower bound', alias: ['lower bound', 'lower_bound', 'bisect_left', 'first not less'], def: 'First index i with a[i] ≥ x (or n if none).', purpose: 'Insertion point; first occurrence.', how: 'Search for the first true of a[i] ≥ x.', example: 'lower bound of 3 = 1; of 6 = 5.', related: 'Upper bound', deep: '<p>Inserting at the lower bound keeps the array sorted and puts x before equal elements.</p>' },
      { term: 'Upper bound', alias: ['upper bound', 'upper_bound', 'bisect_right', 'first greater'], def: 'First index i with a[i] &gt; x.', purpose: 'One past the last occurrence.', how: 'First true of a[i] &gt; x.', example: 'upper bound of 3 = 4, so 3 appears 4 − 1 = 3 times.', related: 'Lower bound', deep: '<p>The pair [lower, upper) is exactly the block of elements equal to x.</p>' },
      { term: 'Monotone predicate', alias: ['monotone predicate', 'monotonic', 'feasibility test', 'predicate'], def: 'A yes/no test that switches from false to true once along the range.', purpose: 'Makes binary search apply beyond arrays.', how: 'Check: if c works, does every larger c work?', example: 'trips(c) ≤ 3 is monotone in capacity c.', related: 'Search on the answer', deep: '<p>If the test can switch back and forth, binary search may return a wrong boundary.</p>' },
      { term: 'Search on the answer', alias: ['binary search on answer', 'parametric search', 'binary search the answer', 'minimise maximum'], def: 'Binary search over candidate answers using a feasibility test.', purpose: 'Optimisation via yes/no checks.', how: 'Range [max item, total]; test the middle; keep the feasible half.', example: 'Capacity 18 for 3 trips after 5 tests.', related: 'Monotone predicate', deep: '<p>Cost is O(log range × cost of one test): here log₂ 35 ≈ 5 tests of O(n) each.</p>' },
      { term: 'Overflow-safe midpoint', alias: ['midpoint overflow', 'mid overflow', 'lo + (hi - lo) / 2'], def: 'Computing mid as lo + (hi − lo)/2 instead of (lo + hi)/2.', purpose: 'Avoid integer overflow on huge arrays.', how: 'The difference never exceeds the range size.', example: 'lo = hi = 1.5 × 10⁹ overflows a 32-bit lo + hi.', related: 'Binary search', deep: '<p>This bug sat unnoticed for years in widely used library binary searches until arrays grew past 2³⁰ elements.</p>' }
    ],
    G: function () {
      const Q = VCS.tq, A = Q.SORTED, f = Q.bsearch(A, 72), m = Q.bsearch(A, 40), D = Q.DUPES, lb = Q.lowerBound(D, 3), ub = Q.upperBound(D, 3), l6 = Q.lowerBound(D, 6), mc = Q.minCapacity(Q.PARCELS, 3);
      return {
        intro: `Sorted array [${A.join(', ')}] (n = 11); duplicates [${D.join(', ')}]; parcels [${Q.PARCELS.join(', ')}] delivered in order.`,
        steps: [
          ['Find 72', `<div class="calc">${f.trace.map(([lo, hi, mid, v]) => `[${lo}, ${hi}] mid ${mid} → ${v}${v === 72 ? ' ✓' : v < 72 ? ' &lt; 72 → right' : ' &gt; 72 → left'}`).join('<br>')} → index <span class="hl">${f.at}</span> in ${f.trace.length} probes</div>`],
          ['Find 40 (absent)', `<div class="calc">${m.trace.map(([lo, hi, mid, v]) => `[${lo}, ${hi}] mid ${mid} → ${v}`).join(' · ')} → range empty after ${m.trace.length} probes; insert at <span class="hl">${m.insert}</span> (between 38 and 45)</div>`],
          ['Worst case', `<div class="calc">⌊log₂ 11⌋ + 1 = ${Math.floor(Math.log2(11)) + 1} probes · a linear scan needs up to 11</div>`],
          ['Lower and upper bounds of 3', `<div class="calc">lower bound ${lb.i}, upper bound ${ub.i} → 3 occurs <span class="hl">${ub.i - lb.i}</span> times · lower bound of 6 = ${l6.i} (insert 6 before 7)</div>`],
          ['Search on the answer: 3 trips', `<div class="calc">${mc.trace.map(([lo, hi, mid, t, ok]) => `[${lo}, ${hi}] try ${mid} → ${t} trips ${ok ? '✓ keep left' : '✗ go right'}`).join('<br>')}</div>`],
          ['Answer', `<div class="calc">smallest capacity <span class="hl">${mc.cap}</span>: ${Q.tripsNeeded(Q.PARCELS, mc.cap)} trips; ${mc.cap - 1} would need ${Q.tripsNeeded(Q.PARCELS, mc.cap - 1)}</div>`]
        ],
        result: `<p>72 is at index ${f.at}; 40 would go at index ${m.insert}; 3 appears ${ub.i - lb.i} times; the smallest capacity for 3 trips is ${mc.cap}.</p>`,
        interpret: 'The answer search worked because extra capacity can never increase the number of trips: the test is monotone.',
        tryit: ['How many probes does binary search need at most for 1 000 000 sorted items?', '<div class="calc">⌊log₂ 10⁶⌋ + 1 = 19 + 1 = <span class="hl">20</span></div>'],
        verify: { find: [f.at, f.trace.length], miss: [m.insert, m.trace.length], bounds: [lb.i, ub.i, l6.i], cap: mc.cap, tests: mc.trace.length }
      };
    },
    H: {
      tables: [
        { title: 'Searching n items', head: ['Method', 'Needs', 'Time', 'n = 10⁶'], rows: [['Linear scan', 'Nothing', 'O(n)', 'up to 1 000 000 checks'], ['Binary search', 'Sorted, random access', 'O(log n)', '20 probes'], ['Hash table', 'Hashable keys', 'O(1) expected', '~1 probe, no order queries'], ['Balanced BST / B-tree', 'Tree structure', 'O(log n)', '~20 nodes; supports updates']] },
        { title: 'Library equivalents', head: ['Question', 'Python', 'C++'], rows: [['First index ≥ x', 'bisect_left', 'lower_bound'], ['First index > x', 'bisect_right', 'upper_bound'], ['Count of x', 'bisect_right − bisect_left', 'equal_range'], ['Insert keeping order', 'insort', 'insert at lower_bound']] }
      ],
      choose: { options: ['Binary search', 'Hash table', 'Linear scan'], questions: [['Is the data sorted (or the test monotone)?', [3, 0, 0], [0, 1, 2], 'Precondition.'], ['Do you need “first ≥ x” or range queries?', [3, 0, 0], [0, 2, 0], 'Hashes lose order.'], ['Is it searched only once?', [0, 0, 2], [1, 1, 0], 'Sorting first costs O(n log n).'], ['Do you need exact-key lookups only, very fast?', [0, 3, 0], [1, 0, 0], 'O(1) expected.']] }
    },
    I: {
      adv: [['Logarithmic', '30 probes for a billion items.'], ['Tiny memory', 'O(1) extra.'], ['Order queries', 'Bounds, ranges, insertion points.'], ['General', 'Any monotone predicate.']],
      dis: [['Needs sorted data', 'Sorting costs O(n log n).'], ['Needs random access', 'Useless on linked lists.'], ['Easy to get wrong', 'Off-by-one and infinite loops.']],
      lim: [['Static arrays', 'Inserts cost O(n) shifting.'], ['Non-monotone tests', 'Give wrong answers.'], ['Cache misses', 'Large arrays jump around memory.']],
      apps: [['Library search and bisect', ''], ['git bisect', ''], ['Capacity and threshold tuning', ''], ['Index lookups', '']]
    },
    J: {
      defs: [['Binary search', `Halve a ${kw('sorted')} range by comparing the ${kw('middle')}.`], ['Lower bound', `First index with a[i] ${kw('≥ x')}.`], ['Monotone predicate', `A test that turns ${kw('true once')} and stays true.`]],
      two: [['Why is binary search O(log n)?', '<p>Each probe halves the range; after k probes n / 2ᵏ &lt; 1 when k &gt; log₂ n.</p>'], ['Why write mid = lo + (hi − lo)/2?', '<p>lo + hi can overflow fixed-size integers; the difference cannot.</p>'], ['How do you count copies of x in a sorted array?', '<p>upper bound − lower bound.</p>']],
      five: [['Trace binary search for 40 in [2, 5, 8, 12, 16, 23, 38, 45, 56, 72, 91].', '<p>mid 23 → right; mid 56 → left; mid 38 → right; mid 45 → left; empty, insert at 7.</p>'], ['Explain binary search on the answer with an example.', '<p>Capacity in [10, 45]; test trips ≤ 3; 27 ✓, 18 ✓, 14 ✗, 16 ✗, 17 ✗ → 18.</p>']],
      ten: [['Explain binary search, its invariant and complexity, lower and upper bounds, and binary search on the answer.', '']],
      numerical: [['Maximum probes for n = 1 000?', '<div class="calc">⌊log₂ 1000⌋ + 1 = <span class="hl">10</span></div>'], ['Range of answers [1, 10⁹]: tests needed?', '<div class="calc">⌈log₂ 10⁹⌉ = <span class="hl">30</span></div>'], ['lower bound 4, upper bound 9: copies?', '<div class="calc"><span class="hl">5</span></div>']],
      marks: '<ul class="mb-0"><li>Algorithm and invariant: 3.</li><li>Trace: 2.</li><li>Bounds: 2.</li><li>Search on the answer: 2.</li><li>Limits: 1.</li></ul>',
      keywords: ['binary search', 'sorted', 'lo', 'hi', 'mid', 'invariant', 'O(log n)', 'lower bound', 'upper bound', 'insertion point', 'overflow', 'monotone predicate', 'search on the answer', 'bisect']
    },
    K: [
      { t: 'mcq', q: 'What must be true of an array for binary search to work?', o: ['It is sorted', 'It has no duplicates', 'Its length is a power of two', 'It is stored as a linked list'], a: 0, why: 'Order lets you discard a half.', no: [null, 'Duplicates are fine.', 'Any length works.', 'Needs random access.'] },
      { t: 'tf', q: 'True or false: binary search on 1 000 000 sorted items needs at most 20 probes.', a: true, why: '⌊log₂ 10⁶⌋ + 1 = 20.' },
      { t: 'fill', q: 'The first index i with a[i] ≥ x is called the lower ____.', a: ['bound'], why: 'Lower bound.' },
      { t: 'num', q: 'In a sorted array, the lower bound of 7 is 12 and the upper bound is 17. How many 7s are there?', a: 5, tol: 0.001, why: '17 − 12.' },
      { t: 'mcq', q: 'Why use mid = lo + (hi − lo) / 2?', o: ['To avoid integer overflow of lo + hi', 'To round up instead of down', 'To make the search faster', 'To handle duplicates'], a: 0, why: 'Overflow safety.', no: [null, 'It still rounds down.', 'Same speed.', 'Unrelated.'] },
      { t: 'order', q: 'Order one step of binary search for x.', o: ['Compute mid from lo and hi', 'Compare a[mid] with x', 'If a[mid] < x set lo = mid + 1, if greater set hi = mid − 1', 'Stop when found or when lo > hi'], why: 'One iteration.' },
      { t: 'tf', q: 'True or false: binary search on the answer requires the feasibility test to be monotone.', a: true, why: 'Otherwise halving can skip the true boundary.' },
      { t: 'match', q: 'Match the question to the tool.', o: [['First index ≥ x', 'lower bound'], ['First index > x', 'upper bound'], ['Smallest capacity that works', 'binary search on the answer'], ['Exact key lookup without order', 'hash table']], why: 'Tools.' },
      { t: 'scn', q: 'A binary search loop with while (lo < hi) and lo = mid sometimes never ends. What is the usual cause?', o: ['When hi = lo + 1, mid = lo and the range never shrinks', 'The array is too large', 'Duplicates in the array', 'The target is absent'], a: 0, why: 'Use lo = mid + 1 or round mid up.', no: [null, 'Size is irrelevant.', 'Not the cause.', 'Not by itself.'] },
      { t: 'mcq', q: 'Parcels [7, 2, 5, 10, 8, 3, 6, 4] must go in order in 3 trips. What range of capacities does the search start with?', o: ['[10, 45]', '[1, 45]', '[2, 10]', '[0, 8]'], a: 0, why: 'At least the heaviest parcel, at most the total.', no: [null, 'Below 10 is impossible.', 'Too small.', 'Too small.'] }
    ],
    L: { scenario: 'Explain how you would find the smallest server capacity that handles a batch of jobs within a deadline, without trying every capacity.', model: '<p>“First I check that the yes/no test is monotone: if capacity c meets the deadline, any larger capacity does too. That lets me binary search on the answer. The smallest sensible capacity is the largest single job, and the largest is the sum of all jobs. I test the middle value with a quick O(n) simulation. If it fits, the answer is that value or smaller, so I keep the left half. If not, I move right of it. For the parcel version, [7, 2, 5, 10, 8, 3, 6, 4] in 3 trips, the range [10, 45] shrank after 5 tests to 18, and 17 needs 4 trips. I use mid = lo + (hi − lo)/2 to avoid overflow, and I keep one convention for the range so the loop can’t stall. The cost is O(n log(range)) instead of O(n · range) for trying every value.”</p>', checklist: ['Monotone test', 'Range bounds', 'Halving', 'Feasibility check', 'Invariant / overflow', 'Complexity'] },
    M: {
      myths: [['Binary search only finds exact matches.', 'It finds boundaries: bounds, insertion points, thresholds.', ''], ['It works on any array.', 'Only sorted data or monotone tests.', ''], ['(lo + hi) / 2 is always fine.', 'It can overflow fixed-size integers.', ''], ['It works on linked lists in O(log n).', 'Reaching the middle costs O(n).', ''], ['Duplicates break it.', 'Lower and upper bounds handle them.', '']],
      sheet: { def: 'Halve a sorted range (or monotone test) to find a value or boundary in O(log n).', flow: 'lo, hi → mid → compare/test → keep one half → repeat → found / insert at lo', points: ['Probes ≤ ⌊log₂ n⌋ + 1.', 'mid = lo + (hi − lo)/2.', 'Lower bound: first ≥ x.', 'Upper bound: first > x.', 'Count = upper − lower.', 'Search on the answer needs a monotone test.'], keywords: ['binary search', 'invariant', 'lower bound', 'upper bound', 'monotone'] }
    }
  });
})();
