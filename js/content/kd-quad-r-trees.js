/* VisualCS content — multidimensional spatial indexes: k-d trees (alternate split axes at medians, orthogonal range search with pruning), point/region quadtrees (four-way splits), and R-trees (minimum bounding rectangles, choose-leaf by least enlargement, Guttman’s quadratic split) (sections A–M). Simulation: js/viz/kd-quad-r-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('kd-quad-r-trees', {
    tagline: 'Spatial data needs trees that split space, not just a line. A <b>k-d tree</b> alternates x and y splits at medians. A <b>quadtree</b> splits every cell into four quadrants. An <b>R-tree</b> groups nearby objects under <b>minimum bounding rectangles</b> and splits full nodes to keep those boxes small, which makes it the standard index in spatial databases.',
    A: {
      what: '<p><b>k-d tree</b> (Bentley, 1975), for points in k dimensions:</p><ul><li>The root splits on x at the median point. Its children split on y, and so on, cycling through the axes.</li><li>Building with median splits gives a balanced tree of height log n in O(n log n).</li><li><b>Range search</b> on a box visits a node, reports its point if it is inside the box, and descends into a side only if the box reaches across the splitting line. Worst case O(√n + k) in 2-D.</li><li><b>Nearest neighbour</b> descends to the query’s cell, then backtracks into a side only if the circle to the current best crosses the split.</li><li>Worked: points (2,3) (5,4) (9,6) (4,7) (8,1) (7,2) (6,8) (3,5).</li><li>The root is (6,8), splitting on x. The left child (3,5) and right child (7,2) split on y.</li><li>The range [3,7]×[2,6] returns (3,5), (5,4) and (7,2).</li></ul><p><b>Quadtree:</b></p><ul><li>A <b>point quadtree</b> splits at each inserted point into NW, NE, SW and SE.</li><li>A <b>region quadtree</b> splits square cells into four equal quadrants until each holds at most a set capacity of points, or is uniform for images.</li><li>Uses: image compression, collision detection, maps.</li><li>Depth depends on how close points are, not on n. An <b>octree</b> is the 3-D version.</li></ul><p><b>R-tree</b> (Guttman, 1984), for rectangles and objects:</p><ul><li>It is a balanced, B-tree-like structure in which each node holds between m and M entries, each a <b>minimum bounding rectangle (MBR)</b> with a child pointer. Leaves hold the objects’ MBRs.</li><li><b>Search</b> descends into every child whose MBR overlaps the query. Siblings can overlap, so several paths may be followed.</li><li><b>Insert:</b> ChooseLeaf picks the child needing the <b>least enlargement</b> to include the new rectangle, breaking ties by smaller area. Then adjust MBRs on the way up.</li><li>A full node of M + 1 entries is <b>split</b>.</li></ul><p><b>Quadratic split:</b></p><ul><li>PickSeeds chooses the pair wasting the most area, d = area(cover) − area(a) − area(b).</li><li>Then PickNext repeatedly takes the entry with the greatest preference difference and adds it to the group it enlarges less.</li><li>If a group needs all remaining entries to reach m, they go to it.</li><li>Worked: rectangles a…f with m = 2 give seeds a and d (waste 57) and groups {a, e, b} and {d, f, c}, two compact clusters.</li></ul><p><b>Variants:</b></p><ul><li><b>R*-trees</b> also minimise overlap and margin and use forced reinsertion.</li><li><b>R+-trees</b> avoid overlap by clipping.</li><li>The <b>linear split</b> is faster but gives worse groupings.</li></ul>',
      why: 'Maps, games, CAD and databases ask “what is near here?” or “what lies in this box?”; one-dimensional indexes cannot answer such questions efficiently.',
      problem: 'Index multidimensional points and rectangles for range, nearest-neighbour and overlap queries, statically or with updates.',
      where: 'PostGIS/Oracle Spatial (R-trees), game collision (quadtrees/octrees), nearest-neighbour search in ML (k-d trees), image compression, GIS tiling.',
      happens: 'Split space or group objects hierarchically → prune subtrees whose region misses the query → split overfull nodes to keep boxes tight.',
      model: '<b>Filing a city map:</b> a k-d tree cuts the map alternately north–south and east–west. A quadtree folds it into quarters again and again. An R-tree puts neighbourhoods into labelled envelopes whose outlines just fit their contents.',
      outcomes: ['Build a k-d tree with alternating medians.', 'Run a range query with pruning.', 'Describe point and region quadtrees.', 'Explain R-tree search and ChooseLeaf.', 'Perform a quadratic split.', 'Choose a spatial index.']
    },
    B: {
      title: 'Finding cafés inside the map view',
      story: 'A map app had to show the cafés inside the visible window every time the user panned. Scanning a million points per frame stuttered. A spatial index fixed it. An R-tree over the café locations let each pan visit a few dozen bounding boxes, skipping whole districts whose envelopes missed the screen. A k-d tree served the “nearest café” button. In the small example, the box [3,7]×[2,6] over eight points returns exactly three.',
      life: [['🗺️', 'Cut the map alternately', 'k-d tree.'], ['🪟', 'Quarters of quarters', 'Quadtree.'], ['✉️', 'Envelopes per neighbourhood', 'R-tree MBRs.'], ['📍', 'Nearest café', 'NN search.'], ['🎮', 'Who can collide?', 'Quadtree / octree.']],
      tech: [['PostGIS, SQLite R*Tree', 'R-trees', ''], ['scikit-learn', 'KD-tree, ball tree', ''], ['Game engines', 'Quadtrees, octrees', ''], ['Image codecs', 'Region quadtrees', '']],
      map: [['North–south cut', 'x split', ''], ['Envelope outline', 'MBR', ''], ['Folding into quarters', 'Quadrants', ''], ['Screen window', 'Range query box', '']],
      reality: 'Guttman’s 1984 paper introduced R-trees; R*-trees (1990) are the usual production variant.'
    },
    C: {
      intro: 'Three ways to partition space.',
      math: `<div class="formula">k-d: split axis = depth mod k at the median · range query O(√n + k) in 2-D</div>
        <div class="formula">R-tree: m ≤ entries ≤ M; ChooseLeaf = least enlargement; PickSeeds max area(cover(a,b)) − area(a) − area(b)</div>
        <div class="formula">quadtree: each node → 4 quadrants; depth O(log(side / min separation))</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Choosing a spatial index', desc: 'Data and query shapes decide.',
        nodes: [['p', 20, 30, 220, 60, 'Static points', 'NN / range', 'blue'], ['q', 20, 150, 220, 60, 'Uniform grid-like data', 'images, games', 'amber'], ['r', 300, 90, 220, 60, 'Rectangles, updates, disk', 'spatial DB', 'purple'], ['kd', 620, 30, 200, 60, 'k-d tree', 'alternating medians', 'green'], ['qt', 620, 150, 200, 60, 'Quadtree', '4-way split', 'green'], ['rt', 870, 90, 200, 60, 'R-tree', 'MBR grouping', 'green']],
        edges: [['p', 'kd', ''], ['q', 'qt', ''], ['r', 'rt', '']]
      },
      legend: [['blue', 'Points'], ['amber', 'Regions'], ['purple', 'Objects'], ['green', 'Index']]
    },
    D: {
      intro: 'Build the k-d tree on eight points and watch alternating split lines carve the plane. Drag the query box (sliders for its corner and size) to see which cells are visited or pruned and which points are reported. Then step through the R-tree quadratic split of six rectangles: seeds, preferences, and the two final MBRs.',
      whatif: 'Why does an R-tree search sometimes follow more than one child, while a k-d tree point search follows only one?',
      reality: 'In high dimensions (≫ 10) k-d trees degrade to near-linear scans; approximate methods (LSH, HNSW graphs) take over.'
    },
    E: [
      ['k-d tree build', 'Alternate axes, median split.', 'Balanced partition.', 'root (6,8)', 'Points', 'Tree', 'Query.'],
      ['Range query', 'Prune sides the box misses.', 'Box search.', '[3,7]×[2,6] → 3 pts', 'Box', 'Points', 'Quadtree.'],
      ['Quadtree', 'Four-way splits.', 'Regions, images.', 'NW/NE/SW/SE', 'Points', 'Cells', 'R-tree.'],
      ['R-tree structure', 'MBRs, m..M entries.', 'Objects on disk.', 'balanced', 'Rectangles', 'Tree', 'Insert.'],
      ['Insert & split', 'Least enlargement; quadratic split.', 'Keep boxes tight.', 'seeds a, d', 'Full node', 'Two groups', 'Compare.'],
      ['Compare', 'Data and query types.', 'Choose.', 'k-d vs R', 'Needs', 'Choice', 'Apply.']
    ],
    F: [
      { term: 'k-d tree', alias: ['k-d tree', 'kd tree', 'kd-tree', 'k-d trees'], def: 'Binary tree splitting on alternating axes.', purpose: 'Range and nearest-neighbour search.', how: 'Median splits.', example: 'root (6,8).', related: 'Range query', deep: '<p>O(√n + k) 2-D range search.</p>' },
      { term: 'Quadtree', alias: ['quadtree', 'quad tree', 'quadtrees', 'octree'], def: 'Tree where each node has four quadrant children.', purpose: 'Spatial subdivision.', how: 'Split cells into four.', example: 'Image compression.', related: 'k-d tree', deep: '<p>Octrees split into eight in 3-D.</p>' },
      { term: 'R-tree', alias: ['r-tree', 'r tree', 'r-trees', 'r*-tree'], def: 'Balanced tree of minimum bounding rectangles.', purpose: 'Spatial database index.', how: 'ChooseLeaf + split.', example: 'PostGIS.', related: 'MBR', deep: '<p>Siblings may overlap.</p>' },
      { term: 'MBR', alias: ['mbr', 'minimum bounding rectangle', 'bounding box'], def: 'Smallest axis-aligned rectangle enclosing a set.', purpose: 'Cheap overlap tests.', how: 'Min/max of coordinates.', example: '[1,1,6,5].', related: 'R-tree', deep: '<p>Approximates arbitrary shapes.</p>' },
      { term: 'Quadratic split', alias: ['quadratic split', 'pickseeds', 'picknext'], def: 'Guttman’s O(M²) R-tree node split.', purpose: 'Good groupings.', how: 'Max-waste seeds, then greatest preference.', example: 'seeds a, d.', related: 'R-tree', deep: '<p>Linear split is O(M), worse quality.</p>' },
      { term: 'Least enlargement', alias: ['least enlargement', 'chooseleaf', 'choose leaf'], def: 'Insert into the child whose MBR grows least.', purpose: 'Keep MBRs small.', how: 'Area difference; ties by area.', example: 'e → group 1.', related: 'R-tree', deep: '<p>R* also weighs overlap.</p>' },
      { term: 'Range query', alias: ['range query', 'orthogonal range query', 'window query'], def: 'Report points inside an axis-aligned box.', purpose: 'Spatial search.', how: 'Prune non-overlapping regions.', example: '[3,7]×[2,6].', related: 'k-d tree', deep: '<p>Output-sensitive.</p>' }
    ],
    G: function () {
      const D = VCS.ads, t = D.kd(D.KDP), vis = [], res = D.kdRange(t, [3, 7, 2, 6], vis), brute = D.KDP.filter(([x, y]) => x >= 3 && x <= 7 && y >= 2 && y <= 6);
      const sp = D.quadSplit(D.RECTS, 2), quad = p => (p[0] >= 5 ? 'E' : 'W') + (p[1] >= 5 ? 'N' : 'S');
      const qc = {}; D.KDP.forEach(p => { const q = quad(p); qc[q] = (qc[q] || 0) + 1; });
      return {
        intro: `k-d tree on ${D.KDP.map(p => `(${p})`).join(' ')}; R-tree split of a…f with m = 2.`,
        steps: [
          ['k-d build', `<div class="calc">root (${t.p}) splits x · left (${t.l.p}) and right (${t.r.p}) split y · next level splits x again</div>`],
          ['Range [3,7]×[2,6]', `<div class="calc">visit ${vis.length} nodes · report ${res.map(p => `(${p})`).join(', ')} · brute force ${brute.map(p => `(${p})`).join(', ')}</div>`],
          ['Quadtree (centre (5,5))', `<div class="calc">${Object.keys(qc).sort().map(k => `${k}: ${qc[k]}`).join(' · ')}</div>`],
          ['R-tree seeds', `<div class="calc">${sp.log[0]}</div>`],
          ['Distribute', `<div class="calc">${sp.log.slice(1).join('<br>')}<br>groups {${sp.groups[0].join(', ')}} MBR [${sp.bb[0]}], {${sp.groups[1].join(', ')}} MBR [${sp.bb[1]}]</div>`]
        ],
        result: '<p>The k-d query reports exactly the brute-force answer, and the quadratic split separates the left and right clusters cleanly.</p>',
        interpret: 'Pruning by region is what makes spatial indexes fast; tight MBRs make R-tree pruning effective.',
        tryit: ['Waste of pair a[1,1,3,3], d[12,3,15,6]?', '<div class="calc">area [1,1,15,6] = 70 − 4 − 9 = <span class="hl">57</span></div>'],
        verify: { root: t.p, left: t.l.p, right: t.r.p, res: res.map(p => p.join(',')).sort(), brute: brute.map(p => p.join(',')).sort(), seeds: sp.seeds, waste: sp.waste, groups: sp.groups, bb: sp.bb, quad: qc }
      };
    },
    H: {
      tables: [
        { title: 'Spatial indexes', head: ['Index', 'Data', 'Updates', 'Typical use'], rows: [['k-d tree', 'Points', 'Poor (rebuild)', 'NN search in memory'], ['Quadtree', 'Points/regions', 'Good', 'Games, images'], ['R-tree', 'Rectangles', 'Good, disk-based', 'Spatial databases'], ['Grid', 'Uniform points', 'Good', 'Simple bucketing']] },
        { title: 'Quadratic split of a…f (m = 2)', head: ['Step', 'Decision', 'Enlargements'], rows: [['Seeds', 'a and d', 'waste 57'], ['f', 'group 2', '56 vs 15'], ['e', 'group 1', '6 vs 42'], ['b', 'group 1', '10 vs 41'], ['c', 'group 2', '28 vs 12']] },
        { title: 'R-tree split algorithms', head: ['Split', 'Cost', 'Quality'], rows: [['Exhaustive', 'O(2^M)', 'Best'], ['Quadratic', 'O(M²)', 'Good'], ['Linear', 'O(M)', 'Fair'], ['R* (sort-based)', 'O(M log M)', 'Very good']] }
      ],
      choose: { options: ['k-d tree', 'Quadtree', 'R-tree'], questions: [['Nearest-neighbour search over a static point set in memory', [3, 1, 1], [1, 0, 0], 'k-d tree.'], ['Collision detection in a 2-D game world', [1, 3, 1], [0, 1, 0], 'Quadtree.'], ['Disk-based index of building footprints with updates', [0, 1, 3], [0, 0, 1], 'R-tree.']] }
    },
    I: {
      adv: [['Prune whole regions', 'Sub-linear queries.'], ['k-d: simple, linear space', 'O(n).'], ['R-tree: disk-friendly, dynamic', 'B-tree-like.'], ['Quadtree: adaptive resolution', 'Images.']],
      dis: [['k-d trees degrade in high-d', 'Curse of dimensionality.'], ['R-tree overlap', 'Multiple paths.'], ['Quadtrees can get deep', 'Close points.']],
      lim: [['Worst-case bounds weak', 'R-trees.'], ['Rebalancing k-d trees', 'Rebuild.'], ['Skewed data', 'Unbalanced quadtrees.']],
      apps: [['Spatial databases', ''], ['Maps', ''], ['Games', ''], ['ML nearest neighbours', '']]
    },
    J: {
      defs: [['k-d tree', `Binary tree with ${kw('alternating split axes')}.`], ['R-tree', `Balanced tree of ${kw('minimum bounding rectangles')}.`], ['Quadratic split', `Seeds by ${kw('maximum waste')}, then least enlargement.`]],
      two: [['k-d split axis at depth d?', '<p>d mod k.</p>'], ['Why may an R-tree search follow several children?', '<p>Sibling MBRs overlap.</p>'], ['PickSeeds criterion?', '<p>max area(cover) − area(a) − area(b).</p>']],
      five: [['Build a k-d tree for given points and answer a range query.', '<p>Medians + pruning.</p>'], ['Perform an R-tree quadratic split on given rectangles.', '<p>Seeds, distribution.</p>']],
      ten: [['Explain k-d trees, quadtrees and R-trees with construction, queries, splits and applications.', '<p>Full answer.</p>']],
      numerical: [['k-d root for the eight points?', '<div class="calc"><span class="hl">(6,8)</span></div>'], ['Points in [3,7]×[2,6]?', '<div class="calc"><span class="hl">3</span></div>'], ['Seed waste for a, d?', '<div class="calc"><span class="hl">57</span></div>']],
      marks: '<ul class="mb-0"><li>Build: 4.</li><li>Query/split: 4.</li><li>Complexity: 2.</li></ul>',
      keywords: ['k-d tree', 'median split', 'alternating axes', 'range query', 'nearest neighbour', 'quadtree', 'octree', 'quadrants', 'R-tree', 'MBR', 'ChooseLeaf', 'least enlargement', 'quadratic split', 'PickSeeds', 'R*-tree']
    },
    K: [
      { t: 'num', q: 'For points (2,3) (5,4) (9,6) (4,7) (8,1) (7,2) (6,8) (3,5), how many lie in [3,7]×[2,6]?', a: 3, tol: 0, why: '(3,5), (5,4), (7,2).' },
      { t: 'num', q: 'Waste of rectangles [1,1,3,3] and [12,3,15,6] in PickSeeds?', a: 57, tol: 0, why: '70 − 4 − 9.' },
      { t: 'num', q: 'In a 3-d tree, which axis index (0, 1, 2) is split at depth 4?', a: 1, tol: 0, why: '4 mod 3.' },
      { t: 'mcq', q: 'R-tree ChooseLeaf picks the child…', o: ['whose MBR needs least enlargement', 'with the most entries', 'with the largest MBR', 'at random'], a: 0, why: 'Keep MBRs tight.', no: [null, 'No.', 'Opposite.', 'No.'] },
      { t: 'tf', q: 'True or false: sibling MBRs in an R-tree may overlap.', a: true, why: 'So searches may follow several paths.' },
      { t: 'tf', q: 'True or false: k-d trees remain efficient in very high dimensions.', a: false, why: 'Curse of dimensionality.' },
      { t: 'fill', q: 'Each node of a region quadtree has ____ children.', a: ['four', '4'], why: 'Quadrants.' },
      { t: 'match', q: 'Match the structure to its split.', o: [['k-d tree', 'alternating axis at the median'], ['Quadtree', 'four equal quadrants'], ['R-tree', 'quadratic split of MBRs'], ['Octree', 'eight octants']], why: 'Splits.' },
      { t: 'scn', q: 'A spatial database stores millions of polygons on disk with frequent inserts. Index?', o: ['R-tree (R*)', 'k-d tree', 'Hash table', 'Sorted array'], a: 0, why: 'Disk, rectangles, dynamic.', no: [null, 'Static, points.', 'No ranges.', 'No 2-D.'] },
      { t: 'order', q: 'Order R-tree insertion.', o: ['ChooseLeaf by least enlargement', 'Add the entry to the leaf', 'Split if the node overflows', 'Adjust MBRs up the tree'], why: 'Guttman.' }
    ],
    L: { scenario: 'Explain k-d trees, quadtrees and R-trees.', model: '<p>“A <b>k-d tree</b> splits on alternating axes at medians: for the eight points the root is (6,8) on x, children (3,5) and (7,2) on y; a range query [3,7]×[2,6] prunes sides the box misses and returns (3,5), (5,4), (7,2) in O(√n + k). A <b>quadtree</b> splits each cell into four quadrants, adapting to density; octrees do 3-D. An <b>R-tree</b> is a balanced tree of <b>MBRs</b> with m..M entries per node; search follows every overlapping child; insert chooses the child of <b>least enlargement</b> and splits overflowing nodes. Guttman’s <b>quadratic split</b> seeds with the pair of maximum waste (a, d: 57) and assigns the rest by preference, giving {a, e, b} and {d, f, c}. Uses: maps, games, spatial DBs, nearest-neighbour search.”</p>', checklist: ['k-d build', 'Range query', 'Quadtree', 'R-tree structure', 'ChooseLeaf', 'Quadratic split', 'Complexity', 'Applications'] },
    M: {
      myths: [['R-tree nodes never overlap.', 'They may (R+ avoids it).', ''], ['k-d trees work in any dimension.', 'Degrade when high.', ''], ['Quadtrees are always balanced.', 'Depth depends on spacing.', ''], ['Range search is O(log n).', 'O(√n + k) for k-d.', ''], ['The split seeds are the two largest rectangles.', 'Max wasted area.', '']],
      sheet: { def: 'Trees that partition space or group objects.', flow: 'partition/group → prune by region → split overfull nodes', points: ['k-d: depth mod k.', 'Median → balanced.', 'Quadtree: 4 children.', 'R-tree: MBRs, m..M.', 'Least enlargement.', 'Quadratic split.'], keywords: ['k-d tree', 'quadtree', 'R-tree', 'MBR'], formula: 'waste = area(cover) − area(a) − area(b)' }
    }
  });
})();
