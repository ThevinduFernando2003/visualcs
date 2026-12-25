/* VisualCS content — data-flow coverage: definitions and uses on nodes and edges, def-clear paths and reach, du-pairs and du-paths computed for a straight-line example and a loop that sums even numbers, du-touring, all-defs, all-uses and all-du-paths coverage, infeasible du-paths, and where data-flow criteria sit in the subsumption hierarchy (sections A–M). Simulation: js/viz/data-flow-coverage.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Execution path of sumEven(n) on its CFG: 1 init, 2 loop test, 3 parity test, 4 s += i, 5 i++, 6 return. */
  const run = n => { const p = [1]; let i = 0; for (;;) { p.push(2); if (i < n) { p.push(3); if (i % 2 === 0) p.push(4); p.push(5); i++; } else { p.push(6); break; } } return p; };

  VCS.defineTopic('data-flow-coverage', {
    tagline: 'Data-flow testing follows values rather than branches: every place a variable is <b>defined</b> should be tested reaching the places it is <b>used</b>, along <b>def-clear</b> paths. The criteria are <b>all-defs</b> (each def reaches some use), <b>all-uses</b> (each def reaches every use) and <b>all-du-paths</b> (every route between them).',
    A: {
      what: '<p>Structural graph coverage asks whether control reached a place. <b>Data-flow coverage</b> asks whether a value computed in one place was <i>used correctly</i> somewhere else. A <b>definition</b> (def) is a location where a value is stored into a variable: an assignment, an input, or a parameter at method entry. A <b>use</b> is a location where the value is read. Uses in decisions are attached to the outgoing edges, and other uses to nodes. def(n) and use(n) are the sets of variables defined and used at node n (or at edge e).</p><p>A path from l<sub>i</sub> to l<sub>j</sub> is <b>def-clear</b> with respect to v if v is not redefined anywhere in between. If such a path exists, the def of v at l<sub>i</sub> <b>reaches</b> the use at l<sub>j</sub>, and (l<sub>i</sub>, l<sub>j</sub>) is a <b>du-pair</b>. A <b>du-path</b> is a <i>simple</i> subpath that is def-clear for v, from a def of v to a use of v. du(n<sub>i</sub>, n<sub>j</sub>, v) is the set of du-paths between two locations; du(n<sub>i</sub>, v) is the set starting at n<sub>i</sub>. A test path <b>du-tours</b> a du-path d if it tours d and the part it takes is def-clear. Sidetrips may be used, as with other touring. The three criteria are:</p><ul><li><b>All-defs coverage (ADC):</b> for each def set du(n, v), at least one du-path. Every def reaches at least one use.</li><li><b>All-uses coverage (AUC):</b> for each du-pair set du(n<sub>i</sub>, n<sub>j</sub>, v), at least one du-path. Every def reaches every use it can.</li><li><b>All-du-paths coverage (ADUPC):</b> every du-path.</li></ul><p>In a simple example, X = 42 is defined at node 1 and used at nodes 5 and 6, reached through either branch 2 or branch 3. There are four du-paths for X, giving ADC 1, AUC 2 and ADUPC 4 requirements. In a loop that sums the even numbers below n:</p><pre>1: i = 0; s = 0\n2: while (i &lt; n)\n3:   if (i % 2 == 0)\n4:     s = s + i\n5:   i = i + 1\n6: return s</pre><p>Here i is defined at 1 and 5 and used at 2, 3, 4 and 5. That gives 10 du-paths, 8 du-pairs and 2 defs. Some du-paths are <b>infeasible</b>. [1, 2, 3, 5] needs i = 0 to be odd, and the s-path [4, 5, 2, 3, 4] needs two consecutive even values of i. Data-flow criteria sit beside the structural ones in the hierarchy: complete path ⊒ all-du-paths ⊒ all-uses ⊒ all-defs, and all-uses ⊒ edge coverage (when every edge carries a use). The same ideas extend across methods as <b>coupling</b> du-pairs, from last-defs before a call to first-uses inside the callee.</p>',
      why: 'Branch coverage can execute a definition and a use in separate tests and never check the value flowing between them; data-flow criteria target exactly those flows, where wrong computations hide.',
      problem: 'Make sure every computed value is exercised reaching its uses, along paths where it is not overwritten.',
      where: 'Unit testing of computational code, compilers (reaching definitions), integration testing (coupling), security taint analysis.',
      happens: 'Annotate defs and uses → find def-clear simple paths (du-paths) → group by def (ADC), by def–use pair (AUC), or keep all (ADUPC) → choose test paths that du-tour them.',
      model: '<b>A parcel relay:</b> a value is a parcel handed over at its definition and opened at each use. A def-clear path is a route on which nobody swaps the parcel for another. All-defs checks each parcel reaches someone; all-uses checks it reaches everyone who needs it; all-du-paths checks every route.',
      outcomes: ['Identify defs and uses on a CFG.', 'Define def-clear, reach and du-pair.', 'Enumerate du-paths.', 'Count ADC, AUC and ADUPC requirements.', 'Recognise infeasible du-paths.', 'Place data-flow criteria in the hierarchy.']
    },
    B: {
      title: 'Summing even numbers',
      story: 'A team tested sumEven(n) with tests chosen for branch coverage: n = 0 and n = 1. Both passed. Then they applied data-flow coverage. For i they found 10 du-paths from the definitions at nodes 1 and 5 to the uses at nodes 2, 3, 4 and 5. Test n = 0, path [1, 2, 6], toured only [1, 2]. Test n = 1, path [1, 2, 3, 4, 5, 2, 6], added [1, 2, 3], [1, 2, 3, 4], [1, 2, 3, 4, 5] and [5, 2]. They needed n = 2 and n = 3 to tour [5, 2, 3], [5, 2, 3, 5], [5, 2, 3, 4] and [5, 2, 3, 4, 5]. One du-path, [1, 2, 3, 5], could never be toured, because i is always 0 (even) on the first pass. They documented it as infeasible. For s, [4, 5, 2, 3, 4] was also infeasible, because consecutive values of i alternate between even and odd. The extra tests were then made to check s: n = 3 must return 0 + 2 = 2.',
      life: [['📦', 'Parcel relay', 'Def to use.'], ['🔄', 'Swapped parcel', 'Redefinition breaks def-clear.'], ['📮', 'Every recipient', 'All-uses.'], ['🛣️', 'Every route', 'All-du-paths.'], ['🚫', 'Impossible route', 'Infeasible du-path.']],
      tech: [['Compiler reaching-definitions analysis', 'Defs reaching uses', ''], ['Data-flow coverage tools', 'ADC/AUC measurement', ''], ['Taint analysis', 'Security data flow', ''], ['Program slicing', 'Def-use chains', '']],
      map: [['Parcel handed over', 'Definition', ''], ['Parcel opened', 'Use', ''], ['No swap en route', 'Def-clear', ''], ['Every route', 'All-du-paths', '']],
      reality: 'Data-flow criteria are strong but labour-intensive by hand; tools compute def-use chains from the compiler’s analysis.'
    },
    C: {
      intro: 'Def-clear simple paths from defs to uses.',
      math: `<div class="formula">du-path for v: simple path [d, …, u], v ∈ def(d), v ∈ use(u), v ∉ def(k) for interior k</div>
        <div class="formula">|ADC TR| = number of defs with a du-path · |AUC TR| = number of du-pairs · |ADUPC TR| = number of du-paths</div>
        <div class="formula">X example: 1 / 2 / 4 · sumEven, variable i: 2 / 8 / 10 · variable s: 2 / 4 / 4</div>`,
      diagram: {
        w: 1100, h: 230, title: 'sumEven control-flow graph with defs and uses of i', desc: 'Defs at 1 and 5.',
        nodes: [['n1', 10, 90, 150, 56, '1: i = 0, s = 0', 'def i, s', 'green'], ['n2', 200, 90, 150, 56, '2: i < n', 'use i', 'blue'], ['n3', 390, 20, 150, 56, '3: i % 2 == 0', 'use i', 'blue'], ['n4', 580, 20, 150, 56, '4: s += i', 'use i, s; def s', 'amber'], ['n5', 580, 150, 150, 56, '5: i++', 'use + def i', 'green'], ['n6', 390, 160, 150, 56, '6: return s', 'use s', 'red']],
        edges: [['n1', 'n2', ''], ['n2', 'n3', 'i<n'], ['n2', 'n6', 'else'], ['n3', 'n4', 'even'], ['n3', 'n5', 'odd'], ['n4', 'n5', ''], ['n5', 'n2', 'loop']]
      },
      legend: [['green', 'Defines i'], ['blue', 'Uses i'], ['amber', 'Defines s']]
    },
    D: {
      intro: 'Mark defs and uses on the graph, grow du-paths from each def until the variable is redefined, group them into all-defs, all-uses and all-du-paths requirements, then run sumEven(n) and see which du-paths the execution tours. The sliders set the variable and the input n.',
      whatif: 'Which value of n is the smallest that tours the du-path [5, 2, 3, 4] for i?',
      reality: 'Uses in a decision belong to both outgoing edges, which is why tools attach predicate uses to edges.'
    },
    E: [
      ['Defs and uses', 'Store vs read.', 'Annotate.', 'X defined at 1', 'CFG', 'Annotated graph', 'Def-clear.'],
      ['Def-clear & reach', 'No redefinition between.', 'Valid flow.', 'i redefined at 5', 'Paths', 'du-pairs', 'du-paths.'],
      ['du-paths', 'Simple, def-clear, def → use.', 'TR source.', '10 for i', 'Graph', 'du-path set', 'Criteria.'],
      ['ADC, AUC, ADUPC', 'One per def / pair / every path.', 'Strength.', '2 / 8 / 10', 'du-paths', 'TR', 'Tour.'],
      ['Touring & infeasible', 'du-tours; impossible paths.', 'Satisfy.', '[1, 2, 3, 5] infeasible', 'Tests', 'Coverage', 'Rank.'],
      ['Hierarchy', 'CPC ⊒ ADUPC ⊒ AUC ⊒ ADC.', 'Choose.', 'AUC ⊒ EC', 'Criteria', 'Plan', 'Done.']
    ],
    F: [
      { term: 'Definition and use', alias: ['def', 'definition', 'use', 'p-use', 'c-use', 'def set', 'use set'], def: 'A def stores a value into a variable; a use reads it.', purpose: 'Annotate data flow.', how: 'def(n), use(n), use(e) for decisions.', example: 'i = i + 1 uses and defines i.', related: 'Def-clear path', deep: '<p>Decision uses attach to outgoing edges.</p>' },
      { term: 'Def-clear path', alias: ['def-clear', 'def clear path', 'reach', 'reaching definition'], def: 'A path on which v is not redefined between the def and the use.', purpose: 'Value survives to the use.', how: 'Check interior nodes.', example: '[1, 2, 3] is def-clear for i.', related: 'du-pair', deep: '<p>Compilers compute reaching definitions the same way.</p>' },
      { term: 'du-pair', alias: ['du pair', 'du-pair', 'def-use pair', 'def-use chain'], def: 'A def and a use of v connected by a def-clear path.', purpose: 'AUC requirements.', how: 'Pair defs with reachable uses.', example: '(5, 3) for i.', related: 'du-path', deep: '<p>sumEven has 8 du-pairs for i.</p>' },
      { term: 'du-path', alias: ['du-path', 'du path', 'du-paths'], def: 'A simple, def-clear path from a def of v to a use of v.', purpose: 'ADUPC requirements.', how: 'Extend from each def until a use or redefinition.', example: '[5, 2, 3, 4, 5].', related: 'All-du-paths', deep: '<p>A path may return to its def node (a cycle) and stop there.</p>' },
      { term: 'All-defs coverage', alias: ['all-defs', 'adc', 'all defs coverage'], def: 'For each def, at least one du-path is toured.', purpose: 'Every def is used.', how: 'One TR per def.', example: '2 TR for i.', related: 'All-uses', deep: '<p>Weakest data-flow criterion.</p>' },
      { term: 'All-uses coverage', alias: ['all-uses', 'auc', 'all uses coverage'], def: 'For each du-pair, at least one du-path is toured.', purpose: 'Every def reaches every use.', how: 'One TR per pair.', example: '8 TR for i.', related: 'All-du-paths', deep: '<p>Subsumes edge coverage when every edge has a use.</p>' },
      { term: 'All-du-paths coverage', alias: ['all-du-paths', 'adupc', 'all du paths coverage'], def: 'Every du-path is toured.', purpose: 'Every route between def and use.', how: 'TR = all du-paths.', example: '10 TR for i (one infeasible).', related: 'Complete path coverage', deep: '<p>Subsumed only by complete path coverage.</p>' }
    ],
    G: function () {
      const Q = VCS.qe, X = Q.DFX, L = Q.DFL;
      const dx = Q.duPaths(X.N, X.E, X.def, X.use, 'X'), cx = Q.dfCriteria(dx);
      const di = Q.duPaths(L.N, L.E, L.def, L.use, 'i'), ci = Q.dfCriteria(di), ds = Q.duPaths(L.N, L.E, L.def, L.use, 's'), cs = Q.dfCriteria(ds);
      const T = [0, 1, 2, 3].map(run), tourI = di.filter(d => T.some(p => Q.isSub(d, p))), tourS = ds.filter(d => T.some(p => Q.isSub(d, p)));
      const P = p => '[' + p.join(', ') + ']';
      return {
        intro: 'Example 1: X defined at 1, used at 5 and 6. Example 2: sumEven(n) with tests n = 0, 1, 2, 3.',
        steps: [
          ['X du-paths', `<div class="calc">${dx.map(P).join(' ')} → ADC ${cx.adc}, AUC ${cx.auc}, ADUPC ${cx.adupc}</div>`],
          ['i du-paths', `<div class="calc">${di.map(P).join(' ')}<br>ADC ${ci.adc}, AUC ${ci.auc}, ADUPC ${ci.adupc}</div>`],
          ['s du-paths', `<div class="calc">${ds.map(P).join(' ')} → ADC ${cs.adc}, AUC ${cs.auc}, ADUPC ${cs.adupc}</div>`],
          ['Test paths', `<div class="calc">${T.map((p, n) => `n=${n}: ${P(p)}`).join('<br>')}</div>`],
          ['Toured', `<div class="calc">i: ${tourI.length}/${di.length} (missing ${di.filter(d => !tourI.includes(d)).map(P).join(', ')}) · s: ${tourS.length}/${ds.length} (missing ${ds.filter(d => !tourS.includes(d)).map(P).join(', ')})</div>`]
        ],
        result: `<p>Four tests tour ${tourI.length} of ${di.length} du-paths for i and ${tourS.length} of ${ds.length} for s; the missing ones are infeasible.</p>`,
        interpret: 'Infeasible du-paths come from the program’s logic (parity alternates), not from weak tests.',
        tryit: ['Which test first tours [5, 2, 3, 4] for i?', '<div class="calc">needs i = 2 inside the loop → <span class="hl">n = 3</span></div>'],
        verify: { x: [cx.adc, cx.auc, cx.adupc], i: [ci.adc, ci.auc, ci.adupc], s: [cs.adc, cs.auc, cs.adupc], ti: tourI.length, ts: tourS.length, p3: run(3).length }
      };
    },
    H: {
      tables: [
        { title: 'Data-flow criteria', head: ['Criterion', 'TR', 'sumEven i'], rows: [['All-defs (ADC)', 'One du-path per def', '2'], ['All-uses (AUC)', 'One du-path per du-pair', '8'], ['All-du-paths (ADUPC)', 'Every du-path', '10']] },
        { title: 'Defs and uses in sumEven', head: ['Node', 'Statement', 'def', 'use'], rows: [['1', 'i = 0; s = 0', 'i, s', '—'], ['2', 'while (i < n)', '—', 'i, n'], ['3', 'if (i % 2 == 0)', '—', 'i'], ['4', 's = s + i', 's', 's, i'], ['5', 'i = i + 1', 'i', 'i'], ['6', 'return s', '—', 's']] },
        { title: 'Graph vs data-flow coverage', head: ['Aspect', 'Graph (structural)', 'Data flow'], rows: [['Focus', 'Control reaches elements', 'Values reach uses'], ['TR', 'Nodes, edges, prime paths', 'du-pairs, du-paths'], ['Finds', 'Unexecuted code', 'Wrong values used']] }
      ],
      choose: { options: ['All-defs', 'All-uses', 'All-du-paths'], questions: [['Each assignment is exercised reaching at least one use', [3, 0, 0], [1, 0, 0], 'ADC.'], ['Each assignment reaches every use it can', [0, 3, 0], [0, 1, 0], 'AUC.'], ['Every def-clear route from each def to each use', [0, 0, 3], [0, 0, 1], 'ADUPC.']] }
    },
    I: {
      adv: [['Targets value flow', 'Where computations go wrong.'], ['Strong', 'AUC ⊒ edge coverage.'], ['Tool-supported', 'Compiler analyses.'], ['Extends to integration', 'Coupling du-pairs.']],
      dis: [['Many TR', 'Grows with defs × uses.'], ['Infeasible paths', 'Logic-dependent.'], ['Aliasing', 'Pointers blur defs.']],
      lim: [['Arrays and pointers', 'Imprecise defs/uses.'], ['Manual effort', 'Without tools.'], ['Not about outputs', 'Still need oracles.']],
      apps: [['Numerical code', ''], ['Compilers', ''], ['Integration testing', ''], ['Security taint analysis', '']]
    },
    J: {
      defs: [['Def-clear path', `A path with ${kw('no redefinition')} of v between def and use.`], ['du-path', `A ${kw('simple, def-clear')} path from a def to a use.`], ['All-uses coverage', `Every ${kw('du-pair')} is toured by some du-path.`]],
      two: [['Distinguish a def and a use.', '<p>Store vs read.</p>'], ['Why is [1, 2, 3, 5] infeasible for i in sumEven?', '<p>i = 0 is even on the first pass.</p>'], ['State the data-flow subsumption chain.', '<p>ADUPC ⊒ AUC ⊒ ADC.</p>']],
      five: [['List the du-paths for X and count ADC, AUC, ADUPC.', '<p>4 paths; 1, 2, 4.</p>'], ['Enumerate du-paths for i in sumEven.', '<p>10 paths; 2 defs, 8 pairs.</p>']],
      ten: [['Explain data-flow testing, du-paths and the three criteria with an example containing a loop.', '<p>Full answer.</p>']],
      numerical: [['du-paths for X?', '<div class="calc"><span class="hl">4</span></div>'], ['du-pairs for i?', '<div class="calc"><span class="hl">8</span></div>'], ['du-paths for i?', '<div class="calc"><span class="hl">10</span></div>']],
      marks: '<ul class="mb-0"><li>Defs, uses, def-clear: 3.</li><li>du-paths and criteria: 4.</li><li>Infeasibility and hierarchy: 3.</li></ul>',
      keywords: ['definition', 'use', 'def-clear', 'reach', 'du-pair', 'du-path', 'du-tour', 'all-defs', 'all-uses', 'all-du-paths', 'infeasible', 'coupling', 'last-def', 'first-use', 'subsumption']
    },
    K: [
      { t: 'num', q: 'X is defined at node 1 and used at nodes 5 and 6; two branches (via 2 or 3) lead to node 4, which branches to 5 and 6. How many du-paths for X?', a: 4, tol: 0, why: '2 branches × 2 uses.' },
      { t: 'num', q: 'In sumEven, how many du-pairs are there for i?', a: 8, tol: 0, why: 'Defs 1 and 5 each reach uses 2, 3, 4, 5.' },
      { t: 'mcq', q: 'A path from a def of v to a use of v with no redefinition of v in between is…', o: ['Def-clear', 'Prime', 'Infeasible', 'A round trip'], a: 0, why: 'Def-clear.', no: [null, 'Graph term.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: all-uses coverage subsumes all-defs coverage.', a: true, why: 'Every pair covered implies every def covered.' },
      { t: 'tf', q: 'True or false: every du-path can be toured by some test.', a: false, why: 'Some are infeasible.' },
      { t: 'fill', q: 'The data-flow criterion that requires every du-path is all-du-____ coverage.', a: ['paths'], why: 'ADUPC.' },
      { t: 'match', q: 'Match the criterion to its TR count for i in sumEven.', o: [['All-defs', '2'], ['All-uses', '8'], ['All-du-paths', '10'], ['Infeasible du-paths', '1']], why: 'Computed.' },
      { t: 'scn', q: 'Tests reach 100 % branch coverage, but a value assigned in one branch is never checked at its later use. Which criterion would catch this?', o: ['All-uses', 'Node coverage', 'Edge coverage', 'None'], a: 0, why: 'Def must reach every use.', no: [null, 'Weaker.', 'Already met.', 'AUC.'] },
      { t: 'mcq', q: 'Statement i = i + 1 at node 5…', o: ['Uses and defines i', 'Only defines i', 'Only uses i', 'Neither'], a: 0, why: 'Reads then writes.', no: [null, 'Also reads.', 'Also writes.', 'No.'] },
      { t: 'order', q: 'Order from weakest to strongest.', o: ['All-defs', 'All-uses', 'All-du-paths', 'Complete path'], why: 'Hierarchy.' }
    ],
    L: { scenario: 'Explain data-flow coverage with an example.', model: '<p>“A <b>def</b> stores a value, and a <b>use</b> reads it. A <b>def-clear</b> path has no redefinition in between, so the def <b>reaches</b> the use, forming a <b>du-pair</b>. A <b>du-path</b> is a simple def-clear path from def to use. <b>All-defs</b> needs one du-path per def, <b>all-uses</b> one per du-pair, and <b>all-du-paths</b> every du-path. For X (def 1, uses 5 and 6, two branches) that is 1 / 2 / 4. In sumEven, i (defs 1 and 5; uses 2, 3, 4, 5) gives 2 / 8 / 10, and tests n = 0..3 tour 9. [1, 2, 3, 5] is <b>infeasible</b> because i = 0 is even. Hierarchy: complete path ⊒ ADUPC ⊒ AUC ⊒ ADC, and AUC ⊒ edge coverage.”</p>', checklist: ['Def/use', 'Def-clear', 'du-pair', 'du-path', 'Three criteria', 'Counts', 'Infeasible', 'Hierarchy'] },
    M: {
      myths: [['Branch coverage tests data flow.', 'It may separate def and use.', ''], ['All du-paths are feasible.', 'Logic can forbid some.', ''], ['A redefinition is harmless.', 'It kills the earlier def.', ''], ['i = i + 1 is only a def.', 'Use then def.', ''], ['All-defs is strong.', 'Weakest data-flow criterion.', '']],
      sheet: { def: 'Test values flowing from defs to uses.', flow: 'annotate → du-paths → ADC / AUC / ADUPC → tour', points: ['def stores; use reads.', 'Def-clear: no redefinition.', 'du-path: simple + def-clear.', 'ADC: one per def.', 'AUC: one per pair.', 'ADUPC: all.'], keywords: ['du-path', 'def-clear', 'all-uses', 'reach'], formula: 'ADUPC ⊒ AUC ⊒ ADC' }
    }
  });
})();
