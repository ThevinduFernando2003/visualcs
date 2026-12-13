/* VisualCS content — Chomsky normal form and the CYK algorithm: START, DEL (ε-rules), UNIT, TERM and BIN steps on a real grammar, then the CYK dynamic-programming table with back-pointers and the recovered parse tree (sections A–M). Simulation: js/viz/cnf-cyk.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const GRAMMARS = {
    expr: { name: 'expressions', start: 'E', rules: [['E', ['E', '+', 'T']], ['E', ['T']], ['T', ['T', '*', 'F']], ['T', ['F']], ['F', ['(', 'E', ')']], ['F', ['a']]], sample: 'a+a*a', bad: 'a+*a' },
    ab: { name: 'aⁿbⁿ sequences', start: 'S', rules: [['S', ['a', 'S', 'b']], ['S', ['S', 'S']], ['S', []]], sample: 'aabbab', bad: 'abba' }
  };
  const TNAME = { '+': 'Tplus', '*': 'Ttimes', '(': 'Tlp', ')': 'Trp' };
  const tname = c => TNAME[c] || 'T' + c;
  const key = r => r[0] + '→' + r[1].join(' ');
  const uniq = rules => { const s = new Set(), out = []; rules.forEach(r => { const k = key(r); if (!s.has(k)) { s.add(k); out.push(r); } }); return out; };
  const show = (rules, start) => { const nts = [...new Set([start, ...rules.map(r => r[0])])]; return nts.filter(A => rules.some(r => r[0] === A)).map(A => `${A} → ${rules.filter(r => r[0] === A).map(r => r[1].join(' ') || 'ε').join(' | ')}`); };
  /** The five CNF steps; returns the grammar after each. */
  function toCNF(G) {
    const NT = new Set(G.rules.map(r => r[0])), steps = [];
    let start = G.start + '0', rules = [[start, [G.start]], ...G.rules.map(r => [r[0], r[1].slice()])]; NT.add(start);
    steps.push({ name: 'START', note: `new start ${start} → ${G.start} so the start symbol never appears on a right side`, rules: rules.map(r => [r[0], r[1].slice()]) });
    // DEL
    const nullable = new Set(); let ch = true; while (ch) { ch = false; rules.forEach(([A, rhs]) => { if (!nullable.has(A) && rhs.every(s => nullable.has(s))) { nullable.add(A); ch = true; } }); }
    let out = []; rules.forEach(([A, rhs]) => { const idx = rhs.map((s, k) => (nullable.has(s) ? k : -1)).filter(k => k >= 0); for (let m = 0; m < 1 << idx.length; m++) { const drop = new Set(idx.filter((_, b) => m & (1 << b))); const r2 = rhs.filter((_, k) => !drop.has(k)); if (r2.length || A === start) out.push([A, r2]); } });
    rules = uniq(out).filter(([A, rhs]) => !(rhs.length === 1 && rhs[0] === A));
    steps.push({ name: 'DEL', note: nullable.size ? `nullable: {${[...nullable].join(', ')}} — add copies without nullable symbols, drop ε-rules (except for ${start})` : 'no ε-rules', rules: rules.map(r => [r[0], r[1].slice()]) });
    // UNIT
    const isUnit = r => r[1].length === 1 && NT.has(r[1][0]);
    const closure = A => { const s = new Set([A]), q = [A]; while (q.length) { const x = q.shift(); rules.filter(r => r[0] === x && isUnit(r)).forEach(r => { if (!s.has(r[1][0])) { s.add(r[1][0]); q.push(r[1][0]); } }); } return s; };
    out = []; [...new Set(rules.map(r => r[0]))].forEach(A => closure(A).forEach(B => rules.filter(r => r[0] === B && !isUnit(r)).forEach(r => out.push([A, r[1].slice()]))));
    rules = uniq(out);
    // remove unreachable
    const reach = new Set([start]), q = [start]; while (q.length) { const x = q.shift(); rules.filter(r => r[0] === x).forEach(r => r[1].forEach(s => { if (NT.has(s) && !reach.has(s)) { reach.add(s); q.push(s); } })); }
    rules = rules.filter(r => reach.has(r[0]));
    steps.push({ name: 'UNIT', note: 'replace A → B by A → (every non-unit right side of B); drop unreachable symbols', rules: rules.map(r => [r[0], r[1].slice()]) });
    // TERM
    const added = new Set(); out = rules.map(([A, rhs]) => { if (rhs.length < 2) return [A, rhs]; return [A, rhs.map(s => { if (NT.has(s)) return s; const t = tname(s); added.add(s); return t; })]; });
    added.forEach(c => { out.push([tname(c), [c]]); NT.add(tname(c)); });
    rules = uniq(out);
    steps.push({ name: 'TERM', note: added.size ? `terminals inside long rules replaced: ${[...added].map(c => `${tname(c)} → ${c}`).join(', ')}` : 'nothing to do', rules: rules.map(r => [r[0], r[1].slice()]) });
    // BIN
    out = []; const cnt = {};
    rules.forEach(([A, rhs]) => { if (rhs.length <= 2) { out.push([A, rhs]); return; } let left = A; for (let k = 0; k < rhs.length - 2; k++) { cnt[A] = (cnt[A] || 0) + 1; const nw = A + '_' + cnt[A]; NT.add(nw); out.push([left, [rhs[k], nw]]); left = nw; } out.push([left, rhs.slice(-2)]); });
    rules = uniq(out);
    steps.push({ name: 'BIN', note: 'split right sides longer than 2 into chains of new variables', rules: rules.map(r => [r[0], r[1].slice()]) });
    return { start, rules, steps, NT };
  }
  /** CYK on a CNF grammar. T[l][i] = set of variables deriving w[i..i+l). Back-pointers for the parse tree. */
  function cyk(cnf, w) {
    const n = w.length, T = Array.from({ length: n + 1 }, () => Array.from({ length: n }, () => new Map())), fills = [];
    for (let i = 0; i < n; i++) cnf.rules.forEach(([A, rhs]) => { if (rhs.length === 1 && rhs[0] === w[i] && !T[1][i].has(A)) T[1][i].set(A, { t: w[i] }); }), fills.push({ l: 1, i, adds: [...T[1][i].keys()] });
    for (let l = 2; l <= n; l++) for (let i = 0; i + l <= n; i++) { const adds = [];
      for (let s = 1; s < l; s++) cnf.rules.forEach(([A, rhs]) => { if (rhs.length === 2 && T[s][i].has(rhs[0]) && T[l - s][i + s].has(rhs[1]) && !T[l][i].has(A)) { T[l][i].set(A, { s, B: rhs[0], C: rhs[1] }); adds.push(`${A}→${rhs[0]} ${rhs[1]} (split ${s})`); } });
      fills.push({ l, i, adds }); }
    const ok = n === 0 ? cnf.rules.some(r => r[0] === cnf.start && !r[1].length) : T[n][0].has(cnf.start);
    const build = (A, l, i) => { const b = T[l][i].get(A); return b.t != null ? { label: A, kids: [{ label: b.t, kids: [] }] } : { label: A, kids: [build(b.B, b.s, i), build(b.C, l - b.s, i + b.s)] }; };
    return { T, n, ok, fills, tree: ok && n ? build(cnf.start, n, 0) : null };
  }
  VCS.cnf = { GRAMMARS, toCNF, cyk, show };

  VCS.defineTopic('cnf-cyk', {
    tagline: 'Any context-free grammar can be rewritten so every rule is <b>A → B C</b> or <b>A → a</b>: <b>Chomsky normal form</b>. Watch the five conversion steps on an expression grammar, then fill the triangular <b>CYK</b> table — dynamic programming that decides membership for any CFG in O(n³) — and pull the parse tree out of its back-pointers.',
    A: {
      what: 'A context-free grammar is in Chomsky normal form (CNF) if every production has the form A → BC (two variables) or A → a (one terminal), with S → ε allowed only for the start symbol when ε is in the language. Every CFG can be converted: START adds a new start symbol S₀ → S; DEL removes ε-productions by computing the nullable variables and adding copies of rules with nullable occurrences omitted; UNIT removes unit rules A → B by giving A all non-unit right sides reachable through unit chains; TERM replaces terminals inside long rules by new variables Tₐ → a; BIN splits right sides longer than two into chains of new variables. The result generates the same language (except possibly ε). CNF makes derivations uniform — a string of length n ≥ 1 needs exactly 2n − 1 steps and parse trees are binary — which is what the Cocke–Younger–Kasami (CYK) algorithm exploits: for every substring w[i..i+l) it computes the set of variables that derive it, using the sets for all shorter substrings: A is in cell (l, i) if A → BC and B derives a prefix of length s and C derives the rest. Filling the triangular table takes O(n³ · |G|) time; w is in the language iff the start symbol is in the top cell, and back-pointers give a parse tree (several entries indicate ambiguity). Greibach normal form (A → aα) is the other classic normal form, useful for PDA constructions.',
      why: 'Normal forms simplify proofs (the CFL pumping lemma uses CNF trees) and algorithms. CYK is the textbook general parsing algorithm that works for every context-free grammar, including ambiguous ones, and the template for chart parsing in natural language processing.',
      problem: 'Decide whether a string is generated by an arbitrary CFG (and find a parse tree) without restricting the grammar to LL or LR forms.',
      where: 'Natural language parsing (probabilistic CYK), RNA secondary structure prediction, grammar-based compression, theoretical proofs, verifying CFG membership in tools.',
      happens: 'CFG → START → DEL → UNIT → TERM → BIN → CNF → CYK table bottom-up by substring length → check start symbol in top cell → back-pointers → parse tree.',
      model: '<b>Assembling a jigsaw by size:</b> first label every single piece (length 1), then every pair of neighbouring pieces that fit, then every run of three (made of a 1 + 2 or 2 + 1), and so on; the whole picture is valid if the full-length run gets the label “picture”. CNF guarantees every assembly is exactly two parts glued together.',
      outcomes: ['State the CNF rule forms.', 'Apply START, DEL, UNIT, TERM and BIN.', 'Compute nullable variables and unit closures.', 'Fill a CYK table and decide membership.', 'Recover a parse tree from back-pointers.', 'Explain CYK’s O(n³) complexity and ambiguity detection.']
    },
    B: {
      title: 'Parsing a + a * a with any grammar',
      story: 'The usual expression grammar E → E + T | T, T → T * F | F, F → ( E ) | a has unit rules and three-symbol right sides, so it is not in CNF. START adds E0 → E. There are no ε-rules. UNIT is the big step: E inherits T’s and F’s right sides and T inherits F’s, so E0, E, T and F all gain rules like → E + T, → T * F, → ( E ), → a. TERM turns +, *, ( and ) into Tplus, Ttimes, Tlp and Trp. BIN splits E → E Tplus T into E → E E_1, E_1 → Tplus T, and so on. Now CYK fills a 5 × 5 triangle for a + a * a: the bottom row labels each a with E0, E, T and F and each operator with its T-variable; longer substrings combine two shorter ones; the top cell contains E0, so the string is in the language, and following back-pointers gives a binary parse tree where * binds tighter than +. A second grammar for sequences of aⁿbⁿ blocks shows DEL in action (S is nullable).',
      life: [['🧩', 'Jigsaw built by run length', 'CYK table.'], ['🏗️', 'Standard-size bricks', 'Normal form.'], ['📦', 'Packing in pairs', 'Binary rules.'], ['🧬', 'RNA folding', 'CYK-style DP.'], ['🗣️', 'Parsing a sentence', 'Chart parsing.']],
      tech: [['CNF', 'A → BC | a', ''], ['Nullable', 'Derives ε', ''], ['Unit rule', 'A → B', ''], ['CYK cell', 'Variables deriving a substring', ''], ['Back-pointer', 'How a cell entry was made', '']],
      map: [['Single pieces', 'Length-1 row', ''], ['Two-part assembly', 'A → BC', ''], ['Whole picture', 'Top cell', ''], ['Assembly record', 'Back-pointers', '']],
      reality: 'Production compilers use LL/LR parsers for speed; CYK and Earley parsing appear where grammars are ambiguous or not under your control — natural language, bioinformatics and grammar debugging tools.'
    },
    C: {
      intro: 'Uniform rules enable dynamic programming.',
      math: `<div class="formula">CNF: A → BC | a (and S₀ → ε if needed) &nbsp;&nbsp; derivation of |w| = n takes 2n − 1 steps</div>
        <div class="formula" style="font-size:1rem">CYK: V(i, l) = { A : A → BC, B ∈ V(i, s), C ∈ V(i + s, l − s), 1 ≤ s < l } &nbsp;&nbsp; w ∈ L ⇔ S ∈ V(0, n) &nbsp;&nbsp; time O(n³ |G|)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'CFG → CNF → CYK', desc: 'Five rewriting steps put the grammar into Chomsky normal form; CYK then fills a triangular table of variable sets by substring length; the start symbol in the top cell means the string is in the language and back-pointers give the parse tree.',
        nodes: [['g', 10, 70, 120, 60, 'CFG', 'any grammar', 'slate'], ['s', 160, 70, 120, 60, 'START', 'S₀ → S', 'blue'], ['d', 300, 70, 120, 60, 'DEL', 'ε-rules', 'blue'], ['u', 440, 70, 120, 60, 'UNIT', 'A → B', 'blue'], ['t', 580, 70, 120, 60, 'TERM, BIN', 'two variables', 'purple'], ['c', 740, 70, 160, 60, 'CYK table', 'O(n³)', 'amber'], ['p', 940, 70, 140, 60, 'Parse tree', 'back-pointers', 'green']],
        edges: [['g', 's', ''], ['s', 'd', ''], ['d', 'u', ''], ['u', 't', ''], ['t', 'c', ''], ['c', 'p', '']]
      },
      legend: [['blue', 'Cleaning'], ['purple', 'Shaping'], ['amber', 'Dynamic programming'], ['green', 'Result']]
    },
    D: {
      intro: 'Choose a grammar and a string. Step through START, DEL, UNIT, TERM and BIN and watch the rules change, then fill the CYK table cell by cell (each new entry shows the rule and split that produced it), see whether the start symbol reaches the top cell, and draw the parse tree from the back-pointers.',
      whatif: 'Try a+*a: the table fills but the top cell lacks E0 — rejected. Try (a+a)*a: parentheses force the + to group first. With the aⁿbⁿ grammar try abab: several splits work, showing ambiguity.',
      reality: 'The conversion and the CYK table are computed by the algorithms described, on the grammar shown.'
    },
    E: [
      ['START', 'New start symbol.', 'Start never on a right side.', 'Augmentation', 'CFG', 'S₀ → S', 'DEL.'],
      ['DEL', 'Nullable variables; drop ε-rules.', 'No empty right sides.', 'Nullable set', 'Rules', 'ε-free grammar', 'UNIT.'],
      ['UNIT', 'Replace A → B chains.', 'Every rule does work.', 'Unit closure', 'Rules', 'Unit-free grammar', 'TERM/BIN.'],
      ['TERM and BIN', 'Terminal variables; binary chains.', 'A → BC | a form.', 'CNF', 'Rules', 'CNF grammar', 'CYK.'],
      ['CYK table', 'Fill by substring length.', 'Membership for any CFG.', 'Dynamic programming', 'String', 'Triangle of sets', 'Tree.'],
      ['Parse tree', 'Follow back-pointers.', 'Structure and ambiguity.', 'Back-pointers', 'Table', 'Binary tree', 'Use.']
    ],
    F: [
      { term: 'Chomsky normal form', alias: ['chomsky normal form', 'cnf', 'normal form', 'binary grammar'], def: 'Every rule is A → BC or A → a (plus S₀ → ε if needed).', purpose: 'Uniform derivations for algorithms and proofs.', how: 'START, DEL, UNIT, TERM, BIN.', example: 'E → E E_1, E_1 → Tplus T.', related: 'Greibach normal form', deep: '<p>A string of length n has a derivation of exactly 2n − 1 steps.</p>' },
      { term: 'Nullable variable', alias: ['nullable', 'epsilon production', 'ε-production', 'lambda production', 'del'], def: 'A variable that can derive ε.', purpose: 'Remove ε-rules safely.', how: 'Fixed point: A nullable if some rule A → α has all symbols nullable.', example: 'S in S → aSb | SS | ε.', related: 'DEL step', deep: '<p>Add every version of a rule with nullable symbols omitted.</p>' },
      { term: 'Unit production', alias: ['unit production', 'unit rule', 'chain rule', 'unit closure'], def: 'A rule A → B with a single variable on the right.', purpose: 'Removed in CNF.', how: 'A gets the non-unit right sides of every B reachable by unit chains.', example: 'E → T → F.', related: 'UNIT step', deep: '<p>Can blow up grammar size.</p>' },
      { term: 'CYK algorithm', alias: ['cyk', 'cocke younger kasami', 'cky', 'chart parsing', 'dynamic programming parsing'], def: 'Dynamic-programming membership test for CNF grammars.', purpose: 'Parse any CFG in O(n³).', how: 'Cells for substrings by increasing length; combine two shorter cells via A → BC.', example: 'a + a * a: E0 in the top cell.', related: 'Earley parser', deep: '<p>Probabilistic CYK finds the most likely parse.</p>' },
      { term: 'Back-pointers', alias: ['back pointer', 'parse forest', 'parse tree recovery', 'ambiguity detection'], def: 'Records of which rule and split produced each cell entry.', purpose: 'Recover parse trees.', how: 'From the start symbol in the top cell down.', example: '* grouped before +.', related: 'Ambiguity', deep: '<p>Multiple back-pointers for one entry ⇒ ambiguous parses.</p>' },
      { term: 'Greibach normal form', alias: ['greibach normal form', 'gnf'], def: 'Every rule is A → aα with α a string of variables.', purpose: 'Each step consumes one terminal (PDA without Λ-moves on input).', how: 'Remove left recursion, substitute.', example: 'A → aBC.', related: 'CNF', deep: '<p>Exists for every CFL without ε.</p>' }
    ],
    G: function () {
      const N = VCS.cnf, G = N.GRAMMARS.expr, C = N.toCNF(G), R = N.cyk(C, G.sample), cell = (l, i) => `{${[...R.T[l][i].keys()].join(', ') || '∅'}}`, B = N.toCNF(N.GRAMMARS.ab);
      const pre = tr => tr.kids.length ? `${tr.label}(${tr.kids.map(pre).join(' ')})` : tr.label;
      return {
        intro: `Grammar ${N.show(G.rules, G.start).join('; ')}; string ${G.sample}.`,
        steps: C.steps.map(s => [s.name, `<div class="calc">${s.note}\n${N.show(s.rules, C.start).join('\n')}</div>`]).concat([
          ['CYK bottom row', `<div class="calc">${G.sample.split('').map((c, i) => `${c}: ${cell(1, i)}`).join('   ')}</div>`],
          ['CYK top cell', `<div class="calc">V(0, ${R.n}) = ${cell(R.n, 0)} → ${R.ok ? 'contains ' + C.start + ': accepted' : 'rejected'}\nparse tree: ${R.tree ? pre(R.tree) : '—'}</div>`],
          ['DEL on S → aSb | SS | ε', `<div class="calc">${B.steps[1].note}\n${N.show(B.steps[1].rules, B.start).join('\n')}</div>`]
        ]),
        result: `<p>The CNF grammar has ${C.rules.length} rules; CYK fills ${R.n * (R.n + 1) / 2} cells for “${G.sample}” and finds ${C.start} in the top cell, so it is in the language.</p>`,
        interpret: 'CNF made every step binary, which is exactly what lets CYK combine two smaller solved substrings into a bigger one.',
        tryit: ['How many cells does CYK fill for a string of length 6?', '<div class="calc">6 + 5 + 4 + 3 + 2 + 1 = <span class="hl">21</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'CNF conversion steps', head: ['Step', 'Removes', 'How'], rows: [['START', 'Start symbol on right sides', 'S₀ → S'], ['DEL', 'ε-productions', 'Nullable set; add copies omitting nullable symbols'], ['UNIT', 'A → B', 'Copy non-unit right sides along unit chains'], ['TERM', 'Terminals in long rules', 'Tₐ → a'], ['BIN', 'Right sides longer than 2', 'Chains of new variables']] },
        { title: 'Parsing algorithms', head: ['Algorithm', 'Grammars', 'Time'], rows: [['LL(1) / recursive descent', 'LL(1) only', 'O(n)'], ['LR(1) / LALR', 'Deterministic CFLs', 'O(n)'], ['CYK', 'Any CFG (in CNF)', 'O(n³)'], ['Earley', 'Any CFG', 'O(n³), O(n) for many']] }
      ],
      choose: { options: ['CYK', 'LL(1) parser', 'Finite automaton'], questions: [['Parse sentences with a highly ambiguous natural-language grammar', [3, 0, 0], [1, 0, 0], 'Any CFG.'], ['Parse a programming language with an LL(1) grammar, fast', [0, 3, 0], [0, 1, 0], 'Linear time.'], ['Validate an email-like token pattern', [0, 0, 3], [0, 0, 1], 'Regular.']] }
    },
    I: {
      adv: [['Works for any CFG', 'Including ambiguous.'], ['Simple DP', 'Easy to implement.'], ['Detects ambiguity', 'Multiple back-pointers.'], ['Probabilistic extension', 'Best parse.']],
      dis: [['Cubic time', 'Slow for long inputs.'], ['CNF blow-up', 'Grammar grows.'], ['Trees in CNF shape', 'Need undoing for readability.']],
      lim: [['Needs CNF', 'Conversion first.'], ['Memory O(n²)', 'Table size.'], ['ε handled separately', 'Start rule only.']],
      apps: [['NLP chart parsing', ''], ['RNA structure', ''], ['Grammar testing', ''], ['Theory proofs', '']]
    },
    J: {
      defs: [['Chomsky normal form', `Every rule is ${kw('A → BC or A → a')}.`], ['Nullable variable', `A variable that ${kw('derives ε')}.`], ['CYK algorithm', `${kw('Dynamic programming')} over substrings deciding CFG membership in O(n³).`]],
      two: [['Order of CNF steps?', `<p>${kw('START, DEL, UNIT, TERM, BIN')}.</p>`], ['When is w accepted by CYK?', `<p>The start symbol is in the ${kw('top cell')} V(0, n).</p>`], ['Derivation length for |w| = n in CNF?', `<p>${kw('2n − 1')} steps.</p>`]],
      five: [['Convert S → aSb | SS | ε to CNF, showing each step.', '<p>S₀; nullable S; DEL copies; TERM; BIN.</p>'], ['Run CYK for a given CNF grammar and string; draw the table and parse tree.', '<p>Row by row with splits.</p>']],
      ten: [['Explain Chomsky normal form, convert a given grammar step by step, run CYK on two strings (one accepted, one rejected) and discuss complexity and ambiguity.', '<p>Full conversion and tables.</p>']],
      numerical: [['String length 7: number of CYK cells?', '<div class="calc">7·8/2 = <span class="hl">28</span></div>'], ['CNF derivation steps for |w| = 5?', '<div class="calc"><span class="hl">9</span></div>']],
      marks: '<ul class="mb-0"><li>Conversion: 5.</li><li>CYK table: 4.</li><li>Conclusion: 1.</li></ul>',
      keywords: ['CNF', 'START', 'nullable', 'DEL', 'unit rule', 'TERM', 'BIN', 'CYK', 'dynamic programming', 'back-pointer']
    },
    K: [
      { t: 'mcq', q: 'Which rule is allowed in Chomsky normal form?', o: ['A → aB', 'A → BCD', 'A → BC', 'A → B'], a: 2, why: 'Two variables.', no: ['Greibach.', 'Too long.', null, 'Unit rule.'] },
      { t: 'num', q: 'Cells in the CYK table for a string of length 5?', a: 15, tol: 0, why: '5·6/2.' },
      { t: 'tf', q: 'True or false: CYK works only for unambiguous grammars.', a: false, why: 'Any CNF grammar.' },
      { t: 'fill', q: 'A variable that can derive the empty string is called ____.', a: ['nullable'], why: 'Nullable.' },
      { t: 'num', q: 'In CNF, how many derivation steps generate a string of length 6?', a: 11, tol: 0, why: '2n − 1.' },
      { t: 'mcq', q: 'What is the time complexity of CYK for input length n?', o: ['O(n)', 'O(n²)', 'O(n³)', 'O(2ⁿ)'], a: 2, why: 'Three nested loops.', no: ['LL/LR.', 'No.', null, 'No.'] },
      { t: 'scn', q: 'After filling the CYK table the top cell is {A, B} but the start symbol is S. Then…', o: ['Accept', 'Reject', 'The grammar is ambiguous', 'Convert again'], a: 1, why: 'S must be in the top cell.', no: ['No.', null, 'Unrelated.', 'No.'] },
      { t: 'order', q: 'Order the CNF steps.', o: ['START', 'DEL', 'UNIT', 'TERM', 'BIN'], why: 'Standard order.' },
      { t: 'match', q: 'Match the step to what it removes.', o: [['DEL', 'ε-rules'], ['UNIT', 'A → B'], ['TERM', 'Terminals in long rules'], ['BIN', 'Long right sides']], why: 'Steps.' },
      { t: 'tf', q: 'True or false: in CYK, the entry for a substring of length l is built from pairs of shorter substrings.', a: true, why: 'Split points.' },
      { t: 'mcq', q: 'E → T, T → F, F → a: after UNIT elimination, E has…', o: ['No rules', 'E → a', 'E → T', 'E → F'], a: 1, why: 'Inherits non-unit rules.', no: ['No.', null, 'Removed.', 'Removed.'] }
    ],
    L: { scenario: 'Explain how a parser could handle any context-free grammar, even an ambiguous one.', model: '<p>“First convert the grammar to <b>Chomsky normal form</b> — every rule A → BC or A → a — using <b>START, DEL</b> (nullable variables), <b>UNIT</b>, <b>TERM</b> and <b>BIN</b>. Then run <b>CYK</b>: a triangular table where each cell holds the variables deriving one substring, filled by increasing length by combining two smaller cells with A → BC. If the start symbol is in the <b>top cell</b> the string is accepted, and <b>back-pointers</b> give a parse tree — multiple ones reveal ambiguity. It’s O(n³), so production compilers prefer LL/LR when the grammar allows.”</p>', checklist: ['CNF forms', 'Conversion steps', 'CYK table', 'Top cell', 'Back-pointers', 'Complexity'] },
    M: {
      myths: [['CNF changes the language.', 'Same language (ε handled at the start).', ''], ['CYK needs an unambiguous grammar.', 'Any CNF grammar.', ''], ['Unit rules are harmless for CYK.', 'They must be removed for CNF.', ''], ['Conversion order doesn’t matter.', 'DEL before UNIT, TERM before BIN.', ''], ['CYK is used in every compiler.', 'Compilers use linear-time LL/LR.', '']],
      sheet: { def: 'CNF: A → BC | a. CYK: O(n³) DP membership test.', flow: 'START → DEL → UNIT → TERM → BIN → CYK → tree', points: ['Nullable fixed point.', 'Unit closure.', 'Tₐ → a.', 'Binary chains.', 'S in top cell ⇒ accept.'], keywords: ['CNF', 'nullable', 'unit', 'CYK', 'back-pointer'], formula: 'V(i, l) ∋ A if A → BC, B ∈ V(i, s), C ∈ V(i + s, l − s)' }
    }
  });
})();
