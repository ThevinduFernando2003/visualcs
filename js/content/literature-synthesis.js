/* VisualCS content — synthesising literature: the goals and process of research synthesis, collecting papers along the citation tree, narrative, quantitative (fixed-effect meta-analysis with heterogeneity) and qualitative synthesis, a concept matrix that exposes research gaps, the flow of a literature review, and its purpose at the start and end of a project (sections A–M). Simulation: js/viz/literature-synthesis.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Fixed-effect (inverse-variance) meta-analysis of study effects with standard errors. */
  function meta(studies) {
    const w = studies.map(s => 1 / (s.se * s.se)), W = w.reduce((a, b) => a + b, 0);
    const pooled = studies.reduce((a, s, k) => a + w[k] * s.d, 0) / W, se = 1 / Math.sqrt(W);
    const Q = studies.reduce((a, s, k) => a + w[k] * (s.d - pooled) ** 2, 0), df = studies.length - 1;
    const I2 = Q > df ? (Q - df) / Q : 0;
    return { w, share: w.map(x => x / W), pooled, se, lo: pooled - 1.96 * se, hi: pooled + 1.96 * se, Q, df, I2 };
  }
  /** Accuracy gain (percentage points) of method A over method B reported by four studies. */
  const STUDIES = [{ name: 'Study 1', d: 2.0, se: 1.0 }, { name: 'Study 2', d: 3.5, se: 1.5 }, { name: 'Study 3', d: 1.0, se: 0.8 }, { name: 'Study 4', d: 2.5, se: 0.5 }];
  /** Concept matrix: which papers address which concepts. */
  const CONCEPTS = ['Low-resource language', 'Transformer model', 'Real-time on device', 'Evaluated with users'];
  const MATRIX = [['Paper A', [1, 1, 0, 0]], ['Paper B', [0, 1, 1, 0]], ['Paper C', [1, 0, 0, 1]], ['Paper D', [0, 1, 1, 1]], ['Paper E', [1, 1, 0, 1]]];
  const coverage = (m = MATRIX) => CONCEPTS.map((_, c) => m.filter(r => r[1][c]).length);
  /** Pairs of concepts that no paper combines — candidate research gaps. */
  function gaps(m = MATRIX) { const g = []; for (let a = 0; a < CONCEPTS.length; a++) for (let b = a + 1; b < CONCEPTS.length; b++) if (!m.some(r => r[1][a] && r[1][b])) g.push([CONCEPTS[a], CONCEPTS[b]]); return g; }
  const SYNTH = [['Narrative / descriptive', 'Identify the issues; document and tabulate how each study approaches each issue'], ['Quantitative', 'Combine sample sizes, means and confidence intervals; meta-analysis'], ['Qualitative', 'Integrate natural-language results: reciprocal translation, refutational (conflicting) synthesis, line of argument']];
  const COLLECT = ['Follow the citation tree: references of references', 'Core theoretical concepts', 'Established methodology', 'Sources of data', 'Recent citations: the state of the art', 'Applications and comparisons', 'Competing research groups and hypotheses', 'Supporting and opposing evidence', 'Interdisciplinary: a problem from one domain, a solution from another'];
  const QUESTIONS = ['Are there alternative approaches to the problem?', 'Can the claims be supported in other ways?', 'Can the results be strengthened?', 'Can they be generalised to other contexts?', 'Do the papers mention open problems?'];
  const FLOWS = [['Vision', 'Ground-breaking work / key enablers', 'Applications'], ['Survey', 'New application or enabler', 'Ground-breaking research'], ['Data source', 'Benchmark', 'Controlled experiments']];
  const PINPOINT = ['Solve a problem at your own hands', 'Future work stated in recent publications', 'Compete on a benchmark — first to publish gets the credit', 'Read between the lines: what would the authors do next; why have strong groups not tried it?'];
  VCS.litsyn = { meta, STUDIES, CONCEPTS, MATRIX, coverage, gaps, SYNTH, COLLECT, QUESTIONS, FLOWS, PINPOINT };

  VCS.defineTopic('literature-synthesis', {
    tagline: 'A literature review is more than summaries: <b>synthesise</b> papers narratively, <b>quantitatively</b> (pooled effects by meta-analysis) or qualitatively, tabulate them in a <b>concept matrix</b>, and the empty cells are your <b>research gap</b>.',
    A: {
      what: 'Science is meant to be cumulative — Hamming complained that in computing “we stand on each other’s feet” rather than on the shoulders of giants. Research synthesis is how you build on others’ work. Having found and read papers, synthesis shows how they fit together, finds a research gap and becomes the literature review. It asks: are there alternative approaches to the problem; can the claims be supported in other ways; can the results be strengthened; can they be generalised or applied to other contexts; do the papers mention open problems? Its goals differ over time: at the beginning, to identify a specific problem worth solving; at the end, to give context to your results and show their novelty. The process runs from an initial speculation about a problem, through extending the bibliography and synthesising the literature into a refined problem statement and hypothesis, setting expectations and identifying the evidence required, collecting evidence (proofs, simulation, modelling or experiments), and critically assessing and analysing that evidence to draw conclusions. Papers are collected by following the citation tree (references of references) and by looking for core theoretical concepts, established methods, sources of data, recent citations (the state of the art), applications and comparisons, competing groups and hypotheses, supporting and opposing evidence, and interdisciplinary work where a problem from one domain meets a solution from another. Kitchenham’s guidelines distinguish three kinds of synthesis. Narrative or descriptive synthesis identifies the issues of importance and documents and tabulates how each study approaches each issue — a concept matrix of papers against concepts. Quantitative synthesis combines sample sizes, means and confidence intervals; meta-analysis pools effects by weighting each study by the inverse of its variance, w = 1/SE², so precise studies count more: pooled effect = Σwᵢdᵢ/Σwᵢ with standard error 1/√Σwᵢ. Cochran’s Q = Σwᵢ(dᵢ − pooled)² and I² = (Q − df)/Q measure how much the studies disagree beyond chance. Qualitative synthesis integrates studies whose results are in natural language: reciprocal translation explains similar studies in each other’s terms to give an additive summary, refutational synthesis handles conflicting literature, and line-of-argument synthesis infers what can be said about a topic as a whole from studies of its parts. Papers also differ in type — vision, ground-breaking, controlled experiment, data source or benchmark, proof-of-concept application, literature survey — and a good review builds a story from them, for example vision → ground-breaking work and key enablers → applications, or survey → new enabler → ground-breaking research, or data source → benchmark → controlled experiments. It states each paper’s core contribution in the context of your work, compares and contrasts alternatives (“method A is fast but method B is more accurate; papers 2 and 3 support A; paper 4 seems to conflict with paper 1, because…”), and shows your effort to verify that the problem is new (“to the best of our knowledge, this has not been done before”). From synthesis to problem formulation, ask which evidence is not yet available, what your own or your group’s strengths are (a personal SWOT), and what scope, timeline, resources and methods you can master. Exact problems come from your own needs, future work stated in recent papers, competing on a benchmark, or reading between the lines — what would the authors do next, and why have established groups not tried it? At the end of a project the review places your results in context: most results are incremental, so compare them with similar published results, describe how they extend existing knowledge, and help non-experts understand the context — usually in the introduction or a related-work section, sometimes after the results so comparison is easier.',
      why: 'Proposals, theses and papers are judged on whether the problem is new and the contribution is clear — both come from synthesis, not from a list of summaries.',
      problem: 'Combine many papers into a coherent picture that reveals what is known, what conflicts and what is missing.',
      where: 'Literature reviews, systematic reviews, related-work sections, meta-analyses, research proposals.',
      happens: 'Collect along the citation tree → tabulate issues × papers → combine (narrative, quantitative, qualitative) → find gaps and conflicts → refined problem statement → later, compare your results.',
      model: '<b>A jigsaw:</b> summaries are loose pieces; synthesis fits them together, and the hole that remains is the shape of your research.',
      outcomes: ['State the goals and process of research synthesis.', 'Collect papers systematically.', 'Distinguish narrative, quantitative and qualitative synthesis.', 'Compute a pooled effect and interpret heterogeneity.', 'Identify research gaps and structure a literature review.']
    },
    B: {
      title: 'Finding the gap',
      story: 'A student reviewing speech recognition for Sinhala tabulates five papers against four concepts: low-resource language, transformer model, real-time on device, evaluated with users. Every concept is covered by someone, but no paper combines a low-resource language with real-time on-device recognition — that empty pair becomes her research problem. Four studies also report how much a transformer beats a baseline: 2.0, 3.5, 1.0 and 2.5 accuracy points. Weighting each by its precision gives a pooled gain of 2.16 points (95% CI 1.42–2.90), and I² = 11% says the studies broadly agree.',
      life: [['🧩', 'A jigsaw', 'The hole is the gap.'], ['🍽️', 'Restaurant reviews', 'Pooled rating.'], ['⚖️', 'Weighing witnesses', 'Reliable ones count more.'], ['🗺️', 'Mapping explored land', 'Blank regions.'], ['📚', 'A family tree', 'Citation tree.']],
      tech: [['Concept matrix', 'Narrative synthesis', ''], ['Meta-analysis', 'Pooled effects', ''], ['Forest plot', 'Studies and pooled estimate', ''], ['Systematic review protocol', 'Kitchenham', '']],
      map: [['Pieces', 'Papers', ''], ['Picture on the box', 'Research context', ''], ['Missing piece', 'Gap', ''], ['Sorting edges first', 'Core concepts', '']],
      reality: 'Evidence-based software engineering adopted systematic reviews from medicine, where meta-analyses of many small trials routinely settle questions no single study could.'
    },
    C: {
      intro: 'Weight studies by precision; look for empty combinations.',
      math: `<div class="formula">wᵢ = 1/SEᵢ² &nbsp;·&nbsp; pooled = Σwᵢdᵢ / Σwᵢ &nbsp;·&nbsp; SE = 1/√Σwᵢ &nbsp;·&nbsp; 95% CI = pooled ± 1.96·SE</div>
        <div class="formula">Q = Σwᵢ(dᵢ − pooled)² &nbsp;·&nbsp; I² = max(0, (Q − df)/Q)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From papers to a problem', desc: 'Collect papers, synthesise them three ways, find gaps and conflicts, refine the problem statement.',
        nodes: [['c', 10, 70, 180, 60, 'Collect', 'citation tree', 'slate'], ['n', 240, 10, 190, 52, 'Narrative', 'concept matrix', 'blue'], ['q', 240, 74, 190, 52, 'Quantitative', 'meta-analysis', 'purple'], ['l', 240, 138, 190, 52, 'Qualitative', 'translation, refutation', 'green'], ['g', 490, 70, 190, 60, 'Gaps & conflicts', 'missing evidence', 'red'], ['p', 740, 70, 200, 60, 'Problem statement', 'refined', 'amber']],
        edges: [['c', 'n', ''], ['c', 'q', ''], ['c', 'l', ''], ['n', 'g', ''], ['q', 'g', ''], ['l', 'g', ''], ['g', 'p', '']]
      },
      legend: [['blue', 'Narrative'], ['purple', 'Quantitative'], ['green', 'Qualitative'], ['red', 'Gap']]
    },
    D: {
      intro: 'Build a concept matrix, find the empty pairs, and pool four studies in a forest plot; change one study’s precision and watch the pooled estimate move.',
      whatif: 'Make Study 4 much less precise: does the pooled estimate shift towards the others?',
      reality: 'Fixed-effect pooling assumes one true effect; with high I² a random-effects model is used instead.'
    },
    E: [
      ['Why synthesise', 'Build on others’ work.', 'Cumulative science.', 'Hamming', 'Papers', 'Picture', 'Collect.'],
      ['Collect', 'Citation tree, concepts, methods, data.', 'Complete coverage.', 'State of the art', 'Seeds', 'Bibliography', 'Narrative.'],
      ['Narrative synthesis', 'Concept matrix.', 'Compare approaches.', 'Tabulate', 'Papers × issues', 'Gaps', 'Quantitative.'],
      ['Quantitative synthesis', 'Meta-analysis.', 'Pooled effect.', '1/SE²', 'Effects', 'Pooled, I²', 'Qualitative.'],
      ['Qualitative synthesis', 'Translation, refutation, line of argument.', 'Text results.', 'Conflicts', 'Findings', 'Argument', 'Review.'],
      ['Review to problem', 'Story, gaps, scope.', 'Novelty.', 'SWOT', 'Gaps', 'Problem', 'Done.']
    ],
    F: [
      { term: 'Research synthesis', alias: ['research synthesis', 'synthesis', 'synthesising literature', 'synthesizing literature'], def: 'Combining findings of many studies into a coherent whole.', purpose: 'Find what is known, conflicting and missing.', how: 'Narrative, quantitative or qualitative.', example: 'A related-work section.', related: 'Literature review', deep: '<p>More than summaries.</p>' },
      { term: 'Literature review', alias: ['literature review', 'related work', 'systematic literature review'], def: 'A structured account of prior work that sets the context for yours.', purpose: 'Show novelty and context.', how: 'Build a story; compare and contrast.', example: 'Vision → enablers → applications.', related: 'Gap', deep: '<p>At the start and at the end.</p>' },
      { term: 'Meta-analysis', alias: ['meta-analysis', 'meta analysis', 'pooled effect', 'inverse variance', 'forest plot'], def: 'Statistically pooling effect sizes across studies.', purpose: 'A more precise overall estimate.', how: 'Weight 1/SE².', example: 'Pooled 2.16 points.', related: 'Confidence interval', deep: '<p>Fixed or random effects.</p>' },
      { term: 'Heterogeneity', alias: ['heterogeneity', 'i2', 'i²', 'cochran q'], def: 'Disagreement between studies beyond chance.', purpose: 'Judge whether pooling is meaningful.', how: 'Q and I².', example: 'I² = 11%: low.', related: 'Meta-analysis', deep: '<p>~25% low, 50% moderate, 75% high.</p>' },
      { term: 'Concept matrix', alias: ['concept matrix', 'narrative synthesis', 'synthesis matrix'], def: 'A table of papers against concepts or issues.', purpose: 'See coverage and gaps.', how: 'Tick what each paper addresses.', example: 'No paper does both.', related: 'Gap', deep: '<p>Webster and Watson’s idea.</p>' },
      { term: 'Research gap', alias: ['research gap', 'gap', 'open problems'], def: 'A question the literature has not yet answered.', purpose: 'Justify your research.', how: 'Empty cells, future work, conflicts.', example: 'Low-resource × on-device.', related: 'Problem formulation', deep: '<p>Verify with a careful search.</p>' },
      { term: 'Qualitative synthesis', alias: ['qualitative synthesis', 'reciprocal translation', 'refutational synthesis', 'line of argument'], def: 'Integrating natural-language findings.', purpose: 'Combine non-numeric results.', how: 'Translate, refute, argue.', example: 'Case studies of adoption.', related: 'Narrative', deep: '<p>Kitchenham, 2007.</p>' }
    ],
    G: function () {
      const L = VCS.litsyn, m = L.meta(L.STUDIES), g = L.gaps(), cv = L.coverage();
      return {
        intro: 'Pool four studies; find the empty pairs.',
        steps: [
          ['Weights', `<div class="calc">w = 1/SE² → ${m.w.map(x => x.toFixed(3)).join(', ')} (Σ = ${m.w.reduce((a, b) => a + b, 0).toFixed(3)})</div>`],
          ['Pooled effect', `<div class="calc">Σwd/Σw = ${m.pooled.toFixed(3)} points, SE ${m.se.toFixed(3)}</div>`],
          ['95% CI', `<div class="calc">${m.lo.toFixed(2)} to ${m.hi.toFixed(2)}</div>`],
          ['Heterogeneity', `<div class="calc">Q = ${m.Q.toFixed(3)}, df ${m.df} → I² = ${(m.I2 * 100).toFixed(0)}%</div>`],
          ['Concept matrix', `<div class="calc">coverage ${cv.join(', ')} · uncombined pairs: ${g.map(p => p.join(' × ')).join('; ')}</div>`]
        ],
        result: `<p>Pooled gain ${m.pooled.toFixed(2)} points (CI ${m.lo.toFixed(2)}–${m.hi.toFixed(2)}); gap: ${g.map(p => p.join(' × ')).join('; ')}.</p>`,
        interpret: 'Study 4 carries over half the weight because it is the most precise; the gap is a combination nobody has tried.',
        tryit: ['Two studies: d = 1 (SE 1) and d = 3 (SE 1). Pooled?', `<div class="calc">equal weights → <span class="hl">${L.meta([{ d: 1, se: 1 }, { d: 3, se: 1 }]).pooled}</span></div>`],
        verify: { m, g, cv, two: L.meta([{ d: 1, se: 1 }, { d: 3, se: 1 }]) }
      };
    },
    H: {
      tables: [
        { title: 'Types of synthesis', head: ['Type', 'How'], rows: VCS.litsyn.SYNTH },
        { title: 'Where to collect papers', head: ['Source'], rows: VCS.litsyn.COLLECT.map(x => [x]) }
      ],
      choose: { options: ['Narrative', 'Quantitative', 'Qualitative'], questions: [['Ten experiments report accuracy with standard errors', [1, 3, 0], [0, 1, 0], 'Meta-analysis.'], ['Papers use different approaches to the same issues', [3, 1, 1], [1, 0, 0], 'Tabulate.'], ['Case studies describe adoption barriers in words', [1, 0, 3], [0, 0, 1], 'Translate.']] }
    },
    I: {
      adv: [['Cumulative knowledge', 'Build on giants.'], ['Precision', 'Pooling shrinks the CI.'], ['Novelty', 'Gaps justify research.'], ['Context', 'Shows where results fit.']],
      dis: [['Effort', 'Many papers.'], ['Publication bias', 'Null results missing.'], ['Apples and oranges', 'Different setups.']],
      lim: [['Fixed effect', 'Assumes one true effect.'], ['Matrix granularity', 'Concepts chosen by you.'], ['Search coverage', 'May miss work.']],
      apps: [['Literature reviews', ''], ['Systematic reviews', ''], ['Proposals', ''], ['Related work', '']]
    },
    J: {
      defs: [['Research synthesis', `${kw('Combining findings of many studies')} into a coherent whole.`], ['Meta-analysis', `Pooling effects with ${kw('inverse-variance weights')}.`], ['Research gap', `A question ${kw('not yet answered')} by the literature.`]],
      two: [['Three kinds of synthesis?', `<p>${kw('Narrative, quantitative, qualitative')}.</p>`], ['Goal of synthesis at the start?', '<p>Identify a specific problem worth solving.</p>'], ['What does I² measure?', `<p>${kw('Heterogeneity')} beyond chance.</p>`]],
      five: [['Explain how to collect papers for a review.', '<p>Citation tree, concepts, methods, data, state of the art, competing ideas, evidence for and against, interdisciplinary.</p>'], ['How does a review show novelty?', '<p>Compare and contrast; gaps; “to the best of our knowledge”.</p>']],
      ten: [['Describe the process of synthesising literature to formulate a research problem.', '<p>Questions, process, types, concept matrix, gaps, pinpointing, SWOT and scope.</p>']],
      numerical: [['d = 2 (SE 1), d = 4 (SE 2): pooled?', '<div class="calc">w 1, 0.25 → (2 + 1)/1.25 = <span class="hl">2.4</span></div>'], ['Q = 6, df = 3: I²?', '<div class="calc">(6 − 3)/6 = <span class="hl">50%</span></div>']],
      marks: '<ul class="mb-0"><li>Goals and process: 3.</li><li>Synthesis types: 4.</li><li>Gap and problem: 3.</li></ul>',
      keywords: ['synthesis', 'citation tree', 'state of the art', 'narrative', 'concept matrix', 'quantitative', 'meta-analysis', 'inverse variance', 'heterogeneity', 'qualitative', 'refutational', 'line of argument', 'research gap', 'novelty']
    },
    K: [
      { t: 'mcq', q: 'In a fixed-effect meta-analysis, each study is weighted by…', o: ['1/SE²', 'Its sample year', 'Its number of authors', 'Equal weight always'], a: 0, why: 'Inverse variance.', no: [null, 'No.', 'No.', 'Only if equal SEs.'] },
      { t: 'num', q: 'Two studies: d = 2 (SE 1) and d = 4 (SE 2). Pooled effect?', a: 2.4, tol: 0.01, why: '(1·2 + 0.25·4)/1.25.' },
      { t: 'tf', q: 'True or false: a literature review should be a list of paper summaries.', a: false, why: 'Synthesis, not summaries.' },
      { t: 'mcq', q: 'Which synthesis tabulates how each study approaches each issue?', o: ['Narrative', 'Quantitative', 'Meta-regression', 'Refutational'], a: 0, why: 'Descriptive tables.', no: [null, 'Numbers.', 'No.', 'Conflicts.'] },
      { t: 'num', q: 'Q = 8 with 4 studies (df 3). I² in percent?', a: 62.5, tol: 0.1, why: '(8 − 3)/8.' },
      { t: 'order', q: 'Order a common literature-review flow.', o: ['Vision papers', 'Ground-breaking work and key enablers', 'Applications'], why: 'Build the story.' },
      { t: 'match', q: 'Match qualitative synthesis method.', o: [['Reciprocal translation', 'Explain similar studies in each other’s terms'], ['Refutational', 'Handle conflicting studies'], ['Line of argument', 'Infer the whole from studies of parts']], why: 'Kitchenham.' },
      { t: 'fill', q: 'Following references of references is following the citation ____.', a: ['tree'], why: 'Collecting papers.' },
      { t: 'scn', q: 'No paper in your matrix combines on-device inference with a low-resource language. This is…', o: ['A candidate research gap', 'Proof the idea is impossible', 'Plagiarism', 'Publication bias'], a: 0, why: 'Empty combination.', no: [null, 'No.', 'No.', 'Not necessarily.'] },
      { t: 'mcq', q: 'At the end of a project, the literature review mainly…', o: ['Places results in context and shows how they extend knowledge', 'Chooses the topic', 'Replaces the results section', 'Lists every paper read'], a: 0, why: 'Context and novelty.', no: [null, 'At the start.', 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain how you would synthesise literature to find a research problem.', model: '<p>“<b>Synthesis</b> fits papers together rather than summarising them. I collect papers along the <b>citation tree</b> and by concept, method, data source, state of the art, competing ideas and evidence for and against. I then synthesise: <b>narratively</b> with a <b>concept matrix</b> of papers × issues; <b>quantitatively</b> by <b>meta-analysis</b>, weighting studies by 1/SE² and checking <b>heterogeneity</b> with I²; or <b>qualitatively</b> by translation, refutation or line of argument. The review tells a story (vision → enablers → applications), compares alternatives and their conflicts, and exposes a <b>research gap</b> — empty cells, stated future work, or what established groups have not tried. A personal SWOT and scope turn that gap into a feasible problem statement; at the end the review puts my results in context.”</p>', checklist: ['Purpose', 'Collect', 'Narrative', 'Concept matrix', 'Quantitative', 'Meta-analysis', 'Heterogeneity', 'Qualitative', 'Story flow', 'Compare/contrast', 'Gap', 'SWOT/scope', 'End use'] },
    M: {
      myths: [['A review summarises each paper.', 'It synthesises.', ''], ['All studies count equally.', 'Weight by precision.', ''], ['Conflicting papers should be dropped.', 'Explain the conflict.', ''], ['A gap means nobody cares.', 'Check why, then pursue.', ''], ['Reviews only go at the start.', 'Also to compare results.', '']],
      sheet: { def: 'Fit papers together to reveal what is known and missing.', flow: 'collect → narrative / quantitative / qualitative → gaps → problem', points: ['Citation tree.', 'Concept matrix.', 'w = 1/SE².', 'I² for disagreement.', 'Gap = empty combination.'], keywords: ['synthesis', 'meta-analysis', 'concept matrix', 'gap'], formula: 'pooled = Σwd/Σw, w = 1/SE²' }
    }
  });
})();
