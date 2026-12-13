/* VisualCS content — recursive-descent parsing: one procedure per nonterminal, regular right-part grammars (loops instead of tail recursion), call stacks, production output and error detection (sections A–M). Simulation: js/viz/recursive-descent.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const lex = s => (s.match(/begin|end|id|:=|[+*();]/g) || []);
  /** Pseudo-code listing; line numbers are referenced by the instrumented parser below. */
  const CODE = [
    ['S', 'proc S:'], ['S', '  case next of'], ['S', '    begin: read(begin)'], ['S', '           repeat S() until next ∉ {begin, id}'], ['S', '           read(end)'], ['S', '    id:    read(id); read(:=); E(); read(;)'], ['S', '    else:  error'],
    ['E', 'proc E:'], ['E', '  T()'], ['E', '  while next = + do read(+); T() od'],
    ['T', 'proc T:'], ['T', '  P()'], ['T', '  if next = * then read(*); T() fi'],
    ['P', 'proc P:'], ['P', '  case next of'], ['P', '    (:  read((); E(); read())'], ['P', '    id: read(id)'], ['P', '    else: error']
  ];
  /** Instrumented recursive-descent parser for the regular right-part grammar. */
  function run(src) {
    const toks = [...lex(src), '$'], ev = [], stack = [], writes = [], root = { label: 'S', kids: [] }; let ip = 0, err = null, calls = 0;
    const next = () => toks[ip];
    const E_ = (line, kind, extra) => ev.push({ line, kind, ip, stack: stack.map(s => s.p), ...extra });
    class Stop extends Error {}
    function read(t, line) { if (next() !== t) { err = { at: ip, expected: t, saw: next(), line }; E_(line, 'error', { msg: `expected ${t}, saw ${next()}` }); throw new Stop(); } E_(line, 'read', { tok: t }); ip++; }
    function call(p, fn, node) { calls++; stack.push({ p, node }); E_(null, 'call', { p }); fn(node); stack.pop(); E_(null, 'ret', { p }); }
    const kid = (n, l) => { const c = { label: l, kids: [] }; n.kids.push(c); return c; };
    function S(n) {
      E_(1, 'line');
      if (next() === 'begin') { read('begin', 2); kid(n, 'begin'); let first = true; do { E_(3, 'line'); call('S', S, kid(n, 'S')); writes.push(first ? 'SL → S' : 'SL → SL S'); first = false; } while (next() === 'begin' || next() === 'id'); read('end', 4); kid(n, 'end'); writes.push('S → begin SL end'); return; }
      if (next() === 'id') { read('id', 5); kid(n, 'id'); read(':=', 5); kid(n, ':='); call('E', E, kid(n, 'E')); read(';', 5); kid(n, ';'); writes.push('S → id := E ;'); return; }
      err = { at: ip, expected: 'begin or id', saw: next(), line: 6 }; E_(6, 'error', { msg: `expected begin or id, saw ${next()}` }); throw new Stop();
    }
    function E(n) { E_(8, 'line'); call('T', T, kid(n, 'T')); writes.push('E → T'); while (next() === '+') { E_(9, 'line'); read('+', 9); kid(n, '+'); call('T', T, kid(n, 'T')); writes.push('E → E + T'); } }
    function T(n) { E_(11, 'line'); call('P', P, kid(n, 'P')); if (next() === '*') { E_(12, 'line'); read('*', 12); kid(n, '*'); call('T', T, kid(n, 'T')); writes.push('T → P * T'); } else writes.push('T → P'); }
    function P(n) {
      E_(14, 'line');
      if (next() === '(') { read('(', 15); kid(n, '('); call('E', E, kid(n, 'E')); read(')', 15); kid(n, ')'); writes.push('P → ( E )'); return; }
      if (next() === 'id') { read('id', 16); kid(n, 'id'); writes.push('P → id'); return; }
      err = { at: ip, expected: '( or id', saw: next(), line: 17 }; E_(17, 'error', { msg: `expected ( or id, saw ${next()}` }); throw new Stop();
    }
    try { call('S', S, root); if (next() !== '$') { err = { at: ip, expected: '$', saw: next() }; E_(null, 'error', { msg: `extra input ${next()}` }); } else E_(null, 'accept'); } catch (e) { if (!(e instanceof Stop)) throw e; }
    let depth = 0; ev.forEach(e => { depth = Math.max(depth, e.stack.length); });
    return { toks, ev, writes, tree: root, ok: !err, err, calls, depth };
  }
  /** Same language through the LL(1) grammar with tail nonterminals: count procedure calls. */
  function llCalls(src) {
    const toks = [...lex(src), '$']; let ip = 0, calls = 0; const nx = () => toks[ip], rd = () => ip++;
    const S = () => { calls++; if (nx() === 'begin') { rd(); SL(); rd(); } else { rd(); rd(); E(); rd(); } };
    const SL = () => { calls++; S(); Z(); }, Z = () => { calls++; if (nx() === 'begin' || nx() === 'id') { S(); Z(); } };
    const E = () => { calls++; T(); Y(); }, Y = () => { calls++; if (nx() === '+') { rd(); T(); Y(); } };
    const T = () => { calls++; P(); X(); }, X = () => { calls++; if (nx() === '*') { rd(); T(); } };
    const P = () => { calls++; if (nx() === '(') { rd(); E(); rd(); } else rd(); };
    try { S(); } catch (e) { /* malformed input */ }
    return calls;
  }
  const RRPG = ['S → begin S⁺ end | id := E ;', 'E → T ( + T )*', 'T → P ( * T )?', 'P → ( E ) | id'];
  const LLG = ["S → begin SL end | id := E ;", 'SL → S Z', 'Z → S Z | ε', 'E → T Y', 'Y → + T Y | ε', 'T → P X', 'X → * T | ε', 'P → ( E ) | id'];
  const SAMPLE = 'begin id := ( id + id ) * id ; id := id ; end', BAD = 'begin id := id + ; end';
  VCS.rd = { lex, CODE, run, llCalls, RRPG, LLG, SAMPLE, BAD };

  VCS.defineTopic('recursive-descent', {
    tagline: 'Write <b>one procedure per nonterminal</b>, let the call stack remember where you are, and decide each step by peeking at the next token. Replace tail recursion with <b>loops</b> (regular right-part grammars), emit productions as you go, and report <b>syntax errors</b> the moment an expected token is missing.',
    A: {
      what: 'A recursive-descent parser is a set of mutually recursive procedures, one per nonterminal. Each procedure inspects the next token (the lookahead) to choose an alternative — exactly the LL(1) select sets — then for each symbol on the right side either reads (matches) a terminal or calls the procedure of a nonterminal. The program’s call stack plays the role of the LL(1) parser’s explicit stack, and the tree of procedure activations is the parse tree. Grammars with tail nonterminals introduced to make them LL(1) (E → T Y, Y → + T Y | ε) are simplified to regular right-part grammars (E → T (+ T)*) whose repetition becomes a while loop and whose optional part becomes an if, removing whole procedures. By writing out the production used when each procedure finishes, the parser emits a bottom-up (post-order) description of the derivation tree for the original grammar — the basis of tree building. When the expected token is absent, the parser knows exactly what it wanted and can report a precise error.',
      why: 'Most production compilers (GCC and Clang for C/C++, Go, Rust’s rustc front end, TypeScript, V8) use hand-written recursive descent: it is fast, easy to debug, and gives the best error messages. Understanding it connects grammars, LL(1) theory, the call stack and tree building.',
      problem: 'Turn an LL(1) grammar directly into readable code that parses, builds structure and reports errors.',
      where: 'Compilers and interpreters, JSON/XML/config parsers, expression evaluators, command-line argument parsers, template engines.',
      happens: 'Make the grammar LL(1) → simplify to regular right parts → one procedure per nonterminal → case on lookahead, read terminals, call nonterminals → write productions on exit → errors when a read fails.',
      model: '<b>A set of nested recipe cards:</b> the “Main course” card says “make a Sauce, then add Pasta”. You put Main aside, follow the Sauce card (which may refer to “Stock”), and when Sauce is done you return to exactly where you left Main. The pile of half-finished cards is the call stack; the order in which cards finish is the bottom-up derivation.',
      outcomes: ['Write a recursive-descent procedure for each nonterminal.', 'Use the lookahead and select sets to choose alternatives.', 'Replace tail recursion by loops (regular right-part grammars).', 'Trace the call stack on an input.', 'Emit productions in post-order to describe the derivation tree.', 'Detect and report syntax errors.']
    },
    B: {
      title: 'Parsing a two-statement block',
      story: `The parser reads “${SAMPLE}”. S sees begin, reads it and loops calling S for each statement. The first statement starts with id, so S reads id and :=, then calls E. E calls T, T calls P; P sees ( and calls E again — the call stack is now S, S, E, T, P, E. Each procedure returns when its part is done and writes the production it used: “P → id”, “T → P”, “E → T”, … The last line written is “S → begin SL end”. Given the faulty “${BAD}”, P is called after +, sees ; instead of ( or id, and reports exactly that.`,
      life: [['🗂️', 'Nested recipe cards', 'Call stack.'], ['📞', 'Phone menu sub-menus', 'Procedures.'], ['📖', 'Reading a sentence clause by clause', 'Nonterminals.'], ['🔁', '“Repeat until no more items”', 'Loops replace recursion.'], ['🚫', 'Form validator pointing at the bad field', 'Error reporting.']],
      tech: [['Procedure per nonterminal', 'S(), E(), T(), P()', ''], ['Lookahead', 'next token', ''], ['read(t)', 'Match or error', ''], ['RRPG', '( … )*, ( … )?', ''], ['Write on exit', 'Post-order productions', '']],
      map: [['Recipe card', 'Procedure', ''], ['Card set aside', 'Stack frame', ''], ['Finishing a card', 'Return + write', ''], ['Missing ingredient', 'Syntax error', '']],
      reality: 'Real recursive-descent parsers add error recovery (skip to a synchronising token like ;), operator-precedence climbing (Pratt parsing) for expressions, and build ASTs directly.'
    },
    C: {
      intro: 'Grammar to code.',
      math: `<div class="formula">A → α₁ | α₂ &nbsp;⇒&nbsp; proc A: case next of Select(A → α₁): code(α₁) … &nbsp;&nbsp; code(t) = read(t), code(B) = B()</div>
        <div class="formula" style="font-size:1rem">( α )* ⇒ while next ∈ FIRST(α) do code(α) &nbsp;&nbsp; ( α )? ⇒ if next ∈ FIRST(α) then code(α) &nbsp;&nbsp; α⁺ ⇒ repeat … until</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From grammar to running parser', desc: 'An LL(1) grammar is simplified into a regular right-part grammar; each nonterminal becomes a procedure; the call stack tracks progress; writes on procedure exit describe the derivation tree bottom-up.',
        nodes: [['g', 10, 70, 160, 60, 'LL(1) grammar', 'E → T Y …', 'slate'], ['r', 210, 70, 170, 60, 'RRPG', 'E → T (+T)*', 'blue'], ['p', 420, 70, 170, 60, 'Procedures', 'S() E() T() P()', 'purple'], ['c', 630, 20, 200, 56, 'Call stack', '= parser stack', 'amber'], ['w', 630, 120, 200, 56, 'Writes on exit', 'post-order productions', 'green'], ['t', 870, 70, 210, 60, 'Tree / errors', 'structure or message', 'green']],
        edges: [['g', 'r', ''], ['r', 'p', ''], ['p', 'c', ''], ['p', 'w', ''], ['c', 't', ''], ['w', 't', '']]
      },
      legend: [['blue', 'Grammar'], ['purple', 'Code'], ['green', 'Output']]
    },
    D: {
      intro: 'A real instrumented recursive-descent parser for a small block language. Step through the code line by line with the live call stack and token pointer, see the activation tree become the parse tree, read the productions written on exit, compare call counts with the purely recursive LL(1) version, and feed it a broken program.',
      whatif: 'Edit the program: add more statements, nest parentheses, delete a semicolon. The error frame shows which procedure noticed, what it expected and what it saw.',
      reality: 'The parser really runs: every highlighted line, call and read comes from executing the procedures on your input.'
    },
    E: [
      ['Grammar to RRPG', 'Loops for tails; options for X → * T | ε.', 'Simpler code.', 'Regular right-part grammar', 'LL(1) grammar', 'S, E, T, P', 'Code.'],
      ['Execute', 'Case on lookahead; read or call.', 'Parse.', 'Recursive procedures', 'Tokens', 'Call/read trace', 'Activation tree.'],
      ['Activation tree', 'Calls form the parse tree.', 'Structure.', 'Call stack', 'Trace', 'Tree', 'Writes.'],
      ['Write productions', 'On procedure exit (post-order).', 'Derivation description.', 'Bottom-up output', 'Trace', 'Production list', 'Compare.'],
      ['Compare with LL(1) version', 'Count procedure calls.', 'Loops save calls.', 'Iteration vs recursion', 'Same input', 'Call counts', 'Errors.'],
      ['Errors', 'read(t) fails → precise message.', 'Diagnostics.', 'Error detection', 'Bad input', 'Message, position', 'Build ASTs.']
    ],
    F: [
      { term: 'Recursive descent', alias: ['recursive descent', 'recursive descent parser', 'top down parser', 'hand written parser', 'predictive recursive descent'], def: 'A parser made of one procedure per nonterminal, choosing alternatives by lookahead.', purpose: 'Readable, fast LL parsing.', how: 'Case on next token; read terminals; call nonterminals.', example: 'proc P: case next of ( … | id …', related: 'LL(1)', deep: '<p>Backtracking recursive descent exists but is exponential in the worst case; predictive RD never backtracks.</p>' },
      { term: 'Lookahead and read', alias: ['lookahead', 'next token', 'read', 'match', 'consume', 'peek'], def: 'next = current token; read(t) checks next = t and advances.', purpose: 'Decide and consume.', how: 'Compare against select sets.', example: 'read(:=) after id.', related: 'Select sets', deep: '<p>A failed read is exactly a syntax error.</p>' },
      { term: 'Regular right-part grammar', alias: ['regular right part grammar', 'rrpg', 'ebnf', 'kleene star in grammar', 'iteration instead of recursion', 'tail recursion'], def: 'Grammar whose right sides may use *, + and ?: E → T (+ T)*.', purpose: 'Map repetition to loops and remove tail procedures.', how: 'Replace X → αX | ε by (α)*.', example: 'Y, X, Z, SL disappear.', related: 'EBNF', deep: '<p>Loops also restore left-associative grouping when building trees.</p>' },
      { term: 'Call stack and activation tree', alias: ['call stack', 'activation tree', 'stack frame', 'recursion depth'], def: 'Active procedure calls; the tree of all calls mirrors the parse tree.', purpose: 'Implicit parser state.', how: 'Each call pushes a frame.', example: 'S, S, E, T, P, E for nested ( ).', related: 'Parse tree', deep: '<p>Deeply nested input can overflow the stack; real parsers limit nesting.</p>' },
      { term: 'Bottom-up production output', alias: ['write production', 'post order', 'bottom up output', 'reverse rightmost derivation', 'derivation tree output'], def: 'Writing each production as its procedure finishes lists the derivation tree in post-order.', purpose: 'Drive tree construction.', how: 'Write after children.', example: 'P → id, T → P, E → T, …', related: 'BuildTree', deep: '<p>The list is the reverse of a rightmost derivation.</p>' },
      { term: 'Syntax error detection', alias: ['syntax error', 'error message', 'error recovery', 'panic mode', 'synchronising token'], def: 'When neither alternative applies or read fails, report expected vs found token.', purpose: 'Helpful diagnostics.', how: 'The procedure knows what it expected.', example: '“expected ( or id, saw ;”.', related: 'Error recovery', deep: '<p>Panic-mode recovery skips to tokens like ; or end and continues.</p>' }
    ],
    G: function () {
      const R = VCS.rd, A = R.run(R.SAMPLE), B = R.run(R.BAD);
      return {
        intro: `Program: ${R.SAMPLE}`,
        steps: [
          ['Tokens', `<div class="calc">${A.toks.join(' ')}  (${A.toks.length - 1} tokens)</div>`],
          ['Calls', `<div class="calc">${A.ev.filter(e => e.kind === 'call').map(e => e.p).join(' ')}\n${A.calls} procedure calls, maximum stack depth ${A.depth}</div>`],
          ['Productions written (post-order)', `<div class="calc">${A.writes.join('\n')}</div>`],
          ['LL(1) version', `<div class="calc">E → T Y, Y → + T Y | ε, T → P X, X → * T | ε, SL → S Z, Z → S Z | ε\ncalls: ${R.llCalls(R.SAMPLE)} vs RRPG ${A.calls}</div>`],
          ['Error', `<div class="calc">${R.BAD}\n${B.err ? `token ${B.err.at + 1}: expected ${B.err.expected}, saw ${B.err.saw}` : 'no error'}</div>`],
          ['Result', `<div class="calc">${A.ok ? 'accepted' : 'rejected'}; ${A.writes.length} productions</div>`]
        ],
        result: `<p>The parser accepts with ${A.calls} calls (the LL(1)-grammar version needs ${R.llCalls(R.SAMPLE)}). The ${A.writes.length} written productions, read in order, are a post-order walk of the derivation tree; the faulty program is rejected at token ${B.err ? B.err.at + 1 : '?'} with “expected ${B.err ? B.err.expected : ''}”.</p>`,
        interpret: 'Loops remove the tail procedures Y, X and Z, and the writes inside the loop (E → E + T) restore left-associative structure for the original grammar.',
        tryit: ['Write the procedure for L → x (, x)*.', '<div class="calc">proc L: read(x); while next = , do read(,); read(x) od</div>']
      };
    },
    H: {
      tables: [
        { title: 'Recursive descent vs table-driven LL(1)', head: ['', 'Recursive descent', 'Table-driven'], rows: [['Stack', 'Call stack (implicit)', 'Explicit'], ['Decision', 'case / if on next', 'M[A, t]'], ['Grammar changes', 'Edit code', 'Regenerate table'], ['Error messages', 'Excellent, custom', 'Generic'], ['Semantic actions', 'Anywhere in code', 'Attached to rules']] },
        { title: 'Grammar construct → code', head: ['Construct', 'Code'], rows: [['Terminal t', 'read(t)'], ['Nonterminal B', 'B()'], ['α | β', 'case next of'], ['( α )*', 'while next ∈ FIRST(α)'], ['( α )?', 'if next ∈ FIRST(α)'], ['α⁺', 'repeat … until']] }
      ],
      choose: { options: ['Hand-written recursive descent', 'Table-driven LL(1)', 'LR parser generator'], questions: [['Production compiler needing great error messages', [3, 1, 1], [1, 0, 0], 'Custom diagnostics.'], ['Grammar changes daily during language design', [1, 2, 3], [0, 0, 1], 'Generated parsers.'], ['Teaching how parse tables work', [1, 3, 1], [0, 1, 0], 'Explicit table.']] }
    },
    I: {
      adv: [['Readable code', 'Mirrors the grammar.'], ['Excellent errors', 'Knows what is expected.'], ['Easy semantic actions', 'Build trees inline.'], ['No tools needed', 'Plain code.']],
      dis: [['Needs LL(1)-ish grammar', 'Left recursion must go.'], ['Manual upkeep', 'Grammar and code drift.'], ['Deep recursion', 'Stack limits.']],
      lim: [['Left-recursive grammars', 'Rewrite to loops.'], ['Ambiguity', 'Resolve by hand.'], ['Large grammars', 'Lots of code.']],
      apps: [['GCC/Clang, Go, TypeScript front ends', ''], ['JSON parsers', ''], ['Calculators', ''], ['Template engines', '']]
    },
    J: {
      defs: [['Recursive descent', `${kw('One procedure')} per nonterminal.`], ['RRPG', `Grammar with ${kw('*, +, ?')} on right sides.`], ['Lookahead', `The ${kw('next token')}, used to choose.`]],
      two: [['How does a procedure choose an alternative?', `<p>By the ${kw('select set')} containing the next token.</p>`], ['Why replace Y → + T Y | ε by a loop?', `<p>Removes a ${kw('procedure')} and tail recursion.</p>`], ['What does writing on exit produce?', `<p>A ${kw('post-order')} list of productions.</p>`]],
      five: [['Write recursive-descent procedures for E → T (+ T)*, T → P (* T)?, P → ( E ) | id.', '<p>See C.</p>'], ['Trace the call stack for ( id + id ) * id.', '<p>E, T, P, E, T, P …</p>']],
      ten: [['Derive a recursive-descent parser from a left-recursive grammar: remove left recursion, simplify to an RRPG, write the procedures, and show their output and error behaviour on an example.', '<p>Full pipeline.</p>']],
      numerical: [['Procedure calls to parse “id := id ;” with S, E, T, P (RRPG)?', '<div class="calc">S, E, T, P = <span class="hl">4</span></div>'], ['Same with LL(1) grammar procedures S, E, T, P, X, Y?', '<div class="calc">S E T P X Y = <span class="hl">6</span></div>']],
      marks: '<ul class="mb-0"><li>Procedures: 4.</li><li>RRPG: 2.</li><li>Trace: 2.</li><li>Errors: 2.</li></ul>',
      keywords: ['recursive descent', 'procedure', 'lookahead', 'read', 'select set', 'RRPG', 'loop', 'call stack', 'post-order', 'syntax error']
    },
    K: [
      { t: 'mcq', q: 'In recursive descent, the parser’s stack is…', o: ['An explicit array', 'The program’s call stack', 'The token buffer', 'Not needed'], a: 1, why: 'Calls push frames.', no: ['That is table-driven LL.', null, 'No.', 'It is needed.'] },
      { t: 'tf', q: 'True or false: recursive descent can be used directly on E → E + T | T.', a: false, why: 'E calls E without consuming: infinite recursion.' },
      { t: 'mcq', q: 'The regular right-part version of Y → + T Y | ε (with E → T Y) is…', o: ['E → T (+ T)*', 'E → (T +)*', 'E → T + E', 'E → T?'], a: 0, why: 'Loop.', no: [null, 'Wrong order.', 'Recursion, right associative.', 'No.'] },
      { t: 'scn', q: 'P() sees “;” where it expected ( or id. The best action is…', o: ['Skip silently', 'Report “expected ( or id, saw ;”', 'Backtrack to S', 'Accept'], a: 1, why: 'Precise error.', no: ['Hides errors.', null, 'Predictive parsers do not backtrack.', 'Wrong.'] },
      { t: 'num', q: 'How many procedures remain when E → T Y, Y → + T Y | ε, T → P X, X → * T | ε, P → ( E ) | id is turned into an RRPG?', a: 3, tol: 0, why: 'E, T, P.' },
      { t: 'fill', q: 'Writing each production when its procedure returns lists the derivation tree in ____-order.', a: ['post', 'post order', 'postorder'], why: 'Children first.' },
      { t: 'order', q: 'Order the steps to build a recursive-descent parser.', o: ['Make the grammar LL(1)', 'Simplify tails into loops (RRPG)', 'Write one procedure per nonterminal', 'Add output and error reporting'], why: 'Pipeline.' },
      { t: 'match', q: 'Match.', o: [['( α )*', 'while loop'], ['( α )?', 'if statement'], ['α | β', 'case on next token'], ['terminal t', 'read(t)']], why: 'Translation.' },
      { t: 'mcq', q: 'The list of productions written on procedure exit equals…', o: ['A leftmost derivation', 'A rightmost derivation in reverse', 'A random order', 'The token list'], a: 1, why: 'Post-order = reverse rightmost.', no: ['That is pre-order.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: many production compilers use hand-written recursive-descent parsers.', a: true, why: 'GCC, Clang, Go…' },
      { t: 'num', q: 'Maximum call-stack depth for “id := ( id ) ;” with S, E, T, P procedures (count frames)?', a: 7, tol: 0, why: 'S, E, T, P, E, T, P — seven frames when the inner id is read.' }
    ],
    L: { scenario: 'Your team must add a parser for a small configuration language and wants good error messages. Justify recursive descent and sketch how to write it.', model: '<p>“<b>Recursive descent</b>: make the grammar <b>LL(1)</b> (no left recursion), simplify tails into a <b>regular right-part grammar</b>, and write <b>one procedure per nonterminal</b> that cases on the <b>lookahead</b>, <b>reads</b> terminals and <b>calls</b> nonterminals. The <b>call stack</b> tracks progress; each procedure can build its tree node on exit. When read fails, the procedure knows exactly what it <b>expected</b>, so errors are precise, and we can recover by skipping to the next ;.”</p>', checklist: ['LL(1) grammar', 'RRPG loops', 'Procedure per nonterminal', 'Lookahead/read', 'Tree on exit', 'Error messages'] },
    M: {
      myths: [['Recursive descent always backtracks.', 'Predictive RD never does.', ''], ['It cannot handle real languages.', 'Most compilers use it.', ''], ['Loops change the language.', 'Same language, simpler code.', ''], ['Left recursion is fine with memoisation.', 'Plain RD still loops.', ''], ['Errors need a separate pass.', 'Detected at the failing read.', '']],
      sheet: { def: 'One procedure per nonterminal; lookahead chooses; read matches; calls recurse.', flow: 'LL(1) grammar → RRPG → procedures → trace → writes → errors', points: ['case next of select sets.', '( α )* → while.', '( α )? → if.', 'Write on exit = post-order.', 'Failed read = syntax error.'], keywords: ['procedure', 'lookahead', 'RRPG', 'call stack', 'error'], formula: 'proc A: case next of Select(A→α): code(α)' }
    }
  });
})();
