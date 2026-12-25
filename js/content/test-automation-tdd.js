/* VisualCS content — model-driven test design and automation: the four test activities (design, automation, execution, evaluation), raising the abstraction level, testability through observability and controllability, the anatomy of a test case (prefix, test values, postfix, expected results, oracle), unit-test fixtures, exception tests, data-driven and theory tests, test-driven development, acceptance tests from user stories and continuous integration (sections A–M). Simulation: js/viz/test-automation-tdd.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('test-automation-tdd', {
    tagline: 'Good testing splits into four jobs: <b>design</b> test values, <b>automate</b> them into scripts, <b>execute</b> them and <b>evaluate</b> the results. Automation turns each test case (prefix, values, postfix, expected result) into code with an <b>oracle</b>. Test-driven development then writes the failing test first and lets the test harness define what “correct” means.',
    A: {
      what: '<p><b>Model-driven test design</b> (MDTD) raises the tester’s level of abstraction. A software artifact (code, design, requirements) is turned into a <b>model or structure</b>, such as an input domain, a graph, a logic expression or a grammar. A <b>criterion</b> on that structure generates <b>test requirements</b>, which are refined into test specifications. Only then do testers drop back to the implementation level to choose <b>input values</b>, write <b>test cases</b> and <b>scripts</b>, run them and get <b>pass/fail results</b>. That split separates four test activities that need different skills:</p><ol><li><b>Test design</b>: <i>criteria-based</i> (discrete maths, programming, testing) or <i>human-based</i> (domain knowledge, user interfaces, special cases).</li><li><b>Test automation</b>: embed values into executable scripts (programming).</li><li><b>Test execution</b>: run tests and record results (careful bookkeeping; trivial when automated).</li><li><b>Test evaluation</b>: judge results and report them (domain and psychology).</li></ol><p>Using the same people for all four wastes talent. A mature team has one test designer supporting several automators, executors and evaluators. Around them sit test management, test maintenance and documentation, where every test records <i>why</i> it exists.</p><p><b>Test automation</b> uses software to set up preconditions, run tests, compare actual outcomes with predicted ones, and report. It reduces cost, human error and variation in quality, and makes regression testing cheap. <b>Testability</b> rests on two properties. <b>Controllability</b> is how easy it is to provide inputs (values, operations, behaviours). <b>Observability</b> is how easy it is to see outputs and state. Embedded devices, databases and remote files have low observability; data abstraction lowers both. A <b>test case</b> has five parts:</p><ul><li><b>Prefix values</b> put the software into the right state.</li><li><b>Test case values</b> are the inputs under test.</li><li><b>Postfix values</b> come afterwards: verification values to see the result, and exit values to stop.</li><li><b>Expected results</b> are what correct software produces.</li><li>A <b>test oracle</b> compares actual with expected results.</li></ul><p>In a unit-testing framework the shared state is a <b>fixture</b>: setUp (@Before) supplies the prefix and tearDown (@After) the postfix. Assertions are the oracle. Expected-exception tests check error paths. For a min(list) method, seven tests suffice: five exceptional (null list, a null element among others, a single null element, mutually incomparable types, an empty list) and two happy paths (one element, two elements). <b>Data-driven tests</b> run one test method over a table of parameters, such as (1, 1 → 2) and (2, 3 → 5). <b>Theories</b> follow an assume–act–assert contract over data points. For example, “removing then adding an element leaves a set unchanged” runs only on the combinations where the assumptions hold: 4 of the 9 here.</p><p><b>Agile methods</b> accept that requirements change. Correctness becomes <i>existential</i>: the software is correct relative to a specific set of tests, rather than universally. That makes the <b>test harness</b> the guardian. Tests must be automated, each must include an oracle, and all must run quickly on every change. A <b>continuous integration</b> server rebuilds and re-runs everything on each check-in and decides whether the modified system is still correct. In <b>test-driven development</b> (TDD) you write a failing test, write just enough code to pass, refactor, and repeat. A <b>user story</b> becomes a failing <b>acceptance test</b>, and TDD tests are added until it passes. Legacy systems get TDD incrementally, with tests added for each change. TDD is not test automation (automation is its prerequisite), and agile tests tend to cover happy paths only. Confused, creative and malicious user paths still need human-based design or criteria.</p>',
      why: 'Unautomated, undesigned tests are slow, inconsistent and incomplete; separating design from automation and running everything continuously makes testing both cheaper and stronger.',
      problem: 'Turn test ideas into fast, repeatable, self-checking scripts and keep them running as the code evolves.',
      where: 'Unit-test frameworks, CI pipelines, agile teams, regression suites, legacy modernisation.',
      happens: 'Artifact → model → test requirements → values → automated test cases (prefix, values, postfix, oracle) → CI runs on every change → evaluate.',
      model: '<b>A restaurant kitchen:</b> the head chef designs the recipe (test design), line cooks write it into station cards (automation), junior staff cook from the cards (execution) and the taster judges each plate (evaluation). Mise en place before service is the prefix; cleaning down after is the postfix; the taster’s reference dish is the oracle.',
      outcomes: ['Name the four test activities and their skills.', 'Explain MDTD’s abstraction levels.', 'Define controllability and observability.', 'List the parts of a test case.', 'Write fixtures, exception, data-driven and theory tests.', 'Describe TDD, acceptance tests and CI.']
    },
    B: {
      title: 'Seven tests for min',
      story: 'A team needed tests for min(list), which returns the smallest element and throws on bad input. The test designer modelled the input domain: a null list, null elements, incomparable elements, an empty list, and normal lists. That produced seven test requirements. The automator wrote a fixture with setUp creating an empty list (prefix) and tearDown releasing it (postfix). Five tests expected exceptions: a null list, a null element among others, a lone null element, a mix of strings and an integer (ClassCastException), and an empty list (IllegalArgumentException). Two happy-path tests asserted that [cat] gives cat and [dog, cat] gives cat. For a calculator they used one data-driven test over the rows (1, 1, 2) and (2, 3, 5). For a set class they wrote a theory that removing and re-adding an element leaves the set unchanged. Run over 3 sets × 3 animals = 9 combinations, it executed only the 4 where the set contained the animal. Every check-in now triggers the CI server to run all tests in seconds. When a new user story arrived, “show today’s applicants”, they wrote its acceptance test first, watched it fail, and added TDD tests and code until it passed.',
      life: [['👨‍🍳', 'Kitchen brigade', 'Four activities.'], ['🧪', 'Lab protocol', 'Prefix, values, postfix.'], ['🎛️', 'Remote control', 'Controllability.'], ['🪟', 'Window into an engine', 'Observability.'], ['🚦', 'Build light', 'CI verdict.']],
      tech: [['Unit-test frameworks', 'Fixtures, assertions', ''], ['Parameterised runners', 'Data-driven tests', ''], ['CI servers', 'Run on every change', ''], ['BDD tools', 'Stories → acceptance tests', '']],
      map: [['Recipe design', 'Test design', ''], ['Station cards', 'Automation', ''], ['Cooking', 'Execution', ''], ['Taster', 'Oracle / evaluation', '']],
      reality: 'Test code needs the same care as product code: flaky or slow tests erode trust in the CI verdict.'
    },
    C: {
      intro: 'Structure each test; count what runs.',
      math: `<div class="formula">test case = prefix + test values + postfix (verify + exit) + expected results; oracle: actual ≟ expected</div>
        <div class="formula">theory runs = |{(set, x) ∈ sets × points : assumptions hold}| → 4 of 3 × 3 = 9</div>
        <div class="formula">TDD loop: red (failing test) → green (minimal code) → refactor → repeat</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Model-driven test design', desc: 'Design abstraction above, implementation below.',
        nodes: [['a', 10, 20, 180, 56, 'Software artifact', 'code, design, specs', 'blue'], ['m', 230, 20, 180, 56, 'Model / structure', 'graph, logic, grammar', 'purple'], ['r', 450, 20, 180, 56, 'Test requirements', 'from a criterion', 'amber'], ['v', 670, 150, 180, 56, 'Input values', 'refined specs', 'green'], ['s', 450, 150, 180, 56, 'Test scripts', 'automated cases', 'blue'], ['p', 230, 150, 180, 56, 'Pass / fail', 'evaluated results', 'red']],
        edges: [['a', 'm', 'analyse'], ['m', 'r', 'criterion'], ['r', 'v', 'refine'], ['v', 's', 'automate'], ['s', 'p', 'execute']]
      },
      legend: [['purple', 'Design level'], ['green', 'Implementation level'], ['red', 'Evaluate']]
    },
    D: {
      intro: 'Assign the four test activities, assemble a test case from prefix to oracle, run a fixture-based suite, expand a data-driven table and a theory over its data points, and step through TDD with continuous integration. The sliders set the number of data points per theory parameter and the number of TDD cycles.',
      whatif: 'With 4 animals and 4 sets, how many theory combinations are there? How many run depends on the assumptions.',
      reality: 'Property-based testing tools generate data points automatically and shrink failing cases.'
    },
    E: [
      ['Four activities', 'Design, automate, execute, evaluate.', 'Right people.', 'one designer, many executors', 'Team', 'Roles', 'Abstraction.'],
      ['MDTD', 'Model → requirements → values.', 'Raise abstraction.', 'graph criteria', 'Artifact', 'Test specs', 'Testability.'],
      ['Testability', 'Controllability, observability.', 'Can we test it?', 'embedded = low', 'Software', 'Test case', 'Anatomy.'],
      ['Test case anatomy', 'Prefix, values, postfix, oracle.', 'Structure.', 'setUp/tearDown', 'Fixture', 'Script', 'Variants.'],
      ['Data-driven & theories', 'Tables; assume–act–assert.', 'Less code.', '4 of 9 run', 'Data points', 'Many runs', 'Agile.'],
      ['TDD & CI', 'Red → green → refactor; run all on change.', 'Guardian harness.', 'acceptance test first', 'Story', 'Verified build', 'Done.']
    ],
    F: [
      { term: 'Model-driven test design', alias: ['mdtd', 'model-driven test design', 'test design', 'abstraction level'], def: 'Designing tests on an abstract model, then mapping to concrete values and scripts.', purpose: 'Let one designer do the maths.', how: 'Artifact → model → requirements → values.', example: 'Edge-pair requirements from a CFG.', related: 'Coverage criteria', deep: '<p>Separates design from automation, execution and evaluation.</p>' },
      { term: 'Test activities', alias: ['test automation', 'test execution', 'test evaluation', 'criteria-based design', 'human-based design'], def: 'Design (criteria or human), automation, execution, evaluation.', purpose: 'Match skills to tasks.', how: 'Separate roles.', example: 'Interns execute; designers design.', related: 'MDTD', deep: '<p>Also management, maintenance and documentation.</p>' },
      { term: 'Controllability and observability', alias: ['controllability', 'observability', 'testability'], def: 'How easily inputs can be supplied and outputs or state observed.', purpose: 'Assess testability.', how: 'Hooks, interfaces, logging.', example: 'A database has low observability.', related: 'Test case', deep: '<p>Data abstraction reduces both.</p>' },
      { term: 'Test case', alias: ['test case', 'prefix values', 'postfix values', 'expected results', 'test oracle', 'oracle', 'verification values', 'exit values'], def: 'Prefix, test values, postfix (verification, exit) and expected results, judged by an oracle.', purpose: 'A complete, repeatable check.', how: 'Script it.', example: 'setUp → call → assert → tearDown.', related: 'Fixture', deep: '<p>A test set is a set of test cases; a script is an executable test case.</p>' },
      { term: 'Fixture', alias: ['test fixture', 'setup', 'teardown', '@before', '@after', 'assertion', 'expected exception'], def: 'Shared state for tests, created before and reset after each one.', purpose: 'Reuse prefix and postfix.', how: 'setUp / tearDown methods.', example: 'A fresh empty list per test.', related: 'Test case', deep: '<p>Exception tests declare the expected exception class.</p>' },
      { term: 'Data-driven and theory tests', alias: ['data-driven test', 'parameterized test', 'parameterised test', 'theory', 'datapoints', 'assume act assert'], def: 'One test over a table of inputs, or a property over all valid data-point combinations.', purpose: 'Avoid test-code bloat.', how: 'Parameters; assumptions filter combos.', example: '4 of 9 combinations run.', related: 'Property-based testing', deep: '<p>Assumptions act as preconditions, assertions as postconditions.</p>' },
      { term: 'Test-driven development', alias: ['tdd', 'test-driven development', 'continuous integration', 'ci', 'acceptance test', 'user story', 'refactoring', 'test harness'], def: 'Write a failing test, make it pass, refactor; a CI server reruns all tests on every change.', purpose: 'Tests guard evolving code.', how: 'Red → green → refactor.', example: 'Story → failing acceptance test.', related: 'Test case', deep: '<p>TDD tests favour happy paths; add criteria-based tests.</p>' }
    ],
    G: function () {
      const animals = ['ant', 'bat', 'cat'], sets = [['ant', 'bat'], ['bat', 'cat', 'dog', 'elk'], ['Snap', 'Crackle', 'Pop']];
      let runs = 0; sets.forEach(s => animals.forEach(a => { if (s.includes(a)) runs++; }));
      const table = [[1, 1, 2], [2, 3, 5]], passed = table.filter(([a, b, c]) => a + b === c).length;
      const minTests = [['null list', 'NullPointerException'], ['null element among others', 'NullPointerException'], ['single null element', 'NullPointerException'], ['incomparable types', 'ClassCastException'], ['empty list', 'IllegalArgumentException'], ['[cat]', 'cat'], ['[dog, cat]', 'cat']];
      return {
        intro: 'Automate min(list), a data-driven add test and a set theory.',
        steps: [
          ['Fixture', '<div class="calc">setUp: list = new list (prefix) · tearDown: list = null (postfix)</div>'],
          ['min tests', `<div class="calc">${minTests.map(t => `${t[0]} → ${t[1]}`).join('<br>')}</div>`],
          ['Count', `<div class="calc">${minTests.filter(t => /Exception/.test(t[1])).length} exception tests + ${minTests.filter(t => !/Exception/.test(t[1])).length} happy paths = ${minTests.length}</div>`],
          ['Data-driven', `<div class="calc">rows (1,1→2), (2,3→5): ${passed}/${table.length} pass</div>`],
          ['Theory', `<div class="calc">3 sets × 3 animals = 9 combinations; assumptions hold for ${runs}</div>`]
        ],
        result: `<p>Seven min tests, two data-driven rows, and a theory that runs ${runs} of 9 combinations.</p>`,
        interpret: 'Structure (fixtures, tables, theories) keeps test code small while multiplying what is checked.',
        tryit: ['Add a fourth animal “dog”. How many theory runs?', '<div class="calc">set 2 contains dog → <span class="hl">5</span></div>'],
        verify: { min: minTests.length, exc: minTests.filter(t => /Exception/.test(t[1])).length, rows: passed, combos: sets.length * animals.length, runs }
      };
    },
    H: {
      tables: [
        { title: 'Four test activities', head: ['Activity', 'Needs', 'Who'], rows: [['Criteria-based design', 'Discrete maths, programming, testing', 'Test designer'], ['Human-based design', 'Domain, UI, testing', 'Domain expert'], ['Automation', 'Programming', 'Automator'], ['Execution', 'Care and bookkeeping', 'Anyone (or CI)'], ['Evaluation', 'Domain, psychology', 'Evaluator']] },
        { title: 'Test case parts', head: ['Part', 'Purpose'], rows: [['Prefix values', 'Reach the right state'], ['Test case values', 'Inputs under test'], ['Verification values', 'See the results'], ['Exit values', 'Terminate'], ['Expected results', 'What correct looks like'], ['Oracle', 'Decide pass/fail']] },
        { title: 'Traditional vs agile correctness', head: ['Aspect', 'Traditional', 'Agile'], rows: [['Correctness', 'Universal (all inputs)', 'Existential (the tests)'], ['Requirements', 'Up-front documents', 'User stories + tests'], ['Change', 'Anticipate', 'Embrace and refactor']] }
      ],
      choose: { options: ['Prefix', 'Oracle', 'Postfix'], questions: [['Log in and open the cart before testing checkout', [3, 0, 0], [1, 0, 0], 'Reach state.'], ['assertEquals(expected, actual)', [0, 3, 0], [0, 1, 0], 'Judge.'], ['Read back the saved record, then log out', [0, 0, 3], [0, 0, 1], 'Verify and exit.']] }
    },
    I: {
      adv: [['Cheap regression', 'Rerun everything.'], ['Consistency', 'No human variance.'], ['Fast feedback', 'CI on each change.'], ['Clear roles', 'Skills used well.']],
      dis: [['Upfront effort', 'Writing scripts.'], ['Maintenance', 'Tests evolve with code.'], ['Flakiness', 'Erodes trust.']],
      lim: [['Oracle problem', 'Expected output unknown.'], ['Low observability', 'Embedded, remote.'], ['Happy-path bias', 'TDD misses edge users.']],
      apps: [['Unit testing', ''], ['CI/CD', ''], ['Agile teams', ''], ['Legacy refactoring', '']]
    },
    J: {
      defs: [['Controllability', `How easy it is to ${kw('provide inputs')} to the software.`], ['Observability', `How easy it is to ${kw('observe outputs and state')}.`], ['Test oracle', `Decides ${kw('pass or fail')} by comparing actual with expected.`]],
      two: [['List the four test activities.', '<p>Design, automation, execution, evaluation.</p>'], ['What are prefix and postfix values?', '<p>Inputs before (to reach state) and after (verify, exit).</p>'], ['Why is TDD not the same as test automation?', '<p>Automation is a prerequisite; TDD is a design practice.</p>']],
      five: [['Design seven unit tests for min(list).', '<p>Five exceptional, two happy paths.</p>'], ['Explain how a theory with data points decides which combinations run.', '<p>Assumptions filter: 4 of 9.</p>']],
      ten: [['Discuss model-driven test design, test automation and TDD with continuous integration.', '<p>Full answer.</p>']],
      numerical: [['3 sets × 3 animals?', '<div class="calc"><span class="hl">9 combinations</span></div>'], ['Combinations where the set contains the animal?', '<div class="calc"><span class="hl">4</span></div>'], ['Exception tests for min?', '<div class="calc"><span class="hl">5</span></div>']],
      marks: '<ul class="mb-0"><li>Activities and MDTD: 3.</li><li>Test case and automation: 4.</li><li>TDD and CI: 3.</li></ul>',
      keywords: ['model-driven test design', 'test design', 'test automation', 'test execution', 'test evaluation', 'controllability', 'observability', 'testability', 'prefix', 'postfix', 'oracle', 'fixture', 'data-driven', 'theory', 'TDD', 'acceptance test', 'user story', 'continuous integration']
    },
    K: [
      { t: 'num', q: 'A theory has 3 sets and 3 animals as data points. How many combinations exist?', a: 9, tol: 0, why: '3 × 3.' },
      { t: 'num', q: 'How many of the seven min(list) tests expect an exception?', a: 5, tol: 0, why: 'Five exceptional, two happy paths.' },
      { t: 'mcq', q: 'Inputs that put the software into the right state before the test values are…', o: ['Prefix values', 'Postfix values', 'Expected results', 'Exit values'], a: 0, why: 'Prefix.', no: [null, 'After.', 'Oracle side.', 'Terminate.'] },
      { t: 'tf', q: 'True or false: TDD and test automation are the same thing.', a: false, why: 'Automation is a prerequisite of TDD.' },
      { t: 'tf', q: 'True or false: software controlling hardware devices tends to have low observability.', a: true, why: 'Outputs are hard to see.' },
      { t: 'fill', q: 'The component that decides whether a test passed or failed is the test ____.', a: ['oracle'], why: 'Oracle.' },
      { t: 'match', q: 'Match the activity to its key skill.', o: [['Criteria-based design', 'Discrete maths'], ['Automation', 'Programming'], ['Execution', 'Bookkeeping'], ['Evaluation', 'Domain knowledge']], why: 'Activities.' },
      { t: 'scn', q: 'Every check-in should rebuild the system and rerun all tests. You need…', o: ['A continuous integration server', 'More manual testers', 'A longer release cycle', 'Fewer tests'], a: 0, why: 'CI.', no: [null, 'Slow.', 'Opposite.', 'No.'] },
      { t: 'mcq', q: 'In agile methods, correctness is defined relative to…', o: ['A specific set of tests', 'All possible inputs', 'The design document', 'The compiler'], a: 0, why: 'Existential correctness.', no: [null, 'Traditional.', 'No.', 'No.'] },
      { t: 'order', q: 'Order the TDD cycle.', o: ['Write a failing test', 'Write minimal code to pass', 'Refactor', 'Repeat with the next test'], why: 'Red, green, refactor.' }
    ],
    L: { scenario: 'Explain test automation and TDD.', model: '<p>“<b>Model-driven test design</b> raises abstraction: artifact → model → criterion → test requirements → values. That splits testing into <b>design</b>, <b>automation</b>, <b>execution</b> and <b>evaluation</b>, each needing different people. <b>Testability</b> depends on <b>controllability</b> and <b>observability</b>. A <b>test case</b> holds prefix values, test values, postfix values and expected results, and an <b>oracle</b> judges it. Frameworks put shared prefix and postfix into a <b>fixture</b> (setUp/tearDown), as in the seven min(list) tests. <b>Data-driven</b> tests and <b>theories</b> multiply checks: a theory runs on 4 of 9 combinations. In <b>TDD</b>, a user story becomes a failing acceptance test, and you go red → green → refactor while a <b>CI</b> server reruns everything on each change. Agile tests favour happy paths, so add criteria-based ones.”</p>', checklist: ['MDTD', 'Four activities', 'Testability', 'Test case parts', 'Fixture', 'Data-driven/theory', 'TDD', 'CI'] },
    M: {
      myths: [['Automation means TDD.', 'Prerequisite only.', ''], ['Anyone can design tests.', 'Criteria design needs maths.', ''], ['Passing CI means bug-free.', 'Correct w.r.t. the tests.', ''], ['Agile tests are enough.', 'Mostly happy paths.', ''], ['Execution is the hard part.', 'Design and evaluation are.', '']],
      sheet: { def: 'Design, automate, execute, evaluate.', flow: 'artifact → model → TR → values → scripts → CI', points: ['Controllability + observability.', 'Prefix, values, postfix, oracle.', 'Fixtures: setUp/tearDown.', 'Data-driven tables.', 'Theories: assume–act–assert.', 'TDD: red → green → refactor.'], keywords: ['MDTD', 'oracle', 'fixture', 'TDD'], formula: 'test = prefix + values + postfix + expected' }
    }
  });
})();
