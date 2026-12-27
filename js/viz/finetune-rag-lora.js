/* VisualCS simulation — adapting an LLM: the four options, trainable parameters by LoRA rank on a log scale, GPU memory for full / LoRA / QLoRA, a toy rank-2 update learned by rank-1, -2 and -4 adapters with loss curves, singular values and heat maps, the few-shot vs fine-tune break-even, and a decision guide (sliders: LoRA rank, few-shot examples), from VCS.adapt */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('finetune-rag-lora', function (kit) {
    const A = VCS.adapt, plot = VCS.plot, CFG = A.CFG, P = A.params();
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Adapting a language model');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const TOYS = [1, 2, 4].map(r => A.toy(r)), SV = A.singular(TOYS[1].dW, 4);
    const RANKS = [1, 2, 4, 8, 16, 32, 64];
    let ri = 3, k = 5;
    const fmt = n => n >= 1e9 ? (n / 1e9).toFixed(2) + ' B' : n >= 1e6 ? (n / 1e6).toFixed(2) + ' M' : n.toLocaleString('en');
    function build() {
      const r = RANKS[ri], f = [], lp = A.loraParams(CFG, r, 2), m = A.memory(CFG, r, 2), be = A.breakEven(k, 200, 50e6);
      f.push({ s: 0, kind: 'options', t: 'prompting (instructions + examples) · RAG (retrieved documents) · full fine-tuning (all weights) · LoRA (frozen weights + low-rank B·A)', x: 'Facts → retrieval; behaviour → fine-tuning; start with prompting.' });
      f.push({ s: 1, kind: 'params', r, t: `rank ${r} on query + value: 32 × 2 × 2 × 4 096 × ${r} = ${fmt(lp)} trainable of ${fmt(P.total)} (${(lp / P.total * 100).toFixed(3)} %)`, x: 'Each d×d matrix (16.8 M numbers) is updated through two thin d×r matrices.' });
      f.push({ s: 2, kind: 'memory', m, r, t: `weights + gradients + Adam: full ${(m.full / 1e9).toFixed(1)} GB · LoRA ${(m.lora / 1e9).toFixed(2)} GB · QLoRA ${(m.qlora / 1e9).toFixed(2)} GB (activations extra)`, x: 'Frozen weights need no gradients or optimiser state, which is where the 16 bytes per parameter go.' });
      [1, 2].forEach(st => f.push({ s: 3, kind: 'toy', st, t: st === 1 ? `toy ΔW (8×8) singular values ${SV.map(x => x.toFixed(2)).join(', ')} → true rank 2` : TOYS.map(t => `rank ${t.r}: ${t.trainable} params, MSE ${t.final.toFixed(3)}`).join(' · '), x: st === 1 ? 'Only two directions carry signal; a rank-2 adapter can represent ΔW exactly.' : 'Rank 1 captures the biggest direction and plateaus; rank 2 and 4 reach zero.' }));
      f.push({ s: 4, kind: 'breakeven', be, t: `${k} examples × 200 tokens = ${be.perCall.toLocaleString('en')} extra tokens per call; fine-tune ≈ 50 M token-equivalents → break-even after ${be.calls.toLocaleString('en')} calls`, x: 'Below the crossing, keep prompting; above it, fine-tuning is cheaper if quality is equal.' });
      f.push({ s: 5, kind: 'guide', t: 'fresh facts → RAG · format/style → LoRA · quick start → prompt · new domain, big budget → full fine-tune', x: 'The approaches combine: prompt + RAG + a small adapter is common.', end: true });
      return f;
    }
    function heat(ctx, M, x0, y0, cs, lab, th) { const mx = 1.2; M.forEach((row, i) => row.forEach((v, j) => { ctx.fillStyle = VCS.rgba(v >= 0 ? BLUE : RED, Math.min(1, Math.abs(v) / mx)); ctx.fillRect(x0 + j * cs, y0 + i * cs, cs - 1, cs - 1); })); plot.label(ctx, lab, x0, y0 - 8, { size: 12, weight: 800, color: th.text }); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), r = RANKS[ri];
      if (fr.kind === 'options') {
        [['Prompting', 'instructions + few-shot', 'no training · tokens every call', AMBER], ['RAG', 'retrieve docs into prompt', 'fresh, citable facts', BLUE], ['Full fine-tune', 'update all 6.74 B weights', '≈ 108 GB · one copy per task', RED], ['LoRA / QLoRA', 'freeze W₀, train B·A', '0.06 % params · MB-size adapters', GREEN]].forEach(([n, a, b, c], j) => { const x = 30 + j * 242; ctx.fillStyle = VCS.rgba(c, 0.15); ctx.fillRect(x, 80, 225, 220); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, 80, 225, 220); plot.label(ctx, n, x + 112, 120, { size: 17, weight: 800, align: 'center', color: c }); plot.label(ctx, a, x + 112, 170, { size: 13, align: 'center', color: th.text }); plot.label(ctx, b, x + 112, 210, { size: 12, align: 'center', color: th.muted }); });
        plot.label(ctx, 'changes the context', 150, 340, { size: 13, weight: 800, align: 'center', color: AMBER }); plot.arrow(ctx, 40, 320, 500, 320, AMBER, { w: 2 });
        plot.label(ctx, 'changes the weights', 640, 340, { size: 13, weight: 800, align: 'center', color: GREEN }); plot.arrow(ctx, 520, 320, 990, 320, GREEN, { w: 2 });
        head.innerHTML = '<span class="ht-pill">OPTIONS</span>';
      } else if (fr.kind === 'params') {
        const X = v => 120 + Math.log10(v) / 10 * 820;
        for (let e = 3; e <= 10; e++) { plot.line(ctx, [[X(10 ** e), 40], [X(10 ** e), 380]], th.grid, 1); plot.label(ctx, `10^${e}`, X(10 ** e), 400, { size: 11, align: 'center', color: th.muted }); }
        RANKS.forEach((rr, j) => { const lp = A.loraParams(CFG, rr, 2), y = 50 + j * 44; ctx.fillStyle = VCS.rgba(rr === r ? GREEN : SLATE, rr === r ? 0.7 : 0.35); ctx.fillRect(X(1000), y, X(lp) - X(1000), 30); plot.label(ctx, `r = ${rr}`, 110, y + 20, { size: 12, weight: 800, align: 'right', color: th.text }); plot.label(ctx, fmt(lp), X(lp) + 8, y + 20, { size: 12, mono: true, color: th.text }); });
        plot.line(ctx, [[X(P.total), 40], [X(P.total), 380]], RED, 3); plot.label(ctx, `full model ${fmt(P.total)}`, X(P.total) - 6, 34, { size: 13, weight: 800, align: 'right', color: RED });
        plot.label(ctx, 'trainable parameters (log scale)', 530, 428, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">PARAMETERS</span><span class="ht-pill g">r = ${r}</span>`;
      } else if (fr.kind === 'memory') {
        const m = fr.m, mx = 110e9, rows = [['Full fine-tune (16 B/param)', m.full, RED], [`LoRA r = ${fr.r} (bf16 base)`, m.lora, BLUE], [`QLoRA r = ${fr.r} (4-bit base)`, m.qlora, GREEN]];
        rows.forEach(([n, v, c], j) => { const y = 70 + j * 100; plot.label(ctx, n, 40, y - 10, { size: 14, weight: 800, color: c }); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(40, y, v / mx * 800, 44); plot.label(ctx, (v / 1e9).toFixed(v < 10e9 ? 2 : 1) + ' GB', 50 + v / mx * 800, y + 28, { size: 15, weight: 800, mono: true, color: c }); });
        [24, 80].forEach(g => { const x = 40 + g * 1e9 / mx * 800; plot.line(ctx, [[x, 50], [x, 370]], th.muted, 1.5, [5, 4]); plot.label(ctx, `${g} GB GPU`, x + 4, 390, { size: 12, color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">MEMORY</span>';
      } else if (fr.kind === 'toy') {
        if (fr.st === 1) {
          heat(ctx, TOYS[1].dW, 40, 60, 30, 'target ΔW (8×8)', th);
          SV.forEach((s, j) => { const x = 360 + j * 80; ctx.fillStyle = VCS.rgba(j < 2 ? PURPLE : SLATE, 0.6); ctx.fillRect(x, 320 - s * 70, 50, s * 70 + 1); plot.label(ctx, `σ${j + 1} ${s.toFixed(2)}`, x + 25, 342, { size: 12, weight: 800, align: 'center', color: j < 2 ? PURPLE : th.muted }); });
          plot.label(ctx, 'singular values', 360, 60, { size: 13, weight: 800, color: th.text });
          heat(ctx, TOYS[0].BA, 720, 60, 30, 'rank-1 B·A', th);
        } else {
          const bx = { x: 70, y: 40, w: 520, h: 330 }, Y = v => bx.y + bx.h - Math.min(1.5, v) / 1.5 * bx.h, X = e => bx.x + e / 300 * bx.w;
          [0, 0.5, 1, 1.5].forEach(v => { plot.line(ctx, [[bx.x, Y(v)], [bx.x + bx.w, Y(v)]], th.grid, 1); plot.label(ctx, v.toFixed(1), bx.x - 6, Y(v) + 4, { size: 11, align: 'right', color: th.muted }); });
          [0, 100, 200, 300].forEach(e => plot.label(ctx, String(e), X(e), bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted }));
          plot.label(ctx, 'step', bx.x + bx.w / 2, bx.y + bx.h + 34, { size: 12, align: 'center', color: th.muted });
          const cols = [RED, GREEN, BLUE]; TOYS.forEach((t, j) => { plot.line(ctx, t.hist.map(h => [X(h.ep), Y(h.loss)]), cols[j], 3, j === 2 ? [6, 4] : null); plot.label(ctx, `rank ${t.r}: ${t.trainable} params → MSE ${t.final.toFixed(3)}`, 620, 80 + j * 30, { size: 13, weight: 800, color: cols[j] }); });
          heat(ctx, TOYS[1].BA, 640, 210, 22, 'rank-2 B·A (= ΔW)', th);
        }
        head.innerHTML = '<span class="ht-pill">LOW-RANK UPDATE</span>';
      } else if (fr.kind === 'breakeven') {
        const be = fr.be, nMax = Math.max(100000, be.calls * 2), bx = { x: 90, y: 40, w: 620, h: 320 }, X = n => bx.x + n / nMax * bx.w, cMax = Math.max(be.perCall * nMax, 60e6), Y = c => bx.y + bx.h - c / cMax * bx.h;
        for (let j = 0; j <= 4; j++) { const n = nMax * j / 4; plot.label(ctx, Math.round(n).toLocaleString('en'), X(n), bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted }); plot.line(ctx, [[bx.x, Y(cMax * j / 4)], [bx.x + bx.w, Y(cMax * j / 4)]], th.grid, 1); plot.label(ctx, (cMax * j / 4 / 1e6).toFixed(0) + ' M', bx.x - 6, Y(cMax * j / 4) + 4, { size: 11, align: 'right', color: th.muted }); }
        plot.line(ctx, [[X(0), Y(0)], [X(nMax), Y(be.perCall * nMax)]], AMBER, 3); plot.line(ctx, [[X(0), Y(50e6)], [X(nMax), Y(50e6)]], GREEN, 3);
        if (be.perCall) { plot.circle(ctx, X(be.calls), Y(50e6), 7, RED, { fill: true }); plot.label(ctx, `${be.calls.toLocaleString('en')} calls`, X(be.calls) + 10, Y(50e6) - 10, { size: 13, weight: 800, color: RED }); }
        plot.label(ctx, 'calls', bx.x + bx.w / 2, bx.y + bx.h + 34, { size: 12, align: 'center', color: th.muted });
        plot.label(ctx, `extra prompt tokens (${k}-shot)`, 740, 80, { size: 13, weight: 800, color: AMBER }); plot.label(ctx, 'one-off fine-tune cost', 740, 110, { size: 13, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">BREAK-EVEN</span><span class="ht-pill b">${k} examples</span>`;
      } else {
        plot.table(ctx, 30, 40, [['Need', 'Prompt', 'RAG', 'LoRA', 'Full FT'], ['Fresh / private facts', '~', '✔', '✘', '✘'], ['Citations', '✘', '✔', '✘', '✘'], ['Output format, style', '~', '✘', '✔', '✔'], ['No training data', '✔', '✔', '✘', '✘'], ['One GPU', '✔', '✔', '✔', '✘'], ['New domain at scale', '✘', '~', '~', '✔']], { colW: [260, 150, 150, 150, 150], rowH: 50, head: true, size: 14, color: (r2, c) => { const v = r2 && c ? ['✔', '✘', '~'].indexOf([['~', '✔', '✘', '✘'], ['✘', '✔', '✘', '✘'], ['~', '✘', '✔', '✔'], ['✔', '✔', '✘', '✘'], ['✔', '✔', '✔', '✘'], ['✘', '~', '~', '✔']][r2 - 1][c - 1]) : -1; return v === 0 ? GREEN : v === 1 ? RED : v === 2 ? AMBER : null; } });
        head.innerHTML = '<span class="ht-pill">DECIDE</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'LoRA rank', 0, 6, 1, ri, v => { ri = Math.round(v); kit.setFrames(build(), true); }, v => String(RANKS[Math.round(v)]));
    kit.slider(ctrl, 'few-shot examples', 1, 10, 1, k, v => { k = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
