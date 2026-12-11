/* VisualCS content — Data Warehousing (sections A–M). Simulation: js/viz/data-warehousing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /** Sample sales fact data shared by the worked example and the simulation. Revenue in Rs. '000. */
  VCS.dwData = (function () {
    const products = [['Phone', 'Electronics', 120], ['Laptop', 'Electronics', 200], ['Rice', 'Grocery', 40], ['Tea', 'Grocery', 25]];
    const stores = [['Colombo', 'West', 1.5], ['Kandy', 'Central', 1.0], ['Galle', 'South', 0.8]];
    const quarters = [['Q1', 0.9], ['Q2', 1.0], ['Q3', 1.1], ['Q4', 1.4]];
    const rows = [];
    quarters.forEach(([q, qs], qi) => products.forEach(([p, cat, base], pi) => stores.forEach(([city, region, m], si) => {
      rows.push({ year: 2025, quarter: q, product: p, category: cat, city, region, revenue: Math.round(base * m * qs + (qi * 3 + pi * 2 + si) % 7) });
    })));
    return { rows, products, stores, quarters };
  })();
  /** Aggregate revenue by two dimensions with an optional filter. */
  VCS.dwPivot = function (rowDim, colDim, filter) {
    const rows = VCS.dwData.rows.filter(r => !filter || filter(r));
    const R = Array.from(new Set(rows.map(r => r[rowDim]))), C = Array.from(new Set(rows.map(r => r[colDim])));
    const cell = {}; rows.forEach(r => { const k = r[rowDim] + '|' + r[colDim]; cell[k] = (cell[k] || 0) + r.revenue; });
    return { R, C, cell, total: rows.reduce((s, r) => s + r.revenue, 0) };
  };

  VCS.defineTopic('data-warehousing', {
    tagline: 'Copy data out of many operational systems, <b>clean and integrate</b> it (ETL), store it in a <b>star schema</b> built for analysis, and slice it like a <b>cube</b>.',
    A: {
      what: 'A data warehouse is a <b>central, integrated, historical database designed for analysis and reporting</b>, separate from the systems that run day-to-day operations.',
      why: 'Running big analytical queries on the live sales database slowed down the tills, and each department’s system used different codes and formats, so nobody trusted company-wide reports. Bill Inmon (1990s) defined the warehouse as subject-oriented, integrated, time-variant and non-volatile; Ralph Kimball popularised dimensional (star-schema) modelling.',
      problem: 'One consistent, historical “single version of the truth” that can answer questions like “revenue by region and quarter, compared with last year” quickly — without hurting operational systems.',
      where: '<b>Walmart</b>’s retail warehouse, bank regulatory and risk reporting, telecom churn analysis, and cloud warehouses such as <b>Snowflake</b>, <b>Google BigQuery</b> and <b>Amazon Redshift</b>.',
      happens: 'Data is extracted from source systems, transformed (cleaned, conformed, keyed) and loaded into fact and dimension tables; analysts then aggregate it along dimensions (OLAP).',
      model: '<b>A library of facts, indexed by who, what, where and when.</b> Every sale is a fact row; dimensions describe it; analysis = grouping facts by dimension attributes.',
      outcomes: ['Explain the four Inmon characteristics of a warehouse.', 'Trace ETL from OLTP sources into a star schema.', 'Identify fact tables, measures, dimension tables and surrogate keys.', 'Perform roll-up, drill-down, slice, dice and pivot on a cube.', 'Contrast OLTP vs OLAP, star vs snowflake, warehouse vs data lake.']
    },
    B: {
      title: 'A chain of shops and its head-office ledger',
      story: 'Each shop keeps its own receipts in its own way. Once a night, head office collects every shop’s receipts (extract), rewrites them into one standard format — same product codes, same date format, mistakes fixed (transform) — and files them into one big ledger organised for questions (load). The ledger has a central list of sales, and side indexes for products, shops and dates. Managers can then ask “how much tea did the south sell last quarter?” in seconds.',
      life: [['🧾', 'Each shop’s receipts', 'Operational records.'], ['🚚', 'Nightly collection', 'Moving copies to head office.'], ['✍️', 'Rewriting in one standard', 'Same codes, fixed errors.'], ['📗', 'The big ledger', 'Organised for questions, not for selling.'], ['🔎', 'Side indexes', 'Product, shop and date look-ups.']],
      tech: [['🗄️', 'OLTP systems', 'POS, e-commerce, CRM databases.'], ['⏬', 'Extract', 'Full or incremental (CDC) copies.'], ['🧹', 'Transform', 'Cleaning, conforming, deduplicating, surrogate keys.'], ['⭐', 'Star schema', 'Fact table + dimension tables.'], ['🧊', 'OLAP cube', 'Aggregations along dimensions.']],
      map: [['Receipts', 'Rows in normalised OLTP tables', 'OLTP rows are updated in place; the warehouse keeps history.'], ['Nightly collection', 'Batch ETL', 'Modern warehouses also use ELT (load first, transform with SQL) and near-real-time CDC.'], ['Standard format', 'Conformed dimensions', 'Conforming also means shared keys across fact tables (bus architecture).'], ['Big ledger', 'Fact table', 'Facts are numeric measures at a declared grain (e.g. one row per product per store per day).'], ['Side indexes', 'Dimension tables', 'Dimensions are denormalised and may track history (slowly changing dimensions).']],
      reality: 'Cloud warehouses store tables in <b>columnar</b> format and separate storage from compute, so the “cube” is usually computed on the fly by SQL (GROUP BY, ROLLUP, CUBE) rather than pre-built as a physical MOLAP cube.'
    },
    C: {
      intro: 'Classic layered architecture: sources → staging/ETL → warehouse (star schema) → data marts → BI tools.',
      diagram: {
        w: 1100, h: 430, title: 'Data warehouse architecture', desc: 'Operational sources (POS, e-commerce, CRM, spreadsheets) are extracted into a staging area, transformed and loaded into the warehouse star schema with a fact table and dimension tables, from which data marts and an OLAP layer feed BI dashboards and data mining.',
        groups: [[380, 20, 420, 390, 'Enterprise data warehouse', 'p']],
        nodes: [
          ['pos', 20, 30, 150, 60, 'POS database', 'OLTP', 'slate', { d: 'Till transactions; normalised, updated constantly.' }],
          ['web', 20, 110, 150, 60, 'E-commerce DB', 'OLTP', 'slate', { d: 'Online orders.' }],
          ['crm', 20, 190, 150, 60, 'CRM', 'customers', 'slate', { d: 'Customer master data.' }],
          ['xls', 20, 270, 150, 60, 'Files / APIs', 'CSV, Excel', 'slate', { d: 'Budgets, exchange rates, external data.' }],
          ['etl', 200, 140, 150, 110, 'Staging + ETL', 'extract · transform · load', 'amber', { d: 'Extracts changes, cleans and conforms them, assigns surrogate keys and loads the warehouse.', i: 'source rows', o: 'conformed facts and dimensions' }],
          ['fact', 500, 160, 180, 90, 'Fact_Sales', 'measures + foreign keys', 'p', { d: 'One row per sale line: date_key, product_key, store_key, customer_key, quantity, revenue.', i: 'transformed transactions', o: 'aggregations' }],
          ['dd', 400, 50, 160, 60, 'Dim_Date', 'day→month→quarter→year', 'blue', { d: 'Calendar attributes for time hierarchies.' }],
          ['dp', 620, 50, 160, 60, 'Dim_Product', 'product→category', 'green', { d: 'Descriptive product attributes.' }],
          ['ds', 400, 310, 160, 60, 'Dim_Store', 'city→region', 'teal', { d: 'Location hierarchy.' }],
          ['dc', 620, 310, 160, 60, 'Dim_Customer', 'segment, age band', 'purple', { d: 'Customer attributes (may be a slowly changing dimension).' }],
          ['mart', 840, 60, 170, 70, 'Data marts', 'sales · finance', 'cyan', { d: 'Subject-specific subsets for departments.' }],
          ['olap', 840, 170, 170, 70, 'OLAP / cube', 'roll-up · slice · dice', 'orange', { d: 'Multidimensional aggregation layer.' }],
          ['bi', 840, 280, 170, 70, 'BI & mining', 'dashboards · reports · ML', 'red', { d: 'Power BI/Tableau dashboards, ad-hoc SQL and data mining.' }]
        ],
        edges: [['pos', 'etl', ''], ['web', 'etl', ''], ['crm', 'etl', ''], ['xls', 'etl', ''], ['etl', 'fact', 'load'], ['fact', 'dd', ''], ['fact', 'dp', ''], ['fact', 'ds', ''], ['fact', 'dc', ''], ['fact', 'mart', ''], ['fact', 'olap', ''], ['olap', 'bi', '']]
      },
      legend: [['slate', 'OLTP sources'], ['amber', 'ETL'], ['p', 'Fact table'], ['blue', 'Dimensions'], ['orange', 'OLAP']]
    },
    D: {
      intro: 'Sales data from 3 shops, 4 products and 4 quarters of 2025 (48 fact rows, revenue in Rs. ’000) flows through ETL into a star schema, then is analysed as a cube. Every table below is aggregated live from those 48 rows.',
      whatif: 'Use the OLAP buttons to apply roll-up, drill-down, slice, dice and pivot directly — the numbers are recomputed every time.',
      reality: 'In SQL these operations are GROUP BY (roll-up/drill-down), WHERE (slice/dice) and PIVOT or GROUP BY CUBE/ROLLUP/GROUPING SETS.'
    },
    E: [
      ['Operational (OLTP) sources', 'Shops, website and CRM record transactions in normalised databases.', 'They are optimised for fast inserts/updates, not analysis.', 'OLTP systems', 'Business events', 'Normalised rows', 'Extract.'],
      ['Extract', 'New/changed rows are copied into a staging area (full load or incremental/CDC).', 'Analysis must not slow down operations.', 'ETL tool / CDC', 'Source tables', 'Raw staged rows', 'Transform.'],
      ['Transform', 'Clean (nulls, typos), conform codes, deduplicate, derive fields, look up surrogate keys.', 'Integrated, consistent data across sources.', 'ETL engine', 'Staged rows', 'Conformed records', 'Load.'],
      ['Load into the star schema', 'Insert facts with foreign keys to dimension rows; add new dimension members.', 'Star schemas make analytical joins simple and fast.', 'Warehouse DB', 'Conformed records', 'Fact_Sales + Dim tables', 'Aggregate.'],
      ['Build the cube view', 'Aggregate a measure (revenue) along dimensions (category × quarter).', 'Managers ask questions in terms of dimensions.', 'OLAP engine / SQL GROUP BY', 'Fact rows', 'Pivot table of sums', 'Navigate hierarchies.'],
      ['Roll-up and drill-down', 'Move up a hierarchy (quarter → year) to summarise or down (category → product) for detail.', 'Analysis moves between overview and detail.', 'OLAP engine', 'Current view', 'Coarser / finer aggregates', 'Restrict the cube.'],
      ['Slice and dice', 'Slice fixes one dimension value (region = West); dice selects a sub-cube on several dimensions.', 'Focus on the subset that matters.', 'OLAP engine', 'Cube', 'Filtered sub-cube', 'Re-orient.'],
      ['Pivot', 'Rotate the view: swap rows and columns.', 'Different layouts reveal different patterns.', 'BI tool', 'Current view', 'Rotated table', 'Report / mine.']
    ],
    F: [
      { term: 'Fact table', alias: ['fact'], def: 'The central table storing numeric measures of business events at a declared grain, with foreign keys to dimensions.', purpose: 'Holds what you aggregate.', how: 'Very long, narrow; one row per event at the grain.', example: 'Fact_Sales(date_key, product_key, store_key, qty, revenue).', related: 'Measure, grain', deep: '<p>Measures can be <b>additive</b> (revenue: sum over any dimension), <b>semi-additive</b> (account balance: not over time) or <b>non-additive</b> (ratios). Types of fact tables: transaction, periodic snapshot, accumulating snapshot, factless.</p>' },
      { term: 'Dimension table', alias: ['dimension'], def: 'A table of descriptive attributes used to filter, group and label facts.', purpose: 'Provides the “by what” of analysis.', how: 'Wide, denormalised, with a surrogate key and hierarchies.', example: 'Dim_Product(product_key, name, category, brand).', related: 'Hierarchy, SCD', deep: '<p>A <b>conformed dimension</b> is shared by several fact tables with the same keys and meaning, enabling drill-across.</p>' },
      { term: 'Star schema', alias: ['star'], def: 'A fact table surrounded by denormalised dimension tables, each joined by one key.', purpose: 'Simple, fast analytical queries.', how: 'Joins are one hop from the fact to each dimension.', example: 'Fact_Sales joined to Dim_Date, Dim_Product, Dim_Store.', related: 'Snowflake schema', deep: '<p>Snowflake schemas normalise dimensions into sub-tables (product → category table), saving space but adding joins. Galaxy (fact constellation) = multiple fact tables sharing dimensions.</p>' },
      { term: 'ETL', alias: ['elt', 'extract transform load'], def: 'Extract, Transform, Load — the process that moves data from sources into the warehouse.', purpose: 'Produce clean, integrated, historical data.', how: 'Extract changed rows, transform in staging, load into the schema.', example: 'Nightly job converting “Cmb”, “COLOMBO” and “Colombo 07” to one city key.', related: 'CDC, staging area', deep: '<p><b>ELT</b> loads raw data first and transforms inside the warehouse using SQL (common in cloud warehouses with dbt). <b>CDC</b> reads database change logs for incremental loads.</p>' },
      { term: 'Surrogate key', def: 'A meaningless integer key assigned by the warehouse to each dimension row.', purpose: 'Decouple from source keys and track history.', how: 'Generated during ETL; facts reference it.', example: 'product_key 1042 for source code “PHN-07” version 2.', related: 'Slowly changing dimension', deep: '<p>Needed for <b>SCD Type 2</b>: when a customer moves city, a new dimension row with a new surrogate key preserves which city past sales belonged to.</p>' },
      { term: 'OLAP', alias: ['olap cube', 'cube'], def: 'Online Analytical Processing: interactive multidimensional analysis of aggregated data.', purpose: 'Fast slicing and summarising across dimensions.', how: 'Operations: roll-up, drill-down, slice, dice, pivot.', example: 'Revenue by region × category × quarter.', related: 'MOLAP, ROLAP', deep: '<p><b>MOLAP</b> pre-computes cubes in arrays; <b>ROLAP</b> computes with SQL over relational tables; <b>HOLAP</b> mixes both.</p>' },
      { term: 'Roll-up / drill-down', alias: ['roll-up', 'drill-down', 'rollup'], def: 'Roll-up aggregates to a higher level of a hierarchy (or removes a dimension); drill-down goes to finer detail.', purpose: 'Move between summary and detail.', how: 'Change the grouping level.', example: 'Quarter → year (roll-up); category → product (drill-down).', related: 'Hierarchy', deep: '<p>SQL: <code>GROUP BY ROLLUP(year, quarter)</code> returns quarter rows, year subtotals and a grand total.</p>' },
      { term: 'Slice / dice / pivot', alias: ['slice', 'dice', 'pivot'], def: 'Slice fixes one dimension to one value; dice selects ranges/values on two or more dimensions; pivot rotates axes.', purpose: 'Focus and re-orient the analysis.', how: 'Filters (WHERE) and layout changes.', example: 'Slice region = West; dice {West, Central} × {Q1, Q2} × Electronics.', related: 'OLAP', deep: '<p>A slice reduces the cube’s dimensionality by one; a dice keeps the same number of dimensions but a smaller range.</p>' },
      { term: 'OLTP vs OLAP', alias: ['oltp'], def: 'OLTP = transaction processing (many short reads/writes); OLAP = analytical processing (few complex reads over history).', purpose: 'Explains why warehouses are separate systems.', how: 'OLTP is normalised and current; OLAP is denormalised and historical.', example: 'Till insert (OLTP) vs yearly revenue trend (OLAP).', related: 'Normalisation', deep: '<p>Inmon’s definition: <b>subject-oriented, integrated, time-variant, non-volatile</b>. Non-volatile = data is loaded and read, not updated by transactions.</p>' }
    ],
    G: function () {
      const P = VCS.dwPivot('category', 'quarter');
      const yr = VCS.dwPivot('category', 'year');
      const west = VCS.dwPivot('category', 'quarter', r => r.region === 'West');
      const fmt = n => n.toLocaleString('en-US');
      const tbl = (pv, rows, cols) => `<div class="table-wrap"><table class="data"><thead><tr><th></th>${cols.map(c => `<th class="num">${c}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r}</td>${cols.map(c => `<td class="num">${fmt(pv.cell[r + '|' + c] || 0)}</td>`).join('')}<td class="num"><b>${fmt(cols.reduce((s, c) => s + (pv.cell[r + '|' + c] || 0), 0))}</b></td></tr>`).join('')}</tbody></table></div>`;
      const s = VCS.dwData.rows[0];
      return {
        intro: 'A retailer with shops in Colombo, Kandy and Galle sells Phones, Laptops, Rice and Tea. 48 fact rows (4 quarters × 4 products × 3 shops) are loaded; all figures are Rs. ’000 and computed live.',
        steps: [
          ['Source records (OLTP, before ETL)', '<div class="calc">POS:  {txn: 88121, date: "02/01/2025", item: "PHN-07", shop: "CMB", amt: 182000}\nWEB:  {order: "W-5521", created: "2025-01-02T10:12", sku: "phone_x", city: "Colombo 07", total: "182,000"}</div><p>Same product, different codes; different date and money formats.</p>'],
          ['Transform & load into the star schema', `<div class="calc">Dim_Product: (1, Phone, Electronics) (2, Laptop, Electronics) (3, Rice, Grocery) (4, Tea, Grocery)\nDim_Store:   (1, Colombo, West) (2, Kandy, Central) (3, Galle, South)\nDim_Date:    (20250101 … Q1 … 2025)\nFact_Sales:  ${VCS.dwData.rows.length} rows, e.g. (date=2025-${s.quarter}, product=1, store=1, revenue=${s.revenue})</div>`],
          ['Cube view: revenue by category × quarter', tbl(P, P.R, P.C)],
          ['Roll-up: quarter → year', tbl(yr, yr.R, yr.C)],
          ['Slice: region = West (Colombo only)', tbl(west, west.R, west.C)]
        ],
        result: `<p>Total 2025 revenue = <b>Rs. ${fmt(P.total)}k</b>; the West (Colombo) contributes <b>Rs. ${fmt(west.total)}k</b> (${Math.round(west.total / P.total * 100)}%).</p>`,
        interpret: 'Q4 is the strongest quarter for every category (seasonal effect), and Electronics dominates revenue. The same 48 fact rows answered every question; only the grouping and filters changed.',
        tryit: ['Using the cube, what is a <b>dice</b>? Give the filter for “Electronics in West and Central during Q1–Q2”, and state whether it reduces the number of dimensions.', `<div class="calc">WHERE category = 'Electronics' AND region IN ('West','Central') AND quarter IN ('Q1','Q2')\nrevenue = Rs. ${fmt(VCS.dwPivot('category', 'quarter', r => r.category === 'Electronics' && ['West', 'Central'].includes(r.region) && ['Q1', 'Q2'].includes(r.quarter)).total)}k</div><p>A dice keeps the dimensions but restricts their ranges; a slice fixes one dimension to a single value, removing it.</p>`]
      };
    },
    H: {
      tables: [
        { title: 'OLTP vs OLAP (data warehouse)', head: ['Aspect', 'OLTP', 'OLAP / warehouse'], rows: [['Purpose', 'Run the business', 'Analyse the business'], ['Operations', 'Many short INSERT/UPDATE/SELECT', 'Few complex aggregating SELECTs'], ['Data', 'Current, detailed', 'Historical, integrated, summarised'], ['Schema', 'Normalised (3NF)', 'Denormalised (star/snowflake)'], ['Users', 'Clerks, apps (thousands)', 'Analysts, managers (fewer)'], ['Size', 'GB–TB', 'TB–PB'], ['Example', 'Bank account transfer', 'Quarterly revenue by region']] },
        { title: 'Star vs snowflake schema', head: ['Aspect', 'Star', 'Snowflake'], rows: [['Dimensions', 'Denormalised (one table each)', 'Normalised into sub-tables'], ['Joins', 'Fewer, simpler', 'More'], ['Query speed', 'Usually faster', 'Slower'], ['Storage', 'More redundancy', 'Less redundancy'], ['Maintenance', 'Simple', 'Easier attribute updates']] },
        { title: 'Data warehouse vs data lake vs lakehouse', head: ['Aspect', 'Warehouse', 'Data lake', 'Lakehouse'], rows: [['Data', 'Structured, cleaned', 'Raw, any format', 'Raw + curated tables'], ['Schema', 'On write', 'On read', 'Both (table formats)'], ['Users', 'BI analysts', 'Data scientists/engineers', 'Both'], ['Examples', 'Snowflake, Redshift, BigQuery', 'HDFS, S3', 'Delta Lake, Iceberg, Hudi']] }
      ],
      choose: { options: ['Data warehouse', 'Data lake', 'OLTP database'], questions: [['Do you need trusted, consistent KPIs for management dashboards?', [3, 0, 0], [0, 1, 1], 'Warehouses provide cleaned, conformed, governed data.'], ['Must you keep raw logs, images and JSON cheaply for future unknown uses?', [0, 3, 0], [1, 0, 1], 'Lakes store raw data of any format with schema-on-read.'], ['Is the workload many small transactions (orders, payments)?', [0, 0, 3], [1, 1, 0], 'That is OLTP.']] }
    },
    I: {
      adv: [['Single version of the truth', 'Integrated, consistent data across departments.'], ['Fast analytics', 'Schema and storage designed for aggregation.'], ['History', 'Time-variant data enables trends and comparisons.'], ['Offloads OLTP', 'Analysis does not slow operational systems.'], ['Data quality', 'Cleaning and conforming in ETL.']],
      dis: [['Cost and effort', 'ETL design and maintenance is expensive.'], ['Latency', 'Batch loads mean data is hours old.'], ['Rigid schema', 'Changes require remodelling.'], ['Structured only', 'Not ideal for raw text, images, logs.']],
      lim: [['Real-time decisions', 'Use streaming (Kafka + stream processing).'], ['Unstructured data science', 'Use a data lake/lakehouse.'], ['Transactional workloads', 'Use OLTP databases.'], ['Very small organisations', 'A reporting database may be enough.']],
      apps: [['Retail (Walmart)', 'Sales by store, product and time for replenishment.'], ['Banking', 'Regulatory and risk reporting.'], ['Telecom', 'Customer churn and usage analytics.'], ['Healthcare', 'Patient outcomes across hospitals.'], ['Cloud warehouses', 'Snowflake, BigQuery and Redshift for self-service BI.']]
    },
    J: {
      defs: [['Data warehouse', `A ${kw('subject-oriented')}, ${kw('integrated')}, ${kw('time-variant')} and ${kw('non-volatile')} collection of data supporting ${kw('management decision-making')} (Inmon).`], ['Star schema', `A ${kw('fact table')} of ${kw('measures')} linked to denormalised ${kw('dimension tables')}.`], ['ETL', `${kw('Extract')}, ${kw('Transform')}, ${kw('Load')}: integrating source data into the warehouse.`]],
      two: [['List the four characteristics of a data warehouse.', '<p><mark class="kw">Subject-oriented</mark>, <mark class="kw">integrated</mark>, <mark class="kw">time-variant</mark>, <mark class="kw">non-volatile</mark>.</p>'], ['Differentiate slice and dice.', '<p><mark class="kw">Slice</mark> fixes one dimension to one value (removes a dimension); <mark class="kw">dice</mark> selects a sub-cube using conditions on two or more dimensions.</p>'], ['What is a fact table?', '<p>The central table holding <mark class="kw">numeric measures</mark> at a defined <mark class="kw">grain</mark> with <mark class="kw">foreign keys</mark> to dimensions.</p>']],
      five: [['Draw and explain a star schema for a retail sales warehouse.', '<h4>Diagram cue</h4><pre>           Dim_Date\n              │\nDim_Product ─ Fact_Sales ─ Dim_Store\n              │\n          Dim_Customer</pre><ul><li><mark class="kw">Fact_Sales</mark>(date_key, product_key, store_key, customer_key, qty, revenue).</li><li>Dimensions hold descriptive attributes and <mark class="kw">hierarchies</mark>.</li><li><mark class="kw">Surrogate keys</mark> link facts to dimensions.</li><li>Denormalised dimensions → fewer joins → fast queries.</li><li>State the <mark class="kw">grain</mark>: one row per product per store per day.</li></ul>'], ['Explain the OLAP operations with an example cube.', '<ul><li><mark class="kw">Roll-up</mark>: quarter → year.</li><li><mark class="kw">Drill-down</mark>: category → product.</li><li><mark class="kw">Slice</mark>: region = West.</li><li><mark class="kw">Dice</mark>: {West, Central} × {Q1, Q2} × Electronics.</li><li><mark class="kw">Pivot</mark>: swap category and quarter axes.</li></ul>']],
      ten: [['Explain the architecture of a data warehouse, the ETL process and dimensional modelling, with OLAP operations on an example.', '<h4>Introduction</h4><p>Define a warehouse (Inmon’s four properties) and why it is separate from OLTP.</p><h4>Architecture</h4><p>Sources → staging/<mark class="kw">ETL</mark> → warehouse → <mark class="kw">data marts</mark> → OLAP/BI (Section C diagram).</p><h4>ETL</h4><p>Extract (full/incremental/CDC), transform (clean, conform, deduplicate, <mark class="kw">surrogate keys</mark>), load (facts and dimensions).</p><h4>Dimensional modelling</h4><p><mark class="kw">Star schema</mark>, fact grain, additive measures, conformed dimensions, snowflake alternative, SCD Type 2.</p><h4>OLAP</h4><p>Roll-up, drill-down, slice, dice, pivot with the retail cube (Section G).</p><h4>Evaluation</h4><p>Consistency and speed vs cost and latency; lakes/lakehouses for raw data.</p><h4>Conclusion</h4><p>The warehouse turns scattered operational data into trusted historical information for decisions.</p>']],
      compare: [['Distinguish OLTP and OLAP systems.', '<p>Use the OLTP vs OLAP table in Section H: purpose, operations, data, schema, users, size — one mark per contrasted point.</p>']],
      numerical: [['A fact table has a grain of one row per product per store per day. There are 2,000 products, 150 stores and 365 days, and on average 20% of product-store-day combinations have a sale. How many fact rows per year? At 40 bytes per row, how much storage?', '<div class="calc">combinations = 2,000 × 150 × 365 = 109,500,000\nrows = 20% × 109.5 M = <span class="hl">21,900,000</span>\nstorage = 21.9 M × 40 B = 876,000,000 B ≈ <span class="hl">876 MB</span> (≈ 0.82 GiB) per year</div>']],
      marks: '<ul class="mb-0"><li>Definition with Inmon’s properties: 2.</li><li>Architecture diagram: 2.</li><li>ETL steps: 2.</li><li>Star schema with fact/dimensions: 2.</li><li>OLAP operations with example: 2.</li></ul>',
      keywords: ['subject-oriented', 'integrated', 'time-variant', 'non-volatile', 'ETL', 'star schema', 'fact table', 'dimension table', 'surrogate key', 'OLAP', 'roll-up / drill-down', 'slice / dice / pivot']
    },
    K: [
      { t: 'mcq', q: 'Which is NOT one of Inmon’s data warehouse characteristics?', o: ['Subject-oriented', 'Integrated', 'Volatile', 'Time-variant'], a: 2, why: 'Warehouses are non-volatile: data is loaded and read, not constantly updated.', no: ['It is one.', 'It is one.', null, 'It is one.'] },
      { t: 'mcq', q: 'Changing a report from quarterly totals to yearly totals is:', o: ['Drill-down', 'Roll-up', 'Slice', 'Pivot'], a: 1, why: 'Roll-up climbs a hierarchy to a coarser level.', no: ['That goes to finer detail.', null, 'Slice filters one dimension.', 'Pivot rotates axes.'] },
      { t: 'tf', q: 'True or false: a slice keeps the same number of dimensions as the original cube.', a: false, why: 'False. A slice fixes one dimension to a single value, effectively removing it; a dice keeps the dimensions with restricted ranges.' },
      { t: 'fill', q: 'The central table in a star schema that stores numeric measures is the ____ table.', a: ['fact'], why: 'Facts are surrounded by dimension tables.' },
      { t: 'order', q: 'Order the ETL pipeline.', o: ['Extract changed rows from sources', 'Stage the raw data', 'Clean and conform values', 'Assign surrogate keys', 'Load dimensions, then facts'], why: 'Dimensions must exist before facts reference their surrogate keys.' },
      { t: 'match', q: 'Match each operation to its example.', o: [['Roll-up', 'Month → quarter totals'], ['Drill-down', 'Category → individual products'], ['Slice', 'Only region = South'], ['Dice', 'Two regions × two quarters × one category'], ['Pivot', 'Swap rows and columns']], why: 'These are the five classic OLAP operations.' },
      { t: 'scn', q: 'A customer moves from Kandy to Galle. Reports must still show last year’s sales under Kandy. What should the ETL do?', o: ['Overwrite the city (SCD Type 1)', 'Insert a new dimension row with a new surrogate key (SCD Type 2)', 'Delete old facts', 'Store city in the fact table only'], a: 1, why: 'SCD Type 2 keeps history: old facts point to the old row (Kandy), new facts to the new row (Galle).', no: ['Type 1 loses history.', null, 'Never delete history.', 'Breaks dimensional design.'] },
      { t: 'num', q: 'A fact table grain is product × store × day. 100 products, 10 stores, 30 days, every combination has a sale. How many rows?', a: 30000, tol: 0, why: '100 × 10 × 30 = 30,000.' },
      { t: 'scn', q: 'Analysts’ monthly reports slow the checkout system to a crawl. What is the architectural fix?', o: ['Add indexes to the POS DB', 'Move analytics to a data warehouse fed by ETL', 'Run reports at lunch time', 'Buy faster tills'], a: 1, why: 'Separating OLAP from OLTP is the warehouse’s core purpose.', no: ['Helps a little but still competes for resources.', null, 'Workaround, not a fix.', 'Unrelated.'] },
      { t: 'tf', q: 'True or false: in a snowflake schema, dimension tables are normalised into additional tables.', a: true, why: 'True. E.g. Dim_Product → Dim_Category. It saves space but adds joins.' }
    ],
    L: { scenario: 'The owner of a small supermarket chain says: “We already have a database for our tills. Why would I need a data warehouse?”', model: '<p>“Your till database is built to record sales quickly, one at a time. Asking it big questions — like revenue by product and month for the last three years — makes it slow, and your website and tills use different product codes, so numbers never match. A <b>data warehouse</b> is a separate database that copies data from all your systems every night (<b>ETL</b>), cleans it into one standard, and keeps <b>history</b>. It’s organised as a <b>star</b>: a big table of sales <b>facts</b> with side tables for product, shop and date, so you can <b>roll up</b> to yearly totals, <b>drill down</b> to one product, or <b>slice</b> to one region in seconds. For a small business a cloud warehouse with a ready-made dashboard tool is enough.”</p>', checklist: ['OLTP vs analytics workload separation', 'ETL integrates and cleans data', 'Historical (time-variant) data', 'Star schema: facts + dimensions', 'OLAP operations (roll-up/drill/slice)', 'Cost/scale-appropriate advice'] },
    M: {
      myths: [['A data warehouse is just a big backup of the operational database.', 'It is integrated, cleaned, historical and remodelled for analysis.', 'Structure and integration are the point.'], ['Slice and dice are the same.', 'Slice fixes one dimension; dice restricts several.', 'Exam favourite.'], ['Star schemas must be normalised.', 'Star dimensions are deliberately denormalised.', 'Snowflake is the normalised variant.'], ['Warehouses are real-time.', 'Classic warehouses are batch-loaded; real-time needs streaming/CDC.', 'Know the latency trade-off.'], ['Data lakes replaced warehouses.', 'They serve different needs; lakehouses combine both.', 'Most companies use both.']],
      sheet: { def: 'Subject-oriented, integrated, time-variant, non-volatile store for analysis, loaded via ETL into star schemas and analysed with OLAP.', flow: 'OLTP sources → Extract → Transform (clean, conform, surrogate keys) → Load → Fact + Dimensions (star) → OLAP: roll-up · drill-down · slice · dice · pivot → BI', points: ['Separate OLAP from OLTP.', 'Fact = measures at a grain; dimensions = descriptive context.', 'Star (denormalised) vs snowflake (normalised).', 'SCD Type 2 keeps history with surrogate keys.', 'OLAP ops map to GROUP BY / WHERE / PIVOT.'], keywords: ['ETL', 'star schema', 'fact table', 'dimension', 'OLAP'] }
    }
  });
})();
