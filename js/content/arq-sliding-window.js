/* VisualCS content — automatic repeat request: stop-and-wait, Go-Back-N and selective repeat simulated with a lost frame, sliding windows and sequence-number limits (W ≤ 2^k − 1 for GBN, W ≤ 2^(k−1) for SR), link utilisation W/(1 + 2a), and the improvements TCP adds to generic ARQ: cumulative ACKs, adaptive timeouts, fast retransmit and a receiver-advertised window (sections A–M). Simulation: js/viz/arq-sliding-window.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('arq-sliding-window', {
    tagline: '<b>ARQ</b> turns an unreliable link into a reliable one with <b>ACKs</b>, <b>timeouts</b> and <b>retransmission</b>. <b>Stop-and-wait</b> sends one frame per round trip. <b>Go-Back-N</b> keeps a window in flight and resends everything after a loss. <b>Selective repeat</b> resends only the lost frame. A window W gives utilisation <b>W / (1 + 2a)</b>.',
    A: {
      what: '<p><b>Automatic Repeat reQuest</b> detects loss or corruption (via CRC) and resends. There are three schemes:</p><ul><li><b>Stop-and-wait</b>: send a frame, wait for its ACK, resend on timeout. One bit of sequence number (0/1) is enough to spot duplicates. It is simple but wastes the link when the propagation delay is long: utilisation U = 1/(1 + 2a), where a = propagation time / frame transmission time.</li><li><b>Go-Back-N (GBN)</b>: the sender may have up to W unacknowledged frames, a <b>sliding window</b> over sequence numbers kept modulo 2ᵏ, drawn as a circular buffer. The receiver accepts only in-order frames and sends <b>cumulative ACKs</b>. On a timeout or NAK the sender goes back and resends the lost frame <i>and every frame after it</i>. The receiver keeps no buffer, but bandwidth is wasted on high-error links. With k-bit sequence numbers, W ≤ 2ᵏ − 1.</li><li><b>Selective repeat (SR)</b>: the receiver buffers out-of-order frames and ACKs each one individually; the sender resends only the frame that timed out. It uses less bandwidth but needs receiver buffering and per-frame timers, and W ≤ 2ᵏ⁻¹ so that old and new frames cannot be confused.</li></ul><p>With six frames, W = 4 and the third transmission lost: stop-and-wait sends 7 frames, GBN sends 8 (2, 3 resent), and SR sends 7 (only 2 resent).</p><p>A sliding window raises utilisation to U = min(1, W/(1 + 2a)). With a = 3, a window of 7 keeps the pipe full.</p><p><b>TCP improves on generic ARQ</b> in four ways:</p><ul><li><b>Byte-based sequence numbers</b> with cumulative ACKs.</li><li>An <b>adaptive retransmission timeout</b> computed from smoothed RTT and its variance (Jacobson/Karn).</li><li><b>Fast retransmit</b> after three duplicate ACKs, without waiting for the timer.</li><li>A <b>receiver-advertised window</b> (flow control) combined with a congestion window.</li></ul><p>The SACK option adds selective-repeat behaviour. At the data link, ARQ is used on noisy links such as Wi-Fi (802.11 ACKs every frame). On reliable wired links it is left to TCP end to end.</p>',
      why: 'Every reliable protocol is built from these mechanisms; choosing GBN vs SR and the window size decides throughput on long or lossy links.',
      problem: 'Deliver every frame exactly once, in order, over a link that loses and corrupts frames, without wasting capacity.',
      where: 'TCP, Wi-Fi MAC, HDLC, satellite links, Bluetooth, QUIC.',
      happens: 'Send within window → receiver ACKs → slide window; on timeout/NAK resend (all after the loss in GBN, only the loss in SR).',
      model: '<b>Dictating a phone number:</b> stop-and-wait says one digit and waits for “got it”. Go-Back-N reads four digits; if the listener missed the third, you repeat from the third on. Selective repeat asks the listener to note which one they missed and repeats only that digit.',
      outcomes: ['Trace stop-and-wait, GBN and SR with a loss.', 'Explain sliding windows and modulo sequence numbers.', 'Bound the window by sequence bits.', 'Compute utilisation.', 'Compare GBN and SR.', 'List TCP’s improvements to ARQ.']
    },
    B: {
      title: 'The satellite link',
      story: 'A field station sent sensor frames over a satellite link where a = 3: propagation took three times as long as sending a frame. Stop-and-wait gave only 1/7 utilisation. Moving to a sliding window of 7 kept the link full. On a stormy day, one frame in a burst of six was lost. Go-Back-N resent the lost frame and the two after it, while selective repeat resent only the lost one. SR saved bandwidth but needed buffer space and a timer per frame on the small receiver. They kept GBN with 3-bit sequence numbers, so W ≤ 7. A colleague who tried W = 8 got duplicates accepted as new frames, because after wrap-around frame 0 of the new window looked identical to frame 0 of the old one.',
      life: [['☎️', 'Dictating digits', 'ARQ.'], ['🔁', 'Repeat from the miss', 'GBN.'], ['🎯', 'Repeat only the miss', 'SR.'], ['🪟', 'Several in flight', 'Window.'], ['⏰', 'No answer → repeat', 'Timeout.']],
      tech: [['TCP', 'Cumulative ACK + SACK', ''], ['802.11', 'Stop-and-wait per frame', ''], ['HDLC', 'GBN or SR', ''], ['QUIC', 'SR-like with packet numbers', '']],
      map: [['Digit', 'Frame', ''], ['Got it', 'ACK', ''], ['Repeat from', 'Go-Back-N', ''], ['Repeat that one', 'Selective repeat', '']],
      reality: 'Modern TCP with SACK behaves much like selective repeat, while its congestion control still reacts as if loss signalled congestion.'
    },
    C: {
      intro: 'Windows, limits and utilisation.',
      math: `<div class="formula">U = min(1, W / (1 + 2a)), a = t_prop / t_frame · stop-and-wait: W = 1</div>
        <div class="formula">k-bit sequence numbers: GBN W ≤ 2ᵏ − 1 · SR W ≤ 2ᵏ⁻¹</div>
        <div class="formula">6 frames, W = 4, transmission 3 lost → sends: SW 7 · GBN 8 · SR 7</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Go-Back-N after a loss', desc: 'Frames after the loss are resent too.',
        nodes: [['f0', 20, 80, 110, 60, '0 ✓', '', 'green'], ['f1', 150, 80, 110, 60, '1 ✓', '', 'green'], ['f2', 280, 80, 110, 60, '2 ✗', 'lost', 'red'], ['f3', 410, 80, 110, 60, '3 dropped', 'out of order', 'amber'], ['r2', 580, 80, 110, 60, '2 again', '', 'blue'], ['r3', 710, 80, 110, 60, '3 again', '', 'blue'], ['f4', 840, 80, 110, 60, '4, 5', '', 'green']],
        edges: [['f0', 'f1', ''], ['f1', 'f2', ''], ['f2', 'f3', ''], ['f3', 'r2', 'timeout'], ['r2', 'r3', ''], ['r3', 'f4', '']]
      },
      legend: [['red', 'Lost'], ['amber', 'Discarded'], ['blue', 'Resent']]
    },
    D: {
      intro: 'Pick the protocol and which transmission is lost, then watch frames and ACKs cross the link; the counters compare total sends. A second view plots utilisation against window size for a chosen a.',
      whatif: 'With 3-bit sequence numbers, why must the SR window be at most 4?',
      reality: 'Large bandwidth-delay products (long fat networks) need TCP window scaling beyond 64 KB.'
    },
    E: [
      ['Stop-and-wait', 'One frame per RTT.', 'Baseline.', 'U = 1/(1+2a)', 'Frames', 'ACK each', 'Window.'],
      ['Sliding window', 'W frames in flight.', 'Fill the pipe.', 'mod 2ᵏ circle', 'Window', 'Throughput', 'Loss.'],
      ['Go-Back-N', 'Resend from the loss.', 'Simple receiver.', '8 sends', 'Loss', 'Repeats', 'SR.'],
      ['Selective repeat', 'Resend only the loss.', 'Save bandwidth.', '7 sends', 'Loss', 'One repeat', 'Limits.'],
      ['Window limits', 'Sequence bits bound W.', 'Avoid ambiguity.', 'W ≤ 2ᵏ⁻¹', 'k', 'W', 'TCP.'],
      ['TCP improvements', 'Adaptive RTO, fast retransmit.', 'Real protocol.', '3 dup ACKs', 'ARQ', 'TCP', 'Done.']
    ],
    F: [
      { term: 'ARQ', alias: ['arq', 'automatic repeat request', 'retransmission'], def: 'Reliability by acknowledgements, timeouts and retransmission.', purpose: 'Recover lost/corrupt frames.', how: 'ACK, timer, resend.', example: 'Stop-and-wait.', related: 'Sliding window', deep: '<p>Needs error detection underneath (CRC).</p>' },
      { term: 'Stop-and-wait', alias: ['stop-and-wait', 'stop and wait', 'alternating bit'], def: 'Send one frame and wait for its ACK.', purpose: 'Simplest ARQ.', how: '1-bit sequence numbers.', example: 'U = 1/(1+2a).', related: 'Sliding window', deep: '<p>Good only when a is small.</p>' },
      { term: 'Sliding window', alias: ['sliding window', 'window', 'pipelining', 'circular buffer'], def: 'Up to W unacknowledged frames in flight; the window slides on ACKs.', purpose: 'Use the link fully.', how: 'Sequence numbers mod 2ᵏ.', example: 'W = 7 with a = 3.', related: 'Go-Back-N', deep: '<p>Drawn as a circle of sequence numbers.</p>' },
      { term: 'Go-Back-N', alias: ['go-back-n', 'gbn', 'go back n'], def: 'Receiver accepts only in-order frames; sender resends from the lost one.', purpose: 'Simple receiver.', how: 'Cumulative ACK; one timer.', example: 'Resend 2, 3.', related: 'Selective repeat', deep: '<p>W ≤ 2ᵏ − 1.</p>' },
      { term: 'Selective repeat', alias: ['selective repeat', 'selective retransmission', 'sr', 'selective reject'], def: 'Receiver buffers out-of-order frames; sender resends only lost ones.', purpose: 'Save bandwidth.', how: 'Per-frame ACK and timer.', example: 'Resend 2 only.', related: 'Go-Back-N', deep: '<p>W ≤ 2ᵏ⁻¹.</p>' },
      { term: 'Link utilisation', alias: ['utilisation', 'utilization', 'efficiency', 'bandwidth-delay'], def: 'Fraction of time the sender is transmitting useful frames.', purpose: 'Size the window.', how: 'U = W/(1+2a).', example: 'a = 3, W = 7 → 1.', related: 'Sliding window', deep: '<p>W = bandwidth × RTT / frame size fills the pipe.</p>' },
      { term: 'Fast retransmit', alias: ['fast retransmit', 'duplicate ack', 'dupack', 'sack'], def: 'TCP resends after three duplicate ACKs without waiting for the timeout.', purpose: 'Faster recovery.', how: 'Count duplicate ACKs.', example: '3 dupACKs → resend.', related: 'ARQ', deep: '<p>SACK tells exactly which blocks arrived.</p>' }
    ],
    G: function () {
      const N = VCS.net, L = new Set([3]), R = ['sw', 'gbn', 'sr'].map(p => [p, N.arq(p, 6, 4, L)]);
      const show = r => r.sends.map(s => s.f + (s.ok ? '' : '✗')).join(' ');
      return {
        intro: 'Send frames 0–5 with window 4; the third transmission (frame 2) is lost.',
        steps: [
          ['Stop-and-wait', `<div class="calc">${show(R[0][1])} → ${R[0][1].total} sends</div>`],
          ['Go-Back-N', `<div class="calc">${show(R[1][1])} → ${R[1][1].total} sends (3 is discarded by the receiver, so resent)</div>`],
          ['Selective repeat', `<div class="calc">${show(R[2][1])} → ${R[2][1].total} sends (3 buffered)</div>`],
          ['Utilisation', `<div class="calc">a = 3: W = 1 → ${N.utilisation(1, 3).toFixed(3)} · W = 4 → ${N.utilisation(4, 3).toFixed(3)} · W = 7 → ${N.utilisation(7, 3)}</div>`],
          ['Window limits', '<div class="calc">k = 3 bits: GBN W ≤ 7 · SR W ≤ 4</div>']
        ],
        result: '<p>GBN pays one extra send for the frame after the loss; SR resends only the lost frame.</p>',
        interpret: 'The cost of GBN grows with the window size and the error rate.',
        tryit: ['Smallest W for full utilisation with a = 3?', '<div class="calc">1 + 2a = <span class="hl">7</span></div>'],
        verify: { sends: R.map(r => r[1].total), u1: +N.utilisation(1, 3).toFixed(4), u7: N.utilisation(7, 3) }
      };
    },
    H: {
      tables: [
        { title: 'Comparison', head: ['Aspect', 'Stop-and-wait', 'Go-Back-N', 'Selective repeat'], rows: [['In flight', '1', 'W', 'W'], ['Receiver buffer', 'none', 'none', 'W frames'], ['On loss resend', 'that frame', 'that + all after', 'that frame'], ['ACKs', 'each', 'cumulative', 'individual'], ['Max W (k bits)', '1', '2ᵏ − 1', '2ᵏ⁻¹']] },
        { title: 'TCP vs generic ARQ', head: ['Improvement', 'Effect'], rows: [['Byte sequence numbers', 'Segments can be re-packed'], ['Adaptive RTO', 'Timer tracks RTT'], ['Fast retransmit', 'Recover before timeout'], ['Advertised window', 'Flow control'], ['SACK', 'Selective-repeat behaviour']] },
        { title: 'Utilisation (a = 3)', head: ['W', 'U'], rows: [['1', '0.143'], ['2', '0.286'], ['4', '0.571'], ['7', '1.000']] }
      ],
      choose: { options: ['Go-Back-N', 'Selective repeat', 'Stop-and-wait'], questions: [['Tiny receiver with almost no memory, low error rate', [3, 0, 1], [1, 0, 0], 'No buffer.'], ['High error rate on a long satellite link', [0, 3, 0], [0, 1, 0], 'Avoid resending good frames.'], ['Short cable, a ≪ 1', [1, 1, 3], [0, 0, 1], 'Already efficient.']] }
    },
    I: {
      adv: [['Reliability', 'Over lossy links.'], ['Pipelining', 'High utilisation.'], ['GBN simplicity', 'One timer.'], ['SR efficiency', 'Minimal resends.']],
      dis: [['GBN waste', 'Resends good frames.'], ['SR complexity', 'Buffers, timers.'], ['Latency on loss', 'Waits for timeout.']],
      lim: [['Sequence space', 'Bounds W.'], ['Timeout tuning', 'Too short → duplicates.'], ['Reordering looks like loss', '']],
      apps: [['TCP', ''], ['Wi-Fi', ''], ['Satellite', ''], ['HDLC', '']]
    },
    J: {
      defs: [['Go-Back-N', `Resend the lost frame ${kw('and all after it')}.`], ['Selective repeat', `Resend ${kw('only the lost frame')}.`], ['Utilisation', `${kw('U = W/(1+2a)')}.`]],
      two: [['Advantage of GBN over SR?', '<p>No receiver buffer, simpler.</p>'], ['Advantage of SR over GBN?', '<p>Less retransmission.</p>'], ['Why must SR have W ≤ 2ᵏ⁻¹?', '<p>Old/new frames would share numbers.</p>']],
      five: [['Illustrate a sliding window with a circular buffer.', '<p>Sequence circle with send/ack pointers.</p>'], ['Describe three TCP improvements over generic ARQ.', '<p>Adaptive RTO, fast retransmit, advertised window.</p>']],
      ten: [['Compare stop-and-wait, GBN and SR with a loss scenario and discuss their suitability for data link and transport layers.', '<p>Full answer.</p>']],
      numerical: [['Sends for GBN in the example?', '<div class="calc"><span class="hl">8</span></div>'], ['Stop-and-wait U for a = 3?', '<div class="calc"><span class="hl">1/7 ≈ 0.143</span></div>'], ['GBN max W with 3 bits?', '<div class="calc"><span class="hl">7</span></div>']],
      marks: '<ul class="mb-0"><li>Schemes: 4.</li><li>Trace: 3.</li><li>TCP: 3.</li></ul>',
      keywords: ['ARQ', 'stop-and-wait', 'sliding window', 'Go-Back-N', 'selective repeat', 'cumulative ACK', 'timeout', 'sequence number', 'utilisation', 'fast retransmit', 'SACK', 'flow control']
    },
    K: [
      { t: 'num', q: 'With 6 frames, W = 4 and the 3rd transmission lost, how many sends does Go-Back-N need?', a: 8, tol: 0, why: '2 and 3 resent.' },
      { t: 'num', q: 'Maximum Go-Back-N window with 3-bit sequence numbers?', a: 7, tol: 0, why: '2³ − 1.' },
      { t: 'mcq', q: 'Stop-and-wait utilisation with a = 3 is…', o: ['1/7', '1/3', '3/7', '1'], a: 0, why: '1/(1+6).', no: [null, 'No.', 'No.', 'Needs W = 7.'] },
      { t: 'tf', q: 'True or false: a Go-Back-N receiver buffers out-of-order frames.', a: false, why: 'Discards them.' },
      { t: 'tf', q: 'True or false: TCP can retransmit before its timer expires.', a: true, why: 'Fast retransmit.' },
      { t: 'fill', q: 'TCP’s ACKs acknowledge everything up to a byte; they are ____ ACKs.', a: ['cumulative'], why: 'Cumulative.' },
      { t: 'match', q: 'Match the scheme to its loss behaviour.', o: [['Stop-and-wait', 'Resend the one frame'], ['Go-Back-N', 'Resend from the loss on'], ['Selective repeat', 'Resend only the lost frame'], ['TCP fast retransmit', 'Resend after 3 dup ACKs']], why: 'Behaviour.' },
      { t: 'scn', q: 'A noisy long-delay link wastes capacity resending good frames. Change?', o: ['Switch GBN to selective repeat', 'Use stop-and-wait', 'Shrink the window to 1', 'Remove the CRC'], a: 0, why: 'Only resend losses.', no: [null, 'Worse utilisation.', 'Worse.', 'Undetected errors.'] },
      { t: 'mcq', q: 'Selective repeat’s window with 3-bit sequence numbers is at most…', o: ['4', '7', '8', '3'], a: 0, why: '2ᵏ⁻¹.', no: [null, 'GBN.', 'Ambiguous.', 'Too small.'] },
      { t: 'order', q: 'Order Go-Back-N recovery.', o: ['Frame lost', 'Receiver discards later frames', 'Sender times out', 'Sender resends from the lost frame'], why: 'GBN.' }
    ],
    L: { scenario: 'Compare GBN and SR and describe TCP’s ARQ improvements.', model: '<p>“<b>ARQ</b> uses ACKs, timers and retransmission. A <b>sliding window</b> of W frames with sequence numbers mod 2ᵏ raises utilisation to W/(1 + 2a). In <b>Go-Back-N</b>, the receiver keeps only in-order frames with cumulative ACKs, and the sender resends the lost frame and all after it: in the example 8 sends, W ≤ 2ᵏ − 1. In <b>selective repeat</b>, the receiver buffers and ACKs individually, and only the lost frame is resent: 7 sends, W ≤ 2ᵏ⁻¹. TCP adds an adaptive RTO, fast retransmit on three duplicate ACKs, a receiver-advertised window and SACK.”</p>', checklist: ['ACK/timeout', 'Window', 'Utilisation', 'GBN', 'SR', 'Limits', 'TCP improvements', 'Diagram'] },
    M: {
      myths: [['Bigger windows always help.', 'Bounded by sequence space and buffers.', ''], ['GBN resends only the lost frame.', 'All after it.', ''], ['TCP waits for every timeout.', 'Fast retransmit.', ''], ['ARQ corrects bits.', 'It resends.', ''], ['Stop-and-wait is fine on satellites.', 'U tiny.', '']],
      sheet: { def: 'ACK, timeout, resend; windows pipeline frames.', flow: 'send W → ACK → slide; loss → resend', points: ['U = W/(1+2a).', 'GBN: resend from loss.', 'SR: resend loss only.', 'GBN W ≤ 2ᵏ−1.', 'SR W ≤ 2ᵏ⁻¹.', 'TCP: RTO, fast retx.'], keywords: ['GBN', 'SR', 'window', 'ACK'], formula: 'U = W/(1+2a)' }
    }
  });
})();
