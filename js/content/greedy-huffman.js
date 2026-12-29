/* VisualCS content — greedy algorithms: the greedy-choice property and optimal substructure, exchange arguments, interval scheduling by earliest finish, where greedy fails (coin systems, 0/1 knapsack), fractional knapsack, and Huffman coding with prefix-free codes against fixed-length codes and entropy (sections A–M). Simulation: js/viz/greedy-huffman.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('greedy-huffman', {
    tagline: 'A <b>greedy algorithm</b> makes the choice that looks best right now and never revisits it. Sometimes that is provably optimal. Picking the meeting that <b>finishes earliest</b> fits 4 of 11 meetings into one room, the most possible. <b>Huffman coding</b> repeatedly merges the two rarest symbols and encodes 100 characters in 224 bits instead of 300. Sometimes greedy is wrong. With coins {1, 3, 4}, greedy pays 6 as 4 + 1 + 1, although 3 + 3 uses fewer coins. Knowing which case you are in is the whole skill.',
    A: {
      what: '<p>A <b>greedy algorithm</b> builds a solution step by step, always taking the locally best option by some rule. It is correct when two properties hold:</p><ul><li><b>greedy-choice property:</b> some optimal solution starts with the greedy choice;</li><li><b>optimal substructure:</b> after that choice, the rest is a smaller instance of the same problem.</li></ul><p>The usual proof is an <b>exchange argument</b>: take any optimal solution, swap its first choice for the greedy one, and show it is no worse.</p><p><b>Interval scheduling</b> (earliest finish first), <b>fractional knapsack</b> (highest value per kilogram first), Dijkstra, Prim, Kruskal and <b>Huffman coding</b> are greedy and optimal. Huffman builds a prefix-free code by repeatedly merging the two least frequent symbols. Its average code length L satisfies H ≤ L &lt; H + 1, where H is the entropy. Greedy is <b>not</b> optimal for 0/1 knapsack or for coin systems like {1, 3, 4}; those need dynamic programming.</p>',
      why: 'Greedy algorithms are fast (often a sort plus one pass) and simple. When they are provably optimal they are the best tool, and when they are not they are still useful fast approximations, provided you know they are not exact.',
      problem: 'Build an optimal solution by a sequence of local choices, and know when local choices are safe.',
      where: 'Meeting-room and CPU scheduling, file compression (DEFLATE in zip, gzip and PNG uses Huffman codes; JPEG too), network routing (Dijkstra), spanning trees (Prim, Kruskal), cash-register change in standard currencies, and load balancing heuristics.',
      happens: 'Choose a greedy rule → sort or use a priority queue by that rule → take the best remaining item if it is compatible → repeat → prove optimality with an exchange argument, or test against an exact method on small cases.',
      model: '<b>Packing a day with meetings:</b> always book the meeting that ends soonest. It leaves the most time for everything else, so no clever alternative can fit more. By contrast, always grabbing the biggest coin is not always wise: with only 1, 3 and 4-unit coins, 6 is better paid as 3 + 3.',
      outcomes: ['State the greedy-choice property and optimal substructure.', 'Prove earliest-finish-first optimal with an exchange argument.', 'Give counterexamples where greedy fails (coins, 0/1 knapsack).', 'Solve fractional knapsack greedily.', 'Build a Huffman tree and code, and compute bits saved.', 'Relate Huffman length to entropy.']
    },
    B: {
      title: 'Shrinking log files',
      story: 'A service wrote gigabytes of logs a day, using 8 bits for every character. Most lines repeated a few characters (digits, spaces, a handful of letters) very often. Running them through DEFLATE, whose Huffman stage gives common symbols short codes and rare ones long codes, cut the files by about two thirds. The team also noticed a greedy scheduling rule in the same service, “run the job that finishes soonest”, which happened to be optimal for maximising completed jobs per hour.',
      life: [['🗓️', 'Booking the meeting that ends first', 'Interval scheduling.'], ['🪙', 'Giving change with the largest coin', 'Greedy: right for standard coins only.'], ['🎒', 'Filling a bag with the most valuable sand per kg', 'Fractional knapsack.'], ['📞', 'Short codes for common words', 'Huffman.'], ['🚗', 'Always taking the nearest unvisited town', 'Greedy but not optimal (TSP).']],
      tech: [['DEFLATE (zip, gzip, PNG)', 'LZ77 + Huffman codes', ''], ['JPEG', 'Huffman-coded coefficients', ''], ['Dijkstra / Prim / Kruskal', 'Greedy graph algorithms', ''], ['OS schedulers', 'Shortest-job-first heuristics', '']],
      map: [['Meeting ending soonest', 'Greedy choice', ''], ['Swapping one meeting for another', 'Exchange argument', ''], ['Common word, short code', 'Huffman', ''], ['Odd coin set', 'Greedy counterexample', '']],
      reality: 'Modern compressors often replace Huffman with arithmetic coding or ANS, which can use fractional bits per symbol; Huffman is still widely used for speed.'
    },
    C: {
      intro: 'Sort by the right key, take what fits, prove it with an exchange.',
      math: `<div class="formula">interval scheduling: sort by finish time; take an interval if start ≥ last finish · optimal (exchange argument)</div>
        <div class="formula">fractional knapsack: sort by value/weight; take whole items, then a fraction of the next · 0/1 knapsack needs DP</div>
        <div class="formula">Huffman: merge the two smallest weights until one tree remains · cost = Σ fᵢ · depthᵢ · H ≤ L &lt; H + 1, H = −Σ pᵢ log₂ pᵢ</div>`,
      diagram: {
        w: 1100, h: 210, title: 'Huffman tree for a 45, b 13, c 12, d 16, e 9, f 5', desc: 'Repeatedly merge the two lightest trees; left = 0, right = 1.',
        nodes: [['r', 470, 6, 140, 44, '100', 'root', 'slate'], ['a', 250, 76, 120, 44, 'a 45', 'code 0', 'blue'], ['n55', 680, 76, 120, 44, '55', 'merged', 'slate'], ['n25', 520, 146, 120, 44, '25 (c, b)', '100, 101', 'green'], ['n30', 820, 146, 120, 44, '30 (fe, d)', 'd = 111', 'amber'], ['fe', 960, 76, 130, 44, '14 (f, e)', '1100, 1101', 'red']],
        edges: [['r', 'a', '0'], ['r', 'n55', '1'], ['n55', 'n25', '0'], ['n55', 'n30', '1'], ['n30', 'fe', '0']]
      },
      legend: [['blue', 'Most frequent: shortest code'], ['red', 'Rarest: longest codes']]
    },
    D: {
      intro: 'Schedule 11 meetings in one room by earliest finish, and compare with earliest start. Pay an amount with coins {1, 3, 4} greedily and optimally. Fill a 50 kg bag with fractions of items, and see why the same rule fails when items can’t be split. Finally, build a Huffman tree merge by merge and encode a word. The slider sets the amount of change.',
      whatif: 'Set the amount to 8. Is greedy (4 + 4) optimal this time? Find the smallest amount where it fails.',
      reality: 'Standard currency systems are designed so that greedy change is always optimal (they are “canonical”).'
    },
    E: [
      ['Earliest finish', 'Sort by end; take if compatible.', 'Most meetings.', '4 of 11 meetings; earliest start only 3', 'Intervals', 'Schedule', 'Coins.'],
      ['Greedy can fail', 'Largest coin first.', 'Know the limits.', '6 with {1, 3, 4}: 4+1+1 vs 3+3', 'Coins', 'Counterexample', 'Knapsack.'],
      ['Fractional knapsack', 'Best value per kg first.', 'Optimal when splittable.', 'W = 50: value 240', 'Items', 'Load', '0/1.'],
      ['0/1 knapsack', 'No splitting.', 'Greedy is not optimal.', 'greedy 160 vs optimum 220', 'Items', 'Gap', 'Huffman.'],
      ['Huffman merges', 'Two smallest weights.', 'Prefix-free code.', '5+9, 12+13, 14+16, 25+30, 45+55', 'Frequencies', 'Tree', 'Encode.'],
      ['Bits saved', 'Σ f · length.', 'Compression.', '224 bits vs 300 fixed; entropy 2.22 bits/char', 'Code', 'Size', 'Use.']
    ],
    F: [
      { term: 'Greedy algorithm', alias: ['greedy', 'greedy algorithm', 'greedy method', 'locally optimal'], def: 'An algorithm that commits to the locally best choice at each step.', purpose: 'Fast, simple optimisation.', how: 'Sort or use a priority queue by a rule.', example: 'Earliest-finish interval scheduling.', related: 'Exchange argument', deep: '<p>Matroids characterise many problems where greedy is always optimal.</p>' },
      { term: 'Greedy-choice property', alias: ['greedy choice property', 'greedy choice', 'safe choice'], def: 'Some optimal solution contains the greedy choice.', purpose: 'Needed for correctness.', how: 'Prove by exchange.', example: 'Some optimal schedule starts with the earliest-finishing meeting.', related: 'Optimal substructure', deep: '<p>Together with optimal substructure it gives correctness by induction.</p>' },
      { term: 'Exchange argument', alias: ['exchange argument', 'swap argument', 'greedy proof'], def: 'Turn any optimal solution into the greedy one by swaps that never make it worse.', purpose: 'Prove greedy optimal.', how: 'Replace the optimal’s first choice by the greedy one.', example: 'Swapping in an earlier-finishing meeting never causes a clash.', related: 'Greedy-choice property', deep: '<p>If no such swap works, look for a counterexample.</p>' },
      { term: 'Interval scheduling', alias: ['interval scheduling', 'activity selection', 'meeting rooms', 'earliest finish'], def: 'Choose the most non-overlapping intervals.', purpose: 'Maximise completed tasks.', how: 'Earliest finish first.', example: '4 of 11 meetings.', related: 'Exchange argument', deep: '<p>Earliest start and shortest-first both fail on some inputs.</p>' },
      { term: 'Fractional knapsack', alias: ['fractional knapsack', 'continuous knapsack', 'value density'], def: 'Fill capacity W with divisible items to maximise value.', purpose: 'Greedy-optimal resource allocation.', how: 'Highest value/weight first; fraction of the last.', example: 'W = 50 → 240.', related: '0/1 knapsack', deep: '<p>The 0/1 version is NP-hard; greedy can be far from optimal there.</p>' },
      { term: 'Huffman coding', alias: ['huffman', 'huffman coding', 'huffman tree', 'prefix code', 'optimal prefix code'], def: 'An optimal prefix-free code built by merging the two least frequent symbols.', purpose: 'Lossless compression.', how: 'Priority queue of weights; merge until one tree.', example: '224 bits vs 300.', related: 'Entropy', deep: '<p>Optimal among codes that assign a whole number of bits to each symbol.</p>' },
      { term: 'Entropy', alias: ['entropy', 'shannon entropy', 'information content', 'bits per symbol'], def: 'H = −Σ p log₂ p, the lower bound on average bits per symbol.', purpose: 'Judge a code.', how: 'From symbol probabilities.', example: 'H ≈ 2.22; Huffman 2.24.', related: 'Huffman coding', deep: '<p>Huffman’s average is always below H + 1.</p>' }
    ],
    G: function () {
      const Q = VCS.tq, iv = Q.activities, g = Q.intervalGreedy(iv), gs = Q.intervalGreedy(iv, 'start'), best = Q.intervalBest(iv), cg = Q.coinGreedy([1, 3, 4], 6), cd = Q.coinDP([1, 3, 4], 6), fr = Q.fractional(Q.ITEMS, 50), k01 = Q.knap01(Q.ITEMS, 50), g01 = Q.greedy01(Q.ITEMS, 50), h = Q.huffman(Q.FREQ), word = Q.encode(h.code, 'face');
      const show = ids => ids.map(i => `[${iv[i][0]}, ${iv[i][1]})`).join(', ');
      return {
        intro: '11 meetings [start, end); coins {1, 3, 4}; items tent 10 kg/60, stove 20 kg/100, camera 30 kg/120 with W = 50; frequencies per 100 characters a 45, b 13, c 12, d 16, e 9, f 5.',
        steps: [
          ['Earliest finish first', `<div class="calc">${show(g)} → <span class="hl">${g.length}</span> meetings (exhaustive best: ${best})</div>`],
          ['Earliest start first', `<div class="calc">${show(gs)} → only ${gs.length}: a long early meeting blocks the room</div>`],
          ['Coins {1, 3, 4} for 6', `<div class="calc">greedy ${cg.join(' + ')} (${cg.length} coins) · optimal ${cd.join(' + ')} (<span class="hl">${cd.length}</span> coins)</div>`],
          ['Knapsack W = 50', `<div class="calc">fractional: ${fr.take.map(([i, f]) => `${Q.ITEMS[i][0]} ${f === 1 ? 'whole' : (f * 100).toFixed(0) + ' %'}`).join(', ')} → <span class="hl">${fr.val}</span> · 0/1 greedy by density ${g01} vs optimum ${k01}</div>`],
          ['Huffman merges', `<div class="calc">${h.merges.map(([a, fa, b, fb, s]) => `${a}(${fa}) + ${b}(${fb}) = ${s}`).join(' → ')}</div>`],
          ['Codes and size', `<div class="calc">${Object.entries(h.code).map(([s, c]) => `${s} ${c}`).join(' · ')} → ${h.total} bits vs ${h.fixed} with 3-bit codes · ${h.avg.toFixed(2)} bits/char vs entropy ${h.H.toFixed(2)} · “face” = ${word}</div>`]
        ],
        result: `<p>Earliest finish schedules ${g.length} meetings (optimal); greedy change fails for 6; fractional knapsack ${fr.val}; Huffman saves ${h.fixed - h.total} of ${h.fixed} bits (${((1 - h.total / h.fixed) * 100).toFixed(0)} %).</p>`,
        interpret: 'The same “take the best now” idea is optimal in some problems and wrong in others; a proof or a counterexample decides.',
        tryit: ['With the Huffman code above, how many bits does “bad” take?', `<div class="calc">b ${h.code.b.length} + a ${h.code.a.length} + d ${h.code.d.length} = <span class="hl">${h.code.b.length + h.code.a.length + h.code.d.length}</span> bits (vs 9 with 3-bit codes)</div>`],
        verify: { intervals: [g, best, gs.length], coins: [cg, cd], knap: [fr.val, k01, g01], code: h.code, bits: [h.total, h.fixed], H: +h.H.toFixed(4), word, back: Q.decode(h.root, word) }
      };
    },
    H: {
      tables: [
        { title: 'Is greedy optimal here?', head: ['Problem', 'Greedy rule', 'Optimal?'], rows: [['Interval scheduling', 'Earliest finish', 'Yes'], ['Fractional knapsack', 'Value per weight', 'Yes'], ['0/1 knapsack', 'Value per weight', 'No (use DP)'], ['Coin change, {1, 2, 5, 10, 20, 50}', 'Largest coin', 'Yes (canonical system)'], ['Coin change, {1, 3, 4}', 'Largest coin', 'No'], ['Shortest paths, non-negative weights', 'Nearest unfinished vertex (Dijkstra)', 'Yes'], ['Travelling salesman', 'Nearest neighbour', 'No']] },
        { title: 'Huffman code for the example', head: ['Symbol', 'Frequency', 'Code', 'Bits'], rows: [['a', '45', '0', '45'], ['b', '13', '101', '39'], ['c', '12', '100', '36'], ['d', '16', '111', '48'], ['e', '9', '1101', '36'], ['f', '5', '1100', '20']] }
      ],
      choose: { options: ['Greedy', 'Dynamic programming', 'Backtracking / search'], questions: [['Can you prove an exchange argument for the local rule?', [3, 0, 0], [0, 2, 1], 'Greedy is safe.'], ['Do items have to be taken whole (0/1)?', [0, 3, 1], [2, 0, 0], 'Greedy fails for 0/1.'], ['Do you need all feasible solutions under constraints?', [0, 0, 3], [1, 1, 0], 'Search.'], ['Is a fast, possibly sub-optimal answer acceptable?', [2, 0, 0], [0, 1, 1], 'Greedy heuristic.']] }
    },
    I: {
      adv: [['Fast', 'Often O(n log n): a sort and a pass.'], ['Simple', 'Easy to implement.'], ['Optimal in key problems', 'Scheduling, MSTs, Huffman.'], ['Good heuristics', 'Useful even when not exact.']],
      dis: [['Often wrong', 'Local best ≠ global best.'], ['Needs a proof', 'Correctness is not obvious.'], ['No undo', 'Early mistakes are permanent.']],
      lim: [['0/1 choices', 'Need DP or search.'], ['Huffman integer bits', 'Arithmetic coding can beat it.'], ['Rule choice', 'Wrong key gives wrong answers.']],
      apps: [['Compression (DEFLATE, JPEG)', ''], ['Scheduling', ''], ['Graph algorithms', ''], ['Change-making', '']]
    },
    J: {
      defs: [['Greedy algorithm', `Commits to the ${kw('locally best')} choice each step.`], ['Exchange argument', `Swap the optimal’s choice for the ${kw('greedy')} one without loss.`], ['Huffman code', `${kw('Prefix-free')} code from merging the two rarest symbols.`]],
      two: [['Why is earliest finish first optimal?', '<p>Swapping any schedule’s first meeting for the earliest-finishing one never causes a clash, so some optimal schedule starts greedily.</p>'], ['Why does greedy fail for 0/1 knapsack?', '<p>Taking the densest item can leave capacity unused that another combination fills better (160 vs 220).</p>'], ['Why must Huffman codes be prefix-free?', '<p>So a bit stream decodes without separators: no code is the start of another.</p>']],
      five: [['Build the Huffman tree for a 45, b 13, c 12, d 16, e 9, f 5.', '<p>5+9 = 14, 12+13 = 25, 14+16 = 30, 25+30 = 55, 45+55 = 100; codes a 0, c 100, b 101, f 1100, e 1101, d 111; 224 bits.</p>'], ['Give a coin system where greedy change fails.', '<p>{1, 3, 4} for 6: greedy 4+1+1 (3 coins), optimal 3+3 (2 coins).</p>']],
      ten: [['Explain greedy algorithms, how to prove them correct, where they fail, and apply them to interval scheduling, knapsack and Huffman coding.', '']],
      numerical: [['Fixed-length code for 6 symbols: bits each?', '<div class="calc">⌈log₂ 6⌉ = <span class="hl">3</span></div>'], ['Fractional knapsack W = 50 on the example: value?', '<div class="calc">60 + 100 + ⅔ × 120 = <span class="hl">240</span></div>'], ['Huffman saving vs 3-bit codes for 100 chars?', '<div class="calc">300 − 224 = <span class="hl">76</span> bits</div>']],
      marks: '<ul class="mb-0"><li>Properties and proof: 3.</li><li>Scheduling: 2.</li><li>Counterexamples: 2.</li><li>Huffman: 3.</li></ul>',
      keywords: ['greedy', 'greedy-choice property', 'optimal substructure', 'exchange argument', 'interval scheduling', 'earliest finish', 'fractional knapsack', '0/1 knapsack', 'coin change', 'Huffman', 'prefix-free', 'entropy']
    },
    K: [
      { t: 'mcq', q: 'Which greedy rule maximises the number of non-overlapping meetings?', o: ['Earliest finish time', 'Earliest start time', 'Shortest meeting', 'Fewest conflicts with the longest meeting'], a: 0, why: 'Exchange argument.', no: [null, 'Fails: a long early meeting blocks others.', 'Fails on some inputs.', 'Not a standard rule.'] },
      { t: 'tf', q: 'True or false: greedy (largest coin first) always gives the fewest coins for any coin system.', a: false, why: '{1, 3, 4} for 6.' },
      { t: 'fill', q: 'Huffman coding repeatedly merges the two ____ frequent symbols or subtrees.', a: ['least'], why: 'Smallest weights.' },
      { t: 'num', q: 'Codes a 0, b 10, c 11 with frequencies a 50, b 30, c 20. How many bits for these 100 symbols?', a: 150, tol: 0.001, why: '50 + 60 + 40.' },
      { t: 'mcq', q: 'For which knapsack is “highest value per kg first” optimal?', o: ['Fractional knapsack', '0/1 knapsack', 'Both', 'Neither'], a: 0, why: 'Only when items can be split.', no: [null, 'Greedy fails: 160 vs 220.', '0/1 fails.', 'Fractional works.'] },
      { t: 'order', q: 'Order Huffman’s algorithm.', o: ['Put every symbol in a priority queue by frequency', 'Remove the two smallest', 'Merge them under a new node with the summed frequency', 'Insert the new node and repeat until one tree remains', 'Read codes: left 0, right 1'], why: 'Huffman.' },
      { t: 'tf', q: 'True or false: Huffman’s average code length is always within 1 bit of the entropy.', a: true, why: 'H ≤ L < H + 1.' },
      { t: 'match', q: 'Match the problem to the right method.', o: [['Max non-overlapping meetings', 'Greedy: earliest finish'], ['0/1 knapsack', 'Dynamic programming'], ['Optimal prefix code', 'Huffman'], ['Change with {1, 3, 4}', 'Dynamic programming']], why: 'Methods.' },
      { t: 'scn', q: 'A greedy route visits the nearest unvisited city each time. Its tour is 25 % longer than a known optimum. What does this show?', o: ['Nearest-neighbour is a heuristic, not an optimal greedy rule for TSP', 'The optimum must be wrong', 'Greedy is never useful', 'The cities were not sorted'], a: 0, why: 'No greedy-choice property.', no: [null, 'Unlikely.', 'It is a fine heuristic.', 'Irrelevant.'] },
      { t: 'mcq', q: 'Which of these is a greedy algorithm that is always optimal?', o: ['Kruskal’s minimum spanning tree', 'Nearest-neighbour TSP', 'Greedy 0/1 knapsack', 'Largest-coin change for any coins'], a: 0, why: 'Cut property.', no: [null, 'Heuristic.', 'Not optimal.', 'Fails on {1, 3, 4}.'] }
    ],
    L: { scenario: 'Explain when a greedy algorithm can be trusted, using meeting scheduling and Huffman coding, and give a case where it fails.', model: '<p>“A greedy algorithm commits to the locally best choice and never revisits it. That is only safe with a proof, usually an exchange argument showing that some optimal solution starts with the greedy choice. For meeting rooms, I sort by finish time and take each meeting that starts after the last one I chose. Any optimal schedule can swap its first meeting for the earliest-finishing one without a clash, so the greedy schedule is optimal. Here it fits 4 of 11 meetings, the same as an exhaustive check, while earliest-start only fits 3. Huffman coding is greedy too: merge the two least frequent symbols until one tree remains. That gives an optimal prefix code, 224 bits instead of 300 for the example, within one bit per symbol of the entropy. Greedy fails for coins {1, 3, 4}, where 6 becomes 4 + 1 + 1 instead of 3 + 3, and for 0/1 knapsack, 160 versus 220. In those cases I use dynamic programming.”</p>', checklist: ['Definition', 'Exchange argument', 'Scheduling result', 'Huffman', 'Counterexamples', 'Alternative (DP)'] },
    M: {
      myths: [['Greedy always gives the best answer.', 'Only with the greedy-choice property.', ''], ['Shortest meeting first is optimal.', 'It fails on some inputs; earliest finish is optimal.', ''], ['Huffman is the best possible compression.', 'Best whole-bit prefix code; arithmetic coding can do better.', ''], ['Greedy works for 0/1 knapsack.', '160 vs 220 in the example.', ''], ['If greedy works on examples it is correct.', 'Correctness needs a proof.', '']],
      sheet: { def: 'Take the locally best choice; correct only with a proof.', flow: 'pick a rule → sort / priority queue → take if compatible → prove by exchange or find a counterexample', points: ['Earliest finish: optimal.', 'Fractional knapsack: by density.', '0/1 knapsack, {1,3,4} coins: greedy fails.', 'Huffman: merge two smallest.', 'H ≤ L < H + 1.', 'Dijkstra, Prim, Kruskal are greedy.'], keywords: ['greedy choice', 'exchange argument', 'interval scheduling', 'Huffman', 'entropy'] }
    }
  });
})();
