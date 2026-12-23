/* VisualCS simulation — Fitts' law and KLM: a pointing target with distance and width sliders showing ID and MT, a least-squares fit of MT against ID from an experiment, an edge target with effectively infinite width, and KLM operator timelines for three ways of renaming a file (all computed by VCS.fitts) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('fitts-law-klm', function (kit) {
    const F = VCS.fitts, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Fitts’ law and the Keystroke-Level Model');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const OC = { K: BLUE, B: GREEN, P: AMBER, H: RED, M: PURPLE };
    let D = 300, W = 20;
    function build() {
      const fr = [
        { s: 1, ph: 'target', t: `D = ${D} px, W = ${W} px → ID = ${F.ID(D, W).toFixed(2)} bits, MT = ${F.MT(D, W).toFixed(0)} ms`, x: 'The index of difficulty depends only on the ratio D/W. Halving the distance or doubling the width removes about one bit, roughly 150 ms with these constants.' },
        { s: 2, ph: 'fit', t: 'Fitting a and b from a pointing experiment', x: 'Eight distance–width conditions are plotted as movement time against ID. The least-squares line gives the intercept a and slope b, and 1/b is the throughput in bits per second.' },
        { s: 3, ph: 'edge', t: 'Edge targets: the cursor stops, so width is effectively infinite', x: `A menu bar at the top edge cannot be overshot, so its effective width along the motion is huge. A 20 px item floating 2 px below the edge must be hit precisely: ${F.MT(D, W).toFixed(0)} ms versus about ${F.MT(D, 400).toFixed(0)} ms at the edge.` }
      ];
      F.METHODS.forEach(([name, seq, why], q) => fr.push({ s: 4, ph: 'klm', q, t: `KLM: ${name} = ${F.klm(seq).t.toFixed(2)} s`, x: why + (q === 1 ? ' With no homing and no pointing, it takes less than half the time of the mouse method.' : ''), end: q === F.METHODS.length - 1 }));
      return fr;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">ID ${F.ID(D, W).toFixed(2)} bits</span><span class="ht-pill b">MT ${F.MT(D, W).toFixed(0)} ms</span><span class="ht-pill g">throughput ${F.throughput(D, W).toFixed(1)} bit/s</span><span class="ht-pill">mouse ${F.klm(F.METHODS[0][1]).t} s vs keys ${F.klm(F.METHODS[1][1]).t} s</span>`;
      if (fr.ph === 'target') {
        const x0 = 60, y = 150, sc = 0.75, tx = x0 + D * sc;
        plot.circle(ctx, x0, y, 8, BLUE, { fill: BLUE }); plot.label(ctx, 'start', x0, y + 28, { size: 12, align: 'center', color: th.muted });
        ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.75); ctx.fillRect(tx - W * sc / 2, y - 60, W * sc, 120); ctx.restore();
        plot.arrow(ctx, x0 + 12, y, tx - W * sc / 2 - 4, y, AMBER, { w: 2.5 }); plot.label(ctx, `D = ${D}`, (x0 + tx) / 2, y - 12, { size: 13, weight: 800, align: 'center', color: AMBER }); plot.label(ctx, `W = ${W}`, tx, y + 80, { size: 13, weight: 800, align: 'center', color: GREEN });
        const X0 = 60, Y0 = 380, Xs = v => X0 + v * 100, Ys = t => Y0 - (t - 0) * 0.12; plot.line(ctx, [[X0, Y0], [X0 + 820, Y0]], th.axis, 1);
        const pts = []; for (let v = 0; v <= 8; v += 0.1) pts.push([Xs(v), Y0 - 40 - v * 12]); plot.line(ctx, pts, PURPLE, 2);
        plot.point(ctx, Xs(F.ID(D, W)), Y0 - 40 - F.ID(D, W) * 12, 'circle', PURPLE, 7); [0, 2, 4, 6, 8].forEach(v => plot.label(ctx, `${v} bits`, Xs(v), Y0 + 14, { size: 10, align: 'center', color: th.muted }));
        plot.label(ctx, 'MT = 50 + 150·ID', Xs(8), Y0 - 150, { size: 12, align: 'right', color: PURPLE });
        calc.textContent = `ID = log₂(${D}/${W} + 1) = ${F.ID(D, W).toFixed(3)} bits · MT = 50 + 150 × ${F.ID(D, W).toFixed(3)} = ${F.MT(D, W).toFixed(0)} ms`; return;
      }
      if (fr.ph === 'fit') {
        const obs = F.TRIALS.map(([d, w, t]) => [F.ID(d, w), t]), f = F.fit(obs), X0 = 80, Y0 = 350, Xs = v => X0 + v * 100, Ys = t => Y0 - t * 0.25;
        plot.line(ctx, [[X0, Y0], [X0 + 820, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, 40]], th.axis, 1);
        plot.line(ctx, [[Xs(0), Ys(f.a)], [Xs(8.2), Ys(f.a + f.b * 8.2)]], PURPLE, 2.5);
        obs.forEach(([x, t], k) => { plot.point(ctx, Xs(x), Ys(t), 'circle', BLUE, 6); plot.label(ctx, `${F.TRIALS[k][0]}/${F.TRIALS[k][1]}`, Xs(x) + 8, Ys(t) + 14, { size: 10, color: th.muted }); });
        [0, 2, 4, 6, 8].forEach(v => plot.label(ctx, String(v), Xs(v), Y0 + 16, { size: 11, align: 'center', color: th.muted })); [200, 600, 1000].forEach(t => plot.label(ctx, String(t), X0 - 6, Ys(t) + 4, { size: 11, align: 'right', color: th.muted }));
        plot.label(ctx, 'ID (bits)', Xs(4), Y0 + 34, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, `MT = ${f.a.toFixed(1)} + ${f.b.toFixed(1)}·ID`, Xs(1), 60, { size: 15, weight: 800, mono: true, color: PURPLE }); plot.label(ctx, `throughput ≈ 1/b = ${(1000 / f.b).toFixed(2)} bits/s`, Xs(1), 86, { size: 13, color: PURPLE });
        calc.textContent = 'trials (D/W → ms): ' + F.TRIALS.map(([d, w, t]) => `${d}/${w} → ${t}`).join(', '); return;
      }
      if (fr.ph === 'edge') {
        ctx.save(); ctx.strokeStyle = th.text; ctx.lineWidth = 2; ctx.strokeRect(40, 40, 600, 330); ctx.fillStyle = VCS.rgba(GREEN, 0.3); ctx.fillRect(40, 40, 600, 24); ctx.fillStyle = VCS.rgba(AMBER, 0.35); ctx.fillRect(250, 66, 120, 20); ctx.restore();
        plot.label(ctx, 'menu bar on the edge — cursor stops here', 340, 57, { size: 12, weight: 800, align: 'center', color: GREEN }); plot.label(ctx, 'floating item', 310, 81, { size: 11, align: 'center' });
        plot.arrow(ctx, 330, 330, 330, 46, GREEN, { w: 2.5 }); plot.arrow(ctx, 360, 330, 340, 90, AMBER, { w: 2, dash: [5, 4] }); plot.circle(ctx, 345, 335, 6, BLUE, { fill: BLUE });
        [['floating item (W = ' + W + ')', F.MT(D, W), AMBER], ['edge target (W ≈ 400)', F.MT(D, 400), GREEN]].forEach(([lab, t, c0], q) => { ctx.save(); ctx.fillStyle = VCS.rgba(c0, 0.8); ctx.fillRect(680, 120 + q * 70, t * 0.4, 34); ctx.restore(); plot.label(ctx, `${lab}: ${t.toFixed(0)} ms`, 680, 112 + q * 70, { size: 12.5, weight: 800, color: c0 }); });
        calc.textContent = `same distance ${D} px: ID ${F.ID(D, W).toFixed(2)} vs ${F.ID(D, 400).toFixed(2)} bits — throwing the cursor at the edge cannot overshoot`; return;
      }
      const [name, seq] = F.METHODS[fr.q], r = F.klm(seq), S = 100, x0 = 60;
      F.METHODS.forEach(([nm, sq], q) => { const rr = F.klm(sq), y = 70 + q * 95; let x = x0; plot.label(ctx, `${nm} — ${rr.t.toFixed(2)} s`, x0, y - 10, { size: 13, weight: 800, color: q === fr.q ? th.text : th.muted }); rr.ops.forEach(o => { const w = F.OPS[o] * S; ctx.save(); ctx.fillStyle = VCS.rgba(OC[o], q === fr.q ? 0.85 : 0.3); ctx.fillRect(x, y, w - 1, 36); ctx.restore(); if (w > 14) plot.label(ctx, o, x + w / 2, y + 23, { size: 12, weight: 800, align: 'center', color: '#fff' }); x += w; }); });
      Object.keys(OC).forEach((o, q) => { ctx.save(); ctx.fillStyle = OC[o]; ctx.fillRect(60 + q * 180, 360, 14, 14); ctx.restore(); plot.label(ctx, `${o} ${F.OPS[o]} s`, 80 + q * 180, 372, { size: 12 }); });
      calc.textContent = `${name}: ${Object.entries(r.counts).map(([o, c]) => `${c}×${o}`).join(' + ')} = ${r.t.toFixed(2)} s`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'distance D (px)', 40, 1000, 20, D, v => { D = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'width W (px)', 4, 120, 2, W, v => { W = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
