/* VisualCS simulation — UML: use case and class diagrams drawn, the sequence diagram played message by message, the ticket state machine executing an event list, tokens flowing through an activity with fork/join, and generated code (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('uml-modeling', function (kit) {
    const U = VCS.uml, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'UML diagrams of a bus e-ticket system, with the state machine and activity diagram executing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let events = U.EVENTS.slice(), R, A;
    function build() {
      R = U.runFSM(events); A = U.runActivity();
      return [
        { s: 0, ph: 'uc', t: 'Use case diagram', x: 'Actors outside the system boundary, goals inside. Buy ticket always «include»s Pay; Apply discount optionally «extend»s Buy ticket.' },
        { s: 1, ph: 'class', t: 'Class diagram', x: 'Classes with attributes and operations. Multiplicities: one Passenger owns 0..* Tickets; each Ticket is for exactly one Route. MonthlyPass is a Ticket (hollow triangle).' },
        { s: 2, ph: 'seq', t: `Sequence diagram: buy a ticket (${U.SEQ.msgs.length} messages)`, x: 'Time runs downwards. Solid arrows are calls, dashed arrows are returns; the bars show when each object is active.' },
        { s: 3, ph: 'fsm', t: `Ticket state machine: ${events.join(', ')}`, x: 'Each event fires the matching transition from the current state if its guard holds; otherwise it is rejected and the state does not change.' },
        { s: 4, ph: 'act', t: `Activity: registration (${A.steps} token steps)`, x: 'A token moves through the workflow. The decision sends it back once (wrong OTP); the fork creates two parallel tokens; the join waits until both have arrived.' },
        { s: 5, ph: 'code', t: 'Code generated from the class diagram', x: 'Attributes become fields, associations become references or arrays (by multiplicity), generalisation becomes extends, operations become method stubs.', end: true }
      ];
    }
    function box(ctx, x, y, w, h, col, fill = 0.1, r = 8) { const th = plot.theme(); ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); ctx.fillStyle = th.surface; ctx.fill(); ctx.fillStyle = VCS.rgba(col, fill); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); }
    function stick(ctx, x, y, name) { const th = plot.theme(); ctx.save(); ctx.strokeStyle = th.text; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 22, 8, 0, 7); ctx.moveTo(x, y - 14); ctx.lineTo(x, y + 8); ctx.moveTo(x - 12, y - 6); ctx.lineTo(x + 12, y - 6); ctx.moveTo(x, y + 8); ctx.lineTo(x - 10, y + 24); ctx.moveTo(x, y + 8); ctx.lineTo(x + 10, y + 24); ctx.stroke(); ctx.restore(); plot.label(ctx, name, x, y + 42, { size: 12, weight: 800, align: 'center' }); }
    function oval(ctx, x, y, label, col) { const th = plot.theme(); ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, 82, 22, 0, 0, 7); ctx.fillStyle = th.surface; ctx.fill(); ctx.fillStyle = VCS.rgba(col, 0.12); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); plot.label(ctx, label, x, y + 4, { size: 12, weight: 800, align: 'center' }); }
    const FSMPOS = { Created: [100, 210], Paid: [340, 210], Active: [600, 80], Refunded: [340, 345], Expired: [870, 210] };
    const ACTPOS = { i: [500, 18], a: [500, 56], b: [500, 100], d: [500, 146], f: [500, 188], p1: [370, 232], p2: [630, 232], j: [500, 276], w: [500, 318], e: [500, 362] };
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${U.USECASES.length} use cases</span><span class="ht-pill b">${U.CLASSES.length} classes</span><span class="ht-pill">${U.SEQ.msgs.length} messages</span><span class="ht-pill ${R.rejected ? 'r' : 'g'}">final state ${R.final} · ${R.rejected} rejected</span>`;
      if (fr.ph === 'uc') {
        box(ctx, 230, 14, 540, 372, GREY, 0.04, 4); plot.label(ctx, 'Bus e-ticket system', 500, 34, { size: 13, weight: 800, align: 'center', color: th.muted });
        const pos = { buy: [380, 80], pay: [620, 80], disc: [380, 175], val: [620, 210], pass: [380, 265], ref: [380, 345], rep: [620, 330] };
        const AP = [[90, 200], [910, 205], [910, 70], [910, 325]];
        const n = Math.ceil(t * U.USECASES.length);
        U.ACTORS.forEach((a, k) => stick(ctx, AP[k][0], AP[k][1], a));
        U.USECASES.slice(0, n).forEach(u => {
          const [x, y] = pos[u.id];
          u.actors.forEach(k => plot.line(ctx, [[AP[k][0] + (AP[k][0] < 500 ? 16 : -16), AP[k][1] - 6], [x + (AP[k][0] < 500 ? -82 : 82), y]], th.text, 1.4));
          if (u.include) { const [x2, y2] = pos[u.include]; plot.arrow(ctx, x2 + 82, y2, x - 82, y, PURPLE, { dash: [5, 4], w: 1.4 }); plot.label(ctx, '«include»', (x + x2) / 2, y - 8, { size: 10, weight: 800, align: 'center', color: PURPLE }); }
          if (u.extend) { const [x2, y2] = pos[u.extend]; plot.arrow(ctx, x, y - 22, x2, y2 + 22, AMBER, { dash: [5, 4], w: 1.4 }); plot.label(ctx, '«extend»', x + 40, (y + y2) / 2 + 4, { size: 10, weight: 800, color: AMBER }); }
          oval(ctx, x, y, u.name, u.include ? PURPLE : u.extend ? AMBER : BLUE);
        });
        calc.textContent = 'include = always part of the base use case · extend = optional behaviour under a condition (a discount applies only to children and students)';
        return;
      }
      if (fr.ph === 'class') {
        const P = { Passenger: [20, 30], Ticket: [360, 30], Route: [720, 30], Payment: [720, 230], MonthlyPass: [360, 270] }, W = 260;
        const hgt = c => 26 + c.attrs.length * 16 + 8 + c.ops.length * 16 + 6;
        const n = Math.ceil(t * U.CLASSES.length);
        U.CLASSES.slice(0, n).forEach(c => {
          const [x, y] = P[c.name], h = hgt(c); box(ctx, x, y, W, h, PURPLE, 0.06, 3);
          plot.label(ctx, c.name, x + W / 2, y + 18, { size: 13, weight: 800, align: 'center', color: PURPLE });
          plot.line(ctx, [[x, y + 26], [x + W, y + 26]], PURPLE, 1); c.attrs.forEach((a, k) => plot.label(ctx, '− ' + a, x + 8, y + 40 + k * 16, { size: 11, mono: true }));
          const oy = y + 26 + c.attrs.length * 16 + 8; plot.line(ctx, [[x, oy - 4], [x + W, oy - 4]], PURPLE, 1); c.ops.forEach((o, k) => plot.label(ctx, '+ ' + o, x + 8, oy + 10 + k * 16, { size: 11, mono: true }));
        });
        if (t > 0.7) {
          const ends = { 'Passenger-Ticket': [[280, 80], [360, 80]], 'Ticket-Route': [[620, 70], [720, 70]], 'Ticket-Payment': [[620, 120], [720, 260]] };
          U.ASSOC.forEach(a => { const [[x1, y1], [x2, y2]] = ends[a[0] + '-' + a[1]]; plot.line(ctx, [[x1, y1], [x2, y2]], th.text, 1.6); plot.label(ctx, a[2], x1 + 8, y1 - 6, { size: 12, weight: 800, mono: true, color: BLUE }); plot.label(ctx, a[3], x2 - 8, y2 - 6, { size: 12, weight: 800, mono: true, align: 'right', color: BLUE }); plot.label(ctx, a[4], (x1 + x2) / 2, (y1 + y2) / 2 + 16, { size: 11, align: 'center', color: th.muted }); });
          plot.line(ctx, [[490, 270], [490, 178]], th.text, 1.6); ctx.save(); ctx.beginPath(); ctx.moveTo(490, 166); ctx.lineTo(480, 180); ctx.lineTo(500, 180); ctx.closePath(); ctx.fillStyle = th.surface; ctx.fill(); ctx.strokeStyle = th.text; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
        }
        calc.textContent = 'association ends carry multiplicities (1, 0..1, 0..*); the hollow triangle points from the subclass to the superclass';
        return;
      }
      if (fr.ph === 'seq') {
        const L = U.SEQ.lifelines, xs = L.map((_, k) => 90 + k * 205), n = Math.max(1, Math.ceil(t * U.SEQ.msgs.length));
        L.forEach((l, k) => { box(ctx, xs[k] - 75, 10, 150, 30, BLUE, 0.1, 4); plot.label(ctx, l, xs[k], 30, { size: 12, weight: 800, align: 'center' }); plot.line(ctx, [[xs[k], 40], [xs[k], 392]], GREY, 1, [5, 5]); });
        const active = new Set();
        U.SEQ.msgs.slice(0, n).forEach((m, k) => {
          const y = 62 + k * 27, [a, b, txt, ret] = m, cur = k === n - 1;
          active.add(b);
          ctx.fillStyle = VCS.rgba(AMBER, 0.35); ctx.fillRect(xs[b] - 5, y - 6, 10, 20);
          if (a === b) { plot.arrow(ctx, xs[a] + 6, y - 4, xs[a] + 6, y + 10, cur ? RED : th.text, { bend: -1.4, w: 1.4 }); plot.label(ctx, txt, xs[a] + 30, y + 6, { size: 11, mono: true, weight: cur ? 800 : 500, color: cur ? RED : th.text }); return; }
          plot.arrow(ctx, xs[a] + (b > a ? 6 : -6), y, xs[b] + (b > a ? -6 : 6), y, cur ? RED : th.text, { w: 1.4, dash: ret ? [6, 4] : null });
          plot.label(ctx, txt, (xs[a] + xs[b]) / 2, y - 5, { size: 11, mono: true, weight: cur ? 800 : 500, align: 'center', color: cur ? RED : th.text, bg: th.surface });
        });
        const m = U.SEQ.msgs[n - 1]; calc.textContent = `${n}. ${L[m[0]]} ${m[3] ? 'returns to' : 'calls'} ${L[m[1]]}: ${m[2]}`;
        return;
      }
      if (fr.ph === 'fsm') {
        const k = Math.min(R.trace.length, Math.floor(t * (R.trace.length + 0.999))), step = R.trace[k - 1], cur = k ? step.to : 'Created';
        U.TRANS.forEach(tr => {
          const [x1, y1] = FSMPOS[tr[0]], [x2, y2] = FSMPOS[tr[3]], on = step && step.ok && step.from === tr[0] && step.e === tr[1];
          const self = tr[0] === tr[3], bend = tr[0] === 'Created' && tr[3] === 'Expired' ? 0.28 : 0;
          const lab = `${tr[1]}${tr[2] ? ' [' + tr[2] + ']' : ''}`;
          const [lx, ly] = plot.arrow(ctx, x1, y1, x2, y2, on ? RED : VCS.rgba(th.text, 0.6), { r1: self ? 0 : 44, r2: self ? 26 : 46, bend, w: on ? 3 : 1.4, loopDir: 'up' });
          plot.label(ctx, lab, self ? x1 + 120 : lx, self ? y1 - 40 : ly - 6, { size: 10, align: 'center', weight: on ? 800 : 600, color: on ? RED : th.muted, bg: th.surface });
        });
        Object.entries(FSMPOS).forEach(([s, [x, y]]) => { box(ctx, x - 58, y - 22, 116, 44, s === cur ? (step && !step.ok ? RED : GREEN) : GREY, s === cur ? 0.25 : 0.06, 18); plot.label(ctx, s, x, y + 5, { size: 13, weight: 800, align: 'center' }); });
        ctx.save(); ctx.fillStyle = th.text; ctx.beginPath(); ctx.arc(30, 210, 7, 0, 7); ctx.fill(); ctx.restore(); plot.arrow(ctx, 38, 210, 40, 210, th.text, {});
        R.trace.forEach((x, j) => plot.label(ctx, `${x.e}${x.ok ? '' : ' ✘'}`, 20 + j * 80, 392, { size: 12, mono: true, weight: j === k - 1 ? 800 : 500, color: j >= k ? GREY : x.ok ? GREEN : RED }));
        calc.textContent = !k ? 'start in Created' : step.ok ? `${step.from} --${step.e}--> ${step.to}${step.act ? ' / ' + step.act : ''}` : `“${step.e}” has no transition from ${step.from}: rejected, state stays ${step.from}`;
        return;
      }
      if (fr.ph === 'act') {
        const k = Math.min(A.ticks.length - 1, Math.floor(t * A.ticks.length)), tk = A.ticks[k];
        U.ACT.forEach(([id, kind, label, next]) => (kind === 'decision' ? next : next.map(n => [null, n])).forEach(([g, to]) => {
          const [x1, y1] = ACTPOS[id], [x2, y2] = ACTPOS[to], back = y2 < y1;
          const [lx, ly] = plot.arrow(ctx, x1 + (back ? 60 : 0), y1, x2 + (back ? 100 : 0), y2, VCS.rgba(th.text, 0.6), { r1: back ? 0 : 14, r2: back ? 0 : 16, w: 1.3, bend: back ? -0.6 : 0 });
          if (g) plot.label(ctx, `[${g}]`, back ? lx + 40 : lx + 26, ly, { size: 10, weight: 800, color: AMBER });
        }));
        U.ACT.forEach(([id, kind, label]) => {
          const [x, y] = ACTPOS[id];
          if (kind === 'initial') { ctx.save(); ctx.fillStyle = th.text; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); ctx.restore(); }
          else if (kind === 'final') { ctx.save(); ctx.strokeStyle = th.text; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.stroke(); ctx.fillStyle = th.text; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.restore(); }
          else if (kind === 'fork' || kind === 'join') { ctx.fillStyle = th.text; ctx.fillRect(x - 150, y - 4, 300, 8); }
          else if (kind === 'decision') { ctx.save(); ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x + 26, y); ctx.lineTo(x, y + 18); ctx.lineTo(x - 26, y); ctx.closePath(); ctx.fillStyle = VCS.rgba(AMBER, 0.2); ctx.fill(); ctx.strokeStyle = AMBER; ctx.stroke(); ctx.restore(); plot.label(ctx, label, x + 34, y + 4, { size: 11, weight: 800, color: AMBER }); }
          else { box(ctx, x - 90, y - 15, 180, 30, BLUE, 0.1, 14); plot.label(ctx, label, x, y + 4, { size: 12, weight: 700, align: 'center' }); }
        });
        tk.tokens.forEach(id => { const [x, y] = ACTPOS[id]; ctx.save(); ctx.fillStyle = RED; ctx.shadowColor = RED; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(x - (['fork', 'join'].includes(U.ACT.find(n => n[0] === id)[1]) ? 0 : 100), y, 9, 0, 7); ctx.fill(); ctx.restore(); });
        Object.entries(tk.waiting || {}).forEach(([id, c]) => { if (c) { const [x, y] = ACTPOS[id]; plot.label(ctx, `${c} waiting`, x + 160, y + 4, { size: 11, weight: 800, color: RED }); } });
        plot.label(ctx, `tick ${k}`, 20, 30, { size: 14, weight: 800 }); calc.textContent = `tick ${k}: ${tk.note || '—'}`;
        return;
      }
      const code = U.codegen().split('\n'), half = Math.ceil(code.length / 2), n = Math.ceil(t * code.length);
      code.slice(0, n).forEach((l, k) => plot.label(ctx, l, k < half ? 30 : 520, 24 + (k % half) * 17, { size: 12, mono: true, color: /^class/.test(l) ? PURPLE : /\(/.test(l) ? BLUE : th.text, weight: /^class/.test(l) ? 800 : 500 }));
      calc.textContent = '0..* became an array (owns: Ticket[]); 0..1 became nullable (paidBy: Payment | null); generalisation became extends';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'fsm' || fr.ph === 'act' || fr.ph === 'seq' ? 1700 : 1300, tt => draw(i, fr, tt)); }
    [['pay validate validate refund timeout validate', 'default run'], ['pay refund validate', 'refund first'], ['validate pay timeout', 'validate too early']].forEach(([ev, lab]) => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, lab); b.addEventListener('click', () => { events = ev.split(' '); inp.value = ev; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'ticket events'));
    const inp = kit.h('input', { type: 'text', value: events.join(' '), style: 'width:20rem', 'aria-label': 'Events for the ticket state machine' }); ctrl.appendChild(inp);
    inp.addEventListener('change', () => { const e = inp.value.trim().split(/[\s,]+/).filter(Boolean).slice(0, 12); events = e.length ? e : U.EVENTS.slice(); kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
