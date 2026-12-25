/* VisualCS content — criteria-based test design: test requirements and coverage criteria, the four structures (input domains, graphs, logic expressions, syntax), satisfaction and coverage level, infeasible requirements, generators vs recognisers, subsumption proved by enumeration on a jelly-bean example, and what makes a good criterion (sections A–M). Simulation: js/viz/coverage-criteria-subsumption.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('coverage-criteria-subsumption', {
    tagline: 'A <b>coverage criterion</b> is a rule that turns a model of the software into <b>test requirements</b>. A test set satisfies the criterion when every requirement is met, and its <b>coverage level</b> is the fraction met. Criterion C1 <b>subsumes</b> C2 if every test set that satisfies C1 is guaranteed to satisfy C2.',
    A: {
      what: '<p>Even tiny programs have effectively infinite inputs, so testers need a principled way to choose a few. A <b>test requirement</b> (TR) is a specific element of a software artifact that a test must satisfy or cover, such as a statement, a branch, a path or a functional requirement. A <b>coverage criterion</b> is a rule, or collection of rules, that imposes test requirements on a test set. Dozens of criteria exist, but all of them apply to just <b>four kinds of structure</b>:</p><ol><li><b>Input domains</b>, partitioned into blocks such as A ∈ {0, 1, &gt;1}.</li><li><b>Graphs</b>: control flow, data flow, call graphs, finite state machines, use-case activity graphs.</li><li><b>Logic expressions</b>, such as (not X or not Y) and A and B, taken from decisions, guards and conditions.</li><li><b>Syntactic structures</b>: grammars for inputs, or mutations of programs.</li></ol><p>Each structure can be extracted from source, specifications, designs, models or use cases. Given a set TR for criterion C, a test set T <b>satisfies</b> C if, for every requirement in TR, at least one test in T satisfies it. The <b>coverage level</b> is |TR met by T| / |TR|.</p><p>Some requirements are <b>infeasible</b>: no test can ever satisfy them, as with dead code or a path that needs contradictory conditions. Deciding infeasibility is formally undecidable for most criteria, so 100 % coverage is often impossible in practice. Criteria can be used in two ways:</p><ul><li>A <b>generator</b> produces test values that satisfy the criterion. This is hard and needs tools.</li><li>A <b>recogniser</b> measures whether existing tests satisfy it. Industry favours this, but it can mislead: what does 87 % coverage actually mean?</li></ul><p>Both problems are undecidable in general, but recognising is possible far more often than generating, which is why coverage-analysis tools are plentiful.</p><p><b>Subsumption</b> compares criteria. C1 subsumes C2 if and only if every test set that satisfies C1 also satisfies C2, for <i>every</i> test set. Branch coverage subsumes statement coverage. Tasting every jelly-bean <i>flavour</i> subsumes tasting every <i>colour</i>: there are six flavours in four colours, so covering the flavours necessarily covers the colours. The reverse fails, because tasting a yellow bean does not tell you whether it was Lemon or Apricot. That is also a controllability problem: you cannot choose which yellow you get.</p><p>Criteria-based design gives the most fault-finding power for the effort, comprehensive tests with minimal overlap, traceability from artifacts to tests (each test’s “why”), built-in regression support, a <b>stopping rule</b> (you know in advance how many tests are needed) and natural automation. A good criterion has test requirements that are easy to compute, test values that are efficient to generate, and tests that reveal as many faults as possible. Subsumption is only a rough proxy for fault-revealing power. Many organisations still practise “monkey testing”: unplanned clicking with no automation and no stopping rule.</p>',
      why: 'Without criteria, testing has no stopping rule and no way to say why each test exists; criteria make test design systematic, comparable and automatable.',
      problem: 'Choose a small test set that thoroughly exercises a structure and know when testing is done.',
      where: 'Coverage tools (statement, branch, MC/DC), safety standards (DO-178C), mutation testing, model-based testing.',
      happens: 'Model the software → criterion generates TR → design or measure tests → coverage level → add tests for unmet TR or argue infeasibility.',
      model: '<b>Jelly beans:</b> six flavours in four colours. “Taste one of every flavour” is a stronger criterion than “taste one of every colour”: any bag of beans that satisfies the first must satisfy the second, but not the other way round.',
      outcomes: ['Define test requirement, criterion, satisfaction and coverage level.', 'Name the four structures for criteria.', 'Explain infeasible requirements.', 'Contrast generators and recognisers.', 'Prove or disprove subsumption.', 'List the benefits of criteria-based design.']
    },
    B: {
      title: 'The jelly-bean audit',
      story: 'A team learning coverage used a jar of jelly beans. There were six flavours (Lemon, Pistachio, Cantaloupe, Pear, Tangerine, Apricot) in four colours: yellow (Lemon, Apricot), green (Pistachio), orange (Cantaloupe, Tangerine) and white (Pear). Test set T1, three Lemons, one Pistachio, two Cantaloupes, one Pear, one Tangerine and four Apricots, satisfied the flavour criterion, 6 of 6. Test set T2, one Lemon, two Pistachios, one Pear and three Tangerines, reached only 4 of 6 flavours (66.7 %), but all 4 of 4 colours. They then checked subsumption exhaustively. Of the 64 possible sets of flavours, only 1 covers every flavour, while 9 cover every colour, and every flavour-covering set was among the colour-covering ones. So flavour subsumes colour, and the reverse is false. They then applied the same idea to code: requirements from branches, measured by a recogniser, plus an argument for the one branch that was infeasible, a defensive check behind an earlier guard.',
      life: [['🍬', 'Jelly beans', 'Flavour vs colour.'], ['🗺️', 'Visiting every town', 'Node coverage.'], ['🛣️', 'Driving every road', 'Edge coverage subsumes it.'], ['📋', 'Checklist', 'Test requirements.'], ['🏁', 'Finish line', 'Stopping rule.']],
      tech: [['Coverage analysers', 'Recognisers', ''], ['Test generators', 'Search-based, symbolic', ''], ['MC/DC tools', 'Logic coverage', ''], ['Mutation frameworks', 'Syntax coverage', '']],
      map: [['Flavours', 'Fine-grained TR', ''], ['Colours', 'Coarse TR', ''], ['Bag of beans', 'Test set', ''], ['Flavour ⇒ colour', 'Subsumption', '']],
      reality: 'High coverage does not guarantee good tests: assertions matter, and a test that executes code without checking it covers but does not reveal.'
    },
    C: {
      intro: 'Satisfaction is universal; coverage is a ratio.',
      math: `<div class="formula">T satisfies C ⇔ ∀ tr ∈ TR, ∃ t ∈ T that satisfies tr &nbsp;·&nbsp; coverage level = |TR met| / |TR|</div>
        <div class="formula">C1 subsumes C2 ⇔ ∀ T: T satisfies C1 ⇒ T satisfies C2</div>
        <div class="formula">flavour sets covering every colour = (2² − 1) yellow × 1 green × (2² − 1) orange × 1 white = 9 of 2⁶ = 64</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Four structures for coverage', desc: 'Every criterion applies to one of these.',
        nodes: [['s', 10, 80, 180, 60, 'Software artifacts', 'code, specs, design', 'blue'], ['i', 260, 10, 200, 56, 'Input domains', 'partitions', 'purple'], ['g', 260, 80, 200, 56, 'Graphs', 'CFG, FSM, use cases', 'amber'], ['l', 260, 150, 200, 56, 'Logic expressions', 'decisions, guards', 'green'], ['y', 520, 80, 200, 56, 'Syntax', 'grammars, mutants', 'red'], ['t', 800, 80, 280, 60, 'Test requirements', 'criterion applied', 'blue']],
        edges: [['s', 'i', ''], ['s', 'g', ''], ['s', 'l', ''], ['g', 'y', ''], ['i', 't', ''], ['l', 't', ''], ['y', 't', '']]
      },
      legend: [['amber', 'Graph'], ['green', 'Logic'], ['red', 'Syntax']]
    },
    D: {
      intro: 'Map the four structures, score test sets against flavour and colour criteria, enumerate all 64 flavour sets to prove subsumption, mark an infeasible requirement, and compare generators with recognisers. The sliders pick how many flavours the test set includes and which flavour is left out.',
      whatif: 'Drop Pistachio from a full flavour set: what happens to flavour coverage, and to colour coverage?',
      reality: 'Safety standards tie coverage criteria to criticality levels: the more severe the failure, the stronger the required criterion.'
    },
    E: [
      ['Test requirements', 'Elements tests must cover.', 'Targets.', 'each branch', 'Artifact', 'TR set', 'Structures.'],
      ['Four structures', 'Input, graph, logic, syntax.', 'Models.', 'CFG, grammar', 'Model', 'Criteria', 'Satisfy.'],
      ['Satisfaction & level', 'All TR met; ratio.', 'Measure.', 'T2: 4/6 flavours', 'Tests', 'Coverage', 'Limits.'],
      ['Infeasible TR', 'Cannot be met.', 'Undecidable.', 'dead code', 'TR', '<100 %', 'Use.'],
      ['Generator vs recogniser', 'Make tests vs measure tests.', 'Two uses.', 'coverage tools', 'Criterion', 'Values / score', 'Compare.'],
      ['Subsumption', 'C1 ⇒ C2 for every T.', 'Rank criteria.', 'flavour ⇒ colour', 'Criteria', 'Hierarchy', 'Done.']
    ],
    F: [
      { term: 'Test requirement', alias: ['test requirement', 'tr', 'test requirements'], def: 'A specific element of a software artifact that a test case must satisfy or cover.', purpose: 'Concrete targets.', how: 'Generated by a criterion.', example: 'Branch (x > 0, true).', related: 'Coverage criterion', deep: '<p>Each statement or functional requirement may be a TR.</p>' },
      { term: 'Coverage criterion', alias: ['coverage criterion', 'coverage criteria', 'test criterion', 'criteria-based testing'], def: 'A rule or collection of rules that impose test requirements on a test set.', purpose: 'Systematic test design.', how: 'Apply to a structure.', example: 'Edge coverage on a CFG.', related: 'Four structures', deep: '<p>Sometimes called a coverage metric.</p>' },
      { term: 'Coverage level', alias: ['coverage level', 'coverage', 'satisfaction', 'satisfies'], def: 'The fraction of test requirements a test set satisfies; 1.0 means the criterion is satisfied.', purpose: 'Measure progress.', how: '|met| / |TR|.', example: '4 of 6 = 66.7 %.', related: 'Infeasible requirement', deep: '<p>Satisfaction needs every TR met.</p>' },
      { term: 'Infeasible requirement', alias: ['infeasible', 'infeasible test requirement', 'dead code', 'undecidable'], def: 'A test requirement that no test can satisfy.', purpose: 'Explain < 100 %.', how: 'Argue by analysis.', example: 'A branch guarded by a contradiction.', related: 'Coverage level', deep: '<p>Detecting infeasibility is undecidable in general.</p>' },
      { term: 'Generator and recogniser', alias: ['generator', 'recognizer', 'recogniser', 'coverage analysis'], def: 'Generator: creates values satisfying a criterion. Recogniser: decides whether given tests satisfy it.', purpose: 'Two ways to use criteria.', how: 'Test generation tools vs coverage tools.', example: 'A coverage report is a recogniser.', related: 'Coverage criterion', deep: '<p>Recognising is feasible far more often than generating.</p>' },
      { term: 'Subsumption', alias: ['subsumption', 'subsumes', 'criteria subsumption'], def: 'C1 subsumes C2 iff every test set satisfying C1 satisfies C2.', purpose: 'Compare criteria.', how: 'Prove for every T, or find a counterexample.', example: 'Branch subsumes statement.', related: 'Graph coverage', deep: '<p>Only a rough proxy for fault-finding power.</p>' },
      { term: 'Four structures', alias: ['input domain', 'input space partitioning', 'logic coverage', 'syntax-based testing', 'graph coverage'], def: 'Input domains, graphs, logic expressions and syntactic structures.', purpose: 'Unify criteria.', how: 'Extract from any artifact.', example: 'Guards → logic; code → graph.', related: 'Coverage criterion', deep: '<p>Not the same as model-based testing, which uses a behavioural model.</p>' }
    ],
    G: function () {
      const Q = VCS.qe, F = Q.FLAVOURS, cols = Q.colours();
      const T1 = ['Lemon', 'Lemon', 'Lemon', 'Pistachio', 'Cantaloupe', 'Cantaloupe', 'Pear', 'Tangerine', 'Apricot', 'Apricot', 'Apricot', 'Apricot'], T2 = ['Lemon', 'Pistachio', 'Pistachio', 'Pear', 'Tangerine', 'Tangerine', 'Tangerine'];
      const c1 = Q.coverage(T1, F), c2f = Q.coverage(T2, F), c2c = Q.coverage(T2, cols, f => Q.COLOUR[f]);
      let flav = 0, col = 0, implied = true, rev = true;
      for (let m = 0; m < 64; m++) { const S = F.filter((_, k) => m >> k & 1), a = Q.coverage(S, F).satisfied, b = Q.coverage(S, cols, f => Q.COLOUR[f]).satisfied; if (a) flav++; if (b) col++; if (a && !b) implied = false; if (b && !a) rev = false; }
      return {
        intro: 'Six flavours in four colours. T1 and T2 are bags of beans; then enumerate all 64 flavour sets.',
        steps: [
          ['T1 flavour', `<div class="calc">${c1.met.length}/6 → satisfied: ${c1.satisfied}</div>`],
          ['T2 flavour', `<div class="calc">${c2f.met.length}/6 = ${c2f.level}; missing ${c2f.missing.join(', ')}</div>`],
          ['T2 colour', `<div class="calc">${c2c.met.length}/4 = ${c2c.level}</div>`],
          ['Enumerate', `<div class="calc">of 64 sets: ${flav} cover all flavours, ${col} cover all colours</div>`],
          ['Subsumption', `<div class="calc">flavour ⇒ colour: ${implied} · colour ⇒ flavour: ${rev}</div>`]
        ],
        result: '<p>Flavour coverage subsumes colour coverage; the converse fails (e.g. T2).</p>',
        interpret: 'A counterexample disproves subsumption; a proof must hold for every test set.',
        tryit: ['A set with Apricot, Pistachio, Tangerine, Pear: colour coverage?', '<div class="calc">yellow, green, orange, white → <span class="hl">4/4</span>; flavour 4/6</div>'],
        verify: { t1: c1.satisfied, t2f: c2f.level, t2c: c2c.level, flav, col, implied, rev }
      };
    },
    H: {
      tables: [
        { title: 'Generator vs recogniser', head: ['Aspect', 'Generator', 'Recogniser'], rows: [['Does', 'Creates satisfying values', 'Measures given tests'], ['Difficulty', 'Very hard; undecidable', 'Easier; often decidable'], ['Who uses it', 'Research, test generation tools', 'Industry coverage tools']] },
        { title: 'Benefits of criteria', head: ['Benefit', 'Meaning'], rows: [['Bang for the buck', 'Fewer, stronger tests'], ['Traceability', 'Each test has a reason'], ['Regression', 'Built-in support'], ['Stopping rule', 'Know when done'], ['Automation', 'Tools can compute TR']] },
        { title: 'Example subsumption pairs', head: ['Stronger', 'Weaker'], rows: [['Branch (edge)', 'Statement (node)'], ['Flavour', 'Colour'], ['All-uses', 'All-defs'], ['Prime path', 'Edge']] }
      ],
      choose: { options: ['Generator', 'Recogniser', 'Neither'], questions: [['A tool reports 83 % branch coverage for your suite', [0, 3, 0], [0, 1, 0], 'Measures.'], ['A tool produces inputs that execute every branch', [3, 0, 0], [1, 0, 0], 'Creates.'], ['A tester clicks randomly with no plan', [0, 0, 3], [0, 0, 1], 'Monkey testing.']] }
    },
    I: {
      adv: [['Systematic', 'Clear targets.'], ['Comparable', 'Subsumption ranks criteria.'], ['Stopping rule', 'Know when to stop.'], ['Automatable', 'Tools compute TR and coverage.']],
      dis: [['Effort', 'Requires modelling skill.'], ['Infeasibility', 'Can’t reach 100 %.'], ['False comfort', 'Coverage ≠ assertions.']],
      lim: [['Undecidable problems', 'Generation and infeasibility.'], ['Subsumption is rough', 'Not fault-finding power.'], ['Model quality', 'Bad models → bad tests.']],
      apps: [['Unit-test coverage', ''], ['Safety certification', ''], ['Model-based testing', ''], ['Mutation analysis', '']]
    },
    J: {
      defs: [['Test requirement', `A specific element of an artifact that a ${kw('test must cover')}.`], ['Coverage criterion', `A rule that ${kw('imposes test requirements')} on a test set.`], ['Subsumption', `C1 subsumes C2 iff ${kw('every T satisfying C1 satisfies C2')}.`]],
      two: [['Name the four structures for coverage criteria.', '<p>Input domains, graphs, logic expressions, syntax.</p>'], ['What is an infeasible test requirement?', '<p>One no test can satisfy, e.g. dead code.</p>'], ['Distinguish generator and recogniser.', '<p>Create tests vs measure tests.</p>']],
      five: [['Compute T2’s flavour and colour coverage levels.', '<p>4/6 = 0.667; 4/4 = 1.</p>'], ['Show that flavour coverage subsumes colour coverage.', '<p>Every flavour set covers all colours; T2 is a counterexample to the converse.</p>']],
      ten: [['Discuss criteria-based test design: requirements, coverage, infeasibility, generators/recognisers and subsumption.', '<p>Full answer.</p>']],
      numerical: [['T2 flavour coverage?', '<div class="calc"><span class="hl">0.667</span></div>'], ['Flavour subsets covering all colours?', '<div class="calc"><span class="hl">9 of 64</span></div>'], ['Subsets covering all flavours?', '<div class="calc"><span class="hl">1</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 3.</li><li>Coverage and infeasibility: 3.</li><li>Subsumption with example: 4.</li></ul>',
      keywords: ['test requirement', 'coverage criterion', 'coverage level', 'satisfaction', 'infeasible', 'undecidable', 'generator', 'recogniser', 'subsumption', 'input domain', 'graph', 'logic expression', 'syntax', 'stopping rule', 'traceability']
    },
    K: [
      { t: 'num', q: 'A test set meets 4 of 6 test requirements. Coverage level (3 decimals)?', a: 0.667, tol: 0.001, why: '4 / 6.' },
      { t: 'num', q: 'Six flavours in four colours (2 yellow, 1 green, 2 orange, 1 white). How many of the 64 flavour subsets cover every colour?', a: 9, tol: 0, why: '3 × 1 × 3 × 1.' },
      { t: 'mcq', q: 'Which is NOT one of the four structures for coverage criteria?', o: ['Team structure', 'Graphs', 'Logic expressions', 'Syntax'], a: 0, why: 'Input domains, graphs, logic, syntax.', no: [null, 'Is one.', 'Is one.', 'Is one.'] },
      { t: 'tf', q: 'True or false: branch coverage subsumes statement coverage.', a: true, why: 'Covering every branch executes every statement.' },
      { t: 'tf', q: 'True or false: deciding whether a test requirement is infeasible is always decidable.', a: false, why: 'Undecidable in general.' },
      { t: 'fill', q: 'A procedure that decides whether given tests satisfy a criterion is a ____.', a: ['recogniser', 'recognizer'], why: 'Recogniser.' },
      { t: 'match', q: 'Match the structure to an example.', o: [['Input domain', 'A ∈ {0, 1, >1}'], ['Graph', 'Control-flow graph'], ['Logic expression', '(¬X ∨ ¬Y) ∧ A'], ['Syntax', 'BNF grammar']], why: 'Four structures.' },
      { t: 'scn', q: 'Your suite reaches 94 % branch coverage; the remaining branch is a defensive check that an earlier guard makes impossible. Best response?', o: ['Document it as infeasible', 'Delete the guard', 'Keep adding random tests', 'Report 100 %'], a: 0, why: 'Infeasible TR.', no: [null, 'Changes behaviour.', 'Futile.', 'Dishonest.'] },
      { t: 'mcq', q: 'C1 subsumes C2 means…', o: ['Every test set satisfying C1 also satisfies C2', 'C1 has fewer requirements', 'C1 finds more faults in every case', 'C2 satisfies C1'], a: 0, why: 'Definition.', no: [null, 'Not necessarily.', 'Not guaranteed.', 'Reversed.'] },
      { t: 'order', q: 'Order the steps of criteria-based test design.', o: ['Model the software', 'Apply a criterion to get TR', 'Design or measure tests', 'Compute coverage and close gaps'], why: 'Process.' }
    ],
    L: { scenario: 'Explain coverage criteria and subsumption.', model: '<p>“A <b>coverage criterion</b> imposes <b>test requirements</b> on a test set, using one of four structures: input domains, graphs, logic expressions or syntax. T <b>satisfies</b> C when every TR is met, and its <b>coverage level</b> is the fraction met (T2 meets 4/6 flavours = 0.667). Some TRs are <b>infeasible</b>, and deciding that is undecidable, so 100 % may be impossible. A <b>generator</b> creates satisfying tests, while a <b>recogniser</b> measures existing ones. <b>Subsumption</b>: C1 subsumes C2 iff every T satisfying C1 satisfies C2. Flavour subsumes colour (enumeration: 1 of 64 sets covers all flavours, 9 cover all colours, and the flavour set is among them), and T2 disproves the converse. Criteria give fewer, stronger, traceable tests and a stopping rule.”</p>', checklist: ['TR', 'Criterion', 'Four structures', 'Satisfaction/level', 'Infeasible', 'Generator/recogniser', 'Subsumption proof', 'Benefits'] },
    M: {
      myths: [['100 % coverage is always achievable.', 'Infeasible TR exist.', ''], ['Coverage means good tests.', 'Assertions matter.', ''], ['Subsumption = finds more faults.', 'Rough proxy only.', ''], ['Black-box vs white-box is the key split.', 'The structure and abstraction level are.', ''], ['Generating tests is as easy as measuring.', 'Generation is much harder.', '']],
      sheet: { def: 'Criteria impose test requirements on test sets.', flow: 'model → criterion → TR → tests → coverage', points: ['Four structures.', 'Satisfy = all TR.', 'Level = met / total.', 'Infeasible TR.', 'Generator vs recogniser.', 'C1 ⊒ C2 for every T.'], keywords: ['TR', 'criterion', 'coverage', 'subsumption'], formula: 'level = |met| / |TR|' }
    }
  });
})();
