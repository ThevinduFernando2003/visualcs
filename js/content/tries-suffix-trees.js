/* VisualCS content — tries and suffix trees: digit-by-digit tries, compressed (Patricia-style) tries with edge labels, building the suffix tree of a string with an end marker, its n leaves and ≤ n − 1 branching internal nodes, pattern search in O(m), and applications (all occurrences, longest repeated substring, longest common substring) (sections A–M). Simulation: js/viz/tries-suffix-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('tries-suffix-trees', {
    tagline: 'A <b>trie</b> stores strings character by character along root-to-node paths, so lookup costs O(length), however many keys there are. <b>Compressing</b> chains of single-child nodes into labelled edges gives a compact trie. The <b>suffix tree</b> of a string is the compressed trie of all its suffixes. It has exactly n leaves, finds any pattern in O(m), and answers repeat and common-substring questions in linear time.',
    A: {
      what: '<p><b>Trie</b> (digital search tree):</p><ul><li>Each edge is labelled with one character, and the root-to-node paths spell the stored keys.</li><li>A node is marked when a key ends there.</li><li>Search, insert and delete take <b>O(m)</b> for a key of length m, independent of n.</li><li>Keys sharing a prefix share a path, which gives prefix queries and autocomplete for free.</li></ul><p><b>Compressed trie</b> (radix or Patricia tree):</p><ul><li>Merge every chain of non-branching, non-terminal nodes into one edge labelled with a substring.</li><li>Every internal node then branches, so there are at most n − 1 internal nodes for n keys.</li><li><b>Patricia</b> trees store only the skip count and compare whole keys at the leaves, which is used in IP routing tables.</li></ul><p><b>Suffix tree</b> of a string S of length n, with a unique end marker such as $ appended so that no suffix is a prefix of another:</p><ul><li>It is the compressed trie of all n suffixes S[i..].</li><li>It has exactly <b>n leaves</b>, leaf i for suffix i, and at most n − 1 internal branching nodes. Edge labels are stored as (start, end) indices, so the space is O(n).</li><li>Ukkonen’s or McCreight’s algorithm builds it in <b>O(n)</b>; the naive method takes O(n²).</li></ul><p><b>Applications:</b></p><ul><li><b>Substring search</b>: walk the pattern P from the root in O(|P|). The leaves below the stopping point are all the occurrences.</li><li><b>Longest repeated substring</b>: the deepest internal node by string depth.</li><li><b>Longest common substring</b> of two strings, from a generalised suffix tree.</li><li>Palindromes, data compression, and genome alignment.</li></ul><p>Worked example: S = abbab$ (n = 6).</p><ul><li>The root has three children: $, ab and b.</li><li>“ab” splits into $ (suffix 3) and bab$ (suffix 0).</li><li>“b” splits into $ (suffix 4), ab$ (suffix 2) and bab$ (suffix 1).</li><li>That makes 6 leaves and 3 internal nodes including the root.</li><li>Searching “ab” stops below the edge ab and reports suffixes 0 and 3. The longest repeated substring is “ab”.</li></ul><p><b>Suffix arrays</b> store the sorted suffix start positions (5, 3, 0, 4, 2, 1 here). They use less memory and, with an LCP array, answer the same queries.</p>',
      why: 'Text search, bioinformatics and autocomplete need sub-linear lookups over huge string sets; tries and suffix trees give time proportional to the query, not the data.',
      problem: 'Store strings or all substrings of a text so that lookups, prefix queries and substring queries cost time proportional to the query length.',
      where: 'Autocomplete and spell checking (tries), IP longest-prefix match (Patricia), genome alignment and plagiarism detection (suffix trees/arrays), data compression (LZ77).',
      happens: 'Insert keys/suffixes char by char → compress single-child chains → search by walking the pattern from the root → read answers from the subtree.',
      model: '<b>A phone directory organised by successive letters:</b> open the T section, then TR, then TRI. Every name with that prefix lies below. A suffix tree is the same directory built from every ending of one long text.',
      outcomes: ['Build a trie and search it.', 'Compress it into a radix/Patricia tree.', 'Construct the suffix tree of a short string.', 'Count leaves and internal nodes.', 'Search for a pattern and list occurrences.', 'Find the longest repeated substring.']
    },
    B: {
      title: 'Finding a gene fragment in seconds',
      story: 'A lab needed to find every place a 20-letter DNA fragment occurred in a 3-billion-letter genome, and do it thousands of times. Scanning the genome took minutes per query. After building a suffix index of the genome once, each query walked 20 characters from the root and read off the positions in the subtree below, taking milliseconds. On the toy string abbab$ the same walk for “ab” lands on a node whose two leaves, 0 and 3, are exactly where “ab” occurs.',
      life: [['📒', 'Directory by letters', 'Trie.'], ['⌨️', 'Phone autocomplete', 'Prefix walk.'], ['🧬', 'DNA search', 'Suffix tree.'], ['🌐', 'Router prefixes', 'Patricia.'], ['🔁', 'Spotting repeats', 'Deepest internal node.']],
      tech: [['Autocomplete', 'Tries', ''], ['IP routing', 'Patricia / LC-tries', ''], ['BWA, Bowtie', 'FM-index (suffix array)', ''], ['Plagiarism detection', 'Common substrings', '']],
      map: [['Section letters', 'Edges', ''], ['Everything below', 'Subtree', ''], ['Every ending', 'Suffix', ''], ['Shared opening', 'Common prefix path', '']],
      reality: 'Suffix arrays with the Burrows–Wheeler transform (FM-index) replaced suffix trees in large genome aligners because they need far less memory.'
    },
    C: {
      intro: 'From tries to suffix trees.',
      math: `<div class="formula">trie search/insert O(m) · compressed: internal nodes ≤ n − 1</div>
        <div class="formula">suffix tree of S$ (|S$| = n): n leaves, ≤ n − 1 internal, O(n) space, O(n) build (Ukkonen)</div>
        <div class="formula">find P: O(|P|) + occurrences · longest repeat = deepest internal node</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Suffix tree of abbab$', desc: 'Compressed trie of all suffixes.',
        nodes: [['r', 470, 10, 160, 50, 'root', '', 'slate'], ['d', 120, 110, 140, 50, '$', 'suffix 5', 'amber'], ['ab', 400, 110, 140, 50, 'ab', 'internal', 'blue'], ['b', 760, 110, 140, 50, 'b', 'internal', 'blue'], ['ab1', 300, 190, 120, 40, '$ → 3', '', 'green'], ['ab2', 440, 190, 140, 40, 'bab$ → 0', '', 'green'], ['b1', 640, 190, 110, 40, '$ → 4', '', 'green'], ['b2', 770, 190, 120, 40, 'ab$ → 2', '', 'green'], ['b3', 910, 190, 140, 40, 'bab$ → 1', '', 'green']],
        edges: [['r', 'd', ''], ['r', 'ab', ''], ['r', 'b', ''], ['ab', 'ab1', ''], ['ab', 'ab2', ''], ['b', 'b1', ''], ['b', 'b2', ''], ['b', 'b3', '']]
      },
      legend: [['blue', 'Branching node'], ['green', 'Leaf (suffix start)'], ['amber', 'End marker']]
    },
    D: {
      intro: 'Insert words into a trie letter by letter, then compress the single-child chains into labelled edges. Build the suffix tree of abbab$ one suffix at a time, then search a pattern by walking edge labels and reading off the leaves below. The slider chooses which pattern to search.',
      whatif: 'What goes wrong if the end marker $ is left out of the suffix tree?',
      reality: 'Naive construction is O(n²); Ukkonen’s online algorithm uses suffix links to reach O(n).'
    },
    E: [
      ['Trie', 'One char per edge.', 'Prefix sharing.', 'tree, trie, try…', 'Keys', 'Trie', 'Compress.'],
      ['Compressed trie', 'Chains → labelled edges.', 'Fewer nodes.', 'Patricia', 'Trie', 'Radix tree', 'Suffixes.'],
      ['Suffix tree build', 'Compressed trie of all suffixes.', 'Index a text.', 'abbab$', 'S$', 'Tree', 'Count.'],
      ['Structure counts', 'n leaves, ≤ n − 1 internal.', 'Linear size.', '6 leaves', 'Tree', 'Counts', 'Search.'],
      ['Pattern search', 'Walk P, collect leaves.', 'All occurrences.', '“ab” → 0, 3', 'P', 'Positions', 'Apply.'],
      ['Applications', 'Repeats, LCS, suffix arrays.', 'Text analytics.', 'LRS = ab', 'Tree', 'Answers', 'Use.']
    ],
    F: [
      { term: 'Trie', alias: ['trie', 'digital search tree', 'prefix tree'], def: 'A tree whose edges are characters and whose paths spell keys.', purpose: 'O(m) lookup, prefix queries.', how: 'Insert char by char.', example: 'tree/trie/try share “tr”.', related: 'Compressed trie', deep: '<p>Fredkin (1960) coined the name from “retrieval”.</p>' },
      { term: 'Compressed trie', alias: ['compressed trie', 'radix tree', 'patricia', 'patricia tree', 'radix trie'], def: 'A trie with single-child chains merged into labelled edges.', purpose: 'Linear node count.', how: 'Edge labels or skip counts.', example: 'IP routing tables.', related: 'Trie', deep: '<p>Patricia compares only at branching bits.</p>' },
      { term: 'Suffix tree', alias: ['suffix tree', 'suffix trees'], def: 'Compressed trie of all suffixes of S$.', purpose: 'Substring queries in O(m).', how: 'Ukkonen O(n) or naive O(n²).', example: 'abbab$: 6 leaves.', related: 'Suffix array', deep: '<p>Edges stored as index pairs for O(n) space.</p>' },
      { term: 'End marker', alias: ['end marker', 'terminal symbol', '$', 'sentinel'], def: 'A unique final character so no suffix is a prefix of another.', purpose: 'Every suffix ends at a leaf.', how: 'Append $.', example: 'abbab$.', related: 'Suffix tree', deep: '<p>Without it some suffixes end mid-edge.</p>' },
      { term: 'Suffix array', alias: ['suffix array', 'lcp array', 'fm-index', 'bwt'], def: 'Sorted array of suffix start positions.', purpose: 'Compact alternative.', how: 'Binary search + LCP.', example: '5, 3, 0, 4, 2, 1.', related: 'Suffix tree', deep: '<p>FM-index adds the Burrows–Wheeler transform.</p>' },
      { term: 'Longest repeated substring', alias: ['longest repeated substring', 'lrs', 'repeat'], def: 'Longest substring occurring at least twice.', purpose: 'Compression, plagiarism.', how: 'Deepest internal node.', example: '“ab” in abbab.', related: 'Suffix tree', deep: '<p>O(n) with a suffix tree.</p>' },
      { term: 'Generalised suffix tree', alias: ['generalised suffix tree', 'generalized suffix tree', 'longest common substring'], def: 'Suffix tree of several strings with distinct markers.', purpose: 'Common substrings.', how: 'Find nodes with leaves from each string.', example: 'LCS of two texts.', related: 'Suffix tree', deep: '<p>Linear in total length.</p>' }
    ],
    G: function () {
      const D = VCS.ads, t = D.suffixTree(D.STR), leaves = D.stLeaves(t).length, nodes = D.stCount(t), sa = Array.from({ length: D.STR.length }, (_, i) => i).sort((a, b) => D.STR.slice(a) < D.STR.slice(b) ? -1 : 1);
      return {
        intro: `Build the suffix tree of ${D.STR} (n = ${D.STR.length}).`,
        steps: [
          ['Suffixes', `<div class="calc">${Array.from({ length: D.STR.length }, (_, i) => `${i}: ${D.STR.slice(i)}`).join(' · ')}</div>`],
          ['Root edges', `<div class="calc">${t.kids.map(k => `“${k.e}” → ${k.kids.length ? k.kids.map(c => `“${c.e}”`).join(', ') : 'leaf ' + k.leaf}`).join(' · ')}</div>`],
          ['Counts', `<div class="calc">${leaves} leaves, ${nodes - leaves} internal nodes (incl. root), ${nodes} nodes total</div>`],
          ['Search “ab”', `<div class="calc">walk a, b → leaves ${D.stFind(t, 'ab').join(', ')} = positions of “ab”</div>`],
          ['Repeats', `<div class="calc">longest repeated substring of abbab: “${D.lrs('abbab')}” · suffix array ${sa.join(', ')}</div>`]
        ],
        result: '<p>Every suffix ends at its own leaf thanks to $, and each pattern walk ends above exactly its occurrences.</p>',
        interpret: 'Query time depends on the pattern length, not on the text length.',
        tryit: ['Leaves in the suffix tree of banana$?', '<div class="calc"><span class="hl">7</span> (one per suffix)</div>'],
        verify: { leaves, nodes, rootEdges: t.kids.map(k => k.e), ab: D.stFind(t, 'ab'), b: D.stFind(t, 'b'), lrs: D.lrs('abbab'), sa }
      };
    },
    H: {
      tables: [
        { title: 'Suffix tree vs suffix array', head: ['Aspect', 'Suffix tree', 'Suffix array'], rows: [['Space', '≈ 10–20 bytes/char', '≈ 4–8 bytes/char'], ['Build', 'O(n) Ukkonen', 'O(n) SA-IS'], ['Pattern search', 'O(m)', 'O(m log n) or O(m) with LCP'], ['Ease', 'Complex', 'Simpler']] },
        { title: 'Suffixes of abbab$', head: ['Start', 'Suffix', 'Rank'], rows: [['0', 'abbab$', '3'], ['1', 'bbab$', '6'], ['2', 'bab$', '5'], ['3', 'ab$', '2'], ['4', 'b$', '4'], ['5', '$', '1']] },
        { title: 'Which structure?', head: ['Task', 'Structure'], rows: [['Autocomplete over words', 'Trie'], ['Longest-prefix IP match', 'Patricia / compressed trie'], ['All occurrences in one big text', 'Suffix tree / array'], ['Common substring of two texts', 'Generalised suffix tree']] }
      ],
      choose: { options: ['Trie', 'Suffix tree', 'Hash table'], questions: [['Prefix autocomplete for a dictionary', [3, 0, 0], [1, 0, 0], 'Trie.'], ['Find every occurrence of patterns in a fixed long text', [0, 3, 0], [0, 1, 0], 'Suffix tree.'], ['Exact-match lookups only, no prefixes', [1, 0, 3], [0, 0, 1], 'Hash.']] }
    },
    I: {
      adv: [['O(m) queries', 'Independent of n.'], ['Prefix sharing', 'Autocomplete.'], ['All occurrences at once', 'Subtree leaves.'], ['Rich queries', 'Repeats, LCS.']],
      dis: [['Memory-hungry', 'Pointers per node.'], ['Complex O(n) builds', 'Ukkonen.'], ['Alphabet size', 'Child arrays.']],
      lim: [['Static text', 'Updates costly.'], ['Cache-unfriendly', 'Pointer chasing.'], ['Large alphabets', 'Hash children.']],
      apps: [['Autocomplete', ''], ['IP routing', ''], ['Genomics', ''], ['Compression', '']]
    },
    J: {
      defs: [['Trie', `Tree with ${kw('one character per edge')}.`], ['Suffix tree', `Compressed trie of ${kw('all suffixes')} of S$.`], ['End marker', `Unique ${kw('$')} so suffixes end at leaves.`]],
      two: [['Leaves in a suffix tree of S$ with |S$| = n?', '<p>n.</p>'], ['Why compress a trie?', '<p>Linear number of nodes.</p>'], ['Search cost for pattern P?', '<p>O(|P|) + occurrences.</p>']],
      five: [['Draw a clearly labelled suffix tree for a given short string.', '<p>All suffixes, compressed edges, leaf numbers.</p>'], ['Give an application of suffix trees and how it works.', '<p>Pattern search / repeats.</p>']],
      ten: [['Explain tries, compressed tries and suffix trees with construction, complexity and applications.', '<p>Full answer.</p>']],
      numerical: [['Leaves for abbab$?', '<div class="calc"><span class="hl">6</span></div>'], ['Occurrences of “ab”?', '<div class="calc"><span class="hl">0, 3</span></div>'], ['Max internal nodes for n leaves?', '<div class="calc"><span class="hl">n − 1</span></div>']],
      marks: '<ul class="mb-0"><li>Suffixes: 2.</li><li>Branching correct: 6.</li><li>Labels/leaves: 4.</li></ul>',
      keywords: ['trie', 'digital search tree', 'prefix', 'compressed trie', 'Patricia', 'radix tree', 'suffix tree', 'end marker', 'leaf per suffix', 'internal nodes', 'Ukkonen', 'pattern search', 'longest repeated substring', 'suffix array', 'generalised suffix tree']
    },
    K: [
      { t: 'num', q: 'How many leaves does the suffix tree of banana$ have?', a: 7, tol: 0, why: 'One per suffix.' },
      { t: 'num', q: 'Suffix tree of abbab$: how many children does the root have?', a: 3, tol: 0, why: '$, ab, b.' },
      { t: 'num', q: 'Suffix tree of abbab$: number of occurrences of “b”?', a: 3, tol: 0, why: 'Positions 1, 2, 4.' },
      { t: 'mcq', q: 'Why append a unique end marker $ before building a suffix tree?', o: ['So no suffix is a prefix of another, giving each suffix its own leaf', 'To sort the suffixes', 'To make the alphabet binary', 'To shorten edges'], a: 0, why: 'Leaf per suffix.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: searching a trie takes time proportional to the key length, not the number of keys.', a: true, why: 'O(m).' },
      { t: 'tf', q: 'True or false: a suffix tree of a length-n string can have Θ(n²) nodes.', a: false, why: 'O(n) nodes after compression.' },
      { t: 'fill', q: 'The longest repeated substring corresponds to the deepest ____ node of the suffix tree.', a: ['internal', 'branching'], why: 'At least two leaves below.' },
      { t: 'match', q: 'Match the structure to its use.', o: [['Trie', 'autocomplete'], ['Patricia tree', 'IP longest-prefix match'], ['Suffix tree', 'all occurrences of a pattern'], ['Suffix array', 'compact genome index']], why: 'Uses.' },
      { t: 'scn', q: 'You search a fixed 1 GB text for thousands of patterns. Best preprocessing?', o: ['Build a suffix tree/array once', 'Scan the text per pattern', 'Hash every word', 'Sort the patterns'], a: 0, why: 'O(m) per query.', no: [null, 'O(n) each.', 'Misses substrings.', 'No.'] },
      { t: 'order', q: 'Order naive suffix-tree construction.', o: ['Append the end marker', 'Insert each suffix into a trie', 'Compress single-child chains', 'Label leaves with suffix start positions'], why: 'Steps.' }
    ],
    L: { scenario: 'Draw and use the suffix tree of a short string.', model: '<p>“A <b>trie</b> stores keys one character per edge; a <b>compressed trie</b> merges non-branching chains into labelled edges. The <b>suffix tree</b> of S is the compressed trie of all suffixes of S$, where $ makes every suffix end at its own leaf: <b>n leaves</b>, ≤ n − 1 internal nodes, O(n) space, built in O(n) by Ukkonen’s algorithm. For abbab$: root → $ (5), ab → {$ (3), bab$ (0)}, b → {$ (4), ab$ (2), bab$ (1)}. Searching “ab” walks two characters and reports leaves 0 and 3; the deepest internal node “ab” is the longest repeated substring. Applications: pattern search, repeats, common substrings, genome indexing.”</p>', checklist: ['Trie', 'Compression', 'End marker', 'All suffixes', 'Branching', 'Leaf labels', 'Search', 'Applications'] },
    M: {
      myths: [['Suffix trees need O(n²) space.', 'O(n) with index labels.', ''], ['$ is optional.', 'Needed for leaves per suffix.', ''], ['Tries are slower than hashing.', 'Same O(m), plus prefixes.', ''], ['Each edge holds one character.', 'Compressed edges hold substrings.', ''], ['Suffix arrays answer fewer queries.', 'With LCP, the same ones.', '']],
      sheet: { def: 'Trie of all suffixes, compressed.', flow: 'S$ → insert suffixes → compress → search by walking', points: ['n leaves.', '≤ n − 1 internal.', 'Search O(m).', 'Occurrences = leaves below.', 'LRS = deepest internal.', 'Ukkonen O(n).'], keywords: ['trie', 'suffix tree', 'Patricia', 'suffix array'], formula: 'leaves = |S$|' }
    }
  });
})();
