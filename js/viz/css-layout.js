/* VisualCS simulation — CSS cascade and layout: specificity scores, the cascade ranking of six declarations, content-box vs border-box, the flexbox algorithm round by round with max-width freezing (slider: container width), flex shrinking and grid fr tracks, from VCS.web */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('css-layout', function (kit) {
    const W = VCS.web, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Cascade, box model, flexbox and grid');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    const COL = [BLUE, PURPLE, AMBER];
    let CW = 600;
    const r2 = v => Math.round(v * 100) / 100;
    function build() {
      const f = [], fl = W.flex(CW, W.FLEX_GROW.items), R = fl.rounds, cs = W.cascade();
      f.push({ s: 0, kind: 'spec', t: [...new Set(W.CASCADE.filter(d => !d.inline).map(d => d.sel))].map(s => `${s} (${W.specificity(s).join(',')})`).join(' · '), x: 'Compare ids, then classes, then types.' });
      f.push({ s: 1, kind: 'cascade', cs, t: `winner: ${cs.winner.src} — importance first, then inline, then specificity, then order`, x: 'The cascade sorts by several keys in turn.' });
      f.push({ s: 2, kind: 'box', t: 'same width: 300 — content-box total 350 px; border-box total 300 px with 250 px of content', x: 'box-sizing decides what width means.' });
      f.push({ s: 3, kind: 'flex', fl, round: 0, t: R.length ? `${fl.grow ? 'free space' : 'overflow'} ${r2(Math.abs(R[0].free))} px → targets ${Object.values(R[0].target).map(r2).join(', ')}${Object.values(R[0].viol).some(v => v) ? ' → an item breaks its limit → clamp and freeze' : ' → no limits broken'}` : 'no flexible items', x: fl.grow ? 'Grow: share free space by flex-grow.' : 'Shrink: share overflow by flex-shrink × basis.' });
      f.push({ s: 4, kind: 'flex', fl, round: R.length - 1, final: true, t: `final sizes ${fl.sizes.join(' / ')} (sum ${r2(fl.sizes.reduce((a, b) => a + b, 0))}) after ${R.length} round${R.length > 1 ? 's' : ''}`, x: 'Frozen items keep their clamped size; the rest share again.' });
      f.push({ s: 5, kind: 'grid', t: `shrink 300 + 200 into 400 → ${W.flex(400, W.FLEX_SHRINK.items).sizes.join(' / ')} · grid 200px 1fr 2fr → ${W.gridTracks(800, [200, '1fr', '2fr'], 20).sizes.join(' / ')}`, x: 'Shrink weighs by basis; fr shares leftover space.', end: true });
      return f;
    }
    const bar = (ctx, x, y, w, h, c, a, txt, th) => { ctx.fillStyle = VCS.rgba(c, a); ctx.fillRect(x, y, w, h); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h); if (txt) plot.label(ctx, txt, x + w / 2, y + h / 2 + 5, { size: 13, weight: 800, align: 'center', color: th.text }); };
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'spec') {
        const rows = [...new Set(W.CASCADE.filter(d => !d.inline).map(d => d.sel))].map(s => [s, W.specificity(s)]).concat([['#nav .item a:hover', W.specificity('#nav .item a:hover')], [':where(#a) p', W.specificity(':where(#a) p')], [':is(#a, .b) p', W.specificity(':is(#a, .b) p')]]);
        ['selector', 'A ids', 'B classes', 'C types'].forEach((h, k) => plot.label(ctx, h, [30, 420, 560, 700][k], 40, { size: 13, weight: 800, color: th.muted }));
        rows.forEach(([s, v], k) => { const y = 74 + k * 44; plot.label(ctx, s, 30, y, { size: 15, mono: true, weight: 700, color: th.text }); v.forEach((n, q) => { plot.label(ctx, String(n), [440, 590, 725][q], y, { size: 18, weight: 800, align: 'center', color: n ? COL[q] : th.muted }); }); });
        head.innerHTML = '<span class="ht-pill">SPECIFICITY</span>';
      } else if (fr.kind === 'cascade') {
        plot.label(ctx, 'rank', 30, 40, { size: 13, weight: 800, color: th.muted }); plot.label(ctx, 'declaration', 90, 40, { size: 13, weight: 800, color: th.muted }); plot.label(ctx, 'decided by', 560, 40, { size: 13, weight: 800, color: th.muted });
        fr.cs.ranked.forEach(([src, k], j) => { const y = 80 + j * 52, win = j === 0, why = k[0] ? '!important' : k[1] ? 'inline style' : `specificity (${k.slice(2, 5).join(',')})`; ctx.fillStyle = VCS.rgba(win ? GREEN : th.muted, win ? 0.2 : 0.06); ctx.fillRect(20, y - 26, 940, 40); plot.label(ctx, `${j + 1}`, 40, y, { size: 16, weight: 800, align: 'center', color: win ? GREEN : th.text }); plot.label(ctx, src, 90, y, { size: 15, mono: true, weight: 700, color: th.text }); plot.label(ctx, why, 560, y, { size: 14, weight: 700, color: k[0] ? RED : k[1] ? AMBER : BLUE }); });
        head.innerHTML = `<span class="ht-pill">CASCADE</span><span class="ht-pill g">color: ${fr.cs.winner.value}</span>`;
      } else if (fr.kind === 'box') {
        [['content-box', 350, 300, 60], ['border-box', 300, 250, 540]].forEach(([n, tot, con, x]) => { const s = 1.2; plot.label(ctx, `box-sizing: ${n}; width: 300px`, x, 50, { size: 14, mono: true, weight: 700, color: th.text }); ctx.fillStyle = VCS.rgba(AMBER, 0.35); ctx.fillRect(x, 80, tot * s, 260); ctx.fillStyle = VCS.rgba(GREEN, 0.25); ctx.fillRect(x + 5 * s, 86, (tot - 10) * s, 248); ctx.fillStyle = VCS.rgba(BLUE, 0.3); ctx.fillRect(x + 25 * s, 110, con * s, 200); plot.label(ctx, `content ${con}`, x + tot * s / 2, 215, { size: 15, weight: 800, align: 'center', color: th.text }); plot.label(ctx, 'padding 20', x + tot * s / 2, 102, { size: 12, align: 'center', color: th.text }); plot.label(ctx, `total ${tot} px`, x + tot * s / 2, 372, { size: 16, weight: 800, align: 'center', color: tot === 300 ? GREEN : RED }); });
        plot.label(ctx, 'amber = border 5 · green = padding 20 · blue = content', 500, 420, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">BOX MODEL</span>';
      } else if (fr.kind === 'flex') {
        const fl = fr.fl, it = W.FLEX_GROW.items, sc = 900 / Math.max(CW, 300), x0 = 50;
        plot.label(ctx, `flex container ${CW} px · items basis 100 / 100 / 100, grow 1 / 2 / 1, C max-width 150`, 50, 36, { size: 14, weight: 700, color: th.text });
        ctx.strokeStyle = th.muted; ctx.setLineDash([5, 4]); ctx.strokeRect(x0, 60, CW * sc, 90); ctx.setLineDash([]);
        let x = x0; it.forEach((p, k) => { bar(ctx, x, 70, p.basis * sc, 70, COL[k], 0.25, `${p.name} basis ${p.basis}`, th); x += p.basis * sc; });
        plot.label(ctx, 'start: every item at its flex-basis', x0, 170, { size: 13, color: th.muted });
        const rd = fl.rounds[fr.round]; let y = 200;
        if (rd) { plot.label(ctx, `round ${fr.round + 1}: ${fl.grow ? 'free' : 'overflow'} ${r2(Math.abs(rd.free))} px`, x0, y, { size: 14, weight: 800, color: th.text }); y += 14; x = x0;
          it.forEach((p, k) => { const v = fr.final ? fl.sizes[k] : (rd.target[k] != null ? rd.target[k] : fl.sizes[k]), over = !fr.final && rd.viol[k] < 0; bar(ctx, x, y, v * sc, 70, over ? RED : COL[k], 0.35, `${p.name} ${r2(v)}`, th); if (over) plot.label(ctx, `> max 150 → clamp, freeze`, x + v * sc / 2, y + 92, { size: 12, weight: 800, align: 'center', color: RED }); x += v * sc; }); }
        if (fr.final) plot.label(ctx, `sum = ${r2(fl.sizes.reduce((a, b) => a + b, 0))} px`, x0, 330, { size: 15, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">FLEXBOX</span><span class="ht-pill b">${fl.grow ? 'grow' : 'shrink'} mode</span><span class="ht-pill ${fr.final ? 'g' : 'b'}">round ${fr.round + 1} of ${fl.rounds.length}</span>`;
      } else {
        const fs = W.flex(400, W.FLEX_SHRINK.items), g = W.gridTracks(800, [200, '1fr', '2fr'], 20), sc = 1.1;
        plot.label(ctx, 'flex-shrink: 300 + 200 into a 400 px container (overflow 100, weighted 300 : 200)', 40, 40, { size: 14, weight: 700, color: th.text });
        let x = 40; W.FLEX_SHRINK.items.forEach((p, k) => { bar(ctx, x, 56, p.basis * sc, 44, COL[k], 0.12, `${p.name} basis ${p.basis}`, th); x += p.basis * sc; });
        x = 40; fs.sizes.forEach((v, k) => { bar(ctx, x, 110, v * sc, 44, COL[k], 0.4, `${W.FLEX_SHRINK.items[k].name} ${v}`, th); x += v * sc; });
        plot.line(ctx, [[40 + 400 * sc, 50], [40 + 400 * sc, 164]], RED, 2, [5, 4]); plot.label(ctx, '400', 40 + 400 * sc + 6, 70, { size: 12, weight: 800, color: RED });
        plot.label(ctx, 'grid-template-columns: 200px 1fr 2fr; width 800; gap 20', 40, 230, { size: 14, mono: true, weight: 700, color: th.text });
        const s2 = 1.15; x = 40; g.sizes.forEach((v, k) => { bar(ctx, x, 250, v * s2, 80, COL[k], 0.35, `${['200px', '1fr', '2fr'][k]} = ${v}`, th); x += v * s2; if (k < 2) { ctx.fillStyle = VCS.rgba(th.muted, 0.2); ctx.fillRect(x, 250, 20 * s2, 80); x += 20 * s2; } });
        plot.label(ctx, `1fr = (800 − 200 − 2 × 20) / 3 = ${r2(g.unit)} px`, 40, 370, { size: 14, weight: 800, color: GREEN });
        head.innerHTML = '<span class="ht-pill">SHRINK + GRID</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'flex container width (px)', 240, 800, 20, CW, v => { CW = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)} px`);
    return { frames: build(), render };
  });
})();
