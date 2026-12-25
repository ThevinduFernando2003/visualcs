/* VisualCS content — replication trade-offs: the CAP theorem (consistency, availability, partition tolerance), CP vs AP choices during a partition, split brain and majority quorums, strong, weak and eventual consistency, PACELC (latency vs consistency when there is no partition), and quorum-based replication with read and write quorums (R + W > N, W > N/2), stale-read probability and quorum availability (sections A–M). Simulation: js/viz/cap-quorums.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('cap-quorums', {
    tagline: 'When the network <b>partitions</b>, a replicated system must choose: refuse some requests to stay <b>consistent</b> (CP) or answer everything and risk stale data (AP). That is <b>CAP</b>. <b>Quorums</b> make the choice tunable: with N replicas, reads from R and writes to W always overlap when <b>R + W &gt; N</b>, and two writes always overlap when <b>W &gt; N/2</b>.',
    A: {
      what: '<p>The <b>CAP theorem</b> (conjectured by Brewer in 2000, proved by Gilbert and Lynch in 2002) says a distributed data store cannot simultaneously guarantee <b>Consistency</b> (every read sees the most recent write, as if there were one copy), <b>Availability</b> (every request to a non-failed node gets a non-error response) and <b>Partition tolerance</b> (the system keeps working when messages between nodes are lost). Partitions happen in any real network, so the real choice is made <b>during a partition</b>: a <b>CP</b> system refuses or delays requests on the side that cannot reach a majority, while an <b>AP</b> system keeps answering on both sides and reconciles later. If both sides of a partition keep accepting writes as if each were the whole system, you get <b>split brain</b>. Requiring a <b>majority</b> quorum prevents it, because only one side can hold more than half the nodes.</p><p>Consistency comes in strengths. <b>Strong</b> consistency makes every read return the latest write. <b>Weak</b> consistency gives no such promise. <b>Eventual</b> consistency promises that if updates stop, all replicas converge. <b>PACELC</b> extends CAP: if there is a Partition, choose Availability or Consistency; Else, choose Latency or Consistency, because even without failures, waiting for replicas to agree costs time. Gifford’s <b>quorum-based protocol</b> makes this concrete. With N replicas, a write must reach a <b>write quorum</b> W and a read must ask a <b>read quorum</b> R and take the copy with the highest version. R + W &gt; N guarantees every read quorum overlaps every write quorum (no stale reads), and W &gt; N/2 guarantees two writes overlap (no conflicting concurrent writes). ROWA (R = 1, W = N) gives fast reads but a write needs every replica up.</p>',
      why: 'Every replicated database (Cassandra, DynamoDB, MongoDB, Spanner) makes this choice, often per request. Banks, shopping carts and social feeds pick differently, and getting it wrong means either lost money or lost sales.',
      problem: 'Decide what a replicated system does when replicas cannot talk to each other, and how many replicas each read and write must touch.',
      where: 'Distributed databases, key-value stores, configuration services (etcd, ZooKeeper), DNS, shopping carts, banking ledgers, multi-region deployments.',
      happens: 'Client writes → coordinator sends to replicas → waits for W acknowledgements → read asks R replicas → returns the highest version. During a partition: majority side continues, minority side refuses (CP) or answers stale (AP).',
      model: '<b>Two bank branches with a broken phone line:</b> a customer withdraws everything at one branch, then walks to the other. If the second branch pays out too (available), the bank loses money. If it refuses until the line is fixed (consistent), the customer is annoyed. A bank chooses consistency; an online shop’s “add to cart” chooses availability and merges carts later.',
      outcomes: ['State the three CAP properties.', 'Explain why the choice is CP or AP during a partition.', 'Explain split brain and majority quorums.', 'Distinguish strong, weak and eventual consistency.', 'Apply PACELC.', 'Check quorum rules and compute stale-read probability.']
    },
    B: {
      title: 'The bank that chose consistency',
      story: 'A bank replicated each account on five servers in two data centres: three in one city, two in the other. A fibre cut split them. The three-server side still had a majority, so it kept accepting deposits and withdrawals. The two-server side could not reach a majority, so it refused writes and told customers to try again, which is CP behaviour. A colleague asked why not answer from the local copy. Because a customer could withdraw the full balance on both sides, the bank’s balance would be inconsistent, and there would be no correct way to merge. The bank used N = 5, W = 3, R = 3: 3 + 3 &gt; 5, so every read overlaps the last write, and 3 &gt; 2.5, so two writes cannot both succeed on disjoint replicas. The shop next door replicated shopping carts with W = 1, R = 1 instead. During the same partition carts stayed available, and the two versions of a cart were merged afterwards.',
      life: [['🏦', 'Bank branches', 'Consistency first.'], ['🛒', 'Shopping cart', 'Availability first.'], ['📞', 'Cut phone line', 'Partition.'], ['🗳️', 'Majority vote', 'Quorum.'], ['🧠', 'Two bosses', 'Split brain.']],
      tech: [['Cassandra / DynamoDB', 'Tunable R and W', ''], ['Spanner', 'CP with TrueTime', ''], ['etcd / ZooKeeper', 'Majority quorums', ''], ['MongoDB', 'Write concern majority', '']],
      map: [['Branch', 'Replica', ''], ['Cut line', 'Partition', ''], ['Majority of branches', 'Write quorum', ''], ['Refusing service', 'CP', ''], ['Merging carts', 'AP reconciliation', '']],
      reality: 'Partitions are rare, so most of the time the real trade-off is the “else” in PACELC: waiting for more replicas costs latency on every request.'
    },
    C: {
      intro: 'Overlap conditions and probabilities.',
      math: `<div class="formula">no stale reads: R + W &gt; N &nbsp;·&nbsp; no write–write conflicts: W &gt; N/2</div>
        <div class="formula">P(read misses the new value) = C(N − W, R) / C(N, R) &nbsp;(random replicas)</div>
        <div class="formula">quorum available: Σ<sub>i=q..N</sub> C(N, i) pⁱ (1 − p)<sup>N−i</sup> &nbsp;·&nbsp; partition side of size a continues if a &gt; N/2</div>`,
      diagram: {
        w: 1100, h: 200, title: 'CAP during a partition', desc: 'Pick which property to give up while the network is split.',
        nodes: [['p', 20, 70, 220, 60, 'Partition happens', 'messages lost', 'red'], ['cp', 320, 10, 260, 60, 'CP: refuse on minority side', 'consistent, not available', 'blue'], ['ap', 320, 130, 260, 60, 'AP: answer everywhere', 'available, may be stale', 'amber'], ['q', 660, 10, 220, 60, 'Majority quorum', 'no split brain', 'green'], ['r', 660, 130, 220, 60, 'Reconcile later', 'eventual consistency', 'green'], ['h', 920, 70, 170, 60, 'Partition heals', 'resume', 'purple']],
        edges: [['p', 'cp', ''], ['p', 'ap', ''], ['cp', 'q', ''], ['ap', 'r', ''], ['q', 'h', ''], ['r', 'h', '']]
      },
      legend: [['blue', 'Consistency first'], ['amber', 'Availability first'], ['green', 'Mechanism']]
    },
    D: {
      intro: 'Split five replicas with a partition and see which side may continue, compare CP and AP answers for the bank, check quorum settings and stale-read probabilities, and see where common databases sit in PACELC. The sliders set N, R and W.',
      whatif: 'With N = 5, R = 2, W = 3, can a read miss the latest write?',
      reality: 'Sloppy quorums and hinted handoff (Dynamo) keep writes available during failures by writing to stand-in nodes, which weakens the overlap guarantee.'
    },
    E: [
      ['CAP', 'Consistency, availability, partition tolerance.', 'Pick under partition.', 'C, A, P', 'Partition', 'CP or AP', 'Split brain.'],
      ['Split brain & majority', 'Only one side has > N/2.', 'No two leaders.', '3 | 2', 'Sides', 'Who continues', 'Consistency models.'],
      ['Consistency models', 'Strong, weak, eventual.', 'Guarantees.', 'Read your writes', 'Replicas', 'Convergence', 'PACELC.'],
      ['PACELC', 'Else: latency vs consistency.', 'Normal operation.', 'PA/EL, PC/EC', 'Systems', 'Classes', 'Quorums.'],
      ['Quorums', 'R + W > N, W > N/2.', 'Overlap.', 'N = 5, R = 3, W = 3', 'N, R, W', 'Valid?', 'Probability.'],
      ['Stale reads & availability', 'Chance of missing.', 'Tuning.', 'C(N − W, R)/C(N, R)', 'N, R, W, p', 'Risk', 'Done.']
    ],
    F: [
      { term: 'CAP theorem', alias: ['cap', 'cap theorem', 'brewer', 'brewers theorem', 'consistency availability partition tolerance'], def: 'A distributed store cannot guarantee consistency, availability and partition tolerance at once.', purpose: 'Frame replication trade-offs.', how: 'Under a partition, choose C or A.', example: 'A bank chooses CP.', related: 'PACELC', deep: '<p>Proved by Gilbert and Lynch (2002) for linearizable consistency in an asynchronous network.</p>' },
      { term: 'Partition tolerance', alias: ['partition', 'network partition', 'partition tolerance', 'split brain', 'split-brain'], def: 'Continuing to operate when the network splits nodes into groups that cannot communicate.', purpose: 'Unavoidable in practice.', how: 'Majority side continues; minority waits (CP) or serves (AP).', example: 'Fibre cut between data centres.', related: 'Quorum', deep: '<p>Split brain: both sides believe they are the whole system and accept conflicting writes.</p>' },
      { term: 'CP and AP systems', alias: ['cp', 'ap', 'cp system', 'ap system', 'consistent and partition tolerant', 'available and partition tolerant'], def: 'CP gives up availability during partitions; AP gives up consistency.', purpose: 'Classify systems.', how: 'Refuse vs answer stale.', example: 'etcd (CP), Cassandra default (AP).', related: 'CAP', deep: '<p>Many systems are tunable per operation, so CP/AP describes a configuration, not a product.</p>' },
      { term: 'Consistency models', alias: ['strong consistency', 'weak consistency', 'eventual consistency', 'linearizability', 'consistency model'], def: 'Strong: reads see the latest write. Weak: no guarantee. Eventual: replicas converge when updates stop.', purpose: 'State what readers can expect.', how: 'Synchronous vs asynchronous replication.', example: 'DNS is eventually consistent.', related: 'Quorum', deep: '<p>Session guarantees such as read-your-writes sit between eventual and strong.</p>' },
      { term: 'PACELC', alias: ['pacelc', 'latency vs consistency', 'pa/el', 'pc/ec'], def: 'If Partition: Availability vs Consistency; Else: Latency vs Consistency.', purpose: 'Include normal-case cost.', how: 'Classify as PA/EL, PC/EC, PA/EC, PC/EL.', example: 'DynamoDB PA/EL; Spanner PC/EC.', related: 'CAP', deep: '<p>Proposed by Abadi (2012).</p>' },
      { term: 'Quorum', alias: ['quorum', 'quorums', 'read quorum', 'write quorum', 'majority quorum', 'gifford', 'quorum-based protocol'], def: 'The number of replicas a read (R) or write (W) must contact.', purpose: 'Guarantee overlaps.', how: 'R + W > N and W > N/2.', example: 'N = 5, R = W = 3.', related: 'Majority', deep: '<p>Reads take the highest version number among the R replies.</p>' },
      { term: 'ROWA', alias: ['rowa', 'read one write all', 'read-one write-all'], def: 'R = 1, W = N: read any replica, write all.', purpose: 'Fast reads.', how: 'Special quorum.', example: 'N = 3, R = 1, W = 3.', related: 'Quorum', deep: '<p>One unavailable replica blocks every write.</p>' }
    ],
    G: function () {
      const D = VCS.ds, cfg = [[5, 3, 3], [5, 1, 5], [5, 2, 3], [12, 3, 10], [12, 7, 6], [5, 1, 1]].map(([N, R, W]) => [N, R, W, D.quorum(N, R, W).ok, D.stale(N, R, W)]);
      const av = [D.atLeast(0.95, 5, 3), D.atLeast(0.95, 5, 5), D.atLeast(0.95, 5, 1)], sp = D.partition(3, 2);
      return {
        intro: 'Quorum settings checked against R + W > N and W > N/2, with the chance a random read misses the latest write.',
        steps: [
          ['Settings (N, R, W)', `<div class="calc">${cfg.map(c => `(${c[0]}, ${c[1]}, ${c[2]}): ${c[3] ? 'valid' : 'invalid'}, stale ${c[4]}`).join('<br>')}</div>`],
          ['Partition 3 | 2', `<div class="calc">left continues: ${sp.left} · right continues: ${sp.right}</div>`],
          ['Write availability, p = 0.95 each', `<div class="calc">W = 3: ${av[0]} · W = 5 (ROWA): ${av[1]} · W = 1: ${av[2]}</div>`]
        ],
        result: `<p>N = 5 with R = W = 3 is valid and never stale; R = 2, W = 3 fails R + W &gt; N and a random read misses the write with probability ${cfg[2][4]}.</p>`,
        interpret: 'Larger quorums buy consistency at the cost of availability and latency: writing to all five replicas is up only ' + av[1] + ' of the time.',
        tryit: ['N = 3, R = 2, W = 2: valid?', '<div class="calc">4 &gt; 3 and 2 &gt; 1.5 → <span class="hl">valid</span></div>'],
        verify: { cfg, av, sp }
      };
    },
    H: {
      tables: [
        { title: 'PACELC classification', head: ['System', 'If partition', 'Else'], rows: VCS.ds.PACELC },
        { title: 'Quorum examples, N = 12', head: ['R', 'W', 'R + W > N', 'W > N/2', 'Verdict'], rows: [['3', '10', '✓', '✓', 'Correct'], ['7', '6', '✓', '✗', 'Write–write conflicts possible'], ['1', '12', '✓', '✓', 'ROWA'], ['2', '2', '✗', '✗', 'Stale reads and conflicts']] },
        { title: 'Consistency models', head: ['Model', 'Promise', 'Typical cost'], rows: [['Strong', 'Read sees latest write', 'Coordination on every write'], ['Eventual', 'Replicas converge if updates stop', 'Conflict resolution'], ['Weak', 'No guarantee', 'Cheapest']] }
      ],
      choose: { options: ['CP', 'AP'], questions: [['Account balances in a bank', [3, 0], [1, 0], 'Never pay out twice.'], ['A shopping cart', [0, 3], [0, 1], 'Merge carts later.'], ['A leader lock for a cluster', [3, 0], [1, 0], 'Two leaders is worse than none.'], ['Social media like counts', [0, 3], [0, 1], 'Slightly stale is fine.']] }
    },
    I: {
      adv: [['Clear vocabulary', 'Name the trade-off.'], ['Majority quorums', 'Prevent split brain.'], ['Tunable R, W', 'Per-request choices.'], ['Eventual consistency', 'High availability.']],
      dis: [['CP loses availability', 'Minority side stalls.'], ['AP needs reconciliation', 'Conflicts.'], ['Quorums add latency', 'Wait for the slowest of W.']],
      lim: [['CAP is binary', 'Real systems are in between.'], ['Assumes linearizability', 'Weaker models escape it.'], ['Correlated failures', 'Break availability estimates.']],
      apps: [['Banking ledgers', ''], ['Key-value stores', ''], ['Configuration services', ''], ['Shopping carts', '']]
    },
    J: {
      defs: [['CAP', `Cannot have ${kw('consistency')}, ${kw('availability')} and ${kw('partition tolerance')} together.`], ['Split brain', `Both sides of a partition ${kw('act as the whole system')}.`], ['Quorum', `Minimum replicas a ${kw('read or write')} must contact.`]],
      two: [['Why must a bank choose CP?', `<p>Serving stale balances could ${kw('pay out twice')}.</p>`], ['State Gifford’s quorum rules.', '<p>R + W &gt; N and W &gt; N/2.</p>'], ['What does PACELC add?', '<p>Without a partition, latency vs consistency.</p>']],
      five: [['Explain how majority quorums prevent split brain.', '<p>Only one side can have more than N/2 nodes.</p>'], ['Check N = 12 with (R, W) = (3, 10) and (7, 6).', '<p>First valid; second allows conflicting writes.</p>']],
      ten: [['A bank replicates accounts across two data centres. Using CAP, quorums and consistency models, explain what happens during a network partition.', '<p>Full answer.</p>']],
      numerical: [['N = 5, R = 2, W = 3: stale-read probability?', '<div class="calc">C(2, 2)/C(5, 2) = <span class="hl">0.1</span></div>'], ['5 replicas at 0.95: majority available?', '<div class="calc"><span class="hl">0.9988</span></div>'], ['Partition 3 | 2: who continues?', '<div class="calc"><span class="hl">the 3 side</span></div>']],
      marks: '<ul class="mb-0"><li>CAP and choice: 3.</li><li>Split brain and quorums: 4.</li><li>Consistency models / PACELC: 3.</li></ul>',
      keywords: ['CAP theorem', 'consistency', 'availability', 'partition tolerance', 'CP', 'AP', 'split brain', 'majority', 'strong consistency', 'eventual consistency', 'weak consistency', 'PACELC', 'latency', 'quorum', 'R + W > N', 'W > N/2', 'ROWA', 'version number', 'reconciliation']
    },
    K: [
      { t: 'num', q: 'N = 5, R = 2, W = 3. Probability a random read quorum misses all updated replicas?', a: 0.1, tol: 0.001, why: 'C(2, 2)/C(5, 2).' },
      { t: 'num', q: 'Smallest W with N = 7 that prevents write–write conflicts?', a: 4, tol: 0, why: 'W > 3.5.' },
      { t: 'mcq', q: 'N = 12, R = 7, W = 6. Problem?', o: ['Two writes can succeed on disjoint replicas', 'Reads can be stale', 'Nothing', 'Reads never succeed'], a: 0, why: 'W = 6 is not > 6.', no: [null, 'R + W = 13 > 12.', 'W fails.', 'No.'] },
      { t: 'tf', q: 'True or false: during a partition a CP system may refuse requests on the minority side.', a: true, why: 'Gives up availability.' },
      { t: 'tf', q: 'True or false: eventual consistency guarantees every read returns the latest write.', a: false, why: 'Only convergence when updates stop.' },
      { t: 'fill', q: 'When both sides of a partition accept writes as if they were the whole system, it is called split ____.', a: ['brain'], why: 'Split brain.' },
      { t: 'match', q: 'Match the system to its PACELC class.', o: [['DynamoDB, Cassandra', 'PA/EL'], ['Spanner', 'PC/EC'], ['MongoDB (default)', 'PA/EC'], ['PNUTS', 'PC/EL']], why: 'Abadi’s classification.' },
      { t: 'scn', q: 'A bank splits 3 | 2 across data centres. What should the 2-node side do with withdrawals?', o: ['Refuse until it reaches a majority', 'Accept from its local copy', 'Accept and email the customer', 'Forward to the other side (it cannot)'], a: 0, why: 'CP: avoid double withdrawal.', no: [null, 'Risk of paying twice.', 'Still inconsistent.', 'Partitioned.'] },
      { t: 'order', q: 'Order a quorum write and read.', o: ['Write sent to all replicas with a new version', 'Coordinator waits for W acknowledgements', 'Read asks R replicas', 'Return the value with the highest version'], why: 'Gifford’s protocol.' },
      { t: 'mcq', q: 'ROWA means…', o: ['R = 1, W = N', 'R = N, W = 1', 'R = W = majority', 'R + W = N'], a: 0, why: 'Read one, write all.', no: [null, 'Reverse.', 'Majority quorum.', 'Not enough.'] }
    ],
    L: { scenario: 'A bank replicates accounts across two data centres. What happens during a partition?', model: '<p>“The <b>CAP theorem</b> says a replicated store cannot guarantee <b>consistency</b>, <b>availability</b> and <b>partition tolerance</b> at once. Partitions happen, so during one the bank must choose. If both sides kept accepting withdrawals, a customer could empty the account twice, a <b>split brain</b>. So the bank chooses <b>CP</b>: with N = 5 replicas split 3 | 2, the side with a <b>majority</b> (3 &gt; 2.5) continues and the minority refuses writes until the partition heals. Using <b>quorums</b> R = W = 3, R + W = 6 &gt; 5 means every read overlaps the latest write, and W &gt; N/2 means two writes cannot succeed on disjoint replicas. An AP system such as a shopping cart would answer on both sides and reconcile later (eventual consistency). PACELC adds that, even without a partition, larger quorums cost latency.”</p>', checklist: ['CAP definition', 'Partition is inevitable', 'Split brain', 'Majority side', 'Quorum rules', 'AP contrast', 'PACELC'] },
    M: {
      myths: [['You pick any two of C, A, P.', 'P is not optional; choose C or A during P.', ''], ['AP systems are never consistent.', 'They converge eventually.', ''], ['R + W > N alone is enough.', 'Also need W > N/2.', ''], ['CAP is about latency.', 'PACELC adds latency.', ''], ['Both sides of a partition can be safe.', 'Only a majority side.', '']],
      sheet: { def: 'Consistency vs availability under partition; quorums tune it.', flow: 'Partition → CP or AP → majority → quorums → consistency model', points: ['C, A, P: choose under P.', 'Majority side only.', 'Strong, weak, eventual.', 'PACELC: else latency vs C.', 'R + W > N; W > N/2.', 'Stale = C(N − W, R)/C(N, R).'], keywords: ['CAP', 'quorum', 'split brain', 'eventual'], formula: 'R + W > N, W > N/2' }
    }
  });
})();
