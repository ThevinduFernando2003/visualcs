/* VisualCS simulation — Euler classification, Fleury's algorithm step by step, and the Chinese postman pairing */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('euler-paths', function (kit) {
    const GK = VCS.G, E = VCS.euler, esc = VCS.esc;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const split = kit.h('div', { class: 'pl-split' }); kit.stage.appendChild(split);
    const left = kit.h('div', { class: 'gt-g' }), right = kit.h('div', { class: 'gt-side' });
    split.appendChild(left); split.appendChild(right);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    let mode = 'euler', text = E.presets.envelope.text, G, C, F, P, start = null, err = '';

    function build() {
      try { G = GK.layout(GK.parse(text), 600, 400); err = ''; } catch (e) { err = e.message; return [{ s: 0, ph: -1, t: 'Input error', x: esc(err), end: true }]; }
      C = E.classify(G);
      if (mode === 'postman') {
        P = E.postman(G);
        if (P.error) return [{ s: 4, ph: 0, t: 'Cannot solve', x: P.error, end: true }];
        const fr = [{ s: 1, ph: 0, t: `Odd vertices: ${C.odd.join(', ') || 'none'}`, x: C.odd.length ? `These ${C.odd.length} vertices block an Euler circuit. Every street totals ${P.base}; we must add repeated walking between odd vertices in pairs.` : 'Every degree is even, so the postman never repeats a street: the route is an Euler circuit of length ' + P.base + '.' }];
        if (C.odd.length) {
          fr.push({ s: 4, ph: 1, t: `${P.options.length} possible pairings`, x: `Each pair is joined by its shortest path (Dijkstra). The pairing with the smallest total — ${P.best.cost} — is cheapest.` });
          fr.push({ s: 4, ph: 2, t: 'Duplicate the cheapest paths', x: `Repeat ${P.dup.length} edge${P.dup.length > 1 ? 's' : ''} (dashed). Now every vertex has even degree, so an Euler circuit exists.` });
        }
        fr.push({ s: 5, ph: 3, t: `Postman route: length ${P.total}`, x: `Fleury on the augmented graph: ${P.tour.route.join(' → ')}. Length = ${P.base} (every street once) + ${P.best.cost} (repeats).`, end: true });
        return fr;
      }
      if (start == null || !G.nodes.includes(start)) start = C.odd[0] || G.nodes[0];
      F = E.fleury(G, start);
      const verdict = !C.conn ? 'edges are not all connected — no Euler trail' : C.kind === 'circuit' ? 'all degrees even → Euler circuit' : C.kind === 'path' ? `exactly two odd vertices (${C.odd.join(', ')}) → Euler trail between them` : `${C.odd.length} odd vertices → no Euler trail or circuit`;
      const fr = [{ s: 1, ph: 0, k: 0, t: verdict[0].toUpperCase() + verdict.slice(1), x: `Degrees: ${G.nodes.map(n => `${n}:${C.d[n]}`).join(', ')}. ${C.kind === 'path' && !C.odd.includes(start) ? `<b>Warning:</b> ${start} is even, so Fleury cannot finish from here — start at ${C.odd.join(' or ')}.` : `Fleury starts at ${start}.`}` }];
      F.steps.forEach((st, i) => {
        const br = st.cands.filter(c => c.bridge).map(c => `${st.at}–${c.to}`);
        fr.push({ s: 3, ph: 1, k: i + 1, t: `Step ${i + 1}: ${st.at} → ${st.pick.to}`, x: `Unused edges at ${st.at}: ${st.cands.map(c => `${st.at}–${c.to}${c.bridge ? ' (bridge)' : ''}`).join(', ')}. ${st.cands.length === 1 ? 'Only one choice.' : br.length && !st.pick.bridge ? `Avoid the bridge${br.length > 1 ? 's' : ''} ${br.join(', ')} — crossing now would strand edges.` : st.pick.bridge ? 'Every option is a bridge, so cross it (forced).' : 'No bridges: take the first in order.'}` });
      });
      fr.push({ s: 5, ph: 2, k: F.steps.length, t: F.complete ? `Euler ${F.route[0] === F.route[F.route.length - 1] ? 'circuit' : 'trail'} found` : `Stuck after ${F.steps.length} of ${G.edges.length} edges`, x: F.complete ? `Route: ${F.route.join(' → ')}. Every edge used exactly once.` : `Route so far: ${F.route.join(' → ')}. ${C.kind === 'none' ? 'Expected — the degree condition fails.' : 'Start from an odd vertex instead.'}`, end: true });
      return fr;
    }
    function render(i, f) {
      if (f.ph < 0) { left.innerHTML = ''; right.innerHTML = ''; calc.textContent = '⚠ ' + err; return; }
      const oddSet = new Set(C.odd);
      if (mode === 'postman') return renderP(f, oddSet);
      const used = {}; F.steps.slice(0, f.k).forEach((st, j) => { used[st.pick.e.id] = j + 1; });
      const cur = f.k === 0 ? start : F.route[f.k], next = F.steps[f.k];
      const cand = next && f.ph === 1 ? Object.fromEntries(next.cands.map(c => [c.e.id, c])) : {};
      const shown = f.ph === 1 ? F.steps[f.k - 1] : null, shownC = shown ? Object.fromEntries(shown.cands.map(c => [c.e.id, c])) : {};
      left.innerHTML = GK.svg(G, {
        id: 'eu', label: 'Euler graph',
        node: n => ({ sub: `deg ${C.d[n]}`, subColor: oddSet.has(n) ? '#dc2626' : 'var(--muted)', stroke: oddSet.has(n) ? '#dc2626' : 'var(--tp, #2563eb)', ring: n === cur ? '#7c3aed' : null, fill: n === cur ? 'rgba(124,58,237,.18)' : 'var(--surface)' }),
        edge: e => {
          if (shown && shownC[e.id] && shown.pick.e.id === e.id) return { color: '#7c3aed', width: 4.5, label: used[e.id] };
          if (used[e.id]) return { color: '#16a34a', width: 3.5, label: used[e.id] };
          if (shown && shownC[e.id]) return shownC[e.id].bridge ? { color: '#dc2626', width: 2.5, dash: '6 4', label: 'bridge' } : { color: '#f59e0b', width: 3 };
          return { label: G.weighted ? e.w : '' };
        }
      });
      left.querySelectorAll('.g-node').forEach(c => c.addEventListener('click', () => { start = c.dataset.n; kit.setFrames(build(), false); }));
      right.innerHTML = `<table class="data"><thead><tr><th>vertex</th><th>degree</th><th>parity</th></tr></thead><tbody>${G.nodes.map(n => `<tr><th>${n}</th><td>${C.d[n]}</td><td class="${C.d[n] % 2 ? 'bad' : 'ok'}">${C.d[n] % 2 ? 'odd' : 'even'}</td></tr>`).join('')}</tbody></table>`;
      calc.textContent = `route: ${F.route.slice(0, f.k + 1).join(' → ')}${f.k < F.steps.length ? '' : F.complete ? '   ✔ all edges used' : '   ✘ unused edges remain'}`;
      head.innerHTML = `<span class="ht-pill">${C.odd.length} odd vertices</span><span class="ht-pill ${C.kind === 'none' ? 'r' : 'g'}">${C.kind === 'circuit' ? 'Euler circuit' : C.kind === 'path' ? 'Euler trail' : 'not Eulerian'}</span><span class="ht-pill b">edges used ${f.k} / ${G.edges.length}</span>`;
    }
    function renderP(f, oddSet) {
      const order = {}; if (f.ph === 3) P.tour.steps.forEach((st, j) => { order[st.pick.e.id] = j + 1; });
      const Gd = f.ph >= 2 ? Object.assign({}, P.H) : G;
      const bestPairs = f.ph >= 1 && P.best ? P.best.pairs : [];
      left.innerHTML = GK.svg(Gd, {
        id: 'cp', label: 'Postman graph',
        node: n => ({ sub: `deg ${C.d[n]}`, subColor: oddSet.has(n) ? '#dc2626' : 'var(--muted)', stroke: oddSet.has(n) ? '#dc2626' : 'var(--tp, #2563eb)' }),
        edge: e => (e.dupOf != null ? { color: '#d97706', width: 3, dash: '7 4', label: order[e.id] || e.w } : f.ph === 3 ? { color: '#16a34a', width: 3, label: order[e.id] } : { label: G.weighted ? e.w : '' })
      });
      right.innerHTML = f.ph >= 1 && P.options && C.odd.length ? `<table class="data"><thead><tr><th>pairing</th><th>cost</th></tr></thead><tbody>${P.options.map(o => `<tr><td>${o.pairs.map(p => `${p.a}${p.b} (${p.d})`).join(' + ')}</td><td class="${o === P.best ? 'ok' : ''}">${o.cost}</td></tr>`).join('')}</tbody></table>` : `<table class="data"><thead><tr><th>vertex</th><th>degree</th></tr></thead><tbody>${G.nodes.map(n => `<tr><th>${n}</th><td class="${C.d[n] % 2 ? 'bad' : 'ok'}">${C.d[n]}</td></tr>`).join('')}</tbody></table>`;
      calc.textContent = f.ph === 3 ? `route (${P.tour.route.length - 1} edges): ${P.tour.route.join(' → ')}\nlength = ${P.base} + ${P.best.cost} = ${P.total}` : bestPairs.length ? `cheapest pairing: ${bestPairs.map(p => `${p.a}–${p.b} via ${p.path.map(id => G.edges[id].u + G.edges[id].v).join(', ')} (${p.d})`).join(';  ')}` : `odd: ${C.odd.join(', ') || 'none'}`;
      head.innerHTML = `<span class="ht-pill">streets ${P.base}</span>${f.ph >= 1 && P.best ? `<span class="ht-pill b">repeats +${P.best.cost}</span>` : ''}${f.ph === 3 ? `<span class="ht-pill g">route ${P.total}</span>` : ''}`;
    }
    function drawEd() {
      ed.innerHTML = '';
      const ta = kit.h('textarea', { class: 'gt-ta', spellcheck: 'false', 'aria-label': 'Edge list' }); ta.value = text; ed.appendChild(ta);
      const r = kit.h('div', { class: 'lp-row' }); ed.appendChild(r);
      const go = kit.h('button', { class: 'btn btn-sm btn-primary', type: 'button' }, 'Apply'); r.appendChild(go);
      const msg = kit.h('span', { class: 'asm-err', role: 'status' }); r.appendChild(msg);
      r.appendChild(kit.h('span', { class: 'pl-note' }, 'One edge per line: “A B” or “A B 4” (weight); “@A x y” places a vertex.'));
      go.addEventListener('click', () => { text = ta.value; start = null; Object.values(pb).forEach(b => b.classList.remove('on')); const fr = build(); msg.textContent = err ? '⚠ ' + err : '✔ updated'; kit.setFrames(fr, false); });
    }
    kit.caption('Mode');
    const mb = {};
    const setMode = m => { mode = m; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === m)); kit.setFrames(build(), false); };
    mb.euler = kit.button('Euler (Fleury)', () => setMode('euler'));
    mb.postman = kit.button('Chinese postman', () => setMode('postman'));
    mb.euler.classList.add('on');
    kit.caption('Graph');
    const pb = {};
    Object.entries(E.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { text = p.text; start = null; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); drawEd(); kit.setFrames(build(), false); }); });
    pb.envelope.classList.add('on');
    drawEd();
    return { frames: build(), render };
  });
})();
