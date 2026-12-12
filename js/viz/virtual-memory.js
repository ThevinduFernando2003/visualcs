/* VisualCS simulation — page replacement grid (FIFO / LRU / OPT / Clock) with a faults-vs-frames plot, and TLB + page-table translation */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('virtual-memory', function (kit) {
    const V = VCS.vm;
    const top = kit.h('div', { class: 'ca-addr' }); kit.stage.appendChild(top);
    const main = kit.h('div', { class: 'vm-main' }); kit.stage.appendChild(main);
    const side = kit.h('div', { class: 'vm-side' }); kit.stage.appendChild(side);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const ed = kit.h('div', { class: 'asm-ed' }, '<label class="sim-cap" for="vm-src">Reference string (page numbers 0–99, up to 30)</label><textarea id="vm-src" rows="2" spellcheck="false"></textarea><div class="asm-err" role="status"></div>');
    kit.below.appendChild(ed);
    const ta = ed.querySelector('textarea'), err = ed.querySelector('.asm-err');
    let mode = 'rep', refs = V.presets.text.refs, n = 3, alg = 'FIFO', R, M, frSlider;
    ta.value = refs.join(' ');
    function build() {
      if (mode === 'rep') {
        R = V.replace(refs, n, alg);
        const fr = [{ s: 4, t: `${V.ALGS[alg]} with ${n} frames`, x: `${refs.length} page references. All frames start empty, so the first ${Math.min(n, new Set(refs).size)} distinct pages are compulsory faults.`, k: -1 }];
        R.steps.forEach((s, k) => fr.push({ s: s.hit ? 2 : s.victim === null ? 3 : 4, t: `Ref ${k + 1}: page ${s.p} — ${s.hit ? 'hit' : 'FAULT'}`, x: s.hit ? `Page ${s.p} is already in frame ${s.slot}.${alg === 'CLOCK' ? ' Its reference bit is set to 1.' : alg === 'LRU' ? ' It becomes the most recently used.' : ''}` : s.victim === null ? `Page ${s.p} is not resident; a free frame (${s.slot}) takes it.` : `Page ${s.p} is not resident and memory is full. ${V.ALGS[alg]} evicts <b>page ${s.victim}</b> from frame ${s.slot}: ${s.why}.`, k }));
        fr.push({ s: 4, t: `${R.faults} faults, ${R.hits} hits`, x: `Fault rate ${Math.round(R.faults / refs.length * 100)}%. The chart compares every algorithm on this string for 1–7 frames${V.curve(refs, 'FIFO', 7).some((f, i, a) => i && f > a[i - 1]) ? ' — notice FIFO’s curve goes <b>up</b> somewhere: Belady’s anomaly' : ''}.`, k: R.steps.length - 1, end: true });
        return fr;
      }
      M = V.mmu(V.addrs);
      const fr = [{ s: 0, t: 'Paged MMU', x: '16-bit virtual addresses, 4 KB pages → 4-bit page number + 12-bit offset. 8 physical frames; pages 0, 1, 3, 4, 7, 9 are resident. The TLB holds 2 translations (LRU). Times: TLB 10 ns, memory 100 ns, page fault 8 ms.', k: -1 }];
      M.out.forEach((e, k) => {
        const h = x => '0x' + x.toString(16).toUpperCase();
        fr.push({ s: 0, t: `${h(e.a)} → page ${e.page}, offset ${h(e.off)}`, x: `Split the address: top 4 bits = page ${e.page}, low 12 bits = offset ${h(e.off)}.`, k, ph: 0 });
        fr.push({ s: e.tlbHit ? 1 : e.fault ? 3 : 2, t: e.tlbHit ? `TLB hit: page ${e.page} → frame ${e.frame}` : e.fault ? `Page fault on page ${e.page}` : `TLB miss → page table: frame ${e.frame}`, x: e.tlbHit ? 'The translation is cached, so no page-table access is needed.' : e.fault ? `The TLB misses and the page-table entry is invalid: the OS ${e.victim !== null ? `evicts page ${e.victim} (least recently used) from frame ${e.frame}` : `uses free frame ${e.frame}`}, reads page ${e.page} from disk (~8 ms), updates the table and the TLB${e.tlbEvict != null ? ` (dropping page ${e.tlbEvict} from the TLB)` : ''}.` : `One extra memory access reads the page-table entry (valid, frame ${e.frame}); the translation is added to the TLB${e.tlbEvict != null ? `, evicting page ${e.tlbEvict}` : ''}.`, k, ph: 1 });
        fr.push({ s: 5, t: `Physical ${h(e.pa)} · ${e.ns >= 1e6 ? VCS.fmt(e.ns / 1e6, 1) + ' ms' : e.ns + ' ns'}`, x: `Physical address = frame ${e.frame} × 4096 + ${h(e.off)} = <b>${h(e.pa)}</b>. This access cost ${e.ns >= 1e6 ? 'about 8 ms — the page fault dominates everything' : e.ns + ' ns' + (e.tlbHit ? ' (TLB + data)' : ' (TLB + page table + data)')}.`, k, ph: 2, end: k === M.out.length - 1 });
      });
      return fr;
    }
    function renderRep(f) {
      const upto = f.k, cur = f.k >= 0 ? R.steps[f.k] : null;
      top.innerHTML = cur ? `<span class="ca-a">page ${cur.p}</span> <span class="ca-res ${cur.hit ? 'hit' : 'miss'}">${cur.hit ? 'HIT' : 'FAULT'}</span>${cur.victim !== null ? ` <span class="faint">evicted page ${cur.victim}</span>` : ''}` : `<span class="faint">${V.ALGS[alg]} · ${n} frames</span>`;
      main.innerHTML = `<div class="vm-grid-wrap"><table class="data vm-grid"><thead><tr><th>ref</th>${refs.map((p, k) => `<th class="${k === upto ? 'now' : ''}">${p}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: n }, (_, r) => `<tr><th>F${r}${alg === 'CLOCK' && cur && cur.hand === r ? ' ⟲' : ''}</th>${R.steps.map((s, k) => { if (k > upto) return '<td></td>'; const v = s.frames[r]; const changed = !s.hit && s.slot === r; return `<td class="${changed ? 'in' : ''} ${s.hit && s.slot === r ? 'hitc' : ''} ${k === upto ? 'now' : ''}">${v === null ? '' : v}${alg === 'CLOCK' && v !== null && k === upto ? `<sup>${s.rbit[r]}</sup>` : ''}</td>`; }).join('')}</tr>`).join('')}<tr class="vm-f"><th>fault</th>${R.steps.map((s, k) => `<td>${k <= upto ? (s.hit ? '' : '●') : ''}</td>`).join('')}</tr></tbody></table></div>`;
      const max = 7, algs = Object.keys(V.ALGS), cols = { FIFO: '#dc2626', LRU: '#2563eb', OPT: '#16a34a', CLOCK: '#d97706' };
      side.innerHTML = '';
      const host = kit.h('div', { class: 'vm-chart' }); side.appendChild(host);
      const C = VCS.plot.canvas(host, 460, 230, 'Faults versus number of frames for each algorithm');
      const curves = Object.fromEntries(algs.map(a => [a, V.curve(refs, a, max)]));
      const yMax = Math.ceil(Math.max(...Object.values(curves).flat()) / 4) * 4;
      const ax = VCS.plot.axes(C.ctx, { x: 46, y: 14, w: 300, h: 176 }, [1, max], [0, yMax], { xlabel: 'frames', ylabel: 'faults', xticks: max - 1, yticks: 4 });
      algs.forEach(a => { VCS.plot.line(C.ctx, curves[a].map((v, k) => [ax.X(k + 1), ax.Y(v)]), cols[a], a === alg ? 3 : 1.6, a === alg ? null : [5, 4]); curves[a].forEach((v, k) => VCS.plot.point(C.ctx, ax.X(k + 1), ax.Y(v), 'circle', cols[a], a === alg ? 4 : 2.5)); });
      algs.forEach((a, k) => VCS.plot.label(C.ctx, `${a} (${curves[a][n - 1]} @ ${n})`, 360, 30 + k * 22, { color: cols[a], align: 'left', size: 12 }));
      VCS.plot.point(C.ctx, ax.X(n), ax.Y(curves[alg][n - 1]), 'circle', cols[alg], 8, { hollow: true, lw: 2.5 });
      side.style.opacity = f.end ? 1 : 0.6;
    }
    function renderMMU(f) {
      const e = f.k >= 0 ? M.out[f.k] : null, h = x => '0x' + x.toString(16).toUpperCase(), ph = f.ph == null ? -1 : f.ph;
      top.innerHTML = e ? `<span class="ca-a">${h(e.a)}</span> = <span class="ca-f k-r"><small>page</small>${e.page.toString(2).padStart(4, '0')}</span><span class="ca-f k-d"><small>offset</small>${e.off.toString(2).padStart(12, '0')}</span>${ph >= 1 ? ` <span class="ca-res ${e.tlbHit ? 'hit' : 'miss'}">${e.tlbHit ? 'TLB HIT' : e.fault ? 'PAGE FAULT' : 'TLB MISS'}</span>` : ''}${ph >= 2 ? ` → <span class="ca-f k-i"><small>frame</small>${e.frame.toString(2).padStart(3, '0')}</span><span class="ca-f k-d"><small>offset</small>${e.off.toString(2).padStart(12, '0')}</span> = <b>${h(e.pa)}</b>` : ''}` : '<span class="faint">virtual address = page (4 bits) | offset (12 bits)</span>';
      const prev = f.k > 0 ? M.out[f.k - 1] : null, show = e && ph >= 1 ? e : prev;
      const tlb = show ? show.tlb : [];
      const ptab = show ? show.pt : (() => { const base = Array.from({ length: 16 }, () => ({ v: 0, f: null })); [[0, 5], [1, 2], [3, 7], [4, 0], [7, 3], [9, 6]].forEach(([p, fr]) => { base[p] = { v: 1, f: fr }; }); return base; })();
      main.innerHTML = `<div class="vm-mmu"><div><div class="sim-cap">TLB (2 entries)</div><table class="data vm-t"><thead><tr><th>page</th><th>frame</th></tr></thead><tbody>${[0, 1].map(k => { const t = tlb[k]; return `<tr class="${e && ph >= 1 && t && t.p === e.page ? (e.tlbHit ? 'hit' : 'new') : ''}"><td>${t ? t.p : '–'}</td><td>${t ? t.f : '–'}</td></tr>`; }).join('')}</tbody></table></div>
        <div><div class="sim-cap">Page table</div><table class="data vm-t vm-pt"><thead><tr><th>page</th>${ptab.map((_, p) => `<th class="${e && p === e.page ? 'sel' : ''}">${p}</th>`).join('')}</tr></thead><tbody><tr><th>valid</th>${ptab.map((x, p) => `<td class="${e && p === e.page && ph >= 1 ? (e.fault ? 'miss' : 'hitc') : ''} ${e && e.victim === p && ph >= 1 ? 'evict' : ''}">${x.v ? 1 : 0}</td>`).join('')}</tr><tr><th>frame</th>${ptab.map(x => `<td>${x.v ? x.f : ''}</td>`).join('')}</tr></tbody></table></div></div>`;
      const frames = Array(8).fill(null); ptab.forEach((x, p) => { if (x.v) frames[x.f] = p; });
      side.style.opacity = 1;
      side.innerHTML = `<div class="sim-cap">Physical memory (8 frames × 4 KB)</div><div class="vm-frames">${frames.map((p, fno) => `<div class="${e && ph >= 2 && fno === e.frame ? 'on' : ''}"><small>frame ${fno}</small><b>${p === null ? 'free' : 'page ' + p}</b></div>`).join('')}</div><p class="faint">Access time so far: ${M.out.slice(0, f.k + (ph >= 2 ? 1 : 0)).reduce((s, x) => s + x.ns, 0) >= 1e6 ? VCS.fmt(M.out.slice(0, f.k + (ph >= 2 ? 1 : 0)).reduce((s, x) => s + x.ns, 0) / 1e6, 2) + ' ms (page faults dominate)' : M.out.slice(0, f.k + (ph >= 2 ? 1 : 0)).reduce((s, x) => s + x.ns, 0) + ' ns'}</p>`;
    }
    function render(i, f) { if (mode === 'rep') renderRep(f); else renderMMU(f); }
    kit.caption('Mode');
    const mb = {};
    const showRep = on => { ctrl.style.display = ed.style.display = on ? '' : 'none'; Object.values(pb).concat(Object.values(ab)).forEach(b => { b.style.display = on ? '' : 'none'; }); capP.style.display = capA.style.display = runB.style.display = on ? '' : 'none'; };
    [['rep', 'Page replacement'], ['mmu', 'Address translation']].forEach(([m, l]) => { mb[m] = kit.button(l, () => { mode = m; Object.values(mb).forEach(b => b.classList.toggle('on', b === mb[m])); showRep(m === 'rep'); kit.setFrames(build(), false); }); });
    mb.rep.classList.add('on');
    kit.caption('String'); const capP = kit.tools.lastChild;
    const pb = {};
    Object.entries(V.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { refs = p.refs; n = p.n; ta.value = refs.join(' '); frSlider.value = n; frSlider.nextElementSibling.textContent = n; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), false); }); });
    pb.text.classList.add('on');
    kit.caption('Algorithm'); const capA = kit.tools.lastChild;
    const ab = {};
    Object.keys(V.ALGS).forEach(a => { ab[a] = kit.button(a === 'CLOCK' ? 'Clock' : a, () => { alg = a; Object.values(ab).forEach(b => b.classList.toggle('on', b === ab[a])); kit.setFrames(build(), false); }); });
    ab.FIFO.classList.add('on');
    frSlider = kit.slider(ctrl, 'frames', 1, 7, 1, n, v => { n = v; kit.setFrames(build(), false); });
    const runB = kit.button('⚙ Run my string', () => {
      const a = ta.value.split(/[\s,]+/).filter(Boolean).map(Number);
      if (!a.length || a.length > 30 || a.some(x => !Number.isInteger(x) || x < 0 || x > 99)) { err.textContent = '⚠ give 1–30 page numbers between 0 and 99'; return; }
      refs = a; err.textContent = `✔ ${a.length} references`; Object.values(pb).forEach(b => b.classList.remove('on')); kit.setFrames(build(), false);
    }, 'btn-primary');
    return { frames: build(), render };
  });
})();
