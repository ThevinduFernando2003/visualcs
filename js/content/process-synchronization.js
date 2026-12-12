/* VisualCS content — Process Synchronisation & Semaphores (sections A–M). Simulation: js/viz/process-synchronization.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Concurrency interpreter: threads of atomic instructions, counting semaphores with FIFO wait queues ---- */
  const I = (txt, f, tag) => ({ txt, f, tag });
  const wait = s => I(`wait(${s})`, (st, th) => { const S = st.sems[s]; if (S.v > 0) { S.v--; return 'ok'; } S.q.push(th.i); return 'block'; }, 'sync');
  const signal = s => I(`signal(${s})`, (st, th) => { const S = st.sems[s]; if (S.q.length) { const o = st.th[S.q.shift()]; o.status = 'ready'; o.pc++; st.woke = o.name; } else S.v++; return 'ok'; }, 'sync');
  const SCEN = {
    race: {
      name: 'Shared counter (count++)', vars: { count: 0 },
      variants: { off: 'No lock', on: 'Mutex' },
      build(v) {
        const inc = () => [I('r = count', (st, th) => { th.r = st.vars.count; th.cs = 'rmw'; return 'ok'; }, 'cs'), I('r = r + 1', (st, th) => { th.r++; return 'ok'; }, 'cs'), I('count = r', (st, th) => { st.vars.count = th.r; th.cs = null; return 'ok'; }, 'cs')];
        const body = () => (v === 'on' ? [wait('m'), ...inc(), signal('m')] : inc());
        return { sems: v === 'on' ? { m: 1 } : {}, threads: [{ name: 'T1', code: [...body(), ...body()] }, { name: 'T2', code: [...body(), ...body()] }] };
      },
      check(st) { const n = st.th.filter(t => t.cs).length; return n > 1 ? 'Both threads are inside the read-modify-write of count at once' : null; },
      summary(st) { return st.vars.count === 4 ? 'count = 4 — every increment survived.' : `count = ${st.vars.count}, expected 4: ${4 - st.vars.count} increment(s) were <b>lost</b> because both threads read the same old value.`; },
      note: 'Two threads each run count++ twice. count++ is really three machine steps: load, add, store.'
    },
    pc: {
      name: 'Producer–consumer (buffer of 2)', vars: { produced: 0, consumed: 0 }, N: 2,
      variants: { on: 'Semaphores', off: 'No synchronisation', swap: 'Producer waits mutex first (bug)' },
      build(v) {
        const put = I('buffer.add(item)', (st, th) => { st.buf.push(th.item); th.cs = 'buf'; return 'ok'; }, 'cs');
        const prod = k => I(`item = make(${k})`, (st, th) => { th.item = 'i' + k; st.vars.produced++; th.cs = null; return 'ok'; });
        const take = I('item = buffer.remove()', (st, th) => { th.item = st.buf.length ? st.buf.shift() : '∅'; if (th.item === '∅') st.under = true; th.cs = 'buf'; return 'ok'; }, 'cs');
        const use = I('use(item)', (st, th) => { st.vars.consumed++; th.cs = null; return 'ok'; });
        const P = [], C = [];
        for (let k = 1; k <= 4; k++) {
          if (v === 'on') P.push(prod(k), wait('empty'), wait('mutex'), put, signal('mutex'), signal('full'));
          else if (v === 'swap') P.push(prod(k), wait('mutex'), wait('empty'), put, signal('mutex'), signal('full'));
          else P.push(prod(k), put);
          if (v === 'off') C.push(take, use); else C.push(wait('full'), wait('mutex'), take, signal('mutex'), signal('empty'), use);
        }
        return { sems: v === 'off' ? {} : { empty: 2, full: 0, mutex: 1 }, threads: [{ name: 'Producer', code: P }, { name: 'Consumer', code: C }] };
      },
      check(st) { return st.buf.length > 2 ? `Buffer overflow: ${st.buf.length} items in a 2-slot buffer` : st.under ? 'Buffer underflow: the consumer removed from an empty buffer' : null; },
      summary(st) { return `${st.vars.produced} produced, ${st.vars.consumed} consumed, ${st.buf.length} left in the buffer.`; },
      note: 'A producer makes 4 items into a 2-slot buffer; a consumer removes them. empty counts free slots, full counts filled slots, mutex protects the buffer.'
    },
    rw: {
      name: 'Readers–writers', vars: { rc: 0, data: 0, reads: 0 },
      variants: { on: 'Readers-preference solution', off: 'No synchronisation' },
      build(v) {
        const R = name => {
          const one = v === 'on' ? [wait('mutex'), I('rc = rc + 1', st => { st.vars.rc++; return 'ok'; }), I('if (rc == 1) wait(wrt)', (st, th) => (st.vars.rc === 1 ? wait('wrt').f(st, th) : 'ok'), 'sync'), signal('mutex'),
            I('▶ read data', (st, th) => { th.cs = 'R'; th.seen = st.vars.data; return 'ok'; }, 'cs'), I('◀ done reading', (st, th) => { th.cs = null; st.vars.reads++; return 'ok'; }, 'cs'),
            wait('mutex'), I('rc = rc − 1', st => { st.vars.rc--; return 'ok'; }), I('if (rc == 0) signal(wrt)', (st, th) => (st.vars.rc === 0 ? signal('wrt').f(st, th) : 'ok'), 'sync'), signal('mutex')]
            : [I('▶ read data', (st, th) => { th.cs = 'R'; return 'ok'; }, 'cs'), I('◀ done reading', (st, th) => { th.cs = null; st.vars.reads++; return 'ok'; }, 'cs')];
          return { name, code: [...one, ...one] };
        };
        const W = { name: 'Writer', code: v === 'on' ? [wait('wrt'), I('▶ write data', (st, th) => { th.cs = 'W'; return 'ok'; }, 'cs'), I('◀ data = data + 1', (st, th) => { st.vars.data++; th.cs = null; return 'ok'; }, 'cs'), signal('wrt')]
          : [I('▶ write data', (st, th) => { th.cs = 'W'; return 'ok'; }, 'cs'), I('◀ data = data + 1', (st, th) => { st.vars.data++; th.cs = null; return 'ok'; }, 'cs')] };
        return { sems: v === 'on' ? { mutex: 1, wrt: 1 } : {}, threads: [R('Reader 1'), W, R('Reader 2')] };
      },
      check(st) { const w = st.th.filter(t => t.cs === 'W').length, r = st.th.filter(t => t.cs === 'R').length; return w && r ? 'A writer is writing while a reader is reading — the reader may see half-written data' : w > 1 ? 'Two writers at once' : null; },
      summary(st) { return `${st.vars.reads} reads, data written ${st.vars.data} time(s). Readers overlapped freely; the writer always had the data to itself.`; },
      note: 'Readers may share the data; a writer needs it alone. rc counts active readers; the first reader locks wrt and the last one releases it.'
    }
  };
  function run(scn, variant, policy, seed, maxSteps) {
    const S = SCEN[scn], B = S.build(variant);
    const st = { vars: Object.assign({}, S.vars), sems: Object.fromEntries(Object.entries(B.sems).map(([k, v]) => [k, { v, q: [] }])), th: B.threads.map((t, i) => ({ i, name: t.name, code: t.code, pc: 0, status: 'ready', cs: null })), buf: [] };
    const rnd = VCS.rng(seed || 1), steps = [];
    let last = -1, violations = 0, firstViolation = null;
    const snap = (k, ins, res, msg, viol) => steps.push({ k, ins, res, msg, viol, vars: Object.assign({}, st.vars), sems: Object.fromEntries(Object.entries(st.sems).map(([n, s]) => [n, { v: s.v, q: s.q.map(i => st.th[i].name) }])), th: st.th.map(t => ({ name: t.name, pc: t.pc, status: t.status, cs: t.cs, r: t.r, item: t.item })), buf: st.buf.slice() });
    for (let n = 0; n < (maxSteps || 200); n++) {
      const ready = st.th.filter(t => t.status === 'ready');
      if (!ready.length) break;
      let t;
      if (policy === 'greedy') t = st.th[last] && st.th[last].status === 'ready' ? st.th[last] : ready[0];
      else if (policy === 'rr') { t = null; for (let d = 1; d <= st.th.length && !t; d++) { const c = st.th[(last + d) % st.th.length]; if (c.status === 'ready') t = c; } }
      else t = ready[rnd.int(0, ready.length - 1)];
      last = t.i;
      const ins = t.code[t.pc]; st.woke = null; st.under = false;
      const res = ins.f(st, t);
      if (res === 'ok') { t.pc++; if (t.pc >= t.code.length) t.status = 'done'; } else t.status = 'blocked';
      const viol = S.check(st);
      if (viol) { violations++; if (!firstViolation) firstViolation = steps.length; }
      snap(t.i, ins.txt, res, res === 'block' ? `${t.name}: ${ins.txt} — value is 0, so ${t.name} <b>blocks</b> and joins the queue.` : `${t.name}: ${ins.txt}${st.woke ? ` — wakes <b>${st.woke}</b>, which completes its wait` : ''}.`, viol);
    }
    const stuck = st.th.filter(t => t.status === 'blocked');
    const deadlock = !!stuck.length && !st.th.some(t => t.status === 'ready');
    return { steps, final: st, deadlock, stuck: stuck.map(t => t.name), violations, firstViolation, summary: S.summary(st), threads: st.th.map(t => ({ name: t.name, code: t.code.map(c => ({ txt: c.txt, tag: c.tag })) })) };
  }
  VCS.sync = { SCEN, run };

  VCS.defineTopic('process-synchronization', {
    tagline: 'When two threads share data, the result can depend on who runs when — a <b>race condition</b>. Locks and <b>semaphores</b> make critical sections run one at a time, and the classic producer–consumer and readers–writers problems show how.',
    A: {
      what: 'Process synchronisation coordinates concurrent processes or threads that share data. A critical section is code that accesses shared state; a correct solution provides mutual exclusion, progress and bounded waiting. Tools range from Peterson’s algorithm and atomic hardware instructions (test-and-set, compare-and-swap) to mutex locks, semaphores (an integer with atomic wait/P and signal/V) and monitors with condition variables.',
      why: 'Without synchronisation, interleavings corrupt data: two increments become one, a consumer reads an empty buffer, a reader sees a half-written record. These bugs appear rarely and unpredictably, so they must be prevented by design rather than found by testing.',
      problem: 'Letting threads share data safely while still running concurrently, without deadlock or starvation.',
      where: 'OS kernels, thread pools, database lock managers, message queues (bounded buffers), web servers, file systems and any multithreaded program (Java synchronized, pthread mutexes, Python threading.Lock).',
      happens: 'A thread calls wait(S): if S > 0 it decrements and continues, otherwise it blocks in S’s queue. When another thread calls signal(S), one blocked thread is woken (or S is incremented). A binary semaphore initialised to 1 makes a mutex; a counting semaphore counts free resources such as buffer slots.',
      model: '<b>A bathroom key on a hook:</b> take the key to enter (wait), hang it back when leaving (signal). No key on the hook means you queue. A car park sign showing free spaces is a counting semaphore.',
      outcomes: ['Explain why count++ is a race and trace a lost update.', 'State the three requirements of a critical-section solution.', 'Use semaphores for mutual exclusion, counting and ordering.', 'Solve bounded-buffer and readers–writers, and explain the deadlock from wrong wait order.', 'Compare spinlocks, semaphores and monitors.']
    },
    B: {
      title: 'The shared whiteboard tally',
      story: 'Two assistants count visitors on one whiteboard. Each reads the number, adds one in their head and writes the new number. If both read 41 at the same moment, both write 42 — one visitor vanishes. The fix is a marker pen that only one person can hold: whoever holds it does the read-add-write, then hands it back. The pen is a mutex. A coat rack with five hooks — “take a hook token before hanging a coat, put one back when you take a coat” — is a counting semaphore.',
      life: [['🖊️', 'The only marker pen', 'Mutex / binary semaphore.'], ['🧥', 'Free hooks on the rack', 'Counting semaphore.'], ['🧍', 'Waiting for the pen', 'Blocked in the semaphore queue.'], ['📚', 'Library: many readers, one editor', 'Readers–writers.'], ['🍽️', 'Kitchen hatch with limited space', 'Bounded buffer.']],
      tech: [['Critical section', 'Code touching shared data', 'At most one thread inside.'], ['wait / P', 'Decrement or block', 'Atomic.'], ['signal / V', 'Wake one or increment', 'Atomic.'], ['Mutex', 'Lock owned by one thread', 'lock / unlock.'], ['Condition variable', 'Wait for a condition inside a monitor', 'wait / notify.']],
      map: [['Both read 41, both write 42', 'Lost update (race)', 'Make read-add-write atomic.'], ['Waiting for a free hook', 'wait(empty) in producer', 'Blocks when full.'], ['Holding the pen while waiting for a hook', 'Wrong wait order', 'Deadlock.']],
      reality: 'Modern code uses language-level locks, atomics and concurrent collections — all built on the same hardware atomic instructions and the same wait/signal ideas.'
    },
    C: {
      intro: 'The bounded-buffer solution: three semaphores, each with a different job.',
      math: `<div class="formula">wait(S): if S > 0 then S ← S − 1 else block &nbsp;&nbsp; signal(S): if queue ≠ ∅ then wake one else S ← S + 1</div>
        <div class="formula" style="font-size:1rem">Invariant: S = initial + #signals − #completed waits ≥ 0 &nbsp;&nbsp; bounded buffer: empty + full = N (outside critical sections)</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Producer–consumer with semaphores', desc: 'The producer waits on empty (a free slot) then on mutex, adds the item to the buffer, signals mutex and then full. The consumer waits on full then on mutex, removes an item, signals mutex then empty. empty starts at N, full at 0, mutex at 1.',
        nodes: [['p', 20, 90, 170, 64, 'Producer', 'make item', 'blue'], ['e', 240, 20, 170, 56, 'wait(empty)', 'free slot? (N)', 'amber'], ['m1', 240, 160, 170, 56, 'wait(mutex)', 'exclusive buffer', 'red'], ['b', 470, 90, 170, 64, 'Buffer [N]', 'shared', 'purple'], ['f', 700, 20, 170, 56, 'wait(full)', 'item? (0)', 'amber'], ['m2', 700, 160, 170, 56, 'wait(mutex)', 'exclusive buffer', 'red'], ['c', 920, 90, 160, 64, 'Consumer', 'use item', 'green']],
        edges: [['p', 'e', ''], ['e', 'm1', ''], ['m1', 'b', 'add'], ['b', 'm2', 'remove'], ['f', 'm2', ''], ['c', 'f', ''], ['b', 'f', 'signal(full)', { via: [[555, 48]] }], ['b', 'e', 'signal(empty)', { via: [[555, 10], [325, 10]] }]]
      },
      legend: [['amber', 'Counting semaphores (resources)'], ['red', 'Mutual exclusion']]
    },
    D: {
      intro: 'Choose a problem, a version and a scheduler. Each step executes one atomic instruction of one thread: the arrow marks each thread’s next instruction, semaphores show their value and queue, and a red banner appears the moment safety is violated. <b>Round robin</b> runs one instruction per thread in turn — the worst case for races; <b>Greedy</b> lets a thread run until it blocks (races vanish, but some deadlocks appear); <b>Random</b> shows how unpredictably a bug may appear.',
      whatif: 'Shared counter, No lock, round robin: both threads load 0 before either stores — two increments lost. Switch to Mutex: the second thread blocks on wait(m) until the first signals. Shared counter, No lock, Greedy: the answer is a correct 4 — the bug is still there, the schedule just hid it. Producer–consumer with “Producer waits mutex first” and Greedy: the producer fills the buffer, takes mutex, then blocks on empty while holding it; the consumer blocks on mutex — deadlock.',
      reality: 'Each instruction here is atomic by definition. On real CPUs even a single store can be reordered by the compiler or memory system, which is why real locks also include memory barriers.'
    },
    E: [
      ['Identify shared state', 'Find data accessed by more than one thread, with at least one writer.', 'Only shared mutable data can race.', 'Programmer', 'Code', 'Critical sections', 'Choose a tool.'],
      ['Entry: wait(S)', 'Atomically test and decrement; if 0, block in the semaphore queue (no busy waiting).', 'Enforces mutual exclusion / resource limits.', 'Semaphore', 'S', 'Permission or block', 'Enter.'],
      ['Critical section', 'Access the shared data while holding the lock.', 'Others are kept out, so the update is atomic as a whole.', 'Thread', 'Shared data', 'Consistent update', 'Exit.'],
      ['Exit: signal(S)', 'Wake one waiting thread, or increment S if nobody waits.', 'Progress: someone else may enter.', 'Semaphore', 'S', 'Woken thread', 'Remainder section.'],
      ['Order and count', 'Counting semaphores (empty, full) express resources and ordering between threads.', 'Producer cannot overrun; consumer cannot underrun.', 'Designer', 'Problem constraints', 'Semaphore plan', 'Check liveness.'],
      ['Check liveness', 'Consistent lock ordering avoids deadlock; fair queues avoid starvation.', 'Safety alone is not enough.', 'Designer', 'Plan', 'Deadlock-free, starvation-free design', 'Done.']
    ],
    F: [
      { term: 'Race condition', alias: ['race', 'data race', 'lost update', 'interleaving'], def: 'The outcome depends on the timing of concurrent accesses to shared data.', purpose: 'The bug synchronisation prevents.', how: 'Non-atomic read-modify-write interleaved.', example: 'count++ = load, add, store.', related: 'Critical section', deep: '<p>Races are timing-dependent, so tests may pass thousands of times before failing.</p>' },
      { term: 'Critical-section problem', alias: ['critical section', 'mutual exclusion', 'progress', 'bounded waiting', 'entry section', 'exit section'], def: 'Design entry/exit protocols giving mutual exclusion, progress (someone can always enter if the section is free) and bounded waiting (no indefinite postponement).', purpose: 'Correctness criteria for any lock.', how: 'Entry section → CS → exit section → remainder.', example: 'Peterson’s algorithm for two threads.', related: 'Peterson', deep: '<p>Disabling interrupts works only on a single CPU and is unsafe in user mode.</p>' },
      { term: 'Peterson’s solution', alias: ['peterson', 'flag and turn'], def: 'Two-thread software solution using flag[2] and turn: flag[i] = true; turn = j; while (flag[j] && turn == j) wait.', purpose: 'Shows mutual exclusion is possible in software.', how: 'Give the other thread priority when both want in.', example: 'Textbook proof of all three requirements.', related: 'Hardware atomics', deep: '<p>Fails on modern CPUs without memory barriers because loads and stores may be reordered.</p>' },
      { term: 'Atomic instructions', alias: ['test and set', 'compare and swap', 'cas', 'spinlock', 'busy waiting'], def: 'Hardware instructions that read and modify memory indivisibly.', purpose: 'Building blocks for locks.', how: 'while (test_and_set(&lock)); /* CS */ lock = false;', example: 'Spinlock in a kernel.', related: 'Mutex', deep: '<p>Spinlocks busy-wait — good only for very short sections on multiprocessors.</p>' },
      { term: 'Semaphore', alias: ['counting semaphore', 'binary semaphore', 'p', 'v', 'wait', 'signal', 'down', 'up'], def: 'An integer accessed only by atomic wait (P) and signal (V); blocked threads queue instead of spinning.', purpose: 'Mutual exclusion, counting resources and ordering.', how: 'Binary (0/1) = lock; counting = N resources; 0-initialised = “wait until done”.', example: 'empty = N, full = 0, mutex = 1.', related: 'Bounded buffer', deep: '<p>Dijkstra (1965). A semaphore initialised to 0 enforces ordering: B waits until A signals.</p>' },
      { term: 'Bounded-buffer problem', alias: ['producer consumer', 'producer-consumer', 'bounded buffer'], def: 'Producers add items to a fixed-size buffer, consumers remove them; neither may overrun, underrun or corrupt it.', purpose: 'Models queues, pipes, I/O buffers.', how: 'empty, full counting semaphores plus mutex.', example: 'Order: wait(empty) before wait(mutex).', related: 'Deadlock', deep: '<p>Swapping the two waits in the producer can deadlock: it holds mutex while waiting for a slot the consumer cannot free.</p>' },
      { term: 'Readers–writers problem', alias: ['readers writers', 'readers-writers', 'rw lock', 'shared lock'], def: 'Many readers may access data simultaneously; a writer needs exclusive access.', purpose: 'Databases, caches, configuration.', how: 'rc counter protected by mutex; first reader waits on wrt, last reader signals it.', example: 'Readers-preference can starve writers.', related: 'Starvation', deep: '<p>Writers-preference variants block new readers when a writer waits; fair versions use a turnstile semaphore.</p>' },
      { term: 'Monitor', alias: ['condition variable', 'synchronized', 'wait notify'], def: 'A language construct where only one thread is active inside at a time, with condition variables to wait for states.', purpose: 'Safer than raw semaphores.', how: 'cond.wait() releases the monitor; cond.signal() wakes a waiter.', example: 'Java synchronized + wait/notify.', related: 'Semaphore', deep: '<p>Always re-check the condition in a while loop (spurious wake-ups, Mesa semantics).</p>' }
    ],
    G: function () {
      const Y = VCS.sync, race = Y.run('race', 'off', 'rr'), lock = Y.run('race', 'on', 'rr'), sw = Y.run('pc', 'swap', 'greedy'), ok = Y.run('pc', 'on', 'greedy');
      const tr = r => r.steps.slice(0, 6).map(s => `${s.th[s.k].name}: ${s.ins.padEnd(12)} count=${s.vars.count}  r1=${s.th[0].r ?? '-'} r2=${s.th[1].r ?? '-'}${s.res === 'block' ? '  (blocked)' : ''}`).join('\n');
      return {
        intro: 'Two threads each execute count++ twice, interleaved one instruction at a time (round robin). Then the bounded buffer with a greedy scheduler (each thread runs until it blocks), with the producer’s waits in the right and the wrong order.',
        steps: [
          ['Unprotected trace', `<div class="calc">${tr(race)}\n…\nfinal count = <span class="hl">${race.final.vars.count}</span> (expected 4)</div>`],
          ['With a mutex', `<div class="calc">${tr(lock)}\n…\nfinal count = ${lock.final.vars.count}</div>`],
          ['Bounded buffer, correct order', `<div class="calc">${ok.summary}\ndeadlock: ${ok.deadlock ? 'yes' : 'no'}, safety violations: ${ok.violations}</div>`],
          ['Producer waits mutex before empty', `<div class="calc">${sw.deadlock ? `deadlock after ${sw.steps.length} steps — blocked: ${sw.stuck.join(', ')}` : 'no deadlock in this interleaving'}\n${sw.summary}</div>`]
        ],
        result: `<p>Without a lock, round-robin interleaving loses <b>${4 - race.final.vars.count}</b> of 4 increments. With the mutex, the second thread blocks on <code>wait(m)</code> and the count is exactly 4. Swapping the producer’s waits ${sw.deadlock ? '<b>deadlocks</b>' : 'can deadlock'}: it holds the mutex while sleeping on a full buffer, and the consumer needs that mutex to make space.</p>`,
        interpret: 'The lost update happens because both threads load the same old value before either stores. A lock turns the three steps into one indivisible unit as far as other threads can tell. The deadlock shows that semaphores are easy to misuse: always acquire the resource-counting semaphore before the mutex.',
        tryit: ['Semaphore S = 3. Five threads call wait(S); then one thread calls signal(S). What is S and how many threads are blocked?', '<p>3 waits succeed (S = 0), 2 block. signal wakes one: <b>S = 0, 1 blocked</b>.</p>']
      };
    },
    H: {
      tables: [{ title: 'Synchronisation tools', head: ['Tool', 'Waiting', 'Counts?', 'Owner', 'Best for'], rows: [['Spinlock (TAS/CAS)', 'Busy-wait', 'No', 'Holder', 'Very short kernel sections'], ['Mutex lock', 'Block', 'No', 'Locking thread', 'General mutual exclusion'], ['Binary semaphore', 'Block', 'No (0/1)', 'None — anyone may signal', 'Mutual exclusion, signalling'], ['Counting semaphore', 'Block', 'Yes', 'None', 'Pools of N resources'], ['Monitor / condition variable', 'Block', 'Via state', 'Monitor', 'Waiting for complex conditions'], ['Readers–writer lock', 'Block', 'Readers', 'Lock', 'Read-mostly data']] }],
      choose: { options: ['Mutex', 'Counting semaphore', 'Readers–writer lock'], questions: [['Is it a single shared structure updated by any thread?', [3, 0, 1], [0, 1, 0], 'Plain mutual exclusion.'], ['Is there a pool of N identical resources (slots, connections)?', [0, 3, 0], [1, 0, 1], 'Count them.'], ['Is the data read far more often than written?', [1, 0, 3], [0, 1, 0], 'Let readers share.']] }
    },
    I: {
      adv: [['Correctness', 'Prevents races and corruption.'], ['No busy waiting', 'Blocking semaphores free the CPU.'], ['Expressive', 'Mutual exclusion, counting, ordering.'], ['Composable patterns', 'Bounded buffer, readers–writers.']],
      dis: [['Easy to misuse', 'Wrong order → deadlock; missing signal → hang.'], ['Overhead', 'System calls, context switches.'], ['Reduced parallelism', 'Large critical sections serialise work.'], ['Priority inversion', 'Low-priority holder blocks high-priority waiter.']],
      lim: [['Not compositional', 'Two correct locked operations may not be atomic together.'], ['Starvation', 'Readers-preference starves writers.'], ['Distributed systems', 'Need distributed locks / consensus.']],
      apps: [['Kernel', 'Process tables, file systems.'], ['Thread pools', 'Work queues are bounded buffers.'], ['Databases', 'Shared/exclusive locks = readers–writers.'], ['Streaming', 'Back-pressure via bounded queues.']]
    },
    J: {
      defs: [['Race condition', `Result ${kw('depends on the interleaving')} of concurrent accesses to shared data.`], ['Semaphore', `Integer with ${kw('atomic wait and signal')}; waiters block in a queue.`], ['Critical section', `Code that ${kw('accesses shared data')} and must not run concurrently with itself.`]],
      two: [['Three requirements of a critical-section solution?', `<p>${kw('Mutual exclusion, progress, bounded waiting')}.</p>`], ['Difference between a mutex and a binary semaphore?', `<p>A mutex has an ${kw('owner')} who must unlock it; any thread may signal a semaphore.</p>`], ['Why is count++ not atomic?', `<p>It compiles to ${kw('load, add, store')} — another thread can run in between.</p>`]],
      five: [['Give the semaphore solution to the bounded-buffer problem and explain each semaphore.', '<p>empty = N, full = 0, mutex = 1; producer: wait(empty), wait(mutex), add, signal(mutex), signal(full); consumer symmetric. Explain the wrong-order deadlock.</p>'], ['Give the first readers–writers solution and explain why writers can starve.', '<p>rc, mutex, wrt; first reader waits wrt, last reader signals wrt; a stream of readers keeps rc > 0.</p>']],
      ten: [['Discuss the critical-section problem and its solutions from software to semaphores and monitors, with classic problems.', '<p>Race example (Section G) → requirements → Peterson → hardware TAS/CAS and spinlocks → mutex and semaphores → bounded buffer, readers–writers, dining philosophers → monitors → deadlock and starvation pitfalls.</p>']],
      numerical: [['Semaphore initialised to 5; 8 waits and 4 signals occur (no blocking left at the end). Final value?', '<div class="calc">5 − 8 + 4 = <span class="hl">1</span></div>'], ['Two threads each do count++ 1000 times without a lock. Smallest possible final count?', '<div class="calc"><span class="hl">2</span> — a known worst-case interleaving lets one thread overwrite all but one update of each</div>']],
      marks: '<ul class="mb-0"><li>Race/critical section explained: 2.</li><li>Correct semaphore code: 4.</li><li>Initial values justified: 2.</li><li>Deadlock/starvation discussion: 2.</li></ul>',
      keywords: ['race condition', 'critical section', 'mutual exclusion', 'progress', 'bounded waiting', 'semaphore', 'wait', 'signal', 'mutex', 'bounded buffer', 'readers–writers', 'deadlock', 'starvation', 'monitor']
    },
    K: [
      { t: 'mcq', q: 'Why can two threads running count++ lose an update?', o: ['count++ is a single instruction', 'Both may load the same value before either stores', 'Integers overflow', 'Caches are disabled'], a: 1, why: 'Read-modify-write interleaving.', no: ['It is three steps.', null, 'Unrelated.', 'Unrelated.'] },
      { t: 'tf', q: 'True or false: a semaphore initialised to 1 can provide mutual exclusion.', a: true, why: 'A binary semaphore acts as a lock.' },
      { t: 'fill', q: 'The requirement that a thread wanting to enter cannot be postponed forever is bounded ____.', a: ['waiting'], why: 'Bounded waiting.' },
      { t: 'num', q: 'In the bounded-buffer solution with N = 8, what is the initial value of empty?', a: 8, tol: 0, why: 'All slots are free.' },
      { t: 'scn', q: 'A producer does wait(mutex) then wait(empty). The buffer is full. What happens?', o: ['Works fine', 'Deadlock: producer holds mutex while blocked; consumer cannot remove', 'Buffer overflows', 'Consumer starves'], a: 1, why: 'Hold-and-wait cycle.', no: ['Not when full.', null, 'empty prevents it.', 'It deadlocks.'] },
      { t: 'mcq', q: 'In the first readers–writers solution, which thread signals wrt after reading?', o: ['Every reader', 'The first reader', 'The last reader to leave', 'The writer'], a: 2, why: 'When rc drops to 0.', no: ['Would over-signal.', 'It waits on wrt.', null, 'Writer signals after writing.'] },
      { t: 'tf', q: 'True or false: spinlocks are ideal for long critical sections on a single CPU.', a: false, why: 'Spinning wastes the only CPU; block instead.' },
      { t: 'order', q: 'Order the producer’s steps.', o: ['Produce item', 'wait(empty)', 'wait(mutex)', 'Add to buffer', 'signal(mutex)', 'signal(full)'], why: 'Resource before mutex; release mutex then announce the item.' },
      { t: 'match', q: 'Match semaphore to role in bounded buffer.', o: [['empty', 'Counts free slots'], ['full', 'Counts filled slots'], ['mutex', 'Protects the buffer'], ['wrt (readers–writers)', 'Excludes writers']], why: 'Roles.' },
      { t: 'mcq', q: 'Which is NOT a requirement of a critical-section solution?', o: ['Mutual exclusion', 'Progress', 'Bounded waiting', 'Maximum throughput'], a: 3, why: 'Performance is desirable, not required.', no: ['Required.', 'Required.', 'Required.', null] },
      { t: 'mcq', q: 'A semaphore with value 0 and two threads in its queue receives signal(). Result?', o: ['Value 1, both wake', 'One thread wakes, value stays 0', 'Value −1', 'Nothing'], a: 1, why: 'Signal wakes one waiter instead of incrementing.', no: ['Only one wakes.', null, 'No negative here.', 'It wakes one.'] }
    ],
    L: { scenario: 'A teammate’s web server sometimes reports fewer page views than the log file shows. They use a global counter updated by many threads.', model: '<p>“<code>views++</code> looks like one step but the CPU does three: read the counter, add one, write it back. Two threads can both read 500, both compute 501 and both write 501 — one visit disappears. It only happens when two requests hit that line within nanoseconds, so it is rare and hard to reproduce. That is a <b>race condition</b>. The fix is to make the update atomic: either wrap it in a lock (only one thread in the critical section at a time) or use an atomic integer, which uses a single hardware instruction. Tests passing is not proof here — the design has to rule the interleaving out.”</p>', checklist: ['Read-add-write', 'Interleaving', 'Lost update', 'Rare and timing-dependent', 'Lock / critical section', 'Atomic alternative'] },
    M: {
      myths: [['If tests pass, there is no race.', 'Races depend on timing; tests may never hit the bad interleaving.', ''], ['volatile makes increments atomic.', 'It only affects visibility, not atomicity (Java/C).', ''], ['More locks are always safer.', 'Inconsistent lock order causes deadlock.', ''], ['Semaphores busy-wait.', 'Blocking semaphores sleep in a queue.', ''], ['Readers–writers is always fair.', 'Readers-preference can starve writers.', '']],
      sheet: { def: 'Coordinate threads sharing data: protect critical sections (mutual exclusion, progress, bounded waiting) with locks, semaphores or monitors.', flow: 'wait(S) → critical section → signal(S) → remainder', points: ['count++ = load/add/store → race.', 'Binary semaphore = lock; counting = N resources.', 'Bounded buffer: empty=N, full=0, mutex=1; wait(empty) before wait(mutex).', 'Readers–writers: first reader locks wrt, last unlocks.', 'Monitors: one thread inside; condition variables.'], keywords: ['race', 'critical section', 'semaphore', 'mutex', 'bounded buffer'], formula: 'S = S₀ + signals − completed waits' }
    }
  });
})();
