/* VisualCS content — idioms for tabular data, classified by keys and values: scatterplots (0 keys), bar, line, indexed line, slopegraph and Gantt charts (1 key), stacked bars and heatmaps (2 keys, with reordering), SPLOM and parallel coordinates (many values, with line crossings as a correlation cue), and radial layouts — pie, coxcomb, radar (sections A–M). Simulation: js/viz/tabular-idioms.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Quarterly sales (two keys: region × quarter; one value). */
  const REGIONS = ['North', 'South', 'East', 'West', 'Central'], QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];
  const SALES = [[42, 45, 51, 60], [30, 28, 26, 22], [55, 58, 57, 63], [18, 24, 33, 41], [36, 35, 38, 37]];
  const total = r => SALES[r].reduce((a, b) => a + b, 0);
  /** Bar order: by label (alphabetical) or by value (data-driven, descending). */
  function barOrder(mode) { const idx = REGIONS.map((_, i) => i); return mode === 'value' ? idx.sort((a, b) => total(b) - total(a)) : mode === 'label' ? idx.sort((a, b) => REGIONS[a].localeCompare(REGIONS[b])) : idx; }
  /** Stacked bar: segment start and end for each region per quarter. */
  function stack() { return REGIONS.map((_, r) => { let y = 0; return QUARTERS.map((_, q) => { const s = y; y += SALES[r][q]; return [s, y]; }); }); }
  /** Indexed line chart: value / value at the first time × 100. */
  const indexed = () => SALES.map(row => row.map(v => +(v / row[0] * 100).toFixed(1)));
  /** Heatmap colour value (sequential, 0–1). */
  function heat() { const f = SALES.flat(), lo = Math.min(...f), hi = Math.max(...f); return SALES.map(row => row.map(v => (v - lo) / (hi - lo))); }
  /** Reorder heatmap rows by a derived attribute: the trend (Q4 − Q1). */
  const reorder = () => REGIONS.map((_, i) => i).sort((a, b) => (SALES[b][3] - SALES[b][0]) - (SALES[a][3] - SALES[a][0]));
  /* Cars for many-value idioms (values only, no key needed). */
  const ATTRS = ['mpg', 'cylinders', 'horsepower', 'weight', 'year'];
  const CARS = [[18, 8, 150, 3500, 1972], [31, 4, 65, 2000, 1981], [24, 4, 95, 2400, 1977], [14, 8, 215, 4400, 1970], [27, 4, 88, 2600, 1980], [20, 6, 110, 3100, 1975], [36, 4, 70, 2100, 1982], [16, 8, 170, 3900, 1973]];
  const col = j => CARS.map(c => c[j]);
  function pearson(x, y) { const n = x.length, mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n; let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; } return sxy / Math.sqrt(sxx * syy); }
  /** Parallel coordinates: normalise every axis to [0, 1]. */
  function normalise() { return ATTRS.map((_, j) => { const v = col(j), lo = Math.min(...v), hi = Math.max(...v); return v.map(x => (x - lo) / (hi - lo)); }); }
  /** Line crossings between two adjacent axes = discordant pairs (ties on either axis do not cross). */
  function crossings(a, b) { const x = col(a), y = col(b); let c = 0; for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) if ((x[i] - x[j]) * (y[i] - y[j]) < 0) c++; return c; }
  /* Axis orders a user can try. */
  const ORDERS = [[0, 1, 2, 3, 4], [0, 4, 1, 2, 3], [1, 2, 3, 0, 4]];
  const totalCrossings = ord => ord.slice(1).reduce((s, j, q) => s + crossings(ord[q], j), 0);
  /** Pie (angle) and coxcomb (radius with area ∝ value) for the regions’ yearly totals. */
  function radial() { const t = REGIONS.map((_, r) => total(r)), s = t.reduce((a, b) => a + b, 0), mx = Math.max(...t); return t.map(v => ({ v, angle: v / s * 360, share: v / s, radius: Math.sqrt(v / mx) })); }
  /* Idiom catalogue: [idiom, keys, values, marks, channels, task]. */
  const IDIOMS = [['Scatterplot', 0, 2, 'points', 'horizontal + vertical position', 'correlation, clusters, outliers'], ['Bar chart', 1, 1, 'lines', 'length; regions separated, aligned, ordered', 'compare, lookup'], ['Line chart', 1, 1, 'points + connection lines', 'position; key ordered', 'trend'], ['Indexed line chart', 1, 1, 'points + lines', 'position of a derived index', 'relative change'], ['Slopegraph', 1, 2, 'points + lines', 'two vertical positions', 'change in rank or value'], ['Gantt chart', 1, 2, 'lines', 'horizontal position + length', 'overlaps, dependencies'], ['Stacked bar chart', 2, 1, 'glyph of stacked lines', 'length + hue', 'part-to-whole'], ['Heatmap', 2, 1, 'area cells', 'colour (luminance)', 'clusters, outliers'], ['SPLOM', 0, 'many', 'points', 'position in a matrix of scatterplots', 'pairwise correlation'], ['Parallel coordinates', 0, 'many', 'polylines', 'position on parallel axes', 'correlation, clusters over many attributes'], ['Pie chart', 1, 1, 'interlocking wedges', 'angle (area)', 'part-to-whole'], ['Coxcomb', 1, 1, 'wedges', 'radial length', 'cyclic data']];
  /** Recommend an idiom from (keys, values, task). */
  function recommend(keys, values, task) {
    if (values === 'many' || values > 2) return task === 'correlation' ? 'SPLOM' : 'Parallel coordinates';
    if (keys === 0) return 'Scatterplot';
    if (keys === 2) return task === 'part-to-whole' ? 'Stacked bar chart' : 'Heatmap';
    if (task === 'trend') return 'Line chart'; if (task === 'relative change') return 'Indexed line chart'; if (task === 'part-to-whole') return 'Bar chart (or pie for 2–3 parts)';
    return 'Bar chart';
  }
  VCS.tabular = { REGIONS, QUARTERS, SALES, total, barOrder, stack, indexed, heat, reorder, ATTRS, CARS, col, pearson, normalise, crossings, ORDERS, totalCrossings, radial, IDIOMS, recommend };

  VCS.defineTopic('tabular-idioms', {
    tagline: 'Classify a table by its <b>keys</b> and <b>values</b> and the idiom almost chooses itself: no keys → scatterplot; one key → bar or line chart; two keys → heatmap or stacked bars; many values → parallel coordinates or a SPLOM. Then <b>separate, align and order</b> the regions so comparisons are easy.',
    A: {
      what: 'A key is an independent attribute used as a unique index to look up items; a value is a dependent attribute — the content of a cell. A simple table has one key, a multidimensional table several. Munzner classifies table idioms by how many keys they arrange space by. Zero keys — the scatterplot: two quantitative values, point marks, horizontal and vertical position; tasks are trends, outliers, distribution, correlation and clusters; scales to hundreds of items. More attributes can ride on colour, size (scale area, not radius) and shape; a connected scatterplot links points in time order. One key — space is divided into regions, one per item: regions can be separated, aligned and ordered, and the best case is all three (aligned for length comparison, ordered so that rank is visible). The bar chart: one categorical key and one quantitative value, line marks, length channel; ordered by label or by value; tasks compare and lookup; scales to dozens or hundreds of bars. Line chart (dot chart): an ordered key, points joined by connection marks that emphasise the ordering — use for trends. Choosing bar vs line depends on the key: categorical → bars; ordered → lines (Zacks and Tversky: lines imply a trend so strongly that a line from “female” to “male” reads as “the more male, the taller”). Label axes; do not crop the y-axis of bar charts (lines may exclude zero when an arbitrary zero or small changes matter). Indexed line chart: derive value ÷ value at the start × 100 to show relative change. Slopegraph: two values per item joined by lines — emphasises change in rank or value. Gantt chart: one key, start and duration. Dual-axis charts are controversial and easy to mislead with. Two keys — the heatmap: a 2D matrix of area marks coloured by a quantitative value (diverging or sequential colour map); tasks are clusters and outliers; scales to about a million cells but only about a dozen distinguishable colour levels. Reordering rows and columns (by a derived attribute or by clustering — the cluster heatmap adds dendrograms) reveals structure. The stacked bar chart: two keys, a glyph of stacked segments, length and hue; only the bottom segment is aligned, so other segments are hard to compare; good for part-to-whole with fewer than about a dozen segments. Streamgraphs generalise stacking along time. Many values — the scatterplot matrix (SPLOM) shows every pair; parallel coordinates put each attribute on its own parallel axis and draw every item as a polyline. Correlation between adjacent axes is visible from line crossings: positive correlation → nearly parallel segments, negative → many crossings (the number of crossings is the number of discordant pairs). Axis order matters, so tools let users reorder axes; parallel coordinates scale to dozens of attributes and hundreds of lines. Radial layouts: pie charts (angle/area for part-to-whole — less accurate than aligned length), coxcomb charts (radial length, uniform angle), star plots and radar charts (“avoid unless the data is cyclic”). A normalised stacked bar is usually better than many pies.',
      why: 'The first design decision for any table is the idiom. Counting keys and values turns it into a reasoned choice instead of a habit, and the separate–align–order rule explains why sorted horizontal bars beat a pie of twelve slices. Exams ask: for given data, name the idiom, its marks and channels, its tasks and its scalability.',
      problem: 'Choose and justify the right chart for a table of data and a task.',
      where: 'Every dashboard, report and paper figure; spreadsheet charting; exploratory analysis of many attributes.',
      happens: 'Identify keys and values → count them → choose the idiom family → separate, align and order regions → map remaining attributes to weaker channels → check scalability.',
      model: '<b>A filing cabinet:</b> keys are the drawer and folder labels that tell you where something is; values are what is written inside. One set of labels is a single row of drawers (bar chart); two sets is a grid of pigeonholes (heatmap); no labels at all means you spread the papers on a table by their contents (scatterplot).',
      outcomes: ['Distinguish keys from values and count them for a dataset.', 'Describe idioms by data, marks, channels, tasks and scalability.', 'Apply separate, align and order to region layouts.', 'Choose bar vs line by key type; avoid cropped bar axes.', 'Read correlation from parallel-coordinates crossings and choose axis order.']
    },
    B: {
      title: 'One table, many charts',
      story: 'A sales table has two keys (region, quarter) and one value (sales). To compare regions’ yearly totals, aggregate over quarters and use one key: a bar chart. In table order it is hard to say which region is 3rd; sorted by value it is East (233), North (198), Central (146), West (116), South (106). For the trend over quarters, quarter is ordered, so lines are right; but East’s line is high just because East is big — an indexed line chart (Q1 = 100) shows West grew to 228 while South fell to 73. To see everything at once, the two keys make a heatmap; reordered by the derived trend (Q4 − Q1), growing regions sit at the top. For the share of each quarter, stacked bars work but only the bottom segment is aligned. A separate table of eight cars has five values and no key: in parallel coordinates the mpg and weight axes cross 26 times out of 28 possible pairs — an almost perfectly reversed ordering (r = −0.93) — while horsepower and weight cross only once.',
      life: [['🗄️', 'Drawer labels', 'Keys.'], ['📄', 'What is in the folder', 'Values.'], ['🏁', 'Race results sorted by time', 'Ordered regions.'], ['📈', 'Shares rebased to 100', 'Indexed chart.'], ['🧵', 'Threads between parallel poles', 'Parallel coordinates.']],
      tech: [['Keys / values', 'Independent / dependent', ''], ['Regions', 'Separate, align, order', ''], ['Bar vs line', 'Categorical vs ordered key', ''], ['Heatmap', '2 keys, 1 value', ''], ['Parallel coordinates', 'Many values; crossings', '']],
      map: [['Drawers', '1 key → regions', ''], ['Pigeonholes', '2 keys → matrix', ''], ['Papers on a table', '0 keys → scatterplot', ''], ['Threads', 'Polylines', '']],
      reality: 'Financial sites show stock comparisons as indexed line charts by default, because raw prices of different stocks are not comparable.'
    },
    C: {
      intro: 'The number of keys decides how space is divided.',
      math: `<div class="formula">0 keys → scatterplot &nbsp;&nbsp; 1 key → bar / line &nbsp;&nbsp; 2 keys → heatmap / stacked bar &nbsp;&nbsp; many values → SPLOM / parallel coordinates</div>
        <div class="formula" style="font-size:1rem">index<sub>t</sub> = 100 · v<sub>t</sub> / v<sub>0</sub> &nbsp;&nbsp; crossings(a, b) = #{(i, j): (a<sub>i</sub> − a<sub>j</sub>)(b<sub>i</sub> − b<sub>j</sub>) &lt; 0} &nbsp;&nbsp; pie angle = 360° · v / Σv</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From keys and values to idioms', desc: 'Counting keys chooses how space is divided: none, a list of regions, a matrix, or one axis per value.',
        nodes: [['t', 10, 70, 150, 60, 'Table', 'keys + values', 'slate'], ['k0', 230, 0, 200, 46, '0 keys', 'scatterplot', 'blue'], ['k1', 230, 52, 200, 46, '1 key', 'bar, line, slope, Gantt', 'green'], ['k2', 230, 104, 200, 46, '2 keys', 'heatmap, stacked bar', 'amber'], ['km', 230, 156, 200, 44, 'many values', 'SPLOM, parallel coords', 'purple'], ['r', 520, 70, 250, 60, 'Regions', 'separate · align · order', 'red'], ['c', 830, 70, 260, 60, 'Channels', 'length > angle > area', 'slate']],
        edges: [['t', 'k0', ''], ['t', 'k1', ''], ['t', 'k2', ''], ['t', 'km', ''], ['k1', 'r', ''], ['k2', 'r', ''], ['r', 'c', '']]
      },
      legend: [['blue', '0 keys'], ['green', '1 key'], ['amber', '2 keys'], ['purple', 'Many values'], ['red', 'Layout rule']]
    },
    D: {
      intro: 'Sort a bar chart, stack it, index it, turn the table into a heatmap and reorder it, compare pie and bar, and count line crossings in parallel coordinates under different axis orders.',
      whatif: 'Change the bar ordering to see which makes rank obvious. Change the axis order to see how crossings — and the visible correlations — change.',
      reality: 'Crossings are counted exactly as discordant pairs between adjacent axes.'
    },
    E: [
      ['Keys and values', 'Independent vs dependent attributes.', 'Classify the table.', 'Count keys', 'Table', 'Structure', 'Choose idiom.'],
      ['0 keys', 'Scatterplot.', 'Two quantitative values.', 'Position × 2', 'Values', 'Points', '1 key.'],
      ['1 key', 'Bar, line, indexed, slope, Gantt.', 'Lists of items.', 'Separate, align, order', 'Key + value', 'Regions', '2 keys.'],
      ['2 keys', 'Heatmap, stacked bars.', 'Matrices.', 'Reordering', 'Two keys', 'Matrix', 'Many values.'],
      ['Many values', 'SPLOM, parallel coordinates.', 'Multivariate.', 'Crossings', 'Attributes', 'Polylines', 'Radial.'],
      ['Radial layouts', 'Pie, coxcomb, radar.', 'Part-to-whole, cyclic.', 'Angle vs length', 'Shares', 'Wedges', 'Done.']
    ],
    F: [
      { term: 'Keys and values', alias: ['key', 'keys', 'value', 'values', 'independent attribute', 'dependent attribute', 'multidimensional table'], def: 'Keys index items (independent); values are cell contents (dependent).', purpose: 'Classify table idioms.', how: 'Count keys: 0, 1, 2, many.', example: 'Region × quarter → sales.', related: 'Data abstraction', deep: '<p>Several keys make a multidimensional table — like a data cube.</p>' },
      { term: 'Scatterplot', alias: ['scatterplot', 'scatter plot', 'bubble chart', 'connected scatterplot'], def: 'Two quantitative values as horizontal and vertical position of point marks.', purpose: 'Correlation, clusters, outliers.', how: 'Extra channels: colour, size (by area), shape.', example: 'Horsepower vs weight.', related: 'SPLOM', deep: '<p>Connected scatterplots join points in time order.</p>' },
      { term: 'Bar and line charts', alias: ['bar chart', 'line chart', 'dot chart', 'separate align order', 'regions', 'indexed line chart', 'slopegraph', 'gantt'], def: 'One-key idioms using length (bars) or connected positions (lines).', purpose: 'Compare (bars) or show trend (lines).', how: 'Bars for categorical keys, lines for ordered keys; sort bars by value.', example: 'Sorted bars of yearly sales.', related: 'Zacks & Tversky', deep: '<p>Indexed charts plot 100·v/v₀ to compare relative change.</p>' },
      { term: 'Heatmap', alias: ['heatmap', 'heat map', 'cluster heatmap', 'reordering', 'matrix'], def: 'Two keys arranged as a matrix of cells coloured by one value.', purpose: 'Find clusters and outliers in large tables.', how: 'Reorder rows/columns; dendrograms for cluster heatmaps.', example: 'Regions × quarters.', related: 'Colour maps', deep: '<p>Only about a dozen colour levels are distinguishable.</p>' },
      { term: 'Stacked bar chart', alias: ['stacked bar', 'stacked bar chart', 'streamgraph', 'glyph', 'normalised stacked bar'], def: 'Two keys: a glyph of stacked segments per bar.', purpose: 'Part-to-whole.', how: 'Length + hue; only the bottom segment is aligned.', example: 'Quarterly shares per region.', related: 'Pie chart', deep: '<p>Keep to about a dozen segments.</p>' },
      { term: 'Parallel coordinates', alias: ['parallel coordinates', 'splom', 'scatterplot matrix', 'crossings', 'axis order', 'polyline'], def: 'Each attribute on a parallel axis; each item a polyline.', purpose: 'Many attributes at once.', how: 'Crossings between adjacent axes show negative correlation.', example: 'mpg–weight: 26 of 28 pairs cross.', related: 'SPLOM', deep: '<p>Crossings = discordant pairs; axis order changes what is visible.</p>' },
      { term: 'Radial layouts', alias: ['pie chart', 'pie', 'coxcomb', 'radar chart', 'star plot', 'radial bar chart'], def: 'Pie (angle/area), coxcomb (radial length), radar (radial lines).', purpose: 'Part-to-whole or cyclic data.', how: 'Prefer aligned bars unless the data is cyclic.', example: 'A 5-slice pie vs sorted bars.', related: 'Effectiveness', deep: '<p>Angle and area are less accurate than aligned length.</p>' }
    ],
    G: function () {
      const T = VCS.tabular, ord = T.barOrder('value'), ix = T.indexed(), cr = [[0, 3], [2, 3], [0, 4]].map(([a, b]) => T.crossings(a, b)), r = T.pearson(T.col(0), T.col(3));
      return {
        intro: 'The sales table (5 regions × 4 quarters) and the cars table (8 cars × 5 values).',
        steps: [
          ['Keys and values', '<div class="calc">sales: 2 keys (region, quarter), 1 value → heatmap or stacked bars\ncars: 0 keys, 5 values → parallel coordinates or SPLOM</div>'],
          ['Sorted bars', `<div class="calc">${ord.map(i => `${T.REGIONS[i]} ${T.total(i)}`).join(' > ')}</div>`],
          ['Indexed line', `<div class="calc">${T.REGIONS.map((n, i) => `${n}: ${ix[i].join(', ')}`).join('\n')}</div>`],
          ['Heatmap reorder by trend', `<div class="calc">${T.reorder().map(i => `${T.REGIONS[i]} (${T.SALES[i][3] - T.SALES[i][0] > 0 ? '+' : ''}${T.SALES[i][3] - T.SALES[i][0]})`).join(', ')}</div>`],
          ['Crossings', `<div class="calc">mpg–weight ${cr[0]} (r = ${r.toFixed(2)}), horsepower–weight ${cr[1]}, mpg–year ${cr[2]} of 28 pairs</div>`]
        ],
        result: '<p>Bars sorted by value for comparison, indexed lines for growth, a reordered heatmap for the overview, parallel coordinates for the cars.</p>',
        interpret: 'Every idiom follows from the keys and values plus the task — and good ordering makes the answer visible.',
        tryit: ['Which idiom for 3 quantitative values and no keys, task “pairwise correlation”?', `<div class="calc"><span class="hl">${T.recommend(0, 3, 'correlation')}</span></div>`],
        verify: { ord, ix: ix.map(rw => rw[3]), cr, r, re: T.reorder(), tot: T.ORDERS.map(T.totalCrossings) }
      };
    },
    H: {
      tables: [
        { title: 'Idioms by keys and values', head: ['Idiom', 'Keys', 'Values', 'Marks', 'Channels', 'Task'], rows: VCS.tabular.IDIOMS.map(r => r.map(String)) },
        { title: 'Region layout', head: ['Layout', 'Problem'], rows: [['Separated only', 'Size comparisons hard'], ['Separated + aligned', 'Rank hard (what is 4th?)'], ['Separated + aligned + ordered', 'Best case']] }
      ],
      choose: { options: ['Bar chart', 'Line chart', 'Heatmap'], questions: [['Sales by product category', [3, 0, 0], [1, 0, 0], 'Categorical key.'], ['Temperature by month', [1, 3, 0], [0, 1, 0], 'Ordered key, trend.'], ['Gene × condition expression', [0, 0, 3], [0, 0, 1], 'Two keys.']] }
    },
    I: {
      adv: [['Systematic choice', 'Keys and values decide.'], ['Accurate channels', 'Length and position.'], ['Scales', 'Heatmaps to a million cells.'], ['Multivariate', 'Parallel coordinates.']],
      dis: [['Stacked segments', 'Unaligned.'], ['Parallel coordinates', 'Need training; axis order matters.'], ['Heatmap colour', 'Few levels.']],
      lim: [['Overplotting', 'Scatterplots of many points.'], ['Radial idioms', 'Less accurate.'], ['Dual axes', 'Easy to mislead.']],
      apps: [['Dashboards', ''], ['Genomics heatmaps', ''], ['Multivariate exploration', ''], ['Project planning (Gantt)', '']]
    },
    J: {
      defs: [['Key attribute', `An ${kw('independent attribute')} used as a unique index to look up items.`], ['Heatmap', `A two-key idiom: a ${kw('matrix of cells coloured by a quantitative value')}.`], ['Parallel coordinates', `Each attribute on a ${kw('parallel axis')}, each item a polyline across them.`]],
      two: [['Bar or line for months?', `<p>${kw('Line')} — ordered key.</p>`], ['Why sort bars?', `<p>Makes ${kw('rank')} visible.</p>`], ['What do many crossings mean?', `<p>${kw('Negative correlation')} between adjacent axes.</p>`]],
      five: [['Describe the bar chart idiom by data, marks, channels, task and scalability.', '<p>1 categorical key, 1 quantitative value; line marks; length, separated/aligned/ordered regions; compare/lookup; dozens–hundreds of bars.</p>'], ['Compare stacked bars and heatmaps for two-key data.', '<p>Stacked: part-to-whole, length + hue, only bottom aligned. Heatmap: colour, overview, clusters, scales larger.</p>']],
      ten: [['For a multi-attribute dataset, design and justify a set of views (bars, lines, heatmap, parallel coordinates) for given tasks.', '<p>Count keys/values; match tasks; marks and channels; ordering; scalability; derived attributes such as indices.</p>']],
      numerical: [['Value 40 in 2020, 50 in 2021. Index (2020 = 100)?', '<div class="calc"><span class="hl">125</span></div>'], ['Pie with shares 25% and 75%: angle of the smaller slice?', '<div class="calc"><span class="hl">90°</span></div>']],
      marks: '<ul class="mb-0"><li>Keys/values classification: 2.</li><li>Idiom description: 4.</li><li>Choice and justification: 4.</li></ul>',
      keywords: ['key', 'value', 'scatterplot', 'bar chart', 'line chart', 'separate align order', 'indexed', 'slopegraph', 'heatmap', 'stacked bar', 'SPLOM', 'parallel coordinates', 'pie', 'coxcomb']
    },
    K: [
      { t: 'mcq', q: 'Two categorical keys and one quantitative value suggest…', o: ['Heatmap', 'Scatterplot', 'Line chart', 'Parallel coordinates'], a: 0, why: 'Two keys → matrix.', no: [null, '0 keys.', '1 ordered key.', 'Many values.'] },
      { t: 'tf', q: 'True or false: a line chart is appropriate for a categorical key like “product type”.', a: false, why: 'Lines imply a trend — violates expressiveness.' },
      { t: 'num', q: 'Sales 30 in Q1, 22 in Q4. Q4 index with Q1 = 100? (1 d.p.)', a: 73.3, tol: 0.05, why: '22/30 × 100.' },
      { t: 'fill', q: 'Regions should be separated, aligned and ____.', a: ['ordered'], why: 'Order shows rank.' },
      { t: 'mcq', q: 'In parallel coordinates, many crossings between two adjacent axes indicate…', o: ['Negative correlation', 'Positive correlation', 'No data', 'Outliers only'], a: 0, why: 'Discordant pairs cross.', no: [null, 'Would be parallel.', 'No.', 'Not necessarily.'] },
      { t: 'scn', q: 'A manager wants to compare 12 products’ market shares precisely. Best idiom?', o: ['Bar chart sorted by share', '12-slice pie chart', '3D pie', 'Radar chart'], a: 0, why: 'Aligned length.', no: [null, 'Angles hard to compare.', 'Distorted.', 'Not cyclic.'] },
      { t: 'match', q: 'Match.', o: [['Scatterplot', '0 keys, 2 values'], ['Bar chart', '1 key, 1 value'], ['Heatmap', '2 keys, 1 value'], ['Parallel coordinates', 'many values']], why: 'Keys/values.' },
      { t: 'num', q: 'Four items are ordered A<B<C<D on axis 1 and D<C<B<A on axis 2. How many crossings?', a: 6, tol: 0, why: 'All 4·3/2 pairs are discordant.' },
      { t: 'tf', q: 'True or false: in a stacked bar chart every segment is aligned to a common baseline.', a: false, why: 'Only the bottom segment.' },
      { t: 'order', q: 'Order these one-key layouts from worst to best for comparing values.', o: ['Separated only', 'Separated and aligned', 'Separated, aligned and ordered'], why: 'Alignment helps length comparison; ordering shows rank.' },
      { t: 'mcq', q: 'Radar charts are best reserved for…', o: ['Cyclic data', 'Part-to-whole', 'Two keys', 'Trends over years'], a: 0, why: 'Munzner: avoid unless cyclic.', no: [null, 'Use bars or pie.', 'Heatmap.', 'Line chart.'] }
    ],
    L: { scenario: 'Explain how to choose a chart for tabular data.', model: '<p>“I first separate <b>keys</b> — independent attributes that index items — from <b>values</b>. With <b>no keys</b>, two quantitative values go in a <b>scatterplot</b>. With <b>one key</b>, each item gets a region; regions should be <b>separated, aligned and ordered</b>: a <b>bar chart</b> for a categorical key, sorted by value; a <b>line chart</b> for an ordered key, or an <b>indexed</b> line chart for relative change. With <b>two keys</b>, a <b>heatmap</b> — reordered to reveal clusters — or a <b>stacked bar chart</b> for part-to-whole, remembering only the bottom segment is aligned. With <b>many values</b>, a <b>SPLOM</b> or <b>parallel coordinates</b>, where crossings between adjacent axes reveal negative correlation and axis order matters. I avoid pies with many slices and radar charts unless the data is cyclic, and I never crop a bar axis.”</p>', checklist: ['Keys vs values', '0 keys: scatterplot', '1 key: bar/line', 'Separate, align, order', '2 keys: heatmap/stacked', 'Many values', 'Crossings', 'Radial caveats'] },
    M: {
      myths: [['Pie charts are best for shares.', 'Aligned bars are more accurate.', ''], ['Lines are fine for any key.', 'Only ordered keys.', ''], ['Alphabetical order is neutral.', 'It hides rank.', ''], ['Parallel coordinates show every correlation.', 'Only between adjacent axes.', ''], ['Stacked bars compare every segment well.', 'Only the bottom one is aligned.', '']],
      sheet: { def: 'Idioms for tables, chosen by keys and values.', flow: 'count keys/values → idiom family → separate, align, order → extra channels → scalability', points: ['0 keys: scatterplot.', '1 key: bar (categorical), line (ordered).', '2 keys: heatmap, stacked bar.', 'Many: SPLOM, parallel coordinates.', 'Crossings = discordant pairs.'], keywords: ['keys', 'values', 'bar', 'heatmap', 'parallel coordinates'], formula: 'index = 100·v/v₀' }
    }
  });
})();
