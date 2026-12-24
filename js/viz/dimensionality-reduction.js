/* VisualCS simulation — dimensionality reduction: relative distance contrast falling with dimension, MDS moving six towns until map distances match a road-distance table (stress per snapshot), FastMap pivots and cosine-law coordinates on a 5-object matrix with the residual second axis, and random projection of 1000-dimensional points with a histogram of distance ratios against the Johnson–Lindenstrauss band (slider: k); from VCS.aml */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('dimensionality-reduction', function (kit) {
    const A = VCS.aml, plot = VCS.plot, D = A.DATA;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Dimensionality reduction');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let k = 200; const X = A.highDim(20, 1000), dims = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000], CR = A.contrast(dims), MD = A.mds(D.cities.D, 2, { eta: 0.002, steps: 300 }), FM = A.fastmap(D.fastmap, 2, 3);
    function build() {
      const f = [];
      f.push({ s: 0, cr: true, t: CR.map(c => `d=${c.d}: ${c.rc.toFixed(2)}`).join(' · '), x: 'Relative contrast (D_max − D_min)/D_min of distances from one query to 200 uniform points.' });
      MD.snaps.forEach((sn, q) => { if (q % 2 === 0 || q === MD.snaps.length - 1) f.push({ s: 2, md: sn, t: `MDS iteration ${sn.it}: stress ${sn.stress.toFixed(4)}`, x: 'Each point moves along the summed pull/push of every distance that is too long or too short.' }); });
      f.push({ s: 3, fm: 0, t: `FastMap axis 1: pivots O${FM.iters[0].a + 1}, O${FM.iters[0].b + 1} (d = ${FM.iters[0].dab}); x = ${FM.iters[0].x.map(v => v.toFixed(3)).join(', ')}`, x: 'x_y = (d_ay² + d_ab² − d_by²)/(2 d_ab): the cosine law along the pivot line.' });
      f.push({ s: 4, fm: 1, t: `Axis 2 on residual distances d′² = d² − Δx²: pivots O${FM.iters[1].a + 1}, O${FM.iters[1].b + 1}; x = ${FM.iters[1].x.map(v => v.toFixed(3)).join(', ')}`, x: 'The big gap is used up by axis 1, so axis 2 spreads points within each group.' });
      const rp = A.randomProjection(X, k), jl = A.jlDim(20, 0.5);
      f.push({ s: 5, rp, t: `k = ${k}: distance ratios ${rp.min.toFixed(3)}–${rp.max.toFixed(3)} (mean ${rp.mean.toFixed(3)}) · JL for 20 points, ε = 0.5: k ≥ ${jl}`, x: 'Each ratio is projected distance / original distance for one of the 190 pairs.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.cr) {
        const bx = 90, by = 40, bw = 820, bh = 320, mx = Math.log10(CR[0].rc), mn = Math.log10(CR[CR.length - 1].rc) - 0.2;
        CR.forEach((c, q) => { const x = bx + q / (CR.length - 1) * bw, y = by + bh - (Math.log10(c.rc) - mn) / (mx - mn) * bh; plot.circle(ctx, x, y, 7, BLUE, { fill: VCS.rgba(BLUE, 0.8) }); plot.label(ctx, c.rc.toFixed(c.rc < 10 ? 2 : 0), x, y - 14, { size: 12, weight: 800, align: 'center', mono: true }); plot.label(ctx, `d=${c.d}`, x, by + bh + 22, { size: 12, align: 'center', color: th.muted }); if (q) { const p = CR[q - 1]; plot.line(ctx, [[bx + (q - 1) / (CR.length - 1) * bw, by + bh - (Math.log10(p.rc) - mn) / (mx - mn) * bh], [x, y]], VCS.rgba(BLUE, 0.6), 2); } });
        plot.label(ctx, 'relative contrast (log scale) — nearest and farthest neighbours look alike as d grows', bx, 24, { size: 13, weight: 800, color: th.muted });
        head.innerHTML = '<span class="ht-pill">CURSE</span><span class="ht-pill b">distance concentration</span><span class="ht-pill g">10 dimensions</span>';
      } else if (fr.md) {
        const Y = fr.md.Y, xs = Y.map(p => p[0]), ys = Y.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), sc = Math.min(560 / (x1 - x0 || 1), 340 / (y1 - y0 || 1));
        const P = Y.map(p => [60 + (p[0] - x0) * sc, 40 + (p[1] - y0) * sc]), N = D.cities.names;
        for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) { const dm = Math.hypot(Y[a][0] - Y[b][0], Y[a][1] - Y[b][1]), err = (dm - D.cities.D[a][b]) / D.cities.D[a][b]; plot.line(ctx, [P[a], P[b]], VCS.rgba(err > 0 ? RED : BLUE, Math.min(0.8, 0.1 + Math.abs(err))), 1 + Math.min(4, Math.abs(err) * 6)); }
        P.forEach((p, q) => { plot.circle(ctx, p[0], p[1], 8, GREEN, { fill: VCS.rgba(GREEN, 0.85) }); plot.label(ctx, N[q], p[0] + 10, p[1] - 8, { size: 13, weight: 800 }); });
        plot.label(ctx, `stress ${fr.md.stress.toFixed(4)}`, 760, 60, { size: 20, weight: 800, mono: true, color: PURPLE });
        plot.label(ctx, 'red = too long · blue = too short', 760, 96, { size: 12, color: th.muted });
        const S = MD.snaps, sx = 700, sy = 140, sw = 260, sh = 200; S.forEach((s, q) => { if (!q) return; const p = S[q - 1]; plot.line(ctx, [[sx + (q - 1) / (S.length - 1) * sw, sy + sh - p.stress / S[0].stress * sh], [sx + q / (S.length - 1) * sw, sy + sh - s.stress / S[0].stress * sh]], s.it <= fr.md.it ? PURPLE : VCS.rgba(PURPLE, 0.2), 2); });
        head.innerHTML = `<span class="ht-pill">MDS</span><span class="ht-pill b">iteration ${fr.md.it}</span><span class="ht-pill g">6 towns</span>`;
      } else if (fr.fm != null) {
        const it = FM.iters[fr.fm], L = 120, R = 880, mx = Math.max(...it.x, 1e-9), mn = Math.min(...it.x, 0);
        plot.line(ctx, [[L, 200], [R, 200]], th.muted, 2);
        it.x.forEach((v, q) => { const x = L + (v - mn) / (mx - mn || 1) * (R - L), piv = q === it.a || q === it.b, c = q < 3 ? BLUE : AMBER; plot.circle(ctx, x, 200, piv ? 14 : 10, c, { fill: VCS.rgba(c, 0.8), lw: piv ? 4 : 1.5 }); plot.label(ctx, `O${q + 1}`, x, 200 - 24 - (q % 3) * 18, { size: 14, weight: 800, align: 'center', color: c }); plot.label(ctx, v.toFixed(3), x, 236 + (q % 3) * 18, { size: 12, mono: true, align: 'center' }); });
        const rows = [['', 'O1', 'O2', 'O3', 'O4', 'O5'], ...D.fastmap.map((r, a) => [`O${a + 1}`, ...r.map(String)])];
        plot.table(ctx, 300, 300, rows, { colW: [60, 60, 60, 60, 60, 60], rowH: 20, head: true, size: 11, fill: (r, c) => (r && c && (r - 1 === it.a || r - 1 === it.b) && (c - 1 === it.a || c - 1 === it.b) && r !== c ? VCS.rgba(PURPLE, 0.25) : null) });
        plot.label(ctx, `axis ${fr.fm + 1}: pivots O${it.a + 1} and O${it.b + 1}`, 120, 60, { size: 18, weight: 800, color: PURPLE });
        head.innerHTML = `<span class="ht-pill">FASTMAP</span><span class="ht-pill b">axis ${fr.fm + 1}</span><span class="ht-pill g">cosine law</span>`;
      } else if (fr.rp) {
        const bins = 30, lo = 0.4, hi = 1.6, h = new Array(bins).fill(0); fr.rp.ratios.forEach(r => { const b = Math.floor((r - lo) / (hi - lo) * bins); if (b >= 0 && b < bins) h[b]++; });
        const mx = Math.max(...h), bx = 80, by = 50, bw = 840, bh = 290;
        h.forEach((v, q) => { const hh = v / mx * bh; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.75); ctx.fillRect(bx + q * bw / bins, by + bh - hh, bw / bins - 2, hh); ctx.restore(); });
        [0.5, 1, 1.5].forEach(v => { const x = bx + (v - lo) / (hi - lo) * bw; plot.line(ctx, [[x, by], [x, by + bh]], v === 1 ? GREEN : RED, 2, [6, 4]); plot.label(ctx, v === 1 ? 'ratio 1' : v < 1 ? '1 − ε' : '1 + ε', x, by + bh + 20, { size: 12, weight: 800, align: 'center', color: v === 1 ? GREEN : RED }); });
        plot.label(ctx, `190 pairwise distance ratios after projecting 1000 → ${k} dimensions (ε = 0.5 band dashed)`, bx, 30, { size: 13, weight: 800, color: th.muted });
        head.innerHTML = `<span class="ht-pill">RANDOM PROJECTION</span><span class="ht-pill b">k = ${k}</span><span class="ht-pill g">JL lemma</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'projection dimension k', 5, 400, 5, k, v => { k = +v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
