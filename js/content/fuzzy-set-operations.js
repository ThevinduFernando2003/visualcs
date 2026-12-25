/* VisualCS content — fuzzy set operations: standard complement, union (max) and intersection (min), the t-norm / s-norm families (product, Łukasiewicz, drastic; probabilistic and bounded sum), Sugeno and Yager complements, De Morgan’s laws, and why excluded middle and contradiction fail (sections A–M). Simulation: js/viz/fuzzy-set-operations.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('fuzzy-set-operations', {
    tagline: 'Fuzzy sets combine pointwise. The standard operations are <b>complement 1 − μ</b>, <b>union max</b> and <b>intersection min</b>. More generally any <b>t-norm</b> can serve as AND (product, Łukasiewicz) and any <b>s-norm</b> as OR (probabilistic sum, bounded sum). De Morgan’s laws still hold, but <b>A ∪ Ā ≠ X</b> and <b>A ∩ Ā ≠ ∅</b>: excluded middle fails.',
    A: {
      what: '<p>For fuzzy sets A and B on the same universe X, operations work <b>element by element</b> on the membership degrees.</p><p><b>Standard (Zadeh) operations:</b></p><ul><li>Complement: μ<sub>Ā</sub>(x) = 1 − μ<sub>A</sub>(x).</li><li>Union: μ<sub>A∪B</sub>(x) = max(μ<sub>A</sub>(x), μ<sub>B</sub>(x)).</li><li>Intersection: μ<sub>A∩B</sub>(x) = min(μ<sub>A</sub>(x), μ<sub>B</sub>(x)).</li><li>Subset: A ⊆ B iff μ<sub>A</sub>(x) ≤ μ<sub>B</sub>(x) for all x.</li><li>Equality: identical degrees everywhere.</li></ul><p><b>t-norms</b> (fuzzy AND) are commutative, associative and monotone, with 1 as identity:</p><ul><li><b>minimum</b>: min(a, b), the largest t-norm.</li><li><b>algebraic product</b>: ab.</li><li><b>Łukasiewicz</b> (bounded difference): max(0, a + b − 1).</li><li><b>drastic product</b>: the smallest t-norm.</li></ul><p>Every t-norm lies between drastic and min.</p><p><b>s-norms (t-conorms)</b> are fuzzy OR, with 0 as identity:</p><ul><li><b>maximum</b>.</li><li><b>probabilistic sum</b>: a + b − ab.</li><li><b>bounded sum</b>: min(1, a + b).</li><li><b>drastic sum</b>.</li></ul><p>Each t-norm T has a dual s-norm S(a, b) = 1 − T(1 − a, 1 − b).</p><p><b>Parametric complements</b> satisfy c(0) = 1, c(1) = 0 and are monotone:</p><ul><li><b>Sugeno</b>: (1 − a)/(1 + λa), λ &gt; −1.</li><li><b>Yager</b>: (1 − a<sup>w</sup>)<sup>1/w</sup>.</li></ul><p>Both reduce to 1 − a at λ = 0 and w = 1.</p><p><b>Which laws survive?</b></p><ul><li>Commutativity, associativity, distributivity (for max/min), idempotence, involution and <b>De Morgan’s laws</b> all hold.</li><li>The <b>law of excluded middle</b> (A ∪ Ā = X) and the <b>law of contradiction</b> (A ∩ Ā = ∅) <b>fail</b>. For warm, max(min(μ, 1 − μ)) = 0.4 at 30 °C.</li></ul><p>This is the price of graded membership: something can be partly warm and partly not warm.</p>',
      why: 'Every fuzzy rule (“IF service is good AND food is delicious…”) is evaluated with these operators, and the choice of t-norm changes controller behaviour.',
      problem: 'Generalise AND, OR and NOT from {0,1} to [0,1] while keeping as many classical laws as possible.',
      where: 'Rule antecedents in fuzzy controllers, combining evidence in decision support, fuzzy database queries, image fusion.',
      happens: 'Align sets on a common universe → pick complement / t-norm / s-norm → apply element-wise → check properties.',
      model: '<b>Mixing paint:</b> intersection with min is like keeping the dimmer of two lamps; product is like light passing through two tinted filters, so each one dims it further. Union with max is the brighter lamp; probabilistic sum is two lamps shining on the same spot.',
      outcomes: ['Compute complement, union and intersection.', 'Use product, Łukasiewicz and probabilistic-sum operators.', 'State t-norm/s-norm axioms and duality.', 'Apply Sugeno and Yager complements.', 'Show De Morgan holds and excluded middle fails.']
    },
    B: {
      title: 'Warm AND humid',
      story: 'An air-conditioning controller had to decide how “uncomfortable” a room was, defined as warm AND humid. With min, 25 °C at 80 % humidity scored min(1, 0.8) = 0.8. A colleague argued that two partial conditions should reinforce each other’s weakness, so they tried the product, which gave 0.8 too at that point but only 0.35 at 20 °C (0.7 × 0.5) instead of min’s 0.5. The product made the unit react only when both conditions were strong. For the alarm (“warm OR humid”) they used the probabilistic sum, so that two moderate signals added up: 0.7 and 0.5 gave 0.85 instead of max’s 0.7.',
      life: [['🎨', 'Two filters', 'Product t-norm.'], ['💡', 'Brighter lamp', 'Max union.'], ['🔦', 'Two torches on one spot', 'Probabilistic sum.'], ['🌗', 'Half-moon', 'Partly lit and partly not.'], ['⚖️', 'Weakest link', 'Min AND.']],
      tech: [['Rule antecedents', 'AND/OR', ''], ['Evidence fusion', 'Probabilistic sum', ''], ['Fuzzy SQL', 'Graded WHERE', ''], ['Image fusion', 'Pixel-wise max/min', '']],
      map: [['Weakest condition', 'min', ''], ['Filters stacking', 'product', ''], ['Brighter lamp', 'max', ''], ['Not warm', '1 − μ', '']],
      reality: 'Mamdani controllers mostly use min/max; Sugeno-type and neuro-fuzzy systems prefer product because it is differentiable.'
    },
    C: {
      intro: 'Pointwise operators and their families.',
      math: `<div class="formula">Ā = 1 − μ<sub>A</sub> · A ∪ B = max · A ∩ B = min</div>
        <div class="formula">t-norms: min ≥ ab ≥ max(0, a+b−1) ≥ drastic · s-norms: max ≤ a+b−ab ≤ min(1, a+b) ≤ drastic</div>
        <div class="formula">S(a,b) = 1 − T(1−a, 1−b) · De Morgan holds · A ∪ Ā ≠ X, A ∩ Ā ≠ ∅</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Operator families', desc: 'AND, OR, NOT for degrees.',
        nodes: [['a', 10, 90, 180, 60, 'Sets A, B', 'on one universe', 'slate'], ['t', 260, 10, 260, 60, 't-norm (AND)', 'min · product · Łukasiewicz', 'blue'], ['s', 260, 90, 260, 60, 's-norm (OR)', 'max · prob. sum · bounded', 'green'], ['c', 260, 170, 260, 60, 'Complement (NOT)', '1−a · Sugeno · Yager', 'purple'], ['l', 600, 90, 240, 60, 'Laws', 'De Morgan ✓ · LEM ✗', 'amber'], ['r', 900, 90, 180, 60, 'Rule firing', 'antecedents', 'red']],
        edges: [['a', 't', ''], ['a', 's', ''], ['a', 'c', ''], ['t', 'l', ''], ['s', 'l', ''], ['c', 'l', ''], ['l', 'r', '']]
      },
      legend: [['blue', 'AND'], ['green', 'OR'], ['purple', 'NOT'], ['amber', 'Properties']]
    },
    D: {
      intro: 'Overlay two membership curves and watch union, intersection and complement form point by point. Then switch the t-norm and s-norm with a slider and see how much lower the product and Łukasiewicz ANDs sit. Finally shade A ∩ Ā to show excluded middle failing. The sliders choose the operator and the Sugeno λ.',
      whatif: 'Which t-norm makes A ∩ Ā = ∅ true again? What does it cost?',
      reality: 'Łukasiewicz AND/OR satisfy excluded middle and contradiction, but they lose idempotence (A ∩ A ≠ A) and distributivity.'
    },
    E: [
      ['Complement', '1 − μ.', 'Fuzzy NOT.', 'not warm(20) = 0.3', 'A', 'Ā', 'Union.'],
      ['Union & intersection', 'max and min.', 'Standard OR/AND.', 'min(0.7, 0.5) = 0.5', 'A, B', 'A∪B, A∩B', 'Families.'],
      ['t-norms', 'min, product, Łukasiewicz, drastic.', 'Other ANDs.', '0.7·0.5 = 0.35', 'a, b', 'T(a,b)', 'OR.'],
      ['s-norms', 'max, prob. sum, bounded.', 'Other ORs.', '0.7+0.5−0.35 = 0.85', 'a, b', 'S(a,b)', 'Complements.'],
      ['Param. complements', 'Sugeno λ, Yager w.', 'Tunable NOT.', 'λ=2: 0.3/2.4 = 0.125', 'a', 'c(a)', 'Laws.'],
      ['Laws', 'De Morgan ✓, LEM ✗.', 'What survives.', 'max(A∩Ā) = 0.4', 'A, Ā', 'Overlap', 'Rules.']
    ],
    F: [
      { term: 'Fuzzy complement', alias: ['fuzzy complement', 'complement', 'fuzzy not', 'negation'], def: 'Standard NOT: 1 − μ.', purpose: 'Degree of not belonging.', how: 'Element-wise.', example: 'not warm(20) = 0.3.', related: 'Sugeno complement', deep: '<p>Any monotone c with c(0)=1, c(1)=0 is a complement; involutive ones satisfy c(c(a)) = a.</p>' },
      { term: 'Fuzzy union', alias: ['fuzzy union', 'max', 'fuzzy or', 'union'], def: 'Standard OR: max(μ_A, μ_B).', purpose: 'Combine alternatives.', how: 'Element-wise max.', example: 'warm ∪ humid at 20 = 0.7.', related: 's-norm', deep: '<p>Max is the smallest s-norm.</p>' },
      { term: 'Fuzzy intersection', alias: ['fuzzy intersection', 'min', 'fuzzy and', 'intersection'], def: 'Standard AND: min(μ_A, μ_B).', purpose: 'Require both.', how: 'Element-wise min.', example: 'warm ∩ humid at 20 = 0.5.', related: 't-norm', deep: '<p>Min is the largest t-norm and the only idempotent one.</p>' },
      { term: 't-norm', alias: ['t-norm', 'triangular norm', 'algebraic product', 'lukasiewicz', 'bounded difference', 'drastic product'], def: 'A commutative, associative, monotone AND with identity 1.', purpose: 'Family of intersections.', how: 'min, ab, max(0,a+b−1), drastic.', example: '0.7·0.5 = 0.35.', related: 's-norm', deep: '<p>drastic ≤ T ≤ min for every t-norm.</p>' },
      { term: 's-norm', alias: ['s-norm', 't-conorm', 'probabilistic sum', 'bounded sum', 'algebraic sum'], def: 'A commutative, associative, monotone OR with identity 0.', purpose: 'Family of unions.', how: 'max, a+b−ab, min(1,a+b), drastic.', example: '0.7 ⊕ 0.5 = 0.85.', related: 't-norm', deep: '<p>Dual: S(a,b) = 1 − T(1−a, 1−b).</p>' },
      { term: 'Sugeno complement', alias: ['sugeno complement', 'yager complement', 'lambda complement'], def: 'Parametric NOT: (1−a)/(1+λa); Yager (1−a^w)^(1/w).', purpose: 'Tunable negation.', how: 'λ = 0 or w = 1 gives 1 − a.', example: 'λ = 2, a = 0.7 → 0.125.', related: 'Fuzzy complement', deep: '<p>Both are involutive.</p>' },
      { term: 'Law of excluded middle', alias: ['excluded middle', 'law of contradiction', 'de morgan', "de morgan's laws"], def: 'A ∪ Ā = X; fails for fuzzy sets with max/min.', purpose: 'Marks fuzzy vs crisp logic.', how: 'max(μ, 1−μ) &lt; 1 when 0 &lt; μ &lt; 1.', example: 'warm: cover 0.6, overlap 0.4.', related: 'Fuzzy complement', deep: '<p>De Morgan still holds: ¬(A∪B) = Ā ∩ B̄.</p>' }
    ],
    G: function () {
      const F = VCS.fz, A = F.WARM, B = F.HUMID, L = F.laws(A), dm1 = F.comp(F.union(A, B)), dm2 = F.inter(F.comp(A), F.comp(B));
      return {
        intro: 'warm = {0, 0.2, 0.7, 1, 0.6, 0.1} and humid = {0.1, 0.3, 0.5, 0.8, 1, 0.9} over {10, 15, 20, 25, 30, 35} °C.',
        steps: [
          ['Complement', `<div class="calc">not warm = [${F.comp(A).join(', ')}]</div>`],
          ['Union / intersection', `<div class="calc">max = [${F.union(A, B).join(', ')}] · min = [${F.inter(A, B).join(', ')}]</div>`],
          ['Other t-norms', `<div class="calc">product = [${F.inter(A, B, 'product').join(', ')}] · Łukasiewicz = [${F.inter(A, B, 'lukasiewicz').join(', ')}]</div>`],
          ['Other s-norms', `<div class="calc">prob. sum = [${F.union(A, B, 'probsum').join(', ')}] · bounded = [${F.union(A, B, 'bounded').join(', ')}]</div>`],
          ['Laws', `<div class="calc">De Morgan: 1 − (A∪B) = [${dm1.join(', ')}] = Ā ∩ B̄ ✓ · A ∪ Ā min = ${L.cover} ≠ 1, A ∩ Ā max = ${L.overlap} ≠ 0</div>`]
        ],
        result: '<p>At 20 °C: AND gives 0.5 (min), 0.35 (product) or 0.2 (Łukasiewicz); OR gives 0.7 (max), 0.85 (prob. sum) or 1 (bounded).</p>',
        interpret: 'Stronger AND operators are stricter; stronger ORs let moderate evidence accumulate.',
        tryit: ['Sugeno complement λ = 2 of 0.7?', '<div class="calc">0.3 / (1 + 1.4) = <span class="hl">0.125</span></div>'],
        verify: { not: F.comp(A), max: F.union(A, B), min: F.inter(A, B), prod: F.inter(A, B, 'product'), luk: F.inter(A, B, 'lukasiewicz'), ps: F.union(A, B, 'probsum'), bs: F.union(A, B, 'bounded'), sugeno: F.comp(A, 'sugeno', 2), dm: JSON.stringify(dm1) === JSON.stringify(dm2), cover: L.cover, overlap: L.overlap }
      };
    },
    H: {
      tables: [
        { title: 'Operators at a = 0.7, b = 0.5', head: ['Family', 'Operator', 'Formula', 'Value'], rows: [['AND', 'min', 'min(a,b)', '0.5'], ['AND', 'product', 'ab', '0.35'], ['AND', 'Łukasiewicz', 'max(0,a+b−1)', '0.2'], ['OR', 'max', 'max(a,b)', '0.7'], ['OR', 'prob. sum', 'a+b−ab', '0.85'], ['OR', 'bounded', 'min(1,a+b)', '1']] },
        { title: 'Which classical laws hold (max/min)?', head: ['Law', 'Holds?'], rows: [['Commutative, associative', 'Yes'], ['Distributive', 'Yes'], ['Idempotent (A∩A = A)', 'Yes'], ['Involution', 'Yes'], ['De Morgan', 'Yes'], ['Excluded middle A∪Ā = X', 'No'], ['Contradiction A∩Ā = ∅', 'No']] },
        { title: 't-norm axioms', head: ['Axiom', 'Statement'], rows: [['Boundary', 'T(a,1) = a'], ['Monotone', 'a ≤ c ⇒ T(a,b) ≤ T(c,b)'], ['Commutative', 'T(a,b) = T(b,a)'], ['Associative', 'T(a,T(b,c)) = T(T(a,b),c)']] }
      ],
      choose: { options: ['min / max', 'product / prob. sum', 'Łukasiewicz'], questions: [['Classic interpretable Mamdani controller', [3, 1, 0], [1, 0, 0], 'Standard.'], ['Gradient-trained neuro-fuzzy system', [0, 3, 0], [0, 1, 0], 'Differentiable.'], ['You need A ∩ Ā = ∅ to hold', [0, 0, 3], [0, 0, 1], 'Łukasiewicz.']] }
    },
    I: {
      adv: [['Pointwise and cheap', 'Simple arithmetic.'], ['Families to tune', 'Pick strictness.'], ['De Morgan holds', 'Familiar algebra.'], ['Extends crisp logic', 'Same at 0/1.']],
      dis: [['Excluded middle fails', 'Counter-intuitive.'], ['Choice is subjective', 'Different answers.'], ['No single “right” AND', 'Context-dependent.']],
      lim: [['Distributivity lost for product', 'Algebra changes.'], ['Idempotence only for min', 'A∩A shrinks with product.'], ['Interaction ignored', 'Independent pointwise.']],
      apps: [['Rule antecedents', ''], ['Evidence fusion', ''], ['Fuzzy queries', ''], ['Image fusion', '']]
    },
    J: {
      defs: [['Fuzzy union', `${kw('max')}(μ_A, μ_B).`], ['t-norm', `Commutative, associative, monotone AND with ${kw('identity 1')}.`], ['Excluded middle', `${kw('A ∪ Ā = X')}; fails for fuzzy sets.`]],
      two: [['Compute A ∪ B, A ∩ B and Ā for two given sets.', '<p>Element-wise max, min, 1 − μ.</p>'], ['Name three t-norms.', '<p>min, product, Łukasiewicz.</p>'], ['Show excluded middle fails.', '<p>max(μ, 1−μ) &lt; 1.</p>']],
      five: [['Verify De Morgan’s law on given sets.', '<p>Compute both sides.</p>'], ['Compare min and product intersections.', '<p>Strictness, idempotence, differentiability.</p>']],
      ten: [['Define fuzzy complement, union and intersection, the t-norm/s-norm families, and discuss which classical laws hold.', '<p>Full answer.</p>']],
      numerical: [['Product AND of 0.7, 0.5?', '<div class="calc"><span class="hl">0.35</span></div>'], ['Prob. sum of 0.7, 0.5?', '<div class="calc"><span class="hl">0.85</span></div>'], ['Łukasiewicz AND of 0.7, 0.5?', '<div class="calc"><span class="hl">0.2</span></div>']],
      marks: '<ul class="mb-0"><li>Operations: 4.</li><li>Families: 3.</li><li>Laws: 3.</li></ul>',
      keywords: ['complement', 'union', 'intersection', 'max', 'min', 't-norm', 's-norm', 'product', 'probabilistic sum', 'Łukasiewicz', 'bounded sum', 'Sugeno', 'Yager', 'De Morgan', 'excluded middle']
    },
    K: [
      { t: 'num', q: 'Algebraic product t-norm of 0.7 and 0.5?', a: 0.35, tol: 0.001, why: '0.7 × 0.5.' },
      { t: 'num', q: 'Probabilistic sum of 0.7 and 0.5?', a: 0.85, tol: 0.001, why: 'a + b − ab.' },
      { t: 'num', q: 'Sugeno complement with λ = 2 of a = 0.7?', a: 0.125, tol: 0.001, why: '0.3/2.4.' },
      { t: 'mcq', q: 'Standard fuzzy intersection is…', o: ['min', 'max', 'product', '1 − μ'], a: 0, why: 'Zadeh AND.', no: [null, 'Union.', 'Another t-norm.', 'Complement.'] },
      { t: 'tf', q: 'True or false: for fuzzy sets with max/min, A ∪ Ā always equals the universe.', a: false, why: 'Excluded middle fails.' },
      { t: 'tf', q: 'True or false: De Morgan’s laws hold for standard fuzzy operations.', a: true, why: 'They do.' },
      { t: 'fill', q: 'Every t-norm lies between the drastic product and ____.', a: ['min', 'minimum'], why: 'Bounds.' },
      { t: 'match', q: 'Match the operator to its formula.', o: [['Product', 'ab'], ['Łukasiewicz AND', 'max(0, a+b−1)'], ['Probabilistic sum', 'a + b − ab'], ['Bounded sum', 'min(1, a+b)']], why: 'Formulas.' },
      { t: 'scn', q: 'You want two moderate alarms to reinforce each other into a stronger alarm. Which OR?', o: ['Probabilistic sum', 'max', 'min', 'complement'], a: 0, why: 'Accumulates.', no: [null, 'Ignores the weaker.', 'That is AND.', 'NOT.'] },
      { t: 'order', q: 'Order t-norms from largest to smallest at (0.7, 0.5).', o: ['min (0.5)', 'product (0.35)', 'Łukasiewicz (0.2)', 'drastic (0)'], why: 'Bounds.' }
    ],
    L: { scenario: 'Define fuzzy operations and test classical laws.', model: '<p>“Fuzzy operations are pointwise: <b>complement</b> 1 − μ, <b>union</b> max, <b>intersection</b> min. More generally AND is any <b>t-norm</b> (min, product ab, Łukasiewicz max(0,a+b−1)) and OR any <b>s-norm</b> (max, a+b−ab, min(1,a+b)), dual via S = 1 − T(1−a,1−b). For warm and humid at 20 °C: min 0.5, product 0.35, max 0.7, prob. sum 0.85. <b>De Morgan</b> holds, but <b>excluded middle</b> fails: for warm, min(A∪Ā) = 0.6 and max(A∩Ā) = 0.4.”</p>', checklist: ['Complement', 'Union', 'Intersection', 't-norms', 's-norms', 'Duality', 'De Morgan', 'Excluded middle'] },
    M: {
      myths: [['Fuzzy AND must be min.', 'Any t-norm.', ''], ['A ∩ Ā = ∅ always.', 'Fails for fuzzy.', ''], ['Product is the probability of both.', 'No independence assumption here.', ''], ['Max and prob. sum agree.', 'Prob. sum is larger.', ''], ['Complement must be 1 − μ.', 'Sugeno, Yager too.', '']],
      sheet: { def: 'Pointwise NOT/OR/AND on degrees.', flow: 'A, B → c / S / T → element-wise result', points: ['Ā = 1 − μ.', '∪ = max, ∩ = min.', 'T: min ≥ ab ≥ Łuk.', 'S: max ≤ a+b−ab ≤ bounded.', 'De Morgan ✓.', 'LEM ✗.'], keywords: ['t-norm', 's-norm', 'complement', 'De Morgan'], formula: 'S(a,b) = 1 − T(1−a, 1−b)' }
    }
  });
})();
