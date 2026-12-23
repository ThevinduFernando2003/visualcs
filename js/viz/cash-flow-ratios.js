/* VisualCS simulation — cash flows and ratios: profit vs cash, the indirect-method waterfall, the direct method, the three activities reconciling cash, profitability and liquidity ratios, and the cash conversion cycle with gearing (all computed by VCS.cashflow) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cash-flow-ratios', function (kit) {
    const CF = VCS.cashflow, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Statement of cash flows and ratio analysis');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let rec = 5500; const k = v => (v < 0 ? '−' : '') + Math.abs(+v.toFixed(0)).toLocaleString('en'), pct = v => (100 * v).toFixed(1) + ' %';
    function sync() { CF.CLOSE.receivables = rec; CF.CLOSE.cash = 0; const cf = CF.cashFlow(); CF.CLOSE.cash = cf.closing; return cf; }
    function waterfall(ctx, items, x0, y0, w, h, lo, hi, totals) {
      const th = plot.theme(), n = items.length, bw = w / n, Y = v => y0 + h - (v - lo) / (hi - lo) * h; let level = 0;
      plot.line(ctx, [[x0, Y(0)], [x0 + w, Y(0)]], th.axis, 1);
      items.forEach(([nm, v], i) => { const tot = totals.includes(i), a = tot ? 0 : level, b = tot ? v : level + v; ctx.save(); ctx.fillStyle = VCS.rgba(tot ? PURPLE : v >= 0 ? GREEN : RED, 0.75); ctx.fillRect(x0 + i * bw + 4, Y(Math.max(a, b)), bw - 8, Math.max(1.5, Math.abs(Y(a) - Y(b)))); ctx.restore(); level = tot ? v : b; plot.label(ctx, k(v), x0 + i * bw + bw / 2, Y(Math.max(a, b)) - 4, { size: 10, weight: 800, align: 'center' }); plot.label(ctx, nm, x0 + i * bw + bw / 2, y0 + h + 14 + (i % 2) * 13, { size: 9.5, align: 'center', color: th.muted }); });
    }
    function build() {
      return [
        { s: 0, ph: 'pvc', t: 'Profit after tax vs change in cash', x: 'Delta earned 7.0 million of profit but its cash rose by less. Profit includes non-cash items and ignores cash tied up in inventory and spent on equipment, loans raised and dividends paid.' },
        { s: 1, ph: 'ind', t: 'Indirect method: from profit to operating cash', x: 'Start with profit before tax, add back depreciation, the loss on disposal and interest, then adjust for working capital and deduct the interest and tax actually paid.' },
        { s: 2, ph: 'dir', t: 'Direct method: cash in from customers, cash out to suppliers and staff', x: 'Receipts = revenue adjusted for the change in receivables; payments = cost of sales and expenses adjusted for inventory and payables. The difference equals the indirect method’s cash generated.' },
        { s: 3, ph: 'acts', t: 'Operating, investing and financing reconcile cash', x: 'Operating cash funds most of the new equipment; borrowing and a share issue cover the rest and the dividend. The net change takes cash from its opening to its closing balance.' },
        { s: 4, ph: 'prof', t: 'Profitability and liquidity ratios', x: 'Margins and returns show how well Delta earns; current and quick ratios show it can comfortably pay short-term obligations.' },
        { s: 5, ph: 'eff', t: 'Working-capital cycle and gearing', x: 'Cash is tied up while inventory waits to be sold and customers take time to pay, offset by credit from suppliers. Gearing and interest cover show financing risk.', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), cf = sync(), r = CF.ratios();
      head.innerHTML = `<span class="ht-pill">closing receivables ${k(rec)}</span><span class="ht-pill g">CFO ${k(cf.cfo)}</span><span class="ht-pill b">cash ${k(cf.opening)} → ${k(cf.closing)}</span><span class="ht-pill">quick ratio ${r.quick.toFixed(2)}</span>`;
      if (fr.ph === 'pvc') { waterfall(ctx, [['profit after tax', cf.pat], ['depreciation + loss', 2200], ['working capital', cf.wc.reduce((s, w) => s + w[1], 0)], ['tax/interest timing', -(cf.taxPaid - 2300) - (cf.intPaid - 500)], ['investing', cf.cfi], ['financing', cf.cff], ['change in cash', cf.net]], 60, 40, 880, 290, -9000, 11000, [0, 6]); calc.textContent = `${k(cf.pat)} profit → ${k(cf.net)} change in cash`; return; }
      if (fr.ph === 'ind') { waterfall(ctx, [...cf.adj.map(([n, v]) => [n.replace('Profit before tax', 'PBT'), v]), ['before WC', cf.opBefore], ...cf.wc.map(([n, v]) => [n.replace('Increase in ', '↑ ').replace('Decrease in ', '↓ '), v]), ['generated', cf.generated], ['interest paid', -cf.intPaid], ['tax paid', -cf.taxPaid], ['CFO', cf.cfo]], 50, 40, 900, 290, -3000, 14000, [4, 8, 11]); calc.textContent = `cash generated ${k(cf.generated)} − interest ${k(cf.intPaid)} − tax ${k(cf.taxPaid)} = ${k(cf.cfo)}`; return; }
      if (fr.ph === 'dir') {
        const rows = [['Direct method', 'Rs. ’000'], ['Revenue', k(CF.PL.revenue)], [`+ decrease in receivables (${k(CF.OPEN.receivables)} → ${k(rec)})`, k(CF.OPEN.receivables - rec)], ['Receipts from customers', k(cf.receipts)], ['Cost of sales + expenses', k(-(CF.PL.cogs + CF.PL.opex))], ['+ increase in inventory', k(-(CF.CLOSE.inventory - CF.OPEN.inventory))], ['− increase in payables', k(CF.CLOSE.payables - CF.OPEN.payables)], ['Payments to suppliers and staff', k(-cf.payments)], ['Cash generated from operations', k(cf.receipts - cf.payments)]];
        plot.table(ctx, 120, 20, rows, { colW: [520, 160], rowH: 37, head: true, size: 13, fill: r2 => (r2 === 3 || r2 === 7 ? VCS.rgba(BLUE, 0.1) : r2 === 8 ? VCS.rgba(GREEN, 0.18) : null) });
        calc.textContent = `direct ${k(cf.receipts - cf.payments)} = indirect ${k(cf.generated)}`; return;
      }
      if (fr.ph === 'acts') { waterfall(ctx, [['opening cash', cf.opening], ['operating', cf.cfo], ['PPE bought', -cf.purchases], ['disposal proceeds', 800], ['loan raised', cf.loanRaised], ['shares issued', cf.sharesIssued], ['dividends', -2500], ['closing cash', cf.closing]], 60, 40, 880, 290, 0, 14000, [0, 7]); calc.textContent = `CFO ${k(cf.cfo)} + CFI ${k(cf.cfi)} + CFF ${k(cf.cff)} = ${k(cf.net)}`; return; }
      if (fr.ph === 'prof') {
        const items = [['Gross margin', r.gp, 1, pct], ['Net margin', r.np, 1, pct], ['ROCE', r.roce, 1, pct], ['ROE', r.roe, 1, pct], ['Current ratio', r.current, 4, v => v.toFixed(2)], ['Quick ratio', r.quick, 4, v => v.toFixed(2)]];
        items.forEach(([n, v, mx, fmt], q) => { const y = 40 + q * 56; plot.label(ctx, n, 60, y + 18, { size: 14, weight: 800 }); ctx.save(); ctx.fillStyle = VCS.rgba(GREY, 0.2); ctx.fillRect(240, y, 500, 26); ctx.fillStyle = VCS.rgba(q < 4 ? BLUE : GREEN, 0.75); ctx.fillRect(240, y, Math.min(1, v / mx) * 500, 26); ctx.restore(); plot.label(ctx, fmt(v), 760, y + 18, { size: 14, weight: 800, mono: true }); });
        plot.label(ctx, `EBIT ${k(r.ebit)} · equity ${k(r.eqClose)} · CA ${k(r.ca)} · CL ${k(r.cl)}`, 60, 385, { size: 12, color: th.muted });
        calc.textContent = 'ROCE = EBIT/(equity + loan) · quick = (CA − inventory)/CL'; return;
      }
      const X = d => 80 + d * 7; plot.label(ctx, 'cash conversion cycle (days)', 80, 40, { size: 13, weight: 800 });
      [['inventory days', 0, r.invDays, AMBER, 70], ['receivable days', r.invDays, r.invDays + r.recDays, BLUE, 110], ['payable days', 0, r.payDays, RED, 150], ['cash conversion cycle', r.payDays, r.invDays + r.recDays, PURPLE, 190]].forEach(([n, a, b, col, y]) => { ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.75); ctx.fillRect(X(a), y, X(b) - X(a), 26); ctx.restore(); plot.label(ctx, `${n}: ${(b - a).toFixed(1)}`, X(b) + 8, y + 18, { size: 12, weight: 800, color: col }); });
      const g = r.gearing, cx = 300, cy = 310; ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.7); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 70, -Math.PI / 2 + 2 * Math.PI * g, 1.5 * Math.PI); ctx.fill(); ctx.fillStyle = VCS.rgba(RED, 0.75); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 70, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * g); ctx.fill(); ctx.restore();
      plot.label(ctx, `gearing ${pct(g)} debt`, 400, 300, { size: 14, weight: 800, color: RED }); plot.label(ctx, `interest cover ${r.cover.toFixed(1)}×`, 400, 326, { size: 14, weight: 800 }); plot.label(ctx, `EPS Rs. ${r.eps.toFixed(2)}`, 400, 352, { size: 14, weight: 800 });
      calc.textContent = `CCC = ${r.invDays.toFixed(1)} + ${r.recDays.toFixed(1)} − ${r.payDays.toFixed(1)} = ${r.ccc.toFixed(1)} days`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'closing trade receivables (Rs. ’000)', 3000, 9000, 250, rec, v => { rec = v; kit.rerender(); }, v => k(v));
    return { frames: build(), render };
  });
})();
