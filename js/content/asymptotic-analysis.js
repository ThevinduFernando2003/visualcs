/* VisualCS content — asymptotic analysis: Big-O, Ω and Θ with explicit witnesses c and n₀, the growth-rate ladder and what fits in a second, counting loop operations and reading doubling ratios, recurrences solved by recursion trees and the master theorem (sections A–M). Simulation: js/viz/asymptotic-analysis.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('asymptotic-analysis', {
    tagline: 'Describe how cost <b>grows</b> rather than how long one run takes. At a billion simple steps per second, one second handles n = 1 000 000 000 for a linear algorithm, 31 622 for a quadratic one, 1 000 for a cubic one and just 29 for 2ⁿ. To show 3n² + 10n + 5 = O(n²), pick <b>c = 4 and n₀ = 11</b>. Counting real loop iterations, doubling n multiplies the work by 2, 4 or 8, which identifies n, n² or n³. Recurrences T(n) = aT(n/b) + n^d follow the <b>master theorem</b>: merge sort is n log n, Karatsuba n^1.585, Strassen n^2.807.',
    A: {
      what: '<p><b>Asymptotic analysis</b> describes how an algorithm’s running time (or memory) grows with input size n. It ignores constant factors and small inputs, so results do not depend on the machine.</p><ul><li><b>f = O(g)</b> (upper bound): there exist c &gt; 0 and n₀ with f(n) ≤ c·g(n) for all n ≥ n₀.</li><li><b>f = Ω(g)</b> (lower bound): f(n) ≥ c·g(n) eventually.</li><li><b>f = Θ(g)</b>: both, a tight bound.</li></ul><p>The common <b>growth ladder</b> is 1 &lt; log n &lt; n &lt; n log n &lt; n² &lt; n³ &lt; 2ⁿ &lt; n!. For loops, <b>count how often the innermost operation runs</b>: nested loops multiply, sequential blocks add, and a loop variable that halves or doubles gives log n.</p><p>Divide-and-conquer algorithms give <b>recurrences</b> T(n) = a·T(n/b) + f(n). A <b>recursion tree</b> sums the work level by level. With f(n) = n^d, the <b>master theorem</b> compares d with log_b a: leaves dominate (Θ(n^{log_b a})), all levels are equal (Θ(n^d log n)), or the root dominates (Θ(n^d)).</p><p>Analyses can be <b>worst case</b>, <b>average case</b> or <b>amortised</b> (see the amortised analysis topic).</p>',
      why: 'Asymptotic thinking predicts which algorithm still works when data grows a thousandfold, long before you can measure it, and it is the shared language of algorithm design and technical interviews.',
      problem: 'Compare algorithms independently of hardware by how their cost grows with input size.',
      where: 'Choosing data structures and algorithms, capacity planning, spotting accidental quadratic code, analysing divide-and-conquer, complexity theory (P vs NP).',
      happens: 'Pick the basic operation → count it as a function of n (sums for loops, recurrences for recursion) → simplify to the dominant term → state O/Ω/Θ with witnesses if needed → sanity-check with doubling experiments.',
      model: '<b>Travel time:</b> walking, cycling and driving differ by a constant factor, so they are the same “growth class”. Going door to door versus visiting every pair of houses is a different class entirely: double the street and the pairs quadruple. Asymptotics cares about the second kind of difference.',
      outcomes: ['State and prove Big-O, Ω and Θ with witnesses c and n₀.', 'Order common growth functions and estimate feasible input sizes.', 'Count operations in loops, including logarithmic loops.', 'Read growth from doubling ratios.', 'Solve recurrences with recursion trees and the master theorem.', 'Distinguish worst, average and amortised analysis.']
    },
    B: {
      title: 'The report that worked on test data',
      story: 'A team’s duplicate-finder compared every record with every other one. On the 2 000-row test file it took about three seconds. On the first real file of 400 000 rows (200 times larger) it would have taken about 40 000 times longer, more than a day. Sorting the records first and comparing neighbours made it n log n, and the same file finished in seconds. Nobody had changed a constant factor; they had changed the growth class.',
      life: [['🚶', 'Walking vs driving', 'Constant factor.'], ['🤝', 'Everyone shakes hands', 'n² pairs.'], ['📖', 'Finding a word by halving a dictionary', 'log n.'], ['🗂️', 'Sorting cards by merging piles', 'n log n.'], ['🔐', 'Trying every password', '2ⁿ.']],
      tech: [['Profilers and benchmarks', 'Measure constants', ''], ['Doubling experiments', 'Estimate exponents', ''], ['Library docs', 'Document operation complexity', ''], ['Database query plans', 'Cost estimates', '']],
      map: [['Handshakes', 'Nested loops', ''], ['Dictionary halving', 'Binary search', ''], ['Merging piles', 'Merge sort recurrence', ''], ['Faster car', 'Constant factor', '']],
      reality: 'Constants still matter in practice: an O(n log n) algorithm with a large constant can lose to an O(n²) one on small inputs. That is why library sorts switch to insertion sort for short runs.'
    },
    C: {
      intro: 'Definitions and the master theorem.',
      math: `<div class="formula">f = O(g) ⇔ ∃ c &gt; 0, n₀: f(n) ≤ c·g(n) ∀ n ≥ n₀ · Ω: ≥ · Θ: both</div>
        <div class="formula">Σᵢ₌₁ⁿ 1 = n · Σᵢ₌₀ⁿ⁻¹ i = n(n−1)/2 · halving loop runs ⌊log₂ n⌋ times</div>
        <div class="formula">T(n) = aT(n/b) + Θ(n^d): d &lt; log_b a → Θ(n^{log_b a}) · d = log_b a → Θ(n^d log n) · d &gt; log_b a → Θ(n^d)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'From code to growth class', desc: 'Count, simplify, bound.',
        nodes: [['c', 10, 80, 170, 60, 'Code', 'loops, recursion', 'slate'], ['l', 240, 10, 200, 60, 'Loops', 'sums of counts', 'blue'], ['r', 240, 150, 200, 60, 'Recursion', 'recurrence T(n)', 'purple'], ['s', 510, 80, 200, 60, 'Simplify', 'dominant term', 'amber'], ['b', 780, 80, 200, 60, 'Bound', 'O, Ω, Θ', 'green']],
        edges: [['c', 'l', ''], ['c', 'r', ''], ['l', 's', 'closed form'], ['r', 's', 'tree / master'], ['s', 'b', 'witnesses c, n₀']]
      },
      legend: [['blue', 'Iteration'], ['purple', 'Recursion'], ['amber', 'Algebra'], ['green', 'Result']]
    },
    D: {
      intro: 'Compare growth curves from 1 to n! on a log scale and see the largest n each one can handle in one second. Find the witnesses c and n₀ that prove 3n² + 10n + 5 = O(n²). Run six real loop shapes, count their operations and read the growth class from the doubling ratios. Then expand the recursion tree of T(n) = aT(n/2) + n^d level by level and let the master theorem predict the result. The sliders set a and d for the recurrence.',
      whatif: 'Set a = 4, d = 2: every level of the recursion tree costs the same. Which case is that, and what is the answer?',
      reality: 'Real performance also depends on caches, memory layout and parallelism, which asymptotics deliberately ignores.'
    },
    E: [
      ['Growth ladder', 'Order functions.', 'Feasible sizes.', 'n² handles 31 622 in 1 s', 'f(n)', 'Ranking', 'Define.'],
      ['Big-O witness', 'Find c and n₀.', 'Prove a bound.', 'c = 4, n₀ = 11', 'f, g', 'Proof', 'Count.'],
      ['Count loops', 'Sum iterations.', 'Exact cost.', 'n(n−1)/2 = 130 816 at n = 512', 'Code', 'T(n)', 'Doubling.'],
      ['Doubling ratios', 'T(2n)/T(n).', 'Read exponent.', '×2, ×4, ×8', 'Counts', 'Class', 'Recurse.'],
      ['Recursion tree', 'Sum each level.', 'Solve T(n).', 'merge sort: n per level, log n levels', 'a, b, d', 'Levels', 'Master.'],
      ['Master theorem', 'Compare d with log_b a.', 'Shortcut.', 'Karatsuba n^1.585', 'a, b, d', 'Θ', 'Apply.']
    ],
    F: [
      { term: 'Big-O', alias: ['big-o', 'big o', 'o notation', 'upper bound', 'asymptotic upper bound'], def: 'f = O(g): eventually f ≤ c·g.', purpose: 'Upper bound on growth.', how: 'Find c, n₀.', example: '3n² + 10n + 5 = O(n²).', related: 'Big-Theta', deep: '<p>O is a set; “f = O(g)” means membership.</p>' },
      { term: 'Big-Omega', alias: ['omega', 'big-omega', 'lower bound', 'ω'], def: 'f = Ω(g): eventually f ≥ c·g.', purpose: 'Lower bound.', how: 'Find c, n₀.', example: 'Comparison sorting is Ω(n log n).', related: 'Big-O', deep: '<p>Lower bounds can be about algorithms or about problems.</p>' },
      { term: 'Big-Theta', alias: ['theta', 'big-theta', 'tight bound', 'θ'], def: 'Both O and Ω.', purpose: 'Exact growth class.', how: 'Two witnesses.', example: 'n(n−1)/2 = Θ(n²).', related: 'Big-O', deep: '<p>Informally people say O when they mean Θ.</p>' },
      { term: 'Growth rate', alias: ['growth rate', 'order of growth', 'complexity class', 'time complexity', 'space complexity'], def: 'How cost scales with n.', purpose: 'Compare algorithms.', how: 'Dominant term.', example: '1 < log n < n < n log n < n².', related: 'Doubling ratio', deep: '<p>Polynomial versus exponential is the line between tractable and intractable.</p>' },
      { term: 'Doubling ratio', alias: ['doubling', 'doubling experiment', 'empirical complexity'], def: 'T(2n)/T(n) → 2^k for n^k.', purpose: 'Estimate exponent from data.', how: 'Measure at n, 2n, 4n.', example: 'Ratio 4 → quadratic.', related: 'Growth rate', deep: '<p>log₂ of the ratio estimates the exponent k.</p>' },
      { term: 'Recurrence', alias: ['recurrence', 'recurrence relation', 'recursion tree', 'substitution method'], def: 'T(n) defined via smaller T.', purpose: 'Analyse recursion.', how: 'Tree, substitution, master.', example: 'T(n) = 2T(n/2) + n.', related: 'Master theorem', deep: '<p>Substitution proves a guessed bound by induction.</p>' },
      { term: 'Master theorem', alias: ['master theorem', 'master method', 'divide and conquer recurrence'], def: 'Solves T(n) = aT(n/b) + n^d.', purpose: 'Fast answers.', how: 'Compare d with log_b a.', example: 'Strassen n^2.807.', related: 'Recurrence', deep: '<p>Does not cover every recurrence, e.g. T(n) = T(n−1) + n.</p>' }
    ],
    G: function () {
      const Y = VCS.asy, f = n => 3 * n * n + 10 * n + 5, g = n => n * n, mx = Y.GROWTH.map(([s, fn]) => [s, Y.maxN(fn, 1e9)]), L = Object.fromEntries(Y.LOOPS.map(l => [l.id, Y.doubling(l, [256, 512])])), ex = Y.EXAMPLES.map(([n, a, b, d]) => [n, a, b, d, Y.master(a, b, d), Y.rec(a, b, d, 1024), Y.ratio(a, b, d, 1024)]);
      return {
        intro: 'Growth at 10⁹ steps per second; a Big-O proof; counted loops; five recurrences with b = 2.',
        steps: [
          ['Largest n in one second', `<div class="calc">${mx.map(([s, n]) => `${s}: ${isFinite(n) ? n.toLocaleString('en') : 'any'}`).join(' · ')}</div>`],
          ['Witness for 3n² + 10n + 5 = O(n²)', `<div class="calc">c = 4: 3n² + 10n + 5 ≤ 4n² ⇔ n² − 10n − 5 ≥ 0 ⇔ n ≥ 10.48 → n₀ = <span class="hl">${Y.witness(f, g, 4)}</span> · c = 5 → n₀ = ${Y.witness(f, g, 5)} · c = 18 → n₀ = ${Y.witness(f, g, 18)}</div>`],
          ['Counted loops, n = 256 → 512', `<div class="calc">${Y.LOOPS.map(l => `${l.big}: ${L[l.id][0].c.toLocaleString('en')} → ${L[l.id][1].c.toLocaleString('en')} (×${L[l.id][1].r.toFixed(2)})`).join('<br>')}</div>`],
          ['Triangle loop exactly', `<div class="calc">Σ i for i &lt; 512 = 512·511/2 = <span class="hl">${(512 * 511 / 2).toLocaleString('en')}</span> = Θ(n²)</div>`],
          ['Master theorem', `<div class="calc">${ex.map(([n, a, b, d, m]) => `${n}: a = ${a}, d = ${d}, log₂ a = ${m.crit.toFixed(3)} → case ${m.kase}, Θ(${m.big})`).join('<br>')}</div>`],
          ['Check by computing T(1024)/T(512)', `<div class="calc">${ex.map(([n, , , , , t, r]) => `${n} ${r.toFixed(2)}`).join(' · ')} (≈ 2^exponent; merge sort 2.2 because of the log factor)</div>`]
        ],
        result: '<p>Constants and lower-order terms only shift n₀; the exponent (or the log factor) decides which algorithm survives large inputs.</p>',
        interpret: 'For divide and conquer, ask whether the work is concentrated at the leaves, spread evenly, or at the root.',
        tryit: ['T(n) = 4T(n/2) + n. Master theorem?', '<div class="calc">log₂ 4 = 2 > 1 → <span class="hl">Θ(n²)</span></div>'],
        verify: { mx: mx.map(([, n]) => n), w: [Y.witness(f, g, 4), Y.witness(f, g, 5), Y.witness(f, g, 18), Y.witness(f, g, 3)], loops: Y.LOOPS.map(l => [L[l.id][0].c, L[l.id][1].c]), ms: ex.map(([, , , , m]) => [m.kase, m.big]), t: ex.map(([, , , , , t]) => t), rat: ex.map(([, , , , , , r]) => +r.toFixed(3)) }
      };
    },
    H: {
      tables: [
        { title: 'Largest n in one second at 10⁹ steps/s', head: ['Growth', 'n'], rows: [['log n', 'any'], ['n', '1 000 000 000'], ['n log n', '39 620 077'], ['n²', '31 622'], ['n³', '1 000'], ['2ⁿ', '29'], ['n!', '12']] },
        { title: 'Master theorem examples (b = 2)', head: ['Algorithm', 'a, d', 'Case', 'Θ'], rows: [['Binary search', '1, 0', '2', 'log n'], ['Merge sort', '2, 1', '2', 'n log n'], ['Karatsuba', '3, 1', '1', 'n^1.585'], ['Strassen', '7, 2', '1', 'n^2.807'], ['T = 2T(n/2) + n²', '2, 2', '3', 'n²']] },
        { title: 'Loop shapes', head: ['Loop', 'Count', 'Θ'], rows: [['Single', 'n', 'n'], ['Nested full', 'n²', 'n²'], ['Nested j < i', 'n(n−1)/2', 'n²'], ['Halving', '⌊log₂ n⌋', 'log n'], ['Outer n, inner doubling', 'n·⌈log₂ n⌉', 'n log n']] }
      ],
      choose: { options: ['O(log n)', 'O(n)', 'O(n log n)', 'O(n²)'], questions: [['Binary search in a sorted array', [3, 0, 0, 0], [1, 0, 0, 0], 'Halving.'], ['Sum an array', [0, 3, 0, 0], [0, 1, 0, 0], 'One pass.'], ['Merge sort', [0, 0, 3, 0], [0, 0, 1, 0], 'Recurrence.'], ['Compare every pair of items', [0, 0, 0, 3], [0, 0, 0, 1], 'Pairs.']] }
    },
    I: {
      adv: [['Machine-independent', 'Ignores constants.'], ['Predicts scaling', 'Before measuring.'], ['Common language', 'Docs, interviews.'], ['Guides design', 'Spot bad growth.']],
      dis: [['Hides constants', 'Small n can mislead.'], ['Worst case may be rare', 'Average matters too.'], ['Ignores hardware', 'Caches, parallelism.']],
      lim: [['Master theorem gaps', 'Not every recurrence.'], ['Input models', 'Average case needs a distribution.'], ['Large n₀', 'Galactic algorithms.']],
      apps: [['Algorithm choice', ''], ['Capacity planning', ''], ['Code review', ''], ['Complexity theory', '']]
    },
    J: {
      defs: [['Big-O', `f = O(g) if ${kw('f(n) ≤ c·g(n)')} for all n ≥ n₀.`], ['Big-Theta', `Both ${kw('upper and lower')} bounds hold.`], ['Master theorem', `Solves ${kw('T(n) = aT(n/b) + n^d')} by comparing d with log_b a.`]],
      two: [['Why ignore constants?', '<p>Machine-dependent; growth dominates for large n.</p>'], ['Why does a halving loop run log n times?', '<p>n/2^k = 1 → k = log₂ n.</p>'], ['How do doubling experiments reveal growth?', '<p>Ratio 2^k for n^k.</p>']],
      five: [['Prove 3n² + 10n + 5 = O(n²).', '<p>c = 4, n₀ = 11.</p>'], ['Solve T(n) = 2T(n/2) + n with a recursion tree.', '<p>n per level × log n levels.</p>']],
      ten: [['Explain asymptotic notation, operation counting and recurrence solving with examples, including the master theorem.', '<p>Full answer.</p>']],
      numerical: [['T(n) = 8T(n/2) + n²?', '<div class="calc"><span class="hl">Θ(n³)</span></div>'], ['Iterations of “for i < n: for j < i”, n = 10?', '<div class="calc"><span class="hl">45</span></div>'], ['Running time ratio when n doubles for Θ(n³)?', '<div class="calc"><span class="hl">8</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 3.</li><li>Counting: 3.</li><li>Recurrences: 4.</li></ul>',
      keywords: ['asymptotic', 'Big-O', 'Big-Omega', 'Big-Theta', 'witness', 'n₀', 'growth rate', 'logarithmic', 'linearithmic', 'quadratic', 'exponential', 'doubling ratio', 'recurrence', 'recursion tree', 'master theorem']
    },
    K: [
      { t: 'mcq', q: 'Which grows fastest?', o: ['2ⁿ', 'n³', 'n log n', 'n²'], a: 0, why: 'Exponential.', no: [null, 'Polynomial.', 'Slower.', 'Polynomial.'] },
      { t: 'num', q: 'How many times does “for i < n: for j < i: op()” run op() when n = 8?', a: 28, tol: 0.001, why: '8·7/2.' },
      { t: 'tf', q: 'True or false: 5n + 100 = O(n).', a: true, why: 'c = 6, n₀ = 100.' },
      { t: 'tf', q: 'True or false: n² = O(n log n).', a: false, why: 'n² grows faster.' },
      { t: 'fill', q: 'T(n) = aT(n/b) + n^d is solved by the ____ theorem.', a: ['master'], why: 'Master theorem.' },
      { t: 'num', q: 'An algorithm takes 2 s at n = 1 000 and 16 s at n = 2 000. Estimated exponent k in n^k?', a: 3, tol: 0.001, why: 'Ratio 8 = 2³.' },
      { t: 'mcq', q: 'T(n) = 2T(n/2) + n solves to…', o: ['Θ(n log n)', 'Θ(n)', 'Θ(n²)', 'Θ(log n)'], a: 0, why: 'Case 2.', no: [null, 'Missing log.', 'Too big.', 'Too small.'] },
      { t: 'match', q: 'Match the code to its growth.', o: [['Halve n until 1', 'log n'], ['One loop over n', 'n'], ['Two nested loops over n', 'n²'], ['Try all subsets', '2ⁿ']], why: 'Ladder.' },
      { t: 'scn', q: 'A dedupe job is fine on 2 000 rows but hangs on 400 000. It compares all pairs. Best fix?', o: ['Sort or hash so each record is compared with few others', 'Buy a faster CPU', 'Run it at night', 'Use more RAM'], a: 0, why: 'n² → n log n or n.', no: [null, 'Constant factor only.', 'Same growth.', 'Not the bottleneck.'] },
      { t: 'order', q: 'Order from slowest-growing to fastest.', o: ['log n', 'n', 'n log n', 'n²', '2ⁿ'], why: 'Ladder.' }
    ],
    L: { scenario: 'Explain how to analyse an algorithm’s running time asymptotically.', model: '<p>“Asymptotic analysis describes growth with n, ignoring constants: f = O(g) if f(n) ≤ c·g(n) for n ≥ n₀ — for 3n² + 10n + 5 ≤ 4n² that holds from n₀ = 11 — Ω is the matching lower bound and Θ both. Growth classes differ enormously: in one second at 10⁹ steps, n² handles 31 622 items but 2ⁿ only 29. For loops I count the inner operation — nested loops multiply, a triangle loop gives n(n−1)/2, a halving loop log₂ n — and doubling n multiplies the counts by 2, 4 or 8. For recursion I write T(n) = aT(n/b) + n^d and compare d with log_b a: merge sort’s equal levels give n log n, Karatsuba’s leaves give n^1.585 and a dominant root gives n^d.”</p>', checklist: ['Definitions with c, n₀', 'Growth ladder', 'Loop counting', 'Doubling', 'Recursion tree', 'Master theorem cases'] },
    M: {
      myths: [['O(n) is always faster than O(n²).', 'Only for large enough n.', ''], ['Big-O means exact running time.', 'It is an upper bound.', ''], ['Two nested loops are always n².', 'Depends on bounds (e.g. log inner).', ''], ['Constants never matter.', 'They matter in practice.', ''], ['Every recurrence fits the master theorem.', 'Not e.g. T(n−1) + n.', '']],
      sheet: { def: 'Classify growth of cost with n, ignoring constants.', flow: 'count → simplify → bound (c, n₀) → check by doubling', points: ['O ≤, Ω ≥, Θ both.', '1 < log n < n < n log n < n² < 2ⁿ.', 'Nested loops multiply.', 'Halving → log n.', 'Ratio 2^k ⇒ n^k.', 'Master: compare d with log_b a.'], keywords: ['Big-O', 'Θ', 'recurrence', 'master theorem', 'doubling'] }
    }
  });
})();
