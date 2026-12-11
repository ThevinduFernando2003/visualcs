/* VisualCS simulation — Hadoop job lifecycle on HDFS + YARN (declarative Flow steps) */
(function () {
  const VCS = window.VCS;
  const spec = {
    w: 1100, h: 520, title: 'Hadoop job lifecycle simulation',
    desc: 'Client, NameNode and three DataNodes form HDFS; ResourceManager and three NodeManagers form YARN. A word-count job reads blocks B1-B3 with data-local map tasks.',
    groups: [[190, 14, 890, 210, 'HDFS — storage', 'blue'], [190, 244, 890, 262, 'YARN — compute (same machines)', 'amber']],
    nodes: [
      ['client', 18, 210, 150, 80, 'Client', 'hadoop jar wc.jar', 'slate', { d: 'Writes the input file and submits the job.' }],
      ['nn', 208, 60, 160, 90, 'NameNode', 'metadata only', 'blue', { d: 'Knows that file /in/data.txt = B1, B2, B3 and where each replica is.' }],
      ['dn1', 390, 50, 210, 150, 'DataNode 1', 'node 1', 'cyan', { d: 'Stores replicas of B1 and B3.' }],
      ['dn2', 620, 50, 210, 150, 'DataNode 2', 'node 2', 'cyan', { d: 'Stores replicas of B1 and B2.' }],
      ['dn3', 850, 50, 210, 150, 'DataNode 3', 'node 3', 'cyan', { d: 'Stores replicas of B2 and B3.' }],
      ['rm', 208, 300, 160, 100, 'ResourceManager', 'scheduler', 'amber', { d: 'Grants containers based on free capacity and policy.' }],
      ['nm1', 390, 284, 210, 180, 'NodeManager 1', 'node 1', 'orange', { d: 'Runs containers on node 1.' }],
      ['nm2', 620, 284, 210, 180, 'NodeManager 2', 'node 2', 'orange', { d: 'Runs containers on node 2.' }],
      ['nm3', 850, 284, 210, 180, 'NodeManager 3', 'node 3', 'orange', { d: 'Runs containers on node 3.' }],
      ['out', 18, 400, 150, 80, 'Results', '/out/part-r-*', 'green', { d: 'Job output written back to HDFS.' }]
    ],
    edges: [['client', 'nn', ''], ['client', 'rm', ''], ['rm', 'nm2', ''], ['nm1', 'dn1', '', { dash: true }], ['nm2', 'dn2', '', { dash: true }], ['nm3', 'dn3', '', { dash: true }]]
  };

  const steps = [
    { s: 0, t: 'An idle cluster', x: 'Three worker machines each run a <b>DataNode</b> (storage) and a <b>NodeManager</b> (compute). Masters: NameNode (HDFS) and ResourceManager (YARN).', a: [], n: { nm1: '8 GB free', nm2: '8 GB free', nm3: '8 GB free' } },
    { s: 0, t: 'Client asks the NameNode where to write', x: 'The 380 MB file is cut into 128 MB blocks. For each block the NameNode chooses 3 DataNodes. Only <b>metadata</b> flows to the NameNode.', a: ['client', 'nn'], p: [['client', 'nn', 'create /in/data.txt', 'slate'], ['nn', 'client', 'B1→DN1,DN2…', 'blue']] },
    { s: 0, t: 'Blocks are written and replicated', x: 'The client streams each block to DataNodes, which replicate it (replication factor 3 here = every node). Block data <b>never passes through the NameNode</b>.', a: ['client', 'dn1', 'dn2', 'dn3'], c: { dn1: ['*B1', '*B3'], dn2: ['*B1', '*B2'], dn3: ['*B2', '*B3'] }, p: [['client', 'dn1', 'B1', 'cyan'], ['client', 'dn2', 'B2', 'cyan'], ['client', 'dn3', 'B3', 'cyan']], data: 'B1: DN1, DN2 · B2: DN2, DN3 · B3: DN1, DN3 (2 copies shown per block for clarity)' },
    { s: 1, t: 'Client submits the job to the ResourceManager', x: 'The client computes 3 input splits (one per block), uploads the JAR + split info to an HDFS staging folder, and submits the application.', a: ['client', 'rm'], p: [['client', 'rm', 'submit app_001', 'amber']], n: { rm: 'app_001 ACCEPTED' } },
    { s: 2, t: 'RM launches the ApplicationMaster', x: 'The RM picks NodeManager 2 to host the job’s <b>ApplicationMaster</b> (MRAppMaster) in a container.', a: ['rm', 'nm2'], c: { nm2: ['*AM'] }, p: [['rm', 'nm2', 'launch AM', 'amber']], n: { rm: 'app_001 RUNNING', nm2: '6 GB free' } },
    { s: 3, t: 'AM requests containers near the data', x: 'The AM reads split locations: B1 on {node1,node2}, B2 on {node2,node3}, B3 on {node1,node3}. It asks the RM for 3 map containers with those <b>locality preferences</b>.', a: ['nm2', 'rm'], p: [['nm2', 'rm', '3 × map, prefer local', 'orange'], ['rm', 'nm2', 'grants N1,N2,N3', 'amber']] },
    { s: 4, t: 'NodeManagers launch map tasks next to the blocks', x: 'map(B1) on node 1, map(B2) on node 2, map(B3) on node 3 — every task is <b>node-local</b>: zero input bytes cross the network.', a: ['nm1', 'nm2', 'nm3'], c: { nm1: ['*map B1'], nm2: ['AM', '*map B2'], nm3: ['*map B3'] }, n: { nm1: '6 GB free', nm2: '4 GB free', nm3: '6 GB free' }, p: [['nm2', 'nm1', 'start', 'orange'], ['nm2', 'nm3', 'start', 'orange']] },
    { s: 4, t: 'Map tasks read their local blocks', x: 'Each map task reads its block from the DataNode on the <b>same machine</b> and writes (word, 1) pairs to local disk, partitioned for the reducers.', a: ['nm1', 'nm2', 'nm3', 'dn1', 'dn2', 'dn3'], p: [['dn1', 'nm1', 'B1', 'cyan'], ['dn2', 'nm2', 'B2', 'cyan'], ['dn3', 'nm3', 'B3', 'cyan']], data: 'map output (intermediate) stays on local disk, not HDFS' },
    { s: 5, t: 'Shuffle: the reducer fetches map outputs', x: 'A reduce container starts on node 3. It fetches its partition of every map’s output over the network (the only big network transfer), merge-sorts by key and aggregates.', a: ['nm1', 'nm2', 'nm3'], c: { nm1: ['~map B1'], nm2: ['AM', '~map B2'], nm3: ['~map B3', '*reduce'] }, p: [['nm1', 'nm3', 'partition', 'orange'], ['nm2', 'nm3', 'partition', 'orange']] },
    { s: 5, t: 'Reducer writes results to HDFS', x: 'Final output is written as part-r-00000 into HDFS, where it is replicated like any other file.', a: ['nm3', 'dn3', 'out'], p: [['nm3', 'dn3', 'write', 'green'], ['dn3', 'out', 'part-r-00000', 'green']], c: { dn3: ['B2', 'B3', '*out'] } },
    { s: 6, t: 'Job completes; resources are released', x: 'The AM reports SUCCEEDED, unregisters from the RM, and all containers (including the AM’s) are freed for other applications.', a: ['nm2', 'rm', 'client'], c: { nm1: [], nm2: [], nm3: [] }, n: { rm: 'app_001 FINISHED', nm1: '8 GB free', nm2: '8 GB free', nm3: '8 GB free' }, p: [['nm2', 'rm', 'SUCCEEDED', 'green'], ['rm', 'client', 'done', 'green']] }
  ];

  const failure = [
    { s: 7, t: 'What if: NodeManager 3 dies mid-job', x: 'A new job runs: maps on all three nodes. Node 3 loses power while map(B3) is running. Its NodeManager stops heartbeating to the RM.', a: ['nm3', 'rm'], c: { nm1: ['*map B1'], nm2: ['AM', '*map B2'], nm3: ['!map B3'], dn3: ['!B2', '!B3', '!out'] }, n: { nm3: 'LOST', dn3: 'DEAD' } },
    { s: 7, t: 'AM re-requests a container where a B3 replica lives', x: 'The AM marks map(B3) as failed and asks for a new container, preferring node 1 — the other holder of B3. Only the lost task is re-run, not the whole job.', a: ['nm2', 'rm', 'nm1'], p: [['nm2', 'rm', 'retry map B3 @node1', 'orange'], ['rm', 'nm2', 'grant N1', 'amber']] },
    { s: 7, t: 'Task re-runs on node 1 using the replica', x: 'map(B3) re-runs on node 1 reading DataNode 1’s replica. Meanwhile the NameNode sees DataNode 3 is dead and schedules <b>re-replication</b> of B2 and B3 to keep replication factor.', a: ['nm1', 'dn1', 'nn'], c: { nm1: ['map B1', '*map B3'] }, p: [['dn1', 'nm1', 'B3', 'cyan'], ['nn', 'dn1', 're-replicate', 'blue']] },
    { s: 7, t: 'The job still succeeds', x: 'Reducers fetch the re-run output and the job completes — slower, but correct. Failures are normal in large clusters, so recovery is automatic.', a: ['rm', 'client'], c: { nm1: [], nm2: [], nm3: [] }, p: [['rm', 'client', 'SUCCEEDED', 'green']] }
  ];

  VCS.defineSim('hadoop', VCS.flowSim(spec, steps.concat(failure), {
    tools(kit) {
      kit.caption('What if…');
      kit.button('💥 Fail NodeManager 3 during a job', () => { kit.goTo(steps.length); kit.stepper.play(); }, 'btn-primary');
    }
  }));
})();
