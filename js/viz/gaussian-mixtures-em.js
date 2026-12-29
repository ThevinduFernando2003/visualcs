/* VisualCS simulation — Gaussian mixtures and EM: a six-point E-step and M-step by hand, then EM on 300 points shown as a histogram with component curves and a responsibility-coloured rug, iteration by iteration, the log-likelihood curve, a k-means comparison and BIC for k = 1–4 (slider: number of components), from VCS.pai */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('gaussian-mixtures-em', function (kit) {
    const P = VCS.pai, plot = VCS.plot, X = P.DATA.x;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Gaussian mixture fitted by EM');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const COLS = ['#2563eb', '#dc2626', '#16a34a', '#d97706'], GREEN = '#16a34a', PURPLE = '#7c3aed';
    let K = 2;
    const sortTh = th => th.slice().sort((a, b) => a[1] - b[1]);
    const desc = th => sortTh(th).map(([w, m, v]) => `${w.toFixed(2)}·N(${m.toFixed(2)}, ${Math.sqrt(v).toFixed(2)}²)`).join(' + ');
    function build() {
      const f = [], T = P.TINY, I = P.TINY_INIT, r0 = P.eStep(T, I), th1 = P.mStep(T, r0);
      f.push({ s: 0, kind: 'tiny', T, I, th1, r0, t: `points ${T.join(', ')} · E-step γ₁ = ${r0.map(r => r[0].toFixed(2)).join(', ')} · M-step μ = ${th1.map(t => t[1].toFixed(2)).join(', ')}, σ² = ${th1.map(t => t[2].toFixed(2)).join(', ')}`, x: 'Hand example.' });
      const e = P.em(X, K), h = e.hist;
      f.push({ s: 1, kind: 'fit', th: h[0].th, ll: h[0].ll, it: 0, t: `initial guess (k = ${K}): ${desc(h[0].th)} · ℓ = ${h[0].ll.toFixed(2)}`, x: 'Initial guess.' });
      [1, 2, 3, 5, 10, 20].filter(t => t < h.length - 1).concat([h.length - 1]).forEach(t => f.push({ s: 2, kind: 'fit', th: h[t].th, ll: h[t].ll, it: t, t: `iteration ${t}: ${desc(h[t].th)} · ℓ = ${h[t].ll.toFixed(2)}`, x: 'EM iterations.' }));
      f.push({ s: 3, kind: 'll', hist: h, t: `log-likelihood never decreases: ${h[0].ll.toFixed(2)} → ${h[h.length - 1].ll.toFixed(2)} in ${e.its} iterations`, x: 'Log-likelihood.' });
      const km = P.kmeans1(X, K);
      f.push({ s: 4, kind: 'km', th: e.th, km: km.c.slice().sort((a, b) => a - b), t: `k-means centres ${km.c.slice().sort((a, b) => a - b).map(c => c.toFixed(2)).join(', ')} (hard labels) vs GMM means ${sortTh(e.th).map(t => t[1].toFixed(2)).join(', ')} with spreads ${sortTh(e.th).map(t => Math.sqrt(t[2]).toFixed(2)).join(', ')}`, x: 'k-means comparison.' });
      const bics = [1, 2, 3, 4].map(k => P.bic(P.em(X, k).ll, k, X.length)), best = bics.indexOf(Math.min(...bics)) + 1;
      f.push({ s: 5, kind: 'bic', bics, best, t: `BIC = −2ℓ + (3k − 1) ln ${X.length}: ${bics.map((b, i) => `k=${i + 1} ${b.toFixed(1)}`).join(', ')} → lowest at k = ${best}`, x: 'Choosing k.', end: true });
      return f;
    }
    const AX = { x0: 60, x1: 960, lo: -1, hi: 10, y0: 330, h: 250 }, sx = x => AX.x0 + (AX.x1 - AX.x0) * (x - AX.lo) / (AX.hi - AX.lo);
    function hist(ctx, th, scale) { const bw = 0.4, n = Math.round((AX.hi - AX.lo) / bw), c = new Array(n).fill(0); X.forEach(x => { const b = Math.floor((x - AX.lo) / bw); if (b >= 0 && b < n) c[b]++; });
      c.forEach((v, b) => { const d = v / (X.length * bw), hh = AX.h * d / scale; ctx.fillStyle = VCS.rgba('#94a3b8', 0.35); ctx.fillRect(sx(AX.lo + b * bw) + 1, AX.y0 - hh, sx(AX.lo + bw) - sx(AX.lo) - 2, hh); });
      plot.line(ctx, [[AX.x0, AX.y0], [AX.x1, AX.y0]], th.axis, 1.5); for (let v = 0; v <= 10; v += 2) plot.label(ctx, String(v), sx(v), AX.y0 + 18, { size: 11, align: 'center', color: th.muted }); }
    function curves(ctx, th, T, scale) { const pts = k => { const o = []; for (let x = AX.lo; x <= AX.hi; x += 0.05) o.push([sx(x), AX.y0 - AX.h * (k < 0 ? T.reduce((s, [w, m, v]) => s + w * P.normal(x, m, v), 0) : T[k][0] * P.normal(x, T[k][1], T[k][2])) / scale]); return o; };
      sortTh(T).forEach((_, k) => plot.line(ctx, pts(T.indexOf(sortTh(T)[k])), COLS[k], 2.5)); plot.line(ctx, pts(-1), th.text, 2, [6, 4]); }
    function rug(ctx, T) { const R = P.eStep(X, T), order = sortTh(T).map(t => T.indexOf(t)); X.forEach((x, i) => { const r = R[i], j = r.indexOf(Math.max(...r)), rank = order.indexOf(j); ctx.strokeStyle = VCS.rgba(COLS[rank], 0.25 + 0.75 * r[j]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx(x), AX.y0 + 26); ctx.lineTo(sx(x), AX.y0 + 44); ctx.stroke(); }); }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme(), scale = 0.4;
      if (fr.kind === 'tiny') {
        const lx = x => 100 + x * 90, y0 = 300, sc = 0.25, pdf = (T, k) => { const o = []; for (let x = -1; x <= 10; x += 0.05) o.push([lx(x), y0 - 220 * T[k][0] * P.normal(x, T[k][1], T[k][2]) / sc]); return o; };
        plot.line(ctx, [[lx(-1), y0], [lx(10), y0]], th.axis, 1.5); for (let v = 0; v <= 9; v++) plot.label(ctx, String(v), lx(v), y0 + 18, { size: 11, align: 'center', color: th.muted });
        [0, 1].forEach(k => { plot.line(ctx, pdf(fr.I, k), COLS[k], 2, [6, 4]); plot.line(ctx, pdf(fr.th1, k), COLS[k], 3); });
        fr.T.forEach((x, j) => { const g = fr.r0[j][0]; ctx.fillStyle = COLS[1]; ctx.fillRect(lx(x) - 16, y0 + 34, 32, 16); ctx.fillStyle = COLS[0]; ctx.fillRect(lx(x) - 16, y0 + 34, 32 * g, 16); ctx.beginPath(); ctx.arc(lx(x), y0, 6, 0, Math.PI * 2); ctx.fillStyle = th.text; ctx.fill(); plot.label(ctx, g.toFixed(2), lx(x), y0 + 66, { size: 12, mono: true, weight: 700, align: 'center', color: COLS[0] }); });
        plot.label(ctx, 'dashed = start (μ 2, 7; σ² 4) · solid = after one M-step · bars = responsibilities (blue = component 1)', 500, 40, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">HAND EXAMPLE</span><span class="ht-pill b">one E + M step</span>';
      } else if (fr.kind === 'fit' || fr.kind === 'km') {
        hist(ctx, th, scale); curves(ctx, th, fr.th, scale); rug(ctx, fr.th);
        if (fr.kind === 'km') fr.km.forEach(c => { plot.line(ctx, [[sx(c), 60], [sx(c), AX.y0]], PURPLE, 2.5, [3, 3]); plot.label(ctx, `k-means ${c.toFixed(2)}`, sx(c) + 6, 76, { size: 12, weight: 700, color: PURPLE }); });
        plot.label(ctx, 'grey = data histogram · coloured = components · dashed = mixture · rug colour/opacity = most likely component and its responsibility', 500, 410, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'km' ? 'GMM vs K-MEANS' : fr.it === 0 ? 'INITIAL GUESS' : 'EM'}</span><span class="ht-pill b">k = ${K}</span>${fr.kind === 'fit' ? `<span class="ht-pill">iteration ${fr.it}</span>` : ''}`;
      } else if (fr.kind === 'll') {
        const h = fr.hist, lo = h[0].ll, hi = h[h.length - 1].ll, x0 = 90, y0 = 60, w = 840, hh = 280, sy = v => y0 + hh - hh * (v - lo) / Math.max(1e-9, hi - lo);
        plot.line(ctx, [[x0, y0], [x0, y0 + hh], [x0 + w, y0 + hh]], th.axis, 1.5); plot.label(ctx, hi.toFixed(1), x0 - 6, y0 + 4, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, lo.toFixed(1), x0 - 6, y0 + hh + 4, { size: 11, align: 'right', color: th.muted });
        plot.line(ctx, h.map((q, t) => [x0 + w * t / Math.max(1, h.length - 1), sy(q.ll)]), GREEN, 3); plot.label(ctx, `iteration 0 → ${h.length - 1}`, x0 + w / 2, y0 + hh + 24, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'log-likelihood ℓ', x0, y0 - 14, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">LOG-LIKELIHOOD</span><span class="ht-pill g">monotone</span>';
      } else {
        const lo = Math.min(...fr.bics) - 30, hi = Math.max(...fr.bics) + 10; fr.bics.forEach((b, k) => { const x = 220 + k * 150, hh = 280 * (b - lo) / (hi - lo); ctx.fillStyle = k + 1 === fr.best ? GREEN : VCS.rgba('#94a3b8', 0.6); ctx.fillRect(x, 350 - hh, 90, hh); plot.label(ctx, b.toFixed(1), x + 45, 342 - hh, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `k = ${k + 1}`, x + 45, 372, { size: 13, align: 'center', color: th.muted }); });
        plot.label(ctx, 'lower BIC is better: fit (−2ℓ) plus a penalty of ln n per parameter', 500, 410, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">BIC</span><span class="ht-pill g">best k = ${fr.best}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'components k', 1, 4, 1, K, v => { K = Math.round(v); kit.setFrames(build(), true); }, v => `k = ${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
