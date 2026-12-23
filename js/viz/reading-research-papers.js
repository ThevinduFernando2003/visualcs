/* VisualCS simulation — reading research papers: the three passes as a staircase of time and depth, the five Cs, paper types from abstracts, shared citations across four reference lists, and the survey time budget with a second-pass share slider (all from VCS.readpap) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('reading-research-papers', function (kit) {
    const R = VCS.readpap, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Three passes, then a survey');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const COL = ['#2563eb', '#7c3aed', '#16a34a'], RED = '#dc2626', AMBER = '#d97706', SLATE = '#475569';
    let p2 = 0.25;
    const key = R.keyPapers(R.BIBS);
    function build() {
      const b = R.budget(40, p2, 0.3), f = [];
      R.PASSES.forEach((p, k) => f.push({ s: k === 0 ? 0 : k + 1, ph: 'pass', k, t: `${p.name} (${p.time}): ${p.out.toLowerCase()}`, x: p.steps.join('; ') + '.' }));
      f.splice(1, 0, { s: 1, ph: 'fivec', t: 'After the first pass: the five Cs', x: 'Category, context, correctness, contributions and clarity. If the paper is irrelevant, beyond your background or built on invalid assumptions, stop here.' });
      R.ABSTRACTS.forEach((a, k) => { if (k % 2 === 0) f.push({ s: 4, ph: 'type', k, t: `Paper types: “${a.slice(0, 48)}…” → ${R.paperType(a)}`, x: 'Knowing the type tells you what evidence to expect: a vision paper argues, an experiment measures, a benchmark supplies data.' }); });
      f.push({ s: 5, ph: 'cite', t: `Shared citations: ${key[0][0]} is cited by ${key[0][1]} of 4 recent papers`, x: 'Do a first pass on 3–5 recent papers and list their references. Works and authors that recur are the key papers and key researchers — read them next, then iterate.' });
      f.push({ s: 5, ph: 'budget', t: `Survey of 40 papers: ${b.hours.toFixed(1)} h with passes vs ${b.naive.toFixed(0)} h reading everything fully`, x: `${b.n2} papers get a second pass and ${b.n3} a third. Move the slider: the expensive passes are what cost time, so filter hard.`, end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), b = R.budget(40, p2, 0.3);
      head.innerHTML = `<span class="ht-pill">3 passes · 5 Cs</span><span class="ht-pill b">key: ${key[0][0]}</span><span class="ht-pill g">${b.hours.toFixed(1)} h / 40 papers</span>`;
      if (fr.ph === 'pass') {
        R.PASSES.forEach((p, k) => { const on = k <= fr.k, x = 60 + k * 300, h = 70 + k * 90, y = 360 - h; ctx.save(); ctx.fillStyle = VCS.rgba(COL[k], on ? 0.8 : 0.15); ctx.fillRect(x, y, 260, h); ctx.restore(); plot.label(ctx, p.name, x + 130, y + 26, { size: 15, weight: 800, align: 'center', color: on ? '#fff' : th.muted }); plot.label(ctx, p.time, x + 130, y + 48, { size: 12, align: 'center', color: on ? '#fff' : th.muted }); });
        const p = R.PASSES[fr.k]; p.steps.forEach((s, q) => plot.label(ctx, `• ${s}`, 60, 34 + q * 19, { size: 12, color: COL[fr.k] }));
        plot.label(ctx, 'depth and time →', 940, 380, { size: 11.5, align: 'right', color: th.muted });
        calc.textContent = `${p.name}: about ${p.min} min → ${p.out}`; return;
      }
      if (fr.ph === 'fivec') {
        R.FIVE_C.forEach(([c, q], k) => { const y = 30 + k * 66; ctx.save(); ctx.fillStyle = VCS.rgba(COL[0], 0.85); ctx.fillRect(60, y, 170, 52); ctx.restore(); plot.label(ctx, c, 145, y + 32, { size: 16, weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, q, 250, y + 31, { size: 13 }); });
        calc.textContent = 'Stop if: not relevant · no background · invalid assumptions'; return;
      }
      if (fr.ph === 'type') {
        R.ABSTRACTS.forEach((a, k) => { const y = 30 + k * 56, on = k === fr.k, t = R.paperType(a); plot.label(ctx, `“${a}”`, 40, y + 22, { size: 12.5, weight: on ? 800 : 400, color: on ? th.text : th.muted }); ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, on ? 0.85 : 0.25); ctx.fillRect(720, y, 250, 36); ctx.restore(); plot.label(ctx, t, 845, y + 23, { size: 12.5, weight: 800, align: 'center', color: on ? '#fff' : th.muted }); });
        calc.textContent = `→ ${R.paperType(R.ABSTRACTS[fr.k])}`; return;
      }
      if (fr.ph === 'cite') {
        R.BIBS.forEach((bb, k) => { const x = 40 + k * 150; plot.label(ctx, bb.p, x + 65, 30, { size: 12, weight: 800, align: 'center' }); bb.refs.forEach((r, q) => { const top = key[0][0] === r || key[1][0] === r; ctx.save(); ctx.fillStyle = VCS.rgba(top ? RED : SLATE, top ? 0.8 : 0.2); ctx.fillRect(x, 44 + q * 40, 130, 32); ctx.restore(); plot.label(ctx, r, x + 65, 65 + q * 40, { size: 12, weight: 700, align: 'center', color: top ? '#fff' : th.text }); }); });
        key.slice(0, 6).forEach(([r, n], q) => { const y = 50 + q * 50; plot.label(ctx, r, 760, y + 18, { size: 12, align: 'right' }); ctx.save(); ctx.fillStyle = VCS.rgba(n >= 3 ? RED : SLATE, 0.75); ctx.fillRect(770, y, n * 48, 28); ctx.restore(); plot.label(ctx, String(n), 776 + n * 48, y + 19, { size: 12, weight: 800 }); });
        calc.textContent = `citation counts: ${key.map(([r, n]) => `${r} ${n}`).join(' · ')}`; return;
      }
      const bars = [['First passes', 40 * 10 / 60, COL[0]], ['Second passes', b.n2 * 60 / 60, COL[1]], ['Third passes', b.n3 * 240 / 60, COL[2]]];
      let x = 120; const sc = 780 / b.naive;
      plot.label(ctx, 'with passes', 110, 120, { size: 13, weight: 800, align: 'right' }); plot.label(ctx, 'all in full', 110, 240, { size: 13, weight: 800, align: 'right' });
      bars.forEach(([n, h, c]) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.8); ctx.fillRect(x, 95, h * sc, 40); ctx.restore(); plot.label(ctx, `■ ${n}: ${h.toFixed(1)} h`, 120 + bars.indexOf(bars.find(z => z[0] === n)) * 230, 170, { size: 12, weight: 700, color: c }); x += h * sc; }); plot.label(ctx, `${b.hours.toFixed(1)} h`, x + 10, 121, { size: 13, weight: 800 });
      ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.6); ctx.fillRect(120, 215, b.naive * sc, 40); ctx.restore(); plot.label(ctx, `${b.naive.toFixed(0)} h`, 130, 241, { size: 13, weight: 800, color: '#fff' });
      plot.label(ctx, `saving: ${(100 * (1 - b.hours / b.naive)).toFixed(0)}% of the reading time`, 500, 320, { size: 15, weight: 800, align: 'center', color: COL[2] });
      calc.textContent = `40×10 + ${b.n2}×60 + ${b.n3}×240 = ${b.mins} min = ${b.hours.toFixed(1)} h`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'share given a second pass', 0.05, 0.6, 0.05, p2, v => { p2 = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${Math.round(v * 100)}%`);
    return { frames: build(), render };
  });
})();
