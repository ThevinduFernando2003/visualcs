/* VisualCS content — safe compiler optimisation: an optimisation must preserve observable behaviour for every input, memory aliasing (*xp += *yp twice vs *xp += 2 * *yp), side effects (f() + f() vs 2 * f()), local passes on three-address code (constant folding and propagation, common-subexpression elimination, copy propagation, dead-code elimination), loop-invariant code motion and its savings (sections A–M). Simulation: js/viz/safe-compiler-optimisations.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('safe-compiler-optimisations', {
    tagline: 'An optimisation is <b>safe</b> only if the program behaves the same for <b>every</b> input. Two traps are classic: <b>aliasing</b> (when xp = yp, <code>*xp += *yp; *xp += *yp</code> ≠ <code>*xp += 2 * *yp</code>) and <b>side effects</b> (if f changes state, <code>f() + f()</code> ≠ <code>2 * f()</code>). Safe local passes then fold constants, share subexpressions and delete dead code.',
    A: {
      what: '<p>Optimisers transform code to make it faster or smaller, but each transformation must <b>preserve semantics</b>: the same outputs, the same side effects and the same termination, for all inputs. Two classic exam examples show where an obvious rewrite fails.</p><ul><li><b>Aliasing.</b> <code>void f1(int *xp, int *yp) { *xp += *yp; *xp += *yp; }</code> looks equal to <code>f2: *xp += 2 * *yp</code>. With x = 3 and y = 3 in separate locations, both give 9. But if xp and yp point to the same location (value 3): f1 doubles to 6, then doubles again to 12, while f2 gives 3 + 2·3 = 9. The compiler can apply the rewrite only if it proves the pointers <b>never alias</b>, for example with alias analysis or C’s <code>restrict</code>.</li><li><b>Side effects.</b> <code>f() + f()</code> → <code>2 * f()</code> is unsafe if f has a side effect, such as incrementing a counter, printing or reading input. With a counter starting at 0, f() + f() = 1 + 2 = 3, but 2 * f() = 2, and the counter ends at 1 instead of 2. The rewrite is safe only for <b>pure</b> functions.</li></ul><p>Safe classical optimisations on <b>three-address code</b> (t := a op b) include:</p><ul><li><b>Constant folding</b> computes 4 * 2 = 8 at compile time.</li><li><b>Constant propagation</b> replaces a variable known to hold a constant with that constant.</li><li><b>Common-subexpression elimination (CSE)</b> reuses b + c when c + b (commutative) appears later with unchanged operands.</li><li><b>Copy propagation</b> replaces x after x := y with y.</li><li><b>Dead-code elimination</b> removes assignments whose results are never used.</li><li><b>Strength reduction</b> replaces x * 2 by x + x or a shift.</li><li><b>Algebraic simplification</b> rewrites a * 0 → 0, but only if evaluating a has no side effect.</li><li><b>Loop-invariant code motion (LICM)</b> hoists computations that do not change inside a loop. With n iterations, a body of k instructions and i of them invariant, executed work goes from n·k to i + n·(k − i), saving (n − 1)·i. For n = 100, k = 5, i = 2 that is 500 → 302.</li></ul><p>Every pass needs a <b>safety condition</b>: no intervening writes (CSE), no side effects (dead code, algebraic), no aliasing (memory rewrites), and a loop that runs at least once or an expression that cannot trap (LICM).</p>',
      why: 'An optimiser that is fast but occasionally wrong is worse than none; knowing the safety conditions is what separates real optimisations from tempting bugs.',
      problem: 'Make code faster without changing what it does for any input.',
      where: 'Every optimising compiler (GCC, LLVM, JITs), static analysers, the C restrict keyword, pure-function annotations.',
      happens: 'Intermediate code → analyse (aliasing, purity, liveness, invariance) → apply only proven-safe transformations → repeat passes.',
      model: '<b>A recipe shortcut:</b> “add a spoon of salt twice” equals “add two spoons”, unless the two spoons are the same spoon being refilled from the pot you are salting (aliasing), or each spoonful also rings a bell you need to hear twice (side effect).',
      outcomes: ['Define a safe optimisation.', 'Show the aliasing counter-example.', 'Show the side-effect counter-example.', 'Apply folding, CSE, copy propagation and dead-code elimination.', 'Compute loop-invariant code-motion savings.', 'State each pass’s safety condition.']
    },
    B: {
      title: 'The faster function that broke',
      story: 'A team rewrote f1 (*xp += *yp twice) as f2 (*xp += 2 * *yp). It passed all their tests, where x and y were distinct variables (3, 3 → 9). Then a caller passed the same address twice. f1 returned 12 and f2 returned 9, and the bug report took days to reproduce. In another module, someone replaced next_id() + next_id() with 2 * next_id(), and ids began to skip. Their compiler made neither change on its own. Alias analysis could not rule out xp = yp, and next_id was not marked pure. It happily folded 4 * 2, merged b + c with c + b, and deleted three unused temporaries, cutting a block from 9 to 6 instructions. It also hoisted two invariant operations out of a 100-iteration loop, cutting the work from 500 to 302 operations.',
      life: [['🧂', 'Same spoon twice', 'Aliasing.'], ['🔔', 'Bell each spoonful', 'Side effect.'], ['🧮', 'Pre-computed total', 'Constant folding.'], ['♻️', 'Reuse a result', 'CSE.'], ['🧳', 'Pack once before the trip', 'LICM.']],
      tech: [['LLVM', 'Alias analysis passes', ''], ['GCC', '-O2 local + loop opts', ''], ['C restrict', 'No-alias promise', ''], ['JITs', 'Speculative opts with checks', '']],
      map: [['Same spoon', 'Aliased pointers', ''], ['Bell', 'Side effect', ''], ['Pre-computed', 'Folding', ''], ['Pack once', 'Hoisting', '']],
      reality: 'Undefined behaviour in C (such as strict-aliasing violations) gives compilers licence to assume things programmers sometimes break, which leads to surprising results.'
    },
    C: {
      intro: 'Counter-examples and savings.',
      math: `<div class="formula">aliasing (x = 3, xp = yp): f1 → 6 → 12 · f2 → 3 + 2·3 = 9 ⇒ unsafe unless no-alias is proven</div>
        <div class="formula">side effect (counter c = 0, f = ++c): f() + f() = 1 + 2 = 3 · 2·f() = 2 ⇒ unsafe unless f is pure</div>
        <div class="formula">LICM: work n·k → i + n(k − i), saving (n − 1)·i · n = 100, k = 5, i = 2: 500 → 302</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Is the rewrite safe?', desc: 'Every optimisation needs its proof obligation.',
        nodes: [['r', 10, 80, 200, 60, 'Candidate rewrite', '', 'blue'], ['a', 260, 20, 240, 50, 'Aliasing?', 'alias analysis / restrict', 'amber'], ['s', 260, 90, 240, 50, 'Side effects?', 'purity', 'amber'], ['l', 260, 160, 240, 50, 'Liveness / invariance?', 'data flow', 'amber'], ['ok', 560, 80, 200, 60, 'Apply', 'proven safe', 'green'], ['no', 820, 80, 200, 60, 'Keep original', 'cannot prove', 'red']],
        edges: [['r', 'a', ''], ['r', 's', ''], ['r', 'l', ''], ['a', 'ok', 'no'], ['s', 'ok', 'no'], ['l', 'ok', 'yes'], ['ok', 'no', 'else']]
      },
      legend: [['amber', 'Check'], ['green', 'Safe'], ['red', 'Unsafe']]
    },
    D: {
      intro: 'Run the aliasing and side-effect counter-examples with your own values, then watch a block of three-address code shrink through constant folding, CSE, copy propagation and dead-code elimination, and compute loop-invariant code-motion savings. Sliders set x, y and the loop iteration count.',
      whatif: 'If x = 0, does the aliasing example still expose the bug?',
      reality: 'Compilers run these passes many times, since each one exposes opportunities for others.'
    },
    E: [
      ['Safety', 'Same behaviour, all inputs.', 'Correctness.', 'semantics preserved', 'Rewrite', 'Obligation', 'Aliasing.'],
      ['Aliasing', 'xp = yp breaks it.', 'Memory.', '12 vs 9', 'Pointers', 'Unsafe', 'Effects.'],
      ['Side effects', 'Calls change state.', 'Purity.', '3 vs 2', 'Calls', 'Unsafe', 'Local passes.'],
      ['Local passes', 'Fold, CSE, copy prop.', 'Safe simplification.', '4*2 → 8', 'TAC', 'Smaller TAC', 'Dead code.'],
      ['Dead code', 'Remove unused results.', 'Size.', '9 → 6', 'Liveness', 'Fewer instr', 'Loops.'],
      ['Loop-invariant motion', 'Hoist invariants.', 'Speed.', '500 → 302', 'Loop', 'Savings', 'Done.']
    ],
    F: [
      { term: 'Safe optimisation', alias: ['safe optimisation', 'safe optimization', 'semantics preserving', 'correct optimisation'], def: 'A transformation that preserves observable behaviour for all inputs.', purpose: 'Speed without bugs.', how: 'Prove the safety condition.', example: 'Constant folding.', related: 'Aliasing', deep: '<p>“Observable” includes outputs, side effects and termination.</p>' },
      { term: 'Aliasing', alias: ['aliasing', 'alias', 'alias analysis', 'restrict', 'pointer aliasing'], def: 'Two names (pointers) referring to the same memory location.', purpose: 'Blocks memory rewrites.', how: 'Alias analysis or restrict.', example: 'xp = yp: 12 vs 9.', related: 'Safe optimisation', deep: '<p>May-alias forces conservative code.</p>' },
      { term: 'Side effect', alias: ['side effect', 'pure function', 'purity', 'impure'], def: 'A change of state beyond returning a value.', purpose: 'Blocks merging or removing calls.', how: 'Purity analysis.', example: 'f() + f() = 3 vs 2f() = 2.', related: 'Safe optimisation', deep: '<p>I/O, globals, counters.</p>' },
      { term: 'Constant folding', alias: ['constant folding', 'constant propagation', 'compile-time evaluation'], def: 'Evaluating constant expressions at compile time and propagating results.', purpose: 'Remove runtime work.', how: 'Track known constants.', example: '4*2 → 8; a → 8.', related: 'Copy propagation', deep: '<p>Must respect overflow and floating-point rules.</p>' },
      { term: 'Common-subexpression elimination', alias: ['cse', 'common subexpression', 'common-subexpression elimination', 'value numbering'], def: 'Reusing an already computed equal expression.', purpose: 'Avoid recomputation.', how: 'Match operands and operator; check no intervening writes.', example: 'b + c and c + b.', related: 'Copy propagation', deep: '<p>Commutativity lets c + b match b + c.</p>' },
      { term: 'Dead-code elimination', alias: ['dead code', 'dead-code elimination', 'dce', 'liveness'], def: 'Deleting computations whose results are never used.', purpose: 'Smaller, faster code.', how: 'Backward liveness.', example: 'Unused t3.', related: 'Side effect', deep: '<p>Only if the computation has no side effects.</p>' },
      { term: 'Loop-invariant code motion', alias: ['licm', 'loop-invariant code motion', 'hoisting', 'loop invariant'], def: 'Moving computations that do not change in a loop to before it.', purpose: 'Fewer executed operations.', how: 'Find invariant operands; hoist.', example: '500 → 302.', related: 'Dead-code elimination', deep: '<p>Careful with zero-trip loops and traps.</p>' }
    ],
    G: function () {
      const D = VCS.cd, a0 = D.aliasCheck(3, 3, false), a1 = D.aliasCheck(3, 3, true), s = D.sideEffect(0), P = D.optimise(D.TAC, ['x', 'y', 'z']), L = D.licm(100, 5, 2);
      const show = c => c.map(([d, a, o, b]) => o ? `${d} = ${a} ${o} ${b}` : `${d} = ${a}`).join('; ');
      return {
        intro: 'Two unsafe rewrites, one optimised block and one loop.',
        steps: [
          ['Aliasing', `<div class="calc">distinct: f1 ${a0.original}, f2 ${a0.optimised} · same location: f1 ${a1.original}, f2 ${a1.optimised} → ${a1.safe ? 'safe' : 'UNSAFE'}</div>`],
          ['Side effects', `<div class="calc">f() + f() = ${s.original}; 2·f() = ${s.optimised} → ${s.safe ? 'safe' : 'UNSAFE'}</div>`],
          ['Original TAC', `<div class="calc">${show(P[0].code)}</div>`],
          ['Folding + CSE + copies', `<div class="calc">${show(P[3].code)}</div>`],
          ['Dead code', `<div class="calc">${show(P[4].code)} (${P[0].code.length} → ${P[4].code.length})</div>`],
          ['LICM', `<div class="calc">n = 100, k = 5, i = 2: ${L.before} → ${L.after} (saved ${L.saved})</div>`]
        ],
        result: '<p>Both “obvious” rewrites fail on a specific input; the local passes are safe and remove a third of the block.</p>',
        interpret: 'One counter-example is enough to reject an optimisation.',
        tryit: ['Aliasing with x = 0?', '<div class="calc">f1 0, f2 0 → <span class="hl">hides the bug</span></div>'],
        verify: { alias: [a0.safe, a1.safe, a1.original, a1.optimised], side: [s.original, s.optimised], sizes: P.map(p => p.code.length), licm: [L.before, L.after, L.saved] }
      };
    },
    H: {
      tables: [
        { title: 'Optimisations and safety conditions', head: ['Optimisation', 'Safe when'], rows: [['*xp += 2 * *yp', 'xp and yp never alias'], ['f() + f() → 2·f()', 'f is pure'], ['Constant folding', 'Same arithmetic semantics'], ['CSE', 'No intervening writes to operands'], ['Dead-code elimination', 'No side effects'], ['a * 0 → 0', 'a has no side effects / traps'], ['LICM', 'Operands invariant; no trap or zero-trip issue']] },
        { title: 'Pass results on the block', head: ['Pass', 'Instructions'], rows: [['Original', '9'], ['Folding + propagation', '9'], ['CSE', '9'], ['Copy propagation', '9'], ['Dead-code elimination', '6']] },
        { title: 'Counter-examples', head: ['Rewrite', 'Original', 'Optimised'], rows: [['Aliasing (x = 3, xp = yp)', '12', '9'], ['Side effect (c = 0)', '3', '2']] }
      ],
      choose: { options: ['Safe', 'Unsafe', 'Depends'], questions: [['Replacing 4 * 2 with 8', [3, 0, 0], [1, 0, 0], 'Folding.'], ['f() + f() → 2·f() for f that prints', [0, 3, 0], [0, 1, 0], 'Side effect.'], ['*xp += 2 * *yp with unknown pointers', [0, 1, 3], [0, 0, 1], 'Needs alias proof.']] }
    },
    I: {
      adv: [['Faster code', 'Less work.'], ['Smaller code', 'Dead code gone.'], ['Automatic', 'Programmer writes clearly.'], ['Composable passes', 'Enable each other.']],
      dis: [['Analysis cost', 'Compile time.'], ['Conservatism', 'May-alias blocks wins.'], ['Debugging harder', 'Code moved.']],
      lim: [['Pointer analysis undecidable', 'Approximate.'], ['Purity unknown', 'Separate compilation.'], ['UB assumptions', 'Surprises.']],
      apps: [['GCC/LLVM', ''], ['JITs', ''], ['restrict', ''], ['Pure annotations', '']]
    },
    J: {
      defs: [['Safe optimisation', `Preserves behaviour for ${kw('all inputs')}.`], ['Aliasing', `Two pointers to the ${kw('same location')}.`], ['Loop-invariant code motion', `${kw('Hoist')} unchanging computations out of loops.`]],
      two: [['Why is *xp += 2 * *yp unsafe?', '<p>xp = yp gives 12 vs 9.</p>'], ['Why is 2 * f() unsafe?', '<p>Side effects: 3 vs 2.</p>'], ['State the condition for dead-code elimination.', '<p>Result unused and no side effects.</p>']],
      five: [['Optimise the given three-address block step by step.', '<p>Fold, CSE, copy, DCE: 9 → 6.</p>'], ['Compute LICM savings for n = 100, k = 5, i = 2.', '<p>500 → 302.</p>']],
      ten: [['Explain with examples when compiler optimisations are unsafe and list safe local optimisations.', '<p>Full answer.</p>']],
      numerical: [['f1 with xp = yp, x = 3?', '<div class="calc"><span class="hl">12</span></div>'], ['f() + f() with c = 0?', '<div class="calc"><span class="hl">3</span></div>'], ['LICM operations after?', '<div class="calc"><span class="hl">302</span></div>']],
      marks: '<ul class="mb-0"><li>Aliasing: 3.</li><li>Side effects: 3.</li><li>Local passes: 4.</li></ul>',
      keywords: ['safe optimisation', 'semantics', 'aliasing', 'restrict', 'side effect', 'pure function', 'constant folding', 'CSE', 'copy propagation', 'dead-code elimination', 'LICM', 'three-address code']
    },
    K: [
      { t: 'num', q: 'x = 3 and xp = yp both point to x. What does f1 (*xp += *yp; *xp += *yp) leave in x?', a: 12, tol: 0, why: '3 → 6 → 12.' },
      { t: 'num', q: 'Counter c = 0, f() returns ++c. What is f() + f()?', a: 3, tol: 0, why: '1 + 2.' },
      { t: 'mcq', q: '*xp += 2 * *yp is a safe replacement for two *xp += *yp when…', o: ['xp and yp never alias', 'x is positive', 'y is constant', 'Always'], a: 0, why: 'Aliasing.', no: [null, 'Irrelevant.', 'Still aliasing.', 'No.'] },
      { t: 'tf', q: 'True or false: dead-code elimination may delete a call that prints, if its return value is unused.', a: false, why: 'Side effect.' },
      { t: 'tf', q: 'True or false: one counter-example input is enough to show an optimisation unsafe.', a: true, why: 'All inputs.' },
      { t: 'fill', q: 'Moving an unchanging computation out of a loop is loop-invariant code ____.', a: ['motion'], why: 'LICM.' },
      { t: 'match', q: 'Match the pass to its effect.', o: [['Constant folding', '4*2 → 8'], ['CSE', 'Reuse b + c'], ['Copy propagation', 'x := y; use y'], ['Dead-code elimination', 'Remove unused t']], why: 'Passes.' },
      { t: 'scn', q: 'A C function takes two pointers that the caller guarantees never overlap. How can it tell the compiler?', o: ['Mark them restrict', 'Use volatile', 'Make them const', 'Nothing'], a: 0, why: 'No-alias promise.', no: [null, 'Opposite.', 'Not aliasing.', 'restrict exists.'] },
      { t: 'mcq', q: 'LICM savings with n = 100 iterations and 2 invariant instructions?', o: ['198', '200', '2', '500'], a: 0, why: '(n − 1)·i.', no: [null, 'Forgot the hoisted copy.', 'No.', 'Total before.'] },
      { t: 'order', q: 'Order the local passes as applied in the example.', o: ['Constant folding/propagation', 'Common subexpressions', 'Copy propagation', 'Dead-code elimination'], why: 'Pipeline.' }
    ],
    L: { scenario: 'Discuss safe optimisation.', model: '<p>“An optimisation is <b>safe</b> if behaviour is unchanged for every input. Replacing *xp += *yp twice with *xp += 2 * *yp fails under <b>aliasing</b>: with xp = yp and x = 3, the original gives 12 and the rewrite 9, so it needs a no-alias proof such as restrict. Replacing f() + f() with 2·f() fails with <b>side effects</b>: with a counter, 3 vs 2, so f must be pure. Safe local passes are <b>constant folding</b>, <b>CSE</b>, <b>copy propagation</b> and <b>dead-code elimination</b> (9 → 6 instructions), plus <b>LICM</b>, which saves (n − 1)·i operations (500 → 302).”</p>', checklist: ['Definition', 'Aliasing example', 'Side-effect example', 'Conditions', 'Folding', 'CSE', 'DCE', 'LICM'] },
    M: {
      myths: [['If it passes tests, the optimisation is safe.', 'Needs all inputs.', ''], ['Pointers to different names never alias.', 'Callers can pass the same.', ''], ['Unused calls can be deleted.', 'Side effects.', ''], ['a * 0 is always 0.', 'Evaluation of a may have effects.', ''], ['Hoisting is always safe.', 'Zero-trip loops, traps.', '']],
      sheet: { def: 'Optimise only what you can prove unchanged.', flow: 'TAC → analyse → safe passes → repeat', points: ['Aliasing: 12 vs 9.', 'Side effects: 3 vs 2.', 'Fold, CSE, copy, DCE.', '9 → 6.', 'LICM (n − 1)·i.', 'restrict, pure.'], keywords: ['safe', 'alias', 'side effect', 'LICM'], formula: 'saved = (n − 1)·i' }
    }
  });
})();
