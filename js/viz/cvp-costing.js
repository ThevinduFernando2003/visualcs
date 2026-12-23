/* VisualCS simulation — costing and CVP: an overhead analysis sheet, service-department reapportionment, absorption rates with a job cost card and over-absorption, ABC vs a single plant-wide rate, a break-even chart with a volume slider, and marginal vs absorption profit (all computed by VCS.cvp) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cvp-costing', function (kit) {
    const V = VCS.cvp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Overhead absorption, activity-based costing and cost–volume–profit analysis');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let units = 6000; const r = v => Math.round(v).toLocaleString('en'), o = V.overheads(), c = V.cvp();
    function build() {
      return [
        { s: 1, ph: 'sheet', t: 'Overhead analysis sheet', x: 'Each overhead is shared across the four departments on its own basis — rent by floor area, depreciation by machine value, supervision by staff, power by kWh. The bottom row is each department’s primary total.' },
        { s: 2, ph: 'reapp', t: 'Reapportion service departments', x: 'Stores and Maintenance make no products, so their totals move to Machining and Assembly (Stores 50:50, Maintenance 80:20). All Rs. 300 000 now sits in the two production departments.' },
        { s: 2, ph: 'job', t: 'Absorption rates and a job cost card', x: 'Machining: Rs. 181 250 ÷ 7 250 machine hours = Rs. 25/MH. Assembly: Rs. 118 750 ÷ 9 500 labour hours = Rs. 12.50/LH. A job is charged by the hours it uses.' },
        { s: 3, ph: 'abc', t: 'Activity-based costing vs a single rate', x: 'One machine-hour rate puts overhead mostly on high-volume X. Tracing set-ups and inspections to the products that cause them moves cost to low-volume, complex Y.' },
        { s: 4, ph: 'be', t: `Break-even chart at ${r(units)} units`, x: 'Revenue rises by Rs. 50 per unit, total cost by Rs. 30 from a fixed base of Rs. 80 000. They cross at 4 000 units. Beyond it each unit adds Rs. 20 of profit; the distance to budgeted sales is the margin of safety.' },
        { s: 5, ph: 'recon', t: 'Marginal vs absorption profit', x: 'When 6 000 units are made but 5 000 sold, absorption costing carries Rs. 10 of fixed overhead in each of the 1 000 unsold units, so its profit is Rs. 10 000 higher.', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">OAR Rs. 25/MH · Rs. 12.50/LH</span><span class="ht-pill b">job cost Rs. 8 000</span><span class="ht-pill g">BEP 4 000 units</span><span class="ht-pill">profit at ${r(units)}: Rs. ${r(c.profitAt(units))}</span>`;
      if (fr.ph === 'sheet') { const rows = [['overhead', 'basis', ...V.DEPTS], ...o.rows.map(rw => [rw.n, rw.basis, ...rw.split.map(r)]), ['primary total', '', ...o.primary.map(r)]]; plot.table(ctx, 20, 30, rows, { colW: [170, 180, 150, 150, 150, 150].map(w => w * 0.98), rowH: 46, head: true, size: 12.5, fill: (q, j) => (q === rows.length - 1 ? VCS.rgba(BLUE, 0.12) : j >= 4 && q > 0 ? VCS.rgba(AMBER, 0.08) : null) }); calc.textContent = 'total 300 000 = 141 000 + 92 000 + 44 500 + 22 500'; return; }
      if (fr.ph === 'reapp') {
        const base = 320, Y = v => base - v / 200000 * 280, bar = (x, parts, lab) => { let y0 = 0; parts.forEach(([v, col]) => { ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.75); ctx.fillRect(x, Y(y0 + v), 120, Y(y0) - Y(y0 + v)); ctx.restore(); y0 += v; }); plot.label(ctx, lab, x + 60, base + 18, { size: 13, weight: 800, align: 'center' }); plot.label(ctx, r(y0), x + 60, Y(y0) - 6, { size: 12, weight: 800, align: 'center' }); };
        bar(120, [[o.primary[0], BLUE], [o.reapp.Stores[0], AMBER], [o.reapp.Maintenance[0], PURPLE]], 'Machining'); bar(320, [[o.primary[1], BLUE], [o.reapp.Stores[1], AMBER], [o.reapp.Maintenance[1], PURPLE]], 'Assembly'); bar(560, [[o.primary[2], AMBER]], 'Stores → 50:50'); bar(760, [[o.primary[3], PURPLE]], 'Maintenance → 80:20');
        plot.line(ctx, [[120, base], [880, base]], th.axis, 1); [['own overheads', BLUE], ['from Stores', AMBER], ['from Maintenance', PURPLE]].forEach(([s, col], q) => plot.label(ctx, '■ ' + s, 560, 40 + q * 22, { size: 12, weight: 800, color: col }));
        calc.textContent = `Machining ${r(o.final[0])} + Assembly ${r(o.final[1])} = 300 000`; return;
      }
      if (fr.ph === 'job') { const j = V.job(), a = V.absorption(); plot.table(ctx, 60, 30, [['Job cost card', 'Rs.'], ['Direct materials', r(j.mat)], ['Direct labour', r(j.lab)], ['Prime cost', r(j.mat + j.lab)], ['Machining overhead 20 MH × 25', r(j.ohM)], ['Assembly overhead 40 LH × 12.50', r(j.ohA)], ['Total production cost', r(j.total)]], { colW: [320, 120], rowH: 40, head: true, size: 13, fill: q => (q === 6 ? VCS.rgba(GREEN, 0.18) : q === 3 ? VCS.rgba(BLUE, 0.1) : null) }); plot.table(ctx, 560, 30, [['Machining: actual vs absorbed', 'Rs.'], ['Actual hours 7 500 × 25', r(a.absorbed)], ['Actual overhead', r(a.actualOH)], [a.over ? 'Over-absorbed' : 'Under-absorbed', r(Math.abs(a.diff))]], { colW: [280, 110], rowH: 40, head: true, size: 13, fill: q => (q === 3 ? VCS.rgba(GREEN, 0.18) : null) }); calc.textContent = 'over-absorption is credited to profit at the period end'; return; }
      if (fr.ph === 'abc') {
        const b = V.abc(), mx = 90, X0 = 160, bw = 70, Y = v => 330 - v / mx * 280; [['X traditional', b.perUnit.tradX, GREY], ['X ABC', b.perUnit.abcX, BLUE], ['Y traditional', b.perUnit.tradY, GREY], ['Y ABC', b.perUnit.abcY, RED]].forEach(([n, v, col], q) => { const x = X0 + q * 110 + (q > 1 ? 40 : 0); ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.75); ctx.fillRect(x, Y(v), bw, 330 - Y(v)); ctx.restore(); plot.label(ctx, 'Rs. ' + v.toFixed(2), x + bw / 2, Y(v) - 6, { size: 12, weight: 800, align: 'center' }); plot.label(ctx, n, x + bw / 2, 350, { size: 12, align: 'center' }); }); plot.line(ctx, [[X0 - 10, 330], [X0 + 490, 330]], th.axis, 1);
        plot.table(ctx, 690, 30, [['pool', 'rate', 'X', 'Y'], ...b.pools.map(p => [p.n, p.rate.toFixed(0), r(p.X), r(p.Y)]), ['total', '', r(b.act.X), r(b.act.Y)]], { colW: [100, 60, 70, 70], rowH: 34, head: true, size: 12 }); plot.label(ctx, 'overhead per unit', X0 - 10, 40, { size: 12, weight: 800 }); calc.textContent = 'X: 10 000 units, 20 set-ups · Y: 2 000 units, 80 set-ups — volume-based rates hide that difference'; return;
      }
      if (fr.ph === 'be') {
        const X = q => 80 + q / 10000 * 480, Y = v => 350 - v / 500000 * 310; plot.line(ctx, [[80, 350], [560, 350]], th.axis, 1); plot.line(ctx, [[80, 40], [80, 350]], th.axis, 1); [0, 2000, 4000, 6000, 8000, 10000].forEach(q => plot.label(ctx, r(q), X(q), 366, { size: 10, align: 'center', color: th.muted })); [0, 250000, 500000].forEach(v => plot.label(ctx, r(v), 74, Y(v) + 4, { size: 10, align: 'right', color: th.muted }));
        plot.line(ctx, [[X(0), Y(0)], [X(10000), Y(500000)]], GREEN, 2.8); plot.line(ctx, [[X(0), Y(80000)], [X(10000), Y(80000 + 300000)]], RED, 2.8); plot.line(ctx, [[X(0), Y(80000)], [X(10000), Y(80000)]], GREY, 1.4, [5, 4]);
        plot.label(ctx, 'revenue', X(9000), Y(450000) - 8, { size: 12, weight: 800, color: GREEN }); plot.label(ctx, 'total cost', X(9000), Y(350000) + 16, { size: 12, weight: 800, color: RED }); plot.label(ctx, 'fixed cost', X(8600), Y(80000) - 6, { size: 11, color: th.muted });
        ctx.save(); ctx.fillStyle = PURPLE; ctx.beginPath(); ctx.arc(X(c.beU), Y(c.beRev), 7, 0, 7); ctx.fill(); ctx.restore(); plot.line(ctx, [[X(units), Y(0)], [X(units), Y(units * 50)]], AMBER, 2, [5, 3]); plot.line(ctx, [[X(c.beU), 356], [X(6000), 356]], BLUE, 4);
        const pr = c.profitAt(units); [['Contribution per unit', 'Rs. 20 (40 %)'], ['Break-even', `${r(c.beU)} units = Rs. ${r(c.beRev)}`], [`At ${r(units)} units`, `profit Rs. ${r(pr)}`], ['Margin of safety (budget 6 000)', `${r(c.mos)} units (${(100 * c.mosPct).toFixed(1)} %)`], ['Target profit 60 000', `${r(c.targetU)} units`]].forEach(([a, b2], q) => { plot.label(ctx, a, 620, 60 + q * 52, { size: 13, weight: 800 }); plot.label(ctx, b2, 620, 82 + q * 52, { size: 13, mono: true, color: q === 2 ? (pr >= 0 ? GREEN : RED) : th.text }); });
        calc.textContent = `profit = 20 × ${r(units)} − 80 000 = ${r(pr)}`; return;
      }
      const m = V.marginalVsAbsorption(); plot.table(ctx, 40, 30, [['Marginal costing', 'Rs.'], ['Contribution 5 000 × 20', r(100000)], ['Fixed production overhead', '(60,000)'], ['Fixed admin overhead', '(20,000)'], ['Profit', r(m.marginal)]], { colW: [300, 120], rowH: 42, head: true, size: 13, fill: q => (q === 4 ? VCS.rgba(BLUE, 0.15) : null) });
      plot.table(ctx, 520, 30, [['Absorption costing', 'Rs.'], ['Sales 5 000 × 50', r(250000)], ['Cost of sales 5 000 × (30 + 10)', '(200,000)'], ['Fixed admin overhead', '(20,000)'], ['Profit', r(m.absorption)]], { colW: [320, 120], rowH: 42, head: true, size: 13, fill: q => (q === 4 ? VCS.rgba(GREEN, 0.15) : null) });
      plot.label(ctx, `difference ${r(m.diff)} = closing inventory ${r(m.closing)} units × fixed OAR Rs. ${m.oar}`, 40, 290, { size: 14, weight: 800, color: PURPLE });
      calc.textContent = 'fixed OAR = 60 000 ÷ 6 000 units produced = Rs. 10 per unit';
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'sales volume (units)', 0, 10000, 250, units, v => { units = v; kit.setFrames(build(), true); }, v => r(v));
    return { frames: build(), render };
  });
})();
