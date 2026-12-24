/* VisualCS content — monitors and condition variables: why semaphores are error-prone, the monitor as an object with one active process, entry and condition queues, wait and signal, the signalling disciplines (signal-and-exit, signal-and-wait, signal-and-continue), why waits go in a while loop, the bounded buffer, Java's synchronized / wait / notify / notifyAll, lost wake-ups and barriers (sections A–M). Simulation: js/viz/monitors-condition-variables.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /**
   * Bounded-buffer monitor simulation, one method run per tick.
   * procs: [name, 'append'|'take', arrival tick]; disc 'SC' (signal and continue) or 'SX' (signal and exit, signalled process first); guard 'if' | 'while'.
   */
  function simulate(procs, N, disc, guard) {
    const st = { count: 0, entry: [], urgent: [], cond: { notEmpty: [], notFull: [] } }, log = [], phase = {}, done = new Set();
    let error = null, t = 0;
    const snap = (who, what, kind) => log.push({ t, who, what, kind, count: st.count, entry: st.entry.slice(), urgent: st.urgent.slice(), notEmpty: st.cond.notEmpty.slice(), notFull: st.cond.notFull.slice(), done: [...done] });
    const signal = (c, who) => { const q = st.cond[c].shift(); if (q == null) return ` · signal(${c}): nobody waiting`; if (disc === 'SC') { st.entry.push(q); return ` · signal(${c}) → ${q} rejoins the entry queue`; } st.urgent.push(q); return ` · signal(${c}) → ${q} resumes next (${who} exits)`; };
    const op = Object.fromEntries(procs.map(([n, o]) => [n, o]));
    for (t = 0; t < 60; t++) {
      procs.forEach(([n, , a]) => { if (a === t) { st.entry.push(n); phase[n] = 'start'; } });
      const who = st.urgent.length ? st.urgent.shift() : st.entry.shift();
      if (who == null) { if (procs.every(([n]) => done.has(n) || phase[n] === 'waiting') && procs.every(([, , a]) => a <= t)) break; continue; }
      const isTake = op[who] === 'take', full = () => isTake ? st.count === 0 : st.count === N, c = isTake ? 'notEmpty' : 'notFull';
      if (phase[who] === 'start' || (phase[who] === 'resumed' && guard === 'while')) {
        if (full()) { st.cond[c].push(who); phase[who] = 'waiting'; snap(who, `${isTake ? 'take' : 'append'}: ${isTake ? 'count == 0' : 'count == N'} → wait(${c})`, 'wait'); continue; }
      }
      if (isTake) st.count--; else st.count++;
      let msg = isTake ? `take: count → ${st.count}` : `append: count → ${st.count}`, kind = 'ok';
      if (st.count < 0 || st.count > N) { error = error || { t, who, count: st.count }; msg += isTake ? '  ✗ took from an EMPTY buffer' : '  ✗ buffer OVERFLOW'; kind = 'error'; }
      msg += signal(isTake ? 'notFull' : 'notEmpty', who); done.add(who); phase[who] = 'done'; snap(who, msg, kind);
      Object.keys(phase).forEach(n => { if (phase[n] === 'waiting' && (st.entry.includes(n) || st.urgent.includes(n))) phase[n] = 'resumed'; });
    }
    const stuck = procs.map(([n]) => n).filter(n => !done.has(n));
    return { log, error, final: st.count, stuck };
  }
  /** The standard if-vs-while scenario: C1 waits on an empty 1-slot buffer, P1 appends while C2 is queued, later P2 appends. */
  const SCENARIO = [['C1', 'take', 0], ['P1', 'append', 1], ['C2', 'take', 1], ['P2', 'append', 4]];
  /** A reusable barrier: the k-th of n arrivals releases everyone; returns release times. */
  function barrier(arrivals) { const n = arrivals.length, last = Math.max(...arrivals); return { release: last, waits: arrivals.map(a => last - a), idle: arrivals.reduce((s, a) => s + last - a, 0), n }; }
  VCS.monitor = { simulate, SCENARIO, barrier };

  VCS.defineTopic('monitors-condition-variables', {
    tagline: 'A <b>monitor</b> bundles shared data with the only methods allowed to touch it, and lets one process in at a time. <b>Condition variables</b> let a process wait inside it until something changes. Who runs after a <b>signal</b> decides whether a waiting process must re-check its condition with <code>while</code> instead of <code>if</code>.',
    A: {
      what: '<p>Semaphores solve mutual exclusion and synchronisation, but they are low-level. Like goto statements and raw pointers, they are easy to misuse: you can forget a Down or an Up, call one too many, pick the wrong semaphore, or leave a critical section unprotected. They are also global, so checking one means reading the whole program. A <b>monitor</b> is a language module or object that encapsulates data with the operations on it. Only one process may be <b>active</b> inside it at a time, and the others queue on its <b>entry (service) queue</b>.</p><p>For event synchronisation a monitor has <b>condition variables</b>. <code>wait(C)</code> suspends the caller on C’s FIFO queue and releases the monitor. <code>signal(C)</code> wakes the process at the head of C’s queue. A <b>signalling discipline</b> decides who runs next. Under <b>signal and exit</b> or <b>signal and wait</b>, the woken process runs immediately and finds its condition still true. Under <b>signal and continue</b>, the signaller carries on and others may barge in first, so the woken process must re-check with <code>while (cond) wait()</code>. Java implements this last discipline with <code>synchronized</code> methods and a single wait set per object: <code>wait()</code>, <code>notify()</code> and <code>notifyAll()</code>.</p>',
      why: 'Every modern concurrent language provides monitors (Java, C#, Python’s threading.Condition, pthread_cond_t). The if-versus-while rule and lost wake-ups are among the most common real concurrency bugs.',
      problem: 'Structure shared data so that mutual exclusion is automatic and waiting for a condition is safe, whatever the scheduler does.',
      where: 'Bounded buffers and work queues, thread pools, connection pools, Java’s BlockingQueue, database lock managers, GUI event loops.',
      happens: 'Call a monitor method → queue on entry if busy → check the condition → wait (release the monitor) or proceed → update the data → signal → leave.',
      model: '<b>A doctor’s consulting room:</b> only one patient is inside at a time (mutual exclusion); others sit in the waiting room (entry queue). A patient sent for a blood test waits in the lab corridor (condition queue) and must come back through the waiting room. When called back, they should check again that the result is really ready (while, not if), because someone else may have been seen first.',
      outcomes: ['Explain why monitors improve on semaphores.', 'Describe entry queues, condition queues, wait and signal.', 'Compare signal-and-exit, signal-and-wait and signal-and-continue.', 'Show why waits under signal-and-continue need while.', 'Write a bounded-buffer monitor and use Java’s wait/notifyAll.']
    },
    B: {
      title: 'The consumer that took from an empty queue',
      story: 'A web crawler’s link queue holds one URL. Consumer C1 finds it empty and waits. Producer P1 adds a URL and calls notify. Under Java’s signal-and-continue rules, C1 does not run straight away: it goes back to compete for the lock. Consumer C2 was already waiting at the door, gets in first and takes the URL. When C1 finally resumes, its code says if (count == 0) wait(), and that check is already behind it, so it removes an item from an empty queue and the count becomes −1. The fix is one word: while (count == 0) wait(). Now C1 re-checks, finds the queue empty and waits again until producer P2 arrives. A month later a second bug appears: a producer uses notify() and wakes another producer instead of a consumer, and everyone ends up waiting. Switching to notifyAll() fixes the lost wake-up.',
      life: [['🩺', 'Doctor’s room', 'One patient inside.'], ['🧪', 'Lab corridor', 'Condition queue.'], ['🎫', 'Barging at the counter', 'Signal and continue.'], ['🏁', 'Race start line', 'Barrier.'], ['🍽️', 'Restaurant pass', 'Bounded buffer.']],
      tech: [['Java synchronized', 'wait / notify / notifyAll', ''], ['pthread_cond_t', 'with a mutex', ''], ['Python threading.Condition', 'with a lock', ''], ['C# Monitor', 'Wait / Pulse / PulseAll', '']],
      map: [['Consulting room', 'Monitor', ''], ['Waiting room', 'Entry queue', ''], ['Lab corridor', 'Condition queue', ''], ['Called back', 'signal', ''], ['Re-check result', 'while loop', '']],
      reality: 'Real condition variables also allow spurious wake-ups, where a thread returns from wait without any signal. That is one more reason the while loop is mandatory.'
    },
    C: {
      intro: 'One active process; waiting happens on named queues.',
      math: `<div class="formula">monitor PCM { buffer[N]; count; condition notFull, notEmpty; append(x); take() }</div>
        <div class="formula">append: while (count == N) wait(notFull); buffer[tail] = x; count++; signal(notEmpty)</div>
        <div class="formula">take: while (count == 0) wait(notEmpty); x = buffer[head]; count−−; signal(notFull)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Inside a monitor', desc: 'Processes enter one at a time; waiting processes sit on condition queues and re-enter after a signal.',
        nodes: [['q', 10, 80, 180, 60, 'Entry queue', 'waiting to enter', 'slate'], ['m', 260, 70, 220, 80, 'Monitor', 'one active process', 'blue'], ['ne', 560, 10, 210, 56, 'notEmpty queue', 'consumers waiting', 'amber'], ['nf', 560, 150, 210, 56, 'notFull queue', 'producers waiting', 'amber'], ['sc', 850, 10, 230, 56, 'Signal & continue', 'back to entry queue', 'red'], ['sx', 850, 150, 230, 56, 'Signal & exit / wait', 'runs next', 'green']],
        edges: [['q', 'm', 'enter'], ['m', 'ne', 'wait'], ['m', 'nf', 'wait'], ['ne', 'sc', 'signal'], ['nf', 'sx', 'signal'], ['sc', 'q', ''], ['sx', 'm', '']]
      },
      legend: [['blue', 'Monitor'], ['amber', 'Condition queues'], ['red', 'Must re-check']]
    },
    D: {
      intro: 'A one-slot buffer, consumer C1 waiting, producer P1 and consumer C2 arriving together, and producer P2 later. Use the slider to switch between signal-and-continue with if, signal-and-continue with while, and signal-and-exit with if, and replay the monitor tick by tick.',
      whatif: 'Under signal-and-exit, why does if become safe?',
      reality: 'Java, pthreads and Python all use signal-and-continue (Mesa semantics), so always wait in a while loop.'
    },
    E: [
      ['Why monitors', 'Semaphores are easy to misuse.', 'Structure.', 'Missed Up/Down', 'Semaphores', 'Encapsulated object', 'Structure.'],
      ['Monitor structure', 'Data + methods, one active process.', 'Free mutual exclusion.', 'Entry queue', 'Calls', 'Exclusive access', 'Conditions.'],
      ['Condition variables', 'wait releases, signal wakes one.', 'Event synchronisation.', 'notEmpty, notFull', 'Monitor', 'Queues', 'Disciplines.'],
      ['Signalling disciplines', 'Exit, wait, continue.', 'Who runs next?', 'Barging', 'signal', 'Order', 'The bug.'],
      ['if vs while', 'Re-check after waking.', 'Correctness.', 'count = −1', 'Scenario', 'Bug or safe', 'Java.'],
      ['Java & barriers', 'synchronized, wait, notifyAll; barriers.', 'Practice.', 'Lost wake-up', 'Code', 'Rules', 'Done.']
    ],
    F: [
      { term: 'Monitor', alias: ['monitor', 'monitors', 'service queue', 'entry queue'], def: 'A module or object that encapsulates shared data with its operations and allows only one process to be active inside at a time.', purpose: 'Structured, automatic mutual exclusion.', how: 'Callers queue on the entry (service) queue.', example: 'Bounded-buffer monitor PCM.', related: 'Condition variable', deep: '<p>Monitors separate mutual exclusion (automatic) from event synchronisation (condition variables), which semaphores mix together.</p>' },
      { term: 'Condition variable', alias: ['condition variable', 'condition variables', 'condition', 'wait', 'signal', 'non-empty', 'condition queue'], def: 'A queue inside a monitor with wait (suspend and release the monitor) and signal (wake the head of the queue).', purpose: 'Wait for a state change safely.', how: 'wait(C), signal(C), nonEmpty(C).', example: 'Consumers wait on notEmpty.', related: 'Signalling discipline', deep: '<p>A signal on an empty queue does nothing: it is not remembered, unlike a semaphore Up.</p>' },
      { term: 'Signal and continue', alias: ['signal and continue', 'signal-and-continue', 'mesa semantics', 'barging'], def: 'The signaller keeps running; the signalled process rejoins the entry queue with no priority.', purpose: 'Simple, efficient implementation.', how: 'Woken process must re-check its condition.', example: 'Java, pthreads, Python.', related: 'while loop', deep: '<p>Other processes can barge in and invalidate the condition before the woken process runs, so use while (cond) wait().</p>' },
      { term: 'Signal and exit', alias: ['signal and exit', 'signal-and-exit', 'signal and wait', 'signal-and-wait', 'hoare semantics', 'urgent queue'], def: 'Signal and exit: the signaller must leave immediately. Signal and wait: it hands over the monitor and waits. Either way the signalled process runs next.', purpose: 'The condition is guaranteed true on waking.', how: 'Signalled process has priority over the entry queue.', example: 'Classic Hoare monitors.', related: 'Signal and continue', deep: '<p>With these disciplines an if test is safe, because no one can change the data between signal and resumption.</p>' },
      { term: 'Bounded buffer', alias: ['bounded buffer', 'producer-consumer', 'producer consumer', 'notfull', 'notempty'], def: 'A fixed-size queue shared by producers and consumers; producers wait when full, consumers when empty.', purpose: 'Decouple rates of production and consumption.', how: 'Monitor with notFull and notEmpty conditions.', example: 'Crawler link queue.', related: 'Semaphores', deep: '<p>head, tail and count indices advance modulo N.</p>' },
      { term: 'notify vs notifyAll', alias: ['notify', 'notifyall', 'notify all', 'synchronized', 'lost wake-up', 'lost wakeup', 'spurious wakeup'], def: 'Java objects have one wait set: notify wakes one arbitrary waiter, notifyAll wakes all of them.', purpose: 'Avoid lost wake-ups.', how: 'synchronized methods; while (!cond) wait(); notifyAll().', example: 'A producer’s notify wakes another producer.', related: 'Condition variable', deep: '<p>Because producers and consumers share one wait set, notify can wake the wrong kind of thread, and the signal is lost. notifyAll is the safe default.</p>' },
      { term: 'Barrier', alias: ['barrier', 'barriers', 'cyclic barrier', 'multiplex'], def: 'A synchronisation point that no thread passes until all n threads have arrived.', purpose: 'Separate phases of a parallel computation.', how: 'Count arrivals; the last one releases everyone.', example: 'End of each simulation time step.', related: 'Fork–join', deep: '<p>The run waits for the slowest thread, so idle time = Σ(last arrival − own arrival). A multiplex is a semaphore that allows up to k threads in at once.</p>' }
    ],
    G: function () {
      const M = VCS.monitor, runs = [['SC', 'if'], ['SC', 'while'], ['SX', 'if']].map(([d, g]) => [d + '-' + g, M.simulate(M.SCENARIO, 1, d, g)]);
      const b = M.barrier([3, 7, 5, 9]);
      return {
        intro: 'Run the same four processes through a one-slot bounded-buffer monitor under three combinations.',
        steps: runs.map(([k, R]) => [k, `<div class="calc">${R.log.map(e => `t${e.t} ${e.who}: ${e.what}`).join('<br>')}<br>→ ${R.error ? `error at t${R.error.t} (${R.error.who}, count ${R.error.count})` : 'correct'}; final count ${R.final}${R.stuck.length ? `; still waiting ${R.stuck.join(', ')}` : ''}</div>`]).concat([
          ['Barrier', `<div class="calc">arrivals 3, 7, 5, 9 → all released at ${b.release}; waits ${b.waits.join(', ')}; idle ${b.idle}</div>`]]),
        result: `<p>Signal-and-continue with if takes from an empty buffer (count ${runs[0][1].error ? runs[0][1].error.count : '?'}). With while, or under signal-and-exit, every process completes correctly.</p>`,
        interpret: 'If other processes can run between the signal and the resumption, the condition may be false again, so test it in a loop.',
        tryit: ['Under signal-and-continue, a woken consumer finds count = 0. What should it do?', '<div class="calc">wait again: <span class="hl">while (count == 0) wait(notEmpty)</span></div>'],
        verify: { runs: runs.map(([k, R]) => [k, !!R.error, R.final, R.stuck, R.log.length]), b }
      };
    },
    H: {
      tables: [
        { title: 'Signalling disciplines', head: ['Discipline', 'After signal', 'Signalled process', 'Guard'], rows: [['Signal and exit', 'Signaller leaves at once', 'Runs next, with priority', 'if is safe'], ['Signal and wait', 'Signaller waits, then resumes with priority', 'Runs next', 'if is safe'], ['Signal and continue', 'Signaller finishes its method', 'Rejoins the entry queue, no priority', 'must use while']] },
        { title: 'Semaphores vs monitors', head: ['', 'Semaphore', 'Monitor'], rows: [['Level', 'Low-level primitive', 'Structured language construct'], ['Mutual exclusion', 'Programmer adds Down/Up', 'Automatic'], ['Synchronisation', 'Same primitive', 'Condition variables'], ['Signal memory', 'Up is remembered (counter)', 'signal on empty queue is lost'], ['Visibility', 'Global', 'Encapsulated']] }
      ],
      choose: { options: ['Monitor (synchronized + conditions)', 'Semaphore', 'Barrier'], questions: [['Shared queue with blocking put and take', [3, 2, 0], [1, 0, 0], 'Encapsulate data with conditions.'], ['Limit a pool to 10 simultaneous connections', [1, 3, 0], [0, 1, 0], 'Counting semaphore (multiplex).'], ['All threads finish phase k before phase k + 1', [1, 1, 3], [0, 0, 1], 'Barrier.']] }
    },
    I: {
      adv: [['Automatic mutual exclusion', 'No forgotten unlocks.'], ['Encapsulation', 'Read one module, not the whole program.'], ['Separate concerns', 'Exclusion vs synchronisation.'], ['Built into languages', 'Java, C#, Python.']],
      dis: [['Signals not remembered', 'Signal before wait is lost.'], ['Discipline-dependent', 'if vs while.'], ['Nested monitor calls', 'Can deadlock.']],
      lim: [['One process at a time', 'Serialises readers.'], ['Java has one wait set', 'notify may wake the wrong thread.'], ['Spurious wake-ups', 'Always loop.']],
      apps: [['Blocking queues', ''], ['Thread and connection pools', ''], ['Readers–writers managers', ''], ['Phase barriers in simulations', '']]
    },
    J: {
      defs: [['Monitor', `Object with ${kw('encapsulated data')} and ${kw('one active process')} at a time.`], ['Condition variable', `Queue with ${kw('wait')} (release and sleep) and ${kw('signal')} (wake one).`], ['Signal and continue', `Signaller ${kw('keeps running')}; woken process must ${kw('re-check')}.`]],
      two: [['Disadvantages of semaphores?', '<p>Easy to omit or repeat Up/Down, global, mix exclusion with synchronisation.</p>'], ['Why while instead of if?', `<p>Under ${kw('signal and continue')} the condition may be false again when the process resumes.</p>`], ['notify vs notifyAll?', '<p>One arbitrary waiter vs all waiters; notifyAll avoids lost wake-ups.</p>']],
      five: [['Write a bounded-buffer monitor with notFull and notEmpty.', '<p>append and take with while loops and signals.</p>'], ['Explain the three signalling disciplines with the A, B, C scenario.', '<p>Who runs after B signals: A, B or C.</p>']],
      ten: [['Explain monitors and condition variables, compare signalling disciplines, and show with a trace why Java code must wait in a while loop.', '<p>Full answer with the C1/P1/C2 trace.</p>']],
      numerical: [['Barrier: threads arrive at 3, 7, 5, 9. Total idle time?', '<div class="calc">6 + 2 + 4 + 0 = <span class="hl">12</span></div>'], ['One-slot buffer, SC + if trace above: count after C1 resumes?', '<div class="calc"><span class="hl">−1</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 2.</li><li>Monitor code: 4.</li><li>Disciplines and while: 4.</li></ul>',
      keywords: ['monitor', 'encapsulation', 'entry queue', 'service queue', 'condition variable', 'wait', 'signal', 'non-empty', 'signal and exit', 'signal and wait', 'signal and continue', 'barging', 'while loop', 'bounded buffer', 'synchronized', 'notify', 'notifyAll', 'lost wake-up', 'spurious wake-up', 'barrier']
    },
    K: [
      { t: 'mcq', q: 'How many processes can be active inside a monitor at once?', o: ['One', 'Two', 'Any number', 'One per condition'], a: 0, why: 'Mutual exclusion is built in.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'mcq', q: 'wait(C) does what to the monitor lock?', o: ['Releases it', 'Keeps it', 'Destroys it', 'Passes it to the entry queue head without releasing'], a: 0, why: 'Others must get in to change the state.', no: [null, 'That would deadlock.', 'No.', 'It releases.'] },
      { t: 'tf', q: 'True or false: a signal on an empty condition queue is remembered for the next wait.', a: false, why: 'Unlike a semaphore Up, it is lost.' },
      { t: 'tf', q: 'True or false: under signal-and-continue, an if guard is always safe.', a: false, why: 'Others can barge in.' },
      { t: 'match', q: 'Match discipline to behaviour.', o: [['Signal and exit', 'Signaller leaves immediately'], ['Signal and wait', 'Signaller waits, signalled runs'], ['Signal and continue', 'Signaller finishes; signalled re-queues'], ['notifyAll', 'Wake every waiter']], why: 'Disciplines.' },
      { t: 'fill', q: 'Under signal-and-continue, a process should wait with ____ (cond) wait(); rather than if.', a: ['while'], why: 'Re-check.' },
      { t: 'scn', q: 'Java producers and consumers share one object; a producer calls notify() and wakes another producer; all threads end up waiting. Fix?', o: ['Use notifyAll()', 'Use if instead of while', 'Remove synchronized', 'Call wait() twice'], a: 0, why: 'Lost wake-up.', no: [null, 'Makes it worse.', 'Breaks mutual exclusion.', 'No.'] },
      { t: 'order', q: 'Order the steps of take() in a bounded-buffer monitor.', o: ['Enter the monitor', 'while (count == 0) wait(notEmpty)', 'Remove buffer[head], advance head', 'count−−', 'signal(notFull)'], why: 'Check, act, signal.' },
      { t: 'num', q: 'Barrier with arrivals at 2, 6, 4, 8: when are all threads released?', a: 8, tol: 0, why: 'Last arrival.' },
      { t: 'mcq', q: 'Java’s implementation of monitors provides…', o: ['One unnamed wait set per object', 'Named condition queues per object', 'Signal-and-exit semantics', 'No mutual exclusion'], a: 0, why: 'wait/notify on the object.', no: [null, 'Use Lock.newCondition() for that.', 'Mesa semantics.', 'synchronized gives it.'] }
    ],
    L: { scenario: 'Explain monitors and why waiting must be done in a loop.', model: '<p>“A <b>monitor</b> encapsulates shared data with its operations and lets only <b>one process</b> be active inside; others queue on the <b>entry queue</b>. This removes the semaphore mistakes of forgetting or repeating Up and Down. For synchronisation it has <b>condition variables</b>: <b>wait</b> suspends the caller and releases the monitor, <b>signal</b> wakes the first waiter. Under <b>signal and exit</b> or <b>signal and wait</b>, the woken process runs next, so its condition still holds. Under <b>signal and continue</b>, used by Java and pthreads, the woken process rejoins the entry queue, and another process may change the data first. In my trace, C2 takes the only item before C1 resumes. With if, C1 then takes from an empty buffer; with <b>while</b>, it re-checks and waits again. In Java, use synchronized, while (!cond) wait() and <b>notifyAll</b> to avoid lost wake-ups.”</p>', checklist: ['Semaphore problems', 'Monitor definition', 'Entry and condition queues', 'wait/signal', 'Three disciplines', 'Trace with if vs while', 'Java rules'] },
    M: {
      myths: [['A woken process always finds its condition true.', 'Only under signal-and-exit/wait.', ''], ['notify is enough if you are careful.', 'One wait set: wrong thread may wake.', ''], ['Signals are counted like semaphores.', 'They are lost if nobody waits.', ''], ['Monitors cannot deadlock.', 'Nested monitor calls can.', ''], ['wait keeps the lock.', 'It releases it.', '']],
      sheet: { def: 'Encapsulated shared data with one active process and condition queues.', flow: 'enter → while (cond) wait → act → signal → exit', points: ['One process inside.', 'wait releases, signal wakes one.', 'Signal & exit/wait: if is safe.', 'Signal & continue: while.', 'Java: synchronized, wait, notifyAll.'], keywords: ['monitor', 'condition', 'signal and continue', 'notifyAll'], formula: 'while (count == 0) wait(notEmpty);' }
    }
  });
})();
