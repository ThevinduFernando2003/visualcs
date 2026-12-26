/* VisualCS content — comparison sorting: insertion sort, merge sort, quicksort (Lomuto partition, pivot choice) and heapsort traced on one array, comparison counts against n log n, best/worst/average cases, stability, in-place sorting and the decision-tree lower bound log₂ n! (sections A–M). Simulation: js/viz/comparison-sorting.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('comparison-sorting', {
    tagline: 'Four ways to sort by asking “is a ≤ b?”. <b>Insertion</b> sort shifts each item into a growing sorted prefix. <b>Merge</b> sort splits and merges. <b>Quicksort</b> partitions around a pivot. <b>Heapsort</b> repeatedly removes the largest item from a heap. On 8 numbers they use 19, 17, 19 and 24 comparisons. No comparison sort can beat ⌈log₂ 8!⌉ = <b>16</b> in the worst case.',
    A: {
      what: '<p><b>The problem.</b> Rearrange n items so that a[0] ≤ a[1] ≤ … ≤ a[n − 1]. A <b>comparison sort</b> learns about the input only by comparing two items. It works for any type with an order, such as numbers, strings or dates.</p><p><b>The four classics:</b></p><ul><li><b>Insertion sort</b>: keep a sorted prefix and slide each new key left past larger items. It does 0 to n(n − 1)/2 comparisons and needs only O(n) on almost-sorted input. It is <b>stable</b>, sorts <b>in place</b> and is the fastest method for about 16 items or fewer.</li><li><b>Merge sort</b>: split in half, sort each half recursively, then merge the two sorted halves by repeatedly taking the smaller front item. There are log₂ n levels, each doing about n comparisons, so <b>Θ(n log n) always</b>. It is stable but needs O(n) extra memory.</li><li><b>Quicksort</b>: pick a <b>pivot</b>, partition into &lt; pivot | pivot | ≥ pivot, and recurse on both sides. On average it does about 1.39 n log₂ n comparisons and is fast in practice because the inner loop is tight and cache-friendly. In the <b>worst case</b> it does n(n − 1)/2: with the last element as pivot this happens on already sorted input. A random or median-of-three pivot fixes that. It sorts in place but is not stable.</li><li><b>Heapsort</b>: build a max-heap in O(n), then n − 1 times swap the root to the end and sift down. It guarantees <b>O(n log n)</b>, sorts in place and needs no extra memory, but it is not stable and is cache-unfriendly.</li></ul><p><b>Lower bound.</b> Any comparison sort is a binary <b>decision tree</b>. Each leaf is one of the n! possible orderings, and a binary tree with n! leaves has height at least <b>log₂ n! ≈ n log₂ n − 1.44 n</b>. So Ω(n log n) comparisons are necessary in the worst case, and merge sort and heapsort are asymptotically optimal.</p><p><b>Trace on [29, 14, 47, 8, 35, 21, 52, 3]:</b> insertion sort uses 19 comparisons, merge 17, quick (last-element pivot) 19 with recursion depth 4, and heap 24. The bound is ⌈log₂ 40 320⌉ = 16.</p>',
      why: 'Sorting is the most-used algorithm in computing: databases, search, deduplication, scheduling and binary search all start from sorted data, and these four algorithms teach recursion, invariants and the difference between worst, average and best cases.',
      problem: 'Order n items using only comparisons, as few as possible, with control over memory and stability.',
      where: 'Library sorts (Timsort = merge + insertion; introsort = quick + heap + insertion), database ORDER BY and merge joins, external sorting, priority scheduling.',
      happens: 'Choose an algorithm from size, presortedness, memory and stability → run it → count comparisons → compare against log₂ n!.',
      model: '<b>Sorting a hand of cards</b> is insertion sort. <b>Two sorted piles merged</b> face up is merge sort. <b>Splitting exam papers into “below 50” and “50 and up”</b> and repeating is quicksort. <b>A knockout tournament</b> that crowns the winner, removes them and replays only their path is heapsort.',
      outcomes: ['Trace insertion, merge, quick and heap sort on an array.', 'Count comparisons and state best, average and worst cases.', 'Explain why quicksort’s pivot matters.', 'Define stability and in-place, and classify each algorithm.', 'Prove the Ω(n log n) decision-tree lower bound.', 'Choose a sort for a given situation.']
    },
    B: {
      title: 'The leaderboard that froze',
      story: 'A small game studio sorted its leaderboard with a hand-written quicksort that always used the last element as the pivot. It ran instantly in testing. In production the scores arrived already nearly sorted from the database, every partition split off a single item, and sorting 50 000 scores took 1.25 billion comparisons instead of about a million. The page timed out. Switching to a random pivot, or simply the built-in library sort, fixed it in one line.',
      life: [['🃏', 'Ordering a hand of cards', 'Insertion.'], ['📚', 'Merging two sorted piles', 'Merge.'], ['📝', 'Split papers by a cut-off mark', 'Partition.'], ['🏆', 'Knockout tournament', 'Heap.'], ['📇', 'Alphabetising files', 'Comparisons.']],
      tech: [['Timsort (Python, Java objects)', 'Merge + insertion, stable', ''], ['Introsort (C++ std::sort)', 'Quick → heap fallback', ''], ['Dual-pivot quicksort (Java primitives)', 'Fast, unstable', ''], ['Database merge joins', 'Sorted runs', '']],
      map: [['Sorted hand', 'Sorted prefix', ''], ['Cut-off mark', 'Pivot', ''], ['Tournament winner', 'Heap root', ''], ['Two piles', 'Merge step', '']],
      reality: 'Real libraries are hybrids: they switch to insertion sort for small subarrays and detect already-sorted runs, so the textbook algorithms are their building blocks.'
    },
    C: {
      intro: 'Four strategies, one lower bound.',
      math: `<div class="formula">insertion: best n − 1 · worst n(n − 1)/2 · average ≈ n²/4</div>
        <div class="formula">merge: T(n) = 2T(n/2) + n ⇒ Θ(n log n) · quick: avg ≈ 1.39 n log₂ n, worst n(n − 1)/2 · heap: ≤ 2n log₂ n</div>
        <div class="formula">decision tree: n! leaves ⇒ height ≥ log₂ n! = n log₂ n − 1.44n + O(log n) ⇒ Ω(n log n)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Families of comparison sorts', desc: 'Incremental, divide-and-conquer and selection.',
        nodes: [['in', 10, 80, 180, 60, 'Unsorted array', 'n items', 'slate'], ['is', 280, 0, 230, 60, 'Insertion', 'grow sorted prefix', 'blue'], ['ms', 280, 80, 230, 60, 'Merge', 'split, then merge', 'green'], ['qs', 280, 160, 230, 60, 'Quick', 'partition, then recurse', 'amber'], ['hs', 600, 160, 230, 60, 'Heap', 'select max repeatedly', 'purple'], ['lb', 600, 40, 230, 60, 'Lower bound', 'log₂ n! comparisons', 'red'], ['out', 900, 80, 190, 60, 'Sorted', 'a₀ ≤ … ≤ aₙ₋₁', 'slate']],
        edges: [['in', 'is', ''], ['in', 'ms', ''], ['in', 'qs', ''], ['qs', 'hs', 'introsort'], ['ms', 'lb', 'optimal'], ['is', 'out', ''], ['hs', 'out', '']]
      },
      legend: [['blue', 'O(n²), adaptive'], ['green', 'Θ(n log n), stable'], ['amber', 'fast average'], ['purple', 'in-place O(n log n)'], ['red', 'Ω(n log n)']]
    },
    D: {
      intro: 'Watch insertion, merge, quick and heap sort work on the same bars, one step at a time. Comparisons and moves are counted live, and colours show the key, pivot, merged halves and finished positions. Then race all four on random, sorted and reversed input as n grows, against the n log n lower bound, and test which algorithms keep equal keys in their original order. The sliders set the array size and the input order (random, sorted or reversed).',
      whatif: 'Feed already-sorted input to quicksort with a last-element pivot and to insertion sort. Why does one become the fastest algorithm and the other the slowest?',
      reality: 'Measured speed also depends on cache misses and branch prediction, which is why quicksort usually beats heapsort despite doing more comparisons.'
    },
    E: [
      ['Insertion', 'Shift key into sorted prefix.', 'Simple, adaptive.', '19 comparisons', 'Array', 'Sorted', 'Divide.'],
      ['Merge', 'Split, recurse, merge.', 'Guaranteed n log n.', '17 comparisons', 'Halves', 'Merged runs', 'Partition.'],
      ['Quick', 'Partition around a pivot.', 'Fast average.', '19 comparisons, depth 4', 'Pivot', 'Two sides', 'Heap.'],
      ['Heap', 'Build heap, extract max.', 'In-place guarantee.', '24 comparisons', 'Heap', 'Sorted tail', 'Compare.'],
      ['Race', 'Comparisons vs n.', 'Growth rates.', 'n = 1024: 266 k vs 9 k', 'Inputs', 'Counts', 'Bound.'],
      ['Bound & stability', 'log₂ n!; equal keys.', 'Limits and properties.', '⌈log₂ 8!⌉ = 16', 'n', 'Lower bound', 'Linear sorts.']
    ],
    F: [
      { term: 'Comparison sort', alias: ['comparison sort', 'comparison-based sorting', 'comparison sorting'], def: 'A sort that only compares pairs of items.', purpose: 'Works for any ordered type.', how: 'Decisions from a ≤ b.', example: 'Merge sort.', related: 'Decision tree', deep: '<p>Ω(n log n) worst case.</p>' },
      { term: 'Insertion sort', alias: ['insertion sort'], def: 'Insert each key into the sorted prefix.', purpose: 'Small or nearly sorted inputs.', how: 'Shift larger items right.', example: 'Cards in hand.', related: 'Stable sort', deep: '<p>Running time O(n + inversions).</p>' },
      { term: 'Merge sort', alias: ['merge sort', 'mergesort'], def: 'Split, sort halves, merge.', purpose: 'Guaranteed n log n, stable.', how: 'Two-pointer merge.', example: '17 comparisons on 8 items.', related: 'Divide and conquer', deep: '<p>Natural for linked lists and external sorting.</p>' },
      { term: 'Quicksort', alias: ['quicksort', 'quick sort', 'partition', 'pivot'], def: 'Partition around a pivot, recurse.', purpose: 'Fast in-place average case.', how: 'Lomuto or Hoare partition.', example: 'Sorted input + last pivot → n²/2.', related: 'Introsort', deep: '<p>Random pivot gives expected 2n ln n ≈ 1.39 n log₂ n.</p>' },
      { term: 'Heapsort', alias: ['heapsort', 'heap sort', 'max-heap'], def: 'Build a max-heap; swap root to the end; sift down.', purpose: 'In-place O(n log n) guarantee.', how: 'Array as complete binary tree.', example: 'Children of i: 2i + 1, 2i + 2.', related: 'Priority queue', deep: '<p>Bottom-up heap construction is O(n).</p>' },
      { term: 'Stable sort', alias: ['stable', 'stability', 'stable sort'], def: 'Equal keys keep their original order.', purpose: 'Multi-key sorting.', how: 'Never jump equal items past each other.', example: 'Sort by name, then by grade.', related: 'Merge sort', deep: '<p>Any sort becomes stable by comparing (key, index).</p>' },
      { term: 'Decision tree', alias: ['decision tree lower bound', 'lower bound', 'log n!'], def: 'Binary tree of comparisons; leaves are orderings.', purpose: 'Prove Ω(n log n).', how: 'Height ≥ log₂ n!.', example: 'n = 8: ≥ 16.', related: 'Comparison sort', deep: '<p>Stirling: log₂ n! ≈ n log₂ n − 1.44 n.</p>' }
    ],
    G: function () {
      const S = VCS.sh, D = S.DATA, r = ['insertion', 'merge', 'quick', 'heap'].map(k => S.SORTS[k](D, false)), q = S.quick(D, 'last', false), lb = S.log2fact(8);
      const av = ['insertion', 'merge', 'quick', 'heap'].map(a => S.avgCmp(a, 1024, 10)), srt = S.avgCmp('quick', 256, 1, 1, 'sorted'), st = ['insertion', 'merge', 'quick', 'heap'].map(a => S.stableCheck(a).stable);
      return {
        intro: 'Sort [29, 14, 47, 8, 35, 21, 52, 3] with each algorithm, counting comparisons; then compare growth on random arrays of 1024 numbers.',
        steps: [
          ['Insertion', `<div class="calc">${r[0].cmp} comparisons, ${r[0].mv} moves → ${r[0].out.join(' ')}</div>`],
          ['Merge', `<div class="calc">${r[1].cmp} comparisons, depth ${r[1].depth}</div>`],
          ['Quick (last pivot)', `<div class="calc">${q.cmp} comparisons, ${q.mv} swaps, depth ${q.depth}</div>`],
          ['Heap', `<div class="calc">${r[3].cmp} comparisons, ${r[3].mv} swaps</div>`],
          ['Lower bound', `<div class="calc">log₂ 8! = log₂ 40 320 = ${lb.toFixed(2)} ⇒ worst case ≥ ${S.lowerBound(8)}</div>`],
          ['Growth, n = 1024', `<div class="calc">insertion ${av[0].toFixed(0)} · merge ${av[1].toFixed(0)} · quick ${av[2].toFixed(0)} · heap ${av[3].toFixed(0)} · ⌈log₂ 1024!⌉ = ${S.lowerBound(1024)}</div>`],
          ['Bad pivot', `<div class="calc">sorted input, n = 256, last-element pivot: ${srt} = 256·255/2 comparisons</div>`]
        ],
        result: `<p>All four produce 3 8 14 21 29 35 47 52. At n = 1024 insertion sort needs about 30 times more comparisons than merge sort. Stable: ${['insertion', 'merge', 'quick', 'heap'].filter((_, i) => st[i]).join(', ')}.</p>`,
        interpret: 'For tiny arrays the difference is small; for large ones the n² versus n log n gap dominates, and merge sort stays within about 2 % of the lower bound.',
        tryit: ['Worst-case comparisons of insertion sort for n = 10?', '<div class="calc">10·9/2 = <span class="hl">45</span></div>'],
        verify: { cmp: r.map(x => x.cmp), out: r.map(x => x.out.join(',')), qd: q.depth, lb: S.lowerBound(8), av: av.map(v => Math.round(v)), lb1024: S.lowerBound(1024), srt, st }
      };
    },
    H: {
      tables: [
        { title: 'Properties', head: ['Algorithm', 'Best', 'Average', 'Worst', 'Extra space', 'Stable'], rows: [['Insertion', 'n', 'n²', 'n²', 'O(1)', 'Yes'], ['Merge', 'n log n', 'n log n', 'n log n', 'O(n)', 'Yes'], ['Quick', 'n log n', 'n log n', 'n²', 'O(log n) stack', 'No'], ['Heap', 'n log n', 'n log n', 'n log n', 'O(1)', 'No']] },
        { title: 'Average comparisons on random arrays (10 runs)', head: ['n', 'Insertion', 'Merge', 'Quick', 'Heap', '⌈log₂ n!⌉'], rows: [['16', '67', '46', '52', '81', '45'], ['256', '16 952', '1 727', '2 168', '3 308', '1 684'], ['1024', '266 062', '8 951', '11 531', '17 335', '8 770']] },
        { title: 'Sorted input, n = 256', head: ['Algorithm', 'Comparisons', 'Why'], rows: [['Insertion', '255', 'Nothing to shift'], ['Merge', '1 024', 'Left half always wins'], ['Quick, last pivot', '32 640', 'Every split is 0 | n − 1'], ['Quick, random pivot', '≈ 2 074', 'Balanced on average'], ['Heap', '3 452', 'Input order ignored']] }
      ],
      choose: { options: ['Insertion', 'Merge', 'Quick', 'Heap'], questions: [['20 items, almost sorted', [3, 1, 1, 0], [1, 0, 0, 0], 'Adaptive.'], ['Stable sort of records by date', [1, 3, 0, 0], [0, 1, 0, 0], 'Stable n log n.'], ['General in-memory sort, speed first', [0, 1, 3, 1], [0, 0, 1, 0], 'Fast average.'], ['Embedded system, no extra memory, hard deadline', [0, 0, 1, 3], [0, 0, 0, 1], 'In-place guarantee.']] }
    },
    I: {
      adv: [['Simple building blocks', 'Easy to reason about.'], ['General', 'Any ordered type.'], ['Optimal n log n', 'Merge and heap meet the bound.'], ['Composable', 'Hybrids combine strengths.']],
      dis: [['Ω(n log n) floor', 'Cannot do better by comparing.'], ['Quicksort worst case', 'Needs a good pivot.'], ['Trade-offs', 'Stable vs in-place vs fast.']],
      lim: [['Comparison model only', 'Integer keys allow linear sorts.'], ['Counts ignore cache', 'Real speed differs.'], ['In-memory', 'Huge data needs external sorting.']],
      apps: [['Databases', ''], ['Search indexes', ''], ['Deduplication', ''], ['Scheduling', '']]
    },
    J: {
      defs: [['Stable sort', `Equal keys ${kw('keep their relative order')}.`], ['In-place', `Uses ${kw('O(1)')} (or O(log n)) extra memory.`], ['Decision-tree bound', `Any comparison sort needs ${kw('log₂ n!')} comparisons in the worst case.`]],
      two: [['Why is quicksort O(n²) on sorted input with a last-element pivot?', '<p>Each partition removes one item.</p>'], ['Which of the four are stable?', '<p>Insertion and merge.</p>'], ['Best case of insertion sort?', '<p>n − 1 comparisons on sorted input.</p>']],
      five: [['Trace merge sort on 8 numbers and count comparisons.', '<p>Splits and merges.</p>'], ['Compare quicksort and heapsort.', '<p>Average speed vs guarantee, cache, stability.</p>']],
      ten: [['Describe four comparison sorts with complexities and prove the Ω(n log n) lower bound for comparison sorting.', '<p>Full answer.</p>']],
      numerical: [['⌈log₂ 8!⌉?', '<div class="calc"><span class="hl">16</span></div>'], ['Worst-case insertion comparisons for n = 100?', '<div class="calc"><span class="hl">4950</span></div>'], ['Merge sort levels for n = 1024?', '<div class="calc"><span class="hl">10</span></div>']],
      marks: '<ul class="mb-0"><li>Traces: 4.</li><li>Complexities: 3.</li><li>Lower bound: 3.</li></ul>',
      keywords: ['comparison sort', 'insertion sort', 'merge sort', 'quicksort', 'pivot', 'partition', 'heapsort', 'heapify', 'stable', 'in-place', 'adaptive', 'inversions', 'decision tree', 'log n!', 'introsort', 'Timsort']
    },
    K: [
      { t: 'mcq', q: 'Which algorithm is guaranteed O(n log n) and stable?', o: ['Merge sort', 'Quicksort', 'Heapsort', 'Insertion sort'], a: 0, why: 'Merge sort.', no: [null, 'Worst n², unstable.', 'Unstable.', 'n² worst.'] },
      { t: 'num', q: 'Worst-case comparisons for insertion sort on 10 items?', a: 45, tol: 0, why: 'n(n − 1)/2.' },
      { t: 'tf', q: 'True or false: heapsort is stable.', a: false, why: 'Swaps across the array reorder equal keys.' },
      { t: 'tf', q: 'True or false: no comparison sort can sort every input of 8 items in 15 comparisons.', a: true, why: '⌈log₂ 8!⌉ = 16.' },
      { t: 'fill', q: 'The element quicksort partitions around is the ____.', a: ['pivot'], why: 'Pivot.' },
      { t: 'mcq', q: 'Quicksort with a last-element pivot is slowest on…', o: ['already sorted input', 'random input', 'input with distinct keys', 'small arrays'], a: 0, why: 'Every split is 0 | n − 1.', no: [null, 'Average case.', 'Irrelevant.', 'Cheap anyway.'] },
      { t: 'num', q: 'How many levels of merging does merge sort use for n = 1024?', a: 10, tol: 0, why: 'log₂ 1024.' },
      { t: 'match', q: 'Match the algorithm to its strategy.', o: [['Insertion', 'Grow a sorted prefix'], ['Merge', 'Combine sorted halves'], ['Quick', 'Partition around a pivot'], ['Heap', 'Repeatedly extract the maximum']], why: 'Strategies.' },
      { t: 'scn', q: 'You must sort student records by mark while keeping alphabetical order within each mark. The records are already alphabetical. Which sort?', o: ['A stable sort such as merge sort', 'Heapsort', 'Quicksort', 'Any sort'], a: 0, why: 'Stability preserves the alphabetical order of equal marks.', no: [null, 'Unstable.', 'Unstable.', 'Only stable ones.'] },
      { t: 'order', q: 'Order the steps of heapsort.', o: ['Build a max-heap from the array', 'Swap the root with the last heap item', 'Shrink the heap by one', 'Sift the new root down', 'Repeat until the heap has one item'], why: 'Heapsort.' }
    ],
    L: { scenario: 'Explain the main comparison sorts and their limits.', model: '<p>“Comparison sorts order items by asking a ≤ b. Insertion sort grows a sorted prefix; it is stable, in place and adaptive, but takes n²/4 comparisons on average. Merge sort splits, recurses and merges for Θ(n log n) in every case and is stable, but needs O(n) extra space. Quicksort partitions around a pivot: about 1.39 n log₂ n comparisons on average and very fast in practice, but n(n − 1)/2 if the pivot is always the extreme, as with a last-element pivot on sorted input; random or median-of-three pivots avoid this. Heapsort builds a max-heap and extracts the maximum n − 1 times for an in-place O(n log n) guarantee, but is not stable. On [29, 14, 47, 8, 35, 21, 52, 3] they use 19, 17, 19 and 24 comparisons. A decision tree with 8! = 40 320 leaves has height at least 16, and in general log₂ n! = Θ(n log n), so no comparison sort beats n log n.”</p>', checklist: ['Four algorithms', 'Complexities', 'Pivot issue', 'Stable / in-place', 'Trace counts', 'Decision tree', 'log₂ n!', 'Hybrids'] },
    M: {
      myths: [['Quicksort is always O(n log n).', 'Worst case n² with bad pivots.', ''], ['O(n²) sorts are useless.', 'Insertion sort wins for small or nearly sorted input.', ''], ['A clever comparison sort could beat n log n.', 'Decision-tree bound forbids it.', ''], ['Heapsort is the fastest because it is O(n log n) in place.', 'Cache misses make it slower than quicksort.', ''], ['All sorts keep equal items in order.', 'Quick and heap do not.', '']],
      sheet: { def: 'Sort by comparing pairs; Ω(n log n).', flow: 'Choose (size, order, memory, stability) → sort → verify', points: ['Insertion: n² / adaptive / stable.', 'Merge: n log n / O(n) space / stable.', 'Quick: avg 1.39 n log n / worst n².', 'Heap: n log n / in place / unstable.', 'log₂ n! ≥ n log n − 1.44 n.', 'Libraries are hybrids.'], keywords: ['pivot', 'merge', 'heapify', 'stable'], formula: 'comparisons ≥ ⌈log₂ n!⌉' }
    }
  });
})();
