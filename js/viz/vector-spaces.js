/* VisualCS simulation — vectors in the plane: linear combinations tip-to-tail, span, independence by row reduction, basis grid and coordinates, and the subspace test on four subsets */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('vector-spaces', function (kit) {
    const V = VCS.vsp, LA = VCS.la, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Vectors in the plane with a linear combination, the span, a basis grid and coordinates');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let pre = 'indep', a = 2, b = 1;
    const COL = ['#2563eb', '#dc2626', '#16a34a'], NM = ['v₁', 'v₂', 'v₃'];
    const s = LA.str, f = v => String(Math.round(v * 100) / 100).replace('-', '−');
    function build() {
      const P = V.PRESETS[pre], I = V.independence(P.vs), c = V.coords(I.basis, P.target);
      return [
        { s: 0, ph: 'vecs', t: `${P.name}: ${P.vs.map((v, i) => `${NM[i]} = (${v.join(', ')})`).join(', ')}`, x: 'Each vector is an arrow from the origin. Every vector space contains 0 and is closed under adding and scaling.' },
        { s: 1, ph: 'combo', t: `Linear combination ${f(a)}·v₁ + ${f(b)}·v₂ = (${f(a * P.vs[0][0] + b * P.vs[1][0])}, ${f(a * P.vs[0][1] + b * P.vs[1][1])})`, x: 'Scale each vector and place them tip-to-tail. Move the a and b sliders below.' },
        { s: 2, ph: 'span', t: `Span = ${I.rank === 2 ? 'the whole plane ℝ²' : 'a line through the origin'}`, x: I.rank === 2 ? 'Integer combinations already fill the plane with a lattice; real weights fill every gap.' : 'Every combination lies on one line: the vectors point the same way, so most targets are unreachable.' },
        { s: 3, ph: 'indep', t: I.independent ? 'Independent: a pivot in every column' : `Dependent: ${I.relation.map((x, i) => (x.p ? `${s(x)}·${NM[i]}` : '')).filter(Boolean).join(' + ').replace(/\+ −/g, '− ')} = 0`, x: 'Put the vectors as columns and row-reduce. A column without a pivot is a combination of the pivot columns before it.' },
        { s: 4, ph: 'coord', I, c, t: c.unique ? `Basis {${I.pivots.map(k => NM[k]).join(', ')}}: [(${P.target.join(', ')})]_B = (${c.c.map(s).join(', ')})` : 'No unique coordinates', x: `The basis vectors draw a skewed grid. The target is ${c.c.map((x, i) => `${s(x)} steps along ${NM[I.pivots[i]]}`).join(' and ')}.${I.independent ? '' : ' The redundant vector is left out of the basis — with it, coordinates would not be unique.'}` },
        { s: 5, ph: 'subs', t: 'Which subsets of ℝ² are subspaces?', x: 'A subspace must contain 0 and stay closed under + and scalar ×. One counterexample is enough to fail.', end: true }
      ];
    }
    function arrow(ctx, X, Y, p, q, color, label, w = 3, dash) {
      const x1 = X(p[0]), y1 = Y(p[1]), x2 = X(q[0]), y2 = Y(q[1]), ang = Math.atan2(y2 - y1, x2 - x1);
      if (Math.hypot(x2 - x1, y2 - y1) < 2) return;
      plot.line(ctx, [[x1, y1], [x2 - 9 * Math.cos(ang), y2 - 9 * Math.sin(ang)]], color, w, dash);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 13 * Math.cos(ang - 0.4), y2 - 13 * Math.sin(ang - 0.4)); ctx.lineTo(x2 - 13 * Math.cos(ang + 0.4), y2 - 13 * Math.sin(ang + 0.4)); ctx.fill();
      if (label) plot.label(ctx, label, x2 + 8, y2 - 6, { size: 13, weight: 800, color, bg: plot.theme().surface });
    }
    function plane(ctx, box, R = 8) { return plot.axes(ctx, box, [-R, R], [-R, R], { xticks: 4, yticks: 4, xfmt: v => String(Math.round(v)), yfmt: v => String(Math.round(v)) }); }
    function matrix(ctx, M, x, y, title, pivCols) {
      plot.label(ctx, title, x, y, { size: 13, weight: 800 });
      M.forEach((r, i) => r.forEach((v, j) => { const px = x + 14 + j * 56, py = y + 30 + i * 28; if (pivCols && pivCols.includes(j)) { ctx.fillStyle = VCS.rgba('#16a34a', 0.15); ctx.fillRect(px - 8, py - 18, 50, 26); } plot.label(ctx, typeof v === 'object' ? s(v) : String(v), px + 17, py, { size: 14, mono: true, align: 'center' }); }));
      const h = M.length * 28 + 6; ctx.strokeStyle = plot.theme().text; ctx.lineWidth = 1.5; [[x + 4, 1], [x + 14 + M[0].length * 56 - 6, -1]].forEach(([bx, d]) => { ctx.beginPath(); ctx.moveTo(bx + 6 * d, y + 12); ctx.lineTo(bx, y + 12); ctx.lineTo(bx, y + 12 + h); ctx.lineTo(bx + 6 * d, y + 12 + h); ctx.stroke(); });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, P = V.PRESETS[pre], I = V.independence(P.vs), th = plot.theme(), vs = P.vs;
      head.innerHTML = `<span class="ht-pill">${P.name}</span><span class="ht-pill ${I.independent ? 'g' : 'r'}">${I.independent ? 'independent' : 'dependent'}</span><span class="ht-pill b">dim span = ${I.rank}</span>`;
      side.innerHTML = ''; calc.textContent = '';
      if (fr.ph === 'subs') {
        V.SUBSETS.forEach((S, k) => {
          const bx = { x: 20 + k * 245, y: 30, w: 215, h: 215 }, A = plane(ctx, bx, 4);
          ctx.fillStyle = VCS.rgba(S.sub ? '#16a34a' : '#dc2626', 0.35);
          for (let px = -4; px <= 4; px += 0.1) for (let py = -4; py <= 4; py += 0.1) { const q = [Math.round(px * 10) / 10, Math.round(py * 10) / 10]; if (S.id === 'line0' || S.id === 'line1') { if (Math.abs(q[1] - (S.id === 'line0' ? 2 * q[0] : 2 * q[0] + 1)) < 0.06) ctx.fillRect(A.X(q[0]) - 2, A.Y(q[1]) - 2, 4, 4); } else if (S.has(q)) ctx.fillRect(A.X(q[0]) - 1.5, A.Y(q[1]) - 1.5, 3, 3); }
          plot.label(ctx, S.name, bx.x + bx.w / 2, 18, { size: 12, weight: 800, align: 'center' });
          [['0 ∈ W', S.zero, 'zero'], ['closed under +', S.add, 'add'], ['closed under ×', S.scal, 'scal']].forEach(([t, ok, key], j) => plot.label(ctx, `${ok ? '✔' : '✘'} ${t}`, bx.x + 4, 285 + j * 20, { size: 12, weight: 700, color: ok ? '#16a34a' : '#dc2626' }));
          const ex = S.ex ? Object.values(S.ex)[S.ex.add && !S.zero ? 0 : 0] : null;
          plot.label(ctx, S.sub ? 'subspace ✔' : 'not a subspace', bx.x + 4, 352, { size: 13, weight: 800, color: S.sub ? '#16a34a' : '#dc2626' });
          if (ex) plot.label(ctx, ex.length > 44 ? ex.slice(0, 44) + '…' : ex, bx.x + 4, 374, { size: 9, color: th.muted });
        });
        side.innerHTML = `<table class="data"><thead><tr><th>subset</th><th>0 ∈ W</th><th>u + v ∈ W</th><th>c·u ∈ W</th><th>counterexample</th></tr></thead><tbody>${V.SUBSETS.map(S => `<tr><td>${S.name}</td><td class="${S.zero ? 'ok' : 'bad'}">${S.zero ? '✔' : '✘'}</td><td class="${S.add ? 'ok' : 'bad'}">${S.add ? '✔' : '✘'}</td><td class="${S.scal ? 'ok' : 'bad'}">${S.scal ? '✔' : '✘'}</td><td>${S.ex ? Object.values(S.ex).join('; ') : '—'}</td></tr>`).join('')}</tbody></table>`;
        return;
      }
      const A = plane(ctx, { x: 40, y: 15, w: 370, h: 370 });
      ctx.save(); ctx.beginPath(); ctx.rect(40, 15, 370, 370); ctx.clip();
      if (fr.ph === 'span' || fr.ph === 'indep') {
        if (I.rank === 2) { ctx.fillStyle = VCS.rgba('#7c3aed', 0.08); ctx.fillRect(A.X(-8), A.Y(8), A.X(8) - A.X(-8), A.Y(-8) - A.Y(8)); }
        else { const d = vs[0], k = 8 / Math.max(Math.abs(d[0]), Math.abs(d[1])) * 1.2; plot.line(ctx, [[A.X(-d[0] * k), A.Y(-d[1] * k)], [A.X(d[0] * k), A.Y(d[1] * k)]], VCS.rgba('#7c3aed', 0.5), 8); }
        for (let p = -6; p <= 6; p++) for (let q = -6; q <= 6; q++) { const x = p * vs[0][0] + q * vs[1][0], y = p * vs[0][1] + q * vs[1][1]; if (Math.abs(x) <= 8 && Math.abs(y) <= 8) plot.circle(ctx, A.X(x), A.Y(y), 3, VCS.rgba('#7c3aed', 0.7)); }
      }
      if (fr.ph === 'coord' && fr.c.unique) {
        const B = fr.I.basis;
        if (B.length === 2) for (let k = -12; k <= 12; k++) { plot.line(ctx, [[A.X(k * B[0][0] - 20 * B[1][0]), A.Y(k * B[0][1] - 20 * B[1][1])], [A.X(k * B[0][0] + 20 * B[1][0]), A.Y(k * B[0][1] + 20 * B[1][1])]], VCS.rgba(COL[1], 0.18), 1); plot.line(ctx, [[A.X(k * B[1][0] - 20 * B[0][0]), A.Y(k * B[1][1] - 20 * B[0][1])], [A.X(k * B[1][0] + 20 * B[0][0]), A.Y(k * B[1][1] + 20 * B[0][1])]], VCS.rgba(COL[0], 0.18), 1); }
      }
      if (fr.ph === 'combo') { const p1 = [a * vs[0][0], a * vs[0][1]], p2 = [p1[0] + b * vs[1][0], p1[1] + b * vs[1][1]]; arrow(ctx, A.X, A.Y, [0, 0], p1, COL[0], `${f(a)}v₁`, 3, [6, 4]); arrow(ctx, A.X, A.Y, p1, p2, COL[1], `${f(b)}v₂`, 3, [6, 4]); arrow(ctx, A.X, A.Y, [0, 0], p2, '#7c3aed', 'sum', 4); }
      if (fr.ph === 'indep' && I.relation) { const r = I.relation.map(LA.val); let p = [0, 0]; r.forEach((c, k) => { if (!c) return; const q = [p[0] + c * vs[k][0], p[1] + c * vs[k][1]]; arrow(ctx, A.X, A.Y, p, q, COL[k], '', 3, [5, 4]); p = q; }); plot.label(ctx, 'tip-to-tail back to 0', A.X(0) + 8, A.Y(0) + 18, { size: 11, weight: 700, color: '#7c3aed' }); }
      if (fr.ph === 'coord' && fr.c.unique) { let p = [0, 0]; fr.c.c.map(LA.val).forEach((c, k) => { const v = fr.I.basis[k], q = [p[0] + c * v[0], p[1] + c * v[1]]; arrow(ctx, A.X, A.Y, p, q, COL[fr.I.pivots[k]], '', 3, [6, 4]); p = q; }); plot.circle(ctx, A.X(P.target[0]), A.Y(P.target[1]), 7, '#ea580c'); plot.label(ctx, `x = (${P.target.join(', ')})`, A.X(P.target[0]) + 10, A.Y(P.target[1]) + 18, { size: 12, weight: 800, color: '#ea580c', bg: th.surface }); }
      vs.forEach((v, k) => arrow(ctx, A.X, A.Y, [0, 0], v, COL[k], `${NM[k]} (${v.join(', ')})`, fr.ph === 'coord' && !I.pivots.includes(k) ? 1.5 : 3.5, fr.ph === 'coord' && !I.pivots.includes(k) ? [3, 4] : null));
      ctx.restore();
      // right-hand panel
      if (fr.ph === 'indep' || fr.ph === 'span' || fr.ph === 'vecs') {
        matrix(ctx, I.A, 470, 40, 'A = [v₁ v₂' + (vs.length > 2 ? ' v₃' : '') + ']  (vectors as columns)');
        matrix(ctx, I.R.R, 470, 150, fr.ph === 'indep' ? 'RREF — pivot columns shaded' : 'RREF', fr.ph === 'indep' ? I.pivots : null);
        if (fr.ph === 'indep') { plot.label(ctx, `rank ${I.rank} · ${vs.length} vectors · ${I.independent ? 'no free column → independent' : 'free column ' + I.R.free.map(k => NM[k]).join(', ') + ' → dependent'}`, 470, 260, { size: 13, weight: 800, color: I.independent ? '#16a34a' : '#dc2626' }); side.innerHTML = `<table class="data"><thead><tr><th>#</th><th>row operation</th></tr></thead><tbody>${I.R.steps.map((t, k) => `<tr><td>${k + 1}</td><td>${t.text}</td></tr>`).join('')}</tbody></table>`; }
      }
      if (fr.ph === 'combo') { plot.label(ctx, `${f(a)} · (${vs[0].join(', ')})`, 470, 80, { size: 16, mono: true, color: COL[0] }); plot.label(ctx, `+ ${f(b)} · (${vs[1].join(', ')})`, 470, 112, { size: 16, mono: true, color: COL[1] }); plot.label(ctx, `= (${f(a * vs[0][0] + b * vs[1][0])}, ${f(a * vs[0][1] + b * vs[1][1])})`, 470, 150, { size: 18, mono: true, weight: 800, color: '#7c3aed' }); }
      if (fr.ph === 'coord') {
        const aug = fr.c.R.R; matrix(ctx, aug, 470, 40, `[basis | x]  → RREF`, [aug[0].length - 1]);
        plot.label(ctx, fr.c.unique ? `[x]_B = (${fr.c.c.map(s).join(', ')})  ⇒  x = ${fr.c.c.map((c, k) => `${s(c)}·${NM[fr.I.pivots[k]]}`).join(' + ')}` : 'not unique', 470, 150, { size: 15, weight: 800, color: '#ea580c' });
      }
      calc.textContent = `rank [${NM.slice(0, vs.length).join(' ')}] = ${I.rank} → span is ${I.rank === 2 ? 'ℝ²' : 'a line'}; ${I.independent ? 'independent' : 'dependent'}${I.relation ? ', relation (' + I.relation.map(s).join(', ') + ')' : ''}`;
    }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Vectors'));
    const bs = {};
    Object.entries(V.PRESETS).forEach(([k, P]) => { const bt = kit.h('button', { class: 'btn btn-sm' + (k === pre ? ' on' : ''), type: 'button' }, P.name); bs[k] = bt; bt.addEventListener('click', () => { pre = k; Object.entries(bs).forEach(([j, x]) => x.classList.toggle('on', j === k)); kit.setFrames(build(), true); }); row.appendChild(bt); });
    kit.slider(ctrl, 'a (weight on v₁)', -3, 3, 0.25, a, v => { a = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'b (weight on v₂)', -3, 3, 0.25, b, v => { b = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
