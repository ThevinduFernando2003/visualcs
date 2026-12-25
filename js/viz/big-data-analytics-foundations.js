/* VisualCS simulation — big data foundations: the five Vs, transfer and scan arithmetic on a log scale (sliders: data size, machines), scaling up vs scaling out, the storage and processing stack, the analytics value scale and cloud deployment models, from VCS.bda */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('big-data-analytics-foundations', function (kit) {
    const B = VCS.bda, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Big data foundations');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let tbExp = 3, m = 100;
    const box = (ctx, x, y, w, h, c, t, s, th) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    const human = s => s < 120 ? `${s.toFixed(0)} s` : s < 7200 ? `${(s / 60).toFixed(1)} min` : s < 172800 ? `${(s / 3600).toFixed(1)} h` : s < 3.15e7 * 2 ? `${(s / 86400).toFixed(1)} days` : `${Math.round(s / 3.15e7).toLocaleString('en')} years`;
    const size = e => ['1 GB', '10 GB', '100 GB', '1 TB', '10 TB', '100 TB', '1 PB'][e + 3] || '';
    function build() {
      const bytes = Math.pow(10, 12 + tbExp - 3), tr = B.transfer(bytes, 10), recs = bytes / 1000, s1 = B.scan(recs, 1000), sm = B.scan(recs, 1000, m);
      const f = [];
      f.push({ s: 0, kind: 'vs', t: 'Five Vs: volume, velocity, variety, veracity and value. Any one of them can push data beyond a single machine', x: 'Some authors add variability, visualisation and validity.' });
      f.push({ s: 1, kind: 'arith', bytes, tr, s1, sm, t: `${size(tbExp - 3)}: copy over 10 Gb/s takes ${human(tr)}; scanning 10${[...String(Math.round(Math.log10(recs)))].map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')} 1 KB records at 1000/s takes ${human(s1)} on one machine and ${human(sm)} on ${m}`, x: 'Each bar is on a log scale: every gridline is ten times longer.' });
      f.push({ s: 2, kind: 'scale', t: `Scale up buys one bigger machine; scale out adds ${m} commodity machines and runs the code where the data already is`, x: 'Code is kilobytes; data is terabytes. Move the code.' });
      f.push({ s: 3, kind: 'stack', t: 'The stack: collect events and files, store them in the right store for their shape, process in batch or streams, then analyse and act', x: 'HDFS for files, columnar stores for analytics, key-value for lookups, graphs for connections, search indexes for text.' });
      f.push({ s: 4, kind: 'value', t: 'The analytics scale: descriptive (what happened) → diagnostic (why) → predictive (what will happen) → prescriptive (what to do)', x: 'Value and difficulty rise together; prescriptive sits at the optimisation end.' });
      f.push({ s: 5, kind: 'cloud', t: 'Clusters are often rented: public, private, hybrid or community clouds', x: 'Elastic: grow the cluster for a job and release it after.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'vs') {
        B.VS.forEach(([t, d, e], k) => { const x = 20 + k * 195; box(ctx, x, 110, 180, 120, [BLUE, AMBER, PURPLE, RED, GREEN][k], t, '', th); plot.label(ctx, d, x + 90, 260, { size: 11, align: 'center', color: th.text }); plot.label(ctx, e, x + 90, 280, { size: 11, align: 'center', color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">5 Vs</span><span class="ht-pill b">volume · velocity · variety</span><span class="ht-pill g">veracity · value</span>';
      } else if (fr.kind === 'arith') {
        const X = s => 260 + Math.log10(Math.max(1, s)) / 12 * 640, SUP = n => String(n).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('');
        for (let e = 0; e <= 12; e += 2) { plot.line(ctx, [[X(Math.pow(10, e)), 40], [X(Math.pow(10, e)), 340]], VCS.rgba(SLATE, 0.35), 1); plot.label(ctx, `10${SUP(e)} s`, X(Math.pow(10, e)), 360, { size: 11, align: 'center', color: th.muted }); }
        [['copy over 10 Gb/s', fr.tr, AMBER], ['scan on 1 machine', fr.s1, RED], [`scan on ${m} machines`, fr.sm, GREEN]].forEach(([l, s, c], k) => { const y = 70 + k * 90; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.7); ctx.fillRect(260, y, X(s) - 260, 50); ctx.restore(); plot.label(ctx, l, 245, y + 30, { size: 13, weight: 700, align: 'right', color: th.text }); plot.label(ctx, human(s), X(s) + 8, y + 30, { size: 13, weight: 800, color: c }); });
        [[3600, '1 hour'], [86400, '1 day']].forEach(([s, l]) => { plot.line(ctx, [[X(s), 40], [X(s), 340]], PURPLE, 1.5, [5, 4]); plot.label(ctx, l, X(s), 34, { size: 11, align: 'center', color: PURPLE }); });
        head.innerHTML = `<span class="ht-pill">ARITHMETIC</span><span class="ht-pill b">${size(tbExp - 3)}</span><span class="ht-pill g">${m} machines</span>`;
      } else if (fr.kind === 'scale') {
        box(ctx, 60, 110, 260, 220, RED, 'Scale up', 'one big server', th);
        plot.label(ctx, 'memory, I/O and cost limits', 190, 360, { size: 12, align: 'center', color: RED });
        const cols = Math.ceil(Math.sqrt(Math.min(m, 64))), shown = Math.min(m, 64), cw = 440 / cols;
        for (let k = 0; k < shown; k++) { const x = 480 + (k % cols) * cw, y = 70 + Math.floor(k / cols) * cw; ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.25); ctx.strokeStyle = GREEN; ctx.fillRect(x + 2, y + 2, cw - 4, cw - 4); ctx.strokeRect(x + 2, y + 2, cw - 4, cw - 4); ctx.restore(); if (cw > 30) plot.label(ctx, '⚙', x + cw / 2, y + cw / 2 + 5, { size: 12, align: 'center', color: th.text }); }
        plot.label(ctx, `scale out: ${m} commodity nodes${m > 64 ? ' (64 drawn)' : ''}, code shipped to each node's data`, 700, 420, { size: 12, align: 'center', color: GREEN });
        plot.label(ctx, 'vs', 400, 225, { size: 22, weight: 800, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">UP vs OUT</span><span class="ht-pill b">${m} nodes</span><span class="ht-pill g">data locality</span>`;
      } else if (fr.kind === 'stack') {
        const L = [['Collect', 'sensors, logs, clicks, transactions', BLUE], ['Store', 'HDFS · columnar · key-value · graph · search', PURPLE], ['Process', 'batch (MapReduce, Spark) · streams', AMBER], ['Analyse', 'SQL, ML, graph algorithms', GREEN], ['Act', 'dashboards, alerts, decisions', RED]];
        L.forEach(([t, s, c], k) => { box(ctx, 200, 20 + k * 80, 600, 64, c, t, s, th); if (k < 4) plot.arrow(ctx, 500, 84 + k * 80, 500, 100 + k * 80, SLATE, { w: 2 }); });
        head.innerHTML = '<span class="ht-pill">STACK</span><span class="ht-pill b">store by shape</span><span class="ht-pill g">batch or stream</span>';
      } else if (fr.kind === 'value') {
        plot.line(ctx, [[80, 380], [940, 380]], th.axis, 1.5); plot.line(ctx, [[80, 380], [80, 40]], th.axis, 1.5);
        plot.label(ctx, 'difficulty →', 510, 416, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'value ↑', 40, 40, { size: 12, color: th.muted });
        B.ANALYTICS.forEach(([t, q, tools, g], k) => { const x = 110 + k * 210, y = 300 - k * 80; box(ctx, x, y, 190, 70, [BLUE, PURPLE, AMBER, GREEN][k], t, q, th); plot.label(ctx, g, x + 95, y + 90, { size: 11, weight: 700, align: 'center', color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">ANALYTICS</span><span class="ht-pill b">hindsight → foresight</span><span class="ht-pill g">optimisation</span>';
      } else if (fr.kind === 'cloud') {
        B.CLOUDS.forEach(([t, w, e], k) => { const x = 30 + k * 240; box(ctx, x, 120, 220, 110, [BLUE, PURPLE, AMBER, GREEN][k], t, '', th); plot.label(ctx, w, x + 110, 260, { size: 11, align: 'center', color: th.text }); plot.label(ctx, e, x + 110, 280, { size: 11, align: 'center', color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">CLOUD</span><span class="ht-pill b">4 models</span><span class="ht-pill g">elastic</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'data size', -3, 3, 1, tbExp - 3, v => { tbExp = Math.round(v) + 3; kit.setFrames(build(), true); }, v => size(Math.round(v)));
    kit.slider(ctrl, 'machines', 2, 1000, 1, m, v => { m = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
