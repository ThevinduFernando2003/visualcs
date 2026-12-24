/* VisualCS content — multithreaded algorithms: dynamic multithreading with spawn, sync and parallel loops, the computation DAG of strands, work T₁ and span T∞, the work and span laws, speedup, parallelism and slackness, greedy scheduling (T_P ≤ T₁/P + T∞), P-FIB, parallel loops such as MAT-VEC, and determinacy races (sections A–M). Simulation: js/viz/multithreaded-algorithms.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Build the computation DAG of P-FIB(n): strands {id, kind, n, preds}. */
  function pfibDag(n) {
    const nodes = [], edges = [];
    const add = (kind, k, depth) => { nodes.push({ id: nodes.length, kind, n: k, depth }); return nodes.length - 1; };
    const go = (k, depth) => { if (k <= 1) { const s = add('base', k, depth); return [s, s]; } const a = add('spawn', k, depth); const [c1s, c1e] = go(k - 1, depth + 1); edges.push([a, c1s]); const b = add('call', k, depth); edges.push([a, b]); const [c2s, c2e] = go(k - 2, depth + 1); edges.push([b, c2s]); const c = add('sync', k, depth); edges.push([c1e, c], [c2e, c], [b, c]); return [a, c]; };
    go(n, 0);
    return { nodes, edges };
  }
  /** Work = number of strands; span = longest path (unit strands), with the critical path. */
  function workSpan(G) { const n = G.nodes.length, succ = Array.from({ length: n }, () => []), indeg = Array(n).fill(0); G.edges.forEach(([u, v]) => { succ[u].push(v); indeg[v]++; }); const order = [], q = []; indeg.forEach((d, v) => { if (!d) q.push(v); }); const deg = indeg.slice(); while (q.length) { const v = q.shift(); order.push(v); succ[v].forEach(w => { if (!--deg[w]) q.push(w); }); } const L = Array(n).fill(1), from = Array(n).fill(-1); order.forEach(v => succ[v].forEach(w => { if (L[v] + 1 > L[w]) { L[w] = L[v] + 1; from[w] = v; } })); let end = 0; L.forEach((l, v) => { if (l > L[end]) end = v; }); const path = []; for (let v = end; v >= 0; v = from[v]) path.unshift(v); return { work: n, span: L[end], path, succ, indeg }; }
  /** Greedy scheduler on P processors: each step runs min(P, ready) ready strands. */
  function greedy(G, P) { const { succ, indeg } = workSpan(G), deg = indeg.slice(); let ready = deg.map((d, v) => d ? -1 : v).filter(v => v >= 0), steps = 0, complete = 0, incomplete = 0; const timeline = []; while (ready.length) { const run = ready.slice(0, P), rest = ready.slice(P); steps++; if (run.length === P) complete++; else incomplete++; timeline.push(run.length); const nxt = []; run.forEach(v => succ[v].forEach(w => { if (!--deg[w]) nxt.push(w); })); ready = rest.concat(nxt); } return { TP: steps, complete, incomplete, timeline }; }
  const fibWork = n => n <= 1 ? 1 : 3 + fibWork(n - 1) + fibWork(n - 2);
  const fibSpan = n => n <= 1 ? 1 : Math.max(2 + fibSpan(n - 1), 3 + fibSpan(n - 2));
  /** Determinacy race: two strands each do r = x; r = r + 1; x = r. Enumerate interleavings. */
  function race() { const out = {}; const go = (i, j, x, r1, r2, trace) => { if (i === 3 && j === 3) { out[x] = (out[x] || 0) + 1; return; } const step = (k, x, r) => k === 0 ? [x, x] : k === 1 ? [x, r + 1] : [r, r]; if (i < 3) { const [nx, nr] = step(i, x, r1); go(i + 1, j, nx, nr, r2); } if (j < 3) { const [nx, nr] = step(j, x, r2); go(i, j + 1, nx, r1, nr); } }; go(0, 0, 0, 0, 0); return out; }
  /** MAT-VEC on n×n: work Θ(n²), span Θ(lg n) + Θ(n). */
  const matvec = n => ({ work: n * n, span: Math.ceil(Math.log2(n)) + n, par: n * n / (Math.ceil(Math.log2(n)) + n) });
  VCS.mt = { pfibDag, workSpan, greedy, fibWork, fibSpan, race, matvec };

  VCS.defineTopic('multithreaded-algorithms', {
    tagline: 'With just <b>spawn</b>, <b>sync</b> and <b>parallel for</b>, an algorithm states what may run at once. Its cost is two numbers: <b>work T₁</b> (total strands) and <b>span T∞</b> (longest dependency chain). Their ratio, the <b>parallelism</b>, caps the speedup, and a greedy scheduler gets close: T_P ≤ T₁/P + T∞.',
    A: {
      what: 'Multithreaded algorithms extend the serial model to parallel computers that can execute several instructions at once — multicore chips, clusters, supercomputers. Shared memory, where all processors see a common memory, is the trend and is the model used here. Programming threads directly (creating, destroying, balancing work) is difficult and error-prone, so concurrency platforms (Cilk, OpenMP tasks, Intel TBB, Java fork/join) provide a scheduler that maps logical parallelism onto real processors and balances load automatically. Dynamic multithreading lets the programmer specify only the logical parallelism, with three keywords. spawn before a procedure call lets the caller continue while the child runs; it says the two may run concurrently, not that they must — the scheduler decides. sync makes a procedure wait for all children it has spawned; every procedure executes an implicit sync before it returns. parallel for marks a loop whose iterations may run concurrently. Deleting the three keywords gives the serialisation — an ordinary serial program computing the same result — so the model simply extends serial programming, nested parallelism follows naturally from divide-and-conquer, and performance can be analysed with recurrences. Example: Fibonacci. FIB(n) returns FIB(n − 1) + FIB(n − 2), taking Θ(φⁿ) time. P-FIB(n) writes x = spawn P-FIB(n − 1); y = P-FIB(n − 2); sync; return x + y. A multithreaded computation is a directed acyclic graph (DAG): vertices are strands — maximal chains of instructions with no parallel control — and an edge (u, v) means u must execute before v. A strand with two successors has spawned one of them; a strand with several predecessors follows a sync. Strands connected by a path are logically in series; otherwise they are logically in parallel. Two measures characterise performance on an ideal parallel computer (identical processors, sequentially consistent memory, scheduling cost ignored). Work T₁ is the total time on one processor — with unit strands, the number of vertices. Span T∞ is the length of the longest path, the critical path — the time with unlimited processors. P-FIB(4) has 17 strands and a critical path of 8, so T₁ = 17 and T∞ = 8. Two laws bound the running time T_P on P processors. Work law: T_P ≥ T₁/P, because P processors do at most P units of work per step. Span law: T_P ≥ T∞, because P processors cannot beat unlimited ones. Speedup is T₁/T_P ≤ P; it is linear when T₁/T_P = Θ(P) and perfect linear when it equals P. Parallelism T₁/T∞ is both the average work per step along the critical path and the maximum possible speedup: with more processors than the parallelism, perfect linear speedup is impossible. Slackness (T₁/T∞)/P is the factor by which the parallelism exceeds the number of processors; with slackness below 1 perfect speedup is out of reach. Scheduling: a greedy scheduler assigns as many ready strands as possible each step. In a complete step at least P strands are ready and all processors work; in an incomplete step all ready strands run. Complete steps number at most T₁/P and each incomplete step shortens the remaining critical path, so T_P ≤ T₁/P + T∞ — within a factor 2 of optimal, and near-perfect linear speedup when slackness is large (T_P ≈ T₁/P when P ≪ T₁/T∞). P-FIB has work Θ(φⁿ) and span Θ(n), so its parallelism Θ(φⁿ/n) grows enormously. Parallel loops are implemented by divide-and-conquer spawning: a parallel for over n iterations becomes a binary tree of spawns with span Θ(lg n) plus the largest iteration’s span. MAT-VEC (y = Ax) with a parallel for over rows and a serial inner loop has work Θ(n²), span Θ(lg n) + Θ(n) = Θ(n), and parallelism Θ(n). Finally, a multithreaded algorithm is deterministic if it always does the same thing on the same input, and non-deterministic otherwise. A determinacy race occurs when two logically parallel instructions access the same memory location and at least one writes. In RACE-EXAMPLE, x = 0 and then two parallel iterations each execute x = x + 1, which is really load, increment, store; interleavings can make both strands read 0, so x ends as 1 instead of 2. Races are avoided by making parallel strands independent — writing to different locations — or by using locks and atomic operations, at some cost.',
      why: 'Every modern processor is parallel; work and span let you predict scalability before writing code, and avoiding races is what makes parallel code correct.',
      problem: 'Express and analyse parallel algorithms independently of the number of processors, and execute them efficiently and correctly.',
      where: 'Cilk and OpenCilk, OpenMP tasks, Intel TBB, Java ForkJoinPool, .NET TPL, Rust Rayon, GPU kernels, parallel libraries for sorting and linear algebra.',
      happens: 'Write serial code + spawn/sync/parallel for → computation DAG → measure T₁ and T∞ → parallelism T₁/T∞ → greedy scheduler gives T_P ≤ T₁/P + T∞.',
      model: '<b>A kitchen preparing a banquet:</b> the work is the total number of tasks; the span is the longest chain of tasks that must happen in order (marinate → roast → rest → carve). More cooks help only until that chain dominates.',
      outcomes: ['Use spawn, sync and parallel for.', 'Draw and read a computation DAG.', 'Compute work, span, parallelism and slackness.', 'Apply the work and span laws and the greedy bound.', 'Recognise and avoid determinacy races.']
    },
    B: {
      title: 'Why 64 cores ran only 2× faster',
      story: 'A developer parallelises a computation whose DAG has work 1,000,000 strand-units but a critical path of 500,000: half the work is one long serial chain. The parallelism is T₁/T∞ = 2, so no machine can run it more than twice as fast. Sixty-four cores give a slackness of 2/64, which is far below 1. After restructuring the chain into a balanced divide-and-conquer, the span drops to about 2,000 and the parallelism rises to 500. Now the greedy bound promises T₆₄ ≤ 1,000,000/64 + 2,000 ≈ 17,600 units, close to perfect speedup.',
      life: [['🍳', 'Banquet kitchen', 'Work vs critical chain.'], ['🏗️', 'Building a house', 'Foundations before walls.'], ['📦', 'Warehouse pickers', 'Greedy assignment.'], ['🧾', 'Two clerks editing one ledger', 'Race condition.'], ['🚗', 'Assembly line', 'Pipelined strands.']],
      tech: [['Cilk / OpenCilk', 'spawn, sync', ''], ['OpenMP', 'parallel for, tasks', ''], ['Java ForkJoin', 'Work stealing', ''], ['Race detectors', 'Cilksan, TSan', '']],
      map: [['Total tasks', 'Work T₁', ''], ['Longest chain', 'Span T∞', ''], ['Cooks', 'Processors P', ''], ['Two cooks, one pot', 'Determinacy race', '']],
      reality: 'Real schedulers use randomised work stealing, which achieves T_P = T₁/P + O(T∞) in expectation with low overhead.'
    },
    C: {
      intro: 'Two numbers predict parallel performance.',
      math: `<div class="formula">work law T_P ≥ T₁/P &nbsp;·&nbsp; span law T_P ≥ T∞ &nbsp;·&nbsp; speedup T₁/T_P ≤ P &nbsp;·&nbsp; parallelism T₁/T∞ &nbsp;·&nbsp; slackness (T₁/T∞)/P</div>
        <div class="formula">greedy: T_P ≤ T₁/P + T∞ · series: work and span add · parallel: work adds, span = max</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From program to running time', desc: 'Keywords give a DAG; work and span bound every schedule.',
        nodes: [['p', 10, 70, 180, 60, 'Program', 'spawn / sync / parallel', 'blue'], ['d', 240, 70, 170, 60, 'Computation DAG', 'strands', 'purple'], ['w', 470, 10, 190, 56, 'Work T₁', '# strands', 'green'], ['s', 470, 134, 190, 56, 'Span T∞', 'critical path', 'red'], ['par', 720, 70, 160, 60, 'Parallelism', 'T₁ / T∞', 'amber'], ['g', 930, 70, 150, 60, 'Greedy', 'T₁/P + T∞', 'green']],
        edges: [['p', 'd', ''], ['d', 'w', ''], ['d', 's', ''], ['w', 'par', ''], ['s', 'par', ''], ['par', 'g', '']]
      },
      legend: [['green', 'Work'], ['red', 'Span'], ['amber', 'Parallelism']]
    },
    D: {
      intro: 'Build P-FIB(n)’s DAG, trace its critical path, then schedule it greedily on P processors and compare T_P with the bounds; finally, watch a race lose an update.',
      whatif: 'Raise P beyond the parallelism: does T_P keep falling?',
      reality: 'Spawning very small tasks costs more than it saves; real code coarsens the base case.'
    },
    E: [
      ['Model', 'spawn, sync, parallel for.', 'Logical parallelism.', 'Serialisation', 'Serial code', 'Parallel code', 'DAG.'],
      ['Computation DAG', 'Strands and dependencies.', 'Series vs parallel.', 'P-FIB(4): 17 strands', 'Program', 'DAG', 'Measures.'],
      ['Work & span', 'T₁ and T∞.', 'Laws bound T_P.', 'Critical path', 'DAG', 'T₁, T∞', 'Speedup.'],
      ['Speedup & parallelism', 'T₁/T_P ≤ P; T₁/T∞.', 'Max speedup.', 'Slackness', 'P', 'Limits', 'Schedule.'],
      ['Greedy scheduling', 'Complete / incomplete steps.', 'T₁/P + T∞.', '2-competitive', 'DAG, P', 'T_P', 'Loops.'],
      ['Loops & races', 'Parallel for; determinacy races.', 'Correctness.', 'MAT-VEC', 'Code', 'Safe code', 'Done.']
    ],
    F: [
      { term: 'Dynamic multithreading', alias: ['dynamic multithreading', 'multithreaded algorithm', 'multithreaded algorithms', 'spawn', 'sync', 'parallel for'], def: 'Specifying logical parallelism with spawn, sync and parallel loops; a scheduler maps it to processors.', purpose: 'Simple parallel programming.', how: 'Three keywords.', example: 'P-FIB.', related: 'Serialisation', deep: '<p>Cilk, OpenMP tasks.</p>' },
      { term: 'Computation DAG', alias: ['computation dag', 'strand', 'strands', 'dag'], def: 'Strands as vertices, dependencies as edges.', purpose: 'Model execution.', how: 'Spawn/continuation/return edges.', example: 'P-FIB(4): 17 strands.', related: 'Critical path', deep: '<p>Series vs parallel strands.</p>' },
      { term: 'Work', alias: ['work', 't1', 't₁'], def: 'Total time on one processor: the number (cost) of strands.', purpose: 'Total effort.', how: 'Sum over strands.', example: 'T₁ = 17.', related: 'Work law', deep: '<p>T_P ≥ T₁/P.</p>' },
      { term: 'Span', alias: ['span', 'critical path', 't∞', 'depth'], def: 'Longest path in the DAG: time with unlimited processors.', purpose: 'Inherent serial part.', how: 'Longest path.', example: 'T∞ = 8.', related: 'Span law', deep: '<p>T_P ≥ T∞.</p>' },
      { term: 'Parallelism', alias: ['parallelism', 'slackness', 'parallel slackness', 'speedup'], def: 'T₁/T∞: the maximum possible speedup.', purpose: 'Predict scalability.', how: 'Ratio.', example: 'P-FIB(4): 17/8.', related: 'Slackness', deep: '<p>Slackness = parallelism / P.</p>' },
      { term: 'Greedy scheduler', alias: ['greedy scheduler', 'greedy scheduling', 'complete step', 'incomplete step'], def: 'Runs as many ready strands as possible each step.', purpose: 'Near-optimal schedule.', how: 'T_P ≤ T₁/P + T∞.', example: 'Within 2× optimal.', related: 'Work stealing', deep: '<p>Complete steps ≤ T₁/P.</p>' },
      { term: 'Determinacy race', alias: ['determinacy race', 'race condition', 'race', 'data race'], def: 'Two logically parallel instructions access the same location and one writes.', purpose: 'Source of bugs.', how: 'Avoid shared writes.', example: 'x = x + 1 twice → 1.', related: 'Locks, atomics', deep: '<p>Makes code non-deterministic.</p>' }
    ],
    G: function () {
      const M = VCS.mt, G = M.pfibDag(4), ws = M.workSpan(G), g2 = M.greedy(G, 2), g3 = M.greedy(G, 3);
      const G10 = M.pfibDag(10), ws10 = M.workSpan(G10), Ps = [1, 2, 4, 8, 16, 32].map(P => [P, M.greedy(G10, P).TP]);
      const R = M.race(), mv = M.matvec(1024);
      return {
        intro: 'P-FIB DAGs, greedy schedules, a race and MAT-VEC.',
        steps: [
          ['P-FIB(4)', `<div class="calc">work ${ws.work} · span ${ws.span} · parallelism ${(ws.work / ws.span).toFixed(3)}</div>`],
          ['Greedy on P-FIB(4)', `<div class="calc">P = 2: T₂ = ${g2.TP} (bounds ${Math.max(ws.work / 2, ws.span)} … ${ws.work / 2 + ws.span}) · P = 3: T₃ = ${g3.TP}</div>`],
          ['P-FIB(10)', `<div class="calc">work ${ws10.work} (formula ${M.fibWork(10)}) · span ${ws10.span} (formula ${M.fibSpan(10)}) · parallelism ${(ws10.work / ws10.span).toFixed(1)}</div>`],
          ['Greedy scaling', `<div class="calc">${Ps.map(([P, t]) => `P=${P}: ${t}`).join(' · ')}</div>`],
          ['Race', `<div class="calc">20 interleavings of two x = x + 1: x = 2 in ${R[2]}, x = 1 in ${R[1]}</div>`],
          ['MAT-VEC n = 1024', `<div class="calc">work ${mv.work} · span ${mv.span} · parallelism ≈ ${mv.par.toFixed(0)}</div>`]
        ],
        result: `<p>P-FIB(10) has parallelism ${(ws10.work / ws10.span).toFixed(0)}; beyond that many processors T_P flattens at the span ${ws10.span}.</p>`,
        interpret: 'Work divided by P and the span are the two floors; greedy scheduling sits just above their sum.',
        tryit: ['T₁ = 1000, T∞ = 10, P = 10: greedy bound?', '<div class="calc">100 + 10 = <span class="hl">110</span></div>'],
        verify: { w: ws.work, s: ws.span, path: ws.path.length, t2: g2.TP, t3: g3.TP, w10: ws10.work, s10: ws10.span, fw: M.fibWork(10), fs: M.fibSpan(10), Ps, R, mv }
      };
    },
    H: {
      tables: [
        { title: 'Performance measures', head: ['Measure', 'Definition', 'Bound / meaning'], rows: [['Work T₁', 'Time on 1 processor', 'T_P ≥ T₁/P'], ['Span T∞', 'Critical-path length', 'T_P ≥ T∞'], ['Speedup', 'T₁/T_P', '≤ P'], ['Parallelism', 'T₁/T∞', 'Max speedup'], ['Slackness', '(T₁/T∞)/P', '< 1: no perfect speedup']] },
        { title: 'Composing work and span', head: ['Composition', 'Work', 'Span'], rows: [['A then B (series)', 'T₁(A) + T₁(B)', 'T∞(A) + T∞(B)'], ['A ∥ B (parallel)', 'T₁(A) + T₁(B)', 'max(T∞(A), T∞(B))'], ['parallel for, n iters', 'Σ iter work', 'Θ(lg n) + max iter span']] }
      ],
      choose: { options: ['Restructure for more parallelism', 'Add processors', 'Reduce work'], questions: [['Parallelism 3, running on 32 cores', [3, 0, 1], [1, 0, 0], 'Span-bound.'], ['Parallelism 10 000, 8 cores, near T₁/8 already', [0, 3, 1], [0, 1, 0], 'Scale out.'], ['Parallel version does 5× the serial work', [1, 0, 3], [0, 0, 1], 'Work-efficiency.']] }
    },
    I: {
      adv: [['Processor-oblivious', 'Same code, any P.'], ['Analysable', 'Work and span recurrences.'], ['Serial semantics', 'Delete keywords → serial.'], ['Automatic balancing', 'Scheduler.']],
      dis: [['Races', 'Shared writes.'], ['Spawn overhead', 'Tiny tasks.'], ['Memory effects ignored', 'Caches, bandwidth.']],
      lim: [['Ideal machine model', 'No communication cost.'], ['Shared memory only', 'Not distributed.'], ['Span can dominate', 'Serial chains.']],
      apps: [['Parallel sorting', ''], ['Linear algebra', ''], ['Graph analytics', ''], ['Game engines', '']]
    },
    J: {
      defs: [['Work', `Total time on ${kw('one processor')}, T₁.`], ['Span', `Length of the ${kw('critical path')}, T∞.`], ['Determinacy race', `Two ${kw('logically parallel')} accesses to one location, at least one a ${kw('write')}.`]],
      two: [['Work and span laws?', `<p>${kw('T_P ≥ T₁/P')} and ${kw('T_P ≥ T∞')}.</p>`], ['Parallelism?', '<p>T₁/T∞, the maximum speedup.</p>'], ['Greedy bound?', `<p>${kw('T_P ≤ T₁/P + T∞')}.</p>`]],
      five: [['Draw the DAG of P-FIB(4) and find work and span.', '<p>17 and 8.</p>'], ['Explain a determinacy race with an example.', '<p>x = x + 1 in parallel.</p>']],
      ten: [['Explain the dynamic multithreading model and its performance measures with P-FIB and MAT-VEC.', '<p>Full answer.</p>']],
      numerical: [['T₁ = 10⁶, T∞ = 10³: parallelism?', '<div class="calc"><span class="hl">1000</span></div>'], ['Same with P = 100: slackness?', '<div class="calc"><span class="hl">10</span></div>']],
      marks: '<ul class="mb-0"><li>Model: 2.</li><li>DAG, work, span: 4.</li><li>Scheduling and races: 4.</li></ul>',
      keywords: ['dynamic multithreading', 'spawn', 'sync', 'parallel for', 'serialisation', 'strand', 'computation DAG', 'work', 'span', 'critical path', 'work law', 'span law', 'speedup', 'parallelism', 'slackness', 'greedy scheduler', 'determinacy race']
    },
    K: [
      { t: 'num', q: 'Work of the P-FIB(4) computation DAG (unit strands)?', a: 17, tol: 0, why: '17 strands.' },
      { t: 'num', q: 'Span of P-FIB(4)?', a: 8, tol: 0, why: 'Critical path.' },
      { t: 'mcq', q: 'The span law states…', o: ['T_P ≥ T∞', 'T_P ≥ T₁/P', 'T_P ≤ T₁/P + T∞', 'T₁ ≥ T∞'], a: 0, why: 'Unlimited processors bound.', no: [null, 'Work law.', 'Greedy bound.', 'True but not the law.'] },
      { t: 'mcq', q: 'Parallelism T₁/T∞ is…', o: ['The maximum possible speedup', 'The number of processors', 'The running time', 'The number of spawns'], a: 0, why: 'Upper bound.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: spawn forces the child to run concurrently with the parent.', a: false, why: 'Only permits it.' },
      { t: 'order', q: 'Order the steps from code to running time.', o: ['Add spawn/sync to serial code', 'Form the computation DAG', 'Compute work and span', 'Schedule greedily on P processors'], why: 'Pipeline.' },
      { t: 'match', q: 'Match composition to span.', o: [['A then B', 'Sum of spans'], ['A in parallel with B', 'Max of spans'], ['parallel for n iterations', 'Θ(lg n) + max iteration'], ['Serialisation', 'Delete keywords']], why: 'Rules.' },
      { t: 'fill', q: 'With T₁ = 1200, T∞ = 20, P = 6, the greedy bound gives T_P ≤ ____.', a: ['220'], why: '200 + 20.' },
      { t: 'scn', q: 'Two parallel iterations each execute x = x + 1 starting from x = 0. Possible final values?', o: ['1 or 2', 'Always 2', 'Always 1', '0, 1 or 2'], a: 0, why: 'Lost update.', no: [null, 'Race.', 'Not always.', 'Both increment.'] },
      { t: 'num', q: 'Slackness when parallelism is 64 and P = 16?', a: 4, tol: 0, why: '64/16.' }
    ],
    L: { scenario: 'Explain how multithreaded algorithms are modelled and analysed.', model: '<p>“<b>Dynamic multithreading</b> adds <b>spawn</b>, <b>sync</b> and <b>parallel for</b> to serial code; deleting them gives the serialisation, and a scheduler maps the logical parallelism to processors. Execution is a <b>computation DAG</b> of strands. <b>Work</b> T₁ is the total strands and <b>span</b> T∞ the critical path: P-FIB(4) has T₁ = 17, T∞ = 8. The <b>work law</b> T_P ≥ T₁/P and <b>span law</b> T_P ≥ T∞ bound any schedule; speedup T₁/T_P ≤ P; <b>parallelism</b> T₁/T∞ is the maximum speedup and <b>slackness</b> its ratio to P. A <b>greedy scheduler</b> achieves T_P ≤ T₁/P + T∞, near-perfect when slackness is high. A parallel loop adds Θ(lg n) span; MAT-VEC has span Θ(n). <b>Determinacy races</b> — parallel accesses with a write — make results vary, as when two x = x + 1 give 1.”</p>', checklist: ['spawn/sync/parallel for', 'Serialisation', 'DAG', 'Work', 'Span', 'Work law', 'Span law', 'Speedup', 'Parallelism', 'Slackness', 'Greedy bound', 'Parallel loops', 'Races'] },
    M: {
      myths: [['spawn creates a thread that runs immediately.', 'It permits parallelism.', ''], ['More processors always help.', 'Not beyond parallelism.', ''], ['Span is total work / P.', 'Longest path.', ''], ['Races only crash programs.', 'Silent wrong answers.', ''], ['Greedy scheduling is far from optimal.', 'Within 2×.', '']],
      sheet: { def: 'Parallel algorithms via spawn/sync; analysed by work and span.', flow: 'code → DAG → T₁, T∞ → T₁/T∞ → T_P ≤ T₁/P + T∞', points: ['Work law T₁/P.', 'Span law T∞.', 'Parallelism = max speedup.', 'Greedy 2-competitive.', 'Avoid determinacy races.'], keywords: ['work', 'span', 'parallelism', 'race'], formula: 'max(T₁/P, T∞) ≤ T_P ≤ T₁/P + T∞' }
    }
  });
})();
