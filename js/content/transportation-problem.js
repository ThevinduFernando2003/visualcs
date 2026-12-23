/* VisualCS content — the transportation problem: balanced and unbalanced models, initial solutions by the north-west corner, least-cost and Vogel’s approximation methods, the MODI (u–v) optimality test and stepping-stone loops, degeneracy, prohibited routes, and transshipment (sections A–M). Simulation: js/viz/transportation-problem.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const O = VCS.or;
  /* Three plants, four distribution centres (balanced: 50 = 50). */
  const TP = { rows: ['S1', 'S2', 'S3'], cols: ['D1', 'D2', 'D3', 'D4'], supply: [15, 25, 10], demand: [5, 15, 15, 15], cost: [[10, 2, 20, 11], [12, 7, 9, 20], [4, 14, 16, 18]] };
  /* Transshipment: two plants ship directly or via warehouse W to two markets; M = prohibited route. */
  const BIGM = 1000, TS = { rows: ['P1', 'P2', 'W'], cols: ['W', 'M1', 'M2'], supply: [100, 200, 300], demand: [300, 150, 150], cost: [[3, 8, BIGM], [4, BIGM, 10], [0, 4, 5]], buffer: 300 };
  /* Unbalanced: supply 75 > demand 65 → dummy destination with zero cost. */
  const UB = { supply: [20, 30, 25], demand: [10, 25, 20, 10], cost: [[4, 6, 8, 5], [6, 3, 7, 4], [5, 7, 6, 8]] };
  const grid = (t, X) => X.map((r, i) => `${(t.rows || [])[i] || 'S' + (i + 1)}: ` + r.map(v => (v === null ? '  ·' : String(v).padStart(3))).join(' ')).join('\n');
  VCS.transportEx = { TP, TS, UB, BIGM, grid };

  VCS.defineTopic('transportation-problem', {
    tagline: 'Ship goods from <b>sources</b> with limited supply to <b>destinations</b> with fixed demand at the lowest total cost. Start with a quick plan — <b>north-west corner</b>, <b>least cost</b> or <b>Vogel’s</b> penalties — then let the <b>MODI</b> method price every empty route and move goods round a <b>stepping-stone loop</b> until no route can save money. Warehouses in between make it a <b>transshipment</b> problem.',
    A: {
      what: 'The transportation problem has m sources with supplies sᵢ, n destinations with demands dⱼ and a unit cost cᵢⱼ on each route; choose shipments xᵢⱼ ≥ 0 to minimise Σcᵢⱼxᵢⱼ with Σⱼxᵢⱼ = sᵢ and Σᵢxᵢⱼ = dⱼ. It is an LP with a special structure, solved on a cost table instead of a simplex tableau. If total supply ≠ total demand, add a dummy destination (excess supply = unused capacity) or a dummy source (shortage = unmet demand) with zero cost (or a penalty cost). A basic feasible solution has m + n − 1 basic (occupied) cells that contain no loop. Initial solutions: the north-west corner method allocates as much as possible starting at the top-left cell and moves right or down, ignoring costs; the least-cost method allocates to the cheapest remaining cell first; Vogel’s approximation method (VAM) computes for each row and column a penalty = difference between its two smallest remaining costs, picks the line with the largest penalty and allocates to its cheapest cell — usually close to optimal. Optimality is tested by the MODI (modified distribution, u–v) method: set u₁ = 0 and solve uᵢ + vⱼ = cᵢⱼ for every occupied cell; for each empty cell the improvement index is Δᵢⱼ = cᵢⱼ − uᵢ − vⱼ. If all Δᵢⱼ ≥ 0 the plan is optimal (Δ = 0 for an empty cell indicates alternative optima). Otherwise the most negative cell enters: trace the closed loop from it through occupied cells, turning only at occupied cells and alternating + and −; θ = the smallest allocation in a − cell; add θ on + cells, subtract on − cells, and the − cell reaching zero leaves. The stepping-stone method computes the same indices by tracing a loop for each empty cell. Degeneracy (fewer than m + n − 1 occupied cells) is handled by placing a zero allocation (ε) in an independent cell. Prohibited routes get a very large cost M; maximisation problems are converted by using (largest profit − profit) or negating. A transshipment problem allows goods to pass through intermediate nodes: each transshipment node appears as both a source and a destination with an added buffer B = total supply, and the model is solved as an ordinary transportation problem.',
      why: 'Distribution costs are a large part of logistics. The transportation model gives the cheapest shipping plan, tells you the cost of forcing goods onto an unused route, and with integer supplies and demands always has an integer optimal solution — no branch and bound needed.',
      problem: 'Meet every destination’s demand from limited sources at minimum total shipping cost.',
      where: 'Distribution from factories to warehouses, satellite and network capacity allocation, assigning production to plants, power dispatch, school and hospital catchments, Excel Solver supply-chain models.',
      happens: 'Balance supply and demand → initial basic feasible solution (NWC, least cost or VAM) → compute u, v from occupied cells → Δᵢⱼ for empty cells → if a Δ < 0, trace the loop, shift θ and repeat → when all Δ ≥ 0, read the optimal plan.',
      model: '<b>Moving sand between piles:</b> each source is a pile and each destination a hole. A quick first plan fills the holes somehow. Then for every unused route you ask, “If I sent one shovel this way, rerouting the others in a loop to keep every pile and hole balanced, would the bill go down?” If yes, send as much as the loop allows; if no route helps, the plan is optimal.',
      outcomes: ['Formulate a transportation model and balance it with a dummy row or column.', 'Find initial solutions by the north-west corner, least-cost and Vogel’s methods.', 'Apply the MODI (u–v) method to test optimality.', 'Trace a stepping-stone loop, compute θ and reallocate.', 'Handle degeneracy, prohibited routes and maximisation.', 'Formulate and solve a transshipment problem.']
    },
    B: {
      title: 'Plants and distribution centres',
      story: 'Three plants supply 15, 25 and 10 units and four distribution centres need 5, 15, 15 and 15 — 50 units each side, so the model is balanced. The north-west corner method fills the table diagonally from the top-left for a cost of 520. The least-cost method starts at the 2-cost route and reaches 475; Vogel’s method, which looks at the regret of not using each row’s or column’s cheapest route, also gets 475. MODI then prices every empty route from the 520 plan: route S3→D1 has Δ = −9, so sending goods there saves 9 per unit. Its loop has six corners (the new cell plus five occupied ones) and θ = 5 units can move, cutting the cost to 475. One more loop (S1→D4, Δ = −4, θ = 10) gives 435, and now every Δ ≥ 0: optimal. The final plan ships S1→D2 5, S1→D4 10, S2→D2 10, S2→D3 15, S3→D1 5 and S3→D4 5.',
      life: [['🏭', 'Factories to warehouses', 'Classic transportation.'], ['🛰️', 'Satellites to ground stations', 'Capacity allocation by latency.'], ['🏫', 'Students to schools', 'Assignment by distance.'], ['📦', 'Hub-and-spoke delivery', 'Transshipment.'], ['🔁', 'Rerouting deliveries round a loop', 'Stepping stone.']],
      tech: [['Cost table', 'cᵢⱼ with supplies and demands', ''], ['Initial BFS', 'NWC / least cost / VAM', ''], ['Potentials', 'uᵢ + vⱼ = cᵢⱼ', ''], ['Improvement index', 'Δᵢⱼ = cᵢⱼ − uᵢ − vⱼ', ''], ['Loop and θ', 'Reallocation', '']],
      map: [['Unused route', 'Empty (non-basic) cell', ''], ['Saving per unit', 'Negative Δᵢⱼ', ''], ['Rerouting', 'Stepping-stone loop', ''], ['How much to move', 'θ = min of − cells', ''], ['Spare capacity', 'Dummy destination', '']],
      reality: 'Large instances are solved as minimum-cost network flow problems (network simplex) or LPs; Excel Solver handles them with SUMPRODUCT models.'
    },
    C: {
      intro: 'Every method works on the same cost table; only the way the first plan is built and improved differs.',
      math: `<div class="formula">min Σ cᵢⱼxᵢⱼ &nbsp; s.t. Σⱼ xᵢⱼ = sᵢ, Σᵢ xᵢⱼ = dⱼ, xᵢⱼ ≥ 0 &nbsp;&nbsp; basic cells = m + n − 1</div>
        <div class="formula" style="font-size:1rem">uᵢ + vⱼ = cᵢⱼ (occupied) &nbsp;&nbsp; Δᵢⱼ = cᵢⱼ − uᵢ − vⱼ (empty) &nbsp;&nbsp; VAM penalty = 2nd smallest − smallest cost</div>`,
      diagram: {
        w: 1100, h: 210, title: 'Solving a transportation problem', desc: 'Balance the table, build an initial basic feasible solution, then iterate MODI: potentials, improvement indices, loop and reallocation until no index is negative. Transshipment problems are converted to transportation problems first.',
        nodes: [['ts', 10, 140, 160, 56, 'Transshipment', '+ buffer B', 'purple'], ['bal', 10, 40, 160, 56, 'Balance', 'dummy row / col', 'slate'], ['ini', 230, 75, 190, 60, 'Initial BFS', 'NWC · least cost · VAM', 'blue'], ['uv', 480, 75, 160, 60, 'MODI', 'uᵢ + vⱼ = cᵢⱼ', 'amber'], ['d', 700, 75, 160, 60, 'Δᵢⱼ', 'all ≥ 0?', 'amber'], ['lp', 700, 160, 160, 46, 'Loop, θ', 'reallocate', 'red'], ['opt', 920, 75, 170, 60, 'Optimal plan', 'min cost', 'green']],
        edges: [['ts', 'bal', ''], ['bal', 'ini', ''], ['ini', 'uv', ''], ['uv', 'd', ''], ['d', 'lp', 'no'], ['lp', 'uv', 'repeat'], ['d', 'opt', 'yes']]
      },
      legend: [['blue', 'Initial solution'], ['amber', 'Optimality test'], ['red', 'Improvement'], ['green', 'Optimal']]
    },
    D: {
      intro: 'Each cell shows its unit cost (top right) and allocation (centre). Watch the north-west corner fill the table, Vogel’s method use row and column penalties, MODI compute u and v and price every empty cell, loops shift θ units, and a transshipment model route goods through a warehouse.',
      whatif: 'Change the cost of route S3→D1 with the slider: once it is expensive enough the optimal plan stops using it and the total cost changes.',
      reality: 'Allocations, potentials, improvement indices and loops are computed by the transportation engine; degenerate zero allocations are shown as 0.'
    },
    E: [
      ['Balance the model', 'Check Σs = Σd; add a dummy if not.', 'Equality constraints need balance.', 'Dummy at zero cost', 'Supplies, demands, costs', 'Balanced table', 'Initial plan.'],
      ['North-west corner', 'Allocate from the top-left, move right/down.', 'Fast first plan.', 'Ignores costs', 'Balanced table', 'BFS (m + n − 1 cells)', 'Better start?'],
      ['Least cost and Vogel', 'Cheapest cell first; VAM uses penalties.', 'A start close to optimal.', 'Regret = 2nd − 1st cheapest', 'Balanced table', 'Better BFS', 'Test optimality.'],
      ['MODI test', 'Potentials uᵢ, vⱼ and Δᵢⱼ.', 'Price every unused route at once.', 'uᵢ + vⱼ = cᵢⱼ', 'Occupied cells', 'Improvement indices', 'If Δ < 0, loop.'],
      ['Stepping-stone loop', 'Trace loop, θ = min of − cells, shift.', 'Move to a cheaper adjacent BFS.', 'Alternating ± corners', 'Entering cell', 'New plan, lower cost', 'Repeat until all Δ ≥ 0.'],
      ['Transshipment', 'Add buffer B to transit nodes.', 'Routes through warehouses.', 'Node as source and sink', 'Network', 'Transportation table and plan', 'Done.']
    ],
    F: [
      { term: 'Balanced transportation problem', alias: ['balanced', 'unbalanced', 'dummy', 'dummy source', 'dummy destination'], def: 'Total supply equals total demand; otherwise add a dummy row or column.', purpose: 'Makes all constraints equalities.', how: 'Dummy gets the difference at zero (or penalty) cost.', example: 'Supply 75, demand 65 → dummy demand 10.', related: 'Slack', deep: '<p>A dummy destination’s allocation is unused capacity; a dummy source’s allocation is unmet demand.</p>' },
      { term: 'North-west corner method', alias: ['north west corner', 'north-west corner', 'nwc', 'northwest corner rule'], def: 'Allocate min(supply, demand) starting top-left, then move right or down.', purpose: 'Quick initial BFS.', how: 'Ignore costs.', example: 'Cost 520 here.', related: 'Least cost', deep: '<p>Always gives a BFS with no loops but usually a poor cost.</p>' },
      { term: 'Vogel’s approximation method', alias: ['vogel', "vogel's approximation", 'vam', 'penalty method', 'least cost method', 'least cost', 'matrix minimum'], def: 'For each row/column, penalty = second smallest − smallest cost; allocate in the cheapest cell of the line with the largest penalty.', purpose: 'Good initial BFS.', how: 'Recompute penalties after each allocation.', example: 'Cost 475 here (optimum 435).', related: 'Regret', deep: '<p>The least-cost (matrix minimum) method just picks the globally cheapest remaining cell.</p>' },
      { term: 'MODI (u–v) method', alias: ['modi', 'modified distribution', 'u-v method', 'uv method', 'potentials', 'improvement index'], def: 'Solve uᵢ + vⱼ = cᵢⱼ on occupied cells; Δᵢⱼ = cᵢⱼ − uᵢ − vⱼ on empty cells.', purpose: 'Optimality test for all empty cells at once.', how: 'u₁ = 0; all Δ ≥ 0 ⇒ optimal.', example: 'Δ₃₁ = 4 − 3 − 10 = −9.', related: 'Dual variables', deep: '<p>uᵢ and vⱼ are the dual variables of the supply and demand constraints; Δᵢⱼ is the reduced cost.</p>' },
      { term: 'Stepping-stone loop', alias: ['stepping stone', 'stepping-stone', 'closed loop', 'closed path', 'theta'], def: 'Closed path from an empty cell through occupied cells with alternating + and −.', purpose: 'Reallocate while keeping row and column totals.', how: 'θ = smallest − allocation; that cell leaves.', example: 'θ = 5 on the first loop.', related: 'Pivot', deep: '<p>Each empty cell has exactly one such loop in a non-degenerate BFS.</p>' },
      { term: 'Degeneracy', alias: ['degeneracy', 'degenerate', 'epsilon', 'ε allocation'], def: 'Fewer than m + n − 1 occupied cells.', purpose: 'Potentials cannot all be computed.', how: 'Place a zero allocation in an independent (non-loop) empty cell.', example: 'A zero allocation when a row and column finish together.', related: 'Degenerate simplex', deep: '<p>The zero cell is treated as occupied; θ may then be 0.</p>' },
      { term: 'Transshipment problem', alias: ['transshipment', 'trans-shipment', 'buffer stock', 'buffer'], def: 'Shipments may pass through intermediate nodes before reaching destinations.', purpose: 'Hubs and warehouses.', how: 'Transit node: supply += B, demand += B (B = total supply).', example: 'Plants → warehouse → markets, cost 2450.', related: 'Network flow', deep: '<p>The B units on a node’s own diagonal cell are “not used for transit”.</p>' }
    ],
    G: function () {
      const t = O.balance(TP), nw = O.initial(t, 'nwc'), lc = O.initial(t, 'lcm'), va = O.initial(t, 'vam'), md = O.modi(t, nw.X), ts = O.balance(TS), tsr = O.modi(ts, O.initial(ts, 'vam').X), ub = O.balance(UB), ubr = O.modi(ub, O.initial(ub, 'vam').X);
      return {
        intro: 'Supplies (15, 25, 10), demands (5, 15, 15, 15), costs S1 (10, 2, 20, 11), S2 (12, 7, 9, 20), S3 (4, 14, 16, 18).',
        steps: [
          ['Initial solutions', `<div class="calc">north-west corner:\n${grid(t, nw.X)}\ncost ${nw.cost}\nleast cost: ${lc.cost}   Vogel: ${va.cost}\nVogel penalties step 1: rows (${va.steps[0].pen.rows.join(', ')}), columns (${va.steps[0].pen.cols.join(', ')}) → ${va.steps[0].pen.pick[0]} ${va.steps[0].pen.pick[1] + 1}</div>`],
          ['MODI from the north-west corner plan', `<div class="calc">${md.its.map((it, k) => `iteration ${k}: cost ${it.cost}; u = (${it.u.join(', ')}), v = (${it.v.join(', ')})${it.enter ? `; most negative Δ = ${it.delta[it.enter[0]][it.enter[1]]} at S${it.enter[0] + 1}→D${it.enter[1] + 1}; loop ${it.cycle.map(([i, j], q) => `${q % 2 ? '−' : '+'}(${i + 1},${j + 1})`).join(' ')}; θ = ${it.theta}` : '; all Δ ≥ 0 → optimal'}`).join('\n')}</div>`],
          ['Optimal plan', `<div class="calc">${grid(t, md.X)}\nminimum cost ${md.cost}</div>`],
          ['Unbalanced example', `<div class="calc">supply 75, demand 65 → dummy column with demand 10\noptimal cost ${ubr.cost}; dummy (unused) capacity at ${ubr.X.map((r, i) => (r[r.length - 1] ? `S${i + 1} (${r[r.length - 1]})` : null)).filter(Boolean).join(', ')}</div>`],
          ['Transshipment via a warehouse', `<div class="calc">buffer B = 300; prohibited routes cost M\nrows P1, P2, W (supply 100, 200, 300); columns W, M1, M2 (demand 300, 150, 150)\n${grid(ts, tsr.X)}\ncost ${tsr.cost}: everything goes through W (3 + 4 = 7 &lt; 8 direct; 4 + 5 = 9 &lt; 10 direct)</div>`]
        ],
        result: `<p>The optimal plan costs ${md.cost}: north-west corner was ${nw.cost - md.cost} above optimal, Vogel’s method ${va.cost - md.cost}.</p>`,
        interpret: 'Δᵢⱼ is the cost change per unit of forcing goods onto empty route (i, j): a manager asked to use S1→D1 knows it adds Δ per unit.',
        tryit: ['u₂ = 5, v₃ = 4, c₂₃ = 7 for an empty cell. Δ?', '<div class="calc">7 − 5 − 4 = <span class="hl">−2</span> → improve</div>']
      };
    },
    H: {
      tables: [
        { title: 'Initial solution methods compared', head: ['Method', 'Uses costs?', 'Cost here', 'Typical quality'], rows: [['North-west corner', 'No', '520', 'Poor'], ['Least cost', 'Yes, cheapest cell', '475', 'Good'], ['Vogel (VAM)', 'Yes, penalties', '475', 'Often optimal or near'], ['Optimal (MODI)', '—', '435', '—']] },
        { title: 'Special situations', head: ['Situation', 'Treatment'], rows: [['Supply > demand', 'Dummy destination, zero cost'], ['Demand > supply', 'Dummy source (shortage), zero or penalty cost'], ['Route not allowed', 'Cost M (very large)'], ['Maximise profit', 'Use (max profit − profit) or negate'], ['Fewer than m + n − 1 cells', 'Add a zero (ε) allocation'], ['Δᵢⱼ = 0 at optimum', 'Alternative optimal plans']] }
      ],
      choose: { options: ['North-west corner', 'Vogel', 'MODI'], questions: [['Need any feasible plan, fast, by hand', [3, 1, 0], [1, 0, 0], 'Simplest.'], ['Need a near-optimal starting plan', [0, 3, 0], [0, 1, 0], 'Penalties.'], ['Need to prove the plan is optimal', [0, 0, 3], [0, 0, 1], 'Improvement indices.']] }
    },
    I: {
      adv: [['Simple table arithmetic', 'No full simplex tableau.'], ['Integer solutions', 'Integer data ⇒ integer optimum.'], ['Δᵢⱼ gives route costs', 'Sensitivity for managers.'], ['Extends to transshipment and assignment', 'One model family.']],
      dis: [['Linear costs only', 'No volume discounts.'], ['Manual iterations are tedious', 'Large tables need software.'], ['Degeneracy needs care', 'ε allocations.']],
      lim: [['Single commodity', 'Multi-commodity needs LP.'], ['Fixed supplies and demands', 'Uncertainty needs other models.'], ['No capacities on routes', 'Use capacitated network flow.']],
      apps: [['Distribution planning', ''], ['Production allocation to plants', ''], ['Network and satellite capacity', ''], ['Hub-and-spoke logistics', '']]
    },
    J: {
      defs: [['Vogel’s approximation method', `Initial solution using ${kw('penalties')} (difference of the two lowest costs) to choose the line, then its ${kw('cheapest cell')}.`], ['MODI method', `Optimality test using ${kw('uᵢ + vⱼ = cᵢⱼ')} on occupied cells and ${kw('Δᵢⱼ = cᵢⱼ − uᵢ − vⱼ')} on empty cells.`], ['Transshipment', `A model in which goods may pass through ${kw('intermediate nodes')}, solved by adding a ${kw('buffer')} to transit nodes.`]],
      two: [['How many occupied cells does a basic solution have?', `<p>${kw('m + n − 1')}.</p>`], ['When is a transportation plan optimal?', `<p>When every empty cell has ${kw('Δᵢⱼ ≥ 0')} (minimisation).</p>`], ['How is a prohibited route handled?', `<p>Give it a very large cost ${kw('M')}.</p>`]],
      five: [['Find the VAM initial solution for the plant problem and its cost.', '<p>Penalties → row S3 (10) → cell (3,1) 5; then row S1 → (1,2) 15; … cost 475.</p>'], ['Explain degeneracy in the transportation problem and how to resolve it.', '<p>Fewer than m + n − 1 occupied cells (a row and column satisfied together); put a zero allocation in an empty cell that forms no loop and treat it as occupied.</p>']],
      ten: [['Solve the 3 × 4 plant problem: initial solution by north-west corner, then MODI to optimality, showing u, v, Δ, loops and θ.', '<p>NWC 520 → Δ₃₁ = −9, θ = 5 → 475 → Δ₁₄ = −4, θ = 10 → 435, all Δ ≥ 0. Plan: S1→D2 5, S1→D4 10, S2→D2 10, S2→D3 15, S3→D1 5, S3→D4 5.</p>']],
      numerical: [['m = 4 sources, n = 5 destinations. Occupied cells in a non-degenerate BFS?', '<div class="calc">4 + 5 − 1 = <span class="hl">8</span></div>'], ['Loop − cells hold 15, 5 and 10. θ?', '<div class="calc"><span class="hl">5</span></div>']],
      marks: '<ul class="mb-0"><li>Balanced table / initial BFS: 3.</li><li>u, v and Δ: 4.</li><li>Loops and final plan: 3.</li></ul>',
      keywords: ['balanced', 'dummy', 'north-west corner', 'least cost', 'Vogel', 'penalty', 'MODI', 'u-v', 'improvement index', 'stepping stone', 'theta', 'degeneracy', 'transshipment']
    },
    K: [
      { t: 'mcq', q: 'Vogel’s penalty for a row with remaining costs 7, 4, 9, 12 is…', o: ['3', '5', '8', '4'], a: 0, why: '7 − 4.', no: [null, 'No.', 'Max − min.', 'That is the minimum.'] },
      { t: 'tf', q: 'True or false: the north-west corner method uses the unit costs.', a: false, why: 'It ignores them.' },
      { t: 'fill', q: 'In MODI, for an occupied cell uᵢ + vⱼ = ____.', a: ['cij', 'cᵢⱼ', 'c_ij', 'the cost', 'cost'], why: 'Potentials.' },
      { t: 'num', q: 'u₃ = 3, v₁ = 10, c₃₁ = 4. Improvement index Δ₃₁?', a: -9, tol: 0, why: '4 − 3 − 10.' },
      { t: 'mcq', q: 'Supply 500, demand 420. You add…', o: ['A dummy source with 80', 'A dummy destination with 80', 'Nothing', 'Negative demand'], a: 1, why: 'Absorb excess supply.', no: ['That is for shortage.', null, 'Must balance.', 'No.'] },
      { t: 'scn', q: 'A 3 × 4 plan has only 5 occupied cells. What do you do?', o: ['It is optimal', 'Add a zero allocation in an independent empty cell', 'Delete a row', 'Use the north-west corner again'], a: 1, why: 'm + n − 1 = 6: degenerate.', no: ['Cannot tell yet.', null, 'No.', 'Unnecessary.'] },
      { t: 'order', q: 'Order one MODI iteration.', o: ['Compute uᵢ, vⱼ from occupied cells', 'Compute Δᵢⱼ for empty cells', 'Pick the most negative Δ and trace its loop', 'Shift θ = min of − cells round the loop'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Excess supply', 'Dummy destination'], ['Prohibited route', 'Cost M'], ['Transit node', 'Buffer B on both sides'], ['Δᵢⱼ = 0 at optimum', 'Alternative optimum']], why: 'Special cases.' },
      { t: 'tf', q: 'True or false: with integer supplies and demands, the transportation problem has an integer optimal solution.', a: true, why: 'Total unimodularity.' },
      { t: 'num', q: 'Total supply 600 in a transshipment network. Buffer B added to each transit node?', a: 600, tol: 0, why: 'B = total supply.' },
      { t: 'mcq', q: 'The leaving cell in a loop is…', o: ['The + cell with the largest allocation', 'The − cell with the smallest allocation', 'The entering cell', 'Any cell'], a: 1, why: 'It reaches zero first.', no: ['No.', null, 'It enters.', 'No.'] }
    ],
    L: { scenario: 'Explain how to find the cheapest shipping plan from several plants to several warehouses.', model: '<p>“I set up a <b>cost table</b> with supplies and demands and <b>balance</b> it with a dummy if needed. I build an initial plan — the <b>north-west corner</b> is fastest, but <b>Vogel’s method</b>, which allocates where the <b>penalty</b> of missing the cheapest route is largest, starts close to optimal. To test it I use <b>MODI</b>: solve uᵢ + vⱼ = cᵢⱼ on the occupied cells and compute <b>Δᵢⱼ = cᵢⱼ − uᵢ − vⱼ</b> for empty cells. If any Δ is negative, that route saves money: I trace its <b>stepping-stone loop</b>, move <b>θ</b> — the smallest amount on a minus corner — and repeat until every Δ ≥ 0. Warehouses in between are handled as <b>transshipment</b> nodes with a buffer.”</p>', checklist: ['Balance with dummy', 'Initial BFS methods', 'VAM penalties', 'u + v = c', 'Δ for empty cells', 'Loop and θ', 'Transshipment'] },
    M: {
      myths: [['VAM always gives the optimum.', 'Often close, not guaranteed (475 vs 435 here).', ''], ['A dummy row costs money.', 'Zero cost: it just records unused or unmet amounts.', ''], ['Any closed path works as a loop.', 'Corners must be occupied cells, alternating + and −.', ''], ['Degenerate plans cannot be improved.', 'Add ε and continue.', ''], ['Transshipment needs a different algorithm.', 'It becomes a transportation table with buffers.', '']],
      sheet: { def: 'Min-cost shipping from sources to destinations.', flow: 'balance → NWC / LCM / VAM → u, v → Δ → loop, θ → repeat → optimal', points: ['Basic cells = m + n − 1.', 'VAM penalty = 2nd − 1st cheapest.', 'uᵢ + vⱼ = cᵢⱼ (occupied); u₁ = 0.', 'Δᵢⱼ = cᵢⱼ − uᵢ − vⱼ; optimal if all ≥ 0.', 'Transshipment: B = total supply on transit nodes.'], keywords: ['balance', 'VAM', 'MODI', 'loop', 'transshipment'], formula: 'Δᵢⱼ = cᵢⱼ − uᵢ − vⱼ' }
    }
  });
})();
