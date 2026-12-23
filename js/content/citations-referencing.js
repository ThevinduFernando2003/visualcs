/* VisualCS content — citations, referencing and tools: three types of statement, plagiarism and how to avoid it, what and when to cite, IEEE (numeric) vs Harvard (author–date) styles, direct quotation, paraphrase and summary, formatting references, numbering by first appearance and compressing ranges, and LaTeX with BibTeX and Overleaf (sections A–M). Simulation: js/viz/citations-referencing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Three types of statement: obvious, we did it, they did it. */
  function statementType(s) { const t = s.toLowerCase(); if (/\b(we|our|this paper|in this work)\b/.test(t)) return 'We did it'; if (/\[\d|et al\.?|\(\w+,? \d{4}\)|\breports?\b|\bclaims?\b|literature|according to/.test(t)) return 'They did it'; return 'Obvious'; }
  const STATEMENTS = ['The sky is blue.', 'Our experiment results show that X is greater than Y.', 'Smith et al. [2] report that caching halves latency.', 'Literature [2, 4, 7] claims A is the same as B.'];
  const REFS = [
    { key: 'keshav2007', type: 'article', authors: [['S.', 'Keshav']], title: 'How to read a paper', venue: 'ACM SIGCOMM Computer Communication Review', vol: 37, no: 3, pages: '83–84', year: 2007 },
    { key: 'zobel2014', type: 'book', authors: [['J.', 'Zobel']], title: 'Writing for Computer Science', edition: '3rd', city: 'London', publisher: 'Springer', year: 2014 },
    { key: 'guzman2014', type: 'inproceedings', authors: [['L.', 'Guzmán'], ['C.', 'Lampasona'], ['C.', 'Seaman'], ['D.', 'Rombach']], title: 'Survey on research synthesis in software engineering', venue: 'Proc. 18th Int. Conf. Evaluation and Assessment in Software Engineering', pages: '1–10', year: 2014 }
  ];
  const ieeeNames = a => { const n = a.map(([i, s]) => `${i} ${s}`); return n.length <= 2 ? n.join(' and ') : n.length > 6 ? `${n[0]} et al.` : `${n.slice(0, -1).join(', ')}, and ${n[n.length - 1]}`; };
  const harvNames = a => { const n = a.map(([i, s]) => `${s}, ${i}`); return n.length === 1 ? n[0] : n.length > 3 ? `${n[0]} et al.` : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`; };
  function ieee(r, num) { const a = ieeeNames(r.authors); let s; if (r.type === 'book') s = `${a}, <i>${r.title}</i>, ${r.edition} ed. ${r.city}: ${r.publisher}, ${r.year}.`; else if (r.type === 'article') s = `${a}, “${r.title},” <i>${r.venue}</i>, vol. ${r.vol}, no. ${r.no}, pp. ${r.pages}, ${r.year}.`; else s = `${a}, “${r.title},” in <i>${r.venue}</i>, ${r.year}, pp. ${r.pages}.`; return `[${num}] ${s}`; }
  function harvard(r) { const a = harvNames(r.authors); if (r.type === 'book') return `${a} (${r.year}) <i>${r.title}</i>. ${r.edition} edn. ${r.city}: ${r.publisher}.`; if (r.type === 'article') return `${a} (${r.year}) ‘${r.title}’, <i>${r.venue}</i>, ${r.vol}(${r.no}), pp. ${r.pages}.`; return `${a} (${r.year}) ‘${r.title}’, in <i>${r.venue}</i>, pp. ${r.pages}.`; }
  /** In-text: IEEE uses the number; Harvard uses (Surname, year) — “et al.” from three authors. */
  const inText = r => r.authors.length >= 3 ? `${r.authors[0][1]} et al.` : r.authors.map(a => a[1]).join(' and ');
  const harvardCite = (r, page) => `(${inText(r)}, ${r.year}${page ? `, p. ${page}` : ''})`;
  /** IEEE numbering: first appearance order; the same source keeps its number. */
  function numberCitations(order) { const map = {}; let n = 0; order.forEach(k => { if (!(k in map)) map[k] = ++n; }); return { map, seq: order.map(k => map[k]) }; }
  const TEXT_ORDER = ['zobel2014', 'keshav2007', 'zobel2014', 'guzman2014', 'keshav2007'];
  /** Compress citation numbers: [1, 2, 3, 6] → [1]–[3], [6]. */
  function compress(nums) { const s = [...new Set(nums)].sort((a, b) => a - b), out = []; for (let i = 0; i < s.length;) { let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++; out.push(j - i >= 2 ? `[${s[i]}]–[${s[j]}]` : j > i ? `[${s[i]}], [${s[j]}]` : `[${s[i]}]`); i = j + 1; } return out.join(', '); }
  /** Harvard reference lists are alphabetical; IEEE lists follow citation order. */
  const harvardOrder = refs => [...refs].sort((a, b) => a.authors[0][1].localeCompare(b.authors[0][1]));
  /** BibTeX entry for a reference. */
  function bibtex(r) { const f = [['author', r.authors.map(([i, s]) => `${s}, ${i}`).join(' and ')], ['title', `{${r.title}}`], r.venue ? [r.type === 'article' ? 'journal' : 'booktitle', r.venue] : null, r.vol ? ['volume', r.vol] : null, r.no ? ['number', r.no] : null, r.pages ? ['pages', r.pages.replace('–', '--')] : null, r.publisher ? ['publisher', r.publisher] : null, r.edition ? ['edition', r.edition] : null, ['year', r.year]].filter(Boolean); return `@${r.type}{${r.key},\n${f.map(([k, v]) => `  ${k} = {${v}}`).join(',\n')}\n}`; }
  const PLAGIARISM = ['Copying or paraphrasing material from any source without acknowledgement', 'Using another’s ideas without acknowledgement', 'Working with others without permission and presenting it as independent work', 'Failing to put a quotation in quotation marks', 'Giving wrong information about the source of a quotation', 'Resubmitting work already submitted elsewhere'];
  const WHEN = ['Direct quotes', 'Facts, figures, ideas and theories', 'Statistics and studies', 'Interpretations', 'Paraphrases — information in your own words', 'Figures, tables, equations, source code and hardware details taken from others'];
  const STYLES = [['IEEE', 'Numeric [1] in order of first citation; list in citation order; recommended for engineering and computing'], ['Harvard', 'Author–date (Smith, 2003); list alphabetical; most common overall'], ['APA', 'A variation of the author–date style']];
  VCS.citeref = { statementType, STATEMENTS, REFS, ieee, harvard, inText, harvardCite, numberCitations, TEXT_ORDER, compress, harvardOrder, bibtex, PLAGIARISM, WHEN, STYLES };

  VCS.defineTopic('citations-referencing', {
    tagline: 'Every idea that is not obvious and not yours needs a <b>citation</b> in the text and a full <b>reference</b> at the end — <b>IEEE</b> numbers sources in order of appearance, <b>Harvard</b> uses author and year — and <b>BibTeX</b> with LaTeX keeps them consistent.',
    A: {
      what: 'Citing is a big deal. Statements in a paper are of three types: the obvious (the sky is blue; 1 + 1 = 2), the “we did it” (our experiment shows…; therefore we observe X > Y) and the “they did it” (Smith et al. [2] report…; literature [2, 4, 7] claims A is the same as B). Only the third needs citing — but be careful with the “obvious”: the sky looks blue because of Rayleigh scattering, and 1 + 1 = 2 because of Peano’s axioms, so what is obvious depends on the audience. Plagiarism is presenting the thoughts or work of another as your own. It includes copying or paraphrasing from any source without acknowledgement, using another’s ideas without acknowledgement, working with others without permission and presenting the result as independent work, failing to put a quotation in quotation marks, giving wrong information about a quotation’s source, and resubmitting work already submitted. Digital text makes accidental plagiarism easier, so record the full details of every source when you take notes. Your ideas must be your own; others’ ideas are welcome if thoroughly documented and credited — restating their ideas in paraphrase is not a contribution. A citation marks material where you use it; a reference gives its full identification at the end, uniquely identifying the source. Anything taken from another source must be referenced: quoted text or equations, figures, schematics and tables, source code, and hardware details. Referencing gives credit (and avoids plagiarism), identifies the sources of key ideas, adds information, validates arguments, shows familiarity with the field, contrasts approaches, uses an authority to support your ideas, and directs readers to original sources. Cite direct quotes, facts, figures, ideas and theories, statistics and studies, interpretations, and paraphrases — whether from books, journals, the internet, videos, broadcasts or notes. There are two classes of referencing system: numeric (IEEE) and author–date (Harvard, of which APA is a variation). You may choose, but must be consistent throughout. IEEE, recommended for engineering and computing, numbers citations in order of first appearance; a source keeps the same number throughout; each number is in square brackets on the text line (“This is an IEEE reference [4].”), with punctuation after the bracket. Write “In [3] it was found…”, not “In reference [3]…”; authors may be named for readability (“Clark et al. [3] demonstrated…”, using et al. from three authors); several sources are [1], [2], [6] or [1, 2, 6], and a run is [6]–[15]; citations are plain font, not superscript or italics; cite on first use in a paragraph rather than after every sentence; and IEEE requires going to and citing the original source rather than a secondary one. The IEEE reference list is in citation order. Harvard cites (Surname, year, p. x) in the text and lists references alphabetically. A direct quotation reproduces text word for word in quotation marks, with square brackets for changes — use sparingly; paraphrasing rewrites another’s ideas in your own words without changing the meaning, showing understanding; summarising is a more compact paraphrase of the main points in the same order; and synthesis combines several sources in one statement (“driving speed is stable over time [1, 2] but differs with age [3], gender [4] and personality [5]”). Reference formats differ by type — book, journal article, conference paper, book chapter, internet document, online video — each with fixed elements and punctuation. LaTeX (“lay-tech”) is a document preparation system for high-quality typesetting: a markup language where commands describe what text is, not how it looks, with predefined layouts for IEEE, ACM, Springer and university thesis templates, easy mathematics, and automatic cross-references, contents, footnotes and bibliographies. A document has a preamble (document class and packages), front matter (title and authors), the body, and back matter (the bibliography). Editors include TeXstudio (cross-platform, open source, good for large projects) and Overleaf (web-based, with collaboration, comments, tracked changes, sharing by URL and bibliography search). BibTeX stores each reference once as an entry with a key; \\cite{key} in the text produces the right number or author–date form and the reference list in the chosen style automatically — reference managers export these entries.',
      why: 'Unacknowledged use of others’ work is academic misconduct, and inconsistent references signal careless research; correct citation earns trust and lets readers follow your evidence.',
      problem: 'Credit every source correctly and consistently so readers can verify and follow your evidence.',
      where: 'Every assignment, report, thesis and paper; code and figures borrowed from others.',
      happens: 'Read and note full source details → decide what needs citing → quote, paraphrase or summarise → cite in text → reference list in one style (via BibTeX).',
      model: '<b>A museum label:</b> every exhibit you borrow carries a small label in the gallery (citation) and a full entry in the catalogue (reference) — exhibits you made yourself need no label.',
      outcomes: ['Distinguish the three types of statement.', 'Define and avoid plagiarism.', 'Decide when to cite.', 'Use IEEE and Harvard styles for citations and references.', 'Quote, paraphrase and summarise; manage references with LaTeX and BibTeX.']
    },
    B: {
      title: 'Referencing a literature review',
      story: 'A student cites Zobel’s book first, then Keshav’s paper, Zobel again, a four-author conference paper by Guzmán et al., and Keshav again. In IEEE these become [1], [2], [1], [3], [2] — Zobel keeps number 1 — and her list follows that order. Switching to Harvard, the same citations read (Zobel, 2014), (Keshav, 2007) and (Guzmán et al., 2014), and the list becomes alphabetical: Guzmán, Keshav, Zobel. Because she stored the three sources as BibTeX entries, changing style is one line in LaTeX.',
      life: [['🏛️', 'Museum labels', 'Citation and catalogue.'], ['🎵', 'Sampling a song', 'Credit the original.'], ['📸', 'Photo credits', 'Figures need sources.'], ['🧾', 'Receipts', 'Proof of where it came from.'], ['📚', 'Library catalogue', 'Reference list.']],
      tech: [['LaTeX', 'Typesetting', ''], ['BibTeX / BibLaTeX', 'Reference entries', ''], ['Overleaf', 'Online collaboration', ''], ['Zotero / Mendeley', 'Reference managers', '']],
      map: [['Gallery label', 'In-text citation', ''], ['Catalogue entry', 'Reference', ''], ['Own exhibit', '“We did it”', ''], ['Borrowed exhibit', '“They did it”', '']],
      reality: 'A study of a single foundation’s output found 52 journals using 33 different reference styles — which is why style files, not hand formatting, do the work today.'
    },
    C: {
      intro: 'Cite where you use it; reference it fully once; keep one style.',
      math: `<div class="formula">IEEE: number = order of first citation; same source → same number; list in citation order</div>
        <div class="formula">Harvard: (Surname, year, p.) — “et al.” from 3 authors; list alphabetical</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From source to reference list', desc: 'Note the source, decide whether to cite, quote/paraphrase/summarise, cite in text, reference list via BibTeX.',
        nodes: [['n', 10, 70, 170, 60, 'Note source', 'full details', 'slate'], ['d', 220, 70, 170, 60, 'Cite?', 'they did it', 'amber'], ['q', 430, 10, 170, 50, 'Quote', '“…”', 'blue'], ['p', 430, 74, 170, 50, 'Paraphrase', 'own words', 'purple'], ['s', 430, 138, 170, 50, 'Summarise', 'compact', 'green'], ['c', 650, 70, 190, 60, 'In-text citation', '[1] or (Name, year)', 'red'], ['r', 880, 70, 200, 60, 'Reference list', 'BibTeX style', 'slate']],
        edges: [['n', 'd', ''], ['d', 'q', ''], ['d', 'p', ''], ['d', 's', ''], ['q', 'c', ''], ['p', 'c', ''], ['s', 'c', ''], ['c', 'r', '']]
      },
      legend: [['amber', 'Decide'], ['blue', 'Quote'], ['purple', 'Paraphrase'], ['green', 'Summarise'], ['red', 'Cite']]
    },
    D: {
      intro: 'Classify statements, number citations in IEEE order, compress ranges, format references in IEEE and Harvard, and generate BibTeX.',
      whatif: 'Cite Guzmán et al. first: how do all the numbers change?',
      reality: 'Real style files handle dozens of edge cases (editors, DOIs, access dates); the formatter here covers three source types.'
    },
    E: [
      ['Statement types', 'Obvious, we did it, they did it.', 'Know what to cite.', 'Audience', 'Sentence', 'Type', 'Plagiarism.'],
      ['Plagiarism', 'Others’ work as your own.', 'Integrity.', 'Quotation marks', 'Notes', 'Credit', 'When.'],
      ['When to cite', 'Quotes, facts, ideas, data, paraphrases, figures, code.', 'Completeness.', 'Original source', 'Material', 'Citation', 'Styles.'],
      ['IEEE vs Harvard', 'Numeric vs author–date.', 'Consistency.', 'Order', 'Citations', 'List', 'Use.'],
      ['Quote, paraphrase, summarise', 'Exact, own words, compact.', 'Use sources well.', 'Meaning kept', 'Source', 'Text', 'Tools.'],
      ['LaTeX and BibTeX', 'Entries and \\cite.', 'Automatic style.', 'Overleaf', 'Entries', 'Bibliography', 'Done.']
    ],
    F: [
      { term: 'Citation', alias: ['citation', 'in-text citation', 'cite'], def: 'A mark in the text where a source is used.', purpose: 'Credit and traceability.', how: '[1] or (Surname, year).', example: 'Clark et al. [3] demonstrated…', related: 'Reference', deep: '<p>Cite on first use in a paragraph.</p>' },
      { term: 'Reference', alias: ['reference', 'reference list', 'bibliography'], def: 'The full identification of a source at the end.', purpose: 'Let readers find it.', how: 'Style-specific elements.', example: 'J. Zobel, Writing for Computer Science…', related: 'Citation', deep: '<p>“References” vs “Bibliography” by convention.</p>' },
      { term: 'Plagiarism', alias: ['plagiarism', 'academic misconduct'], def: 'Presenting others’ thoughts or work as your own.', purpose: 'Avoid misconduct.', how: 'Acknowledge, quote, record sources.', example: 'Paraphrase without citation.', related: 'Citation', deep: '<p>Also self-resubmission.</p>' },
      { term: 'IEEE style', alias: ['ieee', 'ieee style', 'numeric referencing'], def: 'Numeric citations in order of first appearance.', purpose: 'Engineering and computing.', how: '[n]; list in citation order.', example: '[6]–[15].', related: 'Harvard', deep: '<p>Cite the original, not secondary.</p>' },
      { term: 'Harvard style', alias: ['harvard', 'harvard style', 'author-date', 'apa'], def: 'Author–date citations with an alphabetical list.', purpose: 'Most common overall.', how: '(Smith, 2003, p. 2).', example: '(Guzmán et al., 2014).', related: 'IEEE', deep: '<p>APA is a variation.</p>' },
      { term: 'Quote, paraphrase, summary', alias: ['direct quotation', 'paraphrase', 'paraphrasing', 'summarising', 'summarizing'], def: 'Exact words; own words; compact own words.', purpose: 'Use sources appropriately.', how: 'Quotes in “ ”; keep meaning.', example: 'Einstein paraphrase.', related: 'Synthesis', deep: '<p>All need citation.</p>' },
      { term: 'LaTeX and BibTeX', alias: ['latex', 'bibtex', 'overleaf', 'texstudio'], def: 'A typesetting system and its reference database.', purpose: 'Consistent, automatic formatting.', how: '\\cite{key}; style files.', example: 'IEEEtran template.', related: 'Reference managers', deep: '<p>Describe what, not how it looks.</p>' }
    ],
    G: function () {
      const R = VCS.citeref, st = R.STATEMENTS.map(R.statementType), nb = R.numberCitations(R.TEXT_ORDER), ie = R.REFS.map(r => R.ieee(r, nb.map[r.key])), hv = R.harvardOrder(R.REFS).map(r => r.authors[0][1]), cp = R.compress([6, 7, 8, 9, 10, 11, 12, 13, 14, 15]), cp2 = R.compress([1, 2, 6, 3, 9, 10]), hc = R.harvardCite(R.REFS[2]), bt = R.bibtex(R.REFS[0]);
      return {
        intro: 'Number, compress, format.',
        steps: [
          ['Statement types', `<div class="calc">${R.STATEMENTS.map((s, k) => `${s} → ${st[k]}`).join('\n')}</div>`],
          ['IEEE numbering', `<div class="calc">${R.TEXT_ORDER.join(', ')} → [${nb.seq.join('], [')}]</div>`],
          ['Compress', `<div class="calc">6…15 → ${cp} · {1, 2, 3, 6, 9, 10} → ${cp2}</div>`],
          ['Harvard', `<div class="calc">${hc} · list order: ${hv.join(', ')}</div>`],
          ['BibTeX', `<div class="calc">${bt}</div>`]
        ],
        result: `<p>Zobel is [1] wherever it appears; Harvard lists ${hv.join(', ')}.</p>`,
        interpret: 'Store each source once and let the style decide numbers, names and order.',
        tryit: ['Compress [4, 5, 6, 7, 9].', `<div class="calc"><span class="hl">${R.compress([4, 5, 6, 7, 9])}</span></div>`],
        verify: { st, nb, cp, cp2, hv, hc, c5: R.compress([4, 5, 6, 7, 9]), ie, harv: R.harvard(R.REFS[1]) }
      };
    },
    H: {
      tables: [
        { title: 'Referencing styles', head: ['Style', 'How'], rows: VCS.citeref.STYLES },
        { title: 'Quote, paraphrase, summary', head: ['Type', 'What', 'Rule'], rows: [['Direct quotation', 'Exact words', 'In “ ”; [brackets] for changes; use sparingly'], ['Paraphrase', 'Own words', 'Keep the meaning and important ideas'], ['Summary', 'Compact paraphrase', 'Main points, same order'], ['Synthesis', 'Several sources at once', 'Group citations by claim']] }
      ],
      choose: { options: ['Direct quotation', 'Paraphrase', 'Summary'], questions: [['A famous definition whose exact wording matters', [3, 0, 0], [1, 0, 0], 'Quote.'], ['Explaining a method in your own words', [0, 3, 1], [0, 1, 0], 'Paraphrase.'], ['A paper’s main finding in one sentence', [0, 1, 3], [0, 0, 1], 'Summarise.']] }
    },
    I: {
      adv: [['Integrity', 'Avoids plagiarism.'], ['Credibility', 'Evidence is traceable.'], ['Consistency', 'Style files.'], ['Reader help', 'Leads to originals.']],
      dis: [['Effort', 'Recording every detail.'], ['Many styles', 'Different rules.'], ['Over-citation', 'Bundles of references hide your own argument.']],
      lim: [['“Obvious” is relative', 'Depends on audience.'], ['Tools need clean data', 'Garbage entries in, garbage out.'], ['Secondary sources', 'IEEE wants originals.']],
      apps: [['Assignments', ''], ['Theses', ''], ['Papers', ''], ['Technical reports', '']]
    },
    J: {
      defs: [['Plagiarism', `${kw('Presenting the thoughts or works of another as one’s own')}.`], ['Citation vs reference', `A ${kw('mark in the text')} vs the ${kw('full identification')} at the end.`], ['IEEE style', `${kw('Numeric')} citations in order of first appearance.`]],
      two: [['Three types of statement?', `<p>${kw('Obvious, we did it, they did it')}.</p>`], ['IEEE vs Harvard list order?', '<p>Citation order vs alphabetical.</p>'], ['Two LaTeX editors?', '<p>TeXstudio and Overleaf.</p>']],
      five: [['What counts as plagiarism?', '<p>Six forms.</p>'], ['Explain IEEE in-text citation rules.', '<p>Numbers, brackets, same number, ranges, et al., original source.</p>']],
      ten: [['Explain why and how to reference sources in a technical report, comparing IEEE and Harvard and describing tool support.', '<p>Purpose, when, styles, quote/paraphrase/summary, LaTeX/BibTeX.</p>']],
      numerical: [['Citation order B, A, B, C: IEEE numbers?', '<div class="calc"><span class="hl">[1], [2], [1], [3]</span></div>'], ['Compress [3, 4, 5, 8]', '<div class="calc"><span class="hl">[3]–[5], [8]</span></div>']],
      marks: '<ul class="mb-0"><li>Plagiarism and when to cite: 3.</li><li>Styles: 4.</li><li>Quote/paraphrase and tools: 3.</li></ul>',
      keywords: ['obvious', 'we did it', 'they did it', 'plagiarism', 'citation', 'reference', 'IEEE', 'Harvard', 'APA', 'et al.', 'direct quotation', 'paraphrase', 'summary', 'LaTeX', 'BibTeX', 'Overleaf']
    },
    K: [
      { t: 'mcq', q: 'Which statement needs a citation?', o: ['Smith et al. report that caching halves latency.', 'Our results show X > Y.', 'Water is wet.', 'In this paper we propose a method.'], a: 0, why: 'They did it.', no: [null, 'We did it.', 'Obvious.', 'We did it.'] },
      { t: 'tf', q: 'True or false: in IEEE style, references are listed alphabetically.', a: false, why: 'Citation order.' },
      { t: 'mcq', q: 'Which is plagiarism?', o: ['Paraphrasing a source without acknowledgement', 'Quoting with quotation marks and a citation', 'Citing the original source', 'Summarising with a citation'], a: 0, why: 'No acknowledgement.', no: [null, 'Correct practice.', 'Correct.', 'Correct.'] },
      { t: 'order', q: 'Order the steps to reference a source.', o: ['Record full source details while reading', 'Decide whether it needs citing', 'Quote, paraphrase or summarise it', 'Cite it in the text', 'Add it to the reference list'], why: 'Workflow.' },
      { t: 'match', q: 'Match the style to its feature.', o: [['IEEE', 'Numbers in order of first appearance'], ['Harvard', 'Author and year in the text'], ['APA', 'A variation of author–date']], why: 'Styles.' },
      { t: 'fill', q: 'In LaTeX, the command to cite a reference by key is \\____{key}.', a: ['cite'], why: 'BibTeX.' },
      { t: 'num', q: 'Sources cited in order Zobel, Keshav, Zobel, Guzmán. What IEEE number does Guzmán get?', a: 3, tol: 0, why: 'Third new source.' },
      { t: 'mcq', q: 'In IEEE in-text style, which is correct?', o: ['“In [3] it was found…”', '“In reference [3]…”', '“In ³ it was found…”', '“In (Clark, 2003)…”'], a: 0, why: 'Rules.', no: [null, 'Avoid “reference”.', 'No superscript.', 'Harvard.'] },
      { t: 'scn', q: 'You read a claim in a review that cites an original study. IEEE requires you to…', o: ['Find and cite the original study', 'Cite only the review as the source', 'Cite neither', 'Copy the review’s wording'], a: 0, why: 'Original source.', no: [null, 'Secondary.', 'Plagiarism risk.', 'Plagiarism.'] },
      { t: 'mcq', q: 'Paraphrasing means…', o: ['Rewriting another’s ideas in your own words without changing the meaning', 'Copying exact words', 'Changing the meaning', 'Avoiding citation'], a: 0, why: 'Definition.', no: [null, 'Quotation.', 'Wrong.', 'Still cite.'] }
    ],
    L: { scenario: 'Explain how and why to cite and reference sources in a technical report.', model: '<p>“Only <b>they-did-it</b> statements — not obvious or <b>we-did-it</b> ones — need citing, though “obvious” depends on the audience. <b>Plagiarism</b>, presenting others’ work as one’s own (unacknowledged copying or paraphrasing, missing quotation marks, wrong sources, resubmission), is avoided by recording sources and crediting them. A <b>citation</b> marks use in the text; a <b>reference</b> identifies the source fully. I cite quotes, facts, ideas, statistics, interpretations, <b>paraphrases</b>, figures and code. In <b>IEEE</b> citations are numbered [n] by first appearance, a source keeps its number, runs are [6]–[15], and the list is in citation order; in <b>Harvard</b> they are (Surname, year) with an alphabetical list — one style, consistently. I quote sparingly, paraphrase and <b>summarise</b> faithfully, and manage references as <b>BibTeX</b> entries cited with \\cite in <b>LaTeX</b> on Overleaf or TeXstudio.”</p>', checklist: ['Statement types', 'Plagiarism', 'Citation vs reference', 'When to cite', 'IEEE rules', 'Harvard rules', 'Consistency', 'Quote', 'Paraphrase', 'Summary', 'LaTeX', 'BibTeX'] },
    M: {
      myths: [['Paraphrasing removes the need to cite.', 'Still cite.', ''], ['Citing the review is enough.', 'Cite the original (IEEE).', ''], ['Mixing styles is fine.', 'Be consistent.', ''], ['Only text needs credit.', 'Figures and code too.', ''], ['LaTeX is for maths only.', 'Any document.', '']],
      sheet: { def: 'Credit every borrowed idea in the text and in a full reference list.', flow: 'note → decide → quote/paraphrase/summarise → cite → reference (BibTeX)', points: ['Obvious / we / they.', 'Six forms of plagiarism.', 'IEEE [n] by first use.', 'Harvard (Name, year), alphabetical.', '\\cite{key}.'], keywords: ['plagiarism', 'IEEE', 'Harvard', 'BibTeX'], formula: '[1, 2, 3, 6] → [1]–[3], [6]' }
    }
  });
})();
