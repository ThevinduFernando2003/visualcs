/* VisualCS content — LL(1) parsing: nullable, FIRST, FOLLOW, select sets, parse tables, left-recursion removal, left factoring and the table-driven predictive parser (sections A–M). Simulation: js/viz/ll1-parsing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const { isNT, grammar, ruleStr } = VCS.gram;
  const sortT = s => [...s].sort((a, b) => (a === '$') - (b === '$') || (a === 'ε') - (b === 'ε') || a.localeCompare(b));

  /** Nullable, FIRST and FOLLOW by fixpoint iteration, with a snapshot after each round. */
  function sets(g) {
    const nullable = new Set(), first = Object.fromEntries(g.nts.map(A => [A, new Set()])), follow = Object.fromEntries(g.nts.map(A => [A, new Set()]));
    const nullSeq = seq => seq.every(s => isNT(s) && nullable.has(s));
    let ch = true; while (ch) { ch = false; g.rules.forEach(([A, rhs]) => { if (!nullable.has(A) && nullSeq(rhs)) { nullable.add(A); ch = true; } }); }
    const firstSeq = seq => { const out = new Set(); for (const s of seq) { if (!isNT(s)) { out.add(s); return out; } first[s].forEach(t => out.add(t)); if (!nullable.has(s)) return out; } return out; };
    const fRounds = []; ch = true;
    while (ch) { ch = false; g.rules.forEach(([A, rhs]) => { firstSeq(rhs).forEach(t => { if (!first[A].has(t)) { first[A].add(t); ch = true; } }); }); fRounds.push(Object.fromEntries(g.nts.map(A => [A, sortT(first[A])]))); }
    follow[g.start].add('$'); const wRounds = [Object.fromEntries(g.nts.map(A => [A, sortT(follow[A])]))]; ch = true;
    while (ch) {
      ch = false;
      g.rules.forEach(([A, rhs]) => rhs.forEach((B, k) => {
        if (!isNT(B)) return; const beta = rhs.slice(k + 1);
        firstSeq(beta).forEach(t => { if (!follow[B].has(t)) { follow[B].add(t); ch = true; } });
        if (nullSeq(beta)) follow[A].forEach(t => { if (!follow[B].has(t)) { follow[B].add(t); ch = true; } });
      }));
      wRounds.push(Object.fromEntries(g.nts.map(A => [A, sortT(follow[A])])));
    }
    const select = g.rules.map(([A, rhs]) => { const s = firstSeq(rhs); if (nullSeq(rhs)) follow[A].forEach(t => s.add(t)); return sortT(s); });
    const table = Object.fromEntries(g.nts.map(A => [A, {}])), conflicts = [];
    g.rules.forEach(([A], k) => select[k].forEach(t => { (table[A][t] = table[A][t] || []).push(k); }));
    g.nts.forEach(A => Object.entries(table[A]).forEach(([t, ks]) => { if (ks.length > 1) conflicts.push({ A, t, rules: ks }); }));
    return { nullable: [...nullable], first: Object.fromEntries(g.nts.map(A => [A, sortT(first[A])])), follow: Object.fromEntries(g.nts.map(A => [A, sortT(follow[A])])), fRounds, wRounds, select, table, conflicts, ll1: conflicts.length === 0, firstSeq: seq => sortT(firstSeq(seq)) };
  }
  /** Remove immediate left recursion: A → Aα | β  ⇒  A → βA', A' → αA' | ε. */
  function removeLeftRecursion(g) {
    const out = [], log = [];
    g.nts.forEach(A => {
      const alts = g.rules.filter(r => r[0] === A).map(r => r[1]), rec = alts.filter(a => a[0] === A), non = alts.filter(a => a[0] !== A);
      if (!rec.length) { alts.forEach(a => out.push([A, a])); return; }
      const A2 = A + "'"; non.forEach(b => out.push([A, [...b, A2]])); rec.forEach(a => out.push([A2, [...a.slice(1), A2]])); out.push([A2, []]);
      log.push(`${A}: ${rec.map(a => A + ' ' + a.slice(1).join(' ')).join(' | ')} is left recursive → ${A} → ${non.map(b => [...b, A2].join(' ')).join(' | ')}; ${A2} → ${rec.map(a => [...a.slice(1), A2].join(' ')).join(' | ')} | ε`);
    });
    return { g: rebuild(out, g.start), log };
  }
  /** Left-factor alternatives sharing a first symbol (one level, longest common prefix). */
  function leftFactor(g) {
    const out = [], log = [];
    g.nts.forEach(A => {
      const alts = g.rules.filter(r => r[0] === A).map(r => r[1]), groups = {};
      alts.forEach(a => { const k = a[0] || 'ε'; (groups[k] = groups[k] || []).push(a); });
      Object.values(groups).forEach(gr => {
        if (gr.length < 2 || !gr[0].length) { gr.forEach(a => out.push([A, a])); return; }
        let p = 0; while (gr.every(a => a.length > p && a[p] === gr[0][p])) p++;
        const A2 = A + "'", pre = gr[0].slice(0, p); out.push([A, [...pre, A2]]); gr.map(a => a.slice(p)).sort((x, y) => (x.length === 0) - (y.length === 0)).forEach(sfx => out.push([A2, sfx]));
        log.push(`${A}: common prefix “${pre.join(' ')}” → ${A} → ${pre.join(' ')} ${A2}; ${A2} → ${gr.map(a => a.slice(p)).sort((x, y) => (x.length === 0) - (y.length === 0)).map(x => x.join(' ') || 'ε').join(' | ')}`);
      });
    });
    return { g: rebuild(out, g.start), log };
  }
  function rebuild(rules, start) { const nts = []; rules.forEach(r => { if (!nts.includes(r[0])) nts.push(r[0]); }); const ord = []; nts.forEach(A => rules.filter(r => r[0] === A).forEach(r => ord.push(r))); return { rules: ord, start, nts, terms: [...new Set(ord.flatMap(r => r[1]).filter(s => !isNT(s)))] }; }
  /** Table-driven predictive parse with a trace and the parse tree it builds. */
  function parse(g, S, input) {
    const toks = [...input.match(/id|[a-z]+|[^\s]/g) || [], '$'], root = { label: g.start, kids: [] }, stack = [{ sym: '$' }, { sym: g.start, node: root }], trace = [];
    let ip = 0, ok = false;
    for (let guard = 0; guard < 400; guard++) {
      const top = stack[stack.length - 1], a = toks[ip], snap = { stack: stack.map(e => e.sym), rest: toks.slice(ip), node: top.node };
      if (top.sym === '$' && a === '$') { trace.push({ ...snap, action: 'accept' }); ok = true; break; }
      if (!isNT(top.sym)) { if (top.sym === a) { stack.pop(); ip++; trace.push({ ...snap, action: `match ${a}` }); continue; } trace.push({ ...snap, action: `error: expected ${top.sym}, saw ${a}` }); break; }
      const cell = S.table[top.sym][a]; if (!cell) { trace.push({ ...snap, action: `error: no entry M[${top.sym}, ${a}]` }); break; }
      const r = g.rules[cell[0]]; stack.pop();
      top.node.kids = r[1].length ? r[1].map(s => ({ label: s, kids: [] })) : [{ label: 'ε', kids: [] }];
      for (let k = r[1].length - 1; k >= 0; k--) stack.push({ sym: r[1][k], node: top.node.kids[k] });
      trace.push({ ...snap, action: `M[${top.sym}, ${a}] = ${ruleStr(r)}${cell.length > 1 ? '  (conflict: took first)' : ''}`, rule: cell[0], expanded: top.node });
    }
    return { toks, trace, ok, tree: root };
  }
  const PRESETS = {
    expr: { name: 'expressions (left recursive)', text: 'E -> E + T | T\nT -> T * F | F\nF -> ( E ) | id', input: 'id + id * id' },
    stmt: { name: 'if-then-else (common prefix)', text: 'S -> if C then S | if C then S else S | a\nC -> b', input: 'if b then if b then a else a' },
    nullable: { name: 'nullable symbols', text: 'S -> A B c\nA -> a A | ε\nB -> b | ε', input: 'a a c' }
  };
  /** Pipeline for a preset: original sets, fixes applied, final sets, parse. */
  function pipeline(key, input) {
    const P = PRESETS[key], g0 = grammar(P.text), S0 = sets(g0), lr = removeLeftRecursion(g0), lf = leftFactor(lr.g), g = lf.g, S = sets(g);
    return { P, g0, S0, lr, lf, g, S, run: parse(g, S, input == null ? P.input : input) };
  }
  VCS.ll1 = { sets, removeLeftRecursion, leftFactor, parse, PRESETS, pipeline, grammar, ruleStr };

  VCS.defineTopic('ll1-parsing', {
    tagline: 'Top-down parsing with one token of lookahead: compute <b>nullable</b>, <b>FIRST</b> and <b>FOLLOW</b> sets, turn them into <b>select sets</b> and an <b>LL(1) parse table</b>, repair grammars with <b>left-recursion removal</b> and <b>left factoring</b>, and watch a stack-driven <b>predictive parser</b> grow the parse tree.',
    A: {
      what: 'An LL(1) parser reads input Left to right, builds a Leftmost derivation, and decides each step by looking at 1 token. For a nonterminal A on top of the stack and lookahead t, it must know which production to use: the select set of A → α is FIRST(α) (the terminals α can start with) plus, if α can derive ε (nullable), FOLLOW(A) (the terminals that can come right after A). A grammar is LL(1) exactly when the select sets of each nonterminal’s productions are pairwise disjoint; then the parse table M[A, t] has at most one entry per cell. Left recursion (A → Aα) and common prefixes (A → αβ | αγ) always break LL(1); they are removed by rewriting A → βA′, A′ → αA′ | ε and by left factoring A → αA′, A′ → β | γ. The predictive parser keeps a stack initialised with $ S: if the top is a terminal it must match the input; if it is a nonterminal it is replaced by the right side of M[A, t].',
      why: 'LL(1) parsing is simple, fast, gives excellent error messages and is what hand-written recursive-descent parsers implement. FIRST/FOLLOW sets are also the vocabulary of every parser generator and appear in error recovery and grammar debugging.',
      problem: 'Choose the right production at each step with a single token of lookahead, without backtracking.',
      where: 'Hand-written parsers (Go, many JSON/config parsers), ANTLR (LL(*)), compilers for teaching languages, query languages, command interpreters.',
      happens: 'Compute nullable → FIRST → FOLLOW → select sets → check disjointness → (remove left recursion, left factor) → fill M[A, t] → parse with a stack.',
      model: '<b>A switchboard operator with one glance:</b> a call arrives for “Sales” (nonterminal) and the operator sees only the caller’s first word. The routing table must send each first word to exactly one desk. If two desks both accept callers starting with “Hello”, the operator is stuck — the grammar is not LL(1) — until the desks are reorganised so the first word decides.',
      outcomes: ['Compute nullable, FIRST and FOLLOW sets by fixpoint iteration.', 'Compute select sets and build the LL(1) table.', 'Decide whether a grammar is LL(1).', 'Remove left recursion and left-factor a grammar.', 'Trace the predictive parser’s stack and input.', 'Explain why the dangling else is not LL(1).']
    },
    B: {
      title: 'Teaching a parser to choose',
      story: 'The natural expression grammar E → E + T | T is left recursive: to expand E on seeing “id”, both alternatives start with id, so one token cannot decide — and a recursive procedure for E would call itself forever. Rewriting it as E → T E′, E′ → + T E′ | ε fixes both problems: E′ chooses “+ T E′” when the lookahead is + and ε when it is ) or $ (its FOLLOW set). After computing the sets, every table cell has one production and the parser handles “id + id * id” with no guessing. The if-then-else grammar is different: left factoring removes the common prefix, but the new S′ → else S | ε still collides on “else”, because an else could belong to either if. Parsers resolve it by convention — take else S, matching the nearest if.',
      life: [['☎️', 'Switchboard routing by first word', 'Select sets.'], ['🚦', 'Junction signs listing next towns', 'FIRST sets.'], ['🧳', 'What may follow a suitcase on a belt', 'FOLLOW sets.'], ['📋', 'Lookup table on the wall', 'Parse table.'], ['🪜', 'Stack of tasks to do', 'Parser stack.']],
      tech: [['FIRST(α)', 'Terminals α can start with', ''], ['FOLLOW(A)', 'Terminals right after A', ''], ['Select set', 'When to use a production', ''], ['M[A, t]', 'Parse table', ''], ['LL(1)', 'Disjoint select sets', '']],
      map: [['First word', 'Lookahead token', ''], ['Desk', 'Production', ''], ['Routing table', 'M[A, t]', ''], ['Clash', 'Conflict', '']],
      reality: 'Real languages are “mostly” LL(1); parsers patch the rest with extra lookahead, precedence rules or semantic checks. ANTLR uses adaptive LL(*) to look further ahead when needed.'
    },
    C: {
      intro: 'Sets, select, table.',
      math: `<div class="formula">Select(A → α) = FIRST(α) ∪ ( FOLLOW(A) if α ⇒* ε ) &nbsp;&nbsp; LL(1) ⇔ Select(A → α) ∩ Select(A → β) = ∅</div>
        <div class="formula" style="font-size:1rem">A → Aα | β &nbsp;⇒&nbsp; A → βA′, A′ → αA′ | ε &nbsp;&nbsp;&nbsp; A → αβ | αγ &nbsp;⇒&nbsp; A → αA′, A′ → β | γ</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Building an LL(1) parser', desc: 'Sets are computed by fixpoint iteration; select sets fill the parse table; conflicts send you back to rewrite the grammar; the predictive parser runs from the table with a stack.',
        nodes: [['g', 10, 70, 150, 60, 'Grammar', 'productions', 'slate'], ['fx', 190, 140, 200, 50, 'Fix grammar', 'left recursion, factoring', 'red'], ['s', 200, 40, 190, 60, 'Nullable, FIRST, FOLLOW', 'fixpoints', 'blue'], ['sel', 430, 40, 170, 60, 'Select sets', 'disjoint?', 'purple'], ['t', 640, 40, 170, 60, 'Table M[A, t]', 'one entry per cell', 'amber'], ['p', 850, 40, 230, 60, 'Predictive parser', 'stack + lookahead', 'green']],
        edges: [['g', 's', ''], ['s', 'sel', ''], ['sel', 't', ''], ['t', 'p', ''], ['sel', 'fx', 'conflict'], ['fx', 's', '']]
      },
      legend: [['blue', 'Sets'], ['amber', 'Table'], ['green', 'Parsing'], ['red', 'Repair']]
    },
    D: {
      intro: 'Choose a grammar. Watch FIRST and FOLLOW fill in round by round, see the select sets collide in the original grammar, apply left-recursion removal and left factoring, fill the LL(1) table cell by cell, and run the predictive parser with its stack, remaining input and growing parse tree.',
      whatif: 'The if-then-else grammar stays in conflict after factoring: the parser takes the first entry (else S), which attaches each else to the nearest if. Try the nullable grammar with input “c”: A and B both vanish via ε using their FOLLOW sets.',
      reality: 'All sets, tables, rewrites and traces are computed live by the same fixpoint algorithms a parser generator uses.'
    },
    E: [
      ['FIRST sets', 'Fixpoint: add FIRST of each right side.', 'What can start A?', 'FIRST', 'Grammar', 'FIRST(A)', 'FOLLOW.'],
      ['FOLLOW sets', 'Propagate FIRST of what follows; FOLLOW(A) into trailing B.', 'What can follow A?', 'FOLLOW', 'FIRST, nullable', 'FOLLOW(A)', 'Select.'],
      ['Select sets', 'FIRST(α) ∪ FOLLOW(A) if α nullable.', 'Is it LL(1)?', 'Disjointness', 'Sets', 'Conflicts', 'Fix.'],
      ['Fix the grammar', 'Remove left recursion; left factor.', 'Make it LL(1).', 'Grammar transformation', 'Conflicting grammar', 'Equivalent grammar', 'Table.'],
      ['Parse table', 'M[A, t] = production with t ∈ Select.', 'Decision procedure.', 'LL(1) table', 'Select sets', 'Table', 'Parse.'],
      ['Predictive parse', 'Match terminals; expand nonterminals by M.', 'Leftmost derivation.', 'Stack machine', 'Tokens', 'Parse tree', 'Recursive descent.']
    ],
    F: [
      { term: 'FIRST set', alias: ['first set', 'first', 'nullable', 'epsilon', 'ε production'], def: 'FIRST(α) = terminals that begin strings derived from α; nullable A ⇒* ε.', purpose: 'Predict which production applies.', how: 'Fixpoint over productions, skipping nullable prefixes.', example: 'FIRST(E) = {(, id}.', related: 'FOLLOW', deep: '<p>Some texts put ε in FIRST; here nullability is tracked separately.</p>' },
      { term: 'FOLLOW set', alias: ['follow set', 'follow', 'end marker', '$'], def: 'FOLLOW(A) = terminals that can appear immediately after A in some sentential form; $ follows the start symbol.', purpose: 'Decide when to use an ε-production.', how: 'FIRST(β) for A → αBβ; FOLLOW(A) if β nullable.', example: 'FOLLOW(E′) = {), $}.', related: 'Select sets', deep: '<p>FOLLOW is only needed for nullable right sides.</p>' },
      { term: 'Select set and LL(1)', alias: ['select set', 'predict set', 'll(1)', 'll1', 'll(1) grammar', 'disjoint', 'lookahead'], def: 'Select(A → α) = FIRST(α) ∪ FOLLOW(A) if α nullable; LL(1) ⇔ select sets of each A are disjoint.', purpose: 'Test and build the parser.', how: 'Compare per nonterminal.', example: 'E′ → + T E′ {+}; E′ → ε {), $}.', related: 'Parse table', deep: '<p>LL(k) uses k tokens; LL(1) covers most programming constructs.</p>' },
      { term: 'Parse table', alias: ['parse table', 'll(1) table', 'predictive parser', 'table driven parser', 'stack', 'conflict'], def: 'M[A, t] = the production to use for A with lookahead t; empty = syntax error; two entries = conflict.', purpose: 'Drive the parser.', how: 'Insert each production under its select set.', example: 'M[E, id] = E → T E′.', related: 'Recursive descent', deep: '<p>Size |N| × |T|; sparse in practice.</p>' },
      { term: 'Left recursion removal', alias: ['left recursion', 'eliminate left recursion', 'immediate left recursion', 'indirect left recursion'], def: 'A → Aα | β becomes A → βA′, A′ → αA′ | ε.', purpose: 'Top-down parsers loop on left recursion.', how: 'Introduce a tail nonterminal.', example: 'E → E + T | T ⇒ E → T E′, E′ → + T E′ | ε.', related: 'Associativity', deep: '<p>The rewrite changes tree shape; ASTs restore left associativity.</p>' },
      { term: 'Left factoring', alias: ['left factoring', 'common prefix', 'factor', 'dangling else'], def: 'A → αβ | αγ becomes A → αA′, A′ → β | γ.', purpose: 'Delay the choice until after the shared prefix.', how: 'Factor longest common prefix.', example: 'if-then vs if-then-else.', related: 'Dangling else', deep: '<p>The dangling else remains non-LL(1) after factoring; resolved by preferring else S.</p>' }
    ],
    G: function () {
      const L = VCS.ll1, R = L.pipeline('expr'), f = s => '{' + s.join(', ') + '}', St = L.pipeline('stmt');
      return {
        intro: 'Expression grammar E → E + T | T, T → T * F | F, F → ( E ) | id; input “id + id * id”.',
        steps: [
          ['Original select sets', `<div class="calc">${R.g0.rules.map((r, k) => `${L.ruleStr(r).padEnd(14)} ${f(R.S0.select[k])}`).join('\n')}\nconflicts: ${R.S0.conflicts.map(c => `M[${c.A}, ${c.t}]`).join(', ')} → not LL(1)</div>`],
          ['Remove left recursion', `<div class="calc">${R.lr.log.join('\n')}</div>`],
          ['FIRST and FOLLOW', `<div class="calc">${R.g.nts.map(A => `FIRST(${A}) = ${f(R.S.first[A])}   FOLLOW(${A}) = ${f(R.S.follow[A])}`).join('\n')}\nnullable: ${f(R.S.nullable)}</div>`],
          ['Select sets', `<div class="calc">${R.g.rules.map((r, k) => `${L.ruleStr(r).padEnd(14)} ${f(R.S.select[k])}`).join('\n')}\n→ <span class="hl">LL(1)</span>: no conflicts</div>`],
          ['Parse', `<div class="calc">${R.run.trace.length} steps, ${R.run.trace.filter(x => x.action.startsWith('match')).length} matches → ${R.run.ok ? 'accept' : 'error'}</div>`],
          ['Dangling else', `<div class="calc">${St.lf.log.join('\n')}\nconflicts after factoring: ${St.S.conflicts.map(c => `M[${c.A}, ${c.t}]`).join(', ')}</div>`]
        ],
        result: `<p>The original grammar has ${R.S0.conflicts.length} conflicting cells; after removing left recursion the table has one entry per cell and the parser accepts in ${R.run.trace.length} steps.</p>`,
        interpret: 'ε-productions are chosen through FOLLOW: E′ → ε is used when the lookahead is ) or $.',
        tryit: ['FIRST and FOLLOW for S → a S b | ε?', '<div class="calc">FIRST(S) = {a}, nullable; FOLLOW(S) = {b, $}; Select: {a} and {b, $} → <span class="hl">LL(1)</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'What breaks LL(1)', head: ['Problem', 'Example', 'Fix'], rows: [['Left recursion', 'E → E + T | T', 'E → T E′, E′ → + T E′ | ε'], ['Common prefix', 'S → if C then S | if C then S else S', 'Left factor'], ['Ambiguity', 'Dangling else', 'Disambiguating rule'], ['Nullable overlap', 'A → a | ε with a ∈ FOLLOW(A)', 'Rewrite / more lookahead']] },
        { title: 'LL vs LR', head: ['', 'LL(1)', 'LR(1)/LALR'], rows: [['Derivation', 'Leftmost', 'Rightmost (reversed)'], ['Builds tree', 'Top-down', 'Bottom-up'], ['Left recursion', 'Not allowed', 'Fine'], ['Hand-writable', 'Yes (recursive descent)', 'Rarely'], ['Grammar class', 'Smaller', 'Larger']] }
      ],
      choose: { options: ['Remove left recursion', 'Left factor', 'Accept a disambiguation rule'], questions: [['A → A x | y', [3, 0, 0], [1, 0, 0], 'Immediate left recursion.'], ['A → x y | x z', [0, 3, 0], [0, 1, 0], 'Common prefix.'], ['After factoring, S′ → else S | ε conflicts on else', [0, 0, 3], [0, 0, 1], 'Inherent ambiguity.']] }
    },
    I: {
      adv: [['Simple and fast', 'Linear time, no backtracking.'], ['Good error messages', 'Knows what it expected.'], ['Hand-writable', 'Recursive descent.'], ['Clear theory', 'Sets and tables.']],
      dis: [['Restricted grammars', 'No left recursion.'], ['Transformed grammars', 'Trees less natural.'], ['Single token', 'Some constructs need more.']],
      lim: [['Dangling else', 'Needs a rule.'], ['Ambiguous grammars', 'Never LL(k).'], ['Large tables', 'Many tokens.']],
      apps: [['Recursive-descent compilers', ''], ['ANTLR', ''], ['JSON/config parsers', ''], ['Query languages', '']]
    },
    J: {
      defs: [['FIRST(α)', `Terminals that can ${kw('begin')} α.`], ['FOLLOW(A)', `Terminals that can ${kw('follow')} A.`], ['LL(1)', `Select sets ${kw('pairwise disjoint')}.`]],
      two: [['Why is left recursion bad for LL?', `<p>Both alternatives share ${kw('FIRST')}; recursive descent ${kw('loops')}.</p>`], ['When is FOLLOW used?', `<p>For ${kw('nullable')} right sides.</p>`], ['What is in M[A, t]?', `<p>The production whose ${kw('select set')} contains t.</p>`]],
      five: [['Compute FIRST and FOLLOW for the transformed expression grammar.', '<p>See G.</p>'], ['Left-factor S → if C then S | if C then S else S and explain the remaining conflict.', '<p>S′ → else S | ε; else ∈ FOLLOW(S′).</p>']],
      ten: [['Show the expression grammar is not LL(1), transform it, build the LL(1) table and trace a parse of id + id * id.', '<p>Select sets, rewrite, table, stack trace.</p>']],
      numerical: [['How many cells (incl. $) in the LL(1) table for 5 nonterminals and 5 terminals?', '<div class="calc">5 × 6 = <span class="hl">30</span></div>'], ['Matches when parsing id + id * id?', '<div class="calc"><span class="hl">5</span> tokens</div>']],
      marks: '<ul class="mb-0"><li>FIRST/FOLLOW: 3.</li><li>Select & table: 3.</li><li>Transformations: 2.</li><li>Trace: 2.</li></ul>',
      keywords: ['LL(1)', 'FIRST', 'FOLLOW', 'nullable', 'select set', 'parse table', 'left recursion', 'left factoring', 'predictive', 'conflict']
    },
    K: [
      { t: 'mcq', q: 'Select(A → α) when α is nullable equals…', o: ['FIRST(α)', 'FOLLOW(A)', 'FIRST(α) ∪ FOLLOW(A)', 'FIRST(A) ∩ FOLLOW(A)'], a: 2, why: 'Definition.', no: ['Misses ε case.', 'Misses FIRST.', null, 'No.'] },
      { t: 'tf', q: 'True or false: a left-recursive grammar can be LL(1).', a: false, why: 'Alternatives share FIRST.' },
      { t: 'fill', q: 'FOLLOW of the start symbol always contains the end marker ____.', a: ['$', 'eof'], why: '$.' },
      { t: 'mcq', q: 'E → E + T | T becomes, after left-recursion removal…', o: ['E → + T E | T', 'E → T E′; E′ → + T E′ | ε', 'E → T + E', 'E → E′ T'], a: 1, why: 'Standard rewrite.', no: ['Not equivalent.', null, 'Changes associativity, no tail.', 'No.'] },
      { t: 'scn', q: 'Stack top is E′, lookahead is ), and Select(E′ → ε) = {), $}. The parser…', o: ['Reports an error', 'Pops E′ (uses E′ → ε)', 'Matches )', 'Pushes + T E′'], a: 1, why: 'ε via FOLLOW.', no: ['Valid.', null, 'Top is not a terminal.', 'Lookahead is not +.'] },
      { t: 'num', q: 'For S → a S b | ε, how many productions are in M[S, b]?', a: 1, tol: 0, why: 'S → ε (b ∈ FOLLOW(S)).' },
      { t: 'mcq', q: 'Which grammar problem does left factoring fix?', o: ['Left recursion', 'Common prefixes', 'Ambiguity', 'Unreachable symbols'], a: 1, why: 'Shared prefixes.', no: ['Other rewrite.', null, 'Not in general.', 'Reduction.'] },
      { t: 'order', q: 'Order building an LL(1) parser.', o: ['Compute nullable and FIRST', 'Compute FOLLOW', 'Compute select sets and check disjointness', 'Fill the parse table and parse'], why: 'Dependencies.' },
      { t: 'match', q: 'Match.', o: [['FIRST', 'What a string can start with'], ['FOLLOW', 'What can come after a nonterminal'], ['Conflict', 'Two productions in one cell'], ['$', 'End of input']], why: 'Vocabulary.' },
      { t: 'tf', q: 'True or false: the dangling-else grammar becomes LL(1) after left factoring.', a: false, why: 'else ∈ FOLLOW(S′).' },
      { t: 'num', q: 'For A → B c, B → b | ε: how many terminals are in FIRST(A)?', a: 2, tol: 0, why: '{b, c}.' }
    ],
    L: { scenario: 'Your hand-written parser for E → E + T | T loops forever. Explain and fix it, then show the parser is now deterministic.', model: '<p>“E → E + T is <b>left recursive</b>: procedure E calls E without consuming input. Rewrite as E → T E′, E′ → + T E′ | ε (same for T). Compute <b>FIRST</b> (FIRST(E) = {(, id}), <b>FOLLOW</b> (FOLLOW(E′) = {), $}) and <b>select sets</b>: E′ → + T E′ on {+}, E′ → ε on {), $} — disjoint, so the grammar is <b>LL(1)</b> and each <b>table cell</b> has one production. The predictive parser now matches or expands on each step with one <b>lookahead</b> token.”</p>', checklist: ['Left recursion identified', 'Rewrite with A′', 'FIRST/FOLLOW', 'Select sets disjoint', 'Table', 'Trace'] },
    M: {
      myths: [['FOLLOW is needed for every production.', 'Only nullable ones.', ''], ['Left factoring removes all conflicts.', 'Dangling else remains.', ''], ['LL(1) parsers backtrack.', 'They never need to.', ''], ['Removing left recursion changes the language.', 'Same language, different trees.', ''], ['ε belongs in FOLLOW sets.', 'Never; $ marks the end.', '']],
      sheet: { def: 'LL(1): one-token lookahead, leftmost derivation, disjoint select sets.', flow: 'nullable → FIRST → FOLLOW → select → table → parse', points: ['Select = FIRST(α) ∪ FOLLOW(A) if α ⇒* ε.', '$ ∈ FOLLOW(S).', 'A → Aα | β ⇒ A → βA′.', 'Left factor common prefixes.', 'Stack: match or expand.'], keywords: ['FIRST', 'FOLLOW', 'select', 'table', 'LL(1)'], formula: 'M[A, t] = A → α ⇔ t ∈ Select(A → α)' }
    }
  });
})();
