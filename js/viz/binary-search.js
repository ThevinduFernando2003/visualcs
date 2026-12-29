/* VisualCS simulation — binary search: lo/mid/hi on 11 sorted numbers finding 72, an absent 40 and its insertion point, lower and upper bounds of a repeated value, and binary search on the answer packing 8 parcels into trips, with the trips-versus-capacity staircase (slider: trips allowed), from VCS.tq */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('binary-search', function (kit) {
    const Q = VCS.tq, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Binary search');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const A = Q.SORTED, D = Q.DUPES, W = Q.PARCELS;
    let days = 3;
    function cells(ctx, th, a, y, o) {
      const w = Math.min(80, 880 / a.length);
      a.forEach((v, i) => { const x = 60 + i * w, inR = i >= o.lo && i <= o.hi, c = i === o.mid ? AMBER : o.hit === i ? GREEN : inR ? BLUE : null; ctx.fillStyle = c ? VCS.rgba(c, inR || i === o.hit ? 0.3 : 0.1) : VCS.rgba('#94a3b8', 0.08); ctx.fillRect(x, y, w - 6, 50); ctx.strokeStyle = c || VCS.rgba('#94a3b8', 0.5); ctx.lineWidth = c ? 2 : 1; ctx.strokeRect(x, y, w - 6, 50); plot.label(ctx, String(v), x + (w - 6) / 2, y + 32, { size: 18, weight: 800, align: 'center', color: inR || i === o.hit ? th.text : th.muted }); plot.label(ctx, String(i), x + (w - 6) / 2, y + 68, { size: 11, mono: true, align: 'center', color: th.muted }); });
      const mk = (i, t, c, dy) => { if (i < 0 || i > a.length) return; const x = 60 + i * w + (w - 6) / 2; plot.label(ctx, t, x, y - 14 - dy, { size: 13, weight: 800, align: 'center', color: c }); };
      if (o.lo <= o.hi || o.ins != null) { mk(o.lo, 'lo', BLUE, 0); mk(o.hi, 'hi', PURPLE, o.hi === o.lo ? 16 : 0); }
      if (o.mid != null) mk(o.mid, 'mid', AMBER, o.mid === o.lo || o.mid === o.hi ? 32 : 0);
      if (o.ins != null) { const x = 60 + o.ins * w - 3; plot.line(ctx, [[x, y - 6], [x, y + 56]], GREEN, 4); plot.label(ctx, 'insert here', x, y + 92, { size: 13, weight: 800, align: 'center', color: GREEN }); }
    }
    /* half-open lower/upper bound with a trace */
    const bound = (a, x, strict) => { let lo = 0, hi = a.length; const tr = []; while (lo < hi) { const mid = (lo + hi) >> 1, go = strict ? a[mid] <= x : a[mid] < x; tr.push([lo, hi, mid, go]); if (go) lo = mid + 1; else hi = mid; } tr.push([lo, lo, null, null]); return tr; };
    function build() {
      const f = [], hit = Q.bsearch(A, 72), miss = Q.bsearch(A, 40), mc = Q.minCapacity(W, days);
      f.push({ s: 0, kind: 'arr', a: A, o: { lo: 0, hi: A.length - 1 }, t: `search 72 in 11 sorted numbers: lo = 0, hi = 10 — if 72 is here, it is between them`, x: 'The invariant: the target, if present, lies in [lo, hi].' });
      hit.trace.forEach(([lo, hi, mid, v], j) => f.push({ s: 1, kind: 'arr', a: A, o: { lo, hi, mid, hit: v === 72 ? mid : null }, t: `probe ${j + 1}: mid = ${lo} + ⌊(${hi} − ${lo})/2⌋ = ${mid} → a[${mid}] = ${v}` + (v === 72 ? ' = 72: found' : v < 72 ? ' < 72 → lo = ' + (mid + 1) : ' > 72 → hi = ' + (mid - 1)), x: 'Each probe halves the range.' }));
      miss.trace.forEach(([lo, hi, mid, v], j) => f.push({ s: 2, kind: 'arr', a: A, o: { lo, hi, mid }, t: `search 40, probe ${j + 1}: a[${mid}] = ${v} ${v < 40 ? '< 40 → right' : '> 40 → left'}`, x: 'A missing value is detected when the range becomes empty.' }));
      f.push({ s: 2, kind: 'arr', a: A, o: { lo: miss.insert, hi: miss.insert - 1, ins: miss.insert }, t: `range empty (lo = ${miss.insert} > hi = ${miss.insert - 1}): 40 is absent; inserting at index ${miss.insert} keeps the array sorted`, x: 'lo always ends at the insertion point.' });
      [['lower', false], ['upper', true]].forEach(([nm, st]) => bound(D, 3, st).forEach(([lo, hi, mid, go], j, tr) => f.push({ s: 3, kind: 'arr', a: D, o: mid == null ? { lo, hi: lo, hit: lo } : { lo, hi: hi - 1, mid }, t: mid == null ? `${nm} bound of 3 = ${lo}` + (nm === 'upper' ? ` → 3 appears ${lo - Q.lowerBound(D, 3).i} times (indices ${Q.lowerBound(D, 3).i}–${lo - 1})` : '') : `${nm} bound: [${lo}, ${hi}) mid ${mid}: a[${mid}] = ${D[mid]} ${st ? '≤' : '<'} 3? ${go ? 'yes → lo = ' + (mid + 1) : 'no → hi = ' + mid}`, x: 'Half-open search for the first index where the test becomes true.' })));
      mc.trace.forEach(([lo, hi, mid, t, ok]) => f.push({ s: 4, kind: 'pack', cap: mid, lo, hi, ok, t: `capacities [${lo}, ${hi}]: try ${mid} → ${t} trip${t > 1 ? 's' : ''} ${ok ? '≤ ' + days + ' ✓ → hi = ' + mid : '> ' + days + ' ✗ → lo = ' + (mid + 1)}`, x: 'More capacity never needs more trips, so the test is monotone.' }));
      f.push({ s: 5, kind: 'stair', mc, t: `smallest capacity for ${days} trip${days > 1 ? 's' : ''}: ${mc.cap} (${Q.tripsNeeded(W, mc.cap)} trips)` + (mc.cap > Math.max(...W) ? `; ${mc.cap - 1} needs ${Q.tripsNeeded(W, mc.cap - 1)}` : ' — the heaviest parcel sets the floor') + ` · ${mc.trace.length} tests instead of ${W.reduce((s, x) => s + x, 0) - Math.max(...W) + 1}`, x: 'Binary search on the answer: O(n log range) instead of O(n · range).', end: true });
      return f;
    }
    function pack(cap) { const trips = []; let cur = []; W.forEach(x => { if (cur.reduce((s, y) => s + y, 0) + x > cap) { trips.push(cur); cur = []; } cur.push(x); }); trips.push(cur); return trips; }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'arr') { cells(ctx, th, fr.a, 150, fr.o); head.innerHTML = `<span class="ht-pill">${['RANGE', 'FIND 72', 'FIND 40', 'BOUNDS'][fr.s]}</span><span class="ht-pill b">${fr.o.lo <= fr.o.hi ? (fr.o.hi - fr.o.lo + 1) + ' left' : 'empty'}</span>`; }
      else if (fr.kind === 'pack') {
        const trips = pack(fr.cap), sc = 600 / Math.max(fr.cap, 45);
        plot.label(ctx, `capacity ${fr.cap}: parcels [${W.join(', ')}] loaded in order`, 60, 40, { size: 14, weight: 800, color: th.text });
        const rh = Math.min(60, 350 / trips.length); trips.forEach((tr, k) => { const y = 70 + k * rh; ctx.strokeStyle = th.muted; ctx.strokeRect(120, y, fr.cap * sc, rh - 16); plot.label(ctx, `trip ${k + 1}`, 110, y + (rh - 16) / 2 + 5, { size: 13, align: 'right', weight: 700, color: k < days ? th.text : RED }); let x = 120; tr.forEach(p => { ctx.fillStyle = VCS.rgba(k < days ? BLUE : RED, 0.4); ctx.fillRect(x + 1, y + 3, p * sc - 2, rh - 22); plot.label(ctx, String(p), x + p * sc / 2, y + (rh - 16) / 2 + 5, { size: 13, weight: 800, align: 'center', color: th.text }); x += p * sc; }); });
        head.innerHTML = `<span class="ht-pill">SEARCH ON THE ANSWER</span><span class="ht-pill ${fr.ok ? 'g' : 'r'}">${trips.length} trips</span>`;
      } else {
        const lo = Math.max(...W), hi = W.reduce((s, x) => s + x, 0), X = c => 80 + (c - lo) * (840 / (hi - lo)), Y = t => 380 - t * 38;
        for (let c = lo; c <= hi; c++) { const t = Q.tripsNeeded(W, c), ok = t <= days; ctx.fillStyle = VCS.rgba(ok ? GREEN : RED, c === fr.mc.cap ? 0.9 : 0.4); ctx.fillRect(X(c) - 9, Y(t), 18, 380 - Y(t)); }
        plot.line(ctx, [[70, Y(days)], [940, Y(days)]], AMBER, 2, [6, 5]); plot.label(ctx, `${days} trips allowed`, 940, Y(days) - 8, { size: 12, weight: 800, align: 'right', color: AMBER });
        [lo, fr.mc.cap, hi].forEach(c => plot.label(ctx, String(c), X(c), 400, { size: 12, mono: true, align: 'center', color: c === fr.mc.cap ? GREEN : th.muted }));
        plot.label(ctx, 'trips needed for each capacity (green = within limit)', 80, 40, { size: 13, weight: 800, color: th.text });
        head.innerHTML = `<span class="ht-pill">ANSWER</span><span class="ht-pill g">capacity ${fr.mc.cap}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'trips allowed', 1, 8, 1, days, v => { days = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
