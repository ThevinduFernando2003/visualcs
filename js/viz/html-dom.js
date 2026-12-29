/* VisualCS simulation — HTML and the DOM: broken markup tokenized and repaired into a tree by the parser’s recovery rules, a click travelling through capture, target and bubble phases (with stopPropagation), and classic vs defer vs async script timelines (slider: script download time), from VCS.web */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('html-dom', function (kit) {
    const W = VCS.web, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Parsing, the DOM tree, event phases and script loading');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let DL = 100;
    function build() {
      const f = [], p = W.parseHTML(W.BROKEN), d = W.dispatch(), st = W.dispatch(undefined, undefined, ['ul', 3]);
      f.push({ s: 0, kind: 'tokens', toks: W.tokenize(W.BROKEN), t: `${W.tokenize(W.BROKEN).length} tokens: start tags, text and end tags — note the missing </li> and the misplaced </p>`, x: 'The tokenizer only splits; the tree builder decides structure.' });
      f.push({ s: 1, kind: 'tree', p, t: p.log.join(' · '), x: 'Recovery rules are part of the standard, so every browser builds this same tree.' });
      f.push({ s: 2, kind: 'event', log: d.filter(e => e[0] === 1), all: d, t: 'capture phase: window and div#list listeners run on the way down', x: 'capture: true listeners fire top-down.' });
      f.push({ s: 3, kind: 'event', log: d, all: d, t: 'target: the button’s listener runs, then the event bubbles to ul and body', x: 'Bubbling lets one ancestor listener handle all descendants.' });
      f.push({ s: 4, kind: 'event', log: st, all: d, stop: true, t: 'ul calls event.stopPropagation() → body never hears the click', x: 'stopPropagation ends the path; preventDefault would only cancel the default action.' });
      f.push({ s: 5, kind: 'scripts', t: ['classic', 'defer', 'async'].map(m => `${m}: DOMContentLoaded ${W.loadTimeline(m, { dl: DL }).dcl} ms`).join(' · '), x: 'Keep scripts off the parser’s critical path.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'tokens') {
        let x = 30, y = 60;
        fr.toks.forEach(tk => { const s = tk.type === 'start' ? `<${tk.tag}${tk.attrs.src ? ' src' : ''}>` : tk.type === 'end' ? `</${tk.tag}>` : `"${tk.text}"`, w = s.length * 8.6 + 18, c = tk.type === 'start' ? BLUE : tk.type === 'end' ? PURPLE : GREEN; if (x + w > 970) { x = 30; y += 56; } ctx.fillStyle = VCS.rgba(c, 0.14); ctx.fillRect(x, y, w, 38); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, 38); plot.label(ctx, s, x + w / 2, y + 24, { size: 14, mono: true, weight: 700, align: 'center', color: th.text }); x += w + 10; });
        [['start tag', BLUE], ['end tag', PURPLE], ['text', GREEN]].forEach(([n, c], k) => { ctx.fillStyle = VCS.rgba(c, 0.3); ctx.fillRect(30 + k * 160, 380, 18, 18); plot.label(ctx, n, 56 + k * 160, 394, { size: 13, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">TOKENIZE</span>';
      } else if (fr.kind === 'tree') {
        const nodes = [], edges = []; let leaf = 0;
        const lay = (n, dep) => { const kids = (n.children || []).map(c => lay(c, dep + 1)); const x = kids.length ? (kids[0].x + kids[kids.length - 1].x) / 2 : 90 + (leaf++) * 130; const me = { n, x, y: 50 + dep * 90 }; nodes.push(me); kids.forEach(k => edges.push([me, k])); return me; };
        lay(fr.p.root, 0);
        edges.forEach(([a, b]) => plot.line(ctx, [[a.x, a.y + 16], [b.x, b.y - 16]], th.muted, 1.5));
        nodes.forEach(({ n, x, y }) => { const txt = n.tag === '#text', lbl = n.tag === '#document' ? 'document' : txt ? `"${n.text}"` : n.tag, w = lbl.length * 9 + 22, empty = n.tag === 'p' && !n.children.length, c = txt ? GREEN : n.tag === '#document' ? th.muted : W.VOID.includes(n.tag) ? AMBER : empty ? RED : BLUE; ctx.fillStyle = VCS.rgba(c, 0.16); ctx.fillRect(x - w / 2, y - 16, w, 32); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.strokeRect(x - w / 2, y - 16, w, 32); plot.label(ctx, lbl, x, y + 5, { size: 14, mono: true, weight: 700, align: 'center', color: th.text }); if (empty) plot.label(ctx, 'from stray </p>', x, y + 32, { size: 11, weight: 700, align: 'center', color: RED }); if (W.VOID.includes(n.tag)) plot.label(ctx, 'void', x, y + 32, { size: 11, weight: 700, align: 'center', color: AMBER }); });
        plot.label(ctx, `${W.countNodes(fr.p.root) - 1} nodes`, 970, 420, { size: 13, weight: 700, align: 'right', color: th.muted });
        head.innerHTML = '<span class="ht-pill">TREE CONSTRUCTION</span><span class="ht-pill g">repaired</span>';
      } else if (fr.kind === 'event') {
        const P = W.PATH, x0 = 300, bw = 220, bh = 38, gap = 8, Y = k => 30 + k * (bh + gap);
        P.forEach((n, k) => { const L = W.LISTENERS.filter(l => l[0] === n), fired = fr.log.filter(e => e[1] === n), isT = k === P.length - 1; ctx.fillStyle = VCS.rgba(isT ? RED : BLUE, fired.length ? 0.28 : 0.08); ctx.fillRect(x0, Y(k), bw, bh); ctx.strokeStyle = isT ? RED : BLUE; ctx.lineWidth = fired.length ? 2.5 : 1; ctx.strokeRect(x0, Y(k), bw, bh); plot.label(ctx, n, x0 + bw / 2, Y(k) + 24, { size: 14, mono: true, weight: 700, align: 'center', color: th.text }); L.forEach(([, ph], q) => plot.label(ctx, `${ph} listener`, x0 + bw + 16, Y(k) + 24 + q * 14, { size: 12, weight: 700, color: ph === 'capture' ? BLUE : AMBER })); });
        plot.arrow(ctx, x0 - 40, Y(0) + 10, x0 - 40, Y(P.length - 1) + 20, BLUE, { w: 2.5 }); plot.label(ctx, 'capture', x0 - 50, Y(3), { size: 13, weight: 800, align: 'right', color: BLUE });
        const up = fr.log.some(e => e[0] === 3); if (up) { const top = fr.stop ? P.indexOf('ul') : 0; plot.arrow(ctx, x0 + bw + 150, Y(P.length - 1) + 20, x0 + bw + 150, Y(top) + 12, AMBER, { w: 2.5 }); plot.label(ctx, 'bubble', x0 + bw + 160, Y(6) + 24, { size: 13, weight: 800, color: AMBER }); }
        if (fr.stop) plot.label(ctx, '✕ stopPropagation() — body not reached', x0 + bw + 170, Y(P.indexOf('ul')) + 24, { size: 13, weight: 800, color: RED });
        plot.label(ctx, 'listener calls, in order', 760, 60, { size: 13, weight: 800, color: th.text });
        fr.log.forEach(([ph, n], k) => plot.label(ctx, `${k + 1}. ${n} (${['', 'capture', 'target', 'bubble'][ph]})`, 760, 90 + k * 26, { size: 13, mono: true, color: ph === 1 ? BLUE : ph === 2 ? RED : AMBER }));
        head.innerHTML = `<span class="ht-pill">EVENT PATH</span><span class="ht-pill ${fr.stop ? 'r' : 'b'}">${fr.log.length} listener${fr.log.length > 1 ? 's' : ''} called</span>`;
      } else {
        const MX = W.loadTimeline('classic', { dl: DL }).dcl, X = t => 150 + t * 760 / MX, C = { parse: BLUE, download: AMBER, execute: RED };
        ['classic', 'defer', 'async'].forEach((m, k) => { const r = W.loadTimeline(m, { dl: DL }), y = 60 + k * 110; plot.label(ctx, m, 30, y + 30, { size: 15, weight: 800, color: th.text }); r.bars.forEach(([n, a, b]) => { const yy = n === 'download' ? y + 34 : y; ctx.fillStyle = VCS.rgba(C[n], 0.5); ctx.fillRect(X(a), yy, Math.max(2, X(b) - X(a)), 28); if (X(b) - X(a) > 46) plot.label(ctx, n, (X(a) + X(b)) / 2, yy + 19, { size: 11, weight: 700, align: 'center', color: th.text }); }); plot.line(ctx, [[X(r.dcl), y - 8], [X(r.dcl), y + 70]], GREEN, 2.5, [5, 3]); plot.label(ctx, `DCL ${r.dcl} ms`, X(r.dcl) + 6, y - 2, { size: 12, weight: 800, color: GREEN }); });
        for (let t = 0; t <= MX; t += 50) plot.label(ctx, `${t}`, X(t), 410, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, 'ms', 940, 410, { size: 11, color: th.muted });
        head.innerHTML = `<span class="ht-pill">SCRIPT LOADING</span><span class="ht-pill b">download ${DL} ms</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'script download time (ms)', 20, 200, 10, DL, v => { DL = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)} ms`);
    return { frames: build(), render };
  });
})();
