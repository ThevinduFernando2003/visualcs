/* VisualCS simulation — parallel speedup: speedup against processors on a log axis, with Amdahl curves (slider p), the 1/(1 − p) ceiling, Gustafson's scaled speedup, an overhead curve that peaks (slider c) and the Karp–Flatt serial fraction, from VCS.speedup */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('parallel-speedup', function (kit) {
    const M = VCS.speedup, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Speedup against number of processors');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let p = 0.9, c = 0.01;
    const NS = []; for (let k = 0; k <= 100; k++) NS.push(Math.pow(2, k / 10));
    function build() {
      const S10 = M.amdahl(p, 10), cap = M.ceiling(p), b = M.bestN(p, c), g = M.gustafson(1 - p, 64);
      return [
        { s: 0, show: ['ideal', 'amdahl'], mark: [[10, S10]], t: `Speedup S = T(1)/T(n). On n = 10 processors this program reaches S = ${S10.toFixed(2)}, efficiency E = ${(S10 / 10).toFixed(2)}`, x: 'The dashed diagonal is perfect linear speedup S = n. Every real program sits below it.' },
        { s: 1, show: ['ideal', 'amdahl', 'family'], mark: [0.6, 0.8, 0.9, 0.99].map(q => [10, M.amdahl(q, 10)]), t: 'Amdahl on 10 processors: p = 0.6 → 2.17, 0.8 → 3.57, 0.9 → 5.26, 0.99 → 9.17', x: 'Grey curves show other parallel fractions. Only nearly fully parallel code gets close to 10×.' },
        { s: 2, show: ['ideal', 'amdahl', 'cap'], mark: [[1024, M.amdahl(p, 1024)]], t: `Ceiling: as n → ∞, S → 1/(1 − p) = ${cap.toFixed(1)}. With 1024 processors S = ${M.amdahl(p, 1024).toFixed(2)}`, x: 'The serial part (1 − p) never shrinks, so the curve flattens onto the red line.' },
        { s: 3, show: ['ideal', 'amdahl', 'cap', 'gus'], mark: [[64, g]], t: `Gustafson (problem grows with n, serial share s = ${(1 - p).toFixed(3)}): scaled speedup at n = 64 is ${g.toFixed(1)} (Amdahl gives ${M.amdahl(p, 64).toFixed(1)})`, x: 'If each processor gets its own share of a larger problem, the serial part becomes relatively smaller and speedup grows almost linearly.' },
        { s: 4, show: ['ideal', 'amdahl', 'cap', 'ovh'], mark: [[b.n, b.S]], t: c > 0 ? `With overhead c·log₂ n (c = ${c}), speedup peaks at n = ${b.n} with S = ${b.S.toFixed(2)}, then falls` : 'With c = 0 there is no overhead and the curve is plain Amdahl.', x: 'Start-up, synchronisation and communication grow with n. Past the peak, extra processors make the program slower.' },
        { s: 5, show: ['ideal', 'ovh', 'kf'], mark: [2, 8, 32, 128].map(n => [n, M.withOverhead(p, n, c)]), t: `Karp–Flatt: from measured speedups, e = ${[2, 8, 32, 128].map(n => `${M.karpFlatt(M.withOverhead(p, n, c), n).toFixed(3)}@${n}`).join(', ')}`, x: `The true serial fraction is ${(1 - p).toFixed(3)}. A measured e that rises with n means overheads, not serial code, are limiting the speedup.`, end: true }
      ];
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), cap = M.ceiling(p);
      const ymax = Math.min(140, Math.max(12, fr.show.includes('gus') ? 70 : cap * 1.25));
      const X = n => 80 + Math.log2(n) / 10 * 880, Y = S => 350 - Math.min(S, ymax) / ymax * 300;
      plot.line(ctx, [[80, 350], [960, 350]], th.axis, 1.5); plot.line(ctx, [[80, 350], [80, 40]], th.axis, 1.5);
      [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024].forEach(n => { plot.line(ctx, [[X(n), 350], [X(n), 355]], th.axis, 1); plot.label(ctx, String(n), X(n), 372, { size: 11, align: 'center', color: th.muted }); });
      const yt = ymax > 60 ? 20 : ymax > 24 ? 10 : 2; for (let v = 0; v <= ymax; v += yt) { plot.line(ctx, [[75, Y(v)], [80, Y(v)]], th.axis, 1); plot.label(ctx, String(v), 70, Y(v) + 4, { size: 11, align: 'right', color: th.muted }); }
      plot.label(ctx, 'processors n (log scale)', 520, 394, { size: 12, align: 'center', color: th.muted });
      plot.label(ctx, 'speedup S', 86, 30, { size: 12, weight: 700, color: th.muted });
      const curve = (f, col, w, dash) => plot.line(ctx, NS.map(n => [X(n), 350 - f(n) / ymax * 300]).filter(q => q[1] >= 49), col, w, dash);
      if (fr.show.includes('ideal')) curve(n => n, SLATE, 1.5, [6, 5]);
      if (fr.show.includes('family')) [0.6, 0.8, 0.99].forEach(q => { curve(n => M.amdahl(q, n), VCS.rgba(SLATE, 0.9), 1.5); const s = M.amdahl(q, 1024); plot.label(ctx, `p=${q}`, 965, Y(s) + 4, { size: 11, color: th.muted }); });
      if (fr.show.includes('cap')) { plot.line(ctx, [[80, Y(cap)], [960, Y(cap)]], RED, 1.5, [4, 4]); plot.label(ctx, `1/(1−p) = ${cap.toFixed(1)}`, 90, Y(cap) - 6, { size: 12, weight: 700, color: RED }); }
      if (fr.show.includes('amdahl')) curve(n => M.amdahl(p, n), BLUE, 3);
      if (fr.show.includes('gus')) curve(n => M.gustafson(1 - p, n), PURPLE, 3);
      if (fr.show.includes('ovh')) curve(n => M.withOverhead(p, n, c), AMBER, 3);
      fr.mark.forEach(([n, s]) => { plot.point(ctx, X(n), Y(s), 'circle', fr.show.includes('ovh') ? AMBER : fr.show.includes('gus') ? PURPLE : GREEN, 6); plot.label(ctx, s.toFixed(2), X(n) + 9, Y(s) - 8, { size: 12, weight: 700, color: th.text }); });
      const keys = [['ideal', 'S = n', SLATE], ['amdahl', `Amdahl p = ${p}`, BLUE], ['gus', 'Gustafson', PURPLE], ['ovh', `with overhead c = ${c}`, AMBER]].filter(k => fr.show.includes(k[0]));
      keys.forEach(([, l, col], k) => { plot.line(ctx, [[640, 56 + k * 20], [668, 56 + k * 20]], col, 3); plot.label(ctx, l, 676, 60 + k * 20, { size: 12, color: th.text }); });
      head.innerHTML = `<span class="ht-pill">p = ${p}</span><span class="ht-pill b">ceiling ${cap.toFixed(1)}×</span><span class="ht-pill g">overhead c = ${c}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'parallel fraction p', 0.5, 0.999, 0.001, p, v => { p = +v.toFixed(3); kit.setFrames(build(), true); }, v => v.toFixed(3));
    kit.slider(ctrl, 'overhead c', 0, 0.05, 0.001, c, v => { c = +v.toFixed(3); kit.setFrames(build(), true); }, v => v.toFixed(3));
    return { frames: build(), render };
  });
})();
