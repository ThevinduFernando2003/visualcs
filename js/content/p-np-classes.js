/* VisualCS content — P vs NP: decision problems, polynomial versus exponential growth, polynomial-time verifiers and certificates, the classes P, NP, co-NP, NP-complete, NP-hard, PSPACE and EXP, and what P = NP would mean (sections A–M). Simulation: js/viz/p-np-classes.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('p-np-classes', {
    tagline: '<b>P</b> is the class of yes/no problems a computer can <b>solve</b> in polynomial time. <b>NP</b> is the class whose “yes” answers can be <b>checked</b> in polynomial time, given a short <b>certificate</b>. Finding a subset of numbers that adds up to 17 may mean trying all 2ⁿ subsets. Checking a proposed subset takes a few additions. Whether every problem that is easy to check is also easy to solve is the <b>P vs NP</b> question.',
    A: {
      what: '<p><b>Decision problems.</b> Complexity theory classifies <b>decision problems</b>, which have yes/no answers. An example: “is there a subset of {5, 8, 3, 11, 6} adding to 17?” Optimisation problems (“find the shortest tour”) have decision versions (“is there a tour of length ≤ L?”) that are just as hard, up to a polynomial factor. Running time is measured in the <b>input size n</b>, the number of bits or items.</p><p><b>Polynomial vs exponential.</b></p><ul><li>An algorithm is <b>polynomial-time</b> if it runs in O(n<sup>k</sup>) steps for some constant k.</li><li>Polynomial time is the working definition of “efficient” (the Cobham–Edmonds thesis).</li><li>Exponential algorithms (2ⁿ, n!) become hopeless quickly. At 10⁹ steps per second, 2⁵⁰ steps take 13 days and 50! steps take about 10⁴⁸ years.</li><li>A 1000× faster machine multiplies the n³ you can afford by 10, but adds only about 10 to the n you can afford for 2ⁿ.</li></ul><p><b>The classes:</b></p><ul><li><b>P</b>: decision problems solvable by a deterministic algorithm in polynomial time. Examples: sorting, shortest paths, maximum flow, 2-SAT, primality testing.</li><li><b>NP</b> (“nondeterministic polynomial”): problems where every yes-instance has a <b>certificate</b> of polynomial size that a <b>verifier</b> checks in polynomial time.<ul><li>For subset sum the certificate is the chosen subset; the verifier adds it up.</li><li>For Hamiltonian path it is the vertex order; the verifier checks that each consecutive pair is an edge.</li><li>Equivalently, NP is what a nondeterministic machine decides in polynomial time by “guessing” the certificate.</li></ul></li><li><b>P ⊆ NP</b>: a problem you can solve, you can verify by solving it and ignoring the certificate.</li><li><b>co-NP</b>: problems whose <b>no</b>-instances have short certificates, such as UNSAT and TAUTOLOGY.</li><li><b>NP-hard</b>: every NP problem reduces to it in polynomial time (≤<sub>p</sub>).</li><li><b>NP-complete</b> (NPC): NP-hard and itself in NP. Examples: SAT, 3-SAT, clique, vertex cover, Hamiltonian cycle, subset sum, 3-colouring.</li><li>Inclusions: P ⊆ NP ⊆ PSPACE ⊆ EXP, and P ≠ EXP is known.</li></ul><p><b>The open question.</b> <b>P = NP?</b></p><ul><li>If any NP-complete problem has a polynomial algorithm, then all NP problems do.</li><li>Most researchers believe P ≠ NP. Then NP-complete problems have no polynomial algorithms, and between P and NPC sit “NP-intermediate” problems (Ladner’s theorem). Factoring and graph isomorphism are candidates.</li></ul>',
      why: 'Knowing a problem is NP-complete tells you to stop looking for a fast exact algorithm and to reach for approximation, heuristics, special cases or exponential algorithms with good pruning.',
      problem: 'Classify problems by how their best possible running time grows, and separate “easy to check” from “easy to solve”.',
      where: 'Algorithm design, cryptography (which relies on hard problems), compilers (register allocation is graph colouring), scheduling, chip design, logistics, AI planning.',
      happens: 'State a decision problem → find a polynomial algorithm (P) or a short certificate with a fast verifier (NP) → reduce a known NP-complete problem to it (NP-hard) → choose how to cope.',
      model: '<b>A jigsaw puzzle:</b> solving it may take hours of trial and error, but anyone can glance at a finished puzzle and check it in seconds. NP is the class of puzzles whose finished pictures are quick to check; P is the class you can also assemble quickly.',
      outcomes: ['Distinguish polynomial from exponential growth with numbers.', 'Define P, NP and co-NP using algorithms and verifiers.', 'Give a certificate and verifier for a problem in NP.', 'Explain NP-hard and NP-complete.', 'Place common problems in the class diagram.', 'Explain the consequences of P = NP and P ≠ NP.']
    },
    B: {
      title: 'The schedule that was quick to check',
      story: 'A school needed an exam timetable in which no student had two exams at once, using only 5 slots. A volunteer tried to build it by hand and gave up after two evenings. A teacher then emailed a candidate timetable, and the volunteer checked it against the enrolment list in ten minutes: no clashes. Building the timetable is graph colouring, which is NP-complete; checking a coloured graph is a scan of its edges. The volunteer had lived the gap between solving and verifying.',
      life: [['🧩', 'Jigsaw', 'Slow to solve, fast to check.'], ['🔐', 'Combination lock', 'Try 10⁴ codes vs test one.'], ['🗓️', 'Timetable', 'Colouring; verify by scanning clashes.'], ['🎒', 'Packing a bag to an exact weight', 'Subset sum.'], ['🧭', 'Visit every town once', 'Hamiltonian path.']],
      tech: [['Cryptography', 'Security assumes some NP problems are hard on average', ''], ['SAT solvers', 'Solve huge NP-complete instances in practice', ''], ['Compilers', 'Register allocation ≈ colouring', ''], ['Logistics', 'Routing ≈ TSP', '']],
      map: [['Finished puzzle', 'Certificate', ''], ['Checking it', 'Polynomial-time verifier', ''], ['Assembling it', 'Search (possibly exponential)', ''], ['Hardest puzzles', 'NP-complete', '']],
      reality: 'The question was posed precisely in 1971 (Cook) and independently by Levin; it is one of the seven Millennium Prize Problems, with a US$1 million prize.'
    },
    C: {
      intro: 'Solve vs verify, and the class diagram (assuming P ≠ NP).',
      math: `<div class="formula">P = ⋃_k TIME(n^k) · NP = { L : x ∈ L ⇔ ∃c, |c| ≤ p(|x|), V(x, c) = 1, V poly-time }</div>
        <div class="formula">A ≤_p B: x ∈ A ⇔ f(x) ∈ B, f poly-time · B NP-hard ⇔ ∀A ∈ NP: A ≤_p B</div>
        <div class="formula">P ⊆ NP ∩ co-NP · NP ∪ co-NP ⊆ PSPACE ⊆ EXP · P ⊊ EXP</div>`,
      diagram: {
        w: 1100, h: 260, title: 'Solving versus verifying', desc: 'A certificate turns an exponential search into a polynomial check.',
        nodes: [['x', 10, 100, 170, 60, 'Instance x', 'numbers, graph, formula', 'slate'], ['s', 250, 10, 300, 70, 'Solver (search)', 'try 2ⁿ candidates', 'red'], ['c', 250, 170, 300, 70, 'Certificate c', 'subset, path, assignment', 'amber'], ['v', 640, 170, 230, 70, 'Verifier V(x, c)', 'polynomial check', 'green'], ['a', 940, 100, 150, 60, 'yes / no', '', 'blue']],
        edges: [['x', 's', ''], ['x', 'v', ''], ['c', 'v', 'guess'], ['s', 'a', 'slow'], ['v', 'a', 'fast']]
      },
      legend: [['red', 'Exponential search'], ['amber', 'Short witness'], ['green', 'Polynomial check'], ['blue', 'Answer']]
    },
    D: {
      intro: 'Plot n, n log n, n², n³, 2ⁿ and n! and read off how long each takes at 10⁹ steps per second, and how large n can get in an hour. Then search for a subset of {5, 8, 3, 11, 6} hitting a target by walking the include/exclude tree leaf by leaf, and check a certificate in a few additions instead. Finally place well-known problems in the class diagram. The sliders set n and the target.',
      whatif: 'Set the target to a sum no subset reaches. How many leaves must the search visit, and what short certificate could prove the answer is “no”?',
      reality: 'Modern SAT solvers handle industrial instances with millions of variables, because real instances have structure; NP-completeness is about the worst case.'
    },
    E: [
      ['Growth', 'Polynomial vs exponential.', 'Why 2ⁿ is hopeless.', '2⁵⁰ steps ≈ 13 days', 'f(n)', 'Time', 'Budget.'],
      ['Budget', 'Largest n in an hour.', 'Faster machines barely help 2ⁿ.', 'n³: 15 326; 2ⁿ: 41', 'Time budget', 'Max n', 'Search.'],
      ['Search', 'Try candidates.', 'Solving.', 'leaf 19 of 32 hits 17', 'Instance', 'Certificate', 'Verify.'],
      ['Verify', 'Check a certificate.', 'NP.', '8 + 3 + 6 = 17', 'x, c', 'yes', 'Classes.'],
      ['Classes', 'P, NP, co-NP, NPC, NP-hard.', 'Classify.', 'SAT is NPC', 'Problems', 'Class map', 'Question.'],
      ['P vs NP', 'Two possible worlds.', 'Consequences.', 'P = NP collapses NPC into P', 'Theory', 'Outlook', 'Reductions.']
    ],
    F: [
      { term: 'Class P', alias: ['p', 'class p', 'polynomial time', 'tractable'], def: 'Decision problems solvable in O(n^k) time by a deterministic algorithm.', purpose: 'Formalise “efficient”.', how: 'Exhibit a polynomial algorithm.', example: 'Shortest path, 2-SAT, primality.', related: 'Class NP', deep: '<p>Closed under composition: a polynomial algorithm calling polynomial subroutines stays polynomial.</p>' },
      { term: 'Class NP', alias: ['np', 'class np', 'nondeterministic polynomial'], def: 'Decision problems whose yes-instances have polynomial certificates checkable in polynomial time.', purpose: 'Capture “easy to check”.', how: 'Give a certificate and a verifier.', example: 'Subset sum: the subset.', related: 'Certificate', deep: '<p>NP does not mean “not polynomial”. P ⊆ NP.</p>' },
      { term: 'Certificate', alias: ['certificate', 'witness', 'proof', 'verifier'], def: 'A short string proving a yes-answer, checked by a polynomial verifier.', purpose: 'Define NP.', how: 'V(x, c) = 1 iff c proves x is a yes-instance.', example: 'A Hamiltonian path as a vertex order.', related: 'Class NP', deep: '<p>Its length must be polynomial in |x|.</p>' },
      { term: 'co-NP', alias: ['co-np', 'conp', 'complement'], def: 'Problems whose no-instances have short certificates.', purpose: 'Classify “prove there is none” problems.', how: 'Complement of an NP language.', example: 'UNSAT, TAUTOLOGY.', related: 'Class NP', deep: '<p>NP = co-NP is also open; it would follow from P = NP.</p>' },
      { term: 'NP-hard', alias: ['np-hard', 'np hard'], def: 'Every NP problem reduces to it in polynomial time.', purpose: 'Express “at least as hard as NP”.', how: 'Reduce a known NP-hard problem to it.', example: 'TSP optimisation; the halting problem.', related: 'NP-complete', deep: '<p>Need not be in NP or even decidable.</p>' },
      { term: 'NP-complete', alias: ['np-complete', 'npc', 'np complete'], def: 'In NP and NP-hard.', purpose: 'The hardest problems in NP.', how: 'Show membership + a reduction from an NPC problem.', example: 'SAT, 3-SAT, vertex cover, subset sum.', related: 'NP-hard', deep: '<p>A polynomial algorithm for one gives one for all of NP.</p>' },
      { term: 'Polynomial-time reduction', alias: ['reduction', 'polynomial reduction', 'karp reduction', '≤p'], def: 'A poly-time f with x ∈ A ⇔ f(x) ∈ B.', purpose: 'Transfer hardness from A to B.', how: 'Build instances of B from instances of A.', example: '3-SAT ≤p independent set.', related: 'NP-hard', deep: '<p>Direction matters: reduce the known hard problem to the new one.</p>' }
    ],
    G: function () {
      const X = VCS.cx, se = X.subsetSearch(X.SS, X.SS_T), v = X.verifySubset(X.SS, X.SS_T, se.found.path), budget = X.FUN.map(([nm, f]) => [nm, X.maxNfast(f, 3600)]), fast = X.FUN.map(([nm, f]) => X.maxNfast(f, 3600, 1e12));
      const hg = X.verifyHamPath(X.HAM.n, X.HAM.E, X.HAM.good), hb = X.verifyHamPath(X.HAM.n, X.HAM.E, X.HAM.bad);
      return {
        intro: `Subset sum: items {${X.SS.join(', ')}}, target ${X.SS_T}; growth at 10⁹ steps per second.`,
        steps: [
          ['Growth at n = 50', `<div class="calc">${X.FUN.map(([nm, f]) => `${nm}: ${X.fmtTime(f(50))}`).join(' · ')}</div>`],
          ['Largest n in one hour', `<div class="calc">${budget.map(([nm, m], i) => `${nm}: ${m.toLocaleString('en')} → ${fast[i].toLocaleString('en')} on a 1000× machine`).join('<br>')}</div>`],
          ['Search', `<div class="calc">DFS over include/exclude: first certificate at leaf ${se.firstAt} of ${se.total} → items ${se.found.path.map(i => X.SS[i]).join(' + ')}</div>`],
          ['Verify', `<div class="calc">${se.found.path.map(i => X.SS[i]).join(' + ')} = ${v.sum} = ${X.SS_T} ✓ in ${v.ops} operations</div>`],
          ['Hamiltonian path certificates', `<div class="calc">${X.HAM.good.join('–')}: ${hg.ok ? 'valid' : 'invalid'} · ${X.HAM.bad.join('–')}: ${hb.ok ? 'valid' : `invalid at steps ${hb.bad.map(i => X.HAM.bad[i] + '–' + X.HAM.bad[i + 1]).join(', ')}`}</div>`]
        ],
        result: '<p>Search visited 19 of 32 candidates; verification took 4 operations. With n items, search is 2ⁿ, verification is O(n).</p>',
        interpret: 'Being in NP means short, checkable proofs of “yes” exist; it says nothing about finding them quickly.',
        tryit: ['How many candidate subsets for 40 items?', '<div class="calc">2⁴⁰ ≈ <span class="hl">1.1 × 10¹²</span></div>'],
        verify: { first: se.firstAt, total: se.total, path: se.found.path, sum: v.sum, ok: v.ok, budget: budget.map(b => b[1]), fast, hg: hg.ok, hb: hb.bad }
      };
    },
    H: {
      tables: [
        { title: 'Time at 10⁹ steps per second', head: ['f(n)', 'n = 10', 'n = 30', 'n = 50'], rows: [['n²', '100 ns', '900 ns', '2.5 µs'], ['n³', '1 µs', '27 µs', '125 µs'], ['2ⁿ', '1 µs', '1.1 s', '13 days'], ['n!', '3.6 ms', '8.4 × 10¹⁵ years', '≈ 10⁴⁸ years']] },
        { title: 'Classes at a glance', head: ['Class', 'Meaning', 'Example'], rows: [['P', 'Solve fast', 'Shortest path'], ['NP', 'Check “yes” fast', 'Subset sum'], ['co-NP', 'Check “no” fast', 'UNSAT'], ['NP-complete', 'Hardest in NP', '3-SAT'], ['NP-hard', '≥ every NP problem', 'TSP optimisation'], ['PSPACE', 'Polynomial memory', 'QBF, generalised Go']] },
        { title: 'Easy vs hard twins', head: ['In P', 'NP-complete'], rows: [['2-SAT', '3-SAT'], ['Shortest path', 'Longest simple path'], ['Euler tour', 'Hamiltonian cycle'], ['2-colouring', '3-colouring'], ['Min cut', 'Max cut']] }
      ],
      choose: { options: ['Look for a polynomial algorithm', 'Prove NP-complete, then approximate or prune', 'Heuristic only'], questions: [['Problem resembles shortest path / matching', [3, 0, 1], [1, 0, 0], 'Likely in P.'], ['A known NPC problem reduces to it', [0, 3, 1], [0, 1, 0], 'Cope.'], ['Need some answer in milliseconds, quality secondary', [0, 1, 3], [0, 0, 1], 'Heuristic.']] }
    },
    I: {
      adv: [['Clear guidance', 'Stop seeking exact fast algorithms for NPC problems.'], ['Robust definitions', 'Polynomial time is machine-independent.'], ['Reductions transfer results', 'One proof covers many problems.'], ['Foundation for cryptography', 'Hardness becomes a resource.']],
      dis: [['Worst case only', 'Typical instances may be easy.'], ['Polynomial can be slow', 'n¹⁰⁰ is “efficient”.'], ['Open core question', 'P vs NP unresolved.']],
      lim: [['Decision problems', 'Optimisation via decision versions.'], ['Ignores constants', 'Big-O hides factors.'], ['Average-case differs', 'Separate theory.']],
      apps: [['Algorithm design triage', ''], ['Cryptography', ''], ['Compiler optimisation', ''], ['Scheduling and routing', '']]
    },
    J: {
      defs: [['P', `Problems ${kw('solvable')} in ${kw('polynomial time')}.`], ['NP', `Problems whose yes-answers have ${kw('certificates')} checkable in polynomial time.`], ['NP-complete', `In NP and ${kw('every NP problem reduces')} to it.`]],
      two: [['Why is P ⊆ NP?', '<p>A verifier can ignore the certificate and solve the problem.</p>'], ['Give a certificate for subset sum.', '<p>The subset; check its sum.</p>'], ['NP-hard vs NP-complete?', '<p>NPC also requires membership in NP.</p>']],
      five: [['Define P and NP and explain the role of certificates with an example.', '<p>Definitions; subset sum verifier.</p>'], ['Explain why a polynomial algorithm for one NP-complete problem would give P = NP.', '<p>Reductions compose.</p>']],
      ten: [['Discuss the classes P, NP, co-NP, NP-complete and NP-hard, with examples, inclusions and the consequences of P = NP.', '<p>Full answer.</p>']],
      numerical: [['Time for 2⁴⁰ steps at 10⁹/s?', '<div class="calc"><span class="hl">≈ 18 minutes</span></div>'], ['Largest n with n³ ≤ 3.6 × 10¹²?', '<div class="calc"><span class="hl">15 326</span></div>'], ['Subsets of 5 items?', '<div class="calc"><span class="hl">32</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 4.</li><li>Examples: 3.</li><li>Inclusions and consequences: 3.</li></ul>',
      keywords: ['decision problem', 'polynomial time', 'exponential time', 'P', 'NP', 'certificate', 'verifier', 'co-NP', 'NP-hard', 'NP-complete', 'reduction', 'Cook–Levin', 'PSPACE', 'EXP', 'P vs NP']
    },
    K: [
      { t: 'mcq', q: 'NP stands for…', o: ['nondeterministic polynomial time', 'not polynomial', 'non-practical', 'next polynomial'], a: 0, why: 'Guess-and-check in polynomial time.', no: [null, 'Common myth: P ⊆ NP.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: every problem in P is also in NP.', a: true, why: 'Ignore the certificate.' },
      { t: 'tf', q: 'True or false: NP-hard problems must belong to NP.', a: false, why: 'The halting problem is NP-hard but undecidable.' },
      { t: 'fill', q: 'The short proof checked by a verifier is called a ____.', a: ['certificate', 'witness'], why: 'Certificate.' },
      { t: 'num', q: 'How many subsets must brute force consider for 20 items?', a: 1048576, tol: 0, why: '2²⁰.' },
      { t: 'num', q: 'Largest n with 2ⁿ ≤ 3.6 × 10¹² (one hour at 10⁹/s)?', a: 41, tol: 0, why: '2⁴¹ ≈ 2.2 × 10¹².' },
      { t: 'mcq', q: 'Which problem is known to be in P?', o: ['2-SAT', '3-SAT', 'Hamiltonian cycle', '3-colouring'], a: 0, why: 'Implication graph, linear time.', no: [null, 'NPC.', 'NPC.', 'NPC.'] },
      { t: 'match', q: 'Match the problem to its class.', o: [['Shortest path', 'P'], ['Vertex cover (decision)', 'NP-complete'], ['UNSAT', 'co-NP-complete'], ['Halting problem', 'NP-hard, undecidable']], why: 'Class map.' },
      { t: 'scn', q: 'Your new scheduling problem has a polynomial reduction from 3-SAT to it. What have you shown?', o: ['It is NP-hard', 'It is in P', 'It is in NP', 'It is easy on average'], a: 0, why: 'Hardness flows from 3-SAT.', no: [null, 'Opposite.', 'Needs a verifier.', 'Worst-case only.'] },
      { t: 'order', q: 'Order the growth rates from slowest to fastest.', o: ['n log n', 'n²', 'n³', '2ⁿ', 'n!'], why: 'Polynomials before exponentials.' }
    ],
    L: { scenario: 'Explain P, NP and NP-completeness to a colleague.', model: '<p>“<b>P</b> is the set of decision problems we can solve in polynomial time. <b>NP</b> is the set whose yes-answers come with a short <b>certificate</b> a polynomial <b>verifier</b> can check, like a subset that sums to the target, or a vertex order that forms a Hamiltonian path. P ⊆ NP. A problem is <b>NP-hard</b> if every NP problem reduces to it in polynomial time, and <b>NP-complete</b> if it is also in NP. Cook and Levin showed SAT is NP-complete; reductions spread that to thousands of problems. If any NP-complete problem had a polynomial algorithm, all of NP would collapse into P. Since that is believed false, an NPC proof tells us to use approximation, heuristics or exponential algorithms with pruning.”</p>', checklist: ['Decision problems', 'P', 'NP via certificates', 'P ⊆ NP', 'NP-hard', 'NP-complete', 'Cook–Levin', 'Consequences', 'Coping'] },
    M: {
      myths: [['NP means “not polynomial”.', 'Nondeterministic polynomial; P ⊆ NP.', ''], ['NP-hard problems are all in NP.', 'Some are undecidable.', ''], ['NP-complete means unsolvable.', 'Solvable, just slowly in the worst case.', ''], ['A faster computer fixes 2ⁿ.', '1000× speed adds about 10 to n.', ''], ['P ≠ NP has been proved.', 'Still open.', '']],
      sheet: { def: 'P: solve fast; NP: verify fast; NPC: hardest in NP.', flow: 'instance → certificate → poly verifier → yes', points: ['P ⊆ NP ⊆ PSPACE ⊆ EXP.', 'NP via certificates.', 'co-NP: short “no” proofs.', 'NP-hard: everything reduces to it.', 'NPC = NP ∩ NP-hard.', 'One NPC in P ⇒ P = NP.'], keywords: ['P', 'NP', 'certificate', 'NP-complete'], formula: 'x ∈ L ⇔ ∃c: V(x, c) = 1' }
    }
  });
})();
