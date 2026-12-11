/* VisualCS simulation — nested-loop join row by row for any join type, then hash join */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('sql-joins', function (kit) {
    const J = VCS.sqlj, C = J.customers, O = J.orders;
    let type = 'LEFT';
    const box = kit.h('div', { style: 'padding:.5rem .7rem' }); kit.stage.appendChild(box);
    function build() {
      const fr = [{ s: 0, t: `${type} JOIN: read both tables`, x: `<code>SELECT * FROM customers c ${type === 'INNER' ? '' : type + ' '}JOIN orders o ${type === 'CROSS' ? '' : 'ON o.customer_id = c.id'}</code>. Outer (left) = customers, inner (right) = orders.`, ci: -1, oi: -1, out: [] }];
      const out = [], matchedO = new Set();
      C.forEach((c, ci) => {
        let any = false;
        O.forEach((o, oi) => {
          const ok = type === 'CROSS' || o[1] === c[0];
          if (ok) { out.push([c, o]); matchedO.add(o[0]); any = true; }
          fr.push({ s: ci === 0 && oi === 0 ? 1 : ok ? 2 : 1, t: `Compare ${c[1]} (id ${c[0]}) with order ${o[0]} (customer_id ${o[1]})`, x: type === 'CROSS' ? 'CROSS JOIN has no condition: every pair is emitted.' : ok ? `${o[1]} = ${c[0]} → <b>match</b>: emit a joined row.` : `${o[1]} ≠ ${c[0]} → no match.`, ci, oi, ok, out: out.slice() });
        });
        if (!any && (type === 'LEFT' || type === 'FULL')) { out.push([c, null]); fr.push({ s: 3, t: `${c[1]} had no match → NULL-padded`, x: `Because this is a ${type} JOIN, every customer must appear. Order columns are filled with NULL.`, ci, oi: -1, out: out.slice() }); }
      });
      if (type === 'RIGHT' || type === 'FULL') O.forEach((o, oi) => { if (!matchedO.has(o[0])) { out.push([null, o]); fr.push({ s: 3, t: `Order ${o[0]} never matched → NULL-padded`, x: `${type} JOIN keeps every order; customer ${o[1]} does not exist, so customer columns are NULL (an orphan row).`, ci: -1, oi, out: out.slice() }); } });
      fr.push({ s: 3, t: `Result: ${out.length} rows`, x: `The nested loop made ${C.length} × ${O.length} = ${C.length * O.length} comparisons.${type === 'INNER' ? ' Unmatched rows from both sides were dropped.' : ''}`, ci: -1, oi: -1, out: out.slice(), done: true });
      if (type !== 'CROSS') {
        fr.push({ s: 4, t: 'Hash join — build phase', x: 'Instead, build a hash table on orders keyed by customer_id (one pass over 4 rows).', hash: 'build', out: [] });
        fr.push({ s: 4, t: 'Hash join — probe phase', x: 'Scan customers once; each id is looked up in O(1). Total ≈ 4 + 4 = 8 operations instead of 16 — the gap grows quadratically with table size. Same result rows.', hash: 'probe', out: out.slice(), done: true });
      }
      return fr;
    }
    const td = v => `<td>${v === null || v === undefined ? '<span class="faint">NULL</span>' : v}</td>`;
    function render(i, f) {
      const ct = `<div><div class="sim-cap">customers (outer)</div><div class="table-wrap"><table class="data"><thead><tr><th>id</th><th>name</th><th>city</th></tr></thead><tbody>${C.map((c, k) => `<tr class="${k === f.ci ? 'hl' : ''}">${c.map(td).join('')}</tr>`).join('')}</tbody></table></div></div>`;
      const ot = `<div><div class="sim-cap">orders (inner)</div><div class="table-wrap"><table class="data"><thead><tr><th>order_id</th><th>customer_id</th><th>amount</th></tr></thead><tbody>${O.map((o, k) => `<tr class="${k === f.oi ? 'hl' : ''}" style="${k === f.oi ? (f.ok ? 'outline:2px solid var(--ok)' : 'outline:2px solid var(--bad)') : ''}">${o.map(td).join('')}</tr>`).join('')}</tbody></table></div></div>`;
      let ht = '';
      if (f.hash) { const buckets = {}; O.forEach(o => { (buckets[o[1]] = buckets[o[1]] || []).push(o[0]); }); ht = `<div><div class="sim-cap">Hash table on orders.customer_id</div><div class="calc">${Object.entries(buckets).map(([k, v]) => `h(${k}) → [${v.join(', ')}]`).join('\n')}</div>${f.hash === 'probe' ? `<div class="calc">${C.map(c => `probe id ${c[0]} → ${buckets[c[0]] ? 'orders ' + buckets[c[0]].join(', ') : 'none'}`).join('\n')}</div>` : ''}</div>`; }
      const rt = `<div><div class="sim-cap">Result (${f.out.length} rows)</div><div class="table-wrap"><table class="data"><thead><tr><th>c.id</th><th>name</th><th>city</th><th>order_id</th><th>customer_id</th><th>amount</th></tr></thead><tbody>${f.out.map((r, k) => `<tr class="${k === f.out.length - 1 && !f.done ? 'hl' : ''}">${(r[0] || [null, null, null]).map(td).join('')}${(r[1] || [null, null, null]).map(td).join('')}</tr>`).join('') || '<tr><td colspan="6" class="faint">empty so far</td></tr>'}</tbody></table></div></div>`;
      box.innerHTML = `<div class="grid g-2">${ct}${ot}</div>${ht}${rt}`;
    }
    kit.caption('Join type');
    const tb = {};
    ['INNER', 'LEFT', 'RIGHT', 'FULL', 'CROSS'].forEach(t => { tb[t] = kit.button(t, () => { type = t; Object.values(tb).forEach(b => b.classList.toggle('on', b === tb[t])); kit.setFrames(build()); }); });
    tb.LEFT.classList.add('on');
    return { frames: build(), render };
  });
})();
