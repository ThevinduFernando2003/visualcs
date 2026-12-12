/* VisualCS simulation — drag points and watch Pearson's r build from deviation products, Spearman from ranks; Cohen's kappa from a rater table */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('correlation', function (kit) {
    const Cr = VCS.corr, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = kit.h('div', {}); kit.stage.appendChild(cv);
    const C = plot.canvas(cv, 1000, 370, 'Scatter plot with deviations from the means, or agreement chart');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const f = (v, d) => String(Math.round(v * Math.pow(10, d == null ? 3 : d)) / Math.pow(10, d == null ? 3 : d)).replace('-', '−');
    let mode = 'scatter', pid = 'cars', pts, kid = 'yesno', T, box = { x: 70, y: 18, w: 600, h: 300 }, rng = null, ax = null, drag = -1, moved = false;
    const load = id => { pid = id; pts = Cr.presets[id].pts.map(p => p.slice()); rng = null; };
    const loadK = id => { kid = id; T = Cr.kpresets[id].T.map(r => r.slice()); };
    load('cars'); loadK('yesno');
    function ranges() {
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), px = (Math.max(...xs) - Math.min(...xs)) * 0.1 || 1, py = (Math.max(...ys) - Math.min(...ys)) * 0.1 || 1;
      return [[Math.min(...xs) - px, Math.max(...xs) + px], [Math.min(...ys) - py, Math.max(...ys) + py]];
    }
    function build() {
      if (mode === 'agree') {
        const K = Cr.kappa(T);
        return [
          { s: 4, ph: 0, t: `Observed agreement pₒ = ${K.agree}/${K.n} = ${f(K.po)}`, x: 'Rows are rater A, columns rater B. Agreements are on the diagonal.' },
          { s: 4, ph: 1, t: `Expected by chance pₑ = ${f(K.pe)}`, x: `If the raters labelled independently at their own rates, cell (i, i) would hold rowᵢ × colᵢ / n (shown in brackets). Expected agreements: ${K.exp.map(e => f(e, 2)).join(' + ')} = ${f(K.eAgree, 2)} of ${K.n}.` },
          { s: 4, ph: 2, t: `κ = (${f(K.po)} − ${f(K.pe)})/(1 − ${f(K.pe)}) = ${f(K.kappa)}`, x: 'Kappa is the share of the possible improvement over chance that the raters actually achieved.' },
          { s: 5, ph: 3, t: `Strength: ${K.strength}`, x: `Scale: ≤ .20 poor, .21–.40 fair, .41–.60 moderate, .61–.80 good, .81–1 very good. Raw agreement ${Math.round(K.po * 100)}% looks ${K.po > 0.7 ? 'impressive' : 'modest'}, but κ = ${f(K.kappa, 2)}.`, end: true }
        ];
      }
      const x = pts.map(p => p[0]), y = pts.map(p => p[1]), P = Cr.pearson(x, y), S = Cr.spearman(x, y);
      const pos = P.prod.filter(v => v > 0).length, neg = P.prod.filter(v => v < 0).length;
      return [
        { s: 0, ph: 0, t: `Scatter plot: ${pts.length} points`, x: `${Cr.presets[pid] ? Cr.presets[pid].xl + ' vs ' + Cr.presets[pid].yl + '. ' : ''}Look first: direction, straightness, curvature, outliers. Drag points, click to add, double-click to delete.` },
        { s: 1, ph: 1, t: `Means x̄ = ${f(P.mx, 2)}, ȳ = ${f(P.my, 2)}`, x: 'The crosshair splits the plane into quadrants. Points top-right and bottom-left have deviations of the same sign (product > 0); the other two quadrants give products < 0.' },
        { s: 1, ph: 2, t: `${pos} positive and ${neg} negative products`, x: `Σ(x − x̄)(y − ȳ) = ${f(P.sxy, 2)}, so cov = ${f(P.cov, 3)}. Circle size shows each point’s contribution — far-out points weigh the most.` },
        { s: 2, ph: 3, t: `Pearson r = ${f(P.r)}`, x: `r = cov/(σₓσᵧ) = ${f(P.cov, 3)}/(${f(P.sx, 3)} × ${f(P.sy, 3)}) = ${f(P.r)} — ${Cr.verbal(P.r)}. The line is the least-squares fit; r² = ${f(P.r * P.r)} of the variance in y is explained by it.` },
        { s: 3, ph: 4, t: `Spearman ρₛ = ${f(S.exact)}`, x: `Rank each variable (ties share the average rank), then correlate the ranks. Shortcut 1 − 6Σd²/(n(n² − 1)) = 1 − 6·${f(S.d2, 2)}/(${S.n}·${S.n * S.n - 1}) = ${f(S.shortcut)}${S.ties ? ' — not exact here because of ties' : ''}.` },
        { s: 5, ph: 5, t: Math.abs(S.exact) - Math.abs(P.r) > 0.1 ? 'Monotonic but not linear: ρₛ > |r|' : Math.abs(P.r) - Math.abs(S.exact) > 0.25 ? 'r inflated by extreme points' : Math.abs(P.r) < 0.2 && Math.abs(S.exact) < 0.2 ? 'No monotonic trend (look for curves!)' : 'Pearson and Spearman agree', x: `r = ${f(P.r)}, ρₛ = ${f(S.exact)}. Whatever the numbers say, they describe association only — not causation.`, end: true }
      ];
    }
    function renderAgree(fr) {
      const ctx = C.ctx, th = plot.theme(), K = Cr.kappa(T), labels = Cr.kpresets[kid].labels;
      ax = null;
      const A = plot.axes(ctx, { x: 70, y: 30, w: 860, h: 260 }, [0, 3], [0, 1], { xticks: 3, yticks: 5, xfmt: () => '', yfmt: v => v.toFixed(1) });
      [[0.2, 'poor'], [0.4, 'fair'], [0.6, 'moderate'], [0.8, 'good'], [1, 'very good']].forEach(([v, l], j) => { ctx.fillStyle = VCS.rgba(['#dc2626', '#f97316', '#eab308', '#22c55e', '#15803d'][j], 0.08); ctx.fillRect(A.X(2), A.Y(v), A.X(3) - A.X(2), A.Y(v - 0.2) - A.Y(v)); plot.label(ctx, l, A.X(3) - 6, A.Y(v) + 14, { size: 10.5, align: 'right', color: th.muted }); });
      const bars = [[K.po, 'pₒ observed', '#2563eb', 0], [K.pe, 'pₑ chance', '#94a3b8', 1], [K.kappa, 'κ', '#7c3aed', 2]];
      bars.forEach(([v, l, c, j]) => { if (j > fr.ph) return; const x0 = A.X(j + 0.25), x1 = A.X(j + 0.75), vv = Math.max(0, v); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(x0, A.Y(vv), x1 - x0, A.Y(0) - A.Y(vv)); plot.label(ctx, `${l} = ${f(v)}`, A.X(j + 0.5), A.Y(vv) - 6, { size: 12, align: 'center', weight: 800 }); });
      if (fr.ph >= 2) { plot.line(ctx, [[A.X(0.25), A.Y(K.pe)], [A.X(0.75), A.Y(K.pe)]], '#334155', 2, [5, 4]); plot.label(ctx, 'chance part', A.X(0.77), A.Y(K.pe) + 4, { size: 10.5, color: th.muted }); }
      side.innerHTML = `<table class="data"><thead><tr><th>A \\ B</th>${labels.map(l => `<th>${l}</th>`).join('')}<th>row total</th></tr></thead><tbody>${T.map((r, i) => `<tr><th>${labels[i]}</th>${r.map((v, j) => `<td class="${i === j ? 'ok' : ''}">${v}${fr.ph >= 1 && i === j ? ` <span style="opacity:.7">(${f(K.exp[i], 2)})</span>` : ''}</td>`).join('')}<td>${K.row[i]}</td></tr>`).join('')}<tr><th>col total</th>${K.col.map(c => `<td>${c}</td>`).join('')}<td>${K.n}</td></tr></tbody></table>`;
      calc.textContent = `agreements ${K.agree}/${K.n}   pₒ = ${f(K.po)}${fr.ph >= 1 ? `   pₑ = ${f(K.pe)}` : ''}${fr.ph >= 2 ? `   κ = ${f(K.kappa)}` : ''}`;
      head.innerHTML = `<span class="ht-pill">Cohen’s kappa</span><span class="ht-pill b">${K.k} categories, n = ${K.n}</span>${fr.ph >= 3 ? `<span class="ht-pill ${K.kappa > 0.6 ? 'g' : 'r'}">${K.strength}</span>` : ''}`;
    }
    function render(i, fr) {
      C.clear();
      if (mode === 'agree') return renderAgree(fr);
      const ctx = C.ctx, th = plot.theme();
      if (!rng || drag < 0) rng = ranges();
      const x = pts.map(p => p[0]), y = pts.map(p => p[1]), P = Cr.pearson(x, y), S = Cr.spearman(x, y), pr = Cr.presets[pid] || { xl: 'x', yl: 'y' };
      ax = plot.axes(ctx, box, rng[0], rng[1], { xlabel: pr.xl, ylabel: pr.yl, xticks: 6, yticks: 5 });
      if (fr.ph >= 1) {
        const X0 = ax.X(P.mx), Y0 = ax.Y(P.my);
        ctx.fillStyle = 'rgba(22,163,74,.07)'; ctx.fillRect(X0, box.y, box.x + box.w - X0, Y0 - box.y); ctx.fillRect(box.x, Y0, X0 - box.x, box.y + box.h - Y0);
        ctx.fillStyle = 'rgba(220,38,38,.07)'; ctx.fillRect(box.x, box.y, X0 - box.x, Y0 - box.y); ctx.fillRect(X0, Y0, box.x + box.w - X0, box.y + box.h - Y0);
        plot.line(ctx, [[X0, box.y], [X0, box.y + box.h]], '#475569', 1.5, [5, 4]); plot.line(ctx, [[box.x, Y0], [box.x + box.w, Y0]], '#475569', 1.5, [5, 4]);
        plot.label(ctx, 'x̄', X0 + 4, box.y + 14, { size: 12, weight: 800 }); plot.label(ctx, 'ȳ', box.x + box.w - 14, Y0 - 5, { size: 12, weight: 800 });
      }
      if (fr.ph >= 3) { const L = Cr.fitLine(x, y); plot.line(ctx, [[ax.X(rng[0][0]), ax.Y(L.a + L.b * rng[0][0])], [ax.X(rng[0][1]), ax.Y(L.a + L.b * rng[0][1])]].map(([px, py]) => [px, Math.max(box.y, Math.min(box.y + box.h, py))]), '#7c3aed', 2.2); }
      const mx = Math.max(...P.prod.map(Math.abs)) || 1;
      pts.forEach((p, j) => {
        const X = ax.X(p[0]), Y = ax.Y(p[1]);
        if (fr.ph === 2) plot.circle(ctx, X, Y, 6 + 20 * Math.sqrt(Math.abs(P.prod[j]) / mx), P.prod[j] >= 0 ? '#16a34a' : '#dc2626', { fill: P.prod[j] >= 0 ? 'rgba(22,163,74,.18)' : 'rgba(220,38,38,.18)' });
        plot.point(ctx, X, Y, 'circle', fr.ph >= 1 && fr.ph <= 2 ? (P.prod[j] >= 0 ? '#16a34a' : '#dc2626') : '#2563eb', 6.5);
        if (fr.ph === 4) plot.label(ctx, `${f(S.rx[j], 1)},${f(S.ry[j], 1)}`, X + 8, Y - 8, { size: 10, color: th.muted });
      });
      // r gauge
      const gx = 720, gw = 250;
      [[P.r, 'Pearson r', '#2563eb', 60], [S.exact, 'Spearman ρₛ', '#7c3aed', 130]].forEach(([v, l, c, gy], j) => {
        if ((j === 0 && fr.ph < 3) || (j === 1 && fr.ph < 4)) return;
        plot.label(ctx, `${l} = ${f(v)}`, gx, gy - 12, { size: 13, weight: 800, color: c });
        ctx.fillStyle = th.grid; ctx.fillRect(gx, gy, gw, 14); ctx.fillStyle = c; const z = gx + gw / 2; ctx.fillRect(Math.min(z, z + v * gw / 2), gy, Math.abs(v * gw / 2), 14);
        plot.line(ctx, [[z, gy - 4], [z, gy + 18]], th.text, 1.5); plot.label(ctx, '−1', gx, gy + 30, { size: 10, color: th.faint }); plot.label(ctx, '0', z, gy + 30, { size: 10, align: 'center', color: th.faint }); plot.label(ctx, '1', gx + gw, gy + 30, { size: 10, align: 'right', color: th.faint });
      });
      if (fr.ph >= 3) plot.label(ctx, Cr.verbal(P.r), gx, 205, { size: 12, color: th.muted });
      if (fr.ph === 2 || fr.ph === 1) side.innerHTML = `<table class="data"><thead><tr><th>x</th>${x.map(v => `<td>${f(v, 2)}</td>`).join('')}</tr></thead><tbody><tr><th>y</th>${y.map(v => `<td>${f(v, 2)}</td>`).join('')}</tr><tr><th>x − x̄</th>${P.dx.map(v => `<td>${f(v, 2)}</td>`).join('')}</tr><tr><th>y − ȳ</th>${P.dy.map(v => `<td>${f(v, 2)}</td>`).join('')}</tr>${fr.ph === 2 ? `<tr><th>product</th>${P.prod.map(v => `<td class="${v >= 0 ? 'ok' : 'bad'}">${f(v, 2)}</td>`).join('')}</tr>` : ''}</tbody></table>`;
      else if (fr.ph >= 4) side.innerHTML = `<table class="data"><thead><tr><th>rank x</th>${S.rx.map(v => `<td>${f(v, 1)}</td>`).join('')}</tr></thead><tbody><tr><th>rank y</th>${S.ry.map(v => `<td>${f(v, 1)}</td>`).join('')}</tr><tr><th>d</th>${S.d.map(v => `<td>${f(v, 1)}</td>`).join('')}</tr><tr><th>d²</th>${S.d.map(v => `<td>${f(v * v, 2)}</td>`).join('')}</tr></tbody></table>`;
      else side.innerHTML = '';
      calc.textContent = `n = ${P.n}   x̄ = ${f(P.mx, 2)}   ȳ = ${f(P.my, 2)}${fr.ph >= 2 ? `   cov = ${f(P.cov)}` : ''}${fr.ph >= 3 ? `   σx = ${f(P.sx)}   σy = ${f(P.sy)}   r = ${f(P.r)}` : ''}${fr.ph >= 4 ? `   Σd² = ${f(S.d2, 2)}   ρs = ${f(S.exact)}` : ''}`;
      head.innerHTML = `<span class="ht-pill">Correlation</span><span class="ht-pill b">${pr.xl} vs ${pr.yl}</span>${fr.ph >= 3 ? `<span class="ht-pill">${Cr.verbal(P.r)}</span>` : ''}`;
    }
    const near = (px, py) => { let best = -1, bd = 14; pts.forEach((p, j) => { const d = Math.hypot(ax.X(p[0]) - px, ax.Y(p[1]) - py); if (d < bd) { bd = d; best = j; } }); return best; };
    const inBox = (px, py) => px >= box.x && px <= box.x + box.w && py >= box.y && py <= box.y + box.h;
    const rnd = v => Math.round(v * 100) / 100;
    C.cv.addEventListener('pointerdown', e => { if (mode !== 'scatter' || !ax) return; const [px, py] = C.pos(e); drag = near(px, py); moved = false; if (drag >= 0) C.cv.setPointerCapture(e.pointerId); });
    C.cv.addEventListener('pointermove', e => { if (drag < 0) return; const [px, py] = C.pos(e); if (!inBox(px, py)) return; pts[drag] = [rnd(ax.ix(px)), rnd(ax.iy(py))]; moved = true; kit.setFrames(build(), true); });
    C.cv.addEventListener('pointerup', e => { const [px, py] = C.pos(e); const was = drag; drag = -1; if (mode !== 'scatter' || !ax) return; if (was < 0 && inBox(px, py)) { pts.push([rnd(ax.ix(px)), rnd(ax.iy(py))]); } rng = null; kit.setFrames(build(), true); });
    C.cv.addEventListener('dblclick', e => { if (mode !== 'scatter' || !ax) return; const [px, py] = C.pos(e); const j = near(px, py); if (j >= 0 && pts.length > 3) { pts.splice(j, 1); rng = null; kit.setFrames(build(), true); } });
    function drawEd() {
      ed.innerHTML = '';
      const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
      if (mode === 'scatter') {
        row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Data'));
        Object.entries(Cr.presets).forEach(([id, p]) => { const b = kit.h('button', { class: 'btn btn-sm' + (id === pid ? ' on' : ''), type: 'button' }, p.name); b.addEventListener('click', () => { load(id); drawEd(); kit.setFrames(build(), false); }); row.appendChild(b); });
        return;
      }
      row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Raters'));
      Object.entries(Cr.kpresets).forEach(([id, p]) => { const b = kit.h('button', { class: 'btn btn-sm' + (id === kid ? ' on' : ''), type: 'button' }, p.name); b.addEventListener('click', () => { loadK(id); drawEd(); kit.setFrames(build(), false); }); row.appendChild(b); });
      const grid = kit.h('div', { class: 'lp-row' }); ed.appendChild(grid);
      grid.appendChild(kit.h('span', { class: 'sim-cap' }, 'Counts (A row, B column)'));
      const labels = Cr.kpresets[kid].labels;
      T.forEach((r, i) => r.forEach((v, j) => { const inp = kit.h('input', { type: 'number', min: '0', max: '999', class: 'gt-ta', style: 'min-height:0;width:4.6rem', 'aria-label': `A ${labels[i]}, B ${labels[j]}` }); inp.value = v; inp.addEventListener('change', () => { T[i][j] = Math.max(0, Math.round(+inp.value || 0)); if (T.flat().some(x => x > 0)) kit.setFrames(build(), true); }); grid.appendChild(kit.h('span', { class: 'pl-note', style: 'width:auto' }, `${labels[i]}/${labels[j]}`)); grid.appendChild(inp); }));
    }
    kit.caption('Mode');
    const mb = {};
    const setMode = m => { mode = m; Object.entries(mb).forEach(([x2, b]) => b.classList.toggle('on', x2 === m)); drawEd(); kit.setFrames(build(), false); };
    mb.scatter = kit.button('Correlation', () => setMode('scatter'));
    mb.agree = kit.button('Agreement (kappa)', () => setMode('agree'));
    mb.scatter.classList.add('on');
    drawEd();
    return { frames: build(), render };
  });
})();
