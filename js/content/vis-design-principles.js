/* VisualCS content — visualisation design principles: Tufte's data-ink ratio, chartjunk, data density, small multiples, the lie factor and the six principles of graphical integrity; Munzner's rules of thumb (no unjustified 3D, eyes beat memory, overview first, function before form); accessibility; and van Wijk's economic model of the value of visualisation (sections A–M). Simulation: js/viz/vis-design-principles.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Lie factor = size of effect shown in the graphic ÷ size of effect in the data, effect = |second − first| / first. */
  function lieFactor(d0, d1, g0, g1) { const ed = Math.abs(d1 - d0) / d0, eg = Math.abs(g1 - g0) / g0; return { ed, eg, lf: eg / ed, distorted: eg / ed > 1.05 || eg / ed < 0.95 }; }
  /* Tufte's fuel-economy example: standards rise from 18 to 27.5 mpg while the drawn lines grow from 0.6 to 5.3 inches. */
  const FUEL = { d0: 18, d1: 27.5, g0: 0.6, g1: 5.3 };
  /** Truncated bar axis: bar heights measured from the baseline instead of zero. */
  const truncated = (a, b, base) => lieFactor(a, b, a - base, b - base);
  /** Area-encoded icon whose width and height both scale with the value: the graphic effect is squared. */
  const icon2D = (a, b) => lieFactor(a, b, a * a, b * b);
  /* An ink inventory for a decorated bar chart (arbitrary ink units). */
  const INK = [['bars', 40, 'data'], ['value labels', 8, 'data'], ['axis line', 6, 'non-data'], ['tick labels', 6, 'non-data'], ['heavy gridlines', 24, 'non-data'], ['border box', 10, 'non-data'], ['3D side faces', 18, 'non-data'], ['background fill', 30, 'non-data']];
  /* Tufte's mantra applied step by step: what is erased (or replaced) at each step. */
  const ERASE = [[], ['background fill'], ['background fill', '3D side faces'], ['background fill', '3D side faces', 'border box'], ['background fill', '3D side faces', 'border box', 'heavy gridlines']];
  function inkRatio(erased = [], lightGrid = false) { const kept = INK.filter(e => !erased.includes(e[0])), extra = lightGrid ? 4 : 0, data = kept.filter(e => e[2] === 'data').reduce((s, e) => s + e[1], 0), total = kept.reduce((s, e) => s + e[1], 0) + extra; return { data, total, ratio: data / total, kept }; }
  /** Data density = number of entries in the data matrix ÷ area of the data graphic. */
  const density = (numbers, area) => numbers / area;
  /** van Wijk: profit F = nm(W(ΔK) − Cs − kCe) − Ci − nCu. */
  function vanWijk({ n, m, k, W, Ci, Cu, Cs, Ce }) { const C = Ci + n * Cu + n * m * Cs + n * m * k * Ce, G = n * m * W; return { C, G, F: G - C }; }
  /** Smallest number of users for which the method breaks even. */
  function breakEven(p) { const per = p.m * (p.W - p.Cs - p.k * p.Ce) - p.Cu; return per <= 0 ? Infinity : Math.ceil(p.Ci / per); }
  const VW = { n: 50, m: 40, k: 10, W: 200, Ci: 100000, Cu: 500, Cs: 20, Ce: 3 };
  const INTEGRITY = ['Physical size on the graphic should be directly proportional to the numbers represented.', 'Use clear, detailed, thorough labelling; label important events in the data.', 'Show data variation, not design variation.', 'For time series of money, use deflated and standardised units.', 'The number of information-carrying dimensions should not exceed the dimensions in the data.', 'Do not quote data out of context.'];
  const RULES = [['No unjustified 3D', 'Depth is a weak channel; occlusion and perspective distort size; tilted text is unreadable. 3D is justified for shape tasks on 3D spatial data.'], ['No unjustified 2D', 'Laying out a network or list in 2D is only worth it if spatial position carries meaning.'], ['Eyes beat memory', 'Side-by-side views are better than animation or flipping between views.'], ['Resolution over immersion', 'Pixels on a desktop beat VR for most abstract data.'], ['Overview first, zoom and filter, details on demand', 'Shneiderman’s mantra.'], ['Responsiveness is required', 'Feedback in about 0.1 s for direct manipulation, 1 s for actions, 10 s before attention wanders.'], ['Function first, form next', 'Start with an effective design; make it beautiful afterwards.']];
  VCS.visdesign = { lieFactor, FUEL, truncated, icon2D, INK, ERASE, inkRatio, density, vanWijk, breakEven, VW, INTEGRITY, RULES };

  VCS.defineTopic('vis-design-principles', {
    tagline: '“Above all else show the data.” Measure honesty with the <b>lie factor</b> (Tufte’s fuel chart scores 14.8), measure economy with the <b>data-ink ratio</b>, avoid unjustified 3D, and judge whether a visualisation is worth building at all with <b>van Wijk’s</b> cost–benefit model.',
    A: {
      what: 'Edward Tufte’s principles (The Visual Display of Quantitative Information and later books) start from one rule: show the data. Data-ink is the non-erasable core of a graphic — the ink that would change if the data changed. The data-ink ratio = data-ink ÷ total ink used to print the graphic = 1 − the proportion of ink that can be erased without loss of data information. Tufte’s mantra: above all else show the data; maximise the data-ink ratio; erase non-data-ink; erase redundant data-ink; revise and edit. Chartjunk is decoration that carries no data: heavy grids, moiré hatching, 3D effects, background images, “ducks” (graphics whose decoration dominates). Data density = number of entries in the data matrix ÷ area of the data graphic; graphics are best for large data matrices — small datasets belong in tables or text — and high density is achieved with small multiples (the same chart repeated for each subset, on shared scales) and sparklines (word-sized graphics). Provide context and comparisons: benchmarks, history, peer groups. Graphical integrity: the lie factor = size of effect shown in the graphic ÷ size of effect in the data, where the size of an effect = |second − first| ÷ first. A lie factor between 0.95 and 1.05 is acceptable; Tufte’s New York Times fuel-economy chart — standards rising from 18 to 27.5 mpg (53%) drawn as lines growing from 0.6 to 5.3 inches (783%) — has a lie factor of 14.8. Common sources: truncated axes, scaling both width and height of an icon (the effect is squared), perspective, and nominal money over time. Tufte’s six principles of graphical integrity: (1) representation of numbers should be directly proportional to the quantities; (2) clear, detailed, thorough labelling; (3) show data variation, not design variation; (4) deflated, standardised units for money over time; (5) the number of information-carrying dimensions should not exceed the number of dimensions in the data; (6) do not quote data out of context. Munzner’s rules of thumb: no unjustified 3D (depth is a weak channel, occlusion hides data, perspective distorts all size channels, tilted text is illegible; 3D is justified when the task is shape perception of 3D spatial data); no unjustified 2D; eyes beat memory (juxtapose rather than animate); resolution over immersion; overview first, zoom and filter, details on demand; responsiveness is required (0.1 s, 1 s, 10 s latency classes); function first, form next. Accessibility: colour-blind-safe palettes (protanopia and deuteranopia reduce red–green discrimination, tritanopia blue–yellow), redundant encoding (shape as well as colour), alternative text and sufficient contrast. Checklists such as Evergreen and Emery’s data visualisation checklist turn these into rules on text (descriptive title, direct labels), arrangement (proportions accurate, data ordered intuitively), colour (consistent, emphasises the key point, colour-blind safe), lines (light or no gridlines) and overall message. Van Wijk’s “The Value of Visualization” takes an economic view: n users each run m sessions of k exploration steps. Costs are initial development Ci, per-user Cu (learning, installation), per-session Cs (preparing the data and initial view) and per-exploration-step Ce (perception and interaction). The gain is W(ΔK), the value of the knowledge gained per session. Profit F = nm(W(ΔK) − Cs − kCe) − Ci − nCu. A great visualisation “is used by many people, who use it routinely to obtain highly valuable knowledge, without having to spend time and money on hardware, software, and effort.” Knowledge gained depends on the image, the user’s prior knowledge and their perception and cognition; evaluation is hard because ΔK cannot be observed directly, users differ, and alternatives (a simple line graph, a table, an automatic method) may be cheaper.',
      why: 'Design principles are how charts are critiqued in reports, newsrooms and exams. The lie factor and data-ink ratio give numbers to argue with, the integrity principles explain why a chart misleads, and van Wijk’s model explains why so many clever visualisations are never used. Assignments ask exactly these: evaluate a chart against a checklist, compute a lie factor, explain van Wijk’s perspectives and the challenges of evaluation.',
      problem: 'Make graphics honest, economical and worth the user’s time.',
      where: 'Journalism style guides (Urban Institute, The Economist), business reporting, scientific figures, dashboard reviews, research evaluation.',
      happens: 'Draw the data → erase non-data ink → check proportionality (lie factor ≈ 1) → add context and labels → test colour accessibility → judge whether the gain to users exceeds the costs.',
      model: '<b>Editing a speech:</b> cut every word that does not carry meaning (non-data ink), never exaggerate the numbers (lie factor), give the audience a comparison so they know whether a number is big (context), and ask whether the speech is worth the audience’s time at all (van Wijk).',
      outcomes: ['Compute and interpret the data-ink ratio and data density.', 'Compute a lie factor and recognise distortion sources.', 'State Tufte’s six principles of graphical integrity.', 'Apply Munzner’s rules of thumb, especially no unjustified 3D.', 'Use van Wijk’s model to reason about the value of a visualisation.']
    },
    B: {
      title: 'Fixing a quarterly report chart',
      story: 'A bank’s report shows two bars: profit up from 50 to 55 million. The y-axis starts at 45, so the bars are drawn 5 and 10 units high — the graphic doubles (100%) while the data grew 10%: a lie factor of 10. Next page, growth is shown with money-bag icons scaled in both width and height; a 50% increase becomes a 125% increase in area, lie factor 2.5. The decorated bar chart on page three has a gradient background, 3D side faces, a heavy border and thick gridlines: of 142 ink units only 48 are data, a ratio of 0.34. The analyst erases the background (0.43), the 3D faces (0.51), the border (0.57) and replaces the gridlines with faint ones (0.75), starts the axis at zero, uses inflation-adjusted figures, and adds last year’s values as context. Finally the team asks van Wijk’s question about the interactive dashboard they plan to build: with 50 analysts using it 40 times each, it returns a profit of 175 000 — but with only 3 users it would never repay its 100 000 development cost.',
      life: [['✂️', 'Editing a speech', 'Erase non-data ink.'], ['🦆', 'The duck building', 'Decoration as structure.'], ['📏', 'A ruler that starts at 45', 'Truncated axis.'], ['💰', 'Money bags that grow both ways', 'Squared effect.'], ['🧾', 'Is it worth building?', 'Van Wijk.']],
      tech: [['Data-ink ratio', 'data ink / total ink', ''], ['Lie factor', 'effect shown / effect in data', ''], ['Data density', 'entries / area', ''], ['Integrity', 'Six principles', ''], ['Van Wijk', 'F = nm(W − Cs − kCe) − Ci − nCu', '']],
      map: [['Unneeded words', 'Non-data ink', ''], ['Exaggeration', 'Lie factor > 1', ''], ['Comparison with last year', 'Context', ''], ['Audience time', 'Costs Cu, Cs, Ce', '']],
      reality: 'Many newsroom style guides require bar charts to start at zero and money over time to be inflation-adjusted — principles 1 and 4.'
    },
    C: {
      intro: 'Three ratios and one profit equation.',
      math: `<div class="formula">data-ink ratio = data-ink / total ink &nbsp;&nbsp; lie factor = (effect shown in graphic) / (effect in data), effect = |x₁ − x₀| / x₀ &nbsp;&nbsp; data density = entries / area</div>
        <div class="formula" style="font-size:1rem">van Wijk: C = Ci + nCu + nmCs + nmkCe &nbsp;&nbsp; G = nm·W(ΔK) &nbsp;&nbsp; F = G − C = nm(W(ΔK) − Cs − kCe) − Ci − nCu</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Van Wijk’s model of visualisation', desc: 'Data D and specification S produce an image I; perception P turns it into knowledge K; exploration E changes S. Costs at each stage are weighed against the value of knowledge gained.',
        nodes: [['d', 10, 70, 120, 56, 'Data D', '', 'slate'], ['v', 180, 70, 160, 56, 'Visualise V', 'image I(t)', 'blue'], ['p', 390, 70, 170, 56, 'Perceive P', 'ΔK', 'amber'], ['k', 610, 70, 150, 56, 'Knowledge K', 'value W', 'green'], ['e', 390, 150, 170, 44, 'Explore E', 'adjust S', 'purple'], ['f', 810, 70, 280, 56, 'Profit F = G − C', 'n, m, k, Ci, Cu, Cs, Ce', 'red']],
        edges: [['d', 'v', ''], ['v', 'p', ''], ['p', 'k', ''], ['k', 'e', ''], ['e', 'v', 'S'], ['k', 'f', '']]
      },
      legend: [['blue', 'Image'], ['amber', 'Perception'], ['green', 'Knowledge'], ['purple', 'Interaction'], ['red', 'Value']]
    },
    D: {
      intro: 'Measure Tufte’s fuel-economy lie factor, see how a truncated axis inflates a change, erase chartjunk step by step while the data-ink ratio climbs, and play with van Wijk’s profit model.',
      whatif: 'Move the axis baseline towards the data and watch the lie factor explode. Reduce the number of users until the dashboard stops paying for itself.',
      reality: 'Ink units for the decorated chart are illustrative; the fuel-economy figures are Tufte’s.'
    },
    E: [
      ['Show the data', 'The core principle.', 'Focus on content.', 'Data-ink', 'Graphic', 'Ratio', 'Erase.'],
      ['Erase chartjunk', 'Non-data and redundant ink.', 'Clarity.', 'Mantra', 'Chart', 'Cleaner chart', 'Density.'],
      ['Data density', 'Small multiples, sparklines.', 'Show more in less space.', 'Entries / area', 'Data matrix', 'Dense graphic', 'Integrity.'],
      ['Graphical integrity', 'Lie factor and six principles.', 'Honesty.', 'Lie factor ≈ 1', 'Graphic', 'Faithful chart', 'Rules of thumb.'],
      ['Rules of thumb', 'No unjustified 3D, eyes beat memory.', 'Avoid common traps.', 'Munzner', 'Design', 'Better design', 'Value.'],
      ['Value of visualisation', 'Van Wijk’s economic model.', 'Decide what to build.', 'F = G − C', 'Costs, gain', 'Profit', 'Done.']
    ],
    F: [
      { term: 'Data-ink ratio', alias: ['data-ink', 'data ink', 'data-ink ratio', 'data ink ratio', 'non-data ink', 'redundant data-ink'], def: 'Data-ink ÷ total ink used in the graphic.', purpose: 'Measure economy.', how: 'Erase non-data ink and redundant data-ink.', example: '48/142 = 0.34 → 0.75 after editing.', related: 'Chartjunk', deep: '<p>Tufte’s mantra: show the data, maximise the ratio, erase, revise.</p>' },
      { term: 'Chartjunk', alias: ['chartjunk', 'chart junk', 'duck', 'moire', 'decoration', 'embellishment'], def: 'Visual elements that carry no data: heavy grids, moiré, 3D effects, decorative images.', purpose: 'Recognise clutter.', how: 'Remove or lighten.', example: 'Gradient background and 3D bars.', related: 'Data-ink ratio', deep: '<p>Some studies find memorable embellishment helps recall, but never at the cost of accuracy.</p>' },
      { term: 'Data density', alias: ['data density', 'small multiples', 'sparklines', 'sparkline', 'data matrix'], def: 'Entries in the data matrix ÷ area of the graphic.', purpose: 'Use space well.', how: 'Small multiples on shared scales; sparklines.', example: '0.15 vs 181 numbers per square inch.', related: 'Faceting', deep: '<p>Small data belongs in a table or a sentence.</p>' },
      { term: 'Lie factor', alias: ['lie factor', 'graphical integrity', 'distortion', 'truncated axis', 'misleading'], def: 'Effect shown in the graphic ÷ effect in the data.', purpose: 'Quantify distortion.', how: 'Effect = |x₁ − x₀| / x₀ for both; acceptable 0.95–1.05.', example: 'Fuel chart: 7.83 / 0.528 = 14.8.', related: 'Six integrity principles', deep: '<p>Scaling an icon in two dimensions squares the effect.</p>' },
      { term: 'Principles of graphical integrity', alias: ['integrity principles', 'six principles', 'deflated', 'standardised units', 'out of context'], def: 'Tufte’s six rules for honest graphics.', purpose: 'Prevent misleading charts.', how: 'Proportional, labelled, data variation, deflated money, dimensions ≤ data, context.', example: 'Inflation-adjusted salaries.', related: 'Lie factor', deep: '<p>Principle 5 forbids 3D bars for 1D data.</p>' },
      { term: 'Rules of thumb', alias: ['no unjustified 3d', '3d', 'eyes beat memory', 'resolution over immersion', 'function first form next', 'responsiveness', 'occlusion', 'perspective distortion'], def: 'Munzner’s guidelines for visual design.', purpose: 'Avoid common traps.', how: 'Prefer 2D planes, juxtaposed views, overviews, fast feedback.', example: '3D bar chart → 2D bars.', related: 'Shneiderman’s mantra', deep: '<p>3D is justified for shape perception of 3D spatial data, such as medical volumes.</p>' },
      { term: 'Van Wijk’s value model', alias: ['van wijk', 'value of visualization', 'value of visualisation', 'economic model', 'knowledge gain', 'w(k)'], def: 'Profit F = nm(W(ΔK) − Cs − kCe) − Ci − nCu.', purpose: 'Judge whether a visualisation is worthwhile.', how: 'Many users, frequent use, valuable knowledge, low costs.', example: '50 users × 40 sessions → F = 175 000.', related: 'Evaluation', deep: '<p>ΔK depends on the image, prior knowledge and perception; it is hard to measure.</p>' }
    ],
    G: function () {
      const D = VCS.visdesign, f = D.lieFactor(D.FUEL.d0, D.FUEL.d1, D.FUEL.g0, D.FUEL.g1), t = D.truncated(50, 55, 45), ic = D.icon2D(1, 1.5), r0 = D.inkRatio(), r4 = D.inkRatio(D.ERASE[4], true), v = D.vanWijk(D.VW);
      return {
        intro: 'The quarterly report: three distortions, one cluttered chart and a dashboard proposal.',
        steps: [
          ['Fuel-economy chart', `<div class="calc">data effect = (27.5 − 18)/18 = ${f.ed.toFixed(3)}\ngraphic effect = (5.3 − 0.6)/0.6 = ${f.eg.toFixed(3)}\nlie factor = <span class="hl">${f.lf.toFixed(1)}</span></div>`],
          ['Truncated axis', `<div class="calc">data 50 → 55: ${(t.ed * 100).toFixed(0)}%; bars from 45: 5 → 10: ${(t.eg * 100).toFixed(0)}%\nlie factor = <span class="hl">${t.lf.toFixed(0)}</span></div>`],
          ['2D icon', `<div class="calc">value ×1.5, area ×2.25 → effect ${(ic.eg * 100).toFixed(0)}% vs ${(ic.ed * 100).toFixed(0)}% → lie factor ${ic.lf.toFixed(1)}</div>`],
          ['Data-ink ratio', `<div class="calc">before: ${r0.data}/${r0.total} = ${r0.ratio.toFixed(2)}\nafter erasing background, 3D, border and using faint gridlines: ${r4.data}/${r4.total} = <span class="hl">${r4.ratio.toFixed(2)}</span></div>`],
          ['Van Wijk', `<div class="calc">C = 100000 + 50·500 + 50·40·20 + 50·40·10·3 = ${v.C}\nG = 50·40·200 = ${v.G}\nF = <span class="hl">${v.F}</span>; break-even at n = ${D.breakEven(D.VW)} users</div>`]
        ],
        result: '<p>An honest, uncluttered chart — and a dashboard worth building only for a large enough user base.</p>',
        interpret: 'Both the lie factor and van Wijk’s profit turn subjective judgements into numbers that can be argued over.',
        tryit: ['With only 3 users, what is F?', `<div class="calc">F = ${D.vanWijk({ ...D.VW, n: 3 }).F} — a loss</div>`],
        verify: { fuel: f.lf, trunc: t.lf, icon: ic.lf, r0: r0.ratio, r4: r4.ratio, F: v.F, be: D.breakEven(D.VW), F3: D.vanWijk({ ...D.VW, n: 3 }).F }
      };
    },
    H: {
      tables: [
        { title: 'Sources of distortion', head: ['Source', 'Effect', 'Fix'], rows: [['Truncated bar axis', 'Small change looks large', 'Start bars at zero'], ['Icon scaled in 2D', 'Effect squared', 'Scale area or use bars'], ['3D perspective', 'Near items look bigger', '2D'], ['Nominal money over time', 'Inflation looks like growth', 'Deflate'], ['Missing context', 'Can’t judge size', 'Benchmarks, history']] },
        { title: 'Van Wijk cost terms', head: ['Term', 'Meaning', 'Scales with'], rows: [['Ci', 'Initial development', 'once'], ['Cu', 'Per user: learning, installing', 'n'], ['Cs', 'Per session: data preparation', 'n·m'], ['Ce', 'Per exploration step: perception, interaction', 'n·m·k']] }
      ],
      choose: { options: ['Erase non-data ink', 'Fix integrity', 'Reconsider value'], questions: [['3D shaded bars with a gradient background', [3, 1, 0], [1, 0, 0], 'Chartjunk.'], ['Y-axis starts at 45 for bars', [0, 3, 0], [0, 1, 0], 'Lie factor.'], ['A complex tool that only one person will use once', [0, 0, 3], [0, 0, 1], 'F < 0.']] }
    },
    I: {
      adv: [['Quantified critique', 'Lie factor, data-ink.'], ['Honesty', 'Integrity principles.'], ['Clarity', 'Less clutter.'], ['Decision support', 'Van Wijk.']],
      dis: [['Minimalism can go too far', 'Some context ink helps.'], ['Ink counts are rough', 'Subjective.'], ['W(ΔK) is hard to measure', 'Value is subjective.']],
      lim: [['Engagement', 'Embellishment may aid memory.'], ['Audience', 'Experts vs public.'], ['Homogeneous users', 'Van Wijk simplifies.']],
      apps: [['Newsroom style guides', ''], ['Report reviews', ''], ['Dashboard proposals', ''], ['Teaching critique', '']]
    },
    J: {
      defs: [['Data-ink ratio', `${kw('Data-ink ÷ total ink')} used to print a graphic.`], ['Lie factor', `${kw('Size of effect shown in the graphic ÷ size of effect in the data')}.`], ['Van Wijk profit', `${kw('F = nm(W(ΔK) − Cs − kCe) − Ci − nCu')}.`]],
      two: [['Acceptable lie factor range?', `<p>${kw('0.95 to 1.05')}.</p>`], ['When is 3D justified?', `<p>For ${kw('shape perception')} of 3D spatial data.</p>`], ['What is a small multiple?', `<p>The same chart repeated per subset on ${kw('shared scales')}.</p>`]],
      five: [['State Tufte’s six principles of graphical integrity.', '<p>Proportional; labelled; data not design variation; deflated money; dimensions ≤ data; context.</p>'], ['Explain van Wijk’s cost terms.', '<p>Ci development; Cu per user; Cs per session; Ce per exploration step; gain W(ΔK) per session.</p>']],
      ten: [['Critique a misleading infographic using Tufte and Munzner, compute its lie factor and propose a redesign.', '<p>Identify chartjunk and distortions, compute effects, apply integrity principles, redesign in 2D with context and accessible colour.</p>']],
      numerical: [['Data 20 → 25, graphic 2 → 4. Lie factor?', '<div class="calc">1.0 / 0.25 = <span class="hl">4</span></div>'], ['Data-ink 30 of 120 units. Ratio?', '<div class="calc"><span class="hl">0.25</span></div>']],
      marks: '<ul class="mb-0"><li>Data-ink and density: 3.</li><li>Integrity and lie factor: 4.</li><li>Value of visualisation: 3.</li></ul>',
      keywords: ['data-ink ratio', 'chartjunk', 'data density', 'small multiples', 'lie factor', 'graphical integrity', 'no unjustified 3D', 'eyes beat memory', 'van Wijk', 'value of visualisation']
    },
    K: [
      { t: 'num', q: 'Data rises 10 → 12; bars drawn 1 cm → 3 cm. Lie factor?', a: 10, tol: 0.01, why: '2.0 / 0.2.' },
      { t: 'mcq', q: 'Which raises the data-ink ratio?', o: ['Removing a gradient background', 'Adding 3D side faces', 'Thicker gridlines', 'A decorative border'], a: 0, why: 'Erases non-data ink.', no: [null, 'Adds non-data ink.', 'Adds.', 'Adds.'] },
      { t: 'tf', q: 'True or false: a lie factor of 1.2 indicates substantial distortion.', a: true, why: 'Outside 0.95–1.05.' },
      { t: 'fill', q: 'Repeating the same chart for each subset on shared scales is called small ____.', a: ['multiples'], why: 'Small multiples.' },
      { t: 'mcq', q: 'In van Wijk’s model, which cost is paid once per exploration step?', o: ['Ci', 'Cu', 'Cs', 'Ce'], a: 3, why: 'Perception and exploration.', no: ['Development.', 'Per user.', 'Per session.', null] },
      { t: 'scn', q: 'A chart shows salaries from 1990 to 2020 in nominal rupees. Which integrity principle is broken?', o: ['Use deflated, standardised money units', 'Do not exceed the data’s dimensions', 'Label thoroughly', 'Proportional representation'], a: 0, why: 'Principle 4.', no: [null, 'Not dimensions.', 'Not labels.', 'Not size.'] },
      { t: 'match', q: 'Match.', o: [['Lie factor', 'Effect shown / effect in data'], ['Data-ink ratio', 'Data-ink / total ink'], ['Data density', 'Entries / area'], ['Van Wijk', 'F = G − C']], why: 'Definitions.' },
      { t: 'num', q: 'An icon’s width and height both double for a value that doubles. Lie factor?', a: 3, tol: 0.01, why: 'Area ×4: effect 3 vs 1.' },
      { t: 'tf', q: 'True or false: Munzner says animation is usually better than side-by-side views for comparison.', a: false, why: 'Eyes beat memory.' },
      { t: 'order', q: 'Order Tufte’s mantra.', o: ['Above all else show the data', 'Maximise the data-ink ratio', 'Erase non-data-ink', 'Erase redundant data-ink', 'Revise and edit'], why: 'Tufte.' }
    ],
    L: { scenario: 'Explain how to judge whether a visualisation is good.', model: '<p>“First, <b>does it show the data</b>? Tufte’s <b>data-ink ratio</b> — data-ink over total ink — should be high, so I erase <b>chartjunk</b> such as heavy gridlines and 3D effects. Second, is it <b>honest</b>? The <b>lie factor</b>, the effect shown in the graphic over the effect in the data, should be between 0.95 and 1.05; truncated axes and icons scaled in two dimensions break this, and Tufte’s six <b>integrity principles</b> — proportional size, labelling, data not design variation, deflated money, dimensions no more than the data, context — keep it honest. Third, <b>Munzner’s rules of thumb</b>: no unjustified 3D, eyes beat memory, overview first. Fourth, accessibility — colour-blind-safe palettes and contrast. Finally <b>van Wijk</b> asks whether it is worth it: profit F = nm(W(ΔK) − Cs − kCe) − Ci − nCu, so a great visualisation is used by many people, routinely, to gain valuable knowledge at low cost.”</p>', checklist: ['Show the data', 'Data-ink ratio', 'Chartjunk', 'Lie factor', 'Integrity principles', 'No unjustified 3D', 'Accessibility', 'Van Wijk model'] },
    M: {
      myths: [['More decoration makes a chart more engaging and so better.', 'Decoration must not cost accuracy.', ''], ['Bar axes can start anywhere.', 'Bars encode length from zero.', ''], ['3D looks more professional.', 'It distorts and occludes.', ''], ['Scaling an icon by the value is fair.', 'Scaling both dimensions squares the effect.', ''], ['Any insightful visualisation is valuable.', 'Value depends on users, frequency and costs.', '']],
      sheet: { def: 'Principles for honest, economical and worthwhile graphics.', flow: 'show data → erase junk → check lie factor → add context → accessibility → value', points: ['Data-ink / total ink.', 'Lie factor 0.95–1.05.', 'Six integrity principles.', 'No unjustified 3D.', 'F = nm(W − Cs − kCe) − Ci − nCu.'], keywords: ['data-ink', 'lie factor', 'integrity', 'small multiples', 'van Wijk'], formula: 'LF = effect shown / effect in data' }
    }
  });
})();
