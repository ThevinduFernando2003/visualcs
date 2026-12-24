/* VisualCS simulation — inventory models: the EOQ sawtooth for a chosen order quantity (slider: Q) and its ordering / holding / total cost curves with the EOQ marked, quantity-discount cost curves by price band with candidate quantities, the backorder and production-batch sawtooths, safety stock and reorder level against a normal lead-time demand, and the newsvendor cumulative distribution against the critical ratio with expected profit; from VCS.aor */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('inventory-models', function (kit) {
    const A = VCS.aor, D = A.DATA, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Inventory models');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    const e = D.eoq, qStar = A.eoq(e.D, e.S, e.H);
    let Q = 450;
    function axes(ctx, L, R, T, B, th) { plot.line(ctx, [[L, B], [R, B]], th.muted, 1); plot.line(ctx, [[L, T], [L, B]], th.muted, 1); }
    function build() {
      const f = [], c = A.invCost(e.D, e.S, e.H, Q), cs = A.invCost(e.D, e.S, e.H, qStar), ds = A.discounts(D.disc.D, D.disc.S, D.disc.i, D.disc.breaks), sh = A.eoqShort(D.short.D, D.short.S, D.short.H, D.short.B), eb = A.ebq(D.ebq.D, D.ebq.S, D.ebq.H, D.ebq.P), ss = A.safety(300, 0.95), nb = A.newsvendor(D.bread);
      f.push({ s: 0, saw: true, t: `Order Q = ${Q}: ${(e.D / Q).toFixed(1)} orders a year, one every ${(365 * Q / e.D).toFixed(1)} days; average stock Q/2 = ${Q / 2}.`, x: 'Stock falls at the demand rate and jumps back by Q when an order arrives.' });
      f.push({ s: 1, cost: true, c, cs, t: `Q = ${Q}: ordering ${c.order.toFixed(0)} + holding ${c.hold.toFixed(0)} = ${c.total.toFixed(0)}. EOQ = ${qStar} with ${cs.order} + ${cs.hold} = ${cs.total} (${((c.total / cs.total - 1) * 100).toFixed(1)}% more at your Q).`, x: 'The total-cost curve is flat near the EOQ, where ordering cost = holding cost.' });
      f.push({ s: 2, disc: ds, t: `Price breaks: ${ds.rows.map(r => `Rs ${r.price} → Q ${r.Q.toFixed(0)}, TC ${r.total.toFixed(0)}`).join(' · ')} → best Q = ${ds.best.Q}.`, x: 'Each band has its own curve; only quantities inside the band are allowed. Purchase cost dominates.' });
      f.push({ s: 3, short: sh, eb, t: `Backorders: Q = ${sh.Q.toFixed(1)}, I_max = ${sh.Imax.toFixed(1)}, max shortage ${sh.Smax.toFixed(1)}. Production batch: EBQ = ${eb.Q.toFixed(0)}, I_max = ${eb.Imax.toFixed(0)}.`, x: 'Left: stock dips below zero (orders wait). Right: stock builds at rate P − D during the run.' });
      f.push({ s: 4, ss, t: `Lead-time demand ~ N(2000, 300²). 95% service: z = ${ss.z.toFixed(3)}, safety stock ${ss.ss.toFixed(1)}, reorder level ${(2000 + ss.ss).toFixed(1)}.`, x: 'Reorder when stock falls to the ROL; the shaded tail is the 5% chance of a stockout in a cycle.' });
      f.push({ s: 5, nb, t: `Bread: c_u = 3, c_o = 4 → critical ratio ${nb.cr.toFixed(4)}. First cumulative ≥ CR is at ${nb.Q} → order ${nb.Q}.`, x: 'The expected-profit bars peak at the same quantity.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.saw) {
        const L = 70, R = 940, T = 40, B = 360, X = t => L + t / 365 * (R - L), Y = v => B - v / 900 * (B - T), cyc = 365 * Q / e.D, pts = [];
        for (let t0 = 0; t0 < 365; t0 += cyc) { pts.push([X(t0), Y(Q)]); pts.push([X(Math.min(365, t0 + cyc)), Y(Q * Math.max(0, 1 - (Math.min(365, t0 + cyc) - t0) / cyc))]); }
        axes(ctx, L, R, T, B, th); plot.line(ctx, pts, BLUE, 2.5); plot.line(ctx, [[L, Y(Q / 2)], [R, Y(Q / 2)]], AMBER, 2, [6, 4]); plot.label(ctx, `average Q/2 = ${Q / 2}`, R, Y(Q / 2) - 8, { size: 13, weight: 800, align: 'right', color: AMBER });
        [0, 300, 600, 900].forEach(v => plot.label(ctx, String(v), L - 8, Y(v) + 4, { size: 11, align: 'right', color: th.muted })); plot.label(ctx, 'days →', R, B + 20, { size: 12, align: 'right', color: th.muted });
        head.innerHTML = `<span class="ht-pill">SAWTOOTH</span><span class="ht-pill b">Q = ${Q}</span><span class="ht-pill g">EOQ ${qStar}</span>`;
      } else if (fr.cost) {
        const L = 70, R = 940, T = 40, B = 360, X = q => L + (q - 50) / 950 * (R - L), Y = v => B - v / 30000 * (B - T), qs = Array.from({ length: 96 }, (_, k) => 50 + k * 10);
        axes(ctx, L, R, T, B, th);
        [['ordering D·S/Q', q => e.D * e.S / q, BLUE], ['holding Q·H/2', q => q * e.H / 2, AMBER], ['total', q => e.D * e.S / q + q * e.H / 2, PURPLE]].forEach(([n, fn, col], k) => { plot.line(ctx, qs.map(q => [X(q), Y(Math.min(30000, fn(q)))]), col, k === 2 ? 3.5 : 2); plot.label(ctx, n, 800, 60 + k * 20, { size: 13, weight: 800, color: col }); });
        plot.line(ctx, [[X(qStar), T], [X(qStar), B]], GREEN, 1.5, [5, 4]); plot.label(ctx, `EOQ ${qStar}: TC ${fr.cs.total}`, X(qStar) + 6, Y(fr.cs.total) - 12, { size: 13, weight: 800, color: GREEN, bg: th.bg });
        plot.circle(ctx, X(Q), Y(fr.c.total), 8, RED, { fill: RED }); plot.label(ctx, `your Q ${Q}: ${fr.c.total.toFixed(0)}`, X(Q) + 10, Y(fr.c.total) + 22, { size: 13, weight: 800, color: RED, bg: th.bg });
        [200, 400, 600, 800, 1000].forEach(q => plot.label(ctx, String(q), X(q), B + 18, { size: 11, align: 'center', color: th.muted })); plot.label(ctx, 'order quantity Q', (L + R) / 2, B + 38, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">COST CURVE</span><span class="ht-pill b">Q = ${Q}</span><span class="ht-pill g">TC* ${fr.cs.total}</span>`;
      } else if (fr.disc) {
        const dd = D.disc, L = 90, R = 940, T = 40, B = 360, X = q => L + q / 6000 * (R - L), Y = v => B - (v - 40000) / 100000 * (B - T), cols = [RED, AMBER, GREEN];
        axes(ctx, L, R, T, B, th);
        fr.disc.rows.forEach((r, k) => { const lo = Math.max(200, r.min), hi = k + 1 < fr.disc.rows.length ? fr.disc.rows[k + 1].min : 6000, tc = q => A.invCost(dd.D, dd.S, r.H, q, r.price).total, qs = Array.from({ length: 40 }, (_, j) => 200 + j * 150);
          plot.line(ctx, qs.map(q => [X(q), Y(tc(q))]), VCS.rgba(cols[k], 0.25), 1.5, [4, 4]); plot.line(ctx, qs.filter(q => q >= lo && q <= hi).map(q => [X(q), Y(tc(q))]), cols[k], 3.5);
          plot.circle(ctx, X(r.Q), Y(r.total), 7, cols[k], { fill: cols[k] }); plot.label(ctx, `Rs ${r.price}: Q ${r.Q.toFixed(0)}, ${r.total.toFixed(0)}`, X(r.Q) + 10, Y(r.total) - 10, { size: 12, weight: 800, color: cols[k], bg: th.bg }); });
        [2000, 4000].forEach(q => { plot.line(ctx, [[X(q), T], [X(q), B]], VCS.rgba(th.muted, 0.5), 1, [3, 3]); plot.label(ctx, `break ${q}`, X(q), B + 18, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, `best: Q = ${fr.disc.best.Q} at Rs ${fr.disc.best.price}`, R, T + 10, { size: 15, weight: 800, align: 'right', color: GREEN });
        head.innerHTML = '<span class="ht-pill">DISCOUNTS</span><span class="ht-pill b">3 price bands</span><span class="ht-pill g">compare total cost</span>';
      } else if (fr.short) {
        const sh = fr.short, eb = fr.eb, B0 = 230;
        [[40, 'Backorder model (D 7200, B 2000)', sh.Q, sh.Imax, -sh.Smax], [520, 'Production batch (P 35000, D 14000)', eb.Q, eb.Imax, 0]].forEach(([x0, title, q, top, bot], k) => {
          const W = 420, Y = v => B0 - v / (k ? 2600 : 220) * 160; plot.line(ctx, [[x0, Y(0)], [x0 + W, Y(0)]], th.muted, 1);
          const pts = []; for (let c = 0; c < 3; c++) { const xs = x0 + c * W / 3, w = W / 3; if (k === 0) { pts.push([xs, Y(top)], [xs + w, Y(bot)]); } else { const run = w * (eb.run / eb.cycle); pts.push([xs, Y(0)], [xs + run, Y(top)], [xs + w, Y(0)]); } }
          plot.line(ctx, pts, k ? AMBER : BLUE, 2.5); plot.label(ctx, title, x0, 40, { size: 13, weight: 800, color: k ? AMBER : BLUE });
          plot.label(ctx, `I_max ${top.toFixed(0)}`, x0 + 4, Y(top) - 8, { size: 12, weight: 700, color: GREEN }); if (k === 0) plot.label(ctx, `shortage ${(-bot).toFixed(0)}`, x0 + W / 3 - 4, Y(bot) + 18, { size: 12, weight: 700, align: 'right', color: RED });
          plot.label(ctx, `Q* = ${q.toFixed(0)}`, x0 + W, 390, { size: 15, weight: 800, align: 'right', color: PURPLE }); });
        head.innerHTML = '<span class="ht-pill">VARIANTS</span><span class="ht-pill b">backorders</span><span class="ht-pill g">production rate</span>';
      } else if (fr.ss) {
        const L = 80, R = 940, T = 60, B = 360, mu = 2000, sd = 300, X = v => L + (v - 1000) / 2000 * (R - L), pdf = v => Math.exp(-0.5 * ((v - mu) / sd) ** 2), Y = v => B - v * (B - T), rol = mu + fr.ss.ss, xs = Array.from({ length: 201 }, (_, k) => 1000 + k * 10);
        ctx.save(); ctx.beginPath(); ctx.moveTo(X(rol), B); xs.filter(v => v >= rol).forEach(v => ctx.lineTo(X(v), Y(pdf(v)))); ctx.lineTo(X(3000), B); ctx.closePath(); ctx.fillStyle = VCS.rgba(RED, 0.3); ctx.fill(); ctx.restore();
        plot.line(ctx, xs.map(v => [X(v), Y(pdf(v))]), BLUE, 3); plot.line(ctx, [[L, B], [R, B]], th.muted, 1);
        plot.line(ctx, [[X(mu), T], [X(mu), B]], th.muted, 1.5, [4, 4]); plot.line(ctx, [[X(rol), T - 20], [X(rol), B]], GREEN, 2.5);
        plot.label(ctx, 'μ_L = 2000', X(mu), T - 8, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, `ROL = ${rol.toFixed(0)}`, X(rol) + 6, T - 24, { size: 14, weight: 800, color: GREEN });
        plot.arrow(ctx, X(mu), T + 40, X(rol), T + 40, PURPLE, { w: 2, label: `SS = zσ = ${fr.ss.ss.toFixed(0)}` }); plot.label(ctx, '5% stockout risk', X(rol) + 30, B - 30, { size: 13, weight: 800, color: RED });
        [1000, 1500, 2000, 2500, 3000].forEach(v => plot.label(ctx, String(v), X(v), B + 18, { size: 11, align: 'center', color: th.muted })); plot.label(ctx, 'demand during lead time', (L + R) / 2, B + 38, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">SAFETY STOCK</span><span class="ht-pill b">z = ${fr.ss.z.toFixed(3)}</span><span class="ht-pill g">95% service</span>`;
      } else if (fr.nb) {
        const nb = fr.nb, vals = D.bread.vals, L = 80, R = 940, T = 50, B = 220, w = (R - L) / vals.length, P0 = 400, maxP = Math.max(...nb.profit.map(p => p[1]));
        vals.forEach((v, k) => { const x = L + k * w, c = nb.cum[k], sel = v === nb.Q; ctx.save(); ctx.fillStyle = VCS.rgba(sel ? GREEN : BLUE, sel ? 0.7 : 0.4); ctx.fillRect(x + 6, B - c * (B - T), w - 12, c * (B - T)); ctx.restore(); plot.label(ctx, c.toFixed(2), x + w / 2, B - c * (B - T) - 6, { size: 11, weight: 700, align: 'center' });
          const p = nb.profit[k][1], h = (p - 55) / (maxP - 55) * 130; ctx.save(); ctx.fillStyle = VCS.rgba(sel ? GREEN : AMBER, sel ? 0.75 : 0.45); ctx.fillRect(x + 6, P0 - h, w - 12, h); ctx.restore(); plot.label(ctx, p.toFixed(1), x + w / 2, P0 - h - 6, { size: 10, align: 'center', color: th.muted }); plot.label(ctx, String(v), x + w / 2, P0 + 16, { size: 12, weight: 700, align: 'center' }); });
        plot.line(ctx, [[L, B - nb.cr * (B - T)], [R, B - nb.cr * (B - T)]], RED, 2, [6, 4]); plot.label(ctx, `critical ratio ${nb.cr.toFixed(3)}`, R, B - nb.cr * (B - T) - 8, { size: 13, weight: 800, align: 'right', color: RED });
        plot.label(ctx, 'cumulative P(D ≤ Q)', L, T - 14, { size: 12, weight: 700, color: BLUE }); plot.label(ctx, 'expected profit for each order quantity', L, 252, { size: 12, weight: 700, color: AMBER });
        head.innerHTML = `<span class="ht-pill">NEWSVENDOR</span><span class="ht-pill b">CR = ${nb.cr.toFixed(3)}</span><span class="ht-pill g">Q* = ${nb.Q}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'order quantity Q', 100, 900, 25, Q, v => { Q = +v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
