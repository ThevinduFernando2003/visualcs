/* VisualCS content — code generation for an abstract stack machine: the instruction set (lit, load, save, add, subtract, negate, not, equal, lessequal, read, print, goto, iffalse, iftrue, stop), variables as stack cells, translation schemes for expressions, assignment, if, while and for, the 15-instruction for-loop of program Two traced to output 1 2 3, and why stack code suits portable back ends (sections A–M). Simulation: js/viz/stack-machine-codegen.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('stack-machine-codegen', {
    tagline: 'An <b>abstract stack machine</b> needs no registers: operands are pushed, operators pop them and push the result, and jumps implement control flow. Code generation is a <b>post-order walk</b> of the tree: children first, then the operator. A <i>for</i> loop becomes initialise, test, <code>iffalse</code> exit, body, increment and <code>goto</code> test.',
    A: {
      what: '<p>A <b>stack machine</b> evaluates everything on an operand stack with a pointer <i>top</i>. Its instruction set is small:</p><ul><li><b>Push:</b> <code>lit n</code> pushes the constant n; <code>load a</code> pushes the value of stack cell a; <code>read</code> pushes the next input.</li><li><b>Pop:</b> <code>save a</code> pops into cell a; <code>print</code> pops and outputs.</li><li><b>Binary operators</b> pop two values and push one: <code>add</code>, <code>subtract</code>, <code>equal</code>, <code>lessequal</code>.</li><li><b>Unary operators</b> replace the top: <code>negate</code>, <code>not</code>.</li><li><b>Control flow:</b> <code>goto L</code>; <code>iffalse L</code> and <code>iftrue L</code> pop a boolean and jump; <code>stop</code> halts.</li></ul><p>Variables live in stack cells near the bottom, so the compiler allocates cell 1 for n, cell 2 for the next variable, and so on. Code generation follows translation schemes:</p><ul><li><b>Constant:</b> <code>lit c</code>.</li><li><b>Variable:</b> <code>load addr(x)</code>.</li><li><b>e₁ op e₂:</b> code(e₁), code(e₂), op. This is post-order, i.e. reverse Polish.</li><li><b>x := e:</b> code(e), <code>save addr(x)</code>.</li><li><b>if e then S:</b> code(e), <code>iffalse Lend</code>, code(S), Lend.</li><li><b>while e do S:</b> Ltest: code(e), <code>iffalse Lend</code>, code(S), <code>goto Ltest</code>, Lend.</li><li><b>for v = e₁ to e₂ do S:</b> code(e₁), <code>save v</code>; Ltest: <code>load v</code>, code(e₂), <code>lessequal</code>, <code>iffalse Lend</code>; code(S); <code>load v</code>, <code>lit 1</code>, <code>add</code>, <code>save v</code>, <code>goto Ltest</code>; Lend.</li></ul><p>For program Two (for n = 1 to 3 do writeln(n)) the code is 15 instructions: 1 lit 0 (allocate n) · 2 lit 1 · 3 save 1 · 4 load 1 · 5 lit 3 · 6 lessequal · 7 iffalse 15 · 8 load 1 · 9 print · 10 load 1 · 11 lit 1 · 12 add · 13 save 1 · 14 goto 4 · 15 stop. Running it prints 1, 2, 3 in 41 executed steps. Jump targets are often unknown when the jump is emitted. The generator <b>backpatches</b>: it emits <code>iffalse ?</code>, generates the body, then fills in the address. Stack code is compact and easy to generate, verify and interpret, which is why the JVM, .NET CIL, WebAssembly and many teaching compilers use it. A real back end may later map stack slots to registers.</p>',
      why: 'A stack machine separates “what to compute” from “which register”, so a code generator can be a simple tree walk and the result runs anywhere an interpreter exists.',
      problem: 'Turn a checked tree into executable instructions with correct control flow and storage.',
      where: 'JVM bytecode, .NET CIL, WebAssembly, Python bytecode, PostScript, calculators, teaching compilers.',
      happens: 'Decorated AST → allocate variable cells → post-order emit per scheme → backpatch jumps → run on the stack machine.',
      model: '<b>A plate stack in a canteen:</b> you can only use the top plates. To add two numbers you put both on, then the “add” worker takes two off and puts one back. Variables are plates glued to the bottom that you can copy (load) or overwrite (save).',
      outcomes: ['List the stack-machine instructions and their stack effect.', 'Generate code for expressions in post-order.', 'Translate assignment, if, while and for.', 'Backpatch forward jumps.', 'Trace execution and the stack.', 'Explain why VMs use stack code.']
    },
    B: {
      title: 'Program Two on the stack',
      story: 'After constraint analysis passed, the compiler allocated cell 1 for n (lit 0 reserves it) and walked the for statement. It emitted lit 1, save 1 for the start value. At the test label (4) it emitted load 1, lit 3, lessequal, then iffalse with a blank target. The body writeln(n) became load 1, print. The increment became load 1, lit 1, add, save 1, followed by goto 4. When the loop ended at address 15, the generator backpatched iffalse to 15 and emitted stop. The interpreter ran 41 steps and printed 1, 2, 3. A student changed the limit to 0. The first test 1 ≤ 0 was false, so the program jumped straight to stop and printed nothing. That is the correct semantics of a for loop.',
      life: [['🍽️', 'Plate stack', 'Push and pop.'], ['🧮', 'RPN calculator', 'Post-order.'], ['📬', 'Blank address', 'Backpatch.'], ['🔁', 'Loop back arrow', 'goto test.'], ['🛑', 'Stop sign', 'Halt.']],
      tech: [['JVM', 'Stack bytecode', ''], ['WebAssembly', 'Stack machine', ''], ['CPython', 'Stack VM', ''], ['.NET CIL', 'Evaluation stack', '']],
      map: [['Plate stack', 'Operand stack', ''], ['Glued plates', 'Variable cells', ''], ['Blank address', 'Backpatch', ''], ['Worker', 'Operator instruction', '']],
      reality: 'JIT compilers translate stack bytecode into register code at run time, so the stack is a portable interface rather than a speed limit.'
    },
    C: {
      intro: 'Post-order code and loop shape.',
      math: `<div class="formula">code(e₁ op e₂) = code(e₁) · code(e₂) · op · code(x := e) = code(e) · save a(x)</div>
        <div class="formula">for v = e₁ to e₂ do S → code(e₁) save v · L: load v · code(e₂) · lessequal · iffalse E · code(S) · load v · lit 1 · add · save v · goto L · E:</div>
        <div class="formula">program Two: 15 instructions · steps = 3 + 1 + 11 × 3 + 4 = 41 · output 1 2 3</div>`,
      diagram: {
        w: 1100, h: 220, title: 'for-loop control flow', desc: 'Test at the top, jump back at the bottom.',
        nodes: [['i', 10, 80, 180, 60, 'init', 'lit 1 · save 1', 'blue'], ['t', 240, 80, 220, 60, 'test (4–7)', 'n ≤ 3 ? iffalse 15', 'amber'], ['b', 510, 80, 180, 60, 'body (8–9)', 'load 1 · print', 'green'], ['inc', 740, 80, 200, 60, 'increment (10–14)', 'n := n + 1 · goto 4', 'purple'], ['e', 240, 170, 220, 44, 'stop (15)', '', 'red']],
        edges: [['i', 't', ''], ['t', 'b', 'true'], ['b', 'inc', ''], ['inc', 't', 'goto'], ['t', 'e', 'false']]
      },
      legend: [['amber', 'Test'], ['green', 'Body'], ['red', 'Exit']]
    },
    D: {
      intro: 'Step the stack machine through program Two’s code: the program counter moves, the stack grows and shrinks, and outputs appear. The slider changes the loop limit; with 0 the loop never runs.',
      whatif: 'How many steps does the program take with limit N? (3 + 1 + 11N + 4 … check the pattern.)',
      reality: 'Stack VMs often add superinstructions (load-add) to cut dispatch overhead.'
    },
    E: [
      ['Instruction set', 'Push, pop, operate, jump.', 'Target language.', 'lit, load, save, iffalse', 'Spec', 'ISA', 'Schemes.'],
      ['Expressions', 'Post-order.', 'Natural on stacks.', 'a + 1 → load, lit, add', 'Tree', 'Code', 'Statements.'],
      ['Statements', 'Assign, if, while.', 'Control flow.', 'iffalse L', 'Tree', 'Code', 'Loops.'],
      ['for loop', 'Init, test, body, increment.', 'Common pattern.', '15 instructions', 'for', 'Code', 'Backpatch.'],
      ['Backpatching', 'Fill forward targets.', 'One pass.', 'iffalse ? → 15', 'Holes', 'Addresses', 'Run.'],
      ['Execution', 'Trace stack and output.', 'Verify.', '41 steps, 1 2 3', 'Code', 'Output', 'Done.']
    ],
    F: [
      { term: 'Stack machine', alias: ['stack machine', 'abstract machine', 'operand stack', 'virtual machine'], def: 'A machine whose instructions take operands from and push results to a stack.', purpose: 'Simple code generation.', how: 'Push operands; operators pop and push.', example: 'JVM.', related: 'Post-order', deep: '<p>No register allocation needed.</p>' },
      { term: 'Post-order code generation', alias: ['post-order', 'postfix', 'reverse polish', 'rpn'], def: 'Emit code for children before the parent operator.', purpose: 'Matches stack evaluation.', how: 'Recursive tree walk.', example: 'a + b·c → a b c mul add.', related: 'Stack machine', deep: '<p>Evaluation order is fixed left to right.</p>' },
      { term: 'Backpatching', alias: ['backpatching', 'backpatch', 'forward jump', 'fix-up'], def: 'Emitting a jump with an unknown target and filling it in later.', purpose: 'Single-pass codegen.', how: 'Remember the instruction index.', example: 'iffalse ? → iffalse 15.', related: 'Labels', deep: '<p>Lists of holes can be merged for boolean short-circuits.</p>' },
      { term: 'iffalse', alias: ['iffalse', 'conditional jump', 'iftrue', 'branch'], def: 'Pop a boolean; jump if it is false.', purpose: 'Exit loops; skip branches.', how: 'pc := L when top = false.', example: 'iffalse 15.', related: 'goto', deep: '<p>iftrue is its mirror; repeat-until uses iffalse back to the top.</p>' },
      { term: 'Variable cell', alias: ['variable cell', 'stack address', 'storage allocation', 'save', 'load'], def: 'A fixed stack position holding a variable’s value.', purpose: 'Storage without registers.', how: 'load a / save a.', example: 'n in cell 1.', related: 'Declaration table', deep: '<p>Addresses come from the decorated AST.</p>' },
      { term: 'Translation scheme', alias: ['translation scheme', 'code template', 'syntax-directed translation'], def: 'A rule giving the code for each construct in terms of its parts.', purpose: 'Systematic codegen.', how: 'One template per node type.', example: 'while → test, iffalse, body, goto.', related: 'Attribute grammar', deep: '<p>Formalised by attribute grammars.</p>' },
      { term: 'Bytecode', alias: ['bytecode', 'intermediate code', 'portable code'], def: 'Compact instructions for a virtual machine.', purpose: 'Portability.', how: 'Interpret or JIT-compile.', example: 'Java .class files.', related: 'Stack machine', deep: '<p>Verified before running in the JVM.</p>' }
    ],
    G: function () {
      const D = VCS.cd, code = D.forLoop(3), r = D.runSM(code), r0 = D.runSM(D.forLoop(0));
      return {
        intro: 'Generate and run the code for: var n integer; for n = 1 to 3 do writeln(n).',
        steps: [
          ['Allocate', '<div class="calc">n → cell 1 (lit 0 reserves it)</div>'],
          ['Code', `<div class="calc">${code.map((c, k) => `${k + 1} ${c.join(' ')}`).join(' · ')}</div>`],
          ['Backpatch', '<div class="calc">iffalse emitted at 7 with a hole; body ends at 14; patch → iffalse 15</div>'],
          ['Run', `<div class="calc">steps ${r.steps}; output ${r.out.join(' ')}</div>`],
          ['Edge case', `<div class="calc">limit 0 → steps ${r0.steps}; output [${r0.out.join(' ')}]</div>`]
        ],
        result: `<p>${code.length} instructions; the loop body runs three times and the program halts after ${r.steps} steps.</p>`,
        interpret: 'Testing at the top makes a zero-trip loop correct.',
        tryit: ['Steps with limit N?', '<div class="calc">3 + 1 + 11N + 4 = <span class="hl">11N + 8</span> → N = 3: 41</div>'],
        verify: { n: code.length, out: r.out, steps: r.steps, steps0: r0.steps, out0: r0.out.length }
      };
    },
    H: {
      tables: [
        { title: 'Instruction set', head: ['Instruction', 'Stack effect'], rows: [['lit n', 'push n'], ['load a', 'push cell a'], ['save a', 'pop into cell a'], ['add / subtract', 'pop 2, push result'], ['equal / lessequal', 'pop 2, push boolean'], ['negate / not', 'replace top'], ['read / print', 'push input / pop to output'], ['goto L', '—'], ['iffalse / iftrue L', 'pop boolean, maybe jump'], ['stop', 'halt']] },
        { title: 'Translation schemes', head: ['Construct', 'Code'], rows: [['e₁ op e₂', 'code(e₁) code(e₂) op'], ['x := e', 'code(e) save a(x)'], ['if e then S', 'code(e) iffalse E; code(S); E:'], ['while e do S', 'L: code(e) iffalse E; code(S) goto L; E:'], ['repeat S until e', 'L: code(S) code(e) iffalse L']] },
        { title: 'Stack vs register code', head: ['Aspect', 'Stack', 'Register'], rows: [['Generation', 'Simple', 'Needs allocation'], ['Code size', 'Small', 'Larger'], ['Speed (interpreted)', 'More instructions', 'Fewer'], ['Use', 'VMs', 'Native code']] }
      ],
      choose: { options: ['Stack code', 'Register code', 'Either'], questions: [['A portable VM for many platforms', [3, 0, 1], [1, 0, 0], 'Bytecode.'], ['Maximum native speed on one CPU', [0, 3, 1], [0, 1, 0], 'Registers.'], ['A teaching compiler’s first back end', [3, 1, 1], [1, 0, 0], 'Simplest.']] }
    },
    I: {
      adv: [['Simple generator', 'Tree walk.'], ['Compact', 'Few operand fields.'], ['Portable', 'Any interpreter.'], ['Verifiable', 'Stack depth checks.']],
      dis: [['More instructions', 'Loads and stores.'], ['Interpretation overhead', 'Dispatch.'], ['Hides registers', 'JIT must recover.']],
      lim: [['No sharing of temporaries', 'Recompute or reload.'], ['Fixed evaluation order', 'Left to right.'], ['Deep expressions', 'Stack depth.']],
      apps: [['JVM', ''], ['WebAssembly', ''], ['CPython', ''], ['Teaching compilers', '']]
    },
    J: {
      defs: [['Stack machine', `Operands ${kw('pushed and popped')} on a stack.`], ['Backpatching', `Filling a ${kw('forward jump target')} later.`], ['Post-order codegen', `${kw('Children first')}, then the operator.`]],
      two: [['Give the code for x := a + 1.', '<p>load a(a); lit 1; add; save a(x).</p>'], ['What does iffalse do?', '<p>Pops a boolean; jumps if false.</p>'], ['Why backpatch?', '<p>Target unknown when the jump is emitted.</p>']],
      five: [['Write the translation scheme for while.', '<p>L: code(e); iffalse E; code(S); goto L; E:</p>'], ['Trace the first iteration of program Two.', '<p>Stack and output.</p>']],
      ten: [['Generate stack-machine code for program Two with the given instruction set and explain each instruction.', '<p>15 instructions.</p>']],
      numerical: [['Instructions for program Two?', '<div class="calc"><span class="hl">15</span></div>'], ['Steps executed?', '<div class="calc"><span class="hl">41</span></div>'], ['Steps with limit 0?', '<div class="calc"><span class="hl">8</span></div>']],
      marks: '<ul class="mb-0"><li>Allocation: 1.</li><li>Loop code: 6.</li><li>Explanation: 3.</li></ul>',
      keywords: ['stack machine', 'operand stack', 'lit', 'load', 'save', 'iffalse', 'goto', 'post-order', 'backpatching', 'translation scheme', 'bytecode', 'variable cell']
    },
    K: [
      { t: 'num', q: 'How many instructions does the for-loop code for program Two have (including allocation and stop)?', a: 15, tol: 0, why: 'See the listing.' },
      { t: 'num', q: 'How many steps does the stack machine execute for program Two with limit 3?', a: 41, tol: 0, why: '11N + 8.' },
      { t: 'mcq', q: 'Code for a − b on a stack machine is…', o: ['load a, load b, subtract', 'subtract, load a, load b', 'load b, load a, subtract', 'lit a − b'], a: 0, why: 'Post-order.', no: [null, 'Pre-order.', 'Wrong order.', 'Not constant.'] },
      { t: 'tf', q: 'True or false: iffalse pops its operand.', a: true, why: 'Consumes the boolean.' },
      { t: 'tf', q: 'True or false: a for loop tested at the top can run zero times.', a: true, why: 'Limit 0.' },
      { t: 'fill', q: 'Filling in a forward jump target after generating the body is called ____.', a: ['backpatching', 'backpatch'], why: 'Backpatching.' },
      { t: 'match', q: 'Match the instruction to its effect.', o: [['lit n', 'Push constant'], ['load a', 'Push variable'], ['save a', 'Pop into variable'], ['print', 'Pop to output']], why: 'ISA.' },
      { t: 'scn', q: 'You need one back end that runs on phones, servers and browsers. Which target?', o: ['Stack bytecode + VM', 'x86 machine code', 'ARM machine code', 'Source code'], a: 0, why: 'Portable.', no: [null, 'One CPU.', 'One CPU.', 'Not compiled.'] },
      { t: 'mcq', q: 'In program Two, iffalse 15 jumps when…', o: ['n > 3', 'n ≤ 3', 'n = 0', 'Always'], a: 0, why: 'lessequal is false.', no: [null, 'Continues.', 'Not the test.', 'Conditional.'] },
      { t: 'order', q: 'Order the for-loop code parts.', o: ['Initialise n', 'Test n ≤ limit', 'Body', 'Increment', 'goto test'], why: 'Shape.' }
    ],
    L: { scenario: 'Generate stack code for a for loop.', model: '<p>“Allocate n in cell 1. <b>Initialise</b> with lit 1, save 1. At the <b>test</b> label: load 1, lit 3, lessequal, <b>iffalse</b> exit (backpatched to 15). <b>Body</b>: load 1, print. <b>Increment</b>: load 1, lit 1, add, save 1, then <b>goto</b> the test. Exit: stop. Expressions use <b>post-order</b>. The code is 15 instructions and runs in 41 steps, printing 1 2 3. With limit 0 it prints nothing. Stack code is simple to generate and portable, which is why virtual machines use it.”</p>', checklist: ['Allocate', 'Init', 'Test', 'iffalse', 'Body', 'Increment', 'goto', 'Backpatch'] },
    M: {
      myths: [['Stack machines are slow by nature.', 'JITs map them to registers.', ''], ['for tests at the bottom.', 'Top, so zero trips work.', ''], ['Jumps need two passes.', 'Backpatching.', ''], ['Variables need registers.', 'Stack cells.', ''], ['Operator first.', 'Operands first.', '']],
      sheet: { def: 'Generate post-order code for a stack VM.', flow: 'AST → allocate → emit → backpatch → run', points: ['Push, operate, pop.', 'e₁ e₂ op.', 'x := e → e save.', 'while: test, iffalse, body, goto.', 'Backpatch holes.', '15 instr, 41 steps.'], keywords: ['stack', 'post-order', 'iffalse', 'backpatch'], formula: 'steps = 11N + 8' }
    }
  });
})();
