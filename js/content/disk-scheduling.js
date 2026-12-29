/* VisualCS content — Disk scheduling: HDD geometry and access time (seek, rotational latency, transfer), FCFS, SSTF, SCAN, C-SCAN, LOOK and C-LOOK on a request queue with total head movement, starvation and fairness, and why SSDs and NVMe use simple or no I/O schedulers (sections A–M). Simulation: js/viz/disk-scheduling.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('disk-scheduling', {
    tagline: 'On a hard disk, the arm must physically move to each track, so the <i>order</i> of requests decides how far it travels. For the queue 98, 183, 37, 122, 14, 124, 65, 67 with the head at 53, serving requests in arrival order (<b>FCFS</b>) moves 640 cylinders. Always taking the nearest request (<b>SSTF</b>) moves 236 but can starve far requests. Sweeping like a lift (<b>SCAN</b> toward 0) also moves 236, and turning at the last request instead of the disk edge (<b>LOOK</b>, upward) moves 299. The circular variants <b>C-SCAN</b> and <b>C-LOOK</b> give fairer waiting times by always serving in one direction. A random 4 KB read on a 7 200 rpm disk takes about 8 ms, most of it seeking and waiting for rotation. That is why SSDs, with no moving parts, use almost no reordering.',
    A: {
      what: '<p>How the OS orders block I/O on rotating disks:</p><ul><li><b>Geometry</b>: platters, tracks (cylinders across platters), sectors. A request names a logical block, which maps to a cylinder.</li><li><b>Access time</b> = seek (move the arm, a few ms) + rotational latency (on average half a rotation: 4.17 ms at 7 200 rpm) + transfer (tiny for 4 KB). Scheduling cuts total seek distance.</li><li><b>FCFS</b>: arrival order. Fair, but the arm zig-zags.</li><li><b>SSTF</b>: nearest request next. Short total movement, but requests far from the head can wait indefinitely (starvation).</li><li><b>SCAN</b> (elevator): move in one direction to the disk edge, serving requests, then reverse. <b>LOOK</b>: reverse at the last request instead of the edge.</li><li><b>C-SCAN / C-LOOK</b>: serve in one direction only, then jump back to the start and sweep again. Waiting times are more uniform because the cylinders at the ends don’t wait two sweeps. This topic counts the return movement in the total.</li><li><b>Modern practice</b>: drives reorder internally (NCQ), and Linux uses multi-queue schedulers: <code>mq-deadline</code>, <code>bfq</code>, <code>kyber</code> or <code>none</code>. NVMe SSDs usually run <code>none</code>, because there is no seek and the device has deep parallel queues.</li></ul>',
      why: 'Disk scheduling is a classic exam topic and a clean example of greedy vs fair scheduling trade-offs. It also explains why random I/O on HDDs is slow and why databases and file systems try to write sequentially.',
      problem: 'Order outstanding disk requests to minimise arm movement without starving any request.',
      where: 'OS block layers (Linux blk-mq schedulers), drive firmware (native command queuing), RAID controllers, and the design of sequential-write systems such as logs and LSM trees.',
      happens: 'requests queue → scheduler picks order → arm seeks → wait for sector rotation → transfer → next request.',
      model: '<b>A lift in a tall building.</b> FCFS serves floors in the order buttons were pressed, going up and down constantly. SSTF always goes to the nearest call, so people at the top may wait for ever. SCAN goes all the way up and then all the way down. C-SCAN goes up serving calls, then returns to the ground floor empty and goes up again.',
      outcomes: ['Compute access time for an HDD.', 'Trace FCFS, SSTF, SCAN, C-SCAN, LOOK and C-LOOK.', 'Compute total head movement.', 'Explain starvation in SSTF.', 'Compare fairness of SCAN and C-SCAN.', 'Explain scheduler choice for SSDs.']
    },
    B: {
      title: 'The overnight backup that starved the database',
      story: 'A backup job read a large file sequentially from the start of a disk while a database made scattered small reads near the end. With a nearest-first policy the head stayed near the backup’s blocks, because there was always a request close by, and database queries timed out. Switching the I/O scheduler to a deadline-based one, which bounds each request’s waiting time, fixed the timeouts at a small cost in throughput. Moving the database to an SSD later removed seek time from the problem.',
      life: [['🛗', 'A lift sweeping up then down', 'SCAN.'], ['🎯', 'Always the nearest call', 'SSTF.'], ['🔁', 'A loop bus route in one direction', 'C-SCAN.'], ['⏰', 'Promising a maximum wait', 'Deadline scheduler.'], ['💨', 'Teleporting between floors', 'SSD: no seek.']],
      tech: [['Linux mq-deadline', 'Bounded latency', ''], ['BFQ', 'Fair bandwidth per process', ''], ['Kyber', 'Latency targets on fast devices', ''], ['NCQ', 'Drive-side reordering', ''], ['NVMe none', 'No reordering', '']],
      map: [['Floors', 'Cylinders', ''], ['Lift car', 'Disk arm', ''], ['Calls', 'Requests', ''], ['Distance travelled', 'Head movement', ''], ['Maximum wait', 'Deadline', '']],
      reality: 'Textbook algorithms assume cylinder numbers are known. Modern drives hide geometry, so OSes approximate with logical block addresses and leave fine ordering to the drive.'
    },
    C: {
      intro: 'Total head movement is the sum of distances between consecutive positions.',
      math: `<div class="formula">total = Σ |position<sub>i+1</sub> − position<sub>i</sub>| · access time = seek + rotational latency + transfer</div>
        <div class="formula">average rotational latency = ½ × 60 000 / rpm ms = 4.17 ms at 7 200 rpm</div>
        <div class="formula">queue 98, 183, 37, 122, 14, 124, 65, 67 · head 53 · cylinders 0–199</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Disk access path', desc: 'Scheduling shortens the seek component.',
        nodes: [['q', 20, 80, 170, 60, 'Request queue', 'block numbers', 'blue'], ['s', 240, 80, 190, 60, 'I/O scheduler', 'choose order', 'purple'], ['k', 480, 80, 150, 60, 'Seek', 'move arm', 'amber'], ['r', 680, 80, 170, 60, 'Rotational latency', 'wait for sector', 'amber'], ['t', 900, 80, 160, 60, 'Transfer', 'read bits', 'green']],
        edges: [['q', 's', ''], ['s', 'k', ''], ['k', 'r', ''], ['r', 't', '']]
      },
      legend: [['purple', 'Software decision'], ['amber', 'Mechanical delay']]
    },
    D: {
      intro: 'The classic queue 98, 183, 37, 122, 14, 124, 65, 67 is served by six algorithms. Each step draws the head’s path over the cylinders against time and totals the movement. The last step compares them all. The slider moves the starting head position.',
      whatif: 'Move the head to 10. Which algorithms now give the same total, and why?',
      reality: 'Here SCAN and LOOK start toward cylinder 0 for the comparison table, as in the classic textbook example, and C-SCAN and C-LOOK count the return sweep.'
    },
    E: [
      ['FCFS', 'Arrival order.', 'Baseline.', '53 → 98 → 183 → 37 → 122 → 14 → 124 → 65 → 67 = 640', 'Queue', 'Path', 'Greedy.'],
      ['SSTF', 'Nearest next.', 'Short moves.', '53 → 65 → 67 → 37 → 14 → 98 → 122 → 124 → 183 = 236', 'Queue', 'Path', 'Sweeps.'],
      ['SCAN', 'Sweep to the edge, reverse.', 'Elevator.', 'down: 53 → 37 → 14 → 0 → 65 → … → 183 = 236', 'Direction', 'Path', 'Circular.'],
      ['C-SCAN', 'One direction, jump back.', 'Uniform wait.', 'down to 0, jump to 199, then 183 → … → 65 = 386 (return counted)', 'Direction', 'Path', 'LOOK.'],
      ['LOOK and C-LOOK', 'Turn at the last request.', 'Skip empty edges.', 'LOOK down 208 · C-LOOK down 326 (up: 299, 322)', 'Direction', 'Path', 'Compare.'],
      ['Comparison', 'All totals.', 'Choose.', 'FCFS 640 · SSTF 236 · SCAN 236 · C-SCAN 386 · LOOK 208 · C-LOOK 326 (head 53, down)', 'Algorithms', 'Totals', 'Use.']
    ],
    F: [
      { term: 'Access time', alias: ['access time', 'seek time', 'rotational latency', 'transfer time', 'rpm', 'hdd'], def: 'Time to complete a disk request: seek + rotational latency + transfer.', purpose: 'Explain why order matters.', how: 'Seek moves the arm; latency waits for the sector; transfer reads it.', example: '4 + 4.17 + 0.02 ≈ 8.19 ms at 7 200 rpm.', related: 'Disk scheduling', deep: '<p>Sequential reads avoid repeated seeks and reach full media bandwidth, often 100× random throughput on HDDs.</p>' },
      { term: 'Disk scheduling', alias: ['disk scheduling', 'disk scheduling algorithms', 'io scheduler', 'i/o scheduling', 'head movement', 'seek distance'], def: 'Choosing the order in which pending disk requests are served.', purpose: 'Reduce seek time while staying fair.', how: 'Reorder the queue by position and direction.', example: 'Total head movement from 640 down to 208.', related: 'SSTF', deep: '<p>Throughput and fairness conflict; deadline schedulers add per-request time limits.</p>' },
      { term: 'FCFS', alias: ['fcfs', 'first come first served', 'fifo disk scheduling'], def: 'Serve requests in arrival order.', purpose: 'Simple and fair.', how: 'No reordering.', example: '640 cylinders in the classic queue.', related: 'Disk scheduling', deep: '<p>Good enough when the queue is usually length one, or on SSDs.</p>' },
      { term: 'SSTF', alias: ['sstf', 'shortest seek time first', 'nearest request', 'starvation'], def: 'Serve the request closest to the head next.', purpose: 'Minimise each seek greedily.', how: 'Pick min |r − head| repeatedly.', example: '236 cylinders.', related: 'SCAN', deep: '<p>SSTF is greedy and not always optimal overall; it can starve far requests under constant nearby load.</p>' },
      { term: 'SCAN', alias: ['scan', 'elevator algorithm', 'elevator'], def: 'Move in one direction to the disk edge serving requests, then reverse.', purpose: 'Bound waiting and avoid starvation.', how: 'Sort by position; sweep; reverse.', example: 'Toward 0: 236 cylinders.', related: 'LOOK', deep: '<p>Requests just behind the head after it passes wait almost two full sweeps.</p>' },
      { term: 'C-SCAN', alias: ['c-scan', 'circular scan', 'c-look', 'circular look'], def: 'Serve in one direction only, then return to the start.', purpose: 'More uniform waiting time.', how: 'Sweep up (or down), jump back, sweep again.', example: 'Down from 53: 386 with the return counted.', related: 'SCAN', deep: '<p>Textbooks differ on whether the return seek is counted; always state the convention.</p>' },
      { term: 'LOOK', alias: ['look', 'look algorithm'], def: 'SCAN that reverses at the last request instead of the disk edge.', purpose: 'Skip empty cylinders.', how: 'Sweep only as far as requests exist.', example: 'Down: 208; up: 299.', related: 'C-SCAN', deep: '<p>Most real elevator-style schedulers behave like LOOK.</p>' }
    ],
    G: function () {
      const O = VCS.osk, r = O.ALGS.map(a => O.diskSchedule(a)), up = O.ALGS.map(a => O.diskSchedule(a, undefined, undefined, 'up')), at = O.accessTime();
      return {
        intro: `Queue ${O.DISK.reqs.join(', ')}; head at ${O.DISK.head}; cylinders 0–${O.DISK.max}. SCAN, C-SCAN, LOOK and C-LOOK start toward 0; C-SCAN and C-LOOK count the return movement.`,
        steps: r.map(x => [x.alg, `<div class="calc">${x.path.join(' → ')} = <span class="hl">${x.total}</span></div>`]),
        result: `<p>Totals moving toward 0: ${r.map(x => `${x.alg} ${x.total}`).join(', ')}. Toward 199: ${up.map(x => `${x.alg} ${x.total}`).join(', ')}. Access time for one random 4 KB read at 7 200 rpm with a 4 ms seek ≈ ${at.total.toFixed(2)} ms (rotation ${at.rot.toFixed(2)} ms).</p>`,
        interpret: 'SSTF and LOOK minimise movement here, SCAN/C-SCAN trade a little distance for bounded waits, and FCFS is worst on a busy HDD.',
        tryit: ['Head at 50, queue 82, 170, 43, 140, 24, 16, 190, cylinders 0–199. FCFS total?', '<div class="calc">32 + 88 + 127 + 97 + 116 + 8 + 174 = <span class="hl">642</span></div>'],
        verify: { down: r.map(x => x.total), up: up.map(x => x.total), sstf: r[1].order, at: +at.total.toFixed(4) }
      };
    },
    H: {
      tables: [
        { title: 'Algorithms compared', head: ['Algorithm', 'Movement', 'Starvation?', 'Waiting variance'], rows: [['FCFS', 'High', 'No', 'Low'], ['SSTF', 'Low', 'Possible', 'High'], ['SCAN', 'Low', 'No', 'Medium'], ['C-SCAN', 'Medium', 'No', 'Low'], ['LOOK', 'Low', 'No', 'Medium'], ['C-LOOK', 'Medium', 'No', 'Low']] },
        { title: 'HDD vs SSD', head: ['Aspect', 'HDD', 'NVMe SSD'], rows: [['Seek', 'Milliseconds', 'None'], ['Random 4 KB read', '≈ 8 ms', '≈ 0.1 ms or less'], ['Parallel queues', '1 (NCQ up to 32)', 'Up to 65 535 queues'], ['Linux scheduler', 'mq-deadline or bfq', 'none (or kyber)']] }
      ],
      choose: { options: ['FCFS / none', 'SSTF', 'SCAN / LOOK', 'C-SCAN / C-LOOK'], questions: [['Is the device an SSD or is the queue almost always length one?', [3, 0, 0, 0], [0, 1, 1, 1], 'No reordering.'], ['Is throughput all that matters and starvation acceptable?', [0, 3, 1, 0], [1, 0, 1, 1], 'Greedy.'], ['Do you want low movement without starvation?', [0, 0, 3, 1], [1, 1, 0, 1], 'Elevator.'], ['Must waiting times be uniform across cylinders?', [0, 0, 1, 3], [1, 1, 1, 0], 'Circular.']] }
    },
    I: {
      adv: [['Big wins on HDDs', 'Hundreds of cylinders saved.'], ['Simple', 'Sorting and sweeping.'], ['Fairness options', 'SCAN family bounds waits.'], ['Composable', 'Add deadlines or priorities.']],
      dis: [['Starvation', 'SSTF.'], ['Unknown geometry', 'Drives hide cylinders.'], ['Less relevant on SSDs', 'No seek.']],
      lim: [['Assumes static queue', 'New arrivals change plans.'], ['Ignores rotation', 'Seek-only model.'], ['Single-arm model', 'RAID and SSD parallelism differ.']],
      apps: [['OS block layers', ''], ['Drive firmware', ''], ['Database I/O planning', ''], ['Exam problems', '']]
    },
    J: {
      defs: [['Seek time', `Time to move the ${kw('arm')} to a track.`], ['SSTF', `Serve the ${kw('nearest')} request next.`], ['C-SCAN', `Serve in ${kw('one direction')}, then return.`]],
      two: [['Why can SSTF starve requests?', '<p>New requests near the head keep being chosen, so a far request may never be the nearest.</p>'], ['Difference between SCAN and LOOK?', '<p>SCAN goes to the disk edge before reversing; LOOK reverses at the last pending request.</p>'], ['Why do NVMe SSDs often use no I/O scheduler?', '<p>There is no seek or rotation, and the device handles many parallel queues itself.</p>']],
      five: [['Compute FCFS and SSTF totals for head 53 and queue 98, 183, 37, 122, 14, 124, 65, 67.', '<p>FCFS: 45 + 85 + 146 + 85 + 108 + 110 + 59 + 2 = 640. SSTF: 53 → 65 (12) → 67 (2) → 37 (30) → 14 (23) → 98 (84) → 122 (24) → 124 (2) → 183 (59) = 236.</p>'], ['Compute SCAN and C-SCAN totals moving toward 0 from 53.', '<p>SCAN: 53 → 37 → 14 → 0 (53), then 0 → 183 (183) = 236. C-SCAN: 53 → 0 (53), jump 0 → 199 (199), then 199 → 65 (134) = 386, counting the return.</p>']],
      ten: [['Explain disk access time and compare FCFS, SSTF, SCAN, C-SCAN, LOOK and C-LOOK with a worked example, including fairness and modern SSD practice.', '']],
      numerical: [['Average rotational latency at 10 000 rpm?', '<div class="calc">½ × 6 ms = <span class="hl">3 ms</span></div>'], ['LOOK upward from 53 for the classic queue?', '<div class="calc">130 + 169 = <span class="hl">299</span></div>'], ['Seek 5 ms, 7 200 rpm, transfer 0.05 ms: access time?', '<div class="calc">5 + 4.17 + 0.05 = <span class="hl">9.22 ms</span></div>']],
      marks: '<ul class="mb-0"><li>Access time: 2.</li><li>Each algorithm traced: 4.</li><li>Totals: 2.</li><li>Trade-offs: 2.</li></ul>',
      keywords: ['seek', 'rotational latency', 'FCFS', 'SSTF', 'SCAN', 'C-SCAN', 'LOOK', 'C-LOOK', 'starvation', 'head movement']
    },
    K: [
      { t: 'mcq', q: 'Which algorithm can starve requests far from the head?', o: ['SSTF', 'FCFS', 'C-SCAN', 'SCAN'], a: 0, why: 'Greedy nearest.', no: [null, 'Serves in order.', 'Every cylinder is reached each sweep.', 'Sweeps reach everyone.'] },
      { t: 'tf', q: 'True or false: LOOK reverses direction at the disk edge.', a: false, why: 'At the last request.' },
      { t: 'fill', q: 'SCAN is also called the ____ algorithm.', a: ['elevator', 'lift'], why: 'Lift analogy.' },
      { t: 'num', q: 'FCFS total head movement for head 53 and queue 98, 183, 37, 122, 14, 124, 65, 67?', a: 640, tol: 0, why: 'Sum of distances.' },
      { t: 'order', q: 'Order SSTF’s service sequence from head 53 (first four).', o: ['65', '67', '37', '14'], why: 'Nearest each time.' },
      { t: 'match', q: 'Match the algorithm to its behaviour.', o: [['FCFS', 'Arrival order'], ['SSTF', 'Nearest first'], ['SCAN', 'Sweep to edge and reverse'], ['C-LOOK', 'One direction, jump back from last request']], why: 'Definitions.' },
      { t: 'mcq', q: 'Average rotational latency at 7 200 rpm?', o: ['≈ 4.17 ms', '8.33 ms', '1 ms', '0.5 ms'], a: 0, why: 'Half of 8.33 ms.', no: [null, 'A full rotation.', 'Too small.', 'Too small.'] },
      { t: 'scn', q: 'A busy HDD shows some requests waiting seconds under SSTF. Best change?', o: ['A deadline-based or SCAN-style scheduler', 'FCFS on a single queue', 'Bigger request size', 'Disable caching'], a: 0, why: 'Bound waiting.', no: [null, 'Fair but very slow.', 'Doesn’t address starvation.', 'Unrelated.'] },
      { t: 'tf', q: 'True or false: NVMe SSDs on Linux commonly use the “none” scheduler.', a: true, why: 'No seek cost.' },
      { t: 'mcq', q: 'Why is C-SCAN fairer than SCAN?', o: ['Every cylinder waits about one sweep, not up to two', 'It moves less', 'It serves nearest first', 'It never moves to the edge'], a: 0, why: 'Uniform waiting.', no: [null, 'Usually more movement.', 'That is SSTF.', 'That is C-LOOK.'] }
    ],
    L: { scenario: 'Compare disk scheduling algorithms using a worked example.', model: '<p>“Disk access time is seek plus rotational latency plus transfer. At 7 200 rpm the average rotational latency is 4.17 ms, so a random 4 KB read costs about 8 ms. Ordering requests shortens seeks. For head 53 and the queue 98, 183, 37, 122, 14, 124, 65, 67, FCFS moves 640 cylinders. SSTF takes the nearest each time: 65, 67, 37, 14, 98, 122, 124, 183, for 236, but far requests can starve. SCAN toward 0 also moves 236 and bounds waiting, and LOOK, which turns at the last request, moves 208. C-SCAN serves one direction and returns, which here costs 386 with the return counted, but it gives more uniform waits. On SSDs there is no seek, so Linux typically uses none or mq-deadline.”</p>', checklist: ['Access time', 'FCFS total', 'SSTF trace and starvation', 'SCAN / LOOK', 'C-SCAN fairness', 'SSD note'] },
    M: {
      myths: [['SSTF is optimal.', 'It is greedy, not globally optimal.', ''], ['C-SCAN always moves less than SCAN.', 'It often moves more; it is fairer.', ''], ['Disk scheduling matters on SSDs.', 'There is no seek; ordering helps little.', ''], ['The OS knows exact cylinders.', 'Drives hide geometry.', ''], ['Return sweeps are never counted.', 'Conventions differ; state yours.', '']],
      sheet: { def: 'Reorder requests to cut arm movement while bounding waits.', flow: 'queue → order → seek → rotate → transfer', points: ['Access = seek + rotation + transfer.', 'Rotation avg = ½ × 60 000 / rpm ms.', 'FCFS 640, SSTF 236 (classic).', 'SCAN sweeps to the edge; LOOK to the last request.', 'C-variants: one direction, fairer.', 'NVMe: none.'], keywords: ['seek', 'SSTF', 'SCAN', 'C-SCAN', 'LOOK'] }
    }
  });
})();
