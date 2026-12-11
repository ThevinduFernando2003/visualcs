/* VisualCS content — SQL joins (sections A–M). Simulation: js/viz/sql-joins.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Sample tables and a join evaluator shared by worked example and simulation. */
  VCS.sqlj = {
    customers: [[1, 'Asha', 'Colombo'], [2, 'Bimal', 'Kandy'], [3, 'Chen', 'Galle'], [4, 'Dilini', 'Jaffna']],
    orders: [[101, 1, 2500], [102, 1, 1200], [103, 3, 800], [104, 5, 300]],
    /** Returns result rows [cust|null, order|null] for INNER/LEFT/RIGHT/FULL/CROSS. */
    join(type) {
      const C = this.customers, O = this.orders, out = [];
      if (type === 'CROSS') { C.forEach(c => O.forEach(o => out.push([c, o]))); return out; }
      const matchedO = new Set();
      C.forEach(c => { const m = O.filter(o => o[1] === c[0]); m.forEach(o => { out.push([c, o]); matchedO.add(o[0]); }); if (!m.length && (type === 'LEFT' || type === 'FULL')) out.push([c, null]); });
      if (type === 'RIGHT' || type === 'FULL') O.forEach(o => { if (!matchedO.has(o[0])) out.push([null, o]); });
      if (type === 'RIGHT') return out.sort((a, b) => (a[1] ? a[1][0] : 0) - (b[1] ? b[1][0] : 0));
      return out;
    }
  };

  VCS.defineTopic('sql-joins', {
    tagline: 'Combine rows from two tables using a <b>join condition</b>. INNER keeps matches; LEFT/RIGHT/FULL also keep unmatched rows padded with <b>NULL</b>. Under the hood the engine runs a <b>nested-loop</b>, <b>hash</b> or <b>merge</b> join.',
    A: {
      what: 'A SQL join combines rows from two (or more) tables into one result, pairing rows that satisfy a condition — usually a foreign key equal to a primary key (orders.customer_id = customers.id).',
      why: 'Relational databases (Codd, 1970) store each fact once in separate tables (normalisation) to avoid duplication and update anomalies. Joins reassemble related facts at query time.',
      problem: 'Answer questions that span tables: “each customer with their orders”, “customers who never ordered”, “orders with no valid customer”.',
      where: 'Every relational database — PostgreSQL, MySQL, SQL Server, Oracle, SQLite — and data warehouses (BigQuery, Snowflake) joining facts to dimensions; also pandas merge and Spark DataFrame joins.',
      happens: 'The query optimiser chooses an algorithm: for each outer row find matching inner rows (nested loop, often via an index), or build a hash table on one input and probe with the other (hash join), or merge two sorted inputs (merge join). Non-matching rows are dropped or NULL-padded depending on the join type.',
      model: '<b>Matching name tags at an event.</b> Guests (customers) and gift bags (orders) carry the same number; INNER pairs bags with guests; LEFT lists every guest even with no bag; FULL lists everyone and every bag.',
      outcomes: ['Predict the exact output rows (and count) of INNER, LEFT, RIGHT, FULL and CROSS joins.', 'Explain NULL padding and the “anti-join” pattern (LEFT JOIN … WHERE right.id IS NULL).', 'Write join SQL with ON conditions and aliases.', 'Explain nested-loop, hash and merge join algorithms and when each is used.', 'Spot common mistakes: filtering in WHERE turning LEFT into INNER, accidental cross joins, duplicate multiplication.']
    },
    B: {
      title: 'Matching guests with gift bags',
      story: 'At a wedding each guest has a seat number and gift bags are labelled with seat numbers. Some guests have two bags, some none, and one bag carries a number of a guest who didn’t come. An INNER pairing lists only guest–bag matches. A LEFT pairing lists every guest, writing “no bag” where needed. A FULL pairing lists every guest and every bag.',
      life: [['🧑', 'Guests', 'Customers (left table).'], ['🎁', 'Gift bags', 'Orders (right table).'], ['🔢', 'Seat number', 'Join key (customer_id).'], ['❌', '“No bag” note', 'NULL padding.'], ['📋', 'The final list', 'Result set.']],
      tech: [['🗂️', 'customers', 'Primary key id.'], ['🧾', 'orders', 'Foreign key customer_id.'], ['🔗', 'ON condition', 'orders.customer_id = customers.id.'], ['⬜', 'NULL', 'Missing value for unmatched side.'], ['⚙️', 'Join algorithm', 'Nested loop / hash / merge.']],
      map: [['Two bags for one guest', 'One-to-many match produces two rows', 'Joins multiply rows: aggregating after a join can double-count.'], ['Bag for absent guest', 'Orphan row (no matching key)', 'Proper foreign-key constraints would normally prevent this.'], ['Writing “no bag”', 'NULLs in right-side columns', 'NULL is not 0 or an empty string; comparisons with NULL are unknown.']],
      reality: 'The SQL text says <i>what</i> to combine; the optimiser decides <i>how</i> (join order and algorithm) using statistics and indexes. Check with <code>EXPLAIN</code>.'
    },
    C: {
      intro: 'Join types as sets, and how a database executes them.',
      math: `<div class="table-wrap"><table><thead><tr><th>Join</th><th>Keeps</th><th>SQL</th></tr></thead><tbody>
        <tr><td><b>INNER</b></td><td>Only matching pairs</td><td><code>FROM c JOIN o ON o.customer_id = c.id</code></td></tr>
        <tr><td><b>LEFT</b></td><td>All left rows; NULLs where no match</td><td><code>FROM c LEFT JOIN o ON …</code></td></tr>
        <tr><td><b>RIGHT</b></td><td>All right rows; NULLs where no match</td><td><code>FROM c RIGHT JOIN o ON …</code></td></tr>
        <tr><td><b>FULL OUTER</b></td><td>All rows from both</td><td><code>FROM c FULL JOIN o ON …</code></td></tr>
        <tr><td><b>CROSS</b></td><td>Every combination (|L| × |R|)</td><td><code>FROM c CROSS JOIN o</code></td></tr></tbody></table></div>`,
      diagram: {
        w: 1100, h: 260, title: 'Query processing for a join', desc: 'SQL text is parsed, the optimiser estimates costs using statistics and indexes and chooses a plan with a join algorithm such as nested loop, hash join or merge join; the executor reads both tables, combines rows and returns the result set.',
        nodes: [['sql', 20, 80, 150, 80, 'SQL query', 'SELECT … JOIN … ON', 'slate'], ['parse', 200, 80, 140, 80, 'Parser', 'syntax → tree', 'blue'], ['opt', 370, 80, 170, 80, 'Optimiser', 'stats, indexes, cost', 'purple'], ['nl', 580, 10, 180, 60, 'Nested loop', 'small/indexed inner', 'amber'], ['hj', 580, 95, 180, 60, 'Hash join', 'build + probe', 'orange'], ['mj', 580, 180, 180, 60, 'Merge join', 'both sorted', 'teal'], ['exec', 800, 80, 140, 80, 'Executor', 'reads pages', 'green'], ['res', 970, 80, 110, 80, 'Result set', 'rows', 'p']],
        edges: [['sql', 'parse', ''], ['parse', 'opt', ''], ['opt', 'nl', ''], ['opt', 'hj', 'chooses'], ['opt', 'mj', ''], ['nl', 'exec', ''], ['hj', 'exec', ''], ['mj', 'exec', ''], ['exec', 'res', '']]
      },
      legend: [['purple', 'Optimiser'], ['orange', 'Join algorithms'], ['green', 'Execution']]
    },
    D: {
      intro: 'customers (4 rows) and orders (4 rows, including order 104 whose customer 5 does not exist). Choose a join type and watch a nested-loop join compare every pair, emit matches, and pad unmatched rows with NULL. The last steps show a hash join doing the same work with far fewer comparisons.',
      whatif: 'Compare LEFT with INNER: Bimal and Dilini (no orders) appear only in LEFT/FULL. RIGHT and FULL keep the orphan order 104. CROSS produces all 16 combinations.',
      reality: 'Real engines read rows in pages, may use an index on orders.customer_id so the inner loop is a quick lookup, and pick the join order that minimises estimated cost.'
    },
    E: [
      ['Read the two tables', 'Identify the outer (left) and inner (right) inputs and the join condition.', 'The algorithm needs inputs and a predicate.', 'Executor', 'customers, orders, ON condition', 'Row streams', 'Compare rows.'],
      ['Compare each pair (nested loop)', 'For every outer row, scan the inner rows and test the condition.', 'Simplest correct algorithm: O(|L|×|R|) comparisons.', 'Nested-loop join', 'Outer row + inner rows', 'Matches', 'Emit results.'],
      ['Emit matches', 'Each matching pair becomes one output row (one-to-many → several rows).', 'Combine related facts.', 'Join operator', 'Matching pairs', 'Joined rows', 'Handle unmatched rows.'],
      ['NULL-pad unmatched rows (outer joins)', 'LEFT: outer rows with no match get NULLs; RIGHT/FULL: unmatched inner rows are added after the loop.', 'Preserve rows that the question needs even without a partner.', 'Outer join logic', 'Unmatched rows', 'NULL-padded rows', 'Finish.'],
      ['Faster: hash join', 'Build a hash table on the smaller input keyed by join key, then probe it once per row of the other input.', 'O(|L| + |R|) instead of O(|L|×|R|) for equi-joins.', 'Hash join operator', 'Both inputs', 'Same result, fewer comparisons', 'Return result set.']
    ],
    F: [
      { term: 'Primary key / foreign key', alias: ['primary key', 'foreign key', 'pk', 'fk'], def: 'A primary key uniquely identifies a row; a foreign key in another table references it.', purpose: 'Define relationships for joins and integrity.', how: 'FOREIGN KEY (customer_id) REFERENCES customers(id).', example: 'orders.customer_id → customers.id.', related: 'Referential integrity', deep: '<p>With an enforced FK constraint, orphan order 104 could not exist; many analytics tables lack enforced FKs, so outer joins reveal orphans.</p>' },
      { term: 'INNER JOIN', alias: ['inner join', 'join'], def: 'Returns only rows with a match in both tables.', purpose: 'Combine related rows.', how: 'Pairs satisfying the ON condition.', example: 'Customers who have orders, one row per order.', related: 'Outer joins', deep: '<p>JOIN without a keyword means INNER JOIN. INNER joins are commutative and associative, giving the optimiser freedom to reorder them.</p>' },
      { term: 'LEFT (OUTER) JOIN', alias: ['left join', 'left outer join', 'outer join'], def: 'All rows from the left table, matched right rows or NULLs.', purpose: 'Keep every left row (e.g. customers with zero orders).', how: 'Unmatched left rows padded with NULL.', example: 'Bimal appears with NULL order columns.', related: 'Anti-join', deep: '<p>Anti-join: <code>LEFT JOIN … WHERE o.id IS NULL</code> finds customers with no orders (or use <code>NOT EXISTS</code>).</p>' },
      { term: 'FULL OUTER JOIN', alias: ['full join', 'full outer join'], def: 'All rows from both tables, NULL-padded where unmatched.', purpose: 'Reconciliation (find mismatches on both sides).', how: 'Union of LEFT and RIGHT results without duplicates.', example: 'Shows Bimal, Dilini AND orphan order 104.', related: 'Data quality', deep: '<p>MySQL lacks FULL JOIN; emulate with LEFT JOIN UNION RIGHT JOIN.</p>' },
      { term: 'CROSS JOIN', alias: ['cartesian product', 'cross join'], def: 'Every combination of rows: |L| × |R|.', purpose: 'Generate combinations (calendar × products).', how: 'No join condition.', example: '4 customers × 4 orders = 16 rows.', related: 'Accidental cartesian product', deep: '<p>Forgetting the ON condition (or using comma joins without WHERE) silently creates huge cartesian products.</p>' },
      { term: 'NULL', def: 'A marker for a missing/unknown value.', purpose: 'Represent absent partners in outer joins.', how: 'Comparisons with NULL yield UNKNOWN; use IS NULL.', example: 'o.amount IS NULL for customers without orders.', related: 'Three-valued logic', deep: '<p>A WHERE condition on the right table (WHERE o.amount > 100) removes NULL-padded rows, effectively turning a LEFT JOIN into an INNER JOIN — put such filters in the ON clause instead if you want to keep them.</p>' },
      { term: 'Join algorithms', alias: ['nested loop', 'hash join', 'merge join'], def: 'Nested loop, hash join and sort-merge join implement joins physically.', purpose: 'Performance.', how: 'Nested loop: for each outer row probe inner (good with index/small inputs). Hash: build/probe, equi-joins. Merge: walk two sorted inputs.', example: 'PostgreSQL EXPLAIN shows “Hash Join”.', related: 'Indexes, optimiser', deep: '<p>Hash joins need memory for the build side; if it does not fit they spill to disk in partitions (grace hash join).</p>' }
    ],
    G: function () {
      const J = VCS.sqlj, row = r => `${r[0] ? `${r[0][0]} | ${r[0][1].padEnd(6)} | ${r[0][2].padEnd(7)}` : 'NULL | NULL   | NULL   '} || ${r[1] ? `${r[1][0]} | ${r[1][1]} | ${r[1][2]}` : 'NULL | NULL | NULL'}`;
      const types = ['INNER', 'LEFT', 'RIGHT', 'FULL'];
      return {
        intro: 'Tables customers(id, name, city) and orders(order_id, customer_id, amount). Results computed live.',
        steps: [
          ['Input tables', `<div class="grid g-2"><div class="calc">customers\n${J.customers.map(c => c.join(' | ')).join('\n')}</div><div class="calc">orders\n${J.orders.map(o => o.join(' | ')).join('\n')}</div></div>`],
          ...types.map(t => [`${t} JOIN → ${J.join(t).length} rows`, `<div class="calc">SELECT * FROM customers c ${t === 'INNER' ? 'JOIN' : t + ' JOIN'} orders o ON o.customer_id = c.id;\n\n${J.join(t).map(row).join('\n')}</div>`]),
          ['Customers who never ordered (anti-join)', `<div class="calc">SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.order_id IS NULL;\n→ ${J.join('LEFT').filter(r => !r[1]).map(r => r[0][1]).join(', ')}</div>`],
          ['Nested loop vs hash join cost', `<div class="calc">nested loop: 4 × 4 = 16 comparisons\nhash join: build 4 + probe 4 = 8 operations\nat 1,000,000 × 1,000,000 rows: 10¹² vs ≈ 2 × 10⁶</div>`]
        ],
        result: '<p>INNER 3 rows · LEFT 5 · RIGHT 4 · FULL 6 · CROSS 16. Outer joins expose Bimal and Dilini (no orders) and orphan order 104.</p>',
        interpret: 'Choosing the join type is choosing which unmatched rows your question needs. Revenue per customer including zeros needs LEFT JOIN + COALESCE(SUM(amount), 0).',
        tryit: ['Write a query giving each customer’s total spend, including 0 for customers without orders. What is Bimal’s total?', '<div class="calc">SELECT c.name, COALESCE(SUM(o.amount), 0) AS total\nFROM customers c LEFT JOIN orders o ON o.customer_id = c.id\nGROUP BY c.name;\n→ Asha 3700, Bimal <span class="hl">0</span>, Chen 800, Dilini 0</div>']
      };
    },
    H: {
      tables: [{ title: 'Join types compared (customers 4 rows, orders 4 rows)', head: ['Join', 'Rows here', 'Unmatched customers', 'Unmatched orders', 'Typical use'], rows: [['INNER', '3', 'Dropped', 'Dropped', 'Normal reporting'], ['LEFT', '5', 'Kept (NULLs)', 'Dropped', 'Include zero-activity entities'], ['RIGHT', '4', 'Dropped', 'Kept (NULLs)', 'Rare; rewrite as LEFT'], ['FULL', '6', 'Kept', 'Kept', 'Reconciliation'], ['CROSS', '16', '—', '—', 'Generate combinations']] }, { title: 'Join algorithms', head: ['Algorithm', 'Cost', 'Needs', 'Best when'], rows: [['Nested loop', 'O(n·m), or O(n·log m) with index', 'Nothing (index helps)', 'Small outer input, indexed inner'], ['Hash join', 'O(n + m)', 'Memory for build side; equality condition', 'Large unsorted inputs'], ['Merge join', 'O(n + m) after sorting', 'Sorted inputs', 'Inputs already sorted/indexed on key']] }],
      choose: { options: ['INNER JOIN', 'LEFT JOIN', 'FULL OUTER JOIN'], questions: [['Must every customer appear, even with no orders?', [0, 3, 2], [2, 0, 0], 'LEFT keeps all left rows.'], ['Are you reconciling two systems to find mismatches on both sides?', [0, 0, 3], [1, 1, 0], 'FULL keeps unmatched rows from both.'], ['Only interested in pairs that exist in both?', [3, 0, 0], [0, 2, 1], 'INNER is simplest and fastest.']] }
    },
    I: {
      adv: [['No duplication', 'Normalised data joined on demand.'], ['Expressive', 'Answer cross-entity questions declaratively.'], ['Optimised', 'Engines pick efficient algorithms.'], ['Integrity checks', 'Outer joins reveal orphans/missing data.']],
      dis: [['Performance cost', 'Large joins are expensive without indexes.'], ['Row multiplication', 'One-to-many joins duplicate rows; double-counting risk.'], ['NULL pitfalls', 'Three-valued logic surprises.'], ['Complex queries', 'Many joins are hard to read and tune.']],
      lim: [['Huge distributed joins', 'Shuffles in Spark; denormalise or broadcast small tables.'], ['Many-to-many without bridge tables', 'Model a junction table first.'], ['Highly nested/graph queries', 'Graph databases may fit better.']],
      apps: [['E-commerce', 'Orders with customers and products.'], ['Banking', 'Transactions with accounts.'], ['Data warehouses', 'Facts joined to dimensions.'], ['Data quality', 'Finding orphans and missing records.'], ['Reporting', 'Every dashboard query.']]
    },
    J: {
      defs: [['Join', `An operation that ${kw('combines rows')} from two tables based on a ${kw('related column')}.`], ['Outer join', `A join that ${kw('keeps unmatched rows')} from one or both tables, filling missing values with ${kw('NULL')}.`], ['Foreign key', `A column referencing the ${kw('primary key')} of another table.`]],
      two: [['Difference between INNER and LEFT JOIN?', '<p>INNER returns only <mark class="kw">matching rows</mark>; LEFT returns <mark class="kw">all left rows</mark>, with NULLs where there is no match.</p>'], ['What does CROSS JOIN produce?', '<p>The <mark class="kw">Cartesian product</mark>: every left row with every right row (|L|×|R| rows).</p>'], ['How do you find customers with no orders?', '<p>LEFT JOIN orders and filter <mark class="kw">WHERE orders.id IS NULL</mark> (or NOT EXISTS).</p>']],
      five: [['Explain the different types of SQL joins with examples and result sets.', '<p>Use the two sample tables; list INNER/LEFT/RIGHT/FULL/CROSS results and row counts (Section G); draw Venn-style diagrams; mention NULL padding.</p>'], ['Explain how a database executes a join.', '<ul><li>Optimiser chooses order and algorithm using statistics.</li><li>Nested loop: outer × inner, faster with an index.</li><li>Hash join: build hash table, probe.</li><li>Merge join: sorted inputs walked together.</li><li>Check with EXPLAIN.</li></ul>']],
      ten: [['With suitable tables, explain all SQL join types, NULL handling, common mistakes and join algorithms.', '<p>Introduction (normalisation, keys) → each join type with result sets → NULL semantics and anti-joins → mistakes (WHERE on outer side, cartesian products, double counting) → algorithms and complexity → conclusion.</p>']],
      compare: [['Compare nested-loop, hash and merge joins.', '<p>Use the Section H algorithm table.</p>']],
      numerical: [['Table A has 50 rows, B has 20. Each A row matches exactly 2 B rows except 10 A rows that match none. How many rows do INNER, LEFT and CROSS joins return?', '<div class="calc">INNER = 40 × 2 = <span class="hl">80</span>\nLEFT = 80 + 10 = <span class="hl">90</span>\nCROSS = 50 × 20 = <span class="hl">1,000</span></div>']],
      marks: '<ul class="mb-0"><li>Correct join definitions: 3.</li><li>Correct result tables/counts: 4.</li><li>NULL handling/mistakes: 2.</li><li>Algorithms: 1.</li></ul>',
      keywords: ['primary key', 'foreign key', 'join condition', 'INNER JOIN', 'LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'FULL OUTER JOIN', 'CROSS JOIN', 'NULL', 'Cartesian product', 'nested loop', 'hash join']
    },
    K: [
      { t: 'num', q: 'INNER JOIN of the sample customers and orders returns how many rows?', a: 3, tol: 0, why: 'Asha has 2 orders, Chen 1; order 104 has no customer; Bimal and Dilini have no orders.' },
      { t: 'num', q: 'LEFT JOIN (customers LEFT JOIN orders) returns how many rows?', a: 5, tol: 0, why: '3 matches + Bimal + Dilini with NULLs.' },
      { t: 'num', q: 'CROSS JOIN of a 6-row and a 7-row table returns how many rows?', a: 42, tol: 0, why: '6 × 7.' },
      { t: 'mcq', q: 'Which query lists customers who have never ordered?', o: ['INNER JOIN … WHERE o.id IS NULL', 'LEFT JOIN … WHERE o.order_id IS NULL', 'CROSS JOIN … WHERE o.id = 0', 'RIGHT JOIN … WHERE c.id IS NULL'], a: 1, why: 'LEFT keeps all customers; NULL order columns mark no match.', no: ['INNER has no NULL rows.', null, 'Nonsense.', 'That finds orphan orders.'] },
      { t: 'tf', q: 'True or false: adding WHERE o.amount > 1000 after a LEFT JOIN keeps customers with no orders.', a: false, why: 'False. Their o.amount is NULL, so the condition is UNKNOWN and the rows are removed — the LEFT JOIN behaves like an INNER JOIN.' },
      { t: 'fill', q: 'The marker used for missing values in outer joins is ____.', a: ['null'], why: 'NULL, tested with IS NULL.' },
      { t: 'scn', q: 'A report sums order amounts after joining orders to order_items and the total is far too large. Why?', o: ['Rounding', 'One-to-many join duplicated order rows before summing', 'NULLs counted as 1', 'Index missing'], a: 1, why: 'Each order row repeats once per item; aggregate before joining or sum item-level values.', no: ['Not that large.', null, 'SUM ignores NULLs.', 'Affects speed, not totals.'] },
      { t: 'order', q: 'Order a hash join.', o: ['Choose the smaller input as build side', 'Build a hash table on the join key', 'Scan the probe input row by row', 'Look up each key in the hash table', 'Emit matching pairs'], why: 'Build then probe.' },
      { t: 'match', q: 'Match join to rows kept.', o: [['INNER', 'Only matching pairs'], ['LEFT', 'All left rows'], ['RIGHT', 'All right rows'], ['FULL', 'All rows from both'], ['CROSS', 'Every combination']], why: 'Join semantics.' },
      { t: 'mcq', q: 'Which algorithm suits joining two huge unsorted tables on equality?', o: ['Nested loop without index', 'Hash join', 'Cross join', 'Bubble sort'], a: 1, why: 'Linear-time build/probe.', no: ['Quadratic.', null, 'Not a join strategy.', 'No.'] }
    ],
    L: { scenario: 'A junior analyst’s “customers and their orders” report is missing customers who haven’t bought anything yet, and the marketing team needs them. Explain what happened.', model: '<p>“You used an <b>INNER JOIN</b>, which only keeps rows that have a match in both tables — so customers with no orders disappear. Use a <b>LEFT JOIN</b> from customers to orders: every customer is kept, and where there’s no order the order columns are <b>NULL</b>. To get totals, use <code>COALESCE(SUM(amount), 0)</code>. Careful: if you then add <code>WHERE amount > 100</code>, those NULL rows are filtered out again — put that condition in the <code>ON</code> clause instead. And to list just the customers with no orders, filter <code>WHERE order_id IS NULL</code>.”</p>', checklist: ['INNER drops unmatched rows', 'LEFT keeps all left rows', 'NULL padding', 'COALESCE for zero totals', 'WHERE vs ON pitfall', 'Anti-join for no orders'] },
    M: {
      myths: [['LEFT and INNER JOIN give the same rows if most customers ordered.', 'Any customer without orders is lost in INNER.', ''], ['NULL = 0.', 'NULL means unknown; arithmetic and comparisons behave differently.', ''], ['Join order in SQL text decides execution order.', 'The optimiser can reorder inner joins.', ''], ['A join never changes row counts.', 'One-to-many joins multiply rows.', ''], ['RIGHT JOIN is needed often.', 'Any RIGHT JOIN can be rewritten as a LEFT JOIN by swapping tables.', '']],
      sheet: { def: 'Combines rows from tables using a condition; outer joins keep unmatched rows with NULLs.', flow: 'SQL → parser → optimiser (stats, indexes) → nested loop | hash (build/probe) | merge → rows', points: ['INNER = matches only.', 'LEFT/RIGHT/FULL keep unmatched rows with NULL.', 'CROSS = |L|×|R|.', 'Anti-join: LEFT JOIN … WHERE right.key IS NULL.', 'WHERE on right table turns LEFT into INNER.'], keywords: ['INNER JOIN', 'LEFT JOIN', 'NULL', 'foreign key', 'hash join'] }
    }
  });
})();
