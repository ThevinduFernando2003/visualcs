/* VisualCS simulation — CUDA: peak GFLOPS of a CPU and a GPU, an N-element array mapped onto blocks of B threads (sliders) with masked threads, a 3 × 2 grid of 4 × 3 blocks with one thread's coordinates, the host–device memory flow, warp divergence for three branch conditions, memory coalescing for three strides, and the offload model for matrix multiply vs vector add, from VCS.cuda */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('gpu-cuda', function (kit) {
    const M = VCS.cuda, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Mapping work onto GPU threads');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const COLS = ['#2563eb', '#d97706', '#16a34a', '#7c3aed', '#db2777', '#0891b2', '#ca8a04', '#4f46e5'], RED = '#dc2626', GREEN = '#16a34a', SLATE = '#94a3b8', AMBER = '#d97706', BLUE = '#2563eb';
    let N = 40, B = 16;
    function build() {
      const f = [], L = M.launch(N, B);
      f.push({ s: 0, peak: true, t: `Peak: CPU 4 cores × 4 FLOPs × 2.5 GHz = ${M.gflops(4, 4, 2.5)} GFLOPS; GPU 448 cores × 1 × 1.15 GHz = ${M.gflops(448, 1, 1.15).toFixed(1)} GFLOPS`, x: 'The GPU spends its transistors on many simple arithmetic units rather than caches and control logic.' });
      f.push({ s: 1, L, t: `kernel<<<${L.blocks}, ${B}>>>: ⌈${N}/${B}⌉ = ${L.blocks} blocks, ${L.threads} threads, ${L.idle} masked by if (i < N)`, x: 'Each thread computes i = blockIdx.x · blockDim.x + threadIdx.x and handles element i.' });
      const G = M.grid2d(3, 2, 4, 3), th = G.out.find(o => o.bxi === 2 && o.byi === 1 && o.tx === 1 && o.ty === 2);
      f.push({ s: 2, G, th, t: `Grid 3 × 2 of blocks 4 × 3 = ${G.total} threads. Block (2, 1), thread (1, 2) → x = ${th.x}, y = ${th.y}, linear index ${th.lin}`, x: 'Two-dimensional indices suit images and matrices: x = blockIdx.x·blockDim.x + threadIdx.x, y likewise, linear = y·width + x.' });
      f.push({ s: 3, mem: true, t: 'cudaMalloc → cudaMemcpy(HostToDevice) → add<<<N, 1>>> → cudaMemcpy(DeviceToHost) → cudaFree', x: 'Host and device have separate memories; every byte the kernel uses must cross PCIe unless it stays on the device.' });
      Object.keys(M.PREDICATES).forEach(p => { const D = M.divergence(p, 64, 10, 10); f.push({ s: 4, D, p, t: `if (${p}): warp time ${D.time} (both paths cost 10), lane efficiency ${(D.efficiency * 100).toFixed(0)}%`, x: D.efficiency === 1 ? 'The condition is the same for every lane of a warp, so each warp runs one path only.' : 'Lanes of the same warp disagree, so the warp runs both paths one after the other with lanes masked off.' }); });
      [[1, 0], [2, 0], [32, 0]].forEach(([s, o]) => { const R = M.coalesce(s, o); f.push({ s: 4, Co: R, stride: s, t: `Warp reads a[base + lane·${s}] (4-byte floats): ${R.segments} × 128-byte segment${R.segments > 1 ? 's' : ''}, ${(R.efficiency * 100).toFixed(1)}% of the bytes moved are used`, x: s === 1 ? 'Coalesced: 32 consecutive floats = exactly one 128-byte transaction.' : 'Strided access spreads one warp’s loads over many segments, wasting bandwidth.' }); });
      f.push({ s: 5, off: true, be: M.breakEven(), t: `Offload model (40 vs 515 GFLOPS, PCIe 8 GB/s): matrix multiply wins from n ≈ ${M.breakEven()}; vector addition never wins`, x: 'Matrix multiply does 2n³ FLOPs on 3n² values; vector add does 1 FLOP per 12 bytes, so the copy always costs more than the CPU’s whole computation.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.peak) {
        [['CPU', 40, BLUE, '4 cores'], ['GPU', 515.2, GREEN, '448 cores']].forEach(([l, v, c, sub], k) => { const w = v / 515.2 * 700, y = 100 + k * 120; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.75); ctx.fillRect(200, y, w, 60); ctx.restore(); plot.label(ctx, l, 185, y + 30, { size: 16, weight: 800, align: 'right', color: th.text }); plot.label(ctx, sub, 185, y + 50, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, `${v} GFLOPS`, 210 + w, y + 37, { size: 14, weight: 800, color: th.text }); });
        plot.label(ctx, 'peak = cores × FLOPs per cycle × clock (GHz)', 200, 360, { size: 13, color: th.muted });
        head.innerHTML = '<span class="ht-pill">CPU vs GPU</span><span class="ht-pill b">latency vs throughput</span><span class="ht-pill g">12.9× peak</span>';
      } else if (fr.L) {
        const L = fr.L, per = Math.min(32, Math.ceil(L.threads / 4)), cw = Math.min(28, 900 / per);
        L.map.forEach((m, k) => { const r = Math.floor(k / per), c = k % per, x = 50 + c * cw, y = 70 + r * 70, col = COLS[m.b % COLS.length]; ctx.save(); ctx.fillStyle = m.active ? VCS.rgba(col, 0.75) : VCS.rgba(SLATE, 0.2); ctx.fillRect(x, y, cw - 2, 40); ctx.restore(); if (!m.active) plot.label(ctx, '×', x + cw / 2 - 1, y + 25, { size: 13, weight: 800, align: 'center', color: RED }); else if (cw > 18) plot.label(ctx, String(m.i), x + cw / 2 - 1, y + 25, { size: 10, weight: 700, align: 'center', color: '#fff' }); if (m.t === 0) plot.label(ctx, `block ${m.b}`, x, y - 6, { size: 11, weight: 700, color: col }); });
        plot.label(ctx, `N = ${N}, blockDim = ${B} → ${L.blocks} blocks; grey × = threads with i ≥ N`, 50, 380, { size: 13, weight: 700, color: th.text });
        head.innerHTML = `<span class="ht-pill">kernel&lt;&lt;&lt;${L.blocks}, ${B}&gt;&gt;&gt;</span><span class="ht-pill b">${L.threads} threads</span><span class="ht-pill g">${L.idle} idle</span>`;
      } else if (fr.G) {
        const cs = 34;
        fr.G.out.forEach(o => { const x = 120 + o.x * (cs + 2) + o.bxi * 14, y = 60 + o.y * (cs + 2) + o.byi * 14, hot = o === fr.th, col = COLS[(o.byi * 3 + o.bxi) % COLS.length]; ctx.save(); ctx.fillStyle = hot ? RED : VCS.rgba(col, 0.55); ctx.fillRect(x, y, cs, cs); ctx.restore(); plot.label(ctx, String(o.lin), x + cs / 2, y + cs / 2 + 4, { size: 10, weight: 700, align: 'center', color: '#fff' }); });
        for (let bx = 0; bx < 3; bx++) plot.label(ctx, `blockIdx.x = ${bx}`, 120 + bx * (4 * (cs + 2) + 14) + 2 * (cs + 2), 50, { size: 11, weight: 700, align: 'center', color: th.muted });
        for (let by = 0; by < 2; by++) plot.label(ctx, `blockIdx.y = ${by}`, 110, 60 + by * (3 * (cs + 2) + 14) + 1.5 * (cs + 2) + 4, { size: 11, weight: 700, align: 'right', color: th.muted });
        plot.label(ctx, `red: block (2, 1), thread (1, 2) → (x, y) = (${fr.th.x}, ${fr.th.y})`, 120, 360, { size: 13, weight: 800, color: RED });
        head.innerHTML = '<span class="ht-pill">dim3 grid(3, 2), block(4, 3)</span><span class="ht-pill b">72 threads</span><span class="ht-pill g">numbers = linear index</span>';
      } else if (fr.mem) {
        const box = (x, y, w, h, t, s, c) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + 24, { size: 14, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + 44, { size: 11, align: 'center', color: th.muted }); };
        box(40, 60, 260, 280, 'Host (CPU) memory', 'a[i] = i, b[i] = 1', BLUE); box(700, 60, 260, 280, 'Device (GPU) memory', 'dev_a, dev_b, dev_c', GREEN);
        [['1 cudaMalloc ×3', 110, SLATE], ['2 cudaMemcpy H→D', 160, AMBER], ['3 add<<<N,1>>>: c[tID] = a[tID] + b[tID]', 210, GREEN], ['4 cudaMemcpy D→H', 260, AMBER], ['5 cudaFree ×3', 310, SLATE]].forEach(([l, y, c], k) => { if (k === 2) plot.label(ctx, l, 500, y, { size: 13, weight: 800, align: 'center', color: c }); else { plot.arrow(ctx, k === 3 ? 690 : 310, y - 4, k === 3 ? 310 : 690, y - 4, c, { w: 2.5 }); plot.label(ctx, l, 500, y - 12, { size: 12, weight: 700, align: 'center', color: c }); } });
        head.innerHTML = '<span class="ht-pill">MEMORY MODEL</span><span class="ht-pill b">separate memories</span><span class="ht-pill g">PCIe</span>';
      } else if (fr.D) {
        fr.D.warps.forEach((w, k) => { const y = 80 + k * 130; plot.label(ctx, `warp ${w.w}`, 60, y + 22, { size: 13, weight: 800, color: th.text }); for (let l = 0; l < 32; l++) { const tid = w.w * 32 + l, a = M.PREDICATES[fr.p](tid); ctx.save(); ctx.fillStyle = VCS.rgba(a ? BLUE : AMBER, 0.75); ctx.fillRect(140 + l * 25, y, 22, 36); ctx.restore(); } plot.label(ctx, `${w.divergent ? 'DIVERGENT: path A then path B' : `one path (${w.a ? 'A' : 'B'})`} → time ${w.t}`, 140, y + 62, { size: 13, weight: 800, color: w.divergent ? RED : GREEN }); });
        plot.label(ctx, 'blue = lane takes path A · amber = path B', 140, 372, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">if (${fr.p})</span><span class="ht-pill b">time ${fr.D.time}</span><span class="ht-pill g">${(fr.D.efficiency * 100).toFixed(0)}% efficient</span>`;
      } else if (fr.Co) {
        const R = fr.Co, segW = 900 / Math.max(4, R.segments + 1), used = new Set(R.addrs.map(a => Math.floor(a / 128)));
        for (let l = 0; l < 32; l++) { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.75); ctx.fillRect(50 + l * 28, 70, 24, 30); ctx.restore(); }
        plot.label(ctx, 'warp lanes 0 … 31', 50, 60, { size: 12, weight: 700, color: th.text });
        [...used].sort((a, b) => a - b).slice(0, 32).forEach((sg, k) => { const x = 50 + k * Math.min(segW, 28 * 32 / Math.max(1, used.size)); ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.55); ctx.fillRect(x, 250, Math.max(10, Math.min(segW, 896 / used.size) - 4), 50); ctx.restore(); });
        R.addrs.forEach((a, l) => { const k = [...used].sort((x, y) => x - y).indexOf(Math.floor(a / 128)), w = Math.min(segW, 896 / used.size); plot.line(ctx, [[62 + l * 28, 100], [50 + k * w + Math.max(10, w - 4) / 2, 250]], VCS.rgba(th.axis, 0.6), 1); });
        plot.label(ctx, `${R.segments} memory transaction${R.segments > 1 ? 's' : ''} of 128 bytes`, 50, 330, { size: 14, weight: 800, color: R.segments === 1 ? GREEN : RED });
        plot.label(ctx, `bytes used ${R.bytesUsed} / moved ${R.bytesMoved}`, 50, 356, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">stride ${fr.stride}</span><span class="ht-pill b">${R.segments} segment${R.segments > 1 ? 's' : ''}</span><span class="ht-pill g">${(R.efficiency * 100).toFixed(1)}%</span>`;
      } else if (fr.off) {
        const X = n => 90 + Math.log10(n) / 4 * 850, Y = r => 340 - (Math.log10(r) + 2) / 4 * 290;
        plot.line(ctx, [[90, 340], [940, 340]], th.axis, 1.5); plot.line(ctx, [[90, 340], [90, 40]], th.axis, 1.5);
        [1, 10, 100, 1000, 10000].forEach(n => plot.label(ctx, String(n), X(n), 360, { size: 11, align: 'center', color: th.muted }));
        [0.01, 0.1, 1, 10, 100].forEach(r => plot.label(ctx, `${r}×`, 84, Y(r) + 4, { size: 11, align: 'right', color: th.muted }));
        plot.line(ctx, [[90, Y(1)], [940, Y(1)]], RED, 1.5, [5, 4]); plot.label(ctx, 'break-even (1×)', 935, Y(1) - 6, { size: 11, weight: 700, align: 'right', color: RED });
        const mm = [], va = []; for (let e = 0; e <= 4; e += 0.05) { const n = Math.pow(10, e); mm.push([X(n), Y(Math.max(0.01, Math.min(100, M.matmul(n).speedup)))]); va.push([X(n), Y(Math.max(0.01, Math.min(100, M.vecadd(n * 1000).speedup)))]); }
        plot.line(ctx, mm, GREEN, 3); plot.line(ctx, va, AMBER, 3);
        plot.point(ctx, X(fr.be), Y(M.matmul(fr.be).speedup), 'circle', GREEN, 6); plot.label(ctx, `n = ${fr.be}`, X(fr.be) + 8, Y(M.matmul(fr.be).speedup) + 18, { size: 12, weight: 800, color: GREEN });
        plot.label(ctx, 'matrix multiply n × n', 120, 60, { size: 13, weight: 800, color: GREEN }); plot.label(ctx, 'vector add (n × 1000 elements)', 120, 80, { size: 13, weight: 800, color: AMBER });
        plot.label(ctx, 'problem size n (log)', 515, 386, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">OFFLOAD?</span><span class="ht-pill b">speedup incl. PCIe copies</span><span class="ht-pill g">FLOPs per byte</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'elements N', 8, 120, 1, N, v => { N = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'threads per block B', 4, 32, 4, B, v => { B = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
