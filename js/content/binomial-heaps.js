/* VisualCS content — binomial heaps: binomial trees B_k (2^k nodes, root degree k), a heap as a forest of heap-ordered trees, lazy O(1) insert and meld, remove-min with pairwise combining by degree, the degree bound ⌊log₂ n⌋, and amortized analysis with the number of trees as potential (sections A–M). Simulation: js/viz/binomial-heaps.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('binomial-heaps', {
    tagline: 'A <b>binomial heap</b> is a forest of heap-ordered <b>binomial trees</b>. A tree B<sub>k</sub> has 2<sup>k</sup> nodes and a root of degree k. Insert and meld just <b>add trees to the root list</b> in O(1). <b>Remove-min</b> deletes the smallest root, adds its subtrees to the list, then <b>pairwise-combines</b> trees of equal degree. That gives O(log n) amortized, and no tree ever has degree above ⌊log₂ n⌋.',
    A: {
      what: '<p><b>Binomial trees</b> are defined recursively:</p><ul><li>B<sub>0</sub> is a single node.</li><li>B<sub>k</sub> is two B<sub>k−1</sub> trees joined by making one root a child of the other.</li></ul><p>So B<sub>k</sub> has <b>2<sup>k</sup> nodes</b>, height k, a root of degree k whose children are roots of B<sub>k−1</sub>, …, B<sub>0</sub>, and C(k, d) nodes at depth d.</p><p>A <b>min binomial heap</b> is a collection of heap-ordered trees, each a binomial tree, kept in a root list with a pointer to the min root.</p><p><b>Lazy operations</b> (the variant that gives good amortized bounds):</p><ul><li><b>Insert(x)</b>: add a B<sub>0</sub> to the root list and update the min pointer. O(1).</li><li><b>Meld</b>: concatenate the root lists. O(1).</li><li><b>Remove-min</b>, the enhanced version:<ol><li>Remove the min root and add its subtrees to the root list.</li><li><b>Pairwise combine</b>: scan the roots with a table indexed by degree. When two trees of the same degree d meet, make the larger root a child of the smaller, which gives degree d + 1, and continue.</li><li>At the end there is at most one tree per degree. Rebuild the root list and the min pointer from the table.</li></ol></li></ul><p><b>Degree bound.</b> A tree of degree d has 2<sup>d</sup> nodes, so the maximum degree is <b>⌊log₂ n⌋</b>. After combining, the trees present match the <b>1-bits of n in binary</b>: 10 = 1010₂ gives a B<sub>3</sub> (8 nodes) and a B<sub>1</sub> (2 nodes).</p><p><b>Amortized analysis.</b> Let the potential Φ be the number of trees.</p><ul><li>Insert raises Φ by 1, so it is O(1) amortized.</li><li>Remove-min costs (number of trees) + (degree of the removed node), but leaves at most log n + 1 trees. Each combine removes a tree and pays for itself, so remove-min is <b>O(log n) amortized</b>.</li><li>Meld is O(1).</li></ul><p>Worked example: lazily insert 9, 4, 15, 7, 2, 11, 6, 13, 8, 3, 10 (11 singletons).</p><ul><li>Remove-min deletes 2. Pairwise combining then turns the 10 remaining singletons into exactly two trees, <b>B<sub>3</sub> rooted at 4</b> and <b>B<sub>1</sub> rooted at 3</b>, matching 10 = 1010₂.</li></ul>',
      why: 'Binomial heaps introduce the ideas that make Fibonacci heaps work: lazy insertion, combine-on-delete, and potential-function analysis. They also meld in O(1), which array heaps cannot.',
      problem: 'A mergeable priority queue with O(1) insert and meld and O(log n) remove-min, at least amortized.',
      where: 'Mergeable priority queues, the base of Fibonacci heaps, network optimisation algorithms, textbook amortized-analysis examples.',
      happens: 'Insert/meld: append trees → remove-min: delete min root, spill children, combine equal degrees with a degree table → new min.',
      model: '<b>Binary addition with carries:</b> trees are like the 1-bits of a binary counter. Two trees of size 2<sup>d</sup> combine into one of size 2<sup>d+1</sup>, just as 1 + 1 carries into the next position.',
      outcomes: ['Describe binomial trees B_k.', 'Insert and meld lazily.', 'Perform remove-min with pairwise combining.', 'Bound the max degree by ⌊log₂ n⌋.', 'Relate trees to n in binary.', 'Analyse with a potential function.']
    },
    B: {
      title: 'The tournament that only plays when it must',
      story: 'A league kept a pool of teams ranked by score. Rather than re-ranking after every registration, it simply added the new team to the waiting pool. Only when the top team had to be announced did it run playoffs: teams with the same number of past wins played each other, and the loser joined the winner’s camp. After one announcement, a pool of 10 teams had settled into two camps of 8 and 2, the binary digits of 10, and the next announcement needed only a quick look at two camp leaders.',
      life: [['➕', 'Binary counter', 'Carries = combines.'], ['🏆', 'Knock-out brackets', 'Equal rounds meet.'], ['📥', 'Inbox triage later', 'Lazy insert.'], ['🧺', 'Merging baskets', 'O(1) meld.'], ['🪜', 'Team camps', 'Trees by degree.']],
      tech: [['Fibonacci heap basis', 'Same lazy idea', ''], ['Mergeable PQs', 'O(1) meld', ''], ['Network algorithms', 'Prim, Dijkstra variants', ''], ['Amortized analysis', 'Potential method', '']],
      map: [['Pool of teams', 'Root list', ''], ['Equal past wins', 'Equal degree', ''], ['Camp', 'Binomial tree', ''], ['Camps 8 + 2', '10 = 1010₂', '']],
      reality: 'Binomial queues (1978) were among the first meldable heaps with logarithmic bounds; the lazy variant leads directly to Fibonacci heaps (1984).'
    },
    C: {
      intro: 'Trees, degrees and combining.',
      math: `<div class="formula">|B_k| = 2^k · deg(root) = k · nodes at depth d = C(k, d)</div>
        <div class="formula">max degree ≤ ⌊log₂ n⌋ · trees after combine ↔ 1-bits of n</div>
        <div class="formula">Φ = #trees · insert O(1) · meld O(1) · remove-min O(log n) amortized</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Remove-min with pairwise combine', desc: 'Lazy binomial heap.',
        nodes: [['r', 10, 90, 200, 60, 'Root list', 'trees of any degree', 'slate'], ['m', 260, 90, 200, 60, 'Remove min root', 'children → root list', 'red'], ['t', 510, 90, 240, 60, 'Degree table', 'one slot per degree', 'blue'], ['c', 800, 20, 280, 60, 'Same degree d?', 'larger root → child', 'green'], ['o', 800, 160, 280, 60, 'Collect trees', 'new min pointer', 'purple']],
        edges: [['r', 'm', ''], ['m', 't', ''], ['t', 'c', ''], ['c', 't', 'degree d+1'], ['t', 'o', '']]
      },
      legend: [['red', 'Delete'], ['blue', 'Table'], ['green', 'Combine'], ['purple', 'Result']]
    },
    D: {
      intro: 'Insert keys lazily as single-node trees, then run remove-min and watch the degree table fill. Each pairwise combine is highlighted until one tree per degree remains, matching the binary digits of n. A second remove-min shows how much cheaper the next one is. The slider sets how many keys are inserted first.',
      whatif: 'What happens to the cost of the very first remove-min after many lazy inserts, and why is that still fine amortized?',
      reality: 'In practice, binary array heaps usually beat binomial heaps unless meld is needed.'
    },
    E: [
      ['Binomial trees', 'B_k = two B_{k−1}.', 'Building blocks.', '|B₃| = 8', 'B_{k−1}', 'B_k', 'Heap.'],
      ['Heap = forest', 'Heap-ordered trees, min pointer.', 'Mergeable PQ.', 'root list', 'Trees', 'Heap', 'Insert.'],
      ['Lazy insert & meld', 'Append to root list.', 'O(1).', '11 singletons', 'Keys', 'Root list', 'Remove.'],
      ['Remove-min', 'Delete min, spill children.', 'Extract.', 'remove 2', 'Heap', 'Roots', 'Combine.'],
      ['Pairwise combine', 'Equal degrees merge.', 'Restore structure.', '10 → B₃ + B₁', 'Roots', '≤ 1 tree/degree', 'Analyse.'],
      ['Degree bound & amortized', '≤ ⌊log₂ n⌋; Φ = #trees.', 'Prove costs.', 'O(log n) am.', 'Operations', 'Bounds', 'Fibonacci.']
    ],
    F: [
      { term: 'Binomial tree', alias: ['binomial tree', 'b_k', 'bk tree'], def: 'B₀ is one node; B_k links two B_{k−1} trees.', purpose: 'Shape of binomial heap trees.', how: 'Root of degree k, 2^k nodes.', example: 'B₃ has 8 nodes.', related: 'Binomial heap', deep: '<p>C(k, d) nodes at depth d gives the name.</p>' },
      { term: 'Binomial heap', alias: ['binomial heap', 'binomial queue'], def: 'A forest of heap-ordered binomial trees with a min pointer.', purpose: 'Mergeable PQ.', how: 'Root list + combine on delete.', example: 'B₃ + B₁ for n = 10.', related: 'Pairwise combine', deep: '<p>The eager version keeps ≤ 1 tree per degree after every operation.</p>' },
      { term: 'Pairwise combine', alias: ['pairwise combine', 'consolidate', 'link', 'combine trees'], def: 'Merge two trees of equal degree: larger root becomes a child.', purpose: 'Restore ≤ 1 tree per degree.', how: 'Degree-indexed table.', example: '4 adopts 9 (degree 0 → 1).', related: 'Remove-min', deep: '<p>Each combine reduces the tree count by one.</p>' },
      { term: 'Remove-min (binomial)', alias: ['remove-min', 'delete-min', 'extract-min'], def: 'Delete the min root, add its subtrees, combine equal degrees.', purpose: 'Extract the minimum.', how: 'Then rescan for the new min.', example: 'Remove 2 from 11 singletons.', related: 'Pairwise combine', deep: '<p>O(log n) amortized.</p>' },
      { term: 'Degree bound', alias: ['max degree', 'degree bound', 'log n degree'], def: 'Every root degree ≤ ⌊log₂ n⌋.', purpose: 'Bounds the degree table.', how: 'Degree d ⇒ 2^d nodes.', example: 'n = 10 ⇒ ≤ 3.', related: 'Binomial tree', deep: '<p>Fibonacci heaps get ≤ log_φ n.</p>' },
      { term: 'Lazy insertion', alias: ['lazy insert', 'lazy binomial heap', 'lazy meld'], def: 'Insert and meld only append to the root list.', purpose: 'O(1) operations.', how: 'Defer work to remove-min.', example: '11 singleton trees.', related: 'Potential function', deep: '<p>The deferred work is paid by potential.</p>' },
      { term: 'Potential function', alias: ['potential function', 'potential method', 'amortized analysis', 'phi'], def: 'Φ maps a state to “stored credit”; amortized = actual + ΔΦ.', purpose: 'Prove average bounds.', how: 'Φ = number of trees.', example: 'Insert: +1 credit.', related: 'Lazy insertion', deep: '<p>Combines are paid by the drop in Φ.</p>' }
    ],
    G: function () {
      const D = VCS.ads, H = D.binomialBuild(D.BSEQ), r = D.binomialRemoveMin(H), r2 = D.binomialRemoveMin(r.roots), n = D.BSEQ.length - 1;
      return {
        intro: `Lazy inserts of ${D.BSEQ.join(', ')} give ${H.length} single-node trees.`,
        steps: [
          ['Remove-min', `<div class="calc">${r.log[0]}</div>`],
          ['Combine', `<div class="calc">${r.log.slice(1).join('<br>')}</div>`],
          ['Result', `<div class="calc">${r.roots.length} trees: roots ${r.roots.map(t => `${t.k} (B${t.c.length}, ${D.bCount(t)} nodes)`).join(', ')}</div>`],
          ['Binary check', `<div class="calc">n = ${n} = ${n.toString(2)}₂ → trees of sizes ${r.roots.map(t => D.bCount(t)).join(' + ')} · max degree ${D.bDeg(r.roots)} ≤ ⌊log₂ ${n}⌋ = ${Math.floor(Math.log2(n))}</div>`],
          ['Next remove-min', `<div class="calc">removes ${r2.min} and needs just ${r2.log.length - 1} combines (its single child joins the list)</div>`]
        ],
        result: '<p>One expensive remove-min paid for all the lazy inserts; afterwards the heap has one tree per 1-bit of n.</p>',
        interpret: 'Insert is O(1) and remove-min O(log n) amortized.',
        tryit: ['Trees in a combined binomial heap of 13 nodes?', '<div class="calc">13 = 1101₂ → <span class="hl">3</span> trees (8, 4, 1)</div>'],
        verify: { min: r.min, combines: r.log.length - 1, roots: r.roots.map(t => [t.k, t.c.length, D.bCount(t)]), maxDeg: D.bDeg(r.roots), min2: r2.min, combines2: r2.log.length - 1 }
      };
    },
    H: {
      tables: [
        { title: 'Binomial tree B_k', head: ['k', 'Nodes', 'Root degree', 'Height'], rows: [['0', '1', '0', '0'], ['1', '2', '1', '1'], ['2', '4', '2', '2'], ['3', '8', '3', '3'], ['k', '2^k', 'k', 'k']] },
        { title: 'Lazy binomial heap costs', head: ['Operation', 'Actual', 'Amortized'], rows: [['Insert', 'O(1)', 'O(1)'], ['Meld', 'O(1)', 'O(1)'], ['Find-min', 'O(1)', 'O(1)'], ['Remove-min', 'O(#trees + log n)', 'O(log n)']] },
        { title: 'Combine ↔ binary addition', head: ['Binary', 'Heap'], rows: [['1-bit at position d', 'One B_d tree'], ['1 + 1 → carry', 'Two B_d → one B_{d+1}'], ['n = 1010₂', 'B₃ + B₁']] }
      ],
      choose: { options: ['Binomial heap', 'Array heap', 'Fibonacci heap'], questions: [['Need O(1) meld and clean worst-case-free code', [3, 0, 1], [1, 0, 0], 'Binomial.'], ['Static set, fast in cache', [0, 3, 0], [0, 1, 0], 'Array.'], ['Many decrease-key operations', [1, 0, 3], [0, 0, 1], 'Fibonacci.']] }
    },
    I: {
      adv: [['O(1) insert/meld', 'Lazy.'], ['Structured trees', 'Degree bound.'], ['Amortized O(log n) delete', 'Proven.'], ['Basis for Fibonacci heaps', 'Same machinery.']],
      dis: [['Costly first remove-min', 'After many inserts.'], ['Pointer-heavy', 'Memory.'], ['Decrease-key O(log n)', 'Sift up.']],
      lim: [['Amortized, not worst case', 'Spikes.'], ['Cache-unfriendly', 'Linked lists.'], ['More complex than arrays', 'Code.']],
      apps: [['Mergeable PQs', ''], ['Graph algorithms', ''], ['Teaching amortization', ''], ['Event simulation', '']]
    },
    J: {
      defs: [['Binomial tree', `B_k: ${kw('two B_{k−1}')} joined; 2^k nodes.`], ['Pairwise combine', `Link trees of ${kw('equal degree')}.`], ['Max degree', `${kw('⌊log₂ n⌋')}.`]],
      two: [['What is the maximum degree in a binomial heap of n nodes? Justify.', '<p>Degree d needs 2^d nodes ⇒ ≤ ⌊log₂ n⌋.</p>'], ['How does insert work lazily?', '<p>Add a B₀ to the root list.</p>'], ['Why O(1) meld?', '<p>Concatenate root lists.</p>']],
      five: [['Perform remove-min on a given binomial heap with pairwise combine.', '<p>Spill children, combine equal degrees.</p>'], ['Explain the amortized analysis.', '<p>Φ = #trees.</p>']],
      ten: [['Describe binomial trees and heaps, all operations with the enhanced remove-min, the degree bound and the amortized costs.', '<p>Full answer.</p>']],
      numerical: [['Nodes in B₄?', '<div class="calc"><span class="hl">16</span></div>'], ['Max degree for n = 100?', '<div class="calc"><span class="hl">6</span></div>'], ['Trees after combining n = 10?', '<div class="calc"><span class="hl">2</span></div>']],
      marks: '<ul class="mb-0"><li>Remove root: 2.</li><li>Combines: 6.</li><li>Result: 2.</li></ul>',
      keywords: ['binomial tree', 'B_k', 'binomial heap', 'root list', 'min pointer', 'lazy insert', 'meld', 'remove-min', 'pairwise combine', 'degree table', 'max degree', 'log n', 'binary representation', 'potential', 'amortized']
    },
    K: [
      { t: 'num', q: 'How many nodes does the binomial tree B₄ have?', a: 16, tol: 0, why: '2⁴.' },
      { t: 'num', q: 'Maximum root degree in a binomial heap of 100 nodes?', a: 6, tol: 0, why: '⌊log₂ 100⌋.' },
      { t: 'num', q: 'After pairwise combining, how many trees does a 13-node binomial heap have?', a: 3, tol: 0, why: '1101₂.' },
      { t: 'mcq', q: 'In a lazy binomial heap, Insert(x)…', o: ['adds a single-node tree to the root list', 'sifts x up a tree', 'combines all trees', 'rebuilds the heap'], a: 0, why: 'Lazy.', no: [null, 'Array heap.', 'Only on remove-min.', 'No.'] },
      { t: 'tf', q: 'True or false: pairwise combining makes the larger root a child of the smaller root.', a: true, why: 'Heap order.' },
      { t: 'tf', q: 'True or false: a binomial tree B_k has height 2^k.', a: false, why: 'Height k, 2^k nodes.' },
      { t: 'fill', q: 'In the amortized analysis, the potential is the number of ____ in the root list.', a: ['trees', 'roots'], why: 'Φ = #trees.' },
      { t: 'match', q: 'Match the operation to its amortized cost (lazy binomial heap).', o: [['Insert', 'O(1)'], ['Meld', 'O(1)'], ['Remove-min', 'O(log n)'], ['Find-min', 'O(1)']], why: 'Costs.' },
      { t: 'scn', q: 'After 1,000 inserts the first remove-min is slow. Problem?', o: ['No: its cost is paid by the inserts’ potential', 'Yes: switch to arrays', 'Yes: the heap is corrupt', 'No: remove-min is always O(1)'], a: 0, why: 'Amortized.', no: [null, 'Not necessary.', 'No.', 'Not O(1).'] },
      { t: 'order', q: 'Order the enhanced remove-min.', o: ['Find and remove the min root', 'Add its subtrees to the root list', 'Pairwise combine equal degrees via a table', 'Rebuild root list and min pointer'], why: 'Steps.' }
    ],
    L: { scenario: 'Explain binomial heaps and perform remove-min.', model: '<p>“A binomial tree B<sub>k</sub> links two B<sub>k−1</sub>: 2<sup>k</sup> nodes, root degree k. A min binomial heap is a forest of heap-ordered binomial trees with a min pointer. Lazily, <b>insert</b> adds a B₀ and <b>meld</b> concatenates root lists, both O(1). <b>Remove-min</b> deletes the min root, adds its subtrees, then <b>pairwise combines</b> trees of equal degree (larger root becomes child) using a degree table, leaving ≤ 1 tree per degree. Max degree is ⌊log₂ n⌋ since degree d means 2<sup>d</sup> nodes. With Φ = number of trees, remove-min is O(log n) amortized. Example: 11 lazy inserts then remove-min (2) leaves B₃ (root 4) and B₁ (root 3): 10 = 1010₂.”</p>', checklist: ['B_k', 'Heap order', 'Lazy insert', 'Meld', 'Remove-min', 'Combine', 'Degree bound', 'Amortized'] },
    M: {
      myths: [['Binomial trees are binary.', 'Root degree k.', ''], ['Insert always combines.', 'Lazy variant defers.', ''], ['Remove-min is O(log n) worst case (lazy).', 'Amortized.', ''], ['Trees can repeat degrees after combine.', 'At most one each.', ''], ['Meld is O(log n).', 'O(1) lazily.', '']],
      sheet: { def: 'Forest of heap-ordered binomial trees.', flow: 'insert/meld: append → remove-min: spill + combine', points: ['|B_k| = 2^k.', 'deg ≤ ⌊log₂ n⌋.', 'Trees ↔ 1-bits.', 'Insert/meld O(1).', 'Remove-min O(log n) am.', 'Φ = #trees.'], keywords: ['binomial tree', 'combine', 'degree', 'amortized'], formula: 'max degree = ⌊log₂ n⌋' }
    }
  });
})();
