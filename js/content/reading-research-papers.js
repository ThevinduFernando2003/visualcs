/* VisualCS content — reading research papers: Keshav's three-pass approach and the five Cs, deciding whether to read on, judging credibility and contribution, types of research paper, and using passes, shared citations and repeated authors to run a literature survey (sections A–M). Simulation: js/viz/reading-research-papers.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const PASSES = [
    { name: 'First pass', time: '5–10 min', min: 10, steps: ['Read the title, abstract and introduction', 'Read section and sub-section headings only', 'Glance at the maths to see the theory used', 'Read the conclusions', 'Glance over the references, ticking off ones already read'], out: 'Answer the five Cs and decide whether to read on' },
    { name: 'Second pass', time: 'up to 1 h', min: 60, steps: ['Look carefully at figures, diagrams and graphs (labelled axes? error bars?)', 'Ignore proofs and fine detail', 'Jot down key points and margin comments', 'Note unfamiliar terms and questions for the authors', 'Mark relevant unread references'], out: 'Summarise the main thrust, with evidence, to someone else' },
    { name: 'Third pass', time: '1 h (experienced) – 4–5 h (beginner)', min: 240, steps: ['Virtually re-implement the paper: make the same assumptions and recreate the work', 'Compare your recreation with the paper', 'Challenge every assumption', 'Identify hidden failings and missing citations', 'Note ideas for future work'], out: 'Reconstruct the paper from memory; know its strong and weak points' }
  ];
  const FIVE_C = [['Category', 'What type of paper is this — measurement, analysis of an existing system, a research prototype?'], ['Context', 'Which other papers is it related to; which theoretical bases are used?'], ['Correctness', 'Do the assumptions appear valid?'], ['Contributions', 'What are the main contributions?'], ['Clarity', 'Is the paper well written?']];
  /** After the first pass: read on only if relevant, understandable and built on valid assumptions. */
  function decide({ relevant, background, assumptions }) {
    if (!relevant) return { go: false, why: 'Not relevant to your problem — stop after the first pass.' };
    if (!background) return { go: false, why: 'You lack the background — read the key references first.' };
    if (!assumptions) return { go: false, why: 'The authors’ assumptions look invalid — note it and stop.' };
    return { go: true, why: 'Relevant, understandable and sound — continue to the second pass.' };
  }
  const TYPES = [['Vision', /\b(future|vision|if such|roadmap|would enable)\b/], ['Ground-breaking', /\b(first|novel|previously impossible|breakthrough|never before)\b/], ['Controlled experiment', /\b(controlled|experiment|participants|trial|quantitative evidence)\b/], ['Data source / benchmark', /\b(dataset|benchmark|corpus|collection of data)\b/], ['Literature survey', /\b(survey|review|overview|state of the art in)\b/], ['Proof of concept / application', /\b(apply|applied|application|deploy|case of)\b/]];
  const paperType = d => { const s = d.toLowerCase(); for (const [n, re] of TYPES) if (re.test(s)) return n; return 'Proof of concept / application'; };
  const ABSTRACTS = ['If quantum networks become cheap, routing could be solved in constant time — a roadmap', 'The first method to segment cells in real time, previously impossible on a phone', 'A controlled experiment with 120 participants comparing two code-review tools', 'A new benchmark dataset of 50 000 Sinhala news headlines', 'A survey of 140 papers on federated learning', 'We applied transformer models to crop-disease detection on farms'];
  /** Literature survey: count how often each work appears across the reference lists of a few recent papers. */
  function keyPapers(bibs) { const c = {}; bibs.forEach(b => b.refs.forEach(r => { c[r] = (c[r] || 0) + 1; })); return Object.entries(c).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); }
  const BIBS = [{ p: 'Recent paper 1', refs: ['Lee 2019', 'Kumar 2020', 'Vaswani 2017', 'Smith 2018'] }, { p: 'Recent paper 2', refs: ['Lee 2019', 'Vaswani 2017', 'Ito 2021', 'Silva 2022'] }, { p: 'Recent paper 3', refs: ['Lee 2019', 'Kumar 2020', 'Vaswani 2017', 'Chen 2021'] }, { p: 'Recent paper 4', refs: ['Vaswani 2017', 'Ito 2021', 'Patel 2023'] }];
  /** Time budget (minutes) for a survey of n papers when a share p2 gets a second pass and p3 of those a third. */
  function budget(n, p2, p3, t = [10, 60, 240]) { const n2 = Math.round(n * p2), n3 = Math.round(n2 * p3); const mins = n * t[0] + n2 * t[1] + n3 * t[2]; return { n2, n3, mins, hours: mins / 60, naive: n * (t[0] + t[1] + t[2]) / 60 }; }
  const CHECKS = ['Is the topic relevant to your problem?', 'Who wrote it and where was it published?', 'Perceived impact (citations, venue)', 'Is it timely, or only of historical interest?', 'Core problem statement or hypothesis', 'Is the methodology appropriate and correct?', 'Do the results support the conclusions?', 'Enough detail (algorithms, code, data) to replicate?', 'Resources used and constraints', 'Open issues stated by the authors'];
  VCS.readpap = { PASSES, FIVE_C, decide, TYPES, paperType, ABSTRACTS, keyPapers, BIBS, budget, CHECKS };

  VCS.defineTopic('reading-research-papers', {
    tagline: 'Read a paper in <b>three passes</b> — a 10-minute scan that answers the <b>five Cs</b>, an hour on figures and key points, and a deep pass that <b>virtually re-implements</b> it — then use passes, <b>shared citations</b> and repeated authors to survey a field.',
    A: {
      what: 'Researchers spend hundreds of hours a year reading papers, yet the skill is rarely taught. Keshav’s three-pass approach reads a paper in up to three passes instead of ploughing from start to end, each building on the last. The first pass is a 5–10-minute bird’s-eye scan: read the title, abstract and introduction; read the section and sub-section headings but nothing else; glance at the mathematics to see the theoretical foundations; read the conclusions; and glance over the references, ticking off the ones you have read. Afterwards you should be able to answer the five Cs — category (what type of paper: measurement, analysis of an existing system, research prototype?), context (which papers it relates to and which theory it uses), correctness (do the assumptions appear valid?), contributions (what are its main contributions?) and clarity (is it well written?). You may stop here because the paper is not relevant, you lack the background to understand it, or its assumptions look invalid; a first pass is enough for papers outside your area that may later prove relevant. Because most reviewers and readers make only one pass, write coherent headings and a concise, comprehensive abstract yourself. The second pass, up to an hour, reads with more care but ignores proofs: look carefully at figures, diagrams and graphs (are the axes labelled, are there error bars so conclusions are statistically significant?), jot down key points and comments, note terms you did not understand and questions for the authors, and mark relevant unread references. You should then be able to summarise the paper’s main thrust, with evidence, to someone else. If you still do not understand it, set it aside, read background material, or persevere with a third pass. The third pass — about an hour for an experienced reader, four or five for a beginner — virtually re-implements the paper: make the same assumptions and recreate the work, then compare with the paper to find its innovations, hidden failings and assumptions, missing citations and issues with the experimental or analytical technique, and ideas for future work. Critical reading asks a fixed set of questions: is the topic relevant; who wrote it and where was it published; its perceived impact; is it timely or of historical interest only; the core problem statement or hypothesis; are the methods appropriate and correct and do the results support the conclusions; are there enough descriptions, algorithms or code to replicate the experiments; what resources and constraints applied; and are open issues stated. Papers come in recognisable types — vision papers (if such technology existed, this problem would be easy), ground-breaking work (a novel method solves a problem impossible before), controlled experiments with quantitative evidence, data sources and benchmarks, proof-of-concept applications of recent technology in a new domain, and literature surveys. A literature survey uses the passes at scale: search an academic engine with well-chosen keywords for three to five recent papers, do a first pass on each and read their related-work sections — a recent survey, if you find one, is a lucky shortcut. Otherwise find shared citations and repeated author names in their bibliographies: these are the key papers and researchers. Download the key papers, look at the key researchers’ websites to see where they publish, and the top venues’ recent proceedings give the latest work. Iterate: read the key papers, follow their citations, and stop when you reach the papers you already know.',
      why: 'Every project, proposal and thesis begins with reading; three passes stop you wasting hours on irrelevant papers and give a defensible literature survey.',
      problem: 'Read many papers efficiently and critically, and find the key work in a field.',
      where: 'Literature reviews, peer review, journal clubs, staying current, preparing a proposal.',
      happens: 'Search 3–5 recent papers → first pass each → shared citations and repeated authors → key papers → second pass → third pass for the few central ones → iterate.',
      model: '<b>House hunting:</b> drive past (first pass) — wrong area, keep going; walk through (second pass) — rooms, light, layout; get a survey (third pass) — test every wall before you buy.',
      outcomes: ['Describe the three passes and their time budgets.', 'Answer the five Cs after a first pass.', 'Decide whether to read further.', 'Classify paper types and critically assess a paper.', 'Use shared citations to find key papers.']
    },
    B: {
      title: 'Surveying a new field in a week',
      story: 'A final-year student must review federated learning. She finds four recent papers and gives each a ten-minute first pass, then lists their references: Vaswani 2017 appears in all four and Lee 2019 in three, so those are the key papers. Over the week she first-passes forty papers (about seven hours), gives ten of them a second pass (ten hours) and three a full third pass (twelve hours) — about 29 hours, against about 207 hours if she had given all forty all three passes.',
      life: [['🏠', 'House hunting', 'Drive past, walk through, survey.'], ['📰', 'Skimming headlines', 'First pass.'], ['📈', 'Checking a graph’s axes', 'Second pass.'], ['🔧', 'Rebuilding a recipe from memory', 'Third pass.'], ['🔗', 'Asking who everyone quotes', 'Shared citations.']],
      tech: [['Google Scholar', 'Search and citation counts', ''], ['Semantic Scholar', 'Citation graphs', ''], ['Reference managers', 'Track what you read', ''], ['Venue proceedings', 'Latest work', '']],
      map: [['Drive past', 'First pass', ''], ['Walk through', 'Second pass', ''], ['Survey', 'Third pass', ''], ['Agent’s list', 'Key papers', '']],
      reality: 'Programme committees review hundreds of submissions; many reviewers form their view on the first page — which is why abstracts, figures and headings matter so much.'
    },
    C: {
      intro: 'Each pass costs more and goes deeper; most papers stop after the first.',
      math: `<div class="formula">survey time ≈ n·t₁ + n₂·t₂ + n₃·t₃ &nbsp;with t₁ ≈ 10 min, t₂ ≈ 60 min, t₃ ≈ 4 h</div>
        <div class="formula">key paper = most frequent in the reference lists of recent papers</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Three passes and a survey', desc: 'Search, first pass with five Cs, decision, second and third passes, shared citations feed back into the search.',
        nodes: [['s', 10, 70, 170, 60, 'Search', '3–5 recent papers', 'slate'], ['p1', 220, 70, 190, 60, 'First pass', '10 min · five Cs', 'blue'], ['d', 450, 70, 160, 60, 'Read on?', 'relevant, sound', 'amber'], ['p2', 650, 10, 190, 56, 'Second pass', '1 h · figures', 'purple'], ['p3', 880, 10, 200, 56, 'Third pass', 're-implement', 'green'], ['k', 650, 134, 190, 56, 'Shared citations', 'key papers', 'red']],
        edges: [['s', 'p1', ''], ['p1', 'd', ''], ['d', 'p2', 'yes'], ['p2', 'p3', ''], ['p1', 'k', 'references'], ['k', 's', 'iterate']]
      },
      legend: [['blue', 'First pass'], ['purple', 'Second pass'], ['green', 'Third pass'], ['red', 'Survey']]
    },
    D: {
      intro: 'Step through each pass, answer the five Cs, classify papers, count shared citations, and see how much time passes save.',
      whatif: 'Raise the share of papers that get a second pass: how many hours does the survey take?',
      reality: 'Times are Keshav’s rules of thumb; dense theory papers take longer.'
    },
    E: [
      ['First pass', 'Title, abstract, intro, headings, conclusions.', 'Bird’s-eye view.', '5–10 min', 'Paper', 'Five Cs', 'Decide.'],
      ['Decide', 'Relevant? Background? Valid assumptions?', 'Avoid waste.', 'Stop or go', 'Five Cs', 'Decision', 'Second.'],
      ['Second pass', 'Figures, key points, references.', 'Grasp content.', '≤ 1 h', 'Paper', 'Summary', 'Third.'],
      ['Third pass', 'Virtually re-implement.', 'Deep understanding.', '1–5 h', 'Assumptions', 'Critique', 'Types.'],
      ['Paper types', 'Vision, ground-breaking, experiment, benchmark, application, survey.', 'Know what to expect.', 'Category', 'Abstract', 'Type', 'Survey.'],
      ['Literature survey', 'Shared citations and authors.', 'Find key work.', 'Iterate', 'Bibliographies', 'Key papers', 'Done.']
    ],
    F: [
      { term: 'Three-pass approach', alias: ['three-pass approach', 'three pass', 'keshav', 'how to read a paper'], def: 'Reading a paper in up to three increasingly deep passes.', purpose: 'Spend time only where it pays.', how: 'Scan; grasp content; re-implement.', example: '40 papers in 29 h.', related: 'Five Cs', deep: '<p>Keshav, 2007.</p>' },
      { term: 'Five Cs', alias: ['five cs', '5 cs', 'category', 'context', 'correctness', 'contributions', 'clarity'], def: 'Category, context, correctness, contributions, clarity.', purpose: 'Summarise a first pass.', how: 'Answer each in a sentence.', example: '“A measurement paper…”', related: 'First pass', deep: '<p>Decide whether to continue.</p>' },
      { term: 'First pass', alias: ['first pass', 'skim'], def: 'A 5–10-minute scan of title, abstract, introduction, headings, conclusions and references.', purpose: 'Decide whether to read on.', how: 'Ignore the body text.', example: 'Stop: not relevant.', related: 'Abstract', deep: '<p>Most readers stop here.</p>' },
      { term: 'Second pass', alias: ['second pass'], def: 'An hour reading with care, ignoring proofs, studying figures.', purpose: 'Grasp the content.', how: 'Check axes and error bars; note key points.', example: 'Summary to a friend.', related: 'Figures', deep: '<p>Mark unread references.</p>' },
      { term: 'Third pass', alias: ['third pass', 'virtual re-implementation', 're-implement'], def: 'Virtually re-implementing the paper.', purpose: 'Find hidden assumptions and failings.', how: 'Recreate and compare.', example: 'Reviewing a paper.', related: 'Critical reading', deep: '<p>1 h expert, 4–5 h beginner.</p>' },
      { term: 'Critical reading', alias: ['critical reading', 'credibility', 'replicate'], def: 'Questioning relevance, source, method, evidence and replicability.', purpose: 'Judge trustworthiness.', how: 'Fixed checklist.', example: 'No code to replicate.', related: 'Third pass', deep: '<p>Who, where, impact, timeliness.</p>' },
      { term: 'Shared citations', alias: ['shared citations', 'key papers', 'literature survey', 'citation tree'], def: 'Works cited by several recent papers in an area.', purpose: 'Identify key papers and researchers.', how: 'Count across bibliographies.', example: 'Vaswani 2017 in all four.', related: 'Literature synthesis', deep: '<p>Also repeated author names.</p>' }
    ],
    G: function () {
      const R = VCS.readpap, k = R.keyPapers(R.BIBS), b = R.budget(40, 0.25, 0.3), t = R.ABSTRACTS.map(R.paperType), d = R.decide({ relevant: true, background: false, assumptions: true });
      return {
        intro: 'Shared citations, a time budget and paper types.',
        steps: [
          ['Count citations', `<div class="calc">${k.slice(0, 4).map(([p, n]) => `${p}: ${n}`).join(' · ')}</div>`],
          ['Key papers', `<div class="calc">cited by ≥ 3 of 4 → ${k.filter(e => e[1] >= 3).map(e => e[0]).join(', ')}</div>`],
          ['Budget', `<div class="calc">40 × 10 + ${b.n2} × 60 + ${b.n3} × 240 = ${b.mins} min = ${b.hours.toFixed(1)} h (vs ${b.naive.toFixed(0)} h in full)</div>`],
          ['Paper types', `<div class="calc">${t.join(' · ')}</div>`],
          ['Decision', `<div class="calc">relevant, no background → ${d.why}</div>`]
        ],
        result: `<p>Two key papers, and ${b.hours.toFixed(1)} hours instead of ${b.naive.toFixed(0)}.</p>`,
        interpret: 'Passes are a filter: cheap passes on many papers, expensive passes on very few.',
        tryit: ['60 papers, 20% second pass, half of those a third pass: hours?', `<div class="calc">(600 + 12×60 + 6×240)/60 = <span class="hl">${R.budget(60, 0.2, 0.5).hours} h</span></div>`],
        verify: { k, b, t, d, b60: R.budget(60, 0.2, 0.5) }
      };
    },
    H: {
      tables: [
        { title: 'The three passes', head: ['Pass', 'Time', 'Outcome'], rows: VCS.readpap.PASSES.map(p => [p.name, p.time, p.out]) },
        { title: 'The five Cs', head: ['C', 'Question'], rows: VCS.readpap.FIVE_C }
      ],
      choose: { options: ['First pass only', 'Second pass', 'Third pass'], questions: [['A paper outside your area that may matter later', [3, 1, 0], [1, 0, 0], 'Five Cs suffice.'], ['A paper you will cite as related work', [1, 3, 1], [0, 1, 0], 'Grasp the content.'], ['A paper you are reviewing or building directly on', [0, 1, 3], [0, 0, 1], 'Re-implement.']] }
    },
    I: {
      adv: [['Efficiency', 'Most papers stop at 10 minutes.'], ['Depth where needed', 'Third pass for core work.'], ['Systematic', 'Five Cs and checklist.'], ['Better writing', 'You learn what readers see first.']],
      dis: [['Discipline', 'Tempting to read linearly.'], ['Risk of misjudging', 'A first pass can miss value.'], ['Paywalls', 'Not every paper is easy to obtain.']],
      lim: [['Rules of thumb', 'Times vary.'], ['Citation counts', 'Popularity is not quality.'], ['Search bias', 'Keywords limit the net.']],
      apps: [['Literature reviews', ''], ['Peer review', ''], ['Journal clubs', ''], ['Proposals', '']]
    },
    J: {
      defs: [['Five Cs', `${kw('Category, context, correctness, contributions, clarity')}.`], ['Third pass', `${kw('Virtually re-implementing')} the paper to find its assumptions and failings.`], ['Key paper', `A work found among the ${kw('shared citations')} of recent papers.`]],
      two: [['What does a first pass read?', `<p>${kw('Title, abstract, introduction, headings, conclusions, references')}.</p>`], ['Three reasons to stop after a first pass?', '<p>Not relevant, no background, invalid assumptions.</p>'], ['What to check in figures?', `<p>${kw('Labelled axes and error bars')}.</p>`]],
      five: [['Explain the three-pass approach.', '<p>Purpose, steps, time and outcome of each pass.</p>'], ['How would you survey an unfamiliar field?', '<p>3–5 recent papers, first pass, related work, shared citations/authors, key venues, iterate.</p>']],
      ten: [['Critically evaluate a research paper in your area using the three passes and the five Cs.', '<p>Five Cs, checklist, methodology, evidence, replicability, open issues.</p>']],
      numerical: [['30 papers, 10 second passes, 2 third passes: minutes?', '<div class="calc">300 + 600 + 480 = <span class="hl">1380 min = 23 h</span></div>'], ['Work cited in 3 of 4 recent papers?', '<div class="calc"><span class="hl">a key paper</span></div>']],
      marks: '<ul class="mb-0"><li>Passes: 4.</li><li>Five Cs: 3.</li><li>Survey: 3.</li></ul>',
      keywords: ['three-pass', 'first pass', 'five Cs', 'category', 'context', 'correctness', 'contributions', 'clarity', 'second pass', 'third pass', 're-implement', 'critical reading', 'shared citations', 'literature survey']
    },
    K: [
      { t: 'mcq', q: 'Which is NOT read in the first pass?', o: ['Proofs in the body', 'Abstract', 'Section headings', 'Conclusions'], a: 0, why: 'Body ignored.', no: [null, 'Read.', 'Read.', 'Read.'] },
      { t: 'mcq', q: 'Which of these is one of the five Cs?', o: ['Correctness', 'Cost', 'Copyright', 'Credit'], a: 0, why: 'Category, context, correctness, contributions, clarity.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: the third pass virtually re-implements the paper.', a: true, why: 'Recreate the work.' },
      { t: 'num', q: 'A first pass takes about how many minutes at most?', a: 10, tol: 0, why: '5–10 min.' },
      { t: 'order', q: 'Order a literature survey.', o: ['Search for 3–5 recent papers', 'First pass each and read related work', 'Find shared citations and repeated authors', 'Read the key papers', 'Iterate through their citations'], why: 'Keshav.' },
      { t: 'match', q: 'Match the pass to its outcome.', o: [['First pass', 'Five Cs and a decision'], ['Second pass', 'Summarise with evidence'], ['Third pass', 'Strengths, flaws, assumptions']], why: 'Depth increases.' },
      { t: 'fill', q: 'In the second pass, check graphs for labelled axes and ____ bars.', a: ['error'], why: 'Statistical significance.' },
      { t: 'scn', q: '“A new collection of 50 000 annotated images for a challenge” is which paper type?', o: ['Data source / benchmark', 'Vision', 'Survey', 'Ground-breaking'], a: 0, why: 'Dataset.', no: [null, 'Future.', 'Review.', 'Novel method.'] },
      { t: 'mcq', q: 'A work cited by all four recent papers you found is most likely…', o: ['A key paper in the area', 'Irrelevant', 'Plagiarised', 'A vision paper'], a: 0, why: 'Shared citation.', no: [null, 'No.', 'No.', 'Not necessarily.'] },
      { t: 'scn', q: 'After a first pass you realise you lack the background. Best action?', o: ['Read background references first', 'Do the third pass now', 'Cite it anyway', 'Discard the area'], a: 0, why: 'Build background.', no: [null, 'Too early.', 'Unread citation.', 'Too drastic.'] }
    ],
    L: { scenario: 'Describe how you would read and survey research papers for a new project.', model: '<p>“I use Keshav’s <b>three-pass approach</b>. The <b>first pass</b> (5–10 min) reads the title, abstract, introduction, headings, conclusions and references, and answers the <b>five Cs</b> — category, context, correctness, contributions and clarity — so I can stop if the paper is irrelevant, beyond my background or based on invalid assumptions. The <b>second pass</b> (≤1 h) studies figures (axes, error bars), notes key points and marks references. The <b>third pass</b> virtually <b>re-implements</b> the paper to expose assumptions and failings. I read critically: author and venue, impact, timeliness, method, evidence and replicability. For a survey I first-pass 3–5 recent papers, read their related work and count <b>shared citations</b> and repeated authors to find the key papers, then iterate.”</p>', checklist: ['First pass', 'Five Cs', 'Decision', 'Second pass', 'Figures', 'Third pass', 'Re-implement', 'Critical checks', 'Paper types', 'Shared citations', 'Iterate'] },
    M: {
      myths: [['Read papers from start to finish.', 'Use passes.', ''], ['Every paper needs a deep read.', 'Most stop at the first pass.', ''], ['Highly cited means correct.', 'Read critically.', ''], ['The abstract tells you everything.', 'Check figures and method.', ''], ['Surveys are a waste.', 'A recent survey is a shortcut.', '']],
      sheet: { def: 'Read papers in three increasingly deep passes.', flow: 'search → first pass (five Cs) → decide → second pass → third pass · shared citations → key papers → iterate', points: ['First 5–10 min.', 'Five Cs.', 'Second ≤ 1 h: figures.', 'Third: re-implement.', 'Shared citations = key.'], keywords: ['three-pass', 'five Cs', 're-implement', 'shared citations'], formula: 'time ≈ n·10 + n₂·60 + n₃·240 min' }
    }
  });
})();
