/* VisualCS simulation — linked lists: nodes scattered in memory with next pointers, insertion as two ordered pointer writes, deletion by bypassing a node, list-versus-array work counts, in-place reversal step by step, and Floyd's fast/slow pointers on a list whose tail loops back (slider: where the tail loops to), from VCS.core */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('linked-lists', function (kit) {
    const C = VCS.core, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Linked list');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const L = C.list([3, 8, 5, 1, 9]), ADDR = [0x3a0, 0x1c8, 0x4f0, 0x268, 0x110];
    let loopTo = 3;
    /* draw a row of nodes; links: array of [fromIdx, toIdx] in row order; colors per node */
    function row(ctx, th, vals, y, o = {}) {
      const w = 96, gap = o.gap || 54, x0 = o.x0 || 60, xs = vals.map((_, i) => x0 + i * (w + gap));
      vals.forEach((v, i) => {
        const c = (o.col && o.col[i]) || BLUE;
        ctx.fillStyle = VCS.rgba(c, 0.16); ctx.fillRect(xs[i], y, w, 50); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(xs[i], y, w, 50);
        ctx.beginPath(); ctx.moveTo(xs[i] + 58, y); ctx.lineTo(xs[i] + 58, y + 50); ctx.stroke();
        plot.label(ctx, String(v), xs[i] + 29, y + 32, { size: 18, weight: 800, align: 'center', color: th.text });
        plot.circle(ctx, xs[i] + 77, y + 25, 4, th.muted, { fill: th.muted });
        if (o.tags && o.tags[i]) plot.label(ctx, o.tags[i], xs[i] + w / 2, y - 10, { size: 12, weight: 800, align: 'center', color: o.tagc ? o.tagc[i] : c });
        if (o.sub && o.sub[i]) plot.label(ctx, o.sub[i], xs[i] + w / 2, y + 68, { size: 10.5, mono: true, align: 'center', color: th.muted });
      });
      (o.links || vals.slice(1).map((_, i) => [i, i + 1])).forEach(([a, b]) => { if (b === -1) return; plot.arrow(ctx, xs[a] + 77, y + 25, xs[b] - 2, y + 25, (o.linkc && o.linkc[a]) || th.muted, { w: 2 }); });
      if (o.nullAt !== undefined) plot.label(ctx, '∅', xs[o.nullAt] + w + 20, y + 32, { size: 20, color: th.muted });
      return xs;
    }
    function build() {
      const f = [], ins = C.insertAt(L, 1, 7), rv = C.reverse(L), cyc = C.list([1, 2, 3, 4, 5, 6, 7, 8]); cyc.mem[7].next = loopTo - 1; const fl = C.floyd(cyc);
      f.push({ s: 0, kind: 'mem', t: 'nodes 3, 8, 5, 1, 9 live at scattered addresses; each stores the address of the next · head = 0x3a0', x: 'Order comes from the pointers, not from where the nodes sit in memory.' });
      f.push({ s: 1, kind: 'ins', step: 1, t: 'insert 7 after 8 — write ①: 7.next ← 8.next (so 7 points to 5)', x: 'Point the new node at the successor first, so nothing is lost.' });
      f.push({ s: 1, kind: 'ins', step: 2, t: `write ②: 8.next ← 7 · list is now ${C.walk(ins.L).join(' → ')} (2 writes, 1 hop to reach 8)`, x: 'Nothing moved: two pointers changed.' });
      f.push({ s: 2, kind: 'del', t: `delete 5: 8.next ← 5.next · list is now ${C.walk(C.deleteAt(L, 2).L).join(' → ')} (1 write)`, x: 'The bypassed node is unreachable; garbage collection or free() reclaims it.' });
      f.push({ s: 3, kind: 'cmp', t: 'same operations on 5 items: list = pointer hops and writes, array = element shifts and index steps', x: 'Lists win at the front and at held nodes; arrays win at indexing and at the end.' });
      rv.trace.forEach((r, k) => f.push({ s: 4, kind: 'rev', k, rv, t: `reverse step ${k + 1}: save next (${r.next ?? 'null'}), point ${r.cur} at ${r.prev ?? 'null'}, advance prev and cur`, x: 'prev, cur and next: O(1) extra memory, one pass.' }));
      fl.path.forEach((p, k) => f.push({ s: 5, kind: 'floyd', k, fl, cyc, t: `step ${k + 1}: slow at ${p[0]}, fast at ${p[1]}` + (k === fl.path.length - 1 ? (fl.cycle ? ` → they meet at ${fl.meet}; cycle starts at ${fl.start} (μ = ${fl.mu}), length λ = ${fl.lam}` : ' → fast reached the end: no cycle') : ''), x: 'Inside the loop, fast gains one node per step on slow, so they must meet.', end: k === fl.path.length - 1 }));
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'mem') {
        /* memory strip */
        plot.label(ctx, 'memory: each slot holds value | address of the next node', 260, 40, { size: 13, weight: 800, color: th.text });
        const slots = [0x110, 0x1c8, 0x268, 0x3a0, 0x4f0], sx = a => 60 + slots.indexOf(a) * 180;
        slots.forEach(a => { const k = ADDR.indexOf(a); ctx.strokeStyle = SLATE; ctx.lineWidth = 1.5; ctx.strokeRect(sx(a), 60, 160, 56); plot.label(ctx, '0x' + a.toString(16), sx(a) + 4, 132, { size: 11, mono: true, color: th.muted }); plot.label(ctx, `${L.mem[k].v} | ${L.mem[k].next < 0 ? 'null' : '0x' + ADDR[L.mem[k].next].toString(16)}`, sx(a) + 80, 94, { size: 15, mono: true, weight: 800, align: 'center', color: BLUE }); });
        ADDR.forEach((a, k) => { plot.circle(ctx, sx(a) + 80, 160, 15, AMBER, { fill: VCS.rgba(AMBER, 0.25), lw: 2 }); plot.label(ctx, String(k + 1), sx(a) + 80, 165, { size: 13, weight: 800, align: 'center', color: th.text }); });
        plot.label(ctx, '● = position when you follow the pointers from head', 60, 200, { size: 12, color: AMBER });
        plot.arrow(ctx, sx(0x3a0) + 80, 22, sx(0x3a0) + 80, 58, GREEN, { w: 2.5 }); plot.label(ctx, 'head', sx(0x3a0) + 100, 30, { size: 12, weight: 800, color: GREEN });
        plot.label(ctx, 'logical view (following the pointers from head)', 60, 260, { size: 13, weight: 800, color: th.text });
        row(ctx, th, C.walk(L), 290, { tags: ['head', '', '', '', 'tail'], nullAt: 4, sub: ADDR.map(a => '@0x' + a.toString(16)) });
        head.innerHTML = '<span class="ht-pill">LAYOUT</span><span class="ht-pill b">5 nodes</span>';
      } else if (fr.kind === 'ins') {
        const xs = row(ctx, th, [3, 8, 5, 1, 9], 250, { links: fr.step === 1 ? [[0, 1], [1, 2], [2, 3], [3, 4]] : [[0, 1], [2, 3], [3, 4]], nullAt: 4, tags: ['head', 'P', '', '', ''], col: [BLUE, PURPLE, BLUE, BLUE, BLUE] });
        const nx = (xs[1] + xs[2]) / 2, ny = 100;
        ctx.fillStyle = VCS.rgba(GREEN, 0.18); ctx.fillRect(nx, ny, 96, 50); ctx.strokeStyle = GREEN; ctx.lineWidth = 2.5; ctx.strokeRect(nx, ny, 96, 50);
        plot.label(ctx, '7', nx + 29, ny + 32, { size: 18, weight: 800, align: 'center', color: th.text }); plot.label(ctx, 'new node X', nx + 48, ny - 10, { size: 12, weight: 800, align: 'center', color: GREEN });
        plot.arrow(ctx, nx + 77, ny + 50, xs[2] + 30, 248, GREEN, { w: 3 }); plot.label(ctx, '① X.next ← P.next', nx + 120, ny + 95, { size: 13, weight: 800, color: GREEN });
        if (fr.step === 2) { plot.arrow(ctx, xs[1] + 77, 250, nx + 10, ny + 52, RED, { w: 3 }); plot.label(ctx, '② P.next ← X', xs[1] - 30, ny + 95, { size: 13, weight: 800, color: RED }); }
        head.innerHTML = `<span class="ht-pill">INSERT</span><span class="ht-pill ${fr.step === 2 ? 'g' : 'b'}">write ${fr.step} of 2</span>`;
      } else if (fr.kind === 'del') {
        const xs = row(ctx, th, [3, 8, 5, 1, 9], 220, { links: [[0, 1], [2, 3], [3, 4]], nullAt: 4, col: [BLUE, PURPLE, RED, BLUE, BLUE], tags: ['head', 'pred', 'removed', '', ''] });
        ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xs[1] + 77, 220); ctx.quadraticCurveTo(xs[2] + 48, 120, xs[3] + 20, 218); ctx.stroke();
        plot.arrow(ctx, xs[3] + 14, 200, xs[3] + 22, 218, RED, { w: 3 });
        plot.label(ctx, 'pred.next ← node.next', xs[2] - 10, 130, { size: 14, weight: 800, color: RED });
        head.innerHTML = '<span class="ht-pill">DELETE</span><span class="ht-pill r">1 write</span>';
      } else if (fr.kind === 'cmp') {
        const ops = [['insert at front', 2, 5], ['insert after position 1 (held)', 2, 3], ['delete position 2 (held predecessor)', 1, 2], ['read position 3', 3, 1], ['append (with tail pointer)', 2, 1]];
        plot.label(ctx, 'list (pointer hops + pointer writes)', 470, 40, { size: 13, weight: 800, color: BLUE }); plot.label(ctx, 'array (element shifts, writes or index steps)', 720, 40, { size: 13, weight: 800, color: AMBER });
        ops.forEach(([n, l, a], j) => { const y = 70 + j * 70; plot.label(ctx, n, 440, y + 24, { size: 14, align: 'right', color: th.text }); ctx.fillStyle = VCS.rgba(BLUE, 0.6); ctx.fillRect(470, y, Math.max(l * 40, 3), 30); plot.label(ctx, String(l), 478 + l * 40, y + 21, { size: 13, mono: true, color: th.text }); ctx.fillStyle = VCS.rgba(AMBER, 0.6); ctx.fillRect(720, y, Math.max(a * 40, 3), 30); plot.label(ctx, String(a), 728 + a * 40, y + 21, { size: 13, mono: true, color: th.text }); });
        plot.label(ctx, 'list costs for “held” positions assume you already have the node; finding it costs hops', 60, 425, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">LIST VS ARRAY</span>';
      } else if (fr.kind === 'rev') {
        const vals = [3, 8, 5, 1, 9], k = fr.k, links = [], col = vals.map((_, j) => j < k ? GREEN : j === k ? RED : BLUE);
        vals.forEach((_, j) => { if (j <= k && j > 0) links.push([j, j - 1]); if (j > k && j < 4) links.push([j, j + 1]); });
        const xs = row(ctx, th, vals, 200, { links: [], col, tags: vals.map((_, j) => j === k ? 'cur' : j === k - 1 ? 'prev' : j === k + 1 ? 'next' : '') });
        links.forEach(([a, b]) => { if (b < a) { ctx.strokeStyle = GREEN; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(xs[a] + 20, 250); ctx.quadraticCurveTo((xs[a] + xs[b]) / 2 + 48, 320, xs[b] + 77, 252); ctx.stroke(); plot.arrow(ctx, xs[b] + 84, 268, xs[b] + 77, 252, GREEN, { w: 2.5 }); } else plot.arrow(ctx, xs[a] + 77, 225, xs[b] - 2, 225, th.muted, { w: 2 }); });
        plot.label(ctx, '∅ ← ' + vals.slice(0, k + 1).reverse().join(' ← '), 60, 380, { size: 16, mono: true, weight: 800, color: GREEN });
        if (k < 4) plot.label(ctx, 'still to reverse: ' + vals.slice(k + 1).join(' → '), 560, 380, { size: 14, mono: true, color: th.muted });
        head.innerHTML = `<span class="ht-pill">REVERSE</span><span class="ht-pill b">node ${k + 1} / 5</span>`;
      } else {
        const { fl, cyc, k } = fr, n = 8, cx = 600, cy = 230, R = 140, start = loopTo - 1;
        /* tail (prefix) on the left, cycle as a ring */
        const lam = n - start, pos = j => j < start ? [80 + j * 110, cy] : [cx + R * Math.cos(Math.PI + (j - start) / lam * 2 * Math.PI), cy + R * Math.sin(Math.PI + (j - start) / lam * 2 * Math.PI)];
        for (let j = 0; j < n; j++) { const a = pos(j), b = pos(cyc.mem[j].next); plot.arrow(ctx, a[0], a[1], b[0], b[1], th.muted, { w: 1.8, r1: 24, r2: 26 }); }
        const [sv, fv] = fl.path[k];
        for (let j = 0; j < n; j++) { const [x, y] = pos(j), v = j + 1, isS = v === sv, isF = v === fv; plot.circle(ctx, x, y, 24, isS && isF ? PURPLE : isS ? GREEN : isF ? RED : SLATE, { fill: isS && isF ? PURPLE : isS ? GREEN : isF ? RED : th.surface, lw: 2 }); plot.label(ctx, String(v), x, y + 6, { size: 15, weight: 800, align: 'center', color: isS || isF ? '#fff' : th.text }); }
        plot.label(ctx, '● slow (1 step)', 60, 400, { size: 14, weight: 800, color: GREEN }); plot.label(ctx, '● fast (2 steps)', 230, 400, { size: 14, weight: 800, color: RED }); plot.label(ctx, '● both', 400, 400, { size: 14, weight: 800, color: PURPLE });
        if (k === fl.path.length - 1 && fl.cycle) plot.label(ctx, `meet at ${fl.meet} → restart one pointer at 1 → both step 1 → meet at ${fl.start} (cycle start)`, 60, 430, { size: 13, weight: 800, color: PURPLE });
        head.innerHTML = `<span class="ht-pill">FLOYD</span><span class="ht-pill b">tail → ${loopTo}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'tail (node 8) loops back to node', 1, 8, 1, loopTo, v => { loopTo = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
