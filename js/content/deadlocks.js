/* VisualCS content — Deadlocks & the Banker's Algorithm (sections A–M). Simulation: js/viz/deadlocks.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Banker's safety + request algorithms, and the multi-instance deadlock-detection algorithm ---- */
  const le = (a, b) => a.every((x, i) => x <= b[i]);
  const add = (a, b) => a.map((x, i) => x + b[i]);
  const sub = (a, b) => a.map((x, i) => x - b[i]);
  const vec = a => `(${a.join(', ')})`;
  // Repeated passes P0…Pn-1; every process whose demand fits Work finishes and returns its allocation.
  function scan(work0, alloc, demand, finish0) {
    let work = work0.slice(); const finish = finish0.slice(), seq = [], checks = [];
    let progress = true;
    while (progress) {
      progress = false;
      for (let i = 0; i < alloc.length; i++) {
        if (finish[i]) continue;
        const ok = le(demand[i], work);
        checks.push({ i, demand: demand[i], work: work.slice(), ok });
        if (ok) { work = add(work, alloc[i]); finish[i] = true; seq.push(i); progress = true; checks[checks.length - 1].after = work.slice(); }
      }
    }
    return { seq, finish, work, checks, all: finish.every(Boolean) };
  }
  const needOf = (max, alloc) => max.map((m, i) => sub(m, alloc[i]));
  function safety(S) { const need = needOf(S.max, S.alloc); return Object.assign({ need }, scan(S.avail, S.alloc, need, S.alloc.map(() => false))); }
  function request(S, i, req) {
    const need = needOf(S.max, S.alloc);
    if (!le(req, need[i])) return { verdict: 'error', why: `P${i} asks for ${vec(req)} but its remaining need is only ${vec(need[i])} — it exceeded its declared maximum.` };
    if (!le(req, S.avail)) return { verdict: 'wait', why: `${vec(req)} is more than Available ${vec(S.avail)} — P${i} must wait.` };
    const T = { avail: sub(S.avail, req), max: S.max, alloc: S.alloc.map((a, k) => (k === i ? add(a, req) : a.slice())), names: S.names, res: S.res };
    const s = safety(T);
    return { verdict: s.all ? 'grant' : 'deny', trial: T, safety: s, why: s.all ? `Pretend to allocate; the new state is safe (sequence ${s.seq.map(k => 'P' + k).join(', ')}) — <b>grant</b>.` : `Pretend to allocate; no safe sequence exists — the state would be unsafe, so roll back: P${i} must <b>wait</b>.` };
  }
  function detect(S) { return scan(S.avail, S.alloc, S.req, S.alloc.map(a => a.every(x => !x))); }
  function parse(text, mode) {
    const lines = String(text).split('\n').map(l => l.trim()).filter(Boolean), errs = [];
    let avail = null; const names = [], A = [], B = [];
    lines.forEach(l => {
      const nums = (l.match(/-?\d+/g) || []).map(Number), head = l.split(/[\s:]+/)[0];
      if (/^avail/i.test(head)) avail = nums;
      else if (/^P\d+$/i.test(head)) { const v = nums.slice(1); if (v.length % 2) errs.push(`“${l}”: need the same number of values in both halves`); names.push(head.toUpperCase()); A.push(v.slice(0, v.length / 2)); B.push(v.slice(v.length / 2)); }
      else errs.push(`cannot read “${l}”`);
    });
    if (!avail) errs.push('add a line “Available: …”');
    const m = avail ? avail.length : 0;
    if (!errs.length && (A.some(a => a.length !== m) || B.some(b => b.length !== m))) errs.push(`every row needs ${m} allocation and ${m} ${mode === 'detect' ? 'request' : 'max'} values`);
    if (!errs.length && mode !== 'detect' && B.some((b, i) => !le(A[i], b))) errs.push('allocation cannot exceed max');
    if (!errs.length && (names.length < 2 || names.length > 7 || m < 1 || m > 4)) errs.push('use 2–7 processes and 1–4 resource types');
    if (!errs.length && [avail, ...A, ...B].flat().some(x => x < 0)) errs.push('values must be non-negative');
    const res = ['A', 'B', 'C', 'D'].slice(0, m);
    return { errs, S: mode === 'detect' ? { avail, alloc: A, req: B, names, res } : { avail, alloc: A, max: B, names, res } };
  }
  const presets = {
    bank: { name: 'Banker’s classic (5 × 3)', mode: 'safety', text: 'Available: 3 3 2\nP0: 0 1 0 | 7 5 3\nP1: 2 0 0 | 3 2 2\nP2: 3 0 2 | 9 0 2\nP3: 2 1 1 | 2 2 2\nP4: 0 0 2 | 4 3 3', note: 'Columns: Allocation | Max. Resources A = 10, B = 5, C = 7 instances in total.', reqs: [[1, [1, 0, 2]], [4, [3, 3, 0]], [0, [0, 2, 0]]] },
    tapes: { name: 'Tape drives (unsafe ≠ deadlock)', mode: 'safety', text: 'Available: 2\nP0: 5 | 10\nP1: 2 | 4\nP2: 3 | 9', note: '12 tape drives. P2 has just been given one extra drive.', reqs: [[1, [2]], [0, [1]]] },
    det: { name: 'Detection (5 × 3)', mode: 'detect', text: 'Available: 0 0 0\nP0: 0 1 0 | 0 0 0\nP1: 2 0 0 | 2 0 2\nP2: 3 0 3 | 0 0 0\nP3: 2 1 1 | 1 0 0\nP4: 0 0 2 | 0 0 2', note: 'Columns: Allocation | current Request. Nothing is available right now.' },
    det2: { name: 'Detection — deadlocked', mode: 'detect', text: 'Available: 0 0 0\nP0: 0 1 0 | 0 0 0\nP1: 2 0 0 | 2 0 2\nP2: 3 0 3 | 0 0 1\nP3: 2 1 1 | 1 0 0\nP4: 0 0 2 | 0 0 2', note: 'Same system, but P2 now also requests one C.' }
  };
  VCS.bank = { safety, request, detect, parse, presets, needOf, le, vec };

  VCS.defineTopic('deadlocks', {
    tagline: 'Four ordinary conditions — mutual exclusion, hold-and-wait, no preemption and circular wait — together freeze processes forever. The <b>Banker’s algorithm</b> avoids that by only granting requests that keep the system in a <b>safe state</b>.',
    A: {
      what: 'A deadlock is a set of processes each waiting for a resource held by another in the set. It requires all four Coffman conditions. Systems handle deadlocks by prevention (break a condition), avoidance (grant only requests that leave a safe state — Banker’s algorithm), detection and recovery (find cycles or run the detection algorithm, then abort or preempt), or by ignoring them.',
      why: 'A deadlocked set never makes progress and holds its resources forever, so other processes pile up behind it. Because the conditions are individually harmless and common, deadlocks arise naturally in OSes, databases and multithreaded programs.',
      problem: 'Allocating resources to concurrent processes without ever reaching a state where a group waits on itself.',
      where: 'OS resource managers, database lock managers (wait-for graphs), multithreaded code with several locks, distributed systems, and classic exam problems (dining philosophers, Banker’s algorithm).',
      happens: 'Each process declares its maximum need. On every request the Banker checks need and availability, pretends to grant, and runs the safety algorithm: repeatedly find a process whose remaining need fits in Work, let it finish and return its allocation. If every process can finish, the state is safe and the request is granted; otherwise it waits.',
      model: '<b>A banker with limited cash:</b> customers have credit limits. The banker lends only if, even in the worst case, there is an order in which every customer can be paid up to their limit and repay.',
      outcomes: ['State and explain the four necessary conditions.', 'Draw a resource-allocation graph and recognise deadlock from cycles.', 'Compute Need = Max − Allocation and run the safety algorithm to find a safe sequence.', 'Decide whether a request should be granted with the request algorithm.', 'Run the detection algorithm and compare prevention, avoidance and detection.']
    },
    B: {
      title: 'The four-way junction',
      story: 'Four cars reach a four-way junction at once; each has entered the box and waits for the car on its right to move. No one reverses (no preemption), each holds its piece of road while waiting for the next (hold and wait), a piece of road takes one car (mutual exclusion), and the waiting goes round in a circle (circular wait). Remove any one condition — a traffic light that lets one direction in at a time, or a rule never to enter the box unless the exit is clear — and the gridlock cannot form.',
      life: [['🚗', 'Car holding its square', 'Process holding a resource.'], ['↩️', 'Waiting for the next square', 'Request edge.'], ['🔄', 'The circle of cars', 'Circular wait.'], ['🚦', 'Traffic light', 'Prevention (ordering).'], ['👮', 'Officer reversing one car', 'Recovery by preemption.']],
      tech: [['Allocation', 'Units each process holds', 'Matrix n × m.'], ['Max', 'Declared maximum claim', 'Matrix n × m.'], ['Need', 'Max − Allocation', 'What it may still ask for.'], ['Available', 'Free units', 'Vector m.'], ['Safe sequence', 'Order in which all can finish', 'Exists ⇔ safe.']],
      map: [['“Do not enter the box unless the exit is clear”', 'Avoidance — safe-state check', 'Banker’s algorithm.'], ['Numbering roads and taking them in order', 'Resource ordering', 'Breaks circular wait.'], ['Traffic camera spotting gridlock', 'Detection', 'Wait-for graph or detection algorithm.']],
      reality: 'General-purpose OSes mostly ignore deadlock (it is rare and avoidance is expensive) and leave it to applications; databases detect it and abort a victim; embedded and real-time systems prevent it by design.'
    },
    C: {
      intro: 'The Banker’s request algorithm.',
      math: `<div class="formula">Need[i] = Max[i] − Allocation[i] &nbsp;&nbsp; safe ⇔ ∃ order P<sub>a</sub>, P<sub>b</sub>, … with Need ≤ Work at each step, Work ← Work + Allocation</div>
        <div class="formula" style="font-size:1rem">Request: Req ≤ Need (else error) · Req ≤ Available (else wait) · pretend · safe? grant : roll back</div>
        <div class="formula" style="font-size:1rem">Single instance per resource: deadlock ⇔ cycle in the resource-allocation (wait-for) graph</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Banker’s request algorithm', desc: 'A request is first checked against the process’s remaining need and then against available resources. If both pass, the allocation is tentatively made and the safety algorithm runs. A safe state means the request is granted; an unsafe state means the tentative allocation is rolled back and the process waits.',
        nodes: [['r', 20, 90, 140, 64, 'Request', 'Pi asks Req', 'slate'], ['c1', 200, 90, 160, 64, 'Req ≤ Need?', 'else error', 'amber'], ['c2', 400, 90, 170, 64, 'Req ≤ Available?', 'else wait', 'amber'], ['pre', 610, 90, 170, 64, 'Pretend', 'Avail −, Alloc +, Need −', 'blue'], ['safe', 820, 90, 140, 64, 'Safety algo', 'find sequence', 'purple'], ['g', 990, 20, 100, 56, 'Grant', 'safe', 'green'], ['w', 990, 160, 100, 56, 'Wait', 'roll back', 'red']],
        edges: [['r', 'c1', ''], ['c1', 'c2', 'yes'], ['c2', 'pre', 'yes'], ['pre', 'safe', ''], ['safe', 'g', 'safe'], ['safe', 'w', 'unsafe']]
      },
      legend: [['green', 'State stays safe'], ['red', 'Would become unsafe']]
    },
    D: {
      intro: 'Pick a system. <b>Safety</b> runs the safety algorithm row by row: each process’s Need is compared with Work, and finishing processes return their allocation. <b>Request</b> tries a request (pick a process and amounts) through the full request algorithm. Detection presets run the deadlock-detection algorithm with current requests instead of needs. The graph on the right is the resource-allocation graph: solid arrows are allocations, dashed arrows are outstanding needs or requests.',
      whatif: 'Classic: request P1 (1, 0, 2) — granted. Then P0 (0, 2, 0) — enough is available, but the resulting state is unsafe, so it is refused. In “Tape drives”, the state is unsafe yet nothing is deadlocked: unsafe only means the system can no longer guarantee every process will finish. In “Detection — deadlocked”, one extra request for C leaves P1–P4 deadlocked.',
      reality: 'The Banker’s algorithm needs every process’s maximum claim in advance and a fixed set of processes — rarely true in real systems, which is why it is mostly a teaching and design tool.'
    },
    E: [
      ['Model the state', 'Write Available, Allocation and Max (or Request for detection); compute Need = Max − Allocation.', 'Everything else is derived from these.', 'Analyst', 'System snapshot', 'Matrices', 'Initialise Work.'],
      ['Initialise', 'Work = Available; Finish[i] = false (detection: true if Allocation[i] = 0).', 'Work tracks what would be free.', 'Algorithm', 'Available', 'Work, Finish', 'Scan processes.'],
      ['Find a process that can finish', 'Look for an unfinished Pi with Need[i] ≤ Work (Request[i] for detection).', 'It can get everything it needs right now.', 'Algorithm', 'Need, Work', 'Candidate Pi', 'Release its resources.'],
      ['Release', 'Work = Work + Allocation[i]; Finish[i] = true; append Pi to the sequence.', 'A finished process returns what it holds.', 'Algorithm', 'Allocation[i]', 'Bigger Work', 'Repeat.'],
      ['Decide', 'All finished → safe (or no deadlock). Otherwise unsafe, or the unfinished processes are deadlocked.', 'Answers the question.', 'Algorithm', 'Finish', 'Verdict, sequence', 'Grant or wait / recover.'],
      ['Act', 'Avoidance: grant only if the pretended state is safe. Detection: abort or preempt victims until the cycle breaks.', 'Keep the system live.', 'OS / DBMS', 'Verdict', 'Allocation change', 'Next request.']
    ],
    F: [
      { term: 'Deadlock', alias: ['deadlocked', 'deadly embrace'], def: 'A set of processes where each waits for an event (a resource release) that only another member can cause.', purpose: 'The failure to prevent.', how: 'Requires all four Coffman conditions.', example: 'P1 holds R1 wants R2; P2 holds R2 wants R1.', related: 'Coffman conditions', deep: '<p>Livelock differs: processes keep changing state but make no progress.</p>' },
      { term: 'Coffman conditions', alias: ['necessary conditions', 'mutual exclusion', 'hold and wait', 'no preemption', 'circular wait'], def: 'Mutual exclusion, hold and wait, no preemption, circular wait — all four are necessary for deadlock.', purpose: 'Prevention breaks at least one.', how: 'E.g. request all resources at once (no hold and wait), global resource ordering (no circular wait).', example: 'Lock ordering in code breaks circular wait.', related: 'Prevention', deep: '<p>The conditions are necessary, not sufficient, when resources have several instances.</p>' },
      { term: 'Resource-allocation graph', alias: ['rag', 'wait-for graph', 'request edge', 'assignment edge', 'claim edge'], def: 'Bipartite graph: request edges P → R, assignment edges R → P (dots = instances). A wait-for graph collapses resources into P → P edges.', purpose: 'Visualise and detect deadlock.', how: 'Single instance: cycle ⇔ deadlock. Multi-instance: cycle is necessary but not sufficient.', example: 'P1 → R2 → P2 → R1 → P1.', related: 'Detection', deep: '<p>Claim edges (dashed) show future requests for avoidance with single instances.</p>' },
      { term: 'Safe state', alias: ['unsafe state', 'safe sequence'], def: 'A state where some order exists in which every process can obtain its maximum and finish.', purpose: 'Avoidance criterion.', how: 'Safety algorithm.', example: '⟨P1, P3, P4, P0, P2⟩ for the classic example.', related: 'Banker', deep: '<p>Safe ⊂ deadlock-free states; unsafe states may or may not lead to deadlock.</p>' },
      { term: 'Banker’s algorithm', alias: ['bankers algorithm', 'deadlock avoidance', 'need matrix', 'request algorithm'], def: 'Avoidance algorithm for multiple instances: grant a request only if the resulting state is safe.', purpose: 'Never enter an unsafe state.', how: 'Request checks + pretend + safety algorithm; O(m·n²).', example: 'P0 (0, 2, 0) refused in the classic example after P1’s grant.', related: 'Safe state', deep: '<p>Dijkstra, 1965. Requires fixed processes and known maxima.</p>' },
      { term: 'Deadlock detection', alias: ['detection algorithm', 'recovery', 'victim', 'rollback'], def: 'Periodically run the safety-like algorithm with current Requests; unfinished processes are deadlocked. Recover by aborting or preempting.', purpose: 'Allow deadlocks but clear them.', how: 'Finish[i] starts true if Allocation[i] = 0.', example: 'Databases abort the youngest transaction in a cycle.', related: 'Wait-for graph', deep: '<p>Victim choice considers priority, work done and resources held; repeated victims risk starvation.</p>' },
      { term: 'Deadlock prevention', alias: ['prevention', 'resource ordering', 'lock ordering'], def: 'Design the system so one Coffman condition can never hold.', purpose: 'No runtime checking needed.', how: 'Spool printers (no mutual exclusion), request all at once, allow preemption, impose a global order.', example: 'Always lock account with the lower ID first.', related: 'Avoidance', deep: '<p>Prevention often wastes resources or reduces concurrency.</p>' },
      { term: 'Dining philosophers', alias: ['dining philosophers', 'philosophers'], def: 'Five philosophers share five forks; each needs both neighbours’ forks to eat.', purpose: 'Classic illustration of circular wait.', how: 'Solutions: asymmetric pickup order, at most four at the table, waiter.', example: 'All pick up the left fork → deadlock.', related: 'Circular wait', deep: '<p>Also illustrates starvation even when deadlock is prevented.</p>' }
    ],
    G: function () {
      const B = VCS.bank, P = B.parse(presets.bank.text).S, s = B.safety(P);
      const r1 = B.request(P, 1, [1, 0, 2]), r0 = B.request(r1.trial, 0, [0, 2, 0]);
      const D = B.detect(B.parse(presets.det2.text, 'detect').S);
      return {
        intro: 'Five processes, resources A = 10, B = 5, C = 7. Available = (3, 3, 2). Allocation / Max as in the simulation’s classic preset.',
        steps: [
          ['Need = Max − Allocation', `<div class="calc">${s.need.map((n, i) => `P${i}: ${B.vec(n)}`).join('\n')}</div>`],
          ['Safety algorithm', `<div class="calc">${s.checks.map(c => `P${c.i}: Need ${B.vec(c.demand)} ≤ Work ${B.vec(c.work)}? ${c.ok ? 'yes → Work = ' + B.vec(c.after) : 'no'}`).join('\n')}\nsafe sequence ⟨${s.seq.map(i => 'P' + i).join(', ')}⟩</div>`],
          ['P1 requests (1, 0, 2)', `<div class="calc">(1,0,2) ≤ Need₁ (1,2,2) ✔  ≤ Available (3,3,2) ✔\npretend: Available = ${B.vec(r1.trial.avail)}\nsafe sequence ⟨${r1.safety.seq.map(i => 'P' + i).join(', ')}⟩ → <span class="hl">GRANT</span></div>`],
          ['Then P0 requests (0, 2, 0)', `<div class="calc">(0,2,0) ≤ Need₀ ✔  ≤ Available ${B.vec(r1.trial.avail)} ✔\npretend: Available = ${B.vec(r0.trial.avail)}\n${r0.safety.checks.filter(c => !c.ok).slice(0, 5).map(c => `P${c.i}: ${B.vec(c.demand)} > ${B.vec(c.work)}`).join('\n')}\nno process can finish → unsafe → <span class="hl">P0 WAITS</span></div>`],
          ['Detection with P2 requesting one C', `<div class="calc">Work = Available = (0, 0, 0); compare each Request with Work\nfinished: ${D.seq.map(i => 'P' + i).join(', ') || 'none'}\ndeadlocked: <span class="hl">${D.finish.map((f, i) => (f ? null : 'P' + i)).filter(Boolean).join(', ')}</span></div>`]
        ],
        result: `<p>The initial state is <b>safe</b> with sequence ⟨${s.seq.map(i => 'P' + i).join(', ')}⟩. P1’s request keeps it safe and is granted; P0’s later request would leave Available = ${B.vec(r0.trial.avail)}, too little for any process to finish, so it is refused even though the resources physically exist.</p>`,
        interpret: 'Avoidance is conservative: refusing P0 does not mean a deadlock was about to happen, only that the system could no longer guarantee every process could finish if all demanded their maximum.',
        tryit: ['12 drives; P0 max 10 holds 5, P1 max 4 holds 2, P2 max 9 holds 2. Available? Safe?', '<p>Available = 12 − 9 = 3. P1 needs 2 ≤ 3 → Work 5; P0 needs 5 ≤ 5 → Work 10; P2 needs 7 ≤ 10. <b>Safe: ⟨P1, P0, P2⟩.</b></p>']
      };
    },
    H: {
      tables: [{ title: 'Strategies', head: ['Strategy', 'Idea', 'Cost', 'Used in'], rows: [['Prevention', 'Break a Coffman condition', 'Low utilisation / inconvenience', 'Lock ordering, embedded systems'], ['Avoidance', 'Grant only safe requests', 'Needs max claims; O(m·n²) per request', 'Teaching, some batch/real-time systems'], ['Detection + recovery', 'Let it happen, find it, abort/preempt', 'Lost work, detection cost', 'Databases'], ['Ignore (ostrich)', 'Assume rare; reboot', 'Occasional hang', 'Most general-purpose OSes']] },
        { title: 'Breaking each condition', head: ['Condition', 'How to break it', 'Drawback'], rows: [['Mutual exclusion', 'Make resources sharable (spooling)', 'Impossible for many resources'], ['Hold and wait', 'Request everything at once', 'Low utilisation, starvation'], ['No preemption', 'Take resources from waiting processes', 'Only for state you can save (CPU, memory)'], ['Circular wait', 'Global ordering of resources', 'Must know order; may be awkward']] }],
      choose: { options: ['Prevention (ordering)', 'Avoidance (Banker)', 'Detection + recovery'], questions: [['Can you control the code that acquires locks?', [3, 0, 1], [0, 1, 0], 'Lock ordering is cheap and simple.'], ['Are maximum needs known and processes fixed?', [0, 3, 0], [1, 0, 1], 'Banker’s requirements.'], ['Is aborting and retrying work acceptable (transactions)?', [0, 0, 3], [1, 1, 0], 'Databases do exactly this.']] }
    },
    I: {
      adv: [['Guaranteed liveness (avoidance/prevention)', 'Never deadlocks.'], ['Precise detection', 'Finds exactly the deadlocked set.'], ['Simple prevention rules', 'Lock ordering is easy to follow.'], ['Analysable', 'Matrices make reasoning mechanical.']],
      dis: [['Banker needs max claims', 'Rarely known.'], ['Overhead', 'Safety check on every request.'], ['Conservative', 'Refuses some harmless requests.'], ['Recovery loses work', 'Aborted processes restart.']],
      lim: [['Dynamic process sets', 'Banker assumes fixed n.'], ['Distributed deadlock', 'Needs global wait-for graphs.'], ['Livelock and starvation', 'Not covered by deadlock checks.']],
      apps: [['DBMS lock managers', 'Wait-for graph detection.'], ['OS kernels', 'Lock ordering rules.'], ['Multithreaded apps', 'Lock hierarchies.'], ['Exam problems', 'Banker and RAG.']]
    },
    J: {
      defs: [['Deadlock', `A set of processes ${kw('each waiting for a resource held by another')} in the set.`], ['Safe state', `There is ${kw('an order in which every process can finish')} with its maximum need.`], ['Need', `${kw('Max − Allocation')}.`]],
      two: [['List the four necessary conditions.', `<p>${kw('Mutual exclusion, hold and wait, no preemption, circular wait')}.</p>`], ['Is every unsafe state a deadlock?', `<p>No — unsafe means ${kw('no guarantee')}; deadlock may or may not follow.</p>`], ['When does a cycle in a RAG imply deadlock?', `<p>When every resource has ${kw('a single instance')}.</p>`]],
      five: [['Run the safety algorithm on the classic 5 × 3 system.', '<p>Need matrix → Work passes → safe sequence ⟨P1, P3, P4, P0, P2⟩ (Section G).</p>'], ['Explain three ways to break the circular-wait or hold-and-wait condition.', '<p>Global resource ordering; request all at once; release before requesting more.</p>']],
      ten: [['Explain deadlock characterisation, prevention, avoidance (Banker’s) and detection/recovery with worked examples.', '<p>Definition → four conditions → RAG → prevention table → safe states and Banker’s safety/request (Section G) → detection algorithm → recovery options → comparison.</p>']],
      numerical: [['3 processes each need at most 3 units of one resource. Minimum units guaranteeing no deadlock?', '<div class="calc">n(max − 1) + 1 = 3 × 2 + 1 = <span class="hl">7</span></div>'], ['Available (1, 0, 2); P needs (0, 0, 2) and holds (1, 1, 0). After it finishes, Work?', '<div class="calc">(1,0,2) + (1,1,0) = <span class="hl">(2, 1, 2)</span></div>']],
      marks: '<ul class="mb-0"><li>Need matrix: 2.</li><li>Safety trace with Work: 4.</li><li>Correct sequence/verdict: 2.</li><li>Request decision explained: 2.</li></ul>',
      keywords: ['deadlock', 'mutual exclusion', 'hold and wait', 'no preemption', 'circular wait', 'RAG', 'safe state', 'safe sequence', 'Banker’s algorithm', 'Need', 'Available', 'detection', 'recovery']
    },
    K: [
      { t: 'mcq', q: 'Which is NOT one of the four necessary conditions for deadlock?', o: ['Mutual exclusion', 'Hold and wait', 'Preemption', 'Circular wait'], a: 2, why: 'The condition is NO preemption.', no: ['Required.', 'Required.', null, 'Required.'] },
      { t: 'num', q: 'Max (7, 5, 3), Allocation (0, 1, 0). Sum of the Need vector components?', a: 14, tol: 0, why: 'Need = (7, 4, 3) → 14.' },
      { t: 'tf', q: 'True or false: an unsafe state is always a deadlocked state.', a: false, why: 'Unsafe means deadlock is possible, not certain.' },
      { t: 'fill', q: 'An order in which all processes can complete is a safe ____.', a: ['sequence'], why: 'Safe sequence.' },
      { t: 'scn', q: 'Two threads lock accounts A then B, and B then A, during transfers. Simplest fix?', o: ['Banker’s algorithm', 'Always lock the lower account ID first', 'Increase timeouts', 'Use more threads'], a: 1, why: 'Global ordering breaks circular wait.', no: ['Overkill.', null, 'Hides it.', 'Worse.'] },
      { t: 'mcq', q: 'In a RAG where every resource has one instance, a cycle means…', o: ['Possible deadlock', 'Deadlock', 'Safe state', 'Starvation'], a: 1, why: 'Single instance: cycle ⇔ deadlock.', no: ['Multi-instance case.', null, 'No.', 'Different issue.'] },
      { t: 'num', q: 'Four processes each need up to 2 units of one resource. Minimum total units that make deadlock impossible?', a: 5, tol: 0, why: '4 × (2 − 1) + 1 = 5.' },
      { t: 'order', q: 'Order the Banker’s request algorithm.', o: ['Check Request ≤ Need', 'Check Request ≤ Available', 'Pretend to allocate', 'Run the safety algorithm', 'Grant if safe, else roll back'], why: 'Request algorithm steps.' },
      { t: 'match', q: 'Match the strategy to its example.', o: [['Prevention', 'Global lock ordering'], ['Avoidance', 'Banker’s algorithm'], ['Detection', 'Wait-for graph cycle search'], ['Ignore', 'Reboot on hang']], why: 'Four strategies.' },
      { t: 'mcq', q: 'In the detection algorithm, Finish[i] starts true when…', o: ['Need[i] = 0', 'Allocation[i] = 0', 'Request[i] = 0', 'Never'], a: 1, why: 'A process holding nothing cannot be part of a deadlock.', no: ['Need is not used.', null, 'Not the rule.', 'It can.'] },
      { t: 'tf', q: 'True or false: the Banker’s algorithm requires each process to declare its maximum demand in advance.', a: true, why: 'Max matrix.' }
    ],
    L: { scenario: 'A project teammate’s program sometimes hangs forever when two threads transfer money between the same two accounts in opposite directions.', model: '<p>“Thread 1 locks account A and then wants B; thread 2 has already locked B and wants A. Each holds one lock and waits for the other — a <b>deadlock</b>. It needs four things at once: locks are exclusive, a thread holds one while waiting for another, nobody takes a lock away, and the waiting forms a <b>circle</b>. We cannot drop the first three, but we can break the circle: always lock the account with the smaller ID first, whichever direction the money moves. Then both threads queue for the same first lock and a cycle can never form.”</p>', checklist: ['Each holds one, wants the other', 'Four conditions', 'Circular wait', 'Lock ordering fix', 'Why it is rare / timing', 'No cycle possible'] },
    M: {
      myths: [['Any cycle in a RAG is a deadlock.', 'Only with single-instance resources.', ''], ['Unsafe = deadlocked.', 'Unsafe = no guarantee.', ''], ['The Banker’s algorithm is used by Windows/Linux.', 'General OSes ignore deadlock; it needs known maxima.', ''], ['Deadlock and starvation are the same.', 'Starvation: someone waits indefinitely while others progress.', ''], ['Timeouts prevent deadlock.', 'They recover from it (and may cause livelock).', '']],
      sheet: { def: 'Deadlock = circular waiting among resource holders; needs mutual exclusion, hold and wait, no preemption, circular wait.', flow: 'request → ≤ Need? → ≤ Available? → pretend → safety → grant / wait', points: ['Need = Max − Allocation.', 'Safety: find Need ≤ Work, Work += Alloc, repeat.', 'Safe ⇒ no deadlock; unsafe ⇒ maybe.', 'Detection uses Request; Finish = true if Alloc = 0.', 'n(max − 1) + 1 units avoid deadlock for n identical processes.'], keywords: ['Coffman', 'RAG', 'safe state', 'Banker', 'detection'], formula: 'Need = Max − Allocation' }
    }
  });
})();
