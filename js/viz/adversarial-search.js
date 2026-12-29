/* VisualCS simulation — Adversarial search: a 3-ply game tree with 27 leaves; minimax values backed up level by level, alpha-beta walked checkpoint by checkpoint with α and β and pruned subtrees greyed (slider: given, best-first or worst-first move ordering), a comparison of leaves evaluated, then tic-tac-toe solved exactly and an expectimax chance node, from VCS.srch */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('adversarial-search', function (kit) {
    const A = VCS.srch, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Game tree with minimax and alpha-beta');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    const MODES = ['given', 'best-first', 'worst-first'];
    let MODE = 0;
    const fmt = v => v === Infinity ? '+∞' : v === -Infinity ? '−∞' : String(v);
    const key = p => p.join('.');
    function values(T) { const m = {}; (function go(n, p, mx) { if (typeof n === 'number') { m[key(p)] = n; return n; } const v = n.map((c, i) => go(c, p.concat(i), !mx)); m[key(p)] = mx ? Math.max(...v) : Math.min(...v); return m[key(p)]; })(T, [], true); return m; }
    function build() {
      const T = MODE === 0 ? A.TREE : A.order(A.TREE, MODE === 1 ? 'best' : 'worst'), all = values(T), ab = A.alphabeta(T), f = [], leavesOf = [];
      (function go(n, p) { if (typeof n === 'number') leavesOf.push(key(p)); else n.forEach((c, i) => go(c, p.concat(i))); })(T, []);
      f.push({ s: 0, T, known: {}, seen: new Set(leavesOf), pruned: [], t: `MAX root → 3 MIN nodes → 9 MAX nodes → 27 leaves (${MODES[MODE]} order); leaf numbers are utilities for MAX`, x: 'Game tree.' });
      f.push({ s: 1, T, known: all, seen: new Set(leavesOf), pruned: [], t: `minimax: MAX nodes ${T.map((c, i) => c.map((_, j) => all[key([i, j])]).join(', ')).join(' · ')} → MIN nodes ${T.map((_, i) => all[key([i])]).join(', ')} → root ${all['']}`, x: 'Backed-up values.' });
      const known = {}, seen = new Set(), pruned = [], bound = new Set(); let leaves = 0;
      ab.log.forEach((e, k) => {
        if (e.type === 'leaf') { seen.add(key(e.path)); leaves++; known[key(e.path)] = e.v; }
        else if (e.type === 'value') { if (!bound.has(key(e.path))) known[key(e.path)] = e.v; }
        else if (e.type === 'cut') { bound.add(key(e.path)); known[key(e.path)] = (e.path.length % 2 === 0 ? '≥' : '≤') + e.v; const n = e.path.reduce((x, i) => x[i], T); for (let j = n.length - e.cut; j < n.length; j++) pruned.push(e.path.concat(j)); }
        const check = e.type === 'cut' || (e.type === 'value' && e.path.length === 1);
        if (check) { const at = e.path.map(i => i + 1).join('.'), lvl = e.path.length === 1 ? 'MIN' : 'MAX';
          f.push({ s: 2, T, known: Object.assign({}, known), seen: new Set(seen), pruned: pruned.slice(), cur: key(e.path), a: e.a, b: e.b,
            t: e.type === 'cut' ? `${lvl} node ${at}: v = ${e.v}, α = ${fmt(e.a)}, β = ${fmt(e.b)} → α ≥ β → prune ${e.cut} remaining child${e.cut > 1 ? 'ren' : ''} · leaves so far ${leaves}` : `MIN node ${at} finished with value ${e.v} → root α = ${fmt(Math.max(...Object.keys(known).filter(q => q.length === 1).map(q => parseFloat(String(known[q]).replace(/[≥≤]/, '')))))} · leaves so far ${leaves}`, x: 'Alpha-beta walk.' }); }
      });
      f.push({ s: 3, T, known: Object.assign({}, known), seen: new Set(seen), pruned: pruned.slice(), t: `alpha-beta root value ${ab.value} (same as minimax ${all['']}) after ${ab.leaves} of 27 leaves; grey = never examined`, x: 'Pruned result.' });
      const L = MODES.map((_, m) => A.alphabeta(m === 0 ? A.TREE : A.order(A.TREE, m === 1 ? 'best' : 'worst')).leaves);
      f.push({ s: 4, kind: 'bars', L, t: `leaves evaluated: given ${L[0]}, best-first ${L[1]} (= 3² + 3¹ − 1 = ${A.knuthMoore(3, 3)}), worst-first ${L[2]}; the root value is ${ab.value} in every case`, x: 'Move ordering.' });
      const board = [1, 0, 0, 0, -1, 0, 0, 0, 0], ttt = A.tttCount(), bm = A.tttBest(board, 1), abt = A.tttSolve(true);
      f.push({ s: 5, kind: 'ttt', board, bm, ttt, abt, t: `tic-tac-toe: ${ttt.games.toLocaleString('en-US')} games, ${ttt.nodes.toLocaleString('en-US')} nodes; alpha-beta needs ${abt.nodes.toLocaleString('en-US')}; value ${abt.value} = draw · expectimax: risky 5 > safe 4.2`, x: 'Exact solving and chance.', end: true });
      return f;
    }
    const lx = i => 40 + i * (920 / 26), Y = [55, 135, 215, 300];
    function pos(T) { const m = {}; let i = 0; (function go(n, p) { if (typeof n === 'number') { m[key(p)] = [lx(i++), Y[3]]; return m[key(p)][0]; } const xs = n.map((c, j) => go(c, p.concat(j))); m[key(p)] = [(xs[0] + xs[xs.length - 1]) / 2, Y[p.length]]; return m[key(p)][0]; })(T, []); return m; }
    function drawTree(ctx, th, fr) {
      const P = pos(fr.T), prunedKeys = fr.pruned.map(key), isPr = k => prunedKeys.some(q => k === q || k.startsWith(q + '.'));
      [['MAX', BLUE], ['MIN', RED], ['MAX', BLUE]].forEach(([n, c], d) => plot.label(ctx, n, 6, Y[d] + 5, { size: 12, weight: 800, color: c }));
      Object.keys(P).forEach(k => { if (!k) return; const par = k.split('.').slice(0, -1).join('.'), [x1, y1] = P[par], [x2, y2] = P[k]; plot.line(ctx, [[x1, y1 + 15], [x2, y2 - 15]], isPr(k) ? th.grid : th.axis, isPr(k) ? 1 : 1.5, isPr(k) ? [4, 4] : null); });
      Object.keys(P).forEach(k => { const [x, y] = P[k], d = k ? k.split('.').length : 0, pr = isPr(k), v = fr.known[k];
        if (d === 3) { const sn = fr.seen.has(k); ctx.fillStyle = pr ? th.grid : sn ? (VCS.rgba ? VCS.rgba(GREEN, 0.18) : '#dcfce7') : th.surface; ctx.fillRect(x - 13, y - 13, 26, 26); ctx.strokeStyle = pr ? th.grid : sn ? GREEN : th.axis; ctx.lineWidth = 1.5; ctx.strokeRect(x - 13, y - 13, 26, 26);
          plot.label(ctx, String(k.split('.').reduce((n, i) => n[+i], fr.T)), x, y + 5, { size: 13, weight: 700, align: 'center', color: pr ? th.faint : th.text }); return; }
        const c = d % 2 === 0 ? BLUE : RED; ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fillStyle = pr ? th.grid : fr.cur === k ? (VCS.rgba ? VCS.rgba(AMBER, 0.35) : '#fde68a') : th.surface; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = pr ? th.grid : c; ctx.stroke();
        plot.label(ctx, v === undefined ? (pr ? '✗' : '?') : String(v), x, y + 5, { size: 13, weight: 800, align: 'center', color: pr ? th.faint : c }); });
      if (fr.cur !== undefined) { const [x, y] = P[fr.cur]; plot.label(ctx, `α ${fmt(fr.a)}  β ${fmt(fr.b)}`, x, y - 24, { size: 12, mono: true, weight: 800, align: 'center', color: AMBER }); }
      const evald = [...fr.seen].length; plot.label(ctx, fr.s >= 2 ? `leaves examined ${evald} / 27` : '27 leaves', 500, 352, { size: 14, weight: 800, align: 'center', color: fr.s >= 2 ? GREEN : th.muted });
      plot.label(ctx, 'circle = interior node (value, bound ≥/≤ after a cut, or ?) · square = leaf · amber = node where the step happens · grey dashed = pruned', 500, 395, { size: 12, align: 'center', color: th.muted });
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'bars') {
        const max = 27; fr.L.forEach((v, k) => { const y = 90 + k * 90, w = 700 * v / max; ctx.fillStyle = [BLUE, GREEN, RED][k]; ctx.fillRect(220, y, w, 50); plot.label(ctx, `${MODES[k]} order`, 200, y + 32, { size: 15, weight: 800, align: 'right', color: th.text }); plot.label(ctx, `${v} leaves`, 230 + w, y + 32, { size: 15, weight: 800, color: th.text }); });
        plot.label(ctx, 'perfect ordering reaches the Knuth–Moore best case b^⌈d/2⌉ + b^⌊d/2⌋ − 1 = 11; worst ordering prunes nothing', 500, 380, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">MOVE ORDERING</span><span class="ht-pill g">same value, different work</span>';
      } else if (fr.kind === 'ttt') {
        const x0 = 100, y0 = 60, c = 80; ctx.strokeStyle = th.text; ctx.lineWidth = 3;
        for (let k = 1; k < 3; k++) { plot.line(ctx, [[x0 + k * c, y0], [x0 + k * c, y0 + 3 * c]], th.text, 3); plot.line(ctx, [[x0, y0 + k * c], [x0 + 3 * c, y0 + k * c]], th.text, 3); }
        fr.board.forEach((v, k) => { const x = x0 + (k % 3) * c + c / 2, y = y0 + Math.floor(k / 3) * c + c / 2 + 14; if (v) plot.label(ctx, v === 1 ? 'X' : 'O', x, y, { size: 40, weight: 800, align: 'center', color: v === 1 ? BLUE : RED }); else if (k === fr.bm.move) plot.label(ctx, 'X', x, y, { size: 40, weight: 800, align: 'center', color: VCS.rgba ? VCS.rgba(GREEN, 0.7) : GREEN }); });
        plot.label(ctx, `X to move → square ${fr.bm.move + 1} (green): value ${fr.bm.value}, a draw`, x0 + 1.5 * c, y0 + 3 * c + 34, { size: 13, weight: 700, align: 'center', color: GREEN });
        const T = [[420, 'games', fr.ttt.games], [420, 'X wins', fr.ttt.out.X], [420, 'O wins', fr.ttt.out.O], [420, 'draws', fr.ttt.out.draw], [420, 'nodes, minimax', fr.ttt.nodes], [420, 'nodes, alpha-beta', fr.abt.nodes]];
        T.forEach(([x, n, v], k) => { plot.label(ctx, n, x, 90 + k * 30, { size: 14, color: th.muted }); plot.label(ctx, v.toLocaleString('en-US'), x + 230, 90 + k * 30, { size: 14, mono: true, weight: 800, align: 'right', color: th.text }); });
        const ex = 760; ctx.beginPath(); ctx.arc(ex + 100, 90, 16, 0, Math.PI * 2); ctx.fillStyle = th.surface; ctx.fill(); ctx.strokeStyle = BLUE; ctx.lineWidth = 2.5; ctx.stroke(); plot.label(ctx, '5', ex + 100, 95, { size: 13, weight: 800, align: 'center', color: BLUE });
        [[ex + 30, 'risky', 5, [[0.5, 10], [0.5, 0]]], [ex + 170, 'safe', 4.2, [[0.9, 4], [0.1, 6]]]].forEach(([x, n, v, kids]) => { plot.line(ctx, [[ex + 100, 106], [x, 164]], th.axis, 1.5); ctx.fillStyle = VCS.rgba ? VCS.rgba(AMBER, 0.2) : '#fef3c7'; ctx.beginPath(); ctx.arc(x, 180, 16, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = AMBER; ctx.stroke(); plot.label(ctx, String(v), x, 185, { size: 12, weight: 800, align: 'center', color: AMBER }); plot.label(ctx, n, x + (x < ex + 100 ? -34 : 34), 172, { size: 12, weight: 700, align: 'center', color: th.muted });
          kids.forEach(([p, u], j) => { const kx = x - 30 + j * 60; plot.line(ctx, [[x, 196], [kx, 250]], th.axis, 1); plot.label(ctx, `p ${p}`, kx + (j ? 18 : -18), 228, { size: 11, align: 'center', color: th.muted }); ctx.strokeStyle = th.axis; ctx.strokeRect(kx - 13, 252, 26, 24); plot.label(ctx, String(u), kx, 269, { size: 12, weight: 700, align: 'center', color: th.text }); }); });
        plot.label(ctx, 'expectimax: chance node = Σ p × value', ex + 100, 310, { size: 12, weight: 700, align: 'center', color: AMBER }); plot.label(ctx, 'minimax assumes the worst roll → picks safe', ex + 100, 332, { size: 11, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">TIC-TAC-TOE</span><span class="ht-pill g">perfect play = draw</span><span class="ht-pill">EXPECTIMAX</span>';
      } else {
        drawTree(ctx, th, fr);
        head.innerHTML = `<span class="ht-pill">${['GAME TREE', 'MINIMAX', 'ALPHA-BETA', 'ALPHA-BETA'][fr.s]}</span><span class="ht-pill b">${MODES[MODE]} order</span>${fr.s === 3 ? `<span class="ht-pill g">${[...fr.seen].length} of 27 leaves</span>` : ''}`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'move ordering', 0, 2, 1, MODE, v => { MODE = Math.round(v); kit.setFrames(build(), true); }, v => MODES[Math.round(v)]);
    return { frames: build(), render };
  });
})();
