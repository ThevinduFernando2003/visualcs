/* VisualCS content — two pointers, sliding windows and prefix sums: pair sums in a sorted array, longest window without repeats, shortest window reaching a target, range sums in O(1), counting subarrays with a hash map of prefix sums (negatives allowed), and 2-D prefix sums (sections A–M). Simulation: js/viz/two-pointers-prefix-sums.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('two-pointers-prefix-sums', {
    tagline: 'Three patterns turn many O(n²) scans of an array into O(n). <b>Two pointers</b> move inwards from both ends of a sorted array, and finding 5 + 56 = 61 takes 4 steps instead of checking 55 pairs. A <b>sliding window</b> grows on the right and shrinks on the left, so each element enters and leaves once. <b>Prefix sums</b> store running totals, which makes any range sum a single subtraction. Combined with a hash map, they count the 4 subarrays of [3, 4, −7, 1, 3, 3, 1, −4] that sum to 7 in one pass.',
    A: {
      what: '<p>These patterns replace a nested loop with a single pass by keeping a small amount of state.</p><ul><li><b>Two pointers (opposite ends):</b> on a sorted array, i starts at the left and j at the right. If a[i] + a[j] is too small, i++ (only a larger left value can help). If it is too large, j−−. Each step rules out a whole row or column of pairs, so the pass is O(n).</li><li><b>Sliding window (same direction):</b> lo and hi bound a window. Extend hi; while the window breaks a rule (a repeated character, or a sum that is already big enough), move lo. Each index enters and leaves at most once, so the total is O(n).</li><li><b>Prefix sums:</b> P[0] = 0 and P[i+1] = P[i] + a[i], so sum(a[l..r]) = P[r+1] − P[l] in O(1). A subarray sums to k exactly when two prefix sums differ by k. Counting earlier prefix sums in a hash map therefore counts such subarrays in O(n), even with negative numbers. The 2-D version answers rectangle sums with four lookups.</li></ul>',
      why: 'Array and string problems with “pair”, “contiguous”, “window” or “range” in them are everywhere: running totals in dashboards, rate limits over the last minute, finding duplicates in a stream, image box filters, and interview-style questions. The naive approach is quadratic; these patterns are linear.',
      problem: 'Answer pair, window and range questions on an array in linear time instead of checking all O(n²) pairs or ranges.',
      where: 'Analytics (moving sums and averages), network monitoring over sliding time windows, text processing (longest run without repeats), image processing (summed-area tables for box blurs and face-detection features), and database window functions.',
      happens: 'Two pointers: start at both ends → compare the sum with the target → move the pointer that can fix it. Window: extend right → shrink left while invalid → record the best. Prefix sums: one pass of running totals → each query is one subtraction → count pairs of equal (P − k, P) with a hash map.',
      model: '<b>Ribbon and two hands:</b> two hands slide along a ribbon. For a window, the right hand moves forward and the left hand catches up whenever the piece between them breaks a rule, and neither hand ever moves back. Prefix sums are the distance marks on a tape measure: the length of any piece is the difference of two marks.',
      outcomes: ['Use opposite-end pointers on sorted arrays and justify each move.', 'Write a sliding window with a validity rule and explain why it is O(n).', 'Build prefix sums and answer range sums in O(1).', 'Count subarrays with a given sum using a hash map, with negatives.', 'Use 2-D prefix sums for rectangle queries.', 'Know when a window fails (negative numbers) and what to use instead.']
    },
    B: {
      title: 'The dashboard that recomputed everything',
      story: 'A metrics dashboard showed “requests in any chosen period” by re-adding every minute in the period on each click. With a year of per-minute data and many users, it ground to a halt. The fix was to store a running total for every minute once. Any period’s count became the difference of two stored totals, and the page answered instantly. A rolling “last 5 minutes” alert used a sliding window instead, adding the newest minute and subtracting the oldest.',
      life: [['📏', 'Tape-measure marks', 'Range = difference of prefix sums.'], ['🪟', 'A train window passing scenery', 'Sliding window.'], ['🤝', 'Two people walking towards each other', 'Two pointers.'], ['🧾', 'Running bank balance', 'Prefix sum.'], ['⏱️', 'Last-minute request counter', 'Window sum.']],
      tech: [['SQL window functions', 'SUM() OVER (ORDER BY … ROWS …)', ''], ['itertools.accumulate / numpy.cumsum', 'Prefix sums', ''], ['Summed-area tables', 'Box filters in image processing', ''], ['Rate limiters', 'Sliding-window counters', '']],
      map: [['Tape-measure mark', 'P[i]', ''], ['Length of a piece', 'P[r+1] − P[l]', ''], ['Window frame', '[lo, hi]', ''], ['Hand that catches up', 'lo++', '']],
      reality: 'Shrinking a window by sum only works when every number is positive; with negatives, use prefix sums and a hash map (or a monotonic deque for some variants).'
    },
    C: {
      intro: 'Each element is touched a constant number of times: that is the whole trick.',
      math: `<div class="formula">two pointers (sorted): s = a[i] + a[j]; s &lt; T → i++; s &gt; T → j−− · at most n − 1 moves</div>
        <div class="formula">prefix: P[0] = 0, P[i+1] = P[i] + a[i] · sum(l..r) = P[r+1] − P[l] · #subarrays with sum k = Σ count(P_j − k) over earlier prefixes</div>
        <div class="formula">2-D: S(r1..r2, c1..c2) = P[r2+1][c2+1] − P[r1][c2+1] − P[r2+1][c1] + P[r1][c1]</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Three linear-time patterns', desc: 'Pointers converge, windows slide, prefix sums subtract.',
        nodes: [['a', 20, 70, 160, 60, 'Array', 'n values', 'slate'], ['tp', 270, 10, 230, 56, 'Two pointers', 'sorted; pairs', 'blue'], ['sw', 270, 80, 230, 56, 'Sliding window', 'contiguous; rule', 'green'], ['ps', 270, 150, 230, 50, 'Prefix sums', 'ranges; counts', 'purple'], ['o1', 600, 10, 220, 56, 'O(n) instead of O(n²)', 'each move rules out many', 'amber'], ['o2', 600, 120, 220, 56, 'O(1) per query', 'after O(n) setup', 'amber'], ['hm', 900, 120, 180, 56, '+ hash map', 'count sum = k', 'red']],
        edges: [['a', 'tp', ''], ['a', 'sw', ''], ['a', 'ps', ''], ['tp', 'o1', ''], ['sw', 'o1', ''], ['ps', 'o2', ''], ['o2', 'hm', '']]
      },
      legend: [['blue', 'Two pointers'], ['green', 'Window'], ['purple', 'Prefix sums'], ['red', 'With hashing']]
    },
    D: {
      intro: 'Find two numbers that add up to a target by walking two pointers inwards. Slide a window over a string to find the longest stretch without a repeated letter. Shrink a window to find the shortest run reaching a sum. Build prefix sums, answer range sums, and count subarrays that sum to k with a hash map. The slider sets the target for the pair search.',
      whatif: 'Set the target to 100. Do the pointers ever meet a valid pair, and how many steps does it take to be sure there is none?',
      reality: 'Real streaming systems keep window sums per time bucket so that both adding and expiring are O(1).'
    },
    E: [
      ['Two pointers', 'Move the end that can fix the sum.', 'Pair sum in O(n).', '61: 93 → 74 → 58 → 61 (4 steps)', 'Sorted array', 'Pair', 'Window.'],
      ['Longest window', 'Extend; jump lo past the repeat.', 'No repeated letters.', '“abcabcbbxyzab” → “bxyza” (5)', 'String', 'Best window', 'Shortest.'],
      ['Shortest window', 'Shrink while sum ≥ S.', 'Minimum length.', 'S = 15 → [1, 5, 9], length 3', 'Positive array', 'Length', 'Prefix.'],
      ['Prefix sums', 'Running totals.', 'O(1) range sums.', 'sum(a[2..6]) = P[7] − P[2] = 25 − 4 = 21', 'Array', 'P', 'Count.'],
      ['Count with a hash map', 'Look up P − k.', 'Works with negatives.', 'k = 7 → 4 subarrays', 'Array, k', 'Count', '2-D.'],
      ['2-D prefix sums', 'Inclusion–exclusion.', 'Rectangle sums.', '2 × 2 block = 11', 'Grid', 'Sums', 'Use.']
    ],
    F: [
      { term: 'Two pointers', alias: ['two pointers', 'two-pointer', 'opposite pointers', 'meet in the middle pointers'], def: 'Two indices moving through an array, often from opposite ends of a sorted array.', purpose: 'Pair questions in O(n).', how: 'Too small → left++, too big → right−−.', example: '5 + 56 = 61 after 4 steps.', related: 'Sliding window', deep: '<p>Each move discards every pair using the abandoned element, which is why no pair is missed.</p>' },
      { term: 'Sliding window', alias: ['sliding window', 'window', 'caterpillar', 'variable window'], def: 'A contiguous range [lo, hi] that grows on the right and shrinks on the left.', purpose: 'Best contiguous range under a rule.', how: 'Extend hi; while invalid, advance lo.', example: 'Longest run without repeats: “bxyza”.', related: 'Two pointers', deep: '<p>The rule must be monotone: shrinking a valid window keeps it valid (or growing an invalid one keeps it invalid).</p>' },
      { term: 'Prefix sum', alias: ['prefix sum', 'cumulative sum', 'running total', 'cumsum', 'scan'], def: 'P[i] = sum of the first i elements.', purpose: 'O(1) range sums.', how: 'P[i+1] = P[i] + a[i].', example: 'P = [0, 3, 4, 8, 9, 14, 23, …].', related: 'Range sum', deep: '<p>Updates are O(n) to repair; for frequent updates use a Fenwick tree.</p>' },
      { term: 'Range sum query', alias: ['range sum', 'range query', 'interval sum', 'subarray sum'], def: 'The sum of a[l..r].', purpose: 'Totals over periods.', how: 'P[r+1] − P[l].', example: 'a[2..6] = 21.', related: 'Prefix sum', deep: '<p>The same subtraction works for any group operation with an inverse (sums, XOR), not for min or max.</p>' },
      { term: 'Prefix-sum hash map', alias: ['subarray sum equals k', 'prefix hash map', 'count subarrays', 'hash of prefix sums'], def: 'Counting earlier prefix sums equal to P − k.', purpose: 'Count subarrays with sum k, negatives allowed.', how: 'Map starts {0: 1}; add count[P − k], then count[P]++.', example: '4 subarrays sum to 7.', related: 'Prefix sum', deep: '<p>Runs in O(n) expected time with O(n) memory.</p>' },
      { term: '2-D prefix sum', alias: ['2d prefix sum', 'summed area table', 'integral image', 'rectangle sum'], def: 'P[i][j] = sum of the top-left i × j block.', purpose: 'Rectangle sums in O(1).', how: 'Inclusion–exclusion of four corners.', example: '2 × 2 block = 11.', related: 'Prefix sum', deep: '<p>Called a summed-area table or integral image in graphics and vision.</p>' },
      { term: 'Monotone window rule', alias: ['monotone condition', 'window validity', 'positive numbers condition'], def: 'A rule that stays satisfied (or unsatisfied) as a window grows or shrinks.', purpose: 'Makes the window pattern correct.', how: 'Check it before coding a window.', example: 'Sum ≥ S is monotone only for positive numbers.', related: 'Sliding window', deep: '<p>With negatives, a longer window can have a smaller sum, so shrinking can skip answers.</p>' }
    ],
    G: function () {
      const Q = VCS.tq, A = Q.SORTED, ps = Q.pairSum(A, 61), lu = Q.longestUnique('abcabcbbxyzab'), mw = Q.minWindow(Q.ARR, 15), P = Q.prefix(Q.ARR), C = [3, 4, -7, 1, 3, 3, 1, -4], ck = Q.countSumK(C, 7), M = [[3, 0, 1, 4], [5, 6, 3, 2], [1, 2, 0, 1], [4, 1, 0, 1]], P2 = Q.prefix2D(M);
      return {
        intro: `Sorted [${A.join(', ')}], target 61; string “abcabcbbxyzab”; array [${Q.ARR.join(', ')}]; signed array [${C.join(', ')}], k = 7; a 4 × 4 grid.`,
        steps: [
          ['Two pointers for 61', `<div class="calc">${ps.trace.map(([i, j, s]) => `a[${i}] + a[${j}] = ${A[i]} + ${A[j]} = ${s}${s > 61 ? ' → j−−' : s < 61 ? ' → i++' : ' ✓'}`).join('<br>')} · ${ps.trace.length} steps vs ${A.length * (A.length - 1) / 2} pairs</div>`],
          ['Longest window without repeats', `<div class="calc">window jumps past each repeat → “<span class="hl">${lu.best}</span>” (length ${lu.best.length}, starting at ${lu.at})</div>`],
          ['Shortest window with sum ≥ 15', `<div class="calc">best a[${mw.best[0]}..${mw.best[1]}] = ${Q.ARR.slice(mw.best[0], mw.best[1] + 1).join(' + ')} = ${Q.ARR.slice(mw.best[0], mw.best[1] + 1).reduce((s, x) => s + x, 0)} → length <span class="hl">${mw.len}</span> · ${mw.moves} pointer moves for n = ${Q.ARR.length}</div>`],
          ['Prefix sums', `<div class="calc">P = [${P.join(', ')}] · sum(a[2..6]) = P[7] − P[2] = ${P[7]} − ${P[2]} = <span class="hl">${Q.rangeSum(P, 2, 6)}</span></div>`],
          ['Count subarrays with sum 7', `<div class="calc">${ck.trace.map(([i, p, add]) => `i ${i}: P = ${p}, earlier P − 7 = ${p - 7} seen ${add}×`).join('<br>')} → <span class="hl">${ck.count}</span> subarrays</div>`],
          ['2-D prefix sums', `<div class="calc">block rows 1–2, cols 1–2 = 6 + 3 + 2 + 0 = <span class="hl">${Q.rect(P2, 1, 1, 2, 2)}</span> from four table lookups</div>`]
        ],
        result: `<p>Pair (${A[ps.pair[0]]}, ${A[ps.pair[1]]}); longest unique run “${lu.best}”; shortest window ${mw.len}; range sum ${Q.rangeSum(P, 2, 6)}; ${ck.count} subarrays sum to 7; rectangle ${Q.rect(P2, 1, 1, 2, 2)}.</p>`,
        interpret: 'Every answer came from one pass (plus a table), because each step either rules out many candidates or reuses stored totals.',
        tryit: ['Prefix sums P = [0, 4, 6, 13, 15]. What is the sum of the elements at indices 1 to 3?', '<div class="calc">P[4] − P[1] = 15 − 4 = <span class="hl">11</span></div>'],
        verify: { pair: ps.pair, steps: ps.trace.length, unique: lu.best, win: [mw.best, mw.len], range: Q.rangeSum(P, 2, 6), count: ck.count, rect: Q.rect(P2, 1, 1, 2, 2) }
      };
    },
    H: {
      tables: [
        { title: 'Which pattern?', head: ['Question', 'Pattern', 'Needs', 'Time'], rows: [['Pair with sum T', 'Two pointers', 'Sorted array', 'O(n)'], ['Pair with sum T, unsorted', 'Hash set', 'Hashable values', 'O(n) expected'], ['Longest/shortest contiguous run with a rule', 'Sliding window', 'Monotone rule', 'O(n)'], ['Many range sums, no updates', 'Prefix sums', 'Invertible operation', 'O(1) per query'], ['Count subarrays with sum k', 'Prefix sums + hash map', '—', 'O(n) expected'], ['Range sums with updates', 'Fenwick / segment tree', '—', 'O(log n)']] },
        { title: 'Naive versus linear (n = 10⁵)', head: ['Task', 'Naive', 'Pattern'], rows: [['All pairs', '≈ 5 × 10⁹ checks', '≈ 10⁵ moves'], ['All subarray sums', '≈ 5 × 10⁹ sums', '10⁵ prefix entries'], ['10⁵ range queries', '≈ 5 × 10⁹ additions', '10⁵ subtractions']] }
      ],
      choose: { options: ['Two pointers', 'Sliding window', 'Prefix sums (+ hash map)'], questions: [['Is it about a pair of elements in a sorted array?', [3, 0, 0], [0, 1, 1], 'Opposite ends.'], ['Is it about the best contiguous run under a rule?', [0, 3, 0], [1, 0, 1], 'Window.'], ['Are there many range-sum queries?', [0, 0, 3], [1, 1, 0], 'O(1) each.'], ['Can the numbers be negative?', [0, 0, 2], [1, 2, 0], 'Windows on sums need positives.']] }
    },
    I: {
      adv: [['Linear time', 'From O(n²) to O(n).'], ['Constant extra memory', 'Pointers and windows.'], ['O(1) queries', 'Prefix sums after setup.'], ['Simple code', 'A few lines each.']],
      dis: [['Preconditions', 'Sorted data or monotone rules.'], ['Off-by-one risk', 'P has n + 1 entries.'], ['Static data', 'Prefix sums break on updates.']],
      lim: [['Negatives break sum windows', 'Use hash maps.'], ['Min/max ranges', 'Not invertible: use sparse tables or deques.'], ['Overflow', 'Large running totals need wide integers.']],
      apps: [['Moving totals and averages', ''], ['Rate limiting', ''], ['Image box filters', ''], ['Text and log analysis', '']]
    },
    J: {
      defs: [['Two pointers', `Two indices that move to ${kw('rule out')} many candidates per step.`], ['Sliding window', `A ${kw('contiguous')} range grown right and shrunk left.`], ['Prefix sum', `A running total; range sum = ${kw('difference')} of two.`]],
      two: [['Why is the two-pointer pair search correct?', '<p>If a[i] + a[j] &lt; T, a[i] pairs with nothing ≤ a[j], so i can move; symmetric for j.</p>'], ['Why is a sliding window O(n)?', '<p>lo and hi each only move forward, at most n times each.</p>'], ['Why does a hash map count subarrays with sum k?', '<p>sum(l..r) = k ⇔ P[r+1] − P[l] = k, so count earlier prefixes equal to P − k.</p>']],
      five: [['Find the shortest subarray of [3, 1, 4, 1, 5, 9, 2, 6, 5, 3] with sum ≥ 15.', '<p>Window shrinks to [1, 5, 9] = 15: length 3.</p>'], ['Count subarrays of [3, 4, −7, 1, 3, 3, 1, −4] with sum 7.', '<p>Prefix sums 3, 7, 0, 1, 4, 7, 8, 4 with map lookups → 4.</p>']],
      ten: [['Explain the two-pointer, sliding-window and prefix-sum techniques with examples, correctness arguments and complexity.', '']],
      numerical: [['P = [0, 2, 7, 9, 15]: sum of a[1..3]?', '<div class="calc">15 − 2 = <span class="hl">13</span></div>'], ['n = 1 000: pairs checked naively?', '<div class="calc">1000 × 999 / 2 = <span class="hl">499 500</span></div>'], ['Window pattern on n = 1 000: maximum pointer moves?', '<div class="calc">2n = <span class="hl">2 000</span></div>']],
      marks: '<ul class="mb-0"><li>Two pointers: 3.</li><li>Sliding window: 3.</li><li>Prefix sums and hashing: 3.</li><li>Preconditions: 1.</li></ul>',
      keywords: ['two pointers', 'sorted', 'sliding window', 'contiguous', 'monotone rule', 'prefix sum', 'range sum', 'P[r+1] − P[l]', 'hash map', 'subarray sum k', '2-D prefix sum', 'O(n)']
    },
    K: [
      { t: 'mcq', q: 'In a sorted array, a[i] + a[j] is smaller than the target. Which move is correct?', o: ['i++', 'j−−', 'Both move', 'Restart from the middle'], a: 0, why: 'Only a larger left value can help.', no: [null, 'That makes the sum smaller.', 'Can skip the answer.', 'Unnecessary.'] },
      { t: 'tf', q: 'True or false: the shrink-while-sum-≥-S window works even when the array has negative numbers.', a: false, why: 'Negatives break monotonicity.' },
      { t: 'fill', q: 'With prefix sums, sum(a[l..r]) = P[r + 1] − P[____].', a: ['l'], why: 'Subtract the total before l.' },
      { t: 'num', q: 'P = [0, 5, 8, 14, 20, 21]. What is the sum of a[2..4]?', a: 13, tol: 0.001, why: 'P[5] − P[2] = 21 − 8.' },
      { t: 'mcq', q: 'Counting subarrays with sum k when values can be negative is best done with…', o: ['Prefix sums and a hash map', 'A sliding window', 'Two pointers from both ends', 'Sorting the array first'], a: 0, why: 'O(n) expected.', no: [null, 'Needs positives.', 'Needs sorted pairs.', 'Destroys contiguity.'] },
      { t: 'order', q: 'Order the sliding-window loop for “longest run without repeats”.', o: ['Extend hi by one character', 'If the character was seen inside the window, move lo past its last position', 'Record the character’s position', 'Update the best length'], why: 'Window loop.' },
      { t: 'tf', q: 'True or false: a 2-D prefix-sum table answers any rectangle sum with four lookups.', a: true, why: 'Inclusion–exclusion.' },
      { t: 'match', q: 'Match the question to the pattern.', o: [['Two numbers summing to T in a sorted list', 'Two pointers'], ['Longest substring with at most 2 distinct letters', 'Sliding window'], ['Thousands of range-sum queries', 'Prefix sums'], ['Rectangle sums in an image', '2-D prefix sums']], why: 'Patterns.' },
      { t: 'scn', q: 'A rate limiter must know how many requests arrived in the last 60 seconds, updated every second. Which idea fits?', o: ['A sliding window: add the newest second, drop the oldest', 'Recount all requests each second', 'Sort the timestamps each second', 'Binary search on the answer'], a: 0, why: 'O(1) per update.', no: [null, 'O(n) per second.', 'Unnecessary.', 'No monotone answer.'] },
      { t: 'mcq', q: 'How many pairs (i < j) does a naive pair search check in an array of 11 elements?', o: ['55', '11', '121', '110'], a: 0, why: '11 × 10 / 2.', no: [null, 'Too few.', 'Counts ordered pairs with i = j.', 'Counts each pair twice.'] }
    ],
    L: { scenario: 'Explain how you would count the subarrays whose sum is exactly k, and why a sliding window is not enough.', model: '<p>“A subarray a[l..r] sums to k exactly when two prefix sums differ by k: P[r+1] − P[l] = k. So I make one pass keeping the running total P and a hash map of how many times each earlier prefix sum has appeared, starting with {0: 1}. At each position I add the count of P − k to the answer, then record P. On [3, 4, −7, 1, 3, 3, 1, −4] with k = 7 that finds 4 subarrays in O(n) expected time. A sliding window that shrinks while the sum is at least k relies on sums growing as the window grows, which needs positive numbers. Here the −7 breaks that, so a window would miss answers. For pair sums in a sorted array I’d use two pointers instead, and for many range queries plain prefix sums give O(1) per query.”</p>', checklist: ['Prefix identity', 'Hash map of counts', 'Start with {0: 1}', 'O(n)', 'Why windows fail', 'Other patterns'] },
    M: {
      myths: [['Sliding windows work on any array.', 'Sum windows need non-negative numbers.', ''], ['Two pointers work on unsorted arrays.', 'The opposite-end version needs sorted data.', ''], ['Prefix sums handle updates cheaply.', 'An update changes O(n) entries; use a Fenwick tree.', ''], ['Prefix sums work for range minimum.', 'Min has no inverse; use a sparse table.', ''], ['The window is O(n²) because of the inner loop.', 'lo only moves forward: O(n) total.', '']],
      sheet: { def: 'Linear-time patterns for pairs, windows and ranges.', flow: 'sorted pair → two pointers · contiguous rule → window · many ranges → prefix sums · count sum k → prefix + hash map', points: ['Too small → i++, too big → j−−.', 'Window: extend right, shrink left.', 'P[r+1] − P[l].', 'Map starts {0: 1}.', '2-D: four corners.', 'Negatives break sum windows.'], keywords: ['two pointers', 'sliding window', 'prefix sum', 'hash map', 'O(n)'] }
    }
  });
})();
