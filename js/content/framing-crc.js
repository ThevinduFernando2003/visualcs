/* VisualCS content — data-link framing and error detection: character (byte) stuffing and bit stuffing with flags, parity and why it misses even errors, CRC as modulo-2 polynomial division worked step by step for frame 110110010111 with generator 10011, the receiver check catching a flipped bit, and which error patterns a CRC is guaranteed to detect (sections A–M). Simulation: js/viz/framing-crc.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('framing-crc', {
    tagline: 'The data-link layer must find where a frame starts and ends (<b>framing</b>) and notice corrupted bits (<b>error detection</b>). Flags with <b>byte or bit stuffing</b> solve framing. A <b>CRC</b> appends the remainder of modulo-2 division by a generator polynomial; the receiver divides again and accepts only a zero remainder.',
    A: {
      what: '<p><b>Framing</b> splits the bit stream into frames, and there are two main schemes:</p><ul><li><b>Character-oriented</b> framing delimits frames with a FLAG byte. If FLAG or ESC appears in the data, the sender inserts an ESC before it (<b>byte stuffing</b>), and the receiver removes it.</li><li><b>Bit-oriented</b> framing (HDLC) uses the flag 01111110. Inside the data, the sender inserts a 0 after every run of five 1s (<b>bit stuffing</b>), so the flag can never appear by accident, and the receiver removes each 0 that follows five 1s. For example, 0111111111110 becomes 011111<b>0</b>11111<b>0</b>10.</li></ul><p>Byte stuffing ties frames to 8-bit characters; bit stuffing works on arbitrary bit strings with less overhead.</p><p><b>Error detection</b> adds redundancy:</p><ul><li><b>Parity</b> adds one bit, so it detects all odd numbers of flipped bits but misses any even number.</li><li>The <b>Internet checksum</b> is a one’s-complement sum.</li><li>The <b>cyclic redundancy check</b> treats bits as polynomial coefficients over GF(2), where addition is XOR.</li></ul><p>To compute a CRC with a generator G of degree r:</p><ol><li>Append r zeros to the data M.</li><li>Divide by G with modulo-2 long division: XOR G under each leading 1.</li><li>The r-bit remainder R is the CRC.</li><li>Transmit M followed by R.</li></ol><p>The receiver divides the whole frame by G; a remainder of zero means no error was detected. For M = 110110010111 and G = 10011 (x⁴ + x + 1), the division takes six XOR steps and gives R = 0101, so the frame sent is 1101100101110101. If one bit flips in transit, the receiver’s remainder is non-zero, here 1001, and the frame is discarded (or a retransmission requested; see ARQ).</p><p>A degree-r CRC with a well-chosen G detects:</p><ul><li>all single-bit errors;</li><li>all double-bit errors (for suitable G);</li><li>all odd numbers of errors if (x + 1) divides G;</li><li>all burst errors of length ≤ r, and most longer bursts.</li></ul><p>Ethernet uses CRC-32.</p>',
      why: 'Without framing the receiver cannot find frame boundaries, and without error detection corrupted data is silently delivered; both are the data link layer’s core jobs.',
      problem: 'Recover frame boundaries from a raw bit stream and detect transmission errors cheaply.',
      where: 'Ethernet (CRC-32), HDLC/PPP (flags, stuffing), USB, storage, Wi-Fi, CAN bus.',
      happens: 'Data → stuff → add flags; compute CRC → append; receiver: find flags → unstuff → recompute CRC → accept or discard.',
      model: '<b>Cheque digits:</b> a bank account number includes a check digit computed from the others. A typo makes the check fail. A CRC is a much stronger check digit, computed by polynomial division instead of a simple sum.',
      outcomes: ['Explain character and bit stuffing.', 'Stuff and unstuff a bit string.', 'Explain why parity misses even errors.', 'Compute a CRC by modulo-2 division.', 'Check a received frame.', 'State which errors CRC detects.']
    },
    B: {
      title: 'The flipped bit',
      story: 'A team building a serial link between two boards first framed messages with a single “end” byte. Whenever a sensor reading happened to equal that byte, a frame broke in half. Byte stuffing with ESC fixed it. Later they moved to HDLC-style bit framing and checked by hand that 0111111111110 was sent as 011111011111010. Next came noise. Parity caught a single flipped bit, but two flips in a byte slipped through. They switched to CRC with generator 10011. For the test frame 110110010111 they computed the remainder 0101 by long division and sent 1101100101110101. They then flipped the second bit on purpose in the lab. The receiver’s division gave 1001 instead of 0000, and the frame was rejected and resent.',
      life: [['🧾', 'Cheque digit', 'Checksum idea.'], ['🚧', 'Fence posts', 'Frame flags.'], ['🔤', 'Escape character', 'Byte stuffing.'], ['➗', 'Long division', 'CRC.'], ['🎲', 'Two wrongs cancel', 'Parity blind spot.']],
      tech: [['Ethernet', 'CRC-32 FCS', ''], ['HDLC/PPP', 'Flags + stuffing', ''], ['USB', 'CRC-5/16', ''], ['ZIP/PNG', 'CRC-32', '']],
      map: [['Fence posts', 'Flags', ''], ['Escape mark', 'ESC byte', ''], ['Check digit', 'CRC', ''], ['Long division', 'Modulo-2 division', '']],
      reality: 'CRCs detect accidental errors only; they are not cryptographic, so security needs MACs or signatures on top.'
    },
    C: {
      intro: 'Modulo-2 division.',
      math: `<div class="formula">T(x) = M(x)·xʳ + R(x), R(x) = M(x)·xʳ mod G(x) · receiver: T(x) mod G(x) = 0 ⇔ no detected error</div>
        <div class="formula">M = 110110010111, G = 10011 (x⁴ + x + 1) → R = 0101 → T = 1101100101110101</div>
        <div class="formula">bit stuffing: after five 1s insert 0 · 0111111111110 → 011111<b>0</b>11111<b>0</b>10</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Sender and receiver', desc: 'Stuffing and CRC on both sides.',
        nodes: [['m', 10, 80, 160, 60, 'Data M', '', 'blue'], ['c', 210, 80, 180, 60, 'Append CRC R', 'M·xʳ mod G', 'purple'], ['s', 430, 80, 160, 60, 'Stuff + flags', '', 'green'], ['l', 630, 80, 140, 60, 'Link', 'noise', 'red'], ['u', 810, 80, 140, 60, 'Unstuff', '', 'green'], ['k', 970, 80, 120, 60, 'T mod G = 0?', '', 'amber']],
        edges: [['m', 'c', ''], ['c', 's', ''], ['s', 'l', ''], ['l', 'u', ''], ['u', 'k', '']]
      },
      legend: [['purple', 'CRC'], ['green', 'Framing'], ['amber', 'Check']]
    },
    D: {
      intro: 'Step through the CRC long division XOR by XOR, send the frame, flip a bit with the slider and watch the receiver’s remainder; then see bit stuffing insert zeros after runs of five 1s.',
      whatif: 'Flip two bits that are exactly the generator apart: does the CRC still notice?',
      reality: 'Hardware computes CRCs with a shift register and XOR taps, one bit per clock.'
    },
    E: [
      ['Framing', 'Flags mark boundaries.', 'Find frames.', 'FLAG … FLAG', 'Bit stream', 'Frames', 'Stuffing.'],
      ['Stuffing', 'Escape flag look-alikes.', 'Transparency.', '11111 → 111110', 'Data', 'Safe data', 'Errors.'],
      ['Parity', 'One bit.', 'Simplest check.', 'misses 2 flips', 'Bits', 'Odd/even', 'CRC.'],
      ['CRC division', 'XOR under leading 1s.', 'Strong check.', 'R = 0101', 'M, G', 'R', 'Send.'],
      ['Receiver check', 'Divide again.', 'Detect.', 'rem 0000 / ≠ 0', 'Frame', 'Accept/reject', 'Strength.'],
      ['Guarantees', 'Single, odd, bursts ≤ r.', 'Choose G.', 'CRC-32', 'G', 'Coverage', 'Done.']
    ],
    F: [
      { term: 'Framing', alias: ['framing', 'frame delimiter', 'flag'], def: 'Marking the start and end of frames in a bit stream.', purpose: 'Find boundaries.', how: 'Flags, length fields, or coding violations.', example: '01111110 flag.', related: 'Bit stuffing', deep: '<p>Ethernet uses a preamble and length/inter-frame gap.</p>' },
      { term: 'Byte stuffing', alias: ['byte stuffing', 'character stuffing', 'character-oriented', 'esc'], def: 'Inserting ESC before FLAG/ESC bytes in the data.', purpose: 'Transparency.', how: 'Receiver drops each ESC and keeps the next byte.', example: 'aFbEc → aEFbEEc.', related: 'Bit stuffing', deep: '<p>Worst case doubles the size.</p>' },
      { term: 'Bit stuffing', alias: ['bit stuffing', 'bit-oriented', 'hdlc'], def: 'Inserting a 0 after five consecutive 1s.', purpose: 'Keep the flag unique.', how: 'Receiver deletes a 0 after five 1s.', example: '0111111111110 → 011111011111010.', related: 'Framing', deep: '<p>Overhead at most 1 bit in 6.</p>' },
      { term: 'Parity', alias: ['parity', 'parity bit', 'even parity', 'odd parity'], def: 'One bit making the count of 1s even (or odd).', purpose: 'Cheap check.', how: 'XOR of all bits.', example: 'Misses two flips.', related: 'CRC', deep: '<p>2-D parity can correct one error.</p>' },
      { term: 'CRC', alias: ['crc', 'cyclic redundancy check', 'fcs', 'frame check sequence'], def: 'Remainder of modulo-2 division of the shifted data by a generator.', purpose: 'Strong error detection.', how: 'Append r zeros, divide, append remainder.', example: '0101 for 110110010111 / 10011.', related: 'Generator polynomial', deep: '<p>Linear: error E undetected iff G divides E.</p>' },
      { term: 'Generator polynomial', alias: ['generator', 'generator polynomial', 'divisor', 'crc-32'], def: 'The fixed divisor G(x) of degree r.', purpose: 'Determines detection power.', how: 'Chosen for desired error classes.', example: 'x⁴ + x + 1 = 10011.', related: 'CRC', deep: '<p>(x+1) factor ⇒ all odd errors.</p>' },
      { term: 'Burst error', alias: ['burst error', 'burst', 'error burst'], def: 'A run of corrupted bits from first to last error.', purpose: 'Realistic noise model.', how: 'Length from first to last flipped bit.', example: 'Detected if length ≤ r.', related: 'CRC', deep: '<p>Longer bursts slip by with probability ≈ 2⁻ʳ.</p>' }
    ],
    G: function () {
      const N = VCS.net, M = '110110010111', G = '10011', c = N.crc(M, G), bad = c.frame.slice(0, 1) + (c.frame[1] === '1' ? '0' : '1') + c.frame.slice(2), ck = N.crcCheck(c.frame, G), cb = N.crcCheck(bad, G);
      return {
        intro: 'Frame data M = 110110010111, generator G = 10011 (x⁴ + x + 1).',
        steps: [
          ['Shift', `<div class="calc">${M} + 0000 → ${M}0000</div>`],
          ['Divide', `<div class="calc">${c.steps.map(s => `at ${s.at}: ${s.before} ⊕ ${G} = ${s.after}`).join('<br>')}</div>`],
          ['Remainder', `<div class="calc">R = ${c.rem} → send ${c.frame}</div>`],
          ['Receiver (clean)', `<div class="calc">${c.frame} mod ${G} = ${ck.rem} → accept</div>`],
          ['Receiver (bit 2 flipped)', `<div class="calc">${bad} mod ${G} = ${cb.rem} → reject</div>`],
          ['Bit stuffing', `<div class="calc">0111111111110 → ${N.bitStuff('0111111111110')}</div>`]
        ],
        result: `<p>CRC = ${c.rem}; a single flipped bit gives remainder ${cb.rem}, so it is detected.</p>`,
        interpret: 'Any error pattern not divisible by G is caught; single-bit errors never are divisible.',
        tryit: ['Byte-stuff aFbEc (F = flag, E = escape)', `<div class="calc"><span class="hl">${N.byteStuff('aFbEc')}</span></div>`],
        verify: { rem: c.rem, frame: c.frame, xors: c.steps.length, clean: ck.ok, flipped: cb.ok, stuffed: N.bitStuff('0111111111110') }
      };
    },
    H: {
      tables: [
        { title: 'Framing methods', head: ['Method', 'Flag', 'Transparency'], rows: [['Character count', 'length field', 'fragile on errors'], ['Byte stuffing', 'FLAG byte', 'ESC before FLAG/ESC'], ['Bit stuffing', '01111110', '0 after five 1s'], ['Coding violation', 'invalid symbol', 'free']] },
        { title: 'Error detection', head: ['Scheme', 'Overhead', 'Detects'], rows: [['Parity', '1 bit', 'odd # errors'], ['Internet checksum', '16 bits', 'most, weak on reorders'], ['CRC-r', 'r bits', 'single, double, odd, bursts ≤ r']] },
        { title: 'Worked division summary', head: ['Item', 'Value'], rows: [['M', '110110010111'], ['G', '10011'], ['R', '0101'], ['Sent', '1101100101110101'], ['Flip bit 2', 'remainder 1001 → reject']] }
      ],
      choose: { options: ['Parity', 'CRC', 'Checksum'], questions: [['Ethernet frames on noisy copper', [0, 3, 1], [0, 1, 0], 'CRC-32.'], ['One bit per byte on a slow serial link', [3, 1, 1], [1, 0, 0], 'Parity.'], ['Software check in an IP header', [0, 1, 3], [0, 0, 1], 'Checksum.']] }
    },
    I: {
      adv: [['Strong detection', 'Bursts ≤ r.'], ['Cheap hardware', 'Shift register.'], ['Stuffing is transparent', 'Any data.'], ['Bit stuffing low overhead', '≤ 1/6.']],
      dis: [['Detection only', 'Needs ARQ.'], ['Stuffing variable length', 'Timing jitter.'], ['Not secure', 'Forgeable.']],
      lim: [['Undetected if G | E', 'Rare.'], ['Byte stuffing doubles worst case', ''], ['Parity misses even errors', '']],
      apps: [['Ethernet', ''], ['HDLC/PPP', ''], ['Storage', ''], ['USB/CAN', '']]
    },
    J: {
      defs: [['Bit stuffing', `Insert ${kw('0 after five 1s')}.`], ['CRC', `${kw('Remainder')} of modulo-2 division by G.`], ['Parity', `One bit; misses ${kw('even')} numbers of errors.`]],
      two: [['Why does bit stuffing work?', '<p>Data can never contain six 1s in a row.</p>'], ['Why does parity fail on two errors?', '<p>Two flips keep the parity.</p>'], ['How does the receiver check a CRC?', '<p>Divide the whole frame; remainder 0.</p>']],
      five: [['Compute the CRC for 110110010111 with 10011.', '<p>R = 0101.</p>'], ['Compare bit- and character-oriented framing.', '<p>Flags, stuffing, overhead.</p>']],
      ten: [['Explain framing and CRC error detection with a worked example and its detection guarantees.', '<p>Full answer.</p>']],
      numerical: [['CRC bits for G = 10011?', '<div class="calc"><span class="hl">4</span></div>'], ['Transmitted frame?', '<div class="calc"><span class="hl">1101100101110101</span></div>'], ['Stuffed 0111111111110?', '<div class="calc"><span class="hl">011111011111010</span></div>']],
      marks: '<ul class="mb-0"><li>Framing: 3.</li><li>Division: 5.</li><li>Check: 2.</li></ul>',
      keywords: ['framing', 'flag', 'byte stuffing', 'bit stuffing', 'parity', 'CRC', 'generator polynomial', 'modulo-2', 'remainder', 'FCS', 'burst error', 'HDLC']
    },
    K: [
      { t: 'num', q: 'How many CRC bits does generator 10011 produce?', a: 4, tol: 0, why: 'Degree 4.' },
      { t: 'num', q: 'How many 0s are stuffed into 0111111111110 (eleven 1s)?', a: 2, tol: 0, why: 'After each run of five.' },
      { t: 'mcq', q: 'The CRC remainder for M = 110110010111, G = 10011 is…', o: ['0101', '1001', '0000', '1100'], a: 0, why: 'Long division.', no: [null, 'Flipped-bit check.', 'Clean receiver.', 'No.'] },
      { t: 'tf', q: 'True or false: parity detects every two-bit error.', a: false, why: 'Even errors cancel.' },
      { t: 'tf', q: 'True or false: a CRC detects every single-bit error.', a: true, why: 'G has more than one term.' },
      { t: 'fill', q: 'In modulo-2 arithmetic, addition and subtraction are both ____.', a: ['xor', 'exclusive or', 'exclusive-or'], why: 'XOR.' },
      { t: 'match', q: 'Match the scheme to its idea.', o: [['Bit stuffing', '0 after five 1s'], ['Byte stuffing', 'ESC before FLAG'], ['Parity', 'Even count of 1s'], ['CRC', 'Polynomial remainder']], why: 'Schemes.' },
      { t: 'scn', q: 'Sensor readings sometimes equal the end-of-frame byte and frames break. Fix?', o: ['Byte stuffing with an escape', 'Add parity', 'Use CRC', 'Lower the baud rate'], a: 0, why: 'Transparency.', no: [null, 'Detection only.', 'Detection only.', 'Irrelevant.'] },
      { t: 'mcq', q: 'A received frame’s remainder is non-zero. The receiver…', o: ['Discards it / requests resend', 'Corrects it', 'Accepts it', 'Inverts it'], a: 0, why: 'Detection only.', no: [null, 'CRC can’t locate.', 'No.', 'No.'] },
      { t: 'order', q: 'Order the sender’s CRC steps.', o: ['Append r zeros', 'Divide by G (XOR)', 'Take the remainder', 'Append it to the data'], why: 'Procedure.' }
    ],
    L: { scenario: 'Compute a CRC and explain framing.', model: '<p>“<b>Framing</b> uses flags. Byte-oriented links insert ESC before FLAG/ESC; bit-oriented links insert a 0 after five 1s. For the <b>CRC</b>, append 4 zeros to 110110010111 and divide modulo-2 by 10011: six XOR steps leave <b>R = 0101</b>, so the frame sent is 1101100101110101. The receiver divides again; a remainder of 0000 means accept. Flipping one bit gives 1001, so the frame is rejected. A CRC of degree r detects all single-bit errors, all odd-weight errors if (x+1) divides G, and all bursts of length ≤ r.”</p>', checklist: ['Flags', 'Stuffing', 'Append zeros', 'XOR steps', 'Remainder', 'Frame', 'Receiver check', 'Guarantees'] },
    M: {
      myths: [['CRC corrects errors.', 'Detects only.', ''], ['Parity is enough.', 'Misses even.', ''], ['Stuffing is encryption.', 'Transparency.', ''], ['CRC is secure.', 'Not cryptographic.', ''], ['Division is base-10.', 'Modulo-2 XOR.', '']],
      sheet: { def: 'Flags + stuffing frame data; CRC detects errors.', flow: 'M·xʳ mod G → R → send M‖R → receiver mod G', points: ['0 after five 1s.', 'ESC before FLAG.', 'Parity: odd only.', 'R = 0101 example.', 'Zero remainder = OK.', 'Bursts ≤ r caught.'], keywords: ['stuffing', 'CRC', 'XOR', 'generator'], formula: 'R = M·xʳ mod G' }
    }
  });
})();
