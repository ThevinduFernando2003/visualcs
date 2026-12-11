/* VisualCS simulation — Waterfall vs Scrum month by month, with a requirement change */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('sdlc', function (kit) {
    let change = false;
    const box = kit.h('div', { style: 'padding:.5rem .7rem' }); kit.stage.appendChild(box);
    const W = [['Requirements', 0, 1], ['Design', 1, 1], ['Implementation', 2, 2], ['Testing', 4, 1], ['Deploy', 5, 1]];
    const WC = [['Requirements', 0, 1], ['Design', 1, 1], ['Implementation', 2, 1], ['Redesign (change)', 3, 0.75], ['Implementation', 3.75, 1.75], ['Testing', 5.5, 1], ['Deploy', 6.5, 1]];
    const modules = ['Login & search', 'Booking', 'Payments', 'Notifications', 'Reports', 'Admin'];
    function build() {
      const fr = [];
      for (let m = 0; m <= 6; m++) {
        let s = m === 0 ? 0 : m <= 1 ? 0 : m === 2 ? 1 : m <= 4 ? 2 : m === 5 ? 3 : 4;
        const ph = (change ? WC : W).filter(p => m - 0.5 >= p[1] && m - 0.5 < p[1] + p[2]); const wPhase = m === 0 ? 'not started' : ph.length ? ph[0][0] : 'Deploy';
        let x = m === 0 ? 'Same team, same 6 modules, 6 months. Left: Waterfall. Right: Scrum with 2-week sprints and monthly releases.' : `Month ${m}: Waterfall is in <b>${wPhase}</b>; Scrum has released ${Math.min(m, 6)} module(s) to real users.`;
        if (change && m === 3) x += ' <b>Requirement change: add mobile payments.</b> Waterfall: design is signed off → change request, redesign, +6 weeks. Scrum: new story ordered to the top of the backlog for the next sprint.';
        if (m === 6) x += change ? ' Waterfall slips past month 6 because of the late change; Scrum delivered everything except the lowest-value item, which moved to the next release.' : ' Waterfall finally deploys everything at once; users see the product for the first time.';
        fr.push({ s, t: m === 0 ? 'Two plans for the same project' : `Month ${m}`, x, m });
      }
      fr.push({ s: 5, t: 'Maintenance & next iteration', x: 'After release both enter maintenance. Scrum simply continues sprinting with new feedback; Waterfall starts a new project/phase for version 2.', m: 7 });
      return fr;
    }
    function render(i, f) {
      const m = f.m;
      const bar = (label, start, len, col, done, note) => `<div style="position:relative;height:30px;margin:4px 0"><div style="position:absolute;left:${(start / 7.5) * 100}%;width:${(len / 7.5) * 100}%;height:100%;border-radius:6px;background:${done ? col : 'var(--surface-3)'};opacity:${done ? 1 : 0.6};color:#fff;font:600 12px var(--font);display:flex;align-items:center;padding:0 8px;white-space:nowrap;overflow:hidden">${label}${note ? ' ' + note : ''}</div></div>`;
      const axis = `<div style="display:flex;justify-content:space-between;font:11px var(--mono);color:var(--faint);padding:0 2px">${[0, 1, 2, 3, 4, 5, 6, 7].map(k => `<span>M${k}</span>`).join('')}</div>`;
      const plan = change ? WC : W;
      let wf = plan.map(([n, st, ln]) => bar(n, st, ln, n.startsWith('Redesign') ? '#dc2626' : '#2563eb', m >= st + ln || (m > st && m < st + ln), m > st && m < st + ln ? '…' : '')).join('');
      if (change && m >= 3) wf += `<div class="callout bad" style="margin:.4rem 0;padding:.4rem .7rem;font-size:.85rem">⚠ Change request after design sign-off: redesign + re-plan (+6 weeks).</div>`;
      const valueW = m >= (change ? 7.5 : 6) ? 6 : 0;
      let sc = ''; for (let k = 0; k < 6; k++) { const label = change && k === 2 ? 'Mobile payments ★' : modules[k]; sc += bar(`Sprints ${2 * k + 1}–${2 * k + 2}: ${label}`, k, 1, VCS.color('p'), m >= k + 1, m >= k + 1 ? '✓ released' : ''); }
      const valueS = Math.min(m, 6);
      box.innerHTML = `<div class="grid g-2"><div class="card"><div class="card-title">🌊 Waterfall</div>${axis}${wf}<div class="stat mt-1"><div class="k">Modules in users’ hands</div><div class="v">${valueW} / 6</div></div><div class="faint mt-1" style="font-size:.85rem">First user feedback: month ${change ? '7.5' : '6'}</div></div>
        <div class="card"><div class="card-title">🔁 Scrum</div>${axis}${sc}<div class="stat mt-1"><div class="k">Modules in users’ hands</div><div class="v">${valueS} / 6</div></div><div class="faint mt-1" style="font-size:.85rem">First user feedback: end of month 1 (sprint review)</div></div></div>
        <div class="card mt-2"><div class="sim-cap">Cumulative value delivered</div><svg viewBox="0 0 700 140" style="min-width:0;width:100%"><line x1="40" y1="120" x2="690" y2="120" stroke="var(--border-strong)"/><polyline fill="none" stroke="${VCS.color('p')}" stroke-width="3" points="${[0, 1, 2, 3, 4, 5, 6].filter(k => k <= Math.min(m, 6)).map(k => `${40 + k * 85},${120 - k * 16}`).join(' ')}"/><polyline fill="none" stroke="#2563eb" stroke-width="3" stroke-dasharray="6 4" points="${[0, 1, 2, 3, 4, 5, 6, 7].filter(k => k <= m).map(k => `${40 + k * 85},${120 - (k >= (change ? 7.5 : 6) ? 96 : 0)}`).join(' ')}"/><text x="45" y="16" font-size="12" style="fill:${VCS.color('p')}">— Scrum: value grows every month</text><text x="360" y="16" font-size="12" style="fill:#2563eb">- - Waterfall: all value at the end</text></svg></div>`;
    }
    kit.caption('What if…');
    const cb = kit.button('⬜ Requirement change in month 3', () => { change = !change; cb.textContent = (change ? '✅' : '⬜') + ' Requirement change in month 3'; kit.setFrames(build(), true); kit.goTo(3); }, 'btn-primary');
    return { frames: build(), render };
  });
})();
