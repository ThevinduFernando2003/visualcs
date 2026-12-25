/* VisualCS content — logical time: the happened-before relation and concurrency, Lamport's logical clocks (increment, timestamp, max + 1 on receive), the clock-adjustment example with drifting processes, total ordering by (timestamp, process id) and totally ordered multicast for replicas, vector clocks and how they capture causality, comparing vector timestamps, and causally ordered multicast delivery (sections A–M). Simulation: js/viz/logical-clocks.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Causal delivery at process k of a message from j with vector timestamp ts: ts[j] = VC[j] + 1 and ts[i] ≤ VC[i] for i ≠ j. */
  const canDeliver = (ts, vc, j) => ts.every((x, i) => i === j ? x === vc[i] + 1 : x <= vc[i]);

  VCS.defineTopic('logical-clocks', {
    tagline: 'Processes rarely need the real time, only the <b>order</b> of events. <b>Lamport clocks</b> give every event a number so that if a → b then L(a) < L(b); on receive, L = max(L, ts) + 1. <b>Vector clocks</b> go further: a → b exactly when V(a) < V(b), so they also reveal which events are <b>concurrent</b>.',
    A: {
      what: '<p>The <b>happened-before</b> relation → orders events without clocks: (1) if a and b occur in the same process and a comes first, a → b; (2) if a sends a message and b receives it, a → b; (3) it is transitive. Events with neither a → b nor b → a are <b>concurrent</b> (a ∥ b). This is a <b>partial order</b>.</p><p>A <b>Lamport clock</b> is a counter Cᵢ per process: increment before each event; attach Cᵢ to every message sent; on receipt set Cⱼ = max(Cⱼ, ts(m)) and then increment. This guarantees a → b ⇒ C(a) < C(b), but <b>not</b> the converse: C(a) < C(b) does not mean a caused b. Breaking ties by process id gives a <b>total order</b> (C, id) that every process agrees on. <b>Totally ordered multicast</b> uses it to keep replicas consistent: each update is multicast with its timestamp and acknowledged; a process delivers the message at the head of its queue once it has acknowledgements from all others, so every replica applies “add 100” and “add 1 % interest” in the same order. Tanenbaum’s example of three processes ticking 6, 8 and 10 shows the rule at work: a message sent at 60 arrives at a clock reading 56, so the receiver jumps to 61.</p><p>A <b>vector clock</b> VCᵢ has one entry per process. Process i increments VCᵢ[i] before each event and sends the whole vector; the receiver takes the component-wise <b>maximum</b> and then increments its own entry. Then VC(a) &lt; VC(b) (every entry ≤ and at least one &lt;) <b>if and only if</b> a → b, so two events are concurrent exactly when neither vector is ≤ the other. <b>Causally ordered multicast</b> delivers a message from j at process k only when ts(m)[j] = VCₖ[j] + 1 (it is the next message from j) and ts(m)[i] ≤ VCₖ[i] for every other i (k has seen everything j had seen).</p>',
      why: 'Replicated databases, version control, chat systems and debuggers all need to know what could have caused what. Vector clocks (and their relatives, version vectors) detect conflicting concurrent updates in systems like Dynamo and Riak.',
      problem: 'Agree on the order of events across processes that have no common clock.',
      where: 'Replicated state machines, distributed debugging and tracing, Dynamo-style version vectors, collaborative editing, causal messaging, mutual exclusion (Ricart–Agrawala).',
      happens: 'Each process ticks on every event → stamps outgoing messages → on receipt merges (max) and ticks → compare timestamps to order events or detect concurrency.',
      model: '<b>Email threads:</b> you can only reply to a message after reading it, so the reply “happened after” it. Two people writing to the group at the same time, without seeing each other’s message, are concurrent: neither caused the other. Numbering replies (Lamport) gives an order everyone can agree on, but only listing who had read what (vector) tells you which messages were truly independent.',
      outcomes: ['Apply the happened-before relation.', 'Compute Lamport timestamps.', 'Explain why Lamport clocks cannot detect concurrency.', 'Build a total order with process ids.', 'Compute and compare vector timestamps.', 'Decide causal delivery of a multicast.']
    },
    B: {
      title: 'The two bank replicas that disagreed',
      story: 'A bank kept an account in two cities. A customer in one city deposited 100 into an account holding 1000 while, at the same moment, head office in the other city added 1 % interest. Each replica applied its local update first. One computed (1000 + 100) × 1.01 = 1111, the other 1000 × 1.01 + 100 = 1110. With <b>totally ordered multicast</b> each update carries a Lamport timestamp, and ties are broken by process id. Both replicas queue the updates, wait for acknowledgements and apply them in the same (timestamp, id) order, so both reach the same balance. Later, the engineers added a chat feature for support staff and noticed replies appearing before the questions they answered. They switched to vector clocks and delivered a reply only after the question it depended on, which is causal delivery.',
      life: [['✉️', 'Email replies', 'Happened-before.'], ['🎫', 'Ticket numbers', 'Total order.'], ['📚', 'Who read what', 'Vector clocks.'], ['🏦', 'Two branches', 'Replica consistency.'], ['💬', 'Group chat', 'Causal delivery.']],
      tech: [['Dynamo / Riak', 'Version vectors', ''], ['Git', 'Commit DAG = happened-before', ''], ['Raft logs', 'Total order', ''], ['Distributed tracing', 'Causality', '']],
      map: [['Reply to an email', 'Receive event', ''], ['Ticket number', 'Lamport timestamp', ''], ['Branch number', 'Process id (tie-break)', ''], ['“Read up to” list', 'Vector timestamp', ''], ['Hold a reply', 'Causal delivery', '']],
      reality: 'Vector clocks grow with the number of processes, so large systems prune them, use dotted version vectors, or use hybrid logical clocks that combine physical time with a Lamport counter.'
    },
    C: {
      intro: 'Two clocks, two strengths of guarantee.',
      math: `<div class="formula">Lamport: event → Cᵢ += 1 &nbsp;·&nbsp; send: ts(m) = Cᵢ &nbsp;·&nbsp; receive: Cⱼ = max(Cⱼ, ts(m)) + 1 &nbsp;·&nbsp; a → b ⇒ C(a) &lt; C(b)</div>
        <div class="formula">Vector: VCᵢ[i] += 1 &nbsp;·&nbsp; receive: VCⱼ = max(VCⱼ, ts(m)) component-wise, then VCⱼ[j] += 1 &nbsp;·&nbsp; a → b ⇔ VC(a) &lt; VC(b)</div>
        <div class="formula">causal delivery of m from j at k: ts(m)[j] = VCₖ[j] + 1 and ts(m)[i] ≤ VCₖ[i] for i ≠ j</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From order to causality', desc: 'Each step strengthens the guarantee.',
        nodes: [['h', 20, 70, 220, 60, 'Happened-before', 'partial order →', 'blue'], ['l', 300, 70, 220, 60, 'Lamport clock', 'a → b ⇒ L(a) < L(b)', 'purple'], ['t', 580, 10, 220, 60, 'Total order', '(L, process id)', 'amber'], ['v', 580, 130, 220, 60, 'Vector clock', 'a → b ⇔ V(a) < V(b)', 'green'], ['c', 860, 130, 220, 60, 'Causal multicast', 'deliver when ready', 'green'], ['o', 860, 10, 220, 60, 'Total-order multicast', 'replicas agree', 'amber']],
        edges: [['h', 'l', ''], ['l', 't', ''], ['l', 'v', ''], ['t', 'o', ''], ['v', 'c', '']]
      },
      legend: [['purple', 'Scalar timestamps'], ['green', 'Vector timestamps'], ['amber', 'Ordering for replicas']]
    },
    D: {
      intro: 'Step through three processes exchanging messages and watch the Lamport and vector clocks update, see the classic 6, 8, 10 clock-adjustment example, compare vector timestamps, order events totally, and test causal delivery. The slider changes how fast the middle process ticks in the adjustment example.',
      whatif: 'L(f) = 5 and L(i) = 6. Did f happen before i?',
      reality: 'Real systems keep only what they must: Lamport timestamps for total order, version vectors per data item for conflict detection.'
    },
    E: [
      ['Happened-before', 'Same process, send→receive, transitivity.', 'Partial order.', 'a → b, a ∥ g', 'Events', 'Order', 'Lamport.'],
      ['Lamport clocks', 'Increment, stamp, max + 1.', 'Consistent with →.', 'L = max(L, ts) + 1', 'Messages', 'Timestamps', 'Adjustment.'],
      ['Clock adjustment', 'Processes at 6, 8, 10.', 'Receiver jumps ahead.', '56 → 61', 'Rates', 'Adjusted clocks', 'Total order.'],
      ['Total order', 'Tie-break by id.', 'Replicas agree.', '(L, id)', 'Timestamps', 'Sequence', 'Vectors.'],
      ['Vector clocks', 'One entry per process.', 'Captures causality.', '[2, 3, 0] ∥ [2, 2, 3]', 'Vectors', 'Concurrency', 'Causal delivery.'],
      ['Causal multicast', 'Deliver when ready.', 'Replies after questions.', 'ts[j] = VC[j] + 1', 'Messages', 'Delivery', 'Done.']
    ],
    F: [
      { term: 'Happened-before', alias: ['happened-before', 'happened before', 'happens-before', 'causality', 'causal order', 'partial order', 'potential causality'], def: 'a → b if a precedes b in one process, a is a send and b its receive, or by transitivity.', purpose: 'Order events without physical time.', how: 'Follow process lines and message arrows.', example: 'b (send m1) → d (receive m1).', related: 'Concurrency', deep: '<p>It captures potential causality: a could have influenced b.</p>' },
      { term: 'Concurrent events', alias: ['concurrent', 'concurrent events', 'concurrency', 'independent events', 'parallel events'], def: 'Events with neither a → b nor b → a.', purpose: 'Identify independent updates and conflicts.', how: 'Vector timestamps incomparable.', example: 'f = [2, 3, 0] and i = [2, 2, 3].', related: 'Vector clock', deep: '<p>Concurrent writes to the same item are conflicts that the application must resolve.</p>' },
      { term: 'Lamport clock', alias: ['lamport clock', 'lamport clocks', 'lamport timestamp', 'logical clock', 'logical clocks', 'scalar clock'], def: 'A counter per process: increment per event, stamp messages, max + 1 on receive.', purpose: 'Timestamps consistent with happened-before.', how: 'Cⱼ = max(Cⱼ, ts) + 1.', example: 'Receive at 56 a message stamped 60 → 61.', related: 'Total order', deep: '<p>C(a) &lt; C(b) does not imply a → b, so Lamport clocks cannot detect concurrency.</p>' },
      { term: 'Total order', alias: ['total order', 'total ordering', 'tie-break', 'tie breaking', 'process id'], def: 'Order by (timestamp, process id), so every pair of events is ordered the same way everywhere.', purpose: 'Agreement among replicas.', how: 'Compare L, then id.', example: 'a (1, P0) before g (1, P2).', related: 'Totally ordered multicast', deep: '<p>The total order is arbitrary between concurrent events but identical at every process.</p>' },
      { term: 'Totally ordered multicast', alias: ['totally ordered multicast', 'total order multicast', 'atomic broadcast', 'replicated state machine'], def: 'Multicast where every process delivers all messages in the same order.', purpose: 'Keep replicas consistent.', how: 'Timestamp, queue, acknowledge; deliver the head once all have acknowledged.', example: 'Deposit and interest applied in the same order at both replicas.', related: 'Lamport clock', deep: '<p>It assumes reliable FIFO channels; consensus protocols achieve it with failures.</p>' },
      { term: 'Vector clock', alias: ['vector clock', 'vector clocks', 'vector timestamp', 'version vector'], def: 'A vector of counters, one per process, merged by component-wise max.', purpose: 'Exactly capture happened-before.', how: 'Increment own entry; max on receive.', example: 'c = [3, 2, 3].', related: 'Concurrency', deep: '<p>V(a) &lt; V(b) iff every entry ≤ and at least one &lt;; this holds iff a → b.</p>' },
      { term: 'Causally ordered multicast', alias: ['causal multicast', 'causally ordered multicast', 'causal delivery', 'causal ordering'], def: 'Deliver a message only after all messages that causally precede it.', purpose: 'Replies never before questions.', how: 'ts[j] = VC[j] + 1 and ts[i] ≤ VC[i] otherwise.', example: 'Hold a reply until the question arrives.', related: 'Vector clock', deep: '<p>Weaker and cheaper than total order: concurrent messages may be delivered in different orders.</p>' }
    ],
    G: function () {
      const D = VCS.ds, ev = D.clocks(D.TRACE), names = Object.keys(ev);
      const conc = []; names.forEach((x, i) => names.slice(i + 1).forEach(y => { if (D.vcompare(ev[x].V, ev[y].V) === 'concurrent') conc.push(x + y); }));
      const dr = D.drifting(), cd = [canDeliver([1, 1, 0], [0, 0, 0], 1), canDeliver([1, 1, 0], [1, 0, 0], 1), canDeliver([0, 2, 0], [1, 0, 0], 1)];
      return {
        intro: 'Three processes: P0 does a, b (send m1 to P1), c (receive m3). P1 does d (receive m1), e (send m2 to P2), f. P2 does g, h (receive m2), i (send m3 to P0).',
        steps: [
          ['Lamport timestamps', `<div class="calc">${names.map(x => `${x}: ${ev[x].L}`).join(' · ')}</div>`],
          ['Receive rule at h', `<div class="calc">P2 had 1; m2 carries 4 → max(1, 4) + 1 = ${ev.h.L}</div>`],
          ['Vector timestamps', `<div class="calc">${names.map(x => `${x}: [${ev[x].V.join(', ')}]`).join(' · ')}</div>`],
          ['Concurrent pairs', `<div class="calc">${conc.join(', ')} (${conc.length} pairs)</div>`],
          ['Lamport cannot tell', `<div class="calc">L(f) = ${ev.f.L} &lt; L(i) = ${ev.i.L}, yet f vs i: ${D.vcompare(ev.f.V, ev.i.V)}</div>`],
          ['Total order (L, id)', `<div class="calc">${D.totalOrder(ev).join(' → ')}</div>`],
          ['Clock adjustment (rates 6, 8, 10)', `<div class="calc">${dr.adj.map(([p, t, was, now]) => `P${p + 1} at tick ${t}: ${was} → ${now}`).join(' · ')}</div>`],
          ['Causal delivery at P2', `<div class="calc">m from P1 with [1, 1, 0], P2 has [0, 0, 0]: ${cd[0]} · after P0’s message [1, 0, 0]: ${cd[1]} · [0, 2, 0] when P2 has seen none from P1: ${cd[2]}</div>`]
        ],
        result: `<p>c has the largest timestamp, ${ev.c.L}, and vector [${ev.c.V.join(', ')}]. ${conc.length} pairs of events are concurrent.</p>`,
        interpret: 'Lamport numbers order everything consistently with causality, but only vectors can prove that two events were independent.',
        tryit: ['Compare [2, 1, 0] and [1, 2, 0].', '<div class="calc"><span class="hl">concurrent</span></div>'],
        verify: { L: names.map(x => ev[x].L), V: names.map(x => ev[x].V.join('')), conc, total: D.totalOrder(ev).join(''), adj: dr.adj, cd }
      };
    },
    H: {
      tables: [
        { title: 'Lamport vs vector clocks', head: ['', 'Lamport', 'Vector'], rows: [['Size', 'One integer', 'n integers'], ['a → b ⇒', 'L(a) < L(b)', 'V(a) < V(b)'], ['Converse holds?', 'No', 'Yes'], ['Detects concurrency', 'No', 'Yes'], ['Total order', 'With id tie-break', 'Not directly']] },
        { title: 'Comparing vectors', head: ['Condition', 'Meaning'], rows: [['All ≤ and one <', 'a → b'], ['All ≥ and one >', 'b → a'], ['All equal', 'Same event'], ['Some <, some >', 'Concurrent']] },
        { title: 'Multicast orderings', head: ['Ordering', 'Guarantee', 'Mechanism'], rows: [['FIFO', 'Per-sender order', 'Sequence numbers'], ['Causal', 'Causes before effects', 'Vector timestamps'], ['Total', 'Same order everywhere', 'Lamport + acks or sequencer']] }
      ],
      choose: { options: ['Lamport clock', 'Vector clock', 'Physical clock'], questions: [['All replicas must apply updates in one agreed order', [3, 1, 0], [1, 0, 0], 'Total order with tie-break.'], ['Detect whether two writes conflicted', [0, 3, 0], [0, 1, 0], 'Concurrency detection.'], ['Show the wall-clock time of a log line', [0, 0, 3], [0, 0, 1], 'Real time needed.']] }
    },
    I: {
      adv: [['No clock synchronisation needed', 'Pure counters.'], ['Lamport is tiny', 'One integer.'], ['Vectors capture causality exactly', 'Conflict detection.'], ['Enable total and causal multicast', 'Replica consistency.']],
      dis: [['Lamport loses concurrency', 'One-way implication.'], ['Vectors grow with n', 'Overhead.'], ['No relation to real time', 'Cannot answer “when”.']],
      lim: [['Assumes reliable messages', 'Lost messages break waiting.'], ['Dynamic membership', 'Vector size changes.'], ['Totally ordered multicast without failures', 'Needs consensus otherwise.']],
      apps: [['Replicated databases', ''], ['Version control', ''], ['Chat and collaboration', ''], ['Distributed debugging', '']]
    },
    J: {
      defs: [['Happened-before', `${kw('Same-process order')}, ${kw('send before receive')}, and transitivity.`], ['Concurrent', `Neither ${kw('a → b')} nor b → a.`], ['Vector clock', `A ${kw('vector of counters')} merged by component-wise max.`]],
      two: [['State the Lamport receive rule.', `<p>${kw('max(local, ts) + 1')}.</p>`], ['Why can’t Lamport clocks detect concurrency?', '<p>L(a) &lt; L(b) does not imply a → b.</p>'], ['When is a message causally deliverable?', '<p>It is the next from j and k has seen everything j had.</p>']],
      five: [['Compute Lamport and vector timestamps for a three-process trace.', '<p>a 1, g 1, b 2, d 3, e 4, h 5, f 5, i 6, c 7; vectors as shown.</p>'], ['Explain totally ordered multicast with the bank example.', '<p>Deposit and interest applied in (L, id) order everywhere.</p>']],
      ten: [['Compare Lamport and vector clocks, with a trace, concurrency analysis and the multicast orderings they enable.', '<p>Full answer.</p>']],
      numerical: [['Clock 56 receives ts 60?', '<div class="calc"><span class="hl">61</span></div>'], ['VC [2, 1, 0] receives [0, 3, 1] at P0?', '<div class="calc">max → [2, 3, 1], tick → <span class="hl">[3, 3, 1]</span></div>'], ['[2, 3, 0] vs [2, 2, 3]?', '<div class="calc"><span class="hl">concurrent</span></div>']],
      marks: '<ul class="mb-0"><li>Happened-before: 2.</li><li>Lamport trace and total order: 4.</li><li>Vector clocks and concurrency: 4.</li></ul>',
      keywords: ['happened-before', 'partial order', 'concurrent', 'Lamport clock', 'max + 1', 'timestamp', 'total order', 'process id tie-break', 'totally ordered multicast', 'acknowledgement', 'vector clock', 'component-wise max', 'causality', 'causal multicast', 'FIFO order']
    },
    K: [
      { t: 'num', q: 'A process’s Lamport clock reads 56 when a message stamped 60 arrives. New value?', a: 61, tol: 0, why: 'max(56, 60) + 1.' },
      { t: 'num', q: 'In the trace, Lamport timestamp of c (receive m3 stamped 6, local clock 2)?', a: 7, tol: 0, why: 'max(2, 6) + 1.' },
      { t: 'mcq', q: 'Vector timestamps [2, 3, 0] and [2, 2, 3] are…', o: ['Concurrent', 'First happened before second', 'Second happened before first', 'Equal'], a: 0, why: 'Some entries larger, some smaller.', no: [null, 'Third entry 0 < 3 but second 3 > 2.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: if L(a) < L(b) then a happened before b.', a: false, why: 'Only the converse direction holds.' },
      { t: 'tf', q: 'True or false: V(a) < V(b) if and only if a → b.', a: true, why: 'Vector clocks characterise causality.' },
      { t: 'fill', q: 'To make Lamport timestamps a total order, ties are broken by the ____ id.', a: ['process'], why: '(L, id).' },
      { t: 'match', q: 'Match the ordering to its mechanism.', o: [['FIFO', 'Per-sender sequence numbers'], ['Causal', 'Vector timestamps'], ['Total', 'Lamport timestamps + acknowledgements'], ['Happened-before', 'Process order and messages']], why: 'Orderings.' },
      { t: 'scn', q: 'Two replicas apply “+100” and “×1.01” in different orders and disagree. Fix?', o: ['Totally ordered multicast', 'Faster network', 'Physical clocks only', 'FIFO channels only'], a: 0, why: 'Same order everywhere.', no: [null, 'Does not order.', 'Drift and ties.', 'Different senders.'] },
      { t: 'order', q: 'Order the Lamport receive steps.', o: ['Message m arrives with ts(m)', 'Set C = max(C, ts(m))', 'Increment C', 'Deliver m to the application'], why: 'Adjust then tick.' },
      { t: 'mcq', q: 'P2 has VC [0, 0, 0]; a message from P1 has [1, 1, 0]. Causal delivery?', o: ['Wait: P0’s first message is missing', 'Deliver now', 'Discard', 'Deliver and reset'], a: 0, why: 'ts[0] = 1 > 0.', no: [null, 'Would break causality.', 'Never discard.', 'No.'] }
    ],
    L: { scenario: 'Compare Lamport and vector clocks.', model: '<p>“<b>Happened-before</b> orders events by process order and send → receive, transitively; events with no path either way are <b>concurrent</b>. A <b>Lamport clock</b> increments on each event, stamps messages and on receipt takes <b>max(local, ts) + 1</b>, so a → b implies L(a) &lt; L(b). In the trace a = 1, b = 2, d = 3, e = 4, h = max(1, 4) + 1 = 5, f = 5, i = 6, c = 7. Breaking ties by process id gives a <b>total order</b>, which <b>totally ordered multicast</b> uses to keep replicas consistent. But L(f) = 5 &lt; L(i) = 6 although f and i are unrelated, so Lamport clocks cannot detect concurrency. A <b>vector clock</b> keeps one entry per process and merges by component-wise max: f = [2, 3, 0] and i = [2, 2, 3] are incomparable, proving they are concurrent. Vectors also enable <b>causal multicast</b>: deliver from j only when ts[j] = VC[j] + 1 and all other entries ≤ VC.”</p>', checklist: ['Happened-before', 'Lamport rules', 'Worked trace', 'Total order', 'Limitation', 'Vector clocks', 'Causal delivery'] },
    M: {
      myths: [['Lamport clocks show causality both ways.', 'Only a → b ⇒ L(a) < L(b).', ''], ['Concurrent means same time.', 'It means causally unrelated.', ''], ['Vector clocks give a total order.', 'They give a partial order.', ''], ['Logical clocks need NTP.', 'They are counters.', ''], ['Causal = total order.', 'Total is stronger.', '']],
      sheet: { def: 'Counters that order events consistently with causality.', flow: '→ relation → Lamport → total order → vectors → causal delivery', points: ['Tick before each event.', 'Receive: max + 1.', 'Total order: (L, id).', 'Vectors: component-wise max.', 'V(a) < V(b) ⇔ a → b.', 'Causal: next from j and nothing missing.'], keywords: ['happened-before', 'Lamport', 'vector', 'concurrent'], formula: 'C = max(C, ts) + 1' }
    }
  });
})();
