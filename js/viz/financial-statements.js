/* VisualCS simulation — financial statements: the accounting equation balancing transaction by transaction, a trial balance, year-end adjustments, the statement of profit or loss, the statement of financial position, and depreciation methods with a disposal account (all computed by VCS.fs) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('financial-statements', function (kit) {
    const S = VCS.fs, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Accounting equation, trial balance, adjustments and financial statements');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let inv = 5000; const k = v => (+v.toFixed(0)).toLocaleString('en');
    function build() {
      const eq = S.equation();
      return [
        ...eq.map((r, i) => ({ s: 0, ph: 'eq', i, r, t: `Transaction ${i + 1}: ${r.d}`, x: 'Each transaction changes at least two items, so assets always equal liabilities plus equity. Profit and owner investment raise equity; drawings lower it.' })),
        { s: 1, ph: 'tb', t: 'Trial balance: debits = credits', x: 'Every ledger balance is listed as a debit (assets, expenses, drawings) or a credit (capital, liabilities, income). Equal totals confirm the arithmetic of double entry.' },
        { s: 2, ph: 'adj', t: 'Year-end adjustments', x: 'Match income and expenses to the year: closing inventory, depreciation, accrued electricity and interest, prepaid rent and bad debts. Each changes one item in profit or loss and one in the statement of financial position.' },
        { s: 3, ph: 'pl', t: 'Statement of profit or loss', x: 'Sales less cost of sales gives gross profit; less operating and finance expenses gives profit for the year. Change closing inventory with the slider and watch profit move.' },
        { s: 4, ph: 'sofp', t: 'Statement of financial position', x: 'Non-current assets at carrying amount plus current assets equal equity (capital + profit − drawings) plus liabilities. It balances whatever closing inventory you choose.' },
        { s: 5, ph: 'dep', t: 'Depreciation methods and a disposal', x: 'Straight-line charges the same amount each year; reducing balance charges more early on. On disposal, proceeds above the carrying amount are a gain.', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), st = S.statements(Object.assign({}, S.ADJ, { closingInv: inv }));
      head.innerHTML = `<span class="ht-pill">closing inventory ${k(inv)}</span><span class="ht-pill g">profit ${k(st.np)}</span><span class="ht-pill b">total assets ${k(st.assets)}</span><span class="ht-pill">equity + liabilities ${k(st.liabEq)}</span>`;
      if (fr.ph === 'eq') {
        const r = fr.r, mx = 1000000, H = v => v / mx * 300, cols = [['Assets', r.A, BLUE], ['Liabilities', r.L, RED], ['Equity', r.E, GREEN]];
        ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.7); ctx.fillRect(120, 350 - H(r.A), 120, H(r.A)); ctx.fillStyle = VCS.rgba(GREEN, 0.7); ctx.fillRect(320, 350 - H(r.E), 120, H(r.E)); ctx.fillStyle = VCS.rgba(RED, 0.7); ctx.fillRect(320, 350 - H(r.E) - H(r.L), 120, H(r.L)); ctx.restore();
        plot.label(ctx, `Assets ${k(r.A)}`, 180, 340 - H(r.A), { size: 13, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, `L ${k(r.L)} + E ${k(r.E)}`, 380, 340 - H(r.E) - H(r.L), { size: 13, weight: 800, align: 'center' }); plot.label(ctx, '=', 280, 250, { size: 30, weight: 800, align: 'center' });
        const a = r.snap.A, l = r.snap.L, e = r.snap.E, lines = ['Assets', ...Object.entries(a).filter(([, v]) => v).map(([n, v]) => `  ${n}: ${k(v)}`), 'Liabilities', ...Object.entries(l).map(([n, v]) => `  ${n}: ${k(v)}`), 'Equity', ...Object.entries(e).map(([n, v]) => `  ${n}: ${k(v)}`)];
        lines.forEach((s, q) => plot.label(ctx, s, 560, 40 + q * 22, { size: 13, mono: true, weight: s.startsWith(' ') ? 600 : 800 }));
        calc.textContent = `${k(r.A)} = ${k(r.L)} + ${k(r.E)}`; return;
      }
      if (fr.ph === 'tb') { const rows = [['account', 'Dr', 'Cr'], ...S.TB.map(([n, d, c]) => [n, d ? k(d) : '', c ? k(c) : '']), ['Total', k(st.dr), k(st.cr)]]; plot.table(ctx, 40, 6, rows.slice(0, 11), { colW: [260, 90, 90], rowH: 30, head: true, size: 11.5 }); plot.table(ctx, 520, 6, [rows[0], ...rows.slice(11)], { colW: [260, 90, 90], rowH: 30, head: true, size: 11.5, fill: r => (r === rows.length - 11 ? VCS.rgba(GREEN, 0.15) : null) }); calc.textContent = `Σ Dr ${k(st.dr)} = Σ Cr ${k(st.cr)} (Rs. ’000)`; return; }
      if (fr.ph === 'adj') { const a = S.ADJ, rows = [['adjustment', 'profit or loss', 'financial position'], ['Closing inventory 5 000', 'cost of sales −5 000', 'current asset +5 000'], ['Depreciation buildings 500', 'expense +500', 'buildings −500'], ['Depreciation vehicle 480', 'expense +480', 'vehicle −480'], [`Accrued electricity ${a.accruedElec}`, 'expense +100', 'current liability +100'], ['Accrued interest 200', 'expense +200', 'current liability +200'], [`Prepaid rent ${a.prepaidRent}`, 'expense −400', 'current asset +400'], [`Bad debts ${a.badDebts}`, 'expense +200', 'receivables −200']]; plot.table(ctx, 60, 30, rows, { colW: [280, 280, 300], rowH: 40, head: true, size: 13 }); calc.textContent = 'accruals principle: expenses belong to the period in which they are incurred'; return; }
      if (fr.ph === 'pl') { const rows = [['Statement of profit or loss', 'Rs. ’000'], ['Sales', k(60000)], ['Cost of sales (4 000 + 35 000 − ' + k(inv) + ')', `(${k(st.cogs)})`], ['Gross profit', k(st.gp)], ...st.exp.map(([n, v]) => ['  ' + n, `(${k(v)})`]), ['Profit for the year', k(st.np)]]; plot.table(ctx, 120, 6, rows, { colW: [500, 140], rowH: 29, head: true, size: 12, bold: (r) => r === 3 || r === rows.length - 1, fill: r => (r === rows.length - 1 ? VCS.rgba(GREEN, 0.15) : r === 3 ? VCS.rgba(BLUE, 0.1) : null) }); calc.textContent = `gross profit ${k(st.gp)} − expenses ${k(st.totalExp)} = ${k(st.np)}`; return; }
      if (fr.ph === 'sofp') {
        const L = [['Non-current assets', ''], ...st.nca.map(([n, c, a]) => ['  ' + n, k(c - a)]), ['', k(st.ncaTotal)], ['Current assets', ''], ...st.ca.map(([n, v]) => ['  ' + n, k(v)]), ['', k(st.caTotal)], ['Total assets', k(st.assets)]];
        const R = [['Equity', ''], ['  Capital', '8,400'], ['  + profit', k(st.np)], ['  − drawings', '(1,000)'], ['', k(st.equity)], ['Non-current liabilities', ''], ['  Bank loan', k(st.ncl)], ['Current liabilities', ''], ...st.cl.map(([n, v]) => ['  ' + n, k(v)]), ['Total equity and liabilities', k(st.liabEq)]];
        plot.table(ctx, 30, 6, L, { colW: [300, 120], rowH: 29, size: 12, bold: (r) => !L[r][0].startsWith(' '), fill: r => (r === L.length - 1 ? VCS.rgba(BLUE, 0.15) : null) }); plot.table(ctx, 520, 6, R, { colW: [300, 120], rowH: 27, size: 12, bold: (r) => !R[r][0].startsWith(' '), fill: r => (r === R.length - 1 ? VCS.rgba(BLUE, 0.15) : null) });
        calc.textContent = `${k(st.assets)} = ${k(st.liabEq)} ✓`; return;
      }
      const x0 = 70, y0 = 30, w = 420, h = 300, X = y => x0 + y / 8 * w, Y = v => y0 + h - v / 10000 * h; plot.line(ctx, [[x0, y0 + h], [x0 + w, y0 + h]], th.axis, 1); plot.line(ctx, [[x0, y0], [x0, y0 + h]], th.axis, 1);
      [0, 2, 4, 6, 8].forEach(y => plot.label(ctx, String(y), X(y), y0 + h + 14, { size: 10, align: 'center', color: th.muted })); [0, 5000, 10000].forEach(v => plot.label(ctx, k(v), x0 - 6, Y(v) + 4, { size: 10, align: 'right', color: th.muted }));
      plot.line(ctx, [...Array(81)].map((_, q) => [X(q / 10), Y(S.straight(10000, 8, 1000, q / 10))]), BLUE, 2.6); plot.line(ctx, [...Array(81)].map((_, q) => [X(q / 10), Y(S.reducing(10000, 0.25, q / 10))]), RED, 2.6);
      plot.label(ctx, 'straight-line (8 yrs, residual 1 000)', X(3), Y(S.straight(10000, 8, 1000, 3)) - 12, { size: 11, weight: 800, color: BLUE }); plot.label(ctx, 'reducing balance 25 %', X(3), Y(S.reducing(10000, 0.25, 3)) + 20, { size: 11, weight: 800, color: RED }); plot.label(ctx, 'carrying amount vs years', x0, y0 - 8, { size: 12, weight: 800 });
      const d = S.disposal(); plot.label(ctx, 'Disposal account', 560, 50, { size: 14, weight: 800, color: PURPLE }); plot.table(ctx, 560, 64, [['Dr', '', 'Cr', ''], ['Cost', k(d.cost), 'Acc. depreciation', k(d.accDep)], ['Profit on disposal', k(d.gain), 'Cash', k(d.proceeds)], ['', k(d.cost + d.gain), '', k(d.accDep + d.proceeds)]], { colW: [130, 90, 130, 90], rowH: 34, head: true, size: 12 });
      calc.textContent = `carrying amount ${k(d.nbv)}; proceeds ${k(d.proceeds)} → gain ${k(d.gain)}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'closing inventory (Rs. ’000)', 2000, 9000, 500, inv, v => { inv = v; kit.rerender(); }, v => k(v));
    return { frames: build(), render };
  });
})();
