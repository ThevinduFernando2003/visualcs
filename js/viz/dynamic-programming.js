/* VisualCS simulation — dynamic programming: the rod-cutting revenue array filled left to right, the matrix-chain m table filled by chain length with the optimal split, and the 0/1 knapsack table for a chosen capacity (slider W) against greedy by value per weight, from VCS.dp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('dynamic-programming', function (kit) {
    const D = VCS.dp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Solve each subproblem once, in order');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let W = 50;
    function build() {
      const f = [], R = D.rod(D.PRICES, 10), M = D.matrixChain(D.CHAIN);
      f.push({ s: 0, kind: 'rod', upto: 0, R, t: `Naive CUT-ROD(10) makes ${D.naiveCalls(10)} calls; memoised, ${D.memoCalls(10)}`, x: 'The recursion re-solves the same shorter rods again and again — overlapping subproblems. Store each rⱼ once.' });
      [3, 6, 10].forEach((j, k) => f.push({ s: k ? 2 : 1, kind: 'rod', upto: j, R, t: `r${j} = ${R.r[j]} (first piece ${R.s[j]})`, x: `rⱼ = max over i of pᵢ + rⱼ₋ᵢ, using only smaller, already-filled entries. ${j === 10 ? 'Θ(n²) work in total instead of 2ⁿ.' : ''}` }));
      [2, 3, 4, 5, 6].forEach(l => f.push({ s: 3, kind: 'mc', l, M, t: `Matrix chain: chains of length ${l} filled${l === 6 ? ` — m[1,6] = ${M.cost}` : ''}`, x: l === 6 ? `Optimal order ${M.paren}: ${M.cost} scalar multiplications vs ${D.leftToRight(D.CHAIN)} left to right.` : 'm[i, j] tries every split k, adding the two sub-chain costs plus pᵢ₋₁pₖpⱼ for the final product.' }));
      const K = D.knapsack(D.ITEMS, W), G = D.greedy(D.ITEMS, W);
      f.push({ s: 4, kind: 'ks', K, G, show: false, t: `Greedy by value per kg (6, 5, 4): items ${G.take.join(', ') || '—'} → ${G.v}; fractional greedy → ${G.frac}`, x: 'Greedy works for fractional knapsack (greedy-choice property) but not for 0/1, where taking the best ratio first can block a better combination.' });
      f.push({ s: 5, kind: 'ks', K, G, show: true, t: `0/1 knapsack, W = ${W}: DP takes items ${K.take.join(', ') || '—'} → ${K.best}${K.best > G.v ? ` (greedy only ${G.v})` : ' (greedy also optimal here)'}`, x: 'K[i][w] = max(K[i−1][w], vᵢ + K[i−1][w − wᵢ]); trace back where the value changes to find the items. Θ(nW) time.', end: true });
      return f;
    }
    const cell = (ctx, x, y, w, h, txt, fill, color, th, size = 13) => { ctx.save(); ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); ctx.strokeStyle = VCS.rgba(th.axis, 0.6); ctx.strokeRect(x, y, w, h); ctx.restore(); if (txt !== '') plot.label(ctx, String(txt), x + w / 2, y + h / 2 + 5, { size, weight: 700, align: 'center', color: color || th.text }); };
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'rod') {
        const R = fr.R, x0 = 140, cw = 72;
        plot.label(ctx, 'length j', 30, 95, { size: 13, weight: 700, color: th.muted }); plot.label(ctx, 'price pⱼ', 30, 145, { size: 13, weight: 700, color: th.muted }); plot.label(ctx, 'best rⱼ', 30, 195, { size: 13, weight: 700, color: th.muted }); plot.label(ctx, 'first cut', 30, 245, { size: 13, weight: 700, color: th.muted });
        for (let j = 1; j <= 10; j++) { const x = x0 + (j - 1) * cw, done = j <= fr.upto, cur = j === fr.upto; cell(ctx, x, 75, cw - 4, 34, j, 'transparent', th.muted, th); cell(ctx, x, 125, cw - 4, 34, D.PRICES[j - 1], VCS.rgba(BLUE, 0.1), null, th); cell(ctx, x, 175, cw - 4, 34, done ? R.r[j] : '', VCS.rgba(cur ? AMBER : GREEN, done ? 0.3 : 0.05), cur ? AMBER : null, th); cell(ctx, x, 225, cw - 4, 34, done ? R.s[j] : '', 'transparent', PURPLE, th); }
        if (fr.upto) { const cuts = D.rod(D.PRICES, fr.upto).cuts; let x = x0; const sc = 700 / fr.upto; plot.label(ctx, `rod of ${fr.upto}:`, 30, 330, { size: 13, weight: 700, color: th.muted }); cuts.forEach(c => { ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.5); ctx.fillRect(x, 305, c * sc - 4, 40); ctx.restore(); plot.label(ctx, `${c} → ${D.PRICES[c - 1]}`, x + (c * sc - 4) / 2, 330, { size: 13, weight: 700, align: 'center', color: th.text }); x += c * sc; }); }
        else { [[D.naiveCalls(10), 'naive calls', RED], [D.memoCalls(10), 'memoised calls', GREEN]].forEach(([v, l], k) => { const w = v / 1024 * 700; ctx.save(); ctx.fillStyle = VCS.rgba(k ? GREEN : RED, 0.6); ctx.fillRect(140, 290 + k * 46, w, 34); ctx.restore(); plot.label(ctx, `${l}: ${v}`, 150 + w, 313 + k * 46, { size: 13, weight: 700, color: th.text }); }); }
        head.innerHTML = `<span class="ht-pill">rod cutting</span><span class="ht-pill b">filled ${fr.upto}/10</span><span class="ht-pill g">r₁₀ = ${fr.upto === 10 ? R.r[10] : '?'}</span>`;
      } else if (fr.kind === 'mc') {
        const M = fr.M, n = M.n, x0 = 230, y0 = 50, cw = 100, ch = 46;
        for (let j = 1; j <= n; j++) plot.label(ctx, 'j=' + j, x0 + (j - 1) * cw + cw / 2, y0 - 10, { size: 12, weight: 700, align: 'center', color: th.muted });
        for (let r = 1; r <= n; r++) { plot.label(ctx, 'i=' + r, x0 - 30, y0 + (r - 1) * ch + 28, { size: 12, weight: 700, align: 'center', color: th.muted }); for (let j = r; j <= n; j++) { const l = j - r + 1, done = l <= fr.l, cur = l === fr.l, opt = fr.l === n && r === 1 && j === n; cell(ctx, x0 + (j - 1) * cw, y0 + (r - 1) * ch, cw - 4, ch - 4, done ? (l === 1 ? 0 : M.m[r][j]) : '', VCS.rgba(opt ? GREEN : cur ? AMBER : BLUE, done ? 0.28 : 0.04), null, th); if (done && l > 1) plot.label(ctx, 'k=' + M.s[r][j], x0 + (j - 1) * cw + cw - 10, y0 + (r - 1) * ch + 13, { size: 9, align: 'right', color: PURPLE }); } }
        plot.label(ctx, 'A₁ 30×35 · A₂ 35×15 · A₃ 15×5 · A₄ 5×10 · A₅ 10×20 · A₆ 20×25', 30, 370, { size: 13, weight: 700, color: th.text });
        if (fr.l === n) plot.label(ctx, M.paren, 30, 392, { size: 14, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">matrix chain, n = 6</span><span class="ht-pill b">length ${fr.l}</span><span class="ht-pill g">${fr.l === n ? 'm[1,6] = ' + M.cost : 'filling…'}</span>`;
      } else {
        const K = fr.K.K, items = D.ITEMS, cols = []; for (let w = 0; w <= W; w += 10) cols.push(w);
        const x0 = 200, cw = Math.min(110, 760 / cols.length), y0 = 70, ch = 50;
        cols.forEach((w, k) => plot.label(ctx, 'w=' + w, x0 + k * cw + cw / 2, y0 - 10, { size: 12, weight: 700, align: 'center', color: th.muted }));
        for (let r = 0; r <= 3; r++) { plot.label(ctx, r ? `item ${r} (${items[r - 1].w} kg, ${items[r - 1].v})` : 'no items', 20, y0 + r * ch + 30, { size: 12, weight: 700, color: r && fr.K.take.includes(r) && fr.show ? GREEN : th.text }); cols.forEach((w, k) => cell(ctx, x0 + k * cw, y0 + r * ch, cw - 4, ch - 4, fr.show || r === 0 ? K[r][w] : '', VCS.rgba(fr.show && r === 3 && w === W ? GREEN : BLUE, fr.show ? 0.18 : 0.04), null, th)); }
        const by = 300; [[fr.G.v, `greedy 0/1: items ${fr.G.take.join(', ') || '—'}`, RED], [fr.K.best, `DP 0/1: items ${fr.K.take.join(', ') || '—'}`, GREEN], [fr.G.frac, 'fractional greedy', AMBER]].forEach(([v, l, c], k) => { if (k === 1 && !fr.show) return; const w = v / 240 * 420; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(200, by + k * 32, Math.max(2, w), 24); ctx.restore(); plot.label(ctx, `${l} → ${v}`, 210 + w, by + 17 + k * 32, { size: 12, weight: 700, color: th.text }); });
        head.innerHTML = `<span class="ht-pill">0/1 knapsack</span><span class="ht-pill b">W = ${W}</span><span class="ht-pill g">${fr.show ? 'best ' + fr.K.best : 'greedy ' + fr.G.v}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'knapsack capacity W', 10, 60, 10, W, v => { W = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)} kg`);
    return { frames: build(), render };
  });
})();
