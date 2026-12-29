/* VisualCS simulation — File systems: contiguous, linked and indexed allocation on a block grid; inode block-map capacity per level; which pointer level serves a byte offset (slider: offset); cold path resolution read by read; hard vs symbolic links before and after deleting the original; and crash recovery with and without a journal, from VCS.osk */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('file-systems', function (kit) {
    const O = VCS.osk, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Inodes, links and journaling');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed', GRAY = '#64748b';
    let LOG = 13; // offset = 2^LOG KB
    const bm = O.blockMap(), d = O.demoFS();
    const size = kb => kb >= 1024 ** 3 ? `${+(kb / 1024 ** 3).toFixed(2)} TB` : kb >= 1024 ** 2 ? `${+(kb / 1024 ** 2).toFixed(2)} GB` : kb >= 1024 ? `${+(kb / 1024).toFixed(2)} MB` : `${kb} KB`;
    function build() {
      const off = Math.pow(2, LOG) * 1024, w = off < bm.maxBytes ? bm.where(off) : null, f = [];
      f.push({ s: 0, kind: 'alloc', t: 'contiguous: blocks 3–7 · linked: 2 → 9 → 4 → 14 → 11 · indexed: index block 6 lists 1, 10, 13, 15, 18', x: 'Three ways to find a file’s blocks.' });
      f.push({ s: 1, kind: 'cap', t: `12 direct = 48 KB · single = 4 MB · double = 4 GB · triple = 4 TB · total ≈ ${(bm.maxBytes / 2 ** 40).toFixed(3)} TiB`, x: 'Each indirect level multiplies by 1024.' });
      f.push({ s: 2, kind: 'off', w, off, t: w ? `offset ${size(off / 1024)} → ${w.level} → ${w.reads} block read${w.reads > 1 ? 's' : ''} after the inode` : 'offset beyond the maximum file size', x: 'Bigger offsets go through more pointer blocks.' });
      f.push({ s: 3, kind: 'path', t: `lookup /home/u/notes.txt: ${d.lookupReads} reads (cold cache)`, x: 'Directory data, then inode, per component.' });
      f.push({ s: 4, kind: 'links', t: d.steps.slice(1).map(s => `${s[0]} → ${s[1]}`).join(' · '), x: 'Hard link = same inode; symlink = stored path.' });
      f.push({ s: 5, kind: 'journal', t: 'no journal: crash after 1 or 2 of 3 writes → MIXED · journal: before commit → old, after commit → new', x: 'Commit record makes it all-or-nothing.', end: true });
      return f;
    }
    const cell = (ctx, th, x, y, n, c, txt) => { ctx.fillStyle = c ? VCS.rgba(c, 0.55) : VCS.rgba(th.muted, 0.12); ctx.fillRect(x, y, 40, 40); ctx.strokeStyle = VCS.rgba(th.muted, 0.5); ctx.lineWidth = 1; ctx.strokeRect(x, y, 40, 40); plot.label(ctx, txt || String(n), x + 20, y + 25, { size: 12, weight: 700, align: 'center', color: th.text }); };
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'alloc') {
        const rows = [['contiguous', [3, 4, 5, 6, 7], BLUE, null], ['linked (FAT chain)', [2, 9, 4, 14, 11], AMBER, 'chain'], ['indexed', [1, 10, 13, 15, 18], GREEN, 6]];
        rows.forEach(([n, bl, c, ex], r) => { const y = 40 + r * 135; plot.label(ctx, n, 40, y - 10, { size: 15, weight: 800, color: c });
          for (let b = 0; b < 20; b++) cell(ctx, th, 40 + b * 46, y, b, bl.includes(b) ? c : (ex === b ? PURPLE : null), ex === b ? 'idx' : String(b));
          if (ex === 'chain') for (let k = 1; k < bl.length; k++) { const yy = y + 48 + k * 9; plot.line(ctx, [[60 + bl[k - 1] * 46, y + 40], [60 + bl[k - 1] * 46, yy]], AMBER, 1.5); plot.arrow(ctx, 60 + bl[k - 1] * 46, yy, 60 + bl[k] * 46, yy, AMBER, { w: 1.5 }); plot.line(ctx, [[60 + bl[k] * 46, yy], [60 + bl[k] * 46, y + 40]], AMBER, 1.5); }
          if (typeof ex === 'number') bl.forEach((b, k) => { const yy = y + 50 + k * 9; plot.line(ctx, [[60 + ex * 46, y + 40], [60 + ex * 46, yy]], PURPLE, 1); plot.arrow(ctx, 60 + ex * 46, yy, 60 + b * 46, yy, PURPLE, { w: 1, dash: [3, 3] }); }); });
        head.innerHTML = '<span class="ht-pill">ALLOCATION</span>';
      } else if (fr.kind === 'cap') {
        const lv = [['12 direct', 12 * 4, GREEN], ['single indirect', 1024 * 4, AMBER], ['double indirect', 1024 ** 2 * 4, AMBER], ['triple indirect', 1024 ** 3 * 4, RED]];
        lv.forEach(([n, kb, c], k) => { const y = 60 + k * 80, w = Math.log2(kb) / Math.log2(1024 ** 3 * 4) * 620; ctx.fillStyle = c; ctx.fillRect(220, y, w, 50); plot.label(ctx, n, 200, y + 31, { size: 15, weight: 800, align: 'right', color: th.text }); plot.label(ctx, `${size(kb)} (${k + 1} read${k ? 's' : ''})`, 230 + w, y + 31, { size: 15, weight: 800, color: th.text }); });
        plot.label(ctx, 'log scale · 4 KB blocks · 4-byte pointers → 1024 pointers per indirect block', 500, 400, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">BLOCK MAP</span><span class="ht-pill b">≈ 4 TiB max</span>';
      } else if (fr.kind === 'off') {
        const lv = ['direct', 'single indirect', 'double indirect', 'triple indirect'], cur = fr.w ? lv.indexOf(fr.w.level) : -1;
        cell(ctx, th, 60, 180, 0, BLUE, 'inode'); ctx.fillStyle = VCS.rgba(BLUE, 0.55); ctx.fillRect(60, 180, 90, 40); plot.label(ctx, 'inode', 105, 205, { size: 13, weight: 800, align: 'center', color: th.text });
        for (let k = 0; k <= Math.max(cur, 0); k++) { const x = 200 + k * 150; const isData = k === cur; ctx.fillStyle = VCS.rgba(isData ? GREEN : AMBER, k <= cur ? 0.55 : 0.15); ctx.fillRect(x, 180, 120, 40); plot.label(ctx, isData ? 'data block' : `pointer block ${k + 1}`, x + 60, 205, { size: 13, weight: 800, align: 'center', color: th.text }); plot.arrow(ctx, x - 30, 200, x, 200, th.muted, { w: 1.5 }); }
        lv.forEach((n, k) => plot.label(ctx, `${n}: ${k + 1} read${k ? 's' : ''}`, 200 + k * 190, 320, { size: 14, weight: k === cur ? 800 : 500, color: k === cur ? GREEN : th.muted }));
        plot.label(ctx, fr.w ? `offset ${size(fr.off / 1024)} → ${fr.w.level}, pointer slot ${fr.w.block.toLocaleString('en-US')}` : 'beyond max file size', 500, 120, { size: 17, weight: 800, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">OFFSET LOOKUP</span><span class="ht-pill ${cur > 1 ? 'r' : 'g'}">${fr.w ? fr.w.reads : '—'} reads</span>`;
      } else if (fr.kind === 'path') {
        const seq = [['root inode', BLUE], ['/ data: home → 3', AMBER], ['inode 3', BLUE], ['home data: u → 4', AMBER], ['inode 4', BLUE], ['u data: notes.txt → 5', AMBER], ['inode 5', GREEN]];
        seq.forEach(([n, c], k) => { const x = 30 + (k % 4) * 240, y = 80 + Math.floor(k / 4) * 150; ctx.fillStyle = VCS.rgba(c, 0.3); ctx.fillRect(x, y, 200, 60); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, y, 200, 60); plot.label(ctx, `${k + 1}. ${n}`, x + 100, y + 36, { size: 14, weight: 800, align: 'center', color: th.text }); if (k % 4 < 3 && k < seq.length - 1) plot.arrow(ctx, x + 200, y + 30, x + 240, y + 30, th.muted, { w: 1.5 }); });
        plot.label(ctx, 'blue = inode read · amber = directory block read · reads = 1 + 2 × 3 components = 7', 500, 400, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">PATH RESOLUTION</span><span class="ht-pill b">7 reads</span>';
      } else if (fr.kind === 'links') {
        [['before rm', 0], ['after rm /home/u/notes.txt', 500]].forEach(([title, x], k) => {
          plot.label(ctx, title, x + 30, 40, { size: 15, weight: 800, color: th.text });
          const ents = k ? [['/tmp/hard', 5], ['/tmp/soft', 7]] : [['/home/u/notes.txt', 5], ['/tmp/hard', 5], ['/tmp/soft', 7]];
          ents.forEach(([n, ino], j) => { const y = 80 + j * 70; ctx.fillStyle = VCS.rgba(PURPLE, 0.15); ctx.fillRect(x + 30, y, 190, 44); plot.label(ctx, n, x + 125, y + 27, { size: 13, mono: true, weight: 700, align: 'center', color: th.text }); plot.arrow(ctx, x + 220, y + 22, x + 300, ino === 5 ? 120 : 260, th.muted, { w: 1.5 }); });
          ctx.fillStyle = VCS.rgba(GREEN, 0.25); ctx.fillRect(x + 300, 90, 170, 60); plot.label(ctx, `inode 5 · links ${k ? 1 : 2}`, x + 385, 115, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, '"draft v1"', x + 385, 137, { size: 12, mono: true, align: 'center', color: th.text });
          ctx.fillStyle = VCS.rgba(AMBER, 0.25); ctx.fillRect(x + 300, 230, 170, 60); plot.label(ctx, 'inode 7 (symlink)', x + 385, 255, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, '→ /home/u/notes.txt', x + 385, 277, { size: 11, mono: true, align: 'center', color: k ? RED : th.text });
        });
        plot.label(ctx, `after rm: cat /tmp/hard → "${d.hard}" · cat /tmp/soft → ${d.soft} (dangling)`, 500, 380, { size: 15, weight: 800, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">LINKS</span><span class="ht-pill g">hard survives</span><span class="ht-pill r">symlink dangles</span>';
      } else {
        const J = [1, 2, 3, 4, 5, 6, 7, 8].map(c => O.journalRun(c)), N = [1, 2, 3].map(c => O.journalRun(c, 'none')), C = { old: BLUE, new: GREEN, MIXED: RED };
        plot.label(ctx, 'no journal (write bitmap, inode, data in place)', 40, 50, { size: 15, weight: 800, color: th.text });
        N.forEach((r, k) => { const x = 40 + k * 140; ctx.fillStyle = C[r.state]; ctx.fillRect(x, 70, 120, 50); plot.label(ctx, `crash after ${k + 1}`, x + 60, 90, { size: 12, weight: 700, align: 'center', color: '#ffffff' }); plot.label(ctx, r.state, x + 60, 110, { size: 14, weight: 800, align: 'center', color: '#ffffff' }); });
        plot.label(ctx, 'journal: 3 journal writes → commit → 3 checkpoints → free', 40, 190, { size: 15, weight: 800, color: th.text });
        const nm = ['j: bitmap', 'j: inode', 'j: data', 'COMMIT', 'ck bitmap', 'ck inode', 'ck data', 'free'];
        J.forEach((r, k) => { const x = 40 + k * 115; ctx.fillStyle = C[r.state]; ctx.fillRect(x, 210, 105, 50); plot.label(ctx, nm[k], x + 52, 230, { size: 12, weight: 700, align: 'center', color: '#ffffff' }); plot.label(ctx, r.state, x + 52, 250, { size: 14, weight: 800, align: 'center', color: '#ffffff' }); });
        plot.label(ctx, 'each box = state after recovery if power fails right after that step · blue old · green new · red inconsistent', 500, 330, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">JOURNALING</span><span class="ht-pill g">never mixed</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'byte offset (log scale)', 4, 31, 1, LOG, v => { LOG = Math.round(v); kit.setFrames(build(), true); }, v => size(Math.pow(2, Math.round(v))));
    return { frames: build(), render };
  });
})();
