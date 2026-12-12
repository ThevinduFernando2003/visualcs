/* VisualCS simulation — Gauss–Jordan elimination one elementary row operation per frame, with the changed row, pivot row and pivot highlighted; then rank, solution set, four subspaces or the inverse */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('gaussian-elimination', function (kit) {
    const G = VCS.ge, LA = VCS.la, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 360, 'The augmented matrix after each elementary row operation, with the changed row and pivot highlighted');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    let pre = 'unique';
    const s = LA.str, V = G.VARS;
    function data() {
      const P = G.PRESETS[pre], n = P.A[0].length;
      if (P.inv) { const aug = P.A.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]); const R = LA.rref(aug, n); return { P, n, R, start: LA.toQ(aug), inv: true }; }
      const S = G.solve(P.A, P.b); return { P, n, R: S.R, S, start: LA.toQ(P.A.map((r, i) => [...r, P.b[i]])) };
    }
    function build() {
      const D = data(), fr = [{ s: 0, ph: 'mat', M: D.start, t: D.inv ? 'Start: [A | I]' : 'Start: the augmented matrix [A | b]', x: D.inv ? 'Apply the same row operations to A and to the identity beside it. If A becomes I, the right half becomes A⁻¹.' : `${D.P.A.length} equations in ${D.n} unknowns: ${D.P.A.map((r, i) => r.map((c, j) => `${c}${V[j]}`).join(' + ').replace(/\+ -/g, '− ') + ' = ' + D.P.b[i]).join(';  ')}` }];
      let pivotRow = 0;
      D.R.steps.forEach((st, k) => {
        if (st.op === 'swap' || st.op === 'scale') pivotRow = st.i;
        const back = st.op === 'add' && st.i < st.j;
        const why = st.op === 'swap' ? `Column ${st.c + 1} has a zero in the pivot position, so swap in a row with a non-zero entry.` : st.op === 'scale' ? `Scale so the pivot in column ${st.c + 1} becomes 1.` : back ? `Clear the entry above the pivot in column ${st.c + 1} (Jordan step).` : `Clear the entry below the pivot in column ${st.c + 1}.`;
        fr.push({ s: back ? 2 : 1, ph: 'mat', M: st.M, st, prev: k ? D.R.steps[k - 1].M : D.start, t: `Step ${k + 1}: ${st.text}`, x: why });
      });
      if (D.inv) {
        fr.push({ s: 3, ph: 'mat', M: D.R.R, t: D.R.rank === D.n ? 'Left half is I → right half is A⁻¹' : 'Zero row on the left → A is singular', x: `rank ${D.R.rank} of ${D.n}.` });
        fr.push({ s: 5, ph: 'inv', t: 'Check: A · A⁻¹ = I', x: 'Multiply back to confirm the inverse.', end: true });
      } else {
        const S = D.S;
        fr.push({ s: 3, ph: 'mat', M: D.R.R, read: true, t: `RREF: rank ${D.R.rank}${S.kind === 'none' ? `, row ${S.bad + 1} reads 0 = ${s(D.R.R[S.bad][D.n])}` : `, pivots in ${D.R.pivots.map(c => V[c]).join(', ')}`}`, x: S.kind === 'none' ? 'An all-zero coefficient row with a non-zero right-hand side is a contradiction.' : D.R.free.length ? `Column ${D.R.free.map(c => V[c]).join(', ')} has no pivot: a free variable.` : 'A pivot in every variable column.' });
        fr.push({ s: 4, ph: 'sol', t: S.kind === 'none' ? 'No solution' : S.kind === 'unique' ? `Unique solution (${S.particular.map(s).join(', ')})` : 'Infinitely many solutions', x: S.kind === 'many' ? 'Pivot variables are written in terms of the free variable t; every value of t gives a solution — a line in ℝ³.' : S.kind === 'unique' ? 'Each row of the RREF now names one variable.' : 'The three planes have no common point.' });
        fr.push({ s: 5, ph: 'four', t: 'The four fundamental subspaces of A', x: 'Row space and null space live in ℝⁿ and are orthogonal; column space and left null space live in ℝᵐ and are orthogonal.', end: true });
      }
      return fr;
    }
    function drawMat(ctx, M, n, x0, y0, o = {}) {
      const cw = o.cw || 74, rh = o.rh || 48, th = plot.theme(), m = M.length, w = M[0].length;
      M.forEach((r, i) => {
        const y = y0 + i * rh;
        if (o.rowFill && o.rowFill[i]) { ctx.fillStyle = o.rowFill[i]; ctx.fillRect(x0 - 6, y, w * cw + 12 + (w > n ? 20 : 0), rh - 6); }
        r.forEach((v, j) => { const x = x0 + j * cw + (j >= n ? 20 : 0); const changed = o.prev && (o.prev[i][j].p !== v.p || o.prev[i][j].q !== v.q); if (o.pivot && o.pivot[0] === i && o.pivot[1] === j) { ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + cw / 2, y + rh / 2 - 3, 20, 0, Math.PI * 2); ctx.stroke(); } plot.label(ctx, s(v), x + cw / 2, y + rh / 2 + 3, { size: o.size || 20, mono: true, align: 'center', weight: changed ? 800 : 400, color: o.bad && o.bad === i ? '#dc2626' : changed ? '#b45309' : th.text }); });
      });
      const h = m * rh - 6; ctx.strokeStyle = th.text; ctx.lineWidth = 2;
      [[x0 - 12, 1], [x0 + w * cw + (w > n ? 20 : 0) + 12, -1]].forEach(([bx, d]) => { ctx.beginPath(); ctx.moveTo(bx + 8 * d, y0); ctx.lineTo(bx, y0); ctx.lineTo(bx, y0 + h); ctx.lineTo(bx + 8 * d, y0 + h); ctx.stroke(); });
      if (w > n) plot.line(ctx, [[x0 + n * cw + 10, y0], [x0 + n * cw + 10, y0 + h]], th.muted, 1.5, [4, 4]);
      return { w: w * cw + (w > n ? 20 : 0) };
    }
    function vecList(ctx, title, vs, x, y, color) {
      plot.label(ctx, title, x, y, { size: 13, weight: 800, color });
      if (!vs.length) plot.label(ctx, '{0}  (dimension 0)', x, y + 26, { size: 14, mono: true });
      vs.forEach((v, k) => plot.label(ctx, '(' + v.map(s).join(', ') + ')', x, y + 26 + k * 24, { size: 14, mono: true }));
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, D = data(), th = plot.theme(), n = D.n;
      head.innerHTML = `<span class="ht-pill">${D.P.name}</span><span class="ht-pill b">rank ${D.R.rank}</span>${D.S ? `<span class="ht-pill ${D.S.kind === 'none' ? 'r' : 'g'}">${D.S.kind === 'none' ? 'inconsistent' : D.S.kind === 'unique' ? 'unique' : (n - D.R.rank) + ' free variable'}</span>` : ''}`;
      side.innerHTML = `<table class="data"><thead><tr><th>#</th><th>row operation</th><th>phase</th></tr></thead><tbody>${D.R.steps.map((t, k) => `<tr><td>${k + 1}</td><td class="${fr.st === t ? 'hl' : ''}">${t.text}</td><td>${t.op === 'add' && t.i < t.j ? 'back (Jordan)' : 'forward'}</td></tr>`).join('')}</tbody></table>`;
      if (fr.ph === 'mat') {
        const rowFill = {}; let pivot = null;
        if (fr.st) { rowFill[fr.st.i] = VCS.rgba('#f59e0b', 0.18); if (fr.st.op === 'add') { rowFill[fr.st.j] = VCS.rgba('#2563eb', 0.12); pivot = [fr.st.j, fr.st.c]; } else if (fr.st.op === 'swap') rowFill[fr.st.j] = VCS.rgba('#f59e0b', 0.18); else pivot = [fr.st.i, fr.st.c]; }
        if (fr.read) D.R.pivots.forEach((c, r) => { rowFill[r] = VCS.rgba('#16a34a', 0.1); });
        const bad = fr.read && D.S && D.S.kind === 'none' ? D.S.bad : null;
        const w = fr.M[0].length, cw = w > 4 ? 66 : 80, x0 = Math.max(30, (620 - (w * cw + 20)) / 2);
        drawMat(ctx, fr.M, n, x0, 70, { rowFill, pivot, prev: fr.prev, bad, cw, rh: 56 });
        if (fr.read) D.R.pivots.forEach((c, r) => { const x = x0 + c * cw; ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + cw / 2, 70 + r * 56 + 25, 20, 0, Math.PI * 2); ctx.stroke(); });
        plot.label(ctx, fr.st ? fr.st.text : fr.read ? 'reduced row echelon form' : D.inv ? '[ A | I ]' : '[ A | b ]', x0, 40, { size: 20, weight: 800, color: fr.st ? '#b45309' : th.text });
        // equations view
        if (!D.inv) { plot.label(ctx, 'as equations', 680, 60, { size: 12, weight: 800, color: th.muted }); fr.M.forEach((r, k) => { const terms = r.slice(0, n).map((c, j) => (LA.isZ(c) ? '' : `${c.p < 0 ? '− ' : '+ '}${Math.abs(c.p) === 1 && c.q === 1 ? '' : c.q === 1 ? String(Math.abs(c.p)) : '(' + s(LA.Q(Math.abs(c.p), c.q)) + ')'}${V[j]}`)).filter(Boolean).join(' ').replace(/^\+ /, ''); plot.label(ctx, `${terms || '0'} = ${s(r[n])}`, 680, 100 + k * 56, { size: 16, mono: true, color: bad === k ? '#dc2626' : th.text, weight: bad === k ? 800 : 400 }); }); }
        calc.textContent = fr.st ? `${fr.st.op === 'swap' ? 'swap keeps every equation' : fr.st.op === 'scale' ? 'scaling by a non-zero number keeps the equation’s solutions' : 'adding a multiple of another equation keeps the common solutions'} — the solution set never changes` : `rank = ${D.R.rank}, pivots in columns ${D.R.pivots.map(c => c + 1).join(', ')}`;
        return;
      }
      if (fr.ph === 'sol') {
        const S = D.S; drawMat(ctx, D.R.R, n, 40, 40, { cw: 70, rh: 50, size: 18 });
        if (S.kind === 'unique') S.particular.forEach((v, k) => plot.label(ctx, `${V[k]} = ${s(v)}`, 520, 80 + k * 50, { size: 22, mono: true, weight: 800, color: '#16a34a' }));
        if (S.kind === 'many') { const f = S.free[0]; D.R.pivots.forEach((pc, r) => { const coef = LA.neg(D.R.R[r][f]); plot.label(ctx, `${V[pc]} = ${s(D.R.R[r][n])}${LA.isZ(coef) ? '' : ` ${coef.p < 0 ? '−' : '+'} ${Math.abs(coef.p) === 1 && coef.q === 1 ? '' : s(LA.Q(Math.abs(coef.p), coef.q))}t`}`, 520, 70 + r * 44, { size: 20, mono: true, weight: 800, color: '#16a34a' }); }); plot.label(ctx, `${V[f]} = t  (free)`, 520, 70 + D.R.pivots.length * 44, { size: 20, mono: true, weight: 800, color: '#b45309' }); plot.label(ctx, `x = (${S.particular.map(s).join(', ')}) + t·(${S.nullBasis[0].map(s).join(', ')})`, 520, 240, { size: 18, mono: true, weight: 800 }); plot.label(ctx, 'particular solution + null-space direction', 520, 268, { size: 12, color: th.muted }); }
        if (S.kind === 'none') plot.label(ctx, `row ${S.bad + 1}: 0x + 0y + 0z = ${s(D.R.R[S.bad][n])}  — impossible`, 520, 120, { size: 18, weight: 800, color: '#dc2626' });
        calc.textContent = S.kind === 'many' ? `check t = 1: (${S.particular.map((p, k) => s(LA.add(p, S.nullBasis[0][k]))).join(', ')})` : S.kind === 'unique' ? `check: A·(${S.particular.map(s).join(', ')}) = (${D.P.b.join(', ')})` : 'rank A = 2 < rank [A|b] = 3';
        return;
      }
      if (fr.ph === 'four') {
        const F = G.fourSubspaces(D.P.A);
        const boxes = [['Row space  (in ℝⁿ, dim ' + F.rank + ')', F.row, '#2563eb', 30, 30], ['Null space  (in ℝⁿ, dim ' + (F.n - F.rank) + ')', F.nul, '#dc2626', 30, 190], ['Column space  (in ℝᵐ, dim ' + F.rank + ')', F.col, '#16a34a', 520, 30], ['Left null space  (in ℝᵐ, dim ' + (F.m - F.rank) + ')', F.left, '#7c3aed', 520, 190]];
        boxes.forEach(([t, vs, c, x, y]) => { ctx.fillStyle = VCS.rgba(c, 0.07); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - 10, y - 22, 440, 140, 10); ctx.fill(); ctx.stroke(); vecList(ctx, t, vs, x, y, c); });
        plot.label(ctx, '⊥', 240, 180, { size: 26, weight: 800, align: 'center', color: th.muted }); plot.label(ctx, '⊥', 730, 180, { size: 26, weight: 800, align: 'center', color: th.muted });
        calc.textContent = `rank ${F.rank} + nullity ${F.n - F.rank} = n = ${F.n};  rank ${F.rank} + left nullity ${F.m - F.rank} = m = ${F.m}`;
        return;
      }
      if (fr.ph === 'inv') {
        const inv = D.R.R.map(r => r.slice(n)), A = LA.toQ(D.P.A), prod = A.map(r => inv[0].map((_, j) => r.reduce((acc, x, k) => LA.add(acc, LA.mul(x, inv[k][j])), LA.Q(0))));
        drawMat(ctx, A, 9, 40, 80, { cw: 50, rh: 44, size: 16 }); plot.label(ctx, '×', 210, 150, { size: 22, weight: 800 });
        drawMat(ctx, inv, 9, 250, 80, { cw: 50, rh: 44, size: 16 }); plot.label(ctx, '=', 420, 150, { size: 22, weight: 800 });
        drawMat(ctx, prod, 9, 460, 80, { cw: 50, rh: 44, size: 16 });
        plot.label(ctx, 'A', 110, 60, { size: 14, weight: 800, align: 'center' }); plot.label(ctx, 'A⁻¹', 320, 60, { size: 14, weight: 800, align: 'center' }); plot.label(ctx, 'I', 530, 60, { size: 14, weight: 800, align: 'center', color: '#16a34a' });
        calc.textContent = `det A = ${s(LA.det(D.P.A))} ≠ 0 → invertible;  ${D.R.steps.length} row operations`;
      }
    }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'System'));
    const bs = {};
    Object.entries(G.PRESETS).forEach(([k, P]) => { const b = kit.h('button', { class: 'btn btn-sm' + (k === pre ? ' on' : ''), type: 'button' }, P.name); bs[k] = b; b.addEventListener('click', () => { pre = k; Object.entries(bs).forEach(([j, x]) => x.classList.toggle('on', j === k)); kit.setFrames(build()); }); row.appendChild(b); });
    return { frames: build(), render };
  });
})();
