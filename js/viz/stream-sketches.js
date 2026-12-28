/* VisualCS simulation — stream sketches: inserting a page into a 4-row Count-Min table, estimated versus true counts for every page against the εN bound, heavy hitters above φN, HyperLogLog updates with bucket bits and leading-zero ranks, estimates and error versus register count, and a register-wise max merge (sliders: Count-Min width, HLL precision p), from VCS.skt */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('stream-sketches', function (kit) {
    const K = VCS.skt, plot = VCS.plot, S = K.stream(), ex = K.exact(S), byCount = [...ex.entries()].sort((a, b) => b[1] - a[1]);
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Stream sketches');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    let w = 272, p = 10, curve = null;
    const ROWC = [BLUE, GREEN, AMBER, PURPLE];
    const DEMO = [42, 7, 1999, 314, 2718, 77, 1001, 555];
    function build() {
      const f = [], C = K.build(S, w, 4), e = K.errors(C, ex), hh = K.heavy(C, ex, 0.01);
      if (!curve) curve = K.errCurve();
      const big = K.hest(K.hbuild(K.distinct(100000), p)), A = K.hbuild(K.distinct(30000, 2, 0), p), B = K.hbuild(K.distinct(30000, 2, 20000), p), M = K.merge(A, B);
      const top = byCount[0][0];
      f.push({ s: 0, kind: 'insert', C, t: `${w} × 4 counters (${e.bytes.toLocaleString('en')} B): page ${top} hits columns ${K.cols(C, top).join(', ')} → counters ${K.cols(C, top).map((c, j) => C.T[j][c]).join(', ')} → estimate = min = ${K.query(C, top)} (true ${ex.get(top)})`, x: 'Each row uses its own hash; collisions add other pages’ views, so the minimum is the least polluted counter.' });
      f.push({ s: 1, kind: 'scatter', C, e, t: `${ex.size} pages: mean over-count ${e.mean.toFixed(1)}, max ${e.max}, bound εN = ${e.bound.toFixed(0)} (ε = e/${w}), beyond bound ${(e.beyond * 100).toFixed(1)} %, under-counts ${e.under}`, x: 'Every point is on or above the diagonal: Count-Min never under-counts.' });
      f.push({ s: 2, kind: 'heavy', C, hh, t: `heavy hitters ≥ 1 % (${hh.thr} views): ${hh.truth.length} true, ${hh.rep.length} reported, false alarms ${hh.fp.length ? hh.fp.join(', ') : 'none'}, missed ${hh.missed.length}`, x: 'Because estimates only over-count, no true heavy hitter is ever missed.' });
      const H4 = K.hll(4), trace = DEMO.map(x => ({ x, ...K.hadd(H4, x), R: Array.from(H4.R) }));
      trace.forEach((tr, j) => f.push({ s: 3, kind: 'hll', tr, j, trace, t: `id ${tr.x}: hash ${K.bits(tr.h).slice(0, 4)} | ${K.bits(tr.h).slice(4, 14)}… → register ${tr.b}, rank ${tr.r}${tr.r > (j ? trace[j - 1].R[tr.b] : 0) ? ' (new max)' : ' (no change)'}`, x: 'First p bits pick the register; the position of the first 1 in the rest is the rank; registers keep the maximum.' }));
      f.push({ s: 4, kind: 'curve', big, t: `p = ${p} (${(1 << p).toLocaleString('en')} registers, ${big.bytes.toLocaleString('en')} B): 100 000 distinct → ${Math.round(big.est).toLocaleString('en')} (${((big.est - 1e5) / 1e3).toFixed(1)} %), expected ±${(big.se * 100).toFixed(2)} %`, x: 'Error shrinks like 1/√m: four times the memory halves the error.' });
      f.push({ s: 5, kind: 'merge', A, B, M, t: `merge: A ≈ ${Math.round(K.hest(A).est).toLocaleString('en')}, B ≈ ${Math.round(K.hest(B).est).toLocaleString('en')}, max(A, B) ≈ ${Math.round(K.hest(M).est).toLocaleString('en')} (true union 50 000, 10 000 shared)`, x: 'The union sketch is exactly the sketch you would have built from both streams together.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'insert') {
        const C = fr.C, cw = 880 / C.w, top = byCount[0][0], cols = K.cols(C, top), mx = Math.max(...C.T.map(r => Math.max(...r)));
        C.T.forEach((row, j) => { const y = 50 + j * 70; plot.label(ctx, 'h' + (j + 1), 40, y + 30, { size: 13, weight: 800, align: 'right', color: ROWC[j] }); row.forEach((v, c) => { ctx.fillStyle = VCS.rgba(ROWC[j], 0.08 + 0.85 * Math.sqrt(v / mx)); ctx.fillRect(60 + c * cw, y, Math.max(cw - 0.5, 0.6), 50); });
          const x = 60 + cols[j] * cw; ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.strokeRect(x - 3, y - 3, cw + 6, 56); plot.label(ctx, String(C.T[j][cols[j]]), x + cw / 2, y - 8, { size: 12, weight: 800, align: 'center', color: RED }); });
        plot.label(ctx, `estimate(page ${top}) = min(${cols.map((c, j) => C.T[j][c]).join(', ')}) = ${K.query(C, top)}   ·   true ${ex.get(top)}`, 60, 345, { size: 16, weight: 800, mono: true, color: th.text });
        plot.label(ctx, `${C.w} columns per row · darker = larger counter · red = the 4 counters for page ${top}`, 60, 380, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">COUNT-MIN</span><span class="ht-pill b">${C.w} × 4</span>`;
      } else if (fr.kind === 'scatter') {
        const C = fr.C, e = fr.e, LX = v => 70 + Math.log10(v) / 3.6 * 520, LY = v => 400 - Math.log10(v) / 3.6 * 360;
        [1, 10, 100, 1000].forEach(v => { plot.label(ctx, String(v), LX(v), 420, { size: 11, align: 'center', color: th.muted }); plot.label(ctx, String(v), 62, LY(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        plot.line(ctx, [[LX(1), LY(1)], [LX(4000), LY(4000)]], SLATE, 1.5, [4, 4]);
        const bpts = []; for (let v = 1; v <= 4000; v *= 1.2) bpts.push([LX(v), LY(Math.min(v + e.bound, 4000))]); plot.line(ctx, bpts, AMBER, 2);
        ex.forEach((c, x) => { const q = K.query(C, x); plot.circle(ctx, LX(c), LY(Math.max(q, 1)), 2.5, q - c > e.bound ? RED : q === c ? GREEN : BLUE, { fill: true }); });
        plot.label(ctx, 'true count →', 590, 420, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, 'estimate ↑', 74, 30, { size: 11, color: th.muted });
        [['exact', GREEN], ['over-count within εN', BLUE], ['beyond εN', RED], ['true + εN', AMBER], ['true (diagonal)', SLATE]].forEach(([n, c], j) => plot.label(ctx, '● ' + n, 640, 80 + j * 26, { size: 13, color: c }));
        [`mean over-count  ${e.mean.toFixed(1)}`, `max over-count   ${e.max}`, `bound εN         ${e.bound.toFixed(0)}`, `under-counts     ${e.under}`].forEach((s, j) => plot.label(ctx, s, 640, 250 + j * 28, { size: 14, mono: true, color: th.text }));
        head.innerHTML = `<span class="ht-pill">ERROR</span><span class="ht-pill ${e.beyond ? 'r' : 'g'}">${(e.beyond * 100).toFixed(1)} % beyond bound</span>`;
      } else if (fr.kind === 'heavy') {
        const C = fr.C, hh = fr.hh, list = byCount.slice(0, 20), mx = Math.max(...list.map(([x]) => K.query(C, x))), Y = v => 380 - Math.sqrt(v / mx) * 330, bw = 44;
        list.forEach(([x, c], j) => { const q = K.query(C, x), X0 = 60 + j * bw; ctx.fillStyle = VCS.rgba(SLATE, 0.5); ctx.fillRect(X0, Y(c), 18, 380 - Y(c)); ctx.fillStyle = VCS.rgba(hh.rep.includes(x) ? (c >= hh.thr ? GREEN : RED) : BLUE, 0.7); ctx.fillRect(X0 + 19, Y(q), 18, 380 - Y(q)); plot.label(ctx, String(x), X0 + 18, 398, { size: 10, align: 'center', color: th.muted }); });
        plot.line(ctx, [[55, Y(hh.thr)], [60 + 20 * bw, Y(hh.thr)]], AMBER, 2.5, [6, 4]); plot.label(ctx, `φN = ${hh.thr}`, 60 + 20 * bw - 4, Y(hh.thr) - 8, { size: 12, weight: 800, align: 'right', color: AMBER });
        plot.label(ctx, 'grey = true · green = reported heavy hitter · red = false alarm · blue = below threshold (√ scale) · page id below', 60, 425, { size: 11.5, color: th.muted });
        head.innerHTML = `<span class="ht-pill">HEAVY HITTERS</span><span class="ht-pill g">${hh.missed.length} missed</span>` + (hh.fp.length ? `<span class="ht-pill r">${hh.fp.length} false alarm${hh.fp.length > 1 ? 's' : ''}</span>` : '');
      } else if (fr.kind === 'hll') {
        const { tr, j, trace } = fr;
        trace.slice(0, j + 1).forEach((t, k) => { const y = 30 + k * 30, b = K.bits(t.h), cur = k === j; plot.label(ctx, String(t.x), 70, y + 4, { size: 12, weight: cur ? 800 : 400, align: 'right', color: th.text });
          plot.label(ctx, b.slice(0, 4), 84, y + 4, { size: 13, mono: true, weight: 800, color: PURPLE }); plot.label(ctx, b.slice(4, 4 + t.r), 128, y + 4, { size: 13, mono: true, weight: 800, color: RED }); plot.label(ctx, b.slice(4 + t.r, 24) + '…', 128 + t.r * 8.4, y + 4, { size: 13, mono: true, color: th.muted });
          plot.label(ctx, `→ reg ${t.b}, rank ${t.r}`, 340, y + 4, { size: 12, color: cur ? th.text : th.muted }); });
        const R = tr.R, x0 = 520, bw = 28, Y = v => 380 - v * 50;
        R.forEach((v, k) => { ctx.fillStyle = VCS.rgba(k === tr.b ? RED : PURPLE, k === tr.b ? 0.7 : 0.4); ctx.fillRect(x0 + k * bw, Y(v), bw - 4, v * 50); plot.label(ctx, String(k), x0 + k * bw + 12, 398, { size: 10, align: 'center', color: th.muted }); if (v) plot.label(ctx, String(v), x0 + k * bw + 12, Y(v) - 5, { size: 11, weight: 800, align: 'center', color: th.text }); });
        plot.label(ctx, '16 registers (p = 4): max rank seen', x0, 60, { size: 13, weight: 800, color: PURPLE });
        plot.label(ctx, 'purple = register bits · red = zeros + first 1 (rank)', 84, 425, { size: 11.5, color: th.muted });
        head.innerHTML = `<span class="ht-pill">HYPERLOGLOG</span><span class="ht-pill b">item ${j + 1} / ${trace.length}</span>`;
      } else if (fr.kind === 'curve') {
        const X = m => 80 + (Math.log2(m) - 4) / 10 * 520, Y = v => 380 - v / 0.3 * 330;
        [0, 0.1, 0.2, 0.3].forEach(v => plot.label(ctx, (v * 100) + ' %', 70, Y(v) + 4, { size: 11, align: 'right', color: th.muted }));
        curve.forEach(c => plot.label(ctx, String(c.m), X(c.m), 400, { size: 11, align: 'center', color: th.muted }));
        const tp = []; for (let q = 4; q <= 14; q += 0.25) tp.push([X(2 ** q), Y(1.04 / Math.sqrt(2 ** q))]); plot.line(ctx, tp, AMBER, 2.5, [6, 4]);
        plot.line(ctx, curve.map(c => [X(c.m), Y(c.rmse)]), PURPLE, 3); curve.forEach(c => plot.circle(ctx, X(c.m), Y(c.rmse), 5, PURPLE, { fill: true }));
        plot.circle(ctx, X(1 << p), Y(fr.big.se), 9, RED, { lw: 3 });
        plot.label(ctx, 'measured error (8 seeds)', 420, 80, { size: 13, weight: 800, color: PURPLE }); plot.label(ctx, '1.04 / √m', 420, 104, { size: 13, weight: 800, color: AMBER }); plot.label(ctx, 'registers m (log scale)', 340, 422, { size: 11, align: 'center', color: th.muted });
        const b = fr.big; [`p = ${p}, m = ${(1 << p).toLocaleString('en')}`, `memory ${b.bytes.toLocaleString('en')} B`, `estimate ${Math.round(b.est).toLocaleString('en')}`, `true 100,000`, `mode: ${b.mode}`].forEach((s, j) => plot.label(ctx, s, 680, 120 + j * 32, { size: 15, mono: true, weight: j === 2 ? 800 : 400, color: j === 2 ? RED : th.text }));
        plot.label(ctx, 'exact set of 100 000 ids ≈ 800 KB', 680, 300, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">ACCURACY</span><span class="ht-pill b">±${(b.se * 100).toFixed(2)} %</span>`;
      } else {
        const show = Math.min(fr.A.m, 64), bw = 880 / show, rows = [['A', fr.A.R, BLUE], ['B', fr.B.R, GREEN], ['max(A, B)', fr.M.R, PURPLE]];
        rows.forEach(([n, R, c], j) => { const y = 60 + j * 110; plot.label(ctx, n, 60, y - 8, { size: 14, weight: 800, color: c }); for (let k = 0; k < show; k++) { const v = R[k]; ctx.fillStyle = VCS.rgba(c, 0.12 + v / 24); ctx.fillRect(60 + k * bw, y, bw - 2, 60); plot.label(ctx, String(v), 60 + k * bw + bw / 2 - 1, y + 36, { size: show > 40 ? 9 : 11, align: 'center', color: th.text }); } });
        plot.label(ctx, `first ${show} of ${fr.A.m} registers · each cell of the merged row is the larger of the two above`, 60, 410, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">MERGE</span><span class="ht-pill g">lossless union</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'Count-Min width w', 50, 1000, 1, w, v => { w = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'HLL precision p', 4, 14, 1, p, v => { p = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)} (${2 ** Math.round(v)} regs)`);
    return { frames: build(), render };
  });
})();
