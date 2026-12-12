/* VisualCS simulation — parse PDDL, ground actions, plan by breadth-first forward search, replay the plan on a picture of the world */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('ai-planning', function (kit) {
    const P = VCS.plan, esc = VCS.esc || (s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])));
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const split = kit.h('div', { class: 'pl-split' }); kit.stage.appendChild(split);
    const pic = kit.h('div', { class: 'pl-pic' }), facts = kit.h('div', { class: 'pl-facts' });
    split.appendChild(pic); split.appendChild(facts);
    const info = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(info);
    const ed = kit.h('div', { class: 'pl-ed' }); kit.below.appendChild(ed);
    let pid = 'fetch', dText = P.presets.fetch.d, pText = P.presets.fetch.p, layout = P.presets.fetch.layout, R = null, err = '';

    function build() {
      try { R = P.plan(dText, pText); err = ''; } catch (e) { R = null; err = e.message; }
      if (!R) return [{ s: 0, k: -1, t: 'PDDL error', x: esc(err), end: true }];
      const sch = R.acts.reduce((m, a) => { m[a.schema] = (m[a.schema] || 0) + 1; return m; }, {});
      const fr = [
        { s: 0, k: 0, t: `Domain “${R.D.name}”, problem “${R.P.name}”`, x: `Predicates: ${Object.entries(R.D.preds).map(([k, v]) => `${k}/${v.length}`).join(', ')}. Action schemas: ${R.D.actions.map(a => `${a.name}(${a.params.map(p => p.name + (p.type !== 'object' ? ' - ' + p.type : '')).join(', ')})`).join('; ')}. Objects: ${R.P.objects.length}. Initial state: ${R.init.length} facts.` },
        { s: 2, k: 0, t: `Grounded ${R.acts.length} concrete actions`, x: `${Object.entries(sch).map(([k, v]) => `${k}: ${v}`).join(', ')}. Every parameter is replaced by each object of the right type; combinations that break a <b>static</b> precondition (one no action changes, such as ${staticPreds().join(', ') || 'none here'}) are discarded at once.` },
        { s: 3, k: 0, t: R.found ? `Breadth-first search: plan of ${R.steps.length} actions` : 'Breadth-first search: no plan exists', x: `${R.expanded} states expanded, ${R.generated} distinct states generated. States per depth: ${R.layers.map((n, d) => `${d}:${n || 0}`).join('  ')}. ${R.found ? 'BFS explores all shorter plans first, so no shorter plan exists.' : 'Every reachable state was examined and none satisfies the goal.'}`, end: !R.found }
      ];
      R.steps.forEach((a, i) => fr.push({ s: 4, k: i + 1, t: `${i + 1}. ${a.name}`, x: `<b>Preconditions</b> ${[...a.pre, ...a.neg.map(f => 'not ' + f), ...a.statics].join(' ') || '—'} all hold. <b>Delete</b> ${a.del.join(' ') || '—'}. <b>Add</b> ${a.add.join(' ') || '—'}. Everything else persists.` }));
      if (R.found) fr.push({ s: 5, k: R.steps.length, fin: true, t: 'Goal satisfied', x: `Goal: ${[...R.goal.pos, ...R.goal.neg.map(f => 'not ' + f)].join(' ')} — all hold in the final state. Plan:<br>${R.steps.map((a, i) => `${i + 1}. ${a.name}`).join('<br>')}`, end: true });
      return fr;
    }
    function staticPreds() { if (!R) return []; const ch = new Set(R.D.actions.flatMap(a => a.eff.map(l => l.atom[0]))); return Object.keys(R.D.preds).filter(p => !ch.has(p)); }

    function render(i, f) {
      if (!R) { pic.innerHTML = ''; facts.innerHTML = ''; head.innerHTML = '<span class="ht-pill r">error</span>'; info.innerHTML = `⚠ ${esc(err)}`; return; }
      const k = Math.max(0, f.k), state = R.states[k], prev = k > 0 ? R.states[k - 1] : null, act = k > 0 ? R.steps[k - 1] : null;
      const stat = new Set(staticPreds()), pred = x => x.slice(1).split(/[ )]/)[0];
      const shown = state.filter(x => !stat.has(pred(x))), hidden = state.length - shown.length;
      const added = new Set(act && f.s === 4 ? act.add : []), deleted = act && f.s === 4 ? act.del.filter(x => !state.includes(x)) : [];
      const goal = new Set(R.goal.pos);
      facts.innerHTML = `<div class="sim-cap">State ${k} — true facts</div>${shown.map(x => `<span class="pl-f${added.has(x) ? ' add' : ''}${goal.has(x) ? ' goal' : ''}">${esc(x)}</span>`).join('')}${deleted.map(x => `<span class="pl-f del">${esc(x)}</span>`).join('')}${hidden ? `<div class="pl-note">+ ${hidden} static fact${hidden > 1 ? 's' : ''} (${[...stat].join(', ')}) not shown</div>` : ''}<div class="pl-note">goal: ${[...R.goal.pos, ...R.goal.neg.map(x => 'not ' + x)].map(x => `<span class="pl-f goal">${esc(x)}</span>`).join(' ')}</div>`;
      pic.innerHTML = picture(state, k);
      const done = R.goal.pos.filter(x => state.includes(x)).length;
      head.innerHTML = `<span class="ht-pill">${R.acts.length} ground actions</span>${f.s >= 3 ? `<span class="ht-pill b">${R.expanded} states expanded</span>` : ''}${R.found ? `<span class="ht-pill">step ${k} / ${R.steps.length}</span>` : '<span class="ht-pill r">no plan</span>'}<span class="ht-pill ${done === R.goal.pos.length ? 'g' : ''}">goal facts ${done}/${R.goal.pos.length}</span>`;
      info.textContent = act ? `${act.name}\n  pre: ${[...act.pre, ...act.neg.map(x => 'not ' + x)].join(' ') || '—'}\n  del: ${act.del.join(' ') || '—'}\n  add: ${act.add.join(' ') || '—'}` : `init: ${R.init.filter(x => !stat.has(pred(x))).join(' ')}`;
    }
    const atoms = (state, p) => state.map(x => x.slice(1, -1).split(' ')).filter(a => a[0] === p);
    function picture(state, k) {
      if (R.D.preds['on-table']) return blocks(state);
      if (R.D.preds['agent-at']) return cave(state, k);
      if (R.D.preds['robot-at']) return rooms(state, k);
      return '<div class="pl-note">No picture for this domain — the fact list shows the state.</div>';
    }
    function rooms(state) {
      const rs = R.P.objects.filter(o => o.type === 'room').map(o => o.name);
      const pos = {}; rs.forEach((r, i) => { pos[r] = layout && layout[r] ? layout[r] : [i % 2, Math.floor(i / 2)]; });
      const bw = 150, bh = 96, gx = 70, gy = 50, X = r => 20 + pos[r][0] * (bw + gx), Y = r => 20 + pos[r][1] * (bh + gy);
      const W = 40 + (Math.max(...rs.map(r => pos[r][0])) + 1) * (bw + gx) - gx, H = 40 + (Math.max(...rs.map(r => pos[r][1])) + 1) * (bh + gy) - gy;
      let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="Rooms">`;
      const doors = atoms(R.init.map(x => x), 'door');
      doors.forEach(([, a, b]) => { if (a < b && pos[a] && pos[b]) s += `<line x1="${X(a) + bw / 2}" y1="${Y(a) + bh / 2}" x2="${X(b) + bw / 2}" y2="${Y(b) + bh / 2}" stroke="var(--border-strong)" stroke-width="6"/>`; });
      const robot = (atoms(state, 'robot-at')[0] || [])[1], carry = atoms(state, 'carrying').map(a => a[1]);
      rs.forEach(r => {
        const items = atoms(state, 'at').filter(a => a[2] === r).map(a => a[1]);
        s += `<rect x="${X(r)}" y="${Y(r)}" width="${bw}" height="${bh}" rx="10" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="2"/><text x="${X(r) + 10}" y="${Y(r) + 20}" font-size="13" font-weight="700" fill="var(--muted)">${r}</text>`;
        items.forEach((it, j) => { s += `<circle cx="${X(r) + 30 + j * 30}" cy="${Y(r) + 64}" r="11" fill="#f59e0b"/><text x="${X(r) + 30 + j * 30}" y="${Y(r) + 88}" text-anchor="middle" font-size="11" fill="var(--text)">${it}</text>`; });
        if (r === robot) s += `<rect x="${X(r) + bw - 62}" y="${Y(r) + 36}" width="44" height="40" rx="8" fill="#2563eb"/><text x="${X(r) + bw - 40}" y="${Y(r) + 62}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">bot</text>${carry.map((c, j) => `<circle cx="${X(r) + bw - 40 + j * 14}" cy="${Y(r) + 32}" r="9" fill="#f59e0b" stroke="#fff" stroke-width="2"/>`).join('')}`;
      });
      return s + '</svg>';
    }
    function cave(state, k) {
      const c = 70, W = 4 * c + 40, H = 4 * c + 40, X = x => 20 + (x - 1) * c, Y = y => 20 + (4 - y) * c;
      const cell = n => [+n[1], +n[2]], init = R.init;
      let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="Wumpus cave">`;
      for (let x = 1; x <= 4; x++) for (let y = 1; y <= 4; y++) s += `<rect x="${X(x)}" y="${Y(y)}" width="${c}" height="${c}" fill="var(--surface)" stroke="var(--border-strong)"/><text x="${X(x) + 4}" y="${Y(y) + 13}" font-size="10" fill="var(--muted)">${x},${y}</text>`;
      const path = R.states.slice(0, k + 1).map(st => (atoms(st, 'agent-at')[0] || [])[1]).filter(Boolean).map(cell);
      if (path.length > 1) s += `<polyline points="${path.map(([x, y]) => `${X(x) + c / 2},${Y(y) + c / 2}`).join(' ')}" fill="none" stroke="#2563eb" stroke-width="3" stroke-dasharray="6 4"/>`;
      atoms(init, 'pit').forEach(([, n]) => { const [x, y] = cell(n); s += `<circle cx="${X(x) + c / 2}" cy="${Y(y) + c / 2}" r="22" fill="#1e293b"/><text x="${X(x) + c / 2}" y="${Y(y) + c / 2 + 4}" text-anchor="middle" font-size="11" fill="#fff">pit</text>`; });
      atoms(init, 'wumpus').forEach(([, n]) => { const [x, y] = cell(n); s += `<circle cx="${X(x) + c / 2}" cy="${Y(y) + c / 2}" r="22" fill="#dc2626"/><text x="${X(x) + c / 2}" y="${Y(y) + c / 2 + 5}" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">W</text>`; });
      atoms(state, 'gold-at').forEach(([, n]) => { const [x, y] = cell(n); s += `<polygon points="${star(X(x) + c / 2, Y(y) + c / 2 - 12, 13)}" fill="#eab308" stroke="#a16207"/>`; });
      const a = (atoms(state, 'agent-at')[0] || [])[1];
      if (a) { const [x, y] = cell(a); s += `<circle cx="${X(x) + c / 2}" cy="${Y(y) + c / 2 + 10}" r="15" fill="#2563eb"/><text x="${X(x) + c / 2}" y="${Y(y) + c / 2 + 15}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">A</text>${state.includes('(has-gold)') ? `<polygon points="${star(X(x) + c / 2 + 18, Y(y) + c / 2 - 2, 8)}" fill="#eab308" stroke="#a16207"/>` : ''}`; }
      return s + '</svg>';
    }
    const star = (cx, cy, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`; }).join(' ');
    function blocks(state) {
      const objs = R.P.objects.map(o => o.name).sort(), on = {}; atoms(state, 'on').forEach(([, x, y]) => { on[y] = x; });
      const bases = atoms(state, 'on-table').map(a => a[1]).sort(), held = (atoms(state, 'holding')[0] || [])[1];
      const b = 54, W = 60 + Math.max(3, objs.length) * (b + 30), H = 60 + (objs.length + 1) * b;
      const ground = H - 24;
      let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="Blocks"><line x1="10" y1="${ground}" x2="${W - 10}" y2="${ground}" stroke="var(--border-strong)" stroke-width="4"/>`;
      const box = (x, y, n, col) => `<rect x="${x}" y="${y}" width="${b}" height="${b}" rx="6" fill="${col}" stroke="var(--border-strong)" stroke-width="2"/><text x="${x + b / 2}" y="${y + b / 2 + 7}" text-anchor="middle" font-size="20" font-weight="800" fill="#fff">${n.toUpperCase()}</text>`;
      const col = n => ['#2563eb', '#16a34a', '#dc2626', '#7c3aed', '#d97706'][objs.indexOf(n) % 5];
      bases.forEach((base, i) => { let x = 30 + i * (b + 30), y = ground - b; for (let n = base; n; n = on[n], y -= b) s += box(x, y, n, col(n)); });
      if (held) s += `<line x1="${W - b / 2 - 30}" y1="0" x2="${W - b / 2 - 30}" y2="20" stroke="var(--muted)" stroke-width="3"/>${box(W - b - 30, 20, held, col(held))}<text x="${W - b / 2 - 30}" y="${20 + b + 16}" text-anchor="middle" font-size="11" fill="var(--muted)">held</text>`;
      return s + '</svg>';
    }

    function drawEd() {
      ed.innerHTML = `<div class="pl-ed-grid"><label>Domain file<textarea class="pl-ta" spellcheck="false" data-k="d">${esc(dText)}</textarea></label><label>Problem file<textarea class="pl-ta" spellcheck="false" data-k="p">${esc(pText)}</textarea></label></div><div class="lp-row"><button class="btn btn-sm btn-primary" type="button">Plan</button><span class="asm-err" role="status"></span></div>`;
      const msg = ed.querySelector('.asm-err');
      ed.querySelector('button').addEventListener('click', () => {
        dText = ed.querySelector('[data-k=d]').value; pText = ed.querySelector('[data-k=p]').value; layout = null;
        Object.values(pb).forEach(b => b.classList.remove('on'));
        const fr = build(); msg.textContent = R ? (R.found ? `✔ plan of ${R.steps.length} actions` : '✘ no plan exists') : `⚠ ${err}`;
        kit.setFrames(fr, false);
      });
    }
    kit.caption('Example');
    const pb = {};
    Object.entries(P.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { pid = id; dText = p.d; pText = p.p; layout = p.layout; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); drawEd(); kit.setFrames(build(), false); }); });
    pb.fetch.classList.add('on');
    drawEd();
    return { frames: build(), render };
  });
})();
