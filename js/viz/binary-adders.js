/* VisualCS simulation — 4-bit ripple-carry adder/subtractor with carry ripple, flags and lookahead timing */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('binary-adders', function (kit) {
    const A = VCS.adder;
    const box = kit.h('div', { class: 'rca' }); kit.stage.appendChild(box);
    const info = kit.h('div', { class: 'rca-info' }); kit.stage.appendChild(info);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let a = 6, b = 3, sub = false, R;
    function build() {
      R = A.rca(a, b, sub, 4);
      const fr = [
        { s: 0, t: `Operands: ${a} ${sub ? '−' : '+'} ${b}`, x: `A = ${A.bin(a, 4)} (${a}), B = ${A.bin(b, 4)} (${b}) in 4-bit 2’s complement (range −8 … 7).`, v: 0 },
        { s: 1, t: sub ? 'Subtract: invert B and set C₀ = 1' : 'Add: B passes through, C₀ = 0', x: sub ? `M = 1, so each XOR outputs B̄: ${A.bin(b, 4)} → ${A.bin(~b, 4)}. The +1 enters as the carry into bit 0. A − B = A + B̄ + 1.` : 'M = 0, so the XOR gates pass B unchanged and the carry into bit 0 is 0.', v: 1 }
      ];
      R.bits.forEach(x => fr.push({ s: 2, t: `Full adder bit ${x.i} (t = ${x.t} gate delays)`, x: `A${x.i} = ${x.a}, B′${x.i} = ${x.b}, Cin = ${x.cin}${x.i ? ' (just arrived from bit ' + (x.i - 1) + ')' : ''} → S${x.i} = ${x.a}⊕${x.b}⊕${x.cin} = <b>${x.s}</b>, Cout = <b>${x.cout}</b>${x.g ? ' (generated: both inputs 1)' : x.p && x.cin ? ' (propagated)' : ''}.`, v: 2, k: x.i }));
      fr.push({ s: 3, t: R.overflow ? '⚠ Signed overflow!' : 'Result and flags', x: `S = ${A.bin(R.sum, 4)} = <b>${R.ss}</b> signed (${R.sum} unsigned). C₃ = ${R.bits[3].cin}, C₄ = ${R.cout} → V = <b>${R.overflow}</b>${R.overflow ? `: the true answer ${sub ? R.sa - R.sb : R.sa + R.sb} does not fit in −8 … 7` : ''}. Z = ${R.zero}, N = ${R.sum >> 3 & 1}.`, v: 3 });
      fr.push({ s: 4, t: 'Why lookahead is faster', x: `The ripple adder’s final carry is valid after ${R.rippleDelay} gate delays because each stage waits. A carry-lookahead adder computes every carry from G = A·B and P = A ⊕ B in about ${R.claDelay} delays — for 64 bits: 128 vs ≈ 12.`, v: 4 });
      return fr;
    }
    function draw(i, f) {
      const k = f.v === 2 ? f.k : f.v > 2 ? 4 : -1;
      const fa = R.bits.slice().reverse().map(x => {
        const done = x.i <= k, cur = f.v === 2 && x.i === f.k;
        return `<div class="fa ${done ? 'done' : ''} ${cur ? 'cur' : ''}">
          <div class="fa-in"><span>A${x.i}<b>${f.v >= 0 ? x.a : ''}</b></span><span>B${x.i}<b>${x.b0}</b></span></div>
          <div class="fa-x ${f.v >= 1 ? 'on' : ''}">⊕M → <b>${f.v >= 1 ? x.b : '?'}</b></div>
          <div class="fa-core">FA${x.i}<small>${cur ? 'computing…' : done ? `t=${x.t}` : 'waiting'}</small></div>
          <div class="fa-s">S${x.i} = <b>${done ? x.s : '?'}</b></div>
          <div class="fa-c ${done ? 'on' : ''}" title="carry out">C${x.i + 1}=${done ? x.cout : '?'} ◀</div>
        </div>`;
      }).join('');
      box.innerHTML = `<div class="rca-row"><div class="fa v-box ${f.v >= 3 ? (R.overflow ? 'bad' : 'ok') : ''}"><div class="fa-core">V = C₃⊕C₄<small>${f.v >= 3 ? R.bits[3].cin + '⊕' + R.cout + ' = ' + R.overflow : 'overflow'}</small></div></div>${fa}<div class="fa m-box ${f.v >= 1 ? 'on' : ''}"><div class="fa-core">M = ${R.M}<small>C₀ = ${f.v >= 1 ? R.M : '?'}</small></div></div></div>`;
      const sumBits = R.bits.slice().reverse().map(x => (x.i <= k ? x.s : '?')).join('');
      let h = `<div class="calc">  A  = ${A.bin(a, 4)}   (${R.sa})\n${sub ? '  B̄  = ' + A.bin(~b, 4) + '   (+1 via C₀)' : '  B  = ' + A.bin(b, 4) + '   (' + R.sb + ')'}\n  S  = ${sumBits}${f.v >= 3 ? `   (${R.ss})` : ''}</div>`;
      if (f.v === 4) {
        const n = [4, 8, 16, 32, 64];
        h += `<div class="sim-cap">Final-carry delay (gate delays)</div>${n.map(w => `<div class="bar-row"><span>${w}-bit</span><i class="rip" style="width:${(2 * w / 128) * 100}%">${2 * w}</i></div><div class="bar-row"><span></span><i class="cla" style="width:${Math.max(4, (2 * Math.ceil(Math.log2(w)) + 2) / 128 * 100)}%">${2 * Math.ceil(Math.log2(w)) + 2}</i></div>`).join('')}<p class="faint">■ ripple-carry (2n) · ■ lookahead / prefix (≈ 2·log₂n + 2)</p>`;
      }
      info.innerHTML = h;
    }
    const setS = (inp, v) => { inp.value = v; inp.nextElementSibling.textContent = v; };
    kit.caption('Examples');
    [['6 + 3 (overflow)', 6, 3, false], ['5 − 7', 5, 7, true], ['3 + 2', 3, 2, false], ['−8 − 1', -8, 1, true], ['−5 + −4', -5, -4, false]].forEach(([l, x, y, s]) => kit.button(l, () => { a = x; b = y; sub = s; setS(sa, a); setS(sb, b); mb.textContent = sub ? '➖ Subtract' : '➕ Add'; kit.setFrames(build(), false); }));
    const mb = kit.button('➕ Add', () => { sub = !sub; mb.textContent = sub ? '➖ Subtract' : '➕ Add'; kit.setFrames(build(), true); });
    const sa = kit.slider(ctrl, 'A', -8, 7, 1, a, v => { a = v; kit.setFrames(build(), true); });
    const sb = kit.slider(ctrl, 'B', -8, 7, 1, b, v => { b = v; kit.setFrames(build(), true); });
    return { frames: build(), render: draw };
  });
})();
