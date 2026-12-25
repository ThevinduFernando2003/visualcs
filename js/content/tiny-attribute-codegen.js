/* VisualCS content — code generation specified by an attribute grammar for the Tiny language: the AST of a repeat loop, inherited and synthesised attributes code, next and top, how each node type updates them, storage allocation on first assignment, the functional (dependency) graph of attribute evaluation, the generated stack-machine code, and its execution (sections A–M). Simulation: js/viz/tiny-attribute-codegen.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('tiny-attribute-codegen', {
    tagline: 'In <b>Tiny</b>, the code generator is an <b>attribute grammar</b>. Each node receives <b>next</b> (the address of the next instruction) and <b>top</b> (the stack depth) from its parent, adds instructions to <b>code</b>, and passes updated next and top on. A variable gets its storage cell from top at its first assignment.',
    A: {
      what: '<p><b>Tiny</b> is a minimal language with:</p><ul><li>program, assign, output, while, repeat;</li><li>expressions with + − = not and read;</li><li>integer literals and identifiers.</li></ul><p>Its AST nodes are written like &lt;program name stmts name&gt;, &lt;repeat body cond&gt; and &lt;+ e₁ e₂&gt;. Code generation is specified as an <b>attribute grammar</b> with three attributes that are threaded through the tree in evaluation order:</p><ul><li><b>code</b>: the growing file of stack-machine instructions;</li><li><b>next</b>: the address the next instruction will get;</li><li><b>top</b>: the stack depth at that point.</li></ul><p>Each rule says how a node transforms (code, next, top) on the way in to (code, next, top) on the way out. The rules for each node type:</p><ul><li><b>Literal n:</b> code ← gen(lit n); next + 1; top + 1.</li><li><b>Identifier x:</b> code ← gen(load lookup(x)); next + 1; top + 1.</li><li><b>&lt;+ e₁ e₂&gt;:</b> evaluate e₁, then e₂ with e₁’s outputs, then gen(add): next + 1, top − 1. The same pattern gives subtract and equal.</li><li><b>&lt;output e&gt;:</b> e, then print: top − 1.</li><li><b>&lt;assign x e&gt;:</b> evaluate e. If x is new, it is entered with address = top, so the value just computed stays put as its cell and no save is emitted. Otherwise gen(save lookup(x)) and top − 1.</li><li><b>&lt;repeat S e&gt;:</b> S, then e, then gen(iffalse next↓), jumping back to the address the loop started at.</li><li><b>&lt;while e S&gt;:</b> e, gen(iffalse ?), S, gen(goto next↓), and backpatch the iffalse to the address after the goto.</li><li><b>&lt;program&gt;:</b> starts with next = 1 and top = 0, and ends with gen(stop).</li></ul><p>For <code>program loop: assign j := 1; repeat output j; assign j := j + 2 until j = 7 end loop.</code> the attribute evaluation produces:</p><pre>1 lit 1      (j enters at cell 1)\n2 load 1\n3 print\n4 load 1\n5 lit 2\n6 add\n7 save 1\n8 load 1\n9 lit 7\n10 equal\n11 iffalse 2\n12 stop</pre><p>Running it prints 1, 3, 5. The <b>functional graph</b> (dependency graph) draws an arrow from each attribute instance to those computed from it. next and top flow left to right, down into each child and back up, so a single depth-first left-to-right walk evaluates everything: this is an <b>L-attributed</b> grammar. In exam answers you draw the AST, annotate each node with next↓/top↓ and next↑/top↑, and list the code generated at each node.</p>',
      why: 'An attribute grammar specifies a code generator declaratively, so its correctness can be checked rule by rule, and the dependency graph proves a one-pass evaluation order exists.',
      problem: 'Specify exactly what code each construct produces and where storage goes, without writing an ad-hoc generator.',
      where: 'Compiler specification, generator tools for attribute grammars, syntax-directed translation in parser generators.',
      happens: 'Parse → AST → for each node: inherit (next, top) → children → gen instructions → synthesise (next, top) → final code file.',
      model: '<b>A relay race with a logbook:</b> each runner (node) receives the logbook (code) and two numbers, the next free line (next) and how many items they are carrying (top). Each one writes their lines, updates both numbers and passes them to the next runner.',
      outcomes: ['Draw the AST of a Tiny program.', 'Explain the code, next and top attributes.', 'Apply the rules for each node type.', 'Allocate storage at the first assignment.', 'Draw the functional (dependency) graph.', 'Produce and run the generated code.']
    },
    B: {
      title: 'Odd numbers below seven',
      story: 'A compiler class was given Tiny’s attribute grammar and the loop program. They drew the AST first: program loop → ; → [assign j 1, repeat(; [output j, assign j (+ j 2)], = j 7)]. Then they walked it with next = 1 and top = 0. The literal 1 produced line 1 and raised top to 1. Because j was new, the assign entered j at cell 1 and generated no save. The repeat started at next = 2. output j produced load 1 and print (lines 2–3, top back to 1). The second assign produced load 1, lit 2, add and save 1 (lines 4–7). The test j = 7 produced load 1, lit 7, equal (lines 8–10). iffalse 2 closed the loop and stop finished at line 12. The stack machine printed 1, 3, 5 and stopped when j reached 7. Their dependency graph showed every arrow running left to right, so one pass was enough.',
      life: [['🏃', 'Relay race', 'Threaded attributes.'], ['📓', 'Shared logbook', 'code.'], ['🔢', 'Next line number', 'next.'], ['🎒', 'Items carried', 'top.'], ['🗺️', 'Who-needs-whom chart', 'Dependency graph.']],
      tech: [['Attribute-grammar tools', 'Generated evaluators', ''], ['Parser-generator actions', 'Syntax-directed', ''], ['Type checkers', 'Synthesised types', ''], ['Code generators', 'Inherited addresses', '']],
      map: [['Logbook', 'code', ''], ['Next line', 'next', ''], ['Items carried', 'top', ''], ['Passing on', 'Inherited → synthesised', '']],
      reality: 'Real code generators are usually hand-written tree walks, but they follow exactly this pattern of threading the next address and stack or register state.'
    },
    C: {
      intro: 'Rules for threading (next, top).',
      math: `<div class="formula">&lt;n&gt;: gen(lit n) · next↑ = next↓ + 1 · top↑ = top↓ + 1 &nbsp;&nbsp; &lt;x&gt;: gen(load lookup(x)) · same</div>
        <div class="formula">&lt;+ e₁ e₂&gt;: e₁(next↓, top↓) → e₂(next₁, top₁) → gen(add) · next↑ = next₂ + 1 · top↑ = top₂ − 1</div>
        <div class="formula">&lt;assign x e&gt;: x new → enter(x, top_e), no code · else gen(save lookup(x)), top − 1 &nbsp;&nbsp; &lt;repeat S e&gt;: S, e, gen(iffalse next↓)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'AST of the loop program', desc: 'Attributes flow left to right through the tree.',
        nodes: [['p', 450, 10, 200, 44, 'program loop', 'next 1, top 0', 'blue'], ['a', 150, 90, 220, 50, 'assign j 1', 'lines 1 · j → cell 1', 'green'], ['r', 600, 90, 240, 50, 'repeat', 'starts at 2', 'amber'], ['o', 380, 170, 200, 44, 'output j', '2–3', 'purple'], ['a2', 620, 170, 220, 44, 'assign j (j + 2)', '4–7', 'purple'], ['c', 880, 170, 200, 44, '= j 7 · iffalse 2', '8–11', 'red']],
        edges: [['p', 'a', ''], ['p', 'r', ''], ['r', 'o', ''], ['r', 'a2', ''], ['r', 'c', '']]
      },
      legend: [['green', 'Allocates'], ['amber', 'Loop'], ['red', 'Exit test']]
    },
    D: {
      intro: 'Walk the AST node by node: each step shows the node’s inherited next/top, the instructions it generates and its synthesised next/top, then run the code. The slider changes the loop’s step (j := j + k) and its end value.',
      whatif: 'With j := j + 2 until j = 8, what happens when the program runs? (j never equals 8.)',
      reality: 'Inherited attributes model context (addresses, environments); synthesised ones model results (types, code).'
    },
    E: [
      ['Tiny & AST', 'Small language, tree form.', 'Input.', '&lt;repeat S e&gt;', 'Source', 'AST', 'Attributes.'],
      ['Attributes', 'code, next, top.', 'Specify codegen.', 'next = 1, top = 0', 'AST', 'Threads', 'Rules.'],
      ['Expression rules', 'lit, load, ops.', 'Stack effects.', 'add: top − 1', 'Leaves/ops', 'Code', 'Statements.'],
      ['Statements', 'assign, output, repeat.', 'Storage, loops.', 'j at cell 1', 'Stmts', 'Code', 'Graph.'],
      ['Functional graph', 'Dependencies.', 'Evaluation order.', 'L-attributed', 'Rules', 'Order', 'Run.'],
      ['Run', 'Execute code.', 'Verify.', '1 3 5', 'Code', 'Output', 'Done.']
    ],
    F: [
      { term: 'Attribute grammar', alias: ['attribute grammar', 'attributed grammar', 'semantic rules'], def: 'A CFG with attributes on symbols and rules that compute them.', purpose: 'Specify semantics and codegen.', how: 'One rule set per production.', example: 'next↑ = next↓ + 1.', related: 'Inherited attribute', deep: '<p>Introduced by Knuth (1968).</p>' },
      { term: 'Inherited attribute', alias: ['inherited attribute', 'inherited', 'down attribute'], def: 'An attribute passed from parent or siblings to a node.', purpose: 'Context.', how: 'Flows down/right.', example: 'next↓, top↓.', related: 'Synthesised attribute', deep: '<p>Environments and addresses are inherited.</p>' },
      { term: 'Synthesised attribute', alias: ['synthesised attribute', 'synthesized attribute', 'synthesized', 'up attribute'], def: 'An attribute computed from a node’s children.', purpose: 'Results.', how: 'Flows up.', example: 'next↑, top↑, type.', related: 'Inherited attribute', deep: '<p>S-attributed grammars use only these.</p>' },
      { term: 'next attribute', alias: ['next', 'next attribute', 'next address', 'instruction counter'], def: 'The address the next generated instruction will occupy.', purpose: 'Jump targets.', how: '+1 per gen.', example: 'repeat starts at 2.', related: 'top attribute', deep: '<p>repeat records next↓ as its back-jump target.</p>' },
      { term: 'top attribute', alias: ['top', 'top attribute', 'stack depth'], def: 'The operand-stack depth at a point in the code.', purpose: 'Storage allocation.', how: '+1 push, −1 pop.', example: 'j entered at top = 1.', related: 'next attribute', deep: '<p>Variables are allocated where their first value sits.</p>' },
      { term: 'Functional graph', alias: ['functional graph', 'dependency graph', 'attribute dependency'], def: 'Arrows from each attribute to those computed from it.', purpose: 'Find an evaluation order.', how: 'Topological sort; cycles are errors.', example: 'next↑ of e₁ → next↓ of e₂.', related: 'L-attributed', deep: '<p>Acyclic ⇒ evaluable.</p>' },
      { term: 'L-attributed', alias: ['l-attributed', 'one-pass attribute grammar', 'left to right'], def: 'Inherited attributes depend only on the parent and left siblings.', purpose: 'One depth-first pass.', how: 'Left-to-right walk.', example: 'Tiny codegen.', related: 'Functional graph', deep: '<p>Fits recursive descent.</p>' }
    ],
    G: function () {
      const D = VCS.cd, g = D.tinyGen(D.tinyParse(D.TINY_LOOP)), r = D.runSM(g.code);
      return {
        intro: 'program loop: assign j := 1; repeat output j; assign j := j + 2 until j = 7 end loop.',
        steps: [
          ['Start', '<div class="calc">program: next↓ = 1, top↓ = 0</div>'],
          ['assign j := 1', `<div class="calc">lit 1 → next 2, top 1; j new → enter j at ${g.sym.j}; no save</div>`],
          ['repeat body', '<div class="calc">start = 2 · output j: load 1, print (2–3) · assign j: load 1, lit 2, add, save 1 (4–7)</div>'],
          ['until j = 7', '<div class="calc">load 1, lit 7, equal (8–10) · iffalse 2 (11)</div>'],
          ['Code', `<div class="calc">${g.code.map((c, k) => `${k + 1} ${c.join(' ')}`).join(' · ')}</div>`],
          ['Run', `<div class="calc">output ${r.out.join(' ')} in ${r.steps} steps</div>`]
        ],
        result: `<p>${g.code.length} instructions; j lives in cell ${g.sym.j}; output ${r.out.join(', ')}.</p>`,
        interpret: 'Every number in the code comes from threading next and top through the tree.',
        tryit: ['Why no save at line 1?', '<div class="calc">j is new: its cell <span class="hl">is</span> the stack slot holding 1</div>'],
        verify: { n: g.code.length, out: r.out, cell: g.sym.j, back: g.code[10][1] }
      };
    },
    H: {
      tables: [
        { title: 'Attribute rules', head: ['Node', 'Code', 'next↑', 'top↑'], rows: [['n', 'lit n', '+1', '+1'], ['x', 'load lookup(x)', '+1', '+1'], ['+ / − / =', 'e₁ e₂ op', '+1 after e₂', '−1'], ['output e', 'e print', '+1', '−1'], ['assign x e (new)', 'e', '—', 'unchanged (x at top)'], ['assign x e (old)', 'e save', '+1', '−1'], ['repeat S e', 'S e iffalse start', '+1', '−1']] },
        { title: 'Generated code', head: ['Addr', 'Instr', 'From'], rows: [['1', 'lit 1', 'assign j := 1'], ['2–3', 'load 1, print', 'output j'], ['4–7', 'load 1, lit 2, add, save 1', 'assign j := j + 2'], ['8–10', 'load 1, lit 7, equal', 'j = 7'], ['11', 'iffalse 2', 'repeat'], ['12', 'stop', 'program']] },
        { title: 'Attribute kinds', head: ['Kind', 'Direction', 'Tiny example'], rows: [['Inherited', 'Down / right', 'next↓, top↓'], ['Synthesised', 'Up', 'next↑, top↑'], ['Threaded', 'Both', 'code']] }
      ],
      choose: { options: ['Inherited', 'Synthesised', 'Threaded'], questions: [['The address where a node’s first instruction goes', [3, 0, 1], [1, 0, 0], 'next↓.'], ['The type of an expression', [0, 3, 0], [0, 1, 0], 'Up.'], ['The code file passed through every node', [0, 1, 3], [0, 0, 1], 'In and out.']] }
    },
    I: {
      adv: [['Declarative', 'Rule per construct.'], ['Checkable', 'Local correctness.'], ['Order proof', 'Dependency graph.'], ['Generator-friendly', 'Tools.']],
      dis: [['Verbose', 'Many attributes.'], ['Threading clutter', 'next/top everywhere.'], ['Cycles possible', 'Need checks.']],
      lim: [['Global optimisation', 'Awkward.'], ['Backpatching', 'Needs extra attributes.'], ['Learning curve', 'Notation.']],
      apps: [['Compiler specs', ''], ['Parser actions', ''], ['Type systems', ''], ['DSLs', '']]
    },
    J: {
      defs: [['Attribute grammar', `CFG + ${kw('attributes and rules')}.`], ['next / top', `${kw('Next address')} and ${kw('stack depth')}.`], ['Functional graph', `${kw('Dependencies')} between attribute instances.`]],
      two: [['Why is no save emitted for assign j := 1?', '<p>j is new; allocated at top.</p>'], ['What does repeat’s iffalse target?', '<p>next↓ of the repeat: 2.</p>'], ['Inherited vs synthesised?', '<p>Down vs up.</p>']],
      five: [['Draw the AST of the loop program.', '<p>program → ; → assign, repeat.</p>'], ['Give the rules for &lt;+ e₁ e₂&gt;.', '<p>e₁, e₂, add; top − 1.</p>']],
      ten: [['Draw the functional graph for the loop program and generate its stack-machine code using the attribute grammar.', '<p>12 instructions.</p>']],
      numerical: [['Instructions generated?', '<div class="calc"><span class="hl">12</span></div>'], ['iffalse target?', '<div class="calc"><span class="hl">2</span></div>'], ['Values printed?', '<div class="calc"><span class="hl">1 3 5</span></div>']],
      marks: '<ul class="mb-0"><li>AST: 2.</li><li>Graph: 4.</li><li>Code: 4.</li></ul>',
      keywords: ['attribute grammar', 'inherited', 'synthesised', 'code', 'next', 'top', 'functional graph', 'dependency graph', 'L-attributed', 'Tiny', 'storage allocation', 'repeat']
    },
    K: [
      { t: 'num', q: 'How many instructions does Tiny generate for the loop program?', a: 12, tol: 0, why: 'See listing.' },
      { t: 'num', q: 'What address does the repeat loop’s iffalse jump back to?', a: 2, tol: 0, why: 'next↓ of repeat.' },
      { t: 'mcq', q: 'For &lt;+ e₁ e₂&gt;, top↑ equals…', o: ['top after e₂ − 1', 'top↓ + 1', 'top↓', 'top after e₂ + 1'], a: 0, why: 'add pops 2, pushes 1.', no: [null, 'Net +1 overall, computed via e₂.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: next is an inherited attribute on the way into a node.', a: true, why: 'next↓.' },
      { t: 'tf', q: 'True or false: the first assignment to a new variable emits save.', a: false, why: 'Allocated at top.' },
      { t: 'fill', q: 'The graph of dependencies between attribute instances is the ____ graph.', a: ['functional', 'dependency', 'dependence'], why: 'Functional graph.' },
      { t: 'match', q: 'Match the node to its code.', o: [['literal 7', 'lit 7'], ['identifier j', 'load 1'], ['output e', 'print'], ['j = 7', 'equal']], why: 'Rules.' },
      { t: 'scn', q: 'The program uses until j = 8 with step 2. What happens?', o: ['Infinite loop (j skips 8)', 'Prints 1 3 5 7', 'Compile error', 'Prints nothing'], a: 0, why: 'Odd j never equals 8.', no: [null, 'No stop.', 'It compiles.', 'Body runs first.'] },
      { t: 'mcq', q: 'A grammar evaluable in one left-to-right depth-first pass is…', o: ['L-attributed', 'Ambiguous', 'Left-recursive', 'Context-sensitive'], a: 0, why: 'L-attributed.', no: [null, 'Grammar property.', 'Parsing.', 'Not that.'] },
      { t: 'order', q: 'Order the generated parts.', o: ['lit 1', 'load 1, print', 'load 1, lit 2, add, save 1', 'load 1, lit 7, equal', 'iffalse 2, stop'], why: 'Code.' }
    ],
    L: { scenario: 'Generate Tiny code with the attribute grammar.', model: '<p>“The AST is program → [assign j 1, repeat([output j, assign j (j + 2)], = j 7)]. Start with <b>next</b> = 1 and <b>top</b> = 0. lit 1 makes next 2 and top 1; j is new, so it is entered at cell 1 with no save. The repeat records start = 2. output j gives load 1, print. assign j gives load 1, lit 2, add, save 1. The condition gives load 1, lit 7, equal, then iffalse 2. The program ends with stop at 12. The <b>functional graph</b> has every arrow going left to right, so the grammar is <b>L-attributed</b>. The code prints 1 3 5.”</p>', checklist: ['AST', 'Start values', 'Leaf rules', 'Allocation', 'repeat target', 'Graph', 'Code', 'Run'] },
    M: {
      myths: [['Attribute grammars are only for types.', 'Code too.', ''], ['Every variable needs a save.', 'First assignment allocates.', ''], ['repeat tests at the top.', 'At the bottom.', ''], ['Attributes need many passes.', 'L-attributed: one.', ''], ['top is the program counter.', 'next is.', '']],
      sheet: { def: 'Codegen as threaded attributes.', flow: '(code, next, top)↓ → children → gen → (code, next, top)↑', points: ['lit/load: +1 +1.', 'op: +1, −1.', 'New var at top.', 'repeat → iffalse start.', 'L-attributed.', '12 instr → 1 3 5.'], keywords: ['attribute', 'next', 'top', 'functional graph'], formula: 'next↑ = next↓ + #gen' }
    }
  });
})();
