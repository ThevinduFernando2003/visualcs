/* VisualCS simulation — K-map minimisation: truth table → K-map → prime implicants → cover → SOP → test */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('combinational-logic', function (kit) {
    const Lg = VCS.logic, G = Lg.gray, b = Lg.bits;
    const split = kit.h('div', { class: 'sim-split' });
    const lw = kit.h('div', {}, '<div class="sim-cap">Karnaugh map (rows AB, columns CD) · click a cell: 0 → 1 → X</div>');
    const rw = kit.h('div', {});
    split.append(lw, rw); kit.stage.appendChild(split);
    const mapBox = kit.h('div', { class: 'kmap-wrap' }); lw.appendChild(mapBox);
    const side = kit.h('div', {}); rw.appendChild(side);
    let preset = 'seg', ones = Lg.presets.seg.ones.slice(), dc = [], R, inp = 5;
    const cols = ['#2563eb', '#dc2626', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d'];

    function build() {
      R = Lg.qm(ones, 4, dc);
      const fr = [
        { s: 0, t: 'Specify: the truth table', x: `F = 1 for minterms ${ones.join(', ') || 'none'}${dc.length ? `; don’t-care for ${dc.join(', ')}` : ''}. Canonical SOP would need ${ones.length} AND terms of 4 literals.`, v: 0 },
        { s: 1, t: 'Fill the K-map in Gray-code order', x: 'Rows are AB = 00, 01, 11, 10 and columns CD = 00, 01, 11, 10, so every pair of neighbouring cells — including across the edges — differs in exactly one variable.', v: 1 },
        { s: 2, t: `Find every prime implicant (${R.primes.length})`, x: 'Each prime is a largest possible rectangle of 1s/Xs with 1, 2, 4 or 8 cells. Dashed outlines show all of them; not all are needed.', v: 2 }
      ];
      R.chosen.forEach((p, k) => fr.push({ s: 3, t: `${p.why === 'essential' ? 'Essential' : 'Extra'} group ${k + 1}: ${p.term}`, x: p.why === 'essential' ? `This is the <b>only</b> prime that covers m${p.covers.find(m => ones.includes(m) && R.primes.filter(q => q.covers.includes(m)).length === 1)}, so it must be in the answer. It covers m(${p.covers.join(', ')}); the variables that change inside the group cancel, leaving <b>${p.term}</b>.` : `Some 1s are still uncovered, so add the prime covering most of them: <b>${p.term}</b> = m(${p.covers.join(', ')}).`, v: 3, g: k }));
      fr.push({ s: 4, t: 'Minimal sum of products', x: `F = <b>${R.expr}</b>: ${R.chosen.length} terms, ${Lg.literals(R.chosen)} literals (vs ${ones.length * 4} canonical).${preset === 'parity' ? ' No two 1s are adjacent — the K-map cannot help; XOR gates implement parity in 3 gates.' : ''}`, v: 4 });
      fr.push({ s: 5, t: 'Test the circuit', x: 'Flip switches A–D. The highlighted cell is the current input; the lit terms are the AND gates that output 1. The OR output must match the truth table for every input.', v: 5 });
      return fr;
    }
    const cellOf = m => ({ r: G.indexOf(m >> 2), c: G.indexOf(m & 3) });
    const val = m => (ones.includes(m) ? '1' : dc.includes(m) ? 'X' : '0');

    function draw(i, f) {
      const upto = f.v >= 4 ? R.chosen.length : f.v === 3 ? f.g + 1 : 0;
      let h = '<table class="kmap" role="grid" aria-label="Karnaugh map"><thead><tr><th class="corner">AB\\CD</th>' + G.map(c => `<th>${b(c, 2)}</th>`).join('') + '</tr></thead><tbody>';
      G.forEach(r => {
        h += `<tr><th>${b(r, 2)}</th>`;
        G.forEach(c => {
          const m = (r << 2) | c, v = val(m);
          const groups = R.chosen.slice(0, upto).map((p, k) => (p.covers.includes(m) ? k : -1)).filter(k => k >= 0);
          const cur = f.v === 3 && R.chosen[f.g].covers.includes(m);
          const primeHit = f.v === 2 && R.primes.some(p => p.covers.includes(m));
          const isInput = f.v === 5 && m === inp;
          const sh = [];
          if (cur) sh.push(`inset 0 0 0 4px ${cols[f.g % cols.length]}`);
          if (primeHit && v !== '0') sh.push('inset 0 0 0 2px var(--muted)');
          if (isInput) sh.push('0 0 0 3px var(--text)');
          h += `<td data-m="${m}" class="v${v} ${f.v >= 1 ? '' : 'blank'} ${isInput ? 'inp' : ''}" style="${sh.length ? 'box-shadow:' + sh.join(',') : ''}" title="m${m} = ${b(m, 4)}"><span class="mv">${f.v >= 1 ? v : ''}</span><span class="mi">m${m}</span><span class="gb">${groups.map(k => `<i style="background:${cols[k % cols.length]}"></i>`).join('')}</span></td>`;
        });
        h += '</tr>';
      });
      mapBox.innerHTML = h + '</tbody></table>';
      // right panel
      if (f.v === 0) {
        side.innerHTML = `<div class="sim-cap">Truth table — ${Lg.presets[preset] ? Lg.presets[preset].name : 'custom function'}</div><div class="table-wrap tt-wrap"><table class="data tt"><thead><tr><th>m</th><th>A B C D</th><th>F</th></tr></thead><tbody>${Array.from({ length: 16 }, (_, m) => `<tr class="${val(m) === '1' ? 'hl' : ''}"><td>${m}</td><td><code>${b(m, 4).split('').join(' ')}</code></td><td><b>${val(m)}</b></td></tr>`).join('')}</tbody></table></div>`;
      } else if (f.v <= 2) {
        side.innerHTML = `<div class="sim-cap">${f.v === 1 ? 'Adjacency' : 'All prime implicants'}</div>` + (f.v === 1 ? '<p>Cell m5 (0101) neighbours m1, m4, m7 and m13 — each differs in one bit. Corners m0, m2, m8, m10 are mutual neighbours through wrap-around.</p><p class="faint">Gray code: 00 → 01 → 11 → 10 changes one bit per step, unlike binary 01 → 10.</p>' : `<ul class="mb-0">${R.primes.map(p => `<li><b>${p.term}</b> — m(${p.covers.join(', ')}) ${R.essential.includes(p) ? '<span class="tag">essential</span>' : ''}</li>`).join('')}</ul>`);
      } else if (f.v <= 4) {
        side.innerHTML = `<div class="sim-cap">Cover so far</div><div class="calc">${R.chosen.slice(0, upto).map((p, k) => `<span style="color:${cols[k % cols.length]}">■</span> ${p.term.padEnd(8)} m(${p.covers.join(',')})`).join('\n')}</div>${f.v === 4 ? `<div class="result-box">F = <b>${R.expr}</b></div>` : ''}`;
      } else {
        const out = Lg.evalTerms(R.chosen, inp, 4), want = val(inp);
        side.innerHTML = `<div class="sim-cap">Switches → AND gates → OR</div><div class="sw-row">${'ABCD'.split('').map((n, k) => `<button class="btn sw ${(inp >> (3 - k)) & 1 ? 'on' : ''}" data-b="${3 - k}" aria-pressed="${!!((inp >> (3 - k)) & 1)}">${n} = ${(inp >> (3 - k)) & 1}</button>`).join('')}</div>
          <ul class="terms">${R.chosen.map((p, k) => { const on = ((inp ^ p.value) & ~p.mask & 15) === 0; return `<li class="${on ? 'on' : ''}"><span style="color:${cols[k % cols.length]}">■</span> ${p.term} = <b>${on ? 1 : 0}</b></li>`; }).join('')}</ul>
          <div class="result-box">OR output F = <b>${out}</b> <span class="led ${out ? 'lit' : ''}" aria-hidden="true"></span> · truth table says <b>${want}</b> ${want === 'X' ? '(don’t care)' : out === +want ? '✔ match' : '✘ mismatch'}</div>`;
        side.querySelectorAll('.sw').forEach(btn => btn.onclick = () => { inp ^= 1 << +btn.dataset.b; kit.rerender(); });
      }
    }
    mapBox.addEventListener('click', e => {
      const td = e.target.closest('td[data-m]'); if (!td) return;
      const m = +td.dataset.m;
      if (kit.stepper.i === kit.stepper.frames.length - 1) { inp = m; kit.rerender(); return; }
      if (ones.includes(m)) { ones = ones.filter(x => x !== m); dc.push(m); } else if (dc.includes(m)) dc = dc.filter(x => x !== m); else ones.push(m);
      ones.sort((a, c) => a - c); dc.sort((a, c) => a - c); preset = 'custom';
      Object.values(pb).forEach(x => x.classList.remove('on'));
      kit.setFrames(build(), true);
    });
    kit.caption('Function');
    const pb = {};
    Object.entries(Lg.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { preset = id; ones = p.ones.slice(); dc = p.dc.slice(); Object.values(pb).forEach(x => x.classList.toggle('on', x === pb[id])); kit.setFrames(build(), true); }); });
    pb.seg.classList.add('on');
    kit.button('🧹 Clear', () => { ones = []; dc = []; preset = 'custom'; Object.values(pb).forEach(x => x.classList.remove('on')); kit.setFrames(build(), true); kit.goTo(1); });
    return { frames: build(), render: draw };
  });
})();
