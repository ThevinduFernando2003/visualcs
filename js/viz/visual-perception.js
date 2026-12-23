/* VisualCS simulation — visual perception: popout search by hue and by shape versus conjunction search with a reaction-time model, Stevens' power law (perceived vs physical ratio for length, area, brightness, saturation), Weber's law with framed bars, and Gestalt groupings (all computed by VCS.percept) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('visual-perception', function (kit) {
    const P = VCS.percept, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Preattentive search, Stevens, Weber and Gestalt');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let n = 24, ratio = 2;
    function build() {
      return [
        { s: 1, ph: 'hue', t: `Popout by hue: ${n} items`, x: `The red circle is the only red item, so it is found in parallel — about ${P.rt(n, 'hue')} ms in the model, whatever the number of items.` },
        { s: 2, ph: 'shape', t: `Popout by shape: ${n} items`, x: 'Now every item is red and the target is the only circle among squares. Shape is also preattentive, so the target still pops out (a little more weakly than hue).' },
        { s: 3, ph: 'conjunction', t: `Conjunction search: ${n} items`, x: `The target is a red circle among red squares and blue circles. No single feature is unique, so attention visits items one by one: about ${P.rt(n, 'conjunction')} ms in the model.` },
        { s: 4, ph: 'rt', t: 'Search time against number of items', x: 'Popout lines are flat (parallel search). The conjunction line rises by 12.5 ms per item when the target is present (on average half the items are checked) and 25 ms per item when it is absent (all are checked).' },
        { s: 5, ph: 'stevens', t: `Stevens’ power law: physical ratio ${ratio}`, x: `Perceived = physical^a. For a ratio of ${ratio}, length looks ${P.perceivedRatio(ratio, 1).toFixed(2)}×, area ${P.perceivedRatio(ratio, 0.7).toFixed(2)}×, brightness ${P.perceivedRatio(ratio, 0.5).toFixed(2)}× and saturation ${P.perceivedRatio(ratio, 1.7).toFixed(2)}×.` },
        { s: 6, ph: 'weber', t: 'Weber’s law: frames turn a hard comparison into an easy one', x: 'Bars of 90 and 94 differ by 4.4% of their length — near the noticeable limit. Framed in a box of 100, the unfilled parts are 10 and 6: a 67% difference, easy to see.' },
        { s: 7, ph: 'gestalt', t: 'Gestalt grouping', x: 'The same twelve dots group differently by proximity, similarity, enclosure and connectedness. Connectedness beats proximity: joined dots are read as one group even when they are far apart.', end: true }
      ];
    }
    function mark(ctx, x, y, it, r = 9) { const c = it.hue === 'red' ? RED : BLUE; if (it.shape === 'circle') plot.circle(ctx, x, y, r, c, { fill: c }); else { ctx.save(); ctx.fillStyle = c; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore(); } }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">n = ${n}</span><span class="ht-pill g">popout ${P.rt(n, 'hue')} ms</span><span class="ht-pill">conjunction ${P.rt(n, 'conjunction')} ms</span><span class="ht-pill b">area ×${ratio} looks ×${P.perceivedRatio(ratio, 0.7).toFixed(2)}</span>`;
      if (['hue', 'shape', 'conjunction'].includes(fr.ph)) {
        const S = P.scene(n, fr.ph); ctx.save(); ctx.strokeStyle = th.axis; ctx.strokeRect(20, 20, 640, 360); ctx.restore();
        S.items.forEach(it => mark(ctx, 40 + it.x * 600, 40 + it.y * 320, it));
        const tg = S.items[0]; if (i === 2 || fr.ph !== 'conjunction') plot.circle(ctx, 40 + tg.x * 600, 40 + tg.y * 320, 17, AMBER, { lw: 2.5, dash: [4, 3] });
        plot.label(ctx, fr.ph === 'conjunction' ? 'target: red ● — shares hue with ■ and shape with blue ●' : fr.ph === 'hue' ? 'target: the only red item' : 'target: the only circle', 690, 60, { size: 13, weight: 800 });
        plot.label(ctx, fr.ph === 'conjunction' ? 'serial, self-terminating search' : 'parallel, preattentive', 690, 90, { size: 13, color: fr.ph === 'conjunction' ? RED : GREEN });
        plot.label(ctx, `model time: ${P.rt(n, fr.ph === 'conjunction' ? 'conjunction' : 'hue')} ms`, 690, 130, { size: 16, weight: 800, mono: true, color: PURPLE });
        calc.textContent = fr.ph === 'conjunction' ? `RT = ${P.BASE} + ${P.PER_ITEM} × n/2 = ${P.BASE} + ${P.PER_ITEM} × ${n / 2} = ${P.rt(n, 'conjunction')} ms` : `RT = ${P.BASE} ms, independent of n`; return;
      }
      if (fr.ph === 'rt') {
        const X0 = 80, Y0 = 350, Xs = x => X0 + x * 14, Ys = y => Y0 - (y - 400) * 0.22;
        plot.line(ctx, [[X0, Y0], [X0 + 700, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, 20]], th.axis, 1);
        [10, 20, 30, 40, 50].forEach(v => plot.label(ctx, String(v), Xs(v), Y0 + 16, { size: 11, align: 'center', color: th.muted })); [400, 700, 1000, 1300, 1600].forEach(v => plot.label(ctx, String(v), X0 - 8, Ys(v) + 4, { size: 11, align: 'right', color: th.muted }));
        const ns = [4, 50];
        plot.line(ctx, ns.map(v => [Xs(v), Ys(P.rt(v, 'hue'))]), GREEN, 3); plot.line(ctx, ns.map(v => [Xs(v), Ys(P.rt(v, 'conjunction'))]), RED, 3); plot.line(ctx, ns.map(v => [Xs(v), Ys(P.rt(v, 'conjunction', false))]), RED, 2, [6, 4]);
        plot.point(ctx, Xs(n), Ys(P.rt(n, 'hue')), 'circle', GREEN, 6); plot.point(ctx, Xs(n), Ys(P.rt(n, 'conjunction')), 'circle', RED, 6);
        plot.label(ctx, 'popout (present or absent)', Xs(50) + 8, Ys(P.rt(50, 'hue')) + 4, { size: 12, color: GREEN }); plot.label(ctx, 'conjunction, present', Xs(50) + 8, Ys(P.rt(50, 'conjunction')) + 4, { size: 12, color: RED }); plot.label(ctx, 'absent', Xs(50) + 8, Ys(P.rt(50, 'conjunction', false)) + 4, { size: 12, color: RED });
        plot.label(ctx, 'number of items', Xs(27), Y0 + 36, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'ms', X0 - 8, 24, { size: 12, align: 'right', color: th.muted });
        calc.textContent = `n = ${n}: popout ${P.rt(n, 'hue')} ms · conjunction present ${P.rt(n, 'conjunction')} ms · absent ${P.rt(n, 'conjunction', false)} ms`; return;
      }
      if (fr.ph === 'stevens') {
        const X0 = 70, Y0 = 360, Xs = x => X0 + (x - 1) * 100, Ys = y => Y0 - (y - 1) * 22;
        plot.line(ctx, [[X0, Y0], [X0 + 420, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, 20]], th.axis, 1);
        [1, 2, 3, 4, 5].forEach(v => plot.label(ctx, String(v), Xs(v), Y0 + 16, { size: 11, align: 'center', color: th.muted }));
        const cols = { 'electric shock': GREY, saturation: PURPLE, length: GREEN, area: AMBER, depth: GREY, brightness: BLUE };
        P.STEVENS.filter(s => s[0] !== 'electric shock' && s[0] !== 'depth').forEach(([nm, a]) => { const pts = []; for (let x = 1; x <= 5.001; x += 0.1) { const y = P.perceivedRatio(x, a); if (y <= 16) pts.push([Xs(x), Ys(y)]); } plot.line(ctx, pts, cols[nm], 2.5); const e = pts[pts.length - 1]; plot.label(ctx, `${nm} (a = ${a})`, e[0] + 6, e[1] + 4, { size: 11.5, weight: 800, color: cols[nm] }); });
        plot.line(ctx, [[Xs(ratio), Y0], [Xs(ratio), 30]], th.muted, 1, [4, 4]);
        plot.label(ctx, 'physical ratio', Xs(3), Y0 + 34, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'perceived ratio', X0, 16, { size: 12, color: th.muted });
        const r1 = 26, r2 = r1 * Math.sqrt(ratio);
        plot.circle(ctx, 680, 150, r1, AMBER, { fill: VCS.rgba(AMBER, 0.6) }); plot.circle(ctx, 680 + r1 + r2 + 30, 150, r2, AMBER, { fill: VCS.rgba(AMBER, 0.6) });
        plot.label(ctx, `area ×${ratio} — looks ×${P.perceivedRatio(ratio, 0.7).toFixed(2)}`, 650, 260, { size: 13, weight: 800, color: AMBER });
        ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.7); ctx.fillRect(650, 300, 40, 20); ctx.fillRect(650, 330, 40 * ratio, 20); ctx.restore(); plot.label(ctx, `length ×${ratio} — looks ×${ratio}`, 650 + 40 * ratio + 10, 345, { size: 13, weight: 800, color: GREEN });
        calc.textContent = P.STEVENS.map(([nm, a]) => `${nm}: ${ratio}^${a} = ${P.perceivedRatio(ratio, a).toFixed(2)}`).join(' · '); return;
      }
      if (fr.ph === 'weber') {
        const S = 3.4;
        [[90, 120], [94, 470]].forEach(([v, x]) => { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.75); ctx.fillRect(x, 360 - v * S, 50, v * S); ctx.restore(); plot.label(ctx, String(v), x + 25, 360 - v * S - 8, { size: 13, weight: 800, align: 'center' }); });
        plot.label(ctx, 'unaligned, unframed', 290, 30, { size: 13, weight: 800, align: 'center', color: RED });
        [[90, 650], [94, 800]].forEach(([v, x]) => { ctx.save(); ctx.strokeStyle = th.text; ctx.lineWidth = 1.5; ctx.strokeRect(x, 360 - 100 * S * 0.95, 50, 100 * S * 0.95); ctx.fillStyle = VCS.rgba(BLUE, 0.75); ctx.fillRect(x, 360 - v * S * 0.95, 50, v * S * 0.95); ctx.restore(); plot.label(ctx, `gap ${100 - v}`, x + 25, 360 - 100 * S * 0.95 - 8, { size: 13, weight: 800, align: 'center', color: AMBER }); });
        plot.label(ctx, 'framed: compare the gaps', 760, 30, { size: 13, weight: 800, align: 'center', color: GREEN });
        const w1 = P.weber(90, 94, 0.05), w2 = P.weber(6, 10, 0.05);
        calc.textContent = `bars: ΔI/I = 4/90 = ${w1.f.toFixed(3)} · gaps: 4/6 = ${w2.f.toFixed(2)} — the framed comparison is ${(w2.f / w1.f).toFixed(0)}× easier in relative terms`; return;
      }
      const G = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], gx = [40, 280, 520, 760], titles = ['Proximity', 'Similarity', 'Enclosure', 'Connectedness'];
      titles.forEach((t, q) => plot.label(ctx, t, gx[q] + 90, 40, { size: 14, weight: 800, align: 'center', color: PURPLE }));
      G.forEach(([a, b]) => { plot.circle(ctx, gx[0] + a * 30 + 20, 100 + b * 30, 8, GREY, { fill: GREY }); plot.circle(ctx, gx[0] + a * 30 + 130, 100 + b * 30, 8, GREY, { fill: GREY }); });
      G.concat(G.map(([a, b]) => [a + 3, b])).forEach(([a, b], q) => plot.circle(ctx, gx[1] + a * 30 + 10, 100 + b * 30, 8, a % 2 ? AMBER : BLUE, { fill: a % 2 ? AMBER : BLUE }));
      ctx.save(); ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.strokeRect(gx[2] + 40, 82, 70, 66); ctx.restore(); G.concat(G.map(([a, b]) => [a + 3, b])).forEach(([a, b]) => plot.circle(ctx, gx[2] + a * 30 + 10, 100 + b * 30, 8, GREY, { fill: GREY }));
      const pts = G.concat(G.map(([a, b]) => [a + 3, b])).map(([a, b]) => [gx[3] + a * 30 + 10, 100 + b * 30]); plot.line(ctx, [pts[0], pts[9]], RED, 2.5); plot.line(ctx, [pts[4], pts[11]], RED, 2.5); pts.forEach(p => plot.circle(ctx, p[0], p[1], 8, GREY, { fill: GREY }));
      P.GESTALT.forEach(([nm, d], q) => plot.label(ctx, `${nm}: ${d}`, 40, 210 + q * 22, { size: 12, color: q < 4 ? th.text : th.muted }));
      calc.textContent = 'Same dots, different groups — layout, colour, boundaries and lines each tell the eye what belongs together.';
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'items n', 8, 48, 4, n, v => { n = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'physical ratio', 1, 5, 0.5, ratio, v => { ratio = v; kit.setFrames(build(), true); }, v => '×' + v);
    return { frames: build(), render };
  });
})();
