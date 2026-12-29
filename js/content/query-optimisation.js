/* VisualCS content — Query processing and optimisation: relational algebra, logical rewrites (selection and projection pushdown), cardinality estimation, cost-based join ordering with System R-style dynamic programming over left-deep plans, join algorithms (nested loop, block nested loop, hash, sort-merge) with I/O formulas, and the index-vs-scan crossover (sections A–M). Simulation: js/viz/query-optimisation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const f = n => n.toLocaleString('en-US');

  VCS.defineTopic('query-optimisation', {
    tagline: 'SQL says <i>what</i> to fetch, and the <b>optimiser</b> decides <i>how</i>. It translates the query into relational algebra, pushes filters down, estimates how many rows each step produces, and searches join orders with <b>dynamic programming</b>. Four tables are joined here: customers (10 000, 2% in one country), orders (1 M), line items (4 M) and products (50 000, 10% books). Joining in the written order without early filters costs about 12 million intermediate rows. Pushing filters down and starting from the selective customers costs <b>108 000</b>, over 100× less. The same thinking explains why a hash join reads two tables in 4 500 page I/Os where a naive nested loop needs 501 000, and why an index stops helping once a query touches more than about 1% of rows.',
    A: {
      what: '<p>How a database turns a declarative query into an efficient plan:</p><ul><li><b>Parse and translate</b>: SQL becomes a relational-algebra tree of selection σ, projection π, join ⋈, grouping γ and set operations.</li><li><b>Rewrite</b> with equivalences that never change the result: push σ below joins, push π to drop unused columns early, merge views and subqueries, and use join commutativity and associativity.</li><li><b>Estimate cardinalities</b>: selectivity of predicates from statistics (row counts, distinct values, histograms, most-common values). A textbook equi-join estimate is |R ⋈ S| = |R|·|S| / max(V(R,a), V(S,a)), assuming independence and uniformity. Wrong estimates are the most common cause of bad plans.</li><li><b>Search plans</b>: System R-style dynamic programming keeps the cheapest plan for every subset of tables, building larger joins from smaller ones and avoiding cross products. Plans are left-deep (or bushy in some systems). With many tables, systems switch to heuristics or genetic search (PostgreSQL uses GEQO from 12 tables by default).</li><li><b>Physical operators</b>: sequential scan vs index scan, nested loop, block nested loop, hash join, sort-merge join, hash or sort aggregation. Each has a cost formula in page I/Os plus CPU.</li><li><b>Execute and inspect</b>: <code>EXPLAIN</code> shows the plan, and <code>EXPLAIN ANALYZE</code> shows estimated vs actual rows.</li></ul>',
      why: 'The same query can run in milliseconds or hours depending on the plan. Knowing how the optimiser thinks lets you write indexable predicates, keep statistics fresh, and read EXPLAIN output to spot a misestimate.',
      problem: 'Choose the order and algorithms of joins and scans that minimise cost, using only estimates of data sizes, in far less time than running every possibility.',
      where: 'Every relational database (PostgreSQL, MySQL, SQL Server, Oracle, SQLite) and query engines such as Spark SQL, Presto/Trino, DuckDB and Calcite-based systems.',
      happens: 'SQL → algebra tree → rewrite (push σ, π) → estimate cardinalities → DP over join subsets → choose operators → plan → execute.',
      model: '<b>Planning a delivery round.</b> You can visit shops in any order, but picking up only the parcels you need at the first stop (filter early) and starting where there is least to carry (selective table first) keeps the van light. Dynamic programming remembers the best route to every set of shops, so it never rechecks the same partial route.',
      outcomes: ['Translate SQL to relational algebra.', 'Apply pushdown rewrites.', 'Estimate join cardinalities.', 'Run DP join ordering by hand.', 'Compute join I/O costs.', 'Decide index vs full scan.']
    },
    B: {
      title: 'The report that got 40× faster without new hardware',
      story: 'A nightly sales report joined four tables and took 40 minutes. <code>EXPLAIN ANALYZE</code> showed the planner expected 200 matching customers but found 200 000, because the statistics were months old. It had chosen a nested loop that suited the small estimate. After <code>ANALYZE</code> refreshed the statistics, the planner switched to hash joins and started from the filtered customers, and the report finished in about a minute. A second fix rewrote <code>WHERE YEAR(order_date) = 2026</code> as a date range so an index could be used.',
      life: [['🚚', 'Pick up only needed parcels at each stop', 'Selection pushdown.'], ['🗺️', 'Start where there is least to carry', 'Selective table first.'], ['📒', 'Remember the best route to each group of shops', 'Dynamic programming.'], ['📇', 'Card index vs reading every shelf', 'Index vs scan.'], ['⚖️', 'Guessing parcel weights', 'Cardinality estimation.']],
      tech: [['EXPLAIN / EXPLAIN ANALYZE', 'Read plans', ''], ['ANALYZE / UPDATE STATISTICS', 'Refresh estimates', ''], ['PostgreSQL GEQO', 'Genetic search for many joins', ''], ['Apache Calcite', 'Rule- and cost-based framework', ''], ['Spark AQE', 'Re-optimise at runtime', '']],
      map: [['Stops', 'Tables', ''], ['Parcels', 'Rows', ''], ['Route', 'Join order', ''], ['Best partial route', 'DP table entry', ''], ['Weight guess', 'Cardinality estimate', '']],
      reality: 'Optimisers are only as good as their estimates. Correlated columns, skew and functions on indexed columns are the classic sources of bad plans.'
    },
    C: {
      intro: 'Logical plan, then cost-based choices for order and algorithm.',
      math: `<div class="formula">σ<sub>p</sub>(R ⋈ S) = σ<sub>p</sub>(R) ⋈ S when p uses only R’s columns · R ⋈ S = S ⋈ R · (R ⋈ S) ⋈ T = R ⋈ (S ⋈ T)</div>
        <div class="formula">|R ⋈<sub>a</sub> S| ≈ |R|·|S| / max(V(R,a), V(S,a)) · |σ<sub>a=c</sub>(R)| ≈ |R| / V(R,a)</div>
        <div class="formula">BNL = M + ⌈M/(B−2)⌉·N · Grace hash ≈ 3(M+N) · sort-merge ≈ 5(M+N) (two-pass sorts)</div>`,
      diagram: {
        w: 1100, h: 230, title: 'Optimiser pipeline', desc: 'From SQL text to an executable plan.',
        nodes: [['p', 20, 85, 140, 60, 'Parser', 'SQL → algebra', 'blue'], ['r', 200, 85, 160, 60, 'Rewriter', 'push σ, π; unnest', 'purple'], ['e', 400, 85, 170, 60, 'Estimator', 'stats, histograms', 'amber'], ['d', 610, 85, 170, 60, 'Plan search', 'DP over subsets', 'green'], ['x', 820, 85, 130, 60, 'Executor', 'operators', 'blue'], ['s', 400, 175, 170, 44, 'Statistics', 'ANALYZE', 'gray']],
        edges: [['p', 'r', ''], ['r', 'e', ''], ['e', 'd', 'cost'], ['d', 'x', 'plan'], ['s', 'e', '']]
      },
      legend: [['green', 'Cost-based search'], ['amber', 'Estimates']]
    },
    D: {
      intro: 'Four tables joined in a chain C–O–L–P. Step through the cost of the written order, the effect of pushing filters down, the DP table that keeps the cheapest plan per subset, the join-algorithm I/O costs for two tables, and the index-vs-scan crossover. The slider sets the customer filter selectivity.',
      whatif: 'Raise the customer selectivity to 100%. Does the DP still start with customers?',
      reality: 'Costs here count intermediate rows (C_out), a simple but widely used metric; real optimisers add I/O and CPU terms per operator.'
    },
    E: [
      ['Written order', 'Join as typed.', 'Baseline.', 'O ⋈ L first produces 4 000 000 rows; total 4 088 000 with filters, 12 000 000 without', 'Query', 'Cost', 'Pushdown.'],
      ['Pushdown', 'Filter early.', 'Shrink inputs.', 'customers 10 000 → 200 (2%), products 50 000 → 5 000 (10%)', 'Predicates', 'Smaller inputs', 'DP.'],
      ['DP table', 'Best plan per subset.', 'Optimal order.', 'CO 20 000 → CLO 100 000 → CLOP 108 000 (left-deep, no cross products)', 'Subsets', 'Best plan', 'Algorithms.'],
      ['Join algorithms', 'I/O per method.', 'Pick operator.', 'M = 1000, N = 500, B = 102: NL 501 000, BNL 5 500, hash 4 500, sort-merge 7 500', 'Sizes', 'I/Os', 'Access paths.'],
      ['Index vs scan', 'Random vs sequential.', 'Access path.', '1 M rows, 10 000 pages: index ≈ 3 + rows; crossover ≈ 1% selectivity', 'Selectivity', 'Choice', 'Inspect.'],
      ['EXPLAIN', 'Estimated vs actual.', 'Debug plans.', 'estimate 200 outer rows → index nested loop 900 I/Os; actual 200 000 → 800 100, while hash join costs 30 300', 'Plan', 'Diagnosis', 'Use.']
    ],
    F: [
      { term: 'Relational algebra', alias: ['relational algebra', 'selection', 'projection', 'sigma', 'pi', 'natural join', 'theta join', 'algebra tree', 'logical plan'], def: 'Operators on relations (σ, π, ⋈, ∪, −, γ) that form the logical plan of a query.', purpose: 'A precise form the optimiser can rewrite.', how: 'SQL clauses map to operators; equivalence rules rearrange the tree without changing results.', example: 'σ_country=LK(C) ⋈ O.', related: 'Predicate pushdown', deep: '<p>SQL uses bag (multiset) semantics, so DISTINCT and UNION remove duplicates while UNION ALL keeps them.</p>' },
      { term: 'Predicate pushdown', alias: ['predicate pushdown', 'selection pushdown', 'projection pushdown', 'filter early', 'query rewrite', 'heuristic optimisation'], def: 'Moving selections and projections as close to the base tables as possible.', purpose: 'Shrink intermediate results.', how: 'Apply σ before ⋈ when it references one table; drop unused columns early.', example: 'Customers 10 000 → 200 before joining.', related: 'Relational algebra', deep: '<p>Pushdown also reaches storage: Parquet readers skip row groups by min/max statistics.</p>' },
      { term: 'Cardinality estimation', alias: ['cardinality estimation', 'selectivity', 'statistics', 'histogram', 'distinct values', 'independence assumption', 'misestimate'], def: 'Predicting how many rows each operator outputs.', purpose: 'Feed the cost model.', how: 'Selectivity from histograms and distinct counts; joins by |R||S| / max(V).', example: 'C ⋈ O after filter: 200 × 1 000 000 / 10 000 = 20 000.', related: 'Cost model', deep: '<p>Errors multiply through joins; extended statistics on correlated columns help.</p>' },
      { term: 'Cost model', alias: ['cost model', 'cost-based optimiser', 'cbo', 'c_out', 'io cost', 'page io'], def: 'A formula estimating a plan’s resource use.', purpose: 'Compare plans without running them.', how: 'Sum operator costs from estimated sizes, I/O and CPU.', example: 'C_out = sum of intermediate result sizes.', related: 'Join ordering', deep: '<p>PostgreSQL weights sequential and random page reads differently (seq_page_cost, random_page_cost).</p>' },
      { term: 'Join ordering', alias: ['join ordering', 'join order', 'dynamic programming', 'system r', 'left-deep', 'bushy plan', 'cross product', 'geqo'], def: 'Choosing the sequence in which tables are joined.', purpose: 'Intermediate sizes depend heavily on order.', how: 'DP: best plan for each subset from best plans of smaller subsets plus one table.', example: 'C, O, L, P costs 108 000 vs 4 088 000 for O, L, C, P.', related: 'Cost model', deep: '<p>Left-deep plans for n tables have n! orders, which is why DP over 2ⁿ subsets and heuristics are used.</p>' },
      { term: 'Join algorithms', alias: ['nested loop join', 'block nested loop', 'hash join', 'grace hash join', 'sort-merge join', 'index nested loop'], def: 'Physical methods to compute a join.', purpose: 'Pick the fastest for the sizes and indexes.', how: 'NL compares all pairs; BNL buffers outer blocks; hash partitions and probes; sort-merge sorts both and merges.', example: 'M 1000, N 500, B 102: hash 4 500 I/Os.', related: 'Access path', deep: '<p>Index nested loop wins when the outer side is tiny and the inner join column is indexed.</p>' },
      { term: 'Access path', alias: ['access path', 'index scan', 'sequential scan', 'full table scan', 'covering index', 'index-only scan', 'sargable'], def: 'How a single table’s rows are fetched.', purpose: 'Avoid unnecessary reads.', how: 'Index for few rows; sequential scan for many; covering index avoids table lookups.', example: 'Crossover ≈ 1% for an unclustered index here.', related: 'Join algorithms', deep: '<p>Wrapping an indexed column in a function (YEAR(d) = 2026) usually prevents index use; rewrite as a range.</p>' }
    ],
    G: function () {
      const B = VCS.db, naive = B.costOrder(B.NAIVE), naiveNo = B.costOrder(B.NAIVE, false), dp = B.dpLeftDeep(), dpNo = B.dpLeftDeep(false), jc = B.joinCosts(), iv = B.indexVsScan();
      return {
        intro: 'Tables: C customers 10 000 (country = LK keeps 2%), O orders 1 000 000, L line_items 4 000 000, P products 50 000 (category = books keeps 10%). Chain joins C–O, O–L, L–P on keys. Cost = sum of intermediate result sizes.',
        steps: [
          ['Written order O, L, C, P without pushdown', `<div class="calc">${naiveNo.steps.map(s => `${s[0]} ${f(s[1])}`).join(' + ')} = <span class="hl">${f(naiveNo.cost)}</span></div>`],
          ['Same order with filters pushed down', `<div class="calc">${naive.steps.map(s => `${s[0]} ${f(s[1])}`).join(' + ')} = ${f(naive.cost)}</div>`],
          ['DP over subsets', `<div class="calc">${dp.table.map(r => `${r[0]}: ${r[1]} cost ${f(r[2])}`).join(' · ')}</div>`],
          ['Best plan', `<div class="calc">${dp.order.join(' ⋈ ')} = <span class="hl">${f(dp.cost)}</span> (${Math.round(naiveNo.cost / dp.cost)}× cheaper than the written order without pushdown)</div>`],
          ['Join algorithms, M = 1000, N = 500 pages, B = 102', `<div class="calc">NL ${f(jc.pnl)} · BNL (R outer) ${f(jc.bnlRS)} · BNL (S outer) ${f(jc.bnlSR)} · hash <span class="hl">${f(jc.hash)}</span> · sort-merge ${f(jc.smj)}</div>`],
          ['Index vs scan', `<div class="calc">scan ${f(iv.pages)} pages; index ≈ 3 + matching rows → crossover ≈ <span class="hl">${(iv.crossover * 100).toFixed(2)}%</span></div>`]
        ],
        result: `<p>Best left-deep order ${dp.order.join(', ')} costs ${f(dp.cost)} vs ${f(naiveNo.cost)} for the written order without pushdown. Without pushdown even the best order costs ${f(dpNo.cost)}. Hash join needs ${f(jc.hash)} I/Os vs ${f(jc.pnl)} for a page nested loop.</p>`,
        interpret: 'Filter early, start from the most selective table, avoid cross products, and choose hash or sort-merge for large unsorted inputs. Indexes pay off only for small fractions of a table.',
        tryit: ['BNL with M = 400, N = 1000, B = 42 (R outer)?', '<div class="calc">400 + ⌈400/40⌉ × 1000 = <span class="hl">10 400</span></div>'],
        verify: { naive: [naiveNo.cost, naive.cost], dp: [dp.order.join(''), dp.cost, dpNo.cost], table: dp.table.map(r => [r[0], r[2]]), jc: [jc.pnl, jc.bnlRS, jc.bnlSR, jc.hash, jc.smj], cross: iv.crossover }
      };
    },
    H: {
      tables: [
        { title: 'Join algorithms', head: ['Algorithm', 'I/O cost', 'Best when'], rows: [['Page nested loop', 'M + M·N', 'Tiny tables only'], ['Block nested loop', 'M + ⌈M/(B−2)⌉·N', 'No equality predicate, moderate sizes'], ['Index nested loop', 'M + rows(R)·(index cost)', 'Small outer, indexed inner'], ['Grace hash join', '≈ 3(M+N)', 'Large equi-joins'], ['Sort-merge join', '≈ 5(M+N), less if sorted', 'Inputs already sorted, range joins']] },
        { title: 'Common misestimate causes', head: ['Cause', 'Effect', 'Fix'], rows: [['Stale statistics', 'Wrong row counts', 'ANALYZE'], ['Correlated predicates', 'Underestimate', 'Extended statistics'], ['Function on column', 'Default guess, no index', 'Rewrite as range'], ['Skewed values', 'Average misleads', 'Histograms, MCV lists']] }
      ],
      choose: { options: ['Hash join', 'Index nested loop', 'Sort-merge join', 'Sequential scan'], questions: [['Is it a large equality join with no useful order?', [3, 0, 1, 0], [0, 1, 1, 0], 'Hash.'], ['Is one side tiny and the other indexed on the join key?', [0, 3, 0, 0], [1, 0, 1, 0], 'INL.'], ['Are both inputs already sorted on the key?', [0, 0, 3, 0], [1, 1, 0, 0], 'Merge.'], ['Does the query read most of one table?', [0, 0, 0, 3], [0, 1, 0, 0], 'Scan.']] }
    },
    I: {
      adv: [['Declarative', 'Plans adapt as data grows.'], ['Huge wins', 'Orders of magnitude from order alone.'], ['Reusable rules', 'Pushdown and reordering apply everywhere.'], ['Inspectable', 'EXPLAIN shows choices.']],
      dis: [['Estimates can be wrong', 'Errors compound through joins.'], ['Search cost', 'Exponential in tables.'], ['Plan instability', 'Small stat changes flip plans.']],
      lim: [['Independence assumption', 'Correlation breaks it.'], ['Heuristics for many joins', 'May miss the best plan.'], ['Parameter sensitivity', 'Generic plans vs custom plans.']],
      apps: [['OLTP query tuning', ''], ['Warehouse queries', ''], ['ORM-generated SQL', ''], ['Spark and Trino planners', '']]
    },
    J: {
      defs: [['Predicate pushdown', `Apply filters ${kw('before joins')}.`], ['Cardinality', `Estimated ${kw('rows out')} of an operator.`], ['Left-deep plan', `Each join’s right input is a ${kw('base table')}.`]],
      two: [['Why push selections below joins?', '<p>Joins then process fewer rows, so intermediate results and I/O shrink.</p>'], ['Why does DP avoid cross products?', '<p>A join with no predicate multiplies sizes; excluding it shrinks the search without losing good plans in most queries.</p>'], ['When is an index scan worse than a full scan?', '<p>When many rows match: each costs a random page read, exceeding a sequential read of all pages.</p>']],
      five: [['Compute the cost of the written order O, L, C, P with and without pushdown.', '<p>Without pushdown: O⋈L 4 000 000, then C (selectivity 1/10 000 × 10 000) keeps 4 000 000, then P keeps 4 000 000; total 12 000 000. With pushdown: 4 000 000 + 80 000 + 8 000 = 4 088 000.</p>'], ['Compute BNL, hash and sort-merge costs for M = 1000, N = 500, B = 102.', '<p>BNL R outer 1000 + 10 × 500 = 6 000; S outer 500 + 5 × 1000 = 5 500; hash 3 × 1500 = 4 500; sort-merge 5 × 1500 = 7 500.</p>']],
      ten: [['Describe the stages of query optimisation, including rewrites, cardinality estimation, dynamic-programming join ordering and join algorithms, with a worked four-table example.', '']],
      numerical: [['|R| = 1000, |S| = 2000, V(R,a) = 100, V(S,a) = 200. Estimate |R ⋈ S|.', '<div class="calc">1000 × 2000 / 200 = <span class="hl">10 000</span></div>'], ['Grace hash cost for M = 200, N = 800?', '<div class="calc">3 × 1000 = <span class="hl">3 000</span></div>'], ['Left-deep orders of 5 tables (with cross products)?', '<div class="calc">5! = <span class="hl">120</span></div>']],
      marks: '<ul class="mb-0"><li>Algebra and rewrites: 2.</li><li>Estimation: 2.</li><li>DP ordering: 2.</li><li>Join costs: 2.</li><li>Access paths: 2.</li></ul>',
      keywords: ['relational algebra', 'pushdown', 'selectivity', 'cardinality', 'cost model', 'dynamic programming', 'left-deep', 'hash join', 'sort-merge', 'EXPLAIN']
    },
    K: [
      { t: 'mcq', q: 'Which rewrite never changes a query’s result and usually shrinks joins?', o: ['Pushing a single-table selection below a join', 'Removing a join predicate', 'Replacing UNION with UNION ALL', 'Dropping DISTINCT'], a: 0, why: 'σ commutes with ⋈ for its own table.', no: [null, 'Creates a cross product.', 'May add duplicates.', 'May add duplicates.'] },
      { t: 'tf', q: 'True or false: an index scan is always faster than a sequential scan.', a: false, why: 'Not when many rows match.' },
      { t: 'fill', q: 'System R optimises join order with ____ programming over subsets of tables.', a: ['dynamic'], why: 'DP.' },
      { t: 'num', q: 'Grace hash join I/O for M = 1000, N = 500?', a: 4500, tol: 0, why: '3 × 1500.' },
      { t: 'order', q: 'Order the stages of query processing.', o: ['Parse', 'Rewrite', 'Estimate cardinalities', 'Search plans', 'Execute'], why: 'Pipeline.' },
      { t: 'match', q: 'Match the join algorithm to its strength.', o: [['Hash join', 'Large equi-joins'], ['Index nested loop', 'Tiny outer, indexed inner'], ['Sort-merge', 'Pre-sorted inputs'], ['Block nested loop', 'Non-equality predicates']], why: 'Operators.' },
      { t: 'mcq', q: 'EXPLAIN ANALYZE shows estimated 50 rows, actual 500 000. Most likely fix?', o: ['Refresh statistics (ANALYZE) or add extended statistics', 'Add more RAM', 'Rewrite in another language', 'Drop all indexes'], a: 0, why: 'Misestimate.', no: [null, 'Doesn’t fix estimates.', 'Irrelevant.', 'Harmful.'] },
      { t: 'scn', q: 'WHERE YEAR(created_at) = 2026 ignores an index on created_at. Best rewrite?', o: ['created_at >= DATE \'2026-01-01\' AND created_at < DATE \'2027-01-01\'', 'Add ORDER BY', 'CAST(created_at AS TEXT) LIKE \'2026%\'', 'Use DISTINCT'], a: 0, why: 'Sargable range.', no: [null, 'No effect on access.', 'Still a function or cast.', 'Unrelated.'] },
      { t: 'tf', q: 'True or false: join order affects cost but not the result of inner joins.', a: true, why: 'Commutative and associative.' },
      { t: 'mcq', q: 'Why does the DP start this example’s plan with customers?', o: ['The 2% filter makes it the smallest input', 'It is alphabetically first', 'It has the most rows', 'It has no indexes'], a: 0, why: 'Small intermediates.', no: [null, 'Names don’t matter.', 'Opposite.', 'Irrelevant here.'] }
    ],
    L: { scenario: 'Explain how a database chooses a plan for a four-table join, and how you would diagnose a slow one.', model: '<p>“The optimiser turns SQL into relational algebra, pushes filters and projections down, estimates the rows each step produces from statistics, and uses dynamic programming to keep the cheapest plan for each subset of tables. In my example the written order costs 12 million intermediate rows. Pushing the 2% customer filter and the 10% product filter down and starting from customers costs 108 000. For each join it picks an algorithm. With 1 000 and 500 pages and 102 buffers, a hash join costs about 4 500 I/Os, block nested loop 5 500 and a page nested loop 501 000. To diagnose a slow query I run EXPLAIN ANALYZE and compare estimated with actual rows. A large gap means stale or missing statistics, correlated columns or a function on an indexed column, which I fix with ANALYZE, extended statistics or a sargable rewrite.”</p>', checklist: ['Algebra and rewrite', 'Cardinality estimate', 'DP ordering', 'Concrete costs', 'Join algorithms', 'EXPLAIN ANALYZE'] },
    M: {
      myths: [['The order you write joins is the order they run.', 'The optimiser reorders inner joins freely.', ''], ['Indexes always help.', 'Above roughly 1–10% of rows, scans win.', ''], ['Optimisers find the best plan.', 'They find the best plan by their estimates.', ''], ['More joins means slower, always.', 'Selective joins can shrink results.', ''], ['Hints are the first fix.', 'Fix statistics and predicates first.', '']],
      sheet: { def: 'Rewrite, estimate, search, choose operators.', flow: 'SQL → algebra → pushdown → cardinalities → DP → operators → plan', points: ['Push σ and π down.', '|R⋈S| ≈ |R||S| / max V.', 'DP keeps best per subset.', 'BNL M + ⌈M/(B−2)⌉N.', 'Hash ≈ 3(M+N).', 'Check estimated vs actual.'], keywords: ['pushdown', 'cardinality', 'DP', 'hash join', 'EXPLAIN'] }
    }
  });
})();
