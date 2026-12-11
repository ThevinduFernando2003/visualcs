/* =========================================================
   VisualCS simulation — Apache Kafka
   A real state model (partition logs, replicas, consumer groups,
   positions, committed offsets, retention, broker failure) drives
   every frame. Partitions are chosen with Kafka's real murmur2
   partitioner (VCS.kafkaPartition from js/content/kafka.js).
   ========================================================= */
(function () {
  const VCS = window.VCS;

  VCS.defineSim('kafka', function (kit) {
    const NP = 3;
    const LEAD = [1, 2, 3];      // broker holding the leader of P0, P1, P2
    const FOLL = [2, 3, 1];      // broker holding the follower of P0, P1, P2
    const PROD = { web: 'pw', iot: 'pi', pay: 'pp' };
    const SRC_COL = { web: 'orange', iot: 'teal', pay: 'green' };
    const NAMES = { c1: 'C1', c2: 'C2', c4: 'C3', c5: 'C4', c3: 'F1', c6: 'A1' };
    const GNAME = { an: 'analytics', fr: 'fraud-alerts', au: 'audit' };

    const spec = {
      w: 1100, h: 520, title: 'Kafka simulation: sources, producers, a 3-broker cluster and consumer groups',
      desc: 'Three sources feed three producers. Brokers 1-3 each lead one partition of topic events and hold a follower copy of another. Consumer group analytics has up to four consumers, fraud-alerts has one, audit can join later.',
      groups: [
        [368, 28, 474, 484, 'Kafka cluster · topic "events" (3 partitions, RF = 2)', 'p'],
        [858, 28, 228, 288, 'Group: analytics', 'blue'],
        [858, 324, 228, 88, 'Group: fraud-alerts', 'red'],
        [858, 420, 228, 92, 'Group: audit (joins later)', 'teal']
      ],
      nodes: [
        ['web', 20, 60, 150, 60, 'Web clickstream', 'fast · key = userId', 'orange', { d: 'Emits a click event for every page view — the highest event rate.', o: 'events keyed by user id' }],
        ['iot', 20, 190, 150, 60, 'IoT sensors', 'medium · key = sensorId', 'teal', { d: 'Temperature sensors report readings periodically.', o: 'events keyed by sensor id' }],
        ['pay', 20, 320, 150, 60, 'Payment service', 'slow · key = customerId', 'green', { d: 'Emits one event per payment — low rate, high value.', o: 'events keyed by customer id' }],
        ['pw', 198, 60, 148, 60, 'Producer A', 'web app', 'p', { d: 'Serialises records, computes toPositive(murmur2(key)) % 3, batches and sends to the partition leader.', i: 'click objects', o: 'ProduceRequests' }],
        ['pi', 198, 190, 148, 60, 'Producer B', 'IoT gateway', 'p', { d: 'Same producer library inside the IoT gateway.', i: 'readings', o: 'ProduceRequests' }],
        ['pp', 198, 320, 148, 60, 'Producer C', 'payments', 'p', { d: 'Producer inside the payment service, acks=all.', i: 'payments', o: 'ProduceRequests' }],
        ['b1', 382, 60, 78, 116, 'Broker 1', 'id = 1', 'slate', { d: 'Server storing the leader of P0 and the follower copy of P2.' }],
        ['b2', 382, 190, 78, 116, 'Broker 2', 'id = 2', 'slate', { d: 'Server storing the leader of P1 and the follower copy of P0.' }],
        ['b3', 382, 320, 78, 116, 'Broker 3', 'id = 3', 'slate', { d: 'Server storing the leader of P2 and the follower copy of P1.' }],
        ['L0', 467, 60, 258, 116, 'P0 · leader', 'append-only log on broker 1', 'p', { d: 'Leader replica of partition 0. Cells show offset:key. New records are only ever appended at the right.', i: 'produce requests', o: 'fetches by consumers & follower' }],
        ['L1', 467, 190, 258, 116, 'P1 · leader', 'append-only log on broker 2', 'p', { d: 'Leader replica of partition 1.', i: 'produce requests', o: 'fetches' }],
        ['L2', 467, 320, 258, 116, 'P2 · leader', 'append-only log on broker 3', 'p', { d: 'Leader replica of partition 2.', i: 'produce requests', o: 'fetches' }],
        ['R2', 732, 60, 100, 116, 'P2 follower', 'on broker 1', 'slate', { d: 'Follower copy of P2. Fetches from the P2 leader to stay in the ISR.' }],
        ['R0', 732, 190, 100, 116, 'P0 follower', 'on broker 2', 'slate', { d: 'Follower copy of P0. Becomes leader if broker 1 fails.' }],
        ['R1', 732, 320, 100, 116, 'P1 follower', 'on broker 3', 'slate', { d: 'Follower copy of P1.' }],
        ['offs', 382, 450, 212, 52, '__consumer_offsets', 'committed offsets', 'amber', { d: 'Internal topic where groups commit the next offset to read per partition.' }],
        ['ctrl', 602, 450, 230, 52, 'KRaft controller', 'metadata · leader election', 'purple', { d: 'Tracks broker liveness and elects partition leaders from the ISR.' }],
        ['c1', 873, 56, 198, 52, 'Consumer C1', '', 'blue', { d: 'Member of the analytics group.' }],
        ['c2', 873, 116, 198, 52, 'Consumer C2', '', 'blue', { d: 'Member of the analytics group.' }],
        ['c4', 873, 176, 198, 52, 'Consumer C3', '', 'blue', { d: 'Starts when you click “Add consumer”.' }],
        ['c5', 873, 236, 198, 52, 'Consumer C4', '', 'blue', { d: 'A 4th consumer for a 3-partition topic — will be idle.' }],
        ['c3', 873, 352, 198, 52, 'Consumer F1', '', 'red', { d: 'Single consumer of the fraud-alerts group; reads all partitions.' }],
        ['c6', 873, 450, 198, 52, 'Consumer A1', '', 'teal', { d: 'Audit group consumer, joins with auto.offset.reset = earliest or latest.' }]
      ],
      edges: [['web', 'pw', ''], ['iot', 'pi', ''], ['pay', 'pp', '']]
    };

    const flow = new VCS.Flow(kit.stage, spec, { onSelect: (n, html) => kit.info(html) });
    const table = kit.h('div', { class: 'kafka-table', style: 'padding:.6rem .9rem 0' });
    kit.below.appendChild(table);

    /* ---------------- model ---------------- */
    let S, frames, rng, burstNo;
    const clone = o => JSON.parse(JSON.stringify(o));
    const leaderNode = (p, st) => (st.down === LEAD[p] ? 'R' + p : 'L' + p);
    const keyFor = (prefix, p, from) => { for (let i = from || 1; i < 999; i++) { if (VCS.kafkaPartition(prefix + i, NP).p === p) return prefix + i; } return prefix + '0'; };
    const calc = key => { const r = VCS.kafkaPartition(key, NP); return `murmur2("${key}") = ${r.h} → &amp;0x7FFFFFFF = ${r.pos} → % 3 = <b>P${r.p}</b>`; };
    const LEO = (st, p) => st.logs[p].length;

    function fresh() {
      return {
        logs: [[], [], []], start: [0, 0, 0], repl: [0, 0, 0], down: 0, sticky: 0,
        groups: {
          an: { members: ['c1', 'c2'], assign: { c1: [0, 1], c2: [2] }, pos: [0, 0, 0], commit: [0, 0, 0] },
          fr: { members: ['c3'], assign: { c3: [0, 1, 2] }, pos: [0, 0, 0], commit: [0, 0, 0] },
          au: null
        },
        crashed: null
      };
    }
    function push(f) { f.snap = clone(S); frames.push(f); }

    /** Append records; returns [{p, o, key, src}] */
    function append(events) {
      return events.map(e => {
        let p;
        if (e.key == null) { p = S.sticky; S.sticky = (S.sticky + 1) % NP; } else p = VCS.kafkaPartition(e.key, NP).p;
        const o = S.logs[p].length;
        S.logs[p].push({ o, k: e.key == null ? '∅' : e.key, src: e.src });
        return { p, o, key: e.key, src: e.src };
      });
    }
    function replicate() { for (let p = 0; p < NP; p++) if (S.down !== FOLL[p] && S.down !== LEAD[p]) S.repl[p] = LEO(S, p); else if (S.down === LEAD[p]) S.repl[p] = LEO(S, p); }

    function emitDetailed(events) {
      push({ t: 'Sources generate events', s: 0, a: ['web', 'iot', 'pay', 'pw', 'pi', 'pp'],
        x: 'Three independent systems create events at their own rate and hand them to the Kafka <b>producer library</b> running inside each application.',
        data: events.map(e => `<code>${e.src}: key=${e.key}, value="${e.val}"</code>`).join(' · '),
        p: events.map(e => [e.src, PROD[e.src], e.key, SRC_COL[e.src]]) });
      push({ t: 'Producers serialise and choose partitions', s: 1, a: ['pw', 'pi', 'pp'],
        x: 'Key and value are serialised to bytes. Because each record has a key, the default partitioner computes <code>toPositive(murmur2(key)) % 3</code>. Same key ⇒ same partition ⇒ per-key ordering.',
        data: events.map(e => calc(e.key)).join('<br>'),
        notes: Object.fromEntries(events.map(e => [PROD[e.src], `${e.key} → P${VCS.kafkaPartition(e.key, NP).p}`])) });
      const res = append(events);
      push({ t: 'Leaders append to their logs', s: 2, a: ['pw', 'pi', 'pp', ...res.map(r => 'L' + r.p), 'b' + 1, 'b2', 'b3'].filter((v, i, a) => a.indexOf(v) === i),
        x: 'Each batch goes to the broker that <b>leads</b> the target partition. The leader appends at the end of the log and assigns the next <b>offset</b>. Nothing is inserted in the middle — ever.',
        data: res.map(r => `P${r.p} ← offset ${r.o} (${r.key})`).join(' · '),
        fresh: res.map(r => r.p + ':' + r.o), p: res.map(r => [PROD[r.src], 'L' + r.p, `${r.key}`, SRC_COL[r.src]]) });
      replicate();
      push({ t: 'Followers replicate, then the producer is acknowledged', s: 3, a: ['L0', 'L1', 'L2', 'R0', 'R1', 'R2'],
        x: 'Follower replicas <b>fetch</b> new records from their leader. Once every in-sync replica has them (<code>acks=all</code>), the high watermark advances, the producer gets an ack, and consumers are allowed to read them.',
        data: `Follower LEOs: P0=${S.repl[0]}, P1=${S.repl[1]}, P2=${S.repl[2]} — ISR fully caught up`,
        p: [0, 1, 2].filter(p => res.some(r => r.p === p)).map(p => ['L' + p, 'R' + p, 'copy', 'slate']).concat(res.map(r => ['L' + r.p, PROD[r.src], 'ack', 'green'])) });
    }

    function emitQuick(events, title, extra) {
      const res = append(events);
      replicate();
      push({ t: title || 'More events arrive', s: 2, a: [...new Set([...res.map(r => PROD[r.src] || 'pw'), ...res.map(r => leaderNode(r.p, S))])],
        x: (extra || 'New records are hashed, appended at the end of each partition and replicated.') + ' Consumers have not read them yet, so <b>lag</b> grows.',
        data: res.map(r => (r.key == null ? `key=null → sticky partitioner → P${r.p}` : calc(r.key)) + ` → offset ${r.o}`).join('<br>'),
        fresh: res.map(r => r.p + ':' + r.o), p: res.map(r => [PROD[r.src] || 'pw', leaderNode(r.p, S), r.key == null ? '∅' : r.key, SRC_COL[r.src] || 'p']) });
      return res;
    }

    function consume(g, max, title, dupFrom) {
      const G = S.groups[g]; const reads = []; const pk = [];
      G.members.forEach(m => {
        if (m === S.crashed) return;
        (G.assign[m] || []).forEach(p => {
          const from = G.pos[p], to = Math.min(S.repl[p] || LEO(S, p), max ? from + max : Infinity, LEO(S, p));
          if (to > from) {
            reads.push(`${NAMES[m]} ← P${p} offsets ${from}${to - 1 > from ? '–' + (to - 1) : ''}`);
            pk.push([leaderNode(p, S), m, `P${p}:${from}${to - 1 > from ? '–' + (to - 1) : ''}`, g === 'an' ? 'blue' : g === 'fr' ? 'red' : 'teal']);
            G.pos[p] = to;
          }
        });
      });
      const members = G.members.filter(m => m !== S.crashed);
      push({ t: title || `${GNAME[g]} group polls`, s: 5, a: [...members, ...pk.map(x => x[0])],
        x: (g === 'an' ? 'Each analytics consumer fetches <b>only its assigned partitions</b> — in parallel. ' : g === 'fr' ? 'The fraud consumer is the only member of its group, so it reads <b>all three partitions</b> — completely independently of analytics. ' : 'The audit consumer reads from the positions chosen by auto.offset.reset. ') +
          (max ? `This consumer fetches at most ${max} records per partition per poll in this demo (real default <code>max.poll.records</code> = 500).` : '') + (dupFrom ? dupFrom : ''),
        data: reads.length ? reads.join(' · ') : 'nothing new to read', p: pk });
    }

    function commit(g) {
      const G = S.groups[g];
      G.commit = G.pos.slice();
      const members = G.members.filter(m => m !== S.crashed);
      push({ t: `${GNAME[g]} commits offsets`, s: 6, a: [...members, 'offs'], hiRow: g,
        x: 'After processing, the consumer <b>commits</b> the <i>next</i> offset to read for each partition to <code>__consumer_offsets</code>. If it restarts, it resumes from here.',
        data: `${GNAME[g]} committed: P0=${G.commit[0]}, P1=${G.commit[1]}, P2=${G.commit[2]}`,
        p: members.map(m => [m, 'offs', 'commit', 'amber']) });
    }

    function story() {
      S = fresh(); frames = []; rng = VCS.rng(42); burstNo = 0;
      push({ t: 'A Kafka cluster at rest', s: 0, a: [],
        x: 'Topic <code>events</code> has 3 partitions. Each partition has a <b>leader</b> on one broker and a <b>follower</b> copy on another (replication factor 2). Two consumer groups are subscribed but there is no data yet. Press ▶ Play or Next.',
        data: 'All logs empty · all committed offsets = 0' });
      emitDetailed([{ src: 'web', key: 'u1', val: 'click /cart' }, { src: 'iot', key: 's4', val: 'temp 31.2' }, { src: 'pay', key: 'C7', val: 'pay 4500' }]);
      emitQuick([{ src: 'web', key: 'u3' }, { src: 'iot', key: 's2' }, { src: 'pay', key: 'C9' }], 'Second round of events');
      emitQuick([{ src: 'web', key: 'u1' }, { src: 'iot', key: 's4' }, { src: 'pay', key: 'C7' }], 'Same keys again → same partitions', 'Keys u1, s4 and C7 hash to exactly the partitions they used before, so each key’s events stay in order.');
      push({ t: 'Consumer groups get partition assignments', s: 4, a: ['c1', 'c2', 'c3'],
        x: 'The group coordinator assigns partitions. In <b>analytics</b> (2 consumers): C1 → P0, P1 and C2 → P2 — each partition to exactly one member. In <b>fraud-alerts</b> (1 consumer): F1 → P0, P1, P2.',
        data: 'analytics: C1{P0,P1} C2{P2} · fraud-alerts: F1{P0,P1,P2}' });
      consume('an', 0);
      commit('an');
      consume('fr', 2, 'fraud-alerts polls — at its own pace');
      commit('fr');
      push({ t: 'Reading did not delete anything', s: 7, a: ['L0', 'L1', 'L2'],
        x: 'Analytics has read every record, fraud is part-way — yet <b>all records are still in the logs</b>. Kafka is a log, not a queue: data is removed only by <b>retention</b> (time or size) or compaction, never because it was consumed.',
        data: 'Each group’s progress lives only in its committed offsets.' });
      emitQuick([{ src: 'web', key: 'u2' }, { src: 'web', key: 'u5' }, { src: 'iot', key: 's1' }, { src: 'pay', key: 'C3' }], 'New events arrive while consumers keep working');
      consume('an', 0, 'analytics catches up (parallel consumption)');
      commit('an');
      consume('fr', 2, 'fraud-alerts catches up more slowly');
      commit('fr');
      const expired = [];
      for (let p = 0; p < NP; p++) if (LEO(S, p) - S.start[p] >= 4) { expired.push([p, S.start[p], S.start[p] + 1]); }
      const behind = [];
      push({ t: 'Retention expires the oldest segment', s: 7, a: expired.map(e => 'L' + e[0]), expiring: expired.map(e => [e[0], [e[1], e[2]]]),
        x: 'Time passes beyond <code>retention.ms</code>. The broker deletes the <b>oldest closed segment</b> of each large partition. This depends only on age/size — not on who has read it.',
        data: expired.map(e => `P${e[0]}: offsets ${e[1]}–${e[2]} deleted`).join(' · ') || 'nothing old enough' });
      expired.forEach(e => { S.start[e[0]] = e[2] + 1; });
      ['an', 'fr'].forEach(g => S.groups[g].commit.forEach((c, p) => { if (c < S.start[p]) behind.push(`${GNAME[g]} P${p}`); }));
      push({ t: 'Log-start offset moved forward', s: 7, a: ['L0', 'L1', 'L2', 'c3'],
        x: 'The <b>log-start offset</b> now points to the oldest retained record. ' + (behind.length ? `A group whose committed offset is below it (${behind.join(', ')}) would get <i>OffsetOutOfRange</i> and reset via <code>auto.offset.reset</code> — records it never read are lost to it.` : 'Both groups had already committed beyond the deleted offsets, so nothing they needed was lost. A group lagging further behind would reset via <code>auto.offset.reset</code>.'),
        data: `log-start: P0=${S.start[0]}, P1=${S.start[1]}, P2=${S.start[2]}` });
      push({ t: 'Your turn: experiment', s: 7, a: [],
        x: 'Use the buttons above: publish a burst, add consumers (watch the rebalance and the idle consumer), fail a broker, crash a consumer before it commits, or add a new group reading from earliest/latest.',
        data: 'Tip: watch the offset table and each consumer’s position (P#@offset).' });
    }

    /* ---------------- what-if actions ---------------- */
    function extend(fn) {
      const start = frames.length;
      fn();
      if (frames.length === start) return;
      kit.setFrames(frames.slice());
      kit.goTo(start);
      kit.stepper.play();
    }

    function burst() {
      extend(() => {
        burstNo++;
        const ev = [];
        const pickSrc = () => { const r = rng.next(); return r < 0.5 ? 'web' : r < 0.83 ? 'iot' : 'pay'; };
        for (let i = 0; i < 6; i++) {
          const src = pickSrc();
          const key = src === 'web' ? (i === 2 ? null : 'u' + rng.int(1, 6)) : src === 'iot' ? 's' + rng.int(1, 5) : 'C' + rng.int(1, 9);
          ev.push({ src, key });
        }
        emitQuick(ev, `Burst #${burstNo}: 6 events published`, 'Sources emit at different rates (web fastest, payments slowest). One web event has <b>no key</b>: it skips hashing and goes to the partition chosen by the <b>sticky partitioner</b>.');
        consume('an', 0); commit('an');
        consume('fr', 3); commit('fr');
        if (S.groups.au) { consume('au', 0); commit('au'); }
      });
    }

    function addConsumer() {
      const G = S.groups.an;
      if (G.members.length >= 4) { kit.info('<b>Analytics already has 4 consumers.</b> Restart the scenario to try again.'); return; }
      extend(() => {
        const newbie = G.members.length === 2 ? 'c4' : 'c5';
        G.members.push(newbie);
        const sorted = ['c1', 'c2', 'c4', 'c5'].filter(m => G.members.includes(m));
        const assign = {}; sorted.forEach(m => { assign[m] = []; });
        for (let p = 0; p < NP; p++) assign[sorted[p % sorted.length]].push(p);
        if (sorted.length > NP) sorted.slice(NP).forEach(m => { assign[m] = []; });
        push({ t: `${NAMES[newbie]} joins → rebalance`, s: 4, a: [...sorted],
          x: `${NAMES[newbie]} sends a JoinGroup request. The coordinator starts a <b>rebalance</b>: members stop fetching, partitions are revoked and reassigned, and each new owner resumes from the group’s <b>last committed offset</b>.`,
          data: `before: ${Object.entries(G.assign).map(([m, ps]) => `${NAMES[m]}{${ps.map(p => 'P' + p).join(',')}}`).join(' ')}` });
        G.assign = assign; G.pos = G.commit.slice();
        const idle = sorted.filter(m => !assign[m].length);
        push({ t: idle.length ? `${NAMES[idle[0]]} is IDLE` : 'New assignment: one partition each', s: 4, a: sorted,
          x: idle.length
            ? `There are only <b>3 partitions</b>, and within a group a partition can have only one consumer. ${NAMES[idle[0]]} gets <b>nothing</b> — it waits as a hot standby. To scale further you must add partitions.`
            : 'With 3 consumers and 3 partitions, each consumer owns exactly one partition: maximum parallelism for this topic.',
          data: `after: ${sorted.map(m => `${NAMES[m]}{${assign[m].map(p => 'P' + p).join(',') || '—'}}`).join(' ')}` });
        emitQuick([{ src: 'web', key: 'u' + rng.int(1, 6) }, { src: 'iot', key: 's' + rng.int(1, 5) }, { src: 'pay', key: 'C' + rng.int(1, 9) }], 'Events keep flowing during the new assignment');
        consume('an', 0); commit('an');
      });
    }

    function brokerFail() {
      extend(() => {
        if (!S.down) {
          S.down = 1;
          push({ t: 'Broker 1 crashes', s: 3, a: ['b1', 'ctrl', 'b2', 'b3'],
            x: 'Broker 1 stops sending heartbeats. It held the <b>leader of P0</b> and the <b>follower of P2</b>. The KRaft controller notices the broker is gone.',
            data: 'Broker 1: DOWN', p: [['b2', 'ctrl', 'heartbeat', 'purple'], ['b3', 'ctrl', 'heartbeat', 'purple']] });
          push({ t: 'Controller elects a new leader for P0', s: 3, a: ['ctrl', 'R0', 'b2'],
            x: `The controller picks the P0 follower on Broker 2 — it is in the <b>ISR</b> with LEO = ${S.repl[0]}, identical to the old leader, so <b>no acknowledged record is lost</b>. P2 keeps its leader (Broker 3) but its ISR shrinks to one replica.`,
            data: 'P0 leader: Broker 1 → Broker 2 · ISR(P0) = {2} · ISR(P2) = {3}', p: [['ctrl', 'R0', 'leader', 'purple']] });
          const k = keyFor('C', 0, 20);
          emitQuick([{ src: 'pay', key: k }], 'Producers refresh metadata and keep writing', `Clients fetch new metadata and send P0 records to Broker 2. (With RF=2 only one replica is left, so writes need <code>min.insync.replicas=1</code>; production clusters use RF=3 and min.insync=2 to stay both available and safe.)`);
          consume('an', 0, 'Consumers fetch P0 from its new leader'); commit('an');
        } else {
          push({ t: 'Broker 1 comes back', s: 3, a: ['b1', 'L0', 'R2'],
            x: 'Broker 1 restarts as a <b>follower</b> for P0 and P2, truncates anything above the high watermark, and fetches the records it missed until it is back in the ISR.',
            data: `Broker 1 catching up: P0 LEO → ${LEO(S, 0)}, P2 LEO → ${LEO(S, 2)}`, p: [['R0', 'L0', 'catch-up', 'slate'], ['L2', 'R2', 'catch-up', 'slate']] });
          S.down = 0; replicate();
          push({ t: 'Preferred leader restored', s: 3, a: ['ctrl', 'L0', 'b1'],
            x: 'Once in sync, automatic <b>preferred-leader election</b> (auto.leader.rebalance.enable) moves P0 leadership back to Broker 1 to rebalance load across brokers.',
            data: 'ISR(P0) = {1,2} · ISR(P2) = {3,1}', p: [['ctrl', 'L0', 'leader', 'purple']] });
        }
      });
    }

    function consumerCrash() {
      const G = S.groups.an;
      const owner = Object.keys(G.assign).find(m => (G.assign[m] || []).includes(2));
      if (!owner || S.crashed) return;
      extend(() => {
        const keys = [keyFor('C', 2, 10 + burstNo * 7), keyFor('u', 2, 30 + burstNo * 3), keyFor('s', 2, 40 + burstNo * 5)];
        emitQuick(keys.map((k, i) => ({ src: ['pay', 'web', 'iot'][i], key: k })), 'Three events land in P2');
        const from = G.commit[2];
        consume('an', 0, `${NAMES[owner]} reads and processes them`);
        S.crashed = owner;
        push({ t: `${NAMES[owner]} crashes BEFORE committing`, s: 6, a: [owner],
          x: `${NAMES[owner]} processed offsets ${from}–${G.pos[2] - 1} (dashboard updated) but died before committing. Its committed offset for P2 is still <b>${G.commit[2]}</b>.`,
          data: `position P2 = ${G.pos[2]} (lost) · committed P2 = ${G.commit[2]}` });
        const survivors = G.members.filter(m => m !== owner);
        const old = clone(G.assign);
        G.assign = {}; survivors.forEach(m => { G.assign[m] = []; });
        for (let p = 0; p < NP; p++) G.assign[survivors[p % survivors.length]].push(p);
        G.pos = G.commit.slice();
        push({ t: 'Session times out → rebalance', s: 4, a: survivors,
          x: `No heartbeat within <code>session.timeout.ms</code>, so the coordinator removes ${NAMES[owner]} and reassigns its partitions. The new owner of P2 starts from the <b>committed</b> offset ${G.commit[2]} — not from where ${NAMES[owner]} really got to.`,
          data: survivors.map(m => `${NAMES[m]}{${G.assign[m].map(p => 'P' + p).join(',')}}`).join(' ') });
        consume('an', 0, 'Records are processed AGAIN', ` <b>Offsets ${from}–${LEO(S, 2) - 1} of P2 are re-processed</b>: this is <b>at-least-once</b> delivery. Fix: idempotent processing (dedupe by key/offset) or transactions for exactly-once.`);
        commit('an');
        S.crashed = null; G.assign = old; G.pos = G.commit.slice();
        push({ t: `${NAMES[owner]} restarts and rejoins`, s: 4, a: G.members,
          x: `${NAMES[owner]} rejoins the group, triggering another rebalance; it resumes from the committed offset, so nothing is processed a third time.`,
          data: Object.entries(G.assign).map(([m, ps]) => `${NAMES[m]}{${ps.map(p => 'P' + p).join(',') || '—'}}`).join(' ') });
      });
    }

    function newGroup(mode) {
      if (S.groups.au) { kit.info('<b>The audit group has already joined.</b> Restart the scenario to try the other reset mode.'); return; }
      extend(() => {
        const start = mode === 'earliest' ? S.start.slice() : [0, 1, 2].map(p => LEO(S, p));
        S.groups.au = { members: ['c6'], assign: { c6: [0, 1, 2] }, pos: start.slice(), commit: start.slice() };
        push({ t: `New group "audit" joins (auto.offset.reset = ${mode})`, s: 4, a: ['c6'],
          x: mode === 'earliest'
            ? 'The group has <b>no committed offsets</b>, so <code>auto.offset.reset=earliest</code> starts it at the <b>log-start offset</b> of each partition: it will replay all retained history.'
            : 'The group has <b>no committed offsets</b>, so <code>auto.offset.reset=latest</code> starts it at the <b>log-end offset</b>: it ignores history and reads only new records.',
          data: `audit starts at P0=${start[0]}, P1=${start[1]}, P2=${start[2]}` });
        if (mode === 'latest') emitQuick([{ src: 'web', key: 'u' + rng.int(1, 6) }, { src: 'pay', key: 'C' + rng.int(1, 9) }], 'Two new events arrive');
        consume('au', 0, mode === 'earliest' ? 'audit replays the retained history' : 'audit reads only the new events');
        commit('au');
      });
    }

    /* ---------------- toolbar ---------------- */
    kit.caption('What if…');
    kit.button('📨 Publish burst', burst, 'btn-primary');
    kit.button('➕ Add consumer to analytics', addConsumer);
    kit.button('💥 Fail / recover broker 1', brokerFail);
    kit.button('🧯 Crash consumer before commit', consumerCrash);
    kit.button('🆕 New group: earliest', () => newGroup('earliest'));
    kit.button('🆕 New group: latest', () => newGroup('latest'));
    kit.button('↺ Restart scenario', () => { story(); kit.setFrames(frames.slice()); });

    /* ---------------- rendering ---------------- */
    function render(i, f, ctx) {
      const st = f.snap; const prev = i > 0 ? frames[i - 1].snap : null;
      flow.speed = ctx.speed || 1;
      const fresh = new Set(f.fresh || []);
      const exp = {}; (f.expiring || []).forEach(e => { exp[e[0]] = e[1]; });
      for (let p = 0; p < NP; p++) {
        const down = st.down === LEAD[p];
        const cells = st.logs[p].filter(r => r.o >= st.start[p] || (exp[p] && r.o >= exp[p][0] && r.o <= exp[p][1]))
          .map(r => (exp[p] && r.o <= exp[p][1] ? '~' : down ? '~' : fresh.has(p + ':' + r.o) ? '*' : '') + r.o + ':' + r.k);
        flow.setCells('L' + p, cells);
        flow.setNote('L' + p, down ? 'BROKER DOWN — not serving' : `LEO ${st.logs[p].length} · log-start ${st.start[p]}`);
        flow.setLabel('L' + p, down ? `P${p} · offline` : `P${p} · leader`);
        const fb = FOLL[p];
        flow.setLabel('R' + p, down ? `P${p} ★ LEADER` : `P${p} follower`);
        flow.setNote('R' + p, st.down === fb ? 'offline' : down ? `serving · LEO ${st.logs[p].length}` : `LEO ${st.repl[p]}${st.repl[p] === st.logs[p].length ? ' ✓ISR' : ''}`);
        flow.nodes['R' + p].g.classList.toggle('down', st.down === fb);
      }
      [1, 2, 3].forEach(b => { flow.setNote('b' + b, st.down === b ? 'DOWN' : 'UP'); flow.nodes['b' + b].g.classList.toggle('down', st.down === b); flow.nodes['L' + (b - 1)].g.classList.toggle('down', st.down === b); });
      // consumers
      const all = { an: ['c1', 'c2', 'c4', 'c5'], fr: ['c3'], au: ['c6'] };
      for (const g in all) all[g].forEach(m => {
        const G = st.groups[g]; const n = flow.nodes[m];
        const member = G && G.members.includes(m);
        n.g.classList.toggle('off', !member);
        n.g.classList.toggle('down', st.crashed === m);
        let note = 'not running';
        if (member) {
          const ps = G.assign[m] || [];
          note = st.crashed === m ? 'CRASHED' : ps.length ? ps.map(p => `P${p}@${G.pos[p]}`).join(' ') : 'IDLE — no partition';
        }
        flow.setNote(m, note);
      });
      // producer notes
      ['pw', 'pi', 'pp'].forEach(id => flow.setNote(id, (f.notes && f.notes[id]) || ''));
      flow.setActive(f.a || []);
      flow.clearPackets();
      if (ctx.animate && f.p) f.p.forEach((p, k) => setTimeout(() => flow.packet(p[0], p[1], p[2], p[3], 1100), (k * 140) / (ctx.speed || 1)));
      renderTable(st, prev, f.hiRow);
    }

    function renderTable(st, prev, hiRow) {
      const cell = (v, pv) => `<td class="num ${pv !== undefined && pv !== v ? 'hl' : ''}">${v}</td>`;
      const rows = [];
      rows.push(`<tr><td>Log-start offset</td>${[0, 1, 2].map(p => cell(st.start[p], prev && prev.start[p])).join('')}<td></td><td class="muted">oldest retained record</td></tr>`);
      rows.push(`<tr><td>Log-end offset (LEO)</td>${[0, 1, 2].map(p => cell(st.logs[p].length, prev && prev.logs[p].length)).join('')}<td></td><td class="muted">next offset to be written</td></tr>`);
      for (const g of ['an', 'fr', 'au']) {
        const G = st.groups[g]; if (!G) continue;
        const pg = prev && prev.groups[g];
        const lag = [0, 1, 2].reduce((s, p) => s + Math.max(0, st.logs[p].length - G.commit[p]), 0);
        const asg = G.members.map(m => `${NAMES[m]}${st.crashed === m ? '✖' : ''}{${(G.assign[m] || []).map(p => 'P' + p).join(',') || 'idle'}}`).join(' ');
        rows.push(`<tr class="${hiRow === g ? 'hl' : ''}"><td><b>${GNAME[g]}</b> committed</td>${[0, 1, 2].map(p => cell(G.commit[p], pg ? pg.commit[p] : undefined)).join('')}<td class="num">${lag}</td><td class="mono" style="font-size:.82rem">${asg}</td></tr>`);
      }
      table.innerHTML = `<div class="sim-cap">Offset table — committed offset = next offset the group will read</div>
        <div class="table-wrap"><table class="data"><thead><tr><th></th><th class="num">P0</th><th class="num">P1</th><th class="num">P2</th><th class="num">Lag</th><th>Assignment</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
    }

    story();
    return { frames, render };
  });
})();
