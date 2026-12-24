/* VisualCS content — parallel divide-and-conquer: multithreaded matrix multiplication (parallel loops, recursive and Strassen), parallel merge sort with a serial merge (parallelism Θ(lg n)) and with the divide-and-conquer P-MERGE (span Θ(lg² n) per merge, Θ(lg³ n) overall), parallel quicksort, reduction trees and parallel prefix scan (Hillis–Steele and Blelloch) (sections A–M). Simulation: js/viz/parallel-divide-and-conquer.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const lg = n => Math.log2(n);
  /** Binary search: first index in T[p..r] with T[i] >= x (returns r + 1 if none). */
  const bsearch = (x, T, p, r) => { let lo = p, hi = Math.max(p, r + 1), steps = 0; while (lo < hi) { steps++; const m = (lo + hi) >> 1; if (x <= T[m]) hi = m; else lo = m + 1; } return [hi, steps + 1]; };
  /** P-MERGE (CLRS): merges T[p1..r1], T[p2..r2] into A[p3..]; returns {work, span, maxShare}. */
  function pmerge(T, p1, r1, p2, r2, A, p3) {
    let n1 = r1 - p1 + 1, n2 = r2 - p2 + 1;
    if (n1 < n2) { [p1, p2] = [p2, p1]; [r1, r2] = [r2, r1]; [n1, n2] = [n2, n1]; }
    if (n1 === 0) return { work: 1, span: 1, share: 0 };
    const q1 = (p1 + r1) >> 1, [q2, bs] = bsearch(T[q1], T, p2, r2), q3 = p3 + (q1 - p1) + (q2 - p2); A[q3] = T[q1];
    const L = pmerge(T, p1, q1 - 1, p2, q2 - 1, A, p3), R = pmerge(T, q1 + 1, r1, q2, r2, A, q3 + 1);
    const n = n1 + n2, share = Math.max((q1 - p1) + (q2 - p2), (r1 - q1) + (r2 - q2 + 1)) / n;
    return { work: bs + 1 + L.work + R.work, span: bs + 1 + Math.max(L.span, R.span), share: Math.max(share, L.share, R.share) };
  }
  /** Parallel merge sort: v1 (serial merge) or v2 (P-MERGE). Returns sorted array, work, span. */
  function msort(a, v2) { const go = arr => { const n = arr.length; if (n <= 1) return { s: arr.slice(), work: 1, span: 1 }; const L = go(arr.slice(0, n >> 1)), R = go(arr.slice(n >> 1)); let mw, ms, out; if (!v2) { out = []; let i = 0, j = 0; while (i < L.s.length || j < R.s.length) out.push(j >= R.s.length || (i < L.s.length && L.s[i] <= R.s[j]) ? L.s[i++] : R.s[j++]); mw = ms = n; } else { const T = L.s.concat(R.s); out = Array(n); const m = pmerge(T, 0, L.s.length - 1, L.s.length, n - 1, out, 0); mw = m.work; ms = m.span; } return { s: out, work: L.work + R.work + mw, span: Math.max(L.span, R.span) + ms }; }; return go(a); }
  /** Reduction tree: n − 1 ops, ⌈lg n⌉ levels. */
  function reduce(a, op = (x, y) => x + y) { let level = a.slice(), steps = 0, ops = 0; const levels = [level]; while (level.length > 1) { const nx = []; for (let i = 0; i < level.length; i += 2) { if (i + 1 < level.length) { nx.push(op(level[i], level[i + 1])); ops++; } else nx.push(level[i]); } level = nx; levels.push(level); steps++; } return { value: level[0], ops, steps, levels }; }
  /** Hillis–Steele inclusive scan: lg n steps, n lg n work. */
  function scanHS(a) { let x = a.slice(), ops = 0, steps = 0; const snaps = [x.slice()]; for (let d = 1; d < x.length; d *= 2) { const y = x.slice(); for (let i = d; i < x.length; i++) { y[i] = x[i - d] + x[i]; ops++; } x = y; steps++; snaps.push(x.slice()); } return { out: x, ops, steps, snaps }; }
  /** Blelloch exclusive scan (n a power of 2): up-sweep + down-sweep, ~2n work, 2 lg n steps. */
  function scanBlelloch(a) { const x = a.slice(), n = x.length; let ops = 0, steps = 0; for (let d = 1; d < n; d *= 2) { for (let i = 2 * d - 1; i < n; i += 2 * d) { x[i] += x[i - d]; ops++; } steps++; } x[n - 1] = 0; for (let d = n / 2; d >= 1; d /= 2) { for (let i = 2 * d - 1; i < n; i += 2 * d) { const t = x[i - d]; x[i - d] = x[i]; x[i] += t; ops++; } steps++; } return { out: x, ops, steps }; }
  /** Asymptotic work/span table for n (constants 1). */
  function table(n) { return [
    ['P-SQUARE-MATRIX-MULTIPLY', n ** 3, 2 * lg(n) + n], ['P-MATRIX-MULTIPLY-RECURSIVE', n ** 3, lg(n) ** 2], ['P-STRASSEN', n ** lg(7), lg(n) ** 2],
    ['Merge sort, serial merge', n * lg(n), 2 * n], ['Merge sort, P-MERGE', n * lg(n), lg(n) ** 3], ['Quicksort, serial partition', n * lg(n), 2 * n],
    ['Reduction', n - 1, Math.ceil(lg(n))], ['Prefix scan (Blelloch)', 2 * n, 2 * lg(n)]
  ].map(([name, w, s]) => ({ name, work: w, span: s, par: w / s })); }
  VCS.pdc = { bsearch, pmerge, msort, reduce, scanHS, scanBlelloch, table };

  VCS.defineTopic('parallel-divide-and-conquer', {
    tagline: 'Divide-and-conquer parallelises naturally — <b>spawn</b> the halves — but the <b>combine step</b> decides the span. Merge sort with a serial merge has parallelism only Θ(lg n); a divide-and-conquer <b>P-MERGE</b> raises it to Θ(n / lg² n). Matrix multiply, <b>reduction</b> and <b>prefix scan</b> follow the same pattern.',
    A: {
      what: 'Many multithreaded algorithms come from divide-and-conquer: solve the subproblems in parallel with spawn, sync, then combine. Work follows the serial recurrence; span takes only the larger recursive call plus the combine step’s span — so a serial combine can throttle everything. Matrix multiplication. P-SQUARE-MATRIX-MULTIPLY turns the two outer loops of the triple loop into parallel for loops and keeps the inner sum serial: work Θ(n³), span Θ(lg n) + Θ(lg n) + Θ(n) = Θ(n), parallelism Θ(n²). The recursive version P-MATRIX-MULTIPLY-RECURSIVE splits each matrix into four n/2 × n/2 blocks, spawns all eight block products (writing into C and a temporary T), syncs, and adds T to C with a doubly nested parallel loop (work Θ(n²), span Θ(lg n)). Work M₁(n) = 8M₁(n/2) + Θ(n²) = Θ(n³); span M∞(n) = M∞(n/2) + Θ(lg n) = Θ(lg² n); parallelism Θ(n³ / lg² n), very high. Strassen’s method parallelises the same way: the seven products are spawned, and sums use parallel loops, giving work Θ(n^lg 7) and span Θ(lg² n). Merge sort. Version 1 spawns the first recursive call, makes the second, syncs and calls the ordinary serial MERGE. Work is the serial Θ(n lg n), but because the merge is serial its span is Θ(n): MS∞(n) = MS∞(n/2) + Θ(n) = Θ(n), so parallelism is only Θ(lg n) — the merge must be parallelised. Divide-and-conquer merging (P-MERGE) merges sorted subarrays T[p₁..r₁] (n₁ elements) and T[p₂..r₂] (n₂ elements, with n₁ ≥ n₂, swapping if needed) into A[p₃..r₃]: take the median x = T[q₁] of the larger subarray; binary-search the smaller one for the index q₂ where x would be inserted; place x at q₃ = p₃ + (q₁ − p₁) + (q₂ − p₂); then recursively, in parallel, merge T[p₁..q₁−1] with T[p₂..q₂−1] into A[p₃..q₃−1] and T[q₁+1..r₁] with T[q₂..r₂] into A[q₃+1..r₃]. In the worst case either recursive merge receives at most 3n/4 elements, so its span satisfies PM∞(n) = PM∞(3n/4) + Θ(lg n) = Θ(lg² n), and its work satisfies PM₁(n) = PM₁(αn) + PM₁((1 − α)n) + O(lg n) with 1/4 ≤ α ≤ 3/4, which is Θ(n) — the same as serial merging. Merge sort version 2 sorts into an output array B using P-MERGE: work PMS₁(n) = 2PMS₁(n/2) + Θ(n) = Θ(n lg n), span PMS∞(n) = PMS∞(n/2) + Θ(lg² n) = Θ(lg³ n), parallelism Θ(n / lg² n). Quicksort. P-QUICKSORT spawns the recursive call on one side of the pivot; with balanced partitions its work is Θ(n lg n) but the serial PARTITION gives span Θ(n) and parallelism only Θ(lg n). Like merging, partitioning must itself be parallelised (with prefix sums) to do better. Reduction combines a collection into one value with an associative (often also commutative) operator with an identity — sum (0), product (1), min (+∞), max (−∞). Serially it takes O(n) operations in O(n) steps. In parallel, partition the data into chunks, let each thread reduce its chunk, and combine partial results in a reduction tree: n − 1 operations in ⌈lg n⌉ steps. Reduction is also used to clean up after privatisation: instead of many threads writing one location (a race), each writes a private copy and a reduction tree combines them. Prefix sum (scan) outputs every running total: y[i] = x[0] ⊕ … ⊕ x[i]. The Hillis–Steele scan adds the element d places back for d = 1, 2, 4, …: ⌈lg n⌉ steps but Θ(n lg n) work, so it is not work-efficient. The Blelloch scan runs an up-sweep (a reduction tree that leaves partial sums in place) and a down-sweep that pushes prefixes back down: about 2n operations in 2 lg n steps — work-efficient. Scan is a basic building block of parallel algorithms: parallel partition for quicksort, stream compaction, radix sort, and allocating output positions.',
      why: 'The combine step is where parallel divide-and-conquer succeeds or fails; parallel merge, reduction and scan are the primitives that make sorting, linear algebra and data-parallel libraries scale.',
      problem: 'Make the divide, conquer and combine phases all parallel so that span stays polylogarithmic while work stays equal to the serial algorithm’s.',
      where: 'Parallel sorting libraries (std::sort with execution policies, TBB), BLAS and GPU matrix multiply, MapReduce and Spark reductions, CUDA/Thrust scans, OpenMP reduction clauses.',
      happens: 'Spawn subproblems → sync → parallel combine (P-MERGE, parallel adds, reduction tree, scan) → span = span of half + span of combine.',
      model: '<b>Merging two sorted queues of people with many helpers:</b> pick the middle person of the longer queue, find where they fit in the other queue, put them in place — now the two halves on each side can be merged by different helpers at the same time.',
      outcomes: ['Analyse work and span of parallel divide-and-conquer.', 'Parallelise matrix multiplication (loops, recursive, Strassen).', 'Explain why serial merge limits merge sort and how P-MERGE fixes it.', 'Compute parallel reductions.', 'Compare Hillis–Steele and Blelloch scans.']
    },
    B: {
      title: 'The merge that held back a million-core sort',
      story: 'A team sorts 2²⁰ keys on a large machine with parallel merge sort, but the speedup stalls at about 10. The two halves sort in parallel, yet every merge is serial. The top merge alone walks a million elements, so the span is about 2n ≈ 2 million and the parallelism is n lg n / 2n ≈ 10. Swapping in P-MERGE splits each merge around a median found by binary search and merges both sides in parallel. The span falls to the order of lg³ n ≈ 8 000, and the parallelism rises into the thousands. The same lesson repeats elsewhere: sum the final array with a reduction tree (20 levels for a million items, not a million steps), and compute running totals with a Blelloch scan.',
      life: [['🗂️', 'Merging sorted piles with helpers', 'P-MERGE.'], ['🏆', 'Knockout tournament', 'Reduction tree.'], ['🧮', 'Running bank balance', 'Prefix sum.'], ['📋', 'Splitting a stack of exams', 'Divide and conquer.'], ['🧱', 'Block-wise tiling', 'Recursive matrix multiply.']],
      tech: [['P-MERGE', 'Θ(lg² n) span', ''], ['OpenMP reduction', 'Privatise + combine', ''], ['Thrust / CUB scan', 'GPU prefix sums', ''], ['Parallel STL sort', 'Execution policies', '']],
      map: [['Middle person of queue', 'Median x', ''], ['Finding their spot', 'Binary search', ''], ['Tournament rounds', 'Tree levels', ''], ['Running total', 'Scan', '']],
      reality: 'GPUs perform scans on billions of elements per second; they underpin stream compaction, sorting and sparse-matrix kernels.'
    },
    C: {
      intro: 'Span = span of one half + span of the combine.',
      math: `<div class="formula">merge sort v1: T∞ = T∞(n/2) + Θ(n) = Θ(n) · P-MERGE: T∞ = T∞(3n/4) + Θ(lg n) = Θ(lg² n) · v2: T∞ = T∞(n/2) + Θ(lg² n) = Θ(lg³ n)</div>
        <div class="formula">recursive matmul: work Θ(n³), span Θ(lg² n) · reduction: n − 1 ops, ⌈lg n⌉ steps · Blelloch scan: ≈ 2n ops, 2 lg n steps</div>`,
      diagram: {
        w: 1100, h: 200, title: 'P-MERGE step', desc: 'Median of the larger run, binary search in the smaller, place, then two independent merges.',
        nodes: [['a', 10, 70, 190, 60, 'Larger run', 'take median x', 'blue'], ['b', 250, 70, 200, 60, 'Smaller run', 'binary search for x', 'purple'], ['c', 500, 70, 170, 60, 'Place x', 'at q₃', 'amber'], ['l', 730, 10, 340, 56, 'spawn: merge left parts', '≤ 3n/4 elements', 'green'], ['r', 730, 134, 340, 56, 'merge right parts', 'in parallel', 'green']],
        edges: [['a', 'b', ''], ['b', 'c', ''], ['c', 'l', ''], ['c', 'r', '']]
      },
      legend: [['blue', 'Split'], ['purple', 'Search'], ['green', 'Parallel recursion']]
    },
    D: {
      intro: 'Compare spans of merge sort with serial and parallel merging as n grows, watch a reduction tree and both scans level by level, and read the work/span table.',
      whatif: 'Double n: how do the two merge sorts’ spans change?',
      reality: 'Production code switches to serial base cases below a few thousand elements to amortise spawn overhead.'
    },
    E: [
      ['Pattern', 'Spawn halves, parallel combine.', 'Span recurrence.', 'Work unchanged', 'Problem', 'Parallel algorithm', 'Matrices.'],
      ['Matrix multiply', 'Loops; 8 or 7 block products.', 'Span lg² n.', 'Strassen', 'A, B', 'C', 'Merge sort.'],
      ['Merge sort v1', 'Serial merge.', 'Parallelism lg n.', 'Bottleneck', 'Array', 'Sorted', 'P-MERGE.'],
      ['P-MERGE', 'Median + binary search.', 'Span lg² n.', '≤ 3n/4 split', 'Two runs', 'Merged', 'v2.'],
      ['Reduction', 'Tree of combines.', 'lg n steps.', 'Associative op', 'Array', 'Scalar', 'Scan.'],
      ['Prefix scan', 'Hillis–Steele vs Blelloch.', 'Work-efficient.', 'Up/down sweep', 'Array', 'Prefixes', 'Done.']
    ],
    F: [
      { term: 'P-MERGE', alias: ['p-merge', 'parallel merge', 'divide-and-conquer merge'], def: 'Merge two sorted runs by placing the larger run’s median via binary search, then merging both sides in parallel.', purpose: 'Polylog-span merging.', how: 'Recursive, ≤ 3n/4 per side.', example: 'Span Θ(lg² n).', related: 'Parallel merge sort', deep: '<p>Work Θ(n).</p>' },
      { term: 'Parallel merge sort', alias: ['parallel merge sort', 'p-merge-sort', 'merge sort'], def: 'Merge sort with spawned recursive calls and (ideally) a parallel merge.', purpose: 'Parallel sorting.', how: 'v1 serial merge; v2 P-MERGE.', example: 'Parallelism lg n vs n/lg² n.', related: 'P-MERGE', deep: '<p>v2 span Θ(lg³ n).</p>' },
      { term: 'Parallel matrix multiplication', alias: ['parallel matrix multiplication', 'p-square-matrix-multiply', 'p-matrix-multiply-recursive', 'strassen'], def: 'Matrix product with parallel loops or recursive block products.', purpose: 'High parallelism.', how: 'Spawn 8 (or 7) products, parallel add.', example: 'Span Θ(lg² n).', related: 'Strassen', deep: '<p>Parallelism Θ(n³/lg² n).</p>' },
      { term: 'Reduction', alias: ['reduction', 'reduction tree', 'parallel reduction'], def: 'Combining many values into one with an associative operator.', purpose: 'Sum, max, count in parallel.', how: 'Tree of pairwise combines.', example: 'n − 1 ops, lg n steps.', related: 'Privatisation', deep: '<p>Needs identity element.</p>' },
      { term: 'Prefix scan', alias: ['prefix sum', 'prefix scan', 'scan', 'all-prefix-sums'], def: 'Output every running total of a sequence.', purpose: 'Building block for parallel algorithms.', how: 'Hillis–Steele or Blelloch.', example: '[3,1,7,0] → [3,4,11,11].', related: 'Stream compaction', deep: '<p>Inclusive vs exclusive.</p>' },
      { term: 'Blelloch scan', alias: ['blelloch scan', 'work-efficient scan', 'up-sweep', 'down-sweep'], def: 'Work-efficient scan: up-sweep reduction then down-sweep distribution.', purpose: 'Θ(n) work, Θ(lg n) span.', how: 'Two tree passes.', example: '≈ 2n ops.', related: 'Hillis–Steele', deep: '<p>Exclusive scan.</p>' },
      { term: 'Hillis–Steele scan', alias: ['hillis–steele', 'hillis-steele', 'naive parallel scan'], def: 'Scan adding the element 2ᵏ places back at step k.', purpose: 'Few steps.', how: 'lg n steps.', example: 'n lg n work.', related: 'Blelloch', deep: '<p>Not work-efficient.</p>' }
    ],
    G: function () {
      const P = VCS.pdc, r = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
      const A = Array.from({ length: 1024 }, () => Math.floor(r() * 10000)), v1 = P.msort(A, false), v2 = P.msort(A, true), ok = v2.s.every((x, i) => !i || v2.s[i - 1] <= x);
      const T = [1, 4, 6, 9, 12, 15, 18, 3, 5, 10, 20], out = Array(11), pm = P.pmerge(T, 0, 6, 7, 10, out, 0);
      const red = P.reduce([3, 1, 7, 0, 4, 1, 6, 3]), hs = P.scanHS([3, 1, 7, 0, 4, 1, 6, 3]), bl = P.scanBlelloch([3, 1, 7, 0, 4, 1, 6, 3]);
      const big = Array.from({ length: 1 << 16 }, () => 1), hsb = P.scanHS(big), blb = P.scanBlelloch(big);
      return {
        intro: 'Measured work and span for 1024 keys, a small P-MERGE, a reduction and two scans.',
        steps: [
          ['Merge sort v1 (serial merge)', `<div class="calc">work ${v1.work} · span ${v1.span} · parallelism ${(v1.work / v1.span).toFixed(1)}</div>`],
          ['Merge sort v2 (P-MERGE)', `<div class="calc">work ${v2.work} · span ${v2.span} · parallelism ${(v2.work / v2.span).toFixed(1)} · sorted ${ok}</div>`],
          ['P-MERGE example', `<div class="calc">[1 4 6 9 12 15 18] + [3 5 10 20] → ${out.join(' ')} · largest share ${(pm.share * 100).toFixed(0)}% ≤ 75%</div>`],
          ['Reduction of 8 values', `<div class="calc">sum ${red.value} in ${red.ops} ops, ${red.steps} steps</div>`],
          ['Scans of [3 1 7 0 4 1 6 3]', `<div class="calc">Hillis–Steele ${hs.out.join(' ')} (${hs.ops} ops) · Blelloch exclusive ${bl.out.join(' ')} (${bl.ops} ops)</div>`],
          ['n = 65 536', `<div class="calc">Hillis–Steele ${hsb.ops} ops in ${hsb.steps} steps · Blelloch ${blb.ops} ops in ${blb.steps} steps</div>`]
        ],
        result: `<p>P-MERGE lifts merge sort’s parallelism from ${(v1.work / v1.span).toFixed(0)} to ${(v2.work / v2.span).toFixed(0)} on 1024 keys; Blelloch’s scan does ${(hsb.ops / blb.ops).toFixed(1)}× less work than Hillis–Steele.</p>`,
        interpret: 'The combine step determines the span; work-efficient parallel primitives keep total work at the serial level.',
        tryit: ['Reduction steps for 1 000 000 values?', '<div class="calc">⌈lg 10⁶⌉ = <span class="hl">20</span></div>'],
        verify: { w1: v1.work, s1: v1.span, w2: v2.work, s2: v2.span, ok, out, share: pm.share, red: red.value, rops: red.ops, rsteps: red.steps, hs: hs.out, hsops: hs.ops, bl: bl.out, blops: bl.ops, hsb: hsb.ops, blb: blb.ops, hsbs: hsb.steps, blbs: blb.steps }
      };
    },
    H: {
      tables: [
        { title: 'Work, span and parallelism', head: ['Algorithm', 'Work', 'Span', 'Parallelism'], rows: [['P-SQUARE-MATRIX-MULTIPLY', 'Θ(n³)', 'Θ(n)', 'Θ(n²)'], ['P-MATRIX-MULTIPLY-RECURSIVE', 'Θ(n³)', 'Θ(lg² n)', 'Θ(n³/lg² n)'], ['P-Strassen', 'Θ(n^lg 7)', 'Θ(lg² n)', 'Θ(n^lg 7/lg² n)'], ['Merge sort, serial merge', 'Θ(n lg n)', 'Θ(n)', 'Θ(lg n)'], ['P-MERGE', 'Θ(n)', 'Θ(lg² n)', 'Θ(n/lg² n)'], ['Merge sort, P-MERGE', 'Θ(n lg n)', 'Θ(lg³ n)', 'Θ(n/lg² n)'], ['Quicksort, serial partition', 'Θ(n lg n)', 'Θ(n)', 'Θ(lg n)'], ['Reduction', 'Θ(n)', 'Θ(lg n)', 'Θ(n/lg n)'], ['Blelloch scan', 'Θ(n)', 'Θ(lg n)', 'Θ(n/lg n)']] },
        { title: 'Two scans', head: ['', 'Hillis–Steele', 'Blelloch'], rows: [['Steps', 'lg n', '2 lg n'], ['Work', 'n lg n', '≈ 2n'], ['Output', 'Inclusive', 'Exclusive'], ['Work-efficient', 'No', 'Yes']] }
      ],
      choose: { options: ['Blelloch scan', 'Reduction tree', 'P-MERGE'], questions: [['Running totals of 10⁸ values on a GPU', [3, 0, 0], [1, 0, 0], 'Scan.'], ['Total sales across 64 threads', [0, 3, 0], [0, 1, 0], 'Reduce.'], ['Combine two sorted runs in parallel', [0, 0, 3], [0, 0, 1], 'Merge.']] }
    },
    I: {
      adv: [['Natural parallelism', 'Spawn subproblems.'], ['Work-efficient', 'Matches serial work.'], ['Polylog span', 'High parallelism.'], ['Reusable primitives', 'Reduce, scan, merge.']],
      dis: [['Combine is hard', 'Needs redesign.'], ['Extra memory', 'Temporary arrays.'], ['Overheads', 'Small tasks.']],
      lim: [['Associativity required', 'Floating-point order changes results.'], ['Memory bandwidth', 'Not in the model.'], ['Load imbalance', 'Uneven splits.']],
      apps: [['Parallel sorting', ''], ['Linear algebra', ''], ['MapReduce', ''], ['GPU primitives', '']]
    },
    J: {
      defs: [['P-MERGE', `Parallel merge using the ${kw('median')} of the larger run and ${kw('binary search')} in the smaller.`], ['Reduction', `Combining values with an ${kw('associative')} operator in a ${kw('tree')}.`], ['Prefix scan', `Computing all ${kw('running totals')} of a sequence.`]],
      two: [['Parallelism of merge sort with serial merge?', `<p>${kw('Θ(lg n)')}.</p>`], ['Span of P-MERGE?', `<p>${kw('Θ(lg² n)')}.</p>`], ['Why is Hillis–Steele not work-efficient?', '<p>n lg n work vs n.</p>']],
      five: [['Explain P-MERGE and its 3n/4 bound.', '<p>Median, binary search, split sizes.</p>'], ['Derive the span of P-MATRIX-MULTIPLY-RECURSIVE.', '<p>T(n/2) + Θ(lg n) = Θ(lg² n).</p>']],
      ten: [['Analyse parallel merge sort versions and parallel matrix multiplication.', '<p>Work, span, parallelism.</p>']],
      numerical: [['Reduction of 1024 values: ops and steps?', '<div class="calc"><span class="hl">1023 ops, 10 steps</span></div>'], ['Hillis–Steele steps for 1024 values?', '<div class="calc"><span class="hl">10</span></div>']],
      marks: '<ul class="mb-0"><li>Pattern: 2.</li><li>Merge sort / P-MERGE: 4.</li><li>Matrix, reduce, scan: 4.</li></ul>',
      keywords: ['divide and conquer', 'spawn', 'sync', 'work', 'span', 'parallelism', 'P-MERGE', 'binary search', 'median', 'merge sort', 'P-QUICKSORT', 'matrix multiplication', 'Strassen', 'reduction', 'associative', 'prefix scan', 'Hillis–Steele', 'Blelloch']
    },
    K: [
      { t: 'mcq', q: 'Merge sort with spawned halves but a serial merge has parallelism…', o: ['Θ(lg n)', 'Θ(n)', 'Θ(n / lg² n)', 'Θ(1)'], a: 0, why: 'n lg n / n.', no: [null, 'No.', 'With P-MERGE.', 'No.'] },
      { t: 'mcq', q: 'The span of P-MERGE on n elements is…', o: ['Θ(lg² n)', 'Θ(n)', 'Θ(lg n)', 'Θ(n lg n)'], a: 0, why: 'T(3n/4) + Θ(lg n).', no: [null, 'Serial.', 'Too small.', 'No.'] },
      { t: 'num', q: 'In P-MERGE, the largest fraction of elements either recursive call can receive?', a: 0.75, tol: 0, why: '3n/4.' },
      { t: 'tf', q: 'True or false: the recursive parallel matrix multiply has span Θ(lg² n).', a: true, why: 'M∞(n/2) + Θ(lg n).' },
      { t: 'num', q: 'Steps in a reduction tree over 256 values?', a: 8, tol: 0, why: 'lg 256.' },
      { t: 'order', q: 'Order P-MERGE.', o: ['Ensure the first run is the larger', 'Take its median x', 'Binary-search x in the smaller run', 'Place x in the output', 'Merge both sides in parallel'], why: 'Algorithm.' },
      { t: 'match', q: 'Match algorithm and span.', o: [['Merge sort, serial merge', 'Θ(n)'], ['Merge sort, P-MERGE', 'Θ(lg³ n)'], ['Recursive matrix multiply', 'Θ(lg² n)'], ['Reduction', 'Θ(lg n)']], why: 'Bounds.' },
      { t: 'fill', q: 'The work-efficient scan with an up-sweep and a down-sweep is named after ____.', a: ['blelloch'], why: 'Blelloch 1990.' },
      { t: 'scn', q: 'Many threads increment one shared counter. The standard fix is…', o: ['Private counters combined by a reduction', 'More threads', 'Hillis–Steele scan', 'Serial merge'], a: 0, why: 'Privatise + reduce.', no: [null, 'Worse.', 'Wrong tool.', 'No.'] },
      { t: 'mcq', q: 'An operator suitable for parallel reduction must be…', o: ['Associative (with an identity)', 'Non-commutative only', 'Division', 'Random'], a: 0, why: 'Regrouping.', no: [null, 'No.', 'Not associative.', 'No.'] }
    ],
    L: { scenario: 'Explain how divide-and-conquer algorithms are parallelised, using merge sort.', model: '<p>“Spawn the subproblems, sync, then combine: work follows the serial recurrence, and span is the span of one half plus the <b>combine</b>. <b>Merge sort</b> with a serial merge has span Θ(n) and parallelism only <b>Θ(lg n)</b>. <b>P-MERGE</b> takes the median x of the larger run, binary-searches its place in the smaller, puts x in position, and merges both sides in parallel; each side gets ≤ 3n/4 elements, so span Θ(lg² n) with Θ(n) work, and merge sort’s span becomes Θ(lg³ n), parallelism <b>Θ(n/lg² n)</b>. Matrix multiply spawns eight block products and adds in parallel: work Θ(n³), span Θ(lg² n). <b>Reductions</b> combine with an associative operator in a tree (n − 1 ops, lg n steps); <b>prefix scans</b> compute running totals — Hillis–Steele in lg n steps but n lg n work, Blelloch work-efficient with up- and down-sweeps.”</p>', checklist: ['Pattern', 'Span recurrence', 'Matrix loops', 'Recursive matmul', 'Strassen', 'Merge sort v1', 'Θ(lg n) parallelism', 'P-MERGE', '3n/4', 'Θ(lg² n)', 'v2 Θ(lg³ n)', 'Reduction', 'Scans'] },
    M: {
      myths: [['Spawning the halves makes merge sort highly parallel.', 'Serial merge caps it at lg n.', ''], ['Parallel scan needs more steps than serial.', 'lg n vs n.', ''], ['Any operator can be reduced in parallel.', 'Must be associative.', ''], ['Hillis–Steele is optimal.', 'Not work-efficient.', ''], ['Parallel merging is impossible.', 'P-MERGE.', '']],
      sheet: { def: 'Parallelise divide, conquer and combine.', flow: 'spawn halves → sync → parallel combine → span = half + combine', points: ['MS v1 parallelism lg n.', 'P-MERGE span lg² n.', 'MS v2 span lg³ n.', 'Matmul span lg² n.', 'Reduce lg n; Blelloch 2n work.'], keywords: ['P-MERGE', 'reduction', 'scan', 'span'], formula: 'PM∞(n) = PM∞(3n/4) + Θ(lg n) = Θ(lg² n)' }
    }
  });
})();
