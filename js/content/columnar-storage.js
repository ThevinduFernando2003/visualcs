/* VisualCS content — columnar storage: row vs column layout, I/O read by an analytic query, values per block, compression (run-length, dictionary, bit packing), zone maps (min/max skipping), vectorised execution, and when a row store still wins (sections A–M). Simulation: js/viz/columnar-storage.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('columnar-storage', {
    tagline: 'An analytic query usually reads <b>a few columns of many rows</b>. A row store must read every column anyway. A column store keeps each column together, so it reads only what the query needs, compresses similar values very well, and skips whole segments using their min and max.',
    A: {
      what: '<p>A <b>row store</b> lays a table out record by record: all fields of row 1, then all fields of row 2. That suits transactions (OLTP), which insert, update or fetch whole records. A <b>column store</b> lays it out column by column: every value of column a, then every value of column b. That suits analytics (OLAP), whose queries such as <code>SELECT AVG(d) FROM t WHERE …</code> touch a few columns of millions of rows. Take a 10 GB table whose four columns occupy 4, 2, 3 and 1 GB. A query on column d reads all 10 GB from a row store but only 1 GB from a column store. Storage is read in <b>blocks</b>: an 8 KB block holds 128 rows of 64 bytes, but 2048 four-byte values of one column, so a scan of one column touches 16 times fewer blocks.</p><p>Values in one column share a type and are often repetitive, so they compress well. <b>Run-length encoding</b> (RLE) stores (value, run length) pairs: 1 1 1 1 0 0 0 becomes (1, 4)(0, 3), which is ideal for sorted or low-cardinality columns. <b>Dictionary encoding</b> replaces each string with a small integer code into a sorted dictionary of the distinct values. <b>Bit packing</b> stores those codes in just enough bits: four distinct cities need only 2 bits each. Each column is cut into <b>segments</b> (row groups) and the store keeps each segment’s <b>min and max</b> (a zone map). A predicate such as 100 ≤ x ≤ 150 skips every segment whose range cannot overlap. Engines then process a column in <b>vectorised</b> batches of hundreds of values, which keeps CPU caches and SIMD units busy. The costs are on the write side: inserting one record touches every column file, so column stores buffer writes and load in bulk, and rebuilding a whole row means a <b>tuple reconstruction</b> join across columns. Parquet and ORC files, and engines such as ClickHouse, Vertica, Redshift and BigQuery, are columnar.</p>',
      why: 'Most big data analytics is aggregate queries over wide tables. Column layout plus compression often cuts I/O by ten to a hundred times, which is why Parquet is the default file format of data lakes.',
      problem: 'Answer analytic queries over huge tables while reading as few bytes as possible.',
      where: 'Data warehouses (Redshift, BigQuery, Snowflake, ClickHouse), data-lake files (Parquet, ORC), Spark and Presto scans, time-series stores.',
      happens: 'Split the table into column chunks per segment → encode (dictionary, RLE, bit packing) → store min/max per segment → at query time read only needed columns, skip segments by zone map, process vectors.',
      model: '<b>A school register:</b> written one pupil per row, finding the average mark means reading every pupil’s whole line. Written as one list per subject (all the maths marks together), the teacher reads only the maths list, which is short and full of repeated numbers, and can skip any page whose margin note says “all marks below 40”.',
      outcomes: ['Contrast row and column layouts.', 'Compute I/O and block counts.', 'Apply RLE, dictionary and bit packing.', 'Use zone maps to skip segments.', 'Explain vectorised execution.', 'Know when a row store wins.']
    },
    B: {
      title: 'The query that read ten times less',
      story: 'An analyst at a retailer ran “average basket value per city last month” against a 10 GB sales table in a row-oriented database. It read the whole table, every column of every row, and took minutes. The same data written as Parquet had columns of 4, 2, 3 and 1 GB. The query needed only city (a) and amount (d), 5 GB raw. After dictionary and run-length encoding they compressed about five times, so Spark read about 1 GB. The table was sorted by date, so the zone maps let Spark skip every segment from other months. The query finished in seconds. When the same team needed to update single orders all day, they kept a row-oriented database for that and loaded Parquet each night.',
      life: [['📒', 'Register by subject', 'Column layout.'], ['📦', 'Shelves sorted by product', 'Similar values together.'], ['🏷️', 'Page margin notes', 'Zone maps.'], ['🔢', 'Codes for city names', 'Dictionary encoding.'], ['🧾', 'Write 5 × “1”', 'Run-length encoding.']],
      tech: [['Parquet / ORC', 'Columnar files', ''], ['ClickHouse, Redshift', 'Columnar engines', ''], ['Apache Arrow', 'In-memory columns', ''], ['Spark', 'Predicate pushdown', '']],
      map: [['Subject list', 'Column chunk', ''], ['Page', 'Segment / row group', ''], ['Margin note', 'Min/max statistics', ''], ['Pupil line', 'Row (tuple)', ''], ['Reading one subject', 'Projection', '']],
      reality: 'Real Parquet files group rows into row groups of around 128 MB, each holding one column chunk per column, with statistics in the file footer.'
    },
    C: {
      intro: 'Count bytes, blocks and bits.',
      math: `<div class="formula">bytes read: row store = Σ all columns &nbsp;·&nbsp; column store = Σ needed columns / compression ratio</div>
        <div class="formula">values per block = ⌊block size / value size⌋ &nbsp;·&nbsp; bits per code = ⌈log₂(distinct values)⌉</div>
        <div class="formula">skip segment if max &lt; lo or min &gt; hi</div>`,
      diagram: {
        w: 1100, h: 210, title: 'Reading a column store', desc: 'Only needed columns, decoded in vectors, with segments skipped.',
        nodes: [['q', 10, 75, 160, 60, 'Query', 'AVG(d) WHERE x', 'blue'], ['p', 210, 75, 180, 60, 'Projection', 'read columns d, x', 'purple'], ['z', 430, 75, 200, 60, 'Zone maps', 'skip by min/max', 'amber'], ['d', 670, 75, 190, 60, 'Decode', 'dictionary, RLE', 'green'], ['v', 900, 75, 190, 60, 'Vectorised', 'batch of values', 'red']],
        edges: [['q', 'p', ''], ['p', 'z', ''], ['z', 'd', ''], ['d', 'v', '']]
      },
      legend: [['purple', 'Read less'], ['amber', 'Skip'], ['green', 'Compressed']]
    },
    D: {
      intro: 'Watch the same table laid out by row and by column, count the bytes and blocks a query reads, encode a status column with RLE and a city column with a dictionary, then skip segments with zone maps. The sliders set the predicate range and the compression ratio.',
      whatif: 'If the column were sorted, how many segments would a narrow range read?',
      reality: 'Sorting by a commonly filtered column (clustering) makes zone maps far more selective.'
    },
    E: [
      ['Row vs column', 'Two layouts.', 'Same table.', 'a b c d', 'Rows', 'Layout', 'I/O.'],
      ['I/O and blocks', 'Read only needed columns.', 'Less data.', '10 GB → 1 GB', 'Columns', 'Bytes', 'Compress.'],
      ['Run-length', 'Value and run.', 'Repetitive columns.', '(1,4)(0,3)', 'Values', 'Pairs', 'Dictionary.'],
      ['Dictionary & bits', 'Codes for strings.', 'Small integers.', '2 bits per city', 'Strings', 'Codes', 'Skip.'],
      ['Zone maps', 'Min/max per segment.', 'Skip segments.', '100 ≤ x ≤ 150', 'Segments', 'Read list', 'Vectors.'],
      ['Vectorised & trade-offs', 'Batches; writes cost.', 'Best fit.', 'OLAP vs OLTP', 'Workload', 'Choice', 'Done.']
    ],
    F: [
      { term: 'Column store', alias: ['column store', 'columnar', 'column-oriented', 'columnar storage', 'parquet', 'orc'], def: 'Storage that keeps each column’s values together rather than each row’s.', purpose: 'Read only needed columns.', how: 'One file or chunk per column per segment.', example: 'Parquet.', related: 'Row store', deep: '<p>Also called a DSM (decomposition storage model) layout; row stores are NSM.</p>' },
      { term: 'Row store', alias: ['row store', 'row-oriented', 'nsm', 'oltp'], def: 'Storage that keeps whole records together.', purpose: 'Fast single-record reads and writes.', how: 'Slotted pages of tuples.', example: 'PostgreSQL heap tables.', related: 'Column store', deep: '<p>Wins for OLTP: one I/O fetches a whole order.</p>' },
      { term: 'Run-length encoding', alias: ['rle', 'run-length encoding', 'run length'], def: 'Stores runs of equal values as (value, count).', purpose: 'Compress sorted or low-cardinality columns.', how: 'Scan; extend the run or start a new one.', example: '1111000 → (1,4)(0,3).', related: 'Dictionary encoding', deep: '<p>Aggregates can run on runs directly: sum = value × count.</p>' },
      { term: 'Dictionary encoding', alias: ['dictionary encoding', 'dictionary', 'bit packing', 'bit-packing'], def: 'Replaces each value by an integer code into a table of distinct values; codes are bit-packed.', purpose: 'Shrink strings.', how: 'Build sorted dictionary; code = index; ⌈log₂ k⌉ bits.', example: '4 cities → 2 bits.', related: 'RLE', deep: '<p>Sorted dictionaries keep order, so range predicates can be evaluated on codes.</p>' },
      { term: 'Zone map', alias: ['zone map', 'min max', 'min/max index', 'data skipping', 'predicate pushdown', 'row group statistics'], def: 'Per-segment min and max values used to skip segments that cannot match.', purpose: 'Avoid reading irrelevant data.', how: 'Skip if max < lo or min > hi.', example: 'Skip segments [3,48] for x ≥ 100.', related: 'Sorting', deep: '<p>Works best when data is sorted or clustered by the filtered column.</p>' },
      { term: 'Vectorised execution', alias: ['vectorised', 'vectorized', 'simd', 'batch processing'], def: 'Processing a column in batches of many values per operator call.', purpose: 'Use CPU caches and SIMD.', how: 'Tight loops over arrays.', example: 'Filter 1024 values at once.', related: 'Column store', deep: '<p>Avoids the per-tuple overhead of the classic iterator model.</p>' },
      { term: 'Tuple reconstruction', alias: ['tuple reconstruction', 'late materialisation', 'late materialization'], def: 'Reassembling whole rows from separate columns.', purpose: 'Return full records.', how: 'Join columns by position.', example: 'SELECT * on a column store.', related: 'Row store', deep: '<p>Late materialisation delays it until after filtering.</p>' }
    ],
    G: function () {
      const B = VCS.bda, io = B.ioRead(B.COLS, ['d']), io2 = B.ioRead(B.COLS, ['a', 'd'], 5), pb = B.perBlock(8192, 64, 4), rl = B.rle(B.STATUS), de = B.dictEncode(B.CITY), zs = B.zoneSkip(B.SEGS, 100, 150);
      return {
        intro: 'A 10 GB table with columns a (4 GB), b (2), c (3), d (1); 8 KB blocks, 64-byte rows, 4-byte values.',
        steps: [
          ['Query on d', `<div class="calc">row store ${io.row} GB · column store ${io.col} GB</div>`],
          ['Query on a and d, compressed 5×', `<div class="calc">(4 + 1) / 5 = ${io2.col} GB</div>`],
          ['Values per block', `<div class="calc">8192 / 64 = ${pb.row} rows · 8192 / 4 = ${pb.col} values</div>`],
          ['RLE on 16 status values', `<div class="calc">${rl.map(([v, c]) => `(${v},${c})`).join('')}: ${rl.length} pairs</div>`],
          ['Dictionary on 12 cities', `<div class="calc">${de.dict.join(', ')} → codes ${de.codes.join(' ')}, ${de.width} bits; ${de.raw} → ${de.enc} bytes (${de.ratio}×)</div>`],
          ['Zone maps for 100 ≤ x ≤ 150', `<div class="calc">${B.SEGS.map((s, k) => `[${s}] ${zs[k] ? 'skip' : 'read'}`).join(' · ')}</div>`]
        ],
        result: `<p>The column store reads ${io.col} GB instead of ${io.row}; zone maps skip ${zs.filter(x => x).length} of ${zs.length} segments.</p>`,
        interpret: 'Read less, then read it compressed, then skip what cannot match.',
        tryit: ['Bits per code for 100 distinct values?', '<div class="calc">⌈log₂ 100⌉ = <span class="hl">7</span></div>'],
        verify: { row: io.row, col: io.col, col2: io2.col, pb: [pb.row, pb.col], rle: rl, dict: [de.width, de.raw, de.enc, de.ratio], skip: zs }
      };
    },
    H: {
      tables: [
        { title: 'Row vs column store', head: ['Aspect', 'Row store', 'Column store'], rows: [['Best for', 'OLTP: single records', 'OLAP: aggregates'], ['Read a few columns', 'Reads all columns', 'Reads only those'], ['Compression', 'Modest (mixed types)', 'High (similar values)'], ['Insert one row', 'One write', 'One write per column'], ['SELECT *', 'Cheap', 'Tuple reconstruction']] },
        { title: 'Encodings', head: ['Encoding', 'Best when', 'Example'], rows: [['Run-length', 'Sorted or few distinct values', '(1,4)(0,3)'], ['Dictionary', 'Repeated strings', 'Kandy → 3'], ['Bit packing', 'Small integers', '2-bit codes'], ['Delta', 'Increasing values (time)', '1000, +3, +2']] }
      ],
      choose: { options: ['Row store', 'Column store', 'Either'], questions: [['Checkout updating single orders all day', [3, 0, 0], [1, 0, 0], 'OLTP.'], ['Monthly revenue by region over 3 billion rows', [0, 3, 0], [0, 1, 0], 'OLAP.'], ['A 200-row lookup table', [1, 1, 2], [0, 0, 1], 'Too small to matter.']] }
    },
    I: {
      adv: [['Reads only needed columns', 'I/O cut.'], ['High compression', 'Similar values.'], ['Data skipping', 'Zone maps.'], ['Vectorised CPU use', 'Fast scans.']],
      dis: [['Slow single-row writes', 'Touch every column.'], ['SELECT * is costly', 'Reconstruction.'], ['Updates in place hard', 'Use delta stores.']],
      lim: [['Skipping needs clustering', 'Random order defeats zone maps.'], ['Wide row lookups', 'Row store better.'], ['Small tables', 'No gain.']],
      apps: [['Data warehouses', ''], ['Data-lake files', ''], ['Time series', ''], ['Log analytics', '']]
    },
    J: {
      defs: [['Column store', `Stores each ${kw('column')} contiguously.`], ['RLE', `Encodes runs as ${kw('(value, count)')}.`], ['Zone map', `Per-segment ${kw('min/max')} to skip segments.`]],
      two: [['Why do column stores compress well?', `<p>Values in a column share ${kw('type and distribution')} and repeat.</p>`], ['When does a row store win?', '<p>OLTP: reading or writing whole records.</p>'], ['What is vectorised execution?', '<p>Operators process batches of column values at once.</p>']],
      five: [['Compute I/O for a query on one column of a 10 GB table (4, 2, 3, 1 GB).', '<p>Row 10 GB; column 1 GB.</p>'], ['Encode 1111000111111000 with RLE and explain when RLE helps.', '<p>(1,4)(0,3)(1,6)(0,3); sorted, low-cardinality.</p>']],
      ten: [['Explain columnar storage, its encodings and zone maps, with calculations, and compare with row stores.', '<p>Full answer.</p>']],
      numerical: [['Values of 4 bytes per 8 KB block?', '<div class="calc"><span class="hl">2048</span></div>'], ['Bits per code for 4 cities?', '<div class="calc"><span class="hl">2</span></div>'], ['Columns a, d (5 GB) compressed 5×?', '<div class="calc"><span class="hl">1 GB</span></div>']],
      marks: '<ul class="mb-0"><li>Layouts and I/O: 3.</li><li>Encodings: 4.</li><li>Zone maps and trade-offs: 3.</li></ul>',
      keywords: ['row store', 'column store', 'OLTP', 'OLAP', 'projection', 'block', 'run-length encoding', 'dictionary encoding', 'bit packing', 'delta encoding', 'segment', 'row group', 'zone map', 'min/max', 'predicate pushdown', 'vectorised execution', 'tuple reconstruction', 'Parquet', 'ORC']
    },
    K: [
      { t: 'num', q: 'Table columns of 4, 2, 3 and 1 GB. GB read by a column store for a query on the 1 GB column only?', a: 1, tol: 0, why: 'Only that column.' },
      { t: 'num', q: 'Four-byte values in an 8192-byte block?', a: 2048, tol: 0, why: '8192/4.' },
      { t: 'num', q: 'Bits per dictionary code for 4 distinct cities?', a: 2, tol: 0, why: '⌈log₂ 4⌉.' },
      { t: 'mcq', q: 'RLE of 1 1 1 0 0 is…', o: ['(1,3)(0,2)', '(3,1)(2,0)', '1 3 0 2 0', '(1,2)(0,3)'], a: 0, why: '(value, run).', no: [null, 'Swapped.', 'Not pairs.', 'Wrong counts.'] },
      { t: 'tf', q: 'True or false: a segment with min 3 and max 48 can be skipped for the predicate 100 ≤ x ≤ 150.', a: true, why: 'max < lo.' },
      { t: 'tf', q: 'True or false: column stores are best for inserting single records one at a time.', a: false, why: 'Each insert touches every column.' },
      { t: 'fill', q: 'Per-segment min and max statistics used to skip data are called zone ____.', a: ['maps', 'map'], why: 'Zone maps.' },
      { t: 'match', q: 'Match the encoding to the column.', o: [['Run-length', 'Sorted status flags'], ['Dictionary', 'Repeated city names'], ['Delta', 'Increasing timestamps'], ['Bit packing', 'Small integer codes']], why: 'Fit.' },
      { t: 'scn', q: 'A Parquet table is randomly ordered and zone maps skip nothing for date filters. Fix?', o: ['Sort or cluster by date when writing', 'Use bigger blocks', 'Turn off compression', 'Add more columns'], a: 0, why: 'Narrow min/max ranges.', no: [null, 'No effect on overlap.', 'Worse.', 'No.'] },
      { t: 'order', q: 'Order the steps a columnar scan takes.', o: ['Read only needed columns', 'Skip segments by zone map', 'Decode dictionary/RLE', 'Process values in vectors'], why: 'Project → skip → decode → compute.' }
    ],
    L: { scenario: 'Explain why analytic queries run faster on column stores.', model: '<p>“A <b>row store</b> keeps whole records together, so a query reading one column of a 10 GB table with columns of 4, 2, 3 and 1 GB still reads 10 GB. A <b>column store</b> keeps each column together and reads only 1 GB. Blocks hold far more values of one column (2048 four-byte values per 8 KB block against 128 rows of 64 bytes). Columns compress well: <b>run-length encoding</b> turns 1111000 into (1,4)(0,3), and <b>dictionary encoding</b> with bit packing stores four city names in 2 bits each. Each segment keeps its <b>min and max</b>, so a filter 100 ≤ x ≤ 150 skips segments such as [3, 48]. <b>Vectorised</b> execution then processes batches of values. The trade-off is writes and SELECT *: inserts touch every column, and rows must be reconstructed, so OLTP stays on row stores.”</p>', checklist: ['Two layouts', 'I/O figures', 'Block count', 'RLE', 'Dictionary + bits', 'Zone maps', 'Vectorised', 'Trade-offs'] },
    M: {
      myths: [['Column stores are always faster.', 'Not for OLTP or SELECT *.', ''], ['Compression slows queries.', 'Less I/O usually wins; some ops run on encoded data.', ''], ['Zone maps work on any order.', 'They need clustering.', ''], ['Parquet is a database.', 'It is a file format.', ''], ['Dictionary codes lose information.', 'Lossless.', '']],
      sheet: { def: 'Store columns together.', flow: 'project → skip → decode → vectorise', points: ['Read needed columns only.', 'More values per block.', 'RLE: (value, run).', 'Dictionary: ⌈log₂ k⌉ bits.', 'Zone maps skip segments.', 'Writes are costly.'], keywords: ['column', 'RLE', 'dictionary', 'zone map'], formula: 'skip if max < lo or min > hi' }
    }
  });
})();
