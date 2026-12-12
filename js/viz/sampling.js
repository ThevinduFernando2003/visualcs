/* VisualCS simulation — draw samples from a seeded population grid and build the sampling distribution of the mean for each design */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('sampling', function (kit) {
    const S = VCS.samp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = kit.h('div', {}); kit.stage.appendChild(cv);
    const C = plot.canvas(cv, 1000, 330, 'Population grid with the selected sample, and histogram of sample means');
    const side = kit.h('div', { class: 'gt-side' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const HUE = ['#2563eb', '#16a34a', '#d97706', '#7c3aed'];
    const DRAWS = 5;
    let pid = 'strata', method = 'srswor', n = 20, y, mu, samples, all, range;
    const fmt = (x, d) => VCS.fmt(x, d == null ? 2 : d).replace('-', '−');

    function build() {
      y = S.population(pid, 7); mu = S.mean(y);
      const r = VCS.rng(100); samples = Array.from({ length: DRAWS }, () => S.draw(method, n, r));
      all = Object.fromEntries(Object.keys(S.METHODS).map(m => [m, S.repeat(y, m, n, 1000, 3)]));
      const rnd = ['srswor', 'srswr', 'systematic', 'stratified', 'cluster'].map(m => all[m].se);
      const R = Math.max(2, 3.2 * Math.max(...rnd), Math.abs(all.convenience.bias) * 1.2);
      range = [mu - R, mu + R];
      const nn = samples[0].length, A = S.allocate(n);
      const how = { srswor: `${n} different units chosen by lottery — every unit has chance ${n}/${S.N}.`, srswr: `${n} draws, each from all ${S.N} units; a unit can be picked twice.`, systematic: `k = ⌊${S.N}/${n}⌋ = ${Math.floor(S.N / n)}; a random start, then every ${Math.floor(S.N / n)}th unit in reading order.`, stratified: `Proportional allocation: ${S.BANDS.map((b, h) => `${b.name} ${A.alloc[h]}`).join(', ')} — an SRS inside each band.`, cluster: `${Math.max(1, Math.round(n / S.ROWS))} whole columns chosen at random (${nn} units).`, convenience: `The first ${n} units in reading order — “whoever is nearest the door”. No randomness at all.` }[method];
      const fr = [{ s: 3, ph: 'pop', k: 0, t: `Population: N = ${S.N}, μ = ${fmt(mu)}`, x: `${S.presets[pid].note} Colour = stratum (A–D), darkness = value. In real life μ is unknown — we estimate it from a sample. Design: ${S.METHODS[method]}.` }];
      samples.forEach((smp, j) => { const m = S.mean(smp.map(i => y[i])); fr.push({ s: 4, ph: 'draw', k: j + 1, t: `Sample ${j + 1}: x̄ = ${fmt(m)}`, x: `${j === 0 ? how + ' ' : ''}This sample’s mean misses μ by ${fmt(m - mu)}. Each new sample gives a different x̄ — the histogram on the right collects them.` }); });
      const me = all[method];
      fr.push({ s: 5, ph: 'rep', k: DRAWS, t: `1000 samples: bias ${fmt(me.bias)}, SE ${fmt(me.se)}`, x: `The histogram is now the sampling distribution of x̄ for this design. Its centre minus μ is the <b>bias</b>; its spread is the <b>standard error</b>. The table compares every design with the same n — switch designs to see their histograms.`, end: true });
      return fr;
    }
    function render(i, f) {
      const ctx = C.ctx, th = plot.theme(); C.clear();
      const lo = Math.min(...y), hi = Math.max(...y), cs = 22, gx = 18, gy = 40;
      const cur = f.ph === 'draw' ? samples[f.k - 1] : f.ph === 'rep' ? samples[DRAWS - 1] : [];
      const cnt = {}; cur.forEach(ix => { cnt[ix] = (cnt[ix] || 0) + 1; });
      plot.label(ctx, 'Population (rows = strata bands, columns = clusters)', gx, 24, { size: 12, color: th.muted });
      for (let ix = 0; ix < S.N; ix++) {
        const r = Math.floor(ix / S.COLS), c = ix % S.COLS, h = S.stratumOf(ix), x = gx + c * cs, yy = gy + r * cs;
        ctx.fillStyle = VCS.rgba(HUE[h], 0.12 + 0.8 * (y[ix] - lo) / (hi - lo || 1)); ctx.fillRect(x, yy, cs - 2, cs - 2);
        if (cnt[ix]) { ctx.strokeStyle = th.text; ctx.lineWidth = 2.6; ctx.strokeRect(x + 1, yy + 1, cs - 4, cs - 4); if (cnt[ix] > 1) plot.label(ctx, '×' + cnt[ix], x + cs / 2 - 1, yy + cs / 2 + 4, { size: 10, align: 'center', weight: 800 }); }
      }
      S.BANDS.forEach((b, h) => plot.label(ctx, b.name, gx + S.COLS * cs + 6, gy + (b.rows[0] + b.rows.length / 2) * cs + 4, { size: 12, color: HUE[h], weight: 800 }));
      // histogram of sample means
      const box = { x: 560, y: 22, w: 420, h: 250 }, B = 36, w = (range[1] - range[0]) / B;
      const means = f.ph === 'rep' ? all[method].means : samples.slice(0, f.ph === 'draw' ? f.k : 0).map(s => S.mean(s.map(ix => y[ix])));
      const bins = new Array(B).fill(0); means.forEach(m => { const b = Math.floor((m - range[0]) / w); if (b >= 0 && b < B) bins[b]++; });
      const ymax = f.ph === 'rep' ? Math.max(...bins) * 1.1 : 6;
      const ax = plot.axes(ctx, box, range, [0, ymax], { xlabel: 'sample mean x̄', ylabel: f.ph === 'rep' ? 'count of 1000' : 'count', xticks: 6, yticks: f.ph === 'rep' ? 4 : 6 });
      bins.forEach((c, b) => { if (!c) return; const x0 = ax.X(range[0] + b * w), x1 = ax.X(range[0] + (b + 1) * w); ctx.fillStyle = VCS.rgba('#0d9488', 0.55); ctx.fillRect(x0 + 1, ax.Y(c), x1 - x0 - 2, ax.Y(0) - ax.Y(c)); });
      plot.line(ctx, [[ax.X(mu), box.y], [ax.X(mu), box.y + box.h]], '#dc2626', 2, [6, 4]);
      plot.label(ctx, `μ = ${fmt(mu)}`, ax.X(mu) + 4, box.y + 14, { size: 11, color: '#dc2626', weight: 800 });
      if (f.ph === 'draw') { const m = means[means.length - 1]; plot.point(ctx, ax.X(m), ax.Y(0) - 8, 'tri', '#7c3aed', 7); }
      if (f.ph === 'rep') { const a = all[method]; plot.line(ctx, [[ax.X(a.avg), box.y + 18], [ax.X(a.avg), box.y + box.h]], '#0f766e', 2); plot.label(ctx, `mean of x̄ = ${fmt(a.avg)}`, ax.X(a.avg) + 4, box.y + 30, { size: 11, color: '#0f766e', weight: 800 }); }
      const th2 = S.theorySE(y, n);
      side.innerHTML = f.ph === 'rep' ? `<table class="data"><thead><tr><th>design (n = ${n})</th><th>bias</th><th>SE (simulated)</th><th>SE (formula)</th></tr></thead><tbody>${Object.entries(S.METHODS).map(([m, name]) => `<tr><td class="${m === method ? 'hl' : ''}">${name}</td><td class="${m === 'convenience' ? 'bad' : ''}">${fmt(all[m].bias)}</td><td class="${all[m].se === Math.min(...['srswor', 'srswr', 'systematic', 'stratified', 'cluster'].map(q => all[q].se)) ? 'ok' : ''}">${fmt(all[m].se)}</td><td>${th2[m] != null ? fmt(th2[m]) : '—'}</td></tr>`).join('')}</tbody></table>` : '';
      calc.textContent = f.ph === 'pop' ? `N = ${S.N}   μ = ${fmt(mu)}   σ = ${fmt(S.sd(y, true))}   strata sizes ${S.allocate(n).sizes.join(', ')}` : f.ph === 'draw' ? `sample ${f.k}: n = ${cur.length}   x̄ = ${fmt(S.mean(cur.map(ix => y[ix])))}   error x̄ − μ = ${fmt(S.mean(cur.map(ix => y[ix])) - mu)}` : `1000 samples   mean of x̄ = ${fmt(all[method].avg)}   bias = ${fmt(all[method].bias)}   SE = ${fmt(all[method].se)}   RMSE = ${fmt(all[method].rmse)}`;
      head.innerHTML = `<span class="ht-pill">${S.METHODS[method]}</span><span class="ht-pill b">n = ${method === 'cluster' ? Math.max(1, Math.round(n / S.ROWS)) * S.ROWS : n}</span>${f.ph === 'rep' ? `<span class="ht-pill ${method === 'convenience' ? 'r' : 'g'}">${method === 'convenience' ? 'no randomness: biased by design' : 'random design: unbiased'}</span>` : ''}`;
    }
    kit.caption('Design');
    const mb = {};
    const short = { srswor: 'SRS', srswr: 'SRS w/ repl.', systematic: 'Systematic', stratified: 'Stratified', cluster: 'Cluster', convenience: 'Convenience' };
    Object.keys(S.METHODS).forEach(m => { mb[m] = kit.button(short[m], () => { method = m; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === m)); kit.setFrames(build(), false); }); });
    mb.srswor.classList.add('on');
    kit.caption('Population');
    const pb = {};
    Object.entries(S.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { pid = id; Object.entries(pb).forEach(([x, b]) => b.classList.toggle('on', x === id)); kit.setFrames(build(), false); }); });
    pb.strata.classList.add('on');
    kit.slider(ctrl, 'sample size n', 10, 60, 10, n, v => { n = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
