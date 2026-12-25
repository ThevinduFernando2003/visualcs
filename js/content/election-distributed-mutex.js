/* VisualCS content — coordination by message passing: distributed mutual exclusion (centralised coordinator, decentralised voting, Ricart–Agrawala with Lamport timestamps, token ring) with message counts and delays, and leader election by the bully algorithm and the ring algorithm, including edge cases: simultaneous crashes, a recovering highest process and several initiators (sections A–M). Simulation: js/viz/election-distributed-mutex.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('election-distributed-mutex', {
    tagline: 'With no shared memory, processes take turns by <b>messages</b>. A coordinator grants a critical section in 3 messages; <b>Ricart–Agrawala</b> asks everyone, 2(N − 1) messages; a <b>token ring</b> passes permission around. If the coordinator dies, an <b>election</b> picks a new one: the <b>bully</b> algorithm lets the highest live id win, and the <b>ring</b> algorithm circulates the ids.',
    A: {
      what: '<p><b>Distributed mutual exclusion</b> must give at most one process the critical section (safety), eventually give it to every requester (liveness, no deadlock or starvation), and ideally grant in request order. In the <b>centralised</b> algorithm a coordinator queues requests: REQUEST, GRANT, RELEASE, so 3 messages per entry and 2 message delays before entry, but the coordinator is a single point of failure and a bottleneck. The <b>decentralised</b> (voting) algorithm replicates the resource coordinator n times and a process needs a majority m &gt; n/2 of votes, tolerating some coordinator crashes but risking low utilisation when many compete. In <b>Ricart–Agrawala</b> a process multicasts REQUEST(T, id) with its Lamport timestamp to all N − 1 others; a receiver replies OK at once if it neither holds nor wants the section, or if the request has the lower (T, id); otherwise it defers the reply until it leaves. The requester enters after N − 1 OKs, so 2(N − 1) messages per entry. Any crashed process blocks everyone, so N points of failure replace one. In the <b>token ring</b> a single token circulates; only the holder may enter. It uses 1 to ∞ messages per entry and 0 to N − 1 message delays, and the token can be lost.</p><p>Many algorithms need a <b>coordinator</b>, so when it fails the others must <b>elect</b> one: the live process with the highest id. In the <b>bully algorithm</b>, a process P that notices the coordinator is gone sends ELECTION to every higher id. Any live higher process replies OK (“I’ll take over”) and starts its own election. If nobody answers, P wins and sends COORDINATOR to all. A crashed coordinator that recovers simply starts an election, and since it has the highest id it bullies its way back. With the lowest process starting and all n alive it costs O(n²) messages. In the <b>ring algorithm</b> processes are logically ordered; the initiator sends an ELECTION message to its successor, skipping dead processes, and each process appends its id. When the message returns, the initiator picks the highest id and circulates a COORDINATOR message. With m live processes that is 2m messages; several simultaneous initiators each circulate a message, but all pick the same winner.</p>',
      why: 'Locks, leases and leaders are everywhere: one primary database replica, one scheduler, one writer to a file. Exam questions trace these algorithms through crashes, so knowing the edge cases matters.',
      problem: 'Let processes that share no memory take turns safely, and pick a new coordinator when the old one fails.',
      where: 'Lock services (ZooKeeper, etcd, Chubby), primary election in replicated databases, Kafka controller election, cluster schedulers, token-based networks.',
      happens: 'Request permission (coordinator, votes, all peers or token) → enter → release. If the coordinator times out → election → highest live id announced → requests resume.',
      model: '<b>A meeting with one microphone:</b> a chairperson can hand it out (centralised), everyone can ask the whole room (Ricart–Agrawala), or it can be passed around the table (token ring). When the chair leaves, the most senior person present takes over: juniors ask seniors, and whoever has nobody more senior answering announces “I’m chairing now” (bully).',
      outcomes: ['State the requirements of distributed mutual exclusion.', 'Compare four algorithms by messages, delay and failure.', 'Trace Ricart–Agrawala with timestamps.', 'Trace the bully algorithm and count messages.', 'Trace the ring algorithm.', 'Handle crashes and recoveries during an election.']
    },
    B: {
      title: 'When nodes 6 and 4 crashed together',
      story: 'A six-node cluster used the bully algorithm, with node 6 as coordinator. A rack failure took out nodes 6 and 4 in the same millisecond. Node 1 noticed first and sent ELECTION to 2, 3, 4, 5 and 6. Nodes 2, 3 and 5 replied OK; 4 and 6 stayed silent. Each of 2, 3 and 5 then ran its own election: 2 asked 3–6 and heard from 3 and 5; 3 asked 4–6 and heard from 5; 5 asked 6 and heard nothing. So 5 sent COORDINATOR to 1, 2 and 3. In total 13 ELECTION messages, 6 OKs and 3 COORDINATOR messages: 22 messages to discover what a ring election would have found in 2 × 4 = 8. An hour later node 6 rebooted. It did not wait to be told: it ran an election, nobody higher answered, and it announced itself coordinator again.',
      life: [['🎤', 'One microphone', 'Mutual exclusion.'], ['🙋', 'Asking the room', 'Ricart–Agrawala.'], ['🔁', 'Passing a talking stick', 'Token ring.'], ['👔', 'Most senior takes over', 'Bully.'], ['🗳️', 'Collecting names round a table', 'Ring election.']],
      tech: [['ZooKeeper / etcd', 'Locks and leader election', ''], ['Raft', 'Leader election with terms', ''], ['Kafka controller', 'Elected broker', ''], ['Chubby', 'Lock service', '']],
      map: [['Microphone', 'Critical section', ''], ['Chairperson', 'Coordinator', ''], ['Seniority', 'Process id', ''], ['“I’ll take over”', 'OK message', ''], ['Talking stick', 'Token', '']],
      reality: 'These algorithms assume reliable channels and accurate failure detection. Real systems use timeouts, terms or epochs and majority quorums (Raft, Paxos) so a slow leader cannot cause two leaders at once.'
    },
    C: {
      intro: 'Costs per critical-section entry and per election.',
      math: `<div class="formula">messages per entry: centralised 3 · Ricart–Agrawala 2(N − 1) · token ring 1 to ∞ · decentralised 2mk + m</div>
        <div class="formula">delay before entry (message times): 2 · 2(N − 1) · 0 to N − 1 · 2mk</div>
        <div class="formula">bully worst case (lowest starts, all alive): Σ(n − i) ELECTION + OKs + (n − 1) COORDINATOR = O(n²) &nbsp;·&nbsp; ring: 2m for m live</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Bully election', desc: 'Lower ids ask higher ids; the highest live one wins.',
        nodes: [['d', 10, 70, 170, 60, 'Coordinator silent', 'timeout', 'red'], ['e', 220, 70, 200, 60, 'ELECTION to higher ids', 'P → all q > P', 'amber'], ['o', 460, 10, 200, 60, 'OK from live higher', 'they take over', 'blue'], ['n', 460, 130, 200, 60, 'No reply', 'P is highest', 'green'], ['r', 700, 10, 180, 60, 'Higher runs election', 'recursively', 'blue'], ['c', 920, 130, 170, 60, 'COORDINATOR', 'to everyone', 'green']],
        edges: [['d', 'e', ''], ['e', 'o', ''], ['e', 'n', ''], ['o', 'r', ''], ['n', 'c', ''], ['r', 'c', '']]
      },
      legend: [['amber', 'ELECTION'], ['blue', 'OK / take over'], ['green', 'Winner announced']]
    },
    D: {
      intro: 'Compare the four mutual-exclusion algorithms, watch Ricart–Agrawala resolve two simultaneous requests by timestamp, then run the bully and ring elections message by message. The sliders set the number of processes and which ones have crashed.',
      whatif: 'In a bully election with 8 processes all alive, process 1 starts. How many ELECTION messages?',
      reality: 'Production systems prefer lease-based leaders: a leader keeps its role only while it keeps renewing a lease with a majority.'
    },
    E: [
      ['Requirements', 'Safety, liveness, order.', 'Why it is hard.', 'No shared memory', 'Requests', 'One at a time', 'Algorithms.'],
      ['Centralised & voting', 'Coordinator; majority of replicas.', 'Simple vs robust.', '3 messages', 'Requests', 'Grant', 'Ricart–Agrawala.'],
      ['Ricart–Agrawala & token', 'Timestamps; circulating token.', 'Fully distributed.', '2(N − 1)', 'Requests', 'Entry order', 'Election.'],
      ['Bully election', 'Ask higher ids.', 'Highest wins.', 'n = 8, 8 down, 4 starts', 'Crashes', 'Coordinator', 'Edge cases.'],
      ['Edge cases', 'Simultaneous crashes, recovery.', 'Exam traps.', '6 and 4 crash', 'Failures', 'Messages', 'Ring.'],
      ['Ring election', 'Collect ids, announce.', '2m messages.', 'skip dead', 'Ring', 'Winner', 'Done.']
    ],
    F: [
      { term: 'Distributed mutual exclusion', alias: ['distributed mutual exclusion', 'distributed mutex', 'critical section', 'safety', 'liveness'], def: 'Ensuring at most one process uses a shared resource at a time, using only messages.', purpose: 'Coordinate access.', how: 'Permission-based or token-based algorithms.', example: 'One writer to a shared file.', related: 'Ricart–Agrawala', deep: '<p>Requirements: safety, liveness (no deadlock or starvation) and, optionally, fairness by request order.</p>' },
      { term: 'Centralised algorithm', alias: ['centralised algorithm', 'centralized algorithm', 'coordinator', 'request grant release'], def: 'One coordinator queues requests and grants the section.', purpose: 'Simplest scheme.', how: 'REQUEST, GRANT, RELEASE: 3 messages.', example: 'A lock server.', related: 'Coordinator', deep: '<p>A requester cannot tell a dead coordinator from a busy one, since no reply means “wait”.</p>' },
      { term: 'Ricart–Agrawala', alias: ['ricart-agrawala', 'ricart agrawala', 'ricart–agrawala', 'permission-based', 'deferred reply'], def: 'Multicast a timestamped request; enter after OKs from all N − 1 others.', purpose: 'Fully distributed mutual exclusion.', how: 'Reply OK unless holding or wanting with a lower (T, id); defer otherwise.', example: 'P0 (8) and P2 (12) both request: P0 enters first.', related: 'Lamport clock', deep: '<p>2(N − 1) messages per entry; any crashed process blocks progress unless replies are acknowledged.</p>' },
      { term: 'Token ring', alias: ['token ring', 'token', 'token-based', 'token passing'], def: 'A token circulates on a logical ring; only its holder may enter.', purpose: 'Mutual exclusion without requests.', how: 'Hold the token while in the section, then pass it.', example: 'Token reaches P3, which enters.', related: 'Ring election', deep: '<p>Detecting a lost token is hard because the time between sightings is unbounded.</p>' },
      { term: 'Leader election', alias: ['election', 'leader election', 'election algorithm', 'coordinator election'], def: 'Choosing one process, typically the live one with the highest id, as coordinator.', purpose: 'Replace a failed coordinator.', how: 'Bully or ring.', example: 'Node 5 becomes coordinator after 6 fails.', related: 'Bully', deep: '<p>Everyone must agree on the same winner at the end.</p>' },
      { term: 'Bully algorithm', alias: ['bully', 'bully algorithm', 'election message', 'ok message', 'coordinator message'], def: 'Send ELECTION to higher ids; a live higher one answers OK and takes over; with no answer, announce COORDINATOR.', purpose: 'Elect the highest live id.', how: 'Recursive elections upward.', example: '8 processes, 8 crashed, 4 starts → 7 wins with 22 messages.', related: 'Ring algorithm', deep: '<p>A recovered process with the highest id starts an election and wins, bullying the current coordinator.</p>' },
      { term: 'Ring algorithm', alias: ['ring algorithm', 'ring election', 'chang-roberts', 'logical ring'], def: 'An ELECTION message circulates the ring collecting live ids; then a COORDINATOR message announces the highest.', purpose: 'Election with 2m messages.', how: 'Skip dead successors.', example: 'Ring of 8 with 3 and 8 dead: winner 7.', related: 'Token ring', deep: '<p>Two initiators produce two circulating messages but the same winner.</p>' }
    ],
    G: function () {
      const D = VCS.ds, b1 = D.bully(8, [8], 4), b2 = D.bully(6, [6, 4], 1), b3 = D.bully(8, [], 1), r1 = D.ring(8, [8, 3], 4), r2 = D.ring(6, [6, 4], 1), ra = D.raOrder([[2, 12], [0, 8], [1, 8]]);
      return {
        intro: 'Message counts for mutual exclusion and elections.',
        steps: [
          ['Messages per entry, N = 8', `<div class="calc">${D.mutex(8).map(r => `${r[0]}: ${r[1]}`).join(' · ')}</div>`],
          ['Ricart–Agrawala ties', `<div class="calc">requests P2@12, P0@8, P1@8 → enter in order ${ra.map(p => 'P' + p).join(', ')}</div>`],
          ['Bully: n = 8, 8 crashed, 4 starts', `<div class="calc">${b1.election} ELECTION + ${b1.ok} OK + ${b1.coord} COORDINATOR = ${b1.total}; winner ${b1.winner}</div>`],
          ['Bully: n = 6, 6 and 4 crash, 1 starts', `<div class="calc">${b2.election} + ${b2.ok} + ${b2.coord} = ${b2.total}; winner ${b2.winner}</div>`],
          ['Bully worst case: n = 8 all alive, 1 starts', `<div class="calc">${b3.election} + ${b3.ok} + ${b3.coord} = ${b3.total}</div>`],
          ['Ring: n = 8, 8 and 3 crashed, 4 starts', `<div class="calc">ids ${r1.collected.join(', ')} → winner ${r1.winner}; ${r1.total} messages</div>`],
          ['Ring: n = 6, 6 and 4 crashed, 1 starts', `<div class="calc">winner ${r2.winner}; ${r2.total} messages</div>`]
        ],
        result: `<p>The bully algorithm used ${b2.total} messages where the ring used ${r2.total}; both elected ${b2.winner}.</p>`,
        interpret: 'Bully is fast to finish once the highest live process is reached, but chatty; the ring is frugal but takes two full laps.',
        tryit: ['Ricart–Agrawala with N = 5: messages per entry?', '<div class="calc">2 × 4 = <span class="hl">8</span></div>'],
        verify: { b1: [b1.election, b1.ok, b1.coord, b1.winner], b2: [b2.election, b2.ok, b2.coord, b2.winner], b3: b3.total, r1: [r1.winner, r1.total], r2: [r2.winner, r2.total], ra }
      };
    },
    H: {
      tables: [
        { title: 'Mutual exclusion algorithms (N processes)', head: ['Algorithm', 'Messages per entry/exit', 'Delay before entry', 'Problems'], rows: [['Centralised', '3', '2', 'Coordinator crash'], ['Ricart–Agrawala', '2(N − 1)', '2(N − 1)', 'Any process crash'], ['Token ring', '1 to ∞', '0 to N − 1', 'Lost token, crash'], ['Decentralised (m of 2m + 1)', '2mk + m', '2mk', 'Starvation, low efficiency']] },
        { title: 'Bully vs ring election', head: ['', 'Bully', 'Ring'], rows: [['Who is asked', 'All higher ids', 'Successor only'], ['Messages', 'O(n²) worst; about n when the next-highest starts', '2m for m live'], ['Recovered highest process', 'Bullies its way back', 'Starts a new lap'], ['Several initiators', 'Merge into one', 'Several laps, same winner']] },
        { title: 'Ricart–Agrawala receiver rule', head: ['Receiver state', 'Action'], rows: [['Not in and not wanting', 'Reply OK'], ['In the critical section', 'Defer until exit'], ['Wanting, own (T, id) lower', 'Defer'], ['Wanting, own (T, id) higher', 'Reply OK']] }
      ],
      choose: { options: ['Centralised', 'Ricart–Agrawala', 'Token ring'], questions: [['Few processes, simple and cheap, a reliable server exists', [3, 1, 1], [1, 0, 0], '3 messages.'], ['No process may be special; all are equal', [0, 3, 2], [0, 1, 0], 'Fully distributed.'], ['Processes enter very often in turn', [1, 1, 3], [0, 0, 1], 'Token usually close by.']] }
    },
    I: {
      adv: [['Centralised is cheap', '3 messages.'], ['Ricart–Agrawala is symmetric', 'No coordinator.'], ['Token ring is fair', 'Round-robin.'], ['Elections restore service', 'Automatic failover.']],
      dis: [['Single point of failure', 'Centralised.'], ['N points of failure', 'Ricart–Agrawala.'], ['Lost token', 'Ring.'], ['Bully is chatty', 'O(n²).']],
      lim: [['Assume reliable channels', 'Lost messages break them.'], ['Failure detection by timeout', 'Can be wrong.'], ['Split brain', 'Two leaders if partitioned.']],
      apps: [['Lock services', ''], ['Primary replica selection', ''], ['Cluster controllers', ''], ['Token networks', '']]
    },
    J: {
      defs: [['Safety', `At most ${kw('one process')} in the critical section.`], ['Bully algorithm', `Election in which the ${kw('highest live id')} wins by asking higher ids.`], ['Token ring', `A ${kw('single token')} circulates; only its holder enters.`]],
      two: [['Messages per entry in Ricart–Agrawala?', `<p>${kw('2(N − 1)')}.</p>`], ['What happens when a crashed highest process recovers in bully?', '<p>It starts an election, wins and announces COORDINATOR.</p>'], ['Why is a lost token hard to detect?', '<p>The time between sightings is unbounded.</p>']],
      five: [['Trace a bully election: 6 nodes, 6 and 4 crash, 1 starts.', '<p>13 ELECTION, 6 OK, 3 COORDINATOR; 5 wins.</p>'], ['Compare the four mutual exclusion algorithms.', '<p>Messages, delay and failure modes table.</p>']],
      ten: [['Explain distributed mutual exclusion and leader election algorithms, with traces and message counts.', '<p>Full answer.</p>']],
      numerical: [['Bully, n = 8 with 8 crashed, 4 starts: total messages?', '<div class="calc">10 + 6 + 6 = <span class="hl">22</span></div>'], ['Ring with 6 live processes?', '<div class="calc"><span class="hl">12</span></div>'], ['Centralised per entry?', '<div class="calc"><span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>Requirements: 2.</li><li>Mutual exclusion comparison: 3.</li><li>Election traces and counts: 5.</li></ul>',
      keywords: ['mutual exclusion', 'safety', 'liveness', 'centralised', 'decentralised voting', 'Ricart–Agrawala', 'Lamport timestamp', 'deferred reply', '2(N − 1)', 'token ring', 'lost token', 'election', 'bully', 'ELECTION', 'OK', 'COORDINATOR', 'ring algorithm', 'highest id', 'recovery']
    },
    K: [
      { t: 'num', q: 'Ricart–Agrawala with N = 8: messages per critical-section entry?', a: 14, tol: 0, why: '2(N − 1).' },
      { t: 'num', q: 'Bully: 6 nodes, 6 and 4 crash, 1 starts. Total messages?', a: 22, tol: 0, why: '13 + 6 + 3.' },
      { t: 'num', q: 'Ring election with 6 live processes: total messages?', a: 12, tol: 0, why: 'One lap each for ELECTION and COORDINATOR.' },
      { t: 'mcq', q: 'In Ricart–Agrawala, P1 wants the section with (8, 1) and receives REQUEST (8, 0). It…', o: ['Replies OK, since (8, 0) is lower', 'Defers', 'Ignores it', 'Enters immediately'], a: 0, why: 'Tie broken by id.', no: [null, 'Only if its own is lower.', 'Never ignore.', 'Needs all OKs.'] },
      { t: 'tf', q: 'True or false: in the bully algorithm a recovered process with the highest id waits for the next election.', a: false, why: 'It starts one and wins.' },
      { t: 'tf', q: 'True or false: the centralised algorithm needs 3 messages per critical-section use.', a: true, why: 'Request, grant, release.' },
      { t: 'fill', q: 'In the bully algorithm a live higher process replies ____ to an ELECTION message.', a: ['ok', 'OK', 'answer'], why: '“I’ll take over”.' },
      { t: 'match', q: 'Match the algorithm to its main weakness.', o: [['Centralised', 'Coordinator is a single point of failure'], ['Ricart–Agrawala', 'Any crashed process blocks'], ['Token ring', 'Lost token'], ['Bully', 'O(n²) messages']], why: 'Trade-offs.' },
      { t: 'scn', q: 'A ring of 8 has processes 3 and 8 crashed. Process 4 starts an election. Who wins?', o: ['7', '8', '4', '6'], a: 0, why: 'Highest live id.', no: [null, 'Crashed.', 'Initiator is not special.', 'Lower than 7.'] },
      { t: 'order', q: 'Order a bully election started by P.', o: ['P notices the coordinator is silent', 'P sends ELECTION to higher ids', 'Live higher processes reply OK and start elections', 'The highest live process gets no OK', 'It sends COORDINATOR to all'], why: 'Bully steps.' }
    ],
    L: { scenario: 'Explain how processes elect a new coordinator.', model: '<p>“When a process P times out on the coordinator, the <b>bully algorithm</b> has P send <b>ELECTION</b> to every higher id. A live higher process replies <b>OK</b> and starts its own election, so the job moves upward. A process that hears no OK is the highest alive and sends <b>COORDINATOR</b> to everyone. With six nodes where 6 and 4 crash and 1 starts, that is 13 ELECTION, 6 OK and 3 COORDINATOR messages, and 5 wins. If 6 recovers it runs an election and takes over again. In the <b>ring algorithm</b> the initiator sends ELECTION to its live successor, each process appends its id, and when the message returns the highest id is announced in a second lap: 2m messages for m live processes, 8 in the same case. The same coordinator is often used for <b>mutual exclusion</b>, which costs 3 messages per entry, against 2(N − 1) for <b>Ricart–Agrawala</b> and a circulating token for the token ring.”</p>', checklist: ['Trigger', 'ELECTION/OK/COORDINATOR', 'Worked count', 'Recovery', 'Ring algorithm', 'Mutex link'] },
    M: {
      myths: [['The initiator of a bully election wins.', 'The highest live id wins.', ''], ['Ricart–Agrawala has no single point of failure.', 'It has N.', ''], ['A ring election with two initiators picks two leaders.', 'Same winner.', ''], ['The token ring needs requests.', 'The token just circulates.', ''], ['A recovered leader waits politely.', 'It bullies.', '']],
      sheet: { def: 'Taking turns and choosing a coordinator by messages.', flow: 'Mutex algorithms → coordinator fails → bully or ring → COORDINATOR', points: ['Centralised: 3 messages.', 'R–A: 2(N − 1); defer if mine is lower.', 'Token: 1 to ∞.', 'Bully: ask higher; highest wins.', 'Ring: 2m messages.', 'Recovered highest takes over.'], keywords: ['Ricart–Agrawala', 'token', 'bully', 'ring'], formula: 'R–A: 2(N − 1) messages' }
    }
  });
})();
