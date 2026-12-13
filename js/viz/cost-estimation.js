/* VisualCS simulation — cost estimation: function-point counting, value adjustment, COCOMO effort curves and cost drivers, expert PERT estimates with Delphi rounds, inverse-variance combination and the final price (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cost-estimation', function (kit) {
    const K = VCS.cost, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Estimating a project with function points, COCOMO and expert judgement, then combining them');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const MC = { organic: GREEN, 'semi-detached': AMBER, embedded: RED };
    let scale = 1, mode = 'organic', P;
    function build() {
      P = K.pipelineEst(scale, mode);
      return [
        { s: 0, ph: 'fp', t: `Unadjusted function points: ${P.F.ufp}`, x: 'Count each function type at three complexities and multiply by the standard weights. This measures what the system does, not how it is coded.' },
        { s: 1, ph: 'vaf', t: `Adjusted: ${P.F.fp} FP ≈ ${P.kloc} KLOC`, x: 'Fourteen general system characteristics (0–5 each) give VAF = 0.65 + 0.01 × total, between 0.65 and 1.35. At 53 lines of Java per FP this becomes KLOC.' },
        { s: 2, ph: 'cocomo', t: `COCOMO (${mode}): ${P.Co.E} PM basic, ${P.Co.Ei} PM with cost drivers`, x: 'Effort E = a·KLOCᵇ grows faster than size (b > 1). Cost drivers multiply the nominal effort: high reliability and complexity raise it, strong analysts and tools lower it.' },
        { s: 3, ph: 'experts', t: 'Expert three-point estimates and Delphi', x: 'Each expert gives optimistic, most likely and pessimistic effort; PERT gives a mean and spread. Delphi rounds share the estimates anonymously until they converge.' },
        { s: 4, ph: 'combine', t: `Combined: ${P.Cb.E} PM (90% ${P.Cb.lo}–${P.Cb.hi})`, x: 'Each estimate is weighted by the inverse of its variance, so the more certain one counts more. The combined curve is narrower than both inputs.' },
        { s: 5, ph: 'price', t: `Price ≈ ${P.cost.toLocaleString('en')}`, x: 'Effort × cost per person-month gives the price; schedule D = 2.5·E^0.38 and staff = E/D give the team plan. Quote the range, not just the point.', end: true }
      ];
    }
    function bell(ctx, mu, sd, X, Y, col, peak, label) {
      ctx.save(); ctx.beginPath(); for (let x = mu - 4 * sd; x <= mu + 4 * sd; x += sd / 20) { const y = Math.exp(-0.5 * ((x - mu) / sd) ** 2); const px = X(x), py = Y(y * peak); x === mu - 4 * sd ? ctx.moveTo(px, py) : ctx.lineTo(px, py); } ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.stroke(); ctx.lineTo(X(mu + 4 * sd), Y(0)); ctx.lineTo(X(mu - 4 * sd), Y(0)); ctx.closePath(); ctx.fillStyle = VCS.rgba(col, 0.12); ctx.fill(); ctx.restore();
      plot.label(ctx, label, X(mu), Y(peak) - 8, { size: 11, weight: 800, align: 'center', color: col });
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), F = P.F;
      head.innerHTML = `<span class="ht-pill">${F.ufp} UFP → ${F.fp} FP</span><span class="ht-pill b">${P.kloc} KLOC</span><span class="ht-pill">COCOMO ${P.Co.Ei} PM · experts ${P.Cb.exp} PM</span><span class="ht-pill g">combined ${P.Cb.E} PM</span>`;
      if (fr.ph === 'fp') {
        ['type', 'simple', 'average', 'complex', 'subtotal'].forEach((h, k) => plot.label(ctx, h, [30, 330, 460, 590, 720][k], 30, { size: 12, weight: 800, color: th.muted }));
        const n = Math.ceil(t * F.rows.length), mx = Math.max(...F.rows.map(r => r.sub));
        F.rows.slice(0, n).forEach((r, k) => {
          const y = 66 + k * 58; plot.label(ctx, `${r.id} — ${r.nm}`, 30, y, { size: 13, weight: 800 });
          r.n.forEach((c, j) => plot.label(ctx, `${c} × ${r.w[j]}`, [330, 460, 590][j], y, { size: 13, mono: true }));
          ctx.fillStyle = VCS.rgba(BLUE, 0.5); ctx.fillRect(720, y - 14, 200 * r.sub / mx, 20); plot.label(ctx, String(r.sub), 726 + 200 * r.sub / mx, y + 2, { size: 13, weight: 800, mono: true });
        });
        if (t > 0.95) plot.label(ctx, `UFP = ${F.rows.map(r => r.sub).join(' + ')} = ${F.ufp}`, 30, 375, { size: 15, weight: 800, color: PURPLE });
        calc.textContent = 'weights are the IFPUG standard: e.g. an average external input counts 4, an average internal file 10';
        return;
      }
      if (fr.ph === 'vaf') {
        const g = K.GSC.map(x => Math.min(5, Math.round(x[1] * scale))), n = Math.ceil(t * g.length);
        K.GSC.slice(0, n).forEach(([nm], k) => { const y = 22 + k * 25; plot.label(ctx, nm, 30, y + 12, { size: 11 }); for (let q = 0; q < 5; q++) { ctx.fillStyle = q < g[k] ? VCS.rgba(AMBER, 0.7) : VCS.rgba(GREY, 0.15); ctx.fillRect(230 + q * 26, y, 22, 16); } plot.label(ctx, String(g[k]), 370, y + 12, { size: 11, weight: 800, mono: true }); });
        const X0 = 470, W = 480, vx = v => X0 + (v - 0.65) / 0.7 * W;
        plot.label(ctx, 'value adjustment factor', X0, 60, { size: 13, weight: 800 });
        ctx.fillStyle = VCS.rgba(GREY, 0.2); ctx.fillRect(X0, 76, W, 24); ctx.fillStyle = VCS.rgba(PURPLE, 0.55); ctx.fillRect(X0, 76, vx(F.vaf) - X0, 24);
        ['0.65', '1.00', '1.35'].forEach((l, k) => plot.label(ctx, l, X0 + k * W / 2, 118, { size: 11, align: 'center', color: th.muted }));
        plot.label(ctx, `Σ = ${F.tdi} → VAF = 0.65 + 0.01 × ${F.tdi} = ${F.vaf}`, X0, 150, { size: 14, weight: 800, mono: true });
        plot.label(ctx, `FP = ${F.ufp} × ${F.vaf} = ${F.fp}`, X0, 190, { size: 16, weight: 800, mono: true, color: BLUE });
        plot.label(ctx, `KLOC = ${F.fp} × ${K.LOC_PER_FP} ÷ 1000 = ${P.kloc}`, X0, 230, { size: 16, weight: 800, mono: true, color: GREEN });
        calc.textContent = 'move the slider to make the system more or less demanding: the same features can be ±35% more work';
        return;
      }
      if (fr.ph === 'cocomo') {
        const X0 = 60, Y0 = 360, W = 520, H = 320, kmax = 40, emax = 180, X = k => X0 + k / kmax * W, Y = e => Y0 - e / emax * H;
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, Y0 - H]], th.axis, 1);
        for (let k = 0; k <= kmax; k += 10) plot.label(ctx, String(k), X(k), Y0 + 16, { size: 10, align: 'center', color: th.muted });
        for (let e = 0; e <= emax; e += 60) plot.label(ctx, String(e), X0 - 6, Y(e) + 4, { size: 10, align: 'right', color: th.muted });
        plot.label(ctx, 'KLOC', X0 + W, Y0 + 32, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, 'person-months', X0, Y0 - H - 8, { size: 11, color: th.muted });
        Object.entries(K.MODES).forEach(([m, [a, b]]) => { const pts = []; for (let k = 0; k <= kmax * Math.min(1, t * 1.2); k += 0.5) pts.push([X(k), Y(a * Math.pow(k, b))]); plot.line(ctx, pts, MC[m], m === mode ? 3 : 1.5); plot.label(ctx, m, X(kmax) - 4, Y(a * Math.pow(kmax, b)) - 6, { size: 11, weight: 800, align: 'right', color: MC[m] }); });
        ctx.save(); ctx.fillStyle = MC[mode]; ctx.beginPath(); ctx.arc(X(P.kloc), Y(P.Co.E), 6, 0, 7); ctx.fill(); ctx.restore();
        plot.label(ctx, `${P.kloc} KLOC → ${P.Co.E} PM`, X(P.kloc) + 10, Y(P.Co.E) + 4, { size: 12, weight: 800 });
        const x2 = 640; plot.label(ctx, 'cost drivers (EAF)', x2, 30, { size: 13, weight: 800 });
        K.DRIVERS.forEach(([nm, lv, v], k) => { const y = 56 + k * 40; plot.label(ctx, `${nm.split(' ')[0]} ${lv}`, x2, y, { size: 11 }); const w = (v - 0.7) / 0.6 * 200; ctx.fillStyle = VCS.rgba(v > 1 ? RED : v < 1 ? GREEN : GREY, 0.55); ctx.fillRect(x2, y + 6, w, 14); plot.label(ctx, v.toFixed(2), x2 + w + 6, y + 18, { size: 11, weight: 800, mono: true }); });
        plot.label(ctx, `EAF = ${P.Co.eaf} → ${P.Co.Ei} PM`, x2, 312, { size: 14, weight: 800, color: PURPLE });
        plot.label(ctx, `D = ${P.Co.Di} months, ${P.Co.staffI} people`, x2, 338, { size: 13, weight: 800 });
        calc.textContent = `basic: E = ${K.MODES[mode][0]} × ${P.kloc}^${K.MODES[mode][1]} = ${P.Co.E} PM, D = ${P.Co.D} months`;
        return;
      }
      if (fr.ph === 'experts') {
        const X0 = 60, W = 560, lo = 10, hi = 65, X = v => X0 + (v - lo) / (hi - lo) * W;
        K.EXPERTS.forEach((e, k) => {
          if (t * 3 < k) return; const [nm, o, m, p] = e, pe = K.pert(e), y = 70 + k * 90;
          plot.label(ctx, nm, X0, y - 34, { size: 12, weight: 800 });
          ctx.save(); ctx.beginPath(); ctx.moveTo(X(o), y + 20); ctx.lineTo(X(m), y - 24); ctx.lineTo(X(p), y + 20); ctx.closePath(); ctx.fillStyle = VCS.rgba(AMBER, 0.2); ctx.fill(); ctx.strokeStyle = AMBER; ctx.stroke(); ctx.restore();
          [[o, 'O'], [m, 'M'], [p, 'P']].forEach(([v, l]) => plot.label(ctx, `${l} ${v}`, X(v), y + 36, { size: 10, align: 'center', mono: true }));
          plot.line(ctx, [[X(pe.mean), y - 28], [X(pe.mean), y + 22]], PURPLE, 2.4); plot.label(ctx, `μ ${pe.mean.toFixed(1)} σ ${pe.sd.toFixed(1)}`, X(pe.mean) + 6, y - 18, { size: 11, weight: 800, color: PURPLE });
        });
        const D = K.delphi(), x2 = 700, Y = v => 340 - (v - 25) / 15 * 260;
        plot.label(ctx, 'Delphi rounds', x2, 30, { size: 13, weight: 800 });
        const rounds = Math.max(1, Math.ceil(t * D.length));
        for (let e = 0; e < 3; e++) { const pts = D.slice(0, rounds).map((r, q) => [x2 + q * 85, Y(r[e])]); plot.line(ctx, pts, [BLUE, RED, GREEN][e], 2); pts.forEach(([x, y]) => { ctx.save(); ctx.fillStyle = [BLUE, RED, GREEN][e]; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); ctx.restore(); }); }
        D.forEach((_, q) => plot.label(ctx, `R${q}`, x2 + q * 85, 365, { size: 11, align: 'center', color: th.muted }));
        calc.textContent = `Delphi: ${D.slice(0, rounds).map(r => r.map(x => x.toFixed(1)).join('/')).join(' → ')}`;
        return;
      }
      if (fr.ph === 'combine') {
        const Cb = P.Cb, lo = Math.min(Cb.exp, Cb.alg) - 3.5 * Math.max(Cb.sdAlg, Cb.sdExp) / 2, hi = Math.max(Cb.exp, Cb.alg) + 3 * Cb.sdAlg, X0 = 50, W = 900, X = v => X0 + (v - lo) / (hi - lo) * W, Y = v => 350 - v * 280;
        plot.line(ctx, [[X0, 350], [X0 + W, 350]], th.axis, 1); for (let v = Math.ceil(lo / 10) * 10; v <= hi; v += 10) plot.label(ctx, String(v), X(v), 368, { size: 10, align: 'center', color: th.muted });
        const pk = s => Math.min(1, Cb.sd / s);
        bell(ctx, Cb.alg, Cb.sdAlg, X, Y, BLUE, pk(Cb.sdAlg), `COCOMO ${Cb.alg} ± ${Cb.sdAlg}`);
        if (t > 0.3) bell(ctx, Cb.exp, Cb.sdExp, X, Y, AMBER, pk(Cb.sdExp), `experts ${Cb.exp} ± ${Cb.sdExp}`);
        if (t > 0.65) { bell(ctx, Cb.E, Cb.sd, X, Y, GREEN, 1, `combined ${Cb.E} ± ${Cb.sd}`); ctx.fillStyle = VCS.rgba(GREEN, 0.15); ctx.fillRect(X(Cb.lo), 60, X(Cb.hi) - X(Cb.lo), 290); plot.label(ctx, `90%: ${Cb.lo}–${Cb.hi}`, X(Cb.E), 386, { size: 12, weight: 800, align: 'center', color: GREEN }); }
        calc.textContent = `w(COCOMO) = σₑ² ÷ (σₐ² + σₑ²) = ${Cb.sdExp}² ÷ (${Cb.sdAlg}² + ${Cb.sdExp}²) = ${Cb.wA} → E = ${Cb.wA} × ${Cb.alg} + ${(1 - Cb.wA).toFixed(3)} × ${Cb.exp} = ${Cb.E}`;
        return;
      }
      const Cb = P.Cb, D = 2.5 * Math.pow(Cb.E, 0.38), staff = Cb.E / D, lines = [['Effort', `${Cb.E} person-months (90%: ${Cb.lo}–${Cb.hi})`, GREEN], ['Schedule', `D = 2.5 × ${Cb.E}^0.38 = ${D.toFixed(1)} months`, BLUE], ['Team', `${Cb.E} ÷ ${D.toFixed(1)} = ${staff.toFixed(1)} people on average`, PURPLE], ['Price', `${Cb.E} × ${K.RATE.toLocaleString('en')} = ${P.cost.toLocaleString('en')}`, AMBER], ['Range', `${Math.round(Cb.lo * K.RATE).toLocaleString('en')} – ${Math.round(Cb.hi * K.RATE).toLocaleString('en')}`, RED]];
      lines.slice(0, Math.ceil(t * lines.length)).forEach(([a, b, col], k) => { const y = 60 + k * 64; ctx.fillStyle = VCS.rgba(col, 0.1); ctx.fillRect(30, y - 30, 940, 48); plot.label(ctx, a, 50, y, { size: 16, weight: 800, color: col }); plot.label(ctx, b, 220, y, { size: 16, mono: true, weight: 700 }); });
      calc.textContent = 'quote the range with contingency; re-estimate as requirements firm up (the cone of uncertainty narrows)';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1500, tt => draw(i, fr, tt)); }
    Object.keys(K.MODES).forEach(m => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, m); b.addEventListener('click', () => { mode = m; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    kit.slider(ctrl, 'system demands', 0.5, 1.5, 0.1, scale, v => { scale = v; kit.setFrames(build(), true); }, v => '×' + v.toFixed(1));
    return { frames: build(), render };
  });
})();
