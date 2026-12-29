/* VisualCS simulation — computational geometry: orientation of three points, two segment-intersection tests, the shoelace sum edge by edge, ray casting from a movable test point, and Andrew's monotone chain building the convex hull of 12 points (slider: test point x), from VCS.tqb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('computational-geometry', function (kit) {
    const Q = VCS.tqb, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Computational geometry');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const S = 40, OX = 70, OY = 405, P = ([x, y]) => [OX + x * S, OY - y * S];
    const pt = p => `(${p.join(', ')})`, mn = v => String(v).replace('-', '−');
    let TX = 4;
    function build() {
      const f = [];
      [[[2, 3], 'left'], [[2, -1], 'right'], [[6, 0], 'collinear']].forEach(([b, w]) => { const c = Q.cross([0, 1.5], [4, 1.5], [b[0], b[1] + 1.5]); f.push({ s: 0, kind: 'orient', o: [0, 1.5], a: [4, 1.5], b: [b[0], b[1] + 1.5], c, t: `o = (0, 0), a = (4, 0), b = ${pt(b)}: cross = 4·${mn(b[1])} − 0·${b[0]} = ${mn(c)} → ${w}`, x: 'Positive = counter-clockwise (left), negative = clockwise (right), zero = collinear.' }); });
      [[[1, 1], [7, 5], [1, 6], [6, 0]], [[1, 1], [4, 3], [5, 0], [8, 6]]].forEach(([p1, p2, p3, p4]) => { const r = Q.intersect(p1, p2, p3, p4); f.push({ s: 1, kind: 'seg', seg: [p1, p2, p3, p4], r, t: `${pt(p1)}–${pt(p2)} vs ${pt(p3)}–${pt(p4)}: orient(p₃p₄, p₁) = ${mn(r.o[0])}, (p₃p₄, p₂) = ${mn(r.o[1])}, (p₁p₂, p₃) = ${mn(r.o[2])}, (p₁p₂, p₄) = ${mn(r.o[3])} → ` + (r.hit ? 'both pairs differ → they cross' : 'p₁ and p₂ are on the same side → no crossing'), x: 'Each segment must straddle the other’s line.' }); });
      const ar = Q.area2(Q.POLY);
      ar.terms.forEach((tm, k) => f.push({ s: 2, kind: 'area', k, ar, t: `edge ${pt(Q.POLY[k])} → ${pt(Q.POLY[(k + 1) % 6])}: x₁y₂ − x₂y₁ = ${mn(tm)} · running sum ${mn(ar.terms.slice(0, k + 1).reduce((a, b) => a + b, 0))}` + (k === 5 ? ` → area = ${ar.twice} / 2 = ${ar.twice / 2}` : ''), x: 'Each term is twice the signed area of the triangle (origin, edge): blue adds, red subtracts.' }));
      [[TX, 5], [4, 3], [6, 5.5]].forEach((p, k) => { const r = Q.inPoly(p, Q.POLY); f.push({ s: 3, kind: 'ray', p, r, t: `${pt(p)}: ray to the right crosses the boundary ${r.hitsAt.length} time${r.hitsAt.length === 1 ? '' : 's'}` + (r.hitsAt.length ? ` (x = ${r.hitsAt.slice().sort((u, v) => u - v).join(', ')})` : '') + ` → ${r.inside ? 'odd → inside' : 'even → outside'}`, x: 'Each crossing toggles inside and outside.' }); });
      const h = Q.hull(Q.PTS);
      f.push({ s: 4, kind: 'sort', h, t: `sorted by x then y: ${h.sorted.map(pt).join(' ')}`, x: 'Sorting is the O(n log n) step; the chains are linear.' });
      let pops = [];
      h.trace.forEach(e => { if (e.pop) { pops.push(e.pop); return; } f.push({ s: 5, kind: 'hull', e, pops, h, t: `${e.tag} chain: ` + (pops.length ? `popped ${pops.map(pt).join(', ')} (non-left turn), then ` : '') + `push ${pt(e.push)} → chain ${e.h.map(pt).join(' ')}`, x: 'A right turn means the middle point is inside the hull.' }); pops = []; });
      const L = f[f.length - 1]; L.t += ` · hull: ${h.hull.length} points`; L.end = true;
      return f;
    }
    function grid(ctx, th, n = 9) { for (let v = 0; v <= n; v++) { plot.line(ctx, [P([v, 0]), P([v, n])], VCS.rgba(th.muted, 0.18), 1); plot.line(ctx, [P([0, v]), P([n, v])], VCS.rgba(th.muted, 0.18), 1); plot.label(ctx, String(v), OX + v * S, OY + 18, { size: 10, mono: true, align: 'center', color: th.muted }); plot.label(ctx, String(v), OX - 10, OY - v * S + 4, { size: 10, mono: true, align: 'right', color: th.muted }); } }
    function dot(ctx, th, p, c, name, r = 6) { const [x, y] = P(p); plot.circle(ctx, x, y, r, c, { fill: c, lw: 2 }); if (name) plot.label(ctx, name, x + 9, y - 8, { size: 13, weight: 800, color: c, bg: th.surface }); }
    function poly(ctx, pts, c, a) { ctx.beginPath(); pts.forEach((p, k) => { const [x, y] = P(p); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.fillStyle = VCS.rgba(c, a); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.stroke(); }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme(); if (fr.kind !== 'orient') grid(ctx, th);
      const side = (s, y, c, w) => plot.label(ctx, s, 500, y, { size: 15, weight: w || 400, color: c || th.text });
      if (fr.kind === 'orient') {
        const c = fr.c > 0 ? GREEN : fr.c < 0 ? RED : AMBER;
        if (fr.c) poly(ctx, [fr.o, fr.a, fr.b], c, 0.2);
        plot.arrow(ctx, ...P(fr.o), ...P(fr.a), BLUE, { w: 2.5, r2: 7 }); plot.arrow(ctx, ...P(fr.a), ...P(fr.b), c, { w: 2.5, r2: 7 });
        dot(ctx, th, fr.o, BLUE, 'o'); dot(ctx, th, fr.a, BLUE, 'a'); dot(ctx, th, fr.b, c, 'b');
        side('cross(o, a, b) = (aₓ − oₓ)(b_y − o_y) − (a_y − o_y)(bₓ − oₓ)', 80, th.text, 800); side(`= ${mn(fr.c)}`, 120, c, 800); side(fr.c > 0 ? 'left turn (counter-clockwise)' : fr.c < 0 ? 'right turn (clockwise)' : 'collinear', 160, c, 800); if (fr.c) side(`triangle area = |${fr.c}| / 2 = ${Math.abs(fr.c) / 2}`, 200);
        head.innerHTML = `<span class="ht-pill">ORIENTATION</span><span class="ht-pill ${fr.c > 0 ? 'g' : fr.c < 0 ? 'r' : 'b'}">${fr.c > 0 ? 'left' : fr.c < 0 ? 'right' : 'collinear'}</span>`;
      } else if (fr.kind === 'seg') {
        const [p1, p2, p3, p4] = fr.seg;
        plot.line(ctx, [P(p1), P(p2)], BLUE, 3.5); plot.line(ctx, [P(p3), P(p4)], PURPLE, 3.5);
        [[p1, 'p₁', BLUE], [p2, 'p₂', BLUE], [p3, 'p₃', PURPLE], [p4, 'p₄', PURPLE]].forEach(([p, n, c]) => dot(ctx, th, p, c, n));
        side('p₁, p₂ on opposite sides of line p₃p₄?', 80, th.text, 800); side(`${mn(fr.r.o[0])} vs ${mn(fr.r.o[1])} → ${fr.r.o[0] * fr.r.o[1] < 0 ? 'yes' : 'no'}`, 110, fr.r.o[0] * fr.r.o[1] < 0 ? GREEN : RED);
        side('p₃, p₄ on opposite sides of line p₁p₂?', 160, th.text, 800); side(`${mn(fr.r.o[2])} vs ${mn(fr.r.o[3])} → ${fr.r.o[2] * fr.r.o[3] < 0 ? 'yes' : 'no'}`, 190, fr.r.o[2] * fr.r.o[3] < 0 ? GREEN : RED);
        side(fr.r.hit ? 'segments cross' : 'segments do not cross', 250, fr.r.hit ? GREEN : RED, 800);
        head.innerHTML = `<span class="ht-pill">SEGMENTS</span><span class="ht-pill ${fr.r.hit ? 'g' : 'r'}">${fr.r.hit ? 'cross' : 'apart'}</span>`;
      } else if (fr.kind === 'area') {
        poly(ctx, Q.POLY, '#64748b', 0.06);
        for (let k = 0; k <= fr.k; k++) { const a = Q.POLY[k], b = Q.POLY[(k + 1) % 6], tm = fr.ar.terms[k]; ctx.beginPath(); ctx.moveTo(...P([0, 0])); ctx.lineTo(...P(a)); ctx.lineTo(...P(b)); ctx.closePath(); ctx.fillStyle = VCS.rgba(tm >= 0 ? BLUE : RED, k === fr.k ? 0.3 : 0.1); ctx.fill(); }
        const a = Q.POLY[fr.k], b = Q.POLY[(fr.k + 1) % 6]; plot.arrow(ctx, ...P(a), ...P(b), AMBER, { w: 3.5, r1: 6, r2: 6 });
        Q.POLY.forEach((p, k) => dot(ctx, th, p, BLUE, pt(p), 5));
        plot.table(ctx, 500, 50, [['edge', 'x₁y₂ − x₂y₁']].concat(fr.ar.terms.map((tm, k) => [`${pt(Q.POLY[k])}→${pt(Q.POLY[(k + 1) % 6])}`, k <= fr.k ? mn(tm) : '·'])), { colW: [220, 140], rowH: 32, head: true, fill: (r) => r === fr.k + 1 ? VCS.rgba(AMBER, 0.2) : null });
        const sum = fr.ar.terms.slice(0, fr.k + 1).reduce((x, y) => x + y, 0); side(`sum = ${sum}` + (fr.k === 5 ? ` → area ${sum / 2}` : ''), 300, GREEN, 800);
        head.innerHTML = `<span class="ht-pill">SHOELACE</span><span class="ht-pill b">edge ${fr.k + 1} of 6</span>`;
      } else if (fr.kind === 'ray') {
        poly(ctx, Q.POLY, BLUE, 0.12);
        const [x, y] = P(fr.p); plot.arrow(ctx, x, y, OX + 9.6 * S, y, AMBER, { w: 2.5, dash: [6, 4] });
        fr.r.hitsAt.forEach(hx => { const [cx, cy] = P([hx, fr.p[1]]); plot.circle(ctx, cx, cy, 7, RED, { fill: VCS.rgba(RED, 0.4), lw: 2 }); });
        dot(ctx, th, fr.p, fr.r.inside ? GREEN : RED, pt(fr.p), 7);
        side(`crossings to the right: ${fr.r.hitsAt.length}`, 80, th.text, 800); side(fr.r.inside ? 'odd → inside' : 'even → outside', 115, fr.r.inside ? GREEN : RED, 800);
        side('the notch at (5, 4) makes a ray at height 5', 180, th.muted); side('leave the polygon and come back in', 205, th.muted);
        head.innerHTML = `<span class="ht-pill">RAY CASTING</span><span class="ht-pill ${fr.r.inside ? 'g' : 'r'}">${fr.r.inside ? 'inside' : 'outside'}</span>`;
      } else if (fr.kind === 'sort') {
        fr.h.sorted.forEach((p, k) => { dot(ctx, th, p, BLUE, String(k + 1)); });
        side('points numbered in sorted order (x, then y)', 80, th.text, 800); side('lower chain: left → right', 120); side('upper chain: right → left', 150);
        head.innerHTML = '<span class="ht-pill">SORT</span>';
      } else {
        const ch = fr.e.h;
        if (fr.end) poly(ctx, fr.h.hull, GREEN, 0.12);
        Q.PTS.forEach(p => dot(ctx, th, p, '#94a3b8', null, 5));
        if (fr.e.tag === 'upper') plot.line(ctx, fr.h.lower.map(P), VCS.rgba(GREEN, 0.7), 2.5);
        plot.line(ctx, ch.map(P), fr.e.tag === 'lower' ? BLUE : PURPLE, 3);
        ch.forEach(p => dot(ctx, th, p, fr.e.tag === 'lower' ? BLUE : PURPLE, null, 6));
        fr.pops.forEach(p => { const [x, y] = P(p); plot.label(ctx, '✕', x, y + 5, { size: 16, weight: 800, align: 'center', color: RED }); });
        if (fr.end) fr.h.hull.forEach(p => dot(ctx, th, p, GREEN, null, 7));
        dot(ctx, th, fr.e.push, AMBER, pt(fr.e.push), 8);
        side(`${fr.e.tag} chain (${ch.length} points)`, 80, fr.e.tag === 'lower' ? BLUE : PURPLE, 800); if (fr.pops.length) side(`popped from the ${fr.e.tag} chain: ${fr.pops.map(pt).join(', ')}`, 115, RED);
        if (fr.end) side(`hull: ${fr.h.hull.length} vertices`, 170, GREEN, 800);
        head.innerHTML = `<span class="ht-pill">MONOTONE CHAIN</span><span class="ht-pill b">${fr.e.tag}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'test point x (y = 5)', 0, 9, 0.5, TX, v => { TX = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
