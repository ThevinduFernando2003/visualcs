/* VisualCS content — stream sketches: Count-Min sketch (d hash rows of w counters, minimum estimate, ε/δ bounds, conservative update, heavy hitters) and HyperLogLog (hash bucket + leading-zero rank, harmonic-mean estimate, linear counting, 1.04/√m error, lossless merge), memory versus exact counting (Redis, Spark, Druid, BigQuery) (sections A–M). Simulation: js/viz/stream-sketches.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('stream-sketches', {
    tagline: 'Count a stream of 20 000 page views over 2 000 pages in <b>a few kilobytes</b>. A <b>Count-Min sketch</b> of 4 rows × 272 counters (4.3 KB) never under-counts. It over-counts by 11.6 views on average, and it stays below its 200-view bound (1 % of the stream) for every page. It finds all 13 pages with at least 1 % of the views and adds just one false alarm. <b>HyperLogLog</b> estimates how many <i>distinct</i> items a stream contains: 1 024 six-bit registers (768 bytes) estimate 100 000 distinct ids as 101 171, an error of 1.2 %, where an exact set would need about 800 KB. Two sketches <b>merge</b> without loss: 30 000 ids and 30 000 more, 10 000 shared, are estimated together as 49 697 against a true 50 000.',
    A: {
      what: '<p>A <b>sketch</b> is a small, fixed-size summary of a stream that answers one kind of question approximately, with a guaranteed error, in one pass.</p><p>A <b>Count-Min sketch</b> estimates <i>how often</i> each item occurred. It is a table of <i>d</i> rows of <i>w</i> counters with one hash function per row. Adding an item increments one counter in each row; a query returns the <b>minimum</b> of those counters. Collisions only ever add, so the estimate is never too low, and with width w = ⌈e/ε⌉ and depth d = ⌈ln 1/δ⌉ it exceeds the true count by at most εN with probability at least 1 − δ.</p><p><b>HyperLogLog (HLL)</b> estimates <i>how many distinct</i> items occurred. It hashes each item. The first <i>p</i> bits choose one of m = 2<sup>p</sup> registers, and the register keeps the largest <b>rank</b>, the position of the first 1-bit, among the remaining bits. Seeing a rank of k suggests about 2<sup>k</sup> distinct items. A harmonic mean across the registers gives the estimate, with a standard error of about 1.04/√m.</p><p>Both sketches <b>merge</b>. Two Count-Min tables add counter by counter, and two HLLs take the register-wise maximum. Duplicates never inflate an HLL, because the same item always hashes the same way.</p>',
      why: 'Exact counts and distinct sets grow with the data and must be shuffled between machines. Sketches have a fixed size you choose, update in constant time, and merge across partitions, days and servers, so they fit in memory and on the wire.',
      problem: 'Answer frequency and distinct-count questions over huge or unbounded streams in small, fixed memory, with known error.',
      where: 'Redis PFADD / PFCOUNT, approx_count_distinct in Spark, BigQuery and Snowflake, Druid and Pinot rollups, network traffic monitoring, trending topics, and rate limiting by key.',
      happens: 'Hash each arriving item → Count-Min: increment d counters; HLL: update one register with the hash rank → query: minimum of d counters, or a harmonic-mean estimate → merge sketches from different partitions → read the result with its error bound.',
      model: '<b>Tally boards and coin flips:</b> a Count-Min sketch is like four tally boards with a few hundred boxes each, where every visitor gets a box on each board by a fixed rule. Some boxes are shared, so each board over-counts a little, but the least crowded of a visitor’s four boxes is a good upper estimate. HyperLogLog is like asking people how many heads in a row they flipped before the first tail. If the longest run anyone reports is 10, there were probably about a thousand people. Asking in 1 024 separate groups and averaging makes the guess far steadier.',
      outcomes: ['Explain what a sketch trades for its small size.', 'Insert into and query a Count-Min sketch, and size it from ε and δ.', 'Explain why Count-Min never under-counts, and what conservative update changes.', 'Find heavy hitters with a frequency sketch.', 'Compute an HLL register update from a hash, and explain the estimate and its error.', 'Merge sketches and choose between exact and approximate counting.']
    },
    B: {
      title: 'The distinct-users query that would not finish',
      story: 'A dashboard showed daily, weekly and monthly unique users per country. The exact query kept a set of user ids for every combination and grew to tens of gigabytes; monthly numbers took an hour and could not be added up from daily ones, because users overlap between days. The team stored one 1.5 KB HyperLogLog per country per day instead. A monthly number became a merge of 30 sketches, computed in milliseconds and within about 2 % of exact. For a “top pages right now” panel they kept a Count-Min sketch per minute and a small list of candidates whose estimate passed 1 % of traffic, which never missed a real top page.',
      life: [['🗂️', 'Tally boards with shared boxes', 'Count-Min rows.'], ['📉', 'Least crowded box', 'Minimum over rows.'], ['🪙', 'Longest run of heads', 'HLL rank.'], ['👥', 'Asking many groups', 'Registers and averaging.'], ['🔗', 'Combining two surveys', 'Merge.']],
      tech: [['Redis', 'PFADD, PFCOUNT, PFMERGE (HyperLogLog, 12 KB)', ''], ['Spark / BigQuery / Snowflake', 'approx_count_distinct, HLL sketches you can store', ''], ['Apache DataSketches', 'HLL, Theta, Count-Min, quantile sketches', ''], ['Druid / Pinot', 'Sketch columns in pre-aggregated rollups', '']],
      map: [['Tally board', 'Count-Min row', ''], ['Box', 'Counter', ''], ['Longest run', 'Register rank', ''], ['Groups', 'm = 2^p registers', '']],
      reality: 'Approximate distinct counts are often the default in analytics engines. An exact COUNT(DISTINCT) can cost far more than the 1–2 % precision it adds.'
    },
    C: {
      intro: 'Two sketches, two questions: how often, and how many different.',
      math: `<div class="formula">Count-Min: add x → T[j][h_j(x)] += 1 for j = 1..d · estimate f̂(x) = min_j T[j][h_j(x)] ≥ f(x)</div>
        <div class="formula">w = ⌈e / ε⌉, d = ⌈ln(1/δ)⌉ ⇒ P(f̂(x) − f(x) ≤ εN) ≥ 1 − δ · e.g. ε = 1 %, δ = e⁻⁴ ≈ 1.8 %: w = 272, d = 4</div>
        <div class="formula">HLL: bucket = first p bits of h(x), rank = position of the first 1 in the rest, R[bucket] = max(R, rank)</div>
        <div class="formula">Ê = α_m · m² / Σ 2^(−R_i) · if Ê ≤ 2.5m and V empty registers: Ê = m · ln(m / V) · error ≈ 1.04 / √m · merge: R = max(R_A, R_B)</div>`,
      diagram: {
        w: 1100, h: 230, title: 'One stream, two sketches', desc: 'Each item is hashed; Count-Min updates one counter per row, HyperLogLog updates one register; both merge across partitions.',
        nodes: [['s', 10, 85, 160, 60, 'Stream', 'page views', 'slate'], ['h', 220, 85, 160, 60, 'Hash', '32-bit, seeded', 'amber'], ['cm', 440, 10, 220, 60, 'Count-Min d × w', '+1 in each row', 'blue'], ['hl', 440, 160, 220, 60, 'HyperLogLog m regs', 'max(rank)', 'purple'], ['q1', 720, 10, 170, 60, 'min over rows', 'frequency ≥ true', 'blue'], ['q2', 720, 160, 170, 60, 'harmonic mean', '≈ distinct ± 1.04/√m', 'purple'], ['mg', 940, 85, 150, 60, 'Merge', 'add / max', 'green']],
        edges: [['s', 'h', ''], ['h', 'cm', 'd columns'], ['h', 'hl', 'bucket, rank'], ['cm', 'q1', 'query'], ['hl', 'q2', 'estimate'], ['q1', 'mg', ''], ['q2', 'mg', '']]
      },
      legend: [['amber', 'Hashing'], ['blue', 'Count-Min'], ['purple', 'HyperLogLog'], ['green', 'Merge']]
    },
    D: {
      intro: 'A 20 000-view stream over 2 000 pages follows a Zipf curve: a few pages are very popular. First insert one page into a Count-Min sketch and see the counter it hits in each row. Then compare estimated and true counts for every page, check the error against the εN bound, and see which pages pass the heavy-hitter threshold. Next, hash ids into a small HyperLogLog: see each hash’s bucket bits and leading zeros. Estimate distinct counts from 10 to 100 000 and see how the error shrinks with more registers. Finally, merge two HLLs. The sliders set the Count-Min width and the HLL precision p.',
      whatif: 'Set the width to 50. How far above the bound does the worst page go, and is any page ever under-counted?',
      reality: 'Production HLLs use 64-bit hashes and bias-correction tables (HLL++) so that small and very large cardinalities are accurate too.'
    },
    E: [
      ['Insert', 'Hash into d rows.', 'Count frequencies.', 'page 1 → 4 counters', 'Item', 'Counters', 'Query.'],
      ['Estimate & bound', 'Minimum across rows.', 'Guaranteed over-estimate.', 'mean +11.6, max +72, bound 200', 'Sketch', 'f̂ ≥ f', 'Heavy hitters.'],
      ['Heavy hitters', 'Report f̂ ≥ φN.', 'Top items.', 'φ = 1 %: 13 true, 1 false alarm, 0 missed', 'Estimates', 'Top list', 'HLL.'],
      ['HLL update', 'Bucket bits + rank.', 'Distinct counting.', 'p = 4: id 1999 → bucket 10, rank 4', 'Hash', 'Registers', 'Estimate.'],
      ['Estimate & error', 'Harmonic mean, 1.04/√m.', 'Accuracy vs memory.', 'p = 10: 100 000 → 101 171 (768 B)', 'Registers', 'Ê', 'Merge.'],
      ['Merge', 'Register-wise max.', 'Union across partitions.', '30 000 ∪ 30 000 (10 000 shared) → 49 697', 'Two HLLs', 'Union HLL', 'Use.']
    ],
    F: [
      { term: 'Sketch', alias: ['sketch', 'probabilistic data structure', 'streaming algorithm', 'synopsis'], def: 'A small, fixed-size summary answering one query approximately with a known error.', purpose: 'Big or unbounded data in little memory.', how: 'Hash items into counters or registers.', example: '4.3 KB for 20 000 views.', related: 'Count-Min sketch', deep: '<p>Bloom filters (membership), Count-Min (frequency), HLL (cardinality) and KLL or t-digest (quantiles) are the common families.</p>' },
      { term: 'Count-Min sketch', alias: ['count-min', 'count min', 'cms', 'count-min sketch', 'frequency sketch'], def: 'd rows of w counters; estimate = minimum of an item’s d counters.', purpose: 'Approximate frequencies.', how: 'w = ⌈e/ε⌉, d = ⌈ln 1/δ⌉.', example: '4 × 272: mean +11.6.', related: 'Heavy hitters', deep: '<p>Count sketch uses ± updates and a median, giving unbiased estimates with two-sided error.</p>' },
      { term: 'Conservative update', alias: ['conservative update', 'minimal increment'], def: 'Raise only the counters that are below the new minimum estimate.', purpose: 'Smaller over-counts.', how: 'T = max(T, f̂ + 1).', example: 'Mean +11.6 → +5.2.', related: 'Count-Min sketch', deep: '<p>It no longer supports deletions or simple merging by addition.</p>' },
      { term: 'Heavy hitters', alias: ['heavy hitters', 'top-k', 'frequent items', 'trending', 'misra-gries', 'space-saving'], def: 'Items whose frequency exceeds a fraction φ of the stream.', purpose: 'Trending and abuse detection.', how: 'Keep candidates with f̂ ≥ φN.', example: '13 found, 1 false alarm.', related: 'Count-Min sketch', deep: '<p>Because f̂ ≥ f, no true heavy hitter is missed; Misra-Gries and Space-Saving solve top-k deterministically.</p>' },
      { term: 'HyperLogLog', alias: ['hyperloglog', 'hll', 'hll++', 'pfcount', 'approx_count_distinct', 'cardinality'], def: 'Estimates the number of distinct items from the maximum hash ranks in m registers.', purpose: 'Distinct counts in kilobytes.', how: 'Bucket by p bits, keep max rank, harmonic mean.', example: '768 B, 1.2 % error.', related: 'Register rank', deep: '<p>Redis uses p = 14 (16 384 registers, 12 KB, about 0.81 % error).</p>' },
      { term: 'Register rank', alias: ['rank', 'leading zeros', 'rho', 'register', 'bucket'], def: 'Position of the first 1-bit after the bucket bits.', purpose: 'Evidence of how many distinct items were seen.', how: 'clz(remaining bits) + 1.', example: 'Rank 4 ≈ 1 in 16.', related: 'HyperLogLog', deep: '<p>A rank of k has probability 2^−k, so the maximum grows like log₂ n.</p>' },
      { term: 'Mergeable sketch', alias: ['merge', 'mergeable', 'union', 'pfmerge', 'rollup'], def: 'Sketches of parts combine into the sketch of the whole.', purpose: 'Distributed and incremental aggregation.', how: 'CMS: add counters; HLL: max registers.', example: '49 697 vs 50 000.', related: 'HyperLogLog', deep: '<p>Intersections are only estimated indirectly (inclusion–exclusion), with larger error.</p>' }
    ],
    G: function () {
      const K = VCS.skt, S = K.stream(), ex = K.exact(S), C = K.build(S, 272, 4), Cc = K.build(S, 272, 4, true), C1 = K.build(S, 272, 1), C50 = K.build(S, 50, 4);
      const e = K.errors(C, ex), ec = K.errors(Cc, ex), e1 = K.errors(C1, ex), e50 = K.errors(C50, ex), hh = K.heavy(C, ex, 0.01);
      const H4 = K.hll(4), u = K.hadd(H4, 1999), big = K.hest(K.hbuild(K.distinct(100000), 10)), sm = K.hest(K.hbuild(K.distinct(1000), 10));
      const A = K.hbuild(K.distinct(30000, 2, 0), 10), B = K.hbuild(K.distinct(30000, 2, 20000), 10), M = K.hest(K.merge(A, B)), cv = K.errCurve();
      const top = [...ex.entries()].sort((a, b) => b[1] - a[1])[0];
      return {
        intro: '20 000 page views over 2 000 pages (Zipf, s = 1.1), of which 1 313 pages appear. Count-Min with ε = 1 %, δ ≈ 1.8 %; HyperLogLog with p = 10.',
        steps: [
          ['Size the Count-Min sketch', `<div class="calc">w = ⌈e / 0.01⌉ = 272 · d = ⌈ln(1/e⁻⁴)⌉ = 4 (δ ≈ 1.8 %) · ${e.bytes.toLocaleString('en')} bytes · bound εN = ${e.bound.toFixed(0)}</div>`],
          ['Query the top page', `<div class="calc">page ${top[0]}: true ${top[1].toLocaleString('en')}, estimate ${K.query(C, top[0]).toLocaleString('en')} (min of ${K.cols(C, top[0]).map((c, j) => C.T[j][c]).join(', ')})</div>`],
          ['Errors over all pages', `<div class="calc">mean over-count ${e.mean.toFixed(1)}, max ${e.max}, under-counts ${e.under}, beyond the bound ${(e.beyond * 100).toFixed(1)} % · conservative update: mean ${ec.mean.toFixed(1)}, max ${ec.max}<br>d = 1: mean ${e1.mean.toFixed(1)}, ${(e1.beyond * 100).toFixed(1)} % beyond · w = 50: mean ${e50.mean.toFixed(1)}, max ${e50.max}</div>`],
          ['Heavy hitters, φ = 1 %', `<div class="calc">threshold ${hh.thr} views: ${hh.truth.length} true, ${hh.rep.length} reported, false alarms ${hh.fp.join(', ') || 'none'}, missed <span class="hl">${hh.missed.length}</span></div>`],
          ['HLL update (p = 4)', `<div class="calc">h(1999) = ${K.bits(u.h)} → bucket ${K.bits(u.h).slice(0, 4)}₂ = ${u.b}, rest starts ${K.bits(u.h).slice(4, 9)}… → rank ${u.r}</div>`],
          ['HLL estimates (p = 10, 768 bytes)', `<div class="calc">1 000 distinct → ${Math.round(sm.est).toLocaleString('en')} (${sm.mode}) · 100 000 → ${Math.round(big.est).toLocaleString('en')} (${big.mode}), standard error ${(big.se * 100).toFixed(2)} %</div>`],
          ['Error versus registers (8 hash seeds, 50 000 ids)', `<div class="calc">${cv.map(c => `m = ${c.m}: ${(c.rmse * 100).toFixed(1)} % (theory ${(c.theory * 100).toFixed(1)} %)`).join(' · ')}</div>`],
          ['Merge', `<div class="calc">A ≈ ${Math.round(K.hest(A).est).toLocaleString('en')}, B ≈ ${Math.round(K.hest(B).est).toLocaleString('en')}, max(A, B) ≈ <span class="hl">${Math.round(M.est).toLocaleString('en')}</span> (true union 50 000)</div>`]
        ],
        result: `<p>4.3 KB answers every page’s count within ${e.max} views, and 768 bytes count 100 000 distinct ids within ${(Math.abs(big.est - 1e5) / 1000).toFixed(1)} %. Both sketches merge across partitions.</p>`,
        interpret: 'Pick the error you can live with, and the sketch size follows from it, not from the data size.',
        tryit: ['You need distinct counts within about 2 % standard error. How many HLL registers, and how many bytes at 6 bits each?', '<div class="calc">1.04/√m ≤ 0.02 → m ≥ 2 704 → m = 4 096 (p = 12) → <span class="hl">3 072 bytes</span></div>'],
        verify: { distinct: ex.size, top, bytes: e.bytes, bound: Math.round(e.bound), cms: [+e.mean.toFixed(1), e.max, e.under, e.beyond], cons: [+ec.mean.toFixed(1), ec.max], d1: +e1.mean.toFixed(1), hh: [hh.thr, hh.truth.length, hh.rep.length, hh.missed.length], upd: [u.b, u.r], est: [Math.round(sm.est), Math.round(big.est)], merge: Math.round(M.est), curve: cv.map(c => [c.m, +c.rmse.toFixed(3)]) }
      };
    },
    H: {
      tables: [
        { title: 'Count-Min sizes on the 20 000-view stream', head: ['w × d', 'Bytes', 'Mean over-count', 'Max over-count', 'Bound εN'], rows: [['50 × 4', '800', '132.7', '667', '1 087'], ['100 × 4', '1 600', '52.2', '252', '544'], ['272 × 4', '4 352', '11.6', '72', '200'], ['1 000 × 4', '16 000', '1.0', '47', '54']] },
        { title: 'HyperLogLog precision', head: ['p', 'Registers', 'Bytes (6-bit)', 'Standard error'], rows: [['4', '16', '12', '26 %'], ['10', '1 024', '768', '3.25 %'], ['12', '4 096', '3 072', '1.6 %'], ['14', '16 384', '12 288', '0.81 %']] },
        { title: 'Which structure?', head: ['Question', 'Sketch', 'Error'], rows: [['Have I seen x?', 'Bloom filter', 'False positives only'], ['How often x?', 'Count-Min', 'Over-estimates only'], ['How many distinct?', 'HyperLogLog', '± 1.04/√m'], ['Median / p99?', 'KLL, t-digest', 'Rank error']] }
      ],
      choose: { options: ['HyperLogLog', 'Count-Min sketch', 'Exact hash map / set', 'Bloom filter'], questions: [['Daily unique visitors per country, rolled up into months', [3, 0, 1, 0], [1, 0, 0, 0], 'Mergeable distinct count.'], ['Find IP addresses sending more than 1 % of traffic on a router', [0, 3, 1, 0], [0, 1, 0, 0], 'Heavy hitters.'], ['Billing: exact number of API calls per customer', [0, 0, 3, 0], [0, 0, 1, 0], 'Must be exact.'], ['Skip disk reads for keys that are definitely absent', [0, 0, 0, 3], [0, 0, 0, 1], 'Membership.']] }
    },
    I: {
      adv: [['Tiny, fixed memory', 'Independent of data size.'], ['One pass, O(1) updates', 'Works on streams.'], ['Mergeable', 'Distributed and incremental.'], ['Known error', 'Chosen up front.']],
      dis: [['Approximate', 'Not for billing or audits.'], ['One question each', 'No ad-hoc queries.'], ['Hash quality matters', 'Bad hashes break the bounds.']],
      lim: [['Count-Min error scales with N', 'Rare items get relatively large errors.'], ['HLL intersections are weak', 'Inclusion–exclusion adds error.'], ['No listing of items', 'Sketches cannot enumerate keys.']],
      apps: [['Unique visitors and users', ''], ['Network heavy hitters', ''], ['Trending topics', ''], ['Query engines’ approx_count_distinct', '']]
    },
    J: {
      defs: [['Count-Min sketch', `A ${kw('d × w')} counter table whose ${kw('row minimum')} over-estimates frequency.`], ['HyperLogLog', `A distinct-count sketch using the ${kw('maximum leading-zero rank')} per register.`], ['Mergeable', `Sketches of parts ${kw('combine')} into the sketch of the whole.`]],
      two: [['Why can a Count-Min sketch never under-count?', '<p>Every counter for x was incremented by every occurrence of x; collisions only add.</p>'], ['Why do duplicates not change an HLL?', '<p>The same item gives the same hash, bucket and rank; max is unchanged.</p>'], ['How do you merge two HLLs?', '<p>Take the register-wise maximum.</p>']],
      five: [['Size a Count-Min sketch for ε = 0.1 % and δ = 1 %.', '<p>w = ⌈e/0.001⌉ = 2 719, d = ⌈ln 100⌉ = 5.</p>'], ['Explain the HyperLogLog estimate and its error.', '<p>Bucket, rank, harmonic mean, α, linear counting, 1.04/√m.</p>']],
      ten: [['Compare exact counting, Bloom filters, Count-Min sketches and HyperLogLog for analytics on a large event stream, with sizing and error analysis.', '<p>Full answer.</p>']],
      numerical: [['ε = 1 %: Count-Min width?', '<div class="calc">⌈2.718 / 0.01⌉ = <span class="hl">272</span></div>'], ['HLL with p = 12: standard error?', '<div class="calc">1.04 / √4 096 = <span class="hl">1.6 %</span></div>'], ['Counters 9, 7, 12, 8 for x. Estimate?', '<div class="calc"><span class="hl">7</span></div>']],
      marks: '<ul class="mb-0"><li>Count-Min: 4.</li><li>HyperLogLog: 4.</li><li>Merging and choice: 2.</li></ul>',
      keywords: ['sketch', 'Count-Min', 'hash rows', 'minimum', 'epsilon', 'delta', 'conservative update', 'heavy hitters', 'HyperLogLog', 'register', 'rank', 'leading zeros', 'harmonic mean', 'linear counting', 'standard error', 'merge']
    },
    K: [
      { t: 'mcq', q: 'How does a Count-Min sketch answer a frequency query for x?', o: ['The minimum of x’s counters across the d rows', 'The average of all counters', 'The maximum of x’s counters', 'The sum of x’s counters'], a: 0, why: 'Minimum is least polluted.', no: [null, 'Not per item.', 'Most polluted.', 'Counts d times.'] },
      { t: 'tf', q: 'True or false: a Count-Min sketch can under-estimate an item’s count.', a: false, why: 'Collisions only add (without deletions).' },
      { t: 'num', q: 'What width w gives ε = 0.5 % (w = ⌈e/ε⌉)?', a: 544, tol: 0.001, why: '2.71828 / 0.005 = 543.7 → 544.' },
      { t: 'num', q: 'An HLL has p = 14. How many registers does it have?', a: 16384, tol: 0.001, why: '2¹⁴.' },
      { t: 'fill', q: 'Two HyperLogLogs are merged by taking the register-wise ____.', a: ['maximum', 'max'], why: 'Max.' },
      { t: 'mcq', q: 'An HLL with p = 4 sees a hash 1010 0001…: which register and rank?', o: ['Register 10, rank 4', 'Register 4, rank 10', 'Register 10, rank 1', 'Register 1, rank 4'], a: 0, why: '1010₂ = 10; 0001 → first 1 at position 4.', no: [null, 'Swapped.', 'Rank counts to the first 1.', 'Bucket is 1010.'] },
      { t: 'tf', q: 'True or false: adding the same id a million times to an HLL leaves the estimate unchanged after the first time.', a: true, why: 'Same hash, same rank.' },
      { t: 'match', q: 'Match the question to the sketch.', o: [['Membership', 'Bloom filter'], ['Frequency', 'Count-Min'], ['Distinct count', 'HyperLogLog'], ['Percentiles', 't-digest / KLL']], why: 'Families.' },
      { t: 'scn', q: 'A Count-Min sketch reports 250 views for a page that is actually rare. Why?', o: ['Its counters collide with popular pages in every row', 'The hash is broken', 'The page was deleted', 'Conservative update was used'], a: 0, why: 'Collisions add counts.', no: [null, 'Collisions are normal.', 'No.', 'That reduces error.'] },
      { t: 'order', q: 'Order a HyperLogLog update.', o: ['Hash the item to 32 bits', 'Take the first p bits as the register index', 'Find the first 1-bit in the remaining bits', 'Set the register to the larger of its value and that rank'], why: 'Update.' }
    ],
    L: { scenario: 'Explain how you would count unique users and top pages on a high-volume event stream.', model: '<p>“I would use sketches rather than exact sets. For distinct users, a HyperLogLog hashes each id and uses the first p bits to pick a register, which keeps the largest leading-zero rank of the rest. The harmonic mean of 2<sup>−R</sup> gives the estimate, with about 1.04/√m error. With p = 10, 768 bytes estimated 100 000 ids as 101 171. Duplicates do not change it, and daily sketches merge into weekly or monthly ones by taking the register-wise maximum: 30 000 and 30 000 ids with 10 000 shared merged to 49 697. For page counts, a Count-Min sketch of 4 rows × 272 counters, sized for ε = 1 % and δ ≈ 2 %, estimates each page as the minimum of its four counters. It never under-counts, averaged 11.6 views too high on 20 000 views, and kept every page within the 200-view bound. Pages whose estimate passes 1 % of traffic are the heavy hitters, and none are missed. Exact counts stay for billing.”</p>', checklist: ['Why sketches', 'Count-Min insert/query', 'Sizing from ε and δ', 'Heavy hitters', 'HLL bucket and rank', 'Error 1.04/√m', 'Merging'] },
    M: {
      myths: [['Approximate means unreliable.', 'The error is bounded and chosen in advance.', ''], ['HLL error grows with the number of items.', 'Relative error depends only on m.', ''], ['Count-Min errors can go either way.', 'Always over-estimates.', ''], ['You can list the distinct items from an HLL.', 'It stores only ranks.', ''], ['More rows always beat wider rows.', 'Width sets ε; depth only sets δ.', '']],
      sheet: { def: 'Fixed-size, mergeable summaries answering frequency and distinct-count queries with bounded error.', flow: 'hash → CMS: +1 in d rows / HLL: max rank in 1 register → min / harmonic mean → merge', points: ['f̂ = min of d counters ≥ f.', 'w = ⌈e/ε⌉, d = ⌈ln 1/δ⌉.', 'Heavy hitters: f̂ ≥ φN, none missed.', 'HLL: p bits bucket, rank = first 1.', 'Error ≈ 1.04/√m.', 'Merge: add counters / max registers.'], keywords: ['Count-Min', 'HyperLogLog', 'rank', 'merge', 'heavy hitters'] }
    }
  });
})();
