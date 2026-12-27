/* VisualCS content — SOLID design principles measured on real code: single responsibility via LCOM4 cohesion, open–closed via change impact of switch-based versus polymorphic designs, Liskov substitution via a contract test, interface segregation via stub counts, and dependency inversion via instability and distance from the main sequence (sections A–M). Simulation: js/viz/solid-principles.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('solid-principles', {
    tagline: 'Five rules for classes that are easy to change. Each one here is <b>measured, not just stated</b>. A 7-method ReportManager splits into <b>3 cohesive parts</b> (LCOM4 = 3). Adding a shape touches <b>every switch</b> but <b>no existing class</b>. A Square fails the Rectangle contract (area 16, not 20). A fat printer interface forces <b>7 stub methods</b>. Inverting two dependencies moves the concrete classes from the “zone of pain” (D = 1) to D = 0.',
    A: {
      what: '<p><b>SOLID</b> is a set of five object-oriented design principles. They all aim to keep code <b>cohesive</b> (each part does one thing) and <b>loosely coupled</b> (parts depend on as little as possible), so that a change in one place does not ripple everywhere.</p><ul><li><b>S — Single Responsibility</b>: a class should have one reason to change. <b>LCOM4</b> measures this. Link two methods if they share a field or call each other, then count the connected groups. ReportManager has fields rows, filters, template, pageSize, smtpHost and outbox, and seven methods that fall into <b>3 groups</b>: data, PDF rendering and email. Split it into ReportData, PdfRenderer and EmailSender, each with LCOM4 = 1.</li><li><b>O — Open–Closed</b>: classes should be open for extension and closed for modification. A <code>switch (kind)</code> in each of k functions means a new shape edits all k. With polymorphism a new shape is one new class and existing code is untouched: totalArea() works for a Hexagon with no change. The trade-off is that adding a new <i>operation</i> is now the change that touches every class.</li><li><b>L — Liskov Substitution</b>: a subtype must work wherever its base type is expected. The contract “setWidth(5); setHeight(4) ⇒ area = 20” passes for Rectangle. A Square that keeps its sides equal gives <b>16</b>, so Square should not inherit from a mutable Rectangle.</li><li><b>I — Interface Segregation</b>: clients should not depend on methods they do not use. A Machine interface with print, scan, fax and staple forces BasicPrinter, OfficeCopier, AllInOne and ScannerApp to write <b>7 stub methods</b> between them. Small role interfaces (Printer, Scanner, Fax, Stapler) need none.</li><li><b>D — Dependency Inversion</b>: high-level policy should depend on abstractions, not on details. OrderService → MySqlOrderRepo becomes OrderService → OrderRepo ← MySqlOrderRepo. <b>Instability</b> I = Ce/(Ca + Ce) and the <b>distance from the main sequence</b> D = |A + I − 1| show the effect. Before, the concrete repositories are stable and concrete (I = 0, A = 0, D = 1: the zone of pain). After, the abstractions are stable (A = 1, I = 0) and the details are free to change (I = 1), so D = 0 throughout.</li></ul><p>The principles are heuristics, not laws. Over-applying them adds needless interfaces and indirection. They pay off where change is likely.</p>',
      why: 'Most software cost is change, and SOLID explains why some changes take minutes and others ripple through a codebase — with metrics you can compute to find the trouble spots.',
      problem: 'Structure classes so that new requirements mean adding code rather than editing and re-testing existing code.',
      where: 'Code reviews, refactoring, plug-in architectures, test seams with mocks, frameworks built on dependency injection (Spring, ASP.NET Core, NestJS).',
      happens: 'Spot a smell (god class, switch on type, broken subtype, fat interface, hard-wired dependency) → measure (LCOM4, change impact, contract test, stubs, I/D) → refactor (split, polymorphism, composition, role interfaces, inject abstractions) → re-measure.',
      model: '<b>A well-run kitchen:</b> each cook has one station (S). A new dish adds a recipe card without reorganising the kitchen (O). Any qualified chef can cover a shift (L). The pastry chef is not handed the grill manual (I). The head chef orders “a sauce”, not “the jar in the third drawer” (D).',
      outcomes: ['State the five SOLID principles with an example of each.', 'Compute LCOM4 and use it to split a class.', 'Compare change impact of switch-based and polymorphic designs.', 'Write a contract test that detects a Liskov violation.', 'Count stubs to justify interface segregation.', 'Use instability and distance from the main sequence to judge dependency direction.']
    },
    B: {
      title: 'The report class nobody wanted to touch',
      story: 'A small analytics team had one ReportManager class that loaded data, applied filters, rendered PDFs and emailed them. A change to the mail server settings broke PDF layout tests, because the tests built the whole class, and each fix risked another. Drawing the methods and the fields they used showed three islands with no links between them. Splitting along those islands gave three small classes; the email change then touched one file and its own tests, and the PDF renderer could be reused by a second product.',
      life: [['🍳', 'One cook per kitchen station', 'SRP.'], ['🔌', 'Plug in a new appliance without rewiring', 'OCP.'], ['🧑‍🍳', 'Any qualified chef can cover a shift', 'LSP.'], ['📋', 'Each job gets only its own checklist', 'ISP.'], ['🔋', 'Devices take “any AA battery”', 'DIP.']],
      tech: [['Dependency injection containers', 'DIP in practice', ''], ['Plug-in systems (IDE extensions)', 'OCP', ''], ['Static analysers (cohesion/coupling)', 'Metrics', ''], ['Mocks in unit tests', 'Need abstractions', '']],
      map: [['Kitchen station', 'Responsibility', ''], ['New appliance', 'New subclass', ''], ['Shift cover', 'Substitutable subtype', ''], ['Socket standard', 'Interface', '']],
      reality: 'Teams usually apply SOLID during refactoring, guided by pain: the class that changes for many reasons, or the switch statement edited in every release.'
    },
    C: {
      intro: 'Five principles, five measurements.',
      math: `<div class="formula">LCOM4 = number of connected components (methods linked by shared fields or calls) · ideal 1</div>
        <div class="formula">change impact: switch design — new variant edits k functions; OO design — new variant edits 0 (adds 1 class)</div>
        <div class="formula">I = Ce/(Ca + Ce) · A = abstract/total · D = |A + I − 1| (0 = main sequence)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'SOLID at a glance', desc: 'Each principle with its measurable symptom.',
        nodes: [['s', 10, 10, 200, 60, 'S: one reason to change', 'LCOM4 = 1', 'blue'], ['o', 230, 150, 200, 60, 'O: extend, don’t edit', 'edits per new variant', 'green'], ['l', 450, 10, 200, 60, 'L: substitutable', 'contract tests pass', 'amber'], ['i', 670, 150, 200, 60, 'I: small interfaces', 'zero stubs', 'purple'], ['d', 890, 10, 200, 60, 'D: depend on abstractions', 'D = |A + I − 1| ≈ 0', 'red']],
        edges: [['s', 'o', ''], ['o', 'l', ''], ['l', 'i', ''], ['i', 'd', '']]
      },
      legend: [['blue', 'Cohesion'], ['green', 'Extension'], ['amber', 'Subtyping'], ['purple', 'Interfaces'], ['red', 'Coupling']]
    },
    D: {
      intro: 'Each principle is run on real classes. Watch the ReportManager method–field graph fall into islands and split. Add a Hexagon to a switch-based and a polymorphic design and count the edits. Run the Rectangle contract test against a Square, count the stubs a fat interface forces on each client, and redraw an order service’s dependencies to see instability and distance change. The sliders set the number of operations and shape variants used in the change-impact comparison.',
      whatif: 'With 6 operations and 3 shapes, which design suffers more from adding a shape? Which suffers more from adding an operation?',
      reality: 'Static analysis tools compute these metrics across whole codebases and flag the classes worth refactoring first.'
    },
    E: [
      ['S: cohesion', 'Link methods by shared fields.', 'Find responsibilities.', 'LCOM4 = 3 → split', 'Class', 'Groups', 'Extend.'],
      ['O: change impact', 'Add a variant.', 'Edits vs additions.', 'switch: k edits; OO: 0', 'Design', 'Edits', 'Subtypes.'],
      ['L: contract test', 'Run base-class tests on subtypes.', 'Substitutability.', 'Square: area 16 ≠ 20', 'Subtype', 'Pass/fail', 'Interfaces.'],
      ['I: stubs', 'Count unused methods.', 'Interface size.', '7 stubs → 0', 'Clients', 'Stubs', 'Dependencies.'],
      ['D: direction', 'Point dependencies at abstractions.', 'Stable abstractions.', 'D: 1 → 0', 'Graph', 'I, A, D', 'Balance.'],
      ['Balance', 'Apply where change happens.', 'Avoid over-design.', 'interfaces only at seams', 'Change history', 'Design', 'Patterns.']
    ],
    F: [
      { term: 'Single responsibility', alias: ['srp', 'single responsibility principle', 'single responsibility'], def: 'One reason to change per class.', purpose: 'Contain change.', how: 'Split by cohesive groups.', example: 'ReportManager → 3 classes.', related: 'LCOM4', deep: '<p>“Reason to change” usually maps to one stakeholder or concern.</p>' },
      { term: 'LCOM4', alias: ['lcom', 'lcom4', 'lack of cohesion', 'cohesion'], def: 'Connected method groups via shared fields/calls.', purpose: 'Measure cohesion.', how: 'Union–find over methods.', example: '3 groups.', related: 'Single responsibility', deep: '<p>LCOM4 > 1 suggests the class can be split.</p>' },
      { term: 'Open–closed', alias: ['ocp', 'open closed principle', 'open-closed', 'open/closed'], def: 'Extend behaviour without editing existing code.', purpose: 'Safe extension.', how: 'Polymorphism, plug-ins.', example: 'Add Hexagon class.', related: 'Strategy', deep: '<p>Choose which axis (types or operations) should be easy to extend.</p>' },
      { term: 'Liskov substitution', alias: ['lsp', 'liskov substitution principle', 'liskov'], def: 'Subtypes honour the base contract.', purpose: 'Safe polymorphism.', how: 'Preconditions no stronger, postconditions no weaker.', example: 'Square vs Rectangle.', related: 'Contract test', deep: '<p>Immutable shapes avoid the problem.</p>' },
      { term: 'Interface segregation', alias: ['isp', 'interface segregation principle', 'fat interface', 'role interface'], def: 'Many small client-specific interfaces.', purpose: 'No forced stubs.', how: 'Split by role.', example: '7 stubs → 0.', related: 'Dependency inversion', deep: '<p>Stubs that throw are a sign of a fat interface.</p>' },
      { term: 'Dependency inversion', alias: ['dip', 'dependency inversion principle', 'dependency injection', 'inversion of control'], def: 'Depend on abstractions; details implement them.', purpose: 'Swap details, test with fakes.', how: 'Inject interfaces.', example: 'OrderRepo interface.', related: 'Instability', deep: '<p>Injection is the usual mechanism; the principle is about direction.</p>' },
      { term: 'Instability', alias: ['instability', 'main sequence', 'distance from main sequence', 'afferent coupling', 'efferent coupling'], def: 'I = Ce/(Ca + Ce); D = |A + I − 1|.', purpose: 'Judge dependency direction.', how: 'Count incoming/outgoing.', example: 'Concrete repo: D 1 → 0.', related: 'Dependency inversion', deep: '<p>Stable things should be abstract; concrete things should be unstable.</p>' }
    ],
    G: function () {
      const P = VCS.dpat, g = P.lcom4(P.GOD), parts = P.split(P.GOD).map(c => [c.name, P.lcom4(c).lcom4]), sh = P.shapes(), lsp = P.lspTest(), isp = P.isp(), d0 = P.distance(P.DEPS.before), d1 = P.distance(P.DEPS.after);
      const t0 = P.totalArea(sh), t1 = P.totalArea([...sh, new P.Hexagon(2)]);
      return {
        intro: 'Measure each principle on small but real classes.',
        steps: [
          ['S', `<div class="calc">ReportManager: ${Object.keys(P.GOD.methods).length} methods, LCOM4 = ${g.lcom4} (groups: ${g.comps.map(c => c.methods.join('+')).join(' | ')}) → ${parts.map(([n, l]) => `${n} (LCOM4 ${l})`).join(', ')}</div>`],
          ['O', `<div class="calc">areas ${sh.map(s => s.area().toFixed(3)).join(', ')} → total ${t0.toFixed(3)}; add Hexagon(2): total ${t1.toFixed(3)} with no edit to totalArea()</div>`],
          ['L', `<div class="calc">${lsp.map(r => `${r.name}: area ${r.area} ${r.pass ? 'passes' : 'FAILS'}`).join(' · ')}</div>`],
          ['I', `<div class="calc">${isp.rows.map(r => `${r.client}: ${r.stubs.length}`).join(' · ')} → ${isp.stubs} stubs</div>`],
          ['D', `<div class="calc">MySqlOrderRepo: I ${d0.MySqlOrderRepo.I}, A ${d0.MySqlOrderRepo.A}, D ${d0.MySqlOrderRepo.D} → I ${d1.MySqlOrderRepo.I}, D ${d1.MySqlOrderRepo.D}; OrderRepo (abstract): I ${d1.OrderRepo.I}, D ${d1.OrderRepo.D}</div>`]
        ],
        result: '<p>Every principle shows up as a number that changes when the design improves.</p>',
        interpret: 'Metrics point to where a principle is being broken; judgment decides whether fixing it is worth the extra classes.',
        tryit: ['A switch design has 5 operations. How many functions change when a new type is added?', '<div class="calc"><span class="hl">5</span></div>'],
        verify: { lcom: g.lcom4, parts: parts.map(p => p[1]), t0: +t0.toFixed(4), t1: +t1.toFixed(4), lsp: lsp.map(r => r.area), stubs: isp.stubs, d0: d0.MySqlOrderRepo.D, d1: d1.MySqlOrderRepo.D, ia: [d1.OrderRepo.I, d1.MySqlOrderRepo.I] }
      };
    },
    H: {
      tables: [
        { title: 'Principle → smell → fix', head: ['Principle', 'Smell', 'Measure', 'Fix'], rows: [['S', 'God class', 'LCOM4 > 1', 'Split class'], ['O', 'switch on type everywhere', 'Edits per new type', 'Polymorphism / strategy'], ['L', 'Subtype throws or surprises', 'Contract test fails', 'Composition, immutability'], ['I', 'Stub methods that throw', 'Stub count', 'Role interfaces'], ['D', 'new ConcreteThing() in policy', 'D far from 0', 'Inject abstractions']] },
        { title: 'Expression problem: what is cheap to add?', head: ['Design', 'New type', 'New operation'], rows: [['switch / functions', 'Edit every function', 'Add one function'], ['Class hierarchy', 'Add one class', 'Edit every class'], ['Visitor pattern', 'Edit every visitor', 'Add one visitor']] },
        { title: 'Order service dependencies', head: ['Module', 'Before I / D', 'After I / D'], rows: [['OrderService', '0.67 / 0.33', '0.67 / 0.33'], ['MySqlOrderRepo', '0 / 1', '1 / 0'], ['SmtpMailer', '0 / 1', '1 / 0'], ['OrderRepo (interface)', '—', '0 / 0']] }
      ],
      choose: { options: ['Split class (S)', 'Polymorphism (O)', 'Role interfaces (I)', 'Inject abstraction (D)'], questions: [['Class with 3 unrelated field groups', [3, 0, 0, 0], [1, 0, 0, 0], 'LCOM4 = 3.'], ['Same switch on payment type in 6 places', [0, 3, 0, 1], [0, 1, 0, 0], 'Types vary.'], ['Clients implement fax() by throwing', [0, 0, 3, 0], [0, 0, 1, 0], 'Fat interface.'], ['Unit tests need a real database', [0, 0, 1, 3], [0, 0, 0, 1], 'Inject a fake.']] }
    },
    I: {
      adv: [['Change stays local', 'Fewer ripples.'], ['Testable', 'Abstractions allow fakes.'], ['Reusable parts', 'Cohesive classes.'], ['Measurable', 'Metrics guide refactoring.']],
      dis: [['More types', 'Interfaces and classes.'], ['Indirection', 'Harder to trace.'], ['Over-engineering risk', 'Speculative abstraction.']],
      lim: [['Heuristics', 'Context matters.'], ['Metrics are proxies', 'Low LCOM4 ≠ good design.'], ['OO-centred', 'Functional code uses other tools.']],
      apps: [['Refactoring', ''], ['Code review', ''], ['Framework design', ''], ['Testing seams', '']]
    },
    J: {
      defs: [['SRP', `A class should have ${kw('one reason to change')}.`], ['LSP', `Subtypes must be ${kw('substitutable')} for their base types.`], ['DIP', `High-level modules depend on ${kw('abstractions')}, not details.`]],
      two: [['Why does Square break LSP?', '<p>setWidth/setHeight contract.</p>'], ['What does LCOM4 = 3 suggest?', '<p>Three responsibilities: split.</p>'], ['OCP trade-off?', '<p>New types easy, new operations harder.</p>']],
      five: [['Explain each SOLID principle with an example.', '<p>Five examples.</p>'], ['Refactor a god class using cohesion.', '<p>Groups → classes.</p>']],
      ten: [['Discuss SOLID with metrics that detect violations, refactorings that fix them, and the risks of over-applying them.', '<p>Full answer.</p>']],
      numerical: [['I with Ca = 2, Ce = 0?', '<div class="calc"><span class="hl">0</span></div>'], ['D for A = 0, I = 0?', '<div class="calc"><span class="hl">1</span></div>'], ['Stubs with 4-method interface and a 1-method client?', '<div class="calc"><span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>Principles: 5.</li><li>Examples/metrics: 3.</li><li>Trade-offs: 2.</li></ul>',
      keywords: ['SOLID', 'single responsibility', 'cohesion', 'LCOM4', 'open–closed', 'polymorphism', 'Liskov substitution', 'contract', 'interface segregation', 'role interface', 'dependency inversion', 'dependency injection', 'instability', 'abstractness', 'main sequence']
    },
    K: [
      { t: 'mcq', q: 'A Square subclass breaks a Rectangle contract test. Which principle is violated?', o: ['Liskov substitution', 'Single responsibility', 'Interface segregation', 'Open–closed'], a: 0, why: 'Not substitutable.', no: [null, 'About reasons to change.', 'About interface size.', 'About extension.'] },
      { t: 'num', q: 'Instability I = Ce/(Ca + Ce) for a module with Ca = 3, Ce = 1?', a: 0.25, tol: 0.001, why: '1/4.' },
      { t: 'tf', q: 'True or false: LCOM4 = 1 means every method is connected to every other through shared fields or calls.', a: true, why: 'One component.' },
      { t: 'tf', q: 'True or false: polymorphism makes adding a new operation to every type a one-file change.', a: false, why: 'New types are cheap; new operations touch every class.' },
      { t: 'fill', q: 'Depending on interfaces instead of concrete classes is the dependency ____ principle.', a: ['inversion'], why: 'DIP.' },
      { t: 'num', q: 'Distance from the main sequence D = |A + I − 1| for A = 0, I = 0?', a: 1, tol: 0, why: 'Zone of pain.' },
      { t: 'mcq', q: 'Clients implementing methods that just throw “not supported” signal a violation of…', o: ['interface segregation', 'Liskov only', 'open–closed', 'none'], a: 0, why: 'Fat interface (often LSP too).', no: [null, 'Also possible, but root is the interface.', 'No.', 'It is a smell.'] },
      { t: 'match', q: 'Match the principle to its fix.', o: [['S', 'Split the class'], ['O', 'Add a subclass, not an if'], ['I', 'Smaller role interfaces'], ['D', 'Inject an abstraction']], why: 'Fixes.' },
      { t: 'scn', q: 'OrderService creates a MySqlOrderRepo directly, so its unit tests need a database. Best change?', o: ['Introduce an OrderRepo interface and inject it', 'Make MySqlOrderRepo a singleton', 'Copy the repo code into the service', 'Mock MySQL’s network port'], a: 0, why: 'Dependency inversion lets tests pass a fake.', no: [null, 'Still concrete.', 'Worse coupling.', 'Fragile.'] },
      { t: 'order', q: 'Order a measured refactoring.', o: ['Notice the smell', 'Measure it', 'Refactor in small steps', 'Run the tests', 'Re-measure'], why: 'Process.' }
    ],
    L: { scenario: 'Explain SOLID and how you would show it matters.', model: '<p>“SOLID is five principles for code that changes cheaply. Single responsibility: one reason to change; LCOM4 counts connected method groups, and a ReportManager with LCOM4 = 3 splits into data, rendering and email classes. Open–closed: extend without editing; a new shape is one new class instead of edits to every switch, though new operations then touch every class. Liskov: subtypes must pass the base contract; setWidth(5), setHeight(4) gives 16 for a Square, so it should not inherit from a mutable Rectangle. Interface segregation: a four-method Machine interface forces seven stubs on clients; role interfaces remove them. Dependency inversion: policy depends on abstractions — with an OrderRepo interface the concrete repository moves from D = 1 to D = 0 on the main sequence. Apply them where change is likely, not everywhere.”</p>', checklist: ['Five principles', 'LCOM4', 'Change impact', 'Contract test', 'Stubs', 'I, A, D', 'Trade-offs', 'Avoid over-design'] },
    M: {
      myths: [['SOLID means every class needs an interface.', 'Only at seams that vary.', ''], ['Small classes are always better.', 'Cohesion, not size.', ''], ['A square is a rectangle, so inheritance is fine.', 'Not with mutable setters.', ''], ['OCP means never editing code.', 'Edits are fine; design the likely extension points.', ''], ['Dependency injection requires a framework.', 'A constructor parameter is enough.', '']],
      sheet: { def: 'Five principles for change-friendly classes.', flow: 'smell → measure → refactor → test → re-measure', points: ['S: LCOM4 = 1.', 'O: new type = new class.', 'L: contract tests on subtypes.', 'I: no stubs.', 'D: I = Ce/(Ca + Ce), D = |A + I − 1|.', 'Do not over-apply.'], keywords: ['cohesion', 'coupling', 'contract', 'abstraction'], formula: 'D = |A + I − 1|' }
    }
  });
})();
