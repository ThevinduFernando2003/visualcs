/* VisualCS content — program analysis: from source text to tokens, parse trees and abstract syntax trees, then control-flow graphs, basic blocks, dominator and post-dominator trees, natural loops, control and data dependence, reaching definitions and liveness, call graphs, expression DAGs, three-address code, cyclomatic complexity and translation to pseudocode, all computed live by the VCS.codelab engine (sections A–M). Simulation: js/viz/program-analysis-graphs.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const BS = `def binary_search(arr, target):
    lo, hi = 0, len(arr) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`;
  const CSE = `int area(int a, int b, int c, int d) {
    int x = a + b;
    int y = (a + b) * c;
    int z = (a + b) * c - d;
    a = x * y;
    int w = (a + b) * c;
    return z + w;
}`;
  const BUGS = `int score(int a[], int n, int key) {
    int count, best;
    int unused = 42;
    for (int i = 0; i < n; i++) {
        if (a[i] < 0) continue;
        if (a[i] == key) count++;
        if (a[i] > 100) break;
    }
    best = count * 2;
    best = count + 1;
    return best;
    printf("never runs");
}`;
  VCS.pag = { BS, CSE, BUGS };

  VCS.defineTopic('program-analysis-graphs', {
    tagline: 'A program is text to you, but a <b>tree</b> and a set of <b>graphs</b> to a compiler. The tokens become a parse tree, then an abstract syntax tree, and from that come the control-flow graph, dominators, data-flow facts, the call graph and three-address code. The <a href="../../code-lab.html">Code Lab</a> builds all of them from any code you paste.',
    A: {
      what: '<p><b>Program analysis</b> answers questions about code without running it: which statements can run after which, which values reach which uses, which routines call which, and how complex each routine is. It starts with the front end of a compiler. The <b>lexer</b> turns characters into <b>tokens</b>. The <b>parser</b> checks them against a context-free grammar and builds a <b>parse tree</b>, where every interior node is a grammar rule. Most of that tree is scaffolding, so the parser usually builds an <b>abstract syntax tree (AST)</b> instead: operators and statements are nodes, operands are children, and brackets, semicolons and keywords are gone. Python, C, Java, JavaScript and pseudocode all reduce to the same kinds of AST nodes, which is what makes analysis and translation possible.</p><p>From the AST come the graphs. The <b>control-flow graph (CFG)</b> has a node per statement or test and an edge for each possible next step; merging straight-line runs gives <b>basic blocks</b>. On the CFG, node d <b>dominates</b> n if every path from the entry to n goes through d. An edge whose target dominates its source is a <b>back edge</b>, and each one defines a <b>natural loop</b>. <b>Post-dominators</b> are the same idea on the reversed graph, and they give <b>control dependence</b>: which decision controls whether a statement runs. <b>Data-flow analysis</b> solves equations over the CFG. <b>Reaching definitions</b> gives def–use chains (the <b>data dependence graph</b>). <b>Liveness</b> finds dead stores. Control and data dependence together form the <b>program dependence graph (PDG)</b>. Across routines, the <b>call graph</b> shows who calls whom, and its cycles are recursion. Inside a block, a <b>DAG</b> shares common subexpressions. Finally the code is lowered to <b>three-address code</b>, the form an optimiser and code generator work on.</p>',
      why: 'Every compiler, linter, IDE refactoring, test-coverage tool, security scanner and decompiler is built from these trees and graphs. Exam questions also ask you to draw them by hand from a code fragment.',
      problem: 'Turn source text into structures that answer "what can happen next?", "where did this value come from?" and "who calls whom?", exactly and automatically, for any program.',
      where: 'Compiler front and middle ends (GCC, LLVM, javac, V8), static analysers and linters (ESLint, Pylint, SonarQube, CodeQL), IDE features (go to definition, rename, unreachable-code warnings), test-coverage and mutation tools, program slicing, decompilers, plagiarism detectors, and code-to-pseudocode translators.',
      happens: 'Characters → tokens → parse tree → AST → CFG and basic blocks → dominators, loops and post-dominators → control dependence → reaching definitions and liveness → def–use and program dependence graphs → call graph → DAGs and three-address code → optimisation or translation.',
      model: '<b>A building survey:</b> the tokens are the bricks, the parse tree is every rule the architect followed, and the AST is the floor plan with the scaffolding removed. The CFG is the corridors (where you can walk next), dominators are the doors you cannot avoid on the way in, data dependence is the plumbing (which tap is fed by which tank), and the call graph is which department phones which.',
      outcomes: ['Tokenise a line of code and draw its parse tree and AST.', 'Draw the CFG and basic blocks of a routine with if, while, for, break and continue.', 'Compute cyclomatic complexity three ways.', 'Find dominators, back edges and natural loops.', 'Derive control dependences from post-dominators.', 'Compute reaching definitions and liveness, and spot dead stores and uninitialised uses.', 'Build a call graph and a basic-block DAG.', 'Translate code to three-address code and to pseudocode.']
    },
    B: {
      title: 'The bug the compiler found before the tests did',
      story: 'A developer writes a scoring routine in C. It declares <code>count</code> and <code>best</code>, sets an unused variable to 42, loops over an array with <code>continue</code> and <code>break</code>, then assigns <code>best</code> twice and returns. The tests pass on their machine. The static analyser in the CI pipeline flags four problems anyway. Reaching definitions shows that the "no value yet" definition of <code>count</code> at the entry reaches <code>count++</code>, so <code>count</code> is never initialised. Liveness shows that <code>unused</code> and the first value of <code>best</code> are never read (dead stores). A statement after <code>return</code> has no path from the entry (unreachable). The CFG also gives a cyclomatic complexity of 5, so at least five test cases are needed to cover every branch. Paste the routine into the Code Lab (example "Data-flow bugs to find") and the same warnings appear, each one tied to its line.',
      life: [['🧭', 'Sat-nav route graph', 'Like a CFG: junctions are decisions, roads are edges.'], ['🚪', 'Airport security', 'Every path to the gate passes it: a dominator.'], ['🚰', 'Plumbing', 'Which tank feeds which tap: def–use chains.'], ['☎️', 'Office phone log', 'Who calls whom: a call graph.'], ['🧱', 'Flat-pack instructions', 'Numbered steps with "go to step 7": three-address code.']],
      tech: [['🛠️', 'Compilers', 'GCC, Clang/LLVM and javac build ASTs, CFGs and SSA from dominance frontiers.'], ['🔎', 'Linters and scanners', 'ESLint, Pylint and CodeQL query ASTs and data flow.'], ['🧪', 'Coverage and testing', 'Branch coverage is defined on the CFG; V(G) bounds the tests.'], ['✂️', 'Program slicing', 'Follow the PDG backwards from a statement to find all code that affects it.'], ['🔁', 'Transpilers', 'Babel and TypeScript parse to an AST, transform it and print code again.']],
      map: [['Tokens', 'Lexer'], ['Parse tree / AST', 'Parser'], ['CFG, blocks', 'Control flow'], ['Dominators, loops, CDG', 'Control structure'], ['RD, liveness, DDG, PDG', 'Data flow'], ['Call graph, TAC', 'Whole program and back end']],
      reality: 'Real compilers work on the AST and then on an intermediate representation such as LLVM IR in SSA form, whose φ-functions are placed using exactly the dominance frontiers drawn here.'
    },
    C: {
      intro: 'One AST feeds every analysis; the CFG is the hub for control and data flow.',
      math: `<div class="formula">V(G) = E − N + 2P = (number of binary decisions) + 1 = number of bounded regions + 1 (planar CFG)</div>
        <div class="formula">d dom n ⇔ every entry → n path contains d · back edge u → h ⇔ h dom u · natural loop = h ∪ {nodes reaching u without h}</div>
        <div class="formula">Reaching definitions: OUT[B] = gen[B] ∪ (IN[B] − kill[B]), IN[B] = ∪<sub>P ∈ pred(B)</sub> OUT[P]</div>
        <div class="formula">Liveness: IN[B] = use[B] ∪ (OUT[B] − def[B]), OUT[B] = ∪<sub>S ∈ succ(B)</sub> IN[S]</div>
        <div class="formula">n is control dependent on a ⇔ some edge a → s has n post-dominating s, and n does not post-dominate a</div>`,
      diagram: {
        w: 1100, h: 240, title: 'From characters to graphs', desc: 'The front end builds one tree; the analyses build graphs from it.',
        nodes: [['src', 10, 90, 110, 56, 'Source', 'any language', 'slate'], ['tok', 150, 90, 110, 56, 'Tokens', 'lexer', 'blue'], ['pt', 290, 20, 130, 56, 'Parse tree', 'grammar rules', 'blue'], ['ast', 290, 160, 130, 56, 'AST', 'meaning only', 'blue'], ['cfg', 460, 90, 130, 56, 'CFG', 'blocks, loops', 'amber'], ['dom', 630, 10, 150, 56, 'Dominators', 'post-dom, CDG', 'amber'], ['df', 630, 90, 150, 56, 'Data flow', 'RD, liveness, DDG', 'green'], ['cg', 630, 170, 150, 56, 'Call graph', 'recursion', 'purple'], ['pdg', 820, 50, 130, 56, 'PDG', 'slicing', 'green'], ['tac', 820, 150, 130, 56, 'Three-address', 'DAG, quads', 'red'], ['out', 980, 100, 110, 56, 'Output', 'optimise, translate', 'slate']],
        edges: [['src', 'tok', ''], ['tok', 'pt', ''], ['tok', 'ast', ''], ['pt', 'ast', 'simplify'], ['ast', 'cfg', ''], ['ast', 'cg', ''], ['cfg', 'dom', ''], ['cfg', 'df', ''], ['dom', 'pdg', ''], ['df', 'pdg', ''], ['cfg', 'tac', ''], ['pdg', 'out', ''], ['tac', 'out', '']]
      },
      legend: [['blue', 'Syntax (front end)'], ['amber', 'Control flow'], ['green', 'Data flow'], ['purple', 'Whole program'], ['red', 'Back end']]
    },
    D: {
      intro: 'Pick one of three programs (Python binary search, CLRS insertion sort in pseudocode, a buggy C routine) and step through its tokens, parse tree, AST, CFG, basic blocks, dominator tree, control dependence, data dependence, call graph and three-address code. Every picture is computed live by the same engine as the Code Lab.',
      whatif: 'Delete the <code>else</code> branch of the binary search in the Code Lab. Which loop disappears, and what happens to V(G) and to the dominator tree?',
      reality: 'The engine handles the common statement forms of each language, not every corner of every grammar. When a line cannot be parsed, it becomes a ⚠ node and the rest is still analysed.'
    },
    E: [
      ['Lexing and parsing', 'Tokens, then a parse tree from the grammar.', 'Syntax first.', 'a + b * c', 'Characters', 'Parse tree', 'AST.'],
      ['Abstract syntax tree', 'Keep operators and operands, drop scaffolding.', 'One tree for all languages.', 'while → cond, body', 'Parse tree', 'AST', 'CFG.'],
      ['Control flow', 'Statements as nodes, next steps as edges; blocks.', 'What can happen next.', 'if / while / break', 'AST', 'CFG, V(G)', 'Dominators.'],
      ['Dominators and dependence', 'Unavoidable nodes, loops, control dependence.', 'Structure of the flow.', 'back edge 8 → 3', 'CFG', 'Trees, loops, CDG', 'Data flow.'],
      ['Data flow', 'Reaching definitions, liveness, def–use chains.', 'Where values come from.', 'lo defined at 2 and 8', 'CFG + defs/uses', 'DDG, warnings', 'Whole program.'],
      ['Whole program and back end', 'Call graph, DAG, three-address code, translation.', 'Calls and lowering.', 'fib → fib', 'All routines', 'Call graph, TAC', 'Done.']
    ],
    F: [
      { term: 'Token and lexer', alias: ['token', 'tokens', 'lexer', 'scanner', 'lexical analysis', 'lexeme', 'indent token', 'dedent token'], def: 'A token is a classified piece of text (keyword, identifier, number, string, operator); the lexer produces the token stream from characters.', purpose: 'Give the parser units instead of characters.', how: 'Regular expressions / a DFA, longest match first; indentation languages emit INDENT and DEDENT.', example: '<code>mid = (lo + hi) // 2</code> → id = ( id + id ) // num.', related: 'Lexical analysis', deep: '<p>Comments and white space are dropped here. Python and CLRS pseudocode use indentation for blocks, so the lexer turns changes in indentation into INDENT and DEDENT tokens that play the role of { and }.</p>' },
      { term: 'Parse tree vs AST', alias: ['parse tree', 'concrete syntax tree', 'cst', 'derivation tree', 'abstract syntax tree', 'ast', 'syntax tree'], def: 'A parse tree records every grammar rule used (interior nodes are nonterminals, leaves are tokens). An AST keeps only the operators, operands and statements.', purpose: 'Parse tree proves the derivation; the AST is what later phases use.', how: 'Recursive descent or LR parsing builds one while checking the grammar.', example: 'a + b * c: parse tree has 13 nodes (E, T, F chains); the AST has 5.', related: 'Grammars', deep: '<p>Precedence lives in the grammar levels: E for + and −, T for × and ÷, F for factors. The yield of a parse tree (its leaves left to right) is the original expression.</p>' },
      { term: 'Control-flow graph', alias: ['control flow graph', 'control-flow graph', 'cfg', 'flow graph', 'flowchart', 'back edge'], def: 'A directed graph whose nodes are statements or basic blocks and whose edges are the possible transfers of control, with one entry and one exit.', purpose: 'Basis of every flow analysis and of coverage.', how: 'Sequence: chain; if: branch and join; loops: test with a back edge; break and continue jump to the loop exit or test.', example: 'Binary search: 11 nodes, 13 edges.', related: 'Basic block', deep: '<p>Nodes with no path from the entry are unreachable code. A return or throw jumps to the exit node.</p>' },
      { term: 'Basic block', alias: ['basic block', 'basic blocks', 'leader', 'leaders', 'straight-line code'], def: 'A maximal sequence of statements entered only at the first and left only at the last.', purpose: 'The unit of local optimisation and of most CFG drawings.', how: 'Leaders: the first statement, every jump target, every statement after a jump; a block runs from a leader to the next leader.', example: 'mid ← (lo + hi) div 2 and the test arr[mid] = target form one block.', related: 'CFG', deep: '<p>Inside a block, value numbering builds a DAG that shares common subexpressions; across blocks, global data-flow analysis is needed.</p>' },
      { term: 'Dominator', alias: ['dominator', 'dominators', 'dominator tree', 'immediate dominator', 'idom', 'post-dominator', 'postdominator', 'dominance frontier', 'natural loop'], def: 'd dominates n if every path from the entry to n passes through d; the immediate dominator is the closest strict one. Post-dominance is the same on the reversed graph towards the exit.', purpose: 'Find loops, place SSA φ-functions, derive control dependence.', how: 'Iterate idom(n) = intersection of the predecessors\' dominators in reverse post-order (Cooper–Harvey–Kennedy) until nothing changes.', example: 'In binary search the loop test (node 3) dominates the whole body; back edges 8 → 3 and 9 → 3 give one natural loop.', related: 'SSA', deep: '<p>The dominance frontier of d is where d\'s dominance stops: the join points just outside its region. That is exactly where an SSA compiler inserts φ-functions.</p>' },
      { term: 'Data-flow analysis', alias: ['data flow analysis', 'data-flow analysis', 'reaching definitions', 'liveness', 'live variables', 'def-use chain', 'def–use chain', 'dead store', 'uninitialised', 'uninitialized'], def: 'Solving set equations over the CFG to a fixed point: reaching definitions (forward, union), liveness (backward, union) and others.', purpose: 'Def–use chains, dead-store and uninitialised-use warnings, register allocation, optimisation.', how: 'gen/kill (or use/def) per node; iterate IN and OUT until no set changes.', example: 'lo reaches the loop test from node 2 and from node 8 (lo ← mid + 1).', related: 'Program dependence graph', deep: '<p>A definition that is not live after the node is a dead store. If the "no value yet" pseudo-definition at the entry reaches a use, the variable may be used uninitialised.</p>' },
      { term: 'Call graph and three-address code', alias: ['call graph', 'recursion', 'strongly connected component', 'three-address code', 'three address code', 'tac', 'quadruple', 'quadruples', 'intermediate code', 'dag'], def: 'A call graph has a node per routine and an edge per call; three-address code is a linear IR with at most one operator per instruction, temporaries and labelled jumps.', purpose: 'Inter-procedural analysis; the input to optimisation and code generation.', how: 'Call graph: scan each body for calls. TAC: walk the AST, giving each subexpression a temporary and each control structure labels and jumps.', example: 'is_even ⇄ is_odd is one recursive SCC; (lo + hi) // 2 → t3 = lo + hi; mid = t3 // 2.', related: 'Code generation', deep: '<p>Conditions with and/or become short-circuit jumps. Quadruples store each instruction as (op, arg1, arg2, result).</p>' }
    ],
    G: function () {
      const CL = VCS.codelab, A = CL.analyze(BS, 'py'), U = A.units[0], c = U.ctrl, F = U.flow;
      const ast = CL.astTree(A.parsed.body); let an = 0; (function w(t) { an++; t.kids.forEach(w); })(ast);
      const pt = CL.parseTree(CL.parse('a + b * c', 'pseudo').body[0].e);
      const T = CL.tac(U.unit), kinds = A.parsed.tokens.reduce((m, t) => (m[t.t] = (m[t.t] || 0) + 1, m), {});
      const B = CL.analyze(CSE, 'c'), BU = B.units[0], big = BU.bb.blocks.reduce((a, b) => b.nodes.length > a.nodes.length ? b : a), D = CL.exprDAG(BU.cfg, BU.bb, big.id);
      const W = CL.analyze(BUGS, 'c').units[0];
      const real = U.bb.blocks.filter(b => b.name !== 'ENTRY' && b.name !== 'EXIT').length;
      const L = c.loops[0];
      return {
        intro: 'Analyse the Python binary search on the right of the Code Lab: tokens, parse tree, AST, CFG, dominators, data flow and three-address code.',
        steps: [
          ['Tokens', `<div class="calc">${A.parsed.tokens.length - 1} tokens: ${kinds.id} identifiers and keywords, ${kinds.op} operators and punctuation, ${kinds.num} numbers, ${kinds.nl} newlines, ${kinds.indent} INDENT and ${kinds.dedent} DEDENT</div>`],
          ['Parse tree of a + b * c', `<div class="calc">${pt.count} nodes, start symbol ${pt.start}, yield “${pt.yield}”: × sits lower than +, so it binds tighter</div>`],
          ['AST', `<div class="calc">${an} nodes for the whole function (Program → Function → Params, Block → Assign, While, Return …)</div>`],
          ['CFG and cyclomatic complexity', `<div class="calc">N = ${c.N}, E = ${c.E}, P = ${c.P} → V(G) = ${c.E} − ${c.N} + 2 = <span class="hl">${c.cyclomatic}</span> = ${c.decisions} decisions + 1 · ${real} basic blocks plus ENTRY and EXIT</div>`],
          ['Dominators and loops', `<div class="calc">idom = [${c.idom.join(', ')}] · back edges ${L.latches.map(x => `${x}→${L.header}`).join(', ')} → one natural loop {${L.body.join(', ')}} with header ${L.header}</div>`],
          ['Reaching definitions and liveness', `<div class="calc">${F.du.length} def–use chains · converged in ${F.rdRounds} passes (RD) and ${F.lvRounds} (liveness) · live into the loop test: {${[...F.LIN[3]].sort().join(', ')}} · warnings: ${F.warn.length}</div>`],
          ['Three-address code', `<div class="calc">${T.count} instructions, ${T.temps} temporaries, ${T.labels} labels · mid ← (lo + hi) div 2 becomes t3 = lo + hi; mid = t3 // 2</div>`],
          ['DAG and bugs (other examples)', `<div class="calc">area(): ${D.nodes.length} DAG nodes instead of ${D.treeSize} tree nodes, ${D.reused.length} shared subexpressions · score(): ${W.flow.warn.map(w => w.kind).join(', ')} · V(G) = ${W.ctrl.cyclomatic}</div>`]
        ],
        result: `<p>The binary search has cyclomatic complexity ${c.cyclomatic}, one loop headed by the test lo ≤ hi, and no data-flow warnings. Its ${T.count}-instruction three-address code is what a compiler would optimise next.</p>`,
        interpret: 'V(G) = 4 means four independent paths, so four tests give full branch coverage: found at once, go left, go right, and not found.',
        tryit: ['A routine has 2 if statements and one while loop, no break. What is V(G)?', '<div class="calc">3 decisions + 1 = <span class="hl">4</span></div>'],
        verify: { tokens: A.parsed.tokens.length - 1, ast: an, pt: [pt.count, pt.start, pt.yield], cfg: [c.N, c.E, c.P, c.cyclomatic, c.decisions], idom: c.idom, loop: [L.header, L.latches, L.body], bb: real, du: F.du.length, warn: F.warn.length, tac: [T.count, T.temps, T.labels], dag: [D.nodes.length, D.treeSize, D.reused.length], bugs: W.flow.warn.map(w => w.kind + ':' + w.line), bugcc: W.ctrl.cyclomatic }
      };
    },
    H: {
      tables: [
        { title: 'Trees and graphs at a glance', head: ['Structure', 'Nodes', 'Edges', 'Answers'], rows: [['Parse tree', 'Grammar symbols', 'Rule → its parts', 'Is it grammatical? How was it derived?'], ['AST', 'Operators, statements', 'Operator → operands', 'What does it mean?'], ['CFG', 'Statements / blocks', 'Possible next step', 'What can run next? Coverage, V(G)'], ['Dominator tree', 'CFG nodes', 'idom → node', 'What is unavoidable? Where are loops?'], ['Control dependence', 'Statements', 'Decision → controlled stmt', 'What decides whether this runs?'], ['Data dependence', 'Statements', 'Definition → use', 'Where does this value come from?'], ['Call graph', 'Routines', 'Caller → callee', 'Who calls whom? Recursion?'], ['DAG', 'Values', 'Operator → operands', 'What is computed twice?']] },
        { title: 'Three ways to get cyclomatic complexity', head: ['Method', 'Formula', 'Binary search'], rows: [['Edges and nodes', 'E − N + 2P', '13 − 11 + 2 = 4'], ['Decisions', 'binary decisions + 1', '3 + 1 = 4'], ['Regions', 'bounded regions + 1 (planar CFG)', '3 + 1 = 4']] }
      ],
      choose: { options: ['Control-flow graph', 'Data dependence graph', 'Call graph'], questions: [['How many test cases give full branch coverage?', [3, 0, 0], [1, 0, 0], 'V(G) from the CFG.'], ['Which statements could have set this variable?', [1, 3, 0], [0, 1, 0], 'Def–use chains.'], ['Is any function recursive?', [0, 0, 3], [0, 0, 1], 'Cycles in the call graph.']] }
    },
    I: {
      adv: [['Exact and automatic', 'No test inputs needed.'], ['Language-independent', 'One AST, many front ends.'], ['Finds real bugs', 'Uninitialised uses, dead stores, unreachable code.'], ['Drives optimisation', 'Loops, DAGs, SSA, register allocation.']],
      dis: [['Conservative', 'A path in the CFG may be impossible at run time, so warnings can be false positives.'], ['Aliasing and pointers', 'a[i] and a[j] may be the same cell; this engine treats array and field writes as weak definitions.'], ['Dynamic features', 'eval, reflection and function pointers hide calls from the call graph.']],
      lim: [['Undecidable in general', 'Rice\'s theorem: no analysis decides every semantic property exactly.'], ['Cost', 'Inter-procedural and pointer analysis grow quickly.'], ['Parser coverage', 'Full C++ or Rust grammars are far larger than the subset handled here.']],
      apps: [['Compilers and JITs', ''], ['Linters and security scanners', ''], ['Test-coverage and test design', ''], ['Refactoring, slicing and translation', '']]
    },
    J: {
      defs: [['Basic block', `A maximal run of statements with ${kw('one entry')} (the first) and ${kw('one exit')} (the last).`], ['Dominator', `d dominates n if ${kw('every path from the entry')} to n passes through d.`], ['Cyclomatic complexity', `${kw('V(G) = E − N + 2P')}: the number of linearly independent paths through the CFG.`]],
      two: [['Parse tree vs AST?', '<p>The parse tree shows every grammar rule; the AST keeps only operators, operands and statements.</p>'], ['What is a back edge?', `<p>An edge u → h where ${kw('h dominates u')}; it closes a natural loop.</p>`], ['What does liveness detect?', '<p>Dead stores: values written and never read.</p>']],
      five: [['Draw the CFG of a while loop containing an if/else, and compute V(G) two ways.', '<p>Test node with T into the body and F to the exit; the if branches join and return to the test. E − N + 2 = decisions + 1 = 3.</p>'], ['Explain how reaching definitions detects a possibly uninitialised variable.', '<p>Add a "no value" definition of each local at the entry; if it reaches a use, some path reads the variable before any assignment.</p>']],
      ten: [['Given a routine, draw its AST, CFG, basic blocks and dominator tree, find the loops, and generate three-address code.', '<p>Full answer: tree, graph, leaders, idom table, back edges, natural loop, quadruples.</p>']],
      numerical: [['CFG with 11 nodes and 13 edges, one routine: V(G)?', '<div class="calc">13 − 11 + 2 = <span class="hl">4</span></div>'], ['Parse tree of a + b * c under E → E + T | T, T → T * F | F, F → id: number of nodes?', '<div class="calc"><span class="hl">13</span></div>']],
      marks: '<ul class="mb-0"><li>Trees (parse tree, AST): 3.</li><li>CFG, blocks and V(G): 3.</li><li>Dominators / data flow: 2.</li><li>Three-address code: 2.</li></ul>',
      keywords: ['token', 'lexer', 'parse tree', 'abstract syntax tree', 'control-flow graph', 'basic block', 'leader', 'cyclomatic complexity', 'dominator', 'immediate dominator', 'post-dominator', 'back edge', 'natural loop', 'dominance frontier', 'control dependence', 'reaching definitions', 'liveness', 'def–use chain', 'program dependence graph', 'call graph', 'DAG', 'three-address code', 'quadruple']
    },
    K: [
      { t: 'order', q: 'Order the phases from source text to analysis.', o: ['Lexing (tokens)', 'Parsing (parse tree / AST)', 'Control-flow graph', 'Data-flow analysis'], why: 'Each phase consumes the previous one\'s output.' },
      { t: 'num', q: 'A CFG has 11 nodes, 13 edges and one connected component. What is V(G)?', a: 4, tol: 0, why: '13 − 11 + 2.' },
      { t: 'num', q: 'How many nodes does the parse tree of a + b * c have under E → E + T | T, T → T * F | F, F → id?', a: 13, tol: 0, why: 'E(E(T(F(a))) + T(T(F(b)) * F(c))): 8 nonterminals and 5 tokens.' },
      { t: 'mcq', q: 'An edge u → h in a CFG is a back edge when…', o: ['h dominates u', 'u dominates h', 'h is the exit', 'u has two successors'], a: 0, why: 'The target dominates the source: the edge closes a loop.', no: [null, 'That is an ordinary forward edge.', 'No.', 'That makes u a decision.'] },
      { t: 'tf', q: 'True or false: the AST of (a + b) contains a node for the parentheses.', a: false, why: 'Brackets only shape the tree; the AST drops them.' },
      { t: 'mcq', q: 'Which analysis finds a value that is written and never read?', o: ['Liveness', 'Dominators', 'Call graph', 'Lexing'], a: 0, why: 'The defined variable is not live after the store.', no: [null, 'Control structure only.', 'Calls only.', 'Tokens only.'] },
      { t: 'match', q: 'Match each question to the structure that answers it.', o: [['What can run next?', 'Control-flow graph'], ['Where did this value come from?', 'Def–use chains'], ['Who calls whom?', 'Call graph'], ['Which subexpression is computed twice?', 'DAG']], why: 'One structure per question.' },
      { t: 'fill', q: 'A maximal sequence of statements with one entry and one exit is a ____ block.', a: ['basic'], why: 'Basic block.' },
      { t: 'scn', q: 'Reaching definitions shows the entry\'s "no value" definition of count reaching count++. What does the analyser report?', o: ['count may be used before it is initialised', 'count is a dead store', 'count++ is unreachable', 'The loop is infinite'], a: 0, why: 'Some path reads count with no assignment first.', no: [null, 'That needs liveness.', 'It is reachable.', 'Unrelated.'] },
      { t: 'mcq', q: 'Statement s is control dependent on decision a when…', o: ['One branch of a makes s run and another can skip it', 's dominates a', 's uses a variable defined in a', 'a and s are in the same basic block'], a: 0, why: 'Defined via post-dominators.', no: [null, 'No.', 'That is data dependence.', 'Then s always runs after a.'] },
      { t: 'num', q: 'A routine has two if statements and one while loop (no break, no and/or). What is V(G)?', a: 4, tol: 0, why: '3 decisions + 1.' },
      { t: 'tf', q: 'True or false: is_even calling is_odd and is_odd calling is_even form one strongly connected component in the call graph.', a: true, why: 'Mutual recursion is a cycle.' }
    ],
    L: { scenario: 'Explain how a compiler turns code into trees and graphs and what each one is for.', model: '<p>“The <b>lexer</b> turns characters into tokens and the <b>parser</b> checks them against the grammar. The <b>parse tree</b> shows every rule used, and the <b>AST</b> keeps only the meaning, so Python, C or pseudocode give the same kinds of nodes. From the AST I build the <b>control-flow graph</b>: a node per statement, an edge per possible next step, merged into <b>basic blocks</b>. Its cyclomatic complexity, <b>E − N + 2P</b>, counts the independent paths: 4 for binary search, so four tests cover every branch. <b>Dominators</b> show which nodes are unavoidable, and an edge into a dominator is a <b>back edge</b> that closes a <b>natural loop</b>. <b>Post-dominators</b> give <b>control dependence</b>. <b>Reaching definitions</b> give def–use chains and catch uninitialised variables, and <b>liveness</b> catches dead stores. Control and data dependence together form the <b>PDG</b>, used for slicing. The <b>call graph</b> shows recursion as cycles. Finally the code is lowered to <b>three-address code</b>, with a <b>DAG</b> per block to share common subexpressions.”</p>', checklist: ['Tokens and grammar', 'Parse tree vs AST', 'CFG and basic blocks', 'Cyclomatic complexity', 'Dominators and loops', 'Control dependence', 'Reaching definitions and liveness', 'Call graph', 'DAG and three-address code'] },
    M: {
      myths: [['The parse tree and the AST are the same thing.', 'The AST drops the grammar scaffolding.', ''], ['V(G) counts the lines of code.', 'It counts independent paths: decisions + 1.', ''], ['A flowchart and a CFG are different programs.', 'Same graph, different shapes.', ''], ['Static analysis proves the code is correct.', 'It is conservative and undecidable in general.', ''], ['Every loop has exactly one back edge.', 'continue and if/else can add more; they share one header.', '']],
      sheet: { def: 'Turning code into trees (parse tree, AST) and graphs (CFG, dominators, dependences, call graph) to reason about it without running it.', flow: 'tokens → parse tree → AST → CFG/blocks → dominators/loops → data flow → PDG → call graph → TAC', points: ['V(G) = E − N + 2P = decisions + 1.', 'Back edge: target dominates source.', 'RD forward, liveness backward, both union.', 'Control dependence from post-dominators.', 'DAG shares common subexpressions in a block.'], keywords: ['AST', 'CFG', 'dominator', 'reaching definitions', 'call graph', 'three-address code'], formula: 'V(G) = E − N + 2P' }
    }
  });
})();
