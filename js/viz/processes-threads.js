/* VisualCS simulation — Processes and threads: a process walking the five-state model, the process tree built by fork() && fork() || fork(), copy-on-write isolation vs shared threads, a context-switch timeline (slider: switch cost), and zombie and orphan lifecycles, from VCS.osk */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('processes-threads', function (kit) {
    const O = VCS.osk, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Processes, fork() and threads');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed', GRAY = '#64748b';
    let SW = 0.1;
    const PROG = 'fork() && fork() || fork();';
    function build() {
      const fk = O.runForks(PROG), u = O.utilisation(1, SW), f = [];
      f.push({ s: 0, kind: 'states', t: O.LIFE.map(x => x[1]).join(' → '), x: 'Every transition has a cause.' });
      f.push({ s: 1, kind: 'fork', fk, t: `${PROG} → ${fk.total} processes (edges: ${fk.tree.map(([a, b]) => `${a}→${b}`).join(', ')})`, x: 'fork() returns twice; && and || skip forks.' });
      f.push({ s: 2, kind: 'cow', t: 'x = 5; fork(); child x += 1 → child 6, parent 5 (page copied on write)', x: 'Separate address spaces.' });
      f.push({ s: 3, kind: 'thread', t: 'x = 5; worker thread x += 1 → main thread reads 6 (one shared heap)', x: 'Threads share memory, not stacks.' });
      f.push({ s: 4, kind: 'switch', u, t: `time slice 1 ms, switch ${SW} ms → useful ${(u * 100).toFixed(2)}% of CPU time`, x: 'Switching is pure overhead.' });
      f.push({ s: 5, kind: 'life', t: 'zombie from 10 to 40 until wait() · orphan adopted by init at 15, reaped at 60', x: 'Always reap children.', end: true });
      return f;
    }
    const box = (ctx, th, x, y, w, h, c, a, t1, t2) => { ctx.fillStyle = VCS.rgba(c, a); ctx.fillRect(x, y, w, h); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); if (t1) plot.label(ctx, t1, x + w / 2, y + (t2 ? h / 2 - 2 : h / 2 + 5), { size: 15, weight: 800, align: 'center', color: th.text }); if (t2) plot.label(ctx, t2, x + w / 2, y + h / 2 + 18, { size: 12, align: 'center', color: th.text }); };
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'states') {
        const P = { new: [30, 110], ready: [250, 110], running: [560, 110], waiting: [405, 300], terminated: [820, 110] }, C = { new: GRAY, ready: BLUE, running: GREEN, waiting: AMBER, terminated: RED }, bw = 140, bh = 56;
        const E = [['new', 'ready', 'admitted', [170, 138, 250, 138], [210, 128]], ['ready', 'running', 'scheduler dispatch', [390, 124, 560, 124], [475, 114]], ['running', 'ready', 'interrupt / slice over', [560, 152, 390, 152], [475, 176]], ['running', 'waiting', 'I/O or event wait', [610, 166, 520, 300], [640, 240]], ['waiting', 'ready', 'I/O or event done', [430, 300, 330, 166], [300, 240]], ['running', 'terminated', 'exit()', [700, 138, 820, 138], [760, 128]]];
        E.forEach(([, , why, [x1, y1, x2, y2], [lx, ly]]) => { plot.arrow(ctx, x1, y1, x2, y2, th.muted, { w: 1.8 }); plot.label(ctx, why, lx, ly, { size: 12, weight: 700, align: 'center', color: th.muted }); });
        Object.entries(P).forEach(([n, [x, y]]) => box(ctx, th, x, y, bw, bh, C[n], 0.2, n));
        O.LIFE.forEach(([, st], k) => plot.label(ctx, `${k + 1}. ${st}`, 800, 250 + k * 19, { size: 13, mono: true, weight: 700, color: C[st] }));
        plot.label(ctx, 'one process’s life:', 800, 230, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">FIVE-STATE MODEL</span>';
      } else if (fr.kind === 'fork') {
        const fk = fr.fk, kids = {}; fk.tree.forEach(([a, b]) => (kids[a] = kids[a] || []).push(b));
        const pos = {}; let leaf = 0; const lay = (p, d) => { const ch = kids[p] || []; ch.forEach(c => lay(c, d + 1)); pos[p] = { d, x: ch.length ? (pos[ch[0]].x + pos[ch[ch.length - 1]].x) / 2 : 120 + (leaf++) * 190 }; }; lay(1, 0);
        fk.tree.forEach(([a, b]) => plot.line(ctx, [[pos[a].x, 90 + pos[a].d * 110], [pos[b].x, 70 + pos[b].d * 110]], th.muted, 2));
        Object.entries(pos).forEach(([p, q]) => { ctx.beginPath(); ctx.arc(q.x, 80 + q.d * 110, 24, 0, Math.PI * 2); ctx.fillStyle = +p === 1 ? BLUE : PURPLE; ctx.fill(); plot.label(ctx, `P${p}`, q.x, 86 + q.d * 110, { size: 14, weight: 800, align: 'center', color: '#ffffff' }); });
        plot.label(ctx, PROG, 500, 410, { size: 16, mono: true, weight: 700, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">fork() TREE</span><span class="ht-pill g">${fk.total} processes</span>`;
      } else if (fr.kind === 'cow') {
        box(ctx, th, 60, 60, 380, 300, BLUE, 0.08, ''); plot.label(ctx, 'parent (PID 100)', 250, 90, { size: 15, weight: 800, align: 'center', color: BLUE });
        box(ctx, th, 560, 60, 380, 300, PURPLE, 0.08, ''); plot.label(ctx, 'child (PID 101)', 750, 90, { size: 15, weight: 800, align: 'center', color: PURPLE });
        box(ctx, th, 120, 130, 260, 70, GRAY, 0.2, 'page A: x = 5', 'still shared after fork'); box(ctx, th, 620, 130, 260, 70, PURPLE, 0.25, 'page A′: x = 6', 'copied on first write');
        box(ctx, th, 120, 240, 260, 60, GREEN, 0.2, 'page B (code)', 'shared read-only'); box(ctx, th, 620, 240, 260, 60, GREEN, 0.2, 'page B (code)', 'same physical frame');
        plot.arrow(ctx, 380, 270, 620, 270, GREEN, { w: 2, dash: [5, 4], label: 'shared frame' });
        plot.label(ctx, 'parent prints 5 · child prints 6', 500, 400, { size: 16, weight: 800, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">COPY-ON-WRITE</span><span class="ht-pill b">isolated</span>';
      } else if (fr.kind === 'thread') {
        box(ctx, th, 60, 50, 880, 320, BLUE, 0.06, ''); plot.label(ctx, 'one process: shared code, globals, heap, open files', 500, 80, { size: 15, weight: 800, align: 'center', color: BLUE });
        box(ctx, th, 330, 110, 340, 80, GREEN, 0.25, 'heap / globals: x = 6', 'both threads see the same x');
        [['main thread', 120], ['worker thread', 620]].forEach(([n, x]) => { box(ctx, th, x, 230, 260, 110, PURPLE, 0.15, n, 'own stack · registers · PC'); });
        plot.arrow(ctx, 250, 230, 400, 190, th.muted, { w: 1.5 }); plot.arrow(ctx, 750, 230, 600, 190, th.muted, { w: 1.5, label: 'x += 1' });
        head.innerHTML = '<span class="ht-pill">THREADS</span><span class="ht-pill g">shared heap</span>';
      } else if (fr.kind === 'switch') {
        const q = 1, s = SW, x0 = 60, W = 880, tot = 8 * (q + s), sc = W / tot;
        for (let k = 0; k < 8; k++) { const x = x0 + k * (q + s) * sc; ctx.fillStyle = k % 2 ? PURPLE : BLUE; ctx.fillRect(x, 140, q * sc, 70); plot.label(ctx, k % 2 ? 'T2' : 'T1', x + q * sc / 2, 182, { size: 14, weight: 800, align: 'center', color: '#ffffff' }); ctx.fillStyle = RED; ctx.fillRect(x + q * sc, 140, Math.max(1, s * sc), 70); }
        plot.label(ctx, `red = context switch (${s} ms) · blue/purple = useful 1 ms slices`, 500, 250, { size: 14, align: 'center', color: th.muted });
        plot.label(ctx, `useful = 1 / (1 + ${s}) = ${(fr.u * 100).toFixed(2)}%`, 500, 310, { size: 20, weight: 800, align: 'center', color: fr.u > 0.95 ? GREEN : fr.u > 0.8 ? AMBER : RED });
        head.innerHTML = `<span class="ht-pill">CONTEXT SWITCH</span><span class="ht-pill ${fr.u > 0.95 ? 'g' : 'r'}">${(fr.u * 100).toFixed(1)}% useful</span>`;
      } else {
        const x0 = 120, sc = 12;
        [['zombie', O.LIFECYCLE.zombie, 90], ['orphan', O.LIFECYCLE.orphan, 260]].forEach(([n, ev, y]) => {
          plot.label(ctx, n, 40, y + 30, { size: 16, weight: 800, color: n === 'zombie' ? RED : AMBER });
          if (n === 'zombie') { ctx.fillStyle = VCS.rgba(BLUE, 0.3); ctx.fillRect(x0, y, 40 * sc, 22); ctx.fillStyle = VCS.rgba(GREEN, 0.4); ctx.fillRect(x0, y + 30, 10 * sc, 22); ctx.fillStyle = VCS.rgba(RED, 0.5); ctx.fillRect(x0 + 10 * sc, y + 30, 30 * sc, 22); plot.label(ctx, 'zombie 10 → 40', x0 + 25 * sc, y + 46, { size: 12, weight: 800, align: 'center', color: th.text }); }
          else { ctx.fillStyle = VCS.rgba(BLUE, 0.3); ctx.fillRect(x0, y, 15 * sc, 22); ctx.fillStyle = VCS.rgba(GREEN, 0.4); ctx.fillRect(x0, y + 30, 60 * sc, 22); plot.label(ctx, 'adopted by init (PID 1) at 15', x0 + 37 * sc, y + 46, { size: 12, weight: 800, align: 'center', color: th.text }); }
          plot.label(ctx, 'parent', x0 - 8, y + 16, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, 'child', x0 - 8, y + 46, { size: 11, align: 'right', color: th.muted });
          ev.forEach(([t, d], k) => plot.label(ctx, `t=${t}: ${d}`, x0, y + 80 + k * 18, { size: 12, color: th.text }));
        });
        head.innerHTML = '<span class="ht-pill">ZOMBIES &amp; ORPHANS</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'context-switch cost (ms)', 0.01, 1, 0.01, SW, v => { SW = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${(Math.round(v * 100) / 100).toFixed(2)} ms`);
    return { frames: build(), render };
  });
})();
