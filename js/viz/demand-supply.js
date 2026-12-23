/* VisualCS simulation — demand and supply: fitting the market from its table, equilibrium with surplus triangles, demand shifts, a support price and a ceiling with deadweight loss, a per-unit tax wedge, and elasticity and total revenue along the demand curve (all computed by VCS.market) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('demand-supply', function (kit) {
    const M = VCS.market, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Demand and supply, surplus, price controls, taxes and elasticity');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let shift = 0; const m = M.M0, r = v => (+v.toFixed(1)).toLocaleString('en');
    const b = { x0: 70, y0: 25, w: 440, h: 330 }, X = q => b.x0 + q / 400 * b.w, Y = p => b.y0 + b.h - p / 120 * b.h;
    function axes(ctx) { const th = plot.theme(); plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1.2); plot.line(ctx, [[b.x0, b.y0], [b.x0, b.y0 + b.h]], th.axis, 1.2); [0, 100, 200, 300, 400].forEach(q => plot.label(ctx, String(q), X(q), b.y0 + b.h + 14, { size: 10, align: 'center', color: th.muted })); [0, 20, 40, 60, 80, 100, 120].forEach(p => plot.label(ctx, String(p), b.x0 - 6, Y(p) + 4, { size: 10, align: 'right', color: th.muted })); plot.label(ctx, 'quantity', b.x0 + b.w, b.y0 + b.h + 30, { size: 12, weight: 800, align: 'right' }); plot.label(ctx, 'price', b.x0, b.y0 - 8, { size: 12, weight: 800 }); }
    const lines = (ctx, sh = 0, tax = 0) => { plot.line(ctx, [[X(0), Y(m.a + sh)], [X((m.a + sh) / m.b), Y(0)]].map(p => [Math.min(p[0], b.x0 + b.w), p[1]]), BLUE, 2.8); plot.line(ctx, [[X(0), Y(m.c)], [X(400), Y(m.c + m.d * 400)]], RED, 2.8); if (tax) plot.line(ctx, [[X(0), Y(m.c + tax)], [X(400), Y(m.c + tax + m.d * 400)]], VCS.rgba(RED, 0.6), 2, [6, 4]); plot.label(ctx, 'D', X(Math.min(390, (m.a + sh - 8) / m.b)), Y(8) - 6, { size: 14, weight: 800, color: BLUE }); plot.label(ctx, 'S', X(360), Y(m.c + m.d * 360) - 8, { size: 14, weight: 800, color: RED }); };
    const tri = (ctx, pts, col) => { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); pts.forEach(([q, p], k) => (k ? ctx.lineTo(X(q), Y(p)) : ctx.moveTo(X(q), Y(p)))); ctx.closePath(); ctx.fill(); ctx.restore(); };
    const dot = (ctx, q, p, col) => { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(q), Y(p), 6, 0, 7); ctx.fill(); ctx.restore(); };
    const side = (ctx, ls, col) => ls.forEach((s, q) => plot.label(ctx, s, 570, 50 + q * 27, { size: 13.5, weight: q ? 600 : 800, mono: q > 0, color: q ? plot.theme().text : col }));
    function build() {
      return [
        { s: 0, ph: 'fit', t: 'Demand and supply from the price table', x: 'Each 20-rupee step changes quantity demanded by −80 and quantity supplied by +80, so the inverse curves have slopes −0.25 and +0.25.' },
        { s: 1, ph: 'eq', t: 'Equilibrium and surplus', x: 'The curves cross at Q = 160, P = 60. Blue: consumer surplus (what buyers would have paid above 60). Red: producer surplus (price above sellers’ costs).' },
        { s: 2, ph: 'shift', t: `Demand shift of ${shift >= 0 ? '+' : ''}${shift}`, x: 'Higher incomes or a fall in the price of a complement shift demand right: price and quantity both rise. Use the slider to shift demand.' },
        { s: 3, ph: 'floor', t: 'Support price 80: surplus and deadweight loss', x: 'Sellers offer 240 but buyers take 80. Only 80 units trade; the grey triangle is the deadweight loss — trades worth more to buyers than they cost sellers that no longer happen.' },
        { s: 3, ph: 'ceil', t: 'Price ceiling 40: shortage and deadweight loss', x: 'Buyers want 240 but sellers supply only 80. The shortage is 160; the same deadweight loss appears because the curves are symmetric.' },
        { s: 4, ph: 'tax', t: 'A tax of 20 per unit', x: 'The tax shifts supply up by 20 (dashed). Buyers pay 70, sellers keep 50 — the burden is split equally because the slopes are equal. Green: tax revenue 2 400; grey: deadweight loss 400.' },
        { s: 5, ph: 'el', t: 'Elasticity and total revenue', x: 'Along the demand line |PED| falls from ∞ to 0. Revenue P × Q rises while demand is elastic and falls once it is inelastic; it peaks where |PED| = 1, at P = 50.', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), e = M.equilibrium();
      head.innerHTML = `<span class="ht-pill">P_d = 100 − 0.25Q</span><span class="ht-pill r">P_s = 20 + 0.25Q</span><span class="ht-pill g">Q* = 160, P* = 60</span><span class="ht-pill b">demand shift ${shift}</span>`;
      axes(ctx);
      if (fr.ph === 'fit') { lines(ctx); M.TABLE.forEach(([p, qd, qs]) => { if (qd >= 0) dot(ctx, qd, p, BLUE); if (qs >= 0) dot(ctx, qs, p, RED); }); plot.table(ctx, 570, 40, [['P', 'Qd', 'Qs'], ...M.TABLE.map(rw => rw.map(String))], { colW: [80, 90, 90], rowH: 32, head: true, size: 13 }); calc.textContent = 'slopes: demand 20/(−80) = −0.25, supply 20/80 = 0.25 → P_d = 100 − 0.25Q, P_s = 20 + 0.25Q'; return; }
      if (fr.ph === 'eq' || fr.ph === 'shift') {
        const sh = fr.ph === 'shift' ? shift : 0, q = M.equilibrium(m, sh); tri(ctx, [[0, m.a + sh], [q.Q, q.P], [0, q.P]], VCS.rgba(BLUE, 0.2)); tri(ctx, [[0, q.P], [q.Q, q.P], [0, m.c]], VCS.rgba(RED, 0.2)); if (sh) { plot.line(ctx, [[X(0), Y(m.a)], [X(m.a / m.b), Y(0)]], VCS.rgba(BLUE, 0.35), 2, [5, 4]); dot(ctx, 160, 60, GREY); } lines(ctx, sh); dot(ctx, q.Q, q.P, PURPLE);
        plot.line(ctx, [[X(0), Y(q.P)], [X(q.Q), Y(q.P)], [X(q.Q), Y(0)]], GREY, 1, [4, 3]);
        side(ctx, ['Equilibrium', `Q = ${r(q.Q)}, P = ${r(q.P)}`, `consumer surplus ${r(q.CS)}`, `producer surplus ${r(q.PS)}`, `total ${r(q.CS + q.PS)}`], PURPLE);
        calc.textContent = `100 + ${sh} − 0.25Q = 20 + 0.25Q → Q = ${r(q.Q)}`; return;
      }
      if (fr.ph === 'floor' || fr.ph === 'ceil') {
        const p0 = fr.ph === 'floor' ? 80 : 40, c = M.control(p0); tri(ctx, [[c.Q, m.a - m.b * c.Q], [160, 60], [c.Q, m.c + m.d * c.Q]], VCS.rgba(GREY, 0.45)); lines(ctx); plot.line(ctx, [[X(0), Y(p0)], [X(400), Y(p0)]], AMBER, 2.6);
        plot.line(ctx, [[X(c.Qd), Y(p0)], [X(c.Qd), Y(0)]], BLUE, 1, [4, 3]); plot.line(ctx, [[X(c.Qs), Y(p0)], [X(c.Qs), Y(0)]], RED, 1, [4, 3]); plot.label(ctx, fr.ph === 'floor' ? `surplus ${r(c.gap)}` : `shortage ${r(-c.gap)}`, X((c.Qd + c.Qs) / 2), Y(p0) - 8, { size: 12, weight: 800, align: 'center', color: AMBER, bg: th.surface });
        side(ctx, [fr.ph === 'floor' ? 'Price floor 80' : 'Price ceiling 40', `Qd = ${r(c.Qd)}, Qs = ${r(c.Qs)}`, `traded ${r(c.Q)}`, `CS ${r(c.CS)} (was 3 200)`, `PS ${r(c.PS)} (was 3 200)`, `DWL ${r(c.DWL)}`], AMBER);
        calc.textContent = `DWL = ½ × (160 − 80) × (80 − 40) = ${r(c.DWL)}`; return;
      }
      if (fr.ph === 'tax') {
        const q = M.equilibrium(m, 0, 20); ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.25); ctx.fillRect(X(0), Y(q.Pc), X(q.Q) - X(0), Y(q.Pp) - Y(q.Pc)); ctx.restore(); tri(ctx, [[q.Q, q.Pc], [160, 60], [q.Q, q.Pp]], VCS.rgba(GREY, 0.45)); lines(ctx, 0, 20);
        [[q.Pc, BLUE, 'buyers pay'], [q.Pp, RED, 'sellers get']].forEach(([p, col, l]) => { plot.line(ctx, [[X(0), Y(p)], [X(q.Q), Y(p)]], col, 1.4, [4, 3]); plot.label(ctx, `${l} ${p}`, X(4), Y(p) - 4, { size: 11, weight: 800, color: col, bg: th.surface }); });
        side(ctx, ['Per-unit tax t = 20', `Q falls 160 → ${r(q.Q)}`, `buyers: 60 → ${r(q.Pc)} (+10)`, `sellers: 60 → ${r(q.Pp)} (−10)`, `revenue ${r(q.rev)}`, `DWL ½ × 40 × 20 = 400`], GREEN);
        calc.textContent = '100 − 0.25Q = 20 + 20 + 0.25Q → Q = 120; burden split by relative slopes (here equal)'; return;
      }
      lines(ctx); [80, 60, 50, 40, 20].forEach(p => { const q = (m.a - p) / m.b; dot(ctx, q, p, Math.abs(M.ped(p)) > 1.001 ? AMBER : Math.abs(M.ped(p)) < 0.999 ? PURPLE : GREEN); plot.label(ctx, `|PED| ${Math.abs(M.ped(p)).toFixed(2)}`, X(q) + 9, Y(p) - 6, { size: 11, weight: 800, bg: th.surface }); });
      const g = { x0: 580, y0: 60, w: 380, h: 280 }, GX = p => g.x0 + p / 100 * g.w, GY = v => g.y0 + g.h - v / 10500 * g.h; plot.line(ctx, [[g.x0, g.y0 + g.h], [g.x0 + g.w, g.y0 + g.h]], th.axis, 1); plot.line(ctx, [...Array(101)].map((_, k) => [GX(k), GY(M.tr(k))]), GREEN, 2.6); ctx.save(); ctx.fillStyle = GREEN; ctx.beginPath(); ctx.arc(GX(50), GY(M.tr(50)), 6, 0, 7); ctx.fill(); ctx.restore();
      plot.label(ctx, 'total revenue vs price', g.x0, g.y0 - 8, { size: 12, weight: 800, color: GREEN }); [0, 50, 100].forEach(p => plot.label(ctx, String(p), GX(p), g.y0 + g.h + 14, { size: 10, align: 'center', color: th.muted })); plot.label(ctx, 'max 10 000 at P = 50', GX(52), GY(M.tr(50)) - 10, { size: 11, weight: 800, color: GREEN });
      calc.textContent = `PED = −4P/(400 − 4P): at 60 → ${M.ped(60).toFixed(2)} (elastic), at 40 → ${M.ped(40).toFixed(2)} (inelastic)`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'demand shift (price intercept)', -30, 30, 5, shift, v => { shift = v; kit.setFrames(build(), true); }, v => (v >= 0 ? '+' : '') + v);
    return { frames: build(), render };
  });
})();
