/* VisualCS content — system modelling with UML: use case, class, sequence, state machine and activity diagrams, executed (state machine run, activity token flow) and turned into code (sections A–M). Simulation: js/viz/uml-modeling.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* ---- the bus e-ticket model ---- */
  const ACTORS = ['Passenger', 'Conductor', 'Payment provider', 'Authority'];
  const USECASES = [
    { id: 'buy', name: 'Buy ticket', actors: [0] }, { id: 'pay', name: 'Pay', actors: [2], include: 'buy' }, { id: 'disc', name: 'Apply discount', actors: [], extend: 'buy' },
    { id: 'val', name: 'Validate ticket', actors: [1] }, { id: 'pass', name: 'Buy monthly pass', actors: [0] }, { id: 'ref', name: 'Request refund', actors: [0] }, { id: 'rep', name: 'View ridership', actors: [3] }
  ];
  const CLASSES = [
    { name: 'Passenger', attrs: ['id: UUID', 'name: String', 'phone: String'], ops: ['buyTicket(route, fare): Ticket'] },
    { name: 'Ticket', attrs: ['id: UUID', 'fare: Money', 'state: TicketState', 'issuedAt: Instant'], ops: ['pay(p: Payment)', 'validate(at: Instant): boolean', 'refund()'] },
    { name: 'Route', attrs: ['code: String', 'stages: int'], ops: ['fareFor(stages: int): Money'] },
    { name: 'Payment', attrs: ['id: UUID', 'amount: Money', 'token: String'], ops: ['capture(): boolean'] },
    { name: 'MonthlyPass', attrs: ['validUntil: Date'], ops: ['daysLeft(): int'], parent: 'Ticket' }
  ];
  const ASSOC = [['Passenger', 'Ticket', '1', '0..*', 'owns'], ['Ticket', 'Route', '0..*', '1', 'for'], ['Ticket', 'Payment', '1', '0..1', 'paid by']];
  const SEQ = {
    lifelines: ['Passenger', 'App', 'TicketService', 'PaymentGateway', 'TicketStore'],
    msgs: [[0, 1, 'select route, stages'], [1, 2, 'quote(route, stages)'], [2, 2, 'fareFor(stages)'], [2, 1, 'fare = 120', 'r'], [0, 1, 'confirm & pay'], [1, 2, 'buy(route, token)'], [2, 3, 'capture(120, token)'], [3, 2, 'ok', 'r'], [2, 4, 'save(ticket: PAID)'], [4, 2, 'id', 'r'], [2, 1, 'ticket + QR', 'r'], [1, 0, 'show QR', 'r']]
  };
  /* Ticket state machine: [from, event, guard, to, action] */
  const STATES = ['Created', 'Paid', 'Active', 'Expired', 'Refunded'];
  const TRANS = [
    ['Created', 'pay', null, 'Paid', 'issue QR'], ['Created', 'timeout', null, 'Expired', ''],
    ['Paid', 'validate', 'within 24 h of purchase', 'Active', 'start 90-min window'], ['Paid', 'refund', 'not yet validated', 'Refunded', 'return money'],
    ['Paid', 'timeout', '24 h passed', 'Expired', ''], ['Active', 'validate', 'inside 90-min window', 'Active', 'transfer OK'], ['Active', 'timeout', '90 min passed', 'Expired', '']
  ];
  /** Run an event list through the state machine; unknown events are rejected (state unchanged). */
  function runFSM(events, start = 'Created') {
    let s = start; const trace = [];
    for (const e of events) { const tr = TRANS.find(t => t[0] === s && t[1] === e); trace.push(tr ? { from: s, e, to: tr[3], guard: tr[2], act: tr[4], ok: true } : { from: s, e, to: s, ok: false }); if (tr) s = tr[3]; }
    return { trace, final: s, rejected: trace.filter(x => !x.ok).length };
  }
  /* Activity diagram: registration with a fork/join and a decision. Node: [id, kind, label, next[]] ; decision next = [[guard, id]] */
  const ACT = [
    ['i', 'initial', '', ['a']], ['a', 'action', 'Enter phone number', ['b']], ['b', 'action', 'Send OTP', ['d']],
    ['d', 'decision', 'OTP correct?', [['no', 'b'], ['yes', 'f']]], ['f', 'fork', '', ['p1', 'p2']], ['p1', 'action', 'Create account', ['j']],
    ['p2', 'action', 'Check student ID', ['j']], ['j', 'join', '', ['w']], ['w', 'action', 'Show welcome', ['e']], ['e', 'final', '', []]
  ];
  /** Token-flow execution: tokens advance one step per tick; join waits for all incoming. answers = sequence for decisions. */
  function runActivity(answers = ['no', 'yes']) {
    const node = Object.fromEntries(ACT.map(n => [n.id || n[0], { id: n[0], kind: n[1], label: n[2], next: n[3] }]));
    const incoming = {}; ACT.forEach(n => (n[1] === 'decision' ? n[3].map(x => x[1]) : n[3]).forEach(t => { incoming[t] = (incoming[t] || 0) + 1; }));
    let tokens = ['i'], waiting = {}, q = 0; const ticks = [{ tokens: tokens.slice(), note: 'start' }];
    for (let guard = 0; guard < 40 && tokens.length; guard++) {
      const nt = [], notes = [];
      for (const id of tokens) {
        const n = node[id];
        if (n.kind === 'final') { notes.push('activity ends'); continue; }
        if (n.kind === 'decision') { const ans = answers[q++] || 'yes', to = n.next.find(x => x[0] === ans)[1]; nt.push(to); notes.push(`${n.label} ${ans} → ${node[to].label || node[to].kind}`); continue; }
        if (n.kind === 'fork') { nt.push(...n.next); notes.push(`fork: ${n.next.length} parallel tokens`); continue; }
        for (const to of n.next) {
          if (node[to].kind === 'join') { waiting[to] = (waiting[to] || 0) + 1; if (waiting[to] === incoming[to]) { nt.push(to); waiting[to] = 0; notes.push('join: all branches arrived'); } else notes.push('join: waiting'); }
          else nt.push(to);
        }
        if (n.kind === 'action') notes.push(`done: ${n.label}`);
      }
      tokens = nt; ticks.push({ tokens: tokens.slice(), waiting: { ...waiting }, note: notes.join('; ') });
    }
    return { ticks, steps: ticks.length - 1 };
  }
  /** Class diagram → code skeleton (TypeScript-like). */
  function codegen(cls = CLASSES) {
    return cls.map(c => {
      const assoc = ASSOC.filter(a => a[0] === c.name).map(a => `  ${a[4].replace(/ (\w)/g, (m, c) => c.toUpperCase())}: ${a[3].includes('*') ? a[1] + '[]' : a[1] + (a[3].startsWith('0') ? ' | null' : '')};`);
      return [`class ${c.name}${c.parent ? ' extends ' + c.parent : ''} {`, ...c.attrs.map(a => `  ${a.replace(':', ':')};`), ...assoc, ...c.ops.map(o => { const m = /^(\w+)\((.*)\)(?::\s*(\w+))?$/.exec(o); return `  ${m[1]}(${m[2]})${m[3] ? ': ' + m[3] : ''} { /* … */ }`; }), '}'].join('\n');
    }).join('\n\n');
  }
  VCS.uml = { ACTORS, USECASES, CLASSES, ASSOC, SEQ, STATES, TRANS, runFSM, ACT, runActivity, codegen, EVENTS: ['pay', 'validate', 'validate', 'refund', 'timeout', 'validate'] };

  VCS.defineTopic('uml-modeling', {
    tagline: 'Model a system from five viewpoints with <b>UML</b>: <b>use cases</b> (who does what), <b>classes</b> (structure), <b>sequence</b> (who calls whom, in order), <b>state machines</b> (life of an object) and <b>activities</b> (workflow with forks and joins). Then <b>run</b> the state machine and the activity, and <b>generate code</b> from the class diagram.',
    A: {
      what: 'System modelling builds abstract models of a system, each showing one perspective: external (context, use cases), interaction (use case and sequence diagrams), structural (class and package diagrams) and behavioural (activity and state diagrams). The Unified Modeling Language (UML) standardises the notation. A use case diagram shows actors and the goals they achieve; include means one use case always uses another, extend means optional behaviour under a condition. A class diagram shows classes with attributes and operations and relations: association with multiplicities, generalisation (inheritance), aggregation and composition. A sequence diagram shows objects as lifelines and the messages between them in time order, with activation bars and return messages. A state machine shows the states of one object and the events (with guards and actions) that move it between states — anything not on a transition is rejected. An activity diagram is a flowchart with decisions, merges, and forks/joins for parallel work, with token-flow semantics.',
      why: 'Models let people discuss and check a design before it is coded, explain an existing system, and (in model-driven engineering) generate code. Each diagram answers a different question, so the right diagram for the question is what exams and real reviews ask for.',
      problem: 'Describe requirements and designs precisely enough to review, communicate and implement them, from several complementary viewpoints.',
      where: 'Requirements analysis (use cases), design reviews (class, sequence), protocol and device logic (state machines), business processes (activity), documentation, model-driven code generation.',
      happens: 'Use cases from requirements → classes from nouns, operations from verbs → sequence diagrams per scenario → state machines for objects with lifecycles → activities for workflows → code skeletons.',
      model: '<b>Drawings of a building:</b> a floor plan (class diagram), a fire-evacuation plan (activity), a lift’s control logic (state machine), a timeline of a delivery (sequence), and a list of who uses which rooms (use cases). No single drawing is the building.',
      outcomes: ['Draw a use case diagram with include/extend.', 'Draw a class diagram with multiplicities and inheritance.', 'Draw a sequence diagram for a scenario.', 'Design and execute a state machine.', 'Trace tokens through an activity diagram with fork/join.', 'Map a class diagram to code.']
    },
    B: {
      title: 'Buying and using a bus ticket',
      story: 'Passengers buy tickets (which always includes paying, and is optionally extended by a discount), conductors validate them, the authority views ridership. The class diagram has Passenger 1 — 0..* Ticket, each Ticket for exactly one Route and paid by at most one Payment; MonthlyPass inherits from Ticket. The purchase scenario becomes a sequence diagram: the app asks TicketService for a quote, TicketService asks the route for the fare, then captures payment through the gateway and stores the ticket. A Ticket has a lifecycle — Created, Paid, Active, Expired, Refunded — so it gets a state machine: “refund” is only legal before validation, so the event sequence pay, validate, validate, refund rejects the refund. Registration is an activity: after a correct OTP the work forks — create the account and check the student ID in parallel — and joins before the welcome screen.',
      life: [['🏗️', 'Architectural drawings', 'Multiple views.'], ['🚦', 'Traffic light controller', 'State machine.'], ['📞', 'A phone call transcript', 'Sequence diagram.'], ['🍳', 'Recipe with parallel steps', 'Activity fork/join.'], ['👥', 'Job roles and duties', 'Use cases.']],
      tech: [['Use case', 'Actor goal', ''], ['Class', 'Structure', ''], ['Sequence', 'Interaction order', ''], ['State machine', 'Object lifecycle', ''], ['Activity', 'Workflow', '']],
      map: [['Floor plan', 'Class diagram', ''], ['Evacuation plan', 'Activity diagram', ''], ['Lift controller', 'State machine', ''], ['Call log', 'Sequence diagram', '']],
      reality: 'Agile teams sketch UML on whiteboards rather than maintaining complete models; state machines and sequence diagrams remain heavily used for protocols and APIs, and tools generate code from state charts in embedded systems.'
    },
    C: {
      intro: 'Four perspectives, five diagram types.',
      math: `<div class="formula">state machine: δ(state, event [guard]) → state / action &nbsp;&nbsp; activity: fork 1 → n tokens; join waits for all n</div>
        <div class="formula" style="font-size:1rem">multiplicity  1 &nbsp;|&nbsp; 0..1 &nbsp;|&nbsp; 0..* &nbsp;|&nbsp; 1..* &nbsp;&nbsp;&nbsp; include: always &nbsp;&nbsp; extend: optional, conditional</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Model perspectives', desc: 'Requirements feed use cases; structure and interaction diagrams describe the design; behavioural diagrams describe lifecycles and workflows; models can generate code.',
        nodes: [['r', 10, 70, 150, 60, 'Requirements', 'goals, scenarios', 'slate'], ['u', 200, 70, 170, 60, 'Use cases', 'external view', 'blue'], ['c', 420, 10, 180, 56, 'Class diagram', 'structure', 'purple'], ['s', 420, 130, 180, 56, 'Sequence', 'interaction', 'amber'], ['m', 650, 10, 200, 56, 'State machine', 'object lifecycle', 'green'], ['a', 650, 130, 200, 56, 'Activity', 'workflow', 'green'], ['g', 900, 70, 180, 60, 'Code', 'generated skeleton', 'red']],
        edges: [['r', 'u', ''], ['u', 'c', ''], ['u', 's', ''], ['c', 'm', ''], ['s', 'a', ''], ['c', 'g', ''], ['m', 'g', '']]
      },
      legend: [['blue', 'External'], ['purple', 'Structural'], ['amber', 'Interaction'], ['green', 'Behavioural']]
    },
    D: {
      intro: 'See the bus e-ticket system drawn five ways, with the behavioural diagrams executing: the sequence diagram plays message by message, the ticket state machine consumes an event list you type (rejecting illegal events), and tokens flow through the registration activity, splitting at the fork and waiting at the join. Finally, code is generated from the class diagram.',
      whatif: 'Type the events “pay refund validate”: refund is legal from Paid, so validate is then rejected. Type “validate pay”: validate is rejected from Created.',
      reality: 'The state machine and the activity are executed from their transition tables; the code is generated from the class model.'
    },
    E: [
      ['Use cases', 'Actors, goals, include/extend.', 'Scope and users.', 'External view', 'Requirements', 'Use case diagram', 'Structure.'],
      ['Classes', 'Attributes, operations, associations, inheritance.', 'Structure.', 'Structural view', 'Nouns, verbs', 'Class diagram', 'Interactions.'],
      ['Sequence', 'Lifelines and ordered messages.', 'Who calls whom.', 'Interaction view', 'Scenario', 'Sequence diagram', 'Lifecycle.'],
      ['State machine', 'States, events, guards, actions.', 'Legal lifecycles.', 'Behavioural view', 'Object', 'Transition table', 'Workflow.'],
      ['Activity', 'Actions, decisions, fork/join.', 'Process and parallelism.', 'Token flow', 'Workflow', 'Activity diagram', 'Code.'],
      ['Code generation', 'Classes → skeletons.', 'Model-driven.', 'MDE', 'Class model', 'Code', 'Implement.']
    ],
    F: [
      { term: 'Use case diagram', alias: ['use case', 'use case diagram', 'actor', 'include', 'extend'], def: 'Actors and the goals (use cases) they achieve with the system.', purpose: 'Scope and requirements.', how: 'Stick figures, ovals, system boundary; include = always, extend = optional.', example: 'Buy ticket includes Pay.', related: 'Scenario', deep: '<p>Each use case is later detailed in text or a sequence diagram.</p>' },
      { term: 'Class diagram', alias: ['class diagram', 'association', 'multiplicity', 'generalisation', 'generalization', 'inheritance', 'aggregation', 'composition'], def: 'Classes with attributes, operations and relationships.', purpose: 'Structure.', how: 'Boxes; lines with multiplicities; hollow triangle for inheritance; diamonds for aggregation/composition.', example: 'Passenger 1 — 0..* Ticket.', related: 'ER model', deep: '<p>Composition (filled diamond) means the part dies with the whole.</p>' },
      { term: 'Sequence diagram', alias: ['sequence diagram', 'lifeline', 'activation', 'message', 'interaction diagram'], def: 'Objects as lifelines exchanging messages in time order.', purpose: 'Interaction design.', how: 'Time flows down; solid arrows calls, dashed returns.', example: 'App → TicketService: buy().', related: 'API design', deep: '<p>Frames (alt, opt, loop) show conditions and repetition.</p>' },
      { term: 'State machine diagram', alias: ['state machine', 'state diagram', 'statechart', 'transition', 'guard', 'event'], def: 'States of one object and transitions triggered by events with guards and actions.', purpose: 'Lifecycle and reactive behaviour.', how: 'event [guard] / action on arrows.', example: 'Paid —refund [not validated]→ Refunded.', related: 'Finite automaton', deep: '<p>Events not on any transition are ignored or rejected.</p>' },
      { term: 'Activity diagram', alias: ['activity diagram', 'fork', 'join', 'decision node', 'swimlane', 'token'], def: 'A workflow of actions with decisions, merges and parallel forks/joins.', purpose: 'Processes and business flows.', how: 'Rounded actions; diamonds; bars for fork/join; swimlanes.', example: 'Registration with parallel ID check.', related: 'Petri net', deep: '<p>Token semantics: a join fires only when every incoming branch has a token.</p>' },
      { term: 'Model-driven engineering', alias: ['model-driven engineering', 'mde', 'mda', 'code generation', 'model driven architecture'], def: 'Using models as primary artefacts and generating code from them.', purpose: 'Productivity, consistency.', how: 'Transform platform-independent models to code.', example: 'Class diagram → class skeletons.', related: 'UML tools', deep: '<p>Works best for well-understood domains and state machines.</p>' }
    ],
    G: function () {
      const U = VCS.uml, R = U.runFSM(U.EVENTS), A = U.runActivity();
      return {
        intro: 'The bus e-ticket model.',
        steps: [
          ['Use cases', `<div class="calc">${U.USECASES.map(u => `${u.name}${u.include ? ' (included by ' + u.include + ')' : ''}${u.extend ? ' (extends ' + u.extend + ')' : ''}`).join('; ')}</div>`],
          ['Associations', `<div class="calc">${U.ASSOC.map(a => `${a[0]} ${a[2]} —${a[4]}— ${a[3]} ${a[1]}`).join('\n')}\nMonthlyPass ▷ Ticket</div>`],
          ['Sequence: buy ticket', `<div class="calc">${U.SEQ.msgs.map((m, k) => `${k + 1}. ${U.SEQ.lifelines[m[0]]} ${m[3] ? '⇠' : '→'} ${U.SEQ.lifelines[m[1]]}: ${m[2]}`).join('\n')}</div>`],
          ['State machine run', `<div class="calc">${R.trace.map(x => `${x.from} --${x.e}--> ${x.ok ? x.to + (x.guard ? ` [${x.guard}]` : '') : 'REJECTED'}`).join('\n')}\nfinal state: ${R.final}, ${R.rejected} rejected</div>`],
          ['Activity tokens', `<div class="calc">${A.ticks.map((t, k) => `t${k}: {${t.tokens.join(', ')}} ${t.note}`).join('\n')}</div>`],
          ['Generated code', `<div class="calc">${U.codegen().split('\n\n').slice(0, 2).join('\n\n')}</div>`]
        ],
        result: `<p>Event list ${U.EVENTS.join(', ')} ends in <b>${R.final}</b> with ${R.rejected} rejected events; registration completes in ${A.steps} token steps (one OTP retry).</p>`,
        interpret: 'The refund is rejected because the guard “not yet validated” fails once the ticket is Active — the state machine makes such business rules explicit and testable.',
        tryit: ['Which diagram shows that a refund is only allowed before validation?', '<div class="calc">the state machine (a guarded transition)</div>']
      };
    },
    H: {
      tables: [
        { title: 'Which diagram answers which question?', head: ['Question', 'Diagram'], rows: [['Who uses the system for what?', 'Use case'], ['What are the classes and how are they related?', 'Class'], ['In what order do objects call each other?', 'Sequence'], ['What states can an object be in?', 'State machine'], ['What is the workflow, including parallel steps?', 'Activity'], ['How is the code organised into modules?', 'Package / component']] },
        { title: 'Relationships', head: ['Relation', 'Notation', 'Meaning'], rows: [['Association', 'line + multiplicities', 'objects linked'], ['Generalisation', 'hollow triangle', 'is-a (inheritance)'], ['Aggregation', 'hollow diamond', 'has-a, independent lifetime'], ['Composition', 'filled diamond', 'owns, shared lifetime'], ['Dependency', 'dashed arrow', 'uses temporarily'], ['include / extend', 'dashed arrow + stereotype', 'mandatory / optional use case']] }
      ],
      choose: { options: ['Sequence diagram', 'State machine', 'Activity diagram'], questions: [['Show the messages when a user logs in', [3, 0, 1], [1, 0, 0], 'Interaction order.'], ['Show which events an order accepts in each state', [0, 3, 0], [0, 1, 0], 'Lifecycle.'], ['Show a business process with parallel approvals', [0, 0, 3], [0, 0, 1], 'Fork/join.']] }
    },
    I: {
      adv: [['Shared language', 'Standard notation.'], ['Early checking', 'Design reviews before code.'], ['Multiple views', 'Separation of concerns.'], ['Code generation', 'Consistency.']],
      dis: [['Maintenance', 'Models drift from code.'], ['Over-modelling', 'Time on diagrams.'], ['Complex notation', 'Many diagram types.']],
      lim: [['Not executable by default', 'Needs tools.'], ['Informal use', 'Ambiguous sketches.'], ['NFRs', 'Hard to show.']],
      apps: [['Requirements analysis', ''], ['Design reviews', ''], ['Protocol design', ''], ['Documentation', '']]
    },
    J: {
      defs: [['Use case', `A ${kw('goal')} an actor achieves with the system.`], ['State machine', `${kw('States')} and ${kw('event-driven transitions')} of one object.`], ['Sequence diagram', `${kw('Messages')} between lifelines ${kw('in time order')}.`]],
      two: [['include vs extend?', `<p>include ${kw('always')}; extend ${kw('optional/conditional')}.</p>`], ['Aggregation vs composition?', `<p>Composition: parts ${kw('share the lifetime')} of the whole.</p>`], ['What does a join do?', `<p>Waits for ${kw('all incoming')} flows.</p>`]],
      five: [['Draw a state machine for an online order (placed, paid, shipped, delivered, cancelled) with guards.', '<p>Cancel only before shipping, etc.</p>'], ['Draw a sequence diagram for logging in with two-factor authentication.', '<p>User, App, AuthService, SMS gateway.</p>']],
      ten: [['For a library management system draw use case, class, sequence (borrow a book) and activity (return with fine) diagrams and justify each.', '<p>Four diagrams with notation correct.</p>']],
      numerical: [['Events pay, validate, refund from Created: final state?', '<div class="calc">Created → Paid → Active; refund rejected ⇒ <span class="hl">Active</span></div>'], ['A fork creates how many tokens for 3 branches?', '<div class="calc"><span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>Correct notation: 4.</li><li>Completeness: 4.</li><li>Justification: 2.</li></ul>',
      keywords: ['UML', 'use case', 'actor', 'class', 'multiplicity', 'sequence', 'lifeline', 'state machine', 'guard', 'activity', 'fork', 'join']
    },
    K: [
      { t: 'mcq', q: 'Which diagram best shows the order of method calls between objects?', o: ['Class', 'Sequence', 'Use case', 'Package'], a: 1, why: 'Time-ordered messages.', no: ['Structure.', null, 'Goals.', 'Modules.'] },
      { t: 'tf', q: 'True or false: an «extend» use case is always executed.', a: false, why: 'Optional/conditional; «include» is always.' },
      { t: 'mcq', q: 'A filled diamond on a class diagram means…', o: ['Inheritance', 'Composition', 'Dependency', 'Interface'], a: 1, why: 'Shared lifetime.', no: ['Triangle.', null, 'Dashed arrow.', 'No.'] },
      { t: 'scn', q: 'A ticket is Active and receives “refund” (only allowed from Paid). The state machine…', o: ['Moves to Refunded', 'Rejects/ignores the event', 'Moves to Created', 'Crashes'], a: 1, why: 'No transition.', no: ['Guard fails.', null, 'No.', 'No.'] },
      { t: 'num', q: 'A fork splits into 2 branches; one branch finishes at t = 3 and the other at t = 7. When does the join fire?', a: 7, tol: 0, why: 'Waits for all.' },
      { t: 'fill', q: 'The notation 0..* next to an association end is called a ____.', a: ['multiplicity'], why: 'Multiplicity.' },
      { t: 'mcq', q: 'Which UML diagram is behavioural?', o: ['Class', 'Package', 'State machine', 'Component'], a: 2, why: 'Lifecycle behaviour.', no: ['Structural.', 'Structural.', null, 'Structural.'] },
      { t: 'order', q: 'A typical modelling order from requirements:', o: ['Use cases', 'Class diagram', 'Sequence diagrams', 'Code'], why: 'Outside-in.' },
      { t: 'match', q: 'Match the diagram to its perspective.', o: [['Use case', 'External/interaction'], ['Class', 'Structural'], ['State machine', 'Behavioural'], ['Sequence', 'Interaction']], why: 'Perspectives.' },
      { t: 'tf', q: 'True or false: a guard is a condition that must be true for a transition to fire.', a: true, why: 'Guard.' },
      { t: 'mcq', q: 'MonthlyPass extends Ticket. The arrow is…', o: ['Association', 'Generalisation', 'Aggregation', 'Include'], a: 1, why: 'Inheritance.', no: ['No.', null, 'No.', 'Use cases only.'] }
    ],
    L: { scenario: 'In a design review you are asked how you would model a ticketing system and why you need more than one diagram.', model: '<p>“Each UML diagram is a <b>view</b>. <b>Use cases</b> scope who does what; the <b>class diagram</b> fixes structure with multiplicities and inheritance; <b>sequence diagrams</b> show the call order per scenario; a <b>state machine</b> makes the ticket lifecycle and guards explicit and testable; <b>activity diagrams</b> show workflows with forks and joins. From the class model we can <b>generate code skeletons</b>.”</p>', checklist: ['Views', 'Use case', 'Class', 'Sequence', 'State machine + guard', 'Activity fork/join', 'Codegen'] },
    M: {
      myths: [['One big diagram is enough.', 'Different questions need different views.', ''], ['UML is only documentation.', 'State machines and models can execute and generate code.', ''], ['Sequence diagrams show structure.', 'They show interaction order.', ''], ['extend means inheritance.', 'Optional use case behaviour.', ''], ['Models must be complete.', 'Model what helps discussion.', '']],
      sheet: { def: 'UML views: use case, class, sequence, state, activity.', flow: 'requirements → use cases → classes → sequences → states/activities → code', points: ['include always, extend optional.', 'Multiplicities on associations.', 'Sequence = time order.', 'State: event [guard] / action.', 'Join waits for all.'], keywords: ['use case', 'class', 'sequence', 'state machine', 'activity'], formula: 'δ(state, event[guard]) → state / action' }
    }
  });
})();
