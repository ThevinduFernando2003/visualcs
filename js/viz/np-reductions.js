/* VisualCS simulation — 3-SAT → Independent Set → Vertex Cover → Clique: clause triangles drawn one by one, conflict edges between x and ¬x, a satisfying assignment picking one true literal per clause as an independent set of size k, the assignment read back, the complementary vertex cover, and the complement graph in which the set is a clique (slider: which satisfying assignment), from VCS.cx */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('np-reductions', function (kit) {
    const X = VCS.cx, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, '3-SAT to independent set');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const F = X.RED_F, G = X.sat2is(F), N = G.V.length, SATS = X.allAsg(3).filter(a => X.evalCNF(F, a));
    const POSL = G.V.map(v => { const cx = 130 + v.j * 245; return v.p === 0 ? [cx, 110] : v.p === 1 ? [cx - 72, 250] : [cx + 72, 250]; });
    const POSC = G.V.map((v, k) => [500 + 175 * Math.cos(-Math.PI / 2 + 2 * Math.PI * k / N), 215 + 165 * Math.sin(-Math.PI / 2 + 2 * Math.PI * k / N)]);
    let pick = 0;
    const aStr = a => '(' + [1, 2, 3].map(i => a[i] ? 'T' : 'F').join(', ') + ')';
    function build() {
      const a = SATS[pick], S = X.isFromAsg(F, G, a), VC = [...Array(N).keys()].filter(v => !S.includes(v)), back = X.asgFromIS(G, S, 3), f = [];
      f.push({ s: 0, kind: 'g', clauses: 0, conf: false, t: `φ = ${X.cnfStr(F)} — goal: build G so that φ is satisfiable ⇔ G has an independent set of size k = ${F.length}`, x: 'A reduction must run in polynomial time and preserve the yes/no answer.' });
      for (let j = 1; j <= F.length; j++) f.push({ s: 1, kind: 'g', clauses: j, conf: false, t: `clause C${j} = ${X.clauseStr(F[j - 1])} → a triangle of 3 literal vertices`, x: 'A triangle allows at most one of its vertices in an independent set.' });
      f.push({ s: 1, kind: 'g', clauses: F.length, conf: true, t: `add ${G.conf.length} conflict edges between every x and ¬x in different clauses → |V| = ${N}, |E| = ${G.E.length}`, x: 'Conflict edges forbid choosing both a literal and its negation.' });
      for (let j = 1; j <= F.length; j++) f.push({ s: 2, kind: 'g', clauses: F.length, conf: true, a, S: S.slice(0, j), t: `a = ${aStr(a)}: in C${j} pick the true literal ${X.litStr(G.V[S[j - 1]].l)} (vertex ${S[j - 1]})`, x: 'One per triangle; consistent choices never share a conflict edge.' });
      f.push({ s: 2, kind: 'g', clauses: F.length, conf: true, a, S, t: `independent set {${S.join(', ')}} of size ${S.length} = k; no edge joins two chosen vertices: ${X.isIndependent(G.E, S)}`, x: '⇒ direction done: satisfiable implies an independent set of size k.' });
      f.push({ s: 3, kind: 'g', clauses: F.length, conf: true, S, back, t: `backward: make the chosen literals true → ${aStr(back)}; φ evaluates to ${X.evalCNF(F, back)}`, x: '⇐ direction: exactly one vertex per triangle, never x with ¬x, so the literals are consistent and hit every clause.' });
      f.push({ s: 4, kind: 'g', clauses: F.length, conf: true, S, VC, t: `vertex cover V \\ S = {${VC.join(', ')}}, size ${VC.length} = ${N} − ${S.length}; every edge has an endpoint in it: ${X.isCover(G.E, VC)}`, x: 'No edge inside S ⇔ every edge leaves S ⇔ V \\ S touches every edge.' });
      const Gc = X.complementEdges(N, G.E);
      f.push({ s: 5, kind: 'g', clauses: F.length, comp: Gc, S, t: `complement graph Ḡ: ${Gc.length} edges (all ${N * (N - 1) / 2} pairs minus ${G.E.length}); S is a ${S.length}-clique in Ḡ: ${X.isClique(N, Gc, S)}`, x: 'Independent in G ⇔ clique in Ḡ, so Clique is NP-hard too.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), inS = new Set(fr.S || []), inVC = new Set(fr.VC || []), POS = fr.comp ? POSC : POSL;
      const shown = v => G.V[v].j < fr.clauses;
      if (fr.comp) fr.comp.forEach(([u, v]) => { const both = inS.has(u) && inS.has(v); plot.line(ctx, [POS[u], POS[v]], both ? PURPLE : VCS.rgba(SLATE, 0.35), both ? 4 : 1); });
      else {
        G.tri.forEach(([u, v]) => { if (shown(u)) plot.line(ctx, [POS[u], POS[v]], inVC.size ? (inVC.has(u) || inVC.has(v) ? AMBER : RED) : BLUE, 2.5); });
        if (fr.conf) G.conf.forEach(([u, v]) => { const p = POS[u], q = POS[v]; ctx.save(); ctx.strokeStyle = inVC.size ? AMBER : RED; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(p[0], p[1]); const mx = (p[0] + q[0]) / 2, my = Math.max(p[1], q[1]) + 70 + Math.abs(p[0] - q[0]) * 0.12; ctx.quadraticCurveTo(mx, my, q[0], q[1]); ctx.stroke(); ctx.restore(); });
      }
      G.V.forEach((v, k) => {
        if (!shown(k) && !fr.comp) return;
        const val = fr.a ? X.litTrue(v.l, fr.a) : fr.back ? X.litTrue(v.l, fr.back) : undefined, col = inS.has(k) ? GREEN : inVC.has(k) ? AMBER : BLUE;
        plot.circle(ctx, POS[k][0], POS[k][1], 25, col, { fill: inS.has(k) ? VCS.rgba(GREEN, 0.3) : inVC.has(k) ? VCS.rgba(AMBER, 0.25) : th.surface, lw: inS.has(k) ? 4 : 2 });
        plot.label(ctx, X.litStr(v.l), POS[k][0], POS[k][1] + 5, { size: 14, weight: 800, align: 'center', mono: true, color: val === false ? th.muted : inS.has(k) ? th.text : col });
        plot.label(ctx, fr.comp ? `${k}·C${v.j + 1}` : String(k), POS[k][0] + 26, POS[k][1] - 18, { size: 10, color: th.muted });
      });
      for (let j = 0; j < (fr.comp ? 0 : fr.clauses); j++) plot.label(ctx, `C${j + 1}`, 130 + j * 245, 60, { size: 14, weight: 800, align: 'center', color: th.text });
      const pills = fr.comp ? ['CLIQUE', `Ḡ: ${fr.comp.length} edges`] : fr.VC ? ['VERTEX COVER', `|V \\ S| = ${fr.VC.length}`] : fr.back ? ['BACKWARD', 'IS → assignment'] : fr.S ? ['FORWARD', `|S| = ${fr.S.length} / ${F.length}`] : fr.conf ? ['GADGETS', `|V| = ${N}, |E| = ${G.E.length}`] : fr.clauses ? ['GADGETS', `${fr.clauses} triangles`] : ['REDUCTION', '3-SAT ≤p IS'];
      head.innerHTML = `<span class="ht-pill">${pills[0]}</span><span class="ht-pill b">${pills[1]}</span><span class="ht-pill g">a = ${aStr(SATS[pick])}</span>`;
      plot.label(ctx, X.cnfStr(F), 500, 420, { size: 14, weight: 700, align: 'center', mono: true, color: th.text });
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'satisfying assignment', 1, SATS.length, 1, 1, v => { pick = Math.round(v) - 1; kit.setFrames(build(), true); }, v => aStr(SATS[Math.round(v) - 1]));
    return { frames: build(), render };
  });
})();
