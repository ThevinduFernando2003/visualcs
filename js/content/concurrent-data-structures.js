/* VisualCS content — concurrent data structures: why locks limit performance (Amdahl, contention), coarse- and fine-grained locking, combining trees, non-blocking progress conditions (wait-free, lock-free, obstruction-free), compare-and-swap and the CAS counter under contention, the two-lock bounded queue, the Michael–Scott lock-free queue with helping, and the ABA problem (sections A–M). Simulation: js/viz/concurrent-data-structures.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /**
   * CAS counter: P threads each want k increments. Each round every active (not backing off) thread reads the value, then they CAS in a rotating order: the first succeeds, the rest fail.
   * backoff: a thread that failed f times sits out a pseudo-random 0…2^f − 1 rounds (seeded).
   */
  function casCounter(P, k, backoff) {
    let value = 0, round = 0, attempts = 0, seed = 12345; const need = Array(P).fill(k), wait = Array(P).fill(0), fails = Array(P).fill(0), perRound = [];
    const rnd = m => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % m; };
    while (need.some(x => x > 0) && round < 10000) {
      const active = []; for (let t = 0; t < P; t++) { const q = (t + round) % P; if (need[q] > 0) { if (wait[q] > 0) wait[q]--; else active.push(q); } }
      if (active.length) { attempts += active.length; perRound.push(active.length); const win = active[0]; value++; need[win]--; fails[win] = 0; active.slice(1).forEach(q => { fails[q]++; if (backoff) wait[q] = rnd(1 << Math.min(fails[q], 6)); }); } else perRound.push(0);
      round++;
    }
    return { value, rounds: round, attempts, perRound, wasted: attempts - P * k };
  }
  /** Time for p threads to each add 1: a single lock serialises p critical sections; a combining tree takes about 2·log₂ p node visits. */
  function combining(p, cs = 1, node = 2) { const lock = p * cs, tree = 2 * Math.ceil(Math.log2(p)) * node; return { lock, tree, wins: tree < lock }; }
  /** Michael–Scott lock-free queue, executed one atomic step at a time according to a schedule of thread names. */
  function msQueue(ops, schedule) {
    let id = 0; const mk = val => ({ id: id++, val, next: null }), S = mk('s'), Q = { head: S, tail: S }, log = [];
    const th = Object.fromEntries(ops.map(([name, op, val]) => [name, { name, op, val, pc: 'read', node: op === 'enq' ? mk(val) : null, result: undefined }]));
    const chain = () => { const out = []; let n = Q.head; while (n && out.length < 20) { out.push(n.val); n = n.next; } return out; };
    const cas = (obj, field, expect, nv) => { if (obj[field] === expect) { obj[field] = nv; return true; } return false; };
    const snap = (who, what, ok) => log.push({ who, what, ok, chain: chain(), head: Q.head.val, tail: Q.tail.val, pcs: Object.fromEntries(Object.values(th).map(t => [t.name, t.pc])) });
    schedule.forEach(who => {
      const t = th[who]; if (t.pc === 'done') return;
      if (t.op === 'enq') {
        if (t.pc === 'read') { t.last = Q.tail; t.next = t.last.next; t.pc = t.next ? 'help' : 'link'; snap(who, `read tail = ${t.last.val}, tail.next = ${t.next ? t.next.val : 'null'}`, true); }
        else if (t.pc === 'help') { const ok = cas(Q, 'tail', t.last, t.next); t.pc = 'read'; snap(who, `tail is lagging → help: CAS(tail, ${t.last.val} → ${t.next.val}) ${ok ? 'succeeds' : 'fails'}`, ok); }
        else if (t.pc === 'link') { const ok = cas(t.last, 'next', null, t.node); t.pc = ok ? 'swing' : 'read'; snap(who, `logical enqueue: CAS(${t.last.val}.next, null → ${t.val}) ${ok ? 'succeeds' : 'fails, retry'}`, ok); }
        else if (t.pc === 'swing') { const ok = cas(Q, 'tail', t.last, t.node); t.pc = 'done'; snap(who, `physical enqueue: CAS(tail, ${t.last.val} → ${t.val}) ${ok ? 'succeeds' : 'fails: someone already helped'}; enq(${t.val}) returns`, ok); }
      } else {
        if (t.pc === 'read') { t.first = Q.head; t.last = Q.tail; t.next = t.first.next; if (t.first === t.last) { if (!t.next) { t.result = 'empty'; t.pc = 'done'; snap(who, 'head == tail and next == null → queue empty', true); } else { t.pc = 'dhelp'; snap(who, 'head == tail but next ≠ null → tail lagging', true); } } else { t.pc = 'take'; snap(who, `read head = ${t.first.val}, next = ${t.next.val}`, true); } }
        else if (t.pc === 'dhelp') { const ok = cas(Q, 'tail', t.last, t.next); t.pc = 'read'; snap(who, `help: CAS(tail, ${t.last.val} → ${t.next.val}) ${ok ? 'succeeds' : 'fails'}`, ok); }
        else if (t.pc === 'take') { const v = t.next.val, ok = cas(Q, 'head', t.first, t.next); if (ok) { t.result = v; t.pc = 'done'; } else t.pc = 'read'; snap(who, ok ? `CAS(head, ${t.first.val} → ${v}) succeeds; deq() returns ${v}; ${v} is the new sentinel` : 'CAS(head) fails, retry', ok); }
      }
    });
    return { log, chain: chain(), head: Q.head.val, tail: Q.tail.val, results: Object.fromEntries(Object.values(th).map(t => [t.name, t.result])) };
  }
  const SCENARIO = { ops: [['T1', 'enq', 'a'], ['T2', 'enq', 'b'], ['T3', 'deq']], schedule: ['T1', 'T1', 'T2', 'T2', 'T2', 'T2', 'T2', 'T1', 'T3', 'T3'] };
  VCS.cds = { casCounter, combining, msQueue, SCENARIO };

  VCS.defineTopic('concurrent-data-structures', {
    tagline: 'A lock makes a shared counter or queue correct but turns its methods back into serial code. <b>Compare-and-swap</b> gives non-blocking alternatives: a CAS retry loop for a counter, and the Michael–Scott queue, where threads even <b>help</b> each other finish.',
    A: {
      what: '<p>Threads on a multicore machine communicate through shared data structures. Locks, semaphores, mutexes and monitors keep them <b>safe</b> (correct) and <b>live</b> (no deadlock), but code between lock() and unlock() is sequential. By Amdahl’s law even a small sequential part limits speedup, and every core hammering one lock variable causes memory <b>contention</b>. <b>Coarse-grained</b> locking protects a whole structure with one lock. <b>Fine-grained</b> locking protects each element. A <b>combining tree</b> lets p threads merge their increments on the way up a tree, so a counter takes O(log p) instead of O(p).</p><p><b>Non-blocking</b> algorithms use no locks, so a delayed thread cannot hold everyone up. Their progress conditions form a hierarchy. <b>Wait-free</b>: every operation finishes in a finite number of its own steps. <b>Lock-free</b>: some operation always finishes. <b>Obstruction-free</b>: an operation finishes once it runs without interference. They are built on hardware <b>compare-and-swap</b>: CAS(L, E, N) atomically sets *L = N only if *L still equals E. A CAS counter re-reads and retries until its CAS succeeds. The <b>Michael–Scott queue</b> enqueues in two CAS steps, linking the node (logical) and then swinging the tail (physical). Any thread that finds the tail lagging helps advance it.</p>',
      why: 'Java’s ConcurrentLinkedQueue and AtomicInteger, C++ std::atomic, Go channels and database engines all use these techniques. Understanding them explains why contention, not core count, limits so many programs.',
      problem: 'Build shared counters and queues that stay correct under any interleaving while letting many threads make progress at once.',
      where: 'Work queues in thread pools, schedulers, memory allocators, logging systems, network packet queues, java.util.concurrent, lock-free garbage collectors.',
      happens: 'Start with one lock → measure contention → split locks (fine-grained, two-lock queue) → or go non-blocking: read, compute, CAS, retry → add helping and backoff → watch for ABA.',
      model: '<b>A shared whiteboard tally:</b> with a lock, one person holds the only marker. With CAS, everyone reads the number, writes the new value only if nobody changed it in the meantime, and otherwise re-reads and tries again. In the Michael–Scott queue, someone who sees a half-finished job (the tail not yet moved) finishes it before doing their own.',
      outcomes: ['Explain why locks limit scalability.', 'Compare coarse, fine-grained and combining approaches.', 'Define wait-free, lock-free and obstruction-free.', 'Write a CAS retry loop and analyse contention.', 'Trace the Michael–Scott queue, including helping.', 'Explain the ABA problem and lost wake-ups.']
    },
    B: {
      title: 'The counter that slowed down with more threads',
      story: 'A web service counts requests with a synchronized getAndIncrement(). On 4 cores it is fine. On 32 cores throughput drops, because every request queues for one lock and the lock’s cache line bounces between cores. The team switches to an AtomicInteger, which is a CAS loop. Now no thread blocks, but under heavy load most CAS attempts fail: if all 32 threads read the same value, one wins and 31 retry, so a burst of 32 increments costs 32 + 31 + … + 1 = 528 CAS attempts. Adding exponential backoff spreads the retries out. Later they replace a locked job queue with a lock-free Michael–Scott queue. In testing, a producer is paused right after linking its node but before moving the tail. Nobody gets stuck: the next producer sees tail.next ≠ null, moves the tail forward itself, and then adds its own item. That is helping, and it is what makes the queue lock-free.',
      life: [['🖊️', 'One marker for the whiteboard', 'Coarse lock.'], ['🗳️', 'Tally only if unchanged', 'Compare-and-swap.'], ['🌳', 'Team leaders collect votes', 'Combining tree.'], ['🙋', 'Finishing a colleague’s job', 'Helping.'], ['🔁', 'Same seat, different person', 'ABA.']],
      tech: [['AtomicInteger, std::atomic', 'CAS loops', ''], ['ConcurrentLinkedQueue', 'Michael–Scott', ''], ['LinkedBlockingQueue', 'Two-lock queue', ''], ['LongAdder', 'Striped / combining counter', '']],
      map: [['Marker', 'Lock', ''], ['Write only if unchanged', 'CAS', ''], ['Retry', 'Retry loop', ''], ['Finish their step', 'Helping', ''], ['Back off politely', 'Exponential backoff', '']],
      reality: 'Lock-free code is hard to get right: memory reclamation (when is a dequeued node safe to free?) and ABA need hazard pointers, epochs or tagged pointers. Many production systems use well-tested libraries rather than writing their own.'
    },
    C: {
      intro: 'CAS is the building block; progress conditions describe the guarantees.',
      math: `<div class="formula">CAS(L, E, N): atomically { if (*L == E) { *L = N; return true } else return false }</div>
        <div class="formula">getAndIncrement: do { t = value } while (!CAS(value, t, t + 1)); return t &nbsp;·&nbsp; P contenders, no backoff: P(P + 1)/2 attempts</div>
        <div class="formula">wait-free ⊂ lock-free ⊂ obstruction-free &nbsp;·&nbsp; lock: O(p) serial &nbsp;·&nbsp; combining tree: O(log p)</div>`,
      diagram: {
        w: 1100, h: 210, title: 'From locks to lock-free', desc: 'Each step trades simplicity for concurrency.',
        nodes: [['c', 10, 75, 170, 60, 'Coarse lock', 'one lock, serial', 'red'], ['f', 220, 10, 180, 56, 'Fine-grained', 'lock per node', 'amber'], ['t', 220, 140, 180, 56, 'Two-lock queue', 'enq and deq apart', 'amber'], ['ct', 450, 10, 190, 56, 'Combining tree', 'O(log p) counter', 'purple'], ['cas', 450, 140, 190, 56, 'CAS loop', 'lock-free counter', 'blue'], ['ms', 700, 75, 200, 60, 'Michael–Scott', 'CAS + helping', 'green'], ['wf', 950, 75, 140, 60, 'Wait-free', 'strongest', 'green']],
        edges: [['c', 'f', ''], ['c', 't', ''], ['f', 'ct', ''], ['t', 'cas', ''], ['cas', 'ms', ''], ['ct', 'ms', ''], ['ms', 'wf', 'harder']]
      },
      legend: [['red', 'Blocking, serial'], ['blue', 'Non-blocking'], ['green', 'Progress guaranteed']]
    },
    D: {
      intro: 'Watch P threads contend on a CAS counter with and without backoff (slider P), compare a lock with a combining tree, then step through a Michael–Scott queue where T1 is paused mid-enqueue and T2 helps.',
      whatif: 'With 12 threads and no backoff, how many CAS attempts are wasted per successful increment?',
      reality: 'Real hardware adds cache-coherence traffic for every failed CAS, so contention costs more than the attempt count suggests.'
    },
    E: [
      ['Locks & their cost', 'Coarse vs fine-grained.', 'Serial sections.', 'synchronized counter', 'Shared object', 'Contention', 'CAS.'],
      ['CAS counter', 'Read, CAS, retry.', 'Lock-free counting.', 'P(P + 1)/2 attempts', 'P threads', 'Attempts', 'Combining.'],
      ['Combining trees', 'Merge increments up a tree.', 'O(log p).', 'Winner carries the sum', 'p leaves', 'Latency', 'Progress.'],
      ['Progress conditions', 'Wait-, lock-, obstruction-free.', 'Guarantees.', 'Hierarchy', 'Algorithm', 'Class', 'Queue.'],
      ['Michael–Scott queue', 'Logical and physical enqueue; helping.', 'Lock-free queue.', 'Lagging tail', 'Ops, schedule', 'Final queue', 'Pitfalls.'],
      ['Pitfalls', 'ABA, lost wake-up, reclamation.', 'Correctness.', 'Tagged pointers', 'Design', 'Safe design', 'Done.']
    ],
    F: [
      { term: 'Coarse- vs fine-grained locking', alias: ['coarse-grained', 'fine-grained', 'coarse grained locking', 'fine grained locking', 'hand-over-hand', 'lock coupling'], def: 'Coarse: one lock for the whole structure. Fine: a lock per element, taken hand over hand.', purpose: 'Trade simplicity for concurrency.', how: 'Lock the next node before releasing the current one.', example: 'Linked list with a mutex per node.', related: 'Read-write lock', deep: '<p>Fine-grained locking adds lock overhead per step and memory per node; it pays when many threads work on different parts.</p>' },
      { term: 'Compare-and-swap', alias: ['cas', 'compare-and-swap', 'compare and swap', 'compare-and-set', 'compareandset', 'atomic'], def: 'Atomic instruction: if the location still holds the expected value, write the new value and report success.', purpose: 'Build non-blocking algorithms.', how: 'Read, compute, CAS, retry on failure.', example: 'CAS(value, 5, 6).', related: 'Lock-free', deep: '<p>Any concurrent object has a wait-free implementation on a machine with CAS (CAS has infinite consensus number).</p>' },
      { term: 'Lock-free', alias: ['lock-free', 'lock free', 'lockfree', 'non-blocking', 'nonblocking'], def: 'After a finite number of steps of any thread, some operation completes (not necessarily that thread’s).', purpose: 'System-wide progress without locks.', how: 'CAS loops: a failed CAS means someone else succeeded.', example: 'CAS counter, Michael–Scott queue.', related: 'Wait-free', deep: '<p>A delayed or crashed thread cannot block others, but an individual thread may starve.</p>' },
      { term: 'Wait-free', alias: ['wait-free', 'wait free', 'obstruction-free', 'obstruction free', 'progress condition', 'progress conditions'], def: 'Wait-free: every operation completes in a bounded number of its own steps. Obstruction-free: it completes if it runs alone long enough.', purpose: 'Classify progress guarantees.', how: 'Wait-free usually needs helping; obstruction-free needs contention management.', example: 'Wait-free > lock-free > obstruction-free.', related: 'Lock-free', deep: '<p>Stronger conditions are harder to implement; weaker ones are simpler and often faster in practice.</p>' },
      { term: 'Combining tree', alias: ['combining tree', 'software combining', 'combining'], def: 'Threads climb a binary tree from the leaves; when two meet, one (the winner) carries the combined increment upwards and the loser waits for its result.', purpose: 'Parallel shared counter.', how: 'Winner adds the sum at the root, then distributes results back down.', example: 'p leaves → O(log p) latency.', related: 'Reduction', deep: '<p>It needs p known in advance and O(p) memory, and it is slow when contention is low.</p>' },
      { term: 'Michael–Scott queue', alias: ['michael-scott queue', 'michael–scott queue', 'ms queue', 'lock-free queue', 'helping', 'sentinel'], def: 'A lock-free linked queue with a sentinel node; enqueue CASes the last node’s next field, then the tail; any thread seeing a lagging tail advances it.', purpose: 'Unbounded concurrent FIFO.', how: 'Logical enqueue, physical enqueue, help.', example: 'Java ConcurrentLinkedQueue.', related: 'Two-lock queue', deep: '<p>Dequeue CASes head to head.next; the dequeued node becomes the new sentinel.</p>' },
      { term: 'ABA problem', alias: ['aba', 'aba problem', 'tagged pointer', 'hazard pointer', 'lost wake-up', 'lost wakeup'], def: 'A CAS succeeds because a location went from A to B and back to A, although the structure changed in between.', purpose: 'A classic lock-free bug.', how: 'Tag pointers with a counter, or use hazard pointers / garbage collection.', example: 'A node is freed and reused at the same address.', related: 'Memory reclamation', deep: '<p>In blocking queues the analogous trap is the lost wake-up: signalling one waiter when the wrong one wakes. Use signalAll.</p>' }
    ],
    G: function () {
      const M = VCS.cds, c8 = M.casCounter(8, 1, false), c32 = M.casCounter(32, 1, false), b32 = M.casCounter(32, 1, true), c4x3 = M.casCounter(4, 3, false);
      const ct = [4, 16, 32, 64].map(p => [p, M.combining(p)]), Q = M.msQueue(M.SCENARIO.ops, M.SCENARIO.schedule);
      return {
        intro: 'Contention on a CAS counter, lock vs combining tree, and a Michael–Scott queue in which T1 is paused mid-enqueue.',
        steps: [
          ['CAS counter, 8 threads × 1', `<div class="calc">attempts ${c8.attempts} = 8·9/2 · rounds ${c8.rounds} · wasted ${c8.wasted}</div>`],
          ['32 threads × 1', `<div class="calc">no backoff: ${c32.attempts} attempts (32·33/2) · with exponential backoff: ${b32.attempts} attempts over ${b32.rounds} rounds</div>`],
          ['4 threads × 3', `<div class="calc">attempts ${c4x3.attempts}, final value ${c4x3.value}</div>`],
          ['Lock vs combining tree (cs = 1, node = 2)', `<div class="calc">${ct.map(([p, r]) => `p = ${p}: lock ${r.lock}, tree ${r.tree}`).join(' · ')}</div>`],
          ['Michael–Scott queue', `<div class="calc">${Q.log.map(e => `${e.who}: ${e.what}`).join('<br>')}<br>→ queue [${Q.chain.join(' → ')}] (first is the sentinel), head ${Q.head}, tail ${Q.tail}, T3 returned ${Q.results.T3}</div>`]
        ],
        result: `<p>Thirty-two contending threads need ${c32.attempts} CAS attempts for 32 increments. In the queue, T2 finishes T1’s half-done enqueue, so no thread ever waits on a paused one.</p>`,
        interpret: 'Non-blocking code removes waiting but not contention; helping is what turns a two-step update into a lock-free one.',
        tryit: ['10 threads contend once each on a CAS counter with no backoff: attempts?', '<div class="calc">10·11/2 = <span class="hl">55</span></div>'],
        verify: { c8: c8.attempts, c32: c32.attempts, b32: b32.attempts, c4x3: [c4x3.attempts, c4x3.value], ct: ct.map(([p, r]) => [p, r.lock, r.tree]), chain: Q.chain, head: Q.head, tail: Q.tail, res: Q.results, steps: Q.log.length, oks: Q.log.map(e => e.ok) }
      };
    },
    H: {
      tables: [
        { title: 'Progress conditions', head: ['Condition', 'Guarantee', 'Built with'], rows: [['Blocking (locks)', 'None if a lock holder stalls', 'Mutex, monitor'], ['Obstruction-free', 'Completes if run in isolation', 'CAS + contention manager'], ['Lock-free', 'Some operation always completes', 'CAS retry loops, helping'], ['Wait-free', 'Every operation completes in bounded steps', 'CAS + full helping']] },
        { title: 'Concurrent queues', head: ['Queue', 'Synchronisation', 'Notes'], rows: [['One lock', 'Mutex around enq and deq', 'Simple, serial'], ['Two-lock bounded queue', 'enqLock, deqLock, atomic permits', 'enq and deq in parallel; shared counter is a hot spot'], ['Michael–Scott', 'CAS on next, tail, head', 'Lock-free, unbounded, needs safe reclamation']] },
        { title: 'Shared counters', head: ['Design', 'Latency for p increments', 'Weakness'], rows: [['Lock', 'O(p)', 'Serialises'], ['CAS loop', 'O(p) rounds, O(p²) attempts worst case', 'Retry storms'], ['Combining tree', 'O(log p)', 'Fixed p, slow at low contention'], ['Striped counters', 'O(1) add, O(p) read', 'Reads sum all stripes']] }
      ],
      choose: { options: ['Single lock', 'CAS / lock-free', 'Combining or striped counter'], questions: [['Low contention, complex invariants across several fields', [3, 1, 0], [1, 0, 0], 'Keep it simple.'], ['Hot counter updated by 64 threads, read rarely', [0, 1, 3], [0, 0, 1], 'Spread the updates.'], ['Queue between producers and consumers where a stalled thread must not block others', [0, 3, 1], [0, 1, 0], 'Michael–Scott.']] }
    },
    I: {
      adv: [['No blocking', 'A stalled thread cannot hold others up.'], ['Scales better', 'No lock convoy.'], ['Immune to deadlock', 'No locks to order.'], ['Helping', 'Others finish half-done work.']],
      dis: [['Hard to design and prove', 'Subtle interleavings.'], ['Retry storms', 'Contention without backoff.'], ['Memory reclamation', 'ABA, hazard pointers.']],
      lim: [['Needs hardware atomics', 'CAS or LL/SC.'], ['Multi-word updates', 'CAS changes one word.'], ['Lock-free ≠ starvation-free', 'One thread may keep failing.']],
      apps: [['Thread-pool work queues', ''], ['Atomic counters and statistics', ''], ['Memory allocators', ''], ['Message queues and logs', '']]
    },
    J: {
      defs: [['Compare-and-swap', `Atomically write ${kw('only if')} the location still holds the ${kw('expected')} value.`], ['Lock-free', `${kw('Some')} operation completes in a finite number of steps.`], ['Wait-free', `${kw('Every')} operation completes in a finite number of its own steps.`]],
      two: [['Why do locks hurt performance?', '<p>Serial critical sections (Amdahl) and contention on the lock variable.</p>'], ['What is helping?', '<p>Completing another thread’s unfinished step, e.g. advancing a lagging tail.</p>'], ['What is ABA?', '<p>A CAS succeeds although the value changed from A to B and back to A.</p>']],
      five: [['Implement getAndIncrement with CAS and state its progress guarantee.', '<p>Read–CAS–retry loop; lock-free, not wait-free.</p>'], ['Explain how a combining tree implements a shared counter.', '<p>Winners carry sums upward, losers wait; O(log p).</p>']],
      ten: [['Compare blocking and non-blocking concurrent data structures, and trace the Michael–Scott queue enqueue and dequeue including helping.', '<p>Full answer with the trace.</p>']],
      numerical: [['CAS attempts for 8 contending threads, no backoff?', '<div class="calc">8·9/2 = <span class="hl">36</span></div>'], ['Combining tree for p = 64 with node cost 2: latency?', '<div class="calc">2·6·2 = <span class="hl">24</span> vs lock 64</div>']],
      marks: '<ul class="mb-0"><li>Locking and its costs: 2.</li><li>CAS and progress conditions: 4.</li><li>Queue algorithm: 4.</li></ul>',
      keywords: ['contention', 'coarse-grained locking', 'fine-grained locking', 'combining tree', 'non-blocking', 'wait-free', 'lock-free', 'obstruction-free', 'compare-and-swap', 'CAS retry loop', 'backoff', 'two-lock queue', 'permits', 'Michael–Scott queue', 'sentinel', 'logical enqueue', 'physical enqueue', 'helping', 'ABA problem', 'lost wake-up', 'signalAll']
    },
    K: [
      { t: 'mcq', q: 'CAS(L, E, N) writes N when…', o: ['*L equals E at that instant', '*L equals N', 'Always', 'No other thread holds a lock'], a: 0, why: 'Compare first.', no: [null, 'No.', 'Only on match.', 'CAS uses no lock.'] },
      { t: 'num', q: 'P = 8 threads all contend once on a CAS counter with no backoff. Total CAS attempts?', a: 36, tol: 0, why: '8 + 7 + … + 1.' },
      { t: 'mcq', q: 'The CAS-based getAndIncrement loop is…', o: ['Lock-free but not wait-free', 'Wait-free', 'Blocking', 'Obstruction-free only'], a: 0, why: 'One thread can keep losing.', no: [null, 'A thread may retry forever.', 'No locks.', 'It is stronger: lock-free.'] },
      { t: 'tf', q: 'True or false: a wait-free algorithm is also lock-free.', a: true, why: 'Stronger condition.' },
      { t: 'match', q: 'Match the condition to its guarantee.', o: [['Wait-free', 'Every operation finishes in bounded own steps'], ['Lock-free', 'Some operation finishes'], ['Obstruction-free', 'Finishes when running alone'], ['Blocking', 'May wait for a stalled lock holder']], why: 'Hierarchy.' },
      { t: 'scn', q: 'In a Michael–Scott queue, an enqueuer reads tail and finds tail.next ≠ null. It should…', o: ['CAS tail forward to tail.next, then retry', 'Wait until the other thread fixes it', 'Throw an exception', 'Link its node to tail anyway'], a: 0, why: 'Helping.', no: [null, 'That would block.', 'No.', 'Would lose the other node.'] },
      { t: 'fill', q: 'A CAS that succeeds because a value changed from A to B and back to A illustrates the ____ problem.', a: ['aba'], why: 'ABA.' },
      { t: 'order', q: 'Order a Michael–Scott enqueue.', o: ['Read tail and tail.next', 'If next is null, CAS last.next to the new node', 'CAS tail to the new node', 'Return (a failed tail CAS can be ignored)'], why: 'Logical then physical.' },
      { t: 'mcq', q: 'A combining tree counter for p threads has latency…', o: ['O(log p)', 'O(p)', 'O(1)', 'O(p²)'], a: 0, why: 'Tree height.', no: [null, 'That is a lock.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: in the two-lock bounded queue, enq and deq never share any variable.', a: false, why: 'They share the atomic permits counter.' },
      { t: 'num', q: 'Combining tree for p = 32, node cost 2: 2·⌈log₂ p⌉·2 = ?', a: 20, tol: 0, why: '2·5·2.' }
    ],
    L: { scenario: 'Explain how non-blocking data structures avoid the limits of locks.', model: '<p>“Locks keep shared structures correct but make their methods <b>serial</b>, and every thread contends for the lock variable, so by Amdahl’s law speedup suffers. Fine-grained locks or a <b>combining tree</b> reduce the serial part. <b>Non-blocking</b> algorithms avoid locks with <b>compare-and-swap</b>: a counter reads the value and CASes value + 1, retrying if another thread got there first. It is <b>lock-free</b>, since a failed CAS means another thread succeeded, but not <b>wait-free</b>. Under contention, P threads cost P(P + 1)/2 attempts, so backoff helps. The <b>Michael–Scott queue</b> enqueues by CASing the last node’s next pointer and then the tail. A thread that finds the tail lagging <b>helps</b> by advancing it, so a paused thread never blocks others. Designers must also handle <b>ABA</b> and safe memory reclamation.”</p>', checklist: ['Lock costs', 'Coarse/fine/combining', 'CAS', 'Progress conditions', 'CAS counter analysis', 'MS queue with helping', 'ABA'] },
    M: {
      myths: [['Lock-free means fast.', 'Contention still costs retries.', ''], ['Lock-free means no thread ever waits forever.', 'That is wait-free.', ''], ['A failed CAS is a bug.', 'It is the normal retry signal.', ''], ['More locks are always more concurrent.', 'Overhead per lock.', ''], ['If CAS succeeds, nothing changed.', 'ABA.', '']],
      sheet: { def: 'Shared structures built with fine locks or CAS for progress without blocking.', flow: 'lock → fine/two-lock → CAS loop → helping (MS queue) → wait-free', points: ['Locks serialise.', 'CAS: compare then write.', 'Lock-free: someone progresses.', 'Wait-free: everyone does.', 'MS queue: link, swing tail, help.', 'Beware ABA.'], keywords: ['CAS', 'lock-free', 'wait-free', 'helping'], formula: 'do { t = v } while (!CAS(v, t, t + 1))' }
    }
  });
})();
