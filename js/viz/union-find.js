/* VisualCS simulation — union–find: eight singletons, seven unions by rank drawn as a parent-pointer forest beside the parent and rank arrays, find(7) walking to the root and path compression re-pointing it, pointer hops for naive / compression / rank / both on random operations, and Kruskal's algorithm skipping edges whose ends share a root (slider: number of random operations), from VCS.core */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('union-find', function (kit) {
    const C = VCS.core, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Union–find');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const SETC = [BLUE, GREEN, AMBER, PURPLE, RED, '#0891b2', '#db2777', SLATE];
    const OPS = [[0, 1], [2, 3], [1, 3], [4, 5], [6, 7], [5, 7], [3, 7]];
    const G = { pos: [[90, 130], [250, 60], [250, 220], [420, 140], [590, 60], [590, 230]], E: [[0, 1, 4], [0, 2, 3], [1, 2, 1], [1, 3, 2], [2, 3, 4], [3, 4, 2], [4, 5, 6], [3, 5, 5]] };
    let m = 4000;
    /* forest layout: roots left to right, children under parents, leaf-count widths */
    function layout(p) {
      const n = p.length, kids = p.map(() => []), roots = []; p.forEach((q, i) => q === i ? roots.push(i) : kids[q].push(i));
      const width = i => kids[i].length ? kids[i].reduce((s, c) => s + width(c), 0) : 1, P = new Array(n); let x = 0;
      const place = (i, x0, d) => { const w = width(i); P[i] = [x0 + w / 2, d]; let xx = x0; kids[i].forEach(c => { place(c, xx, d + 1); xx += width(c); }); };
      roots.forEach(r => { place(r, x, 0); x += width(r); });
      return { P, total: x, roots };
    }
    function forest(ctx, th, D, o = {}) {
      const { P, total } = layout(D.p), sx = 560 / Math.max(total, 1), X = i => 40 + P[i][0] * sx, Y = i => 70 + P[i][1] * 85, root = i => C.find({ p: D.p.slice() }, i, false).root;
      D.p.forEach((q, i) => { if (q !== i) plot.arrow(ctx, X(i), Y(i), X(q), Y(q), (o.edge && o.edge(i)) || th.muted, { r1: 20, r2: 21, w: (o.edge && o.edge(i)) ? 3.5 : 2 }); });
      D.p.forEach((q, i) => { const c = (o.col && o.col(i)) || SETC[root(i)]; plot.circle(ctx, X(i), Y(i), 20, c, { fill: VCS.rgba(c, q === i ? 0.45 : 0.15), lw: q === i ? 3 : 2 }); plot.label(ctx, String(i), X(i), Y(i) + 6, { size: 15, weight: 800, align: 'center', color: th.text }); });
      plot.table(ctx, 640, 70, [['i'].concat(D.p.map((_, i) => String(i))), ['parent'].concat(D.p.map(String)), ['rank'].concat(D.r.map(String))], { colW: [64].concat(D.p.map(() => 34)), rowH: 28, head: true, fill: (r, c) => c && o.hl && o.hl.includes(c - 1) && r ? VCS.rgba(AMBER, 0.3) : null });
      plot.label(ctx, `${D.comps} set${D.comps === 1 ? '' : 's'} · deepest node ${Math.max(...C.depth(D))} hop${Math.max(...C.depth(D)) === 1 ? '' : 's'} from its root`, 640, 190, { size: 13, weight: 800, color: th.text });
    }
    const copy = D => ({ p: D.p.slice(), r: D.r.slice(), comps: D.comps });
    function build() {
      const f = [], D = C.dsu(8);
      f.push({ s: 0, kind: 'f', D: copy(D), t: '8 items, 8 sets: parent[i] = i, rank 0 — every item is its own root', x: 'A root is any item whose parent is itself; it names the set.' });
      OPS.forEach(([a, b], j) => { const ra = C.find({ p: D.p.slice() }, a, false).root, rb = C.find({ p: D.p.slice() }, b, false).root, rka = D.r[ra], rkb = D.r[rb], r = C.union(D, a, b), child = r.root === ra ? rb : ra; f.push({ s: 1, kind: 'f', D: copy(D), hl: [child, r.root], t: `union(${a}, ${b}): roots ${ra} (rank ${rka}) and ${rb} (rank ${rkb}) → ${rka === rkb ? 'equal ranks: ' + child + ' goes under ' + r.root + ', whose rank becomes ' + D.r[r.root] : 'lower rank ' + child + ' goes under ' + r.root} · ${D.comps} sets`, x: rka === rkb ? 'Only a merge of equal ranks makes a tree taller, and it at least doubles the size: height ≤ log₂ n.' : 'The shorter tree hangs under the taller one, so the height does not grow.' }); });
      const before = copy(D), f7 = C.find(D, 7);
      f.push({ s: 2, kind: 'f', D: before, path: [7, before.p[7], 0], hl: [7, before.p[7], 0], t: `find(7): 7 → ${before.p[7]} → 0 — root 0 after ${f7.hops} hops`, x: 'Two items are in the same set exactly when find returns the same root.' });
      f.push({ s: 3, kind: 'f', D: copy(D), hl: [7], t: `path compression: parent[7] ← 0 (was ${before.p[7]}) — the next find(7) takes 1 hop`, x: 'Every node passed on the way is re-pointed at the root; ranks are left as upper bounds.' });
      const cmp = C.compareDSU(2000, m);
      f.push({ s: 4, kind: 'cmp', cmp, t: `${m.toLocaleString('en')} random operations on 2 000 items: naive ${cmp.naive.hops.toLocaleString('en')} hops (depth ${cmp.naive.maxDepth}) · compression ${cmp.compress.hops.toLocaleString('en')} · rank ${cmp.rank.hops.toLocaleString('en')} (depth ${cmp.rank.maxDepth}) · both ${cmp.both.hops.toLocaleString('en')} (depth ${cmp.both.maxDepth})`, x: 'Naive linking can build long chains; either rule alone fixes most of it, and both together give O(α(n)) amortised.' });
      const K = C.dsu(6), es = G.E.slice().sort((a, b) => a[2] - b[2]), tree = []; let w = 0;
      es.forEach((e, j) => { const fu = C.find(K, e[0]).root, fv = C.find(K, e[1]).root, add = fu !== fv; if (add) { C.union(K, e[0], e[1]); tree.push(e); w += e[2]; } f.push({ s: 5, kind: 'k', es, j, tree: tree.slice(), w, add, t: `edge ${e[0]}–${e[1]} (weight ${e[2]}): find → ${fu} and ${fv} → ${add ? 'different roots: add it and union' : 'same root: it would close a cycle, skip'}` + (j === es.length - 1 ? ` · tree: ${tree.length} edges, total weight ${w}` : ''), x: 'Kruskal sorts the edges once; union–find makes every cycle check almost O(1).', end: j === es.length - 1 }); });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'f') {
        const onPath = new Set(fr.path || []);
        forest(ctx, th, fr.D, { hl: fr.hl, col: fr.path ? j => onPath.has(j) ? AMBER : null : null, edge: fr.path ? j => onPath.has(j) && j !== 0 ? AMBER : null : fr.s === 3 ? j => j === 7 ? GREEN : null : null });
        head.innerHTML = `<span class="ht-pill">${['SINGLETONS', 'UNION BY RANK', 'FIND', 'COMPRESSION'][fr.s]}</span><span class="ht-pill b">${fr.D.comps} set${fr.D.comps === 1 ? '' : 's'}</span>`;
      } else if (fr.kind === 'cmp') {
        const rows = [['naive', fr.cmp.naive, RED], ['compression only', fr.cmp.compress, AMBER], ['rank only', fr.cmp.rank, BLUE], ['rank + compression', fr.cmp.both, GREEN]], mx = Math.log10(Math.max(...rows.map(r => r[1].hops)) + 1);
        rows.forEach(([n, r, c], j) => { const y = 60 + j * 80, wd = Math.log10(r.hops + 1) / mx * 560; plot.label(ctx, n, 230, y + 26, { size: 14, weight: 700, align: 'right', color: th.text }); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(250, y, wd, 40); plot.label(ctx, `${r.hops.toLocaleString('en')} hops · depth ${r.maxDepth}`, 260 + wd, y + 26, { size: 13, mono: true, color: th.text }); });
        plot.label(ctx, 'bar length on a log scale', 250, 400, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">COMPARE</span><span class="ht-pill g">${(fr.cmp.naive.hops / Math.max(fr.cmp.both.hops, 1)).toFixed(0)}× fewer hops</span>`;
      } else {
        const inT = e => fr.tree.includes(e), cur = fr.es[fr.j];
        G.E.forEach(e => { const [a, b, w] = e, [x1, y1] = G.pos[a], [x2, y2] = G.pos[b], c = e === cur ? (fr.add ? GREEN : RED) : inT(e) ? GREEN : th.muted; plot.line(ctx, [[x1, y1], [x2, y2]], c, e === cur || inT(e) ? 4 : 1.5, fr.es.indexOf(e) < fr.j && !inT(e) ? [6, 5] : null); plot.label(ctx, String(w), (x1 + x2) / 2 + 8, (y1 + y2) / 2 - 6, { size: 13, weight: 800, color: c }); });
        G.pos.forEach(([x, y], v) => { plot.circle(ctx, x, y, 20, BLUE, { fill: th.surface, lw: 2.5 }); plot.label(ctx, String(v), x, y + 6, { size: 15, weight: 800, align: 'center', color: th.text }); });
        plot.table(ctx, 700, 40, [['edge', 'w', 'result']].concat(fr.es.map((e, j) => [`${e[0]}–${e[1]}`, String(e[2]), j > fr.j ? '' : inT(e) ? 'add' : 'skip'])), { colW: [70, 40, 70], rowH: 26, head: true, color: (r, c) => r && c === 2 ? (inT(fr.es[r - 1]) ? GREEN : RED) : null, fill: (r) => r === fr.j + 1 ? VCS.rgba(AMBER, 0.25) : null });
        head.innerHTML = `<span class="ht-pill">KRUSKAL</span><span class="ht-pill ${fr.add ? 'g' : 'r'}">${fr.add ? 'add' : 'skip'}</span><span class="ht-pill b">weight ${fr.w}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'random operations (on 2 000 items)', 1000, 8000, 1000, m, v => { m = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v).toLocaleString('en'));
    return { frames: build(), render };
  });
})();
