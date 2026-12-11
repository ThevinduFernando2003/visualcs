/* VisualCS simulation — sliding convolution with every multiply-sum, ReLU, max pooling */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cnn', function (kit) {
    const C = VCS.conv, f1 = v => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(1));
    let kname = 'vertical edge', stride = 1, pad = 0;
    const box = kit.h('div', { style: 'padding:.5rem;overflow-x:auto' }); kit.stage.appendChild(box);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const calc = kit.h('div', { style: 'padding:.2rem .9rem .8rem' }); kit.below.appendChild(calc);
    let out, rel, pool;
    function build() {
      const K = C.kernels[kname];
      out = C.run(C.image, K, stride, pad); rel = C.relu(out); pool = out.length >= 2 ? C.maxpool(rel) : rel;
      const o = out.length, fr = [{ s: 0, t: 'Input image and kernel', x: `8×8 image of a “7” and a 3×3 <b>${kname}</b> kernel. Output size = ⌊(8 + 2×${pad} − 3)/${stride}⌋ + 1 = <b>${o}</b>.`, pos: null, upto: -1 }];
      let k = 0;
      for (let i = 0; i < o; i++) for (let j = 0; j < o; j++) {
        const detailed = k < 3, rowEnd = j === o - 1;
        if (detailed || rowEnd) fr.push({ s: k === 0 ? 1 : 2, t: detailed ? `Output (${i}, ${j}): multiply and sum` : `Row ${i} complete`, x: detailed ? 'The 3×3 window is multiplied element-wise by the kernel and the nine products are summed (see the calculation below).' : `The kernel slid along row ${i} with stride ${stride}, reusing the same 9 weights at every position.`, pos: [i, j], upto: k });
        k++;
      }
      fr.push({ s: 3, t: 'ReLU: negatives → 0', x: 'Only positive responses (pattern present) survive.', relu: true, upto: k });
      fr.push({ s: 4, t: '2×2 max pooling', x: `Each 2×2 block keeps its maximum: ${o}×${o} → ${pool.length}×${pool.length}.`, relu: true, pool: true, upto: k });
      fr.push({ s: 5, t: 'Many filters, then a classifier', x: 'A real layer learns dozens of kernels at once, producing a stack of feature maps; later layers combine them, and a dense + softmax head outputs digit probabilities.', relu: true, pool: true, all: true, upto: k });
      return fr;
    }
    const cell = (v, opts = {}) => `<td style="width:30px;height:30px;text-align:center;font:600 11px var(--mono);border:1px solid var(--border);background:${opts.bg || 'var(--surface)'};color:${opts.color || 'var(--text)'};${opts.ring ? 'box-shadow:inset 0 0 0 3px var(--tp);' : ''}">${v}</td>`;
    const heat = (v, max) => { const t = max ? Math.max(-1, Math.min(1, v / max)) : 0; return t >= 0 ? `rgba(220,38,38,${0.08 + 0.6 * t})` : `rgba(37,99,235,${0.08 + 0.6 * -t})`; };
    function grid(title, M, opts = {}) {
      const max = Math.max(1, ...M.flat().map(Math.abs));
      return `<div><div class="sim-cap">${title}</div><table style="border-collapse:collapse">${M.map((r, i) => `<tr>${r.map((v, j) => cell(v === null ? '' : f1(v), { bg: v === null ? 'var(--surface-2)' : opts.img ? (v ? 'rgba(15,23,42,.85)' : 'var(--surface)') : heat(v, max), color: opts.img && v ? '#fff' : 'var(--text)', ring: opts.ring && opts.ring(i, j) })).join('')}</tr>`).join('')}</table></div>`;
    }
    function render(i, f) {
      const K = C.kernels[kname], o = out.length;
      const padded = Array.from({ length: 8 + 2 * pad }, (_, r) => Array.from({ length: 8 + 2 * pad }, (_, c) => { const rr = r - pad, cc = c - pad; return rr < 0 || cc < 0 || rr >= 8 || cc >= 8 ? (pad ? 0 : null) : C.image[rr][cc]; }));
      const win = f.pos ? (r, c) => r >= f.pos[0] * stride && r < f.pos[0] * stride + 3 && c >= f.pos[1] * stride && c < f.pos[1] * stride + 3 : () => false;
      const partial = out.map((r, a) => r.map((v, b) => (a * o + b <= f.upto ? v : null)));
      let html = `<div style="display:flex;gap:1.2rem;align-items:flex-start;flex-wrap:wrap">${grid(`Input${pad ? ' (zero-padded)' : ''}`, padded, { img: true, ring: win })}${grid('Kernel 3×3', K.map(r => r.map(v => Math.round(v * 100) / 100)))}${grid(f.relu ? 'Feature map after ReLU' : `Feature map ${o}×${o}`, f.relu ? rel : partial, { ring: (a, b) => f.pos && a === f.pos[0] && b === f.pos[1] })}${f.pool ? grid(`Max pooled ${pool.length}×${pool.length}`, pool) : ''}</div>`;
      if (f.all) {
        const others = Object.keys(C.kernels).filter(k => k !== kname).slice(0, 2);
        html += `<div style="display:flex;gap:1.2rem;margin-top:.8rem;flex-wrap:wrap">${others.map(k => grid(`Map from “${k}” kernel (ReLU)`, C.relu(C.run(C.image, C.kernels[k], stride, pad)))).join('')}</div>`;
      }
      box.innerHTML = html;
      if (f.pos) {
        const [a, b] = f.pos; const at = (r, c) => { const rr = a * stride - pad + r, cc = b * stride - pad + c; return rr < 0 || cc < 0 || rr >= 8 || cc >= 8 ? 0 : C.image[rr][cc]; };
        calc.innerHTML = `<div class="calc">y[${a},${b}] = ${[0, 1, 2].map(r => [0, 1, 2].map(c => `${at(r, c)}×${f1(K[r][c])}`).join(' + ')).join('\n        + ')}\n        = <span class="hl">${f1(out[a][b])}</span></div>`;
      } else calc.innerHTML = '';
    }
    kit.caption('Kernel');
    const kb = {};
    Object.keys(C.kernels).forEach(k => { kb[k] = kit.button(k, () => { kname = k; Object.values(kb).forEach(b => b.classList.toggle('on', b === kb[k])); kit.setFrames(build()); }); });
    kb[kname].classList.add('on');
    kit.slider(ctrl, 'stride', 1, 2, 1, stride, v => { stride = v; kit.setFrames(build()); });
    kit.slider(ctrl, 'padding', 0, 1, 1, pad, v => { pad = v; kit.setFrames(build()); });
    return { frames: build(), render };
  });
})();
