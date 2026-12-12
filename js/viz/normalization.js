/* VisualCS simulation — FD diagram, closures, candidate keys, normal-form tests, BCNF decomposition / 3NF synthesis, chase */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('normalization', function (kit) {
    const F = VCS.fd;
    const box = kit.h('div', { class: 'diagram-wrap', style: 'margin:.3rem 0' }); kit.stage.appendChild(box);
    const panel = kit.h('div', { class: 'nf-panel' }); kit.stage.appendChild(panel);
    const ed = kit.h('div', { class: 'asm-ed' }, '<label class="sim-cap" for="nf-r">Attributes (comma separated, up to 12)</label><input id="nf-r" class="nf-in" spellcheck="false"><label class="sim-cap" for="nf-f">Functional dependencies, one per line (A, B -> C)</label><textarea id="nf-f" rows="4" spellcheck="false"></textarea><div class="asm-err" role="status"></div>');
    kit.below.appendChild(ed);
    const inR = ed.querySelector('input'), ta = ed.querySelector('textarea'), err = ed.querySelector('.asm-err');
    let R, FD, note, mode = 'bcnf', A;
    function setPreset(id) { const p = F.presets[id]; inR.value = p.R; ta.value = p.F; R = F.parseAttrs(p.R); FD = F.parseFDs(p.F).fds; note = p.note; }
    setPreset('enrol');
    const set = a => `{${F.show(a)}}`;
    const tbl = (head, rows) => `<table class="data nf-t"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

    function build() {
      A = F.analyse(R, FD);
      const fr = [{ s: 0, t: `R(${F.show(R)})`, x: `${note} ${FD.length} functional dependencies are drawn under the attributes: a line starts at each left-hand attribute (●) and an arrow ends at each right-hand attribute.`, hi: {}, html: `<p class="faint">Step through to compute closures, find the keys, test the normal form and decompose.</p>` }];
      const lhs = []; FD.forEach(f => { if (!lhs.some(l => l.join() === f.l.join())) lhs.push(f.l); });
      lhs.forEach(X => {
        const c = F.closure(X, FD), used = FD.map((f, i) => (c.trace.some(t => t.fd === f) ? i : -1)).filter(i => i >= 0);
        fr.push({ s: 1, t: `Closure ${set(X)}⁺`, x: `Start with ${set(X)}. ${c.trace.length ? c.trace.map(t => `${F.fdStr(t.fd)} applies, add ${F.show(t.add)}`).join('; ') + '.' : 'No FD applies.'} Result ${set(c.set)}${F.sub(R, c.set) ? ' = all attributes, so it is a <b>superkey</b>.' : ' — not all of R, so not a superkey.'}`,
          hi: { cl: c.set, base: X, fds: used }, html: tbl(['round', 'FD used', 'added', 'set so far'], [['start', '–', '–', set(X)]].concat(c.trace.map((t, k) => [k + 1, F.fdStr(t.fd), F.show(t.add), set(X.concat(c.trace.slice(0, k + 1).flatMap(z => z.add)))]))) });
      });
      fr.push({ s: 2, t: `Candidate key${A.keys.length > 1 ? 's' : ''}: ${A.keys.map(k => '(' + F.show(k) + ')').join(', ')}`, x: `${A.core.length ? `${F.show(A.core)} never appear on a right-hand side, so they must be in every key. ` : ''}Testing attribute sets smallest first, ${A.keys.length} minimal set(s) have closure = R. Prime attributes: <b>${F.show(A.prime)}</b>; non-prime: ${F.show(A.nonPrime) || 'none'}.`,
        hi: { key: A.prime }, html: tbl(['candidate key', 'closure'], A.keys.map(k => [`<b>${F.show(k)}</b>`, set(F.closure(k, FD).set)])) });
      const verdict = c => (c.sk ? '<span class="ok">superkey ✔</span>' : c.partial ? '<span class="bad">partial → 2NF ✘</span>' : c.prime ? '<span class="warn">RHS prime → 3NF ok, BCNF ✘</span>' : '<span class="bad">transitive → 3NF ✘</span>');
      const bad = FD.map((f, i) => (A.checks.some(c => c.fd.l === f.l && !c.bcnf) ? i : -1)).filter(i => i >= 0);
      fr.push({ s: 3, t: `Highest normal form: ${A.nf}`, x: A.bcnf ? 'Every determinant is a superkey: the relation is already in <b>BCNF</b> and needs no decomposition.' : `${A.partials.length ? `${A.partials.map(p => `${F.show(p.r)} depend${p.r.length > 1 ? '' : 's'} on ${F.show(p.l)}, only part of the key (${F.show(p.key)})`).join('; ')} — a <b>partial dependency</b>, so not 2NF. ` : ''}${!A.nf3 ? 'A non-key attribute determines another non-prime attribute (transitive dependency), so not 3NF. ' : ''}${A.nf3 && !A.bcnf ? 'Every violating FD has a prime right-hand side, so 3NF holds — but a determinant is not a superkey, so not BCNF.' : ''}`,
        hi: { bad, key: A.prime }, html: tbl(['FD', 'LHS superkey?', 'RHS prime?', 'verdict'], A.checks.map(c => [F.fdStr(c.fd), c.sk ? 'yes' : 'no', c.prime ? 'yes' : 'no', verdict(c)])) });
      let parts;
      if (mode === 'bcnf') {
        const B = F.bcnf(R, FD); parts = B.rels;
        const done = [];
        B.steps.forEach(st => {
          if (st.t === 'ok') { done.push(st); return; }
          const fi = FD.map((f, i) => (F.sub(f.l, st.X) && F.sub(st.X, f.l) ? i : -1)).filter(i => i >= 0);
          fr.push({ s: 4, t: `Split ${set(st.R)} on ${F.show(st.X)} → ${F.show(st.Y)}`, x: `${set(st.X)} is not a superkey of this table but determines ${F.show(st.Y)}. Replace it by R₁ = X ∪ Y = ${set(st.R1)} (key ${F.show(st.X)}) and R₂ = R − Y = ${set(st.R2)}. The shared attributes ${F.show(st.X)} are the key of R₁, so this split is lossless.`,
            hi: { cl: st.R1, base: st.X, fds: fi }, html: `<div class="nf-tree">${[...done.map(d => `<span class="nf-rel ok">(${F.show(d.R)})</span>`), `<span class="nf-rel cur">(${F.show(st.R)})</span> ⟶ <span class="nf-rel">(${F.show(st.R1)})</span> + <span class="nf-rel">(${F.show(st.R2)})</span>`].join('<br>')}</div>` });
        });
        if (!B.steps.some(s => s.t === 'split')) parts = [R];
        fr.push({ s: 4, t: `BCNF result: ${parts.length} table${parts.length > 1 ? 's' : ''}`, x: 'Every table is now in BCNF: inside each one, every determinant is a key. Underlined attributes form each table’s key.', hi: {}, html: `<div class="nf-tree">${B.steps.filter(s => s.t === 'ok').map(s => `<span class="nf-rel ok">(${s.R.map(a => (s.key[0] && s.key[0].includes(a) ? `<u>${a}</u>` : a)).join(', ')})</span>`).join(' ')}</div>` });
      } else {
        const S = F.synth3NF(R, FD); parts = S.rels.map(r => r.attrs);
        fr.push({ s: 4, t: 'Minimal cover', x: `Split right-hand sides, drop extraneous left-hand attributes, then drop redundant FDs. ${S.cover.steps.filter(s => !s.F).map(s => s.t + ' (' + s.note + ')').join('; ') || 'Nothing was extraneous or redundant.'}`, hi: {}, html: tbl(['#', 'FD in minimal cover'], S.cover.F.map((f, k) => [k + 1, F.fdStr(f)])) });
        fr.push({ s: 4, t: `3NF synthesis: ${S.rels.length} table${S.rels.length > 1 ? 's' : ''}`, x: `One table per left-hand side of the cover, containing it and everything it determines.${S.addedKey ? ` No table contained a whole candidate key, so a key table (${F.show(S.addedKey)}) was added to keep the join lossless.` : ' One of them already contains a candidate key, so the join is lossless.'}${S.removed.length ? ` ${S.removed.length} table(s) contained in another were dropped.` : ''}`, hi: {}, html: tbl(['table', 'key', 'why'], S.rels.map(r => [`(${F.show(r.attrs)})`, F.show(r.key), r.why])) });
      }
      const ch = F.chase(R, parts, FD), pr = F.preserves(parts, FD);
      const lost = pr.filter(p => !p.ok);
      fr.push({ s: 5, t: `Lossless ${ch.lossless ? '✔' : '✘'} · dependencies ${lost.length ? 'lost: ' + lost.map(p => F.fdStr(p.fd)).join('; ') : 'preserved ✔'}`, x: `Chase test: one row per table, <b>a</b> where the table has the attribute. Applying the FDs equates symbols; a row of all <b>a</b> proves the natural join returns exactly the original relation.${lost.length ? ' Some FDs now span several tables and can only be checked after a join — the BCNF trade-off. Try the 3NF mode.' : ''}`,
        hi: { bad: FD.map((f, i) => (lost.some(p => p.fd.l === f.l && f.r.includes(p.fd.r[0])) ? i : -1)).filter(i => i >= 0) }, html: `<table class="data nf-t"><thead><tr><th></th>${R.map(a => `<th>${a}</th>`).join('')}</tr></thead><tbody>${ch.table.map((row, k) => `<tr class="${row.every(c => c === 'a') ? 'nf-win' : ''}"><td><b>R${k + 1}</b></td>${row.map(c => `<td class="${c === 'a' ? 'nf-a' : 'faint'}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>` });
      return fr;
    }
    function render(i, f) {
      const th = VCS.plot.theme(), hi = f.hi || {};
      const ws = R.map(a => Math.max(64, a.length * 8.6 + 18)), gap = 12;
      const W = Math.max(1000, ws.reduce((s, w) => s + w + gap, 20)), xs = []; let x = 10;
      ws.forEach(w => { xs.push(x + w / 2); x += w + gap; });
      const H = 76 + FD.length * 24;
      let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Functional dependency diagram">`;
      const n = FD.length;
      FD.forEach((fd, k) => {
        const y = 66 + k * 24, off = (k - (n - 1) / 2) * 4;
        const isBad = (hi.bad || []).includes(k), isOn = (hi.fds || []).includes(k);
        const col = isBad ? '#dc2626' : isOn ? th.tp : th.axis, wdt = isBad || isOn ? 2.6 : 1.4;
        const li = fd.l.map(a => R.indexOf(a)).filter(j => j >= 0), ri = fd.r.map(a => R.indexOf(a)).filter(j => j >= 0);
        const all = li.concat(ri).map(j => xs[j] + off);
        s += `<line x1="${Math.min(...all)}" y1="${y}" x2="${Math.max(...all)}" y2="${y}" stroke="${col}" stroke-width="${wdt}"/>`;
        li.forEach(j => { s += `<line x1="${xs[j] + off}" y1="44" x2="${xs[j] + off}" y2="${y}" stroke="${col}" stroke-width="${wdt}"/><circle cx="${xs[j] + off}" cy="${y}" r="3.5" fill="${col}"/>`; });
        ri.forEach(j => { s += `<line x1="${xs[j] + off}" y1="${y}" x2="${xs[j] + off}" y2="50" stroke="${col}" stroke-width="${wdt}"/><path d="M${xs[j] + off - 5},52 L${xs[j] + off},44 L${xs[j] + off + 5},52Z" fill="${col}"/>`; });
      });
      R.forEach((a, j) => {
        const inCl = (hi.cl || []).includes(a), base = (hi.base || []).includes(a), key = (hi.key || []).includes(a);
        const fill = base ? VCS.rgba(th.tp, 0.35) : inCl ? VCS.rgba('#16a34a', 0.22) : 'var(--surface-2)';
        s += `<rect x="${xs[j] - ws[j] / 2}" y="8" width="${ws[j]}" height="36" rx="7" fill="${fill}" stroke="${base ? th.tp : inCl ? '#16a34a' : 'var(--border-strong)'}" stroke-width="${base || inCl ? 2.4 : 1.2}"/><text x="${xs[j]}" y="31" text-anchor="middle" font-size="13" font-weight="${key ? 800 : 600}" text-decoration="${key ? 'underline' : 'none'}" style="fill:var(--text)">${a}</text>`;
      });
      box.innerHTML = s + '</svg>';
      panel.innerHTML = f.html || '';
    }
    kit.caption('Relation');
    const pb = {};
    Object.entries(F.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { setPreset(id); err.textContent = ''; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), false); }); });
    pb.enrol.classList.add('on');
    kit.caption('Decompose by');
    const mb = {};
    [['bcnf', 'BCNF decomposition'], ['3nf', '3NF synthesis']].forEach(([m, l]) => { mb[m] = kit.button(l, () => { mode = m; Object.values(mb).forEach(b => b.classList.toggle('on', b === mb[m])); kit.setFrames(build(), true); }); });
    mb.bcnf.classList.add('on');
    kit.button('⚙ Analyse mine', () => {
      const r = F.parseAttrs(inR.value), p = F.parseFDs(ta.value);
      const unknown = [...new Set(p.fds.flatMap(f => f.l.concat(f.r)).filter(a => !r.includes(a)))];
      if (r.length < 2 || r.length > 12) { err.textContent = '⚠ give between 2 and 12 attributes'; return; }
      if (p.errs.length) { err.textContent = '⚠ ' + p.errs[0]; return; }
      if (unknown.length) { err.textContent = `⚠ not in the attribute list: ${unknown.join(', ')}`; return; }
      if (!p.fds.length) { err.textContent = '⚠ add at least one FD'; return; }
      R = r; FD = p.fds; note = 'Your relation.'; err.textContent = `✔ ${r.length} attributes, ${p.fds.length} FDs`;
      Object.values(pb).forEach(b => b.classList.remove('on')); kit.setFrames(build(), false);
    }, 'btn-primary');
    return { frames: build(), render };
  });
})();
