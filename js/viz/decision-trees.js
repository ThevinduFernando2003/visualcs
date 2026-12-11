/* VisualCS simulation — ID3 tree growing on Play-Tennis + CART depth/overfitting explorer */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('decision-trees', function (kit) {
    const D = VCS.dt, f3 = x => VCS.fmt(x, 3), SVGNS = 'http://www.w3.org/2000/svg';
    let crit = 'entropy';
    const treeBox = kit.h('div', { class: 'diagram-wrap', style: 'margin:.3rem' }); kit.stage.appendChild(treeBox);
    const gainBox = kit.h('div', { style: 'padding:.3rem .9rem' }); kit.below.appendChild(gainBox);

    /* ---------- ID3 ---------- */
    let nid = 0;
    function grow(rows, avail, depth) {
      const node = { id: nid++, rows, imp: D[crit](rows), counts: D.counts(rows), depth };
      if (node.imp === 0 || !avail.length) { node.leaf = node.counts[0] >= node.counts[1] ? 'Yes' : 'No'; return node; }
      node.gains = avail.map(a => ({ a, ...D.gain(rows, a, crit) })).sort((x, y) => y.gain - x.gain);
      node.attr = node.gains[0].a;
      node.children = node.gains[0].parts.map(p => ({ v: p.v, node: grow(p.rows, avail.filter(a => a !== node.attr), depth + 1) }));
      return node;
    }
    let root, frames;
    function layout(n, x0, x1) { n.x = (x0 + x1) / 2; if (!n.children) return; const w = (x1 - x0) / n.children.length; n.children.forEach((c, i) => layout(c.node, x0 + i * w, x0 + (i + 1) * w)); }
    function build() {
      nid = 0; root = grow(D.rows, [0, 1, 2, 3], 0); layout(root, 0, 1060);
      frames = []; const shown = new Set([root.id]); const decided = new Set();
      frames.push({ s: 0, t: 'All 14 days start at the root', x: 'The root node holds every training example: 9 days we played, 5 we did not. The tree will ask questions to separate them.', shown: new Set(shown), decided: new Set(), cur: root.id });
      const q = [root];
      while (q.length) {
        const n = q.shift();
        const where = n.depth === 0 ? 'the root (all 14 days)' : `this branch (${n.rows.length} days)`;
        if (n.leaf) { frames.push({ s: n.depth === 0 ? 1 : 4, t: `Leaf: ${n.leaf}`, x: `All ${n.rows.length} days at ${where} have the same answer (${n.counts[0]} Yes / ${n.counts[1]} No), so ${crit} = 0 — no further question needed.`, shown: new Set(shown), decided: new Set(decided), cur: n.id }); continue; }
        frames.push({ s: n.depth === 0 ? 1 : 4, t: `${crit === 'entropy' ? 'Entropy' : 'Gini'} at ${n.depth === 0 ? 'the root' : 'a new node'}`, x: `${n.counts[0]} Yes / ${n.counts[1]} No → ${crit} = <b>${f3(n.imp)}</b>.`, shown: new Set(shown), decided: new Set(decided), cur: n.id });
        frames.push({ s: 2, t: 'Score every remaining attribute', x: `Gain = ${crit}(parent) − weighted ${crit}(children). ${n.gains.map(g => `${D.attrs[g.a]} ${f3(g.gain)}`).join(', ')}.`, shown: new Set(shown), decided: new Set(decided), cur: n.id, gains: n.gains, node: n });
        decided.add(n.id); n.children.forEach(c => shown.add(c.node.id));
        frames.push({ s: 3, t: `Split on ${D.attrs[n.attr]}`, x: `${D.attrs[n.attr]} has the highest gain (${f3(n.gains[0].gain)}). One branch per value: ${n.children.map(c => `${c.v} (${c.node.counts[0]}Y/${c.node.counts[1]}N)`).join(', ')}.`, shown: new Set(shown), decided: new Set(decided), cur: n.id });
        n.children.forEach(c => q.push(c.node));
      }
      frames.push({ s: 5, t: 'Classify a new day', x: 'New day: Sunny, Cool, High humidity, Strong wind → Outlook = Sunny → Humidity = High → <b>No</b>. The highlighted path is the rule that fires.', shown: new Set(shown), decided: new Set(decided), path: ['Sunny', 'High'] });
      return frames;
    }
    function all(n, out = []) { out.push(n); (n.children || []).forEach(c => all(c.node, out)); return out; }
    function drawTree(f) {
      const th = VCS.plot.theme();
      const nodes = all(root); const H = 70 + 110 * Math.max(...nodes.map(n => n.depth));
      const y = d => 36 + d * 110;
      let svg = `<svg viewBox="0 0 1060 ${H + 40}" role="img" aria-label="Decision tree under construction">`;
      // path for classification
      const onPath = new Set(); if (f.path) { let n = root; onPath.add(n.id); f.path.forEach(v => { const c = (n.children || []).find(cc => cc.v === v); if (c) { n = c.node; onPath.add(n.id); } }); }
      nodes.forEach(n => (n.children || []).forEach(c => {
        if (!f.shown.has(c.node.id)) return;
        const hot = onPath.has(n.id) && onPath.has(c.node.id);
        svg += `<path d="M${n.x},${y(n.depth) + 26} C${n.x},${y(n.depth) + 70} ${c.node.x},${y(c.node.depth) - 60} ${c.node.x},${y(c.node.depth) - 26}" fill="none" stroke="${hot ? th.tp : th.axis}" stroke-width="${hot ? 4 : 2}"/>`;
        svg += `<text x="${(n.x + c.node.x) / 2}" y="${(y(n.depth) + y(c.node.depth)) / 2 + 4}" text-anchor="middle" font-size="12" font-weight="700" style="fill:${hot ? th.tp : th.muted};paint-order:stroke;stroke:${th.surface};stroke-width:4px">${c.v}</text>`;
      }));
      nodes.forEach(n => {
        if (!f.shown.has(n.id)) return;
        const cur = f.cur === n.id, w = 150, h = 52;
        const leafCol = n.leaf === 'Yes' ? '#16a34a' : '#dc2626';
        const fill = n.leaf ? VCS.rgba(leafCol, 0.15) : VCS.rgba(VCS.color('p'), f.decided.has(n.id) ? 0.14 : 0.05);
        const stroke = n.leaf ? leafCol : cur ? th.tp : VCS.color('p');
        const title = n.leaf ? `Leaf: ${n.leaf}` : f.decided.has(n.id) ? D.attrs[n.attr] + '?' : '? (evaluating)';
        svg += `<g><rect x="${n.x - w / 2}" y="${y(n.depth) - h / 2}" width="${w}" height="${h}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${cur || onPath.has(n.id) ? 3.5 : 1.6}"/>
          <text x="${n.x}" y="${y(n.depth) - 6}" text-anchor="middle" font-size="13" font-weight="800" style="fill:var(--text)">${title}</text>
          <text x="${n.x}" y="${y(n.depth) + 13}" text-anchor="middle" font-size="11" font-family="monospace" style="fill:var(--muted)">${n.counts[0]}Y/${n.counts[1]}N · ${crit === 'entropy' ? 'H' : 'G'}=${f3(n.imp)}</text></g>`;
      });
      treeBox.innerHTML = svg + '</svg>';
    }
    function render(i, f) {
      drawTree(f);
      if (f.gains) {
        const n = f.node;
        gainBox.innerHTML = `<div class="sim-cap">Candidate splits at this node (${n.rows.length} days, ${crit} = ${f3(n.imp)})</div><div class="table-wrap"><table class="data"><thead><tr><th>Attribute</th><th>Children (Yes/No → ${crit})</th><th class="num">Gain</th></tr></thead><tbody>${f.gains.map((g, k) => `<tr class="${k === 0 ? 'hl' : ''}"><td>${D.attrs[g.a]}</td><td>${g.parts.map(p => `${p.v}: ${D.counts(p.rows).join('/')} → ${f3(p.imp)}`).join(' · ')}</td><td class="num">${f3(g.gain)}</td></tr>`).join('')}</tbody></table></div>`;
      } else gainBox.innerHTML = '<p class="faint" style="margin:.4rem 0">The gain table appears when a node scores its candidate splits.</p>';
    }
    kit.caption('Criterion');
    const cb = {};
    [['entropy', 'Entropy (ID3)'], ['gini', 'Gini (CART)']].forEach(([id, l]) => { cb[id] = kit.button(l, () => { crit = id; Object.values(cb).forEach(b => b.classList.toggle('on', b === cb[id])); kit.setFrames(build()); }); });
    cb.entropy.classList.add('on');

    /* ---------- CART depth explorer (2-D numeric) ---------- */
    const P = VCS.plot;
    const cartWrap = kit.h('div', { style: 'padding:.4rem .9rem .9rem;border-top:1px solid var(--border)' }, '<div class="sim-cap">CART on 2-D numeric data — drag max depth: train vs test accuracy (● class 0, ▲ class 1, ◇ test points)</div>');
    kit.below.appendChild(cartWrap);
    const cs = kit.h('div', { class: 'sim-split' }); cartWrap.appendChild(cs);
    const cA = kit.h('div'), cB = kit.h('div'); cs.append(cA, cB);
    const CV = P.canvas(cA, 520, 360, 'Decision regions of a CART tree'), AC = P.canvas(cB, 480, 360, 'Accuracy vs depth');
    const r = VCS.rng(13); const pts = [];
    for (let i = 0; i < 160; i++) { const x = r.range(0, 10), y = r.range(0, 10); let c = (Math.sin(x * 0.9) * 2 + 5 > y) ? 1 : 0; if (r.next() < 0.12) c = 1 - c; pts.push([x, y, c, r.next() < 0.3]); }
    const train = pts.filter(p => !p[3]), test = pts.filter(p => p[3]);
    const gini = s => { if (!s.length) return 0; const p1 = s.filter(p => p[2]).length / s.length; return 1 - p1 * p1 - (1 - p1) * (1 - p1); };
    function cart(s, d, maxD) {
      const p1 = s.filter(p => p[2]).length;
      const node = { pred: p1 * 2 >= s.length ? 1 : 0 };
      if (d >= maxD || s.length < 4 || gini(s) === 0) return node;
      let best = null;
      for (const f of [0, 1]) {
        const vals = Array.from(new Set(s.map(p => p[f]))).sort((a, b) => a - b);
        for (let i = 1; i < vals.length; i++) {
          const th = (vals[i - 1] + vals[i]) / 2, L = s.filter(p => p[f] <= th), R = s.filter(p => p[f] > th);
          const g = (L.length * gini(L) + R.length * gini(R)) / s.length;
          if (!best || g < best.g) best = { f, th, g, L, R };
        }
      }
      if (!best || best.g >= gini(s)) return node;
      return { f: best.f, th: best.th, l: cart(best.L, d + 1, maxD), r: cart(best.R, d + 1, maxD), pred: node.pred };
    }
    const predict = (n, p) => (n.f === undefined ? n.pred : p[n.f] <= n.th ? predict(n.l, p) : predict(n.r, p));
    const acc = (n, s) => s.filter(p => predict(n, p) === p[2]).length / s.length;
    const curve = []; for (let d = 1; d <= 10; d++) { const t = cart(train, 0, d); curve.push([acc(t, train), acc(t, test)]); }
    let depth = 3;
    function drawCart() {
      const th = P.theme(), tree = cart(train, 0, depth), ctx = CV.ctx; CV.clear();
      const ax = P.axes(ctx, { x: 36, y: 10, w: 470, h: 320 }, [0, 10], [0, 10], { grid: false });
      for (let px = ax.box.x; px < ax.box.x + ax.box.w; px += 6) for (let py = ax.box.y; py < ax.box.y + ax.box.h; py += 6) { const c = predict(tree, [ax.ix(px + 3), ax.iy(py + 3)]); ctx.fillStyle = c ? 'rgba(225,29,72,.13)' : 'rgba(37,99,235,.11)'; ctx.fillRect(px, py, 6, 6); }
      train.forEach(p => P.point(ctx, ax.X(p[0]), ax.Y(p[1]), p[2] ? 'tri' : 'circle', p[2] ? '#e11d48' : '#2563eb', 4));
      test.forEach(p => P.point(ctx, ax.X(p[0]), ax.Y(p[1]), 'diamond', p[2] ? '#e11d48' : '#2563eb', 5, { hollow: true, lw: 1.8 }));
      P.label(ctx, `depth ${depth}: train ${(curve[depth - 1][0] * 100).toFixed(0)}% · test ${(curve[depth - 1][1] * 100).toFixed(0)}%`, ax.box.x + 6, ax.box.y + 16, { bg: th.surface, mono: true, size: 11 });
      const c2 = AC.ctx; AC.clear();
      const a2 = P.axes(c2, { x: 50, y: 12, w: 410, h: 300 }, [1, 10], [0.5, 1.02], { xticks: 9, xlabel: 'max depth', ylabel: 'accuracy', fmt: v => +v.toFixed(2) + '' });
      P.line(c2, curve.map((c, k) => [a2.X(k + 1), a2.Y(c[0])]), '#2563eb', 2.5);
      P.line(c2, curve.map((c, k) => [a2.X(k + 1), a2.Y(c[1])]), '#d97706', 2.5);
      P.point(c2, a2.X(depth), a2.Y(curve[depth - 1][1]), 'diamond', '#d97706', 7);
      P.label(c2, '● train', a2.box.x + 6, a2.box.y + a2.box.h - 26, { color: '#2563eb', weight: 800, size: 11 });
      P.label(c2, '◆ test', a2.box.x + 6, a2.box.y + a2.box.h - 10, { color: '#d97706', weight: 800, size: 11 });
    }
    const sl = kit.h('div', { class: 'sliders' }); cartWrap.appendChild(sl);
    kit.slider(sl, 'max depth', 1, 10, 1, depth, v => { depth = v; drawCart(); });
    drawCart();
    return { frames: build(), render, onTheme: drawCart };
  });
})();
