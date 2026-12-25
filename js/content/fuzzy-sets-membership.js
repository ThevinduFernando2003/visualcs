/* VisualCS content — fuzzy sets: graded membership instead of yes/no, membership functions (triangular, trapezoidal, Gaussian, bell), discrete fuzzy sets, support, core, height, normality, cardinality, α-cuts and convexity, and linguistic hedges (very, somewhat) (sections A–M). Simulation: js/viz/fuzzy-sets-membership.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('fuzzy-sets-membership', {
    tagline: 'A <b>fuzzy set</b> lets an element belong <b>partly</b>: a membership function μ(x) maps every element to a degree in [0, 1]. “Warm” is not a cut-off at 25 °C but a curve: 20 °C is warm to degree 0.7. From μ we read off the <b>support</b> (μ &gt; 0), <b>core</b> (μ = 1), <b>height</b>, <b>α-cuts</b> (crisp slices) and <b>hedges</b> such as “very” (μ²).',
    A: {
      what: '<p>A classical (crisp) set has a characteristic function that answers 0 or 1. A <b>fuzzy set</b> A on a universe X replaces it with a <b>membership function</b> μ<sub>A</sub>: X → [0, 1]. A discrete fuzzy set is written as pairs, for example warm = {0/10, 0.2/15, 0.7/20, 1/25, 0.6/30, 0.1/35}, where “μ/x” is notation, not division.</p><p><b>Common continuous membership functions:</b></p><ul><li><b>Triangular</b> tri(a, b, c): rises linearly from a to the peak b, falls to c.</li><li><b>Trapezoidal</b> trap(a, b, c, d): a flat top from b to c, used for “about right” ranges and shoulders at the ends of a scale.</li><li><b>Gaussian</b> exp(−(x − c)²/2σ²): smooth, never exactly 0.</li><li><b>Generalised bell</b> 1/(1 + |(x − c)/a|<sup>2b</sup>): a flatter top as b grows.</li></ul><p><b>Features of a fuzzy set:</b></p><ul><li><b>Support</b>: the elements with μ &gt; 0.</li><li><b>Core</b>: the elements with μ = 1.</li><li><b>Height</b>: the largest μ. A set is <b>normal</b> if its height is 1, and <b>subnormal</b> otherwise.</li><li><b>Crossover points</b>: where μ = 0.5.</li><li><b>Cardinality</b> (scalar): |A| = Σ μ(x). For warm this is 2.6.</li><li>The <b>α-cut</b> A<sub>α</sub> = {x : μ(x) ≥ α} is a crisp set; the strong α-cut uses &gt;. For warm, A<sub>0.5</sub> = {20, 25, 30}. α-cuts nest: a higher α gives a smaller set. The <b>resolution principle</b> rebuilds A from all its α-cuts.</li><li><b>Convexity</b>: μ(λx₁ + (1 − λ)x₂) ≥ min(μ(x₁), μ(x₂)). Every α-cut of a convex set is an interval. A convex, normal fuzzy set on ℝ is a <b>fuzzy number</b>.</li></ul><p><b>Linguistic hedges</b> modify a set’s curve:</p><ul><li><b>very</b> A is concentration, μ².</li><li><b>extremely</b> A is μ³.</li><li><b>somewhat</b> A is dilation, √μ.</li><li><b>not</b> A is 1 − μ.</li></ul><p>So “very warm” at 20 °C is 0.7² = 0.49.</p>',
      why: 'Human categories (tall, warm, fast, risky) are graded. Fuzzy sets let controllers, classifiers and decision systems reason with them without arbitrary thresholds that flip at one value.',
      problem: 'Represent vague linguistic concepts numerically so that computers can combine and reason with them.',
      where: 'Washing machines, camera autofocus, ABS braking, HVAC controllers, risk scoring, medical diagnosis aids, image segmentation.',
      happens: 'Choose universe → define membership functions per linguistic term → read degrees for an input → use α-cuts, hedges and operations downstream.',
      model: '<b>A dimmer switch vs a light switch:</b> a crisp set is a light switch (on or off). A fuzzy set is a dimmer: every position is a legitimate “partly on” state, and the knob position is the membership degree.',
      outcomes: ['Distinguish crisp and fuzzy membership.', 'Evaluate triangular, trapezoidal and Gaussian MFs.', 'Find support, core, height and cardinality.', 'Compute α-cuts.', 'Apply hedges very/somewhat.', 'Explain convexity and fuzzy numbers.']
    },
    B: {
      title: 'How warm is warm?',
      story: 'A smart thermostat team argued about the threshold for “warm”. Was it 24 °C or 25 °C? Whichever they picked, the fan flipped on and off around it. Instead they defined warm as a triangle peaking at 25 °C: 20 °C is warm to 0.7 and 30 °C to 0.6. “Very warm”, used for full fan speed, squared those degrees, so 20 °C counted only 0.49. The fan speed now followed the degree smoothly, and complaints about the fan cycling on and off stopped.',
      life: [['🎚️', 'Dimmer switch', 'Degree, not on/off.'], ['🧍', '“Tall” person', 'Gradual.'], ['🌡️', '“Warm” room', 'Membership curve.'], ['🍅', 'Ripeness', 'Partly ripe.'], ['🌫️', 'Fog edge', 'No sharp boundary.']],
      tech: [['Fuzzy controllers', 'Appliances, cars', ''], ['Image segmentation', 'Soft pixel labels', ''], ['Risk scoring', 'Graded categories', ''], ['scikit-fuzzy', 'Python MFs', '']],
      map: [['Knob position', 'μ(x)', ''], ['Fully on', 'Core', ''], ['Any light', 'Support', ''], ['Brighter than half', 'α-cut 0.5', '']],
      reality: 'Japanese manufacturers popularised fuzzy control in the 1980s–90s; the Sendai subway’s fuzzy train controller gave smoother, more efficient stops than its fixed-threshold predecessor.'
    },
    C: {
      intro: 'Membership functions and the features read from them.',
      math: `<div class="formula">tri(a,b,c)(x) = max(0, min((x−a)/(b−a), (c−x)/(c−b)))</div>
        <div class="formula">support = {x : μ&gt;0} · core = {x : μ=1} · height = max μ · |A| = Σ μ(x)</div>
        <div class="formula">A<sub>α</sub> = {x : μ(x) ≥ α} · very A = μ² · somewhat A = √μ</div>`,
      diagram: {
        w: 1100, h: 240, title: 'From curve to crisp slices', desc: 'Features of a fuzzy set.',
        nodes: [['u', 10, 90, 200, 60, 'Universe X', 'e.g. temperature', 'slate'], ['m', 260, 90, 220, 60, 'Membership μ(x)', 'tri / trap / gauss', 'blue'], ['f', 530, 20, 240, 60, 'Support · core · height', 'shape features', 'green'], ['a', 530, 160, 240, 60, 'α-cut A_α', 'crisp set', 'purple'], ['h', 820, 90, 260, 60, 'Hedges', 'very μ², somewhat √μ', 'amber']],
        edges: [['u', 'm', ''], ['m', 'f', ''], ['m', 'a', ''], ['m', 'h', '']]
      },
      legend: [['blue', 'Membership'], ['green', 'Features'], ['purple', 'Crisp slice'], ['amber', 'Modifier']]
    },
    D: {
      intro: 'Compare a crisp threshold with a fuzzy curve, then switch between triangular, trapezoidal and Gaussian shapes; read support, core and height from a discrete set; drag α to watch the α-cut shrink; and apply “very” and “somewhat”. The sliders set the input x and α.',
      whatif: 'What happens to the support and core of A when you apply “very”? And “somewhat”?',
      reality: 'Membership functions are usually designed by experts or tuned from data (ANFIS); their exact shape matters less than their overlap.'
    },
    E: [
      ['Crisp vs fuzzy', 'χ ∈ {0,1} vs μ ∈ [0,1].', 'Graded concepts.', 'warm at 20 °C = 0.7', 'Threshold', 'Curve', 'Shapes.'],
      ['Membership functions', 'Tri, trap, Gaussian, bell.', 'Model terms.', 'tri(15,25,35)', 'Parameters', 'μ(x)', 'Discrete.'],
      ['Discrete sets', 'Pairs μ/x.', 'Finite universes.', '{0.2/15, 0.7/20, …}', 'Table', 'Fuzzy set', 'Features.'],
      ['Support, core, height', 'μ&gt;0, μ=1, max μ.', 'Describe shape.', 'card = 2.6', 'μ values', 'Features', 'Cuts.'],
      ['α-cuts', 'μ ≥ α → crisp set.', 'Bridge to crisp.', 'A₀.₅ = {20,25,30}', 'α', 'Crisp set', 'Hedges.'],
      ['Hedges & convexity', 'very μ², somewhat √μ.', 'Linguistic modifiers.', 'very warm(20) = 0.49', 'Term', 'Modified term', 'Operations.']
    ],
    F: [
      { term: 'Fuzzy set', alias: ['fuzzy set', 'fuzzy sets', 'graded membership'], def: 'A set whose elements belong to a degree in [0, 1].', purpose: 'Model vague concepts.', how: 'Membership function μ: X → [0,1].', example: 'warm(20 °C) = 0.7.', related: 'Membership function', deep: '<p>Introduced by Zadeh (1965). Crisp sets are the special case μ ∈ {0,1}.</p>' },
      { term: 'Membership function', alias: ['membership function', 'mf', 'triangular', 'trapezoidal', 'gaussian mf', 'bell'], def: 'The function giving each element’s degree of membership.', purpose: 'Define a fuzzy set.', how: 'Triangular, trapezoidal, Gaussian, bell shapes.', example: 'tri(15, 25, 35).', related: 'Fuzzy set', deep: '<p>Shoulders (trapezoids open to one side) cover the ends of a scale.</p>' },
      { term: 'Support', alias: ['support', 'core', 'height', 'normal fuzzy set', 'subnormal'], def: 'Support: μ &gt; 0; core: μ = 1; height: max μ.', purpose: 'Describe a set’s extent.', how: 'Read from μ.', example: 'warm: support {15…35}, core {25}, height 1.', related: 'α-cut', deep: '<p>Normal sets have height 1; normalise by dividing by the height.</p>' },
      { term: 'α-cut', alias: ['alpha cut', 'α-cut', 'alpha-cut', 'strong alpha cut', 'resolution principle'], def: 'The crisp set of elements with μ ≥ α.', purpose: 'Link fuzzy and crisp sets.', how: 'Threshold the curve at α.', example: 'warm₀.₅ = {20, 25, 30}.', related: 'Support', deep: '<p>A = ∪ α·A<sub>α</sub> (resolution principle). Support is the strong 0-cut, core the 1-cut.</p>' },
      { term: 'Fuzzy cardinality', alias: ['cardinality', 'sigma count', 'scalar cardinality'], def: 'Sum of membership degrees.', purpose: 'Size of a fuzzy set.', how: '|A| = Σ μ(x).', example: '|warm| = 2.6.', related: 'Fuzzy set', deep: '<p>Relative cardinality divides by |X|.</p>' },
      { term: 'Linguistic hedge', alias: ['hedge', 'very', 'somewhat', 'concentration', 'dilation'], def: 'An operator that modifies a term: very = μ², somewhat = √μ.', purpose: 'Build terms from terms.', how: 'Power the membership.', example: 'very warm(20) = 0.49.', related: 'Membership function', deep: '<p>Concentration lowers partial degrees; dilation raises them; the core and support are unchanged.</p>' },
      { term: 'Convex fuzzy set', alias: ['convex fuzzy set', 'fuzzy number', 'convexity'], def: 'μ never dips between two points: every α-cut is an interval.', purpose: 'Well-behaved terms; fuzzy numbers.', how: 'μ(λx₁+(1−λ)x₂) ≥ min(μ(x₁), μ(x₂)).', example: 'A triangle is convex.', related: 'α-cut', deep: '<p>A normal convex fuzzy set on ℝ with a continuous μ is a fuzzy number (“about 5”).</p>' }
    ],
    G: function () {
      const F = VCS.fz, p = F.props(F.WARM), cut = F.alphaCut(F.WARM, 0.5), t = F.tri(15, 25, 35), tr = F.trap(10, 20, 30, 40), g = F.gauss(25, 5);
      return {
        intro: 'Evaluate MFs, read features of warm = {0/10, 0.2/15, 0.7/20, 1/25, 0.6/30, 0.1/35}, cut and hedge it.',
        steps: [
          ['Triangular', `<div class="calc">tri(15, 25, 35)(22) = (22 − 15)/(25 − 15) = ${t(22)}</div>`],
          ['Trapezoid & Gaussian', `<div class="calc">trap(10,20,30,40)(35) = (40 − 35)/(40 − 30) = ${tr(35)} · gauss(25,5)(30) = e<sup>−0.5</sup> = ${g(30).toFixed(4)}</div>`],
          ['Features', `<div class="calc">support = {${p.support.join(', ')}} · core = {${p.core.join(', ')}} · height = ${p.height} · |A| = ${p.card}</div>`],
          ['α-cut', `<div class="calc">A<sub>0.5</sub> = {${cut.join(', ')}} · A<sub>0.8</sub> = {${F.alphaCut(F.WARM, 0.8).join(', ')}}</div>`],
          ['Hedges', `<div class="calc">very warm(20) = 0.7² = ${F.hedge.very(0.7)} · somewhat warm(20) = √0.7 = ${F.hedge.somewhat(0.7)}</div>`]
        ],
        result: `<p>Warm is normal (height 1), convex, with cardinality ${p.card}; its 0.5-cut is the crisp set {${cut.join(', ')}}.</p>`,
        interpret: 'Every crisp question (“is 20 warm?”) becomes a degree, and α picks how strict a yes you need.',
        tryit: ['Cardinality of very warm?', `<div class="calc">0 + 0.04 + 0.49 + 1 + 0.36 + 0.01 = <span class="hl">${F.props(F.WARM.map(F.hedge.very)).card}</span></div>`],
        verify: { tri: t(22), trap: tr(35), gauss: +g(30).toFixed(4), support: p.support, core: p.core, card: p.card, cut, cut8: F.alphaCut(F.WARM, 0.8), very: F.hedge.very(0.7), some: F.hedge.somewhat(0.7), convex: F.convex(F.WARM), veryCard: F.props(F.WARM.map(F.hedge.very)).card }
      };
    },
    H: {
      tables: [
        { title: 'Crisp vs fuzzy sets', head: ['Aspect', 'Crisp', 'Fuzzy'], rows: [['Membership', '0 or 1', 'Any value in [0,1]'], ['Boundary', 'Sharp', 'Gradual'], ['Notation', '{15, 20, 25}', '{0.2/15, 0.7/20, 1/25}'], ['Excluded middle', 'Holds', 'Fails'], ['Size', 'Count', 'Σ μ']] },
        { title: 'Membership function shapes', head: ['Shape', 'Parameters', 'Use'], rows: [['Triangular', 'a, b, c', 'Simple terms, fast'], ['Trapezoidal', 'a, b, c, d', 'Ranges, shoulders'], ['Gaussian', 'c, σ', 'Smooth, differentiable'], ['Bell', 'a, b, c', 'Tunable flatness'], ['Sigmoid', 'a, c', 'Open-ended “large”']] },
        { title: 'Features of warm', head: ['Feature', 'Value'], rows: [['Support', '{15, 20, 25, 30, 35}'], ['Core', '{25}'], ['Height', '1 (normal)'], ['Cardinality', '2.6'], ['0.5-cut', '{20, 25, 30}']] }
      ],
      choose: { options: ['Triangular', 'Trapezoidal', 'Gaussian'], questions: [['“About 25 °C”, cheap to compute on a microcontroller', [3, 1, 0], [1, 0, 0], 'Triangle.'], ['“Comfortable” = anything from 20 to 24 °C fully', [0, 3, 0], [0, 1, 0], 'Flat top.'], ['A smooth MF to tune by gradient descent', [0, 0, 3], [0, 0, 1], 'Differentiable.']] }
    },
    I: {
      adv: [['Models vagueness', 'Matches language.'], ['Smooth outputs', 'No threshold jumps.'], ['Interpretable', 'Experts read the curves.'], ['Cheap', 'Simple arithmetic.']],
      dis: [['MF design is subjective', 'Different experts, different curves.'], ['Not probability', 'Often confused.'], ['Tuning needed', 'Overlap matters.']],
      lim: [['High dimensions', 'Many MFs needed.'], ['No learning by itself', 'Needs ANFIS/data.'], ['Semantics vary', 'Context-dependent “warm”.']],
      apps: [['Controllers', ''], ['Image segmentation', ''], ['Decision support', ''], ['Risk scoring', '']]
    },
    J: {
      defs: [['Fuzzy set', `Elements belong ${kw('to a degree')} in [0,1].`], ['α-cut', `Crisp set of x with ${kw('μ(x) ≥ α')}.`], ['Core', `Elements with ${kw('μ = 1')}.`]],
      two: [['Contrast crisp and fuzzy sets.', '<p>0/1 vs degree; sharp vs gradual.</p>'], ['What is a normal fuzzy set?', '<p>Height 1.</p>'], ['Define the “very” hedge.', '<p>μ².</p>']],
      five: [['Find support, core, height, cardinality and the 0.5-cut of a given discrete set.', '<p>Worked in G.</p>'], ['Sketch triangular and trapezoidal MFs and give formulas.', '<p>tri/trap.</p>']],
      ten: [['Explain fuzzy sets, membership functions, α-cuts, convexity and hedges with a worked example.', '<p>Full answer.</p>']],
      numerical: [['tri(15,25,35)(22)?', '<div class="calc"><span class="hl">0.7</span></div>'], ['|warm|?', '<div class="calc"><span class="hl">2.6</span></div>'], ['very warm(20)?', '<div class="calc"><span class="hl">0.49</span></div>']],
      marks: '<ul class="mb-0"><li>Definition: 2.</li><li>Features: 4.</li><li>α-cut/hedge: 4.</li></ul>',
      keywords: ['fuzzy set', 'membership function', 'degree', 'triangular', 'trapezoidal', 'Gaussian', 'support', 'core', 'height', 'normal', 'cardinality', 'α-cut', 'convex', 'fuzzy number', 'hedge']
    },
    K: [
      { t: 'num', q: 'tri(15, 25, 35) evaluated at 22?', a: 0.7, tol: 0.001, why: '(22−15)/10.' },
      { t: 'num', q: 'Cardinality of {0/10, 0.2/15, 0.7/20, 1/25, 0.6/30, 0.1/35}?', a: 2.6, tol: 0.001, why: 'Sum of degrees.' },
      { t: 'num', q: 'μ = 0.7. What is “very” μ?', a: 0.49, tol: 0.001, why: 'Square.' },
      { t: 'mcq', q: 'The 0.5-cut of warm = {0/10, 0.2/15, 0.7/20, 1/25, 0.6/30, 0.1/35} is…', o: ['{20, 25, 30}', '{25}', '{15, 20, 25, 30, 35}', '{20, 25}'], a: 0, why: 'μ ≥ 0.5.', no: [null, 'That is the core.', 'That is the support.', '30 has 0.6.'] },
      { t: 'tf', q: 'True or false: a fuzzy set with height 0.8 is normal.', a: false, why: 'Normal needs height 1.' },
      { t: 'tf', q: 'True or false: raising α can only shrink (or keep) the α-cut.', a: true, why: 'Nested cuts.' },
      { t: 'fill', q: 'The set of elements with membership exactly 1 is the ____.', a: ['core'], why: 'Core.' },
      { t: 'match', q: 'Match the hedge to its operation.', o: [['very', 'μ²'], ['somewhat', '√μ'], ['extremely', 'μ³'], ['not', '1 − μ']], why: 'Hedges.' },
      { t: 'scn', q: 'A fan flips on and off around a 25 °C threshold. Fuzzy fix?', o: ['Use a warm membership curve to set speed gradually', 'Raise the threshold', 'Add a second threshold', 'Ignore it'], a: 0, why: 'Graded response.', no: [null, 'Still a jump.', 'Hysteresis helps but is still crisp.', 'No.'] },
      { t: 'order', q: 'Order: build and use a fuzzy term.', o: ['Choose the universe', 'Pick an MF shape and parameters', 'Read the degree for an input', 'Apply hedges/α-cuts as needed'], why: 'Workflow.' }
    ],
    L: { scenario: 'Explain fuzzy sets and compute features of a discrete set.', model: '<p>“A fuzzy set gives each element a <b>degree</b> μ(x) ∈ [0,1] via a <b>membership function</b> (triangular, trapezoidal, Gaussian). For warm = {0/10, 0.2/15, 0.7/20, 1/25, 0.6/30, 0.1/35}: <b>support</b> {15…35}, <b>core</b> {25}, <b>height</b> 1 so it is normal, <b>cardinality</b> 2.6. The <b>0.5-cut</b> is {20, 25, 30}, a crisp set; higher α gives smaller cuts. Every α-cut is an interval, so the set is <b>convex</b>. Hedges: very warm = μ² (0.49 at 20), somewhat warm = √μ.”</p>', checklist: ['Definition', 'MF shapes', 'Support/core/height', 'Cardinality', 'α-cut', 'Convexity', 'Hedges'] },
    M: {
      myths: [['Fuzzy = probability.', 'Degree of truth, not chance.', ''], ['Membership must sum to 1.', 'Only in partitions/FCM.', ''], ['Fuzzy means imprecise maths.', 'Precise maths about vague terms.', ''], ['An α-cut is fuzzy.', 'It is crisp.', ''], ['“Very” widens a set.', 'It concentrates it.', '']],
      sheet: { def: 'μ: X → [0,1].', flow: 'universe → MF → degree → features / cuts / hedges', points: ['Support μ>0.', 'Core μ=1.', 'Height = max μ.', '|A| = Σμ.', 'A_α = {μ ≥ α}.', 'very = μ², somewhat = √μ.'], keywords: ['fuzzy set', 'α-cut', 'core', 'hedge'], formula: 'tri = max(0, min((x−a)/(b−a), (c−x)/(c−b)))' }
    }
  });
})();
