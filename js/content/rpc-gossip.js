/* VisualCS content — communication in distributed systems: remote procedure call with client and server stubs, marshalling and parameter passing, synchronous, asynchronous and deferred-synchronous RPC, invocation semantics (maybe, at-least-once, at-most-once) over a lossy network, message-oriented middleware and queues, application-level multicast, and epidemic (gossip) protocols: anti-entropy push, pull and push–pull, and rumour spreading (sections A–M). Simulation: js/viz/rpc-gossip.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('rpc-gossip', {
    tagline: 'A <b>remote procedure call</b> looks like a local call, but stubs <b>marshal</b> the arguments into a message and the network can lose it. Retrying gives <b>at-least-once</b> execution; filtering duplicates gives <b>at-most-once</b>. To spread an update to thousands of nodes, <b>gossip</b>: each node tells a random peer, and the update reaches everyone in O(log n) rounds.',
    A: {
      what: '<p><b>Remote procedure call (RPC)</b> lets a process call a procedure on another machine as if it were local. The caller calls a <b>client stub</b>, which <b>marshals</b> the parameters into a message (a standard representation handles byte order and data formats) and asks the OS to send it. The <b>server stub</b> unmarshals the message, calls the real procedure, marshals the result and sends it back, and the client stub unmarshals it and returns. Pointers and references cannot simply be copied; they are passed by <b>copy/restore</b> or replaced by global references. An interface definition language (IDL) generates the stubs. In <b>synchronous</b> RPC the client blocks until the reply; in <b>asynchronous</b> RPC the server acknowledges at once and the client continues; <b>deferred synchronous</b> RPC lets the server call back later with the result; one-way RPC needs no acknowledgement.</p><p>Because requests and replies can be lost, an RPC system has <b>invocation semantics</b>. <b>Maybe</b>: no retry, the call ran zero or one times. <b>At-least-once</b>: the client retries until a reply arrives and the server re-executes each copy, which is safe only for <b>idempotent</b> operations. <b>At-most-once</b>: the server keeps a table of request ids and replays the saved reply for duplicates, so the call runs zero or one times. Exactly-once is the ideal but cannot be guaranteed when the server can crash. <b>Message-oriented</b> communication uses sockets or <b>message queues</b> (MOM), which decouple sender and receiver in time. For spreading data to many nodes, <b>application-level multicast</b> builds a tree or mesh overlay, and <b>epidemic (gossip) protocols</b> have each infected node contact random peers. In <b>anti-entropy</b>, nodes push, pull or push–pull updates in rounds; push needs about log₂ n + ln n rounds, and pull and push–pull finish faster because late in the epidemic the few uninformed nodes do the asking. In <b>rumour spreading</b> a node stops after hitting k already-informed peers, which leaves a fraction s = e<sup>−(k+1)(1−s)</sup> uninformed, about 20 % for k = 1.</p>',
      why: 'Every microservice call, database driver and cloud API is an RPC, and duplicate or lost calls are a classic source of bugs such as double charges. Gossip is how large clusters such as Cassandra and Consul spread membership and state.',
      problem: 'Make remote calls feel local without hiding that the network can lose or duplicate messages, and spread updates to many nodes without a central broadcaster.',
      where: 'gRPC, Java RMI, Thrift, REST clients, message brokers (RabbitMQ, Kafka), Cassandra and DynamoDB membership, Bitcoin transaction propagation, service discovery.',
      happens: 'Client calls stub → stub marshals → message sent → server stub unmarshals and calls → result marshalled → reply sent → client stub returns. On timeout the stub retries, and the server filters duplicates or re-executes.',
      model: '<b>Ordering by post:</b> you post an order form (marshalled call) and wait for the parcel (reply). If nothing arrives you send the form again. A careful shop checks the order number and resends the same parcel (at-most-once). A careless one packs a second parcel (at-least-once). News, on the other hand, spreads by gossip: each person tells a random friend, and soon the whole town knows.',
      outcomes: ['Trace the ten steps of an RPC.', 'Explain marshalling and parameter passing.', 'Compare synchronous, asynchronous and deferred synchronous RPC.', 'Compute retry outcomes under each invocation semantics.', 'Describe message queues and multicast.', 'Compute gossip rounds and rumour coverage.']
    },
    B: {
      title: 'The duplicate transfer',
      story: 'A mobile banking app called transfer(from, to, amount) over RPC. On a train the reply to one call was lost, the client timed out and retried, and the server ran the transfer twice. The bank looked at the numbers. With request loss q = 0.1 and reply loss r = 0.1, one attempt succeeds end to end with probability 0.81. With three attempts the client gets a reply 99.3 % of the time, but under at-least-once semantics the server executes the transfer 1.10 times on average. Making the server keep a table of request ids and replay the stored reply turned the call into at-most-once: still 99.3 % replies, and the transfer ran either once or (only if all three requests were lost) not at all. Meanwhile, the bank’s 1000-node cluster used push–pull gossip to spread configuration changes. Starting from one node, the change reached every node in about nine rounds of one second each, with no central server to fail.',
      life: [['📮', 'Posting an order', 'Request and reply.'], ['🔁', 'Sending it again', 'Retry.'], ['🧾', 'Order number', 'Duplicate filtering.'], ['🗣️', 'Town gossip', 'Epidemic spread.'], ['📬', 'Letterbox', 'Message queue.']],
      tech: [['gRPC / Protocol Buffers', 'IDL and stubs', ''], ['Java RMI', 'At-most-once', ''], ['RabbitMQ / Kafka', 'Message queues', ''], ['Cassandra, Consul', 'Gossip membership', '']],
      map: [['Order form', 'Marshalled request', ''], ['Order number', 'Request id', ''], ['Resend parcel', 'Replay saved reply', ''], ['Telling a friend', 'Gossip contact', ''], ['Town', 'Cluster', '']],
      reality: 'Production RPC adds deadlines, idempotency keys and exponential back-off with jitter, because synchronised retries can overload a recovering server.'
    },
    C: {
      intro: 'Retry maths and gossip dynamics.',
      math: `<div class="formula">one attempt succeeds: s = (1 − q)(1 − r) &nbsp;·&nbsp; reply within k tries: 1 − (1 − s)<sup>k</sup></div>
        <div class="formula">at-least-once executions: E = (1 − q) Σ<sub>i=0..k−1</sub> (1 − s)<sup>i</sup> &nbsp;·&nbsp; at-most-once ran: 1 − q<sup>k</sup></div>
        <div class="formula">gossip (fraction susceptible s): pull s′ = s² · push s′ = s·e<sup>−(1−s)</sup> · push–pull s′ = s²·e<sup>−(1−s)</sup> &nbsp;·&nbsp; rumour: s = e<sup>−(k+1)(1−s)</sup></div>`,
      diagram: {
        w: 1100, h: 200, title: 'A remote procedure call', desc: 'Stubs marshal and unmarshal; the network carries messages.',
        nodes: [['c', 10, 70, 140, 60, 'Client', 'calls add(i, j)', 'blue'], ['cs', 190, 70, 170, 60, 'Client stub', 'marshal → message', 'purple'], ['n', 400, 70, 260, 60, 'Network', 'request ↔ reply (may be lost)', 'amber'], ['ss', 700, 70, 170, 60, 'Server stub', 'unmarshal → call', 'purple'], ['s', 910, 70, 170, 60, 'Server', 'add executes', 'green']],
        edges: [['c', 'cs', '1'], ['cs', 'n', '2–3'], ['n', 'ss', '4'], ['ss', 's', '5'], ['s', 'ss', '6'], ['ss', 'n', '7'], ['n', 'cs', '8–9'], ['cs', 'c', '10']]
      },
      legend: [['purple', 'Stubs (generated from IDL)'], ['amber', 'Unreliable network'], ['green', 'Real procedure']]
    },
    D: {
      intro: 'Follow an RPC through its stubs, see synchronous and asynchronous calls, run retries under each invocation semantics, and watch an update spread by push, pull and push–pull gossip. The sliders set message loss and cluster size.',
      whatif: 'With q = r = 0.3 and three attempts, what fraction of calls get a reply?',
      reality: 'Real gossip contacts are not perfectly random and nodes fail, so deployments gossip continuously in the background rather than for a fixed number of rounds.'
    },
    E: [
      ['RPC steps', 'Stubs, marshalling, ten steps.', 'Remote looks local.', 'add(i, j)', 'Call', 'Result', 'Parameters.'],
      ['Parameter passing', 'Byte order, copy/restore.', 'Representation.', 'Big vs little endian', 'Arguments', 'Message', 'Sync vs async.'],
      ['Sync, async, deferred', 'Who waits.', 'Latency hiding.', 'Callback', 'Request', 'Reply later', 'Semantics.'],
      ['Invocation semantics', 'Maybe, at-least, at-most once.', 'Lost messages.', 'q = r = 0.1, k = 3', 'Loss rates', 'Executions', 'Queues.'],
      ['Queues & multicast', 'MOM, overlay trees.', 'Decoupling.', 'Put/get', 'Messages', 'Delivery', 'Gossip.'],
      ['Gossip', 'Push, pull, push–pull, rumours.', 'Epidemics.', 'n = 1000', 'Infected', 'Rounds', 'Done.']
    ],
    F: [
      { term: 'Remote procedure call', alias: ['rpc', 'remote procedure call', 'remote invocation', 'rmi', 'grpc'], def: 'Calling a procedure on another machine with local-call syntax.', purpose: 'Hide message passing behind a familiar abstraction.', how: 'Client and server stubs marshal requests and replies.', example: 'getBalance(account) served by a bank server.', related: 'Stub', deep: '<p>Birrell and Nelson’s 1984 design; RMI extends it to remote objects.</p>' },
      { term: 'Stub and marshalling', alias: ['stub', 'client stub', 'server stub', 'skeleton', 'marshalling', 'marshaling', 'unmarshalling', 'idl', 'interface definition language'], def: 'Stubs convert calls to messages; marshalling packs parameters into a standard network format.', purpose: 'Interoperate across languages and machines.', how: 'Generated from an IDL.', example: 'Protocol Buffers encode an integer as a varint.', related: 'Parameter passing', deep: '<p>Byte order differs between machines, so stubs agree on a canonical representation.</p>' },
      { term: 'Parameter passing', alias: ['call by copy/restore', 'copy restore', 'call by value', 'call by reference', 'parameter passing'], def: 'Values are copied; references must be copied and restored or replaced by global references.', purpose: 'Make remote calls meaningful.', how: 'Copy in, copy back out.', example: 'An array argument is sent and the modified array returned.', related: 'Marshalling', deep: '<p>Copy/restore differs from true reference semantics when the same object is passed twice.</p>' },
      { term: 'Asynchronous RPC', alias: ['asynchronous rpc', 'async rpc', 'deferred synchronous rpc', 'one-way rpc', 'callback'], def: 'The client continues after the server acknowledges; results may come by a later callback.', purpose: 'Hide latency.', how: 'Ack immediately; deferred synchronous calls back with the result.', example: 'Starting a long report job.', related: 'Hiding latency', deep: '<p>One-way RPC does not even wait for the acknowledgement, so the client cannot know the request arrived.</p>' },
      { term: 'Invocation semantics', alias: ['invocation semantics', 'maybe semantics', 'at-least-once', 'at-most-once', 'exactly-once', 'idempotent', 'idempotence', 'duplicate filtering'], def: 'The guarantee on how many times a remote call executes despite lost messages: maybe, at-least-once, at-most-once.', purpose: 'Reason about retries.', how: 'Retry, and either re-execute or filter duplicates and replay the reply.', example: 'Java RMI gives at-most-once.', related: 'Idempotence', deep: '<p>An idempotent operation (set x = 5) has the same effect if repeated, so at-least-once is safe for it; increment is not idempotent.</p>' },
      { term: 'Message-oriented middleware', alias: ['message queue', 'message queuing', 'mom', 'message-oriented middleware', 'message broker', 'persistent communication', 'transient communication'], def: 'Middleware where applications put messages into queues and get them later.', purpose: 'Decouple sender and receiver in time.', how: 'Put, get, poll, notify; brokers route.', example: 'An order is queued while the warehouse system restarts.', related: 'Publish–subscribe', deep: '<p>Persistent communication stores messages until delivered; transient communication drops them if the receiver is not running.</p>' },
      { term: 'Gossip protocol', alias: ['gossip', 'gossiping', 'epidemic protocol', 'epidemic', 'anti-entropy', 'rumour spreading', 'rumor spreading', 'push-pull'], def: 'Nodes spread updates by repeatedly contacting random peers, like an epidemic.', purpose: 'Scalable, robust dissemination.', how: 'Push, pull or push–pull rounds; rumour mongers stop after k useless contacts.', example: 'Cassandra nodes gossip membership each second.', related: 'Multicast', deep: '<p>Deleting data needs death certificates, otherwise old copies re-infect nodes.</p>' }
    ],
    G: function () {
      const D = VCS.ds, a = D.rpc(0.1, 0.1, 3), b = D.rpc(0.3, 0.3, 3), g = ['push', 'pull', 'pushpull'].map(m => D.gossip(1000, m).rounds), ru = [1, 2, 3].map(D.rumour);
      return {
        intro: 'Request loss q, reply loss r, up to k attempts; then gossip on 1000 nodes.',
        steps: [
          ['One attempt, q = r = 0.1', `<div class="calc">s = 0.9 × 0.9 = ${a.perAttempt}</div>`],
          ['Reply within 3 attempts', `<div class="calc">1 − 0.19³ = ${a.pReply}</div>`],
          ['At-least-once executions', `<div class="calc">0.9 × (1 + 0.19 + 0.19²) = ${a.atLeastOnce}</div>`],
          ['At-most-once: ran at all', `<div class="calc">1 − 0.1³ = ${a.atMostOnce}</div>`],
          ['Lossier network, q = r = 0.3', `<div class="calc">reply ${b.pReply} · executions ${b.atLeastOnce}</div>`],
          ['Gossip rounds to reach 1000 nodes', `<div class="calc">push ${g[0]} · pull ${g[1]} · push–pull ${g[2]}</div>`],
          ['Rumour spreading: never informed', `<div class="calc">k = 1: ${ru[0]} · k = 2: ${ru[1]} · k = 3: ${ru[2]}</div>`]
        ],
        result: `<p>Retries raise the reply rate to ${a.pReply}, but re-executing duplicates gives ${a.atLeastOnce} executions on average; filtering duplicates keeps it at most one.</p>`,
        interpret: 'Pull wins late in an epidemic because uninformed nodes do the asking; push wins early. Push–pull combines both.',
        tryit: ['q = 0.2, r = 0, one attempt: chance of a reply?', '<div class="calc"><span class="hl">0.8</span></div>'],
        verify: { a, b, g, ru }
      };
    },
    H: {
      tables: [
        { title: 'Invocation semantics', head: ['Semantics', 'Mechanism', 'Executions', 'Note'], rows: VCS.ds.SEMANTICS },
        { title: 'Synchrony', head: ['Style', 'Client waits for', 'Use'], rows: [['Synchronous RPC', 'The result', 'Simple calls'], ['Asynchronous RPC', 'Acceptance only', 'Fire-and-continue'], ['Deferred synchronous', 'Acceptance; result by callback', 'Long jobs'], ['One-way', 'Nothing', 'Logging, notifications']] },
        { title: 'Gossip variants', head: ['Variant', 'Who acts', 'Strength'], rows: [['Push', 'Infected send', 'Fast at start'], ['Pull', 'Susceptible ask', 'Fast at end: s′ = s²'], ['Push–pull', 'Both exchange', 'Fewest rounds'], ['Rumour', 'Stop after k misses', 'Little traffic; some never hear']] }
      ],
      choose: { options: ['At-least-once', 'At-most-once', 'Maybe'], questions: [['setTemperature(21) to a thermostat', [3, 2, 0], [1, 0, 0], 'Idempotent: retries are harmless.'], ['transfer(A, B, 100)', [0, 3, 0], [0, 1, 0], 'Must not run twice.'], ['A best-effort log message', [1, 1, 3], [0, 0, 1], 'Losing one is fine.']] }
    },
    I: {
      adv: [['Familiar abstraction', 'Calls look local.'], ['Language-neutral IDLs', 'Generate stubs.'], ['Gossip is robust', 'No single point of failure.'], ['Queues decouple', 'Sender and receiver need not run together.']],
      dis: [['Hides failure modes', 'Lost replies, duplicates.'], ['Latency', 'Remote calls are slower.'], ['Gossip is probabilistic', 'Rumours may miss nodes.']],
      lim: [['Exactly-once impossible in general', 'Crashes.'], ['References', 'Hard to pass.'], ['Deletion in gossip', 'Needs death certificates.']],
      apps: [['Microservices (gRPC)', ''], ['Cloud SDK calls', ''], ['Cluster membership', ''], ['Event queues', '']]
    },
    J: {
      defs: [['Stub', `Code that ${kw('marshals')} a call into a message and back.`], ['Idempotent', `An operation with the ${kw('same effect')} if repeated.`], ['Anti-entropy', `${kw('Gossip')} in which nodes pick random peers to exchange updates.`]],
      two: [['Why can’t pointers be passed in RPC?', `<p>The address is meaningless in ${kw('another address space')}.</p>`], ['At-least-once vs at-most-once?', '<p>Re-execute duplicates vs filter them and replay the reply.</p>'], ['Push vs pull gossip?', '<p>Infected nodes send vs susceptible nodes ask.</p>']],
      five: [['Trace the steps of an RPC.', '<p>Call stub, marshal, send, unmarshal, execute, marshal result, return, unmarshal, return to caller.</p>'], ['Explain rumour spreading and its coverage.', '<p>Stop after k useless contacts; s = e^{−(k+1)(1−s)} ≈ 0.20 for k = 1.</p>']],
      ten: [['Discuss RPC failure handling, invocation semantics and gossip-based dissemination with calculations.', '<p>Full answer.</p>']],
      numerical: [['q = r = 0.1, 3 tries: reply probability?', '<div class="calc"><span class="hl">0.9931</span></div>'], ['At-most-once: chance call never ran?', '<div class="calc">0.1³ = <span class="hl">0.001</span></div>'], ['Pull gossip: s = 0.5 next round?', '<div class="calc"><span class="hl">0.25</span></div>']],
      marks: '<ul class="mb-0"><li>RPC mechanism: 3.</li><li>Semantics with numbers: 4.</li><li>Gossip: 3.</li></ul>',
      keywords: ['RPC', 'client stub', 'server stub', 'marshalling', 'IDL', 'copy/restore', 'synchronous', 'asynchronous RPC', 'deferred synchronous', 'maybe', 'at-least-once', 'at-most-once', 'idempotent', 'message queue', 'persistent communication', 'multicast', 'gossip', 'anti-entropy', 'push–pull', 'rumour spreading', 'death certificate']
    },
    K: [
      { t: 'num', q: 'q = r = 0.1. Probability that one RPC attempt gets its reply?', a: 0.81, tol: 0.001, why: '0.9 × 0.9.' },
      { t: 'num', q: 'Same network, up to 3 attempts: probability of a reply (4 decimals)?', a: 0.9931, tol: 0.0001, why: '1 − 0.19³.' },
      { t: 'mcq', q: 'Which operation is safe under at-least-once semantics?', o: ['set balance = 500', 'balance += 100', 'append a log line', 'send an email'], a: 0, why: 'Idempotent.', no: [null, 'Repeats add again.', 'Duplicates lines.', 'Sends twice.'] },
      { t: 'tf', q: 'True or false: at-most-once semantics require the server to remember request ids.', a: true, why: 'To filter duplicates.' },
      { t: 'tf', q: 'True or false: exactly-once semantics can always be guaranteed by retrying.', a: false, why: 'Crashes defeat it.' },
      { t: 'fill', q: 'Packing parameters into a message in a standard format is called ____.', a: ['marshalling', 'marshaling'], why: 'Stub job.' },
      { t: 'match', q: 'Match the gossip variant to its update rule for the susceptible fraction s.', o: [['Pull', 's′ = s²'], ['Push', 's′ = s·e^{−(1−s)}'], ['Push–pull', 's′ = s²·e^{−(1−s)}'], ['Rumour, k = 1', 's ≈ 0.20 left']], why: 'Epidemic dynamics.' },
      { t: 'scn', q: 'A client must continue immediately but receive a report later. Which style?', o: ['Deferred synchronous RPC', 'Synchronous RPC', 'Maybe semantics', 'Copy/restore'], a: 0, why: 'Callback with the result.', no: [null, 'Blocks.', 'About failures.', 'About parameters.'] },
      { t: 'order', q: 'Order the RPC steps.', o: ['Client calls client stub', 'Stub marshals and sends', 'Server stub unmarshals and calls server', 'Server stub marshals result and sends', 'Client stub unmarshals and returns'], why: 'The ten steps condensed.' },
      { t: 'mcq', q: 'Why do gossip systems need death certificates?', o: ['Otherwise deleted items return from old copies', 'To speed up push', 'To encrypt messages', 'To pick peers'], a: 0, why: 'Absence looks like “not yet received”.', no: [null, 'No.', 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain how RPC handles lost messages and how gossip spreads updates.', model: '<p>“An <b>RPC</b> calls a <b>client stub</b>, which <b>marshals</b> the parameters into a message; the <b>server stub</b> unmarshals, calls the procedure and returns the marshalled result. Messages can be lost, so the stub retries after a timeout. With request and reply loss 0.1, one attempt succeeds with 0.81, and three attempts give 0.9931. If the server re-executes duplicates (<b>at-least-once</b>), the call runs 1.10 times on average, which is safe only for <b>idempotent</b> operations. If it keeps request ids and replays the saved reply (<b>at-most-once</b>), it runs at most once. To spread an update to many nodes, <b>gossip</b>: each node contacts random peers. Pull squares the susceptible fraction each round, so push–pull reaches 1000 nodes in about nine rounds. <b>Rumour spreading</b> stops after k useless contacts and leaves about 20 % uninformed for k = 1.”</p>', checklist: ['Stubs and marshalling', 'Retry maths', 'At-least vs at-most once', 'Idempotence', 'Gossip variants', 'Rounds or coverage'] },
    M: {
      myths: [['An RPC is just a function call.', 'It can be lost, slow or duplicated.', ''], ['Retrying is always safe.', 'Only for idempotent calls.', ''], ['At-most-once means exactly once.', 'It may run zero times.', ''], ['Gossip reaches everyone with certainty.', 'Rumour spreading leaves some out.', ''], ['Gossip needs a coordinator.', 'Fully decentralised.', '']],
      sheet: { def: 'Remote calls through stubs; dissemination by random contacts.', flow: 'Stub → marshal → send → execute → reply → retry rules → gossip', points: ['Ten RPC steps.', 'Copy/restore for references.', 'Sync, async, deferred.', 'Maybe / at-least / at-most once.', 'Queues decouple in time.', 'Pull s′ = s²; rumour s = e^{−(k+1)(1−s)}.'], keywords: ['stub', 'idempotent', 'at-most-once', 'gossip'], formula: 'P(reply) = 1 − (1 − (1 − q)(1 − r))ᵏ' }
    }
  });
})();
