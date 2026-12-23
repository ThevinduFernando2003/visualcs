/* VisualCS content — idioms for networks, trees and geographic data: node-link diagrams with force-directed placement (springs and repulsion, crossings and energy), adjacency matrices and reordering, node-link vs matrix trade-offs, trees by connection, containment (squarified vs slice-and-dice treemaps) and implicit position, and thematic maps — choropleths with normalisation and classing, symbol maps, cartograms (sections A–M). Simulation: js/viz/network-spatial-vis.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* A small social network: two friend groups joined by one bridge (D–G). */
  const NODES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const EDGES = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [3, 4], [0, 4], [3, 6], [5, 6], [5, 7], [6, 7], [6, 8], [7, 9], [8, 9], [5, 9]];
  const neighbours = v => EDGES.filter(e => e.includes(v)).map(e => (e[0] === v ? e[1] : e[0])).sort((a, b) => a - b);
  /** Force-directed placement (Fruchterman–Reingold): repulsion k²/d between all pairs, attraction d²/k along edges, cooling step limit. */
  function force(iters = 120, seed = 5, W = 1, H = 1) {
    const r = VCS.rng(seed), n = NODES.length, k = Math.sqrt(W * H / n) * 0.75, P = NODES.map(() => [r.range(0, W), r.range(0, H)]), trace = [P.map(p => p.slice())];
    let t = W / 8;
    for (let it = 0; it < iters; it++) {
      const D = P.map(() => [0, 0]);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) { const dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], d = Math.max(Math.hypot(dx, dy), 1e-4), f = k * k / d; D[i][0] += dx / d * f; D[i][1] += dy / d * f; }
      EDGES.forEach(([a, b]) => { const dx = P[a][0] - P[b][0], dy = P[a][1] - P[b][1], d = Math.max(Math.hypot(dx, dy), 1e-4), f = d * d / k; D[a][0] -= dx / d * f; D[a][1] -= dy / d * f; D[b][0] += dx / d * f; D[b][1] += dy / d * f; });
      P.forEach((p, i) => { const m = Math.hypot(D[i][0], D[i][1]) || 1, s = Math.min(m, t); p[0] = Math.min(W, Math.max(0, p[0] + D[i][0] / m * s)); p[1] = Math.min(H, Math.max(0, p[1] + D[i][1] / m * s)); });
      t = Math.max(t * 0.96, 0.002); trace.push(P.map(p => p.slice()));
    }
    return { P, trace, k };
  }
  /** Edge crossings in a layout (shared endpoints do not count). */
  function crossings(P) {
    const ccw = (a, b, c) => (c[1] - a[1]) * (b[0] - a[0]) - (b[1] - a[1]) * (c[0] - a[0]); let c = 0;
    for (let i = 0; i < EDGES.length; i++) for (let j = i + 1; j < EDGES.length; j++) { const [a, b] = EDGES[i], [u, v] = EDGES[j]; if (a === u || a === v || b === u || b === v) continue; const p = P[a], q = P[b], s = P[u], w = P[v]; if (ccw(p, q, s) * ccw(p, q, w) < 0 && ccw(s, w, p) * ccw(s, w, q) < 0) c++; }
    return c;
  }
  /** Coefficient of variation of edge lengths (uniformity: lower is better). */
  function edgeCV(P) { const L = EDGES.map(([a, b]) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1])), m = L.reduce((s, x) => s + x, 0) / L.length; return Math.sqrt(L.reduce((s, x) => s + (x - m) ** 2, 0) / L.length) / m; }
  /** Adjacency matrix in a given node order. */
  const adjacency = ord => ord.map(i => ord.map(j => (EDGES.some(([a, b]) => (a === i && b === j) || (a === j && b === i)) ? 1 : 0)));
  const SCRAMBLED = [7, 2, 9, 0, 5, 3, 8, 1, 6, 4];
  /** Reorder by breadth-first search from node 0 — neighbours end up adjacent, clusters become blocks. */
  function bfsOrder(start = 0) { const seen = [start], q = [start]; while (q.length) { const v = q.shift(); neighbours(v).forEach(u => { if (!seen.includes(u)) { seen.push(u); q.push(u); } }); } return seen; }
  /** Bandwidth-style score: sum of |position(i) − position(j)| over edges (lower = more diagonal). */
  const spread = ord => EDGES.reduce((s, [a, b]) => s + Math.abs(ord.indexOf(a) - ord.indexOf(b)), 0);
  /* A file-system tree for treemaps (sizes in MB). */
  const FILES = [['video.mp4', 48], ['photos', 24], ['music', 12], ['docs', 6], ['code', 6], ['notes', 3], ['config', 1]];
  /** Slice-and-dice: alternate slicing direction; at one level all slices are strips. */
  function sliceDice(items, x, y, w, h) { const s = items.reduce((a, b) => a + b[1], 0); let o = 0; return items.map(([n, v]) => { const f = v / s, r = w >= h ? { n, v, x: x + o * w, y, w: f * w, h } : { n, v, x, y: y + o * h, w, h: f * h }; o += f; return r; }); }
  /** Squarified treemap (Bruls, Huizing & van Wijk): add items to a row while the worst aspect ratio improves. */
  function squarify(items, x, y, w, h) {
    const total = items.reduce((a, b) => a + b[1], 0), scale = w * h / total, out = [], rest = items.map(([n, v]) => [n, v, v * scale]).sort((a, b) => b[2] - a[2]);
    const worst = (row, side) => { const s = row.reduce((a, b) => a + b[2], 0); return Math.max(...row.map(r => Math.max(side * side * r[2] / (s * s), s * s / (side * side * r[2])))); };
    let row = [];
    while (rest.length) { const side = Math.min(w, h), c = rest[0]; if (!row.length || worst(row.concat([c]), side) <= worst(row, side)) { row.push(rest.shift()); continue; } layRow(); row = []; }
    if (row.length) layRow();
    function layRow() { const s = row.reduce((a, b) => a + b[2], 0); if (w >= h) { const cw = s / h; let yy = y; row.forEach(r => { const rh = r[2] / cw; out.push({ n: r[0], v: r[1], x, y: yy, w: cw, h: rh }); yy += rh; }); x += cw; w -= cw; } else { const rh = s / w; let xx = x; row.forEach(r => { const cw = r[2] / rh; out.push({ n: r[0], v: r[1], x: xx, y, w: cw, h: rh }); xx += cw; }); y += rh; h -= rh; } }
    return out;
  }
  const aspect = r => Math.max(r.w / r.h, r.h / r.w);
  /* Thematic map: a 3 × 3 grid cartogram of provinces with population (thousands) and cases. */
  const PROV = [['NW', 2400, 960], ['N', 1100, 352], ['NE', 600, 270], ['W', 5800, 1740], ['C', 2600, 1300], ['E', 1700, 425], ['SW', 1300, 650], ['S', 2500, 500], ['SE', 900, 450]];
  const rate = p => p[2] / p[1]; /* population is in thousands, so cases ÷ population = cases per 1 000 people */
  /** Classify values into k classes: equal interval or quantile. */
  function classify(vals, k, method) {
    if (method === 'equal') { const lo = Math.min(...vals), hi = Math.max(...vals), w = (hi - lo) / k; return vals.map(v => Math.min(k - 1, Math.floor((v - lo) / w + 1e-9))); }
    const s = vals.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]), out = new Array(vals.length); s.forEach(([, i], r) => { out[i] = Math.floor(r * k / vals.length); }); return out;
  }
  VCS.netvis = { NODES, EDGES, neighbours, force, crossings, edgeCV, adjacency, SCRAMBLED, bfsOrder, spread, FILES, sliceDice, squarify, aspect, PROV, rate, classify };

  VCS.defineTopic('network-spatial-vis', {
    tagline: 'Networks have no given positions, so a layout must invent them: <b>force-directed</b> springs and magnets, or an <b>adjacency matrix</b> that never crosses an edge. Trees add <b>treemaps</b> — squarified to keep rectangles readable. Maps have positions already, so <b>choropleths</b> must normalise by population and choose their classes with care.',
    A: {
      what: 'A network (graph) models relationships: nodes and links, both of which can carry attributes; a tree is a network with no cycles and one parent per node. Network tasks are topology-based (find paths, neighbours, centrality, clusters or communities), attribute-based (distributions), or both (“friends of friends who own a cat”). Node-link diagrams draw nodes as point marks and links as connection (line) marks — intuitive and good for path tracing. Layout criteria: minimise edge crossings, node overlap, drawing area, edge bends and the distance between neighbours; maximise angular resolution; emphasise symmetry — most are NP-hard and conflict, so layouts are framed as optimisation. Force-directed placement is the classic energy model: links are springs that pull neighbours together (attraction ∝ d²/k in Fruchterman–Reingold), all nodes are magnets that push apart (repulsion ∝ k²/d), and an iterative loop moves every node along its net force with a cooling step limit until equilibrium. Advantages: reasonable layouts for small sparse graphs, visible clusters, fairly uniform edge lengths. Disadvantages: nondeterministic (depends on random start), O(n²) per iteration so naive versions struggle beyond about 1 000 nodes, spatial position carries no direct meaning, and long edges are more salient than short ones. Multilevel methods (SFDP) coarsen the graph to scale to 1K–10K nodes, but dense graphs still become a “hairball”; hierarchical edge bundling routes edges through a cluster hierarchy to reduce clutter; circular layouts and arc diagrams fix nodes on a circle or line, where node order is crucial. Adjacency matrices derive a table from the network: rows and columns are nodes (two categorical keys), each cell shows presence or weight of a link — the same encoding as a heatmap. No edge crossings, predictable layout, scale to about 1 K nodes and 1 M edges, good for neighbourhood tasks (“who are B’s neighbours?” — read one row) but poor for path tracing. Node order is crucial: reordering (by BFS, clustering or spectral methods) turns communities into blocks on the diagonal. Experiments (Ghoniem et al.) find node-link best for small networks and matrices best for large or dense ones, unless the task is path following. NodeTrix combines both. Trees: node-link layouts (Reingold–Tilford tidy trees, rectilinear or radial — distance from centre encodes depth); containment marks (treemaps: nested rectangles whose area encodes a leaf attribute — scales to a million leaves, but inner nodes and topology are hard to see); implicit position (icicle plots and sunbursts: parent–child shown by adjacency, both inner nodes and leaves visible). The slice-and-dice treemap alternates horizontal and vertical slicing and yields thin slivers; the squarified algorithm (Bruls, Huizing and van Wijk) lays items in rows while the worst aspect ratio improves, giving near-square rectangles that are easier to compare and label; cushion treemaps add shading to show nesting. Spatial data: when the given spatial position is important, use it. Geographic maps already use position, shape and area for geography, so those channels are “taken”. Thematic maps combine a base map with a table: the region is a categorical key used to look up values. A choropleth colours each region by one quantitative value with a sequential segmented colour map. Pitfalls: raw counts mostly show where people live (xkcd’s “population map”), so normalise (cases per 1 000 people); large regions dominate visually regardless of importance; classing changes the story — equal-interval classes divide the range evenly (outliers can leave most regions in one class), quantile classes put equal numbers of regions in each class (can split near-identical values); show one variable at a time. Alternatives: symbol maps (a sized symbol per region, area ∝ value), cartograms (distort region area to encode the value; grid cartograms give every region an equal cell), and dot-density maps.',
      why: 'Networks and maps are where naive visualisation fails most visibly: hairballs that show nothing and choropleths that just show population. Knowing the alternatives — matrices, reordering, squarified treemaps, normalisation and classing — and the tasks each supports is what the exam and real work ask for.',
      problem: 'Visualise relational and geographic data so that the intended topology or spatial tasks can be performed.',
      where: 'Social networks, software dependencies, biological pathways, disk-usage treemaps, epidemiology and election maps.',
      happens: 'Identify the task (paths, neighbours, clusters, leaf sizes, spatial pattern) → choose node-link, matrix, treemap or map → lay it out (force simulation, reordering, squarified rows, given geography) → normalise and class attribute values → check clutter and scalability.',
      model: '<b>Seating guests at a wedding:</b> friends want to sit together (springs), strangers need elbow room (repulsion), and you shuffle seats until everyone is content — a force-directed layout. Alternatively, a guest list as a grid with a tick where two guests know each other is the adjacency matrix: nothing overlaps, but tracing a chain of acquaintances is tedious.',
      outcomes: ['Describe network tasks and node-link layout criteria.', 'Explain force-directed placement with its strengths and weaknesses.', 'Read and reorder adjacency matrices; compare them with node-link diagrams.', 'Compare tree idioms and explain why squarified treemaps beat slice-and-dice.', 'Design a choropleth with normalisation and appropriate classing; name alternatives.']
    },
    B: {
      title: 'A network, a disk and a map',
      story: 'Ten friends form two groups joined by one bridge (D–G). Placed at random, their 15 friendships cross each other repeatedly; after a force-directed simulation the two groups separate into two clusters joined by the long D–G edge, and the crossings drop to zero. The same network as an adjacency matrix in a scrambled order looks like noise; reordering by breadth-first search from A puts each group in a block near the diagonal. A disk holds seven items from a 48 MB video to a 1 MB config file. A slice-and-dice treemap gives the config file a sliver 60 times taller than it is wide; the squarified layout keeps every rectangle within a ratio of about 3. A health ministry maps cases by province: raw counts make the populous West look worst (1 740 cases), but per 1 000 people West has 0.30 while Centre has 0.50 and the small NE 0.45 — normalising changes the story. Equal-interval and quantile classing even put some provinces in different colour classes.',
      life: [['💒', 'Wedding seating', 'Force-directed.'], ['📋', 'Who-knows-whom grid', 'Adjacency matrix.'], ['🗂️', 'Disk usage', 'Treemap.'], ['🗺️', 'Election map', 'Choropleth.'], ['🧶', 'A tangled hairball', 'Dense networks.']],
      tech: [['Force-directed', 'Springs + repulsion', ''], ['Adjacency matrix', 'Node × node table', ''], ['Treemap', 'Containment, area', ''], ['Choropleth', 'Region colour', ''], ['Normalisation', 'Per-capita rates', '']],
      map: [['Friends sit near', 'Attraction', ''], ['Elbow room', 'Repulsion', ''], ['Grid of ticks', 'Matrix cells', ''], ['Per-capita', 'Normalised value', '']],
      reality: 'Tools such as Gephi and d3-force run force-directed layouts interactively; WinDirStat and SequoiaView use (cushion) treemaps for disk usage.'
    },
    C: {
      intro: 'Forces balance; areas encode values; maps normalise.',
      math: `<div class="formula">f<sub>repel</sub> = k²/d, &nbsp;f<sub>attract</sub> = d²/k, &nbsp;k = C·√(area / n) &nbsp;&nbsp; squarify: add to row while worst aspect max(w/h, h/w) improves</div>
        <div class="formula" style="font-size:1rem">rate = cases / population &nbsp;&nbsp; equal interval width = (max − min)/k &nbsp;&nbsp; quantile: rank · k / n</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Choosing an idiom for relational and spatial data', desc: 'Networks go to node-link diagrams or adjacency matrices depending on size and task; trees can also use containment or implicit position; geographic data keeps its given positions in thematic maps.',
        nodes: [['n', 10, 20, 160, 56, 'Network', 'nodes + links', 'blue'], ['t', 10, 120, 160, 56, 'Tree', 'hierarchy', 'green'], ['nl', 260, 0, 200, 50, 'Node-link', 'force-directed', 'blue'], ['am', 260, 60, 200, 50, 'Adjacency matrix', 'reordered', 'purple'], ['tm', 260, 130, 200, 56, 'Treemap / sunburst', 'containment, position', 'green'], ['task', 540, 60, 230, 60, 'Task', 'paths? neighbours? sizes?', 'amber'], ['map', 840, 60, 250, 60, 'Thematic map', 'choropleth, symbol, cartogram', 'red']],
        edges: [['n', 'nl', ''], ['n', 'am', ''], ['t', 'tm', ''], ['nl', 'task', ''], ['am', 'task', ''], ['tm', 'task', ''], ['task', 'map', 'spatial']]
      },
      legend: [['blue', 'Node-link'], ['purple', 'Matrix'], ['green', 'Trees'], ['red', 'Maps']]
    },
    D: {
      intro: 'Run a force-directed layout and watch crossings fall; reorder an adjacency matrix; compare slice-and-dice and squarified treemaps; normalise and class a choropleth.',
      whatif: 'Change the random seed: the final layout differs (force-directed is nondeterministic). Change classing from equal interval to quantile: provinces change colour class.',
      reality: 'Fruchterman–Reingold forces with a cooling schedule; crossings are counted exactly.'
    },
    E: [
      ['Network tasks', 'Topology and attributes.', 'Know what to support.', 'Paths, neighbours, clusters', 'Graph', 'Tasks', 'Layout.'],
      ['Force-directed', 'Springs and magnets.', 'Readable small graphs.', 'Cooling', 'Random start', 'Layout', 'Matrix.'],
      ['Adjacency matrix', 'Graph as a table.', 'Dense graphs, neighbours.', 'Reordering', 'Edges', 'Matrix', 'Trees.'],
      ['Trees', 'Connection, containment, position.', 'Hierarchies.', 'Squarified treemap', 'Tree + sizes', 'Rectangles', 'Maps.'],
      ['Thematic maps', 'Choropleth, symbols, cartograms.', 'Spatial patterns.', 'Normalise', 'Regions + values', 'Map', 'Classing.'],
      ['Classing', 'Equal interval, quantile.', 'Colour classes.', 'Class breaks', 'Values', 'Classes', 'Done.']
    ],
    F: [
      { term: 'Node-link diagram', alias: ['node-link', 'node link', 'network', 'graph', 'layout criteria', 'edge crossings', 'hairball'], def: 'Nodes as points, links as connection marks.', purpose: 'Topology, path tracing.', how: 'Optimise crossings, overlap, area, symmetry.', example: 'Friendship network.', related: 'Force-directed', deep: '<p>Most layout criteria are NP-hard and conflict.</p>' },
      { term: 'Force-directed placement', alias: ['force-directed', 'force directed', 'spring embedder', 'fruchterman', 'reingold', 'repulsion', 'attraction', 'sfdp', 'multilevel'], def: 'Links pull like springs, nodes repel like magnets; iterate to equilibrium.', purpose: 'Automatic node-link layout.', how: 'Repulsion k²/d, attraction d²/k, cooling.', example: 'Two clusters separate.', related: 'Energy models', deep: '<p>Nondeterministic, O(n²) per iteration; multilevel variants scale further.</p>' },
      { term: 'Adjacency matrix', alias: ['adjacency matrix', 'matrix view', 'reordering', 'nodetrix'], def: 'Node × node table; a cell shows a link.', purpose: 'Dense graphs, neighbourhood tasks.', how: 'Reorder rows/columns to reveal blocks.', example: 'BFS order → two diagonal blocks.', related: 'Heatmap', deep: '<p>No crossings; poor for path tracing.</p>' },
      { term: 'Treemap', alias: ['treemap', 'squarified', 'slice and dice', 'slice-and-dice', 'cushion treemap', 'containment'], def: 'Nested rectangles whose area encodes a leaf value.', purpose: 'Leaf sizes in large hierarchies.', how: 'Squarified rows keep aspect ratios near 1.', example: 'Disk usage.', related: 'Sunburst, icicle', deep: '<p>Slice-and-dice produces thin slivers; squarified loses order stability.</p>' },
      { term: 'Tree layouts', alias: ['tidy tree', 'reingold-tilford', 'radial tree', 'sunburst', 'icicle', 'implicit position'], def: 'Connection (node-link), containment (treemap) or position (icicle, sunburst).', purpose: 'Show hierarchy.', how: 'Radial: depth = distance from centre.', example: 'File system as a sunburst.', related: 'Treemap', deep: '<p>Implicit layouts show both inner nodes and leaves.</p>' },
      { term: 'Choropleth map', alias: ['choropleth', 'thematic map', 'normalise', 'normalize', 'per capita', 'population map'], def: 'Regions coloured by one quantitative value.', purpose: 'Spatial patterns of an attribute.', how: 'Normalise counts; sequential segmented colour map.', example: 'Cases per 1 000 people.', related: 'Classing', deep: '<p>Large regions dominate visually regardless of value.</p>' },
      { term: 'Classing and alternatives', alias: ['equal interval', 'quantile', 'classing', 'class breaks', 'symbol map', 'cartogram', 'grid cartogram', 'dot density'], def: 'Ways to bin values and alternatives to choropleths.', purpose: 'Honest maps.', how: 'Equal interval vs quantile; symbol maps, cartograms.', example: 'A 3 × 3 grid cartogram.', related: 'Choropleth', deep: '<p>Classing can change which regions look alike.</p>' }
    ],
    G: function () {
      const N = VCS.netvis, f = N.force(), c0 = N.crossings(f.trace[0]), c1 = N.crossings(f.P), sd = N.sliceDice(N.FILES, 0, 0, 1, 0.6), sq = N.squarify(N.FILES, 0, 0, 1, 0.6), rates = N.PROV.map(N.rate);
      return {
        intro: 'The friendship network, a disk and a province map.',
        steps: [
          ['Force-directed', `<div class="calc">random start: ${c0} crossings, edge-length CV ${N.edgeCV(f.trace[0]).toFixed(2)}\nafter 120 iterations: <span class="hl">${c1}</span> crossings, CV ${N.edgeCV(f.P).toFixed(2)}</div>`],
          ['Matrix reordering', `<div class="calc">scrambled order spread ${N.spread(N.SCRAMBLED)} · BFS order ${N.bfsOrder().map(i => N.NODES[i]).join('')} spread <span class="hl">${N.spread(N.bfsOrder())}</span>\nB’s neighbours (row B): ${N.neighbours(1).map(i => N.NODES[i]).join(', ')}</div>`],
          ['Treemaps', `<div class="calc">slice-and-dice worst aspect ${Math.max(...sd.map(N.aspect)).toFixed(1)} · squarified worst aspect <span class="hl">${Math.max(...sq.map(N.aspect)).toFixed(2)}</span></div>`],
          ['Normalise', `<div class="calc">${N.PROV.map((p, i) => `${p[0]} ${p[2]} → ${rates[i].toFixed(2)}`).join(', ')}  (cases per 1 000 people)</div>`],
          ['Classing (3 classes)', `<div class="calc">equal interval: ${N.classify(rates, 3, 'equal').join(' ')}\nquantile:       ${N.classify(rates, 3, 'quantile').join(' ')}</div>`]
        ],
        result: '<p>Two clusters on the node-link view, two blocks in the matrix, near-square rectangles for the disk, and a map of rates rather than counts.</p>',
        interpret: 'Each idiom needs a derived step — forces, ordering, squarifying, normalising — before it shows what matters.',
        tryit: ['Who are G’s neighbours?', `<div class="calc">${N.neighbours(6).map(i => N.NODES[i]).join(', ')}</div>`],
        verify: { c0, c1, spreadS: N.spread(N.SCRAMBLED), spreadB: N.spread(N.bfsOrder()), sd: Math.max(...sd.map(N.aspect)), sq: Math.max(...sq.map(N.aspect)), areas: sq.map(r => r.w * r.h), rates, eq: N.classify(rates, 3, 'equal'), qu: N.classify(rates, 3, 'quantile') }
      };
    },
    H: {
      tables: [
        { title: 'Node-link vs adjacency matrix', head: ['', 'Node-link', 'Matrix'], rows: [['Best for', 'Small, sparse graphs', 'Large, dense graphs'], ['Path tracing', 'Good', 'Poor'], ['Neighbours', 'OK', 'Good (read a row)'], ['Edge crossings', 'Yes', 'None'], ['Training', 'Intuitive', 'Needs some'], ['Scalability', '~1K nodes', '~1K nodes, 1M edges']] },
        { title: 'Classing methods', head: ['Method', 'Rule', 'Risk'], rows: [['Equal interval', 'Equal-width ranges', 'Outliers leave most regions in one class'], ['Quantile', 'Equal counts per class', 'Near-identical values split'], ['Natural breaks', 'Gaps in the data', 'Harder to compare maps']] }
      ],
      choose: { options: ['Node-link (force)', 'Adjacency matrix', 'Treemap'], questions: [['Trace a path through a small network', [3, 0, 0], [1, 0, 0], 'Node-link.'], ['Dense network of 800 nodes, find communities', [0, 3, 0], [0, 1, 0], 'Reordered matrix.'], ['Which folders use the most disk?', [0, 0, 3], [0, 0, 1], 'Treemap.']] }
    },
    I: {
      adv: [['Force-directed', 'Clusters emerge automatically.'], ['Matrix', 'No crossings, scalable.'], ['Treemap', 'Space-filling, a million leaves.'], ['Choropleth', 'Familiar.']],
      dis: [['Force-directed', 'Nondeterministic, slow, hairballs.'], ['Matrix', 'Paths hard; needs ordering.'], ['Treemap', 'Topology hidden.']],
      lim: [['Choropleth', 'Big regions dominate.'], ['Raw counts', 'Show population.'], ['Classing', 'Changes the story.']],
      apps: [['Social network analysis', ''], ['Software dependency graphs', ''], ['Disk usage', ''], ['Epidemiology maps', '']]
    },
    J: {
      defs: [['Force-directed placement', `A layout where ${kw('links act as springs and nodes repel')}, iterated until equilibrium.`], ['Adjacency matrix', `A ${kw('node × node table')} whose cells show the presence or weight of links.`], ['Choropleth', `A map whose ${kw('regions are coloured by a quantitative value')}.`]],
      two: [['Why normalise a choropleth?', `<p>Raw counts ${kw('mirror population')}.</p>`], ['Why squarify a treemap?', `<p>${kw('Aspect ratios near 1')} are easier to compare and label.</p>`], ['Weakness of matrices?', `<p>${kw('Path tracing')}.</p>`]],
      five: [['Explain the force-directed algorithm and its pros and cons.', '<p>Random start; repulsion between all pairs, spring attraction on edges; move with cooling. Pros: clusters, uniform edges. Cons: nondeterministic, O(n²), hairballs.</p>'], ['Compare node-link and matrix views.', '<p>Node-link: intuitive, paths, small graphs. Matrix: no crossings, dense graphs, neighbourhoods; needs reordering.</p>']],
      ten: [['Design visualisations for a national disease dataset with a contact network and province-level counts.', '<p>Force-directed or matrix for contacts by task and size; choropleth of normalised rates with chosen classing; symbol map or cartogram alternatives; interaction for details.</p>']],
      numerical: [['Values 2, 4, 6, 8, 20 into 3 equal-interval classes. Class of 8?', '<div class="calc">width 6: [2, 8), [8, 14), [14, 20] → <span class="hl">class 2 (middle)</span></div>'], ['600 cases in a population of 1.2 million. Rate per 1 000?', '<div class="calc"><span class="hl">0.5</span></div>']],
      marks: '<ul class="mb-0"><li>Networks: 4.</li><li>Trees: 2.</li><li>Maps: 4.</li></ul>',
      keywords: ['node-link', 'force-directed', 'adjacency matrix', 'reordering', 'treemap', 'squarified', 'sunburst', 'choropleth', 'normalise', 'equal interval', 'quantile', 'cartogram', 'symbol map']
    },
    K: [
      { t: 'mcq', q: 'In force-directed placement, links act as…', o: ['Springs that pull nodes together', 'Magnets that repel', 'Fixed rods', 'Random jumps'], a: 0, why: 'Attraction along edges.', no: [null, 'That is node–node repulsion.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: a force-directed layout gives the same picture every time for the same graph.', a: false, why: 'Depends on the random start.' },
      { t: 'mcq', q: 'Which task is hardest with an adjacency matrix?', o: ['Tracing a path between two nodes', 'Listing a node’s neighbours', 'Spotting a dense cluster', 'Seeing whether two nodes are linked'], a: 0, why: 'Paths need jumping between rows.', no: [null, 'Read one row.', 'Blocks.', 'One cell.'] },
      { t: 'fill', q: 'The treemap layout that keeps rectangles close to square is called ____.', a: ['squarified'], why: 'Bruls, Huizing & van Wijk.' },
      { t: 'num', q: 'A province has 450 cases and 900 000 people. Cases per 1 000 people?', a: 0.5, tol: 0.001, why: '450 / 900.' },
      { t: 'scn', q: 'A choropleth of raw crime counts looks just like a population map. Fix?', o: ['Map the rate per 1 000 residents', 'Use more colours', 'Make it 3D', 'Use larger fonts'], a: 0, why: 'Normalise.', no: [null, 'Still counts.', 'Distortion.', 'Irrelevant.'] },
      { t: 'match', q: 'Match.', o: [['Treemap', 'Containment'], ['Node-link tree', 'Connection'], ['Icicle plot', 'Implicit position'], ['Adjacency matrix', 'Derived table']], why: 'Link mark types.' },
      { t: 'tf', q: 'True or false: quantile classing puts the same number of regions in each class.', a: true, why: 'By definition.' },
      { t: 'mcq', q: 'Why does reordering an adjacency matrix help?', o: ['Clusters appear as blocks on the diagonal', 'It removes edges', 'It adds colours', 'It speeds up the force layout'], a: 0, why: 'Neighbours become adjacent.', no: [null, 'No.', 'No.', 'Unrelated.'] },
      { t: 'order', q: 'Order the force-directed algorithm steps.', o: ['Place nodes randomly', 'Compute repulsion between all pairs', 'Compute spring attraction along edges', 'Move each node by its net force (capped)', 'Cool and repeat until stable'], why: 'Fruchterman–Reingold loop.' }
    ],
    L: { scenario: 'Explain how to visualise a network, a tree and geographic data.', model: '<p>“For <b>networks</b> I start from the task — paths, neighbours or clusters. Small sparse graphs suit a <b>node-link diagram</b> with <b>force-directed placement</b>: links act as springs, nodes repel, and the layout iterates with cooling until it settles; clusters appear, but it is nondeterministic and O(n²). For large or dense graphs I use an <b>adjacency matrix</b> — a node-by-node table with no crossings — <b>reordered</b> so communities form diagonal blocks, though path tracing is harder. For <b>trees</b> I choose connection (tidy or radial trees), containment (<b>treemaps</b>, preferably <b>squarified</b> to avoid slivers) or implicit position (icicles, sunbursts). For <b>geographic</b> data I keep the given positions: a <b>choropleth</b> must <b>normalise</b> counts by population, use a sequential colour map and carefully chosen <b>classes</b> (equal interval or quantile), and I consider <b>symbol maps</b> or <b>cartograms</b> when region size would mislead.”</p>', checklist: ['Network tasks', 'Node-link', 'Force-directed', 'Adjacency matrix', 'Reordering', 'Tree idioms', 'Squarified treemap', 'Choropleth', 'Normalisation', 'Classing'] },
    M: {
      myths: [['Node position in a force layout means something.', 'It is an artefact of the algorithm.', ''], ['Matrices are only for experts.', 'Neighbour tasks are easy to learn.', ''], ['Any treemap layout is fine.', 'Slivers are unreadable.', ''], ['Raw counts make good choropleths.', 'They show population.', ''], ['Classing is a detail.', 'It changes the message.', '']],
      sheet: { def: 'Idioms for networks, trees and maps.', flow: 'task → node-link / matrix / treemap / map → layout → normalise and class', points: ['Springs pull, nodes repel.', 'Matrix: no crossings, reorder.', 'Squarified treemap.', 'Normalise counts.', 'Equal interval vs quantile.'], keywords: ['force-directed', 'adjacency matrix', 'treemap', 'choropleth', 'classing'], formula: 'f_r = k²/d, f_a = d²/k' }
    }
  });
})();
