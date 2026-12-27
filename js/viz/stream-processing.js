/* VisualCS simulation — stream processing: 16 out-of-order clicks plotted by arrival versus event time, tumbling / sliding / session windows, arrival-by-arrival replay with the watermark line closing windows and dropping late clicks, a watermark-delay sweep, and micro-batch recovery into append versus idempotent sinks (sliders: window size, watermark delay), from VCS.strm */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('stream-processing', function (kit) {
    const S = VCS.strm, plot = VCS.plot, EV = S.EV;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Stream processing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const WC = [BLUE, GREEN, PURPLE, AMBER, SLATE, RED];
    let size = 10, delay = 5;
    function build() {
      const f = [], r = S.watermark(EV, size, delay), truth = S.countBy(EV, 'et', size), proc = S.countBy(EV, 'pt', size);
      f.push({ s: 0, kind: 'scatter', truth, proc, t: `16 clicks: by event time ${truth.map(([s, n]) => `[${s}, ${s + size}) ${n}`).join(' · ')}; by arrival time ${proc.map(([s, n]) => `[${s}, ${s + size}) ${n}`).join(' · ')}`, x: 'Points below the diagonal arrived late; the further below, the later. Arrival-time windows count the wrong clicks together.' });
      f.push({ s: 1, kind: 'windows', t: `tumbling ${size} s · sliding ${size} s every ${size / 2} s (each click in 2 windows) · session gap 3 s → ${S.sessions(EV.map(e => e.et), 3).length} sessions`, x: 'Tumbling windows partition time; sliding windows overlap; sessions grow while events keep coming.' });
      let first = Infinity; r.W.forEach(w => { if (w.done) first = Math.min(first, w.at); });
      r.log.forEach((l, j) => {
        const e = EV.find(x => x.id === l.id), closed = r.W.filter(w => w.done && w.at <= l.pt);
        f.push({ s: l.pt < first ? 2 : 3, kind: 'replay', upto: j, r, t: `t = ${l.pt} s: click ${l.id} (happened ${e.et} s) → window [${l.w}, ${l.w + size}) ${l.dropped ? '<b>DROPPED: already closed</b>' : 'counted'} · watermark ${isFinite(l.wm) ? l.wm : '—'}${closed.length ? ' · emitted ' + closed.map(w => `[${w.s}, ${w.e}) = ${w.n}`).join(', ') : ''}`, x: l.dropped ? 'The watermark had already passed this window’s end, so its result was final.' : 'Watermark = newest event time − delay; windows close when it passes their end.' });
      });
      const sw = S.sweep(EV, size, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      f.push({ s: 4, kind: 'sweep', sw, t: 'delay → clicks dropped / mean latency: ' + sw.filter(x => x.d % 2 === 0 || x.d === delay).map(x => `${x.d} s: ${x.dropped} / ${x.latency.toFixed(1)} s`).join(' · '), x: 'Longer delay catches stragglers but publishes later and holds more state.' });
      const B = S.microBatches(EV, 5), ap = S.recovery(B, 3, 'append'), id = S.recovery(B, 3, 'idempotent');
      f.push({ s: 5, kind: 'batch', B, sink: null, t: `trigger every 5 s → ${B.length} micro-batches; each checkpoint stores offsets ${B.map(b => b.endOff).join(', ')}`, x: 'Each batch reads from the last committed offset to the newest one.' });
      f.push({ s: 5, kind: 'batch', B, sink: [ap, id], t: `crash after batch 3 wrote but before its offsets committed → replay batch 3: append sink ${ap.total} rows (${ap.dup} duplicates), idempotent upsert ${id.total} rows`, x: 'Replay + checkpoint + idempotent (or transactional) sink = exactly-once results.', end: true });
      return f;
    }
    function axesXY(ctx, th, bx, xmax, ymax, xl, yl) {
      const X = v => bx.x + v / xmax * bx.w, Y = v => bx.y + bx.h - v / ymax * bx.h;
      for (let v = 0; v <= xmax; v += 5) { plot.line(ctx, [[X(v), bx.y], [X(v), bx.y + bx.h]], th.grid, 1); plot.label(ctx, String(v), X(v), bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted }); }
      for (let v = 0; v <= ymax; v += 5) plot.label(ctx, String(v), bx.x - 6, Y(v) + 4, { size: 11, align: 'right', color: th.muted });
      plot.label(ctx, xl, bx.x + bx.w / 2, bx.y + bx.h + 34, { size: 12, align: 'center', color: th.muted });
      plot.label(ctx, yl, bx.x - 40, bx.y - 10, { size: 12, color: th.muted });
      return [X, Y];
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'scatter') {
        const bx = { x: 70, y: 40, w: 440, h: 340 }, [X, Y] = axesXY(ctx, th, bx, 35, 30, 'arrival (processing) time, s', 'event time, s');
        plot.line(ctx, [[X(0), Y(0)], [X(30), Y(30)]], th.muted, 1, [5, 4]);
        EV.forEach(e => { const late = e.pt - e.et > 3; plot.circle(ctx, X(e.pt), Y(e.et), 9, late ? RED : BLUE, { fill: true }); plot.label(ctx, String(e.id), X(e.pt), Y(e.et) + 4, { size: 10, weight: 800, align: 'center', color: '#fff' }); });
        const bar = (L, x0, c, lab) => { plot.label(ctx, lab, x0, 60, { size: 14, weight: 800, color: c }); L.forEach(([s, n], j) => { const y = 80 + j * 50; ctx.fillStyle = VCS.rgba(c, 0.55); ctx.fillRect(x0 + 80, y, n * 30, 32); plot.label(ctx, `[${s}, ${s + size})`, x0, y + 21, { size: 12, mono: true, color: th.text }); plot.label(ctx, String(n), x0 + 88 + n * 30, y + 21, { size: 13, weight: 800, color: c }); }); };
        bar(fr.truth, 560, GREEN, 'by event time (truth)'); bar(fr.proc, 780, AMBER, 'by arrival time');
        head.innerHTML = '<span class="ht-pill">EVENT vs ARRIVAL</span><span class="ht-pill r">red = arrived > 3 s late</span>';
      } else if (fr.kind === 'windows') {
        const X = v => 80 + v / 32 * 860, rowY = [70, 190, 320];
        [['tumbling', 0], ['sliding', 1], ['session (gap 3 s)', 2]].forEach(([n, k]) => { plot.label(ctx, n, 20, rowY[k] - 30, { size: 14, weight: 800, color: th.text }); plot.line(ctx, [[X(0), rowY[k] + 40], [X(32), rowY[k] + 40]], th.muted, 1); });
        for (let s = 0, j = 0; s < 32; s += size, j++) { ctx.fillStyle = VCS.rgba(WC[j % 6], 0.15); ctx.fillRect(X(s), rowY[0] - 10, Math.min(X(s + size), X(32)) - X(s) - 2, 50); plot.label(ctx, `[${s}, ${s + size})`, X(s) + 4, rowY[0] + 4, { size: 11, mono: true, color: WC[j % 6] }); }
        for (let s = 0, j = 0; s < 32; s += size / 2, j++) { const y = rowY[1] - 14 + (j % 2) * 26; ctx.fillStyle = VCS.rgba(WC[j % 6], 0.15); ctx.fillRect(X(s), y, Math.min(X(s + size), X(32)) - X(s), 22); }
        S.sessions(EV.map(e => e.et), 3).forEach((w, j) => { ctx.fillStyle = VCS.rgba(WC[j % 6], 0.2); ctx.fillRect(X(w.s), rowY[2] - 10, X(w.e) - X(w.s), 50); plot.label(ctx, `${w.n} clicks`, X(w.s) + 4, rowY[2] + 4, { size: 11, weight: 800, color: WC[j % 6] }); });
        rowY.forEach(y => EV.forEach(e => plot.circle(ctx, X(e.et), y + 40, 5, BLUE, { fill: true })));
        for (let v = 0; v <= 30; v += 5) plot.label(ctx, String(v), X(v), 425, { size: 11, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">WINDOWS</span><span class="ht-pill b">event-time axis</span>';
      } else if (fr.kind === 'replay') {
        const r = fr.r, bx = { x: 70, y: 40, w: 520, h: 340 }, [X, Y] = axesXY(ctx, th, bx, 35, 30, 'arrival time, s', 'event time, s'), cur = r.log[fr.upto];
        r.W.forEach((w, j) => { const closed = w.done && w.at <= cur.pt; ctx.fillStyle = VCS.rgba(WC[j % 6], closed ? 0.25 : 0.08); ctx.fillRect(bx.x, Y(Math.min(30, w.e)), bx.w, Y(w.s) - Y(Math.min(30, w.e))); });
        const wpts = []; r.log.slice(0, fr.upto + 1).forEach((l, j) => { if (isFinite(l.wm)) { if (wpts.length) wpts.push([X(l.pt), wpts[wpts.length - 1][1]]); wpts.push([X(l.pt), Y(Math.max(0, l.wm))]); } });
        plot.line(ctx, wpts, AMBER, 3);
        r.log.slice(0, fr.upto + 1).forEach(l => { const c = l.dropped ? RED : BLUE; plot.circle(ctx, X(l.pt), Y(l.et), l.id === cur.id ? 12 : 9, c, { fill: true }); plot.label(ctx, l.dropped ? '✕' : String(l.id), X(l.pt), Y(l.et) + 4, { size: 10, weight: 800, align: 'center', color: '#fff' }); });
        plot.label(ctx, 'watermark', 520, 32, { size: 13, weight: 800, color: AMBER });
        const x0 = 640; plot.label(ctx, `window state (delay ${delay} s)`, x0, 50, { size: 14, weight: 800, color: th.text });
        r.W.forEach((w, j) => { const y = 80 + j * 60, cnt = r.log.slice(0, fr.upto + 1).filter(l => !l.dropped && l.w === w.s).length; if (!cnt && !(w.done && w.at <= cur.pt)) return; const closed = w.done && w.at <= cur.pt; plot.label(ctx, `[${w.s}, ${w.e})  count ${cnt}`, x0, y, { size: 14, weight: 800, mono: true, color: WC[j % 6] }); plot.label(ctx, closed ? `emitted at ${w.at} s` : 'open', x0, y + 22, { size: 12, color: closed ? GREEN : th.muted }); });
        const dr = r.log.slice(0, fr.upto + 1).filter(l => l.dropped).map(l => l.id); if (dr.length) plot.label(ctx, `dropped: ${dr.join(', ')}`, x0, 400, { size: 14, weight: 800, color: RED });
        head.innerHTML = `<span class="ht-pill">REPLAY</span><span class="ht-pill b">t = ${cur.pt} s</span>` + (cur.dropped ? '<span class="ht-pill r">late</span>' : '');
      } else if (fr.kind === 'sweep') {
        const bx = { x: 70, y: 40, w: 560, h: 320 }, X = d => bx.x + 20 + d * 50, Yd = v => bx.y + bx.h - v / 5 * bx.h, Yl = v => bx.y + bx.h - v / 15 * bx.h;
        fr.sw.forEach(x => { ctx.fillStyle = VCS.rgba(x.d === delay ? RED : SLATE, 0.55); ctx.fillRect(X(x.d) - 16, Yd(x.dropped), 32, bx.y + bx.h - Yd(x.dropped)); plot.label(ctx, String(x.d), X(x.d), bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted }); });
        plot.line(ctx, fr.sw.map(x => [X(x.d), Yl(x.latency)]), BLUE, 3); fr.sw.forEach(x => plot.circle(ctx, X(x.d), Yl(x.latency), 4, BLUE, { fill: true }));
        plot.label(ctx, 'watermark delay, s', bx.x + bx.w / 2, bx.y + bx.h + 34, { size: 12, align: 'center', color: th.muted });
        plot.label(ctx, 'bars: clicks dropped', 680, 80, { size: 14, weight: 800, color: RED }); plot.label(ctx, 'line: mean emit latency', 680, 110, { size: 14, weight: 800, color: BLUE });
        const cur = fr.sw.find(x => x.d === delay); plot.label(ctx, `delay ${delay} s → ${cur.dropped} dropped, ${cur.latency.toFixed(1)} s latency, ${cur.state} open windows max`, 680, 160, { size: 12, color: th.text });
        head.innerHTML = '<span class="ht-pill">TRADE-OFF</span>';
      } else {
        const B = fr.B, X = b => 60 + b * 125;
        B.forEach(b => { const crash = b.b === 3; ctx.fillStyle = VCS.rgba(crash && fr.sink ? RED : BLUE, 0.2); ctx.fillRect(X(b.b), 60, 115, 70); plot.label(ctx, `batch ${b.b}`, X(b.b) + 8, 80, { size: 13, weight: 800, color: th.text }); plot.label(ctx, `clicks ${b.ids.join(',')}`, X(b.b) + 8, 102, { size: 11, mono: true, color: th.text }); plot.label(ctx, `offsets ${b.start}→${b.endOff}`, X(b.b) + 8, 122, { size: 11, mono: true, color: th.muted }); });
        if (fr.sink) {
          plot.label(ctx, '💥 crash before commit → replay batch 3', X(3) - 60, 160, { size: 13, weight: 800, color: RED });
          [['append sink (at-least-once)', fr.sink[0], RED, 120], ['idempotent upsert (exactly-once)', fr.sink[1], GREEN, 560]].forEach(([n, v, c, x0]) => { plot.label(ctx, n, x0, 220, { size: 15, weight: 800, color: c }); plot.label(ctx, `${v.total} rows`, x0, 270, { size: 30, weight: 800, mono: true, color: c }); plot.label(ctx, v.dup ? `${v.dup} duplicates (clicks 8, 9 twice)` : 'replay overwrote the same keys', x0, 305, { size: 13, color: th.text }); });
        } else plot.label(ctx, 'checkpoint after each batch: offsets + window state', 60, 200, { size: 14, color: th.muted });
        head.innerHTML = '<span class="ht-pill">MICRO-BATCH</span>' + (fr.sink ? '<span class="ht-pill g">exactly-once</span>' : '');
      }
      calc.innerHTML = fr.t;
    }
    kit.slider(ctrl, 'window size (s)', 5, 15, 5, size, v => { size = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'watermark delay (s)', 0, 10, 1, delay, v => { delay = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
