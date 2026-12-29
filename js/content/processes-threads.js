/* VisualCS content — Processes and threads: the process abstraction and PCB, the five-state model, fork/exec/wait/exit with copy-on-write, counting processes created by fork() with && and || short-circuiting, zombies and orphans, threads vs processes, user vs kernel threads and threading models, context-switch overhead, and IPC (sections A–M). Simulation: js/viz/processes-threads.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('processes-threads', {
    tagline: 'A <b>process</b> is a running program with its own address space, open files and at least one <b>thread</b> of execution. Threads inside one process share memory but each has its own stack and registers. On Unix, new processes come from <code>fork()</code>, which returns twice: the child’s PID to the parent and 0 to the child. That is why <code>fork(); fork(); fork();</code> ends with 8 processes, and why the short-circuiting <code>fork() &amp;&amp; fork() || fork();</code> makes exactly 5. A child changing a variable does not affect its parent (copy-on-write), but a thread’s change does. Each context switch costs time: with a 1 ms time slice and 0.1 ms switches, the CPU does useful work only 90.9% of the time.',
    A: {
      what: '<p>The units the OS schedules and protects:</p><ul><li><b>Process</b>: a program in execution, consisting of code, data, heap, stack, registers, open files, and credentials. The kernel tracks it in a <b>process control block</b> (PCB) holding the PID, state, saved registers, scheduling information, memory map and file table.</li><li><b>Five-state model</b>: new → ready → running → waiting (blocked on I/O or an event) → ready … → terminated. A running process can also be preempted back to ready.</li><li><b>Unix process API</b>: <code>fork()</code> duplicates the caller using copy-on-write pages. <code>exec()</code> replaces the program image. <code>wait()</code> collects a child’s exit status, and <code>exit()</code> ends the process. A child that has exited but not been waited for is a <b>zombie</b>. A child whose parent exits first is an <b>orphan</b> and is re-parented to init (PID 1) or a subreaper.</li><li><b>Threads</b>: share the address space, heap, globals and file descriptors, but each has its own stack, registers, program counter and thread-local storage. Creation and switching are cheaper than for processes, but a bug in one thread can corrupt all of them.</li><li><b>Threading models</b>: many-to-one (user-level threads on one kernel thread), one-to-one (Linux NPTL, Windows), and many-to-many (Go goroutines, Java virtual threads mounted on carrier threads).</li><li><b>Context switch</b>: save registers to the PCB or thread control block, switch the address space (for processes; this may flush or tag TLB entries), restore the next context. It is pure overhead.</li><li><b>IPC</b>: pipes, message queues, shared memory, sockets, signals.</li></ul>',
      why: 'Every server, shell and browser is built from processes and threads. Their isolation and sharing rules explain crashes, leaks, race conditions, zombie processes and why Chrome puts tabs in separate processes.',
      problem: 'Run many programs and many activities within a program concurrently, safely isolated where needed and cheaply shared where useful.',
      where: 'Linux, macOS, Windows and Android kernels; shells (fork + exec); web servers (pre-fork workers or thread pools); browsers (process per site); runtimes such as the JVM, Go and Node.js worker threads.',
      happens: 'shell: fork() → child exec("ls") → parent wait() → child exit(0) → parent collects status → prompt again.',
      model: '<b>A workshop and its workers.</b> A process is a workshop with its own tools and materials behind locked doors. Threads are workers inside one workshop: they share everything on the benches, so they collaborate quickly but can trip each other up. fork() builds an identical workshop next door, with lazily photocopied materials (copy-on-write).',
      outcomes: ['Describe the PCB and the five-state model.', 'Count processes created by fork() patterns.', 'Explain fork, exec, wait and exit.', 'Identify zombies and orphans.', 'Contrast processes and threads.', 'Compute context-switch overhead.']
    },
    B: {
      title: 'Thousands of zombies',
      story: 'A job runner forked a child for every task but never called <code>wait()</code>. Each finished child stayed in the process table as a zombie, using no memory but holding a PID. After a few days the system hit its PID limit and could not start new processes, including the shell an engineer needed in order to log in. The fix was a SIGCHLD handler that reaped children with <code>waitpid(-1, …, WNOHANG)</code> in a loop. A later rewrite used a thread pool, since tasks shared caches and didn’t need separate address spaces.',
      life: [['🏭', 'A workshop with locked doors', 'Process isolation.'], ['👷', 'Workers sharing one bench', 'Threads.'], ['📠', 'A twin workshop with photocopies made on demand', 'fork + copy-on-write.'], ['📋', 'Collecting a leaver’s final report', 'wait().'], ['👻', 'A desk kept for an uncollected report', 'Zombie.']],
      tech: [['Linux clone()', 'Processes and threads', ''], ['POSIX threads', 'pthread_create', ''], ['Go goroutines', 'M:N scheduling', ''], ['Java virtual threads', 'Since JDK 21', ''], ['ps, top, /proc', 'Inspect processes', '']],
      map: [['Workshop', 'Process', ''], ['Worker', 'Thread', ''], ['Shared bench', 'Heap and globals', ''], ['Own notebook', 'Stack', ''], ['Twin workshop', 'fork()', '']],
      reality: 'On Linux, both processes and threads are tasks created by clone(). The flags decide what is shared (memory, files, signal handlers).'
    },
    C: {
      intro: 'A process holds one or more threads; the PCB tracks what the kernel must save and restore.',
      math: `<div class="formula">n sequential fork() calls → 2<sup>n</sup> processes · fork() &amp;&amp; fork() || fork() → 5</div>
        <div class="formula">useful CPU fraction = q / (q + s) for time slice q and switch cost s</div>
        <div class="formula">fork() returns child PID (&gt; 0) to the parent, 0 to the child, −1 on failure</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Five-state process model', desc: 'Transitions driven by the scheduler, I/O and exit.',
        nodes: [['n', 20, 95, 130, 56, 'new', 'created', 'gray'], ['r', 220, 95, 150, 56, 'ready', 'run queue', 'blue'], ['u', 470, 95, 150, 56, 'running', 'on a CPU', 'green'], ['w', 470, 190, 150, 44, 'waiting', 'I/O, events', 'amber'], ['t', 720, 95, 150, 56, 'terminated', 'zombie until reaped', 'red']],
        edges: [['n', 'r', 'admit'], ['r', 'u', 'dispatch'], ['u', 'r', 'preempt'], ['u', 'w', 'wait'], ['w', 'r', 'done'], ['u', 't', 'exit']]
      },
      legend: [['green', 'On CPU'], ['amber', 'Blocked']]
    },
    D: {
      intro: 'Step through one process’s state transitions, then count the processes that fork() programs create (with && and || short-circuiting), compare a forked child’s copy of a variable with a thread’s shared one, measure context-switch overhead, and follow zombie and orphan lifecycles. The slider sets the context-switch cost.',
      whatif: 'Set the switch cost to 1 ms. What fraction of a 1 ms time slice is useful work?',
      reality: 'Real switch costs vary from about a microsecond to tens of microseconds, plus indirect costs from cold caches and TLB misses.'
    },
    E: [
      ['State model', 'new, ready, running, waiting, terminated.', 'Track a process.', 'ready → running → waiting (I/O) → ready → running → ready (preempted) → running → terminated', 'Events', 'States', 'Creation.'],
      ['fork() counting', 'Each fork doubles the callers.', 'Exam classic.', 'fork(); fork(); fork(); → 8 · fork() && fork() || fork(); → 5 · with a fork() before and after → 20', 'Program', 'Count', 'Memory.'],
      ['Copy-on-write', 'Child gets a private copy.', 'Isolation.', 'x = 5; fork(); child x += 1 → child sees 6, parent still 5', 'Variable', 'Values', 'Threads.'],
      ['Threads share memory', 'One address space.', 'Cheap sharing.', 'x = 5; thread does x += 1 → main thread sees 6', 'Variable', 'Values', 'Switching.'],
      ['Context switch', 'Overhead per switch.', 'Choose time slices.', 'q = 10 ms, s = 0.1 ms → 99.01% useful · q = 1 ms → 90.91%', 'q, s', 'Efficiency', 'Lifecycle.'],
      ['Zombies and orphans', 'Exit before or after the parent.', 'Reap children.', 'child exits at 10, parent waits at 40 → zombie for 30 · parent exits first → child adopted by init', 'Timeline', 'States', 'Use.']
    ],
    F: [
      { term: 'Process', alias: ['process', 'processes', 'program in execution', 'address space', 'pid', 'process id'], def: 'A program in execution with its own address space and resources.', purpose: 'Isolation and protection between programs.', how: 'The kernel creates it, gives it a PID and a PCB, and schedules its threads.', example: 'Each browser site in its own process.', related: 'Process control block', deep: '<p>The address space typically holds text (code), data, heap and stack; the kernel part is shared but protected.</p>' },
      { term: 'Process control block', alias: ['process control block', 'pcb', 'task_struct', 'process table', 'thread control block', 'tcb'], def: 'The kernel data structure describing a process.', purpose: 'Save and restore state, schedule and account.', how: 'Holds PID, state, registers, priority, memory map, open files, parent.', example: 'Linux task_struct.', related: 'Context switch', deep: '<p>Each thread has its own saved registers and stack pointer, usually in a per-thread structure.</p>' },
      { term: 'fork and exec', alias: ['fork', 'fork()', 'exec', 'execve', 'wait', 'waitpid', 'exit', 'copy-on-write', 'cow', 'posix_spawn', 'vfork'], def: 'Unix calls to duplicate a process, replace its program, wait for children and terminate.', purpose: 'Build process trees such as a shell running commands.', how: 'fork returns twice; the child usually calls exec; the parent waits.', example: 'fork() && fork() || fork() creates 5 processes.', related: 'Zombie and orphan', deep: '<p>Copy-on-write shares pages read-only after fork and copies a page only when either side writes it.</p>' },
      { term: 'Zombie and orphan', alias: ['zombie', 'zombie process', 'orphan', 'orphan process', 'defunct', 'reaping', 'sigchld', 'init', 'subreaper'], def: 'A zombie has exited but not been waited for; an orphan’s parent has exited.', purpose: 'Keep exit status until collected; never leave children parentless.', how: 'Parent calls wait(); orphans are adopted by init or a subreaper, which reaps them.', example: 'A child exiting at 10 and reaped at 40 is a zombie for 30.', related: 'fork and exec', deep: '<p>Zombies hold a PID and a process-table entry, so leaks eventually exhaust PIDs.</p>' },
      { term: 'Thread', alias: ['thread', 'threads', 'multithreading', 'pthread', 'kernel thread', 'user thread', 'green thread', 'thread-local storage'], def: 'A unit of execution within a process with its own stack and registers.', purpose: 'Concurrency with shared memory.', how: 'Threads share heap, globals and files; each has a stack, PC and registers.', example: 'A worker thread increments a shared counter.', related: 'Threading models', deep: '<p>Shared memory needs synchronisation; see process synchronisation for locks and semaphores.</p>' },
      { term: 'Threading models', alias: ['many-to-one', 'one-to-one', 'many-to-many', 'm:n', 'goroutine', 'virtual threads', 'nptl'], def: 'How user-level threads map onto kernel threads.', purpose: 'Trade creation cost, blocking behaviour and parallelism.', how: 'Many-to-one blocks all on one syscall; one-to-one is simple and parallel; M:N multiplexes many cheap threads.', example: 'Linux NPTL is one-to-one; Go is M:N.', related: 'Thread', deep: '<p>M:N runtimes handle blocking calls by parking the user thread and freeing the carrier kernel thread.</p>' },
      { term: 'Context switch', alias: ['context switch', 'context switching', 'switch overhead', 'mode switch', 'dispatch latency', 'tlb flush'], def: 'Saving one thread’s CPU state and restoring another’s.', purpose: 'Share CPUs among threads.', how: 'Save registers, switch stacks and (for processes) page tables, restore registers.', example: 'q = 1 ms, s = 0.1 ms → 90.9% useful.', related: 'Process control block', deep: '<p>A mode switch (user → kernel for a syscall) is cheaper than a full context switch.</p>' }
    ],
    G: function () {
      const O = VCS.osk, p = ['fork(); fork(); fork();', 'fork() && fork() || fork();', 'fork(); fork() && fork() || fork(); fork();'].map(s => [s, O.runForks(s)]), u1 = O.utilisation(10, 0.1), u2 = O.utilisation(1, 0.1);
      return {
        intro: 'fork() returns a positive PID in the parent (true) and 0 in the child (false). && skips its right side when the left is false; || skips its right side when the left is true.',
        steps: [
          ['Three sequential forks', `<div class="calc">${p[0][1].perStmt.join(' → ')} processes → <span class="hl">${p[0][1].total}</span></div>`],
          ['fork() && fork() || fork()', '<div class="calc">first fork: parent (true) runs the second fork; child (false) skips it and runs the third. Second fork: its parent is true → skips ||; its child is false → runs the third. Total: the original + children A, B, C, D = <span class="hl">5</span></div>'],
          ['With a fork() before and after', `<div class="calc">2 × 5 = 10, then × 2 = <span class="hl">${p[2][1].total}</span></div>`],
          ['Copy-on-write vs threads', '<div class="calc">x = 5 · child x += 1 → parent 5, child 6 · thread x += 1 → both see <span class="hl">6</span></div>'],
          ['Context-switch overhead', `<div class="calc">10/(10 + 0.1) = ${(u1 * 100).toFixed(2)}% · 1/(1 + 0.1) = <span class="hl">${(u2 * 100).toFixed(2)}%</span></div>`],
          ['Zombie duration', '<div class="calc">exit at 10, wait at 40 → zombie for <span class="hl">30</span></div>']
        ],
        result: `<p>Sequential forks double the count each time (${p[0][1].total}); short-circuit logic makes ${p[1][1].total}, and ${p[2][1].total} with extra forks around it. Shorter time slices waste more CPU on switching (${(u2 * 100).toFixed(1)}% useful at 1 ms).</p>`,
        interpret: 'Use processes for isolation and threads for cheap sharing, always reap child processes, and keep time slices long compared with the switch cost.',
        tryit: ['How many processes does fork() || fork(); create?', '<div class="calc">parent true → skips; child false → forks again → <span class="hl">3</span></div>'],
        verify: { counts: p.map(x => x[1].total), per: p.map(x => x[1].perStmt), util: [+u1.toFixed(6), +u2.toFixed(6)], extra: ['fork() || fork();', 'fork() && fork();'].map(s => O.runForks(s).total) }
      };
    },
    H: {
      tables: [
        { title: 'Process vs thread', head: ['Aspect', 'Process', 'Thread'], rows: [['Address space', 'Own', 'Shared with the process'], ['Creation cost', 'Higher (page tables, files)', 'Lower'], ['Communication', 'IPC: pipes, sockets, shared memory', 'Shared variables + locks'], ['Fault isolation', 'Crash stays inside', 'Crash kills the whole process'], ['Switch cost', 'Higher (address space)', 'Lower (same address space)']] },
        { title: 'Threading models', head: ['Model', 'Parallel on multicore?', 'Blocking syscall', 'Examples'], rows: [['Many-to-one', 'No', 'Blocks all threads', 'Early green threads'], ['One-to-one', 'Yes', 'Blocks only that thread', 'Linux NPTL, Windows'], ['Many-to-many', 'Yes', 'Runtime reschedules', 'Go, Java virtual threads, Erlang']] }
      ],
      choose: { options: ['Separate processes', 'Kernel threads', 'M:N lightweight threads', 'Async event loop'], questions: [['Must a crash in one task not affect others?', [3, 0, 0, 0], [0, 1, 1, 1], 'Isolation.'], ['Is the work CPU-bound and shares lots of data?', [0, 3, 1, 0], [1, 0, 1, 1], 'Threads.'], ['Are there 100 000 mostly waiting tasks?', [0, 0, 3, 2], [1, 1, 0, 0], 'Cheap threads.'], ['Is it single-threaded I/O code (JavaScript)?', [0, 0, 1, 3], [1, 1, 0, 0], 'Event loop.']] }
    },
    I: {
      adv: [['Isolation', 'Processes protect each other.'], ['Cheap sharing', 'Threads share memory.'], ['Parallelism', 'Threads use multiple cores.'], ['Copy-on-write', 'fork is fast.']],
      dis: [['Races', 'Shared memory needs locks.'], ['Overhead', 'Creation and switching.'], ['Resource leaks', 'Zombies, unjoined threads.']],
      lim: [['PID and thread limits', 'Finite tables.'], ['fork in threaded programs', 'Only the calling thread is copied.'], ['Context-switch cost', 'Limits fine-grained slicing.']],
      apps: [['Shells', ''], ['Web servers', ''], ['Browsers', ''], ['Parallel computation', '']]
    },
    J: {
      defs: [['Process', `A program in ${kw('execution')} with its own address space.`], ['Thread', `A unit of execution ${kw('sharing')} its process’s memory.`], ['Zombie', `A ${kw('terminated')} process not yet waited for.`]],
      two: [['What does fork() return?', '<p>The child’s PID to the parent, 0 to the child, and −1 if it fails.</p>'], ['Why is fork() cheap despite copying the process?', '<p>Copy-on-write shares pages until one side writes.</p>'], ['What do threads of a process not share?', '<p>Stacks, registers, program counters and thread-local storage.</p>']],
      five: [['Count the processes created by fork() && fork() || fork(); and explain.', '<p>The first fork gives a parent (true) and child A (false). The parent evaluates the second fork, giving the parent (true, skips ||) and child B (false, runs the third fork, creating C). Child A skips the second fork because && short-circuits, then runs the third fork, creating D. That is the original process plus A, B, C and D: 5.</p>'], ['Compare processes and threads with an example.', '<p>A forked child gets a copy-on-write copy of memory, so its x += 1 leaves the parent’s x at 5. A thread shares memory, so its x += 1 is seen by all threads (6), which is fast but needs synchronisation.</p>']],
      ten: [['Explain the process abstraction, process states, the Unix process API, threads and threading models, and context switching, with worked fork() examples.', '']],
      numerical: [['for (i = 0; i < 4; i++) fork(); How many processes in total?', '<div class="calc">2⁴ = <span class="hl">16</span></div>'], ['q = 4 ms, switch 0.2 ms: useful fraction?', '<div class="calc">4 / 4.2 = <span class="hl">95.2%</span></div>'], ['How many times is “hi” printed by fork(); fork(); printf("hi");?', '<div class="calc"><span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 2.</li><li>State model: 2.</li><li>fork counting: 2.</li><li>Threads vs processes: 2.</li><li>Switch cost or lifecycle: 2.</li></ul>',
      keywords: ['process', 'PCB', 'ready', 'running', 'waiting', 'fork', 'exec', 'wait', 'zombie', 'orphan', 'thread', 'copy-on-write', 'context switch']
    },
    K: [
      { t: 'mcq', q: 'What does fork() return in the child process?', o: ['0', 'The child’s PID', 'The parent’s PID', '−1'], a: 0, why: 'Child gets 0.', no: [null, 'That is the parent’s return value.', 'Use getppid() for that.', 'Only on failure, in the parent.'] },
      { t: 'tf', q: 'True or false: threads of the same process share the heap but have separate stacks.', a: true, why: 'Shared address space, private stacks.' },
      { t: 'fill', q: 'A child that has exited but whose parent has not called wait() is a ____ process.', a: ['zombie', 'defunct'], why: 'Zombie.' },
      { t: 'num', q: 'How many processes exist after fork(); fork(); fork(); (including the original)?', a: 8, tol: 0, why: '2³.' },
      { t: 'order', q: 'Order a typical shell command run.', o: ['fork()', 'child calls exec()', 'child runs and exit()s', 'parent wait() returns the status'], why: 'Shell pattern.' },
      { t: 'match', q: 'Match the transition to its cause.', o: [['ready → running', 'Scheduler dispatch'], ['running → waiting', 'I/O request'], ['waiting → ready', 'I/O completes'], ['running → ready', 'Time slice expires']], why: 'State model.' },
      { t: 'mcq', q: 'How many processes does fork() && fork() || fork(); create in total?', o: ['5', '4', '6', '8'], a: 0, why: 'Short-circuiting.', no: [null, 'Misses the second child’s third fork.', 'Counts a fork that is skipped.', 'Ignores short-circuiting.'] },
      { t: 'scn', q: 'A server forks per request and the process table fills with <defunct> entries. Fix?', o: ['Reap children with waitpid in a SIGCHLD handler', 'Increase RAM', 'Use exec instead of fork', 'Lower priorities'], a: 0, why: 'Zombies need reaping.', no: [null, 'Zombies use almost no memory.', 'Still need a parent wait.', 'Unrelated.'] },
      { t: 'tf', q: 'True or false: after fork(), a child’s write to a global variable changes the parent’s copy.', a: false, why: 'Copy-on-write gives separate copies.' },
      { t: 'mcq', q: 'Time slice 1 ms, switch cost 0.1 ms. Useful CPU fraction?', o: ['≈ 90.9%', '99%', '90%', '50%'], a: 0, why: '1/1.1.', no: [null, 'That is for a 10 ms slice.', '0.9 ignores the denominator.', 'Far too low.'] }
    ],
    L: { scenario: 'Explain processes vs threads and how Unix creates processes.', model: '<p>“A process is a program in execution with its own address space, and the kernel tracks it in a PCB. It moves between ready, running and waiting until it terminates. On Unix, fork() duplicates the process using copy-on-write and returns the child’s PID to the parent and 0 to the child. The child usually calls exec, and the parent calls wait to collect the exit status. Without the wait the child stays a zombie, and if the parent exits first the orphan is adopted by init. Because fork returns twice, three sequential forks give 8 processes, and fork() &amp;&amp; fork() || fork() gives 5 because of short-circuiting. Threads share the process’s memory but each has its own stack. A thread’s x += 1 is visible to every thread, while a forked child’s is not. Every switch costs time: with a 1 ms slice and 0.1 ms switches only 90.9% of CPU time is useful.”</p>', checklist: ['PCB and states', 'fork return values', 'Counting forks', 'wait, zombies, orphans', 'Thread sharing', 'Switch overhead'] },
    M: {
      myths: [['fork() copies all memory immediately.', 'Copy-on-write copies only written pages.', ''], ['Threads are always faster than processes.', 'Only for sharing; isolation costs less risk.', ''], ['Zombies use lots of memory.', 'They hold a PID and table entry.', ''], ['fork() copies all threads.', 'Only the calling thread.', ''], ['More threads always means more speed.', 'Beyond the core count, switching costs grow.', '']],
      sheet: { def: 'Process = isolated running program; thread = shared-memory execution unit inside it.', flow: 'new → ready ⇄ running → waiting → ready … → terminated (zombie until wait)', points: ['fork: PID to parent, 0 to child.', 'n forks → 2ⁿ processes.', '&& / || short-circuit forks.', 'Copy-on-write isolates memory.', 'Threads share heap, not stacks.', 'Useful = q/(q+s).'], keywords: ['PCB', 'fork', 'exec', 'zombie', 'thread'] }
    }
  });
})();
