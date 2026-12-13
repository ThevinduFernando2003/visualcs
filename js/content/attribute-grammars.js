/* VisualCS content — attribute grammars: synthesized and inherited attributes, semantic rules, dependency (functional) graphs, data-flow and lazy evaluation, on binary numerals with fractions (sections A–M). Simulation: js/viz/attribute-grammars.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const RULES = [
    ['N → L₁ . L₂', 'N.val = L₁.val + L₂.val;  L₁.scale = 0;  L₂.scale = −L₂.len'],
    ['N → L', 'N.val = L.val;  L.scale = 0'],
    ['L → L₁ B', 'L.val = L₁.val + B.val;  L.len = L₁.len + 1;  L₁.scale = L.scale + 1;  B.scale = L.scale'],
    ['L → B', 'L.val = B.val;  L.len = 1;  B.scale = L.scale'],
    ['B → 1', 'B.val = 2^B.scale'],
    ['B → 0', 'B.val = 0']
  ];
  /** Derivation tree for a binary numeral like 1101.01 (L is left recursive). */
  function tree(str) {
    let id = 0; const mk = (label, kids = [], extra = {}) => ({ id: id++, label, kids, ...extra });
    const L = ds => (ds.length === 1 ? mk('L', [mk(ds[0], [], { kind: 'B', digit: +ds[0] })], { kind: 'L', rule: 'L → B' }) : mk('L', [L(ds.slice(0, -1)), mk(ds[ds.length - 1], [], { kind: 'B', digit: +ds[ds.length - 1] })], { kind: 'L', rule: 'L → L₁ B' }));
    const [a, b] = str.split('.');
    const root = b != null && b.length ? mk('N', [L(a.split('')), L(b.split(''))], { kind: 'N', rule: 'N → L₁ . L₂' }) : mk('N', [L(a.split(''))], { kind: 'N', rule: 'N → L' });
    let k = 0; (function re(n) { n.id = k++; n.kids.forEach(re); })(root);
    return root;
  }
  /** Attribute instances with dependencies and semantic functions. */
  function instances(root) {
    const I = {}, add = (node, name, kind, deps, fn) => { I[node.id + '.' + name] = { key: node.id + '.' + name, node, name, kind, deps: deps.map(d => d.id + '.' + d.n), fn }; };
    const D = (node, n) => ({ id: node.id, n });
    (function walk(n) {
      if (n.kind === 'N') {
        const [l1, l2] = n.kids;
        if (l2) { add(n, 'val', 'syn', [D(l1, 'val'), D(l2, 'val')], (a, b) => a + b); add(l1, 'scale', 'inh', [], () => 0); add(l2, 'scale', 'inh', [D(l2, 'len')], ln => -ln); }
        else { add(n, 'val', 'syn', [D(l1, 'val')], a => a); add(l1, 'scale', 'inh', [], () => 0); }
      } else if (n.kind === 'L') {
        if (n.kids.length === 2) { const [l1, b] = n.kids; add(n, 'val', 'syn', [D(l1, 'val'), D(b, 'val')], (x, y) => x + y); add(n, 'len', 'syn', [D(l1, 'len')], x => x + 1); add(l1, 'scale', 'inh', [D(n, 'scale')], s => s + 1); add(b, 'scale', 'inh', [D(n, 'scale')], s => s); }
        else { const b = n.kids[0]; add(n, 'val', 'syn', [D(b, 'val')], x => x); add(n, 'len', 'syn', [], () => 1); add(b, 'scale', 'inh', [D(n, 'scale')], s => s); }
      } else if (n.kind === 'B') add(n, 'val', 'syn', [D(n, 'scale')], s => (n.digit ? 2 ** s : 0));
      n.kids.forEach(walk);
    })(root);
    return I;
  }
  /** Data-flow evaluation: each pass evaluates every instance whose inputs were defined before the pass. */
  function dataflow(I) {
    const val = {}, passes = []; let left = Object.keys(I);
    while (left.length) {
      const ready = left.filter(k => I[k].deps.every(d => d in val)); if (!ready.length) break;
      const vs = ready.map(k => I[k].fn(...I[k].deps.map(d => val[d]))); ready.forEach((k, j) => { val[k] = vs[j]; });
      passes.push(ready); left = left.filter(k => !(k in val));
    }
    return { val, passes, evals: Object.keys(val).length };
  }
  /** Lazy evaluation: depth-first from the target, computing only what is needed (explicit stack). */
  function lazy(I, target) {
    const val = {}, stack = [target], trace = [], order = [];
    let guard = 0;
    while (stack.length && guard++ < 2000) {
      const cur = stack[stack.length - 1];
      if (cur in val) { stack.pop(); continue; }
      const missing = I[cur].deps.filter(d => !(d in val));
      if (missing.length) { stack.push(missing[0]); trace.push({ stack: stack.slice(), act: `need ${missing[0]}` }); continue; }
      val[cur] = I[cur].fn(...I[cur].deps.map(d => val[d])); order.push(cur); stack.pop(); trace.push({ stack: stack.slice(), act: `compute ${cur} = ${val[cur]}`, done: cur });
    }
    return { val, trace, order, evals: order.length, skipped: Object.keys(I).filter(k => !(k in val)) };
  }
  const name = (I, k) => { const a = I[k]; return `${a.node.kind}${a.node.kind === 'B' ? '(' + a.node.digit + ')' : ''}#${a.node.id}.${a.name}`; };
  function analyse(str) { const T = tree(str), I = instances(T), F = dataflow(I), Z = lazy(I, T.id + '.val'); return { T, I, F, Z, value: F.val[T.id + '.val'] }; }
  const SAMPLE = '1101.01';
  VCS.attr = { RULES, tree, instances, dataflow, lazy, analyse, name, SAMPLE };

  VCS.defineTopic('attribute-grammars', {
    tagline: 'Give grammar symbols <b>attributes</b> and productions <b>semantic rules</b>: values flow <b>up</b> the tree (synthesized) and <b>down</b> (inherited). The rules wire a <b>functional graph</b> over the parse tree, evaluated by <b>data-flow passes</b> or <b>lazily on demand</b>. Watch “1101.01” become 13.25.',
    A: {
      what: 'An attribute grammar is a context-free grammar in which each symbol carries named attributes and each production carries semantic rules (axioms) defining some attributes in terms of others in the same production. Synthesized attributes are defined at a node from its children (information flows up, like the value of an expression); inherited attributes are defined at a node from its parent or siblings (information flows down or sideways, like the scale of a binary digit or a symbol table). For a given parse tree, the attribute instances and the rules form a functional graph: nodes are functions, edges carry values. If it is acyclic it can be evaluated in any topological order — data-flow analysis repeatedly evaluates every function whose inputs are ready, computing everything; lazy evaluation starts from the requested result, chases dependencies backwards with a stack and computes only what is needed. Attribute grammars specify static semantics: type checking, constant values, scope resolution and code generation, as in a compiler for a small language.',
      why: 'Parsing only checks form; meaning needs information that moves across the tree — declared types down to uses, computed types up to operators, addresses down to statements. Attribute grammars are the formal, modular way to say this, and the evaluation strategies explain how compilers organise their semantic passes.',
      problem: 'Specify and compute context-dependent properties of a program (values, types, scopes, code) on its parse tree.',
      where: 'Type checkers and semantic analysers, compiler generators (JastAdd, Silver, Eli), syntax-directed translation in yacc/bison actions, IDE features, document processing.',
      happens: 'Grammar + attributes + rules → parse tree → attribute instances → dependency graph → check acyclic → evaluate (data flow or lazy) → use the root’s attributes.',
      model: '<b>A relay of sticky notes on an org chart:</b> the director writes each manager’s budget share on a note passed down (inherited); each team writes its total spend on a note passed up (synthesized). Nobody can write a note until the notes it depends on have arrived — exactly the dependency graph.',
      outcomes: ['Define synthesized and inherited attributes.', 'Write semantic rules for a grammar.', 'Build the attribute dependency graph of a tree.', 'Evaluate by data-flow passes.', 'Evaluate lazily with a stack.', 'Recognise circularity and why acyclic graphs are needed.']
    },
    B: {
      title: 'What is 1101.01 in decimal?',
      story: 'The parse tree of 1101.01 has a list L of four bits before the point and a list of two after. Each bit’s value is 2 to the power of its scale — its position — but the position is not known at the bit: it depends on where the bit sits in its list. So scale is inherited: the integer list starts at scale 0 for its rightmost bit and increases leftwards (L₁.scale = L.scale + 1); the fraction list must start at −2, which needs its length, a synthesized attribute flowing up first. Once scales are known, values flow up and add: 8 + 4 + 0 + 1 + 0 + 0.25 = 13.25. Data-flow evaluation computes every attribute in a few passes; lazy evaluation starts from N.val and never computes the integer list’s length, because nothing needs it.',
      life: [['🗂️', 'Budget notes down an org chart', 'Inherited.'], ['🧾', 'Expense totals up the chart', 'Synthesized.'], ['🔢', 'Place value of a digit', 'Scale.'], ['🧪', 'Spreadsheet formulas recalculating', 'Functional graph.'], ['📞', 'Asking only for what you need', 'Lazy evaluation.']],
      tech: [['Synthesized', 'From children', ''], ['Inherited', 'From parent/siblings', ''], ['Semantic rule', 'Defines an attribute', ''], ['Dependency graph', 'Attribute instances + edges', ''], ['Evaluation order', 'Topological', '']],
      map: [['Note passed down', 'Inherited attribute', ''], ['Note passed up', 'Synthesized attribute', ''], ['Waiting for notes', 'Dependencies', ''], ['Only answering asked questions', 'Lazy evaluation', '']],
      reality: 'Production compilers rarely use a general attribute evaluator; they hand-code a few tree walks whose order matches the attribute dependencies (e.g. declarations pass, then types, then code). The theory tells you which walks are needed.'
    },
    C: {
      intro: 'Rules on productions; graph on trees.',
      math: `<div class="formula">X.a = f(Y₁.b₁, …, Yₖ.bₖ) &nbsp; for symbols of one production &nbsp;&nbsp; synthesized: X is the left side; inherited: X is on the right side</div>
        <div class="formula" style="font-size:1rem">value(1101.01) = Σ digitᵢ · 2^scaleᵢ = 8 + 4 + 1 + 0.25 = 13.25 &nbsp;&nbsp; evaluation order = any topological order of the dependency graph</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From attribute grammar to values', desc: 'The parser builds a tree; each node gets attribute instances; the semantic rules wire them into a functional graph; an evaluator computes them in a dependency-respecting order.',
        nodes: [['g', 10, 70, 170, 60, 'Attribute grammar', 'rules per production', 'slate'], ['t', 220, 70, 150, 60, 'Parse tree', 'from the parser', 'blue'], ['d', 410, 70, 200, 60, 'Dependency graph', 'functional graph', 'purple'], ['df', 650, 20, 200, 56, 'Data flow', 'passes, compute all', 'amber'], ['lz', 650, 120, 200, 56, 'Lazy', 'stack, compute needed', 'amber'], ['v', 890, 70, 190, 60, 'Attribute values', 'types, values, code', 'green']],
        edges: [['g', 'd', ''], ['t', 'd', ''], ['d', 'df', ''], ['d', 'lz', ''], ['df', 'v', ''], ['lz', 'v', '']]
      },
      legend: [['blue', 'Syntax'], ['purple', 'Dependencies'], ['amber', 'Evaluators'], ['green', 'Meaning']]
    },
    D: {
      intro: 'Type a binary numeral such as 1101.01. See its parse tree, the attributes each node carries and which way each one flows, watch the dependency graph evaluated pass by pass (data flow), then lazily from N.val with an explicit stack, and compare how many attributes each strategy computes.',
      whatif: 'Remove the fraction (1101): the fraction list’s length dependency disappears. Make the fraction long (1.0001): the scale of its first bit is −4, so 2⁻⁴ = 0.0625.',
      reality: 'Every attribute is computed by the semantic functions on a real tree; both evaluators run the same graph.'
    },
    E: [
      ['Parse tree', 'N, L lists, bits.', 'Where attributes live.', 'Tree', 'Numeral', 'Tree', 'Attributes.'],
      ['Attributes and rules', 'val, len (up); scale (down).', 'Flow directions.', 'Synthesized/inherited', 'Grammar rules', 'Instances', 'Graph.'],
      ['Dependency graph', 'Edges from inputs to outputs.', 'Order constraints.', 'Functional graph', 'Instances', 'DAG', 'Evaluate.'],
      ['Data-flow evaluation', 'Repeated passes; all attributes.', 'Simple, complete.', 'Forward propagation', 'DAG', 'All values', 'Lazy.'],
      ['Lazy evaluation', 'Stack from target; needed only.', 'Less work.', 'Demand-driven', 'Target', 'Needed values', 'Compare.'],
      ['Result and circularity', 'Root value; cycles forbidden.', 'Well-defined meaning.', 'Acyclicity', 'Values', '13.25', 'Semantics.']
    ],
    F: [
      { term: 'Attribute grammar', alias: ['attribute grammar', 'semantic rule', 'axiom', 'attribute', 'syntax directed definition'], def: 'A CFG whose symbols have attributes and whose productions have rules defining them.', purpose: 'Specify static semantics.', how: 'One rule per defined attribute per production.', example: 'L → L₁ B: L.val = L₁.val + B.val.', related: 'Transduction grammar', deep: '<p>Knuth introduced them in 1968 with exactly this binary-number example idea.</p>' },
      { term: 'Synthesized attribute', alias: ['synthesized attribute', 'synthesised attribute', 'bottom up attribute', 's-attributed'], def: 'Defined at a node from its children’s attributes.', purpose: 'Values, types flowing up.', how: 'Rule on the production where the symbol is on the left.', example: 'val, len.', related: 'Post-order', deep: '<p>S-attributed grammars can be evaluated during bottom-up parsing.</p>' },
      { term: 'Inherited attribute', alias: ['inherited attribute', 'top down attribute', 'l-attributed', 'context'], def: 'Defined at a node from its parent’s or siblings’ attributes.', purpose: 'Context flowing down.', how: 'Rule on the production where the symbol is on the right.', example: 'scale, symbol table.', related: 'Environment', deep: '<p>L-attributed grammars (inherited from the left only) can be evaluated in one left-to-right pass.</p>' },
      { term: 'Functional (dependency) graph', alias: ['dependency graph', 'functional graph', 'attribute dependency', 'topological order', 'circular attribute grammar', 'circularity'], def: 'Nodes are attribute functions; edges carry values between them for a given tree.', purpose: 'Determine evaluation order.', how: 'From each rule, edges from arguments to result.', example: 'L₂.len → L₂.scale.', related: 'Topological sort', deep: '<p>Cycles need fixed points or are rejected; testing circularity for all trees is exponential.</p>' },
      { term: 'Data-flow evaluation', alias: ['data flow evaluation', 'data flow analysis', 'passes', 'forward evaluation'], def: 'Repeat passes evaluating every function whose inputs are defined, until all are defined.', purpose: 'Simple complete evaluation.', how: 'Start from constants; no stack.', example: '1101.01: a handful of passes.', related: 'Lazy evaluation', deep: '<p>Computes all values, needed or not.</p>' },
      { term: 'Lazy evaluation', alias: ['lazy evaluation', 'demand driven', 'on demand', 'memoised attributes'], def: 'Start from the wanted attribute, push missing dependencies on a stack, compute when ready.', purpose: 'Compute only what is needed.', how: 'Depth-first backwards along edges.', example: 'Integer list length never computed.', related: 'Memoisation', deep: '<p>Uses stack space but can skip large parts of the graph.</p>' }
    ],
    G: function () {
      const At = VCS.attr, A = At.analyse(At.SAMPLE), nm = k => At.name(A.I, k);
      const bits = Object.keys(A.I).filter(k => A.I[k].node.kind === 'B' && A.I[k].name === 'scale').map(k => `${A.I[k].node.digit}·2^${A.F.val[k]}`);
      return {
        intro: `Numeral ${At.SAMPLE}; grammar N → L . L | L, L → L B | B, B → 0 | 1.`,
        steps: [
          ['Attribute instances', `<div class="calc">${Object.keys(A.I).length} instances: ${Object.keys(A.I).filter(k => A.I[k].kind === 'inh').length} inherited (scale), ${Object.keys(A.I).filter(k => A.I[k].kind === 'syn').length} synthesized (val, len)</div>`],
          ['Fraction scale needs a length', `<div class="calc">L₂.len = 2 → L₂.scale = −2 → bits get scales −1, −2</div>`],
          ['Digit values', `<div class="calc">${bits.join(' + ')}</div>`],
          ['Data flow', `<div class="calc">${A.F.passes.length} passes, ${A.F.evals} evaluations\n${A.F.passes.map((p, k) => `pass ${k + 1}: ${p.length}`).join(', ')}</div>`],
          ['Lazy', `<div class="calc">${A.Z.evals} evaluations, ${A.Z.trace.length} stack steps\nnever computed: ${A.Z.skipped.map(nm).join(', ')}</div>`],
          ['Result', `<div class="calc">N.val = <span class="hl">${A.value}</span></div>`]
        ],
        result: `<p>${At.SAMPLE}₂ = ${A.value}. Data flow evaluated all ${A.F.evals} attributes; lazy evaluation needed only ${A.Z.evals}.</p>`,
        interpret: 'The scale of the fraction part depends on a synthesized attribute (len) of the same list — information goes up and then back down, which a single top-down or bottom-up pass cannot do.',
        tryit: ['Value of 101.1?', '<div class="calc">4 + 0 + 1 + 0.5 = <span class="hl">5.5</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Synthesized vs inherited', head: ['', 'Synthesized', 'Inherited'], rows: [['Defined from', 'Children', 'Parent, siblings'], ['Flows', 'Up', 'Down / sideways'], ['Examples', 'Value, type of expression, code', 'Scale, symbol table, expected type'], ['Bottom-up parser friendly', 'Yes', 'Limited']] },
        { title: 'Evaluation strategies', head: ['', 'Data flow', 'Lazy'], rows: [['Starts at', 'Constants', 'Requested result'], ['Computes', 'Everything', 'Only needed'], ['Needs', 'Repeated passes', 'A stack'], ['Speed', 'Simple, may waste work', 'Faster when little is needed']] }
      ],
      choose: { options: ['Synthesized attribute', 'Inherited attribute', 'Both, two passes'], questions: [['Type of an expression from its operands', [3, 0, 1], [1, 0, 0], 'Up.'], ['Declared type of a variable passed to its uses', [0, 3, 1], [0, 1, 0], 'Down.'], ['Fraction digit scales that depend on the fraction’s length', [1, 1, 3], [0, 0, 1], 'Up then down.']] }
    },
    I: {
      adv: [['Declarative', 'Rules per production.'], ['Modular', 'Add attributes independently.'], ['Precise semantics', 'Formal specification.'], ['Automatic evaluation', 'Generators exist.']],
      dis: [['Can be verbose', 'Copy rules.'], ['Circularity', 'Hard to check.'], ['Performance', 'General evaluators slow.']],
      lim: [['Global information', 'Symbol tables via copying.'], ['Fixed points', 'Need extensions.'], ['Tool support', 'Niche.']],
      apps: [['Type checking', ''], ['Constant folding', ''], ['Code generation', ''], ['Compiler generators', '']]
    },
    J: {
      defs: [['Synthesized attribute', `Computed from ${kw('children')}.`], ['Inherited attribute', `Computed from ${kw('parent or siblings')}.`], ['Lazy evaluation', `Compute ${kw('only what is needed')}, on demand.`]],
      two: [['Why must the dependency graph be acyclic?', `<p>Otherwise ${kw('no evaluation order')} (no steady state).</p>`], ['Why is scale inherited?', `<p>It depends on the digit’s ${kw('position')}, known above it.</p>`], ['Data flow vs lazy?', `<p>Data flow computes ${kw('all')}; lazy only the ${kw('needed')}.</p>`]],
      five: [['Write attribute rules giving the decimal value of binary numerals with fractions.', '<p>See C.</p>'], ['Draw the dependency graph for 10.1 and give an evaluation order.', '<p>len up, scales down, vals up.</p>']],
      ten: [['Explain attribute grammars with synthesized and inherited attributes, build the functional graph for an example tree, and compare data-flow and lazy evaluation.', '<p>Definitions, rules, graph, both algorithms.</p>']],
      numerical: [['Value of 11.11₂?', '<div class="calc">2 + 1 + 0.5 + 0.25 = <span class="hl">3.75</span></div>'], ['Scale of the first fraction bit in x.0101?', '<div class="calc">−len + (len − 1) = <span class="hl">−1</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 2.</li><li>Rules: 3.</li><li>Graph: 3.</li><li>Evaluation: 2.</li></ul>',
      keywords: ['attribute', 'synthesized', 'inherited', 'semantic rule', 'dependency graph', 'functional graph', 'data flow', 'lazy', 'acyclic', 'scale']
    },
    K: [
      { t: 'mcq', q: 'An attribute computed from a node’s children is…', o: ['Inherited', 'Synthesized', 'Intrinsic', 'Circular'], a: 1, why: 'Flows up.', no: ['Flows down.', null, 'Leaf values.', 'No.'] },
      { t: 'num', q: 'Decimal value of 101.01₂?', a: 5.25, tol: 0.001, why: '4 + 1 + 0.25.' },
      { t: 'tf', q: 'True or false: lazy evaluation computes every attribute instance in the tree.', a: false, why: 'Only needed ones.' },
      { t: 'mcq', q: 'In the binary-number grammar, scale is…', o: ['Synthesized', 'Inherited', 'A terminal', 'Unused'], a: 1, why: 'From the parent.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'scn', q: 'A dependency graph has a cycle A.x → B.y → A.x. Then…', o: ['Any order works', 'There is no valid evaluation order', 'Lazy evaluation fixes it', 'Values are 0'], a: 1, why: 'No topological order.', no: ['No.', null, 'Loops forever.', 'Undefined.'] },
      { t: 'fill', q: 'Evaluating attributes by repeatedly computing every function whose inputs are ready is called ____ evaluation.', a: ['data flow', 'data-flow', 'dataflow'], why: 'Data flow.' },
      { t: 'num', q: 'What is the scale of the rightmost bit of the integer part?', a: 0, tol: 0, why: '2⁰.' },
      { t: 'order', q: 'Order the steps to compute attributes.', o: ['Parse to a tree', 'Create attribute instances', 'Build the dependency graph', 'Evaluate in topological order'], why: 'Pipeline.' },
      { t: 'match', q: 'Match.', o: [['val', 'Synthesized'], ['scale', 'Inherited'], ['len', 'Synthesized'], ['Lazy evaluation', 'Demand-driven']], why: 'Example.' },
      { t: 'mcq', q: 'Which evaluator needs an explicit stack?', o: ['Data flow', 'Lazy', 'Both', 'Neither'], a: 1, why: 'Chases dependencies backwards.', no: ['Passes.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: type checking can be expressed with attribute grammars.', a: true, why: 'Types are attributes.' }
    ],
    L: { scenario: 'Explain how a compiler can compute the decimal value of a binary literal with a fraction using an attribute grammar, and how its evaluator decides the order.', model: '<p>“Give L a <b>synthesized</b> length and value and B a <b>synthesized</b> value, and give both an <b>inherited</b> scale. Rules: integer list scale 0, fraction list scale −len; L₁.scale = L.scale + 1; B.val = 2^scale. For a tree these rules form a <b>functional graph</b>; it is <b>acyclic</b>, so any topological order works. A <b>data-flow</b> evaluator computes everything in passes; a <b>lazy</b> evaluator starts at N.val and uses a stack to compute only what is needed — it never computes the integer part’s length.”</p>', checklist: ['Synthesized vs inherited', 'Rules', 'Dependency graph', 'Acyclic', 'Data flow', 'Lazy'] },
    M: {
      myths: [['Attributes can only flow up.', 'Inherited ones flow down.', ''], ['Evaluation order is fixed by the grammar.', 'By the dependency graph of each tree.', ''], ['Lazy evaluation is always faster.', 'Uses stack; similar if all needed.', ''], ['Cycles are harmless.', 'No steady state in general.', ''], ['Attribute grammars are only theory.', 'They describe every semantic pass.', '']],
      sheet: { def: 'CFG + attributes + rules; values flow up (synthesized) and down (inherited).', flow: 'tree → instances → dependency graph → data flow / lazy → values', points: ['Synthesized: from children.', 'Inherited: from parent/siblings.', 'Acyclic ⇒ topological order.', 'Data flow computes all.', 'Lazy computes needed.'], keywords: ['synthesized', 'inherited', 'dependency', 'data flow', 'lazy'], formula: 'B.val = 2^B.scale' }
    }
  });
})();
