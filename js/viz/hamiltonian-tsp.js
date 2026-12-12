/* VisualCS simulation — TSP by brute force, nearest neighbour and Held–Karp; Hamiltonian-cycle test with Dirac/Ore */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('hamiltonian-tsp', function (kit) {
    const GK = VCS.G, T = VCS.tsp;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const split = kit.h('div', { class: 'pl-split' }); kit.stage.appendChild(split);
    const left = kit.h('div', { class: 'gt-g' }), right = kit.h('div', { class: 'gt-side' });
    split.appendChild(left); split.appendChild(right);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    let mode = 'nn', pid = 'five', hid = 'dirac', G, D, B, H, NN, HAM, start = 0;
    const nm = t => t.map(i => G.nodes[i]).join(' → ');
    const sub = S => '{' + G.nodes.filter((_, i) => S & (1 << i)).join(',') + '}';
    const edgeKey = (a, b) => [a, b].sort().join('|');

    function build() {
      if (mode === 'ham') {
        G = GK.layout(GK.parse(T.hamPresets[hid].text), 600, 400); HAM = T.hamilton(G);
        const n = G.nodes.length;
        return [
          { s: 1, ph: 0, t: HAM.dirac ? 'Dirac: every degree ≥ n/2 ✔' : 'Dirac: fails', x: `n = ${n}, so Dirac needs every degree ≥ ${n / 2}. Degrees: ${G.nodes.map((v, i) => `${v}:${HAM.deg[i]}`).join(', ')}. ${HAM.dirac ? 'Condition holds → a Hamiltonian cycle is guaranteed.' : 'Condition fails — this proves nothing either way.'}` },
          { s: 1, ph: 1, t: HAM.ore ? 'Ore: every non-adjacent pair sums ≥ n ✔' : `Ore: ${HAM.oreFail.length} pair${HAM.oreFail.length > 1 ? 's' : ''} below n`, x: HAM.ore ? 'Guaranteed Hamiltonian.' : `Pairs with deg u + deg v < ${n}: ${HAM.oreFail.map(([a, b, s]) => `${a}${b} (${s})`).join(', ')}. Ore’s theorem does not apply; search instead.` },
          { s: 5, ph: 2, t: HAM.cycle ? `Hamiltonian cycle: ${HAM.cycle.join(' → ')}` : 'No Hamiltonian cycle exists', x: `Backtracking from ${G.nodes[0]} extended partial paths ${HAM.tried} times. ${HAM.cycle ? 'The cycle is highlighted.' : 'Every extension failed, so the graph is not Hamiltonian — e.g. a vertex whose removal leaves pieces that a single cycle cannot join.'}`, end: true }
        ];
      }
      G = GK.layout(GK.parse(T.presets[pid].text), 600, 400); D = T.matrix(G);
      if (mode === 'brute') {
        B = T.brute(D); const order = B.tours.slice().sort((a, b) => a.t.join() < b.t.join() ? -1 : 1);
        let best = Infinity;
        return [{ s: 2, ph: 0, k: -1, t: `${B.tours.length} distinct tours = (${G.nodes.length} − 1)!/2`, x: 'Fix the start and list every ordering of the other vertices, counting each tour and its reverse once.' }, ...order.map((o, i) => { const nb = o.len < best; best = Math.min(best, o.len); return { s: 2, ph: 1, k: i, tour: o, t: `Tour ${i + 1}: length ${o.len}${nb ? ' — new best' : ''}`, x: `${nm(o.t)}. Best so far: ${best}.`, end: i === order.length - 1 }; })];
      }
      if (mode === 'nn') {
        NN = T.nearest(D, start);
        return [{ s: 3, ph: 0, k: 0, t: `Nearest neighbour from ${G.nodes[start]}`, x: 'Click a vertex to change the start. At each step go to the closest unvisited vertex.' }, ...NN.steps.map((st, i) => ({ s: 3, ph: 1, k: i + 1, t: st.pick == null ? 'Stuck — no edge to an unvisited vertex' : `${G.nodes[st.cur]} → ${G.nodes[st.pick]} (${D[st.cur][st.pick]})`, x: `Unvisited options from ${G.nodes[st.cur]}: ${st.opts.map(([j, d]) => `${G.nodes[j]} ${isFinite(d) ? d : '∞'}`).join(', ')}.` })), { s: 5, ph: 2, k: NN.steps.length, t: `Tour length ${NN.len}`, x: `Return to ${G.nodes[start]}: ${nm(NN.t)}. Optimal is ${T.brute(D).best.len}${NN.len > T.brute(D).best.len ? ` — greedy is ${Math.round((NN.len / T.brute(D).best.len - 1) * 100)}% worse` : ' — greedy happened to be optimal'}.`, end: true }];
      }
      H = T.heldKarp(D);
      const sizes = [...new Set(H.rows.map(r => r.size))];
      return [...sizes.map(sz => ({ s: 4, ph: 0, sz, t: `Subsets of size ${sz}`, x: sz === 1 ? `C({j}, j) = d(${G.nodes[0]}, j): go straight from the start.` : `C(S, j) = min over k in S∖{j} of C(S∖{j}, k) + d(k, j). ${H.rows.filter(r => r.size === sz).length} entries, each from the previous size.` })), { s: 5, ph: 1, t: `Optimal tour: ${H.len}`, x: `Close with the return edge: min over j of C(all, j) + d(j, ${G.nodes[0]}) = ${H.len}. Following the stored “via” vertices backwards gives ${nm(H.tour)}. Table size ${H.entries} vs ${T.fact(G.nodes.length - 1) / 2} tours for brute force.`, end: true }];
    }
    function tourEdges(t) { const s = new Set(); for (let i = 0; i + 1 < t.length; i++) s.add(edgeKey(G.nodes[t[i]], G.nodes[t[i + 1]])); return s; }
    function render(i, f) {
      let on = new Set(), cur = null, cand = new Set(), visited = new Set();
      if (mode === 'ham') {
        if (f.ph === 2 && HAM.cycle) for (let j = 0; j + 1 < HAM.cycle.length; j++) on.add(edgeKey(HAM.cycle[j], HAM.cycle[j + 1]));
        left.innerHTML = GK.svg(G, { id: 'ham', node: n => ({ sub: `deg ${HAM.deg[G.nodes.indexOf(n)]}`, subColor: HAM.deg[G.nodes.indexOf(n)] >= G.nodes.length / 2 ? '#16a34a' : '#dc2626' }), edge: e => (on.has(edgeKey(e.u, e.v)) ? { color: '#7c3aed', width: 4.5 } : {}) });
        right.innerHTML = f.ph === 1 && HAM.oreFail.length ? `<table class="data"><thead><tr><th>non-adjacent</th><th>deg sum</th><th>n</th></tr></thead><tbody>${HAM.oreFail.map(([a, b, s]) => `<tr><td>${a}, ${b}</td><td class="bad">${s}</td><td>${G.nodes.length}</td></tr>`).join('')}</tbody></table>` : `<table class="data"><thead><tr><th>v</th><th>deg</th><th>≥ n/2?</th></tr></thead><tbody>${G.nodes.map((v, j) => `<tr><th>${v}</th><td>${HAM.deg[j]}</td><td class="${HAM.deg[j] >= G.nodes.length / 2 ? 'ok' : 'bad'}">${HAM.deg[j] >= G.nodes.length / 2 ? 'yes' : 'no'}</td></tr>`).join('')}</tbody></table>`;
        calc.textContent = HAM.cycle && f.ph === 2 ? `cycle: ${HAM.cycle.join(' → ')}` : `Dirac ${HAM.dirac ? '✔' : '✘'}   Ore ${HAM.ore ? '✔' : '✘'}`;
        head.innerHTML = `<span class="ht-pill">n = ${G.nodes.length}</span><span class="ht-pill ${HAM.dirac ? 'g' : ''}">Dirac ${HAM.dirac ? 'holds' : 'fails'}</span><span class="ht-pill ${HAM.ore ? 'g' : ''}">Ore ${HAM.ore ? 'holds' : 'fails'}</span>${f.ph === 2 ? `<span class="ht-pill ${HAM.cycle ? 'g' : 'r'}">${HAM.cycle ? 'Hamiltonian' : 'not Hamiltonian'}</span>` : ''}`;
        return;
      }
      let side = '', txt = '', len = null;
      if (mode === 'brute') {
        const order = B.tours.slice().sort((a, b) => a.t.join() < b.t.join() ? -1 : 1);
        if (f.tour) { on = tourEdges(f.tour.t); len = f.tour.len; }
        const shown = order.slice(Math.max(0, f.k - 6), Math.max(0, f.k - 6) + 12);
        side = `<table class="data"><thead><tr><th>#</th><th>tour</th><th>length</th></tr></thead><tbody>${shown.map(o => { const j = order.indexOf(o); return `<tr><td>${j + 1}</td><td>${o.t.map(x => G.nodes[x]).join('')}</td><td class="${j === f.k ? 'hl' : o === B.best && j <= f.k ? 'ok' : ''}">${o.len}</td></tr>`; }).join('')}</tbody></table>`;
        txt = f.k >= 0 ? `best so far: ${Math.min(...order.slice(0, f.k + 1).map(o => o.len))}` : `${B.tours.length} tours to check`;
      } else if (mode === 'nn') {
        const t = NN.t.slice(0, f.k + 1); visited = new Set(t); cur = t[t.length - 1];
        on = tourEdges(f.ph === 2 ? NN.t : t);
        const st = NN.steps[f.k]; if (st && f.ph !== 2) st.opts.forEach(([j]) => cand.add(edgeKey(G.nodes[cur], G.nodes[j])));
        side = st && f.ph !== 2 ? `<table class="data"><thead><tr><th>from ${G.nodes[cur]} to</th><th>distance</th></tr></thead><tbody>${st.opts.map(([j, d], r) => `<tr><td>${G.nodes[j]}</td><td class="${r === 0 ? 'hl' : ''}">${isFinite(d) ? d : '∞'}</td></tr>`).join('')}</tbody></table>` : '';
        txt = `partial tour: ${nm(f.ph === 2 ? NN.t : t)}`; if (f.ph === 2) len = NN.len;
      } else {
        if (f.ph === 1) { on = tourEdges(H.tour); len = H.len; }
        const rows = f.ph === 0 ? H.rows.filter(r => r.size === f.sz) : H.rows.filter(r => r.size === G.nodes.length - 1);
        side = `<table class="data"><thead><tr><th>S</th><th>end j</th><th>C(S, j)</th><th>via</th></tr></thead><tbody>${rows.slice(0, 16).map(r => `<tr><td>${sub(r.S)}</td><td>${G.nodes[r.j]}</td><td class="${f.ph === 1 ? 'ok' : ''}">${r.val}</td><td>${G.nodes[r.from]}</td></tr>`).join('')}${rows.length > 16 ? `<tr><td colspan="4">… ${rows.length - 16} more</td></tr>` : ''}</tbody></table>`;
        txt = f.ph === 1 ? `tour: ${nm(H.tour)}  length ${H.len}` : `${H.rows.filter(r => r.size <= f.sz).length} of ${H.entries} table entries filled`;
      }
      left.innerHTML = GK.svg(G, {
        id: 'tsp', label: 'TSP graph',
        node: n => { const j = G.nodes.indexOf(n); return { ring: j === cur ? '#7c3aed' : null, fill: visited.has(j) ? 'rgba(124,58,237,.18)' : j === 0 && mode !== 'nn' ? 'rgba(22,163,74,.18)' : 'var(--surface)' }; },
        edge: e => { const k = edgeKey(e.u, e.v); return on.has(k) ? { color: '#7c3aed', width: 4.5 } : cand.has(k) ? { color: '#f59e0b', width: 2.5, dash: '6 4' } : { color: 'var(--border)', width: 1.6 }; }
      });
      if (mode === 'nn') left.querySelectorAll('.g-node').forEach(c => c.addEventListener('click', () => { start = G.nodes.indexOf(c.dataset.n); kit.setFrames(build(), false); }));
      right.innerHTML = side; calc.textContent = txt;
      head.innerHTML = `<span class="ht-pill">${G.nodes.length} vertices</span><span class="ht-pill">${{ brute: 'Brute force', nn: 'Nearest neighbour', hk: 'Held–Karp' }[mode]}</span>${len != null ? `<span class="ht-pill g">length ${len}</span>` : ''}`;
    }
    kit.caption('Method');
    const mb = {};
    const setMode = m => { mode = m; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === m)); Object.values(pb).forEach(b => { b.style.display = m === 'ham' ? 'none' : ''; }); Object.values(hb).forEach(b => { b.style.display = m === 'ham' ? '' : 'none'; }); kit.setFrames(build(), false); };
    [['brute', 'Brute force'], ['nn', 'Nearest neighbour'], ['hk', 'Held–Karp'], ['ham', 'Hamilton test']].forEach(([k, l]) => { mb[k] = kit.button(l, () => setMode(k)); });
    mb.nn.classList.add('on');
    kit.caption('Instance');
    const pb = {}, hb = {};
    Object.entries(T.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { pid = id; start = 0; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), false); }); });
    Object.entries(T.hamPresets).forEach(([id, p]) => { hb[id] = kit.button(p.name, () => { hid = id; Object.values(hb).forEach(b => b.classList.toggle('on', b === hb[id])); kit.setFrames(build(), false); }); hb[id].style.display = 'none'; });
    pb.five.classList.add('on'); hb.dirac.classList.add('on');
    return { frames: build(), render };
  });
})();
