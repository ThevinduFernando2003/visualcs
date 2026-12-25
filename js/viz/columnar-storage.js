/* VisualCS simulation — columnar storage: one table laid out by rows and by columns, bytes read by a query (slider: compression ratio), run-length encoding a status column, dictionary-encoding a city column, zone-map skipping (slider: predicate lower bound) and vectorised batches, from VCS.bda */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('columnar-storage', function (kit) {
    const B = VCS.bda, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Columnar storage');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const COLC = [BLUE, PURPLE, AMBER, GREEN];
    let ratio = 5, lo = 100;
    const cell = (ctx, x, y, w, h, c, t, th, a = 0.18) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); if (t !== '') plot.label(ctx, String(t), x + w / 2, y + h / 2 + 5, { size: 12, weight: 700, align: 'center', color: th.text }); };
    function build() {
      const io = B.ioRead(B.COLS, ['d']), io2 = B.ioRead(B.COLS, ['a', 'd'], ratio), rl = B.rle(B.STATUS), de = B.dictEncode(B.CITY), hi = lo + 50, zs = B.zoneSkip(B.SEGS, lo, hi);
      const f = [];
      f.push({ s: 0, kind: 'layout', mode: 'row', t: 'Row layout: on disk the fields of row 1 come first, then row 2, … Each block holds whole records', x: 'Good for fetching or updating one order.' });
      f.push({ s: 0, kind: 'layout', mode: 'col', t: 'Column layout: every value of a, then every value of b, … Each block holds one column', x: 'Good for reading one column of many rows.' });
      f.push({ s: 1, kind: 'io', io, io2, t: `Query on d: the row store reads ${io.row} GB, the column store ${io.col} GB. On a and d compressed ${ratio}×: ${io2.col} GB`, x: '8 KB block = 128 rows of 64 bytes, or 2048 four-byte values of one column.' });
      for (let k = 1; k <= rl.length; k++) f.push({ s: 2, kind: 'rle', k, rl, t: `Run-length encoding of the status column: ${rl.slice(0, k).map(([v, c]) => `(${v},${c})`).join('')}${k === rl.length ? ` — 16 values become ${rl.length} pairs` : ''}`, x: 'Sorted or low-cardinality columns form long runs.' });
      f.push({ s: 3, kind: 'dict', de, t: `Dictionary encoding: ${de.dict.length} distinct cities get codes 0–${de.dict.length - 1}, packed into ${de.width} bits each: ${de.raw} bytes → ${de.enc} bytes (${de.ratio}×)`, x: 'Sorted dictionary keeps order, so range filters work on codes.' });
      f.push({ s: 4, kind: 'zone', zs, hi, t: `Zone maps for ${lo} ≤ x ≤ ${hi}: read ${zs.filter(x => !x).length} of ${zs.length} segments, skip the rest without opening them`, x: 'Skip when max < lo or min > hi.' });
      f.push({ s: 5, kind: 'vec', t: 'Vectorised execution: each operator processes a batch of values in one tight loop, instead of one tuple at a time', x: 'Writes are the cost: inserting one row touches every column file.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'layout') {
        const rows = [[1, 'K', 7, 120], [2, 'G', 3, 80], [3, 'C', 9, 45], [4, 'J', 1, 300]];
        plot.label(ctx, 'table', 120, 30, { size: 13, weight: 800, align: 'center', color: th.text });
        ['a', 'b', 'c', 'd'].forEach((h, j) => cell(ctx, 30 + j * 50, 45, 50, 30, COLC[j], h, th, 0.35));
        rows.forEach((r, k) => r.forEach((v, j) => cell(ctx, 30 + j * 50, 75 + k * 30, 50, 30, COLC[j], v, th)));
        plot.label(ctx, fr.mode === 'row' ? 'on disk (row store)' : 'on disk (column store)', 280, 240, { size: 13, weight: 800, color: th.text });
        const seq = fr.mode === 'row' ? rows.flatMap(r => r.map((v, j) => [v, j])) : [0, 1, 2, 3].flatMap(j => rows.map(r => [r[j], j]));
        seq.forEach(([v, j], k) => cell(ctx, 280 + k * 42, 260, 42, 40, COLC[j], v, th));
        for (let b = 0; b < 4; b++) { plot.line(ctx, [[280 + b * 168, 310], [280 + (b + 1) * 168 - 4, 310]], SLATE, 3); plot.label(ctx, `block ${b + 1}`, 280 + b * 168 + 82, 330, { size: 11, align: 'center', color: th.muted }); }
        if (fr.mode === 'col') plot.label(ctx, 'AVG(d) reads only block 4', 870, 370, { size: 13, weight: 800, align: 'center', color: GREEN });
        else plot.label(ctx, 'AVG(d) must read all four blocks', 700, 370, { size: 13, weight: 800, align: 'center', color: RED });
        head.innerHTML = `<span class="ht-pill">LAYOUT</span><span class="ht-pill b">${fr.mode === 'row' ? 'row store' : 'column store'}</span><span class="ht-pill g">same table</span>`;
      } else if (fr.kind === 'io') {
        const S = 70; let x = 120;
        plot.label(ctx, 'row store', 100, 95, { size: 13, weight: 800, align: 'right', color: th.text });
        B.COLS.forEach(([c, g], j) => { cell(ctx, x, 70, g * S, 40, COLC[j], `${c}: ${g} GB`, th, 0.5); x += g * S; });
        plot.label(ctx, `reads ${fr.io.row} GB`, x + 12, 95, { size: 13, weight: 800, color: RED });
        plot.label(ctx, 'column store, d', 100, 175, { size: 13, weight: 800, align: 'right', color: th.text });
        x = 120; B.COLS.forEach(([c, g], j) => { cell(ctx, x, 150, g * S, 40, COLC[j], c === 'd' ? `d: ${g} GB` : '', th, c === 'd' ? 0.5 : 0.05); x += g * S; });
        plot.label(ctx, `reads ${fr.io.col} GB`, x + 12, 175, { size: 13, weight: 800, color: GREEN });
        plot.label(ctx, `a, d ÷ ${ratio}`, 100, 255, { size: 13, weight: 800, align: 'right', color: th.text });
        cell(ctx, 120, 230, Math.max(4, fr.io2.col * S), 40, GREEN, '', th, 0.5); plot.label(ctx, `reads ${fr.io2.col} GB`, 132 + fr.io2.col * S, 255, { size: 13, weight: 800, color: GREEN });
        const pb = B.perBlock(8192, 64, 4);
        plot.label(ctx, `8 KB block: ${pb.row} rows of 64 B  vs  ${pb.col} values of 4 B → ${pb.col / pb.row}× fewer blocks for one column`, 500, 340, { size: 13, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">I/O</span><span class="ht-pill b">${fr.io.row} → ${fr.io.col} GB</span><span class="ht-pill g">compressed ${ratio}×</span>`;
      } else if (fr.kind === 'rle') {
        let pos = 0; const done = fr.rl.slice(0, fr.k).reduce((s, r) => s + r[1], 0);
        B.STATUS.forEach((v, k) => cell(ctx, 60 + k * 55, 90, 50, 44, v ? BLUE : AMBER, v, th, k < done ? 0.45 : 0.1));
        fr.rl.forEach(([v, c], k) => { const x0 = 60 + pos * 55; if (k < fr.k) { plot.line(ctx, [[x0 + 2, 150], [x0 + c * 55 - 7, 150]], v ? BLUE : AMBER, 4); cell(ctx, 120 + k * 200, 250, 150, 60, v ? BLUE : AMBER, `(${v}, ${c})`, th, 0.35); plot.arrow(ctx, x0 + c * 55 / 2, 160, 195 + k * 200, 246, SLATE, { w: 1.5 }); } pos += c; });
        plot.label(ctx, `16 values → ${fr.k} pair${fr.k > 1 ? 's' : ''}`, 500, 360, { size: 14, weight: 800, align: 'center', color: GREEN });
        head.innerHTML = `<span class="ht-pill">RLE</span><span class="ht-pill b">run ${fr.k}/${fr.rl.length}</span><span class="ht-pill g">(value, count)</span>`;
      } else if (fr.kind === 'dict') {
        const de = fr.de;
        B.CITY.forEach((c, k) => { cell(ctx, 20 + k * 80, 50, 76, 36, COLC[de.codes[k]], c, th); cell(ctx, 30 + k * 80, 150, 56, 36, COLC[de.codes[k]], de.codes[k].toString(2).padStart(de.width, '0'), th, 0.4); plot.arrow(ctx, 58 + k * 80, 88, 58 + k * 80, 146, SLATE, { w: 1 }); });
        plot.label(ctx, 'dictionary', 120, 250, { size: 13, weight: 800, color: th.text });
        de.dict.forEach((c, k) => { cell(ctx, 120 + k * 170, 265, 160, 40, COLC[k], `${k} = ${c}`, th, 0.3); });
        plot.label(ctx, `${de.raw} bytes of text → ${12 * de.width} bits of codes + dictionary = ${de.enc} bytes`, 500, 360, { size: 14, weight: 800, align: 'center', color: GREEN });
        head.innerHTML = `<span class="ht-pill">DICTIONARY</span><span class="ht-pill b">${de.width} bits/code</span><span class="ht-pill g">${de.ratio}×</span>`;
      } else if (fr.kind === 'zone') {
        const X = v => 80 + v / 240 * 860;
        plot.line(ctx, [[80, 370], [940, 370]], th.axis, 1.5);
        for (let v = 0; v <= 240; v += 40) plot.label(ctx, String(v), X(v), 390, { size: 11, align: 'center', color: th.muted });
        ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.12); ctx.fillRect(X(lo), 30, X(fr.hi) - X(lo), 340); ctx.restore();
        plot.label(ctx, `${lo} ≤ x ≤ ${fr.hi}`, (X(lo) + X(fr.hi)) / 2, 24, { size: 12, weight: 800, align: 'center', color: GREEN });
        B.SEGS.forEach(([mn, mx], k) => { const y = 50 + k * 62, sk = fr.zs[k]; cell(ctx, X(mn), y, X(mx) - X(mn), 40, sk ? SLATE : BLUE, `seg ${k + 1}: [${mn}, ${mx}]`, th, sk ? 0.1 : 0.35); plot.label(ctx, sk ? 'skip' : 'read', X(mx) + 10, y + 26, { size: 12, weight: 800, color: sk ? th.muted : BLUE }); });
        head.innerHTML = `<span class="ht-pill">ZONE MAPS</span><span class="ht-pill b">read ${fr.zs.filter(x => !x).length}/${fr.zs.length}</span><span class="ht-pill g">min/max</span>`;
      } else if (fr.kind === 'vec') {
        plot.label(ctx, 'tuple at a time', 250, 60, { size: 14, weight: 800, align: 'center', color: RED });
        for (let k = 0; k < 8; k++) { cell(ctx, 80 + k * 42, 90, 38, 30, RED, '', th, 0.2); plot.label(ctx, 'call', 99 + k * 42, 140, { size: 10, align: 'center', color: th.muted }); }
        plot.label(ctx, 'vectorised: one call, 1024 values', 750, 60, { size: 14, weight: 800, align: 'center', color: GREEN });
        cell(ctx, 560, 90, 380, 30, GREEN, 'filter(x[0..1023]) → mask', th, 0.3);
        plot.label(ctx, 'trade-off', 500, 230, { size: 14, weight: 800, align: 'center', color: th.text });
        cell(ctx, 120, 250, 340, 70, AMBER, 'insert 1 row → write 4 column files', th, 0.2);
        cell(ctx, 540, 250, 340, 70, AMBER, 'SELECT * → reconstruct tuples', th, 0.2);
        head.innerHTML = '<span class="ht-pill">VECTORS</span><span class="ht-pill b">batches</span><span class="ht-pill g">OLAP ≠ OLTP</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'compression ratio', 1, 10, 1, ratio, v => { ratio = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}×`);
    kit.slider(ctrl, 'predicate lower bound', 0, 190, 10, lo, v => { lo = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
