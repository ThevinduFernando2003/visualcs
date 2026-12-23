/* VisualCS content — writing a research paper or thesis: why publish, the structure from title to references, what the abstract and introduction must achieve, related work without laundry lists, IMRaD, and four writing tips (know your audience, understand your sources, support every claim, never make readers work harder) with wordiness, readability and evidence checks (sections A–M). Simulation: js/viz/research-paper-writing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const STRUCTURE = [['Title', 'Short and simple; two-part titles are fine; reflects the work and the contribution'], ['Authors', 'Only those with a significant intellectual contribution who drafted or revised and approved the final version'], ['Abstract', '150–200 words: problem, proposed solution, significance; no references or equations; include search terms'], ['Introduction', 'The anchor: problem, why it matters, why it is hard, why unsolved, key components, summary of contributions'], ['Related work', 'Credit seminal and recent work; emphasise missing pieces; no laundry lists'], ['Body', 'Top-down; a running example; clear reader in mind; emphasise novel results and their validation'], ['Conclusion / future work', 'Do not repeat the abstract; make claims concrete; new directions'], ['Acknowledgement', 'Funding, resource providers, people who helped but are not authors'], ['References', 'Complete, consistent, proper style; include papers from the target venue']];
  const INTRO_Q = ['What is the problem?', 'Why is it exciting and important?', 'Why is it hard — why do naive approaches fail?', 'Why hasn’t it been solved before (what is wrong with previous solutions)?', 'What are the key components of my approach and results, and their limitations?', 'Summary of contributions'];
  /** Abstract lint: length, citations, equations. */
  function abstractLint(text, max = 200) { const words = text.trim().split(/\s+/).length; return { words, long: words > max, cites: /\[\d+(?:[,–-]\s*\d+)*\]|\(\w+,? \d{4}\)/.test(text), eqs: /[=∑∫]|\\frac/.test(text) }; }
  /** Wordy phrases and their concise replacements ('' = delete). */
  const WORDY = [['in order to be able to', 'to'], ['in order to', 'to'], ['as a matter of fact,? ', ''], ['it is common knowledge that ', ''], ['as we stated before,? ', ''], ['it is very important to note that ', ''], ['a number of', 'several'], ['utilized', 'used'], ['utilize', 'use'], ['due to the fact that', 'because'], ['at this point in time', 'now'], ['very ', ''], ['just ', '']];
  function concise(text) { let t = text, hits = []; WORDY.forEach(([a, b]) => { const re = new RegExp(a, 'gi'); if (re.test(t)) { hits.push(a.replace(',? ', '').trim()); t = t.replace(new RegExp(a, 'gi'), b); } }); t = t.replace(/\s+/g, ' ').trim(); t = t.charAt(0).toUpperCase() + t.slice(1); const wc = s => s.trim().split(/\s+/).length; return { text: t, hits, before: wc(text), after: wc(t) }; }
  const WORDY_EG = 'As a matter of fact, it is very important to note that we utilized a number of tools in order to clean the data.';
  const PAIRS = [['In order to be able to examine and analyse our data, we utilized a number of computer software packages dedicated to conducting statistical evaluations.', 'We used statistical software to analyse our data.'], ['It was found that the shell lengths of live snails tended to be larger for individuals collected closer to the low tide mark (Fig. 1).', 'Snails found closer to the low tide mark typically had larger shells (Fig. 1).']];
  const wc = s => s.trim().split(/\s+/).length;
  /** Syllables by vowel groups (heuristic) and Flesch reading ease. */
  function syllables(w) { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return 0; if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); const m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1; }
  function flesch(text) { const sents = Math.max(1, (text.match(/[.!?]+/g) || []).length), words = text.split(/\s+/).filter(w => /[a-z]/i.test(w)), syl = words.reduce((a, w) => a + syllables(w), 0); return { sents, words: words.length, syl, score: 206.835 - 1.015 * words.length / sents - 84.6 * syl / words.length }; }
  /** Evidence: a claim should carry a citation, a section reference or a number. */
  const supported = s => /\[\d+\]|\(\w+,? \d{4}\)|section \d|fig\.? ?\d|table \d|\d+(\.\d+)?\s?%|\d+(\.\d+)?/i.test(s);
  const CLAIMS = ['With a dynamic series, it might fail to give actual results.', 'With a dynamic series, it has been shown by [7] to give inaccurate results.', 'With a dynamic series, it gives inaccurate results, as we show in Section 7.', 'Our method is much better than previous work.'];
  /** Laundry-list citation bundles (more than 3 references in one bracket). */
  const bundles = s => (s.match(/\[([\d,\s]+)\]/g) || []).map(b => b.split(',').length).filter(n => n > 3);
  VCS.paperw = { STRUCTURE, INTRO_Q, abstractLint, WORDY, concise, WORDY_EG, PAIRS, wc, syllables, flesch, supported, CLAIMS, bundles };

  VCS.defineTopic('research-paper-writing', {
    tagline: 'Publishing earns feedback and validation; a paper is <b>title → abstract → introduction → related work → body → conclusion → references</b>, and good writing knows its <b>audience</b>, understands its sources, <b>supports every claim</b> and is <b>clear, correct and concise</b>.',
    A: {
      what: 'Publish or perish: publishing gets feedback that improves your research and validates your work. A research paper or thesis has a recognised structure. The title should be short and simple (two-part titles are fine), reflect the work and indicate its contribution — the rest of the paper must live up to it. Authorship is reserved for those who made a significant intellectual contribution, contributed to drafting or critically revising the paper, and approved the final version. The abstract, a synopsis of no more than 150–200 words, is the key material that sells the paper: it highlights the problem, the proposed solution and its significance, contains no references, equations or formulas, and includes the terms people will search for. Reviewers form an impression on the first page and, it is said, do not change it 80% of the time, so the introduction is the anchor: by its end the reader must know what the problem is, why it is exciting and important, why it is hard and naive approaches fail, why it has not been solved before or what is wrong with previous solutions, and the key components of the approach and results, including limitations — closing with a “summary of contributions”; an interesting figure on the first page helps. Related work gives credit (“standing on the shoulders of giants”), discusses seminal and recent work, and emphasises the missing pieces that justify your work. Avoid laundry-list citations (“there has been plenty of related work [a, s, d, f, g, c, h]”) and citing a paper only because someone else did without reading it; if your work appears to contradict or duplicate previous work, address it explicitly. The body’s structure varies with content: describe it top-down, use a running example, keep a clear reader in mind, and emphasise the novel results and their experimental validation. The conclusion and future work should not repeat the abstract and introduction; it makes the claims more concrete and states the new research directions the paper sets. The acknowledgement thanks funding sources, resource providers and people who gave specific help short of authorship, and the references must be complete and consistent in a proper style, ideally including papers from the venue you are submitting to. Many fields expect the IMRaD organisation: introduction, methods and materials, results, and discussion. Four tips make a good paper. Know your audience: the answer to “who am I writing for?” drives every choice; the paper must be self-sufficient — define terms, explain abbreviations, do not assume knowledge the reader may lack — and meet the audience’s expectations for format, tone and organisation. Thoroughly understand your sources: scientific writing rarely quotes directly, extensive paraphrasing suggests a lack of understanding, information from other sources should be summarised, and sources must be critically evaluated. Support everything with evidence and distinguish fact from possibility: every statement, fact or opinion, needs support — peer-reviewed articles, government or academic reports, credible online sources, or your own quantitative results. “It might fail to give actual results” is weak; “it has been shown by [7] to give inaccurate results” gives a concrete reference, and “as we show in Section 7” shows the numbers. Never make readers work harder than they must: “if you can save the reviewer one minute by spending one extra hour, you have an obligation to do so” (Keogh). Tell readers the significance of your assertions rather than making them guess; move logically from point to point; be clear, correct and concise — “write to illuminate, not to impress” (Pechenik). “In order to be able to examine and analyse our data, we utilized a number of computer software packages dedicated to conducting statistical evaluations” (24 words) says no more than “We used statistical software to analyse our data” (8 words). Follow the formatting rules strictly, avoid excessive detail, avoid convoluted sentences and space-wasting phrases (“as a matter of fact”, “it is common knowledge that”, “as we stated before”, “it is very important to note that”, “just”, “very”), avoid double negatives, use a spell checker, and expect to rewrite and edit extensively. Readability formulas such as Flesch reading ease, 206.835 − 1.015 × (words per sentence) − 84.6 × (syllables per word), give a rough check: shorter sentences and shorter words score higher.',
      why: 'Your research only counts once others can read, judge and build on it; clear papers get accepted, read and cited.',
      problem: 'Communicate a contribution so reviewers and readers grasp it quickly and trust it.',
      where: 'Conference and journal papers, theses, technical reports, project reports.',
      happens: 'Title and abstract sell → introduction anchors → related work credits and positions → body shows and validates → conclusion makes claims concrete → references complete.',
      model: '<b>A guided tour:</b> the title is the sign at the gate, the abstract the brochure, the introduction the guide’s opening speech — and a good guide never makes visitors work out where they are.',
      outcomes: ['Explain why researchers publish.', 'Describe each section of a paper.', 'Write an abstract and an introduction that anchor the paper.', 'Write related work without laundry lists.', 'Apply the four writing tips and edit for concision.']
    },
    B: {
      title: 'Editing a draft',
      story: 'A student’s first draft has a 260-word abstract with two citations and an equation; she cuts it to 180 words and removes both. Her related work says “there has been plenty of work [3, 5, 8, 9, 12, 14]” — a six-paper laundry list — so she groups the papers by approach and states what each lacks. A sentence “As a matter of fact, it is very important to note that we utilized a number of tools in order to clean the data” (24 words) becomes “We used several tools to clean the data” (8 words). Her claim “our method is much better than previous work” becomes “our method reduces error by 12% over [7] (Table 3)”.',
      life: [['🗺️', 'A guided tour', 'Introduction as opening speech.'], ['📰', 'News headlines', 'Title and abstract.'], ['✂️', 'Editing a speech', 'Concision.'], ['🧾', 'Showing receipts', 'Evidence.'], ['👥', 'Knowing the room', 'Audience.']],
      tech: [['LaTeX templates', 'Venue formatting', ''], ['Spell and grammar checkers', 'Correctness', ''], ['Readability scores', 'Rough clarity check', ''], ['Reference managers', 'Consistent references', '']],
      map: [['Gate sign', 'Title', ''], ['Brochure', 'Abstract', ''], ['Opening speech', 'Introduction', ''], ['Exhibits', 'Results', '']],
      reality: 'Many venues desk-reject papers that ignore formatting rules or page limits before any reviewer reads them.'
    },
    C: {
      intro: 'Structure sells and anchors; concision and evidence persuade.',
      math: `<div class="formula">Flesch reading ease = 206.835 − 1.015·(words/sentences) − 84.6·(syllables/words)</div>
        <div class="formula">concision = 1 − words after / words before</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Structure of a paper', desc: 'Title, abstract, introduction, related work, body, conclusion, references.',
        nodes: [['t', 10, 70, 120, 60, 'Title', 'short', 'slate'], ['a', 160, 70, 140, 60, 'Abstract', '150–200 words', 'blue'], ['i', 330, 70, 160, 60, 'Introduction', 'the anchor', 'purple'], ['r', 520, 70, 150, 60, 'Related work', 'credit, gaps', 'amber'], ['b', 700, 70, 130, 60, 'Body', 'validate', 'green'], ['c', 860, 70, 110, 60, 'Conclusion', 'concrete', 'red'], ['f', 990, 70, 100, 60, 'References', 'complete', 'slate']],
        edges: [['t', 'a', ''], ['a', 'i', ''], ['i', 'r', ''], ['r', 'b', ''], ['b', 'c', ''], ['c', 'f', '']]
      },
      legend: [['blue', 'Sell'], ['purple', 'Anchor'], ['amber', 'Position'], ['green', 'Show']]
    },
    D: {
      intro: 'Build the paper section by section, answer the introduction’s questions, cut wordy sentences, check claims for evidence, and see how sentence length moves readability.',
      whatif: 'Make sentences 35 words long: what happens to the readability score?',
      reality: 'Readability formulas ignore meaning; use them as a smoke alarm, not a judge.'
    },
    E: [
      ['Why publish', 'Feedback and validation.', 'Publish or perish.', 'Peer review', 'Work', 'Paper', 'Structure.'],
      ['Structure', 'Title to references.', 'Expected order.', 'IMRaD', 'Content', 'Sections', 'Abstract.'],
      ['Abstract and intro', '150–200 words; anchor questions.', 'First impression.', 'Contributions', 'Problem', 'Hook', 'Related.'],
      ['Related work', 'Credit, gaps; no laundry lists.', 'Position the work.', 'Seminal + recent', 'Literature', 'Gap', 'Tips.'],
      ['Evidence', 'Support every claim.', 'Trust.', 'Fact vs possibility', 'Claim', 'Reference', 'Concise.'],
      ['Clear and concise', 'Cut fillers; short sentences.', 'Save the reader time.', 'Rewrite', 'Draft', 'Final', 'Done.']
    ],
    F: [
      { term: 'Abstract', alias: ['abstract'], def: 'A ≤150–200-word synopsis of problem, solution and significance.', purpose: 'Sell the paper.', how: 'No references or equations; search terms.', example: '“Attention is all you need”.', related: 'Title', deep: '<p>Most readers read only this.</p>' },
      { term: 'Introduction', alias: ['introduction', 'summary of contributions', 'anchor'], def: 'The anchor answering problem, importance, difficulty, novelty, approach.', purpose: 'Win the reviewer early.', how: 'Six questions; contributions list.', example: '“Our contributions are…”.', related: 'Abstract', deep: '<p>A first-page figure helps.</p>' },
      { term: 'Related work', alias: ['related work', 'laundry list', 'laundry-list citations'], def: 'Prior work credited and contrasted with yours.', purpose: 'Position and justify.', how: 'Seminal + recent; missing pieces.', example: 'Group by approach.', related: 'Literature synthesis', deep: '<p>Read what you cite.</p>' },
      { term: 'IMRaD', alias: ['imrad', 'structure of a research paper', 'paper structure'], def: 'Introduction, Methods, Results and Discussion.', purpose: 'Expected organisation.', how: 'Follow the venue.', example: 'Journal articles.', related: 'Thesis', deep: '<p>Plus title, abstract, references.</p>' },
      { term: 'Authorship', alias: ['authorship', 'authors'], def: 'Credit for significant intellectual contribution, drafting or revising, and approving the final version.', purpose: 'Fair credit and responsibility.', how: 'All three conditions.', example: 'Helpers go in acknowledgements.', related: 'Acknowledgement', deep: '<p>Not a co-author’s party.</p>' },
      { term: 'Concise writing', alias: ['concise writing', 'concision', 'wordiness', 'readability', 'flesch'], def: 'Saying the same in fewer, simpler words.', purpose: 'Save readers time.', how: 'Cut fillers; short sentences.', example: '24 → 8 words.', related: 'Audience', deep: '<p>Write to illuminate.</p>' },
      { term: 'Evidence', alias: ['evidence', 'support claims', 'fact vs possibility'], def: 'Support for every statement: references, reports, results.', purpose: 'Trust.', how: 'Cite, point to sections, show numbers.', example: '“As we show in Section 7”.', related: 'Citations', deep: '<p>Be critical of sources.</p>' }
    ],
    G: function () {
      const P = VCS.paperw, c = P.concise(P.WORDY_EG), pr = P.PAIRS.map(([a, b]) => [P.wc(a), P.wc(b)]), sp = P.CLAIMS.map(P.supported), cat = P.flesch('The cat sat on the mat.'), lint = P.abstractLint('We propose a model [3] where y = Wx. It works.'), bu = P.bundles('There has been plenty of related work [3, 5, 8, 9, 12, 14] and [2, 4].');
      return {
        intro: 'Trim, check claims, score readability.',
        steps: [
          ['Trim fillers', `<div class="calc">${c.before} → ${c.after} words: “${c.text}”\nremoved: ${c.hits.join(', ')}</div>`],
          ['Slide examples', `<div class="calc">${pr.map(([a, b]) => `${a} → ${b} words (−${Math.round(100 * (1 - b / a))}%)`).join(' · ')}</div>`],
          ['Evidence', `<div class="calc">${P.CLAIMS.map((s, k) => `${sp[k] ? '✓' : '✗'} ${s}`).join('\n')}</div>`],
          ['Abstract lint', `<div class="calc">citation ${lint.cites ? '✗ present' : '✓'} · equation ${lint.eqs ? '✗ present' : '✓'}</div>`],
          ['Laundry list', `<div class="calc">bundles over 3 refs: ${bu.join(', ')}</div>`]
        ],
        result: `<p>${c.before} words become ${c.after}; two of four claims lack support.</p>`,
        interpret: 'Every cut word and every cited claim saves the reviewer effort — and effort saved is goodwill earned.',
        tryit: ['Flesch score of “The cat sat on the mat.”?', `<div class="calc">206.835 − 1.015×6 − 84.6×1 = <span class="hl">${cat.score.toFixed(2)}</span></div>`],
        verify: { c, pr, sp, cat, lint, bu }
      };
    },
    H: {
      tables: [
        { title: 'Sections of a paper', head: ['Section', 'Guidance'], rows: VCS.paperw.STRUCTURE },
        { title: 'Wordy → concise', head: ['Wordy', 'Concise'], rows: VCS.paperw.WORDY.slice(0, 10).map(([a, b]) => [a.replace(',? ', ' '), b || '(delete)']) }
      ],
      choose: { options: ['Introduction', 'Related work', 'Conclusion'], questions: [['Why previous solutions fall short, with credit', [1, 3, 0], [0, 1, 0], 'Position.'], ['Why the problem is hard and your contributions', [3, 1, 0], [1, 0, 0], 'Anchor.'], ['New research directions set by the paper', [0, 0, 3], [0, 0, 1], 'Future work.']] }
    },
    I: {
      adv: [['Feedback', 'Peer review improves work.'], ['Validation', 'Accepted by peers.'], ['Impact', 'Read and cited.'], ['Clarity', 'Structure guides readers.']],
      dis: [['Time', 'Extensive rewriting.'], ['Rejection', 'Common at first.'], ['Slow review', 'Months between submission and decision.']],
      lim: [['Venue rules vary', 'Follow the template.'], ['Readability scores', 'Ignore meaning.'], ['Page limits', 'Force hard choices.']],
      apps: [['Conference papers', ''], ['Journal articles', ''], ['Theses', ''], ['Project reports', '']]
    },
    J: {
      defs: [['Abstract', `A ${kw('150–200-word synopsis')} of problem, solution and significance.`], ['Laundry-list citation', `A ${kw('bundle of references')} cited without discussion.`], ['IMRaD', `${kw('Introduction, Methods, Results and Discussion')}.`]],
      two: [['Two reasons to publish?', '<p>Feedback; validation.</p>'], ['What must an abstract avoid?', `<p>${kw('References, equations, formulas')}.</p>`], ['Three authorship conditions?', '<p>Significant contribution; drafting/revising; approving the final version.</p>']],
      five: [['What should a reader know by the end of the introduction?', '<p>Six anchor questions.</p>'], ['Explain the four writing tips.', '<p>Audience, sources, evidence, readers’ effort.</p>']],
      ten: [['Describe the structure of a research paper and how to make each part effective.', '<p>All sections with guidance and tips.</p>']],
      numerical: [['30-word sentence cut to 12 words: reduction?', '<div class="calc"><span class="hl">60%</span></div>'], ['10 words, 1 sentence, 15 syllables: Flesch?', '<div class="calc">206.835 − 10.15 − 126.9 = <span class="hl">69.8</span></div>']],
      marks: '<ul class="mb-0"><li>Structure: 4.</li><li>Abstract and introduction: 3.</li><li>Writing tips: 3.</li></ul>',
      keywords: ['publish or perish', 'title', 'authorship', 'abstract', 'introduction', 'contributions', 'related work', 'laundry list', 'body', 'conclusion', 'future work', 'acknowledgement', 'references', 'IMRaD', 'audience', 'evidence', 'concise']
    },
    K: [
      { t: 'mcq', q: 'A paper’s abstract should NOT contain…', o: ['References and equations', 'The problem', 'The significance', 'Search terms'], a: 0, why: 'Rule.', no: [null, 'Should.', 'Should.', 'Should.'] },
      { t: 'num', q: 'Maximum abstract length often quoted for papers (words)?', a: 200, tol: 50, why: '150–200.' },
      { t: 'tf', q: 'True or false: “There has been plenty of related work [a, s, d, f, g, c, h]” is good practice.', a: false, why: 'Laundry list.' },
      { t: 'mcq', q: 'Which question must the introduction answer?', o: ['Why is the problem hard?', 'Who funded the venue?', 'Which font is used?', 'How many pages?'], a: 0, why: 'Anchor question.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'num', q: 'A 24-word sentence is rewritten in 8 words. Percentage reduction?', a: 66.7, tol: 0.5, why: '1 − 8/24.' },
      { t: 'order', q: 'Order the sections of a paper.', o: ['Title', 'Abstract', 'Introduction', 'Related work', 'Body', 'Conclusion', 'References'], why: 'Structure.' },
      { t: 'match', q: 'Match the wordy phrase to its fix.', o: [['in order to', 'to'], ['utilized', 'used'], ['a number of', 'several'], ['due to the fact that', 'because']], why: 'Concision.' },
      { t: 'fill', q: 'Introduction, Methods, Results and Discussion is abbreviated ____.', a: ['imrad'], why: 'IMRaD.' },
      { t: 'scn', q: '“Our method is much better than previous work.” Best revision?', o: ['“Our method reduces error by 12% over [7] (Table 3).”', '“Our method is very much better.”', '“As a matter of fact, ours is better.”', 'Delete the claim and the results.'], a: 0, why: 'Evidence.', no: [null, 'Still unsupported.', 'Filler.', 'Too far.'] },
      { t: 'mcq', q: 'Someone who proofread your paper but made no intellectual contribution belongs in…', o: ['Acknowledgements', 'Authors', 'References', 'Abstract'], a: 0, why: 'Authorship conditions.', no: [null, 'Not eligible.', 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain how to structure and write a good research paper.', model: '<p>“Publishing brings <b>feedback</b> and <b>validation</b>. A paper has a short <b>title</b> reflecting its contribution; <b>authors</b> who contributed, drafted or revised, and approved it; a 150–200-word <b>abstract</b> with problem, solution and significance but no references or equations; an <b>introduction</b> that anchors the reader — problem, importance, difficulty, why unsolved, approach, <b>summary of contributions</b>; <b>related work</b> crediting seminal and recent work without <b>laundry lists</b>; a top-down <b>body</b> with validated results; a <b>conclusion</b> that makes claims concrete and sets future work; acknowledgements; and complete, consistent <b>references</b> (often <b>IMRaD</b>). I know my <b>audience</b>, understand and summarise sources, <b>support every claim</b> with references, sections or numbers, and stay <b>clear, correct and concise</b>, cutting fillers and rewriting extensively.”</p>', checklist: ['Why publish', 'Title', 'Authors', 'Abstract', 'Introduction', 'Contributions', 'Related work', 'Body', 'Conclusion', 'References', 'IMRaD', 'Audience', 'Sources', 'Evidence', 'Concision'] },
    M: {
      myths: [['Long words impress reviewers.', 'Write to illuminate.', ''], ['Cite everything in bundles.', 'Discuss what you cite.', ''], ['The conclusion repeats the abstract.', 'Make claims concrete.', ''], ['Anyone who helped is an author.', 'Three conditions.', ''], ['The first draft is nearly done.', 'Rewrite extensively.', '']],
      sheet: { def: 'A structured, evidenced, concise account of a contribution.', flow: 'title → abstract → introduction → related work → body → conclusion → acknowledgements → references', points: ['Abstract ≤ 200 words.', 'Six intro questions.', 'No laundry lists.', 'Support every claim.', 'Cut fillers.'], keywords: ['abstract', 'contributions', 'related work', 'concise'], formula: 'Flesch = 206.835 − 1.015·W/S − 84.6·Syl/W' }
    }
  });
})();
