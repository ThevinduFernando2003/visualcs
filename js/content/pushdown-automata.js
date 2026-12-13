/* VisualCS content — pushdown automata: configurations, acceptance, nondeterministic search (configuration trees), PDAs for aⁿbⁿ, balanced brackets and palindromes, and the CFG → PDA construction that mirrors leftmost derivations (sections A–M). Simulation: js/viz/pushdown-automata.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Transition: [from, input ('' = Λ), pop ('' = nothing), to, push (string, leftmost = new top)]. Z = bottom marker. Accept by final state. */
  const PDAS = {
    anbn: { name: 'aⁿbⁿ (n ≥ 0)', start: 'q0', accept: ['q2'], delta: [['q0', 'a', '', 'q0', 'A'], ['q0', 'b', 'A', 'q1', ''], ['q1', 'b', 'A', 'q1', ''], ['q0', '', 'Z', 'q2', 'Z'], ['q1', '', 'Z', 'q2', 'Z']], sample: 'aaabbb', bad: 'aabbb' },
    brackets: { name: 'balanced brackets', start: 'q0', accept: ['q1'], delta: [['q0', '(', '', 'q0', '('], ['q0', ')', '(', 'q0', ''], ['q0', '', 'Z', 'q1', 'Z']], sample: '(()())', bad: '(()' },
    pal: { name: 'even palindromes wwᴿ', start: 'q0', accept: ['q2'], delta: [['q0', 'a', '', 'q0', 'a'], ['q0', 'b', '', 'q0', 'b'], ['q0', '', '', 'q1', ''], ['q1', 'a', 'a', 'q1', ''], ['q1', 'b', 'b', 'q1', ''], ['q1', '', 'Z', 'q2', 'Z']], sample: 'abba', bad: 'abab' }
  };
  /** Breadth-first search over configurations (state, position, stack). Returns every explored node with parent links and the accepting path. */
  function search(P, w, limit = 400) {
    const nodes = [{ q: P.start, i: 0, st: 'Z', parent: -1, depth: 0, rule: null }], seen = new Set(['' + P.start + '|0|Z']); let acc = -1;
    for (let k = 0; k < nodes.length && nodes.length < limit; k++) {
      const n = nodes[k];
      if (n.i === w.length && P.accept.includes(n.q)) { acc = k; break; }
      P.delta.forEach((t, ri) => {
        const [f, a, pop, to, push] = t; if (f !== n.q) return;
        if (a && w[n.i] !== a) return; if (pop && n.st[0] !== pop) return;
        const st = push + n.st.slice(pop ? 1 : 0), i = n.i + (a ? 1 : 0); if (st.length > w.length + 3) return;
        const key = to + '|' + i + '|' + st; if (seen.has(key)) return; seen.add(key);
        nodes.push({ q: to, i, st, parent: k, depth: n.depth + 1, rule: ri });
      });
    }
    const path = []; for (let k = acc; k >= 0; k = nodes[k].parent) path.unshift(k);
    return { nodes, acc, path, accepted: acc >= 0 };
  }
  /* CFG → PDA (top-down): one state; expand A → α by replacing A on the stack; match a terminal on top with the input. */
  const CFG = { start: 'S', rules: [['S', 'aSa'], ['S', 'bSb'], ['S', 'a'], ['S', 'b'], ['S', '']] };
  function cfgToPda(G = CFG) {
    const delta = [['p', '', 'Z', 'q', G.start + 'Z']];
    G.rules.forEach(([A, rhs]) => delta.push(['q', '', A, 'q', rhs]));
    [...new Set(G.rules.flatMap(r => r[1].split('')).filter(c => c && c === c.toLowerCase()))].forEach(c => delta.push(['q', c, c, 'q', '']));
    delta.push(['q', '', 'Z', 'f', 'Z']);
    return { name: 'PDA from S → aSa | bSb | a | b | Λ', start: 'p', accept: ['f'], delta, sample: 'abbba', bad: 'abbab' };
  }
  /** Leftmost derivation read off an accepting run of the CFG-PDA. */
  function derivationFromRun(P, R) {
    let sent = CFG.start; const steps = [sent], consumed = [];
    R.path.slice(1).forEach(k => { const n = R.nodes[k], t = P.delta[n.rule]; if (t[1] === '' && t[2] && t[2] !== 'Z') { const idx = sent.indexOf(t[2]); sent = sent.slice(0, idx) + t[4] + sent.slice(idx + 1); steps.push(sent || 'Λ'); } else if (t[1]) consumed.push(t[1]); });
    return steps;
  }
  VCS.pda = { PDAS, search, CFG, cfgToPda, derivationFromRun };

  VCS.defineTopic('pushdown-automata', {
    tagline: 'Give a finite automaton a <b>stack</b> and it can count and match: aⁿbⁿ, balanced brackets, palindromes. Follow PDA <b>configurations</b> step by step, watch a <b>nondeterministic</b> PDA guess the middle of a palindrome by exploring a tree of choices, and turn any <b>context-free grammar</b> into a PDA whose stack replays a leftmost derivation.',
    A: {
      what: 'A pushdown automaton (PDA) is M = (Q, Σ, Γ, q₀, Z₀, A, δ): a finite control plus an unbounded stack. Each move depends on the current state, the next input symbol (or Λ for no input) and the top stack symbol, and replaces the top with a string of stack symbols (push, pop or both). A configuration (q, remaining input, stack contents) captures everything about the machine; a run is a sequence of configurations. A PDA may accept by final state (all input read and in an accepting state) or by empty stack — equivalent in power. PDAs are naturally nondeterministic: from one configuration several moves can apply, and the PDA accepts if some sequence of choices leads to acceptance — for even palindromes wwᴿ it must guess where the middle is. Nondeterministic PDAs recognise exactly the context-free languages; deterministic PDAs (DPDAs) recognise a strict subset (the deterministic CFLs, which include most programming-language syntax and are what LR parsers handle). Every CFG has an equivalent PDA: the top-down construction uses one working state, replaces a nonterminal on top of the stack by the right side of one of its productions (expand) and pops a terminal that matches the next input symbol (match) — an accepting run traces a leftmost derivation. Conversely every PDA has an equivalent CFG. Context-free languages are closed under union, concatenation and star, but not under intersection or complement; {aⁿbⁿcⁿ} is not context-free (the CFL pumping lemma).',
      why: 'Finite automata cannot match nested structure; programming languages, arithmetic expressions, XML and JSON are full of it. PDAs are the machine model of parsers, and the CFG ↔ PDA equivalence is why grammars can be turned into parsing algorithms.',
      problem: 'Recognise languages with nested or counted structure, and connect grammars (descriptions) with machines (recognisers).',
      where: 'Parsers (LL top-down = expand/match; LR bottom-up = shift/reduce), XML/JSON validators, expression evaluators, call stacks in interpreters, model checking of recursive programs.',
      happens: 'Read a symbol (or not), inspect the stack top, move and push/pop → configurations → accept if some run ends in an accepting state with input consumed.',
      model: '<b>A stack of plates in a cafeteria:</b> every opening bracket puts a plate on the stack, every closing bracket takes one off; you can only see the top plate. The input is balanced if you never take from an empty stack and finish with none left. A PDA is a tiny clerk with exactly that stack and a short rule book.',
      outcomes: ['Define a PDA and its configurations.', 'Trace a deterministic PDA run with stack contents.', 'Explain nondeterminism and acceptance by search.', 'Design PDAs for aⁿbⁿ, brackets and palindromes.', 'Convert a CFG to a PDA (expand/match).', 'Place PDAs between FAs and Turing machines in power.']
    },
    B: {
      title: 'Counting, matching and guessing',
      story: 'For aⁿbⁿ the PDA pushes an A for each a, then pops one for each b; when only the bottom marker Z remains and the input is used up it accepts. On aaabbb the stack grows to three A’s and shrinks back; on aabbb the third b finds Z on top and no move applies — rejected. Balanced brackets work the same way with ( as the pushed symbol. Even palindromes like abba are harder: the machine does not know where the middle is, so at every position it may either keep pushing or switch to popping-and-matching. Exploring all choices breadth-first gives a tree of configurations; exactly one branch — switching after ab — reaches acceptance. Finally the grammar S → aSa | bSb | a | b | Λ is turned into a PDA with expand and match moves; the accepting run on abbba replays the leftmost derivation S ⇒ aSa ⇒ abSba ⇒ abbba step for step.',
      life: [['🍽️', 'Stack of cafeteria plates', 'Push and pop.'], ['📚', 'Nested chapters in a book', 'Matching structure.'], ['🪞', 'Reading a word to the middle, then back', 'Palindromes.'], ['🌳', 'Expanding an outline', 'CFG → PDA expand.'], ['🧭', 'Trying every fork in a maze', 'Nondeterminism.']],
      tech: [['Stack', 'Unbounded LIFO memory', ''], ['Configuration', '(state, input left, stack)', ''], ['Λ-move', 'Move without reading', ''], ['Nondeterminism', 'Accept if some run accepts', ''], ['Expand / match', 'CFG → PDA', '']],
      map: [['Plates', 'Stack symbols', ''], ['Clerk’s rule book', 'δ', ''], ['Guessing the middle', 'Nondeterministic choice', ''], ['Outline expansion', 'Leftmost derivation', '']],
      reality: 'Real parsers avoid nondeterminism: LL(1) and LR(1) grammars admit deterministic PDAs, so parsing runs in linear time. General CFG parsing (CYK, Earley) handles any grammar in polynomial time instead of exponential search.'
    },
    C: {
      intro: 'A finite automaton plus a stack.',
      math: `<div class="formula">δ(q, a or Λ, X) ∋ (p, γ) — in state q, reading a (or nothing), with X on top: go to p and replace X by γ</div>
        <div class="formula" style="font-size:1rem">configuration (q, x, α) ⊢ (p, y, βα) &nbsp;&nbsp; accept: (q₀, w, Z₀) ⊢* (f, Λ, α), f ∈ A &nbsp;&nbsp; CFG → PDA: (q, Λ, A) → (q, α) for A → α; (q, a, a) → (q, Λ)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Where PDAs sit', desc: 'Finite automata recognise regular languages; adding a stack gives PDAs for context-free languages, equivalent to CFGs; deterministic PDAs cover the languages used by practical parsers; Turing machines go further.',
        nodes: [['f', 10, 70, 170, 60, 'Finite automaton', 'regular', 'slate'], ['d', 230, 10, 200, 50, 'Deterministic PDA', 'LL/LR parsable', 'blue'], ['n', 230, 130, 200, 50, 'Nondeterministic PDA', 'all CFLs', 'purple'], ['g', 500, 130, 170, 50, 'CFG', 'expand/match ↔', 'amber'], ['t', 750, 70, 160, 60, 'Turing machine', 'recursively enumerable', 'green'], ['x', 950, 70, 130, 60, 'aⁿbⁿcⁿ', 'not context-free', 'red']],
        edges: [['f', 'd', '+ stack'], ['d', 'n', '+ guessing'], ['n', 'g', 'equivalent'], ['n', 't', '+ tape'], ['t', 'x', '']]
      },
      legend: [['blue', 'Deterministic'], ['purple', 'Nondeterministic'], ['amber', 'Grammar'], ['green', 'More power']]
    },
    D: {
      intro: 'Pick a PDA and an input. Watch the stack grow and shrink move by move, see a rejected input get stuck, explore the configuration tree of the nondeterministic palindrome PDA (the accepting branch in green), and run the PDA built from a palindrome grammar while its stack spells out the leftmost derivation.',
      whatif: 'Give the palindrome PDA an odd-length palindrome like aba: it rejects — this PDA only handles even lengths; the grammar-built PDA handles both. Give aⁿbⁿ an extra b: the machine gets stuck with Z on top.',
      reality: 'Every configuration is generated by applying the transition table; the search explores all nondeterministic choices.'
    },
    E: [
      ['Transition table', 'State, input/Λ, stack top → state, push.', 'The rule book.', 'PDA definition', 'Design', 'δ', 'Run.'],
      ['Deterministic run', 'One move at a time; stack shown.', 'Counting and matching.', 'Configurations', 'Input', 'Accept/reject', 'Stuck.'],
      ['Rejection', 'No move applies.', 'How PDAs say no.', 'Stuck configuration', 'Bad input', 'Reject', 'Guess.'],
      ['Nondeterministic search', 'Tree of configurations.', 'Guessing the middle.', 'Nondeterminism', 'Choices', 'Accepting branch', 'Grammar.'],
      ['CFG → PDA', 'Expand and match moves.', 'Grammars become machines.', 'Equivalence', 'CFG', 'PDA', 'Derivation.'],
      ['Derivation replay', 'Stack contents = rest of the sentential form.', 'PDA runs are derivations.', 'Leftmost derivation', 'Run', 'Derivation', 'Hierarchy.']
    ],
    F: [
      { term: 'Pushdown automaton', alias: ['pda', 'pushdown automaton', 'pushdown automata', 'stack automaton'], def: 'A finite automaton with an unbounded stack; moves depend on state, input (or Λ) and stack top.', purpose: 'Recognise context-free languages.', how: '(Q, Σ, Γ, q₀, Z₀, A, δ).', example: 'aⁿbⁿ by pushing and popping A.', related: 'CFG', deep: '<p>Accept by final state or by empty stack — equivalent.</p>' },
      { term: 'Configuration', alias: ['configuration', 'instantaneous description', 'id', 'turnstile'], def: 'Triple (state, unread input, stack) describing the machine at a moment.', purpose: 'Define runs precisely.', how: '(q, x, α) ⊢ (p, y, β).', example: '(q0, bbb, AAAZ).', related: 'Run', deep: '<p>⊢* is the reflexive-transitive closure.</p>' },
      { term: 'Nondeterministic PDA', alias: ['nondeterministic pda', 'npda', 'nondeterminism', 'guess', 'deterministic pda', 'dpda'], def: 'A PDA with choices; accepts if some run accepts.', purpose: 'Needed for all CFLs.', how: 'Explore the configuration tree.', example: 'Guessing the middle of wwᴿ.', related: 'DPDA', deep: '<p>DPDAs are strictly weaker; wwᴿ needs nondeterminism.</p>' },
      { term: 'CFG to PDA construction', alias: ['cfg to pda', 'top-down pda', 'expand', 'match', 'equivalence of cfg and pda'], def: 'One-state PDA: expand nonterminals by productions, match terminals with input.', purpose: 'Grammars → recognisers.', how: '(q, Λ, A) → (q, α); (q, a, a) → (q, Λ).', example: 'Palindrome grammar → PDA.', related: 'LL parsing', deep: '<p>An accepting run gives a leftmost derivation.</p>' },
      { term: 'Context-free language', alias: ['context-free language', 'cfl', 'context free', 'closure of cfl'], def: 'A language generated by a CFG / accepted by a PDA.', purpose: 'Nested syntax.', how: 'Closed under ∪, ·, *; not ∩ or complement.', example: 'Balanced brackets.', related: 'Pumping lemma', deep: '<p>{aⁿbⁿcⁿ} is not context-free.</p>' },
      { term: 'Stack bottom marker', alias: ['bottom marker', 'z0', 'initial stack symbol'], def: 'Special symbol Z₀ marking the empty stack.', purpose: 'Detect “stack empty” in transitions.', how: 'Start with Z; test for Z to finish.', example: 'q1 on Λ with Z → q2.', related: 'Acceptance', deep: '<p>Lets final-state acceptance check that counts match.</p>' }
    ],
    G: function () {
      const P = VCS.pda, A = P.PDAS.anbn, R = P.search(A, A.sample), Rb = P.search(A, A.bad), Pal = P.PDAS.pal, Rp = P.search(Pal, Pal.sample), G = P.cfgToPda(), Rg = P.search(G, 'abbba', 3000), D = P.derivationFromRun(G, Rg);
      const show = (Rr, path) => path.map(k => `(${Rr.nodes[k].q}, ${'…'.slice(0, 0)}${Rr.nodes[k].i}, ${Rr.nodes[k].st})`).join(' ⊢ ');
      return {
        intro: 'Configurations written (state, input position, stack top-first).',
        steps: [
          ['aⁿbⁿ on aaabbb', `<div class="calc">${show(R, R.path)}\naccepted</div>`],
          ['aⁿbⁿ on aabbb', `<div class="calc">explored ${Rb.nodes.length} configurations; deepest ${Rb.nodes.map(n => `(${n.q}, ${n.i}, ${n.st})`).pop()} — no move applies: rejected</div>`],
          ['Palindrome PDA on abba', `<div class="calc">${Rp.nodes.length} configurations explored (nondeterministic choices)\naccepting branch: ${show(Rp, Rp.path)}</div>`],
          ['CFG → PDA', `<div class="calc">${G.delta.map(t => `(${t[0]}, ${t[1] || 'Λ'}, ${t[2] || 'Λ'}) → (${t[3]}, ${t[4] || 'Λ'})`).join('\n')}</div>`],
          ['Run on abbba = leftmost derivation', `<div class="calc">${D.join(' ⇒ ')}\n(${Rg.nodes.length} configurations searched)</div>`]
        ],
        result: `<p>aⁿbⁿ accepts aaabbb in ${R.path.length - 1} moves and rejects aabbb; the palindrome PDA explores ${Rp.nodes.length} configurations to find its one accepting guess; the grammar-built PDA’s accepting run reproduces the derivation ${D.join(' ⇒ ')}.</p>`,
        interpret: 'The stack is exactly the “promise” of what must still be seen: pushed A’s promise b’s, and in the grammar PDA the stack holds the unexpanded rest of the sentential form.',
        tryit: ['Stack after reading aab with the aⁿbⁿ PDA?', '<div class="calc">push A, push A, pop on b → <span class="hl">AZ</span> (in state q1)</div>']
      };
    },
    H: {
      tables: [
        { title: 'Automata and their languages', head: ['Machine', 'Memory', 'Languages', 'Example'], rows: [['DFA/NFA', 'Finite states', 'Regular', '(ab)*'], ['DPDA', 'Stack, no guessing', 'Deterministic CFL', 'aⁿbⁿ, programming syntax'], ['NPDA', 'Stack + guessing', 'All CFLs', 'wwᴿ'], ['Turing machine', 'Unbounded tape', 'Recursively enumerable', 'aⁿbⁿcⁿ']] },
        { title: 'Closure of context-free languages', head: ['Operation', 'Closed?'], rows: [['Union', 'Yes'], ['Concatenation', 'Yes'], ['Kleene star', 'Yes'], ['Intersection', 'No (but CFL ∩ regular is CFL)'], ['Complement', 'No']] }
      ],
      choose: { options: ['Finite automaton', 'Pushdown automaton', 'Turing machine'], questions: [['Strings with an even number of a’s', [3, 1, 0], [1, 0, 0], 'Regular.'], ['Correctly nested HTML-like tags', [0, 3, 1], [0, 1, 0], 'Stack.'], ['aⁿbⁿcⁿ', [0, 0, 3], [0, 0, 1], 'Not context-free.']] }
    },
    I: {
      adv: [['Handles nesting', 'Stack memory.'], ['Equivalent to CFGs', 'Grammar ↔ machine.'], ['Basis of parsers', 'LL, LR.'], ['Simple model', 'Finite control + stack.']],
      dis: [['Nondeterminism', 'Search may be exponential if simulated naively.'], ['Limited power', 'No aⁿbⁿcⁿ.'], ['Design is subtle', 'Bottom markers, Λ-moves.']],
      lim: [['Not closed under ∩, complement', 'Unlike regular languages.'], ['Equivalence undecidable', 'For CFLs.'], ['DPDAs weaker', 'wwᴿ.']],
      apps: [['Parsers', ''], ['Bracket/tag validators', ''], ['Expression evaluation', ''], ['Program analysis', '']]
    },
    J: {
      defs: [['PDA', `A finite automaton with an ${kw('unbounded stack')}.`], ['Configuration', `${kw('(state, remaining input, stack)')}.`], ['Nondeterministic acceptance', `Accept if ${kw('some')} sequence of moves accepts.`]],
      two: [['Why can’t an FA recognise aⁿbⁿ?', `<p>It would need to ${kw('count without bound')}; infinitely many distinguishable strings.</p>`], ['Why is wwᴿ nondeterministic?', `<p>The PDA must ${kw('guess the middle')}.</p>`], ['Two acceptance modes?', `<p>${kw('Final state')} or ${kw('empty stack')} — equivalent.</p>`]],
      five: [['Design a PDA for {aⁿb²ⁿ : n ≥ 0} and trace it on aabbbb.', '<p>Push two symbols per a (or pop one per two b’s).</p>'], ['Convert S → aSb | Λ to a PDA and trace aabb.', '<p>Expand/match moves; derivation S ⇒ aSb ⇒ aaSbb ⇒ aabb.</p>']],
      ten: [['Define PDAs, explain nondeterminism with the palindrome example, construct a PDA from a given CFG, and compare FAs, PDAs and TMs.', '<p>Definition, trace tree, construction, hierarchy.</p>']],
      numerical: [['aⁿbⁿ PDA reading a⁵: stack height (excluding Z)?', '<div class="calc"><span class="hl">5</span></div>'], ['Grammar with 3 productions over terminals {a, b}: transitions in the expand/match PDA (excluding start/finish)?', '<div class="calc">3 + 2 = <span class="hl">5</span></div>']],
      marks: '<ul class="mb-0"><li>Definition: 2.</li><li>Design: 4.</li><li>Trace/conversion: 4.</li></ul>',
      keywords: ['PDA', 'stack', 'configuration', 'Λ-move', 'nondeterminism', 'final state', 'empty stack', 'CFG to PDA', 'context-free language', 'DPDA']
    },
    K: [
      { t: 'mcq', q: 'Which language needs a PDA rather than a finite automaton?', o: ['(ab)*', 'aⁿbⁿ', 'strings ending in 01', 'a*b*'], a: 1, why: 'Needs counting.', no: ['Regular.', null, 'Regular.', 'Regular.'] },
      { t: 'tf', q: 'True or false: deterministic PDAs recognise exactly the same languages as nondeterministic PDAs.', a: false, why: 'DPDAs are strictly weaker (e.g. wwᴿ).' },
      { t: 'num', q: 'The aⁿbⁿ PDA has read aaab. How many A’s are on the stack?', a: 2, tol: 0, why: '3 pushed, 1 popped.' },
      { t: 'mcq', q: 'In the CFG → PDA construction, an “expand” move…', o: ['Reads a terminal', 'Replaces a nonterminal on top by a production’s right side', 'Empties the stack', 'Adds a state'], a: 1, why: 'Λ-move on a nonterminal.', no: ['That is match.', null, 'No.', 'No.'] },
      { t: 'fill', q: 'A PDA’s state, remaining input and stack together form a ____.', a: ['configuration', 'instantaneous description'], why: 'Configuration.' },
      { t: 'scn', q: 'A PDA for wwᴿ reads abba. Where must it switch from pushing to popping?', o: ['After a', 'After ab', 'After abb', 'Never'], a: 1, why: 'Middle of the string.', no: ['Fails.', null, 'Fails.', 'Rejects.'] },
      { t: 'mcq', q: 'Which is NOT context-free?', o: ['aⁿbⁿ', 'balanced brackets', 'aⁿbⁿcⁿ', 'palindromes'], a: 2, why: 'CFL pumping lemma.', no: ['CFL.', 'CFL.', null, 'CFL.'] },
      { t: 'order', q: 'Order the moves of the aⁿbⁿ PDA on ab.', o: ['Read a, push A', 'Read b, pop A (go to q1)', 'Λ-move on Z to accepting state'], why: 'Trace.' },
      { t: 'match', q: 'Match.', o: [['Regular', 'Finite automaton'], ['Context-free', 'Pushdown automaton'], ['Recursively enumerable', 'Turing machine'], ['Deterministic CFL', 'DPDA / LR parser']], why: 'Hierarchy.' },
      { t: 'tf', q: 'True or false: the intersection of two context-free languages is always context-free.', a: false, why: 'aⁿbⁿc* ∩ a*bⁿcⁿ = aⁿbⁿcⁿ.' },
      { t: 'num', q: 'How many states does the one-working-state CFG→PDA construction use (with start and accept states)?', a: 3, tol: 0, why: 'p, q, f.' }
    ],
    L: { scenario: 'Explain why a regular expression cannot validate nested brackets but a parser can.', model: '<p>“A regex is a <b>finite automaton</b>: finitely many states, so it can’t count arbitrarily deep nesting — there are infinitely many distinguishable prefixes like (, ((, (((… A parser is essentially a <b>pushdown automaton</b>: each opening bracket is <b>pushed</b>, each closing one <b>pops</b> a match, and the input is valid if the stack returns to the <b>bottom marker</b>. In general PDAs may be <b>nondeterministic</b> (palindromes need a guess), and any <b>context-free grammar</b> converts into a PDA by expand/match moves — that’s how top-down parsers work.”</p>', checklist: ['FA limits', 'Stack', 'Push/pop', 'Bottom marker', 'Nondeterminism', 'CFG → PDA'] },
    M: {
      myths: [['A PDA can read anywhere in its stack.', 'Only the top.', ''], ['Nondeterminism means randomness.', 'It means “accept if some choice works”.', ''], ['Every CFL has a deterministic PDA.', 'No — e.g. wwᴿ.', ''], ['PDAs can recognise aⁿbⁿcⁿ with two counters on one stack.', 'One stack is not enough.', ''], ['CFLs are closed under intersection.', 'They are not.', '']],
      sheet: { def: 'Finite automaton + stack; recognises context-free languages.', flow: 'δ(q, a/Λ, X) → (p, γ) · configurations · accept by final state/empty stack', points: ['Push on open, pop on close.', 'Λ-moves need no input.', 'Nondeterminism: some run accepts.', 'CFG → PDA: expand/match.', 'DPDA ⊂ NPDA.'], keywords: ['PDA', 'stack', 'configuration', 'nondeterminism', 'CFG'], formula: '(q, ax, Xα) ⊢ (p, x, γα)' }
    }
  });
})();
