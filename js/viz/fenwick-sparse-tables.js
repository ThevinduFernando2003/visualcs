/* VisualCS simulation — Fenwick trees and sparse tables: node ranges drawn as bars by lowbit level, a prefix query stripping the lowest bit, an update climbing by adding it, inversion counting by a right-to-left sweep, a sparse table built row by row, and an O(1) range-minimum query from two overlapping blocks (slider: i for prefix(i)), from VCS.tqb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('fenwick-sparse-tables', function (kit) {
    const Q = VCS.tqb, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Fenwick tree and sparse table');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const A = Q.DATA, n = A.length, CW = 100, X0 = 120;
    let I = 6;
    const lv = i => Math.log2(i & -i);
    function build() {
      const f = [], t = Q.fenBuild(A);
      [0, 1, 2, 3].forEach(L => f.push({ s: 0, kind: 'fen', t0: t, show: L, t: `level ${L}: nodes with lowbit ${1 << L} → ` + t.map((v, i) => i && lv(i) === L ? `tree[${i}] = ${v} (a[${Q.fenCover(i).join('..')}])` : null).filter(Boolean).join(', '), x: 'tree[i] sums the lowbit(i) elements that end at i.' }));
      const p = Q.fenSum(t, I);
      p.path.forEach((i, k) => f.push({ s: 1, kind: 'fen', t0: t, show: 3, q: p.path.slice(0, k + 1), t: `i = ${i} (${Q.bin(i, 4)}): add tree[${i}] = ${t[i]}` + (k === p.path.length - 1 ? ` → i = 0, prefix(${I}) = ${p.s}` : ` → i − lowbit = ${i - (i & -i)}`), x: 'Clearing the lowest 1-bit each time: at most log₂ n steps.' }));
      const t2 = t.slice(), up = Q.fenAdd(t2, 3, 4), p6 = Q.fenSum(t, 6).s, p2 = Q.fenSum(t, 2).s;
      f.push({ s: 2, kind: 'fen', t0: t, show: 3, q: [6, 4], q2: [2], t: `sum(3..6) = prefix(6) − prefix(2) = ${p6} − ${p2} = ${p6 - p2}`, x: 'Any range is a difference of two prefixes.' });
      up.forEach((i, k) => { const tt = t.slice(); up.slice(0, k + 1).forEach(j => tt[j] += 4); f.push({ s: 2, kind: 'fen', t0: tt, a: 3, show: 3, u: up.slice(0, k + 1), t: `add(3, +4): tree[${i}] += 4 → ${tt[i]}` + (k === up.length - 1 ? ` · next ${i + (i & -i)} > 8, stop · sum(3..6) is now ${Q.fenSum(t2, 6).s - Q.fenSum(t2, 2).s}` : ` → i + lowbit = ${i + (i & -i)}`), x: 'Updates climb to every node whose range contains position 3.' }); });
      const inv = Q.inversions(A);
      for (let j = n - 1; j >= 0; j--) f.push({ s: 3, kind: 'inv', j, inv, t: `a[${j}] = ${A[j]}: values already seen to the right that are smaller = ${inv.per[j]}` + (j === 0 ? ` · total ${inv.inv} inversions` : ''), x: 'A Fenwick tree over values answers “how many seen are < v?” in O(log n).' });
      const st = Q.sparse(A);
      st.forEach((r, k) => f.push({ s: 4, kind: 'st', st, k, t: `row k = ${k}: min over blocks of ${1 << k}` + (k ? ` = min of two blocks of ${1 << (k - 1)} from row ${k - 1}` : ' = the array itself'), x: 'Each row is built from the previous one in O(n).' }));
      const q = Q.rmq(st, 2, 7);
      f.push({ s: 5, kind: 'st', st, k: st.length - 1, q, t: `min(a[2..7]): length 6 → k = ${q.k}; st[${q.k}][${q.a}] = ${st[q.k][q.a]}, st[${q.k}][${q.b}] = ${st[q.k][q.b]} → ${q.v}`, x: 'Overlap is fine because min(x, x) = x.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'fen') {
        for (let j = 1; j <= n; j++) { const x = X0 + (j - 1) * CW, hot = fr.a === j; ctx.fillStyle = VCS.rgba(hot ? AMBER : BLUE, hot ? 0.45 : 0.15); ctx.fillRect(x, 30, CW - 6, 46); plot.label(ctx, String(A[j - 1] + (hot ? 4 : 0)), x + 47, 61, { size: 20, weight: 800, mono: true, align: 'center', color: th.text }); plot.label(ctx, String(j), x + 47, 94, { size: 11, mono: true, align: 'center', color: th.muted }); }
        plot.label(ctx, 'a', X0 - 16, 61, { size: 15, weight: 800, align: 'right', color: th.muted });
        for (let j = 1; j <= n; j++) { const L = lv(j); if (L > fr.show) continue; const [l, r] = Q.fenCover(j), y = 330 - L * 62, x = X0 + (l - 1) * CW, w = (r - l + 1) * CW - 6, inQ = fr.q && fr.q.includes(j), inQ2 = fr.q2 && fr.q2.includes(j), inU = fr.u && fr.u.includes(j), c = inQ ? GREEN : inQ2 ? RED : inU ? AMBER : PURPLE; ctx.fillStyle = VCS.rgba(c, inQ || inQ2 || inU ? 0.5 : 0.15); ctx.fillRect(x, y, w, 46); plot.label(ctx, `tree[${j}] = ${fr.t0[j]}`, w < 120 ? x + w / 2 : x + w - 8, y + 29, { size: w < 120 ? 12 : 14, weight: 800, mono: true, align: w < 120 ? 'center' : 'right', color: th.text }); }
        [0, 1, 2, 3].forEach(L => { if (L <= fr.show) plot.label(ctx, 'lowbit ' + (1 << L), X0 - 16, 359 - L * 62, { size: 11, mono: true, align: 'right', color: th.muted }); });
        const tag = fr.s === 0 ? 'NODE RANGES' : fr.s === 1 ? `PREFIX(${I})` : fr.u ? 'UPDATE' : 'RANGE SUM';
        head.innerHTML = `<span class="ht-pill">${tag}</span>` + (fr.q ? `<span class="ht-pill g">${fr.q.length} node${fr.q.length > 1 ? 's' : ''}</span>` : '') + (fr.u ? `<span class="ht-pill b">${fr.u.length} updated</span>` : '');
      } else if (fr.kind === 'inv') {
        for (let j = 0; j < n; j++) { const x = X0 + j * CW, seen = j > fr.j, cur = j === fr.j, smaller = seen && A[j] < A[fr.j], c = cur ? AMBER : smaller ? GREEN : seen ? '#94a3b8' : BLUE; ctx.fillStyle = VCS.rgba(c, cur || smaller ? 0.5 : seen ? 0.2 : 0.08); ctx.fillRect(x, 60, CW - 6, 60); plot.label(ctx, String(A[j]), x + 47, 99, { size: 22, weight: 800, mono: true, align: 'center', color: th.text }); plot.label(ctx, String(j), x + 47, 140, { size: 11, mono: true, align: 'center', color: th.muted }); if (j >= fr.j) plot.label(ctx, '+' + fr.inv.per[j], x + 47, 190, { size: 16, weight: 800, mono: true, align: 'center', color: j === fr.j ? AMBER : th.muted }); }
        const sofar = fr.inv.per.slice(fr.j).reduce((s, v) => s + v, 0);
        plot.label(ctx, `inversions so far: ${sofar}`, X0, 260, { size: 18, weight: 800, color: th.text });
        plot.label(ctx, 'green = smaller values already inserted to the right', X0, 300, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">INVERSIONS</span><span class="ht-pill b">${sofar}</span>`;
      } else {
        const st = fr.st;
        st.forEach((row, k) => { if (k > fr.k) return; const y = 40 + k * 80; plot.label(ctx, `k = ${k}`, X0 - 16, y + 30, { size: 13, mono: true, align: 'right', color: th.muted }); row.forEach((v, j) => { const x = X0 + j * CW, hit = fr.q && k === fr.q.k && (j === fr.q.a || j === fr.q.b); ctx.fillStyle = VCS.rgba(hit ? GREEN : k === fr.k && !fr.q ? AMBER : BLUE, hit ? 0.5 : 0.15); ctx.fillRect(x, y, CW - 6, 46); plot.label(ctx, String(v), x + 47, y + 31, { size: 18, weight: 800, mono: true, align: 'center', color: th.text }); }); });
        if (fr.q) { const y = 40 + fr.q.k * 80 + 52; [[fr.q.a, GREEN], [fr.q.b, PURPLE]].forEach(([s, c], z) => { const x = X0 + s * CW; ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 6 + z * 14, (1 << fr.q.k) * CW - 10, 8); }); plot.label(ctx, `[${fr.q.a}..${fr.q.a + 3}] and [${fr.q.b}..${fr.q.b + 3}] overlap on 4..5 → min(${st[fr.q.k][fr.q.a]}, ${st[fr.q.k][fr.q.b]}) = ${fr.q.v}`, X0, 410, { size: 15, weight: 800, color: GREEN }); }
        head.innerHTML = `<span class="ht-pill">SPARSE TABLE</span>` + (fr.q ? `<span class="ht-pill g">O(1) query</span>` : `<span class="ht-pill b">row ${fr.k}</span>`);
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'i for prefix(i)', 1, 8, 1, I, v => { I = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
