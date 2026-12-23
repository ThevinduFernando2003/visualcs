/* VisualCS content — interactive and multiple views: manipulate (change encoding and parameters, reorder, animated transitions, select and highlight, navigate by pan, zoom, constrained navigation), facet (juxtapose with linked highlighting, overview+detail, small multiples, partition by attributes, superimpose layers), reduce (filter, aggregate, focus+context with fisheye distortion), Shneiderman's mantra and interaction costs (sections A–M). Simulation: js/viz/interactive-views.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* 48 houses: size (m²), price (millions), age (years), district. */
  const DISTRICTS = ['Harbour', 'Hills', 'Centre', 'Suburb'];
  const HOUSES = (() => { const r = VCS.rng(17), out = []; for (let i = 0; i < 48; i++) { const d = i % 4, size = Math.round(r.range(60, 240)), age = Math.round(r.range(1, 60)), base = [0.11, 0.08, 0.14, 0.06][d], price = +(size * base * (1 - age / 200) + r.normal(0, 1.2)).toFixed(1); out.push({ id: i, size, price: Math.max(2, price), age, district: DISTRICTS[d] }); } return out; })();
  /** Brush: select items whose attribute lies in [lo, hi]. */
  const brush = (attr, lo, hi, data = HOUSES) => data.filter(h => h[attr] >= lo && h[attr] <= hi).map(h => h.id);
  /** Histogram of an attribute for all items and for the selected ones (linked highlighting). */
  function linked(attr, sel, bins = 6, data = HOUSES) {
    const v = data.map(h => h[attr]), lo = Math.min(...v), hi = Math.max(...v), w = (hi - lo) / bins, all = new Array(bins).fill(0), s = new Array(bins).fill(0), set = new Set(sel);
    data.forEach(h => { const b = Math.min(bins - 1, Math.floor((h[attr] - lo) / w)); all[b]++; if (set.has(h.id)) s[b]++; });
    return { lo, w, all, sel: s };
  }
  /** Filter (dynamic query): keep items satisfying every predicate. */
  const filter = (preds, data = HOUSES) => data.filter(h => preds.every(([a, lo, hi]) => h[a] >= lo && h[a] <= hi));
  /** Aggregate: group by a categorical attribute and summarise. */
  function aggregate(by, attr, data = HOUSES) { const g = {}; data.forEach(h => { (g[h[by]] = g[h[by]] || []).push(h[attr]); }); return Object.keys(g).map(k => ({ key: k, n: g[k].length, mean: +(g[k].reduce((a, b) => a + b, 0) / g[k].length).toFixed(2), min: Math.min(...g[k]), max: Math.max(...g[k]) })); }
  /** Sarkar–Brown graphical fisheye on [−1, 1] about focus 0: g(x) = sign(x)·(d + 1)|x| / (d|x| + 1). */
  const fisheye = (x, d) => Math.sign(x) * (d + 1) * Math.abs(x) / (d * Math.abs(x) + 1);
  /** Local magnification g′(x) = (d + 1) / (d|x| + 1)². */
  const magnification = (x, d) => (d + 1) / (d * Math.abs(x) + 1) ** 2;
  /** Overview + detail: zoom factor of a detail view showing a window of width w out of total width W. */
  const zoomFactor = (W, w) => W / w;
  /** Partition: group by two categorical attributes in a chosen order → regions (outer) holding glyphs (inner). */
  function partition(outer, inner, attr, data = HOUSES) { const ORD = { district: DISTRICTS, band: ['new', 'mid', 'old'] }, ok = ORD[outer] || [...new Set(data.map(h => h[outer]))], ik = ORD[inner] || [...new Set(data.map(h => h[inner]))]; return ok.map(o => ({ key: o, cells: ik.map(i => { const s = data.filter(h => h[outer] === o && h[inner] === i); return { key: i, n: s.length, mean: s.length ? +(s.reduce((a, b) => a + b[attr], 0) / s.length).toFixed(2) : 0 }; }) })); }
  const ageBand = h => (h.age < 20 ? 'new' : h.age < 40 ? 'mid' : 'old');
  HOUSES.forEach(h => { h.band = ageBand(h); });
  /* Response-time classes for interaction (Card, Robertson & Mackinlay). */
  const LATENCY = [[0.1, 'perceptual processing', 'direct manipulation, brushing feedback'], [1, 'immediate response', 'a click that changes the view'], [10, 'unit task', 'longest wait before attention wanders']];
  VCS.interact = { DISTRICTS, HOUSES, brush, linked, filter, aggregate, fisheye, magnification, zoomFactor, partition, LATENCY };

  VCS.defineTopic('interactive-views', {
    tagline: 'One static chart cannot answer every question. <b>Manipulate</b> the view (reorder, select, zoom), <b>facet</b> the data across linked views (brush in one, see it in the others), and <b>reduce</b> what is shown (filter, aggregate, fisheye focus+context) — “overview first, zoom and filter, then details on demand.”',
    A: {
      what: 'Munzner’s answer to complexity is four families of choices: derive new data, manipulate a single view over time, facet data across multiple views, and reduce the data shown. Manipulate — change over time: re-encode (switch a bar chart to a stacked or grouped one), change parameters with widgets (sliders, buttons, dropdowns — clear affordances, but they use screen space), reorder data-driven (sortable bar charts; DataStripes sorts every column by a chosen attribute; LineUp realigns stacked bars on any segment), and animated transitions between states (staged, so items can be tracked — empirically they help people stay oriented). Select is the basic operation: click (heavyweight) or hover (lightweight, unavailable on touch); add to or replace the selection; allow a null selection; primary vs secondary selections. Highlight is the visual feedback for selection — change colour (but that hides existing colour coding), add an outline, enlarge, change shape or line style; motion only to draw attention across views. Navigate changes the viewpoint: pan/scroll, zoom (geometric zoom enlarges everything; semantic zoom changes what is shown at each scale), rotate in 3D; unconstrained navigation is easy to build but easy to overshoot, constrained navigation (“zoom to this item”) computes the trajectory with an animated transition. Scrollytelling drives a story by scrolling — familiar, but can hijack scrolling. Attribute reduction in the camera metaphor: slice (show items at one value of an attribute), cut (remove what is in front of a plane), project (orthographic, perspective). Facet — juxtapose: multiple views side by side, coordinated. Linked highlighting (brushing and linking): select items in one view and the same items are highlighted in all others, revealing how a region in one view is distributed in another; bidirectional linking is almost always better. Views can share encoding (same), data (all, subset, none) and navigation. Overview+detail: a small overview with a viewport rectangle and a large detail view (Google Maps’ inset), linked by navigation. Small multiples: same encoding, different slices of data, ideally with linked highlighting of the same item or time across all. Juxtaposition costs display area (two views each get half the space) but lowers cognitive load — eyes beat memory — compared with animation, which is hard to follow when many scattered changes occur. Partition: split the data into regions by attributes; the order of splits changes which comparisons are easy (grouped bars split by state compare ages within a state; small multiples split by age compare states within an age); recursive subdivision (HIVE) nests partitions. Superimpose: layers in the same frame (several lines on one chart; static or dynamic layers; highlighted foreground over faded background). Reduce — filter: remove items or attributes (dynamic queries with sliders give immediate feedback; filtering out of sight means out of mind); aggregate: replace many items with a summary (histograms, box plots, means per group — scales but loses detail); embed (focus+context): show detail within its context in a single view, often by distortion — the fisheye lens magnifies the focus and compresses the periphery. The Sarkar–Brown graphical fisheye maps normalised distance x from the focus to g(x) = (d + 1)x/(dx + 1): the ends stay fixed, the magnification at the focus is d + 1 and falls to 1/(d + 1) at the edge. Other focus+context idioms: elision (DOITrees), hyperbolic trees, bifocal displays. Shneiderman’s mantra: overview first, zoom and filter, then details on demand — tooltips give details on demand but never support overview (“if you make a rollover, assume nobody will see it”). Benefits: flexibility, exploratory analysis, fluid task switching. Costs: time; remembering previous states; controls take space or hidden functions are undiscoverable; users may not interact (about 90% of NYT readers did not interact beyond scrolling). Latency matters: about 0.1 s for direct manipulation feedback, 1 s for a response to a click, 10 s before attention wanders.',
      why: 'Every real dataset is too big or too rich for one static view. Interaction and multiple views are what make dashboards, map apps and analytic tools work — and their costs are why most news graphics stay simple. Exams ask you to define and compare these idioms (linked highlighting, overview+detail, small multiples, focus+context), discuss juxtapose vs animate, and apply Shneiderman’s mantra.',
      problem: 'Let users explore data that cannot fit, or cannot be understood, in a single static view.',
      where: 'Tableau and Power BI dashboards (cross-filtering), Google Maps (pan, zoom, overview+detail), stock charts with range brushes, genome browsers, news scrollytelling.',
      happens: 'Show an overview → let the user zoom, filter or brush → link the selection across juxtaposed views → aggregate or distort to keep context → show details on demand → keep feedback within latency limits.',
      model: '<b>Browsing a shopping mall:</b> the mall map at the entrance is the overview; walking into a store is zooming; the “electronics only” directory is a filter; the floor summary (“12 shoe shops on level 2”) is aggregation; the shop assistant answering one question is details on demand. Pointing at a shoe and having every branch light up on the map is linked highlighting.',
      outcomes: ['Describe manipulate idioms: change, select and highlight, navigate.', 'Explain juxtaposed views, linked highlighting, overview+detail and small multiples.', 'Explain partitioning and why the order of splits matters.', 'Distinguish filter, aggregate and focus+context; compute fisheye magnification.', 'Discuss interaction costs, juxtapose vs animate, and Shneiderman’s mantra.']
    },
    B: {
      title: 'Exploring a housing dataset',
      story: 'A buyer has 48 houses with size, price, age and district. The overview is a scatterplot of size against price. Brushing large houses (180–240 m²) in it highlights the same houses in a linked histogram of age, and the buyer sees they are spread across all ages — size is no clue to age. A dynamic-query slider filters to houses under 20 years old, and the scatterplot updates in a fraction of a second. Aggregating by district gives four bars of mean price: Harbour and Centre are the most expensive. Partitioning by district then by age band shows that in the Hills new houses cost about twice as much as old ones, while in the Harbour old houses are no cheaper than new ones; swapping the order of the split makes the age comparison across districts easy instead. To look closely at one cluster without losing the rest, a fisheye lens with distortion 3 magnifies the focus 4 times while squeezing the edges to a quarter. Clicking a single dot opens a tooltip with its address — details on demand.',
      life: [['🗺️', 'Mall map at the entrance', 'Overview.'], ['🔍', 'Walking into a shop', 'Zoom.'], ['🏷️', '“Electronics only”', 'Filter.'], ['📊', '“12 shoe shops on level 2”', 'Aggregate.'], ['🔦', 'A magnifying glass over a map', 'Focus+context.']],
      tech: [['Manipulate', 'Change, select, navigate', ''], ['Facet', 'Juxtapose, partition, superimpose', ''], ['Reduce', 'Filter, aggregate, embed', ''], ['Linked highlighting', 'Brushing and linking', ''], ['Fisheye', 'g(x) = (d + 1)x/(dx + 1)', '']],
      map: [['Mall map', 'Overview', ''], ['Directory filter', 'Dynamic query', ''], ['Floor summary', 'Aggregation', ''], ['All branches light up', 'Linked highlighting', '']],
      reality: 'Cross-filtering in Tableau and Power BI dashboards is linked highlighting: selecting a bar filters or highlights every other view on the page.'
    },
    C: {
      intro: 'Three families of idioms; one distortion formula.',
      math: `<div class="formula">Manipulate: change · select · navigate &nbsp;&nbsp; Facet: juxtapose · partition · superimpose &nbsp;&nbsp; Reduce: filter · aggregate · embed</div>
        <div class="formula" style="font-size:1rem">fisheye g(x) = (d + 1)x / (dx + 1), &nbsp;g′(0) = d + 1, &nbsp;g′(1) = 1/(d + 1) &nbsp;&nbsp; zoom = W / w &nbsp;&nbsp; latency: 0.1 s · 1 s · 10 s</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Overview first, zoom and filter, details on demand', desc: 'An overview leads to zooming and filtering, linked views show the selection everywhere, aggregation and focus+context manage scale, and details appear on demand.',
        nodes: [['o', 10, 70, 160, 60, 'Overview', 'whole dataset', 'blue'], ['z', 220, 20, 180, 56, 'Zoom & pan', 'navigate', 'green'], ['f', 220, 120, 180, 56, 'Filter', 'dynamic query', 'amber'], ['l', 450, 70, 200, 60, 'Linked views', 'brush & link', 'purple'], ['r', 700, 70, 180, 60, 'Aggregate / fisheye', 'reduce, embed', 'red'], ['d', 930, 70, 160, 60, 'Details', 'on demand', 'slate']],
        edges: [['o', 'z', ''], ['o', 'f', ''], ['z', 'l', ''], ['f', 'l', ''], ['l', 'r', ''], ['r', 'd', '']]
      },
      legend: [['blue', 'Overview'], ['green', 'Navigate'], ['amber', 'Filter'], ['purple', 'Facet'], ['red', 'Reduce']]
    },
    D: {
      intro: 'Brush a range of house sizes and watch the selection appear in a linked histogram; filter with a slider; aggregate by district; switch the order of a partition; bend space with a fisheye lens.',
      whatif: 'Move the brush to small houses: does the age distribution change? Raise the fisheye distortion: the focus grows while the edges shrink.',
      reality: 'Selections, counts, aggregates and the fisheye mapping are computed exactly on a 48-house synthetic dataset.'
    },
    E: [
      ['Change', 'Re-encode, parameters, reorder, animate.', 'Adapt the view.', 'Animated transitions', 'View', 'New view', 'Select.'],
      ['Select & highlight', 'Click, hover; outline, colour.', 'Pick items.', 'Selection set', 'Items', 'Highlight', 'Navigate.'],
      ['Navigate', 'Pan, zoom, constrained.', 'Change viewpoint.', 'Semantic zoom', 'Viewport', 'Visible items', 'Facet.'],
      ['Facet', 'Juxtapose, partition, superimpose.', 'Multiple views.', 'Linked highlighting', 'Views', 'Coordination', 'Reduce.'],
      ['Reduce', 'Filter, aggregate, embed.', 'Scale and context.', 'Fisheye', 'Data', 'Fewer marks', 'Mantra.'],
      ['Mantra and costs', 'Overview first …', 'Design the flow.', 'Latency', 'Interaction', 'Exploration', 'Done.']
    ],
    F: [
      { term: 'Manipulate', alias: ['manipulate', 're-encode', 'change parameters', 'widgets', 'reorder', 'animated transition', 'animation'], def: 'Change a single view over time: encoding, parameters, order, with animated transitions.', purpose: 'Support several tasks with one view.', how: 'Sliders, sorting, staged animation.', example: 'Stacked to grouped bars.', related: 'Navigate', deep: '<p>Animated transitions help people track items between states.</p>' },
      { term: 'Select and highlight', alias: ['select', 'selection', 'highlight', 'hover', 'click', 'tooltip'], def: 'Choose items (click, hover) and show feedback (colour, outline, size).', purpose: 'Basis of most interaction.', how: 'Decide add vs replace, null selection, primary/secondary.', example: 'Outline the selected dot.', related: 'Linked highlighting', deep: '<p>Changing colour hides existing colour coding — an outline avoids that.</p>' },
      { term: 'Navigate', alias: ['navigate', 'pan', 'zoom', 'semantic zoom', 'geometric zoom', 'constrained navigation', 'scrollytelling', 'slice', 'cut', 'project'], def: 'Change the viewpoint: pan, zoom, rotate; slice, cut, project.', purpose: 'Show different parts of large data.', how: 'Constrained navigation with animated transitions.', example: 'Zoom to a country on click.', related: 'Overview+detail', deep: '<p>Semantic zoom changes the representation, not just the size.</p>' },
      { term: 'Juxtaposed views', alias: ['juxtapose', 'multiple views', 'linked highlighting', 'brushing and linking', 'brushing', 'linked views', 'overview+detail', 'overview detail', 'small multiples', 'multiform'], def: 'Several coordinated views side by side.', purpose: 'Compare encodings or subsets.', how: 'Share encoding, data or navigation; link selections (bidirectionally).', example: 'Brush a scatterplot, highlight a histogram.', related: 'Eyes beat memory', deep: '<p>Costs screen space but lowers cognitive load versus animation.</p>' },
      { term: 'Partition and superimpose', alias: ['partition', 'superimpose', 'layers', 'grouped bars', 'recursive subdivision', 'split order'], def: 'Split data into regions by attributes, or layer it in one frame.', purpose: 'Organise comparisons.', how: 'Order of splits decides which comparisons are easy.', example: 'District then age vs age then district.', related: 'Small multiples', deep: '<p>HIVE nests partitions recursively.</p>' },
      { term: 'Filter and aggregate', alias: ['filter', 'dynamic query', 'aggregate', 'aggregation', 'reduce'], def: 'Remove items (filter) or summarise them (aggregate).', purpose: 'Scale to large data.', how: 'Sliders for dynamic queries; histograms, means, box plots.', example: 'Mean price per district.', related: 'Data reduction', deep: '<p>Filtered items are out of sight and out of mind; aggregation loses detail.</p>' },
      { term: 'Focus+context', alias: ['focus+context', 'focus context', 'fisheye', 'distortion', 'embed', 'elision', 'hyperbolic'], def: 'Show detail and context in one view, often by distortion.', purpose: 'Detail without losing orientation.', how: 'Fisheye g(x) = (d + 1)x/(dx + 1).', example: 'd = 3: focus ×4, edges ×0.25.', related: 'Overview+detail', deep: '<p>Distortion makes distances and areas unreliable.</p>' }
    ],
    G: function () {
      const I = VCS.interact, sel = I.brush('size', 180, 240), L = I.linked('age', sel, 6), flt = I.filter([['age', 0, 19]]), ag = I.aggregate('district', 'price'), d = 3;
      return {
        intro: '48 synthetic houses with size, price, age and district.',
        steps: [
          ['Brush', `<div class="calc">size 180–240 m² → ${sel.length} houses selected</div>`],
          ['Linked histogram (age)', `<div class="calc">bins of ${L.w.toFixed(1)} years from ${L.lo}\nall:      ${L.all.join(' ')}\nselected: ${L.sel.join(' ')}</div>`],
          ['Filter', `<div class="calc">age &lt; 20 → ${flt.length} houses remain</div>`],
          ['Aggregate', `<div class="calc">${ag.map(a => `${a.key}: n ${a.n}, mean ${a.mean}`).join('\n')}</div>`],
          ['Fisheye d = 3', `<div class="calc">g(0.25) = ${I.fisheye(0.25, d).toFixed(3)}, g(0.5) = ${I.fisheye(0.5, d).toFixed(3)}\nmagnification at focus ${I.magnification(0, d)}, at edge ${I.magnification(1, d)}</div>`]
        ],
        result: '<p>Overview, brushing, filtering, aggregation and focus+context together answer what no single chart can.</p>',
        interpret: 'Linked highlighting shows the selected houses are spread across ages; aggregation ranks districts; the fisheye keeps context while zooming.',
        tryit: ['An overview shows 2 000 km; the detail view 50 km. Zoom factor?', `<div class="calc"><span class="hl">${I.zoomFactor(2000, 50)}</span>×</div>`],
        verify: { sel: sel.length, all: L.all, s: L.sel, flt: flt.length, ag: ag.map(a => [a.key, a.n, a.mean]), g: [I.fisheye(0.25, d), I.fisheye(0.5, d), I.fisheye(1, d)], m: [I.magnification(0, d), I.magnification(1, d)] }
      };
    },
    H: {
      tables: [
        { title: 'Multiple-view designs', head: ['Idiom', 'Encoding', 'Data shared', 'Linking'], rows: [['Linked highlighting (multiform)', 'Different', 'All', 'Selection, bidirectional'], ['Overview+detail', 'Same or different', 'Subset', 'Navigation'], ['Small multiples', 'Same', 'None (different slices)', 'Optional highlighting'], ['Superimposed layers', 'Same frame', 'Layers', '—']] },
        { title: 'Juxtapose vs animate', head: ['', 'Juxtapose', 'Animate'], rows: [['Screen space', 'Split between views', 'Full'], ['Cognitive load', 'Low (eyes)', 'High (memory)'], ['Best for', 'Comparison', 'Transitions, tracking a few changes']] }
      ],
      choose: { options: ['Linked views', 'Filter / aggregate', 'Focus+context'], questions: [['How do expensive houses distribute by age?', [3, 0, 0], [1, 0, 0], 'Brush and link.'], ['Too many points to see anything', [0, 3, 1], [0, 1, 0], 'Reduce.'], ['Need detail on one region without losing the whole', [0, 0, 3], [0, 0, 1], 'Fisheye.']] }
    },
    I: {
      adv: [['Flexibility', 'Many tasks, one tool.'], ['Exploration', 'Ask new questions as you go.'], ['Linked views', 'Relationships across encodings.'], ['Scale', 'Filter and aggregate.']],
      dis: [['Time cost', 'Interaction takes effort.'], ['Memory load', 'Previous states.'], ['Discoverability', 'Hidden functions.']],
      lim: [['Many users never interact', 'Make key points explicit.'], ['Distortion', 'Fisheye breaks distances.'], ['Too many views', 'Coordination is hard.']],
      apps: [['BI dashboards', ''], ['Map apps', ''], ['Genome browsers', ''], ['Scrollytelling news', '']]
    },
    J: {
      defs: [['Linked highlighting', `Selecting items in one view ${kw('highlights the same items in all linked views')}.`], ['Overview+detail', `A ${kw('small overview with a viewport')} linked to a large detail view.`], ['Focus+context', `Showing ${kw('detail and its surrounding context in one view')}, often by distortion.`]],
      two: [['State Shneiderman’s mantra.', `<p>${kw('Overview first, zoom and filter, then details on demand')}.</p>`], ['Why can tooltips not replace an overview?', `<p>They show ${kw('one item at a time')}.</p>`], ['Juxtapose or animate for comparison?', `<p>${kw('Juxtapose')} — eyes beat memory.</p>`]],
      five: [['Compare filtering and aggregation.', '<p>Filter removes items (out of sight); aggregate summarises many items (loses detail but keeps all represented).</p>'], ['Explain how the order of partitioning affects a grouped bar chart.', '<p>The outer split defines regions; comparisons are easy within a region, harder across regions — swapping the order swaps which comparisons are easy.</p>']],
      ten: [['Design an interactive dashboard for a large housing dataset, justifying each idiom.', '<p>Overview scatterplot; brushing linked to histograms; dynamic-query filters; aggregation by district; partitioned small multiples; fisheye or overview+detail; tooltips; latency limits.</p>']],
      numerical: [['Fisheye d = 4: magnification at the focus?', '<div class="calc"><span class="hl">5</span></div>'], ['Fisheye d = 3: where does x = 0.5 map to?', '<div class="calc">4 × 0.5 / (1.5 + 1) = <span class="hl">0.8</span></div>']],
      marks: '<ul class="mb-0"><li>Manipulate: 3.</li><li>Facet: 4.</li><li>Reduce and costs: 3.</li></ul>',
      keywords: ['manipulate', 'select', 'highlight', 'navigate', 'zoom', 'juxtapose', 'linked highlighting', 'overview+detail', 'small multiples', 'partition', 'superimpose', 'filter', 'aggregate', 'focus+context', 'fisheye', 'Shneiderman']
    },
    K: [
      { t: 'mcq', q: 'Selecting points in a scatterplot highlights the same items in a histogram. This is…', o: ['Linked highlighting', 'Semantic zoom', 'Aggregation', 'Superimposition'], a: 0, why: 'Brushing and linking.', no: [null, 'Navigation.', 'Summarising.', 'Layers.'] },
      { t: 'num', q: 'Sarkar–Brown fisheye with d = 3: g(0.25)? (3 d.p.)', a: 0.571, tol: 0.001, why: '4 × 0.25 / (0.75 + 1).' },
      { t: 'tf', q: 'True or false: animation is usually better than side-by-side views for comparing many scattered changes.', a: false, why: 'Juxtapose; eyes beat memory.' },
      { t: 'fill', q: 'Overview first, zoom and filter, then details on ____.', a: ['demand'], why: 'Shneiderman.' },
      { t: 'mcq', q: 'Which idiom keeps detail and context in a single view?', o: ['Fisheye focus+context', 'Small multiples', 'Overview+detail', 'Filtering'], a: 0, why: 'Embed.', no: [null, 'Multiple views.', 'Two views.', 'Removes context.'] },
      { t: 'scn', q: 'A dashboard changes the colour of selected bars, but colour already encodes region. Better highlight?', o: ['Add an outline or thicker border', 'Use another hue', 'Animate the bars', 'Remove the colours'], a: 0, why: 'Outline preserves colour coding.', no: [null, 'Clashes.', 'Distracting.', 'Loses data.'] },
      { t: 'match', q: 'Match.', o: [['Filter', 'Remove items'], ['Aggregate', 'Summarise items'], ['Juxtapose', 'Side-by-side views'], ['Superimpose', 'Layers in one frame']], why: 'Definitions.' },
      { t: 'tf', q: 'True or false: in small multiples every view shows the same data with a different encoding.', a: false, why: 'Same encoding, different data slices.' },
      { t: 'order', q: 'Order Shneiderman’s mantra.', o: ['Overview first', 'Zoom and filter', 'Details on demand'], why: 'The visual information-seeking mantra.' },
      { t: 'num', q: 'Interaction feedback for direct manipulation should arrive within how many seconds?', a: 0.1, tol: 0, why: 'Perceptual processing time.' }
    ],
    L: { scenario: 'Explain how interaction and multiple views help with complex data.', model: '<p>“When one static view is not enough I use three families. <b>Manipulate</b>: change the encoding or parameters with widgets, <b>reorder</b>, use <b>animated transitions</b>, <b>select</b> and <b>highlight</b> items, and <b>navigate</b> by pan and zoom, preferably constrained. <b>Facet</b>: <b>juxtapose</b> views with <b>linked highlighting</b> — brush in one, see the same items in all — or use <b>overview+detail</b> and <b>small multiples</b>; <b>partition</b> by attributes, where the order of splits decides what is easy to compare; or <b>superimpose</b> layers. <b>Reduce</b>: <b>filter</b> with dynamic queries, <b>aggregate</b> into summaries, or embed detail with <b>focus+context</b> such as a fisheye lens. I follow <b>Shneiderman’s mantra</b> — overview first, zoom and filter, then details on demand — and remember the costs: time, memory, discoverability, latency, and that many users never interact.”</p>', checklist: ['Manipulate', 'Select/highlight', 'Navigate', 'Linked highlighting', 'Overview+detail', 'Small multiples', 'Partition', 'Filter/aggregate', 'Focus+context', 'Mantra and costs'] },
    M: {
      myths: [['Tooltips make an overview unnecessary.', 'They show one item at a time.', ''], ['More interaction is always better.', 'It costs time and many users never interact.', ''], ['Animation is the best way to compare states.', 'Juxtapose; eyes beat memory.', ''], ['Filtering and aggregation are the same.', 'Filter removes; aggregate summarises.', ''], ['Fisheye views preserve distances.', 'They distort them.', '']],
      sheet: { def: 'Idioms that change, split or reduce views to handle complexity.', flow: 'overview → zoom & filter → linked views → aggregate / focus+context → details on demand', points: ['Manipulate: change, select, navigate.', 'Facet: juxtapose, partition, superimpose.', 'Reduce: filter, aggregate, embed.', 'Linked highlighting.', 'g(x) = (d + 1)x/(dx + 1).'], keywords: ['linked highlighting', 'overview+detail', 'small multiples', 'filter', 'fisheye'], formula: 'g(x) = (d+1)x/(dx+1)' }
    }
  });
})();
