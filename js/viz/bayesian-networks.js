/* VisualCS simulation — Bayesian networks: an outage network (Power cut, Bad deploy → Service down → Alert, Tickets) with CPTs, prior marginals, posteriors under growing evidence, explaining away, d-separation tests on chains, forks and colliders, and rejection sampling, likelihood weighting and Gibbs sampling converging to the exact answer (slider: number of samples), from VCS.pai */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('bayesian-networks', function (kit) {
    const P = VCS.pai, plot = VCS.plot, B = P.OUTAGE;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Outage Bayesian network');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    const POS = { Power: [150, 70], Deploy: [470, 70], Down: [310, 200], Alert: [150, 330], Tickets: [470, 330] }, LABEL = { Power: 'Power cut', Deploy: 'Bad deploy', Down: 'Service down', Alert: 'Alert', Tickets: 'Tickets' };
    let N = 10000;
    const post = ev => { const o = {}; B.order.forEach(v => o[v] = v in ev ? (ev[v] ? 1 : 0) : P.enumerate(B, v, ev).p); return o; };
    function build() {
      const f = [], f3 = v => v.toFixed(3);
      f.push({ s: 0, ev: {}, p: post({}), panel: 'cpt', t: `CPTs: ${P.paramCount(B)} numbers define all ${(1 << 5) - 1} joint probabilities · bars show P(node = true)`, x: 'Model and CPTs.' });
      f.push({ s: 1, ev: {}, p: post({}), panel: 'prior', t: `no evidence: P(Down) = ${f3(P.margin(B, { Down: true }))}, P(Alert) = ${f3(P.margin(B, { Alert: true }))}, P(Tickets) = ${f3(P.margin(B, { Tickets: true }))}`, x: 'Prior predictions.' });
      [[{ Alert: true }, 'the pager fires'], [{ Alert: true, Tickets: true }, 'tickets arrive too']].forEach(([ev, why]) => { const p = post(ev); f.push({ s: 2, ev, p, panel: 'post', t: `${why}: P(Bad deploy) ${f3(p.Deploy)}, P(Power cut) ${f3(p.Power)}, P(Service down) ${f3(p.Down)}`, x: 'Diagnosis.' }); });
      { const ev = { Alert: true, Power: true }, p = post(ev); f.push({ s: 3, ev, p, panel: 'post', t: `alert + confirmed power cut: P(Bad deploy) falls from ${f3(P.enumerate(B, 'Deploy', { Alert: true }).p)} to ${f3(p.Deploy)} (prior 0.100) — explained away`, x: 'Explaining away.' }); }
      [['Power', 'Deploy', [], 'collider Down unobserved → blocked'], ['Power', 'Deploy', ['Alert'], 'a descendant of the collider is observed → open'], ['Alert', 'Tickets', ['Down'], 'fork at Down, observed → blocked'], ['Alert', 'Tickets', [], 'fork at Down, unobserved → open']].forEach(([x, y, z, why]) => { const r = P.dsep(B, x, y, z); f.push({ s: 4, ev: Object.fromEntries(z.map(v => [v, true])), p: null, ds: [x, y, z, r], panel: 'dsep', t: `${LABEL[x]} ⊥ ${LABEL[y]}${z.length ? ' | ' + z.map(v => LABEL[v]).join(', ') : ''}? ${r ? 'yes, d-separated' : 'no, d-connected'} (${why})`, x: 'd-separation.' }); });
      const ex = P.enumerate(B, 'Deploy', { Alert: true }).p, rj = P.rejection(B, 'Deploy', { Alert: true }, N, 3), lw = P.likelihood(B, 'Deploy', { Alert: true }, N, 3), gb = P.gibbs(B, 'Deploy', { Alert: true }, N, 3);
      f.push({ s: 5, ev: { Alert: true }, p: null, panel: 'samp', samp: { ex, rj, lw, gb }, t: `${N.toLocaleString('en-US')} samples for P(Bad deploy | Alert): rejection ${rj.p == null ? '—' : f3(rj.p)} (kept only ${rj.kept}), likelihood weighting ${f3(lw.p)}, Gibbs ${f3(gb.p)}; exact ${f3(ex)}`, x: 'Sampling.', end: true });
      return f;
    }
    function drawNet(ctx, th, fr) {
      B.order.forEach(v => B.nodes[v].parents.forEach(p => { const [x1, y1] = POS[p], [x2, y2] = POS[v]; plot.arrow(ctx, x1, y1 + 30, x2 + (x1 - x2) * 0.18, y2 - 38, th.muted, { w: 2.5 }); }));
      B.order.forEach(v => { const [x, y] = POS[v], obs = v in fr.ev, hl = fr.ds && (fr.ds[0] === v || fr.ds[1] === v), w = 170, h = 58;
        ctx.fillStyle = obs ? VCS.rgba(AMBER, 0.25) : th.surface; ctx.fillRect(x - w / 2, y - h / 2, w, h); ctx.lineWidth = hl ? 4 : 2; ctx.strokeStyle = hl ? BLUE : obs ? AMBER : th.text; ctx.strokeRect(x - w / 2, y - h / 2, w, h);
        plot.label(ctx, LABEL[v] + (obs ? (fr.ev[v] ? ' = true' : ' = false') : ''), x, y - 8, { size: 14, weight: 800, align: 'center', color: th.text });
        if (fr.p) { const p = fr.p[v]; ctx.fillStyle = th.grid; ctx.fillRect(x - 75, y + 6, 100, 12); ctx.fillStyle = obs ? AMBER : v === 'Deploy' || v === 'Power' ? RED : BLUE; ctx.fillRect(x - 75, y + 6, 100 * p, 12); plot.label(ctx, p.toFixed(3), x + 32, y + 17, { size: 12, mono: true, weight: 700, color: th.text }); } });
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme(), px = 640;
      drawNet(ctx, th, fr);
      if (fr.panel === 'cpt') { const L = ['P(Power cut) = 0.02', 'P(Bad deploy) = 0.10', 'P(Down | Power, Deploy):', '   T, T 0.95   T, F 0.90', '   F, T 0.40   F, F 0.01', 'P(Alert | Down) = 0.90 / 0.05', 'P(Tickets | Down) = 0.70 / 0.02', '', '1 + 1 + 4 + 2 + 2 = 10 numbers'];
        L.forEach((t, k) => plot.label(ctx, t, px, 70 + k * 30, { size: 14, mono: true, weight: k === 8 ? 800 : 400, color: k === 8 ? GREEN : th.text })); }
      else if (fr.panel === 'prior' || fr.panel === 'post') { const ev = Object.keys(fr.ev); plot.label(ctx, ev.length ? 'evidence: ' + ev.map(v => LABEL[v]).join(', ') : 'no evidence', px, 80, { size: 15, weight: 800, color: AMBER });
        plot.label(ctx, 'bars = P(node = true | evidence)', px, 110, { size: 13, color: th.muted });
        ['Deploy', 'Power', 'Down'].filter(v => !(v in fr.ev)).forEach((v, k) => plot.label(ctx, `P(${LABEL[v]}) = ${fr.p[v].toFixed(3)}`, px, 160 + k * 34, { size: 16, mono: true, weight: v === 'Deploy' ? 800 : 400, color: v === 'Deploy' ? RED : th.text }));
        if (fr.s === 3) plot.label(ctx, 'the power cut accounts for the alert', px, 290, { size: 13, weight: 700, color: GREEN }); }
      else if (fr.panel === 'dsep') { const [x, y, z, r] = fr.ds; plot.label(ctx, `${LABEL[x]} ⊥ ${LABEL[y]}`, px, 100, { size: 18, weight: 800, color: BLUE }); plot.label(ctx, z.length ? 'given ' + z.map(v => LABEL[v]).join(', ') : 'given nothing', px, 130, { size: 15, color: AMBER });
        plot.label(ctx, r ? '✓ d-separated: independent' : '✗ d-connected: dependent', px, 180, { size: 17, weight: 800, color: r ? GREEN : RED });
        plot.label(ctx, `numeric check on the CPTs: ${P.numericIndep(B, x, y, z) ? 'independent' : 'dependent'}`, px, 214, { size: 13, color: th.muted }); }
      else if (fr.panel === 'samp') { const S = fr.samp, x0 = px, y0 = 80, w = 330, hgt = 240, sy = v => y0 + hgt - hgt * Math.min(1, Math.max(0, (v - 0.2) / 0.4)), sx = n => x0 + w * n / N;
        plot.line(ctx, [[x0, y0], [x0, y0 + hgt], [x0 + w, y0 + hgt]], th.axis, 1.5); [0.2, 0.4, 0.6].forEach(v => plot.label(ctx, v.toFixed(1), x0 - 6, sy(v) + 4, { size: 11, align: 'right', color: th.muted }));
        plot.line(ctx, [[x0, sy(S.ex)], [x0 + w, sy(S.ex)]], th.text, 1.5, [5, 4]);
        [[S.rj.curve.filter(q => q[1] != null), RED, 'rejection'], [S.lw.curve, BLUE, 'likelihood weighting'], [S.gb.curve, PURPLE, 'Gibbs']].forEach(([c, col, n], k) => { plot.line(ctx, c.map(([a, b]) => [sx(a), sy(b)]), col, 2.2); plot.label(ctx, n, x0 + 8, y0 + 14 + k * 17, { size: 12, weight: 700, color: col }); });
        plot.label(ctx, `exact ${S.ex.toFixed(3)} (dashed) · x = samples`, x0 + w / 2, y0 + hgt + 22, { size: 12, align: 'center', color: th.muted }); }
      head.innerHTML = `<span class="ht-pill">${['MODEL', 'PRIOR', 'DIAGNOSIS', 'EXPLAINING AWAY', 'D-SEPARATION', 'SAMPLING'][fr.s]}</span>${Object.keys(fr.ev).length ? `<span class="ht-pill b">evidence ${Object.keys(fr.ev).length}</span>` : ''}${fr.s === 5 ? `<span class="ht-pill g">N = ${N.toLocaleString('en-US')}</span>` : ''}`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'samples', 1000, 20000, 1000, N, v => { N = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v).toLocaleString('en-US'));
    return { frames: build(), render };
  });
})();
