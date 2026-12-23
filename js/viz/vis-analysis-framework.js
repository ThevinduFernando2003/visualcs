/* VisualCS simulation — visualisation analysis framework: classify the columns of a district table by attribute type and ordering direction, derive trade balance as a diverging bar chart, classify search tasks in the 2×2 grid, list the channels an attribute may use (expressiveness) ranked by effectiveness, and walk the nested model's threats and validation (all computed by VCS.visfw) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('vis-analysis-framework', function (kit) {
    const F = VCS.visfw, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'What, why, how and the nested model');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const TYPE_COL = { categorical: BLUE, ordinal: AMBER, quantitative: GREEN };
    let ai = 4, li = 1;
    function build() {
      const col = F.COLS[ai], t = F.attrType(col), lv = F.NESTED[li];
      return [
        { s: 1, ph: 'types', t: `Data abstraction: “${col}” is ${t.type}, ${t.direction}`, x: `Each column gets an attribute type. Categorical columns have no order; ordinal ones have an order but no arithmetic; quantitative ones allow arithmetic. Ordered columns also have a direction — sequential, diverging or cyclic. Here: ${t.note}.` },
        { s: 2, ph: 'derive', t: 'Derived attribute: trade balance = exports − imports', x: 'The minister asks which districts run a deficit, and neither raw column answers that. Deriving the balance gives a diverging attribute with a meaningful zero, so it gets a diverging bar chart, sorted, with deficits on one side.' },
        { s: 3, ph: 'task', t: 'Task abstraction: the four search actions', x: 'Search depends on what the user already knows. If both the target and its location are known, it is lookup; if only the target is known, locate; if only the location, browse; if neither, explore. Queries then identify one target, compare some, or summarise all.' },
        { s: 4, ph: 'chan', t: `Channels allowed for ${t.type} “${col}”`, x: t.type === 'categorical' ? 'Expressiveness: a categorical attribute may only use identity channels, because a magnitude channel would suggest an order that does not exist. Spatial region and hue work best.' : 'Expressiveness: an ordered attribute needs a magnitude channel, because hue or shape cannot show order. Effectiveness: give the most important attribute the channel at the top of the ranking.' },
        { s: 5, ph: 'nested', t: `Nested model — ${lv[0]}`, x: `Threat: ${lv[1]}. Before building (upstream): ${lv[2]}. After building (downstream): ${lv[3]}. An error at an outer level cascades inward, so a perfect inner level cannot fix it.`, end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), col = F.COLS[ai], t = F.attrType(col), bal = F.derive();
      head.innerHTML = `<span class="ht-pill">${col}: ${t.type} / ${t.direction}</span><span class="ht-pill b">balance ${bal.map(v => (v > 0 ? '+' : '') + v).join(' ')}</span><span class="ht-pill g">level: ${F.NESTED[li][0]}</span>`;
      if (fr.ph === 'types') {
        const rows = [F.COLS, ...F.ROWS.map(r => r.map(String))];
        plot.table(ctx, 10, 20, rows, { colW: [104, 86, 84, 100, 128, 150, 76, 76], rowH: 30, head: true, size: 11.5, mono: true, fill: (r, k) => { const tt = F.attrType(F.COLS[k]), c0 = TYPE_COL[tt.type]; return VCS.rgba(c0, k === ai ? (r ? 0.32 : 0.45) : r ? 0.07 : 0.16); } });
        F.COLS.forEach((c, k) => { const tt = F.attrType(c), x = 10 + [0, 104, 190, 274, 374, 502, 652, 728][k]; plot.label(ctx, tt.type.slice(0, 5), x + 4, 252, { size: 11, weight: 800, color: TYPE_COL[tt.type] }); plot.label(ctx, tt.direction, x + 4, 270, { size: 11, color: th.muted }); });
        [['categorical', BLUE], ['ordinal', AMBER], ['quantitative', GREEN]].forEach(([n, c0], q) => { plot.circle(ctx, 30 + q * 180, 320, 7, c0, { fill: c0 }); plot.label(ctx, n, 44 + q * 180, 325, { size: 13, weight: 800, color: c0 }); });
        plot.label(ctx, 'key: district (unique) · values: the other seven columns', 600, 325, { size: 12.5, color: th.muted });
        calc.textContent = F.COLS.map(c => { const tt = F.attrType(c); return `${c}: ${tt.type}/${tt.direction}`; }).join(' · '); return;
      }
      if (fr.ph === 'derive') {
        const idx = bal.map((v, q) => q).sort((a, b) => bal[a] - bal[b]), mx = Math.max(...bal.map(Math.abs)), zx = 520, S = 340 / mx;
        plot.line(ctx, [[zx, 30], [zx, 360]], th.axis, 1.5); plot.label(ctx, '0', zx, 378, { size: 11, align: 'center', color: th.muted });
        idx.forEach((q, r) => { const y = 50 + r * 50, v = bal[q], c0 = v < 0 ? RED : BLUE; ctx.save(); ctx.fillStyle = VCS.rgba(c0, 0.75); ctx.fillRect(v < 0 ? zx + v * S : zx, y, Math.abs(v) * S, 30); ctx.restore(); plot.label(ctx, F.ROWS[q][0], v < 0 ? zx + 8 : zx - 8, y + 20, { size: 12.5, weight: 800, align: v < 0 ? 'left' : 'right' }); plot.label(ctx, (v > 0 ? '+' : '') + v, v < 0 ? zx + v * S - 6 : zx + v * S + 6, y + 20, { size: 12, mono: true, align: v < 0 ? 'right' : 'left', color: c0 }); });
        plot.label(ctx, '◀ deficit', 60, 30, { size: 13, weight: 800, color: RED }); plot.label(ctx, 'surplus ▶', 960, 30, { size: 13, weight: 800, align: 'right', color: BLUE });
        calc.textContent = 'sorted: ' + idx.map(q => `${F.ROWS[q][0]} ${bal[q]}`).join(', ') + ' — channel: position/length on a common scale; diverging hue as a second cue'; return;
      }
      if (fr.ph === 'task') {
        const x0 = 200, y0 = 70, W = 220, H = 120;
        plot.label(ctx, 'location known', x0 + W / 2, y0 - 14, { size: 13, weight: 800, align: 'center' }); plot.label(ctx, 'location unknown', x0 + W * 1.5, y0 - 14, { size: 13, weight: 800, align: 'center' });
        plot.label(ctx, 'target known', x0 - 14, y0 + H / 2 + 4, { size: 13, weight: 800, align: 'right' }); plot.label(ctx, 'target unknown', x0 - 14, y0 + H * 1.5 + 4, { size: 13, weight: 800, align: 'right' });
        [[true, true], [true, false], [false, true], [false, false]].forEach(([tk, lk], q) => { const x = x0 + (lk ? 0 : W), y = y0 + (tk ? 0 : H), c0 = [BLUE, GREEN, AMBER, PURPLE][q]; ctx.save(); ctx.fillStyle = VCS.rgba(c0, 0.14); ctx.fillRect(x + 3, y + 3, W - 6, H - 6); ctx.restore(); plot.label(ctx, F.search(tk, lk), x + W / 2, y + H / 2 + 7, { size: 22, weight: 800, align: 'center', color: c0 }); });
        plot.label(ctx, 'query', 700, 90, { size: 14, weight: 800 }); [['identify', '1 target'], ['compare', 'some'], ['summarise', 'all']].forEach(([a, b], q) => plot.label(ctx, `${a} — ${b}`, 700, 120 + q * 26, { size: 13, mono: true, color: PURPLE }));
        plot.label(ctx, 'targets', 700, 230, { size: 14, weight: 800 }); plot.label(ctx, F.TARGETS.slice(0, 6).join(', '), 700, 256, { size: 12, color: th.muted }); plot.label(ctx, F.TARGETS.slice(6).join(', '), 700, 276, { size: 12, color: th.muted });
        calc.textContent = 'analyse: ' + F.ACTIONS.analyse.join(', ') + ' · search: ' + F.ACTIONS.search.join(', ') + ' · query: ' + F.ACTIONS.query.join(', '); return;
      }
      if (fr.ph === 'chan') {
        const cat = t.type === 'categorical';
        [[F.MAGNITUDE, 'Magnitude channels (ordered attributes)', 40, !cat], [F.IDENTITY, 'Identity channels (categorical attributes)', 560, cat]].forEach(([L, title, x0, on]) => {
          plot.label(ctx, title, x0, 30, { size: 13.5, weight: 800, color: on ? GREEN : GREY });
          L.forEach((n, q) => { const y = 48 + q * 32, w = 300 * (1 - q / (L.length + 1)); ctx.save(); ctx.fillStyle = VCS.rgba(on ? GREEN : GREY, on ? 0.6 - q * 0.04 : 0.15); ctx.fillRect(x0, y, w, 22); ctx.restore(); plot.label(ctx, `${q + 1}. ${n}`, x0 + 6, y + 16, { size: 12, weight: on && q === 0 ? 800 : 500, color: on ? th.text : th.muted }); });
        });
        plot.label(ctx, cat ? `✓ “${col}” has no order` : `✓ “${col}” is ordered`, 560, 250, { size: 12.5, weight: 800, color: cat ? BLUE : GREEN }); plot.label(ctx, cat ? 'identity channels fit; best: spatial region, hue' : `magnitude channel; best: ${F.MAGNITUDE[0]}`, 560, 270, { size: 12.5, color: cat ? BLUE : GREEN });
        plot.label(ctx, 'more effective ▲ / less effective ▼', 560, 300, { size: 12, color: th.muted });
        calc.textContent = `allowed for ${col}: ${F.channelsFor(t).join(', ')}`; return;
      }
      const cols = [PURPLE, BLUE, AMBER, GREEN];
      F.NESTED.forEach((n, q) => { const pad = q * 34, x = 20 + pad, y = 20 + pad, w = 520 - 2 * pad, h = 360 - 2 * pad, on = q === li; ctx.save(); ctx.fillStyle = VCS.rgba(cols[q], on ? 0.22 : 0.06); ctx.fillRect(x, y, w, h); ctx.strokeStyle = cols[q]; ctx.lineWidth = on ? 3 : 1.2; ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, n[0], x + 10, y + 22, { size: 13, weight: 800, color: cols[q] }); });
      const lv = F.NESTED[li];
      [['Threat', lv[1], RED], ['Validate upstream (before)', lv[2], BLUE], ['Validate downstream (after)', lv[3], GREEN]].forEach(([a, b, c0], q) => { plot.label(ctx, a, 570, 60 + q * 100, { size: 13, weight: 800, color: c0 }); const words = b.split(' '); let line = '', yy = 86 + q * 100; words.forEach(w0 => { if ((line + ' ' + w0).length > 46) { plot.label(ctx, line, 570, yy, { size: 12.5 }); yy += 18; line = w0; } else line = line ? line + ' ' + w0 : w0; }); plot.label(ctx, line, 570, yy, { size: 12.5 }); });
      calc.textContent = 'cascade: ' + F.NESTED.map(n => n[0]).join(' → ') + ' (an outer error makes inner work pointless)';
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'attribute', 0, F.COLS.length - 1, 1, ai, v => { ai = v; kit.setFrames(build(), true); }, v => F.COLS[v]);
    kit.slider(ctrl, 'nested level', 0, 3, 1, li, v => { li = v; kit.setFrames(build(), true); }, v => F.NESTED[v][0]);
    return { frames: build(), render };
  });
})();
