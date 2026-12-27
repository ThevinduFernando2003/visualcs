/* VisualCS simulation — lakehouse table formats: five commits replayed into snapshots with files laid out by partition, time travel to a chosen version, partition pruning and min/max data skipping for a threshold query, two optimistic writers (clean and conflicting), and small-file compaction with vacuum (sliders: time-travel version, amount threshold), from VCS.lake */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('lakehouse-table-formats', function (kit) {
    const L = VCS.lake, plot = VCS.plot, LOG = L.LOG, ALL = L.allFiles(LOG), PARTS = ['03-01', '03-02', '03-03'];
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Lakehouse table');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    let tv = 1, thr = 500;
    const desc = c => `v${c.v} ${c.op}: +${c.add.map(f => f.id).join(', +')}${c.rem.length ? ' −' + c.rem.join(', −') : ''}`;
    function build() {
      const f = [], rows = v => L.rows(L.snapshot(LOG, v));
      [0, 1].forEach(v => f.push({ s: 0, kind: 'log', v, t: `${desc(LOG[v])} → snapshot ${L.snapshot(LOG, v).map(x => x.id).join(', ')} = ${rows(v)} rows`, x: 'A commit is one new log entry listing files added and removed; the data files themselves are never edited.' }));
      f.push({ s: 1, kind: 'log', v: 4, tt: tv, t: `time travel: SELECT … VERSION AS OF ${tv} → replay commits 0..${tv} → ${L.snapshot(LOG, tv).map(x => x.id).join(', ')} = ${rows(tv)} rows (current v4: ${rows(4)})`, x: 'Old versions are just shorter replays of the same log, as long as their files still exist.' });
      [2, 3, 4].forEach(v => f.push({ s: 2, kind: 'log', v, t: `${desc(LOG[v])} → ${rows(v)} rows${v === 4 ? ' (same rows, fewer files)' : ''}`, x: v === 4 ? 'OPTIMIZE rewrites the 03-01 files into one bigger file; nothing about the data changes.' : 'Copy-on-write: the affected file is rewritten and the old one is logged as removed.' }));
      const q = L.scan(L.snapshot(LOG, 4), '03-02', thr);
      f.push({ s: 3, kind: 'scan', q, t: `WHERE day = '03-02' AND amount > ${thr}: ${q.total} files → partition ${q.afterPart} → min/max ${q.scanned.length} (${q.mb} of ${q.allMb} MB read)`, x: 'Partition values prune whole folders; per-file max(amount) ≤ threshold proves a file cannot match.' });
      const ok = L.commitPair(LOG, 4, { rem: ['f5'] }, { read: ['f7'], rem: ['f7'] }), bad = L.commitPair(LOG, 4, { rem: ['f5'] }, { read: ['f5'], rem: ['f5'] });
      f.push({ s: 4, kind: 'occ', p: ok, a: 'A: delete in 03-03 (rewrite f5)', b: 'B: update in 03-02 (rewrite f7)', t: 'both writers read v4 · A commits v5 · B checks v5: A removed f5, B read only f7 → no conflict → B commits v6', x: 'Optimistic concurrency: no locks, just a check at commit time.' });
      f.push({ s: 4, kind: 'occ', p: bad, a: 'A: delete in 03-03 (rewrite f5)', b: 'B: merge into 03-03 (rewrite f5)', t: 'both read v4 · A commits v5 removing f5 · B also read f5 → <b>conflict</b> → B re-reads v5 and retries', x: 'The loser retries on the new snapshot; the table never sees a half-applied write.' });
      const c = L.compact(1440, 1, 128);
      f.push({ s: 5, kind: 'compact', c, vac: L.vacuum(LOG, 2), t: `1 440 one-minute streaming files of 1 MB: scan ${c.before.t.toFixed(1)} s → OPTIMIZE to ${c.after.files} × 120 MB: ${c.after.t.toFixed(2)} s · VACUUM (keep 2 versions) deletes ${L.vacuum(LOG, 2).join(', ')}`, x: 'Each file costs a request and metadata; fewer, larger files read much faster.', end: true });
      return f;
    }
    function fileBox(ctx, th, fl, x, y, state, sel) {
      const col = state === 'new' ? BLUE : state === 'live' ? GREEN : state === 'skip' ? SLATE : RED;
      ctx.fillStyle = VCS.rgba(col, state === 'gone' ? 0.08 : 0.2); ctx.fillRect(x, y, 140, 58);
      ctx.strokeStyle = col; ctx.lineWidth = sel ? 3 : 1.5; ctx.strokeRect(x, y, 140, 58);
      plot.label(ctx, `${fl.id}  ${fl.rows} rows`, x + 8, y + 20, { size: 13, weight: 800, color: col });
      plot.label(ctx, `amount ${fl.min}–${fl.max}`, x + 8, y + 42, { size: 11, mono: true, color: th.text });
      if (state === 'gone') plot.line(ctx, [[x + 4, y + 29], [x + 136, y + 29]], RED, 2);
    }
    function grid(ctx, th, live, nw, extra) {
      PARTS.forEach((p, k) => plot.label(ctx, `day=${p}/`, 420 + k * 190, 40, { size: 13, weight: 800, mono: true, color: th.text }));
      PARTS.forEach((p, k) => { ALL.filter(fl => fl.part === p).map(fl => [fl, extra ? extra(fl) : nw.has(fl.id) ? 'new' : live.has(fl.id) ? 'live' : 'gone']).filter(x => x[1]).forEach(([fl, st], j) => fileBox(ctx, th, fl, 420 + k * 190, 60 + j * 70, st)); });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'log') {
        const v = fr.tt != null ? fr.tt : fr.v, live = new Set(L.snapshot(LOG, v).map(x => x.id)), nw = fr.tt != null ? new Set() : new Set(LOG[v].add.map(x => x.id));
        plot.label(ctx, '_delta_log/', 20, 40, { size: 14, weight: 800, mono: true, color: th.text });
        LOG.slice(0, fr.v + 1).forEach((c, j) => { const on = j <= v; plot.label(ctx, `${String(j).padStart(5, '0')}.json`, 20, 72 + j * 66, { size: 12, mono: true, weight: 800, color: on ? PURPLE : th.muted }); plot.label(ctx, c.op, 20, 90 + j * 66, { size: 11, color: on ? th.text : th.muted }); plot.label(ctx, `+${c.add.map(f => f.id).join(' +')} ${c.rem.map(x => '−' + x).join(' ')}`, 20, 106 + j * 66, { size: 11, mono: true, color: on ? th.text : th.muted }); });
        grid(ctx, th, live, nw, fl => { const added = LOG.slice(0, v + 1).some(c => c.add.some(a => a.id === fl.id)); return !added ? null : nw.has(fl.id) ? 'new' : live.has(fl.id) ? 'live' : 'gone'; });
        plot.label(ctx, `version ${v}: ${L.rows(L.snapshot(LOG, v))} rows in ${live.size} files`, 420, 420, { size: 14, weight: 800, color: GREEN });
        head.innerHTML = fr.tt != null ? `<span class="ht-pill">TIME TRAVEL</span><span class="ht-pill b">v${fr.tt}</span>` : `<span class="ht-pill">COMMIT</span><span class="ht-pill b">v${fr.v}</span>`;
      } else if (fr.kind === 'scan') {
        const live = new Set(L.snapshot(LOG, 4).map(x => x.id)), read = new Set(fr.q.scanned.map(x => x.id));
        plot.label(ctx, 'SELECT * FROM orders', 20, 60, { size: 14, mono: true, weight: 800, color: PURPLE }); plot.label(ctx, "WHERE day = '03-02'", 20, 84, { size: 14, mono: true, color: th.text }); plot.label(ctx, `  AND amount > ${thr}`, 20, 108, { size: 14, mono: true, color: th.text });
        [['files in snapshot', fr.q.total, SLATE], ['after partition pruning', fr.q.afterPart, AMBER], ['after min/max skipping', fr.q.scanned.length, GREEN]].forEach(([n, v, c], j) => { plot.label(ctx, n, 20, 170 + j * 50, { size: 13, color: th.text }); plot.label(ctx, String(v), 250, 170 + j * 50, { size: 18, weight: 800, color: c }); });
        plot.label(ctx, `${fr.q.mb} of ${fr.q.allMb} MB read`, 20, 340, { size: 16, weight: 800, color: GREEN });
        grid(ctx, th, live, new Set(), fl => !live.has(fl.id) ? null : read.has(fl.id) ? 'new' : 'skip');
        head.innerHTML = '<span class="ht-pill">DATA SKIPPING</span><span class="ht-pill g">blue = read</span>';
      } else if (fr.kind === 'occ') {
        const p = fr.p, y0 = 60;
        plot.label(ctx, 'read v4', 60, y0, { size: 14, weight: 800, color: SLATE });
        [[fr.a, BLUE, 120], [fr.b, PURPLE, 260]].forEach(([s, c, y]) => { plot.label(ctx, s, 60, y, { size: 14, weight: 800, color: c }); plot.arrow(ctx, 60, y + 20, 560, y + 20, c, { w: 2 }); });
        plot.label(ctx, '00005.json ✔ (A)', 600, 145, { size: 14, mono: true, weight: 800, color: BLUE });
        if (p.conflict) { plot.label(ctx, `✕ conflict on ${p.clash.join(', ')} → retry from v5`, 600, 285, { size: 14, weight: 800, color: RED }); }
        else plot.label(ctx, '00006.json ✔ (B)', 600, 285, { size: 14, mono: true, weight: 800, color: GREEN });
        plot.label(ctx, 'commit check: did a newer commit remove any file I read?', 60, 390, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">CONCURRENCY</span>` + (p.conflict ? '<span class="ht-pill r">conflict</span>' : '<span class="ht-pill g">both commit</span>');
      } else {
        const c = fr.c;
        for (let k = 0; k < 360; k++) { const x = 40 + (k % 36) * 11, y = 60 + Math.floor(k / 36) * 11; ctx.fillStyle = VCS.rgba(RED, 0.5); ctx.fillRect(x, y, 9, 9); }
        plot.label(ctx, `${c.before.files} files × 1 MB (360 shown)`, 40, 50, { size: 13, weight: 800, color: RED });
        for (let k = 0; k < c.after.files; k++) { ctx.fillStyle = VCS.rgba(GREEN, 0.5); ctx.fillRect(520 + (k % 6) * 70, 60 + Math.floor(k / 6) * 70, 62, 62); }
        plot.label(ctx, `${c.after.files} files × 120 MB`, 520, 50, { size: 13, weight: 800, color: GREEN });
        [[`before: ${c.before.files} × 20 ms + 1 440 MB / 200 MB/s = ${c.before.t.toFixed(1)} s`, RED], [`after: ${c.after.files} × 20 ms + 7.2 s = ${c.after.t.toFixed(2)} s`, GREEN], [`VACUUM, keep 2 versions: delete ${fr.vac.join(', ')}`, PURPLE]].forEach(([s, col], j) => plot.label(ctx, s, 40, 300 + j * 34, { size: 14, weight: 800, color: col }));
        head.innerHTML = '<span class="ht-pill">COMPACTION</span><span class="ht-pill g">' + (c.before.t / c.after.t).toFixed(1) + '× faster</span>';
      }
      calc.innerHTML = fr.t;
    }
    kit.slider(ctrl, 'time-travel version', 0, 4, 1, tv, v => { tv = Math.round(v); kit.setFrames(build(), true); }, v => 'v' + Math.round(v));
    kit.slider(ctrl, 'amount threshold', 0, 1500, 100, thr, v => { thr = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
