/* VisualCS simulation — SOLID measured: the ReportManager method–field graph and its LCOM4 split, change impact of adding a type or an operation to switch-based and polymorphic designs, the Rectangle/Square contract test, stub counts from a fat interface, and instability and main-sequence distance before and after dependency inversion (sliders: operations, types), from VCS.dpat */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('solid-principles', function (kit) {
    const P = VCS.dpat, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'SOLID principles');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const GC = [BLUE, AMBER, PURPLE, GREEN];
    let ops = 4, types = 3;
    function build() {
      const f = [], g = P.lcom4(P.GOD);
      f.push({ s: 0, kind: 'graph', split: false, g, t: `ReportManager: ${Object.keys(P.GOD.methods).length} methods, ${P.GOD.fields.length} fields; methods linked by shared fields form ${g.lcom4} separate groups → LCOM4 = ${g.lcom4}`, x: 'No method in one group touches a field of another: three responsibilities in one class.' });
      f.push({ s: 0, kind: 'graph', split: true, g, t: 'split along the groups: ' + P.split(P.GOD).map(c => `${c.name} (LCOM4 ${P.lcom4(c).lcom4})`).join(', '), x: 'Each class now has one reason to change.' });
      f.push({ s: 1, kind: 'grid', add: 'type', t: `add a new type: switch design edits ${ops} functions; class design adds 1 class and edits 0`, x: 'Polymorphism makes new types cheap.' });
      f.push({ s: 1, kind: 'grid', add: 'op', t: `add a new operation: switch design adds 1 function; class design edits all ${types} classes`, x: 'The trade-off: choose which axis should be cheap to extend.' });
      const sh = P.shapes(), t0 = P.totalArea(sh), t1 = P.totalArea([...sh, new P.Hexagon(2)]);
      f.push({ s: 1, kind: 'shapes', sh: [...sh, new P.Hexagon(2)], t: `totalArea() over circle, rect, triangle = ${t0.toFixed(3)}; add Hexagon(2) → ${t1.toFixed(3)} with totalArea() unchanged`, x: 'Closed for modification, open for extension.' });
      f.push({ s: 2, kind: 'lsp', r: P.lspTest(), t: 'contract: setWidth(5); setHeight(4) ⇒ area = 20 · ' + P.lspTest().map(r => `${r.name}: ${r.area} ${r.pass ? '✓' : '✗'}`).join(' · '), x: 'Square strengthens the invariant (w = h), so code written for Rectangle breaks.' });
      const isp = P.isp();
      f.push({ s: 3, kind: 'isp', isp, split: false, t: `one Machine interface (${P.FAT.join(', ')}): ` + isp.rows.map(r => `${r.client} ${r.stubs.length}`).join(', ') + ` → ${isp.stubs} stub methods`, x: 'Each stub is a method a client must write but never wants.' });
      f.push({ s: 3, kind: 'isp', isp, split: true, t: 'role interfaces Printer, Scanner, Fax, Stapler: each client implements only what it needs → 0 stubs', x: 'Clients depend only on methods they use.' });
      ['before', 'after'].forEach((w, k) => { const d = P.distance(P.DEPS[w]); f.push({ s: 4, kind: 'deps', w, d, t: `${w}: ` + Object.entries(d).map(([m, v]) => `${m} I ${v.I.toFixed(2)} D ${v.D.toFixed(2)}`).join(' · '), x: k ? 'Abstractions are stable (I = 0), details are free to change (I = 1): all D = 0 except the service.' : 'Concrete repositories are depended on and depend on nothing: stable but concrete, D = 1 (zone of pain).' }); });
      const d0 = P.distance(P.DEPS.before), d1 = P.distance(P.DEPS.after);
      f.push({ s: 5, kind: 'summary', rows: [['S  LCOM4', g.lcom4, 1], ['O  edits per new type', ops, 0], ['L  contract failures', 1, 0], ['I  stub methods', isp.stubs, 0], ['D  max distance D', Math.max(...Object.values(d0).map(v => v.D)), Math.max(...Object.values(d1).map(v => v.D))]], t: 'every principle as a number: before → after the refactoring', x: 'Measure first, then refactor where the numbers and the change history agree.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'graph') {
        const ms = Object.keys(P.GOD.methods), fs = P.GOD.fields, comp = {}; fr.g.comps.forEach((c, k) => { c.methods.forEach(m => comp[m] = k); c.fields.forEach(x => comp['f:' + x] = k); });
        if (!fr.split) {
          const my = m => 40 + ms.indexOf(m) * 52, fy = x => 50 + fs.indexOf(x) * 60;
          ms.forEach(m => P.GOD.methods[m].fields.forEach(x => plot.line(ctx, [[300, my(m)], [620, fy(x)]], VCS.rgba(GC[comp[m]], 0.6), 2)));
          ms.forEach(m => { const c = GC[comp[m]]; ctx.fillStyle = VCS.rgba(c, 0.12); ctx.fillRect(120, my(m) - 18, 180, 36); ctx.strokeStyle = c; ctx.strokeRect(120, my(m) - 18, 180, 36); plot.label(ctx, m + '()', 210, my(m) + 5, { size: 14, weight: 800, align: 'center', mono: true, color: c }); });
          fs.forEach(x => { const c = GC[comp['f:' + x]]; plot.circle(ctx, 640, fy(x), 16, c, { fill: VCS.rgba(c, 0.15), lw: 2 }); plot.label(ctx, x, 666, fy(x) + 5, { size: 14, weight: 700, mono: true, color: c }); });
          plot.label(ctx, 'methods', 210, 18, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'fields', 640, 18, { size: 12, align: 'center', color: th.muted });
        } else {
          P.split(P.GOD).forEach((c, k) => { const x = 30 + k * 330, col = GC[k]; ctx.fillStyle = VCS.rgba(col, 0.08); ctx.fillRect(x, 40, 300, 300); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(x, 40, 300, 300); plot.label(ctx, c.name, x + 150, 72, { size: 18, weight: 800, align: 'center', color: col }); c.fields.forEach((fd, j) => plot.label(ctx, '− ' + fd, x + 24, 112 + j * 26, { size: 14, mono: true, color: th.text })); Object.keys(c.methods).forEach((m, j) => plot.label(ctx, '+ ' + m + '()', x + 24, 190 + j * 28, { size: 14, mono: true, weight: 700, color: col })); plot.label(ctx, 'LCOM4 = 1', x + 150, 320, { size: 14, weight: 800, align: 'center', color: GREEN }); });
        }
        head.innerHTML = `<span class="ht-pill">S · COHESION</span><span class="ht-pill ${fr.split ? 'g' : 'r'}">LCOM4 = ${fr.split ? 1 : fr.g.lcom4}</span>`;
      } else if (fr.kind === 'grid') {
        const T = Math.min(types, 7), O = Math.min(ops, 7), cw = 62, rh = 34;
        [['switch design: one function per operation', 40, true], ['class design: one class per type', 520, false]].forEach(([title, x0, sw]) => {
          plot.label(ctx, title, x0, 30, { size: 14, weight: 800, color: th.text });
          for (let r = 0; r <= T; r++) for (let c = 0; c <= O; c++) {
            const newRow = r === T, newCol = c === O;
            if (fr.add === 'type' && newCol) continue; if (fr.add === 'op' && newRow) continue;
            const touched = fr.add === 'type' ? newRow : newCol, editExisting = fr.add === 'type' ? sw : !sw, col = touched ? (editExisting ? RED : GREEN) : th.grid;
            ctx.fillStyle = touched ? VCS.rgba(col, 0.2) : th.surface; ctx.fillRect(x0 + 90 + c * cw, 60 + r * rh, cw - 4, rh - 4); ctx.strokeStyle = col; ctx.strokeRect(x0 + 90 + c * cw, 60 + r * rh, cw - 4, rh - 4);
          }
          for (let r = 0; r < T + (fr.add === 'type' ? 1 : 0); r++) plot.label(ctx, r === T ? 'NEW' : `type ${r + 1}`, x0 + 82, 82 + r * rh, { size: 11, align: 'right', weight: r === T ? 800 : 400, color: r === T ? AMBER : th.muted });
          for (let c = 0; c < O + (fr.add === 'op' ? 1 : 0); c++) plot.label(ctx, c === O ? 'NEW' : `op ${c + 1}`, x0 + 90 + c * cw + cw / 2 - 2, 54, { size: 11, align: 'center', weight: c === O ? 800 : 400, color: c === O ? AMBER : th.muted });
          const edits = fr.add === 'type' ? (sw ? O : 0) : (sw ? 0 : T);
          plot.label(ctx, `existing units edited: ${edits}`, x0, 400, { size: 16, weight: 800, color: edits ? RED : GREEN });
        });
        plot.label(ctx, 'red = edit an existing function/class · green = add new code only', 40, 428, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">O · CHANGE IMPACT</span><span class="ht-pill b">${fr.add === 'type' ? 'new type' : 'new operation'}</span>`;
      } else if (fr.kind === 'shapes') {
        fr.sh.forEach((s, k) => { const x = 110 + k * 220, y = 180, nw = k === 3, c = nw ? GREEN : BLUE; ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.fillStyle = VCS.rgba(c, 0.15); ctx.beginPath();
          if (s.r) ctx.arc(x, y, s.r * 40, 0, 7); else if (s.w) ctx.rect(x - s.w * 20, y - s.h * 20, s.w * 40, s.h * 40); else if (s.a) { ctx.moveTo(x - 60, y + 50); ctx.lineTo(x + 60, y + 50); ctx.lineTo(x - 60, y - 70); ctx.closePath(); } else { for (let j = 0; j < 6; j++) { const a = Math.PI / 3 * j; ctx[j ? 'lineTo' : 'moveTo'](x + 70 * Math.cos(a), y + 70 * Math.sin(a)); } ctx.closePath(); }
          ctx.fill(); ctx.stroke(); plot.label(ctx, `${s.constructor.name}`, x, 300, { size: 15, weight: 800, align: 'center', color: c }); plot.label(ctx, `area ${s.area().toFixed(3)}`, x, 324, { size: 13, align: 'center', mono: true, color: th.text }); });
        plot.label(ctx, 'totalArea = shapes.reduce((s, x) => s + x.area(), 0)   ← never edited', 110, 390, { size: 14, mono: true, weight: 700, color: GREEN });
        head.innerHTML = '<span class="ht-pill">O · EXTEND</span><span class="ht-pill g">+ Hexagon, 0 edits</span>';
      } else if (fr.kind === 'lsp') {
        fr.r.forEach((r, k) => { const x0 = 120 + k * 430, c = r.pass ? GREEN : RED, w = r.pass ? 5 : 4, h = 4; ctx.fillStyle = VCS.rgba(c, 0.15); ctx.fillRect(x0, 90, w * 50, h * 50); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.strokeRect(x0, 90, w * 50, h * 50); plot.label(ctx, r.name, x0, 70, { size: 15, weight: 800, color: c }); plot.label(ctx, `w = ${w}, h = ${h}`, x0, 330, { size: 14, mono: true, color: th.text }); plot.label(ctx, `area = ${r.area} ${r.pass ? '✓ = 20' : '✗ expected 20'}`, x0, 358, { size: 16, weight: 800, mono: true, color: c }); });
        plot.label(ctx, 'r.setWidth(5); r.setHeight(4); assert r.area() === 20', 120, 410, { size: 14, mono: true, color: th.muted });
        head.innerHTML = '<span class="ht-pill">L · CONTRACT TEST</span><span class="ht-pill r">Square fails</span>';
      } else if (fr.kind === 'isp') {
        const rows = [['client', ...P.FAT]];
        fr.isp.rows.forEach(r => rows.push([r.client, ...P.FAT.map(m => r.needs.includes(m) ? 'uses' : fr.split ? '' : 'STUB')]));
        plot.table(ctx, 80, 50, rows, { colW: [200, 140, 140, 140, 140], rowH: 52, head: true, size: 15, color: (r, c) => rows[r][c] === 'STUB' ? RED : rows[r][c] === 'uses' ? GREEN : th.text, fill: (r, c) => rows[r][c] === 'STUB' ? VCS.rgba(RED, 0.12) : null });
        plot.label(ctx, fr.split ? 'role interfaces: implement only what you use → 0 stubs' : `one fat interface → ${fr.isp.stubs} stubs`, 80, 350, { size: 18, weight: 800, color: fr.split ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">I · INTERFACES</span><span class="ht-pill ${fr.split ? 'g' : 'r'}">${fr.split ? 0 : fr.isp.stubs} stubs</span>`;
      } else if (fr.kind === 'deps') {
        const g = P.DEPS[fr.w], pos = fr.w === 'before' ? { Controller: [120, 210], OrderService: [380, 210], MySqlOrderRepo: [700, 110], SmtpMailer: [700, 310] } : { Controller: [100, 210], OrderService: [330, 210], OrderRepo: [580, 110], Mailer: [580, 310], MySqlOrderRepo: [850, 110], SmtpMailer: [850, 310] };
        Object.keys(g).forEach(m => g[m].forEach(t => { const [x1, y1] = pos[m], [x2, y2] = pos[t]; plot.arrow(ctx, x1, y1, x2, y2, th.muted, { w: 2, r1: 62, r2: 66, dash: P.ABSTRACT.includes(t) && /^(MySql|Smtp)/.test(m) ? [6, 4] : null }); }));
        Object.entries(pos).forEach(([m, [x, y]]) => { const d = fr.d[m], abs = P.ABSTRACT.includes(m), c = d.D > 0.5 ? RED : d.D > 0.2 ? AMBER : GREEN; ctx.fillStyle = VCS.rgba(c, 0.12); ctx.fillRect(x - 85, y - 34, 170, 68); ctx.strokeStyle = c; ctx.lineWidth = 2; if (abs) ctx.setLineDash([5, 4]); ctx.strokeRect(x - 85, y - 34, 170, 68); ctx.setLineDash([]); plot.label(ctx, (abs ? '«interface» ' : '') + m, x, y - 8, { size: abs ? 12 : 13, weight: 800, align: 'center', color: c }); plot.label(ctx, `I ${d.I.toFixed(2)} · A ${d.A} · D ${d.D.toFixed(2)}`, x, y + 18, { size: 12, align: 'center', mono: true, color: th.text }); });
        head.innerHTML = `<span class="ht-pill">D · DEPENDENCIES</span><span class="ht-pill ${fr.w === 'after' ? 'g' : 'r'}">${fr.w}</span>`;
      } else {
        fr.rows.forEach(([lab, a, b], k) => { const y = 50 + k * 70, mx = Math.max(a, 1); plot.label(ctx, lab, 40, y + 22, { size: 15, weight: 800, mono: true, color: th.text }); ctx.fillStyle = VCS.rgba(RED, 0.6); ctx.fillRect(330, y, a / mx * 260, 24); ctx.fillStyle = VCS.rgba(GREEN, 0.7); ctx.fillRect(330, y + 28, Math.max(3, b / mx * 260), 24); plot.label(ctx, `before ${a}`, 600, y + 18, { size: 13, weight: 700, color: RED }); plot.label(ctx, `after ${b}`, 600, y + 46, { size: 13, weight: 700, color: GREEN }); });
        head.innerHTML = '<span class="ht-pill">SUMMARY</span><span class="ht-pill g">all improved</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'operations k', 2, 7, 1, ops, v => { ops = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'types', 2, 7, 1, types, v => { types = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
