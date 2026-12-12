/* VisualCS content — Data visualisation and dashboards: marks, channels, perception, chart choice (sections A–M). Simulation: js/viz/data-visualization.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Anscombe's quartet (1973): four datasets with near-identical summary statistics. */
  const ANSCOMBE = (() => {
    const x = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];
    return [
      { name: 'I', x, y: [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68] },
      { name: 'II', x, y: [9.14, 8.14, 8.74, 8.77, 9.26, 8.10, 6.13, 3.10, 9.13, 7.26, 4.74] },
      { name: 'III', x, y: [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73] },
      { name: 'IV', x: [8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8], y: [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.50, 5.56, 7.91, 6.89] }
    ];
  })();
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const svar = a => { const m = mean(a); return a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1); };
  function summary(d) {
    const mx = mean(d.x), my = mean(d.y), sxy = d.x.reduce((s, v, i) => s + (v - mx) * (d.y[i] - my), 0), sxx = d.x.reduce((s, v) => s + (v - mx) ** 2, 0), syy = d.y.reduce((s, v) => s + (v - my) ** 2, 0);
    const b = sxy / sxx; return { mx, my, vx: svar(d.x), vy: svar(d.y), r: sxy / Math.sqrt(sxx * syy), b, a: my - b * mx };
  }
  /** Channels ranked by accuracy for magnitude (Cleveland & McGill; Munzner). */
  const CHANNELS = [
    { id: 'position', name: 'Position on a common scale', rank: 1 },
    { id: 'length', name: 'Length (unaligned)', rank: 2 },
    { id: 'angle', name: 'Angle', rank: 3 },
    { id: 'area', name: 'Area', rank: 4 },
    { id: 'saturation', name: 'Colour saturation', rank: 5 }
  ];
  /** One trial per channel; ratios are fixed so every learner sees the same test. */
  const TRIALS = [0.47, 0.71, 0.33, 0.58, 0.26];
  /** Cleveland–McGill error score: log₂(|judged − true| + 1/8), both in percent. */
  const errScore = (guess, truth) => Math.log2(Math.abs(guess - truth * 100) + 0.125);
  const SALES = { products: ['Tea', 'Coffee', 'Juice', 'Water'], quarters: ['Q1', 'Q2', 'Q3', 'Q4'], data: [[42, 45, 47, 51], [38, 44, 52, 61], [25, 31, 40, 33], [30, 29, 31, 30]], ads: [[3, 41], [5, 47], [6, 55], [8, 58], [9, 66], [11, 70], [12, 77], [14, 79], [15, 88], [17, 90]] };
  const QUESTIONS = [
    { id: 'compare', q: 'Which product sold most in Q4?', good: 'bar', bad: 'pie', why: 'Bars share a common baseline, so lengths are compared by position — our most accurate channel. Pie slices of similar size force angle/area judgements.' },
    { id: 'trend', q: 'How did sales change over the year?', good: 'line', bad: 'table', why: 'A line chart encodes time on the x-axis and connects points so slopes are pre-attentive. A table makes you read and subtract numbers one by one.' },
    { id: 'share', q: 'What share of Q4 sales came from each product?', good: 'stack', bad: 'line', why: 'A 100% stacked bar shows parts of a whole on one aligned scale. A line chart of raw values hides the total.' },
    { id: 'relation', q: 'Does advertising spend relate to sales?', good: 'scatter', bad: 'twobars', why: 'A scatter plot puts both variables on position channels at once, so the trend is visible immediately. Two separate bar charts force you to match items by eye.' },
    { id: 'highlight', q: 'Show that Coffee overtook Tea in Q4.', good: 'focus', bad: 'rainbow', why: 'One saturated colour against grey uses pre-attentive hue to pull the eye to the point; a rainbow gives every bar equal weight, so nothing stands out.' }
  ];
  VCS.vis = { ANSCOMBE, summary, CHANNELS, TRIALS, errScore, SALES, QUESTIONS };

  VCS.defineTopic('data-visualization', {
    tagline: '“The purpose of visualisation is insight, not pictures.” Learn the grammar — <b>marks</b> and <b>channels</b> — why our eyes judge <b>position</b> far better than <b>angle</b> or <b>area</b>, why you must always plot (Anscombe’s quartet), and how to pick the right chart for the question.',
    A: {
      what: 'Visualisation is the use of visual representations of data to help people carry out tasks more effectively. Every chart is built from marks (points, lines, areas) whose appearance is controlled by visual channels (position, length, angle, area, colour hue and saturation, shape). Channels differ in how accurately people read magnitudes. Exploratory visualisation helps the analyst find patterns; explanatory visualisation communicates a finding to an audience. Dashboards combine several views for monitoring and decisions.',
      why: 'Humans have limited working memory but extremely fast visual perception. A good chart reveals trends, outliers and structure that summary statistics hide (Anscombe’s quartet) and communicates them in seconds.',
      problem: 'Choose encodings that let the audience answer their question quickly and correctly — without distortion.',
      where: 'Business dashboards, data journalism, exploratory data analysis, scientific papers, monitoring systems (operations, health), model diagnostics.',
      happens: 'Know the data (semantics and types) → define the task/question → choose marks and channels (most important variable on the most accurate channel) → pick the chart → design (labels, colour, decluttering, highlight) → add interactivity/dashboard layout → test with users.',
      model: '<b>Reading a map vs a phone book:</b> the same addresses, but on a map position instantly shows which places are near each other. Charts are maps of data — put the important comparison where the eye is most accurate.',
      outcomes: ['Explain marks, channels and pre-attentive attributes.', 'Rank channels by accuracy for quantitative data.', 'Use Anscombe’s quartet to justify plotting data.', 'Choose a chart for comparison, trend, composition, distribution and relationship questions.', 'Apply dashboard design principles (layout, highlight, interactivity).']
    },
    B: {
      title: 'The café owner’s monthly meeting',
      story: 'The owner has 5 minutes to decide what to stock next quarter. A spreadsheet of 48 numbers gets nowhere. A line chart shows coffee climbing all year; a bar chart sorted by Q4 sales shows coffee is now the top seller; a single orange bar among grey ones makes the point unmissable. Same data, three charts, one decision — because each chart was matched to a question.',
      life: [['📋', 'Spreadsheet of numbers', 'Raw data.'], ['❓', '“Which sells most?”', 'Task / question.'], ['📊', 'Bars on one baseline', 'Position channel.'], ['🟧', 'One orange bar', 'Pre-attentive highlight.'], ['🖥️', 'One screen with KPIs and charts', 'Dashboard.']],
      tech: [['Mark', 'Point, line, area', ''], ['Channel', 'Position, length, colour…', ''], ['Magnitude channel', 'How much', ''], ['Identity channel', 'What/where (hue, shape)', ''], ['Pre-attentive', 'Seen in < 250 ms', '']],
      map: [['Compare items', 'Bar chart', ''], ['Change over time', 'Line chart', ''], ['Parts of a whole', 'Stacked bar / few-slice pie', ''], ['Distribution', 'Histogram / box plot', ''], ['Relationship', 'Scatter plot', '']],
      reality: 'Most bad charts fail by using a weak channel (3-D pies, area bubbles) for the main comparison, truncating axes misleadingly, or using colour for decoration rather than meaning.'
    },
    C: {
      intro: 'Marks and channels, ranked by accuracy for quantitative values.',
      math: `<div class="formula">Magnitude channels (most → least accurate): position on common scale › position unaligned › length › angle/slope › area › depth/volume › colour luminance/saturation</div>
        <div class="formula" style="font-size:1rem">Identity channels: spatial region › hue › motion › shape &nbsp;&nbsp; Cleveland–McGill error: log₂(|judged − true| + 1/8)</div>`,
      diagram: {
        w: 1100, h: 240, title: 'From question to chart', desc: 'Start from the data semantics and types and the question to answer. Map the most important quantitative variable to the most accurate channel, usually position, then add secondary variables on weaker channels such as colour or size. Choose the chart idiom, design it with clear labels and a highlight, and combine views into a dashboard with interaction.',
        nodes: [['d', 20, 20, 170, 60, 'Know the data', 'semantics + types', 'slate'], ['q', 20, 150, 170, 60, 'Define the task', 'compare? trend? share?', 'slate'], ['m', 250, 85, 190, 64, 'Marks', 'point · line · area', 'blue'], ['c', 490, 85, 210, 64, 'Channels', 'position › length › angle › area', 'purple'], ['ch', 750, 20, 160, 60, 'Chart idiom', 'bar, line, scatter…', 'green'], ['ds', 750, 150, 160, 60, 'Design', 'labels, highlight', 'amber'], ['db', 950, 85, 130, 64, 'Dashboard', 'views + interaction', 'green']],
        edges: [['d', 'm', ''], ['q', 'm', ''], ['m', 'c', ''], ['c', 'ch', ''], ['c', 'ds', ''], ['ch', 'db', ''], ['ds', 'db', '']]
      },
      legend: [['purple', 'Encoding choice'], ['green', 'What the audience sees']]
    },
    D: {
      intro: 'Three experiments. <b>Anscombe’s quartet</b>: four datasets whose means, variances, correlation and regression line agree to two decimals — until you plot them. <b>Perception test</b>: for each channel, estimate what percentage the smaller mark is of the larger with the slider, then reveal your error; the last frame ranks the channels by <i>your</i> accuracy. <b>Chart for the question</b>: the same café sales answering five questions, a good chart beside a poor one.',
      whatif: 'In the perception test, compare your error on position vs area — most people are 2–4× worse on area and saturation. In Anscombe IV, one point determines the entire regression line.',
      reality: 'The channel ranking comes from controlled perception experiments (Cleveland & McGill 1984; Heer & Bostock 2010) summarised in Munzner’s Visualization Analysis and Design. Your personal ranking with five trials will be noisy.'
    },
    E: [
      ['Know the data', 'Semantics (what it means) and types (nominal, ordinal, quantitative; items, links).', 'Determines valid encodings.', 'Analyst', 'Dataset', 'Typed attributes', 'Task.'],
      ['Define the task', 'Compare, find trend, show composition, distribution or relationship; explore or explain.', 'The chart answers a question.', 'Designer', 'Audience need', 'Question', 'Encode.'],
      ['Choose marks and channels', 'Most important quantity → position; categories → hue/region.', 'Accuracy ranking.', 'Designer', 'Question', 'Encoding', 'Chart.'],
      ['Pick the chart idiom', 'Bar, line, stacked bar, histogram, box plot, scatter, map.', 'Familiar forms read fastest.', 'Designer', 'Encoding', 'Chart', 'Design.'],
      ['Design for perception', 'Clear titles/labels, honest axes, declutter, one pre-attentive highlight.', 'Guide attention.', 'Designer', 'Chart', 'Explanatory chart', 'Dashboard.'],
      ['Dashboard and interaction', 'Layout by importance, filters, drill-down, linked views; test with users.', 'Monitoring and decisions.', 'Team', 'Charts', 'Dashboard', 'Use.']
    ],
    F: [
      { term: 'Marks and channels', alias: ['marks', 'channels', 'visual channel', 'visual variable', 'encoding', 'visual encoding'], def: 'Marks are basic graphical elements (points, lines, areas); channels control their appearance (position, size, colour, shape…).', purpose: 'A vocabulary for designing and critiquing charts.', how: 'Map each attribute to a channel.', example: 'Scatter: point marks, x/y position channels, hue for category.', related: 'Channel ranking', deep: '<p>Magnitude channels show how much; identity channels show what or where.</p>' },
      { term: 'Channel effectiveness ranking', alias: ['effectiveness', 'channel ranking', 'cleveland mcgill', 'perception', 'accuracy'], def: 'People judge quantitative values most accurately by position on a common scale, then length, angle, area, and least by colour saturation.', purpose: 'Put the key comparison on the best channel.', how: 'Use bars/positions for the main quantity.', example: 'Bar chart beats pie for comparing similar values.', related: 'Pie charts', deep: '<p>Area judgements are compressed: people underestimate large areas (Stevens’ power law).</p>' },
      { term: 'Pre-attentive attributes', alias: ['pre-attentive', 'preattentive', 'pop out', 'highlight'], def: 'Visual properties (hue, size, orientation, motion…) processed in under ~250 ms, before focused attention.', purpose: 'Make the important item pop out.', how: 'One distinct colour among neutral greys.', example: 'Find the 9s faster when they are coloured.', related: 'Dashboard design', deep: '<p>Combining two pre-attentive features (conjunction) is no longer pre-attentive.</p>' },
      { term: 'Anscombe’s quartet', alias: ['anscombe', 'anscombe quartet', 'datasaurus', 'summary statistics'], def: 'Four datasets with the same mean, variance, correlation and regression line but completely different plots.', purpose: 'Shows why we must visualise, not just summarise.', how: 'Compute stats, then plot.', example: 'Simulation mode 1.', related: 'Descriptive statistics', deep: '<p>The “Datasaurus dozen” (2017) extends the idea to 13 datasets including a dinosaur.</p>' },
      { term: 'Exploratory vs explanatory', alias: ['exploratory', 'explanatory', 'storytelling', 'communication'], def: 'Exploratory: for the analyst, to find what is in the data. Explanatory: for an audience, to communicate a specific finding.', purpose: 'Different design goals.', how: 'Explore with many quick charts; explain with one polished chart.', example: 'Pair plots vs a highlighted bar chart in a report.', related: 'Dashboard', deep: '<p>Explanatory charts carry a message in the title (“Coffee overtook tea in Q4”).</p>' },
      { term: 'Chart selection', alias: ['bar chart', 'line chart', 'pie chart', 'scatter plot', 'stacked bar', 'histogram', 'chart type', 'chart choice'], def: 'Compare → bar; trend → line; composition → stacked bar/few-slice pie; distribution → histogram/box plot; relationship → scatter.', purpose: 'Match the idiom to the task.', how: 'Start from the question.', example: 'Simulation mode 3.', related: 'Descriptive statistics', deep: '<p>Sort bars by value unless the category order is meaningful.</p>' },
      { term: 'Dashboards and interactivity', alias: ['dashboard', 'kpi', 'interactivity', 'filter', 'drill down', 'linked views', 'brushing'], def: 'A dashboard arranges several views on one screen for monitoring or decisions; interaction (filter, drill-down, brushing) lets users ask follow-up questions.', purpose: 'At-a-glance monitoring.', how: 'Most important at top-left, consistent scales, few colours.', example: 'Sales KPIs + trend + breakdown.', related: 'Pre-attentive attributes', deep: '<p>Shneiderman’s mantra: overview first, zoom and filter, then details on demand.</p>' }
    ],
    G: function () {
      const V = VCS.vis, S = V.ANSCOMBE.map(V.summary), f = x => (Math.round(x * 100) / 100).toFixed(2);
      return {
        intro: 'Compute the summary statistics of Anscombe’s four datasets (11 points each), then decide which chart to use for three café questions.',
        steps: [
          ['Means', `<div class="calc">${S.map((s, i) => `${V.ANSCOMBE[i].name}: x̄ = ${f(s.mx)}, ȳ = ${f(s.my)}`).join('\n')}</div>`],
          ['Variances', `<div class="calc">${S.map((s, i) => `${V.ANSCOMBE[i].name}: s²x = ${f(s.vx)}, s²y = ${f(s.vy)}`).join('\n')}</div>`],
          ['Correlation and regression line', `<div class="calc">${S.map((s, i) => `${V.ANSCOMBE[i].name}: r = ${f(s.r)}, ŷ = ${f(s.a)} + ${f(s.b)}x`).join('\n')}</div>`],
          ['Charts for questions', '<div class="calc">“Which product sold most?” → sorted bar chart (position)\n“How did sales change?” → line chart (slope)\n“Does ad spend relate to sales?” → scatter plot (two positions)</div>']
        ],
        result: '<p>All four datasets have x̄ = 9, ȳ ≈ 7.50, s²x = 11, s²y ≈ 4.12, r ≈ 0.82 and ŷ ≈ 3.00 + 0.50x — yet I is a noisy line, II a curve, III a perfect line with one outlier and IV a vertical stack with one influential point.</p>',
        interpret: 'Identical statistics do not mean identical data. Plot first, then summarise — and when you present, choose the chart whose most accurate channel answers the audience’s question.',
        tryit: ['A manager wants to compare the market share of 9 brands with similar shares. Pie or bar?', '<p><b>Sorted bar chart</b> — 9 similar slices are hard to compare by angle/area; bars use aligned position.</p>']
      };
    },
    H: {
      tables: [
        { title: 'Chart for the question', head: ['Question type', 'Good choice', 'Avoid'], rows: [['Compare categories', 'Bar (sorted)', '3-D or many-slice pie'], ['Trend over time', 'Line', 'Pie, unordered bars'], ['Part-to-whole', 'Stacked/100% bar, ≤ 5-slice pie', 'Line'], ['Distribution', 'Histogram, box plot', 'Pie'], ['Relationship', 'Scatter', 'Two separate bar charts'], ['Many labels’ sizes', 'Bar; tag cloud only for rough impression', 'Pie']] },
        { title: 'Channel ranking (quantitative)', head: ['Rank', 'Channel', 'Typical chart'], rows: [['1', 'Position, common scale', 'Dot plot, bar, scatter'], ['2', 'Position, unaligned / length', 'Stacked bar segments'], ['3', 'Angle / slope', 'Pie, line slope'], ['4', 'Area', 'Bubble, treemap'], ['5', 'Saturation / luminance', 'Heat map']] }
      ],
      choose: { options: ['Bar chart', 'Line chart', 'Scatter plot'], questions: [['Monthly website visits over two years?', [1, 3, 0], [0, 1, 0], 'Trend.'], ['Revenue by region this quarter?', [3, 0, 0], [1, 0, 0], 'Comparison.'], ['Hours studied vs exam mark for 200 students?', [0, 0, 3], [0, 0, 1], 'Relationship.']] }
    },
    I: {
      adv: [['Speed', 'Insight in seconds.'], ['Reveals structure', 'Outliers, curves, clusters.'], ['Communicates', 'Non-experts understand.'], ['Interaction', 'Explore follow-up questions.']],
      dis: [['Can mislead', 'Truncated axes, 3-D.'], ['Design effort', 'Good charts take time.'], ['Overload', 'Too many views confuse.']],
      lim: [['Perception limits', 'Weak channels are inaccurate.'], ['Colour blindness', '~8% of men.'], ['Large data', 'Overplotting.']],
      apps: [['Dashboards', 'Sales, operations.'], ['EDA', 'Pair plots, histograms.'], ['Journalism', 'Explanatory charts.'], ['ML', 'Diagnostics, confusion matrices.']]
    },
    J: {
      defs: [['Visual channel', `A property that ${kw('controls the appearance of marks')} (position, length, colour…).`], ['Pre-attentive attribute', `A property the brain processes in ${kw('milliseconds')}, before attention.`], ['Dashboard', `${kw('Several views on one screen')} for monitoring and decisions.`]],
      two: [['Why prefer a bar chart to a pie chart?', `<p>Bars use ${kw('aligned position/length')}, the most accurate channels.</p>`], ['What does Anscombe’s quartet show?', `<p>${kw('Same statistics, different data')} — always plot.</p>`], ['Exploratory vs explanatory?', `<p>For ${kw('finding')} vs for ${kw('communicating')}.</p>`]],
      five: [['Rank visual channels and justify with an example.', '<p>Section C/H.</p>'], ['Choose charts for five business questions.', '<p>Section H table.</p>']],
      ten: [['Discuss principles of effective visualisation and dashboard design with examples.', '<p>Purpose → know the data → marks/channels → ranking → chart choice → pre-attentive highlight → dashboard layout/interaction → pitfalls.</p>']],
      numerical: [['True ratio 40%, you judged 55%. Cleveland–McGill error?', '<div class="calc">log₂(15 + 0.125) = <span class="hl">3.92</span></div>'], ['Anscombe I: r?', '<div class="calc"><span class="hl">0.82</span></div>']],
      marks: '<ul class="mb-0"><li>Correct terminology: 2.</li><li>Justified chart choice: 4.</li><li>Design principles: 2.</li><li>Example: 2.</li></ul>',
      keywords: ['marks', 'channels', 'position', 'pre-attentive', 'Anscombe', 'exploratory', 'explanatory', 'dashboard', 'bar chart', 'scatter plot']
    },
    K: [
      { t: 'mcq', q: 'Which channel is most accurate for quantitative values?', o: ['Area', 'Colour saturation', 'Position on a common scale', 'Angle'], a: 2, why: 'Top of the ranking.', no: ['Rank 4.', 'Rank 5.', null, 'Rank 3.'] },
      { t: 'tf', q: 'True or false: datasets with identical means, variances and correlation must look similar when plotted.', a: false, why: 'Anscombe’s quartet.' },
      { t: 'mcq', q: 'Best chart for change over time?', o: ['Pie', 'Line', 'Tag cloud', 'Table'], a: 1, why: 'Trend.', no: ['Composition.', null, 'Rough sizes.', 'Slow.'] },
      { t: 'fill', q: 'Properties the brain notices in milliseconds are called ____ attributes.', a: ['pre-attentive', 'preattentive'], why: 'Definition.' },
      { t: 'scn', q: 'A report shows 12 departments’ budgets as a 3-D pie. Best fix?', o: ['Add more colours', 'Sorted horizontal bar chart', 'Bigger pie', 'Add percentages to a 3-D pie'], a: 1, why: 'Position channel, many categories.', no: ['Worse.', null, 'Still angle/area.', 'Still distorted.'] },
      { t: 'mcq', q: 'Hue is best used for…', o: ['Exact quantities', 'Categories (identity)', 'Time', 'Ranking'], a: 1, why: 'Identity channel.', no: ['Poor magnitude.', null, 'Use position.', 'Use position.'] },
      { t: 'num', q: 'Anscombe’s datasets all have mean x equal to?', a: 9, tol: 0, why: 'Same x̄.' },
      { t: 'tf', q: 'True or false: an explanatory chart should usually highlight one message.', a: true, why: 'Guide the audience.' },
      { t: 'order', q: 'Order the visualisation design process.', o: ['Know the data', 'Define the question', 'Choose marks and channels', 'Pick the chart', 'Design and highlight'], why: 'Process.' },
      { t: 'match', q: 'Match question to chart.', o: [['Compare categories', 'Bar chart'], ['Trend', 'Line chart'], ['Relationship', 'Scatter plot'], ['Distribution', 'Histogram']], why: 'Section H.' },
      { t: 'mcq', q: 'Shneiderman’s mantra is…', o: ['Plot everything in 3-D', 'Overview first, zoom and filter, details on demand', 'Use as many colours as possible', 'Tables before charts'], a: 1, why: 'Interaction design.', no: ['No.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'A colleague’s slide uses a pie chart with 10 nearly equal slices to show which region sold most.', model: '<p>“Our eyes are bad at comparing <b>angles and areas</b> — ten similar slices all look the same. If the question is ‘which region sold most?’, use a <b>bar chart sorted by value</b>: every bar starts at the same baseline, so we compare <b>positions</b>, which we judge very accurately. Then colour the winning region and keep the rest grey — a <b>pre-attentive</b> highlight — and put the answer in the title. Same data, one-second insight.”</p>', checklist: ['Channel ranking', 'Bar vs pie', 'Common baseline', 'Pre-attentive highlight', 'Message title'] },
    M: {
      myths: [['Pie charts are always wrong.', 'Fine for 2–4 clearly different parts of a whole.', ''], ['More colour = better.', 'Colour should carry meaning.', ''], ['3-D looks more professional.', 'It distorts lengths and angles.', ''], ['Statistics are enough.', 'Anscombe: always plot.', ''], ['A dashboard should show everything.', 'Show what supports decisions.', '']],
      sheet: { def: 'Visualisation: visual encodings of data (marks + channels) to amplify cognition.', flow: 'Data → task → marks/channels → chart → design → dashboard', points: ['Position › length › angle › area › colour.', 'Hue for categories.', 'Plot before summarising.', 'Chart by question.', 'One highlight.'], keywords: ['marks', 'channels', 'pre-attentive', 'Anscombe', 'dashboard'], formula: 'error = log₂(|judged − true| + 1/8)' }
    }
  });
})();
