/* VisualCS simulation — comparison sorting: insertion, merge, quick and heap sort animated as bars with live comparison and move counts, a race of comparison counts against n on random, sorted or reversed input with the log₂ n! bound, the decision tree for three items and a stability test on records with equal keys (sliders: array size, input order), from VCS.sh */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('comparison-sorting', function (kit) {
    const S = VCS.sh, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Comparison sorting');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', TEAL = '#0d9488';
    const ORD = ['random', 'sorted', 'reversed'];
    let n = 8, ord = 0;
    function input() {
      let a = n === 8 ? S.DATA.slice() : S.randArr(n, 40 + n, 60);
      if (ord === 1) a.sort((x, y) => x - y); else if (ord === 2) a.sort((x, y) => y - x);
      return a;
    }
    function build() {
      const f = [], a = input(), names = ['insertion', 'merge', 'quick', 'heap'], titles = ['Insertion sort', 'Merge sort', 'Quicksort (last-element pivot)', 'Heapsort'];
      names.forEach((nm, s) => {
        const r = nm === 'quick' ? S.quick(a, 'last') : S.SORTS[nm](a);
        r.steps.forEach((st, k) => f.push({ s, kind: 'bars', alg: titles[s], st, max: Math.max(...a), last: k === r.steps.length - 1, t: `${titles[s]}: ${st.msg}`, x: ['Each key slides left past larger items; the prefix to its left is always sorted.', 'Sorted runs double in length each level: log₂ n levels of about n comparisons.', 'After a partition the pivot is in its final place; everything left is smaller.', 'The root of a max-heap is the largest remaining item; swap it to the end.'][s] }));
      });
      const ns = [8, 16, 32, 64, 128, 256, 512], kind = ORD[ord];
      const series = [['insertion', BLUE], ['merge', GREEN], ['quick', AMBER], ['heap', PURPLE]].map(([alg, c]) => [alg, c, ns.map(m => S.avgCmp(alg, m, kind === 'random' ? 4 : 1, 3, kind))]);
      const lb = ns.map(m => S.lowerBound(m));
      f.push({ s: 4, kind: 'race', ns, series, lb, t: `${kind} input, n = 512: ` + series.map(([alg, , v]) => `${alg} ${Math.round(v[6])}`).join(' · ') + ` · ⌈log₂ 512!⌉ = ${lb[6]}`, x: kind === 'random' ? 'On a log–log plot n² rises twice as steeply as n log n.' : kind === 'sorted' ? 'Sorted input: insertion sort is linear, the last-element pivot makes quicksort quadratic.' : 'Reversed input is the worst case for insertion sort and for the last-element pivot.' });
      f.push({ s: 5, kind: 'tree', t: `3 items have 3! = 6 orderings, so the decision tree needs ⌈log₂ 6⌉ = 3 levels; for n = ${n}: ⌈log₂ ${n}!⌉ = ${S.lowerBound(n)} comparisons in the worst case`, x: 'Each comparison has two outcomes, so k comparisons can tell apart at most 2ᵏ orderings.' });
      const st = names.map(nm => S.stableCheck(nm));
      f.push({ s: 5, kind: 'stable', st, t: 'records (key, label) with equal keys: stable = ' + names.filter((_, i) => st[i].stable).join(', ') + '; unstable = ' + names.filter((_, i) => !st[i].stable).join(', '), x: 'Stable sorts keep b before e (both key 1) because b came first.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), col = S.colour;
      if (fr.kind === 'bars') {
        const st = fr.st, m = st.a.length, bw = Math.min(90, 860 / m), x0 = 500 - bw * m / 2, base = 380, done = new Set(st.done);
        st.a.forEach((v, k) => {
          const h = v / fr.max * 300, c = st.hl[k] ? col[st.hl[k]] : done.has(k) || fr.last ? GREEN : th.muted;
          ctx.fillStyle = VCS.rgba(c, st.hl[k] ? 0.85 : done.has(k) || fr.last ? 0.55 : 0.35); ctx.fillRect(x0 + k * bw + 3, base - h, bw - 6, h);
          plot.label(ctx, String(v), x0 + k * bw + bw / 2, base - h - 8, { size: m > 12 ? 11 : 14, weight: 800, align: 'center', color: st.hl[k] ? c : th.text });
          plot.label(ctx, String(k), x0 + k * bw + bw / 2, base + 18, { size: 11, align: 'center', color: th.muted });
        });
        plot.line(ctx, [[x0, base], [x0 + bw * m, base]], th.axis, 1.5);
        const used = [...new Set(Object.values(st.hl))];
        used.forEach((u, k) => { plot.circle(ctx, 40, 40 + k * 24, 6, col[u], { fill: col[u] }); plot.label(ctx, u, 54, 44 + k * 24, { size: 12, weight: 700, color: col[u] }); });
        head.innerHTML = `<span class="ht-pill">${fr.alg.toUpperCase()}</span><span class="ht-pill b">comparisons ${st.cmp}</span><span class="ht-pill">${fr.alg.startsWith('Merge') ? 'copies' : fr.alg.startsWith('Insertion') ? 'moves' : 'swaps'} ${st.mv}</span>${fr.last ? '<span class="ht-pill g">sorted</span>' : ''}`;
      } else if (fr.kind === 'race') {
        const bx = { x: 90, y: 30, w: 560, h: 340 }, lx = v => Math.log10(v), X = m => bx.x + (lx(m) - lx(8)) / (lx(512) - lx(8)) * bx.w, Y = v => bx.y + bx.h - (lx(Math.max(v, 1)) - 0) / 5.3 * bx.h;
        [1, 10, 100, 1e3, 1e4, 1e5].forEach(v => { plot.line(ctx, [[bx.x, Y(v)], [bx.x + bx.w, Y(v)]], th.grid, 1); plot.label(ctx, v >= 1000 ? `${v / 1000}k` : String(v), bx.x - 8, Y(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        fr.ns.forEach(m => plot.label(ctx, String(m), X(m), bx.y + bx.h + 18, { size: 11, align: 'center', color: th.muted }));
        plot.line(ctx, fr.ns.map((m, k) => [X(m), Y(fr.lb[k])]), RED, 2, [6, 4]);
        fr.series.forEach(([alg, c, v]) => { plot.line(ctx, fr.ns.map((m, k) => [X(m), Y(v[k])]), c, 3); fr.ns.forEach((m, k) => plot.circle(ctx, X(m), Y(v[k]), 3.5, c, { fill: c })); });
        [...fr.series.map(([alg, c, v]) => [`${alg}: ${Math.round(v[6]).toLocaleString('en')}`, c]), [`⌈log₂ n!⌉: ${fr.lb[6].toLocaleString('en')}`, RED]].forEach(([s, c], k) => plot.label(ctx, s, 700, 70 + k * 32, { size: 15, weight: 800, color: c }));
        plot.label(ctx, 'comparisons vs n (log–log), n = 512 shown', 700, 250, { size: 12, color: th.muted });
        plot.label(ctx, 'array size n', bx.x + bx.w / 2, bx.y + bx.h + 38, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">RACE</span><span class="ht-pill b">${ORD[ord]} input</span>`;
      } else if (fr.kind === 'tree') {
        const N = (l, kids, c) => ({ label: l, kids: kids || [], c });
        const root = N('a ≤ b?', [N('b ≤ c?', [N('a b c', null, 1), N('a ≤ c?', [N('a c b', null, 1), N('c a b', null, 1)])]), N('a ≤ c?', [N('b a c', null, 1), N('b ≤ c?', [N('b c a', null, 1), N('c b a', null, 1)])])]);
        plot.tree(ctx, root, { x: 30, y: 30, w: 600, h: 340 }, { kids: d => d.kids, text: d => d.label, color: d => d.c ? GREEN : BLUE, r: 30, size: 12 });
        [[`n = 3: 3! = 6 leaves`, th.text], ['height ≥ ⌈log₂ 6⌉ = 3', RED], [`n = ${n}: ${n}! leaves`, th.text], [`height ≥ ⌈log₂ ${n}!⌉ = ${S.lowerBound(n)}`, RED], ['log₂ n! ≈ n log₂ n − 1.44 n', PURPLE]].forEach(([s, c], k) => plot.label(ctx, s, 680, 90 + k * 40, { size: 16, weight: 800, color: c }));
        head.innerHTML = '<span class="ht-pill">LOWER BOUND</span><span class="ht-pill r">Ω(n log n)</span>';
      } else {
        const rows = [['input', ...fr.st[0].inp.map(r => r.join(''))]];
        ['insertion', 'merge', 'quick', 'heap'].forEach((nm, k) => rows.push([nm + (fr.st[k].stable ? ' ✓' : ' ✗'), ...fr.st[k].out.map(r => r.join(''))]));
        plot.table(ctx, 60, 50, rows, { colW: [170, 90, 90, 90, 90, 90, 90, 90], rowH: 46, head: true, size: 16, color: (r, c) => r === 0 ? th.text : c === 0 ? (fr.st[r - 1].stable ? GREEN : RED) : th.text, bold: (r, c) => c === 0 });
        plot.label(ctx, 'records written key + label; equal keys should keep label order b < e, d < f, a < c < g', 60, 340, { size: 13, color: th.muted });
        head.innerHTML = '<span class="ht-pill">STABILITY</span><span class="ht-pill g">insertion, merge</span><span class="ht-pill r">quick, heap</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'array size n', 6, 14, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'input order', 0, 2, 1, ord, v => { ord = Math.round(v); kit.setFrames(build(), true); }, v => ORD[Math.round(v)]);
    return { frames: build(), render };
  });
})();
