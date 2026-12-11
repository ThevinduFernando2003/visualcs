/* VisualCS simulation — MapReduce word count (real HashPartitioner, combiner toggle, task failure) */
(function () {
  const VCS = window.VCS;
  const R = 2;
  const spec = {
    w: 1100, h: 470, title: 'MapReduce word count simulation',
    desc: 'Three input splits feed three map tasks. Pairs are optionally combined, partitioned to two reducers by hash, shuffled, reduced and written as two output files.',
    nodes: [
      ['s1', 14, 30, 230, 110, 'Split 1', '', 'slate', { d: 'First input split (one HDFS block).' }],
      ['s2', 14, 180, 230, 110, 'Split 2', '', 'slate', { d: 'Second input split.' }],
      ['s3', 14, 330, 230, 110, 'Split 3', '', 'slate', { d: 'Third input split.' }],
      ['m1', 280, 30, 270, 110, 'Map task 1', 'node 1', 'p', { d: 'Runs map() on split 1, then combine/partition/sort.' }],
      ['m2', 280, 180, 270, 110, 'Map task 2', 'node 2', 'p', { d: 'Runs map() on split 2.' }],
      ['m3', 280, 330, 270, 110, 'Map task 3', 'node 3', 'p', { d: 'Runs map() on split 3.' }],
      ['r0', 600, 90, 290, 120, 'Reducer 0', 'keys with hash % 2 = 0', 'green', { d: 'Receives every pair whose key hashes to partition 0.' }],
      ['r1', 600, 260, 290, 120, 'Reducer 1', 'keys with hash % 2 = 1', 'teal', { d: 'Receives every pair whose key hashes to partition 1.' }],
      ['o0', 920, 90, 166, 120, 'part-r-00000', 'HDFS', 'green', { d: 'Output of reducer 0.' }],
      ['o1', 920, 260, 166, 120, 'part-r-00001', 'HDFS', 'teal', { d: 'Output of reducer 1.' }]
    ],
    edges: [['s1', 'm1', ''], ['s2', 'm2', ''], ['s3', 'm3', ''], ['r0', 'o0', ''], ['r1', 'o1', '']]
  };

  function makeSteps(useComb) {
    const splits = VCS.mrSplits;
    const words = splits.map(s => s.split(' '));
    const maps = words.map(ws => ws.map(w => [w, 1]));
    const comb = maps.map(m => { const o = {}; m.forEach(([w]) => { o[w] = (o[w] || 0) + 1; }); return Object.entries(o); });
    const sent = useComb ? comb : maps;
    const part = w => VCS.hashPartition(w, R);
    const groups = [{}, {}];
    sent.forEach(m => m.forEach(([w, n]) => { const g = groups[part(w)]; (g[w] = g[w] || []).push(n); }));
    const keys = [0, 1].map(r => Object.keys(groups[r]).sort());
    const totalSent = sent.reduce((s, m) => s + m.length, 0);
    const mm = ['m1', 'm2', 'm3'];
    const steps = [];
    steps.push({ s: 0, t: 'Input splits', x: 'The input file is divided into 3 splits (one per HDFS block). Each will be processed by its own map task on the node that stores it.', a: ['s1', 's2', 's3'], c: { s1: words[0], s2: words[1], s3: words[2] }, data: splits.map((s, i) => `split ${i + 1}: "${s}"`).join(' · ') });
    steps.push({ s: 1, t: 'Map: emit (word, 1)', x: 'All three map tasks run <b>in parallel</b>. map(offset, line) splits the line and emits (word, 1) for every word.', a: ['s1', 's2', 's3', ...mm], c: Object.fromEntries(mm.map((m, i) => [m, maps[i].map(p => '*' + p[0] + '·1')])), p: mm.map((m, i) => ['s' + (i + 1), m, 'records', 'slate']), data: `${maps.reduce((s, m) => s + m.length, 0)} intermediate pairs` });
    if (useComb) steps.push({ s: 2, t: 'Combine: local sums inside each map task', x: 'The combiner adds pairs with the same key <b>within one map task</b>: e.g. (spark,1),(spark,1) → (spark,2). Fewer pairs will cross the network.', a: mm, c: Object.fromEntries(mm.map((m, i) => [m, comb[i].map(p => '*' + p[0] + '·' + p[1])])), data: `${maps.reduce((s, m) => s + m.length, 0)} pairs → ${totalSent} pairs` });
    else steps.push({ s: 2, t: 'Combiner disabled', x: 'Without a combiner, every single (word, 1) pair will be shuffled across the network — including duplicates like (spark,1),(spark,1).', a: mm, data: `${totalSent} pairs will be shuffled` });
    steps.push({ s: 3, t: 'Partition: (hashCode & MAX) % 2', x: 'Each key is assigned to a reducer with Hadoop’s HashPartitioner. Highlighted cells go to <b>reducer 1</b>; plain cells go to reducer 0. The map output is sorted and spilled to <b>local disk</b>.', a: mm, c: Object.fromEntries(mm.map((m, i) => [m, sent[i].map(p => (part(p[0]) ? '^' : '') + p[0] + '·' + p[1])])), n: Object.fromEntries(mm.map((m, i) => [m, `R0:${sent[i].filter(p => !part(p[0])).length} R1:${sent[i].filter(p => part(p[0])).length}`])), data: Array.from(new Set(words.flat())).sort().map(w => `${w}: ${VCS.javaHash(w)} → R${part(w)}`).join(' · ') });
    const pk = [];
    sent.forEach((m, i) => [0, 1].forEach(r => { const n = m.filter(p => part(p[0]) === r).length; if (n) pk.push([mm[i], 'r' + r, `${n} pair${n > 1 ? 's' : ''}`, r ? 'teal' : 'green']); }));
    steps.push({ s: 4, t: 'Shuffle & sort', x: 'Each reducer <b>fetches</b> its partition from <b>every</b> map task (all-to-all over the network), then merge-sorts so all values of one key sit together, in key order.', a: [...mm, 'r0', 'r1'], p: pk, c: { r0: keys[0].map(k => '*' + k + ':' + groups[0][k].join(',')), r1: keys[1].map(k => '*' + k + ':' + groups[1][k].join(',')) }, data: `${totalSent} pairs transferred` });
    const sums = [0, 1].map(r => keys[r].map(k => [k, groups[r][k].reduce((a, b) => a + b, 0)]));
    steps.push({ s: 5, t: 'Reduce: sum the values for each key', x: 'reduce(word, [values]) is called once per key, in sorted order, and outputs the total.', a: ['r0', 'r1'], c: { r0: keys[0].map(k => k + ':' + groups[0][k].join(',')), r1: keys[1].map(k => k + ':' + groups[1][k].join(',')) }, n: { r0: sums[0].map(s => s.join('=')).join(' '), r1: sums[1].map(s => s.join('=')).join(' ') } });
    steps.push({ s: 6, t: 'Write output files to HDFS', x: 'Each reducer writes one file. Results are replicated in HDFS like any other file.', a: ['r0', 'r1', 'o0', 'o1'], p: [['r0', 'o0', 'write', 'green'], ['r1', 'o1', 'write', 'teal']], c: { o0: sums[0].map(s => '*' + s.join('=')), o1: sums[1].map(s => '*' + s.join('=')) } });
    steps.push({ s: 7, t: 'What if: map task 2 fails', x: 'Suppose node 2 had crashed after map 2 finished but before reducers fetched its output. Map output lives on <b>local disk</b>, so it is lost too.', a: ['m2'], c: { m2: sent[1].map(p => '!' + p[0] + '·' + p[1]) }, n: { m2: 'NODE LOST' } });
    steps.push({ s: 7, t: 'Re-execute map 2 on another node', x: 'The ApplicationMaster re-runs map 2 on a node holding another replica of split 2. Because map() is deterministic, it produces <b>exactly the same pairs</b>; reducers fetch them and the final output is unchanged.', a: ['s2', 'm2', 'r0', 'r1'], c: { m2: sent[1].map(p => '*' + p[0] + '·' + p[1]) }, n: { m2: 're-run on node 4 ✓' }, p: [['s2', 'm2', 'replica', 'slate']] });
    return steps;
  }

  VCS.defineSim('mapreduce', function (kit) {
    let comb = true;
    const api = VCS.flowSim(spec, makeSteps(comb), {
      tools(k, flow, a) {
        k.caption('Options');
        const b = k.button('✅ Combiner ON', () => {
          comb = !comb; b.textContent = comb ? '✅ Combiner ON' : '⬜ Combiner OFF'; b.classList.toggle('on', comb);
          a.frames = makeSteps(comb); k.setFrames(a.frames); k.goTo(2);
        });
        b.classList.add('on');
        k.button('💥 Fail map task 2', () => { k.goTo(a.frames.length - 2); k.stepper.play(); });
      }
    })(kit);
    return api;
  });
})();
