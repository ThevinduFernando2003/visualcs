/* VisualCS simulation — multithreaded algorithms: the computation DAG of P-FIB(n) (slider n) with its critical path, a greedy schedule on P processors (slider P) step by step against the work and span laws, and the interleavings of a determinacy race, from VCS.mt */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('multithreaded-algorithms', function (kit) {
    const M = VCS.mt, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Work, span and a greedy schedule');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', SLATE = '#94a3b8', DARK = '#1f2937';
    let n = 4, P = 2;
    function layout(G) { const ws = M.workSpan(G), lv = Array(G.nodes.length).fill(0), preds = G.nodes.map(() => []); G.edges.forEach(([u, v]) => preds[v].push(u)); const order = []; const deg = ws.indeg.slice(), q = deg.map((d, v) => d ? -1 : v).filter(v => v >= 0); while (q.length) { const v = q.shift(); order.push(v); ws.succ[v].forEach(w => { lv[w] = Math.max(lv[w], lv[v] + 1); if (!--deg[w]) q.push(w); }); } const rows = {}; G.nodes.forEach(nd => { (rows[lv[nd.id]] = rows[lv[nd.id]] || []).push(nd.id); }); const pos = []; Object.entries(rows).forEach(([l, ids]) => ids.forEach((id, k) => { pos[id] = [60 + (+l) * 880 / Math.max(1, ws.span - 1), 50 + (k + 0.5) * 280 / ids.length]; })); return { ws, pos }; }
    function build() {
      const G = M.pfibDag(n), L = layout(G), f = [], ws = L.ws;
      f.push({ s: 1, G, L, t: `P-FIB(${n}) computation DAG: ${ws.work} strands`, x: 'Dark = base case or strand up to the spawn; grey = continuation that calls P-FIB(n − 2); white = after sync. Spawn and call edges go to children; continuation edges stay in the procedure.' });
      f.push({ s: 2, G, L, crit: true, t: `Work T₁ = ${ws.work}, span T∞ = ${ws.span} (critical path in red), parallelism ${(ws.work / ws.span).toFixed(2)}`, x: 'Span is the longest chain of dependent strands — the time even with unlimited processors.' });
      const { succ, indeg } = ws, deg = indeg.slice(); let ready = deg.map((d, v) => d ? -1 : v).filter(v => v >= 0); const done = new Set(); let step = 0;
      while (ready.length) { const run = ready.slice(0, P), rest = ready.slice(P); step++; run.forEach(v => done.add(v)); const nxt = []; run.forEach(v => succ[v].forEach(w => { if (!--deg[w]) nxt.push(w); })); ready = rest.concat(nxt); f.push({ s: 4, G, L, done: new Set(done), run: new Set(run), step, complete: run.length === P, t: `Greedy step ${step} on P = ${P}: ${run.length} strand${run.length > 1 ? 's' : ''} run (${run.length === P ? 'complete' : 'incomplete'} step)`, x: `Complete steps ≤ T₁/P = ${(ws.work / P).toFixed(1)}; each incomplete step shortens the remaining critical path, so there are ≤ T∞ = ${ws.span} of them.` }); }
      const last = f[f.length - 1]; last.t = `T${P} = ${step}: bounds max(T₁/P, T∞) = ${Math.max(ws.work / P, ws.span).toFixed(1)} ≤ T_P ≤ T₁/P + T∞ = ${(ws.work / P + ws.span).toFixed(1)}`; last.s = 3;
      const R = M.race(); f.push({ s: 5, race: R, t: `Determinacy race: of 20 interleavings, ${R[2]} give x = 2 and ${R[1]} lose an update (x = 1)`, x: 'x = x + 1 is load, add, store. If both strands load before either stores, one increment vanishes. Fix: no shared writes between parallel strands, or use atomics/locks.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.race) {
        const lanes = [['strand 1', ['r₁ = x', 'r₁ = r₁ + 1', 'x = r₁']], ['strand 2', ['r₂ = x', 'r₂ = r₂ + 1', 'x = r₂']]];
        const bad = [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]];
        plot.label(ctx, 'One bad interleaving (time →):', 60, 50, { size: 14, weight: 800, color: th.text });
        lanes.forEach(([l], k) => plot.label(ctx, l, 60, 110 + k * 70, { size: 13, weight: 700, color: th.muted }));
        bad.forEach(([s, j], t) => { const x = 170 + t * 130, y = 85 + s * 70; ctx.save(); ctx.fillStyle = VCS.rgba(s ? AMBER : BLUE, 0.25); ctx.fillRect(x, y, 118, 40); ctx.restore(); plot.label(ctx, lanes[s][1][j], x + 59, y + 25, { size: 13, weight: 700, align: 'center', color: th.text }); plot.label(ctx, `x=${t < 4 ? 0 : 1}`, x + 59, 250, { size: 12, align: 'center', color: t === 5 ? RED : th.muted }); });
        const tot = fr.race[1] + fr.race[2]; [[fr.race[2], 'x = 2 (correct)', GREEN], [fr.race[1], 'x = 1 (lost update)', RED]].forEach(([v, l, c], k) => { const w = v / tot * 600; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.7); ctx.fillRect(170, 290 + k * 46, w, 32); ctx.restore(); plot.label(ctx, `${l}: ${v}/20`, 180 + w, 311 + k * 46, { size: 13, weight: 700, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">RACE-EXAMPLE</span><span class="ht-pill b">x = 0; 2 × x++</span><span class="ht-pill g">non-deterministic</span>';
      } else {
        const { G, L } = fr, crit = new Set(fr.crit || fr.done && fr.step === undefined ? L.ws.path : []), path = fr.crit ? L.ws.path : [], pe = new Set(path.slice(1).map((v, k) => path[k] + ',' + v));
        G.edges.forEach(([u, v]) => { const hot = pe.has(u + ',' + v); plot.line(ctx, [L.pos[u], L.pos[v]], hot ? RED : VCS.rgba(th.axis, 0.7), hot ? 3 : 1.2); });
        const r = G.nodes.length > 30 ? 8 : 12;
        G.nodes.forEach(nd => { const [x, y] = L.pos[nd.id], run = fr.run && fr.run.has(nd.id), dn = fr.done && fr.done.has(nd.id), onC = path.includes(nd.id); const fill = run ? AMBER : dn ? GREEN : nd.kind === 'spawn' || nd.kind === 'base' ? DARK : nd.kind === 'call' ? SLATE : '#ffffff'; plot.circle(ctx, x, y, r, onC ? RED : run ? AMBER : dn ? GREEN : DARK, { fill: VCS.rgba(fill, run || dn ? 0.85 : 1), lw: onC ? 3 : 1.5 }); if (r > 10) plot.label(ctx, String(nd.n), x, y + 4, { size: 10, weight: 700, align: 'center', color: fill === '#ffffff' ? DARK : '#fff' }); void crit; });
        const ws = L.ws;
        if (fr.step) plot.label(ctx, `step ${fr.step} · P = ${P} · ${fr.done.size}/${ws.work} strands done`, 60, 380, { size: 13, weight: 700, color: th.text });
        else plot.label(ctx, 'numbers = argument n of each P-FIB call', 60, 380, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">P-FIB(${n})</span><span class="ht-pill b">T₁ = ${ws.work}, T∞ = ${ws.span}</span><span class="ht-pill g">P = ${P}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'P-FIB n', 3, 6, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'processors P', 1, 8, 1, P, v => { P = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
