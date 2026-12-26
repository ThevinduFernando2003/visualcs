/* VisualCS content — polynomial-time reductions: the definition and direction of ≤p, the recipe for an NP-completeness proof, and the chain 3-SAT → Independent Set → Vertex Cover → Clique built gadget by gadget on a four-clause formula, with both directions of each “iff” (sections A–M). Simulation: js/viz/np-reductions.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('np-reductions', {
    tagline: 'A <b>reduction</b> A ≤<sub>p</sub> B turns every instance of A into an instance of B in polynomial time, so that the yes/no answer is kept. It shows B is <b>at least as hard</b> as A. Turn a 3-SAT formula into a graph of clause triangles joined by conflict edges. Then the formula is satisfiable exactly when the graph has an <b>independent set</b> of size k. Complements give <b>vertex cover</b> and <b>clique</b> for free.',
    A: {
      what: '<p><b>Reductions.</b> A <b>polynomial-time (Karp) reduction</b> from A to B is a function f, computable in polynomial time, with <b>x ∈ A ⇔ f(x) ∈ B</b>. Consequences:</p><ul><li>If B ∈ P then A ∈ P.</li><li>If A is NP-hard then B is NP-hard.</li><li><b>Direction matters.</b> To show a new problem B is hard, reduce a <b>known</b> NP-complete problem <b>to</b> B. Reducing B to SAT only shows B ∈ NP.</li></ul><p><b>Recipe for “B is NP-complete”:</b></p><ol><li>B ∈ NP: give a certificate and a polynomial verifier.</li><li>Choose a known NPC problem A.</li><li>Construct f from instances of A to instances of B.</li><li>Prove x ∈ A ⇒ f(x) ∈ B.</li><li>Prove f(x) ∈ B ⇒ x ∈ A.</li><li>Argue f runs in polynomial time.</li></ol><p><b>3-SAT ≤<sub>p</sub> Independent Set.</b> An <b>independent set</b> is a set of vertices with no edge between any two of them. Given φ with k clauses:</p><ul><li>Make one vertex per literal occurrence.</li><li>Join the three vertices of each clause into a <b>triangle</b>.</li><li>Join every x to every ¬x across clauses (<b>conflict edges</b>).</li><li>Ask: is there an independent set of size k?</li></ul><p>Why it works:</p><ul><li>(⇒) A satisfying assignment makes at least one literal true per clause. Pick one per clause. No two are in the same triangle, and no two contradict, so there are no conflict edges among them. That is an independent set of size k.</li><li>(⇐) An independent set of size k has exactly one vertex per triangle and never both x and ¬x. Make those literals true (others arbitrary). Every clause then has a true literal.</li><li>The graph has 3k vertices and O(k²) edges, so f is polynomial.</li></ul><p><b>Independent Set ≤<sub>p</sub> Vertex Cover.</b> A <b>vertex cover</b> touches every edge. S is independent iff V \ S is a vertex cover, since no edge has both ends in S iff every edge has an end outside S. So “IS of size k” becomes “VC of size |V| − k”.</p><p><b>Independent Set ≤<sub>p</sub> Clique.</b> S is independent in G iff S is a <b>clique</b> in the complement graph Ḡ. So “IS of size k in G” becomes “clique of size k in Ḡ”.</p><p>Worked example: φ = (x1 ∨ ¬x2 ∨ x3)(¬x1 ∨ x2 ∨ x3)(x1 ∨ x2 ∨ ¬x3)(¬x1 ∨ ¬x2 ∨ ¬x3).</p><ul><li>The graph has 12 vertices, 12 triangle edges and 12 conflict edges.</li><li>The assignment x = (F, F, F) makes one literal per clause true; taking the first in each gives ¬x2 (C1), ¬x1 (C2), ¬x3 (C3) and ¬x1 (C4), an independent set of size 4.</li><li>The other 8 vertices form a vertex cover.</li><li>The same 4 vertices are a 4-clique in the complement graph.</li></ul>',
      why: 'Reductions are how almost every NP-completeness result is proved, and they are also practical: solve a new problem by translating it into one with a good solver.',
      problem: 'Show a new problem is NP-hard by translating a known NP-complete problem into it, preserving yes and no answers, in polynomial time.',
      where: 'NP-completeness proofs, compiling problems to SAT/ILP solvers, cryptographic security proofs, and lower bounds in algorithm design.',
      happens: 'Take a 3-SAT instance → build clause gadgets and consistency edges → set k → prove both directions → complement to get vertex cover → complement the graph to get clique.',
      model: '<b>A currency exchange:</b> if you can convert any amount of A into B at a fixed, cheap rate, then a bank that handles B can handle A. A reduction converts problems; hardness and easiness travel through the exchange in opposite directions.',
      outcomes: ['Define a polynomial-time reduction and its direction.', 'Follow the recipe for an NP-completeness proof.', 'Build the 3-SAT → Independent Set graph.', 'Prove both directions of the iff.', 'Derive Vertex Cover and Clique by complements.', 'Check the reduction runs in polynomial time.']
    },
    B: {
      title: 'Proving a seating plan is hard',
      story: 'An events team wanted the largest set of guests to invite so that no two of them had quarrelled. A developer suspected no fast exact method existed and wanted to be sure before spending a week. They noticed that guests are vertices, quarrels are edges, and the question is maximum independent set. A textbook reduction already turns any 3-SAT formula into such a graph. That settled it: the problem is NP-hard. The team switched to a greedy heuristic with a quick local search, and stopped hunting for a perfect algorithm.',
      life: [['💱', 'Currency exchange', 'Convert A into B.'], ['🪑', 'Seating without quarrels', 'Independent set.'], ['📹', 'Cameras on every corridor', 'Vertex cover.'], ['🤝', 'Group where all know each other', 'Clique.'], ['🔁', 'Swap the question', 'Complement.']],
      tech: [['SAT/ILP compilation', 'Practical reductions', ''], ['Karp’s 21 problems', '1972 reductions', ''], ['Gadgets', 'Local structures', ''], ['Parsimonious reductions', 'Preserve solution counts', '']],
      map: [['Exchange rate', 'Polynomial f', ''], ['Same value', 'x ∈ A ⇔ f(x) ∈ B', ''], ['Clause gadget', 'Triangle', ''], ['Consistency', 'Conflict edges', '']],
      reality: 'In 1972 Richard Karp showed 21 combinatorial problems NP-complete with a tree of reductions starting from SAT, making Cook’s theorem relevant everywhere.'
    },
    C: {
      intro: 'The reduction chain and what transfers.',
      math: `<div class="formula">A ≤_p B: x ∈ A ⇔ f(x) ∈ B, f ∈ poly-time · B ∈ P ⇒ A ∈ P · A NP-hard ⇒ B NP-hard</div>
        <div class="formula">φ with k clauses ↦ (G, k): |V| = 3k, triangles + x–¬x edges · φ ∈ SAT ⇔ α(G) ≥ k</div>
        <div class="formula">S independent ⇔ V \\ S vertex cover ⇔ S clique in Ḡ · τ(G) = |V| − α(G) = |V| − ω(Ḡ)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Reduction chain', desc: 'Each arrow is a polynomial transformation.',
        nodes: [['s', 10, 80, 180, 60, '3-SAT', 'k clauses', 'red'], ['i', 290, 80, 220, 60, 'Independent Set', 'G, size k', 'blue'], ['v', 620, 10, 220, 60, 'Vertex Cover', 'G, size |V| − k', 'green'], ['c', 620, 150, 220, 60, 'Clique', 'Ḡ, size k', 'purple'], ['h', 910, 80, 180, 60, 'NP-hard', 'all four', 'amber']],
        edges: [['s', 'i', 'gadgets'], ['i', 'v', 'complement set'], ['i', 'c', 'complement graph'], ['v', 'h', ''], ['c', 'h', '']]
      },
      legend: [['red', 'Known NPC'], ['blue', 'Target'], ['green', 'Set complement'], ['purple', 'Graph complement']]
    },
    D: {
      intro: 'Build the graph for a four-clause 3-SAT formula one clause triangle at a time, then add the conflict edges between x and ¬x. Choose a satisfying assignment and watch one true literal per clause light up as an independent set of size 4. Read it back as an assignment, flip to its complement to get a vertex cover of size 8, and redraw the complement graph where the same four vertices form a clique. The slider picks which satisfying assignment to use.',
      whatif: 'If the formula were unsatisfiable, what would stop you from picking one vertex per triangle without hitting a conflict edge?',
      reality: 'Gadget reductions like this are mechanical, so proof assistants and teaching tools can check them automatically on small instances, exactly as the tests for this page do.'
    },
    E: [
      ['Reduction', 'f with x ∈ A ⇔ f(x) ∈ B.', 'Transfer hardness.', 'A known NPC → B', 'Instance of A', 'Instance of B', 'Gadgets.'],
      ['Gadgets', 'Clause triangles + conflict edges.', 'Build f(φ).', '12 vertices, 24 edges', 'φ', 'G, k = 4', 'Forward.'],
      ['Forward', 'Assignment → independent set.', 'x ∈ A ⇒ f(x) ∈ B.', '1 true literal per clause', 'Satisfying a', 'IS of size 4', 'Backward.'],
      ['Backward', 'Independent set → assignment.', 'f(x) ∈ B ⇒ x ∈ A.', 'set chosen literals true', 'IS', 'Satisfying a', 'Complements.'],
      ['Vertex cover', 'V \\ S covers every edge.', 'IS ≤p VC.', 'cover of size 8', 'S', 'V \\ S', 'Clique.'],
      ['Clique', 'S is a clique in Ḡ.', 'IS ≤p Clique.', '4-clique in Ḡ', 'G', 'Ḡ', 'More problems.']
    ],
    F: [
      { term: 'Polynomial-time reduction', alias: ['reduction', 'karp reduction', 'many-one reduction', '≤p'], def: 'Poly-time f with x ∈ A ⇔ f(x) ∈ B.', purpose: 'Compare problem difficulty.', how: 'Transform instances; prove both directions.', example: '3-SAT ≤p IS.', related: 'NP-complete', deep: '<p>Transitive: reductions compose.</p>' },
      { term: 'Gadget', alias: ['gadget', 'clause gadget', 'variable gadget'], def: 'A small structure encoding one piece of the source instance.', purpose: 'Build f(x) locally.', how: 'One per clause / variable.', example: 'A triangle per clause.', related: 'Polynomial-time reduction', deep: '<p>Consistency edges tie gadgets together.</p>' },
      { term: 'Independent set', alias: ['independent set', 'stable set', 'α(g)'], def: 'Vertices with no edge between any two.', purpose: 'Target of the 3-SAT reduction.', how: 'Pick one non-conflicting literal per clause.', example: 'Size 4 in the 12-vertex graph.', related: 'Vertex cover', deep: '<p>Maximum IS is NP-hard to approximate well.</p>' },
      { term: 'Vertex cover', alias: ['vertex cover', 'τ(g)', 'node cover'], def: 'Vertices touching every edge.', purpose: 'Complement of an independent set.', how: 'V \\ S.', example: 'Size 8 = 12 − 4.', related: 'Independent set', deep: '<p>Has a simple 2-approximation.</p>' },
      { term: 'Clique', alias: ['clique', 'ω(g)', 'complete subgraph'], def: 'Vertices all pairwise adjacent.', purpose: 'Independent set in the complement graph.', how: 'Ḡ swaps edges and non-edges.', example: '4-clique in Ḡ.', related: 'Independent set', deep: '<p>Ḡ can have Θ(n²) edges; still polynomial.</p>' },
      { term: 'Complement graph', alias: ['complement graph', 'ḡ', 'graph complement'], def: 'Same vertices; an edge exactly where G has none.', purpose: 'Turn IS into clique.', how: 'Flip every pair.', example: '66 − 24 = 42 edges.', related: 'Clique', deep: '<p>Built in O(n²).</p>' },
      { term: 'NP-completeness proof', alias: ['np-completeness proof', 'npc proof', 'recipe'], def: 'Show membership in NP and a reduction from a known NPC problem.', purpose: 'Classify new problems.', how: 'Certificate + reduction + both directions + poly time.', example: 'VC via IS via 3-SAT.', related: 'Polynomial-time reduction', deep: '<p>Forgetting the backward direction is the most common error.</p>' }
    ],
    G: function () {
      const X = VCS.cx, F = X.RED_F, G = X.sat2is(F), b = X.bruteSAT(F, 3), S = X.isFromAsg(F, G, b.first), n = G.V.length, VC = [...Array(n).keys()].filter(v => !S.includes(v)), Gc = X.complementEdges(n, G.E), back = X.asgFromIS(G, S, 3);
      return {
        intro: `φ = ${X.cnfStr(F)} (k = ${F.length} clauses)`,
        steps: [
          ['Build G', `<div class="calc">${n} vertices (one per literal) · ${G.tri.length} triangle edges + ${G.conf.length} conflict edges = ${G.E.length}</div>`],
          ['Forward', `<div class="calc">a = (${[1, 2, 3].map(i => b.first[i] ? 'T' : 'F').join(', ')}) → pick ${S.map(v => `C${G.V[v].j + 1}:${X.litStr(G.V[v].l)}`).join(', ')} → independent? ${X.isIndependent(G.E, S)}</div>`],
          ['Backward', `<div class="calc">set chosen literals true → (${[1, 2, 3].map(i => back[i] ? 'T' : 'F').join(', ')}) → φ = ${X.evalCNF(F, back)}</div>`],
          ['Vertex cover', `<div class="calc">V \\ S = {${VC.join(', ')}} (size ${VC.length} = ${n} − ${S.length}) covers all edges? ${X.isCover(G.E, VC)}</div>`],
          ['Clique', `<div class="calc">Ḡ has ${Gc.length} edges · S is a clique in Ḡ? ${X.isClique(n, Gc, S)}</div>`]
        ],
        result: '<p>One satisfying assignment gives an independent set, a vertex cover and a clique of the predicted sizes.</p>',
        interpret: 'Hardness flows forward along the arrows: 3-SAT NP-hard ⇒ IS, VC and Clique NP-hard.',
        tryit: ['Size of the 3-SAT graph for 100 clauses?', '<div class="calc"><span class="hl">300 vertices</span>, k = 100</div>'],
        verify: { n, e: G.E.length, tri: G.tri.length, conf: G.conf.length, S, ind: X.isIndependent(G.E, S), back: X.evalCNF(F, back), vc: VC.length, cover: X.isCover(G.E, VC), gc: Gc.length, clique: X.isClique(n, Gc, S), sats: b.count }
      };
    },
    H: {
      tables: [
        { title: 'The three complementary problems', head: ['Problem', 'Question', 'Relation'], rows: [['Independent set', 'α(G) ≥ k?', '—'], ['Vertex cover', 'τ(G) ≤ |V| − k?', 'τ = |V| − α'], ['Clique', 'ω(Ḡ) ≥ k?', 'ω(Ḡ) = α(G)']] },
        { title: 'What a reduction A ≤p B tells you', head: ['If you know…', 'Then…'], rows: [['B ∈ P', 'A ∈ P'], ['A NP-hard', 'B NP-hard'], ['A ∈ P', 'Nothing about B'], ['B NP-hard', 'Nothing about A']] },
        { title: 'Common NPC reductions', head: ['From', 'To', 'Gadget'], rows: [['3-SAT', 'Independent set', 'Clause triangles'], ['3-SAT', '3-colouring', 'Palette triangle + OR gadgets'], ['3-SAT', 'Subset sum', 'Digit columns'], ['Vertex cover', 'Hamiltonian cycle', 'Edge widgets'], ['Ham. cycle', 'TSP', 'Weights 1 / 2']] }
      ],
      choose: { options: ['Reduce known NPC → new problem', 'Reduce new problem → SAT', 'Give a verifier'], questions: [['Show the new problem is NP-hard', [3, 0, 0], [1, 0, 0], 'Direction.'], ['Solve it in practice with a SAT solver', [0, 3, 0], [0, 1, 0], 'Encoding.'], ['Show it is in NP', [0, 1, 3], [0, 0, 1], 'Certificate.']] }
    },
    I: {
      adv: [['Reuse', 'One NPC proof per new problem.'], ['Mechanical', 'Small gadgets, checkable.'], ['Composable', 'Chains of reductions.'], ['Practical', 'Encode into solvers.']],
      dis: [['Direction errors are easy', 'Common mistake.'], ['Need both directions', 'Often forgotten.'], ['Blow-up', 'Polynomial but large.']],
      lim: [['Worst-case only', 'Special cases may be easy.'], ['Approximation not preserved', 'Needs gap-preserving reductions.'], ['Many-one only', 'Turing reductions differ.']],
      apps: [['NP-completeness proofs', ''], ['Solver encodings', ''], ['Lower bounds', ''], ['Cryptographic proofs', '']]
    },
    J: {
      defs: [['Reduction', `Poly-time f with ${kw('x ∈ A ⇔ f(x) ∈ B')}.`], ['Independent set', `Vertices with ${kw('no edges')} between them.`], ['Vertex cover', `Vertices ${kw('touching every edge')}.`]],
      two: [['Why reduce from the known problem?', '<p>Hardness flows from A to B.</p>'], ['Relate IS and VC.', '<p>S independent ⇔ V \\ S cover.</p>'], ['Relate IS and Clique.', '<p>IS in G ⇔ clique in Ḡ.</p>']],
      five: [['Reduce 3-SAT to Independent Set and prove correctness.', '<p>Gadgets; both directions.</p>'], ['Prove Vertex Cover is NP-complete.', '<p>Verifier + IS ≤p VC.</p>']],
      ten: [['Explain polynomial reductions and prove Independent Set, Vertex Cover and Clique NP-complete from 3-SAT.', '<p>Full answer.</p>']],
      numerical: [['Vertices for 7 clauses?', '<div class="calc"><span class="hl">21</span></div>'], ['VC size from IS of 4 in 12 vertices?', '<div class="calc"><span class="hl">8</span></div>'], ['Triangle edges for k clauses?', '<div class="calc"><span class="hl">3k</span></div>']],
      marks: '<ul class="mb-0"><li>Construction: 3.</li><li>Both directions: 4.</li><li>Polynomial time + NP membership: 3.</li></ul>',
      keywords: ['reduction', '≤p', 'gadget', '3-SAT', 'independent set', 'vertex cover', 'clique', 'complement graph', 'clause triangle', 'conflict edge', 'both directions', 'polynomial time', 'NP membership', 'Karp', 'transitivity']
    },
    K: [
      { t: 'mcq', q: 'To prove a new problem B is NP-hard you should…', o: ['reduce a known NP-complete problem to B', 'reduce B to SAT', 'solve B in exponential time', 'give a verifier for B'], a: 0, why: 'Hardness flows from A to B.', no: [null, 'Shows B ∈ NP at best.', 'Says nothing.', 'Membership only.'] },
      { t: 'tf', q: 'True or false: S is an independent set iff V \\ S is a vertex cover.', a: true, why: 'Complement.' },
      { t: 'tf', q: 'True or false: in the 3-SAT → IS reduction, k equals the number of variables.', a: false, why: 'k = number of clauses.' },
      { t: 'fill', q: 'An independent set in G is a ____ in the complement graph.', a: ['clique'], why: 'Edges swap.' },
      { t: 'num', q: 'A 3-SAT formula has 5 clauses. How many vertices are in the reduction graph?', a: 15, tol: 0, why: '3 per clause.' },
      { t: 'num', q: 'A 12-vertex graph has a maximum independent set of size 4. What is its minimum vertex cover size?', a: 8, tol: 0, why: '12 − 4.' },
      { t: 'mcq', q: 'Conflict edges in the 3-SAT → IS graph join…', o: ['x and ¬x in different clauses', 'all literals of one clause', 'equal literals', 'every pair'], a: 0, why: 'Consistency.', no: [null, 'Triangles.', 'No.', 'No.'] },
      { t: 'match', q: 'Match the transformation to its use.', o: [['Clause triangle', 'One literal per clause'], ['Conflict edge', 'Never x and ¬x'], ['Set complement', 'IS → VC'], ['Graph complement', 'IS → Clique']], why: 'Gadgets.' },
      { t: 'scn', q: 'Your reduction maps yes-instances to yes-instances, but you have not checked no-instances. What is missing?', o: ['The backward direction f(x) ∈ B ⇒ x ∈ A', 'Nothing', 'A verifier', 'An algorithm for B'], a: 0, why: 'Both directions.', no: [null, 'Incomplete.', 'Separate step.', 'No.'] },
      { t: 'order', q: 'Order an NP-completeness proof.', o: ['Show B ∈ NP', 'Pick a known NPC problem A', 'Construct f from A to B', 'Prove both directions', 'Show f is polynomial'], why: 'Recipe.' }
    ],
    L: { scenario: 'Prove Independent Set NP-complete from 3-SAT.', model: '<p>“<b>In NP</b>: the certificate is the set; check its size and that no edge joins two members. <b>Reduction</b>: for φ with k clauses make a vertex for each literal occurrence, a triangle per clause, and an edge between every x and ¬x; ask for an independent set of size k. <b>⇒</b> a satisfying assignment has a true literal per clause; choosing one per clause gives k vertices with no triangle edge between them and no x–¬x edge, since the assignment is consistent. <b>⇐</b> an independent set of size k contains exactly one vertex per triangle and never both x and ¬x; making those literals true satisfies every clause. The graph has 3k vertices and O(k²) edges, built in polynomial time. Hence IS is NP-complete; V \\ S gives Vertex Cover, and the complement graph gives Clique.”</p>', checklist: ['NP membership', 'Construction', 'k = clauses', 'Forward direction', 'Backward direction', 'Polynomial size', 'VC corollary', 'Clique corollary'] },
    M: {
      myths: [['Reduce the new problem to SAT to show hardness.', 'Wrong direction.', ''], ['One direction is enough.', 'Need the iff.', ''], ['k is the number of variables.', 'Number of clauses.', ''], ['Complement graphs are too big.', 'O(n²) is polynomial.', ''], ['A reduction must be fast in practice.', 'Only polynomial.', '']],
      sheet: { def: 'A ≤p B: poly f, x ∈ A ⇔ f(x) ∈ B.', flow: '3-SAT → IS (triangles + conflicts) → VC (V \\ S) / Clique (Ḡ)', points: ['Reduce known → new.', 'Prove both directions.', 'k = clauses.', 'τ = |V| − α.', 'α(G) = ω(Ḡ).', 'Also show B ∈ NP.'], keywords: ['reduction', 'gadget', 'independent set', 'clique'], formula: 'φ ∈ 3SAT ⇔ α(G_φ) ≥ k' }
    }
  });
})();
