/* VisualCS simulation — reward management: total reward quadrants, a bonus pool split by equality, equity and need (slider: pool), Maslow's hierarchy with matching rewards, reinforcement timing, and Adams' equity ratios against a referent (slider: your monthly pay), from VCS.hrm */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('reward-management', function (kit) {
    const H = VCS.hrm, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Reward management');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const PC = [BLUE, PURPLE, AMBER];
    let pool = 300000, pay = 100000;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    const fmt = v => v.toLocaleString('en');
    function build() {
      const f = [];
      f.push({ s: 0, kind: 'quad', t: 'Total reward: transactional (pay, benefits) and relational (learning and development, work environment), each individual or communal', x: 'Money alone cannot sustain motivation; non-financial rewards alone cannot pay the bills.' });
      ['equality', 'equity', 'need'].forEach((r, k) => { const a = H.allocate(pool, H.STAFF, r); f.push({ s: 3, kind: 'alloc', r, a, t: `${r[0].toUpperCase() + r.slice(1)}: ${fmt(pool)} → ${H.STAFF.map((s, j) => `${s[0]} ${fmt(a[j])}`).join(', ')}`, x: ['Same for all, regardless of input.', 'In proportion to contribution points 50 : 30 : 20.', 'In proportion to need scores 1 : 3 : 2.'][k] }); });
      f.push({ s: 4, kind: 'maslow', t: 'Maslow: pay and security meet lower needs; belonging, recognition and challenging work meet higher ones', x: 'A total-reward package should reach every level.' });
      f.push({ s: 4, kind: 'reinf', t: 'Reinforcement: a reward that follows the behaviour quickly and clearly strengthens it; a delayed, vague one barely does', x: 'Spot awards and prompt recognition beat an annual surprise.' });
      const e = H.equity(pay, 40, 150000, 50);
      f.push({ s: 5, kind: 'equity', e, t: `Equity theory: you ${fmt(pay)} / 40 h = ${e.self} vs referent 150 000 / 50 h = ${e.other} → ${e.state}`, x: e.state === 'under-reward' ? 'Likely responses: less effort, ask for a rise, change referent, or leave.' : e.state === 'over-reward' ? 'Some people raise their effort or rationalise the difference.' : 'Ratios match: perceived fairness.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'quad') {
        plot.line(ctx, [[500, 30], [500, 400]], th.axis, 2); plot.line(ctx, [[100, 215], [900, 215]], th.axis, 2);
        plot.label(ctx, 'individual', 80, 120, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'communal', 80, 310, { size: 12, align: 'right', color: th.muted });
        plot.label(ctx, 'TRANSACTIONAL', 300, 24, { size: 13, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, 'RELATIONAL', 700, 24, { size: 13, weight: 800, align: 'center', color: GREEN });
        box(ctx, 120, 50, 360, 150, BLUE, 'Pay', 'base pay, contingent pay, bonuses, shares', th); box(ctx, 120, 230, 360, 150, PURPLE, 'Benefits', 'pension, health care, holidays, perks', th);
        box(ctx, 520, 50, 360, 150, AMBER, 'Learning & development', 'training, careers, coaching', th); box(ctx, 520, 230, 360, 150, GREEN, 'Work environment', 'leadership, recognition, work–life balance', th);
        head.innerHTML = '<span class="ht-pill">TOTAL REWARD</span><span class="ht-pill b">4 quadrants</span><span class="ht-pill g">synergy</span>';
      } else if (fr.kind === 'alloc') {
        const mx = pool * 0.6;
        H.STAFF.forEach(([n, c, nd], k) => { const x = 160 + k * 260, h = fr.a[k] / mx * 280; ctx.save(); ctx.fillStyle = VCS.rgba(PC[k], 0.6); ctx.fillRect(x, 340 - h, 140, h); ctx.restore(); plot.label(ctx, fmt(fr.a[k]), x + 70, 330 - h, { size: 15, weight: 800, align: 'center', color: PC[k] }); plot.label(ctx, n, x + 70, 365, { size: 14, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `contribution ${c} · need ${nd}`, x + 70, 388, { size: 11, align: 'center', color: th.muted }); });
        head.innerHTML = `<span class="ht-pill">ALLOCATION</span><span class="ht-pill b">${fr.r}</span><span class="ht-pill g">pool ${fmt(pool)}</span>`;
      } else if (fr.kind === 'maslow') {
        H.MASLOW.forEach(([n, r], k) => { const w = 700 - k * 120, y = 340 - k * 68; ctx.save(); ctx.fillStyle = VCS.rgba([BLUE, PURPLE, AMBER, GREEN, RED][k], 0.3); ctx.beginPath(); ctx.moveTo(500 - w / 2, y + 60); ctx.lineTo(500 + w / 2, y + 60); ctx.lineTo(500 + w / 2 - 60, y); ctx.lineTo(500 - w / 2 + 60, y); ctx.closePath(); ctx.fill(); ctx.restore(); plot.label(ctx, n, 500, y + 26, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, r, 500, y + 44, { size: 11, align: 'center', color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">MASLOW</span><span class="ht-pill b">5 levels</span><span class="ht-pill g">reward each</span>';
      } else if (fr.kind === 'reinf') {
        [[GREEN, 'prompt, specific', [0, 0.4]], [RED, 'delayed, vague', [0, 6]]].forEach(([c, t, [a, b]], k) => { const y = 100 + k * 160; plot.line(ctx, [[120, y], [880, y]], th.axis, 1.5); plot.circle(ctx, 160, y, 14, BLUE, { fill: BLUE }); plot.label(ctx, 'behaviour', 160, y - 24, { size: 12, align: 'center', color: th.text }); const x = 160 + b * 110; plot.circle(ctx, x, y, 14, c, { fill: c }); plot.label(ctx, 'reward', x, y - 24, { size: 12, align: 'center', color: th.text }); plot.arrow(ctx, 176, y + 30, x - 4, y + 30, c, { w: 2.5, label: t }); plot.label(ctx, k ? 'weak link → behaviour fades' : 'strong link → behaviour repeats', 880, y + 60, { size: 13, weight: 800, align: 'right', color: c }); });
        head.innerHTML = '<span class="ht-pill">REINFORCEMENT</span><span class="ht-pill b">contingent</span><span class="ht-pill g">prompt</span>';
      } else if (fr.kind === 'equity') {
        const e = fr.e, sc = v => v / 4000 * 300;
        [['You', pay, 40, e.self, BLUE, 260], ['Referent', 150000, 50, e.other, PURPLE, 740]].forEach(([n, o, inp, r, c, x]) => { plot.label(ctx, n, x, 40, { size: 15, weight: 800, align: 'center', color: c }); plot.label(ctx, `outcomes ${fmt(o)}`, x, 70, { size: 12, align: 'center', color: th.text }); plot.line(ctx, [[x - 90, 82], [x + 90, 82]], th.text, 2); plot.label(ctx, `inputs ${inp} h`, x, 102, { size: 12, align: 'center', color: th.text }); ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(x - 60, 380 - sc(r), 120, sc(r)); ctx.restore(); plot.label(ctx, String(r), x, 372 - sc(r), { size: 16, weight: 800, align: 'center', color: c }); });
        plot.label(ctx, e.state === 'equity' ? '=' : e.state === 'under-reward' ? '<' : '>', 500, 260, { size: 40, weight: 800, align: 'center', color: e.state === 'equity' ? GREEN : RED });
        plot.label(ctx, e.state, 500, 300, { size: 16, weight: 800, align: 'center', color: e.state === 'equity' ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">EQUITY THEORY</span><span class="ht-pill b">${e.self} vs ${e.other}</span><span class="ht-pill g">${e.state}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'bonus pool', 60000, 600000, 30000, pool, v => { pool = Math.round(v); kit.setFrames(build(), true); }, v => fmt(Math.round(v)));
    kit.slider(ctrl, 'your monthly pay', 60000, 160000, 5000, pay, v => { pay = Math.round(v); kit.setFrames(build(), true); }, v => fmt(Math.round(v)));
    return { frames: build(), render };
  });
})();
