/* VisualCS simulation — sustainable events: footprint by source, travel by mode, scenario comparison, marginal abatement cost curve, carbon lock-in of two stadium designs, and the waste hierarchy (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('sustainable-events', function (kit) {
    const S = VCS.sevent, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Carbon footprint of a sports tournament, reduction scenarios, abatement costs and infrastructure lock-in');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8', TEAL = '#0d9488';
    const SRC = { 'Fan travel': BLUE, 'Team flights': PURPLE, 'Grid power': AMBER, 'Generators': RED, 'Waste': GREEN };
    let km = 40, E, base;
    function build() {
      E = { ...S.EVENT, tripKm: km }; base = S.footprint(S.SCEN.baseline, E);
      return [
        { s: 0, ph: 'foot', t: `Baseline footprint: ${base.total.toFixed(0)} t CO₂e (${base.perFan.toFixed(1)} kg per fan-day)`, x: 'Each source is activity × emission factor. Travel (fans and teams) is scope 3; grid electricity scope 2; generators scope 1.' },
        { s: 1, ph: 'modes', t: 'Fan travel by mode', x: 'Bars show each mode’s share of trips (left) and of travel emissions (right). Cars carry about half the fans but cause most of the travel emissions.' },
        { s: 2, ph: 'scen', t: 'Five scenarios for the same event', x: 'Each bar stacks the five sources. Shuttles attack the biggest source; renewable power and zero waste help less in tonnes but have other benefits.' },
        { s: 3, ph: 'macc', t: 'Marginal abatement cost curve', x: 'Width = tonnes saved; height = cost per tonne (below zero means the measure saves money). Do the left-hand measures first.' },
        { s: 4, ph: 'lock', t: `Carbon lock-in: payback after ${S.lockIn().cross.toFixed(1)} years`, x: 'Cumulative emissions of two stadium designs over 40 years. The low-carbon design starts higher (more embodied carbon) but its line is flatter; it overtakes within a few years.' },
        { s: 5, ph: 'waste', t: 'Waste hierarchy', x: 'Prevention beats recycling: the most effective action is not creating the waste at all.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      const all = S.footprint(S.SCEN.all, E);
      head.innerHTML = `<span class="ht-pill b">baseline ${base.total.toFixed(0)} t</span><span class="ht-pill">travel ${Math.round((base.parts['Fan travel'] + base.parts['Team flights']) / base.total * 100)}%</span><span class="ht-pill g">all measures ${all.total.toFixed(0)} t (−${Math.round((1 - all.total / base.total) * 100)}%)</span><span class="ht-pill">trip ${km} km</span>`;
      if (fr.ph === 'foot') {
        const ent = Object.entries(base.parts), mx = Math.max(...ent.map(e => e[1]));
        ent.forEach(([nm, v], k) => { const y = 40 + k * 64, w = v / mx * 600 * Math.min(1, t * 1.3); plot.label(ctx, nm, 30, y + 24, { size: 14, weight: 800 }); ctx.fillStyle = VCS.rgba(SRC[nm], 0.6); ctx.fillRect(190, y, w, 36); plot.label(ctx, `${v.toFixed(1)} t (${Math.round(v / base.total * 100)}%)`, 200 + w, y + 24, { size: 13, weight: 800, mono: true }); });
        calc.textContent = 'scope 1: generators · scope 2: grid power · scope 3: fan travel, team flights, waste';
        return;
      }
      if (fr.ph === 'modes') {
        const modes = Object.keys(S.SCEN.baseline.mode), tot = Object.values(base.byMode).reduce((a, b) => a + b, 0), col = { car: RED, bus: BLUE, motorbike: AMBER, train: PURPLE, active: GREEN };
        [['share of trips', m => S.SCEN.baseline.mode[m], 60], ['share of travel emissions', m => base.byMode[m] / tot, 530]].forEach(([nm, f, x0]) => {
          plot.label(ctx, nm, x0, 30, { size: 13, weight: 800 }); let y = 50;
          modes.forEach(m => { const v = f(m), h = v * 300 * Math.min(1, t * 1.3); ctx.fillStyle = VCS.rgba(col[m], 0.65); ctx.fillRect(x0, y, 120, h); if (h > 16) plot.label(ctx, `${m} ${Math.round(v * 100)}%`, x0 + 130, y + h / 2 + 4, { size: 12, weight: 800, color: col[m] }); y += h; });
        });
        calc.textContent = `cars: ${Math.round(S.SCEN.baseline.mode.car * 100)}% of trips but ${Math.round(base.byMode.car / tot * 100)}% of travel emissions`;
        return;
      }
      if (fr.ph === 'scen') {
        const sc = Object.values(S.SCEN), X0 = 80, bw = 150, gap = 30, Y0 = 350, H = 290, mx = base.total;
        sc.forEach((s, k) => { const r = S.footprint(s, E), x = X0 + k * (bw + gap); let y = Y0; Object.entries(r.parts).forEach(([nm, v]) => { const h = v / mx * H * Math.min(1, t * 1.3); ctx.fillStyle = VCS.rgba(SRC[nm], 0.6); ctx.fillRect(x, y - h, bw, h); y -= h; }); plot.label(ctx, `${r.total.toFixed(0)} t`, x + bw / 2, y - 8, { size: 13, weight: 800, align: 'center' }); const words = s.name.split(' '); plot.label(ctx, words.slice(0, 2).join(' '), x + bw / 2, Y0 + 16, { size: 11, align: 'center' }); plot.label(ctx, words.slice(2).join(' '), x + bw / 2, Y0 + 30, { size: 11, align: 'center' }); });
        Object.entries(SRC).forEach(([nm, c], k) => { ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(80 + k * 170, 20, 14, 14); plot.label(ctx, nm, 100 + k * 170, 32, { size: 11 }); });
        calc.textContent = Object.values(S.SCEN).map(s => `${s.name}: ${S.footprint(s, E).total.toFixed(0)} t`).join(' · ');
        return;
      }
      if (fr.ph === 'macc') {
        const M = S.macc(), X0 = 70, W = 880, Y0 = 250, sx = W / M.total, sy = 0.25, n = Math.ceil(t * M.rows.length);
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.text, 1.5);
        M.rows.slice(0, n).forEach((r, k) => { const x = X0 + r.x0 * sx, w = r.t * sx, h = r.cpt * sy; ctx.fillStyle = VCS.rgba([GREEN, TEAL, BLUE, PURPLE, AMBER, RED, GREY][k % 7], 0.6); ctx.fillRect(x, h > 0 ? Y0 - h : Y0, Math.max(2, w - 1), Math.abs(h)); plot.label(ctx, `${r.n} (${Math.round(r.cpt)}/t)`, x + w / 2, h > 0 ? Y0 - h - 6 - (k % 3) * 15 : Y0 - h + 16, { size: 10, align: 'center', weight: 800 }); });
        plot.label(ctx, 'tonnes CO₂e saved →', X0 + W, Y0 + 130, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, 'cost per tonne', X0, 20, { size: 11, color: th.muted });
        calc.textContent = `total potential ${M.total.toFixed(1)} t; negative-cost measures first (${M.rows.filter(r => r.c < 0).map(r => r.n).join(', ')})`;
        return;
      }
      if (fr.ph === 'lock') {
        const L = S.lockIn(), X0 = 80, W = 860, Y0 = 350, H = 300, mx = L.a[L.years], X = y => X0 + y / L.years * W, Y = v => Y0 - v / mx * H, n = Math.ceil(t * (L.years + 1));
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, Y0 - H]], th.axis, 1);
        for (let y = 0; y <= 40; y += 10) plot.label(ctx, String(y), X(y), Y0 + 16, { size: 10, align: 'center', color: th.muted }); [0, 50000, 100000].forEach(v => plot.label(ctx, (v / 1000) + 'k', X0 - 8, Y(v) + 4, { size: 10, align: 'right', color: th.muted }));
        [[L.a, RED, S.DESIGNS.conventional.name], [L.b, GREEN, S.DESIGNS.efficient.name]].forEach(([arr, col, nm]) => { plot.line(ctx, arr.slice(0, n).map((v, y) => [X(y), Y(v)]), col, 3); plot.label(ctx, nm, X(Math.min(n - 1, L.years)) - 4, Y(arr[Math.min(n - 1, L.years)]) - 8, { size: 12, weight: 800, align: 'right', color: col }); });
        if (t > 0.3) { plot.line(ctx, [[X(L.cross), 40], [X(L.cross), Y0]], AMBER, 1.6, [5, 4]); plot.label(ctx, `payback ${L.cross.toFixed(1)} yr`, X(L.cross) + 6, 52, { size: 12, weight: 800, color: AMBER }); }
        plot.label(ctx, 'years after opening', X0 + W, Y0 + 32, { size: 11, align: 'right', color: th.muted });
        calc.textContent = `after 40 years the low-carbon design has saved ${L.saved.toLocaleString('en')} t CO₂e`;
        return;
      }
      S.HIERARCHY.slice(0, Math.ceil(t * S.HIERARCHY.length)).forEach(([nm, d], k) => { const w = 700 - k * 100, x = 500 - w / 2, y = 30 + k * 58; ctx.fillStyle = VCS.rgba([GREEN, GREEN, TEAL, BLUE, AMBER, RED][k], 0.35); ctx.fillRect(x, y, w, 50); plot.label(ctx, nm, 500, y + 22, { size: 15, weight: 800, align: 'center' }); plot.label(ctx, d, 500, y + 40, { size: 11, align: 'center', color: th.muted }); });
      calc.textContent = 'most preferred at the top; landfill is the last resort';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1400, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'average fan round trip (km)', 10, 120, 5, km, v => { km = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
