/* VisualCS simulation — priority search trees: points in the plane with a three-sided region, a radix PST over x ∈ [0, 64) built insert by insert (smaller y swaps upward, the other point routes down by x), a three-sided query visiting, reporting and pruning node by node (sliders: x_L, x_R, y_T), and a deletion that promotes the smaller-y child, from VCS.ads */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('priority-search-trees', function (kit) {
    const D = VCS.ads, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Priority search trees');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', SLATE = '#94a3b8';
    let xL = 10, xR = 40, yT = 35;
    const PX = v => 610 + v * 5.8, PY = v => 395 - v * 5.6;
    const key = p => p.join(',');
    const mk = pts => { let t = null; pts.forEach(p => { t = D.pstInsert(t, p); }); return t; };
    function build() {
      const f = [], a = Math.min(xL, xR), b = Math.max(xL, xR), P = D.PTS, brute = P.filter(([x, y]) => x >= a && x <= b && y <= yT);
      f.push({ s: 0, kind: 'plane', t: `three-sided query: x ∈ [${a}, ${b}] and y ≤ ${yT} → ${brute.map(p => `(${p})`).join(', ') || 'none'}`, x: 'Two sides on x, one on y; the region is open at the bottom.' });
      const T = mk(P);
      f.push({ s: 1, kind: 'tree', T, t: `heap on y: every node holds its subtree’s smallest y (root (${T.p})); search on x: halves of [lo, hi)`, x: 'One point per node: O(n) space; height ≤ log₂ 64 = 6.' });
      let prev = 0; P.forEach((p, j) => { const log = []; let t = null; P.slice(0, j + 1).forEach(q => { t = D.pstInsert(t, q, 0, 64, log); }); const mine = log.slice(prev); prev = log.length; f.push({ s: 2, kind: 'tree', T: t, hl: key(p), log: mine, t: `insert (${p}): ${mine.join('; ')}`, x: 'Keep the smaller y here; send the other point to the half containing its x.' }); });
      const vis = [], res = D.pstQuery(T, a, b, yT, vis), rs = new Set(res.map(key));
      vis.forEach((p, j) => { const st = p[1] > yT ? 'pruned' : rs.has(key(p)) ? 'report' : 'outside'; f.push({ s: 3, kind: 'tree', T, vis: vis.slice(0, j + 1), rs, hl: key(p), t: `visit (${p}): ${st === 'pruned' ? `y ${p[1]} > ${yT} → prune its whole subtree` : st === 'report' ? 'inside the region → report' : `x ${p[0]} outside [${a}, ${b}] → don’t report, but keep searching below`}`, x: 'Recurse only into children whose x-range meets [x_L, x_R].' }); });
      f.push({ s: 3, kind: 'tree', T, vis, rs, t: `query done: ${vis.length} visits, ${res.length} reported (${res.map(p => `(${p})`).join(', ') || 'none'})`, x: 'O(log n + k): boundary paths plus reported/pruned nodes.' });
      const T2 = D.pstDelete(D.clone(T), [12, 31]);
      f.push({ s: 4, kind: 'tree', T, hl: '12,31', del: true, t: 'delete (12,31): find its node at [0, 32)', x: 'The hole must be filled from below to keep the heap property.' });
      f.push({ s: 4, kind: 'tree', T: T2, hl: '7,44', t: `promote the smaller-y child (${T2.l.p}) into [0, 32); its old node empties`, x: 'Repeat downward like a heap sift.' });
      f.push({ s: 5, kind: 'tree', T, vis, rs, t: 'PST: O(n) space, O(log n) insert/delete, O(log n + k) three-sided query — versus O(n log n) space for a range tree', x: 'Interval stabbing maps to a three-sided query on points (a, b).', end: true });
      return f;
    }
    function plane(ctx, th, fr) {
      const a = Math.min(xL, xR), b = Math.max(xL, xR);
      ctx.fillStyle = VCS.rgba(GREEN, 0.1); ctx.fillRect(PX(a), PY(yT), PX(b) - PX(a), PY(0) - PY(yT));
      ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(PX(a), PY(0)); ctx.lineTo(PX(a), PY(yT)); ctx.lineTo(PX(b), PY(yT)); ctx.lineTo(PX(b), PY(0)); ctx.stroke();
      plot.line(ctx, [[PX(0), PY(0)], [PX(64), PY(0)]], th.axis, 1.5); plot.line(ctx, [[PX(0), PY(0)], [PX(0), PY(64)]], th.axis, 1.5);
      [0, 16, 32, 48, 64].forEach(v => { plot.label(ctx, String(v), PX(v), PY(0) + 16, { size: 10, align: 'center', color: th.muted }); plot.label(ctx, String(v), PX(0) - 6, PY(v) + 4, { size: 10, align: 'right', color: th.muted }); });
      D.PTS.forEach(p => { const k = key(p), c = fr.hl === k ? RED : fr.rs && fr.rs.has(k) ? GREEN : BLUE; plot.circle(ctx, PX(p[0]), PY(p[1]), 6, c, { fill: c }); plot.label(ctx, `(${p})`, PX(p[0]) + 8, PY(p[1]) - 6, { size: 10, color: th.text }); });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'tree') {
        const seen = new Set((fr.vis || []).map(key));
        D.drawBin(ctx, fr.T, { x: 10, y: 30, w: 570, h: 330 }, { r: 25, size: 11, text: n => n.p.join(','), sub: n => `[${n.lo},${n.hi})`,
          color: n => { const k = key(n.p); if (fr.hl === k) return fr.del ? RED : AMBER; if (!fr.vis) return BLUE; if (!seen.has(k)) return SLATE; return n.p[1] > yT ? SLATE : fr.rs.has(k) ? GREEN : AMBER; }, hl: n => fr.hl === key(n.p) });
        if (fr.vis) plot.label(ctx, 'green = reported · amber = visited, x outside · grey = pruned / not visited', 10, 420, { size: 11, color: th.muted });
      }
      plane(ctx, th, fr);
      head.innerHTML = `<span class="ht-pill">${['THREE-SIDED', 'STRUCTURE', 'INSERT', 'QUERY', 'DELETE', 'BOUNDS'][fr.s]}</span><span class="ht-pill b">x ∈ [${Math.min(xL, xR)}, ${Math.max(xL, xR)}]</span><span class="ht-pill g">y ≤ ${yT}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'x_L', 0, 63, 1, xL, v => { xL = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'x_R', 0, 63, 1, xR, v => { xR = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'y_T', 0, 63, 1, yT, v => { yT = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
