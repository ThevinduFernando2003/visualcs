/* VisualCS content — Apriori (sections A–M). Simulation: js/viz/apriori.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.defineTopic('apriori', {
    tagline: 'Find every set of items bought together often enough — level by level: <b>join</b> frequent sets into candidates, <b>prune</b> any candidate with an infrequent subset, <b>count</b>, keep the frequent ones.',
    A: {
      what: 'Apriori is a classic algorithm for <b>frequent itemset mining</b>: it finds all combinations of items that appear together in at least a minimum number of transactions (minimum support).',
      why: 'Retailers had millions of baskets and wanted to know which products are bought together. Counting every possible item combination is impossible (2ⁿ subsets). Agrawal and Srikant (1994) used the <b>Apriori property</b> to prune the search drastically.',
      problem: 'Efficiently discover frequent itemsets — the first step for association rules like “bread → butter”.',
      where: 'Market-basket analysis in supermarkets, product bundling and cross-selling on e-commerce sites, web-usage mining (pages visited together), medical co-occurrence of symptoms.',
      happens: 'Count single items, keep frequent ones (L1); combine them into 2-item candidates, discard candidates with infrequent subsets, count support, keep frequent ones (L2); repeat for 3, 4… until no candidates remain.',
      model: '<b>A sieve applied level by level.</b> Only items that pass the sieve at one level can combine into larger groups for the next level — because a group can never be more popular than any of its members.',
      outcomes: ['State and use the Apriori (anti-monotone) property.', 'Generate Cₖ from Lₖ₋₁ with the join step and apply the prune step.', 'Compute support counts and Lₖ for a given minimum support.', 'Explain why Apriori needs multiple database scans and its cost.', 'Compare Apriori with FP-Growth.']
    },
    B: {
      title: 'Planning a group trip',
      story: 'A club wants to find groups of friends who are all free on the same weekend. If Asha and Bimal can’t both make it, then no group containing both Asha and Bimal can make it either — so you never bother checking “Asha, Bimal and Chen”. You first find every pair that works, then only try trios built from working pairs, and so on.',
      life: [['🧑‍🤝‍🧑', 'Friends', 'Items.'], ['📅', 'Each person’s calendar', 'Transactions.'], ['✅', 'Group works if enough weekends match', 'Minimum support.'], ['🚫', 'Skip groups containing a failed pair', 'Pruning.'], ['🔁', 'Pairs → trios → quartets', 'Level-wise search.']],
      tech: [['🛒', 'Items I1…I5', 'Products.'], ['🧾', 'Transactions', 'Baskets.'], ['📊', 'Support count', 'How many baskets contain the itemset.'], ['✂️', 'Apriori property', 'Subsets of frequent sets are frequent.'], ['🧱', 'Cₖ / Lₖ', 'Candidates and frequent k-itemsets.']],
      map: [['Group works', 'Itemset is frequent', 'Support is a count/fraction of transactions, not a yes/no per person.'], ['Skip groups with a failed pair', 'Prune step', 'Pruning checks all (k−1)-subsets, not just pairs.'], ['Combining pairs', 'Join step', 'Only Lₖ₋₁ sets that share their first k−2 items are joined.']],
      reality: 'Apriori must scan the whole database once per level and can generate huge candidate sets when minimum support is low. FP-Growth avoids candidate generation by compressing transactions into an FP-tree.'
    },
    C: {
      intro: 'The two key ideas, then the level-wise loop.',
      math: `<div class="formula" role="img" aria-label="support of X equals count of transactions containing X divided by N"><span class="fp c1" data-tip="<b>Support</b>Fraction (or count) of transactions that contain every item of X.">support(X)</span> = |{ T : X ⊆ T }| / N</div>
        <div class="callout"><b>Apriori property (anti-monotonicity):</b> if X is frequent then <i>every</i> subset of X is frequent. Equivalently, if any subset is infrequent, X cannot be frequent — so it is pruned <i>without</i> counting.</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Apriori loop', desc: 'Scan to count C1 and keep L1; then for k = 2 onward: join L k minus 1 into C k, prune candidates with infrequent subsets, scan to count support, keep L k; stop when L k is empty.',
        nodes: [['c1', 20, 70, 150, 80, 'Scan: count C₁', 'single items', 'slate'], ['l', 200, 70, 150, 80, 'Lₖ = Cₖ ≥ min_sup', 'filter', 'green'], ['join', 380, 70, 150, 80, 'Join', 'Lₖ₋₁ ⋈ Lₖ₋₁ → Cₖ', 'blue'], ['prune', 560, 70, 150, 80, 'Prune', 'drop if subset ∉ Lₖ₋₁', 'red'], ['scan', 740, 70, 150, 80, 'Scan DB', 'count support', 'amber'], ['stop', 920, 70, 160, 80, 'Lₖ empty?', 'output ∪ Lₖ', 'purple']],
        edges: [['c1', 'l', ''], ['l', 'join', 'k = k+1'], ['join', 'prune', ''], ['prune', 'scan', ''], ['scan', 'stop', ''], ['stop', 'l', 'no', { via: [[1000, 190], [275, 190]], dash: true }]]
      },
      legend: [['blue', 'Join'], ['red', 'Prune'], ['amber', 'Database scan'], ['green', 'Filter']]
    },
    D: {
      intro: 'The textbook 9-transaction dataset (I1 Bread, I2 Milk, I3 Butter, I4 Jam, I5 Eggs). Watch candidates being joined, pruned, counted and filtered. Change minimum support to see the lattice grow or shrink.',
      whatif: 'Lower min_sup to 1 and watch candidates explode; raise it to 4 and only a few itemsets survive. Note how pruning removes candidates <b>before</b> any counting.',
      reality: 'Production systems use FP-Growth or Eclat (vertical tid-lists) and run on Spark (MLlib FPGrowth) for millions of baskets.'
    },
    E: [
      ['Count single items (C₁)', 'Scan the database and count each item.', 'Single items are the starting level.', 'Database scan', 'Transactions', 'C₁ with counts', 'Filter by min_sup.'],
      ['Keep frequent items (L₁)', 'Discard items below min_sup.', 'Infrequent items can never be in a frequent set.', 'Support filter', 'C₁', 'L₁', 'Join to make 2-itemsets.'],
      ['Join step', 'Combine pairs of Lₖ₋₁ sets that share their first k−2 items to form Cₖ.', 'Generates each candidate exactly once.', 'Candidate generator', 'Lₖ₋₁', 'Raw Cₖ', 'Prune.'],
      ['Prune step', 'Remove any candidate with a (k−1)-subset not in Lₖ₋₁.', 'Apriori property: such candidates cannot be frequent — no need to count them.', 'Apriori property check', 'Raw Cₖ', 'Pruned Cₖ', 'Count support.'],
      ['Count support', 'Scan the database to count each remaining candidate.', 'Support decides frequency.', 'Database scan', 'Pruned Cₖ', 'Cₖ with counts', 'Filter.'],
      ['Keep frequent k-itemsets (Lₖ)', 'Keep candidates with count ≥ min_sup; repeat with k + 1 until Lₖ is empty.', 'Level-wise search continues only while sets remain.', 'Support filter', 'Cₖ', 'Lₖ, then all frequent itemsets', 'Generate association rules.']
    ],
    F: [
      { term: 'Itemset', def: 'A set of one or more items; a k-itemset has k items.', purpose: 'Unit of frequent-pattern mining.', how: 'Usually stored in lexicographic order.', example: '{Bread, Milk} is a 2-itemset.', related: 'Transaction', deep: '<p>With n items there are 2ⁿ − 1 non-empty itemsets — the search space Apriori prunes.</p>' },
      { term: 'Support', alias: ['support count', 'min_sup', 'minimum support'], def: 'Number (or fraction) of transactions containing the itemset.', purpose: 'Measures how common a pattern is.', how: 'support(X) = count(X)/N.', example: '{I1,I2} appears in 4 of 9 → 44.4%.', related: 'Frequent itemset', deep: '<p>Choose min_sup with care: too high misses interesting rare patterns; too low causes candidate explosion.</p>' },
      { term: 'Frequent itemset', def: 'An itemset whose support ≥ min_sup.', purpose: 'Input to rule generation.', how: 'Found level by level as Lₖ.', example: 'L₃ = {I1,I2,I3}, {I1,I2,I5}.', related: 'Closed / maximal itemsets', deep: '<p><b>Closed</b> frequent itemsets have no superset with the same support; <b>maximal</b> have no frequent superset — compact summaries of all frequent sets.</p>' },
      { term: 'Apriori property', alias: ['anti-monotone', 'downward closure'], def: 'All non-empty subsets of a frequent itemset are frequent.', purpose: 'Enables pruning.', how: 'support(X ∪ Y) ≤ support(X).', example: '{I1,I3,I5} infrequent ⇒ {I1,I2,I3,I5} pruned.', related: 'Prune step', deep: '<p>Also called downward closure or the anti-monotone property of support.</p>' },
      { term: 'Join step', alias: ['join', 'candidate generation'], def: 'Generating Cₖ by joining Lₖ₋₁ with itself.', purpose: 'Create candidate k-itemsets.', how: 'Join two sets if their first k−2 items match and last items differ.', example: '{I1,I2} ⋈ {I1,I3} → {I1,I2,I3}.', related: 'Prune', deep: '<p>Ordering items guarantees each candidate is produced once.</p>' },
      { term: 'Prune step', alias: ['prune', 'pruning'], def: 'Removing candidates that have an infrequent (k−1)-subset.', purpose: 'Avoid counting impossible candidates.', how: 'Check each (k−1)-subset against Lₖ₋₁.', example: '{I1,I3,I5} pruned because {I3,I5} ∉ L₂.', related: 'Apriori property', deep: '<p>Pruning happens before the database scan — it saves I/O.</p>' },
      { term: 'FP-Growth', alias: ['fp-tree'], def: 'Frequent-pattern mining without candidate generation using a compressed prefix tree.', purpose: 'Faster than Apriori on dense data.', how: 'Two scans: build FP-tree, then mine conditional pattern bases recursively.', example: 'Spark MLlib FPGrowth.', related: 'Apriori', deep: '<p>Two database scans regardless of pattern length; memory use depends on how well transactions compress.</p>' }
    ],
    G: function () {
      const B = VCS.algo.basket, T = B.tx.map(t => t[1]);
      const res = VCS.algo.apriori(T, 2);
      const s = set => '{' + set.join(',') + '}';
      const steps = [['Transactions (min_sup = 2)', `<div class="table-wrap"><table class="data"><thead><tr><th>TID</th><th>Items</th></tr></thead><tbody>${B.tx.map(t => `<tr><td>${t[0]}</td><td>${t[1].join(', ')}</td></tr>`).join('')}</tbody></table></div><p class="faint">I1 Bread · I2 Milk · I3 Butter · I4 Jam · I5 Eggs</p>`]];
      res.levels.forEach(l => {
        const pr = l.pruned.length ? `\npruned: ${l.pruned.map(p => `${s(p.set)} (subset ${s(p.bad)} not frequent)`).join('; ')}` : '';
        steps.push([`Level ${l.k}: C${l.k} → L${l.k}`, `<div class="calc">${l.k > 1 ? `joined: ${l.joined.map(s).join(' ') || '—'}${pr}\n` : ''}C${l.k} counts: ${l.C.map(c => `${s(c.set)}:${c.n}`).join('  ') || '—'}\nL${l.k}: <span class="hl">${l.L.map(c => `${s(c.set)}:${c.n}`).join('  ') || '∅ (stop)'}</span></div>`]);
      });
      const all = res.levels.flatMap(l => l.L);
      return {
        intro: 'The Han & Kamber AllElectronics example, computed live.',
        steps,
        result: `<p><b>${all.length} frequent itemsets</b>; the largest are ${res.levels[res.levels.length - 2] ? res.levels[res.levels.length - 2].L.map(c => s(c.set)).join(' and ') : '—'}.</p>`,
        interpret: '{I1, I2, I5} — Bread, Milk and Eggs — appears together in 2 baskets. Association-rule generation will turn such sets into rules like {Bread, Eggs} → Milk.',
        tryit: ['With min_sup = 3, what is L₂?', `<div class="calc">L₂ = ${VCS.algo.apriori(T, 3).levels[1].L.map(c => `${s(c.set)}:${c.n}`).join('  ')}</div>`]
      };
    },
    H: {
      tables: [{ title: 'Apriori vs FP-Growth vs Eclat', head: ['Aspect', 'Apriori', 'FP-Growth', 'Eclat'], rows: [['Approach', 'Breadth-first, candidates', 'Pattern growth, FP-tree', 'Depth-first, tid-list intersection'], ['DB scans', 'One per level', 'Two', 'One (to build tid-lists)'], ['Candidate generation', 'Yes', 'No', 'Implicit'], ['Memory', 'Candidate sets', 'FP-tree', 'Tid-lists'], ['Best for', 'Teaching, sparse data, small k', 'Dense/large data', 'Medium data, fast intersections']] }],
      choose: { options: ['Apriori', 'FP-Growth'], questions: [['Is the database very large or dense?', [0, 3], [2, 1], 'FP-Growth avoids repeated scans and candidate explosion.'], ['Do you need the simplest algorithm to explain/implement?', [3, 0], [0, 2], 'Apriori is easy to explain level by level.'], ['Is min_sup very low?', [0, 3], [1, 1], 'Low min_sup explodes Apriori’s candidates.']] }
    },
    I: {
      adv: [['Simple', 'Easy to understand and implement.'], ['Complete', 'Finds all frequent itemsets for a min_sup.'], ['Pruning', 'Apriori property removes many candidates.'], ['Parallelisable counting', 'Support counting splits across partitions.']],
      dis: [['Many scans', 'One full database scan per level.'], ['Candidate explosion', 'Huge Cₖ at low support.'], ['Support threshold choice', 'Too high misses rare but valuable patterns.'], ['Ignores quantities/time', 'Binary presence only.']],
      lim: [['Very large dense datasets', 'Use FP-Growth/Eclat.'], ['Rare but important patterns (rare diseases)', 'Use rare-pattern mining.'], ['Sequential patterns (order matters)', 'Use GSP/PrefixSpan.']],
      apps: [['Supermarkets', 'Shelf placement and bundle offers.'], ['E-commerce', '“Frequently bought together”.'], ['Web usage mining', 'Pages visited in the same session.'], ['Healthcare', 'Co-occurring diagnoses/medications.'], ['Fraud', 'Combinations of risk indicators.']]
    },
    J: {
      defs: [['Apriori algorithm', `A ${kw('level-wise')}, ${kw('breadth-first')} algorithm for ${kw('frequent itemset mining')} using ${kw('candidate generation')} and the ${kw('Apriori property')}.`], ['Apriori property', `${kw('All subsets of a frequent itemset must be frequent')} (anti-monotonicity of support).`], ['Support', `support(X) = ${kw('count of transactions containing X')} / N.`]],
      two: [['State the Apriori property.', '<p>Every non-empty <mark class="kw">subset of a frequent itemset is frequent</mark>; equivalently, any superset of an infrequent itemset is infrequent.</p>'], ['What are the join and prune steps?', '<p><mark class="kw">Join</mark>: Lₖ₋₁ ⋈ Lₖ₋₁ → Cₖ. <mark class="kw">Prune</mark>: delete candidates with any (k−1)-subset not in Lₖ₋₁.</p>'], ['Give one limitation of Apriori.', '<p>Multiple <mark class="kw">database scans</mark> / huge <mark class="kw">candidate sets</mark>.</p>']],
      five: [['Explain the Apriori algorithm with its pseudocode steps.', '<pre>L1 = frequent 1-itemsets\nfor (k = 2; L(k-1) ≠ ∅; k++):\n   Ck = apriori_gen(L(k-1))   // join + prune\n   for each transaction t: increment count of c ∈ Ck contained in t\n   Lk = {c ∈ Ck | count ≥ min_sup}\nreturn ∪ Lk</pre><p>Explain each line (1 mark each).</p>'], ['How does the Apriori property improve efficiency?', '<ul><li>Search space 2ⁿ.</li><li>Infrequent itemsets cannot have frequent supersets.</li><li>Prune candidates <mark class="kw">before counting</mark>.</li><li>Fewer candidates → less I/O.</li><li>Example: {I1,I2,I3,I5} pruned since {I1,I3,I5} ∉ L₃.</li></ul>']],
      ten: [['Find all frequent itemsets using Apriori for the given transactions (min_sup = 2) and explain each step.', '<p>Write C₁/L₁, C₂ (join), C₂ counts, L₂, C₃ join + prune, C₃ counts, L₃, C₄ join + prune → ∅. Use Section G’s tables exactly. Finish with the list of frequent itemsets and a sentence on how rules are generated next.</p>']],
      compare: [['Compare Apriori and FP-Growth.', '<p>Use the Section H table (approach, scans, candidates, memory, suitability).</p>']],
      numerical: [['Transactions: {A,B,C}, {A,B}, {A,C}, {B,C}, {A,B,C,D}. min_sup = 3. Find L₁ and L₂.', ('<div class="calc">counts: A:4  B:4  C:4  D:1  → L₁ = {A},{B},{C}\nC₂: {A,B}:3  {A,C}:3  {B,C}:3  → L₂ = all three\nC₃: {A,B,C}:2 → not frequent → stop</div>')]],
      marks: '<ul class="mb-0"><li>Correct C₁/L₁: 1.</li><li>Join/prune shown: 3.</li><li>Correct counts and Lₖ: 4.</li><li>Final answer + explanation: 2.</li></ul>',
      keywords: ['frequent itemset', 'support', 'minimum support', 'candidate itemset Cₖ', 'Lₖ', 'join step', 'prune step', 'Apriori property', 'database scan', 'FP-Growth']
    },
    K: [
      { t: 'tf', q: 'True or false: if {Milk, Bread} is infrequent, {Milk, Bread, Eggs} can still be frequent.', a: false, why: 'False. A superset cannot be more frequent than its subset (Apriori property).' },
      { t: 'mcq', q: 'Which C₃ candidate is pruned if L₂ = {AB, AC, BC, BD}?', o: ['ABC', 'BCD', 'Both', 'Neither'], a: 1, why: 'Join gives ABC (from AB, AC) and BCD (from BC, BD). BCD has subset CD ∉ L₂ → pruned; ABC’s subsets AB, AC, BC are all frequent.', no: ['All its subsets are in L₂.', null, 'ABC survives.', 'BCD fails.'] },
      { t: 'num', q: 'Support count of {I1, I2} in the textbook dataset?', a: 4, tol: 0, why: 'T100, T400, T800, T900 contain both I1 and I2.' },
      { t: 'fill', q: 'The step that removes candidates having an infrequent subset is the ____ step.', a: ['prune', 'pruning'], why: 'Prune before counting.' },
      { t: 'order', q: 'Order one Apriori level (k ≥ 2).', o: ['Join Lₖ₋₁ with itself', 'Prune candidates with infrequent subsets', 'Scan the database to count support', 'Keep candidates with count ≥ min_sup'], why: 'Join → prune → count → filter.' },
      { t: 'num', q: 'With 6 items, how many possible non-empty itemsets are there?', a: 63, tol: 0, why: '2⁶ − 1 = 63.' },
      { t: 'scn', q: 'Mining 50 million baskets with Apriori takes days because candidate sets are huge. Best fix?', o: ['Lower min_sup', 'Use FP-Growth (e.g. Spark MLlib)', 'Add more items', 'Count by hand'], a: 1, why: 'FP-Growth avoids candidate generation and repeated scans.', no: ['Makes it worse.', null, 'Worse.', 'No.'] },
      { t: 'match', q: 'Match each symbol to its meaning.', o: [['Cₖ', 'Candidate k-itemsets'], ['Lₖ', 'Frequent k-itemsets'], ['min_sup', 'Support threshold'], ['support(X)', 'Fraction of transactions containing X']], why: 'Notation used in every Apriori exam.' },
      { t: 'mcq', q: 'How many database scans does Apriori need if the largest frequent itemset has 4 items?', o: ['1', '2', 'About 4–5', '16'], a: 2, why: 'One scan per level: k = 1…4, plus possibly a scan for C₅ if non-empty after pruning.', no: ['That is not enough.', 'That is FP-Growth.', null, 'No.'] },
      { t: 'tf', q: 'True or false: Apriori considers the order in which items were added to the basket.', a: false, why: 'False. Itemsets are unordered; sequence mining handles order.' }
    ],
    L: { scenario: 'A supermarket manager asks how the computer could find products customers buy together, without checking every possible combination of 5,000 products.', model: '<p>“The trick is a simple rule: a group of products can’t be bought together more often than any single product in it. So the computer first counts single products and throws away rarely bought ones. Then it pairs up only the popular ones and counts those pairs, keeping pairs that appear in enough baskets (the <b>minimum support</b>). For trios, it only tries trios whose every pair was popular — anything else is <b>pruned</b> without counting. It repeats until no bigger groups survive. The result is every frequently bought combination, like bread + milk + eggs, which we then turn into rules for promotions. For very large data we’d use a faster cousin called FP-Growth.”</p>', checklist: ['Support / minimum support', 'Apriori property (subsets of frequent sets are frequent)', 'Level-wise: singles → pairs → trios', 'Join and prune', 'Output frequent itemsets → rules', 'Scalability (FP-Growth)'] },
    M: {
      myths: [['Apriori finds rules directly.', 'It finds frequent itemsets; rules are generated afterwards.', ''], ['Pruning happens after counting.', 'Pruning happens before the scan — that is the saving.', ''], ['Higher-level itemsets can be more frequent.', 'Support can only stay equal or decrease as sets grow.', ''], ['Apriori scans the database once.', 'Once per level.', ''], ['Join combines any two sets.', 'Only sets sharing their first k−2 items.', '']],
      sheet: { def: 'Level-wise frequent-itemset mining using join, prune (Apriori property) and support counting.', flow: 'C₁ → L₁ → [join Lₖ₋₁ → prune by subsets → scan count → Lₖ] repeat until Lₖ = ∅', points: ['support(X) = count/N; frequent if ≥ min_sup.', 'Apriori property: subsets of frequent sets are frequent.', 'Join only sets sharing first k−2 items.', 'One DB scan per level; candidate explosion at low support.', 'FP-Growth: no candidates, 2 scans.'], keywords: ['support', 'frequent itemset', 'join', 'prune', 'Apriori property'] }
    }
  });
})();
