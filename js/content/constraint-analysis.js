/* VisualCS content — constraint (contextual, semantic) analysis: what syntax cannot check, the declaration table with open/close scope, enter and lookup, type checking of assignments and loop bounds, typical semantic errors (undeclared, duplicate, type mismatch, wrong kind), walking a small program step by step, and where constraint analysis sits between parsing and code generation (sections A–M). Simulation: js/viz/constraint-analysis.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('constraint-analysis', {
    tagline: 'A parser checks the <b>shape</b> of a program; <b>constraint analysis</b> checks its <b>meaning</b>. It walks the tree with a <b>declaration table</b> that records each name’s kind and type, and reports errors no context-free grammar can catch: <b>undeclared</b> names, <b>duplicate</b> declarations and <b>type mismatches</b>.',
    A: {
      what: '<p>Context-free grammars cannot express <b>context-sensitive</b> rules such as “every variable must be declared before use”, “no name may be declared twice in a scope” or “the operands of &lt; must be integers”. <b>Constraint analysis</b> (also called contextual or semantic analysis) enforces them after parsing, by walking the AST or derivation tree. Its central data structure is the <b>declaration table</b> (symbol table), with four operations:</p><ul><li><b>open scope</b> starts a new block;</li><li><b>enter(name, attributes)</b> records a declaration, with its kind (program, file, variable, procedure) and type (integer, string, boolean);</li><li><b>lookup(name)</b> finds the nearest visible declaration;</li><li><b>close scope</b> discards that block’s names.</li></ul><p>A declaration visits <b>enter</b>, which first checks for a duplicate in the current scope. A use visits <b>lookup</b>, which reports “undeclared” if the name is missing. An operator checks its operand types and synthesises a result type: &lt; takes two integers and yields a boolean. Statements check their parts: an assignment needs the right-hand side type to match the variable’s; a <i>for</i> loop needs an integer variable and integer bounds; an <i>if</i> or a <i>while</i> needs a boolean condition. A name of the wrong <b>kind</b> is an error too, such as using a file name as a variable.</p><p>For the program</p><pre>program Two (file);\nvar n integer;\nbegin\n  for n = 1 to 3 do writeln(n);\nend.</pre><p>the steps are:</p><ol><li>open scope;</li><li>enter Two (program), file (file) and n (variable, integer);</li><li>at the for loop: lookup n (integer ✓), check bounds 1 and 3 (integer ✓), lookup n in writeln ✓;</li><li>close scope.</li></ol><p>Three changes each trigger one error: writeln(m) is undeclared, a second <code>var n</code> is a duplicate, and <code>for n = "a" to 3</code> has a non-integer bound.</p><p>In a domain-specific language for sensor control, typical semantic errors include referencing an undeclared device, assigning a value outside a parameter’s valid range (a non-positive sample rate), comparing incompatible types, and issuing duplicate device ids. Constraint analysis often <b>decorates</b> the tree with types and addresses, which the code generator then uses. It can be written as an attribute grammar, with types synthesised and the environment inherited, or as a tree walk over the AST.</p>',
      why: 'Many real mistakes are perfectly grammatical; catching undeclared names and type errors before code generation gives clear messages and prevents generating nonsense code.',
      problem: 'Enforce declaration, scope and type rules that a context-free grammar cannot express.',
      where: 'Every compiler and interpreter front end, IDE error squiggles, linters, DSL tooling.',
      happens: 'Parse → AST → walk: open scope, enter declarations, lookup uses, check types and kinds → decorated AST or error list → code generation.',
      model: '<b>A hotel front desk:</b> the guest register is the declaration table. Checking in twice under the same name is a duplicate; asking for a room key under an unregistered name is undeclared; a conference badge does not open a bedroom (wrong kind); and checking out clears the register for that stay (close scope).',
      outcomes: ['Explain why semantic checks need more than a CFG.', 'Use open, enter, lookup and close on a declaration table.', 'Type-check assignments, loops and conditions.', 'Trace constraint analysis on a small program.', 'Name common semantic errors.', 'Place the phase between parsing and code generation.']
    },
    B: {
      title: 'Three broken versions',
      story: 'A student compiler parsed program Two perfectly, but the team wanted it to reject bad programs with clear messages. They gave constraint analysis a declaration table. On the correct program it entered Two, file and n, then looked up n three times and checked both bounds: no errors. Version 2 printed m. The lookup failed, giving “m used but not declared”. Version 3 declared n twice. enter found n already in the scope, giving “n declared twice”. Version 4 started the loop at "a". The bound check found a string, giving “for bound must be integer”. They used the same pass in their sensor DSL, where it caught a device used before it was declared and a sample rate of 0. The grammar allowed any number, but the constraint was “positive”.',
      life: [['🏨', 'Hotel register', 'Declaration table.'], ['🪪', 'Wrong badge', 'Wrong kind.'], ['👯', 'Same name twice', 'Duplicate.'], ['❓', 'Unknown guest', 'Undeclared.'], ['🔌', 'Plug shapes', 'Type mismatch.']],
      tech: [['IDE squiggles', 'Live semantic errors', ''], ['Type checkers', 'Static typing', ''], ['Linters', 'Extra constraints', ''], ['Language servers', 'Symbol tables', '']],
      map: [['Guest register', 'Declaration table', ''], ['Check-in', 'enter', ''], ['Key request', 'lookup', ''], ['Checkout', 'close scope', '']],
      reality: 'Production compilers use nested hash tables per scope and report all errors they can, recovering after each one instead of stopping.'
    },
    C: {
      intro: 'Enter declarations, look up uses, check types.',
      math: `<div class="formula">declaration: if lookupLocal(x) ≠ ∅ → error “duplicate” else enter(x, kind, type)</div>
        <div class="formula">use: if lookup(x) = ∅ → error “undeclared” · type(e₁ &lt; e₂) = boolean if type(e₁) = type(e₂) = integer</div>
        <div class="formula">for v = e₁ to e₂: type(v) = type(e₁) = type(e₂) = integer</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Where constraint analysis sits', desc: 'Between parsing and code generation.',
        nodes: [['p', 10, 80, 180, 60, 'Parser', 'shape', 'blue'], ['a', 230, 80, 180, 60, 'AST', 'tree', 'purple'], ['c', 450, 80, 220, 60, 'Constraint analysis', 'scope, types', 'amber'], ['t', 450, 170, 220, 44, 'Declaration table', 'enter / lookup', 'amber'], ['d', 710, 80, 180, 60, 'Decorated AST', 'types, addresses', 'green'], ['g', 930, 80, 160, 60, 'Code generator', '', 'red']],
        edges: [['p', 'a', ''], ['a', 'c', ''], ['c', 't', ''], ['c', 'd', ''], ['d', 'g', '']]
      },
      legend: [['amber', 'Semantic'], ['green', 'Output'], ['red', 'Back end']]
    },
    D: {
      intro: 'Step through constraint analysis on program Two and three broken variants: watch the declaration table fill, each lookup succeed or fail, and type checks pass or report errors. The slider picks the program variant.',
      whatif: 'If writeln printed the file name instead of n, which kind of error should be reported?',
      reality: 'Languages with type inference still run this phase; they solve for types instead of reading declarations.'
    },
    E: [
      ['Why semantics', 'CFGs miss context.', 'Need a pass.', 'declare before use', 'Parse tree', 'Rules', 'Table.'],
      ['Declaration table', 'Open, enter, lookup, close.', 'Track names.', 'n: variable, integer', 'Declarations', 'Table', 'Check.'],
      ['Lookup & duplicates', 'Undeclared, declared twice.', 'Name rules.', "'m' undeclared", 'Uses', 'Errors', 'Types.'],
      ['Type checking', 'Operands, assignments, loops.', 'Type rules.', 'bound "a" ✗', 'Expressions', 'Types', 'Walk.'],
      ['Trace', 'Step through program Two.', 'See it work.', '3 entries, 0 errors', 'AST', 'Decorated AST', 'DSL.'],
      ['Semantic errors in DSLs', 'Ranges, kinds, duplicates.', 'Domain rules.', 'sample rate 0', 'DSL', 'Messages', 'Done.']
    ],
    F: [
      { term: 'Constraint analysis', alias: ['constraint analysis', 'semantic analysis', 'contextual analysis', 'context-sensitive'], def: 'Checking declaration, scope, kind and type rules after parsing.', purpose: 'Reject meaningful errors.', how: 'Tree walk with a declaration table.', example: 'Undeclared variable.', related: 'Declaration table', deep: '<p>Can be specified as an attribute grammar.</p>' },
      { term: 'Declaration table', alias: ['declaration table', 'symbol table', 'enter', 'lookup', 'open scope', 'close scope'], def: 'A table of visible names with kind and type, managed by open, enter, lookup and close.', purpose: 'Track declarations.', how: 'Stack of scopes.', example: 'n → variable, integer.', related: 'Scope', deep: '<p>Inner scopes hide outer names.</p>' },
      { term: 'Scope', alias: ['scope', 'block structure', 'nested scope', 'visibility'], def: 'The region of a program where a declaration is visible.', purpose: 'Name resolution.', how: 'Open/close around blocks.', example: 'Variables of a procedure.', related: 'Declaration table', deep: '<p>Duplicates are checked only in the current scope.</p>' },
      { term: 'Type checking', alias: ['type checking', 'type error', 'type mismatch', 'type rules'], def: 'Verifying operands and statements have compatible types.', purpose: 'Catch misuse.', how: 'Synthesize expression types; compare.', example: 'for bound must be integer.', related: 'Constraint analysis', deep: '<p>Some languages insert implicit conversions instead.</p>' },
      { term: 'Undeclared identifier', alias: ['undeclared', 'undeclared identifier', 'not declared'], def: 'A name used without a visible declaration.', purpose: 'Common error class.', how: 'lookup returns nothing.', example: 'writeln(m).', related: 'Duplicate declaration', deep: '<p>Report once per name to avoid cascades.</p>' },
      { term: 'Duplicate declaration', alias: ['duplicate declaration', 'declared twice', 'redeclaration'], def: 'The same name declared twice in one scope.', purpose: 'Ambiguity check.', how: 'enter finds an existing local entry.', example: 'var n integer twice.', related: 'Declaration table', deep: '<p>Shadowing in an inner scope is usually allowed.</p>' },
      { term: 'Decorated AST', alias: ['decorated ast', 'annotated tree', 'attributed tree'], def: 'An AST annotated with types, addresses or links to declarations.', purpose: 'Input to code generation.', how: 'Constraint analysis writes attributes.', example: 'n → address 1, integer.', related: 'Code generation', deep: '<p>The code generator reads addresses from here.</p>' }
    ],
    G: function () {
      const D = VCS.cd, R = D.PROGS.map(p => [p.label, D.constrain(p)]);
      return {
        intro: 'program Two (file); var n integer; begin for n = 1 to 3 do writeln(n) end — plus three broken variants.',
        steps: [
          ['Correct', `<div class="calc">${R[0][1].steps.join(' → ')}</div>`],
          ['Table', `<div class="calc">${R[0][1].table.map(e => `${e.name}: ${e.kind}${e.type ? ', ' + e.type : ''}`).join(' · ')}</div>`],
          ['Undeclared', `<div class="calc">${R[1][1].errors.join('; ')}</div>`],
          ['Duplicate', `<div class="calc">${R[2][1].errors.join('; ')}</div>`],
          ['Type mismatch', `<div class="calc">${R[3][1].errors.join('; ')}</div>`]
        ],
        result: '<p>The correct program passes with three table entries; each variant produces exactly one semantic error.</p>',
        interpret: 'All four programs parse; only constraint analysis tells them apart.',
        tryit: ['writeln(file)?', '<div class="calc">file is declared but of kind file → <span class="hl">wrong kind</span></div>'],
        verify: { errs: R.map(r => r[1].errors.length), table: R[0][1].table.length, steps: R[0][1].steps.length }
      };
    },
    H: {
      tables: [
        { title: 'Declaration table operations', head: ['Operation', 'When', 'Checks'], rows: [['open scope', 'Entering a block', '—'], ['enter', 'A declaration', 'No duplicate in this scope'], ['lookup', 'A use', 'Declared and visible'], ['close scope', 'Leaving a block', '—']] },
        { title: 'Typical semantic errors', head: ['Error', 'Example'], rows: [['Undeclared', 'writeln(m)'], ['Duplicate', 'var n twice'], ['Type mismatch', 'for n = "a" to 3'], ['Wrong kind', 'assign to a file name'], ['Out of range', 'sample_rate = 0 in a sensor DSL']] },
        { title: 'Syntax vs constraints', head: ['Phase', 'Checks', 'Tool'], rows: [['Lexical', 'Tokens', 'DFA'], ['Syntax', 'Structure', 'CFG parser'], ['Constraints', 'Names, scopes, types', 'Declaration table']] }
      ],
      choose: { options: ['Syntax error', 'Semantic error', 'No error'], questions: [['Missing semicolon between statements', [3, 0, 0], [1, 0, 0], 'Grammar.'], ['Using a variable that was never declared', [0, 3, 0], [0, 1, 0], 'Constraint.'], ['Declaring n in an inner block that shadows an outer n', [0, 0, 3], [0, 0, 1], 'Allowed shadowing.']] }
    },
    I: {
      adv: [['Clear messages', 'Precise errors.'], ['Safer code generation', 'Types known.'], ['Reusable table', 'IDE features.'], ['Formalisable', 'Attribute grammars.']],
      dis: [['Extra pass', 'Time and memory.'], ['Error cascades', 'Need recovery.'], ['Complex languages', 'Overloading, generics.']],
      lim: [['Static only', 'Runtime errors remain.'], ['Dynamic languages', 'Checks move to runtime.'], ['Inference cost', 'Some type systems are hard.']],
      apps: [['Compilers', ''], ['IDEs', ''], ['Linters', ''], ['DSLs', '']]
    },
    J: {
      defs: [['Constraint analysis', `Checking ${kw('declaration, scope and type')} rules after parsing.`], ['Declaration table', `Names with ${kw('kind and type')}, via enter and lookup.`], ['Duplicate declaration', `A name ${kw('declared twice')} in one scope.`]],
      two: [['Why can a CFG not enforce declare-before-use?', '<p>It is context-sensitive.</p>'], ['List the four declaration-table operations.', '<p>open, enter, lookup, close.</p>'], ['Give two semantic errors in a sensor DSL.', '<p>Undeclared device; out-of-range parameter.</p>']],
      five: [['Write the steps of constraint analysis for program Two.', '<p>open; enter Two, file, n; lookup n; check bounds; close.</p>'], ['Explain how type checking handles a for loop.', '<p>Integer variable and bounds.</p>']],
      ten: [['Describe constraint analysis with a declaration table, with a worked program and error examples.', '<p>Full answer.</p>']],
      numerical: [['Entries for program Two?', '<div class="calc"><span class="hl">3</span></div>'], ['Errors in the duplicate variant?', '<div class="calc"><span class="hl">1</span></div>'], ['Errors in the correct program?', '<div class="calc"><span class="hl">0</span></div>']],
      marks: '<ul class="mb-0"><li>Why and table: 3.</li><li>Trace: 4.</li><li>Errors: 3.</li></ul>',
      keywords: ['constraint analysis', 'semantic analysis', 'context-sensitive', 'declaration table', 'symbol table', 'scope', 'enter', 'lookup', 'type checking', 'undeclared', 'duplicate declaration', 'decorated AST']
    },
    K: [
      { t: 'num', q: 'How many declaration-table entries does program Two (program name, one file, one variable) create?', a: 3, tol: 0, why: 'Two, file, n.' },
      { t: 'num', q: 'How many semantic errors does program Two have when writeln(n) is changed to writeln(m)?', a: 1, tol: 0, why: 'm undeclared.' },
      { t: 'mcq', q: 'Which error can a context-free parser NOT detect?', o: ['Using an undeclared variable', 'A missing semicolon', 'An unmatched parenthesis', 'A misspelled keyword'], a: 0, why: 'Context-sensitive.', no: [null, 'Syntax.', 'Syntax.', 'Lexical/syntax.'] },
      { t: 'tf', q: 'True or false: enter checks for a duplicate in the current scope.', a: true, why: 'Duplicate rule.' },
      { t: 'tf', q: 'True or false: constraint analysis runs before parsing.', a: false, why: 'It walks the tree.' },
      { t: 'fill', q: 'The table that records each name’s kind and type is the ____ table.', a: ['declaration', 'symbol'], why: 'Declaration table.' },
      { t: 'match', q: 'Match the operation to its role.', o: [['open scope', 'Start a block'], ['enter', 'Record a declaration'], ['lookup', 'Resolve a use'], ['close scope', 'Discard block names']], why: 'Operations.' },
      { t: 'scn', q: 'A sensor DSL program sets sample_rate = 0, which the grammar allows. How should it be caught?', o: ['A constraint check that the value is positive', 'Change the scanner', 'It cannot be caught', 'At code generation only'], a: 0, why: 'Semantic constraint.', no: [null, 'Lexically valid.', 'It can.', 'Too late.'] },
      { t: 'mcq', q: 'for n = "a" to 3 fails because…', o: ['The bound must be integer', 'n is undeclared', 'n is declared twice', 'Syntax error'], a: 0, why: 'Type rule.', no: [null, 'n is declared.', 'Once.', 'It parses.'] },
      { t: 'order', q: 'Order the steps for program Two.', o: ['open scope', 'enter Two, file, n', 'lookup n and check bounds', 'close scope'], why: 'Trace.' }
    ],
    L: { scenario: 'Explain constraint analysis with an example.', model: '<p>“Parsers check structure; <b>constraint analysis</b> checks context-sensitive rules by walking the tree with a <b>declaration table</b>: <b>open scope</b>, <b>enter</b> each declaration (rejecting duplicates), <b>lookup</b> each use (rejecting undeclared names), check <b>types</b> and kinds, then <b>close scope</b>. For program Two: open; enter Two (program), file (file), n (integer variable); at the for loop, lookup n (integer), check bounds 1 and 3 (integer), lookup n in writeln; close. writeln(m) is undeclared, a second var n is a duplicate, and a bound of \"a\" is a type mismatch. In a sensor DSL, the checks would include undeclared devices and out-of-range parameters. The output is a decorated AST for code generation.”</p>', checklist: ['Why', 'Table ops', 'Duplicates', 'Undeclared', 'Types', 'Trace', 'Variants', 'DSL errors'] },
    M: {
      myths: [['The parser catches all errors.', 'Context-sensitive ones need this phase.', ''], ['Symbol tables are only for compilers.', 'IDEs and linters too.', ''], ['Shadowing is a duplicate.', 'Different scopes.', ''], ['Types only matter at runtime.', 'Static checks catch many.', ''], ['Semantic analysis generates code.', 'It decorates; codegen follows.', '']],
      sheet: { def: 'Check names, scopes and types after parsing.', flow: 'AST → open/enter/lookup/close + type rules → decorated AST', points: ['CFGs can’t express declare-before-use.', 'enter: duplicate check.', 'lookup: undeclared check.', 'Types synthesised.', 'Loop bounds integer.', 'DSL range checks.'], keywords: ['declaration table', 'scope', 'type', 'undeclared'], formula: 'type(e₁ < e₂) = bool if both int' }
    }
  });
})();
