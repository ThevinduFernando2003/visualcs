/* VisualCS simulation — message queues: six messages through ack-first, ack-after and idempotent consumers with a crash and a poison message, the event log step by step, running totals, the dead-letter queue, per-key partitions and the transactional outbox (slider: maximum receive count), from VCS.sd */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('message-queues-delivery', function (kit) {
    const D = VCS.sd, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Delivery guarantees, idempotency and dead letters');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let MAXR = 3;
    function build() {
      const f = [], am = D.mq('atMost', false, MAXR), al = D.mq('atLeast', false, MAXR), id = D.mq('atLeast', true, MAXR), tot = [['at-most-once', am], ['at-least-once', al], ['idempotent', id]];
      f.push({ s: 0, kind: 'run', r: am, n: am.log.length, tot: tot.slice(0, 1), t: `ack first: m3 is acked, then the consumer crashes → lost; total ${am.balance} of ${am.expected}`, x: 'At-most-once: no duplicates, but losses.' });
      f.push({ s: 1, kind: 'run', r: al, n: al.log.length, tot: tot.slice(0, 2), t: `ack after work: m3 applied, crash before ack → redelivered → applied again; total ${al.balance}`, x: 'At-least-once: no loss, but duplicates.' });
      [8, id.log.length].forEach(n => f.push({ s: 2, kind: 'run', r: id, n, tot: n === id.log.length ? tot : tot.slice(0, 2), t: n < id.log.length ? 'idempotent consumer records each applied message ID…' : `…so the redelivered m3 is skipped; total ${id.balance} = correct`, x: 'Effectively once = at-least-once + dedupe.' }));
      f.push({ s: 3, kind: 'dlq', r: id, t: `m5 fails ${MAXR} time${MAXR > 1 ? 's' : ''} → dead-letter queue; the other messages keep flowing`, x: 'Max receive count bounds the damage of a poison message.' });
      f.push({ s: 4, kind: 'part', t: 'partition by account: account-7 events stay in order in P0 while account-9 runs in parallel in P1', x: 'Order is per partition, not global.' });
      f.push({ s: 5, kind: 'outbox', t: 'order row + outbox row commit together; the relay publishes afterwards (maybe twice) → consumers dedupe', x: 'No “saved but not published” gap.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'run' || fr.kind === 'dlq') {
        const lg = fr.r.log.slice(0, fr.kind === 'dlq' ? fr.r.log.length : fr.n), shown = lg.slice(-14);
        plot.label(ctx, 'consumer log' + (lg.length > 14 ? ' (latest 14)' : ''), 30, 30, { size: 14, weight: 800, color: th.text });
        shown.forEach(([m, e], k) => { const c = /applied/.test(e) ? (fr.r.applied > 5 && m === 'm3' && lg.filter(x => x[0] === 'm3' && /applied/.test(x[1])).length > 1 ? RED : GREEN) : /crash|lost|throws/.test(e) ? RED : /DLQ/.test(e) ? PURPLE : /skipped/.test(e) ? BLUE : th.muted; plot.label(ctx, `${m}  ${e}`, 30, 58 + k * 26, { size: 13, mono: true, weight: 600, color: c }); });
        if (fr.kind === 'dlq') { ctx.fillStyle = VCS.rgba(PURPLE, 0.12); ctx.fillRect(620, 60, 340, 120); ctx.strokeStyle = PURPLE; ctx.lineWidth = 2; ctx.strokeRect(620, 60, 340, 120); plot.label(ctx, 'dead-letter queue', 790, 95, { size: 16, weight: 800, align: 'center', color: PURPLE }); plot.label(ctx, fr.r.dlq.join(', ') + ` (after ${MAXR} attempt${MAXR > 1 ? 's' : ''})`, 790, 135, { size: 15, mono: true, align: 'center', color: th.text }); plot.label(ctx, 'inspect, fix, replay — and alert on depth', 790, 215, { size: 13, align: 'center', color: th.muted }); }
        else { fr.tot.forEach(([n, r], k) => { const y = 90 + k * 90, w = r.balance * 2; ctx.fillStyle = VCS.rgba(r.balance === r.expected ? GREEN : RED, 0.45); ctx.fillRect(620, y, w, 40); plot.label(ctx, `${n}: ${r.balance}`, 620, y - 8, { size: 14, weight: 800, color: th.text }); });
          plot.line(ctx, [[620 + 200, 60], [620 + 200, 340]], GREEN, 2, [6, 4]); plot.label(ctx, 'correct 100', 620 + 200, 52, { size: 12, weight: 700, align: 'center', color: GREEN }); }
        head.innerHTML = fr.kind === 'dlq' ? '<span class="ht-pill">DLQ</span>' : `<span class="ht-pill">${fr.s === 0 ? 'AT-MOST-ONCE' : fr.s === 1 ? 'AT-LEAST-ONCE' : 'IDEMPOTENT'}</span><span class="ht-pill ${fr.n < fr.r.log.length ? 'b' : fr.r.balance === fr.r.expected ? 'g' : 'r'}">${fr.n < fr.r.log.length ? 'running…' : 'total ' + fr.r.balance}</span>`;
      } else if (fr.kind === 'part') {
        const P = [['P0 (hash(account-7))', ['a7: open', 'a7: deposit 50', 'a7: withdraw 20', 'a7: close'], BLUE], ['P1 (hash(account-9))', ['a9: open', 'a9: deposit 80', 'a9: withdraw 30'], AMBER]];
        P.forEach(([n, ev, c], k) => { const y = 80 + k * 150; plot.label(ctx, n, 30, y - 14, { size: 14, weight: 800, color: c }); ev.forEach((e, q) => { const x = 30 + q * 170; ctx.fillStyle = VCS.rgba(c, 0.15); ctx.fillRect(x, y, 150, 50); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, 150, 50); plot.label(ctx, e, x + 75, y + 30, { size: 13, align: 'center', color: th.text }); if (q) plot.arrow(ctx, x - 20, y + 25, x, y + 25, c, { w: 1.5 }); }); plot.label(ctx, `consumer ${k + 1} reads in order →`, 760, y + 30, { size: 13, weight: 700, color: c }); });
        plot.label(ctx, 'no order is promised between P0 and P1 — only within each', 500, 410, { size: 14, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">ORDERING</span>';
      } else {
        const box = (x, y, w, h, a, b, c) => { ctx.fillStyle = VCS.rgba(c, 0.12); ctx.fillRect(x, y, w, h); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); plot.label(ctx, a, x + w / 2, y + h / 2 - 2, { size: 15, weight: 800, align: 'center', color: th.text }); plot.label(ctx, b, x + w / 2, y + h / 2 + 20, { size: 12, align: 'center', color: th.muted }); };
        ctx.strokeStyle = BLUE; ctx.setLineDash([6, 4]); ctx.strokeRect(20, 60, 330, 250); ctx.setLineDash([]); plot.label(ctx, 'one database transaction', 185, 50, { size: 13, weight: 700, align: 'center', color: BLUE });
        box(40, 90, 290, 80, 'UPDATE orders', 'status = paid', BLUE); box(40, 200, 290, 80, 'INSERT outbox', 'OrderPaid #812', BLUE);
        box(420, 200, 180, 80, 'Relay / CDC', 'publish, mark sent', PURPLE); box(660, 200, 140, 80, 'Topic', 'OrderPaid', AMBER); box(850, 130, 130, 70, 'Email', 'dedupe #812', GREEN); box(850, 250, 130, 70, 'Billing', 'dedupe #812', GREEN);
        plot.arrow(ctx, 330, 240, 420, 240, PURPLE, { w: 2 }); plot.arrow(ctx, 600, 240, 660, 240, PURPLE, { w: 2 }); plot.arrow(ctx, 800, 230, 850, 170, AMBER, { w: 2 }); plot.arrow(ctx, 800, 250, 850, 285, AMBER, { w: 2 });
        plot.label(ctx, 'commit both or neither → no lost events; relay may resend → consumers stay idempotent', 500, 380, { size: 14, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">OUTBOX</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'maximum receive count before DLQ', 1, 5, 1, MAXR, v => { MAXR = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
