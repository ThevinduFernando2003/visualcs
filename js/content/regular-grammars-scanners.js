/* VisualCS content — regular languages three ways and two scanner styles: a(b|cd)* as a regular expression, an automaton and a right-linear grammar, converting between them, the minimal DFA and its transition table, table-driven vs hard-coded lexical analysers, and counting accepted strings (sections A–M). Simulation: js/viz/regular-grammars-scanners.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('regular-grammars-scanners', {
    tagline: 'The same token pattern can be written three ways: a <b>regular expression</b> a(b|cd)*, a <b>finite automaton</b>, or a <b>right-linear grammar</b> S → aA, A → bA | cB | ε, B → dA. A scanner implements the automaton either <b>table-driven</b> (look up the next state) or <b>hard-coded</b> (one block of code per state).',
    A: {
      what: '<p>Lexical analysers recognise tokens, which form <b>regular languages</b>, and three equivalent notations describe them:</p><ul><li>A <b>regular expression</b> uses concatenation, alternation (written + or |) and Kleene star.</li><li>A <b>finite automaton</b> has states, transitions on characters, a start state and accepting states.</li><li>A <b>right-linear (regular) grammar</b> has every production in the form A → xB or A → ε (or A → x).</li></ul><p>They convert into one another:</p><ul><li><b>Regex → NFA</b> by Thompson’s construction, with one small ε-NFA fragment per operator.</li><li><b>NFA → right-linear grammar</b> by making each state a non-terminal. A transition p –x→ q becomes the production P → xQ, and an accepting p adds P → ε.</li><li><b>Grammar → regex</b> by solving the equations A = bA + cB + ε and B = dA with Arden’s rule (X = αX + β ⇒ X = α*β), which gives back a(b + cd)*.</li><li><b>NFA → DFA</b> by the subset construction, then <b>minimisation</b> by merging indistinguishable states.</li></ul><p>For a(b|cd)* the minimal DFA has three live states: S0 (start), S1 (accepting, “inside the loop”) and S2 (“just read c, need d”), plus an implicit dead state. Its transitions are S0 –a→ S1, S1 –b→ S1, S1 –c→ S2 and S2 –d→ S1. The number of accepted strings of length 1, 2, 3, 4, 5, … is 1, 1, 2, 3, 5, …, a Fibonacci sequence, because each step either adds b (one character) or cd (two).</p><p>A scanner can implement the DFA in two styles:</p><ul><li>A <b>table-driven</b> scanner keeps a transition table T[state][char] and loops: <code>state := T[state][ch]</code>, stopping at the dead state or the end of input, then accepting if the state is final. The driver is generic and only the table changes, which is how scanner generators work. Tables can be compressed, but each step costs a lookup.</li><li>A <b>hard-coded</b> scanner turns each state into a label or block of code, and each transition into an if or a case that jumps to the next block. It is fast and readable for small automata, but every change to the language means rewriting code.</li></ul><p>Real scanners add <b>maximal munch</b> (take the longest match), priorities among token classes, and actions that build the token value.</p>',
      why: 'Knowing the three notations lets you move between a specification (regex), an implementation (automaton) and a grammar-based view, and choose a scanner style that fits speed and maintenance needs.',
      problem: 'Specify a token class precisely and implement a correct, efficient recogniser for it.',
      where: 'Scanner generators, input validation, protocol parsers, syntax highlighting, search tools.',
      happens: 'Regex → NFA → (grammar ↔ regex) → DFA → minimise → table or code → scan input character by character.',
      model: '<b>A turnstile code:</b> you must press a first, then any mix of b or the two-key combo c-d. The regex is the rule printed on the door, the automaton is the lock’s internal states, and the grammar is the same rule written as “after a, you may press b and stay, or press c and owe a d”.',
      outcomes: ['Write a(b|cd)* as an automaton and a right-linear grammar.', 'Convert a grammar back to a regex with Arden’s rule.', 'Build the minimal DFA and its table.', 'Write table-driven and hard-coded scanners.', 'Trace a scan to acceptance or rejection.', 'Count accepted strings by length.']
    },
    B: {
      title: 'A command-token scanner',
      story: 'A device protocol accepts commands that start with a and continue with any mix of b and the pair cd. The team wrote the pattern as a(b|cd)* and drew its automaton, three live states plus dead. They read off the grammar S → aA, A → bA | cB | ε, B → dA. Solving it with Arden’s rule (B = dA, so A = (b + cd)A + ε = (b + cd)*) gave back a(b + cd)*, which confirmed the conversion. The table-driven scanner used a 3 × 4 table and a ten-line driver loop. The hard-coded one used three labelled blocks. Both accepted a, ab, acd and abcdb, and both rejected ac (it ends in S2, which is not accepting), b (dead from S0) and acdd (dead after the second d). Later the protocol added a new command letter. The table version needed one new column; the hard-coded version needed edits in every block.',
      life: [['🚪', 'Keypad door', 'Automaton.'], ['📜', 'Rule on the door', 'Regex.'], ['🗺️', 'Lookup chart', 'Table-driven.'], ['🧭', 'Hand-written directions', 'Hard-coded.'], ['🐇', 'Fibonacci rabbits', '1, 1, 2, 3, 5.']],
      tech: [['Scanner generators', 'Table-driven DFAs', ''], ['Regex engines', 'NFA/DFA hybrids', ''], ['Hand-written lexers', 'Hard-coded speed', ''], ['Syntax highlighters', 'Token classes', '']],
      map: [['Rule on the door', 'Regular expression', ''], ['Lock states', 'DFA', ''], ['“Owe a d” rule', 'Right-linear grammar', ''], ['Lookup chart', 'Transition table', '']],
      reality: 'Production compilers often hand-write their lexers for speed and error messages, while generator tools remain common for quick, table-driven scanners.'
    },
    C: {
      intro: 'Three notations, one language.',
      math: `<div class="formula">a(b + cd)* ⇔ S → aA, A → bA | cB | ε, B → dA ⇔ DFA S0 –a→ S1, S1 –b→ S1, S1 –c→ S2, S2 –d→ S1, F = {S1}</div>
        <div class="formula">Arden: X = αX + β ⇒ X = α*β → A = (b + cd)A + ε ⇒ A = (b + cd)*; S = aA</div>
        <div class="formula">accepted strings by length: N₁ = N₂ = 1, N<sub>k</sub> = N<sub>k−1</sub> + N<sub>k−2</sub> → total for length ≤ 5 = 12</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Minimal DFA for a(b|cd)*', desc: 'Three live states; missing transitions go to the dead state.',
        nodes: [['s0', 40, 80, 160, 60, 'S0', 'start', 'blue'], ['s1', 380, 80, 160, 60, 'S1', 'accepting', 'green'], ['s2', 720, 80, 160, 60, 'S2', 'need d', 'amber'], ['dead', 720, 170, 160, 44, 'dead', 'reject', 'red']],
        edges: [['s0', 's1', 'a'], ['s1', 's2', 'c'], ['s2', 's1', 'd'], ['s1', 's1', 'b']]
      },
      legend: [['green', 'Accept'], ['amber', 'Pending'], ['red', 'Reject']]
    },
    D: {
      intro: 'Convert the regex into an automaton and a grammar and back, fill the transition table, then scan input strings with both scanner styles side by side and count accepted strings by length. The sliders pick the input string and the maximum length to count.',
      whatif: 'How many strings of length exactly 6 does a(b|cd)* accept?',
      reality: 'Table compression (row displacement, equivalence classes of characters) keeps generated scanners small.'
    },
    E: [
      ['Three notations', 'Regex, automaton, grammar.', 'Equivalence.', 'a(b|cd)*', 'Token spec', 'Models', 'Convert.'],
      ['Conversions', 'Thompson, states → non-terminals, Arden.', 'Move between.', 'A = (b+cd)A + ε', 'One model', 'Others', 'DFA.'],
      ['Minimal DFA', 'Subset + minimise.', 'Implementable.', '3 live states', 'NFA', 'DFA', 'Table.'],
      ['Table-driven', 'state := T[state][ch].', 'Generic driver.', '3 × 4 table', 'DFA', 'Scanner', 'Code.'],
      ['Hard-coded', 'Labels and jumps.', 'Fast, rigid.', 'S0/S1/S2 blocks', 'DFA', 'Scanner', 'Trace.'],
      ['Traces & counts', 'Accept or reject; Fibonacci.', 'Verify.', '12 strings ≤ 5', 'Inputs', 'Verdicts', 'Done.']
    ],
    F: [
      { term: 'Right-linear grammar', alias: ['right-linear grammar', 'regular grammar', 'right linear', 'type 3 grammar'], def: 'A grammar whose productions are A → xB, A → x or A → ε.', purpose: 'Grammar view of a regular language.', how: 'States → non-terminals; transitions → productions.', example: 'A → bA | cB | ε.', related: 'Finite automaton', deep: '<p>Left-linear grammars also generate exactly the regular languages.</p>' },
      { term: 'Arden’s rule', alias: ['arden', 'ardens rule', 'state elimination', 'grammar to regex'], def: 'X = αX + β has solution X = α*β (when α excludes ε).', purpose: 'Grammar/automaton → regex.', how: 'Solve the equations by substitution.', example: 'A = (b + cd)A + ε ⇒ A = (b + cd)*.', related: 'Right-linear grammar', deep: '<p>Equivalent to eliminating states one at a time.</p>' },
      { term: 'Minimal DFA', alias: ['minimal dfa', 'dfa minimisation', 'dfa minimization', 'subset construction'], def: 'The DFA with the fewest states for a language, unique up to renaming.', purpose: 'Smallest scanner.', how: 'Subset construction, then merge equivalent states.', example: '3 live states for a(b|cd)*.', related: 'Transition table', deep: '<p>Dead state is often left implicit.</p>' },
      { term: 'Transition table', alias: ['transition table', 'delta', 'state table'], def: 'T[state][character] = next state.', purpose: 'Data form of a DFA.', how: 'One row per state, one column per symbol.', example: 'T[S1][c] = S2.', related: 'Table-driven scanner', deep: '<p>Character classes shrink the columns.</p>' },
      { term: 'Table-driven scanner', alias: ['table-driven scanner', 'table driven lexer', 'scanner driver'], def: 'A generic loop that follows a transition table.', purpose: 'Generated, easy to change.', how: 'state := T[state][ch].', example: 'Scanner generators.', related: 'Hard-coded scanner', deep: '<p>Change the language by regenerating the table.</p>' },
      { term: 'Hard-coded scanner', alias: ['hard-coded scanner', 'hand-written lexer', 'direct-coded scanner'], def: 'States as code blocks; transitions as branches and jumps.', purpose: 'Speed and custom errors.', how: 'if/case per state.', example: 'S1: if ch = b goto S1.', related: 'Table-driven scanner', deep: '<p>No table lookups, but every change edits code.</p>' },
      { term: 'Maximal munch', alias: ['maximal munch', 'longest match', 'token priority'], def: 'A scanner takes the longest prefix that forms a token.', purpose: 'Resolve ambiguity.', how: 'Remember the last accepting position.', example: '“<=” not “<” then “=”.', related: 'Table-driven scanner', deep: '<p>Ties go to the earlier-listed token class.</p>' }
    ],
    G: function () {
      const D = VCS.cd, inputs = ['a', 'ab', 'acd', 'abcdb', 'ac', 'b', 'acdd'], res = inputs.map(s => [s, D.scanTable(s), D.scanHard(s)]), g = D.rightLinear();
      return {
        intro: 'Regex a(b|cd)*: grammar, table, two scanners, and seven test inputs.',
        steps: [
          ['Grammar', `<div class="calc">${g.map(([l, r]) => `${l} → ${r}`).join(' · ')}</div>`],
          ['Back to regex', '<div class="calc">B = dA → A = bA + cdA + ε = (b + cd)A + ε → A = (b + cd)* → S = a(b + cd)*</div>'],
          ['Table', '<div class="calc">S0: a→S1 · S1: b→S1, c→S2 · S2: d→S1 · else dead</div>'],
          ['Scans', `<div class="calc">${res.map(([s, t, h]) => `${s}: ${t.trace.map(q => q === 'dead' ? 'dead' : 'S' + q).join('→')} → ${t.ok ? 'accept' : 'reject'} (hard-coded ${h.ok ? 'accept' : 'reject'})`).join('<br>')}</div>`],
          ['Count', `<div class="calc">accepted strings of length ≤ 5: ${D.countAccepted(5)}</div>`]
        ],
        result: '<p>Both scanners agree on every input; ac is rejected in S2 (not accepting), b and acdd hit the dead state.</p>',
        interpret: 'Table and code are two encodings of the same automaton; their verdicts must match.',
        tryit: ['Strings of length exactly 6?', '<div class="calc">Fibonacci 1, 1, 2, 3, 5, <span class="hl">8</span></div>'],
        verify: { ok: res.map(r => r[1].ok), agree: res.every(r => r[1].ok === r[2].ok), prods: g.length, c5: D.countAccepted(5), c6: D.countAccepted(6) - D.countAccepted(5) }
      };
    },
    H: {
      tables: [
        { title: 'Transition table', head: ['State', 'a', 'b', 'c', 'd'], rows: [['→ S0', 'S1', '—', '—', '—'], ['* S1', '—', 'S1', 'S2', '—'], ['S2', '—', '—', '—', 'S1']] },
        { title: 'Table-driven vs hard-coded', head: ['Aspect', 'Table-driven', 'Hard-coded'], rows: [['Structure', 'Generic loop + table', 'Block per state'], ['Speed', 'Lookup per char', 'Direct branches'], ['Change', 'Regenerate table', 'Rewrite code'], ['Typical use', 'Generators', 'Hand-written compilers']] },
        { title: 'Conversions', head: ['From → to', 'Method'], rows: [['Regex → NFA', 'Thompson construction'], ['NFA → DFA', 'Subset construction'], ['DFA → min DFA', 'Merge equivalent states'], ['Automaton → grammar', 'p –x→ q ⇒ P → xQ'], ['Grammar → regex', 'Arden’s rule']] }
      ],
      choose: { options: ['Table-driven', 'Hard-coded', 'Either'], questions: [['The token set changes every release', [3, 0, 1], [1, 0, 0], 'Regenerate the table.'], ['A tiny fixed language where speed matters most', [0, 3, 1], [0, 1, 0], 'Direct code.'], ['Correctness of verdicts', [1, 1, 3], [0, 0, 1], 'Same automaton.']] }
    },
    I: {
      adv: [['Equivalent notations', 'Choose the clearest.'], ['Mechanical conversions', 'Tool-friendly.'], ['Table scanners', 'Easy to change.'], ['Hard-coded scanners', 'Fast.']],
      dis: [['Table size', 'States × symbols.'], ['Hard-coded rigidity', 'Edits everywhere.'], ['Regex blow-up', 'DFA can be exponential.']],
      lim: [['Regular only', 'No nesting.'], ['Maximal munch pitfalls', 'Needs care.'], ['Unicode', 'Large alphabets.']],
      apps: [['Compilers', ''], ['Protocol parsers', ''], ['Validation', ''], ['Editors', '']]
    },
    J: {
      defs: [['Right-linear grammar', `Productions ${kw('A → xB | x | ε')}.`], ['Table-driven scanner', `A generic loop doing ${kw('state := T[state][ch]')}.`], ['Arden’s rule', `${kw('X = αX + β ⇒ X = α*β')}.`]],
      two: [['Give the right-linear grammar for a(b|cd)*.', '<p>S → aA; A → bA | cB | ε; B → dA.</p>'], ['Why does ac get rejected?', '<p>Ends in S2, not accepting.</p>'], ['Contrast table-driven and hard-coded scanners.', '<p>Table + loop vs code per state.</p>']],
      five: [['Convert the grammar back to a regex.', '<p>Arden’s rule.</p>'], ['Write both scanners in pseudo-code.', '<p>Driver loop; labelled blocks.</p>']],
      ten: [['For a(b+cd)*, build the NFA, grammar and minimal DFA, then write table-driven and hard-coded lexical analysers.', '<p>Full answer.</p>']],
      numerical: [['Live states in the minimal DFA?', '<div class="calc"><span class="hl">3</span></div>'], ['Accepted strings, length ≤ 5?', '<div class="calc"><span class="hl">12</span></div>'], ['Length exactly 6?', '<div class="calc"><span class="hl">8</span></div>']],
      marks: '<ul class="mb-0"><li>Conversions: 4.</li><li>DFA and table: 3.</li><li>Two scanners: 3.</li></ul>',
      keywords: ['regular expression', 'finite automaton', 'right-linear grammar', 'Thompson construction', 'subset construction', 'minimisation', 'Arden’s rule', 'transition table', 'table-driven', 'hard-coded', 'dead state', 'maximal munch']
    },
    K: [
      { t: 'num', q: 'How many live states does the minimal DFA for a(b|cd)* have?', a: 3, tol: 0, why: 'S0, S1, S2.' },
      { t: 'num', q: 'How many strings of length ≤ 5 does a(b|cd)* accept?', a: 12, tol: 0, why: '1 + 1 + 2 + 3 + 5.' },
      { t: 'mcq', q: 'Which production belongs to the right-linear grammar for a(b|cd)*?', o: ['A → cB', 'A → Bc', 'S → AA', 'B → ε'], a: 0, why: 'Right-linear form.', no: [null, 'Left-linear.', 'Not linear.', 'B is not accepting.'] },
      { t: 'tf', q: 'True or false: the input ac is accepted.', a: false, why: 'Ends in S2.' },
      { t: 'tf', q: 'True or false: a table-driven scanner needs code changes when only the token pattern changes.', a: false, why: 'Only the table changes.' },
      { t: 'fill', q: 'X = αX + β ⇒ X = α*β is ____’s rule.', a: ['arden', 'arden’s', "arden's"], why: 'Arden.' },
      { t: 'match', q: 'Match the conversion to its method.', o: [['Regex → NFA', 'Thompson'], ['NFA → DFA', 'Subset construction'], ['Grammar → regex', 'Arden’s rule'], ['DFA → smaller DFA', 'Minimisation']], why: 'Conversions.' },
      { t: 'scn', q: 'The protocol adds a new letter to the alphabet every few weeks. Which scanner style?', o: ['Table-driven', 'Hard-coded', 'Neither', 'Recursive descent'], a: 0, why: 'Regenerate the table.', no: [null, 'Rewrite each time.', 'One works.', 'For parsing.'] },
      { t: 'mcq', q: 'Scanning acdd ends…', o: ['In the dead state', 'In S1', 'In S2', 'Accepted'], a: 0, why: 'No d-transition from S1.', no: [null, 'After acd.', 'No.', 'No.'] },
      { t: 'order', q: 'Order the pipeline from specification to scanner.', o: ['Regular expression', 'NFA', 'DFA', 'Minimal DFA', 'Table or code'], why: 'Pipeline.' }
    ],
    L: { scenario: 'Build scanners for a(b+cd)*.', model: '<p>“Thompson’s construction gives an NFA from a(b+cd)*. Making states non-terminals gives the <b>right-linear grammar</b> S → aA, A → bA | cB | ε, B → dA, and <b>Arden’s rule</b> recovers a(b+cd)*. Subset construction and <b>minimisation</b> give a DFA with live states S0, S1 (accepting) and S2, plus dead. A <b>table-driven</b> scanner loops state := T[state][ch] and accepts if it ends in S1. A <b>hard-coded</b> one uses a labelled block per state with if-branches. Both accept a, ab, acd and abcdb, and reject ac, b and acdd. The accepted counts by length are 1, 1, 2, 3, 5 (12 up to length 5).”</p>', checklist: ['NFA', 'Grammar', 'Arden', 'Minimal DFA', 'Table', 'Table-driven code', 'Hard-coded code', 'Traces'] },
    M: {
      myths: [['Regex, automata and grammars differ in power.', 'All regular.', ''], ['Hard-coded is always better.', 'Rigid to change.', ''], ['Every state needs every transition listed.', 'Dead state implicit.', ''], ['Table scanners are slow.', 'One lookup per char.', ''], ['Accepting in the middle means accept.', 'Only at the end.', '']],
      sheet: { def: 'Three notations for tokens; two scanner styles.', flow: 'regex → NFA → DFA → min → table/code', points: ['S → aA; A → bA | cB | ε; B → dA.', 'Arden: X = α*β.', '3 live states + dead.', 'state := T[state][ch].', 'Blocks per state.', '1, 1, 2, 3, 5.'], keywords: ['right-linear', 'DFA', 'table-driven', 'hard-coded'], formula: 'X = αX + β ⇒ X = α*β' }
    }
  });
})();
