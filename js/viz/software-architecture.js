/* VisualCS simulation — software architecture: pattern gallery, a request travelling through a monolith and microservices (latency), availability in series with replicas, scaling to a load, and coupling metrics with a layering-violation cycle (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('software-architecture', function (kit) {
    const Ar = VCS.arch, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Architectural patterns compared by latency, availability, scaling cost and coupling');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let reps = 1, load = 400;
    const pc = x => (x * 100).toFixed(3) + '%';
    function build() {
      return [
        { s: 0, ph: 'patterns', t: 'Four classic architectural patterns', x: 'Layered: each layer uses only the one below. MVC: model, view and controller separated. Pipe-and-filter: data flows through transformations. Client–server: clients call services over a network.' },
        { s: 1, ph: 'latency', t: 'One purchase: monolith vs microservices', x: 'The same 75 ms of work. In the monolith, calls between modules are in-process (≈0.05 ms); in microservices every call crosses the network (3 ms).' },
        { s: 2, ph: 'avail', t: `Availability with ${reps} replica${reps > 1 ? 's' : ''} per service`, x: 'Components in series must all be up, so availabilities multiply. A replicated service fails only if every replica fails: 1 − (1 − a)ʳ.' },
        { s: 3, ph: 'scale', t: `Scaling to ${load} requests per second`, x: 'Each service needs ⌈load ÷ capacity⌉ instances. A monolith instance carries every module, so it must be copied to scale its slowest part.' },
        { s: 4, ph: 'deps', t: 'Coupling and a layering violation', x: 'Arrows are dependencies. Ca = incoming, Ce = outgoing, instability I = Ce ÷ (Ca + Ce). Repository → UI points upwards, breaking the layering rule and creating a cycle.' },
        { s: 5, ph: 'cmp', t: 'The trade-off', x: 'No architecture wins on every quality. Choose according to which non-functional requirements matter most.', end: true }
      ];
    }
    function box(ctx, x, y, w, h, col, label, sub, fill = 0.12) { const th = plot.theme(); ctx.fillStyle = th.surface; ctx.fillRect(x, y, w, h); ctx.fillStyle = VCS.rgba(col, fill); ctx.fillRect(x, y, w, h); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h); plot.label(ctx, label, x + w / 2, y + h / 2 + (sub ? -2 : 4), { size: 12, weight: 800, align: 'center' }); if (sub) plot.label(ctx, sub, x + w / 2, y + h / 2 + 13, { size: 10, align: 'center', color: th.muted }); }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      const Lm = Ar.latency('mono'), Lu = Ar.latency('micro'), Am = Ar.availability('mono', reps), Au = Ar.availability('micro', reps), S = Ar.scaling(load), Cp = Ar.coupling();
      head.innerHTML = `<span class="ht-pill b">latency ${Lm.total} vs ${Lu.total} ms</span><span class="ht-pill">availability ${pc(Am.A)} vs ${pc(Au.A)}</span><span class="ht-pill g">memory ${S.monoMem} vs ${S.microMem} GB</span><span class="ht-pill r">cycle: ${Cp.cycle ? Cp.cycle.length - 1 + ' modules' : 'none'}</span>`;
      if (fr.ph === 'patterns') {
        const q = Math.ceil(t * 4);
        const T = (x, y, s) => plot.label(ctx, s, x, y, { size: 14, weight: 800, color: PURPLE });
        if (q > 0) { T(30, 26, 'Layered'); ['Presentation', 'Business logic', 'Data access', 'Database'].forEach((l, k) => { box(ctx, 40, 40 + k * 38, 400, 30, BLUE, l); if (k) plot.arrow(ctx, 240, 40 + (k - 1) * 38 + 30, 240, 40 + k * 38, th.text, { w: 1.3 }); }); }
        if (q > 1) { T(530, 26, 'Model–View–Controller'); box(ctx, 540, 50, 130, 40, AMBER, 'View'); box(ctx, 820, 50, 140, 40, GREEN, 'Controller'); box(ctx, 680, 120, 140, 40, PURPLE, 'Model'); plot.arrow(ctx, 820, 70, 672, 70, th.text, { label: 'user input' }); plot.arrow(ctx, 870, 92, 800, 120, th.text, { label: 'update' }); plot.arrow(ctx, 690, 120, 620, 92, th.text, { label: 'notify', dash: [4, 3] }); }
        if (q > 2) { T(30, 226, 'Pipe-and-filter'); ['read', 'tokenise', 'parse', 'generate'].forEach((l, k) => { box(ctx, 40 + k * 110, 250, 90, 40, AMBER, l); if (k) plot.arrow(ctx, 40 + (k - 1) * 110 + 90, 270, 40 + k * 110, 270, th.text, {}); }); }
        if (q > 3) { T(530, 226, 'Client–server'); ['phone', 'browser', 'kiosk'].forEach((l, k) => { box(ctx, 540, 245 + k * 46, 110, 36, BLUE, l); plot.arrow(ctx, 650, 263 + k * 46, 800, 300, th.text, { w: 1.2 }); }); box(ctx, 800, 270, 160, 60, GREEN, 'Server', 'API + database'); }
        calc.textContent = 'each pattern is a reusable answer to a recurring structural problem';
        return;
      }
      if (fr.ph === 'latency') {
        [['Monolith', Lm, 60], ['Microservices', Lu, 230]].forEach(([nm, L, y0], j) => {
          plot.label(ctx, `${nm}: ${L.total} ms`, 30, y0 - 18, { size: 14, weight: 800, color: j ? RED : BLUE });
          if (!j) { ctx.strokeStyle = VCS.rgba(BLUE, 0.6); ctx.setLineDash([6, 4]); ctx.strokeRect(30, y0, 720, 56); ctx.setLineDash([]); plot.label(ctx, 'one process', 40, y0 + 70, { size: 10, color: th.muted }); }
          Ar.SVC.forEach((s, k) => box(ctx, 40 + k * 190, y0 + 8, 150, 40, s.id === 'db' ? GREY : j ? RED : BLUE, s.name, `${s.ms} ms`, 0.1));
          // timeline bar
          const scale = 900 / 90; let x = 40; const yb = y0 + 88, total = L.total, upto = t * total; let acc = 0;
          const segs = []; Ar.SVC.forEach((s, k) => { segs.push([s.name, s.ms, j ? RED : BLUE]); if (k < Ar.CALLS.length) segs.push(['hop', L.hops[k], AMBER]); });
          segs.forEach(([nm2, ms, col]) => { const w = ms * scale, vis = Math.max(0, Math.min(ms, upto - acc)) * scale; ctx.fillStyle = VCS.rgba(col, nm2 === 'hop' ? 0.8 : 0.35); ctx.fillRect(x, yb, vis, 18); x += w; acc += ms; });
          plot.label(ctx, `${(Math.min(upto, total)).toFixed(1)} ms`, Math.min(940, 40 + Math.min(upto, total) * scale + 6), yb + 14, { size: 11, mono: true, weight: 800 });
        });
        calc.textContent = `amber = network hops: monolith ${Lm.hops.filter(h => h > 1).length}, microservices ${Lu.hops.length} → +${(Lu.total - Lm.total).toFixed(2)} ms per request`;
        return;
      }
      if (fr.ph === 'avail') {
        [['Monolith', Am, 50], ['Microservices', Au, 220]].forEach(([nm, A, y0], j) => {
          plot.label(ctx, `${nm}: ${pc(A.A)} → ${Ar.downtime(A.A).toFixed(1)} min down / month`, 30, y0 - 18, { size: 14, weight: 800, color: j ? RED : BLUE });
          const n = Math.ceil(t * A.parts.length), w = j ? 165 : 300;
          A.parts.slice(0, n).forEach(([p, a], k) => {
            const x = 40 + k * (w + 25), rr = p === 'Database' ? 1 : reps;
            for (let r = rr - 1; r >= 0; r--) box(ctx, x + r * 6, y0 + r * 6, w - 12, 46, p === 'Database' ? GREY : j ? RED : BLUE, r ? '' : p, r ? '' : (a * 100).toFixed(3) + '%', 0.1);
            if (k) plot.arrow(ctx, x - 25, y0 + 23, x, y0 + 23, th.text, { w: 1.2 });
          });
          plot.label(ctx, A.parts.map(p => p[1].toFixed(5)).join(' × '), 40, y0 + 90, { size: 11, mono: true, color: th.muted });
        });
        calc.textContent = reps === 1 ? 'with no replicas, five parts in series are less available than two' : `${reps} replicas per service: each part now fails only if all ${reps} fail — the unreplicated database becomes the limit`;
        return;
      }
      if (fr.ph === 'scale') {
        const items = [...S.micro.map(s => [s.name, s.n, s.mem, RED]), ['Monolith', S.monoN, 2, BLUE]], mx = Math.max(...items.map(x => x[1]));
        items.forEach(([nm, n, mem, col], k) => {
          const y = 40 + k * 56, w = (n / mx) * 560 * Math.min(1, t * 1.3);
          plot.label(ctx, nm, 30, y + 22, { size: 13, weight: 800, color: col });
          ctx.fillStyle = VCS.rgba(col, 0.35); ctx.fillRect(170, y + 6, w, 26);
          for (let q = 1; q < n && q * 560 / mx < w; q++) plot.line(ctx, [[170 + q * 560 / mx, y + 6], [170 + q * 560 / mx, y + 32]], th.surface, 1.5);
          plot.label(ctx, `${n} × ${mem} GB = ${+(n * mem).toFixed(2)} GB`, 180 + w, y + 24, { size: 12, mono: true, weight: 800 });
        });
        plot.label(ctx, `microservices total ${S.microMem} GB · monolith ${S.monoMem} GB (each copy carries every module; capacity ${S.monoCap} req/s)`, 30, 380, { size: 12, weight: 800 });
        calc.textContent = `payment (50 req/s per instance) is the bottleneck: ${S.micro.find(s => s.id === 'payment').n} instances alone, while the monolith needs ${S.monoN} full copies`;
        return;
      }
      if (fr.ph === 'deps') {
        const P = { UI: [200, 40], Controllers: [200, 130], TicketService: [90, 230], PaymentService: [320, 230], Repository: [90, 340], Utils: [320, 340] };
        const n = Math.ceil(t * Ar.DEPS.length), cyc = new Set();
        if (Cp.cycle) for (let k = 0; k < Cp.cycle.length - 1; k++) cyc.add(Cp.cycle[k] + '>' + Cp.cycle[k + 1]);
        Ar.DEPS.slice(0, n).forEach(([a, b]) => { const bad = Cp.viol.some(v => v[0] === a && v[1] === b), inC = cyc.has(a + '>' + b); const [x1, y1] = P[a], [x2, y2] = P[b]; plot.arrow(ctx, x1, y1 + (bad ? 0 : 18), x2 - (bad ? 70 : 0), y2 + (bad ? 0 : -18), bad ? RED : inC ? AMBER : th.text, { w: bad ? 3 : 1.5, bend: bad ? -0.35 : 0 }); });
        Object.entries(P).forEach(([m, [x, y]]) => box(ctx, x - 70, y - 18, 140, 36, Cp.cycle && Cp.cycle.includes(m) ? AMBER : BLUE, m, '', 0.12));
        ['layer 0', 'layer 1', 'layer 2', 'layer 3'].forEach((l, k) => plot.label(ctx, l, 420, [40, 130, 230, 340][k] + 4, { size: 10, color: th.muted }));
        const x0 = 520; ['module', 'Ca', 'Ce', 'I'].forEach((h, k) => plot.label(ctx, h, x0 + [0, 170, 220, 270][k], 40, { size: 12, weight: 800 }));
        Cp.rows.forEach((r, k) => { const y = 70 + k * 30; plot.label(ctx, r.m, x0, y, { size: 12, mono: true }); [r.ca, r.ce, r.I].forEach((v, q) => plot.label(ctx, String(v), x0 + [170, 220, 270][q], y, { size: 12, mono: true, weight: 800 })); ctx.fillStyle = VCS.rgba(PURPLE, 0.35); ctx.fillRect(x0 + 320, y - 11, r.I * 120, 13); });
        plot.label(ctx, `cycle: ${Cp.cycle ? Cp.cycle.join(' → ') : 'none'}`, x0, 270, { size: 12, weight: 800, color: AMBER });
        plot.label(ctx, `violation: ${Cp.viol.map(v => v.join(' → ')).join(', ')} (upward)`, x0, 295, { size: 12, weight: 800, color: RED });
        plot.label(ctx, 'fix: Repository returns an error; Controllers decide what UI shows', x0, 330, { size: 11, color: th.muted });
        calc.textContent = 'stable modules (low I, like Utils) are depended on; unstable ones (high I) depend on others — dependencies should point towards stability';
        return;
      }
      const rows = [['', 'Monolith', 'Microservices'], ['Latency', `${Lm.total} ms`, `${Lu.total} ms`], [`Availability (${reps} replica${reps > 1 ? 's' : ''})`, pc(Am.A), pc(Au.A)], [`Memory at ${load} req/s`, `${S.monoMem} GB`, `${S.microMem} GB`], ['Deploy', 'all at once', 'per service'], ['Operations', 'simple', 'monitoring, tracing, retries']];
      rows.slice(0, Math.ceil(t * rows.length)).forEach((r, k) => r.forEach((c, j) => plot.label(ctx, c, [40, 380, 680][j], 50 + k * 50, { size: k ? 15 : 14, weight: k && j ? 700 : 800, mono: k && j && /\d/.test(c), color: !k ? PURPLE : th.text })));
      const better = (a, b, lower) => (lower ? a < b : a > b);
      [[1, better(Lm.total, Lu.total, true)], [2, better(Am.A, Au.A)], [3, better(S.monoMem, S.microMem, true)]].forEach(([k, monoWins]) => { if (t * rows.length > k) plot.label(ctx, '✔', monoWins ? 350 : 650, 50 + k * 50, { size: 16, weight: 800, color: GREEN }); });
      calc.textContent = 'change the replicas and load sliders and watch which column wins each row';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1500, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'replicas', 1, 3, 1, reps, v => { reps = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'load (req/s)', 50, 1000, 50, load, v => { load = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
