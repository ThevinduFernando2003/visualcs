/* VisualCS content — hash tables: hash functions (division, multiplication, polynomial string hashing, universal hashing), separate chaining, open addressing with linear probing, quadratic probing and double hashing, primary clustering, load factor and expected probe counts, deletion with tombstones, and resizing with amortised O(1) inserts (sections A–M). Simulation: js/viz/hash-tables.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('hash-tables', {
    tagline: 'A <b>hash table</b> turns a key into an array index, so lookup takes O(1) on average instead of O(log n). Nine keys go into 11 slots with h(k) = k mod 11, and collisions are inevitable. <b>Chaining</b> keeps a short list in each slot. <b>Linear probing</b> walks to the next free slot until the keys clump into one run of 9, at 2.9 probes per key. <b>Double hashing</b> spreads them out. Keep the <b>load factor</b> α low and the table stays fast.',
    A: {
      what: '<p><b>Idea.</b> Store n items in an array of m slots. Place key k at slot <b>h(k)</b>, where h is a <b>hash function</b> mapping keys to 0..m − 1. If h spreads keys evenly, insert, search and delete take <b>O(1) expected</b> time. The <b>load factor α = n/m</b> controls how full the table is.</p><p><b>Hash functions:</b></p><ul><li><b>Division</b>: h(k) = k mod m. Choose m prime and away from powers of 2.</li><li><b>Multiplication</b>: h(k) = ⌊m·frac(k·A)⌋ with A ≈ (√5 − 1)/2. Here m may be a power of 2.</li><li><b>Strings</b>: the polynomial hash h = Σ cᵢ·Bⁿ⁻¹⁻ⁱ mod p, computed with Horner’s rule. “cat” and “act” get different hashes because character position matters.</li><li><b>Universal hashing</b>: pick h<sub>a,b</sub>(k) = ((ak + b) mod p) mod m at random, so that no fixed set of keys is bad for every choice. This defends against adversarial inputs.</li></ul><p><b>Collisions</b> are unavoidable: by the pigeonhole principle, and by the birthday paradox they appear once n ≈ √m. There are two ways to resolve them.</p><ul><li><b>Separate chaining</b>: each slot holds a linked list. A successful search takes about 1 + α/2 probes and an unsuccessful one 1 + α. α may exceed 1.</li><li><b>Open addressing</b>: every item lives in the array itself. On a collision, follow a <b>probe sequence</b> h(k, i) for i = 0, 1, 2…<ul><li><b>Linear probing</b> h(k) + i is cache-friendly but suffers <b>primary clustering</b>: occupied runs grow and merge. An unsuccessful search costs ½(1 + 1/(1 − α)²), which is 8.5 probes at α = 0.75.</li><li><b>Quadratic probing</b> h(k) + c₁i + c₂i² breaks the runs.</li><li><b>Double hashing</b> h₁(k) + i·h₂(k) gives each key its own step and behaves almost like ideal uniform hashing: 1/(1 − α) = 4 probes at α = 0.75.</li></ul></li><li>Deleting under open addressing needs a <b>tombstone</b>; otherwise later searches would stop early at the gap.</li></ul><p><b>Resizing.</b> When α passes a threshold (about 0.75), allocate a table twice the size and re-insert everything. One resize costs O(n), but doubling makes the total copying less than 2n, so the <b>amortised</b> cost per insert is O(1). With 100 inserts starting from capacity 4 there are 6 resizes and 189 copies, an average of 2.89 operations per insert.</p><p><b>Example.</b> Insert 27, 18, 29, 28, 39, 13, 16, 42, 17 into m = 11 with h(k) = k mod 11 (home slots 5, 7, 7, 6, 6, 2, 5, 9, 6):</p><ul><li>Chaining gives a longest chain of 3 (slot 6: 28, 39, 17).</li><li>Linear probing needs 26 probes (2.89 per key) and leaves a single circular run of 9.</li><li>Double hashing with h₂ = 1 + k mod 9 needs 19 probes.</li></ul>',
      why: 'Hash tables are the most common data structure after arrays: dictionaries, sets, caches, symbol tables, database hash joins and deduplication all depend on O(1) lookup, and their speed depends on understanding collisions and load.',
      problem: 'Store and find keys in constant expected time, handling collisions and growth gracefully.',
      where: 'Python dict and set, Java HashMap, C++ unordered_map, compiler symbol tables, database hash joins and indexes, caches (memcached), routers, Bloom filters and deduplication.',
      happens: 'Hash the key → go to slot h(k) → on collision follow the chain or probe sequence → insert / find / tombstone → resize when α exceeds the threshold.',
      model: '<b>A cloakroom with numbered hooks:</b> your ticket number (hash) says which hook to use. If it is taken, the attendant either hangs a second coat on the same hook (chaining) or tries the next free hook along (linear probing). When the room is three-quarters full, things slow down, so they move to a room twice the size.',
      outcomes: ['Explain hashing, collisions and load factor.', 'Compare division, multiplication, string and universal hash functions.', 'Insert and search with chaining and with linear, quadratic and double-hashing probes.', 'Explain primary clustering and expected probe formulas.', 'Handle deletion with tombstones.', 'Show resizing gives amortised O(1) inserts.']
    },
    B: {
      title: 'Session cache under attack',
      story: 'A web service kept user sessions in a hash table keyed by a token the client supplied. Someone discovered that the service used a fixed, simple hash. They sent thousands of tokens crafted to hash to the same slot, and every lookup turned into a walk along one enormous chain. CPU usage jumped to 100 % with very little traffic. The fix was a keyed, randomised hash function (universal hashing in practice), which makes collisions unpredictable to outsiders. Most modern languages now randomise their string hashes for the same reason.',
      life: [['🧥', 'Cloakroom hooks by ticket number', 'Slots.'], ['📬', 'Pigeonholes by surname initial', 'Buckets.'], ['🅿️', 'Next free parking space', 'Linear probing.'], ['📞', 'Phone contacts by name', 'Dictionary.'], ['🏨', 'Moving to a bigger hotel when full', 'Resizing.']],
      tech: [['Python dict', 'Open addressing, perturbed probing', ''], ['Java HashMap', 'Chaining → trees for long chains', ''], ['SipHash', 'Keyed hash against flooding', ''], ['Database hash join', 'Build + probe phases', '']],
      map: [['Ticket number', 'Hash value', ''], ['Same hook', 'Collision', ''], ['Next free hook', 'Probe sequence', ''], ['Room ¾ full', 'Load factor', '']],
      reality: 'Hash flooding was a real class of denial-of-service attack against many web frameworks in 2011, which is why string hashing is now seeded randomly at start-up.'
    },
    C: {
      intro: 'Hash, collide, resolve, resize.',
      math: `<div class="formula">α = n/m · division h(k) = k mod m · multiplication h(k) = ⌊m·frac(kA)⌋ · universal ((ak + b) mod p) mod m</div>
        <div class="formula">chaining: S = 1 + α/2, U = 1 + α · linear: S = ½(1 + 1/(1 − α)), U = ½(1 + 1/(1 − α)²)</div>
        <div class="formula">uniform/double: S = (1/α) ln(1/(1 − α)), U = 1/(1 − α) · doubling: total copies &lt; 2n ⇒ amortised O(1)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Collision resolution', desc: 'Two families of strategy.',
        nodes: [['k', 10, 80, 150, 60, 'Key k', 'e.g. 39', 'slate'], ['h', 220, 80, 170, 60, 'h(k) = k mod 11', 'slot 6', 'blue'], ['ch', 470, 10, 220, 60, 'Chaining', 'list in slot', 'green'], ['oa', 470, 150, 220, 60, 'Open addressing', 'probe sequence', 'amber'], ['lp', 770, 100, 150, 50, 'Linear', '+i', 'red'], ['dh', 770, 165, 150, 50, 'Double', '+i·h₂(k)', 'purple'], ['rs', 960, 10, 130, 60, 'Resize', 'α > 0.75', 'slate']],
        edges: [['k', 'h', ''], ['h', 'ch', ''], ['h', 'oa', ''], ['oa', 'lp', ''], ['oa', 'dh', ''], ['ch', 'rs', '']]
      },
      legend: [['green', 'α may exceed 1'], ['red', 'primary clustering'], ['purple', '≈ uniform hashing'], ['slate', 'amortised O(1)']]
    },
    D: {
      intro: 'Insert nine keys into an 11-slot table and watch each one hash to its home slot. With chaining the lists grow; with open addressing you can follow every probe along linear, quadratic or double-hashing sequences and watch the clusters form. Then fill large tables to rising load factors, compare measured probe counts with the formulas, and watch a growing table double in size. The sliders set the table size m and the load factor α.',
      whatif: 'Push the load factor to 0.95 with linear probing. How many probes does an unsuccessful search take, and why does double hashing suffer less?',
      reality: 'Production tables also store a few hash bits per slot and probe in groups that fit a cache line (Swiss tables), so a probe costs little more than a memory read.'
    },
    E: [
      ['Hash', 'h(k) = k mod 11.', 'Home slot.', '5, 7, 7, 6, 6, 2, 5, 9, 6', 'Key', 'Slot', 'Collide.'],
      ['Chaining', 'Append to slot list.', 'Simple.', 'longest chain 3', 'Slot', 'Lists', 'Probe.'],
      ['Linear probing', 'Try h, h+1, h+2…', 'In-array.', '26 probes, one run of 9', 'Slot', 'Table', 'Spread.'],
      ['Quadratic / double', 'Jump further.', 'Break clusters.', '17 / 19 probes', 'h₂(k)', 'Table', 'Load.'],
      ['Load factor', 'Probes vs α.', 'Performance.', 'α = 0.75: 8.5 vs 4 (unsuccessful)', 'α', 'Probes', 'Grow.'],
      ['Resize', 'Double when α > 0.75.', 'Amortised O(1).', '100 inserts: 189 copies', 'n', 'Capacity', 'Use.']
    ],
    F: [
      { term: 'Hash function', alias: ['hash function', 'hashing', 'h(k)'], def: 'Maps a key to a slot 0..m − 1.', purpose: 'Direct addressing.', how: 'Division, multiplication, polynomial.', example: 'k mod 11.', related: 'Universal hashing', deep: '<p>Should be fast, deterministic and spread keys evenly.</p>' },
      { term: 'Collision', alias: ['collision', 'hash collision'], def: 'Two keys with the same hash.', purpose: 'Must be resolved.', how: 'Chaining or probing.', example: '18 and 29 → 7.', related: 'Load factor', deep: '<p>Birthday paradox: expect one after about √(πm/2) keys.</p>' },
      { term: 'Load factor', alias: ['load factor', 'alpha', 'α'], def: 'α = n/m.', purpose: 'Predicts cost.', how: 'Resize above a threshold.', example: '9/11 = 0.82.', related: 'Resizing', deep: '<p>Open addressing needs α &lt; 1.</p>' },
      { term: 'Separate chaining', alias: ['chaining', 'separate chaining'], def: 'A list per slot.', purpose: 'Simple, tolerant of high α.', how: 'Append; search the list.', example: 'Slot 6: 28, 39, 17.', related: 'Open addressing', deep: '<p>Java converts long chains to balanced trees.</p>' },
      { term: 'Open addressing', alias: ['open addressing', 'linear probing', 'quadratic probing', 'probing', 'probe sequence'], def: 'Items stored in the array; probe on collision.', purpose: 'Cache-friendly, no pointers.', how: 'h(k, i) for i = 0, 1, 2…', example: 'Linear: h + i.', related: 'Primary clustering', deep: '<p>Robin Hood hashing evens out probe lengths.</p>' },
      { term: 'Double hashing', alias: ['double hashing', 'h2'], def: 'Step size h₂(k) per key.', purpose: 'Avoid clustering.', how: 'h₁ + i·h₂ mod m.', example: 'h₂ = 1 + k mod 9.', related: 'Open addressing', deep: '<p>h₂ must be non-zero and coprime to m.</p>' },
      { term: 'Primary clustering', alias: ['primary clustering', 'clustering', 'cluster'], def: 'Runs of occupied slots that grow and merge.', purpose: 'Explains linear probing slowdown.', how: 'Any key hitting a run extends it.', example: 'One run of 9.', related: 'Load factor', deep: '<p>Quadratic probing has milder secondary clustering.</p>' }
    ],
    G: function () {
      const S = VCS.sh, K = S.HKEYS, m = S.M, ch = S.chainInsert(K, m), lin = S.openInsert(K, m, 'linear'), qd = S.openInsert(K, m, 'quadratic'), db = S.openInsert(K, m, 'double'), T = S.theory, rs = S.resize(100);
      const ms = S.measure('linear', 1009, 0.75), md = S.measure('double', 1009, 0.75);
      return {
        intro: 'Keys 27, 18, 29, 28, 39, 13, 16, 42, 17 into m = 11 slots with h(k) = k mod 11 (α = 9/11 ≈ 0.82).',
        steps: [
          ['Home slots', `<div class="calc">${K.map(k => `${k}→${S.hDiv(k, m)}`).join(' · ')}</div>`],
          ['Chaining', `<div class="calc">${ch.T.map((c, i) => c.length ? `[${i}] ${c.join('→')}` : '').filter(Boolean).join(' · ')}; longest chain ${ch.maxLen}; average successful search ${ch.avgSucc.toFixed(3)} probes</div>`],
          ['Linear probing', `<div class="calc">table ${lin.T.map(v => v === null ? '·' : v).join(' ')}; probes ${lin.log.map(l => l.seq.length).join('+')} = ${lin.total}; runs ${S.clusters(lin.T).join(', ')}</div>`],
          ['Quadratic (h + i + 3i²)', `<div class="calc">${qd.total} probes; runs ${S.clusters(qd.T).join(', ')}</div>`],
          ['Double (h₂ = 1 + k mod 9)', `<div class="calc">${db.total} probes; runs ${S.clusters(db.T).join(', ')}</div>`],
          ['Theory at α = 0.75', `<div class="calc">linear U = ${T.linU(0.75)}, S = ${T.linS(0.75)} · uniform U = ${T.uniU(0.75)}, S = ${T.uniS(0.75).toFixed(3)} · measured (m = 1009): linear ${ms.uns.toFixed(2)} / ${ms.succ.toFixed(2)}, double ${md.uns.toFixed(2)} / ${md.succ.toFixed(2)}</div>`],
          ['Resizing', `<div class="calc">100 inserts from capacity 4, max load 0.75: ${rs.ev.length} doublings → capacity ${rs.cap}; ${rs.copies} copies → ${rs.amort.toFixed(2)} operations per insert</div>`]
        ],
        result: '<p>Linear probing packs the keys into one long run; double hashing scatters them. Measured probe counts on a large table follow the formulas closely.</p>',
        interpret: 'Below α ≈ 0.5 every method is fast; the differences explode as the table fills, which is why tables resize around 0.75.',
        tryit: ['Unsuccessful linear-probe search at α = 0.9?', '<div class="calc">½(1 + 1/0.01) = <span class="hl">50.5</span></div>'],
        verify: { home: K.map(k => S.hDiv(k, m)), maxLen: ch.maxLen, chS: +ch.avgSucc.toFixed(4), lin: lin.T, lt: lin.total, qt: qd.total, dt: db.total, runs: S.clusters(lin.T), rs: [rs.ev.length, rs.cap, rs.copies], ms: [ms.uns, ms.succ], md: [md.uns, md.succ] }
      };
    },
    H: {
      tables: [
        { title: 'Expected probes (formulas)', head: ['α', 'Chaining S / U', 'Linear S / U', 'Uniform (double) S / U'], rows: [['0.5', '1.25 / 1.5', '1.5 / 2.5', '1.39 / 2'], ['0.75', '1.38 / 1.75', '2.5 / 8.5', '1.85 / 4'], ['0.9', '1.45 / 1.9', '5.5 / 50.5', '2.56 / 10']] },
        { title: 'Nine keys in 11 slots', head: ['Method', 'Total probes', 'Occupied runs'], rows: [['Chaining', '— (longest chain 3)', '—'], ['Linear', '26', '9'], ['Quadratic', '17', '6, 3'], ['Double hashing', '19', '3, 6']] },
        { title: 'Hash table vs alternatives', head: ['Structure', 'Search', 'Ordered iteration', 'Worst case'], rows: [['Hash table', 'O(1) expected', 'No', 'O(n)'], ['Balanced BST', 'O(log n)', 'Yes', 'O(log n)'], ['Sorted array', 'O(log n)', 'Yes', 'O(n) insert'], ['Bloom filter', 'O(k)', 'No', 'False positives']] }
      ],
      choose: { options: ['Chaining', 'Linear probing', 'Double hashing', 'Balanced BST'], questions: [['High, unpredictable load; simple code', [3, 0, 1, 1], [1, 0, 0, 0], 'α may exceed 1.'], ['Speed-critical, cache-friendly, α kept ≤ 0.7', [1, 3, 2, 0], [0, 1, 0, 0], 'Sequential memory.'], ['Open addressing at α ≈ 0.85', [1, 0, 3, 0], [0, 0, 1, 0], 'No clustering.'], ['Need range queries in key order', [0, 0, 0, 3], [0, 0, 0, 1], 'Ordered.']] }
    },
    I: {
      adv: [['O(1) expected', 'Fastest lookup.'], ['Flexible keys', 'Any hashable type.'], ['Simple API', 'Insert, find, delete.'], ['Amortised growth', 'Doubling.']],
      dis: [['O(n) worst case', 'Bad hash or attack.'], ['No ordering', 'No range queries.'], ['Resize pauses', 'One slow insert.']],
      lim: [['Needs good hash', 'Keys must hash well.'], ['Memory slack', 'α &lt; 1 wastes space.'], ['Deletion is tricky', 'Tombstones in open addressing.']],
      apps: [['Dictionaries / sets', ''], ['Caches', ''], ['Symbol tables', ''], ['Hash joins', '']]
    },
    J: {
      defs: [['Load factor', `${kw('α = n/m')}, items per slot.`], ['Primary clustering', `Linear probing builds ${kw('long runs')} of occupied slots.`], ['Universal hashing', `Choose the hash function ${kw('at random')} from a family.`]],
      two: [['Why choose m prime for division hashing?', '<p>Avoid patterns in keys sharing factors with m.</p>'], ['Why tombstones?', '<p>An empty gap would end later searches early.</p>'], ['Why does doubling give amortised O(1)?', '<p>Total copies form a geometric series &lt; 2n.</p>']],
      five: [['Insert a key set with linear probing and with chaining.', '<p>Tables and probe counts.</p>'], ['Compare linear probing and double hashing.', '<p>Clustering, formulas.</p>']],
      ten: [['Explain hash tables: hash functions, collision resolution strategies, load factor analysis and resizing.', '<p>Full answer.</p>']],
      numerical: [['Unsuccessful linear probe at α = 0.75?', '<div class="calc"><span class="hl">8.5</span></div>'], ['Uniform hashing unsuccessful at α = 0.75?', '<div class="calc"><span class="hl">4</span></div>'], ['39 mod 11?', '<div class="calc"><span class="hl">6</span></div>']],
      marks: '<ul class="mb-0"><li>Hashing: 2.</li><li>Traces: 4.</li><li>Analysis: 4.</li></ul>',
      keywords: ['hash function', 'collision', 'load factor', 'chaining', 'open addressing', 'linear probing', 'quadratic probing', 'double hashing', 'primary clustering', 'tombstone', 'rehashing', 'amortised', 'universal hashing', 'birthday paradox', 'polynomial hash']
    },
    K: [
      { t: 'num', q: 'Home slot of key 39 with h(k) = k mod 11?', a: 6, tol: 0, why: '39 = 3·11 + 6.' },
      { t: 'mcq', q: 'Primary clustering is a problem of…', o: ['linear probing', 'separate chaining', 'double hashing', 'universal hashing'], a: 0, why: 'Runs grow.', no: [null, 'Lists per slot.', 'Spreads.', 'A hash family.'] },
      { t: 'tf', q: 'True or false: with separate chaining the load factor can exceed 1.', a: true, why: 'Lists hold several items.' },
      { t: 'tf', q: 'True or false: in open addressing you can delete by simply emptying the slot.', a: false, why: 'Use a tombstone.' },
      { t: 'fill', q: 'The ratio n/m of stored items to slots is the ____ factor.', a: ['load'], why: 'Load factor.' },
      { t: 'num', q: 'Expected unsuccessful probes for uniform hashing at α = 0.8?', a: 5, tol: 0.01, why: '1/(1 − 0.8).' },
      { t: 'mcq', q: 'Doubling a full table and rehashing gives inserts that are…', o: ['amortised O(1)', 'always O(1)', 'O(log n)', 'O(n) each'], a: 0, why: 'Geometric copies.', no: [null, 'Resize steps are O(n).', 'No.', 'Only rarely.'] },
      { t: 'match', q: 'Match the probe sequence.', o: [['Linear', 'h(k) + i'], ['Quadratic', 'h(k) + c₁i + c₂i²'], ['Double', 'h₁(k) + i·h₂(k)'], ['Chaining', 'No probing; list in slot']], why: 'Sequences.' },
      { t: 'scn', q: 'A service is slowed by requests whose keys all collide in its hash table. Best fix?', o: ['Use a randomised (keyed or universal) hash function', 'Increase the table size', 'Switch to linear probing', 'Lower the load factor threshold'], a: 0, why: 'Attackers can no longer predict collisions.', no: [null, 'Same slot still.', 'Worse.', 'Does not stop crafted keys.'] },
      { t: 'order', q: 'Order inserting into an open-addressing table.', o: ['Compute h(k)', 'Check slot h(k, 0)', 'If occupied, compute the next probe', 'Store k in the first empty slot', 'Resize if α exceeds the threshold'], why: 'Insert.' }
    ],
    L: { scenario: 'Explain how a hash table works and stays fast.', model: '<p>“A hash table stores keys in an array of m slots at index h(k), for example k mod m with m prime, giving O(1) expected operations. Collisions are inevitable. Separate chaining keeps a list per slot, with about 1 + α/2 probes for a hit, where α = n/m. Open addressing probes for another slot: linear probing (h + i) is cache-friendly but forms clusters — unsuccessful searches cost ½(1 + 1/(1 − α)²), 8.5 at α = 0.75 — while double hashing (h₁ + i·h₂) behaves like uniform hashing at 1/(1 − α) = 4. Inserting 27, 18, 29, 28, 39, 13, 16, 42, 17 into 11 slots, linear probing needs 26 probes and forms one run of 9; double hashing needs 19. Deletion uses tombstones. When α passes about 0.75 the table doubles and rehashes, costing O(n) once but amortised O(1) per insert. Randomised hashing defends against crafted collisions.”</p>', checklist: ['h(k), α', 'Hash functions', 'Chaining', 'Probing types', 'Clustering', 'Formulas', 'Tombstones', 'Resizing / amortised'] },
    M: {
      myths: [['Hash tables are always O(1).', 'Expected; worst case O(n).', ''], ['A bigger table removes all collisions.', 'Birthday paradox.', ''], ['Linear probing is bad.', 'Excellent at low α due to caching.', ''], ['Deleting just empties the slot.', 'Breaks probe chains; use tombstones.', ''], ['Any hash function will do.', 'Poor or predictable hashes cluster or get attacked.', '']],
      sheet: { def: 'Key → h(k) → slot; resolve collisions; keep α low.', flow: 'hash → slot → chain / probe → insert / find → resize at α ≈ 0.75', points: ['α = n/m.', 'Chaining S ≈ 1 + α/2.', 'Linear U = ½(1 + 1/(1 − α)²).', 'Double ≈ 1/(1 − α).', 'Tombstones for delete.', 'Doubling → amortised O(1).'], keywords: ['collision', 'probing', 'clustering', 'rehash'], formula: 'U = 1/(1 − α)' }
    }
  });
})();
