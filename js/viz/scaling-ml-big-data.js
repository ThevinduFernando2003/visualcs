/* VisualCS simulation — scaling ML: ten points binned into a gradient histogram (slider: bins), scanning bin edges for the best gain, histogram subtraction, GOSS sampling, the four kinds of parallelism, and parameter-server vs ring all-reduce traffic and epoch time (slider: workers), from VCS.bda */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('scaling-ml-big-data', function (kit) {
    const B = VCS.bda, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Scaling machine learning');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const GR = [0.1, -2, 0.3, 1.5, -0.05, 0.8, -0.2, 2.2, 0.01, -0.6];
    let nb = 4, p = 8;
    const box = (ctx, x, y, w, h, c, t, s, th) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const h = B.histSplit(B.XS, B.YS, nb), f = [], g = B.goss(GR, 0.2, 0.2), tr = B.traffic(p, 4e8);
      f.push({ s: 0, kind: 'hist', h, scan: -1, t: `Bin x into ${nb} equal-width bins and add up the gradients g = ${h.base} − y per bin: G = [${h.G.join(', ')}], counts H = [${h.H.join(', ')}]`, x: `Exact search would sort and test ${B.exactCandidates(10)} thresholds; histograms test ${h.candidates}.` });
      for (let b = 0; b < nb - 1; b++) {
        const GL = h.G.slice(0, b + 1).reduce((s, v) => s + v, 0), HL = h.H.slice(0, b + 1).reduce((s, v) => s + v, 0), GT = h.G.reduce((s, v) => s + v, 0);
        const sc = (gg, hh) => gg * gg / (hh + 1), gain = HL && HL < 10 ? Math.round(0.5 * (sc(GL, HL) + sc(GT - GL, 10 - HL) - sc(GT, 10)) * 1e4) / 1e4 : null;
        f.push({ s: 1, kind: 'hist', h, scan: b, t: `Edge after bin ${b + 1}: G_L = ${Math.round(GL * 1e4) / 1e4}, H_L = ${HL} → gain ${gain == null ? '— (empty side)' : gain}${b === h.best.after ? '  ← best' : ''}`, x: 'gain = ½[G_L²/(H_L+1) + G_R²/(H_R+1) − G²/(H+1)]' });
      }
      f.push({ s: 2, kind: 'sub', h, t: `Histogram subtraction: build the smaller child, then sibling = parent − child (no second pass over the rows)`, x: 'Exact, because sums add up.' });
      f.push({ s: 2, kind: 'goss', g, t: `GOSS (a = b = 0.2): keep the 2 largest |g| (rows ${g.top.join(', ')}), sample 2 of the rest (rows ${g.sampled.join(', ')}) and weight them ×${g.weight}`, x: 'Uses 4 of 10 rows while keeping gradient sums unbiased.' });
      f.push({ s: 3, kind: 'par', t: 'Four ways to split training: data (replicate model), model (split layers), pipeline (stages + micro-batches), tensor (split one matrix multiply)', x: 'Big models combine all of them.' });
      f.push({ s: 4, kind: 'ps', tr, t: `Parameter server with ${p} workers and M = 400 MB: ${p} × 400 MB in and out of one link = ${(tr.server / 1e9).toFixed(1)} GB per step`, x: 'The server link becomes the bottleneck.' });
      f.push({ s: 4, kind: 'ring', tr, t: `Ring all-reduce: each worker sends 2(p − 1)/p · M = ${(tr.ringPerWorker / 1e6).toFixed(0)} MB per step, almost constant as p grows`, x: 'Reduce-scatter then all-gather around the ring.' });
      f.push({ s: 5, kind: 'speed', t: `Epoch = 1000 s / p + 100 steps × all-reduce time (10 GB/s): ${B.dataParallel(1000, p, 4e8, 1e10, 100)} s on ${p} workers`, x: 'Speed-up flattens once communication dominates.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'hist') {
        const h = fr.h, lo = 1.2, hi = 9.9, X = v => 80 + (v - lo) / (hi - lo) * 840, w = (hi - lo) / nb;
        plot.line(ctx, [[60, 170], [940, 170]], th.axis, 1.5);
        for (let b = 0; b <= nb; b++) { const x = X(lo + b * w); plot.line(ctx, [[x, 40], [x, 180]], b - 1 === fr.scan ? RED : VCS.rgba(SLATE, 0.6), b - 1 === fr.scan ? 3 : 1, b - 1 === fr.scan ? null : [4, 4]); }
        B.XS.forEach((x, k) => { const gk = h.base - B.YS[k]; plot.circle(ctx, X(x), 170 - gk * 14, 7, gk > 0 ? BLUE : AMBER, { fill: gk > 0 ? BLUE : AMBER }); });
        plot.label(ctx, 'g = p₀ − y', 70, 40, { size: 12, color: th.muted });
        const bw = 840 / nb, mx = Math.max(...h.G.map(Math.abs), 1);
        h.G.forEach((gv, b) => { const x = 80 + b * bw, hh = Math.abs(gv) / mx * 90, left = fr.scan >= 0 && b <= fr.scan, c = fr.scan < 0 ? (gv > 0 ? BLUE : AMBER) : left ? GREEN : PURPLE; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(x + 6, gv > 0 ? 310 - hh : 310, bw - 12, hh); ctx.restore(); plot.label(ctx, `G=${gv} H=${h.H[b]}`, x + bw / 2, 412, { size: nb > 8 ? 9 : 11, align: 'center', color: th.text }); });
        plot.line(ctx, [[60, 310], [940, 310]], th.axis, 1);
        head.innerHTML = `<span class="ht-pill">HISTOGRAM</span><span class="ht-pill b">${nb} bins</span><span class="ht-pill g">${fr.scan < 0 ? 'built in one pass' : `edge ${fr.scan + 1}/${nb - 1}`}</span>`;
      } else if (fr.kind === 'sub') {
        const par = fr.h.H, L = par.map((v, b) => b <= fr.h.best.after ? v : 0), R = B.subtract(par, L), bw = 60;
        [['parent', par, BLUE, 60], ['left child (built)', L, GREEN, 380], ['right = parent − left', R, PURPLE, 700]].forEach(([t, arr, c, x0]) => { plot.label(ctx, t, x0 + arr.length * bw / 2, 80, { size: 13, weight: 800, align: 'center', color: c }); arr.forEach((v, b) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(x0 + b * bw + 4, 300 - v * 50, bw - 8, v * 50); ctx.restore(); plot.label(ctx, String(v), x0 + b * bw + bw / 2, 320, { size: 12, align: 'center', color: th.text }); }); });
        plot.label(ctx, '−', 350, 230, { size: 30, weight: 800, align: 'center', color: th.text }); plot.label(ctx, '=', 670, 230, { size: 30, weight: 800, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">SUBTRACTION</span><span class="ht-pill b">one histogram saved</span><span class="ht-pill g">exact</span>';
      } else if (fr.kind === 'goss') {
        const g = fr.g, ord = GR.map((v, k) => [Math.abs(v), k]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
        ord.forEach(([a, k], j) => { const x = 60 + j * 88, top = g.top.includes(k), sm = g.sampled.includes(k), c = top ? RED : sm ? GREEN : SLATE; ctx.save(); ctx.fillStyle = VCS.rgba(c, top || sm ? 0.65 : 0.2); ctx.fillRect(x, 330 - a * 110, 70, a * 110); ctx.restore(); plot.label(ctx, `row ${k}`, x + 35, 352, { size: 11, align: 'center', color: th.text }); plot.label(ctx, `|g| ${a}`, x + 35, 370, { size: 10, align: 'center', color: th.muted }); if (sm) plot.label(ctx, `×${g.weight}`, x + 35, 320 - a * 110, { size: 13, weight: 800, align: 'center', color: GREEN }); });
        plot.label(ctx, 'top a·n: always kept', 120, 40, { size: 13, weight: 800, color: RED }); plot.label(ctx, 'b·n random sample of the rest, weighted (1 − a)/b', 420, 40, { size: 13, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">GOSS</span><span class="ht-pill b">${g.used}/10 rows</span><span class="ht-pill g">weight ×${g.weight}</span>`;
      } else if (fr.kind === 'par') {
        B.PARALLELISM.forEach(([t, s, c], k) => { const x = 20 + k * 245; box(ctx, x, 40, 225, 60, [BLUE, PURPLE, AMBER, GREEN][k], t, '', th); plot.label(ctx, s.length > 38 ? s.slice(0, 38) + '…' : s, x + 112, 125, { size: 10, align: 'center', color: th.text }); plot.label(ctx, c, x + 112, 145, { size: 10, align: 'center', color: th.muted });
          for (let d = 0; d < 3; d++) { const y = 180 + d * 70; ctx.save(); ctx.strokeStyle = SLATE; ctx.strokeRect(x + 20, y, 185, 55); ctx.restore(); plot.label(ctx, `GPU ${d}`, x + 30, y + 14, { size: 10, color: th.muted });
            const col = [BLUE, PURPLE, AMBER, GREEN][k]; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.5);
            if (k === 0) { ctx.fillRect(x + 30, y + 22, 120, 26); ctx.fillStyle = VCS.rgba(SLATE, 0.5); ctx.fillRect(x + 160, y + 22, 36, 26); }
            else if (k === 1) { ctx.fillRect(x + 30 + d * 56, y + 22, 50, 26); }
            else if (k === 2) { for (let m = 0; m < 4; m++) if (m + d < 6) ctx.fillRect(x + 30 + (m + d) * 28, y + 22, 24, 26); }
            else { ctx.fillRect(x + 30, y + 22 + d * 0, 165, 8); ctx.fillRect(x + 30 + d * 55, y + 34, 55, 14); }
            ctx.restore(); } });
        plot.label(ctx, 'data: full model + own shard · model: one layer block each · pipeline: micro-batches flow diagonally · tensor: slice of each matrix', 500, 410, { size: 11, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">PARALLELISM</span><span class="ht-pill b">4 kinds</span><span class="ht-pill g">combine them</span>';
      } else if (fr.kind === 'ps' || fr.kind === 'ring') {
        const n = Math.min(p, 16), cx = 500, cy = 220, R = 150;
        const pos = Array.from({ length: n }, (_, k) => [cx + R * Math.cos(2 * Math.PI * k / n - Math.PI / 2), cy + R * Math.sin(2 * Math.PI * k / n - Math.PI / 2)]);
        if (fr.kind === 'ps') { box(ctx, cx - 70, cy - 30, 140, 60, RED, 'server', `${(fr.tr.server / 1e9).toFixed(1)} GB/step`, th); pos.forEach(([x, y]) => plot.line(ctx, [[x, y], [cx, cy]], VCS.rgba(RED, 0.6), 3)); }
        else pos.forEach(([x, y], k) => { const [x2, y2] = pos[(k + 1) % n]; plot.arrow(ctx, x, y, x + (x2 - x) * 0.82, y + (y2 - y) * 0.82, GREEN, { w: 2.5 }); });
        pos.forEach(([x, y], k) => { plot.circle(ctx, x, y, 22, BLUE, { fill: VCS.rgba(BLUE, 0.2), lw: 2 }); plot.label(ctx, `w${k}`, x, y + 5, { size: 11, weight: 800, align: 'center', color: th.text }); });
        if (p > 16) plot.label(ctx, `(16 of ${p} drawn)`, cx, 410, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, fr.kind === 'ps' ? `server link: 2 × ${p} × 400 MB` : `per worker: 2 × ${p - 1}/${p} × 400 MB = ${(fr.tr.ringPerWorker / 1e6).toFixed(0)} MB`, 820, 60, { size: 13, weight: 800, align: 'center', color: fr.kind === 'ps' ? RED : GREEN });
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'ps' ? 'PARAMETER SERVER' : 'RING ALL-REDUCE'}</span><span class="ht-pill b">${p} workers</span><span class="ht-pill g">M = 400 MB</span>`;
      } else if (fr.kind === 'speed') {
        const ps = [1, 2, 4, 8, 16, 32, 64, 128], X = k => 100 + k / (ps.length - 1) * 800, sp = q => 1000 / B.dataParallel(1000, q, 4e8, 1e10, 100), Y = v => 380 - v / 40 * 330;
        plot.line(ctx, [[100, 380], [920, 380]], th.axis, 1.5); plot.line(ctx, [[100, 380], [100, 40]], th.axis, 1.5);
        [0, 10, 20, 30, 40].forEach(v => plot.label(ctx, String(v), 90, Y(v) + 4, { size: 11, align: 'right', color: th.muted }));
        ps.forEach((q, k) => plot.label(ctx, String(q), X(k), 400, { size: 11, align: 'center', color: th.muted }));
        plot.line(ctx, ps.map((q, k) => [X(k), Y(Math.min(40, q))]), SLATE, 2, [6, 5]); plot.line(ctx, ps.map((q, k) => [X(k), Y(sp(q))]), GREEN, 3);
        const kp = Math.log2(p); plot.circle(ctx, 100 + kp / 7 * 800, Y(sp(p)), 7, RED, { fill: RED }); plot.label(ctx, `${p} workers: ${sp(p).toFixed(1)}×`, 110 + kp / 7 * 800, Y(sp(p)) - 12, { size: 13, weight: 800, color: RED });
        plot.label(ctx, 'ideal', X(5), Y(32) - 8, { size: 12, color: th.muted }); plot.label(ctx, 'speed-up', 110, 40, { size: 12, color: th.muted }); plot.label(ctx, 'workers', 510, 424, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">SPEED-UP</span><span class="ht-pill b">${sp(p).toFixed(1)}× on ${p}</span><span class="ht-pill g">comm-bound</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'bins', 2, 10, 1, nb, v => { nb = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'workers', 1, 7, 1, Math.log2(p), v => { p = Math.pow(2, Math.round(v)); kit.setFrames(build(), true); }, v => `${Math.pow(2, Math.round(v))}`);
    return { frames: build(), render };
  });
})();
