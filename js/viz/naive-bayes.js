/* VisualCS simulation — Naive Bayes tables: frequencies → likelihoods → posterior, with Laplace toggle */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('naive-bayes', function (kit) {
    const N = VCS.nb, f = v => VCS.fmt(v, 4);
    let x = ['Sunny', 'Cool', 'High', 'Strong'], alpha = 0;
    const pick = kit.h('div', { class: 'row', style: 'padding:.5rem .7rem;gap:.8rem' }); kit.tools.appendChild(pick);
    N.attrs.forEach((a, i) => {
      const s = kit.h('label', { class: 'slider-row' }, `<span class="lbl">${a}</span><select aria-label="${a}">${N.values[i].map(v => `<option ${v === x[i] ? 'selected' : ''}>${v}</option>`).join('')}</select>`);
      s.querySelector('select').addEventListener('change', e => { x[i] = e.target.value; kit.setFrames(build(), true); });
      pick.appendChild(s);
    });
    const lap = kit.button('⬜ Laplace smoothing (α = 1)', () => { alpha = alpha ? 0 : 1; lap.textContent = alpha ? '✅ Laplace smoothing (α = 1)' : '⬜ Laplace smoothing (α = 1)'; kit.setFrames(build(), true); });
    kit.button('☁ Try an Overcast day', () => { x = ['Overcast', 'Hot', 'High', 'Weak']; pick.querySelectorAll('select').forEach((s, i) => { s.value = x[i]; }); kit.setFrames(build()); kit.goTo(1e9); });
    const box = kit.h('div', { style: 'padding:.5rem .7rem' }); kit.stage.appendChild(box);
    function build() {
      const r = N.posterior(x, alpha);
      const zero = x.some((v, a) => N.classes.some(c => N.count(a, v, c) === 0));
      return [
        { s: 0, t: 'Priors from class counts', x: `9 of 14 days were “Yes” and 5 “No”: P(Yes) = ${f(N.prior('Yes'))}, P(No) = ${f(N.prior('No'))}.`, v: 'prior' },
        { s: 1, t: 'Frequency tables', x: 'For every feature, count how often each value occurs within each class.', v: 'freq' },
        { s: 2, t: `Likelihood tables${alpha ? ' (Laplace α = 1)' : ''}`, x: alpha ? 'Each count gets +1 and each class total + (number of values): no probability can be zero.' : 'Divide each count by the class total. Highlighted zeros are the zero-frequency problem.', v: 'lik' },
        { s: 3, t: 'Score each class for the new day', x: `Multiply the prior by the likelihood of each observed value: ${x.join(', ')}.`, v: 'score', r },
        { s: 4, t: `Normalise → predict ${r.post[0] >= r.post[1] ? 'Yes' : 'No'}`, x: `P(Yes | x) = ${f(r.post[0])}, P(No | x) = ${f(r.post[1])}.${zero && !alpha ? ' ⚠ A zero likelihood forced one class to 0 — turn on Laplace smoothing.' : ''}`, v: 'post', r }
      ];
    }
    function render(i, fr) {
      const data = `<details class="acc" ${fr.v === 'prior' ? 'open' : ''} style="margin-bottom:.6rem"><summary class="acc-btn" style="list-style:none">📋 Training data (14 days)</summary><div class="table-wrap" style="margin:0"><table class="data"><thead><tr>${N.attrs.map(a => `<th>${a}</th>`).join('')}<th>Play</th></tr></thead><tbody>${N.rows.map(r => `<tr>${r.map((c, k) => `<td class="${k < 4 && c === x[k] ? 'hl' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
      let html = data;
      if (fr.v === 'prior') html += `<div class="grid g-2"><div class="stat"><div class="k">P(Yes)</div><div class="v">9/14 = ${f(N.prior('Yes'))}</div></div><div class="stat"><div class="k">P(No)</div><div class="v">5/14 = ${f(N.prior('No'))}</div></div></div>`;
      if (fr.v === 'freq' || fr.v === 'lik') {
        html += `<div class="grid g-2">${N.attrs.map((a, ai) => `<div><div class="sim-cap">${a}</div><div class="table-wrap"><table class="data"><thead><tr><th></th><th class="num">Yes</th><th class="num">No</th></tr></thead><tbody>${N.values[ai].map(v => `<tr class="${v === x[ai] ? 'hl' : ''}">${['', 'Yes', 'No'].map((c, k) => { if (!k) return `<td>${v}</td>`; const n = N.count(ai, v, c); const isZero = n === 0; return fr.v === 'freq' ? `<td class="num ${isZero ? 'no' : ''}">${n}</td>` : `<td class="num ${isZero && !alpha ? 'no' : ''}">${alpha ? `(${n}+1)/(${N.nc(c)}+${N.values[ai].length})` : `${n}/${N.nc(c)}`} = ${f(N.lik(ai, v, c, alpha))}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`).join('')}</div>`;
      }
      if (fr.v === 'score' || fr.v === 'post') {
        const r = fr.r;
        html += N.classes.map((c, k) => `<div class="calc">score(${c}) = P(${c}) × ${x.map((v, a) => `P(${v}|${c})`).join(' × ')}\n          = ${f(N.prior(c))} × ${x.map((v, a) => f(N.lik(a, v, c, alpha))).join(' × ')}\n          = <span class="hl">${f(r.scores[k])}</span></div>`).join('');
        if (fr.v === 'post') {
          const w = r.post.map(p => Math.round(p * 100));
          html += `<div class="result-box"><b>Posterior</b><div style="display:flex;height:34px;border-radius:8px;overflow:hidden;margin:.5rem 0"><div style="width:${w[0]}%;background:#16a34a;color:#fff;display:grid;place-items:center;font-weight:800">${w[0] > 8 ? 'Yes ' + f(r.post[0]) : ''}</div><div style="width:${w[1]}%;background:#dc2626;color:#fff;display:grid;place-items:center;font-weight:800">${w[1] > 8 ? 'No ' + f(r.post[1]) : ''}</div></div>Prediction: <b>${r.post[0] >= r.post[1] ? 'Play (Yes)' : 'Don’t play (No)'}</b></div>`;
        }
      }
      box.innerHTML = html;
    }
    return { frames: build(), render };
  });
})();
