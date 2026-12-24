/* VisualCS simulation — parallel divide-and-conquer: measured span of merge sort with a serial merge vs P-MERGE as n doubles (slider max n), one P-MERGE split on a small example, a reduction tree level by level, and Hillis–Steele vs Blelloch scans, from VCS.pdc */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('parallel-divide-and-conquer', function (kit) {
    const P = VCS.pdc, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'The combine step sets the span');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    const X = [3, 1, 7, 0, 4, 1, 6, 3];
    let K = 12;
    function build() {
      const f = [], pts = []; let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let k = 2; k <= K; k++) { const a = Array.from({ length: 1 << k }, () => Math.floor(r() * 1e6)), v1 = P.msort(a, false), v2 = P.msort(a, true); pts.push({ k, n: 1 << k, s1: v1.span, s2: v2.span, w1: v1.work, w2: v2.work }); }
      const last = pts[pts.length - 1];
      f.push({ s: 2, kind: 'ms', pts, upto: 1, t: 'Merge sort with spawned halves: span is dominated by the serial merge', x: 'T∞(n) = T∞(n/2) + Θ(n) = Θ(n): the top-level merge alone walks every element. Parallelism n lg n / n = lg n.' });
      f.push({ s: 3, kind: 'ms', pts, upto: 2, t: `With P-MERGE: span ${last.s2} vs ${last.s1} at n = ${last.n} (parallelism ${(last.w2 / last.s2).toFixed(0)} vs ${(last.w1 / last.s1).toFixed(0)})`, x: 'T∞(n) = T∞(n/2) + Θ(lg² n) = Θ(lg³ n). Log scale: the serial-merge span doubles with n, the P-MERGE span barely grows.' });
      f.push({ s: 3, kind: 'pm', t: 'P-MERGE: median 9 of the longer run; binary search puts it between 5 and 10 in the shorter run', x: 'x lands at q₃ = 3 + 2 = position 5. Left parts [1 4 6] + [3 5] and right parts [12 15 18] + [10 20] now merge independently, each with at most 3n/4 elements.' });
      const R = P.reduce(X); R.levels.forEach((lv, k) => f.push({ s: 4, kind: 'red', R, upto: k, t: k ? `Reduction level ${k}: ${lv.join(', ')}` : `Sum-reduce [${X.join(' ')}]`, x: `Pairwise combines in a tree: ${R.ops} operations in ${R.steps} parallel steps. Works for any associative operator with an identity.` }));
      const H = P.scanHS(X), B = P.scanBlelloch(X);
      f.push({ s: 5, kind: 'scan', H, B, t: `Scan: Hillis–Steele ${H.ops} ops in ${H.steps} steps; Blelloch ${B.ops} ops in ${2 * Math.log2(X.length)} steps`, x: 'Hillis–Steele adds the value 1, 2, 4 … places back (inclusive, n lg n work). Blelloch’s up-sweep and down-sweep give the exclusive scan with ≈ 2n work — work-efficient.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'ms') {
        const pts = fr.pts, maxS = Math.log2(Math.max(...pts.map(p => p.s1))), sx = k => 100 + (k - 2) / (K - 2) * 820, sy = v => 350 - Math.log2(v) / maxS * 300;
        plot.line(ctx, [[100, 350], [920, 350]], th.axis, 1); plot.line(ctx, [[100, 350], [100, 40]], th.axis, 1);
        pts.forEach(p => plot.label(ctx, '2' + String(p.k).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''), sx(p.k), 372, { size: 12, align: 'center', color: th.muted }));
        [8, 64, 512, 4096].forEach(v => { if (Math.log2(v) <= maxS) plot.label(ctx, String(v), 90, sy(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        plot.line(ctx, pts.map(p => [sx(p.k), sy(p.s1)]), RED, 2.5); pts.forEach(p => plot.point(ctx, sx(p.k), sy(p.s1), 'circle', RED, 4));
        plot.label(ctx, 'serial merge: span Θ(n)', sx(K) - 10, sy(pts[pts.length - 1].s1) - 12, { size: 13, weight: 700, align: 'right', color: RED });
        if (fr.upto > 1) { plot.line(ctx, pts.map(p => [sx(p.k), sy(p.s2)]), GREEN, 2.5); pts.forEach(p => plot.point(ctx, sx(p.k), sy(p.s2), 'circle', GREEN, 4)); plot.label(ctx, 'P-MERGE: span Θ(lg³ n)', sx(K) - 10, sy(pts[pts.length - 1].s2) + 22, { size: 13, weight: 700, align: 'right', color: GREEN }); }
        plot.label(ctx, 'measured span (log scale) vs n', 110, 30, { size: 13, weight: 700, color: th.muted });
        head.innerHTML = `<span class="ht-pill">n up to ${1 << K}</span><span class="ht-pill b">serial-merge span ${pts[pts.length - 1].s1}</span><span class="ht-pill g">P-MERGE span ${pts[pts.length - 1].s2}</span>`;
      } else if (fr.kind === 'pm') {
        const L1 = [1, 4, 6, 9, 12, 15, 18], L2 = [3, 5, 10, 20], cw = 56, box = (x, y, v, c, a = 0.18) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.fillRect(x, y, cw - 6, 40); ctx.strokeStyle = c; ctx.strokeRect(x, y, cw - 6, 40); ctx.restore(); plot.label(ctx, String(v), x + (cw - 6) / 2, y + 26, { size: 15, weight: 800, align: 'center', color: th.text }); };
        plot.label(ctx, 'longer run', 40, 80, { size: 13, weight: 700, color: th.muted }); plot.label(ctx, 'shorter run', 40, 170, { size: 13, weight: 700, color: th.muted }); plot.label(ctx, 'output', 40, 300, { size: 13, weight: 700, color: th.muted });
        L1.forEach((v, k) => box(160 + k * cw, 55, v, v === 9 ? AMBER : k < 3 ? BLUE : PURPLE, v === 9 ? 0.6 : 0.18));
        L2.forEach((v, k) => box(160 + k * cw, 145, v, k < 2 ? BLUE : PURPLE));
        plot.arrow(ctx, 160 + 2 * cw - 3, 200, 160 + 2 * cw - 3, 230, AMBER, { w: 2 }); plot.label(ctx, 'binary search: insert 9 here', 160 + 2 * cw + 6, 222, { size: 12, weight: 700, color: AMBER });
        [1, 3, 4, 5, 6, 9, 10, 12, 15, 18, 20].forEach((v, k) => box(160 + k * cw, 275, v, k === 5 ? AMBER : k < 5 ? BLUE : PURPLE, k === 5 ? 0.6 : 0.18));
        plot.label(ctx, 'left merge (spawned)', 160, 345, { size: 12, weight: 700, color: BLUE }); plot.label(ctx, 'right merge (in parallel)', 160 + 6 * cw, 345, { size: 12, weight: 700, color: PURPLE });
        head.innerHTML = '<span class="ht-pill">P-MERGE</span><span class="ht-pill b">median x = 9</span><span class="ht-pill g">q₃ = 5</span>';
      } else if (fr.kind === 'red') {
        const R = fr.R; R.levels.forEach((lv, k) => { if (k > fr.upto) return; const y = 50 + k * 85, w = 880 / lv.length; lv.forEach((v, j) => { const x = 60 + j * w + w / 2; plot.circle(ctx, x, y, 22, k === fr.upto ? AMBER : BLUE, { fill: VCS.rgba(k === fr.upto ? AMBER : BLUE, 0.2), lw: 2 }); plot.label(ctx, String(v), x, y + 5, { size: 14, weight: 800, align: 'center', color: th.text }); if (k > 0) { const pw = 880 / R.levels[k - 1].length; [2 * j, 2 * j + 1].forEach(c => { if (c < R.levels[k - 1].length) plot.line(ctx, [[60 + c * pw + pw / 2, y - 63], [x, y - 22]], VCS.rgba(th.axis, 0.8), 1.4); }); } }); plot.label(ctx, 'step ' + k, 20, y + 5, { size: 11, color: th.muted }); });
        head.innerHTML = `<span class="ht-pill">n = 8</span><span class="ht-pill b">${R.ops} ops</span><span class="ht-pill g">${R.steps} steps</span>`;
      } else {
        const H = fr.H, B = fr.B, cw = 52;
        plot.label(ctx, 'Hillis–Steele (inclusive)', 40, 34, { size: 13, weight: 800, color: BLUE });
        H.snaps.forEach((row, k) => { plot.label(ctx, k ? `d=${1 << (k - 1)}` : 'input', 40, 72 + k * 46, { size: 11, color: th.muted }); row.forEach((v, j) => { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, k === H.snaps.length - 1 ? 0.35 : 0.1); ctx.fillRect(110 + j * cw, 52 + k * 46, cw - 6, 32); ctx.restore(); plot.label(ctx, String(v), 110 + j * cw + (cw - 6) / 2, 74 + k * 46, { size: 13, weight: 700, align: 'center', color: th.text }); }); });
        plot.label(ctx, 'Blelloch (exclusive)', 560, 34, { size: 13, weight: 800, color: GREEN });
        [['input', X], ['output', B.out]].forEach(([l, row], k) => { plot.label(ctx, l, 560, 72 + k * 92, { size: 11, color: th.muted }); row.forEach((v, j) => { ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, k ? 0.35 : 0.1); ctx.fillRect(612 + j * 46, 82 + k * 92 - 30, 40, 32); ctx.restore(); plot.label(ctx, String(v), 612 + j * 46 + 20, 74 + k * 92, { size: 13, weight: 700, align: 'center', color: th.text }); }); });
        plot.label(ctx, `work: ${H.ops} vs ${B.ops} ops`, 560, 270, { size: 14, weight: 800, color: AMBER });
        plot.label(ctx, 'at n = 65 536: 983 041 vs 131 070', 560, 298, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">scan of 8</span><span class="ht-pill b">HS ${H.ops} ops</span><span class="ht-pill g">Blelloch ${B.ops} ops</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'largest n = 2^k', 8, 14, 1, K, v => { K = Math.round(v); kit.setFrames(build(), true); }, v => `2^${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
