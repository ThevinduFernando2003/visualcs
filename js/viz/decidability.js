/* VisualCS simulation — decidability: the diagonal machine paradox, a diagonal table from real machine runs, the census of all 2-state Turing machines with a step limit, the busy beaver champion vs a forever-drifting machine, reductions and the problem classification (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('decidability', function (kit) {
    const Dc = VCS.decide, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Why the halting problem is undecidable, with a census of every two-state Turing machine');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let limit = 60, Cn, Dg;
    function trace(idx, steps = 24) {
      const M = Dc.decode(idx), tape = new Map(); let q = 'A', h = 0; const rows = [];
      for (let k = 0; k <= steps; k++) { rows.push({ q, h, ones: new Set([...tape.entries()].filter(([, v]) => v).map(([p]) => p)) }); if (q === 'H') break; const [wr, mv, nx] = M[q + (tape.get(h) ? '1' : '0')]; if (wr === '1') tape.set(h, 1); else tape.delete(h); h += mv === 'R' ? 1 : -1; q = nx; }
      return rows;
    }
    let drift = null;
    function build() {
      Cn = Dc.census(limit); Dg = Dc.diagonal(limit);
      if (drift == null) for (let i = 0; i < 12 ** 4; i++) { const r = Dc.runSmall(Dc.decode(i), 40); if (r.status === 'unknown') { const tr = trace(i, 20); if (tr[tr.length - 1].ones.size >= 6) { drift = i; break; } } }
      return [
        { s: 1, ph: 'paradox', t: 'Suppose a halting decider H existed…', x: 'D takes a program M, asks H whether M halts on its own description, and does the opposite. Now ask what D does on its own description: every answer is wrong.' },
        { s: 1, ph: 'diag', t: 'The diagonal argument with real machines', x: 'Rows: machines Mᵢ. Columns: inputs wⱼ. Entry: does Mᵢ halt on wⱼ (within the limit)? D flips every diagonal entry, so D disagrees with every Mᵢ somewhere — D is not in any list of machines.' },
        { s: 2, ph: 'census', t: `All ${Cn.total.toLocaleString('en')} two-state machines, limit ${limit} steps`, x: 'Each machine runs from a blank tape. Halted: finished. Loops: a configuration repeated, so it can never halt. Unknown: still running and never repeating — the step limit alone cannot classify it.' },
        { s: 2, ph: 'beaver', t: `Busy beaver: the longest halting run is ${Cn.best.steps} steps`, x: 'Left: the champion that halts after the most steps, leaving 4 ones. Right: a machine that drifts along the tape forever without ever repeating a configuration.' },
        { s: 3, ph: 'reduce', t: 'Reductions spread undecidability', x: 'Arrows A → B mean “A reduces to B”: a decider for B would give a decider for A. Since HALT and A_TM are undecidable, everything they reduce to is undecidable too — Rice’s theorem covers every non-trivial property of program behaviour.' },
        { s: 5, ph: 'classes', t: 'Decidable ⊂ recognisable ⊂ all problems', x: 'Where classic problems live. Decidable: always answerable. Recognisable: “yes” answers can be confirmed by running. Outside: not even that.', end: true }
      ];
    }
    function box(ctx, x, y, w, h, col, txt, sub) { const th = plot.theme(); ctx.fillStyle = th.surface; ctx.fillRect(x, y, w, h); ctx.fillStyle = VCS.rgba(col, 0.14); ctx.fillRect(x, y, w, h); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); plot.label(ctx, txt, x + w / 2, y + h / 2 + (sub ? -2 : 5), { size: 13, weight: 800, align: 'center' }); if (sub) plot.label(ctx, sub, x + w / 2, y + h / 2 + 15, { size: 11, align: 'center', color: th.muted }); }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill g">halt ${Cn.halt}</span><span class="ht-pill b">proved loop ${Cn.loop}</span><span class="ht-pill r">unknown ${Cn.unknown}</span><span class="ht-pill">BB(2) = ${Cn.best.steps} steps, ${Cn.bestOnes.ones} ones</span>`;
      if (fr.ph === 'paradox') {
        const s = Math.ceil(t * 5);
        if (s > 0) box(ctx, 40, 60, 200, 70, BLUE, 'input ⟨M⟩', 'a program');
        if (s > 1) { box(ctx, 320, 60, 240, 70, PURPLE, 'H(⟨M⟩, ⟨M⟩)', 'does M halt on itself?'); plot.arrow(ctx, 240, 95, 320, 95, th.text, { w: 2 }); }
        if (s > 2) { box(ctx, 660, 20, 280, 60, RED, 'H says “halts”', '→ D loops forever'); box(ctx, 660, 110, 280, 60, GREEN, 'H says “loops”', '→ D halts'); plot.arrow(ctx, 560, 90, 660, 50, th.text, { w: 1.8 }); plot.arrow(ctx, 560, 100, 660, 140, th.text, { w: 1.8 }); }
        if (s > 3) { ctx.fillStyle = VCS.rgba(AMBER, 0.15); ctx.fillRect(40, 220, 900, 70); plot.label(ctx, 'Now run D on its own description ⟨D⟩:', 60, 246, { size: 14, weight: 800 }); plot.label(ctx, 'if D halts on ⟨D⟩, then H said “halts”, so D loops — and if D loops, H said “loops”, so D halts.', 60, 272, { size: 13 }); }
        if (s > 4) plot.label(ctx, 'Contradiction either way ⇒ no such H exists: HALT is undecidable.', 500, 340, { size: 17, weight: 800, align: 'center', color: RED });
        calc.textContent = 'the program D is built from H; if H were a real program, so would D be';
        return;
      }
      if (fr.ph === 'diag') {
        const n = Dg.rows.length, cw = 78, x0 = 140, y0 = 40, rh = 34, k = Math.ceil(t * (n + 1));
        Dg.inputs.forEach((w, j) => plot.label(ctx, `w${j} = ${w}`, x0 + j * cw + cw / 2, y0 - 10, { size: 11, weight: 800, align: 'center', mono: true }));
        Dg.rows.forEach((r, i2) => { if (i2 >= k) return; plot.label(ctx, `M${i2} (#${Dc.PICK[i2]})`, x0 - 10, y0 + i2 * rh + 22, { size: 11, weight: 800, align: 'right', mono: true }); r.forEach((c, j) => { const x = x0 + j * cw, y = y0 + i2 * rh, dg = i2 === j; ctx.fillStyle = VCS.rgba(c === 'halt' ? GREEN : c === 'loop' ? RED : GREY, dg ? 0.45 : 0.15); ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4); if (dg) { ctx.strokeStyle = AMBER; ctx.lineWidth = 2.5; ctx.strokeRect(x + 2, y + 2, cw - 4, rh - 4); } plot.label(ctx, c === 'halt' ? 'halts' : c === 'loop' ? 'loops' : '?', x + cw / 2, y + rh / 2 + 4, { size: 11, weight: 700, align: 'center' }); }); });
        if (k > n) { const y = y0 + n * rh + 14; plot.label(ctx, 'D (flip diagonal)', x0 - 10, y + 22, { size: 12, weight: 800, align: 'right', color: AMBER }); Dg.D.forEach((c, j) => { const x = x0 + j * cw; ctx.fillStyle = VCS.rgba(c === 'halt' ? GREEN : RED, 0.4); ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4); ctx.strokeStyle = AMBER; ctx.lineWidth = 2.5; ctx.strokeRect(x + 2, y + 2, cw - 4, rh - 4); plot.label(ctx, c === 'halt' ? 'halts' : 'loops', x + cw / 2, y + rh / 2 + 4, { size: 11, weight: 800, align: 'center' }); }); }
        calc.textContent = 'D differs from M₀ on w₀, from M₁ on w₁, … — so D equals none of the machines, even though it would be a machine if H existed';
        return;
      }
      if (fr.ph === 'census') {
        const parts = [['halt', Cn.halt, GREEN], ['proved loop', Cn.loop, BLUE], ['unknown', Cn.unknown, RED]], X0 = 60, W = 880;
        let x = X0; parts.forEach(([nm, v, col]) => { const w = W * v / Cn.total * Math.min(1, t * 1.3); ctx.fillStyle = VCS.rgba(col, 0.6); ctx.fillRect(x, 40, w, 50); if (w > 80) plot.label(ctx, `${nm} ${v}`, x + w / 2, 70, { size: 13, weight: 800, align: 'center', color: '#fff' }); x += w; });
        const hs = Object.entries(Cn.hist).map(([s, c]) => [+s, c]), mx = Math.max(...hs.map(h2 => h2[1])), bw = 60;
        plot.label(ctx, 'halting machines by number of steps', X0, 130, { size: 12, weight: 800 });
        hs.forEach(([s, c], k) => { const h2 = Math.sqrt(c / mx) * 200 * Math.min(1, t * 1.3), xx = X0 + k * (bw + 20); ctx.fillStyle = VCS.rgba(GREEN, 0.55); ctx.fillRect(xx, 360 - h2, bw, h2); plot.label(ctx, String(c), xx + bw / 2, 354 - h2, { size: 11, weight: 800, align: 'center' }); plot.label(ctx, `${s} step${s > 1 ? 's' : ''}`, xx + bw / 2, 378, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, '(bar height ∝ √count)', X0 + hs.length * 80 + 10, 360, { size: 10, color: th.muted });
        calc.textContent = `raising the limit from 6 to ${limit} changes nothing: the ${Cn.unknown} unknown machines never halt — for 2 states we can prove it (BB(2) = 6), but for larger machines no computable limit suffices`;
        return;
      }
      if (fr.ph === 'beaver') {
        [[Cn.best.i, 'busy beaver champion (halts)', GREEN, 40], [drift, 'drifts forever (never repeats)', RED, 520]].forEach(([idx, nm, col, x0]) => {
          const rows = trace(idx, 24), n = Math.ceil(t * rows.length), lo = -8, hi = 12, cw = 20, rh = 13;
          plot.label(ctx, `${nm} — machine #${idx}`, x0, 24, { size: 12, weight: 800, color: col });
          const M = Dc.decode(idx); plot.label(ctx, Object.entries(M).map(([k, v]) => `${k}→${v.join('')}`).join('  '), x0, 42, { size: 10, mono: true, color: th.muted });
          rows.slice(0, n).forEach((r, k) => { for (let p = lo; p <= hi; p++) { const x = x0 + (p - lo) * cw, y = 52 + k * rh; ctx.fillStyle = r.ones.has(p) ? VCS.rgba(col, 0.7) : VCS.rgba(GREY, 0.08); ctx.fillRect(x, y, cw - 1, rh - 1); if (p === r.h) { ctx.strokeStyle = th.text; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, cw - 1, rh - 1); } } plot.label(ctx, r.q, x0 + (hi - lo + 1) * cw + 6, 52 + k * rh + 10, { size: 9, mono: true, color: r.q === 'H' ? GREEN : th.muted }); });
        });
        calc.textContent = 'filled cells are 1s, the outlined cell is the head; the drifting machine keeps writing new cells, so no configuration ever repeats';
        return;
      }
      if (fr.ph === 'reduce') {
        const N = { H: [140, 90, 'HALT', 'diagonalisation'], A: [140, 270, 'A_TM', 'does M accept w?'], E: [470, 90, 'E_TM', 'is L(M) empty?'], Q: [470, 270, 'EQ_TM', 'L(M₁) = L(M₂)?'], R: [800, 90, 'REGULAR_TM', 'is L(M) regular?'], X: [800, 270, 'Rice', 'any non-trivial property'] };
        const E2 = [['H', 'A'], ['A', 'E'], ['E', 'Q'], ['A', 'R'], ['A', 'X']], n = Math.ceil(t * E2.length);
        E2.slice(0, n).forEach(([a, b]) => plot.arrow(ctx, N[a][0] + (N[b][0] > N[a][0] ? 110 : 0), N[a][1] + (N[b][1] > N[a][1] ? 35 : 0), N[b][0] - (N[b][0] > N[a][0] ? 110 : 0), N[b][1] - (N[b][1] > N[a][1] ? 35 : 0), AMBER, { w: 2.4, label: '≤' }));
        Object.values(N).forEach(([x, y, nm, sub]) => box(ctx, x - 110, y - 35, 220, 70, nm === 'HALT' ? RED : nm === 'Rice' ? PURPLE : BLUE, nm, sub));
        calc.textContent = 'a reduction A ≤ B turns any instance of A into an instance of B with the same answer — so a decider for B would decide A';
        return;
      }
      const rings = [['all problems', GREY, 470, 180], ['recognisable (RE)', AMBER, 380, 140], ['decidable', GREEN, 220, 90]];
      rings.forEach(([nm, col, rx, ry], k) => { if (t * 3 < k) return; ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.fillStyle = VCS.rgba(col, 0.06); ctx.beginPath(); ctx.ellipse(500, 205, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); plot.label(ctx, nm, 500, 205 - ry + 18, { size: 13, weight: 800, align: 'center', color: col }); });
      if (t > 0.7) { const place = { decidable: [[500, 190], [500, 214]], 'recognisable, not decidable': [[500, 98], [500, 315]], 'not even recognisable': [[500, 62]], undecidable: [[300, 360], [700, 360]] }, used = {};
        Dc.PROBLEMS.forEach(([p, st]) => { const ps = place[st] || place.undecidable, k = used[st] = (used[st] || 0); const [x, y] = ps[k % ps.length]; used[st]++; plot.label(ctx, p, x, y, { size: 10.5, weight: 700, align: 'center' }); }); }
      calc.textContent = 'equivalence of CFGs and regularity of L(M) are undecidable (outside the recognisable ring here, as neither they nor their complements are decidable); E_TM is not even recognisable';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'paradox' || fr.ph === 'beaver' ? 2000 : 1400, tt => draw(i, fr, tt)); }
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'step limit'));
    [6, 20, 60, 120].forEach(L => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, L + ' steps'); b.addEventListener('click', () => { limit = L; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    return { frames: build(), render };
  });
})();
