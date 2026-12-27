/* VisualCS content — creational and structural design patterns as working objects: factory method and abstract factory, builder with validation, singleton, prototype with shallow versus deep copies, adapter, decorator stacking prices, composite folder sizes, facade and a caching proxy, each with the problem it solves and its cost (sections A–M). Simulation: js/viz/creational-structural-patterns.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('creational-structural-patterns', {
    tagline: 'Patterns are named, reusable answers to recurring design problems. <b>Creational</b> patterns control how objects are made: factory, abstract factory, builder, singleton and prototype. <b>Structural</b> patterns control how objects fit together: adapter, decorator, composite, facade and proxy. Every one runs here. A tea with three <b>decorators</b> costs $4.25. A <b>composite</b> folder totals 234 KB. A caching <b>proxy</b> answers 10 requests with only 4 real calls.',
    A: {
      what: '<p>A <b>design pattern</b> names a problem, a solution structure and its trade-offs. The classic catalogue groups 23 patterns into creational, structural and behavioural. Patterns are a shared vocabulary: “wrap it in a decorator” says a lot in five words.</p><p><b>Creational patterns</b> separate creating an object from using it:</p><ul><li><b>Factory method / simple factory</b>: callers ask for “a hexagon” and a factory chooses the class. New types register with the factory and callers stay unchanged.</li><li><b>Abstract factory</b>: one factory creates a whole <i>family</i> of related objects (light-theme button, checkbox and dialog). Mixing families becomes impossible by construction.</li><li><b>Builder</b>: assemble a complex object step by step with a fluent interface, then <code>build()</code> validates it and returns an immutable result. A builder with method GET plus a JSON body and no URL fails with 2 errors instead of creating a broken request.</li><li><b>Singleton</b>: exactly one instance with global access. Five modules asking for the config share 1 object, not 5. It is convenient but is <b>hidden global state</b>: tests interfere with each other, and a change made by one module is seen by all. Prefer passing one instance explicitly.</li><li><b>Prototype</b>: create objects by cloning an existing one. A <b>shallow</b> copy shares nested arrays, so adding a line to the clone also changes the template. A <b>deep</b> copy does not.</li></ul><p><b>Structural patterns</b> compose objects into larger structures:</p><ul><li><b>Adapter</b>: make an incompatible interface fit. A legacy sensor reading 98.6 °F is used through a celsius() interface as 37 °C.</li><li><b>Decorator</b>: wrap an object in another with the same interface to add behaviour, and stack wrappers freely. Green tea $2.50 + oat milk $0.40 + pearls $0.60 + extra shot $0.75 = <b>$4.25</b>. Five add-ons need 5 decorator classes instead of 2⁵ = 32 subclasses.</li><li><b>Composite</b>: treat a single item and a group the same way. size() on a file returns its size; on a folder it sums its children. The project tree totals 234 KB over 7 files.</li><li><b>Facade</b>: one simple entry point to a complex subsystem. watch(film) makes 7 calls to lights, projector, amplifier and player.</li><li><b>Proxy</b>: a stand-in with the same interface that controls access (caching, lazy loading, permissions, remote calls). 10 weather lookups for 4 cities reach the slow service only 4 times.</li></ul>',
      why: 'These patterns appear throughout frameworks and libraries — React components are composites, Java I/O streams are decorators, ORMs use proxies for lazy loading — so recognising them makes unfamiliar code readable and gives a vocabulary for design discussions.',
      problem: 'Create objects flexibly and assemble them into larger structures without tangling callers to concrete classes.',
      where: 'UI toolkits (abstract factory, composite), HTTP clients (builder), stream libraries (decorator), API gateways and caches (proxy, facade), legacy integration (adapter), configuration (singleton).',
      happens: 'Spot the forces (varying types, many optional parts, incompatible interfaces, part–whole trees, costly objects) → pick the pattern → implement with interfaces → check the trade-off (more classes, indirection).',
      model: '<b>A café:</b> the menu board is a <b>factory</b> (“one flat white” – the barista picks the method). Toppings are <b>decorators</b> on the drink. A travel plug <b>adapter</b> makes a foreign charger fit. The front counter is a <b>facade</b> over the kitchen. The pastry case is a <b>proxy</b> for the oven: if a croissant is already there, no baking is needed.',
      outcomes: ['Explain what a design pattern is and the three classic groups.', 'Apply factory, abstract factory and builder.', 'Explain the risks of singletons and shallow prototypes.', 'Use adapter, decorator and composite with examples.', 'Distinguish facade from proxy.', 'Judge when a pattern adds more cost than value.']
    },
    B: {
      title: 'Thirty-two kinds of tea',
      story: 'A bubble-tea shop’s ordering app began with a class per drink: GreenTea, GreenTeaWithMilk, GreenTeaWithMilkAndPearls… Every new topping doubled the number of classes, and a price change for oat milk had to be made in sixteen places. A developer rewrote toppings as decorators — each one wraps a drink, adds its price and appends its name. Five toppings became five small classes that stack in any order, and the menu team could add a topping without touching the others.',
      life: [['🧋', 'Toppings on a drink', 'Decorator.'], ['🔌', 'Travel plug adapter', 'Adapter.'], ['📁', 'Folders inside folders', 'Composite.'], ['🛎️', 'Hotel concierge', 'Facade.'], ['🪪', 'Receptionist checking ID first', 'Proxy.']],
      tech: [['java.io streams', 'Decorators', ''], ['React component tree', 'Composite', ''], ['ORM lazy loading', 'Proxy', ''], ['HTTP client builders', 'Builder', '']],
      map: [['Topping', 'Decorator', ''], ['Plug adapter', 'Adapter', ''], ['Folder', 'Composite', ''], ['Concierge', 'Facade', '']],
      reality: 'Patterns describe solutions that experienced developers kept reinventing; the catalogue gave them names, which is why code reviews can say “use a builder here”.'
    },
    C: {
      intro: 'Create, then compose.',
      math: `<div class="formula">decorator: cost(d) = cost(inner) + Δ · subclasses avoided: 2ᵏ → k</div>
        <div class="formula">composite: size(folder) = Σ size(child) · size(file) = bytes</div>
        <div class="formula">caching proxy: real calls = distinct keys (within TTL) · hit rate = 1 − real/requests</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Two families', desc: 'Creational patterns decide what gets made; structural patterns decide how it fits.',
        nodes: [['cr', 10, 80, 160, 60, 'Creational', 'how objects are made', 'blue'], ['f', 230, 0, 170, 50, 'Factory', 'choose a class', 'blue'], ['b', 230, 85, 170, 50, 'Builder', 'step by step', 'blue'], ['s', 230, 170, 170, 50, 'Singleton / Prototype', 'one / clone', 'blue'], ['st', 500, 80, 160, 60, 'Structural', 'how objects fit', 'green'], ['a', 720, 0, 170, 50, 'Adapter', 'convert interface', 'green'], ['d', 720, 85, 170, 50, 'Decorator', 'wrap + add', 'amber'], ['c', 920, 0, 170, 50, 'Composite', 'tree of same type', 'purple'], ['p', 920, 85, 170, 50, 'Proxy / Facade', 'control / simplify', 'red']],
        edges: [['cr', 'f', ''], ['cr', 'b', ''], ['cr', 's', ''], ['st', 'a', ''], ['st', 'd', ''], ['st', 'c', ''], ['st', 'p', '']]
      },
      legend: [['blue', 'Creational'], ['green', 'Structural'], ['amber', 'Same interface, more behaviour'], ['purple', 'Part–whole'], ['red', 'Stand-in / simplifier']]
    },
    D: {
      intro: 'Each pattern runs as working code. A factory and abstract factory produce shapes and themed widget families, a builder assembles and validates a request, and singletons and prototypes show their side effects. Then an adapter converts readings, decorators stack prices layer by layer, a composite sums a folder tree, a facade expands into subsystem calls, and a caching proxy counts hits and misses. The sliders set the number of decorators and the proxy cache lifetime.',
      whatif: 'Give the proxy a cache lifetime of 2 requests. How many real calls does it make now, and why might stale data still be acceptable?',
      reality: 'Frameworks often hide these patterns: dependency-injection containers act as factories and singletons, and middleware chains are decorators.'
    },
    E: [
      ['Factory', 'Create by name or family.', 'Decouple creation.', 'hexagon(1) area 2.598', 'Kind', 'Object', 'Build.'],
      ['Builder', 'Step-by-step + validate.', 'Complex objects.', 'GET + body → 2 errors', 'Steps', 'Immutable object', 'Share.'],
      ['Singleton / Prototype', 'One instance / clone.', 'Control instances.', '5 → 1; shallow leak', 'Requests', 'Instance', 'Adapt.'],
      ['Adapter / Decorator', 'Convert; wrap and add.', 'Fit and extend.', '98.6 °F → 37 °C; $4.25', 'Object', 'Wrapped', 'Trees.'],
      ['Composite', 'Uniform part–whole.', 'Recursive totals.', '234 KB, 7 files', 'Tree', 'Total', 'Simplify.'],
      ['Facade / Proxy', 'One door; stand-in.', 'Simplify, control.', '7 calls → 1; 4 real of 10', 'Client', 'Subsystem', 'Behaviour.']
    ],
    F: [
      { term: 'Design pattern', alias: ['design pattern', 'design patterns', 'gof', 'gang of four'], def: 'Named reusable solution to a recurring design problem.', purpose: 'Shared vocabulary.', how: 'Problem, structure, consequences.', example: 'Decorator.', related: 'Anti-pattern', deep: '<p>The classic catalogue has 23 patterns in three groups.</p>' },
      { term: 'Factory', alias: ['factory', 'factory method', 'simple factory', 'abstract factory'], def: 'Object that decides which class to instantiate.', purpose: 'Decouple callers from concrete classes.', how: 'Registry or subclass hook.', example: 'makeShape("hexagon").', related: 'Builder', deep: '<p>Abstract factory makes consistent families.</p>' },
      { term: 'Builder', alias: ['builder', 'builder pattern', 'fluent builder'], def: 'Assemble a complex object step by step.', purpose: 'Readable construction, validation.', how: 'Chained setters, build().', example: 'HTTP request.', related: 'Factory', deep: '<p>Avoids telescoping constructors.</p>' },
      { term: 'Singleton', alias: ['singleton'], def: 'Exactly one instance with global access.', purpose: 'Shared resource.', how: 'Lazy static instance.', example: 'Config.', related: 'Dependency injection', deep: '<p>Hidden global state; hard to test.</p>' },
      { term: 'Adapter', alias: ['adapter', 'wrapper'], def: 'Converts one interface into another.', purpose: 'Integrate legacy code.', how: 'Wrap and translate.', example: '°F → °C.', related: 'Facade', deep: '<p>Object adapters use composition; class adapters inheritance.</p>' },
      { term: 'Decorator', alias: ['decorator', 'decorator pattern'], def: 'Wrapper with the same interface that adds behaviour.', purpose: 'Combine features freely.', how: 'Delegate then add.', example: 'Toppings.', related: 'Proxy', deep: '<p>Order of wrapping can matter.</p>' },
      { term: 'Composite', alias: ['composite', 'composite pattern', 'part-whole'], def: 'Leaves and groups share one interface.', purpose: 'Recursive structures.', how: 'Group delegates to children.', example: 'Folder sizes.', related: 'Iterator', deep: '<p>UI trees and scene graphs are composites.</p>' }
    ],
    G: function () {
      const P = VCS.dpat, hex = P.makeShape('hexagon', 1).area(), ok = new P.RequestBuilder().url('https://api.example.com/orders').query('status', 'open').header('Accept', 'json').timeout(10).build(), bad = new P.RequestBuilder().method('GET').json({ a: 1 }).build();
      const sg = P.singletonDemo(), pr = P.prototypeDemo(), c = new P.CelsiusAdapter(new P.LegacySensor(98.6)).celsius(), dec = P.decorate(P.BASE, ['milk', 'pearls', 'shot']), fa = P.facadeDemo(), px = P.proxyDemo();
      return {
        intro: 'Run each pattern on a small example.',
        steps: [
          ['Factory', `<div class="calc">makeShape("hexagon", 1).area() = ${hex.toFixed(3)}; dark theme family consistent: ${P.consistent(P.buildScreen(P.THEMES.dark))}</div>`],
          ['Builder', `<div class="calc">ok → ${ok.req.full}; bad → ${bad.errs.join('; ')}</div>`],
          ['Singleton', `<div class="calc">5 requests: ${sg.plainCreated} instances without, ${sg.singletonCreated} with; a change by one module is seen by all (“${sg.seen}”)</div>`],
          ['Prototype', `<div class="calc">template lines after cloning: shallow ${pr.shallowLeak} (leaked), deep ${pr.deepLeak}</div>`],
          ['Adapter', `<div class="calc">98.6 °F → ${c} °C</div>`],
          ['Decorator', `<div class="calc">${dec.chain.map(x => `$${x.cost.toFixed(2)}`).join(' → ')} = ${dec.desc}</div>`],
          ['Composite', `<div class="calc">size(project) = ${P.size(P.TREE)} KB over ${P.count(P.TREE)} files</div>`],
          ['Facade / Proxy', `<div class="calc">watch() → ${fa.calls.length} subsystem calls; proxy: ${px.total} requests, ${px.real} real calls, ${px.hits} cache hits</div>`]
        ],
        result: '<p>Each pattern changes how much the caller must know: a name instead of a class, one call instead of seven, one interface for files and folders.</p>',
        interpret: 'The cost is extra types and indirection; use a pattern when its force (variation, optional parts, incompatibility, trees, expensive access) is really present.',
        tryit: ['Subclasses needed for every combination of 6 toppings?', '<div class="calc">2⁶ = <span class="hl">64</span> (vs 6 decorators)</div>'],
        verify: { hex: +hex.toFixed(4), okUrl: ok.req.full, bad: bad.errs.length, sg: [sg.plainCreated, sg.singletonCreated], pr: [pr.shallowLeak, pr.deepLeak], c, cost: dec.cost, size: P.size(P.TREE), files: P.count(P.TREE), fa: fa.calls.length, px: [px.real, px.hits] }
      };
    },
    H: {
      tables: [
        { title: 'Creational patterns', head: ['Pattern', 'Use when', 'Watch out'], rows: [['Factory method', 'Type chosen at runtime', 'Registry upkeep'], ['Abstract factory', 'Consistent families', 'New product = edit all factories'], ['Builder', 'Many optional parts', 'Extra class'], ['Singleton', 'Truly one resource', 'Global state, tests'], ['Prototype', 'Costly setup, many similar', 'Shallow copies']] },
        { title: 'Structural patterns', head: ['Pattern', 'Interface', 'Intent'], rows: [['Adapter', 'Changes it', 'Make incompatible fit'], ['Decorator', 'Same', 'Add behaviour'], ['Proxy', 'Same', 'Control access'], ['Facade', 'New, simpler', 'Hide subsystem'], ['Composite', 'Same for leaf and group', 'Part–whole']] },
        { title: 'Decorator vs subclassing', head: ['Add-ons k', 'Subclasses (all combos)', 'Decorators'], rows: [['3', '8', '3'], ['5', '32', '5'], ['8', '256', '8']] }
      ],
      choose: { options: ['Builder', 'Decorator', 'Adapter', 'Proxy'], questions: [['Request with 12 optional settings', [3, 0, 0, 0], [1, 0, 0, 0], 'Step by step.'], ['Add logging and retries to a client, in any combination', [0, 3, 0, 1], [0, 1, 0, 0], 'Stackable.'], ['Use a vendor SDK with a different method signature', [0, 0, 3, 0], [0, 0, 1, 0], 'Convert.'], ['Cache results of a slow remote service', [0, 1, 0, 3], [0, 0, 0, 1], 'Control access.']] }
    },
    I: {
      adv: [['Shared vocabulary', 'Faster design talk.'], ['Proven structures', 'Known trade-offs.'], ['Loose coupling', 'Callers see interfaces.'], ['Flexible composition', 'Decorators, composites.']],
      dis: [['More classes', 'Indirection.'], ['Pattern-itis', 'Used without need.'], ['Hidden state', 'Singletons.']],
      lim: [['Language-dependent', 'Some are built in (closures, modules).'], ['Not algorithms', 'Structures, not solutions.'], ['Need judgment', 'Context decides.']],
      apps: [['UI toolkits', ''], ['I/O libraries', ''], ['API clients', ''], ['Caching layers', '']]
    },
    J: {
      defs: [['Decorator', `Wrapper with the ${kw('same interface')} that adds behaviour.`], ['Adapter', `Converts ${kw('one interface into another')}.`], ['Composite', `Treats ${kw('individual objects and groups')} uniformly.`]],
      two: [['Proxy vs decorator?', '<p>Both wrap; proxy controls access, decorator adds behaviour.</p>'], ['Why are singletons criticised?', '<p>Global state, hidden dependencies, testing.</p>'], ['Facade vs adapter?', '<p>Simplify many vs convert one.</p>']],
      five: [['Explain builder and abstract factory with examples.', '<p>Steps vs families.</p>'], ['Show how decorators avoid a class explosion.', '<p>2ᵏ vs k.</p>']],
      ten: [['Describe creational and structural design patterns with examples, structures and trade-offs.', '<p>Full answer.</p>']],
      numerical: [['Subclasses for all combos of 4 toppings?', '<div class="calc"><span class="hl">16</span></div>'], ['Tea $2.50 + $0.40 + $0.60 + $0.75?', '<div class="calc"><span class="hl">$4.25</span></div>'], ['Proxy: 10 requests, 4 distinct keys, no expiry — real calls?', '<div class="calc"><span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>Creational: 4.</li><li>Structural: 4.</li><li>Trade-offs: 2.</li></ul>',
      keywords: ['design pattern', 'creational', 'structural', 'factory method', 'abstract factory', 'builder', 'singleton', 'prototype', 'shallow copy', 'adapter', 'decorator', 'composite', 'facade', 'proxy', 'lazy loading']
    },
    K: [
      { t: 'mcq', q: 'Which pattern adds behaviour while keeping the same interface, stackable in any order?', o: ['Decorator', 'Adapter', 'Facade', 'Singleton'], a: 0, why: 'Wrappers.', no: [null, 'Changes interface.', 'New simpler interface.', 'Instances.'] },
      { t: 'num', q: 'How many subclasses would cover every combination of 5 optional toppings?', a: 32, tol: 0, why: '2⁵.' },
      { t: 'tf', q: 'True or false: a shallow clone shares nested objects with its prototype.', a: true, why: 'Only the top level is copied.' },
      { t: 'tf', q: 'True or false: a facade changes the behaviour of the subsystem it hides.', a: false, why: 'It only simplifies access.' },
      { t: 'fill', q: 'A ____ lets a legacy class with an incompatible interface be used where a new interface is expected.', a: ['adapter'], why: 'Adapter.' },
      { t: 'num', q: 'A folder holds files of 42, 18, 9 and 14 KB. What does size() return?', a: 83, tol: 0, why: 'Sum of children.' },
      { t: 'mcq', q: 'Which pattern guarantees that a light button is never paired with a dark dialog?', o: ['Abstract factory', 'Builder', 'Prototype', 'Proxy'], a: 0, why: 'Families.', no: [null, 'One object.', 'Clones.', 'Access.'] },
      { t: 'match', q: 'Match the pattern to its intent.', o: [['Builder', 'Construct step by step'], ['Composite', 'Part–whole trees'], ['Proxy', 'Control access'], ['Facade', 'Simplify a subsystem']], why: 'Intents.' },
      { t: 'scn', q: 'Tests pass alone but fail together because a shared Config object keeps changed values. Cause?', o: ['Singleton global state leaking between tests', 'Builder validation', 'A decorator order bug', 'Prototype deep copy'], a: 0, why: 'One shared instance.', no: [null, 'No.', 'No.', 'Deep copy isolates.'] },
      { t: 'order', q: 'Order a decorated drink’s cost() call.', o: ['Client calls cost() on the outer decorator', 'It calls cost() on the object it wraps', 'Calls reach the base drink', 'Base returns its price', 'Each layer adds its own price on the way out'], why: 'Delegation.' }
    ],
    L: { scenario: 'Explain creational and structural patterns with examples.', model: '<p>“Design patterns are named solutions to recurring problems. Creational patterns separate creation from use: a factory chooses the class from a name, an abstract factory makes consistent families such as themed widgets, a builder assembles a complex object step by step and validates it — a GET with a body and no URL fails with two errors — a singleton shares one instance but hides global state, and a prototype clones, where shallow copies leak shared nested data. Structural patterns compose objects: an adapter converts interfaces (98.6 °F to 37 °C), a decorator wraps with the same interface to add behaviour (tea $2.50 + three toppings = $4.25, k decorators instead of 2ᵏ subclasses), a composite treats files and folders alike (234 KB in total), a facade turns seven subsystem calls into one, and a proxy controls access — a cache answering ten requests with four real calls. Each adds classes, so use them when the force is real.”</p>', checklist: ['Pattern definition', 'Creational five', 'Structural five', 'Examples with numbers', 'Singleton risk', 'Shallow copy', 'Proxy vs decorator', 'Trade-offs'] },
    M: {
      myths: [['Patterns are code you copy.', 'They are structures you adapt.', ''], ['More patterns = better design.', 'Only where forces exist.', ''], ['Singleton is the safe way to share.', 'It is global state.', ''], ['Proxy and decorator are the same.', 'Same shape, different intent.', ''], ['Patterns only apply to Java.', 'They appear in every OO language and many functional ones.', '']],
      sheet: { def: 'Named reusable design solutions; creational vs structural.', flow: 'force → pattern → interfaces → trade-off check', points: ['Factory: choose class.', 'Builder: steps + validate.', 'Singleton: one, but global.', 'Decorator: k not 2ᵏ.', 'Composite: uniform tree.', 'Proxy: control; Facade: simplify.'], keywords: ['factory', 'builder', 'decorator', 'proxy'], formula: 'cost(d) = cost(inner) + Δ' }
    }
  });
})();
