/* VisualCS simulation — logical time on a space-time diagram: happened-before paths, Lamport timestamps event by event, the 6/8/10 clock-adjustment example (slider: middle process tick rate), the (L, id) total order, vector timestamps with concurrent pairs highlighted, and a causal-delivery hold-back queue, from VCS.ds */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('logical-clocks', function (kit) {
    const D = VCS.ds, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Lamport and vector clocks');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const PC = [BLUE, PURPLE, GREEN];
    let mid = 8;
    const ev = D.clocks(D.TRACE), names = D.TRACE.map(t => t[0]);
    const PY = [90, 210, 330], EX = k => 150 + k * 92;
    const pos = {}; D.TRACE.forEach(([n, p], k) => { pos[n] = [EX(k), PY[p]]; });
    const MSG = { m1: ['b', 'd'], m2: ['e', 'h'], m3: ['i', 'c'] };
    function build() {
      const f = [];
      f.push({ s: 0, kind: 'st', upto: names.length, label: 'none', hl: ['a', 'b', 'd', 'e', 'h', 'i', 'c'], t: 'Happened-before: a → b → d → e → h → i → c follows process lines and message arrows. g has no path to or from a: a ∥ g', x: 'Events with no path either way are concurrent.' });
      names.forEach((n, k) => { const e = ev[n]; f.push({ s: 1, kind: 'st', upto: k + 1, label: 'L', cur: n, t: `${n} at P${e.p} (${e.kind}${e.m ? ' ' + e.m : ''}): Lamport ${e.L}${e.kind === 'recv' ? ` = max(local, ts) + 1` : ' = local + 1'}`, x: e.kind === 'send' ? 'The timestamp travels with the message.' : e.kind === 'recv' ? 'The receiver jumps past the sender’s timestamp.' : 'Tick before each event.' }); });
      const dr = D.drifting([6, mid, 10], 10, [[1, 0, 1], [6, 2, 1], [8, 1, 0], [9, 0, 1]]);
      f.push({ s: 2, kind: 'drift', dr, t: `Clocks ticking 6, ${mid}, 10: ${dr.adj.length ? dr.adj.map(([p, t, w, nw]) => `P${p + 1} adjusts ${w} → ${nw}`).join('; ') : 'no adjustment needed'}`, x: 'A message must never arrive “before” it was sent, so the receiver moves its clock past the timestamp.' });
      f.push({ s: 3, kind: 'total', t: `Total order by (L, process id): ${D.totalOrder(ev).join(' → ')}`, x: 'f (5, P1) comes before h (5, P2) only because of the tie-break; every process agrees on it.' });
      names.forEach((n, k) => { if (k % 3 === 2 || k === names.length - 1) f.push({ s: 4, kind: 'st', upto: k + 1, label: 'V', cur: n, t: `Vector clocks up to ${n}: ${names.slice(0, k + 1).map(x => `${x}[${ev[x].V.join('')}]`).join(' ')}`, x: 'Receive: component-wise max, then increment your own entry.' }); });
      f.push({ s: 4, kind: 'st', upto: names.length, label: 'V', conc: ['f', 'i'], t: `f = [${ev.f.V}] and i = [${ev.i.V}] are ${D.vcompare(ev.f.V, ev.i.V)}, although L(f) = ${ev.f.L} < L(i) = ${ev.i.L}`, x: 'Only vector clocks can prove independence.' });
      f.push({ s: 5, kind: 'causal', step: 0, t: 'Causal delivery at P2: a reply from P1 stamped [1, 1, 0] arrives while P2 has VC [0, 0, 0]. ts[0] = 1 > 0, so hold it back', x: 'The reply depends on P0’s question, which P2 has not seen.' });
      f.push({ s: 5, kind: 'causal', step: 1, t: 'P0’s question [1, 0, 0] arrives: next from P0 and nothing missing → deliver; VC = [1, 0, 0]. Now the reply [1, 1, 0] qualifies → deliver; VC = [1, 1, 0]', x: 'ts[j] = VC[j] + 1 and ts[i] ≤ VC[i] for the others.', end: true });
      return f;
    }
    function stDiagram(ctx, th, fr) {
      const shown = new Set(names.slice(0, fr.upto));
      PY.forEach((y, p) => { plot.line(ctx, [[110, y], [970, y]], VCS.rgba(PC[p], 0.6), 2); plot.label(ctx, `P${p}`, 90, y + 5, { size: 14, weight: 800, align: 'right', color: PC[p] }); });
      Object.entries(MSG).forEach(([m, [a, b]]) => { if (shown.has(b)) plot.arrow(ctx, pos[a][0], pos[a][1], pos[b][0], pos[b][1], fr.hl && fr.hl.includes(a) && fr.hl.includes(b) ? RED : SLATE, { w: 2, label: m }); });
      names.forEach(n => { if (!shown.has(n)) return; const [x, y] = pos[n], e = ev[n], cur = n === fr.cur, cc = fr.conc && fr.conc.includes(n), hl = fr.hl && fr.hl.includes(n);
        plot.circle(ctx, x, y, 14, cc ? AMBER : cur ? RED : hl ? RED : PC[e.p], { fill: VCS.rgba(cc ? AMBER : cur ? RED : PC[e.p], 0.6), lw: 2 });
        plot.label(ctx, n, x, y + 5, { size: 12, weight: 800, align: 'center', color: '#fff' });
        if (fr.label === 'L') plot.label(ctx, String(e.L), x, y - 22, { size: 14, weight: 800, align: 'center', color: th.text });
        if (fr.label === 'V') plot.label(ctx, `[${e.V.join(',')}]`, x, y - 22, { size: 12, weight: 800, align: 'center', color: th.text }); });
      if (fr.hl) for (let k = 0; k < fr.hl.length - 1; k++) { const a = pos[fr.hl[k]], b = pos[fr.hl[k + 1]]; if (a[1] === b[1]) plot.line(ctx, [[a[0] + 14, a[1]], [b[0] - 14, b[1]]], RED, 4); }
      plot.label(ctx, 'time →', 940, 400, { size: 12, align: 'right', color: th.muted });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'st') {
        stDiagram(ctx, th, fr);
        head.innerHTML = `<span class="ht-pill">${fr.label === 'L' ? 'LAMPORT' : fr.label === 'V' ? 'VECTOR' : 'HAPPENED-BEFORE'}</span><span class="ht-pill b">${fr.upto} of ${names.length} events</span><span class="ht-pill g">${fr.conc ? 'concurrent pair' : fr.cur ? fr.cur : 'a ∥ g'}</span>`;
      } else if (fr.kind === 'drift') {
        const Cc = fr.dr.C, X = [200, 500, 800];
        X.forEach((x, p) => { plot.label(ctx, `P${p + 1} (+${[6, mid, 10][p]})`, x, 24, { size: 14, weight: 800, align: 'center', color: PC[p] }); Cc[p].forEach((v, t) => { const adj = fr.dr.adj.find(a => a[0] === p && a[1] === t); plot.label(ctx, adj ? `${adj[2]} → ${v}` : String(v), x, 50 + t * 34, { size: 13, weight: adj ? 800 : 400, align: 'center', color: adj ? RED : th.text }); }); });
        const sends = [[1, 0, 1, 'm1'], [6, 2, 1, 'm2'], [8, 1, 0, 'm3'], [9, 0, 1, 'm4']];
        sends.forEach(([t, a, b, m]) => plot.arrow(ctx, X[a] + (b > a ? 40 : -40), 46 + t * 34, X[b] + (b > a ? -40 : 40), 46 + (t + 1) * 34, AMBER, { w: 2, label: m }));
        head.innerHTML = `<span class="ht-pill">ADJUSTMENT</span><span class="ht-pill b">rates 6, ${mid}, 10</span><span class="ht-pill g">${fr.dr.adj.length} jumps</span>`;
      } else if (fr.kind === 'total') {
        D.totalOrder(ev).forEach((n, k) => { const e = ev[n], x = 70 + k * 100; plot.circle(ctx, x, 180, 30, PC[e.p], { fill: VCS.rgba(PC[e.p], 0.25), lw: 2 }); plot.label(ctx, n, x, 186, { size: 16, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `(${e.L}, P${e.p})`, x, 240, { size: 12, align: 'center', color: th.muted }); if (k) plot.arrow(ctx, x - 66, 180, x - 34, 180, SLATE, { w: 2 }); });
        plot.label(ctx, 'tie at L = 1: a (P0) before g (P2) · tie at L = 5: f (P1) before h (P2)', 500, 320, { size: 13, weight: 700, align: 'center', color: AMBER });
        head.innerHTML = '<span class="ht-pill">TOTAL ORDER</span><span class="ht-pill b">(L, id)</span><span class="ht-pill g">same everywhere</span>';
      } else if (fr.kind === 'causal') {
        plot.label(ctx, 'P2 vector clock', 120, 60, { size: 13, weight: 800, color: GREEN });
        plot.label(ctx, fr.step ? '[1, 1, 0]' : '[0, 0, 0]', 120, 100, { size: 22, weight: 800, color: th.text });
        const q = (x, y, t, s, c) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.15); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, 260, 70); ctx.strokeRect(x, y, 260, 70); ctx.restore(); plot.label(ctx, t, x + 130, y + 30, { size: 14, weight: 800, align: 'center', color: th.text }); plot.label(ctx, s, x + 130, y + 52, { size: 12, align: 'center', color: th.muted }); };
        plot.label(ctx, 'hold-back queue', 500, 160, { size: 13, weight: 800, align: 'center', color: AMBER }); plot.label(ctx, 'delivered', 830, 160, { size: 13, weight: 800, align: 'center', color: GREEN });
        if (!fr.step) q(370, 180, 'reply from P1 [1, 1, 0]', 'needs P0’s message first', AMBER);
        else { q(700, 180, '1. question from P0 [1, 0, 0]', 'next from P0 ✓', GREEN); q(700, 270, '2. reply from P1 [1, 1, 0]', 'now nothing missing ✓', GREEN); }
        head.innerHTML = `<span class="ht-pill">CAUSAL</span><span class="ht-pill b">${fr.step ? 'delivered in order' : 'held back'}</span><span class="ht-pill g">vector test</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'middle process tick rate', 4, 12, 1, mid, v => { mid = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
