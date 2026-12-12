/* VisualCS simulation — broker routing with wildcards, retained messages and last will; QoS 0/1/2 handshakes with a lost packet */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('mqtt', function (kit) {
    const M = VCS.mqtt, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 360, 'MQTT clients around the broker with the messages of the current step');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    let mode = 'route', qos = 1, lose = 'PUBACK', filt = 'greenhouse/+/temp';
    const SN = M.run(M.SCRIPT);
    const POS = { gh1: [110, 80], gh2: [110, 270], phone: [890, 50], logger: [890, 145], fan: [890, 240], dashboard: [890, 320] };
    const COLS = { gh1: '#16a34a', gh2: '#16a34a', phone: '#2563eb', logger: '#7c3aed', fan: '#ca8a04', dashboard: '#0891b2', broker: '#db2777' };
    const STAGE = { connect: 0, sub: 1, pub: 3, drop: 5, disc: 5 };
    function build() {
      if (mode === 'route') return SN.map((s, k) => ({ s: k === 0 ? 0 : s.e.t === 'sub' && s.del.length ? 5 : s.e.t === 'pub' && s.e.retain ? 5 : STAGE[s.e.t], k, t: `Step ${k + 1}: ${s.log.split(' — ')[0].split(' → ')[0]}`, x: s.log + '.', end: k === SN.length - 1 }));
      const F = M.qosFlow(qos, lose), fr = [];
      F.seq.forEach((p, k) => fr.push({ s: 4, k, t: p.dir ? `${p.p}${p.dup ? ' (DUP)' : ''} ${p.dir === '→' ? 'publisher → broker' : 'broker → publisher'}${p.lost ? ' — LOST' : ''}` : `Timeout: ${p.note}`, x: p.lost ? 'The packet never arrives. The sender waits for the acknowledgement it expected, times out and retries.' : p.p === 'PUBLISH' ? (qos === 0 ? 'QoS 0: sent once, no acknowledgement — fire and forget.' : `The message with packet id 1. ${p.dup ? 'The DUP flag marks a retransmission.' : ''}`) : p.p === 'PUBACK' ? 'QoS 1 acknowledgement: the broker has the message.' : p.p === 'PUBREC' ? 'QoS 2 step 2: “received” — the broker stores the packet id so a resent PUBLISH is not delivered twice.' : p.p === 'PUBREL' ? 'QoS 2 step 3: “release” — the sender may discard its copy; the broker can forget the id after completing.' : p.p === 'PUBCOMP' ? 'QoS 2 step 4: complete.' : '' }));
      fr.push({ s: 4, k: F.seq.length, t: `QoS ${qos}${lose ? `, lost ${lose}` : ''}: ${F.outcome}`, x: `${F.packets} packets sent. QoS 0 can lose; QoS 1 can duplicate; QoS 2 delivers exactly once with four packets per message.`, end: true });
      return fr;
    }
    function node(ctx, name, x, y, on) { const c = COLS[name] || '#64748b'; ctx.fillStyle = VCS.rgba(c, on ? 0.18 : 0.06); ctx.strokeStyle = on ? c : '#cbd5e1'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - 70, y - 20, 140, 40, 10); ctx.fill(); ctx.stroke(); plot.label(ctx, name, x, y + 5, { size: 13, weight: 800, align: 'center', color: on ? c : '#94a3b8' }); }
    function arrow(ctx, a, b, color, label, dash) { const [x1, y1] = a, [x2, y2] = b, ang = Math.atan2(y2 - y1, x2 - x1); plot.line(ctx, [[x1, y1], [x2, y2]], color, 2.5, dash); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 12 * Math.cos(ang - 0.4), y2 - 12 * Math.sin(ang - 0.4)); ctx.lineTo(x2 - 12 * Math.cos(ang + 0.4), y2 - 12 * Math.sin(ang + 0.4)); ctx.fill(); if (label) plot.label(ctx, label, (x1 + x2) / 2, (y1 + y2) / 2 - 6, { size: 11, align: 'center', weight: 700, color, bg: plot.theme().surface }); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (mode === 'route') {
        const s = SN[fr.k], bx = 500, by = 180;
        ctx.fillStyle = VCS.rgba(COLS.broker, 0.1); ctx.strokeStyle = COLS.broker; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(bx - 110, by - 50, 220, 100, 14); ctx.fill(); ctx.stroke();
        plot.label(ctx, 'Broker', bx, by - 22, { size: 16, weight: 800, align: 'center', color: COLS.broker });
        plot.label(ctx, `${s.subs.length} subscription${s.subs.length === 1 ? '' : 's'} · ${Object.keys(s.retained).length} retained`, bx, by + 4, { size: 11, align: 'center', color: th.muted });
        Object.entries(POS).forEach(([n, [x, y]]) => node(ctx, n, x, y, s.online.includes(n)));
        const e = s.e, src = POS[e.c];
        if (e.t === 'pub') arrow(ctx, [src[0] + (src[0] < bx ? 70 : -70), src[1]], [bx + (src[0] < bx ? -110 : 110), by], COLS[e.c], `PUBLISH ${e.topic.replace('greenhouse/', '…/')} = ${e.payload}`);
        if (e.t === 'sub') arrow(ctx, [src[0] - 70, src[1]], [bx + 110, by - 20], COLS[e.c], `SUBSCRIBE ${e.f.replace('greenhouse/', '…/')}`, [6, 4]);
        if (e.t === 'connect') arrow(ctx, [src[0] + 70, src[1]], [bx - 110, by - 20], COLS[e.c], 'CONNECT + will', [6, 4]);
        if (e.t === 'drop') { plot.label(ctx, '✕ connection lost', src[0], src[1] + 38, { size: 13, weight: 800, align: 'center', color: '#dc2626' }); }
        s.del.forEach(d => { const [x, y] = POS[d.to]; arrow(ctx, [bx + 110, by + 10], [x - 70, y], d.retained ? '#0891b2' : '#db2777', `${d.retained ? 'retained ' : ''}${d.payload} (QoS ${d.qos})`); });
        side.innerHTML = `<div class="pl-split"><table class="data"><thead><tr><th>subscriber</th><th>filter</th><th>QoS</th><th>matches this topic?</th></tr></thead><tbody>${s.subs.map(x => { const t = e.t === 'pub' ? e.topic : e.t === 'drop' && s.del[0] ? s.del[0].topic : null; const m = t ? M.match(x.f, t) : null; return `<tr><td>${x.c}</td><td>${x.f}</td><td>${x.qos}</td><td class="${m == null ? '' : m ? 'ok' : 'bad'}">${m == null ? '—' : m ? 'yes' : 'no'}</td></tr>`; }).join('') || '<tr><td colspan="4">none yet</td></tr>'}</tbody></table><table class="data"><thead><tr><th>retained topic</th><th>value</th></tr></thead><tbody>${Object.entries(s.retained).map(([t, m]) => `<tr><td>${t}</td><td>${m.payload}</td></tr>`).join('') || '<tr><td colspan="2">none</td></tr>'}</tbody></table></div>`;
        calc.textContent = s.log;
        head.innerHTML = `<span class="ht-pill">Broker routing</span><span class="ht-pill b">step ${fr.k + 1}/${SN.length}</span>`;
        return;
      }
      const F = M.qosFlow(qos, lose), upto = fr.k, X1 = 220, X2 = 780;
      plot.label(ctx, 'Publisher', X1, 24, { size: 15, weight: 800, align: 'center', color: '#16a34a' }); plot.label(ctx, 'Broker', X2, 24, { size: 15, weight: 800, align: 'center', color: COLS.broker });
      plot.line(ctx, [[X1, 34], [X1, 350]], '#16a34a', 2); plot.line(ctx, [[X2, 34], [X2, 350]], COLS.broker, 2);
      const step = Math.min(34, 300 / Math.max(1, F.seq.length));
      F.seq.forEach((p, k) => { if (k > upto) return; const y = 52 + k * step; if (!p.dir) { plot.label(ctx, `⏱ ${p.note}`, (X1 + X2) / 2, y + 4, { size: 11, align: 'center', color: '#b45309', weight: 700 }); return; } const right = p.dir === '→', a = right ? X1 : X2, b = right ? X2 : X1, end = p.lost ? (a + b) / 2 : b; arrow(ctx, [a, y], [end, y + step * 0.6], p.lost ? '#dc2626' : right ? '#16a34a' : COLS.broker, `${p.p}${p.dup ? ' DUP' : ''}`, p.lost ? [5, 4] : null); if (p.lost) plot.label(ctx, '✕', end + (right ? 10 : -10), y + step * 0.6 + 4, { size: 16, weight: 800, align: 'center', color: '#dc2626' }); });
      const accepted = F.seq.slice(0, upto + 1).filter(p => p.p === 'PUBLISH' && !p.lost).length;
      plot.label(ctx, qos === 2 ? `delivered to subscribers: ${Math.min(1, accepted)}` : `broker accepted the message ${accepted}×`, X2 + 20, 60, { size: 12, weight: 800, color: accepted > 1 && qos === 1 ? '#dc2626' : '#16a34a' });
      side.innerHTML = `<table class="data"><thead><tr><th>lose…</th><th>QoS 0</th><th>QoS 1</th><th>QoS 2</th></tr></thead><tbody>${[null, 'PUBLISH', 'PUBACK', 'PUBREC', 'PUBREL', 'PUBCOMP'].map(l => `<tr><td>${l || 'nothing'}</td>${[0, 1, 2].map(q => { const r = M.qosFlow(q, l); const bad = r.deliveries !== 1; return `<td class="${q === qos && l === lose ? 'hl' : bad ? 'bad' : ''}">${r.deliveries}× · ${r.packets} pkts</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
      const sz = M.size('greenhouse/gh1/temp', '31.5', qos);
      calc.textContent = `${F.outcome} · ${F.packets} packets · PUBLISH greenhouse/gh1/temp = 31.5 is ${sz.total} bytes at QoS ${qos} (HTTP POST ≈ ${M.httpSize('greenhouse/gh1/temp', '31.5').total})`;
      head.innerHTML = `<span class="ht-pill">QoS ${qos}</span><span class="ht-pill ${F.deliveries === 1 ? 'g' : 'r'}">${F.outcome}</span>`;
    }
    function controls() {
      ed.innerHTML = '';
      const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
      if (mode === 'route') {
        row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Filter tester'));
        const inp = kit.h('input', { type: 'text', value: filt, style: 'width:14rem', 'aria-label': 'Topic filter' }); row.appendChild(inp);
        const out = kit.h('div', { class: 'pl-note', style: 'width:100%' }); ed.appendChild(out);
        const topics = ['greenhouse/gh1/temp', 'greenhouse/gh1/temp/raw', 'greenhouse/gh2/humidity', 'greenhouse/gh1/status', 'greenhouse/gh1/fan/set', '$SYS/broker/clients'];
        const show = () => { filt = inp.value.trim(); out.innerHTML = M.validFilter(filt) ? topics.map(t => `<code>${t}</code> ${M.match(filt, t) ? '✔' : '✘'}`).join(' &nbsp; ') : '<b>Invalid filter</b>: # must be the last level and wildcards must fill a whole level.'; };
        inp.addEventListener('input', show); show();
        return;
      }
      row.appendChild(kit.h('span', { class: 'sim-cap' }, 'QoS'));
      [0, 1, 2].forEach(q => { const b = kit.h('button', { class: 'btn btn-sm' + (q === qos ? ' on' : ''), type: 'button' }, 'QoS ' + q); b.addEventListener('click', () => { qos = q; controls(); kit.setFrames(build(), false); }); row.appendChild(b); });
      row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Lose'));
      [[null, 'nothing'], ['PUBLISH', 'PUBLISH'], ['PUBACK', 'PUBACK'], ['PUBREC', 'PUBREC'], ['PUBREL', 'PUBREL'], ['PUBCOMP', 'PUBCOMP']].forEach(([l, t]) => { const b = kit.h('button', { class: 'btn btn-sm' + (l === lose ? ' on' : ''), type: 'button' }, t); b.addEventListener('click', () => { lose = l; controls(); kit.setFrames(build(), false); }); row.appendChild(b); });
    }
    kit.caption('View');
    const mb = {};
    const setMode = m => { mode = m; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === m)); controls(); kit.setFrames(build(), false); };
    mb.route = kit.button('Broker routing', () => setMode('route'));
    mb.qos = kit.button('QoS handshakes', () => setMode('qos'));
    mb.route.classList.add('on');
    controls();
    return { frames: build(), render };
  });
})();
