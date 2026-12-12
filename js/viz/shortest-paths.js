/* VisualCS simulation — Dijkstra label table and Bellman–Ford rounds, with shortest-path tree and negative-cycle detection */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('shortest-paths', function (kit) {
    const GK = VCS.G, S = VCS.sp;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const split = kit.h('div', { class: 'pl-split' }); kit.stage.appendChild(split);
    const left = kit.h('div', { class: 'gt-g' }), right = kit.h('div', { class: 'gt-side' });
    split.appendChild(left); split.appendChild(right);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    let mode = 'dij', pid = 'city', G, src, R, other;
    const f = x => (x === Infinity ? '∞' : x);

    function build() {
      G = GK.layout(GK.parse(S.presets[pid].text), 600, 400);
      if (!src || !G.nodes.includes(src)) src = S.presets[pid].src;
      const neg = G.edges.some(e => e.w < 0);
      if (mode === 'dij') {
        R = S.dijkstra(G, src); other = S.bellmanFord(G, src);
        const wrong = !other.negCycle && G.nodes.some(n => other.dist[n] !== R.dist[n]);
        return [{ s: 0, ph: 0, k: 0, t: `Start: d(${src}) = 0, all others ∞`, x: `Dijkstra will settle vertices in order of distance.${neg ? ' <b>Warning:</b> this graph has a negative edge, which breaks Dijkstra’s guarantee.' : ''}` },
          ...R.steps.map((st, i) => ({ s: i ? 2 : 1, ph: 1, k: i + 1, t: `Settle ${st.u} with d = ${st.du}`, x: `${st.u} has the smallest tentative label among unsettled vertices, so it becomes permanent. Relax its edges: ${st.relax.map(r => `${st.u}→${r.v}: ${st.du} + ${r.w} = ${r.nd} ${r.better ? `< ${f(r.old)} ✔` : `≥ ${f(r.old)}`}`).join('; ') || 'none to unsettled vertices'}.` })),
          { s: 5, ph: 2, k: R.steps.length, t: wrong ? 'Finished — but some answers are wrong' : 'Shortest-path tree', x: wrong ? `Bellman–Ford finds smaller distances for ${G.nodes.filter(n => other.dist[n] !== R.dist[n]).map(n => `${n} (${other.dist[n]}, not ${R.dist[n]})`).join(', ')}: a vertex was settled before a negative edge could lower its label.` : `The purple edges are prev links: each vertex’s route back to ${src}. ${other.negCycle ? 'Note: this graph has a negative cycle, so “shortest” is undefined — use Bellman–Ford.' : ''}`, end: true }];
      }
      R = S.bellmanFord(G, src);
      const A = S.arcs(G);
      return [{ s: 0, ph: 0, k: 0, t: `Start: d(${src}) = 0, all others ∞`, x: `Each round relaxes all ${A.length} ${G.directed ? 'directed edges' : 'edge directions'} in a fixed order. At most V − 1 = ${G.nodes.length - 1} rounds are needed; round V is a check.` },
        ...R.rounds.map((r, i) => ({ s: r.check ? 4 : 3, ph: 1, k: i + 1, t: `Round ${r.r}: ${r.changes.length ? `${r.changes.length} improvement${r.changes.length > 1 ? 's' : ''}` : 'no change'}${r.check && r.changes.length ? ' — negative cycle!' : ''}`, x: r.changes.length ? `${r.changes.map(c => `${c.u}→${c.v}: ${f(c.old)} → ${c.nd}`).join('; ')}.${r.check ? ' A shortest path never needs V edges, so improving in round V proves a negative cycle.' : ''}` : 'Nothing improved, so every label is final — stop early.' })),
        { s: 5, ph: 2, k: R.rounds.length, t: R.negCycle ? `Negative cycle: ${R.negCycle.join(' → ')}` : 'Shortest-path tree', x: R.negCycle ? `Going round ${R.negCycle.join('→')} changes the cost by ${R.negCycle.slice(1).reduce((s, v, i) => s + Math.min(...G.edges.filter(e => e.u === R.negCycle[i] && e.v === v).map(e => e.w)), 0)} each time, so distances to vertices reachable from it are −∞.` : `Distances: ${G.nodes.map(n => `${n} ${f(R.dist[n])}`).join(', ')}.`, end: true }];
    }
    function render(i, f0) {
      let dist, prev, perm = new Set(), cur = null, hot = new Set();
      if (mode === 'dij') {
        const st = f0.k > 0 ? R.steps[f0.k - 1] : null;
        dist = st ? st.dist : Object.fromEntries(G.nodes.map(n => [n, n === src ? 0 : Infinity])); prev = st ? st.prev : {};
        perm = new Set(st ? st.perm : []); cur = st && f0.ph === 1 ? st.u : null;
        if (st && f0.ph === 1) st.relax.filter(r => r.better).forEach(r => hot.add(r.id));
      } else {
        const r = f0.k > 0 ? R.rounds[f0.k - 1] : null;
        dist = r ? r.dist : Object.fromEntries(G.nodes.map(n => [n, n === src ? 0 : Infinity])); prev = r ? r.prev : {};
        if (r && f0.ph === 1) r.changes.forEach(c => hot.add(c.id));
      }
      const tree = new Set(f0.ph === 2 ? Object.values(prev).filter(Boolean).map(p => p.id) : []);
      const cyc = new Set(); if (f0.ph === 2 && R.negCycle) for (let j = 0; j + 1 < R.negCycle.length; j++) G.edges.filter(e => e.u === R.negCycle[j] && e.v === R.negCycle[j + 1]).forEach(e => cyc.add(e.id));
      left.innerHTML = GK.svg(G, {
        id: 'sp', label: 'Weighted graph',
        node: n => ({ sub: `d = ${f(dist[n])}`, subColor: n === src ? '#16a34a' : 'var(--text)', fill: perm.has(n) ? 'rgba(37,99,235,.22)' : n === src ? 'rgba(22,163,74,.2)' : 'var(--surface)', ring: n === cur ? '#7c3aed' : null }),
        edge: e => (cyc.has(e.id) ? { color: '#dc2626', width: 4.5 } : hot.has(e.id) ? { color: '#f59e0b', width: 4 } : tree.has(e.id) ? { color: '#7c3aed', width: 4.5 } : e.w < 0 ? { color: '#dc2626', width: 2.2, dash: '5 4' } : {})
      });
      left.querySelectorAll('.g-node').forEach(c => c.addEventListener('click', () => { src = c.dataset.n; kit.setFrames(build(), false); }));
      if (mode === 'dij') {
        const hist = R.steps.slice(0, f0.k);
        right.innerHTML = `<table class="data"><thead><tr><th>v</th><th>init</th>${hist.map(st => `<th>${st.u}</th>`).join('')}<th>prev</th></tr></thead><tbody>${G.nodes.map(n => `<tr><th>${n}</th><td>${n === src ? 0 : '∞'}</td>${hist.map((st, j) => { const settledHere = st.u === n, settledBefore = hist.slice(0, j).some(h => h.u === n); return `<td class="${settledHere ? 'hl' : ''}">${settledBefore ? '' : f(st.dist[n])}</td>`; }).join('')}<td>${prev[n] ? prev[n].from : ''}</td></tr>`).join('')}</tbody></table>`;
        calc.textContent = `settled: ${[...perm].join(', ') || '—'}`;
      } else {
        const hist = R.rounds.slice(0, f0.k);
        right.innerHTML = `<table class="data"><thead><tr><th>v</th><th>init</th>${hist.map(r => `<th>r${r.r}</th>`).join('')}<th>prev</th></tr></thead><tbody>${G.nodes.map(n => `<tr><th>${n}</th><td>${n === src ? 0 : '∞'}</td>${hist.map(r => `<td class="${r.changes.some(c => c.v === n) ? (r.check ? 'bad' : 'hl') : ''}">${f(r.dist[n])}</td>`).join('')}<td>${prev[n] ? prev[n].from : ''}</td></tr>`).join('')}</tbody></table>`;
        calc.textContent = `edge order per round: ${S.arcs(G).map(a => `${a.u}→${a.v}(${a.w})`).join(' ')}`;
      }
      head.innerHTML = `<span class="ht-pill">${mode === 'dij' ? 'Dijkstra' : 'Bellman–Ford'}</span><span class="ht-pill">source ${src}</span>${G.edges.some(e => e.w < 0) ? '<span class="ht-pill r">negative edge</span>' : ''}${mode === 'bf' && f0.ph === 2 && R.negCycle ? '<span class="ht-pill r">negative cycle</span>' : ''}`;
    }
    kit.caption('Algorithm');
    const mb = {};
    const setMode = m => { mode = m; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === m)); kit.setFrames(build(), false); };
    mb.dij = kit.button('Dijkstra', () => setMode('dij'));
    mb.bf = kit.button('Bellman–Ford', () => setMode('bf'));
    mb.dij.classList.add('on');
    kit.caption('Graph');
    const pb = {};
    Object.entries(S.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { pid = id; src = null; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), false); }); });
    pb.city.classList.add('on');
    return { frames: build(), render };
  });
})();
