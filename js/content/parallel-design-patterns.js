/* VisualCS content — parallel design patterns: Foster's PCAM method (partition, communicate, agglomerate, map), domain vs functional decomposition, loop parallelism and loop-carried dependences, fork/join and divide-and-conquer granularity, static vs dynamic load balancing (the prime-printing example), pipelines with replicated stages, producer/consumer and asynchronous agents, and embarrassingly parallel problems with MapReduce and Monte Carlo (sections A–M). Simulation: js/viz/parallel-design-patterns.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Loop-carried dependence: the loop writes arr[i + off]; a read of the same array at a different offset links iterations. */
  function loopDeps(write, reads) { const carried = reads.filter(r => r.arr === write.arr && r.off !== write.off).map(r => ({ ...r, distance: write.off - r.off })); return { parallel: carried.length === 0, carried }; }
  const LOOPS = [
    { code: 'C[i] = F(A[i], B[i])', write: { arr: 'C', off: 0 }, reads: [{ arr: 'A', off: 0 }, { arr: 'B', off: 0 }] },
    { code: 'C[i] = F(A[i], B[i−1])', write: { arr: 'C', off: 0 }, reads: [{ arr: 'A', off: 0 }, { arr: 'B', off: -1 }] },
    { code: 'C[i] = F(A[i], C[i−1])', write: { arr: 'C', off: 0 }, reads: [{ arr: 'A', off: 0 }, { arr: 'C', off: -1 }] }
  ];
  /** Trial-division cost of isPrime(j): divisions tried before a factor is found or √j is passed. */
  function primeCost(j) { if (j < 2) return 1; if (j % 2 === 0) return 1; let c = 1; for (let d = 3; d * d <= j; d += 2) { c++; if (j % d === 0) return c; } return c; }
  const isPrime = j => { if (j < 2) return false; if (j % 2 === 0) return j === 2; for (let d = 3; d * d <= j; d += 2) if (j % d === 0) return false; return true; };
  /** Primes in 1..N on P threads: static blocks vs dynamic (shared counter, next number to the first free thread). */
  function primes(N, P) {
    const q = Math.ceil(N / P), stat = Array.from({ length: P }, () => ({ work: 0, primes: 0 }));
    for (let j = 1; j <= N; j++) { const t = Math.min(P - 1, Math.floor((j - 1) / q)); stat[t].work += primeCost(j); if (isPrime(j)) stat[t].primes++; }
    const free = Array(P).fill(0); for (let j = 1; j <= N; j++) { let t = 0; for (let k = 1; k < P; k++) if (free[k] < free[t]) t = k; free[t] += primeCost(j) + 0; }
    const total = stat.reduce((s, x) => s + x.work, 0);
    return { stat, staticSpan: Math.max(...stat.map(s => s.work)), dynamic: free, dynamicSpan: Math.max(...free), total, ideal: total / P };
  }
  /** Pipeline of stages with times t and replica counts r, processing k items; exact schedule (each replica handles every r-th item). */
  function pipeline(t, k, r) {
    r = r || t.map(() => 1); const fin = Array.from({ length: k }, () => Array(t.length).fill(0)), cells = [];
    for (let j = 0; j < k; j++) for (let s = 0; s < t.length; s++) { const ready = s ? fin[j][s - 1] : 0, busy = j >= r[s] ? fin[j - r[s]][s] : 0, st = Math.max(ready, busy); fin[j][s] = st + t[s]; cells.push({ j, s, rep: j % r[s], st, en: st + t[s] }); }
    const serial = k * t.reduce((a, b) => a + b, 0), total = fin[k - 1][t.length - 1], bott = Math.max(...t.map((x, s) => x / r[s]));
    return { cells, total, serial, latency: t.reduce((a, b) => a + b, 0), formula: t.reduce((a, b) => a + b, 0) + (k - 1) * bott, throughput: 1 / bott };
  }
  /** MapReduce word count: map emits (word, 1), shuffle groups by key, reduce sums. */
  function wordCount(docs) { const pairs = []; docs.forEach((d, id) => d.split(/\s+/).filter(Boolean).forEach(w => pairs.push([w, 1, id]))); const groups = {}; pairs.forEach(([w, c]) => (groups[w] = groups[w] || []).push(c)); const counts = Object.fromEntries(Object.entries(groups).map(([w, v]) => [w, v.reduce((a, b) => a + b, 0)])); return { pairs, groups, counts }; }
  /** Monte Carlo π: P independent workers, n samples each, own seeded LCG; only the hit counts are combined. */
  function monteCarlo(P, n) { const parts = []; for (let w = 0; w < P; w++) { let s = (1000 + w * 7919) >>> 0, hits = 0; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let z = s; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; }; for (let i = 0; i < n; i++) { const x = r(), y = r(); if (x * x + y * y <= 1) hits++; } parts.push(hits); } const hits = parts.reduce((a, b) => a + b, 0); return { parts, hits, pi: 4 * hits / (P * n) }; }
  VCS.ppat = { loopDeps, LOOPS, primeCost, isPrime, primes, pipeline, wordCount, monteCarlo };

  VCS.defineTopic('parallel-design-patterns', {
    tagline: 'There is no recipe for parallel algorithms, but there are <b>patterns</b>. Partition, communicate, agglomerate and map. Then reach for loop parallelism, fork/join, divide-and-conquer, pipelines, producer/consumer or asynchronous agents. Watch the dependences and balance the load.',
    A: {
      what: '<p>Designing a parallel algorithm is creative work: the best parallel version of a serial algorithm is not always the obvious one. Foster’s methodical design gives a framework in four steps. <b>Partition</b> the computation or data into many small tasks, ignoring the machine. Work out the <b>communication</b> the tasks need. <b>Agglomerate</b> tasks into larger ones to cut communication and cost. <b>Map</b> them to processors, statically at design time or dynamically with load balancing. Partitioning is by data (<b>domain decomposition</b>) or by function (<b>functional decomposition</b>). Good designs keep <b>locality</b> and minimise synchronisation.</p><p>Like object-oriented design patterns, parallel <b>solution patterns</b> capture what works. <b>Loop parallel</b> (data parallelism): if each iteration depends only on its own data plus read-only data, every iteration can run in its own thread. A <b>loop-carried dependence</b> such as C[i] = F(C[i − 1]) forbids this. <b>Fork/join</b> splits a job into tasks and joins the results. Small units cause thrashing, big ones cause imbalance, so allocate statically when the work is known or use task queues and work stealing when it is not. <b>Divide and conquer</b> recurses, as in quicksort and P-FIB: a deep tree thrashes and a shallow one under-uses the cores. A <b>pipeline</b> assigns steps to threads, which gains throughput but not latency. <b>Producer/consumer</b> balances work through a shared queue, and <b>asynchronous agents</b> exchange messages with no fixed structure. <b>Embarrassingly parallel</b> problems need almost no communication and fit <b>MapReduce</b>.</p>',
      why: 'Choosing the right pattern decides most of a program’s speedup before any tuning, and the same patterns appear in OpenMP, MPI, GPU, MapReduce and Spark code.',
      problem: 'Turn a problem into concurrent tasks with little communication and balanced load, using a pattern whose behaviour you can predict.',
      where: 'Scientific simulation, web crawlers, image and video pipelines, build systems, search indexing, Monte Carlo finance, game engines, data processing frameworks.',
      happens: 'Partition (data or function) → map out communication → agglomerate to the right grain → map to processors → pick a pattern (loop, fork/join, D&C, pipeline, producer/consumer, agents) → balance the load → measure.',
      model: '<b>Running a restaurant kitchen:</b> chopping a mountain of onions is loop-parallel; a head chef splitting an order among cooks is fork/join; prep → cook → plate is a pipeline (each dish still takes as long, but more dishes leave per hour); waiters dropping tickets in a rack is producer/consumer.',
      outcomes: ['Apply the PCAM design steps.', 'Detect loop-carried dependences.', 'Compare static and dynamic load balancing.', 'Compute pipeline latency, throughput and total time.', 'Recognise embarrassingly parallel problems and express them in MapReduce.', 'Choose a pattern for a problem.']
    },
    B: {
      title: 'Ten threads, one thread doing most of the work',
      story: 'A team prints all primes below 10¹⁰ on a 10-processor machine by giving each thread one tenth of the range. Thread 0 finishes quickly and thread 9 is still running long after. Higher ranges hold fewer primes, but each prime there needs many more trial divisions, so the work is far from even. They switch to dynamic load balancing: every thread takes the next number from a shared counter with getAndIncrement(). The threads now finish almost together, but only once the counter is made atomic: their first version handed out some numbers twice. Their next job reads files, sorts them and writes them back. Reading takes 4 s per file, sorting 1 s and writing 3 s. A three-stage pipeline does six files in 28 s instead of 48. Running two readers and two writers drops it to 17 s, because the slowest stage sets the throughput.',
      life: [['🧅', 'Chopping onions', 'Loop parallel.'], ['👨‍🍳', 'Head chef splits orders', 'Fork/join.'], ['🚗', 'Car assembly line', 'Pipeline.'], ['🧾', 'Ticket rack', 'Producer/consumer.'], ['🌩️', 'Weather spotters', 'Asynchronous agents.']],
      tech: [['OpenMP parallel for', 'Loop parallel', ''], ['Java ForkJoinPool', 'Fork/join, work stealing', ''], ['TBB pipeline, Unix pipes', 'Pipelines', ''], ['Hadoop, Spark', 'MapReduce', '']],
      map: [['Onions', 'Independent iterations', ''], ['Splitting an order', 'Fork', ''], ['Assembly stations', 'Pipeline stages', ''], ['Ticket rack', 'Shared work queue', ''], ['Slowest station', 'Bottleneck stage', '']],
      reality: 'Real programs combine patterns: a pipeline whose stages are loop-parallel, or fork/join tasks drawn from producer/consumer queues with work stealing.'
    },
    C: {
      intro: 'PCAM structures the design; dependences and load decide the pattern.',
      math: `<div class="formula">PCAM: Partition → Communicate → Agglomerate → Map</div>
        <div class="formula">loop parallel ⇔ no read of a written array at another index (no loop-carried dependence)</div>
        <div class="formula">pipeline: latency Σtₛ · throughput 1 / maxₛ(tₛ/rₛ) · k items ≈ Σtₛ + (k − 1)·maxₛ(tₛ/rₛ)</div>`,
      diagram: {
        w: 1100, h: 210, title: 'Methodical design and the patterns it leads to', desc: 'Concurrency first, then locality and mapping.',
        nodes: [['p', 10, 10, 160, 56, 'Partition', 'data or function', 'blue'], ['c', 10, 140, 160, 56, 'Communicate', 'what tasks need', 'blue'], ['a', 230, 10, 170, 56, 'Agglomerate', 'right grain size', 'amber'], ['m', 230, 140, 170, 56, 'Map', 'static or dynamic', 'amber'], ['lp', 470, 10, 190, 56, 'Loop parallel', 'by data', 'green'], ['fj', 470, 140, 190, 56, 'Fork/join, D&C', 'by task', 'green'], ['pl', 730, 10, 170, 56, 'Pipeline', 'by order', 'purple'], ['pc', 730, 140, 170, 56, 'Producer/consumer', 'shared queue', 'purple'], ['ep', 950, 75, 140, 60, 'Embarrassingly', 'parallel', 'red']],
        edges: [['p', 'c', ''], ['c', 'a', ''], ['a', 'm', ''], ['m', 'lp', ''], ['m', 'fj', ''], ['m', 'pl', ''], ['m', 'pc', ''], ['lp', 'ep', ''], ['pc', 'ep', '']]
      },
      legend: [['blue', 'Concurrency and scalability'], ['amber', 'Locality and performance'], ['green', 'Patterns']]
    },
    D: {
      intro: 'Test three loops for dependences, balance prime testing statically and dynamically (slider: threads), run a read–sort–write pipeline with and without replicated stages (slider: items), and finish with embarrassingly parallel Monte Carlo π and a MapReduce word count.',
      whatif: 'In the pipeline, which stage should you replicate first, and why does replicating the 1-second sort do nothing?',
      reality: 'Dynamic balancing costs a shared-counter access per task; real code hands out chunks, not single numbers.'
    },
    E: [
      ['Design (PCAM)', 'Partition, communicate, agglomerate, map.', 'A framework.', 'Domain vs functional', 'Problem', 'Task graph', 'Loops.'],
      ['Loop parallelism', 'Independent iterations.', 'Data parallelism.', 'C[i] = F(C[i−1])', 'Loop body', 'Parallel or not', 'Balance.'],
      ['Load balancing', 'Static blocks vs dynamic counter.', 'Uneven work.', 'Primes', 'N, P', 'Makespan', 'Pipelines.'],
      ['Pipelines', 'Stages on threads.', 'Throughput.', 'Read 4, sort 1, write 3', 'Stage times', 'Total time', 'Embarrassing.'],
      ['Embarrassingly parallel', 'No communication; MapReduce.', 'Easiest wins.', 'Monte Carlo π', 'Samples', 'Estimate', 'Choose.'],
      ['Choosing a pattern', 'By data, task or order.', 'Fit the problem.', 'Pattern table', 'Problem', 'Pattern', 'Done.']
    ],
    F: [
      { term: 'PCAM', alias: ['pcam', 'foster', 'methodical design', 'partitioning', 'agglomeration', 'mapping'], def: 'Foster’s four design steps: partition into tasks, determine communication, agglomerate tasks, map them to processors.', purpose: 'Structured parallel design.', how: 'First maximise concurrency, then fix locality and cost.', example: 'Grid cells → blocks of cells → one block per core.', related: 'Domain decomposition', deep: '<p>Partitioning and communication focus on concurrency and scalability; agglomeration and mapping focus on locality and performance.</p>' },
      { term: 'Domain vs functional decomposition', alias: ['domain decomposition', 'functional decomposition', 'data decomposition', 'task decomposition', 'spmd', 'mpsd'], def: 'Domain: split the data and run the same operations on each piece. Functional: split the computation into different tasks.', purpose: 'Find concurrency.', how: 'By data (SPMD) or by task (MPSD).', example: 'Image tiles vs a decode/filter/encode chain.', related: 'PCAM', deep: '<p>The three ways to parallelise are by data, by task and by order (pipelines).</p>' },
      { term: 'Loop-carried dependence', alias: ['loop-carried dependence', 'loop carried dependence', 'loop parallel', 'data parallelism', 'dependence'], def: 'An iteration reads a value written by an earlier iteration, so iterations cannot run independently.', purpose: 'Decides whether a loop is parallel.', how: 'Look for a written array read at another index.', example: 'C[i] = F(A[i], C[i−1]).', related: 'Prefix sum', deep: '<p>Reading another array at i − 1 (B[i − 1]) is fine if that array is read-only. Some carried dependences, such as running sums, can be removed with a parallel scan.</p>' },
      { term: 'Fork/join', alias: ['fork/join', 'fork join', 'fork-join', 'divide and conquer', 'work stealing', 'task queue', 'granularity'], def: 'Split a job into tasks, run them in parallel, then wait for and combine their results; divide-and-conquer forks recursively.', purpose: 'Task parallelism.', how: 'Choose a grain size; balance with task queues or work stealing.', example: 'Parallel quicksort, tree walks, P-FIB.', related: 'Load balancing', deep: '<p>Small work units thrash on overhead; big ones leave cores idle. Deep recursion trees thrash, shallow ones under-use cores.</p>' },
      { term: 'Load balancing', alias: ['load balancing', 'static allocation', 'dynamic allocation', 'static mapping', 'dynamic mapping', 'load imbalance'], def: 'Distributing work so all processors finish at about the same time.', purpose: 'Minimise idle time.', how: 'Static when work is known; dynamic (queues, shared counter, stealing) when not.', example: 'Primes: blocks vs getAndIncrement.', related: 'Makespan', deep: '<p>The run time is the slowest processor’s finish time, so the imbalance ratio max/average directly cuts speedup.</p>' },
      { term: 'Pipeline', alias: ['pipeline', 'pipelines', 'pipeline stage', 'bottleneck', 'producer/consumer', 'producer consumer', 'asynchronous agents'], def: 'Break a task into stages run by different threads; items flow from stage to stage.', purpose: 'Throughput for many items.', how: 'Stages connected by queues or messages; replicate slow stages.', example: 'Read → sort → write.', related: 'Producer/consumer', deep: '<p>A long pipeline gives high throughput, a short one low latency. Total time ≈ Σt + (k − 1)·max t; asynchronous agents are a looser, message-driven version.</p>' },
      { term: 'Embarrassingly parallel', alias: ['embarrassingly parallel', 'delightfully parallel', 'mapreduce', 'map reduce', 'monte carlo'], def: 'A problem that splits into independent tasks needing little or no communication.', purpose: 'Near-linear speedup.', how: 'Map each item independently; combine with a simple reduce.', example: 'Monte Carlo π, rendering frames, word count.', related: 'MapReduce', deep: '<p>MapReduce applies map to every input, groups emitted (key, value) pairs by key, and reduces each group; it needs only broadcast and reduce communication.</p>' }
    ],
    G: function () {
      const M = VCS.ppat, L = M.LOOPS.map(l => [l.code, M.loopDeps(l.write, l.reads)]), pr = M.primes(20000, 4);
      const t = [4, 1, 3], p1 = M.pipeline(t, 6), p2 = M.pipeline(t, 6, [2, 1, 2]), p3 = M.pipeline(t, 6, [1, 2, 1]);
      const wc = M.wordCount(['the cat sat', 'the dog sat', 'the cat ran']), mc = M.monteCarlo(4, 25000);
      return {
        intro: 'Dependences in three loops, primes up to 20 000 on 4 threads, a read–sort–write pipeline on 6 files, a word count and Monte Carlo π.',
        steps: [
          ['Loop dependences', `<div class="calc">${L.map(([c, d]) => `${c}: ${d.parallel ? 'parallel' : `NOT parallel (carried, distance ${d.carried[0].distance})`}`).join('<br>')}</div>`],
          ['Primes, static blocks', `<div class="calc">work per thread ${pr.stat.map(s => s.work).join(', ')} · primes per block ${pr.stat.map(s => s.primes).join(', ')} · makespan ${pr.staticSpan} (ideal ${pr.ideal.toFixed(0)})</div>`],
          ['Primes, dynamic counter', `<div class="calc">finish times ${pr.dynamic.join(', ')} · makespan ${pr.dynamicSpan} · imbalance static ${(pr.staticSpan / pr.ideal).toFixed(3)} vs dynamic ${(pr.dynamicSpan / pr.ideal).toFixed(4)}</div>`],
          ['Pipeline read 4, sort 1, write 3; 6 files', `<div class="calc">serial ${p1.serial} · pipelined ${p1.total} (formula ${p1.formula}) · latency ${p1.latency} · ×2 read & write: ${p2.total} · ×2 sort only: ${p3.total}</div>`],
          ['MapReduce word count', `<div class="calc">${wc.pairs.length} pairs emitted → ${Object.entries(wc.counts).map(([w, c]) => `${w}: ${c}`).join(', ')}</div>`],
          ['Monte Carlo π, 4 × 25 000 samples', `<div class="calc">hits ${mc.parts.join(' + ')} = ${mc.hits} → π ≈ 4·${mc.hits}/100000 = ${mc.pi.toFixed(4)}</div>`]
        ],
        result: `<p>Dynamic balancing brings the primes makespan from ${pr.staticSpan} to ${pr.dynamicSpan}. Replicating the read and write stages cuts the pipeline from ${p1.total} to ${p2.total}; replicating the sort does nothing (${p3.total}).</p>`,
        interpret: 'Check dependences first, then balance the work, and in a pipeline improve only the bottleneck stage.',
        tryit: ['Stages 2, 5, 3 time units, 10 items, one thread each: total time?', '<div class="calc">10 + 9·5 = <span class="hl">55</span></div>'],
        verify: { L: L.map(([, d]) => d.parallel), st: pr.stat.map(s => s.work), sp: pr.stat.map(s => s.primes), ss: pr.staticSpan, ds: pr.dynamicSpan, total: pr.total, p: [p1.serial, p1.total, p1.formula, p2.total, p3.total], wc: wc.counts, mc: [mc.hits, mc.pi] }
      };
    },
    H: {
      tables: [
        { title: 'Solution patterns', head: ['Pattern', 'Parallelise by', 'Watch out for', 'Example'], rows: [['Loop parallel', 'Data', 'Loop-carried dependences', 'C[i] = F(A[i], B[i])'], ['Fork/join', 'Task', 'Grain size, imbalance', 'Mean of an array, tree walk'], ['Divide & conquer', 'Task (recursive)', 'Tree depth: thrashing vs idle', 'Quicksort, P-FIB'], ['Pipeline', 'Order', 'Bottleneck stage, latency', 'Read → sort → write'], ['Producer/consumer', 'Shared queue', 'Queue contention', 'Web crawler'], ['Asynchronous agents', 'Messages, no fixed structure', 'Reasoning about behaviour', 'Storm-detection agents']] },
        { title: 'Static vs dynamic mapping', head: ['', 'Static', 'Dynamic'], rows: [['Decided', 'At design / compile time', 'At run time'], ['Overhead', 'None', 'Per task (queue, counter)'], ['Best for', 'Uniform, known work (matrix addition)', 'Irregular work (tree walks, primes)'], ['Tools', 'Block / cyclic partitions', 'Task queues, work stealing']] }
      ],
      choose: { options: ['Loop parallel', 'Pipeline', 'Fork/join with work stealing'], questions: [['Apply a filter to every pixel of an image independently', [3, 0, 1], [1, 0, 0], 'Data parallel.'], ['Decode, filter and encode a stream of video frames', [1, 3, 1], [0, 1, 0], 'Stages by order.'], ['Search an unbalanced game tree', [0, 0, 3], [0, 0, 1], 'Irregular recursive tasks.']] }
    },
    I: {
      adv: [['Reusable', 'Known behaviour and pitfalls.'], ['Predictable', 'Formulas for pipelines and balance.'], ['Composable', 'Pipelines of loop-parallel stages.'], ['Framework support', 'OpenMP, TBB, ForkJoin, Spark.']],
      dis: [['No single recipe', 'Design still needs creativity.'], ['Overheads', 'Queues, counters, task creation.'], ['Dependences limit loops', 'Not every loop is parallel.']],
      lim: [['Pipeline latency', 'Each item still takes Σt.'], ['Bottleneck', 'Slowest stage caps throughput.'], ['Granularity tuning', 'Machine-dependent.']],
      apps: [['Image and video processing', ''], ['Web crawling and indexing', ''], ['Scientific grids', ''], ['Monte Carlo simulation', '']]
    },
    J: {
      defs: [['Agglomeration', `Combining ${kw('small tasks')} into larger ones to cut ${kw('communication')}.`], ['Loop-carried dependence', `An iteration uses a value ${kw('written by an earlier')} iteration.`], ['Embarrassingly parallel', `Independent tasks with ${kw('little or no communication')}.`]],
      two: [['Four steps of PCAM?', '<p>Partition, communicate, agglomerate, map.</p>'], ['Is C[i] = F(A[i], B[i−1]) loop parallel?', '<p>Yes, if B is read-only.</p>'], ['Pipeline throughput?', `<p>${kw('1 / slowest stage time')}.</p>`]],
      five: [['Explain why static allocation fails for printing primes and how to fix it.', '<p>Uneven cost per range; dynamic shared counter (atomic getAndIncrement) or chunks.</p>'], ['Compute the total time of a 3-stage pipeline (4, 1, 3) for 6 items, and with read and write doubled.', '<p>28 and 17 (the formula Σt + (k − 1)·max(t/r) estimates 18).</p>']],
      ten: [['Describe the methodical design of parallel algorithms and the main solution patterns, with an example of each.', '<p>Full answer.</p>']],
      numerical: [['Pipeline stages 4, 1, 3, 6 items: serial vs pipelined?', '<div class="calc">48 vs 8 + 5·4 = <span class="hl">28</span></div>'], ['Word count of “the cat sat / the dog sat / the cat ran”: count of “the”?', '<div class="calc"><span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>PCAM: 3.</li><li>Patterns with examples: 4.</li><li>Load balancing / pipeline analysis: 3.</li></ul>',
      keywords: ['PCAM', 'partitioning', 'communication', 'agglomeration', 'mapping', 'domain decomposition', 'functional decomposition', 'locality', 'loop parallel', 'loop-carried dependence', 'fork/join', 'divide and conquer', 'granularity', 'static allocation', 'dynamic allocation', 'work stealing', 'pipeline', 'bottleneck', 'producer/consumer', 'asynchronous agents', 'embarrassingly parallel', 'MapReduce']
    },
    K: [
      { t: 'order', q: 'Order Foster’s design steps.', o: ['Partition', 'Communicate', 'Agglomerate', 'Map'], why: 'PCAM.' },
      { t: 'mcq', q: 'Which loop is NOT loop-parallel?', o: ['C[i] = F(A[i], C[i−1])', 'C[i] = F(A[i], B[i])', 'C[i] = F(A[i], B[i−1]) with B read-only', 'C[i] = A[i] * 2'], a: 0, why: 'Reads its own previous output.', no: [null, 'Independent.', 'B is read-only.', 'Independent.'] },
      { t: 'num', q: 'Pipeline stages 4, 1, 3 (one thread each), 6 items: total time?', a: 28, tol: 0, why: '8 + 5·4.' },
      { t: 'num', q: 'Same pipeline with the read and write stages doubled: exact total time?', a: 17, tol: 0, why: 'Bottleneck becomes 2; the exact schedule finishes at 17.' },
      { t: 'tf', q: 'True or false: a pipeline reduces the time to process a single item.', a: false, why: 'Latency stays Σt; throughput improves.' },
      { t: 'mcq', q: 'Why does static block allocation balance prime testing badly?', o: ['Work per number grows with the number', 'There are more primes at the top of the range', 'Threads start at different times', 'Blocks overlap'], a: 0, why: 'Trial division up to √j.', no: [null, 'Fewer primes there.', 'No.', 'No.'] },
      { t: 'match', q: 'Match the problem to a pattern.', o: [['Filter every pixel', 'Loop parallel'], ['Read → sort → write many files', 'Pipeline'], ['Recursive quicksort', 'Divide and conquer'], ['Crawler adding links to a queue', 'Producer/consumer']], why: 'Patterns.' },
      { t: 'fill', q: 'Combining small tasks into larger ones to reduce communication is called ____.', a: ['agglomeration'], why: 'PCAM step 3.' },
      { t: 'scn', q: 'A fork/join program creates one task per array element of a 10⁸-element sum and runs slower than serial. Fix?', o: ['Use larger work units (a coarser grain)', 'Use more threads', 'Use a pipeline', 'Add a lock per element'], a: 0, why: 'Task overhead dominates.', no: [null, 'More overhead.', 'Wrong pattern.', 'Slower.'] },
      { t: 'mcq', q: 'MapReduce groups the (key, value) pairs emitted by map…', o: ['By key, then calls reduce once per key', 'By value', 'By input file', 'Randomly'], a: 0, why: 'Shuffle and sort by key.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'num', q: 'Stages 2, 5, 3, 10 items, one thread each: total time?', a: 55, tol: 0, why: '10 + 9·5.' }
    ],
    L: { scenario: 'Explain how to design a parallel solution and choose a pattern.', model: '<p>“I follow Foster’s <b>PCAM</b> method: <b>partition</b> the data or the functions into many small tasks, work out the <b>communication</b> between them, <b>agglomerate</b> tasks to reduce communication, and <b>map</b> them to processors, statically or dynamically. Then I pick a pattern. <b>Loop parallel</b> works when iterations are independent: C[i] = F(A[i], B[i − 1]) is fine if B is read-only, but C[i] = F(A[i], C[i − 1]) carries a dependence. <b>Fork/join</b> and <b>divide-and-conquer</b> need the right grain size. A <b>pipeline</b> improves throughput: stages of 4, 1 and 3 s handle six items in 28 s, not 48, and replicating the slow stages gives 17 s. When work is uneven, as in prime testing, <b>dynamic</b> balancing with a shared atomic counter beats static blocks. <b>Embarrassingly parallel</b> problems such as Monte Carlo fit MapReduce with almost no communication.”</p>', checklist: ['PCAM', 'Decomposition types', 'Loop dependence test', 'Fork/join grain', 'Pipeline numbers', 'Load balancing', 'Embarrassingly parallel / MapReduce'] },
    M: {
      myths: [['Any loop can be parallelised.', 'Not with carried dependences.', ''], ['Pipelines make each item faster.', 'Only throughput improves.', ''], ['Smaller tasks are always better.', 'Overhead thrashes.', ''], ['Splitting a range evenly splits the work evenly.', 'Cost per item varies.', ''], ['Replicating any stage helps.', 'Only the bottleneck matters.', '']],
      sheet: { def: 'Reusable structures for parallel algorithms, found by PCAM.', flow: 'partition → communicate → agglomerate → map → pattern', points: ['Loop parallel: no carried dependence.', 'Fork/join: tune grain.', 'Dynamic balancing for irregular work.', 'Pipeline: Σt + (k − 1)·max t.', 'Embarrassingly parallel → MapReduce.'], keywords: ['PCAM', 'loop parallel', 'pipeline', 'load balancing'], formula: 'T ≈ Σtₛ + (k − 1)·maxₛ(tₛ/rₛ)' }
    }
  });
})();
