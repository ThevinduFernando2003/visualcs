/* VisualCS simulation — LLM fundamentals: a sinusoidal positional-encoding heatmap (positions × dimensions) and “I love AI” embeddings + PE, the next-token distribution after “The cat sat on the” reshaped by temperature, top-k and top-p (sliders) with kept tokens and entropy, top-2 mixture-of-experts routing, and a memory budget (weights in FP16 / INT8 / 4-bit, KV cache vs context length, LoRA parameters); from VCS.aml */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('llm-fundamentals', function (kit) {
    const A = VCS.aml, plot = VCS.plot, D = A.DATA;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'LLM fundamentals');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let T = 1, K = 0, P = 1, ctxLen = 4096;
    function build() {
      const f = [], sd = A.sampleDist(D.llm.tokens, D.llm.logits, { T, k: K || undefined, p: P }), moe = A.moeGate([1.2, -0.3, 2.0, 0.4], 2);
      f.push({ s: 1, pe: true, t: 'Positional encodings: even dimensions sin(pos/10000^(2i/d)), odd dimensions cos(…), d = 16, positions 0–31.', x: 'Low dimensions oscillate fast, high dimensions slowly, so every position gets a unique pattern.' });
      const pe = [0, 1, 2].map(p => A.posEnc(p, 4)); f.push({ s: 1, emb: true, pe4: pe, t: D.pe.words.map((w, p) => `${w}: [${D.pe.emb[p].join(', ')}] + [${pe[p].map(v => v.toFixed(3)).join(', ')}]`).join(' · '), x: 'Same word at a different position → different input vector.' });
      f.push({ s: 3, sd, t: `T = ${T}${K ? `, top-k = ${K}` : ''}${P < 1 ? `, top-p = ${P}` : ''}: kept ${sd.kept.join(', ')} · greedy pick “${sd.greedy}” · entropy ${sd.entropy.toFixed(2)} bits`, x: 'Temperature reshapes the distribution; top-k / top-p remove the tail and renormalise.' });
      f.push({ s: 5, moe, t: `Router logits (1.2, −0.3, 2.0, 0.4) → top-2 experts ${moe.experts.map(e => e + 1).join(' and ')} with weights ${moe.weights.map(v => v.toFixed(2)).join(' / ')}; experts 2 and 4 are skipped for this token`, x: 'Total parameters grow with the number of experts; compute per token grows only with k.' });
      const kv = A.kvCache({ layers: 32, heads: 32, dHead: 128, seq: ctxLen, batch: 1, bytes: 2 }), L = A.lora(4096, 4096, 8);
      f.push({ s: 5, mem: { kv, L }, t: `7B model: weights FP16 14 GB · INT8 7 GB · 4-bit 3.5 GB; KV cache at ${ctxLen} tokens = ${(kv / 2 ** 30).toFixed(2)} GiB per sequence; LoRA r = 8 per 4096² matrix: ${L.lora.toLocaleString()} params (${(L.ratio * 100).toFixed(2)}%)`, x: 'KV cache = 2 × layers × heads × head-dim × tokens × batch × bytes.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.pe) {
        const npos = 32, d = 16, cw = 26, ch = 20, x0 = 120, y0 = 40;
        for (let p = 0; p < npos; p++) { const v = A.posEnc(p, d); for (let j = 0; j < d; j++) { const c = v[j] >= 0 ? BLUE : RED; ctx.save(); ctx.fillStyle = VCS.rgba(c, Math.abs(v[j]) * 0.85 + 0.05); ctx.fillRect(x0 + p * cw, y0 + j * ch, cw - 1, ch - 1); ctx.restore(); } if (p % 4 === 0) plot.label(ctx, String(p), x0 + p * cw + cw / 2, y0 + d * ch + 16, { size: 11, align: 'center', color: th.muted }); }
        for (let j = 0; j < d; j++) plot.label(ctx, `${j % 2 ? 'cos' : 'sin'} ${j}`, x0 - 8, y0 + j * ch + 14, { size: 10, align: 'right', mono: true, color: th.muted });
        plot.label(ctx, 'position →', x0, y0 + d * ch + 34, { size: 12, color: th.muted }); plot.label(ctx, 'blue = positive · red = negative', x0 + 500, y0 + d * ch + 34, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">POSITIONAL ENCODING</span><span class="ht-pill b">d = 16</span><span class="ht-pill g">sin / cos</span>';
      } else if (fr.emb) {
        const rows = [['word', 'embedding', 'PE(pos)', 'sum = input'], ...D.pe.words.map((w, p) => [`${w} (pos ${p})`, `[${D.pe.emb[p].join(', ')}]`, `[${fr.pe4[p].map(v => v.toFixed(3)).join(', ')}]`, `[${D.pe.emb[p].map((v, j) => (v + fr.pe4[p][j]).toFixed(3)).join(', ')}]`])];
        plot.table(ctx, 40, 60, rows, { colW: [130, 230, 270, 290], rowH: 50, head: true, size: 13 });
        plot.label(ctx, 'Swap word order (“AI love I”) and the sums change, so attention can tell the sentences apart.', 40, 300, { size: 14, weight: 800, color: PURPLE });
        head.innerHTML = '<span class="ht-pill">INPUT VECTORS</span><span class="ht-pill b">embedding + PE</span><span class="ht-pill g">“I love AI”</span>';
      } else if (fr.sd) {
        const sd = fr.sd, toks = D.llm.tokens, bx = 80, by = 50, bw = 840, bh = 280, gw = bw / toks.length;
        plot.label(ctx, `“${D.llm.prompt} ___”`, bx, 28, { size: 16, weight: 800, mono: true, color: PURPLE });
        toks.forEach((tk, q) => { const p = sd.p[q], qq = sd.q[q], x = bx + q * gw; ctx.save(); ctx.fillStyle = VCS.rgba(th.muted, 0.25); ctx.fillRect(x + 10, by + bh - p * bh, gw / 2 - 14, p * bh); ctx.fillStyle = VCS.rgba(qq > 0 ? GREEN : RED, qq > 0 ? 0.85 : 0.3); ctx.fillRect(x + gw / 2, by + bh - qq * bh, gw / 2 - 14, qq * bh); ctx.restore();
          plot.label(ctx, p.toFixed(3), x + gw / 4, by + bh - p * bh - 6, { size: 11, align: 'center', mono: true, color: th.muted }); plot.label(ctx, qq.toFixed(3), x + 3 * gw / 4 - 7, by + bh - qq * bh - 6, { size: 12, align: 'center', mono: true, weight: 800, color: qq > 0 ? GREEN : RED });
          plot.label(ctx, tk, x + gw / 2, by + bh + 20, { size: 14, weight: 800, align: 'center', mono: true }); plot.label(ctx, `z = ${D.llm.logits[q]}`, x + gw / 2, by + bh + 38, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, '■ softmax(z/T)   ■ after top-k / top-p (renormalised)', bx + 400, 28, { size: 12, weight: 800, color: th.muted });
        head.innerHTML = `<span class="ht-pill">SAMPLING</span><span class="ht-pill b">T = ${T}</span><span class="ht-pill g">${fr.sd.kept.length} token${fr.sd.kept.length > 1 ? 's' : ''} kept</span>`;
      } else if (fr.moe) {
        const m = fr.moe, rl = [1.2, -0.3, 2.0, 0.4];
        plot.label(ctx, 'token “cat”', 80, 210, { size: 16, weight: 800, color: BLUE, bg: VCS.rgba(BLUE, 0.12) });
        plot.label(ctx, 'router', 260, 210, { size: 15, weight: 800, color: PURPLE, bg: VCS.rgba(PURPLE, 0.12) }); plot.arrow(ctx, 190, 205, 250, 205, th.muted, { w: 2 });
        rl.forEach((z, e) => { const y = 70 + e * 95, sel = m.experts.indexOf(e), on = sel >= 0; plot.arrow(ctx, 330, 205, 520, y, on ? GREEN : VCS.rgba(th.muted, 0.35), { w: on ? 3 : 1.5, label: on ? `w = ${m.weights[sel].toFixed(2)}` : `z = ${z}` }); plot.label(ctx, `expert ${e + 1} (FFN)`, 530, y + 5, { size: 14, weight: 800, color: on ? GREEN : th.muted, bg: on ? VCS.rgba(GREEN, 0.15) : null }); if (on) plot.arrow(ctx, 690, y, 820, 205, GREEN, { w: 2.5 }); });
        plot.label(ctx, 'Σ w·expert(x)', 830, 210, { size: 15, weight: 800, color: AMBER, bg: VCS.rgba(AMBER, 0.15) });
        head.innerHTML = '<span class="ht-pill">MIXTURE OF EXPERTS</span><span class="ht-pill b">top-2 of 4</span><span class="ht-pill g">sparse compute</span>';
      } else if (fr.mem) {
        const items = [['weights FP16 (7B × 2 B)', 14, BLUE], ['weights INT8', 7, BLUE], ['weights 4-bit', 3.5, BLUE], [`KV cache ${ctxLen} tok × 1`, fr.mem.kv / 1e9, AMBER], [`KV cache ${ctxLen} tok × 8 batch`, fr.mem.kv * 8 / 1e9, RED]], mx = Math.max(...items.map(x => x[1]), 16);
        items.forEach(([n, v, c], q) => { const y = 50 + q * 58, w = v / mx * 560; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.75); ctx.fillRect(300, y, w, 36); ctx.restore(); plot.label(ctx, n, 290, y + 24, { size: 13, weight: 800, align: 'right' }); plot.label(ctx, `${v.toFixed(2)} GB`, 308 + w, y + 24, { size: 13, weight: 800, mono: true }); });
        plot.label(ctx, `LoRA r = 8 on a 4096 × 4096 projection: ${fr.mem.L.lora.toLocaleString()} trainable vs ${fr.mem.L.full.toLocaleString()} (${(fr.mem.L.ratio * 100).toFixed(2)}%)`, 60, 360, { size: 14, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">GPU MEMORY</span><span class="ht-pill b">context ${ctxLen}</span><span class="ht-pill g">KV ${(fr.mem.kv / 2 ** 30).toFixed(2)} GiB</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'temperature T', 0.1, 3, 0.1, T, v => { T = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => (+v).toFixed(1));
    kit.slider(ctrl, 'top-k (0 = off)', 0, 6, 1, K, v => { K = +v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'top-p', 0.1, 1, 0.05, P, v => { P = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    kit.slider(ctrl, 'context length (tokens)', 512, 32768, 512, ctxLen, v => { ctxLen = +v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
