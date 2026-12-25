/* VisualCS content — why we test software: faults, errors and failures on a faulty zero counter, the RIPR model (reachability, infection, propagation, revealability), verification vs validation, test process maturity levels 0–4, the size of input spaces, testing levels, and the rising cost of finding faults late (sections A–M). Simulation: js/viz/testing-foundations-ripr.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('testing-foundations-ripr', {
    tagline: 'A <b>fault</b> is a static defect in the code, an <b>error</b> is the wrong internal state it causes, and a <b>failure</b> is the wrong behaviour someone sees. A test only reveals a fault if it <b>reaches</b> the fault, <b>infects</b> the state, <b>propagates</b> the infection to the output, and the check <b>reveals</b> it (RIPR).',
    A: {
      what: '<p>Software now runs aircraft, power grids, banks and phones. Failures such as the Ariane 5 explosion (a 64-bit to 16-bit conversion), the Mars Polar Lander (a units mismatch), Therac-25 radiation overdoses and the 2003 Northeast blackout (a failed alarm system) show what is at stake. Testing evaluates software by <b>observing its execution</b>. Testing can show the presence of failures, <b>not their absence</b>. Three terms need to be kept apart:</p><ul><li>A <b>fault</b> is a static defect in the software. It is a design mistake: software does not wear out.</li><li>An <b>error</b> is an incorrect internal state that is the manifestation of a fault.</li><li>A <b>failure</b> is external behaviour that is incorrect with respect to the requirements.</li></ul><p><b>Debugging</b> is finding the fault once a failure has been seen. The informal word “bug” blurs all three.</p><p>Take a method that counts zeros in an array but starts its loop at index 1 instead of 0. The fault is <code>i = 1</code>. On input [2, 7, 0] the state is wrong (i starts at 1), but the answer is still 1: an error with no failure. On [0, 2, 7] the error propagates to <code>count</code>, which returns 0 instead of 1: a failure. The <b>RIPR model</b> names the four conditions needed for a failure to be observed:</p><ol><li><b>Reachability:</b> the test executes the faulty location.</li><li><b>Infection:</b> the program state becomes incorrect.</li><li><b>Propagation:</b> the incorrect state reaches an output or the final state.</li><li><b>Revealability:</b> the test oracle actually looks at the incorrect part of that output.</li></ol><p><b>Verification</b> asks whether each phase’s products meet the previous phase’s requirements (“built right”). <b>Validation</b> asks, at the end, whether the software meets its intended use (“the right thing”). <b>IV&amp;V</b> is independent verification and validation.</p><p>Organisations think about testing at different <b>maturity levels</b>:</p><ul><li><b>Level 0:</b> testing is the same as debugging.</li><li><b>Level 1:</b> testing shows the software works, which is impossible to prove, so there is no stopping rule.</li><li><b>Level 2:</b> testing shows the software fails, which makes testers and developers adversaries.</li><li><b>Level 3:</b> testing reduces the risk of using the software, and testers and developers cooperate.</li><li><b>Level 4:</b> testing is a mental discipline that raises quality, and test engineers become technical leaders.</li></ul><p>Exhaustive testing is impossible. A method taking three 32-bit integers has 2<sup>96</sup> ≈ 7.9 × 10<sup>28</sup> inputs, so testers need <b>coverage criteria</b> to choose a few powerful tests and to know when to stop.</p><p>Tests also come at different <b>levels</b>: unit (method), module (class or file), integration (interfaces), system (whole product) and acceptance (does it meet the user’s needs). In object-oriented code these become intra-method, inter-method, intra-class and inter-class testing. Faults are cheapest to fix where they are introduced. Most originate in requirements and design but are found late, in integration or the field, where each one costs many times more. So the tester’s goal is to <b>eliminate faults as early as possible</b>.</p>',
      why: 'Without precise terms and a model of how faults become visible, testers write tests that run the code but never check the right output, and pass faulty software.',
      problem: 'Design tests that make faults visible and decide how much testing is enough.',
      where: 'Every software project; safety-critical (avionics, medical), finance, web services, embedded devices.',
      happens: 'Test input → reaches fault → infects state → propagates to output → oracle reveals → failure → debugging finds the fault.',
      model: '<b>A doctor and a patient:</b> symptoms the patient reports are failures; abnormal internal readings (high blood pressure, bacteria in the blood) are errors; the underlying ailment is the fault. A check-up that never measures blood pressure (no reveal) misses an infection that is really there.',
      outcomes: ['Distinguish fault, error and failure.', 'Apply the four RIPR conditions to a test.', 'Contrast verification and validation.', 'Describe maturity levels 0–4.', 'Estimate the size of an input space.', 'Explain why late fault detection costs more.']
    },
    B: {
      title: 'The zero counter',
      story: 'A developer wrote numZero(arr) to count the zeros in an array, but started the loop at i = 1. Test 1, [2, 7, 0], expected 1 and got 1. The fault was reached and the state was infected (i was 1 on the first pass, not 0), but the error never reached the output, so the test passed. Test 2, [0, 2, 7], expected 1 and got 0. Now the infection reached count and the assertion revealed it: a failure. A third test, [0, 0, 5], expected 2 and got 1, which also fails. The team took two lessons from this. Passing tests do not prove the absence of faults. And a good test must be designed so the infected state actually propagates to something the oracle checks: here, a zero in the first position.',
      life: [['🩺', 'Doctor', 'Symptoms vs ailment.'], ['🚗', 'Warning light', 'Error without failure yet.'], ['🔦', 'Torch in the attic', 'Reachability.'], ['🧯', 'Smoke alarm', 'Revealability.'], ['🏗️', 'Fixing foundations late', 'Cost of late detection.']],
      tech: [['Unit test frameworks', 'Oracles', ''], ['Coverage tools', 'Reachability', ''], ['Assertions in code', 'Earlier reveal', ''], ['CI pipelines', 'Early detection', '']],
      map: [['Ailment', 'Fault', ''], ['Abnormal readings', 'Error', ''], ['Symptoms', 'Failure', ''], ['Diagnosis', 'Debugging', '']],
      reality: 'Many test suites execute most of the code (high reachability) but have weak assertions, so infected states go unrevealed; mutation testing exposes this.'
    },
    C: {
      intro: 'Four conditions, one failure.',
      math: `<div class="formula">failure observed ⇔ reach ∧ infect ∧ propagate ∧ reveal</div>
        <div class="formula">input space of k parameters of b bits = 2<sup>k·b</sup> → three 32-bit ints: 2<sup>96</sup> ≈ 7.9 × 10<sup>28</sup></div>
        <div class="formula">numZero fault (i = 1) fails ⇔ arr[0] = 0</div>`,
      diagram: {
        w: 1100, h: 220, title: 'RIPR model', desc: 'From test to observed failure.',
        nodes: [['t', 10, 80, 160, 60, 'Test', 'inputs', 'blue'], ['r', 210, 80, 190, 60, 'Reach', 'execute the fault', 'purple'], ['i', 440, 80, 190, 60, 'Infect', 'state is wrong', 'amber'], ['p', 670, 80, 190, 60, 'Propagate', 'output is wrong', 'red'], ['v', 900, 80, 190, 60, 'Reveal', 'oracle checks it', 'green']],
        edges: [['t', 'r', ''], ['r', 'i', ''], ['i', 'p', ''], ['p', 'v', '']]
      },
      legend: [['amber', 'Error'], ['red', 'Failure'], ['green', 'Observed']]
    },
    D: {
      intro: 'Run the faulty zero counter step by step against two tests, watch the RIPR conditions light up, climb the maturity levels, see how large an input space is, and compare the cost of finding faults early or late. The sliders set the array length and the position of the zero.',
      whatif: 'If the zero is at position 0, does the fault cause a failure? What about position 2?',
      reality: 'Static analysis can find some faults without executing anything, which complements testing.'
    },
    E: [
      ['Why test', 'Failures are costly.', 'Motivation.', 'Ariane 5, blackout', 'Software', 'Risk', 'Terms.'],
      ['Fault, error, failure', 'Static, state, behaviour.', 'Precise terms.', 'i = 1 in numZero', 'Code', 'Vocabulary', 'RIPR.'],
      ['RIPR', 'Reach, infect, propagate, reveal.', 'Design tests.', '[0, 2, 7] fails', 'Test', 'Failure', 'Goals.'],
      ['V&V and maturity', 'Built right, right thing; levels 0–4.', 'Mindset.', 'level 3: reduce risk', 'Process', 'Maturity', 'Scale.'],
      ['Input space', 'Too big to test all.', 'Need criteria.', '2⁹⁶ inputs', 'Parameters', 'Criteria', 'Levels.'],
      ['Levels and cost', 'Unit → acceptance; early is cheap.', 'Plan.', 'find faults early', 'Phases', 'Savings', 'Done.']
    ],
    F: [
      { term: 'Fault', alias: ['fault', 'defect', 'bug'], def: 'A static defect in the software.', purpose: 'Name the root cause.', how: 'Found by debugging.', example: 'Loop starts at 1.', related: 'Error', deep: '<p>“Bug” is ambiguous; prefer fault, error, failure.</p>' },
      { term: 'Error', alias: ['error', 'infected state', 'incorrect state'], def: 'An incorrect internal state caused by a fault.', purpose: 'Link fault to failure.', how: 'Seen with debuggers or assertions.', example: 'i is 1 on the first iteration.', related: 'Failure', deep: '<p>An error may never become a failure.</p>' },
      { term: 'Failure', alias: ['failure', 'test failure'], def: 'External behaviour that is incorrect with respect to the requirements.', purpose: 'What users see.', how: 'Observed by a test oracle.', example: 'Returns 0 instead of 1.', related: 'RIPR', deep: '<p>A test failure is a test execution that results in a software failure.</p>' },
      { term: 'RIPR model', alias: ['ripr', 'reachability', 'infection', 'propagation', 'revealability', 'rip model'], def: 'Reach, infect, propagate, reveal: four conditions for observing a failure.', purpose: 'Design tests that expose faults.', how: 'Check each condition for a test.', example: '[0, 2, 7] meets all four.', related: 'Test oracle', deep: '<p>Weak mutation needs reach + infect; strong needs all of propagation too.</p>' },
      { term: 'Verification and validation', alias: ['verification', 'validation', 'v&v', 'iv&v'], def: 'Verification: each phase meets its inputs; validation: the product meets intended use.', purpose: 'Two kinds of assurance.', how: 'Reviews, tests, acceptance.', example: 'Design review vs user acceptance.', related: 'Testing levels', deep: '<p>IV&amp;V is performed by an independent party.</p>' },
      { term: 'Test process maturity', alias: ['maturity levels', 'level 0', 'level 4', 'testing maturity'], def: 'Levels 0–4, from testing = debugging to testing as a quality discipline.', purpose: 'Diagnose mindset.', how: 'Ask what testing is for.', example: 'Level 3: reduce risk.', related: 'Coverage criteria', deep: '<p>Level 1’s goal of proving correctness is impossible.</p>' },
      { term: 'Testing levels', alias: ['unit testing', 'module testing', 'integration testing', 'system testing', 'acceptance testing', 'intra-method', 'inter-class'], def: 'Unit, module, integration, system and acceptance testing (OO: intra/inter-method, intra/inter-class).', purpose: 'Test at every scale.', how: 'From methods to the whole product.', example: 'Unit test numZero.', related: 'Cost of late testing', deep: '<p>Test design is largely the same at each level; only the model changes.</p>' }
    ],
    G: function () {
      const Q = VCS.qe, a = Q.numZero([2, 7, 0]), b = Q.numZero([0, 2, 7]), c = Q.numZero([0, 0, 5]);
      return {
        intro: 'numZero(arr) has the fault i = 1. Three tests: [2, 7, 0], [0, 2, 7], [0, 0, 5].',
        steps: [
          ['Test 1', `<div class="calc">expected ${a.expected}, actual ${a.actual} → reach ✓ infect ✓ propagate ${a.propagate ? '✓' : '✗'} → ${a.failure ? 'failure' : 'no failure'}</div>`],
          ['Test 2', `<div class="calc">expected ${b.expected}, actual ${b.actual} → propagate ✓ reveal ✓ → failure</div>`],
          ['Test 3', `<div class="calc">expected ${c.expected}, actual ${c.actual} → failure</div>`],
          ['Rule', '<div class="calc">fails exactly when arr[0] = 0</div>'],
          ['Input space', `<div class="calc">three 32-bit ints → 2⁹⁶ = ${Q.inputSpace(3, 32).toExponential(2)}</div>`]
        ],
        result: '<p>Test 1 has an error but no failure; tests 2 and 3 fail because the zero at index 0 is skipped.</p>',
        interpret: 'A test that executes faulty code may still pass; tests must be designed to propagate and reveal.',
        tryit: ['numZero([5, 0, 0])?', '<div class="calc">expected 2, actual 2 → <span class="hl">no failure</span></div>'],
        verify: { t1: [a.expected, a.actual, a.failure], t2: [b.expected, b.actual, b.failure], t3: [c.expected, c.actual], space: Q.inputSpace(3, 32) }
      };
    },
    H: {
      tables: [
        { title: 'Fault, error, failure', head: ['Term', 'Nature', 'numZero example'], rows: [['Fault', 'Static defect in code', 'i = 1'], ['Error', 'Incorrect internal state', 'i is 1 on first pass'], ['Failure', 'Incorrect external behaviour', 'returns 0 for [0, 2, 7]']] },
        { title: 'Maturity levels', head: ['Level', 'Purpose of testing'], rows: [['0', 'Same as debugging'], ['1', 'Show correctness'], ['2', 'Show it fails'], ['3', 'Reduce risk'], ['4', 'Mental discipline for quality']] },
        { title: 'Verification vs validation', head: ['Aspect', 'Verification', 'Validation'], rows: [['Question', 'Built it right?', 'Built the right thing?'], ['When', 'Each phase', 'End of development'], ['Against', 'Previous phase’s requirements', 'Intended use']] }
      ],
      choose: { options: ['Fault', 'Error', 'Failure'], questions: [['The loop initialiser is 1 instead of 0', [3, 0, 0], [1, 0, 0], 'Static defect.'], ['Variable i holds 1 on the first iteration', [0, 3, 0], [0, 1, 0], 'Internal state.'], ['The method returns 0 for [0, 2, 7]', [0, 0, 3], [0, 0, 1], 'External behaviour.']] }
    },
    I: {
      adv: [['Precise language', 'Clear bug reports.'], ['RIPR guides design', 'Tests that expose faults.'], ['Early detection', 'Cheaper fixes.'], ['Maturity lens', 'Better team culture.']],
      dis: [['Cannot prove absence', 'Only presence of failures.'], ['Expensive', 'Most costly SDLC activity.'], ['Oracle problem', 'Expected output may be unknown.']],
      lim: [['Infinite input space', 'Need criteria.'], ['Observability', 'Hidden state hard to reveal.'], ['Flaky environments', 'Non-determinism.']],
      apps: [['Safety-critical systems', ''], ['Finance', ''], ['Web services', ''], ['Embedded devices', '']]
    },
    J: {
      defs: [['Fault', `A ${kw('static defect')} in the software.`], ['Error', `An ${kw('incorrect internal state')}.`], ['Failure', `${kw('Incorrect external behaviour')} w.r.t. requirements.`]],
      two: [['State the four RIPR conditions.', '<p>Reach, infect, propagate, reveal.</p>'], ['Distinguish verification and validation.', '<p>Built right vs right thing.</p>'], ['Why can testing not show the absence of faults?', '<p>Input space is effectively infinite.</p>']],
      five: [['For numZero with i = 1, give a test with an error but no failure and one with a failure.', '<p>[2, 7, 0]; [0, 2, 7].</p>'], ['Describe test process maturity levels 0–4.', '<p>Debugging → correctness → failures → risk → discipline.</p>']],
      ten: [['Explain faults, errors and failures with the RIPR model, and discuss why early, criteria-based testing matters.', '<p>Full answer.</p>']],
      numerical: [['2⁹⁶?', '<div class="calc"><span class="hl">≈ 7.9 × 10²⁸</span></div>'], ['numZero([0, 0, 5]) actual?', '<div class="calc"><span class="hl">1</span></div>'], ['numZero([2, 7, 0]) actual?', '<div class="calc"><span class="hl">1 (correct)</span></div>']],
      marks: '<ul class="mb-0"><li>Terms: 3.</li><li>RIPR with example: 4.</li><li>Maturity, V&amp;V, cost: 3.</li></ul>',
      keywords: ['fault', 'error', 'failure', 'debugging', 'RIPR', 'reachability', 'infection', 'propagation', 'revealability', 'test oracle', 'verification', 'validation', 'maturity level', 'input space', 'unit testing', 'integration testing', 'system testing', 'acceptance testing']
    },
    K: [
      { t: 'num', q: 'numZero has the fault i = 1. What does numZero([0, 2, 7]) return?', a: 0, tol: 0, why: 'The zero at index 0 is skipped.' },
      { t: 'num', q: 'numZero([2, 7, 0]) with the same fault returns?', a: 1, tol: 0, why: 'Correct output despite the error.' },
      { t: 'mcq', q: 'An incorrect internal state that results from a fault is…', o: ['An error', 'A failure', 'A fault', 'A test case'], a: 0, why: 'Error.', no: [null, 'External.', 'Static defect.', 'No.'] },
      { t: 'tf', q: 'True or false: if all tests pass, the software has no faults.', a: false, why: 'Testing shows presence, not absence.' },
      { t: 'tf', q: 'True or false: a test can reach a fault and infect the state without causing a failure.', a: true, why: 'No propagation.' },
      { t: 'fill', q: 'The RIPR condition that requires the incorrect state to affect the output is ____.', a: ['propagation'], why: 'Propagation.' },
      { t: 'match', q: 'Match the maturity level to its view of testing.', o: [['Level 0', 'Same as debugging'], ['Level 1', 'Show correctness'], ['Level 2', 'Show failures'], ['Level 3', 'Reduce risk']], why: 'Levels.' },
      { t: 'scn', q: 'A test runs the faulty line and corrupts a variable, but the assertion checks a different field. Which RIPR condition is missing?', o: ['Revealability', 'Reachability', 'Infection', 'None'], a: 0, why: 'The oracle does not look at the infected part.', no: [null, 'Reached.', 'Infected.', 'No.'] },
      { t: 'mcq', q: 'Checking that the product meets the user’s intended use is…', o: ['Validation', 'Verification', 'Debugging', 'Unit testing'], a: 0, why: 'Validation.', no: [null, 'Phase vs phase.', 'Finding faults.', 'Level.'] },
      { t: 'order', q: 'Order the RIPR conditions.', o: ['Reachability', 'Infection', 'Propagation', 'Revealability'], why: 'RIPR.' }
    ],
    L: { scenario: 'Explain faults, errors and failures with the RIPR model.', model: '<p>“A <b>fault</b> is a static defect, an <b>error</b> the incorrect state it causes, and a <b>failure</b> incorrect external behaviour. In numZero, starting the loop at 1 is the fault. Input [2, 7, 0] <b>reaches</b> it and <b>infects</b> the state, but the error does not <b>propagate</b> (output 1 is correct). Input [0, 2, 7] propagates to count and the oracle <b>reveals</b> it (0 instead of 1). So a failure needs all four RIPR conditions. Testing shows the presence of failures, not their absence. Inputs are effectively infinite (2⁹⁶ for three ints), so we need criteria. Mature teams test to reduce risk (level 3) or as a quality discipline (level 4), and find faults early, when they are cheapest.”</p>', checklist: ['Three terms', 'Example', 'Four conditions', 'Error without failure', 'Presence not absence', 'Input space', 'Maturity', 'Cost'] },
    M: {
      myths: [['A bug is a failure.', '“Bug” is ambiguous.', ''], ['Running the line means testing it.', 'Reach is not reveal.', ''], ['Passing tests prove correctness.', 'Only show presence.', ''], ['Software wears out.', 'Faults are design mistakes.', ''], ['Test late, fix later.', 'Late faults cost much more.', '']],
      sheet: { def: 'Testing observes execution to find failures.', flow: 'reach → infect → propagate → reveal', points: ['Fault = static defect.', 'Error = wrong state.', 'Failure = wrong behaviour.', 'Verification vs validation.', 'Levels 0–4.', '2⁹⁶ inputs: need criteria.'], keywords: ['fault', 'error', 'failure', 'RIPR'], formula: 'failure ⇔ R ∧ I ∧ P ∧ R' }
    }
  });
})();
