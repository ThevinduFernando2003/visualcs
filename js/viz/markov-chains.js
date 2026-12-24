/* VisualCS simulation — Markov chains: the brand-switching transition diagram and matrix, market shares evolving month by month from two different starts and converging to the steady state, one simulated customer whose time-average frequencies approach π, and the student-progress absorbing chain with N = (I − Q)⁻¹, expected years and absorption probabilities (slider: brand C loyalty); from VCS.aor */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('markov-chains', function (kit) {
    const A = VCS.aor, D = A.DATA, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Markov chains');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const COL = ['#2563eb', '#16a34a', '#d97706'], PURPLE = '#7c3aed', RED = '#dc2626';
    let loyC = 0.6;
    const matrix = () => { const P = D.brand.P.map(r => r.slice()), o = 1 - loyC; P[2] = [o * 0.25, o * 0.75, loyC]; return P; };
    function build() {
      const P = matrix(), pi = A.steady(P), N = 8, h1 = A.mcPower(P, D.brand.p0, N), h2 = A.mcPower(P, [0, 0, 1], N), sim = A.mcSimulate(P, 0, 1500, 4), ab = A.absorbing(D.student.P, D.student.T, D.student.Ab), f = [], fm = v => v.map(x => x.toFixed(3)).join(', ');
      f.push({ s: 0, P, pi, t: 'States A, B, C. Each arrow is a monthly switching probability; each row of P sums to 1.', x: 'Markov property: next month depends only on this month’s brand.' });
      for (let n = 1; n <= N; n++) f.push({ s: n < 3 ? 1 : 2, P, pi, h1, h2, n, t: `Month ${n}: from (0.3, 0.4, 0.3) → (${fm(h1[n])}); from (0, 0, 1) → (${fm(h2[n])})`, x: n < 3 ? 'p⁽ⁿ⁾ = p⁽ⁿ⁻¹⁾P: multiply the share row by the matrix.' : `Both starts approach π = (${fm(pi)}).` });
      [50, 200, 600, 1500].forEach(m => f.push({ s: 3, P, pi, sim, m, t: `One customer simulated for ${m} months: time in A, B, C = ${[0, 1, 2].map(j => (sim.path.slice(0, m + 1).filter(v => v === j).length / (m + 1)).toFixed(3)).join(', ')} vs π = ${fm(pi)}`, x: `Ergodic chain: long-run fraction of time = steady-state probability. Mean recurrence time of C = 1/π_C = ${(1 / pi[2]).toFixed(2)} months.` }));
      f.push({ s: 4, ab, t: `Student chain: N = (I − Q)⁻¹ = [[${fm(ab.N[0])}], [${fm(ab.N[1])}]]; expected years from Year 1 = ${ab.t[0].toFixed(3)}; P(graduate) = ${ab.B[0][0].toFixed(3)}, P(drop out) = ${ab.B[0][1].toFixed(3)}`, x: 'Absorbing states: Graduated, Dropped out. t = N·1, B = N·R.', end: true });
      return f;
    }
    function diagram(ctx, P, names, pos, th, cols) {
      P.forEach((row, i) => row.forEach((p, j) => { if (!p) return; const [x1, y1] = pos[i], [x2, y2] = pos[j];
        if (i === j) { plot.label(ctx, `↻ ${p.toFixed(2)}`, x1, y1 - 50, { size: 13, weight: 800, align: 'center', color: cols[i % cols.length] }); return; }
        const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ox = -dy / L * 12, oy = dx / L * 12;
        plot.arrow(ctx, x1 + dx / L * 42 + ox, y1 + dy / L * 42 + oy, x2 - dx / L * 42 + ox, y2 - dy / L * 42 + oy, VCS.rgba(cols[i % cols.length], 0.8), { w: 1.5 + p * 4 });
        plot.label(ctx, p.toFixed(2), (x1 + x2) / 2 + ox * 2.2, (y1 + y2) / 2 + oy * 2.2 + 4, { size: 12, weight: 700, align: 'center', bg: th.bg }); }));
      pos.forEach(([x, y], i) => { const c = cols[i % cols.length]; plot.circle(ctx, x, y, 38, c, { fill: VCS.rgba(c, 0.15), lw: 2.5 }); plot.label(ctx, names[i], x, y + 5, { size: 13, weight: 800, align: 'center' }); });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.s === 0) {
        diagram(ctx, fr.P, D.brand.names.map(n => 'Brand ' + n), [[150, 120], [470, 120], [310, 330]], th, COL);
        plot.table(ctx, 650, 90, [['', 'A', 'B', 'C'], ...fr.P.map((r, k) => [D.brand.names[k], ...r.map(v => v.toFixed(2))])], { colW: [50, 70, 70, 70], rowH: 40, head: true, size: 14 });
        plot.label(ctx, 'transition matrix P (rows sum to 1)', 650, 75, { size: 12, weight: 700, color: th.muted });
        head.innerHTML = '<span class="ht-pill">CHAIN</span><span class="ht-pill b">3 states</span><span class="ht-pill g">P</span>';
      } else if (fr.h1) {
        const L = 70, R = 930, T = 40, B = 370, X = n => L + n / 8 * (R - L), Y = v => B - v * (B - T);
        plot.line(ctx, [[L, B], [R, B]], th.muted, 1); plot.line(ctx, [[L, T], [L, B]], th.muted, 1);
        [0, 0.2, 0.4, 0.6, 0.8, 1].forEach(v => plot.label(ctx, v.toFixed(1), L - 8, Y(v) + 4, { size: 11, align: 'right', color: th.muted }));
        for (let n = 0; n <= 8; n++) plot.label(ctx, String(n), X(n), B + 18, { size: 11, align: 'center', color: th.muted });
        [0, 1, 2].forEach(j => { plot.line(ctx, [[L, Y(fr.pi[j])], [R, Y(fr.pi[j])]], VCS.rgba(COL[j], 0.5), 1, [5, 5]); plot.label(ctx, `π_${D.brand.names[j]} = ${fr.pi[j].toFixed(3)}`, R + 4, Y(fr.pi[j]) + 4, { size: 11, weight: 700, color: COL[j] });
          plot.line(ctx, fr.h1.slice(0, fr.n + 1).map((p, n) => [X(n), Y(p[j])]), COL[j], 3); plot.line(ctx, fr.h2.slice(0, fr.n + 1).map((p, n) => [X(n), Y(p[j])]), VCS.rgba(COL[j], 0.55), 2, [3, 4]); });
        plot.label(ctx, 'solid: start (0.3, 0.4, 0.3) · dashed: start (0, 0, 1)', L + 10, T - 10, { size: 12, color: th.muted });
        plot.label(ctx, 'month n', (L + R) / 2, B + 38, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">EVOLUTION</span><span class="ht-pill b">month ${fr.n}</span><span class="ht-pill g">→ steady state</span>`;
      } else if (fr.sim) {
        const path = fr.sim.path.slice(0, fr.m + 1), L = 70, R = 930, T = 40, B = 360, X = k => L + k / 1500 * (R - L), Y = v => B - v * (B - T), cnt = [0, 0, 0], tr = [[], [], []];
        path.forEach((s, k) => { cnt[s]++; if (k % 5 === 0 || k === path.length - 1) [0, 1, 2].forEach(j => tr[j].push([X(k), Y(cnt[j] / (k + 1))])); });
        plot.line(ctx, [[L, B], [R, B]], th.muted, 1);
        [0, 1, 2].forEach(j => { plot.line(ctx, [[L, Y(fr.pi[j])], [R, Y(fr.pi[j])]], VCS.rgba(COL[j], 0.5), 1, [5, 5]); plot.line(ctx, tr[j], COL[j], 2.5); plot.label(ctx, `${D.brand.names[j]}: ${(cnt[j] / path.length).toFixed(3)}`, R - 120, T + 20 + j * 22, { size: 13, weight: 800, color: COL[j] }); });
        path.slice(-60).forEach((s, k) => { ctx.save(); ctx.fillStyle = COL[s]; ctx.fillRect(L + k * 8, B + 20, 7, 14); ctx.restore(); });
        plot.label(ctx, 'last 60 months of the path', L, B + 50, { size: 11, color: th.muted });
        head.innerHTML = `<span class="ht-pill">SIMULATION</span><span class="ht-pill b">${fr.m} months</span><span class="ht-pill g">time average → π</span>`;
      } else if (fr.ab) {
        diagram(ctx, D.student.P, D.student.names, [[110, 200], [370, 200], [620, 90], [620, 320]], th, ['#2563eb', '#7c3aed', '#16a34a', '#dc2626']);
        const ab = fr.ab; plot.table(ctx, 730, 40, [['N', 'Y1', 'Y2'], ['Y1', ...ab.N[0].map(v => v.toFixed(3))], ['Y2', ...ab.N[1].map(v => v.toFixed(3))]], { colW: [50, 80, 80], rowH: 32, head: true, size: 13 });
        plot.table(ctx, 730, 160, [['from', 't (years)', 'P(grad)', 'P(drop)'], ...[0, 1].map(k => [k ? 'Y2' : 'Y1', ab.t[k].toFixed(3), ab.B[k][0].toFixed(3), ab.B[k][1].toFixed(3)])], { colW: [50, 70, 70, 70], rowH: 32, head: true, size: 12, fill: (r, c) => (r === 1 && c === 2 ? VCS.rgba('#16a34a', 0.2) : null) });
        plot.label(ctx, 'N = (I − Q)⁻¹ · t = N·1 · B = N·R', 730, 300, { size: 13, weight: 700, color: PURPLE });
        head.innerHTML = '<span class="ht-pill">ABSORBING</span><span class="ht-pill b">2 transient</span><span class="ht-pill g">2 absorbing</span>';
        void RED;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'brand C loyalty p_CC', 0.3, 0.95, 0.05, loyC, v => { loyC = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    return { frames: build(), render };
  });
})();
