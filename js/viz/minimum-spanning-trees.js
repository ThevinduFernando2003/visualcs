/* VisualCS simulation — Kruskal (sorted edges + union–find) and Prim (cut edges) building a minimum spanning tree */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('minimum-spanning-trees', function (kit) {
    const GK = VCS.G, M = VCS.mst;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const split = kit.h('div', { class: 'pl-split' }); kit.stage.appendChild(split);
    const left = kit.h('div', { class: 'gt-g' }), right = kit.h('div', { class: 'gt-side' });
    split.appendChild(left); split.appendChild(right);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const PAL = ['#2563eb', '#dc2626', '#16a34a', '#f59e0b', '#7c3aed', '#0891b2', '#db2777', '#65a30d'];
    let mode = 'kruskal', pid = 'campus', G, R, start = null, tau = 0;

    function build() {
      G = GK.layout(GK.parse(M.presets[pid].text), 600, 400); tau = M.countSpanning(G);
      if (mode === 'kruskal') {
        R = M.kruskal(G);
        return [{ s: 1, ph: 0, k: 0, t: `Sort ${G.edges.length} edges by weight`, x: `Every vertex starts in its own component. ${G.nodes.length} vertices → we need ${G.nodes.length - 1} edges. This graph has ${tau} spanning trees in total (matrix-tree theorem).` },
          ...R.steps.map((st, i) => ({ s: 2, ph: 1, k: i + 1, t: `${st.e.u}–${st.e.v} (${st.e.w}): ${st.ok ? 'accept' : 'reject'}`, x: st.ok ? `${st.e.u} and ${st.e.v} were in different components, so the edge cannot close a cycle. Components now: ${st.sets.map(s => '{' + s.join(', ') + '}').join(' ')}.` : `Rejected: ${st.why}. It is the heaviest edge on that cycle (cycle property).` })),
          { s: 5, ph: 2, k: R.steps.length, t: `MST weight ${R.total}`, x: `${R.tree.length} edges accepted: ${R.tree.map(e => `${e.u}${e.v}`).join(', ')}. ${R.spanning ? '' : 'The graph is disconnected — this is a minimum spanning forest.'}`, end: true }];
      }
      if (!start || !G.nodes.includes(start)) start = G.nodes[0];
      R = M.prim(G, start);
      return [{ s: 3, ph: 0, k: 0, t: `Start the tree at ${start}`, x: 'Click any vertex to start there. At each step, list the edges with exactly one end in the tree (the cut) and add the cheapest.' },
        ...R.steps.map((st, i) => ({ s: 3, ph: 1, k: i + 1, t: `Add ${st.e.u}–${st.e.v} (${st.e.w}) → ${st.nv}`, x: `Cut edges: ${st.cut.map(e => `${e.u}${e.v} ${e.w}`).join(', ')}. The cheapest crossing edge is always safe (cut property).` })),
        { s: 5, ph: 2, k: R.steps.length, t: `MST weight ${R.total}`, x: `Edges in order added: ${R.tree.map(e => `${e.u}${e.v}`).join(', ')}. Kruskal gives the same total ${M.kruskal(G).total}.`, end: true }];
    }
    function render(i, f) {
      const inTree = new Set(), rej = new Set(); let cur = null, comp = {}, cut = new Set(), inSet = new Set();
      if (mode === 'kruskal') {
        R.steps.slice(0, f.k).forEach(st => (st.ok ? inTree : rej).add(st.e.id));
        cur = f.k > 0 && f.ph === 1 ? R.steps[f.k - 1] : null;
        const last = R.steps.slice(0, f.k).filter(s => s.ok).pop();
        if (last) last.sets.forEach((s, j) => s.forEach(n => { comp[n] = s.length > 1 ? j : null; }));
      } else {
        R.steps.slice(0, f.k).forEach(st => inTree.add(st.e.id));
        const st = R.steps[f.k]; if (st && f.ph !== 2) st.cut.forEach(e => cut.add(e.id));
        inSet = new Set([start, ...R.steps.slice(0, f.k).map(s => s.nv)]);
        cur = f.k > 0 && f.ph === 1 ? R.steps[f.k - 1] : null;
      }
      left.innerHTML = GK.svg(G, {
        id: 'mst', label: 'Weighted graph',
        node: n => (mode === 'kruskal' ? (comp[n] != null ? { fill: VCS.rgba(PAL[comp[n] % PAL.length], 0.3), stroke: PAL[comp[n] % PAL.length] } : {}) : inSet.has(n) ? { fill: 'rgba(22,163,74,.25)', stroke: '#16a34a', ring: n === start ? '#16a34a' : null } : {}),
        edge: e => (cur && cur.e.id === e.id ? { color: cur.ok === false ? '#dc2626' : '#7c3aed', width: 5, dash: cur.ok === false ? '6 4' : null } : inTree.has(e.id) ? { color: '#16a34a', width: 4.5 } : rej.has(e.id) ? { color: '#dc2626', width: 1.6, dash: '4 4' } : cut.has(e.id) ? { color: '#f59e0b', width: 3 } : {})
      });
      if (mode === 'prim') left.querySelectorAll('.g-node').forEach(c => c.addEventListener('click', () => { start = c.dataset.n; kit.setFrames(build(), false); }));
      if (mode === 'kruskal') {
        const decided = new Map(R.steps.slice(0, f.k).map(s => [s.e.id, s.ok]));
        right.innerHTML = `<table class="data"><thead><tr><th>edge</th><th>w</th><th>decision</th></tr></thead><tbody>${R.sorted.map(e => `<tr><td>${e.u}–${e.v}</td><td>${e.w}</td><td class="${decided.has(e.id) ? (decided.get(e.id) ? 'ok' : 'bad') : ''}">${decided.has(e.id) ? (decided.get(e.id) ? 'accept' : 'reject') : ''}</td></tr>`).join('')}</tbody></table>`;
      } else {
        const st = R.steps[Math.min(f.k, R.steps.length - 1)];
        right.innerHTML = f.ph !== 2 && st ? `<table class="data"><thead><tr><th>cut edge</th><th>w</th></tr></thead><tbody>${(R.steps[f.k] || st).cut.map((e, j) => `<tr><td>${e.u}–${e.v}</td><td class="${j === 0 ? 'hl' : ''}">${e.w}</td></tr>`).join('')}</tbody></table>` : `<table class="data"><thead><tr><th>#</th><th>edge</th><th>w</th></tr></thead><tbody>${R.tree.map((e, j) => `<tr><td>${j + 1}</td><td>${e.u}–${e.v}</td><td>${e.w}</td></tr>`).join('')}</tbody></table>`;
      }
      const w = [...inTree].reduce((s, id) => s + G.edges[id].w, 0);
      calc.textContent = `tree edges ${inTree.size} / ${G.nodes.length - 1}   weight so far ${w}`;
      head.innerHTML = `<span class="ht-pill">${mode === 'kruskal' ? 'Kruskal' : 'Prim'}</span><span class="ht-pill">${G.nodes.length} vertices, ${G.edges.length} edges</span><span class="ht-pill">τ(G) = ${tau} spanning trees</span>${f.ph === 2 ? `<span class="ht-pill g">MST ${R.total}</span>` : ''}`;
    }
    kit.caption('Algorithm');
    const mb = {};
    const setMode = m => { mode = m; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === m)); kit.setFrames(build(), false); };
    mb.kruskal = kit.button('Kruskal', () => setMode('kruskal'));
    mb.prim = kit.button('Prim', () => setMode('prim'));
    mb.kruskal.classList.add('on');
    kit.caption('Graph');
    const pb = {};
    Object.entries(M.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { pid = id; start = null; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), false); }); });
    pb.campus.classList.add('on');
    return { frames: build(), render };
  });
})();
