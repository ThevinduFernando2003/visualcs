/* VisualCS content — finite automata theory: DFA definition and runs, product constructions for intersection/union/difference and complement, distinguishable strings (Myhill–Nerode) and state minimisation by the table-filling algorithm (sections A–M). Simulation: js/viz/finite-automata-theory.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const mk = (states, start, accept, delta, alpha = ['0', '1']) => ({ states, start, accept: new Set(accept), delta, alpha });
  /* Example DFAs over {0, 1} */
  const EVEN0 = mk(['E', 'O'], 'E', ['E'], { E: { 0: 'O', 1: 'E' }, O: { 0: 'E', 1: 'O' } });                      // even number of 0s
  const END01 = mk(['A', 'B', 'C'], 'A', ['C'], { A: { 0: 'B', 1: 'A' }, B: { 0: 'B', 1: 'C' }, C: { 0: 'B', 1: 'A' } }); // ends in 01
  const MOD3 = mk(['r0', 'r1', 'r2'], 'r0', ['r0'], { r0: { 0: 'r0', 1: 'r1' }, r1: { 0: 'r2', 1: 'r0' }, r2: { 0: 'r1', 1: 'r2' } }); // binary number divisible by 3
  /* A redundant 6-state DFA for “divisible by 3” (states duplicated) — minimises to 3 */
  const RED = mk(['a', 'b', 'c', 'd', 'e', 'f'], 'a', ['a', 'd'], { a: { 0: 'd', 1: 'b' }, b: { 0: 'c', 1: 'd' }, c: { 0: 'e', 1: 'f' }, d: { 0: 'a', 1: 'e' }, e: { 0: 'f', 1: 'a' }, f: { 0: 'b', 1: 'c' } });
  function run(M, w) { let q = M.start; const path = [q]; for (const ch of w) { q = M.delta[q][ch]; path.push(q); } return { path, accept: M.accept.has(q) }; }
  /** Product construction: states are pairs; op decides acceptance. */
  function product(A, B, op = 'and') {
    const start = A.start + B.start, states = [], delta = {}, acc = []; const seen = new Set([start]), q = [[A.start, B.start]];
    while (q.length) { const [a, b] = q.shift(), nm = a + b; states.push(nm); delta[nm] = {};
      const fa = A.accept.has(a), fb = B.accept.has(b); if (op === 'and' ? fa && fb : op === 'or' ? fa || fb : fa && !fb) acc.push(nm);
      for (const s of A.alpha) { const a2 = A.delta[a][s], b2 = B.delta[b][s], n2 = a2 + b2; delta[nm][s] = n2; if (!seen.has(n2)) { seen.add(n2); q.push([a2, b2]); } } }
    return mk(states, start, acc, delta, A.alpha);
  }
  const complement = M => mk(M.states, M.start, M.states.filter(s => !M.accept.has(s)), M.delta, M.alpha);
  /** Table-filling minimisation: rounds of newly marked pairs with the reason. */
  function minimise(M) {
    const S = M.states, key = (p, q) => (S.indexOf(p) < S.indexOf(q) ? p + '|' + q : q + '|' + p), mark = {}, rounds = [];
    const r0 = []; for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) if (M.accept.has(S[i]) !== M.accept.has(S[j])) { mark[key(S[i], S[j])] = { round: 0, why: 'one accepts, one does not' }; r0.push(key(S[i], S[j])); }
    rounds.push(r0);
    for (let r = 1; r < 20; r++) { const nw = [];
      for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const k = key(S[i], S[j]); if (mark[k]) continue;
        for (const a of M.alpha) { const p2 = M.delta[S[i]][a], q2 = M.delta[S[j]][a]; if (p2 !== q2 && mark[key(p2, q2)] && mark[key(p2, q2)].round < r) { mark[k] = { round: r, why: `on ${a}: (${p2}, ${q2}) already marked` }; nw.push(k); break; } } }
      if (!nw.length) break; rounds.push(nw); }
    // equivalence classes
    const cls = []; S.forEach(s => { const c = cls.find(c => !mark[key(c[0], s)]); if (c) c.push(s); else cls.push([s]); });
    const rep = s => cls.find(c => c.includes(s)).join(''), delta = {}; cls.forEach(c => { delta[c.join('')] = {}; M.alpha.forEach(a => { delta[c.join('')][a] = rep(M.delta[c[0]][a]); }); });
    return { mark, rounds, cls, min: mk(cls.map(c => c.join('')), rep(M.start), cls.filter(c => M.accept.has(c[0])).map(c => c.join('')), delta, M.alpha), key };
  }
  /** Shortest distinguishing suffix for two states (BFS on pairs). */
  function distinguish(M, p, q) {
    const seen = new Set([p + '|' + q]), Q = [[p, q, '']];
    while (Q.length) { const [a, b, z] = Q.shift(); if (M.accept.has(a) !== M.accept.has(b)) return z; for (const s of M.alpha) { const a2 = M.delta[a][s], b2 = M.delta[b][s], k = a2 + '|' + b2; if (!seen.has(k)) { seen.add(k); Q.push([a2, b2, z + s]); } } }
    return null;
  }
  /** Strings up to length n grouped by the state they reach in the minimal DFA (Myhill–Nerode classes). */
  function classes(M, n = 3) {
    const out = {}; const strs = ['']; for (let l = 1; l <= n; l++) for (let k = 0; k < 2 ** l; k++) strs.push(k.toString(2).padStart(l, '0'));
    strs.forEach(w => { const q = run(M, w).path.pop(); (out[q] = out[q] || []).push(w || 'ε'); });
    return out;
  }
  VCS.fa = { EVEN0, END01, MOD3, RED, run, product, complement, minimise, distinguish, classes };

  VCS.defineTopic('finite-automata-theory', {
    tagline: 'A finite automaton is a machine with no memory except its current state. Run DFAs on strings, combine them with the <b>product construction</b> (∩, ∪, difference) and <b>complement</b>, find which strings must be <b>distinguished</b> (Myhill–Nerode), and shrink a DFA to its unique <b>minimal</b> form with the table-filling algorithm.',
    A: {
      what: 'A deterministic finite automaton (DFA) is M = (Q, Σ, q₀, A, δ): a finite set of states, an input alphabet, a start state, accepting states and a transition function δ: Q × Σ → Q. It reads a string symbol by symbol and accepts if it ends in A; the languages accepted by finite automata are exactly the regular languages (Kleene’s theorem: equivalent to regular expressions; NFAs and NFA-Λs add no power, by the subset construction). Regular languages are closed under union, intersection, difference and complement: the product construction runs two DFAs in parallel on pair states (p, q), accepting according to the operation; complement swaps accepting and non-accepting states of a complete DFA. Two strings x and y are distinguishable with respect to L if some suffix z puts exactly one of xz, yz in L; any DFA for L needs a different state for each of n pairwise-distinguishable strings (Myhill–Nerode), which gives lower bounds on states and proofs of non-regularity (infinitely many distinguishable strings). State minimisation merges indistinguishable states: the table-filling algorithm first marks pairs where one state accepts and the other does not, then repeatedly marks (p, q) if some symbol leads to an already-marked pair; unmarked pairs are equivalent, and merging them gives the unique minimal DFA.',
      why: 'Finite automata are the simplest model of computation and the engine of lexers, protocol checkers, pattern search, hardware controllers and model checkers. Closure and minimisation let us build complex recognisers from simple ones and implement them with the fewest states.',
      problem: 'Recognise patterns with finite memory, combine recognisers, and find the smallest machine for a regular language.',
      where: 'Lexical analysis, regex engines, network protocol and input validation, digital circuit controllers, model checking, string search (KMP is a DFA).',
      happens: 'Specify L → build DFAs for its parts → combine with products/complement → minimise → run on input strings.',
      model: '<b>A turnstile or a combination lock:</b> it does not remember the whole history, only which “situation” it is in. Two histories that lead to the same future behaviour are the same situation — that is exactly what minimisation merges.',
      outcomes: ['Define a DFA formally and trace runs.', 'Build product automata for ∩, ∪ and difference; complement a DFA.', 'Find distinguishing suffixes and state lower bounds.', 'Minimise a DFA with the table-filling algorithm.', 'Explain Kleene’s theorem and Myhill–Nerode.', 'Use distinguishability to show a language is not regular.']
    },
    B: {
      title: 'Combining and shrinking recognisers',
      story: 'One DFA checks that a binary string has an even number of 0s (2 states); another checks that it ends in 01 (3 states). Running both in lock-step on pair states gives a 6-state product machine for “even 0s AND ends in 01” — and changing only the accepting pairs gives OR and difference. A 6-state DFA someone wrote for “binary numbers divisible by 3” works, but is it minimal? The table-filling algorithm marks pairs that disagree on acceptance, then pairs whose successors are already marked; after a few passes the unmarked pairs (a, d), (b, e), (c, f) can be merged, leaving 3 states — exactly the three remainders 0, 1, 2. The strings ε, 1 and 10 are pairwise distinguishable (their remainders differ), so no DFA can do it with fewer than 3 states.',
      life: [['🔒', 'A combination lock', 'Finite memory.'], ['🚇', 'A turnstile', 'Two-state DFA.'], ['🔀', 'Two checks at once', 'Product construction.'], ['🧹', 'Merging duplicate rules', 'Minimisation.'], ['🔑', 'A key that tells two doors apart', 'Distinguishing suffix.']],
      tech: [['DFA', '(Q, Σ, q₀, A, δ)', ''], ['Product', 'Pairs of states', ''], ['Complement', 'Swap accepting', ''], ['Distinguishable', 'Some suffix separates', ''], ['Minimal DFA', 'Unique up to renaming', '']],
      map: [['Lock positions', 'States', ''], ['Two locks at once', 'Product', ''], ['Same future', 'Equivalent states', ''], ['Test key', 'Distinguishing suffix', '']],
      reality: 'Regex engines either simulate NFAs or build and minimise DFAs; Hopcroft’s algorithm minimises in O(n log n), the table-filling version is the textbook O(n²) method shown here.'
    },
    C: {
      intro: 'Finite memory, exact theory.',
      math: `<div class="formula">δ̂(q, xa) = δ(δ̂(q, x), a) &nbsp;&nbsp; L(M) = { w : δ̂(q₀, w) ∈ A } &nbsp;&nbsp; product: δ((p, q), a) = (δ₁(p, a), δ₂(q, a))</div>
        <div class="formula" style="font-size:1rem">x, y distinguishable ⇔ ∃z: exactly one of xz, yz ∈ L &nbsp;&nbsp; mark (p, q) if ∃a: (δ(p, a), δ(q, a)) marked &nbsp;&nbsp; n pairwise-distinguishable strings ⇒ ≥ n states</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Regular language toolkit', desc: 'Regular expressions, NFAs and DFAs are equivalent (Kleene); DFAs combine by product and complement; minimisation gives the unique smallest DFA; distinguishability bounds the number of states.',
        nodes: [['r', 10, 70, 150, 60, 'Regex', 'union, concat, *', 'slate'], ['n', 200, 70, 150, 60, 'NFA-Λ', 'Thompson', 'blue'], ['d', 390, 70, 150, 60, 'DFA', 'subset construction', 'blue'], ['p', 580, 10, 200, 56, 'Product / complement', '∩, ∪, −, ¬', 'purple'], ['m', 580, 130, 200, 56, 'Minimise', 'table filling', 'amber'], ['u', 830, 70, 250, 60, 'Minimal DFA', 'Myhill–Nerode classes', 'green']],
        edges: [['r', 'n', ''], ['n', 'd', ''], ['d', 'p', ''], ['p', 'm', ''], ['d', 'm', ''], ['m', 'u', '']]
      },
      legend: [['blue', 'Equivalent models'], ['purple', 'Closure'], ['amber', 'Minimisation'], ['green', 'Canonical form']]
    },
    D: {
      intro: 'Type a binary string and watch three DFAs run on it, build the product automaton for “even number of 0s” with “ends in 01” (choose ∩, ∪ or difference), run the table-filling algorithm on a redundant 6-state DFA round by round, see the minimal DFA it produces, and check which short strings are distinguishable.',
      whatif: 'Switch the product to ∪: the states are the same, only the accepting set changes. Complementing needs a complete DFA (a dead state for missing transitions), otherwise rejected strings would be lost.',
      reality: 'Runs, products, marked pairs, merged classes and distinguishing suffixes are all computed from the transition tables.'
    },
    E: [
      ['DFA run', 'Follow δ symbol by symbol.', 'Recognition.', 'Extended transition function', 'String', 'Accept/reject', 'Combine.'],
      ['Product construction', 'Run two DFAs on pairs.', 'Closure under ∩, ∪, −.', 'Product automaton', 'Two DFAs', 'Pair DFA', 'Complement.'],
      ['Table filling: base', 'Mark accept/non-accept pairs.', 'Start distinguishing.', 'Distinguishability', 'DFA', 'Marked pairs', 'Propagate.'],
      ['Table filling: rounds', 'Mark pairs leading to marked pairs.', 'Find all differences.', 'Fixed point', 'Marks', 'Equivalent pairs', 'Merge.'],
      ['Minimal DFA', 'Merge unmarked pairs.', 'Fewest states.', 'Quotient automaton', 'Classes', 'Minimal DFA', 'Bounds.'],
      ['Distinguishable strings', 'Suffixes that separate strings.', 'Lower bounds, non-regularity.', 'Myhill–Nerode', 'Strings', 'Classes', 'Apply.']
    ],
    F: [
      { term: 'Deterministic finite automaton', alias: ['dfa', 'deterministic finite automaton', 'finite automaton', 'fa', 'transition function', 'accepting state'], def: 'M = (Q, Σ, q₀, A, δ) with exactly one move per state and symbol.', purpose: 'Recognise regular languages.', how: 'Follow δ; accept if the final state is in A.', example: 'Even number of 0s: 2 states.', related: 'NFA', deep: '<p>Every NFA has an equivalent DFA (possibly exponentially larger).</p>' },
      { term: 'Kleene’s theorem', alias: ['kleene', 'kleene\'s theorem', 'regular language', 'regular expression'], def: 'A language is regular iff some FA accepts it iff a regular expression describes it.', purpose: 'Equivalence of models.', how: 'Regex → NFA-Λ (Thompson) → DFA (subsets); DFA → regex (state elimination).', example: '(0|1)*01 ↔ 3-state DFA.', related: 'Subset construction', deep: '<p>Regular languages are closed under union, concatenation, star, intersection and complement.</p>' },
      { term: 'Product construction', alias: ['product construction', 'cross product', 'intersection of regular languages', 'closure properties'], def: 'Run two DFAs simultaneously on pair states.', purpose: 'Intersection, union, difference.', how: 'Accepting pairs chosen by the operation.', example: '2 × 3 = 6 pair states.', related: 'Complement', deep: '<p>Shows closure constructively.</p>' },
      { term: 'Distinguishable strings', alias: ['distinguishable', 'myhill nerode', 'myhill–nerode', 'indistinguishable', 'equivalence classes', 'residual language'], def: 'x, y are distinguishable if some z puts exactly one of xz, yz in L.', purpose: 'State lower bounds; non-regularity proofs.', how: 'L/x ≠ L/y.', example: 'ε, 1, 10 for divisibility by 3.', related: 'Minimal DFA', deep: '<p>L is regular iff it has finitely many indistinguishability classes.</p>' },
      { term: 'DFA minimisation', alias: ['minimisation', 'minimization', 'table filling', 'state minimization', 'distinguishability matrix', 'hopcroft'], def: 'Merge equivalent states to get the smallest DFA.', purpose: 'Efficient, canonical recognisers.', how: 'Mark pairs differing on acceptance; propagate; merge unmarked.', example: '6 → 3 states.', related: 'Myhill–Nerode', deep: '<p>The minimal DFA is unique up to renaming states.</p>' },
      { term: 'Complement', alias: ['complement', 'complement of a regular language', 'dead state', 'complete dfa'], def: 'Swap accepting and non-accepting states of a complete DFA.', purpose: 'Closure under complement.', how: 'Add a dead state first if δ is partial.', example: 'Odd number of 0s.', related: 'Difference', deep: '<p>Does not work directly on NFAs.</p>' }
    ],
    G: function () {
      const F = VCS.fa, P = F.product(F.EVEN0, F.END01, 'and'), Mn = F.minimise(F.RED), cl = F.classes(F.MOD3, 3);
      const w = '1001', r1 = F.run(F.EVEN0, w), r2 = F.run(F.END01, w), rp = F.run(P, w);
      return {
        intro: 'Alphabet {0, 1}.',
        steps: [
          ['Runs on 1001', `<div class="calc">even 0s: ${r1.path.join(' → ')} ${r1.accept ? 'accept' : 'reject'}\nends in 01: ${r2.path.join(' → ')} ${r2.accept ? 'accept' : 'reject'}</div>`],
          ['Product (∩)', `<div class="calc">${P.states.length} pair states: ${P.states.join(', ')}; accepting ${[...P.accept].join(', ')}\n1001: ${rp.path.join(' → ')} ${rp.accept ? 'accept' : 'reject'}</div>`],
          ['Table filling on the 6-state DFA', `<div class="calc">${Mn.rounds.map((r, k) => `round ${k}: ${r.join(' ') || '—'}`).join('\n')}\nunmarked: ${Mn.cls.filter(c => c.length > 1).map(c => `{${c.join(', ')}}`).join(' ')}</div>`],
          ['Minimal DFA', `<div class="calc">states ${Mn.min.states.join(', ')}; start ${Mn.min.start}; accepting ${[...Mn.min.accept].join(', ')}</div>`],
          ['Distinguishing', `<div class="calc">a vs b: suffix “${F.distinguish(F.RED, 'a', 'b') || 'ε'}”; b vs c: “${F.distinguish(F.RED, 'b', 'c')}”; a vs d: ${F.distinguish(F.RED, 'a', 'd') === null ? 'none (equivalent)' : F.distinguish(F.RED, 'a', 'd')}\nclasses (length ≤ 3): ${Object.entries(cl).map(([q, ws]) => `${q}: ${ws.slice(0, 5).join(' ')}…`).join(' | ')}</div>`]
        ],
        result: `<p>The product has ${P.states.length} states; the redundant DFA minimises from 6 to ${Mn.min.states.length} states in ${Mn.rounds.length} marking rounds, matching the 3 Myhill–Nerode classes (remainders 0, 1, 2).</p>`,
        interpret: 'Minimisation finds the same three “situations” as reasoning about remainders: the algorithm recovers the meaning of the states.',
        tryit: ['Shortest suffix distinguishing “1” and “10” for divisibility by 3?', '<div class="calc">“1”: 11 = 3 ✔, 101 = 5 ✘ → <span class="hl">z = 1</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Closure properties of regular languages', head: ['Operation', 'Construction'], rows: [['Union', 'Product (accept if either) or NFA with Λ-moves'], ['Intersection', 'Product (accept if both)'], ['Difference', 'Product (accept if first and not second)'], ['Complement', 'Swap accepting states of a complete DFA'], ['Concatenation, star', 'NFA-Λ constructions (Thompson)'], ['Reverse', 'Reverse edges, swap start/accept (NFA)']] },
        { title: 'DFA vs NFA', head: ['', 'DFA', 'NFA'], rows: [['Moves per (state, symbol)', 'Exactly one', 'Zero or more (and Λ)'], ['Acceptance', 'The single run ends in A', 'Some run ends in A'], ['Power', 'Regular languages', 'Same'], ['Size', 'Up to 2ⁿ states', 'n states']] }
      ],
      choose: { options: ['Product construction', 'Table-filling minimisation', 'Distinguishable strings'], questions: [['Build a DFA for “L₁ and L₂”', [3, 0, 0], [1, 0, 0], 'Pairs.'], ['Is my 9-state DFA the smallest possible?', [0, 3, 1], [0, 1, 0], 'Minimise.'], ['Prove any DFA for L needs at least 4 states', [0, 1, 3], [0, 0, 1], 'Four distinguishable strings.']] }
    },
    I: {
      adv: [['Simple, fast', 'One lookup per symbol.'], ['Closed under many operations', 'Compositional.'], ['Canonical minimal form', 'Easy equivalence checks.'], ['Decidable properties', 'Emptiness, equivalence.']],
      dis: [['Limited memory', 'Cannot count unboundedly.'], ['State explosion', 'Products and subset construction.'], ['Hand design error-prone', 'Minimise and test.']],
      lim: [['Not for aⁿbⁿ', 'Needs a stack.'], ['Large alphabets', 'Big tables.'], ['Complement needs completeness', 'Dead state.']],
      apps: [['Lexers', ''], ['Regex engines', ''], ['Protocol checkers', ''], ['Hardware controllers', '']]
    },
    J: {
      defs: [['DFA', `A ${kw('5-tuple (Q, Σ, q₀, A, δ)')} with one transition per state and symbol.`], ['Distinguishable strings', `x, y with some z where ${kw('exactly one of xz, yz')} is in L.`], ['Minimal DFA', `The DFA with ${kw('fewest states')} for L; unique up to renaming.`]],
      two: [['How do you build a DFA for L₁ ∩ L₂?', `<p>${kw('Product construction')}: pair states, accept if both accept.</p>`], ['Why must a DFA be complete before complementing?', `<p>Missing transitions would ${kw('reject in both')} machines.</p>`], ['Base step of table filling?', `<p>Mark pairs where ${kw('one accepts and one does not')}.</p>`]],
      five: [['Minimise a given 6-state DFA using the distinguishability table, showing each pass.', '<p>Base marks, propagation rounds, merged classes, final DFA.</p>'], ['Show that strings 0, 00, 000, … are pairwise distinguishable for {0ⁿ1ⁿ} and conclude.', '<p>Suffix 1ⁱ separates 0ⁱ and 0ʲ ⇒ infinitely many states ⇒ not regular.</p>']],
      ten: [['Explain Kleene’s theorem, closure properties with constructions, and DFA minimisation with a full worked example.', '<p>Definitions, constructions, worked minimisation.</p>']],
      numerical: [['DFAs with 3 and 4 states: maximum states in the product?', '<div class="calc"><span class="hl">12</span></div>'], ['A DFA for L must separate 5 pairwise-distinguishable strings. Minimum states?', '<div class="calc"><span class="hl">5</span></div>']],
      marks: '<ul class="mb-0"><li>Formal definitions: 2.</li><li>Construction: 4.</li><li>Minimisation/proof: 4.</li></ul>',
      keywords: ['DFA', 'NFA', 'Kleene', 'regular language', 'product construction', 'complement', 'distinguishable', 'Myhill–Nerode', 'minimisation', 'table filling']
    },
    K: [
      { t: 'num', q: 'Product of a 2-state and a 3-state DFA has at most how many states?', a: 6, tol: 0, why: '2 × 3.' },
      { t: 'mcq', q: 'To complement a complete DFA you…', o: ['Reverse all arrows', 'Swap accepting and non-accepting states', 'Add Λ-moves', 'Remove the start state'], a: 1, why: 'Accept exactly the rejected strings.', no: ['That is reversal.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: every regular language has a unique minimal DFA up to renaming states.', a: true, why: 'Myhill–Nerode.' },
      { t: 'mcq', q: 'In table filling, pair (p, q) is marked if…', o: ['p and q have the same label', 'Some symbol leads them to an already-marked pair', 'Both accept', 'They are adjacent'], a: 1, why: 'Propagation.', no: ['No.', null, 'Base case is about differing acceptance.', 'No.'] },
      { t: 'fill', q: 'A regular language is exactly one accepted by a finite automaton — ____’s theorem.', a: ['Kleene', 'kleene'], why: 'Kleene.' },
      { t: 'scn', q: 'Strings ε, a, aa, aaa, … are pairwise distinguishable for L. Then…', o: ['L is regular', 'L is not regular', 'L is finite', 'L is empty'], a: 1, why: 'Infinitely many states needed.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'num', q: 'How many states does the minimal DFA for “binary number divisible by 3” have?', a: 3, tol: 0, why: 'Remainders 0, 1, 2.' },
      { t: 'order', q: 'Order the minimisation steps.', o: ['Remove unreachable states', 'Mark accept/non-accept pairs', 'Repeat marking via transitions until no change', 'Merge unmarked pairs'], why: 'Algorithm.' },
      { t: 'match', q: 'Match.', o: [['Intersection', 'Product, accept if both'], ['Complement', 'Swap accepting states'], ['NFA → DFA', 'Subset construction'], ['Fewest states', 'Minimisation']], why: 'Constructions.' },
      { t: 'tf', q: 'True or false: an NFA can recognise some language that no DFA can.', a: false, why: 'Same power.' },
      { t: 'num', q: 'A DFA has 4 states; pairs to examine in the table (unordered)?', a: 6, tol: 0, why: 'C(4, 2).' }
    ],
    L: { scenario: 'An interviewer asks how you would check whether two regex-based validators accept the same strings.', model: '<p>“Convert each regex to an <b>NFA</b> and then a <b>DFA</b> (subset construction), <b>minimise</b> both with the table-filling algorithm, and compare: <b>minimal DFAs are unique</b>, so the languages are equal iff the minimal DFAs are the same up to renaming. Alternatively build the <b>product</b> for the symmetric difference and check that no accepting pair is reachable. If they differ, a BFS on pairs gives the shortest <b>distinguishing string</b> as a counter-example.”</p>', checklist: ['Regex → NFA → DFA', 'Minimise', 'Uniqueness', 'Product', 'Emptiness check', 'Counter-example'] },
    M: {
      myths: [['NFAs are more powerful than DFAs.', 'Same languages, possibly more compact.', ''], ['Complement works on any FA.', 'Needs a complete DFA.', ''], ['A DFA can count arbitrarily.', 'Only modulo a fixed number.', ''], ['Two different-looking minimal DFAs can accept the same language.', 'Only if they are renamings.', ''], ['Minimisation is heuristic.', 'It is exact.', '']],
      sheet: { def: 'Finite-state recognisers of regular languages.', flow: 'DFA → product/complement → table filling → minimal DFA', points: ['DFA (Q, Σ, q₀, A, δ).', 'Product for ∩, ∪, −.', 'Complement: swap A (complete DFA).', 'Mark pairs, propagate, merge.', 'n distinguishable strings ⇒ ≥ n states.'], keywords: ['DFA', 'product', 'complement', 'distinguishable', 'minimal'], formula: 'δ((p, q), a) = (δ₁(p, a), δ₂(q, a))' }
    }
  });
})();
