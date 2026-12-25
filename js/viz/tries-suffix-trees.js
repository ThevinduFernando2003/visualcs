/* VisualCS simulation — tries and suffix trees: a trie grown word by word, the same trie compressed into labelled edges, the suffix tree of abbab$ grown one suffix at a time, a pattern walked from the root with its occurrence leaves lit (slider: pattern), and the longest repeated substring as the deepest internal node, from VCS.ads */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('tries-suffix-trees', function (kit) {
    const D = VCS.ads, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Tries and suffix trees');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const PATS = ['ab', 'b', 'bab', 'a', 'abb', 'ba', 'bb', 'aa'];
    let pi = 0;
    const S = D.STR;
    const partial = n => { const root = { e: '', c: {}, end: false }; for (let i = 0; i < n; i++) { let x = root; for (const ch of S.slice(i)) { x.c[ch] = x.c[ch] || { e: ch, c: {}, end: false }; x = x.c[ch]; } x.leaf = i; } return D.compress(root); };
    const all = n => [n].concat(...n.kids.map(all));
    function walk(t, p) { const path = [t]; let n = t, i = 0; while (i < p.length) { const c = n.kids.find(k => k.e[0] === p[i]); if (!c) return { path, ok: false }; let j = 0; while (j < c.e.length && i < p.length) { if (c.e[j] !== p[i]) return { path, ok: false }; i++; j++; } path.push(c); n = c; } return { path, ok: true, end: n }; }
    function build() {
      const f = [];
      D.WORDS.forEach((w, j) => f.push({ s: 0, kind: 'trie', T: D.trie(D.WORDS.slice(0, j + 1)), t: `insert “${w}”: follow existing letters, add new nodes for the rest; green = a word ends here`, x: 'Search and insert cost O(length of the word).' }));
      const ct = D.compress(D.trie(D.WORDS));
      f.push({ s: 1, kind: 'ct', T: ct, t: `compressed trie: single-child chains become labelled edges — ${all(ct).length} nodes instead of ${(function c(n) { return 1 + Object.values(n.c).reduce((s, x) => s + c(x), 0); })(D.trie(D.WORDS))}`, x: 'Every internal node now branches (or ends a word).' });
      for (let n = 1; n <= S.length; n++) f.push({ s: 2, kind: 'st', T: partial(n), hl: n - 1, t: `add suffix ${n - 1}: “${S.slice(n - 1)}”`, x: 'Insert the suffix as a word, then compress; $ makes it end at its own leaf.' });
      const T = D.suffixTree(S), lv = D.stLeaves(T).length;
      f.push({ s: 3, kind: 'st', T, t: `${lv} leaves (one per suffix), ${D.stCount(T) - lv} internal nodes incl. root, root edges ${T.kids.map(k => `“${k.e}”`).join(', ')}`, x: 'At most n − 1 internal nodes: linear size.' });
      const p = PATS[pi], w = walk(T, p), occ = w.ok ? D.stLeaves(w.end).sort((a, b) => a - b) : [];
      f.push({ s: 4, kind: 'st', T, path: w.path, under: w.ok ? new Set(all(w.end)) : new Set(), ok: w.ok, t: w.ok ? `search “${p}”: walk ${w.path.length - 1} edge(s); leaves below = occurrences at ${occ.join(', ')} (check: ${D.occurrences(S, p).join(', ')})` : `search “${p}”: the walk fails — no occurrence`, x: 'O(|P|) to walk, plus one step per occurrence.' });
      let best = null, bd = 0; (function dfs(n, d, s) { if (n.kids.length && n !== T && d > bd) { bd = d; best = { n, s }; } n.kids.forEach(c => dfs(c, d + c.e.length, s + c.e)); })(T, 0, '');
      const sa = Array.from({ length: S.length }, (_, i) => i).sort((a, b) => S.slice(a) < S.slice(b) ? -1 : 1);
      f.push({ s: 5, kind: 'st', T, deep: best && best.n, t: `deepest internal node spells “${best ? best.s : ''}” = longest repeated substring; suffix array ${sa.join(', ')}`, x: 'Repeats need two leaves below: an internal node.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), box = { x: 50, y: 40, w: 900, h: 320 };
      if (fr.kind === 'trie') plot.tree(ctx, fr.T, box, { r: 18, kids: n => Object.keys(n.c).sort().map(k => n.c[k]), text: n => n.e || '·', color: n => n.end ? GREEN : n.e ? BLUE : SLATE });
      else if (fr.kind === 'ct') plot.tree(ctx, fr.T, box, { r: 22, kids: n => n.kids, text: n => n.e || '·', color: n => n.end ? GREEN : n.e ? BLUE : SLATE });
      else {
        const onPath = n => fr.path && fr.path.includes(n);
        plot.tree(ctx, fr.T, box, { r: 22, kids: n => n.kids, text: n => n.e || '·', sub: n => n.kids.length ? '' : 'leaf ' + n.leaf,
          color: n => n === fr.deep ? PURPLE : onPath(n) ? RED : fr.under && fr.under.has(n) ? GREEN : !n.kids.length ? (n.leaf === fr.hl ? AMBER : BLUE) : SLATE,
          hl: n => n === fr.deep || onPath(n) || (!n.kids.length && n.leaf === fr.hl) });
        plot.label(ctx, `S = ${S}`, 50, 410, { size: 15, mono: true, weight: 800, color: th.text });
      }
      head.innerHTML = `<span class="ht-pill">${['TRIE', 'COMPRESSED', 'BUILD', 'COUNTS', 'SEARCH', 'REPEATS'][fr.s]}</span>${fr.s === 4 ? `<span class="ht-pill b">“${PATS[pi]}”</span><span class="ht-pill g">${fr.ok ? 'found' : 'absent'}</span>` : ''}`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'pattern', 0, PATS.length - 1, 1, pi, v => { pi = Math.round(v); kit.setFrames(build(), true); }, v => PATS[Math.round(v)]);
    return { frames: build(), render };
  });
})();
