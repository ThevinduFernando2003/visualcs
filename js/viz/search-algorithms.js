/* VisualCS simulation — grid search: frontier, explored set and path for BFS, DFS, UCS, greedy and A* */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('search-algorithms', function (kit) {
    const S = VCS.searchAlg;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const wrap = kit.h('div', { class: 'sa-grid' }); kit.stage.appendChild(wrap);
    const info = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(info);
    const ctrl = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ctrl);
    const cmp = kit.h('div', { class: 'table-wrap' }); kit.below.appendChild(cmp);
    let pid = 'open', G = S.parseGrid(S.presets.open.text), alg = 'astar', heur = 'manhattan', brush = 'wall', R = null;
    const name = n => `(${n % G.W},${Math.floor(n / G.W)})`;
    const informed = () => alg === 'greedy' || alg === 'astar';
    const keyOf = e => (alg === 'ucs' ? e.g : alg === 'greedy' ? e.h : alg === 'astar' ? e.f : e.g);
    const kf = x => (Number.isInteger(x) ? x : VCS.fmt(x, 1));

    function build() {
      R = S.gridSearch(G, alg, informed() ? heur : 'zero');
      const A = S.ALGS[alg], fr = [{ s: 0, k: 0, t: `${A.long}: frontier = {start}`, x: `Frontier is a ${A.frontier}; nodes are removed by ${A.key}. Start ${name(G.start)}, goal ${name(G.goal)}. Moves are up/right/down/left; entering mud costs 5.${informed() ? ` Heuristic: ${S.HEUR[heur].name}${S.HEUR[heur].adm ? ' (admissible)' : ' — overestimates, so not admissible'}.` : ''}` }];
      R.steps.forEach((st, i) => {
        const added = st.gen.filter(g => g[1] === 'added' || g[1] === 'moved to top' || g[1] === 'cheaper path');
        fr.push(st.goal
          ? { s: 2, k: i + 1, t: `Goal ${name(st.cur)} removed from the frontier`, x: `The goal is selected with g = ${kf(st.g)}${alg === 'ucs' || alg === 'astar' ? '. Because nodes leave the frontier in order of ' + (alg === 'ucs' ? 'g' : 'f') + ', no cheaper path can still be waiting' + (alg === 'astar' && !S.HEUR[heur].adm ? ' — unless h overestimates, as it does here' : '') : ''}.` }
          : { s: i === 0 ? 1 : 3, k: i + 1, t: `Expand ${name(st.cur)}  (g = ${kf(st.g)}${informed() ? `, h = ${kf(st.h)}` : ''}${alg === 'astar' ? `, f = ${kf(st.g + st.h)}` : ''})`, x: `Removed by ${A.key}; not the goal, so it joins the explored set. Successors: ${st.gen.map(([m, w]) => `${name(m)} ${w}`).join(', ') || 'none'}. Frontier now holds ${st.frontier.length} node${st.frontier.length === 1 ? '' : 's'}${added.length ? '' : ' (nothing new added)'}.` });
      });
      fr.push(R.found
        ? { s: 5, k: R.steps.length, fin: true, t: `Path found: cost ${kf(R.cost)}, ${R.path.length - 1} moves`, x: `Follow parent pointers back from the goal. ${R.expanded} nodes expanded, frontier peaked at ${R.maxFrontier}. ${optimalNote()}`, end: true }
        : { s: 5, k: R.steps.length, fin: true, t: 'No path — frontier empty', x: 'Every reachable cell was explored without reaching the goal.', end: true });
      drawCompare();
      return fr;
    }
    function optimalNote() {
      const best = S.gridSearch(G, 'ucs', 'zero').cost;
      return Math.abs(R.cost - best) < 1e-9 ? `That is the optimal cost (UCS agrees: ${kf(best)}).` : `The optimal cost is ${kf(best)}, so this path is <b>not optimal</b>.`;
    }
    function render(i, f) {
      const cs = 44, W = G.W * cs, H = G.H * cs, k = f.k, st = k > 0 ? R.steps[k - 1] : null;
      const explored = new Set(R.explored.slice(0, k)), order = new Map(R.explored.slice(0, k).map((n, j) => [n, j + 1]));
      const front = st ? st.frontier : [{ n: G.start, g: 0, h: S.HEUR[informed() ? heur : 'zero'].f(G.start, G.goal, G.W), f: 0 }];
      const fset = new Map(front.map(e => [e.n, e]));
      let path = [];
      if (f.fin) path = R.path; else if (st) { for (let x = st.cur; x != null; x = st.parent.get(x)) path.unshift(x); }
      const cx = n => (n % G.W) * cs + cs / 2, cy = n => Math.floor(n / G.W) * cs + cs / 2;
      let svg = `<svg viewBox="-2 -2 ${W + 4} ${H + 4}" width="${W + 4}" role="img" aria-label="Search grid">`;
      G.cells.forEach((c, n) => {
        const x = (n % G.W) * cs, y = Math.floor(n / G.W) * cs;
        let fill = c === '#' ? '#334155' : c === '~' ? 'rgba(161,98,7,.38)' : 'var(--surface)';
        svg += `<rect class="sa-cell" data-n="${n}" x="${x}" y="${y}" width="${cs}" height="${cs}" fill="${fill}" stroke="var(--border)" />`;
        if (explored.has(n) && c !== '#') svg += `<rect x="${x + 2}" y="${y + 2}" width="${cs - 4}" height="${cs - 4}" rx="4" fill="rgba(37,99,235,.22)" pointer-events="none"/>`;
        if (fset.has(n)) svg += `<rect x="${x + 4}" y="${y + 4}" width="${cs - 8}" height="${cs - 8}" rx="6" fill="none" stroke="#7c3aed" stroke-width="2.5" pointer-events="none"/>`;
        if (st && n === st.cur) svg += `<rect x="${x + 2}" y="${y + 2}" width="${cs - 4}" height="${cs - 4}" rx="4" fill="rgba(250,204,21,.75)" pointer-events="none"/>`;
      });
      if (path.length > 1) svg += `<polyline points="${path.map(n => `${cx(n)},${cy(n)}`).join(' ')}" fill="none" stroke="#dc2626" stroke-width="${f.fin ? 4 : 2.5}" ${f.fin ? '' : 'stroke-dasharray="6 4"'} stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`;
      G.cells.forEach((c, n) => {
        const x = (n % G.W) * cs, y = Math.floor(n / G.W) * cs;
        if (n === G.start || n === G.goal) { svg += `<circle cx="${cx(n)}" cy="${cy(n)}" r="13" fill="${n === G.start ? '#16a34a' : '#dc2626'}" pointer-events="none"/><text x="${cx(n)}" y="${cy(n) + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="#fff" pointer-events="none">${n === G.start ? 'S' : 'G'}</text>`; return; }
        if (fset.has(n)) svg += `<text x="${x + cs / 2}" y="${y + cs / 2 + 5}" text-anchor="middle" font-size="13" font-weight="700" fill="#6d28d9" pointer-events="none">${kf(keyOf(fset.get(n)))}</text>`;
        else if (order.has(n)) svg += `<text x="${x + cs / 2}" y="${y + cs / 2 + 4}" text-anchor="middle" font-size="10" fill="var(--muted)" pointer-events="none">${order.get(n)}</text>`;
      });
      svg += '</svg>';
      wrap.innerHTML = svg;
      head.innerHTML = `<span class="ht-pill">${S.ALGS[alg].long}</span>${informed() ? `<span class="ht-pill">${S.HEUR[heur].name}</span>` : ''}<span class="ht-pill b">expanded ${explored.size}</span><span class="ht-pill">frontier ${front.length}</span>${f.fin ? `<span class="ht-pill ${R.found ? 'g' : 'r'}">${R.found ? `cost ${kf(R.cost)}` : 'no path'}</span>` : ''}`;
      const top = front.slice().sort((a, b) => keyOf(a) - keyOf(b)).slice(0, 8);
      info.textContent = `frontier (${S.ALGS[alg].frontier}${alg === 'bfs' || alg === 'dfs' ? '' : ', best first'}): ${(alg === 'bfs' || alg === 'dfs' ? front.slice(0, 8) : top).map(e => `${name(e.n)}${alg === 'bfs' || alg === 'dfs' ? '' : ' ' + (alg === 'ucs' ? 'g' : alg === 'greedy' ? 'h' : 'f') + '=' + kf(keyOf(e))}`).join('  ')}${front.length > 8 ? '  …' : ''}\nlabels: purple number = ${alg === 'ucs' ? 'g' : alg === 'greedy' ? 'h' : alg === 'astar' ? 'f = g + h' : 'g (path cost)'} of a frontier cell; grey number = expansion order`;
      wrap.querySelectorAll('.sa-cell').forEach(r => r.addEventListener('click', () => paint(+r.dataset.n)));
    }
    function paint(n) {
      if (brush === 'start') { if (G.cells[n] !== '#' && n !== G.goal) G.start = n; }
      else if (brush === 'goal') { if (G.cells[n] !== '#' && n !== G.start) G.goal = n; }
      else if (n !== G.start && n !== G.goal) G.cells[n] = brush === 'wall' ? (G.cells[n] === '#' ? '.' : '#') : brush === 'mud' ? (G.cells[n] === '~' ? '.' : '~') : '.';
      Object.values(pb).forEach(b => b.classList.remove('on'));
      kit.setFrames(build(), false); kit.goTo(kit.stepper.frames.length - 1);
    }
    function drawCompare() {
      const rows = Object.keys(S.ALGS).map(a => { const r = S.gridSearch(G, a, a === 'greedy' || a === 'astar' ? heur : 'zero'); return [a, r]; });
      const best = rows.find(r => r[0] === 'ucs')[1].cost;
      cmp.innerHTML = `<table class="data"><thead><tr><th>Algorithm</th><th>Path cost</th><th>Moves</th><th>Expanded</th><th>Peak frontier</th><th>Optimal?</th></tr></thead><tbody>${rows.map(([a, r]) => `<tr${a === alg ? ' class="sa-on"' : ''}><td>${S.ALGS[a].long}${a === 'greedy' || a === 'astar' ? ` (${S.HEUR[heur].name})` : ''}</td><td>${r.found ? kf(r.cost) : '—'}</td><td>${r.found ? r.path.length - 1 : '—'}</td><td>${r.expanded}</td><td>${r.maxFrontier}</td><td>${!r.found ? '—' : Math.abs(r.cost - best) < 1e-9 ? '✔' : '✘'}</td></tr>`).join('')}</tbody></table>`;
    }
    function drawCtrl() {
      ctrl.innerHTML = '';
      const row1 = kit.h('div', { class: 'lp-row' }); ctrl.appendChild(row1);
      row1.appendChild(kit.h('span', { class: 'sim-cap' }, 'Map'));
      Object.entries(S.presets).forEach(([k, p]) => { const b = kit.h('button', { class: 'btn btn-sm' + (k === pid ? ' on' : ''), type: 'button' }, p.name); b.addEventListener('click', () => { pid = k; G = S.parseGrid(p.text); drawCtrl(); kit.setFrames(build(), false); }); row1.appendChild(b); pb[k] = b; });
      const row2 = kit.h('div', { class: 'lp-row' }); ctrl.appendChild(row2);
      row2.appendChild(kit.h('span', { class: 'sim-cap' }, 'Click brush'));
      [['wall', 'Wall'], ['mud', 'Mud (cost 5)'], ['erase', 'Erase'], ['start', 'Move S'], ['goal', 'Move G']].forEach(([k, l]) => { const b = kit.h('button', { class: 'btn btn-sm' + (k === brush ? ' on' : ''), type: 'button' }, l); b.addEventListener('click', () => { brush = k; drawCtrl(); }); row2.appendChild(b); });
    }
    const pb = {};
    kit.caption('Algorithm');
    const ab = {};
    Object.entries(S.ALGS).forEach(([k, a]) => { ab[k] = kit.button(a.name, () => { alg = k; Object.entries(ab).forEach(([j, b]) => b.classList.toggle('on', j === k)); kit.setFrames(build(), false); }); });
    ab.astar.classList.add('on');
    kit.caption('Heuristic');
    const hb = {};
    Object.entries(S.HEUR).forEach(([k, h]) => { hb[k] = kit.button(h.name, () => { heur = k; Object.entries(hb).forEach(([j, b]) => b.classList.toggle('on', j === k)); kit.setFrames(build(), false); }); });
    hb.manhattan.classList.add('on');
    drawCtrl();
    return { frames: build(), render };
  });
})();
