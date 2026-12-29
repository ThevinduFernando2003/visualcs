/* VisualCS content — range queries: Fenwick (binary indexed) trees with lowbit jumps for prefix sums and point updates, counting inversions, sparse tables for O(1) idempotent range minimum queries, and how they compare with prefix sums, segment trees and square-root decomposition (sections A–M). Simulation: js/viz/fenwick-sparse-tables.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('fenwick-sparse-tables', {
    tagline: 'Prefix sums answer range sums in O(1), but a single change costs O(n) to rebuild. A <b>Fenwick tree</b> (binary indexed tree) stores partial sums whose lengths are powers of two. Both a <b>prefix sum</b> and a <b>point update</b> then take O(log n), by jumping i ∓ (i &amp; −i). For [5, 2, 9, 1, 7, 3, 8, 6], sum(1..6) = tree[6] + tree[4] = 10 + 17 = 27. A <b>sparse table</b> handles a fixed array: after an O(n log n) build, it answers range minimum in O(1) from two overlapping power-of-two blocks.',
    A: {
      what: '<p><b>Range queries</b> ask for an aggregate (sum, minimum, maximum, gcd …) over a[l … r], possibly while the array changes.</p><ul><li><b>Fenwick tree / BIT</b> (1-indexed): tree[i] holds the sum of a[i − lowbit(i) + 1 … i], where lowbit(i) = i &amp; −i is the lowest set bit.<ul><li><b>prefix(i)</b>: add tree[i], then i ← i − lowbit(i), until i = 0.</li><li><b>add(i, Δ)</b>: tree[i] += Δ, then i ← i + lowbit(i), while i ≤ n.</li><li>Each takes O(log n) and the structure uses n + 1 numbers. A range sum is prefix(r) − prefix(l − 1).</li></ul></li><li><b>Sparse table</b>: st[k][i] = min of a[i … i + 2<sup>k</sup> − 1], built from st[k][i] = min(st[k−1][i], st[k−1][i + 2<sup>k−1</sup>]) in O(n log n). For a query over [l, r], let k = ⌊log₂(r − l + 1)⌋. The answer is min(st[k][l], st[k][r − 2<sup>k</sup> + 1]). That is O(1), because the two blocks may overlap and min is <b>idempotent</b>: counting an element twice does not change the result. Sums are not idempotent, so a sum query must use disjoint blocks and takes O(log n). The table is <b>static</b>: an update means rebuilding it.</li></ul>',
      why: 'Many problems ask “what is the total or the minimum between here and there?” thousands of times while data changes. Recomputing each answer costs O(n). These structures make every query and update logarithmic or constant, with short code and little memory.',
      problem: 'Answer many range queries quickly, with updates (Fenwick) or without (sparse table).',
      where: 'Running totals and leaderboards that change, counting inversions, order statistics (the k-th smallest), cumulative frequency tables in arithmetic coding (the original use of Fenwick trees), lowest common ancestor via an Euler tour plus a sparse table, and contest and interview problems.',
      happens: 'Choose the operation (sum or min) and whether data changes → Fenwick: build in O(n), query by stripping the lowest bit, update by adding it → sparse table: build doubling rows, query with two overlapping blocks → answer range queries by differences or block mins.',
      model: '<b>Tallying votes by district:</b> instead of one counter per street, each supervisor keeps a subtotal for a block of streets whose size is a power of two. Any “streets 1 to i” total is the sum of at most log₂ n supervisors. A new vote updates the same small chain of supervisors.',
      outcomes: ['Explain lowbit and the range each Fenwick node covers.', 'Run prefix queries and point updates by hand.', 'Use a Fenwick tree to count inversions.', 'Build a sparse table and answer a range-minimum query.', 'Explain why overlap is fine for min but not for sum.', 'Choose between prefix sums, Fenwick, segment tree and sparse table.']
    },
    B: {
      title: 'A live leaderboard',
      story: 'A game kept a count of players at each score from 0 to 100 000 and showed each player their rank, the number of players above them. Recomputing that count for every score change took a scan of the whole table and lagged at peak times. Storing the counts in a Fenwick tree made both operations logarithmic: a score change is two point updates, and a rank is one prefix query, about 17 jumps instead of up to 100 000 additions. The analytics team used a different structure for a different job. Each night they froze a day’s latency samples into a sparse table, so “the minimum latency between 14:00 and 14:05” became a single O(1) lookup.',
      life: [['🗳️', 'District vote subtotals', 'Partial sums in blocks.'], ['🏆', 'Your rank on a leaderboard', 'Prefix count.'], ['🌡️', 'Coldest hour between two times', 'Range minimum.'], ['🧾', 'Running balance with edits', 'Prefix sums with updates.'], ['📚', 'Book index by chapter ranges', 'Precomputed blocks.']],
      tech: [['Competitive programming libraries', 'BIT and sparse table templates', ''], ['Arithmetic coding', 'Cumulative frequency tables', ''], ['LCA queries', 'Euler tour + sparse table', ''], ['Databases', 'Segment-tree-like structures for range aggregates', '']],
      map: [['Supervisor subtotal', 'tree[i]', ''], ['Block size', 'lowbit(i)', ''], ['Two overlapping inspections', 'Sparse-table query', ''], ['Frozen data', 'Static array', '']],
      reality: 'When updates are rare, plain prefix sums are simpler and faster. When you need arbitrary operations or range updates, a segment tree with lazy propagation is more general than a Fenwick tree.'
    },
    C: {
      intro: 'Power-of-two blocks give logarithmic chains and constant-time overlaps.',
      math: `<div class="formula">lowbit(i) = i &amp; −i · tree[i] = Σ a[i − lowbit(i) + 1 … i] · prefix: i −= lowbit(i) · update: i += lowbit(i)</div>
        <div class="formula">sum(l..r) = prefix(r) − prefix(l − 1) · O(log n) each · build O(n)</div>
        <div class="formula">sparse: st[k][i] = min(st[k−1][i], st[k−1][i + 2<sup>k−1</sup>]) · query k = ⌊log₂(r − l + 1)⌋ → min(st[k][l], st[k][r − 2<sup>k</sup> + 1])</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Fenwick prefix(6) and add(3, +4) on [5, 2, 9, 1, 7, 3, 8, 6]', desc: 'Queries strip the lowest bit; updates add it.',
        nodes: [['q6', 20, 20, 170, 56, 'tree[6] = 10', 'covers 5..6', 'green'], ['q4', 230, 20, 170, 56, 'tree[4] = 17', 'covers 1..4', 'green'], ['s', 440, 20, 160, 56, 'prefix(6) = 27', '6 → 4 → 0', 'blue'], ['u3', 20, 120, 170, 56, 'tree[3] += 4', 'covers 3', 'amber'], ['u4', 230, 120, 170, 56, 'tree[4] += 4', 'covers 1..4', 'amber'], ['u8', 440, 120, 160, 56, 'tree[8] += 4', 'covers 1..8', 'amber'], ['r', 680, 70, 400, 56, 'sparse table min(a[2..7]) = 1', 'blocks [2..5] and [4..7] overlap', 'purple']],
        edges: [['q6', 'q4', '6 − 2'], ['q4', 's', '4 − 4 = 0'], ['u3', 'u4', '3 + 1'], ['u4', 'u8', '4 + 4']]
      },
      legend: [['green', 'Query path: strip the lowest bit'], ['amber', 'Update path: add the lowest bit']]
    },
    D: {
      intro: 'See which range each Fenwick node covers for the array [5, 2, 9, 1, 7, 3, 8, 6]. Follow prefix(i) down the chain and add(3, +4) up the chain. Then count inversions by sweeping the array from the right, and build a sparse table and answer min(a[2..7]) with two overlapping blocks. The slider sets i for the prefix query.',
      whatif: 'Set i to 7. Which nodes are visited, and why is the chain length always the number of 1-bits in i?',
      reality: 'A Fenwick tree is just an array of n + 1 numbers with no pointers, which keeps it cache-friendly and very fast in practice.'
    },
    E: [
      ['Node ranges', 'tree[i] covers lowbit(i) items ending at i.', 'Understand the layout.', 'tree = 5, 7, 9, 17, 7, 10, 8, 41', 'Array', 'Tree', 'Query.'],
      ['Prefix query', 'Add tree[i]; i −= lowbit(i).', 'O(log n) sums.', 'prefix(6) = 10 + 17 = 27', 'i', 'Sum', 'Range.'],
      ['Range sum and update', 'prefix(r) − prefix(l−1); add climbs i += lowbit(i).', 'Change and re-query.', 'sum(3..6) = 20; add(3, +4) touches 3, 4, 8 → 24', 'Δ, i', 'Updated tree', 'Inversions.'],
      ['Counting inversions', 'Sweep right to left; count smaller values seen.', 'O(n log n) instead of O(n²).', '[5, 2, 9, 1, 7, 3, 8, 6] → 12 inversions', 'Array', 'Count', 'Sparse.'],
      ['Sparse table build', 'Double the block size each row.', 'Precompute all power-of-two mins.', 'rows: 8, 7, 5, 1 entries', 'Array', 'Table', 'Query.'],
      ['O(1) range minimum', 'Two overlapping blocks.', 'Instant static RMQ.', 'min(a[2..7]) = min(1, 3) = 1', 'l, r', 'Min', 'Choose.']
    ],
    F: [
      { term: 'Fenwick tree', alias: ['fenwick', 'fenwick tree', 'binary indexed tree', 'bit', 'bit tree'], def: 'An array where tree[i] stores the sum of the lowbit(i) elements ending at i.', purpose: 'Prefix sums with point updates in O(log n).', how: 'Query strips lowest bits; update adds them.', example: 'prefix(6) = tree[6] + tree[4] = 27.', related: 'Lowbit', deep: '<p>Works for any invertible associative operation (sum, xor); for min/max it supports prefix queries only with restricted updates.</p>' },
      { term: 'Lowbit', alias: ['lowbit', 'lowest set bit', 'i & -i', 'least significant bit'], def: 'The value of the lowest 1-bit of i, i &amp; −i.', purpose: 'Sets each Fenwick node’s range length.', how: 'Two’s complement makes −i flip all bits above the lowest 1.', example: 'lowbit(6) = 2, lowbit(8) = 8.', related: 'Fenwick tree', deep: '<p>See bit manipulation: x &amp; −x isolates the lowest set bit.</p>' },
      { term: 'Prefix query', alias: ['prefix query', 'prefix sum query', 'cumulative sum', 'range sum query'], def: 'The sum a[1] + … + a[i]; range sums are differences of two.', purpose: 'Totals up to a point.', how: 'Walk i, i − lowbit(i), … to 0.', example: 'sum(3..6) = 27 − 7 = 20.', related: 'Point update', deep: '<p>The number of steps is popcount(i) ≤ ⌊log₂ n⌋ + 1.</p>' },
      { term: 'Point update', alias: ['point update', 'fenwick update', 'add update'], def: 'Add Δ to one element and fix every node covering it.', purpose: 'Keep sums current.', how: 'Walk i, i + lowbit(i), … while ≤ n.', example: 'add(3, +4) updates 3, 4, 8.', related: 'Prefix query', deep: '<p>Range update with point query works on the difference array; range update with range query uses two Fenwick trees.</p>' },
      { term: 'Sparse table', alias: ['sparse table', 'rmq table', 'doubling table'], def: 'st[k][i] = aggregate of a[i … i + 2ᵏ − 1] for every k and i.', purpose: 'O(1) idempotent range queries on static data.', how: 'Build rows by doubling; query with two blocks.', example: 'min(a[2..7]) = 1.', related: 'Idempotent operation', deep: '<p>O(n log n) memory. LCA reduces to RMQ on an Euler tour.</p>' },
      { term: 'Idempotent operation', alias: ['idempotent', 'idempotent operation', 'overlap friendly'], def: 'An operation where x ∘ x = x, so double-counting is harmless.', purpose: 'Allows overlapping blocks.', how: 'min, max, gcd, AND, OR qualify; sum and product do not.', example: 'min(1, 1) = 1 but 1 + 1 ≠ 1.', related: 'Sparse table', deep: '<p>Non-idempotent queries on a sparse table split the range into disjoint power-of-two pieces: O(log n).</p>' },
      { term: 'Inversion', alias: ['inversion', 'inversions', 'inversion count', 'count inversions'], def: 'A pair i &lt; j with a[i] &gt; a[j].', purpose: 'Measures disorder; equals bubble-sort swaps.', how: 'Fenwick over values, or merge sort, in O(n log n).', example: '[5, 2, 9, 1, 7, 3, 8, 6] has 12.', related: 'Fenwick tree', deep: '<p>Used in ranking comparisons (Kendall tau distance).</p>' }
    ],
    G: function () {
      const Q = VCS.tqb, A = Q.DATA, t = Q.fenBuild(A), p6 = Q.fenSum(t, 6), p2 = Q.fenSum(t, 2), t2 = t.slice(), up = Q.fenAdd(t2, 3, 4), inv = Q.inversions(A), st = Q.sparse(A), q = Q.rmq(st, 2, 7);
      return {
        intro: 'Array a[1..8] = [5, 2, 9, 1, 7, 3, 8, 6] for the Fenwick tree (1-indexed); the same array 0-indexed for the sparse table.',
        steps: [
          ['Build', `<div class="calc">tree[1..8] = ${t.slice(1).join(', ')} · ranges ${t.slice(1).map((_, i) => { const [l, r] = Q.fenCover(i + 1); return l === r ? `${l}` : `${l}..${r}`; }).join(', ')}</div>`],
          ['prefix(6)', `<div class="calc">i = ${p6.path.join(' → ')} → 0 · ${p6.path.map(i => t[i]).join(' + ')} = <span class="hl">${p6.s}</span></div>`],
          ['Range and update', `<div class="calc">sum(3..6) = prefix(6) − prefix(2) = ${p6.s} − ${p2.s} = ${p6.s - p2.s} · add(3, +4) visits ${up.join(' → ')} → new sum(3..6) = ${Q.fenSum(t2, 6).s - Q.fenSum(t2, 2).s}</div>`],
          ['Inversions', `<div class="calc">smaller values to the right: ${inv.per.join(', ')} → total <span class="hl">${inv.inv}</span></div>`],
          ['Sparse table', `<div class="calc">${st.map((r, k) => `k = ${k}: [${r.join(', ')}]`).join(' · ')}</div>`],
          ['min(a[2..7])', `<div class="calc">length 6 → k = ${q.k}; blocks [${q.a}..${q.a + 3}] and [${q.b}..${q.b + 3}] → min(${st[q.k][q.a]}, ${st[q.k][q.b]}) = <span class="hl">${q.v}</span></div>`]
        ],
        result: `<p>prefix(6) = ${p6.s} in ${p6.path.length} jumps; sum(3..6) = ${p6.s - p2.s} → ${Q.fenSum(t2, 6).s - Q.fenSum(t2, 2).s} after add(3, +4); ${inv.inv} inversions; min(a[2..7]) = ${q.v} in one lookup.</p>`,
        interpret: 'Every query or update touches at most ⌊log₂ 8⌋ + 1 = 4 Fenwick nodes; the sparse table answers any range minimum with exactly two lookups.',
        tryit: ['Which nodes does prefix(7) visit, and what is the sum?', `<div class="calc">7 → 6 → 4 → 0: ${t[7]} + ${t[6]} + ${t[4]} = <span class="hl">${Q.fenSum(t, 7).s}</span></div>`],
        verify: { tree: t.slice(1), p6: p6.s, path: p6.path, range: p6.s - p2.s, upd: up, after: Q.fenSum(t2, 6).s - Q.fenSum(t2, 2).s, inv: inv.inv, st, rmq: q.v, p7: Q.fenSum(t, 7).s }
      };
    },
    H: {
      tables: [
        { title: 'Range-query structures', head: ['Structure', 'Build', 'Query', 'Update', 'Operations'], rows: [['Prefix sums', 'O(n)', 'O(1)', 'O(n)', 'Invertible (sum, xor)'], ['Fenwick tree', 'O(n)', 'O(log n)', 'O(log n)', 'Invertible; prefix min/max with limits'], ['Segment tree', 'O(n)', 'O(log n)', 'O(log n), ranges with lazy propagation', 'Any associative'], ['Sparse table', 'O(n log n)', 'O(1) idempotent, O(log n) otherwise', 'Rebuild', 'min, max, gcd, AND, OR'], ['Square-root decomposition', 'O(n)', 'O(√n)', 'O(1) to O(√n)', 'Flexible']] },
        { title: 'Fenwick node ranges for n = 8', head: ['i', 'Binary', 'lowbit', 'Covers'], rows: [['1', '0001', '1', '1'], ['2', '0010', '2', '1..2'], ['3', '0011', '1', '3'], ['4', '0100', '4', '1..4'], ['5', '0101', '1', '5'], ['6', '0110', '2', '5..6'], ['7', '0111', '1', '7'], ['8', '1000', '8', '1..8']] }
      ],
      choose: { options: ['Prefix sums', 'Fenwick tree', 'Segment tree', 'Sparse table'], questions: [['Does the array change between queries?', [0, 2, 2, 0], [2, 0, 0, 2], 'Static data allows precomputation.'], ['Is the query a sum (invertible)?', [2, 2, 1, 0], [0, 0, 2, 2], 'Min/max need a segment tree or sparse table.'], ['Do you need range updates or unusual operations?', [0, 0, 3, 0], [1, 1, 0, 1], 'Lazy segment tree.'], ['Must each query be O(1)?', [2, 0, 0, 2], [0, 1, 1, 0], 'Precomputed answers.']] }
    },
    I: {
      adv: [['Tiny code', 'A Fenwick tree is about ten lines.'], ['Low memory', 'n + 1 numbers.'], ['Fast in practice', 'Array-based, cache-friendly.'], ['O(1) static RMQ', 'Sparse tables beat trees for frozen data.']],
      dis: [['Limited operations', 'Fenwick needs invertible operations for ranges.'], ['Static sparse table', 'Any change forces a rebuild.'], ['1-indexing', 'Off-by-one bugs are common.']],
      lim: [['n log n memory', 'Sparse tables grow faster than the array.'], ['No range assignment', 'Use a lazy segment tree.'], ['Not for 2-D directly', '2-D Fenwick trees exist but cost O(log² n).']],
      apps: [['Leaderboards and ranks', ''], ['Inversion counting', ''], ['LCA via RMQ', ''], ['Arithmetic coding frequencies', '']]
    },
    J: {
      defs: [['Fenwick tree', `Array of partial sums over ${kw('lowbit')}-length blocks.`], ['Sparse table', `Precomputed ${kw('power-of-two')} block aggregates.`], ['Idempotent', `Operation where ${kw('x ∘ x = x')}, so overlaps are harmless.`]],
      two: [['Why is a Fenwick query O(log n)?', '<p>Each step clears the lowest set bit of i, so there are at most as many steps as bits.</p>'], ['Why can sparse-table min queries overlap?', '<p>min is idempotent: counting an element twice does not change the minimum.</p>'], ['When do plain prefix sums win?', '<p>When the data never changes: O(1) queries and the simplest code.</p>']],
      five: [['Build the Fenwick tree for [5, 2, 9, 1, 7, 3, 8, 6] and compute sum(3..6).', '<p>tree = 5, 7, 9, 17, 7, 10, 8, 41. prefix(6) = 10 + 17 = 27, prefix(2) = 7, so 20.</p>'], ['Build the sparse table for min on the same array and answer min(a[2..7]).', '<p>Rows [5,2,9,1,7,3,8,6], [2,2,1,1,3,3,6], [1,1,1,1,3], [1]. Length 6, k = 2: min(st[2][2], st[2][4]) = min(1, 3) = 1.</p>']],
      ten: [['Explain Fenwick trees and sparse tables, trace queries and updates on an example, and compare them with prefix sums and segment trees.', '']],
      numerical: [['lowbit(12)?', '<div class="calc">1100 → <span class="hl">4</span></div>'], ['Nodes updated by add(5, Δ) when n = 8?', '<div class="calc">5 → 6 → 8: <span class="hl">3</span></div>'], ['Sparse-table rows for n = 1000?', '<div class="calc">⌊log₂ 1000⌋ + 1 = <span class="hl">10</span></div>']],
      marks: '<ul class="mb-0"><li>Fenwick layout: 2.</li><li>Query/update traces: 3.</li><li>Sparse table: 3.</li><li>Comparison: 2.</li></ul>',
      keywords: ['range query', 'Fenwick tree', 'binary indexed tree', 'lowbit', 'prefix sum', 'point update', 'inversions', 'sparse table', 'RMQ', 'idempotent', 'segment tree', 'static']
    },
    K: [
      { t: 'mcq', q: 'Which elements does tree[12] cover in a Fenwick tree?', o: ['a[9..12]', 'a[1..12]', 'a[12] only', 'a[11..12]'], a: 0, why: 'lowbit(12) = 4, so 4 elements ending at 12.', no: [null, 'Only powers of two cover from 1.', 'That would need lowbit 1.', 'That would need lowbit 2.'] },
      { t: 'tf', q: 'True or false: a sparse table can answer range-sum queries in O(1) with two overlapping blocks.', a: false, why: 'Sum is not idempotent; overlaps double-count.' },
      { t: 'fill', q: 'A Fenwick prefix query moves from i to i − (i & −i); an update moves from i to i ____ (i & −i).', a: ['+', 'plus'], why: 'Updates climb.' },
      { t: 'num', q: 'How many nodes does prefix(7) visit in a Fenwick tree?', a: 3, tol: 0.001, why: '7 → 6 → 4: popcount(7) = 3.' },
      { t: 'mcq', q: 'Data never changes and you need range minimums as fast as possible. Best choice?', o: ['Sparse table', 'Fenwick tree', 'Prefix sums', 'Linear scan'], a: 0, why: 'O(1) per query after O(n log n) build.', no: [null, 'Fenwick does not support arbitrary range min.', 'Min is not invertible.', 'O(n) per query.'] },
      { t: 'order', q: 'Order a Fenwick point update add(3, Δ) for n = 8.', o: ['tree[3] += Δ', 'i = 3 + 1 = 4: tree[4] += Δ', 'i = 4 + 4 = 8: tree[8] += Δ', 'i = 16 > 8: stop'], why: 'Add lowbit each time.' },
      { t: 'tf', q: 'True or false: [3, 1, 2] has 2 inversions.', a: true, why: '(3,1) and (3,2).' },
      { t: 'match', q: 'Match the structure to its best fit.', o: [['Prefix sums', 'Static sums'], ['Fenwick tree', 'Sums with point updates'], ['Segment tree', 'Range updates with lazy propagation'], ['Sparse table', 'Static range minimum']], why: 'Trade-offs.' },
      { t: 'scn', q: 'A dashboard shows sums over arbitrary time ranges of 10⁶ counters, and counters change thousands of times per second. Which structure?', o: ['Fenwick tree', 'Sparse table rebuilt per change', 'Prefix sums rebuilt per change', 'Recompute each query by scanning'], a: 0, why: 'O(log n) for both updates and queries.', no: [null, 'O(n log n) per change.', 'O(n) per change.', 'O(n) per query.'] },
      { t: 'mcq', q: 'For a sparse-table query on a range of length 13, which k is used?', o: ['3', '4', '2', '13'], a: 0, why: '⌊log₂ 13⌋ = 3: two blocks of 8 cover 13.', no: [null, '16 is longer than the range.', 'Two blocks of 4 cannot cover 13.', 'k is an exponent.'] }
    ],
    L: { scenario: 'Explain how a Fenwick tree supports fast prefix sums with updates and when you would use a sparse table instead.', model: '<p>“Plain prefix sums answer a range sum in O(1), but one change means rebuilding them in O(n). A Fenwick tree stores partial sums instead. tree[i] covers the lowbit(i) elements ending at i, where lowbit is i &amp; −i. To get prefix(i) I add tree[i] and strip the lowest bit until i is 0. For [5, 2, 9, 1, 7, 3, 8, 6], prefix(6) = tree[6] + tree[4] = 10 + 17 = 27. To add Δ at i I do the reverse and add the lowest bit each time, so add(3, 4) touches nodes 3, 4 and 8. Both operations are O(log n). A range sum is a difference of two prefixes, and sweeping from the right with the tree counts this array’s 12 inversions. If the data never changes and I need minimums, I use a sparse table. It precomputes the minimum of every power-of-two block in O(n log n). A query covers the range with two overlapping blocks, which is safe because min is idempotent, so min of a[2..7] is min(1, 3) = 1 in O(1). For range updates or other operations I would use a segment tree.”</p>', checklist: ['Prefix-sum limitation', 'lowbit ranges', 'Query trace', 'Update trace', 'Sparse table + idempotence', 'When to choose'] },
    M: {
      myths: [['A Fenwick tree is a tree of nodes and pointers.', 'It is a flat array; the tree is implicit in the bit patterns.', ''], ['Sparse tables support updates.', 'They are static; a change needs a rebuild.', ''], ['Fenwick trees answer range minimum like range sum.', 'Range sums use subtraction; min has no inverse.', ''], ['Overlapping blocks always double-count.', 'Harmless for idempotent operations like min.', ''], ['Segment trees are always better.', 'Fenwick trees are shorter and often faster for sums.', '']],
      sheet: { def: 'Fenwick: O(log n) prefix sums + updates. Sparse table: O(1) static idempotent range queries.', flow: 'Fenwick: query i −= i&−i, update i += i&−i · sparse: build by doubling, query two overlapping blocks', points: ['tree[i] covers lowbit(i) items.', 'sum(l..r) = prefix(r) − prefix(l−1).', 'Inversions: sweep + BIT.', 'Sparse: O(n log n) build.', 'k = ⌊log₂ len⌋.', 'Idempotent: min, max, gcd.'], keywords: ['Fenwick', 'lowbit', 'prefix', 'sparse table', 'idempotent'] }
    }
  });
})();
