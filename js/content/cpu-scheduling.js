/* VisualCS content — CPU Scheduling (sections A–M). Simulation: js/viz/cpu-scheduling.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Scheduler simulator: FCFS, SJF, SRTF, priority (non-/preemptive), round robin — unit-time, exact tie rules ---- */
  const ALGS = {
    FCFS: { name: 'FCFS', long: 'First-Come, First-Served', pre: false },
    SJF: { name: 'SJF', long: 'Shortest Job First (non-preemptive)', pre: false },
    SRTF: { name: 'SRTF', long: 'Shortest Remaining Time First', pre: true },
    PRI: { name: 'Priority', long: 'Priority (non-preemptive, lower number = higher)', pre: false },
    PRIP: { name: 'Priority-P', long: 'Priority (preemptive)', pre: true },
    RR: { name: 'RR', long: 'Round Robin', pre: true }
  };
  function parse(text) {
    const out = [], errs = [];
    String(text).split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')).forEach(l => {
      const m = l.split(/[\s,]+/);
      const [id, at, bt, pr] = [m[0], +m[1], +m[2], m[3] == null ? 0 : +m[3]];
      if (m.length < 3 || !/^\w+$/.test(id) || [at, bt, pr].some(v => !Number.isInteger(v)) || at < 0 || bt < 1 || bt > 40) errs.push(`“${l}” — use: name arrival burst [priority] (whole numbers, burst 1–40)`);
      else if (out.some(p => p.id === id)) errs.push(`duplicate name ${id}`);
      else out.push({ id, at, bt, pr });
    });
    return { procs: out, errs };
  }
  function schedule(procs, alg, q) {
    q = q || 2;
    const P = procs.map((p, k) => Object.assign({ k, rem: p.bt, start: null, ct: null }, p));
    const ready = [], segs = [], decisions = [];
    let t = 0, cur = null, used = 0, left = P.length, guard = 0;
    const key = p => (alg === 'SJF' ? [p.bt, p.at, p.k] : alg === 'SRTF' ? [p.rem, p.at, p.k] : alg === 'PRI' || alg === 'PRIP' ? [p.pr, p.at, p.k] : [p.at, p.k]);
    const better = (a, b) => { const x = key(a), y = key(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; };
    const arrive = () => P.filter(p => p.at === t).forEach(p => ready.push(p));
    arrive();
    while (left && guard++ < 5000) {
      let reason = null;
      if (cur && alg === 'RR' && used === q && ready.length) { ready.push(cur); reason = `${cur.id} used its quantum (${q}) and goes to the back of the queue`; cur = null; }
      if (cur && ALGS[alg].pre && alg !== 'RR') {
        const best = ready.reduce((b, p) => (!b || better(p, b) ? p : b), null);
        if (best && better(best, cur)) { ready.push(cur); reason = alg === 'SRTF' ? `${best.id} needs ${best.rem} < ${cur.id}’s remaining ${cur.rem}: preempt` : `${best.id} has higher priority (${best.pr}) than ${cur.id} (${cur.pr}): preempt`; cur = null; }
      }
      if (!cur && ready.length) {
        const pick = alg === 'RR' || alg === 'FCFS' ? ready[0] : ready.reduce((b, p) => (!b || better(p, b) ? p : b), null);
        const snapshot = ready.map(p => ({ id: p.id, rem: p.rem, pr: p.pr, bt: p.bt }));
        ready.splice(ready.indexOf(pick), 1);
        const why = alg === 'FCFS' ? 'earliest arrival' : alg === 'RR' ? 'head of the FIFO queue' : alg === 'SJF' ? `shortest burst (${pick.bt})` : alg === 'SRTF' ? `shortest remaining time (${pick.rem})` : `highest priority (${pick.pr})`;
        decisions.push({ t, pick: pick.id, queue: snapshot, why, reason });
        cur = pick; used = 0;
        if (cur.start === null) cur.start = t;
      }
      const last = segs[segs.length - 1], id = cur ? cur.id : null;
      if (last && last.p === id) last.end = t + 1; else segs.push({ p: id, start: t, end: t + 1 });
      if (cur) { cur.rem--; used++; }
      t++;
      if (cur && !cur.rem) { cur.ct = t; left--; cur = null; }
      arrive();
    }
    const rows = P.map(p => ({ id: p.id, at: p.at, bt: p.bt, pr: p.pr, ct: p.ct, tat: p.ct - p.at, wt: p.ct - p.at - p.bt, rt: p.start - p.at }));
    const avg = f => rows.reduce((s, r) => s + r[f], 0) / rows.length;
    let switches = 0; segs.forEach((s, i) => { if (i && s.p && segs.slice(0, i).reverse().find(x => x.p) && segs.slice(0, i).reverse().find(x => x.p).p !== s.p) switches++; });
    return { segs, rows, decisions, avg: { wt: avg('wt'), tat: avg('tat'), rt: avg('rt') }, end: t, switches, alg, q };
  }
  const presets = {
    classic: { name: 'Four jobs, staggered', text: 'P1 0 8 3\nP2 1 4 1\nP3 2 9 4\nP4 3 5 2', note: 'Jobs arrive one time unit apart with mixed lengths.' },
    prio: { name: 'Five jobs with priorities', text: 'P1 0 10 3\nP2 0 1 1\nP3 0 2 4\nP4 0 1 5\nP5 0 5 2', note: 'All arrive at 0; lower priority number = more important.' },
    convoy: { name: 'Convoy effect', text: 'P1 0 24 1\nP2 0 3 2\nP3 0 3 3', note: 'One long CPU-bound job arrives just before two short ones.' }
  };
  VCS.sched = { ALGS, parse, schedule, presets };

  VCS.defineTopic('cpu-scheduling', {
    tagline: 'One CPU, many ready processes: the <b>scheduler</b> decides who runs next and for how long. The choice of policy can make average waiting time several times better — or let a job starve.',
    A: {
      what: 'CPU scheduling selects which ready process the CPU executes next. Non-preemptive policies (FCFS, SJF, non-preemptive priority) let a process run until it finishes its burst or blocks; preemptive policies (SRTF, preemptive priority, Round Robin) can interrupt it when a better candidate arrives or a time quantum expires. Policies are compared with turnaround, waiting and response times, throughput and fairness.',
      why: 'Processes alternate CPU bursts and I/O waits. While one waits, another can run — multiprogramming. The order matters: putting a 24 ms job in front of two 3 ms jobs triples the average wait (convoy effect), and interactive users need short response times, not just good averages.',
      problem: 'Choosing the next process so that the CPU stays busy, average waiting is low, interactive jobs respond quickly and nobody waits forever.',
      where: 'Every OS kernel (Linux CFS/EEVDF, Windows multilevel feedback queues), hypervisors, database thread pools, Kubernetes pod scheduling, real-time controllers.',
      happens: 'A process becomes ready (arrival or I/O completion) → joins the ready queue → on a scheduling event (process exits, blocks, arrives, timer interrupt) the scheduler picks one by policy → the dispatcher context-switches to it → it runs until it finishes, blocks or is preempted.',
      model: '<b>A single checkout till:</b> FCFS is a normal queue; SJF lets people with one item go first; Round Robin serves each customer for two minutes then sends them to the back.',
      outcomes: ['Draw Gantt charts for FCFS, SJF, SRTF, priority and Round Robin.', 'Compute completion, turnaround, waiting and response times and their averages.', 'Explain the convoy effect, starvation and aging.', 'Choose a time quantum and explain its trade-off.', 'Compare preemptive and non-preemptive policies.']
    },
    B: {
      title: 'The photocopier in the department office',
      story: 'Five people need the one photocopier. The office manager printing 300 pages arrived first; behind them, four students each need one page. First-come-first-served makes the students wait half an hour for a one-page copy. Letting the shortest job go first gets everyone out sooner on average, but if short jobs keep arriving the office manager may never get a turn. Taking turns — ten pages each, then back of the line — is fair and keeps everyone moving, at the cost of swapping originals between turns.',
      life: [['🧍‍♂️', 'People in line', 'Ready queue.'], ['📄', 'Pages to copy', 'CPU burst.'], ['🔁', 'Ten pages, then back of the line', 'Round Robin quantum.'], ['🗂️', 'Swapping originals', 'Context switch.'], ['⏳', 'Someone never gets a turn', 'Starvation.']],
      tech: [['Arrival time', 'When it becomes ready', 'AT.'], ['Burst time', 'CPU time needed', 'BT.'], ['Completion time', 'When it finishes', 'CT.'], ['Turnaround', 'CT − AT', 'Total time in system.'], ['Waiting', 'TAT − BT', 'Time in ready queue.']],
      map: [['Big job in front of small ones', 'Convoy effect', 'FCFS weakness.'], ['Shortest first', 'SJF / SRTF', 'Optimal average waiting.'], ['Taking turns', 'Round Robin', 'Good response time.']],
      reality: 'Real schedulers cannot know burst times in advance; they predict them from history (exponential averaging) or use multilevel feedback queues that demote CPU-hungry processes.'
    },
    C: {
      intro: 'Where the scheduler sits in a process’s life cycle.',
      math: `<div class="formula">TAT = CT − AT &nbsp;&nbsp; WT = TAT − BT &nbsp;&nbsp; RT = first run − AT</div>
        <div class="formula" style="font-size:1rem">SJF burst prediction: τ<sub>n+1</sub> = α·t<sub>n</sub> + (1 − α)·τ<sub>n</sub> &nbsp;&nbsp; RR: no process waits more than (n − 1)·q before its next turn</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Process states and the scheduler', desc: 'A new process is admitted to the ready queue. The scheduler dispatches one ready process to running. A running process may exit, block for I/O into the waiting state, or be preempted back to ready by a timer interrupt or a higher-priority arrival. When I/O completes the process returns to ready.',
        nodes: [['new', 20, 90, 130, 60, 'New', 'created', 'slate'], ['ready', 220, 90, 170, 60, 'Ready queue', 'waiting for CPU', 'blue'], ['run', 480, 90, 170, 60, 'Running', 'on the CPU', 'green'], ['exit', 760, 90, 130, 60, 'Terminated', 'CT recorded', 'slate'], ['wait', 480, 190, 170, 46, 'Waiting', 'I/O, event', 'amber'], ['sch', 330, 10, 210, 50, 'Scheduler + dispatcher', 'policy picks next', 'purple']],
        edges: [['new', 'ready', 'admit'], ['ready', 'run', 'dispatch'], ['run', 'exit', 'exit'], ['run', 'wait', 'I/O'], ['wait', 'ready', 'done', { via: [[305, 213]] }], ['run', 'ready', 'preempt', { via: [[565, 75], [305, 75]] }], ['sch', 'run', '']]
      },
      legend: [['green', 'Only one process per CPU runs'], ['purple', 'Invoked on every scheduling event']]
    },
    D: {
      intro: 'Pick a workload and an algorithm, then step through each scheduling decision: the ready queue at that instant, the policy’s choice and why, and the Gantt chart so far. The last step shows per-process metrics and compares the average waiting time of every algorithm on the same workload. Edit the processes as <code>name arrival burst priority</code>.',
      whatif: 'Load “Convoy effect”: FCFS makes the two 3-unit jobs wait behind the 24-unit job, while RR with q = 4 lets them finish early. Now drag the quantum to 30: RR degenerates into FCFS. Drag it to 1: response time is best, but count the context switches.',
      reality: 'Context switches are free here; on real hardware each costs microseconds plus cache and TLB pollution, which is why quanta are typically 1–100 ms rather than tiny.'
    },
    E: [
      ['Arrival', 'A process is admitted or returns from I/O and joins the ready queue.', 'Only ready processes can be scheduled.', 'OS', 'New process / I/O done', 'Ready queue entry', 'Scheduling event.'],
      ['Select', 'Apply the policy: earliest arrival, shortest (remaining) burst, best priority or queue head.', 'This choice determines every metric.', 'Short-term scheduler', 'Ready queue', 'Chosen process', 'Dispatch.'],
      ['Dispatch', 'Save the old context, load the new one, switch to user mode, jump.', 'Gives the CPU to the chosen process.', 'Dispatcher', 'PCB', 'Running process', 'Execute.'],
      ['Run or preempt', 'Run until the burst ends, it blocks, the quantum expires (RR) or a better process arrives (SRTF / preemptive priority).', 'Preemption bounds response time.', 'Timer interrupt', 'Running process', 'Continue / back to ready', 'Next event.'],
      ['Complete', 'Record completion time; the process leaves the system.', 'Needed for turnaround.', 'OS', 'Finished burst', 'CT', 'Pick the next.'],
      ['Evaluate', 'TAT = CT − AT, WT = TAT − BT, RT = first run − AT; average over processes.', 'Compare policies objectively.', 'Analyst', 'Gantt chart', 'Averages', 'Tune the policy.']
    ],
    F: [
      { term: 'FCFS', alias: ['first come first served', 'fifo scheduling', 'convoy effect'], def: 'Run processes in arrival order, non-preemptively.', purpose: 'Simplest, fair in arrival order.', how: 'FIFO ready queue.', example: 'P1 24, P2 3, P3 3 → average WT 17.', related: 'Convoy effect', deep: '<p>Convoy effect: short jobs pile up behind a long one, leaving I/O devices idle too.</p>' },
      { term: 'SJF', alias: ['shortest job first', 'spn'], def: 'Run the ready process with the shortest next CPU burst, non-preemptively.', purpose: 'Provably minimal average waiting time among non-preemptive policies.', how: 'Needs burst estimates (exponential averaging).', example: 'Bursts 6, 8, 7, 3 → order 3, 6, 7, 8.', related: 'SRTF', deep: '<p>Moving a short job before a long one decreases the short job’s wait more than it increases the long one’s.</p>' },
      { term: 'SRTF', alias: ['shortest remaining time first', 'preemptive sjf'], def: 'Preemptive SJF: a new arrival with a shorter burst than the running process’s remaining time preempts it.', purpose: 'Optimal average waiting time overall.', how: 'Re-check on each arrival.', example: 'P2 (4) arriving at 1 preempts P1 (7 left).', related: 'Starvation', deep: '<p>Long jobs can starve if short ones keep arriving.</p>' },
      { term: 'Priority scheduling', alias: ['priority', 'aging', 'starvation', 'indefinite blocking'], def: 'Run the highest-priority ready process (here, lower number = higher priority), preemptively or not.', purpose: 'Express importance.', how: 'Priority queue; aging raises priority over time.', example: 'System daemons above batch jobs.', related: 'Aging', deep: '<p>Aging: increase the priority of a process the longer it waits, preventing starvation.</p>' },
      { term: 'Round Robin', alias: ['rr', 'time quantum', 'time slice', 'time sharing'], def: 'Each process runs for at most one quantum q, then goes to the back of the queue.', purpose: 'Good response time and fairness.', how: 'FIFO queue plus timer interrupt.', example: 'q = 4 on (24, 3, 3) → average WT ≈ 5.67.', related: 'Context switch', deep: '<p>q too big → FCFS; q too small → overhead dominated by context switches. Rule of thumb: 80% of bursts shorter than q.</p>' },
      { term: 'Scheduling metrics', alias: ['turnaround time', 'waiting time', 'response time', 'throughput', 'cpu utilisation'], def: 'Turnaround = completion − arrival; waiting = turnaround − burst; response = first run − arrival; throughput = jobs per unit time.', purpose: 'Compare policies.', how: 'Read from the Gantt chart.', example: 'CT 13, AT 2, BT 4 → TAT 11, WT 7.', related: 'Gantt chart', deep: '<p>Batch systems optimise turnaround; interactive systems optimise response time.</p>' },
      { term: 'Context switch', alias: ['dispatcher', 'dispatch latency', 'pcb', 'process control block'], def: 'Saving the running process’s state in its PCB and loading another’s.', purpose: 'Required to change processes.', how: 'Kernel saves registers, PC, memory map.', example: 'RR with q = 1 switches every unit.', related: 'Round Robin', deep: '<p>Pure overhead: no useful work happens during the switch.</p>' },
      { term: 'Multilevel feedback queue', alias: ['mlfq', 'multilevel queue', 'cfs', 'completely fair scheduler'], def: 'Several ready queues of different priority and quantum; processes move down when they use full quanta and up when they wait.', purpose: 'Approximate SJF without knowing bursts.', how: 'Interactive (short-burst) jobs stay in high queues.', example: 'Windows and classic Unix schedulers.', related: 'Priority', deep: '<p>Linux CFS instead tracks virtual runtime and always runs the task that has had the least.</p>' }
    ],
    G: function () {
      const S = VCS.sched, P = S.parse(presets.classic.text).procs;
      const R = { FCFS: S.schedule(P, 'FCFS'), SJF: S.schedule(P, 'SJF'), SRTF: S.schedule(P, 'SRTF'), RR: S.schedule(P, 'RR', 3) };
      const g = r => r.segs.map(s => `|${s.start} ${s.p || 'idle'} ${s.end}`).join(' ') + '|';
      const tab = r => r.rows.map(x => `${x.id}: CT ${String(x.ct).padStart(2)}  TAT ${String(x.tat).padStart(2)}  WT ${String(x.wt).padStart(2)}`).join('\n');
      return {
        intro: 'Processes (arrival, burst): P1 (0, 8), P2 (1, 4), P3 (2, 9), P4 (3, 5). Compare FCFS, SJF, SRTF and Round Robin with q = 3.',
        steps: [
          ['FCFS Gantt chart', `<div class="calc">${g(R.FCFS)}\n${tab(R.FCFS)}\naverage WT = ${VCS.fmt(R.FCFS.avg.wt, 2)}</div>`],
          ['SJF (non-preemptive)', `<div class="calc">At 0 only P1 is ready, so it runs to 8; then shortest first: P2 (4), P4 (5), P3 (9).\n${g(R.SJF)}\naverage WT = ${VCS.fmt(R.SJF.avg.wt, 2)}</div>`],
          ['SRTF (preemptive)', `<div class="calc">At 1, P2 (4) < P1 remaining (7) → preempt.\n${g(R.SRTF)}\n${tab(R.SRTF)}\naverage WT = <span class="hl">${VCS.fmt(R.SRTF.avg.wt, 2)}</span></div>`],
          ['Round Robin, q = 3', `<div class="calc">${g(R.RR)}\naverage WT = ${VCS.fmt(R.RR.avg.wt, 2)}, average RT = ${VCS.fmt(R.RR.avg.rt, 2)}, ${R.RR.switches} switches</div>`]
        ],
        result: `<p>Average waiting time: FCFS <b>${VCS.fmt(R.FCFS.avg.wt, 2)}</b>, SJF <b>${VCS.fmt(R.SJF.avg.wt, 2)}</b>, SRTF <b>${VCS.fmt(R.SRTF.avg.wt, 2)}</b>, RR(3) <b>${VCS.fmt(R.RR.avg.wt, 2)}</b>. SRTF is best on waiting time; RR gives the best response time (${VCS.fmt(R.RR.avg.rt, 2)} vs SRTF ${VCS.fmt(R.SRTF.avg.rt, 2)}).</p>`,
        interpret: 'Running short jobs first lowers the average because every job behind a long one waits for all of it. RR does not minimise waiting, but no job waits long before its first turn — which is what an interactive user notices.',
        tryit: ['Three jobs arrive at 0 with bursts 24, 3, 3. Average waiting time under FCFS (in that order) and under SJF?', '<p>FCFS: (0 + 24 + 27)/3 = <b>17</b>. SJF: 3, 3, 24 → (0 + 3 + 6)/3 = <b>3</b>.</p>']
      };
    },
    H: {
      tables: [{ title: 'Algorithms compared', head: ['Algorithm', 'Preemptive', 'Optimises', 'Starvation', 'Needs burst estimate'], rows: [['FCFS', 'No', 'Simplicity', 'No', 'No'], ['SJF', 'No', 'Average waiting (non-preemptive)', 'Yes', 'Yes'], ['SRTF', 'Yes', 'Average waiting', 'Yes', 'Yes'], ['Priority', 'Either', 'Importance', 'Yes (fix: aging)', 'No'], ['Round Robin', 'Yes', 'Response time, fairness', 'No', 'No'], ['MLFQ', 'Yes', 'Adapts to behaviour', 'Possible (fix: boost)', 'Learns it']] }],
      choose: { options: ['Round Robin / MLFQ', 'SJF / SRTF', 'Priority'], questions: [['Is it an interactive, time-sharing system?', [3, 0, 1], [0, 1, 0], 'Response time matters most.'], ['Are burst times known (batch jobs) and average turnaround the goal?', [0, 3, 0], [1, 0, 1], 'SJF/SRTF are optimal for waiting.'], ['Do some jobs (real-time, system) matter more than others?', [0, 0, 3], [1, 1, 0], 'Priority, with aging.']] }
    },
    I: {
      adv: [['Higher utilisation', 'CPU busy while others do I/O.'], ['Policy choice', 'Tune for batch or interactive.'], ['Fairness', 'RR shares time evenly.'], ['Responsiveness', 'Preemption bounds response time.']],
      dis: [['Overhead', 'Context switches waste time.'], ['Starvation', 'SJF/priority can starve long jobs.'], ['Unknown bursts', 'SJF needs prediction.'], ['Convoy effect', 'FCFS with mixed jobs.']],
      lim: [['Multicore', 'Load balancing and affinity add complexity.'], ['Real-time', 'Needs EDF/RMS with guarantees.'], ['I/O ignored here', 'Real processes alternate bursts.']],
      apps: [['OS kernels', 'Thread scheduling.'], ['Web servers', 'Request queues.'], ['Cloud', 'VM and container scheduling.'], ['Networking', 'Packet schedulers (WFQ, DRR).']]
    },
    J: {
      defs: [['Turnaround time', `${kw('Completion time − arrival time')}.`], ['Waiting time', `${kw('Turnaround − burst')}: time spent in the ready queue.`], ['Starvation', `A ready process ${kw('waits indefinitely')} because others are always preferred.`]],
      two: [['What is the convoy effect?', `<p>Short processes ${kw('wait behind one long process')} under FCFS.</p>`], ['Why is SJF optimal?', `<p>Running a shorter job first ${kw('reduces its wait more than it delays')} the longer one.</p>`], ['Effect of a very large quantum in RR?', `<p>RR ${kw('becomes FCFS')}.</p>`]],
      five: [['Draw Gantt charts for SRTF and RR (q = 3) for P1 (0, 8), P2 (1, 4), P3 (2, 9), P4 (3, 5) and compute average waiting times.', '<p>See Section G for the exact charts and averages.</p>'], ['Explain starvation in priority scheduling and how aging solves it.', '<p>Low-priority jobs may never run; aging raises priority with waiting time until they run.</p>']],
      ten: [['Discuss CPU scheduling criteria and algorithms, with worked examples and a comparison.', '<p>Criteria → FCFS (convoy) → SJF/SRTF (optimal, prediction, starvation) → priority (aging) → RR (quantum trade-off) → MLFQ → worked Gantt charts (Section G) → comparison table → conclusion.</p>']],
      numerical: [['RR, q = 4: P1 24, P2 3, P3 3 (all at 0). Average waiting time?', `<div class="calc">${(() => { const r = VCS.sched.schedule(VCS.sched.parse(presets.convoy.text).procs, 'RR', 4); return r.segs.map(s => `|${s.start} ${s.p} ${s.end}`).join(' ') + '|\nWT: ' + r.rows.map(x => x.id + ' ' + x.wt).join(', ') + ' → avg <span class="hl">' + VCS.fmt(r.avg.wt, 2) + '</span>'; })()}</div>`], ['Predict the next burst with α = 0.5, τ = 10, last burst 6.', '<div class="calc">τ = 0.5 × 6 + 0.5 × 10 = <span class="hl">8</span></div>']],
      marks: '<ul class="mb-0"><li>Correct Gantt chart: 4.</li><li>CT/TAT/WT table: 3.</li><li>Averages: 1.</li><li>Comparison / comment: 2.</li></ul>',
      keywords: ['ready queue', 'FCFS', 'SJF', 'SRTF', 'priority', 'aging', 'Round Robin', 'quantum', 'turnaround', 'waiting time', 'response time', 'context switch', 'convoy effect', 'starvation']
    },
    K: [
      { t: 'num', q: 'FCFS, all at time 0, bursts 24, 3, 3 in that order. Average waiting time?', a: 17, tol: 0.01, why: '(0 + 24 + 27)/3 = 17.' },
      { t: 'mcq', q: 'Which algorithm gives the minimum average waiting time when all jobs arrive together?', o: ['FCFS', 'SJF', 'Round Robin', 'Priority'], a: 1, why: 'SJF is provably optimal.', no: ['Order-dependent.', null, 'Optimises response, not waiting.', 'Depends on priorities.'] },
      { t: 'tf', q: 'True or false: Round Robin with a huge quantum behaves like FCFS.', a: true, why: 'No process is ever preempted.' },
      { t: 'fill', q: 'Gradually increasing the priority of waiting processes is called ____.', a: ['aging', 'ageing'], why: 'Aging prevents starvation.' },
      { t: 'num', q: 'A process arrives at 2, has burst 4 and completes at 13. Waiting time?', a: 7, tol: 0, why: 'TAT = 11; WT = 11 − 4 = 7.' },
      { t: 'scn', q: 'Users complain that a text editor freezes while a long compile runs. Best fix?', o: ['FCFS', 'Round Robin / MLFQ with a short quantum', 'Non-preemptive SJF', 'Bigger quantum'], a: 1, why: 'Preemption gives the editor regular turns.', no: ['Compile holds the CPU.', null, 'Compile still not preempted once started.', 'Worse response.'] },
      { t: 'mcq', q: 'SRTF differs from SJF because it…', o: ['Uses priorities', 'Preempts when a shorter job arrives', 'Uses a quantum', 'Is FIFO'], a: 1, why: 'Preemptive SJF.', no: ['No.', null, 'That is RR.', 'That is FCFS.'] },
      { t: 'order', q: 'Order the steps of a scheduling decision.', o: ['Process becomes ready', 'Scheduling event occurs', 'Policy selects a process', 'Dispatcher switches context', 'Process runs'], why: 'Ready → event → select → dispatch → run.' },
      { t: 'match', q: 'Match algorithm to weakness.', o: [['FCFS', 'Convoy effect'], ['SJF', 'Needs burst estimates'], ['Priority', 'Starvation'], ['RR (tiny q)', 'Context-switch overhead']], why: 'Classic weaknesses.' },
      { t: 'tf', q: 'True or false: response time and waiting time are always equal.', a: false, why: 'Response counts only until the first run; waiting includes all time in the ready queue.' },
      { t: 'mcq', q: 'Turnaround time equals…', o: ['Burst − arrival', 'Completion − arrival', 'Completion − burst', 'Waiting + response'], a: 1, why: 'Total time in the system.', no: ['No.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'A friend asks why their laptop stays responsive while a video renders in the background.', model: '<p>“There is only a handful of CPU cores but hundreds of programs that want them. The operating system’s <b>scheduler</b> gives each one a short slice of time — a few milliseconds — and then switches to another (<b>preemption</b>). Programs that mostly wait for you, like an editor, use their slice quickly and give it back, so the scheduler favours them when they wake up; a renderer that always wants more CPU is pushed down a little. So the renderer still gets nearly all the spare time, but whenever you press a key the editor is back on the CPU within milliseconds. If the scheduler simply let each program finish first, your keypress would wait for the whole render.”</p>', checklist: ['Few CPUs, many processes', 'Time slices', 'Preemption', 'Interactive vs CPU-bound', 'Response time', 'Contrast with FCFS'] },
    M: {
      myths: [['Round Robin minimises waiting time.', 'It optimises response time; SJF/SRTF minimise waiting.', ''], ['Smaller quantum is always better.', 'Overhead grows with switches.', ''], ['SJF is practical as is.', 'Burst lengths must be predicted.', ''], ['Higher priority number means more important.', 'Convention varies; state it (here lower = higher).', ''], ['Preemption is free.', 'Each switch costs time and cache warmth.', '']],
      sheet: { def: 'The short-term scheduler picks which ready process runs next; policies trade waiting time, response time and fairness.', flow: 'ready queue → policy selects → dispatch → run → finish / block / preempt', points: ['TAT = CT − AT; WT = TAT − BT; RT = first run − AT.', 'SJF optimal non-preemptive; SRTF optimal preemptive.', 'RR: q large → FCFS; q small → overhead.', 'Priority: starvation → aging.', 'FCFS: convoy effect.'], keywords: ['FCFS', 'SJF', 'SRTF', 'RR', 'aging'], formula: 'WT = CT − AT − BT' }
    }
  });
})();
