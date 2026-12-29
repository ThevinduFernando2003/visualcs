/* VisualCS content — union–find (disjoint-set union): parent forests, find and union, union by rank (or size), path compression, the inverse-Ackermann bound, connectivity and Kruskal's algorithm, and what union–find cannot do (sections A–M). Simulation: js/viz/union-find.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('union-find', {
    tagline: '<b>Union–find</b> keeps track of items split into groups. It answers “are these two items in the same group?” and merges two groups, each in close to O(1) time. Every group is a tree of parent pointers, and its root names the group. Seven unions on 8 items leave a single group whose trees are at most 2 deep. Over 4 000 random operations on 2 000 items, naive linking does 357 015 pointer hops and grows trees 293 deep. <b>Union by rank</b> cuts that to 7 364 hops. Adding <b>path compression</b> cuts it to 4 972, with no tree deeper than 3.',
    A: {
      what: '<p>A <b>disjoint-set union</b> (DSU, or union–find) structure maintains a partition of items 0 … n − 1 into disjoint sets. It supports two operations:</p><ul><li><b>find(x)</b>: return the representative (root) of x’s set;</li><li><b>union(a, b)</b>: merge the sets containing a and b.</li></ul><p>Each set is stored as a tree in a <b>parent array</b>. Each item points to its parent, and a root points to itself. Two items are in the same set exactly when they have the same root.</p><p>Linking roots carelessly can build long chains, which makes find O(n). Two simple rules fix this. <b>Union by rank</b> (or by size) attaches the shorter tree under the taller one, so height stays at most log₂ n. <b>Path compression</b> makes every node visited by find point straight at the root. With both, any sequence of m operations costs O(m · α(n)), where α is the inverse Ackermann function. α(n) is at most 4 for any n that fits in the universe.</p>',
      why: 'Many problems reduce to “keep merging groups and ask whether two things are connected”: Kruskal’s minimum spanning tree, connected components in a stream of edges, network connectivity, image segmentation, percolation, equivalence of variables in compilers (unification) and account merging.',
      problem: 'Maintain groups under merges and answer same-group queries quickly, when edges or equivalences arrive one at a time.',
      where: 'Kruskal’s algorithm, connected-component labelling in images, dynamic connectivity in networks, percolation simulations, type inference and unification, social-network “friend circles”, and grouping duplicate records.',
      happens: 'Start with every item as its own root → union(a, b): find both roots → if different, link the lower-rank root under the higher → find(x): walk to the root, then point every node on the path at the root.',
      model: '<b>Clubs with presidents:</b> every member knows someone higher up in their club, and following the chain reaches the president, who names the club. When two clubs merge, the smaller club’s president simply agrees to report to the other president. After you ask your way up to the president once, you remember the president directly (path compression).',
      outcomes: ['Represent disjoint sets with a parent array and roots.', 'Trace find and union operations.', 'Explain union by rank or size and why height stays O(log n).', 'Explain path compression and the near-constant amortised bound.', 'Use union–find for connectivity and Kruskal’s algorithm.', 'Recognise what union–find cannot do (splitting sets, listing members cheaply).']
    },
    B: {
      title: 'Merging duplicate customer records',
      story: 'A retailer had customer records that shared emails, phone numbers or loyalty cards in chains: record A shares an email with B, B shares a phone number with C, so A, B and C are one person. Comparing every pair of 2 million records was hopeless. Instead the team made each record a set and, for every shared identifier, called union on the two records. One pass over the identifiers, a few unions each, and find gave each record its “person id”. With rank and path compression the whole job finished in seconds.',
      life: [['🏛️', 'Clubs and presidents', 'Roots name sets.'], ['🤝', 'Merging two clubs', 'Union.'], ['🧭', 'Asking your way to the president', 'Find.'], ['📇', 'Remembering the president directly', 'Path compression.'], ['🏝️', 'Islands joined by bridges', 'Connected components.']],
      tech: [['Kruskal’s MST', 'Skip edges whose ends share a root', ''], ['networkx / boost::disjoint_sets', 'Library implementations', ''], ['Image labelling', 'Two-pass connected components', ''], ['Unification in type checkers', 'Merging type variables', '']],
      map: [['President', 'Root / representative', ''], ['Who you report to', 'Parent pointer', ''], ['Club merger', 'Union', ''], ['Remembering the president', 'Path compression', '']],
      reality: 'Union–find cannot undo a union cheaply; problems that delete edges need other structures (or offline tricks such as processing deletions in reverse).'
    },
    C: {
      intro: 'A forest of parent pointers, kept shallow by two rules.',
      math: `<div class="formula">find(x): while parent[x] ≠ x: x ← parent[x] · same set ⇔ find(a) = find(b)</div>
        <div class="formula">union by rank: attach the root of lower rank under the other; if ranks are equal, pick one and increase its rank · height ≤ log₂ n</div>
        <div class="formula">with path compression too: m operations in O(m · α(n)), α(n) ≤ 4 for n &lt; 2^65536 (Tarjan, 1975)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Two sets as parent-pointer trees', desc: 'Roots point to themselves; union links one root under the other.',
        nodes: [['r0', 180, 10, 110, 44, '0 (root)', 'rank 2', 'blue'], ['n1', 60, 100, 90, 44, '1', '→ 0', 'blue'], ['n2', 200, 100, 90, 44, '2', '→ 0', 'blue'], ['n3', 200, 170, 90, 44, '3', '→ 2', 'blue'], ['r4', 700, 10, 110, 44, '4 (root)', 'rank 2', 'green'], ['n5', 600, 100, 90, 44, '5', '→ 4', 'green'], ['n6', 760, 100, 90, 44, '6', '→ 4', 'green'], ['n7', 760, 170, 90, 44, '7', '→ 6', 'green']],
        edges: [['n1', 'r0', ''], ['n2', 'r0', ''], ['n3', 'n2', ''], ['n5', 'r4', ''], ['n6', 'r4', ''], ['n7', 'n6', ''], ['r4', 'r0', 'union(3, 7): 4 → 0']]
      },
      legend: [['blue', 'Set A'], ['green', 'Set B']]
    },
    D: {
      intro: 'Start with 8 singletons. Apply unions one at a time and watch the parent array and the forest change, with ranks deciding which root goes underneath. Run find(7) and watch path compression flatten its path. Then compare naive linking, rank only, compression only and both, on thousands of random operations. The slider sets the number of operations.',
      whatif: 'Always link the first root under the second, with no rank and no compression, and union 0–1, 1–2, 2–3, … in order. How deep does the tree get?',
      reality: 'Union by size (number of nodes) works as well as union by rank and is often simpler because the size is useful anyway.'
    },
    E: [
      ['Singletons', 'parent[i] = i.', 'Initial partition.', '8 sets', 'n', 'Forest', 'Union.'],
      ['Union by rank', 'Link lower rank under higher.', 'Keep trees short.', '7 unions → 1 set, depth ≤ 2', 'Pairs', 'Merged sets', 'Find.'],
      ['Find', 'Follow parents to the root.', 'Name the set.', 'find(7): 2 hops to root 0', 'Item', 'Root', 'Compress.'],
      ['Path compression', 'Point the path at the root.', 'Faster future finds.', '7 → 0 directly after find', 'Path', 'Flatter tree', 'Compare.'],
      ['Compare strategies', 'Count hops.', 'Why both rules matter.', '357 015 → 7 364 → 4 972 hops', 'Random ops', 'Costs', 'Apply.'],
      ['Apply', 'Connectivity and Kruskal.', 'Real problems.', 'skip an edge when find(u) = find(v)', 'Edges', 'Components / MST', 'Use.']
    ],
    F: [
      { term: 'Disjoint-set union', alias: ['union find', 'union-find', 'dsu', 'disjoint set', 'disjoint-set'], def: 'A structure maintaining a partition under union and find.', purpose: 'Dynamic grouping and connectivity.', how: 'Parent-pointer forest.', example: '8 items → 1 set after 7 unions.', related: 'Find', deep: '<p>It is an online structure: unions and queries can interleave in any order.</p>' },
      { term: 'Find', alias: ['find', 'representative', 'root', 'same set'], def: 'Return the root of an item’s tree.', purpose: 'Identify the set.', how: 'Follow parent pointers until parent[x] = x.', example: 'find(7) = 0.', related: 'Path compression', deep: '<p>Two items are connected exactly when their finds return the same root.</p>' },
      { term: 'Union by rank', alias: ['union by rank', 'union by size', 'rank', 'weighted union'], def: 'Attach the root of the shorter (or smaller) tree under the other.', purpose: 'Height O(log n).', how: 'Equal ranks: pick one, rank + 1.', example: 'Rank-1 tree under rank-2 root.', related: 'Path compression', deep: '<p>Rank is an upper bound on height; after compression it is no longer the exact height.</p>' },
      { term: 'Path compression', alias: ['path compression', 'path halving', 'path splitting', 'flattening'], def: 'During find, make every node on the path point directly to the root.', purpose: 'Near-constant amortised finds.', how: 'Second pass, or recursion on return.', example: '7 → 4 → 0 becomes 7 → 0.', related: 'Find', deep: '<p>Path halving (point each node to its grandparent) gives the same bound in one pass.</p>' },
      { term: 'Inverse Ackermann function', alias: ['inverse ackermann', 'alpha', 'α(n)', 'amortised bound'], def: 'An extremely slowly growing function; α(n) ≤ 4 for all practical n.', purpose: 'Tight bound for union–find.', how: 'O(m α(n)) for m operations.', example: 'Effectively constant.', related: 'Union by rank', deep: '<p>Tarjan proved the bound tight: no pointer-machine structure does better.</p>' },
      { term: 'Connected components', alias: ['connected components', 'connectivity', 'islands', 'components count'], def: 'Maximal groups of mutually reachable vertices.', purpose: 'Count and label groups.', how: 'Union every edge; count roots.', example: 'comps drops by 1 per successful union.', related: 'Kruskal', deep: '<p>BFS/DFS also find components, but union–find handles edges arriving over time.</p>' },
      { term: 'Kruskal’s algorithm', alias: ['kruskal', 'minimum spanning tree', 'mst', 'cycle check'], def: 'Build an MST by adding edges in weight order unless they join two vertices already connected.', purpose: 'Cycle check in near O(1).', how: 'Add edge if find(u) ≠ find(v), then union.', example: 'O(E log E), dominated by sorting.', related: 'Connected components', deep: '<p>See the Trees & Minimum Spanning Trees topic for the full algorithm.</p>' }
    ],
    G: function () {
      const C = VCS.core, D = C.dsu(8), ops = [[0, 1], [2, 3], [1, 3], [4, 5], [6, 7], [5, 7], [3, 7]], rows = [];
      ops.forEach(([a, b]) => { const r = C.union(D, a, b); rows.push(`union(${a}, ${b}) → root ${r.root} · parent [${D.p.join(' ')}] · ranks [${D.r.join(' ')}] · sets ${D.comps}`); });
      const before = D.p.slice(), depth = C.depth(D), f = C.find(D, 7), cmp = C.compareDSU(2000, 4000);
      const N = C.dsu(8); for (let i = 0; i < 7; i++) C.union(N, i, i + 1, { rank: false, compress: false });
      return {
        intro: 'Items 0–7, unions applied in order with union by rank and path compression; then 4 000 random operations on 2 000 items.',
        steps: [
          ['Seven unions', `<div class="calc">${rows.join('<br>')}</div>`],
          ['Depths after the unions', `<div class="calc">parent [${before.join(' ')}] → depths [${depth.join(' ')}] · deepest ${Math.max(...depth)}</div>`],
          ['find(7) with compression', `<div class="calc">7 → ${before[7]} → ${before[before[7]]} → … root ${f.root} in ${f.hops} hops; afterwards parent[7] = <span class="hl">${D.p[7]}</span></div>`],
          ['A chain without the rules', `<div class="calc">union(0,1), union(1,2), … linking first root under second → parent [${N.p.join(' ')}] · depth of 0 = <span class="hl">${C.depth(N)[0]}</span></div>`],
          ['4 000 random operations, 2 000 items', `<div class="calc">naive: ${cmp.naive.hops.toLocaleString('en')} hops (depth ${cmp.naive.maxDepth}) · compression only: ${cmp.compress.hops.toLocaleString('en')} · rank only: ${cmp.rank.hops.toLocaleString('en')} (depth ${cmp.rank.maxDepth}) · both: <span class="hl">${cmp.both.hops.toLocaleString('en')}</span> (depth ${cmp.both.maxDepth})</div>`]
        ],
        result: `<p>Rank keeps trees shallow and compression flattens them further: ${cmp.both.hops.toLocaleString('en')} hops instead of ${cmp.naive.hops.toLocaleString('en')} for the same operations.</p>`,
        interpret: 'Both rules are a few lines of code each; always use them.',
        tryit: ['Union by size: sets of sizes 5 and 3 merge. Which root becomes the child, and what is the new size?', '<div class="calc">the size-3 root goes under the size-5 root → <span class="hl">size 8</span></div>'],
        verify: { parent: before, depth, find7: [f.root, f.hops, D.p[7]], chain: C.depth(N)[0], cmp: [cmp.naive.hops, cmp.compress.hops, cmp.rank.hops, cmp.both.hops, cmp.both.maxDepth] }
      };
    },
    H: {
      tables: [
        { title: 'Cost of find with different rules (n items, m operations)', head: ['Rules', 'Worst tree height', 'Total cost'], rows: [['Naive linking', 'n − 1', 'O(m · n)'], ['Union by rank or size', '⌊log₂ n⌋', 'O(m log n)'], ['Path compression only', 'can grow, then flattens', 'O(m log n) amortised'], ['Both', '—', 'O(m · α(n)), effectively linear']] },
        { title: 'Union–find versus graph search for connectivity', head: ['Situation', 'Union–find', 'BFS / DFS'], rows: [['Edges arrive one at a time', 'Ideal', 'Re-run each time'], ['Edges are deleted', 'Not supported', 'Re-run'], ['Need the actual path', 'No', 'Yes'], ['Need component members', 'Group by root', 'Natural']] }
      ],
      choose: { options: ['Union–find', 'BFS / DFS', 'Re-compute from scratch'], questions: [['Do edges keep arriving while you answer “connected?” queries?', [3, 0, 0], [0, 2, 1], 'Incremental merging.'], ['Do you need the path between two items?', [0, 3, 0], [1, 0, 0], 'Union–find has no paths.'], ['Are edges also deleted?', [0, 1, 2], [2, 0, 0], 'Union–find cannot split sets.'], ['Are you building a minimum spanning tree with Kruskal?', [3, 0, 0], [0, 1, 0], 'Cycle check.']] }
    },
    I: {
      adv: [['Near-constant operations', 'O(α(n)) amortised.'], ['Tiny code', 'Two arrays, two functions.'], ['Online', 'Works as edges arrive.'], ['Low memory', 'O(n).']],
      dis: [['No deletions', 'Cannot split a set.'], ['No paths', 'Only membership.'], ['Listing members is costly', 'Needs extra lists.']],
      lim: [['Items must be indexed', 'Map keys to 0 … n − 1.'], ['Amortised bound', 'One find may be slower.'], ['Concurrency', 'Parallel versions are tricky.']],
      apps: [['Kruskal’s MST', ''], ['Image component labelling', ''], ['Network connectivity', ''], ['Record de-duplication', '']]
    },
    J: {
      defs: [['Union–find', `Maintains disjoint sets with ${kw('find')} and ${kw('union')}.`], ['Union by rank', `Attach the ${kw('shorter tree')} under the taller.`], ['Path compression', `Point every node on a find path ${kw('at the root')}.`]],
      two: [['Why does union by rank keep height at most log₂ n?', '<p>A root’s rank increases only when two equal-rank trees merge, which at least doubles the size.</p>'], ['What does path compression change?', '<p>Nodes on the find path now point at the root, so later finds are shorter.</p>'], ['Why can union–find not delete an edge?', '<p>A tree does not record which union created which link.</p>']],
      five: [['Trace union(0,1), union(2,3), union(1,3) with union by rank.', '<p>0 becomes root of {0,1} (rank 1); 2 of {2,3} (rank 1); equal ranks → 2 under 0, rank 2.</p>'], ['Explain how Kruskal’s algorithm uses union–find.', '<p>Sort edges; for each, if find(u) ≠ find(v) add it and union; otherwise it would form a cycle.</p>']],
      ten: [['Explain the union–find structure, its operations and optimisations with complexity, and apply it to connectivity and minimum spanning trees.', '']],
      numerical: [['n = 1 000 000 with union by rank only: maximum find hops?', '<div class="calc">⌊log₂ 10⁶⌋ = <span class="hl">19</span></div>'], ['12 items, 9 successful unions: how many sets remain?', '<div class="calc">12 − 9 = <span class="hl">3</span></div>'], ['A spanning tree of 50 vertices needs how many successful unions?', '<div class="calc"><span class="hl">49</span></div>']],
      marks: '<ul class="mb-0"><li>Representation and operations: 3.</li><li>Rank and compression: 3.</li><li>Complexity: 2.</li><li>Applications: 2.</li></ul>',
      keywords: ['disjoint set', 'union', 'find', 'root', 'parent array', 'union by rank', 'union by size', 'path compression', 'inverse Ackermann', 'amortised', 'connected components', 'Kruskal', 'cycle detection']
    },
    K: [
      { t: 'mcq', q: 'What does find(x) return?', o: ['The root (representative) of x’s set', 'The size of x’s set', 'x’s parent only', 'All members of x’s set'], a: 0, why: 'Roots name sets.', no: [null, 'Kept separately.', 'Only one step.', 'Not stored.'] },
      { t: 'tf', q: 'True or false: with union by rank alone, find is O(log n) in the worst case.', a: true, why: 'Height ≤ log₂ n.' },
      { t: 'fill', q: 'Making every node on a find path point directly to the root is called path ____.', a: ['compression'], why: 'Flattening.' },
      { t: 'num', q: 'Start with 10 singletons and perform 6 unions that each merge different sets. How many sets remain?', a: 4, tol: 0.001, why: '10 − 6.' },
      { t: 'mcq', q: 'In Kruskal’s algorithm, an edge (u, v) is skipped when…', o: ['find(u) = find(v)', 'u and v have equal rank', 'The edge is the heaviest so far', 'find(u) ≠ find(v)'], a: 0, why: 'It would close a cycle.', no: [null, 'Ranks do not matter.', 'Edges are sorted.', 'That is when it is added.'] },
      { t: 'order', q: 'Order the steps of union(a, b) with union by rank.', o: ['Find the root of a', 'Find the root of b', 'Stop if the roots are equal', 'Attach the lower-rank root under the other', 'Increase the rank if the ranks were equal'], why: 'Standard union.' },
      { t: 'tf', q: 'True or false: union–find can efficiently split a set back into two.', a: false, why: 'Deletions are not supported.' },
      { t: 'match', q: 'Match the rule set to the total cost of m operations.', o: [['Naive linking', 'O(m · n)'], ['Union by rank', 'O(m log n)'], ['Rank + path compression', 'O(m · α(n))'], ['Re-running BFS after every edge', 'O(m · (n + m))']], why: 'Bounds.' },
      { t: 'scn', q: 'A grid image needs each pixel labelled with its blob id, scanning row by row. Which structure lets you merge labels that turn out to touch?', o: ['Union–find', 'A stack', 'A heap', 'A queue'], a: 0, why: 'Two-pass connected-component labelling.', no: [null, 'No merging.', 'No grouping.', 'No grouping.'] },
      { t: 'mcq', q: 'For any practical n, α(n) is at most…', o: ['4', 'log n', 'n', '1'], a: 0, why: 'Inverse Ackermann grows extremely slowly.', no: [null, 'Much larger.', 'Much larger.', 'Too small for large n.'] }
    ],
    L: { scenario: 'Explain how to check, as roads are built one by one, whether two towns are connected.', model: '<p>“I would use union–find. Each town starts as its own group, stored as a parent array where a root points to itself. Building a road between two towns is union: find both roots and, if they differ, link one root under the other. Asking whether two towns are connected is comparing their roots. Two rules keep this fast. Union by rank puts the shorter tree under the taller, so no tree is deeper than log₂ n. Path compression makes every town I pass during a find point straight at the root, so later finds take one or two steps. Together they make a sequence of m operations O(m · α(n)), and α is at most 4 in practice. On 4 000 random operations over 2 000 towns, naive linking followed 357 015 pointers, while both rules needed 4 972. Union–find cannot remove a road or tell me the route; for a route I would use BFS.”</p>', checklist: ['Parent array and roots', 'Find', 'Union', 'Rank', 'Compression', 'Complexity', 'Limits'] },
    M: {
      myths: [['Union–find needs a graph structure.', 'Only a parent array.', ''], ['Path compression alone gives O(1).', 'Both rules together give O(α(n)) amortised.', ''], ['Rank equals current tree height.', 'After compression, rank is only an upper bound.', ''], ['It can answer shortest paths.', 'Only same-set queries.', ''], ['Deleting an edge is easy.', 'Sets cannot be split.', '']],
      sheet: { def: 'Parent-pointer forest for disjoint sets: find and union.', flow: 'find roots → equal? stop → link lower rank under higher → compress paths on find', points: ['Root: parent[x] = x.', 'Union by rank/size: height ≤ log₂ n.', 'Path compression flattens.', 'Both: O(m α(n)).', 'Kruskal: skip if same root.', 'No deletions or paths.'], keywords: ['find', 'union', 'rank', 'compression', 'α(n)'] }
    }
  });
})();
