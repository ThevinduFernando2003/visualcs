/* VisualCS simulation — Spark lazy DAG, stages, tasks, shuffle, cache and lineage recovery */
(function () {
  const VCS = window.VCS;
  const spec = {
    w: 1100, h: 520, title: 'Spark execution simulation', desc: 'Top: the RDD lineage graph from textFile to reduceByKey and collect, divided into stage 0 and stage 1. Bottom: driver, cluster manager and two executors that run tasks.',
    groups: [[14, 14, 640, 190, 'Stage 0 — narrow, pipelined (3 tasks)', 'red'], [672, 14, 414, 190, 'Stage 1 — after shuffle (2 tasks)', 'amber'], [300, 240, 786, 270, 'Executors on worker nodes', 'orange']],
    nodes: [
      ['r0', 30, 70, 190, 110, 'lines', 'textFile(…, 3)', 'blue', { d: 'RDD of lines; 3 partitions from 3 HDFS blocks.' }],
      ['r1', 240, 70, 190, 110, 'words', 'flatMap(split)', 'p', { d: 'Narrow: each partition of words depends on one partition of lines.' }],
      ['r2', 450, 70, 190, 110, 'pairs', 'map(w → (w,1))', 'p', { d: 'Narrow dependency again.' }],
      ['r3', 690, 70, 230, 110, 'counts', 'reduceByKey(+, 2)', 'amber', { d: 'Wide dependency: each output partition needs data from all 3 input partitions.' }],
      ['act', 940, 70, 130, 110, 'collect()', 'ACTION', 'green', { d: 'Returns results to the driver and triggers the job.' }],
      ['drv', 20, 270, 250, 100, 'Driver', 'DAG + task schedulers', 'p', { d: 'Runs your program; plans stages; schedules tasks.' }],
      ['cm', 20, 400, 250, 90, 'Cluster manager', 'YARN / Kubernetes', 'slate', { d: 'Provides executor processes.' }],
      ['e1', 320, 280, 370, 210, 'Executor 1', 'worker A · 2 cores', 'orange', { d: 'Runs tasks; block manager stores cached partitions.' }],
      ['e2', 700, 280, 370, 210, 'Executor 2', 'worker B · 2 cores', 'orange', { d: 'Runs tasks; block manager stores cached partitions.' }]
    ],
    edges: [['r0', 'r1', 'narrow'], ['r1', 'r2', 'narrow'], ['r2', 'r3', 'WIDE (shuffle)'], ['r3', 'act', ''], ['drv', 'e1', 'tasks'], ['cm', 'e1', '', { dash: true }]]
  };
  const steps = [
    { s: 0, t: 'Transformation 1: textFile', x: '<code>lines = sc.textFile("hdfs:///docs", 3)</code> returns <b>immediately</b>. No file is read — Spark only records an RDD node with 3 partitions.', a: ['drv', 'r0'], c: { r0: ['*P0', '*P1', '*P2'] }, n: { r0: 'not computed', drv: 'lineage: 1 RDD' } },
    { s: 0, t: 'Transformation 2: flatMap', x: '<code>words = lines.flatMap(split)</code> adds a node that remembers its parent and function. Still nothing executes.', a: ['drv', 'r0', 'r1'], c: { r1: ['*P0', '*P1', '*P2'] }, n: { r1: 'not computed', drv: 'lineage: 2 RDDs' } },
    { s: 0, t: 'Transformations 3–4: map and reduceByKey', x: 'map is narrow (P0→P0). reduceByKey is <b>wide</b>: its 2 output partitions each need keys from all 3 input partitions.', a: ['drv', 'r1', 'r2', 'r3'], c: { r2: ['*P0', '*P1', '*P2'], r3: ['*Q0', '*Q1'] }, n: { r2: 'not computed', r3: 'not computed', drv: 'lineage: 4 RDDs, 0 tasks run' } },
    { s: 1, t: 'Action: collect() submits a job', x: 'Now a result is required. The driver submits <b>job 0</b> for the lineage of <code>counts</code>.', a: ['act', 'drv'], p: [['act', 'drv', 'job 0', 'green']], n: { drv: 'job 0 submitted' } },
    { s: 2, t: 'DAG scheduler cuts stages at the shuffle', x: 'Walking back from counts, the scheduler finds one wide dependency → <b>2 stages</b>. Stage 0 pipelines textFile→flatMap→map; stage 1 runs reduceByKey after the shuffle.', a: ['drv', 'r0', 'r1', 'r2', 'r3'], n: { drv: 'stage 0: 3 tasks · stage 1: 2 tasks' } },
    { s: 3, t: 'Executors are ready; stage 0 tasks are sent', x: 'Executors were allocated by the cluster manager when the application started. The task scheduler sends <b>one task per partition</b>: T0, T1 to executor 1 and T2 to executor 2 (preferring the nodes holding each block).', a: ['drv', 'e1', 'e2', 'cm'], p: [['drv', 'e1', 'T0,T1', 'p'], ['drv', 'e2', 'T2', 'p']], c: { e1: ['*T0', '*T1'], e2: ['*T2'] } },
    { s: 4, t: 'Each task runs the whole narrow pipeline in one pass', x: 'Task T0 reads block 0 and applies flatMap and map record by record — no intermediate RDD is stored. reduceByKey’s <b>map-side combine</b> sums locally, then the task writes shuffle files split into 2 buckets (Q0, Q1).', a: ['e1', 'e2', 'r0', 'r1', 'r2'], c: { r0: ['P0', 'P1', 'P2'], r1: ['P0', 'P1', 'P2'], r2: ['P0', 'P1', 'P2'], e1: ['T0✓', 'T1✓'], e2: ['T2✓'] }, n: { r0: 'streamed', r1: 'pipelined', r2: 'pipelined', e1: 'shuffle files: Q0,Q1 buckets', e2: 'shuffle files: Q0,Q1 buckets' } },
    { s: 5, t: 'Shuffle: stage 1 tasks fetch their buckets', x: 'Stage 1 has 2 tasks (2 partitions). Each fetches its bucket from <b>every</b> stage-0 output — across the network between executors.', a: ['e1', 'e2', 'r3'], p: [['e1', 'e2', 'Q1 blocks', 'amber'], ['e2', 'e1', 'Q0 blocks', 'amber']], c: { e1: ['*T3(Q0)'], e2: ['*T4(Q1)'] } },
    { s: 6, t: 'Reduce and return results to the driver', x: 'Each reduce task sums the partial counts for its keys; collect() ships both partitions to the driver: spark=3, is=2, big=2, fast=1, data=1, and=1, hadoop=1.', a: ['e1', 'e2', 'drv', 'act', 'r3'], p: [['e1', 'drv', 'Q0 result', 'green'], ['e2', 'drv', 'Q1 result', 'green']], c: { r3: ['Q0', 'Q1'], e1: ['T3✓'], e2: ['T4✓'] }, n: { r3: 'computed (not cached)', drv: 'job 0 done: 5 tasks' } },
    { s: 7, t: 'counts.cache() then a second action', x: '<code>counts.cache(); counts.count()</code> recomputes once and stores counts’ partitions in executor memory (Q0 in executor 1, Q1 in executor 2).', a: ['e1', 'e2', 'r3'], c: { e1: ['*cached Q0'], e2: ['*cached Q1'], r3: ['^Q0', '^Q1'] }, n: { r3: 'CACHED' } },
    { s: 7, t: 'Third action reuses the cache', x: '<code>counts.collect()</code> again: stage 0 is <b>skipped</b>; only 2 tasks read the cached partitions from memory — milliseconds instead of re-reading HDFS.', a: ['drv', 'e1', 'e2'], p: [['e1', 'drv', 'Q0 (memory)', 'green'], ['e2', 'drv', 'Q1 (memory)', 'green']], n: { drv: 'job 2: 2 tasks, stage 0 skipped' } },
    { s: 7, t: 'What if: executor 2 is lost', x: 'Worker B dies. The cached Q1 partition and executor 2’s shuffle files are gone. Spark does <b>not</b> replicate cached data — it remembers lineage instead.', a: ['e2'], c: { e2: ['!cached Q1'] }, n: { e2: 'LOST' } },
    { s: 7, t: 'Recompute only the lost partition from lineage', x: 'The next action needs Q1. The DAG scheduler re-runs the stage-0 tasks whose shuffle output was lost (on executor 1) and then recomputes <b>only Q1</b>. Q0 is still served from cache.', a: ['drv', 'e1', 'r0', 'r1', 'r2', 'r3'], p: [['drv', 'e1', 'recompute T2,T4', 'red']], c: { e1: ['cached Q0', '*T2′', '*T4′(Q1)'], r3: ['^Q0', '*Q1'] }, n: { e1: 'Q1 rebuilt from lineage ✓' } }
  ];
  VCS.defineSim('spark', VCS.flowSim(spec, steps, {
    tools(kit) {
      kit.caption('What if…');
      kit.button('💥 Lose executor 2', () => { kit.goTo(11); kit.stepper.play(); }, 'btn-primary');
      kit.button('💾 Jump to caching', () => { kit.goTo(9); });
    }
  }));
})();
