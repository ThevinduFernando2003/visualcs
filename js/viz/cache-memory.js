/* VisualCS simulation — cache access trace: address split, set lookup, LRU replacement and 3C miss classification */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cache-memory', function (kit) {
    const C = VCS.cache;
    const addrBar = kit.h('div', { class: 'ca-addr' }); kit.stage.appendChild(addrBar);
    const split = kit.h('div', { class: 'ca-split' }); kit.stage.appendChild(split);
    const tbl = kit.h('div', {}), side = kit.h('div', {}); split.append(tbl, side);
    const ed = kit.h('div', { class: 'asm-ed' }, '<label class="sim-cap" for="ca-src">Byte addresses (hex or decimal, comma/space separated; 12-bit: 0x000–0xFFF)</label><textarea id="ca-src" rows="2" spellcheck="false"></textarea><div class="asm-err" role="status"></div>');
    kit.below.appendChild(ed);
    const ta = ed.querySelector('textarea'), err = ed.querySelector('.asm-err');
    let addrs = C.presets.pingpong.addrs, ways = 1, policy = 'LRU', R, note = C.presets.pingpong.note;
    const hx = a => '0x' + a.toString(16).padStart(3, '0');
    const fmtList = a => a.map(hx).join(', ');
    ta.value = fmtList(addrs);
    function build() {
      R = C.simulate(addrs, { ways, policy });
      const fr = [{ s: 0, t: `${ways === 8 ? 'Fully associative' : ways === 1 ? 'Direct-mapped' : ways + '-way set-associative'} · ${R.sets} set(s) × ${ways} way(s) · ${policy}`, x: `${note} Address = tag (${R.tb} bits) | index (${R.ib} bits) | offset (${R.ob} bits). All lines start invalid.`, k: -1 }];
      R.trace.forEach((t, k) => {
        const msg = t.hit ? `Tag ${t.tag} found in set ${t.idx}, way ${t.way}: <b>HIT</b>. ${policy === 'LRU' ? 'It becomes the most recently used line.' : ''}`
          : `No valid line in set ${t.idx} has tag ${t.tag}: <b>MISS (${t.type})</b>${t.type === 'compulsory' ? ' — first time this block is touched' : t.type === 'conflict' ? ' — a fully associative cache of the same size would have hit' : ' — even a fully associative cache would miss: the working set is too big'}. Fetch block ${t.blk} (bytes ${hx(t.blk * 16)}–${hx(t.blk * 16 + 15)}) into way ${t.way}${t.victim ? `, evicting block ${t.victim.blk} (${policy} victim)` : ''}.`;
        fr.push({ s: t.hit ? 3 : t.victim ? 5 : 4, t: `Access ${k + 1}: ${hx(t.a)} → set ${t.idx}`, x: msg, k });
      });
      const s = R.stats;
      fr.push({ s: 3, t: 'Results', x: `${s.hits} hits, ${s.misses} misses (compulsory ${s.compulsory}, capacity ${s.capacity}, conflict ${s.conflict}). Hit rate ${Math.round(s.hits / addrs.length * 100)}%. AMAT (1-cycle hit, 50-cycle penalty) = 1 + ${VCS.fmt(s.misses / addrs.length, 3)} × 50 = <b>${VCS.fmt(C.amat(1, s.misses / addrs.length, 50), 2)}</b> cycles.`, k: R.trace.length - 1, end: true });
      return fr;
    }
    function draw(i, f) {
      const t = f.k >= 0 ? R.trace[f.k] : null;
      if (t) {
        const tb = t.tag.toString(2).padStart(R.tb, '0'), ib = R.ib ? t.idx.toString(2).padStart(R.ib, '0') : '', ob = t.off.toString(2).padStart(R.ob, '0');
        addrBar.innerHTML = `<span class="ca-a">${hx(t.a)}</span> = <span class="ca-f k-i"><small>tag</small>${tb}</span>${ib ? `<span class="ca-f k-r"><small>index</small>${ib}</span>` : ''}<span class="ca-f k-d"><small>offset</small>${ob}</span> <span class="ca-res ${f.end ? '' : t.hit ? 'hit' : 'miss'}">${f.end ? '' : t.hit ? 'HIT' : 'MISS · ' + t.type}</span>`;
      } else addrBar.innerHTML = `<span class="faint">tag ${R.tb} bits | index ${R.ib} bits | offset ${R.ob} bits</span>`;
      const sets = t ? t.sets : Array.from({ length: R.sets }, () => Array.from({ length: ways }, () => ({ v: 0 })));
      const order = set => set.map((l, k) => [k, policy === 'FIFO' ? l.ins : l.t]).filter(x => sets && set[x[0]].v).sort((a, b) => a[1] - b[1]).map(x => x[0]);
      tbl.innerHTML = `<div class="sim-cap">Cache: ${R.sets} set(s) × ${ways} way(s), 16-byte blocks</div><table class="data ca-t"><thead><tr><th>set</th>${Array.from({ length: ways }, (_, w) => `<th>way ${w}</th>`).join('')}</tr></thead><tbody>${sets.map((set, si) => {
        const ord = order(set);
        return `<tr class="${t && !f.end && si === t.idx ? 'sel' : ''}"><td><b>${si}</b></td>${set.map((l, w) => { const cur = t && !f.end && si === t.idx && w === t.way; return `<td class="${cur ? (t.hit ? 'hit' : 'miss') : ''}">${l.v ? `<div class="ca-l"><span>tag ${l.tag}</span><small>blk ${l.tag * R.sets + si} · ${hx((l.tag * R.sets + si) * 16)}</small>${ways > 1 ? `<i>${policy === 'LRU' ? 'age' : 'in'} ${ord.length - ord.indexOf(w)}</i>` : ''}</div>` : '<span class="faint">invalid</span>'}</td>`; }).join('')}</tr>`;
      }).join('')}</tbody></table>`;
      const upto = t ? f.k + 1 : 0, s = t ? t.stats : { hits: 0, misses: 0, compulsory: 0, capacity: 0, conflict: 0 };
      side.innerHTML = `<div class="sim-cap">Access log</div><div class="ca-log">${R.trace.slice(0, upto).map((x, k) => `<span class="${x.hit ? 'h' : 'm'} ${k === f.k && !f.end ? 'now' : ''}" title="${hx(x.a)} ${x.hit ? 'hit' : x.type}">${x.hit ? 'H' : { compulsory: 'C', capacity: 'P', conflict: 'X' }[x.type]}</span>`).join('')}</div>
        <div class="ca-stats"><div><b>${s.hits}</b> hits</div><div><b>${s.misses}</b> misses</div><div>compulsory <b>${s.compulsory}</b></div><div>capacity <b>${s.capacity}</b></div><div>conflict <b>${s.conflict}</b></div><div>AMAT <b>${upto ? VCS.fmt(C.amat(1, s.misses / upto, 50), 1) : '–'}</b></div></div><p class="faint">H = hit · C = compulsory · P = capacity · X = conflict miss</p>`;
    }
    kit.caption('Pattern');
    const pb = {};
    Object.entries(C.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { addrs = p.addrs; note = p.note; ta.value = fmtList(addrs); Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), false); }); });
    pb.pingpong.classList.add('on');
    kit.caption('Associativity');
    const wb = {};
    [[1, 'Direct-mapped'], [2, '2-way'], [4, '4-way'], [8, 'Fully assoc.']].forEach(([w, l]) => { wb[w] = kit.button(l, () => { ways = w; Object.values(wb).forEach(b => b.classList.toggle('on', b === wb[w])); kit.setFrames(build(), false); }); });
    wb[1].classList.add('on');
    const polB = kit.button('Policy: LRU', () => { policy = policy === 'LRU' ? 'FIFO' : 'LRU'; polB.textContent = 'Policy: ' + policy; kit.setFrames(build(), true); });
    kit.button('⚙ Run my addresses', () => {
      const a = ta.value.split(/[\s,]+/).filter(Boolean).map(x => (x.toLowerCase().startsWith('0x') ? parseInt(x, 16) : parseInt(x, 10)));
      if (!a.length || a.some(x => isNaN(x) || x < 0 || x > 0xfff)) { err.textContent = '⚠ addresses must be numbers between 0 and 0xFFF'; return; }
      err.textContent = `✔ ${a.length} addresses`; addrs = a.slice(0, 80); note = 'Your access pattern.'; Object.values(pb).forEach(b => b.classList.remove('on')); kit.setFrames(build(), false);
    }, 'btn-primary');
    return { frames: build(), render: draw };
  });
})();
