/* VisualCS content — Mamdani fuzzy inference: fuzzification of crisp inputs, rule evaluation with AND/OR, min (clipping) vs product (scaling) implication, max aggregation, and defuzzification by centroid and mean of maximum, worked on the service–food–tip system, with a zero-order Sugeno comparison (sections A–M). Simulation: js/viz/mamdani-fuzzy-inference.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('mamdani-fuzzy-inference', {
    tagline: 'A <b>Mamdani fuzzy system</b> turns crisp inputs into a crisp output in five steps: <b>fuzzify</b> the inputs with membership functions, <b>evaluate rules</b> (AND = min, OR = max), apply <b>implication</b> (clip each consequent at its firing strength), <b>aggregate</b> all clipped shapes with max, and <b>defuzzify</b>, usually by the <b>centroid</b> of the result. For service 3/10 and food 8/10 the tipping system gives ≈ 16.2 %.',
    A: {
      what: '<p>A fuzzy inference system (FIS) maps crisp inputs to crisp outputs through linguistic IF–THEN rules. The <b>Mamdani</b> type, the classic one from 1975, has fuzzy-set consequents.</p><p><b>The running example</b> is a tipping system:</p><ul><li>Inputs: service s ∈ [0, 10], with terms poor, good and excellent; food f ∈ [0, 10], with terms rancid and delicious.</li><li>Output: tip ∈ [0, 30] %, with terms cheap, average and generous.</li><li>R1: IF service is poor OR food is rancid THEN tip is cheap.</li><li>R2: IF service is good THEN tip is average.</li><li>R3: IF service is excellent OR food is delicious THEN tip is generous.</li></ul><p><b>The five steps</b> for s = 3, f = 8:</p><ol><li><b>Fuzzify:</b> poor(3) = 0.4, good(3) = 0.6, excellent(3) = 0; rancid(8) = 0, delicious(8) = 0.714.</li><li><b>Rule strengths</b> (OR = max, AND = min): R1 = max(0.4, 0) = 0.4, R2 = 0.6, R3 = max(0, 0.714) = 0.714.</li><li><b>Implication:</b> each consequent set is <b>clipped</b> at its rule’s strength (min implication). <b>Larsen</b> implication <b>scales</b> it instead (product).</li><li><b>Aggregate:</b> combine the clipped shapes with max into one output fuzzy set.</li><li><b>Defuzzify:</b> the <b>centroid</b> (centre of gravity) is ∫ y μ(y) dy / ∫ μ(y) dy, here ≈ 16.16 %. <b>Mean of maximum</b> takes the middle of the highest plateau, here 25 %, and is jumpier. Bisector, smallest and largest of maximum are alternatives.</li></ol><p>Because the clipped triangles do not overlap here, the centroid is easy by hand: Σ area·centre / Σ area = (3.2·5 + 4.2·15 + 4.59·25)/11.99 ≈ 16.16.</p><p><b>Sugeno (TSK) systems</b> use crisp consequents instead, either constants or linear functions, and output a <b>firing-strength-weighted average</b>. A zero-order Sugeno system with outputs 5, 15 and 25 gives (0.4·5 + 0.6·15 + 0.714·25)/1.714 ≈ 16.83. Sugeno is cheaper and differentiable, which is the basis of ANFIS; Mamdani is more interpretable.</p><p>Design concerns:</p><ul><li>Rule-base completeness: every input must fire some rule.</li><li>Overlap of the membership functions, typically about 25–50 %.</li><li>The <b>rule explosion</b>: n inputs with k terms each need up to kⁿ rules.</li></ul>',
      why: 'This is how fuzzy controllers and fuzzy expert systems actually produce decisions; exam questions ask you to run the steps on a small rule base.',
      problem: 'Compute a crisp, smooth control or decision output from vague rules written in natural language.',
      where: 'Washing machines (load, dirt → wash time), HVAC, camera autofocus, cement kilns, train braking, decision support for grading or risk.',
      happens: 'Crisp inputs → membership degrees → rule strengths → clipped consequents → max aggregate → centroid → crisp output.',
      model: '<b>A committee vote with sliders:</b> each rule is a member whose conviction (firing strength) caps how loudly they shout their preferred range; everyone’s shapes are overlaid, and the decision is the balance point (centre of mass) of the combined shape.',
      outcomes: ['Fuzzify crisp inputs.', 'Evaluate AND/OR rule antecedents.', 'Apply min (clip) and product (scale) implication.', 'Aggregate with max.', 'Defuzzify by centroid and MOM.', 'Contrast Mamdani and Sugeno.']
    },
    B: {
      title: 'The washing machine that thinks in words',
      story: 'An appliance team wrote rules like “IF the load is large AND the dirt is heavy THEN wash time is long”. A sensor reading of 6.2 kg and turbidity 70 % was fuzzified, so the load was large to 0.6 and the dirt heavy to 0.8. That rule fired at min(0.6, 0.8) = 0.6 and clipped the “long” time set at 0.6; other rules fired weaker, the shapes were overlaid, and the centroid gave 47 minutes. Because every step was continuous, a slightly dirtier load gave a slightly longer wash, never a jump. The same five steps on the tipping example give a 16.2 % tip for mediocre service and good food.',
      life: [['🧺', 'Washing machine', 'Load, dirt → time.'], ['🗳️', 'Committee with convictions', 'Firing strengths.'], ['⚖️', 'Balance point', 'Centroid.'], ['🚿', 'Mixing tap', 'Smooth output.'], ['🍽️', 'Tipping', 'The classic example.']],
      tech: [['MATLAB Fuzzy Logic Toolbox', 'mamfis', ''], ['scikit-fuzzy', 'ControlSystem', ''], ['jFuzzyLogic', 'FCL', ''], ['ANFIS', 'Sugeno + learning', '']],
      map: [['Member conviction', 'Firing strength', ''], ['Shouting range', 'Clipped consequent', ''], ['Overlay', 'Max aggregation', ''], ['Balance point', 'Centroid', '']],
      reality: 'Mamdani and Assilian’s 1975 steam-engine controller was the first fuzzy control application; it used exactly these steps.'
    },
    C: {
      intro: 'Five-step pipeline and defuzzifiers.',
      math: `<div class="formula">w_r = T(μ(inputs)) (AND = min, OR = max)</div>
        <div class="formula">μ_out(y) = max_r min(w_r, μ_Br(y)) (clip) · Larsen: max_r w_r·μ_Br(y)</div>
        <div class="formula">y* = ∫ y μ_out(y) dy / ∫ μ_out(y) dy · Sugeno: y* = Σ w_r z_r / Σ w_r</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Mamdani pipeline', desc: 'Crisp in, crisp out.',
        nodes: [['i', 10, 90, 150, 60, 'Crisp inputs', 's = 3, f = 8', 'slate'], ['f', 200, 90, 170, 60, 'Fuzzify', 'MF degrees', 'blue'], ['r', 410, 90, 170, 60, 'Rules', 'AND/OR → w', 'green'], ['m', 620, 90, 170, 60, 'Implication', 'clip at w', 'amber'], ['a', 830, 20, 120, 60, 'Aggregate', 'max', 'purple'], ['d', 830, 160, 260, 60, 'Defuzzify', 'centroid ≈ 16.16 %', 'red']],
        edges: [['i', 'f', ''], ['f', 'r', ''], ['r', 'm', ''], ['m', 'a', ''], ['a', 'd', '']]
      },
      legend: [['blue', 'Fuzzification'], ['green', 'Rule evaluation'], ['amber', 'Implication'], ['red', 'Defuzzification']]
    },
    D: {
      intro: 'Set service and food with sliders and follow every stage: the input degrees on their membership functions, each rule’s strength, the consequent triangles clipped (or scaled) at those strengths, the max-aggregated shape, and the centroid line landing on the crisp tip. A control-surface view sweeps service at fixed food to show how smooth the output is.',
      whatif: 'Why does mean-of-maximum jump abruptly while the centroid moves smoothly as service changes?',
      reality: 'Centroid is the default in most toolboxes; in embedded controllers it is computed on a coarse grid or via the area–centre shortcut.'
    },
    E: [
      ['Fuzzify', 'Inputs → MF degrees.', 'Linguistic view.', 'poor(3) = 0.4', 'Crisp s, f', 'Degrees', 'Rules.'],
      ['Rule evaluation', 'AND min, OR max.', 'Firing strengths.', 'R3 = max(0, .714)', 'Degrees', 'w_r', 'Implication.'],
      ['Implication', 'Clip (min) or scale (prod).', 'Shape consequents.', 'cheap capped at 0.4', 'w_r, B_r', 'Clipped sets', 'Aggregate.'],
      ['Aggregation', 'Max over rules.', 'One output set.', 'max of three shapes', 'Clipped sets', 'μ_out', 'Defuzzify.'],
      ['Defuzzification', 'Centroid, MOM, bisector.', 'Crisp output.', 'tip ≈ 16.16 %', 'μ_out', 'y*', 'Compare.'],
      ['Mamdani vs Sugeno', 'Fuzzy vs crisp consequents.', 'Choose a type.', 'Sugeno ≈ 16.83', 'Rules', 'Output', 'Apply.']
    ],
    F: [
      { term: 'Fuzzy inference system', alias: ['fuzzy inference system', 'fis', 'fuzzy controller', 'fuzzy expert system'], def: 'A mapping from crisp inputs to outputs via fuzzy IF–THEN rules.', purpose: 'Decisions from linguistic rules.', how: 'Fuzzify → rules → implication → aggregate → defuzzify.', example: 'Tipping system.', related: 'Mamdani inference', deep: '<p>Two main types: Mamdani and Sugeno (TSK).</p>' },
      { term: 'Mamdani inference', alias: ['mamdani', 'mamdani inference', 'max-min inference', 'clipping'], def: 'FIS with fuzzy consequents, min implication and max aggregation.', purpose: 'Interpretable control.', how: 'Clip consequents at firing strengths.', example: 'cheap clipped at 0.4.', related: 'Sugeno inference', deep: '<p>Larsen variant scales instead of clipping.</p>' },
      { term: 'Fuzzification', alias: ['fuzzification', 'fuzzify'], def: 'Converting a crisp input to membership degrees in each term.', purpose: 'Enter the fuzzy domain.', how: 'Evaluate each MF.', example: 'good(3) = 0.6.', related: 'Membership function', deep: '<p>Singleton fuzzification is the common choice.</p>' },
      { term: 'Firing strength', alias: ['firing strength', 'rule strength', 'degree of fulfilment', 'activation'], def: 'How strongly a rule’s antecedent is satisfied.', purpose: 'Weights the consequent.', how: 'AND = t-norm, OR = s-norm of degrees.', example: 'R2 = 0.6.', related: 'Implication', deep: '<p>Rule weights can scale it further.</p>' },
      { term: 'Implication (fuzzy)', alias: ['implication', 'min implication', 'larsen', 'product implication'], def: 'Shaping a consequent by the firing strength.', purpose: 'Rule output set.', how: 'min (clip) or product (scale).', example: 'generous capped at 0.714.', related: 'Aggregation', deep: '<p>Clipping loses shape above the cap; scaling keeps it.</p>' },
      { term: 'Aggregation', alias: ['aggregation', 'max aggregation', 'combine rules'], def: 'Combining all rule outputs into one fuzzy set.', purpose: 'Single output set.', how: 'Pointwise max (or sum).', example: 'Union of clipped triangles.', related: 'Defuzzification', deep: '<p>Sum aggregation counts overlapping support twice.</p>' },
      { term: 'Defuzzification', alias: ['defuzzification', 'centroid', 'centre of gravity', 'center of gravity', 'cog', 'mean of maximum', 'mom', 'bisector'], def: 'Turning the output fuzzy set into a crisp number.', purpose: 'Actionable output.', how: 'Centroid ∫yμ/∫μ; MOM; bisector.', example: 'Centroid 16.16, MOM 25.', related: 'Aggregation', deep: '<p>Centroid is smooth; MOM can jump between plateaus.</p>' }
    ],
    G: function () {
      const F = VCS.fz, r = F.mamdani(3, 8), mom = F.mamdani(3, 8, { defuzz: 'mom' }).tip, prod = F.mamdani(3, 8, { impl: 'prod' }).tip, w = r.fire, sug = Math.round((w[0] * 5 + w[1] * 15 + w[2] * 25) / (w[0] + w[1] + w[2]) * 1e4) / 1e4;
      return {
        intro: 'Service s = 3, food f = 8; poor tri(0,0,5), good tri(0,5,10), excellent tri(5,10,10); rancid tri(0,0,7), delicious tri(3,10,10); tip cheap tri(0,5,10), average tri(10,15,20), generous tri(20,25,30).',
        steps: [
          ['Fuzzify', `<div class="calc">poor ${r.fz.service.poor}, good ${r.fz.service.good}, excellent ${r.fz.service.excellent} · rancid ${r.fz.food.rancid}, delicious ${r.fz.food.delicious}</div>`],
          ['Rules', `<div class="calc">R1 = max(${r.fz.service.poor}, ${r.fz.food.rancid}) = ${w[0]} · R2 = ${w[1]} · R3 = max(${r.fz.service.excellent}, ${r.fz.food.delicious}) = ${w[2]}</div>`],
          ['Implication', `<div class="calc">clip cheap at ${w[0]}, average at ${w[1]}, generous at ${w[2]}</div>`],
          ['Aggregate', '<div class="calc">μ_out(y) = max of the three clipped triangles</div>'],
          ['Centroid', `<div class="calc">∫yμ / ∫μ ≈ (3.2·5 + 4.2·15 + 4.59·25) / 11.99 = ${r.tip} %</div>`],
          ['Alternatives', `<div class="calc">MOM = ${mom} % · Larsen (product) centroid = ${prod} % · Sugeno (5, 15, 25) = ${sug} %</div>`]
        ],
        result: `<p>Mediocre service but good food gives a tip of about ${r.tip.toFixed(1)} %.</p>`,
        interpret: 'The centroid blends all three rules in proportion to their clipped areas; MOM only looks at the strongest rule.',
        tryit: ['Inputs s = 9, f = 9: tip (centroid)?', `<div class="calc">≈ <span class="hl">${F.mamdani(9, 9).tip}</span> %</div>`],
        verify: { fz: [r.fz.service.poor, r.fz.service.good, r.fz.service.excellent, r.fz.food.rancid, r.fz.food.delicious], fire: w, tip: r.tip, mom, prod, sug, hi: F.mamdani(9, 9).tip, lo: F.mamdani(1, 1).tip }
      };
    },
    H: {
      tables: [
        { title: 'Tipping run (s = 3, f = 8)', head: ['Rule', 'Antecedent', 'Strength', 'Consequent'], rows: [['R1', 'poor(.4) OR rancid(0)', '0.4', 'cheap clipped at 0.4'], ['R2', 'good(.6)', '0.6', 'average clipped at 0.6'], ['R3', 'excellent(0) OR delicious(.714)', '0.714', 'generous clipped at 0.714']] },
        { title: 'Defuzzifiers', head: ['Method', 'Formula', 'Here', 'Character'], rows: [['Centroid', '∫yμ/∫μ', '16.16', 'Smooth, most used'], ['Mean of maximum', 'Middle of top plateau', '25', 'Jumpy'], ['Bisector', 'Splits area in half', '≈ 16', 'Smooth'], ['Weighted average (Sugeno)', 'Σwz/Σw', '16.83', 'Cheap']] },
        { title: 'Mamdani vs Sugeno', head: ['Aspect', 'Mamdani', 'Sugeno'], rows: [['Consequent', 'Fuzzy set', 'Constant / linear'], ['Defuzzify', 'Centroid etc.', 'Weighted average'], ['Interpretability', 'High', 'Lower'], ['Cost', 'Higher', 'Low'], ['Learning', 'Harder', 'ANFIS']] }
      ],
      choose: { options: ['Mamdani + centroid', 'Sugeno', 'Mean of maximum'], questions: [['Experts must read and edit every rule’s output', [3, 1, 0], [1, 0, 0], 'Interpretable.'], ['Tune from data with gradient descent on a microcontroller', [0, 3, 0], [0, 1, 0], 'Sugeno/ANFIS.'], ['Output must be the single most-supported category value', [1, 0, 3], [0, 0, 1], 'MOM.']] }
    },
    I: {
      adv: [['Linguistic rules', 'Expert knowledge in.'], ['Smooth outputs', 'Continuous steps.'], ['No plant model needed', 'Rules suffice.'], ['Robust', 'Tolerates noise.']],
      dis: [['Rule explosion', 'kⁿ rules.'], ['Hand tuning', 'MFs and rules.'], ['Centroid cost', 'Integration.']],
      lim: [['No stability proof by default', 'Control theory needed.'], ['Hard to learn', 'Use ANFIS.'], ['Many design choices', 'Operators, defuzzifier.']],
      apps: [['Appliances', ''], ['HVAC', ''], ['Automotive', ''], ['Decision support', '']]
    },
    J: {
      defs: [['Fuzzification', `Mapping crisp inputs to ${kw('membership degrees')}.`], ['Implication (Mamdani)', `${kw('Clip')} the consequent at the firing strength.`], ['Centroid', `${kw('∫yμ / ∫μ')} of the aggregated set.`]],
      two: [['List the steps of Mamdani inference.', '<p>Fuzzify, rules, implication, aggregate, defuzzify.</p>'], ['Compare centroid and MOM.', '<p>Smooth vs jumpy.</p>'], ['Mamdani vs Sugeno consequents?', '<p>Fuzzy set vs function.</p>']],
      five: [['Run a given two-input rule base on crisp inputs and find each rule’s strength.', '<p>Worked in G.</p>'], ['Sketch the aggregated output and estimate its centroid.', '<p>Area–centre method.</p>']],
      ten: [['Design a small Mamdani system (MFs, rules), run it for given inputs, defuzzify by centroid, and compare with Sugeno.', '<p>Full answer.</p>']],
      numerical: [['R3 strength (s = 3, f = 8)?', '<div class="calc"><span class="hl">0.714</span></div>'], ['Centroid tip?', '<div class="calc"><span class="hl">≈ 16.16 %</span></div>'], ['Sugeno tip with 5/15/25?', '<div class="calc"><span class="hl">≈ 16.83 %</span></div>']],
      marks: '<ul class="mb-0"><li>Fuzzify: 2.</li><li>Rules: 3.</li><li>Aggregate/defuzzify: 5.</li></ul>',
      keywords: ['Mamdani', 'fuzzy inference system', 'fuzzification', 'rule base', 'firing strength', 'AND min', 'OR max', 'implication', 'clipping', 'Larsen', 'aggregation', 'defuzzification', 'centroid', 'mean of maximum', 'Sugeno']
    },
    K: [
      { t: 'num', q: 'poor = tri(0, 0, 5). Degree of poor at service 3?', a: 0.4, tol: 0.001, why: '1 − 3/5.' },
      { t: 'num', q: 'Rule “IF A OR B” with μ_A = 0 and μ_B = 0.714. Firing strength?', a: 0.714, tol: 0.001, why: 'OR = max.' },
      { t: 'num', q: 'Non-overlapping clipped sets: areas 3.2, 4.2, 4.59 with centres 5, 15, 25. Centroid (2 d.p.)?', a: 16.16, tol: 0.02, why: 'Σ area·centre / Σ area.' },
      { t: 'mcq', q: 'In Mamdani min implication, a consequent set is…', o: ['clipped at the firing strength', 'scaled by the firing strength', 'replaced by a constant', 'unchanged'], a: 0, why: 'Clip.', no: [null, 'Larsen.', 'Sugeno.', 'No.'] },
      { t: 'tf', q: 'True or false: Sugeno systems output a firing-strength-weighted average of crisp consequents.', a: true, why: 'TSK.' },
      { t: 'tf', q: 'True or false: mean of maximum always changes smoothly with the inputs.', a: false, why: 'It jumps between plateaus.' },
      { t: 'fill', q: 'Combining all rule outputs into one fuzzy set with max is called ____.', a: ['aggregation'], why: 'Aggregation.' },
      { t: 'match', q: 'Match the step to its operation.', o: [['Fuzzify', 'evaluate input MFs'], ['Rule evaluation', 'AND = min, OR = max'], ['Implication', 'clip consequent'], ['Defuzzify', 'centroid']], why: 'Pipeline.' },
      { t: 'scn', q: 'A controller’s output jumps when an input crosses a value, though the rules overlap smoothly. Likely cause?', o: ['Mean-of-maximum defuzzification', 'Centroid defuzzification', 'Too many rules', 'Triangular MFs'], a: 0, why: 'MOM jumps.', no: [null, 'Smooth.', 'Not the cause.', 'Fine.'] },
      { t: 'order', q: 'Order the Mamdani steps.', o: ['Fuzzify inputs', 'Evaluate rule antecedents', 'Apply implication', 'Aggregate outputs', 'Defuzzify'], why: 'Pipeline.' }
    ],
    L: { scenario: 'Run a Mamdani fuzzy system for given inputs.', model: '<p>“<b>Fuzzify</b>: service 3 → poor 0.4, good 0.6; food 8 → delicious 0.714. <b>Rules</b> (OR = max): R1 cheap 0.4, R2 average 0.6, R3 generous 0.714. <b>Implication</b>: clip each output triangle at its strength. <b>Aggregate</b> with max. <b>Defuzzify</b> by centroid: the clipped triangles don’t overlap, so y* = Σ area·centre / Σ area = (3.2·5 + 4.2·15 + 4.59·25)/11.99 ≈ <b>16.2 %</b>. Mean of maximum would give 25 %; a Sugeno system with constants 5/15/25 gives ≈ 16.8 %.”</p>', checklist: ['Fuzzify', 'Rule strengths', 'Implication', 'Aggregation', 'Centroid', 'Alternatives', 'Mamdani vs Sugeno'] },
    M: {
      myths: [['Defuzzify each rule then average.', 'That is Sugeno-style; Mamdani aggregates first.', ''], ['OR uses min.', 'OR = max.', ''], ['Centroid = peak of the tallest set.', 'That is MOM.', ''], ['Fuzzy output is random.', 'Fully deterministic.', ''], ['More rules always better.', 'Rule explosion, overfitting.', '']],
      sheet: { def: 'Crisp in → fuzzy rules → crisp out.', flow: 'fuzzify → AND/OR → clip → max → centroid', points: ['AND = min, OR = max.', 'Clip at w (Mamdani).', 'Scale by w (Larsen).', 'Aggregate with max.', 'Centroid ∫yμ/∫μ.', 'Sugeno: Σwz/Σw.'], keywords: ['Mamdani', 'firing strength', 'centroid', 'Sugeno'], formula: 'y* = ∫ y μ(y) dy / ∫ μ(y) dy' }
    }
  });
})();
