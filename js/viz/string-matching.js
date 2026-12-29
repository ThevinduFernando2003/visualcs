/* VisualCS simulation — string matching: building the KMP prefix function, the KMP scan with fall-backs, Rabin–Karp rolling hashes with true and spurious hits, the naive scan's comparison counts, and the Z-array over P$T (slider: hash modulus), from VCS.tqb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('string-matching', function (kit) {
    const Q = VCS.tqb, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'String matching');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const T = Q.TEXT, P = Q.PAT, n = T.length, m = P.length, CW = 52, X0 = 84;
    let MOD = 11;
    function build() {
      const f = [], pi = Q.prefixFn(P);
      pi.forEach((v, q) => f.push({ s: 0, kind: 'pi', q, pi, t: `π[${q}] for “${P.slice(0, q + 1)}” = ${v}` + (v ? ` (border “${P.slice(0, v)}”)` : ' (no proper border)'), x: 'A border is a proper prefix that is also a suffix.' }));
      const k = Q.kmp(T, P);
      k.trace.forEach((e, j) => f.push({ s: 1, kind: 'kmp', e, hits: k.trace.slice(0, j + 1).filter(x => x.hit !== undefined).map(x => x.hit), n: j + 1, t: `text[${e.i}] = ${T[e.i]} vs P[${e.k}] = ${P[e.k]} → ` + (e.ok ? (e.hit !== undefined ? `match at ${e.hit}! continue with k = π[5] = ${pi[m - 1]}` : 'equal, advance') : e.fall !== undefined ? `mismatch, fall back k = π[${e.k - 1}] = ${e.fall}` : 'mismatch with k = 0, move on'), x: 'Only the pattern index moves back; the text index only moves forward.' }));
      const r = Q.rk(T, P, 10, MOD);
      f.push({ s: 2, kind: 'hash', r, t: `pattern ${P.split('').map(Q.code).join('')} mod ${MOD} = ${r.hp}`, x: 'a = 1, b = 2, c = 3, d = 4 read as base-10 digits.' });
      r.win.forEach((w, j) => f.push({ s: 3, kind: 'roll', r, j, t: `window ${w.i} “${T.substr(w.i, m)}” hash ${w.h}` + (w.same ? (w.real ? ' = pattern hash, characters agree → match' : ' = pattern hash, but characters differ → spurious hit') : ' ≠ ' + r.hp + ' → skip without comparing'), x: 'Sliding drops one digit and adds one: O(1) per window.' }));
      const nv = Q.naive(T, P), per = []; for (let i = 0; i + m <= n; i++) { let c = 0, j = 0; while (j < m) { c++; if (T[i + j] !== P[j]) break; j++; } per.push(c); }
      f.push({ s: 4, kind: 'naive', per, t: `naive: ${per.join(' + ')} = ${nv.cmp} comparisons vs ${k.cmp} for KMP`, x: 'Each start begins again from the pattern’s first character.' });
      const z = Q.zSearch(T, P);
      f.push({ s: 5, kind: 'z', z, t: `Z over P$T: Z = ${m} at text positions ${z.hits.join(' and ')}`, x: 'Z[i] = how far the string starting at i agrees with the start of P.', end: true });
      return f;
    }
    const cell = (ctx, th, x, y, ch, c, a, w = CW - 4) => { ctx.fillStyle = VCS.rgba(c, a); ctx.fillRect(x, y, w, 46); plot.label(ctx, ch, x + w / 2, y + 31, { size: 20, weight: 800, mono: true, align: 'center', color: th.text }); };
    function textRow(ctx, th, y, fill) { for (let i = 0; i < n; i++) { cell(ctx, th, X0 + i * CW, y, T[i], ...(fill(i) || [BLUE, 0.1])); plot.label(ctx, String(i), X0 + i * CW + 24, y + 64, { size: 10, mono: true, align: 'center', color: th.muted }); } }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'pi') {
        for (let q = 0; q < m; q++) { cell(ctx, th, 200 + q * 70, 60, P[q], q <= fr.q ? BLUE : '#94a3b8', q <= fr.q ? 0.3 : 0.08, 62); plot.label(ctx, q <= fr.q ? String(fr.pi[q]) : '·', 231 + q * 70, 150, { size: 22, weight: 800, mono: true, align: 'center', color: q === fr.q ? GREEN : th.text }); }
        plot.label(ctx, 'P', 170, 92, { size: 16, weight: 800, align: 'right', color: th.muted }); plot.label(ctx, 'π', 170, 150, { size: 16, weight: 800, align: 'right', color: th.muted });
        const b = fr.pi[fr.q];
        if (b) { for (let q = 0; q < b; q++) cell(ctx, th, 200 + q * 70, 220, P[q], GREEN, 0.4, 62); for (let q = 0; q < b; q++) cell(ctx, th, 200 + (fr.q - b + 1 + q) * 70, 300, P[fr.q - b + 1 + q], GREEN, 0.4, 62); plot.label(ctx, 'prefix', 170, 252, { size: 13, align: 'right', color: th.muted }); plot.label(ctx, 'suffix', 170, 332, { size: 13, align: 'right', color: th.muted }); }
        else plot.label(ctx, 'no prefix of length ≥ 1 equals a suffix', 200, 260, { size: 15, color: th.muted });
        head.innerHTML = '<span class="ht-pill">PREFIX FUNCTION</span>';
      } else if (fr.kind === 'kmp') {
        const e = fr.e, start = e.i - e.k;
        textRow(ctx, th, 70, j => fr.hits.some(h => j >= h && j < h + m) ? [GREEN, 0.3] : j === e.i ? [e.ok ? GREEN : RED, 0.45] : j < e.i ? ['#94a3b8', 0.12] : null);
        for (let q = 0; q < m; q++) { const x = X0 + (start + q) * CW; if (start + q >= n) break; cell(ctx, th, x, 190, P[q], q === e.k ? (e.ok ? GREEN : RED) : q < e.k ? GREEN : PURPLE, q <= e.k ? 0.4 : 0.12); }
        plot.label(ctx, 'text', X0 - 10, 100, { size: 13, align: 'right', color: th.muted }); plot.label(ctx, 'pattern', X0 - 10, 220, { size: 13, align: 'right', color: th.muted });
        plot.arrow(ctx, X0 + e.i * CW + 24, 175, X0 + e.i * CW + 24, 138, AMBER, { w: 2.5 });
        plot.label(ctx, `k = ${e.k}`, X0 + e.i * CW + 34, 172, { size: 13, weight: 800, color: AMBER });
        plot.label(ctx, `comparisons so far: ${fr.n}`, X0, 300, { size: 15, weight: 800, color: th.text });
        plot.label(ctx, `matches: ${fr.hits.length ? fr.hits.join(', ') : '—'}`, X0, 330, { size: 15, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">KMP</span><span class="ht-pill b">${fr.n} comparisons</span>`;
      } else if (fr.kind === 'hash' || fr.kind === 'roll') {
        const r = fr.r, cur = fr.kind === 'roll' ? r.win[fr.j] : null;
        textRow(ctx, th, 50, j => cur && j >= cur.i && j < cur.i + m ? [cur.same ? (cur.real ? GREEN : RED) : AMBER, 0.4] : null);
        r.win.forEach((w, j) => { if (fr.kind === 'roll' && j > fr.j) return; const x = X0 + w.i * CW, c = w.same ? (w.real ? GREEN : RED) : '#94a3b8'; ctx.fillStyle = VCS.rgba(c, 0.22); ctx.fillRect(x, 150, CW - 4, 40); plot.label(ctx, String(w.h), x + 24, 177, { size: 16, weight: 800, mono: true, align: 'center', color: th.text }); });
        plot.label(ctx, 'hash of the window starting here', X0, 215, { size: 12, color: th.muted });
        plot.label(ctx, `pattern hash = ${r.hp} (mod ${MOD})`, X0, 270, { size: 17, weight: 800, color: PURPLE });
        if (cur) plot.label(ctx, `“${T.substr(cur.i, m)}” → ${T.substr(cur.i, m).split('').map(Q.code).join('')} mod ${MOD} = ${cur.h}`, X0, 305, { size: 15, mono: true, color: th.text });
        plot.label(ctx, 'green = true match · red = spurious hit (same hash, different text)', X0, 360, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">RABIN–KARP</span><span class="ht-pill r">${r.spurious.length} spurious</span><span class="ht-pill g">${r.hits.length} matches</span>`;
      } else if (fr.kind === 'naive') {
        const mx = Math.max(...fr.per);
        fr.per.forEach((c, j) => { const x = X0 + j * 72, h = c * 46; ctx.fillStyle = VCS.rgba(c === m ? GREEN : BLUE, 0.45); ctx.fillRect(x, 340 - h, 56, h); plot.label(ctx, String(c), x + 28, 330 - h, { size: 14, weight: 800, align: 'center', color: th.text }); plot.label(ctx, 'start ' + j, x + 28, 362, { size: 11, mono: true, align: 'center', color: th.muted }); });
        plot.label(ctx, `comparisons per start (max ${mx}); green = full match`, X0, 40, { size: 15, weight: 800, color: th.text });
        head.innerHTML = '<span class="ht-pill">NAIVE</span>';
      } else {
        const s = fr.z.s, Z = fr.z.z, w = 920 / s.length;
        for (let j = 0; j < s.length; j++) { const x = 40 + j * w, hit = Z[j] >= m && j > m, c = j < m ? PURPLE : s[j] === '$' ? '#94a3b8' : hit ? GREEN : BLUE; ctx.fillStyle = VCS.rgba(c, hit ? 0.5 : 0.15); ctx.fillRect(x, 90, w - 3, 44); plot.label(ctx, s[j], x + w / 2, 119, { size: 16, weight: 800, mono: true, align: 'center', color: th.text }); plot.label(ctx, j ? String(Z[j]) : '–', x + w / 2, 170, { size: 15, weight: hit ? 800 : 400, mono: true, align: 'center', color: hit ? GREEN : th.text }); }
        plot.label(ctx, 'P $ T', 40, 70, { size: 14, weight: 800, color: th.muted }); plot.label(ctx, 'Z', 30, 170, { size: 14, weight: 800, align: 'right', color: th.muted });
        plot.label(ctx, `Z = ${m} means the whole pattern starts here; text index = position − ${m + 1}`, 40, 240, { size: 15, color: th.text });
        head.innerHTML = '<span class="ht-pill">Z-ALGORITHM</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'hash modulus', 2, 31, 1, MOD, v => { MOD = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
