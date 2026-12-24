/* VisualCS content — binary decision diagrams: representing Boolean functions (truth tables, Karnaugh maps, SOP covers vs decision graphs), Shannon expansion, ordered and reduced BDDs (ROBDDs) and their canonicity, the two reduction rules, the unique table and ITE/apply, satisfiability counting and equivalence checking, and the dramatic effect of variable ordering (sections A–M). Simulation: js/viz/binary-decision-diagrams.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** A BDD manager: nodes 0 and 1 are terminals; others { v (level), lo, hi }. */
  function manager(vars) {
    const M = { vars, nodes: [{ v: vars.length, t: 0 }, { v: vars.length, t: 1 }], uniq: new Map(), memo: new Map(), mkCalls: 0, redundant: 0, shared: 0 };
    M.mk = (v, lo, hi) => { M.mkCalls++; if (lo === hi) { M.redundant++; return lo; } const key = v + ',' + lo + ',' + hi; if (M.uniq.has(key)) { M.shared++; return M.uniq.get(key); } M.nodes.push({ v, lo, hi }); const id = M.nodes.length - 1; M.uniq.set(key, id); return id; };
    /** Build from a Boolean function f(assign) by Shannon expansion f = x̄·f|x=0 + x·f|x=1, top variable first. */
    M.build = f => { const asg = {}; const go = i => { if (i === vars.length) return f(asg) ? 1 : 0; asg[vars[i]] = 0; const lo = go(i + 1); asg[vars[i]] = 1; const hi = go(i + 1); return M.mk(i, lo, hi); }; return go(0); };
    M.v = u => M.nodes[u].v;
    /** apply(op, u1, u2) with memoisation (Bryant). */
    M.apply = (op, u1, u2) => { const memo = new Map(); const go = (a, b) => { const key = a + ',' + b; if (memo.has(key)) return memo.get(key); let r; if (a < 2 && b < 2) r = op(a, b) ? 1 : 0; else { const va = M.v(a), vb = M.v(b), v = Math.min(va, vb); const [a0, a1] = va === v ? [M.nodes[a].lo, M.nodes[a].hi] : [a, a]; const [b0, b1] = vb === v ? [M.nodes[b].lo, M.nodes[b].hi] : [b, b]; r = M.mk(v, go(a0, b0), go(a1, b1)); } memo.set(key, r); return r; }; return go(u1, u2); };
    M.reach = u => { const s = new Set(); const go = x => { if (s.has(x)) return; s.add(x); if (x > 1) { go(M.nodes[x].lo); go(M.nodes[x].hi); } }; go(u); return s; };
    M.size = u => M.reach(u).size;
    M.satcount = u => { const memo = new Map(); const n = vars.length; const go = x => { if (x < 2) return x; if (memo.has(x)) return memo.get(x); const N = M.nodes[x], lo = N.lo, hi = N.hi; const r = go(lo) * 2 ** (M.v(lo) - N.v - 1) + go(hi) * 2 ** (M.v(hi) - N.v - 1); memo.set(x, r); return r; }; return go(u) * 2 ** (M.v(u) - 0); };
    M.eval = (u, asg) => { let x = u; while (x > 1) { const N = M.nodes[x]; x = asg[vars[N.v]] ? N.hi : N.lo; } return x; };
    M.anySat = u => { if (u === 0) return null; const asg = {}; let x = u; while (x > 1) { const N = M.nodes[x]; if (N.lo !== 0) { asg[vars[N.v]] = 0; x = N.lo; } else { asg[vars[N.v]] = 1; x = N.hi; } } return asg; };
    return M;
  }
  /** Size of the full (unreduced) decision tree on n variables, counting terminals as leaves. */
  const treeSize = n => 2 ** (n + 1) - 1;
  /** f = a1·b1 + … + an·bn under the interleaved or separated order. */
  function pairs(n, interleaved) { const vars = []; if (interleaved) for (let i = 1; i <= n; i++) vars.push('a' + i, 'b' + i); else { for (let i = 1; i <= n; i++) vars.push('a' + i); for (let i = 1; i <= n; i++) vars.push('b' + i); } const M = manager(vars); const root = M.build(s => { for (let i = 1; i <= n; i++) if (s['a' + i] && s['b' + i]) return 1; return 0; }); return { M, root, size: M.size(root) }; }
  /** The running example: f(x, y, z) = z·(x + y) — truth table 0 0 0 1 0 1 0 1. */
  const F1 = s => (s.z && (s.x || s.y)) ? 1 : 0;
  VCS.bdd = { manager, treeSize, pairs, F1 };

  VCS.defineTopic('binary-decision-diagrams', {
    tagline: 'A <b>binary decision diagram</b> represents a Boolean function as a DAG of if-then-else tests. Fix the <b>variable order</b> and apply two <b>reduction rules</b> and the result is <b>canonical</b>: equal functions give the same graph — but the order can change the size from linear to exponential.',
    A: {
      what: 'How can we represent logic (Boolean) functions so that a computer can manipulate them? Traditional methods are the truth table (2^n rows, always exponential), the Karnaugh map (only for a few variables), and two-level forms — sum-of-products (SOP) or product-of-sums (POS), also called cube sets, PLA forms or covers. Two-level forms are not unique: the same function has several SOP expressions, so checking whether two expressions are equal is hard, and some functions (parity, for example) need exponentially many cubes. Binary decision diagrams, introduced by Lee and Akers and made practical by Randal Bryant’s 1986 paper “Graph-based algorithms for Boolean function manipulation”, solve this. Start from Shannon expansion: f = x̄·f|x=0 + x·f|x=1, where f|x=0 and f|x=1 are the cofactors. Applying it to every variable in turn gives a binary decision tree: each internal node tests a variable and has a low (0) edge and a high (1) edge, and the 2^n leaves are the terminals 0 and 1 — the truth table drawn as a tree. A BDD is a rooted DAG of such nodes. It is ordered (an OBDD) if variables appear in the same order on every root-to-terminal path. It is reduced (an ROBDD) if two rules have been applied until neither applies. Rule 1, merge isomorphic subgraphs: two nodes with the same variable, the same low child and the same high child are one node (and only one copy of each terminal is kept). Rule 2, eliminate redundant tests: a node whose low and high children are the same is removed and its parent points straight to that child. Bryant’s key theorem: for a fixed variable order, every Boolean function has exactly one ROBDD — the representation is canonical. So two functions are equal exactly when their ROBDDs are the same graph (with shared nodes, the same pointer: constant-time equivalence), a function is a tautology when its ROBDD is the terminal 1, and it is satisfiable when it is not the terminal 0. Implementations never build the tree. A unique table (hash table keyed by (variable, low, high)) makes every node unique, and the function mk(v, lo, hi) returns lo if lo = hi (rule 2), returns an existing node if one matches (rule 1), and otherwise creates a node. Operations are built from apply(op, f, g) — or the more general if-then-else ITE(f, g, h) — which recurses on the top variable of f and g, combining cofactors and memoising pairs it has already seen; it runs in O(|f|·|g|) time. Restriction (setting a variable), existential quantification, composition, counting satisfying assignments (satcount, linear in the BDD size), and finding one satisfying assignment (follow any path to 1) are all efficient. The main issue is variable ordering. The size of an ROBDD can depend dramatically on the order: f = a1b1 + a2b2 + … + anbn has 2n + 2 nodes with the interleaved order a1 < b1 < a2 < b2 < …, but 2^(n+1) nodes with a1 < … < an < b1 < … < bn, because the diagram must remember every a value before seeing any b. Finding the optimal order is NP-hard, so tools use heuristics: put related variables close together, use the circuit’s structure, and dynamic reordering such as Rudell’s sifting. Some functions are exponential under every order — the middle output bits of an integer multiplier. Extensions include shared multi-rooted BDDs for multiple-output functions, complement edges, zero-suppressed BDDs (ZDDs, Minato) for sparse sets and combinatorics, and multi-terminal BDDs (ADDs) for functions with numeric values. BDDs drove the success of formal hardware verification, symbolic model checking (representing huge state sets symbolically), logic synthesis and configuration problems.',
      why: 'Canonicity turns equivalence checking into pointer comparison, which made symbolic verification of chips with astronomically many states possible.',
      problem: 'Represent and manipulate Boolean functions compactly and canonically, so that equality, satisfiability and Boolean operations are efficient.',
      where: 'Hardware equivalence checking, symbolic model checking (SMV, NuSMV), logic synthesis, FPGA mapping, product configurators, probabilistic model checking (MTBDDs).',
      happens: 'Fix a variable order → Shannon-expand → mk() merges equal nodes and skips redundant tests → canonical ROBDD → apply/ITE combine functions.',
      model: '<b>A flowchart of yes/no questions with shared branches:</b> ask the questions in a fixed order, skip a question whose answer doesn’t matter, and merge any branches that ask the same remaining questions with the same results.',
      outcomes: ['Compare truth tables, SOP covers and BDDs.', 'Apply Shannon expansion.', 'Reduce an OBDD with the two rules.', 'Explain canonicity and its uses.', 'Show how variable order changes BDD size.']
    },
    B: {
      title: 'Two circuits, one pointer',
      story: 'An engineer optimises an adder circuit and must prove it still computes the same function on every one of its 2^64 inputs. Simulation is hopeless. Instead, a verification tool builds the ROBDD of each circuit’s output with the same variable order. Because ROBDDs are canonical and nodes are shared in one unique table, the two outputs are equal exactly when they are the same node — one pointer comparison. With a careless order (all a-bits before all b-bits) the BDD for the carry would have been exponential; interleaving a and b keeps it linear.',
      life: [['🗺️', 'Flowchart of questions', 'If-then-else.'], ['🌳', 'Decision tree', 'Before reduction.'], ['🔗', 'Shared branches', 'Merge rule.'], ['⏭️', 'Skipping pointless questions', 'Redundant tests.'], ['📋', 'Question order matters', 'Variable ordering.']],
      tech: [['Equivalence checking', 'Chip design', ''], ['Symbolic model checking', 'SMV, NuSMV', ''], ['ZDDs', 'Sets and combinatorics', ''], ['CUDD, BuDDy', 'BDD libraries', '']],
      map: [['Question', 'Variable node', ''], ['Yes / no', 'High / low edge', ''], ['Answer', 'Terminal 0/1', ''], ['Same sub-flowchart', 'Shared node', '']],
      reality: 'BDDs blow up on some functions (multipliers), which is why SAT solvers took over many verification tasks; the two are now used side by side.'
    },
    C: {
      intro: 'Shannon expansion plus two reduction rules give a canonical form.',
      math: `<div class="formula">f = x̄·f|ₓ₌₀ + x·f|ₓ₌₁ &nbsp;·&nbsp; mk(v, lo, hi) = lo if lo = hi; existing node if (v, lo, hi) seen; else new</div>
        <div class="formula">apply: O(|f|·|g|) · a₁b₁ + … + aₙbₙ: 2n + 2 nodes (interleaved) vs 2ⁿ⁺¹ (separated)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From function to ROBDD', desc: 'Choose an order, expand, reduce through the unique table, then operate.',
        nodes: [['o', 10, 70, 170, 60, 'Variable order', 'x < y < z', 'amber'], ['s', 220, 70, 180, 60, 'Shannon expand', 'cofactors', 'blue'], ['r2', 440, 10, 190, 56, 'Rule 2', 'lo = hi → skip', 'purple'], ['r1', 440, 134, 190, 56, 'Rule 1', 'same triple → share', 'purple'], ['c', 680, 70, 180, 60, 'Canonical ROBDD', 'unique', 'green'], ['a', 900, 70, 180, 60, 'apply / ITE', 'equivalence, SAT', 'green']],
        edges: [['o', 's', ''], ['s', 'r2', ''], ['s', 'r1', ''], ['r2', 'c', ''], ['r1', 'c', ''], ['c', 'a', '']]
      },
      legend: [['blue', 'Expand'], ['purple', 'Reduce'], ['green', 'Canonical use']]
    },
    D: {
      intro: 'Reduce the decision tree of f = z(x + y) step by step, then compare the size of a₁b₁ + … + aₙbₙ under two variable orders.',
      whatif: 'Raise n by one: how much does each order’s BDD grow?',
      reality: 'Real BDD packages hold millions of nodes, with dynamic reordering running in the background.'
    },
    E: [
      ['Representations', 'Truth table, K-map, SOP.', 'Non-canonical or huge.', 'Several SOPs', 'Function', 'Forms', 'Shannon.'],
      ['Shannon expansion', 'f = x̄f₀ + xf₁.', 'Decision tree.', 'Cofactors', 'f', 'Tree', 'Reduce.'],
      ['Redundant tests', 'lo = hi → remove.', 'Rule 2.', 'Skip', 'Tree', 'Smaller', 'Merge.'],
      ['Merge isomorphic', 'Same (v, lo, hi).', 'Rule 1.', 'Unique table', 'Nodes', 'ROBDD', 'Canonical.'],
      ['Operations', 'apply, ITE, satcount.', 'Polynomial in size.', 'Memo', 'BDDs', 'BDD', 'Ordering.'],
      ['Variable order', 'Linear vs exponential.', 'NP-hard to optimise.', 'Sifting', 'Order', 'Size', 'Done.']
    ],
    F: [
      { term: 'Binary decision diagram', alias: ['binary decision diagram', 'bdd', 'bdds', 'decision diagram'], def: 'A rooted DAG of variable tests with terminals 0 and 1 representing a Boolean function.', purpose: 'Compact, manipulable form.', how: 'Low/high edges per node.', example: 'z(x + y).', related: 'ROBDD', deep: '<p>Lee 1959, Akers 1978, Bryant 1986.</p>' },
      { term: 'ROBDD', alias: ['robdd', 'reduced ordered bdd', 'obdd', 'ordered bdd'], def: 'An ordered BDD to which both reduction rules have been fully applied.', purpose: 'Canonical form.', how: 'Fixed order + reduce.', example: 'Equality by pointer.', related: 'Canonical', deep: '<p>Usually what “BDD” means.</p>' },
      { term: 'Shannon expansion', alias: ['shannon expansion', 'cofactor', 'cofactors', 'boole expansion'], def: 'f = x̄·f|x=0 + x·f|x=1.', purpose: 'Splits a function on one variable.', how: 'Recursive.', example: 'Root of the tree.', related: 'Decision tree', deep: '<p>Boole–Shannon.</p>' },
      { term: 'Reduction rules', alias: ['reduction rules', 'merge isomorphic', 'redundant test', 'eliminate redundant'], def: 'Merge nodes with identical (variable, low, high); remove nodes whose two children are equal.', purpose: 'Minimise and canonicalise.', how: 'mk() with a unique table.', example: 'z(x + y): 5 nodes.', related: 'Unique table', deep: '<p>Applied bottom-up.</p>' },
      { term: 'Canonical form', alias: ['canonical', 'canonicity', 'canonical form'], def: 'Each function has exactly one ROBDD for a given order.', purpose: 'Equivalence in O(1).', how: 'Bryant’s theorem.', example: 'Tautology = terminal 1.', related: 'Equivalence checking', deep: '<p>SOP is not canonical.</p>' },
      { term: 'Apply / ITE', alias: ['apply', 'ite', 'if-then-else', 'unique table'], def: 'Recursive combination of BDDs on the top variable with memoisation.', purpose: 'AND, OR, XOR of functions.', how: 'O(|f|·|g|).', example: 'f ∧ g.', related: 'Unique table', deep: '<p>Computed table caches results.</p>' },
      { term: 'Variable ordering', alias: ['variable ordering', 'variable order', 'sifting', 'dynamic reordering'], def: 'The fixed order of variables along paths, which determines BDD size.', purpose: 'Avoid blow-up.', how: 'Heuristics, sifting.', example: 'a₁b₁+…: 2n+2 vs 2ⁿ⁺¹.', related: 'NP-hard', deep: '<p>Multipliers are exponential for every order.</p>' }
    ],
    G: function () {
      const B = VCS.bdd, M = B.manager(['x', 'y', 'z']), f = M.build(B.F1), size = M.size(f);
      const g = M.build(s => (s.x && s.z) || (s.y && s.z)), same = f === g;
      const h = M.apply((a, b) => a && b, M.build(s => s.x || s.y), M.build(s => s.z)), same2 = h === f;
      const sc = M.satcount(f), sat = M.anySat(f);
      const rows = [2, 3, 4, 5].map(n => [n, B.pairs(n, true).size, B.pairs(n, false).size]);
      return {
        intro: 'Build f = z(x + y), check equivalences, and compare orders.',
        steps: [
          ['Decision tree', `<div class="calc">${B.treeSize(3)} nodes (7 tests + 8 leaves)</div>`],
          ['Reduce', `<div class="calc">mk calls ${M.mkCalls} · redundant tests removed ${M.redundant} · ROBDD size ${size} (incl. 2 terminals)</div>`],
          ['Canonical', `<div class="calc">xz + yz builds the same node: ${same} · (x + y) ∧ z via apply: ${same2}</div>`],
          ['Count / witness', `<div class="calc">satcount ${sc} of 8 · one solution ${JSON.stringify(sat)}</div>`],
          ['Ordering a₁b₁+…+aₙbₙ', `<div class="calc">${rows.map(r => `n=${r[0]}: ${r[1]} vs ${r[2]}`).join(' · ')}</div>`]
        ],
        result: `<p>z(x + y) needs ${size} nodes; the separated order grows as 2ⁿ⁺¹ while interleaving stays 2n + 2.</p>`,
        interpret: 'Canonicity makes equivalence a pointer test; ordering decides whether the BDD is usable at all.',
        tryit: ['How many nodes for n = 6 with the interleaved order?', '<div class="calc">2·6 + 2 = <span class="hl">14</span></div>'],
        verify: { size, same, same2, sc, sat, rows, mk: M.mkCalls, red: M.redundant }
      };
    },
    H: {
      tables: [
        { title: 'Representations of Boolean functions', head: ['Form', 'Size', 'Canonical?', 'Equivalence'], rows: [['Truth table', '2ⁿ always', 'Yes', 'Compare rows'], ['SOP / cube set', 'Can be exponential', 'No', 'Hard (co-NP)'], ['Decision tree', '2ⁿ⁺¹ − 1', 'Yes', 'Compare trees'], ['ROBDD', 'Often small; order-dependent', 'Yes (fixed order)', 'Pointer compare']] },
        { title: 'BDD operations', head: ['Operation', 'Cost'], rows: [['mk (unique table)', 'O(1) expected'], ['apply(op, f, g)', 'O(|f|·|g|)'], ['Equivalence', 'O(1) with sharing'], ['satcount', 'O(|f|)'], ['Restrict / quantify', 'Polynomial in size']] }
      ],
      choose: { options: ['ROBDD', 'SAT solver', 'Truth table'], questions: [['Check two 64-input adders are equivalent', [3, 2, 0], [1, 0, 0], 'Canonical, small with interleaving.'], ['Find one solution of a huge CNF formula', [1, 3, 0], [0, 1, 0], 'SAT.'], ['A 4-input function for a lookup ROM', [1, 0, 3], [0, 0, 1], 'Tiny.']] }
    },
    I: {
      adv: [['Canonical', 'Equivalence in O(1).'], ['Compact for many functions', 'Adders, comparators.'], ['Efficient operations', 'apply, quantify, count.'], ['Sharing', 'Multi-output functions.']],
      dis: [['Order-sensitive', 'Linear vs exponential.'], ['Some functions always blow up', 'Multipliers.'], ['Memory hungry', 'Unique and computed tables.']],
      lim: [['Optimal ordering NP-hard', 'Heuristics.'], ['Large intermediate BDDs', 'During apply.'], ['SAT often better', 'For single queries.']],
      apps: [['Equivalence checking', ''], ['Model checking', ''], ['Logic synthesis', ''], ['Configuration', '']]
    },
    J: {
      defs: [['BDD', `A rooted ${kw('DAG')} of variable tests with ${kw('terminals 0 and 1')} representing a Boolean function.`], ['ROBDD', `An ${kw('ordered')}, fully ${kw('reduced')} BDD — canonical for a fixed order.`], ['Shannon expansion', `${kw('f = x̄·f|x=0 + x·f|x=1')}.`]],
      two: [['The two reduction rules?', `<p>${kw('Merge isomorphic')} nodes; ${kw('remove redundant')} tests.</p>`], ['Why is canonicity useful?', '<p>Equivalence and tautology checks become trivial.</p>'], ['Why does order matter?', '<p>Size can be linear or exponential.</p>']],
      five: [['Build the ROBDD of z(x + y) with order x < y < z.', '<p>Tree, reductions, 5 nodes.</p>'], ['Explain apply.', '<p>Top-variable recursion, memo, mk.</p>']],
      ten: [['Discuss BDD representation, reduction, canonicity, operations and variable ordering.', '<p>Full treatment with example.</p>']],
      numerical: [['Decision tree nodes for 4 variables?', '<div class="calc">2⁵ − 1 = <span class="hl">31</span></div>'], ['a₁b₁+a₂b₂+a₃b₃, separated order: nodes?', '<div class="calc">2⁴ = <span class="hl">16</span></div>']],
      marks: '<ul class="mb-0"><li>Representations: 2.</li><li>Reduction and canonicity: 4.</li><li>Operations and ordering: 4.</li></ul>',
      keywords: ['BDD', 'ROBDD', 'OBDD', 'Shannon expansion', 'cofactor', 'decision tree', 'terminal', 'reduction rules', 'isomorphic', 'redundant test', 'unique table', 'canonical', 'apply', 'ITE', 'variable ordering', 'sifting', 'ZDD']
    },
    K: [
      { t: 'mcq', q: 'For a fixed variable order, the ROBDD of a function is…', o: ['Unique (canonical)', 'One of many', 'Always exponential', 'Always linear'], a: 0, why: 'Bryant.', no: [null, 'SOP.', 'No.', 'No.'] },
      { t: 'mcq', q: 'A node whose low and high edges lead to the same node…', o: ['Is removed (redundant test)', 'Is merged with its parent’s sibling', 'Becomes a terminal', 'Is kept'], a: 0, why: 'Rule 2.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: a function is a tautology exactly when its ROBDD is the terminal 1.', a: true, why: 'Canonicity.' },
      { t: 'num', q: 'How many nodes (including terminals) does the ROBDD of z(x + y) have with order x < y < z?', a: 5, tol: 0, why: 'x, y, z + two terminals.' },
      { t: 'num', q: 'ROBDD size of a₁b₁ + a₂b₂ + a₃b₃ with the interleaved order a₁ < b₁ < a₂ < …?', a: 8, tol: 0, why: '2n + 2.' },
      { t: 'order', q: 'Order mk(v, lo, hi).', o: ['If lo = hi, return lo', 'Look up (v, lo, hi) in the unique table', 'If found, return that node', 'Otherwise create and insert a node'], why: 'Rules 2 then 1.' },
      { t: 'match', q: 'Match the idea.', o: [['f = x̄f₀ + xf₁', 'Shannon expansion'], ['Same (v, lo, hi)', 'Merge rule'], ['O(|f|·|g|)', 'apply'], ['Rudell', 'Sifting']], why: 'Concepts.' },
      { t: 'fill', q: 'Finding the optimal BDD variable order is NP-____.', a: ['hard', 'complete'], why: 'Bollig & Wegener.' },
      { t: 'scn', q: 'A BDD for a 32-bit comparator explodes. The most likely fix?', o: ['Interleave the bits of the two operands in the order', 'Use a truth table', 'Remove the unique table', 'Add more terminals'], a: 0, why: 'Ordering.', no: [null, 'Worse.', 'Loses reduction.', 'No.'] },
      { t: 'mcq', q: 'Which form is NOT canonical?', o: ['Sum-of-products', 'Truth table', 'ROBDD with fixed order', 'Full decision tree with fixed order'], a: 0, why: 'Several SOPs.', no: [null, 'Canonical.', 'Canonical.', 'Canonical.'] }
    ],
    L: { scenario: 'Explain BDDs and why variable ordering matters.', model: '<p>“A <b>binary decision diagram</b> represents a Boolean function as a DAG of variable tests ending in terminals 0 and 1. <b>Shannon expansion</b> f = x̄f|x=0 + xf|x=1 gives a decision tree; fixing a <b>variable order</b> and applying two <b>reduction rules</b> — merge isomorphic nodes, remove tests whose children are equal — gives the <b>ROBDD</b>, which is <b>canonical</b>: equivalence is a pointer comparison, tautology means terminal 1. A <b>unique table</b> enforces the rules in mk(v, lo, hi), and <b>apply/ITE</b> combines BDDs in O(|f|·|g|). Size depends heavily on <b>order</b>: a₁b₁ + … + aₙbₙ takes 2n + 2 nodes interleaved but 2ⁿ⁺¹ separated; optimal ordering is NP-hard, so tools use heuristics such as sifting. BDDs power equivalence checking and symbolic model checking.”</p>', checklist: ['Representations', 'Shannon expansion', 'Decision tree', 'Ordering', 'Reduction rules', 'ROBDD', 'Canonical', 'Unique table', 'apply/ITE', 'satcount', 'Ordering example', 'NP-hard', 'Applications'] },
    M: {
      myths: [['BDDs are always small.', 'Order-dependent; some functions always blow up.', ''], ['Any BDD is canonical.', 'Only reduced and ordered.', ''], ['SOP is unique.', 'Many covers.', ''], ['BDDs store the truth table.', 'They share and skip.', ''], ['Order can be fixed later cheaply.', 'Reordering is expensive.', '']],
      sheet: { def: 'DAG representation of a Boolean function; ROBDD is canonical.', flow: 'order → Shannon expand → mk (skip / share) → ROBDD → apply', points: ['Two reduction rules.', 'Canonical for fixed order.', 'Equivalence = pointer.', 'apply O(|f||g|).', 'Order: linear vs exponential.'], keywords: ['BDD', 'ROBDD', 'canonical', 'ordering'], formula: 'f = x̄·f|x=0 + x·f|x=1' }
    }
  });
})();
