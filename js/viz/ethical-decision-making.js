/* VisualCS simulation — Kallman and Grillo's four steps on the NSPE fire-investigation case: facts and stakeholders, the dilemma, harm and benefit bars for disclose vs keep confidential, rights, Kant questions, the lens vote and the plan, with an urgency slider (all from VCS.kallman) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('ethical-decision-making', function (kit) {
    const K = VCS.kallman, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Kallman–Grillo: the fire investigation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let u = 0;
    const UL = ['none', 'low', 'serious', 'imminent'];
    function build() {
      const d = K.decide(u);
      return [
        { s: 1, ph: 'facts', t: 'Step 1 — facts and stakeholders', x: 'Number the facts and mark those that raise an ethical issue. Then list everyone affected, including the public and the profession.' },
        { s: 2, ph: 'dilemma', t: 'Step 2 — isolate the dilemma', x: 'State it as “should someone do or not do something?”, without answering it yet.' },
        { s: 3, ph: 'conseq', t: 'Step 3(i) — harms and benefits (A–F)', x: 'Score the harm and benefit to each stakeholder if Engineer A discloses or keeps the report confidential. Which alternative gives least harm and most benefit?' },
        { s: 3, ph: 'rights', t: 'Step 3(ii–iii) — rights and duties (G) and Kant (H–P)', x: 'Each alternative abridges someone’s right and neglects a duty. Kant asks who is disrespected, who is treated unlike others, and what would happen if everyone did it.' },
        { s: 4, ph: 'vote', t: `Step 4 — decision: ${d.choice} (${Math.max(d.nDo, d.nNot)}–${Math.min(d.nDo, d.nNot)})`, x: u >= 3 ? 'With imminent danger, public safety takes precedence. Engineer A must notify the appropriate authority (NSPE II.1.a).' : 'Keep the report confidential and pursue a non-identifying research path. Fix the pivot point with a public-safety clause in future engagement letters.', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), c = K.conseq(u), d = K.decide(u);
      head.innerHTML = `<span class="ht-pill">urgency: ${UL[u]}</span><span class="ht-pill b">net: disclose ${c.net.do} · keep ${c.net.not}</span><span class="ht-pill g">${d.choice}</span>`;
      if (fr.ph === 'facts') {
        K.FACTS.forEach(([f, e], k) => { const y = 24 + k * 40; ctx.save(); ctx.fillStyle = VCS.rgba(e ? AMBER : GREY, e ? 0.18 : 0.08); ctx.fillRect(20, y, 640, 34); ctx.restore(); plot.label(ctx, `${k + 1}. ${f}`, 32, y + 22, { size: 12, weight: e ? 800 : 500 }); if (e) plot.label(ctx, 'issue', 648, y + 22, { size: 11, weight: 800, align: 'right', color: AMBER }); });
        K.STAKEHOLDERS.forEach((s, k) => { const y = 24 + k * 46; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.14); ctx.fillRect(700, y, 270, 38); ctx.restore(); plot.label(ctx, s, 835, y + 24, { size: 13, weight: 700, align: 'center' }); });
        calc.textContent = `${K.FACTS.filter(f => f[1]).length} of ${K.FACTS.length} facts raise ethical issues · ${K.STAKEHOLDERS.length} stakeholders`; return;
      }
      if (fr.ph === 'dilemma') {
        ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.12); ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.fillRect(80, 110, 840, 120); ctx.strokeRect(80, 110, 840, 120); ctx.restore();
        plot.label(ctx, 'Should Engineer A disclose the forensic report', 500, 160, { size: 20, weight: 800, align: 'center' }); plot.label(ctx, 'despite the court-approved confidentiality settlement?', 500, 194, { size: 20, weight: 800, align: 'center' });
        [['Confidentiality to client', 'IESL 6 · NSPE III.4', 200], ['Public safety paramount', 'IESL 1 · NSPE II.1', 800]].forEach(([a, b, x]) => { plot.label(ctx, a, x, 290, { size: 15, weight: 800, align: 'center', color: PURPLE }); plot.label(ctx, b, x, 312, { size: 12, align: 'center', color: th.muted }); }); plot.arrow(ctx, 330, 290, 670, 290, RED, { w: 2 }); plot.arrow(ctx, 670, 290, 330, 290, RED, { w: 2 });
        calc.textContent = 'conflicting code provisions — both vital to the profession'; return;
      }
      if (fr.ph === 'conseq') {
        const X = 220, BW = 26, S = 36;
        K.STAKEHOLDERS.forEach((s, k) => { const y = 40 + k * 44; plot.label(ctx, s, X - 14, y + 24, { size: 12, weight: 700, align: 'right' });
          [[c.harmDo[k], RED, 0], [c.benDo[k], GREEN, 1]].forEach(([v, col, j]) => { ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.8); ctx.fillRect(X, y + j * 15, v * S, 13); ctx.restore(); });
          [[c.harmNot[k], RED, 0], [c.benNot[k], GREEN, 1]].forEach(([v, col, j]) => { ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.8); ctx.fillRect(X + 400, y + j * 15, v * S, 13); ctx.restore(); }); });
        plot.label(ctx, `Disclose — harm ${c.H.do}, benefit ${c.B.do}`, X, 26, { size: 13, weight: 800, color: RED }); plot.label(ctx, `Keep confidential — harm ${c.H.not}, benefit ${c.B.not}`, X + 400, 26, { size: 13, weight: 800, color: GREEN });
        plot.label(ctx, '■ harm', X, 372, { size: 11, color: RED }); plot.label(ctx, '■ benefit', X + 70, 372, { size: 11, color: GREEN });
        calc.textContent = `C least harm: ${c.H.do < c.H.not ? 'disclose' : 'keep'} · F most benefit: ${c.B.do > c.B.not ? 'disclose' : 'keep'} · net ${c.net.do} vs ${c.net.not}`; return;
      }
      if (fr.ph === 'rights') {
        K.RIGHTS.forEach(([r, du, a, b], k) => { const y = 24 + k * 62; ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.12); ctx.fillRect(20, y, 960, 54); ctx.restore(); plot.label(ctx, r, 34, y + 22, { size: 12.5, weight: 800 }); plot.label(ctx, '↔ ' + du, 34, y + 42, { size: 11, color: th.muted }); plot.label(ctx, a ? 'abridged by disclosing' : 'abridged by keeping', 966, y + 32, { size: 11.5, weight: 800, align: 'right', color: a ? RED : AMBER }); });
        K.KANT.forEach(([l, q, ans, pref], k) => { const y = 214 + k * 60, ov = u >= 3 && l === 'N/O'; ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.1); ctx.fillRect(20, y, 960, 54); ctx.restore(); plot.label(ctx, `${l}  ${q}`, 34, y + 20, { size: 12.5, weight: 800, color: PURPLE }); plot.label(ctx, ans.length > 150 ? ans.slice(0, ans.lastIndexOf(' ', 148)) + ' …' : ans, 34, y + 40, { size: 10.5, color: th.muted }); plot.label(ctx, ov ? 'disclose' : pref === 'not' ? 'keep' : 'disclose', 966, y + 20, { size: 11.5, weight: 800, align: 'right', color: ov ? RED : GREEN }); });
        calc.textContent = `rights abridged: disclose ${K.RIGHTS.filter(r => r[2]).length} · keep ${K.RIGHTS.filter(r => r[3]).length}${u >= 3 ? ' — imminent danger: public safety takes precedence' : ''}`; return;
      }
      d.vote.forEach(([l, w], k) => { const y = 24 + k * 34, col = w === 'do' ? RED : GREEN; plot.label(ctx, l, 200, y + 22, { size: 13, weight: 700, align: 'right' }); ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.8); ctx.fillRect(w === 'do' ? 220 : 380, y + 4, 150, 26); ctx.restore(); plot.label(ctx, w === 'do' ? 'disclose' : 'keep', (w === 'do' ? 220 : 380) + 75, y + 22, { size: 12, weight: 800, align: 'center', color: '#fff' }); });
      plot.label(ctx, `→ ${d.choice}`, 300, 290, { size: 20, weight: 800, align: 'center', color: d.choice === 'disclose' ? RED : GREEN });
      plot.label(ctx, 'Plan', 600, 40, { size: 15, weight: 800, color: BLUE }); (u >= 3 ? ['Notify the client and the appropriate authority now', 'Record the decision and the evidence of imminent danger', 'Seek legal advice on the court order', 'Propose public-safety carve-outs (pivot point)'] : K.PLAN).forEach((p, k) => { const y = 56 + k * 56; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.1); ctx.fillRect(600, y, 380, 48); ctx.restore(); const cut = p.length > 44 ? p.lastIndexOf(' ', 44) : p.length; plot.label(ctx, `${k + 1}. ${p.slice(0, cut)}`, 612, y + 20, { size: 11.5 }); if (cut < p.length) plot.label(ctx, '   ' + p.slice(cut + 1), 612, y + 38, { size: 11.5 }); });
      calc.textContent = `lenses: keep ${d.nNot} · disclose ${d.nDo} · disclosure wins on net benefit from urgency ${K.flip()} (net 2u − 8 vs 6 − 3u)`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'urgency of public danger', 0, 3, 1, u, v => { u = v; kit.setFrames(build(), true); }, v => UL[v]);
    return { frames: build(), render };
  });
})();
