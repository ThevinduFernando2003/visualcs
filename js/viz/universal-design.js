/* VisualCS simulation — universal design: a WCAG contrast checker for grey text on white with AA/AAA thresholds, a touch-target size checker, the kiosk audit sorted into POUR columns with their universal-design principles, and user-support approaches (all computed by VCS.udesign) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('universal-design', function (kit) {
    const U = VCS.udesign, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Universal design: contrast, targets, POUR audit and help');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let g = 158, px = 30;
    const hex = v => '#' + v.toString(16).padStart(2, '0').repeat(3);
    function build() {
      const w = U.wcag(hex(g), '#ffffff'), t = U.target(px, px);
      return [
        { s: 1, ph: 'contrast', t: `Text ${hex(g)} on white: ${w.r.toFixed(2)}:1 — AA ${w.AA ? 'pass' : 'fail'}, AAA ${w.AAA ? 'pass' : 'fail'}`, x: 'Contrast is (L_light + 0.05)/(L_dark + 0.05) of relative luminances. Normal text needs 4.5:1 for AA and 7:1 for AAA; large text needs 3:1 and 4.5:1. Move the slider to find where each level is reached.' },
        { s: 2, ph: 'target', t: `Touch target ${px}×${px} px — AA ${t.AA ? 'pass' : 'fail'}, AAA ${t.AAA ? 'pass' : 'fail'}`, x: 'WCAG 2.2 asks for at least 24×24 CSS px (AA) and 44×44 px (AAA, criterion 2.5.5). Larger targets support low physical effort and help users with tremor. Fitts’ law says they are faster for everyone too.' },
        { s: 3, ph: 'audit', t: 'Kiosk audit sorted by POUR', x: 'Each problem is filed under the WCAG principle it breaks and tagged with the universal-design principle behind it. Perceivable and operable problems dominate.' },
        { s: 4, ph: 'support', t: 'User support: the right help at the right time', x: 'Quick reference, task-specific help, full explanation and tutorials meet different needs. The kiosk gets context-sensitive help on every screen and a wizard with Back on every step. An assistant would have to stay under user control.', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), w = U.wcag(hex(g), '#ffffff');
      head.innerHTML = `<span class="ht-pill">${hex(g)}: ${w.r.toFixed(2)}:1</span><span class="ht-pill b">target ${px} px</span><span class="ht-pill g">${U.byPour().map(([p, n]) => p[0] + n).join(' ')}</span>`;
      if (fr.ph === 'contrast') {
        ctx.save(); ctx.fillStyle = '#ffffff'; ctx.fillRect(40, 40, 460, 200); ctx.strokeStyle = GREY; ctx.strokeRect(40, 40, 460, 200); ctx.restore();
        plot.label(ctx, 'Buy tickets', 60, 100, { size: 30, weight: 800, color: hex(g) }); plot.label(ctx, 'Choose a film, a time and your seats.', 60, 140, { size: 15, color: hex(g) }); plot.label(ctx, 'Large text: 18 pt+ or 14 pt bold', 60, 200, { size: 22, weight: 800, color: hex(g) });
        const X0 = 540, Y0 = 330, Ys = r => Y0 - Math.log(r) / Math.log(21) * 280, levels = []; for (let v = 0; v <= 255; v += 5) levels.push([X0 + v * 1.4, Ys(U.contrast(hex(v), '#ffffff'))]);
        plot.line(ctx, levels, PURPLE, 2.5); plot.point(ctx, X0 + g * 1.4, Ys(w.r), 'circle', w.AA ? GREEN : RED, 7);
        [[7, 'AAA 7:1', GREEN], [4.5, 'AA 4.5:1', AMBER], [3, 'AA large 3:1', GREY]].forEach(([r, lab, c0]) => { plot.line(ctx, [[X0, Ys(r)], [X0 + 357, Ys(r)]], c0, 1.5, [5, 4]); plot.label(ctx, lab, X0 + 362, Ys(r) + 4, { size: 11, color: c0 }); });
        plot.line(ctx, [[X0, Y0], [X0 + 357, Y0]], th.axis, 1); plot.label(ctx, 'grey level 0 → 255', X0 + 178, Y0 + 18, { size: 11, align: 'center', color: th.muted }); plot.label(ctx, 'contrast (log scale)', X0, 40, { size: 11, color: th.muted });
        calc.textContent = `L(${hex(g)}) = ${U.lum(hex(g)).toFixed(4)} · ratio = (1 + 0.05)/(${U.lum(hex(g)).toFixed(4)} + 0.05) = ${w.r.toFixed(2)} · large text: AA ${U.wcag(hex(g), '#ffffff', true).AA ? '✓' : '✗'}`; return;
      }
      if (fr.ph === 'target') {
        const S = 3, t = U.target(px, px);
        [[24, 'AA 24 px', AMBER], [44, 'AAA 44 px', GREEN]].forEach(([s, lab, c0], q) => { ctx.save(); ctx.strokeStyle = c0; ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.strokeRect(120 + q * 260, 200 - s * S / 2, s * S, s * S); ctx.restore(); plot.label(ctx, lab, 120 + q * 260 + s * S / 2, 200 + s * S / 2 + 20, { size: 12, weight: 800, align: 'center', color: c0 }); });
        ctx.save(); ctx.fillStyle = VCS.rgba(t.AA ? BLUE : RED, 0.75); ctx.fillRect(650, 200 - px * S / 2, px * S, px * S); ctx.restore(); plot.label(ctx, 'Next', 650 + px * S / 2, 205, { size: Math.max(10, px * 0.5), weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, `${px}×${px} px`, 650 + px * S / 2, 200 + px * S / 2 + 20, { size: 12, weight: 800, align: 'center' });
        calc.textContent = `min side ${px} px → AA (≥ 24) ${t.AA ? '✓' : '✗'} · AAA (≥ 44) ${t.AAA ? '✓' : '✗'}`; return;
      }
      if (fr.ph === 'audit') {
        const A = U.audit(), cw = 240, cols = [BLUE, AMBER, GREEN, PURPLE];
        U.POUR.forEach((p, k) => { const x = 10 + k * cw; plot.label(ctx, p, x + cw / 2, 30, { size: 15, weight: 800, align: 'center', color: cols[k] }); A.filter(a => a.pour === p).forEach((a, q) => { const y = 46 + q * 112; ctx.save(); ctx.fillStyle = VCS.rgba(cols[k], 0.12); ctx.fillRect(x + 6, y, cw - 12, 104); ctx.restore(); const words = a.issue.split(' '); let line = '', yy = y + 18; words.forEach(w0 => { if ((line + ' ' + w0).length > 30) { plot.label(ctx, line, x + 14, yy, { size: 11.5, weight: 800 }); yy += 15; line = w0; } else line = line ? line + ' ' + w0 : w0; }); plot.label(ctx, line, x + 14, yy, { size: 11.5, weight: 800 }); plot.label(ctx, a.ud, x + 14, y + 66, { size: 10.5, color: th.muted }); plot.label(ctx, '→ ' + a.fix, x + 14, y + 86, { size: 10.5, color: GREEN }); }); });
        calc.textContent = U.byPour().map(([p, n]) => `${p}: ${n}`).join(' · '); return;
      }
      U.APPROACHES.forEach(([a, w0, note], q) => { const y = 24 + q * 46, col = q < 5 ? BLUE : q < 7 ? PURPLE : AMBER; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.12); ctx.fillRect(30, y, 940, 40); ctx.restore(); plot.label(ctx, a, 44, y + 25, { size: 13, weight: 800, color: col }); plot.label(ctx, w0, 260, y + 18, { size: 11.5 }); plot.label(ctx, note, 260, y + 34, { size: 11, color: th.muted }); });
      calc.textContent = 'types: ' + U.SUPPORT_TYPES.join(', ') + ' · requirements: ' + U.REQUIREMENTS.join(', ');
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'text grey level', 0, 220, 1, g, v => { g = v; kit.setFrames(build(), true); }, v => hex(v));
    kit.slider(ctrl, 'target size (px)', 10, 60, 2, px, v => { px = v; kit.setFrames(build(), true); }, v => `${v} px`);
    return { frames: build(), render };
  });
})();
