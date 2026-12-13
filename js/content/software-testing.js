/* VisualCS content — software testing: verification vs validation, test levels (unit, component, system, acceptance), black-box design (equivalence partitions, boundary values), white-box coverage (statement, branch, cyclomatic complexity) and mutation testing on a real instrumented function (sections A–M). Simulation: js/viz/software-testing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const CODE = [
    'function fare(age, km, student) {',
    '  if (age < 0 || age > 120 || km <= 0) return "invalid";',
    '  let f = 40;',
    '  if (km > 5) f += (km - 5) * 6;',
    '  if (age < 12) f = f * 0.5;',
    '  else if (student) f = f * 0.75;',
    '  if (f > 150) f = 150;',
    '  return Math.round(f);',
    '}'
  ];
  const MUTANTS = [
    { id: 'M1', line: 4, desc: 'km > 5 → km > 6' }, { id: 'M2', line: 5, desc: 'age < 12 → age <= 12' }, { id: 'M3', line: 6, desc: '0.75 → 0.8' },
    { id: 'M4', line: 7, desc: 'f > 150 → f >= 150', equivalent: true }, { id: 'M5', line: 7, desc: 'cap removed' }, { id: 'M6', line: 4, desc: '× 6 → × 5' },
    { id: 'M7', line: 2, desc: 'km <= 0 → km < 0' }, { id: 'M8', line: 2, desc: 'age > 120 → age > 121' }
  ];
  /** Instrumented fare(): returns output, executed lines and branch outcomes ("4T", "4F", …). m = mutant id or null. */
  function run(age, km, student, m = null) {
    const lines = new Set([2]), br = new Set();
    const inv = age < 0 || (m === 'M8' ? age > 121 : age > 120) || (m === 'M7' ? km < 0 : km <= 0);
    br.add(inv ? '2T' : '2F'); if (inv) { lines.add('2b'); return { out: 'invalid', lines, br }; }
    lines.add(3); let f = 40;
    lines.add(4); const longer = m === 'M1' ? km > 6 : km > 5; br.add(longer ? '4T' : '4F'); if (longer) lines.add('4b'), f += (km - 5) * (m === 'M6' ? 5 : 6);
    lines.add(5); const child = m === 'M2' ? age <= 12 : age < 12; br.add(child ? '5T' : '5F');
    if (child) lines.add('5b'), f = f * 0.5; else { lines.add(6); br.add(student ? '6T' : '6F'); if (student) lines.add('6b'), f = f * (m === 'M3' ? 0.8 : 0.75); }
    lines.add(7); const cap = m === 'M5' ? false : m === 'M4' ? f >= 150 : f > 150; if (m !== 'M5') br.add(cap ? '7T' : '7F'); else br.add(f > 150 ? '7T' : '7F');
    if (cap) lines.add('7b'), f = 150;
    lines.add(8); return { out: Math.round(f), lines, br };
  }
  const ALL_LINES = [2, '2b', 3, 4, '4b', 5, '5b', 6, '6b', 7, '7b', 8], ALL_BR = ['2T', '2F', '4T', '4F', '5T', '5F', '6T', '6F', '7T', '7F'];
  /* Control-flow graph: nodes and edges; V(G) = E − N + 2 */
  const CFG = {
    nodes: [['D2', 'age<0 ∨ age>120 ∨ km≤0 ?'], ['R2', 'return invalid'], ['S3', 'f = 40'], ['D4', 'km > 5 ?'], ['S4', 'f += (km−5)·6'], ['D5', 'age < 12 ?'], ['S5', 'f ·= 0.5'], ['D6', 'student ?'], ['S6', 'f ·= 0.75'], ['D7', 'f > 150 ?'], ['S7', 'f = 150'], ['R8', 'return round(f)'], ['END', 'end']],
    edges: [['D2', 'R2', 'T'], ['D2', 'S3', 'F'], ['S3', 'D4'], ['D4', 'S4', 'T'], ['D4', 'D5', 'F'], ['S4', 'D5'], ['D5', 'S5', 'T'], ['D5', 'D6', 'F'], ['D6', 'S6', 'T'], ['D6', 'D7', 'F'], ['S5', 'D7'], ['S6', 'D7'], ['D7', 'S7', 'T'], ['D7', 'R8', 'F'], ['S7', 'R8'], ['R2', 'END'], ['R8', 'END']]
  };
  const vg = () => CFG.edges.length - CFG.nodes.length + 2;
  /* Black-box design */
  const PARTS = {
    age: [['invalid', '≤ −1'], ['child', '0–11'], ['adult', '12–120'], ['invalid', '≥ 121']],
    km: [['invalid', '≤ 0'], ['short', '1–5'], ['long', '> 5']]
  };
  const SUITES = {
    'Happy path': [[30, 3, false]],
    'Partitions': [[30, 3, false], [8, 10, false], [20, 10, true], [-1, 3, false], [30, 0, false]],
    'Boundaries': [[-1, 3, false], [0, 3, false], [11, 6, false], [12, 6, true], [120, 5, false], [121, 5, false], [30, 0, false], [30, 1, true], [30, 5, false], [30, 6, false], [30, 23, false], [30, 24, false], [11, 30, false]]
  };
  /** Run a suite: expected outputs from the (trusted) original, coverage, and which mutants are killed. */
  function evaluate(name) {
    const tests = SUITES[name], lines = new Set(), br = new Set();
    const rows = tests.map(([a, k, s]) => { const r = run(a, k, s); r.lines.forEach(x => lines.add(x)); r.br.forEach(x => br.add(x)); return { in: [a, k, s], out: r.out, lines: [...r.lines], br: [...r.br] }; });
    const killed = MUTANTS.map(m => ({ ...m, by: tests.findIndex(([a, k, s]) => run(a, k, s, m.id).out !== run(a, k, s).out) }));
    const nonEq = killed.filter(m => !m.equivalent);
    return { name, rows, stmt: lines.size / ALL_LINES.length, branch: br.size / ALL_BR.length, missed: ALL_BR.filter(b => !br.has(b)), killed, score: nonEq.filter(m => m.by >= 0).length / nonEq.length };
  }
  VCS.stest = { CODE, run, MUTANTS, ALL_LINES, ALL_BR, CFG, vg, PARTS, SUITES, evaluate };

  VCS.defineTopic('software-testing', {
    tagline: 'Testing shows the <b>presence</b> of bugs, never their absence — so design tests well. Partition inputs into <b>equivalence classes</b>, probe the <b>boundaries</b>, measure <b>statement and branch coverage</b> on the control-flow graph (cyclomatic complexity tells you how many paths), and check your tests with <b>mutation testing</b>. All on a real, instrumented fare function.',
    A: {
      what: 'Software testing executes a program with chosen inputs to demonstrate that it meets its requirements (validation testing) and to discover defects (defect testing). Verification asks “are we building the product right?” (against the specification); validation asks “are we building the right product?” (against the customer’s real needs). Static techniques (inspections, reviews) need no execution. Development testing has three levels: unit (single functions or classes, automated with setup–call–assert and mock objects), component (interfaces between units: parameter, shared memory, procedural, message passing) and system (the integrated whole, including emergent behaviour). Release testing is done by a separate team against requirements (black-box); user testing includes alpha, beta and acceptance testing (UAT), where the customer decides whether to accept the system. Test design techniques: black-box — equivalence partitioning (one test per class of inputs that behave alike) and boundary value analysis (values on and next to each edge); white-box — statement coverage, branch coverage and path coverage measured on the control-flow graph, whose cyclomatic complexity V(G) = E − N + 2 = decisions + 1 bounds the number of independent paths. Mutation testing judges a test suite by seeding small faults (mutants) and counting how many the tests detect. Test-driven development writes the test first, then the code to pass it, then refactors.',
      why: 'Defects found in the field cost far more than those found in development, and exhaustive testing is impossible (even this 3-input function has billions of input combinations). Systematic test design finds the most defects with the fewest tests.',
      problem: 'Choose a small set of tests that is most likely to reveal defects, and measure how good that set is.',
      where: 'Every codebase: unit tests in CI (JUnit, pytest, Jest), integration and end-to-end tests, release and acceptance testing, regulated systems requiring coverage (e.g. DO-178C demands MC/DC coverage in avionics).',
      happens: 'Requirements → partitions and boundaries → test cases with expected results → run → measure coverage on the CFG → add tests for missed branches → mutation score → release and acceptance testing.',
      model: '<b>Checking a bridge:</b> you cannot drive every possible vehicle over it, so you test typical loads from each class (cars, buses, trucks), loads exactly at the limit and just over it, inspect every beam (statement coverage) and every joint direction (branch coverage), and you validate your inspection method by secretly weakening a bolt to see if inspectors catch it (mutation testing).',
      outcomes: ['Distinguish verification and validation.', 'Describe unit, component, system, release and acceptance testing.', 'Design equivalence partitions and boundary values.', 'Draw a CFG and compute V(G).', 'Measure statement and branch coverage.', 'Compute a mutation score and explain equivalent mutants.']
    },
    B: {
      title: 'Testing the bus fare function',
      story: 'fare(age, km, student) returns 40 for up to 5 km plus 6 per extra km, halves it for children under 12, takes 25% off for students, and caps it at 150; bad inputs return “invalid”. One happy-path test (an adult, 3 km) executes only some of the lines and only half the branch outcomes. A partition-based suite (child, adult student, long trip, invalid age, zero distance) runs every statement except the fare cap and misses that branch. A boundary-value suite adds ages −1, 0, 11, 12, 120, 121 and distances 0, 1, 5, 6, plus 23/24 km around the cap — 100% branch coverage. Finally eight mutants (km ≥ 5 instead of > 5, × 5 instead of × 6, …) are injected: the happy path kills none, the boundary suite kills every non-equivalent one. Mutant M4 (≥ 150 instead of > 150) can never be killed — when f is exactly 150, capping it to 150 changes nothing: an equivalent mutant.',
      life: [['🌉', 'Load-testing a bridge', 'Partitions and limits.'], ['🧪', 'Lab controls in an experiment', 'Expected results.'], ['🔩', 'Secretly loosening a bolt', 'Mutation testing.'], ['🗺️', 'Walking every road on a map', 'Branch coverage.'], ['👨‍⚖️', 'The client signing off', 'Acceptance testing.']],
      tech: [['Unit test', 'One function/class', ''], ['Equivalence partition', 'Inputs that behave alike', ''], ['Boundary value', 'Edges of partitions', ''], ['Branch coverage', 'Every decision both ways', ''], ['Mutation score', 'Killed ÷ non-equivalent mutants', '']],
      map: [['Vehicle classes', 'Partitions', ''], ['Load limit', 'Boundary', ''], ['Every beam', 'Statement coverage', ''], ['Loosened bolt', 'Mutant', '']],
      reality: 'Real CI pipelines run thousands of unit tests per commit and report coverage; mutation tools (PIT for Java, Stryker for JS/C#, mutmut for Python) are used to find tests that execute code without really checking it.'
    },
    C: {
      intro: 'Design, measure, judge.',
      math: `<div class="formula">V(G) = E − N + 2 = decisions + 1 &nbsp;&nbsp; statement cov = executed ÷ total &nbsp;&nbsp; branch cov = outcomes taken ÷ (2 × decisions)</div>
        <div class="formula" style="font-size:1rem">mutation score = killed ÷ (all − equivalent) &nbsp;&nbsp; boundary values for a range [a, b]: a−1, a, b, b+1</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The V-model of testing levels', desc: 'Each development stage on the left has a matching test level on the right: requirements with acceptance testing, system design with system testing, detailed design with component testing and code with unit testing.',
        nodes: [['r', 10, 10, 190, 50, 'Requirements', 'customer needs', 'blue'], ['s', 110, 75, 190, 50, 'System design', 'architecture', 'blue'], ['d', 210, 140, 190, 50, 'Detailed design', 'modules', 'blue'], ['c', 450, 140, 190, 50, 'Code', 'units', 'purple'], ['u', 690, 140, 190, 50, 'Unit & component', 'developers', 'green'], ['y', 790, 75, 190, 50, 'System testing', 'release team', 'green'], ['a', 890, 10, 190, 50, 'Acceptance (UAT)', 'customer', 'amber']],
        edges: [['r', 's', ''], ['s', 'd', ''], ['d', 'c', ''], ['c', 'u', ''], ['u', 'y', ''], ['y', 'a', ''], ['r', 'a', 'validates'], ['d', 'u', 'verifies']]
      },
      legend: [['blue', 'Specify'], ['purple', 'Build'], ['green', 'Verify'], ['amber', 'Validate']]
    },
    D: {
      intro: 'See the fare function and its control-flow graph (with V(G)), the equivalence partitions and boundary values for age and distance, the boundary suite running test by test with executed lines highlighted, the coverage of three suites, and the mutation matrix — which seeded faults each suite catches.',
      whatif: 'Choose “Happy path”: coverage collapses and most mutants survive. Choose “Partitions”: almost everything runs, but the cap and the off-by-one mutants are missed. Choose “Boundaries”: everything is covered and every non-equivalent mutant dies.',
      reality: 'Each test really calls the instrumented function; mutants are real code variants; coverage is measured, not assumed.'
    },
    E: [
      ['Code and CFG', 'Decisions become graph branches.', 'What can be tested.', 'Control-flow graph', 'Code', 'V(G)', 'Design tests.'],
      ['Partitions and boundaries', 'Classes of inputs and their edges.', 'Black-box design.', 'EP, BVA', 'Specification', 'Test inputs', 'Run.'],
      ['Run the suite', 'Compare actual with expected.', 'Find defects.', 'Test oracle', 'Inputs', 'Pass/fail', 'Measure.'],
      ['Coverage', 'Statements and branches reached.', 'Gaps in tests.', 'White-box', 'Executions', 'Coverage %', 'Judge.'],
      ['Mutation testing', 'Seeded faults: killed or survived.', 'Test strength.', 'Mutation score', 'Mutants', 'Score', 'Release.'],
      ['Levels', 'Unit → component → system → acceptance.', 'Right test at the right level.', 'V-model', 'Builds', 'Accepted system', 'Deploy.']
    ],
    F: [
      { term: 'Verification and validation', alias: ['verification', 'validation', 'v&v', 'building the product right', 'building the right product'], def: 'Verification: does it meet the spec? Validation: does it meet the real need?', purpose: 'Confidence.', how: 'Testing (dynamic) and inspection (static).', example: 'Spec says 3 s; users needed 1 s.', related: 'Requirements', deep: '<p>Inspections find many defects in one session and work on incomplete systems.</p>' },
      { term: 'Unit testing', alias: ['unit test', 'unit testing', 'mock object', 'mock', 'setup call assert', 'junit'], def: 'Testing individual functions or classes in isolation.', purpose: 'Fast, precise defect location.', how: 'Setup, call, assert; mock dependencies.', example: 'fare(8, 10, false) = 70.', related: 'TDD', deep: '<p>Mocks simulate databases or services with the same interface.</p>' },
      { term: 'Equivalence partitioning', alias: ['equivalence partitioning', 'equivalence class', 'partition', 'black box testing', 'black-box'], def: 'Divide inputs into classes the program should treat alike; test one per class.', purpose: 'Few tests, wide reach.', how: 'Valid and invalid classes for each input.', example: 'Age: invalid, child, adult, invalid.', related: 'Boundary values', deep: '<p>Combine partitions of different inputs carefully.</p>' },
      { term: 'Boundary value analysis', alias: ['boundary value analysis', 'bva', 'boundary', 'edge case'], def: 'Test values on and just beside each partition boundary.', purpose: 'Off-by-one errors.', how: 'For [a, b]: a−1, a, b, b+1.', example: 'Ages 11 and 12.', related: 'Partitions', deep: '<p>Most real bugs cluster at boundaries.</p>' },
      { term: 'Coverage and cyclomatic complexity', alias: ['statement coverage', 'branch coverage', 'path coverage', 'cyclomatic complexity', 'v(g)', 'white box testing', 'white-box', 'control flow graph'], def: 'Fraction of statements or branch outcomes executed; V(G) = E − N + 2.', purpose: 'Find untested code.', how: 'Instrument and run.', example: 'V(G) = 6 for fare().', related: 'CFG', deep: '<p>100% branch coverage implies 100% statement coverage, not vice versa.</p>' },
      { term: 'Mutation testing', alias: ['mutation testing', 'mutant', 'mutation score', 'equivalent mutant'], def: 'Seed small faults and measure how many the tests detect.', purpose: 'Judge test strength.', how: 'Score = killed ÷ non-equivalent mutants.', example: 'km ≥ 5 killed by km = 5.', related: 'Fault injection', deep: '<p>Equivalent mutants behave identically and can never be killed.</p>' },
      { term: 'Acceptance testing (UAT)', alias: ['acceptance testing', 'user acceptance test', 'uat', 'alpha testing', 'beta testing', 'release testing', 'system testing'], def: 'Customers test the system to decide whether to accept it.', purpose: 'Validation and sign-off.', how: 'Real data and scenarios in their environment.', example: 'Authority accepts the ticket app.', related: 'Release testing', deep: '<p>Alpha with developers, beta by real users, acceptance for contracts.</p>' }
    ],
    G: function () {
      const T = VCS.stest, ev = Object.keys(T.SUITES).map(n => T.evaluate(n)), B = ev[2], pc = x => Math.round(x * 100) + '%';
      return {
        intro: 'fare(age, km, student) with 4 decisions after the input check.',
        steps: [
          ['Cyclomatic complexity', `<div class="calc">E = ${T.CFG.edges.length}, N = ${T.CFG.nodes.length} → V(G) = ${T.CFG.edges.length} − ${T.CFG.nodes.length} + 2 = ${T.vg()}  (5 decisions + 1)</div>`],
          ['Partitions', `<div class="calc">age: ${T.PARTS.age.map(p => `${p[0]} ${p[1]}`).join(' | ')}\nkm: ${T.PARTS.km.map(p => `${p[0]} ${p[1]}`).join(' | ')}</div>`],
          ['Boundary suite results', `<div class="calc">${B.rows.map(r => `fare(${r.in.join(', ')}) = ${r.out}`).join('\n')}</div>`],
          ['Coverage', `<div class="calc">${ev.map(e => `${e.name.padEnd(11)} statements ${pc(e.stmt)}, branches ${pc(e.branch)}${e.missed.length ? '  missed ' + e.missed.join(' ') : ''}`).join('\n')}</div>`],
          ['Mutation scores', `<div class="calc">${ev.map(e => `${e.name.padEnd(11)} killed ${e.killed.filter(m => m.by >= 0).map(m => m.id).join(' ') || '—'} → ${pc(e.score)}`).join('\n')}\nM4 is equivalent: f ≥ 150 vs f > 150 differ only when f = 150, and capping 150 to 150 changes nothing</div>`]
        ],
        result: `<p>The boundary suite (${B.rows.length} tests) reaches ${pc(B.stmt)} statement and ${pc(B.branch)} branch coverage and a ${pc(B.score)} mutation score; the happy path reaches ${pc(ev[0].branch)} branch coverage and ${pc(ev[0].score)}.</p>`,
        interpret: 'Coverage says which code ran; mutation testing says whether the tests would notice if it were wrong. The partition suite runs most statements yet misses the cap and every off-by-one mutant — boundaries matter.',
        tryit: ['Boundary values for valid ages 12–120?', '<div class="calc">11, 12, 120, 121</div>']
      };
    },
    H: {
      tables: [
        { title: 'Testing levels', head: ['Level', 'Who', 'Tests', 'Style'], rows: [['Unit', 'Developer', 'Functions, classes', 'White/black-box, automated'], ['Component (integration)', 'Developers', 'Interfaces between units', 'Interface errors, timing'], ['System', 'Dev/test team', 'Whole system, emergent behaviour', 'Scenarios, use cases'], ['Release', 'Separate team', 'Against requirements', 'Black-box, performance'], ['Acceptance (UAT)', 'Customer', 'Fitness for purpose', 'Real data and environment']] },
        { title: 'Coverage criteria', head: ['Criterion', 'Requires', 'Strength'], rows: [['Statement', 'Every statement runs once', 'Weakest'], ['Branch', 'Every decision true and false', 'Implies statement'], ['Condition / MC/DC', 'Each condition affects the outcome', 'Safety-critical'], ['Path', 'Every path', 'Infeasible with loops'], ['Mutation', 'Tests detect seeded faults', 'Measures test strength']] }
      ],
      choose: { options: ['Unit test with mock', 'System test', 'Acceptance test'], questions: [['Check fare() returns 70 for a child on 10 km', [3, 0, 0], [1, 0, 0], 'Unit level.'], ['Check purchase, payment and QR work together end to end', [0, 3, 1], [0, 1, 0], 'System.'], ['The transport authority decides whether to accept the app', [0, 1, 3], [0, 0, 1], 'UAT.']] }
    },
    I: {
      adv: [['Finds defects early', 'Cheaper fixes.'], ['Regression safety', 'Automated suites.'], ['Measurable', 'Coverage, mutation score.'], ['Documentation', 'Tests show intended use.']],
      dis: [['Cannot prove absence of bugs', 'Dijkstra.'], ['Cost', 'Writing and maintaining tests.'], ['False confidence', 'Coverage without assertions.']],
      lim: [['Exhaustive testing impossible', 'Input space huge.'], ['Oracle problem', 'Expected results needed.'], ['Equivalent mutants', 'Need manual judgement.']],
      apps: [['CI pipelines', ''], ['Safety certification', ''], ['Release gates', ''], ['TDD', '']]
    },
    J: {
      defs: [['Verification', `Are we building the product ${kw('right')}?`], ['Validation', `Are we building the ${kw('right product')}?`], ['Cyclomatic complexity', `${kw('E − N + 2')}: number of independent paths.`]],
      two: [['What is a mock object?', `<p>A stand-in with the ${kw('same interface')} as a real dependency.</p>`], ['Why test boundaries?', `<p>${kw('Off-by-one')} errors cluster there.</p>`], ['What is UAT?', `<p>${kw('Customer')} tests to decide ${kw('acceptance')}.</p>`]],
      five: [['Design equivalence partitions and boundary tests for a password field of 8–16 characters needing a digit.', '<p>Lengths 7, 8, 16, 17; with/without digit; empty.</p>'], ['Draw the CFG of a given function and compute V(G).', '<p>Count edges and nodes or decisions + 1.</p>']],
      ten: [['Explain development, release and user testing; design black-box and white-box tests for a given function and evaluate the suite with coverage and mutation testing.', '<p>Levels, EP/BVA, CFG coverage, mutation score.</p>']],
      numerical: [['A CFG has 12 edges and 10 nodes. V(G)?', '<div class="calc">12 − 10 + 2 = <span class="hl">4</span></div>'], ['10 mutants, 1 equivalent, 6 killed. Score?', '<div class="calc">6 ÷ 9 = <span class="hl">66.7%</span></div>']],
      marks: '<ul class="mb-0"><li>Levels: 3.</li><li>Test design: 4.</li><li>Coverage/mutation: 3.</li></ul>',
      keywords: ['verification', 'validation', 'unit', 'component', 'system', 'acceptance', 'equivalence partition', 'boundary value', 'coverage', 'cyclomatic', 'mutation']
    },
    K: [
      { t: 'mcq', q: '“Are we building the right product?” is…', o: ['Verification', 'Validation', 'Inspection', 'Debugging'], a: 1, why: 'Customer needs.', no: ['Spec conformance.', null, 'Static technique.', 'Fixing.'] },
      { t: 'num', q: 'A CFG has 17 edges and 13 nodes. V(G)?', a: 6, tol: 0, why: '17 − 13 + 2.' },
      { t: 'mcq', q: 'Boundary values for a valid range 18–60 are…', o: ['18, 60', '17, 18, 60, 61', '0, 100', '30, 45'], a: 1, why: 'On and beside each edge.', no: ['Incomplete.', null, 'No.', 'Partition values.'] },
      { t: 'tf', q: 'True or false: 100% statement coverage guarantees 100% branch coverage.', a: false, why: 'An if without else can be covered without its false branch.' },
      { t: 'num', q: '12 mutants, 2 equivalent, 8 killed. Mutation score (%)?', a: 80, tol: 0.1, why: '8 / 10.' },
      { t: 'fill', q: 'An object that imitates a real dependency in a unit test is a ____ object.', a: ['mock'], why: 'Mock.' },
      { t: 'scn', q: 'A mutant changes f > 150 to f >= 150 and no test can ever kill it. It is…', o: ['A missed test', 'An equivalent mutant', 'A syntax error', 'A flaky test'], a: 1, why: 'Same behaviour.', no: ['No test can.', null, 'No.', 'No.'] },
      { t: 'mcq', q: 'Testing done by the customer to decide whether to accept the system:', o: ['Unit', 'Component', 'Acceptance', 'Regression'], a: 2, why: 'UAT.', no: ['Developers.', 'Interfaces.', null, 'Re-running.'] },
      { t: 'order', q: 'Order the testing levels.', o: ['Unit', 'Component', 'System', 'Acceptance'], why: 'Bottom-up.' },
      { t: 'match', q: 'Match technique to type.', o: [['Equivalence partitioning', 'Black-box'], ['Branch coverage', 'White-box'], ['Code inspection', 'Static'], ['Mutation testing', 'Test-suite evaluation']], why: 'Categories.' },
      { t: 'tf', q: 'True or false: testing can show that a program has no defects.', a: false, why: 'Only their presence.' }
    ],
    L: { scenario: 'An interviewer asks how you would test a fare-calculation function properly.', model: '<p>“I’d derive <b>equivalence partitions</b> for each input (invalid, child, adult; invalid, short, long trips) and add <b>boundary values</b> — 11/12, 120/121, 0/1, 5/6 km and around the cap. I’d draw the <b>control-flow graph</b>: V(G) = 6 tells me how many independent paths to cover, and I’d measure <b>branch coverage</b> in CI. To check the tests actually assert the right things I’d run <b>mutation testing</b>, ignoring <b>equivalent mutants</b>. Unit tests with mocks first, then component, system and finally the customer’s <b>acceptance</b> tests.”</p>', checklist: ['Partitions', 'Boundaries', 'CFG / V(G)', 'Branch coverage', 'Mutation', 'Levels', 'UAT'] },
    M: {
      myths: [['Full coverage means no bugs.', 'Coverage shows code ran, not that it was checked.', ''], ['More tests are always better.', 'Well-designed tests beat many similar ones.', ''], ['Testing starts after coding.', 'Test design starts from requirements (V-model).', ''], ['Statement coverage = branch coverage.', 'Branch is stronger.', ''], ['Every surviving mutant means a missing test.', 'Some are equivalent.', '']],
      sheet: { def: 'Execute chosen inputs to demonstrate requirements and find defects.', flow: 'partitions → boundaries → run → coverage → mutation → levels → UAT', points: ['V&V: right / right product.', 'EP + BVA (a−1, a, b, b+1).', 'V(G) = E − N + 2.', 'Branch ⊃ statement coverage.', 'Mutation score excludes equivalents.'], keywords: ['unit', 'partition', 'boundary', 'coverage', 'mutation'], formula: 'V(G) = E − N + 2' }
    }
  });
})();
