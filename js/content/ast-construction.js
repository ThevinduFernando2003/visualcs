/* VisualCS content — building abstract syntax trees: string-to-tree transduction, bottom-up construction with a stack of trees (Read / BuildTree), derivation tree vs AST, associativity and evaluation (sections A–M). Simulation: js/viz/ast-construction.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const RULES = ['E → E + T  ⇒ +', 'E → E − T  ⇒ −', 'E → T', 'T → T * F  ⇒ *', 'T → T / F  ⇒ /', 'T → F', 'F → P ^ F  ⇒ ^', 'F → P', 'P → − P    ⇒ neg', 'P → ( E )', 'P → id     ⇒ <id:x>', 'P → int    ⇒ <int:n>'];
  const lex = s => (s.match(/[a-z]\w*|\d+|[-−+*/^()]/g) || []).map(t => t.replace('-', '−'));
  const leaf = t => ({ label: t, kids: [] }), node = (l, k) => ({ label: l, kids: k });
  /** Recursive descent over the RRPG, building the AST with a stack of trees and the derivation tree alongside. */
  function build(src) {
    const toks = [...lex(src), '$']; let ip = 0; const stack = [], ev = [], err = [];
    const next = () => toks[ip], snap = () => stack.slice();
    const Read = t => { stack.push(leaf(t)); ev.push({ act: `Read(${t})`, stack: snap(), ip }); };
    const Build = (l, n) => { const k = stack.splice(stack.length - n, n); stack.push(node(l, k)); ev.push({ act: `BuildTree(${l}, ${n})`, stack: snap(), ip, built: l }); };
    const eat = t => { if (next() !== t) { err.push(`expected ${t}, saw ${next()}`); throw new Error('syntax'); } ip++; };
    // each procedure also returns its derivation-tree node
    function E() { let d = node('E', [T()]); while (next() === '+' || next() === '−') { const op = next(); ip++; const r = T(); Build(op, 2); d = node('E', [d, leaf(op), r]); } return d; }
    function T() { let d = node('T', [F()]); while (next() === '*' || next() === '/') { const op = next(); ip++; const r = F(); Build(op, 2); d = node('T', [d, leaf(op), r]); } return d; }
    function F() { const p = P(); if (next() === '^') { ip++; const r = F(); Build('^', 2); return node('F', [p, leaf('^'), r]); } return node('F', [p]); }
    function P() {
      const t = next();
      if (t === '−') { ip++; const p = P(); Build('neg', 1); return node('P', [leaf('−'), p]); }
      if (t === '(') { ip++; const e = E(); eat(')'); return node('P', [leaf('('), e, leaf(')')]); }
      if (/^[a-z]/.test(t || '')) { ip++; Read(t); return node('P', [leaf(t)]); }
      if (/^\d/.test(t || '')) { ip++; Read(t); return node('P', [leaf(t)]); }
      err.push(`expected id, int, ( or −, saw ${t}`); throw new Error('syntax');
    }
    let dt = null; try { dt = E(); if (next() !== '$') err.push(`extra input ${next()}`); } catch (e) { if (e.message !== 'syntax') throw e; }
    return { toks, ev, ast: stack.length === 1 && !err.length ? stack[0] : null, dt, err, stack };
  }
  const count = t => (t ? 1 + t.kids.reduce((a, c) => a + count(c), 0) : 0);
  const VALS = { a: 8, b: 4, c: 2, d: 3, e: 1, x: 5, y: 7, z: 6 };
  /** Post-order evaluation with a trace of (node, value). */
  function evaluate(t, vals = VALS) {
    const order = [];
    const go = n => {
      let v;
      if (!n.kids.length) v = /^\d/.test(n.label) ? +n.label : (vals[n.label] ?? 1);
      else { const k = n.kids.map(go); v = n.label === 'neg' ? -k[0] : n.label === '+' ? k[0] + k[1] : n.label === '−' ? k[0] - k[1] : n.label === '*' ? k[0] * k[1] : n.label === '/' ? k[0] / k[1] : n.label === '^' ? k[0] ** k[1] : NaN; }
      order.push({ n, v }); return v;
    };
    const v = go(t); return { v, order };
  }
  const postfix = t => (t.kids.length ? [...t.kids.flatMap(postfix), t.label] : [t.label]);
  const infix = t => (!t.kids.length ? t.label : t.label === 'neg' ? '(−' + infix(t.kids[0]) + ')' : '(' + infix(t.kids[0]) + ' ' + t.label + ' ' + infix(t.kids[1]) + ')');
  const SAMPLE = 'a − b − c * ( d + e ) ^ 2';
  VCS.astc = { RULES, lex, build, count, evaluate, postfix, infix, VALS, SAMPLE };

  VCS.defineTopic('ast-construction', {
    tagline: 'Parsers do not keep the bulky derivation tree — they build a lean <b>abstract syntax tree</b>. A <b>string-to-tree transduction grammar</b> says which node each rule makes; the parser <b>reads</b> leaves onto a <b>stack of trees</b> and <b>BuildTree</b> pops children and pushes the new node. Watch associativity, precedence and unary minus come out right, then evaluate the AST.',
    A: {
      what: 'An abstract syntax tree (AST) keeps only what matters for meaning: operators as internal nodes, operands as leaves, and no chain nonterminals (E → T → F → P), parentheses or punctuation. A string-to-tree transduction grammar annotates each production with the node it creates, e.g. E → E + T ⇒ “+”, while productions like E → T and P → ( E ) create nothing. The parser builds the tree bottom-up with a stack of trees: Read(x) pushes a leaf for an identifier or literal; when a production with ⇒ N finishes, BuildTree(N, n) pops the top n trees and pushes a new node N with them as children (in order). Because procedures finish children-first, the BuildTree calls occur in post-order, which is exactly postfix notation. Loops in a regular right-part grammar (E → T (+ T)*) call BuildTree after each extra operand, producing left-associative trees; right recursion (F → P ^ F) produces right-associative ones.',
      why: 'Every later compiler phase — type checking, optimisation, code generation, interpretation — works on the AST. Getting associativity, precedence and unary operators right here determines what the program means. The stack-of-trees technique is short, general and works with recursive descent or LR parsers alike.',
      problem: 'Produce a compact tree whose shape encodes the program’s meaning, while parsing, without building the full derivation tree.',
      where: 'Every compiler and interpreter, linters and formatters (ESLint, Prettier), code transformers (Babel), IDE features (refactoring, go-to-definition), query planners.',
      happens: 'Annotate rules with node labels → parse (recursive descent) → Read pushes leaves → BuildTree pops n, pushes node → final stack holds the AST → walk it to check, transform or evaluate.',
      model: '<b>Stacking Lego sub-assemblies:</b> each time you finish reading a part you put a single brick on the pile; each time the instructions say “join the last two with a + connector”, you take the top two assemblies off the pile, clip them under a new connector, and put the result back. At the end one finished model is left.',
      outcomes: ['Explain AST vs derivation tree.', 'Write a string-to-tree transduction grammar.', 'Trace Read and BuildTree on a stack of trees.', 'Show how loops give left associativity and right recursion right associativity.', 'Relate BuildTree order to postfix.', 'Evaluate an AST in post-order.']
    },
    B: {
      title: 'a − b − c * ( d + e ) ^ 2',
      story: 'The parser reads a and pushes a leaf. Seeing −, it parses b, pushes it, and calls BuildTree(−, 2): the two leaves become one “−” tree, so the first subtraction is grouped first — (a − b). Next it parses c * ( d + e ) ^ 2: inside the parentheses d and e become “+”, the 2 is read, BuildTree(^, 2) makes the power, and BuildTree(*, 2) the product. A final BuildTree(−, 2) joins (a − b) with the product. One tree remains: 11 nodes, against 38 in the derivation tree. Walking it bottom-up with a = 8, b = 4, c = 2, d = 3, e = 1 gives 8 − 4 − 2·16 = −28.',
      life: [['🧱', 'Lego sub-assemblies on a pile', 'Stack of trees.'], ['🧮', 'Reverse Polish calculator', 'Post-order.'], ['📦', 'Packing small boxes into bigger ones', 'BuildTree.'], ['🗺️', 'Summary map vs survey map', 'AST vs derivation tree.'], ['👪', 'Family tree without middle names', 'Drop chains.']],
      tech: [['AST', 'Operators and operands only', ''], ['Transduction rule', 'E → E + T ⇒ +', ''], ['Read(x)', 'Push leaf', ''], ['BuildTree(N, n)', 'Pop n, push N', ''], ['Post-order', 'Children before parent', '']],
      map: [['Brick', 'Leaf', ''], ['Connector', 'Operator node', ''], ['Pile', 'Tree stack', ''], ['Finished model', 'AST', '']],
      reality: 'Production compilers attach source positions to every AST node for error messages, use typed node classes rather than labels, and often keep a lossless concrete syntax tree for tools such as formatters.'
    },
    C: {
      intro: 'Derivation tree → transduction → AST.',
      math: `<div class="formula">A → α ⇒ N : after parsing α, BuildTree(N, n) where n = number of trees produced by α</div>
        <div class="formula" style="font-size:1rem">E → T ( + T ⇒ + )* gives ((a + b) + c) &nbsp;&nbsp; F → P ^ F ⇒ ^ gives a ^ (b ^ c) &nbsp;&nbsp; BuildTree order = postfix</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Building the AST while parsing', desc: 'The parser calls Read for leaves and BuildTree for annotated rules; the stack of trees holds partial results; at the end it holds exactly one tree, the AST, which later phases walk.',
        nodes: [['tk', 10, 70, 150, 60, 'Tokens', 'from the scanner', 'slate'], ['p', 200, 70, 190, 60, 'Recursive descent', 'transduction grammar', 'blue'], ['r', 430, 20, 170, 50, 'Read(x)', 'push leaf', 'green'], ['b', 430, 120, 170, 50, 'BuildTree(N, n)', 'pop n, push N', 'purple'], ['st', 640, 70, 170, 60, 'Stack of trees', 'partial ASTs', 'amber'], ['ast', 850, 70, 230, 60, 'AST', 'check, optimise, evaluate', 'green']],
        edges: [['tk', 'p', ''], ['p', 'r', ''], ['p', 'b', ''], ['r', 'st', ''], ['b', 'st', ''], ['st', 'ast', '']]
      },
      legend: [['green', 'Leaves / result'], ['purple', 'Internal nodes'], ['amber', 'Stack']]
    },
    D: {
      intro: 'Type an expression with identifiers a–e, x–z, integers, + − * / ^, unary minus and parentheses. Watch the stack of trees grow and merge with each Read and BuildTree, see the final AST next to the much larger derivation tree, compare left- and right-associative operators, and evaluate the AST in post-order.',
      whatif: 'Try − − a (two negations), a ^ b ^ c (right associative), (a − b) − c vs a − (b − c), and a syntax error such as a + * b.',
      reality: 'The parser and tree builder run on your input; every stack snapshot is the real state after each Read or BuildTree.'
    },
    E: [
      ['Transduction grammar', 'Mark which rules create nodes.', 'Specify the AST.', 'String-to-tree', 'Grammar', 'Annotated rules', 'Parse.'],
      ['Stack of trees', 'Read pushes leaves; BuildTree pops n, pushes 1.', 'Build bottom-up.', 'BuildTree', 'Tokens', 'Partial trees', 'Finish.'],
      ['Final AST', 'One tree left on the stack.', 'Compact meaning.', 'AST', 'Stack', 'Tree', 'Compare.'],
      ['Derivation tree vs AST', 'Chains, parentheses removed.', 'Why ASTs.', 'Abstraction', 'Both trees', 'Node counts', 'Associativity.'],
      ['Associativity', 'Loops → left; right recursion → right.', 'Correct grouping.', 'Tree shape', 'a − b − c, a ^ b ^ c', 'Two shapes', 'Use the tree.'],
      ['Evaluate', 'Post-order walk.', 'Meaning.', 'Tree walk', 'AST, values', 'Result', 'Attribute grammars.']
    ],
    F: [
      { term: 'Abstract syntax tree', alias: ['abstract syntax tree', 'ast', 'syntax tree', 'tree representation'], def: 'A tree of operators and operands with chains, parentheses and punctuation removed.', purpose: 'Input to all later phases.', how: 'Built during parsing.', example: 'a − b → (− a b).', related: 'Derivation tree', deep: '<p>Parentheses vanish because the tree shape already records grouping.</p>' },
      { term: 'Derivation tree', alias: ['derivation tree', 'parse tree', 'concrete syntax tree', 'cst'], def: 'The full tree with a node for every nonterminal used.', purpose: 'Formal structure.', how: 'One child per right-side symbol.', example: 'E → T → F → P → a for one leaf.', related: 'AST', deep: '<p>Concrete syntax trees are kept by formatters to preserve comments and spacing.</p>' },
      { term: 'String-to-tree transduction', alias: ['transduction grammar', 'string to tree', 'tree transduction', 'syntax directed translation', 'tree building rules'], def: 'Each production may name a node: A → α ⇒ N.', purpose: 'Specify the AST declaratively.', how: 'Rules without ⇒ build nothing.', example: 'P → ( E ) builds nothing.', related: 'Attribute grammars', deep: '<p>Simple transduction keeps the order of children equal to the order of nonterminals.</p>' },
      { term: 'BuildTree and stack of trees', alias: ['buildtree', 'build tree', 'stack of trees', 'read', 'tree stack'], def: 'Read(x) pushes a leaf; BuildTree(N, n) pops n trees and pushes N with them as children.', purpose: 'Bottom-up construction.', how: 'Called when an annotated rule finishes.', example: 'Read(a) Read(b) BuildTree(−,2).', related: 'Post-order', deep: '<p>The same mechanism works in LR parsers on each reduction.</p>' },
      { term: 'Associativity in trees', alias: ['associativity', 'left associative', 'right associative', 'precedence', 'unary minus', 'neg'], def: 'Left-associative operators nest to the left ((a − b) − c); right-associative to the right (a ^ (b ^ c)).', purpose: 'Correct meaning.', how: 'Loops vs right recursion.', example: '8 − 4 − 2 = 2, not 6.', related: 'Grammar shape', deep: '<p>Unary minus uses a distinct node (neg) to avoid confusion with binary −.</p>' },
      { term: 'Post-order and postfix', alias: ['post order', 'postorder', 'postfix', 'reverse polish', 'tree walk', 'evaluation'], def: 'Visit children then parent; listing node labels gives postfix.', purpose: 'Evaluation and code generation.', how: 'Recursive walk.', example: 'a b − c d e + 2 ^ * −.', related: 'Stack machines', deep: '<p>Stack-machine code (JVM, WebAssembly) is essentially a post-order walk.</p>' }
    ],
    G: function () {
      const A = VCS.astc, R = A.build(A.SAMPLE), Ev = A.evaluate(R.ast);
      return {
        intro: `Input: ${A.SAMPLE}; values a = 8, b = 4, c = 2, d = 3, e = 1.`,
        steps: [
          ['Tokens', `<div class="calc">${R.toks.join(' ')}</div>`],
          ['Read / BuildTree sequence', `<div class="calc">${R.ev.map(e => e.act).join('\n')}</div>`],
          ['AST', `<div class="calc">${A.infix(R.ast)}\n${A.count(R.ast)} nodes vs ${A.count(R.dt)} in the derivation tree</div>`],
          ['Postfix = BuildTree order', `<div class="calc">${A.postfix(R.ast).join(' ')}</div>`],
          ['Evaluate (post-order)', `<div class="calc">${Ev.order.filter(o => o.n.kids.length).map(o => `${o.n.label} → ${o.v}`).join('\n')}\nresult <span class="hl">${Ev.v}</span></div>`],
          ['Associativity check', `<div class="calc">a − b − c → ${A.infix(A.build('a − b − c').ast)} = ${A.evaluate(A.build('a − b − c').ast).v}\nc ^ d ^ e → ${A.infix(A.build('c ^ d ^ e').ast)} = ${A.evaluate(A.build('c ^ d ^ e').ast).v}</div>`]
        ],
        result: `<p>${R.ev.length} stack operations leave one ${A.count(R.ast)}-node AST, evaluating to ${Ev.v}.</p>`,
        interpret: 'Subtraction groups left because the loop calls BuildTree after each extra term; ^ groups right because F → P ^ F recurses on the right.',
        tryit: ['Give the Read/BuildTree sequence for − ( a + b ).', '<div class="calc">Read(a) Read(b) BuildTree(+,2) BuildTree(neg,1)</div>']
      };
    },
    H: {
      tables: [
        { title: 'Derivation tree vs AST', head: ['', 'Derivation tree', 'AST'], rows: [['Chain nodes (E→T→F)', 'Yes', 'No'], ['Parentheses', 'Yes', 'No (shape)'], ['Operator position', 'Leaf', 'Internal node'], ['Size', 'Large', 'Small'], ['Used by', 'Grammar theory, formatters', 'Every later phase']] },
        { title: 'Grammar shape → tree shape', head: ['Construct', 'Tree'], rows: [['E → T (+ T ⇒ +)*', 'Left-leaning: ((a + b) + c)'], ['F → P ^ F ⇒ ^', 'Right-leaning: a ^ (b ^ c)'], ['P → − P ⇒ neg', 'Unary node'], ['P → ( E )', 'No node — grouping only']] }
      ],
      choose: { options: ['Loop + BuildTree after each operand', 'Right recursion', 'Separate precedence level'], questions: [['Subtraction must be left associative', [3, 0, 1], [1, 0, 0], 'Loop.'], ['Exponentiation must be right associative', [0, 3, 1], [0, 1, 0], 'Right recursion.'], ['Multiplication must bind tighter than +', [1, 1, 3], [0, 0, 1], 'Deeper level.']] }
    },
    I: {
      adv: [['Compact', 'Only meaningful nodes.'], ['Phase-independent', 'Any later pass.'], ['Simple construction', 'Two operations.'], ['Encodes meaning', 'Shape = grouping.']],
      dis: [['Loses layout', 'Comments, spacing.'], ['Design choices', 'Node kinds to decide.'], ['Position tracking', 'Extra fields.']],
      lim: [['Formatters need CST', 'Lossless trees.'], ['Ambiguous grammars', 'Need disambiguation first.'], ['Error recovery', 'Partial trees.']],
      apps: [['Compilers and interpreters', ''], ['Linters/formatters', ''], ['Refactoring tools', ''], ['Query engines', '']]
    },
    J: {
      defs: [['AST', `Tree of ${kw('operators and operands')} only.`], ['BuildTree(N, n)', `Pop ${kw('n trees')}, push node N.`], ['Transduction rule', `Production annotated with the ${kw('node it builds')}.`]],
      two: [['Why are parentheses absent from ASTs?', `<p>The ${kw('tree shape')} records grouping.</p>`], ['In what order are BuildTree calls made?', `<p>${kw('Post-order')} = postfix.</p>`], ['How do loops give left associativity?', `<p>BuildTree after ${kw('each operand')} joins with the tree so far.</p>`]],
      five: [['Trace Read/BuildTree for a * ( b + c ) − d and draw the stack.', '<p>Read a, Read b, Read c, Build +, Build *, Read d, Build −.</p>'], ['Compare derivation tree and AST for a + b.', '<p>Node counts, chains.</p>']],
      ten: [['Write a string-to-tree transduction grammar for expressions with + − * / ^ and unary minus, explain how a recursive-descent parser builds the AST with a stack of trees, and show associativity on examples.', '<p>Rules, procedures, trace, shapes.</p>']],
      numerical: [['AST nodes for a + b * c?', '<div class="calc"><span class="hl">5</span></div>'], ['Value of 8 − 4 − 2 with a left-associative tree?', '<div class="calc">(8 − 4) − 2 = <span class="hl">2</span></div>']],
      marks: '<ul class="mb-0"><li>Grammar: 3.</li><li>Trace: 3.</li><li>Associativity: 2.</li><li>AST vs DT: 2.</li></ul>',
      keywords: ['AST', 'derivation tree', 'transduction', 'Read', 'BuildTree', 'stack of trees', 'post-order', 'postfix', 'associativity', 'neg']
    },
    K: [
      { t: 'mcq', q: 'BuildTree(*, 2) does what?', o: ['Pushes a * leaf', 'Pops two trees and pushes a * node over them', 'Pops one tree', 'Evaluates *'], a: 1, why: 'Definition.', no: ['Read does that.', null, 'n = 2.', 'Later.'] },
      { t: 'num', q: 'How many nodes are in the AST of a − b − c?', a: 5, tol: 0, why: 'Two − nodes, three leaves.' },
      { t: 'tf', q: 'True or false: P → ( E ) creates an AST node.', a: false, why: 'Grouping only.' },
      { t: 'num', q: 'Value of 2 ^ 3 ^ 2 with a right-associative tree?', a: 512, tol: 0, why: '2^(3^2) = 2^9.' },
      { t: 'mcq', q: 'The sequence of BuildTree labels equals…', o: ['Prefix', 'Infix', 'Postfix', 'Random'], a: 2, why: 'Post-order.', no: ['Pre-order.', 'Needs parentheses.', null, 'No.'] },
      { t: 'scn', q: 'After Read(a) Read(b) Read(c) BuildTree(+, 2), the stack holds…', o: ['One tree', 'a and (+ b c)', '(+ a b) and c', 'Three leaves'], a: 1, why: 'Top two joined.', no: ['Two remain.', null, 'Wrong pair.', 'Merged.'] },
      { t: 'fill', q: 'Unary minus gets its own node label, often called ____.', a: ['neg', 'negate', 'uminus'], why: 'Distinct from binary −.' },
      { t: 'order', q: 'Order the stack operations for ( a + b ) * c.', o: ['Read(a)', 'Read(b)', 'BuildTree(+, 2)', 'Read(c)'], why: 'Then BuildTree(*, 2).' },
      { t: 'match', q: 'Match.', o: [['Read(x)', 'Push a leaf'], ['BuildTree(N, n)', 'Pop n, push N'], ['Loop E → T (+T)*', 'Left associativity'], ['F → P ^ F', 'Right associativity']], why: 'Mechanisms.' },
      { t: 'mcq', q: 'Which tree is larger for the same input?', o: ['AST', 'Derivation tree', 'Same size', 'Depends on the scanner'], a: 1, why: 'Chains and punctuation.', no: ['Smaller.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: at the end of a successful parse the stack of trees holds exactly one tree.', a: true, why: 'The AST.' }
    ],
    L: { scenario: 'A colleague’s parser computes 8 − 4 − 2 as 6. Explain the bug in terms of the AST and fix it.', model: '<p>“The <b>AST</b> was built right-leaning — (− 8 (− 4 2)) — because the rule was written E → T − E (right recursion). Subtraction must be <b>left associative</b>. Use a <b>loop</b> E → T (− T)* and call <b>BuildTree(−, 2)</b> after each extra term: Read(8) Read(4) BuildTree(−,2) Read(2) BuildTree(−,2) gives ((8 − 4) − 2) = 2. Exponentiation, by contrast, keeps right recursion F → P ^ F. Evaluation is a <b>post-order</b> walk of the tree.”</p>', checklist: ['Wrong tree shape', 'Left associativity needed', 'Loop + BuildTree', 'Trace', 'Right recursion for ^', 'Post-order evaluation'] },
    M: {
      myths: [['ASTs keep parentheses.', 'Shape replaces them.', ''], ['BuildTree is called top-down.', 'Bottom-up, post-order.', ''], ['Left recursion is needed for left associativity.', 'Loops do it in RD.', ''], ['The AST is the derivation tree.', 'Much smaller.', ''], ['Unary and binary minus can share a node.', 'Use neg.', '']],
      sheet: { def: 'AST = operators and operands; built with Read and BuildTree on a stack of trees.', flow: 'tokens → RD parse → Read/BuildTree → one tree → walk', points: ['Rules ⇒ N build nodes.', 'BuildTree(N, n): pop n, push N.', 'Order = postfix.', 'Loop → left assoc; right recursion → right.', 'Evaluate post-order.'], keywords: ['AST', 'BuildTree', 'stack', 'post-order', 'associativity'], formula: 'BuildTree(N, n): pop t₁…tₙ, push N(t₁…tₙ)' }
    }
  });
})();
