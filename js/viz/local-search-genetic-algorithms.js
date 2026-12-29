/* VisualCS simulation — Local search on 8-queens: neighbour scores for every move, steepest-ascent hill climbing step by step to a local minimum, the attacking pair that remains, sideways moves across a plateau, simulated annealing with its temperature curve, and a genetic algorithm's best and mean fitness per generation (slider: random seed), from VCS.srch */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('local-search-genetic-algorithms', function (kit) {
    const A = VCS.srch, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, '8-queens local search');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let SEED = 1;
    function pairs(s) { const p = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (s[i] === s[j] || Math.abs(s[i] - s[j]) === j - i) p.push([i, j]); return p; }
    function build() {
      const s0 = A.START, hc = A.hillClimb(s0, A.rng(SEED), 0), sw = A.hillClimb(s0, A.rng(SEED), 100), an = A.anneal(s0, SEED), ga = A.genetic(SEED), f = [];
      const g = A.neighbourGrid(s0), best = Math.min(...g.flat().filter(v => v !== null));
      f.push({ s: 0, board: s0, grid: g, best, t: `start ${s0.join(' ')}: h = ${A.attacks(s0)} attacking pairs · each cell shows h after moving that column’s queen there · best = ${best} (green)`, x: 'Neighbour scores.' });
      hc.path.forEach((p, k) => { if (!k) return; f.push({ s: 1, board: p.s, move: p.move, chart: { series: [{ pts: hc.path.slice(0, k + 1).map((q, j) => [j, q.h]), color: BLUE }], xmax: Math.max(5, hc.path.length - 1), ymax: 14, xl: 'step', yl: 'h' }, t: `step ${k}: move column ${p.move[0] + 1}’s queen to row ${p.move[1] + 1} → h = ${p.h}`, x: 'Steepest ascent.' }); });
      f.push({ s: 2, board: hc.s, attack: pairs(hc.s), chart: { series: [{ pts: hc.path.map((q, j) => [j, q.h]), color: hc.solved ? GREEN : RED }], xmax: Math.max(5, hc.path.length - 1), ymax: 14, xl: 'step', yl: 'h' }, t: hc.solved ? `seed ${SEED}: hill climbing solved it in ${hc.steps} steps` : `stuck at h = ${hc.h} after ${hc.steps} steps: no single move lowers h (red line = attacking pair)`, x: 'Local minimum.' });
      f.push({ s: 3, board: sw.s, attack: pairs(sw.s), chart: { series: [{ pts: sw.path.map((q, j) => [j, q.h]), color: GREEN }], xmax: Math.max(5, sw.path.length - 1), ymax: 14, xl: 'step', yl: 'h' }, t: `up to 100 sideways moves: ${sw.solved ? `solved in ${sw.steps} steps` : `stopped at h = ${sw.h} after ${sw.steps} steps`} (flat stretches = sideways moves)`, x: 'Sideways moves.' });
      const T0 = an.curve[0][2]; f.push({ s: 4, board: an.s, attack: pairs(an.s), chart: { series: [{ pts: an.curve.map(([k, h]) => [k, h]), color: AMBER }, { pts: an.curve.map(([k, , T]) => [k, 14 * T / T0]), color: PURPLE, dash: [6, 4] }], xmax: Math.max(10, an.its), ymax: 14, xl: 'iteration', yl: 'h (amber) · T scaled (purple)' }, t: `annealing T₀ = 2, ×0.995 each step: ${an.solved ? `solved at iteration ${an.its}` : `h = ${an.h} after ${an.its} iterations`}, ${an.uphill} worse moves accepted (h rises early, then T falls and it settles)`, x: 'Simulated annealing.' });
      f.push({ s: 5, board: ga.best, attack: pairs(ga.best), chart: { series: [{ pts: ga.hist.map(q => [q.g, q.best - 14]), color: GREEN }, { pts: ga.hist.map(q => [q.g, q.mean - 14]), color: BLUE, dash: [6, 4] }], xmax: Math.max(10, ga.gens), ymax: 14, ticks: ['14', '21', '28'], xl: 'generation', yl: 'fitness (best green, mean blue dashed)' }, t: `GA (60 boards, roulette, one-point crossover, mutation 0.3, elitism): ${ga.solved ? `fitness 28 at generation ${ga.gens}` : `best fitness ${ga.hist[ga.hist.length - 1].best} after ${ga.gens} generations`}`, x: 'Genetic algorithm.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme(), x0 = 30, y0 = 40, c = 44;
      for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) { ctx.fillStyle = (r + q) % 2 ? (VCS.rgba ? VCS.rgba('#94a3b8', 0.22) : '#e2e8f0') : th.surface; ctx.fillRect(x0 + q * c, y0 + r * c, c, c); }
      ctx.strokeStyle = th.axis; ctx.lineWidth = 1.5; ctx.strokeRect(x0, y0, 8 * c, 8 * c);
      if (fr.grid) fr.grid.forEach((col, q) => col.forEach((v, r) => { if (v === null) return; const hit = v === fr.best; if (hit) { ctx.fillStyle = VCS.rgba ? VCS.rgba(GREEN, 0.3) : '#bbf7d0'; ctx.fillRect(x0 + q * c + 2, y0 + r * c + 2, c - 4, c - 4); } plot.label(ctx, String(v), x0 + q * c + c / 2, y0 + r * c + c / 2 + 5, { size: 13, mono: true, weight: hit ? 800 : 400, align: 'center', color: hit ? GREEN : th.muted }); }));
      if (fr.attack) fr.attack.forEach(([a, b]) => plot.line(ctx, [[x0 + a * c + c / 2, y0 + fr.board[a] * c + c / 2], [x0 + b * c + c / 2, y0 + fr.board[b] * c + c / 2]], RED, 2.5));
      fr.board.forEach((r, q) => { const x = x0 + q * c + c / 2, y = y0 + r * c + c / 2, mv = fr.move && fr.move[0] === q; ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fillStyle = mv ? AMBER : th.text; ctx.fill(); plot.label(ctx, '♛', x, y + 6, { size: 18, align: 'center', color: th.surface }); });
      plot.label(ctx, `h = ${A.attacks(fr.board)}`, x0 + 4 * c, y0 + 8 * c + 30, { size: 16, weight: 800, align: 'center', color: A.attacks(fr.board) ? RED : GREEN });
      if (fr.chart) { const X0 = 470, Y0 = 50, W = 490, H = 300, ch = fr.chart, sx = x => X0 + W * x / ch.xmax, sy = y => Y0 + H - H * Math.max(0, y) / ch.ymax;
        plot.line(ctx, [[X0, Y0], [X0, Y0 + H], [X0 + W, Y0 + H]], th.axis, 1.5);
        [0, 7, 14].forEach((v, k) => plot.label(ctx, ch.ticks ? ch.ticks[k] : String(v), X0 - 8, sy(v) + 4, { size: 11, align: 'right', color: th.muted }));
        plot.label(ctx, String(ch.xmax), X0 + W, Y0 + H + 18, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, ch.xl, X0 + W / 2, Y0 + H + 34, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, ch.yl, X0, Y0 - 12, { size: 12, color: th.muted });
        ch.series.forEach(se => plot.line(ctx, se.pts.map(([x, y]) => [sx(x), sy(y)]), se.color, 2.5, se.dash || null));
        const last = ch.series[0].pts[ch.series[0].pts.length - 1]; ctx.beginPath(); ctx.arc(sx(last[0]), sy(last[1]), 5, 0, Math.PI * 2); ctx.fillStyle = ch.series[0].color; ctx.fill(); }
      else { plot.label(ctx, 'numbers = h if that column’s queen moves to that row', 480, 120, { size: 14, color: th.text }); plot.label(ctx, '56 neighbours (8 columns × 7 other rows)', 480, 150, { size: 14, color: th.muted }); plot.label(ctx, `best move: h ${A.attacks(fr.board)} → ${fr.best}`, 480, 190, { size: 16, weight: 800, color: GREEN }); }
      head.innerHTML = `<span class="ht-pill">${['NEIGHBOURS', 'HILL CLIMBING', 'LOCAL MINIMUM', 'SIDEWAYS MOVES', 'ANNEALING', 'GENETIC ALGORITHM'][fr.s]}</span><span class="ht-pill b">seed ${SEED}</span>${A.attacks(fr.board) ? '' : '<span class="ht-pill g">solved</span>'}`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'random seed', 1, 10, 1, SEED, v => { SEED = Math.round(v); kit.setFrames(build(), true); }, v => `seed ${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
