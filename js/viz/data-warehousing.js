/* VisualCS simulation — ETL into a star schema, then live OLAP operations on 48 fact rows */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('data-warehousing', function (kit) {
    const spec = {
      w: 1100, h: 250, title: 'ETL and star schema', desc: 'Three sources feed extract, transform and load steps into a fact table with three dimensions and an OLAP cube.',
      nodes: [
        ['pos', 14, 20, 140, 54, 'POS DB', 'OLTP', 'slate'], ['web', 14, 96, 140, 54, 'E-commerce DB', 'OLTP', 'slate'], ['crm', 14, 172, 140, 54, 'CRM', 'OLTP', 'slate'],
        ['ex', 190, 96, 120, 54, 'Extract', 'staging', 'amber'], ['tr', 340, 96, 120, 54, 'Transform', 'clean · conform', 'amber'], ['ld', 490, 96, 110, 54, 'Load', 'keys', 'amber'],
        ['fact', 660, 96, 170, 54, 'Fact_Sales', '48 rows', 'p'], ['dd', 640, 14, 100, 50, 'Dim_Date', '', 'blue'], ['dp', 760, 14, 110, 50, 'Dim_Product', '', 'green'], ['ds', 700, 186, 110, 50, 'Dim_Store', '', 'teal'],
        ['cube', 900, 76, 180, 94, 'OLAP cube', 'region × category × quarter', 'orange']
      ],
      edges: [['pos', 'ex', ''], ['web', 'ex', ''], ['crm', 'ex', ''], ['ex', 'tr', ''], ['tr', 'ld', ''], ['ld', 'fact', ''], ['fact', 'dd', ''], ['fact', 'dp', ''], ['fact', 'ds', ''], ['fact', 'cube', '']]
    };
    const flow = new VCS.Flow(kit.stage, spec, { onSelect: (n, h) => kit.info(h) });
    const view = kit.h('div', { style: 'padding:.4rem .9rem .8rem' });
    kit.below.appendChild(view);
    const fmt = n => n.toLocaleString('en-US');
    const D = VCS.dwData;

    function pivotTable(rowDim, colDim, filter, caption) {
      const pv = VCS.dwPivot(rowDim, colDim, filter);
      const order = { quarter: ['Q1', 'Q2', 'Q3', 'Q4'], category: ['Electronics', 'Grocery'], product: ['Phone', 'Laptop', 'Rice', 'Tea'], region: ['West', 'Central', 'South'], year: [2025] };
      const R = (order[rowDim] || pv.R).filter(x => pv.R.includes(x)), C = (order[colDim] || pv.C).filter(x => pv.C.includes(x));
      const max = Math.max(...Object.values(pv.cell));
      return `<div class="sim-cap">${caption}</div><div class="table-wrap"><table class="data"><thead><tr><th>${rowDim} \\ ${colDim}</th>${C.map(c => `<th class="num">${c}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>
        ${R.map(r => `<tr><td><b>${r}</b></td>${C.map(c => { const v = pv.cell[r + '|' + c] || 0; return `<td class="num" style="background:${VCS.rgba(VCS.color('p'), 0.06 + 0.3 * v / max)}">${fmt(v)}</td>`; }).join('')}<td class="num"><b>${fmt(C.reduce((s, c) => s + (pv.cell[r + '|' + c] || 0), 0))}</b></td></tr>`).join('')}
        <tr><td><b>Total</b></td>${C.map(c => `<td class="num"><b>${fmt(R.reduce((s, r) => s + (pv.cell[r + '|' + c] || 0), 0))}</b></td>`).join('')}<td class="num"><b>${fmt(pv.total)}</b></td></tr></tbody></table></div>`;
    }
    const sample = (rows, cols) => `<div class="table-wrap"><table class="data"><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

    const views = {
      src: () => `<div class="sim-cap">Source rows (inconsistent formats)</div>${sample([['POS', '88121', '02/01/2025', 'PHN-07', 'CMB', '182000'], ['WEB', 'W-5521', '2025-01-02T10:12', 'phone_x', 'Colombo 07', '"182,000"'], ['POS', '88122', '02/01/2025', 'TEA-01', 'KDY', '24000'], ['CRM', 'C-311', '—', '—', 'Galle', 'segment=Gold']], ['system', 'id', 'date', 'product', 'store', 'amount'])}`,
      staged: () => `<div class="sim-cap">Staging area: raw copies, untouched</div>${sample([['POS', '02/01/2025', 'PHN-07', 'CMB', '182000'], ['WEB', '2025-01-02T10:12', 'phone_x', 'Colombo 07', '"182,000"']], ['source', 'date', 'product', 'store', 'amount'])}`,
      clean: () => `<div class="sim-cap">After transform: one format, conformed codes, surrogate keys</div>${sample([['2025-01-02', '20250102', 'Phone', '1', 'Colombo', '1', '182.0'], ['2025-01-02', '20250102', 'Phone', '1', 'Colombo', '1', '182.0']], ['date', 'date_key', 'product', 'product_key', 'store', 'store_key', 'revenue (k)'])}<p class="faint">Duplicate detection would merge these two if they are the same order.</p>`,
      star: () => `<div class="sim-cap">Fact_Sales (first 6 of ${D.rows.length} rows) — foreign keys + measure</div>${sample(D.rows.slice(0, 6).map(r => [r.year + '-' + r.quarter, r.product, r.city, r.revenue]), ['date (quarter)', 'product → Dim_Product', 'store → Dim_Store', 'revenue'])}`,
      cube: () => pivotTable('category', 'quarter', null, 'Cube view: SUM(revenue) by category × quarter (all regions)'),
      rollup: () => pivotTable('category', 'year', null, 'ROLL-UP: quarter → year'),
      drill: () => pivotTable('product', 'quarter', null, 'DRILL-DOWN: category → product'),
      slice: () => pivotTable('category', 'quarter', r => r.region === 'West', 'SLICE: region = West (Colombo)'),
      dice: () => pivotTable('region', 'quarter', r => r.category === 'Electronics' && ['West', 'Central'].includes(r.region) && ['Q1', 'Q2'].includes(r.quarter), 'DICE: Electronics × {West, Central} × {Q1, Q2}'),
      pivot: () => pivotTable('quarter', 'category', null, 'PIVOT: quarters as rows, categories as columns'),
      region: () => pivotTable('region', 'category', null, 'Revenue by region × category')
    };

    const frames = [
      { s: 0, t: 'Operational sources', x: 'Three OLTP systems record sales in their own formats: dates as 02/01/2025 vs ISO timestamps, “PHN-07” vs “phone_x”, “CMB” vs “Colombo 07”.', a: ['pos', 'web', 'crm'], v: 'src' },
      { s: 1, t: 'Extract to staging', x: 'Changed rows are copied into a staging area (incremental extract). The live systems are touched only briefly.', a: ['pos', 'web', 'crm', 'ex'], p: [['pos', 'ex', 'rows', 'slate'], ['web', 'ex', 'rows', 'slate'], ['crm', 'ex', 'rows', 'slate']], v: 'staged' },
      { s: 2, t: 'Transform: clean, conform, key', x: 'Dates parsed to one format, codes mapped to one product list, money strings converted to numbers, and each row looks up <b>surrogate keys</b> in the dimensions.', a: ['ex', 'tr'], p: [['ex', 'tr', 'staged', 'amber']], v: 'clean' },
      { s: 3, t: 'Load the star schema', x: 'Dimension rows are loaded first, then fact rows referencing their keys. Result: one Fact_Sales table (48 rows) surrounded by Date, Product and Store dimensions.', a: ['tr', 'ld', 'fact', 'dd', 'dp', 'ds'], p: [['tr', 'ld', 'conformed', 'amber'], ['ld', 'fact', 'facts', 'p']], v: 'star' },
      { s: 4, t: 'Aggregate into a cube view', x: 'SUM(revenue) GROUP BY category, quarter — every cell is a sum over the matching fact rows. Darker cells = more revenue.', a: ['fact', 'cube'], p: [['fact', 'cube', 'GROUP BY', 'orange']], v: 'cube' },
      { s: 5, t: 'Roll-up: quarter → year', x: 'Climb the time hierarchy: four quarter columns collapse into one 2025 column. Same facts, coarser grouping.', a: ['cube', 'dd'], v: 'rollup' },
      { s: 5, t: 'Drill-down: category → product', x: 'Go down the product hierarchy: Electronics splits into Phone and Laptop, Grocery into Rice and Tea.', a: ['cube', 'dp'], v: 'drill' },
      { s: 6, t: 'Slice: region = West', x: 'Fix one dimension to one value. The region dimension disappears from the view; only Colombo’s facts remain.', a: ['cube', 'ds'], v: 'slice' },
      { s: 6, t: 'Dice: a sub-cube on three dimensions', x: 'Restrict several dimensions at once: Electronics only, West and Central only, Q1–Q2 only.', a: ['cube', 'ds', 'dp', 'dd'], v: 'dice' },
      { s: 7, t: 'Pivot: rotate the axes', x: 'Swap rows and columns. Nothing is recomputed — the same numbers, a different layout that makes the Q4 peak easy to see.', a: ['cube'], v: 'pivot' }
    ];

    kit.caption('OLAP');
    [['🧊 Cube', 4], ['⬆ Roll-up', 5], ['⬇ Drill-down', 6], ['🔪 Slice', 7], ['🎲 Dice', 8], ['🔄 Pivot', 9]].forEach(([l, i]) => kit.button(l, () => kit.goTo(i)));
    kit.button('📍 Region × category', () => { view.innerHTML = views.region(); });

    function render(i, f, ctx) {
      flow.speed = ctx.speed || 1;
      flow.setActive(f.a || []);
      flow.clearPackets();
      if (ctx.animate && f.p) f.p.forEach(p => flow.packet(p[0], p[1], p[2], p[3], 1000));
      view.innerHTML = views[f.v]();
    }
    return { frames, render };
  });
})();
