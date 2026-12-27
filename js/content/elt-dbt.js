/* VisualCS content — ETL versus ELT and dbt: load raw data first, transform with SQL models in the warehouse, ref() builds a DAG, layered staging / intermediate / marts models, topological and parallel builds, data tests, selecting downstream models, and incremental models with a lookback window (sections A–M). Simulation: js/viz/elt-dbt.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('elt-dbt', {
    tagline: '<b>Load first, transform inside the warehouse.</b> Six SQL models reference each other with <code>ref()</code>, and dbt turns those references into a <b>DAG</b> it builds in dependency order: 28 s one model at a time, <b>23 s with 4 threads</b> (the critical path). Three tests on raw orders catch a duplicate id, a missing customer and a status written “PAID”. The staging model fixes all three, and the same tests then pass. An <b>incremental</b> model processes 87 000 rows over 30 days instead of 465 000 for daily full rebuilds.',
    A: {
      what: '<p><b>ETL</b> (extract, transform, load) cleans and reshapes data in a separate engine <b>before</b> loading it into the warehouse. <b>ELT</b> loads raw data <b>first</b> and transforms it with SQL <b>inside</b> the warehouse or lakehouse. That became practical once cloud warehouses made storage cheap and compute elastic.</p><p>ELT keeps the raw data. A bug in a transformation can be fixed and the tables rebuilt without re-extracting.</p><p><b>dbt</b> (data build tool) is the common way to manage the T in ELT. Each <b>model</b> is a SELECT statement in a file. <code>{{ ref(\'stg_orders\') }}</code> refers to another model, and <code>{{ source(\'raw\', \'orders\') }}</code> to a raw table. From these references dbt builds a <b>DAG</b>, runs models in <b>topological order</b> (in parallel threads where possible) and materialises them as views, tables or <b>incremental</b> tables.</p><p>Models are layered: <b>staging</b> (one per source: rename, cast, dedupe), <b>intermediate</b> (joins and business logic) and <b>marts</b> (facts and dimensions for BI). <b>Tests</b> such as unique, not_null, accepted_values and relationships run as queries that return failing rows. Docs and lineage come from the same DAG. <b>Incremental</b> models process only new or changed rows, usually with a lookback window for late data.</p>',
      why: 'ELT with dbt brings software engineering (version control, review, tests, modular code, lineage) to analytics SQL. Pipelines become easier to trust and change.',
      problem: 'Turn raw source tables into trustworthy, tested analytics tables reproducibly and efficiently.',
      where: 'Modern data stacks: ingestion tools load raw data into Snowflake, BigQuery, Redshift, Databricks or DuckDB. dbt transforms it, BI tools read the marts, and an orchestrator schedules the runs.',
      happens: 'Extract and load raw → staging models clean each source → intermediate models join → marts serve BI → tests check each layer → dbt builds in DAG order → incremental models append new rows on each run.',
      model: '<b>A recipe book with cross-references:</b> each recipe (model) says “use the sauce from page 12” (ref). The cook works out an order from the references, makes the sauces first and runs several pans in parallel. Before serving, they taste each component (tests). Tomorrow they only cook today’s new orders (incremental).',
      outcomes: ['Contrast ETL with ELT.', 'Explain dbt models, ref() and source().', 'Derive a build order from the model DAG and estimate parallel run time.', 'Write and interpret data tests.', 'Design staging, intermediate and mart layers.', 'Explain incremental models and lookback windows.']
    },
    B: {
      title: 'The spreadsheet of SQL scripts',
      story: 'An analytics team ran 40 SQL scripts in an order written down in a spreadsheet. When someone changed the customers script, two reports broke a week later and nobody knew which scripts depended on it. Moving to dbt replaced the spreadsheet with ref(). The DAG showed exactly which models were downstream, and running “the changed model and everything after it” took one command. Tests added to the staging layer caught a duplicate order id on the first night, before it reached the revenue dashboard.',
      life: [['📖', 'Recipe says “see page 12”', 'ref().'], ['🍳', 'Sauce before the main dish', 'Topological order.'], ['👩‍🍳', 'Several cooks in parallel', 'Threads.'], ['👅', 'Tasting each component', 'Tests.'], ['🧾', 'Only today’s orders', 'Incremental.']],
      tech: [['dbt Core / dbt Cloud', 'Models, tests, docs, lineage', ''], ['Ingestion (Fivetran, Airbyte, custom)', 'Extract and load raw', ''], ['Warehouses (Snowflake, BigQuery, DuckDB)', 'Run the SQL', ''], ['Orchestrators (Airflow, Dagster)', 'Schedule runs', '']],
      map: [['Recipe', 'Model', ''], ['Page reference', 'ref()', ''], ['Pantry', 'Raw source', ''], ['Menu dish', 'Mart', '']],
      reality: 'dbt itself only compiles SQL and sends it to the warehouse; all the heavy computation happens in the warehouse engine.'
    },
    C: {
      intro: 'References → DAG → ordered, tested builds.',
      math: `<div class="formula">level(m) = 0 for sources, else 1 + max level(dependencies) · run models level by level</div>
        <div class="formula">run time with enough threads = longest (critical) path · with 1 thread = Σ model times</div>
        <div class="formula">incremental: rows per run = new rows × (1 + lookback days) instead of all rows so far</div>`,
      diagram: {
        w: 1100, h: 220, title: 'ELT with dbt', desc: 'Raw data loaded first; dbt models transform it inside the warehouse.',
        nodes: [['src', 10, 80, 170, 60, 'Sources', 'apps, APIs, files', 'slate'], ['raw', 230, 80, 170, 60, 'Raw tables', 'loaded as-is', 'amber'], ['stg', 450, 80, 170, 60, 'Staging', 'clean, rename, dedupe', 'blue'], ['int', 670, 80, 170, 60, 'Intermediate', 'joins, logic', 'blue'], ['mart', 890, 80, 200, 60, 'Marts', 'facts, dimensions', 'green']],
        edges: [['src', 'raw', 'EL'], ['raw', 'stg', 'source()'], ['stg', 'int', 'ref()'], ['int', 'mart', 'ref()']]
      },
      legend: [['amber', 'Loaded raw'], ['blue', 'dbt models'], ['green', 'Served']]
    },
    D: {
      intro: 'Compare where the transformation happens in ETL and ELT. Then open a small dbt project: three raw sources and six models linked by ref(). See the DAG levels and a Gantt chart of the build with 1 to 4 threads. Run tests on the raw orders and watch three fail. Run them again on the staging model, where they pass. Select a model and everything downstream of it. Finally, compare full rebuilds with incremental runs over 30 days. The sliders set the number of threads and the incremental lookback in days.',
      whatif: 'With 4 threads the build still takes 23 s. Which chain of models sets that limit, and what would make it shorter?',
      reality: 'Large projects have hundreds or thousands of models; state-based selection rebuilds only what changed.'
    },
    E: [
      ['ETL vs ELT', 'Transform before or after load.', 'Choose architecture.', 'ELT keeps raw', 'Sources', 'Raw tables', 'Models.'],
      ['Models & ref()', 'SELECT + references.', 'Modular SQL.', '6 models, 3 sources', 'SQL files', 'DAG', 'Order.'],
      ['Build order', 'Topological levels, threads.', 'Correct and fast.', '28 s → 23 s (4 threads)', 'DAG', 'Gantt', 'Test.'],
      ['Tests', 'Queries returning bad rows.', 'Trust.', 'raw: 3 fail · staging: 0', 'Models', 'Pass/fail', 'Select.'],
      ['Selection', 'model+ downstream.', 'Rebuild what changed.', 'stg_customers+ → 3 models', 'Changed model', 'Subset', 'Incremental.'],
      ['Incremental', 'Only new rows + lookback.', 'Cost.', '465 000 → 87 000 rows', 'New data', 'Merged table', 'Serve.']
    ],
    F: [
      { term: 'ELT', alias: ['elt', 'etl', 'extract load transform', 'extract transform load'], def: 'Load raw data first, transform in the warehouse.', purpose: 'Keep raw, use warehouse compute.', how: 'EL tool + SQL models.', example: 'raw.orders → stg_orders.', related: 'dbt model', deep: '<p>ETL still suits heavy pre-load processing, privacy filtering or legacy targets.</p>' },
      { term: 'dbt model', alias: ['dbt', 'model', 'dbt model', 'materialization', 'materialisation'], def: 'A SELECT statement dbt turns into a view or table.', purpose: 'Modular transformations.', how: 'models/*.sql + config.', example: 'fct_orders.', related: 'ref()', deep: '<p>Materialisations: view, table, incremental, ephemeral.</p>' },
      { term: 'ref()', alias: ['ref', 'ref()', 'source', 'source()', 'lineage', 'dag'], def: 'Jinja function referencing another model.', purpose: 'Dependencies and environments.', how: 'Compiles to the right schema.table.', example: "ref('stg_orders').", related: 'Build order', deep: '<p>The DAG also powers docs and lineage graphs.</p>' },
      { term: 'Build order', alias: ['build order', 'topological order', 'threads', 'critical path', 'dbt run', 'dbt build'], def: 'Run each model after its dependencies.', purpose: 'Correct, parallel builds.', how: 'Topological sort, thread pool.', example: '23 s critical path.', related: 'ref()', deep: '<p>dbt build interleaves tests so failures stop downstream models.</p>' },
      { term: 'Data test', alias: ['test', 'data test', 'unique', 'not_null', 'accepted_values', 'relationships'], def: 'Query that returns rows violating an expectation.', purpose: 'Catch bad data.', how: 'Declare in YAML.', example: 'unique(order_id) fails on 103.', related: 'Staging model', deep: '<p>Unit tests (fixed inputs and expected outputs) test the logic; data tests check the data.</p>' },
      { term: 'Staging model', alias: ['staging', 'stg', 'intermediate', 'mart', 'fact', 'dimension'], def: 'One-to-one cleaned view of a source.', purpose: 'Single place to fix raw issues.', how: 'Rename, cast, dedupe.', example: 'stg_orders: 6 rows.', related: 'Data test', deep: '<p>Marts are facts (events) and dimensions (entities) for BI.</p>' },
      { term: 'Incremental model', alias: ['incremental', 'is_incremental', 'lookback', 'merge', 'full refresh'], def: 'Process only new or changed rows each run.', purpose: 'Lower cost and time.', how: 'Filter on max timestamp, merge.', example: '87 000 vs 465 000.', related: 'Build order', deep: '<p>A lookback window catches late-arriving rows; occasional full refreshes fix drift.</p>' }
    ],
    G: function () {
      const L = VCS.lake, lv = L.levels(L.MODELS), s1 = L.schedule(L.MODELS, 1), s2 = L.schedule(L.MODELS, 2), s4 = L.schedule(L.MODELS, 4), tr = L.tests(L.RAW), stg = L.staging(L.RAW), ts = L.tests(stg), inc = L.incremental(30, 1000, 2), inc0 = L.incremental(30, 1000, 0);
      return {
        intro: 'Six models over three raw sources; build times in seconds: stg_orders 4, stg_customers 2, stg_payments 3, int_order_payments 6, fct_orders 8, dim_customers 5.',
        steps: [
          ['DAG levels', `<div class="calc">${L.topo(L.MODELS).map(n => `${n} L${lv[n]}`).join(' · ')}</div>`],
          ['Build time', `<div class="calc">1 thread: ${s1.makespan} s · 2 threads: ${s2.makespan} s · 4 threads: <span class="hl">${s4.makespan} s</span> = stg_orders 4 + int 6 + fct 8 + dim 5 (critical path)</div>`],
          ['Tests on raw.orders', `<div class="calc">${tr.map(t => `${t.t}: ${t.fail.length ? 'FAIL ' + t.fail.join(', ') : 'pass'}`).join(' · ')}</div>`],
          ['stg_orders fixes', `<div class="calc">keep latest row per id (103 → returned), drop null customer (106), lower-case status → ${stg.length} rows; tests: ${ts.map(t => t.fail.length ? 'FAIL' : 'pass').join(', ')}</div>`],
          ['Select downstream', `<div class="calc">dbt build -s stg_customers+ → stg_customers, ${L.downstream(L.MODELS, 'stg_customers').join(', ')}</div>`],
          ['Incremental, 30 days × 1 000 rows', `<div class="calc">full rebuild daily: 1 000 × (1 + … + 30) = ${inc.full} · incremental, 2-day lookback: ${inc.inc} (<span class="hl">${inc.ratio.toFixed(1)}×</span> less) · no lookback: ${inc0.inc}</div>`]
        ],
        result: `<p>The build takes ${s4.makespan} s with 4 threads, bad raw rows are caught and cleaned in staging, and the incremental model does ${inc.ratio.toFixed(1)}× less work.</p>`,
        interpret: 'More threads stop helping once the critical path dominates; shorten the slowest chain instead.',
        tryit: ['Models A (3 s) → B (4 s), and C (5 s) independent. Build time with 2 threads?', '<div class="calc">max(3 + 4, 5) = <span class="hl">7 s</span></div>'],
        verify: { lv: L.topo(L.MODELS).map(n => lv[n]), ms: [s1.makespan, s2.makespan, s4.makespan], fails: tr.map(t => t.fail), stg: stg.length, ts: ts.map(t => t.fail.length), down: L.downstream(L.MODELS, 'stg_customers'), inc: [inc.full, inc.inc, inc0.inc] }
      };
    },
    H: {
      tables: [
        { title: 'ETL vs ELT', head: ['Aspect', 'ETL', 'ELT'], rows: [['Transform where', 'Separate engine before load', 'Inside warehouse after load'], ['Raw data kept', 'Often not', 'Yes'], ['Language', 'Tool-specific / code', 'Mostly SQL'], ['Rebuild after bug', 'Re-extract', 'Re-run models'], ['Fits', 'Strict pre-load rules, legacy', 'Cloud warehouses, lakehouses']] },
        { title: 'dbt materialisations', head: ['Type', 'Stored?', 'Use'], rows: [['view', 'No (query)', 'Light staging'], ['table', 'Yes, rebuilt', 'Marts'], ['incremental', 'Yes, appended / merged', 'Large event tables'], ['ephemeral', 'No (inlined CTE)', 'Small helpers']] },
        { title: 'Threads vs build time', head: ['Threads', 'Seconds'], rows: [['1', '28'], ['2', '24'], ['4', '23 (critical path)']] }
      ],
      choose: { options: ['View', 'Table', 'Incremental', 'Ephemeral'], questions: [['Light renaming of a small source', [3, 1, 0, 1], [1, 0, 0, 0], 'Cheap view.'], ['Mart queried by dashboards all day', [0, 3, 1, 0], [0, 1, 0, 0], 'Fast reads.'], ['Billion-row clickstream growing daily', [0, 0, 3, 0], [0, 0, 1, 0], 'Incremental.'], ['Small helper used by one model', [1, 0, 0, 3], [0, 0, 0, 1], 'Inline.']] }
    },
    I: {
      adv: [['Raw data kept', 'Rebuild any time.'], ['SQL + Git', 'Review, versioning.'], ['Automatic DAG', 'Order and lineage.'], ['Built-in tests and docs', 'Trust.']],
      dis: [['Warehouse compute cost', 'Transforms run there.'], ['Jinja complexity', 'Macros can get opaque.'], ['Not for streaming', 'Batch oriented.']],
      lim: [['Incremental logic is subtle', 'Late data, merges.'], ['Large DAGs', 'Need selection, state.'], ['Data tests are not unit tests', 'Need both.']],
      apps: [['Analytics engineering', ''], ['BI marts', ''], ['ML feature tables', ''], ['Finance reporting', '']]
    },
    J: {
      defs: [['ELT', `Load ${kw('raw data')} first, transform ${kw('in the warehouse')}.`], ['ref()', `dbt function declaring a ${kw('dependency')} on another model.`], ['Incremental model', `Processes only ${kw('new or changed rows')} each run.`]],
      two: [['Why has ELT replaced ETL in cloud stacks?', '<p>Cheap storage, elastic compute, raw kept.</p>'], ['How does dbt know the build order?', '<p>DAG from ref().</p>'], ['Why use a lookback in incremental models?', '<p>Late-arriving data.</p>']],
      five: [['Draw a model DAG and its build order.', '<p>Levels, threads.</p>'], ['Explain dbt tests with examples.', '<p>unique, not_null, accepted_values.</p>']],
      ten: [['Explain ELT with dbt: layers, ref() DAG, build order, tests, selection and incremental models, with an example.', '<p>Full answer.</p>']],
      numerical: [['Chain 4 + 6 + 8 + 5 s; other models 2 and 3 s in parallel. Minimum build time?', '<div class="calc"><span class="hl">23 s</span></div>'], ['30 days × 1 000 rows, daily full rebuild: total rows?', '<div class="calc"><span class="hl">465 000</span></div>'], ['Same with incremental, no lookback?', '<div class="calc"><span class="hl">30 000</span></div>']],
      marks: '<ul class="mb-0"><li>ETL vs ELT: 2.</li><li>DAG and order: 3.</li><li>Tests: 2.</li><li>Incremental: 3.</li></ul>',
      keywords: ['ETL', 'ELT', 'dbt', 'model', 'ref', 'source', 'DAG', 'topological order', 'threads', 'staging', 'mart', 'data test', 'materialisation', 'incremental', 'lookback']
    },
    K: [
      { t: 'mcq', q: 'What is the main difference between ETL and ELT?', o: ['Whether transformation happens before or after loading into the warehouse', 'Whether data is extracted', 'ELT has no transformation', 'ETL is only for streaming'], a: 0, why: 'Order of T and L.', no: [null, 'Both extract.', 'It does.', 'No.'] },
      { t: 'num', q: 'Models: A 4 s → B 6 s → C 8 s, and D 3 s independent. With unlimited threads, build time?', a: 18, tol: 0.001, why: 'Critical path 4 + 6 + 8.' },
      { t: 'tf', q: 'True or false: dbt works out build order from ref() calls.', a: true, why: 'DAG.' },
      { t: 'tf', q: 'True or false: a failing dbt data test edits the bad rows automatically.', a: false, why: 'It only reports them.' },
      { t: 'fill', q: 'A dbt model that only processes new rows each run is ____.', a: ['incremental'], why: 'Incremental.' },
      { t: 'num', q: '10 days × 100 new rows; incremental with 1-day lookback. Total rows processed?', a: 1900, tol: 0.001, why: '100 + 9 × 200.' },
      { t: 'mcq', q: 'In layered dbt projects, where should a duplicate source row be removed?', o: ['Staging model for that source', 'Every mart', 'In the BI tool', 'Nowhere'], a: 0, why: 'Fix once, upstream.', no: [null, 'Repeated logic.', 'Too late.', 'No.'] },
      { t: 'match', q: 'Match the test.', o: [['unique', 'No repeated ids'], ['not_null', 'No missing values'], ['accepted_values', 'Status in a fixed set'], ['relationships', 'Foreign key exists in parent']], why: 'Generic tests.' },
      { t: 'scn', q: 'You changed stg_customers. What is the cheapest correct rebuild?', o: ['Build stg_customers and everything downstream (stg_customers+)', 'Rebuild the whole project', 'Only stg_customers', 'Only the marts'], a: 0, why: 'Downstream depends on it.', no: [null, 'Wasteful.', 'Stale downstream.', 'Stale staging.'] },
      { t: 'order', q: 'Order an ELT pipeline.', o: ['Extract from sources', 'Load raw tables', 'Build staging models', 'Build intermediate and mart models', 'Run tests and serve dashboards'], why: 'ELT order.' }
    ],
    L: { scenario: 'Explain ELT and how dbt manages transformations.', model: '<p>“ELT loads raw source data into the warehouse first and transforms it there with SQL, so raw data is kept and models can be rebuilt. In dbt each model is a SELECT; ref() and source() declare dependencies, giving a DAG that dbt runs in topological order across threads — six models taking 28 s serially finish in 23 s with 4 threads, set by the critical path. Staging models clean each source: tests on raw orders flag a duplicate id, a null customer and an invalid status, and all pass on stg_orders. Selecting stg_customers+ rebuilds only it and its descendants. Incremental models process new rows plus a lookback window: 87 000 rows over 30 days instead of 465 000 for daily full rebuilds.”</p>', checklist: ['ETL vs ELT', 'Models and ref()', 'DAG order and threads', 'Tests', 'Layers', 'Incremental'] },
    M: {
      myths: [['ELT means no transformation.', 'Transformation moves into the warehouse.', ''], ['dbt runs the SQL itself.', 'The warehouse does.', ''], ['More threads always speed builds up.', 'Critical path limit.', ''], ['Tests fix data.', 'They detect it.', ''], ['Incremental models never need full refresh.', 'Logic changes and drift.', '']],
      sheet: { def: 'Load raw, transform with tested SQL models in a DAG.', flow: 'extract → load raw → staging → intermediate → marts → tests', points: ['ref() → DAG.', 'Topological order, threads.', 'Time ≥ critical path.', 'unique, not_null, accepted_values.', 'model+ selects downstream.', 'Incremental + lookback.'], keywords: ['ELT', 'dbt', 'ref', 'tests', 'incremental'] }
    }
  });
})();
