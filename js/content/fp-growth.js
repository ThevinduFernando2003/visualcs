/* VisualCS content — FP-growth: frequent-pattern mining without candidate generation. Two database scans build an FP-tree (header table, ordered transactions, shared prefixes, node-links); each item's conditional pattern base yields a conditional FP-tree that is mined recursively (sections A–M). Simulation: js/viz/fp-growth.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* The classic five-transaction example (Han, Pei & Yin, 2000). */
  const DB = [['f', 'a', 'c', 'd', 'g', 'i', 'm', 'p'], ['a', 'b', 'c', 'f', 'l', 'm', 'o'], ['b', 'f', 'h', 'j', 'o', 'w'], ['b', 'c', 'k', 's', 'p'], ['a', 'f', 'c', 'e', 'l', 'p', 'm', 'n']];
  const TIDS = ['T100', 'T200', 'T300', 'T400', 'T500'];

  /* Ties in support are broken in the textbook's order f, c, a, b, m, p, then by first appearance. */
  const TIE = ['f', 'c', 'a', 'b', 'm', 'p'];
  /** Scan 1: item counts; frequent items in descending count. */
  function header(db, minsup, w) {
    const cnt = new Map(), first = new Map(); let pos = 0;
    db.forEach((t, i) => t.forEach(x => { cnt.set(x, (cnt.get(x) || 0) + (w ? w[i] : 1)); if (!first.has(x)) first.set(x, TIE.includes(x) ? TIE.indexOf(x) : 100 + pos++); }));
    const items = [...cnt.keys()].filter(x => cnt.get(x) >= minsup).sort((a, b) => cnt.get(b) - cnt.get(a) || first.get(a) - first.get(b));
    return { items, cnt, all: [...cnt.keys()].sort((a, b) => cnt.get(b) - cnt.get(a) || first.get(a) - first.get(b)) };
  }
  /** Scan 2: build the FP-tree. Returns nodes (id, item, count, parent, children), the ordered transactions and per-item node-links. */
  function build(db, minsup, w) {
    const h = header(db, minsup, w), rank = new Map(h.items.map((x, i) => [x, i]));
    const nodes = [{ id: 0, item: null, count: 0, parent: -1, children: [] }], links = Object.fromEntries(h.items.map(x => [x, []])), ordered = [], steps = [];
    db.forEach((t, ti) => {
      const o = t.filter(x => rank.has(x)).sort((a, b) => rank.get(a) - rank.get(b)), c = w ? w[ti] : 1; ordered.push(o);
      let cur = 0; const touched = [], created = [];
      o.forEach(x => {
        let nx = nodes[cur].children.find(k => nodes[k].item === x);
        if (nx === undefined) { nx = nodes.length; nodes.push({ id: nx, item: x, count: 0, parent: cur, children: [] }); nodes[cur].children.push(nx); links[x].push(nx); created.push(nx); }
        nodes[nx].count += c; touched.push(nx); cur = nx;
      });
      steps.push({ t: ti, o, touched, created, counts: nodes.map(n => n.count) });
    });
    return { h, nodes, links, ordered, steps, minsup };
  }
  /** Prefix path of a node (root excluded, node itself excluded). */
  function prefix(T, id) { const p = []; let c = T.nodes[id].parent; while (c > 0) { p.unshift(T.nodes[c].item); c = T.nodes[c].parent; } return p; }
  /** Conditional pattern base of item x: each prefix path with the count of x's node. */
  function cpb(T, x) { return T.links[x].map(id => ({ path: prefix(T, id), count: T.nodes[id].count })).filter(b => b.path.length); }
  /** Recursive FP-growth. Returns [{set, sup}] and a log of (suffix, base, conditional items). */
  function mine(db, minsup, w, suffix = [], out = [], log = []) {
    const T = build(db, minsup, w);
    for (let i = T.h.items.length - 1; i >= 0; i--) {
      const x = T.h.items[i], sup = T.h.cnt.get(x), set = [x, ...suffix]; out.push({ set, sup });
      const base = cpb(T, x); if (!base.length) { log.push({ suffix: set, base, cond: [] }); continue; }
      const sub = build(base.map(b => b.path), minsup, base.map(b => b.count)); log.push({ suffix: set, base, cond: sub.h.items.map(y => [y, sub.h.cnt.get(y)]) });
      if (sub.h.items.length) mine(base.map(b => b.path), minsup, base.map(b => b.count), set, out, log);
    }
    return { out, log };
  }
  /** Brute-force check: every itemset of frequent items, counted directly. */
  function brute(db, minsup) {
    const h = header(db, minsup), I = h.items, out = [];
    for (let m = 1; m < 1 << I.length; m++) { const s = I.filter((_, j) => m >> j & 1), sup = db.filter(t => s.every(x => t.includes(x))).length; if (sup >= minsup) out.push({ set: s, sup }); }
    return out;
  }
  /** Tree layout: x by leaf order, y by depth. */
  function layout(T) { const pos = {}; let leaf = 0, depth = 0; (function walk(id, d) { depth = Math.max(depth, d); const n = T.nodes[id]; if (!n.children.length) { pos[id] = [leaf++, d]; return; } n.children.forEach(k => walk(k, d + 1)); const xs = n.children.map(k => pos[k][0]); pos[id] = [(Math.min(...xs) + Math.max(...xs)) / 2, d]; })(0, 0); return { pos, leaves: leaf, depth }; }
  const key = s => [...s].sort().join('');
  VCS.fpg = { DB, TIDS, header, build, prefix, cpb, mine, brute, layout, key };

  VCS.defineTopic('fp-growth', {
    tagline: 'Apriori drowns in candidates. <b>FP-growth</b> scans the database just <b>twice</b>, squeezes it into a compact prefix tree — the <b>FP-tree</b> — and then mines each item’s <b>conditional pattern base</b> recursively, growing frequent patterns from their suffixes without ever generating a candidate set.',
    A: {
      what: 'FP-growth (frequent-pattern growth; Han, Pei and Yin, 2000) finds all frequent itemsets with a divide-and-conquer strategy. Scan 1 counts every item and keeps those with support ≥ min_sup, listed in descending frequency in a header table (the f-list). Scan 2 reads each transaction, drops infrequent items, sorts the rest in f-list order and inserts it as a path from the root: a shared prefix just increments the counts of existing nodes, a new suffix creates new nodes with count 1. Each header-table entry keeps node-links chaining every node of that item, so all occurrences can be visited without searching the tree. Because frequent items come first, many transactions share prefixes and the tree is usually much smaller than the database. Mining processes the f-list from the least frequent item upward. For an item x, following its node-links and reading each node’s path to the root gives the conditional pattern base — the prefix paths that co-occur with x, each carrying the count of x’s node. Those paths form a small database from which a conditional FP-tree is built (items below min_sup within the base are dropped). Every frequent item y of that conditional tree gives the frequent pattern {y} ∪ suffix, and the procedure recurses on y’s conditional base with the longer suffix. When a conditional tree is a single path, every combination of its nodes is frequent and can be listed directly. FP-growth produces exactly the same frequent itemsets as Apriori; the rules X → Y are then generated from them with confidence exactly as before.',
      why: 'Apriori’s cost is candidate generation and repeated scans: with 10⁴ frequent single items it generates about 5 × 10⁷ candidate pairs, and a frequent pattern of length 100 needs about 2¹⁰⁰ candidates. FP-growth replaces candidate testing with tree compression and recursion on ever smaller conditional databases, often an order of magnitude faster on dense data. Exam questions ask you to build the FP-tree, list conditional pattern bases and the frequent patterns, and compare with Apriori.',
      problem: 'Find every itemset whose support is at least min_sup, without enumerating and testing candidate itemsets.',
      where: 'Market-basket analysis, web click-stream and log mining, recommendation, bioinformatics motifs; Spark MLlib FPGrowth and PFP (parallel FP-growth) for very large data; distributed mining across store branches by mining local trees and merging counts.',
      happens: 'Scan 1: count items, build the f-list → Scan 2: insert each ordered transaction into the FP-tree with node-links → for each item from the bottom of the f-list: collect the conditional pattern base → build the conditional FP-tree → output frequent patterns with this suffix → recurse.',
      model: '<b>A filing cabinet of shopping lists:</b> instead of rereading every receipt, you rewrite each one with the most popular items first and stack identical beginnings on top of each other, writing a tally beside each shared item. To find everything bought with butter, you just pull out every stack ending in butter and read what lies above it.',
      outcomes: ['Build the header table (f-list) from a single scan.', 'Insert ordered transactions into an FP-tree with node-links.', 'Extract a conditional pattern base and build a conditional FP-tree.', 'List all frequent patterns by recursive pattern growth.', 'Compare FP-growth with Apriori in scans, candidates and memory.']
    },
    B: {
      title: 'Five baskets, one tree',
      story: 'Five transactions use fifteen different items, but with a minimum support of 3 only six survive the first scan: f and c (4 each), a, b, m and p (3 each). Each transaction is rewritten in that order — T100 becomes f, c, a, m, p — and inserted into a tree. T200 (f, c, a, b, m) shares the prefix f, c, a, so those counts rise to 2 and only b and m are new. After five insertions the tree has just eleven nodes; the root’s two branches start with f:4 and c:1. Mining starts with p, the least frequent item: its node-links reach two nodes, giving the conditional pattern base {f c a m : 2, c b : 1}. Only c reaches support 3 there, so p yields {c, p}:3. Item m gives {f c a : 2, f c a b : 1} — f, c and a are each 3 inside it, so every combination with m is frequent: m, am, cm, fm, cam, fam, fcm and fcam. In total 18 frequent itemsets, exactly what Apriori finds, but without a single candidate set.',
      life: [['🧾', 'Stacking receipts with the same start', 'Shared prefixes.'], ['📇', 'An index card listing every drawer with butter', 'Node-links.'], ['🔍', 'What was bought with butter?', 'Conditional pattern base.'], ['🌱', 'Growing a pattern one item at a time', 'Pattern growth.'], ['🏬', 'Four branches, one pattern list', 'Distributed counting.']],
      tech: [['f-list', 'Frequent items by count', ''], ['FP-tree', 'Compressed prefix tree', ''], ['Node-link', 'Chain of same-item nodes', ''], ['Conditional pattern base', 'Prefix paths of an item', ''], ['Conditional FP-tree', 'Tree of that base', '']],
      map: [['Popular-items-first rewrite', 'f-list ordering', ''], ['Tally beside an item', 'Node count', ''], ['Stacks ending in butter', 'Conditional pattern base', ''], ['Reading above butter', 'Conditional tree', '']],
      reality: 'Spark MLlib’s FPGrowth implements PFP: it shards transactions by item groups so each worker builds and mines an independent conditional tree.'
    },
    C: {
      intro: 'FP-growth = compress (FP-tree) + divide and conquer (conditional databases).',
      math: `<div class="formula">support(X) = |{T : X ⊆ T}| &nbsp;&nbsp; f-list: items with support ≥ min_sup, descending &nbsp;&nbsp; CPB(x) = {(prefix(v), count(v)) : v ∈ node-links(x)}</div>
        <div class="formula" style="font-size:1rem">frequent patterns with suffix α: {β ∪ α : β frequent in the conditional tree of α} &nbsp;&nbsp; single path P: all 2^|P| − 1 combinations, support = min count</div>`,
      diagram: {
        w: 1100, h: 200, title: 'FP-growth pipeline', desc: 'Scan 1 builds the f-list, scan 2 builds the FP-tree with node-links. Mining walks the f-list from the bottom: conditional pattern base, conditional FP-tree, frequent patterns, recursion.',
        nodes: [['db', 10, 70, 130, 60, 'Transactions', 'database', 'slate'], ['s1', 180, 10, 170, 56, 'Scan 1', 'counts → f-list', 'blue'], ['s2', 180, 130, 170, 56, 'Scan 2', 'insert ordered paths', 'blue'], ['tree', 400, 70, 160, 60, 'FP-tree', '+ header, node-links', 'green'], ['cpb', 610, 10, 200, 56, 'Conditional pattern base', 'prefix paths of x', 'amber'], ['ct', 610, 130, 200, 56, 'Conditional FP-tree', 'frequent in the base', 'purple'], ['out', 860, 70, 220, 60, 'Frequent patterns', 'suffix grows; recurse', 'red']],
        edges: [['db', 's1', ''], ['db', 's2', ''], ['s1', 's2', 'order'], ['s2', 'tree', ''], ['tree', 'cpb', 'node-links'], ['cpb', 'ct', ''], ['ct', 'out', ''], ['out', 'cpb', 'recurse']]
      },
      legend: [['blue', 'Scans'], ['green', 'Tree'], ['amber', 'Base'], ['purple', 'Conditional tree'], ['red', 'Patterns']]
    },
    D: {
      intro: 'Watch the first scan rank the items, insert the five transactions one by one into the FP-tree, follow an item’s node-links to its conditional pattern base and conditional tree, and see the final list of frequent patterns checked against brute force.',
      whatif: 'Change min_sup: at 2 more items survive and the tree grows; at 4 only f and c remain. Pick a different item to see its conditional pattern base.',
      reality: 'Every tree, base and pattern is computed by the same code that the worked example uses, and the result is checked against direct support counting.'
    },
    E: [
      ['Scan 1: header table', 'Count items, keep frequent ones in descending order.', 'Fixes a global order.', 'f-list', 'Transactions, min_sup', 'Header table', 'Build the tree.'],
      ['Scan 2: build the FP-tree', 'Insert each ordered transaction; share prefixes.', 'Compress the database.', 'Prefix sharing', 'Ordered transactions', 'FP-tree + node-links', 'Mine.'],
      ['Conditional pattern base', 'Prefix paths of every node of item x.', 'All co-occurrences of x.', 'Node-links', 'Tree, item', 'Weighted paths', 'Conditional tree.'],
      ['Conditional FP-tree', 'Tree of the base, infrequent items dropped.', 'Smaller sub-problem.', 'Divide and conquer', 'Base', 'Conditional tree', 'Patterns.'],
      ['Pattern growth', 'Add frequent items to the suffix; recurse.', 'All frequent patterns.', 'Recursion; single-path shortcut', 'Conditional trees', 'Frequent itemsets', 'Rules.'],
      ['Compare with Apriori', 'Same output, no candidates.', 'Choose the algorithm.', 'Scans vs memory', 'Dataset shape', 'Choice', 'Done.']
    ],
    F: [
      { term: 'FP-tree', alias: ['fp tree', 'frequent pattern tree', 'prefix tree'], def: 'A prefix tree of transactions (frequent items only, in f-list order) with a count on each node.', purpose: 'Compress the database for mining.', how: 'Insert each ordered transaction; shared prefixes increment counts.', example: '11 nodes for the five-transaction example.', related: 'Trie', deep: '<p>The tree is never larger than the total number of frequent-item occurrences, and is usually far smaller.</p>' },
      { term: 'Header table and f-list', alias: ['header table', 'f-list', 'f list', 'frequent item list'], def: 'The frequent items in descending support, each with a pointer to the chain of its nodes.', purpose: 'Order transactions and give direct access to every node of an item.', how: 'One database scan.', example: 'f:4, c:4, a:3, b:3, m:3, p:3.', related: 'Node-link', deep: '<p>Descending order maximises prefix sharing near the root.</p>' },
      { term: 'Node-link', alias: ['node link', 'node-links', 'node links'], def: 'A pointer chaining all nodes carrying the same item.', purpose: 'Collect an item’s occurrences without searching the tree.', how: 'Header entry → first node → next node …', example: 'p: two nodes (f c a m p, c b p).', related: 'Conditional pattern base', deep: '<p>Visiting the chain costs time proportional to the item’s node count.</p>' },
      { term: 'Conditional pattern base', alias: ['conditional pattern base', 'cpb', 'prefix path'], def: 'The set of prefix paths leading to the nodes of an item, each weighted by that node’s count.', purpose: 'A small database of everything co-occurring with the item.', how: 'Walk from each node of the item up to the root.', example: 'm: {f c a : 2, f c a b : 1}.', related: 'Conditional FP-tree', deep: '<p>Counts come from the item’s node, not the prefix nodes, because only those transactions contain the item.</p>' },
      { term: 'Conditional FP-tree', alias: ['conditional fp tree', 'conditional tree', 'projected database'], def: 'The FP-tree built from a conditional pattern base, keeping items frequent within it.', purpose: 'Recursive sub-problem.', how: 'Build as usual with weighted paths.', example: 'm-conditional tree: single path f:3 → c:3 → a:3.', related: 'Pattern growth', deep: '<p>A single-path conditional tree lists all its subsets directly.</p>' },
      { term: 'Pattern growth', alias: ['pattern growth', 'fp-growth', 'fp growth', 'divide and conquer'], def: 'Grow frequent patterns by appending items frequent in the conditional tree of the current suffix.', purpose: 'Avoid candidate generation.', how: 'Recursion from least to most frequent item.', example: 'am → cam → fcam.', related: 'Apriori', deep: '<p>Each pattern is generated exactly once, by its least frequent item.</p>' },
      { term: 'Apriori vs FP-growth', alias: ['apriori', 'candidate generation', 'eclat'], def: 'Apriori: level-wise candidates, one scan per level; FP-growth: two scans, no candidates, recursive trees.', purpose: 'Algorithm choice.', how: 'Dense, long patterns favour FP-growth; very sparse data may favour Apriori or Eclat.', example: 'Same 18 itemsets here.', related: 'Eclat (vertical tid-lists)', deep: '<p>FP-growth trades scan cost for memory: the tree and recursive conditional trees must fit in RAM.</p>' }
    ],
    G: function () {
      const F = VCS.fpg, T = F.build(F.DB, 3), h = T.h, m = F.mine(F.DB, 3), s = F.cpb(T, 'p'), mm = F.cpb(T, 'm'), br = F.brute(F.DB, 3);
      const fmt = b => b.map(x => `${x.path.join(' ')} : ${x.count}`).join(', ');
      return {
        intro: 'Transactions: T100 {f a c d g i m p}, T200 {a b c f l m o}, T300 {b f h j o w}, T400 {b c k s p}, T500 {a f c e l p m n}. min_sup = 3.',
        steps: [
          ['Scan 1 — header table', `<div class="calc">counts: ${h.all.map(x => `${x}:${h.cnt.get(x)}`).join(' ')}\nf-list (≥ 3): ${h.items.map(x => `${x}:${h.cnt.get(x)}`).join(', ')}</div>`],
          ['Scan 2 — ordered transactions', `<div class="calc">${T.ordered.map((o, i) => `${F.TIDS[i]}: ${o.join(' ')}`).join('\n')}</div>`],
          ['FP-tree', `<div class="calc">${T.nodes.length - 1} nodes; root → ${T.nodes[0].children.map(k => `${T.nodes[k].item}:${T.nodes[k].count}`).join(', ')}\npaths: f:4 → c:3 → a:3 → (m:2 → p:2 | b:1 → m:1); f:4 → b:1; c:1 → b:1 → p:1</div>`],
          ['Conditional bases', `<div class="calc">p: {${fmt(s)}} → conditional tree ⟨c:3⟩ → {c p}:3\nm: {${fmt(mm)}} → conditional tree ⟨f:3, c:3, a:3⟩ (single path) → m, am, cm, fm, cam, fam, fcm, fcam (all 3)\nb: {${fmt(F.cpb(T, 'b'))}} → nothing reaches 3 → {b}:3 only</div>`],
          ['All frequent patterns', `<div class="calc">${m.out.map(o => `{${o.set.join(' ')}}:${o.sup}`).join('  ')}\n${m.out.length} patterns; brute force: ${br.length}</div>`]
        ],
        result: `<p>${m.out.length} frequent itemsets from two scans and no candidate sets; the longest is {f c a m} with support 3.</p>`,
        interpret: 'Every pattern is found from its least frequent item, so nothing is generated twice — and the brute-force count agrees.',
        tryit: ['With min_sup = 3, what is the conditional pattern base of a?', '<div class="calc">a has one node under f:4 → c:3 → <span class="hl">{f c : 3}</span>; patterns a, fa, ca, fca (all 3)</div>'],
        verify: { n: m.out.length, brute: br.length, keys: m.out.map(o => F.key(o.set) + o.sup).sort(), bkeys: br.map(o => F.key(o.set) + o.sup).sort(), nodes: T.nodes.length - 1 }
      };
    },
    H: {
      tables: [
        { title: 'Apriori vs FP-growth', head: ['', 'Apriori', 'FP-growth'], rows: [['Database scans', 'One per level (k + 1)', 'Two'], ['Candidates', 'Generated and tested', 'None'], ['Main structure', 'Candidate sets, hash tree', 'FP-tree + conditional trees'], ['Memory', 'Candidate sets', 'Tree must fit in memory'], ['Best for', 'Sparse data, short patterns', 'Dense data, long patterns'], ['Output', 'All frequent itemsets', 'Same itemsets']] },
        { title: 'Mining the example bottom-up', head: ['Item', 'Conditional pattern base', 'Conditional tree', 'Patterns'], rows: [['p', '{fcam:2, cb:1}', '⟨c:3⟩', 'p, cp'], ['m', '{fca:2, fcab:1}', '⟨f:3, c:3, a:3⟩', 'm, am, cm, fm, cam, fam, fcm, fcam'], ['b', '{fca:1, f:1, c:1}', '∅', 'b'], ['a', '{fc:3}', '⟨f:3, c:3⟩', 'a, fa, ca, fca'], ['c', '{f:3}', '⟨f:3⟩', 'c, fc'], ['f', '∅', '∅', 'f']] }
      ],
      choose: { options: ['Apriori', 'FP-growth', 'Either'], questions: [['Dense retail data with long frequent patterns', [0, 3, 1], [0, 1, 0], 'Candidate explosion hurts Apriori.'], ['Tiny database, teaching example', [1, 1, 3], [0, 0, 1], 'Same result.'], ['Tree does not fit in memory and data is very sparse', [3, 0, 1], [1, 0, 0], 'Sparse data gives little prefix sharing.']] }
    },
    I: {
      adv: [['Two scans only', 'I/O is minimised.'], ['No candidate generation', 'No explosion of candidate sets.'], ['Compact', 'Shared prefixes compress the data.'], ['Divide and conquer', 'Sub-problems shrink quickly.']],
      dis: [['Memory-hungry', 'Tree and recursive trees must fit.'], ['Complex to implement', 'Pointers, recursion.'], ['Poor sharing on sparse data', 'Tree can approach database size.']],
      lim: [['Static database', 'Inserting new transactions can change the f-list order.'], ['min_sup fixed before building', 'Changing it means rebuilding.'], ['Still exponential output', 'Many patterns at low support.']],
      apps: [['Market-basket analysis', ''], ['Click-stream mining', ''], ['Spark MLlib FPGrowth', ''], ['Recommendation rules', '']]
    },
    J: {
      defs: [['FP-tree', `A ${kw('compressed prefix tree')} of transactions whose frequent items are sorted by descending support, with counts and node-links.`], ['Conditional pattern base', `The ${kw('prefix paths')} of all nodes of an item, each weighted by that node’s count.`], ['Pattern growth', `Building frequent patterns by ${kw('recursively mining conditional FP-trees')} and appending the suffix.`]],
      two: [['Why are transactions sorted by descending frequency before insertion?', `<p>So that common items sit near the root and ${kw('more prefixes are shared')}, making the tree smaller.</p>`], ['Why does FP-growth need only two scans?', `<p>One to count items, one to ${kw('build the tree')}; all mining then works on the tree.</p>`], ['What is the role of node-links?', `<p>They chain all nodes of an item so its ${kw('conditional pattern base')} can be collected directly.</p>`]],
      five: [['Build the FP-tree for the five transactions with min_sup 3.', '<p>f-list f:4, c:4, a:3, b:3, m:3, p:3; root → f:4 (c:3 → a:3 → m:2 → p:2, a:3 → b:1 → m:1; b:1) and c:1 → b:1 → p:1.</p>'], ['Give the conditional pattern base and patterns for m.', '<p>{f c a : 2, f c a b : 1}; single path f:3 c:3 a:3 → m, am, cm, fm, cam, fam, fcm, fcam, all support 3.</p>']],
      ten: [['Mine all frequent patterns with FP-growth and compare the procedure with Apriori.', '<p>18 patterns (f, c, a, b, m, p and the combinations listed); FP-growth: 2 scans, no candidates, memory for trees; Apriori: k scans and candidate sets.</p>']],
      numerical: [['How many frequent items survive scan 1 at min_sup 3?', '<div class="calc"><span class="hl">6</span> (f, c, a, b, m, p)</div>'], ['A conditional tree is a single path of 3 nodes. How many patterns does it give with the suffix?', '<div class="calc">2³ − 1 = <span class="hl">7</span> (plus the suffix alone)</div>']],
      marks: '<ul class="mb-0"><li>Header table and tree: 4.</li><li>Conditional bases: 3.</li><li>Patterns and comparison: 3.</li></ul>',
      keywords: ['FP-tree', 'f-list', 'header table', 'node-link', 'conditional pattern base', 'conditional FP-tree', 'pattern growth', 'two scans', 'no candidates', 'single path']
    },
    K: [
      { t: 'mcq', q: 'How many database scans does FP-growth need?', o: ['One', 'Two', 'One per itemset length', 'Depends on min_sup'], a: 1, why: 'Count, then build the tree.', no: ['Counting is needed first.', null, 'That is Apriori.', 'Always two.'] },
      { t: 'tf', q: 'True or false: FP-growth generates candidate itemsets.', a: false, why: 'It grows patterns from conditional trees.' },
      { t: 'fill', q: 'The prefix paths of all nodes of an item form its conditional pattern ____.', a: ['base'], why: 'Conditional pattern base.' },
      { t: 'num', q: 'In the example (min_sup 3), how many nodes does the FP-tree have, excluding the root?', a: 11, tol: 0, why: 'f, c, a, m, p, b, m, b under f; c, b, p on the second branch: 11.' },
      { t: 'mcq', q: 'Items in each transaction are inserted in which order?', o: ['Alphabetical', 'Descending support', 'Ascending support', 'Original order'], a: 1, why: 'f-list order maximises sharing.', no: ['Arbitrary.', null, 'Less sharing.', 'Not consistent.'] },
      { t: 'scn', q: 'Item p has nodes f c a m p (count 2) and c b p (count 1). Its conditional pattern base is…', o: ['{f c a m : 2, c b : 1}', '{f c a m : 4, c b : 3}', '{f c a m p : 2}', '{c : 3}'], a: 0, why: 'Prefix paths with p’s node counts.', no: [null, 'Use p’s counts.', 'Exclude p.', 'That is the conditional tree.'] },
      { t: 'order', q: 'Order FP-growth.', o: ['Count items and build the f-list', 'Insert ordered transactions into the FP-tree', 'Collect an item’s conditional pattern base', 'Build the conditional FP-tree and recurse'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Node-link', 'Chains same-item nodes'], ['Header table', 'Frequent items by support'], ['Conditional tree', 'Tree of a pattern base'], ['Single path', 'All combinations frequent']], why: 'Terms.' },
      { t: 'tf', q: 'True or false: FP-growth and Apriori find the same frequent itemsets for the same min_sup.', a: true, why: 'Different algorithms, same answer.' },
      { t: 'num', q: 'How many frequent itemsets does the example have at min_sup 3?', a: 18, tol: 0, why: 'Verified by brute force.' },
      { t: 'mcq', q: 'FP-growth’s main weakness is…', o: ['Many scans', 'Candidate explosion', 'Memory for the trees', 'Wrong results'], a: 2, why: 'Tree must fit in memory.', no: ['Two only.', 'None generated.', null, 'Exact.'] }
    ],
    L: { scenario: 'Explain how FP-growth mines frequent itemsets and why it is often faster than Apriori.', model: '<p>“FP-growth scans the database <b>twice</b>. The first scan counts items and builds a <b>header table</b> of frequent items in descending support. The second inserts each transaction, with infrequent items removed and the rest in that order, into an <b>FP-tree</b>: shared prefixes increment counts, and <b>node-links</b> chain all nodes of each item. Mining starts at the least frequent item: its node-links give the <b>conditional pattern base</b> — the prefix paths weighted by the item’s counts — from which a <b>conditional FP-tree</b> is built. Each frequent item in it extends the suffix into a new pattern and the process <b>recurses</b>; a single-path tree yields all its combinations at once. There is <b>no candidate generation</b> and only two scans, so it beats Apriori on dense data, at the cost of keeping trees in <b>memory</b>.”</p>', checklist: ['Two scans', 'Header table / f-list', 'Ordered insertion and shared prefixes', 'Node-links', 'Conditional pattern base', 'Conditional tree and recursion', 'No candidates; memory trade-off'] },
    M: {
      myths: [['FP-growth finds different patterns from Apriori.', 'Same itemsets, different procedure.', ''], ['Items are inserted alphabetically.', 'Descending support order.', ''], ['Conditional bases use the prefix nodes’ counts.', 'They use the item’s node count.', ''], ['The FP-tree always fits in memory.', 'Sparse, huge data may not.', ''], ['FP-growth needs no minimum support.', 'min_sup prunes items before the tree is built.', '']],
      sheet: { def: 'Frequent-pattern mining with a compressed prefix tree.', flow: 'scan 1 → f-list → scan 2 → FP-tree → for each item bottom-up: base → conditional tree → patterns → recurse', points: ['Two scans, no candidates.', 'Descending support order shares prefixes.', 'Node-links chain an item’s nodes.', 'Base counts = item node counts.', 'Single path → all subsets.'], keywords: ['FP-tree', 'node-link', 'conditional base', 'pattern growth'], formula: 'patterns(α) = {β ∪ α : β frequent in tree(α)}' }
    }
  });
})();
