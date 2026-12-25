/* VisualCS content — graph coverage beyond source code: call graphs and coupling du-pairs (last-defs to first-uses), inheritance and polymorphism (OO call coverage), sequencing constraints checked against call sequences, finite state machines with node, edge and edge-pair coverage, and use cases turned into activity graphs whose paths are test scenarios (sections A–M). Simulation: js/viz/design-spec-coverage.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const FSM = { N: [1, 2, 3], E: [[1, 2], [2, 1], [1, 3], [3, 1]], init: [1], fin: [1], names: { 1: 'Closed', 2: 'Open', 3: 'Locked' } };

  VCS.defineTopic('design-spec-coverage', {
    tagline: 'Graphs come from more than code. <b>Call graphs</b> and <b>coupling du-pairs</b> test how modules interact. <b>Sequencing constraints</b> and <b>finite state machines</b> test specifications before any code exists. <b>Use cases</b> become activity graphs whose paths are test <b>scenarios</b>.',
    A: {
      what: '<p>The same graph criteria apply at the <b>design</b> and <b>specification</b> levels. At design level, a <b>call graph</b> has a node for each unit (method or module) and an edge for each call. Node coverage calls every unit at least once; edge coverage exercises every call at least once. These are the usual integration criteria. Data flow across a call uses <b>coupling variables</b>: parameters, return values, shared or global variables, and files. The definitions that matter are the <b>last-defs</b> before control passes (the last assignment of an argument before the call, or of a return value before returning). The uses that matter are the <b>first-uses</b> after control arrives (the first read of a formal parameter in the callee, or of a returned value in the caller). A <b>coupling du-path</b> runs from a last-def to a first-use. The data-flow criteria carry over: all-coupling-defs, all-coupling-uses and all-coupling-du-paths.</p><p>In object-oriented code, <b>inheritance and polymorphism</b> mean that one call may bind to several methods. <b>OO call coverage</b> covers each reachable node of the call graph for an object of each class in the hierarchy. <b>OO object call coverage</b> does so for every object instantiated for each class.</p><p>At specification level there are two main sources of graphs:</p><ul><li><b>Sequencing constraints</b> are rules on the order of method calls. For a file ADT: open before every write; open before every close; no write after close without a new open; a write before every close. Test them <i>statically</i> by searching the client’s CFG for paths that violate a rule, and <i>dynamically</i> by running tests that try to violate one.</li><li><b>Finite state machines</b> (FSMs) model behaviour: nodes are states, edges are transitions, labelled with triggering events, guards and actions. Node coverage visits every state, edge coverage fires every transition, edge-pair coverage fires every pair of consecutive transitions, and prime-path coverage follows the maximal no-repeat routes.</li></ul><p>FSMs can be derived from the program structure, from the state variables, or from the behaviour. Analysing them is easier than analysing source, and their tests can be designed <i>before</i> implementation. The drawbacks are that some implementation decisions are not modelled, derivations vary between people, and the event names must be mapped onto real program inputs.</p><p><b>Use cases</b> (actors, goals, main and alternative flows) are written as text, then elaborated into <b>UML activity graphs</b>. Action states become nodes, flows become edges, and decisions (a valid PIN, enough balance) become branches. Use-case graphs are small, with few loops and simple predicates, so <b>complete path coverage</b> is often feasible: each complete path is a <b>scenario</b>, and scenario testing runs them. Loops such as PIN retries are bounded, for example taken at most once, to keep the number of scenarios finite. Node coverage tries each activity once, and edge coverage tries each alternative flow once.</p>',
      why: 'Many faults live in interfaces and in misread requirements; testing call graphs, coupling data and specification models catches them earlier than code-level tests alone.',
      problem: 'Test module interactions and specified behaviour, often before the implementation exists.',
      where: 'Integration testing, API contracts, protocol and UI state machines, embedded controllers, acceptance scenarios.',
      happens: 'Design: call graph → node/edge coverage → coupling du-pairs. Spec: sequencing rules → violating paths; FSM → state/transition coverage; use case → activity graph → scenarios.',
      model: '<b>A theatre production:</b> the call graph is who hands props to whom; coupling checks each prop arrives intact (last placed → first used). The script’s stage directions are sequencing constraints; the lighting plan is an FSM of states and cues; each run-through from curtain up to curtain down is a scenario.',
      outcomes: ['Apply node and edge coverage to call graphs.', 'Identify last-defs, first-uses and coupling du-pairs.', 'Explain OO call coverage.', 'Check sequencing constraints on call sequences.', 'Cover an FSM.', 'Derive scenarios from a use-case activity graph.']
    },
    B: {
      title: 'ATM withdrawal',
      story: 'A bank team tested a withdrawal feature before the code was finished. From the use case they drew an activity graph: insert card → enter PIN → check PIN → (wrong: back to enter PIN; locked: eject card) → choose amount → check balance → (insufficient: back to choose amount) → dispense cash → print receipt → eject card. With every loop skipped, complete path coverage gave 2 scenarios: a happy withdrawal and a card retained after a failed PIN. Allowing each retry loop once gave 6. The file-logging module was specified with sequencing constraints. A static check of a client’s CFG found the path open → close with no write, which breaks rule 4, and the path open → write → close → write, which breaks rule 3. The card-reader door was modelled as an FSM with states Closed, Open and Locked and transitions open, close, lock and unlock. Edge coverage needed 4 transitions and edge-pair coverage 6 pairs. At integration, the team traced coupling du-pairs between the controller and the balance service: the last-def of the amount before the call to its first use in the service, and the returned approval to its first use in the controller.',
      life: [['🎭', 'Theatre cues', 'FSM.'], ['📜', 'Stage directions', 'Sequencing constraints.'], ['🎬', 'Run-through', 'Scenario.'], ['🤝', 'Prop hand-off', 'Coupling du-pair.'], ['📞', 'Phone tree', 'Call graph.']],
      tech: [['Model-based testing tools', 'FSM paths', ''], ['Static analysers', 'Typestate / sequencing', ''], ['BDD scenarios', 'Use-case flows', ''], ['Integration coverage', 'Call graph edges', '']],
      map: [['Who hands props', 'Call graph', ''], ['Prop placed → used', 'Last-def → first-use', ''], ['Lighting plan', 'FSM', ''], ['Full run-through', 'Scenario', '']],
      reality: 'Specification-level tests must be mapped to concrete inputs; the event “lock” in the FSM may be a button press, an API call or a timeout in code.'
    },
    C: {
      intro: 'Same criteria, different graphs.',
      math: `<div class="formula">coupling du-path: last-def of a coupling variable (before call/return) → first-use (after control transfers)</div>
        <div class="formula">sequence violates rule r ⇔ a prefix breaks r (e.g. close without an earlier write since open)</div>
        <div class="formula">scenarios = complete paths with each loop taken ≤ k times → ATM: k = 0 → 2, k = 1 → 6</div>`,
      diagram: {
        w: 1100, h: 230, title: 'Where graphs come from', desc: 'Design and specification sources.',
        nodes: [['cg', 10, 20, 230, 56, 'Call graph', 'units and calls', 'blue'], ['cp', 10, 140, 230, 56, 'Coupling du-pairs', 'last-def → first-use', 'blue'], ['sc', 300, 20, 230, 56, 'Sequencing constraints', 'order of calls', 'amber'], ['fsm', 300, 140, 230, 56, 'Finite state machine', 'states, transitions', 'purple'], ['uc', 590, 80, 230, 56, 'Use case → activity graph', 'actions, decisions', 'green'], ['t', 880, 80, 210, 56, 'Test requirements', 'NC, EC, EPC, CPC', 'red']],
        edges: [['cg', 't', ''], ['cp', 't', ''], ['sc', 't', ''], ['fsm', 't', ''], ['uc', 't', '']]
      },
      legend: [['blue', 'Design'], ['amber', 'Spec'], ['green', 'Requirements']]
    },
    D: {
      intro: 'Cover a call graph, trace coupling du-pairs across a call, check call sequences against four sequencing constraints, cover a door FSM, and enumerate ATM scenarios from a use-case activity graph. The sliders set the call sequence to check and how many times each loop may repeat.',
      whatif: 'If each ATM loop may repeat twice, how many scenarios are there?',
      reality: 'Typestate checkers in modern static analysers enforce sequencing constraints such as “do not use a closed stream”.'
    },
    E: [
      ['Call graphs', 'Units and calls.', 'Integration.', 'NC/EC on calls', 'Design', 'TR', 'Data.'],
      ['Coupling', 'Last-defs → first-uses.', 'Interface data.', '6 coupling pairs', 'Calls', 'du-pairs', 'OO.'],
      ['Sequencing constraints', 'Allowed call orders.', 'Spec rules.', 'close without write', 'Client CFG', 'Violations', 'FSM.'],
      ['FSMs', 'States and transitions.', 'Behaviour.', '4 transitions', 'Spec', 'Coverage', 'Use cases.'],
      ['Use cases', 'Activity graphs.', 'Requirements.', 'ATM withdraw', 'Text', 'Graph', 'Scenarios.'],
      ['Scenarios', 'Complete bounded paths.', 'Acceptance.', '2 or 6', 'Graph', 'Tests', 'Done.']
    ],
    F: [
      { term: 'Call graph', alias: ['call graph', 'integration testing', 'call coverage'], def: 'A graph with units as nodes and calls as edges.', purpose: 'Integration-level coverage.', how: 'NC: call each unit; EC: each call.', example: 'main → Root.', related: 'Coupling', deep: '<p>OO call coverage repeats this per class in the hierarchy.</p>' },
      { term: 'Coupling du-pair', alias: ['coupling', 'coupling variable', 'last-def', 'first-use', 'coupling du-path', 'all-coupling-uses'], def: 'A last-def of a coupling variable before a call or return paired with its first-use after control transfers.', purpose: 'Test interface data.', how: 'Trace parameters, returns, shared vars.', example: 'X (caller) → A (callee).', related: 'Data-flow coverage', deep: '<p>All-coupling-defs, -uses and -du-paths mirror ADC, AUC, ADUPC.</p>' },
      { term: 'OO call coverage', alias: ['oo call coverage', 'polymorphism', 'inheritance', 'dynamic binding', 'oo object call coverage'], def: 'Cover the call graph of an object of each class (or every object) in the hierarchy.', purpose: 'Test each binding.', how: 'Instantiate each class.', example: 'Shape.draw() for Circle and Square.', related: 'Call graph', deep: '<p>One call site may bind to many methods.</p>' },
      { term: 'Sequencing constraint', alias: ['sequencing constraint', 'sequencing constraints', 'typestate', 'call order'], def: 'A rule about the order in which methods may be called.', purpose: 'Test specified protocols.', how: 'Find violating paths statically; try them dynamically.', example: 'open before write.', related: 'FSM', deep: '<p>Four FileADT rules.</p>' },
      { term: 'Finite state machine', alias: ['fsm', 'finite state machine', 'state machine', 'state transition testing', 'transition coverage'], def: 'States as nodes, transitions (event, guard, action) as edges.', purpose: 'Model behaviour for tests.', how: 'Node, edge, edge-pair, prime path coverage.', example: 'Closed ↔ Open, Closed ↔ Locked.', related: 'Sequencing constraint', deep: '<p>Tests can be designed before code exists.</p>' },
      { term: 'Use case', alias: ['use case', 'actor', 'main flow', 'alternative flow', 'activity diagram', 'activity graph'], def: 'A textual description of an actor’s goal and flows, elaborated into an activity graph.', purpose: 'Requirements-level tests.', how: 'Actions → nodes; decisions → branches.', example: 'Withdraw funds.', related: 'Scenario', deep: '<p>Few loops and simple predicates make CPC feasible.</p>' },
      { term: 'Scenario', alias: ['scenario', 'scenario testing', 'complete path'], def: 'A complete path through a use-case activity graph.', purpose: 'End-to-end tests.', how: 'Enumerate with bounded loops.', example: '6 ATM scenarios with loops ≤ 1.', related: 'Use case', deep: '<p>Each scenario becomes an acceptance test.</p>' }
    ],
    G: function () {
      const Q = VCS.qe, seqs = [['open', 'write', 'close'], ['open', 'close'], ['write', 'open', 'close'], ['open', 'write', 'close', 'write'], ['open', 'write', 'close', 'open', 'write', 'close']];
      const viol = seqs.map(Q.seqCheck), s0 = Q.scenarios(Q.ATM, 1, 8, 0), s1 = Q.scenarios(Q.ATM, 1, 8, 1);
      const fe = FSM.E.length, fp = Q.edgePairs(FSM.E).length, fpp = Q.primePaths(FSM.N, FSM.E).length;
      return {
        intro: 'File ADT sequences, a door FSM (Closed, Open, Locked) and the ATM withdraw activity graph.',
        steps: [
          ['Sequences', `<div class="calc">${seqs.map((s, k) => `${s.join(' → ')}: ${viol[k].length ? 'violates ' + viol[k].join(', ') : 'ok'}`).join('<br>')}</div>`],
          ['FSM', `<div class="calc">states ${FSM.N.length} · transitions ${fe} · edge pairs ${fp} · prime paths ${fpp}</div>`],
          ['Scenarios, loops 0', `<div class="calc">${s0.map(p => p.map(k => Q.ATM.names[k - 1]).join(' → ')).join('<br>')}</div>`],
          ['Scenarios, loops ≤ 1', `<div class="calc">${s1.length} complete paths</div>`],
          ['Coupling', '<div class="calc">X→A, Y→B, Z→C (call) · Result→ok (return) · Root1, Root2 (shared) = 6 pairs</div>']
        ],
        result: `<p>Three sequences break rules (rule 4; rules 1 and 4; rule 3); the door FSM needs ${fe} transitions; the ATM has ${s0.length} scenarios without loops and ${s1.length} with one retry each.</p>`,
        interpret: 'Specification graphs give test requirements before code is written.',
        tryit: ['Does open → write → close → open → close violate a rule?', '<div class="calc">second close has no write since open → <span class="hl">rule 4</span></div>'],
        verify: { viol, fe, fp, fpp, s0: s0.length, s1: s1.length }
      };
    },
    H: {
      tables: [
        { title: 'FileADT sequencing constraints', head: ['#', 'Rule'], rows: [['1', 'open(f) before every write(t)'], ['2', 'open(f) before every close()'], ['3', 'No write after close() without an open in between'], ['4', 'A write(t) before every close()']] },
        { title: 'FSM derivation trade-offs', head: ['Advantage', 'Drawback'], rows: [['Tests designed before code', 'Some implementation decisions unmodelled'], ['FSMs easier to analyse than source', 'Subjective derivation varies'], ['Clear states and transitions', 'Events must be mapped to real inputs']] },
        { title: 'Graph sources', head: ['Level', 'Graph', 'Typical criteria'], rows: [['Design', 'Call graph', 'Node, edge'], ['Design', 'Coupling data flow', 'All-coupling-uses'], ['Spec', 'FSM', 'Edge, edge-pair'], ['Requirements', 'Use-case activity graph', 'Complete path (scenarios)']] }
      ],
      choose: { options: ['Call graph', 'FSM', 'Activity graph'], questions: [['Check each method is invoked by some test during integration', [3, 0, 0], [1, 0, 0], 'Call graph.'], ['Fire every transition of a vending machine controller', [0, 3, 0], [0, 1, 0], 'FSM.'], ['Run every main and alternative flow of “withdraw funds”', [0, 0, 3], [0, 0, 1], 'Use case.']] }
    },
    I: {
      adv: [['Early tests', 'Before code exists.'], ['Interface faults', 'Coupling catches them.'], ['Feasible CPC', 'Small use-case graphs.'], ['Shared vocabulary', 'Same criteria everywhere.']],
      dis: [['Mapping effort', 'Model events → inputs.'], ['Subjective models', 'FSMs vary.'], ['Incomplete models', 'Miss implementation details.']],
      lim: [['State explosion', 'Large FSMs.'], ['Polymorphism', 'Many bindings per call.'], ['Use cases stay high level', 'Need elaboration.']],
      apps: [['Integration testing', ''], ['Protocol testing', ''], ['Embedded controllers', ''], ['Acceptance testing', '']]
    },
    J: {
      defs: [['Coupling du-pair', `A ${kw('last-def')} before a call/return and the ${kw('first-use')} after it.`], ['Sequencing constraint', `A rule on the ${kw('order of method calls')}.`], ['Scenario', `A ${kw('complete path')} through a use-case activity graph.`]],
      two: [['What do node and edge coverage mean on a call graph?', '<p>Call every unit; exercise every call.</p>'], ['Give two FileADT sequencing constraints.', '<p>open before write; write before close.</p>'], ['Why is complete path coverage feasible for use cases?', '<p>Few loops, simple predicates; bound loops.</p>']],
      five: [['Check five call sequences against the FileADT rules.', '<p>Identify violated rules.</p>'], ['Derive ATM scenarios from its activity graph.', '<p>2 with no loops, 6 with one retry.</p>']],
      ten: [['Explain how graph coverage applies to design (call graphs, coupling), specifications (sequencing, FSMs) and use cases.', '<p>Full answer.</p>']],
      numerical: [['Door FSM transitions?', '<div class="calc"><span class="hl">4</span></div>'], ['ATM scenarios, loops ≤ 1?', '<div class="calc"><span class="hl">6</span></div>'], ['Coupling pairs in the quadratic example?', '<div class="calc"><span class="hl">6</span></div>']],
      marks: '<ul class="mb-0"><li>Call graphs and coupling: 3.</li><li>Sequencing and FSMs: 4.</li><li>Use cases and scenarios: 3.</li></ul>',
      keywords: ['call graph', 'coupling', 'last-def', 'first-use', 'coupling du-path', 'OO call coverage', 'polymorphism', 'sequencing constraint', 'finite state machine', 'transition', 'use case', 'activity graph', 'scenario', 'complete path coverage']
    },
    K: [
      { t: 'num', q: 'A door FSM has states Closed, Open, Locked with transitions open, close, lock, unlock. How many test requirements for edge coverage?', a: 4, tol: 0, why: 'One per transition.' },
      { t: 'num', q: 'The ATM activity graph has a PIN-retry loop and an amount-retry loop. With each loop taken at most once, how many scenarios?', a: 6, tol: 0, why: 'Computed by enumeration.' },
      { t: 'mcq', q: 'The call sequence open → close violates which FileADT rule?', o: ['A write before every close', 'Open before every write', 'Open before every close', 'None'], a: 0, why: 'No write since open.', no: [null, 'No write occurs.', 'Open did come first.', 'It violates rule 4.'] },
      { t: 'tf', q: 'True or false: FSM-based tests can be designed before the implementation exists.', a: true, why: 'Spec-level.' },
      { t: 'tf', q: 'True or false: coupling du-pairs pair the first def with the last use.', a: false, why: 'Last-def → first-use.' },
      { t: 'fill', q: 'A complete path through a use-case activity graph is called a ____.', a: ['scenario'], why: 'Scenario.' },
      { t: 'match', q: 'Match the artifact to its graph.', o: [['Module calls', 'Call graph'], ['Controller behaviour', 'FSM'], ['Withdraw funds', 'Activity graph'], ['Method order rules', 'Sequencing constraints']], why: 'Sources.' },
      { t: 'scn', q: 'A subclass overrides draw(); tests only use the base class. Which criterion is unmet?', o: ['OO call coverage', 'Node coverage of the CFG', 'All-defs', 'Edge-pair coverage'], a: 0, why: 'Each class in the hierarchy.', no: [null, 'Different level.', 'Data flow.', 'Different structure.'] },
      { t: 'mcq', q: 'A static check of sequencing constraints…', o: ['Searches the client CFG for violating paths', 'Runs the program', 'Counts mutants', 'Measures response time'], a: 0, why: 'Static.', no: [null, 'Dynamic.', 'No.', 'No.'] },
      { t: 'order', q: 'Order the use-case testing steps.', o: ['Write the use case', 'Elaborate main and alternative flows', 'Draw the activity graph', 'Enumerate scenarios as tests'], why: 'Process.' }
    ],
    L: { scenario: 'Apply graph coverage beyond source code.', model: '<p>“At design level, a <b>call graph</b> gives integration criteria (call every unit, exercise every call), and <b>coupling du-pairs</b> run from <b>last-defs</b> before a call or return to <b>first-uses</b> after it (six pairs in the quadratic example). <b>OO call coverage</b> repeats this for each class in a hierarchy. At specification level, <b>sequencing constraints</b> such as open before write, and write before close, are checked statically on the client CFG and dynamically by tests (open → close breaks rule 4). <b>FSMs</b> are covered by state, transition and edge-pair criteria (4 transitions for the door). <b>Use cases</b> become activity graphs whose complete paths are <b>scenarios</b>: 2 for ATM withdraw without loops, 6 with one retry each.”</p>', checklist: ['Call graph', 'Coupling', 'OO', 'Sequencing', 'Static vs dynamic', 'FSM coverage', 'Activity graph', 'Scenarios'] },
    M: {
      myths: [['Graph coverage is only for code.', 'Design and specs too.', ''], ['Coupling = first-def to last-use.', 'Last-def to first-use.', ''], ['FSMs need code first.', 'Tests precede code.', ''], ['Use-case paths are infinite.', 'Bound the loops.', ''], ['Base-class tests cover subclasses.', 'OO call coverage.', '']],
      sheet: { def: 'Graph criteria on design and specification artifacts.', flow: 'call graph · coupling · sequencing · FSM · use case → TR', points: ['Call graph: NC/EC.', 'Last-def → first-use.', 'OO call coverage.', 'Sequencing: static + dynamic.', 'FSM: state/transition.', 'Scenarios = complete paths.'], keywords: ['coupling', 'FSM', 'scenario', 'sequencing'], formula: 'scenarios = bounded complete paths' }
    }
  });
})();
