/* VisualCS simulation — linear-time sorting: counting sort tallying keys, prefix sums and stable right-to-left placement, LSD radix sort passes into digit buckets in a chosen base, bucket sort of uniform reals, and operation counts against n log₂ n up to a million keys (sliders: key range k, radix base), from VCS.sh */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('linear-time-sorting', function (kit) {
    const S = VCS.sh, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Linear-time sorting');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    let k = 4, base = 10;
    function data() { if (k === 4) return S.CDATA.slice(); const r = S.rng(100 + k); return Array.from({ length: 12 }, () => Math.floor(r() * (k + 1))); }
    function build() {
      const f = [], a = data(), c = S.counting(a, k), cnt = Array(k + 1).fill(0);
      f.push({ s: 0, kind: 'count', a, cnt: cnt.slice(), cur: -1, t: `input: ${a.length} keys in 0..${k}; allocate ${k + 1} counters`, x: 'No comparisons: each key is used directly as an array index.' });
      a.forEach((v, i) => { cnt[v]++; f.push({ s: 0, kind: 'count', a, cnt: cnt.slice(), cur: i, t: `key a[${i}] = ${v} → C[${v}] = ${cnt[v]}`, x: 'One pass over the input: Θ(n).' }); });
      f.push({ s: 1, kind: 'prefix', a, counts: c.counts, prefix: c.prefix, t: `prefix sums: C = [${c.counts.join(', ')}] → [${c.prefix.join(', ')}]; C[v] = number of keys ≤ v`, x: 'The last copy of key v belongs at index C[v] − 1.' });
      const run = c.prefix.slice();
      c.place.forEach(p => { run[p.v]--; f.push({ s: 2, kind: 'place', a, p, C: run.slice(), t: `a[${p.i}] = ${p.v}: C[${p.v}] − 1 = ${p.pos} → out[${p.pos}] = ${p.v}`, x: 'Scanning right to left puts later equal keys in later slots: the sort is stable.' }); });
      const r = S.radix(S.RDATA, base);
      f.push({ s: 3, kind: 'radixIn', t: `radix sort, base ${base}: [${S.RDATA.join(', ')}] needs ${r.d} pass${r.d > 1 ? 'es' : ''} (largest 802 has ${r.d} base-${base} digits)`, x: 'Least significant digit first; every pass must be stable.' });
      r.passes.forEach((p, j) => f.push({ s: 3, kind: 'radix', p, j, d: r.d, t: `pass ${j + 1}: digit (x ÷ ${p.e}) mod ${base} → ${p.out.join(' ')}`, x: j === r.d - 1 ? 'After the last digit the array is sorted.' : 'Ties on this digit keep the order from the previous pass.' }));
      const b = S.bucket(S.BDATA);
      f.push({ s: 4, kind: 'bucket', b, sorted: false, t: `bucket sort: 10 reals into 10 buckets by ⌊10x⌋; sizes ${b.buckets.map(x => x.length).join(' ')}`, x: 'Uniform keys give about one item per bucket.' });
      f.push({ s: 4, kind: 'bucket', b, sorted: true, t: `sort each bucket (insertion, ${b.cmp} comparisons in all) and concatenate: ${b.out.join(' ')}`, x: 'Expected Θ(n) because E[Σ nᵢ²] = 2n − 1.' });
      const ns = [1e2, 1e3, 1e4, 1e5, 1e6], passes = Math.ceil(32 / Math.log2(base));
      f.push({ s: 5, kind: 'race', ns, passes, t: `n = 10⁶: counting (k = 100) ${(1e6 * 2 + 101).toLocaleString('en')} · radix base ${base} on 32-bit keys ${passes} passes ≈ ${(passes * (1e6 + base)).toLocaleString('en')} · n log₂ n ≈ ${Math.round(1e6 * Math.log2(1e6)).toLocaleString('en')}`, x: 'Linear sorts win once n is large and the key assumption holds.', end: true });
      return f;
    }
    function cells(ctx, th, arr, x0, y, w, opts = {}) {
      arr.forEach((v, i) => {
        const c = opts.hl && opts.hl(i) ? opts.hl(i) : null;
        ctx.fillStyle = c ? VCS.rgba(c, 0.18) : th.surface; ctx.fillRect(x0 + i * w, y, w - 4, 40);
        ctx.strokeStyle = c || th.grid; ctx.lineWidth = c ? 2.5 : 1; ctx.strokeRect(x0 + i * w, y, w - 4, 40);
        if (v !== null && v !== undefined) plot.label(ctx, String(v), x0 + i * w + (w - 4) / 2, y + 26, { size: 15, weight: 800, align: 'center', mono: true, color: c || th.text });
        if (opts.idx) plot.label(ctx, String(i), x0 + i * w + (w - 4) / 2, y + 56, { size: 10, align: 'center', color: th.muted });
      });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'count' || fr.kind === 'prefix') {
        plot.label(ctx, 'input', 30, 48, { size: 13, weight: 800, color: th.muted });
        cells(ctx, th, fr.a, 100, 20, 56, { idx: true, hl: j => j === fr.cur ? AMBER : null });
        const vals = fr.kind === 'count' ? fr.cnt : fr.counts, bw = Math.min(110, 700 / (k + 1)), mx = Math.max(4, ...vals);
        vals.forEach((v, j) => {
          const h = v / mx * 180, x = 140 + j * bw, c = fr.kind === 'count' && fr.cur >= 0 && fr.a[fr.cur] === j ? AMBER : BLUE;
          ctx.fillStyle = VCS.rgba(c, 0.5); ctx.fillRect(x, 330 - h, bw - 14, h);
          plot.label(ctx, `C[${j}] = ${v}`, x + (bw - 14) / 2, 322 - h, { size: 12, weight: 800, align: 'center', color: c });
          plot.label(ctx, String(j), x + (bw - 14) / 2, 350, { size: 12, align: 'center', color: th.muted });
          if (fr.kind === 'prefix') plot.label(ctx, `≤${j}: ${fr.prefix[j]}`, x + (bw - 14) / 2, 380, { size: 14, weight: 800, align: 'center', color: GREEN });
        });
        plot.label(ctx, fr.kind === 'count' ? 'counts' : 'counts → prefix sums (green)', 30, 420, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'count' ? 'COUNT' : 'PREFIX SUMS'}</span><span class="ht-pill b">k = ${k}</span>`;
      } else if (fr.kind === 'place') {
        plot.label(ctx, 'input', 30, 58, { size: 13, weight: 800, color: th.muted });
        cells(ctx, th, fr.a, 100, 30, 56, { idx: true, hl: j => j === fr.p.i ? AMBER : j > fr.p.i ? th.muted : null });
        plot.label(ctx, 'output', 30, 198, { size: 13, weight: 800, color: th.muted });
        cells(ctx, th, fr.p.out, 100, 170, 56, { idx: true, hl: j => j === fr.p.pos ? GREEN : null });
        plot.arrow(ctx, 100 + fr.p.i * 56 + 26, 74, 100 + fr.p.pos * 56 + 26, 166, AMBER, { w: 2.5 });
        plot.label(ctx, 'C = [' + fr.C.join(', ') + ']', 100, 290, { size: 18, weight: 800, mono: true, color: BLUE });
        plot.label(ctx, `C[${fr.p.v}] decremented to ${fr.p.pos}`, 100, 326, { size: 14, color: th.muted });
        head.innerHTML = `<span class="ht-pill">PLACE</span><span class="ht-pill g">stable</span>`;
      } else if (fr.kind === 'radixIn' || fr.kind === 'radix') {
        const src = fr.kind === 'radixIn' ? S.RDATA : fr.p.out;
        plot.label(ctx, fr.kind === 'radixIn' ? 'input' : `after pass ${fr.j + 1}`, 30, 46, { size: 13, weight: 800, color: th.muted });
        cells(ctx, th, src, 160, 18, 72, {});
        if (fr.kind === 'radix') {
          const nb = base, bw = Math.min(90, 940 / nb);
          fr.p.buckets.forEach((bk, d) => {
            const x = 30 + d * bw; plot.label(ctx, d.toString(base), x + bw / 2 - 4, 110, { size: 13, weight: 800, align: 'center', color: PURPLE });
            ctx.strokeStyle = th.grid; ctx.strokeRect(x, 120, bw - 8, 290);
            bk.forEach((v, j) => plot.label(ctx, String(v), x + bw / 2 - 4, 146 + j * 26, { size: nb > 12 ? 11 : 14, weight: 800, align: 'center', mono: true, color: BLUE }));
          });
        } else { plot.label(ctx, `digits in base ${base}: ` + S.RDATA.map(v => v.toString(base)).join('  '), 160, 130, { size: 16, weight: 700, mono: true, color: PURPLE }); }
        head.innerHTML = `<span class="ht-pill">RADIX</span><span class="ht-pill b">base ${base}</span>${fr.kind === 'radix' ? `<span class="ht-pill">pass ${fr.j + 1}/${fr.d}</span>` : ''}`;
      } else if (fr.kind === 'bucket') {
        const bw = 94;
        fr.b.buckets.forEach((bk, d) => {
          const x = 30 + d * bw, items = fr.sorted ? fr.b.sorted[d] : bk;
          plot.label(ctx, `[${(d / 10).toFixed(1)}, ${((d + 1) / 10).toFixed(1)})`, x + bw / 2 - 4, 40, { size: 11, align: 'center', color: th.muted });
          ctx.strokeStyle = th.grid; ctx.strokeRect(x, 50, bw - 8, 220);
          items.forEach((v, j) => plot.label(ctx, v.toFixed(2), x + bw / 2 - 4, 80 + j * 28, { size: 15, weight: 800, align: 'center', mono: true, color: fr.sorted ? GREEN : AMBER }));
        });
        if (fr.sorted) cells(ctx, th, fr.b.out.map(v => v.toFixed(2)), 30, 320, 94, { hl: () => GREEN });
        head.innerHTML = `<span class="ht-pill">BUCKET</span><span class="ht-pill ${fr.sorted ? 'g' : 'b'}">${fr.sorted ? 'sorted + joined' : 'distributed'}</span>`;
      } else {
        const bx = { x: 90, y: 30, w: 520, h: 340 }, X = v => bx.x + (Math.log10(v) - 2) / 4 * bx.w, Y = v => bx.y + bx.h - (Math.log10(v) - 2) / 6 * bx.h;
        [1e2, 1e4, 1e6, 1e8].forEach(v => { plot.line(ctx, [[bx.x, Y(v)], [bx.x + bx.w, Y(v)]], th.grid, 1); plot.label(ctx, `1e${Math.log10(v)}`, bx.x - 8, Y(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        fr.ns.forEach(v => plot.label(ctx, `1e${Math.log10(v)}`, X(v), bx.y + bx.h + 18, { size: 11, align: 'center', color: th.muted }));
        const S3 = [['n log₂ n (comparison)', RED, n => n * Math.log2(n)], ['counting, k = 100', BLUE, n => 2 * n + 101], [`radix base ${base}, 32-bit`, PURPLE, n => fr.passes * (n + base)], ['radix base 256, 32-bit', GREEN, n => 4 * (n + 256)]];
        S3.forEach(([lab, c, fn], j) => { plot.line(ctx, fr.ns.map(n => [X(n), Y(fn(n))]), c, 3); plot.label(ctx, `${lab}: ${Math.round(fn(1e6)).toLocaleString('en')}`, 650, 80 + j * 34, { size: 14, weight: 800, color: c }); });
        plot.label(ctx, 'operations at n = 10⁶', 650, 225, { size: 12, color: th.muted });
        plot.label(ctx, 'n', bx.x + bx.w / 2, bx.y + bx.h + 38, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">RACE</span><span class="ht-pill b">${fr.passes} radix passes</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'key range k', 3, 9, 1, k, v => { k = Math.round(v); kit.setFrames(build(), true); }, v => '0..' + Math.round(v));
    kit.slider(ctrl, 'radix base', 2, 16, 1, base, v => { base = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
