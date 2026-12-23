/* VisualCS content — visual perception for visualisation: System 1 and System 2, selective attention and limited visual working memory, preattentive features and popout versus conjunction search, Gestalt grouping principles, Stevens' power law of perceived magnitude, Weber's law and relative judgement, and luminance contrast (sections A–M). Simulation: js/viz/visual-perception.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Stevens' power law exponents (Munzner, after Stevens 1975). */
  const STEVENS = [['electric shock', 3.5], ['saturation', 1.7], ['length', 1.0], ['area', 0.7], ['depth', 0.67], ['brightness', 0.5]];
  const expOf = name => STEVENS.find(s => s[0] === name)[1];
  /** Perceived magnitude S = I^a (k = 1). */
  const perceived = (I, a) => Math.pow(I, a);
  /** Perceived ratio when the physical stimulus grows by factor r. */
  const perceivedRatio = (r, a) => Math.pow(r, a);
  /** Weber's law: a change is noticed when |ΔI| / I ≥ k (the Weber fraction). */
  const weber = (I, I2, k) => { const f = Math.abs(I2 - I) / Math.min(I, I2); return { f, noticed: f >= k }; };
  /** Just-noticeable difference at intensity I. */
  const jnd = (I, k) => k * I;
  /* Preattentive search: an illustrative reaction-time model. Popout is parallel (flat); conjunction search is serial and self-terminating (half the items on average when the target is present, all of them when absent). */
  const BASE = 450, PER_ITEM = 25;
  function rt(n, kind, present = true) { if (kind !== 'conjunction') return BASE; return BASE + PER_ITEM * (present ? n / 2 : n); }
  /** A search display: n items on a jittered grid, one target, distractors by kind. */
  function scene(n, kind, seed = 4) {
    const r = VCS.rng(seed), cols = Math.ceil(Math.sqrt(n * 1.6)), rows = Math.ceil(n / cols), cells = [];
    for (let i = 0; i < cols * rows; i++) cells.push(i);
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    const items = cells.slice(0, n).map((c, i) => {
      const x = (c % cols + 0.5 + r.range(-0.25, 0.25)) / cols, y = (Math.floor(c / cols) + 0.5 + r.range(-0.25, 0.25)) / rows;
      if (i === 0) return { x, y, hue: 'red', shape: 'circle', target: true };
      if (kind === 'hue') return { x, y, hue: 'blue', shape: 'circle' };
      if (kind === 'shape') return { x, y, hue: 'red', shape: 'square' };
      return i % 2 ? { x, y, hue: 'red', shape: 'square' } : { x, y, hue: 'blue', shape: 'circle' };
    });
    return { items, unique: items.filter(it => kind === 'conjunction' ? false : kind === 'hue' ? it.hue === 'red' : it.shape === 'circle').length };
  }
  /* Relative luminance and contrast ratio (WCAG 2). */
  function luminance(hex) {
    const c = hex.replace('#', ''), v = [0, 2, 4].map(i => parseInt(c.length === 3 ? c[i / 2] + c[i / 2] : c.slice(i, i + 2), 16) / 255).map(u => (u <= 0.03928 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4)));
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  function contrast(a, b) { const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (l1 + 0.05) / (l2 + 0.05); }
  const GESTALT = [['Proximity', 'Elements close together are seen as a group.'], ['Similarity', 'Elements with the same colour, shape or size are seen as a group.'], ['Enclosure', 'Elements inside a common boundary are seen as a group.'], ['Connectedness', 'Elements joined by lines are seen as a group — stronger than proximity or similarity.'], ['Continuity', 'We follow smooth paths and see aligned elements as one line.'], ['Closure', 'We complete incomplete shapes into wholes.'], ['Common fate', 'Elements moving together are seen as a group.'], ['Figure–ground', 'We separate an object from its background.']];
  VCS.percept = { STEVENS, expOf, perceived, perceivedRatio, weber, jnd, rt, scene, BASE, PER_ITEM, luminance, contrast, GESTALT };

  VCS.defineTopic('visual-perception', {
    tagline: 'A chart is read by an eye and a brain with fixed limits. Some features — <b>hue, size, orientation</b> — pop out in a quarter of a second; combinations do not. Area is underestimated (<b>Stevens’ exponent 0.7</b>), differences are judged relatively (<b>Weber’s law</b>), and the mind groups by proximity, similarity and enclosure (<b>Gestalt</b>). Design for those limits.',
    A: {
      what: 'Kahneman describes two modes of thinking. System 1 is fast, automatic and effortless — it runs without awareness, handles most everyday thinking and delivers impressions (“what you see is all there is”). System 2 is slow, deliberate and effortful — it does arithmetic, checks claims and seeks missing information. A good visualisation lets System 1 see the main pattern and hands System 2 only what really needs reasoning. Human vision samples the scene three to four times a second and builds a picture in the mind, so what we see depends on expectation and attention. Selective attention means we perceive only what we attend to (the gorilla in the basketball video is missed by half the viewers; changes between views go unseen — change blindness). Visual working memory holds only about three or four simple objects, so asking a user to remember a colour legend or compare charts on different pages is costly. Stephen Few summarises: perception is selective and sensitive to contrast and change; we see what we know; memory is limited. Preattentive processing happens in under about 200–250 ms, in parallel across the whole field: a single red item among blue ones, a large one among small ones, a tilted one among upright ones “pops out” and the time to find it does not grow with the number of distractors. Preattentive features include colour hue and intensity, size, length, line width, orientation, shape, curvature, enclosure, added marks, spatial position, motion, blur and 3D depth. A conjunction target — red circle among red squares and blue circles — has no unique feature, so attention must visit items one at a time; search time then grows linearly with the number of items (serial, self-terminating search). Most conjunctions are not preattentive (a few, such as space × colour or motion × shape, are). Post-attentive perception is the slower, conscious search that follows. Gestalt principles describe how the mind groups: proximity, similarity, enclosure, connectedness (strongest), continuity, closure, common fate, parallelism and figure–ground. Stevens’ power law says perceived magnitude S = k·I^a. Length has a ≈ 1 (perceived accurately); area a ≈ 0.7 and depth 0.67 (underestimated — a circle with twice the area looks only about 1.6 times as large); brightness a ≈ 0.5; saturation a ≈ 1.7 and electric shock 3.5 (overestimated). Weber’s law says the just-noticeable difference is a fixed fraction of the stimulus: ΔI / I = k. We judge relative, not absolute, differences — so two bars of nearly equal length are easier to compare when they share a common baseline or a frame, which turns the judgement into the comparison of a small unfilled part. Colour: luminance carries edges, shape and fine detail, while hue alone does not; the contrast ratio (L₁ + 0.05)/(L₂ + 0.05) of relative luminances should be at least 4.5 for text. Colour perception also depends on surrounding colours (simultaneous contrast), shadows and the colour of the light, and about 8% of men have a red–green colour-vision deficiency.',
      why: 'Every channel ranking in the effectiveness principle comes from these experiments. Knowing them explains why bubble charts must scale area (not radius) and are still read inaccurately, why a single highlight colour works and a dozen do not, why grouped elements should be placed together, and why light grey text on white fails. Exam questions ask you to define preattentive processing, name Gestalt principles from a picture, apply Stevens’ and Weber’s laws numerically, and compare System 1 and System 2.',
      problem: 'Design charts whose key message is seen at a glance and whose magnitudes are judged accurately.',
      where: 'Highlighting in dashboards, alert design, colour palettes, map symbol sizing, accessibility guidelines (WCAG), slide design.',
      happens: 'Encode the key item with a unique preattentive feature → group related items with proximity or enclosure → use length or position for magnitudes → scale areas by value (not radius) and label them → keep contrast high and legends short.',
      model: '<b>A crowd at an airport:</b> a friend in a bright red coat among people in dark coats is spotted instantly, however big the crowd. A friend described as “a woman in a grey hat with a blue bag” forces you to check face after face — the bigger the crowd, the longer it takes.',
      outcomes: ['Contrast System 1 and System 2 thinking and their role in visualisation.', 'Define preattentive processing and distinguish popout from conjunction search.', 'Name and recognise Gestalt grouping principles.', 'Apply Stevens’ power law and Weber’s law numerically.', 'Compute a luminance contrast ratio and give colour-perception pitfalls.']
    },
    B: {
      title: 'Why a bubble chart lied',
      story: 'A marketing slide drew last year’s sales as a circle of radius 1 cm and this year’s — twice as much — as a circle of radius 2 cm. The area quadrupled, so readers who judged area (a ≈ 0.7) perceived 4^0.7 ≈ 2.64 times as much. The designer fixed it by doubling the area, not the radius (radius × √2). Now the physical ratio was right, but perception still shrank it to 2^0.7 ≈ 1.62, so the final version used bars on a common baseline — length has exponent 1, so twice as long looks twice as much. The same slide used eleven colours for eleven regions; nothing stood out. Colouring only the region the talk was about red and everything else grey made it pop out preattentively. And the legend at the far corner forced viewers to hold eleven colour–name pairs in a memory that holds about four; direct labels removed the need.',
      life: [['🧥', 'The red coat in a crowd', 'Popout.'], ['🎒', 'Grey hat and blue bag', 'Conjunction search.'], ['🦍', 'The unseen gorilla', 'Selective attention.'], ['⚖️', '1 kg vs 1.05 kg', 'Weber’s law.'], ['🔆', 'A dimmer switch', 'Brightness exponent 0.5.']],
      tech: [['Preattentive', '< ~250 ms, parallel', ''], ['Conjunction', 'Serial, time grows with n', ''], ['Stevens', 'S = I^a', ''], ['Weber', 'ΔI / I = k', ''], ['Gestalt', 'Grouping principles', '']],
      map: [['Red coat', 'Unique preattentive feature', ''], ['Checking faces', 'Serial search', ''], ['Crowd size', 'Number of distractors', ''], ['Memory of a description', 'Visual working memory', '']],
      reality: 'Most charting libraries size bubbles by area through a square-root scale for exactly this reason (d3.scaleSqrt).'
    },
    C: {
      intro: 'Perceived magnitude follows a power law; noticeable differences are relative.',
      math: `<div class="formula">S = k · I<sup>a</sup> &nbsp;&nbsp; length a = 1, area a = 0.7, brightness a = 0.5, saturation a = 1.7 &nbsp;&nbsp; Weber: ΔI / I = k</div>
        <div class="formula" style="font-size:1rem">contrast = (L₁ + 0.05)/(L₂ + 0.05), L = 0.2126 R + 0.7152 G + 0.0722 B (linearised sRGB) &nbsp;&nbsp; popout: RT flat in n; conjunction: RT ≈ base + c · n/2</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From light to understanding', desc: 'The eye samples the scene; preattentive processing extracts features in parallel; attention selects items into a small working memory; System 2 reasons about them.',
        nodes: [['eye', 10, 70, 150, 60, 'Eye', '3–4 samples/s', 'slate'], ['pre', 210, 70, 200, 60, 'Preattentive', 'parallel features', 'green'], ['att', 460, 70, 180, 60, 'Attention', 'selects items', 'amber'], ['wm', 690, 70, 180, 60, 'Working memory', '3–4 objects', 'red'], ['s2', 920, 70, 170, 60, 'System 2', 'slow reasoning', 'purple']],
        edges: [['eye', 'pre', ''], ['pre', 'att', ''], ['att', 'wm', ''], ['wm', 's2', '']]
      },
      legend: [['green', 'Fast, parallel'], ['amber', 'Selective'], ['red', 'Limited'], ['purple', 'Slow']]
    },
    D: {
      intro: 'Search for a target that pops out by hue or shape, or one defined by a conjunction, and watch the reaction-time model; compare perceived and physical magnitudes under Stevens’ law; test Weber’s law; see Gestalt groupings.',
      whatif: 'Raise the number of items: popout time stays flat while conjunction time climbs. Raise the physical ratio: area falls further behind length.',
      reality: 'Reaction times use an illustrative model (450 ms base, 25 ms per item inspected); exponents are Stevens’ published values.'
    },
    E: [
      ['Two systems', 'Fast intuition and slow reasoning.', 'Let System 1 see the pattern.', 'Kahneman', 'Display', 'Impression', 'Vision.'],
      ['Vision and attention', 'Sampling, selective attention, small memory.', 'Avoid relying on memory.', '3–4 objects', 'Scene', 'Attended items', 'Preattentive.'],
      ['Preattentive features', 'Popout in parallel.', 'Highlight the key item.', 'Flat search time', 'Feature', 'Popout', 'Conjunction.'],
      ['Gestalt', 'Grouping principles.', 'Show structure.', 'Proximity, similarity, enclosure', 'Layout', 'Groups', 'Magnitude.'],
      ['Magnitude perception', 'Stevens and Weber.', 'Choose accurate channels.', 'Exponent, JND', 'Channel', 'Accuracy', 'Colour.'],
      ['Colour and contrast', 'Luminance carries detail.', 'Readable, accessible colour.', 'Contrast ratio', 'Colours', 'Ratio', 'Done.']
    ],
    F: [
      { term: 'System 1 and System 2', alias: ['system 1', 'system 2', 'kahneman', 'fast and slow thinking', 'intuition'], def: 'Kahneman’s fast, automatic mode and slow, deliberate mode of thinking.', purpose: 'Design so the main pattern needs no effort.', how: 'Put the message in preattentive features; leave details for System 2.', example: 'Spotting a spike vs computing a growth rate.', related: 'Cognitive load', deep: '<p>System 1 jumps to conclusions from what is shown — so misleading charts are believed.</p>' },
      { term: 'Selective attention', alias: ['selective attention', 'change blindness', 'inattentional blindness', 'working memory', 'visual working memory'], def: 'We perceive only what we attend to; visual working memory holds about 3–4 objects.', purpose: 'Avoid hidden changes and memory-heavy designs.', how: 'Direct labels, highlight changes, keep comparisons on screen.', example: 'The gorilla in the basketball video.', related: 'Few’s perception principles', deep: '<p>Change blindness: differences between two views go unnoticed unless attention is drawn to them.</p>' },
      { term: 'Preattentive processing', alias: ['preattentive', 'pre-attentive', 'popout', 'pop out', 'parallel search', 'conjunction', 'conjunction search', 'serial search', 'post-attentive'], def: 'Detection of features in parallel in under ~250 ms, regardless of the number of distractors.', purpose: 'Make key items stand out instantly.', how: 'Give the target a unique hue, size, orientation, shape or motion.', example: 'One red dot among blue ones.', related: 'Feature integration theory', deep: '<p>Conjunctions of two features usually need serial search, so time grows with the number of items.</p>' },
      { term: 'Gestalt principles', alias: ['gestalt', 'proximity', 'similarity', 'enclosure', 'connectedness', 'continuity', 'closure', 'common fate', 'figure ground', 'parallelism'], def: 'Rules by which the mind groups elements into wholes.', purpose: 'Communicate structure.', how: 'Proximity, similarity, enclosure, connectedness, continuity, closure, common fate.', example: 'Lines connecting points in a series.', related: 'Layout', deep: '<p>Connectedness is stronger than proximity and similarity.</p>' },
      { term: 'Stevens’ power law', alias: ['stevens', 'power law', 'perceived magnitude', 'psychophysical'], def: 'Perceived magnitude S = k·I^a with a channel-specific exponent.', purpose: 'Explain channel accuracy.', how: 'Length a ≈ 1; area 0.7 (under); brightness 0.5; saturation 1.7 (over).', example: 'Area ×2 looks ×1.62.', related: 'Effectiveness ranking', deep: '<p>An exponent near 1 means the channel is read accurately.</p>' },
      { term: 'Weber’s law', alias: ['weber', 'weber’s law', "weber's law", 'jnd', 'just noticeable difference', 'relative judgement'], def: 'The just-noticeable difference is proportional to the stimulus: ΔI / I = k.', purpose: 'Explain why common baselines and frames help.', how: 'Compare short unfilled parts instead of long bars.', example: '1 kg vs 1.05 kg is noticed more than 20 kg vs 20.05 kg.', related: 'Cleveland & McGill', deep: '<p>A frame around unaligned bars turns a long-length comparison into a short-length one.</p>' },
      { term: 'Luminance contrast', alias: ['luminance', 'contrast', 'contrast ratio', 'colour blindness', 'color vision deficiency', 'simultaneous contrast'], def: 'Difference in perceived lightness; it carries edges and detail.', purpose: 'Readable text and marks.', how: 'Contrast ratio (L₁ + 0.05)/(L₂ + 0.05) ≥ 4.5 for text.', example: '#777 on white ≈ 4.48 — just fails.', related: 'WCAG', deep: '<p>Hue alone does not carry detail; red–green deficiency affects ~8% of men.</p>' }
    ],
    G: function () {
      const P = VCS.percept, ar = P.perceivedRatio(2, 0.7), ar4 = P.perceivedRatio(4, 0.7), w1 = P.weber(1, 1.05, 0.03), w2 = P.weber(20, 20.05, 0.03), c1 = P.contrast('#777777', '#ffffff'), c2 = P.contrast('#000000', '#ffffff');
      return {
        intro: 'Four quick calculations from the slide-redesign story.',
        steps: [
          ['Radius doubled', `<div class="calc">area ratio = 2² = 4 → perceived 4^0.7 = <span class="hl">${ar4.toFixed(2)}</span> (shown 2× data)</div>`],
          ['Area doubled', `<div class="calc">perceived = 2^0.7 = <span class="hl">${ar.toFixed(2)}</span> — still underestimated; length: 2^1 = 2</div>`],
          ['Weber’s law (k = 0.03)', `<div class="calc">1 → 1.05: ΔI/I = ${w1.f.toFixed(3)} ${w1.noticed ? '≥' : '<'} 0.03 → ${w1.noticed ? 'noticed' : 'not noticed'}\n20 → 20.05: ΔI/I = ${w2.f.toFixed(4)} → ${w2.noticed ? 'noticed' : 'not noticed'}</div>`],
          ['Search time (model)', `<div class="calc">n = 10: popout ${P.rt(10, 'hue')} ms, conjunction ${P.rt(10, 'conjunction')} ms\nn = 40: popout ${P.rt(40, 'hue')} ms, conjunction ${P.rt(40, 'conjunction')} ms</div>`],
          ['Contrast', `<div class="calc">#777 on white = ${c1.toFixed(2)} (fails 4.5) · black on white = ${c2.toFixed(0)}</div>`]
        ],
        result: '<p>Bars on a common baseline, one highlight colour, direct labels and dark-enough text.</p>',
        interpret: 'Each fix maps to a perceptual law: Stevens for size, Weber for baselines, preattentive popout for highlights, memory limits for labels.',
        tryit: ['A saturation scale doubles physically. Perceived ratio?', `<div class="calc">2^1.7 = <span class="hl">${P.perceivedRatio(2, 1.7).toFixed(2)}</span> — overestimated</div>`],
        verify: { ar, ar4, w1: w1.noticed, w2: w2.noticed, c1, c2, rt10: P.rt(10, 'conjunction'), rt40: P.rt(40, 'conjunction') }
      };
    },
    H: {
      tables: [
        { title: 'Stevens’ exponents', head: ['Channel', 'Exponent a', 'Judgement'], rows: VCS.percept.STEVENS.map(([n, a]) => [n, String(a), a > 1.05 ? 'overestimated' : a < 0.95 ? 'underestimated' : 'accurate']) },
        { title: 'Popout vs conjunction search', head: ['', 'Popout (single feature)', 'Conjunction'], rows: [['Processing', 'Parallel, preattentive', 'Serial, attentive'], ['Time vs items', 'Flat', 'Grows linearly'], ['Example', 'Red among blue', 'Red circle among red squares and blue circles']] }
      ],
      choose: { options: ['Preattentive highlight', 'Gestalt grouping', 'Change channel'], questions: [['The one region discussed must stand out', [3, 0, 0], [1, 0, 0], 'Unique hue.'], ['Related series must look related', [0, 3, 0], [0, 1, 0], 'Proximity, similarity, enclosure.'], ['Readers misjudge bubble sizes', [0, 0, 3], [0, 0, 1], 'Use length or position.']] }
    },
    I: {
      adv: [['Explains rankings', 'Why position beats area.'], ['Actionable', 'Highlights, grouping, sizing.'], ['Measurable', 'Experiments and models.'], ['Accessibility', 'Contrast guidelines.']],
      dis: [['Averages', 'People vary.'], ['Context effects', 'Colour depends on surroundings.'], ['Lab vs real tasks', 'Simplified stimuli.']],
      lim: [['Too many highlights', 'Popout is lost.'], ['Conjunctions', 'Mostly not preattentive.'], ['Memory', '3–4 objects.']],
      apps: [['Alert dashboards', ''], ['Map symbols', ''], ['Accessible palettes', ''], ['Slide design', '']]
    },
    J: {
      defs: [['Preattentive processing', `Visual processing that detects features ${kw('in parallel, within about 250 ms')}, independent of the number of distractors.`], ['Stevens’ power law', `Perceived magnitude ${kw('S = k·I^a')}, with exponent a depending on the channel.`], ['Weber’s law', `The just-noticeable difference is a ${kw('constant fraction')} of the stimulus intensity.`]],
      two: [['Why is a conjunction target slow to find?', `<p>No unique feature — ${kw('serial search')}.</p>`], ['Which Gestalt principle do lines in a line chart use?', `<p>${kw('Connectedness')}.</p>`], ['Why scale bubbles by area?', `<p>Readers judge ${kw('area')}, not radius.</p>`]],
      five: [['Compare System 1 and System 2 and relate them to visualisation.', '<p>Fast automatic vs slow deliberate; show the main pattern preattentively, avoid demanding mental arithmetic.</p>'], ['Explain Stevens’ power law and its consequences for channel choice.', '<p>S = I^a; length a ≈ 1 accurate; area 0.7 under; saturation 1.7 over — prefer length/position.</p>']],
      ten: [['Critique a busy dashboard using perceptual principles and propose fixes.', '<p>Preattentive highlight, Gestalt grouping, accurate channels, direct labels for memory, contrast checks, colour-blind-safe palette.</p>']],
      numerical: [['Area doubles. Perceived ratio (a = 0.7)?', '<div class="calc">2^0.7 = <span class="hl">1.62</span></div>'], ['Contrast ratio of black on white?', '<div class="calc">(1 + 0.05)/(0 + 0.05) = <span class="hl">21</span></div>']],
      marks: '<ul class="mb-0"><li>Attention and preattentive: 4.</li><li>Gestalt: 2.</li><li>Laws with numbers: 4.</li></ul>',
      keywords: ['System 1', 'System 2', 'selective attention', 'working memory', 'preattentive', 'popout', 'conjunction', 'Gestalt', 'proximity', 'similarity', 'enclosure', 'Stevens', 'Weber', 'JND', 'contrast']
    },
    K: [
      { t: 'mcq', q: 'Which target is found in roughly constant time however many distractors there are?', o: ['Red circle among blue circles', 'Red circle among red squares and blue circles', 'A specific word in a paragraph', 'The 3rd largest bar among 50'], a: 0, why: 'Unique hue pops out.', no: [null, 'Conjunction.', 'Serial reading.', 'Needs comparison.'] },
      { t: 'num', q: 'A circle’s area triples. Using Stevens’ exponent 0.7, by what factor does it seem to grow? (2 d.p.)', a: 2.16, tol: 0.01, why: '3^0.7 = 2.16.' },
      { t: 'tf', q: 'True or false: saturation is perceived with an exponent above 1, so differences are overestimated.', a: true, why: 'a ≈ 1.7.' },
      { t: 'fill', q: 'The principle that elements inside a common boundary are grouped is called ____.', a: ['enclosure'], why: 'Enclosure.' },
      { t: 'mcq', q: 'Weber’s law explains why…', o: ['Bars should share a common baseline', 'Red pops out', 'Pie charts are round', 'Lines connect points'], a: 0, why: 'Relative judgement of the differing part.', no: [null, 'Preattentive.', 'No.', 'Connectedness.'] },
      { t: 'match', q: 'Match.', o: [['System 1', 'Fast, automatic'], ['System 2', 'Slow, deliberate'], ['Working memory', '3–4 objects'], ['Popout', 'Parallel search']], why: 'Definitions.' },
      { t: 'scn', q: 'A dashboard uses 12 hues for 12 products and the one of interest is lost. Best fix?', o: ['Grey all but the product of interest and colour it strongly', 'Add three more hues', 'Make the chart 3D', 'Use a rainbow scale'], a: 0, why: 'One unique hue pops out.', no: [null, 'Worse.', 'Adds distortion.', 'Not categorical-friendly.'] },
      { t: 'order', q: 'Order these channels by Stevens’ exponent, highest first.', o: ['Saturation', 'Length', 'Area', 'Brightness'], why: '1.7, 1.0, 0.7, 0.5.' },
      { t: 'tf', q: 'True or false: most conjunctions of two features are preattentive.', a: false, why: 'Usually serial.' },
      { t: 'num', q: 'Model: 450 ms + 25 ms × n/2 for conjunction search. Time for n = 40?', a: 950, tol: 0, why: '450 + 500.' }
    ],
    L: { scenario: 'Explain how human perception should shape chart design.', model: '<p>“Vision is fast but limited. <b>System 1</b> takes in patterns automatically while <b>System 2</b> reasons slowly, so the key message should be visible without effort. Attention is <b>selective</b> and <b>visual working memory</b> holds only three or four objects, so I use direct labels and keep comparisons on screen. <b>Preattentive</b> features — hue, size, orientation, shape — pop out in parallel, but <b>conjunctions</b> need serial search, so I highlight with one unique feature. <b>Gestalt</b> principles — proximity, similarity, enclosure, connectedness — let me show structure. Magnitudes follow <b>Stevens’ power law</b>: length is read accurately, area is underestimated (exponent 0.7) and saturation overestimated, so I prefer position and length. <b>Weber’s law</b> says differences are judged relatively, so common baselines help. Finally I keep <b>luminance contrast</b> high and choose colour-blind-safe palettes.”</p>', checklist: ['System 1 / 2', 'Selective attention', 'Working memory limit', 'Preattentive popout', 'Conjunction search', 'Gestalt', 'Stevens', 'Weber', 'Contrast'] },
    M: {
      myths: [['Doubling the radius shows double the value.', 'It quadruples the area.', ''], ['More colours mean more information.', 'They destroy popout.', ''], ['Area is read as accurately as length.', 'Exponent 0.7 — underestimated.', ''], ['Hue carries fine detail.', 'Luminance does.', ''], ['Everyone sees colours the same.', 'Colour-vision deficiency is common.', '']],
      sheet: { def: 'The human-vision limits that should guide visual design.', flow: 'eye → preattentive features → attention → working memory → System 2', points: ['Popout: flat search time.', 'Conjunction: serial.', 'Gestalt grouping.', 'S = I^a; area 0.7.', 'ΔI/I = k.'], keywords: ['preattentive', 'Gestalt', 'Stevens', 'Weber', 'contrast'], formula: 'S = k·I^a' }
    }
  });
})();
