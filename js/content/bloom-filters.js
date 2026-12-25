/* VisualCS content — Bloom filters: an m-bit array with k hash functions, insert and membership test, why there are no false negatives but some false positives, the rate (1 − e^{−kn/m})^k, the optimal k = (m/n) ln 2 and bits per key for a target rate, counting filters, and the differential-file application (sections A–M). Simulation: js/viz/bloom-filters.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('bloom-filters', {
    tagline: 'A <b>Bloom filter</b> answers “is x in the set?” using only an <b>m-bit array</b> and <b>k hash functions</b>. Insert sets k bits; a query checks them. A “no” is always right. A “maybe” is wrong with probability about <b>(1 − e<sup>−kn/m</sup>)<sup>k</sup></b>. With about 9.6 bits per key and k = 7, that error is under 1 %.',
    A: {
      what: '<p>A <b>Bloom filter</b> represents a set S of n keys:</p><ul><li>It has m bits, all 0 at first, and k independent hash functions h₁ … h<sub>k</sub>: U → {0, …, m − 1}.</li><li><b>Insert(x)</b> sets bits h₁(x), …, h<sub>k</sub>(x) to 1.</li><li><b>Query(x)</b> answers “maybe in S” if all k bits are 1, and “definitely not” otherwise.</li><li>Keys are never stored, only bits, so the filter is tiny and fast.</li></ul><p><b>Errors:</b></p><ul><li>There are <b>no false negatives</b>: an inserted key’s bits stay 1.</li><li>A <b>false positive</b> happens when other keys have set all of x’s bits.</li><li>After n inserts, a given bit is still 0 with probability (1 − 1/m)<sup>kn</sup> ≈ e<sup>−kn/m</sup>.</li><li>So the false-positive rate is <b>p ≈ (1 − e<sup>−kn/m</sup>)<sup>k</sup></b>.</li></ul><p><b>Design:</b></p><ul><li>For given m and n, the best <b>k = (m/n) ln 2</b>, which leaves about half the bits set.</li><li>For a target p, you need <b>m = −n ln p / (ln 2)²</b>, about 1.44 log₂(1/p) bits per key. That is 9.6 bits for 1 % and 14.4 for 0.1 %.</li><li>Worked: m = 1000 and n = 100 with k = 7 gives p ≈ 0.0082.</li></ul><p><b>Variants:</b></p><ul><li><b>Counting Bloom filters</b> use small counters instead of bits, so they support deletion.</li><li><b>Scalable</b> filters grow by adding layers.</li><li><b>Cuckoo filters</b> store fingerprints and support deletion.</li></ul><p><b>Differential files</b> are the classic application. A large main file is kept unchanged, and updates go to a small <b>differential file</b>. A Bloom filter over the keys of changed records sits in memory. To read record x:</p><ul><li>If the filter says <b>no</b>, read the main file directly. This is the common case, with no diff-file search.</li><li>If it says <b>maybe</b>, search the differential file first and fall back to the main file.</li></ul><p>A false positive costs only one wasted diff-file search. The naive approach searches the differential file on every access.</p><p>Small example: m = 32 bits, k = 3, inserting tree, trie, try, tea, ten and to. That sets 16 bits. “top” is correctly rejected, but “dog” is a <b>false positive</b> because all three of its bits happen to be set.</p>',
      why: 'Bloom filters let systems skip expensive lookups (disk reads, network calls) for keys that are definitely absent, using a few bits per key.',
      problem: 'Test set membership in tiny space, accepting a small, tunable false-positive rate but never a false negative.',
      where: 'LSM-tree databases (Cassandra, RocksDB, HBase) per SSTable, web caches, browser malicious-URL checks, differential files, network routers, spell checkers.',
      happens: 'Insert: hash k times, set bits → query: hash k times, all 1 → maybe (check the real store), any 0 → definitely not.',
      model: '<b>A guest list written as ticks on a grid:</b> each guest ticks k boxes chosen by their name. If any of your boxes is blank, you are certainly not on the list. If all are ticked, you might be, or others might have ticked your boxes for you.',
      outcomes: ['Insert and query a Bloom filter.', 'Explain why there are no false negatives.', 'Compute the false-positive rate.', 'Choose m and k for a target rate.', 'Describe counting filters.', 'Apply Bloom filters to differential files.']
    },
    B: {
      title: 'Skipping the disk for absent keys',
      story: 'A key–value store kept data in many sorted files on disk. A lookup for a missing key used to read every file. Adding a Bloom filter of about 10 bits per key to each file let the store skip any file whose filter said “no”. Only about 1 % of those checks were false alarms. Read latency for missing keys dropped from several disk reads to almost none, at the cost of roughly 1.2 MB of memory per million keys.',
      life: [['✅', 'Ticks on a grid', 'Bits.'], ['🚪', 'Bouncer’s quick check', 'Definitely not.'], ['📒', 'Changes logbook', 'Differential file.'], ['🔑', 'Key ring with many tags', 'k hashes.'], ['🎲', 'Coincidental ticks', 'False positive.']],
      tech: [['RocksDB/Cassandra', 'Per-SSTable filters', ''], ['Browsers', 'Unsafe URL prefilter', ''], ['CDNs', 'One-hit-wonder filtering', ''], ['Databases', 'Bloom joins', '']],
      map: [['Blank box', '0 bit → absent', ''], ['All ticked', 'Maybe present', ''], ['Coincidence', 'False positive', ''], ['Grid size', 'm', '']],
      reality: 'Burton Bloom proposed the structure in 1970 for hyphenation dictionaries, where most words needed no special handling.'
    },
    C: {
      intro: 'Bits, hashes and error rates.',
      math: `<div class="formula">insert: B[h_i(x)] ← 1 for i = 1..k · query: ∧_i B[h_i(x)]</div>
        <div class="formula">p ≈ (1 − e^{−kn/m})^k · k_opt = (m/n) ln 2</div>
        <div class="formula">m = −n ln p / (ln 2)² ≈ 1.44 log₂(1/p) bits per key</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Bloom filter in front of a differential file', desc: 'Skip the diff search when the filter says no.',
        nodes: [['q', 10, 90, 160, 60, 'Read key x', '', 'slate'], ['b', 220, 90, 220, 60, 'Bloom filter', 'k bits all 1?', 'blue'], ['m', 500, 20, 260, 60, 'No → main file', 'definitely unchanged', 'green'], ['d', 500, 160, 260, 60, 'Maybe → diff file', 'search changes first', 'amber'], ['f', 820, 160, 270, 60, 'Not found?', 'false positive → main file', 'red']],
        edges: [['q', 'b', ''], ['b', 'm', 'no'], ['b', 'd', 'maybe'], ['d', 'f', '']]
      },
      legend: [['blue', 'Filter'], ['green', 'Fast path'], ['amber', 'Check changes'], ['red', 'False positive']]
    },
    D: {
      intro: 'Insert words into a 32-bit filter with 3 hash functions and watch their bits light up. Query absent words, which are rejected at the first 0 bit, and find one whose bits are all set: a false positive. Then plot the false-positive rate against k for chosen m and n, and see the minimum at k = (m/n) ln 2. Finally route reads through a differential file. The sliders set bits per key and k.',
      whatif: 'Why can you not delete a key from a plain Bloom filter, and how does a counting filter fix this?',
      reality: 'Real systems use double hashing (h₁ + i·h₂) to get k hash values from two, with negligible loss.'
    },
    E: [
      ['Structure', 'm bits, k hashes.', 'Compact set.', 'm = 32, k = 3', 'Set S', 'Bit array', 'Insert.'],
      ['Insert', 'Set k bits.', 'Add keys.', '6 words → 16 bits', 'x', 'Bits = 1', 'Query.'],
      ['Query', 'All k bits 1?', 'Membership.', '“top” rejected', 'x', 'No / maybe', 'Errors.'],
      ['False positives', '(1 − e^{−kn/m})^k.', 'Error rate.', '“dog” maybe', 'm, n, k', 'p', 'Design.'],
      ['Design', 'k = (m/n) ln 2; m for p.', 'Tune.', '9.6 bits for 1 %', 'n, p', 'm, k', 'Apply.'],
      ['Applications', 'Differential files, LSM trees.', 'Skip work.', 'main vs diff file', 'Lookups', 'Saved I/O', 'Variants.']
    ],
    F: [
      { term: 'Bloom filter', alias: ['bloom filter', 'bloom filters'], def: 'A bit array with k hash functions for approximate membership.', purpose: 'Tiny, fast “definitely not” tests.', how: 'Set/check k bits.', example: 'm = 32, k = 3.', related: 'False positive', deep: '<p>Space is independent of key size.</p>' },
      { term: 'False positive', alias: ['false positive', 'false positive rate', 'fp rate'], def: 'A “maybe” for a key not in the set.', purpose: 'The price of compactness.', how: 'p ≈ (1 − e^{−kn/m})^k.', example: '“dog”.', related: 'Bloom filter', deep: '<p>False negatives never occur in a plain filter.</p>' },
      { term: 'Optimal k', alias: ['optimal k', 'number of hash functions', 'k = m/n ln 2'], def: 'k = (m/n) ln 2 minimises p.', purpose: 'Tune the filter.', how: 'Half the bits end up set.', example: 'm/n = 10 → k ≈ 7.', related: 'False positive', deep: '<p>Then p ≈ 0.6185^{m/n}.</p>' },
      { term: 'Bits per key', alias: ['bits per key', 'bits per element', 'filter size'], def: 'm/n needed for a target p: 1.44 log₂(1/p).', purpose: 'Size the filter.', how: 'm = −n ln p / (ln 2)².', example: '9.6 bits for 1 %.', related: 'Optimal k', deep: '<p>About 44 % above the information-theoretic minimum.</p>' },
      { term: 'Counting Bloom filter', alias: ['counting bloom filter', 'counting filter', 'deletion'], def: 'Uses small counters instead of bits.', purpose: 'Support deletion.', how: 'Increment / decrement k counters.', example: '4-bit counters.', related: 'Bloom filter', deep: '<p>Counter overflow is rare but possible.</p>' },
      { term: 'Differential file', alias: ['differential file', 'diff file', 'change file'], def: 'A small file of updates kept apart from a large main file.', purpose: 'Cheap updates and backups.', how: 'Bloom filter decides whether to search it.', example: 'Filter says no → main file.', related: 'Bloom filter', deep: '<p>Merged into the main file periodically.</p>' },
      { term: 'Cuckoo filter', alias: ['cuckoo filter', 'quotient filter', 'xor filter'], def: 'Fingerprint-based membership filters.', purpose: 'Deletion, better space at low p.', how: 'Cuckoo hashing of fingerprints.', example: 'Network caches.', related: 'Counting Bloom filter', deep: '<p>Often smaller than Bloom filters for p &lt; 3 %.</p>' }
    ],
    G: function () {
      const D = VCS.ads, bits = D.bloom(D.WORDS, 32, 3), set = bits.filter(Boolean).length, q = w => D.bHashes(w, 32, 3);
      return {
        intro: `m = 32 bits, k = 3 hashes; insert ${D.WORDS.join(', ')}.`,
        steps: [
          ['Insert', `<div class="calc">${D.WORDS.map(w => `${w} → bits ${q(w).join(', ')}`).join('<br>')}</div>`],
          ['Filter', `<div class="calc">${bits.join('')} · ${set} of 32 bits set</div>`],
          ['Queries', `<div class="calc">top → bits ${q('top').join(', ')} → ${D.bloomHas(bits, 'top', 3) ? 'maybe' : 'definitely not'} · dog → bits ${q('dog').join(', ')} → ${D.bloomHas(bits, 'dog', 3) ? 'maybe (false positive)' : 'no'}</div>`],
          ['Rate', `<div class="calc">formula (1 − e^{−3·6/32})³ = ${D.fpRate(32, 6, 3).toFixed(4)} · from fill (${set}/32)³ = ${((set / 32) ** 3).toFixed(4)}</div>`],
          ['Sizing', `<div class="calc">m = 1000, n = 100, k = 7 → p = ${D.fpRate(1000, 100, 7).toFixed(4)} · k_opt = ${D.optK(1000, 100).toFixed(2)} · 1 % for 1000 keys needs ${D.bitsFor(1000, 0.01)} bits</div>`]
        ],
        result: '<p>Absent words are usually rejected at a 0 bit; occasionally (here “dog”) all bits collide.</p>',
        interpret: 'A “no” is certain; a “maybe” must be confirmed against the real data.',
        tryit: ['Bits per key for p = 0.1 %?', '<div class="calc">1.44 × log₂(1000) ≈ <span class="hl">14.4</span></div>'],
        verify: { bits: bits.join(''), set, top: D.bloomHas(bits, 'top', 3), dog: D.bloomHas(bits, 'dog', 3), members: D.WORDS.every(w => D.bloomHas(bits, w, 3)), p1: +D.fpRate(1000, 100, 7).toFixed(5), k: +D.optK(1000, 100).toFixed(3), m: D.bitsFor(1000, 0.01) }
      };
    },
    H: {
      tables: [
        { title: 'Bits per key vs false-positive rate (optimal k)', head: ['m/n', 'k', 'p'], rows: [['5', '3', '≈ 9.2 %'], ['8', '6', '≈ 2.2 %'], ['10', '7', '≈ 0.82 %'], ['15', '10', '≈ 0.07 %'], ['20', '14', '≈ 0.007 %']] },
        { title: 'Reading with a differential file', head: ['Filter says', 'Action', 'Cost'], rows: [['No', 'Read main file', '1 search'], ['Maybe, really changed', 'Read diff file', '1 search'], ['Maybe, false positive', 'Diff miss, then main', '2 searches'], ['(Naive, no filter)', 'Always diff then main', '2 searches']] },
        { title: 'Membership filters', head: ['Filter', 'Delete', 'Notes'], rows: [['Bloom', 'No', 'Simplest'], ['Counting Bloom', 'Yes', '4× space'], ['Cuckoo', 'Yes', 'Fingerprints'], ['XOR / ribbon', 'No (static)', 'Smallest']] }
      ],
      choose: { options: ['Bloom filter', 'Hash set', 'Counting Bloom filter'], questions: [['Skip disk reads for absent keys, memory tight, no deletes', [3, 0, 1], [1, 0, 0], 'Bloom.'], ['Must never give a wrong answer', [0, 3, 0], [0, 1, 0], 'Exact set.'], ['Need to remove keys from the filter', [0, 0, 3], [0, 0, 1], 'Counting.']] }
    },
    I: {
      adv: [['Tiny memory', 'Bits per key.'], ['O(k) operations', 'Fast.'], ['No false negatives', 'Safe skipping.'], ['Mergeable', 'OR of filters (same m, k).']],
      dis: [['False positives', 'Must confirm.'], ['No deletion (plain)', 'Use counting.'], ['Cannot list keys', 'No storage.']],
      lim: [['Fixed capacity', 'p rises past n.'], ['Hash quality matters', 'Independence.'], ['Cache misses', 'k random bits.']],
      apps: [['LSM trees', ''], ['Differential files', ''], ['Web caches', ''], ['URL blocklists', '']]
    },
    J: {
      defs: [['Bloom filter', `${kw('m bits')} and ${kw('k hashes')} for membership.`], ['False positive', `“Maybe” for an ${kw('absent')} key.`], ['Differential file', `Separate file of ${kw('changes')} to a main file.`]],
      two: [['Why no false negatives?', '<p>Bits are only ever set.</p>'], ['Optimal k?', '<p>(m/n) ln 2.</p>'], ['Why use a filter with a differential file?', '<p>Skip diff-file searches for unchanged keys.</p>']],
      five: [['With a clear diagram, explain how a Bloom filter is used with differential files and its advantage over the naive mode.', '<p>Diagram in C; one search for most reads.</p>'], ['Derive the false-positive rate.', '<p>(1 − e^{−kn/m})^k.</p>']],
      ten: [['Explain Bloom filters: operations, error analysis, design of m and k, variants, and applications.', '<p>Full answer.</p>']],
      numerical: [['p for m = 1000, n = 100, k = 7?', '<div class="calc"><span class="hl">≈ 0.0082</span></div>'], ['k_opt for m/n = 10?', '<div class="calc"><span class="hl">≈ 6.93</span></div>'], ['Bits for 1 % with 1000 keys?', '<div class="calc"><span class="hl">9586</span></div>']],
      marks: '<ul class="mb-0"><li>Structure: 3.</li><li>Diagram/flow: 4.</li><li>Advantages: 3.</li></ul>',
      keywords: ['Bloom filter', 'bit array', 'hash functions', 'insert', 'query', 'false positive', 'no false negatives', '(1 − e^{−kn/m})^k', 'optimal k', 'bits per key', 'counting Bloom filter', 'differential file', 'main file', 'LSM tree', 'cuckoo filter']
    },
    K: [
      { t: 'num', q: 'Optimal number of hash functions for m/n = 10 bits per key (round to nearest integer)?', a: 7, tol: 0, why: '10 ln 2 ≈ 6.93.' },
      { t: 'num', q: 'False-positive rate for m = 1000, n = 100, k = 7 (4 d.p.)?', a: 0.0082, tol: 0.0002, why: '(1 − e^{−0.7})^7.' },
      { t: 'num', q: 'Approximate bits per key for a 1 % false-positive rate (1 d.p.)?', a: 9.6, tol: 0.1, why: '1.44 log₂ 100.' },
      { t: 'mcq', q: 'A Bloom filter query returns “maybe”. This means…', o: ['the key may be present; confirm against the data', 'the key is certainly present', 'the key is certainly absent', 'the filter is full'], a: 0, why: 'Possible false positive.', no: [null, 'False positives exist.', 'That is a “no”.', 'No.'] },
      { t: 'tf', q: 'True or false: a plain Bloom filter can produce false negatives.', a: false, why: 'Bits never cleared.' },
      { t: 'tf', q: 'True or false: with a differential file, a “no” from the filter lets the system read the main file directly.', a: true, why: 'Unchanged record.' },
      { t: 'fill', q: 'To support deletion, a ____ Bloom filter replaces bits with small counters.', a: ['counting'], why: 'Counters.' },
      { t: 'match', q: 'Match the quantity to its formula.', o: [['False-positive rate', '(1 − e^{−kn/m})^k'], ['Optimal k', '(m/n) ln 2'], ['Bits needed', '−n ln p / (ln 2)²'], ['Bit still 0', 'e^{−kn/m}']], why: 'Formulas.' },
      { t: 'scn', q: 'An LSM store wastes disk reads on missing keys. Cheapest fix?', o: ['A Bloom filter per sorted file', 'Bigger disks', 'More replicas', 'Sorting again'], a: 0, why: 'Skip absent.', no: [null, 'No.', 'No.', 'Already sorted.'] },
      { t: 'order', q: 'Order a read with a differential file.', o: ['Hash the key k times', 'Check the k bits', 'If any is 0, read the main file', 'Else search the differential file', 'If not found there, read the main file'], why: 'Flow.' }
    ],
    L: { scenario: 'Explain Bloom filters and their use with differential files.', model: '<p>“A Bloom filter is an m-bit array with k hash functions. <b>Insert</b> sets bits h₁(x)…h<sub>k</sub>(x); <b>query</b> answers maybe if all are 1, else definitely not, so there are <b>no false negatives</b>, but false positives occur with p ≈ (1 − e<sup>−kn/m</sup>)<sup>k</sup>, minimised at k = (m/n) ln 2; 1 % needs ≈ 9.6 bits per key. With a <b>differential file</b>, updates go to a small diff file and their keys into the filter: a read whose filter answer is no goes straight to the main file; maybe searches the diff file first. Naively every read searches the diff file; with the filter only changed keys and the few false positives do, saving I/O with tiny memory.”</p>', checklist: ['Structure', 'Insert/query', 'No false negatives', 'FP formula', 'Optimal k', 'Differential file flow', 'Advantage', 'Variants'] },
    M: {
      myths: [['“Maybe” means present.', 'Could be a false positive.', ''], ['More hash functions always help.', 'Optimum at (m/n) ln 2.', ''], ['Bloom filters store keys.', 'Only bits.', ''], ['You can delete by clearing bits.', 'Breaks other keys.', ''], ['p is independent of n.', 'Rises as n grows.', '']],
      sheet: { def: 'm bits, k hashes, approximate membership.', flow: 'hash k times → all 1? maybe : no', points: ['No false negatives.', 'p ≈ (1 − e^{−kn/m})^k.', 'k = (m/n) ln 2.', '9.6 bits → 1 %.', 'Counting → deletes.', 'Diff files: skip searches.'], keywords: ['Bloom', 'false positive', 'optimal k', 'differential file'], formula: 'p ≈ (1 − e^{−kn/m})^k' }
    }
  });
})();
