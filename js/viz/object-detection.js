/* VisualCS simulation — object detection: the four vision tasks, IoU of a moving box, non-maximum suppression step by step, YOLO grid cells and anchors, precision–recall curves with AP and mAP, and accuracy vs recall on a rare disease (all computed by VCS.det) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('object-detection', function (kit) {
    const D = VCS.det, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Object detection: boxes, IoU, non-maximum suppression and precision–recall');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const COL = { person: PURPLE, car: BLUE };
    let thr = 0.5;
    const f2 = v => v.toFixed(2);
    function scene(ctx, ox, oy, sc, o = {}) {
      const th = plot.theme(), X = x => ox + x * sc, Y = y => oy + y * sc;
      ctx.save(); ctx.fillStyle = VCS.rgba(GREY, 0.08); ctx.fillRect(X(0), Y(0), 640 * sc, 400 * sc); ctx.fillStyle = VCS.rgba(GREY, 0.18); ctx.fillRect(X(0), Y(330), 640 * sc, 70 * sc); ctx.fillStyle = VCS.rgba(GREY, 0.2); ctx.fillRect(X(290), Y(50), 80 * sc, 160 * sc); ctx.restore();
      D.GT.forEach(g => {
        const [x1, y1, x2, y2] = g.b; ctx.save(); ctx.fillStyle = o.seg ? VCS.rgba(COL[g.c], 0.45) : VCS.rgba(th.text, 0.55);
        if (g.c === 'person') { const cx = (x1 + x2) / 2, r = (x2 - x1) * 0.28; ctx.beginPath(); ctx.arc(X(cx), Y(y1 + r + 4), r * sc, 0, 7); ctx.fill(); ctx.fillRect(X(x1 + 12), Y(y1 + 2 * r + 8), (x2 - x1 - 24) * sc, (y2 - y1 - 2 * r - 8) * sc); }
        else { ctx.fillRect(X(x1), Y(y1 + (y2 - y1) * 0.35), (x2 - x1) * sc, (y2 - y1) * 0.5 * sc); ctx.fillRect(X(x1 + (x2 - x1) * 0.2), Y(y1), (x2 - x1) * 0.55 * sc, (y2 - y1) * 0.4 * sc); ctx.beginPath(); ctx.arc(X(x1 + (x2 - x1) * 0.22), Y(y2 - 10), 14 * sc, 0, 7); ctx.arc(X(x2 - (x2 - x1) * 0.22), Y(y2 - 10), 14 * sc, 0, 7); ctx.fill(); }
        ctx.restore();
      });
      return { X, Y, box: (b, col, w = 2.4, dash, lab) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash); ctx.strokeRect(X(b[0]), Y(b[1]), (b[2] - b[0]) * sc, (b[3] - b[1]) * sc); ctx.restore(); if (lab) plot.label(ctx, lab, X(b[0]) + 2, Y(b[1]) - 4, { size: 10.5, weight: 800, color: col, bg: th.surface }); } };
    }
    function build() {
      const n = D.nms(D.DET, thr);
      return [
        { s: 0, ph: 'tasks', t: 'Four vision tasks on the same image', x: 'Classification gives one label; localisation one box; detection a box and label for every object; segmentation labels every pixel.' },
        { s: 1, ph: 'iou', t: 'Intersection over union', x: 'IoU = overlap area ÷ union area. As the predicted box (amber) slides over the true box (green), IoU rises to 1 and falls again; at 0.5 or more it counts as a correct detection.' },
        ...n.steps.map((st, k) => ({ s: 2, ph: 'nms', k, n, t: `NMS step ${k + 1}: keep ${st.keep.c} ${f2(st.keep.s)}${st.suppressed.length ? `, suppress ${st.suppressed.length}` : ''}`, x: st.suppressed.length ? `The highest-scoring remaining box is kept (solid). Same-class boxes overlapping it with IoU > ${thr} are removed (dashed red).` : 'No other same-class box overlaps this one enough, so nothing is removed.' })),
        { s: 3, ph: 'grid', t: 'YOLO grid cells and anchors', x: 'The cell containing an object’s centre (dot) is responsible for it. Each cell has a few anchor shapes; the object is assigned to the anchor whose shape overlaps it best (tall for people, wide for cars).' },
        { s: 4, ph: 'pr', t: 'Precision–recall and average precision', x: 'Rank detections by confidence; each is a true positive if it overlaps an unmatched ground-truth box with IoU ≥ 0.5. Precision and recall are traced down the list; AP is the area under the (interpolated) curve, mAP its mean over classes.' },
        { s: 5, ph: 'med', t: 'Accuracy misleads when positives are rare', x: '1 000 chest x-rays, 20 with cancer. Always answering “healthy” is 98 % accurate but finds nothing. A useful model has lower accuracy but 90 % recall — the metric that matters when a miss is dangerous.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), n = D.nms(D.DET, thr), mr = D.mAP(D.DET), mk = D.mAP(n.keep);
      head.innerHTML = `<span class="ht-pill">${D.DET.length} raw boxes → ${n.keep.length} after NMS</span><span class="ht-pill b">NMS IoU threshold ${thr}</span><span class="ht-pill r">mAP raw ${f2(mr.map)}</span><span class="ht-pill g">mAP after NMS ${f2(mk.map)}</span>`;
      if (fr.ph === 'tasks') {
        ['Classification', 'Localisation', 'Detection', 'Segmentation'].forEach((nm, k) => {
          const ox = 15 + k * 245, s = scene(ctx, ox, 60, 0.36, { seg: k === 3 });
          if (k === 1) s.box(D.GT[2].b, BLUE, 2.4, null, 'car');
          if (k === 2) D.GT.forEach(g => s.box(g.b, COL[g.c], 2, null, g.c));
          plot.label(ctx, nm, ox + 115, 40, { size: 14, weight: 800, align: 'center' });
          plot.label(ctx, ['“street: car, person”', 'one box: car', '4 boxes + labels', 'class per pixel'][k], ox + 115, 230, { size: 12, align: 'center', color: th.muted });
        });
        calc.textContent = 'recognition = what; detection = what + where (boxes); segmentation = what + where (pixels)';
        return;
      }
      if (fr.ph === 'iou') {
        const s = scene(ctx, 20, 25, 0.875), g = D.GT[2].b, dx = -160 + 320 * t, p = [g[0] + dx, g[1] + 15, g[2] + dx, g[3] + 15], v = D.iou(g, p);
        const ix = [Math.max(g[0], p[0]), Math.max(g[1], p[1]), Math.min(g[2], p[2]), Math.min(g[3], p[3])];
        if (ix[2] > ix[0] && ix[3] > ix[1]) { ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.35); ctx.fillRect(s.X(ix[0]), s.Y(ix[1]), (ix[2] - ix[0]) * 0.875, (ix[3] - ix[1]) * 0.875); ctx.restore(); }
        s.box(g, GREEN, 3, null, 'ground truth'); s.box(p, AMBER, 3, [6, 4], 'prediction');
        plot.label(ctx, `IoU = ${f2(v)}`, 640, 80, { size: 28, weight: 800, color: v >= 0.5 ? GREEN : RED });
        plot.label(ctx, v >= 0.5 ? 'counts as correct (≥ 0.5)' : 'not a match (< 0.5)', 640, 112, { size: 14, weight: 700, color: v >= 0.5 ? GREEN : RED });
        const inter = Math.max(0, ix[2] - ix[0]) * Math.max(0, ix[3] - ix[1]), a = (g[2] - g[0]) * (g[3] - g[1]);
        plot.label(ctx, `∩ = ${Math.round(inter)}`, 640, 170, { size: 14, mono: true }); plot.label(ctx, `∪ = ${a} + ${a} − ${Math.round(inter)} = ${Math.round(2 * a - inter)}`, 640, 196, { size: 14, mono: true });
        calc.textContent = `shift ${Math.round(dx)} px → IoU ${f2(v)}`;
        return;
      }
      if (fr.ph === 'nms') {
        const s = scene(ctx, 20, 25, 0.875), steps = fr.n.steps, upto = fr.k, kept = new Set(steps.slice(0, upto + 1).map(x => x.keep.i)), gone = new Set(steps.slice(0, upto + 1).flatMap(x => x.suppressed.map(q => q.d.i))), cur = steps[upto];
        D.DET.forEach((d, k) => { if (kept.has(k)) s.box(d.b, COL[d.c], k === cur.keep.i ? 4 : 2.6, null, `${d.c} ${f2(d.s)}`); else if (gone.has(k)) s.box(d.b, VCS.rgba(RED, 0.8), 1.6, [5, 4]); else s.box(d.b, VCS.rgba(GREY, 0.9), 1.2, [2, 3]); });
        const lines = [`kept: ${cur.keep.c} ${f2(cur.keep.s)}`, ...cur.suppressed.map(q => `removed ${f2(q.d.s)} (IoU ${f2(q.iou)} > ${thr})`)];
        lines.forEach((l, k) => plot.label(ctx, l, 600, 60 + k * 26, { size: 13, weight: k ? 600 : 800, color: k ? RED : COL[cur.keep.c] }));
        plot.label(ctx, '— kept · - - removed · ⋯ waiting', 600, 380, { size: 12, color: th.muted });
        calc.textContent = `step ${upto + 1} of ${steps.length} · kept so far ${kept.size}, removed ${gone.size}`;
        return;
      }
      if (fr.ph === 'grid') {
        const s = scene(ctx, 20, 25, 0.875), [gx, gy] = D.GRID, cw = 640 / gx, ch = 400 / gy;
        D.GT.forEach((g, k) => { const [a, b] = D.cellOf(g.b); ctx.save(); ctx.fillStyle = VCS.rgba(COL[g.c], 0.18); ctx.fillRect(s.X(a * cw), s.Y(b * ch), cw * 0.875, ch * 0.875); ctx.restore(); });
        for (let a = 0; a <= gx; a++) plot.line(ctx, [[s.X(a * cw), s.Y(0)], [s.X(a * cw), s.Y(400)]], VCS.rgba(GREY, 0.7), 1); for (let b = 0; b <= gy; b++) plot.line(ctx, [[s.X(0), s.Y(b * ch)], [s.X(640), s.Y(b * ch)]], VCS.rgba(GREY, 0.7), 1);
        D.GT.forEach(g => { const cx = (g.b[0] + g.b[2]) / 2, cy = (g.b[1] + g.b[3]) / 2, ba = D.bestAnchor(g.b), [aw, ah] = D.ANCHORS[ba.k]; s.box(g.b, COL[g.c], 2); s.box([cx - aw / 2, cy - ah / 2, cx + aw / 2, cy + ah / 2], AMBER, 2, [5, 3]); ctx.save(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(s.X(cx), s.Y(cy), 5, 0, 7); ctx.fill(); ctx.restore(); });
        plot.label(ctx, 'anchors (w × h):', 600, 60, { size: 13, weight: 800 }); D.ANCHORS.forEach(([w, h], k) => plot.label(ctx, `A${k + 1}: ${w} × ${h}`, 600, 86 + k * 24, { size: 13, mono: true }));
        D.GT.forEach((g, k) => { const c = D.cellOf(g.b), ba = D.bestAnchor(g.b); plot.label(ctx, `${g.c}: cell (${c[0]}, ${c[1]}), best A${ba.k + 1} (${f2(ba.s[ba.k])})`, 600, 190 + k * 24, { size: 12.5, weight: 700, color: COL[g.c] }); });
        calc.textContent = `${gx} × ${gy} grid; each cell predicts, per anchor: objectness, class scores and offsets (tx, ty, tw, th)`;
        return;
      }
      if (fr.ph === 'pr') {
        const b = { x0: 70, y0: 30, w: 360, h: 300 }, X = r => b.x0 + r * b.w, Y = p => b.y0 + b.h - p * b.h;
        plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1); plot.line(ctx, [[b.x0, b.y0], [b.x0, b.y0 + b.h]], th.axis, 1);
        [0, 0.5, 1].forEach(v => { plot.label(ctx, String(v), X(v), b.y0 + b.h + 15, { size: 10, align: 'center', color: th.muted }); plot.label(ctx, String(v), b.x0 - 6, Y(v) + 4, { size: 10, align: 'right', color: th.muted }); });
        plot.label(ctx, 'recall', b.x0 + b.w, b.y0 + b.h + 30, { size: 11, weight: 800, align: 'right' }); plot.label(ctx, 'precision', b.x0, b.y0 - 8, { size: 11, weight: 800 });
        [['car', mr.per.car, RED, 'car, raw boxes'], ['car', mk.per.car, BLUE, 'car, after NMS']].forEach(([, r, col, lab], q) => { const pts = [[X(0), Y(1)], ...r.rows.map(x => [X(x.R), Y(x.P)])]; plot.line(ctx, pts, col, 2.6); r.rows.forEach(x => { ctx.save(); ctx.fillStyle = x.tp ? col : th.surface; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(x.R), Y(x.P), 5, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }); plot.label(ctx, `${lab}: AP ${f2(r.ap)}`, b.x0 + 10, b.y0 + b.h - 30 - q * 22, { size: 12, weight: 800, color: col }); });
        const rows = [['rank', 'score', 'IoU', 'TP?', 'P', 'R'], ...mr.per.car.rows.map((x, k) => [String(k + 1), f2(x.d.s), f2(x.iou), x.tp ? 'TP' : 'FP', f2(x.P), f2(x.R)])];
        plot.label(ctx, 'car detections before NMS', 500, 26, { size: 13, weight: 800 });
        plot.table(ctx, 500, 36, rows, { colW: [60, 70, 70, 60, 70, 70], rowH: 30, head: true, size: 12, fill: (r, c) => (r && c === 3 ? VCS.rgba(rows[r][3] === 'TP' ? GREEN : RED, 0.15) : null) });
        calc.textContent = `AP person ${f2(mk.per.person.ap)}, car ${f2(mk.per.car.ap)} → mAP ${f2(mk.map)} after NMS · raw boxes: duplicate car at rank 2 is a false positive → AP car ${f2(mr.per.car.ap)}, mAP ${f2(mr.map)}`;
        return;
      }
      const A = D.metrics(0, 0, 20, 980), B = D.metrics(18, 50, 2, 930);
      [['Always “healthy”', [0, 0, 20, 980], A], ['Screening model', [18, 50, 2, 930], B]].forEach(([nm, cm, m], q) => {
        const x0 = 40 + q * 480; plot.label(ctx, nm, x0, 40, { size: 15, weight: 800 });
        plot.table(ctx, x0, 52, [['', 'pred +', 'pred −'], ['actual +', String(cm[0]), String(cm[2])], ['actual −', String(cm[1]), String(cm[3])]], { colW: [100, 90, 90], rowH: 32, head: true, size: 13, fill: (r, c) => (r === 1 && c === 2 && cm[2] ? VCS.rgba(RED, 0.2) : r === 1 && c === 1 && cm[0] ? VCS.rgba(GREEN, 0.2) : null) });
        [['accuracy', m.acc, GREY], ['precision', m.P, BLUE], ['recall', m.R, GREEN], ['F1', m.F1, PURPLE]].forEach(([k, v, col], j) => { const y = 200 + j * 44; plot.label(ctx, k, x0, y + 16, { size: 13, weight: 700 }); ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.7); ctx.fillRect(x0 + 100, y, v * 300, 24); ctx.restore(); plot.label(ctx, f2(v), x0 + 106 + v * 300, y + 17, { size: 12, weight: 800 }); });
      });
      calc.textContent = 'missing a cancer (false negative) is far worse than a false alarm, so maximise recall, then improve precision';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate && fr.ph === 'iou', 3200, tt => draw(i, fr, o && o.animate && fr.ph === 'iou' ? tt : (fr.ph === 'iou' ? 0.5 : tt))); }
    kit.slider(ctrl, 'NMS IoU threshold', 0.3, 0.9, 0.05, thr, v => { thr = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => v.toFixed(2));
    return { frames: build(), render };
  });
})();
