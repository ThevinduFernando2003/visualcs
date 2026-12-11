/* VisualCS content — Apache Kafka (sections A–M). Simulation: js/viz/kafka.js */
(function () {
  const VCS = window.VCS;

  /**
   * Kafka's real default key partitioner hash: murmur2 (port of
   * org.apache.kafka.common.utils.Utils.murmur2). partition = toPositive(murmur2(keyBytes)) % numPartitions
   * @param {string} key
   * @returns {number} signed 32-bit hash
   */
  VCS.murmur2 = function (key) {
    const data = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(key) : Array.from(key, c => c.charCodeAt(0) & 0xff);
    const len = data.length, m = 0x5bd1e995, r = 24;
    let h = (0x9747b28c ^ len) | 0;
    const len4 = len >> 2;
    for (let i = 0; i < len4; i++) {
      const i4 = i * 4;
      let k = (data[i4] & 0xff) | ((data[i4 + 1] & 0xff) << 8) | ((data[i4 + 2] & 0xff) << 16) | ((data[i4 + 3] & 0xff) << 24);
      k = Math.imul(k, m); k ^= k >>> r; k = Math.imul(k, m);
      h = Math.imul(h, m); h ^= k;
    }
    const rem = len % 4, base = len & ~3;
    if (rem === 3) h ^= (data[base + 2] & 0xff) << 16;
    if (rem >= 2) h ^= (data[base + 1] & 0xff) << 8;
    if (rem >= 1) { h ^= data[base] & 0xff; h = Math.imul(h, m); }
    h ^= h >>> 13; h = Math.imul(h, m); h ^= h >>> 15;
    return h | 0;
  };
  /** Partition for a key exactly as Kafka's default partitioner computes it. */
  VCS.kafkaPartition = (key, n) => { const h = VCS.murmur2(key); const pos = h & 0x7fffffff; return { h, pos, p: pos % n }; };

  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('kafka', {
    tagline: 'A distributed, replicated, append-only <b>event log</b>. Many producers write to it, many consumers read from it — independently, at their own pace, and as often as they like.',

    A: {
      what: 'Apache Kafka is a <b>distributed event-streaming platform</b>: a cluster of servers that stores streams of events (“a payment happened”, “a sensor read 31 °C”) in order, and lets any number of applications publish and read them in real time.',
      why: 'At LinkedIn (2010) every system was wired directly to every other system — point-to-point pipelines that broke whenever one side was slow or down, and could not cope with billions of events per day. Traditional message queues deleted messages once read, so a second team could not re-read the same data.',
      problem: 'It <b>decouples</b> data producers from data consumers. Producers write once; any number of consumers read the same events independently, in parallel, and can replay history after a crash or bug fix — at millions of events per second.',
      where: 'Activity tracking at <b>LinkedIn</b>, trip and pricing events at <b>Uber</b>, real-time pipelines at <b>Netflix</b>, fraud detection in banks, IoT telemetry, log aggregation and change-data-capture from databases.',
      happens: 'Producers append events to the end of a partitioned log; brokers store and replicate that log on disk; consumers <b>pull</b> events and remember how far they have read using an <b>offset</b>.',
      model: 'Think of Kafka as a <b>durable, ordered, shared notebook split into several pages (partitions)</b>. Writers only ever add new lines at the bottom of a page; every reader keeps its own bookmark (offset) and nothing is torn out just because someone read it.',
      outcomes: [
        'Explain producers, brokers, topics, partitions, offsets and consumer groups — and how data flows between them.',
        'Calculate which partition a keyed record goes to: <code>toPositive(murmur2(key)) % numPartitions</code>.',
        'Predict how partitions are shared inside a consumer group, including idle consumers and rebalances.',
        'Explain why Kafka retains data after it is read, and how replication survives a broker failure.',
        'Compare Kafka with RabbitMQ and REST/polling, and choose correctly in an exam scenario.'
      ],
      prior: 'Helpful background: what a server and a network request are, and the idea of a log file that only grows.'
    },

    B: {
      title: 'A supermarket chain’s order ledger',
      story: 'Imagine a supermarket chain where every till, the website and the delivery app write each order into a <b>central ledger</b>. The ledger is so big it is split into several <b>volumes</b>, each kept by a different clerk, with a photocopy held by another clerk in case one falls ill. The warehouse, the accounts office and the fraud team each read the ledger <b>at their own speed</b>, each with their own bookmark. Reading never erases anything.',
      life: [
        ['🧾', 'Tills, website, delivery app', 'Many places continuously create orders.'],
        ['📒', 'Central ledger split into volumes', 'Orders are written in time order; each volume holds a share of them.'],
        ['🧑‍💼', 'Clerks guarding volumes (+ photocopies)', 'Each clerk stores volumes; a colleague keeps an up-to-date copy.'],
        ['🔖', 'A bookmark per department', 'Warehouse, accounts and fraud each remember the last line they processed.'],
        ['🗓️', 'Old pages archived after a week', 'Pages are removed because they are old — not because someone read them.']
      ],
      tech: [
        ['📤', 'Producers', 'Client libraries inside applications that serialise and send records.'],
        ['🗂️', 'Topic with partitions', 'A named stream split into ordered, append-only logs (P0, P1, P2…).'],
        ['🖥️', 'Brokers + replicas', 'Servers storing partitions; each partition has one leader and follower replicas.'],
        ['📍', 'Consumer groups + committed offsets', 'Each group stores its read position per partition in <code>__consumer_offsets</code>.'],
        ['⏳', 'Retention policy', '<code>retention.ms</code> / <code>retention.bytes</code> delete old log segments; or compaction keeps the latest value per key.']
      ],
      map: [
        ['Orders written in the ledger', 'Records (key, value, timestamp, headers) appended to a partition', 'A ledger line can be corrected; a Kafka record is <b>immutable</b> — you append a new event instead.'],
        ['Ledger volumes', 'Partitions of a topic', 'Volumes are split by date; partitions are chosen by <b>hashing the key</b> (or by the sticky partitioner when there is no key).'],
        ['Line numbers in a volume', 'Offsets (0, 1, 2 …) per partition', 'Line numbers restart per volume — just like offsets are only meaningful <b>within one partition</b>.'],
        ['Clerk + photocopy colleague', 'Leader + follower replicas (ISR)', 'Followers copy continuously by fetching; if the leader fails a follower in the ISR is <b>elected</b> leader automatically by the controller.'],
        ['Department bookmarks', 'Committed offsets per consumer group', 'Two clerks in one department never read the same volume at once: within a group each partition has <b>exactly one</b> consumer.'],
        ['Archiving old pages', 'Retention deletes whole log segments by age/size', 'Kafka never deletes a record because it was consumed.']
      ],
      reality: 'Kafka is not “a tool that collects live data”. It is a <b>storage system for event streams</b> plus a protocol: producers push records to the leader broker of a partition, followers replicate them, and consumers <b>pull</b> batches from offsets they choose. Processing (aggregations, joins) is done by separate stream processors such as Kafka Streams, Flink or Spark Structured Streaming.'
    },

    C: {
      intro: 'The real architecture. Data moves left → right; control (metadata, leader election, committed offsets) moves along the dashed lines.',
      diagram: {
        w: 1180, h: 430, title: 'Apache Kafka architecture',
        desc: 'Event sources feed producers. Producers send records to a Kafka cluster of three brokers holding topic "orders" with partitions P0, P1 and P2, each led by a different broker. A KRaft controller quorum manages metadata and leader election. Consumer group A (analytics) and group B (fraud) poll the partitions independently and commit offsets to the internal __consumer_offsets topic. Stream processors consume and produce results back. Sinks such as dashboards and databases receive processed data.',
        groups: [[395, 18, 380, 392, 'Kafka cluster (brokers)', 'p']],
        nodes: [
          ['src', 20, 70, 150, 64, 'Event sources', 'web, IoT, payments, DB', 'orange', { d: 'Business systems where events originate: clicks, sensor readings, payments, database changes (CDC).', i: 'user actions & state changes', o: 'raw events to the producer library' }],
          ['prod', 205, 70, 155, 64, 'Producers', 'serialise · partition · batch', 'p', { d: 'Client library inside an application. Serialises key and value to bytes, picks a partition (hash of key, or sticky when key is null), batches records and sends them to the partition leader.', i: 'application objects', o: 'ProduceRequest batches to leader brokers; receives acks' }],
          ['b1', 415, 52, 110, 62, 'Broker 1', 'leader P0', 'slate', { d: 'A Kafka server. Stores partition replicas as segment files on disk and serves produce/fetch requests for partitions it leads.', i: 'produce & fetch requests', o: 'records, acks, replication fetches' }],
          ['b2', 530, 52, 110, 62, 'Broker 2', 'leader P1', 'slate', { d: 'Leader for P1 and follower for P0. Followers continuously fetch new records from the leader to stay in the in-sync replica set (ISR).', i: 'requests + replication fetches', o: 'records, acks' }],
          ['b3', 645, 52, 110, 62, 'Broker 3', 'leader P2', 'slate', { d: 'Leader for P2 and follower for P1. Partition leadership is spread across brokers to balance load.', i: 'requests + replication fetches', o: 'records, acks' }],
          ['log', 415, 140, 340, 92, 'Topic "orders"', 'P0 | P1 | P2 — append-only logs, offsets 0,1,2…', 'p', { d: 'A topic is a named stream. Each partition is an ordered, immutable sequence of records; each record gets the next offset. Ordering is guaranteed only within a partition.', i: 'appended records', o: 'records read by offset' }],
          ['offs', 415, 262, 160, 68, '__consumer_offsets', 'committed offsets', 'amber', { d: 'An internal, compacted Kafka topic where each consumer group commits “next offset to read” per partition, so it can resume after a restart.', i: 'OffsetCommit requests', o: 'last committed offset on restart / rebalance' }],
          ['ctrl', 590, 262, 165, 68, 'KRaft controllers', 'metadata · leader election', 'purple', { d: 'A Raft quorum of controller nodes (replaced ZooKeeper; ZooKeeper mode was removed in Kafka 4.0). Tracks brokers, topics, partition leaders and the ISR, and elects a new leader when a broker fails.', i: 'broker heartbeats & registrations', o: 'metadata updates, leader changes' }],
          ['cg1', 820, 30, 175, 64, 'Consumer group A', 'analytics — 2 consumers', 'blue', { d: 'Consumers sharing a group.id split the partitions between them: each partition is read by exactly one member, which gives parallelism.', i: 'records fetched from partition leaders', o: 'aggregates to dashboards; offset commits' }],
          ['cg2', 820, 118, 175, 64, 'Consumer group B', 'fraud alerts — 1 consumer', 'red', { d: 'A different group.id reads the same records again, completely independently, with its own offsets.', i: 'records from all partitions', o: 'alerts; offset commits' }],
          ['sp', 820, 206, 175, 64, 'Stream processors', 'Kafka Streams · Flink · Spark', 'teal', { d: 'Applications that consume, transform (filter, join, window, aggregate) and produce results back to new topics.', i: 'input topic records', o: 'output topic records' }],
          ['sink', 1018, 118, 145, 64, 'Sinks', 'dashboards, DBs, lake', 'green', { d: 'Final destinations, often fed via Kafka Connect sink connectors.', i: 'processed results', o: 'queries / reports' }]
        ],
        edges: [
          ['src', 'prod', 'events'],
          ['prod', 'log', 'produce (key → partition)', { via: [[385, 102], [385, 186]] }],
          ['log', 'cg1', 'poll / fetch', { via: [[790, 170], [790, 62]] }],
          ['log', 'cg2', 'poll', { via: [[800, 186], [800, 150]] }],
          ['log', 'sp', 'consume', { via: [[790, 200], [790, 238]] }],
          ['sp', 'log', 'produce results', { dash: true, via: [[805, 255], [805, 222]], ly: 18 }],
          ['cg1', 'offs', 'commit offsets', { dash: true, via: [[808, 94], [808, 350], [495, 350]] }],
          ['ctrl', 'b2', 'metadata', { dash: true }],
          ['cg1', 'sink', ''],
          ['sp', 'sink', '']
        ],
        texts: [[20, 410, 'Solid = data path · Dashed = control / metadata path. Consumers PULL; brokers never push.', { size: 12 }]]
      },
      legend: [['orange', 'Sources'], ['p', 'Producer / topic'], ['slate', 'Brokers'], ['purple', 'Controller (KRaft)'], ['amber', 'Offset storage'], ['blue', 'Consumer groups'], ['teal', 'Stream processing']],
      notes: '<div class="callout warn"><b>⚠️ Common mistake:</b> Kafka does not push messages to consumers. Consumers call <code>poll()</code> and fetch batches from the partition <b>leader</b> starting at their offset. That pull model lets slow consumers fall behind without overloading anyone.</div>'
    },

    D: {
      intro: 'Three sources publish into topic <code>events</code> (3 partitions, replication factor 2) on a 3-broker cluster. Two consumer groups read the same partitions independently. Partition numbers are computed with <b>Kafka’s real murmur2 partitioner</b>. Watch the offset table below the diagram — it is the heart of Kafka.',
      whatif: 'Use the buttons above the diagram: <b>publish a burst</b>, <b>add consumers</b> (rebalance, then an <b>idle</b> 4th consumer), <b>fail a broker</b> (follower promoted, no data lost), <b>crash a consumer</b> before it commits (duplicates → at-least-once), or add a <b>new group</b> that starts from <code>earliest</code> or <code>latest</code>.',
      reality: 'Real producers batch many records per request (<code>linger.ms</code>, <code>batch.size</code>), consumers fetch up to <code>max.poll.records</code> (default 500) per poll, and consumers only see records up to the <b>high watermark</b> (replicated to all in-sync replicas). One topic per event type is more common than mixing sources in one topic; one topic is used here to keep the picture readable.'
    },

    E: [
      ['Sources generate events', 'Applications emit facts: a click, a sensor reading, a payment.', 'Events are the raw facts other systems need, at the moment they happen.', 'Event sources (web app, IoT gateway, payment service)', 'User actions / readings', 'An application object, e.g. <code>{customerId:"C7", amount:4500}</code>', 'Handed to the Kafka producer library in the same process.'],
      ['Producer serialises & chooses a partition', 'The producer converts key and value to bytes and computes <code>toPositive(murmur2(key)) % 3</code>.', 'Same key → same partition → per-key ordering is preserved (all events of customer C7 stay in order).', 'Producer (serialiser + partitioner)', 'Key, value, timestamp, headers', 'A serialised record targeted at one partition', 'Record is added to a batch and sent to that partition’s leader broker.'],
      ['Leader broker appends to the log', 'The leader appends the batch to the end of the partition’s active segment and assigns sequential offsets.', 'Append-only sequential disk writes are extremely fast and keep a total order within the partition.', 'Partition leader on a broker', 'ProduceRequest batch', 'Records stored at offsets n, n+1, …; log-end offset (LEO) advances', 'Followers fetch the new records.'],
      ['Followers replicate; producer is acknowledged', 'Follower replicas fetch from the leader; with <code>acks=all</code> the leader acknowledges once all in-sync replicas have the records.', 'Replication makes data survive a broker crash.', 'Follower replicas, ISR, leader', 'New records on the leader', 'Copies on followers; high watermark advances; ack to producer', 'Records become visible to consumers.'],
      ['Consumer groups subscribe; partitions are assigned', 'Each consumer joins a group; the group coordinator assigns every partition to exactly one member of each group.', 'Splitting partitions gives parallelism without two members of the same group processing the same record.', 'Group coordinator (a broker) + assignor', 'Subscriptions and group members', 'Assignment, e.g. C1 → P0,P1 and C2 → P2', 'Each consumer starts fetching from its committed offsets.'],
      ['Consumers poll and process', 'Each consumer fetches records from its partitions’ leaders starting at its position, then processes them.', 'Pull lets each consumer go at its own speed; groups never block each other.', 'Consumers', 'Records from offset <i>position</i> onward', 'Processed results (dashboards, alerts); position advances', 'Consumer commits the offsets it has finished.'],
      ['Offsets are committed', 'The consumer commits “next offset to read” per partition to <code>__consumer_offsets</code>.', 'After a crash or rebalance, consumption resumes from the last committed offset.', 'Consumer + group coordinator', 'Processed position', 'Committed offset per (group, partition)', 'More events arrive; the cycle continues.'],
      ['Retention keeps — then expires — data', 'Records stay after being read. Whole old segments are deleted only when older than <code>retention.ms</code> or beyond <code>retention.bytes</code>.', 'Any group can replay history; new groups can start from the earliest retained offset.', 'Broker log manager', 'Segment age / size', 'Log-start offset moves forward', 'Lagging groups older than log-start reset via <code>auto.offset.reset</code>.']
    ],

    F: [
      { term: 'Event (record)', alias: ['record', 'message', 'event'], def: 'One immutable fact stored in Kafka: a key, a value, a timestamp and optional headers.', purpose: 'The unit of data that is written, stored, replicated and read.', how: 'Serialised to bytes by the producer (e.g. JSON, Avro, Protobuf); Kafka itself only sees bytes.', example: 'key <code>"C7"</code>, value <code>{"orderId":"A102","amount":4500}</code>.', related: 'Topic, partition, offset, serializer', deep: '<p>Records are written in <b>batches</b>; each batch carries a CRC, compression codec and producer id/epoch/sequence numbers (used by the idempotent producer to discard duplicates). A record is never modified in place — to “update”, produce a new record with the same key; with <code>cleanup.policy=compact</code> Kafka eventually keeps only the latest value per key.</p>' },
      { term: 'Topic', def: 'A named, logical stream of records, e.g. <code>orders</code> or <code>sensor-readings</code>.', purpose: 'Groups related events so producers and consumers can refer to them by name.', how: 'Physically split into one or more partitions spread across brokers.', example: 'Topic <code>payments</code> with 6 partitions and replication factor 3.', related: 'Partition, retention, replication factor', deep: '<p>Topic configs include <code>partitions</code>, <code>replication.factor</code>, <code>retention.ms</code> (default 7 days), <code>retention.bytes</code>, <code>cleanup.policy</code> (delete/compact) and <code>min.insync.replicas</code>. Partitions can be increased later but not decreased, and increasing them changes key → partition mapping for future records.</p>' },
      { term: 'Partition', def: 'An ordered, append-only, immutable log — one slice of a topic.', purpose: 'The unit of parallelism, ordering and replication.', how: 'Records are appended at the end and given increasing offsets. Keyed records go to <code>toPositive(murmur2(key)) % numPartitions</code>.', example: 'All events for customer C7 land in the same partition, so they stay in order.', related: 'Offset, leader, consumer group', deep: '<p><b>Ordering is guaranteed only within a partition</b>, never across a whole topic. A partition is stored as a sequence of <b>segment</b> files (<code>.log</code>, <code>.index</code>, <code>.timeindex</code>); retention deletes whole closed segments. The maximum useful parallelism of one consumer group equals the number of partitions.</p>' },
      { term: 'Offset', def: 'A record’s sequential position number inside one partition: 0, 1, 2, …', purpose: 'Uniquely identifies a record within a partition and lets consumers remember where they are.', how: 'Assigned by the leader on append; consumers track a <i>position</i> and periodically <i>commit</i> it.', example: '“Analytics has committed offset 5 on P1” = it has processed offsets 0–4 and will read 5 next.', related: 'Committed offset, consumer lag, log-end offset', deep: '<p>Key offsets: <b>log-start offset</b> (oldest retained), <b>high watermark</b> (last offset replicated to all ISR — consumers read only below it), <b>log-end offset</b> (next offset to be written). <b>Consumer lag</b> = LEO − committed offset. Offsets are per partition, so “offset 5” means nothing without the partition.</p>' },
      { term: 'Broker', def: 'A Kafka server that stores partitions on disk and serves produce and fetch requests.', purpose: 'Provides storage and network I/O; a cluster of brokers gives scale and fault tolerance.', how: 'Each broker leads some partitions and follows others; clients discover leaders from cluster metadata.', example: 'A 3-broker cluster where broker 1 leads P0 and follows P2.', related: 'Cluster, leader, replica, controller', deep: '<p>Brokers rely on the OS page cache and sequential I/O, and use <b>zero-copy</b> (<code>sendfile</code>) to send log bytes to consumers, which is why a single broker can serve hundreds of MB/s. One broker acts as <b>group coordinator</b> for each consumer group.</p>' },
      { term: 'Producer', def: 'A client that publishes records to topics.', purpose: 'Turns application events into durable records in Kafka.', how: 'Serialises, partitions, batches (<code>linger.ms</code>, <code>batch.size</code>), compresses and sends to partition leaders; retries on failure.', example: 'The payment service calls <code>producer.send("orders", "C7", json)</code>.', related: 'Partitioner, acks, idempotence', deep: '<p><code>acks=0</code> (fire-and-forget), <code>acks=1</code> (leader only), <code>acks=all</code> (all in-sync replicas; combine with <code>min.insync.replicas=2</code>). <code>enable.idempotence=true</code> (default since Kafka 3.0) prevents duplicates from retries. Null-key records use the <b>sticky partitioner</b>: fill a batch for one partition, then switch.</p>' },
      { term: 'Consumer group', alias: ['consumer', 'consumer groups'], def: 'A set of consumers sharing a <code>group.id</code> that divide a topic’s partitions among themselves.', purpose: 'Scales consumption horizontally while ensuring each record is processed by one member of the group.', how: 'The group coordinator assigns each partition to exactly one member; different groups read independently.', example: 'Analytics group (2 consumers) and Fraud group (1 consumer) both read every order.', related: 'Rebalance, assignor, committed offset', deep: '<p>If consumers &gt; partitions, extra consumers sit <b>idle</b>. Membership changes trigger a <b>rebalance</b>: eager protocols revoke all partitions first; the cooperative-sticky assignor moves only what must move; the new consumer protocol (KIP-848, GA in Kafka 4.0) moves reconciliation to the broker. Liveness uses heartbeats (<code>session.timeout.ms</code>) and <code>max.poll.interval.ms</code>.</p>' },
      { term: 'Replication & ISR', alias: ['replication', 'isr', 'in-sync replicas', 'leader', 'follower'], def: 'Each partition is copied to <i>replication-factor</i> brokers: one leader and followers. The in-sync replicas (ISR) are those fully caught up.', purpose: 'Survive broker failures without losing acknowledged data.', how: 'Followers fetch from the leader. If the leader dies, the controller elects a new leader from the ISR.', example: 'RF=3, <code>min.insync.replicas=2</code>, <code>acks=all</code>: a write succeeds only when at least 2 replicas have it.', related: 'High watermark, controller, unclean leader election', deep: '<p>All produce and (by default) fetch traffic goes to the leader. A follower that falls behind more than <code>replica.lag.time.max.ms</code> is removed from the ISR. <code>unclean.leader.election.enable=false</code> (default) refuses to elect an out-of-sync replica, trading availability for no data loss.</p>' },
      { term: 'Retention', alias: ['retention.ms', 'log compaction'], def: 'The rule deciding how long records stay in a partition.', purpose: 'Lets many consumers read and re-read history, independent of whether anyone has consumed it.', how: '<code>cleanup.policy=delete</code> removes whole old segments by age (<code>retention.ms</code>) or size (<code>retention.bytes</code>); <code>compact</code> keeps the latest record per key.', example: 'Clickstream retained 7 days; a customer-profile topic compacted forever.', related: 'Segment, log-start offset, auto.offset.reset', deep: '<p>Deletion is by <b>segment</b>, so a record may live slightly longer than <code>retention.ms</code>. A group whose committed offset is below the new log-start offset gets <i>OffsetOutOfRange</i> and resets according to <code>auto.offset.reset</code> (<code>earliest</code>, <code>latest</code> or <code>none</code>).</p>' },
      { term: 'KRaft controller', alias: ['kraft', 'controller', 'zookeeper'], def: 'The Raft-based quorum of controller nodes that manages cluster metadata.', purpose: 'Tracks brokers, topics, partitions, leaders and ISR; performs leader election.', how: 'Metadata is itself stored as an event log (<code>__cluster_metadata</code>) replicated with Raft; brokers fetch updates.', example: 'Broker 1 stops heartbeating → controller makes broker 2 the leader for P0.', related: 'Broker, leader election, ZooKeeper (legacy)', deep: '<p>KRaft (KIP-500) replaced Apache ZooKeeper; ZooKeeper mode was <b>removed in Kafka 4.0</b>. Older textbooks still describe ZooKeeper storing metadata — mention both in exams, noting KRaft is current.</p>' }
    ],

    G: function () {
      const key = 'C7', N = 3;
      const r = VCS.kafkaPartition(key, N);
      const hex = n => '0x' + (n >>> 0).toString(16).toUpperCase().padStart(8, '0');
      const p = r.p;
      const before = [4, 2, 7]; // log-end offsets before the write
      const off = before[p];
      const after = before.slice(); after[p]++;
      return {
        intro: 'A customer places an order on the website. Follow one record from the application to two consumer groups — every number is computed live with Kafka’s real partitioner.',
        steps: [
          ['The event the application creates', `<div class="calc">{ "orderId": "A102", "customerId": "C7", "amount": 4500, "ts": "2026-03-14T10:15:02Z" }</div>
            <p>The developer chooses <b>customerId</b> as the record key, because all events of one customer must stay in order (e.g. “order placed” before “order cancelled”).</p>
            <div class="calc">topic = "orders"   partitions = ${N}   replication.factor = 3   acks = all</div>`],
          ['Serialisation', `<p>Kafka stores bytes. The key serialiser turns <code>"C7"</code> into UTF-8 bytes; the value serialiser turns the JSON into bytes.</p>
            <div class="calc">key bytes  = [0x43 ('C'), 0x37 ('7')]   (2 bytes)
value bytes = ${JSON.stringify({ orderId: 'A102', customerId: 'C7', amount: 4500, ts: '2026-03-14T10:15:02Z' }).length} bytes of compact UTF-8 JSON</div>`],
          ['Partition calculation: hash(key) % numPartitions', `<p>The default partitioner computes <code>toPositive(murmur2(keyBytes)) % numPartitions</code>:</p>
            <div class="calc">murmur2("C7")              = ${r.h}  (${hex(r.h)})
toPositive = h &amp; 0x7FFFFFFF  = ${r.pos}
${r.pos} % ${N}               = <span class="hl">${p}</span>   → partition P${p}</div>
            <p class="muted">Every future record with key <code>C7</code> produces the same hash, so it always goes to P${p}.</p>`],
          ['Leader appends and assigns the offset', `<p>Before the write, the log-end offsets (next offset to be written) were:</p>
            <div class="table-wrap"><table class="data"><thead><tr><th>Partition</th><th>Leader</th><th class="num">LEO before</th><th class="num">LEO after</th></tr></thead><tbody>
            ${[0, 1, 2].map(i => `<tr class="${i === p ? 'hl' : ''}"><td>P${i}</td><td>Broker ${i + 1}</td><td class="num">${before[i]}</td><td class="num">${after[i]}</td></tr>`).join('')}
            </tbody></table></div>
            <div class="calc">Record stored at <span class="hl">P${p}, offset ${off}</span>  (offsets 0–${off - 1} already exist)</div>`],
          ['Replication and acknowledgement', `<p>The two followers of P${p} fetch offset ${off}. With <code>acks=all</code> and <code>min.insync.replicas=2</code>, the leader replies to the producer only when the in-sync replicas have it; the high watermark of P${p} moves to ${off + 1}, making the record visible to consumers.</p>
            <div class="calc">RecordMetadata{ topic=orders, partition=${p}, offset=${off} }   ← returned to the producer</div>`],
          ['Two consumer groups read it independently', `<p>Committed offsets <b>before</b> consumption (next offset each group will read):</p>
            <div class="table-wrap"><table class="data"><thead><tr><th>Group</th><th>Consumer owning P${p}</th><th class="num">P0</th><th class="num">P1</th><th class="num">P2</th><th class="num">Lag (total)</th></tr></thead><tbody>
            <tr><td>analytics</td><td>${p === 2 ? 'C2' : 'C1'}</td>${[0, 1, 2].map(i => `<td class="num">${before[i]}</td>`).join('')}<td class="num">${after.reduce((a, b) => a + b, 0) - before.reduce((a, b) => a + b, 0)}</td></tr>
            <tr><td>fraud</td><td>F1</td>${[0, 1, 2].map(i => `<td class="num">${before[i] - (i === p ? 2 : 0)}</td>`).join('')}<td class="num">${after.reduce((a, b) => a + b, 0) - before.reduce((a, b) => a + b, 0) + 2}</td></tr>
            </tbody></table></div>
            <p>After both groups poll and commit:</p>
            <div class="table-wrap"><table class="data"><thead><tr><th>Group</th><th class="num">P0</th><th class="num">P1</th><th class="num">P2</th><th class="num">Lag</th></tr></thead><tbody>
            <tr class="hl"><td>analytics</td>${after.map(v => `<td class="num">${v}</td>`).join('')}<td class="num">0</td></tr>
            <tr class="hl"><td>fraud</td>${after.map(v => `<td class="num">${v}</td>`).join('')}<td class="num">0</td></tr>
            </tbody></table></div>
            <p>The fraud group was 2 records behind on P${p}; it read offsets ${off - 2}, ${off - 1} and ${off} in one poll. The record at P${p}:${off} is still on disk for both — and for any future group.</p>`]
        ],
        result: `<p>The order event is stored once at <b>P${p}, offset ${off}</b>, replicated to 3 brokers, and consumed by <b>two independent groups</b>, each now with committed offset <b>${off + 1}</b> on P${p}.</p>`,
        interpret: `Partition choice depends only on the key and the partition count; offsets are per partition; each group tracks its own progress; reading does not remove data. If the topic were expanded to 4 partitions, <code>${r.pos} % 4 = ${r.pos % 4}</code> — C7’s future events would move to P${r.pos % 4}, breaking per-key ordering across the change. That is why partition counts are planned up front.`,
        tryit: (() => {
          const k = 'C42', rr = VCS.kafkaPartition(k, 6);
          return [`A record with key <code>"${k}"</code> is produced to a topic with <b>6</b> partitions. murmur2("${k}") = ${rr.h}. Which partition does it go to, and what offset does it get if that partition’s log-end offset is 12?`,
            `<div class="calc">toPositive(${rr.h}) = ${rr.h} &amp; 0x7FFFFFFF = ${rr.pos}
${rr.pos} % 6 = <span class="hl">${rr.p}</span>  → partition P${rr.p}
offset assigned = current log-end offset = <span class="hl">12</span> (LEO becomes 13)</div>`];
        })()
      };
    },

    H: {
      intro: 'Kafka is often confused with message queues and with stream processors. They solve different problems.',
      tables: [
        {
          title: 'Kafka vs RabbitMQ vs REST APIs / polling',
          head: ['Aspect', 'Apache Kafka', 'RabbitMQ (classic queues)', 'REST API / polling'],
          rows: [
            ['Core model', 'Distributed, partitioned <b>log</b>', 'Message <b>broker</b> with queues & exchanges', 'Synchronous request → response'],
            ['After a message is read', 'Kept until retention expires; replayable', 'Removed once acknowledged', 'Nothing stored; caller must retry'],
            ['Delivery', 'Consumers <b>pull</b> from offsets', 'Broker <b>pushes</b> to consumers (prefetch)', 'Client calls server'],
            ['Multiple readers', 'Any number of groups, independent offsets', 'Needs a queue per consumer (fanout exchange)', 'Each caller makes its own call'],
            ['Ordering', 'Per partition', 'Per queue (weakened by competing consumers/redelivery)', 'None across calls'],
            ['Throughput', 'Very high (millions/s, sequential disk)', 'High, lower at large scale', 'Limited by request/response'],
            ['Routing', 'Simple (topic + partition)', 'Rich (direct, topic, headers exchanges)', 'URL endpoints'],
            ['Best for', 'Event streaming, pipelines, replay, CDC', 'Task queues, complex routing, per-message acks', 'Request/response, CRUD, low-volume integration']
          ]
        },
        {
          title: 'Event streaming vs message queue vs event storage vs stream processing',
          head: ['Concept', 'What it means', 'Example'],
          rows: [
            ['Event streaming', 'Continuously publishing and subscribing to unbounded streams of events.', 'Kafka topics, Amazon Kinesis'],
            ['Message queue', 'Hand a task to exactly one worker; message removed on ack.', 'RabbitMQ, Amazon SQS'],
            ['Event storage', 'Keeping the event history durable and replayable.', 'Kafka retention / compaction, event-sourcing stores'],
            ['Stream processing', 'Computing over streams: filter, join, window, aggregate.', 'Kafka Streams, Apache Flink, Spark Structured Streaming']
          ]
        }
      ],
      choose: {
        options: ['Kafka', 'RabbitMQ', 'REST API'],
        questions: [
          ['Do several independent systems need the same events?', [3, 1, 0], [0, 2, 1], 'Kafka lets any number of groups read the same records with their own offsets.'],
          ['Must you replay past events (reprocess after a bug, rebuild a database)?', [3, 0, 0], [0, 1, 1], 'Only a retained log supports replay; queues delete on ack.'],
          ['Is the volume very high (100k+ events/second)?', [3, 1, 0], [0, 1, 1], 'Partitioned sequential logs scale horizontally.'],
          ['Do you need complex per-message routing rules or priorities?', [0, 3, 0], [1, 0, 0], 'RabbitMQ exchanges and priority queues route each message flexibly.'],
          ['Does the caller need an immediate answer (e.g. “is this password correct?”)?', [0, 0, 3], [1, 1, 0], 'Request/response is synchronous by design; Kafka is asynchronous.']
        ]
      }
    },

    I: {
      adv: [
        ['High throughput, low latency', 'Sequential disk writes, batching and zero-copy reads: millions of events/second with millisecond latency.'],
        ['Durability & replay', 'Data is retained and replicated, so consumers can re-read history after a crash or bug fix.'],
        ['Decoupling', 'Producers do not know who consumes; adding a new consumer group needs no producer change.'],
        ['Horizontal scalability', 'Add partitions and brokers; consumer groups parallelise across partitions.'],
        ['Fault tolerance', 'Leader/follower replication with automatic leader election.']
      ],
      dis: [
        ['Operational complexity', 'Brokers, controllers, partitions, replication, monitoring lag — hard to run well yourself.'],
        ['No global ordering', 'Order is guaranteed only within a partition.'],
        ['Partition planning', 'Too few limits parallelism; increasing them later remaps keys.'],
        ['No built-in rich routing or per-message priority', 'Routing is by topic/partition only.'],
        ['Exactly-once is not automatic', 'Requires idempotent producers, transactions and careful consumer design.']
      ],
      lim: [
        ['Synchronous request/response', 'A login check needs an immediate answer — use an API.'],
        ['Small, low-volume apps', 'A simple queue or database table is cheaper to run.'],
        ['Large files', 'Records should be small (default max ~1 MB); store files in object storage and send references.'],
        ['Ad-hoc queries', 'Kafka is not a database: you cannot “SELECT … WHERE amount > 1000” over a topic without a stream processor.'],
        ['Strict global order across all events', 'Use a single partition (losing parallelism) or a different design.']
      ],
      apps: [
        ['LinkedIn', 'Created Kafka for activity tracking; processes trillions of messages per day.'],
        ['Uber', 'Trip, pricing and driver-location events feed real-time matching and surge pricing.'],
        ['Netflix', 'Real-time data pipelines and monitoring events.'],
        ['Banks & payments', 'Streaming transactions into fraud-detection models within milliseconds.'],
        ['IoT & logistics', 'Telemetry from vehicles and sensors; change-data-capture (Debezium) from databases.']
      ]
    },

    J: {
      defs: [
        ['Apache Kafka', `A ${kw('distributed event-streaming platform')} that stores streams of records in ${kw('partitioned')}, ${kw('replicated')}, ${kw('append-only logs')} so that ${kw('producers')} and ${kw('consumers')} are ${kw('decoupled')}.`],
        ['Partition', `An ${kw('ordered, immutable')} sequence of records within a topic; the unit of ${kw('parallelism')} and ${kw('ordering')}.`],
        ['Offset', `A ${kw('sequential id')} of a record ${kw('within a partition')}, used by consumers to track their position.`],
        ['Consumer group', `A set of consumers sharing a ${kw('group.id')} where ${kw('each partition is consumed by exactly one member')}, enabling ${kw('parallel consumption')}.`],
        ['Retention', `The policy (${kw('time or size')}, or ${kw('compaction')}) that decides when records are deleted — ${kw('independent of consumption')}.`]
      ],
      two: [
        ['What is an offset in Kafka?', '<p>An offset is a <mark class="kw">sequential number</mark> that identifies a record’s position <mark class="kw">within a partition</mark> (0, 1, 2…). Consumers <mark class="kw">commit</mark> offsets to remember how far they have read.</p>'],
        ['State two differences between Kafka and a traditional message queue.', '<p>(1) Kafka <mark class="kw">retains</mark> messages after they are read (until retention expires) whereas a queue <mark class="kw">deletes</mark> them on acknowledgement. (2) In Kafka consumers <mark class="kw">pull</mark> and many <mark class="kw">consumer groups</mark> can read the same data independently; a queue usually delivers each message to one consumer.</p>'],
        ['Why does Kafka guarantee ordering only within a partition?', '<p>Each partition is a <mark class="kw">separate append-only log</mark> written by a single leader, so offsets are ordered inside it. Different partitions live on different brokers and are written <mark class="kw">in parallel</mark>, so there is no global sequence across them.</p>']
      ],
      five: [
        ['With a diagram, explain how a consumer group divides partitions among its consumers. What happens when a consumer is added?', `<h4>Diagram cue</h4><pre>Topic T: [P0] [P1] [P2]
Group A:  C1 ← P0,P1    C2 ← P2
Group B:  F1 ← P0,P1,P2   (independent offsets)</pre>
          <h4>Answer</h4><ul><li>A <mark class="kw">consumer group</mark> is identified by <code>group.id</code>; the <mark class="kw">group coordinator</mark> assigns <mark class="kw">each partition to exactly one consumer</mark> in the group (1 mark).</li>
          <li>Different groups read the same partitions <mark class="kw">independently</mark>, each with its own committed offsets (1 mark).</li>
          <li>Adding a consumer triggers a <mark class="kw">rebalance</mark>: partitions are reassigned, e.g. C1←P0, C2←P1, C3←P2 (1 mark).</li>
          <li>If consumers exceed partitions, extra consumers are <mark class="kw">idle</mark>: max parallelism = number of partitions (1 mark).</li>
          <li>After reassignment, each new owner resumes from the group’s <mark class="kw">last committed offset</mark>, so uncommitted records may be reprocessed (1 mark).</li></ul>`],
        ['Explain how Kafka achieves fault tolerance through replication.', `<h4>Diagram cue</h4><pre>P0: Leader(B1) → Follower(B2), Follower(B3)    ISR = {B1,B2,B3}
B1 fails → controller elects B2 (in ISR) as new leader</pre>
          <ul><li>Each partition has a <mark class="kw">replication factor</mark>; one replica is the <mark class="kw">leader</mark>, others are <mark class="kw">followers</mark> that fetch from it.</li>
          <li>Replicas that are caught up form the <mark class="kw">in-sync replica set (ISR)</mark>.</li>
          <li>With <code>acks=all</code> and <code>min.insync.replicas</code>, a write is acknowledged only when enough ISR members have it, so <mark class="kw">acknowledged data is not lost</mark>.</li>
          <li>On broker failure the <mark class="kw">controller</mark> (KRaft quorum; ZooKeeper in older versions) <mark class="kw">elects a new leader</mark> from the ISR; clients refresh metadata and continue.</li>
          <li>Consumers read only up to the <mark class="kw">high watermark</mark>, so they never see records that could disappear in a failover.</li></ul>`]
      ],
      ten: [
        ['Describe the architecture of Apache Kafka. Explain how data flows from producers to multiple consumer groups, including partitions, offsets, replication and retention. Use a diagram and an example.', `<h4>Introduction</h4><p>Apache Kafka is a <mark class="kw">distributed event-streaming platform</mark> originally built at LinkedIn. It stores streams of records in <mark class="kw">partitioned, replicated, append-only logs</mark>, decoupling systems that produce data from systems that consume it.</p>
          <h4>Core components</h4><ul><li><b>Producers</b> serialise records (key, value, timestamp) and choose a partition with <code>hash(key) % partitions</code>.</li><li><b>Brokers</b> store partitions on disk; a cluster spreads leadership across brokers.</li><li><b>Topics</b> are named streams divided into <b>partitions</b>; each record gets a sequential <b>offset</b>.</li><li><b>Consumers</b> in <b>consumer groups</b> pull records; each partition goes to one member per group.</li><li>The <b>KRaft controller</b> quorum manages metadata and leader election (formerly ZooKeeper).</li></ul>
          <h4>Diagram</h4><pre>Sources → Producers ──► [Broker1: P0(L) P2(F)] [Broker2: P1(L) P0(F)] [Broker3: P2(L) P1(F)]
                               │ poll                       │ poll
                     Group A: C1(P0,P1) C2(P2)        Group B: F1(P0,P1,P2)
                     commit offsets → __consumer_offsets</pre>
          <h4>Data flow</h4><ol><li>Producer sends a batch to the partition <mark class="kw">leader</mark>; leader appends and assigns offsets.</li><li>Followers replicate; with <code>acks=all</code> the producer is acknowledged once the ISR has the data.</li><li>Consumers <mark class="kw">poll</mark> from their position, process, and <mark class="kw">commit offsets</mark>.</li><li>Records are <mark class="kw">retained</mark> after reading until <code>retention.ms</code>/<code>retention.bytes</code> expires, so new groups can replay.</li></ol>
          <h4>Example</h4><p>An order event with key C7 is hashed to P2 and stored at offset 7; the analytics group and the fraud group both read offset 7 and commit 8 independently.</p>
          <h4>Advantages & limitations</h4><p>High throughput, durability, replay and decoupling; but operational complexity and ordering only per partition.</p>
          <h4>Conclusion</h4><p>Kafka’s log-centric design — partitions for parallelism, offsets for independent progress, replication for durability and retention for replay — makes it the backbone of real-time data pipelines.</p>`],
        ['“Kafka is just a message queue.” Critically evaluate this statement, comparing Kafka with RabbitMQ and explaining delivery semantics (at-most-once, at-least-once, exactly-once).', `<h4>Introduction</h4><p>The statement is <b>partly true but misleading</b>: Kafka can be used like a queue, but it is fundamentally a <mark class="kw">distributed commit log</mark> for event streaming.</p>
          <h4>Similarities</h4><p>Both decouple producers and consumers asynchronously and buffer messages between them.</p>
          <h4>Differences</h4><ul><li>Kafka <mark class="kw">retains</mark> records and supports <mark class="kw">replay</mark>; RabbitMQ deletes on ack.</li><li>Kafka consumers <mark class="kw">pull</mark> and track <mark class="kw">offsets</mark>; RabbitMQ <mark class="kw">pushes</mark> with per-message acks.</li><li>Kafka scales by <mark class="kw">partitions</mark> and many independent <mark class="kw">consumer groups</mark>; RabbitMQ offers rich <mark class="kw">routing</mark> via exchanges.</li></ul>
          <h4>Delivery semantics</h4><ul><li><b>At-most-once:</b> commit offset <i>before</i> processing — a crash loses records.</li><li><b>At-least-once:</b> process, then commit — a crash before commit causes <mark class="kw">reprocessing</mark> (duplicates). Default practical choice.</li><li><b>Exactly-once:</b> <mark class="kw">idempotent producer</mark> + <mark class="kw">transactions</mark> (read-process-write committed atomically with offsets), or idempotent consumers.</li></ul>
          <h4>Diagram</h4><pre>poll → process → commit   (crash between process and commit ⇒ duplicate)</pre>
          <h4>Conclusion</h4><p>Kafka is better described as an <b>event-streaming platform with durable storage</b>. Choose RabbitMQ for task queues and complex routing; choose Kafka for high-volume streams consumed by many systems with replay.</p>`]
      ],
      compare: [
        ['Compare Kafka and RabbitMQ under: storage model, consumption model, ordering, scalability, and typical use. (6 marks)', '<div class="table-wrap"><table><thead><tr><th>Point</th><th>Kafka</th><th>RabbitMQ</th></tr></thead><tbody><tr><td>Storage</td><td>Retained log, replayable</td><td>Deleted on ack</td></tr><tr><td>Consumption</td><td>Pull, offsets, consumer groups</td><td>Push, per-message ack</td></tr><tr><td>Ordering</td><td>Per partition</td><td>Per queue</td></tr><tr><td>Scale</td><td>Partitions across brokers</td><td>Queues/clusters, lower ceiling</td></tr><tr><td>Use</td><td>Streaming, pipelines, CDC</td><td>Task queues, routing</td></tr></tbody></table></div><p class="exam-tip">1 mark per correctly contrasted row, +1 for a justified use-case example.</p>']
      ],
      numerical: [
        ['A topic has 4 partitions with log-end offsets P0=120, P1=98, P2=143, P3=110. Group G has committed offsets P0=100, P1=98, P2=120, P3=105. (a) Compute the lag per partition and total lag. (b) If G has 6 consumers, how many are idle?', `<div class="calc">(a) lag = LEO − committed
P0: 120 − 100 = 20
P1:  98 −  98 =  0
P2: 143 − 120 = 23
P3: 110 − 105 =  5
total lag = <span class="hl">48 records</span>

(b) Each partition is assigned to exactly one consumer in a group:
4 partitions → at most 4 active consumers → 6 − 4 = <span class="hl">2 idle consumers</span></div><p class="exam-tip">Marks: formula (1), each lag (½ each), total (1), idle reasoning (1), answer (1).</p>`]
      ],
      marks: '<ul class="mb-0"><li><b>Definition with keywords</b> (distributed, partitioned, replicated log): 1–2 marks.</li><li><b>Labelled diagram</b> with producers, brokers, partitions, consumer groups: 2–3 marks.</li><li><b>Mechanism</b>: offsets, consumer-group assignment, replication, retention: 1 mark each.</li><li><b>Example</b> with a concrete key/partition/offset: 1–2 marks.</li><li><b>Evaluation</b> (advantage + limitation) and a conclusion: 1–2 marks.</li></ul>',
      keywords: ['distributed event streaming', 'producer / consumer', 'broker', 'topic', 'partition', 'offset', 'consumer group', 'append-only log', 'replication / ISR', 'retention', 'decoupling', 'pull model']
    },

    K: [
      { t: 'mcq', q: 'Within a single consumer group, how many consumers can read a given partition at the same time?', o: ['Exactly one', 'All of them', 'Up to the replication factor', 'One per broker'], a: 0, why: 'The group coordinator assigns each partition to exactly one member of a group; that is how a group avoids processing a record twice.', no: [null, 'That would duplicate processing inside the group; different GROUPS can all read it.', 'Replication factor is about storage copies, not readers.', 'Brokers do not limit readers per partition.'] },
      { t: 'tf', q: 'True or false: once every consumer group has read a record, Kafka deletes it.', a: false, why: 'False. Deletion is controlled only by retention (time/size) or compaction. Consumption does not delete anything — that is what lets a new group replay history.' },
      { t: 'fill', q: 'A record’s sequential position number within a partition is called its ____.', a: ['offset'], why: 'Offsets (0, 1, 2…) are assigned by the partition leader on append and are only meaningful within one partition.' },
      { t: 'num', q: 'A topic has 5 partitions. A record’s key hashes to toPositive(murmur2(key)) = 1,234,567. Which partition number receives it?', a: 2, tol: 0, why: '1,234,567 mod 5: 1,234,565 is divisible by 5, remainder 2 → P2.' },
      { t: 'order', q: 'Arrange the life of one record in the correct order.', o: ['Producer serialises key and value', 'Partitioner computes hash(key) % partitions', 'Leader broker appends and assigns an offset', 'Followers replicate; producer receives ack', 'Consumer polls from its position', 'Consumer commits the next offset'], why: 'Serialise → choose partition → append at leader → replicate/ack (high watermark advances) → consumer fetches → commit. Consumers cannot see a record before it is replicated to the ISR.' },
      { t: 'scn', q: 'Your analytics group has 3 consumers reading a 3-partition topic and still cannot keep up. You add a 4th consumer. What happens?', o: ['Throughput rises by 33%', 'The 4th consumer stays idle; add partitions instead', 'Kafka splits one partition between two consumers', 'The 4th consumer reads duplicates of all partitions'], a: 1, why: 'Max parallelism of a group equals the partition count. With 3 partitions, the 4th consumer receives no assignment. Increase partitions (planning for key remapping) or make each consumer faster.', no: ['No partition is available to give it.', null, 'A partition is never split between members of the same group.', 'That would be a different group, not a 4th member.'] },
      { t: 'scn', q: 'A consumer processes records 40–49 and sends 10 emails, then crashes before committing. After restart it sends the same 10 emails again. Which setting or design fixes this?', o: ['Increase retention.ms', 'Make processing idempotent (or use transactions / commit atomically with output)', 'Set acks=0 on the producer', 'Add more partitions'], a: 1, why: 'This is at-least-once delivery: offsets were committed after processing, so a crash causes reprocessing. Idempotent processing (dedupe by key/offset) or transactional read-process-write gives effectively-once results.', no: ['Retention does not affect where the consumer resumes.', null, 'acks=0 risks losing writes; it does nothing for consumer duplicates.', 'Partition count does not change commit semantics.'] },
      { t: 'match', q: 'Match each component to its job.', o: [['Producer', 'Serialises records and chooses a partition'], ['Broker', 'Stores partition replicas and serves fetches'], ['KRaft controller', 'Manages metadata and elects partition leaders'], ['__consumer_offsets', 'Stores committed offsets per group'], ['Follower replica', 'Copies the leader’s log for fault tolerance']], why: 'These roles are distinct: producers write, brokers store/serve, controllers manage metadata, the offsets topic stores progress, followers provide redundancy.' },
      { t: 'mcq', q: 'Which guarantee does Kafka give about ordering?', o: ['Total order across the whole topic', 'Order within each partition', 'Order by timestamp across topics', 'No ordering at all'], a: 1, why: 'Each partition is a single append-only log, so offsets are ordered there. There is no global order across partitions.', no: ['Partitions are written in parallel on different brokers.', null, 'Timestamps are not used to order delivery.', 'Ordering within a partition is strictly guaranteed.'] },
      { t: 'tf', q: 'True or false: with acks=all and min.insync.replicas=2 on a topic with replication factor 3, an acknowledged write survives the failure of any single broker.', a: true, why: 'True. The ack is sent only after at least 2 in-sync replicas have the record, so one broker failure still leaves a replica holding it, and the controller elects a leader from the ISR.' },
      { t: 'mcq', q: 'A brand-new consumer group with auto.offset.reset=latest subscribes to a topic holding 1 million retained records. What does it read first?', o: ['Offset 0 of each partition', 'Only records produced after it joined', 'The last 500 records', 'Nothing until retention expires'], a: 1, why: 'With no committed offsets, “latest” starts at the log-end offset, so only new records are read. “earliest” would start at the log-start offset and replay history.', no: ['That is auto.offset.reset=earliest.', null, '500 is the default max.poll.records, unrelated.', 'Retention has nothing to do with it.'] }
    ],

    L: {
      scenario: 'Your friend runs an online shop. Orders go into a database, and the warehouse, the email service and a new fraud checker each query that database every few seconds. It is getting slow, and when the email service was down for an hour, customers never got their emails. They ask: “Why would Kafka help me?”',
      model: '<p>“Right now every service keeps asking your database ‘anything new?’, which loads it and loses events when a service is down. With Kafka, your shop <b>publishes each order once</b> as an event to an <b>orders topic</b>. Kafka stores it <b>durably</b>, in order, on several servers. The warehouse, email and fraud services are separate <b>consumer groups</b>: each reads every order at its own speed and remembers its place with an <b>offset</b>. If the email service is down for an hour, the orders are still in Kafka — when it comes back it continues from its last committed offset and sends every missed email. Adding a new service later doesn’t change your shop at all; it just starts reading. Kafka does add servers to run, so for a tiny shop a managed service makes sense.”</p>',
      checklist: ['Publish once, many independent readers (decoupling)', 'Events are stored durably / retained, not deleted on read', 'Consumer groups and offsets (resume after downtime)', 'Ordering per key/partition (e.g. per order or customer)', 'Scalability via partitions', 'An honest cost/complexity trade-off']
    },

    M: {
      myths: [
        ['Kafka deletes a message once it is consumed.', 'Records are deleted only by retention (time/size) or compaction.', 'This is the single biggest difference from a queue and the reason replay is possible.'],
        ['Kafka keeps all events of a topic in one global order.', 'Order is guaranteed only within a partition.', 'Use the same key for events that must stay in order.'],
        ['Adding consumers always increases throughput.', 'Beyond the partition count, extra consumers in a group are idle.', 'Parallelism is bounded by partitions.'],
        ['Kafka pushes messages to consumers.', 'Consumers pull (poll) batches from offsets they control.', 'Pull lets each consumer go at its own pace.'],
        ['Kafka is a stream processor.', 'Kafka stores and transports streams; processing is done by Kafka Streams, Flink, Spark, etc.', 'Exams often ask you to distinguish storage from processing.'],
        ['Kafka needs ZooKeeper.', 'Modern Kafka uses the built-in KRaft controller quorum; ZooKeeper mode was removed in 4.0.', 'Mention both if your syllabus uses older material.']
      ],
      sheet: {
        def: 'Distributed event-streaming platform storing records in partitioned, replicated, append-only logs; producers write, consumers in groups pull and track offsets.',
        flow: 'Source → Producer (serialise, hash(key)%P) → Leader broker append (offset n) → Followers replicate (ISR, acks=all) → Consumer group poll → commit offset → retention deletes old segments',
        points: ['Topic = named stream; partition = ordered log; offset = position in a partition.', 'Same key → same partition → per-key order.', 'In a group, one partition → one consumer; extra consumers idle.', 'Different groups read independently with their own committed offsets.', 'Reading never deletes; retention/compaction does. Replication + ISR survive broker failure.'],
        keywords: ['partition', 'offset', 'consumer group', 'replication', 'retention'],
        formula: 'partition = toPositive(murmur2(key)) % numPartitions;  lag = LEO − committed offset'
      }
    }
  });
})();
