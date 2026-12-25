/* VisualCS simulation — physical clocks: fast, perfect and slow clocks diverging and the resync interval (sliders: drift rate ρ in ppm, precision δ in ms), Cristian's round trip, NTP four-timestamp exchanges with the minimum-delay filter, the Berkeley algorithm on clock faces with an outlier, slewing vs setting back, and NTP strata with reference broadcast, from VCS.ds */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('clock-synchronization', function (kit) {
    const D = VCS.ds, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Synchronising physical clocks');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let ppm = 10, dms = 1;
    const hhmm = m => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`;
    function build() {
      const f = [], rho = ppm * 1e-6, iv = D.resync(dms / 1000, rho);
      f.push({ s: 0, kind: 'drift', iv, t: `ρ = ${ppm} ppm: a fast and a slow clock separate by 2ρ = ${2 * ppm} µs per second, so to stay within ${dms} ms resynchronise every ${iv} s`, x: 'Perfect clock: dC/dt = 1. Real clocks: 1 − ρ ≤ dC/dt ≤ 1 + ρ.' });
      f.push({ s: 1, kind: 'cristian', t: 'Cristian: the client sends at 0, the server answers 500, the reply arrives at 20 → set the clock to 500 + 20/2 = 510', x: 'Error at most RTT/2: the server’s reading could be anywhere during the round trip.' });
      const B = D.ntpBest(D.NTP_PAIRS);
      D.NTP_PAIRS.forEach((p, k) => f.push({ s: 2, kind: 'ntp', k, B, t: `NTP sample ${k + 1}: T₁ = ${p[0]}, T₂ = ${p[1]}, T₃ = ${p[2]}, T₄ = ${p[3]} → θ = ${B.all[k].theta} ms, δ = ${B.all[k].delta} ms`, x: 'θ = ((T₂ − T₁) + (T₃ − T₄))/2; δ = ((T₄ − T₁) − (T₃ − T₂))/2.' }));
      f.push({ s: 2, kind: 'ntpbest', B, t: `Keep the sample with the smallest delay: sample ${B.best + 1}, δ = ${B.all[B.best].delta} ms → offset ${B.theta} ms`, x: 'A short round trip leaves little room for the request and reply legs to differ.' });
      const b = D.berkeley(D.BERKELEY);
      f.push({ s: 3, kind: 'berk', phase: 0, times: D.BERKELEY, t: 'Berkeley step 1: the time daemon (3:00) asks the others for their clock values', x: 'No machine has UTC; the goal is agreement.' });
      f.push({ s: 3, kind: 'berk', phase: 1, times: D.BERKELEY, t: 'Step 2: the machines answer +25 and −10 minutes relative to the daemon; average of 0, +25, −10 is +5', x: 'Real implementations correct each answer by half its round-trip time.' });
      f.push({ s: 3, kind: 'berk', phase: 2, times: D.BERKELEY, adj: b.adj, t: `Step 3: the daemon sends adjustments ${b.adj.map(v => (v > 0 ? '+' : '') + v).join(', ')} so everyone reads 3:05`, x: 'Adjustments, not absolute times, so message delay matters less.' });
      const bo = D.berkeley([180, 205, 170, 240], 30);
      f.push({ s: 3, kind: 'berk', phase: 2, times: [180, 205, 170, 240], adj: bo.adj, out: 3, t: `A fourth clock reads 4:00, more than 30 min from the daemon: it is left out of the average, which stays 3:05, and told ${bo.adj[3]}`, x: 'Fault-tolerant averaging ignores clocks too far from the rest.' });
      f.push({ s: 4, kind: 'slew', t: 'A clock 49 ms fast: setting it back makes time run backwards; slewing runs it 0.05 % slow for 98 s', x: 'make, databases and logs assume time never decreases.' });
      f.push({ s: 5, kind: 'strata', t: 'NTP strata: stratum 0 reference clocks feed stratum 1 servers, which feed stratum 2, and so on. RBS: receivers of one broadcast compare their receive times', x: 'RBS takes the sender’s variable send delay out of the critical path.', end: true });
      return f;
    }
    function face(ctx, th, x, y, m, c, txt) {
      plot.circle(ctx, x, y, 48, c, { fill: VCS.rgba(c, 0.1), lw: 3 });
      const hr = (m / 60) % 12, mn = m % 60, ah = hr / 12 * 2 * Math.PI - Math.PI / 2, am = mn / 60 * 2 * Math.PI - Math.PI / 2;
      plot.line(ctx, [[x, y], [x + 24 * Math.cos(ah), y + 24 * Math.sin(ah)]], th.text, 4); plot.line(ctx, [[x, y], [x + 38 * Math.cos(am), y + 38 * Math.sin(am)]], th.text, 2);
      plot.label(ctx, hhmm(m), x, y + 72, { size: 14, weight: 800, align: 'center', color: c }); if (txt) plot.label(ctx, txt, x, y + 92, { size: 12, align: 'center', color: th.muted });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'drift') {
        const X = t => 80 + t * 860, Y = v => 380 - v * 330;
        plot.line(ctx, [[80, 380], [940, 380]], th.axis, 1.5); plot.line(ctx, [[80, 380], [80, 40]], th.axis, 1.5);
        plot.line(ctx, [[X(0), Y(0)], [X(1), Y(1)]], GREEN, 3); plot.line(ctx, [[X(0), Y(0)], [X(0.85), Y(1)]], RED, 3); plot.line(ctx, [[X(0), Y(0)], [X(1), Y(0.85)]], BLUE, 3);
        plot.label(ctx, 'fast: dC/dt > 1', X(0.62), Y(0.8), { size: 13, weight: 800, color: RED }); plot.label(ctx, 'perfect: dC/dt = 1', X(0.72), Y(0.66), { size: 13, weight: 800, color: GREEN }); plot.label(ctx, 'slow: dC/dt < 1', X(0.78), Y(0.55), { size: 13, weight: 800, color: BLUE });
        plot.label(ctx, 'UTC t', 510, 404, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'clock time C', 90, 34, { size: 12, color: th.muted });
        plot.label(ctx, `resync every δ/(2ρ) = ${fr.iv} s`, 140, 80, { size: 16, weight: 800, color: AMBER });
        head.innerHTML = `<span class="ht-pill">DRIFT</span><span class="ht-pill b">ρ = ${ppm} ppm</span><span class="ht-pill g">δ = ${dms} ms</span>`;
      } else if (fr.kind === 'cristian') {
        plot.line(ctx, [[120, 120], [900, 120]], th.axis, 2); plot.line(ctx, [[120, 300], [900, 300]], th.axis, 2);
        plot.label(ctx, 'client', 110, 125, { size: 13, weight: 800, align: 'right', color: BLUE }); plot.label(ctx, 'server', 110, 305, { size: 13, weight: 800, align: 'right', color: GREEN });
        plot.arrow(ctx, 200, 120, 480, 300, BLUE, { w: 3, label: 'what time?' }); plot.arrow(ctx, 500, 300, 780, 120, GREEN, { w: 3, label: 'T = 500' });
        plot.label(ctx, 'T₀ = 0', 200, 100, { size: 13, weight: 700, align: 'center', color: th.text }); plot.label(ctx, 'T₁ = 20', 780, 100, { size: 13, weight: 700, align: 'center', color: th.text });
        plot.label(ctx, 'set clock = 500 + (20 − 0)/2 = 510', 500, 380, { size: 16, weight: 800, align: 'center', color: AMBER });
        head.innerHTML = '<span class="ht-pill">CRISTIAN</span><span class="ht-pill b">RTT = 20</span><span class="ht-pill g">± 10</span>';
      } else if (fr.kind === 'ntp') {
        const p = D.NTP_PAIRS[fr.k], base = p[0], X = v => 160 + (v - base) * 10, r = fr.B.all[fr.k];
        plot.line(ctx, [[120, 120], [940, 120]], th.axis, 2); plot.line(ctx, [[120, 300], [940, 300]], th.axis, 2);
        plot.label(ctx, 'client A', 110, 125, { size: 13, weight: 800, align: 'right', color: BLUE }); plot.label(ctx, 'server B', 110, 305, { size: 13, weight: 800, align: 'right', color: GREEN });
        plot.arrow(ctx, 160, 120, 400, 300, BLUE, { w: 3 }); plot.arrow(ctx, 430, 300, 680, 120, GREEN, { w: 3 });
        [['T₁', p[0], 160, 100], ['T₂', p[1], 400, 330], ['T₃', p[2], 430, 350], ['T₄', p[3], 680, 100]].forEach(([n, v, x, y]) => plot.label(ctx, `${n} = ${v}`, x, y, { size: 13, weight: 800, align: 'center', color: th.text }));
        plot.label(ctx, `θ = ((${p[1]} − ${p[0]}) + (${p[2]} − ${p[3]}))/2 = ${r.theta}`, 700, 200, { size: 14, weight: 800, color: AMBER });
        plot.label(ctx, `δ = ((${p[3]} − ${p[0]}) − (${p[2]} − ${p[1]}))/2 = ${r.delta}`, 700, 228, { size: 14, weight: 800, color: PURPLE });
        plot.label(ctx, 'B’s timestamps are on B’s clock; A’s on A’s', 520, 400, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">NTP</span><span class="ht-pill b">sample ${fr.k + 1}</span><span class="ht-pill g">θ = ${r.theta}, δ = ${r.delta}</span>`;
      } else if (fr.kind === 'ntpbest') {
        const X = d => 120 + d / 25 * 800, Y = t => 360 - (t - 45) / 6 * 300;
        plot.line(ctx, [[120, 360], [940, 360]], th.axis, 1.5); plot.line(ctx, [[120, 360], [120, 40]], th.axis, 1.5);
        [0, 5, 10, 15, 20, 25].forEach(d => plot.label(ctx, String(d), X(d), 380, { size: 11, align: 'center', color: th.muted })); [45, 47, 49, 51].forEach(t => plot.label(ctx, String(t), 112, Y(t) + 4, { size: 11, align: 'right', color: th.muted }));
        fr.B.all.forEach((r, k) => { const best = k === fr.B.best; plot.circle(ctx, X(r.delta), Y(r.theta), best ? 12 : 8, best ? GREEN : SLATE, { fill: VCS.rgba(best ? GREEN : SLATE, 0.6), lw: 2 }); plot.label(ctx, `#${k + 1}`, X(r.delta) + 16, Y(r.theta) + 4, { size: 12, weight: 700, color: th.text }); });
        plot.label(ctx, 'delay δ (ms)', 530, 404, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'offset θ (ms)', 130, 34, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">MIN DELAY</span><span class="ht-pill b">sample ${fr.B.best + 1}</span><span class="ht-pill g">θ = ${fr.B.theta} ms</span>`;
      } else if (fr.kind === 'berk') {
        const n = fr.times.length, xs = fr.times.map((_, k) => 160 + k * (700 / Math.max(1, n - 1)));
        fr.times.forEach((m, k) => { const out = k === fr.out, c = k === 0 ? AMBER : out ? RED : BLUE; const shown = fr.phase === 2 && !out ? 185 : m; face(ctx, th, xs[k], 150, fr.phase === 2 ? shown : m, c, k === 0 ? 'time daemon' : out ? 'outlier' : `machine ${k}`);
          if (k) { if (fr.phase === 0) plot.arrow(ctx, xs[0] + 50, 70, xs[k] - 50, 70, AMBER, { w: 2, label: '3:00?' }); if (fr.phase === 1) plot.label(ctx, `${m - 180 >= 0 ? '+' : ''}${m - 180}`, xs[k], 300, { size: 18, weight: 800, align: 'center', color: BLUE }); }
          if (fr.phase === 2) plot.label(ctx, `${fr.adj[k] > 0 ? '+' : ''}${fr.adj[k]}`, xs[k], 300, { size: 18, weight: 800, align: 'center', color: out ? RED : GREEN }); });
        if (fr.phase === 1) plot.label(ctx, 'average: (0 + 25 − 10)/3 = +5 → 3:05', 500, 370, { size: 15, weight: 800, align: 'center', color: AMBER });
        if (fr.phase === 2) plot.label(ctx, fr.out != null ? 'outlier excluded from the average; told to adjust too' : 'all clocks now read 3:05 (fast ones are slowed, not set back)', 500, 370, { size: 14, weight: 800, align: 'center', color: GREEN });
        head.innerHTML = `<span class="ht-pill">BERKELEY</span><span class="ht-pill b">step ${fr.phase + 1}</span><span class="ht-pill g">${fr.out != null ? 'cut-off 30 min' : 'average 3:05'}</span>`;
      } else if (fr.kind === 'slew') {
        const X = t => 100 + t / 140 * 820, Y = e => 220 - e * 2.6;
        plot.line(ctx, [[100, 220], [940, 220]], th.axis, 1.5); plot.line(ctx, [[100, 380], [100, 40]], th.axis, 1.5);
        plot.line(ctx, [[X(0), Y(49)], [X(20), Y(49)], [X(20), Y(0)], [X(140), Y(0)]], RED, 3, [8, 6]); plot.line(ctx, [[X(0), Y(49)], [X(20), Y(49)], [X(118), Y(0)], [X(140), Y(0)]], GREEN, 3);
        plot.label(ctx, 'set back: clock jumps −49 ms (time runs backwards)', X(24), Y(60), { size: 13, weight: 800, color: RED }); plot.label(ctx, 'slew: run 0.05 % slow for 98 s', X(70), Y(30), { size: 13, weight: 800, color: GREEN });
        plot.label(ctx, 'error (ms) vs seconds', 110, 34, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">SLEWING</span><span class="ht-pill b">49 ms fast</span><span class="ht-pill g">monotonic</span>';
      } else if (fr.kind === 'strata') {
        const L = [[['GPS', 'atomic'], 0], [['S1a', 'S1b'], 1], [['S2a', 'S2b', 'S2c'], 2], [['client', 'client', 'client', 'client'], 3]];
        const pos = L.map(([ns, s]) => ns.map((n, k) => [80 + (k + 0.5) * (480 / ns.length), 50 + s * 100]));
        for (let s = 1; s < 4; s++) pos[s].forEach((p, k) => plot.line(ctx, [p, pos[s - 1][Math.min(pos[s - 1].length - 1, Math.floor(k * pos[s - 1].length / pos[s].length))]], SLATE, 2));
        L.forEach(([ns, s]) => ns.forEach((n, k) => { const [x, y] = pos[s][k]; plot.circle(ctx, x, y, 26, [AMBER, GREEN, BLUE, PURPLE][s], { fill: VCS.rgba([AMBER, GREEN, BLUE, PURPLE][s], 0.15), lw: 2 }); plot.label(ctx, n, x, y + 4, { size: 11, weight: 700, align: 'center', color: th.text }); }));
        L.forEach(([, s]) => plot.label(ctx, `stratum ${s}`, 40, 54 + s * 100, { size: 11, align: 'right', color: th.muted }));
        plot.circle(ctx, 780, 90, 28, RED, { fill: VCS.rgba(RED, 0.15), lw: 2 }); plot.label(ctx, 'sender', 780, 94, { size: 11, weight: 700, align: 'center', color: th.text });
        [[680, 260, 'r1: 12.004'], [780, 300, 'r2: 12.007'], [880, 260, 'r3: 12.001']].forEach(([x, y, t]) => { plot.arrow(ctx, 780, 120, x, y - 30, RED, { w: 2, dash: [5, 5] }); plot.circle(ctx, x, y, 22, BLUE, { fill: VCS.rgba(BLUE, 0.15), lw: 2 }); plot.label(ctx, t, x, y + 44, { size: 12, weight: 700, align: 'center', color: th.text }); });
        plot.label(ctx, 'RBS: receivers swap receive times → offsets r1 − r2 = −3 ms', 780, 400, { size: 12, weight: 700, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">STRATA & RBS</span><span class="ht-pill b">hierarchy</span><span class="ht-pill g">receiver–receiver</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'drift rate ρ (ppm)', 1, 100, 1, ppm, v => { ppm = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'precision δ (ms)', 1, 20, 1, dms, v => { dms = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
