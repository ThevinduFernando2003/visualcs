/* VisualCS simulation — proximity measures: Minkowski distances with an h slider and the matching unit ball, binary contingency tables for pairs of patients (symmetric vs asymmetric vs Jaccard), ordinal rank scaling, a mixed-type dissimilarity matrix built from its three parts, and cosine similarity of two term vectors (all computed by VCS.prox) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('proximity-measures', function (kit) {
    const X = VCS.prox, plot = VCS.plot, b = X.PATIENTS.map(X.bits), PAIRS = [[0, 1], [0, 2], [2, 1]];
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Minkowski, binary, ordinal, mixed and cosine proximity');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const HS = [1, 2, 3, Infinity]; let hi = 1, pi = 0;
    const hName = h => (h === 1 ? 'Manhattan' : h === 2 ? 'Euclidean' : h === Infinity ? 'supremum' : `h = ${h}`), f2 = v => v.toFixed(2);
    function build() {
      const h = HS[hi], [i, j] = PAIRS[pi], c = X.contingency(b[i], b[j]);
      return [
        { s: 1, ph: 'mink', t: `${hName(h)} distance (h = ${h === Infinity ? '∞' : h})`, x: 'The shape is every point at the same distance from x₁ as x₂. h = 1 gives a diamond (city blocks), h = 2 a circle, h → ∞ a square (only the largest coordinate difference counts). The matrix shrinks as h grows.' },
        { s: 2, ph: 'bin', t: `${X.PATIENTS[i][0]} vs ${X.PATIENTS[j][0]}: q = ${c.q}, r = ${c.r}, s = ${c.s}, t = ${c.t}`, x: `Gender is symmetric and set aside; the six symptoms and tests are asymmetric (Y/P = 1). Shared negatives (t) are ignored: d = (r + s)/(q + r + s) = ${f2(X.asymmetric(c))}. Counting them, as the symmetric formula does, gives ${f2(X.symmetric(c))} — everyone would look similar.` },
        { s: 3, ph: 'ord', t: 'Ordinal: ranks scaled to [0, 1]', x: 'fair < good < excellent become ranks 1, 2, 3 and then z = (r − 1)/(M − 1) = 0, 0.5, 1. After that the attribute is treated like a numeric one.' },
        { s: 4, ph: 'mixed', t: 'Mixed types: average the per-attribute matrices', x: 'Nominal (0 or 1), ordinal (|Δz|) and numeric (|Δ| ÷ range 42) dissimilarities all lie in [0, 1]; their average is the combined matrix. Objects 1 and 4 are closest.' },
        { s: 5, ph: 'cos', t: 'Cosine similarity of two documents', x: 'Ten term counts per document. The dot product divided by both lengths is the cosine of the angle between them: 0.94 — almost the same direction, even though the documents differ in length.', end: true }
      ];
    }
    function mat(ctx, x0, y0, M, labs, title, col, cw = 56) { plot.label(ctx, title, x0, y0 - 8, { size: 12.5, weight: 800, color: col }); const rows = [['', ...labs], ...labs.map((l, r) => [l, ...labs.map((_, k) => (k < r ? f2(M[r][k]) : k === r ? '0' : ''))])]; plot.table(ctx, x0, y0, rows, { colW: [34, ...labs.map(() => cw)], rowH: 26, head: true, size: 11.5, mono: true, fill: (r, k) => (r && k && k - 1 < r - 1 ? VCS.rgba(col, 0.08 + 0.4 * M[r - 1][k - 1] / Math.max(...M.flat())) : null) }); }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), h = HS[hi];
      head.innerHTML = `<span class="ht-pill">h = ${h === Infinity ? '∞' : h}: d(x₁, x₂) = ${f2(X.minkowski(X.PTS[0], X.PTS[1], h))}</span><span class="ht-pill b">Jack–Mary 0.33 · Jack–Jim 0.67 · Jim–Mary 0.75</span><span class="ht-pill g">mixed min 0.13 (1, 4)</span><span class="ht-pill">cos(D1, D2) = ${f2(X.cosine(X.D1, X.D2))}</span>`;
      if (fr.ph === 'mink') {
        const S = 52, Xp = x => 70 + x * S, Yp = y => 370 - y * S, r = X.minkowski(X.PTS[0], X.PTS[1], h), c0 = X.PTS[0];
        plot.line(ctx, [[Xp(-0.5), Yp(0)], [Xp(6.5), Yp(0)]], th.axis, 1); plot.line(ctx, [[Xp(0), Yp(-0.4)], [Xp(0), Yp(6.6)]], th.axis, 1); for (let v = 1; v <= 6; v++) { plot.label(ctx, String(v), Xp(v), Yp(0) + 14, { size: 10, align: 'center', color: th.muted }); plot.label(ctx, String(v), Xp(0) - 8, Yp(v) + 4, { size: 10, align: 'right', color: th.muted }); }
        const ball = []; for (let a = 0; a <= 360; a += 2) { const t = a * Math.PI / 180, cx = Math.cos(t), cy = Math.sin(t), n = h === Infinity ? Math.max(Math.abs(cx), Math.abs(cy)) : Math.pow(Math.abs(cx) ** h + Math.abs(cy) ** h, 1 / h); ball.push([Xp(c0[0] + r * cx / n), Yp(c0[1] + r * cy / n)]); }
        ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.1); ctx.beginPath(); ball.forEach((p, q) => (q ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); ctx.restore(); plot.line(ctx, ball, PURPLE, 2);
        if (h === 1) plot.line(ctx, [[Xp(1), Yp(2)], [Xp(3), Yp(2)], [Xp(3), Yp(5)]], AMBER, 2.5, [5, 3]); else if (h === Infinity) plot.line(ctx, [[Xp(1), Yp(2)], [Xp(1), Yp(5)]], AMBER, 2.5, [5, 3]); else plot.line(ctx, [[Xp(1), Yp(2)], [Xp(3), Yp(5)]], AMBER, 2.5, [5, 3]);
        X.PTS.forEach((p, q) => { plot.circle(ctx, Xp(p[0]), Yp(p[1]), 6, BLUE, { fill: BLUE }); plot.label(ctx, `x${'₁₂₃₄'[q]} (${p.join(', ')})`, Xp(p[0]) + 9, Yp(p[1]) - 8, { size: 12, weight: 800 }); });
        mat(ctx, 520, 50, X.matrix(X.PTS, (a, c) => X.minkowski(a, c, h)), ['x₁', 'x₂', 'x₃', 'x₄'], `${hName(h)} dissimilarity matrix`, PURPLE, 70);
        plot.label(ctx, 'metric: d ≥ 0, symmetric, triangle inequality — ' + (X.isMetric(X.PTS, (a, c) => X.minkowski(a, c, h)) ? 'all hold' : 'violated'), 520, 230, { size: 12, color: GREEN });
        calc.textContent = `d(x₁, x₂) = (|1 − 3|^h + |2 − 5|^h)^(1/h) = ${f2(r)} for h = ${h === Infinity ? '∞ (max of 2 and 3)' : h}`; return;
      }
      if (fr.ph === 'bin') {
        const [a, c2] = PAIRS[pi], ct = X.contingency(b[a], b[c2]), rows = [['name', ...X.BIN_ATTRS], ...X.PATIENTS.map(p => [p[0], ...p.slice(1)])];
        plot.table(ctx, 20, 30, rows, { colW: [70, 70, 60, 60, 66, 66, 66, 66], rowH: 34, head: true, size: 12.5, mono: true, fill: (r, k) => { if (!r || k < 2 || (r - 1 !== a && r - 1 !== c2)) return k === 1 && r ? VCS.rgba(GREY, 0.15) : null; const u = b[a][k - 2], v = b[c2][k - 2]; return VCS.rgba(u && v ? GREEN : u || v ? AMBER : GREY, u && v ? 0.3 : u || v ? 0.25 : 0.08); } });
        plot.label(ctx, 'gender: symmetric (excluded) · Y/P = 1, N = 0', 20, 180, { size: 12, color: th.muted });
        plot.table(ctx, 620, 40, [['', `${X.PATIENTS[c2][0]} = 1`, `${X.PATIENTS[c2][0]} = 0`], [`${X.PATIENTS[a][0]} = 1`, `q = ${ct.q}`, `r = ${ct.r}`], [`${X.PATIENTS[a][0]} = 0`, `s = ${ct.s}`, `t = ${ct.t}`]], { colW: [100, 100, 100], rowH: 40, head: true, size: 13, mono: true, fill: (r, k) => (r === 1 && k === 1 ? VCS.rgba(GREEN, 0.3) : r && k && r + k === 3 ? VCS.rgba(AMBER, 0.25) : r === 2 && k === 2 ? VCS.rgba(GREY, 0.12) : null) });
        [['asymmetric (r + s)/(q + r + s)', f2(X.asymmetric(ct)), PURPLE], ['symmetric (r + s)/(q + r + s + t)', f2(X.symmetric(ct)), th.muted], ['Jaccard similarity q/(q + r + s)', f2(X.jaccard(ct)), GREEN]].forEach(([lab, v, col], q) => { plot.label(ctx, lab, 620, 230 + q * 46, { size: 13, color: col }); plot.label(ctx, v, 960, 230 + q * 46, { size: 16, weight: 800, mono: true, align: 'right', color: col }); });
        calc.textContent = 'all pairs (asymmetric): ' + PAIRS.map(([u, v]) => `${X.PATIENTS[u][0]}–${X.PATIENTS[v][0]} ${f2(X.asymmetric(X.contingency(b[u], b[v])))}`).join(' · '); return;
      }
      if (fr.ph === 'ord') {
        X.ORDER.forEach((g, q) => { const y = 300 - q * 110; plot.label(ctx, g, 80, y + 5, { size: 16, weight: 800, align: 'right' }); plot.label(ctx, `rank ${q + 1}`, 140, y + 5, { size: 14, mono: true, color: th.muted }); plot.arrow(ctx, 220, y, 330, y, AMBER, { w: 2 }); plot.label(ctx, `z = (${q + 1} − 1)/(3 − 1) = ${f2(X.ordinalZ(g))}`, 350, y + 5, { size: 14, mono: true, color: PURPLE }); });
        mat(ctx, 700, 70, X.mixed().dord, ['1', '2', '3', '4'], 'ordinal |z_i − z_j| (test-2)', PURPLE);
        plot.label(ctx, 'objects: 1 excellent, 2 fair, 3 good, 4 excellent', 700, 250, { size: 12, color: th.muted });
        calc.textContent = 'z values: ' + X.MIXED.map((o, q) => `${q + 1}: ${f2(X.ordinalZ(o[1]))}`).join(', '); return;
      }
      if (fr.ph === 'mixed') {
        const m = X.mixed(), L = ['1', '2', '3', '4'];
        plot.table(ctx, 20, 30, [['obj', 'test-1 (nominal)', 'test-2 (ordinal)', 'test-3 (numeric)'], ...X.MIXED.map((o, q) => [String(q + 1), o[0], o[1], String(o[2])])], { colW: [50, 130, 130, 130], rowH: 30, head: true, size: 12, mono: true });
        mat(ctx, 20, 230, m.dn, L, 'nominal', BLUE, 44); mat(ctx, 260, 230, m.dord, L, 'ordinal', AMBER, 44); mat(ctx, 500, 230, m.dnum, L, `numeric /${m.range}`, GREEN, 44); mat(ctx, 740, 230, m.d, L, 'combined (mean)', PURPLE, 50);
        plot.label(ctx, 'd(i, j) = Σ δ_f d_f / Σ δ_f — here all δ = 1, so the mean of the three', 500, 60, { size: 13, color: PURPLE }); plot.label(ctx, 'd(1, 4) = (0 + 0 + 17/42) / 3 = 0.13', 500, 90, { size: 14, weight: 800, mono: true, color: PURPLE });
        calc.textContent = 'combined: ' + m.d.flatMap((row, r) => row.map((v, k) => `d(${r + 1},${k + 1}) ${f2(v)}`)).join(' · '); return;
      }
      const mx = Math.max(...X.D1, ...X.D2), bw = 22;
      X.D1.forEach((v, q) => { const x = 40 + q * 54; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.8); ctx.fillRect(x, 330 - v / mx * 200, bw, v / mx * 200); ctx.fillStyle = VCS.rgba(AMBER, 0.8); ctx.fillRect(x + bw + 2, 330 - X.D2[q] / mx * 200, bw, X.D2[q] / mx * 200); ctx.restore(); plot.label(ctx, `t${q + 1}`, x + bw, 348, { size: 11, align: 'center', color: th.muted }); });
      plot.line(ctx, [[34, 330], [580, 330]], th.axis, 1); plot.label(ctx, '■ D1', 40, 100, { size: 13, weight: 800, color: BLUE }); plot.label(ctx, '■ D2', 100, 100, { size: 13, weight: 800, color: AMBER });
      const cs = X.cosine(X.D1, X.D2), th0 = Math.acos(cs), ox = 680, oy = 320, L1 = 250;
      plot.arrow(ctx, ox, oy, ox + L1, oy, BLUE, { w: 3 }); plot.arrow(ctx, ox, oy, ox + L1 * Math.cos(th0), oy - L1 * Math.sin(th0), AMBER, { w: 3 });
      ctx.save(); ctx.strokeStyle = PURPLE; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox, oy, 70, -th0, 0); ctx.stroke(); ctx.restore(); plot.label(ctx, `θ = ${(th0 * 180 / Math.PI).toFixed(1)}°`, ox + 80, oy - 14, { size: 13, weight: 800, color: PURPLE });
      plot.label(ctx, `cos θ = ${X.dot(X.D1, X.D2)} / (${X.len(X.D1).toFixed(2)} × ${X.len(X.D2).toFixed(2)}) = ${f2(cs)}`, 620, 120, { size: 14, weight: 800, mono: true, color: PURPLE });
      calc.textContent = `D1 = (${X.D1.join(', ')}), D2 = (${X.D2.join(', ')})`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'Minkowski h', 0, 3, 1, hi, v => { hi = v; kit.setFrames(build(), true); }, v => (HS[v] === Infinity ? '∞' : String(HS[v])));
    kit.slider(ctrl, 'patient pair', 0, 2, 1, pi, v => { pi = v; kit.setFrames(build(), true); }, v => PAIRS[v].map(q => X.PATIENTS[q][0]).join(' – '));
    return { frames: build(), render };
  });
})();
