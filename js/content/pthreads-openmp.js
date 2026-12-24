/* VisualCS content — shared-memory programming with Pthreads and OpenMP: creating and joining threads, races on shared variables and lost updates, mutexes vs busy-waiting, read-write locks, the OpenMP parallel / critical / reduction directives, the trapezoidal rule, and loop scheduling (static, static with chunks, dynamic, guided) (sections A–M). Simulation: js/viz/pthreads-openmp.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Two threads each run n × (r = x; r = r + 1; x = r). Enumerate every interleaving; return {final value: count}. */
  function lostUpdates(n) {
    const out = {}, L = 3 * n;
    const go = (i, j, x, r1, r2) => { if (i === L && j === L) { out[x] = (out[x] || 0) + 1; return; } const step = (k, x, r) => k % 3 === 0 ? [x, x] : k % 3 === 1 ? [x, r + 1] : [r, r]; if (i < L) { const [nx, nr] = step(i, x, r1); go(i + 1, j, nx, nr, r2); } if (j < L) { const [nx, nr] = step(j, x, r2); go(i, j + 1, nx, r1, nr); } };
    go(0, 0, 0, 0, 0); return out;
  }
  /** OpenMP loop schedules over iterations 0..N−1 with cost(i); returns chunks {th, a, b, t0, t1}, per-thread finish and makespan. */
  function schedule(kind, N, P, chunk, cost) {
    const chunks = [], free = Array(P).fill(0), w = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += cost(i); return s; };
    const give = (th, a, b) => { const t0 = free[th], t1 = t0 + w(a, b); chunks.push({ th, a, b, t0, t1 }); free[th] = t1; };
    if (kind === 'static' && !chunk) { const q = Math.ceil(N / P); for (let t = 0; t < P; t++) if (t * q < N) give(t, t * q, Math.min(N, (t + 1) * q)); }
    else if (kind === 'static') { for (let a = 0, c = 0; a < N; a += chunk, c++) give(c % P, a, Math.min(N, a + chunk)); }
    else { let a = 0; while (a < N) { const size = kind === 'guided' ? Math.max(chunk || 1, Math.ceil((N - a) / P)) : (chunk || 1); let th = 0; for (let t = 1; t < P; t++) if (free[t] < free[th]) th = t; give(th, a, Math.min(N, a + size)); a += size; } }
    return { chunks, free, makespan: Math.max(...free), total: w(0, N), ideal: w(0, N) / P };
  }
  /** Readers–writer lock with FIFO admission: requests [kind 'R'|'W', arrival, duration]; also the same requests under a plain mutex. */
  function rwlock(reqs, exclusiveAll) {
    const out = [], active = []; let t = 0;
    reqs.forEach(([kind, arr, dur], id) => {
      t = Math.max(t, arr);
      const conflict = a => exclusiveAll || kind === 'W' || a.kind === 'W';
      const blockers = active.filter(a => a.end > t && conflict(a));
      const start = blockers.length ? Math.max(...blockers.map(a => a.end)) : t;
      const r = { id, kind, arr, start, end: start + dur }; out.push(r); active.push(r); t = start;
    });
    return { grants: out, done: Math.max(...out.map(r => r.end)) };
  }
  /** Trapezoidal rule for f on [a, b] with n trapezoids, split across P threads (each sums local_n trapezoids). */
  function trapezoid(f, a, b, n, P) {
    const h = (b - a) / n, localN = n / P, parts = [];
    for (let r = 0; r < P; r++) { const la = a + r * localN * h, lb = la + localN * h; let s = (f(la) + f(lb)) / 2; for (let i = 1; i < localN; i++) s += f(la + i * h); parts.push({ r, la, lb, val: s * h }); }
    return { h, parts, total: parts.reduce((s, p) => s + p.val, 0) };
  }
  /** π from the Leibniz series, n terms split into P blocks. */
  function piSeries(n, P) { const q = n / P, parts = []; for (let r = 0; r < P; r++) { let s = 0; for (let k = r * q; k < (r + 1) * q; k++) s += (k % 2 ? -1 : 1) / (2 * k + 1); parts.push(4 * s); } return { parts, pi: parts.reduce((a, b) => a + b, 0) }; }
  VCS.omp = { lostUpdates, schedule, rwlock, trapezoid, piSeries };

  VCS.defineTopic('pthreads-openmp', {
    tagline: 'Shared-memory parallelism in C, two ways. <b>Pthreads</b> creates and joins threads by hand and protects shared data with mutexes and read-write locks. <b>OpenMP</b> adds a pragma to a loop and lets you pick how the iterations are <b>scheduled</b>.',
    A: {
      what: '<p>In a <b>shared-memory system</b> every core can read and write the same memory, so threads communicate through shared variables. <b>POSIX threads (Pthreads)</b> is a C library: <code>pthread_create</code> starts a thread running a function, <code>pthread_join</code> waits for it, and <code>pthread_mutex_lock/unlock</code> guard critical sections. When two threads update a shared variable without protection, updates are lost: <code>x = x + 1</code> is a load, an add and a store, and the other thread can slip in between.</p><p><b>OpenMP</b> is a higher-level API built from compiler <b>pragmas</b>. <code>#pragma omp parallel</code> forks a team of threads (the master plus others), <code>critical</code> makes a block mutually exclusive, <code>reduction(+:sum)</code> gives each thread a private copy and combines them at the end, and <code>parallel for schedule(kind, chunk)</code> splits loop iterations among threads using a <b>static</b>, <b>dynamic</b> or <b>guided</b> schedule.</p>',
      why: 'Most numerical and data-processing code on multicore machines is written this way, and the classic bugs (races, contention, load imbalance) appear here first.',
      problem: 'Split work among threads that share memory, protect shared updates cheaply, and keep every thread busy.',
      where: 'Scientific codes, image and video processing, game engines, databases, compilers (gcc -fopenmp), and any C/C++ program linked with -lpthread.',
      happens: 'Fork threads → each computes its part → protect shared updates (mutex, critical, reduction) → choose a loop schedule → join threads → combine results.',
      model: '<b>A team marking exam scripts:</b> Pthreads is the head examiner handing out piles and collecting them. A mutex is the single mark sheet only one marker may write on at a time. OpenMP’s schedules are the rules for handing out piles: fixed piles up front (static), or “come back for more when you finish” (dynamic, guided).',
      outcomes: ['Create and join Pthreads.', 'Explain lost updates and protect them with a mutex.', 'Use read-write locks for read-mostly data.', 'Use OpenMP parallel, critical and reduction.', 'Compare static, dynamic and guided schedules.']
    },
    B: {
      title: 'Why the π estimate changed every run',
      story: 'A student estimates π with 10⁸ terms of the series 4(1 − 1/3 + 1/5 − …). With one thread the answer improves steadily as n grows. With two threads on a dual-core laptop, every run prints a different, worse number. Both threads add into a global sum with sum += term, so one thread’s store can overwrite the other’s, and terms vanish. Busy-waiting on a flag fixes the answer but spends cycles spinning. A mutex around the update is correct, but each of the 10⁸ updates now waits for the lock. The real fix is to let each thread add into a private local sum and add it to the global sum once, under a mutex or with <code>reduction(+:sum)</code>. The program is then correct and fast. Next, a triangular loop where iteration i costs i units runs slowly under schedule(static): the last thread gets the heaviest block. Switching to schedule(dynamic, 2) evens out the load.',
      life: [['📝', 'Exam marking team', 'Piles of scripts.'], ['🧮', 'One shared tally sheet', 'Mutex.'], ['📚', 'Library catalogue', 'Many readers, one editor.'], ['🍽️', 'Buffet line', 'Come back for more (dynamic).'], ['🏗️', 'Foreman', 'Fork and join a crew.']],
      tech: [['Pthreads', 'pthread_create / join / mutex / rwlock', ''], ['OpenMP', '#pragma omp parallel for', ''], ['C++ std::thread', 'Same model', ''], ['Java ExecutorService', 'Thread pools', '']],
      map: [['Examiner', 'Master thread', ''], ['Markers', 'Team of threads', ''], ['Shared sheet', 'Shared variable', ''], ['Pen hand-off', 'Mutex', ''], ['Piles', 'Loop chunks', '']],
      reality: 'OpenMP does not guarantee the thread count you ask for, and static schedules give no load balancing. Pthreads leaves fairness of read-write locks to the implementation.'
    },
    C: {
      intro: 'Fork, compute privately, combine safely, join.',
      math: `<div class="formula">pthread_create(&amp;t, NULL, fn, arg) … pthread_join(t, NULL) &nbsp;·&nbsp; lock(m); shared += local; unlock(m)</div>
        <div class="formula">#pragma omp parallel for reduction(+:sum) schedule(static | dynamic | guided, chunk)</div>
        <div class="formula">guided chunk = max(chunk, ⌈remaining / P⌉) &nbsp;·&nbsp; makespan = max over threads of finish time</div>`,
      diagram: {
        w: 1100, h: 210, title: 'Fork–join with shared data', desc: 'The master forks a team, each thread works on its share, results are combined, threads join.',
        nodes: [['m', 10, 75, 150, 60, 'Master', 'main()', 'blue'], ['f', 200, 75, 150, 60, 'Fork', 'create / parallel', 'purple'], ['t0', 400, 10, 170, 50, 'Thread 0', 'local work', 'green'], ['t1', 400, 80, 170, 50, 'Thread 1', 'local work', 'green'], ['t2', 400, 150, 170, 50, 'Thread 2', 'local work', 'green'], ['c', 630, 75, 200, 60, 'Combine', 'mutex / critical / reduction', 'amber'], ['j', 880, 75, 200, 60, 'Join', 'join / implicit barrier', 'blue']],
        edges: [['m', 'f', ''], ['f', 't0', ''], ['f', 't1', ''], ['f', 't2', ''], ['t0', 'c', ''], ['t1', 'c', ''], ['t2', 'c', ''], ['c', 'j', '']]
      },
      legend: [['green', 'Parallel work'], ['amber', 'Protected update'], ['purple', 'Fork']]
    },
    D: {
      intro: 'Count the lost updates over every interleaving, run a read-write lock against a mutex, split the trapezoidal rule across threads, then watch a triangular loop under each OpenMP schedule. Sliders change the thread count and chunk size.',
      whatif: 'With chunk 1, why does dynamic beat static on the triangular loop, and what does it pay for that?',
      reality: 'Each dynamic chunk costs a trip to a shared counter. Very small chunks trade imbalance for scheduling overhead.'
    },
    E: [
      ['Threads', 'pthread_create and pthread_join.', 'Fork–join.', 'Hello from thread k of n', 'fn, arg', 'Threads', 'Races.'],
      ['Races & mutexes', 'Lost updates; mutex vs busy-wait.', 'Correctness.', 'x = x + 1 twice', 'Shared x', 'Locked update', 'Read-write.'],
      ['Read-write locks', 'Many readers or one writer.', 'Read-mostly data.', 'Linked list Member/Insert', 'Requests', 'Grant times', 'OpenMP.'],
      ['OpenMP basics', 'parallel, critical, reduction.', 'Less code.', 'Trapezoidal rule', 'Pragma', 'Team result', 'Loops.'],
      ['Loop scheduling', 'static, dynamic, guided.', 'Load balance.', 'Triangular loop', 'N, P, chunk', 'Gantt chart', 'Choose.'],
      ['Choosing a schedule', 'Compare makespans.', 'Trade-offs.', 'Overhead vs balance', 'Schedules', 'Best fit', 'Done.']
    ],
    F: [
      { term: 'Pthreads', alias: ['pthreads', 'posix threads', 'pthread_create', 'pthread_join', 'pthread'], def: 'POSIX standard C library for creating, joining and synchronising threads.', purpose: 'Explicit shared-memory parallelism.', how: 'pthread_create(&t, attr, fn, arg); pthread_join(t, &ret).', example: 'Hello from thread k of n.', related: 'Mutex', deep: '<p>Link with -lpthread. Thread functions have the prototype void* fn(void* args).</p>' },
      { term: 'Mutex', alias: ['mutex', 'mutexes', 'pthread_mutex_t', 'lock', 'busy-waiting', 'busy waiting'], def: 'A lock that lets only one thread at a time into a critical section.', purpose: 'Prevent lost updates.', how: 'lock, update shared data, unlock.', example: 'global_sum += my_sum.', related: 'Critical section', deep: '<p>Busy-waiting on a flag also works but burns CPU and fixes the order in which threads enter; a mutex lets waiting threads sleep.</p>' },
      { term: 'Read-write lock', alias: ['read-write lock', 'rwlock', 'readers-writer lock', 'pthread_rwlock_t', 'read write lock'], def: 'A lock with a shared read mode and an exclusive write mode.', purpose: 'Let many readers proceed together.', how: 'rdlock for Member; wrlock for Insert and Delete.', example: '99.9% Member: big win over one mutex.', related: 'Fine-grained locking', deep: '<p>Locking the whole list serialises reads; locking each node costs a mutex per node; a read-write lock allows concurrent readers with one lock.</p>' },
      { term: 'OpenMP', alias: ['openmp', 'omp', 'pragma', '#pragma omp parallel', 'num_threads', 'team'], def: 'Compiler directives and a runtime for shared-memory parallel programming.', purpose: 'Parallelise with little code.', how: '#pragma omp parallel [num_threads(n)] forks a team.', example: 'gcc -fopenmp.', related: 'Pthreads', deep: '<p>The original thread is the master; the master and the new threads form a team, and the block ends with an implicit barrier.</p>' },
      { term: 'Reduction clause', alias: ['reduction', 'reduction clause', 'critical', 'omp critical', 'private'], def: 'Each thread gets a private copy of the variable; the copies are combined with an operator at the end.', purpose: 'Fast, correct sums.', how: 'reduction(+:sum).', example: 'Trapezoidal rule total.', related: 'critical', deep: '<p><code>#pragma omp critical</code> protects a block, but putting it inside the loop serialises every update.</p>' },
      { term: 'Loop schedule', alias: ['schedule', 'loop schedule', 'static schedule', 'dynamic schedule', 'guided schedule', 'chunk', 'chunk size'], def: 'How OpenMP assigns loop iterations to threads: static blocks or round-robin chunks, dynamic chunks on demand, or guided shrinking chunks.', purpose: 'Balance the load.', how: 'schedule(kind, chunk).', example: 'Triangular loop: dynamic beats static.', related: 'Load balancing', deep: '<p>Guided chunks are ⌈remaining/P⌉, never smaller than the chunk argument, so they start large and shrink.</p>' },
      { term: 'Load imbalance', alias: ['load imbalance', 'makespan', 'load balancing'], def: 'Some threads finish early while others still work, so the run time is the slowest thread.', purpose: 'Explains poor speedup.', how: 'Compare makespan with total work / P.', example: 'Static on a triangular loop.', related: 'Dynamic schedule', deep: '<p>Makespan ≥ total/P; the gap is idle time.</p>' }
    ],
    G: function () {
      const M = VCS.omp, L1 = M.lostUpdates(1), L2 = M.lostUpdates(2);
      const N = 24, P = 4, cost = i => i + 1, kinds = [['static', 0], ['static', 2], ['dynamic', 2], ['guided', 1]];
      const S = kinds.map(([k, c]) => [`${k}${c ? ',' + c : ''}`, M.schedule(k, N, P, c, cost).makespan]);
      const reqs = [['R', 0, 4], ['R', 1, 4], ['W', 2, 3], ['R', 3, 2], ['R', 4, 2]], rw = M.rwlock(reqs), mx = M.rwlock(reqs, true);
      const tz = M.trapezoid(x => x * x, 0, 3, 12, 4), pi = M.piSeries(100000, 4);
      return {
        intro: 'Races, a read-write lock, the trapezoidal rule and four loop schedules on a triangular loop (iteration i costs i + 1).',
        steps: [
          ['Lost updates', `<div class="calc">1 increment each: ${Object.entries(L1).map(([v, c]) => `x = ${v} in ${c}`).join(', ')} of 20 · 2 each: ${Object.entries(L2).map(([v, c]) => `x = ${v} in ${c}`).join(', ')} of 924</div>`],
          ['Read-write lock vs mutex', `<div class="calc">R R W R R: rwlock finishes at ${rw.done}, plain mutex at ${mx.done}</div>`],
          ['Trapezoidal rule, ∫₀³ x² dx, n = 12, 4 threads', `<div class="calc">h = ${tz.h} · parts ${tz.parts.map(p => p.val.toFixed(5)).join(' + ')} = ${tz.total.toFixed(5)} (exact 9)</div>`],
          ['π series, 10⁵ terms in 4 blocks', `<div class="calc">${pi.parts.map(p => p.toFixed(5)).join(' + ')} = ${pi.pi.toFixed(6)}</div>`],
          ['Schedules on N = 24, P = 4', `<div class="calc">total work ${M.schedule('static', N, P, 0, cost).total} · ideal ${M.schedule('static', N, P, 0, cost).ideal} · ${S.map(([k, m]) => `${k}: ${m}`).join(' · ')}</div>`]
        ],
        result: `<p>Two increments each can still end at x = 2. Static scheduling of the triangular loop takes ${S[0][1]} units against an ideal of 75. Round-robin or dynamic chunks of 2 bring it down to ${S[1][1]}, and guided to ${S[3][1]}.</p>`,
        interpret: 'Protect shared updates once per thread, not once per iteration, and match the schedule to how uneven the iterations are.',
        tryit: ['24 iterations, 4 threads, guided with minimum chunk 1: first chunk size?', '<div class="calc">⌈24/4⌉ = <span class="hl">6</span></div>'],
        verify: { L1, L2, S, rw: rw.done, mx: mx.done, grants: rw.grants.map(g => [g.start, g.end]), tz: tz.total, pi: pi.pi }
      };
    },
    H: {
      tables: [
        { title: 'OpenMP loop schedules', head: ['Schedule', 'Assignment', 'Overhead', 'Best for'], rows: [['static', 'One contiguous block per thread', 'Lowest', 'Equal-cost iterations'], ['static, c', 'Chunks of c, round-robin', 'Low', 'Smoothly varying costs'], ['dynamic, c', 'Next chunk to the next free thread', 'Higher (shared counter)', 'Unpredictable costs'], ['guided, c', 'Chunks ⌈remaining/P⌉, shrinking to c', 'Medium', 'Decreasing costs, fewer grabs'], ['runtime / auto', 'Chosen at run time', '—', 'Experiments']] },
        { title: 'Protecting a shared list', head: ['Approach', 'Concurrency', 'Cost'], rows: [['One mutex for the list', 'One thread at a time', 'Simple; serialises reads'], ['One mutex per node', 'Threads on different nodes', 'Lock per step; memory per node'], ['Read-write lock', 'Many readers or one writer', 'Best when reads dominate']] },
        { title: 'Pthreads vs OpenMP', head: ['', 'Pthreads', 'OpenMP'], rows: [['Level', 'Library calls', 'Compiler pragmas'], ['Thread management', 'Explicit create/join', 'Implicit teams'], ['Work sharing', 'By hand', 'parallel for, sections, tasks'], ['Portability', 'POSIX systems', 'Any compiler with OpenMP']] }
      ],
      choose: { options: ['schedule(static)', 'schedule(dynamic, c)', 'schedule(guided, c)'], questions: [['Every iteration costs the same', [3, 1, 1], [1, 0, 0], 'No balancing needed.'], ['Iteration costs vary randomly', [0, 3, 2], [0, 1, 0], 'On demand.'], ['Costs fall steadily and chunk grabs are expensive', [1, 2, 3], [0, 0, 1], 'Large chunks first.']] }
    },
    I: {
      adv: [['Shared memory is simple', 'No explicit messages.'], ['OpenMP is incremental', 'Add pragmas to serial code.'], ['Fine control', 'Pthreads exposes everything.'], ['Schedules balance load', 'One clause.']],
      dis: [['Races are easy to write', 'Shared by default.'], ['Locks serialise', 'Contention kills speedup.'], ['Limited to one node', 'Shared memory only.']],
      lim: [['Thread count not guaranteed', 'System limits.'], ['False sharing', 'Neighbouring variables share a cache line.'], ['Memory bandwidth', 'Saturates before cores.']],
      apps: [['Numerical integration', ''], ['Matrix-vector products', ''], ['Image filters', ''], ['Concurrent data structures', '']]
    },
    J: {
      defs: [['Mutex', `Lock ensuring ${kw('one thread')} in a critical section.`], ['Read-write lock', `${kw('Many readers')} or ${kw('one writer')}.`], ['Reduction', `${kw('Private copies')} combined with an operator at the end.`]],
      two: [['What does pthread_join do?', `<p>${kw('Waits')} for a thread to terminate.</p>`], ['Static vs dynamic schedule?', '<p>Fixed up-front assignment vs chunks handed out on demand.</p>'], ['Why is busy-waiting wasteful?', '<p>Spinning threads use CPU and enter in a fixed order.</p>']],
      five: [['Explain why two threads computing π give different answers, and fix it.', '<p>Lost updates to the global sum; use a local sum plus one locked update or a reduction.</p>'], ['Compare three ways to make a linked list thread-safe.', '<p>List mutex, per-node mutexes, read-write lock.</p>']],
      ten: [['Write and explain an OpenMP trapezoidal-rule program, and discuss how loop scheduling affects its performance.', '<p>Full answer.</p>']],
      numerical: [['Triangular loop N = 24, P = 4, static: makespan?', '<div class="calc">last block 19…24 = <span class="hl">129</span></div>'], ['guided, P = 4, N = 24: first three chunk sizes?', '<div class="calc">6, 5, <span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>Thread API: 2.</li><li>Races and locks: 4.</li><li>OpenMP and schedules: 4.</li></ul>',
      keywords: ['shared memory', 'Pthreads', 'pthread_create', 'pthread_join', 'race condition', 'lost update', 'mutex', 'busy-waiting', 'read-write lock', 'OpenMP', 'pragma', 'team', 'master thread', 'critical', 'reduction', 'private', 'schedule', 'static', 'dynamic', 'guided', 'chunk', 'load imbalance']
    },
    K: [
      { t: 'mcq', q: 'pthread_join(t, …) …', o: ['Waits until thread t terminates', 'Starts thread t', 'Locks a mutex', 'Kills thread t'], a: 0, why: 'Join waits.', no: [null, 'That is create.', 'No.', 'No.'] },
      { t: 'num', q: 'Two threads each do x = x + 1 once (load, add, store), x starts at 0. In how many of the 20 interleavings is the final value 2?', a: 2, tol: 0, why: 'Only when one finishes before the other loads.' },
      { t: 'tf', q: 'True or false: with two increments per thread, the final value can be as low as 2.', a: true, why: 'Exhaustive check of 924 interleavings.' },
      { t: 'mcq', q: 'Which lock lets many Member calls run at once but makes Insert exclusive?', o: ['Read-write lock', 'Mutex', 'Spinlock', 'Barrier'], a: 0, why: 'Shared read mode.', no: [null, 'Exclusive always.', 'Exclusive.', 'Not a lock.'] },
      { t: 'fill', q: 'The OpenMP clause that gives each thread a private sum and combines them is ____.', a: ['reduction', 'reduction(+:sum)'], why: 'Reduction.' },
      { t: 'match', q: 'Match schedule to behaviour.', o: [['static', 'One block per thread, decided up front'], ['dynamic', 'Next chunk to whichever thread is free'], ['guided', 'Chunks shrink as work runs out'], ['static, c', 'Round-robin chunks of c']], why: 'OpenMP schedules.' },
      { t: 'num', q: 'guided schedule, N = 100 remaining, P = 4: next chunk size?', a: 25, tol: 0, why: '⌈100/4⌉.' },
      { t: 'scn', q: 'Iteration i of a loop costs i units. Which schedule is worst?', o: ['schedule(static)', 'schedule(dynamic, 1)', 'schedule(static, 1)', 'schedule(guided, 1)'], a: 0, why: 'Last block is heaviest.', no: [null, 'Balances.', 'Round-robin evens it.', 'Balances.'] },
      { t: 'order', q: 'Order a Pthreads global sum done right.', o: ['Create threads', 'Each thread sums its block into a local variable', 'Lock the mutex and add local to global', 'Unlock', 'Join threads'], why: 'One locked update per thread.' },
      { t: 'mcq', q: '#pragma omp critical inside a loop of 10⁸ iterations will mostly…', o: ['Serialise the loop', 'Speed it up', 'Cause deadlock', 'Do nothing'], a: 0, why: 'Every update waits.', no: [null, 'No.', 'No.', 'It does serialise.'] },
      { t: 'tf', q: 'True or false: OpenMP guarantees that num_threads(8) starts exactly 8 threads.', a: false, why: 'System limits apply.' }
    ],
    L: { scenario: 'Explain how to write a correct and efficient shared-memory parallel sum with Pthreads and OpenMP.', model: '<p>“In shared memory all threads see the same variables, so an unprotected <b>sum += term</b> loses updates: the load, add and store of two threads interleave. With <b>Pthreads</b> I create threads with pthread_create, each sums its block into a <b>local</b> variable, then adds it once to the global sum inside a <b>mutex</b>, and the master calls pthread_join. Busy-waiting would also be correct but wastes CPU. With <b>OpenMP</b> the same is one pragma: <b>parallel for reduction(+:sum)</b>. If iterations have different costs, <b>schedule(dynamic, c)</b> or <b>guided</b> balances the load better than <b>static</b>, at the cost of more scheduling overhead. For read-mostly shared structures a <b>read-write lock</b> lets readers proceed together.”</p>', checklist: ['Shared memory', 'Lost update', 'Mutex', 'Local sums', 'Reduction', 'Schedules', 'Read-write lock'] },
    M: {
      myths: [['x++ is atomic.', 'It is load, add, store.', ''], ['More locks always mean more safety and speed.', 'Locks serialise.', ''], ['Static scheduling is always fastest.', 'Not with uneven iterations.', ''], ['Dynamic chunk 1 is always best.', 'Overhead per chunk.', ''], ['OpenMP threads share nothing.', 'Variables are shared by default.', '']],
      sheet: { def: 'Threads sharing memory, with locks and OpenMP pragmas.', flow: 'fork → local work → protected combine → join', points: ['pthread_create / join.', 'Mutex around shared updates.', 'Read-write locks for read-mostly data.', 'omp parallel / critical / reduction.', 'static vs dynamic vs guided.'], keywords: ['mutex', 'rwlock', 'reduction', 'schedule'], formula: 'guided chunk = max(c, ⌈remaining/P⌉)' }
    }
  });
})();
