/* VisualCS content — the CSE (Control-Stack-Environment) machine: control structures from a standardized tree, the 13 evaluation rules, environments and closures, conditionals, tuples and recursion with Y* and η (sections A–M). Engine: VCS.rpal in js/algos.js. Simulation: js/viz/cse-machine.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const R = VCS.rpal;
  const ruleCount = steps => { const c = {}; steps.forEach(s => { if (s.rule) c[s.rule] = (c[s.rule] || 0) + 1; }); return c; };
  /** Environment tree from a run: [{id, parent, binds}] */
  const envTree = run => [{ id: 0, parent: null, binds: 'primitives' }, ...run.steps.map(s => /new e(\d+) \[(.*)\] parent e(\d+)/.exec(s.note)).filter(Boolean).map(m => ({ id: +m[1], parent: +m[3], binds: m[2] }))];
  R.ruleCount = ruleCount; R.envTree = envTree;

  VCS.defineTopic('cse-machine', {
    tagline: 'Run functional programs on an abstract machine with three parts: a <b>Control</b> list of instructions, a value <b>Stack</b> and a tree of <b>Environments</b>. Flatten the standardized tree into control structures δ, then watch the 13 rules — closures, application, environment exit, conditionals, tuples and Y*/η recursion — compute 5! = 120.',
    A: {
      what: 'The CSE machine evaluates a standardized RPAL tree. First the ST is flattened into control structures: a pre-order listing of the tree, where each λ’s body becomes its own control structure δk (the λ item stores k and its bound variable) and each conditional B -> T | E becomes δthen δelse β followed by B. The machine then repeats one rule at a time, popping the rightmost control item: constants and names push values (looking names up in the current environment); a λ pushes a closure that remembers the current environment; γ pops a rator and a rand — if the rator is a closure, a new environment binding its variable to the rand is created (child of the closure’s environment), its marker is pushed on both control and stack and the body δk is loaded; when that marker reaches the top of control, the result is moved below the marker and the previous environment is restored. Other rules handle operators, β (choose a branch), τ (build a tuple), tuple selection, built-ins, and recursion: γ applied to Y* turns a closure into an η closure, and applying an η unfolds it once into the λ applied to itself.',
      why: 'The CSE machine is a precise operational semantics: it shows exactly how closures capture environments, why lexical scope works, how currying and tuples are applied, and how recursion can be implemented without any global self-reference. The same ideas appear in Landin’s SECD machine, Lisp/Scheme interpreters and every functional runtime.',
      problem: 'Evaluate a lambda-calculus program with lexical scoping, step by step, using only a few mechanical rules.',
      where: 'Interpreters for functional languages, teaching semantics, closure-based runtimes (JavaScript, Python, Scheme), abstract machines such as SECD, CEK and the JVM’s frames.',
      happens: 'ST → control structures δ0, δ1 … → initial state (e0 marker, δ0) → apply rules until control is empty → value on the stack (output via Print).',
      model: '<b>A chef with recipe cards and a counter:</b> the control is the pile of recipe steps still to do (read from the top), the stack is the counter where finished components wait, and environments are labelled spice racks — each new sub-recipe gets its own rack that can also reach the rack it was written next to.',
      outcomes: ['Generate control structures from an ST.', 'Apply the CSE rules by hand.', 'Draw the environment tree.', 'Explain closures and lexical scoping.', 'Trace a conditional and a tuple.', 'Explain recursion with Y* and η.']
    },
    B: {
      title: 'Computing 5! without a loop',
      story: 'The factorial program standardizes to γ(λFact. Print (Fact 5), γ(Y*, λFact. λN. N eq 0 -> 1 | N * Fact (N − 1))). The control structures: δ0 = γ λ1 γ Y* λ2, δ1 = γ Print γ Fact 5, δ2 = λ3 (the N function), δ3 = δ4 δ5 β eq N 0, δ4 = 1, δ5 = * N γ Fact − N 1. The machine first makes a closure λ2 and applies Y* to it, getting η2. Then λ1 is applied to η2: environment e1 binds Fact = η2. Now each call Fact N meets an η on the stack: rule 13 unfolds it — λ2 is applied to η2 itself, producing the N-function with Fact bound to η2 again — and then that function is applied to N. Each call makes two environments (Fact and N), conditionals choose δ4 or δ5, and multiplications unwind as the environment markers exit. 102 rule applications and 14 environments later, Print outputs 120.',
      life: [['🧑‍🍳', 'Recipe steps and a counter', 'Control and stack.'], ['🗄️', 'Labelled spice racks', 'Environments.'], ['📦', 'A sealed meal kit with its own ingredients', 'Closure.'], ['🪞', 'A mirror that hands you another mirror', 'Y*/η recursion.'], ['🚪', 'Leaving a room puts things back', 'Environment exit.']],
      tech: [['Control', 'Instructions to do', ''], ['Stack', 'Computed values', ''], ['Environment', 'Name bindings + parent', ''], ['Closure', 'λ + environment', ''], ['η closure', 'Recursive closure', '']],
      map: [['Recipe pile', 'Control', ''], ['Counter', 'Stack', ''], ['Spice rack', 'Environment', ''], ['Meal kit', 'Closure', '']],
      reality: 'Real implementations compile closures to code pointers plus captured variables and keep environments on a stack when they do not escape, but the CSE rules describe exactly what those optimisations must preserve.'
    },
    C: {
      intro: 'Three components, thirteen rules.',
      math: `<div class="formula">state = (Control, Stack, Env) &nbsp;&nbsp; γ with ⟨λk x, e⟩ and rand v: &nbsp; new eₙ = [x ↦ v] → e; &nbsp; Control += eₙ δk; &nbsp; Stack += eₙ</div>
        <div class="formula" style="font-size:1rem">Y* ⟨λk, e⟩ ⇒ ⟨ηk, e⟩ &nbsp;&nbsp;&nbsp; γ with ⟨ηk, e⟩ and v ⇒ Control += γ γ; Stack += ⟨λk, e⟩ ⟨ηk, e⟩ v</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The CSE machine', desc: 'Control structures generated from the standardized tree feed the control; each rule pops from the control, reads or pushes values on the stack and creates or restores environments.',
        nodes: [['st', 10, 70, 160, 60, 'Standardized tree', 'γ, λ, ops', 'slate'], ['d', 210, 70, 190, 60, 'Control structures', 'δ0, δ1, …', 'purple'], ['c', 450, 10, 180, 56, 'Control', 'pop rightmost', 'blue'], ['s', 450, 130, 180, 56, 'Stack', 'values, closures', 'amber'], ['e', 680, 70, 190, 60, 'Environments', 'tree of bindings', 'green'], ['o', 920, 70, 160, 60, 'Result', 'value / Print', 'red']],
        edges: [['st', 'd', ''], ['d', 'c', 'load δ'], ['c', 's', 'rules'], ['s', 'e', 'bind'], ['e', 'c', 'look up'], ['s', 'o', '']]
      },
      legend: [['purple', 'Compiled code'], ['blue', 'Instructions'], ['amber', 'Values'], ['green', 'Scope']]
    },
    D: {
      intro: 'Choose a program (or type one). See its control structures, then step the machine — the rightmost control item is popped each step and the rule number is shown. Scrub with the step slider, view the environment tree it built, and a histogram of which rules fired.',
      whatif: 'Try the and program: one λ with a tuple parameter binds X and Y at once (rule 11). Try the tuple program: T 2 selects an element (rule 10). Factorial uses rules 12 and 13 for recursion.',
      reality: 'Every step is a real machine transition; the printed output comes from executing Print.'
    },
    E: [
      ['Control structures', 'Pre-order flatten; λ bodies and branches become new δ.', 'Code for the machine.', 'Flattening', 'ST', 'δ0…δk', 'Start.'],
      ['Initial state', 'Control: e0 δ0; stack: e0.', 'Primitive environment.', 'Bootstrapping', 'δ0', 'State', 'Run.'],
      ['Values and closures', 'Rules 1–2: push values, closures capture env.', 'Lexical scope.', 'Closure', 'Names, λ', 'Stack items', 'Apply.'],
      ['Application and exit', 'Rules 3–5, 11: new env, load δ; exit restores.', 'Calls.', 'Environment', 'γ', 'Results', 'Branches.'],
      ['Operators, β, τ', 'Rules 6–10.', 'Arithmetic, choice, tuples.', 'Primitives', 'Values', 'Values', 'Recursion.'],
      ['Recursion', 'Rules 12–13: Y* makes η; η unfolds once per call.', 'Loops without loops.', 'Fixed point', 'η', 'Result', 'Done.']
    ],
    F: [
      { term: 'Control structure (δ)', alias: ['control structure', 'delta', 'δ', 'control', 'flattening'], def: 'A flat instruction list from a pre-order traversal of part of the ST.', purpose: 'Code for the machine.', how: 'λ bodies and conditional branches get their own δ.', example: 'δ3 = δ4 δ5 β eq N 0.', related: 'Bytecode', deep: '<p>Executed right to left: the rightmost item is popped first.</p>' },
      { term: 'Environment', alias: ['environment', 'env', 'scope', 'binding', 'e0', 'environment marker'], def: 'A set of bindings with a link to a parent environment.', purpose: 'Look up names.', how: 'Created at each closure application; the parent is the closure’s environment.', example: 'e1: Fact = η.', related: 'Lexical scoping', deep: '<p>Markers on control and stack delimit when an environment is active.</p>' },
      { term: 'Closure', alias: ['closure', 'lambda closure', 'λ closure', 'function value'], def: 'A λ together with the environment where it was created.', purpose: 'Lexical scope.', how: 'Rule 2 pushes ⟨λk, x, e_current⟩.', example: '[λ3 N, e2].', related: 'Environment', deep: '<p>Applying it uses its stored environment, not the caller’s.</p>' },
      { term: 'β (beta) and conditionals', alias: ['beta', 'β', 'conditional', '->', 'branch'], def: 'Control item that pops a truth value and keeps one of δthen / δelse.', purpose: 'Lazy branches.', how: 'B -> T | E ⇒ δT δE β B.', example: 'N eq 0 false → δ5.', related: 'Short-circuit', deep: '<p>Only the chosen branch is ever evaluated.</p>' },
      { term: 'η closure', alias: ['eta', 'η', 'eta closure', 'y star', 'y*', 'recursion', 'fixed point'], def: 'A recursive closure made by applying Y* to a λ closure.', purpose: 'Recursion.', how: 'Applying η to v: stack λ η v, control γ γ.', example: 'Fact = η2.', related: 'Fixed-point combinator', deep: '<p>Unfolds exactly once per recursive call — no infinite structure is built.</p>' },
      { term: 'Tuple (τ)', alias: ['tuple', 'tau', 'τ', 'aug', 'order', 'nil'], def: 'Built by τn from the top n stack values; applying a tuple to an integer selects an element.', purpose: 'Data.', how: 'Rules 9 and 10.', example: '(2, 5, 9) 2 = 5.', related: 'Arrays', deep: '<p>A tuple parameter binds several names (rule 11).</p>' }
    ],
    G: function () {
      const p = R.pipeline(R.PROGRAMS.and), f = R.pipeline(R.PROGRAMS.fact), rc = ruleCount(f.run.steps);
      return {
        intro: `Program: <code>${R.PROGRAMS.and}</code>`,
        steps: [
          ['Control structures', `<div class="calc">${p.deltas.map(d => `δ${d.k} = ${d.items.map(R.showItem).join(' ')}`).join('\n')}</div>`],
          ['Trace', `<div class="calc">${p.run.steps.map((s, k) => `${String(k).padStart(2)} r${String(s.rule).padEnd(2)} C: ${s.C.join(' ').padEnd(26)} S: ${s.S.join(' ')}`).join('\n')}</div>`],
          ['Result', `<div class="calc">value <span class="hl">${R.show(p.run.result)}</span> after ${p.run.steps.length - 1} rules, ${p.run.envs} environments</div>`],
          ['Factorial', `<div class="calc">${f.deltas.length} control structures, ${f.run.steps.length - 1} rules, ${f.run.envs} environments, output ${f.run.out.join(' ')}\nrule counts: ${Object.entries(rc).filter(([k]) => +k).map(([k, v]) => `r${k}×${v}`).join(' ')}</div>`]
        ],
        result: `<p>The and program gives ${R.show(p.run.result)}; factorial prints ${f.run.out.join(' ')} using ${rc[13] || 0} η unfoldings (one per call of Fact).</p>`,
        interpret: 'Environment markers make returns explicit: the value computed inside e1 is moved below e1’s marker, and the machine returns to e0.',
        tryit: ['Control structures for (fn x. x + 1) 4?', '<div class="calc">δ0 = γ λ1^x 4;  δ1 = + x 1</div>']
      };
    },
    H: {
      tables: [
        { title: 'The CSE rules', head: ['Rule', 'Action'], rows: Object.entries(R.CSE_RULES).map(([k, v]) => [k, v]) },
        { title: 'Stack items', head: ['Item', 'Meaning'], rows: [['value', 'Integer, truth value, string, tuple, dummy'], ['⟨λk x e⟩', 'Closure'], ['⟨ηk x e⟩', 'Recursive closure'], ['eₙ', 'Environment marker'], ['Y*', 'Fixed-point operator']] }
      ],
      choose: { options: ['Rule 4 (closure)', 'Rule 13 (η)', 'Rule 8 (β)'], questions: [['γ with a λ closure on top', [3, 0, 0], [1, 0, 0], 'Apply.'], ['γ with an η on top', [0, 3, 0], [0, 1, 0], 'Unfold.'], ['β on control', [0, 0, 3], [0, 0, 1], 'Branch.']] }
    },
    I: {
      adv: [['Precise', 'Operational semantics.'], ['Lexical scoping explained', 'Closures.'], ['Small', '13 rules.'], ['Recursion without self-reference', 'Y*.']],
      dis: [['Slow', 'Interpretive overhead.'], ['Many environments', 'Allocation.'], ['Hard to trace by hand', 'Long.']],
      lim: [['No mutation', 'Pure subset.'], ['Eager arguments', 'Call by value.'], ['No tail-call removal', 'Stack growth.']],
      apps: [['Interpreters', ''], ['Semantics teaching', ''], ['Closure runtimes', ''], ['Abstract machines (SECD, CEK)', '']]
    },
    J: {
      defs: [['Closure', `A ${kw('λ plus its environment')}.`], ['Environment', `Bindings with a ${kw('parent link')}.`], ['η closure', `Recursive closure from ${kw('Y*')}.`]],
      two: [['What happens on γ with a closure?', `<p>${kw('New environment')}, marker on control and stack, load δ.</p>`], ['Role of environment markers?', `<p>Delimit scope; ${kw('restore')} previous env on exit.</p>`], ['How does β work?', `<p>Pops a truth value, ${kw('keeps one branch')}.</p>`]],
      five: [['Generate control structures for a given ST.', '<p>Pre-order; λ and branches separate.</p>'], ['Trace let X = 3 in X + 1 on the CSE machine.', '<p>γ λ1^X 3 … 4.</p>']],
      ten: [['Explain the CSE machine with all rules, trace a recursive program and draw the environment tree.', '<p>Rules, trace, tree.</p>']],
      numerical: [['How many environments does let X = 3 and Y = 4 in X*X + Y*Y create (including e0)?', '<div class="calc"><span class="hl">2</span></div>'], ['How many control structures for the factorial program?', '<div class="calc"><span class="hl">6</span></div>']],
      marks: '<ul class="mb-0"><li>Control structures: 3.</li><li>Trace: 4.</li><li>Environments: 3.</li></ul>',
      keywords: ['control', 'stack', 'environment', 'closure', 'gamma', 'lambda', 'beta', 'tau', 'eta', 'Y*', 'rule']
    },
    K: [
      { t: 'mcq', q: 'In the CSE machine, a λ on the control becomes…', o: ['A new environment', 'A closure pushed on the stack', 'Nothing', 'A tuple'], a: 1, why: 'Rule 2.', no: ['Rule 4.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: the new environment created on application has the caller’s environment as parent.', a: false, why: 'The closure’s environment — lexical scoping.' },
      { t: 'num', q: 'How many control structures does (fn x. x + 1) 4 need?', a: 2, tol: 0, why: 'δ0 and the body δ1.' },
      { t: 'mcq', q: 'B -> T | E is flattened as…', o: ['B T E', 'δT δE β B', 'β B T E', 'γ B T E'], a: 1, why: 'Branches stay unevaluated.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'fill', q: 'Applying Y* to a closure produces an ____ closure.', a: ['eta', 'η'], why: 'η.' },
      { t: 'scn', q: 'An environment marker e3 reaches the top of control. The machine…', o: ['Crashes', 'Removes e3 from the stack below the value and restores the previous environment', 'Creates e4', 'Clears the stack'], a: 1, why: 'Rule 5.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'mcq', q: 'Applying a tuple to 2 does…', o: ['Adds 2', 'Selects the second element', 'Builds a pair', 'Error'], a: 1, why: 'Rule 10.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order the steps for γ on a closure.', o: ['Pop closure and argument', 'Create a new environment binding the variable', 'Push the environment marker on control and stack', 'Load the body δ on control'], why: 'Rule 4.' },
      { t: 'match', q: 'Match.', o: [['Control', 'Instructions'], ['Stack', 'Values'], ['Environment', 'Bindings'], ['η', 'Recursion']], why: 'CSE.' },
      { t: 'num', q: 'How many environments (including e0) does factorial of 5 create in this machine?', a: 14, tol: 0, why: 'e0, e1 (Fact), then 2 per call × 6 calls.' },
      { t: 'tf', q: 'True or false: only the chosen branch of a conditional is evaluated.', a: true, why: 'β discards the other δ.' }
    ],
    L: { scenario: 'Explain how a functional program with recursion is executed by an abstract machine.', model: '<p>“The ST is flattened into <b>control structures</b>. The machine has a <b>Control</b>, a <b>Stack</b> and <b>Environments</b>. Names are looked up; λ becomes a <b>closure</b> capturing the current env; γ on a closure creates a <b>new environment</b> whose parent is the closure’s env, pushes a marker and loads the body; when the marker returns, the result moves below it and the env is restored. <b>β</b> chooses a branch, <b>τ</b> builds tuples. Recursion: <b>Y*</b> turns the λ into an <b>η</b> closure, which <b>unfolds</b> into λ applied to η on each call.”</p>', checklist: ['Control structures', 'C, S, E', 'Closure', 'New env + marker', 'Exit', 'β/τ', 'Y*/η'] },
    M: {
      myths: [['Environments follow the call chain.', 'They follow closure creation (lexical).', ''], ['Recursion needs a name lookup loop.', 'η unfolding.', ''], ['Both branches are evaluated.', 'β keeps one.', ''], ['Control is read left to right.', 'Rightmost first.', ''], ['Closures copy values.', 'They reference environments.', '']],
      sheet: { def: 'Control-Stack-Environment machine for standardized trees.', flow: 'ST → δs → rules 1–13 → value', points: ['λ → closure.', 'γ closure → new env.', 'Marker → exit.', 'β branches.', 'Y* → η; η unfolds.'], keywords: ['control', 'stack', 'environment', 'closure', 'η'], formula: 'γ⟨λk x e⟩ v ⇒ eₙ=[x↦v]→e' }
    }
  });
})();
