/* VisualCS simulation — requirements engineering: stakeholders, F/NF/domain classification, ambiguity checking, MoSCoW, release planning (greedy vs optimal knapsack) and the traceability matrix (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('requirements-engineering', function (kit) {
    const Q = VCS.reqe, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Requirements for a bus e-ticket app classified, checked, prioritised, planned into a release and traced to tests');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const TC = { F: BLUE, N: AMBER, D: PURPLE }, TN = { F: 'Functional', N: 'Non-functional', D: 'Domain' };
    const MC = { M: RED, S: AMBER, C: BLUE, W: GREY }, MN = { M: 'Must', S: 'Should', C: 'Could', W: 'Won’t (this time)' };
    let cap = 40;
    const ease = x => x * x * (3 - 2 * x);
    function build() {
      return [
        { s: 0, ph: 'stake', t: `${Q.STAKE.length} stakeholders, ${Q.REQS.length} requirements`, x: 'Each requirement comes from someone. Missing a stakeholder (the payment provider, the operations team) means missing whole classes of requirements.' },
        { s: 1, ph: 'classify', t: 'Functional, non-functional or domain?', x: 'Functional: what the system does. Non-functional: how well (speed, availability, security). Domain: rules from the application area — here fare regulation and transport law.' },
        { s: 2, ph: 'check', t: 'Is each requirement testable?', x: 'Vague words (fast, user-friendly, etc.) are flagged, and non-functional requirements need a number or a named standard. Untestable requirements are rewritten.' },
        { s: 3, ph: 'moscow', t: 'MoSCoW prioritisation', x: 'Must-haves define the minimum viable release; Shoulds are important; Coulds are nice to have; Won’t-haves are explicitly out of scope this time.' },
        { s: 4, ph: 'plan', t: `Release planning for ${cap} story points`, x: 'All Musts first. Then fill the remaining capacity: greedy by value per point, versus the exact 0/1 knapsack optimum.' },
        { s: 5, ph: 'trace', t: 'Traceability matrix', x: 'Rows are requirements, columns are tests. An empty row is a requirement nobody verifies — a gap to close before acceptance.', end: true }
      ];
    }
    function card(ctx, x, y, w, r, col, extra) {
      const th = plot.theme(); ctx.fillStyle = th.surface; ctx.fillRect(x, y, w, 24); ctx.fillStyle = VCS.rgba(col, 0.14); ctx.fillRect(x, y, w, 24); ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.strokeRect(x, y, w, 24);
      plot.label(ctx, r.id, x + 6, y + 16, { size: 11, weight: 800, mono: true, color: col });
      if (extra) plot.label(ctx, extra, x + w - 6, y + 16, { size: 10, weight: 800, mono: true, align: 'right', color: th.muted });
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), P = Q.plan(cap), T = Q.trace();
      head.innerHTML = `<span class="ht-pill b">${Q.REQS.filter(r => r.type === 'F').length} functional</span><span class="ht-pill">${Q.REQS.filter(r => r.type === 'N').length} non-functional · ${Q.REQS.filter(r => r.type === 'D').length} domain</span><span class="ht-pill r">${Q.REQS.filter(r => !Q.check(r).testable).length} untestable</span><span class="ht-pill g">coverage ${Q.REQS.length - T.uncovered.length}/${Q.REQS.length}</span>`;
      if (fr.ph === 'stake') {
        Q.STAKE.forEach(([nm, ic], k) => { const y = 40 + k * 72; ctx.fillStyle = VCS.rgba(PURPLE, 0.1); ctx.fillRect(20, y - 22, 200, 44); plot.label(ctx, `${ic} ${nm}`, 32, y + 5, { size: 14, weight: 800 }); });
        const n = Math.ceil(t * Q.REQS.length);
        Q.REQS.slice(0, n).forEach((r, k) => {
          const y = 22 + k * 30, x = 360, sy = 40 + r.who * 72;
          plot.arrow(ctx, 222, sy, x - 4, y + 12, VCS.rgba(TC[r.type], 0.6), { w: 1.2 });
          card(ctx, x, y, 44, r, TC[r.type]);
          plot.label(ctx, r.text.length > 82 ? r.text.slice(0, 80) + '…' : r.text, x + 52, y + 16, { size: 11, color: th.text });
        });
        calc.textContent = Q.STAKE.map(([nm], k) => `${nm}: ${Q.REQS.filter(r => r.who === k).length}`).join(' · ');
        return;
      }
      if (fr.ph === 'classify') {
        const cols = ['F', 'N', 'D'], cx = c => 40 + cols.indexOf(c) * 320;
        cols.forEach(c => { ctx.fillStyle = VCS.rgba(TC[c], 0.07); ctx.fillRect(cx(c), 50, 300, 330); plot.label(ctx, `${TN[c]} (${Q.REQS.filter(r => r.type === c).length})`, cx(c) + 150, 40, { size: 14, weight: 800, align: 'center', color: TC[c] }); });
        const placed = {};
        Q.REQS.forEach((r, k) => {
          const slot = (placed[r.type] = (placed[r.type] || 0) + 1) - 1, start = k / Q.REQS.length * 0.6, p = ease(Math.max(0, Math.min(1, (t - start) / 0.4)));
          const x0 = 470, y0 = 0, x1 = cx(r.type) + 8, y1 = 60 + slot * 52, x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p;
          card(ctx, x, y, 284, r, TC[r.type]);
          if (p > 0.95) { const tx = r.text.length > 46 ? r.text.slice(0, 45) + '…' : r.text; plot.label(ctx, tx, x + 8, y + 40, { size: 10, color: th.muted }); }
        });
        calc.textContent = 'non-functional requirements apply to the whole system — they often decide the architecture';
        return;
      }
      if (fr.ph === 'check') {
        const n = Math.ceil(t * Q.REQS.length);
        Q.REQS.slice(0, n).forEach((r, k) => {
          const c = Q.check(r), y = 26 + k * 30, ok = c.testable;
          plot.label(ctx, ok ? '✔' : '✘', 22, y + 4, { size: 15, weight: 800, color: ok ? GREEN : RED });
          plot.label(ctx, r.id, 44, y + 4, { size: 12, weight: 800, mono: true, color: TC[r.type] });
          let x = 86; const words = r.text.split(' ');
          for (const w of words) {
            const bare = w.toLowerCase().replace(/[^a-z-]/g, ''), bad = c.hits.includes(bare) && bare !== 'should';
            ctx.font = `${bad ? 800 : 500} 11.5px system-ui, sans-serif`; const ww = ctx.measureText(w + ' ').width; if (x + ww > 880) { plot.label(ctx, '…', x, y + 4, { size: 11 }); break; }
            if (bad) { ctx.fillStyle = VCS.rgba(RED, 0.18); ctx.fillRect(x - 1, y - 9, ww - 3, 17); }
            plot.label(ctx, w, x, y + 4, { size: 11.5, weight: bad ? 800 : 500, color: bad ? RED : th.text }); x += ww;
          }
          if (r.type === 'N') plot.label(ctx, c.measurable ? 'measurable' : 'no metric', 985, y + 4, { size: 10, weight: 800, align: 'right', color: c.measurable ? GREEN : RED });
        });
        calc.textContent = t > 0.98 ? Object.entries(Q.REWRITE).map(([k, v]) => `${k}′ → ${v}`).join('   ') : 'scanning for vague words and missing metrics…';
        return;
      }
      if (fr.ph === 'moscow') {
        const cols = ['M', 'S', 'C', 'W'];
        cols.forEach((m, j) => {
          const xs = 30 + j * 245, items = Q.REQS.filter(r => r.mos === m), pts = items.reduce((s, r) => s + r.pts, 0);
          ctx.fillStyle = VCS.rgba(MC[m], 0.07); ctx.fillRect(xs, 50, 225, 330);
          plot.label(ctx, `${MN[m]}`, xs + 112, 30, { size: 14, weight: 800, align: 'center', color: MC[m] });
          plot.label(ctx, `${items.length} items · ${pts} pts`, xs + 112, 46, { size: 11, align: 'center', color: th.muted });
          items.forEach((r, k) => { if (t * 4 > j + k / items.length) card(ctx, xs + 10, 60 + k * 32, 205, r, MC[m], `v${r.val} · ${r.pts}pt`); });
        });
        calc.textContent = `Musts need ${Q.REQS.filter(r => r.mos === 'M').reduce((s, r) => s + r.pts, 0)} points — the floor for any release`;
        return;
      }
      if (fr.ph === 'plan') {
        if (!P.ok) { plot.label(ctx, `Musts need ${P.mustPts} points but capacity is ${cap}: no valid release.`, 40, 180, { size: 16, weight: 800, color: RED }); plot.label(ctx, 'Negotiate: move a Must to Should, split it, or add capacity.', 40, 210, { size: 13, color: th.muted }); calc.textContent = 'infeasible'; return; }
        const W = 900, sc = W / Math.max(cap, P.mustPts + 1), x0 = 50;
        [['Greedy (value ÷ points)', P.greedy, P.gVal, P.gPts], ['Optimal (0/1 knapsack)', P.opt, P.oVal, P.oPts]].forEach(([nm, sel, v, pts], j) => {
          const y = 70 + j * 150; plot.label(ctx, `${nm}: value ${v}, ${pts}/${cap} points`, x0, y - 14, { size: 14, weight: 800, color: j ? GREEN : BLUE });
          ctx.strokeStyle = th.axis; ctx.strokeRect(x0, y, cap * sc, 50);
          let x = x0; const all = [...P.must, ...sel], upto = Math.ceil(t * all.length);
          all.slice(0, upto).forEach(r => { const w = r.pts * sc; ctx.fillStyle = VCS.rgba(MC[r.mos], 0.3); ctx.fillRect(x, y, w - 2, 50); plot.label(ctx, r.id, x + w / 2, y + 22, { size: 12, weight: 800, mono: true, align: 'center' }); plot.label(ctx, `${r.pts}pt v${r.val}`, x + w / 2, y + 40, { size: 9, mono: true, align: 'center', color: th.muted }); x += w; });
        });
        plot.label(ctx, `Musts ${P.mustPts} pts (red) · remaining ${P.left} pts filled with Should (amber) / Could (blue)`, x0, 380, { size: 12, color: th.muted });
        calc.textContent = P.gVal === P.oVal ? `greedy matches the optimum (${P.oVal})` : `greedy ${P.gVal} vs optimal ${P.oVal}: the ratio rule left ${cap - P.gPts} points unused`;
        return;
      }
      const tests = Q.TESTS, x0 = 150, cw = 70, rh = 27, y0 = 40;
      tests.forEach((tt, j) => plot.label(ctx, tt[0], x0 + j * cw + cw / 2, y0 - 10, { size: 12, weight: 800, mono: true, align: 'center' }));
      const n = Math.ceil(t * Q.REQS.length);
      Q.REQS.forEach((r, k) => {
        const y = y0 + k * rh, un = !T.cover[r.id].length;
        plot.label(ctx, `${r.id}`, 30, y + 18, { size: 12, weight: 800, mono: true, color: k < n && un ? RED : TC[r.type] });
        plot.label(ctx, MN[r.mos].split(' ')[0], 80, y + 18, { size: 10, color: th.muted });
        tests.forEach((tt, j) => { const x = x0 + j * cw; ctx.strokeStyle = th.axis; ctx.lineWidth = 0.6; ctx.strokeRect(x, y, cw, rh); if (k < n && tt[1].includes(r.id)) plot.label(ctx, '✔', x + cw / 2, y + 19, { size: 14, weight: 800, align: 'center', color: GREEN }); });
        if (k < n && un) { ctx.fillStyle = VCS.rgba(RED, 0.1); ctx.fillRect(x0, y, tests.length * cw, rh); plot.label(ctx, 'no test', x0 + tests.length * cw + 10, y + 18, { size: 11, weight: 800, color: RED }); }
      });
      calc.textContent = `untested: ${T.uncovered.join(', ')} — R3 and R8 must be rewritten before a test can be written; R12 is a Won’t-have`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1400, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'capacity (points)', 15, 70, 1, cap, v => { cap = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
