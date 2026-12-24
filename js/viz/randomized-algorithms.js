/* VisualCS simulation — randomised algorithms: hiring on sorted vs shuffled candidates, quicksort comparisons with last vs random pivots on sorted input (slider n), Karger's contraction of two joined 4-cliques step by step, and the LCG cycle, from VCS.rand */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('randomized-algorithms', function (kit) {
    const R = VCS.rand, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Let the algorithm roll the dice');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed';
    let n = 120, seed = 3;
    const POS = [[120, 110], [260, 60], [260, 200], [380, 130], [620, 130], [740, 200], [740, 60], [880, 110]];
    function build() {
      const r = R.rng(seed), f = [];
      const ranks = Array.from({ length: 12 }, (_, i) => i + 1), sh = R.shuffle(ranks, r);
      f.push({ s: 0, kind: 'hire', order: ranks, t: `Candidates in increasing order: all ${ranks.length} hired`, x: 'Worst case for HIRE-ASSISTANT: every candidate beats the last, so we pay the hiring fee n times.' });
      f.push({ s: 0, kind: 'hire', order: sh, t: `Randomly permuted first: ${R.hire(sh).length} hires (expected H₁₂ = ${R.harmonic(12).toFixed(2)})`, x: 'Candidate i is hired only if it is the best of the first i — probability 1/i. Randomising enforces this for every input.' });
      const sorted = Array.from({ length: n }, (_, i) => i), qd = R.quicksort(sorted, 'last').comps; let qr = 0; const runs = []; for (let t = 0; t < 40; t++) { const c = R.quicksort(sorted, r).comps; runs.push(c); qr += c; } qr /= 40;
      f.push({ s: 2, kind: 'qs', qd, qr, runs, t: `Sorted input, n = ${n}: last-element pivot ${qd} comparisons vs random pivot ≈ ${qr.toFixed(0)}`, x: `The last-element pivot splits n into 0 and n − 1 every time: n(n − 1)/2. A random pivot expects 2(n + 1)Hₙ − 4n = ${R.expectedQS(n).toFixed(0)} on any input (Las Vegas: always sorted).` });
      let run; const rk = R.rng(seed * 31 + 1); for (let t = 0; t < 50; t++) { run = R.karger(8, R.G8, rk); if (run.cut === 2) break; }
      f.push({ s: 4, kind: 'k', lab: Array.from({ length: 8 }, (_, i) => i), step: -1, run, t: 'Karger: two 4-cliques joined by 2 edges — minimum cut 2', x: 'Pick a uniformly random edge, merge its endpoints, keep parallel edges, drop self-loops; stop at two super-vertices.' });
      run.log.forEach((L, k) => f.push({ s: 4, kind: 'k', lab: L.lab, step: k, run, t: `Contract ${L.u}–${L.v}: ${8 - k - 1} vertices, ${L.edges} edges left`, x: k === run.log.length - 1 ? `Cut found: ${run.cut} edges. One run succeeds with probability ≥ 2/(n(n − 1)) = 1/28; here about ${(R.kargerTrials(1000, seed) * 100).toFixed(0)}% of runs do (Monte Carlo — repeat and keep the best).` : 'A minimum-cut edge is rarely chosen because there are few of them — that is why contraction usually preserves the min cut.' }));
      f.push({ s: 5, kind: 'lcg', t: 'LCG xᵢ₊₁ = 7·xᵢ mod 11 from seed 1: full period 10; a = 5 cycles after 5', x: 'Pseudorandom numbers are deterministic; a good a and prime m give the full period m − 1. Common choice: m = 2³¹ − 1, a = 16807.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'hire') {
        const h = new Set(R.hire(fr.order)), bw = 70; let best = 0;
        fr.order.forEach((rk, j) => { const x = 80 + j * bw, hh = rk * 24, hired = h.has(j); ctx.save(); ctx.fillStyle = VCS.rgba(hired ? GREEN : BLUE, hired ? 0.8 : 0.3); ctx.fillRect(x, 340 - hh, bw - 14, hh); ctx.restore(); plot.label(ctx, String(rk), x + (bw - 14) / 2, 336 - hh, { size: 12, weight: 700, align: 'center', color: th.text }); if (hired) plot.label(ctx, 'hire', x + (bw - 14) / 2, 362, { size: 11, weight: 700, align: 'center', color: GREEN }); best = Math.max(best, rk); });
        plot.label(ctx, 'candidate rank (taller = better), in interview order', 80, 30, { size: 13, weight: 700, color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.order.length} candidates</span><span class="ht-pill g">${h.size} hires</span><span class="ht-pill b">Hₙ = ${R.harmonic(fr.order.length).toFixed(2)}</span>`;
      } else if (fr.kind === 'qs') {
        const mx = fr.qd, sy = v => 340 - v / mx * 280;
        [[fr.qd, 'last-element pivot', RED, 200], [fr.qr, 'random pivot (mean of 40)', GREEN, 520]].forEach(([v, l, c, x]) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.75); ctx.fillRect(x, sy(v), 180, 340 - sy(v)); ctx.restore(); plot.label(ctx, `${Math.round(v)}`, x + 90, sy(v) - 8, { size: 15, weight: 800, align: 'center', color: c }); plot.label(ctx, l, x + 90, 362, { size: 13, weight: 700, align: 'center', color: th.text }); });
        fr.runs.forEach((v, k) => plot.point(ctx, 760 + (k % 10) * 18, sy(v), 'circle', VCS.rgba(GREEN, 0.7), 4));
        plot.label(ctx, 'each random run', 840, sy(fr.qr) - 22, { size: 11, color: th.muted, align: 'center' });
        plot.line(ctx, [[180, 340], [960, 340]], th.axis, 1);
        head.innerHTML = `<span class="ht-pill">n = ${n}, sorted input</span><span class="ht-pill b">${fr.qd} vs ${fr.qr.toFixed(0)}</span><span class="ht-pill g">${(fr.qd / fr.qr).toFixed(1)}× fewer</span>`;
      } else if (fr.kind === 'k') {
        const E = fr.step < 0 ? R.G8 : null; const lab = fr.lab;
        const groups = {}; lab.forEach((g, v) => (groups[g] = groups[g] || []).push(v));
        const cen = g => { const vs = groups[g]; return [vs.reduce((a, v) => a + POS[v][0], 0) / vs.length, vs.reduce((a, v) => a + POS[v][1], 0) / vs.length + 60]; };
        const edges = R.G8.map(([a, b]) => [lab[a], lab[b]]).filter(([a, b]) => a !== b);
        const cnt = {}; edges.forEach(([a, b]) => { const k = a < b ? a + ',' + b : b + ',' + a; cnt[k] = (cnt[k] || 0) + 1; });
        Object.entries(cnt).forEach(([k, c]) => { const [a, b] = k.split(',').map(Number), [x1, y1] = cen(a), [x2, y2] = cen(b), cross = (a <= 3) !== (b <= 3) && groups[a].every(v => v <= 3) !== groups[b].every(v => v <= 3); plot.line(ctx, [[x1, y1], [x2, y2]], cross ? RED : VCS.rgba(th.axis, 0.8), 1.5 + c); if (c > 1) plot.label(ctx, '×' + c, (x1 + x2) / 2 + 6, (y1 + y2) / 2 - 4, { size: 11, weight: 700, color: AMBER }); });
        Object.keys(groups).forEach(g => { const [x, y] = cen(+g), m = groups[g].length; plot.circle(ctx, x, y, 14 + 4 * Math.sqrt(m), PURPLE, { fill: VCS.rgba(PURPLE, 0.2), lw: 2 }); plot.label(ctx, groups[g].join(''), x, y + 5, { size: 12, weight: 800, align: 'center', color: th.text }); });
        void E;
        head.innerHTML = `<span class="ht-pill">${Object.keys(groups).length} super-vertices</span><span class="ht-pill b">${edges.length} edges</span><span class="ht-pill g">min cut 2 (red)</span>`;
      } else {
        const seq = R.lcg(7, 11, 1, 10), seq5 = R.lcg(5, 11, 1, 5), cx = 300, cy = 200, rr = 140;
        const P = v => { const a = -Math.PI / 2 + (v - 1) / 10 * 2 * Math.PI; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; };
        for (let v = 1; v <= 10; v++) { const [x, y] = P(v); plot.circle(ctx, x, y, 16, BLUE, { fill: VCS.rgba(BLUE, 0.12), lw: 1.5 }); plot.label(ctx, String(v), x, y + 5, { size: 12, weight: 700, align: 'center', color: th.text }); }
        let prev = 1; seq.forEach(v => { const [x1, y1] = P(prev), [x2, y2] = P(v); plot.arrow(ctx, x1, y1, x2, y2, VCS.rgba(GREEN, 0.8), { w: 1.6 }); prev = v; });
        plot.label(ctx, 'a = 7: ' + seq.join(' → '), 520, 150, { size: 14, weight: 700, color: GREEN });
        plot.label(ctx, 'a = 5: ' + seq5.join(' → ') + ' → …', 520, 190, { size: 14, weight: 700, color: AMBER });
        plot.label(ctx, 'xᵢ₊₁ = a·xᵢ mod 11, x₀ = 1', 520, 230, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">m = 11</span><span class="ht-pill g">a = 7: period 10</span><span class="ht-pill b">a = 5: period 5</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'quicksort n', 20, 400, 10, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'seed', 1, 20, 1, seed, v => { seed = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
