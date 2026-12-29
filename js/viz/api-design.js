/* VisualCS simulation — API design: a retried POST with and without an idempotency key (slider: lost responses), offset vs cursor pagination while items are inserted and deleted, and a lost update vs If-Match with 412, from VCS.sdb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('api-design', function (kit) {
    const B = VCS.sdb, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Retries, pagination and concurrent edits');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let LOST = 2;
    function build() {
      const f = [], nk = B.retryPost(LOST, false), wk = B.retryPost(LOST, true), off = B.paginate('offset'), cur = B.paginate('keyset');
      f.push({ s: 0, kind: 'retry', r: nk, key: false, t: `${nk.attempts} attempt${nk.attempts > 1 ? 's' : ''}, no key → ${nk.charges} charge${nk.charges > 1 ? 's' : ''} → ${nk.total} taken for a 25 purchase`, x: 'POST is not idempotent.' });
      f.push({ s: 1, kind: 'retry', r: wk, key: true, t: `same Idempotency-Key on every attempt → the server replays its stored 201 → charged ${wk.total}`, x: 'Store key → response; replay on repeat.' });
      [1, 2, 3].forEach(p => f.push({ s: 2, kind: 'page', r: off, mode: 'offset', p, t: p === 1 ? 'offset=0: page 1 = 20–16; then ids 22 and 21 are inserted at the top' : p === 2 ? 'offset=5 now starts at 17 → 17 and 16 come back again; then id 15 is deleted' : `offset=10 now starts at 11 → id 12 is never returned (duplicates ${off.dups.join(', ')} · missed ${off.missed.join(', ')})`, x: 'Offsets count positions in a list that keeps changing.' }));
      [1, 2, 3].forEach(p => f.push({ s: 3, kind: 'page', r: cur, mode: 'cursor', p, t: p === 1 ? 'page 1 = 20–16 → next cursor “after 16”' : p === 2 ? 'id < 16 → 15–11, unaffected by the inserts → cursor “after 11”' : 'id < 11 → 10–6: no duplicates, no gaps (new items are fetched by polling the head)', x: 'Keyset pages continue from the last key seen.' }));
      f.push({ s: 4, kind: 'etag', r: B.etagSim(false), t: 'A and B both read the document; A saves, then B saves its stale copy → A’s title change is silently lost', x: 'Last write wins = lost update.' });
      f.push({ s: 5, kind: 'etag', r: B.etagSim(true), t: 'B’s If-Match carries the old ETag → 412 Precondition Failed → B re-reads, merges, and saves with the new ETag', x: 'Optimistic concurrency with ETags.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'retry') {
        const cx = 90, sx = 420;
        [[cx, 'client'], [sx, 'server']].forEach(([x, n]) => { plot.label(ctx, n, x, 34, { size: 15, weight: 800, align: 'center', color: th.text }); plot.line(ctx, [[x, 46], [x, 420]], th.muted, 1.5, [4, 4]); });
        const n = fr.r.log.length, gap = Math.min(70, 330 / n);
        fr.r.log.forEach(([a, srv, cl], k) => {
          const y = 70 + k * gap, lost = /lost/.test(cl), replay = /replay/.test(srv);
          plot.arrow(ctx, cx, y, sx, y + 12, BLUE, { w: 2, label: `POST #${a}${fr.key ? ' key k-7f3a' : ''}` });
          plot.label(ctx, replay ? 'replay stored 201' : `charge #${srv.match(/#(\d+)/)[1]} → 201`, sx + 14, y + 16, { size: 13, weight: 700, color: replay ? PURPLE : RED });
          if (lost) { plot.arrow(ctx, sx, y + 28, cx + 120, y + 40, RED, { w: 1.5, dash: [5, 4] }); plot.label(ctx, '✕ lost', cx + 96, y + 44, { size: 13, weight: 800, align: 'center', color: RED }); }
          else plot.arrow(ctx, sx, y + 28, cx, y + 40, GREEN, { w: 2, label: '201 Created' });
        });
        ctx.fillStyle = VCS.rgba(fr.r.charges > 1 ? RED : GREEN, 0.1); ctx.fillRect(700, 60, 270, 300); ctx.strokeStyle = fr.r.charges > 1 ? RED : GREEN; ctx.lineWidth = 2; ctx.strokeRect(700, 60, 270, 300);
        plot.label(ctx, 'card ledger', 835, 90, { size: 15, weight: 800, align: 'center', color: th.text });
        for (let c = 0; c < fr.r.charges; c++) plot.label(ctx, `charge #${c + 1}: 25`, 835, 125 + c * 28, { size: 14, mono: true, align: 'center', color: th.text });
        plot.label(ctx, `total ${fr.r.total}`, 835, 330, { size: 22, weight: 800, align: 'center', color: fr.r.charges > 1 ? RED : GREEN });
        head.innerHTML = `<span class="ht-pill">${fr.key ? 'IDEMPOTENCY KEY' : 'BLIND RETRY'}</span><span class="ht-pill ${fr.r.charges > 1 ? 'r' : 'g'}">${fr.r.charges} charge${fr.r.charges > 1 ? 's' : ''}</span>`;
      } else if (fr.kind === 'page') {
        let list = Array.from({ length: 20 }, (_, k) => 20 - k); const states = [list];
        fr.r.ops.forEach(([op, ids]) => { list = op === 'insert' ? ids.concat(list) : list.filter(x => !ids.includes(x)); states.push(list); });
        const cur = states[fr.p - 1], page = fr.r.pages[fr.p - 1], seen = fr.r.pages.slice(0, fr.p - 1).flat(), fin = fr.p === 3;
        plot.label(ctx, `list when page ${fr.p} is requested (newest first)`, 30, 34, { size: 14, weight: 800, color: th.text });
        cur.forEach((id, k) => {
          const x = 30 + k * 43, y = 50, inPage = page.includes(id), dup = inPage && seen.includes(id), miss = fin && fr.r.missed.includes(id);
          ctx.fillStyle = VCS.rgba(dup ? RED : inPage ? BLUE : seen.includes(id) ? th.muted : th.text, dup || inPage ? 0.3 : 0.08); ctx.fillRect(x, y, 38, 38);
          ctx.strokeStyle = miss ? RED : inPage ? BLUE : th.muted; ctx.lineWidth = miss ? 3 : 1; ctx.strokeRect(x, y, 38, 38);
          plot.label(ctx, String(id), x + 19, y + 24, { size: 13, mono: true, weight: 700, align: 'center', color: th.text });
          if (id > 20) plot.label(ctx, 'new', x + 19, y + 54, { size: 11, align: 'center', color: AMBER });
          if (miss) plot.label(ctx, 'never returned', x + 19, y + 54, { size: 11, weight: 800, align: 'center', color: RED });
        });
        if (fr.mode === 'offset') { const x0 = 30 + (fr.p - 1) * 5 * 43; plot.label(ctx, `offset ${(fr.p - 1) * 5}`, x0, 132, { size: 12, mono: true, weight: 700, color: BLUE }); }
        else if (fr.p > 1) plot.label(ctx, `cursor: id < ${fr.r.pages[fr.p - 2][4]}`, 30 + cur.indexOf(page[0]) * 43, 132, { size: 12, mono: true, weight: 700, color: BLUE });
        plot.label(ctx, 'pages received', 30, 180, { size: 14, weight: 800, color: th.text });
        fr.r.pages.slice(0, fr.p).forEach((pg, q) => {
          const y = 196 + q * 56, prior = fr.r.pages.slice(0, q).flat();
          plot.label(ctx, `page ${q + 1}`, 30, y + 24, { size: 13, weight: 700, color: th.muted });
          pg.forEach((id, k) => { const x = 110 + k * 50, d = prior.includes(id); ctx.fillStyle = VCS.rgba(d ? RED : GREEN, 0.25); ctx.fillRect(x, y, 44, 36); ctx.strokeStyle = d ? RED : GREEN; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, 44, 36); plot.label(ctx, String(id), x + 22, y + 23, { size: 13, mono: true, weight: 700, align: 'center', color: th.text }); });
          const ev = fr.r.ops[q]; if (ev && q < fr.p - 1) plot.label(ctx, ev[0] === 'insert' ? `then: insert ${ev[1].join(', ')}` : `then: delete ${ev[1].join(', ')}`, 400, y + 24, { size: 13, color: AMBER });
        });
        const dups = fr.r.pages.slice(0, fr.p).flat().filter((x, k, a) => a.indexOf(x) !== k);
        plot.label(ctx, `duplicates: ${dups.length ? dups.join(', ') : 'none'}${fin ? ` · never returned: ${fr.r.missed.length ? fr.r.missed.join(', ') : 'none'}` : ''}`, 620, 250, { size: 15, weight: 800, color: dups.length || (fin && fr.r.missed.length) ? RED : GREEN });
        head.innerHTML = `<span class="ht-pill">${fr.mode === 'offset' ? 'OFFSET' : 'CURSOR'} PAGINATION</span><span class="ht-pill b">page ${fr.p}</span>`;
      } else {
        const cols = [30, 80, 560, 780];
        ['who', 'request', 'status', 'ETag after'].forEach((h, k) => plot.label(ctx, h, cols[k], 40, { size: 13, weight: 800, color: th.muted }));
        fr.r.log.forEach(([w, rq, st, et], k) => {
          const y = 76 + k * 36, c = /412/.test(st) ? RED : w === 'A' ? BLUE : AMBER;
          plot.label(ctx, w, cols[0], y, { size: 14, weight: 800, color: c });
          plot.label(ctx, rq.length > 62 ? rq.slice(0, 61) + '…' : rq, cols[1], y, { size: 12, mono: true, color: th.text });
          plot.label(ctx, st, cols[2], y, { size: 13, weight: 800, color: /412/.test(st) ? RED : GREEN });
          plot.label(ctx, et, cols[3], y, { size: 12, mono: true, color: th.muted });
        });
        const ok = !fr.r.lost, y0 = 330;
        ctx.fillStyle = VCS.rgba(ok ? GREEN : RED, 0.1); ctx.fillRect(250, y0, 500, 80); ctx.strokeStyle = ok ? GREEN : RED; ctx.lineWidth = 2; ctx.strokeRect(250, y0, 500, 80);
        plot.label(ctx, `final document: title=${fr.r.final.title}, status=${fr.r.final.status}`, 500, y0 + 34, { size: 15, mono: true, weight: 700, align: 'center', color: th.text });
        plot.label(ctx, ok ? 'both edits kept' : 'A’s title change was overwritten', 500, y0 + 60, { size: 14, weight: 800, align: 'center', color: ok ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">${ok ? 'IF-MATCH' : 'NO PRECONDITION'}</span><span class="ht-pill ${ok ? 'g' : 'r'}">${ok ? '412 → merge' : 'lost update'}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'responses lost before one gets through', 0, 4, 1, LOST, v => { LOST = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
