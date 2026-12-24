/* VisualCS content — amortised analysis: averaging cost over a worst-case sequence of operations (vs average-case and probabilistic analysis), the aggregate, accounting and potential methods, applied to multipop stacks, the binary counter and dynamic tables with doubling (and contraction at one quarter), giving O(1) amortised cost per operation (sections A–M). Simulation: js/viz/amortized-analysis.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Dynamic table with doubling; per-insert actual cost, accounting credit (charge 3) and potential Φ = 2·num − size. */
  function table(n, charge = 3) {
    let size = 0, num = 0, credit = 0, total = 0; const rows = [];
    for (let i = 1; i <= n; i++) {
      let c = 1, expanded = false; const phi0 = size === 0 ? 0 : 2 * num - size;
      if (num === size) { c += num; size = size === 0 ? 1 : 2 * size; expanded = true; }
      num++; total += c; credit += charge - c; const phi = 2 * num - size;
      rows.push({ i, c, size, num, expanded, credit, phi, amort: c + phi - phi0, total });
    }
    return rows;
  }
  /** Table with insert/delete, doubling when full and halving when load drops below 1/4 (CLRS potential). */
  function tableOps(ops) {
    let size = 0, num = 0, total = 0; const Phi = () => size === 0 ? 0 : (2 * num >= size ? 2 * num - size : size / 2 - num); const rows = [];
    ops.forEach(op => { const p0 = Phi(); let c = 1, ev = ''; if (op === '+') { if (num === size) { c += num; size = size ? 2 * size : 1; ev = 'expand'; } num++; } else { if (num === 0) return; num--; if (size > 1 && num < size / 4) { c += num; size = size / 2; ev = 'contract'; } } total += c; rows.push({ op, c, num, size, phi: Phi(), amort: c + Phi() - p0, ev, total }); });
    return rows;
  }
  /** Binary counter: bits flipped by each INCREMENT. */
  function counter(n, k = 16) { const bits = Array(k).fill(0); let total = 0; const flips = []; for (let i = 0; i < n; i++) { let j = 0, f = 0; while (j < k && bits[j] === 1) { bits[j] = 0; j++; f++; } if (j < k) { bits[j] = 1; f++; } total += f; flips.push(f); } return { total, flips, bits }; }
  /** Multipop stack: ops like ['push', 'push', ['pop', 3]]. */
  function stack(ops) { let s = 0, total = 0; const costs = ops.map(op => { if (op === 'push') { s++; total++; return 1; } const k = Math.min(op[1], s); s -= k; total += k; return k; }); return { total, costs, size: s }; }
  VCS.amort = { table, tableOps, counter, stack };

  VCS.defineTopic('amortized-analysis', {
    tagline: '<b>Amortised analysis</b> averages the cost of operations over a <b>worst-case sequence</b>: a table that doubles occasionally pays O(n) for one insert, yet n inserts cost under 3n — <b>O(1) amortised</b>. Three methods prove it: <b>aggregate</b>, <b>accounting</b> and <b>potential</b>.',
    A: {
      what: 'Dynamic data structures face a succession of inserts, deletes, retrievals or overwrites, and worst-case analysis of each operation separately can be too pessimistic, both for the total cost and for the average cost per operation of maintaining the structure — particularly for self-adjusting structures such as splay trees. Amortised analysis instead determines an amortised (“time-averaged”) cost per operation: the total cost of a worst-case sequence of n operations, divided by n. The word comes from accounting, where a large cost incurred in one period is spread over the periods it benefits. Note the differences: average-case analysis averages over all possible inputs; probabilistic analysis averages over random choices; amortised analysis averages over a sequence of operations, assumes worst-case input and involves no probability — it is a guarantee. There are three techniques. Aggregate method: show that any sequence of n operations costs at most T(n) in total, so each costs T(n)/n amortised (all operations get the same amortised cost). Accounting method: charge each operation an amortised cost ĉᵢ, possibly different from its actual cost cᵢ; when ĉᵢ > cᵢ the difference is stored as credit on specific objects in the structure, and later expensive operations spend it. The credit must never go negative: Σĉᵢ ≥ Σcᵢ for every prefix of the sequence. Potential method: define a potential function Φ mapping the state Dᵢ of the structure to a real number, with Φ(D₀) = 0 and Φ(Dᵢ) ≥ 0; the amortised cost is ĉᵢ = cᵢ + Φ(Dᵢ) − Φ(Dᵢ₋₁), so Σĉᵢ = Σcᵢ + Φ(Dₙ) − Φ(D₀) ≥ Σcᵢ. Potential is “prepaid work” stored in the whole structure rather than on individual objects. Classic examples. Stack with MULTIPOP(k): a single MULTIPOP can cost O(n), but each object is popped at most once per push, so n operations cost O(n) — O(1) amortised (accounting: charge 2 per push, 0 per pop; potential: Φ = stack size). Binary counter: INCREMENT flips trailing 1s to 0 and one 0 to 1, worst case k flips, but bit j flips ⌊n/2ʲ⌋ times in n increments, so the total is < 2n (accounting: charge 2 for setting a bit, the spare credit pays for resetting it; potential: Φ = number of 1s). Dynamic tables: we do not know in advance how big a table to allocate. Allocate a small table and, when it is full, create a table twice as large and copy every item across. Insert i costs i if i − 1 is an exact power of 2 (the table was full), else 1. Aggregate: total ≤ n + Σⱼ 2ʲ (j up to lg n) < n + 2n = 3n, so each insert costs O(1) amortised — 3. Accounting: charge 3 per insert: 1 pays for the insert itself, 1 for moving this item at the next expansion, 1 for moving an older item that has already spent its credit. Potential: Φ = 2·num − size, which is 0 just after an expansion and equals size when the table is full, exactly paying for the copy: every insert then has amortised cost 3. If deletions are allowed, the table may also be contracted, but halving as soon as it is half full can make alternating inserts and deletes cost Θ(n) each (thrashing). Instead halve when the load factor α = num/size falls below 1/4, with Φ = 2·num − size when α ≥ 1/2 and size/2 − num when α < 1/2; every operation then has amortised cost at most 3. Amortised analysis underlies the guarantees for dynamic arrays (std::vector, ArrayList, Python lists), splay trees, Fibonacci heaps, union-find, and hash-table resizing.',
      why: 'Many of the most-used data structures have occasional expensive operations; amortised analysis proves that they are cheap on average over any sequence, which is the guarantee programmers actually rely on.',
      problem: 'Bound the total cost of a sequence of operations tightly when a few operations are expensive and most are cheap.',
      where: 'Dynamic arrays and hash-table resizing, splay trees, Fibonacci heaps, union-find with path compression, garbage collectors, persistent data structures.',
      happens: 'Pick a method → aggregate: total ÷ n · accounting: charge, store credit, never negative · potential: ĉ = c + ΔΦ with Φ ≥ 0.',
      model: '<b>Saving up for a yearly bill:</b> put aside a little each month and the big annual payment is already covered — the average monthly cost is small even though one month is expensive.',
      outcomes: ['Distinguish amortised, average-case and probabilistic analysis.', 'Apply the aggregate method.', 'Design credits for the accounting method.', 'Choose a potential function and compute amortised costs.', 'Analyse dynamic tables with expansion and contraction.']
    },
    B: {
      title: 'Why appending to a list is O(1)',
      story: 'A Python list holding 16 items is full. Appending item 17 allocates room for 32 and copies all 16 items — 17 units of work for one append. Yet the 16 appends before it each cost 1, and the next 15 will cost 1 too. Over 32 appends the total is 32 + (1 + 2 + 4 + 8 + 16) = 63 < 3 × 32. Charging 3 per append (one for the item, two saved for future copies) always covers the bill: the credit after every operation is never negative, and it drops to its lowest point right after each doubling.',
      life: [['💰', 'Monthly savings for a yearly bill', 'Accounting method.'], ['🏠', 'Moving to a bigger house', 'Doubling.'], ['🚗', 'Car servicing fund', 'Credit.'], ['🔋', 'Battery charge', 'Potential.'], ['📦', 'Buying boxes in bulk', 'Spread cost.']],
      tech: [['std::vector, ArrayList', 'Amortised O(1) push', ''], ['Hash-table resize', 'Rehash on growth', ''], ['Splay trees', 'O(lg n) amortised', ''], ['Union-find', 'Near-constant', '']],
      map: [['Monthly saving', 'Amortised charge', ''], ['Savings balance', 'Credit / potential', ''], ['Big bill', 'Expensive operation', ''], ['Never overdrawn', 'Credit ≥ 0', '']],
      reality: 'Growth factors other than 2 (1.5 in some libraries) still give O(1) amortised appends, trading memory waste against copying.'
    },
    C: {
      intro: 'Three ways to prove the same bound.',
      math: `<div class="formula">aggregate: ĉ = T(n)/n &nbsp;·&nbsp; accounting: Σĉᵢ ≥ Σcᵢ for every prefix &nbsp;·&nbsp; potential: ĉᵢ = cᵢ + Φ(Dᵢ) − Φ(Dᵢ₋₁), Φ ≥ 0 = Φ(D₀)</div>
        <div class="formula">dynamic table: Σcᵢ ≤ n + (1 + 2 + … ) < 3n · Φ = 2·num − size · ĉ = 3</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Amortised analysis toolkit', desc: 'Three methods, each giving an upper bound on the total actual cost.',
        nodes: [['s', 10, 70, 180, 60, 'Operation sequence', 'worst case', 'slate'], ['a', 250, 10, 230, 56, 'Aggregate', 'total T(n) ÷ n', 'blue'], ['c', 250, 74, 230, 52, 'Accounting', 'charge + credit ≥ 0', 'purple'], ['p', 250, 136, 230, 56, 'Potential', 'ĉ = c + ΔΦ', 'green'], ['b', 540, 70, 220, 60, 'Σĉ ≥ Σc', 'upper bound', 'amber'], ['r', 820, 70, 260, 60, 'O(1) amortised', 'per operation', 'green']],
        edges: [['s', 'a', ''], ['s', 'c', ''], ['s', 'p', ''], ['a', 'b', ''], ['c', 'b', ''], ['p', 'b', ''], ['b', 'r', '']]
      },
      legend: [['blue', 'Aggregate'], ['purple', 'Accounting'], ['green', 'Potential']]
    },
    D: {
      intro: 'Insert into a doubling table and watch actual cost spike while the running total stays under 3n, credit stays non-negative and the amortised cost stays 3.',
      whatif: 'Charge 2 instead of 3 per insert: when does the credit go negative?',
      reality: 'Memory allocators make the copy cheaper in practice, but the amortised bound is what guarantees it.'
    },
    E: [
      ['Why amortise', 'Worst case per op is pessimistic.', 'Sequence view.', 'Not probabilistic', 'Ops', 'Bound', 'Aggregate.'],
      ['Aggregate', 'Total ÷ n.', 'Simple.', 'Same ĉ for all', 'T(n)', 'ĉ', 'Accounting.'],
      ['Accounting', 'Charge, store credit.', 'Credit ≥ 0.', 'Per object', 'ĉᵢ', 'Bound', 'Potential.'],
      ['Potential', 'ĉ = c + ΔΦ.', 'Φ ≥ 0.', 'Global', 'Φ', 'Bound', 'Tables.'],
      ['Dynamic table', 'Double when full.', '< 3n total.', 'Φ = 2num − size', 'n', 'ĉ = 3', 'Contract.'],
      ['Contraction', 'Halve at α < 1/4.', 'Avoid thrash.', 'Two-piece Φ', 'Ops', 'ĉ ≤ 3', 'Done.']
    ],
    F: [
      { term: 'Amortised analysis', alias: ['amortised analysis', 'amortized analysis', 'amortised cost', 'amortized cost', 'amortised', 'amortized'], def: 'Bounding the average cost per operation over a worst-case sequence.', purpose: 'Tighter than per-op worst case.', how: 'Aggregate, accounting, potential.', example: 'Dynamic array push.', related: 'Potential function', deep: '<p>Tarjan, 1985.</p>' },
      { term: 'Aggregate method', alias: ['aggregate method', 'aggregate analysis'], def: 'Bound the total cost T(n) of n operations; each gets T(n)/n.', purpose: 'Simplest method.', how: 'Count work globally.', example: 'Counter: < 2n flips.', related: 'Accounting', deep: '<p>Same ĉ for every op type.</p>' },
      { term: 'Accounting method', alias: ['accounting method', 'banker’s method', 'credit'], def: 'Assign charges; excess stored as credit on objects pays for later work.', purpose: 'Different ĉ per op.', how: 'Credit never negative.', example: 'Charge 3 per insert.', related: 'Potential', deep: '<p>Σĉ ≥ Σc on every prefix.</p>' },
      { term: 'Potential method', alias: ['potential method', 'potential function', 'physicist’s method', 'phi'], def: 'ĉᵢ = cᵢ + Φ(Dᵢ) − Φ(Dᵢ₋₁) with Φ(D₀) = 0 and Φ ≥ 0.', purpose: 'Global prepaid work.', how: 'Choose Φ.', example: 'Φ = 2·num − size.', related: 'Splay trees', deep: '<p>Telescoping sum.</p>' },
      { term: 'Dynamic table', alias: ['dynamic table', 'dynamic array', 'table doubling', 'expansion'], def: 'An array that doubles when full and copies its items.', purpose: 'Unknown size.', how: 'Allocate 2× and copy.', example: 'Python list.', related: 'Contraction', deep: '<p>ĉ = 3 per insert.</p>' },
      { term: 'Table contraction', alias: ['contraction', 'table contraction', 'load factor', 'thrashing'], def: 'Halving the table when its load factor drops below 1/4.', purpose: 'Reclaim memory without thrashing.', how: 'Two-piece potential.', example: 'Insert/delete alternation.', related: 'Dynamic table', deep: '<p>Halving at 1/2 thrashes.</p>' },
      { term: 'Multipop stack', alias: ['multipop', 'multipop stack', 'binary counter', 'increment'], def: 'Classic examples: MULTIPOP(k) and counter INCREMENT are O(1) amortised.', purpose: 'Teaching examples.', how: 'Each item popped/reset once per push/set.', example: 'n ops cost O(n).', related: 'Aggregate', deep: '<p>Φ = stack size; Φ = number of 1s.</p>' }
    ],
    G: function () {
      const A = VCS.amort, R = A.table(32), last = R[R.length - 1], minCredit = Math.min(...R.map(r => r.credit)), am = [...new Set(R.map(r => r.amort))];
      const R2 = A.table(32, 2), neg = R2.find(r => r.credit < 0);
      const C = A.counter(16), St = A.stack(['push', 'push', 'push', ['pop', 2], 'push', 'push', ['pop', 4]]);
      const ops = ['+', '+', '+', '+', '+', '-', '-', '-', '-', '+'], T = A.tableOps(ops);
      return {
        intro: 'Thirty-two inserts into a doubling table, a 16-step counter and a multipop stack.',
        steps: [
          ['Actual costs', `<div class="calc">${R.filter(r => r.expanded).map(r => `#${r.i}: ${r.c}`).join(' · ')} (others 1)</div>`],
          ['Aggregate', `<div class="calc">total ${last.total} for n = 32 → ${(last.total / 32).toFixed(2)} per insert (< 3)</div>`],
          ['Accounting (charge 3)', `<div class="calc">minimum credit ${minCredit} — never negative · charge 2: negative at insert #${neg.i}</div>`],
          ['Potential Φ = 2num − size', `<div class="calc">amortised costs ${am.join(', ')} (insert #1 differs because Φ(D₀) = 0 with size 0)</div>`],
          ['Counter & stack', `<div class="calc">16 increments: ${C.total} flips (< 32) · stack ops cost ${St.costs.join('+')} = ${St.total}</div>`],
          ['Grow and shrink', `<div class="calc">${T.map(r => `${r.op}${r.ev ? '(' + r.ev + ')' : ''}`).join(' ')} · total ${T[T.length - 1].total} · max ĉ ${Math.max(...T.map(r => r.amort))}</div>`]
        ],
        result: `<p>32 inserts cost ${last.total} &lt; 96; with charge 3 the credit never goes negative.</p>`,
        interpret: 'Each method proves the same O(1) bound; potential is the most general.',
        tryit: ['Total cost of 64 inserts into a doubling table?', `<div class="calc">64 + 63 = <span class="hl">${A.table(64).pop().total}</span></div>`],
        verify: { total: last.total, minCredit, am, neg: neg.i, flips: C.total, st: St.total, tt: T[T.length - 1].total, tmax: Math.max(...T.map(r => r.amort)), t64: A.table(64).pop().total }
      };
    },
    H: {
      tables: [
        { title: 'Three methods', head: ['Method', 'Idea', 'Amortised costs', 'Must show'], rows: [['Aggregate', 'Total ÷ n', 'Same for all ops', 'T(n) bound'], ['Accounting', 'Credit on objects', 'Per op type', 'Credit ≥ 0'], ['Potential', 'Energy of whole structure', 'c + ΔΦ', 'Φ ≥ Φ(D₀)']] },
        { title: 'Classic results', head: ['Structure', 'Worst single op', 'Amortised', 'Potential'], rows: [['Multipop stack', 'O(n)', 'O(1)', 'stack size'], ['Binary counter', 'O(k)', 'O(1)', '# of 1 bits'], ['Doubling table', 'O(n)', 'O(1) (3)', '2·num − size'], ['Splay tree', 'O(n)', 'O(lg n)', 'Σ lg size']] }
      ],
      choose: { options: ['Aggregate', 'Accounting', 'Potential'], questions: [['All operations similar; easy to count total work', [3, 1, 1], [1, 0, 0], 'Sum.'], ['Clear “each item pays for its own future move”', [1, 3, 1], [0, 1, 0], 'Credits.'], ['Complex restructuring such as splaying', [0, 1, 3], [0, 0, 1], 'Φ.']] }
    },
    I: {
      adv: [['Tight bounds', 'Realistic totals.'], ['Deterministic guarantee', 'No probability.'], ['Explains self-adjusting structures', 'Splay trees.'], ['Guides design', 'Growth policies.']],
      dis: [['No per-op guarantee', 'Spikes remain.'], ['Finding Φ is an art', 'Creative step.'], ['Real-time systems', 'Latency matters.']],
      lim: [['Persistent structures', 'Re-executing an expensive op breaks it.'], ['Concurrency', 'Spikes block others.'], ['Constant factors', 'Hidden.']],
      apps: [['Dynamic arrays', ''], ['Hash tables', ''], ['Splay trees and Fibonacci heaps', ''], ['Union-find', '']]
    },
    J: {
      defs: [['Amortised cost', `Average cost per operation over a ${kw('worst-case sequence')}.`], ['Potential method', `${kw('ĉᵢ = cᵢ + Φ(Dᵢ) − Φ(Dᵢ₋₁)')} with ${kw('Φ ≥ 0')}.`], ['Accounting method', `Charges whose excess is stored as ${kw('credit')} that never goes negative.`]],
      two: [['Amortised vs average-case?', '<p>Sequence of ops, worst-case input, vs average over inputs.</p>'], ['Why charge 3 per table insert?', '<p>Insert itself + moving itself + moving an old item.</p>'], ['Why contract at 1/4, not 1/2?', '<p>Avoid thrashing.</p>']],
      five: [['Analyse table doubling by the aggregate method.', '<p>n + Σ2ʲ < 3n.</p>'], ['Analyse the binary counter by the potential method.', '<p>Φ = number of 1s; ĉ ≤ 2.</p>']],
      ten: [['Explain the three methods of amortised analysis using dynamic tables.', '<p>All three with numbers.</p>']],
      numerical: [['Actual cost of the 17th insert into a doubling table starting at size 1?', '<div class="calc"><span class="hl">17</span></div>'], ['Total cost of 32 inserts?', '<div class="calc">32 + 31 = <span class="hl">63</span></div>']],
      marks: '<ul class="mb-0"><li>Concept: 2.</li><li>Three methods: 5.</li><li>Dynamic table example: 3.</li></ul>',
      keywords: ['amortised analysis', 'aggregate', 'accounting', 'potential', 'credit', 'Φ', 'dynamic table', 'doubling', 'contraction', 'load factor', 'thrashing', 'multipop', 'binary counter', 'worst-case sequence', 'O(1) amortised']
    },
    K: [
      { t: 'mcq', q: 'Amortised analysis averages cost over…', o: ['A sequence of operations', 'All possible inputs', 'Random choices', 'Hardware runs'], a: 0, why: 'Definition.', no: [null, 'Average-case.', 'Probabilistic.', 'No.'] },
      { t: 'num', q: 'Amortised cost per insert into a doubling table under Φ = 2·num − size?', a: 3, tol: 0, why: 'CLRS.' },
      { t: 'tf', q: 'True or false: in the accounting method the stored credit may temporarily go negative.', a: false, why: 'Must stay ≥ 0.' },
      { t: 'num', q: 'Total actual cost of 32 inserts into a table that starts at size 1 and doubles?', a: 63, tol: 0, why: '32 + 31.' },
      { t: 'mcq', q: 'In the potential method, the amortised cost is…', o: ['cᵢ + Φ(Dᵢ) − Φ(Dᵢ₋₁)', 'cᵢ − Φ(Dᵢ)', 'Φ(Dₙ) / n', 'cᵢ · Φ'], a: 0, why: 'Definition.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'order', q: 'Order the steps of a doubling insert when the table is full.', o: ['Allocate a table twice as large', 'Copy every item across', 'Free the old table', 'Insert the new item'], why: 'Expansion.' },
      { t: 'match', q: 'Match structure to potential.', o: [['Multipop stack', 'Number of items'], ['Binary counter', 'Number of 1 bits'], ['Doubling table', '2·num − size'], ['Splay tree', 'Sum of log subtree sizes']], why: 'Classic.' },
      { t: 'fill', q: 'To avoid thrashing, a table is halved when its load factor drops below 1/____.', a: ['4'], why: 'Quarter.' },
      { t: 'scn', q: 'A dynamic array halves when half full and doubles when full. Alternating insert and delete at the boundary costs…', o: ['Θ(n) per operation', 'O(1) amortised', 'O(lg n)', 'Nothing'], a: 0, why: 'Thrashing.', no: [null, 'Fails here.', 'No.', 'No.'] },
      { t: 'mcq', q: 'In n increments of a binary counter, bit j flips…', o: ['⌊n/2ʲ⌋ times', 'n times', 'Once', 'j times'], a: 0, why: 'Aggregate.', no: [null, 'Only bit 0.', 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain amortised analysis with the dynamic-table example.', model: '<p>“<b>Amortised analysis</b> bounds the average cost per operation over a <b>worst-case sequence</b> — no probability involved. A <b>dynamic table</b> doubles when full: insert i costs i when i − 1 is a power of 2, else 1. <b>Aggregate</b>: n inserts cost ≤ n + Σ2ʲ < 3n, so 3 each. <b>Accounting</b>: charge 3 — 1 for the insert, 1 to move itself later, 1 to move an older item — and the <b>credit never goes negative</b>. <b>Potential</b>: Φ = 2·num − size is 0 after an expansion and equals the copy cost when full, so ĉ = c + ΔΦ = 3. With deletions, halve at load <b>1/4</b> (not 1/2) to avoid thrashing; a two-piece potential keeps every operation O(1) amortised. The same ideas analyse multipop stacks, binary counters and splay trees.”</p>', checklist: ['Definition', 'Not average-case', 'Aggregate', 'Accounting', 'Credit ≥ 0', 'Potential', 'ĉ = c + ΔΦ', 'Table doubling', 'Cost < 3n', 'Φ = 2num − size', 'Contraction at 1/4', 'Other examples'] },
    M: {
      myths: [['Amortised means average over random inputs.', 'Over a sequence, worst case.', ''], ['O(1) amortised means every op is O(1).', 'Spikes allowed.', ''], ['Any Φ works.', 'Must satisfy Φ ≥ Φ(D₀).', ''], ['Halving at half full is fine.', 'Thrashing.', ''], ['Amortised bounds are probabilistic.', 'Deterministic.', '']],
      sheet: { def: 'Average cost per operation over a worst-case sequence.', flow: 'aggregate (T(n)/n) · accounting (credit ≥ 0) · potential (ĉ = c + ΔΦ)', points: ['Table doubling: < 3n.', 'Charge 3.', 'Φ = 2num − size.', 'Contract at 1/4.', 'Counter < 2n flips.'], keywords: ['aggregate', 'accounting', 'potential', 'dynamic table'], formula: 'ĉᵢ = cᵢ + Φ(Dᵢ) − Φ(Dᵢ₋₁)' }
    }
  });
})();
