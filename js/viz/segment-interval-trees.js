/* VisualCS simulation — segment and interval trees: six intervals on a number line, the segment tree skeleton over [0, 16), each interval landing on its canonical nodes, a stabbing query walking one root-to-leaf path (slider: x), and the centred interval tree answering the same query, from VCS.ads */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('segment-interval-trees', function (kit) {
    const D = VCS.ads, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Segment and interval trees');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', SLATE = '#94a3b8';
    let xv = 7;
    const X = v => 40 + v * 57.5;
    function build() {
      const f = [], x = xv + 0.5, segs = D.SEGS, hits = segs.filter(([, a, b]) => a <= x && x < b).map(s => s[0]);
      f.push({ s: 0, kind: 'line', big: true, t: `stabbing query: which of ${segs.map(([n, a, b]) => `${n}[${a},${b})`).join(' ')} contain x = ${x}? → ${hits.join(', ')}`, x: 'Scanning is O(n) per query; the trees make it O(log n + k).' });
      f.push({ s: 1, kind: 'seg', T: D.segTree(0, 16), t: 'segment tree skeleton over the elementary intervals [i, i+1) of [0, 16): 16 leaves, height 4', x: 'Each node covers the union of its leaves.' });
      segs.forEach(([n, a, b], j) => { const T = D.segTree(0, 16), hl = []; segs.slice(0, j + 1).forEach(([m, p, q], k) => D.segInsert(T, p, q, m, k === j ? hl : null)); f.push({ s: 2, kind: 'seg', T, cov: hl, cur: j, t: `insert ${n}[${a},${b}) → stored at ${hl.map(([l, h]) => `[${l},${h})`).join(' ')}`, x: 'Store at nodes fully inside; recurse where partial. At most two per level.' }); });
      const T = D.segTree(0, 16); segs.forEach(([n, a, b]) => D.segInsert(T, a, b, n)); const path = [], res = D.segStab(T, x, path);
      f.push({ s: 3, kind: 'seg', T, path, res, t: `stab ${x}: path ${path.map(([l, h]) => `[${l},${h})`).join(' → ')} reports ${res.join(', ')}`, x: 'Everything stored on the path contains x; nothing off it can.' });
      const it = D.ivTree(segs), ip = [], ir = D.ivStab(it, x, ip);
      f.push({ s: 4, kind: 'iv', it, ip, res: ir, t: `interval tree: centres visited ${ip.join(' → ')}, reported ${ir.join(', ')}`, x: 'At each centre scan the list sorted by left end (x < c) or right end (x > c) until the first miss.' });
      f.push({ s: 5, kind: 'line', res, t: `segment tree ${res.slice().sort().join(', ')} = interval tree ${ir.slice().sort().join(', ')} = brute force ${hits.slice().sort().join(', ')}`, x: 'Segment tree: O(n log n) space; interval tree: O(n) space; both O(log n + k).', end: true });
      return f;
    }
    function line(ctx, th, y0, rowH, hl) {
      const x = xv + 0.5;
      for (let v = 0; v <= 16; v++) { plot.line(ctx, [[X(v), y0 - 8], [X(v), y0 + D.SEGS.length * rowH]], th.grid, 1); plot.label(ctx, String(v), X(v), y0 - 12, { size: 10, align: 'center', color: th.muted }); }
      D.SEGS.forEach(([n, a, b], j) => { const y = y0 + j * rowH, hit = a <= x && x < b, col = hl === j ? AMBER : hit ? GREEN : SLATE; ctx.fillStyle = VCS.rgba(col, 0.45); ctx.fillRect(X(a), y + 2, X(b) - X(a), rowH - 5); plot.label(ctx, n, X(a) - 6, y + rowH - 6, { size: 12, weight: 800, align: 'right', color: col }); });
      plot.line(ctx, [[X(x), y0 - 4], [X(x), y0 + D.SEGS.length * rowH]], RED, 2.5);
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), x = xv + 0.5;
      if (fr.kind === 'line') line(ctx, th, 90, 46, -1);
      else if (fr.kind === 'seg') {
        const inCov = n => fr.cov && fr.cov.some(([l, h]) => l === n.lo && h === n.hi), onP = n => fr.path && fr.path.some(([l, h]) => l === n.lo && h === n.hi);
        plot.tree(ctx, fr.T, { x: 25, y: 18, w: 950, h: 240 }, { r: 15, size: 10, kids: n => n.l ? [n.l, n.r] : [], text: n => n.hi - n.lo === 1 ? String(n.lo) : `${n.lo}-${n.hi}`, sub: n => n.segs.join(''), color: n => inCov(n) ? AMBER : onP(n) ? RED : n.segs.length ? BLUE : SLATE, hl: n => inCov(n) || onP(n) });
        line(ctx, th, 318, 17, fr.cur == null ? -1 : fr.cur);
      } else {
        D.drawBin(ctx, fr.it, { x: 200, y: 40, w: 600, h: 200 }, { r: 24, text: n => 'c=' + n.c, sub: n => n.here.join(','), color: n => fr.ip.includes(n.c) ? RED : BLUE, hl: n => fr.ip.includes(n.c) });
        line(ctx, th, 318, 17, -1);
      }
      head.innerHTML = `<span class="ht-pill">${['STABBING', 'SKELETON', 'INSERT', 'SEGMENT STAB', 'INTERVAL TREE', 'COMPARE'][fr.s]}</span><span class="ht-pill b">x = ${x}</span>${fr.res ? `<span class="ht-pill g">${fr.res.join(', ')}</span>` : ''}`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'query x', 0, 15, 1, xv, v => { xv = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v) + 0.5));
    return { frames: build(), render };
  });
})();
