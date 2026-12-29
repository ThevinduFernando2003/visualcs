/* VisualCS simulation — Memory management and GC: call-stack frames for fact(3), a 64-unit heap served by a free-list allocator with splitting and coalescing (slider: first fit or best fit) ending in external fragmentation, and a 9-object heap collected by reference counting (cycle leak), mark-and-sweep and Cheney copying, from VCS.prog */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('memory-management-gc', function (kit) {
    const P = VCS.prog, plot = VCS.plot, H = P.HEAP;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Stack, heap allocator and garbage collection');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed', COLS = ['#2563eb', '#7c3aed', '#0891b2', '#d97706', '#db2777', '#16a34a', '#65a30d'];
    const GPOS = { A: [120, 120], B: [270, 120], C: [420, 200], D: [120, 280], E: [270, 340], H: [570, 120], F: [720, 280], G: [870, 280], I: [870, 120] };
    let fit = 0;
    function build() {
      const f = [], pol = fit ? 'best' : 'first', R = P.runAlloc(pol), rc = P.refcount(H), ms = P.markSweep(H), ch = P.cheney(H);
      P.factFrames(3).forEach(e => f.push({ s: 0, panel: 'stack', ev: e, t: e.op === 'call' ? `call fact(${e.k}): push a frame (k = ${e.k}, return address) — depth ${e.depth}` : `fact(${e.k}) returns ${e.r}: pop its frame — memory freed automatically`, x: 'Call stack.' }));
      R.log.forEach((l, k) => { const st = P.fragStats(l.blocks), prevHoles = k ? P.fragStats(R.log[k - 1].blocks).holes : 1, merged = l.op === 'free' && st.holes <= prevHoles; f.push({ s: k < 4 ? 1 : 2, panel: 'heap', blocks: l.blocks, last: l, end: false, t: l.op === 'malloc' ? (l.ok ? `${pol} fit: malloc(${l.n}) for ${l.id} → block at ${l.at}${l.blocks.some(b => b.free) ? ', remainder split off as a free block' : ''}` : `malloc(${l.n}) for ${l.id} FAILS: ${st.free} units free but the largest hole is ${st.largest} — external fragmentation ${(st.ext * 100).toFixed(0)}%`) : `free(${l.id}) → block returns to the free list${merged ? ' and coalesces with its free neighbour' : ''}`, x: 'Allocator.' }); });
      f.push({ s: 3, panel: 'gc', mode: 'rc', rc, t: `reference counting: H and I start at 0 → freed (H’s release drops C from 3 to 2); F ↔ G keep each other at 1 → leaked although unreachable`, x: 'Reference counting.' });
      ms.marked.forEach((o, k) => f.push({ s: 4, panel: 'gc', mode: 'mark', marked: ms.marked.slice(0, k + 1), t: `mark phase: reach ${o} from the roots (${ms.marked.slice(0, k + 1).join(' ')})`, x: 'Mark.' }));
      f.push({ s: 4, panel: 'gc', mode: 'sweep', marked: ms.marked, t: `sweep phase: unmarked ${ms.swept.join(', ')} are freed — the F ↔ G cycle is collected too`, x: 'Sweep.' });
      ch.steps.forEach((s, k) => f.push({ s: 5, panel: 'copy', to: s.to, scan: k + 1, ch, end: k === ch.steps.length - 1, t: `Cheney: scan ${s.scan}, copy its children → to-space ${s.to.join(' ')}${k === ch.steps.length - 1 ? ` · done: survivors are contiguous, ${ch.reclaimed.join(' ')} vanish with from-space` : ''}`, x: 'Copying.' }));
      return f;
    }
    function drawGraph(ctx, th, col) {
      Object.entries(H.refs).forEach(([o, rs]) => rs.forEach(u => { const [x1, y1] = GPOS[o], [x2, y2] = GPOS[u], d = Math.hypot(x2 - x1, y2 - y1), off = (o === 'F' || o === 'G') ? 10 * (o === 'F' ? 1 : -1) : 0; plot.arrow(ctx, x1 + (x2 - x1) * 28 / d, y1 + (y2 - y1) * 28 / d + off, x2 - (x2 - x1) * 30 / d, y2 - (y2 - y1) * 30 / d + off, th.muted, { w: 2 }); }));
      H.roots.forEach(r => { const [x, y] = GPOS[r]; plot.arrow(ctx, x - 90, y, x - 30, y, BLUE, { w: 3, label: 'root' }); });
      Object.keys(GPOS).forEach(o => { const [x, y] = GPOS[o], c = col(o); ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fillStyle = c ? VCS.rgba(c, 0.25) : th.surface; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = c || th.muted; ctx.stroke(); plot.label(ctx, o, x, y + 6, { size: 17, weight: 800, align: 'center', color: th.text }); });
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.panel === 'stack') { const x0 = 380, w = 240, hh = 60, base = 380;
        plot.label(ctx, 'call stack (grows up here)', 500, 40, { size: 15, weight: 800, align: 'center', color: th.muted });
        ctx.fillStyle = th.surface; ctx.fillRect(x0, base, w, 40); ctx.strokeStyle = th.muted; ctx.lineWidth = 1.5; ctx.strokeRect(x0, base, w, 40); plot.label(ctx, 'main()', 500, base + 26, { size: 15, weight: 700, align: 'center', color: th.muted });
        fr.ev.stack.forEach((k, d) => { const y = base - (d + 1) * hh, top = d === fr.ev.stack.length - 1; ctx.fillStyle = VCS.rgba(top ? AMBER : BLUE, 0.18); ctx.fillRect(x0, y, w, hh - 4); ctx.lineWidth = top ? 3 : 1.5; ctx.strokeStyle = top ? AMBER : BLUE; ctx.strokeRect(x0, y, w, hh - 4); plot.label(ctx, `fact(k = ${k})`, 500, y + 25, { size: 15, weight: 800, align: 'center', color: th.text }); plot.label(ctx, 'locals · return address', 500, y + 44, { size: 12, align: 'center', color: th.muted }); });
        if (fr.ev.op === 'return') plot.label(ctx, `← returned ${fr.ev.r}`, x0 + w + 20, base - fr.ev.depth * hh + 30, { size: 16, mono: true, weight: 800, color: GREEN });
      } else if (fr.panel === 'heap') { const x0 = 50, W = 900, u = W / 64, y0 = 150, hh = 90;
        let ci = 0; const cmap = {}; 'abcdefg'.split('').forEach(c => cmap[c] = COLS[ci++ % COLS.length]);
        fr.blocks.forEach(b => { const x = x0 + b.start * u, w = b.size * u, hl = !b.free && b.id === fr.last.id; ctx.fillStyle = b.free ? th.surface : VCS.rgba(cmap[b.id], hl ? 0.45 : 0.25); ctx.fillRect(x, y0, w, hh); ctx.lineWidth = hl ? 3 : 1.5; ctx.strokeStyle = b.free ? th.muted : cmap[b.id]; ctx.strokeRect(x, y0, w, hh);
          if (b.free) { ctx.save(); ctx.beginPath(); ctx.rect(x, y0, w, hh); ctx.clip(); for (let s = -hh; s < w; s += 12) plot.line(ctx, [[x + s, y0 + hh], [x + s + hh, y0]], th.grid, 1); ctx.restore(); }
          plot.label(ctx, b.free ? `free ${b.size}` : `${b.id}: ${b.size}`, x + w / 2, y0 + hh / 2 + 6, { size: w > 40 ? 15 : 11, weight: 800, align: 'center', color: b.free ? th.muted : th.text });
          plot.label(ctx, String(b.start), x + 2, y0 + hh + 18, { size: 11, mono: true, color: th.muted }); });
        plot.label(ctx, '64', x0 + W - 14, y0 + hh + 18, { size: 11, mono: true, color: th.muted });
        const st = P.fragStats(fr.blocks); plot.label(ctx, `free ${st.free} in ${st.holes} hole${st.holes === 1 ? '' : 's'} · largest ${st.largest} · external fragmentation ${(st.ext * 100).toFixed(0)}%`, 500, 330, { size: 15, weight: 700, align: 'center', color: fr.last.ok === false ? RED : th.text });
        plot.label(ctx, `${fit ? 'best' : 'first'} fit · last op: ${fr.last.op}(${fr.last.id}${fr.last.n ? ', ' + fr.last.n : ''})${fr.last.ok === false ? ' failed' : ''}`, 500, 90, { size: 16, weight: 800, align: 'center', color: fr.last.ok === false ? RED : fr.last.op === 'free' ? GREEN : BLUE });
      } else if (fr.panel === 'gc') {
        if (fr.mode === 'rc') { drawGraph(ctx, th, o => fr.rc.freed.includes(o) ? GREEN : fr.rc.leaked.includes(o) ? RED : BLUE); Object.keys(GPOS).forEach(o => plot.label(ctx, 'rc ' + fr.rc.init[o], GPOS[o][0], GPOS[o][1] + 46, { size: 12, mono: true, align: 'center', color: th.muted }));
          plot.label(ctx, 'green = freed (count 0) · red = leaked cycle · blue = live', 500, 425, { size: 13, align: 'center', color: th.muted }); }
        else { drawGraph(ctx, th, o => fr.marked.includes(o) ? GREEN : fr.mode === 'sweep' ? RED : null); plot.label(ctx, fr.mode === 'sweep' ? 'red = swept (freed)' : 'green = marked reachable', 500, 425, { size: 13, align: 'center', color: th.muted }); }
      } else if (fr.panel === 'copy') { const ks = Object.keys(H.refs), cw = 90, x0 = 95;
        plot.label(ctx, 'from-space', 40, 110, { size: 14, weight: 800, color: th.muted }); plot.label(ctx, 'to-space', 40, 290, { size: 14, weight: 800, color: GREEN });
        ks.forEach((o, k) => { const x = x0 + k * cw, cp = fr.to.includes(o); ctx.fillStyle = cp ? VCS.rgba(AMBER, 0.15) : th.surface; ctx.fillRect(x, 130, cw - 8, 60); ctx.strokeStyle = cp ? AMBER : th.muted; ctx.lineWidth = 1.5; ctx.strokeRect(x, 130, cw - 8, 60); plot.label(ctx, o, x + cw / 2 - 4, 158, { size: 17, weight: 800, align: 'center', color: th.text }); plot.label(ctx, cp ? '→ ' + fr.to.indexOf(o) : '', x + cw / 2 - 4, 180, { size: 12, mono: true, align: 'center', color: AMBER }); });
        fr.to.forEach((o, k) => { const x = x0 + k * cw, sc = k < fr.scan; ctx.fillStyle = VCS.rgba(GREEN, sc ? 0.3 : 0.12); ctx.fillRect(x, 310, cw - 8, 60); ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.strokeRect(x, 310, cw - 8, 60); plot.label(ctx, o, x + cw / 2 - 4, 346, { size: 17, weight: 800, align: 'center', color: th.text }); });
        const ptr = (x, col, txt, dy) => { plot.arrow(ctx, x, 420, x, 376, col, { w: 2.5 }); plot.label(ctx, txt, x + 8, 412 + dy, { size: 13, weight: 800, color: col }); };
        if (fr.scan >= fr.to.length) ptr(x0 + fr.to.length * cw - 4, GREEN, 'scan = free → done', 0);
        else { ptr(x0 + fr.scan * cw - 4, PURPLE, 'scan', 0); ptr(x0 + fr.to.length * cw - 4, AMBER, 'free', 0); }
      }
      head.innerHTML = `<span class="ht-pill">${['STACK', 'MALLOC', 'FREE & REUSE', 'REFCOUNT', 'MARK-SWEEP', 'COPYING'][fr.s]}</span><span class="ht-pill b">${fit ? 'best' : 'first'} fit</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'allocator', 0, 1, 1, fit, v => { fit = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v) ? 'best fit' : 'first fit');
    return { frames: build(), render };
  });
})();
