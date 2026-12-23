/* VisualCS simulation — ethics foundations: the four layers from values to law, intrinsic vs extrinsic values, eight acts placed on the legal–ethical quadrant, ethics–morals clashes, and a situational-pressure curve (all from VCS.ethfound) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('ethics-foundations', function (kit) {
    const E = VCS.ethfound, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Values, morality, ethics and law');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let P = 5;
    function build() {
      const f = [{ s: 1, ph: 'layers', t: 'Four layers: values → morality → ethics → law', x: 'Values are what we care about; morality is society’s shared rules; ethics reasons about those rules and is codified by professions; law is the part an authority enforces.' },
        { s: 1, ph: 'values', t: 'Intrinsic values are ends; extrinsic values are means', x: 'Honesty or courage are worth having for their own sake. Wealth, fitness or teamwork matter because they help us reach other ends.' }];
      E.ACTS.forEach((a, k) => f.push({ s: 2, ph: 'quad', k, t: `${a[0]} → ${E.quadrant(a[1], a[2])}`, x: a[3] }));
      f.push({ s: 3, ph: 'clash', t: 'When the group’s code and personal morals disagree', x: 'Omertà follows the Mafia’s code but is immoral. A lawyer betraying a client’s confidence may be moral but breaks the profession’s code. Engineers face the same tension between loyalty and conscience.' });
      f.push({ s: 4, ph: 'pressure', t: `Situational pressure ${P}/10 → ${(E.situational(P) * 100).toFixed(0)}% would cut a corner`, x: 'Situationalism says that under enough pressure even outwardly ethical people do wrong. Codes, training and safeguards lower the pressure, which is why engineers study ethics.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), cnt = E.counts();
      head.innerHTML = `<span class="ht-pill">${cnt.map(([q, n]) => n).join(' · ')} acts per quadrant</span><span class="ht-pill b">${E.VALUES.filter(v => v[1]).length} intrinsic values</span><span class="ht-pill g">pressure ${P}</span>`;
      if (fr.ph === 'layers') {
        const cols = [GREEN, BLUE, PURPLE, RED];
        E.LAYERS.forEach(([n, d, ex], k) => { const w = 900 - k * 140, x = 500 - w / 2, y = 300 - k * 80; ctx.save(); ctx.fillStyle = VCS.rgba(cols[k], 0.18); ctx.strokeStyle = cols[k]; ctx.fillRect(x, y, w, 66); ctx.strokeRect(x, y, w, 66); ctx.restore(); plot.label(ctx, n, 500, y + 24, { size: 16, weight: 800, align: 'center', color: cols[k] }); plot.label(ctx, d.length > 80 ? d.slice(0, d.indexOf(' —') > 0 ? d.indexOf(' —') : 80) : d, 500, y + 44, { size: 11.5, align: 'center' }); plot.label(ctx, ex, 500, y + 60, { size: 10.5, align: 'center', color: th.muted }); });
        calc.textContent = 'values (personal) → morality (social) → ethics (reasoned, codified) → law (enforced)'; return;
      }
      if (fr.ph === 'values') {
        [['Intrinsic — ends in themselves', true, GREEN, 40], ['Extrinsic — means to ends', false, AMBER, 520]].forEach(([lab, b, c0, x]) => { plot.label(ctx, lab, x + 220, 40, { size: 15, weight: 800, align: 'center', color: c0 }); E.VALUES.filter(v => v[1] === b).forEach((v, q) => { ctx.save(); ctx.fillStyle = VCS.rgba(c0, 0.18); ctx.fillRect(x + 60, 60 + q * 50, 320, 40); ctx.restore(); plot.label(ctx, v[0], x + 220, 86 + q * 50, { size: 14, weight: 700, align: 'center' }); }); });
        calc.textContent = `intrinsic ${E.VALUES.filter(v => v[1]).length} · extrinsic ${E.VALUES.filter(v => !v[1]).length}`; return;
      }
      if (fr.ph === 'quad') {
        const X0 = 150, Y0 = 30, W = 720, H = 330, cells = { 'Legal & ethical': [0, 0, GREEN], 'Illegal but ethical': [1, 0, BLUE], 'Legal but unethical': [0, 1, AMBER], 'Illegal & unethical': [1, 1, RED] };
        Object.entries(cells).forEach(([q, [cx, cy, c0]]) => { ctx.save(); ctx.fillStyle = VCS.rgba(c0, 0.1); ctx.strokeStyle = c0; ctx.fillRect(X0 + cx * W / 2, Y0 + cy * H / 2, W / 2, H / 2); ctx.strokeRect(X0 + cx * W / 2, Y0 + cy * H / 2, W / 2, H / 2); ctx.restore(); plot.label(ctx, q, X0 + cx * W / 2 + W / 4, Y0 + cy * H / 2 + 20, { size: 13, weight: 800, align: 'center', color: c0 }); });
        plot.label(ctx, 'legal', X0 + W / 4, Y0 + H + 22, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'illegal', X0 + 3 * W / 4, Y0 + H + 22, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'ethical', X0 - 12, Y0 + H / 4, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'unethical', X0 - 12, Y0 + 3 * H / 4, { size: 12, align: 'right', color: th.muted });
        const placed = {}; E.ACTS.slice(0, fr.k + 1).forEach((a, j) => { const q = E.quadrant(a[1], a[2]), [cx, cy, c0] = cells[q], n = placed[q] = (placed[q] || 0) + 1, y = Y0 + cy * H / 2 + 22 + n * 32; const s = a[0].length > 56 ? a[0].slice(0, 54) + '…' : a[0]; ctx.save(); ctx.fillStyle = j === fr.k ? VCS.rgba(c0, 0.85) : VCS.rgba(c0, 0.25); ctx.fillRect(X0 + cx * W / 2 + 8, y - 4, W / 2 - 16, 26); ctx.restore(); plot.label(ctx, s, X0 + cx * W / 2 + 14, y + 13, { size: 10.5, weight: 700, color: j === fr.k ? '#fff' : th.text }); });
        calc.textContent = E.counts().map(([q, n]) => `${q}: ${E.ACTS.slice(0, fr.k + 1).filter(a => E.quadrant(a[1], a[2]) === q).length}/${n}`).join(' · '); return;
      }
      if (fr.ph === 'clash') {
        plot.label(ctx, 'moral?', 640, 30, { size: 13, weight: 800, align: 'center', color: th.muted }); plot.label(ctx, 'ethical (code)?', 800, 30, { size: 13, weight: 800, align: 'center', color: th.muted });
        E.CLASH.forEach(([c0, m, e, n], q) => { const y = 50 + q * 84, diff = m !== e; ctx.save(); ctx.fillStyle = VCS.rgba(diff ? AMBER : GREY, 0.14); ctx.fillRect(30, y, 940, 74); ctx.restore(); plot.label(ctx, c0, 44, y + 28, { size: 13, weight: 800 }); plot.label(ctx, n, 44, y + 52, { size: 11, color: th.muted }); [[m, 640], [e, 800]].forEach(([b, x]) => plot.label(ctx, b ? '✓' : '✗', x, y + 44, { size: 22, weight: 800, align: 'center', color: b ? GREEN : RED })); if (diff) plot.label(ctx, 'clash', 920, y + 44, { size: 12, weight: 800, align: 'center', color: AMBER }); });
        calc.textContent = `${E.CLASH.filter(c0 => c0[1] !== c0[2]).length} of ${E.CLASH.length} cases: morals and code disagree`; return;
      }
      const X0 = 80, Y0 = 340, Xs = p => X0 + p * 84, Ys = v => Y0 - v * 290, pts = []; for (let p = 0; p <= 10.001; p += 0.1) pts.push([Xs(p), Ys(E.situational(p))]);
      plot.line(ctx, [[X0, Y0], [Xs(10), Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, Ys(1)]], th.axis, 1); plot.line(ctx, pts, PURPLE, 3); plot.line(ctx, [[X0, Ys(0.5)], [Xs(10), Ys(0.5)]], GREY, 1, [5, 4]);
      plot.point(ctx, Xs(P), Ys(E.situational(P)), 'circle', RED, 8); plot.label(ctx, `${(E.situational(P) * 100).toFixed(0)}%`, Xs(P) + 12, Ys(E.situational(P)) - 8, { size: 13, weight: 800, color: RED });
      for (let p = 0; p <= 10; p += 2) plot.label(ctx, String(p), Xs(p), Y0 + 18, { size: 11, align: 'center', color: th.muted }); plot.label(ctx, 'situational pressure (deadline, money, fear)', Xs(5), Y0 + 38, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'share who would cut a corner', X0, 30, { size: 12, color: th.muted });
      calc.textContent = `p = 1 / (1 + e^(−1.2(P − 5))) = ${E.situational(P).toFixed(3)} at P = ${P} (illustrative)`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'situational pressure', 0, 10, 1, P, v => { P = v; kit.setFrames(build(), true); }, v => `${v}/10`);
    return { frames: build(), render };
  });
})();
