/* VisualCS content — sorting in linear time: counting sort with counts, prefix sums and a stable right-to-left placement, LSD radix sort digit by digit, bucket sort for uniform reals, why they escape the n log n comparison bound, and when they are worth it (sections A–M). Simulation: js/viz/linear-time-sorting.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('linear-time-sorting', {
    tagline: 'The n log n limit applies only to sorts that <b>compare</b>. If the keys are small integers, you can <b>count</b> them instead. <b>Counting sort</b> tallies each value and uses prefix sums to find every item’s final slot in Θ(n + k). <b>Radix sort</b> applies it digit by digit and sorts 8 three-digit numbers in 3 passes. <b>Bucket sort</b> spreads uniform reals into n buckets in expected Θ(n).',
    A: {
      what: '<p><b>Escaping the bound.</b> The Ω(n log n) decision-tree argument assumes the algorithm learns only from comparisons. If keys are integers in a known range, or have a fixed number of digits, an algorithm can use a key directly as an <b>array index</b>. A single step then reveals far more than one yes/no answer.</p><p><b>Counting sort</b> (keys 0..k):</p><ol><li><b>Count</b>: C[v] = how many items have key v. For [4, 1, 3, 4, 0, 2, 1, 4, 3, 1] with k = 4 this gives C = [1, 3, 1, 2, 3].</li><li><b>Prefix sums</b>: C[v] += C[v − 1]. Now C[v] = the number of keys ≤ v = [1, 4, 5, 7, 10], so the last key equal to v belongs at position C[v] − 1.</li><li><b>Place</b> by scanning the input <b>right to left</b>: decrement C[v] and write the item to out[C[v]]. Scanning backwards keeps equal keys in their original order, so the sort is <b>stable</b>.</li><li>Cost Θ(n + k) time and Θ(n + k) space. This is linear when k = O(n), but hopeless for 32-bit keys sorted directly (k ≈ 4 × 10⁹).</li></ol><p><b>Radix sort (LSD)</b>: sort by the least significant digit first, then the next, and so on, using a stable sort for each digit, usually counting sort with base b.</p><ul><li>[170, 45, 75, 90, 802, 24, 2, 66] takes 3 passes. After the units digit: 170 90 802 2 24 45 75 66. After the tens: 802 2 24 45 66 170 75 90. After the hundreds: 2 24 45 66 75 90 170 802.</li><li>Stability is essential: each pass must not undo the order of the earlier passes.</li><li>Cost Θ(d(n + b)) for d digits. With b = 256, 32-bit integers need 4 passes, which is linear in n.</li></ul><p><b>Bucket sort</b> (keys uniform in [0, 1)): make n buckets, put x into bucket ⌊n·x⌋, sort each bucket with insertion sort and concatenate. The expected bucket size is O(1), so the expected time is <b>Θ(n)</b>. Ten values need only 5 comparisons in total, but skewed data piles into one bucket and the time degrades to O(n²).</p>',
      why: 'When keys are small integers, digits, characters or uniformly spread values, these sorts are genuinely faster than any comparison sort — they power suffix arrays, GPU sorting, histogramming and database group-by.',
      problem: 'Sort n items faster than n log n by exploiting the structure of the keys instead of comparing them.',
      where: 'GPU radix sort, suffix-array construction, sorting IP addresses or fixed-length IDs, histogram equalisation, bucketed timers, distribution-based parallel sorts.',
      happens: 'Check the key range or digits → counting sort if k = O(n), radix sort for fixed-width integers or strings, bucket sort for uniform reals → verify stability.',
      model: '<b>Sorting post into pigeonholes:</b> a postal worker does not compare letters. They read the postcode and drop each letter straight into its slot (counting/bucket sort). For long postcodes they sort by the last character first, then the one before, keeping each pile in order (radix sort).',
      outcomes: ['Explain why non-comparison sorts escape Ω(n log n).', 'Trace counting sort with counts, prefix sums and stable placement.', 'Trace LSD radix sort and explain why stability matters.', 'Analyse bucket sort for uniform input.', 'State Θ(n + k), Θ(d(n + b)) and expected Θ(n).', 'Decide when a linear-time sort is worthwhile.']
    },
    B: {
      title: 'A million exam marks',
      story: 'An examinations office had to rank a million marks, each a whole number from 0 to 100. The general-purpose library sort took about 20 million comparisons. A developer noticed there were only 101 possible values. Counting sort tallied the marks into 101 counters, turned the counts into running totals, and wrote every mark straight into its final place: two passes over the data and a tiny table. Candidates with equal marks stayed in registration order, which the office needed for tie-breaking.',
      life: [['📮', 'Postcodes into pigeonholes', 'Buckets.'], ['🗳️', 'Tallying votes', 'Counts.'], ['📇', 'Card sorters on punched cards', 'Radix.'], ['🧺', 'Laundry sorted by colour', 'Buckets.'], ['🎟️', 'Numbered tickets into slots', 'Index by key.']],
      tech: [['GPU radix sort (CUB, Thrust)', 'Billions of keys/s', ''], ['Suffix arrays', 'Radix on ranks', ''], ['Database GROUP BY on small domains', 'Counting', ''], ['Histogram equalisation', 'Counts + prefix sums', '']],
      map: [['Pigeonhole', 'Counter C[v]', ''], ['Running total', 'Prefix sum', ''], ['Last character first', 'LSD radix', ''], ['Keeping piles in order', 'Stability', '']],
      reality: 'Mechanical card sorters of the early 20th century were radix sorters: operators fed the deck through once per column, starting from the last.'
    },
    C: {
      intro: 'Index by key instead of comparing.',
      math: `<div class="formula">counting: C[v] = #{key = v} → C[v] = Σ_{u ≤ v} → out[−−C[a[i]]] = a[i] (i from n − 1 to 0) · Θ(n + k)</div>
        <div class="formula">radix: d stable passes in base b · Θ(d(n + b)) · d = ⌈log_b(max + 1)⌉</div>
        <div class="formula">bucket: E[Σ nᵢ²] = 2n − 1 ⇒ expected Θ(n) for uniform keys · worst O(n²)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Counting sort, the building block', desc: 'Counts → prefix sums → stable placement; radix repeats it per digit.',
        nodes: [['in', 10, 80, 170, 60, 'Input keys', '0..k', 'slate'], ['c', 250, 80, 180, 60, 'Count', 'C[v]++', 'blue'], ['p', 500, 80, 180, 60, 'Prefix sums', 'C[v] = #≤v', 'green'], ['pl', 750, 80, 180, 60, 'Place', 'right to left', 'amber'], ['out', 960, 0, 130, 60, 'Sorted', 'stable', 'slate'], ['r', 960, 160, 130, 60, 'Radix', 'next digit', 'purple']],
        edges: [['in', 'c', 'n'], ['c', 'p', 'k'], ['p', 'pl', 'n'], ['pl', 'out', ''], ['pl', 'r', 'repeat']]
      },
      legend: [['blue', 'Θ(n)'], ['green', 'Θ(k)'], ['amber', 'stable'], ['purple', 'per digit']]
    },
    D: {
      intro: 'Watch counting sort tally keys into counters, turn the counts into prefix sums, and place each item right to left into its final slot. Then follow radix sort pass by pass as numbers drop into digit buckets, and bucket sort spreading real numbers over ten buckets. A final race compares work against n log₂ n. The sliders set the key range k and the base used by radix sort.',
      whatif: 'Place items left to right instead of right to left in counting sort. Is it still stable? What would that break in radix sort?',
      reality: 'Because counting is so regular, radix sort is the fastest way to sort large arrays of integers on GPUs.'
    },
    E: [
      ['Count', 'Tally each key.', 'Histogram.', 'C = [1, 3, 1, 2, 3]', 'Keys', 'Counts', 'Prefix.'],
      ['Prefix sums', 'Running totals.', 'Final slots.', 'C = [1, 4, 5, 7, 10]', 'Counts', 'Positions', 'Place.'],
      ['Place', 'Right to left, stable.', 'Output.', '0 1 1 1 2 3 3 4 4 4', 'Positions', 'Sorted', 'Digits.'],
      ['Radix', 'Stable pass per digit.', 'Wide keys.', '3 passes for ≤ 802', 'Digits', 'Sorted', 'Reals.'],
      ['Bucket', 'Spread, sort, concatenate.', 'Uniform reals.', '10 values, 5 comparisons', 'Buckets', 'Sorted', 'Compare.'],
      ['Race', 'Work vs n log n.', 'When worth it.', 'linear vs n log₂ n', 'n, k, d', 'Ops', 'Hashing.']
    ],
    F: [
      { term: 'Counting sort', alias: ['counting sort'], def: 'Count keys, prefix-sum, place.', purpose: 'Θ(n + k) for small integer keys.', how: 'C[v] as index.', example: 'Marks 0–100.', related: 'Prefix sum', deep: '<p>Stable when placing right to left.</p>' },
      { term: 'Prefix sum', alias: ['prefix sum', 'prefix sums', 'cumulative count', 'scan'], def: 'C[v] = Σ counts ≤ v.', purpose: 'Final positions.', how: 'One pass.', example: '[1, 4, 5, 7, 10].', related: 'Counting sort', deep: '<p>Parallel scan makes GPU radix sort possible.</p>' },
      { term: 'Radix sort', alias: ['radix sort', 'lsd radix sort', 'msd radix sort'], def: 'Stable sort digit by digit.', purpose: 'Fixed-width keys in linear time.', how: 'LSD: least significant first.', example: '3 passes for 3 digits.', related: 'Stable sort', deep: '<p>MSD radix recurses from the top digit, like a trie.</p>' },
      { term: 'Bucket sort', alias: ['bucket sort', 'bin sort'], def: 'Distribute into buckets, sort each.', purpose: 'Uniform reals.', how: 'Bucket ⌊n·x⌋.', example: '10 values, 5 comparisons.', related: 'Insertion sort', deep: '<p>Skewed data defeats it.</p>' },
      { term: 'Stability', alias: ['stable', 'stability'], def: 'Equal keys keep input order.', purpose: 'Required by LSD radix.', how: 'Right-to-left placement.', example: 'Ties in exam marks.', related: 'Radix sort', deep: '<p>Without it, later passes scramble earlier ones.</p>' },
      { term: 'Key range k', alias: ['key range', 'range k', 'universe size'], def: 'Largest key value.', purpose: 'Decides counting sort’s cost.', how: 'Θ(n + k).', example: 'k = 100 for marks.', related: 'Counting sort', deep: '<p>Large k → radix with smaller digits.</p>' },
      { term: 'Non-comparison sort', alias: ['non-comparison sort', 'linear-time sort', 'distribution sort'], def: 'Uses key values as indexes.', purpose: 'Beat n log n.', how: 'Outside the decision-tree model.', example: 'Radix sort.', related: 'Comparison sort', deep: '<p>Needs assumptions about keys.</p>' }
    ],
    G: function () {
      const S = VCS.sh, c = S.counting(S.CDATA, 4), r = S.radix(S.RDATA), b = S.bucket(S.BDATA), r16 = S.radix(S.RDATA, 16);
      const n = 1e6, nlog = n * Math.log2(n), rad = 4 * (n + 256);
      return {
        intro: 'Counting sort on [4, 1, 3, 4, 0, 2, 1, 4, 3, 1] (k = 4); radix sort on [170, 45, 75, 90, 802, 24, 2, 66]; bucket sort on ten reals in [0, 1).',
        steps: [
          ['Counts', `<div class="calc">C = [${c.counts.join(', ')}]</div>`],
          ['Prefix sums', `<div class="calc">C = [${c.prefix.join(', ')}] → last 4 goes to index ${c.prefix[4] - 1}</div>`],
          ['Place (right to left)', `<div class="calc">out = ${c.out.join(' ')}</div>`],
          ['Radix base 10', `<div class="calc">${r.passes.map((p, i) => `pass ${i + 1}: ${p.out.join(' ')}`).join('<br>')}</div>`],
          ['Radix base 16', `<div class="calc">${r16.d} passes (802 = 0x322)</div>`],
          ['Bucket', `<div class="calc">non-empty buckets: ${b.buckets.filter(x => x.length).map(x => '[' + x.join(', ') + ']').join(' ')} → ${b.cmp} comparisons</div>`],
          ['Scale', `<div class="calc">n = 10⁶ 32-bit keys: radix base 256 ≈ ${(rad / 1e6).toFixed(1)} M operations vs n log₂ n ≈ ${(nlog / 1e6).toFixed(1)} M comparisons</div>`]
        ],
        result: '<p>All three produce sorted output without comparing keys against each other (except inside the small buckets).</p>',
        interpret: 'The speed comes from assumptions: bounded integers, fixed digits, or uniform spread. Break the assumption and the advantage disappears.',
        tryit: ['Passes to radix-sort 32-bit keys in base 2¹⁶?', '<div class="calc"><span class="hl">2</span></div>'],
        verify: { counts: c.counts, prefix: c.prefix, out: c.out, passes: r.passes.map(p => p.out), d16: r16.d, bout: b.out, bcmp: b.cmp }
      };
    },
    H: {
      tables: [
        { title: 'Linear-time sorts', head: ['Sort', 'Time', 'Space', 'Stable', 'Assumption'], rows: [['Counting', 'Θ(n + k)', 'Θ(n + k)', 'Yes', 'Integers 0..k, k = O(n)'], ['Radix (LSD)', 'Θ(d(n + b))', 'Θ(n + b)', 'Yes', 'd digits in base b'], ['Bucket', 'expected Θ(n)', 'Θ(n)', 'If bucket sort is', 'Uniform keys']] },
        { title: 'Radix passes for 32-bit keys', head: ['Base b', 'Bits per pass', 'Passes d', 'Counter table'], rows: [['2', '1', '32', '2'], ['16', '4', '8', '16'], ['256', '8', '4', '256'], ['65 536', '16', '2', '65 536']] },
        { title: 'When to use which', head: ['Data', 'Best choice', 'Why'], rows: [['Marks 0–100, n = 10⁶', 'Counting', 'k ≪ n'], ['10⁸ 64-bit IDs', 'Radix', 'Fixed width'], ['Uniform floats', 'Bucket', 'Even spread'], ['Arbitrary strings, small n', 'Comparison sort', 'No exploitable structure']] }
      ],
      choose: { options: ['Counting', 'Radix', 'Bucket', 'Comparison sort'], questions: [['Ages of 5 million people', [3, 1, 0, 0], [1, 0, 0, 0], 'k ≈ 120.'], ['200 million 32-bit integers on a GPU', [0, 3, 0, 1], [0, 1, 0, 0], 'Radix.'], ['Uniform random doubles in [0, 1)', [0, 1, 3, 1], [0, 0, 1, 0], 'Buckets.'], ['50 customer records by surname', [0, 0, 0, 3], [0, 0, 0, 1], 'Small n.']] }
    },
    I: {
      adv: [['Linear time', 'Beats n log n.'], ['Stable', 'Counting and LSD radix.'], ['Predictable', 'No bad pivots.'], ['Parallel-friendly', 'Prefix sums scale.']],
      dis: [['Needs key structure', 'Integers, digits, uniformity.'], ['Extra memory', 'Output array and counters.'], ['Large k is costly', 'Counting needs k counters.']],
      lim: [['Not general', 'No user comparator.'], ['Cache behaviour', 'Scattered writes.'], ['Bucket worst case', 'Skew → O(n²).']],
      apps: [['GPU sorting', ''], ['Suffix arrays', ''], ['Histograms', ''], ['Database grouping', '']]
    },
    J: {
      defs: [['Counting sort', `Sort by ${kw('counting')} occurrences and using prefix sums as positions.`], ['Radix sort', `${kw('Stable')} sort digit by digit, least significant first.`], ['Bucket sort', `Distribute into ${kw('buckets')}, sort each, concatenate.`]],
      two: [['Why does counting sort place right to left?', '<p>To be stable.</p>'], ['Why is radix sort not bound by Ω(n log n)?', '<p>It never compares keys.</p>'], ['When does bucket sort degrade?', '<p>Keys cluster in few buckets.</p>']],
      five: [['Trace counting sort on a 10-element array.', '<p>Counts, prefix sums, placement.</p>'], ['Trace LSD radix sort and explain stability.', '<p>Passes.</p>']],
      ten: [['Explain how linear-time sorting escapes the comparison lower bound; describe counting, radix and bucket sort with complexities and limitations.', '<p>Full answer.</p>']],
      numerical: [['Passes for 6-digit decimal keys?', '<div class="calc"><span class="hl">6</span></div>'], ['Counting sort cost for n = 1000, k = 50?', '<div class="calc"><span class="hl">Θ(1050)</span></div>'], ['Radix base 256, 64-bit keys: passes?', '<div class="calc"><span class="hl">8</span></div>']],
      marks: '<ul class="mb-0"><li>Counting trace: 4.</li><li>Radix: 3.</li><li>Bounds: 3.</li></ul>',
      keywords: ['counting sort', 'prefix sum', 'stable', 'radix sort', 'LSD', 'MSD', 'digit', 'base', 'bucket sort', 'uniform', 'key range', 'Θ(n + k)', 'Θ(d(n + b))', 'non-comparison', 'lower bound']
    },
    K: [
      { t: 'mcq', q: 'Counting sort runs in…', o: ['Θ(n + k)', 'Θ(n log n)', 'Θ(n²)', 'Θ(k log n)'], a: 0, why: 'Count, prefix, place.', no: [null, 'Comparison.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: LSD radix sort works with any per-digit sort, stable or not.', a: false, why: 'Must be stable.' },
      { t: 'num', q: 'Counts C = [1, 3, 1, 2, 3]. What is the prefix sum C[2]?', a: 5, tol: 0, why: '1 + 3 + 1.' },
      { t: 'fill', q: 'Counting sort places items scanning from right to left so that it is ____.', a: ['stable'], why: 'Stable.' },
      { t: 'num', q: 'How many radix passes in base 10 for keys up to 802?', a: 3, tol: 0, why: 'Three digits.' },
      { t: 'tf', q: 'True or false: radix sort contradicts the Ω(n log n) lower bound.', a: false, why: 'The bound only covers comparison sorts.' },
      { t: 'mcq', q: 'Bucket sort is expected linear when the keys are…', o: ['uniformly distributed', 'all equal', 'sorted', 'strings'], a: 0, why: 'O(1) per bucket.', no: [null, 'One bucket → n².', 'Irrelevant.', 'Need a mapping.'] },
      { t: 'match', q: 'Match the sort to its assumption.', o: [['Counting', 'Small integer range'], ['Radix', 'Fixed number of digits'], ['Bucket', 'Uniform spread'], ['Merge', 'Only comparisons']], why: 'Assumptions.' },
      { t: 'scn', q: 'You must sort 10⁸ 64-bit user IDs quickly. Counting sort is proposed. Problem?', o: ['k ≈ 1.8 × 10¹⁹ counters; use radix sort instead', 'Counting sort is unstable', 'IDs cannot be counted', 'No problem'], a: 0, why: 'Range too large; radix with base 2¹⁶ needs 4 passes.', no: [null, 'It is stable.', 'They can.', 'Memory.'] },
      { t: 'order', q: 'Order the steps of counting sort.', o: ['Allocate counters 0..k', 'Count each key', 'Turn counts into prefix sums', 'Scan input right to left', 'Write each item to its slot'], why: 'Procedure.' }
    ],
    L: { scenario: 'Explain how to sort faster than n log n.', model: '<p>“The Ω(n log n) bound applies only to comparison sorts. If keys are integers in 0..k, counting sort tallies them, converts counts to prefix sums giving each key’s last position, and places items right to left so equal keys stay in order — Θ(n + k). For [4, 1, 3, 4, 0, 2, 1, 4, 3, 1] counts [1, 3, 1, 2, 3] become [1, 4, 5, 7, 10]. Radix sort applies a stable counting sort digit by digit from the least significant: [170, 45, 75, 90, 802, 24, 2, 66] sorts in three passes, Θ(d(n + b)). Bucket sort maps uniform reals to n buckets and sorts each, expected Θ(n). They are faster when the assumptions hold, but use extra memory and fail on wide ranges or skew.”</p>', checklist: ['Bound applies to comparisons', 'Counting steps', 'Prefix sums', 'Stability', 'Radix passes', 'Bucket expectation', 'Complexities', 'Limits'] },
    M: {
      myths: [['Nothing can sort faster than n log n.', 'Only comparison sorts are bound.', ''], ['Counting sort is always best for integers.', 'Not when k ≫ n.', ''], ['Radix sort can use any digit sort.', 'Must be stable.', ''], ['Bucket sort is always linear.', 'Expected, for uniform input.', ''], ['Linear sorts need no extra memory.', 'They need Θ(n + k).', '']],
      sheet: { def: 'Use key values as indexes; skip comparisons.', flow: 'Count → prefix → place (stable) · radix: repeat per digit · bucket: spread, sort, join', points: ['Counting Θ(n + k).', 'Prefix sum = last slot + 1.', 'Right-to-left = stable.', 'Radix Θ(d(n + b)).', 'Bucket expected Θ(n).', 'Assumptions matter.'], keywords: ['counting', 'prefix', 'radix', 'bucket'], formula: 'Θ(d(n + b))' }
    }
  });
})();
