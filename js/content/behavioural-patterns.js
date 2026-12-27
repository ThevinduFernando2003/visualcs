/* VisualCS content — behavioural design patterns run as working code: strategy for interchangeable shipping costs, observer with subscribe/unsubscribe and notification counts, command with undo and redo stacks, state for a document workflow that rejects invalid events, template method for importers, iterator as a lazy generator, and chain of responsibility for expense approvals (sections A–M). Simulation: js/viz/behavioural-patterns.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('behavioural-patterns', {
    tagline: 'Behavioural patterns decide <b>who does what and when</b>. <b>Strategy</b> swaps the shipping-cost formula at runtime. <b>Observer</b> pushes 4 temperature readings to whoever is subscribed, 9 notifications in all. <b>Command</b> turns edits into objects, so undo and redo are two stacks. <b>State</b> lets a document reject 3 illegal events. <b>Chain of responsibility</b> passes a $12 000 expense up to the director.',
    A: {
      what: '<p><b>Behavioural patterns</b> organise algorithms and the responsibilities between objects: how requests travel, who reacts to events and how behaviour varies.</p><ul><li><b>Strategy</b>: put each interchangeable algorithm behind one interface and let the context hold one. Checkout.setStrategy(byWeight) changes the cost formula without an <code>if</code>. A 0.5 kg parcel going 12 km costs $6.00 flat, $2.75 by weight or $1.48 by distance. An 8 kg parcel is cheapest at the flat rate.</li><li><b>Observer</b> (publish–subscribe): a subject keeps a list of observers and calls update() on each when its state changes. A weather station with a phone, a board and an alarm (the alarm subscribes later and the phone unsubscribes) sends <b>9</b> notifications for 4 readings, and the alarm fires only for 36°. This is <b>loose coupling</b>: the subject knows only the observer interface. Watch for memory leaks from forgotten subscriptions and for update storms.</li><li><b>Command</b>: wrap a request as an object with execute() and undo(). An editor keeps an <b>undo stack</b> and a <b>redo stack</b>. Executing a new command clears the redo stack, which is why “redo” after typing “!” does nothing. Commands can also be queued, logged or sent over a network.</li><li><b>State</b>: an object changes behaviour when its internal state changes, with one class (or table row) per state. A document workflow Draft → Review → Published → Archived ignores “edit” in Review and “submit” in Published: 3 of 10 events are rejected. This replaces scattered <code>if (status === …)</code> checks.</li><li><b>Template method</b>: a base class fixes the steps of an algorithm (open → parse → validate → save) and subclasses supply one step. CSV and JSON importers differ only in parse(). The CSV file keeps 3 of 5 rows.</li><li><b>Iterator</b>: traverse a collection without exposing its structure. A generator walks a BST in order <b>lazily</b>: taking the 3 smallest keys stops early, and 7 keys are never produced.</li><li><b>Chain of responsibility</b>: pass a request along handlers until one handles it. A team lead approves up to $500, a manager up to $5 000, a director up to $50 000, and the board above that. $12 000 travels 3 links to reach the director.</li></ul><p>Other behavioural patterns include <b>mediator</b> (a hub coordinates peers), <b>memento</b> (snapshots for undo), <b>visitor</b> (new operations over a fixed class hierarchy) and <b>interpreter</b>.</p>',
      why: 'Event systems, undo, workflows, plug-in algorithms and middleware are everywhere in real applications, and these patterns are the standard, well-understood ways to build them without tangled conditionals.',
      problem: 'Vary behaviour, react to events and route requests without hard-wiring who calls whom.',
      where: 'UI event listeners and reactive streams (observer), editors and transactions (command), payment and pricing rules (strategy), order and ticket workflows (state), frameworks’ lifecycle hooks (template method), collections and generators (iterator), HTTP middleware and support escalation (chain).',
      happens: 'Identify what varies (algorithm, listeners, request, state, step, traversal, handler) → put it behind an interface → let the context delegate → test each part alone.',
      model: '<b>A restaurant again:</b> the waiter writes your order on a ticket (command) that the kitchen can queue or cancel. Diners who asked to be told when their table is ready get a buzz (observer). The day’s pricing rule (lunch, happy hour) is swapped at the till (strategy). Complaints go to the waiter, then the manager, then the owner (chain).',
      outcomes: ['Explain strategy, observer, command, state, template method, iterator and chain of responsibility.', 'Trace undo/redo stacks.', 'Implement a state machine that rejects invalid events.', 'Count notifications in a publish–subscribe system.', 'Contrast strategy with state and template method.', 'Choose a pattern for a behavioural problem.']
    },
    B: {
      title: 'The undo button that lied',
      story: 'A small diagramming app stored undo as “the previous text” in a single variable. Users who undid twice found the second undo did nothing, and redo sometimes resurrected text they had overwritten. The fix was the command pattern: every edit became an object with execute and undo, pushed on a stack. Undo popped one and pushed it on a redo stack; any new edit cleared the redo stack. Multi-level undo worked immediately, and the same command objects were later logged to support collaborative editing.',
      life: [['🎫', 'Order tickets in a kitchen', 'Command.'], ['🔔', 'Table-ready buzzers', 'Observer.'], ['💳', 'Pricing rule of the day', 'Strategy.'], ['🚦', 'Traffic light phases', 'State.'], ['📞', 'Support escalation tiers', 'Chain.']],
      tech: [['DOM addEventListener / RxJS', 'Observer', ''], ['Editor undo stacks', 'Command', ''], ['Express / ASP.NET middleware', 'Chain', ''], ['Python generators', 'Iterator', '']],
      map: [['Ticket', 'Command object', ''], ['Buzzer list', 'Observers', ''], ['Pricing card', 'Strategy', ''], ['Escalation tier', 'Handler', '']],
      reality: 'Many languages now build these patterns in: first-class functions make strategies trivial, generators are iterators, and event emitters are observers.'
    },
    C: {
      intro: 'Delegate the part that varies.',
      math: `<div class="formula">strategy: cost = s.cost(parcel), s ∈ {flat, weight, distance, express}</div>
        <div class="formula">observer: notifications = Σ over events of |subscribers at that time| · command: undo ⇄ redo, new command ⇒ redo := ∅</div>
        <div class="formula">state: next = δ(state, event) or reject · chain: first handler with amount ≤ limit</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Who decides?', desc: 'Behaviour moves out of conditionals into objects.',
        nodes: [['c', 10, 80, 160, 60, 'Context', 'delegates', 'slate'], ['s', 250, 0, 180, 50, 'Strategy', 'which algorithm', 'blue'], ['o', 250, 85, 180, 50, 'Observer', 'who is told', 'green'], ['cm', 250, 170, 180, 50, 'Command', 'what to do / undo', 'amber'], ['st', 520, 0, 180, 50, 'State', 'how to react now', 'purple'], ['t', 520, 85, 180, 50, 'Template method', 'which step varies', 'red'], ['ch', 520, 170, 180, 50, 'Chain', 'who handles it', 'teal'], ['it', 800, 85, 180, 50, 'Iterator', 'what comes next', 'slate']],
        edges: [['c', 's', ''], ['c', 'o', ''], ['c', 'cm', ''], ['c', 'st', ''], ['c', 't', ''], ['c', 'ch', ''], ['t', 'it', '']]
      },
      legend: [['blue', 'Interchangeable algorithm'], ['green', 'Event fan-out'], ['amber', 'Request as object'], ['purple', 'Behaviour per state'], ['teal', 'Handler pipeline']]
    },
    D: {
      intro: 'Each pattern runs as working code. Quote parcels with four shipping strategies, watch a weather station notify a changing set of observers, and step an editor through typing, deleting, undoing and redoing with both stacks visible. Then send events to a document workflow and see illegal ones rejected, follow a template-method importer and a lazy tree iterator, and route expenses up an approval chain. The sliders set the parcel weight and the expense amount.',
      whatif: 'Raise the expense to exactly $5 000. Who approves it? What if the manager’s limit check used < instead of ≤?',
      reality: 'Reactive UI frameworks are observer at scale; undo in professional tools is command plus memento snapshots.'
    },
    E: [
      ['Strategy', 'Swap the cost algorithm.', 'No if-chains.', 'A: $6.00 / $2.75 / $1.48', 'Parcel', 'Cost', 'Events.'],
      ['Observer', 'Notify subscribers.', 'Loose coupling.', '9 notifications', 'Reading', 'Updates', 'Requests.'],
      ['Command', 'Edits as objects.', 'Undo/redo.', 'final text “Hello!”', 'Edit', 'Stacks', 'States.'],
      ['State', 'Behaviour per state.', 'Valid transitions.', '3 of 10 rejected', 'Event', 'Next state', 'Steps.'],
      ['Template / Iterator', 'Fixed skeleton; lazy walk.', 'Reuse, laziness.', 'CSV 3/5 valid; 3 of 10 keys', 'Data', 'Rows / keys', 'Routing.'],
      ['Chain', 'Pass until handled.', 'Escalation.', '$12 000 → Director', 'Request', 'Handler', 'Apply.']
    ],
    F: [
      { term: 'Strategy', alias: ['strategy', 'strategy pattern', 'policy'], def: 'Interchangeable algorithms behind one interface.', purpose: 'Vary behaviour at runtime.', how: 'Context holds a strategy.', example: 'Shipping cost.', related: 'State', deep: '<p>With first-class functions, a strategy can be just a function.</p>' },
      { term: 'Observer', alias: ['observer', 'publish subscribe', 'pub/sub', 'listener', 'event listener'], def: 'Subject notifies registered observers.', purpose: 'One-to-many updates.', how: 'subscribe / notify / unsubscribe.', example: 'Weather displays.', related: 'Mediator', deep: '<p>Push sends data; pull lets observers query.</p>' },
      { term: 'Command', alias: ['command', 'command pattern', 'undo', 'redo'], def: 'Request as an object with execute/undo.', purpose: 'Undo, queues, logs.', how: 'Undo and redo stacks.', example: 'Type("Hello").', related: 'Memento', deep: '<p>New commands clear the redo stack.</p>' },
      { term: 'State', alias: ['state', 'state pattern', 'state machine'], def: 'Behaviour delegated to a state object.', purpose: 'Replace status conditionals.', how: 'Transition table or classes.', example: 'Draft → Review → Published.', related: 'Strategy', deep: '<p>States choose the next state; strategies are chosen by clients.</p>' },
      { term: 'Template method', alias: ['template method', 'hook method'], def: 'Base class fixes steps; subclasses fill some.', purpose: 'Reuse a skeleton.', how: 'Abstract or hook methods.', example: 'Importer parse().', related: 'Strategy', deep: '<p>Inheritance-based; strategy is the composition-based alternative.</p>' },
      { term: 'Iterator', alias: ['iterator', 'generator', 'lazy iteration'], def: 'Sequential access without exposing structure.', purpose: 'Uniform traversal.', how: 'next() / for…of.', example: 'In-order BST generator.', related: 'Composite', deep: '<p>Lazy iterators can stop early.</p>' },
      { term: 'Chain of responsibility', alias: ['chain of responsibility', 'middleware', 'handler chain'], def: 'Pass request along handlers until handled.', purpose: 'Decouple sender from receiver.', how: 'Each handler: handle or forward.', example: 'Approval limits.', related: 'Decorator', deep: '<p>Middleware may also act and forward.</p>' }
    ],
    G: function () {
      const P = VCS.dpat, ob = P.observerDemo(), ed = P.editorDemo(), st = P.runStates(), csv = P.importer('csv', P.CSV), js = P.importer('json', P.JSONIN), it = P.takeLazy([50, 30, 70, 20, 40, 60, 80, 35, 45, 65], 3);
      const quotes = P.PARCELS.map(p => [p.id, Object.keys(P.STRATS).map(k => P.STRATS[k].cost(p)), P.cheapest(p)]);
      return {
        intro: 'Run each pattern on a small scenario.',
        steps: [
          ['Strategy', `<div class="calc">${quotes.map(([id, c, b]) => `${id}: ${c.map(v => '$' + v.toFixed(2)).join(' / ')} → cheapest ${b[0]}`).join('<br>')}</div>`],
          ['Observer', `<div class="calc">${ob.steps.map(([e, n]) => `${e} (${n})`).join(' → ')}; ${ob.sent} notifications; alarm saw ${ob.shown.alarm.join(', ')}</div>`],
          ['Command', `<div class="calc">${ed.trace.map(t => `${t.note} → “${t.text}”`).join('<br>')}</div>`],
          ['State', `<div class="calc">${st.trace.map(t => `${t.e}${t.ok ? '→' + t.to : ' ✗'}`).join(', ')}; final ${st.final}, ${st.rejected} rejected</div>`],
          ['Template method', `<div class="calc">CSV: ${csv.steps.join(' → ')}<br>JSON: ${js.steps.join(' → ')}</div>`],
          ['Iterator', `<div class="calc">first 3 of 10 keys in order: ${it.out.join(', ')} (${it.touched} produced)</div>`],
          ['Chain', `<div class="calc">${[120, 800, 5000, 12000, 75000].map(a => `$${a} → ${P.approve(a).who}`).join(' · ')}</div>`]
        ],
        result: '<p>In every case the varying part (formula, listener list, edit, state, step, traversal, approver) lives in its own object.</p>',
        interpret: 'The patterns replace growing conditionals with objects you can add, test and swap independently.',
        tryit: ['Observer: 3 subscribers, 5 events, one unsubscribes after event 2. Notifications?', '<div class="calc">3·2 + 2·3 = <span class="hl">12</span></div>'],
        verify: { q: quotes.map(([, c]) => c), best: quotes.map(([, , b]) => b[0]), sent: ob.sent, alarm: ob.shown.alarm, text: ed.text, stacks: [ed.trace[4].undo.length, ed.trace[4].redo.length], final: st.final, rej: st.rejected, csv: csv.saved.length, json: js.saved.length, it: it.out, chain: [120, 800, 5000, 12000, 75000].map(a => P.approve(a).who) }
      };
    },
    H: {
      tables: [
        { title: 'Shipping quotes ($)', head: ['Parcel (kg, km)', 'Flat', 'Weight', 'Distance', 'Express'], rows: [['A (0.5, 12)', '6.00', '2.75', '1.48', '6.20'], ['B (3.2, 40)', '6.00', '6.80', '2.60', '10.84'], ['C (8, 150)', '6.00', '14.00', '7.00', '22.10'], ['D (1.1, 300)', '6.00', '3.65', '13.00', '21.32']] },
        { title: 'Similar shapes, different intent', head: ['Pair', 'Difference'], rows: [['Strategy vs State', 'Client picks strategy; states pick the next state'], ['Strategy vs Template method', 'Composition vs inheritance'], ['Chain vs Decorator', 'Chain may stop; decorators always delegate'], ['Observer vs Mediator', 'Broadcast vs central coordinator']] },
        { title: 'Document workflow transitions', head: ['State', 'Allowed events'], rows: [['Draft', 'edit, submit'], ['Review', 'approve, reject'], ['Published', 'archive, unpublish'], ['Archived', '— (final)']] }
      ],
      choose: { options: ['Strategy', 'Observer', 'Command', 'State'], questions: [['Several tax rules chosen per country', [3, 0, 0, 1], [1, 0, 0, 0], 'Interchangeable.'], ['Refresh 3 widgets when data changes', [0, 3, 0, 0], [0, 1, 0, 0], 'Fan-out.'], ['Multi-level undo in an editor', [0, 0, 3, 0], [0, 0, 1, 0], 'Stacks.'], ['Order can only ship after payment', [0, 0, 0, 3], [0, 0, 0, 1], 'Transitions.']] }
    },
    I: {
      adv: [['No conditional sprawl', 'Objects replace ifs.'], ['Open for extension', 'Add a strategy/observer.'], ['Testable pieces', 'Each behaviour alone.'], ['Undo/logging', 'Commands are data.']],
      dis: [['Indirection', 'Harder to follow flow.'], ['Hidden coupling', 'Observer chains.'], ['Leaks', 'Forgotten subscriptions.']],
      lim: [['Overkill for 2 cases', 'An if is fine.'], ['Ordering issues', 'Observers notified in some order.'], ['Language features overlap', 'Functions, generators.']],
      apps: [['GUIs', ''], ['Editors', ''], ['Workflows', ''], ['Middleware', '']]
    },
    J: {
      defs: [['Observer', `Subject ${kw('notifies')} all registered observers of changes.`], ['Command', `Encapsulates a request as an ${kw('object')} (supports undo).`], ['State', `Object ${kw('changes behaviour')} when its internal state changes.`]],
      two: [['Why does a new command clear the redo stack?', '<p>Redo history no longer applies to the changed document.</p>'], ['Strategy vs state?', '<p>Who chooses the behaviour.</p>'], ['Risk of observer?', '<p>Leaks, cascades, ordering.</p>']],
      five: [['Trace undo/redo for a sequence of edits.', '<p>Stacks.</p>'], ['Design a state machine for an order workflow.', '<p>States, events, rejections.</p>']],
      ten: [['Explain behavioural design patterns with examples, structures and trade-offs.', '<p>Full answer.</p>']],
      numerical: [['Notifications: 2 observers × 3 events?', '<div class="calc"><span class="hl">6</span></div>'], ['Approver for $5 000 (limits 500/5 000/50 000)?', '<div class="calc"><span class="hl">Manager</span></div>'], ['Weight strategy 2 + 1.5·kg for 4 kg?', '<div class="calc"><span class="hl">$8.00</span></div>']],
      marks: '<ul class="mb-0"><li>Patterns: 5.</li><li>Traces: 3.</li><li>Trade-offs: 2.</li></ul>',
      keywords: ['behavioural pattern', 'strategy', 'observer', 'publish–subscribe', 'command', 'undo stack', 'redo stack', 'state', 'transition', 'template method', 'hook', 'iterator', 'generator', 'chain of responsibility', 'middleware']
    },
    K: [
      { t: 'mcq', q: 'Which pattern makes multi-level undo straightforward?', o: ['Command', 'Observer', 'Iterator', 'Singleton'], a: 0, why: 'Objects with undo().', no: [null, 'Events.', 'Traversal.', 'Instances.'] },
      { t: 'num', q: 'A subject has 3 observers for 2 events, then 2 observers for 2 more events. Notifications?', a: 10, tol: 0, why: '6 + 4.' },
      { t: 'tf', q: 'True or false: executing a new command after an undo keeps the redo stack.', a: false, why: 'It is cleared.' },
      { t: 'tf', q: 'True or false: in the state pattern the current state decides the next state.', a: true, why: 'Unlike strategy.' },
      { t: 'fill', q: 'Passing a request along handlers until one deals with it is the chain of ____ pattern.', a: ['responsibility'], why: 'Chain of responsibility.' },
      { t: 'num', q: 'Weight strategy cost = 2 + 1.5·kg. Cost for 3.2 kg?', a: 6.8, tol: 0.001, why: '2 + 4.8.' },
      { t: 'mcq', q: 'An importer base class fixes open → parse → validate → save and subclasses override parse(). Pattern?', o: ['Template method', 'Strategy', 'Observer', 'Proxy'], a: 0, why: 'Skeleton with hooks.', no: [null, 'Composition-based.', 'Events.', 'Access.'] },
      { t: 'match', q: 'Match the pattern to its question.', o: [['Strategy', 'Which algorithm?'], ['Observer', 'Who needs to know?'], ['State', 'How to react right now?'], ['Chain', 'Who will handle it?']], why: 'Questions.' },
      { t: 'scn', q: 'Order-status code has the same if (status === …) block in 8 methods, and a new status means editing all 8. Best pattern?', o: ['State', 'Singleton', 'Facade', 'Prototype'], a: 0, why: 'One class per status.', no: [null, 'Instances.', 'Simplifies access.', 'Cloning.'] },
      { t: 'order', q: 'Order an undo then redo.', o: ['Pop the top command from the undo stack', 'Call its undo()', 'Push it on the redo stack', 'Pop it from the redo stack', 'Call execute() and push it back on undo'], why: 'Two stacks.' }
    ],
    L: { scenario: 'Explain behavioural design patterns with examples.', model: '<p>“Behavioural patterns move varying behaviour into objects. Strategy puts interchangeable algorithms behind one interface: a checkout swaps flat, weight and distance pricing — a 0.5 kg parcel over 12 km costs $6.00, $2.75 or $1.48. Observer lets a subject notify subscribers; a station with changing subscribers sends nine notifications for four readings. Command wraps edits as objects with execute and undo, so undo and redo are two stacks and a new command clears redo. State gives each status its own behaviour: a document in Review rejects edit, and three of ten events are refused. Template method fixes an import skeleton while CSV and JSON override parse. Iterators traverse lazily, and chain of responsibility routes a $12 000 expense past the team lead and manager to the director. They replace conditionals with extensible objects, at the cost of indirection.”</p>', checklist: ['Strategy', 'Observer', 'Command stacks', 'State machine', 'Template method', 'Iterator', 'Chain', 'Trade-offs'] },
    M: {
      myths: [['Strategy and state are the same.', 'Who picks the behaviour differs.', ''], ['Undo just stores the previous value.', 'Multi-level needs a stack of commands or snapshots.', ''], ['Observers are free.', 'Leaks and cascades.', ''], ['Every if should become a pattern.', 'Only growing, repeated ones.', ''], ['Chain of responsibility always reaches the end.', 'It stops at the first handler.', '']],
      sheet: { def: 'Put the varying behaviour in its own object.', flow: 'what varies → interface → context delegates → test parts', points: ['Strategy: pick algorithm.', 'Observer: subscribe/notify.', 'Command: undo/redo stacks.', 'State: δ(state, event).', 'Template: fixed skeleton.', 'Chain: first capable handler.'], keywords: ['strategy', 'observer', 'command', 'state'], formula: 'new command ⇒ redo := ∅' }
    }
  });
})();
