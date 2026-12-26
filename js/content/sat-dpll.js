/* VisualCS content — SAT, Cook–Levin and DPLL: CNF formulas, satisfiability, the Cook–Levin theorem and the tableau idea, converting clauses to 3-CNF, brute force over 2ⁿ assignments, DPLL with unit propagation, pure literals and backtracking, and the random 3-SAT phase transition near 4.27 clauses per variable (sections A–M). Simulation: js/viz/sat-dpll.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('sat-dpll', {
    tagline: '<b>SAT</b> asks whether a Boolean formula can be made true. It was the first problem proved <b>NP-complete</b> (Cook–Levin), so every NP problem can be translated into it. Brute force tries all 2ⁿ assignments. <b>DPLL</b> branches on a variable, <b>propagates unit clauses</b>, detects conflicts early and <b>backtracks</b>. That is the core of the solvers that now handle millions of variables.',
    A: {
      what: '<p><b>CNF formulas.</b></p><ul><li>A <b>literal</b> is a variable x or its negation ¬x.</li><li>A <b>clause</b> is an OR of literals.</li><li>A formula in <b>conjunctive normal form</b> (CNF) is an AND of clauses, e.g. (¬x1 ∨ x2) ∧ (x1 ∨ x3 ∨ x4).</li><li><b>SAT</b>: is there an assignment making every clause true?</li><li><b>k-SAT</b> restricts clauses to k literals. <b>2-SAT</b> is in P (implication-graph SCCs). <b>3-SAT</b> is NP-complete.</li></ul><p><b>Cook–Levin theorem (1971):</b> SAT is NP-complete.</p><ul><li><b>In NP</b>: the certificate is an assignment, checked clause by clause in linear time.</li><li><b>NP-hard</b>: take any NP problem, with its verifier as a nondeterministic Turing machine M running in time p(n).</li><li>Write Boolean variables for “cell (i, j) of the computation tableau holds symbol s”, plus head position and state.</li><li>Clauses say each cell holds exactly one symbol, the first row is the start configuration, every 2×3 window is a legal move, and an accepting state appears.</li><li>The formula has O(p(n)²) size and is satisfiable iff M accepts. So any NP problem reduces to SAT.</li></ul><p><b>SAT ≤<sub>p</sub> 3-SAT.</b> Split a long clause (l₁ ∨ l₂ ∨ … ∨ l<sub>k</sub>) with fresh variables y: (l₁ ∨ l₂ ∨ y₁) ∧ (¬y₁ ∨ l₃ ∨ y₂) ∧ … ∧ (¬y<sub>k−3</sub> ∨ l<sub>k−1</sub> ∨ l<sub>k</sub>). The result is satisfiable iff the original is, so 3-SAT is NP-complete too.</p><p><b>Solving.</b></p><ul><li><b>Brute force</b> checks all 2ⁿ assignments.</li><li><b>DPLL</b> (Davis–Putnam–Logemann–Loveland, 1962) searches a tree of partial assignments:<ul><li><b>Unit propagation</b>: a clause with one unassigned literal and the rest false forces that literal.</li><li><b>Pure literal elimination</b>: a variable that appears with only one sign can be set to satisfy all its clauses.</li><li><b>Decide</b>: pick an unassigned variable and try true, then false.</li><li><b>Conflict</b>: a clause with all literals false means backtrack.</li></ul></li></ul><p>Worked example: (¬x1 ∨ x2)(¬x1 ∨ x3)(¬x2 ∨ ¬x3 ∨ x4)(¬x2 ∨ ¬x4)(x1 ∨ x3 ∨ x4)(¬x3 ∨ ¬x4 ∨ x2).</p><ul><li>Deciding x1 forces x2, x3 and x4 by propagation, then clause 4 fails.</li><li>Under ¬x1, deciding x2 forces ¬x4 and ¬x3, and clause 5 fails.</li><li>Under ¬x2, deciding x3 forces ¬x4, and the formula is satisfied: x1 = F, x2 = F, x3 = T, x4 = F.</li><li>That took 5 decisions and 2 conflicts, versus up to 16 assignments for brute force.</li></ul><p>Modern <b>CDCL</b> solvers add <b>clause learning</b> from conflicts, non-chronological backjumping, the VSIDS branching heuristic and restarts.</p><p><b>Phase transition.</b> In random 3-SAT with n variables and m clauses, formulas are almost always satisfiable when m/n is well below about <b>4.27</b> and almost always unsatisfiable above it. The hardest instances for solvers cluster at that ratio.</p>',
      why: 'SAT is the universal NP problem: planning, scheduling, hardware verification and puzzle solving are routinely solved by encoding them as SAT and running a solver.',
      problem: 'Decide whether a CNF formula has a satisfying assignment, and find one, much faster than trying all 2ⁿ assignments in practice.',
      where: 'Hardware and software verification (bounded model checking), AI planning, package dependency resolution, cryptanalysis, scheduling, Sudoku and puzzle solvers.',
      happens: 'Encode the problem as CNF → simplify by unit propagation and pure literals → decide a variable → propagate → on conflict backtrack → stop at SAT (an assignment) or UNSAT (tree exhausted).',
      model: '<b>A detective with a list of alibis:</b> each clause is a statement “at least one of these is true”. Assume a suspect’s story (decide); some statements then have only one way left to be true (unit propagation); if a statement becomes impossible, the assumption was wrong (conflict) and the detective backs up.',
      outcomes: ['Write problems as CNF and evaluate assignments.', 'Explain why SAT is in NP and the idea of Cook–Levin.', 'Convert long clauses to 3-CNF.', 'Run DPLL by hand with unit propagation and backtracking.', 'Compare DPLL with brute force.', 'Describe the random 3-SAT phase transition.']
    },
    B: {
      title: 'Installing packages without conflicts',
      story: 'A package manager had to pick versions for 40 libraries so that every dependency and every “conflicts with” rule held. Trying combinations one by one never finished. Encoding “library L at version v” as a Boolean variable turned each rule into a clause: “if A 2.0 then B ≥ 1.3” became (¬A2 ∨ B13 ∨ B14). A DPLL-style solver propagated the forced choices and backtracked from conflicts, and answered in a fraction of a second. When there was no solution, the conflicting clauses showed the user why.',
      life: [['🕵️', 'Alibis', 'At least one statement true.'], ['🧩', 'Sudoku', '729 variables, CNF rules.'], ['📦', 'Dependencies', 'Version clauses.'], ['🗓️', 'Meeting slots', 'Constraints as clauses.'], ['🚦', 'Traffic lights', 'Never both green.']],
      tech: [['MiniSat, Glucose, CaDiCaL', 'CDCL solvers', ''], ['Bounded model checking', 'Hardware bugs', ''], ['Package managers', 'Dependency resolution', ''], ['SMT solvers', 'SAT + theories', '']],
      map: [['Statement', 'Clause', ''], ['Assume', 'Decide', ''], ['Forced conclusion', 'Unit propagation', ''], ['Contradiction', 'Conflict → backtrack', '']],
      reality: 'In 2016 a SAT solver settled the Boolean Pythagorean triples problem, producing a 200-terabyte proof.'
    },
    C: {
      intro: 'DPLL as a loop: propagate, decide, backtrack.',
      math: `<div class="formula">φ = ⋀_j (ℓ_{j1} ∨ … ∨ ℓ_{jk}) · SAT: ∃a ∈ {0,1}ⁿ, φ(a) = 1</div>
        <div class="formula">(ℓ₁ ∨ ℓ₂ ∨ ℓ₃ ∨ ℓ₄) ≡_sat (ℓ₁ ∨ ℓ₂ ∨ y) ∧ (¬y ∨ ℓ₃ ∨ ℓ₄)</div>
        <div class="formula">unit: (ℓ ∨ false ∨ … ) ⇒ ℓ · pure: ℓ appears, ¬ℓ never ⇒ ℓ · threshold m/n ≈ 4.27</div>`,
      diagram: {
        w: 1100, h: 250, title: 'DPLL', desc: 'Simplify, decide, backtrack on conflicts.',
        nodes: [['p', 10, 90, 200, 70, 'Propagate', 'unit + pure literals', 'blue'], ['c', 290, 10, 200, 60, 'Conflict?', 'empty clause', 'red'], ['s', 290, 180, 200, 60, 'All satisfied?', '→ SAT', 'green'], ['d', 570, 90, 220, 70, 'Decide x', 'try true, then false', 'amber'], ['b', 870, 10, 220, 60, 'Backtrack', 'flip last decision', 'purple'], ['u', 870, 180, 220, 60, 'Tree exhausted', '→ UNSAT', 'slate']],
        edges: [['p', 'c', ''], ['p', 's', ''], ['p', 'd', 'else'], ['d', 'p', ''], ['c', 'b', 'yes'], ['b', 'p', ''], ['b', 'u', 'none left']]
      },
      legend: [['blue', 'Inference'], ['amber', 'Guess'], ['red', 'Conflict'], ['green', 'Answer']]
    },
    D: {
      intro: 'Pick a formula and watch every clause turn green (satisfied), amber (unit) or red (conflict) as DPLL decides, propagates and backtracks. The search tree grows beside it. Compare with brute force over all 2ⁿ assignments, see a long clause split into 3-CNF, and finally sweep the clause-to-variable ratio of random 3-SAT to see satisfiability collapse near 4.27. The sliders choose the formula and turn the pure-literal rule on or off.',
      whatif: 'Choose the unsatisfiable formula. Why must DPLL explore both branches at the root before it can answer UNSAT?',
      reality: 'CDCL solvers learn a new clause from every conflict, so the same mistake is never repeated in another branch.'
    },
    E: [
      ['CNF', 'Clauses of literals.', 'The input.', '6 clauses, 4 variables', 'Constraints', 'φ', 'Hardness.'],
      ['Cook–Levin', 'SAT is NP-complete; 3-CNF.', 'Universal.', '5-literal clause → 3 clauses', 'Any NP problem', 'φ', 'Brute force.'],
      ['Brute force', 'Try all 2ⁿ.', 'Baseline.', '2 of 16 satisfy', 'φ', 'Count', 'DPLL.'],
      ['DPLL', 'Decide, propagate, backtrack.', 'Search smarter.', '5 decisions, 2 conflicts', 'φ', 'Tree', 'Answer.'],
      ['Answer', 'SAT with assignment or UNSAT.', 'Result.', 'x = (F, F, T, F)', 'Tree', 'Model', 'Scale.'],
      ['Phase transition', 'Hard near m/n ≈ 4.27.', 'Where hardness lives.', 'n = 10 sweep', 'm/n', 'P(sat)', 'Reductions.']
    ],
    F: [
      { term: 'CNF', alias: ['cnf', 'conjunctive normal form', 'clause', 'literal'], def: 'An AND of clauses, each an OR of literals.', purpose: 'Standard SAT input.', how: 'Tseitin encoding converts any circuit in linear size.', example: '(¬x1 ∨ x2) ∧ (x1 ∨ x3).', related: 'SAT', deep: '<p>Tseitin adds a variable per gate, keeping satisfiability.</p>' },
      { term: 'SAT', alias: ['sat', 'satisfiability', 'boolean satisfiability'], def: 'Does a Boolean formula have a satisfying assignment?', purpose: 'The first NP-complete problem.', how: 'Certificate = assignment.', example: 'x = (F, F, T, F).', related: 'Cook–Levin theorem', deep: '<p>2-SAT is in P; 3-SAT is NPC.</p>' },
      { term: 'Cook–Levin theorem', alias: ['cook-levin', 'cook levin', 'cook’s theorem', 'tableau'], def: 'SAT is NP-complete.', purpose: 'Root of all NPC proofs.', how: 'Encode an NTM tableau as clauses.', example: 'Cell/state/head variables.', related: 'SAT', deep: '<p>The formula size is polynomial in the running time.</p>' },
      { term: 'Unit propagation', alias: ['unit propagation', 'unit clause', 'bcp', 'boolean constraint propagation'], def: 'A clause with one free literal and the rest false forces that literal.', purpose: 'Cheap inference.', how: 'Repeat until no unit clause.', example: 'x1 ⇒ x2 from (¬x1 ∨ x2).', related: 'DPLL', deep: '<p>Solvers spend most time here; watched literals make it fast.</p>' },
      { term: 'Pure literal', alias: ['pure literal', 'pure literal elimination'], def: 'A variable occurring with only one sign.', purpose: 'Satisfy its clauses safely.', how: 'Set it to make its literal true.', example: 'x5 only positive → x5 = T.', related: 'Unit propagation', deep: '<p>Rarely used in CDCL; expensive to track.</p>' },
      { term: 'DPLL', alias: ['dpll', 'davis putnam', 'backtracking'], def: 'Backtracking search with propagation.', purpose: 'Complete SAT solving.', how: 'Decide → propagate → backtrack on conflict.', example: '5 decisions vs 16 assignments.', related: 'CDCL', deep: '<p>Proves UNSAT by exhausting the tree.</p>' },
      { term: 'Phase transition', alias: ['phase transition', 'threshold', '4.27', 'random 3-sat'], def: 'Sharp change from SAT to UNSAT at m/n ≈ 4.27.', purpose: 'Locate hard instances.', how: 'Sweep m/n on random formulas.', example: 'n = 10: P(sat) drops near 43 clauses.', related: 'SAT', deep: '<p>Solver effort peaks at the threshold.</p>' }
    ],
    G: function () {
      const X = VCS.cx, F = X.DPLL_F, d = X.dpll(F, 4), b = X.bruteSAT(F, 4), u = X.dpll(X.UNSAT_F, 2), t3 = X.to3CNF([[1, 2, 3, 4, 5]], 5);
      return {
        intro: `φ = ${X.cnfStr(F)}`,
        steps: [
          ['Brute force', `<div class="calc">${b.checks} assignments checked, ${b.count} satisfy φ</div>`],
          ['DPLL trace', `<div class="calc">${d.steps.map(s => s.msg).join('<br>')}</div>`],
          ['Result', `<div class="calc">x1..x4 = ${[1, 2, 3, 4].map(i => d.asg[i] ? 'T' : 'F').join(', ')} · ${d.decisions} decisions, ${d.conflicts} conflicts, ${d.nodes} tree nodes</div>`],
          ['UNSAT example', `<div class="calc">${X.cnfStr(X.UNSAT_F)} → ${u.sat ? 'SAT' : 'UNSAT'} after ${u.conflicts} conflicts (both branches of x1 fail)</div>`],
          ['To 3-CNF', `<div class="calc">${X.clauseStr([1, 2, 3, 4, 5])} → ${t3.F.map(X.clauseStr).join(' ∧ ')}</div>`]
        ],
        result: '<p>Propagation did most of the work: DPLL made 5 guesses and hit 2 conflicts, where brute force checks up to 16 assignments.</p>',
        interpret: 'Unit propagation turns one decision into several forced values, so conflicts appear high in the tree.',
        tryit: ['How many clauses does a 7-literal clause become?', '<div class="calc">k − 2 = <span class="hl">5</span></div>'],
        verify: { sat: d.sat, asg: [1, 2, 3, 4].map(i => d.asg[i]), decisions: d.decisions, conflicts: d.conflicts, nodes: d.nodes, count: b.count, unsat: u.sat, unsatConf: u.conflicts, t3: t3.F, t3n: t3.n }
      };
    },
    H: {
      tables: [
        { title: 'k-SAT', head: ['Problem', 'Complexity', 'Method'], rows: [['1-SAT', 'P', 'Check for x and ¬x'], ['2-SAT', 'P (linear)', 'Implication graph SCCs'], ['3-SAT', 'NP-complete', 'DPLL / CDCL'], ['Horn-SAT', 'P', 'Unit propagation'], ['MAX-SAT', 'NP-hard', 'Branch and bound']] },
        { title: 'DPLL vs CDCL', head: ['Feature', 'DPLL', 'CDCL'], rows: [['Propagation', 'Unit', 'Unit (watched literals)'], ['On conflict', 'Chronological backtrack', 'Learn clause, backjump'], ['Branching', 'Fixed order', 'VSIDS activity'], ['Restarts', 'No', 'Yes']] },
        { title: 'Random 3-SAT, n = 10 (20 formulas each)', head: ['m', 'm/n', 'P(sat)'], rows: [['20', '2.0', '1.00'], ['40', '4.0', '0.90'], ['43', '4.3', '≈ 0.65'], ['50', '5.0', '≈ 0.30'], ['70', '7.0', '≈ 0.05']] }
      ],
      choose: { options: ['Brute force', 'DPLL / CDCL solver', '2-SAT algorithm'], questions: [['n ≤ 20, need all solutions', [3, 1, 0], [1, 0, 0], 'Enumerate.'], ['Industrial CNF, 10⁵ variables', [0, 3, 0], [0, 1, 0], 'Solver.'], ['Every clause has two literals', [0, 1, 3], [0, 0, 1], 'Linear time.']] }
    },
    I: {
      adv: [['Universal encoding', 'Many problems compile to CNF.'], ['Mature solvers', 'Huge instances in practice.'], ['Complete', 'Proves UNSAT too.'], ['Explainable UNSAT', 'Unsat cores.']],
      dis: [['Worst case exponential', 'NP-complete.'], ['Encoding matters', 'Bad encodings are slow.'], ['Heuristic sensitivity', 'Variable order.']],
      lim: [['No polynomial guarantee', 'Unless P = NP.'], ['Arithmetic is awkward', 'Use SMT.'], ['Proof size', 'UNSAT proofs can be huge.']],
      apps: [['Hardware verification', ''], ['Planning', ''], ['Dependency resolution', ''], ['Cryptanalysis', '']]
    },
    J: {
      defs: [['SAT', `Is a ${kw('CNF formula')} ${kw('satisfiable')}?`], ['Unit propagation', `A clause with ${kw('one free literal')} forces it.`], ['Cook–Levin', `${kw('SAT is NP-complete')}.`]],
      two: [['Why is SAT in NP?', '<p>Check an assignment clause by clause.</p>'], ['Convert (a ∨ b ∨ c ∨ d) to 3-CNF.', '<p>(a ∨ b ∨ y)(¬y ∨ c ∨ d).</p>'], ['Why is 2-SAT easier?', '<p>Clauses are implications; SCCs decide it in linear time.</p>']],
      five: [['Run DPLL on the worked formula, showing propagation and backtracking.', '<p>Trace in G.</p>'], ['Outline the proof of the Cook–Levin theorem.', '<p>Tableau variables and clauses.</p>']],
      ten: [['Explain SAT, its NP-completeness, the reduction to 3-SAT, the DPLL algorithm and the phase transition.', '<p>Full answer.</p>']],
      numerical: [['Assignments for 30 variables?', '<div class="calc"><span class="hl">2³⁰ ≈ 1.07 × 10⁹</span></div>'], ['Clauses from a 6-literal clause?', '<div class="calc"><span class="hl">4</span></div>'], ['Clauses at the threshold for n = 100?', '<div class="calc"><span class="hl">≈ 427</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 3.</li><li>Algorithm trace: 4.</li><li>Complexity: 3.</li></ul>',
      keywords: ['SAT', 'CNF', 'clause', 'literal', '3-SAT', '2-SAT', 'Cook–Levin', 'tableau', 'DPLL', 'unit propagation', 'pure literal', 'backtracking', 'CDCL', 'clause learning', 'phase transition']
    },
    K: [
      { t: 'mcq', q: 'Which rule sets x2 = true when x1 = true and a clause (¬x1 ∨ x2) exists?', o: ['Unit propagation', 'Pure literal elimination', 'Branching', 'Resolution of the whole formula'], a: 0, why: 'Only x2 is left free.', no: [null, 'Not about signs.', 'Forced, not guessed.', 'No.'] },
      { t: 'tf', q: 'True or false: 2-SAT is NP-complete.', a: false, why: 'Linear time via implication graphs.' },
      { t: 'tf', q: 'True or false: DPLL can prove a formula unsatisfiable.', a: true, why: 'By exhausting the tree.' },
      { t: 'fill', q: 'The theorem that SAT is NP-complete is the ____–Levin theorem.', a: ['cook'], why: 'Cook 1971.' },
      { t: 'num', q: 'How many 3-literal clauses replace one 7-literal clause?', a: 5, tol: 0, why: 'k − 2.' },
      { t: 'num', q: 'Approximate clause-to-variable ratio of the random 3-SAT threshold (2 d.p.)?', a: 4.27, tol: 0.05, why: '≈ 4.27.' },
      { t: 'mcq', q: 'A literal is pure if…', o: ['its variable appears with only one sign', 'it is in a unit clause', 'it is positive', 'it appears once'], a: 0, why: 'One polarity.', no: [null, 'That is a unit.', 'No.', 'No.'] },
      { t: 'match', q: 'Match the DPLL event to its meaning.', o: [['Decide', 'Guess a value'], ['Unit propagation', 'Forced value'], ['Conflict', 'Clause all false'], ['Backtrack', 'Undo last guess']], why: 'DPLL loop.' },
      { t: 'scn', q: 'A solver keeps failing in different branches for the same reason. What CDCL feature fixes this?', o: ['Clause learning', 'Pure literals', 'More restarts only', 'Brute force'], a: 0, why: 'Learned clauses prune repeats.', no: [null, 'No.', 'Helps, not the fix.', 'No.'] },
      { t: 'order', q: 'Order one DPLL iteration.', o: ['Unit-propagate', 'Check for an empty clause', 'Check whether all clauses are satisfied', 'Decide a variable', 'Recurse, backtracking on conflict'], why: 'Loop.' }
    ],
    L: { scenario: 'Explain SAT and how DPLL solves it.', model: '<p>“SAT asks whether a CNF formula has a satisfying assignment. It is in NP because an assignment is checked clause by clause, and Cook–Levin showed it is NP-hard by encoding any NP verifier’s computation tableau as clauses, so it was the first NP-complete problem; splitting long clauses with fresh variables gives 3-SAT. Brute force tries 2ⁿ assignments. <b>DPLL</b> repeatedly applies <b>unit propagation</b> (a clause with one free literal forces it) and <b>pure literals</b>, then <b>decides</b> a variable and recurses; an empty clause is a <b>conflict</b> that triggers backtracking. On our example it decided x1, propagated to a conflict, backtracked, and found x = (F, F, T, F) after 2 conflicts. CDCL adds clause learning and backjumping. Random 3-SAT is hardest near 4.27 clauses per variable.”</p>', checklist: ['CNF', 'In NP', 'Cook–Levin', '3-SAT', 'Unit propagation', 'Decide/backtrack', 'Example', 'CDCL', 'Threshold'] },
    M: {
      myths: [['SAT is unsolvable in practice.', 'Industrial instances solve routinely.', ''], ['DPLL can only find solutions, not prove none.', 'Exhausting the tree proves UNSAT.', ''], ['All k-SAT is hard.', '2-SAT and Horn-SAT are in P.', ''], ['Converting to 3-CNF changes the answer.', 'Satisfiability is preserved.', ''], ['Random formulas are always hard.', 'Only near the threshold.', '']],
      sheet: { def: 'SAT: satisfiable CNF? First NP-complete problem.', flow: 'propagate → conflict? backtrack : all sat? SAT : decide', points: ['Certificate = assignment.', 'Cook–Levin: tableau → CNF.', 'k-clause → k − 2 3-clauses.', 'Unit propagation forces literals.', 'Conflict → backtrack.', 'Threshold m/n ≈ 4.27.'], keywords: ['CNF', 'DPLL', 'unit propagation', 'Cook–Levin'], formula: '(ℓ₁∨ℓ₂∨ℓ₃∨ℓ₄) → (ℓ₁∨ℓ₂∨y)(¬y∨ℓ₃∨ℓ₄)' }
    }
  });
})();
