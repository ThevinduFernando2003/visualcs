/* VisualCS simulation — Mamdani inference on the tipping system: inputs fuzzified on their membership functions (sliders: service, food), rule strengths with OR = max, consequents clipped or scaled (slider: implication), max aggregation, centroid and mean-of-maximum defuzzification, and the control curve over service with a Sugeno comparison, from VCS.fz */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('mamdani-fuzzy-inference', function (kit) {
    const F = VCS.fz, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Mamdani fuzzy inference');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const TC = [RED, AMBER, GREEN];
    let s = 3, fd = 8, impl = 'min';
    const r2 = v => Math.round(v * 100) / 100;
    function panel(ctx, x0, y0, w, h, xmax, mfs, val, th, title, xl) {
      plot.line(ctx, [[x0, y0], [x0 + w, y0]], th.axis, 1.5); plot.line(ctx, [[x0, y0], [x0, y0 - h - 6]], th.axis, 1.5);
      plot.label(ctx, title, x0, y0 - h - 16, { size: 14, weight: 800, color: th.text });
      for (let v = 0; v <= xmax; v += xmax / 5) plot.label(ctx, `${v}`, x0 + v / xmax * w, y0 + 16, { size: 11, align: 'center', color: th.muted });
      if (xl) plot.label(ctx, xl, x0 + w, y0 + 32, { size: 11, align: 'right', color: th.muted });
      mfs.forEach(([n, fn, c]) => { const p = []; for (let v = 0; v <= xmax + 1e-9; v += xmax / 200) p.push([x0 + v / xmax * w, y0 - fn(v) * h]); plot.line(ctx, p, c, 2.5); let pk = 0, pm = -1; for (let v = 0; v <= xmax; v += xmax / 100) if (fn(v) > pm) { pm = fn(v); pk = v; } plot.label(ctx, n, x0 + pk / xmax * w, y0 - h - 2, { size: 12, weight: 800, align: 'center', color: c }); });
      if (val !== null) { plot.line(ctx, [[x0 + val / xmax * w, y0], [x0 + val / xmax * w, y0 - h]], RED, 2); mfs.forEach(([n, fn, c]) => { const m = fn(val); if (m > 0) { plot.circle(ctx, x0 + val / xmax * w, y0 - m * h, 6, c, { fill: c }); plot.label(ctx, `${r2(m)}`, x0 + val / xmax * w + 10, y0 - m * h - 6, { size: 12, weight: 800, color: c, bg: true }); } }); }
    }
    const tipMFs = () => [['cheap', F.MF.tip.cheap, TC[0]], ['average', F.MF.tip.average, TC[1]], ['generous', F.MF.tip.generous, TC[2]]];
    function outShape(ctx, x0, y0, w, h, r, th, which) {
      const p = [[x0, y0]]; for (let t = 0; t <= 30.0001; t += 0.1) { const v = which === -1 ? Math.max(...F.RULES.map((q, k) => impl === 'prod' ? r.fire[k] * F.MF.tip[q.then](t) : Math.min(r.fire[k], F.MF.tip[q.then](t)))) : (impl === 'prod' ? r.fire[which] * F.MF.tip[F.RULES[which].then](t) : Math.min(r.fire[which], F.MF.tip[F.RULES[which].then](t))); p.push([x0 + t / 30 * w, y0 - v * h]); }
      p.push([x0 + w, y0]); const c = which === -1 ? PURPLE : TC[which]; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.35); ctx.beginPath(); p.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.restore(); plot.line(ctx, p.slice(1, -1), c, 2.5);
    }
    function build() {
      const f = [], r = F.mamdani(s, fd, { impl }), mom = F.mamdani(s, fd, { impl, defuzz: 'mom' }).tip, w = r.fire, sug = r2((w[0] * 5 + w[1] * 15 + w[2] * 25) / ((w[0] + w[1] + w[2]) || 1));
      f.push({ s: 0, kind: 'fuzz', r, t: `service ${s}: poor ${r.fz.service.poor}, good ${r.fz.service.good}, excellent ${r.fz.service.excellent} · food ${fd}: rancid ${r.fz.food.rancid}, delicious ${r.fz.food.delicious}`, x: 'Each crisp input becomes a degree in every term.' });
      f.push({ s: 1, kind: 'rules', r, t: `R1 = max(${r.fz.service.poor}, ${r.fz.food.rancid}) = ${w[0]} · R2 = ${w[1]} · R3 = max(${r.fz.service.excellent}, ${r.fz.food.delicious}) = ${w[2]}`, x: 'OR = max; AND would be min.' });
      [0, 1, 2].forEach(k => f.push({ s: 2, kind: 'impl', r, k, t: `R${k + 1} → ${F.RULES[k].then} ${impl === 'prod' ? 'scaled by' : 'clipped at'} ${w[k]}`, x: impl === 'prod' ? 'Larsen: multiply the consequent by the strength.' : 'Mamdani: cap the consequent at the strength.' }));
      f.push({ s: 3, kind: 'agg', r, t: 'Aggregate: μ_out(t) = max over the three shaped consequents', x: 'One output fuzzy set from all rules.' });
      f.push({ s: 4, kind: 'defz', r, mom, t: `centroid ∫tμ/∫μ = ${r.tip} % · mean of maximum = ${mom} %`, x: 'Centroid is the balance point of the purple shape.' });
      f.push({ s: 5, kind: 'surf', r, sug, t: `control curve over service at food ${fd}; Sugeno (5/15/25) at service ${s} gives ${sug} % vs Mamdani ${r.tip} %`, x: 'Smooth everywhere: no threshold jumps.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), r = fr.r;
      if (fr.kind === 'fuzz') {
        panel(ctx, 60, 340, 400, 240, 10, [['poor', F.MF.service.poor, RED], ['good', F.MF.service.good, AMBER], ['excellent', F.MF.service.excellent, GREEN]], s, th, 'service', 'rating');
        panel(ctx, 540, 340, 400, 240, 10, [['rancid', F.MF.food.rancid, RED], ['delicious', F.MF.food.delicious, GREEN]], fd, th, 'food', 'rating');
        head.innerHTML = `<span class="ht-pill">FUZZIFY</span><span class="ht-pill b">service ${s}</span><span class="ht-pill g">food ${fd}</span>`;
      } else if (fr.kind === 'rules') {
        const rows = [['rule', 'IF', 'degrees', 'strength', 'THEN']].concat(F.RULES.map((q, k) => [`R${k + 1}`, q.ifs.map(([a, l]) => `${a} is ${l}`).join(` ${q.op.toUpperCase()} `), q.ifs.map(([a, l]) => r.fz[a][l]).join(', '), `${r.fire[k]}`, `tip is ${q.then}`]));
        plot.table(ctx, 40, 80, rows, { colW: [60, 380, 130, 110, 200], rowH: 56, head: true, size: 15, fill: (a, b) => a && b === 3 ? VCS.rgba(TC[a - 1], 0.1 + 0.5 * r.fire[a - 1]) : null });
        head.innerHTML = `<span class="ht-pill">RULES</span><span class="ht-pill b">OR = max</span><span class="ht-pill g">w = [${r.fire.join(', ')}]</span>`;
      } else if (fr.kind === 'impl') {
        [0, 1, 2].forEach(k => { const x0 = 40 + k * 320, y0 = 330; plot.line(ctx, [[x0, y0], [x0 + 280, y0]], th.axis, 1.5); const fn = F.MF.tip[F.RULES[k].then], p = []; for (let t = 0; t <= 30; t += 0.1) p.push([x0 + t / 30 * 280, y0 - fn(t) * 220]); ctx.save(); ctx.setLineDash([5, 4]); plot.line(ctx, p, SLATE, 1.5); ctx.restore(); if (k <= fr.k) { outShape(ctx, x0, y0, 280, 220, r, th, k); if (impl === 'min') plot.line(ctx, [[x0, y0 - r.fire[k] * 220], [x0 + 280, y0 - r.fire[k] * 220]], RED, 1); } plot.label(ctx, `R${k + 1}: ${F.RULES[k].then} @ ${r.fire[k]}`, x0 + 140, 80, { size: 14, weight: 800, align: 'center', color: k === fr.k ? TC[k] : th.text }); [0, 10, 20, 30].forEach(v => plot.label(ctx, `${v}`, x0 + v / 30 * 280, y0 + 16, { size: 11, align: 'center', color: th.muted })); });
        head.innerHTML = `<span class="ht-pill">IMPLICATION</span><span class="ht-pill b">${impl === 'prod' ? 'scale (Larsen)' : 'clip (min)'}</span><span class="ht-pill g">R${fr.k + 1}</span>`;
      } else if (fr.kind === 'agg' || fr.kind === 'defz') {
        const x0 = 80, y0 = 340, w = 840, h = 250;
        plot.line(ctx, [[x0, y0], [x0 + w, y0]], th.axis, 1.5); [0, 5, 10, 15, 20, 25, 30].forEach(v => plot.label(ctx, `${v} %`, x0 + v / 30 * w, y0 + 18, { size: 11, align: 'center', color: th.muted }));
        tipMFs().forEach(([n, fn, c]) => { const p = []; for (let t = 0; t <= 30; t += 0.1) p.push([x0 + t / 30 * w, y0 - fn(t) * h]); ctx.save(); ctx.setLineDash([5, 4]); plot.line(ctx, p, VCS.rgba(c, 0.7), 1.5); ctx.restore(); });
        outShape(ctx, x0, y0, w, h, r, th, -1);
        if (fr.kind === 'defz') { const cx = x0 + r.tip / 30 * w, mx = x0 + fr.mom / 30 * w; plot.line(ctx, [[cx, y0 + 4], [cx, y0 - h - 10]], RED, 3); plot.label(ctx, `centroid ${r.tip} %`, cx, y0 - h - 18, { size: 15, weight: 800, align: 'center', color: RED, bg: true }); ctx.save(); ctx.setLineDash([6, 4]); plot.line(ctx, [[mx, y0], [mx, y0 - h + 20]], BLUE, 2); ctx.restore(); plot.label(ctx, `MOM ${fr.mom} %`, mx, y0 - h + 12, { size: 13, weight: 800, align: 'center', color: BLUE, bg: true }); }
        head.innerHTML = fr.kind === 'agg' ? '<span class="ht-pill">AGGREGATE</span><span class="ht-pill b">max</span><span class="ht-pill g">one output set</span>' : `<span class="ht-pill">DEFUZZIFY</span><span class="ht-pill b">centroid ${r.tip} %</span><span class="ht-pill g">MOM ${fr.mom} %</span>`;
      } else if (fr.kind === 'surf') {
        const x0 = 80, y0 = 360, w = 840, h = 290; plot.line(ctx, [[x0, y0], [x0 + w, y0]], th.axis, 1.5); plot.line(ctx, [[x0, y0], [x0, y0 - h - 6]], th.axis, 1.5);
        [0, 10, 20, 30].forEach(v => plot.label(ctx, `${v} %`, x0 - 8, y0 - v / 30 * h + 4, { size: 11, align: 'right', color: th.muted })); for (let v = 0; v <= 10; v += 2) plot.label(ctx, `${v}`, x0 + v / 10 * w, y0 + 16, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, 'service', x0 + w, y0 + 32, { size: 12, align: 'right', color: th.muted });
        const pm = [], ps = []; for (let v = 0; v <= 10.001; v += 0.25) { const q = F.mamdani(v, fd, { impl, step: 0.1 }); pm.push([x0 + v / 10 * w, y0 - q.tip / 30 * h]); const ww = q.fire, sg = (ww[0] * 5 + ww[1] * 15 + ww[2] * 25) / ((ww[0] + ww[1] + ww[2]) || 1); ps.push([x0 + v / 10 * w, y0 - sg / 30 * h]); }
        plot.line(ctx, pm, PURPLE, 3.5); ctx.save(); ctx.setLineDash([6, 4]); plot.line(ctx, ps, GREEN, 2.5); ctx.restore();
        plot.circle(ctx, x0 + s / 10 * w, y0 - r.tip / 30 * h, 7, RED, { fill: RED });
        plot.label(ctx, 'Mamdani (centroid)', 900, 60, { size: 13, weight: 800, align: 'right', color: PURPLE }); plot.label(ctx, 'Sugeno 5/15/25', 900, 82, { size: 13, weight: 800, align: 'right', color: GREEN });
        head.innerHTML = `<span class="ht-pill">CONTROL CURVE</span><span class="ht-pill b">food ${fd}</span><span class="ht-pill g">tip ${r.tip} %</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'service', 0, 10, 0.5, s, v => { s = Math.round(v * 2) / 2; kit.setFrames(build(), true); }, v => (Math.round(v * 2) / 2).toFixed(1));
    kit.slider(ctrl, 'food', 0, 10, 0.5, fd, v => { fd = Math.round(v * 2) / 2; kit.setFrames(build(), true); }, v => (Math.round(v * 2) / 2).toFixed(1));
    kit.slider(ctrl, 'implication', 0, 1, 1, 0, v => { impl = Math.round(v) ? 'prod' : 'min'; kit.setFrames(build(), true); }, v => Math.round(v) ? 'product (Larsen)' : 'min (clip)');
    return { frames: build(), render };
  });
})();
