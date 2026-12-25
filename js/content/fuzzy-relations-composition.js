/* VisualCS content — fuzzy relations: relation matrices, Cartesian product of fuzzy sets, projections, max-min and max-product composition worked cell by cell, reflexive / symmetric / max-min transitive relations, transitive closure and α-level equivalence classes, and the compositional rule of inference (sections A–M). Simulation: js/viz/fuzzy-relations-composition.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('fuzzy-relations-composition', {
    tagline: 'A <b>fuzzy relation</b> R ⊆ X × Y gives every pair (x, y) a degree μ<sub>R</sub>(x, y) ∈ [0, 1] and is written as a <b>matrix</b>. Chaining two relations uses <b>max-min composition</b>: (R ∘ S)(x, z) = max<sub>y</sub> min(R(x, y), S(y, z)), which is matrix multiplication with × → min and + → max. The same composition turns a rule into an inference: B′ = A′ ∘ R.',
    A: {
      what: '<p>A <b>fuzzy relation</b> R between universes X and Y is a fuzzy set on X × Y. For finite universes it is a matrix with rows x and columns y. Examples are “x is similar to y”, “x is much bigger than y” and “symptom x indicates disease y”.</p><p><b>Building relations:</b></p><ul><li>The <b>Cartesian product</b> of fuzzy sets A on X and B on Y is (A × B)(x, y) = min(μ<sub>A</sub>(x), μ<sub>B</sub>(y)), or the product.</li><li>The <b>projection</b> of R onto X is max<sub>y</sub> R(x, y), the row maxima. Onto Y it is the column maxima.</li><li><b>Cylindrical extension</b> goes the other way, spreading a set on X over all of Y.</li></ul><p><b>Composition.</b> With R on X × Y and S on Y × Z:</p><ul><li><b>max-min</b>: T(x, z) = max<sub>y</sub> min(R(x, y), S(y, z)).</li><li><b>max-product</b>: T(x, z) = max<sub>y</sub> R(x, y)·S(y, z).</li></ul><p>Mechanically this is <b>matrix multiplication</b>, with “multiply” replaced by min (or ×) and “add” replaced by max. Worked example, with R = [[0.6, 0.3, 0.8], [0.2, 0.9, 0.5]] and S = [[0.5, 0.7], [0.8, 0.1], [0.3, 0.6]]:</p><ul><li>T(x₁, z₁) = max(min(.6, .5), min(.3, .8), min(.8, .3)) = max(.5, .3, .3) = <b>0.5</b>.</li><li>The full max-min result is [[0.5, 0.6], [0.8, 0.5]].</li><li>The max-product result is [[0.30, 0.48], [0.72, 0.30]].</li></ul><p>Composition is associative but not commutative.</p><p><b>Properties of a relation on X × X:</b></p><ul><li><b>Reflexive</b>: R(x, x) = 1.</li><li><b>Symmetric</b>: R(x, y) = R(y, x).</li><li><b>Max-min transitive</b>: R ∘ R ⊆ R.</li></ul><p>A reflexive, symmetric relation is a <b>tolerance</b> (resemblance) relation. Adding transitivity makes it a <b>similarity</b> (fuzzy equivalence) relation. The <b>transitive closure</b> R ∪ R² ∪ … turns a tolerance into a similarity in at most n − 1 compositions. Every α-cut of a similarity relation is then a crisp equivalence relation, which gives a hierarchy of clusterings.</p><p><b>Compositional rule of inference</b> (generalised modus ponens): encode the rule “if x is A then y is B” as R = A × B. Given a fact x is A′, conclude B′ = A′ ∘ R.</p>',
      why: 'Relations capture graded associations (symptom → disease, similarity between items). Composition chains them and is the mechanism behind fuzzy inference and approximate reasoning.',
      problem: 'Represent and chain graded associations between sets of objects, and infer conclusions from fuzzy rules and facts.',
      where: 'Medical diagnosis (symptom–disease matrices), similarity-based clustering, fuzzy databases, the inference step of fuzzy controllers.',
      happens: 'Build R as a matrix (from data or A × B) → compose with another relation or a fact using max-min → read degrees, check properties, take closure / α-cuts.',
      model: '<b>A chain of introductions:</b> how well you can reach person z through some y depends on your weakest link in each chain (min), and you pick the best chain (max). That is exactly max-min composition.',
      outcomes: ['Represent a fuzzy relation as a matrix.', 'Form a Cartesian product and projections.', 'Compute max-min and max-product compositions.', 'Test reflexivity, symmetry and transitivity.', 'Compute a transitive closure and α-level classes.', 'Apply the compositional rule of inference.']
    },
    B: {
      title: 'Symptoms to diseases to treatments',
      story: 'A triage tool held two fuzzy relations. R linked two patients’ symptom profiles to three conditions; S linked those conditions to two treatments. To ask “how strongly does patient 2 point to treatment 1?”, it looked at every condition: patient 2 → condition 2 was 0.9, and condition 2 → treatment 1 was 0.8, so that chain scored min(0.9, 0.8) = 0.8. The other chains scored 0.2 and 0.3, so the answer was the best chain, 0.8. When a clinician preferred chains in which weak links multiply, they switched to max-product, and the score became 0.72.',
      life: [['🤝', 'Chain of introductions', 'Weakest link, best chain.'], ['🗺️', 'Connecting flights', 'Best route via a hub.'], ['👥', '“Looks like” relation', 'Similarity.'], ['🧬', 'Family resemblance', 'Tolerance, not transitive.'], ['📋', 'Symptom checklist', 'Relation matrix.']],
      tech: [['Diagnosis', 'Symptom–disease matrices', ''], ['Clustering', 'Similarity closure', ''], ['Fuzzy controllers', 'CRI', ''], ['Recommenders', 'Graded associations', '']],
      map: [['Link strength', 'R(x,y)', ''], ['Weakest link', 'min', ''], ['Best chain', 'max', ''], ['Whole network', 'R ∘ S', '']],
      reality: 'Early fuzzy diagnosis systems (e.g. CADIAG-2) composed symptom–disease relations with max-min rules over hundreds of entities.'
    },
    C: {
      intro: 'Relations as matrices; composition as min-max matrix product.',
      math: `<div class="formula">(A × B)(x,y) = min(μ_A(x), μ_B(y)) · proj_X R = max_y R(x,y)</div>
        <div class="formula">(R ∘ S)(x,z) = max_y min(R(x,y), S(y,z)) · max-product: max_y R(x,y)·S(y,z)</div>
        <div class="formula">transitive ⇔ R ∘ R ⊆ R · closure = R ∪ R² ∪ … · B′ = A′ ∘ (A × B)</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Composing relations', desc: 'X → Y → Z.',
        nodes: [['x', 10, 90, 160, 60, 'X', 'x₁, x₂', 'blue'], ['r', 220, 90, 200, 60, 'R (2×3)', 'X × Y', 'green'], ['y', 470, 90, 160, 60, 'Y', 'y₁, y₂, y₃', 'slate'], ['s', 680, 90, 200, 60, 'S (3×2)', 'Y × Z', 'green'], ['t', 930, 90, 160, 60, 'R ∘ S', '2×2, X × Z', 'purple']],
        edges: [['x', 'r', ''], ['r', 'y', ''], ['y', 's', ''], ['s', 't', 'max-min']]
      },
      legend: [['blue', 'Domain'], ['green', 'Relations'], ['purple', 'Composition']]
    },
    D: {
      intro: 'Watch R ∘ S fill in cell by cell: for each pair, the row of R and the column of S light up, the min of each pair appears and the max is chosen. Then compare max-product, take projections, test transitivity on a similarity matrix, compute its transitive closure, slide α to split elements into equivalence classes, and pick a fact A′ to push through a rule. The sliders set α and the fact.',
      whatif: 'If R ∘ S used min-max (min over y of max) instead, what would it mean?',
      reality: 'Large relational compositions are just sparse (max, min) semiring matrix products, the same algebra used for widest-path problems in graphs.'
    },
    E: [
      ['Relation matrix', 'Degrees for pairs.', 'Graded links.', 'R(x₁,y₃) = 0.8', 'Pairs', 'Matrix', 'Build.'],
      ['Cartesian product & projection', 'min(μ_A, μ_B); row/col max.', 'Build and summarise.', 'proj_X R = [0.8, 0.9]', 'Sets', 'Relation', 'Compose.'],
      ['Max-min composition', 'max over y of min.', 'Chain relations.', 'T(x₁,z₁) = 0.5', 'R, S', 'R ∘ S', 'Variant.'],
      ['Max-product', 'max over y of product.', 'Softer chaining.', 'T(x₂,z₁) = 0.72', 'R, S', 'R ∘ S', 'Properties.'],
      ['Properties & closure', 'Reflexive, symmetric, transitive.', 'Similarity.', 'closure in 3 steps', 'Tolerance', 'Similarity', 'Classes.'],
      ['Inference', 'B′ = A′ ∘ (A×B).', 'Reason with rules.', 'B′ = [0.6, 0.4]', 'Fact', 'Conclusion', 'Controllers.']
    ],
    F: [
      { term: 'Fuzzy relation', alias: ['fuzzy relation', 'relation matrix', 'fuzzy relations'], def: 'A fuzzy set on X × Y: a degree for each pair.', purpose: 'Graded associations.', how: 'Matrix with rows x, columns y.', example: 'symptom × disease.', related: 'Max-min composition', deep: '<p>Crisp relations are 0/1 matrices.</p>' },
      { term: 'Cartesian product (fuzzy)', alias: ['cartesian product', 'fuzzy cartesian product', 'a × b'], def: '(A×B)(x,y) = min(μ_A(x), μ_B(y)).', purpose: 'Build a relation from two sets.', how: 'Outer “min-product”.', example: 'Rule matrix A → B.', related: 'Compositional rule of inference', deep: '<p>Product variant: μ_A(x)·μ_B(y) (Larsen).</p>' },
      { term: 'Max-min composition', alias: ['max-min composition', 'composition', 'r ∘ s', 'max min'], def: '(R∘S)(x,z) = max_y min(R(x,y), S(y,z)).', purpose: 'Chain relations.', how: 'Matrix product with min for ×, max for +.', example: 'T = [[0.5,0.6],[0.8,0.5]].', related: 'Max-product composition', deep: '<p>Associative, not commutative; distributes over union.</p>' },
      { term: 'Max-product composition', alias: ['max-product composition', 'max product', 'max-prod'], def: '(R∘S)(x,z) = max_y R(x,y)·S(y,z).', purpose: 'Chaining that penalises two weak links.', how: 'Product instead of min.', example: 'T = [[0.3,0.48],[0.72,0.3]].', related: 'Max-min composition', deep: '<p>Always ≤ max-min.</p>' },
      { term: 'Projection', alias: ['projection', 'cylindrical extension'], def: 'Max over the dropped variable.', purpose: 'Summarise a relation onto one universe.', how: 'Row/column maxima.', example: 'proj_Y R = [0.6, 0.9, 0.8].', related: 'Fuzzy relation', deep: '<p>Cylindrical extension spreads a set back over X × Y.</p>' },
      { term: 'Similarity relation', alias: ['similarity relation', 'tolerance relation', 'fuzzy equivalence', 'transitive closure', 'reflexive', 'symmetric', 'transitive'], def: 'Reflexive, symmetric and max-min transitive.', purpose: 'Graded equivalence → clustering.', how: 'Close a tolerance by R ∪ R² ∪ …', example: 'α = 0.5 classes {1,2}, {3}, {4}.', related: 'Fuzzy relation', deep: '<p>α-cuts of a similarity relation are nested crisp partitions.</p>' },
      { term: 'Compositional rule of inference', alias: ['compositional rule of inference', 'cri', 'generalised modus ponens', 'generalized modus ponens'], def: 'Conclude B′ = A′ ∘ R from a fact A′ and rule relation R.', purpose: 'Approximate reasoning.', how: 'R = A × B, then max-min.', example: 'A′ = [0, .5, 1] → B′ = [.6, .4].', related: 'Max-min composition', deep: '<p>The basis of Mamdani inference.</p>' }
    ],
    G: function () {
      const F = VCS.fz, T = F.compose(F.R, F.S), P = F.compose(F.R, F.S, 'maxprod'), tr = F.composeTrace(F.R, F.S, 0, 0), cl = F.closure(F.SIM), A = [0.2, 1, 0.6], B = [0.7, 0.4], RAB = F.cart(A, B), Bp = F.cri([0, 0.5, 1], RAB);
      return {
        intro: 'R = [[0.6, 0.3, 0.8], [0.2, 0.9, 0.5]] (X × Y), S = [[0.5, 0.7], [0.8, 0.1], [0.3, 0.6]] (Y × Z).',
        steps: [
          ['Cell (x₁, z₁)', `<div class="calc">max(${tr.map(c => `min(${c.p}, ${c.q})`).join(', ')}) = max(${tr.map(c => c.v).join(', ')}) = ${T[0][0]}</div>`],
          ['Max-min R ∘ S', `<div class="calc">[[${T[0].join(', ')}], [${T[1].join(', ')}]]</div>`],
          ['Max-product', `<div class="calc">[[${P[0].join(', ')}], [${P[1].join(', ')}]]</div>`],
          ['Projections', `<div class="calc">proj<sub>X</sub> R = [${F.project(F.R, 0).join(', ')}] · proj<sub>Y</sub> R = [${F.project(F.R, 1).join(', ')}]</div>`],
          ['Closure', `<div class="calc">tolerance (reflexive ${F.reflexive(F.SIM)}, symmetric ${F.symmetric(F.SIM)}, transitive ${F.transitive(F.SIM)}) → closure in ${cl.steps} steps; α = 0.5 classes ${JSON.stringify(F.alphaClasses(cl.C, 0.5).map(g => g.map(i => i + 1)))}</div>`],
          ['Inference', `<div class="calc">R = A × B with A = [0.2, 1, 0.6], B = [0.7, 0.4]; A′ = [0, 0.5, 1] → B′ = A′ ∘ R = [${Bp.join(', ')}]</div>`]
        ],
        result: '<p>Max-min composition picks, for each pair, the strongest chain whose weakest link is as strong as possible.</p>',
        interpret: 'x₂ reaches z₁ at 0.8 via y₂; max-product lowers it to 0.72 because both links count.',
        tryit: ['Max-min (x₂, z₂)?', '<div class="calc">max(min(.2,.7), min(.9,.1), min(.5,.6)) = max(.2, .1, .5) = <span class="hl">0.5</span></div>'],
        verify: { T, P, px: F.project(F.R, 0), py: F.project(F.R, 1), props: [F.reflexive(F.SIM), F.symmetric(F.SIM), F.transitive(F.SIM)], closure: cl.C, steps: cl.steps, classes: F.alphaClasses(cl.C, 0.5), Bp }
      };
    },
    H: {
      tables: [
        { title: 'R ∘ S cell by cell (max-min)', head: ['Cell', 'mins over y₁, y₂, y₃', 'max'], rows: [['(x₁, z₁)', '0.5, 0.3, 0.3', '0.5'], ['(x₁, z₂)', '0.6, 0.1, 0.6', '0.6'], ['(x₂, z₁)', '0.2, 0.8, 0.3', '0.8'], ['(x₂, z₂)', '0.2, 0.1, 0.5', '0.5']] },
        { title: 'Relation types on X × X', head: ['Type', 'Reflexive', 'Symmetric', 'Transitive'], rows: [['Tolerance (resemblance)', '✓', '✓', '✗'], ['Similarity (equivalence)', '✓', '✓', '✓'], ['Fuzzy order', '✓', 'antisymmetric', '✓']] },
        { title: 'Max-min vs max-product', head: ['Aspect', 'Max-min', 'Max-product'], rows: [['Link combine', 'min', 'product'], ['Value', 'Larger or equal', 'Smaller or equal'], ['Smooth', 'No', 'Yes'], ['Typical use', 'Mamdani', 'Larsen / neuro-fuzzy']] }
      ],
      choose: { options: ['Max-min', 'Max-product', 'Transitive closure'], questions: [['Chain symptom→disease→treatment, weakest link matters', [3, 1, 0], [1, 0, 0], 'Max-min.'], ['Two moderately weak links should score lower than one', [0, 3, 0], [0, 1, 0], 'Product.'], ['Turn a resemblance matrix into nested clusters', [0, 0, 3], [0, 0, 1], 'Closure + α-cuts.']] }
    },
    I: {
      adv: [['Matrix form', 'Easy to compute.'], ['Chains relations', 'Multi-step reasoning.'], ['Basis of inference', 'CRI.'], ['Clustering via closure', 'Hierarchy from α.']],
      dis: [['Matrix size grows', '|X|·|Y|.'], ['Max-min loses detail', 'Only best chain counts.'], ['Elicitation effort', 'Many degrees.']],
      lim: [['Not commutative', 'Order matters.'], ['Transitivity rare in data', 'Needs closure.'], ['Discretisation', 'Continuous universes sampled.']],
      apps: [['Diagnosis', ''], ['Clustering', ''], ['Controllers', ''], ['Recommenders', '']]
    },
    J: {
      defs: [['Fuzzy relation', `A fuzzy set on ${kw('X × Y')}.`], ['Max-min composition', `${kw('max over y of min')}(R(x,y), S(y,z)).`], ['Similarity relation', `${kw('Reflexive, symmetric, transitive')} fuzzy relation.`]],
      two: [['Compose two given relation matrices (max-min).', '<p>Worked in G.</p>'], ['Define the projection of a relation.', '<p>Row/column maxima.</p>'], ['When is a fuzzy relation transitive?', '<p>R ∘ R ⊆ R.</p>']],
      five: [['Compute max-min and max-product for given R, S and compare.', '<p>Product ≤ min.</p>'], ['Explain the compositional rule of inference with an example.', '<p>B′ = A′ ∘ (A×B).</p>']],
      ten: [['Explain fuzzy relations, Cartesian product, composition, relation properties, transitive closure and inference with worked numbers.', '<p>Full answer.</p>']],
      numerical: [['(R∘S)(x₂, z₁) max-min?', '<div class="calc"><span class="hl">0.8</span></div>'], ['Same, max-product?', '<div class="calc"><span class="hl">0.72</span></div>'], ['proj_X R?', '<div class="calc"><span class="hl">[0.8, 0.9]</span></div>']],
      marks: '<ul class="mb-0"><li>Matrix setup: 2.</li><li>Composition: 5.</li><li>Properties/inference: 3.</li></ul>',
      keywords: ['fuzzy relation', 'matrix', 'Cartesian product', 'projection', 'max-min', 'max-product', 'composition', 'reflexive', 'symmetric', 'transitive', 'tolerance', 'similarity', 'transitive closure', 'α-cut', 'compositional rule of inference']
    },
    K: [
      { t: 'num', q: 'R = [[0.6,0.3,0.8],[0.2,0.9,0.5]], S = [[0.5,0.7],[0.8,0.1],[0.3,0.6]]. Max-min (R∘S)(x₁, z₂)?', a: 0.6, tol: 0.001, why: 'max(.6, .1, .6).' },
      { t: 'num', q: 'Same R, S. Max-product (R∘S)(x₁, z₂)?', a: 0.48, tol: 0.001, why: 'max(.42, .03, .48).' },
      { t: 'num', q: 'Same R. Projection onto X for x₂ (row max)?', a: 0.9, tol: 0.001, why: 'max(.2, .9, .5).' },
      { t: 'mcq', q: 'Max-min composition is like matrix multiplication where…', o: ['× → min and + → max', '× → max and + → min', '× → + and + → ×', 'nothing changes'], a: 0, why: 'Semiring swap.', no: [null, 'That is min-max.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: fuzzy relation composition is commutative.', a: false, why: 'R∘S ≠ S∘R in general.' },
      { t: 'tf', q: 'True or false: a reflexive, symmetric fuzzy relation is a tolerance relation.', a: true, why: 'Definition.' },
      { t: 'fill', q: 'A reflexive, symmetric and transitive fuzzy relation is a ____ relation.', a: ['similarity', 'fuzzy equivalence', 'equivalence'], why: 'Similarity.' },
      { t: 'match', q: 'Match the operation to its formula.', o: [['Cartesian product', 'min(μ_A(x), μ_B(y))'], ['Projection onto X', 'max over y'], ['Max-min composition', 'max_y min(R, S)'], ['Inference', 'A′ ∘ (A × B)']], why: 'Formulas.' },
      { t: 'scn', q: 'A resemblance matrix is reflexive and symmetric but not transitive, and you need clusters. Do what?', o: ['Compute the transitive closure, then take α-cuts', 'Use the matrix directly as clusters', 'Make it asymmetric', 'Drop the diagonal'], a: 0, why: 'Closure → similarity.', no: [null, 'Classes may overlap inconsistently.', 'No.', 'Breaks reflexivity.'] },
      { t: 'order', q: 'Order: compute one cell of max-min composition.', o: ['Take row x of R', 'Take column z of S', 'Min of each paired entry', 'Max of those mins'], why: 'Procedure.' }
    ],
    L: { scenario: 'Compose two fuzzy relations and explain inference.', model: '<p>“A <b>fuzzy relation</b> is a matrix of degrees on X × Y. <b>Max-min composition</b>: (R∘S)(x,z) = max<sub>y</sub> min(R(x,y), S(y,z)), like matrix multiplication with min for × and max for +. For the given R and S: (x₁,z₁) = max(min(.6,.5), min(.3,.8), min(.8,.3)) = 0.5; full result [[0.5,0.6],[0.8,0.5]]; <b>max-product</b> gives [[0.3,0.48],[0.72,0.3]]. Projections are row/column maxima. A relation is a <b>similarity</b> if reflexive, symmetric and transitive (R∘R ⊆ R); the transitive closure makes a tolerance into one, and α-cuts give crisp classes. Inference: B′ = A′ ∘ (A × B).”</p>', checklist: ['Matrix', 'Cartesian product', 'Max-min', 'Max-product', 'Projection', 'Properties', 'Closure', 'CRI'] },
    M: {
      myths: [['Composition = ordinary matrix product.', 'min/max, not ×/+.', ''], ['R∘S = S∘R.', 'Not commutative.', ''], ['Similarity is always transitive in data.', 'Usually needs closure.', ''], ['Max-product ≥ max-min.', 'It is ≤.', ''], ['Projections sum rows.', 'They take maxima.', '']],
      sheet: { def: 'Degrees on X × Y as a matrix.', flow: 'A, B → A×B → compose with A′ → B′', points: ['A×B = min.', 'proj = max.', 'R∘S = max_y min.', 'max-prod ≤ max-min.', 'transitive: R∘R ⊆ R.', 'closure → α classes.'], keywords: ['relation', 'max-min', 'similarity', 'CRI'], formula: '(R∘S)(x,z) = max_y min(R(x,y), S(y,z))' }
    }
  });
})();
