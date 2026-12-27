/* VisualCS simulation — behavioural patterns running: four shipping strategies quoting a parcel, a weather station notifying a changing set of observers, an editor’s undo and redo stacks command by command, a document workflow state machine accepting and rejecting events, a template-method importer and a lazy tree iterator, and an expense climbing an approval chain (sliders: parcel weight, expense amount), from VCS.dpat */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('behavioural-patterns', function (kit) {
    const P = VCS.dpat, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Behavioural patterns');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', TEAL = '#0d9488';
    const AMTS = [120, 500, 800, 5000, 12000, 50000, 75000];
    let kg = 3.2, amt = 4;
    function build() {
      const f = [], parcel = { id: 'X', kg, km: 40 }, keys = Object.keys(P.STRATS), costs = keys.map(k => P.STRATS[k].cost(parcel)), best = P.cheapest(parcel);
      f.push({ s: 0, kind: 'strategy', parcel, costs, best, t: `${kg} kg over 40 km: ` + keys.map((k, j) => `${P.STRATS[k].label} $${costs[j].toFixed(2)}`).join(' · ') + ` → cheapest ${P.STRATS[best[0]].label}`, x: 'checkout.setStrategy(s) swaps the formula; the checkout code never changes.' });
      const ob = P.observerDemo(); let sent = 0; const subsAt = [['phone', 'board'], ['phone', 'board'], ['phone', 'board'], ['phone', 'board', 'alarm'], ['phone', 'board', 'alarm'], ['board', 'alarm'], ['board', 'alarm']], reading = [null, 29, 31, null, 36, null, 33];
      ob.steps.forEach(([e, n], k) => { if (reading[k] !== null) sent += n; f.push({ s: 1, kind: 'observer', subs: subsAt[k], reading: reading[k], sent, t: `${e}: ${n} subscriber${n > 1 ? 's' : ''}; notifications so far ${sent}` + (reading[k] === 36 ? ' — alarm fires (≥ 35°)' : ''), x: reading[k] === null ? 'Subscriptions change at runtime; the station never knows concrete display classes.' : 'notify() calls update() on every current subscriber.' }); });
      const ed = P.editorDemo();
      ed.trace.forEach(t => f.push({ s: 2, kind: 'command', tr: t, t: `${t.note} → “${t.text}”`, x: t.note.startsWith('nothing') ? 'Typing a new command cleared the redo stack.' : t.note.startsWith('undo') ? 'Undo pops a command, reverses it and pushes it on the redo stack.' : 'Executed commands are pushed on the undo stack.' }));
      const st = P.runStates();
      st.trace.forEach((tr, k) => f.push({ s: 3, kind: 'state', tr, k, t: `${tr.from} + ${tr.e} → ${tr.ok ? tr.to : 'rejected (stays ' + tr.from + ')'}`, x: tr.ok ? 'The current state object decides the next state.' : 'This state has no handler for the event, so it is refused.' }));
      f[f.length - 1].t += ` · final ${st.final}, ${st.rejected} of ${st.trace.length} rejected`;
      const csv = P.importer('csv', P.CSV);
      f.push({ s: 4, kind: 'template', csv, js: P.importer('json', P.JSONIN), t: `template method: CSV ${csv.steps.join(' → ')}`, x: 'Only parse() differs between importers; the skeleton is fixed in the base class.' });
      const keysT = [50, 30, 70, 20, 40, 60, 80, 35, 45, 65], it = P.takeLazy(keysT, 3);
      f.push({ s: 4, kind: 'iter', keysT, it, t: `iterator: in-order generator, take 3 → ${it.out.join(', ')}; ${keysT.length - it.touched} keys never produced`, x: 'Lazy iteration stops as soon as the consumer stops asking.' });
      const a = AMTS[amt], ap = P.approve(a);
      f.push({ s: 5, kind: 'chain', a, ap, t: `$${a.toLocaleString('en')} → ${ap.path.join(' → ')} (handled by ${ap.who})`, x: 'Each handler either approves within its limit or forwards the request.', end: true });
      return f;
    }
    function box(ctx, x, y, w, h, c, t1, t2, hi) { ctx.fillStyle = VCS.rgba(c, hi ? 0.25 : 0.1); ctx.fillRect(x, y, w, h); ctx.strokeStyle = c; ctx.lineWidth = hi ? 3 : 1.5; ctx.strokeRect(x, y, w, h); plot.label(ctx, t1, x + w / 2, y + (t2 ? h / 2 - 2 : h / 2 + 5), { size: 14, weight: 800, align: 'center', color: c }); if (t2) plot.label(ctx, t2, x + w / 2, y + h / 2 + 16, { size: 12, align: 'center', mono: true, color: plot.theme().text }); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'strategy') {
        const keys = Object.keys(P.STRATS), mx = Math.max(...fr.costs);
        keys.forEach((k, j) => { const y = 60 + j * 80, w = fr.costs[j] / mx * 560, c = k === fr.best[0] ? GREEN : k === 'express' ? PURPLE : BLUE; plot.label(ctx, P.STRATS[k].label, 40, y + 28, { size: 15, weight: 800, color: c }); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(200, y + 6, w, 34); plot.label(ctx, `$${fr.costs[j].toFixed(2)}`, 210 + w, y + 30, { size: 15, weight: 800, mono: true, color: c }); });
        plot.label(ctx, `checkout.setStrategy(${fr.best[0]}).quote({ kg: ${fr.parcel.kg}, km: 40 })`, 40, 400, { size: 14, mono: true, color: th.muted });
        head.innerHTML = `<span class="ht-pill">STRATEGY</span><span class="ht-pill b">${fr.parcel.kg} kg</span><span class="ht-pill g">best: ${P.STRATS[fr.best[0]].label}</span>`;
      } else if (fr.kind === 'observer') {
        box(ctx, 380, 30, 240, 70, AMBER, 'WeatherStation', fr.reading === null ? 'subject' : `reading ${fr.reading}°`, fr.reading !== null);
        ['phone', 'board', 'alarm'].forEach((o, k) => { const x = 80 + k * 310, on = fr.subs.includes(o), fire = o === 'alarm' && fr.reading >= 35, c = on ? (fire ? RED : BLUE) : th.muted; if (on) plot.arrow(ctx, 500, 100, x + 110, 250, fr.reading !== null ? AMBER : th.muted, { w: fr.reading !== null ? 2.5 : 1.2, dash: fr.reading !== null ? null : [5, 4] }); box(ctx, x, 250, 220, 70, c, o + (on ? '' : ' (not subscribed)'), on && fr.reading !== null ? (o === 'alarm' ? (fire ? 'ALARM!' : 'quiet') : `shows ${fr.reading}°`) : '', fire); });
        head.innerHTML = `<span class="ht-pill">OBSERVER</span><span class="ht-pill b">${fr.subs.length} subscribers</span><span class="ht-pill">sent ${fr.sent}</span>`;
      } else if (fr.kind === 'command') {
        ctx.fillStyle = VCS.rgba(BLUE, 0.06); ctx.fillRect(40, 30, 920, 70); ctx.strokeStyle = BLUE; ctx.strokeRect(40, 30, 920, 70);
        plot.label(ctx, '“' + fr.tr.text + '”', 60, 76, { size: 26, weight: 800, mono: true, color: BLUE });
        [['undo stack', fr.tr.undo, AMBER, 100], ['redo stack', fr.tr.redo, PURPLE, 560]].forEach(([lab, st, c, x]) => { plot.label(ctx, lab, x, 140, { size: 14, weight: 800, color: c }); st.forEach((n, k) => box(ctx, x, 380 - (k + 1) * 46, 320, 40, c, n, '', k === st.length - 1)); if (!st.length) plot.label(ctx, '(empty)', x, 360, { size: 13, color: th.muted }); ctx.strokeStyle = th.axis; ctx.beginPath(); ctx.moveTo(x - 6, 150); ctx.lineTo(x - 6, 384); ctx.lineTo(x + 326, 384); ctx.lineTo(x + 326, 150); ctx.stroke(); });
        head.innerHTML = `<span class="ht-pill">COMMAND</span><span class="ht-pill b">undo ${fr.tr.undo.length}</span><span class="ht-pill">redo ${fr.tr.redo.length}</span>`;
      } else if (fr.kind === 'state') {
        const pos = { Draft: [140, 250], Review: [420, 100], Published: [680, 250], Archived: [890, 360] };
        Object.entries(P.STATES).forEach(([s, ev]) => Object.entries(ev).forEach(([e, to]) => { if (!to || to === s) return; const [x1, y1] = pos[s], [x2, y2] = pos[to], act = fr.tr.ok && fr.tr.from === s && fr.tr.e === e; plot.arrow(ctx, x1, y1, x2, y2, act ? GREEN : th.muted, { w: act ? 3 : 1.4, r1: 58, r2: 62, bend: 0.18, label: e }); }));
        Object.entries(pos).forEach(([s, [x, y]]) => { const cur = s === fr.tr.from, nxt = s === fr.tr.to && fr.tr.ok, c = nxt ? GREEN : cur ? (fr.tr.ok ? AMBER : RED) : BLUE; plot.circle(ctx, x, y, 56, c, { fill: VCS.rgba(c, nxt || cur ? 0.2 : 0.08), lw: nxt || cur ? 3 : 1.5 }); plot.label(ctx, s, x, y + 5, { size: 15, weight: 800, align: 'center', color: c }); });
        plot.label(ctx, `event: ${fr.tr.e}`, 40, 40, { size: 18, weight: 800, mono: true, color: fr.tr.ok ? GREEN : RED });
        if (!fr.tr.ok) plot.label(ctx, `${fr.tr.from} has no “${fr.tr.e}” → rejected`, 40, 70, { size: 14, weight: 700, color: RED });
        head.innerHTML = `<span class="ht-pill">STATE</span><span class="ht-pill ${fr.tr.ok ? 'g' : 'r'}">${fr.tr.ok ? 'accepted' : 'rejected'}</span><span class="ht-pill">event ${fr.k + 1}/10</span>`;
      } else if (fr.kind === 'template') {
        ['open()', 'parse()', 'validate()', 'save()'].forEach((s, k) => { const x = 40 + k * 240; box(ctx, x, 40, 200, 60, s === 'parse()' ? AMBER : BLUE, s, s === 'parse()' ? 'subclass hook' : 'base class'); if (k) plot.arrow(ctx, x - 40, 70, x, 70, th.muted, { w: 2 }); });
        [['CsvImporter', fr.csv], ['JsonImporter', fr.js]].forEach(([n, r], k) => { const y = 160 + k * 120; plot.label(ctx, n, 40, y, { size: 15, weight: 800, color: k ? PURPLE : TEAL }); r.steps.forEach((s, j) => plot.label(ctx, s, 60, y + 24 + j * 20, { size: 12, mono: true, color: th.text })); });
        head.innerHTML = '<span class="ht-pill">TEMPLATE METHOD</span>';
      } else if (fr.kind === 'iter') {
        const toTree = n => n ? { label: String(n.k), kids: [n.l, n.r].filter(Boolean).map(toTree), k: n.k } : null, root = toTree(P.bst(fr.keysT));
        plot.tree(ctx, root, { x: 60, y: 20, w: 620, h: 360 }, { kids: n => n.kids, text: n => n.label, color: n => fr.it.out.includes(n.k) ? GREEN : th.muted, sub: n => fr.it.out.includes(n.k) ? `#${fr.it.out.indexOf(n.k) + 1}` : '', r: 24, maxDy: 95 });
        plot.label(ctx, 'for (const k of inorder(root)) {', 720, 100, { size: 13, mono: true, color: th.text }); plot.label(ctx, '  out.push(k);', 720, 124, { size: 13, mono: true, color: th.text }); plot.label(ctx, '  if (out.length === 3) break; }', 720, 148, { size: 13, mono: true, color: th.text });
        plot.label(ctx, `out = [${fr.it.out.join(', ')}]`, 720, 200, { size: 18, weight: 800, mono: true, color: GREEN });
        head.innerHTML = '<span class="ht-pill">ITERATOR</span><span class="ht-pill g">lazy</span>';
      } else {
        P.CHAIN.forEach(([who, lim], k) => { const x = 40 + k * 240, on = fr.ap.path.includes(who), me = who === fr.ap.who; box(ctx, x, 150, 200, 80, me ? GREEN : on ? AMBER : th.muted, who, lim === Infinity ? 'any amount' : `≤ $${lim.toLocaleString('en')}`, me); if (k) plot.arrow(ctx, x - 40, 190, x, 190, on ? AMBER : th.muted, { w: on ? 2.5 : 1.2, label: on ? 'forward' : '' }); });
        plot.label(ctx, `expense $${fr.a.toLocaleString('en')}`, 40, 80, { size: 22, weight: 800, mono: true, color: BLUE });
        plot.label(ctx, `approved by ${fr.ap.who} after ${fr.ap.path.length} handler${fr.ap.path.length > 1 ? 's' : ''}`, 40, 300, { size: 16, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">CHAIN</span><span class="ht-pill g">${fr.ap.who}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'parcel weight (kg)', 0.5, 10, 0.1, kg, v => { kg = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => (Math.round(v * 10) / 10).toFixed(1));
    kit.slider(ctrl, 'expense', 0, AMTS.length - 1, 1, amt, v => { amt = Math.round(v); kit.setFrames(build(), true); }, v => '$' + AMTS[Math.round(v)].toLocaleString('en'));
    return { frames: build(), render };
  });
})();
