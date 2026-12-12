/* VisualCS simulation — graphical linear programming: constraints cut the plane, corners are evaluated, the objective line slides to the optimum; what-if sliders */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('prescriptive-analytics', function (kit) {
    const LP = VCS.lp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const split = kit.h('div', { class: 'pl-split' }); kit.stage.appendChild(split);
    const cv = kit.h('div', {}); split.appendChild(cv);
    const side = kit.h('div', { class: 'gt-side' }); split.appendChild(side);
    const C = plot.canvas(cv, 600, 460, 'Feasible region, constraint lines and objective line');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const COL = ['#2563eb', '#dc2626', '#d97706', '#7c3aed', '#0891b2'];
    const f = v => String(Math.round(v * 100) / 100).replace('-', '−');
    let pid = 'bakery', P, R, SH, span, stepT = 5;
    const load = id => { pid = id; P = JSON.parse(JSON.stringify(LP.presets[id].P)); };
    load('bakery');
    const zstr = () => `${P.sense} z = ${f(P.c[0])}x + ${f(P.c[1])}y`;
    function build() {
      R = LP.solve(P); SH = LP.shadow(P);
      const ext = [];
      P.cons.forEach(c => { if (c.a[0] > 0) ext.push(c.b / c.a[0]); if (c.a[1] > 0) ext.push(c.b / c.a[1]); });
      R.corners.forEach(c => { ext.push(c.x, c.y); });
      const raw = Math.max(5, ...ext.filter(v => isFinite(v) && v > 0)) * 1.12, step = raw > 60 ? 20 : raw > 30 ? 10 : raw > 12 ? 5 : 2; span = Math.ceil(raw / step) * step; stepT = step;
      const m = P.cons.length, fr = [{ s: 0, ph: 'form', k: 0, t: 'Formulate the LP', x: `${zstr()} subject to ${P.cons.map(c => c.name.replace(/^[^:]*: /, '')).join(', ')}, x, y ≥ 0. Every point of the plane is a candidate plan.` }];
      P.cons.forEach((c, i) => fr.push({ s: 1, ph: 'cons', k: i + 1, t: `Add constraint: ${c.name}`, x: `The line ${c.a[0]}x ${c.a[1] < 0 ? '−' : '+'} ${Math.abs(c.a[1])}y = ${c.b} is the boundary; the ${c.op === '<=' ? 'side towards the origin' : c.op === '>=' ? 'side away from the origin' : 'line itself'} is allowed. The shaded region shrinks.` }));
      if (!R.feasible) { fr.push({ s: 4, ph: 'inf', k: m, t: 'Infeasible: no plan satisfies every constraint', x: 'The shaded regions never overlap. The model contradicts itself — check the data or relax a requirement.', end: true }); return fr; }
      fr.push({ s: 2, ph: 'corners', k: m, t: `${R.corners.length} corner points`, x: `Each corner is the intersection of two boundary lines that satisfies all constraints. z at each: ${R.corners.map(c => `(${f(c.x)}, ${f(c.y)}) → ${f(c.z)}`).join('; ')}.` });
      if (R.unbounded) { fr.push({ s: 4, ph: 'unb', k: m, t: 'Unbounded: the objective improves forever', x: 'The feasible region is open in the direction that improves z, so the objective line can slide forever. In practice a constraint is missing.', end: true }); return fr; }
      const levels = P.sense === 'max' ? [0.35, 0.7, 1] : [1.8, 1.35, 1];
      levels.forEach((lv, j) => fr.push({ s: 3, ph: 'iso', k: m, lv: lv * R.opt.z, t: `Objective line z = ${f(lv * R.opt.z)}`, x: j < 2 ? `All plans on this line give the same ${P.sense === 'max' ? 'profit' : 'cost'}. Slide it ${P.sense === 'max' ? 'outward (higher z)' : 'inward (lower z)'} while it still touches the region.` : `The last contact with the region is at (${f(R.opt.x)}, ${f(R.opt.y)})${R.multiple ? ' — and along a whole edge, so there are multiple optimal plans' : ''}.` }));
      fr.push({ s: 5, ph: 'opt', k: m, t: `Optimum: x = ${f(R.opt.x)}, y = ${f(R.opt.y)}, z = ${f(R.opt.z)}`, x: `Binding: ${R.slack.filter(s => s.binding).map(s => s.name.split(':')[0]).join(', ') || 'none'}. Shadow prices show what one more unit of each resource is worth. Move the sliders for what-if analysis.`, end: true });
      return fr;
    }
    function render(i, fr) {
      const ctx = C.ctx, th = plot.theme(); C.clear();
      const box = { x: 60, y: 16, w: 510, h: 390 }, pr = LP.presets[pid];
      const A = plot.axes(ctx, box, [0, span], [0, span], { xticks: span / stepT, yticks: span / stepT, xlabel: pr.xl, ylabel: pr.yl, fmt: v => String(Math.round(v)) });
      const Y1 = span;
      ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
      const shown = fr.ph === 'form' ? 0 : fr.k;
      const part = LP.solve({ sense: P.sense, c: P.c, cons: P.cons.slice(0, shown) });
      if (part.feasible && part.poly.length > 2) { ctx.beginPath(); part.poly.forEach((p, j) => { const X = A.X(Math.min(p[0], span * 4)), Y = A.Y(Math.min(p[1], span * 4)); j ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.fillStyle = 'rgba(22,163,74,.18)'; ctx.fill(); }
      P.cons.slice(0, shown).forEach((c, j) => {
        const [a, b] = c.a, pts = [];
        if (Math.abs(b) > 1e-9) { pts.push([0, c.b / b], [span, (c.b - a * span) / b]); } else pts.push([c.b / a, 0], [c.b / a, Y1]);
        plot.line(ctx, pts.map(p => [A.X(p[0]), A.Y(p[1])]), COL[j % COL.length], 2.4);
      });
      if (fr.ph === 'iso' || fr.ph === 'opt') {
        const z = fr.ph === 'opt' ? R.opt.z : fr.lv, [c1, c2] = P.c;
        const pts = Math.abs(c2) > 1e-9 ? [[0, z / c2], [span, (z - c1 * span) / c2]] : [[z / c1, 0], [z / c1, Y1]];
        plot.line(ctx, pts.map(p => [A.X(p[0]), A.Y(p[1])]), '#0f766e', 2.6, [9, 6]);
      }
      ctx.restore();
      P.cons.slice(0, shown).forEach((c, j) => plot.label(ctx, c.name.split(':')[0], box.x + box.w - 6, box.y + 16 + j * 16, { size: 11.5, align: 'right', color: COL[j % COL.length], weight: 800 }));
      if (['corners', 'iso', 'opt'].includes(fr.ph)) R.corners.forEach(c => {
        const isOpt = fr.ph === 'opt' && Math.abs(c.z - R.opt.z) < 1e-7;
        plot.point(ctx, A.X(c.x), A.Y(c.y), 'circle', isOpt ? '#16a34a' : th.text, isOpt ? 8 : 5.5);
        plot.label(ctx, `(${f(c.x)}, ${f(c.y)}) z=${f(c.z)}`, A.X(c.x) + 8, A.Y(c.y) - 8, { size: 11, weight: isOpt ? 800 : 600, color: isOpt ? '#16a34a' : th.muted, bg: 'rgba(255,255,255,.75)' });
      });
      if (fr.ph === 'unb') plot.label(ctx, '→ z keeps improving', box.x + box.w - 160, box.y + 60, { size: 13, weight: 800, color: '#dc2626' });
      side.innerHTML = `<table class="data"><thead><tr><th>constraint</th>${R.feasible && !R.unbounded && fr.ph === 'opt' ? '<th>status</th><th>slack</th><th>shadow price</th>' : ''}</tr></thead><tbody>${P.cons.map((c, j) => `<tr><td style="color:${COL[j % COL.length]};font-weight:700">${VCS.esc(c.name)}</td>${R.feasible && !R.unbounded && fr.ph === 'opt' ? `<td class="${R.slack[j].binding ? 'hl' : ''}">${R.slack[j].binding ? 'binding' : 'slack'}</td><td>${f(R.slack[j].slack)}</td><td class="${SH[j] ? 'ok' : ''}">${SH[j] == null ? '—' : f(SH[j])}</td>` : ''}</tr>`).join('')}</tbody></table>${R.feasible ? `<table class="data" style="margin-top:.6rem"><thead><tr><th>corner</th><th>z</th></tr></thead><tbody>${R.corners.slice().sort((a, b) => (P.sense === 'max' ? b.z - a.z : a.z - b.z)).map(c => `<tr><td>(${f(c.x)}, ${f(c.y)})</td><td class="${['corners', 'iso', 'opt'].includes(fr.ph) && !R.unbounded && Math.abs(c.z - R.opt.z) < 1e-7 ? 'ok' : ''}">${['corners', 'iso', 'opt'].includes(fr.ph) ? f(c.z) : '?'}</td></tr>`).join('')}</tbody></table>` : ''}`;
      calc.textContent = `${zstr()}${fr.ph === 'opt' ? `   →   optimum (${f(R.opt.x)}, ${f(R.opt.y)}), z* = ${f(R.opt.z)}${R.multiple ? ' (multiple optima)' : ''}` : ''}`;
      head.innerHTML = `<span class="ht-pill">${pr.name}</span><span class="ht-pill b">${P.cons.length} constraints</span>${fr.ph === 'opt' ? `<span class="ht-pill g">z* = ${f(R.opt.z)}</span>` : fr.ph === 'inf' ? '<span class="ht-pill r">infeasible</span>' : fr.ph === 'unb' ? '<span class="ht-pill r">unbounded</span>' : ''}`;
    }
    function drawCtrl() {
      ctrl.innerHTML = '';
      const base = LP.presets[pid].P, keep = () => { kit.setFrames(build(), true); };
      kit.slider(ctrl, 'objective coefficient c₁ (x)', 0, Math.max(10, base.c[0] * 3), 1, P.c[0], v => { P.c[0] = v; keep(); });
      kit.slider(ctrl, 'objective coefficient c₂ (y)', 0, Math.max(10, base.c[1] * 3), 1, P.c[1], v => { P.c[1] = v; keep(); });
      kit.slider(ctrl, `right-hand side of “${base.cons[0].name.split(':')[0]}”`, Math.max(0, Math.round(base.cons[0].b * 0.5)), Math.round(base.cons[0].b * 1.5), 1, P.cons[0].b, v => { P.cons[0].b = v; keep(); });
    }
    kit.caption('Problem');
    const pb = {};
    Object.entries(LP.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { load(id); Object.entries(pb).forEach(([x, b]) => b.classList.toggle('on', x === id)); drawCtrl(); kit.setFrames(build(), false); }); });
    pb.bakery.classList.add('on');
    drawCtrl();
    return { frames: build(), render };
  });
})();
