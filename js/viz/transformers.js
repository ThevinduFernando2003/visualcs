/* VisualCS simulation — self-attention step by step with heat map, causal mask and scaling toggle */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('transformers', function (kit) {
    const A = VCS.attn, T = A.tokens, f = v => VCS.fmt(v, 2);
    let causal = false, scaled = true, sel = 2;
    const box = kit.h('div', { style: 'padding:.5rem;overflow-x:auto' }); kit.stage.appendChild(box);
    function compute() {
      const r = A.run(causal);
      if (!scaled) { r.S = r.S.map(row => row.map(v => (isFinite(v) ? v * 2 : v))); r.W = r.S.map(row => A.softmax(row)); r.O = r.W.map(w => [0, 1, 2, 3].map(m => w.reduce((s, a, j) => s + a * r.V[j][m], 0))); }
      return r;
    }
    function build() {
      return [
        { s: 0, t: 'Tokenise', x: 'The sentence is split into 6 tokens. IDs here are illustrative; real tokenisers (BPE) map sub-word pieces to IDs in a vocabulary of ~50,000–200,000 — note both “the” tokens share one ID.', v: 'tok' },
        { s: 1, t: 'Embeddings + positional encoding', x: 'Each token becomes a vector (here 4 dims: animal, action, place, function-word) plus a small sinusoidal position vector, so “the” at position 0 and 4 differ slightly.', v: 'emb' },
        { s: 2, t: 'Project to queries, keys and values', x: 'Q = XW_Q, K = XW_K, V = XW_V. W_Q is set so that the verb “sat” asks for animals (a high animal component in its query).', v: 'qkv' },
        { s: 3, t: 'Scores: every query · every key / √d', x: `Each cell is q_i·k_j${scaled ? ' / √4' : ' (unscaled)'}. Row = the token that is looking; column = the token being looked at.`, v: 'scores' },
        { s: 4, t: causal ? 'Causal mask + softmax' : 'Softmax each row', x: causal ? 'Future positions are set to −∞ before softmax, so they get weight 0 — each token can only use the past (GPT-style).' : 'Softmax turns each row into weights that sum to 1. Darker = more attention.', v: 'weights' },
        { s: 5, t: `Output for “${T[sel]}” = weighted sum of values`, x: 'Click any row of the heat map to choose another token. Its new vector mixes in information from the tokens it attends to.', v: 'output' },
        { s: 6, t: 'Many heads, many layers', x: 'A real model runs ~12–128 heads per layer in parallel, each with its own W_Q, W_K, W_V, then a feed-forward network, residual connections and layer norm — repeated for dozens of layers.', v: 'heads' },
        { s: 7, t: 'Predict the next token', x: 'The final vector of the last position goes through a linear layer and softmax over the vocabulary. Illustrative output after “the cat sat on the”: the model assigns most probability to “mat”.', v: 'next' }
      ];
    }
    const vecCells = v => v.map(x => `<td class="num" style="background:${VCS.rgba(x >= 0 ? '#dc2626' : '#2563eb', Math.min(0.55, Math.abs(x) / 2.5))}">${f(x)}</td>`).join('');
    function heat(M, title, mask) {
      return `<div><div class="sim-cap">${title}</div><table class="data" style="width:auto"><thead><tr><th>query ↓ key →</th>${T.map((t, j) => `<th class="num">${t}<sub>${j}</sub></th>`).join('')}</tr></thead><tbody>${M.map((row, i) => `<tr data-row="${i}" style="cursor:pointer" class="${i === sel ? 'hl' : ''}"><td><b>${T[i]}<sub>${i}</sub></b></td>${row.map(v => `<td class="num" style="background:${isFinite(v) ? VCS.rgba(VCS.color('p'), Math.max(0, Math.min(0.85, mask ? v : (v + 0.5) / 3))) : 'var(--surface-3)'};color:${isFinite(v) && (mask ? v : (v + 0.5) / 3) > 0.5 ? '#fff' : 'var(--text)'}">${isFinite(v) ? f(v) : '−∞'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    function render(i, fr) {
      const r = compute(); let html = '';
      const tokRow = `<div class="row" style="gap:.4rem;margin-bottom:.6rem">${T.map((t, k) => `<span class="chip ${k === sel ? 'tp' : ''}" style="font-size:.95rem">${t}<sub>${k}</sub>${fr.v === 'tok' ? ` <span class="faint">id ${({ the: 101, cat: 204, sat: 315, on: 87, mat: 422 })[t]}</span>` : ''}</span>`).join('')}</div>`;
      html += tokRow;
      if (fr.v === 'emb') html += `<table class="data" style="width:auto"><thead><tr><th>token</th>${A.dims.map(d => `<th class="num">${d}</th>`).join('')}</tr></thead><tbody>${T.map((t, k) => `<tr><td>${t}<sub>${k}</sub></td>${vecCells(r.X[k])}</tr>`).join('')}</tbody></table>`;
      if (fr.v === 'qkv') html += `<div class="grid g-3">${[['Q (what I look for)', r.Q], ['K (what I offer)', r.K], ['V (my content)', r.V]].map(([n, M]) => `<div><div class="sim-cap">${n}</div><table class="data" style="width:auto"><tbody>${M.map((v, k) => `<tr class="${k === sel ? 'hl' : ''}"><td>${T[k]}<sub>${k}</sub></td>${vecCells(v)}</tr>`).join('')}</tbody></table></div>`).join('')}</div>`;
      if (fr.v === 'scores') html += heat(r.S, `Scores ${scaled ? 'QKᵀ/√d' : 'QKᵀ'}${causal ? ' with causal mask' : ''}`, false);
      if (['weights', 'output', 'heads', 'next'].includes(fr.v)) html += heat(r.W, 'Attention weights (rows sum to 1)', true);
      if (fr.v === 'output') {
        const w = r.W[sel];
        html += `<div class="calc">out(${T[sel]}) = ${T.map((t, k) => `${f(w[k])}×v(${t}${k})`).join(' + ')}\n= [${r.O[sel].map(f).join(', ')}]   (animal, action, place, function)</div><div class="row" style="align-items:flex-end;gap:.5rem;height:110px">${T.map((t, k) => `<div style="text-align:center;flex:1"><div style="height:${w[k] * 90}px;background:var(--tp);border-radius:6px 6px 0 0"></div><small>${t}${k} ${f(w[k])}</small></div>`).join('')}</div>`;
      }
      if (fr.v === 'heads') html += `<div class="row mt-1">${['subject-finder (this head)', 'previous-token head', 'noun-phrase head', 'copying head'].map((h, k) => `<span class="chip ${k ? '' : 'tp'}">head ${k + 1}: ${h}</span>`).join('')}</div><p class="faint mt-1">Head roles shown are typical patterns researchers have found in trained models; this toy page computes only head 1.</p>`;
      if (fr.v === 'next') { const logits = { mat: 3.1, floor: 1.9, sofa: 1.6, cat: 0.4, the: -0.5 }; const p = A.softmax(Object.values(logits)); html += `<div class="sim-cap">Illustrative next-token distribution after “the cat sat on the”</div>${Object.keys(logits).map((k, j) => `<div class="mbar ${j ? '' : 'best'}"><span>${k}</span><span class="track"><i style="width:${p[j] * 100}%"></i></span><span class="sc">${f(p[j])}</span></div>`).join('')}`; }
      box.innerHTML = html;
      box.querySelectorAll('[data-row]').forEach(tr => tr.addEventListener('click', () => { sel = +tr.dataset.row; kit.goTo(5); }));
    }
    kit.caption('Options');
    const cb = kit.button('⬜ Causal mask', () => { causal = !causal; cb.textContent = (causal ? '✅' : '⬜') + ' Causal mask'; kit.setFrames(build(), true); });
    const sb = kit.button('✅ √d scaling', () => { scaled = !scaled; sb.textContent = (scaled ? '✅' : '⬜') + ' √d scaling'; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
