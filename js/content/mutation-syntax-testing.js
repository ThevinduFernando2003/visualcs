/* VisualCS content — syntax-based testing: BNF grammars with terminal-symbol, production and derivation coverage, ground strings and mutated (invalid) inputs, program mutation with the standard operators (ABS, AOR, ROR, COR, SOR, LOR, ASR, UOI, UOD, SVR, BSR), strong vs weak killing tied to RIPR, equivalent and stillborn mutants, and the mutation score computed for mutants of min(A, B) (sections A–M). Simulation: js/viz/mutation-syntax-testing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('mutation-syntax-testing', {
    tagline: 'Syntax-based testing uses grammars. <b>Generate</b> valid inputs that cover a grammar’s symbols and productions, or <b>mutate</b> the grammar or the program itself. A test <b>kills</b> a mutant when its output differs from the original’s, and the <b>mutation score</b> (killed ÷ non-equivalent mutants) measures how good the tests are.',
    A: {
      what: '<p>The fourth coverage structure is <b>syntax</b>. A grammar, usually written in <b>BNF</b> (Backus–Naur form), has <b>terminals</b> (the literal symbols), <b>non-terminals</b> (named parts) and <b>production rules</b>, such as <code>expr ::= term | term "+" expr</code>. Generation criteria are:</p><ul><li><b>Terminal symbol coverage (TSC):</b> use every terminal.</li><li><b>Production coverage (PDC):</b> use every production. This subsumes TSC.</li><li><b>Derivation coverage (DC):</b> every possible string. This is usually infinite and impractical.</li></ul><p>Valid strings test that correct input is accepted, as in compilers, parsers, protocol and file-format handlers. <b>Mutating</b> a grammar produces <b>invalid</b> strings that test error handling. A <b>ground string</b> is a valid string from the original grammar, and a <b>mutant</b> is a string derived after applying a mutation operator to a production (replace, delete or duplicate a symbol). <b>Mutation production coverage</b> requires mutants that use every mutated production.</p><p><b>Program mutation</b> applies the same idea to source code. The ground string is the program, and each <b>mutant</b> contains one small syntactic change made by a <b>mutation operator</b>:</p><ul><li><b>ABS:</b> absolute value insertion, such as abs(), negAbs() or failOnZero().</li><li><b>AOR:</b> arithmetic operator replacement.</li><li><b>ROR:</b> relational operator replacement.</li><li><b>COR:</b> conditional operator replacement.</li><li><b>SOR:</b> shift operator replacement.</li><li><b>LOR:</b> logical operator replacement.</li><li><b>ASR:</b> assignment operator replacement.</li><li><b>UOI:</b> unary operator insertion.</li><li><b>UOD:</b> unary operator deletion.</li><li><b>SVR:</b> scalar variable replacement.</li><li><b>BSR:</b> bomb statement replacement, which replaces a statement with a call that fails if reached.</li></ul><p>A <b>stillborn</b> (invalid) mutant does not compile and is discarded. The <b>fundamental premise</b> is that if the software contains a fault, there will usually be a set of mutants that only tests able to find that fault can kill.</p><p>A test t <b>strongly kills</b> mutant m if the output of t on m differs from the output on the original program. That needs all of RIPR: reach the mutated statement, infect the state, propagate to the output, and reveal it. t <b>weakly kills</b> m if the program <i>state</i> differs immediately after the mutated location: reach and infect only. Take min(A, B) with <code>minVal = A; if (B &lt; A) minVal = B; return minVal;</code>. Replacing the first line with <code>minVal = B</code> is infected whenever A ≠ B. The test (5, 3) weakly kills it, because the state differs, but not strongly, because both programs return 3. The test (3, 5) kills it strongly. An <b>equivalent mutant</b> behaves identically on every input, so no test can kill it. Changing the condition to <code>B &lt; minVal</code> is equivalent, because minVal = A at that point. Detecting equivalence is undecidable in general and has to be argued by hand.</p><p>The <b>mutation score</b> is killed ÷ (total − equivalent). <b>Strong mutation coverage</b> requires killing every non-equivalent mutant, and <b>weak mutation coverage</b> requires weakly killing each one. With well-chosen operators, mutation coverage subsumes many other criteria (node, edge and several logic criteria). It is among the strongest tests of test quality, at the cost of many mutants to run.</p>',
      why: 'Coverage shows code ran; mutation shows the tests would notice if it were wrong. Mutants are small, realistic faults, so killing them is direct evidence of fault-finding power.',
      problem: 'Measure and improve how well a test set detects faults, and test input handling with valid and invalid strings.',
      where: 'Unit-test quality assessment (mutation tools), compiler and parser testing, protocol fuzzing, security input validation.',
      happens: 'Grammar → valid strings (TSC, PDC) and mutated invalid strings; program → mutants by operator → run tests → strong/weak kills → mutation score → add tests for live mutants or prove equivalence.',
      model: '<b>A spell-checker test:</b> plant typos (mutants) in a document and see which ones the checker flags. A typo that turns a word into another valid word (“form” → “from”) may be equivalent in some sentences and impossible to catch; the share of planted typos caught is the mutation score.',
      outcomes: ['Write and cover a BNF grammar (TSC, PDC).', 'Explain ground strings and grammar mutation.', 'Apply program mutation operators.', 'Distinguish strong and weak killing via RIPR.', 'Identify equivalent and stillborn mutants.', 'Compute a mutation score.']
    },
    B: {
      title: 'Six mutants of min',
      story: 'A team generated six mutants of min(A, B). Δ1 replaced minVal = A with minVal = B (SVR). Δ2 turned the condition into B &gt; A (ROR). Δ3 turned it into B &lt; minVal (SVR). Δ4 made the branch assign A instead of B. Δ5 returned A instead of minVal. Δ6 wrapped the branch assignment in failOnZero(B) (ABS). Their only test, (5, 3), strongly killed Δ2, Δ4 and Δ5, and weakly but not strongly killed Δ1: score 3/5 = 0.6, with Δ3 excluded as equivalent. Adding (3, 5) killed Δ1: 0.8. Adding (4, 4) killed nothing new. Only (2, 0), which makes B = 0 inside the branch, killed Δ6, bringing the score to 1.0. The same team also tested a calculator parser. A grammar with three non-terminals, six productions and five terminals gave PDC with the strings 1, 2 and (1+2). Mutating the productions produced invalid inputs such as 1+ and (1, which the parser had to reject cleanly.',
      life: [['✏️', 'Planted typos', 'Mutants.'], ['🔤', 'Synonym typo', 'Equivalent mutant.'], ['🧾', 'Form template', 'Grammar.'], ['❌', 'Malformed form', 'Invalid string.'], ['📊', 'Typos caught', 'Mutation score.']],
      tech: [['Mutation frameworks', 'Generate and run mutants', ''], ['Grammar fuzzers', 'Valid and invalid inputs', ''], ['Parser generators', 'BNF to code', ''], ['Equivalent-mutant heuristics', 'Compiler optimisation tricks', '']],
      map: [['Planted typo', 'Mutant', ''], ['Flagged', 'Killed', ''], ['Undetectable synonym', 'Equivalent', ''], ['Share caught', 'Mutation score', '']],
      reality: 'Mutation testing is expensive (one run per mutant per test); tools use selective operators, weak mutation and test prioritisation to cut cost.'
    },
    C: {
      intro: 'Kill, then score.',
      math: `<div class="formula">mutation score = killed / (total − equivalent)</div>
        <div class="formula">strong kill: P(t) ≠ m(t) (reach ∧ infect ∧ propagate ∧ reveal) · weak kill: state after the mutated statement differs (reach ∧ infect)</div>
        <div class="formula">grammar: TSC ⊑ PDC ⊑ DC; terminals {( ) + 1 2}, 6 productions</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Mutation analysis', desc: 'From program to score.',
        nodes: [['p', 10, 80, 160, 60, 'Program', 'ground string', 'blue'], ['o', 210, 80, 180, 60, 'Mutation operators', 'ABS, ROR, SVR…', 'purple'], ['m', 430, 80, 160, 60, 'Mutants', 'one change each', 'amber'], ['t', 630, 80, 180, 60, 'Run tests', 'compare outputs', 'green'], ['s', 850, 80, 240, 60, 'Score', 'killed / non-equivalent', 'red']],
        edges: [['p', 'o', ''], ['o', 'm', 'apply'], ['m', 't', ''], ['t', 's', '']]
      },
      legend: [['amber', 'Mutants'], ['green', 'Kills'], ['red', 'Quality']]
    },
    D: {
      intro: 'Cover a small grammar with valid strings, mutate it into invalid strings, then mutate min(A, B) with the standard operators and add tests one by one to watch mutants die strongly or weakly and the mutation score rise. The sliders set the derivation depth and how many tests are in the set.',
      whatif: 'Which single test kills Δ6 (failOnZero(B))?',
      reality: 'A high mutation score with a modest line-coverage number is better evidence of test quality than the reverse.'
    },
    E: [
      ['Grammars', 'BNF: terminals, productions.', 'Model inputs.', '6 productions', 'Spec', 'Grammar', 'Cover.'],
      ['TSC, PDC, DC', 'Symbols, rules, strings.', 'Valid tests.', '1, 2, (1+2)', 'Grammar', 'Valid strings', 'Mutate.'],
      ['Grammar mutation', 'Invalid strings.', 'Error handling.', '1+ and (1', 'Ground strings', 'Invalid inputs', 'Programs.'],
      ['Program mutation', 'Operators make mutants.', 'Realistic faults.', 'Δ1–Δ6', 'Program', 'Mutants', 'Kill.'],
      ['Strong vs weak', 'Output vs state differs.', 'RIPR link.', '(5, 3) weakly kills Δ1', 'Tests', 'Kills', 'Score.'],
      ['Mutation score', 'Killed / non-equivalent.', 'Test quality.', '0.6 → 1.0', 'Kills', 'Score', 'Done.']
    ],
    F: [
      { term: 'BNF grammar', alias: ['bnf', 'backus-naur form', 'grammar', 'terminal', 'non-terminal', 'production rule'], def: 'A notation of terminals, non-terminals and production rules defining valid strings.', purpose: 'Model structured input.', how: 'Write rules; derive strings.', example: 'expr ::= term | term "+" expr.', related: 'Production coverage', deep: '<p>Grammars and graphs are interchangeable models.</p>' },
      { term: 'Grammar coverage', alias: ['terminal symbol coverage', 'tsc', 'production coverage', 'pdc', 'derivation coverage', 'dc'], def: 'TSC: every terminal; PDC: every production; DC: every derivable string.', purpose: 'Valid input tests.', how: 'Derive strings.', example: '1, 2, (1+2) achieve PDC.', related: 'Ground string', deep: '<p>PDC subsumes TSC; DC is usually infinite.</p>' },
      { term: 'Ground string and mutant', alias: ['ground string', 'mutant', 'mutation operator', 'grammar mutation', 'invalid string', 'mutation production coverage'], def: 'A ground string is valid; a mutant is derived after a mutation operator changes the grammar or program.', purpose: 'Test invalid inputs and test quality.', how: 'Apply one change.', example: '(1+2) → (1+.', related: 'Mutation operators', deep: '<p>Valid mutants compile; stillborn ones do not.</p>' },
      { term: 'Mutation operators', alias: ['abs', 'aor', 'ror', 'cor', 'sor', 'lor', 'asr', 'uoi', 'uod', 'svr', 'bsr', 'mutation operators'], def: 'Rules for one small syntactic change: ABS, AOR, ROR, COR, SOR, LOR, ASR, UOI, UOD, SVR, BSR.', purpose: 'Systematic realistic faults.', how: 'Apply at every applicable location.', example: 'ROR: < → >.', related: 'Mutant', deep: '<p>BSR replaces a statement with a call that fails when reached.</p>' },
      { term: 'Strong and weak killing', alias: ['strongly kill', 'weakly kill', 'strong mutation', 'weak mutation', 'killed mutant', 'dead mutant', 'live mutant'], def: 'Strong: outputs differ. Weak: state differs right after the mutated statement.', purpose: 'Grade test power.', how: 'Compare outputs or internal state.', example: '(5, 3) weakly kills Δ1.', related: 'RIPR', deep: '<p>Weak needs reach + infect; strong adds propagate + reveal.</p>' },
      { term: 'Equivalent mutant', alias: ['equivalent mutant', 'stillborn mutant', 'trivial mutant'], def: 'A mutant that behaves like the original on every input; no test can kill it.', purpose: 'Exclude from the score.', how: 'Argue equivalence by hand.', example: 'B < minVal when minVal = A.', related: 'Mutation score', deep: '<p>Detecting equivalence is undecidable.</p>' },
      { term: 'Mutation score', alias: ['mutation score', 'mutation adequacy', 'mutation coverage'], def: 'Killed mutants ÷ (total − equivalent).', purpose: 'Measure test-set quality.', how: 'Run every test on every mutant.', example: '4 / 5 = 0.8.', related: 'Strong killing', deep: '<p>Mutation coverage subsumes many graph and logic criteria.</p>' }
    ],
    G: function () {
      const Q = VCS.qe, gs = Q.grammarStats(Q.GRAMMAR), d4 = Q.derive(Q.GRAMMAR, 'expr', 4), d6 = Q.derive(Q.GRAMMAR, 'expr', 6);
      const scores = [1, 2, 3, 4].map(k => Q.mutate(Q.MTESTS.slice(0, k))), m1 = Q.mutate([[5, 3]]);
      const d1 = m1.rows.find(r => r.id === 'Δ1');
      return {
        intro: 'Grammar expr ::= term | term + expr; term ::= num | ( expr ); num ::= 1 | 2. Program min(A, B) with mutants Δ1–Δ6; tests (5,3), (3,5), (4,4), (2,0).',
        steps: [
          ['Grammar', `<div class="calc">terminals {${gs.terminals.join(' ')}} · ${gs.productions} productions · ${gs.nonterminals} non-terminals</div>`],
          ['Derivations', `<div class="calc">depth ≤ 4: ${d4.join(', ')} · depth ≤ 6: ${d6.length} strings</div>`],
          ['Weak vs strong', `<div class="calc">(5, 3) on Δ1: weak ${d1.weak}, strong ${d1.strong}</div>`],
          ['Scores', `<div class="calc">${scores.map((s, k) => `${k + 1} test${k ? 's' : ''}: ${s.killed}/${s.killed + s.live} = ${s.score}`).join('<br>')}</div>`],
          ['Equivalent', `<div class="calc">${scores[3].equivalent} equivalent mutant (Δ3) excluded</div>`]
        ],
        result: '<p>The score rises 0.6 → 0.8 → 0.8 → 1.0; (2, 0) is needed to kill the failOnZero mutant.</p>',
        interpret: 'Live mutants point straight at missing tests; equivalent mutants must be argued away.',
        tryit: ['Does (4, 4) kill any mutant?', '<div class="calc">B &lt; A false; Δ1 sets 4 = 4 → <span class="hl">no kills</span></div>'],
        verify: { prods: gs.productions, terms: gs.terminals.length, d4: d4.length, d6: d6.length, weak: d1.weak, strong: d1.strong, scores: scores.map(s => s.score), eq: scores[3].equivalent }
      };
    },
    H: {
      tables: [
        { title: 'Mutants of min(A, B)', head: ['Mutant', 'Operator', 'Change', 'Killed by'], rows: [['Δ1', 'SVR', 'minVal = B', '(3, 5)'], ['Δ2', 'ROR', 'B > A', '(5, 3)'], ['Δ3', 'SVR', 'B < minVal', 'equivalent'], ['Δ4', 'SVR', 'branch assigns A', '(5, 3)'], ['Δ5', 'SVR', 'return A', '(5, 3)'], ['Δ6', 'ABS', 'failOnZero(B)', '(2, 0)']] },
        { title: 'Strong vs weak killing', head: ['Aspect', 'Weak', 'Strong'], rows: [['Compares', 'State after mutated statement', 'Final output'], ['RIPR', 'Reach + infect', 'All four'], ['Cost', 'Cheaper', 'Full runs']] },
        { title: 'Selected operators', head: ['Operator', 'Example'], rows: [['ABS', 'x → abs(x), failOnZero(x)'], ['AOR', 'a + b → a − b'], ['ROR', 'a < b → a <= b'], ['COR', '&& → ||'], ['UOI', 'x → −x'], ['SVR', 'x → y'], ['BSR', 'stmt → Bomb()']] }
      ],
      choose: { options: ['Strongly killed', 'Weakly only', 'Equivalent'], questions: [['Mutant output differs from the original for test t', [3, 0, 0], [1, 0, 0], 'Strong.'], ['Internal state differs after the change, but outputs match', [0, 3, 0], [0, 1, 0], 'Weak.'], ['No input can ever make the outputs differ', [0, 0, 3], [0, 0, 1], 'Equivalent.']] }
    },
    I: {
      adv: [['Measures test quality', 'Not just execution.'], ['Realistic faults', 'Small slips.'], ['Strong criterion', 'Subsumes many others.'], ['Points to gaps', 'Live mutants → new tests.']],
      dis: [['Expensive', 'Many mutants × tests.'], ['Equivalent mutants', 'Manual effort.'], ['Tool dependence', 'Needs automation.']],
      lim: [['Undecidable equivalence', 'Heuristics only.'], ['Coupling effect assumption', 'Simple faults ≈ complex.'], ['DC infinite', 'For grammars.']],
      apps: [['Unit-test assessment', ''], ['Compilers and parsers', ''], ['Protocol fuzzing', ''], ['Input validation', '']]
    },
    J: {
      defs: [['Mutant', `A program or string with ${kw('one small syntactic change')}.`], ['Strong kill', `The mutant’s ${kw('output differs')} from the original’s.`], ['Mutation score', `${kw('Killed / (total − equivalent)')}.`]],
      two: [['Distinguish TSC and PDC.', '<p>Every terminal vs every production; PDC ⊒ TSC.</p>'], ['Why can (5, 3) weakly but not strongly kill Δ1?', '<p>State differs (B ≠ A) but both return 3.</p>'], ['What is an equivalent mutant?', '<p>Identical behaviour on all inputs.</p>']],
      five: [['Compute the mutation score as tests are added.', '<p>0.6, 0.8, 0.8, 1.0.</p>'], ['Show that B < minVal is equivalent.', '<p>minVal = A at that point.</p>']],
      ten: [['Explain syntax-based testing: grammars, mutation operators, strong/weak killing and mutation score.', '<p>Full answer.</p>']],
      numerical: [['Productions in the grammar?', '<div class="calc"><span class="hl">6</span></div>'], ['Score with (5,3), (3,5)?', '<div class="calc"><span class="hl">4/5 = 0.8</span></div>'], ['Strings derivable at depth ≤ 4?', '<div class="calc"><span class="hl">6</span></div>']],
      marks: '<ul class="mb-0"><li>Grammars and coverage: 3.</li><li>Operators and killing: 4.</li><li>Equivalence and score: 3.</li></ul>',
      keywords: ['BNF', 'terminal', 'production', 'terminal symbol coverage', 'production coverage', 'derivation coverage', 'ground string', 'mutant', 'mutation operator', 'ABS', 'ROR', 'SVR', 'strong kill', 'weak kill', 'equivalent mutant', 'stillborn', 'mutation score']
    },
    K: [
      { t: 'num', q: 'Six mutants, one equivalent, four killed. Mutation score?', a: 0.8, tol: 0.001, why: '4 / (6 − 1).' },
      { t: 'num', q: 'The grammar expr ::= term | term + expr; term ::= num | ( expr ); num ::= 1 | 2 has how many productions?', a: 6, tol: 0, why: '2 + 2 + 2.' },
      { t: 'mcq', q: 'Replacing < with > is which operator?', o: ['ROR', 'AOR', 'SVR', 'BSR'], a: 0, why: 'Relational operator replacement.', no: [null, 'Arithmetic.', 'Variable.', 'Bomb.'] },
      { t: 'tf', q: 'True or false: a test that weakly kills a mutant must also strongly kill it.', a: false, why: 'Infection may not propagate.' },
      { t: 'tf', q: 'True or false: production coverage subsumes terminal symbol coverage.', a: true, why: 'Every terminal appears in some production.' },
      { t: 'fill', q: 'A mutant that no test can kill because it behaves like the original is ____.', a: ['equivalent'], why: 'Equivalent mutant.' },
      { t: 'match', q: 'Match the operator to its change.', o: [['ABS', 'x → abs(x)'], ['UOI', 'x → −x'], ['COR', '&& → ||'], ['BSR', 'statement → Bomb()']], why: 'Operators.' },
      { t: 'scn', q: 'min(A, B) mutant: minVal = B instead of A. Test (5, 3) gives 3 on both. Verdict?', o: ['Weakly killed, not strongly', 'Strongly killed', 'Equivalent', 'Stillborn'], a: 0, why: 'State differs, output same.', no: [null, 'Outputs equal.', '(3, 5) kills it.', 'It compiles.'] },
      { t: 'mcq', q: 'A mutant that does not compile is…', o: ['Stillborn', 'Equivalent', 'Weakly killed', 'Live'], a: 0, why: 'Invalid mutant.', no: [null, 'Compiles.', 'No.', 'No.'] },
      { t: 'order', q: 'Order the mutation-analysis steps.', o: ['Apply operators to create mutants', 'Discard stillborn mutants', 'Run tests and record kills', 'Compute score; add tests or prove equivalence'], why: 'Process.' }
    ],
    L: { scenario: 'Explain syntax-based and mutation testing.', model: '<p>“A <b>BNF grammar</b> has terminals, non-terminals and productions. <b>TSC</b> uses every terminal, <b>PDC</b> every production (1, 2 and (1+2) suffice for our 6 productions), and <b>DC</b> every string (infinite). <b>Mutating</b> a grammar yields invalid strings that test error handling. <b>Program mutation</b> applies operators (ABS, AOR, ROR, COR, SOR, LOR, ASR, UOI, UOD, SVR, BSR) to create one-change mutants. A test <b>strongly kills</b> a mutant if outputs differ (full RIPR), and <b>weakly kills</b> it if the state differs right after the change: (5, 3) weakly but not strongly kills minVal = B. <b>Equivalent</b> mutants (B &lt; minVal) are excluded. The <b>mutation score</b> = killed / non-equivalent, rising 0.6 → 0.8 → 1.0 as (3, 5) and (2, 0) are added.”</p>', checklist: ['BNF', 'TSC/PDC/DC', 'Invalid strings', 'Operators', 'Strong vs weak', 'RIPR link', 'Equivalent', 'Score'] },
    M: {
      myths: [['100 % coverage means a perfect suite.', 'Mutation score tells more.', ''], ['Every mutant can be killed.', 'Equivalent mutants exist.', ''], ['Weak kill = strong kill.', 'Propagation may fail.', ''], ['Derivation coverage is practical.', 'Usually infinite.', ''], ['Stillborn mutants count.', 'Discarded.', '']],
      sheet: { def: 'Generate or mutate from grammars and programs.', flow: 'grammar/program → operators → mutants → tests → score', points: ['TSC ⊑ PDC ⊑ DC.', 'Ground string vs mutant.', '11 operators.', 'Strong: output differs.', 'Weak: state differs.', 'Score = killed / non-eq.'], keywords: ['mutant', 'kill', 'equivalent', 'score'], formula: 'score = killed / (total − eq)' }
    }
  });
})();
