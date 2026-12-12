/* VisualCS simulation — full m-ary tree counting, BST insertion/search, expression trees with traversals and stack evaluation */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('binary-trees', function (kit) {
    const B = VCS.btree;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const split = kit.h('div', { class: 'pl-split' }); kit.stage.appendChild(split);
    const left = kit.h('div', { class: 'gt-g' }), right = kit.h('div', { class: 'gt-side' });
    split.appendChild(left); split.appendChild(right);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const sl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(sl);
    const HL = '#7c3aed', OK = '#16a34a', BAD = '#dc2626', AMB = '#f59e0b';
    let mode = 'bst', m = 2, inner = 5, keysText = B.presets.fruit.text, searchKey = 'grape', exprId = 'sum', exprText = B.exprs.sum.text, trav = 'post', err = '';
    let T, S, root, seq, ev, grown;

    function build() {
      err = '';
      if (mode === 'mary') {
        grown = B.growMary(m, inner);
        return [{ s: 0, k: 0, t: 'A single root (n = 1, i = 0, l = 1)', x: `Each step turns one leaf into an internal vertex with ${m} children: n grows by ${m}, l grows by ${m - 1}.` },
          ...grown.steps.map((st, j) => ({ s: 0, k: j + 1, t: `Expand vertex → i = ${st.i}`, x: `n = ${m}·${st.i} + 1 = ${st.n} and l = (${m} − 1)·${st.i} + 1 = ${st.l}. Height ${st.h}: ${st.l} ≤ ${m}^${st.h} = ${Math.pow(m, st.h)} ✔ (minimum possible height ⌈log${m === 2 ? '₂' : m === 3 ? '₃' : '₄'} ${st.l}⌉ = ${B.minHeight(m, st.l)}).`, end: j === grown.steps.length - 1 }))];
      }
      if (mode === 'bst') {
        let P; try { P = B.parseKeys(keysText); } catch (e) { err = e.message; P = B.parseKeys(B.presets.fruit.text); }
        T = B.bstBuild(P.keys);
        const sk = P.numeric && isFinite(+searchKey) ? +searchKey : String(searchKey).toLowerCase();
        S = B.bstSearch(T.root, sk);
        const ins = T.steps.map((st, j) => ({ s: 1, ph: 'ins', k: j + 1, t: st.dup ? `${st.key} is already in the tree — skipped` : j === 0 ? `Insert ${st.key} as the root` : `Insert ${st.key}`, x: st.dup ? 'A BST holds each key once.' : j === 0 ? 'The first key becomes the root; every later key is compared with it.' : `${st.path.map(p => `${st.key} ${p.c < 0 ? '<' : '>'} ${p.key} → ${p.c < 0 ? 'left' : 'right'}`).join('; ')}. The ${st.side ? 'right' : 'left'} link of ${st.path[st.path.length - 1].key} is empty, so ${st.key} goes there at level ${st.path.length}.` }));
        const srch = S.path.map((p, j) => ({ s: 2, ph: 'srch', k: T.steps.length, q: j + 1, t: `Search ${sk}: compare with ${p.key}`, x: p.c === 0 ? `Found after ${j + 1} comparison${j ? 's' : ''} (height is ${T.height}, so at most ${T.height + 1}).` : `${sk} ${p.c < 0 ? '<' : '>'} ${p.key}, so go ${p.c < 0 ? 'left' : 'right'}${j === S.path.length - 1 ? ' — the link is empty: not in the tree.' : '.'}` }));
        return [{ s: 1, ph: 'ins', k: 0, t: `${P.keys.length} keys to insert (${P.numeric ? 'numeric' : 'alphabetical'} order)`, x: 'Rule: smaller keys go left, larger keys go right, at every vertex.' }, ...ins, ...srch,
          { s: 4, ph: 'in', k: T.steps.length, t: `Inorder traversal → sorted`, x: `Left subtree, root, right subtree at every vertex lists the keys in increasing order. Height ${T.height} with ${T.nodes.length} keys (best possible ${Math.ceil(Math.log2(T.nodes.length + 1)) - 1}).`, end: true }];
      }
      try { root = B.parseExpr(exprText); } catch (e) { err = e.message; root = B.parseExpr(B.exprs.sum.text); }
      seq = B.order(root, trav);
      const vals = (B.exprs[exprId] && B.exprs[exprId].text === exprText && B.exprs[exprId].vals) || {};
      const name = { pre: 'Preorder (root, left, right)', in: 'Inorder (left, root, right)', post: 'Postorder (left, right, root)' }[trav];
      const fr = [{ s: 3, ph: 'tree', k: 0, t: 'Expression tree', x: `Operators are internal vertices, operands are leaves. The last operator to be applied (${root.label}) is the root. Fully bracketed: ${B.infix(root)}.` },
        ...seq.map((v, j) => ({ s: 4, ph: 'walk', k: j + 1, t: `${name}: visit ${v.label}`, x: `Output so far: ${seq.slice(0, j + 1).map(u => u.label).join(' ')}` }))];
      ev = trav === 'in' ? null : B.evalStack(seq, trav, vals);
      if (ev && ev.ok) ev.steps.forEach((st, j) => fr.push({ s: 5, ph: 'eval', k: seq.length, q: j + 1, t: st.v.leaf ? `Push ${st.v.label}${isFinite(+st.v.tok) ? '' : ` = ${st.push}`}` : `${st.v.label}: pop ${VCS.fmt(st.a)} and ${VCS.fmt(st.b)} → ${VCS.fmt(st.r)}`, x: `${trav === 'post' ? 'Postfix is read left → right' : 'Prefix is read right → left'}. ${st.v.leaf ? 'Operands go on the stack.' : `Compute ${VCS.fmt(st.a)} ${st.v.label} ${VCS.fmt(st.b)} and push the result.`}`, end: j === ev.steps.length - 1 }));
      else fr.push({ s: 4, ph: 'walk', k: seq.length, t: trav === 'in' ? 'Inorder needs brackets' : `No value for ${ev.missing}`, x: trav === 'in' ? `Without brackets the inorder string ${seq.map(u => u.label).join(' ')} is ambiguous — that is why prefix/postfix are used for evaluation. Bracketed: ${B.infix(root)}.` : 'Variables need values to evaluate.', end: true });
      return fr;
    }

    function render(i, f) {
      if (mode === 'mary') {
        const st = f.k ? grown.steps[f.k - 1] : { n: 1, i: 0, l: 1, h: 0 }, exp = new Set(grown.steps.slice(0, f.k).map(x => x.expand)), last = f.k ? grown.steps[f.k - 1].expand : -1;
        const cut = v => ({ ...v, kids: exp.has(v.id) ? v.kids.map(cut) : [] });
        left.innerHTML = B.svg(cut(grown.root), { binary: false, r: 14, gx: 34, gy: 62, label: `Full ${m}-ary tree`, node: v => ({ label: '', fill: exp.has(v.id) ? (v.id === last ? VCS.rgba(HL, 0.35) : 'rgba(37,99,235,.2)') : 'rgba(22,163,74,.25)', stroke: exp.has(v.id) ? (v.id === last ? HL : '#2563eb') : OK }) });
        right.innerHTML = `<table class="data"><thead><tr><th></th><th>formula</th><th>value</th></tr></thead><tbody><tr><td>n</td><td>mi + 1</td><td class="hl">${st.n}</td></tr><tr><td>i</td><td>(n − 1)/m</td><td>${st.i}</td></tr><tr><td>l</td><td>(m − 1)i + 1</td><td class="ok">${st.l}</td></tr><tr><td>h</td><td>≥ ⌈log<sub>m</sub> l⌉</td><td>${st.h}</td></tr><tr><td>mʰ</td><td>≥ l</td><td>${Math.pow(m, st.h)}</td></tr></tbody></table><p class="pl-note">Blue = internal, green = leaf, purple = just expanded.</p>`;
        calc.textContent = `m = ${m}   n = ${st.n}   i = ${st.i}   l = ${st.l}   check: n = i + l → ${st.i} + ${st.l} = ${st.i + st.l}`;
        head.innerHTML = `<span class="ht-pill">Full ${m}-ary tree</span><span class="ht-pill b">i = ${st.i}</span><span class="ht-pill g">l = ${st.l}</span>`;
        return;
      }
      if (mode === 'bst') {
        const shown = new Set(T.steps.slice(0, f.k).filter(s => !s.dup).map(s => s.node));
        const cut = v => (v && shown.has(v.id) ? { ...v, kids: v.kids.map(cut) } : null);
        const st = f.ph === 'ins' && f.k ? T.steps[f.k - 1] : null;
        const path = new Set((st ? st.path : f.ph === 'srch' ? S.path.slice(0, f.q) : []).map(p => p.id));
        const cur = f.ph === 'srch' ? S.path[f.q - 1] : null;
        const ino = B.order(T.root, 'in'), rank = Object.fromEntries(ino.map((v, j) => [v.id, j + 1]));
        left.innerHTML = B.svg(cut(T.root), { label: 'Binary search tree', r: T.nodes.some(v => String(v.key).length > 4) ? 27 : 23, gx: T.nodes.some(v => String(v.key).length > 4) ? 62 : 56, node: v => cur && cur.id === v.id ? { fill: VCS.rgba(cur.c === 0 ? OK : AMB, 0.35), stroke: cur.c === 0 ? OK : AMB, ring: cur.c === 0 ? OK : AMB } : st && st.node === v.id ? { fill: VCS.rgba(HL, 0.3), stroke: HL, ring: HL } : path.has(v.id) ? { fill: 'rgba(245,158,11,.2)', stroke: AMB } : f.ph === 'in' ? { sub: rank[v.id] } : {}, edge: (p, c) => (path.has(p.id) && (path.has(c.id) || (st && st.node === c.id)) ? { color: AMB, width: 4 } : {}) });
        const rows = T.steps.map((s, j) => `<tr><td>${j + 1}</td><td class="${j === f.k - 1 && f.ph === 'ins' ? 'hl' : ''}">${s.key}</td><td>${j < f.k ? (s.dup ? 'dup' : s.path.length ? s.path.map(p => (p.c < 0 ? 'L' : 'R')).join('') : 'root') : ''}</td></tr>`).join('');
        right.innerHTML = `<table class="data"><thead><tr><th>#</th><th>key</th><th>path</th></tr></thead><tbody>${rows}</tbody></table>`;
        calc.textContent = f.ph === 'in' ? `inorder: ${ino.map(v => v.key).join(' ')}` : f.ph === 'srch' ? `search ${searchKey}: ${S.path.slice(0, f.q).map(p => p.key).join(' → ')}${f.q === S.path.length ? (S.found ? '  ✔ found' : '  ✘ not found') : ''}` : st ? `${st.key}: ${st.path.map(p => p.key).join(' → ') || '(root)'}` : 'keys: ' + keysText;
        const h = f.k ? Math.max(...T.nodes.filter(v => shown.has(v.id)).map(v => v.depth)) : 0;
        head.innerHTML = `<span class="ht-pill">BST</span><span class="ht-pill b">${shown.size} keys</span><span class="ht-pill">height ${h}</span>${f.ph === 'srch' && f.q === S.path.length ? `<span class="ht-pill ${S.found ? 'g' : 'r'}">${S.found ? 'found' : 'not found'} in ${S.path.length}</span>` : ''}`;
        return;
      }
      const visited = new Set(f.ph === 'tree' ? [] : seq.slice(0, f.k).map(v => v.id)), curV = f.ph === 'walk' && f.k ? seq[f.k - 1] : f.ph === 'eval' ? ev.steps[f.q - 1].v : null;
      const done = new Set(f.ph === 'eval' ? ev.steps.slice(0, f.q).map(s => s.v.id) : []);
      const valOf = Object.fromEntries(f.ph === 'eval' ? ev.steps.slice(0, f.q).map(s => [s.v.id, s.v.leaf ? s.push : s.r]) : []);
      const pos = Object.fromEntries(seq.map((v, j) => [v.id, j + 1]));
      left.innerHTML = B.svg(root, { label: 'Expression tree', r: 21, node: v => ({ fill: curV && curV.id === v.id ? VCS.rgba(HL, 0.35) : done.has(v.id) ? 'rgba(22,163,74,.25)' : visited.has(v.id) && f.ph === 'walk' ? 'rgba(245,158,11,.22)' : v.leaf ? 'var(--surface)' : 'rgba(37,99,235,.12)', stroke: curV && curV.id === v.id ? HL : v.leaf ? OK : '#2563eb', ring: curV && curV.id === v.id ? HL : null, sub: f.ph === 'eval' && !v.leaf && valOf[v.id] != null ? '= ' + VCS.fmt(valOf[v.id]) : f.ph === 'walk' && visited.has(v.id) ? pos[v.id] : null, subColor: f.ph === 'eval' ? OK : HL }) });
      const str = seq.map((v, j) => `<span style="${(f.ph === 'walk' && j < f.k) || f.ph === 'eval' ? 'font-weight:800;' : 'opacity:.35;'}${curV && curV.id === v.id ? `color:${HL};text-decoration:underline` : ''}">${VCS.esc(v.label)}</span>`).join(' ');
      const stk = f.ph === 'eval' ? ev.steps[f.q - 1].stack : [];
      right.innerHTML = `<p class="sim-cap">${{ pre: 'Prefix', in: 'Inorder', post: 'Postfix' }[trav]}</p><div class="calc" style="font-size:1.05rem">${str}</div>${f.ph === 'eval' ? `<p class="sim-cap">Stack (top on the right)</p><table class="data"><tbody><tr>${stk.map((x, j) => `<td class="${j === stk.length - 1 ? 'hl' : ''}">${VCS.fmt(x)}</td>`).join('') || '<td>empty</td>'}</tr></tbody></table>` : ''}`;
      calc.textContent = `fully bracketed: ${B.infix(root)}${err ? '   ⚠ ' + err : ''}`;
      head.innerHTML = `<span class="ht-pill">Expression tree</span><span class="ht-pill b">${seq.length} vertices</span>${ev && ev.ok && f.end ? `<span class="ht-pill g">value ${VCS.fmt(ev.value)}</span>` : ''}`;
    }

    function drawEd() {
      ed.innerHTML = ''; sl.innerHTML = '';
      const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
      const pill = (label, on, fn) => { const b = kit.h('button', { class: 'btn btn-sm' + (on ? ' on' : ''), type: 'button' }, label); b.addEventListener('click', fn); row.appendChild(b); return b; };
      const refresh = () => { drawEd(); kit.setFrames(build(), false); };
      if (mode === 'mary') {
        kit.slider(sl, 'm (children per internal vertex)', 2, 4, 1, m, v => { m = v; kit.setFrames(build(), false); });
        kit.slider(sl, 'internal vertices i', 1, 8, 1, inner, v => { inner = v; kit.setFrames(build(), false); });
        return;
      }
      if (mode === 'bst') {
        row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Keys'));
        Object.values(B.presets).forEach(p => pill(p.name, p.text === keysText, () => { keysText = p.text; searchKey = p === B.presets.fruit ? 'grape' : p === B.presets.nums ? '65' : '55'; refresh(); }));
        const ta = kit.h('textarea', { class: 'gt-ta', spellcheck: 'false', 'aria-label': 'Keys to insert', style: 'min-height:56px' }); ta.value = keysText; ed.appendChild(ta);
        const r2 = kit.h('div', { class: 'lp-row' }); ed.appendChild(r2);
        r2.appendChild(kit.h('span', { class: 'sim-cap' }, 'Search for'));
        const inp = kit.h('input', { class: 'gt-ta', style: 'min-height:0;width:9rem', 'aria-label': 'Key to search' }); inp.value = searchKey; r2.appendChild(inp);
        const go = kit.h('button', { class: 'btn btn-sm btn-primary', type: 'button' }, 'Apply'); r2.appendChild(go);
        const msg = kit.h('span', { class: 'asm-err', role: 'status' }); r2.appendChild(msg);
        go.addEventListener('click', () => { keysText = ta.value; searchKey = inp.value.trim() || searchKey; const fr = build(); msg.textContent = err ? '⚠ ' + err : '✔ updated'; kit.setFrames(fr, false); });
        return;
      }
      row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Expression'));
      Object.entries(B.exprs).forEach(([id, p]) => pill(p.name, p.text === exprText, () => { exprId = id; exprText = p.text; refresh(); }));
      const r3 = kit.h('div', { class: 'lp-row' }); ed.appendChild(r3);
      r3.appendChild(kit.h('span', { class: 'sim-cap' }, 'Traversal'));
      [['pre', 'Preorder → prefix'], ['in', 'Inorder'], ['post', 'Postorder → postfix']].forEach(([t, l]) => { const b = kit.h('button', { class: 'btn btn-sm' + (t === trav ? ' on' : ''), type: 'button' }, l); b.addEventListener('click', () => { trav = t; refresh(); }); r3.appendChild(b); });
      const r2 = kit.h('div', { class: 'lp-row' }); ed.appendChild(r2);
      const inp = kit.h('input', { class: 'gt-ta', style: 'min-height:0;width:20rem', 'aria-label': 'Infix expression' }); inp.value = exprText; r2.appendChild(inp);
      const go = kit.h('button', { class: 'btn btn-sm btn-primary', type: 'button' }, 'Apply'); r2.appendChild(go);
      const msg = kit.h('span', { class: 'asm-err', role: 'status' }); r2.appendChild(msg);
      go.addEventListener('click', () => { exprText = inp.value; exprId = null; const fr = build(); msg.textContent = err ? '⚠ ' + err : '✔ updated'; kit.setFrames(fr, false); });
    }

    kit.caption('Mode');
    const mb = {};
    const setMode = md => { mode = md; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === md)); drawEd(); kit.setFrames(build(), false); };
    mb.mary = kit.button('m-ary counting', () => setMode('mary'));
    mb.bst = kit.button('BST', () => setMode('bst'));
    mb.expr = kit.button('Expression tree', () => setMode('expr'));
    mb.bst.classList.add('on');
    drawEd();
    return { frames: build(), render };
  });
})();
