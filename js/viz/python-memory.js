/* VisualCS simulation — Python names → objects, line by line, with reference counts */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('python-memory', function (kit) {
    const code = ['a = [1, 2]', 'b = a', 'b.append(3)', 'c = [1, 2, 3]', 'print(a == c, a is c)', 'x = 5', 'y = x', 'y = y + 1', 'add(a)        # def add(lst): lst.append(4)', 'del a', 'b = None'];
    const L1 = 'L1', L2 = 'L2';
    const st = (line, names, objs, out, extra) => Object.assign({ line, names, objs, out }, extra || {});
    const frames = [
      Object.assign(st(0, { a: L1 }, { L1: ['list', '[1, 2]', 1] }, ''), { s: 0, t: 'a = [1, 2]', x: 'A new list object is created on the heap and the name <b>a</b> is bound to it. Refcount 1.' }),
      Object.assign(st(1, { a: L1, b: L1 }, { L1: ['list', '[1, 2]', 2] }, ''), { s: 1, t: 'b = a', x: 'No copy! <b>b</b> is a second name for the same object. Refcount 2.' }),
      Object.assign(st(2, { a: L1, b: L1 }, { L1: ['list', '[1, 2, 3]', 2] }, ''), { s: 2, t: 'b.append(3)', x: 'The single list object is mutated in place. Looking through <b>a</b> shows [1, 2, 3] too.' }),
      Object.assign(st(3, { a: L1, b: L1, c: L2 }, { L1: ['list', '[1, 2, 3]', 2], L2: ['list', '[1, 2, 3]', 1] }, ''), { s: 0, t: 'c = [1, 2, 3]', x: 'A different list object with an equal value.' }),
      Object.assign(st(4, { a: L1, b: L1, c: L2 }, { L1: ['list', '[1, 2, 3]', 2], L2: ['list', '[1, 2, 3]', 1] }, 'True False'), { s: 3, t: 'a == c → True, a is c → False', x: '== compares values (both [1, 2, 3]); is compares identity (two distinct objects).' }),
      Object.assign(st(5, { a: L1, b: L1, c: L2, x: 'I5' }, { L1: ['list', '[1, 2, 3]', 2], L2: ['list', '[1, 2, 3]', 1], I5: ['int', '5', '·'] }, 'True False'), { s: 0, t: 'x = 5', x: 'x is bound to the int object 5 (CPython pre-allocates small ints, so this object already existed).' }),
      Object.assign(st(6, { a: L1, b: L1, c: L2, x: 'I5', y: 'I5' }, { L1: ['list', '[1, 2, 3]', 2], L2: ['list', '[1, 2, 3]', 1], I5: ['int', '5', '·'] }, 'True False'), { s: 1, t: 'y = x', x: 'y references the same int object.' }),
      Object.assign(st(7, { a: L1, b: L1, c: L2, x: 'I5', y: 'I6' }, { L1: ['list', '[1, 2, 3]', 2], L2: ['list', '[1, 2, 3]', 1], I5: ['int', '5', '·'], I6: ['int', '6', '·'] }, 'True False'), { s: 2, t: 'y = y + 1', x: 'ints are immutable: y + 1 creates (or finds) the int 6 and <b>rebinds</b> y. x still references 5.' }),
      Object.assign(st(8, { a: L1, b: L1, c: L2, x: 'I5', y: 'I6', 'lst (in add)': L1 }, { L1: ['list', '[1, 2, 3, 4]', 3], L2: ['list', '[1, 2, 3]', 1], I5: ['int', '5', '·'], I6: ['int', '6', '·'] }, 'True False'), { s: 4, t: 'add(a): parameter lst → same list', x: 'Calling a function binds its parameter to the caller’s object (call by sharing). Refcount 3 during the call; append mutates the caller’s list.' }),
      Object.assign(st(9, { b: L1, c: L2, x: 'I5', y: 'I6' }, { L1: ['list', '[1, 2, 3, 4]', 1], L2: ['list', '[1, 2, 3]', 1], I5: ['int', '5', '·'], I6: ['int', '6', '·'] }, 'True False'), { s: 5, t: 'del a', x: 'del removes the <b>name</b> a, not the object. The function frame has also ended. Refcount drops to 1 (still referenced by b).' }),
      Object.assign(st(10, { b: 'None', c: L2, x: 'I5', y: 'I6' }, { L1: ['list', '[1, 2, 3, 4]', 0], L2: ['list', '[1, 2, 3]', 1], I5: ['int', '5', '·'], I6: ['int', '6', '·'], None: ['NoneType', 'None', '·'] }, 'True False', { freed: 'L1' }), { s: 5, t: 'b = None → refcount 0 → freed', x: 'The last reference is gone. CPython immediately deallocates the list (reference counting). Cycles would need the cyclic garbage collector.' })
    ];
    const box = kit.h('div', { style: 'padding:.5rem .7rem' }); kit.stage.appendChild(box);
    function render(i, f) {
      const th = VCS.plot.theme();
      const names = Object.keys(f.names), objs = Object.keys(f.objs);
      const oy = {}; objs.forEach((o, k) => { oy[o] = 30 + k * 64; });
      const H = Math.max(names.length * 50, objs.length * 64) + 40;
      let s = `<svg viewBox="0 0 640 ${H}" style="min-width:0;width:100%" role="img" aria-label="Names and objects"><text x="20" y="18" font-size="12" font-weight="800" style="fill:var(--muted)">FRAME (names)</text><text x="330" y="18" font-size="12" font-weight="800" style="fill:var(--muted)">HEAP (objects)</text>`;
      names.forEach((n, k) => {
        const y = 40 + k * 50, target = f.names[n];
        s += `<rect x="20" y="${y - 16}" width="150" height="32" rx="8" fill="${VCS.rgba('#2563eb', 0.1)}" stroke="#2563eb"/><text x="95" y="${y + 5}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="13" style="fill:var(--text)">${n}</text>`;
        if (oy[target] !== undefined) s += `<path d="M170,${y} C250,${y} 250,${oy[target] + 22} 330,${oy[target] + 22}" fill="none" stroke="${th.tp}" stroke-width="2" marker-end="url(#pm-a)"/>`;
      });
      objs.forEach(o => { const [type, val, rc] = f.objs[o]; const y = oy[o]; const freed = f.freed === o; const imm = type !== 'list';
        s += `<g opacity="${freed ? 0.35 : 1}"><rect x="330" y="${y}" width="290" height="46" rx="8" fill="${VCS.rgba(imm ? '#d97706' : VCS.color('p'), 0.1)}" stroke="${freed ? '#dc2626' : imm ? '#d97706' : VCS.color('p')}" stroke-width="2" ${freed ? 'stroke-dasharray="6 4"' : ''}/><text x="342" y="${y + 18}" font-size="11" style="fill:var(--muted)">${type} · id ${o === 'None' ? '0x…n0' : '0x…' + o.toLowerCase()}${freed ? ' · FREED' : ''}</text><text x="342" y="${y + 37}" font-family="monospace" font-weight="800" font-size="14" style="fill:var(--text)">${val}</text><text x="610" y="${y + 37}" text-anchor="end" font-size="11" font-family="monospace" style="fill:var(--muted)">refcount ${rc}</text></g>`; });
      s += `<defs><marker id="pm-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${th.tp}"/></marker></defs></svg>`;
      box.innerHTML = `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:1rem"><div><pre style="margin:0"><code>${code.map((l, k) => `<span style="display:block;${k === f.line ? 'background:var(--tp-soft);outline:1px solid var(--tp)' : k > f.line ? 'opacity:.45' : ''}">${String(k + 1).padStart(2)}  ${VCS.esc(l)}</span>`).join('')}</code></pre><div class="sim-cap mt-1">Output</div><div class="calc">${f.out || '—'}</div></div><div class="diagram-wrap">${s}</div></div>`;
    }
    return { frames, render };
  });
})();
