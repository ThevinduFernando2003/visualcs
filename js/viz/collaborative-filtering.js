/* VisualCS simulation — collaborative filtering on a 6 × 6 rating matrix: the gaps to fill, cosine against Pearson similarity for every pair of users, the target user’s nearest neighbours, each prediction built from mean-centred neighbour ratings, item–item adjusted-cosine predictions and the final ranked recommendations (sliders: target user, neighbourhood size k), from VCS.rec */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('collaborative-filtering', function (kit) {
    const R = VCS.rec, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Collaborative filtering');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    let u = 5, k = 2;
    const M = R.M;
    function build() {
      const f = [], gaps = M[u].map((v, i) => v ? -1 : i).filter(i => i >= 0);
      f.push({ s: 0, kind: 'matrix', t: `rating matrix: ${R.USERS.length} users × ${R.ITEMS.length} films, ${M.flat().filter(v => !v).length} gaps; target ${R.USERS[u]} (mean ${R.mean(M[u]).toFixed(2)}) has not rated ${gaps.map(i => R.ITEMS[i]).join(', ') || 'nothing'}`, x: 'Collaborative filtering fills gaps from the pattern of other users’ ratings.' });
      f.push({ s: 1, kind: 'sims', t: `cosine vs Pearson: U1–U3 cosine ${R.cosine(M[0], M[2]).toFixed(2)} but Pearson ${R.pearson(M[0], M[2]).toFixed(2)}`, x: 'Positive ratings make every cosine look similar; centring on each user’s mean reveals opposite tastes.' });
      const sims = M.map((r, v) => R.pearson(M[u], r));
      f.push({ s: 2, kind: 'nbrs', sims, t: `Pearson with ${R.USERS[u]}: ` + R.USERS.map((n, v) => v === u ? '' : `${n} ${sims[v].toFixed(2)}`).filter(Boolean).join(' · '), x: `Only positively correlated users who rated the target film are used; the top ${k} count.` });
      gaps.forEach(i => { const p = R.predictUser(M, u, i, k); f.push({ s: 3, kind: 'pred', i, p, t: p.nb.length ? `${R.ITEMS[i]}: ${p.mu.toFixed(2)} + (${p.nb.map(x => `${x.s.toFixed(2)}×(${x.r} − ${x.m.toFixed(2)})`).join(' + ')}) / ${p.den.toFixed(2)} = ${p.pred.toFixed(2)}` : `${R.ITEMS[i]}: no positive neighbour rated it → fall back to the user mean ${p.mu.toFixed(2)}`, x: 'Each neighbour contributes how much more (or less) than usual they liked the film.' }); });
      const ib = gaps.map(i => [i, R.predictItem(M, u, i, k)]);
      f.push({ s: 4, kind: 'items', ib, t: 'item-based (adjusted cosine): ' + ib.map(([i, q]) => `${R.ITEMS[i]} ${q.pred.toFixed(2)}`).join(' · '), x: 'Compare films by how users rate them relative to their own means; then average the target’s own ratings of similar films.' });
      const ub = gaps.map(i => [i, R.predictUser(M, u, i, k).pred]).sort((a, b) => b[1] - a[1]);
      f.push({ s: 5, kind: 'rank', ub, ib: ib.map(([i, q]) => [i, q.pred]).sort((a, b) => b[1] - a[1]), t: `recommend to ${R.USERS[u]}: ` + (ub.length ? ub.map(([i, v]) => `${R.ITEMS[i]} (${v.toFixed(2)})`).join(' > ') : 'nothing unrated'), x: 'Rank unseen films by predicted rating and show the top ones.', end: true });
      return f;
    }
    const heat = v => v <= 0 ? 'transparent' : VCS.rgba(v >= 4 ? GREEN : v >= 3 ? AMBER : RED, 0.15 + v * 0.1);
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'matrix' || fr.kind === 'pred') {
        const rows = [['', ...R.ITEMS.map(s => s.split(' ')[0])], ...M.map((r, v) => [R.USERS[v], ...r.map(x => x || '?')])];
        plot.table(ctx, 30, 30, rows, { colW: [60, 96, 96, 96, 96, 96, 96], rowH: 44, head: true, size: 14, fill: (r, c) => r && c ? (r - 1 === u && c - 1 === fr.i ? VCS.rgba(PURPLE, 0.35) : fr.kind === 'pred' && fr.p.nb.some(x => x.v === r - 1) && c - 1 === fr.i ? VCS.rgba(BLUE, 0.3) : heat(M[r - 1][c - 1])) : r - 1 === u && !c ? VCS.rgba(PURPLE, 0.2) : null, color: (r, c) => r && c && !M[r - 1][c - 1] ? th.muted : th.text });
        if (fr.kind === 'pred') {
          const x0 = 690; plot.label(ctx, `predict ${R.USERS[u]} × ${R.ITEMS[fr.i]}`, x0, 50, { size: 15, weight: 800, color: PURPLE });
          fr.p.nb.forEach((n, j) => { const dv = n.r - n.m, y = 100 + j * 60; plot.label(ctx, `${R.USERS[n.v]}  sim ${n.s.toFixed(2)}`, x0, y, { size: 13, weight: 700, color: BLUE }); ctx.fillStyle = VCS.rgba(dv >= 0 ? GREEN : RED, 0.6); ctx.fillRect(dv >= 0 ? x0 + 120 : x0 + 120 + dv * 40, y + 8, Math.abs(dv) * 40, 16); plot.label(ctx, `${dv >= 0 ? '+' : ''}${dv.toFixed(2)}`, x0 + 210, y + 22, { size: 12, mono: true, color: th.text }); });
          plot.label(ctx, `r̂ = ${fr.p.pred.toFixed(2)}`, x0, 330, { size: 24, weight: 800, mono: true, color: PURPLE });
        }
        head.innerHTML = fr.kind === 'matrix' ? `<span class="ht-pill">MATRIX</span><span class="ht-pill b">target ${R.USERS[u]}</span>` : `<span class="ht-pill">PREDICT</span><span class="ht-pill b">${R.ITEMS[fr.i]}</span><span class="ht-pill g">${fr.p.pred.toFixed(2)}</span>`;
      } else if (fr.kind === 'sims') {
        [['cosine', R.cosine, 30], ['Pearson', R.pearson, 510]].forEach(([n, fn, x0]) => {
          const rows = [['', ...R.USERS], ...M.map((a, v) => [R.USERS[v], ...M.map(b => fn(a, b).toFixed(2))])];
          plot.table(ctx, x0, 50, rows, { colW: [50, 66, 66, 66, 66, 66, 66], rowH: 44, head: true, size: 12, fill: (r, c) => r && c ? VCS.rgba(+rows[r][c] >= 0 ? GREEN : RED, Math.abs(+rows[r][c]) * 0.45) : null, bold: (r, c) => (r === 1 && c === 3) || (r === 3 && c === 1) });
          plot.label(ctx, n, x0, 36, { size: 15, weight: 800, color: n === 'cosine' ? AMBER : BLUE });
        });
        head.innerHTML = '<span class="ht-pill">SIMILARITY</span><span class="ht-pill r">cosine misleads</span>';
      } else if (fr.kind === 'nbrs') {
        const order = fr.sims.map((s, v) => [v, s]).filter(([v]) => v !== u).sort((a, b) => b[1] - a[1]);
        order.forEach(([v, s], j) => { const y = 50 + j * 64, w = Math.abs(s) * 320, c = s > 0 ? (j < k ? GREEN : BLUE) : RED; plot.label(ctx, R.USERS[v], 60, y + 24, { size: 16, weight: 800, color: c }); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(s >= 0 ? 450 : 450 - w, y + 6, w, 28); plot.label(ctx, s.toFixed(3), s >= 0 ? 460 + w : 440 - w, y + 26, { size: 13, mono: true, align: s >= 0 ? 'left' : 'right', color: th.text }); });
        plot.line(ctx, [[450, 40], [450, 380]], th.axis, 1.5);
        plot.label(ctx, `green = top ${k} neighbours`, 700, 410, { size: 13, weight: 700, color: GREEN });
        head.innerHTML = `<span class="ht-pill">NEIGHBOURS</span><span class="ht-pill b">k = ${k}</span>`;
      } else if (fr.kind === 'items') {
        const rows = [['', ...R.ITEMS.map(s => s.split(' ')[0])], ...R.ITEMS.map((n, a) => [n.split(' ')[0], ...R.ITEMS.map((_, b) => R.adjCos(M, a, b).toFixed(2))])];
        plot.table(ctx, 30, 40, rows, { colW: [70, 70, 70, 70, 70, 70, 70], rowH: 44, head: true, size: 12, fill: (r, c) => r && c ? VCS.rgba(+rows[r][c] >= 0 ? GREEN : RED, Math.abs(+rows[r][c]) * 0.45) : null });
        fr.ib.forEach(([i, q], j) => { const y = 70 + j * 90; plot.label(ctx, `${R.ITEMS[i]} → ${q.pred.toFixed(2)}`, 560, y, { size: 16, weight: 800, color: PURPLE }); plot.label(ctx, q.nb.length ? 'from ' + q.nb.map(x => `${R.ITEMS[x.j]} (sim ${x.s.toFixed(2)}, rated ${x.r})`).join(', ') : 'no similar rated film', 560, y + 24, { size: 12, color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">ITEM-BASED</span><span class="ht-pill b">adjusted cosine</span>';
      } else {
        [['user-based', fr.ub, BLUE, 60], ['item-based', fr.ib, PURPLE, 520]].forEach(([n, L, c, x0]) => { plot.label(ctx, n, x0, 50, { size: 16, weight: 800, color: c }); L.forEach(([i, v], j) => { const y = 80 + j * 70; plot.label(ctx, `${j + 1}. ${R.ITEMS[i]}  ${v.toFixed(2)}`, x0, y + 14, { size: 15, weight: 800, color: c }); ctx.fillStyle = VCS.rgba(c, 0.55); ctx.fillRect(x0, y + 22, v / 5 * 340, 24); }); if (!L.length) plot.label(ctx, 'no unrated films', x0, 100, { size: 14, color: th.muted }); });
        head.innerHTML = `<span class="ht-pill">RECOMMEND</span><span class="ht-pill g">${R.USERS[u]}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'target user', 0, 5, 1, u, v => { u = Math.round(v); kit.setFrames(build(), true); }, v => R.USERS[Math.round(v)]);
    kit.slider(ctrl, 'neighbours k', 1, 4, 1, k, v => { k = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
