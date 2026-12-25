/* VisualCS content — external sorting: run generation (including replacement selection’s 2M runs), k-way merging with a loser tree (winner at the top, losers stored at internal nodes, replay one path per output), optimal merge plans as k-ary Huffman trees with dummy runs, and counting comparisons, block I/Os and total time (sections A–M). Simulation: js/viz/external-sorting-loser-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('external-sorting-loser-trees', {
    tagline: '<b>External sorting</b> handles data too big for memory in two phases. First it creates sorted <b>runs</b>, then it <b>merges</b> them k at a time. A <b>loser tree</b> picks the next smallest of k run heads with only ⌈log₂ k⌉ comparisons per record, by replaying one leaf-to-root path. Merging the <b>smallest runs first</b>, as a k-ary Huffman tree, minimises the records moved and so the disk I/O.',
    A: {
      what: '<p><b>Phase 1, run generation.</b> Read memory-sized chunks, sort them, and write them out as sorted runs. <b>Replacement selection</b>, using a tournament or heap of M records, produces runs of average length <b>2M</b> on random input, which halves the number of runs.</p><p><b>Phase 2, k-way merging.</b> Keep one input buffer per run plus an output buffer, and repeatedly output the smallest head.</p><p><b>Tournament trees</b> select the smallest of k heads:</p><ul><li>A <b>winner tree</b> stores the winner of each match at internal nodes. After output, it replays from the changed leaf, comparing against <b>siblings</b>.</li><li>A <b>loser tree</b> stores the <b>loser</b> of each match at internal nodes and the overall winner above the root. After the winner’s leaf gets its next record, it replays up the path, comparing only against the <b>losers stored on that path</b>, so no sibling lookups are needed.</li></ul><p>Setup takes k − 1 comparisons. After that, each output record costs <b>⌈log₂ k⌉</b> comparisons.</p><p><b>Optimal merge order.</b> Merging runs of sizes s₁, s₂, … costs records moved = Σ (size of each merge result), which equals Σ sᵢ × (depth of run i in the merge tree). This is minimised by a <b>k-ary Huffman tree</b>: repeatedly merge the k smallest. If (r − 1) mod (k − 1) ≠ 0 for r runs, first add <b>dummy runs of size 0</b>.</p><p><b>Costs</b> (block size B, all sequential):</p><ul><li>Blocks = records moved / B.</li><li>I/Os = 2 × blocks (read and write).</li><li>Comparisons ≈ records moved × ⌈log₂ k⌉.</li><li>Time = I/Os × t<sub>IO</sub> + blocks × t<sub>CPU</sub>.</li></ul><p>Worked example: runs of 200, 300, 400, 500, 600 and 700 records, B = 100, 10 s per block I/O, 1 s to merge a block.</p><ul><li><b>4-way</b> needs one dummy. First merge Ø + 200 + 300 + 400 = 900, then 500 + 600 + 700 + 900 = 2700. That moves 3600 records: 72 block I/Os, 7200 comparisons, <b>756 s</b>.</li><li><b>2-way</b> Huffman moves 6800 records: 136 I/Os and <b>1428 s</b>.</li></ul><p>A higher k means fewer passes but more comparisons per record and smaller buffers per run.</p>',
      why: 'Databases, log processors and big-data systems sort data far larger than RAM; the number of passes over disk dominates cost, and loser trees plus good merge plans cut it.',
      problem: 'Sort data that does not fit in memory with as few disk passes and comparisons as possible.',
      where: 'Database ORDER BY and sort-merge joins, MapReduce/Spark shuffles, LSM-tree compaction, Unix sort on large files.',
      happens: 'Generate sorted runs → plan merges (k smallest first, add dummies) → merge each group with a loser tree → write the final sorted file.',
      model: '<b>A knockout tournament where only the defeated stay seated:</b> each table keeps the player who lost there. When the champion leaves and a new player takes their seat, the newcomer only replays against the players seated on their path to the final.',
      outcomes: ['Explain run generation and replacement selection.', 'Build and replay a loser tree.', 'Count comparisons per output.', 'Plan optimal k-way merges with dummy runs.', 'Compute block I/Os and time.', 'Compare k-way choices.']
    },
    B: {
      title: 'Sorting a log bigger than memory',
      story: 'A team had to sort 30 GB of click logs on a server with 2 GB of RAM. Phase 1 produced runs of about 4 GB on average, using replacement selection. A naive 2-way merge would have read and written the data many times. With a 4-way loser-tree merge planned smallest-first, each record took part in only two merges. Each output record needed two comparisons up its loser-tree path, and total disk time roughly halved compared with the 2-way plan, just as the six-run example shows: 756 s against 1428 s.',
      life: [['🏓', 'Tournament with seated losers', 'Loser tree.'], ['📚', 'Merging sorted piles', 'k-way merge.'], ['🧮', 'Combine small first', 'Huffman.'], ['🚚', 'Fewer trips', 'Fewer passes.'], ['📦', 'Moving boxes per trip', 'Blocks.']],
      tech: [['PostgreSQL', 'External merge sort with tapes', ''], ['Spark/Hadoop', 'Spill-and-merge', ''], ['LSM trees', 'Compaction merges', ''], ['GNU sort', 'Temporary files', '']],
      map: [['Seated loser', 'Internal node', ''], ['Champion', 'Next output', ''], ['Replay path', '⌈log₂ k⌉ comparisons', ''], ['Smallest piles first', 'Optimal plan', '']],
      reality: 'Knuth devotes a large part of The Art of Computer Programming vol. 3 to external sorting, including replacement selection and polyphase merging for tapes.'
    },
    C: {
      intro: 'Loser-tree replay and merge cost.',
      math: `<div class="formula">loser tree: setup k − 1 comparisons · each output ⌈log₂ k⌉</div>
        <div class="formula">records moved = Σ merge sizes = Σ s_i · depth_i · minimise by k-ary Huffman (add (k−1 − (r−1) mod (k−1)) mod (k−1) dummies)</div>
        <div class="formula">blocks = moved / B · I/O = 2·blocks · time = I/O·t_IO + blocks·t_CPU</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Two-phase external sort', desc: 'Runs, plan, merge.',
        nodes: [['d', 10, 90, 160, 60, 'Big file', 'n ≫ memory', 'slate'], ['g', 210, 90, 220, 60, 'Run generation', 'sort chunks / repl. selection', 'blue'], ['p', 470, 90, 220, 60, 'Merge plan', 'k smallest first + dummies', 'purple'], ['m', 730, 90, 200, 60, 'Loser-tree merge', '⌈log₂ k⌉ per record', 'green'], ['o', 960, 90, 130, 60, 'Sorted', 'file', 'amber']],
        edges: [['d', 'g', ''], ['g', 'p', ''], ['p', 'm', ''], ['m', 'o', '']]
      },
      legend: [['blue', 'Phase 1'], ['purple', 'Planning'], ['green', 'Phase 2'], ['amber', 'Output']]
    },
    D: {
      intro: 'Merge four sorted runs with a loser tree: the losers sit at internal nodes, the winner is output, and only the winner’s path replays. Then plan merges of six runs smallest-first, with dummy runs when needed, and compare records moved, block I/Os, comparisons and total time. The slider sets the merge order k.',
      whatif: 'If k grows to the number of runs, how do passes, comparisons per record and buffer sizes change?',
      reality: 'Modern SSD-based systems often use very high fan-in merges because seeks are cheap, while memory for buffers limits k.'
    },
    E: [
      ['Run generation', 'Sorted chunks; repl. selection ≈ 2M.', 'Phase 1.', '6 runs', 'File', 'Runs', 'Merge.'],
      ['Tournament trees', 'Winner vs loser trees.', 'Select min of k.', 'k − 1 setup', 'Run heads', 'Tree', 'Replay.'],
      ['Loser-tree replay', 'Compare along one path.', '⌈log₂ k⌉ per output.', '2 per record (k = 4)', 'New head', 'Next winner', 'Plan.'],
      ['Merge plan', 'k smallest first, dummies.', 'Minimise moves.', 'Ø+200+300+400', 'Run sizes', 'Merge tree', 'Count.'],
      ['Counting', 'Moved, blocks, I/O, comparisons.', 'Cost.', '3600 → 72 I/Os', 'Plan', 'Numbers', 'Time.'],
      ['Time & choice of k', 'I/O vs CPU trade-off.', 'Pick k.', '756 s vs 1428 s', 'Costs', 'Decision', 'Done.']
    ],
    F: [
      { term: 'External sorting', alias: ['external sorting', 'external sort', 'external merge sort'], def: 'Sorting data that does not fit in main memory.', purpose: 'Big data.', how: 'Runs then k-way merges.', example: '30 GB with 2 GB RAM.', related: 'Run', deep: '<p>Cost measured in disk passes.</p>' },
      { term: 'Run', alias: ['run', 'sorted run', 'run generation', 'replacement selection'], def: 'A sorted subsequence written to disk.', purpose: 'Input to merging.', how: 'Sort chunks; replacement selection gives ≈ 2M.', example: '6 runs.', related: 'External sorting', deep: '<p>Fewer, longer runs mean fewer merge passes.</p>' },
      { term: 'Loser tree', alias: ['loser tree', 'tree of losers'], def: 'A tournament tree storing each match’s loser at internal nodes.', purpose: 'k-way merge selection.', how: 'Replay the winner’s path against stored losers.', example: '⌈log₂ 4⌉ = 2 per output.', related: 'Winner tree', deep: '<p>No sibling access needed on replay.</p>' },
      { term: 'Winner tree', alias: ['winner tree', 'tournament tree', 'selection tree'], def: 'A tournament tree storing each match’s winner.', purpose: 'Selection.', how: 'Replay compares against siblings.', example: 'Root = overall winner.', related: 'Loser tree', deep: '<p>Equivalent cost, more memory accesses.</p>' },
      { term: 'k-way merge', alias: ['k-way merge', 'multiway merge', 'merge order'], def: 'Merge k sorted runs at once.', purpose: 'Fewer passes.', how: 'Loser tree + buffers.', example: '4-way.', related: 'Loser tree', deep: '<p>Passes ≈ ⌈log_k r⌉ for balanced merging.</p>' },
      { term: 'Optimal merge pattern', alias: ['optimal merge', 'huffman merge', 'merge plan', 'dummy run'], def: 'Merge tree minimising records moved: k smallest first, padded with dummies.', purpose: 'Minimise I/O.', how: 'k-ary Huffman.', example: '1 dummy for 6 runs, k = 4.', related: 'k-way merge', deep: '<p>(r − 1) mod (k − 1) = 0 needed for a full k-ary tree.</p>' },
      { term: 'Block I/O', alias: ['block i/o', 'disk i/o', 'blocks', 'block size'], def: 'Disk transfers counted in blocks of B records.', purpose: 'Cost model.', how: '2 × records moved / B.', example: '72 I/Os.', related: 'External sorting', deep: '<p>Overlap of I/O and CPU changes the time formula.</p>' }
    ],
    G: function () {
      const D = VCS.ads, c4 = D.mergeCost(D.RUNS, 4), c2 = D.mergeCost(D.RUNS, 2), c3 = D.mergeCost(D.RUNS, 3), lt = D.loserTree([[3, 9, 14], [5, 6, 20], [1, 12, 18], [7, 8, 10]]);
      return {
        intro: `Runs ${D.RUNS.join(', ')} records; B = 100; 10 s per block read/write; 1 s per block merged; sequential.`,
        steps: [
          ['Loser tree', `<div class="calc">4 runs → first winner ${lt.steps[0].val} (run ${lt.steps[0].winner + 1}); output ${lt.out.join(', ')}; ${lt.cmpPerOut} comparisons per output after setup</div>`],
          ['4-way plan', `<div class="calc">${c4.dummies} dummy · ${c4.merges.map(m => `${m.name} = ${m.sizes.join(' + ')} = ${m.n}`).join(' · ')}</div>`],
          ['4-way cost', `<div class="calc">moved ${c4.moved} → ${c4.blocks} blocks, ${c4.io} I/Os, ${c4.cmp} comparisons, time ${c4.io}×10 + ${c4.blocks}×1 = ${c4.time} s</div>`],
          ['2-way plan', `<div class="calc">${c2.merges.map(m => m.n).join(' + ')} = ${c2.moved} moved → ${c2.io} I/Os, ${c2.cmp} comparisons, ${c2.time} s</div>`],
          ['3-way', `<div class="calc">${c3.dummies} dummy → moved ${c3.moved}, ${c3.io} I/Os, ${c3.cmp} comparisons, ${c3.time} s</div>`]
        ],
        result: `<p>4-way merging moves ${c4.moved} records in ${c4.time} s versus ${c2.time} s for 2-way.</p>`,
        interpret: 'I/O dominates, so fewer passes win even though each record costs more comparisons.',
        tryit: ['Dummy runs for 8 runs merged 4-way?', '<div class="calc">(8 − 1) mod 3 = 1 → add <span class="hl">2</span></div>'],
        verify: { out: lt.out, first: [lt.steps[0].winner, lt.steps[0].val], losers: lt.steps[0].losers, m4: [c4.dummies, c4.moved, c4.io, c4.cmp, c4.time], m2: [c2.moved, c2.io, c2.cmp, c2.time], m3: [c3.dummies, c3.moved, c3.io, c3.cmp, c3.time] }
      };
    },
    H: {
      tables: [
        { title: 'Six runs, by merge order', head: ['k', 'Dummies', 'Moved', 'Block I/Os', 'Comparisons', 'Time (s)'], rows: [['2', '0', '6800', '136', '6800', '1428'], ['3', '1', '4600', '92', '9200', '966'], ['4', '1', '3600', '72', '7200', '756']] },
        { title: 'Winner vs loser tree', head: ['Aspect', 'Winner tree', 'Loser tree'], rows: [['Internal node stores', 'Match winner', 'Match loser'], ['Replay compares with', 'Siblings', 'Stored losers on path'], ['Per output', '⌈log₂ k⌉', '⌈log₂ k⌉'], ['Memory accesses', 'More', 'Fewer']] },
        { title: 'Choosing k', head: ['Larger k', 'Effect'], rows: [['Passes', 'Fewer'], ['Comparisons per record', 'More (log₂ k)'], ['Buffer per run', 'Smaller'], ['Seeks (HDD)', 'More']] }
      ],
      choose: { options: ['High fan-in merge', '2-way merge', 'In-memory sort'], questions: [['Data 50× memory, I/O dominates', [3, 0, 0], [1, 0, 0], 'Fewer passes.'], ['Tiny memory, only two buffers fit', [0, 3, 0], [0, 1, 0], 'Two-way.'], ['Data fits in RAM', [0, 0, 3], [0, 0, 1], 'Internal.']] }
    },
    I: {
      adv: [['Handles any size', 'Disk-bound.'], ['Loser tree is cheap', 'log₂ k per record.'], ['Optimal plans', 'Huffman.'], ['Sequential I/O', 'Disk-friendly.']],
      dis: [['Many passes if k small', 'I/O heavy.'], ['Buffer management', 'Complex.'], ['Dummy runs', 'Planning subtlety.']],
      lim: [['Memory limits k', 'Buffers.'], ['Seek costs on HDDs', 'Many runs.'], ['Skewed run sizes', 'Plan matters.']],
      apps: [['Databases', ''], ['MapReduce/Spark', ''], ['LSM compaction', ''], ['Unix sort', '']]
    },
    J: {
      defs: [['Loser tree', `Tournament tree storing ${kw('losers')} at internal nodes.`], ['Run', `A ${kw('sorted')} subsequence on disk.`], ['Optimal merge', `Merge the ${kw('k smallest')} first, with dummies.`]],
      two: [['Why use a loser tree instead of a winner tree?', '<p>Replay compares only with stored losers.</p>'], ['Comparisons per output for k = 8?', '<p>3.</p>'], ['When are dummy runs needed?', '<p>(r − 1) mod (k − 1) ≠ 0.</p>']],
      five: [['Give an optimal 4-way merge scheme for given runs.', '<p>Pad, merge 4 smallest repeatedly.</p>'], ['Compute comparisons, I/Os and time.', '<p>Moved × log₂ k; 2 × blocks.</p>']],
      ten: [['Explain external sorting, loser trees, optimal merge plans, and compute costs for 2-way vs 4-way merging.', '<p>Full answer.</p>']],
      numerical: [['Records moved (4-way, example)?', '<div class="calc"><span class="hl">3600</span></div>'], ['Block I/Os (4-way)?', '<div class="calc"><span class="hl">72</span></div>'], ['Time (2-way)?', '<div class="calc"><span class="hl">1428 s</span></div>']],
      marks: '<ul class="mb-0"><li>Plan: 4.</li><li>Comparisons: 3.</li><li>Time: 3.</li></ul>',
      keywords: ['external sorting', 'run', 'run generation', 'replacement selection', 'k-way merge', 'tournament tree', 'winner tree', 'loser tree', 'replay', 'log₂ k comparisons', 'optimal merge', 'Huffman', 'dummy run', 'block I/O', 'sequential time']
    },
    K: [
      { t: 'num', q: 'Comparisons per output record in a loser tree merging 8 runs (after setup)?', a: 3, tol: 0, why: 'log₂ 8.' },
      { t: 'num', q: 'Runs 200, 300, 400, 500, 600, 700 merged optimally 4-way: total records moved?', a: 3600, tol: 0, why: '900 + 2700.' },
      { t: 'num', q: 'Same 4-way plan, B = 100, 10 s per block I/O, 1 s per block merged: total time (s)?', a: 756, tol: 0, why: '72×10 + 36.' },
      { t: 'mcq', q: 'In a loser tree, each internal node stores…', o: ['the loser of the match played there', 'the winner of the match', 'the smallest key overall', 'a run pointer only'], a: 0, why: 'Losers.', no: [null, 'Winner tree.', 'Only the top holds the winner.', 'No.'] },
      { t: 'tf', q: 'True or false: merging the k smallest runs first minimises total records moved.', a: true, why: 'Huffman.' },
      { t: 'tf', q: 'True or false: 6 runs can be merged 4-way into a full merge tree without dummy runs.', a: false, why: '(6−1) mod 3 = 2 → 1 dummy.' },
      { t: 'fill', q: 'Replacement selection with memory M produces runs of average length about ____ on random data.', a: ['2M', '2m', 'twice M'], why: 'Snowplough argument.' },
      { t: 'match', q: 'Match the quantity to its formula.', o: [['Blocks', 'records moved / B'], ['Block I/Os', '2 × blocks'], ['Comparisons', 'moved × ⌈log₂ k⌉'], ['Time', 'I/Os·t_IO + blocks·t_CPU']], why: 'Cost model.' },
      { t: 'scn', q: 'Disk I/O is 100× slower than a comparison and memory allows 8 buffers. Prefer…', o: ['A higher-order merge (up to 7-way)', '2-way merges only', 'In-memory sort', 'Bubble sort'], a: 0, why: 'Fewer passes.', no: [null, 'More passes.', 'Does not fit.', 'No.'] },
      { t: 'order', q: 'Order external sorting.', o: ['Generate sorted runs', 'Add dummy runs if needed', 'Merge the k smallest runs repeatedly', 'Use a loser tree inside each merge', 'Write the final sorted file'], why: 'Pipeline.' }
    ],
    L: { scenario: 'Plan and cost an external merge with loser trees.', model: '<p>“Phase 1 writes sorted <b>runs</b> (replacement selection gives ≈ 2M). Phase 2 merges k runs with a <b>loser tree</b>: internal nodes hold losers, the winner is output and only its path replays, costing ⌈log₂ k⌉ comparisons per record. The <b>optimal plan</b> merges the k smallest first after adding dummies so (r − 1) mod (k − 1) = 0. For runs 200…700 and k = 4: one dummy; Ø+200+300+400 = 900, then 500+600+700+900 = 2700; moved 3600 records = 36 blocks → 72 I/Os, 7200 comparisons, time 72·10 + 36 = 756 s. Two-way moves 6800 → 1428 s, so 4-way is better when I/O dominates.”</p>', checklist: ['Runs', 'Loser tree', 'Replay cost', 'Dummies', 'Plan', 'Moved records', 'I/Os', 'Time'] },
    M: {
      myths: [['Loser trees need more comparisons.', 'Same count, fewer accesses.', ''], ['Larger k is always better.', 'Buffers and comparisons grow.', ''], ['Merge order does not matter.', 'Smallest first minimises moves.', ''], ['Dummy runs cost I/O.', 'Size 0.', ''], ['Run generation is free.', 'One full pass.', '']],
      sheet: { def: 'Sort on disk: runs then merges.', flow: 'runs → plan (k smallest, dummies) → loser-tree merges → output', points: ['Loser at internal nodes.', '⌈log₂ k⌉ per record.', 'Huffman plan.', 'Dummies: (r−1) mod (k−1).', 'I/O = 2 × moved / B.', 'Time = I/O·t + blocks·c.'], keywords: ['loser tree', 'run', 'k-way merge', 'Huffman'], formula: 'moved = Σ s_i · depth_i' }
    }
  });
})();
