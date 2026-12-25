/* VisualCS simulation — k-d trees, quadtrees and R-trees: a k-d tree built with alternating median splits drawn as lines in the plane, a range query visiting and pruning cells (sliders: box corner and size), a point-region quadtree subdividing the same points, and Guttman’s quadratic split of six rectangles into two bounding boxes step by step, from VCS.ads */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('kd-quad-r-trees', function (kit) {
    const D = VCS.ads, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'k-d trees, quadtrees and R-trees');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let bx = 3, by = 2, bw = 4, bh = 4;
    const GX = v => 560 + v * 40, GY = v => 400 - v * 37;
    const key = p => p.join(',');
    const pre = t => t ? [t].concat(pre(t.l), pre(t.r)) : [];
    function quad(pts, x0, y0, s, depth, out) { out.push([x0, y0, s, depth]); if (pts.length <= 1 || depth >= 4) return; const h = s / 2; [[x0, y0], [x0 + h, y0], [x0, y0 + h], [x0 + h, y0 + h]].forEach(([qx, qy]) => quad(pts.filter(([x, y]) => x >= qx && x < qx + h && y >= qy && y < qy + h), qx, qy, h, depth + 1, out)); }
    function build() {
      const f = [], T = D.kd(D.KDP), nodes = pre(T), box = [bx, bx + bw, by, by + bh];
      nodes.forEach((n, j) => f.push({ s: 0, kind: 'kd', T, upto: j + 1, hl: key(n.p), t: `(${n.p}) splits on ${n.d ? 'y' : 'x'} = ${n.p[n.d]} (median of its cell)`, x: 'Depth even → vertical line on x; odd → horizontal line on y.' }));
      const vis = [], res = D.kdRange(T, box, vis), rs = new Set(res.map(key));
      vis.forEach((p, j) => f.push({ s: 1, kind: 'kd', T, upto: nodes.length, vis: vis.slice(0, j + 1), rs, box, hl: key(p), t: `visit (${p}): ${rs.has(key(p)) ? 'inside the box → report' : 'outside'}`, x: 'Descend into a side only if the box reaches across the splitting line.' }));
      f.push({ s: 1, kind: 'kd', T, upto: nodes.length, vis, rs, box, t: `range [${box[0]}, ${box[1]}] × [${box[2]}, ${box[3]}]: ${vis.length} of ${nodes.length} nodes visited, reported ${res.map(p => `(${p})`).join(', ') || 'none'}`, x: 'Worst case O(√n + k) in 2-D.' });
      const cells = []; quad(D.KDP, 0, 0, 16, 0, cells);
      f.push({ s: 2, kind: 'quad', cells, t: `region quadtree over [0,16)²: split any cell holding more than one point into four → ${cells.length} cells, depth ${Math.max(...cells.map(c => c[3]))}`, x: 'Depth depends on how close points are, not on n.' });
      f.push({ s: 3, kind: 'r', groups: null, t: `six rectangles to store in an R-tree node with M = 5 entries: overflow → split into two nodes of at least m = 2`, x: 'Each entry is a minimum bounding rectangle (MBR).' });
      const sp = D.quadSplit(D.RECTS, 2), g = [[sp.seeds[0]], [sp.seeds[1]]];
      f.push({ s: 4, kind: 'r', groups: g.map(x => x.slice()), t: `PickSeeds: ${sp.log[0]} — the pair that would waste the most area together`, x: 'waste = area(cover(a, b)) − area(a) − area(b).' });
      sp.log.slice(1).forEach(l => { const m = l.match(/^(\w) → group (\d)/); if (m) g[+m[2] - 1].push(m[1]); f.push({ s: 4, kind: 'r', groups: g.map(x => x.slice()), last: m && m[1], t: `PickNext: ${l}`, x: 'Take the entry with the strongest preference and add it to the group it enlarges less.' }); });
      f.push({ s: 5, kind: 'r', groups: sp.groups, t: `two nodes: {${sp.groups[0].join(', ')}} MBR [${sp.bb[0]}] and {${sp.groups[1].join(', ')}} MBR [${sp.bb[1]}] — compact and non-overlapping`, x: 'k-d: static points in memory; quadtree: games and images; R-tree: dynamic rectangles on disk.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'kd' || fr.kind === 'quad') {
        const L = v => 30 + v * 48, B = v => 395 - v * 37, XL = fr.kind === 'quad' ? v => 30 + v * 30 : L, YB = fr.kind === 'quad' ? v => 395 - v * 23 : B, M = fr.kind === 'quad' ? 16 : 10;
        ctx.strokeStyle = th.axis; ctx.lineWidth = 1.5; ctx.strokeRect(XL(0), YB(M), XL(M) - XL(0), YB(0) - YB(M));
        if (fr.kind === 'kd') {
          const shown = pre(fr.T).slice(0, fr.upto);
          (function draw(n, x0, x1, y0, y1) { if (!n || !shown.includes(n)) return; const v = n.p[n.d], c = n.d ? AMBER : PURPLE; if (n.d) plot.line(ctx, [[L(x0), B(v)], [L(x1), B(v)]], c, key(n.p) === fr.hl ? 3 : 1.5); else plot.line(ctx, [[L(v), B(y0)], [L(v), B(y1)]], c, key(n.p) === fr.hl ? 3 : 1.5); if (n.d) { draw(n.l, x0, x1, y0, v); draw(n.r, x0, x1, v, y1); } else { draw(n.l, x0, v, y0, y1); draw(n.r, v, x1, y0, y1); } })(fr.T, 0, 10, 0, 10);
          if (fr.box) { ctx.fillStyle = VCS.rgba(GREEN, 0.12); ctx.fillRect(L(fr.box[0]), B(fr.box[3]), L(fr.box[1]) - L(fr.box[0]), B(fr.box[2]) - B(fr.box[3])); ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.strokeRect(L(fr.box[0]), B(fr.box[3]), L(fr.box[1]) - L(fr.box[0]), B(fr.box[2]) - B(fr.box[3])); }
          const seen = new Set((fr.vis || []).map(key));
          D.drawBin(ctx, fr.T, { x: 560, y: 40, w: 420, h: 300 }, { r: 20, size: 11, text: n => n.p.join(','), sub: n => n.d ? 'y' : 'x', visible: n => shown.includes(n), color: n => { const k = key(n.p); return k === fr.hl ? RED : fr.rs && fr.rs.has(k) ? GREEN : seen.has(k) ? AMBER : fr.vis ? SLATE : BLUE; }, hl: n => key(n.p) === fr.hl });
        } else {
          fr.cells.forEach(([x0, y0, s, d]) => { ctx.strokeStyle = VCS.rgba(PURPLE, 0.4 + d * 0.12); ctx.lineWidth = 1.5; ctx.strokeRect(XL(x0), YB(y0 + s), XL(x0 + s) - XL(x0), YB(y0) - YB(y0 + s)); });
          plot.label(ctx, 'each split makes NW, NE, SW, SE', 560, 120, { size: 15, weight: 800, color: PURPLE });
          plot.label(ctx, `${fr.cells.length} cells`, 560, 160, { size: 15, color: th.text });
        }
        D.KDP.forEach(p => { const k = key(p), c = fr.rs && fr.rs.has(k) ? GREEN : k === fr.hl ? RED : BLUE; plot.circle(ctx, XL(p[0]), YB(p[1]), 5, c, { fill: c }); plot.label(ctx, `(${p})`, XL(p[0]) + 7, YB(p[1]) - 5, { size: 10, color: th.text }); });
        head.innerHTML = `<span class="ht-pill">${['K-D BUILD', 'RANGE QUERY', 'QUADTREE'][fr.s]}</span>${fr.box ? `<span class="ht-pill b">[${fr.box[0]},${fr.box[1]}]×[${fr.box[2]},${fr.box[3]}]</span><span class="ht-pill g">${fr.rs.size} found</span>` : ''}`;
      } else {
        const RX = v => 60 + v * 56, RY = v => 380 - v * 42, gcol = n => fr.groups ? (fr.groups[0].includes(n) ? BLUE : fr.groups[1].includes(n) ? AMBER : SLATE) : SLATE;
        for (let v = 0; v <= 16; v += 2) plot.label(ctx, String(v), RX(v), RY(0) + 18, { size: 10, align: 'center', color: th.muted });
        if (fr.groups) fr.groups.forEach((g, j) => { if (!g.length) return; const bb = g.map(n => D.RECTS.find(r => r[0] === n)[1]).reduce(D.cover); ctx.setLineDash([6, 4]); ctx.strokeStyle = j ? AMBER : BLUE; ctx.lineWidth = 2; ctx.strokeRect(RX(bb[0]) - 4, RY(bb[3]) - 4, RX(bb[2]) - RX(bb[0]) + 8, RY(bb[1]) - RY(bb[3]) + 8); ctx.setLineDash([]); plot.label(ctx, `MBR ${j + 1}: [${bb}] area ${D.area(bb)}`, 60 + j * 430, 30, { size: 13, weight: 800, color: j ? AMBER : BLUE }); });
        D.RECTS.forEach(([n, r]) => { const c = n === fr.last ? RED : gcol(n); ctx.fillStyle = VCS.rgba(c, 0.25); ctx.fillRect(RX(r[0]), RY(r[3]), RX(r[2]) - RX(r[0]), RY(r[1]) - RY(r[3])); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(RX(r[0]), RY(r[3]), RX(r[2]) - RX(r[0]), RY(r[1]) - RY(r[3])); plot.label(ctx, n, (RX(r[0]) + RX(r[2])) / 2, (RY(r[1]) + RY(r[3])) / 2 + 5, { size: 15, weight: 800, align: 'center', color: c }); });
        head.innerHTML = `<span class="ht-pill">${['', '', '', 'R-TREE', 'QUADRATIC SPLIT', 'RESULT'][fr.s]}</span><span class="ht-pill b">m = 2</span>${fr.groups ? `<span class="ht-pill g">${fr.groups[0].length} + ${fr.groups[1].length}</span>` : ''}`;
      }
      calc.textContent = fr.t;
    }
    const re = () => kit.setFrames(build(), true);
    kit.slider(ctrl, 'box x', 0, 9, 1, bx, v => { bx = Math.round(v); re(); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'box y', 0, 9, 1, by, v => { by = Math.round(v); re(); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'width', 1, 9, 1, bw, v => { bw = Math.round(v); re(); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'height', 1, 9, 1, bh, v => { bh = Math.round(v); re(); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
