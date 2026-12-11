/* VisualCS simulation — B+ tree insertion with splits, point search and range scan vs full table scan */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('database-indexing', function (kit) {
    const keys = VCS.bpKeys, T = VCS.bptree(keys);
    let target = 25, lo = 7, hi = 17;
    const box = kit.h('div', { class: 'diagram-wrap', style: 'margin:.4rem' }); kit.stage.appendChild(box);
    const info = kit.h('div', { class: 'stats-bar' }); kit.below.appendChild(info);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    function build() {
      const fr = [{ s: 0, t: 'Table without an index', x: `The users table holds ${keys.length} rows in ${Math.ceil(keys.length / 3)} heap pages (3 rows/page). Finding one id means reading pages until it is found — worst case all of them.`, tree: null }];
      T.trace.forEach((tr, i) => {
        const s = tr.split ? (tr.split === 'leaf' ? 2 : 3) : 1;
        if (i < 6 || tr.split || i === T.trace.length - 1) fr.push({ s, t: `Insert ${tr.key}${tr.split ? ` → ${tr.split} split` : ''}`, x: tr.split === 'leaf' ? 'The leaf would hold 4 keys (max 3), so it splits in two and the first key of the right leaf is <b>copied up</b> into the parent as a separator.' : tr.split ? 'The leaf split pushed a separator into a parent that was also full, so the parent split too and its middle key <b>moved up</b> — possibly creating a new root (the only way the tree gets taller).' : 'The key is placed in sorted position in the correct leaf; no split needed.', tree: tr.tree, hl: tr.key });
      });
      const s = T.search(target), r = T.range(lo, hi);
      fr.push({ s: 4, t: `Search for ${target}`, x: `Start at the root and follow separators: ${s.path.length} page reads reach the leaf (${s.found ? 'found' : 'not found'}). A full scan could need ${Math.ceil(keys.length / 3)}.`, tree: T.root(), path: s.path, hl: target });
      fr.push({ s: 5, t: `Range scan ${lo} ≤ key ≤ ${hi}`, x: `Descend once to the leaf holding ${lo}, then walk the leaf links rightwards across ${r.visited.length} leaves: ${r.out.join(', ')}.`, tree: T.root(), path: r.path, leaves: r.visited, range: [lo, hi] });
      return fr;
    }
    function layout(tree) {
      const levels = []; const q = [[tree, 0]];
      while (q.length) { const [n, d] = q.shift(); (levels[d] = levels[d] || []).push(n); (n.children || []).forEach(c => q.push([c, d + 1])); }
      const W = 1060, pos = {};
      levels.forEach((lv, d) => { const w = W / lv.length; lv.forEach((n, k) => { pos[n.id] = { x: w * k + w / 2, y: 40 + d * 100, n }; }); });
      return { levels, pos };
    }
    function render(i, f) {
      const th = VCS.plot.theme();
      if (!f.tree) {
        const pages = []; for (let p = 0; p < keys.length; p += 3) pages.push(keys.slice(p, p + 3));
        box.innerHTML = `<svg viewBox="0 0 1060 150" role="img" aria-label="Heap pages">${pages.map((pg, k) => `<g><rect x="${10 + k * 175}" y="30" width="160" height="70" rx="8" fill="var(--surface-2)" stroke="var(--border-strong)"/><text x="${90 + k * 175}" y="22" text-anchor="middle" font-size="11" style="fill:var(--muted)">page ${k + 1}</text><text x="${90 + k * 175}" y="72" text-anchor="middle" font-family="monospace" font-size="15" font-weight="700" style="fill:var(--text)">${pg.join('  ')}</text></g>`).join('')}<text x="530" y="135" text-anchor="middle" font-size="12" style="fill:var(--muted)">rows stored in insertion order — unsorted</text></svg>`;
        info.innerHTML = `<div class="stat"><div class="k">Full scan cost</div><div class="v">${pages.length} pages</div></div>`;
        return;
      }
      const L = layout(f.tree), H = 40 + L.levels.length * 100;
      const path = new Set(f.path || []), leaves = new Set(f.leaves || []);
      let s = `<svg viewBox="0 0 1060 ${H}" role="img" aria-label="B+ tree">`;
      Object.values(L.pos).forEach(p => (p.n.children || []).forEach(c => { const q = L.pos[c.id]; const on = path.has(p.n.id) && (path.has(c.id) || leaves.has(c.id)); s += `<line x1="${p.x}" y1="${p.y + 16}" x2="${q.x}" y2="${q.y - 16}" stroke="${on ? th.tp : th.axis}" stroke-width="${on ? 3.5 : 1.5}"/>`; }));
      const leafList = L.levels[L.levels.length - 1];
      leafList.forEach((n, k) => { if (k < leafList.length - 1) { const a = L.pos[n.id], b = L.pos[leafList[k + 1].id]; const on = leaves.has(n.id) && leaves.has(leafList[k + 1].id); s += `<line x1="${a.x + 40}" y1="${a.y}" x2="${b.x - 40}" y2="${b.y}" stroke="${on ? '#16a34a' : th.faint}" stroke-width="${on ? 3 : 1}" stroke-dasharray="4 3" marker-end=""/>`; } });
      Object.values(L.pos).forEach(p => {
        const n = p.n, w = Math.max(60, n.keys.length * 30 + 16), on = path.has(n.id) || leaves.has(n.id);
        const col = n.leaf ? '#16a34a' : VCS.color('p');
        s += `<g><rect x="${p.x - w / 2}" y="${p.y - 16}" width="${w}" height="32" rx="7" fill="${VCS.rgba(col, on ? 0.25 : 0.08)}" stroke="${on ? th.tp : col}" stroke-width="${on ? 3 : 1.5}"/>`;
        n.keys.forEach((k, j) => { const x = p.x - w / 2 + 8 + j * 30 + 15; const inR = f.range && k >= f.range[0] && k <= f.range[1] && n.leaf; const isHl = k === f.hl; s += `<text x="${x}" y="${p.y + 5}" text-anchor="middle" font-family="monospace" font-size="13" font-weight="${isHl || inR ? 800 : 600}" style="fill:${isHl ? th.tp : inR ? '#16a34a' : 'var(--text)'}">${k}</text>`; });
        s += '</g>';
      });
      box.innerHTML = s + '</svg>';
      const height = L.levels.length;
      info.innerHTML = `<div class="stat"><div class="k">Keys</div><div class="v">${leafList.reduce((a, n) => a + n.keys.length, 0)}</div></div><div class="stat"><div class="k">Height</div><div class="v">${height}</div></div><div class="stat"><div class="k">Lookup cost</div><div class="v">${height} index pages</div></div><div class="stat"><div class="k">Full scan</div><div class="v">${Math.ceil(keys.length / 3)} pages</div></div>`;
    }
    kit.slider(ctrl, 'search key', 1, 40, 1, target, v => { target = v; kit.setFrames(build(), true); kit.goTo(1e9 - 1); kit.goTo(kit.stepper.frames.length - 2); });
    kit.slider(ctrl, 'range low', 1, 40, 1, lo, v => { lo = Math.min(v, hi); kit.setFrames(build(), true); kit.goTo(1e9); });
    kit.slider(ctrl, 'range high', 1, 40, 1, hi, v => { hi = Math.max(v, lo); kit.setFrames(build(), true); kit.goTo(1e9); });
    return { frames: build(), render };
  });
})();
