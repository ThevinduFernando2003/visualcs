/* VisualCS content — randomised algorithms: the hiring problem (probabilistic analysis vs enforcing a random order), Las Vegas vs Monte Carlo algorithms, randomised quicksort and selection with expected O(n lg n) and O(n) time, Karger's contraction algorithm for minimum cut and its success probability, linear congruential generators, unbiasing a coin and shuffling (sections A–M). Simulation: js/viz/randomized-algorithms.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /** HIRE-ASSISTANT: indices hired when interviewing ranks in the given order. */
  const hire = ranks => { let best = 0; const h = []; ranks.forEach((r, i) => { if (r > best) { best = r; h.push(i); } }); return h; };
  const harmonic = n => { let s = 0; for (let i = 1; i <= n; i++) s += 1 / i; return s; };
  /** Quicksort comparisons; pivot = 'last' (deterministic) or a random generator. */
  function quicksort(arr, pivot) { const a = arr.slice(); let comps = 0; const go = (p, r) => { while (p < r) { if (pivot !== 'last') { const k = p + Math.floor(pivot() * (r - p + 1)); [a[k], a[r]] = [a[r], a[k]]; } const x = a[r]; let i = p - 1; for (let j = p; j < r; j++) { comps++; if (a[j] <= x) { i++; [a[i], a[j]] = [a[j], a[i]]; } } [a[i + 1], a[r]] = [a[r], a[i + 1]]; const q = i + 1; if (q - p < r - q) { go(p, q - 1); p = q + 1; } else { go(q + 1, r); r = q - 1; } } }; go(0, a.length - 1); return { comps, sorted: a }; }
  const expectedQS = n => 2 * (n + 1) * harmonic(n) - 4 * n;
  /** RANDOMIZED-SELECT: the i-th smallest (1-based), counting comparisons. */
  function select(arr, i, r) { let a = arr.slice(), comps = 0, rounds = 0; for (;;) { rounds++; if (a.length === 1) return { val: a[0], comps, rounds }; const x = a[Math.floor(r() * a.length)], lo = [], hi = []; let eq = 0; a.forEach(v => { comps++; if (v < x) lo.push(v); else if (v > x) hi.push(v); else eq++; }); if (i <= lo.length) a = lo; else if (i <= lo.length + eq) return { val: x, comps, rounds }; else { i -= lo.length + eq; a = hi; } } }
  /** Karger contraction: edges [[u, v]...], n vertices; returns cut size and contraction log. */
  function karger(n, edges, r) { const g = edges.map(e => e.slice()), lab = Array.from({ length: n }, (_, i) => i), log = []; let alive = n, E = g; while (alive > 2) { const [u, v] = E[Math.floor(r() * E.length)]; E = E.map(([a, b]) => [a === v ? u : a, b === v ? u : b]).filter(([a, b]) => a !== b); for (let k = 0; k < n; k++) if (lab[k] === v) lab[k] = u; alive--; log.push({ u, v, edges: E.length, lab: lab.slice() }); } return { cut: E.length, log, lab }; }
  /** Two 4-cliques joined by two edges: min cut 2. */
  const G8 = (() => { const e = []; [[0, 1, 2, 3], [4, 5, 6, 7]].forEach(c => { for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) e.push([c[i], c[j]]); }); e.push([3, 4], [2, 5]); return e; })();
  function kargerTrials(T, seed = 7) { const r = rng(seed); let ok = 0; for (let t = 0; t < T; t++) if (karger(8, G8, r).cut === 2) ok++; return ok / T; }
  /** Lehmer LCG x_{i+1} = a·x_i mod m. */
  const lcg = (a, m, x0, k) => { const out = []; let x = x0; for (let i = 0; i < k; i++) { x = (a * x) % m; out.push(x); } return out; };
  const period = (a, m, x0) => { let x = x0, p = 0; do { x = (a * x) % m; p++; } while (x !== x0 && p <= m); return p; };
  /** von Neumann: flip a p-biased coin in pairs; HT → 0, TH → 1. */
  function unbias(p, n, r) { const out = []; let flips = 0; while (out.length < n) { const a = r() < p, b = r() < p; flips += 2; if (a !== b) out.push(a ? 0 : 1); } return { out, flips, ones: out.filter(x => x).length }; }
  VCS.rand = { rng, shuffle, hire, harmonic, quicksort, expectedQS, select, karger, G8, kargerTrials, lcg, period, unbias };

  VCS.defineTopic('randomized-algorithms', {
    tagline: 'A <b>randomised algorithm</b> makes random choices as it runs, so no particular input is bad: <b>randomised quicksort</b> expects O(n lg n) on every input, <b>Las Vegas</b> algorithms are always right but random in time, <b>Monte Carlo</b> ones (like <b>Karger’s min cut</b>) are fast but sometimes wrong.',
    A: {
      what: 'The hiring problem introduces the ideas. You need an assistant; an agency sends one candidate a day; interviewing costs cᵢ and hiring (firing the current assistant and paying the agency) costs a larger cₕ. You always want the best person seen so far, so HIRE-ASSISTANT hires candidate i whenever i is better than the current best. With m hires the cost is O(n·cᵢ + m·cₕ). In the worst case candidates arrive in increasing order of quality and you hire all n. Probabilistic analysis assumes a distribution on inputs — here, that the candidates’ ranks are a uniformly random permutation of 1…n — and computes an expected cost: candidate i is hired exactly when it is the best of the first i, with probability 1/i, so the expected number of hires is Hₙ = 1 + 1/2 + … + 1/n = ln n + O(1). But we often cannot know the input distribution. A randomised algorithm enforces it: RANDOMIZED-HIRE-ASSISTANT first randomly permutes the candidate list, so the expected cost is O(cₕ ln n) for every input — the randomness is in the algorithm, not assumed of the world. A randomised algorithm’s behaviour is determined by its input and by values from a random-number generator; random decisions reduce the chance of the worst case, and no specific input reliably triggers it. Two kinds. Las Vegas algorithms always give the correct answer; their running time is random (randomised quicksort, randomised select, the expected two tries to find a 1 in an array that is half 1s by random probing — a geometric distribution with mean 1/p). Monte Carlo algorithms run in bounded time but may give a wrong answer with some probability, which repetition reduces (Karger’s min cut, Miller–Rabin primality). If the answer must be fast and some error is tolerable, Monte Carlo fits; if correctness is essential, Las Vegas. Randomised quicksort picks the pivot uniformly at random (or swaps a random element to the end before PARTITION). The worst case is still Θ(n²) — randomisation does not improve the worst-case bound — but the expected number of comparisons on any input is 2(n + 1)Hₙ − 4n ≈ 1.39 n lg n, since elements zᵢ and zⱼ are compared only if one of them is the first pivot chosen from zᵢ…zⱼ, with probability 2/(j − i + 1). Randomised selection (RANDOMIZED-SELECT) finds the i-th smallest element by partitioning around a random pivot and recursing into only one side, in expected O(n) time (worst case Θ(n²)). Karger’s algorithm finds a minimum cut of an undirected multigraph: while more than two vertices remain, pick a random edge (u, v), contract u and v into one vertex keeping parallel edges, and remove self-loops; return the edges between the last two super-vertices. A run takes O(n²) time and returns a minimum cut with probability at least 2/(n(n − 1)) ≥ 1/n²; repeating it n² ln n times and keeping the smallest cut fails with probability at most 1/n. Random numbers on a computer are pseudorandom: deterministic sequences that satisfy statistical tests. Lehmer’s linear congruential generator (1951) computes xᵢ₊₁ = a·xᵢ mod m from a seed x₀ ≠ 0; with m = 11 and a = 7 the sequence 7, 5, 2, 3, 10, 4, 6, 9, 8, 1 has the full period m − 1 = 10, while a = 5 gives the short period 5, 3, 4, 9, 1. The classic choice m = 2³¹ − 1 and a = 7⁵ = 16807 gives a full period; dividing by m gives reals in (0, 1). A biased coin can produce fair bits (von Neumann): flip twice; HT → 0, TH → 1, HH or TT → repeat — both accepted outcomes have probability p(1 − p) even when p is unknown. A random permutation (every n! order equally likely) is produced in O(n) by the Fisher–Yates shuffle: for i from n down to 2, swap A[i] with A[random(1, i)].',
      why: 'Randomisation gives simple algorithms with excellent expected performance on every input, defeats adversarial inputs, and sometimes is the only practical approach (min cut, primality, hashing).',
      problem: 'Avoid bad worst-case inputs and obtain simple, fast algorithms by letting the algorithm, not the input, supply the randomness.',
      where: 'Sorting libraries (random pivots, introsort), hashing, primality testing in cryptography, network reliability (min cut), load balancing, simulations, randomised rounding, streaming and sketching.',
      happens: 'Draw random choices → run → Las Vegas: always right, random time · Monte Carlo: bounded time, small error → repeat to boost success.',
      model: '<b>Shuffling a deck before dealing:</b> no player can stack the deck against you, because the order is decided by the shuffle, not by whoever handed you the cards.',
      outcomes: ['Contrast probabilistic analysis with randomised algorithms.', 'Distinguish Las Vegas and Monte Carlo algorithms.', 'Analyse randomised quicksort and select.', 'Run Karger’s contraction algorithm and bound its success.', 'Generate pseudorandom numbers, fair bits and permutations.']
    },
    B: {
      title: 'The adversary who sorted the input',
      story: 'A web service sorts user-supplied lists with a quicksort that always picks the last element as pivot. An attacker sends lists of 2000 items that are already sorted: each request costs about 2 million comparisons (n(n − 1)/2), and the server slows to a crawl. Switching to a random pivot changes nothing in the code’s worst case — it is still Θ(n²) — but now no input is reliably bad: the expected work on the attacker’s sorted list drops to about 2(n + 1)Hₙ − 4n ≈ 24 700 comparisons, the same as on any other list.',
      life: [['🃏', 'Shuffling cards', 'No stacked deck.'], ['🪙', 'Coin toss to decide', 'Random choice.'], ['🧑‍💼', 'Hiring the best so far', 'Hiring problem.'], ['🎲', 'Random audits', 'Unpredictable checks.'], ['🗳️', 'Random sampling polls', 'Estimates.']],
      tech: [['Quicksort / introsort', 'Random pivots', ''], ['Miller–Rabin', 'Monte Carlo primality', ''], ['Karger min cut', 'Network reliability', ''], ['LCGs, PCG, Mersenne Twister', 'PRNGs', '']],
      map: [['Shuffle', 'Random permutation', ''], ['Dealer', 'Algorithm', ''], ['Opponent', 'Adversarial input', ''], ['Fair game', 'Expected bound for all inputs', '']],
      reality: 'Cryptography needs cryptographically secure generators; an LCG is predictable from a few outputs and must never be used for keys.'
    },
    C: {
      intro: 'Expected cost over the algorithm’s own random choices — for every input.',
      math: `<div class="formula">E[hires] = Hₙ ≈ ln n &nbsp;·&nbsp; E[quicksort comparisons] = 2(n + 1)Hₙ − 4n ≈ 1.39 n lg n &nbsp;·&nbsp; E[select] = O(n)</div>
        <div class="formula">Karger: P[min cut] ≥ 2/(n(n − 1)) · LCG xᵢ₊₁ = a·xᵢ mod m · geometric: E[trials] = 1/p</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Kinds of randomised algorithm', desc: 'Random choices lead to either random running time (Las Vegas) or a small probability of error (Monte Carlo).',
        nodes: [['i', 10, 70, 170, 60, 'Input', 'any, even adversarial', 'slate'], ['r', 230, 70, 180, 60, 'Random choices', 'PRNG', 'amber'], ['lv', 470, 10, 250, 56, 'Las Vegas', 'always correct, random time', 'green'], ['mc', 470, 134, 250, 56, 'Monte Carlo', 'fixed time, may err', 'purple'], ['e1', 790, 10, 290, 56, 'quicksort, select', 'expected O(n lg n), O(n)', 'green'], ['e2', 790, 134, 290, 56, 'Karger min cut', 'repeat to boost', 'purple']],
        edges: [['i', 'r', ''], ['r', 'lv', ''], ['r', 'mc', ''], ['lv', 'e1', ''], ['mc', 'e2', '']]
      },
      legend: [['green', 'Las Vegas'], ['purple', 'Monte Carlo'], ['amber', 'Randomness']]
    },
    D: {
      intro: 'Watch hiring on a sorted vs shuffled candidate list, compare quicksort pivots on sorted input, and contract a graph with Karger’s algorithm.',
      whatif: 'Raise n: how fast does the gap between last-element and random pivots grow?',
      reality: 'Production sorts combine random or median-of-three pivots with a fallback to heapsort (introsort) to cap the worst case.'
    },
    E: [
      ['Hiring problem', 'Hire best so far.', 'Hₙ expected hires.', 'Probabilistic analysis', 'Ranks', 'Hires', 'Randomise.'],
      ['Las Vegas vs Monte Carlo', 'Correct vs fast.', 'Choose by need.', 'Geometric 1/p', 'Problem', 'Type', 'Quicksort.'],
      ['Randomised quicksort', 'Random pivot.', 'Expected n lg n.', '2(n+1)Hₙ − 4n', 'Array', 'Sorted', 'Select.'],
      ['Randomised select', 'Recurse one side.', 'Expected O(n).', 'Order statistic', 'Array, i', 'i-th smallest', 'Min cut.'],
      ['Karger min cut', 'Contract random edges.', 'P ≥ 2/n(n−1).', 'Repeat', 'Graph', 'Cut', 'RNG.'],
      ['Random numbers', 'LCG, fair coin, shuffle.', 'Pseudorandom.', 'Full period', 'Seed', 'Sequence', 'Done.']
    ],
    F: [
      { term: 'Randomised algorithm', alias: ['randomised algorithm', 'randomized algorithm', 'randomised algorithms', 'randomized algorithms'], def: 'An algorithm whose behaviour depends on its input and on random numbers.', purpose: 'Avoid bad inputs; simplicity.', how: 'Random choices during execution.', example: 'Random pivot.', related: 'Las Vegas', deep: '<p>Expectation over the algorithm’s coins.</p>' },
      { term: 'Las Vegas algorithm', alias: ['las vegas', 'las vegas algorithm'], def: 'Always correct; running time is a random variable.', purpose: 'Correctness essential.', how: 'Repeat until success.', example: 'Randomised quicksort.', related: 'Monte Carlo', deep: '<p>Geometric: expected 1/p tries.</p>' },
      { term: 'Monte Carlo algorithm', alias: ['monte carlo', 'monte carlo algorithm'], def: 'Bounded running time; may be wrong with small probability.', purpose: 'Speed with tolerable error.', how: 'Repeat to reduce error.', example: 'Karger, Miller–Rabin.', related: 'Las Vegas', deep: '<p>One-sided or two-sided error.</p>' },
      { term: 'Hiring problem', alias: ['hiring problem', 'hire-assistant', 'probabilistic analysis'], def: 'Hire each candidate better than all before; analyse the number of hires.', purpose: 'Introduce expectation.', how: 'P(hire i) = 1/i.', example: 'Hₙ ≈ ln n hires.', related: 'Indicator variables', deep: '<p>Worst case: n hires.</p>' },
      { term: 'Randomised quicksort', alias: ['randomised quicksort', 'randomized quicksort', 'random pivot', 'quicksort'], def: 'Quicksort with a uniformly random pivot.', purpose: 'Expected O(n lg n) on every input.', how: 'Swap random element to the end.', example: 'Sorted input no longer bad.', related: 'Randomised select', deep: '<p>Worst case still Θ(n²).</p>' },
      { term: 'Karger’s algorithm', alias: ['karger', 'karger’s algorithm', "karger's algorithm", 'min cut', 'minimum cut', 'contraction'], def: 'Contract random edges until two vertices remain; the edges between them form a cut.', purpose: 'Global min cut.', how: 'O(n²) per run.', example: 'Two cliques, cut 2.', related: 'Max flow', deep: '<p>P ≥ 2/(n(n − 1)).</p>' },
      { term: 'Linear congruential generator', alias: ['lcg', 'linear congruential generator', 'pseudorandom', 'prng', 'lehmer'], def: 'xᵢ₊₁ = a·xᵢ mod m from a seed x₀.', purpose: 'Pseudorandom numbers.', how: 'Choose a, m for full period.', example: 'm = 2³¹ − 1, a = 16807.', related: 'Shuffle', deep: '<p>Not cryptographically secure.</p>' }
    ],
    G: function () {
      const R = VCS.rand, r = R.rng(42), n = 10;
      const sortedH = R.hire(Array.from({ length: n }, (_, i) => i + 1)).length;
      let avgH = 0; for (let t = 0; t < 4000; t++) avgH += R.hire(R.shuffle(Array.from({ length: n }, (_, i) => i + 1), r)).length; avgH /= 4000;
      const N = 200, sorted = Array.from({ length: N }, (_, i) => i), qd = R.quicksort(sorted, 'last').comps; let qr = 0; for (let t = 0; t < 200; t++) qr += R.quicksort(sorted, r).comps; qr /= 200;
      const sel = R.select(R.shuffle(Array.from({ length: 1000 }, (_, i) => i + 1), r), 500, r);
      const kp = R.kargerTrials(2000), bound = 2 / (8 * 7);
      const l7 = R.lcg(7, 11, 1, 10), p5 = R.period(5, 11, 1), p7 = R.period(7, 11, 1);
      const ub = R.unbias(0.8, 2000, r);
      return {
        intro: 'Hiring, quicksort, select, Karger and generators, with a fixed seed.',
        steps: [
          ['Hiring, n = 10', `<div class="calc">sorted order: ${sortedH} hires · random order: ${avgH.toFixed(2)} on average · H₁₀ = ${R.harmonic(10).toFixed(3)}</div>`],
          ['Quicksort on sorted input, n = 200', `<div class="calc">last pivot ${qd} comparisons (= n(n − 1)/2) · random pivot ${qr.toFixed(0)} · formula ${R.expectedQS(N).toFixed(0)}</div>`],
          ['Select the median of 1000', `<div class="calc">value ${sel.val} after ${sel.comps} comparisons (${(sel.comps / 1000).toFixed(1)}n), ${sel.rounds} rounds</div>`],
          ['Karger on two 4-cliques', `<div class="calc">success ${(kp * 100).toFixed(1)}% per run · guaranteed ≥ ${(bound * 100).toFixed(1)}%</div>`],
          ['LCG m = 11', `<div class="calc">a = 7: ${l7.join(', ')} (period ${p7}) · a = 5: period ${p5}</div>`],
          ['Fair bits from p = 0.8', `<div class="calc">${ub.ones}/2000 ones · ${ub.flips} flips (expected ${(2000 / (0.8 * 0.2)).toFixed(0)})</div>`]
        ],
        result: `<p>Random pivots cut ${qd} comparisons to about ${qr.toFixed(0)} on sorted input; Karger finds the cut in ${(kp * 100).toFixed(0)}% of runs.</p>`,
        interpret: 'Randomness moves the bad case from specific inputs to unlucky coin flips, which are rare and repeatable away.',
        tryit: ['Expected probes to find a 1 when half the entries are 1?', '<div class="calc">1/p = <span class="hl">2</span></div>'],
        verify: { sortedH, avgH, qd, qr, eqs: R.expectedQS(N), sel: sel.val, kp, l7, p5, p7, ones: ub.ones }
      };
    },
    H: {
      tables: [
        { title: 'Las Vegas vs Monte Carlo', head: ['', 'Las Vegas', 'Monte Carlo'], rows: [['Answer', 'Always correct', 'Correct with high probability'], ['Running time', 'Random', 'Bounded'], ['Examples', 'Randomised quicksort, select', 'Karger, Miller–Rabin'], ['Improve by', '—', 'Repetition']] },
        { title: 'Expected vs worst case', head: ['Algorithm', 'Expected', 'Worst case'], rows: [['Randomised quicksort', 'O(n lg n)', 'Θ(n²)'], ['Randomised select', 'O(n)', 'Θ(n²)'], ['Randomised hiring', 'O(cₕ ln n)', 'O(cₕ n)'], ['Karger (one run)', 'O(n²), P ≥ 2/n²', 'O(n²)']] }
      ],
      choose: { options: ['Las Vegas', 'Monte Carlo', 'Deterministic'], questions: [['Sorting where results must be exact', [3, 0, 2], [1, 0, 0], 'Always right.'], ['Fast primality for RSA keys, tiny error allowed', [1, 3, 1], [0, 1, 0], 'Miller–Rabin.'], ['Hard real-time guarantee required', [1, 1, 3], [0, 0, 1], 'Bounded.']] }
    },
    I: {
      adv: [['No bad inputs', 'Adversary cannot force worst case.'], ['Simple', 'Often simpler than deterministic.'], ['Fast in expectation', 'n lg n, linear select.'], ['Boostable', 'Repeat Monte Carlo.']],
      dis: [['Worst case unchanged', 'Still Θ(n²).'], ['Hard to reproduce', 'Needs seeds.'], ['Error probability', 'Monte Carlo.']],
      lim: [['PRNG quality', 'Weak generators bias results.'], ['Analysis', 'Requires probability.'], ['Real-time', 'Variance.']],
      apps: [['Sorting and selection', ''], ['Primality', ''], ['Min cut', ''], ['Hashing and sampling', '']]
    },
    J: {
      defs: [['Randomised algorithm', `An algorithm whose behaviour depends on the ${kw('input')} and on ${kw('random numbers')}.`], ['Las Vegas', `Always ${kw('correct')}; ${kw('random running time')}.`], ['Monte Carlo', `${kw('Bounded time')}; may be ${kw('wrong')} with small probability.`]],
      two: [['Expected hires for a random order?', `<p>${kw('Hₙ ≈ ln n')}.</p>`], ['Does randomisation improve quicksort’s worst case?', '<p>No — still Θ(n²); it improves the expected case for every input.</p>'], ['Karger success probability?', `<p>${kw('≥ 2/(n(n − 1))')}.</p>`]],
      five: [['Explain Karger’s algorithm with an example.', '<p>Contract, self-loops, last two vertices, probability.</p>'], ['Generate fair bits from a biased coin.', '<p>von Neumann pairs.</p>']],
      ten: [['Discuss randomised algorithms: hiring, Las Vegas vs Monte Carlo, quicksort, select and min cut.', '<p>Full treatment.</p>']],
      numerical: [['LCG with m = 11, a = 7, x₀ = 1: first four values?', '<div class="calc"><span class="hl">7, 5, 2, 3</span></div>'], ['Karger single-run bound for n = 10?', '<div class="calc">2/90 ≈ <span class="hl">0.022</span> (≥ 1/100)</div>']],
      marks: '<ul class="mb-0"><li>Concepts: 3.</li><li>Quicksort/select: 3.</li><li>Min cut and RNG: 4.</li></ul>',
      keywords: ['randomised algorithm', 'probabilistic analysis', 'hiring problem', 'harmonic number', 'Las Vegas', 'Monte Carlo', 'randomised quicksort', 'random pivot', 'randomised select', 'Karger', 'contraction', 'min cut', 'LCG', 'seed', 'period', 'Fisher–Yates', 'von Neumann']
    },
    K: [
      { t: 'tf', q: 'True or false: randomised quicksort has a better worst-case time complexity than standard quicksort.', a: false, why: 'Both Θ(n²).' },
      { t: 'mcq', q: 'An algorithm that is always correct but whose running time is random is…', o: ['Las Vegas', 'Monte Carlo', 'Greedy', 'Deterministic'], a: 0, why: 'Definition.', no: [null, 'May err.', 'No.', 'No.'] },
      { t: 'mcq', q: 'Expected number of hires with candidates in random order?', o: ['Hₙ ≈ ln n', 'n', '1', 'n/2'], a: 0, why: 'P = 1/i.', no: [null, 'Worst case.', 'Best case.', 'No.'] },
      { t: 'num', q: 'Half the entries of an array are 1. Expected random probes to find a 1?', a: 2, tol: 0, why: '1/p.' },
      { t: 'mcq', q: 'Karger’s algorithm returns a minimum cut with probability at least…', o: ['2/(n(n − 1))', '1/2', '1 − 1/n', '1/n'], a: 0, why: 'Bound.', no: [null, 'No.', 'After repeats.', 'No.'] },
      { t: 'order', q: 'Order one Karger contraction step.', o: ['Pick a random edge (u, v)', 'Merge u and v into one vertex', 'Keep parallel edges', 'Remove self-loops'], why: 'Algorithm.' },
      { t: 'match', q: 'Match the result.', o: [['Randomised quicksort', 'Expected O(n lg n)'], ['Randomised select', 'Expected O(n)'], ['Karger single run', 'O(n²) time'], ['Fisher–Yates', 'O(n) shuffle']], why: 'Bounds.' },
      { t: 'fill', q: 'In the LCG xᵢ₊₁ = a·xᵢ mod m, the starting value x₀ is called the ____.', a: ['seed'], why: 'Seed.' },
      { t: 'scn', q: 'You need an answer fast and can tolerate a small chance of error. Choose…', o: ['A Monte Carlo algorithm', 'A Las Vegas algorithm', 'Exhaustive search', 'No algorithm'], a: 0, why: 'Bounded time.', no: [null, 'Time not bounded.', 'Slow.', 'No.'] },
      { t: 'num', q: 'With m = 11 and a = 7, what is the period of the LCG?', a: 10, tol: 0, why: 'Full period m − 1.' }
    ],
    L: { scenario: 'Explain randomised algorithms with examples.', model: '<p>“A <b>randomised algorithm</b> uses random numbers as well as its input. In the <b>hiring problem</b>, probabilistic analysis <i>assumes</i> random order and expects Hₙ ≈ ln n hires; RANDOMIZED-HIRE-ASSISTANT <i>enforces</i> it by permuting first, so the bound holds for every input. <b>Las Vegas</b> algorithms are always correct with random running time; <b>Monte Carlo</b> algorithms run in bounded time but may err. <b>Randomised quicksort</b> picks random pivots: worst case still Θ(n²), but expected 2(n + 1)Hₙ − 4n comparisons on any input; <b>randomised select</b> recurses into one side for expected O(n). <b>Karger</b> contracts random edges until two vertices remain, succeeding with probability ≥ 2/(n(n − 1)), boosted by repetition. Pseudorandom numbers come from an <b>LCG</b> xᵢ₊₁ = a·xᵢ mod m; von Neumann pairs unbias a coin and Fisher–Yates shuffles in O(n).”</p>', checklist: ['Hiring problem', 'Probabilistic vs randomised', 'Hₙ', 'Las Vegas', 'Monte Carlo', 'Quicksort', 'Worst case unchanged', 'Select', 'Karger', 'Success bound', 'LCG', 'Fair coin', 'Shuffle'] },
    M: {
      myths: [['Randomisation improves the worst case.', 'Only the expected case.', ''], ['Monte Carlo is always wrong sometimes, so useless.', 'Error made tiny by repetition.', ''], ['Probabilistic analysis = randomised algorithm.', 'Assumed vs enforced randomness.', ''], ['LCGs are secure.', 'Predictable.', ''], ['Karger usually fails.', 'Repeats make it reliable.', '']],
      sheet: { def: 'Algorithms using random choices; expected bounds for every input.', flow: 'random choices → Las Vegas (always right) / Monte Carlo (may err) → repeat', points: ['Hires Hₙ.', 'Quicksort ≈ 1.39 n lg n.', 'Select O(n).', 'Karger ≥ 2/n(n−1).', 'LCG a·x mod m.'], keywords: ['Las Vegas', 'Monte Carlo', 'quicksort', 'Karger'], formula: 'E[comparisons] = 2(n + 1)Hₙ − 4n' }
    }
  });
})();
