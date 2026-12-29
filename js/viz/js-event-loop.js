/* VisualCS simulation — the JavaScript event loop: a seven-line snippet stepped through its call stack, microtask queue, task queue and output, with every queueing and draining step (slider: delay of the first timer), from VCS.web */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('js-event-loop', function (kit) {
    const W = VCS.web, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Call stack, microtasks, tasks and output');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let BD = 0;
    const EXPL = ['The script is the first task; it runs to completion.', 'Callbacks are only queued while the script runs.', 'After a task, every microtask runs — including ones queued meanwhile.', 'One task per turn: the earliest-due timer.', 'Each task is followed by its own microtask drain.', 'Same order as real Node.js.'];
    function build() {
      const r = W.eventLoop(undefined, { B: BD }), f = []; let ph = 0, timers = 0;
      r.steps.forEach(st => {
        if (/script finished/.test(st.note)) ph = 1; else if (ph === 1) ph = 2;
        if (/^next task/.test(st.note)) { timers++; ph = timers === 1 ? 3 : 4; }
        f.push({ s: ph, st, t: st.note, x: EXPL[ph] });
      });
      const last = r.steps[r.steps.length - 1];
      f.push({ s: 5, st: last, t: `final output: ${r.out.join(' ')}`, x: EXPL[5], end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme(), st = fr.st;
      plot.label(ctx, 'program', 20, 28, { size: 13, weight: 800, color: th.muted });
      W.SRC.forEach((l, k) => plot.label(ctx, l.length > 92 ? l.slice(0, 91) + '…' : l, 20, 52 + k * 22, { size: 11, mono: true, color: th.text }));
      const col = (x, title, items, c, w) => { plot.label(ctx, title, x, 228, { size: 13, weight: 800, color: c }); ctx.strokeStyle = VCS.rgba(c, 0.6); ctx.lineWidth = 1.5; ctx.strokeRect(x, 236, w, 190); items.slice(0, 6).forEach((it, k) => { ctx.fillStyle = VCS.rgba(c, 0.18); ctx.fillRect(x + 8, 246 + k * 30, w - 16, 26); plot.label(ctx, it, x + w / 2, 264 + k * 30, { size: 12, mono: true, weight: 700, align: 'center', color: th.text }); }); if (!items.length) plot.label(ctx, '(empty)', x + w / 2, 330, { size: 12, align: 'center', color: th.muted }); };
      col(20, 'call stack', st.stack.slice().reverse(), BLUE, 200); col(250, 'microtask queue', st.micro, PURPLE, 220); col(500, 'task queue', st.tasks, AMBER, 220);
      plot.label(ctx, 'output', 760, 228, { size: 13, weight: 800, color: GREEN });
      ctx.strokeStyle = VCS.rgba(GREEN, 0.6); ctx.strokeRect(760, 236, 220, 190);
      plot.label(ctx, st.out.join(' '), 870, 336, { size: 17, mono: true, weight: 800, align: 'center', color: GREEN });
      plot.label(ctx, 'step', 640, 28, { size: 13, weight: 800, color: th.muted });
      const words = st.note.split(' '); let line = '', y = 52; words.forEach(w => { if ((line + ' ' + w).length > 40) { plot.label(ctx, line, 640, y, { size: 13, color: th.text }); y += 20; line = w; } else line = line ? line + ' ' + w : w; }); if (line) plot.label(ctx, line, 640, y, { size: 13, color: th.text });
      head.innerHTML = `<span class="ht-pill">${['SCRIPT TASK', 'QUEUES', 'MICROTASKS', 'TIMER TASK', 'TIMER TASK', 'DONE'][fr.s]}</span><span class="ht-pill b">B delay ${BD} ms</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'delay of the first timer, setTimeout(B, …) (ms)', 0, 10, 1, BD, v => { BD = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)} ms`);
    return { frames: build(), render };
  });
})();
