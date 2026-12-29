/* VisualCS content — mutual exclusion algorithms: the critical-section problem, safety and liveness, the four attempts that lead to Dekker's algorithm, Peterson's lock, the Filter and Bakery locks for n threads, and how to check them by exploring every interleaving (a small model checker) (sections A–M). Simulation: js/viz/mutual-exclusion-algorithms.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const copy = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Array.isArray(x) ? x.slice() : x]));
  /* Each line: [code shown, section, step(v, i, j) → next pc]. i is this process (0/1), j the other; turn and victim hold process numbers 1/2. */
  const PROTOCOLS = [
    { id: 'attempt1', name: 'Attempt 1: one turn variable', init: { turn: 1 }, lines: [
      ['nonCriticalSection', 'ncs', () => 1],
      ['while (turn == other) {}', 'try', (v, i, j) => v.turn === j + 1 ? 1 : 2],
      ['criticalSection', 'cs', () => 3],
      ['turn = other', 'exit', (v, i, j) => { v.turn = j + 1; return 0; }]] },
    { id: 'attempt2', name: 'Attempt 2: test, then set', init: { c: [1, 1] }, lines: [
      ['nonCriticalSection', 'ncs', () => 1],
      ['while (c[other] != 1) {}', 'try', (v, i, j) => v.c[j] !== 1 ? 1 : 2],
      ['c[me] = 0', 'try', (v, i) => { v.c[i] = 0; return 3; }],
      ['criticalSection', 'cs', () => 4],
      ['c[me] = 1', 'exit', (v, i) => { v.c[i] = 1; return 0; }]] },
    { id: 'attempt3', name: 'Attempt 3: set, then test', init: { c: [1, 1] }, lines: [
      ['nonCriticalSection', 'ncs', () => 1],
      ['c[me] = 0', 'try', (v, i) => { v.c[i] = 0; return 2; }],
      ['while (c[other] != 1) {}', 'try', (v, i, j) => v.c[j] !== 1 ? 2 : 3],
      ['criticalSection', 'cs', () => 4],
      ['c[me] = 1', 'exit', (v, i) => { v.c[i] = 1; return 0; }]] },
    { id: 'attempt4', name: 'Attempt 4: back off and retry', init: { c: [1, 1] }, lines: [
      ['nonCriticalSection', 'ncs', () => 1],
      ['c[me] = 0', 'try', (v, i) => { v.c[i] = 0; return 2; }],
      ['while (c[other] != 1) {', 'try', (v, i, j) => v.c[j] !== 1 ? 3 : 5],
      ['    c[me] = 1', 'try', (v, i) => { v.c[i] = 1; return 4; }],
      ['    c[me] = 0  }', 'try', (v, i) => { v.c[i] = 0; return 2; }],
      ['criticalSection', 'cs', () => 6],
      ['c[me] = 1', 'exit', (v, i) => { v.c[i] = 1; return 0; }]] },
    { id: 'dekker', name: 'Dekker’s algorithm', init: { c: [1, 1], turn: 1 }, lines: [
      ['nonCriticalSection', 'ncs', () => 1],
      ['c[me] = 0', 'try', (v, i) => { v.c[i] = 0; return 2; }],
      ['while (c[other] != 1) {', 'try', (v, i, j) => v.c[j] !== 1 ? 3 : 7],
      ['  if (turn == other) {', 'try', (v, i, j) => v.turn === j + 1 ? 4 : 2],
      ['    c[me] = 1', 'try', (v, i) => { v.c[i] = 1; return 5; }],
      ['    while (turn == other) {}', 'try', (v, i, j) => v.turn === j + 1 ? 5 : 6],
      ['    c[me] = 0  } }', 'try', (v, i) => { v.c[i] = 0; return 2; }],
      ['criticalSection', 'cs', () => 8],
      ['turn = other', 'exit', (v, i, j) => { v.turn = j + 1; return 9; }],
      ['c[me] = 1', 'exit', (v, i) => { v.c[i] = 1; return 0; }]] },
    { id: 'peterson', name: 'Peterson’s lock', init: { flag: [0, 0], victim: 1 }, lines: [
      ['nonCriticalSection', 'ncs', () => 1],
      ['flag[me] = true', 'try', (v, i) => { v.flag[i] = 1; return 2; }],
      ['victim = me', 'try', (v, i) => { v.victim = i + 1; return 3; }],
      ['while (flag[other] && victim == me) {}', 'try', (v, i, j) => v.flag[j] && v.victim === i + 1 ? 3 : 4],
      ['criticalSection', 'cs', () => 5],
      ['flag[me] = false', 'exit', (v, i) => { v.flag[i] = 0; return 0; }]] }
  ];
  const keyOf = (pc, v) => pc.join(',') + '|' + JSON.stringify(v);
  /** Explore every interleaving: states, edges [from, to, process] and BFS parents. */
  function explore(P) {
    const states = [], index = new Map(), edges = [], parent = [];
    const add = (pc, v, par) => { const k = keyOf(pc, v); if (index.has(k)) return index.get(k); const id = states.length; states.push({ id, pc, v }); index.set(k, id); parent.push(par); return id; };
    add([0, 0], copy(P.init), null);
    for (let s = 0; s < states.length; s++) {
      const st = states[s];
      for (let k = 0; k < 2; k++) { const v = copy(st.v), pc = st.pc.slice(); pc[k] = P.lines[pc[k]][2](v, k, 1 - k); const t = add(pc, v, [s, k]); edges.push([s, t, k]); }
    }
    return { P, states, edges, parent };
  }
  const sec = (E, s, k) => E.P.lines[E.states[s].pc[k]][1];
  /** Path of [state, movedBy] from the initial state to s. */
  function trace(E, s) { const out = []; while (s != null) { const p = E.parent[s]; out.unshift([s, p ? p[1] : null]); s = p ? p[0] : null; } return out; }
  /** Strongly connected components (Tarjan) of the subgraph of states satisfying keep. */
  function sccs(E, keep) {
    const n = E.states.length, adj = Array.from({ length: n }, () => []); E.edges.forEach(([a, b, k]) => { if (keep(a) && keep(b)) adj[a].push([b, k]); });
    let idx = 0; const ix = Array(n).fill(-1), low = Array(n).fill(0), on = Array(n).fill(false), st = [], comp = Array(n).fill(-1), out = [];
    const go = v => { ix[v] = low[v] = idx++; st.push(v); on[v] = true; adj[v].forEach(([w]) => { if (ix[w] < 0) { go(w); low[v] = Math.min(low[v], low[w]); } else if (on[w]) low[v] = Math.min(low[v], ix[w]); }); if (low[v] === ix[v]) { const c = []; let w; do { w = st.pop(); on[w] = false; comp[w] = out.length; c.push(w); } while (w !== v); out.push(c); } };
    for (let v = 0; v < n; v++) if (keep(v) && ix[v] < 0) go(v);
    return { comps: out, comp, adj };
  }
  /** Shortest path inside a set from a to a state satisfying goal (returns [[state, movedBy]...] excluding a). */
  function within(adj, a, inSet, goal) { const prev = new Map([[a, null]]), q = [a]; while (q.length) { const v = q.shift(); if (v !== a && goal(v)) { const p = []; let x = v; while (x !== a) { const [u, k] = prev.get(x); p.unshift([x, k]); x = u; } return p; } adj[v].forEach(([w, k]) => { if (inSet(w) && !prev.has(w)) { prev.set(w, [v, k]); q.push(w); } }); } return null; }
  /** Check mutual exclusion, deadlock, starvation (fair cycle keeping P1 trying) and progress without contention. */
  function check(P) {
    const E = explore(P), n = E.states.length, both = s => sec(E, s, 0) === 'cs' && sec(E, s, 1) === 'cs';
    const me = E.states.findIndex(st => both(st.id));
    const rev = Array.from({ length: n }, () => []); E.edges.forEach(([a, b]) => rev[b].push(a));
    const canCS = Array(n).fill(false), q = []; E.states.forEach(st => { if (sec(E, st.id, 0) === 'cs' || sec(E, st.id, 1) === 'cs') { canCS[st.id] = true; q.push(st.id); } });
    while (q.length) { const v = q.shift(); rev[v].forEach(u => { if (!canCS[u]) { canCS[u] = true; q.push(u); } }); }
    const dead = E.states.findIndex(st => sec(E, st.id, 0) === 'try' && sec(E, st.id, 1) === 'try' && !canCS[st.id]);
    const trying = s => sec(E, s, 0) === 'try', S = sccs(E, trying);
    let starve = null;
    S.comps.forEach((c, ci) => { if (starve) return; const inC = v => S.comp[v] === ci; let p1 = null, p2 = null; c.forEach(v => S.adj[v].forEach(([w, k]) => { if (inC(w)) { if (k === 0 && !p1) p1 = [v, w]; if (k === 1 && !p2) p2 = [v, w]; } })); if (p1 && p2) starve = { comp: c, p1, p2 }; });
    let lasso = null;
    if (starve) { const s0 = starve.comp.reduce((a, b) => a < b ? a : b), inC = v => S.comp[v] === S.comp[s0]; const pre = trace(E, s0), cyc = []; let cur = s0; const goTo = (g, k) => { const pth = cur === g[0] ? [] : within(S.adj, cur, inC, v => v === g[0]); cyc.push(...pth, [g[1], k]); cur = g[1]; }; goTo(starve.p1, 0); goTo(starve.p2, 1); if (cur !== s0) cyc.push(...within(S.adj, cur, inC, v => v === s0)); lasso = { pre, cyc }; }
    let alone = null;
    for (const st of E.states) { if (st.pc[1] !== 0 || sec(E, st.id, 0) !== 'try') continue; let pc = st.pc[0], v = copy(st.v), ok = false; const seen = new Set(); while (true) { const key = pc + JSON.stringify(v); if (seen.has(key)) break; seen.add(key); if (P.lines[pc][1] === 'cs') { ok = true; break; } pc = P.lines[pc][2](v, 0, 1); } if (!ok) { alone = st.id; break; } }
    return { E, states: n, mutex: me < 0, meTrace: me < 0 ? null : trace(E, me), deadlockFree: dead < 0, deadTrace: dead < 0 ? null : trace(E, dead), starvationFree: !starve, lasso, aloneOK: alone == null, aloneTrace: alone == null ? null : trace(E, alone) };
  }
  /** Lamport's bakery tickets: each arriving thread takes 1 + max(tickets); ties broken by thread id. */
  function bakery(arrivals) { const num = {}, order = []; arrivals.forEach(t => { num[t] = 1 + Math.max(0, ...Object.values(num)); }); Object.keys(num).map(Number).sort((a, b) => num[a] - num[b] || a - b).forEach(t => order.push([t, num[t]])); return order; }
  VCS.mutex = { PROTOCOLS, explore, check, trace, bakery, sec };

  VCS.defineTopic('mutual-exclusion-algorithms', {
    tagline: 'How can two threads share a critical section using nothing but loads and stores? Four plausible attempts fail, each for a different reason. Dekker’s and Peterson’s algorithms succeed. You can <b>prove</b> it by checking every interleaving.',
    A: {
      what: '<p>A <b>race condition</b> happens when several threads read and write shared data concurrently and the result depends on which finishes last. The fix is to mark the code that touches shared data as a <b>critical section</b> and surround it with a <b>pre-protocol</b> (entry) and a <b>post-protocol</b> (exit) so that at most one thread is inside at a time.</p><p>A solution must be <b>safe</b> (mutual exclusion: two critical sections never interleave) and <b>live</b>: no <b>deadlock</b> (if some threads want in, one eventually gets in), no <b>starvation</b> (every thread that wants in eventually gets in) and progress <b>without contention</b> (a thread alone gets in quickly even if the other halts in its non-critical section). Concurrent execution is modelled as an <b>interleaving</b> of atomic events with no assumption about relative speeds.</p>',
      why: 'Locks in every language and operating system rest on these ideas. Working through why the attempts fail trains the reasoning you need for any concurrent code.',
      problem: 'Design entry and exit protocols, using only atomic loads and stores to shared variables, that guarantee mutual exclusion, freedom from deadlock and starvation, and progress without contention.',
      where: 'Lock implementations, operating system kernels, embedded systems without atomic instructions, distributed mutual exclusion, and verification tools such as SPIN and TLA+.',
      happens: 'Write the protocol → list atomic steps → explore all interleavings → check safety (both in the critical section?) → check liveness (deadlock, starvation, no contention) → fix and repeat.',
      model: '<b>A single-person bathroom with no lock:</b> a turn card on the door works only if both people keep coming back. Raising a flag before you look stops two people entering, but if both raise their flags at once they wait forever. Peterson adds politeness: “I want in, but you go first.”',
      outcomes: ['State mutual exclusion, deadlock freedom, starvation freedom and progress without contention.', 'Find the interleaving that breaks each failed attempt.', 'Explain why Dekker’s and Peterson’s algorithms work.', 'Describe the Filter and Bakery locks for n threads.', 'Check a protocol by exploring its state space.']
    },
    B: {
      title: 'The bank balance that went below zero',
      story: 'A balance of 200 is shared by two threads. Thread 1 checks balance ≥ 100 and withdraws 100; thread 2 checks balance ≥ 200 and withdraws 200. Run one after the other, one withdrawal is refused. But if thread 2 checks first (200 ≥ 200, true) and thread 1 checks before thread 2 subtracts (200 ≥ 100, true), both withdraw and the balance ends at −100. Each check and update was correct on its own; the interleaving was the bug. The developer’s first fix used a turn variable, and the app hung whenever one user logged off. The second fix used flags tested before they were set, and the bug came back. The third set the flags first, and now both threads sometimes froze. Only a protocol that combines intent flags with a tie-breaking turn, Peterson’s lock, passed the check of every interleaving.',
      life: [['🚻', 'Single bathroom', 'Occupied sign.'], ['🚦', 'One-lane bridge', 'Whose turn to cross?'], ['🎟️', 'Deli ticket machine', 'Bakery algorithm.'], ['🙇', '“After you” in a doorway', 'Livelock.'], ['🏦', 'Two withdrawals at once', 'Race condition.']],
      tech: [['Peterson / Dekker', 'Software-only locks', ''], ['Bakery / Filter', 'n-thread locks', ''], ['Test-and-set, CAS', 'Hardware atomics', ''], ['Model checkers', 'SPIN, TLA+, CBMC', '']],
      map: [['Bathroom', 'Critical section', ''], ['Knock / sign', 'Pre-protocol', ''], ['Unlock', 'Post-protocol', ''], ['Both stuck outside', 'Deadlock', ''], ['Always overtaken', 'Starvation', '']],
      reality: 'On modern processors, Peterson’s lock needs memory fences, because the hardware and compiler may reorder the flag write after the victim read. Real locks use atomic instructions such as compare-and-swap.'
    },
    C: {
      intro: 'Every protocol has the same shape; the properties are checked over all interleavings.',
      math: `<div class="formula">loop { non-critical; <b>pre-protocol</b>; critical section; <b>post-protocol</b> }</div>
        <div class="formula">Safety: never both in CS &nbsp;·&nbsp; Liveness: no deadlock, no starvation, progress without contention</div>
        <div class="formula">Peterson: flag[i] = true; victim = i; while (flag[j] ∧ victim = i) wait; … flag[i] = false</div>`,
      diagram: {
        w: 1100, h: 210, title: 'From a naive protocol to a correct lock', desc: 'Each attempt fixes one property and breaks another.',
        nodes: [['a1', 10, 20, 170, 60, 'Attempt 1', 'turn: fails alone', 'amber'], ['a2', 220, 20, 170, 60, 'Attempt 2', 'test-then-set: unsafe', 'red'], ['a3', 430, 20, 170, 60, 'Attempt 3', 'set-then-test: deadlock', 'red'], ['a4', 640, 20, 170, 60, 'Attempt 4', 'back off: livelock', 'amber'], ['dk', 850, 20, 230, 60, 'Dekker', 'flags + turn: correct', 'green'], ['pt', 850, 130, 230, 60, 'Peterson', 'flag + victim: correct', 'green'], ['mc', 430, 130, 340, 60, 'Model checker', 'explore every interleaving', 'blue']],
        edges: [['a1', 'a2', ''], ['a2', 'a3', ''], ['a3', 'a4', ''], ['a4', 'dk', ''], ['dk', 'pt', 'simpler'], ['mc', 'a4', 'checks'], ['mc', 'pt', 'checks']]
      },
      legend: [['red', 'Safety or deadlock bug'], ['amber', 'Liveness bug'], ['green', 'Correct']]
    },
    D: {
      intro: 'Pick a protocol with the slider. The model checker explores every interleaving of two processes and then replays the shortest bad run it found, step by step. For a correct protocol it replays how contention is resolved.',
      whatif: 'Compare attempts 3 and 4: why does backing off turn a deadlock into a livelock?',
      reality: 'This model treats each load or store as atomic and sequentially consistent. Real hardware needs fences or atomic instructions.'
    },
    E: [
      ['The problem', 'Critical section with entry and exit protocols.', 'Race conditions.', 'Balance −100', 'Shared data', 'Protocol shape', 'Attempts.'],
      ['Attempts 1–2', 'Turn variable; test-then-set.', 'No-contention failure; unsafe.', 'Interleaving', 'Protocol', 'Counterexample', 'Set first.'],
      ['Attempts 3–4', 'Set-then-test; back off.', 'Deadlock; livelock.', 'Both stuck', 'Protocol', 'Counterexample', 'Add a turn.'],
      ['Dekker & Peterson', 'Flags plus a tie-breaker.', 'All properties hold.', 'victim', 'Protocol', 'Proof', 'n threads.'],
      ['n threads', 'Filter levels; Bakery tickets.', 'Generalise.', 'Ticket order', 'n', 'FIFO order', 'Verify.'],
      ['Model checking', 'Explore all states.', 'Mechanical proof.', 'SCCs for fairness', 'State graph', 'Verdict', 'Done.']
    ],
    F: [
      { term: 'Critical section', alias: ['critical section', 'critical region', 'critical-section problem'], def: 'Code that accesses shared data and must not be executed by two threads at once.', purpose: 'Prevent race conditions.', how: 'Guard with entry (pre) and exit (post) protocols.', example: 'balance = balance − 100.', related: 'Mutual exclusion', deep: '<p>Solutions must satisfy mutual exclusion, progress and bounded waiting, with no assumption about relative speed.</p>' },
      { term: 'Race condition', alias: ['race condition', 'race', 'data race'], def: 'The result depends on the timing of concurrent accesses to shared data.', purpose: 'The bug mutual exclusion prevents.', how: 'Find shared writes not protected by a lock.', example: 'Two withdrawals both pass their checks.', related: 'Interleaving', deep: '<p>Races are rare and timing-dependent, which makes them hard to reproduce.</p>' },
      { term: 'Interleaving', alias: ['interleaving', 'interleavings', 'atomic', 'atomic instruction', 'pseudo-concurrent'], def: 'A total order of the atomic events of all threads, used to model concurrent execution.', purpose: 'Reason about all possible runs.', how: 'Each step, any thread may move next.', example: 'Two 3-step threads have 20 interleavings.', related: 'Model checking', deep: '<p>Single-core time slicing and multicore execution are both modelled as interleavings.</p>' },
      { term: 'Deadlock', alias: ['deadlock', 'deadlock freedom', 'deadlock-free'], def: 'Threads trying to enter are blocked forever and none ever succeeds.', purpose: 'A liveness failure.', how: 'Check no reachable trying state is cut off from the critical section.', example: 'Attempt 3: both set flags, both wait.', related: 'Livelock', deep: '<p>Busy-waiting deadlock is sometimes called livelock-free deadlock: threads spin but can never proceed.</p>' },
      { term: 'Starvation', alias: ['starvation', 'starvation freedom', 'starvation-free', 'livelock', 'lockout'], def: 'A thread that wants to enter is overtaken forever, even though others make progress or keep retrying.', purpose: 'A fairness failure.', how: 'Look for a fair cycle that keeps one thread trying.', example: 'Attempt 4: both back off in lock-step.', related: 'Bounded waiting', deep: '<p>Livelock: threads keep changing state but make no progress, like two people stepping aside in a corridor.</p>' },
      { term: 'Peterson’s algorithm', alias: ['peterson', 'petersons algorithm', 'peterson’s algorithm', "peterson's algorithm", 'peterson lock', 'victim', 'dekker', 'dekker’s algorithm', "dekker's algorithm"], def: 'Two-thread lock: raise your flag, make yourself the victim, wait while the other is interested and you are the victim.', purpose: 'Software-only mutual exclusion.', how: 'flag[] shows intent; victim breaks ties.', example: 'Both arrive: the last to write victim waits.', related: 'Dekker’s algorithm', deep: '<p>Dekker’s algorithm (the first correct solution) uses flags plus a turn variable with a back-off loop; Peterson’s is a simpler equivalent.</p>' },
      { term: 'Bakery algorithm', alias: ['bakery', 'bakery algorithm', 'lamport bakery', 'filter lock', 'filter'], def: 'n-thread lock: each thread takes a ticket one larger than any it sees and the smallest (ticket, id) enters first.', purpose: 'FIFO fairness for n threads.', how: 'Doorway takes a ticket; wait while anyone has a smaller label.', example: 'Tickets 1, 2, 2 → ids break ties.', related: 'Filter lock', deep: '<p>The Filter lock generalises Peterson with n − 1 levels, each letting at most n − L threads through.</p>' }
    ],
    G: function () {
      const M = VCS.mutex, R = M.PROTOCOLS.map(P => { const c = M.check(P); return [P.id, c.states, c.mutex, c.deadlockFree, c.starvationFree, c.aloneOK, c.meTrace ? c.meTrace.length - 1 : null, c.deadTrace ? c.deadTrace.length - 1 : null]; });
      const yes = b => b ? '✓' : '✗', bk = M.bakery([2, 0, 3, 1]);
      return {
        intro: 'Run the model checker on every protocol: count reachable states, then check each property.',
        steps: [
          ['States explored', `<div class="calc">${R.map(r => `${r[0]}: ${r[1]}`).join(' · ')}</div>`],
          ['Mutual exclusion', `<div class="calc">${R.map(r => `${r[0]} ${yes(r[2])}`).join(' · ')} (attempt 2 fails after ${R[1][6]} steps)</div>`],
          ['Deadlock freedom', `<div class="calc">${R.map(r => `${r[0]} ${yes(r[3])}`).join(' · ')} (attempt 3 deadlocks after ${R[2][7]} steps)</div>`],
          ['Starvation freedom', `<div class="calc">${R.map(r => `${r[0]} ${yes(r[4])}`).join(' · ')}</div>`],
          ['Progress without contention', `<div class="calc">${R.map(r => `${r[0]} ${yes(r[5])}`).join(' · ')}</div>`],
          ['Bakery tickets (arrival order 2, 0, 3, 1)', `<div class="calc">${bk.map(([t, n]) => `T${t}: ticket ${n}`).join(' · ')} → served in ticket order</div>`]
        ],
        result: '<p>Only Dekker’s algorithm and Peterson’s lock pass every check; each attempt fails exactly the property the slides predict.</p>',
        interpret: 'A protocol is correct only if no interleaving breaks it; one counterexample run is enough to reject it.',
        tryit: ['Two threads, each running 3 atomic steps: how many interleavings?', '<div class="calc">C(6, 3) = <span class="hl">20</span></div>'],
        verify: { R, bk }
      };
    },
    H: {
      tables: [
        { title: 'The attempts and what breaks', head: ['Protocol', 'Mutual exclusion', 'Deadlock-free', 'Starvation-free', 'Without contention'], rows: [['1: turn variable', '✓', '✓', '✓', '✗ other halts → stuck'], ['2: test then set', '✗', '✓', '✗ (unlucky timing)', '✓'], ['3: set then test', '✓', '✗', '✗', '✓'], ['4: back off', '✓', '✓', '✗ livelock', '✓'], ['Dekker', '✓', '✓', '✓', '✓'], ['Peterson', '✓', '✓', '✓', '✓']] },
        { title: 'Locks for n threads', head: ['Lock', 'Idea', 'Fairness'], rows: [['Filter', 'n − 1 levels, a victim per level', 'Starvation-free'], ['Bakery', 'Take a ticket = 1 + max; smallest (ticket, id) first', 'First-come-first-served'], ['Test-and-set', 'Hardware atomic swap', 'Can starve'], ['Ticket lock', 'Atomic fetch-and-add', 'FIFO']] }
      ],
      choose: { options: ['Peterson / Dekker', 'Bakery / Filter', 'Hardware atomic (CAS, TAS)'], questions: [['Two threads, no atomic instructions, teaching a proof', [3, 1, 0], [1, 0, 0], 'Classic two-thread lock.'], ['n threads, no atomics, FIFO fairness needed', [0, 3, 1], [0, 1, 0], 'Bakery.'], ['Production lock on a modern multicore', [0, 0, 3], [0, 0, 1], 'Atomics plus fences.']] }
    },
    I: {
      adv: [['Software only', 'Needs just loads and stores.'], ['Provable', 'Small enough to check every state.'], ['Starvation-free', 'Peterson and Bakery are fair.'], ['Teaches reasoning', 'Safety vs liveness.']],
      dis: [['Busy waiting', 'Wastes CPU while spinning.'], ['Needs fences on real hardware', 'Reordering breaks them.'], ['n-thread versions cost O(n) space and time', 'Bakery reads all tickets.']],
      lim: [['Two threads for Peterson', 'Generalising is complex.'], ['Unbounded tickets', 'Bakery labels can grow.'], ['Sequential consistency assumed', 'Not true of modern CPUs.']],
      apps: [['Lock implementations', ''], ['Kernel spinlocks', ''], ['Embedded systems', ''], ['Teaching verification and model-checking tools', '']]
    },
    J: {
      defs: [['Mutual exclusion', `At most ${kw('one thread')} in its critical section at any time.`], ['Deadlock', `Trying threads ${kw('never')} enter, although they want to.`], ['Starvation', `A thread is ${kw('overtaken forever')}.`]],
      two: [['Pre- and post-protocol?', `<p>Code run ${kw('before')} and ${kw('after')} the critical section.</p>`], ['Why does attempt 1 fail?', '<p>If the other process halts in its non-critical section, the turn never comes back.</p>'], ['Role of victim in Peterson?', `<p>${kw('Breaks ties')}: the last thread to write it waits.</p>`]],
      five: [['Show the interleaving that breaks attempt 2.', '<p>Both test the other’s flag (free), both set their own, both enter.</p>'], ['Prove Peterson’s lock is mutually exclusive.', '<p>If both were in CS, flag[0] = flag[1] = true and victim would have to equal both 0 and 1.</p>']],
      ten: [['Develop Dekker’s algorithm through the four attempts, stating which property each attempt breaks and why.', '<p>Full answer with interleavings and proofs.</p>']],
      numerical: [['Interleavings of two 3-step threads?', '<div class="calc">C(6,3) = <span class="hl">20</span></div>'], ['Bakery: arrivals 2, 0, 3, 1 with no overlap. Tickets?', '<div class="calc">T2 = 1, T0 = 2, T3 = 3, T1 = <span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>Properties: 2.</li><li>Attempts with interleavings: 5.</li><li>Correct algorithm and proof: 3.</li></ul>',
      keywords: ['race condition', 'critical section', 'pre-protocol', 'post-protocol', 'mutual exclusion', 'safety', 'liveness', 'deadlock', 'starvation', 'livelock', 'progress without contention', 'interleaving', 'atomic', 'Dekker’s algorithm', 'Peterson’s lock', 'victim', 'Filter lock', 'Bakery algorithm', 'busy waiting', 'model checking']
    },
    K: [
      { t: 'mcq', q: 'Attempt 2 (test the other flag, then set your own) fails because…', o: ['Both can pass the test before either sets its flag', 'It deadlocks', 'It starves without contention', 'It needs a turn variable'], a: 0, why: 'Mutual exclusion broken.', no: [null, 'No, it never blocks both.', 'That is attempt 1.', 'Not the failure.'] },
      { t: 'mcq', q: 'Attempt 3 (set your flag, then test the other) can…', o: ['Deadlock', 'Let both in', 'Starve only without contention', 'Never fail'], a: 0, why: 'Both set flags then wait forever.', no: [null, 'It is safe.', 'No.', 'It deadlocks.'] },
      { t: 'tf', q: 'True or false: attempt 1 (a single turn variable) satisfies mutual exclusion.', a: true, why: 'It fails only progress without contention.' },
      { t: 'tf', q: 'True or false: Peterson’s lock works unchanged on modern multicore processors.', a: false, why: 'Needs memory fences.' },
      { t: 'match', q: 'Match each attempt to its flaw.', o: [['Attempt 1', 'Stuck if the other halts'], ['Attempt 2', 'Both enter'], ['Attempt 3', 'Deadlock'], ['Attempt 4', 'Livelock']], why: 'Classic sequence.' },
      { t: 'fill', q: 'In Peterson’s lock, the shared variable that breaks ties is called ____.', a: ['victim', 'turn'], why: 'Last writer waits.' },
      { t: 'num', q: 'Number of interleavings of two threads with 3 atomic steps each?', a: 20, tol: 0, why: 'C(6, 3).' },
      { t: 'scn', q: 'Two threads repeatedly raise flags, see each other, lower flags and retry in lock-step. This is…', o: ['Livelock', 'Deadlock', 'A race condition', 'Mutual exclusion'], a: 0, why: 'Changing state, no progress.', no: [null, 'They are not blocked.', 'Safety holds.', 'That is the goal.'] },
      { t: 'order', q: 'Order the steps of Peterson’s lock for thread i.', o: ['flag[i] = true', 'victim = i', 'Wait while flag[j] and victim == i', 'Critical section', 'flag[i] = false'], why: 'Intent, defer, wait, enter, leave.' },
      { t: 'mcq', q: 'The Bakery algorithm orders threads by…', o: ['(ticket, thread id)', 'Thread priority', 'Arrival of a hardware interrupt', 'Random choice'], a: 0, why: 'Ties broken by id.', no: [null, 'No priorities.', 'No.', 'Deterministic.'] },
      { t: 'mcq', q: 'To detect starvation, a model checker looks for…', o: ['A cycle where both threads move but one stays trying', 'A state with both in the critical section', 'A state with no outgoing edges', 'The longest path'], a: 0, why: 'A fair cycle.', no: [null, 'That is safety.', 'Busy waiting always has edges.', 'Not relevant.'] }
    ],
    L: { scenario: 'Explain the mutual exclusion problem and how Dekker’s and Peterson’s algorithms solve it.', model: '<p>“Threads that share data must not run their <b>critical sections</b> at the same time. Each thread runs a <b>pre-protocol</b> and <b>post-protocol</b> around its critical section, using only atomic loads and stores. A solution needs <b>mutual exclusion</b>, no <b>deadlock</b>, no <b>starvation</b> and progress <b>without contention</b>. A single turn variable fails when the other thread halts; testing flags before setting them lets both enter; setting first can deadlock; backing off can livelock. <b>Dekker’s algorithm</b> adds a turn to resolve conflicts, and <b>Peterson’s lock</b> does it with flag and victim: a thread waits only while the other is interested and it was the last to write victim. Checking every interleaving confirms these properties.”</p>', checklist: ['Problem and properties', 'Attempt failures with interleavings', 'Peterson code', 'Why it is safe', 'Why it is live', 'n-thread locks', 'Hardware caveat'] },
    M: {
      myths: [['Testing a protocol a million times proves it.', 'One rare interleaving can break it; check all of them.', ''], ['Setting your flag first fixes everything.', 'It can deadlock.', ''], ['Deadlock means threads stop running.', 'Spinning threads also deadlock.', ''], ['Peterson works on any CPU.', 'Needs fences.', ''], ['Fairness comes for free.', 'Starvation must be ruled out.', '']],
      sheet: { def: 'Entry/exit protocols that keep critical sections exclusive and live.', flow: 'attempts 1–4 → Dekker → Peterson → Filter, Bakery', points: ['Safety: mutual exclusion.', 'Liveness: no deadlock, no starvation.', 'Without contention: alone gets in.', 'Peterson: flag + victim.', 'Bakery: tickets, FIFO.', 'Check all interleavings.'], keywords: ['critical section', 'deadlock', 'starvation', 'Peterson'], formula: 'flag[i]=1; victim=i; while(flag[j] && victim==i);' }
    }
  });
})();
