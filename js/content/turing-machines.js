/* VisualCS content — Turing machines: definition, configurations and runs (binary increment, unary addition, aⁿbⁿcⁿ), space–time diagrams, step counts, encoding a machine as a string for a universal TM, and the Church–Turing thesis (sections A–M). Simulation: js/viz/turing-machines.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* δ: "state,symbol" → [next, write, move]. Blank = '_'. Halting states: ha (accept) and hr (reject). */
  const TMS = {
    inc: { name: 'binary increment', input: '1011', start: 'right', note: 'go to the right end, then add 1 with carry', delta: {
      'right,0': ['right', '0', 'R'], 'right,1': ['right', '1', 'R'], 'right,_': ['carry', '_', 'L'],
      'carry,1': ['carry', '0', 'L'], 'carry,0': ['ha', '1', 'S'], 'carry,_': ['ha', '1', 'S'] } },
    add: { name: 'unary addition', input: '111+11', start: 'scan', note: 'replace + by 1, then erase the last 1', delta: {
      'scan,1': ['scan', '1', 'R'], 'scan,+': ['scan', '1', 'R'], 'scan,_': ['erase', '_', 'L'], 'erase,1': ['ha', '_', 'S'] } },
    abc: { name: 'aⁿbⁿcⁿ recogniser', input: 'aabbcc', start: 'q0', note: 'mark one a, one b and one c per sweep (X, Y, Z), then check nothing is left', delta: {
      'q0,a': ['q1', 'X', 'R'], 'q0,Y': ['q4', 'Y', 'R'], 'q0,_': ['ha', '_', 'S'],
      'q1,a': ['q1', 'a', 'R'], 'q1,Y': ['q1', 'Y', 'R'], 'q1,b': ['q2', 'Y', 'R'],
      'q2,b': ['q2', 'b', 'R'], 'q2,Z': ['q2', 'Z', 'R'], 'q2,c': ['q3', 'Z', 'L'],
      'q3,a': ['q3', 'a', 'L'], 'q3,b': ['q3', 'b', 'L'], 'q3,Y': ['q3', 'Y', 'L'], 'q3,Z': ['q3', 'Z', 'L'], 'q3,X': ['q0', 'X', 'R'],
      'q4,Y': ['q4', 'Y', 'R'], 'q4,Z': ['q4', 'Z', 'R'], 'q4,_': ['ha', '_', 'S'] } }
  };
  /** Run a TM; records every configuration. Missing transition ⇒ reject (hr). */
  function run(M, input = M.input, limit = 2000) {
    const tape = {}; input.split('').forEach((c, i) => { tape[i] = c; });
    let q = M.start, h = 0, steps = 0; const trace = [];
    const snap = () => { const keys = Object.keys(tape).map(Number); const lo = Math.min(0, h, ...keys), hi = Math.max(h, ...keys, input.length - 1); let s = ''; for (let i = lo; i <= hi; i++) s += tape[i] || '_'; trace.push({ q, h: h - lo, lo, tape: s }); };
    snap();
    while (q !== 'ha' && q !== 'hr' && steps < limit) {
      const t = M.delta[q + ',' + (tape[h] || '_')]; if (!t) { q = 'hr'; snap(); break; }
      tape[h] = t[1]; if (t[1] === '_') delete tape[h]; q = t[0]; h += t[2] === 'R' ? 1 : t[2] === 'L' ? -1 : 0; steps++; snap();
    }
    const out = Object.keys(tape).map(Number).sort((a, b) => a - b).map(i => tape[i]).join('').replace(/^_+|_+$/g, '');
    return { trace, steps, halted: q === 'ha' || q === 'hr', accepted: q === 'ha', q, out };
  }
  /** Steps of the aⁿbⁿcⁿ machine for n = 1..N — quadratic growth. */
  const growth = (N = 12) => Array.from({ length: N }, (_, k) => { const n = k + 1; return [n, run(TMS.abc, 'a'.repeat(n) + 'b'.repeat(n) + 'c'.repeat(n), 100000).steps]; });
  /** Encode a TM as a binary string (unary codes separated by 1s, transitions by 11) — the input a universal TM reads. */
  function encode(M) {
    const states = [M.start, ...new Set(Object.values(M.delta).map(t => t[0]).concat(Object.keys(M.delta).map(k => k.split(',')[0])))].filter((s, i, a) => a.indexOf(s) === i);
    const syms = ['_', ...new Set(Object.keys(M.delta).map(k => k.split(',')[1]).concat(Object.values(M.delta).map(t => t[1])))].filter((s, i, a) => a.indexOf(s) === i);
    const z = n => '0'.repeat(n + 1), mv = { L: 0, R: 1, S: 2 };
    const parts = Object.entries(M.delta).map(([k, t]) => { const [q, a] = k.split(','); return [z(states.indexOf(q)), z(syms.indexOf(a)), z(states.indexOf(t[0])), z(syms.indexOf(t[1])), z(mv[t[2]])].join('1'); });
    return { states, syms, code: parts.join('11'), parts };
  }
  VCS.tm = { TMS, run, growth, encode };

  VCS.defineTopic('turing-machines', {
    tagline: 'A finite control, an infinite tape and a head that reads, writes and moves: the <b>Turing machine</b> can compute anything any computer can. Run machines that <b>add one in binary</b>, <b>add in unary</b> and <b>recognise aⁿbⁿcⁿ</b> (impossible for a PDA), see the whole run as a <b>space–time diagram</b>, count steps, and encode a machine as a string for a <b>universal TM</b>.',
    A: {
      what: 'A Turing machine (TM) is T = (Q, Σ, Γ, q₀, δ) with a finite set of states, input alphabet Σ, tape alphabet Γ ⊇ Σ ∪ {Δ (blank)}, start state q₀, halting states (accept h_a and reject h_r) and a transition function δ(q, X) = (p, Y, D): in state q reading X, write Y, move the head D ∈ {L, R, S} and go to state p. The tape is unbounded, so the machine has unlimited memory and can move back and forth. A configuration records the state, the tape contents and the head position; a run is a sequence of configurations, which may halt (accept or reject) or run forever. A TM accepts a language L if it halts in h_a exactly on strings of L (it may loop on others — L is recursively enumerable); it decides L if it also halts (rejecting) on every other string (L is recursive/decidable). TMs also compute functions: the output is the tape contents when it halts. Variants — multiple tapes, two-way infinite tapes, nondeterminism — add convenience and speed but not power: each can be simulated by a standard single-tape TM (a k-tape machine with polynomial slowdown; a nondeterministic one by breadth-first search over its computations). A TM can be encoded as a string e(T); a universal Turing machine reads e(T) and w and simulates T on w — the theoretical basis of stored-program computers. The Church–Turing thesis states that any algorithmic procedure can be carried out by a TM.',
      why: 'Turing machines define what “computable” means. With them we can prove that some problems have no algorithm at all (the halting problem) and reason about time and space complexity independently of any real hardware.',
      problem: 'Give a precise, minimal model of computation that captures every algorithm.',
      where: 'Computability and complexity theory (P, NP, decidability), the theory behind interpreters and virtual machines (universal machines), proofs that languages or systems are “Turing complete”.',
      happens: 'Input on the tape → repeatedly: read symbol, look up δ, write, move, change state → halt in accept/reject (or run forever) → read output or decision.',
      model: '<b>A clerk with an endless paper strip and a rule card:</b> the clerk sees one square at a time, follows the card (“if in mood q and you see a, write b, step right, change to mood p”), and can walk back and forth as often as needed. Slow, but nothing a computer does is beyond this clerk.',
      outcomes: ['Define a TM and its transition function.', 'Trace configurations of a run.', 'Design TMs for simple functions and languages.', 'Distinguish accepting (recognising) and deciding.', 'Explain TM variants and their equivalence.', 'Explain encodings, universal TMs and the Church–Turing thesis.']
    },
    B: {
      title: 'Three small machines',
      story: 'The incrementer walks right to the end of 1011, steps back and turns trailing 1s into 0s until it can change a 0 into a 1: 1011 + 1 = 1100. The unary adder turns 111+11 into 11111 by replacing the + with a 1 and erasing one 1 at the end — 3 + 2 = 5. The aⁿbⁿcⁿ machine shows what a stack cannot do: on aabbcc it marks an a as X, finds a b and marks it Y, finds a c and marks it Z, walks back to the left, and repeats; when no a is left it checks that only Y’s and Z’s remain. Drawing every configuration as a row gives a space–time diagram whose zig-zags show the sweeps; the number of steps grows roughly like n², because each of n sweeps walks across O(n) cells. Finally each machine is written as a binary string — the program a universal Turing machine would read along with the input.',
      life: [['📜', 'A clerk with a paper strip', 'Tape and head.'], ['🗒️', 'A rule card', 'Transition function.'], ['🧶', 'Knitting back and forth', 'Sweeps.'], ['💾', 'Software on a general computer', 'Universal TM.'], ['🧮', 'Any algorithm you can describe', 'Church–Turing thesis.']],
      tech: [['Tape', 'Unbounded memory', ''], ['δ(q, X) = (p, Y, D)', 'Write, move, change state', ''], ['Configuration', 'State, tape, head', ''], ['Decides vs accepts', 'Always halts vs may loop', ''], ['Universal TM', 'Simulates any TM', '']],
      map: [['Paper strip', 'Tape', ''], ['Clerk’s mood', 'State', ''], ['Rule card', 'δ', ''], ['Reading a program', 'Universal TM', '']],
      reality: 'Real computers are equivalent to TMs with finite memory; programming languages are “Turing complete” if they can simulate a TM (given unbounded memory). Complexity classes such as P and NP are defined by TM step counts.'
    },
    C: {
      intro: 'Finite control + infinite tape.',
      math: `<div class="formula">δ : Q × Γ → Q × Γ × {L, R, S} &nbsp;&nbsp; configuration (q, xa̲y) ⊢ (p, x’b̲y’) &nbsp;&nbsp; accept: reach h<sub>a</sub>; decide: always halt</div>
        <div class="formula" style="font-size:1rem">recursive (decidable) ⊂ recursively enumerable &nbsp;&nbsp; k-tape time t(n) ⇒ 1-tape time O(t(n)²) &nbsp;&nbsp; U(e(T), w) = T(w)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The computability hierarchy', desc: 'Finite automata, pushdown automata and Turing machines recognise successively larger classes of languages; Turing machines that always halt decide the recursive languages; universal machines run encoded machines.',
        nodes: [['f', 10, 70, 150, 60, 'Finite automata', 'regular', 'slate'], ['p', 200, 70, 160, 60, 'Pushdown automata', 'context-free', 'blue'], ['d', 400, 10, 200, 56, 'TM that always halts', 'decidable (recursive)', 'purple'], ['r', 400, 130, 200, 56, 'Any TM', 'recursively enumerable', 'amber'], ['u', 660, 70, 190, 60, 'Universal TM', 'runs e(T) on w', 'green'], ['c', 890, 70, 190, 60, 'Church–Turing', 'algorithm = TM', 'red']],
        edges: [['f', 'p', '+ stack'], ['p', 'd', '+ tape'], ['d', 'r', 'may loop'], ['r', 'u', 'encode'], ['u', 'c', '']]
      },
      legend: [['blue', 'Weaker models'], ['purple', 'Deciders'], ['amber', 'Recognisers'], ['green', 'Universality']]
    },
    D: {
      intro: 'Choose a machine and an input. See its transition table, watch the head move along the tape step by step, see the entire run as a space–time diagram, plot how the step count grows with n for aⁿbⁿcⁿ, and read the machine’s binary encoding — the “program” a universal TM would execute.',
      whatif: 'Give the aⁿbⁿcⁿ machine aabbbcc: it gets stuck (no transition) and rejects. Give the incrementer 111: the carry runs off the left end and writes a new 1 — 1000.',
      reality: 'Every step is a real transition of the machine; the tape, state and head position shown are the configuration after that step.'
    },
    E: [
      ['Transition table', 'δ(q, X) = (p, Y, D).', 'The program.', 'TM definition', 'Design', 'Table', 'Run.'],
      ['Run', 'Read, write, move, change state.', 'Computation.', 'Configurations', 'Input', 'Output / decision', 'Diagram.'],
      ['Space–time diagram', 'Every configuration as a row.', 'See the algorithm.', 'Trace', 'Run', 'Picture', 'Cost.'],
      ['Step count', 'Steps vs input size.', 'Time complexity.', 'O(n²)', 'Runs', 'Growth curve', 'Encoding.'],
      ['Encoding', 'Machine as a binary string.', 'Machines as data.', 'Gödel numbering', 'δ', 'e(T)', 'Universal.'],
      ['Universality and thesis', 'U simulates any T; Church–Turing.', 'Limits of computation.', 'Universal TM', 'e(T), w', 'T(w)', 'Decidability.']
    ],
    F: [
      { term: 'Turing machine', alias: ['turing machine', 'tm', 'tape', 'head', 'transition function'], def: 'Finite control with an unbounded read/write tape and a moving head.', purpose: 'Formal model of algorithms.', how: 'δ(q, X) = (p, Y, D).', example: 'Binary increment.', related: 'PDA', deep: '<p>Equivalent in power to λ-calculus and general recursive functions.</p>' },
      { term: 'Configuration', alias: ['configuration', 'instantaneous description', 'id', 'computation'], def: 'State + tape contents + head position.', purpose: 'Describe runs.', how: 'Write the tape with the state before the scanned symbol.', example: 'XaYbq2Zc.', related: 'Run', deep: '<p>A computation is a sequence of configurations.</p>' },
      { term: 'Decidable vs recognisable', alias: ['decidable', 'recursive', 'recursively enumerable', 'recognisable', 'recognizable', 'semi-decidable', 'accepts', 'decides'], def: 'Decided: TM always halts with the right answer. Recognised: halts and accepts exactly the members (may loop otherwise).', purpose: 'Classify problems.', how: 'Recursive ⊂ RE.', example: 'aⁿbⁿcⁿ is decidable.', related: 'Halting problem', deep: '<p>L is decidable iff L and its complement are both RE.</p>' },
      { term: 'TM variants', alias: ['multi-tape', 'multitape turing machine', 'nondeterministic turing machine', 'ntm', 'two-way infinite tape'], def: 'Multiple tapes, nondeterminism, two-way tapes, etc.', purpose: 'Convenience and speed.', how: 'All simulated by a standard TM.', example: '2-tape aⁿbⁿcⁿ in O(n).', related: 'Complexity', deep: '<p>Multi-tape: at most quadratic slowdown; nondeterministic: possibly exponential.</p>' },
      { term: 'Universal Turing machine', alias: ['universal turing machine', 'utm', 'encoding', 'stored program'], def: 'A TM that simulates any TM T on input w given e(T) and w.', purpose: 'Programs as data.', how: 'Decode e(T), track T’s state and tape.', example: 'Binary codes of transitions.', related: 'Interpreter', deep: '<p>The idea behind stored-program computers.</p>' },
      { term: 'Church–Turing thesis', alias: ['church turing thesis', 'church\'s thesis', 'turing complete', 'effective procedure'], def: 'Every algorithmic procedure can be carried out by a TM.', purpose: 'Link intuition and formalism.', how: 'Not provable — a definition supported by evidence.', example: 'All programming languages are TM-equivalent.', related: 'Computability', deep: '<p>All proposed models (λ-calculus, register machines) turned out equivalent.</p>' }
    ],
    G: function () {
      const T = VCS.tm, I = T.run(T.TMS.inc), A = T.run(T.TMS.add), B = T.run(T.TMS.abc), Bb = T.run(T.TMS.abc, 'aabbbcc'), g = T.growth(8), E = T.encode(T.TMS.add);
      const cfg = s => s.tape.slice(0, s.h) + '[' + s.q + ']' + s.tape.slice(s.h);
      return {
        intro: 'Blank written as _; configurations show the state just before the scanned cell.',
        steps: [
          ['Increment 1011', `<div class="calc">${I.trace.map(cfg).join(' ⊢ ')}\noutput ${I.out} after ${I.steps} steps</div>`],
          ['Unary addition 111+11', `<div class="calc">${A.trace.map(cfg).join(' ⊢ ')}\noutput ${A.out} (= ${A.out.length})</div>`],
          ['aⁿbⁿcⁿ on aabbcc', `<div class="calc">${B.trace.filter((_, k) => k % 4 === 0 || k === B.trace.length - 1).map(cfg).join(' ⊢* ')}\n${B.accepted ? 'accepted' : 'rejected'} in ${B.steps} steps</div>`],
          ['aabbbcc', `<div class="calc">stuck at ${cfg(Bb.trace[Bb.trace.length - 2])}: no transition → rejected after ${Bb.steps} steps</div>`],
          ['Step growth', `<div class="calc">${g.map(([n, s]) => `n=${n}: ${s}`).join(', ')}\nsteps/n²: ${g.map(([n, s]) => (s / n / n).toFixed(1)).join(', ')} → O(n²)</div>`],
          ['Encoding the adder', `<div class="calc">states ${E.states.join(', ')}; symbols ${E.syms.join(', ')}\ne(T) = ${E.code} (${E.code.length} bits)</div>`]
        ],
        result: `<p>1011 + 1 = ${I.out}; 3 + 2 = ${A.out.length}; aabbcc accepted in ${B.steps} steps, aabbbcc rejected. Step counts grow like n², and the adder fits in a ${E.code.length}-bit description.</p>`,
        interpret: 'The aⁿbⁿcⁿ machine needs its tape as rewritable memory — marking symbols and coming back — which is exactly what a stack cannot do.',
        tryit: ['Output of the incrementer on 111?', '<div class="calc">carry through all three 1s, write a new 1 → <span class="hl">1000</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Machine models', head: ['Model', 'Memory', 'Head', 'Languages'], rows: [['Finite automaton', 'None beyond state', 'Read, move right', 'Regular'], ['Pushdown automaton', 'Stack', 'Read right; stack top', 'Context-free'], ['Linear-bounded automaton', 'Tape = input length', 'Read/write, both ways', 'Context-sensitive'], ['Turing machine', 'Unbounded tape', 'Read/write, both ways', 'Recursively enumerable']] },
        { title: 'Accepting vs deciding', head: ['', 'Recognise (accept)', 'Decide'], rows: [['Halts on members', 'Yes (accepts)', 'Yes (accepts)'], ['Halts on non-members', 'Not necessarily', 'Yes (rejects)'], ['Language class', 'Recursively enumerable', 'Recursive (decidable)'], ['Example', 'Halting set', 'aⁿbⁿcⁿ']] }
      ],
      choose: { options: ['Finite automaton', 'Pushdown automaton', 'Turing machine'], questions: [['Binary numbers divisible by 5', [3, 0, 0], [1, 0, 0], 'Regular.'], ['Well-nested parentheses', [0, 3, 0], [0, 1, 0], 'Stack.'], ['aⁿbⁿcⁿ or multiplying numbers', [0, 0, 3], [0, 0, 1], 'Needs a tape.']] }
    },
    I: {
      adv: [['Simplest universal model', 'Few parts.'], ['Precise', 'Proofs about all algorithms.'], ['Time/space measures', 'Complexity theory.'], ['Programs as data', 'Universality.']],
      dis: [['Impractical to program', 'Tedious.'], ['Slow', 'Head movement costs.'], ['Low level', 'Hard to read.']],
      lim: [['Undecidable problems', 'Halting.'], ['Thesis not provable', 'Informal notion.'], ['Physical limits', 'Finite memory.']],
      apps: [['Computability proofs', ''], ['Complexity classes', ''], ['Interpreter design', ''], ['Turing completeness', '']]
    },
    J: {
      defs: [['Turing machine', `${kw('Finite control')} plus an ${kw('unbounded read/write tape')}.`], ['Decidable language', `Some TM ${kw('always halts')} and accepts exactly it.`], ['Universal TM', `A TM that ${kw('simulates any TM')} from its encoding.`]],
      two: [['Accept vs decide?', `<p>Deciding requires ${kw('halting on every input')}.</p>`], ['Why can a TM recognise aⁿbⁿcⁿ but a PDA cannot?', `<p>It can ${kw('rewrite and revisit')} memory; a stack only sees its top.</p>`], ['State the Church–Turing thesis.', `<p>Every ${kw('algorithm')} can be carried out by a ${kw('Turing machine')}.</p>`]],
      five: [['Design a TM that computes the 1’s complement of a binary string and trace it on 1010.', '<p>Flip each symbol moving right; halt on blank.</p>'], ['Design a TM recognising {w#w} and explain its time complexity.', '<p>Cross off matching symbols; O(n²).</p>']],
      ten: [['Define Turing machines formally, design one for a given language with a full trace, discuss variants and their equivalence, and explain universal TMs and the Church–Turing thesis.', '<p>Definition, design, trace, variants, universality.</p>']],
      numerical: [['Incrementer on 1011: output?', '<div class="calc"><span class="hl">1100</span></div>'], ['A 2-tape TM runs in 100 steps. Upper bound order for a 1-tape simulation?', '<div class="calc">O(t²) → about <span class="hl">10⁴</span></div>']],
      marks: '<ul class="mb-0"><li>Definition: 2.</li><li>Design: 4.</li><li>Trace: 2.</li><li>Theory: 2.</li></ul>',
      keywords: ['Turing machine', 'tape', 'transition function', 'configuration', 'halt', 'accept', 'decide', 'recursively enumerable', 'universal TM', 'Church–Turing thesis']
    },
    K: [
      { t: 'mcq', q: 'A TM transition δ(q, a) = (p, b, R) means…', o: ['Read b, write a', 'In q reading a: write b, move right, go to p', 'Push a', 'Halt'], a: 1, why: 'Definition.', no: ['Reversed.', null, 'PDA.', 'No.'] },
      { t: 'tf', q: 'True or false: a multi-tape Turing machine can decide languages a single-tape TM cannot.', a: false, why: 'Same power, maybe faster.' },
      { t: 'mcq', q: 'Which language needs a Turing machine (not a PDA)?', o: ['aⁿbⁿ', 'aⁿbⁿcⁿ', '(ab)*', 'balanced brackets'], a: 1, why: 'Not context-free.', no: ['CFL.', null, 'Regular.', 'CFL.'] },
      { t: 'fill', q: 'A TM that simulates any other TM given its encoding is a ____ Turing machine.', a: ['universal'], why: 'Universal TM.' },
      { t: 'scn', q: 'A TM halts on every string in L but runs forever on some strings not in L. It…', o: ['Decides L', 'Recognises (accepts) L', 'Rejects L', 'Is a PDA'], a: 1, why: 'Recognises, not decides.', no: ['Must always halt.', null, 'No.', 'No.'] },
      { t: 'num', q: 'Binary incrementer on input 0111: how many 1s are in the output?', a: 1, tol: 0, why: '0111 + 1 = 1000.' },
      { t: 'mcq', q: 'The Church–Turing thesis is…', o: ['A theorem proved by Turing', 'A claim that every algorithm can be done by a TM', 'A statement about PDAs', 'False'], a: 1, why: 'Thesis, not theorem.', no: ['Not provable.', null, 'No.', 'Widely accepted.'] },
      { t: 'order', q: 'Order one TM step.', o: ['Read the symbol under the head', 'Look up δ(state, symbol)', 'Write the new symbol', 'Move the head', 'Change state'], why: 'Step.' },
      { t: 'match', q: 'Match.', o: [['Tape', 'Unbounded memory'], ['δ', 'Program'], ['h_a', 'Accept state'], ['e(T)', 'Encoding of a machine']], why: 'Parts.' },
      { t: 'tf', q: 'True or false: every decidable language is recursively enumerable.', a: true, why: 'Recursive ⊂ RE.' },
      { t: 'num', q: 'Unary addition on 1111+111: length of the output string?', a: 7, tol: 0, why: '4 + 3.' }
    ],
    L: { scenario: 'Explain why the Turing machine — a very primitive device — is the standard definition of “computable”.', model: '<p>“A <b>Turing machine</b> has a finite set of states, an <b>unbounded tape</b> and a head that reads, writes and moves, following a <b>transition function</b>. It sounds primitive, but it can simulate every other model — <b>multi-tape</b>, <b>nondeterministic</b>, real computers — and a <b>universal TM</b> runs any machine given its <b>encoding</b>, just like a stored-program computer. The <b>Church–Turing thesis</b> says anything algorithmic can be done this way. That precision lets us prove limits: languages that are <b>recognisable but not decidable</b>, and problems like halting that no machine can solve.”</p>', checklist: ['Definition', 'Tape', 'Variants', 'Universal TM', 'Church–Turing', 'Decide vs recognise'] },
    M: {
      myths: [['A Turing machine is a physical device.', 'A mathematical model.', ''], ['More tapes give more power.', 'Only more speed.', ''], ['Turing machines always halt.', 'They may loop forever.', ''], ['The Church–Turing thesis is proved.', 'It is a well-supported thesis.', ''], ['Turing completeness means fast.', 'It is about what, not how fast.', '']],
      sheet: { def: 'Finite control + unbounded tape: the model of computation.', flow: 'read → δ → write → move → state → halt?', points: ['δ(q, X) = (p, Y, D).', 'Decide = always halt.', 'Recursive ⊂ RE.', 'Variants equivalent.', 'Universal TM; Church–Turing.'], keywords: ['TM', 'tape', 'configuration', 'decidable', 'universal'], formula: 'δ : Q × Γ → Q × Γ × {L, R, S}' }
    }
  });
})();
