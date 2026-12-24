/* VisualCS simulation — amortised analysis: inserts into a doubling table (slider n), actual cost bars spiking at each expansion against the flat amortised charge of 3, then the running actual total staying under 3i with the gap equal to the stored credit / potential Φ = 2·num − size, from VCS.amort */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('amortized-analysis', function (kit) {
    const A = VCS.amort, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Spiky actual cost, flat amortised cost');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed';
    let n = 33;
    function build() {
      const R = A.table(n), f = [];
      const marks = [1, 2, 3, 5, 9, 17, 33, 65].filter(k => k <= n);
      const sFor = k => k <= 2 ? 0 : k <= 5 ? 4 : k <= 9 ? 1 : k <= 17 ? 2 : 3;
      const msgs = { 0: 'Start with a 1-slot table; inserting when full allocates double and copies everything.', 4: 'Insert i costs i when i − 1 is a power of 2 (copy the full table), otherwise 1.', 1: 'Aggregate: the running total stays below 3i — copies sum to 1 + 2 + 4 + … < 2n.', 2: 'Accounting: charge 3 per insert. The gap between 3i and the actual total is the credit, and it never drops below zero.', 3: 'Potential: Φ = 2·num − size is exactly that saved credit — it falls to its minimum just after each doubling and pays for the next copy.' };
      marks.forEach(k => { const r = R[k - 1]; f.push({ s: sFor(k), k, t: `Insert #${k}: actual cost ${r.c}${r.expanded && k > 1 ? ` (copy ${k - 1} items into a table of ${r.size})` : ''}`, x: msgs[sFor(k)] }); });
      f.push({ s: 5, k: n, t: `${n} inserts: total ${R[n - 1].total} ≤ 3n = ${3 * n} · credit left ${R[n - 1].credit} · Φ = ${R[n - 1].phi}`, x: 'Each insert is O(1) amortised even though single inserts cost O(n). With deletions, halve only below one-quarter full so the bound still holds.', end: true });
      return f.map(fr => Object.assign(fr, { R }));
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), R = fr.R, k = fr.k, N = R.length;
      const x0 = 70, W = 900, bw = W / N, sx = j => x0 + (j - 0.5) * bw;
      // top: actual cost bars
      const maxC = Math.max(...R.map(r => r.c)), y1 = 180, h1 = 150, sy1 = c => y1 - c / maxC * h1;
      plot.line(ctx, [[x0, y1], [x0 + W, y1]], th.axis, 1);
      R.slice(0, k).forEach((r, j) => { ctx.save(); ctx.fillStyle = VCS.rgba(r.expanded && r.i > 1 ? RED : BLUE, 0.75); ctx.fillRect(x0 + j * bw + 1, sy1(r.c), Math.max(1, bw - 2), y1 - sy1(r.c)); ctx.restore(); if (r.expanded && r.i > 1 && bw > 6) plot.label(ctx, String(r.c), sx(r.i), sy1(r.c) - 4, { size: 11, weight: 700, align: 'center', color: RED }); });
      plot.line(ctx, [[x0, sy1(3)], [x0 + W, sy1(3)]], GREEN, 2, [6, 4]);
      plot.label(ctx, 'actual cost cᵢ', x0, 22, { size: 12, weight: 700, color: BLUE }); plot.label(ctx, 'amortised ĉ = 3', x0 + 160, sy1(3) - 6, { size: 12, weight: 700, color: GREEN });
      // bottom: cumulative
      const y2 = 385, h2 = 160, maxT = 3 * N, sy2 = v => y2 - v / maxT * h2;
      plot.line(ctx, [[x0, y2], [x0 + W, y2]], th.axis, 1);
      plot.line(ctx, R.map((r, j) => [sx(j + 1), sy2(3 * r.i)]), GREEN, 2, [6, 4]);
      const pts = R.slice(0, k).map((r, j) => [sx(j + 1), sy2(r.total)]);
      ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.18); ctx.beginPath(); R.slice(0, k).forEach((r, j) => { const p = [sx(j + 1), sy2(3 * r.i)]; j ? ctx.lineTo(...p) : ctx.moveTo(...p); }); for (let j = k - 1; j >= 0; j--) ctx.lineTo(...pts[j]); ctx.closePath(); ctx.fill(); ctx.restore();
      plot.line(ctx, pts, AMBER, 2.5);
      plot.label(ctx, 'running total Σcᵢ', x0, 228, { size: 12, weight: 700, color: AMBER }); plot.label(ctx, '3i', x0 + W, sy2(3 * N) + 14, { size: 12, weight: 700, align: 'right', color: GREEN });
      const r = R[k - 1]; plot.label(ctx, `credit = 3i − Σc = ${r.credit}  (Φ = ${r.phi})`, x0 + W, y2 - 8, { size: 12, weight: 700, align: 'right', color: PURPLE });
      head.innerHTML = `<span class="ht-pill">insert ${k}/${N}</span><span class="ht-pill b">table ${r.num}/${r.size}</span><span class="ht-pill g">total ${r.total} ≤ ${3 * k}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'inserts n', 9, 65, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
