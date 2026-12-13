/* VisualCS content — RPAL abstract syntax trees and standardization: parsing a functional program, the let/where/fcn_form/lambda/within/and/rec/@ rewrite rules, the standardized tree and its lambda-calculus reading (sections A–M). Engine: VCS.rpal in js/algos.js. Simulation: js/viz/rpal-standardization.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const R = VCS.rpal;
  /** Short node labels for drawings. */
  const short = L => { const m = /^<(?:ID|INT):(.*)>$/.exec(L) || /^<STR:(.*)>$/.exec(L); if (m) return m[1]; return { lambda: 'λ', gamma: 'γ', tau: 'τ', function_form: 'fcn', '<Y*>': 'Y*', '<true>': 'true', '<false>': 'false', '<nil>': 'nil', '<dummy>': 'dummy', within: 'within', where: 'where' }[L] || L; };
  /** Read a standardized tree as a lambda-calculus term. */
  function term(n) {
    const L = n.label, k = n.kids;
    if (L === 'gamma') return `(${term(k[0])} ${term(k[1])})`;
    if (L === 'lambda') return `λ${term(k[0])}.${term(k[1])}`;
    if (L === '->') return `(${term(k[0])} → ${term(k[1])} | ${term(k[2])})`;
    if (L === 'tau' || L === ',') return `(${k.map(term).join(', ')})`;
    if (L === 'neg' || L === 'not') return `${L} ${term(k[0])}`;
    if (k.length === 2) return `(${term(k[0])} ${L} ${term(k[1])})`;
    return short(L);
  }
  R.short = short; R.term = term;

  VCS.defineTopic('rpal-standardization', {
    tagline: 'Parse a small functional language into an <b>abstract syntax tree</b>, then <b>standardize</b> it: let, where, function definitions, within, and, rec and @ all rewrite into just <b>γ (application)</b> and <b>λ (abstraction)</b>. Watch each rule fire on a real program and read the result as a lambda-calculus term.',
    A: {
      what: 'RPAL is a small functional language (expressions, tuples, conditionals, recursion, no assignment) used to teach how functional languages are implemented. Its parser produces an abstract syntax tree whose node types mirror the syntax: let, where, fn (lambda), function_form, within, and, rec, @, tau (tuples), arithmetic and logical operators and conditionals (->). The standardizer is a post-order tree rewriter: it applies fixed rules that remove every binding construct, so the standardized tree (ST) contains only γ (function application), λ (one-parameter function), = never at the top, plus operators, tuples, conditionals and the fixed-point operator Y*. A let X = E in P becomes γ(λ(X, P), E): “call the function λX.P with argument E”; a multi-parameter function becomes nested one-parameter lambdas (currying); rec F = E becomes F = Y* (λF. E). The ST is a lambda-calculus term, ready for an abstract machine (the CSE machine) to evaluate.',
      why: 'Reducing many surface constructs to a tiny core means the evaluator only needs rules for γ and λ (plus primitives). The same idea — desugaring to a core calculus — is used in every functional language implementation (Haskell Core, Racket, OCaml’s lambda IR) and explains what let, where and recursion really mean.',
      problem: 'Turn a program written with convenient binding syntax into an equivalent tree using only application, abstraction and primitives.',
      where: 'Functional language compilers and interpreters (desugaring), proof assistants, teaching interpreters, macro expanders.',
      happens: 'Source → tokens → recursive-descent parse → AST → post-order standardization (one rule per node type) → ST → control structures for the CSE machine.',
      model: '<b>Translating idioms into basic grammar:</b> “let X be 3 in …” is just “the function of X that does … , called on 3”. Every phrasebook idiom has one literal translation; the standardizer is that phrasebook applied from the leaves upward.',
      outcomes: ['Read and draw an RPAL AST.', 'Apply the let, where, fcn_form, lambda, within, and, rec and @ rules.', 'Explain why standardization is post-order.', 'Read an ST as a lambda term.', 'Explain the role of Y* in recursion.', 'Count nodes before and after.']
    },
    B: {
      title: 'Five factorial, desugared',
      story: 'let rec Fact N = N eq 0 -> 1 | N * Fact (N − 1) in Print (Fact 5). The parser builds an AST with a let at the top, a rec over a function_form, and applications as γ nodes. Standardization works bottom-up. First the function_form Fact N = body becomes Fact = λN. body. Then rec Fact = … becomes Fact = γ(Y*, λFact. λN. body) — recursion is handed to the fixed-point operator, so the function no longer refers to itself by name at definition time. Finally the let turns into an application: γ(λFact. Print (Fact 5), γ(Y*, …)). Three rewrites; 22 AST nodes become 26 ST nodes, all of them applications, abstractions, primitives or Y*.',
      life: [['📖', 'Phrasebook translation of idioms', 'Rewrite rules.'], ['🧩', 'Flat-pack furniture: same parts, any model', 'Core calculus.'], ['📮', 'Fill-in-the-blank form then hand it over', 'λ then γ.'], ['🔁', 'A recipe that says “repeat this recipe”', 'Y*.'], ['🍳', 'Mise en place: prepare inner parts first', 'Post-order.']],
      tech: [['AST', 'Syntax-shaped tree', ''], ['Standardizer', 'Rewrite to γ/λ', ''], ['ST', 'Lambda term', ''], ['Y*', 'Fixed-point combinator', ''], ['Currying', 'One parameter per λ', '']],
      map: [['Idiom', 'let/where/within', ''], ['Literal phrase', 'γ(λ…)', ''], ['Self-referring recipe', 'rec → Y*', ''], ['Inner first', 'Post-order', '']],
      reality: 'Standardization is not optional in RPAL’s design: the CSE machine has no rules for let or where. Operators (uop/op) could also be standardized into γ applications of primitive functions, but implementations normally keep them for speed — this simulation keeps them, as the CSE machine handles them directly.'
    },
    C: {
      intro: 'Eight rules remove all binding syntax.',
      math: `<div class="formula">let X = E in P &nbsp;⇒&nbsp; γ(λX.P, E) &nbsp;&nbsp;&nbsp; P where X = E &nbsp;⇒&nbsp; γ(λX.P, E) &nbsp;&nbsp;&nbsp; F V₁ … Vₙ = E &nbsp;⇒&nbsp; F = λV₁.…λVₙ.E</div>
        <div class="formula" style="font-size:1rem">X₁ = E₁ within X₂ = E₂ ⇒ X₂ = γ(λX₁.E₂, E₁) &nbsp;&nbsp; X₁ = E₁ and … ⇒ (X₁,…) = τ(E₁,…) &nbsp;&nbsp; rec X = E ⇒ X = γ(Y*, λX.E) &nbsp;&nbsp; E₁ @N E₂ ⇒ γ(γ(N, E₁), E₂)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From source to standardized tree', desc: 'The parser builds a syntax-shaped AST; the standardizer rewrites it bottom-up with one rule per binding construct; the result contains only applications, abstractions and primitives, ready for control-structure generation.',
        nodes: [['s', 10, 70, 150, 60, 'Source', 'RPAL program', 'slate'], ['p', 200, 70, 170, 60, 'Parser', 'recursive descent', 'blue'], ['a', 410, 70, 170, 60, 'AST', 'let, where, rec, @…', 'purple'], ['st', 620, 70, 200, 60, 'Standardizer', 'post-order rewrites', 'amber'], ['t', 860, 20, 220, 56, 'Standardized tree', 'γ, λ, ops, τ, Y*', 'green'], ['c', 860, 120, 220, 56, 'CSE machine', 'control structures', 'red']],
        edges: [['s', 'p', ''], ['p', 'a', ''], ['a', 'st', ''], ['st', 't', ''], ['t', 'c', '']]
      },
      legend: [['blue', 'Parsing'], ['purple', 'Syntax tree'], ['amber', 'Rewriting'], ['green', 'Core term']]
    },
    D: {
      intro: 'Pick a program (or type your own RPAL expression). See the real AST the parser builds, the rule set with the rules this program needs highlighted, each rewrite firing on its subtree (before → after), the finished standardized tree, and the same tree read as a lambda-calculus term.',
      whatif: 'Try “let X = 3 and Y = 4 in X * X + Y * Y”: and turns two definitions into one tuple definition, so the lambda takes a tuple (X, Y). Try “10 @Sub 4”: the infix call becomes two nested γ nodes.',
      reality: 'Your program is lexed, parsed and standardized live by the same engine the CSE machine topic runs.'
    },
    E: [
      ['Parse', 'Tokens → AST by recursive descent.', 'Syntax-shaped tree.', 'AST', 'Source', 'AST', 'Rules.'],
      ['Rules', 'One rewrite per binding construct.', 'Remove sugar.', 'Desugaring', 'Node types', 'Rule set', 'Rewrite.'],
      ['Rewrite bottom-up', 'Post-order: children first.', 'Inner = become ready for outer rules.', 'Post-order', 'AST', 'Partial ST', 'Finish.'],
      ['Standardized tree', 'Only γ, λ, ops, τ, ->, Y*.', 'Machine-ready.', 'Core', 'Rewrites', 'ST', 'Read.'],
      ['Lambda reading', 'γ = application, λ = abstraction.', 'Meaning.', 'Lambda calculus', 'ST', 'Term', 'Compare.'],
      ['Compare', 'AST vs ST size and shape.', 'What changed.', 'Equivalence', 'Both', 'Report', 'CSE.']
    ],
    F: [
      { term: 'RPAL', alias: ['rpal', 'right reference pedagogic algorithmic language', 'functional language'], def: 'A small applicative language with tuples, conditionals and recursion, used to teach implementation.', purpose: 'Study functional language processing.', how: 'Parse → standardize → CSE machine.', example: 'let X = 3 in X + 1.', related: 'Lambda calculus', deep: '<p>No assignment: every name is bound once.</p>' },
      { term: 'Standardization', alias: ['standardization', 'standardizer', 'standardise', 'standardized tree', 'desugaring', 'st'], def: 'Rewriting the AST so binding constructs become γ and λ.', purpose: 'Small evaluator.', how: 'Post-order, one rule per node type.', example: 'let → γ(λ…).', related: 'Core language', deep: '<p>Post-order guarantees children (often = nodes) are already standard.</p>' },
      { term: 'Gamma (γ)', alias: ['gamma', 'γ', 'application', 'function application'], def: 'Application node: left child applied to right child.', purpose: 'Calls.', how: 'Juxtaposition f x, and rewrites.', example: 'γ(Fact, 5).', related: 'Lambda', deep: '<p>Every call has exactly one argument (tuples package many).</p>' },
      { term: 'Lambda (λ)', alias: ['lambda', 'λ', 'abstraction', 'fn', 'currying'], def: 'One-parameter function node: bound variable and body.', purpose: 'Functions.', how: 'Multi-parameter lambdas curried.', example: 'λN. N * 2.', related: 'Closure', deep: '<p>A parameter can be a tuple of names (,).</p>' },
      { term: 'Y* (fixed point)', alias: ['y star', 'y*', 'fixed point', 'fixed-point combinator', 'rec', 'recursion'], def: 'Operator with Y* F = F (Y* F); turns λF.body into a recursive function.', purpose: 'Recursion without self-reference.', how: 'rec X = E ⇒ X = γ(Y*, λX.E).', example: 'Fact.', related: 'η closure', deep: '<p>The CSE machine implements it with η closures that unfold on each call.</p>' },
      { term: 'within / and / @', alias: ['within', 'and', 'simultaneous definition', 'infix application', '@'], def: 'Scoped helper definitions, simultaneous definitions and infix calls.', purpose: 'Convenience syntax.', how: 'See rules.', example: '10 @Sub 4.', related: 'Tuples', deep: '<p>and becomes a tuple binding; within a nested γ/λ.</p>' }
    ],
    G: function () {
      const p = R.pipeline(R.PROGRAMS.fact);
      return {
        intro: `Program: <code>${R.PROGRAMS.fact}</code>`,
        steps: [
          ['Parse', `<div class="calc">${p.tokens} tokens → AST with ${R.size(p.ast)} nodes\n${R.dots(p.ast).slice(0, 8).join('\n')}\n…</div>`],
          ...p.steps.map((s, k) => [`Rewrite ${k + 1}: ${s.rule}`, `<div class="calc">${s.text}\n${term(s.before).slice(0, 90)}  ⇒  ${term(s.after).slice(0, 90)}</div>`]),
          ['Standardized tree', `<div class="calc">${R.size(p.st)} nodes\n${R.dots(p.st).join('\n')}</div>`],
          ['Lambda term', `<div class="calc">${term(p.st)}</div>`]
        ],
        result: `<p>${p.steps.length} rewrites (${p.steps.map(s => s.rule).join(' → ')}), AST ${R.size(p.ast)} nodes → ST ${R.size(p.st)} nodes. Running it prints <b>${p.run.out.join(' ')}</b>.</p>`,
        interpret: 'Post-order matters: the function_form must become = before rec can match rec(=(X, E)), and rec must become = before let can match let(=(X, E), P).',
        tryit: ['Standardize let X = 3 in X + 1.', '<div class="calc">γ(λX. X + 1, 3)</div>']
      };
    },
    H: {
      tables: [
        { title: 'Standardization rules', head: ['Construct', 'Rewrites to'], rows: Object.entries(R.RULES).map(([k, v]) => [k, v.split('⇒')[1].trim()]) },
        { title: 'AST vs ST', head: ['', 'AST', 'ST'], rows: [['Node types', 'Many (let, where, rec, and, …)', 'γ, λ, ops, τ, ->, Y*'], ['Shape', 'Mirrors syntax', 'Mirrors evaluation'], ['Functions', 'Multi-parameter', 'Curried'], ['Recursion', 'rec', 'Y*'], ['Used by', 'Standardizer', 'CSE machine']] }
      ],
      choose: { options: ['let rule', 'rec rule', 'and rule'], questions: [['let F = … in F 3 where F does not call itself', [3, 0, 0], [1, 0, 0], 'Plain let.'], ['A function that calls itself', [1, 3, 0], [0, 1, 0], 'Needs Y*.'], ['Two definitions made at the same time', [1, 0, 3], [0, 0, 1], 'Tuple binding.']] }
    },
    I: {
      adv: [['Tiny core', 'Evaluator needs few rules.'], ['Uniform', 'All binding is λ.'], ['Clear semantics', 'Lambda calculus meaning.'], ['Modular', 'Add sugar without touching machine.']],
      dis: [['Bigger trees', 'Extra γ/λ nodes.'], ['Performance', 'Direct let could be faster.'], ['Debugging', 'Errors refer to sugar.']],
      lim: [['Subset here', 'No type tests (isinteger etc. are built-ins).'], ['Operators kept', 'Not standardized to γ.'], ['Strings simple', 'Few built-ins.']],
      apps: [['Functional compilers', ''], ['Interpreters', ''], ['Macro expansion', ''], ['Teaching semantics', '']]
    },
    J: {
      defs: [['Standardized tree', `Tree with only ${kw('γ, λ')} and primitives.`], ['Y*', `Fixed-point operator used for ${kw('recursion')}.`], ['Currying', `Multi-parameter functions as ${kw('nested one-parameter λ')}s.`]],
      two: [['Standardize let X = E in P.', `<p>${kw('γ(λX.P, E)')}.</p>`], ['Why post-order?', `<p>Rules match ${kw('standardized children')} (= nodes).</p>`], ['What does @ become?', `<p>${kw('γ(γ(N, E₁), E₂)')}.</p>`]],
      five: [['Draw the AST and ST of let Sq x = x * x in Sq 4.', '<p>let(fcn_form(Sq, x, *), γ(Sq,4)) → γ(λSq.γ(Sq,4), λx.x*x).</p>'], ['Give all eight standardization rules.', '<p>See H.</p>']],
      ten: [['Explain RPAL standardization with the rules, apply it to a recursive program, and explain the role of Y*.', '<p>Rules, worked tree, fixed point.</p>']],
      numerical: [['How many rewrites does let rec F N = … in … need?', '<div class="calc">fcn_form, rec, let = <span class="hl">3</span></div>'], ['λ(x, y, z, E) becomes how many λ nodes?', '<div class="calc"><span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>Rules: 4.</li><li>Trees: 4.</li><li>Explanation: 2.</li></ul>',
      keywords: ['standardization', 'gamma', 'lambda', 'let', 'where', 'rec', 'Y*', 'within', 'and', 'currying', 'post-order']
    },
    K: [
      { t: 'mcq', q: 'let X = E in P standardizes to…', o: ['λ(X, γ(P, E))', 'γ(λ(X, P), E)', 'γ(E, λ(X, P))', '=(X, P)'], a: 1, why: 'Call λX.P with E.', no: ['No.', null, 'Order.', 'No.'] },
      { t: 'tf', q: 'True or false: standardization rewrites nodes in pre-order (parents before children).', a: false, why: 'Post-order.' },
      { t: 'mcq', q: 'rec X = E becomes…', o: ['X = γ(Y*, λ(X, E))', 'X = λ(X, E)', 'γ(X, E)', 'X = τ(E)'], a: 0, why: 'Fixed point.', no: [null, 'Not recursive.', 'No.', 'No.'] },
      { t: 'num', q: 'How many λ nodes does F A B C = E produce?', a: 3, tol: 0, why: 'One per parameter.' },
      { t: 'fill', q: 'The fixed-point operator in an RPAL ST is written ____.', a: ['Y*', 'Y star', 'Ystar'], why: 'Y*.' },
      { t: 'scn', q: 'X = 3 and Y = 4 standardizes to…', o: ['Two separate = nodes', '=(,(X, Y), τ(3, 4))', 'γ(X, Y)', 'within'], a: 1, why: 'Tuple binding.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'mcq', q: 'E₁ @N E₂ becomes…', o: ['γ(N, τ(E₁, E₂))', 'γ(γ(N, E₁), E₂)', 'γ(E₁, γ(N, E₂))', 'λ(N, E₁)'], a: 1, why: 'Curried call.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order the stages.', o: ['Lex', 'Parse to AST', 'Standardize to ST', 'Build control structures', 'Run the CSE machine'], why: 'Pipeline.' },
      { t: 'match', q: 'Match construct to result.', o: [['where', 'γ(λ(X, P), E)'], ['fcn_form', '= with nested λ'], ['within', '= with γ(λ…)'], ['and', 'tuple binding']], why: 'Rules.' },
      { t: 'tf', q: 'True or false: the CSE machine needs a rule for let.', a: false, why: 'Standardized away.' },
      { t: 'mcq', q: 'Which node types remain in a standardized tree?', o: ['let and where', 'γ, λ, operators, τ, ->, Y*', 'Only identifiers', 'function_form'], a: 1, why: 'Core.', no: ['Removed.', null, 'No.', 'Removed.'] }
    ],
    L: { scenario: 'Explain how a functional language implementation removes let, where and recursion before evaluation.', model: '<p>“The parser produces an AST. A <b>post-order</b> standardizer rewrites binding constructs: <b>let/where</b> become γ(λX.P, E); function definitions become nested <b>one-parameter λ</b>s; <b>and</b> becomes a tuple binding; <b>within</b> nests a λ; <b>rec</b> becomes γ(<b>Y*</b>, λX.E) so recursion is a fixed point; <b>@</b> becomes two γs. The result is a lambda-calculus term the <b>CSE machine</b> can run with only a handful of rules.”</p>', checklist: ['AST', 'Post-order', 'let/where', 'fcn_form', 'rec/Y*', 'and/within/@', 'λ term'] },
    M: {
      myths: [['Standardization changes the meaning.', 'Equivalent program.', ''], ['Recursion needs named self-reference at run time.', 'Y* supplies it.', ''], ['Multi-argument functions are primitive.', 'Curried λs or tuples.', ''], ['Order of rewrites does not matter.', 'Post-order needed for matching.', ''], ['Operators must be standardized.', 'Optional; often kept.', '']],
      sheet: { def: 'Rewrite RPAL AST into γ/λ core (ST).', flow: 'AST → post-order rewrite → ST → control structures', points: ['let/where ⇒ γ(λX.P, E).', 'fcn_form ⇒ nested λ.', 'rec ⇒ Y*.', 'and ⇒ tuple.', '@ ⇒ γγ.'], keywords: ['γ', 'λ', 'Y*', 'post-order', 'ST'], formula: 'let X = E in P ⇒ γ(λX.P, E)' }
    }
  });
})();
