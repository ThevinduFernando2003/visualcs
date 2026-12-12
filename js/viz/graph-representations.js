/* VisualCS simulation — degrees, adjacency/incidence matrices, walk counting with A^k, connectivity, isomorphism test */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('graph-representations', function (kit) {
    const GK = VCS.G, GR = VCS.grep, esc = VCS.esc;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const split = kit.h('div', { class: 'pl-split' }); kit.stage.appendChild(split);
    const left = kit.h('div', { class: 'gt-g' }), right = kit.h('div', { class: 'gt-side' });
    split.appendChild(left); split.appendChild(right);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const sl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(sl);
    let pick = 'A', mode = 'rep', text = GR.presets.house.text, G, k = 3, selA = null, selB = null, pairId = 'chord', ISO = null, G1, G2, err = '';
    const PAL = ['#2563eb', '#dc2626', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#9333ea', '#0f766e'];
    const tbl = (M, rows, cols, cls) => `<table class="data"><thead><tr><th></th>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${M.map((r, i) => `<tr><th>${esc(rows[i])}</th>${r.map((x, j) => `<td class="${cls ? cls(i, j, x) : ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

    function build() {
      if (mode === 'iso') {
        const P = GR.isoPairs[pairId];
        G1 = GK.layout(GK.parse(P.a), 600, 400); G2 = GK.layout(GK.parse(P.b), 600, 400); ISO = GR.isomorphic(G1, G2);
        return [
          { s: 5, ph: 0, t: 'Compare invariants', x: 'Isomorphic graphs must agree on every invariant: number of vertices and edges, sorted degree sequence, number of components, loops and triangles. A single difference proves they are <b>not</b> isomorphic.' },
          { s: 5, ph: 1, t: ISO.iso ? 'Isomorphic — mapping found' : 'Not isomorphic', x: ISO.iso ? `Backtracking assigned vertices of equal degree, checking adjacency with all earlier choices (${ISO.tried} candidate assignments tried). Matching colours show the bijection: ${Object.entries(ISO.map).map(([a, b]) => `${a}→${b}`).join(', ')}.` : `${ISO.reason[0].toUpperCase() + ISO.reason.slice(1)}${ISO.tried ? ` (${ISO.tried} candidate assignments tried)` : ''}.`, end: true }
        ];
      }
      try { G = GK.layout(GK.parse(text), 600, 400); err = ''; } catch (e) { err = e.message; return [{ s: 0, ph: -1, t: 'Input error', x: esc(err), end: true }]; }
      if (selA == null || !G.nodes.includes(selA)) selA = G.nodes[0];
      if (selB == null || !G.nodes.includes(selB)) selB = G.nodes[Math.min(1, G.nodes.length - 1)];
      const d = GK.deg(G), sum = Object.values(d).reduce((a, b) => a + b, 0), R = GR.reach(G), comps = GK.components(G);
      const odd = G.nodes.filter(n => d[n] % 2);
      return [
        { s: 0, ph: 0, t: `${G.nodes.length} vertices, ${G.edges.length} edges${G.directed ? ' (directed)' : ''}`, x: G.directed ? `Each directed edge adds 1 to one out-degree and 1 to one in-degree, so both sums equal |E| = ${G.edges.length}.` : `Degrees (a loop counts 2): Σ deg = ${sum} = 2 × ${G.edges.length}. Odd-degree vertices: ${odd.length ? odd.join(', ') : 'none'} — always an even number of them.` },
        { s: 1, ph: 1, t: 'Adjacency matrix A', x: `a<sub>ij</sub> = number of edges from row vertex to column vertex. ${G.directed ? 'Directed, so A need not be symmetric.' : 'Undirected, so A is symmetric; a loop puts 1 on the diagonal.'}` },
        { s: 2, ph: 2, t: 'Incidence matrix', x: G.directed ? 'One column per edge: +1 at its tail, −1 at its head.' : 'One column per edge: 1 at each end (2 for a loop), so every column sums to 2 and row sums are the degrees.' },
        { s: 3, ph: 3, t: `A${sup(k)}: walks of length ${k}`, x: `(A${sup(k)}) entry for ${selA} → ${selB} counts walks of length ${k} (vertices and edges may repeat). Click two vertices to change the pair; use the slider to change k.` },
        { s: 4, ph: 4, t: R.connected ? 'Connected' : `Disconnected — ${comps.count} components`, x: `S = A + A² + … + A${sup(G.nodes.length - 1)}. Any path uses at most n − 1 = ${G.nodes.length - 1} edges, so a zero off the diagonal means no walk of any length. ${R.connected ? 'No zeros: connected.' : `${R.zeros.length / (G.directed ? 1 : 2)} zero pair${R.zeros.length > 2 ? 's' : ''} (red) → disconnected; colours show the components.`}`, end: true }
      ];
    }
    const sup = n => String(n).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('');
    function render(i, f) {
      if (mode === 'iso') return renderIso(f);
      if (f.ph < 0) { left.innerHTML = ''; right.innerHTML = ''; calc.textContent = '⚠ ' + err; head.innerHTML = ''; return; }
      const d = GK.deg(G), A = GR.adjMatrix(G), comps = GK.components(G), idx = n => G.nodes.indexOf(n);
      left.innerHTML = GK.svg(G, {
        id: 'grp', label: 'Graph',
        node: n => ({ sub: f.ph === 0 ? `deg ${d[n]}` : null, fill: f.ph === 4 ? VCS.rgba(PAL[comps.comp[n] % PAL.length], 0.25) : n === selA ? 'rgba(124,58,237,.2)' : n === selB ? 'rgba(22,163,74,.2)' : 'var(--surface)', ring: f.ph === 3 ? (n === selA ? '#7c3aed' : n === selB ? '#16a34a' : null) : null, subColor: d[n] % 2 ? '#dc2626' : 'var(--muted)' }),
        edge: e => ({ label: f.ph === 2 ? `e${e.id + 1}` : '' })
      });
      left.querySelectorAll('.g-node').forEach(c => c.addEventListener('click', () => { const n = c.dataset.n; if (pick === 'A') { selA = n; pick = 'B'; } else { selB = n; pick = 'A'; } kit.setFrames(build(), true); kit.goTo(3); }));
      let side = '', txt = '';
      if (f.ph === 0) { side = `<table class="data"><thead><tr><th>v</th>${G.directed ? '<th>out</th><th>in</th>' : '<th>deg</th>'}</tr></thead><tbody>${G.nodes.map(n => `<tr><th>${n}</th>${G.directed ? `<td>${G.edges.filter(e => e.u === n).length}</td><td>${G.edges.filter(e => e.v === n).length}</td>` : `<td class="${d[n] % 2 ? 'bad' : ''}">${d[n]}</td>`}</tr>`).join('')}</tbody></table>`; txt = G.directed ? `Σ out = Σ in = ${G.edges.length}` : `Σ deg = ${G.nodes.map(n => d[n]).join(' + ')} = ${2 * G.edges.length} = 2|E|`; }
      if (f.ph === 1) { side = tbl(A, G.nodes, G.nodes); txt = `row sums: ${A.map((r, i) => `${G.nodes[i]} ${r.reduce((a, b) => a + b, 0)}`).join(', ')}`; }
      if (f.ph === 2) { side = tbl(GR.incidence(G), G.nodes, G.edges.map(e => `e${e.id + 1}`)); txt = G.edges.map(e => `e${e.id + 1} = ${e.u}${G.directed ? '→' : '–'}${e.v}`).join('   '); }
      if (f.ph === 3) {
        const P = GR.pow(A, k), a = idx(selA), b = idx(selB), W = GR.walks(G, selA, selB, k, 12);
        side = tbl(P, G.nodes, G.nodes, (r, c) => (r === a && c === b ? 'hl' : ''));
        txt = `walks of length ${k} from ${selA} to ${selB}: ${P[a][b]}\n${W.map(w => '  ' + w.join(' → ')).join('\n')}${P[a][b] > W.length ? `\n  … ${P[a][b] - W.length} more` : ''}`;
      }
      if (f.ph === 4) { const R = GR.reach(G), z = new Set(R.zeros.map(([r, c]) => r + ',' + c)); side = tbl(R.S, G.nodes, G.nodes, (r, c) => (z.has(r + ',' + c) ? 'bad' : r !== c ? 'ok' : '')); txt = `components: ${[...Array(comps.count).keys()].map(c => '{' + G.nodes.filter(n => comps.comp[n] === c).join(', ') + '}').join('  ')}`; }
      right.innerHTML = side; calc.textContent = txt;
      head.innerHTML = `<span class="ht-pill">|V| = ${G.nodes.length}</span><span class="ht-pill">|E| = ${G.edges.length}</span><span class="ht-pill">${G.directed ? 'directed' : 'undirected'}</span><span class="ht-pill ${comps.count === 1 ? 'g' : 'r'}">${comps.count === 1 ? 'connected' : comps.count + ' components'}</span>`;
    }
    function renderIso(f) {
      const col = {};
      if (f.ph === 1 && ISO.iso) Object.entries(ISO.map).forEach(([a, b], i) => { col['1' + a] = col['2' + b] = PAL[i % PAL.length]; });
      const draw = (Gx, tag) => GK.svg(Gx, { id: 'iso' + tag, label: 'Graph ' + tag, node: n => (col[tag + n] ? { fill: col[tag + n], text: '#fff', stroke: col[tag + n] } : {}) });
      left.innerHTML = draw(G1, '1'); right.innerHTML = `<div class="gt-g">${draw(G2, '2')}</div>`;
      const rows = [['vertices', 'n'], ['edges', 'm'], ['degree sequence', 'seq'], ['components', 'comps'], ['loops', 'loops'], ['triangles', 'triangles']];
      calc.innerHTML = `<table class="data"><thead><tr><th>invariant</th><th>left</th><th>right</th></tr></thead><tbody>${rows.map(([l, kk]) => { const same = ISO.i1[kk] === ISO.i2[kk]; return `<tr><td>${l}</td><td class="${same ? 'ok' : 'bad'}">${ISO.i1[kk]}</td><td class="${same ? 'ok' : 'bad'}">${ISO.i2[kk]}</td></tr>`; }).join('')}</tbody></table>`;
      head.innerHTML = `<span class="ht-pill">${GR.isoPairs[pairId].name}</span>${f.ph === 1 ? `<span class="ht-pill ${ISO.iso ? 'g' : 'r'}">${ISO.iso ? 'isomorphic' : 'not isomorphic'}</span>` : ''}`;
    }
    function drawEd() {
      ed.innerHTML = ''; sl.innerHTML = '';
      const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
      if (mode === 'iso') {
        row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Pair'));
        Object.entries(GR.isoPairs).forEach(([id, p]) => { const b = kit.h('button', { class: 'btn btn-sm' + (id === pairId ? ' on' : ''), type: 'button' }, p.name); b.addEventListener('click', () => { pairId = id; drawEd(); kit.setFrames(build(), false); }); row.appendChild(b); });
        return;
      }
      row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Graph'));
      Object.entries(GR.presets).forEach(([id, p]) => { const b = kit.h('button', { class: 'btn btn-sm' + (p.text === text ? ' on' : ''), type: 'button' }, p.name); b.addEventListener('click', () => { text = p.text; selA = selB = null; drawEd(); kit.setFrames(build(), false); }); row.appendChild(b); });
      const ta = kit.h('textarea', { class: 'gt-ta', spellcheck: 'false', 'aria-label': 'Edge list' }); ta.value = text; ed.appendChild(ta);
      const r2 = kit.h('div', { class: 'lp-row' }); ed.appendChild(r2);
      const go = kit.h('button', { class: 'btn btn-sm btn-primary', type: 'button' }, 'Apply'); r2.appendChild(go);
      const msg = kit.h('span', { class: 'asm-err', role: 'status' }); r2.appendChild(msg);
      go.addEventListener('click', () => { text = ta.value; selA = selB = null; const fr = build(); msg.textContent = err ? '⚠ ' + err : '✔ updated'; kit.setFrames(fr, false); });
      kit.slider(sl, 'walk length k', 1, 6, 1, k, v => { k = v; kit.setFrames(build(), true); kit.goTo(3); });
    }
    kit.caption('Mode');
    const mb = {};
    const setMode = m => { mode = m; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === m)); drawEd(); kit.setFrames(build(), false); };
    mb.rep = kit.button('Representations', () => setMode('rep'));
    mb.iso = kit.button('Isomorphism', () => setMode('iso'));
    mb.rep.classList.add('on');
    drawEd();
    return { frames: build(), render };
  });
})();
