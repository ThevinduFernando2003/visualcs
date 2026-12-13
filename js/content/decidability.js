/* VisualCS content — decidability: the halting problem by diagonalisation, recognisable vs decidable, reductions and Rice’s theorem, and an exhaustive experiment over all 2-state 2-symbol Turing machines (busy beaver) showing why step limits cannot decide halting (sections A–M). Simulation: js/viz/decidability.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* A 2-state machine: entries for A0, A1, B0, B1, each [write, move, next] with next ∈ {A, B, H}. Encoded as an index 0..12⁴−1. */
  const ACT = []; ['0', '1'].forEach(wr => ['L', 'R'].forEach(mv => ['A', 'B', 'H'].forEach(nx => ACT.push([wr, mv, nx]))));
  const decode = idx => { const e = []; for (let k = 0; k < 4; k++) { e.push(ACT[idx % 12]); idx = Math.floor(idx / 12); } return { A0: e[0], A1: e[1], B0: e[2], B1: e[3] }; };
  /** Run from a tape (default blank) for at most `limit` steps; detect exact repeated configurations (proof of looping). */
  function runSmall(M, limit = 60, input = '') {
    const tape = new Map(); input.split('').forEach((c, i) => { if (c === '1') tape.set(i, 1); });
    let q = 'A', h = 0, steps = 0; const seen = new Set();
    while (steps < limit) {
      if (q === 'H') return { status: 'halt', steps, ones: [...tape.values()].filter(v => v).length };
      const key = q + h + '|' + [...tape.entries()].filter(([, v]) => v).map(([k]) => k).sort((a, b) => a - b).join(',');
      if (seen.has(key)) return { status: 'loop', steps };
      seen.add(key);
      const [wr, mv, nx] = M[q + (tape.get(h) ? '1' : '0')];
      if (wr === '1') tape.set(h, 1); else tape.delete(h);
      h += mv === 'R' ? 1 : -1; q = nx; steps++;
    }
    return q === 'H' ? { status: 'halt', steps, ones: [...tape.values()].filter(v => v).length } : { status: 'unknown', steps };
  }
  /** Run every 2-state 2-symbol machine from a blank tape. */
  const memo = {};
  function census(limit = 60) {
    if (memo[limit]) return memo[limit];
    const hist = {}; let halt = 0, loop = 0, unknown = 0, best = null, bestOnes = null;
    for (let i = 0; i < 12 ** 4; i++) {
      const r = runSmall(decode(i), limit);
      if (r.status === 'halt') { halt++; hist[r.steps] = (hist[r.steps] || 0) + 1; if (!best || r.steps > best.steps) best = { i, ...r }; if (!bestOnes || r.ones > bestOnes.ones) bestOnes = { i, ...r }; }
      else if (r.status === 'loop') loop++; else unknown++;
    }
    return (memo[limit] = { total: 12 ** 4, halt, loop, unknown, hist, best, bestOnes });
  }
  /** Diagonal table: machine i run on input w_j (binary of j); entry = halts within the limit. */
  const PICK = [1234, 5678, 20000, 777, 15000, 3000, 9999, 18000];
  function diagonal(limit = 60) {
    const inputs = PICK.map((_, j) => j.toString(2)), rows = PICK.map(idx => inputs.map(w => runSmall(decode(idx), limit, w).status));
    const D = rows.map((r, i) => (r[i] === 'halt' ? 'loop' : 'halt'));
    return { inputs, rows, D, differs: rows.map((r, i) => r[i] !== D[i]) };
  }
  const PROBLEMS = [
    ['Does DFA M accept w?', 'decidable', 'simulate M on w — always finishes'],
    ['Is a CFG’s language empty?', 'decidable', 'mark generating variables'],
    ['Does TM M accept w? (A_TM)', 'recognisable, not decidable', 'simulate M; may never answer “no”'],
    ['Does TM M halt on w? (HALT)', 'recognisable, not decidable', 'diagonalisation'],
    ['Does TM M accept no strings? (E_TM)', 'not even recognisable', 'its complement is recognisable but it is undecidable'],
    ['Do two CFGs generate the same language?', 'undecidable', 'reduction from Post correspondence'],
    ['Is L(M) regular? (any non-trivial property)', 'undecidable', 'Rice’s theorem']
  ];
  VCS.decide = { ACT, decode, runSmall, census, PICK, diagonal, PROBLEMS };

  VCS.defineTopic('decidability', {
    tagline: 'Some problems have <b>no algorithm at all</b>. See why the <b>halting problem</b> is undecidable (diagonalisation), how <b>reductions</b> spread undecidability, what <b>Rice’s theorem</b> says about program analysis — and run all 20,736 two-state Turing machines to watch a step limit fail to decide which ones halt.',
    A: {
      what: 'A language (decision problem) is decidable (recursive) if some Turing machine halts on every input and accepts exactly its members; it is recognisable (recursively enumerable) if some TM accepts exactly its members but may run forever on non-members. The halting problem HALT = {⟨M, w⟩ : M halts on w} is recognisable (simulate M on w and accept if it halts) but undecidable. Proof by diagonalisation: suppose a decider H existed; build D that, on input ⟨M⟩, runs H on ⟨M, ⟨M⟩⟩ and does the opposite (loops if M halts on its own description, halts otherwise). Then D on ⟨D⟩ halts iff it does not halt — contradiction. Equivalently, list all machines as rows and inputs as columns; D differs from every row on the diagonal, so D is not in the list, yet it would be a TM if H existed. A language is decidable iff both it and its complement are recognisable, so the complement of HALT is not even recognisable. Reductions spread undecidability: if A reduces to B (a computable f with x ∈ A ⇔ f(x) ∈ B) and A is undecidable, then B is undecidable. Rice’s theorem: every non-trivial property of the language recognised by a TM (is it empty? regular? does it contain 42?) is undecidable. Practically, a step limit cannot decide halting: some machines halt only after very many steps (the busy beaver function grows faster than any computable function), others run forever without ever repeating a configuration.',
      why: 'Undecidability marks the absolute limits of software: no compiler, antivirus or verifier can decide every interesting property of arbitrary programs. Knowing this, tools approximate (sound but incomplete static analysis, time-outs, restricted languages).',
      problem: 'Prove that certain problems cannot be solved by any algorithm, and classify problems as decidable, recognisable or neither.',
      where: 'Program verification and static analysis limits, compiler optimisation, security scanning, type-system design (keeping type checking decidable), mathematical logic (Gödel), and complexity theory foundations.',
      happens: 'Assume a decider exists → construct a contradictory machine (diagonalisation), or reduce a known undecidable problem to the new one → conclude undecidable → design approximations instead.',
      model: '<b>The barber who shaves everyone who does not shave themselves:</b> asking “does the barber shave himself?” leads to a contradiction either way. A halting decider fed a program that does the opposite of the decider’s prediction about itself is the same paradox — so the decider cannot exist.',
      outcomes: ['Define decidable and recognisable languages.', 'Prove the halting problem undecidable by diagonalisation.', 'Use reductions to show undecidability.', 'State and apply Rice’s theorem.', 'Classify standard problems.', 'Explain why time-outs cannot solve halting.']
    },
    B: {
      title: 'Can a program check whether programs halt?',
      story: 'Imagine a perfect checker H that says whether any program halts on any input. Build a mischievous program D that asks H about itself and then does the opposite. Running D on its own description makes H wrong either way — so H cannot exist. To see the gap concretely, we enumerate every Turing machine with two states and two symbols: 12⁴ = 20,736 machines, each run from a blank tape for at most 60 steps. Most halt quickly or are caught repeating a configuration (definitely looping), but a few thousand neither halt nor repeat within the limit — they march off along the tape forever. Among those that halt, none runs longer than 6 steps or writes more than 4 ones: the two-state busy beaver values. A small diagonal table of real machine runs shows the construction: flip every diagonal entry and you get a behaviour no machine in the list has.',
      life: [['💈', 'The barber paradox', 'Self-reference.'], ['📖', '“This sentence is false”', 'Diagonal contradiction.'], ['🦫', 'Busy beaver', 'Huge halting times.'], ['🧪', 'Antivirus that catches every virus', 'Impossible (Rice).'], ['⏱️', 'A time-out', 'Cannot tell slow from never.']],
      tech: [['Decidable', 'Always halts with the answer', ''], ['Recognisable', 'Halts on yes-instances', ''], ['HALT', '⟨M, w⟩ with M halting', ''], ['Reduction', 'A ≤ B', ''], ['Rice’s theorem', 'Non-trivial properties undecidable', '']],
      map: [['Barber', 'Diagonal machine D', ''], ['Shaving rule', 'H’s prediction', ''], ['Contradiction', 'H cannot exist', ''], ['Time-out', 'Semi-decision', '']],
      reality: 'Static analysers work around Rice’s theorem by being conservative (they may report false alarms) or by restricting the language; termination provers succeed on many real programs but must sometimes answer “don’t know”.'
    },
    C: {
      intro: 'Limits of algorithms.',
      math: `<div class="formula">HALT = { ⟨M, w⟩ : M halts on w } is recognisable but not decidable &nbsp;&nbsp; L decidable ⇔ L and L̄ recognisable</div>
        <div class="formula" style="font-size:1rem">A ≤ₘ B and A undecidable ⇒ B undecidable &nbsp;&nbsp; Rice: every non-trivial property of L(M) is undecidable &nbsp;&nbsp; BB(2) = 6 steps (4 ones)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From diagonalisation to Rice’s theorem', desc: 'Diagonalisation proves the halting problem undecidable; reductions carry undecidability to other problems; Rice’s theorem generalises to every non-trivial semantic property; practical tools approximate.',
        nodes: [['d', 10, 70, 170, 60, 'Diagonalisation', 'D does the opposite', 'red'], ['h', 220, 70, 170, 60, 'HALT undecidable', 'but recognisable', 'purple'], ['r', 430, 10, 200, 56, 'Reductions', 'A_TM, E_TM, EQ_TM', 'amber'], ['c', 430, 130, 200, 56, 'Complement', 'co-HALT not recognisable', 'amber'], ['ri', 680, 70, 180, 60, 'Rice’s theorem', 'semantic properties', 'blue'], ['p', 900, 70, 180, 60, 'Practice', 'approximate, time out', 'green']],
        edges: [['d', 'h', ''], ['h', 'r', ''], ['h', 'c', ''], ['r', 'ri', ''], ['ri', 'p', '']]
      },
      legend: [['red', 'Proof technique'], ['purple', 'Key result'], ['amber', 'Consequences'], ['green', 'Engineering']]
    },
    D: {
      intro: 'Run all 20,736 two-state Turing machines from a blank tape with the step limit you choose and see how many halt, are proved to loop, or remain undecided; look at the halting-time histogram and the busy beaver champion; build the diagonal table from real runs and flip it; and classify classic problems as decidable, recognisable or neither.',
      whatif: 'Raise the step limit: the “unknown” count barely moves — those machines never halt and never repeat. No limit separates “slow” from “never” in general.',
      reality: 'Every machine in the census and every table entry is an actual simulated run.'
    },
    E: [
      ['Decidable vs recognisable', 'Always halts vs halts on yes.', 'Two kinds of solvability.', 'Recursive, RE', 'Problems', 'Classes', 'Diagonal.'],
      ['Diagonalisation', 'D flips the diagonal.', 'Contradiction.', 'Self-reference', 'Assumed decider', 'HALT undecidable', 'Census.'],
      ['Machine census', 'All 2-state TMs, step limit.', 'Halting is hard in practice too.', 'Busy beaver', 'Machines', 'Halt/loop/unknown', 'Reductions.'],
      ['Reductions', 'Transform instances.', 'Spread undecidability.', 'Many-one reduction', 'Known undecidable', 'New undecidable', 'Rice.'],
      ['Rice’s theorem', 'Non-trivial semantic properties.', 'Limits of program analysis.', 'Rice', 'Property', 'Undecidable', 'Classify.'],
      ['Classification', 'Decidable / RE / neither.', 'Know what is possible.', 'Hierarchy', 'Problems', 'Table', 'Approximate.']
    ],
    F: [
      { term: 'Decidable language', alias: ['decidable', 'recursive language', 'decider', 'solvable'], def: 'A language some TM decides: halts on all inputs, accepts exactly the members.', purpose: 'Problems with algorithms.', how: 'Build a total TM.', example: 'DFA acceptance.', related: 'Recognisable', deep: '<p>Closed under complement.</p>' },
      { term: 'Recognisable language', alias: ['recognisable', 'recognizable', 'recursively enumerable', 're', 'semi-decidable', 'turing-recognizable'], def: 'Some TM accepts exactly the members; may loop on others.', purpose: 'Problems with “yes” certificates.', how: 'Simulate and accept when found.', example: 'HALT.', related: 'Co-RE', deep: '<p>Decidable ⇔ L and its complement both recognisable.</p>' },
      { term: 'Halting problem', alias: ['halting problem', 'halt', 'a_tm', 'acceptance problem', 'diagonalisation', 'diagonalization'], def: 'Given ⟨M, w⟩, does M halt on w?', purpose: 'The canonical undecidable problem.', how: 'Diagonal machine D contradicts any decider.', example: 'No perfect infinite-loop detector.', related: 'Rice', deep: '<p>Turing, 1936.</p>' },
      { term: 'Reduction', alias: ['reduction', 'many-one reduction', 'mapping reduction', '≤m', 'reducibility'], def: 'A computable f with x ∈ A ⇔ f(x) ∈ B.', purpose: 'Transfer (un)decidability.', how: 'If A undecidable and A ≤ B, B undecidable.', example: 'HALT ≤ E_TM complement.', related: 'NP-completeness', deep: '<p>Direction matters: reduce the known hard problem to the new one.</p>' },
      { term: 'Rice’s theorem', alias: ['rice', 'rice\'s theorem', 'semantic property', 'non-trivial property'], def: 'Any non-trivial property of the language of a TM is undecidable.', purpose: 'Limits of program analysis.', how: 'Reduce from A_TM.', example: '“Does this program ever print 42?”', related: 'Static analysis', deep: '<p>Syntactic properties (number of states) are not covered.</p>' },
      { term: 'Busy beaver', alias: ['busy beaver', 'bb(n)', 'radó'], def: 'Maximum steps (or ones) of a halting n-state machine from a blank tape.', purpose: 'Shows halting times grow uncomputably.', how: 'Enumerate machines; needs proofs for non-halters.', example: 'BB(2) = 6 steps, 4 ones.', related: 'Halting', deep: '<p>BB grows faster than any computable function.</p>' }
    ],
    G: function () {
      const Dc = VCS.decide, Cn = Dc.census(60), Dg = Dc.diagonal();
      return {
        intro: 'All 2-state, 2-symbol Turing machines (plus a halt state), run from a blank tape.',
        steps: [
          ['How many machines?', `<div class="calc">each of 4 (state, symbol) entries: 2 writes × 2 moves × 3 next states = 12 → 12⁴ = ${Cn.total}</div>`],
          ['Census at 60 steps', `<div class="calc">halt ${Cn.halt}, proved looping (configuration repeated) ${Cn.loop}, unknown ${Cn.unknown}</div>`],
          ['Busy beaver', `<div class="calc">longest halting run: ${Cn.best.steps} steps; most 1s written: ${Cn.bestOnes.ones}\nhalting times: ${Object.entries(Cn.hist).map(([s, c]) => `${s}:${c}`).join(' ')}</div>`],
          ['Diagonal table', `<div class="calc">${Dg.rows.map((r, i) => `M${i}: ${r.map((c, j) => (i === j ? `[${c[0].toUpperCase()}]` : c[0].toUpperCase())).join(' ')}`).join('\n')}\nD  : ${Dg.D.map(c => c[0].toUpperCase()).join(' ')} (H = halts, L = loops, U = unknown)\nD differs from every Mᵢ at position i</div>`],
          ['Classification', `<div class="calc">${Dc.PROBLEMS.map(p => `${p[0]} — ${p[1]}`).join('\n')}</div>`]
        ],
        result: `<p>Of ${Cn.total} machines, ${Cn.halt} halt (all within ${Cn.best.steps} steps), ${Cn.loop} provably loop, and ${Cn.unknown} are left undecided by the step limit. Because BB(2) = 6, any 2-state machine still running after 6 steps never halts — but for machines with more states no computable limit like this exists: that is the halting problem.</p>`,
        interpret: 'For 2-state machines the remaining “unknown” ones can be proved non-halting by hand (they drift forever), but no single algorithm can do this for all machines.',
        tryit: ['If A ≤ B and B is decidable, what about A?', '<div class="calc">A is <span class="hl">decidable</span> (compute f, then decide B)</div>']
      };
    },
    H: {
      tables: [
        { title: 'Classic decision problems', head: ['Problem', 'Status', 'Why'], rows: VCS.decide.PROBLEMS },
        { title: 'Proof tools', head: ['Tool', 'Shows', 'Idea'], rows: [['Diagonalisation', 'HALT undecidable', 'Machine doing the opposite of the diagonal'], ['Reduction A ≤ B', 'B undecidable (from A)', 'Map instances of A to B'], ['Complement argument', 'Not recognisable', 'If L and L̄ were RE, L would be decidable'], ['Rice’s theorem', 'Semantic properties undecidable', 'Reduce from A_TM']] }
      ],
      choose: { options: ['Decidable', 'Recognisable only', 'Not recognisable'], questions: [['Does this DFA accept the string 0110?', [3, 0, 0], [1, 0, 0], 'Simulate.'], ['Does this program eventually halt on input 5?', [0, 3, 0], [0, 1, 0], 'HALT.'], ['Does this program loop forever on every input?', [0, 0, 3], [0, 0, 1], 'Complement of RE.']] }
    },
    I: {
      adv: [['Knowing limits', 'Avoid impossible goals.'], ['Guides tool design', 'Approximate soundly.'], ['Foundations of complexity', 'Reductions.'], ['Deep connections', 'Gödel, logic.']],
      dis: [['Abstract', 'Hard intuition.'], ['Worst-case', 'Specific instances may be easy.'], ['Proof subtlety', 'Reduction direction errors.']],
      lim: [['Undecidable ≠ always hard', 'Many instances solvable.'], ['Needs encodings', 'Machines as strings.'], ['Rice is about semantics', 'Not syntax.']],
      apps: [['Static analysis design', ''], ['Type systems', ''], ['Verification', ''], ['Security scanners', '']]
    },
    J: {
      defs: [['Decidable language', `A language some TM decides — it ${kw('halts on every input')}.`], ['Halting problem', `Decide whether ${kw('M halts on w')}; undecidable.`], ['Rice’s theorem', `Every ${kw('non-trivial semantic property')} of TMs is undecidable.`]],
      two: [['Why is HALT recognisable?', `<p>${kw('Simulate')} M on w; accept if it halts.</p>`], ['Direction of a reduction proof?', `<p>Reduce the ${kw('known undecidable')} problem to the ${kw('new')} one.</p>`], ['Why is co-HALT not recognisable?', `<p>Otherwise HALT would be ${kw('decidable')}.</p>`]],
      five: [['Prove the halting problem is undecidable.', '<p>Assume H; build D; run D on ⟨D⟩; contradiction.</p>'], ['Use a reduction to show “does M accept ε?” is undecidable.', '<p>From A_TM: build M′ that ignores input and runs M on w.</p>']],
      ten: [['Define decidable and recognisable languages, prove the halting problem undecidable, explain reductions and Rice’s theorem, and classify given problems.', '<p>Definitions, proof, reductions, classification.</p>']],
      numerical: [['Number of 2-state 2-symbol TMs (with halt state) in this encoding?', '<div class="calc">12⁴ = <span class="hl">20,736</span></div>'], ['BB(2) in steps?', '<div class="calc"><span class="hl">6</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 2.</li><li>Proof: 5.</li><li>Reduction/Rice: 3.</li></ul>',
      keywords: ['decidable', 'recognisable', 'recursively enumerable', 'halting problem', 'diagonalisation', 'reduction', 'Rice’s theorem', 'complement', 'busy beaver', 'Church–Turing']
    },
    K: [
      { t: 'tf', q: 'True or false: the halting problem is recognisable.', a: true, why: 'Simulate and accept on halting.' },
      { t: 'mcq', q: 'The halting problem is proved undecidable by…', o: ['Pumping lemma', 'Diagonalisation', 'Induction on n', 'Subset construction'], a: 1, why: 'Self-referential D.', no: ['Regularity.', null, 'No.', 'Automata.'] },
      { t: 'mcq', q: 'To prove B undecidable using a reduction you show…', o: ['B ≤ HALT', 'HALT ≤ B', 'B is regular', 'B is finite'], a: 1, why: 'Known hard → new.', no: ['Wrong direction.', null, 'No.', 'No.'] },
      { t: 'scn', q: 'A tool claims to decide, for any program, whether it ever accesses a null pointer. Rice’s theorem says…', o: ['Possible with enough memory', 'Impossible in general (non-trivial semantic property)', 'Only for Java', 'Decidable in O(n)'], a: 1, why: 'Rice.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'num', q: 'Maximum number of steps of a halting 2-state, 2-symbol TM from a blank tape (BB(2))?', a: 6, tol: 0, why: 'Busy beaver.' },
      { t: 'fill', q: 'A language accepted by some TM that may loop on non-members is called recursively ____.', a: ['enumerable'], why: 'RE.' },
      { t: 'tf', q: 'True or false: if L and its complement are both recognisable, L is decidable.', a: true, why: 'Run both in parallel.' },
      { t: 'mcq', q: 'Which is decidable?', o: ['Does TM M halt on w?', 'Does DFA M accept w?', 'Is L(M) empty for a TM M?', 'Do two TMs accept the same language?'], a: 1, why: 'Simulation finishes.', no: ['HALT.', null, 'Undecidable.', 'Undecidable.'] },
      { t: 'order', q: 'Order the halting-problem proof.', o: ['Assume a decider H exists', 'Build D that runs H on ⟨M, ⟨M⟩⟩ and does the opposite', 'Run D on ⟨D⟩', 'Derive a contradiction'], why: 'Proof.' },
      { t: 'match', q: 'Match.', o: [['A_TM', 'Recognisable, undecidable'], ['DFA acceptance', 'Decidable'], ['E_TM (empty language)', 'Not recognisable'], ['Rice’s theorem', 'Semantic properties']], why: 'Classification.' },
      { t: 'tf', q: 'True or false: a large enough time-out decides the halting problem.', a: false, why: 'No computable bound exists.' }
    ],
    L: { scenario: 'A manager asks for a tool that flags every program in the codebase that might hang forever. Explain what is and isn’t possible.', model: '<p>“A perfect detector is impossible: the <b>halting problem</b> is <b>undecidable</b> — if a decider existed, a program that asks it about itself and does the opposite would contradict it (<b>diagonalisation</b>). <b>Rice’s theorem</b> extends this to every non-trivial property of program behaviour. Halting is only <b>recognisable</b>: we can confirm termination by running, but a <b>time-out</b> can’t separate slow from never. So we build <b>approximations</b>: conservative static analysis that may raise false alarms, termination checks for restricted loops, and runtime watchdogs.”</p>', checklist: ['Undecidable', 'Diagonalisation', 'Rice', 'Recognisable', 'Time-out limits', 'Approximations'] },
    M: {
      myths: [['Undecidable means hard but solvable with effort.', 'No algorithm exists for all inputs.', ''], ['Every program’s halting is unknowable.', 'Many specific programs are easy to analyse.', ''], ['A long enough time-out works.', 'No computable bound.', ''], ['Reductions go from new to known.', 'From known undecidable to new.', ''], ['Rice’s theorem covers syntax checks.', 'Only semantic properties.', '']],
      sheet: { def: 'Limits of algorithms: decidable ⊂ recognisable ⊂ all.', flow: 'assume decider → diagonal D → contradiction → reductions → Rice', points: ['HALT: RE, undecidable.', 'L decidable ⇔ L, L̄ RE.', 'Reduce known → new.', 'Rice: semantic properties.', 'BB grows uncomputably.'], keywords: ['decidable', 'RE', 'halting', 'reduction', 'Rice'], formula: 'A ≤ₘ B, A undecidable ⇒ B undecidable' }
    }
  });
})();
