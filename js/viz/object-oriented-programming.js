/* VisualCS simulation — Object-oriented programming: a Shape class tree with per-class vtables, dynamic dispatch of area() and describe() on a list of objects, abstract classes, the diamond problem with depth-first lookup versus C3 linearisation, an inconsistent hierarchy that C3 rejects, and a Liskov substitution failure (slider: which object receives the call), from VCS.prog */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('object-oriented-programming', function (kit) {
    const P = VCS.prog, plot = VCS.plot, vt = P.vtables(P.SHAPES);
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Classes, vtables and method resolution');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    const OBJS = [['Circle', 1], ['Rect', 2, 3], ['Square', 2]], NAMES = ['Circle(1)', 'Rect(2, 3)', 'Square(2)'];
    const TREE = { Shape: [500, 60], Circle: [250, 170], Rect: [750, 170], Square: [750, 280] };
    const DPOS = { Duck: [500, 330], Swimmer: [330, 230], Flyer: [670, 230], Animal: [500, 130], object: [500, 45] };
    let pick = 2;
    function build() {
      const f = [], [c, a, b] = OBJS[pick], dm = P.c3(P.DIAMOND, 'Duck'), dfs = P.dfsMro(P.DIAMOND, 'Duck'), l = P.lsp();
      let conflict = ''; try { P.c3(P.CONFLICT, 'Z'); } catch (e) { conflict = e.message; }
      f.push({ s: 0, panel: 'tree', hl: null, t: 'Shape is abstract (area and perimeter have no body); Circle and Rect fill them in; Square extends Rect and overrides only describe', x: 'Class tree.' });
      f.push({ s: 1, panel: 'vt', hl: null, t: 'each class gets a vtable: a copy of its parent’s with overridden slots replaced — Square’s area slot still points at Rect.area', x: 'vtables.' });
      ['area', 'describe'].forEach(m => f.push({ s: 2, panel: 'vt', hl: [c, m], t: `${NAMES[pick]}.${m}() → follow the object’s vptr to the ${c} vtable → slot ${m} → ${P.dispatch(vt, c, m)}${m === 'area' ? ' = ' + P.area(c, a, b).toFixed(2) : ''}`, x: 'Dynamic dispatch.' }));
      f.push({ s: 2, panel: 'list', hl: null, t: `one loop, three behaviours: ${OBJS.map(([k, p, q], i) => `${NAMES[i]}.area() = ${P.area(k, p, q).toFixed(2)}`).join(' · ')}`, x: 'Polymorphism.' });
      f.push({ s: 3, panel: 'diamond', order: dfs, bad: true, t: `diamond Duck(Swimmer, Flyer): depth-first search visits ${dfs.join(' → ')} — Animal before Flyer, so Animal’s methods would shadow Flyer’s`, x: 'Diamond problem.' });
      f.push({ s: 3, panel: 'diamond', order: dm, bad: false, t: `C3 linearisation: ${dm.join(' → ')} — every class appears once, after all of its subclasses, keeping each class’s base order`, x: 'C3.' });
      f.push({ s: 4, panel: 'conflict', t: `X(P, Q) and Y(Q, P) disagree on the order of P and Q, so Z(X, Y) has no consistent MRO: ${conflict} (Python raises TypeError)`, x: 'Inconsistent hierarchy.' });
      f.push({ s: 5, panel: 'lsp', lsp: l, t: `client(r): r.setW(5); r.setH(4); expects area ${l.expected} · Rect → ${l.rect} ✓ · Square → ${l.square} ✗ — the subclass breaks the base contract (Liskov substitution)`, x: 'Liskov.', end: true });
      return f;
    }
    const box = (ctx, th, x, y, w, h, title, sub, col, bold) => { ctx.fillStyle = bold ? VCS.rgba(col, 0.18) : th.surface; ctx.fillRect(x - w / 2, y - h / 2, w, h); ctx.lineWidth = bold ? 3.5 : 2; ctx.strokeStyle = col; ctx.strokeRect(x - w / 2, y - h / 2, w, h); plot.label(ctx, title, x, y - (sub ? 4 : -5), { size: 15, weight: 800, align: 'center', color: th.text }); if (sub) plot.label(ctx, sub, x, y + 15, { size: 12, align: 'center', color: th.muted }); };
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.panel === 'tree') {
        [['Circle', 'Shape'], ['Rect', 'Shape'], ['Square', 'Rect']].forEach(([c, p]) => plot.arrow(ctx, TREE[c][0], TREE[c][1] - 32, TREE[p][0] + (TREE[c][0] - TREE[p][0]) * 0.15, TREE[p][1] + 32, th.muted, { w: 2.5, label: 'extends' }));
        Object.keys(TREE).forEach(c => box(ctx, th, TREE[c][0], TREE[c][1], 250, 60, c + (P.isAbstract(vt, c) ? ' (abstract)' : ''), Object.keys(P.SHAPES[c].methods).map(m => m + (P.SHAPES[c].methods[m] ? '()' : '() = 0')).join(', '), P.isAbstract(vt, c) ? BLUE : c === 'Square' ? AMBER : GREEN, false));
        plot.label(ctx, '= 0 marks an abstract method (no body)', 500, 400, { size: 13, align: 'center', color: th.muted });
      } else if (fr.panel === 'vt' || fr.panel === 'list') {
        const cls = Object.keys(vt), ms = ['area', 'describe', 'perimeter'], x0 = 170, cw = 200, y0 = 70, rh = 52;
        ms.forEach((m, k) => plot.label(ctx, m, x0 + k * cw + cw / 2, y0 - 14, { size: 14, weight: 800, align: 'center', color: th.muted }));
        cls.forEach((c, r) => { plot.label(ctx, c, x0 - 14, y0 + r * rh + 32, { size: 15, weight: 800, align: 'right', color: th.text });
          ms.forEach((m, k) => { const v = vt[c][m], own = P.SHAPES[c].methods[m] != null, hl = fr.hl && fr.hl[0] === c && fr.hl[1] === m, x = x0 + k * cw, y = y0 + r * rh;
            ctx.fillStyle = hl ? VCS.rgba(RED, 0.2) : v === null ? VCS.rgba(BLUE, 0.08) : own ? VCS.rgba(GREEN, 0.12) : th.surface; ctx.fillRect(x + 4, y + 8, cw - 8, rh - 8); ctx.lineWidth = hl ? 3 : 1; ctx.strokeStyle = hl ? RED : th.grid; ctx.strokeRect(x + 4, y + 8, cw - 8, rh - 8);
            plot.label(ctx, v || 'abstract', x + cw / 2, y + 37, { size: 13, mono: true, align: 'center', weight: hl ? 800 : 400, color: v === null ? BLUE : own ? GREEN : th.muted }); }); });
        plot.label(ctx, 'green = own implementation · grey = inherited · blue = abstract', 500, 310, { size: 13, align: 'center', color: th.muted });
        if (fr.panel === 'list') OBJS.forEach(([c, a, b], k) => { const x = 200 + k * 300; box(ctx, th, x, 370, 240, 56, NAMES[k], `area() → ${P.dispatch(vt, c, 'area')} = ${P.area(c, a, b).toFixed(2)}`, k === pick ? RED : PURPLE, k === pick); });
        else if (fr.hl) box(ctx, th, 500, 370, 420, 56, `${NAMES[pick]} — vptr → ${fr.hl[0]} vtable`, `${fr.hl[1]}() → ${P.dispatch(vt, fr.hl[0], fr.hl[1])}`, RED, true);
      } else if (fr.panel === 'diamond') {
        [['Duck', 'Swimmer'], ['Duck', 'Flyer'], ['Swimmer', 'Animal'], ['Flyer', 'Animal'], ['Animal', 'object']].forEach(([c, p]) => plot.arrow(ctx, DPOS[c][0], DPOS[c][1] - 26, DPOS[p][0] + (DPOS[c][0] - DPOS[p][0]) * 0.2, DPOS[p][1] + 26, th.muted, { w: 2.2 }));
        const seen = {}; fr.order.forEach((c, k) => { (seen[c] = seen[c] || []).push(k + 1); });
        Object.keys(DPOS).forEach(c => box(ctx, th, DPOS[c][0], DPOS[c][1], 170, 50, c, 'visit ' + (seen[c] || []).join(', '), (seen[c] || []).length > 1 ? RED : fr.bad ? AMBER : GREEN, (seen[c] || []).length > 1));
        plot.label(ctx, fr.bad ? 'depth-first (old style)' : 'C3 linearisation (Python)', 820, 330, { size: 15, weight: 800, align: 'center', color: fr.bad ? RED : GREEN });
        plot.label(ctx, fr.order.join(' → '), 500, 405, { size: 15, mono: true, weight: 700, align: 'center', color: th.text });
      } else if (fr.panel === 'conflict') {
        const pos = { P: [330, 70], Q: [670, 70], X: [330, 200], Y: [670, 200], Z: [500, 330] };
        [['X', 'P', '1st'], ['X', 'Q', '2nd'], ['Y', 'Q', '1st'], ['Y', 'P', '2nd'], ['Z', 'X', ''], ['Z', 'Y', '']].forEach(([c, p, lab]) => plot.arrow(ctx, pos[c][0], pos[c][1] - 26, pos[p][0] + (pos[c][0] - pos[p][0]) * 0.2, pos[p][1] + 26, c === 'Z' ? th.muted : c === 'X' ? BLUE : PURPLE, { w: 2.2, label: lab }));
        Object.keys(pos).forEach(c => box(ctx, th, pos[c][0], pos[c][1], 150, 50, c, c === 'Z' ? 'no MRO' : '', c === 'Z' ? RED : th.muted, c === 'Z'));
        plot.label(ctx, 'X says P before Q; Y says Q before P', 500, 400, { size: 14, weight: 700, align: 'center', color: RED });
      } else if (fr.panel === 'lsp') {
        const L = fr.lsp; [['Rect', L.rect, 5, 4, GREEN], ['Square', L.square, 4, 4, RED]].forEach(([n, ar, w, h, col], k) => { const x0 = 140 + k * 420, y0 = 90, u = 40;
          ctx.fillStyle = VCS.rgba(col, 0.15); ctx.fillRect(x0, y0, w * u, h * u); ctx.lineWidth = 3; ctx.strokeStyle = col; ctx.strokeRect(x0, y0, w * u, h * u);
          for (let g = 1; g < w; g++) plot.line(ctx, [[x0 + g * u, y0], [x0 + g * u, y0 + h * u]], th.grid, 1); for (let g = 1; g < h; g++) plot.line(ctx, [[x0, y0 + g * u], [x0 + w * u, y0 + g * u]], th.grid, 1);
          plot.label(ctx, `${n}: setW(5); setH(4)`, x0, y0 - 18, { size: 15, weight: 800, color: th.text });
          plot.label(ctx, `${w} × ${h} = ${ar} ${ar === L.expected ? '✓' : '✗ expected ' + L.expected}`, x0, y0 + h * u + 30, { size: 16, mono: true, weight: 800, color: col }); });
        plot.label(ctx, 'fix: make shapes immutable, or share a Shape interface instead of Square extends Rect', 500, 410, { size: 13, align: 'center', color: th.muted });
      }
      head.innerHTML = `<span class="ht-pill">${['CLASSES', 'VTABLES', 'DISPATCH', 'DIAMOND', 'CONFLICT', 'LISKOV'][fr.s]}</span><span class="ht-pill b">object ${NAMES[pick]}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'object', 0, 2, 1, pick, v => { pick = Math.round(v); kit.setFrames(build(), true); }, v => NAMES[Math.round(v)]);
    return { frames: build(), render };
  });
})();
