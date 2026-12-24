/* VisualCS content — distributed-memory programming with MPI: SPMD programs, communicators and ranks, MPI_Send / MPI_Recv and message matching, blocking and the send–send deadlock, the trapezoidal rule, collective communication (tree-structured and butterfly global sums, MPI_Reduce, MPI_Allreduce, broadcast), block / cyclic / block-cyclic distributions with scatter and gather, and the α + βm cost model (sections A–M). Simulation: js/viz/mpi-message-passing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Tree-structured global sum to rank 0: at step k, rank r (r mod 2^(k+1) = 0) receives from r + 2^k. Returns per-step messages and values. */
  function treeReduce(vals) {
    const p = vals.length, v = vals.slice(), steps = [];
    for (let d = 1; d < p; d *= 2) { const msgs = []; for (let r = 0; r + d < p; r += 2 * d) { msgs.push([r + d, r]); v[r] += v[r + d]; } steps.push({ d, msgs, vals: v.slice() }); }
    return { steps, sum: v[0], rounds: steps.length, messages: steps.reduce((s, x) => s + x.msgs.length, 0) };
  }
  /** Butterfly all-reduce (p a power of two): at step k every rank exchanges with r XOR 2^k; all end with the sum. */
  function butterfly(vals) {
    const p = vals.length, steps = []; let v = vals.slice();
    for (let d = 1; d < p; d *= 2) { const nv = v.map((x, r) => x + v[r ^ d]), msgs = v.map((_, r) => [r, r ^ d]); v = nv; steps.push({ d, msgs, vals: v.slice() }); }
    return { steps, vals: v, rounds: steps.length, messages: steps.length * p };
  }
  /** Naive global sum: every rank sends to 0, which receives p − 1 messages one after another. */
  const naive = vals => ({ sum: vals.reduce((a, b) => a + b, 0), rounds: vals.length - 1, messages: vals.length - 1 });
  /** Tree broadcast from rank 0: in round k ranks below 2^k send to r + 2^k. */
  function broadcast(p) { const rounds = []; for (let d = 1; d < p; d *= 2) { const m = []; for (let r = 0; r < d && r + d < p; r++) m.push([r, r + d]); rounds.push(m); } return { rounds, messages: rounds.reduce((s, x) => s + x.length, 0) }; }
  /** Owner of each of n components under block, cyclic or block-cyclic(b) distribution over p processes. */
  function distribute(n, p, kind, b = 2) { const own = []; for (let i = 0; i < n; i++) own.push(kind === 'block' ? Math.floor(i / Math.ceil(n / p)) : kind === 'cyclic' ? i % p : Math.floor(i / b) % p); return own; }
  /** α + βm communication cost of a pattern: rounds × (α + β·m). */
  const cost = (rounds, m, alpha, beta) => rounds * (alpha + beta * m);
  /** MPI trapezoidal rule: each rank integrates local_n = n/p trapezoids starting at a + rank·local_n·h. */
  function trapezoid(f, a, b, n, p) { const h = (b - a) / n, ln = n / p, parts = []; for (let r = 0; r < p; r++) { const la = a + r * ln * h; let s = (f(la) + f(la + ln * h)) / 2; for (let i = 1; i < ln; i++) s += f(la + i * h); parts.push(s * h); } return { parts, total: parts.reduce((x, y) => x + y, 0) }; }
  /** Does a receive (source, tag; −1 = ANY) match a message (src, tag) in the same communicator? */
  const matches = (recv, msg) => recv.comm === msg.comm && (recv.src === -1 || recv.src === msg.src) && (recv.tag === -1 || recv.tag === msg.tag);
  /** Two ranks that both MPI_Send first: completes only if both messages fit in system buffers (size < cutoff). */
  const sendSend = (size, cutoff) => size < cutoff ? 'completes (buffered)' : 'deadlock (both block in MPI_Send)';
  const VALS = [5, 2, -1, -3, 6, 5, -7, 2];
  VCS.mpi = { treeReduce, butterfly, naive, broadcast, distribute, cost, trapezoid, matches, sendSend, VALS };

  VCS.defineTopic('mpi-message-passing', {
    tagline: 'On a cluster each process has its own memory, so all cooperation is by <b>messages</b>. MPI gives point-to-point <b>Send/Recv</b> and <b>collectives</b> such as Reduce, Allreduce, Bcast, Scatter and Gather. A tree-structured sum takes log₂ p rounds instead of p − 1.',
    A: {
      what: '<p>In a <b>distributed-memory system</b> every node has private memory and they are joined by a network. <b>MPI</b> (Message Passing Interface) is a standard, portable library for C, C++ and Fortran: you compile with <code>mpicc</code> and launch with <code>mpiexec -n p</code>. Every process runs the same program (<b>SPMD</b>). <code>MPI_Init</code> sets up, <code>MPI_Comm_size</code> and <code>MPI_Comm_rank</code> tell a process how many there are and which one it is (its <b>rank</b>) in the <b>communicator</b> MPI_COMM_WORLD, and <code>MPI_Finalize</code> cleans up. Usually rank 0 does something different, such as collecting and printing results.</p><p><code>MPI_Send(buf, count, type, dest, tag, comm)</code> and <code>MPI_Recv(buf, count, type, source, tag, comm, &amp;status)</code> move data. A receive <b>matches</b> a message on communicator, source and tag (MPI_ANY_SOURCE and MPI_ANY_TAG are wildcards), and messages from one sender arrive in order. MPI_Recv always blocks. MPI_Send may buffer small messages but block on large ones, so two processes that both send first can <b>deadlock</b>. <b>Collective</b> operations involve every process in the communicator and have no tags. MPI_Reduce combines values onto one root, MPI_Allreduce gives the result to all, MPI_Bcast sends from one to all, and MPI_Scatter / MPI_Gather / MPI_Allgather distribute and collect blocks of a vector. Implementations use trees and butterflies, so a global sum takes ⌈log₂ p⌉ rounds.</p>',
      why: 'MPI is how supercomputers and HPC clusters are programmed, and the communication patterns it names (reduce, broadcast, all-reduce, scatter, gather) reappear in distributed deep learning and big-data systems.',
      problem: 'Split a computation across processes that share nothing, exchange only what is needed, and combine results in few communication rounds.',
      where: 'Weather and climate models, CFD, molecular dynamics, finite-element codes, distributed training (all-reduce of gradients), and any program run with mpiexec on a cluster.',
      happens: 'MPI_Init → get size and rank → distribute data (Scatter or computed ranges) → compute locally → combine (Reduce, Allreduce, Gather) → rank 0 prints → MPI_Finalize.',
      model: '<b>A national exam count:</b> each district (process) counts its own ballots in its own office (private memory). Instead of every district phoning the capital one after another, neighbouring districts add their totals in pairs, then pairs of pairs, so the national total arrives in a few rounds.',
      outcomes: ['Write an SPMD MPI program with ranks and communicators.', 'Use MPI_Send/MPI_Recv and explain matching and blocking.', 'Parallelise the trapezoidal rule.', 'Trace tree and butterfly global sums.', 'Choose block, cyclic or block-cyclic distributions.', 'Estimate communication cost with α + βm.']
    },
    B: {
      title: 'Why the global sum took longer than the computation',
      story: 'A student’s MPI trapezoidal rule runs on 64 processes. Every rank computes its local integral in a millisecond, then sends it to rank 0, which receives 63 messages one at a time. With a latency α of 50 µs per message, that is about 3.2 ms of waiting: more than the computation. Replacing the loop with MPI_Reduce turns it into a tree: 32 pairs add at once, then 16, then 8, down to 1, which is 6 rounds and 0.3 ms. When every rank needed the total for the next iteration, they switched to MPI_Allreduce, which uses a butterfly and also takes 6 rounds. A week later the job hung on 128 processes. Each rank sent a large boundary array to its neighbour before receiving. Above the eager cutoff, MPI_Send blocks until the matching receive starts, so every rank was stuck in a send. Reordering, so that even ranks send first and odd ranks receive first, or using MPI_Sendrecv, fixed it.',
      life: [['🗳️', 'Counting ballots', 'Pairwise totals.'], ['📞', 'Phone tree', 'Broadcast.'], ['🃏', 'Dealing cards', 'Scatter: block or cyclic.'], ['📮', 'Post office', 'Send, receive, tags.'], ['🤝', 'Both waiting to speak', 'Send–send deadlock.']],
      tech: [['Open MPI, MPICH', 'Implementations', ''], ['mpicc / mpiexec', 'Build and launch', ''], ['NCCL / Horovod', 'All-reduce for deep learning', ''], ['Slurm', 'Cluster job scheduling', '']],
      map: [['District', 'Process (rank)', ''], ['Phone call', 'Message', ''], ['Pairwise totals', 'Tree reduce', ''], ['Everyone told the total', 'Allreduce', ''], ['Dealing ballots', 'Scatter', '']],
      reality: 'Real MPI libraries pick different collective algorithms by message size and network: binomial trees for small messages, ring or recursive halving and doubling for large ones.'
    },
    C: {
      intro: 'Messages cost latency plus size over bandwidth; collectives save rounds.',
      math: `<div class="formula">MPI_Send(buf, n, type, dest, tag, comm) &nbsp;·&nbsp; MPI_Recv(buf, n, type, src|ANY, tag|ANY, comm, &amp;status)</div>
        <div class="formula">time per message ≈ α + β·m &nbsp;·&nbsp; naive sum: (p − 1)(α + βm) &nbsp;·&nbsp; tree / butterfly: ⌈log₂ p⌉(α + βm)</div>
        <div class="formula">block: owner = ⌊i / ⌈n/p⌉⌋ &nbsp;·&nbsp; cyclic: i mod p &nbsp;·&nbsp; block-cyclic(b): ⌊i / b⌋ mod p</div>`,
      diagram: {
        w: 1100, h: 210, title: 'An SPMD MPI program', desc: 'Every rank runs the same code; rank decides its data and role.',
        nodes: [['i', 10, 75, 150, 60, 'MPI_Init', 'size, rank', 'blue'], ['d', 200, 75, 190, 60, 'Distribute', 'Scatter / ranges', 'purple'], ['c', 430, 75, 170, 60, 'Local compute', 'private memory', 'green'], ['p', 640, 10, 200, 56, 'Point-to-point', 'Send / Recv', 'amber'], ['k', 640, 140, 200, 56, 'Collectives', 'Reduce, Bcast, Allreduce', 'amber'], ['o', 880, 75, 200, 60, 'Rank 0 output', 'MPI_Finalize', 'blue']],
        edges: [['i', 'd', ''], ['d', 'c', ''], ['c', 'p', ''], ['c', 'k', ''], ['p', 'o', ''], ['k', 'o', '']]
      },
      legend: [['amber', 'Communication'], ['green', 'Computation'], ['purple', 'Data distribution']]
    },
    D: {
      intro: 'Eight ranks hold 5, 2, −1, −3, 6, 5, −7, 2. Watch the tree-structured sum combine them in three rounds, then a butterfly give everyone the total, a tree broadcast, and the three ways to distribute a vector. The sliders change the number of processes and the latency used in the cost comparison.',
      whatif: 'With p = 1024, how many rounds do the naive and tree sums take?',
      reality: 'For large messages bandwidth dominates, and ring-based all-reduce can beat trees because every link stays busy.'
    },
    E: [
      ['SPMD & ranks', 'MPI_Init, size, rank, Finalize.', 'One program, many processes.', 'Greetings from process k', 'mpiexec -n p', 'Ranks', 'Messages.'],
      ['Send & Recv', 'Matching, tags, blocking.', 'Point-to-point.', 'Send–send deadlock', 'Buffers', 'Delivery', 'Trapezoid.'],
      ['Trapezoidal rule', 'Local integrals, then sum.', 'Classic example.', 'local_n = n/p', 'a, b, n', 'Total', 'Collectives.'],
      ['Tree & butterfly sums', 'Reduce and Allreduce.', 'log₂ p rounds.', '5 2 −1 −3 6 5 −7 2', 'Values', 'Sum 9', 'Broadcast.'],
      ['Broadcast, scatter, gather', 'Distribute and collect.', 'Data layout.', 'Block, cyclic, block-cyclic', 'Vector', 'Owners', 'Cost.'],
      ['Communication cost', 'α + βm per message.', 'Choose patterns.', 'Naive vs tree', 'p, α, β', 'Time', 'Done.']
    ],
    F: [
      { term: 'MPI', alias: ['mpi', 'message passing interface', 'mpicc', 'mpiexec', 'mpi_init', 'mpi_finalize'], def: 'A standard library for message passing between processes with separate memories.', purpose: 'Portable distributed-memory programming.', how: 'Init, compute, Send/Recv or collectives, Finalize.', example: 'mpiexec -n 4 ./mpi_hello.', related: 'SPMD', deep: '<p>MPI identifiers start with MPI_ followed by a capital letter, which keeps them distinct from user names.</p>' },
      { term: 'Communicator and rank', alias: ['communicator', 'rank', 'mpi_comm_world', 'mpi_comm_rank', 'mpi_comm_size', 'spmd'], def: 'A communicator is a group of processes that can message each other; a rank is a process’s number in it.', purpose: 'Address processes and isolate traffic.', how: 'MPI_Comm_size and MPI_Comm_rank.', example: 'MPI_COMM_WORLD with ranks 0…p − 1.', related: 'SPMD', deep: '<p>Single program, multiple data: an if on the rank gives processes different roles.</p>' },
      { term: 'Point-to-point messages', alias: ['mpi_send', 'mpi_recv', 'send', 'recv', 'tag', 'message matching', 'mpi_any_source', 'mpi_any_tag'], def: 'MPI_Send to a destination rank with a tag; MPI_Recv from a source (or ANY) with a tag (or ANY).', purpose: 'Move data between two processes.', how: 'Match on communicator, source and tag; order preserved per sender.', example: 'Rank q sends its integral to rank 0.', related: 'Blocking', deep: '<p>The status object reveals the actual source, tag and count when wildcards are used.</p>' },
      { term: 'Blocking and deadlock', alias: ['blocking', 'cutoff', 'eager', 'send-send deadlock', 'mpi_sendrecv'], def: 'MPI_Recv blocks until a match arrives; MPI_Send may buffer small messages or block on large ones.', purpose: 'Explains hangs.', how: 'Order sends/receives, or use MPI_Sendrecv or non-blocking calls.', example: 'Two ranks both send a large array first.', related: 'Deadlock', deep: '<p>Behaviour depends on the implementation’s buffer cutoff, so do not assume MPI_Send returns before the receive starts.</p>' },
      { term: 'Collective communication', alias: ['collective', 'collectives', 'mpi_reduce', 'mpi_allreduce', 'reduce', 'allreduce', 'butterfly'], def: 'Operations that every process of a communicator calls together, such as Reduce, Allreduce, Bcast, Scatter and Gather.', purpose: 'Efficient, simple group communication.', how: 'Matched by communicator and call order; no tags.', example: 'MPI_Reduce(&local, &total, 1, MPI_DOUBLE, MPI_SUM, 0, comm).', related: 'Tree reduce', deep: '<p>Tree-structured reduce takes ⌈log₂ p⌉ rounds; a butterfly all-reduce takes the same number of rounds and leaves the result everywhere.</p>' },
      { term: 'Broadcast', alias: ['broadcast', 'mpi_bcast', 'bcast', 'tree-structured broadcast'], def: 'Send data from one process to every process in the communicator.', purpose: 'Share input or parameters.', how: 'Tree: the set of informed ranks doubles each round.', example: 'Rank 0 reads n and broadcasts it.', related: 'Scatter', deep: '<p>A tree broadcast uses p − 1 messages in ⌈log₂ p⌉ rounds.</p>' },
      { term: 'Data distribution', alias: ['scatter', 'gather', 'allgather', 'mpi_scatter', 'mpi_gather', 'block partitioning', 'cyclic partitioning', 'block-cyclic'], def: 'How vector components are assigned to processes: block (consecutive runs), cyclic (round-robin) or block-cyclic (round-robin blocks).', purpose: 'Balance load and locality.', how: 'Scatter sends each rank its part; Gather collects them on one rank.', example: 'n = 12, p = 3, b = 2: rank 0 owns 0, 1, 6, 7.', related: 'Load balancing', deep: '<p>Block keeps neighbours together; cyclic balances position-dependent work; block-cyclic trades between the two.</p>' }
    ],
    G: function () {
      const M = VCS.mpi, T = M.treeReduce(M.VALS), B = M.butterfly(M.VALS), N = M.naive(M.VALS), bc = M.broadcast(8);
      const D = ['block', 'cyclic', 'blockcyclic'].map(k => [k, M.distribute(12, 3, k, 2)]), tz = M.trapezoid(x => x * x * x, 0, 2, 1024, 4);
      const cmp = [8, 64, 1024].map(p => [p, M.cost(p - 1, 8, 50e-6, 1e-9) * 1e3, M.cost(Math.ceil(Math.log2(p)), 8, 50e-6, 1e-9) * 1e3]);
      const mt = [M.matches({ comm: 'W', src: -1, tag: 0 }, { comm: 'W', src: 3, tag: 0 }), M.matches({ comm: 'W', src: 2, tag: 0 }, { comm: 'W', src: 3, tag: 0 }), M.matches({ comm: 'W', src: 3, tag: -1 }, { comm: 'X', src: 3, tag: 1 })];
      return {
        intro: 'Eight ranks with values 5, 2, −1, −3, 6, 5, −7, 2; distributions of 12 components on 3 ranks; and a parallel integral.',
        steps: [
          ['Tree reduce', `<div class="calc">${T.steps.map((s, k) => `round ${k + 1}: ${s.msgs.map(([a, b]) => `${a}→${b}`).join(' ')} → [${s.vals.join(', ')}]`).join('<br>')}<br>sum ${T.sum} in ${T.rounds} rounds, ${T.messages} messages</div>`],
          ['Butterfly all-reduce', `<div class="calc">${B.steps.map((s, k) => `round ${k + 1} (XOR ${s.d}): [${s.vals.join(', ')}]`).join('<br>')}<br>${B.rounds} rounds, ${B.messages} messages; every rank holds ${B.vals[0]}</div>`],
          ['Naive and broadcast', `<div class="calc">naive: ${N.rounds} sequential receives · tree broadcast: ${bc.rounds.length} rounds, ${bc.messages} messages</div>`],
          ['Distributions (n = 12, p = 3, b = 2)', `<div class="calc">${D.map(([k, o]) => `${k}: ${o.join(' ')}`).join('<br>')}</div>`],
          ['Trapezoidal rule ∫₀² x³ dx, n = 1024, p = 4', `<div class="calc">${tz.parts.map(v => v.toFixed(6)).join(' + ')} = ${tz.total.toFixed(6)} (exact 4)</div>`],
          ['Cost, α = 50 µs, 8-byte values', `<div class="calc">${cmp.map(([p, a, b]) => `p = ${p}: naive ${a.toFixed(2)} ms vs tree ${b.toFixed(2)} ms`).join(' · ')}</div>`],
          ['Matching', `<div class="calc">ANY_SOURCE, tag 0 vs (src 3, tag 0): ${mt[0]} · src 2 vs src 3: ${mt[1]} · different communicator: ${mt[2]} · large send–send: ${M.sendSend(1 << 20, 64 << 10)}</div>`]
        ],
        result: `<p>Both trees find the sum ${T.sum} in ${T.rounds} rounds. The butterfly sends ${B.messages} messages, not ${T.messages}, but every rank ends with the answer.</p>`,
        interpret: 'Latency per message dominates small reductions, so cutting p − 1 sequential messages to log₂ p rounds is what matters.',
        tryit: ['n = 12, p = 3, cyclic: which components does rank 1 own?', '<div class="calc"><span class="hl">1, 4, 7, 10</span></div>'],
        verify: { tree: T.steps.map(s => s.vals), sum: T.sum, rounds: T.rounds, msgs: T.messages, bf: B.vals, bfMsgs: B.messages, bc: bc.messages, D: D.map(d => d[1]), tz: tz.total, cmp, mt }
      };
    },
    H: {
      tables: [
        { title: 'Collective operations', head: ['Call', 'Before', 'After'], rows: [['MPI_Bcast', 'Data on root', 'Same data on all'], ['MPI_Reduce', 'One value per rank', 'Combined value on root'], ['MPI_Allreduce', 'One value per rank', 'Combined value on all'], ['MPI_Scatter', 'Vector on root', 'One block per rank'], ['MPI_Gather', 'One block per rank', 'Whole vector on root'], ['MPI_Allgather', 'One block per rank', 'Whole vector on all']] },
        { title: 'Global sum patterns (p processes)', head: ['Pattern', 'Rounds', 'Messages', 'Result on'], rows: [['Naive (all → 0)', 'p − 1', 'p − 1', 'Rank 0'], ['Tree reduce', '⌈log₂ p⌉', 'p − 1', 'Rank 0'], ['Tree reduce + broadcast', '2⌈log₂ p⌉', '2(p − 1)', 'All'], ['Butterfly', 'log₂ p', 'p·log₂ p', 'All']] },
        { title: 'Point-to-point vs collective', head: ['', 'Point-to-point', 'Collective'], rows: [['Participants', 'Two processes', 'Whole communicator'], ['Matching', 'Communicator, source, tag', 'Communicator and call order'], ['Typical bug', 'Unmatched or mis-ordered send/recv', 'One rank calls a different collective → hang']] }
      ],
      choose: { options: ['MPI_Reduce', 'MPI_Allreduce', 'MPI_Bcast'], questions: [['Only rank 0 prints the total integral', [3, 1, 0], [1, 0, 0], 'Result on the root.'], ['Every rank needs the global norm for the next iteration', [1, 3, 0], [0, 1, 0], 'Result everywhere.'], ['Rank 0 read the problem size and others need it', [0, 0, 3], [0, 0, 1], 'One to all.']] }
    },
    I: {
      adv: [['Scales to huge machines', 'Thousands of nodes.'], ['Portable standard', 'C, C++, Fortran, many networks.'], ['Explicit control', 'You see every byte moved.'], ['Efficient collectives', 'Tree and butterfly algorithms.']],
      dis: [['Intellectually demanding', 'Explicit parallelisation.'], ['Deadlocks and mismatches', 'Hangs are common.'], ['Implementation-defined buffering', 'Code may work on one MPI and hang on another.']],
      lim: [['Communication cost', 'Latency per message.'], ['Load imbalance', 'Slowest rank sets the pace.'], ['Fault tolerance', 'One failure can stop the job.']],
      apps: [['Climate and weather models', ''], ['Molecular dynamics', ''], ['Distributed deep learning', ''], ['Finite-element simulation', '']]
    },
    J: {
      defs: [['Communicator', `A ${kw('group of processes')} that can message each other, e.g. MPI_COMM_WORLD.`], ['Collective', `Communication ${kw('all processes')} of a communicator take part in.`], ['SPMD', `${kw('Single program, multiple data')}: one program, behaviour by rank.`]],
      two: [['What does MPI_Comm_rank return?', '<p>The calling process’s number, 0…p − 1.</p>'], ['Why can two MPI_Sends deadlock?', `<p>Above the ${kw('buffer cutoff')}, each send ${kw('blocks')} until its receive starts.</p>`], ['Reduce vs Allreduce?', '<p>Result on the root only vs on every process.</p>']],
      five: [['Write the MPI trapezoidal rule.', '<p>local_n = n/p, local_a = a + rank·local_n·h, local integral, MPI_Reduce to 0.</p>'], ['Trace a tree-structured global sum of 5, 2, −1, −3, 6, 5, −7, 2.', '<p>Rounds: [7, 2, −4, −3, 11, 5, −5, 2] → [3, …, 6, …] → 9.</p>']],
      ten: [['Explain point-to-point and collective communication in MPI, including matching, blocking and efficient global sums, with examples.', '<p>Full answer.</p>']],
      numerical: [['Naive vs tree rounds for p = 64?', '<div class="calc">63 vs <span class="hl">6</span></div>'], ['Block-cyclic b = 2, n = 12, p = 3: rank 2 owns?', '<div class="calc"><span class="hl">4, 5, 10, 11</span></div>'], ['Butterfly messages for p = 8?', '<div class="calc">8 × 3 = <span class="hl">24</span></div>']],
      marks: '<ul class="mb-0"><li>SPMD and API: 2.</li><li>Send/Recv, matching and blocking: 4.</li><li>Collectives and cost: 4.</li></ul>',
      keywords: ['distributed memory', 'MPI', 'SPMD', 'MPI_Init', 'MPI_Finalize', 'communicator', 'MPI_COMM_WORLD', 'rank', 'MPI_Send', 'MPI_Recv', 'tag', 'MPI_ANY_SOURCE', 'message matching', 'blocking', 'buffer cutoff', 'deadlock', 'collective', 'MPI_Reduce', 'MPI_Allreduce', 'MPI_Bcast', 'MPI_Scatter', 'MPI_Gather', 'tree-structured sum', 'butterfly', 'block / cyclic / block-cyclic']
    },
    K: [
      { t: 'num', q: 'Tree-structured global sum on 8 processes: how many rounds?', a: 3, tol: 0, why: 'log₂ 8.' },
      { t: 'num', q: 'Sum of 5, 2, −1, −3, 6, 5, −7, 2?', a: 9, tol: 0, why: 'Tree reduce result.' },
      { t: 'mcq', q: 'A receive with source MPI_ANY_SOURCE and tag 0 matches…', o: ['Any message with tag 0 in the same communicator', 'Only messages from rank 0', 'Messages in any communicator', 'Nothing until the source is set'], a: 0, why: 'Wildcard source.', no: [null, 'That is source 0.', 'Communicator must match.', 'Wildcard is valid.'] },
      { t: 'tf', q: 'True or false: collective calls are matched by tag.', a: false, why: 'By communicator and call order.' },
      { t: 'tf', q: 'True or false: if two processes both call MPI_Send with large messages before MPI_Recv, the program may deadlock.', a: true, why: 'Above the cutoff, sends block.' },
      { t: 'match', q: 'Match the collective to its effect.', o: [['MPI_Bcast', 'Root’s data to everyone'], ['MPI_Reduce', 'Combine onto the root'], ['MPI_Allreduce', 'Combine onto everyone'], ['MPI_Scatter', 'Root’s vector split across ranks']], why: 'Collective semantics.' },
      { t: 'fill', q: 'With cyclic distribution of 12 components over 3 ranks, rank 0 owns components 0, 3, 6 and ____.', a: ['9'], why: 'i mod 3 = 0.' },
      { t: 'scn', q: 'Rank 0 loops over MPI_Recv from ranks 1…1023 to sum their results; latency is 50 µs. What is the best change?', o: ['Use MPI_Reduce (tree: 10 rounds)', 'Use bigger messages', 'Use MPI_ANY_TAG', 'Add more processes'], a: 0, why: '1023 sequential receives → 10 rounds.', no: [null, 'Messages are already small.', 'Tags are not the issue.', 'Makes it worse.'] },
      { t: 'order', q: 'Order an MPI trapezoidal-rule program.', o: ['MPI_Init and get rank, size', 'Compute local_a, local_b, local_n', 'Compute the local integral', 'MPI_Reduce to rank 0', 'Rank 0 prints; MPI_Finalize'], why: 'SPMD structure.' },
      { t: 'num', q: 'Butterfly all-reduce on 16 processes: rounds?', a: 4, tol: 0, why: 'log₂ 16.' },
      { t: 'mcq', q: 'Block-cyclic distribution with block size b assigns component i to rank…', o: ['⌊i / b⌋ mod p', 'i mod p', '⌊i / ⌈n/p⌉⌋', 'i mod b'], a: 0, why: 'Round-robin blocks.', no: [null, 'Cyclic.', 'Block.', 'No.'] }
    ],
    L: { scenario: 'Explain how an MPI program computes a global sum efficiently.', model: '<p>“MPI processes have <b>separate memories</b> and run the same program (<b>SPMD</b>). Each gets its <b>rank</b> and the <b>size</b> of MPI_COMM_WORLD and works on its share, for example local_n = n/p trapezoids starting at a + rank·local_n·h. To combine results, a naive loop has rank 0 call <b>MPI_Recv</b> p − 1 times, which costs p − 1 message latencies. <b>MPI_Reduce</b> uses a tree instead: in each round half the remaining ranks send to a partner, so the sum reaches rank 0 in ⌈log₂ p⌉ rounds. For 5, 2, −1, −3, 6, 5, −7, 2 that is three rounds to 9. If every rank needs the answer, <b>MPI_Allreduce</b> uses a butterfly with the same number of rounds. Collectives must be called by every process in the same order, and point-to-point sends should be ordered so that large blocking sends cannot deadlock.”</p>', checklist: ['Distributed memory', 'SPMD, rank, size', 'Local work', 'Naive cost', 'Tree reduce', 'Allreduce butterfly', 'Deadlock caution'] },
    M: {
      myths: [['MPI_Send always returns immediately.', 'It may block above the cutoff.', ''], ['Collectives use tags.', 'Matched by order.', ''], ['Tree reduce uses fewer messages than naive.', 'Same p − 1 messages, fewer rounds.', ''], ['Processes can read each other’s variables.', 'Memory is private.', ''], ['Only rank 0 needs to call MPI_Reduce.', 'Every rank must call it.', '']],
      sheet: { def: 'Message passing between processes with private memories.', flow: 'Init → rank/size → distribute → compute → Reduce/Allreduce → Finalize', points: ['Send/Recv match on comm, source, tag.', 'Recv blocks; Send may.', 'Tree sum: ⌈log₂ p⌉ rounds.', 'Butterfly: all get result.', 'Block, cyclic, block-cyclic.', 'Cost ≈ rounds·(α + βm).'], keywords: ['rank', 'communicator', 'Reduce', 'Allreduce'], formula: 'T ≈ ⌈log₂ p⌉ (α + βm)' }
    }
  });
})();
