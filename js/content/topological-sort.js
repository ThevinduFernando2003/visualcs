/* VisualCS content — topological sorting: directed acyclic graphs, Kahn's algorithm (in-degrees and a ready queue), the DFS method (reverse finishing order), cycle detection, counting valid orders, and earliest-start scheduling with the critical path (sections A–M). Simulation: js/viz/topological-sort.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('topological-sort', {
    tagline: 'A <b>topological order</b> lists the tasks of a dependency graph so that every task comes after everything it depends on. It exists exactly when the graph has <b>no cycle</b> (it is a DAG). <b>Kahn’s algorithm</b> repeatedly takes a task with no remaining prerequisites. The <b>DFS method</b> lists tasks in reverse order of finishing. Both run in O(V + E). For a 7-task release plan there are 5 valid orders, and the longest dependency chain gives an 11-day critical path.',
    A: {
      what: '<p>A <b>directed acyclic graph</b> (DAG) has directed edges and no directed cycle. An edge u → v means “u must come before v”. A <b>topological sort</b> is a linear order of the vertices in which every edge points forward.</p><ul><li><b>Kahn’s algorithm</b> counts each vertex’s <b>in-degree</b> (number of prerequisites). It puts every vertex with in-degree 0 in a ready set, then repeatedly removes one, appends it to the order and decrements its successors’ in-degrees. A successor whose count reaches 0 becomes ready.</li><li><b>The DFS method</b> runs depth-first search and lists vertices in <b>decreasing finish time</b>. A vertex finishes only after everything reachable from it has finished.</li></ul><p>If Kahn’s algorithm stops before outputting all V vertices, the rest lie on or behind a cycle. In the DFS method, a back edge reveals the cycle. A DAG usually has many valid orders. With durations attached, a pass in topological order gives each task’s <b>earliest start</b>, and the longest chain is the <b>critical path</b>.</p>',
      why: 'Anything with prerequisites needs an order that respects them: compiling source files, installing packages, running data-pipeline steps, recalculating spreadsheet cells and planning project tasks. Detecting a cycle is just as important, because a circular dependency can never be satisfied.',
      problem: 'Order the tasks so that no task comes before something it depends on, or prove that this is impossible because of a cycle.',
      where: 'Build tools (make, Bazel, Gradle), package managers resolving install order, data-pipeline schedulers that run DAGs of jobs, spreadsheet recalculation, compiler passes over dependency graphs, and project scheduling with the critical path method.',
      happens: 'Count in-degrees → put every task with none in the ready set → take one, append it, remove its outgoing edges → newly free tasks join the ready set → repeat → if fewer than V tasks were output, report the cycle → optionally sweep in this order to compute earliest starts and the critical path.',
      model: '<b>Getting dressed:</b> socks before shoes, trousers before shoes, shirt before tie. At any moment you may put on anything whose prerequisites are already on (Kahn’s ready set). Several orders work, but if “shoes before socks” and “socks before shoes” were both rules, you could never get dressed.',
      outcomes: ['Define DAGs and topological orders.', 'Trace Kahn’s algorithm with in-degrees and a ready set.', 'Produce an order from DFS finish times and explain why it works.', 'Detect a cycle with either method.', 'Count or compare valid orders on small graphs.', 'Compute earliest starts and the critical path.']
    },
    B: {
      title: 'The build that never finished',
      story: 'A team’s build script compiled modules in a fixed, hand-written order. When someone added a new dependency, the order silently broke: a library compiled before the code it needed, and builds failed at random. They replaced the list with a dependency graph and a topological sort. The build system now worked out the order itself, ran every “ready” step in parallel, and failed fast with a clear message the day someone introduced a circular import between two packages.',
      life: [['👟', 'Socks before shoes', 'Precedence.'], ['🍳', 'Recipe steps', 'Some steps can run in parallel.'], ['🧱', 'Building a house', 'Foundation, walls, roof.'], ['📦', 'Installing packages', 'Dependencies first.'], ['🔁', 'Two people each waiting for the other', 'A cycle: no valid order.']],
      tech: [['make / Bazel / Gradle', 'Dependency DAG of build targets', ''], ['Package managers', 'Install order from dependency graphs', ''], ['Pipeline schedulers (DAG runners)', 'Run jobs whose inputs are ready', ''], ['graphlib.TopologicalSorter (Python)', 'Standard-library topological sorter', '']],
      map: [['Things you can do now', 'Ready set (in-degree 0)', ''], ['Finishing a step', 'Removing its out-edges', ''], ['Circular rule', 'Cycle', ''], ['Longest chain of steps', 'Critical path', '']],
      reality: 'Real schedulers also handle resources and failures; the topological order is the skeleton they all share.'
    },
    C: {
      intro: 'Two ways to order a DAG, and a sweep that turns the order into a schedule.',
      math: `<div class="formula">order exists ⇔ the graph is acyclic · Kahn: output size &lt; V ⇔ a cycle remains</div>
        <div class="formula">DFS: for every edge u → v in a DAG, f(u) &gt; f(v) → sort by decreasing finish time</div>
        <div class="formula">earliest start ES(v) = max over edges u → v of ES(u) + dur(u) · project length = max(ES + dur) · both O(V + E)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Release plan as a DAG', desc: 'Arrows point from prerequisite to dependent task.',
        nodes: [['spec', 20, 20, 130, 50, 'spec', '2 days', 'blue'], ['schema', 20, 140, 130, 50, 'schema', '3 days', 'red'], ['api', 240, 20, 130, 50, 'API', '4 days', 'red'], ['ui', 240, 140, 130, 50, 'UI', '3 days', 'blue'], ['tests', 460, 80, 130, 50, 'tests', '2 days', 'red'], ['docs', 680, 80, 130, 50, 'docs', '1 day', 'red'], ['rel', 900, 140, 150, 50, 'release', '1 day', 'red']],
        edges: [['spec', 'api', ''], ['schema', 'api', ''], ['schema', 'ui', ''], ['api', 'tests', ''], ['ui', 'tests', ''], ['tests', 'docs', ''], ['ui', 'rel', ''], ['docs', 'rel', '']]
      },
      legend: [['red', 'Critical path (11 days)'], ['blue', 'Has slack']]
    },
    D: {
      intro: 'Run Kahn’s algorithm on the 7-task release plan and watch in-degrees fall and tasks join the ready set. Then run the DFS method and read the order from finishing times. Add a circular dependency and watch Kahn’s algorithm get stuck. Finally, sweep in topological order to get earliest start times and the critical path. The slider changes the duration of the API task.',
      whatif: 'Shorten the API task to 1 day. Does the critical path still go through API?',
      reality: 'When several tasks are ready at once, a real scheduler runs them in parallel; the ready set is exactly the work that can start now.'
    },
    E: [
      ['In-degrees', 'Count prerequisites.', 'Find starting tasks.', 'spec 0, schema 0, API 2 …', 'DAG', 'Counts', 'Kahn.'],
      ['Kahn’s algorithm', 'Take a ready task; free successors.', 'Build the order.', 'spec, schema, API, UI, tests, docs, release', 'Counts', 'Order', 'DFS.'],
      ['DFS method', 'Reverse finish times.', 'Second method.', 'schema, UI, spec, API, tests, docs, release', 'DAG', 'Order', 'Cycles.'],
      ['Cycle check', 'Output size &lt; V.', 'Reject impossible plans.', 'add release → UI: 4 tasks stuck', 'Graph', 'Cycle report', 'Count.'],
      ['Many orders', 'Backtracking count.', 'Orders are not unique.', '5 valid orders', 'DAG', 'Count', 'Schedule.'],
      ['Critical path', 'ES(v) = max ES(u) + dur(u).', 'Project length.', 'schema → API → tests → docs → release = 11 days', 'Durations', 'Schedule', 'Use.']
    ],
    F: [
      { term: 'Directed acyclic graph', alias: ['dag', 'directed acyclic graph', 'acyclic', 'dependency graph'], def: 'A directed graph with no directed cycle.', purpose: 'Model prerequisites.', how: 'Edge u → v means u before v.', example: 'The 7-task release plan.', related: 'Topological order', deep: '<p>Every DAG has at least one source (in-degree 0) and one sink (out-degree 0).</p>' },
      { term: 'Topological order', alias: ['topological sort', 'topological order', 'topo sort', 'linear extension', 'dependency order'], def: 'A vertex order in which every edge points forward.', purpose: 'Run tasks safely.', how: 'Kahn or DFS.', example: 'spec, schema, API, UI, tests, docs, release.', related: 'Kahn’s algorithm', deep: '<p>It is unique exactly when the order contains a Hamiltonian path (each consecutive pair is joined by an edge).</p>' },
      { term: 'Kahn’s algorithm', alias: ['kahn', 'kahn algorithm', 'in-degree', 'indegree', 'ready queue'], def: 'Repeatedly output a vertex of in-degree 0 and delete its edges.', purpose: 'Order plus cycle detection.', how: 'In-degree counters and a ready set.', example: 'Ready set starts {spec, schema}.', related: 'Topological order', deep: '<p>Using a priority queue as the ready set gives the lexicographically smallest order.</p>' },
      { term: 'Reverse postorder', alias: ['reverse postorder', 'dfs topological sort', 'finish time order', 'postorder'], def: 'Vertices in decreasing DFS finish time.', purpose: 'Topological order from DFS.', how: 'Push each vertex when it finishes; reverse the list.', example: 'release finishes first, so it goes last.', related: 'Depth-first search', deep: '<p>For any edge u → v in a DAG, v finishes before u, so u comes first.</p>' },
      { term: 'Cycle detection', alias: ['cycle detection', 'circular dependency', 'back edge', 'deadlock cycle'], def: 'Finding a directed cycle that makes ordering impossible.', purpose: 'Reject impossible plans.', how: 'Kahn leaves vertices unprocessed; DFS finds a back edge.', example: 'release → UI closes UI → tests → docs → release.', related: 'Kahn’s algorithm', deep: '<p>The vertices Kahn leaves behind include every cycle plus everything downstream of one.</p>' },
      { term: 'Critical path', alias: ['critical path', 'cpm', 'longest path', 'earliest start', 'slack'], def: 'The longest chain of dependent work; it fixes the project length.', purpose: 'Know which tasks cannot slip.', how: 'Sweep in topological order with ES(v) = max ES(u) + dur(u).', example: '11 days via schema, API, tests, docs, release.', related: 'Topological order', deep: '<p>Longest paths are easy in DAGs, though NP-hard in general graphs.</p>' },
      { term: 'Source and sink', alias: ['source', 'sink', 'in-degree zero', 'out-degree zero'], def: 'A source has no incoming edges; a sink has no outgoing edges.', purpose: 'Start and end points.', how: 'Count degrees.', example: 'Sources spec and schema; sink release.', related: 'Directed acyclic graph', deep: '<p>Kahn’s ready set always contains the current sources.</p>' }
    ],
    G: function () {
      const T = VCS.gt, A = T.DAG(), N = T.TASK.names, k = T.kahn(A), dt = T.dfsTopo(A), cyc = T.graph(7, A.edges.concat([[6, 3]]), true), kc = T.kahn(cyc), sc = T.schedule(A, T.TASK.dur), cnt = T.countTopo(A), nm = a => a.map(v => N[v]).join(', ');
      return {
        intro: 'Tasks spec (2 days), schema (3), API (4), UI (3), tests (2), docs (1), release (1); edges spec → API, schema → API, schema → UI, API → tests, UI → tests, tests → docs, UI → release, docs → release. Ties are broken by listing order.',
        steps: [
          ['In-degrees', `<div class="calc">${N.map((n, v) => `${n} ${k.indeg0[v]}`).join(' · ')} → ready {spec, schema}</div>`],
          ['Kahn’s algorithm', `<div class="calc">${k.trace.map(t => `take ${N[t.u]}${t.freed.length ? ' → frees ' + nm(t.freed) : ''} → ready {${nm(t.ready)}}`).join('<br>')}</div>`],
          ['DFS method', `<div class="calc">finish times ${N.map((n, v) => `${n} ${dt.f[v]}`).join(' · ')} → decreasing: <span class="hl">${nm(dt.order)}</span></div>`],
          ['Add release → UI', `<div class="calc">Kahn outputs only ${nm(kc.order)}; stuck: ${nm(kc.stuck)} (cycle UI → tests → docs → release → UI)</div>`],
          ['Counting orders', `<div class="calc">backtracking over every choice of ready task → <span class="hl">${cnt}</span> valid orders</div>`],
          ['Earliest starts and critical path', `<div class="calc">${N.map((n, v) => `${n} ${sc.es[v]}–${sc.ef[v]}`).join(' · ')} → length <span class="hl">${sc.span}</span> days via ${sc.crit.map(v => N[v]).join(' → ')}</div>`]
        ],
        result: `<p>Order: ${nm(k.order)}. ${cnt} orders are valid; the plan takes ${sc.span} days, set by the chain ${sc.crit.map(v => N[v]).join(' → ')}.</p>`,
        interpret: 'Tasks on the critical path have no slack: delaying any of them delays the release; spec and UI can slip a little.',
        tryit: ['UI could slip how many days without delaying tests (which starts on day 7)?', `<div class="calc">UI finishes on day ${sc.ef[3]}; tests starts on day ${sc.es[4]} → slack = <span class="hl">${sc.es[4] - sc.ef[3]} day</span></div>`],
        verify: { kahn: k.order, dfs: dt.order, valid: [T.isTopo(A, k.order), T.isTopo(A, dt.order)], stuck: kc.stuck, count: cnt, es: sc.es, span: sc.span, crit: sc.crit }
      };
    },
    H: {
      tables: [
        { title: 'Kahn’s algorithm versus the DFS method', head: ['Property', 'Kahn', 'DFS'], rows: [['Idea', 'Remove sources', 'Reverse finish order'], ['Cycle signal', 'Fewer than V output', 'Back edge'], ['Parallel steps', 'Ready set = what can run now', 'Not directly'], ['Choosing among ties', 'Easy (priority queue)', 'Depends on visit order'], ['Time', 'O(V + E)', 'O(V + E)']] },
        { title: 'Release-plan schedule (days)', head: ['Task', 'Duration', 'Earliest start', 'Earliest finish', 'Critical?'], rows: [['spec', '2', '0', '2', 'no'], ['schema', '3', '0', '3', 'yes'], ['API', '4', '3', '7', 'yes'], ['UI', '3', '3', '6', 'no'], ['tests', '2', '7', '9', 'yes'], ['docs', '1', '9', '10', 'yes'], ['release', '1', '10', '11', 'yes']] }
      ],
      choose: { options: ['Kahn’s algorithm', 'DFS method', 'Neither (not a DAG problem)'], questions: [['Do you want to know which tasks can run in parallel right now?', [3, 0, 0], [0, 1, 0], 'Ready set.'], ['Are you already running DFS for other reasons (SCCs, cycles)?', [0, 3, 0], [1, 0, 0], 'Reuse finish times.'], ['Do you need the smallest order among ties?', [3, 0, 0], [0, 1, 0], 'Priority-queue ready set.'], ['Are the dependencies allowed to be circular by design?', [0, 0, 3], [1, 1, 0], 'No order exists.']] }
    },
    I: {
      adv: [['Linear time', 'O(V + E).'], ['Detects cycles for free', 'Clear failure reports.'], ['Exposes parallelism', 'Ready sets.'], ['Basis for scheduling', 'Earliest starts, critical path.']],
      dis: [['Order not unique', 'Different tools give different valid orders.'], ['Only for DAGs', 'Cycles must be broken first.'], ['Ignores resources', 'Infinite workers assumed.']],
      lim: [['Dynamic graphs', 'Re-sorting after each change costs time.'], ['Resource limits', 'Scheduling with limited workers is NP-hard in general.'], ['Hidden dependencies', 'Missing edges give wrong orders.']],
      apps: [['Build systems', ''], ['Package install order', ''], ['Data-pipeline scheduling', ''], ['Spreadsheet recalculation', '']]
    },
    J: {
      defs: [['Topological order', `An order where every edge points ${kw('forward')}.`], ['DAG', `A directed graph with ${kw('no directed cycle')}.`], ['Critical path', `The ${kw('longest')} chain of dependent work.`]],
      two: [['Why does a topological order exist only for DAGs?', '<p>On a cycle, each vertex would have to come before itself.</p>'], ['How does Kahn’s algorithm detect a cycle?', '<p>It outputs fewer than V vertices: the rest never reach in-degree 0.</p>'], ['Why does reverse finish order work?', '<p>For every edge u → v in a DAG, v finishes before u, so u is listed first.</p>']],
      five: [['Trace Kahn’s algorithm on the release plan.', '<p>Ready {spec, schema}; spec; schema frees API, UI; API; UI frees tests; tests; docs; release.</p>'], ['Compute the critical path and its length.', '<p>schema 0–3, API 3–7, tests 7–9, docs 9–10, release 10–11: 11 days.</p>']],
      ten: [['Explain topological sorting with Kahn’s algorithm and DFS, cycle detection, and how it is used for scheduling.', '']],
      numerical: [['V = 10, E = 14: work for Kahn’s algorithm?', '<div class="calc">O(V + E) ≈ <span class="hl">24</span> basic steps</div>'], ['A DAG with 4 vertices and no edges: how many orders?', '<div class="calc">4! = <span class="hl">24</span></div>'], ['A chain of 5 tasks: how many orders?', '<div class="calc"><span class="hl">1</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 2.</li><li>Kahn trace: 3.</li><li>DFS method and proof: 2.</li><li>Cycles and scheduling: 3.</li></ul>',
      keywords: ['DAG', 'topological sort', 'in-degree', 'Kahn', 'ready set', 'DFS', 'finish time', 'reverse postorder', 'cycle detection', 'critical path', 'earliest start', 'slack', 'O(V + E)']
    },
    K: [
      { t: 'mcq', q: 'When does a directed graph have a topological order?', o: ['Exactly when it has no directed cycle', 'Exactly when it is connected', 'Always', 'Only when it is a tree'], a: 0, why: 'DAGs only.', no: [null, 'Connectivity is irrelevant.', 'Cycles prevent it.', 'Many non-trees work.'] },
      { t: 'tf', q: 'True or false: a DAG can have more than one valid topological order.', a: true, why: 'The release plan has 5.' },
      { t: 'fill', q: 'Kahn’s algorithm starts with every vertex whose in-____ is zero.', a: ['degree'], why: 'No prerequisites.' },
      { t: 'num', q: 'A graph has 4 vertices and no edges. How many topological orders does it have?', a: 24, tol: 0.001, why: '4! orders.' },
      { t: 'mcq', q: 'In the DFS method, vertices are listed in…', o: ['Decreasing finish time', 'Increasing discovery time', 'Increasing finish time', 'Order of in-degree'], a: 0, why: 'Reverse postorder.', no: [null, 'Not always valid.', 'That is reversed.', 'Not an order rule.'] },
      { t: 'order', q: 'Order the steps of Kahn’s algorithm.', o: ['Count the in-degree of every vertex', 'Put vertices with in-degree 0 in the ready set', 'Remove a ready vertex and append it to the order', 'Decrement its successors and add any that reach 0', 'If fewer than V were output, report a cycle'], why: 'Standard.' },
      { t: 'tf', q: 'True or false: if Kahn’s algorithm outputs every vertex, the graph is acyclic.', a: true, why: 'Every vertex reached in-degree 0.' },
      { t: 'match', q: 'Match the concept to its role.', o: [['In-degree 0', 'Can start now'], ['Back edge in DFS', 'Cycle'], ['Longest chain', 'Critical path'], ['Fewer than V output', 'Cycle remains']], why: 'Roles.' },
      { t: 'scn', q: 'A package manager reports “cannot resolve: circular dependency”. What has it found?', o: ['A directed cycle in the dependency graph', 'A disconnected graph', 'A vertex with in-degree 0', 'A long critical path'], a: 0, why: 'No order exists.', no: [null, 'Disconnected graphs sort fine.', 'That is a starting point.', 'Length is not an error.'] },
      { t: 'mcq', q: 'Tasks A (3 days) → C and B (5 days) → C, both starting at day 0. When can C start?', o: ['Day 5', 'Day 3', 'Day 8', 'Day 0'], a: 0, why: 'max(0 + 3, 0 + 5).', no: [null, 'B is not done.', 'They run in parallel.', 'Prerequisites first.'] }
    ],
    L: { scenario: 'Explain how a build tool decides the order in which to build targets, and what happens with a circular dependency.', model: '<p>“The build tool treats targets as vertices and draws an edge from each dependency to the target that needs it. Any order where every edge points forward is valid, and such an order exists only if the graph has no cycle. With Kahn’s algorithm I count each target’s unbuilt dependencies. Everything with zero is ready, and those targets can be built in parallel. When a target finishes I decrement its dependents, and any that reach zero become ready. If the process stops with targets left over, they sit on or behind a cycle, which the tool reports as a circular dependency. A DFS gives an order too, by listing targets in reverse finish order, and an edge back to a target still on the stack is the cycle. Both are O(V + E). If each step has a duration, one sweep in this order gives earliest start times, and the longest chain (the critical path) is the shortest possible build time.”</p>', checklist: ['DAG model', 'Kahn', 'Parallel ready set', 'Cycle report', 'DFS alternative', 'Critical path'] },
    M: {
      myths: [['The topological order is unique.', 'Usually many are valid.', ''], ['Any DFS order works.', 'Only decreasing finish time.', ''], ['Cycles just make it slower.', 'They make any order impossible.', ''], ['Longest path is always hard.', 'Easy in DAGs with one topological sweep.', ''], ['Kahn needs a queue.', 'Any container works; the choice decides tie-breaking.', '']],
      sheet: { def: 'Order a DAG so every edge points forward.', flow: 'in-degrees → ready set → take, append, decrement → repeat → fewer than V = cycle', points: ['Exists ⇔ acyclic.', 'Kahn: remove sources.', 'DFS: decreasing finish time.', 'O(V + E).', 'Ready set = parallel work.', 'ES(v) = max ES(u) + dur(u).'], keywords: ['DAG', 'Kahn', 'in-degree', 'reverse postorder', 'critical path'] }
    }
  });
})();
