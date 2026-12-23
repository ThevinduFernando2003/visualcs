/* VisualCS simulation — codes of ethics: IESL principles mapped to NSPE canons, code sizes, and eight scenarios matched against the clause database of IESL, ECSL, NSPE, ACM/IEEE SE and IFIP (all from VCS.ecodes) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('codes-of-ethics', function (kit) {
    const E = VCS.ecodes, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Codes of ethics: map, size and apply');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8', CC = [BLUE, '#0891b2', GREEN, PURPLE, AMBER];
    function build() {
      const f = [{ s: 1, ph: 'map', t: 'IESL’s eight principles mapped to NSPE’s six canons', x: 'Most IESL principles have an NSPE counterpart. Sustainable engineering and continuing development are explicit only in the IESL code.' },
        { s: 2, ph: 'size', t: 'How big is each code?', x: 'IESL has 45 sub-clauses under eight principles. The ACM/IEEE Software Engineering Code has 80 clauses under eight principles. IFIP’s code has 25 clauses in four parts. NSPE has six canons, each expanded in its rules of practice.' }];
      E.SCENARIOS.forEach((s, k) => f.push({ s: 3, ph: 'scn', k, t: `${s[2] ? 'Offence' : 'Not an offence'}: ${s[0]}`, x: s[3] }));
      f.push({ s: 4, ph: 'cover', t: 'Which codes catch which acts?', x: 'The codes overlap heavily. When several agree, the verdict is clear. The ECSL code is narrow but statutory.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">IESL ${E.sum(E.IESL.map(r => r[2]))} · SE ${E.sum(E.SE.map(r => r[1]))} · IFIP ${E.sum(E.IFIP.map(r => r[1]))}</span><span class="ht-pill b">${E.SCENARIOS.filter(s => s[2]).length}/${E.SCENARIOS.length} offences</span>`;
      if (fr.ph === 'map') {
        E.IESL.forEach((p, k) => { const y = 20 + k * 46; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, E.MAP[k].length ? 0.14 : 0.04); ctx.strokeStyle = E.MAP[k].length ? BLUE : AMBER; ctx.fillRect(20, y, 340, 38); ctx.strokeRect(20, y, 340, 38); ctx.restore(); plot.label(ctx, `${k + 1}. ${p[0]}`, 32, y + 24, { size: 12.5, weight: 800, color: E.MAP[k].length ? th.text : AMBER }); });
        E.NSPE.forEach((c0, j) => { const y = 30 + j * 60; ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.14); ctx.fillRect(600, y, 380, 48); ctx.restore(); const cut = c0.length > 46 ? c0.lastIndexOf(' ', 46) : c0.length; plot.label(ctx, `I.${j + 1} ${c0.slice(0, cut)}`, 612, y + 20, { size: 11.5, weight: 700 }); if (cut < c0.length) plot.label(ctx, c0.slice(cut + 1), 640, y + 38, { size: 11.5, weight: 700 }); });
        E.MAP.forEach((m, k) => m.forEach(j => plot.line(ctx, [[360, 39 + k * 46], [600, 54 + j * 60]], VCS.rgba(PURPLE, 0.7), 2)));
        calc.textContent = `${E.MAP.filter(m => !m.length).length} IESL principles have no NSPE canon: ${E.MAP.map((m, k) => m.length ? null : E.IESL[k][0]).filter(Boolean).join('; ')}`; return;
      }
      if (fr.ph === 'size') {
        const groups = [['IESL', E.IESL.map(r => [r[0], r[2]]), BLUE], ['ACM/IEEE SE', E.SE, PURPLE], ['IFIP', E.IFIP, AMBER]], S = 3.6;
        groups.forEach(([nm, parts, col], g) => { const y = 50 + g * 110; plot.label(ctx, `${nm} — ${E.sum(parts.map(p => p[1]))}`, 20, y - 8, { size: 13, weight: 800, color: col }); let x = 20; parts.forEach(([pn, n], k) => { const w = n * S * 3.3; ctx.save(); ctx.fillStyle = VCS.rgba(col, k % 2 ? 0.5 : 0.8); ctx.fillRect(x, y, w - 2, 40); ctx.restore(); if (w > 34) plot.label(ctx, String(n), x + w / 2, y + 25, { size: 12, weight: 800, align: 'center', color: '#fff' }); x += w; }); });
        plot.label(ctx, `NSPE — ${E.NSPE.length} canons`, 20, 382, { size: 13, weight: 800, color: GREEN });
        calc.textContent = `SE principles: ${E.SE.map(r => `${r[0]} ${r[1]}`).join(' · ')}`; return;
      }
      if (fr.ph === 'scn') {
        const s = E.SCENARIOS[fr.k], hits = E.byCode(s[1]);
        ctx.save(); ctx.fillStyle = VCS.rgba(s[2] ? RED : GREEN, 0.12); ctx.fillRect(20, 16, 960, 60); ctx.restore(); plot.label(ctx, s[0], 36, 44, { size: 15, weight: 800 }); plot.label(ctx, s[3], 36, 66, { size: 12, color: th.muted });
        hits.forEach(([k, ids], j) => { const x = 20 + j * 194, on = ids.length; ctx.save(); ctx.fillStyle = VCS.rgba(CC[j], on ? 0.2 : 0.05); ctx.strokeStyle = on ? CC[j] : GREY; ctx.fillRect(x, 100, 184, 230); ctx.strokeRect(x, 100, 184, 230); ctx.restore(); plot.label(ctx, k, x + 92, 126, { size: 14, weight: 800, align: 'center', color: on ? CC[j] : GREY }); E.CLAUSES.filter(c => c[0] === k && ids.includes(c[1])).forEach((c, q) => { plot.label(ctx, c[1], x + 12, 160 + q * 70, { size: 14, weight: 800, color: CC[j] }); const lines = []; let ln = ''; c[2].split(' ').forEach(w0 => { if ((ln + ' ' + w0).length > 27) { lines.push(ln); ln = w0; } else ln = ln ? ln + ' ' + w0 : w0; }); lines.push(ln); lines.forEach((l0, li) => plot.label(ctx, l0, x + 12, 178 + q * 70 + li * 14, { size: 10.5 })); }); if (!on) plot.label(ctx, '—', x + 92, 220, { size: 18, align: 'center', color: GREY }); });
        plot.label(ctx, s[2] ? 'OFFENCE' : 'NOT AN OFFENCE', 500, 366, { size: 18, weight: 800, align: 'center', color: s[2] ? RED : GREEN });
        calc.textContent = hits.filter(h => h[1].length).map(([k, ids]) => `${k} ${ids.join(', ')}`).join(' · ') || 'no clause engaged'; return;
      }
      E.CODES.forEach((k, j) => plot.label(ctx, k, 470 + j * 110, 26, { size: 12, weight: 800, align: 'center', color: CC[j] }));
      E.SCENARIOS.forEach((s, q) => { const y = 38 + q * 42, hits = E.byCode(s[1]); plot.label(ctx, s[0].length > 52 ? s[0].slice(0, 50) + '…' : s[0], 20, y + 24, { size: 11.5, weight: 700, color: s[2] ? th.text : GREEN }); hits.forEach(([k, ids], j) => { ctx.save(); ctx.fillStyle = ids.length ? VCS.rgba(CC[j], 0.75) : VCS.rgba(GREY, 0.08); ctx.fillRect(420 + j * 110, y + 6, 100, 30); ctx.restore(); if (ids.length) plot.label(ctx, ids.join(','), 470 + j * 110, y + 26, { size: 10.5, weight: 800, align: 'center', color: '#fff' }); }); });
      calc.textContent = 'acts caught: ' + E.coverage().map(([k, n]) => `${k} ${n}`).join(' · ');
    }
    function render(i, fr) { draw(i, fr); }
    return { frames: build(), render };
  });
})();
