/* VisualCS simulation — HDFS write pipeline, read path, failure & re-replication */
(function () {
  const VCS = window.VCS;
  const spec = {
    w: 1100, h: 470, title: 'HDFS simulation', desc: 'A client on DataNode 1 writes a 300 MB file as three blocks through rack-aware pipelines, reads it back, then DataNode 3 fails and blocks are re-replicated.',
    groups: [[420, 16, 310, 440, 'Rack 1', 'blue'], [760, 16, 320, 440, 'Rack 2', 'cyan']],
    nodes: [
      ['file', 20, 30, 170, 110, 'logs.txt (300 MB)', 'to be written', 'slate', { d: 'The file the client writes.' }],
      ['client', 20, 200, 170, 80, 'HDFS client', 'runs on DN1’s machine', 'slate', { d: 'Splits the file and streams packets.' }],
      ['nn', 220, 120, 180, 110, 'NameNode', 'block map', 'blue', { d: 'Chooses pipelines, tracks replicas and liveness.' }],
      ['dn1', 440, 56, 270, 110, 'DataNode 1', 'rack 1 (writer)', 'cyan', { d: 'Writer-local node: receives replica 1 of every block.' }],
      ['dn2', 440, 240, 270, 110, 'DataNode 2', 'rack 1', 'cyan', { d: 'Empty at first; receives re-replicated blocks later.' }],
      ['dn3', 780, 56, 280, 110, 'DataNode 3', 'rack 2', 'cyan', { d: 'Remote-rack replica holder.' }],
      ['dn4', 780, 240, 280, 110, 'DataNode 4', 'rack 2', 'cyan', { d: 'Remote-rack replica holder (same rack as DN3).' }],
      ['reader', 220, 330, 180, 80, 'Reader', 'e.g. a Spark task', 'green', { d: 'Reads the file back.' }]
    ],
    edges: [['client', 'nn', ''], ['client', 'dn1', ''], ['dn1', 'dn3', ''], ['dn3', 'dn4', ''], ['dn1', 'dn4', '', { curve: 40 }]]
  };
  const steps = [
    { s: 0, t: 'Split into blocks', x: '300 MB ÷ 128 MB → <b>B1 = 128 MB, B2 = 128 MB, B3 = 44 MB</b>. The last block only occupies 44 MB on disk.', a: ['file', 'client'], c: { file: ['*B1·128', '*B2·128', '*B3·44'] } },
    { s: 1, t: 'NameNode allocates a pipeline for B1', x: 'Rack-aware placement: replica 1 on the writer’s node (DN1, rack 1), replica 2 on another rack (DN3, rack 2), replica 3 on another node of that rack (DN4).', a: ['client', 'nn'], p: [['client', 'nn', 'addBlock', 'slate'], ['nn', 'client', 'DN1→DN3→DN4', 'blue']], n: { nn: 'B1: DN1, DN3, DN4' } },
    { s: 2, t: 'Write pipeline for B1', x: 'Packets flow client → DN1 → DN3 → DN4; each node stores and forwards. The client sends each byte only once.', a: ['client', 'dn1', 'dn3', 'dn4'], e: ['client>dn1', 'dn1>dn3', 'dn3>dn4'], p: [['client', 'dn1', 'B1 pkts', 'p'], ['dn1', 'dn3', 'B1', 'p'], ['dn3', 'dn4', 'B1', 'p']], c: { dn1: ['*B1'], dn3: ['*B1'], dn4: ['*B1'] } },
    { s: 2, t: 'Acks travel back up the pipeline', x: 'DN4 acks to DN3, DN3 to DN1, DN1 to the client. Only fully acknowledged packets are considered written.', a: ['client', 'dn1', 'dn3', 'dn4'], p: [['dn4', 'dn3', 'ack', 'green'], ['dn3', 'dn1', 'ack', 'green'], ['dn1', 'client', 'ack', 'green']] },
    { s: 2, t: 'B2 and B3 get their own pipelines', x: 'Each block is placed independently: B2 → DN1, DN4, DN3; B3 → DN1, DN3, DN4. (DN2 is unused here — placement also balances load in real clusters.)', a: ['client', 'nn', 'dn1', 'dn3', 'dn4'], p: [['client', 'dn1', 'B2', 'p'], ['dn1', 'dn4', 'B2', 'p'], ['client', 'dn1', 'B3', 'p'], ['dn1', 'dn3', 'B3', 'p']], c: { dn1: ['B1', '*B2', '*B3'], dn3: ['B1', '*B2', '*B3'], dn4: ['B1', '*B2', '*B3'] }, n: { nn: 'B1,B2,B3 → 3 replicas each' } },
    { s: 3, t: 'Close: metadata committed', x: 'The client closes the file. The NameNode writes the operation to its <b>edit log</b>; the file is now visible to readers.', a: ['client', 'nn'], p: [['client', 'nn', 'complete()', 'slate']], c: { file: ['B1', 'B2', 'B3'] }, n: { file: 'committed ✓' } },
    { s: 4, t: 'Heartbeats and block reports', x: 'Every 3 s each DataNode heartbeats; periodically it sends a block report listing its replicas. The NameNode’s block map is built from these reports.', a: ['dn1', 'dn2', 'dn3', 'dn4', 'nn'], p: [['dn1', 'nn', '♥', 'red'], ['dn2', 'nn', '♥', 'red'], ['dn3', 'nn', '♥', 'red'], ['dn4', 'nn', '♥', 'red']] },
    { s: 5, t: 'Read path: locations sorted by distance', x: 'The reader asks the NameNode for block locations; replicas are sorted by network distance to the reader.', a: ['reader', 'nn'], p: [['reader', 'nn', 'getBlockLocations', 'green'], ['nn', 'reader', 'B1:[DN1,DN3,DN4]…', 'blue']] },
    { s: 5, t: 'Reader streams blocks directly from DataNodes', x: 'Block data is read straight from DataNodes (DN1 is closest), never through the NameNode. Checksums are verified; a corrupt replica would be skipped.', a: ['reader', 'dn1'], p: [['dn1', 'reader', 'B1', 'green'], ['dn1', 'reader', 'B2', 'green'], ['dn1', 'reader', 'B3', 'green']] },
    { s: 6, t: 'DataNode 3 goes silent', x: 'DN3’s disk controller fails. No heartbeats arrive. The NameNode waits <b>10 min 30 s</b> (default) before declaring it dead, to avoid reacting to short network blips.', a: ['dn3', 'nn'], c: { dn3: ['!B1', '!B2', '!B3'] }, n: { dn3: 'no heartbeat…', nn: 'DN3 last seen 630 s ago' } },
    { s: 6, t: 'Blocks are under-replicated', x: 'With DN3 dead, B1, B2 and B3 have only 2 live replicas each. The NameNode queues them for re-replication.', a: ['nn'], c: { dn3: ['~B1', '~B2', '~B3'] }, n: { dn3: 'DEAD', nn: 'under-replicated: 3 blocks' } },
    { s: 6, t: 'Re-replication from surviving copies', x: 'The NameNode commands DN4 and DN1 to copy blocks to DN2. The target keeps two racks represented. 300 MB moves between DataNodes — the client is not involved.', a: ['nn', 'dn1', 'dn4', 'dn2'], p: [['nn', 'dn4', 'replicate B1,B3', 'blue'], ['dn4', 'dn2', 'B1', 'cyan'], ['dn1', 'dn2', 'B2', 'cyan'], ['dn4', 'dn2', 'B3', 'cyan']], c: { dn2: ['*B1', '*B2', '*B3'] } },
    { s: 7, t: 'Replication factor restored', x: 'Every block again has 3 live replicas across 2 racks: {DN1, DN2} on rack 1 and DN4 on rack 2. The file survived a node failure with zero data loss.', a: ['dn1', 'dn2', 'dn4'], c: { dn2: ['B1', 'B2', 'B3'] }, n: { nn: 'all blocks: 3 replicas ✓' } }
  ];
  VCS.defineSim('hdfs', VCS.flowSim(spec, steps, {
    tools(kit) {
      kit.caption('What if…');
      kit.button('💥 Kill DataNode 3', () => { kit.goTo(9); kit.stepper.play(); }, 'btn-primary');
      kit.button('📖 Jump to the read path', () => { kit.goTo(7); });
    }
  }));
})();
