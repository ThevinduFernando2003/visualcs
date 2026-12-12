/* VisualCS simulation — four branch predictors racing on the same dynamic branch stream (2-bit BHT and gshare internals) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('branch-prediction', function (kit) {
    const B = VCS.bp, KEYS = ['nt', 'one', 'two', 'gs'];
    const top = kit.h('div', { class: 'bp-top' }); kit.stage.appendChild(top);
    const mid = kit.h('div', { class: 'bp-mid' }); kit.stage.appendChild(mid);
    const bot = kit.h('div', { class: 'bp-bot' }); kit.stage.appendChild(bot);
    let T = B.traces(), cur = 'loop', R;
    const b4 = x => x.toString(2).padStart(B.BITS, '0');
    function build() {
      R = B.simulate(T[cur].ev);
      const fr = [{ s: 0, t: T[cur].name, x: `${T[cur].note} ${R.length} dynamic branches. All counters start at WN (01); GHR = 0000.`, k: -1 }];
      R.forEach(e => {
        const gsOk = e.p.gs === e.t, twoOk = e.p.two === e.t;
        fr.push({ s: gsOk ? (e.k < 2 ? 1 : 4) : 5, t: `Branch #${e.k + 1} at 0x${e.pc.toString(16)}: actually ${e.t ? 'TAKEN' : 'NOT taken'}`,
          x: `2-bit entry ${e.li} was ${B.STATE[e.two0]} → predicted ${e.p.two ? 'T' : 'N'} ${twoOk ? '✔' : '✘'}, now ${B.STATE[e.two1]}. gshare: ${b4((e.pc >> 2) & (B.SIZE - 1))} ⊕ GHR ${b4(e.ghr)} = entry ${e.gi} (${B.STATE[e.gs0]}) → ${e.p.gs ? 'T' : 'N'} ${gsOk ? '✔' : '✘ — flush the wrong-path instructions'}; GHR becomes ${b4(e.ghr1)}.`, k: e.k });
      });
      const s = R[R.length - 1].score;
      fr.push({ s: 4, t: 'Final accuracy', x: KEYS.map(k => `${B.NAMES[k]} ${s[k]}/${R.length} (${Math.round(s[k] / R.length * 100)}%)`).join(' · '), k: R.length - 1 });
      return fr;
    }
    function table(arr, hi, label) {
      return `<div class="sim-cap">${label}</div><div class="bp-tab">${arr.map((v, i) => `<div class="bp-c st${v} ${i === hi ? 'hi' : ''}" title="entry ${i}: ${B.STATE[v]}"><small>${i}</small>${B.STATE[v]}</div>`).join('')}</div>`;
    }
    function draw(i, f) {
      const e = f.k >= 0 ? R[f.k] : null;
      if (!e) {
        top.innerHTML = `<div class="bp-ev"><b>${T[cur].name}</b> — ${T[cur].note}</div>`;
        mid.innerHTML = `<div>${table(Array(B.SIZE).fill(1), -1, '2-bit BHT (index = PC bits)')}</div><div>${table(Array(B.SIZE).fill(1), -1, 'gshare PHT (index = PC ⊕ GHR)')}</div>`;
      } else {
        top.innerHTML = `<div class="bp-ev">#${e.k + 1} · PC <code>0x${e.pc.toString(16)}</code> · actual <b class="${e.t ? 'tk' : 'nt'}">${e.t ? 'TAKEN' : 'NOT TAKEN'}</b></div>
          <div class="bp-chips">${KEYS.map(k => `<span class="bp-chip ${e.p[k] === e.t ? 'ok' : 'bad'}">${B.NAMES[k]}: ${e.p[k] ? 'T' : 'N'} ${e.p[k] === e.t ? '✔' : '✘'}</span>`).join('')}</div>`;
        mid.innerHTML = `<div>${table(f.i === 0 ? Array(B.SIZE).fill(1) : (f.k > 0 ? R[f.k - 1].bht2 : Array(B.SIZE).fill(1)), e.li, `2-bit BHT · PC≫2 = ${b4((e.pc >> 2) & (B.SIZE - 1))} → entry ${e.li}`)}</div>
          <div>${table(f.k > 0 ? R[f.k - 1].pht : Array(B.SIZE).fill(1), e.gi, `gshare PHT · ${b4((e.pc >> 2) & (B.SIZE - 1))} ⊕ GHR ${b4(e.ghr)} = ${b4(e.gi)} → entry ${e.gi}`)}</div>`;
      }
      const upto = e ? e.k + 1 : 0;
      bot.innerHTML = KEYS.map(k => { const c = e ? e.score[k] : 0; return `<div class="bp-row"><span class="bp-name">${B.NAMES[k]}</span><span class="bp-dots">${R.slice(0, upto).map(x => `<i class="${x.p[k] === x.t ? 'ok' : 'bad'}"></i>`).join('')}</span><span class="bp-acc">${upto ? Math.round(c / upto * 100) : 0}%</span></div>`; }).join('');
    }
    kit.caption('Branch pattern');
    const pb = {};
    Object.keys(T).forEach(id => { pb[id] = kit.button(T[id].name, () => { cur = id; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), false); }); });
    pb.loop.classList.add('on');
    kit.button('🎲 New random outcomes', () => { T = B.traces(Math.floor(Math.random() * 1e6)); kit.setFrames(build(), true); });
    return { frames: build(), render: draw };
  });
})();
