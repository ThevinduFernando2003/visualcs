/* VisualCS simulation — change data capture: a timeline of 16 row changes with polling lines (seen, missed and deleted versions), the change log with LSNs and before/after images replayed into a copy, snapshot-versus-stream start positions, key-hashed versus round-robin partitions, dual write versus outbox over 1 000 orders, and consumer lag during a burst (sliders: polling interval, consumer capacity), from VCS.cdc */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('change-data-capture', function (kit) {
    const C = VCS.cdc, plot = VCS.plot, L = C.log(), IDS = [101, 102, 103, 104, 105, 106];
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Change data capture');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b', TEAL = '#0891b2';
    const KC = { 101: BLUE, 102: GREEN, 103: AMBER, 104: PURPLE, 105: TEAL, 106: RED };
    let every = 5, cap = 140;
    const rows = st => IDS.map(k => [String(k), st[k] ? st[k].status : '—', st[k] ? String(st[k].amount) : '']);
    function build() {
      const f = [], p = C.poll(every, 20), rp = C.replay(), lg = C.lag(cap);
      f.push({ s: 0, kind: 'poll', p, t: `poll every ${every} s: ${p.queries} queries saw ${p.seen} of ${p.changes} row versions · deletes of ${p.ghosts.join(' and ')} never seen → copy ${p.correct ? 'matches' : 'has ghost rows'}`, x: 'Polling only sees the latest state at each poll and cannot select a row that no longer exists.' });
      f.push({ s: 1, kind: 'log', n: 8, rp, t: 'log-based CDC: each committed change is an event with an LSN, an operation and before/after images (first 8 events)', x: 'The connector reads the write-ahead log, so it sees every change, in commit order.' });
      f.push({ s: 1, kind: 'log', n: 16, rp, t: `all ${rp.n} events replayed (LSN ${L[0].lsn} → ${L[15].lsn}) → copy = source: ${rp.correct}`, x: 'Upserts for c/u, deletes for d: the replica ends exactly like the source.' });
      f.push({ s: 2, kind: 'hand', t: 'snapshot at LSN 1040, then stream: from 1040 exact · from 1016 replays 3 events (fine if idempotent) · from 1064 loses 3', x: 'Record the log position at the moment of the snapshot and stream from exactly there.' });
      f.push({ s: 3, kind: 'part', k: C.partitioned(4, true), r: C.partitioned(4, false), t: '', x: 'Order is only guaranteed within a partition, so all events for one key must go to the same partition.' });
      f[f.length - 1].t = `hash(id) mod 4: ${f[f.length - 1].k.inversions} inversions, copy correct · round-robin: ${f[f.length - 1].r.inversions} inversions, wrong keys ${f[f.length - 1].r.wrong.join(', ')}`;
      const dv = C.delivery();
      f.push({ s: 4, kind: 'outbox', dv, t: `1 000 orders, 2 % crash chance per step: dual write ${dv.dual.lost} lost + ${dv.dual.phantom} phantom · outbox 0 lost, ${dv.outbox.dup} duplicates removed by the consumer`, x: 'One transaction writes the order and its event; a relay publishes at least once; consumers dedupe by event id.' });
      f.push({ s: 5, kind: 'lag', lg, t: `consumer capacity ${cap}/s: ` + (!lg.peak ? 'keeps up, lag stays 0' : `lag peaks at ${lg.peak} events at ${lg.peakAt} s` + (lg.drained > 0 ? `, drained at ${lg.drained} s` : ', still not drained after 20 s')), x: 'Lag = produced − consumed offsets; alert when it keeps growing.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'poll') {
        const X = t => 70 + t * 27, Y = k => 50 + IDS.indexOf(k) * 52, p = fr.p, seen = new Set();
        p.polls.forEach(q => q.rows.forEach(r => seen.add(q.t + ':' + r)));
        for (let t = 0; t <= 20; t += 5) plot.label(ctx, t + ' s', X(t), 375, { size: 11, align: 'center', color: th.muted });
        IDS.forEach(k => { plot.label(ctx, String(k), 30, Y(k) + 4, { size: 13, weight: 800, color: KC[k] }); plot.line(ctx, [[X(0), Y(k)], [X(20), Y(k)]], VCS.rgba(SLATE, 0.3), 1); });
        p.polls.forEach(q => { plot.line(ctx, [[X(q.t), 30], [X(q.t), 350]], AMBER, 2, [5, 4]); plot.label(ctx, 'poll', X(q.t), 24, { size: 10, align: 'center', color: AMBER }); });
        /* a change is “seen” if it is the latest version of its row at some poll */
        C.SCRIPT.forEach(([t, op, id, a], j) => {
          const next = C.SCRIPT.find((s, m) => m > j && s[2] === id), pollAfter = p.polls.find(q => q.t >= t), got = op !== 'd' && pollAfter && (!next || next[0] > pollAfter.t);
          const c = op === 'd' ? RED : got ? GREEN : SLATE;
          if (op === 'd') { plot.label(ctx, '✕', X(t), Y(id) + 5, { size: 18, weight: 800, align: 'center', color: RED }); }
          else { plot.circle(ctx, X(t), Y(id), 8, c, { fill: got }); const prev = C.SCRIPT[j - 1 >= 0 ? C.SCRIPT.slice(0, j).map(s => s[2]).lastIndexOf(id) : -1]; plot.label(ctx, a.status, X(t), Y(id) + (prev && t - prev[0] <= 2 ? 22 : -13), { size: 9, align: 'center', color: got ? th.text : th.muted }); }
        });
        plot.label(ctx, '● seen by a poll   ○ overwritten before any poll   ✕ delete (invisible)', 70, 405, { size: 12, color: th.muted });
        plot.table(ctx, 680, 40, [['id', 'source', 'copy'], ...IDS.map(k => { const s = C.truth()[k], r = p.rep[k]; return [String(k), s ? s.status : '—', r ? r.status : '—']; })], { colW: [70, 110, 110], rowH: 34, head: true, size: 13, fill: (r, c) => r && c === 2 ? VCS.rgba((C.truth()[IDS[r - 1]] || {}).status === (p.rep[IDS[r - 1]] || {}).status ? GREEN : RED, 0.2) : null });
        head.innerHTML = `<span class="ht-pill">POLLING</span><span class="ht-pill b">every ${every} s</span>` + (p.ghosts.length ? `<span class="ht-pill r">${p.ghosts.length} ghost rows</span>` : '');
      } else if (fr.kind === 'log') {
        const ev = L.slice(0, fr.n), st = {}; ev.forEach(e => C.apply(st, e));
        plot.table(ctx, 10, 6, [['lsn', 'ts', 'op', 'id', 'before', 'after'], ...L.map((e, j) => j < fr.n ? [String(e.lsn), e.ts + ' s', e.op, String(e.id), e.before ? `${e.before.status}/${e.before.amount}` : 'null', e.after ? `${e.after.status}/${e.after.amount}` : 'null'] : ['', '', '', '', '', ''])], { colW: [70, 50, 40, 60, 140, 140], rowH: 24.5, head: true, size: 11.5, color: (r, c) => r && c === 2 && L[r - 1] ? (L[r - 1].op === 'd' ? RED : L[r - 1].op === 'c' ? GREEN : BLUE) : r && c === 3 && L[r - 1] ? KC[L[r - 1].id] : null });
        plot.label(ctx, `replica after ${fr.n} events`, 640, 30, { size: 14, weight: 800, color: th.text });
        plot.table(ctx, 640, 44, [['id', 'status', 'amount'], ...rows(st)], { colW: [80, 110, 90], rowH: 32, head: true, size: 13, fill: (r) => r && fr.n === 16 ? VCS.rgba(GREEN, 0.15) : null });
        if (fr.n === 16) plot.label(ctx, '= source table ✓', 640, 290, { size: 15, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">CHANGE LOG</span><span class="ht-pill g">${fr.n} / 16 events</span>`;
      } else if (fr.kind === 'hand') {
        const X = l => 200 + (l - 992) / 136 * 760;
        L.forEach(e => { plot.circle(ctx, X(e.lsn), 80, 7, KC[e.id], { fill: true }); plot.label(ctx, String(e.lsn), X(e.lsn), 108, { size: 9, align: 'center', color: th.muted }); });
        plot.line(ctx, [[X(1044), 40], [X(1044), 380]], PURPLE, 3); plot.label(ctx, 'snapshot at 1040', X(1044) + 6, 40, { size: 13, weight: 800, color: PURPLE });
        ctx.fillStyle = VCS.rgba(PURPLE, 0.12); ctx.fillRect(X(992), 55, X(1044) - X(992), 50); plot.label(ctx, 'in the snapshot', X(1016), 50, { size: 11, align: 'center', color: PURPLE });
        [[1040, 'stream from 1040', 'exact', GREEN], [1016, 'stream from 1016', '3 replayed: ok if idempotent', AMBER], [1064, 'stream from 1064', '3 lost: copy wrong', RED]].forEach(([from, n, res, c], j) => {
          const y = 170 + j * 75, h = C.handoff(1040, from); plot.label(ctx, n, 20, y + 5, { size: 13, weight: 800, color: c });
          L.forEach(e => { const inS = e.lsn > from; plot.circle(ctx, X(e.lsn), y, 7, inS ? c : SLATE, { fill: inS }); if (e.lsn > from && e.lsn <= 1040) plot.label(ctx, '×2', X(e.lsn), y - 12, { size: 10, align: 'center', weight: 800, color: AMBER }); if (e.lsn > 1040 && e.lsn <= from) plot.label(ctx, 'gap', X(e.lsn), y - 12, { size: 10, align: 'center', weight: 800, color: RED }); });
          plot.label(ctx, `${res} (${h.streamed} streamed)`, X(1120) + 8, y + 30, { size: 12, align: 'right', color: c });
        });
        head.innerHTML = '<span class="ht-pill">SNAPSHOT HAND-OFF</span>';
      } else if (fr.kind === 'part') {
        [['hash(id) mod 4', fr.k, GREEN], ['round-robin', fr.r, RED]].forEach(([n, R, c], half) => {
          const x0 = 20 + half * 500; plot.label(ctx, n, x0, 30, { size: 15, weight: 800, color: c });
          R.parts.forEach((q, pi) => { const y = 55 + pi * 52; plot.label(ctx, 'P' + pi, x0, y + 22, { size: 12, weight: 800, color: th.muted }); q.forEach((id, j) => { ctx.fillStyle = VCS.rgba(KC[id], 0.55); ctx.fillRect(x0 + 34 + j * 52, y, 48, 34); plot.label(ctx, String(id), x0 + 58 + j * 52, y + 22, { size: 11, weight: 800, align: 'center', color: th.text }); }); });
          plot.label(ctx, `${R.inversions} out-of-order updates`, x0, 290, { size: 13, color: th.text });
          plot.label(ctx, R.correct ? 'copy = source ✓' : `wrong: ${R.wrong.join(', ')}`, x0, 318, { size: 14, weight: 800, color: c });
          if (!R.correct) { const tr = C.truth(); R.wrong.forEach((k, j) => plot.label(ctx, `${k}: copy ${R.rep[k] ? R.rep[k].status + '/' + R.rep[k].amount : 'deleted'} · source ${tr[k] ? tr[k].status + '/' + tr[k].amount : 'deleted'}`, x0, 344 + j * 15, { size: 10.5, mono: true, color: th.muted })); }
        });
        plot.label(ctx, 'partition p delivers 1 + p events per tick: partitions run at different speeds', 20, 428, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">ORDERING</span><span class="ht-pill r">round-robin breaks per-key order</span>';
      } else if (fr.kind === 'outbox') {
        const d = fr.dv, box = (x, y, w, t, s, c) => { ctx.fillStyle = VCS.rgba(c, 0.15); ctx.fillRect(x, y, w, 50); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, 50); plot.label(ctx, t, x + w / 2, y + 22, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, s, x + w / 2, y + 40, { size: 10.5, align: 'center', color: th.muted }); };
        plot.label(ctx, 'dual write', 20, 40, { size: 15, weight: 800, color: RED });
        box(20, 60, 140, 'service', 'two writes', SLATE); box(220, 20, 160, 'database', 'commit order', BLUE); box(220, 100, 160, 'broker', 'publish event', AMBER);
        plot.arrow(ctx, 160, 80, 220, 45, th.muted, { w: 2 }); plot.arrow(ctx, 160, 90, 220, 125, th.muted, { w: 2 });
        plot.label(ctx, `crash between: ${d.dual.lost} events lost, ${d.dual.phantom} phantom events`, 20, 180, { size: 13, color: RED });
        plot.label(ctx, 'transactional outbox', 520, 40, { size: 15, weight: 800, color: GREEN });
        box(520, 60, 130, 'service', '1 transaction', SLATE); box(690, 20, 140, 'orders + outbox', 'same commit', BLUE); box(690, 100, 140, 'relay / CDC', 'at-least-once', PURPLE); box(860, 60, 120, 'consumer', 'dedupe by id', GREEN);
        plot.arrow(ctx, 650, 85, 690, 45, th.muted, { w: 2 }); plot.arrow(ctx, 760, 70, 760, 100, th.muted, { w: 2 }); plot.arrow(ctx, 830, 125, 860, 95, th.muted, { w: 2 });
        plot.label(ctx, `0 lost, ${d.outbox.dup} redelivered → ${d.outbox.applied} applied exactly once`, 520, 180, { size: 13, color: GREEN });
        const bars = [['dual: lost', d.dual.lost, RED], ['dual: phantom', d.dual.phantom, RED], ['outbox: lost', 0, GREEN], ['outbox: duplicates (deduped)', d.outbox.dup, AMBER]];
        bars.forEach(([n, v, c], j) => { const y = 230 + j * 44; plot.label(ctx, n, 250, y + 22, { size: 13, align: 'right', color: th.text }); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(265, y, v * 20, 32); plot.label(ctx, String(v), 275 + v * 20, y + 22, { size: 13, mono: true, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">OUTBOX</span><span class="ht-pill g">0 lost</span>';
      } else {
        const g = fr.lg, X = t => 70 + t * 44, Yr = v => 380 - v / 500 * 320, n = g.rates.length;
        [0, 100, 200, 300, 400, 500].forEach(v => { plot.label(ctx, String(v), 60, Yr(v) + 4, { size: 11, align: 'right', color: th.muted }); plot.line(ctx, [[66, Yr(v)], [X(n), Yr(v)]], VCS.rgba(SLATE, 0.15), 1); });
        g.rates.forEach((r, t) => { ctx.fillStyle = VCS.rgba(r > g.cap ? AMBER : BLUE, 0.45); ctx.fillRect(X(t) + 4, Yr(r), 36, 380 - Yr(r)); });
        plot.line(ctx, [[66, Yr(g.cap)], [X(n), Yr(g.cap)]], GREEN, 3, [6, 4]); plot.label(ctx, `consumer ${g.cap}/s`, X(n) - 4, Yr(g.cap) - 8, { size: 12, weight: 800, align: 'right', color: GREEN });
        plot.line(ctx, g.series.map((v, t) => [X(t) + 22, Yr(v)]), RED, 3); g.series.forEach((v, t) => plot.circle(ctx, X(t) + 22, Yr(v), 4, RED, { fill: true }));
        for (let t = 0; t < n; t += 2) plot.label(ctx, t + ' s', X(t) + 22, 400, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, 'bars = events produced per second · red = lag (events waiting)', 70, 425, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">LAG</span><span class="ht-pill ${g.drained > 0 || !g.peak ? 'g' : 'r'}">peak ${g.peak}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'polling interval (s)', 1, 10, 1, every, v => { every = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v) + ' s');
    kit.slider(ctrl, 'consumer capacity (events/s)', 100, 260, 20, cap, v => { cap = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
