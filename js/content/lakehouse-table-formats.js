/* VisualCS content — data lakes and lakehouses: open table formats (Delta Lake, Apache Iceberg, Hudi), the transaction log of add/remove actions, snapshots and time travel, ACID via optimistic concurrency, partition pruning and min/max data skipping, small files and compaction, vacuum (sections A–M). Simulation: js/viz/lakehouse-table-formats.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('lakehouse-table-formats', {
    tagline: 'A folder of Parquet files becomes a <b>database table</b> once a <b>transaction log</b> records which files are in it. Five commits create, append, update, delete and compact an orders table. Replaying the log gives every version: 1 250 rows at v0, 2 000 at v1, 1 980 at v4. <b>Time travel</b> is just replaying fewer commits. Statistics in the log let a query for 03-02 orders over 500 read <b>1 file (30 MB) instead of 4 (198 MB)</b>. Compacting 1 440 one-megabyte streaming files into 12 cuts a full scan from <b>36 s to 7.4 s</b>.',
    A: {
      what: '<p>A <b>data lake</b> stores raw files (Parquet, JSON, CSV) cheaply in object storage. It scales, but plain files give no transactions, no safe concurrent writes and no updates.</p><p>A <b>data warehouse</b> offers SQL, ACID and fast queries but stores data in its own format.</p><p>A <b>lakehouse</b> adds a <b>table format</b> on top of open files: <b>Delta Lake</b>, <b>Apache Iceberg</b> or <b>Apache Hudi</b>. The key idea is a <b>transaction log</b> (or metadata tree): an ordered list of commits, each recording files <b>added</b> and <b>removed</b>. The table at version v is the set of files after replaying commits 0..v.</p><p>Files are <b>immutable</b>: an UPDATE or DELETE writes new files and logs the old ones as removed (<b>copy-on-write</b>), or writes small delete files (<b>merge-on-read</b>). Old files stay until <b>VACUUM</b>, which gives <b>time travel</b>.</p><p>Writers use <b>optimistic concurrency</b>: read version v, write files, then atomically create log entry v+1. If another writer committed first and removed a file you depended on, you retry. The log also stores <b>per-file statistics</b> (min/max, null counts) for <b>data skipping</b>, beyond <b>partition pruning</b>. Streaming creates many <b>small files</b>; <b>OPTIMIZE / compaction</b> rewrites them into large ones.</p>',
      why: 'Lakehouses let one copy of data in cheap storage serve BI, SQL, streaming and machine learning with warehouse-like reliability, instead of copying data between a lake and a warehouse.',
      problem: 'Give files in object storage ACID transactions, versioning and fast queries.',
      where: 'Databricks and Delta Lake, Apache Iceberg in Snowflake, Trino, Spark and Flink, Hudi for upsert-heavy pipelines, cloud lakehouse services.',
      happens: 'Write immutable Parquet files → append a commit (add/remove + stats) to the log atomically → readers replay the log to a snapshot → prune partitions and skip files by stats → compact small files → vacuum unreferenced files after the retention period.',
      model: '<b>A library catalogue:</b> the shelves (object storage) hold books (files) that are never edited. The catalogue ledger (log) records “added book 8, withdrew books 1 and 6” in numbered entries. To see the library as it was last Tuesday, read the ledger up to that entry. Catalogue cards list each book’s first and last topic so you skip shelves that cannot contain what you want.',
      outcomes: ['Contrast data lakes, warehouses and lakehouses.', 'Replay a transaction log to a snapshot and time travel.', 'Explain copy-on-write updates and deletes.', 'Use partition pruning and min/max statistics to skip files.', 'Explain optimistic concurrency and conflicts.', 'Justify compaction and vacuum.']
    },
    B: {
      title: 'The half-written table',
      story: 'A team’s nightly job overwrote a folder of Parquet files in a data lake. One night it failed halfway, and the morning dashboards read a mix of old and new files: revenue doubled for some regions and vanished for others. They moved the table to an open table format. Now a failed job simply never commits its log entry, so readers keep seeing the previous version. When an analyst asked “what did this table say last Friday?”, the answer was a one-line query with VERSION AS OF.',
      life: [['📚', 'Library ledger of additions and withdrawals', 'Transaction log.'], ['🕰️', 'Old editions kept on a back shelf', 'Time travel.'], ['🗂️', 'Catalogue cards with topic ranges', 'Min/max stats.'], ['📦', 'Repacking many small boxes', 'Compaction.'], ['🗑️', 'Clearing the back shelf after a month', 'Vacuum.']],
      tech: [['Delta Lake', '_delta_log JSON commits + Parquet checkpoints', ''], ['Apache Iceberg', 'Metadata → manifest lists → manifests', ''], ['Apache Hudi', 'Copy-on-write and merge-on-read tables', ''], ['Trino / Spark / Flink', 'Engines reading the same tables', '']],
      map: [['Ledger entry', 'Commit (version)', ''], ['Withdrawn book', 'Removed file', ''], ['Topic range on card', 'Column statistics', ''], ['Back shelf', 'Unreferenced files kept for time travel', '']],
      reality: 'The atomic step is tiny: creating one log file or swapping one metadata pointer. Everything else is ordinary file writing.'
    },
    C: {
      intro: 'Snapshot = replay of add/remove actions.',
      math: `<div class="formula">snapshot(v) = files added in commits 0..v − files removed in commits 0..v</div>
        <div class="formula">read file f for “part = p AND x > c” only if f.part = p and f.max > c (data skipping)</div>
        <div class="formula">query time ≈ files × open cost + bytes / throughput · commit v+1 succeeds only if no concurrent commit removed a file you read</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Lakehouse layers', desc: 'Engines read a log that points to immutable files in object storage.',
        nodes: [['eng', 10, 80, 180, 60, 'Engines', 'Spark, Trino, Flink', 'slate'], ['log', 250, 10, 220, 60, 'Transaction log', 'commits v0, v1, …', 'blue'], ['st', 250, 150, 220, 60, 'Statistics', 'min/max per file', 'amber'], ['snap', 530, 80, 200, 60, 'Snapshot', 'live file list', 'green'], ['obj', 800, 80, 280, 60, 'Object storage', 'immutable Parquet files', 'purple']],
        edges: [['eng', 'log', 'read / commit'], ['log', 'st', ''], ['log', 'snap', 'replay'], ['st', 'snap', 'skip'], ['snap', 'obj', 'read files']]
      },
      legend: [['blue', 'Metadata'], ['amber', 'Statistics'], ['green', 'Snapshot'], ['purple', 'Data']]
    },
    D: {
      intro: 'Step through five commits to an orders table: create, append, update, delete and optimise. Watch files being added and removed, and see the snapshot and row count at each version. Time travel back to any version. Then run a filtered query and see partition pruning and min/max statistics skip files. Race two writers with optimistic concurrency: one pair commits cleanly, the other conflicts. Finally, compact streaming small files. The sliders choose the time-travel version and the query’s amount threshold.',
      whatif: 'Raise the threshold to 1 000: how many files are read? Lower it to 0?',
      reality: 'Delta writes a Parquet checkpoint every few commits so readers do not replay thousands of JSON entries.'
    },
    E: [
      ['Commit', 'Write files, log add/remove.', 'Atomic change.', 'v1 adds f4, f5', 'New files', 'Log entry', 'Snapshot.'],
      ['Snapshot', 'Replay log to v.', 'Consistent view.', 'v4: f4, f5, f7, f8 = 1 980 rows', 'Log', 'File list', 'Time travel.'],
      ['Update/delete', 'Rewrite file, remove old.', 'Immutable files.', 'v3: f3 → f7 (−20 rows)', 'Predicate', 'New file', 'Concurrency.'],
      ['Skip', 'Partition + min/max.', 'Read less.', '1 of 4 files, 30 of 198 MB', 'Stats', 'Files to read', 'Query.'],
      ['Concurrency', 'Optimistic commit.', 'Safe writers.', 'f5 vs f7: OK · f5 vs f5: retry', 'Read set', 'v+1 or retry', 'Maintain.'],
      ['Compact & vacuum', 'Fewer, bigger files.', 'Speed, cost.', '1 440 → 12 files: 36 s → 7.4 s', 'Small files', 'Big files', 'Serve.']
    ],
    F: [
      { term: 'Lakehouse', alias: ['lakehouse', 'data lake', 'data lakehouse', 'open table format', 'table format'], def: 'Warehouse features on open files in a lake.', purpose: 'One copy for BI and ML.', how: 'Table format over Parquet.', example: 'Delta, Iceberg.', related: 'Transaction log', deep: '<p>Lakes alone lack ACID; warehouses lock data into their own storage.</p>' },
      { term: 'Transaction log', alias: ['transaction log', 'delta log', '_delta_log', 'metadata', 'manifest', 'commit'], def: 'Ordered commits of file add/remove actions.', purpose: 'Atomicity, versions.', how: 'Atomic create of entry v+1.', example: 'Five commits.', related: 'Snapshot', deep: '<p>Iceberg uses a metadata file pointing to manifest lists; the atomic step swaps the pointer.</p>' },
      { term: 'Time travel', alias: ['time travel', 'version as of', 'snapshot', 'rollback'], def: 'Query an older version.', purpose: 'Audit, reproduce, undo.', how: 'Replay fewer commits.', example: 'v1: 2 000 rows.', related: 'Vacuum', deep: '<p>Only possible while old files have not been vacuumed.</p>' },
      { term: 'Copy-on-write', alias: ['copy-on-write', 'merge-on-read', 'update', 'delete', 'deletion vectors'], def: 'Update by rewriting affected files.', purpose: 'Immutable storage.', how: 'Remove old, add new.', example: 'f3 → f7.', related: 'Transaction log', deep: '<p>Merge-on-read writes small delete files and merges at read time: cheaper writes, slower reads.</p>' },
      { term: 'Data skipping', alias: ['data skipping', 'partition pruning', 'min/max statistics', 'z-order', 'zone map'], def: 'Avoid reading files that cannot match.', purpose: 'Speed and cost.', how: 'Partition values and column stats.', example: '1 of 4 files.', related: 'Compaction', deep: '<p>Clustering (Z-order, liquid clustering) makes min/max ranges narrower.</p>' },
      { term: 'Optimistic concurrency', alias: ['optimistic concurrency', 'occ', 'conflict', 'serializable', 'acid'], def: 'Commit if no conflicting commit happened.', purpose: 'Many writers, no locks.', how: 'Check removed files, else retry.', example: 'Both remove f5 → retry.', related: 'Transaction log', deep: '<p>Writers touching different partitions rarely conflict.</p>' },
      { term: 'Compaction', alias: ['compaction', 'optimize', 'small files', 'vacuum', 'bin-packing'], def: 'Rewrite many small files into few large ones.', purpose: 'Fewer file opens.', how: 'OPTIMIZE; then VACUUM old files.', example: '36 s → 7.4 s.', related: 'Data skipping', deep: '<p>Target files of roughly 128 MB to 1 GB.</p>' }
    ],
    G: function () {
      const L = VCS.lake, snaps = [0, 1, 2, 3, 4].map(v => L.snapshot(L.LOG, v)), q = L.scan(snaps[4], '03-02', 500), c = L.compact(1440, 1, 128), ok = L.commitPair(L.LOG, 4, { rem: ['f5'] }, { read: ['f7'], rem: ['f7'] }), bad = L.commitPair(L.LOG, 4, { rem: ['f5'] }, { read: ['f5'], rem: ['f5'] });
      return {
        intro: 'An orders table partitioned by day; five commits. Rows per file in brackets.',
        steps: [
          ['Replay the log', `<div class="calc">${snaps.map((s, v) => `v${v} (${L.LOG[v].op}): ${s.map(f => f.id).join(', ')} = ${L.rows(s)} rows`).join('<br>')}</div>`],
          ['Time travel', `<div class="calc">SELECT COUNT(*) … VERSION AS OF 1 → <span class="hl">${L.rows(snaps[1])}</span> (f2 and f3 still referenced)</div>`],
          ['Data skipping', `<div class="calc">WHERE day = '03-02' AND amount > 500: partitions ${q.total} → ${q.afterPart} files; min/max: f7 max 300 ≤ 500 skipped → read ${q.scanned.map(f => f.id).join(', ')} = <span class="hl">${q.mb} MB of ${q.allMb}</span></div>`],
          ['Concurrent writers at v4', `<div class="calc">A removes f5, B removes f7 → no overlap → v5 (A), v6 (B)<br>A removes f5, B also rewrites f5 → conflict on ${bad.clash.join(', ')} → B <span class="hl">retries</span></div>`],
          ['Small files', `<div class="calc">1 440 × 1 MB: 1 440 × 20 ms + 1 440 MB / 200 MB/s = ${c.before.t.toFixed(1)} s · after compaction to ${c.after.files} files: <span class="hl">${c.after.t.toFixed(2)} s</span></div>`],
          ['Vacuum (keep last 2 versions)', `<div class="calc">delete unreferenced ${L.vacuum(L.LOG, 2).join(', ')}; time travel to v0–v2 no longer possible</div>`]
        ],
        result: `<p>The table holds ${L.rows(snaps[4])} rows in 4 live files; 4 more old files remain for time travel until vacuumed.</p>`,
        interpret: 'Every operation, even DELETE, only adds files and a log entry; the log is the source of truth.',
        tryit: ['Commits: v0 add a, b; v1 add c, remove a; v2 add d, remove b. Snapshot at v2?', '<div class="calc"><span class="hl">c, d</span></div>'],
        verify: { rows: snaps.map(L.rows), live4: snaps[4].map(f => f.id), q: [q.afterPart, q.scanned.length, q.mb, q.allMb], comp: [c.before.t, c.after.files, +c.after.t.toFixed(2)], ok: ok.conflict, bad: bad.conflict, vac: L.vacuum(L.LOG, 2) }
      };
    },
    H: {
      tables: [
        { title: 'Lake vs warehouse vs lakehouse', head: ['Aspect', 'Data lake', 'Warehouse', 'Lakehouse'], rows: [['Storage', 'Open files', 'Proprietary', 'Open files'], ['ACID', 'No', 'Yes', 'Yes (log)'], ['Updates/deletes', 'Rewrite folders', 'SQL', 'SQL (copy-on-write)'], ['ML access', 'Direct', 'Export', 'Direct'], ['Cost', 'Low', 'Higher', 'Low']] },
        { title: 'Table format features', head: ['Feature', 'Delta Lake', 'Iceberg', 'Hudi'], rows: [['Metadata', 'JSON log + checkpoints', 'Metadata → manifests', 'Timeline'], ['Partition evolution', 'Limited', 'Hidden partitioning', 'Yes'], ['Upsert focus', 'MERGE', 'MERGE', 'Built for upserts']] },
        { title: 'Example query', head: ['Step', 'Files', 'MB'], rows: [['All', '4', '198'], ['Partition 03-02', '2', '78'], ['min/max amount > 500', '1', '30']] }
      ],
      choose: { options: ['Plain data lake', 'Warehouse', 'Lakehouse table format', 'Streaming only'], questions: [['Raw logs kept cheaply, rarely queried', [3, 0, 1, 0], [1, 0, 0, 0], 'Cheap files.'], ['GDPR deletes and audits on files ML also reads', [0, 1, 3, 0], [0, 0, 1, 0], 'ACID on open files.'], ['Small team, BI only, managed SQL', [0, 3, 1, 0], [0, 1, 0, 0], 'Simplicity.'], ['Reproduce last month’s training data exactly', [0, 1, 3, 0], [0, 0, 1, 0], 'Time travel.']] }
    },
    I: {
      adv: [['ACID on cheap storage', 'Atomic commits.'], ['Time travel', 'Audit, reproduce.'], ['Open formats', 'Many engines.'], ['Data skipping', 'Read less.']],
      dis: [['Maintenance', 'Compaction, vacuum.'], ['Write amplification', 'Rewrite files on update.'], ['Metadata growth', 'Long logs need checkpoints.']],
      lim: [['High-rate single-row updates', 'Not OLTP.'], ['Conflicts on hot partitions', 'Retries.'], ['Format interoperability', 'Still maturing.']],
      apps: [['Analytics platforms', ''], ['ML feature stores', ''], ['CDC replication', ''], ['Regulatory audit', '']]
    },
    J: {
      defs: [['Lakehouse', `${kw('Table format')} giving warehouse features to open lake files.`], ['Transaction log', `Ordered ${kw('add/remove')} commits defining each version.`], ['Data skipping', `Skipping files using ${kw('min/max statistics')}.`]],
      two: [['How does a table format make writes atomic?', '<p>Single atomic log entry.</p>'], ['How is time travel implemented?', '<p>Replay log to an older version.</p>'], ['Why compact small files?', '<p>Per-file overhead dominates.</p>']],
      five: [['Replay a transaction log.', '<p>Adds minus removes.</p>'], ['Explain optimistic concurrency.', '<p>Read set, conflict, retry.</p>']],
      ten: [['Explain lakehouse table formats: transaction log, updates, time travel, concurrency, data skipping and compaction, with an example.', '<p>Full answer.</p>']],
      numerical: [['v0 add a,b; v1 add c remove a: rows if a=10, b=20, c=15?', '<div class="calc"><span class="hl">35</span></div>'], ['500 files × 20 ms open + 1 000 MB at 200 MB/s?', '<div class="calc"><span class="hl">15 s</span></div>'], ['Filter x > 100; file max 80: read?', '<div class="calc"><span class="hl">No</span></div>']],
      marks: '<ul class="mb-0"><li>Log and snapshots: 4.</li><li>Skipping: 3.</li><li>Concurrency/maintenance: 3.</li></ul>',
      keywords: ['data lake', 'lakehouse', 'Delta Lake', 'Iceberg', 'Hudi', 'transaction log', 'commit', 'snapshot', 'time travel', 'copy-on-write', 'merge-on-read', 'partition pruning', 'min/max statistics', 'optimistic concurrency', 'compaction', 'vacuum']
    },
    K: [
      { t: 'mcq', q: 'What defines which files belong to a Delta or Iceberg table version?', o: ['The transaction log / metadata', 'The folder listing', 'File names', 'The query engine’s cache'], a: 0, why: 'Log is truth.', no: [null, 'Listing includes removed files.', 'No.', 'No.'] },
      { t: 'num', q: 'v0 adds files of 100 and 200 rows; v1 removes the 100-row file and adds one of 90. Rows at v1?', a: 290, tol: 0.001, why: '200 + 90.' },
      { t: 'tf', q: 'True or false: a DELETE in a copy-on-write table edits Parquet files in place.', a: false, why: 'Files are immutable.' },
      { t: 'tf', q: 'True or false: VACUUM can make old versions impossible to time travel to.', a: true, why: 'Their files are deleted.' },
      { t: 'fill', q: 'Rewriting many small files into fewer large ones is called ____.', a: ['compaction', 'optimize'], why: 'Compaction.' },
      { t: 'num', q: '200 files: open cost 20 ms each, 400 MB at 200 MB/s. Seconds?', a: 6, tol: 0.001, why: '4 + 2.' },
      { t: 'mcq', q: 'A query filters amount > 500. A file’s stats say max = 300. The engine…', o: ['skips the file', 'reads it', 'fails', 'compacts it'], a: 0, why: 'Data skipping.', no: [null, 'Cannot match.', 'No.', 'No.'] },
      { t: 'match', q: 'Match the term.', o: [['Time travel', 'Query an old version'], ['Vacuum', 'Delete unreferenced files'], ['Optimistic concurrency', 'Commit or retry on conflict'], ['Merge-on-read', 'Delete files merged at query time']], why: 'Terms.' },
      { t: 'scn', q: 'Two jobs update different partitions of the same table at the same time. What happens?', o: ['Both commit; no files overlap', 'One must wait for a lock', 'The table corrupts', 'Both fail'], a: 0, why: 'No conflict.', no: [null, 'No locks.', 'No.', 'No.'] },
      { t: 'order', q: 'Order a lakehouse write.', o: ['Read the current version', 'Write new immutable data files', 'Check for conflicting commits', 'Atomically create log entry v+1', 'Readers see the new snapshot'], why: 'Commit protocol.' }
    ],
    L: { scenario: 'Explain how a lakehouse table format adds ACID and fast queries to files in object storage.', model: '<p>“A table format such as Delta Lake or Iceberg keeps a transaction log beside immutable Parquet files. Each commit records files added and removed; the table at version v is the replay of commits 0..v — in the example 1 250 rows at v0, 2 000 at v1 and 1 980 after a delete. Updates rewrite affected files (copy-on-write), so failed jobs never commit and readers see consistent snapshots; old files enable time travel until vacuumed. Writers commit optimistically and retry if a concurrent commit removed a file they used. Per-file min/max statistics plus partitions let a query read 1 of 4 files, and compaction turns 1 440 small streaming files into 12, cutting scan time from 36 s to 7.4 s.”</p>', checklist: ['Lake vs warehouse', 'Log and snapshot', 'Copy-on-write', 'Time travel', 'Concurrency', 'Skipping and compaction'] },
    M: {
      myths: [['A lakehouse is just a data lake.', 'The log adds ACID and versions.', ''], ['Updates edit files in place.', 'Files are immutable.', ''], ['Time travel keeps data forever.', 'Until vacuum.', ''], ['More partitions are always faster.', 'Too many small files.', ''], ['Concurrent writers need locks.', 'Optimistic commits.', '']],
      sheet: { def: 'Open files + transaction log = ACID tables.', flow: 'write files → commit add/remove → replay = snapshot → skip by stats → compact → vacuum', points: ['snapshot = adds − removes.', 'Copy-on-write updates.', 'VERSION AS OF.', 'Partition + min/max skipping.', 'Optimistic commit or retry.', 'Compact small files.'], keywords: ['Delta', 'Iceberg', 'log', 'time travel', 'compaction'] }
    }
  });
})();
