/* VisualCS simulation — the transportation problem: balancing, north-west corner allocations, Vogel’s penalties step by step, MODI potentials and improvement indices, stepping-stone loops with θ, and a transshipment network (all computed by VCS.or) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('transportation-problem', function (kit) {
    const O = VCS.or, X = VCS.transportEx, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Transportation table with allocations, potentials, improvement indices and loops');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let c31 = 4, T, NW, LC, VA, MD, TS, TSR;
    const CW = 96, CH = 52, LW = 64;
    /** Draw a transportation table; returns cell-centre geometry. */
    function table(ctx, x0, y0, t, Xa, o = {}) {
      const th = plot.theme(), m = t.supply.length, n = t.demand.length, cx = j => x0 + LW + j * CW + CW / 2, cy = i => y0 + 30 + i * CH + CH / 2;
      const hdr = (s, x, y, col) => plot.label(ctx, s, x, y, { size: 12, weight: 800, align: 'center', color: col || th.text });
      t.cols.forEach((c, j) => hdr(c, cx(j), y0 + 20)); hdr('supply', x0 + LW + n * CW + 40, y0 + 20); if (o.u) hdr('uᵢ', x0 + LW + n * CW + 110, y0 + 20, PURPLE); if (o.pen) hdr('penalty', x0 + LW + n * CW + 110, y0 + 20, AMBER);
      t.rows.forEach((r, i) => hdr(r, x0 + LW / 2, cy(i) + 4));
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
        const x = x0 + LW + j * CW, y = y0 + 30 + i * CH, v = Xa ? Xa[i][j] : null, bg = o.fill ? o.fill(i, j) : null;
        ctx.save(); if (bg) { ctx.fillStyle = bg; ctx.fillRect(x, y, CW, CH); } else if (o.done && o.done(i, j)) { ctx.fillStyle = VCS.rgba(GREY, 0.12); ctx.fillRect(x, y, CW, CH); } ctx.strokeStyle = th.grid; ctx.strokeRect(x + 0.5, y + 0.5, CW, CH); ctx.strokeRect(x + CW - 34.5, y + 0.5, 34, 18); ctx.restore();
        plot.label(ctx, t.cost[i][j] >= X.BIGM ? 'M' : String(t.cost[i][j]), x + CW - 17, y + 14, { size: 11, align: 'center', mono: true, color: th.muted });
        if (v !== null && v !== undefined) plot.label(ctx, String(v), x + CW / 2 - 10, y + CH / 2 + 10, { size: 17, weight: 800, align: 'center', color: BLUE });
        else if (o.delta && o.delta[i][j] !== null) plot.label(ctx, `Δ ${o.delta[i][j]}`, x + CW / 2 - 10, y + CH / 2 + 10, { size: 12, weight: 800, align: 'center', color: o.delta[i][j] < 0 ? RED : GREEN });
      }
      t.supply.forEach((s, i) => { plot.label(ctx, String(o.sLeft ? o.sLeft[i] : s), x0 + LW + n * CW + 40, cy(i) + 5, { size: 14, weight: 700, align: 'center', color: o.sLeft && o.sLeft[i] !== s ? AMBER : th.text }); if (o.u) plot.label(ctx, String(o.u[i]), x0 + LW + n * CW + 110, cy(i) + 5, { size: 14, weight: 800, align: 'center', color: PURPLE }); if (o.pen) plot.label(ctx, o.pen.rows[i] == null ? '—' : String(o.pen.rows[i]), x0 + LW + n * CW + 110, cy(i) + 5, { size: 14, weight: 800, align: 'center', color: o.pen.pick[0] === 'row' && o.pen.pick[1] === i ? RED : AMBER }); });
      const yd = y0 + 30 + m * CH; hdr('demand', x0 + LW / 2, yd + 20);
      t.demand.forEach((d, j) => plot.label(ctx, String(o.dLeft ? o.dLeft[j] : d), cx(j), yd + 20, { size: 14, weight: 700, align: 'center', color: o.dLeft && o.dLeft[j] !== d ? AMBER : th.text }));
      if (o.v) { hdr('vⱼ', x0 + LW / 2, yd + 46, PURPLE); o.v.forEach((v, j) => plot.label(ctx, String(v), cx(j), yd + 46, { size: 14, weight: 800, align: 'center', color: PURPLE })); }
      if (o.pen) { hdr('penalty', x0 + LW / 2, yd + 46, AMBER); o.pen.cols.forEach((p, j) => plot.label(ctx, p == null ? '—' : String(p), cx(j), yd + 46, { size: 14, weight: 800, align: 'center', color: o.pen.pick[0] === 'col' && o.pen.pick[1] === j ? RED : AMBER })); }
      return { cx, cy };
    }
    function build() {
      const tp = Object.assign({}, X.TP, { cost: X.TP.cost.map((r, i) => r.map((c, j) => (i === 2 && j === 0 ? c31 : c))) });
      T = O.balance(tp); NW = O.initial(T, 'nwc'); LC = O.initial(T, 'lcm'); VA = O.initial(T, 'vam'); MD = O.modi(T, NW.X); TS = O.balance(X.TS); TSR = O.modi(TS, O.initial(TS, 'vam').X);
      const fr = [{ s: 0, ph: 'bal', t: 'Balanced: total supply 50 = total demand 50', x: 'Each cell holds a unit cost (top right). Rows are sources with supplies, columns destinations with demands. If the totals differed, a dummy row or column at zero cost would absorb the difference.' }];
      NW.steps.forEach((s, k) => fr.push({ s: 1, ph: 'nwc', k, t: `North-west corner: allocate ${s.q} to ${T.rows[s.i]}→${T.cols[s.j]}`, x: k === NW.steps.length - 1 ? `Complete: ${NW.steps.length} allocations = m + n − 1, total cost ${NW.cost}. Costs were never looked at.` : 'Put as much as possible in the north-west-most cell that is still open, then move right if the column is satisfied or down if the row is used up.' }));
      fr.push({ s: 2, ph: 'lcm', t: `Least-cost method: cost ${LC.cost}`, x: 'Fill the cheapest remaining cell first. Using costs gives a much better start than the north-west corner.' });
      VA.steps.forEach((s, k) => fr.push({ s: 2, ph: 'vam', k, t: `Vogel step ${k + 1}: largest penalty in ${s.pen.pick[0]} ${s.pen.pick[0] === 'row' ? T.rows[s.pen.pick[1]] : T.cols[s.pen.pick[1]]} → ${s.q} to ${T.rows[s.i]}→${T.cols[s.j]}`, x: k === VA.steps.length - 1 ? `Complete: cost ${VA.cost}.` : 'Penalty = second-cheapest minus cheapest cost in each open row and column — the regret of not using the cheapest route. The largest penalty gets served first, at its cheapest cell.' }));
      MD.its.forEach((it, k) => {
        fr.push({ s: 3, ph: 'modi', it, k, t: it.optimal ? `MODI: all Δ ≥ 0 — optimal at cost ${it.cost}` : `MODI iteration ${k}: cost ${it.cost}, most negative Δ = ${it.delta[it.enter[0]][it.enter[1]]}`, x: it.optimal ? 'No empty route can lower the cost. A Δ of 0 would mean an alternative optimal plan.' : 'Set u₁ = 0 and solve uᵢ + vⱼ = cᵢⱼ along the occupied cells. Each empty cell’s Δ = cᵢⱼ − uᵢ − vⱼ is the change in cost per unit sent on that route.', end: it.optimal && false });
        if (!it.optimal) fr.push({ s: 4, ph: 'loop', it, k, t: `Loop from ${T.rows[it.enter[0]]}→${T.cols[it.enter[1]]}: θ = ${it.theta}`, x: `Trace a closed loop turning only at occupied cells, alternating + and −. θ = ${it.theta} is the smallest amount on a − corner; shifting it keeps every row and column total and saves ${-it.delta[it.enter[0]][it.enter[1]]} × ${it.theta} = ${-it.delta[it.enter[0]][it.enter[1]] * it.theta}.` });
      });
      fr.push({ s: 5, ph: 'ts', t: `Transshipment through a warehouse: cost ${TSR.cost}`, x: 'The warehouse W is both a destination (it receives) and a source (it sends), each with a buffer B = 300. Its diagonal cell holds the buffer it does not need. Prohibited routes cost M.', end: true });
      return fr;
    }
    function loopPath(ctx, g, it) {
      const pts = it.cycle.map(([i, j]) => [g.cx(j) - 10, g.cy(i)]); plot.line(ctx, pts.concat([pts[0]]), PURPLE, 3, [8, 5]);
      it.cycle.forEach(([i, j], q) => { plot.label(ctx, q % 2 ? '−' : '+', g.cx(j) + 22, g.cy(i) + 20, { size: 18, weight: 800, align: 'center', color: q % 2 ? RED : GREEN }); });
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">NWC ${NW.cost}</span><span class="ht-pill b">least cost ${LC.cost}</span><span class="ht-pill b">Vogel ${VA.cost}</span><span class="ht-pill g">optimal ${MD.cost}</span><span class="ht-pill">c(S3→D1) = ${c31}</span>`;
      const side = (lines, col) => lines.forEach((s, k) => plot.label(ctx, s, 690, 50 + k * 26, { size: 13, weight: k ? 600 : 800, color: k ? th.text : col || th.text }));
      if (fr.ph === 'bal') { table(ctx, 10, 10, T, null); side(['Model', 'min Σ cᵢⱼ xᵢⱼ', 'row sums = supplies', 'column sums = demands', 'xᵢⱼ ≥ 0', '', `m + n − 1 = ${T.supply.length + T.demand.length - 1} basic cells`]); calc.textContent = `supplies (${T.supply.join(', ')}) total ${T.supply.reduce((a, b) => a + b)} · demands (${T.demand.join(', ')}) total ${T.demand.reduce((a, b) => a + b)}`; return; }
      if (fr.ph === 'nwc' || fr.ph === 'vam') {
        const st = (fr.ph === 'nwc' ? NW : VA).steps[fr.k];
        table(ctx, 10, 10, T, st.X, { sLeft: st.s, dLeft: st.d, pen: fr.ph === 'vam' ? st.pen : null, fill: (a, b) => (a === st.i && b === st.j ? VCS.rgba(AMBER, 0.3) : null), done: (a, b) => st.s[a] === 0 || st.d[b] === 0 });
        const cost = O.tcost(T, st.X.map(r => r.map(v => v || 0)));
        side([fr.ph === 'nwc' ? 'North-west corner' : 'Vogel’s approximation', `allocate min(${st.s[st.i] + st.q}, ${st.d[st.j] + st.q}) = ${st.q}`, `at ${T.rows[st.i]}→${T.cols[st.j]} (cost ${T.cost[st.i][st.j]})`, `cost so far ${cost}`, '', 'grey cells: row or column finished'], AMBER);
        calc.textContent = `remaining supplies (${st.s.join(', ')}) · remaining demands (${st.d.join(', ')})`;
        return;
      }
      if (fr.ph === 'lcm') { table(ctx, 10, 10, T, LC.X, { fill: (a, b) => (LC.X[a][b] !== null ? VCS.rgba(BLUE, 0.08) : null) }); side(['Least-cost method', ...LC.steps.map(s => `${T.rows[s.i]}→${T.cols[s.j]} (c ${T.cost[s.i][s.j]}): ${s.q}`), `total ${LC.cost}`], BLUE); calc.textContent = `order of cells: ${LC.steps.map(s => `(${s.i + 1},${s.j + 1})`).join(' → ')}`; return; }
      if (fr.ph === 'modi' || fr.ph === 'loop') {
        const it = fr.it, g = table(ctx, 10, 10, T, it.X, { u: it.u, v: it.v, delta: it.delta, fill: (a, b) => (it.enter && a === it.enter[0] && b === it.enter[1] ? VCS.rgba(RED, 0.18) : it.X[a][b] !== null ? VCS.rgba(BLUE, 0.06) : null) });
        if (fr.ph === 'loop') { loopPath(ctx, g, it); side(['Stepping-stone loop', ...it.cycle.map(([a, b], q) => `${q % 2 ? '−' : '+'} ${T.rows[a]}→${T.cols[b]}: ${it.X[a][b] === null ? 'empty' : it.X[a][b]}`), `θ = ${it.theta}, leaves ${T.rows[it.leave[0]]}→${T.cols[it.leave[1]]}`, `new cost ${it.cost} − ${-it.delta[it.enter[0]][it.enter[1]] * it.theta} = ${it.cost + it.delta[it.enter[0]][it.enter[1]] * it.theta}`], PURPLE); }
        else side(['MODI (u–v)', 'occupied: uᵢ + vⱼ = cᵢⱼ', 'empty: Δᵢⱼ = cᵢⱼ − uᵢ − vⱼ', '', `cost ${it.cost}`, it.optimal ? 'all Δ ≥ 0 → optimal' : `enter ${T.rows[it.enter[0]]}→${T.cols[it.enter[1]]} (Δ ${it.delta[it.enter[0]][it.enter[1]]})`], PURPLE);
        calc.textContent = `u = (${it.u.join(', ')}) · v = (${it.v.join(', ')}) · negative Δ: ${it.delta.flatMap((r, a) => r.map((d, b) => (d !== null && d < 0 ? `(${a + 1},${b + 1}) ${d}` : null))).filter(Boolean).join(', ') || 'none'}`;
        return;
      }
      const N = { P1: [70, 90], P2: [70, 300], W: [250, 195], M1: [440, 90], M2: [440, 300] }, E = [['P1', 'W', 3], ['P2', 'W', 4], ['W', 'M1', 4], ['W', 'M2', 5], ['P1', 'M1', 8], ['P2', 'M2', 10]];
      const flow = { 'P1-W': TSR.X[0][0], 'P2-W': TSR.X[1][0], 'W-M1': TSR.X[2][1], 'W-M2': TSR.X[2][2], 'P1-M1': TSR.X[0][1], 'P2-M2': TSR.X[1][2] };
      E.forEach(([a, b, c]) => { const v = flow[a + '-' + b] || 0; plot.arrow(ctx, N[a][0], N[a][1], N[b][0], N[b][1], v ? GREEN : GREY, { w: v ? 3 : 1.5, r1: 28, r2: 30, dash: v ? null : [5, 4] }); plot.label(ctx, `c ${c}${v ? ` · ${v}` : ''}`, (N[a][0] + N[b][0]) / 2, (N[a][1] + N[b][1]) / 2 - 8, { size: 11, weight: 800, align: 'center', color: v ? GREEN : th.muted, bg: th.surface }); });
      Object.entries(N).forEach(([k, [x, y]]) => { ctx.save(); ctx.fillStyle = th.surface; ctx.strokeStyle = k === 'W' ? PURPLE : k[0] === 'P' ? BLUE : AMBER; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 28, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); plot.label(ctx, k, x, y + 5, { size: 14, weight: 800, align: 'center' }); plot.label(ctx, { P1: 'supply 100', P2: 'supply 200', W: 'transit', M1: 'demand 150', M2: 'demand 150' }[k], x, y + 46, { size: 11, align: 'center', color: th.muted }); });
      table(ctx, 520, 30, TS, TSR.X, { fill: (a, b) => (TSR.X[a][b] ? VCS.rgba(GREEN, 0.12) : null) });
      calc.textContent = `buffer B = 300 on W (supply 300, demand 300) · cost ${TSR.cost}: P1→W→M1 costs 7 < 8 direct; P2→W→M2 costs 9 < 10 direct`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'cost of route S3→D1', 1, 30, 1, c31, v => { c31 = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
