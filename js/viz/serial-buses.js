/* VisualCS simulation — UART frame and receiver sampling with baud mismatch; I²C transaction with ACK/NACK; SPI shift-register exchange; CAN bitwise arbitration and bit stuffing */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('serial-buses', function (kit) {
    const B = VCS.bus, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 340, 'Logic-analyser view of the bus lines');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const S = { mode: 'uart', ch: 'K', parity: 'even', stop: 1, baud: 9600, mis: 0, addr: 0x76, rw: 0, m: 0xa5, s: 0x3c, ids: [0x0a5, 0x0a3, 0x1f0] };
    const DEV = [0x76, 0x3c], WDATA = [0xf4, 0x27], RDATA = [0x66, 0x1c];
    const hx = (v, n = 2) => '0x' + v.toString(16).toUpperCase().padStart(n, '0');
    const b8 = v => v.toString(2).padStart(8, '0');
    const r3 = v => String(Math.round(v * 1000) / 1000);
    const COL = { start: '#dc2626', data: '#2563eb', parity: '#ca8a04', stop: '#16a34a', addr: '#7c3aed', rw: '#db2777', ack: '#16a34a' };
    function build() {
      if (S.mode === 'uart') {
        const byte = S.ch.charCodeAt(0) & 0xff, f = B.uart(byte, S), rx = B.uartRx(f, S.baud, S.baud * (1 + S.mis / 100), S);
        const fmt = `${S.baud} ${8}${S.parity === 'none' ? 'N' : S.parity === 'even' ? 'E' : 'O'}${S.stop}`;
        return [
          { s: 0, ph: 0, t: `Format ${fmt}: '${S.ch}' = ${hx(byte)} = ${b8(byte)}₂`, x: 'Both ends must be configured identically: baud rate, data bits, parity and stop bits. The idle line is high (1).' },
          { s: 1, ph: 1, t: 'Start bit: the line drops to 0', x: 'The falling edge tells the receiver a character is coming; it starts its own bit timer from this edge.' },
          { s: 2, ph: 2, t: `Data bits, LSB first: ${f.filter(b => b.k === 'data').map(b => b.v).join(' ')}`, x: `UART sends bit 0 first. Read right-to-left to get back ${b8(byte)}.` },
          { s: 4, ph: 3, t: S.parity === 'none' ? `Stop bit${S.stop > 1 ? 's' : ''}: back to 1` : `${S.parity} parity bit = ${f.find(b => b.k === 'parity').v}, then stop`, x: S.parity === 'none' ? 'The stop bit returns the line to idle and guarantees a falling edge for the next start bit.' : `The data has ${B.ones(byte)} ones; the parity bit makes the total ${S.parity}. A single flipped bit will break that and be detected.` },
          { s: 3, ph: 4, t: S.mis === 0 ? 'Receiver samples the middle of each bit' : `Receiver ${S.mis > 0 ? 'fast' : 'slow'} by ${Math.abs(S.mis)}%: ${rx.ok ? 'samples drift but still land in the right bits' : 'samples drift into the wrong bits!'}`, x: `The receiver samples at (k + ½) of ITS bit time after the start edge. Drift accumulates: by the last bit it has moved ${r3(Math.abs(S.mis) / 100 * (f.length - 0.5))} bit times. Decoded ${hx(rx.byte)}${rx.parityErr ? ' · parity error' : ''}${rx.framingErr ? ' · framing error' : ''}.` },
          { s: 5, ph: 5, t: `${f.length} bits per character → ${r3(f.length / S.baud * 1000)} ms, ${Math.round(S.baud / f.length)} char/s`, x: `Efficiency = 8 / ${f.length} = ${Math.round(800 / f.length)}%. Frame overhead buys synchronisation and error detection without a clock wire.`, end: true }
        ];
      }
      if (S.mode === 'i2c') {
        const T = B.i2c(S.addr, S.rw, S.rw ? RDATA : WDATA, DEV);
        const ack = T.seq.find(x => x.k === 'ack');
        return [
          { s: 1, ph: 'start', t: 'START: SDA falls while SCL is high', x: 'Normally SDA only changes while SCL is low. A change while SCL is high is a special condition: falling = START, rising = STOP. Every device now listens for its address.' },
          { s: 2, ph: 'addr', t: `Address ${hx(S.addr)} = ${S.addr.toString(2).padStart(7, '0')} + ${S.rw ? 'R (1)' : 'W (0)'}`, x: 'The master sends the 7-bit address MSB first, then the read/write bit. Devices sample SDA on each rising edge of SCL.' },
          { s: 4, ph: 'ack', t: T.present ? `ACK: device ${hx(S.addr)} pulls SDA low` : `NACK: no device answers ${hx(S.addr)}`, x: T.present ? 'On the 9th clock the master releases SDA; the addressed device pulls it low (0 = ACK). Lines are open-drain: anyone can pull low, the pull-up makes high.' : `Devices on this bus: ${DEV.map(d => hx(d)).join(', ')}. Nobody pulls SDA low, so the pull-up leaves it high — a NACK. The master gives up and sends STOP.` },
          { s: 2, ph: 'data', t: T.present ? `${S.rw ? 'Slave sends' : 'Master writes'} ${(S.rw ? RDATA : WDATA).map(d => hx(d)).join(', ')}` : 'No data phase after a NACK', x: T.present ? (S.rw ? 'In a read, the slave drives the data bits and the master ACKs each byte except the last, which it NACKs to say “enough”.' : 'Each byte is followed by an ACK from the slave.') : 'The transaction ends.' },
          { s: 5, ph: 'stop', t: `STOP: SDA rises while SCL high — ${T.bits} bit times = ${T.bits * 10} µs at 100 kHz`, x: `1 START + 9 address/ACK + ${T.present ? (S.rw ? RDATA : WDATA).length + ' × 9 data/ACK' : '0 data'} + 1 STOP.`, end: true, ack }
        ];
      }
      if (S.mode === 'spi') {
        const X = B.spi(S.m, S.s), fr = [{ s: 1, ph: 0, t: `CS low: master ${hx(S.m)}, slave ${hx(S.s)} ready to swap`, x: 'The master selects the slave by pulling its chip-select low. Both have an 8-bit shift register; MOSI carries master → slave, MISO slave → master.' }];
        for (let k = 1; k <= 8; k++) fr.push({ s: k < 8 ? 2 : 4, ph: k, t: `Clock ${k}: MOSI = ${X.steps[k].mosi}, MISO = ${X.steps[k].miso}`, x: k < 8 ? 'On each clock both registers shift left by one: the master’s MSB goes out on MOSI into the slave’s LSB, while the slave’s MSB comes back on MISO into the master’s LSB.' : `After 8 clocks the bytes have swapped: master now holds ${hx(X.master)}, slave holds ${hx(X.slave)}. Full duplex — every write is also a read.` });
        fr.push({ s: 5, ph: 9, t: 'CS high: transfer complete', x: 'Raising CS ends the transfer. With several slaves, each has its own CS line; only the selected one drives MISO.', end: true });
        return fr;
      }
      const A = B.canArb(S.ids), names = ['A', 'B', 'C'], fr = [{ s: 1, ph: -1, t: `Nodes A ${hx(S.ids[0], 3)}, B ${hx(S.ids[1], 3)}, C ${hx(S.ids[2], 3)} start together`, x: 'All three see an idle bus and begin a frame at the same moment. CAN resolves this without destroying any frame: 0 (dominant) overrides 1 (recessive), and every node reads the bus while it transmits.' }];
      A.rows.forEach((r, k) => { const lost = r.lost.map((l, n) => (l ? names[n] : null)).filter(Boolean); fr.push({ s: lost.length ? 4 : 2, ph: k, t: `ID bit ${r.bit}: bus = ${r.bus}${lost.length ? ` — ${lost.join(', ')} sent 1, read 0 → stop${lost.length > 1 ? '' : 's'}` : ''}`, x: lost.length ? 'A node that sends recessive 1 but reads dominant 0 knows a higher-priority frame is on the bus. It switches to receiving and will retry later.' : 'Every node still transmitting sent the same bit or lost nothing; arbitration continues.' }); });
      const st = B.stuff([0, ...B.toBits(S.ids[A.winner], 11)]);
      fr.push({ s: 5, ph: 11, t: `Winner: node ${names[A.winner]} (${hx(S.ids[A.winner], 3)}) — then bit stuffing adds ${st.filter(b => b.s).length} bit(s)`, x: 'The lowest identifier always wins. Before transmission, after any five identical bits an opposite “stuff” bit is inserted so receivers see enough edges to stay synchronised; six equal bits in a row would signal an error.', end: true });
      return fr;
    }
    function lane(ctx, y, h, label, levels, x0, w, color, opts = {}) {
      // levels: [{v, n (width units), col}] ; total units = opts.units
      const U = opts.units || levels.reduce((s, l) => s + (l.n || 1), 0), X = u => x0 + u / U * w;
      plot.label(ctx, label, 8, y + h / 2 + 4, { size: 12, weight: 800, color });
      let u = 0, prev = null;
      levels.forEach(l => { const n = l.n || 1, yy = l.v == null ? y + h / 2 : y + (l.v ? 0 : h); ctx.strokeStyle = l.col || color; ctx.lineWidth = 2.5; ctx.setLineDash(l.v == null ? [4, 4] : []); ctx.beginPath(); if (prev != null) { ctx.moveTo(X(u), prev); ctx.lineTo(X(u), yy); } else ctx.moveTo(X(u), yy); ctx.lineTo(X(u + n), yy); ctx.stroke(); ctx.setLineDash([]); if (l.lab) plot.label(ctx, l.lab, X(u + n / 2), opts.labY != null ? opts.labY : y - 6, { size: 11, align: 'center', weight: 700, color: l.col || color, mono: true }); prev = yy; u += n; });
      return X;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(); side.innerHTML = '';
      if (S.mode === 'uart') {
        const byte = S.ch.charCodeAt(0) & 0xff, f = B.uart(byte, S), show = [0, 1, 1 + 8, f.length, f.length, f.length][fr.ph];
        const lv = [{ v: 1, n: 1.5, lab: 'idle', col: '#94a3b8' }, ...f.map((b, k) => (k < show ? { v: b.v, n: 1, lab: `${b.l}=${b.v}`, col: COL[b.k] } : { v: null, n: 1, col: '#cbd5e1' })), { v: 1, n: 1.5, lab: 'idle', col: '#94a3b8' }];
        const X = lane(ctx, 50, 60, 'TX line', lv, 100, 880, '#475569');
        if (fr.ph === 0) f.forEach((b, k) => { ctx.fillStyle = VCS.rgba(COL[b.k], 0.15); ctx.fillRect(X(1.5 + k) + 1, 140, X(2.5 + k) - X(1.5 + k) - 2, 40); plot.label(ctx, b.k, X(2 + k), 165, { size: 10, align: 'center', color: COL[b.k], weight: 700 }); });
        if (fr.ph >= 4) {
          const rx = B.uartRx(f, S.baud, S.baud * (1 + S.mis / 100), S);
          plot.label(ctx, `receiver (${S.mis > 0 ? '+' : ''}${S.mis}%)`, 8, 220, { size: 12, weight: 800, color: '#7c3aed' });
          rx.samples.forEach(s => { const u = 1.5 + s.t * S.baud, good = s.v === s.want; plot.line(ctx, [[X(u), 40], [X(u), 230]], good ? 'rgba(22,163,74,.5)' : 'rgba(220,38,38,.8)', 1.5, [3, 3]); plot.point(ctx, X(u), 230, 'circle', good ? '#16a34a' : '#dc2626', 6); plot.label(ctx, String(s.v), X(u), 254, { size: 12, align: 'center', weight: 800, color: good ? '#16a34a' : '#dc2626', mono: true }); });
          plot.label(ctx, `decoded ${hx(rx.byte)} = ${b8(rx.byte)} ${rx.byte === byte ? '✔' : '✘'}${rx.parityErr ? '  parity error' : ''}${rx.framingErr ? '  framing error' : ''}`, 100, 300, { size: 14, weight: 800, mono: true, color: rx.byte === byte && !rx.parityErr && !rx.framingErr ? '#16a34a' : '#dc2626' });
          side.innerHTML = `<table class="data"><thead><tr><th>bit</th>${rx.samples.map(s => `<th>${s.l}</th>`).join('')}</tr></thead><tbody><tr><td>sent</td>${rx.samples.map(s => `<td>${s.want}</td>`).join('')}</tr><tr><td>sampled</td>${rx.samples.map(s => `<td class="${s.v === s.want ? 'ok' : 'bad'}">${s.v}</td>`).join('')}</tr><tr><td>sample at (TX bits)</td>${rx.samples.map(s => `<td>${r3(s.t * S.baud)}</td>`).join('')}</tr></tbody></table>`;
        }
        calc.textContent = `bit time = 1/${S.baud} = ${r3(1e6 / S.baud)} µs;  frame ${f.length} bits = ${r3(f.length / S.baud * 1000)} ms;  ${Math.round(S.baud / f.length)} bytes/s;  efficiency ${Math.round(800 / f.length)}%`;
        head.innerHTML = `<span class="ht-pill">UART</span><span class="ht-pill b">${S.baud} ${8}${S.parity[0].toUpperCase()}${S.stop}</span>`;
        return;
      }
      if (S.mode === 'i2c') {
        const T = B.i2c(S.addr, S.rw, S.rw ? RDATA : WDATA, DEV), order = ['start', 'addr', 'ack', 'data', 'stop'], upto = order.indexOf(fr.ph);
        let firstAck = true; const vis = T.seq.filter(x => { const g = x.k === 'rw' ? 'addr' : x.k === 'ack' ? (firstAck ? (firstAck = false, 'ack') : 'data') : x.k; return order.indexOf(g) <= upto; });
        const scl = [{ v: 1, n: 1 }], sda = [{ v: 1, n: 1 }];
        vis.forEach(x => {
          if (x.k === 'start') { scl.push({ v: 1, n: 1 }); sda.push({ v: 1, n: 0.5 }, { v: 0, n: 0.5, lab: 'S', col: '#dc2626' }); return; }
          if (x.k === 'stop') { scl.push({ v: 0, n: 0.5 }, { v: 1, n: 1 }); sda.push({ v: 0, n: 0.75 }, { v: 1, n: 0.75, lab: 'P', col: '#dc2626' }); return; }
          const col = x.by === 'slave' ? '#16a34a' : x.by === 'nobody' ? '#94a3b8' : x.k === 'ack' ? '#2563eb' : COL[x.k] || '#2563eb';
          scl.push({ v: 0, n: 0.5 }, { v: 1, n: 0.5 }); sda.push({ v: x.v, n: 1, lab: x.k === 'ack' ? x.l : String(x.v), col });
        });
        const units = Math.max(scl.reduce((s, l) => s + l.n, 0), sda.reduce((s, l) => s + l.n, 0)) + 0.5;
        lane(ctx, 70, 50, 'SCL', scl, 100, 880, '#64748b', { units });
        lane(ctx, 170, 50, 'SDA', sda, 100, 880, '#2563eb', { units, labY: 240 });
        plot.label(ctx, 'blue/purple = master drives · green = slave pulls low · grey = released (pull-up)', 100, 290, { size: 11, color: th.muted });
        side.innerHTML = `<table class="data"><thead><tr><th>field</th><th>bits</th><th>driven by</th></tr></thead><tbody>${[['START', '—', 'master'], ['Address', S.addr.toString(2).padStart(7, '0'), 'master'], ['R/W', String(S.rw), 'master'], ['ACK?', T.present ? '0 (ACK)' : '1 (NACK)', T.present ? 'slave ' + hx(S.addr) : 'nobody'], ...(T.present ? (S.rw ? RDATA : WDATA).map((d, j) => [`Data ${j + 1}`, b8(d) + (S.rw && j === RDATA.length - 1 ? ' + NACK' : ' + ACK'), S.rw ? 'slave' : 'master']) : []), ['STOP', '—', 'master']].map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td class="${c === 'nobody' ? 'bad' : ''}">${c}</td></tr>`).join('')}</tbody></table>`;
        calc.textContent = `${T.bits} bit times × 10 µs (100 kHz) = ${T.bits * 10} µs`;
        head.innerHTML = `<span class="ht-pill">I²C</span><span class="ht-pill b">${hx(S.addr)} ${S.rw ? 'read' : 'write'}</span><span class="ht-pill ${T.present ? 'g' : 'r'}">${T.present ? 'ACK' : 'NACK'}</span>`;
        return;
      }
      if (S.mode === 'spi') {
        const X = B.spi(S.m, S.s), k = Math.min(8, fr.ph), st = X.steps[k];
        const reg = (x, y, v, label, color) => { plot.label(ctx, label, x, y - 10, { size: 13, weight: 800, color }); for (let b = 0; b < 8; b++) { const bit = (v >> (7 - b)) & 1, fresh = b >= 8 - k; ctx.fillStyle = fresh ? VCS.rgba(label.startsWith('Master') ? '#16a34a' : '#2563eb', 0.25) : VCS.rgba(color, 0.08); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.fillRect(x + b * 40, y, 38, 38); ctx.strokeRect(x + b * 40, y, 38, 38); plot.label(ctx, String(bit), x + b * 40 + 19, y + 25, { size: 16, align: 'center', weight: 800, mono: true }); } plot.label(ctx, hx(v), x + 330, y + 25, { size: 14, weight: 800, mono: true, color }); };
        reg(60, 30, st.M, 'Master register', '#2563eb'); reg(560, 30, st.S, 'Slave register', '#16a34a');
        plot.line(ctx, [[380, 60], [560, 60]], '#2563eb', 2); plot.label(ctx, `MOSI ${st.mosi ?? ''} →`, 470, 52, { size: 12, align: 'center', weight: 800, color: '#2563eb' });
        plot.line(ctx, [[560, 82], [380, 82]], '#16a34a', 2); plot.label(ctx, `← MISO ${st.miso ?? ''}`, 470, 100, { size: 12, align: 'center', weight: 800, color: '#16a34a' });
        const sck = [{ v: 0, n: 1 }], mosi = [{ v: null, n: 1 }], miso = [{ v: null, n: 1 }], cs = [{ v: 1, n: 0.5 }, { v: fr.ph === 9 ? 1 : 0, n: 0.5 }];
        for (let j = 1; j <= 8; j++) { const on = j <= k; sck.push(on ? { v: 0, n: 0.5 } : { v: null, n: 0.5 }, on ? { v: 1, n: 0.5 } : { v: null, n: 0.5 }); mosi.push(on ? { v: X.steps[j].mosi, n: 1, lab: String(X.steps[j].mosi), col: '#2563eb' } : { v: null, n: 1 }); miso.push(on ? { v: X.steps[j].miso, n: 1, lab: String(X.steps[j].miso), col: '#16a34a' } : { v: null, n: 1 }); cs.push({ v: fr.ph === 9 ? 1 : 0, n: 1 }); }
        sck.push({ v: 0, n: 1 }); mosi.push({ v: null, n: 1 }); miso.push({ v: null, n: 1 }); cs.push({ v: fr.ph === 9 ? 1 : 0, n: 0.5 }, { v: 1, n: 0.5 });
        lane(ctx, 140, 26, 'CS', cs, 100, 880, '#dc2626', { units: 10 }); lane(ctx, 190, 26, 'SCK', sck, 100, 880, '#64748b', { units: 10 }); lane(ctx, 240, 26, 'MOSI', mosi, 100, 880, '#2563eb', { units: 10, labY: 282 }); lane(ctx, 296, 26, 'MISO', miso, 100, 880, '#16a34a', { units: 10, labY: 336 });
        calc.textContent = `after ${k} clock${k === 1 ? '' : 's'}: master ${b8(st.M)}  slave ${b8(st.S)}${k === 8 ? '  — swapped' : ''}`;
        head.innerHTML = `<span class="ht-pill">SPI mode 0</span><span class="ht-pill b">${hx(S.m)} ⇄ ${hx(S.s)}</span>`;
        return;
      }
      const A = B.canArb(S.ids), names = ['A', 'B', 'C'], cols = ['#2563eb', '#db2777', '#ca8a04'], upto = fr.ph;
      const bitsOf = id => B.toBits(id, 11);
      if (fr.ph <= 10) {
        let alive = [true, true, true];
        const lanes = [[], [], []], bus = [];
        for (let k = 0; k <= 10; k++) { const r = A.rows[k]; if (k > upto) { lanes.forEach(l => l.push({ v: null, n: 1 })); bus.push({ v: null, n: 1 }); continue; } r.sent.forEach((v, n) => lanes[n].push(v == null || !alive[n] ? { v: null, n: 1, col: '#cbd5e1' } : { v, n: 1, lab: String(v), col: r.lost[n] ? '#dc2626' : cols[n] })); bus.push({ v: r.bus, n: 1, lab: String(r.bus), col: '#0f172a' }); r.lost.forEach((l, n) => { if (l) alive[n] = false; }); }
        lanes.forEach((l, n) => lane(ctx, 30 + n * 72, 36, `${names[n]} ${hx(S.ids[n], 3)}`, l, 140, 840, cols[n], { units: 11 }));
        lane(ctx, 250, 36, 'bus (AND)', bus, 140, 840, '#0f172a', { units: 11, labY: 304 });
        for (let k = 0; k <= 10; k++) plot.label(ctx, 'b' + (10 - k), 140 + (k + 0.5) / 11 * 840, 322, { size: 10, align: 'center', color: th.muted });
      } else {
        const st = B.stuff([0, ...bitsOf(S.ids[A.winner])]);
        lane(ctx, 60, 50, 'SOF + ID', [0, ...bitsOf(S.ids[A.winner])].map((v, k) => ({ v, n: 1, lab: String(v), col: k ? '#2563eb' : '#dc2626' })), 140, 840, '#2563eb', { units: st.length });
        lane(ctx, 200, 50, 'on the wire', st.map(b => ({ v: b.v, n: 1, lab: b.s ? '[' + b.v + ']' : String(b.v), col: b.s ? '#dc2626' : '#2563eb' })), 140, 840, '#2563eb', { units: st.length });
        plot.label(ctx, '[ ] = stuff bit inserted after five equal bits', 140, 300, { size: 12, color: '#dc2626', weight: 700 });
      }
      side.innerHTML = `<table class="data"><thead><tr><th>node</th><th>ID</th><th>binary</th><th>result</th></tr></thead><tbody>${S.ids.map((id, n) => `<tr><td>${names[n]}</td><td>${hx(id, 3)}</td><td>${bitsOf(id).join('')}</td><td class="${n === A.winner ? 'ok' : ''}">${n === A.winner ? 'wins' : 'loses at bit ' + A.rows.find(r => r.lost[n]).bit}</td></tr>`).join('')}</tbody></table>`;
      calc.textContent = `lowest ID wins: ${hx(S.ids[A.winner], 3)} — bus bits so far ${A.rows.slice(0, Math.min(11, upto + 1)).map(r => r.bus).join('')}`;
      head.innerHTML = `<span class="ht-pill">CAN arbitration</span><span class="ht-pill b">0 dominant · 1 recessive</span>`;
    }
    function controls() {
      ed.innerHTML = ''; ctrl.innerHTML = '';
      const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
      const btns = (label, opts, cur, set) => { row.appendChild(kit.h('span', { class: 'sim-cap' }, label)); opts.forEach(([v, t]) => { const b = kit.h('button', { class: 'btn btn-sm' + (v === cur ? ' on' : ''), type: 'button' }, t); b.addEventListener('click', () => { set(v); controls(); kit.setFrames(build(), true); }); row.appendChild(b); }); };
      const inp = (label, val, w, on) => { row.appendChild(kit.h('span', { class: 'sim-cap' }, label)); const e = kit.h('input', { type: 'text', value: val, style: `width:${w}rem`, 'aria-label': label }); e.addEventListener('change', () => { on(e.value); kit.setFrames(build(), false); }); row.appendChild(e); };
      const hexIn = (s, max) => { const v = parseInt(String(s).replace(/^0x/i, ''), 16); return Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : null; };
      if (S.mode === 'uart') {
        inp('Character', S.ch, 3, v => { if (v) S.ch = v[0]; });
        btns('Parity', [['none', 'none'], ['even', 'even'], ['odd', 'odd']], S.parity, v => { S.parity = v; });
        btns('Stop', [[1, '1'], [2, '2']], S.stop, v => { S.stop = v; });
        btns('Baud', [[9600, '9600'], [115200, '115200']], S.baud, v => { S.baud = v; });
        kit.slider(ctrl, 'receiver baud error (%)', -10, 10, 0.5, S.mis, v => { S.mis = v; kit.setFrames(build(), true); });
      } else if (S.mode === 'i2c') {
        btns('Address', [[0x76, '0x76 sensor'], [0x3c, '0x3C OLED'], [0x77, '0x77 (absent)']], S.addr, v => { S.addr = v; });
        btns('Direction', [[0, 'write'], [1, 'read']], S.rw, v => { S.rw = v; });
      } else if (S.mode === 'spi') {
        inp('Master byte (hex)', hx(S.m), 4, v => { const x = hexIn(v, 255); if (x != null) S.m = x; });
        inp('Slave byte (hex)', hx(S.s), 4, v => { const x = hexIn(v, 255); if (x != null) S.s = x; });
      } else {
        S.ids.forEach((id, n) => inp(`Node ${'ABC'[n]} ID (hex)`, hx(id, 3), 4, v => { const x = hexIn(v, 0x7ff); if (x != null) S.ids[n] = x; }));
      }
    }
    kit.caption('Bus');
    const mb = {};
    const setMode = m => { S.mode = m; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === m)); controls(); kit.setFrames(build(), false); };
    mb.uart = kit.button('UART', () => setMode('uart'));
    mb.i2c = kit.button('I²C', () => setMode('i2c'));
    mb.spi = kit.button('SPI', () => setMode('spi'));
    mb.can = kit.button('CAN', () => setMode('can'));
    mb.uart.classList.add('on');
    controls();
    return { frames: build(), render };
  });
})();
