/* VisualCS simulation — two pointers, windows and prefix sums: opposite-end pointers closing in on a pair sum, a window sliding over a string without repeated letters, a window shrinking to the shortest run with sum ≥ 15, prefix-sum bars answering a range sum, a hash map of prefix sums counting subarrays with sum 7, and a 2-D summed-area lookup (slider: pair-sum target), from VCS.tq */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('two-pointers-prefix-sums', function (kit) {
    const Q = VCS.tq, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Two pointers and prefix sums');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const A = Q.SORTED, S = 'abcabcbbxyzab', R = Q.ARR, C = [3, 4, -7, 1, 3, 3, 1, -4], M = [[3, 0, 1, 4], [5, 6, 3, 2], [1, 2, 0, 1], [4, 1, 0, 1]];
    let target = 61;
    function row(ctx, th, vals, y, o = {}) {
      const w = o.w || Math.min(78, 880 / vals.length);
      vals.forEach((v, i) => { const x = 60 + i * w, c = o.col ? o.col(i) : null; ctx.fillStyle = c ? VCS.rgba(c, 0.3) : 'transparent'; ctx.fillRect(x, y, w - 6, 46); ctx.strokeStyle = c || VCS.rgba('#94a3b8', 0.6); ctx.lineWidth = c ? 2 : 1; ctx.strokeRect(x, y, w - 6, 46); plot.label(ctx, String(v), x + (w - 6) / 2, y + 30, { size: 17, weight: 800, mono: !!o.mono, align: 'center', color: th.text }); if (o.idx !== false) plot.label(ctx, String(i), x + (w - 6) / 2, y + 62, { size: 10.5, mono: true, align: 'center', color: th.muted }); });
      return i => 60 + i * w + (w - 6) / 2;
    }
    function build() {
      const f = [], ps = Q.pairSum(A, target), lu = Q.longestUnique(S), mw = Q.minWindow(R, 15), P = Q.prefix(R), ck = Q.countSumK(C, 7);
      ps.trace.forEach(([i, j, s], k) => f.push({ s: 0, kind: 'pair', i, j, sum: s, t: `a[${i}] + a[${j}] = ${A[i]} + ${A[j]} = ${s}` + (s === target ? ` = ${target}: found` : s < target ? ` < ${target} → i++` : ` > ${target} → j−−`) + (k === ps.trace.length - 1 && !ps.pair ? ` → pointers meet: no pair sums to ${target}` : ''), x: 'Each move rules out every pair that uses the abandoned element.' }));
      if (!ps.pair) f.push({ s: 0, kind: 'pair', i: -1, j: -1, t: `checked in ${ps.trace.length} steps instead of 55 pairs: no pair sums to ${target}`, x: 'The pointers met without a match.' });
      let best = 0; lu.trace.forEach(([lo, hi, w], k) => { const nb = w.length > best; if (nb) best = w.length; f.push({ s: 1, kind: 'win', lo, hi, best, t: `hi = ${hi} ('${S[hi]}'): window “${w}”${nb ? ' — new longest (' + w.length + ')' : ''}`, x: 'On a repeat, lo jumps just past the earlier copy; lo never moves left.' }); });
      const bestUpTo = h => { let b = null; for (let r = 0; r <= h; r++) for (let l = 0; l <= r; l++) { const sm = R.slice(l, r + 1).reduce((x, y) => x + y, 0); if (sm >= 15 && (!b || r - l < b[1] - b[0])) b = [l, r]; } return b; }; /* brute force, for the outline only */
      mw.trace.forEach(([lo, hi, sum], k) => f.push({ s: 2, kind: 'minw', lo, hi, sum, bw: bestUpTo(hi), t: `add a[${hi}] = ${R[hi]}, shrink while sum ≥ 15 → window starts at ${lo}, sum ${sum}` + (k === mw.trace.length - 1 ? ` · shortest: a[${mw.best[0]}..${mw.best[1]}] (length ${mw.len}), ${mw.moves} pointer moves` : ''), x: 'Works because all numbers are positive: removing one always lowers the sum.' }));
      f.push({ s: 3, kind: 'prefix', P, t: `P = [${P.join(', ')}] · sum(a[2..6]) = P[7] − P[2] = ${P[7]} − ${P[2]} = ${P[7] - P[2]}`, x: 'One subtraction per query, after one pass to build P.' });
      ck.trace.forEach(([i, p, add, cnt], k) => f.push({ s: 4, kind: 'count', i, p, add, cnt, t: `i = ${i}: P = ${p}; earlier P − 7 = ${p - 7} seen ${add}× → count ${cnt}`, x: 'Two equal-gap prefix sums bracket a subarray with sum 7.' }));
      const P2 = Q.prefix2D(M);
      f.push({ s: 5, kind: 'grid', P2, t: `rows 1–2, cols 1–2: P[3][3] − P[1][3] − P[3][1] + P[1][1] = ${P2[3][3]} − ${P2[1][3]} − ${P2[3][1]} + ${P2[1][1]} = ${Q.rect(P2, 1, 1, 2, 2)}`, x: 'Inclusion–exclusion: the top-left block is subtracted twice, so add it back once.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'pair') {
        const X = row(ctx, th, A, 170, { col: k => k === fr.i || k === fr.j ? (fr.sum === target ? GREEN : AMBER) : (fr.i >= 0 && (k < fr.i || k > fr.j)) ? null : BLUE });
        if (fr.i >= 0) { plot.label(ctx, 'i', X(fr.i), 150, { size: 16, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, 'j', X(fr.j), 150, { size: 16, weight: 800, align: 'center', color: PURPLE }); }
        plot.label(ctx, `target ${target}`, 60, 80, { size: 16, weight: 800, color: th.text });
        head.innerHTML = `<span class="ht-pill">TWO POINTERS</span><span class="ht-pill ${fr.sum === target ? 'g' : 'b'}">${fr.sum ?? 'done'}</span>`;
      } else if (fr.kind === 'win') {
        row(ctx, th, [...S], 170, { mono: true, col: k => k >= fr.lo && k <= fr.hi ? (k === fr.hi ? AMBER : GREEN) : null });
        plot.label(ctx, `window length ${fr.hi - fr.lo + 1} · best so far ${fr.best}`, 60, 110, { size: 15, weight: 800, color: th.text });
        head.innerHTML = `<span class="ht-pill">SLIDING WINDOW</span><span class="ht-pill g">best ${fr.best}</span>`;
      } else if (fr.kind === 'minw') {
        row(ctx, th, R, 170, { col: k => k >= fr.lo && k <= fr.hi ? BLUE : null });
        plot.label(ctx, `current window sum ${fr.sum} (below 15 again after shrinking)`, 60, 110, { size: 14, weight: 800, color: th.text });
        if (fr.bw) { const w = Math.min(78, 880 / R.length); ctx.strokeStyle = GREEN; ctx.lineWidth = 4; ctx.strokeRect(56 + fr.bw[0] * w, 162, (fr.bw[1] - fr.bw[0] + 1) * w - 2, 62); plot.label(ctx, `best so far: a[${fr.bw[0]}..${fr.bw[1]}], length ${fr.bw[1] - fr.bw[0] + 1}`, 60, 290, { size: 15, weight: 800, color: GREEN }); }
        head.innerHTML = `<span class="ht-pill">SHORTEST WINDOW</span><span class="ht-pill b">[${fr.lo}, ${fr.hi}]</span>`;
      } else if (fr.kind === 'prefix') {
        row(ctx, th, R, 60, { col: k => k >= 2 && k <= 6 ? GREEN : null }); const mx = fr.P[fr.P.length - 1];
        fr.P.forEach((p, k) => { const x = 60 + k * 80, h = p / mx * 200, c = k === 2 || k === 7 ? AMBER : PURPLE; ctx.fillStyle = VCS.rgba(c, 0.5); ctx.fillRect(x, 400 - h, 50, h); plot.label(ctx, String(p), x + 25, 395 - h, { size: 12, weight: 800, align: 'center', color: th.text }); plot.label(ctx, 'P' + k, x + 25, 418, { size: 11, mono: true, align: 'center', color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">PREFIX SUMS</span><span class="ht-pill g">= 21</span>';
      } else if (fr.kind === 'count') {
        row(ctx, th, C, 80, { col: k => k === fr.i ? AMBER : k < fr.i ? BLUE : null });
        const seen = new Map([[0, 1]]); let p = 0; for (let k = 0; k < fr.i; k++) { p += C[k]; seen.set(p, (seen.get(p) || 0) + 1); }
        plot.label(ctx, `prefix-sum counts before index ${fr.i}:`, 60, 200, { size: 14, weight: 800, color: th.text });
        [...seen.entries()].sort((a, b) => a[0] - b[0]).forEach(([k, v], j) => { const hit = k === fr.p - 7; ctx.fillStyle = VCS.rgba(hit ? GREEN : PURPLE, hit ? 0.45 : 0.15); ctx.fillRect(60 + j * 92, 215, 84, 50); plot.label(ctx, `${k}: ${v}`, 102 + j * 92, 246, { size: 15, weight: 800, mono: true, align: 'center', color: th.text }); });
        plot.label(ctx, `P = ${fr.p}, look up P − 7 = ${fr.p - 7} → +${fr.add}`, 60, 310, { size: 15, weight: 800, color: fr.add ? GREEN : th.muted });
        plot.label(ctx, `subarrays with sum 7 so far: ${fr.cnt}`, 60, 345, { size: 15, weight: 800, color: th.text });
        head.innerHTML = `<span class="ht-pill">HASH MAP</span><span class="ht-pill g">${fr.cnt}</span>`;
      } else {
        const cs = 62, x0 = 80, y0 = 80;
        M.forEach((r, y) => r.forEach((v, x) => { const inR = y >= 1 && y <= 2 && x >= 1 && x <= 2; ctx.fillStyle = inR ? VCS.rgba(GREEN, 0.35) : 'transparent'; ctx.fillRect(x0 + x * cs, y0 + y * cs, cs - 4, cs - 4); ctx.strokeStyle = inR ? GREEN : VCS.rgba('#94a3b8', 0.6); ctx.strokeRect(x0 + x * cs, y0 + y * cs, cs - 4, cs - 4); plot.label(ctx, String(v), x0 + x * cs + 29, y0 + y * cs + 36, { size: 18, weight: 800, align: 'center', color: th.text }); }));
        plot.table(ctx, 470, 60, [['P', '0', '1', '2', '3', '4']].concat(fr.P2.map((r, k) => [String(k)].concat(r.map(String)))), { colW: [40, 56, 56, 56, 56, 56], rowH: 30, head: true, fill: (r, c) => r && c && ((r - 1 === 3 && c - 1 === 3) || (r - 1 === 1 && c - 1 === 1)) ? VCS.rgba(GREEN, 0.35) : r && c && ((r - 1 === 1 && c - 1 === 3) || (r - 1 === 3 && c - 1 === 1)) ? VCS.rgba(RED, 0.3) : null });
        plot.label(ctx, 'green corners added, red corners subtracted', 470, 280, { size: 13, weight: 800, color: th.text });
        head.innerHTML = '<span class="ht-pill">2-D PREFIX SUMS</span><span class="ht-pill g">= 11</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'pair-sum target', 7, 163, 1, target, v => { target = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
