/* VisualCS simulation — Cayley tables for ℤn under + and ×, units and D3; step through closure, associativity, identity, inverses, commutativity, the field test and extended Euclid */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('groups-fields', function (kit) {
    const F = VCS.gf, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Cayley table of the chosen structure with the cells each group axiom depends on highlighted');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let kind = 'mulx', n = 6, a = 3;
    const KINDS = { add: 'ℤn, +', mul: 'ℤn, ×', mulx: 'ℤn ∖ {0}, ×', units: 'units ℤn*, ×', d3: 'D₃ symmetries' };
    const lab = (S, v) => (S.label ? S.label(v) : String(v));
    function build() {
      const S = F.structure(kind, n), R = F.check(S), L = v => lab(S, v), fr = [];
      fr.push({ s: 0, ph: 'tab', t: `Cayley table of ${S.name}`, x: `Row a, column b holds a ${S.sym} b. ${S.els.length} elements → ${S.els.length ** 2} entries. Colours show the result value.` });
      fr.push({ s: 1, ph: 'clo', t: `Closure: ${R.closure.ok ? '✔ every entry is in the set' : `✘ ${L(R.closure.ex[0])} ${S.sym} ${L(R.closure.ex[1])} = ${R.closure.ex[2]} is not in the set`}`, x: R.closure.ok ? 'Every result lands back in the set.' : 'Red cells fall outside the set. Removing 0 from ℤn does not help when n is composite: two non-zero numbers can multiply to 0.' });
      fr.push({ s: 2, ph: 'ass', t: `Associativity: ${R.assoc.ok ? `✔ all ${R.assoc.checked} triples` : '✘'}`, x: `(a ${S.sym} b) ${S.sym} c and a ${S.sym} (b ${S.sym} c) are compared for every triple. One triple is shown worked out.` });
      fr.push({ s: 3, ph: 'id', t: R.identity.ok ? `Identity: ${L(R.identity.e)}` : 'Identity: ✘ none', x: R.identity.ok ? `The ${L(R.identity.e)} row and column copy the headers: ${L(R.identity.e)} ${S.sym} x = x.` : 'No row copies the headers.' });
      fr.push({ s: 4, ph: 'inv', t: R.inverse.ok ? 'Inverses: ✔ the identity appears in every row' : `Inverses: ✘ none for ${R.inverse.missing.map(L).join(', ')}`, x: R.inverse.ok ? 'Each highlighted cell pairs an element with its inverse.' : 'Rows without the identity (red) belong to elements that cannot be undone.' });
      fr.push({ s: 5, ph: 'com', t: R.comm.ok ? `Commutative: ✔ — ${R.group ? 'an abelian group' : 'but not a group'}` : `Not commutative: ${L(R.comm.ex[0])} ${S.sym} ${L(R.comm.ex[1])} ≠ ${L(R.comm.ex[1])} ${S.sym} ${L(R.comm.ex[0])}${R.group ? ' — a non-abelian group' : ''}`, x: 'A commutative table is symmetric about the main diagonal.' });
      if (kind !== 'd3') {
        const f = F.field(n);
        fr.push({ s: 5, ph: 'fld', t: `Is ℤ${F.sub(n)} a field? ${f.isField ? '✔ yes' : '✘ no'}`, x: f.isField ? `${n} is prime: no zero divisors, every non-zero number has an inverse.` : `${n} is composite: ${f.zeroDivisors.slice(0, 4).map(([p, q]) => `${p}·${q} ≡ 0`).join(', ')}${f.zeroDivisors.length > 4 ? ', …' : ''}. Zero divisors have no inverses.` });
        const aa = Math.min(a, n - 1), e = F.egcd(aa, n);
        fr.push({ s: 4, ph: 'euc', aa, t: e.inv === null ? `${aa}⁻¹ mod ${n}: none (gcd = ${e.g})` : `${aa}⁻¹ mod ${n} = ${e.inv}`, x: 'Extended Euclid: divide repeatedly, carrying coefficients s, t with s·n + t·a = r at every row. When r reaches gcd = 1, t is the inverse.', end: true });
      } else fr[fr.length - 1].end = true;
      return fr;
    }
    function table(ctx, S, R, x0, y0, size, mark) {
      const E = S.els, m = E.length, cs = Math.min(50, Math.floor(size / (m + 1))), th = plot.theme(), N = Math.max(...E, n) + 1;
      const col = v => (E.includes(v) ? `hsla(${50 + (v / N) * 250},70%,55%,0.3)` : 'rgba(220,38,38,.25)');
      plot.label(ctx, S.sym, x0 + cs / 2, y0 + cs / 2 + 4, { size: 14, align: 'center', weight: 800 });
      E.forEach((v, i) => { plot.label(ctx, lab(S, v), x0 + (i + 1.5) * cs, y0 + cs / 2 + 4, { size: cs > 36 ? 14 : cs > 24 ? 12 : 10, align: 'center', weight: 800, color: '#2563eb' }); plot.label(ctx, lab(S, v), x0 + cs / 2, y0 + (i + 1.5) * cs + 4, { size: cs > 36 ? 14 : cs > 24 ? 12 : 10, align: 'center', weight: 800, color: '#2563eb' }); });
      R.table.forEach((row, i) => row.forEach((v, j) => { const x = x0 + (j + 1) * cs, y = y0 + (i + 1) * cs, mk = mark ? mark(i, j, v) : null; ctx.fillStyle = mk === 'dim' ? VCS.rgba('#94a3b8', 0.12) : col(v); ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2); if (mk && mk !== 'dim') { ctx.strokeStyle = mk; ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 2, cs - 4, cs - 4); } plot.label(ctx, lab(S, v), x + cs / 2, y + cs / 2 + 4, { size: cs > 36 ? 14 : cs > 24 ? 12 : 10, align: 'center', color: E.includes(v) ? th.text : '#b91c1c', weight: E.includes(v) ? 400 : 800 }); }));
      return cs;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, S = F.structure(kind, n), R = F.check(S), E = S.els, L = v => lab(S, v), th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${S.name}</span><span class="ht-pill ${R.group ? 'g' : 'r'}">${R.abelian ? 'abelian group' : R.group ? 'group (non-abelian)' : 'not a group'}</span>`;
      const ax = [['Closure', R.closure.ok], ['Associativity', R.assoc.ok], ['Identity', R.identity.ok], ['Inverses', R.inverse.ok], ['Commutativity', R.comm.ok]];
      const list = (hl) => ax.forEach(([nm, ok], k) => plot.label(ctx, `${ok ? '✔' : '✘'} ${nm}`, 640, 60 + k * 30, { size: 15, weight: k === hl ? 800 : 400, color: k === hl ? (ok ? '#16a34a' : '#dc2626') : th.muted }));
      side.innerHTML = ''; calc.textContent = '';
      if (fr.ph === 'fld') {
        const f = F.field(n), A = F.structure('add', n), M = F.structure('mulx', n), zd = new Set(f.zeroDivisors.flatMap(([p, q]) => [p + ',' + q, q + ',' + p]));
        plot.label(ctx, `(ℤ${F.sub(n)}, +) ${f.add.abelian ? '✔ abelian group' : '✘'}`, 20, 18, { size: 13, weight: 800 });
        table(ctx, A, F.check(A), 20, 28, 360);
        plot.label(ctx, `(ℤ${F.sub(n)} ∖ {0}, ×) ${f.mul.abelian ? '✔ abelian group' : '✘ zero divisors in red'}`, 520, 18, { size: 13, weight: 800, color: f.mul.abelian ? '#16a34a' : '#dc2626' });
        table(ctx, M, F.check(M), 520, 28, 360, (r, c) => (zd.has(M.els[r] + ',' + M.els[c]) ? '#dc2626' : null));
        calc.textContent = f.isField ? `ℤ${F.sub(n)}: + and × (without 0) are abelian groups, × distributes over + → field` : `ℤ${F.sub(n)} not a field: ${f.zeroDivisors.map(([p, q]) => `${p}·${q}=${p * q}≡0`).join(', ')}`;
        return;
      }
      if (fr.ph === 'euc') {
        const e = F.egcd(fr.aa, n);
        plot.label(ctx, `Extended Euclid on n = ${n}, a = ${fr.aa}:  s·${n} + t·${fr.aa} = r`, 30, 30, { size: 15, weight: 800 });
        const hd = ['q', 'r', 's', 't', 'check s·n + t·a'], xs = [40, 130, 220, 310, 420];
        hd.forEach((h, k) => plot.label(ctx, h, xs[k], 70, { size: 13, weight: 800, color: '#2563eb' }));
        e.rows.forEach((r, k) => { const y = 100 + k * 30, last = r.r === e.g && k === e.rows.length - 2; if (last) { ctx.fillStyle = VCS.rgba('#16a34a', 0.15); ctx.fillRect(30, y - 18, 600, 26); } [r.q === '' ? '–' : r.q, r.r, r.s, r.t, `${r.s}·${n} + ${r.t}·${fr.aa} = ${r.s * n + r.t * fr.aa}`].forEach((v, j) => plot.label(ctx, String(v), xs[j], y, { size: 14, mono: true, weight: last ? 800 : 400 })); });
        plot.label(ctx, e.inv === null ? `gcd(${fr.aa}, ${n}) = ${e.g} ≠ 1 → ${fr.aa} has no inverse mod ${n}` : `gcd = 1 → ${fr.aa}⁻¹ ≡ ${e.t} ≡ ${e.inv} (mod ${n});  check ${fr.aa} × ${e.inv} = ${fr.aa * e.inv} ≡ 1`, 30, 130 + e.rows.length * 30, { size: 15, weight: 800, color: e.inv === null ? '#dc2626' : '#16a34a' });
        calc.textContent = `each row: q = ⌊r_prev2 / r_prev⌋, then r, s, t = previous-two − q × previous`;
        return;
      }
      let mark = null, hl = -1;
      if (fr.ph === 'clo') { hl = 0; mark = (r, c, v) => (E.includes(v) ? null : '#dc2626'); }
      if (fr.ph === 'ass') { hl = 1; }
      if (fr.ph === 'id') { hl = 2; const e = R.identity.e; mark = (r, c) => (E[r] === e || E[c] === e ? '#16a34a' : 'dim'); }
      if (fr.ph === 'inv') { hl = 3; const e = R.identity.e; mark = (r, c, v) => (e !== undefined && v === e ? '#16a34a' : R.inverse.missing.includes(E[r]) ? '#dc2626' : 'dim'); }
      if (fr.ph === 'com') { hl = 4; const ex = R.comm.ex; mark = ex ? (r, c) => ((E[r] === ex[0] && E[c] === ex[1]) || (E[r] === ex[1] && E[c] === ex[0]) ? '#dc2626' : null) : (r, c) => (r === c ? '#2563eb' : null); }
      table(ctx, S, R, 20, 10, 390, mark);
      list(hl);
      if (fr.ph === 'ass') {
        const t = R.assoc.ex || [E[1 % E.length], E[2 % E.length], E[(E.length - 1)]], [p, q, r] = t, ab = S.op(p, q), bc = S.op(q, r);
        plot.label(ctx, `(${L(p)} ${S.sym} ${L(q)}) ${S.sym} ${L(r)} = ${L(ab)} ${S.sym} ${L(r)} = ${L(S.op(ab, r))}`, 640, 240, { size: 14, mono: true });
        plot.label(ctx, `${L(p)} ${S.sym} (${L(q)} ${S.sym} ${L(r)}) = ${L(p)} ${S.sym} ${L(bc)} = ${L(S.op(p, bc))}`, 640, 266, { size: 14, mono: true });
        plot.label(ctx, `checked ${R.assoc.checked} triples`, 640, 300, { size: 13, color: th.muted });
      }
      if (fr.ph === 'inv' && R.inverse.ok) side.innerHTML = `<table class="data"><thead><tr><th>x</th>${E.map(v => `<th>${L(v)}</th>`).join('')}</tr></thead><tbody><tr><td>x⁻¹</td>${E.map(v => `<td>${L(R.inverse.inv[v])}</td>`).join('')}</tr></tbody></table>`;
      calc.textContent = `${S.name}: ${E.length} elements · ${R.group ? (R.abelian ? 'abelian group' : 'group, not abelian') : 'not a group — fails ' + ax.filter(x => !x[1] && x[0] !== 'Commutativity').map(x => x[0].toLowerCase()).join(', ')}`;
    }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Structure'));
    const bs = {};
    Object.entries(KINDS).forEach(([k, nm]) => { const b = kit.h('button', { class: 'btn btn-sm' + (k === kind ? ' on' : ''), type: 'button' }, nm); bs[k] = b; b.addEventListener('click', () => { kind = k; Object.entries(bs).forEach(([j, x]) => x.classList.toggle('on', j === k)); kit.setFrames(build(), true); }); row.appendChild(b); });
    kit.slider(ctrl, 'n (modulus)', 2, 13, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); });
    kit.slider(ctrl, 'a (for the inverse)', 1, 12, 1, a, v => { a = Math.round(v); kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
