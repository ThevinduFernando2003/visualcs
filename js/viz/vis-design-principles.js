/* VisualCS simulation — visualisation design principles: Tufte's fuel-economy lie factor, a truncated bar axis with an adjustable baseline, erasing chartjunk step by step while the data-ink ratio climbs, and van Wijk's profit model with an adjustable number of users (all computed by VCS.visdesign) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('vis-design-principles', function (kit) {
    const D = VCS.visdesign, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Lie factor, data-ink ratio and the value of visualisation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const VALS = [38, 50, 55, 47];
    let base = 45, users = 50;
    const STEP_NAMES = ['decorated original', 'erase background fill', 'erase 3D side faces', 'erase border box', 'faint gridlines'];
    function build() {
      const t = D.truncated(50, 55, base), fr = [
        { s: 1, ph: 'fuel', t: 'Tufte’s fuel-economy chart: lie factor 14.8', x: 'Fuel standards rose from 18 to 27.5 miles per gallon, a 53% increase. The lines drawn for them grew from 0.6 to 5.3 inches, a 783% increase. The graphic exaggerates the change 14.8 times.' },
        { s: 2, ph: 'trunc', t: `Truncated axis at ${base}: lie factor ${t.lf.toFixed(1)}`, x: `Profit rose from 50 to 55, a 10% increase. Bars measured from ${base} grow from ${50 - base} to ${55 - base}, a ${(t.eg * 100).toFixed(0)}% increase. Only a zero baseline gives a lie factor of 1.` }
      ];
      D.ERASE.forEach((e, q) => { const r = D.inkRatio(e, q === 4); fr.push({ s: 3, ph: 'ink', q, t: `Data-ink ratio ${r.ratio.toFixed(2)} — ${STEP_NAMES[q]}`, x: q === 0 ? `Only ${r.data} of ${r.total} ink units show data. Everything else can be erased without losing any information.` : `${STEP_NAMES[q]}: the data is untouched, the total ink falls to ${r.total}, and the ratio rises to ${r.ratio.toFixed(2)}.` }); });
      const v = D.vanWijk({ ...D.VW, n: users });
      fr.push({ s: 4, ph: 'vw', t: `Van Wijk: ${users} users → profit ${v.F.toLocaleString('en')}`, x: `Development (Ci) is paid once, learning (Cu) once per user, data preparation (Cs) once per session and exploration (Ce) at every step. The gain is W(ΔK) per session. It breaks even at ${D.breakEven(D.VW)} users.`, end: true });
      return fr;
    }
    function bars(ctx, q, x0, y0, W, H, th) {
      const erased = D.ERASE[q], has = n => !erased.includes(n), bw = 60, gap = (W - VALS.length * bw) / (VALS.length + 1), mx = 60;
      if (has('background fill')) { const g = ctx.createLinearGradient(x0, y0, x0, y0 + H); g.addColorStop(0, VCS.rgba(AMBER, 0.35)); g.addColorStop(1, VCS.rgba(PURPLE, 0.25)); ctx.save(); ctx.fillStyle = g; ctx.fillRect(x0, y0, W, H); ctx.restore(); }
      if (has('border box')) { ctx.save(); ctx.strokeStyle = th.text; ctx.lineWidth = 4; ctx.strokeRect(x0, y0, W, H); ctx.restore(); }
      [15, 30, 45, 60].forEach(v => { const y = y0 + H - v / mx * (H - 20); plot.line(ctx, [[x0, y], [x0 + W, y]], has('heavy gridlines') ? th.text : VCS.rgba(GREY, 0.35), has('heavy gridlines') ? 2.5 : 0.8); plot.label(ctx, String(v), x0 - 6, y + 4, { size: 11, align: 'right', color: th.muted }); });
      VALS.forEach((v, k) => { const x = x0 + gap + k * (bw + gap), h = v / mx * (H - 20), y = y0 + H - h; if (has('3D side faces')) { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.45); ctx.beginPath(); ctx.moveTo(x + bw, y); ctx.lineTo(x + bw + 16, y - 12); ctx.lineTo(x + bw + 16, y + h - 12); ctx.lineTo(x + bw, y + h); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 16, y - 12); ctx.lineTo(x + bw + 16, y - 12); ctx.lineTo(x + bw, y); ctx.closePath(); ctx.fill(); ctx.restore(); } ctx.save(); ctx.fillStyle = BLUE; ctx.fillRect(x, y, bw, h); ctx.restore(); plot.label(ctx, String(v), x + bw / 2, y - (has('3D side faces') ? 16 : 6), { size: 12, weight: 800, align: 'center' }); plot.label(ctx, `Q${k + 1}`, x + bw / 2, y0 + H + 16, { size: 11, align: 'center', color: th.muted }); });
      plot.line(ctx, [[x0, y0 + H], [x0 + W, y0 + H]], th.text, 1.5);
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), f = D.lieFactor(D.FUEL.d0, D.FUEL.d1, D.FUEL.g0, D.FUEL.g1), t = D.truncated(50, 55, base), v = D.vanWijk({ ...D.VW, n: users });
      head.innerHTML = `<span class="ht-pill">fuel LF ${f.lf.toFixed(1)}</span><span class="ht-pill b">truncated LF ${t.lf.toFixed(1)}</span><span class="ht-pill g">ink ${D.inkRatio().ratio.toFixed(2)} → ${D.inkRatio(D.ERASE[4], true).ratio.toFixed(2)}</span><span class="ht-pill">F(${users}) = ${v.F.toLocaleString('en')}</span>`;
      if (fr.ph === 'fuel') {
        const S = 60;
        [[18, 0.6, 1978], [27.5, 5.3, 1985]].forEach(([d, g, yr], q) => { const y = 120 + q * 130; plot.label(ctx, `${yr}: ${d} mpg`, 40, y + 5, { size: 14, weight: 800 }); ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.75); ctx.fillRect(220, y - 10, g * S * 2.2, 20); ctx.restore(); plot.label(ctx, `drawn ${g} in`, 230 + g * S * 2.2, y + 5, { size: 12, mono: true, color: RED }); ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.75); ctx.fillRect(220, y + 22, d * 4, 14); ctx.restore(); plot.label(ctx, 'proportional', 228 + d * 4, y + 34, { size: 11, color: GREEN }); });
        plot.label(ctx, `data effect = (27.5 − 18)/18 = ${f.ed.toFixed(3)}`, 40, 340, { size: 13, mono: true, color: GREEN }); plot.label(ctx, `graphic effect = (5.3 − 0.6)/0.6 = ${f.eg.toFixed(3)}`, 40, 362, { size: 13, mono: true, color: RED }); plot.label(ctx, `lie factor = ${f.lf.toFixed(1)}`, 560, 362, { size: 18, weight: 800, mono: true, color: PURPLE });
        calc.textContent = 'lie factor = effect shown in the graphic / effect in the data; acceptable range 0.95 – 1.05'; return;
      }
      if (fr.ph === 'trunc') {
        const H = 300, y0 = 50;
        [[0, 60, 'zero baseline'], [base, 520, `baseline ${base}`]].forEach(([b, x0, title]) => { const sc = H / (60 - b); plot.label(ctx, title, x0 + 120, 30, { size: 14, weight: 800, align: 'center', color: b ? RED : GREEN }); [50, 55].forEach((val, k) => { const h = (val - b) * sc, x = x0 + 40 + k * 120; ctx.save(); ctx.fillStyle = VCS.rgba(b ? RED : GREEN, 0.7); ctx.fillRect(x, y0 + H - h, 80, h); ctx.restore(); plot.label(ctx, String(val), x + 40, y0 + H - h - 8, { size: 13, weight: 800, align: 'center' }); }); plot.line(ctx, [[x0 + 20, y0 + H], [x0 + 300, y0 + H]], th.text, 1.5); plot.label(ctx, String(b), x0 + 14, y0 + H + 4, { size: 11, align: 'right', color: th.muted }); });
        calc.textContent = `data: (55 − 50)/50 = ${(t.ed * 100).toFixed(0)}% · graphic: (${55 - base} − ${50 - base})/${50 - base} = ${(t.eg * 100).toFixed(0)}% · lie factor = ${t.lf.toFixed(2)}`; return;
      }
      if (fr.ph === 'ink') {
        bars(ctx, fr.q, 70, 40, 480, 300, th); const r = D.inkRatio(D.ERASE[fr.q], fr.q === 4);
        const rows = [['element', 'ink', 'kind'], ...D.INK.map(e => [e[0] === 'heavy gridlines' && fr.q === 4 ? 'faint gridlines' : e[0], D.ERASE[fr.q].includes(e[0]) ? (e[0] === 'heavy gridlines' ? '4' : '—') : String(e[1]), e[2]])];
        plot.table(ctx, 610, 30, rows, { colW: [150, 50, 80], rowH: 28, head: true, size: 12, mono: true, fill: (rr, k) => (rr && rows[rr][1] === '—' ? VCS.rgba(GREY, 0.18) : rr && D.INK[rr - 1][2] === 'data' ? VCS.rgba(BLUE, 0.15) : null), color: (rr) => (rr && rows[rr][1] === '—' ? GREY : null) });
        plot.label(ctx, `data-ink ratio = ${r.data} / ${r.total} = ${r.ratio.toFixed(2)}`, 610, 310, { size: 15, weight: 800, mono: true, color: PURPLE });
        calc.textContent = D.ERASE.map((e, q) => `${STEP_NAMES[q]}: ${D.inkRatio(e, q === 4).ratio.toFixed(2)}`).join(' → '); return;
      }
      const X0 = 80, Y0 = 330, ns = []; for (let k = 0; k <= 100; k += 2) ns.push(k); const Fs = ns.map(k => D.vanWijk({ ...D.VW, n: k }).F), lo = Math.min(...Fs), hi = Math.max(...Fs), Xs = k => X0 + k * 5.4, Ys = F0 => Y0 - (F0 - lo) / (hi - lo) * 280;
      plot.line(ctx, [[X0, Ys(0)], [X0 + 540, Ys(0)]], th.axis, 1.5); plot.line(ctx, [[X0, Y0], [X0, 40]], th.axis, 1);
      plot.line(ctx, ns.map((k, q) => [Xs(k), Ys(Fs[q])]), PURPLE, 3); plot.point(ctx, Xs(users), Ys(v.F), 'circle', v.F >= 0 ? GREEN : RED, 7);
      const be = D.breakEven(D.VW); plot.line(ctx, [[Xs(be), Y0], [Xs(be), 40]], AMBER, 1.5, [5, 4]); plot.label(ctx, `break-even n = ${be}`, Xs(be) + 6, 56, { size: 12, color: AMBER });
      [0, 25, 50, 75, 100].forEach(k => plot.label(ctx, String(k), Xs(k), Y0 + 16, { size: 11, align: 'center', color: th.muted })); plot.label(ctx, 'users n', Xs(50), Y0 + 36, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'profit F', X0 - 6, 36, { size: 12, align: 'right', color: th.muted });
      const p = D.VW, rows = [['term', 'value', 'total'], ['Ci (once)', String(p.Ci), String(p.Ci)], ['Cu (per user)', String(p.Cu), String(users * p.Cu)], ['Cs (per session)', String(p.Cs), String(users * p.m * p.Cs)], ['Ce (per step)', String(p.Ce), String(users * p.m * p.k * p.Ce)], ['W (per session)', String(p.W), String(v.G)], ['F = G − C', '', String(v.F)]];
      plot.table(ctx, 680, 40, rows, { colW: [130, 60, 90], rowH: 30, head: true, size: 12, mono: true, fill: (r) => (r === 6 ? VCS.rgba(v.F >= 0 ? GREEN : RED, 0.2) : r === 5 ? VCS.rgba(GREEN, 0.08) : null) });
      plot.label(ctx, `m = ${p.m} sessions per user, k = ${p.k} steps per session`, 680, 280, { size: 12, color: th.muted });
      calc.textContent = `F = n·m·(W − Cs − k·Ce) − Ci − n·Cu = ${users}·${p.m}·(${p.W} − ${p.Cs} − ${p.k}·${p.Ce}) − ${p.Ci} − ${users}·${p.Cu} = ${v.F}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'axis baseline', 0, 49, 1, base, v => { base = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'users n', 1, 100, 1, users, v => { users = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
