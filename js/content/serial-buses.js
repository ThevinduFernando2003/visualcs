/* VisualCS content — Serial buses: UART framing and baud mismatch, I²C addressing and ACK, SPI shift-register exchange, CAN arbitration and bit stuffing (sections A–M). Simulation: js/viz/serial-buses.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const ones = v => v.toString(2).split('').filter(c => c === '1').length;
  /** UART frame: idle 1, start 0, data LSB first, optional parity, 1–2 stop bits (1). */
  function uart(byte, o = {}) {
    const bits = [{ v: 0, k: 'start', l: 'S' }];
    for (let i = 0; i < 8; i++) bits.push({ v: (byte >> i) & 1, k: 'data', l: 'D' + i });
    if (o.parity === 'even' || o.parity === 'odd') { const p = ones(byte) % 2; bits.push({ v: o.parity === 'even' ? p : 1 - p, k: 'parity', l: 'P' }); }
    for (let i = 0; i < (o.stop || 1); i++) bits.push({ v: 1, k: 'stop', l: 'T' });
    return bits;
  }
  /** Receiver: after the start edge, sample at the middle of each bit using its own baud rate. */
  function uartRx(frame, txBaud, rxBaud, o = {}) {
    const level = t => { const k = Math.floor(t * txBaud); return k < 0 || k >= frame.length ? 1 : frame[k].v; };
    const samples = frame.map((b, k) => { const t = (k + 0.5) / rxBaud; return { t, v: level(t), want: b.v, k: b.k, l: b.l }; });
    let byte = 0; samples.filter(s => s.k === 'data').forEach((s, i) => { byte |= s.v << i; });
    const par = samples.find(s => s.k === 'parity');
    const parityErr = par ? ((ones(byte) + par.v) % 2 !== (o.parity === 'even' ? 0 : 1)) : false;
    const framingErr = samples.filter(s => s.k === 'stop').some(s => s.v !== 1);
    return { samples, byte, ok: samples.every(s => s.v === s.want), parityErr, framingErr, drift: (txBaud - rxBaud) / txBaud };
  }
  /** I²C transaction: START, 7-bit address + R/W, ACK, data bytes each followed by ACK, STOP. */
  function i2c(addr, rw, data, devices) {
    const seq = [{ k: 'start', l: 'START' }], present = devices.includes(addr);
    for (let i = 6; i >= 0; i--) seq.push({ k: 'addr', v: (addr >> i) & 1, l: 'A' + i, by: 'master' });
    seq.push({ k: 'rw', v: rw, l: rw ? 'R' : 'W', by: 'master' });
    seq.push({ k: 'ack', v: present ? 0 : 1, l: present ? 'ACK' : 'NACK', by: present ? 'slave' : 'nobody' });
    if (present) data.forEach((d, j) => { for (let i = 7; i >= 0; i--) seq.push({ k: 'data', v: (d >> i) & 1, l: 'D' + i, by: rw ? 'slave' : 'master', byte: j }); seq.push({ k: 'ack', v: rw && j === data.length - 1 ? 1 : 0, l: rw && j === data.length - 1 ? 'NACK' : 'ACK', by: rw ? 'master' : 'slave' }); });
    seq.push({ k: 'stop', l: 'STOP' });
    const clocks = seq.filter(s => s.v != null).length;
    return { seq, present, clocks, bits: clocks + 2 };
  }
  /** SPI: master and slave 8-bit shift registers exchange one bit per clock, MSB first. */
  function spi(m, s) {
    let M = m, S = s; const steps = [{ M, S, mosi: null, miso: null }];
    for (let i = 0; i < 8; i++) { const mosi = (M >> 7) & 1, miso = (S >> 7) & 1; M = ((M << 1) & 0xff) | miso; S = ((S << 1) & 0xff) | mosi; steps.push({ M, S, mosi, miso }); }
    return { steps, master: M, slave: S };
  }
  /** CAN arbitration over 11-bit identifiers: 0 is dominant (wired-AND); a node sending 1 that reads 0 stops. */
  function canArb(ids) {
    const alive = ids.map(() => true), rows = [];
    for (let b = 10; b >= 0; b--) {
      const sent = ids.map((id, n) => (alive[n] ? (id >> b) & 1 : null));
      const bus = sent.some(v => v === 0) ? 0 : 1;
      const lost = sent.map((v, n) => alive[n] && v === 1 && bus === 0);
      lost.forEach((l, n) => { if (l) alive[n] = false; });
      rows.push({ bit: b, sent, bus, lost: lost.map(Boolean) });
    }
    return { rows, winner: alive.indexOf(true) };
  }
  /** CAN bit stuffing: after five identical bits, insert one opposite bit. */
  function stuff(bits) { const out = []; let run = 0, last = null; bits.forEach(b => { out.push({ v: b, s: false }); run = b === last ? run + 1 : 1; last = b; if (run === 5) { out.push({ v: 1 - b, s: true }); last = 1 - b; run = 1; } }); return out; }
  const toBits = (v, n) => Array.from({ length: n }, (_, i) => (v >> (n - 1 - i)) & 1);
  VCS.bus = { uart, uartRx, i2c, spi, canArb, stuff, toBits, ones };

  VCS.defineTopic('serial-buses', {
    tagline: 'Peripherals talk to microcontrollers one bit at a time. <b>UART</b> needs no clock wire but both ends must agree on the baud rate; <b>I²C</b> shares two open-drain wires among many addressed devices; <b>SPI</b> clocks two shift registers in a ring for fast full-duplex transfers; <b>CAN</b> lets many car ECUs share a differential bus where the lowest ID wins arbitration bit by bit.',
    A: {
      what: 'Serial communication sends data one bit after another over few wires. Asynchronous links (UART) frame each byte with a start bit, data bits (LSB first), an optional parity bit and stop bits, and rely on both ends using the same baud rate. Synchronous buses share a clock: I²C uses two open-drain lines (SDA, SCL) with pull-ups, 7-bit device addresses and acknowledge bits; SPI uses a clock, MOSI, MISO and a chip-select per device, shifting bits between master and slave registers simultaneously. CAN is a multi-master, differential, message-based bus for harsh environments; frames are prioritised by identifier through non-destructive bitwise arbitration.',
      why: 'Sensors, displays, memories, radios, GPS modules and other MCUs all connect through these buses. Knowing their framing and timing lets you choose the right bus, wire it correctly, compute throughput and debug a logic-analyser trace when “nothing comes back”.',
      problem: 'Move bytes reliably between chips or boards using as few pins as possible, at the needed speed, with error detection.',
      where: 'UART: GPS modules, Bluetooth/Wi-Fi modems, debug consoles, Arduino’s USB serial. I²C: temperature/humidity sensors, RTCs, small OLED displays, EEPROMs. SPI: SD cards, flash memory, fast displays, ADCs, radio chips. CAN: vehicles (engine, airbags, ABS), industrial automation, medical equipment.',
      happens: 'The sender pulls the line from idle to signal a start → shifts out bits at agreed times (its own timer for UART, the shared clock for I²C/SPI) → the receiver samples each bit (UART: in the middle of the bit; I²C/SPI: on a clock edge) → acknowledgement or error checks (parity, ACK bit, CRC) confirm delivery → a stop condition returns the line to idle.',
      model: '<b>Ways to pass notes in class:</b> UART is two friends who agreed to tap once per second — if one counts faster, the message garbles. I²C is a teacher calling a student’s number and waiting for “present!”. SPI is two people swapping cards one at a time on the teacher’s beat. CAN is everyone starting to speak at once and politely falling silent as soon as someone says a more important word.',
      outcomes: ['Build a UART frame (start, LSB-first data, parity, stop) and compute frame time and throughput.', 'Explain why baud-rate mismatch corrupts data and estimate the tolerance.', 'Trace an I²C transaction with START, address, R/W, ACK/NACK and STOP.', 'Explain open-drain lines and pull-ups on I²C.', 'Trace an SPI exchange and explain full duplex and chip select.', 'Simulate CAN arbitration and bit stuffing, and explain differential signalling.']
    },
    B: {
      title: 'The weather station’s four wires',
      story: 'A weather station has a GPS module, a temperature-pressure sensor, an SD card and a link to a car’s dashboard. The GPS speaks UART at 9600 baud, 8 data bits, no parity, 1 stop bit: each character takes about 1 ms. The sensor sits on I²C at address 0x76 sharing two wires with an OLED display at 0x3C; when the code accidentally calls 0x77, nobody pulls SDA low for the ACK and the read fails with a NACK. The SD card needs megabytes per second, so it uses SPI. In the car, the station joins the CAN bus: when it and the brake controller start sending at the same moment, the brake controller’s lower identifier wins and the station retries a moment later — nothing is lost.',
      life: [['🥁', 'Tapping a rhythm', 'Baud rate.'], ['🙋', '“Number 76?” “Present!”', 'I²C address + ACK.'], ['🔁', 'Swapping cards', 'SPI shift registers.'], ['🗣️', 'Polite meeting', 'CAN arbitration.'], ['📏', 'Agreed letter size', 'Frame format.'], ['✋', 'Raising a hand', 'Chip select.']],
      tech: [['Baud', 'Bits per second on the line', ''], ['8N1', '8 data, no parity, 1 stop', ''], ['SDA / SCL', 'I²C data / clock (open-drain)', ''], ['MOSI / MISO / SCK / CS', 'SPI lines', ''], ['Dominant / recessive', 'CAN 0 / 1', '']],
      map: [['1 ms per character', 'Frame time 10 bits / 9600', ''], ['Read fails', 'NACK: no device at that address', ''], ['Brake controller wins', 'Lowest identifier wins arbitration', '']],
      reality: 'Speeds: UART commonly 9 600–921 600 baud; I²C 100 kHz (standard), 400 kHz (fast), 1 MHz+; SPI tens of MHz; classic CAN up to 1 Mbit/s. Real I²C ACKs are sampled while SCL is high, and CAN frames also carry DLC, data, CRC and ACK fields.'
    },
    C: {
      intro: 'Wiring and framing of the four buses.',
      math: `<div class="formula">UART: frame bits = 1 + data + parity + stop; frame time = bits / baud; bytes/s = baud / bits</div>
        <div class="formula" style="font-size:1rem">I²C write of k bytes: 1 (START) + 9 + 9k + 1 (STOP) bit times &nbsp;&nbsp; SPI: 8 clocks per byte, both directions &nbsp;&nbsp; CAN: bus = AND of all transmitted bits (0 dominant)</div>`,
      diagram: {
        w: 1100, h: 250, title: 'Bus topologies', desc: 'UART connects two devices point to point with TX crossed to RX and no clock. I2C connects one or more masters and many slaves on two shared open-drain lines, SDA and SCL, each with a pull-up resistor. SPI connects a master to slaves with shared clock, MOSI and MISO lines and one chip-select line per slave. CAN connects many nodes to a twisted pair, CAN-high and CAN-low, terminated at both ends.',
        nodes: [['u1', 20, 30, 120, 56, 'MCU', 'TX → RX', 'blue'], ['u2', 180, 30, 120, 56, 'GPS', 'RX ← TX', 'green'], ['i0', 360, 30, 140, 56, 'I²C master', 'SDA, SCL', 'blue'], ['i1', 360, 150, 140, 56, 'Sensor 0x76', 'open-drain', 'green'], ['i2', 520, 150, 140, 56, 'OLED 0x3C', 'open-drain', 'green'], ['s0', 700, 30, 150, 56, 'SPI master', 'SCK, MOSI, MISO', 'blue'], ['s1', 700, 150, 150, 56, 'SD card', 'CS1', 'green'], ['c1', 900, 30, 180, 56, 'CAN node A', 'CAN-H / CAN-L', 'purple'], ['c2', 900, 150, 180, 56, 'CAN node B', '120 Ω ends', 'purple']],
        edges: [['u1', 'u2', 'no clock'], ['i0', 'i1', ''], ['i0', 'i2', 'shared'], ['s0', 's1', 'full duplex'], ['c1', 'c2', 'differential']]
      },
      legend: [['blue', 'Master'], ['green', 'Peripheral'], ['purple', 'Multi-master']]
    },
    D: {
      intro: 'Pick a bus. UART: type a character, choose parity, and watch the frame bit by bit; then detune the receiver’s baud rate and see where its mid-bit samples land. I²C: address a device that is or is not on the bus and follow START, address, ACK/NACK, data and STOP. SPI: watch master and slave shift registers trade bytes. CAN: three nodes start transmitting together — follow the bitwise arbitration until only the lowest identifier remains, then see bit stuffing.',
      whatif: 'Set the UART mismatch to ±3% (still fine) and ±7% (the last bits are mis-sampled). Address 0x77 on I²C. Give two CAN nodes identifiers that differ only in the last bit.',
      reality: 'Waveforms are generated from the protocol rules: UART LSB first with mid-bit sampling; I²C MSB first with the receiver pulling SDA low to ACK; SPI MSB first exchanging through both registers; CAN as a wired-AND where 0 is dominant.'
    },
    E: [
      ['Agree the format', 'Baud and frame (UART), clock speed and addresses (I²C), mode and CS (SPI), bit rate and IDs (CAN).', 'Both sides must interpret bits the same way.', 'Designer', 'Datasheets', 'Configuration', 'Start.'],
      ['Start condition', 'UART start bit 0; I²C SDA falls while SCL high; SPI CS low; CAN start-of-frame.', 'Mark the beginning.', 'Sender / master', 'Idle line', 'Start', 'Send bits.'],
      ['Shift out bits', 'Data, address, identifier bits in the bus’s order (UART LSB first; I²C, SPI, CAN MSB first).', 'Serial transfer.', 'Sender', 'Bytes', 'Bit stream', 'Sample.'],
      ['Sample at the receiver', 'UART: mid-bit using its own clock; I²C/SPI: on a clock edge; CAN: every node reads the bus.', 'Recover the bits.', 'Receiver', 'Line levels', 'Bits', 'Check.'],
      ['Acknowledge / check / arbitrate', 'Parity and stop-bit checks; I²C ACK/NACK; CAN arbitration, CRC and ACK.', 'Detect errors and conflicts.', 'Receiver / all nodes', 'Bits', 'OK / error', 'Finish.'],
      ['Stop and idle', 'UART stop bit 1; I²C SDA rises while SCL high; SPI CS high; CAN end-of-frame.', 'Release the bus.', 'Master / sender', 'Last bit', 'Idle line', 'Next transfer.']
    ],
    F: [
      { term: 'UART framing', alias: ['uart', 'serial', 'rs232', 'start bit', 'stop bit', 'parity', '8n1', 'baud', 'baud rate', 'asynchronous'], def: 'Asynchronous serial: idle high, a 0 start bit, 5–9 data bits LSB first, optional parity, 1–2 stop bits; both ends use the same baud rate.', purpose: 'Simple two-wire (TX/RX) point-to-point links.', how: 'Receiver syncs on the start edge and samples mid-bit.', example: '9600 8N1 → 10 bits per byte → 960 bytes/s.', related: 'Baud mismatch', deep: '<p>Even parity makes the total number of 1s (data + parity) even. A stop bit read as 0 is a framing error.</p>' },
      { term: 'Baud-rate mismatch', alias: ['baud mismatch', 'clock drift', 'framing error', 'oversampling', 'baud error'], def: 'If the receiver’s bit time differs from the sender’s, its mid-bit samples drift; by the last bit they may land in the wrong bit.', purpose: 'Explains garbage characters.', how: 'Drift accumulates across the frame; roughly ±(0.5 bit / 10 bits) ≈ ±5% total tolerance between both ends.', example: '+7% mismatch shifts the 10th sample by 0.67 of a bit.', related: 'UART', deep: '<p>UARTs usually oversample 16× and use a majority vote around the middle; crystal or calibrated clocks keep errors below ~2%.</p>' },
      { term: 'I²C', alias: ['i2c', 'iic', 'twi', 'sda', 'scl', 'i2c address', 'ack', 'nack', 'clock stretching', 'repeated start'], def: 'A two-wire synchronous bus (SDA data, SCL clock), open-drain with pull-ups, supporting many devices identified by 7-bit addresses.', purpose: 'Connect many slow peripherals with two pins.', how: 'START → address + R/W → ACK by slave → data bytes each ACKed → STOP.', example: 'Write to 0x76: 1 + 9 + 9·2 + 1 = 29 bit times = 290 µs at 100 kHz.', related: 'Open drain', deep: '<p>A slave can hold SCL low to slow the master (clock stretching). Addresses are fixed by the chip, sometimes with pins to choose among a few.</p>' },
      { term: 'SPI', alias: ['spi', 'mosi', 'miso', 'sck', 'sclk', 'chip select', 'cs', 'ss', 'cpol', 'cpha', 'spi mode', 'full duplex'], def: 'A synchronous full-duplex bus: the master drives SCK and selects a slave with CS; on each clock one bit goes out on MOSI and one comes back on MISO.', purpose: 'Fast transfers (tens of MHz).', how: 'Master and slave shift registers form a ring; after 8 clocks they have swapped bytes.', example: 'SD cards, TFT displays, flash chips.', related: 'Shift register', deep: '<p>CPOL sets the idle clock level and CPHA which edge samples; both sides must use the same mode (0–3). One CS line per slave.</p>' },
      { term: 'CAN bus', alias: ['can', 'can bus', 'controller area network', 'ecu', 'can h', 'can l', 'termination'], def: 'A multi-master, message-based differential bus (CAN-H/CAN-L twisted pair) developed for vehicles; any node may transmit, every node receives every message.', purpose: 'Robust networking of many controllers with little wiring.', how: 'Differential signalling rejects noise; 120 Ω terminations at both ends; identifiers set priority.', example: 'Engine, airbag and audio ECUs in a car.', related: 'Arbitration', deep: '<p>Error detection: bit monitoring, bit stuffing, frame (form) check, ACK check and CRC. Faulty nodes are confined by error counters.</p>' },
      { term: 'CAN arbitration', alias: ['arbitration', 'dominant', 'recessive', 'wired and', 'csma cr', 'priority', 'identifier'], def: '0 is dominant and 1 recessive, so the bus is the AND of all transmitted bits. Each node compares what it sends with what it reads; a node that sends 1 but reads 0 stops — the lowest identifier wins without corrupting the frame.', purpose: 'Non-destructive, prioritised access.', how: 'Bitwise from the MSB of the identifier.', example: '0x0A3 beats 0x0A5 at the second-last bit.', related: 'CAN', deep: '<p>Losers retry after the frame — CSMA/CR (collision resolution).</p>' },
      { term: 'Bit stuffing', alias: ['bit stuffing', 'stuff bit', 'nrz', 'resynchronisation'], def: 'After five identical consecutive bits the transmitter inserts one opposite bit; receivers remove it.', purpose: 'Guarantee edges for clock resynchronisation; six equal bits signal an error.', how: 'Count runs of equal bits.', example: '0000011 → 00000(1)11.', related: 'CAN', deep: '<p>Stuffing makes frame length data-dependent.</p>' }
    ],
    G: function () {
      const B = VCS.bus, f = B.uart(0x4b, { parity: 'even' }), A = B.canArb([0x0a5, 0x0a3, 0x1f0]), ic = B.i2c(0x76, 0, [0xf4, 0x27], [0x76, 0x3c]);
      return {
        intro: 'Send the character “K” over UART at 9600 baud with even parity; write two bytes to an I²C sensor at 0x76; resolve a CAN collision between identifiers 0x0A5, 0x0A3 and 0x1F0.',
        steps: [
          ['UART bits', `<div class="calc">'K' = 0x4B = 0100 1011₂\nLSB first: ${f.filter(b => b.k === 'data').map(b => b.v).join(' ')}\nfour 1s → even parity bit = ${f.find(b => b.k === 'parity').v}\nframe: ${f.map(b => b.v).join('')} (start, 8 data, parity, stop)</div>`],
          ['UART timing', `<div class="calc">${f.length} bits / 9600 = <span class="hl">${Math.round(f.length / 9600 * 1e6) / 1000} ms</span> per character → ${Math.round(9600 / f.length)} characters/s</div>`],
          ['I²C write', `<div class="calc">START, 1110110 + W(0), ACK, 0xF4, ACK, 0x27, ACK, STOP\n1 + 9 + 2×9 + 1 = ${ic.bits} bit times → ${ic.bits * 10} µs at 100 kHz</div>`],
          ['CAN arbitration', `<div class="calc">0x0A5 = ${B.toBits(0x0a5, 11).join('')}\n0x0A3 = ${B.toBits(0x0a3, 11).join('')}\n0x1F0 = ${B.toBits(0x1f0, 11).join('')}\n${A.rows.filter(r => r.lost.some(Boolean)).map(r => `bit ${r.bit}: bus ${r.bus}, ${r.lost.map((l, n) => (l ? ['0x0A5', '0x0A3', '0x1F0'][n] : null)).filter(Boolean).join(', ')} sent 1 → stops`).join('\n')}\nwinner: <span class="hl">0x0A3</span></div>`]
        ],
        result: `<p>“K” costs ${f.length} bit times (${Math.round(f.length / 9600 * 1e6) / 1000} ms) — the framing overhead is ${f.length - 8} bits per 8 data bits. On CAN, the lowest identifier <b>0x0A3</b> keeps transmitting undisturbed; the others detect that they lost and retry later.</p>`,
        interpret: 'Framing costs bandwidth (UART 8N1 is 80% efficient) but buys synchronisation and error detection; CAN’s arbitration means the most urgent message is never delayed by a collision.',
        tryit: ['115 200 baud, 8N1: how many bytes per second at most?', '<div class="calc">115 200 / 10 = <span class="hl">11 520 bytes/s</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Bus comparison', head: ['', 'UART', 'I²C', 'SPI', 'CAN'], rows: [['Wires', 'TX, RX (+GND)', 'SDA, SCL', 'SCK, MOSI, MISO, CS per slave', 'CAN-H, CAN-L'], ['Clock', 'None (agreed baud)', 'Shared SCL', 'Shared SCK', 'None (resync on edges)'], ['Duplex', 'Full', 'Half', 'Full', 'Half'], ['Devices', '2', 'Many (addresses)', 'Many (one CS each)', 'Many (IDs)'], ['Typical speed', '9.6–921.6 kbaud', '100 kHz–1 MHz', '1–50 MHz', '≤ 1 Mbit/s (classic)'], ['Error detection', 'Parity, framing', 'ACK/NACK', 'None built in', 'CRC, ACK, stuffing, monitoring'], ['Distance', 'Short (RS-232/485 longer)', 'On-board', 'On-board', 'Tens of metres+']] },
        { title: 'Bit order and idle state', head: ['Bus', 'Bit order', 'Idle', 'Start'], rows: [['UART', 'LSB first', 'High', 'Start bit 0'], ['I²C', 'MSB first', 'Both high', 'SDA ↓ while SCL high'], ['SPI', 'MSB first (usually)', 'CS high', 'CS ↓'], ['CAN', 'MSB first', 'Recessive', 'Dominant SOF']] }
      ],
      choose: { options: ['UART', 'I²C', 'SPI', 'CAN'], questions: [['Talk to a GPS module', [3, 0, 0, 0], [1, 0, 0, 0], 'Point-to-point text.'], ['Five slow sensors with only two free pins', [0, 3, 1, 0], [0, 1, 0, 0], 'Addressed shared bus.'], ['Stream data to an SD card fast', [0, 0, 3, 0], [0, 0, 1, 0], 'High speed.'], ['Network 20 controllers in a tractor', [0, 0, 0, 3], [0, 0, 0, 1], 'Robust multi-master.']] }
    },
    I: {
      adv: [['Few pins', 'Serial vs parallel.'], ['Standard', 'Countless compatible parts.'], ['Shared buses', 'I²C/CAN scale to many devices.'], ['Robustness', 'CAN differential + CRC.']],
      dis: [['Speed limits', 'I²C slow, UART needs matching clocks.'], ['Pin growth', 'SPI needs a CS per slave.'], ['Address clashes', 'Two identical I²C chips.']],
      lim: [['Distance', 'On-board buses don’t travel far.'], ['Noise', 'Single-ended lines pick up interference.'], ['No built-in error checks', 'SPI.']],
      apps: [['Sensors', 'I²C.'], ['Storage/displays', 'SPI.'], ['Modems/GPS', 'UART.'], ['Vehicles/industry', 'CAN.']]
    },
    J: {
      defs: [['Baud rate', `Number of ${kw('symbols (bits) per second')} on the line.`], ['ACK (I²C)', `The receiver ${kw('pulls SDA low')} for one clock to acknowledge a byte.`], ['Arbitration (CAN)', `Bitwise contention where ${kw('dominant 0 wins')} — lowest ID has priority.`]],
      two: [['Why does UART not need a clock line?', `<p>Both ends use the ${kw('same baud rate')} and resynchronise on each start bit.</p>`], ['Why are I²C lines open-drain?', `<p>So many devices can share them safely (${kw('wired-AND')}) with pull-ups.</p>`], ['What is MISO?', `<p>${kw('Master In, Slave Out')} — data from slave to master on SPI.</p>`]],
      five: [['Draw the UART frame for a byte with even parity.', '<p>Section G.</p>'], ['Explain CAN arbitration with an example.', '<p>Section G / F.</p>']],
      ten: [['Compare UART, I²C, SPI and CAN and choose buses for a multi-sensor IoT node.', '<p>Wires, clocking, duplex, addressing, speed, error handling, distance → justified choices.</p>']],
      numerical: [['19 200 baud, 8E1 (even parity): frame bits and time?', '<div class="calc">1 + 8 + 1 + 1 = 11 bits → 11/19 200 = <span class="hl">0.573 ms</span></div>'], ['I²C read of 4 bytes at 400 kHz: bit times and duration?', '<div class="calc">1 + 9 + 36 + 1 = 47 → <span class="hl">117.5 µs</span></div>']],
      marks: '<ul class="mb-0"><li>Frame/transaction diagram: 4.</li><li>Calculation: 3.</li><li>Comparison: 3.</li></ul>',
      keywords: ['UART', 'baud', 'start bit', 'parity', 'I²C', 'ACK', 'SPI', 'MOSI', 'CAN', 'arbitration']
    },
    K: [
      { t: 'mcq', q: 'In a UART frame, data bits are sent…', o: ['MSB first', 'LSB first', 'Both at once', 'In random order'], a: 1, why: 'UART is LSB first.', no: ['I²C/SPI.', null, 'Serial.', 'No.'] },
      { t: 'num', q: '9600 baud, 8N1. Maximum bytes per second?', a: 960, tol: 0, why: '10 bits per byte.' },
      { t: 'num', q: 'Byte 0x37 (0011 0111) with even parity. Parity bit?', a: 1, tol: 0, why: 'Five 1s → parity 1 makes six.' },
      { t: 'tf', q: 'True or false: on I²C, the receiving device acknowledges a byte by pulling SDA low.', a: true, why: 'ACK = 0.' },
      { t: 'mcq', q: 'An I²C read returns NACK right after the address. Most likely cause?', o: ['Wrong baud rate', 'No device at that address', 'MISO not connected', 'Bit stuffing'], a: 1, why: 'Nobody ACKs.', no: ['UART.', null, 'SPI.', 'CAN.'] },
      { t: 'mcq', q: 'SPI is full duplex because…', o: ['It has two clocks', 'Master and slave shift bits out and in on every clock', 'It uses addresses', 'It is differential'], a: 1, why: 'MOSI and MISO simultaneously.', no: ['One clock.', null, 'CS, not addresses.', 'No.'] },
      { t: 'num', q: 'CAN IDs 0x120 and 0x11F transmit together. Which wins? Enter the ID in decimal.', a: 287, tol: 0, why: '0x11F = 287 < 0x120 = 288.' },
      { t: 'fill', q: 'In CAN, a 0 bit is called ____ because it overrides a 1.', a: ['dominant'], why: 'Wired-AND.' },
      { t: 'scn', q: 'A GPS prints garbage but the wiring is right. What do you check first?', o: ['Pull-up resistors', 'Baud rate and frame settings', 'Chip select', 'CAN termination'], a: 1, why: 'UART mismatch.', no: ['I²C.', null, 'SPI.', 'CAN.'] },
      { t: 'order', q: 'Order an I²C write.', o: ['START', 'Address + W', 'ACK from slave', 'Data byte + ACK', 'STOP'], why: 'Transaction.' },
      { t: 'match', q: 'Match.', o: [['UART', 'Start and stop bits'], ['I²C', '7-bit addresses'], ['SPI', 'Chip select'], ['CAN', 'Arbitration']], why: 'Features.' }
    ],
    L: { scenario: 'A teammate asks why the new humidity sensor “doesn’t answer” on I²C, while the OLED on the same wires works.', model: '<p>“The bus itself is fine — the OLED ACKs at <b>0x3C</b>. When we call the sensor, nobody pulls SDA low in the ACK slot, so we get a <b>NACK</b>: no device answered that address. Check the datasheet address (many sensors have two, selected by a pin — 0x76 vs 0x77), check it has power, and run an I²C scan that tries every address and lists who ACKs.”</p>', checklist: ['ACK/NACK', 'Address', 'Address-select pin', 'Power', 'Scanner'] },
    M: {
      myths: [['UART sends MSB first.', 'LSB first.', ''], ['Any baud error is fatal.', 'A few % total is tolerated.', ''], ['I²C devices drive lines high.', 'They only pull low; resistors pull up.', ''], ['SPI has addresses.', 'It uses chip-select lines.', ''], ['A CAN collision destroys both messages.', 'Arbitration is non-destructive; the winner continues.', '']],
      sheet: { def: 'Serial buses move bits one at a time: UART (async), I²C (2-wire addressed), SPI (fast full duplex), CAN (robust multi-master).', flow: 'Agree format → start → shift bits → sample → ACK/check/arbitrate → stop', points: ['UART: start 0, LSB first, stop 1.', 'frame time = bits/baud.', 'I²C: START, addr+R/W, ACK, STOP.', 'SPI: exchange, CS per slave.', 'CAN: 0 dominant, lowest ID wins.'], keywords: ['baud', 'ACK', 'MOSI/MISO', 'arbitration', 'bit stuffing'], formula: 'bytes/s = baud / frame bits' }
    }
  });
})();
