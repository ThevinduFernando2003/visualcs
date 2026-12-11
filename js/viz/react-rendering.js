/* VisualCS simulation — re-render, element trees, keyed vs index reconciliation, commit */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('react-rendering', function (kit) {
    let useKeys = true;
    const old = [{ id: 'm', text: 'Milk', note: 'semi-skimmed' }, { id: 'e', text: 'Eggs', note: '' }, { id: 'b', text: 'Bread', note: '' }];
    const nw = [{ id: 't', text: 'Tea', note: '' }].concat(old.map(o => Object.assign({}, o)));
    const box = kit.h('div', { style: 'padding:.5rem .7rem' }); kit.stage.appendChild(box);
    function build() {
      const ops = VCS.reconcile(old, nw, useKeys), writes = ops.filter(o => o.op !== 'keep' && o.op !== 'move').length;
      return [
        { s: 0, t: 'Initial render', x: '<code>&lt;ShoppingList items={items}/&gt;</code> renders three &lt;li&gt; elements; React creates three real DOM nodes. The user types “semi-skimmed” into Milk’s note input — that text lives in the DOM node.', v: 'init' },
        { s: 1, t: 'Click “Add Tea” → setState', x: '<code>setItems([tea, ...items])</code>. React does not touch the DOM yet; it schedules a re-render of ShoppingList.', v: 'set' },
        { s: 2, t: 'Render phase: a new element tree', x: 'React calls ShoppingList again; it returns 4 &lt;li&gt; elements (plain JS objects). Nothing on screen has changed yet.', v: 'tree' },
        { s: 3, t: `Reconcile children by ${useKeys ? 'key (id)' : 'index'}`, x: useKeys ? 'React matches old and new children by key: m, e, b exist in both → keep; t is new → insert.' : 'Without stable keys, React matches by position: position 0 was Milk and is now Tea → “update text”, and so on for every row; position 3 is new → insert.', v: 'diff', ops },
        { s: 4, t: `${writes} DOM operation${writes === 1 ? '' : 's'}`, x: useKeys ? 'Only one &lt;li&gt; is created. Existing nodes — including Milk’s input with “semi-skimmed” — are kept and shifted down.' : 'Every existing &lt;li&gt; has its text rewritten, plus one insert. The input DOM nodes stay in their positions, so “semi-skimmed” now sits next to <b>Tea</b> — a real bug.', v: 'ops', ops },
        { s: 5, t: 'Commit and paint', x: 'React applies the mutations in one batch, the browser lays out and paints, then effects run.', v: 'commit', ops }
      ];
    }
    const li = (it, note, cls) => `<li style="display:flex;gap:.5rem;align-items:center;padding:.3rem .5rem;border:1px solid var(--border);border-radius:8px;margin:.25rem 0;${cls ? 'background:' + cls : ''}"><b style="width:52px">${it}</b><input value="${note}" placeholder="note" style="flex:1;padding:.2rem .4rem;border:1px solid var(--border);border-radius:6px;background:var(--surface)" readonly aria-label="note"></li>`;
    function render(i, f) {
      const domBefore = old.map(o => li(o.text, o.note)).join('');
      let domAfter = '';
      if (f.v === 'commit' || f.v === 'ops') {
        if (useKeys) domAfter = nw.map((o, k) => li(o.text, o.note, k === 0 ? 'var(--ok-bg)' : '')).join('');
        else domAfter = nw.map((o, k) => li(o.text, old[k] ? old[k].note : '', k < 3 ? 'var(--warn-bg)' : 'var(--ok-bg)')).join('');
      }
      const tree = list => `<div class="calc">{ type: 'ul', children: [\n${list.map(o => `  { type: 'li', key: ${useKeys ? `'${o.id}'` : 'index'}, text: '${o.text}' }`).join(',\n')}\n]}</div>`;
      let html = '';
      if (f.v === 'init' || f.v === 'set') html = `<div class="grid g-2"><div><div class="sim-cap">Real DOM (screen)</div><ul style="list-style:none;padding:0">${domBefore}</ul></div><div><div class="sim-cap">${f.v === 'set' ? 'Update queue' : 'Previous element tree'}</div>${f.v === 'set' ? '<div class="calc">pending: setItems([Tea, Milk, Eggs, Bread])\nstatus: render scheduled</div>' : tree(old)}</div></div>`;
      if (f.v === 'tree') html = `<div class="grid g-2"><div><div class="sim-cap">Old element tree</div>${tree(old)}</div><div><div class="sim-cap">New element tree</div>${tree(nw)}</div></div>`;
      if (f.v === 'diff' || f.v === 'ops' || f.v === 'commit') {
        const rows = f.ops.map(o => `<tr class="${o.op === 'keep' || o.op === 'move' ? '' : 'hl'}"><td>${o.op}</td><td>${o.op === 'update' ? `“${o.from}” → “${o.to}”` : o.op === 'move' ? `“${o.text}” ${o.from} → ${o.at}` : `“${o.text}”`}</td><td>${o.op === 'keep' || o.op === 'move' ? 'none (node reused)' : o.op === 'update' ? 'set textContent' : 'createElement + insert'}</td></tr>`).join('');
        html = `<div class="grid g-2"><div><div class="sim-cap">Reconciliation result (${useKeys ? 'key = id' : 'key = index'})</div><div class="table-wrap"><table class="data"><thead><tr><th>op</th><th>item</th><th>DOM work</th></tr></thead><tbody>${rows}</tbody></table></div></div><div><div class="sim-cap">${f.v === 'diff' ? 'Real DOM (unchanged so far)' : 'Real DOM after commit'}</div><ul style="list-style:none;padding:0">${f.v === 'diff' ? domBefore : domAfter}</ul></div></div>`;
      }
      box.innerHTML = html;
    }
    kit.caption('List keys');
    const kb = kit.button('key = it.id ✅', () => { useKeys = true; kb.classList.add('on'); ib.classList.remove('on'); kit.setFrames(build(), true); });
    const ib = kit.button('key = index ⚠', () => { useKeys = false; ib.classList.add('on'); kb.classList.remove('on'); kit.setFrames(build(), true); });
    kb.classList.add('on');
    return { frames: build(), render };
  });
})();
