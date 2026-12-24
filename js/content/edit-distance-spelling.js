/* VisualCS content — minimum edit distance and spelling correction: insertions, deletions and substitutions, the Levenshtein dynamic program (substitution cost 1 or 2), backtrace and alignment, Damerau transpositions, non-word vs real-word errors, candidate generation within one edit, and the noisy channel model ŵ = argmax P(x|w)·P(w) with confusion-matrix channel probabilities (the “acress” example) (sections A–M). Simulation: js/viz/edit-distance-spelling.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('edit-distance-spelling', {
    tagline: 'How far is <b>intention</b> from <b>execution</b>? Fill a table where each cell is the cheapest way to turn one prefix into another. The same distance powers spelling correction, where the <b>noisy channel</b> picks the candidate w with the highest P(typo | w)·P(w).',
    A: {
      what: '<p>The <b>minimum edit distance</b> between two strings is the smallest number of edits that turn one into the other. The edits are <b>insertion</b>, <b>deletion</b> and <b>substitution</b>. With all three costing 1 it is the <b>Levenshtein distance</b>. A common textbook variant charges 2 for a substitution, because a substitution is a deletion plus an insertion. <b>Dynamic programming</b> computes it: D[i][j] is the distance between the first i characters of the source and the first j of the target.</p><ul><li>D[i][0] = i and D[0][j] = j.</li><li>D[i][j] = min(D[i−1][j] + 1, D[i][j−1] + 1, D[i−1][j−1] + (0 if the characters match, else the substitution cost)).</li></ul><p>A <b>backtrace</b> pointer in each cell recovers an <b>alignment</b> that shows which edits were made. Allowing a swap of two adjacent letters as a single edit gives the <b>Damerau–Levenshtein</b> distance.</p><p><b>Spelling correction</b> uses the distance to generate <b>candidates</b>: about 80% of errors are within one edit of the intended word. A <b>non-word error</b> (graffe) is caught by a dictionary lookup. A <b>real-word error</b> (“a piece of cake” typed as “a peace of cake”) needs context, such as an n-gram language model. The <b>noisy channel model</b> treats the typo x as the intended word w passed through a noisy channel. It picks ŵ = argmax_w P(x | w)·P(w). The <b>prior</b> P(w) comes from word frequencies, and the <b>channel model</b> P(x | w) from confusion matrices of insertions, deletions, substitutions and transpositions counted in real typing errors.</p>',
      why: 'Edit distance is the measure behind spell checkers, fuzzy search, DNA alignment, plagiarism and OCR post-correction, and evaluation metrics such as word error rate in speech recognition.',
      problem: 'Measure how different two strings are, and turn a misspelling into the word the writer most likely meant.',
      where: 'Spell checkers and autocorrect, search suggestions (“did you mean”), speech recognition word error rate, bioinformatics sequence alignment, record linkage.',
      happens: 'Detect the error → generate candidates within edit distance 1–2 → score each by channel probability × prior → (for real words, add context) → choose the best.',
      model: '<b>Editing a manuscript with a red pen:</b> you may cross a letter out, write one in or overwrite one. The edit distance is the fewest marks needed. The noisy channel asks which intended word, smudged by a careless typist, most probably produced the page you see.',
      outcomes: ['Fill the edit-distance table and read the distance.', 'Recover an alignment by backtrace.', 'Explain substitution cost 1 vs 2 and transpositions.', 'Distinguish non-word and real-word errors.', 'Generate one-edit candidates and classify the edit.', 'Rank candidates with the noisy channel model.']
    },
    B: {
      title: 'Why “acress” became “across”',
      story: 'A word processor sees the non-word “acress”. It generates every dictionary word one edit away: actress (a t was deleted), cress (an a was inserted), caress (ca was transposed to ac), access (a c was typed as r), across (an o was typed as e) and acres (an s was inserted). Which one did the writer mean? The channel probabilities come from a corpus of real typos: dropping a t after a c is common, typing r for c is rare. The priors come from word counts: across is about 13 times more frequent than actress. Multiplying, actress scores 2.7 × 10⁻⁹ and across 2.8 × 10⁻⁹: almost a tie. Across wins narrowly, but in “a stellar and versatile acress whose combination of sass and glamour…” the intended word is clearly actress. The fix was to add context: a bigram language model gives P(versatile actress) far more weight than P(versatile across).',
      life: [['🖊️', 'Red-pen edits', 'Insert, delete, replace.'], ['📱', 'Autocorrect', 'Noisy channel.'], ['🔎', '“Did you mean”', 'Candidates + popularity.'], ['🧬', 'DNA alignment', 'Same DP, other costs.'], ['🎙️', 'Word error rate', 'Edit distance over words.']],
      tech: [['Levenshtein DP', 'O(nm) time', ''], ['Damerau distance', 'Adds transpositions', ''], ['Confusion matrices', 'del, ins, sub, trans counts', ''], ['n-gram context', 'Real-word errors', '']],
      map: [['Manuscript', 'Observed string x', ''], ['What the author meant', 'Intended word w', ''], ['Careless typist', 'Channel P(x | w)', ''], ['How common a word is', 'Prior P(w)', ''], ['Red-pen marks', 'Edits', '']],
      reality: 'Modern keyboards add touch-position models to the channel and neural language models to the prior, but the argmax P(x|w)P(w) structure is the same.'
    },
    C: {
      intro: 'The recurrence, its backtrace and the noisy channel.',
      math: `<div class="formula">D[i][0] = i, D[0][j] = j &nbsp;·&nbsp; D[i][j] = min{ D[i−1][j] + 1 (del), D[i][j−1] + 1 (ins), D[i−1][j−1] + sub(x<sub>i</sub>, y<sub>j</sub>) }</div>
        <div class="formula">sub = 0 if x<sub>i</sub> = y<sub>j</sub>, else 1 (Levenshtein) or 2 &nbsp;·&nbsp; time and space O(nm)</div>
        <div class="formula">ŵ = argmax<sub>w ∈ V</sub> P(x | w) · P(w) &nbsp;·&nbsp; P(x | w) from del[x,y]/count[xy], ins[x,y]/count[x], sub[x,y]/count[y], trans[x,y]/count[xy]</div>`,
      diagram: {
        w: 1100, h: 210, title: 'Noisy-channel spelling correction', desc: 'Candidates within one edit are scored by channel × prior.',
        nodes: [['x', 10, 75, 140, 60, 'Typo x', 'acress', 'red'], ['g', 190, 75, 190, 60, 'Candidates', 'within edit distance 1', 'blue'], ['c', 420, 10, 200, 60, 'Channel P(x | w)', 'confusion matrices', 'purple'], ['p', 420, 140, 200, 60, 'Prior P(w)', 'word frequency', 'purple'], ['s', 660, 75, 190, 60, 'Score', 'P(x|w)·P(w)', 'amber'], ['w', 890, 75, 200, 60, 'Correction ŵ', '+ context for real words', 'green']],
        edges: [['x', 'g', ''], ['g', 'c', ''], ['g', 'p', ''], ['c', 's', ''], ['p', 's', ''], ['s', 'w', 'argmax']]
      },
      legend: [['red', 'Observed'], ['purple', 'Models'], ['green', 'Output']]
    },
    D: {
      intro: 'Type a source and a target word, choose the substitution cost, and watch the table fill row by row, then the backtrace draw the alignment. The last frames score the candidates for “acress” with the noisy channel.',
      whatif: 'With substitution cost 1, what is the distance from intention to execution? With 2?',
      reality: 'Spell checkers prune candidates with tries or symmetric-delete indexes instead of filling a table against every dictionary word.'
    },
    E: [
      ['Edits', 'Insert, delete, substitute.', 'Basic operations.', 'kitten → sitting', 'Two strings', 'Edit list', 'Table.'],
      ['The table', 'D[i][j] for prefixes.', 'Dynamic programming.', 'intention / execution', 'Costs', 'Filled table', 'Backtrace.'],
      ['Backtrace & alignment', 'Follow pointers.', 'Which edits.', 'd s s i s', 'Pointers', 'Alignment', 'Spelling.'],
      ['Spelling errors', 'Non-word vs real-word.', 'Detection.', 'graffe / peace of cake', 'Text', 'Error type', 'Candidates.'],
      ['Candidates', 'One edit away.', 'Generate.', 'acress → 6 words', 'Typo', 'Candidate set', 'Noisy channel.'],
      ['Noisy channel', 'P(x|w)·P(w).', 'Rank.', 'across vs actress', 'Probabilities', 'Best word', 'Done.']
    ],
    F: [
      { term: 'Minimum edit distance', alias: ['edit distance', 'minimum edit distance', 'levenshtein', 'levenshtein distance', 'med'], def: 'The fewest insertions, deletions and substitutions that turn one string into another.', purpose: 'Measure string similarity.', how: 'Dynamic programming over prefixes.', example: 'kitten → sitting = 3.', related: 'Alignment', deep: '<p>With substitution cost 2 it equals the length of both strings minus twice their longest common subsequence.</p>' },
      { term: 'Dynamic-programming table', alias: ['dp table', 'edit distance table', 'recurrence', 'd[i][j]'], def: 'D[i][j] holds the distance between the first i source and first j target characters.', purpose: 'Reuse subproblems.', how: 'Fill row by row with the min of three neighbours.', example: 'intention/execution: D[9][9] = 8 (sub = 2).', related: 'Backtrace', deep: '<p>Only two rows are needed for the distance; the full table is needed for the alignment.</p>' },
      { term: 'Backtrace and alignment', alias: ['backtrace', 'alignment', 'backpointer', 'traceback'], def: 'Pointers recording which neighbour gave each minimum; followed from the corner they spell out an alignment.', purpose: 'Show the edits, not just their number.', how: 'Diagonal = match or substitute; up = delete; left = insert.', example: 'inte*ntion / *execution.', related: 'Edit distance', deep: '<p>Several alignments can have the same cost; ties are broken by a fixed preference order.</p>' },
      { term: 'Damerau–Levenshtein distance', alias: ['damerau', 'transposition', 'damerau-levenshtein'], def: 'Edit distance that also counts swapping two adjacent characters as one edit.', purpose: 'Matches real typing errors.', how: 'Extra case D[i−2][j−2] + 1 when the characters cross.', example: 'caress → acress is one transposition.', related: 'Spelling', deep: '<p>Damerau found that about 80% of misspellings are a single insertion, deletion, substitution or transposition.</p>' },
      { term: 'Non-word and real-word errors', alias: ['non-word error', 'real-word error', 'spelling error', 'error detection'], def: 'A non-word error is not in the dictionary; a real-word error is a valid word used wrongly.', purpose: 'Choose detection method.', how: 'Dictionary lookup vs context models.', example: 'graffe (non-word); peace of cake (real word).', related: 'n-gram language models', deep: '<p>About a quarter to a half of errors are real-word errors, which need a language model.</p>' },
      { term: 'Noisy channel model', alias: ['noisy channel', 'channel model', 'prior', 'p(x|w)', 'bayesian spelling correction'], def: 'Choose ŵ = argmax P(x | w)·P(w): the intended word most likely to have produced the typo.', purpose: 'Rank correction candidates.', how: 'Channel from confusion matrices, prior from frequencies.', example: 'acress → across (2.8 × 10⁻⁹) just beats actress (2.7 × 10⁻⁹).', related: 'Bayes’ rule', deep: '<p>The same model underlies speech recognition and statistical machine translation.</p>' },
      { term: 'Confusion matrix (spelling)', alias: ['confusion matrix', 'del[x,y]', 'ins[x,y]', 'sub[x,y]', 'trans[x,y]', 'kernighan'], def: 'Counts of each specific edit (e.g. typing e for o) in a corpus of errors.', purpose: 'Estimate P(x | w).', how: 'Divide by how often the context characters occur.', example: 'sub[e,o] / count[o].', related: 'Noisy channel', deep: '<p>Kernighan, Church and Gale estimated these from news-wire typos; keyboard adjacency explains many substitutions.</p>' }
    ],
    G: function () {
      const N = VCS.nlp, a = N.editDistance('intention', 'execution', 2), b = N.editDistance('intention', 'execution', 1), k = N.editDistance('kitten', 'sitting', 1);
      const nc = N.noisyChannel('acress', N.DATA.acress), rows = nc.rows.slice().sort((x, y) => y.score - x.score);
      const al = ops => `${ops.map(o => o.a).join(' ')}<br>${ops.map(o => o.b).join(' ')}<br>${ops.map(o => ({ match: ' ', sub: 's', del: 'd', ins: 'i' })[o.op]).join(' ')}`;
      return {
        intro: 'Edit distances for two textbook pairs and noisy-channel scores for “acress”.',
        steps: [
          ['intention → execution, substitution 2', `<div class="calc">D[9][9] = ${a.dist}<br>${al(a.ops)}</div>`],
          ['Same pair, substitution 1', `<div class="calc">distance ${b.dist}</div>`],
          ['kitten → sitting (Levenshtein)', `<div class="calc">distance ${k.dist}: ${k.ops.filter(o => o.op !== 'match').map(o => `${o.op} ${o.a}→${o.b}`).join(', ')}</div>`],
          ['Candidates for acress', `<div class="calc">${nc.rows.map(r => `${r.w}: ${r.edit.type} (${r.edit.detail})`).join('<br>')}</div>`],
          ['Noisy channel scores × 10⁹', `<div class="calc">${rows.map(r => `${r.w}: ${(r.pxw).toExponential(2)} × ${(r.pw).toExponential(2)} = ${(r.score * 1e9).toFixed(4)} (${(100 * r.post).toFixed(1)}%)`).join('<br>')}</div>`]
        ],
        result: `<p>The table gives ${a.dist} with substitution cost 2 and ${b.dist} with cost 1. For acress the noisy channel picks <b>${nc.best.w}</b>, with actress a close second.</p>`,
        interpret: 'Edit distance alone ties all six candidates at one edit. The channel and the prior break the tie, and context is still needed when two candidates are this close.',
        tryit: ['Edit distance (Levenshtein) from “sunday” to “saturday”?', '<div class="calc"><span class="hl">3</span> (insert a, insert t, substitute n → r)</div>'],
        verify: { a: a.dist, b: b.dist, k: k.dist, row: a.D[9], cand: nc.rows.map(r => [r.w, r.edit.type, +(r.score * 1e9).toFixed(4)]), best: nc.best.w }
      };
    },
    H: {
      tables: [
        { title: 'Edit operations', head: ['Operation', 'Table move', 'Example', 'Typo name'], rows: [['Insertion', '← left', 'acres → acress', 'extra letter'], ['Deletion', '↑ up', 'actress → acress', 'missing letter'], ['Substitution', '↖ diagonal, mismatch', 'across → acress', 'wrong letter'], ['Match', '↖ diagonal, cost 0', 'a = a', '—'], ['Transposition (Damerau)', '↖↖ two back', 'caress → acress', 'swapped letters']] },
        { title: 'Error types', head: ['', 'Non-word error', 'Real-word error'], rows: [['Example', 'graffe', 'peace of cake'], ['Detection', 'Not in dictionary', 'Needs context'], ['Correction', 'Candidates + noisy channel', 'Candidates for every word + language model']] }
      ],
      choose: { options: ['Dictionary lookup', 'Noisy channel ranking', 'Language-model context'], questions: [['Detect “recieve” as an error', [3, 0, 0], [1, 0, 0], 'Non-word.'], ['Pick between actress and across for “acress”', [0, 3, 1], [0, 1, 0], 'Channel × prior.'], ['Fix “I want too go”', [0, 1, 3], [0, 0, 1], 'Real-word error.']] }
    },
    I: {
      adv: [['Exact and simple', 'Polynomial DP.'], ['Alignment for free', 'Backtrace shows edits.'], ['Principled ranking', 'Bayes’ rule.'], ['General', 'Characters, words or DNA.']],
      dis: [['O(nm) per pair', 'Slow against a whole dictionary.'], ['Uniform costs', 'Ignore keyboard layout unless weighted.'], ['Needs error data', 'Confusion matrices must be counted.']],
      lim: [['Real-word errors', 'Distance cannot see them.'], ['Phonetic errors', 'fone for phone is two edits.'], ['Close ties', 'Context required.']],
      apps: [['Spell checking', ''], ['Search query correction', ''], ['Speech recognition WER', ''], ['Sequence alignment', '']]
    },
    J: {
      defs: [['Edit distance', `The ${kw('minimum number of edits')} turning one string into another.`], ['Noisy channel', `${kw('ŵ = argmax P(x | w) P(w)')}.`], ['Real-word error', `A ${kw('valid word')} used in the wrong place.`]],
      two: [['What three operations does Levenshtein distance allow?', '<p>Insertion, deletion, substitution.</p>'], ['What does the prior P(w) model?', '<p>How common the intended word is.</p>'], ['Why charge 2 for a substitution?', '<p>It equals a deletion plus an insertion.</p>']],
      five: [['Compute the edit distance from intention to execution (sub = 2) and give an alignment.', '<p>8; inte*ntion / *execution with d s s i s.</p>'], ['Explain how the noisy channel corrects “acress”.', '<p>Candidates within 1 edit, score P(x|w)P(w), across ≈ actress, use context.</p>']],
      ten: [['Describe minimum edit distance with its dynamic program and backtrace, and explain how it is used in noisy-channel spelling correction for non-word and real-word errors.', '<p>Full answer.</p>']],
      numerical: [['Levenshtein distance kitten → sitting?', '<div class="calc"><span class="hl">3</span></div>'], ['intention → execution with substitution cost 1?', '<div class="calc"><span class="hl">5</span></div>'], ['P(x|w) = 0.0001, P(w) = 0.002: score?', '<div class="calc"><span class="hl">2 × 10⁻⁷</span></div>']],
      marks: '<ul class="mb-0"><li>Recurrence and table: 4.</li><li>Backtrace: 2.</li><li>Noisy channel: 4.</li></ul>',
      keywords: ['edit distance', 'Levenshtein', 'insertion', 'deletion', 'substitution', 'dynamic programming', 'backtrace', 'alignment', 'Damerau', 'transposition', 'non-word error', 'real-word error', 'candidate generation', 'noisy channel', 'channel model', 'prior', 'confusion matrix', 'argmax']
    },
    K: [
      { t: 'num', q: 'Levenshtein distance (all costs 1) from “cat” to “cut”?', a: 1, tol: 0, why: 'One substitution.' },
      { t: 'num', q: 'Edit distance from “intention” to “execution” with substitution cost 2?', a: 8, tol: 0, why: 'Textbook value.' },
      { t: 'num', q: 'Levenshtein distance from “kitten” to “sitting”?', a: 3, tol: 0, why: 'k→s, e→i, insert g.' },
      { t: 'mcq', q: 'In the table, a move from D[i−1][j] to D[i][j] means…', o: ['Delete the i-th source character', 'Insert the j-th target character', 'Substitute', 'Match'], a: 0, why: 'Up = deletion.', no: [null, 'That is from the left.', 'That is diagonal.', 'Diagonal with cost 0.'] },
      { t: 'tf', q: 'True or false: a dictionary lookup can detect real-word errors.', a: false, why: 'The word is in the dictionary.' },
      { t: 'mcq', q: 'The noisy channel chooses the correction that maximises…', o: ['P(x | w)·P(w)', 'P(w | x)·P(x)', 'Edit distance', 'P(x)'], a: 0, why: 'Bayes with P(x) constant.', no: [null, 'P(x) is the same for all w.', 'Minimised, and not enough.', 'Constant.'] },
      { t: 'mcq', q: '“caress” → “acress” is which single edit?', o: ['Transposition', 'Substitution', 'Insertion', 'Deletion'], a: 0, why: 'ca swapped to ac.', no: [null, 'Two substitutions in plain Levenshtein.', 'Same length.', 'Same length.'] },
      { t: 'fill', q: 'About ____ % of spelling errors are within one edit of the intended word.', a: ['80'], why: 'Damerau’s finding.' },
      { t: 'match', q: 'Match the noisy-channel part.', o: [['P(w)', 'Prior from word frequency'], ['P(x | w)', 'Channel from confusion matrices'], ['Candidates', 'Words within edit distance 1'], ['Context', 'Language model for real-word errors']], why: 'Components.' },
      { t: 'order', q: 'Order spelling correction of a non-word.', o: ['Detect the word is not in the dictionary', 'Generate candidates within one edit', 'Look up the channel probability of each edit', 'Multiply by the prior', 'Choose the highest score'], why: 'Pipeline.' },
      { t: 'scn', q: 'Your corrector maps “versatile acress” to “across”. What improves it most?', o: ['Add a bigram language model for context', 'Raise the substitution cost', 'Allow edit distance 3', 'Remove the prior'], a: 0, why: 'Context favours actress.', no: [null, 'Channel is not the problem.', 'More candidates do not help.', 'The prior is useful.'] }
    ],
    L: { scenario: 'Explain how a spell checker corrects “acress”.', model: '<p>“The <b>minimum edit distance</b> is computed by dynamic programming: D[i][0] = i, D[0][j] = j and D[i][j] = min of a deletion from above, an insertion from the left, or a substitution or match on the diagonal. A <b>backtrace</b> gives the alignment, for example intention → execution costs 8 with substitution cost 2. ‘acress’ is a <b>non-word error</b>. The checker generates candidates within one edit: actress, cress, caress, access, across and acres. The <b>noisy channel</b> chooses ŵ = argmax P(x | w)·P(w). P(x | w) comes from <b>confusion matrices</b> of real typos, and P(w) from word counts. Across scores 2.8 × 10⁻⁹ and actress 2.7 × 10⁻⁹, so across wins narrowly. Context from a <b>language model</b> should decide, and it is essential for <b>real-word errors</b> such as ‘peace of cake’.”</p>', checklist: ['Three edits', 'Recurrence', 'Backtrace', 'Non-word vs real-word', 'Candidates', 'Channel × prior', 'Context'] },
    M: {
      myths: [['Edit distance has one fixed substitution cost.', 'Cost 1 and cost 2 are both used.', ''], ['The closest word is always right.', 'Six candidates tie at distance 1.', ''], ['Spell checkers catch every error.', 'Real-word errors pass lookup.', ''], ['The noisy channel needs P(x).', 'It is constant over candidates.', ''], ['The DP needs the full table for the distance.', 'Two rows suffice; the table is for the alignment.', '']],
      sheet: { def: 'Fewest edits between strings; noisy channel picks the likeliest intended word.', flow: 'detect → candidates → P(x|w)·P(w) → context → choose', points: ['D[i][j] = min(del, ins, sub/match).', 'Backtrace → alignment.', 'Damerau adds transpositions.', 'Non-word vs real-word.', 'Channel from confusion matrices.', 'Prior from frequencies.'], keywords: ['Levenshtein', 'backtrace', 'noisy channel', 'confusion matrix'], formula: 'ŵ = argmax P(x|w) P(w)' }
    }
  });
})();
