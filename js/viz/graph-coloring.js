/* VisualCS simulation — greedy, Welsh–Powell and DSatur colouring step by step; exact chromatic number; chromatic polynomial */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('graph-coloring', function (kit) {
    const GK = VCS.G, Cg = VCS.colour;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const split = kit.h('div', { class: 'pl-split' }); kit.stage.appendChild(split);
    const left = kit.h('div', { class: 'gt-g' }), right = kit.h('div', { class: 'gt-side' });
    split.appendChild(left); split.appendChild(right);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctl = kit.h('div', { class: 'lp-row' }); kit.below.appendChild(ctl);
    const PAL = ['#2563eb', '#dc2626', '#16a34a', '#f59e0b', '#7c3aed', '#0891b2', '#db2777', '#65a30d'];
    let mode = 'wp', pid = 'exams', G, N, R, custom = [], X, P;

    function build() {
      const pre = Cg.presets[pid];
      G = GK.layout(GK.parse(pre.text), 600, 400); N = Cg.nbrs(G);
      if (mode === 'exact') {
        X = Cg.chromatic(G);
        return [...X.tries.map((t, i) => ({ s: 5, ph: 0, i, t: `Try k = ${t.k}: ${t.ok ? 'success' : 'impossible'}`, x: t.ok ? `Backtracking (highest degree first) found a proper ${t.k}-colouring after ${t.nodes} trial assignments. Since every smaller k failed, χ = ${t.k}.` : `All ${t.nodes} trial assignments hit a clash — no proper ${t.k}-colouring exists.`, end: t.ok }))];
      }
      if (mode === 'poly') {
        P = Cg.polyOf(G);
        const e = G.edges[0], del = { ...G, edges: G.edges.slice(1) }, con = { nodes: G.nodes.filter(v => v !== e.v), edges: G.edges.slice(1).map(f => ({ ...f, u: f.u === e.v ? e.u : f.u, v: f.v === e.v ? e.u : f.v })).filter(f => f.u !== f.v) };
        const Pd = Cg.polyOf(del), Pc = Cg.polyOf(con);
        const chi = [...Array(G.nodes.length + 1).keys()].find(k => Cg.pval(P, k) > 0);
        return [
          { s: 5, ph: 0, e, t: `Delete or contract edge ${e.u}–${e.v}`, x: `Colourings of G − e split into those where ${e.u}, ${e.v} differ (exactly the colourings of G) and those where they are equal (colourings of G / e, with ${e.v} merged into ${e.u}). So P(G) = P(G − e) − P(G / e):<br>P(G − e) = ${Cg.pstr(Pd)}<br>P(G / e) = ${Cg.pstr(Pc)}` },
          { s: 5, ph: 1, t: `P(G, k) = ${Cg.pstr(P)}`, x: `Applying the rule recursively until no edges remain (an edgeless graph on n vertices has kⁿ colourings). Checks: leading term k<sup>${G.nodes.length}</sup>, coefficient of k<sup>${G.nodes.length - 1}</sup> is −${new Set(G.edges.map(f => [f.u, f.v].sort().join())).size} (minus the number of edges), and P(G, ${chi - 1}) = 0 < P(G, ${chi}) = ${Cg.pval(P, chi)}, so χ = ${chi}.`, end: true }
        ];
      }
      if (mode === 'wp') {
        R = Cg.welshPowell(G);
        return [{ s: 1, ph: 0, k: 0, t: 'Order by decreasing degree', x: `Welsh–Powell order: ${R.order.map(v => `${v}(${N[v].size})`).join(', ')}.` }, ...R.steps.map((st, i) => ({ s: st.c == null ? 2 : 2, ph: 1, k: i + 1, t: st.c == null ? `Colour ${st.pass + 1}: skip ${st.v} (adjacent to ${st.skip})` : `Colour ${st.c + 1}: give it to ${st.v}`, x: st.c == null ? `${st.v} is adjacent to ${st.skip}, which already has colour ${st.pass + 1}.` : `${st.v} is not adjacent to any vertex with colour ${st.c + 1}.` })), { s: 3, ph: 2, k: R.steps.length, t: `${R.k} colours used`, x: bound(R.k), end: true }];
      }
      const order = mode === 'greedy' ? (custom.length === G.nodes.length ? custom : pre.order || G.nodes) : null;
      R = mode === 'greedy' ? Cg.greedy(G, order) : Cg.dsatur(G);
      return [{ s: 1, ph: 0, k: 0, t: mode === 'greedy' ? `Greedy order: ${order.join(', ')}` : 'DSatur: most-constrained vertex first', x: mode === 'greedy' ? 'Each vertex gets the smallest colour not used by an already-coloured neighbour. Click vertices one by one to define your own order.' : 'Saturation = number of different colours already on a vertex’s neighbours. Pick the highest (ties: higher degree), give it the smallest allowed colour.' }, ...R.steps.map((st, i) => ({ s: 2, ph: 1, k: i + 1, t: `${st.v} → colour ${st.c + 1}`, x: mode === 'greedy' ? `Neighbours already use ${st.blocked.length ? st.blocked.map(c => c + 1).join(', ') : 'nothing'}; smallest free colour is ${st.c + 1}.` : `${st.v} has saturation ${st.sat} and degree ${st.deg}; smallest colour not on its neighbours is ${st.c + 1}.` })), { s: 3, ph: 2, k: R.steps.length, t: `${R.k} colours used`, x: bound(R.k), end: true }];
    }
    function bound(k) { const chi = Cg.chromatic(G).k; return k === chi ? `This equals χ(G) = ${chi} (exact search), so the colouring is optimal.` : `But χ(G) = ${chi} — the order cost ${k - chi} extra colour${k - chi > 1 ? 's' : ''}.`; }
    function render(i, f) {
      let col = {}, cur = null, side = '', txt = '';
      if (mode === 'exact') { const t = X.tries[f.i]; if (t.ok) col = X.col; side = `<table class="data"><thead><tr><th>k</th><th>result</th><th>trials</th></tr></thead><tbody>${X.tries.slice(0, f.i + 1).map(r => `<tr><td>${r.k}</td><td class="${r.ok ? 'ok' : 'bad'}">${r.ok ? 'colourable' : 'no'}</td><td>${r.nodes}</td></tr>`).join('')}</tbody></table>`; txt = t.ok ? `χ(G) = ${t.k}` : `no ${t.k}-colouring`; }
      else if (mode === 'poly') {
        side = `<table class="data"><thead><tr><th>k</th><th>P(G, k)</th></tr></thead><tbody>${[1, 2, 3, 4, 5, 6].map(k => `<tr><td>${k}</td><td class="${Cg.pval(P, k) > 0 ? 'ok' : 'bad'}">${Cg.pval(P, k)}</td></tr>`).join('')}</tbody></table>`;
        txt = `P(G, k) = ${Cg.pstr(P)}`;
      } else {
        const st = R.steps.slice(0, f.k).filter(s => s.c != null); st.forEach(s => { col[s.v] = s.c; });
        cur = f.k > 0 && f.ph === 1 ? R.steps[f.k - 1].v : null;
        const order = mode === 'wp' ? R.order : R.steps.map(s => s.v);
        side = `<table class="data"><thead><tr><th>#</th><th>vertex</th><th>deg</th><th>colour</th></tr></thead><tbody>${order.map((v, j) => `<tr><td>${j + 1}</td><th>${v}</th><td>${N[v].size}</td><td style="${col[v] != null ? `background:${VCS.rgba(PAL[col[v] % PAL.length], 0.25)};font-weight:800` : ''}">${col[v] != null ? col[v] + 1 : ''}</td></tr>`).join('')}</tbody></table>`;
        txt = mode === 'greedy' && custom.length && custom.length < G.nodes.length ? `your order so far: ${custom.join(', ')} (${G.nodes.length - custom.length} to go)` : `colours used so far: ${new Set(Object.values(col)).size}`;
      }
      const e0 = f.e;
      left.innerHTML = GK.svg(G, {
        id: 'col', label: 'Colouring',
        node: n => (col[n] != null ? { fill: PAL[col[n] % PAL.length], stroke: PAL[col[n] % PAL.length], text: '#fff', ring: n === cur ? '#111827' : null, sub: `c${col[n] + 1}` } : { ring: n === cur ? '#111827' : null, sub: mode === 'greedy' && custom.includes(n) ? `#${custom.indexOf(n) + 1}` : null }),
        edge: e => (e0 && e.id === e0.id ? { color: '#7c3aed', width: 4.5 } : cur && (e.u === cur || e.v === cur) ? { color: '#f59e0b', width: 3 } : {})
      });
      if (mode === 'greedy') left.querySelectorAll('.g-node').forEach(c => c.addEventListener('click', () => { const n = c.dataset.n; if (custom.length === G.nodes.length) custom = []; if (!custom.includes(n)) custom.push(n); if (custom.length === G.nodes.length) kit.setFrames(build(), false); else kit.rerender(); }));
      right.innerHTML = side; calc.textContent = txt;
      const used = new Set(Object.values(col)).size;
      head.innerHTML = `<span class="ht-pill">${G.nodes.length} vertices, ${G.edges.length} edges</span><span class="ht-pill">Δ = ${Math.max(...G.nodes.map(v => N[v].size))}</span>${mode !== 'poly' ? `<span class="ht-pill b">colours ${used}</span>` : ''}`;
    }
    kit.caption('Method');
    const mb = {};
    const setMode = m => { mode = m; custom = []; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === m)); kit.setFrames(build(), false); };
    [['greedy', 'Greedy'], ['wp', 'Welsh–Powell'], ['ds', 'DSatur'], ['exact', 'Exact χ'], ['poly', 'Chromatic polynomial']].forEach(([k, l]) => { mb[k] = kit.button(l, () => setMode(k)); });
    mb.wp.classList.add('on');
    kit.caption('Graph');
    const pb = {};
    Object.entries(Cg.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { pid = id; custom = []; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), false); }); });
    pb.exams.classList.add('on');
    const rb = kit.h('button', { class: 'btn btn-sm', type: 'button' }, 'Reset greedy order'); rb.addEventListener('click', () => { custom = []; if (mode === 'greedy') kit.setFrames(build(), false); }); ctl.appendChild(rb);
    ctl.appendChild(kit.h('span', { class: 'pl-note' }, 'In Greedy mode, click vertices to choose the order; the colouring reruns when every vertex is picked.'));
    return { frames: build(), render };
  });
})();
