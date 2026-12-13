/* VisualCS simulation — project scheduling: activity network with forward and backward passes, critical path and float, Gantt chart, Monte Carlo schedule risk vs PERT, risk matrix and Maslow’s hierarchy (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('project-scheduling', function (kit) {
    const S = VCS.pmsched, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'A project network scheduled with the critical path method, simulated with Monte Carlo, with a risk matrix and motivation pyramid');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const POS = { A: [70, 200], B: [230, 110], C: [230, 290], D: [400, 110], E: [400, 290], F: [570, 110], I: [570, 340], G: [740, 200], H: [910, 200] };
    let deadline = 21; const CP = S.cpm(), MC = S.monteCarlo();
    function build() {
      return [
        { s: 0, ph: 'fwd', t: 'Activity network: forward pass', x: 'Each box is an activity. ES = the latest EF among its predecessors; EF = ES + duration. The largest EF is the project length.' },
        { s: 1, ph: 'bwd', t: `Backward pass: critical path ${CP.crit.join(' → ')}`, x: 'From the end backwards: LF = the smallest LS among successors, LS = LF − duration. Float = LS − ES; zero-float activities form the critical path (red).' },
        { s: 2, ph: 'gantt', t: `Gantt chart: ${CP.T} weeks`, x: 'Each bar starts at its earliest start. The hatched tail shows float — how far the activity can slip without moving the finish date.' },
        { s: 3, ph: 'mc', t: `Deadline ${deadline} weeks: PERT vs Monte Carlo`, x: '2,000 simulated projects, each activity drawn from its optimistic–likely–pessimistic range. The red line is your deadline; compare with the PERT normal curve along the critical path.' },
        { s: 4, ph: 'risk', t: 'Risk matrix and register', x: 'Each risk is placed by probability and impact; exposure = P × I decides its band. High risks get avoidance or minimisation plans, others contingency or monitoring.' },
        { s: 5, ph: 'maslow', t: 'People: Maslow’s hierarchy', x: 'Needs lower in the pyramid must be met first, but engagement and retention come from the top: recognition, ownership, growth. Unmet higher needs are why good engineers move on.', end: true }
      ];
    }
    function node(ctx, id, r, show, crit) {
      const th = plot.theme(), [x, y] = POS[id], w = 120, h = 66, col = crit ? RED : BLUE;
      ctx.fillStyle = th.surface; ctx.fillRect(x - w / 2, y - h / 2, w, h); ctx.fillStyle = VCS.rgba(col, 0.1); ctx.fillRect(x - w / 2, y - h / 2, w, h); ctx.strokeStyle = col; ctx.lineWidth = crit ? 2.5 : 1.4; ctx.strokeRect(x - w / 2, y - h / 2, w, h);
      plot.line(ctx, [[x - w / 2, y - 11], [x + w / 2, y - 11]], VCS.rgba(col, 0.5), 1); plot.line(ctx, [[x - w / 2, y + 13], [x + w / 2, y + 13]], VCS.rgba(col, 0.5), 1);
      plot.label(ctx, `${id} · ${r.d}w`, x, y + 6, { size: 12, weight: 800, align: 'center' });
      plot.label(ctx, r.name.length > 17 ? r.name.slice(0, 16) + '…' : r.name, x, y + 27, { size: 9.5, align: 'center', color: th.muted });
      if (show.f) { plot.label(ctx, `ES ${r.es}`, x - w / 2 + 4, y - 18, { size: 10, weight: 800, mono: true, color: GREEN }); plot.label(ctx, `EF ${r.ef}`, x + w / 2 - 4, y - 18, { size: 10, weight: 800, mono: true, align: 'right', color: GREEN }); }
      if (show.b) { plot.label(ctx, `LS ${r.ls}`, x - w / 2 + 4, y + h / 2 + 14, { size: 10, weight: 800, mono: true, color: PURPLE }); plot.label(ctx, `LF ${r.lf}`, x + w / 2 - 4, y + h / 2 + 14, { size: 10, weight: 800, mono: true, align: 'right', color: PURPLE }); plot.label(ctx, `float ${r.float}`, x, y + h / 2 + 28, { size: 10, weight: 800, align: 'center', color: r.float ? AMBER : RED }); }
    }
    function net(ctx, k, fwd, bwd) {
      const th = plot.theme();
      S.ACTS.forEach(a => a[5].forEach(p => { const [x1, y1] = POS[p], [x2, y2] = POS[a[0]], crit = bwd && CP.crit.includes(p) && CP.crit.includes(a[0]); plot.arrow(ctx, x1 + 60, y1, x2 - 60, y2, crit ? RED : VCS.rgba(th.text, 0.5), { w: crit ? 2.6 : 1.3 }); }));
      S.ACTS.forEach((a, j) => node(ctx, a[0], CP.R[a[0]], { f: fwd && j < k, b: bwd && S.ACTS.length - j <= k }, bwd && CP.crit.includes(a[0]) && S.ACTS.length - j <= k));
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), pp = S.pertProject(deadline);
      head.innerHTML = `<span class="ht-pill r">critical ${CP.crit.join('')}</span><span class="ht-pill">${CP.T} weeks (likely)</span><span class="ht-pill b">PERT P(≤${deadline}) ${(pp.p * 100).toFixed(0)}%</span><span class="ht-pill g">Monte Carlo ${(MC.pBy(deadline) * 100).toFixed(0)}%</span>`;
      if (fr.ph === 'fwd') { net(ctx, Math.ceil(t * S.ACTS.length), true, false); calc.textContent = `forward pass → project length max EF = ${CP.T} weeks`; return; }
      if (fr.ph === 'bwd') { net(ctx, Math.ceil(t * S.ACTS.length), true, true); calc.textContent = S.ACTS.map(a => `${a[0]} float ${CP.R[a[0]].float}`).join(' · '); return; }
      if (fr.ph === 'gantt') {
        const X0 = 210, W = 760, X = w => X0 + w / CP.T * W, n = Math.ceil(t * S.ACTS.length);
        for (let w = 0; w <= CP.T; w += 2) { plot.line(ctx, [[X(w), 20], [X(w), 380]], VCS.rgba(th.axis, 0.5), 0.6); plot.label(ctx, String(w), X(w), 394, { size: 10, align: 'center', color: th.muted }); }
        S.ACTS.slice(0, n).forEach((a, k) => {
          const r = CP.R[a[0]], y = 26 + k * 39, crit = CP.crit.includes(a[0]);
          plot.label(ctx, `${a[0]} ${a[1]}`, 20, y + 18, { size: 12, weight: 700 });
          ctx.fillStyle = VCS.rgba(crit ? RED : BLUE, 0.6); ctx.fillRect(X(r.es), y + 4, X(r.ef) - X(r.es), 22);
          if (r.float) { ctx.save(); ctx.strokeStyle = AMBER; ctx.setLineDash([4, 3]); ctx.strokeRect(X(r.ef), y + 8, X(r.lf) - X(r.ef), 14); ctx.restore(); plot.label(ctx, `+${r.float}`, X(r.lf) + 4, y + 20, { size: 10, weight: 800, color: AMBER }); }
        });
        calc.textContent = 'red bars are critical; dashed amber boxes are float. Documentation (I) can start any time between weeks 6 and 16.';
        return;
      }
      if (fr.ph === 'mc') {
        const lo = 14, hi = 28, bins = 28, w = (hi - lo) / bins, H = new Array(bins).fill(0); MC.T.forEach(x => { const b = Math.min(bins - 1, Math.max(0, Math.floor((x - lo) / w))); H[b]++; });
        const peakC = MC.n * w / (pp.sd * Math.sqrt(2 * Math.PI)), mx = Math.max(...H, peakC), X0 = 60, W = 880, X = v => X0 + (v - lo) / (hi - lo) * W, Y = v => 350 - v * 290;
        H.forEach((c, b) => { const x = X(lo + b * w), hgt = c / mx * Math.min(1, t * 1.3); ctx.fillStyle = VCS.rgba(lo + (b + 1) * w <= deadline ? GREEN : GREY, 0.55); ctx.fillRect(x + 1, Y(hgt), W / bins - 2, 350 - Y(hgt)); });
        const pk = peakC / mx; const pts = []; for (let v = lo; v <= hi; v += 0.1) pts.push([X(v), Y(pk * Math.exp(-0.5 * ((v - pp.mean) / pp.sd) ** 2))]); if (t > 0.5) plot.line(ctx, pts, BLUE, 2.4);
        plot.line(ctx, [[X(deadline), 40], [X(deadline), 350]], RED, 2.5, [6, 4]); plot.label(ctx, `deadline ${deadline}`, X(deadline) + 6, 52, { size: 12, weight: 800, color: RED });
        [['P80', MC.p80], ['mean', MC.mean]].forEach(([l, v], k) => { plot.line(ctx, [[X(v), 60 + k * 20], [X(v), 350]], PURPLE, 1.2, [2, 3]); plot.label(ctx, `${l} ${v.toFixed(1)}`, X(v) + 4, 74 + k * 20, { size: 11, weight: 800, color: PURPLE }); });
        for (let v = lo; v <= hi; v += 2) plot.label(ctx, String(v), X(v), 368, { size: 10, align: 'center', color: th.muted });
        plot.label(ctx, 'weeks', X0 + W, 386, { size: 11, align: 'right', color: th.muted });
        plot.label(ctx, `blue: PERT normal μ ${pp.mean.toFixed(1)}, σ ${pp.sd.toFixed(2)}`, 70, 30, { size: 12, weight: 800, color: BLUE });
        calc.textContent = `P(finish ≤ ${deadline}): PERT ${(pp.p * 100).toFixed(1)}% vs Monte Carlo ${(MC.pBy(deadline) * 100).toFixed(1)}% · criticality index: ${Object.entries(MC.crit).filter(([, v]) => v > 0.01).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(' ')}`;
        return;
      }
      if (fr.ph === 'risk') {
        const X0 = 70, W = 400, H = 330, Y0 = 360, X = p => X0 + p * W, Y = imp => Y0 - (imp - 0.5) / 5 * H;
        for (let a = 0; a < 20; a++) for (let b = 0; b < 20; b++) { const p = (a + 0.5) / 20, im = 0.5 + (b + 0.5) / 20 * 5, e = p * im; ctx.fillStyle = VCS.rgba(e >= 1.5 ? RED : e >= 0.75 ? AMBER : GREEN, 0.18); ctx.fillRect(X(a / 20), Y(0.5 + (b + 1) / 20 * 5), W / 20 + 0.5, H / 20 + 0.5); }
        ctx.strokeStyle = th.axis; ctx.strokeRect(X0, Y0 - H, W, H);
        plot.label(ctx, 'probability →', X0 + W, Y0 + 18, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, 'impact ↑', X0 - 8, Y0 - H - 6, { size: 11, color: th.muted });
        const rt = S.riskTable(), n = Math.ceil(t * rt.length);
        rt.slice(0, n).forEach(r => { ctx.save(); ctx.fillStyle = r.band === 'high' ? RED : r.band === 'moderate' ? AMBER : GREEN; ctx.beginPath(); ctx.arc(X(r.p), Y(r.i), 13, 0, 7); ctx.fill(); ctx.restore(); plot.label(ctx, r.id, X(r.p), Y(r.i) + 4, { size: 10, weight: 800, align: 'center', color: '#fff' }); });
        rt.slice(0, n).forEach((r, k) => { const y = 34 + k * 47; plot.label(ctx, `${r.id} ${r.txt}`, 500, y, { size: 12, weight: 800, color: r.band === 'high' ? RED : r.band === 'moderate' ? AMBER : GREEN }); plot.label(ctx, `${r.p} × ${r.i} = ${r.e} · ${r.type} · ${r.plan}`, 512, y + 17, { size: 10.5, color: th.muted }); });
        calc.textContent = 'bands: exposure ≥ 1.5 high (red), ≥ 0.75 moderate (amber), otherwise low (green)';
        return;
      }
      const L = S.MASLOW, n = Math.ceil(t * L.length);
      for (let k = L.length - 1; k >= L.length - n; k--) { const lvl = L.length - 1 - k, y = 330 - lvl * 64, half = 300 - lvl * 55; ctx.fillStyle = VCS.rgba([GREY, BLUE, GREEN, AMBER, PURPLE][lvl], 0.3); ctx.beginPath(); ctx.moveTo(320 - half, y + 58); ctx.lineTo(320 + half, y + 58); ctx.lineTo(320 + half - 55, y); ctx.lineTo(320 - half + 55, y); ctx.closePath(); ctx.fill(); plot.label(ctx, L[k][0], 320, y + 34, { size: 14, weight: 800, align: 'center' }); plot.label(ctx, L[k][1], 650, y + 34, { size: 11.5, color: th.text }); }
      calc.textContent = 'people management: consistency, respect, inclusion and honesty — and room to grow';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1500, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'deadline (weeks)', 17, 26, 0.5, deadline, v => { deadline = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
