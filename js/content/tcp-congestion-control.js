/* VisualCS content — TCP congestion and flow control: the receiver window and the sender's congestion window, slow start up to ssthresh then linear congestion avoidance, Reno's reaction to three duplicate ACKs (fast retransmit, ssthresh = cwnd/2, cwnd = ssthresh + 3) and to a timeout (cwnd = 1), smoothed RTT and the retransmission timeout, Karn's rule, Nagle's algorithm for the small-packet problem, and Clark's fix for silly window syndrome (sections A–M). Simulation: js/viz/tcp-congestion-control.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('tcp-congestion-control', {
    tagline: 'TCP sends at most min(<b>rwnd</b>, <b>cwnd</b>). The congestion window grows exponentially in <b>slow start</b> up to <b>ssthresh</b>, then by one MSS per RTT. After <b>three duplicate ACKs</b>, Reno halves ssthresh and resumes from ssthresh + 3; after a <b>timeout</b> it drops to 1. Timers come from a <b>smoothed RTT</b>, Nagle stops tiny packets, and Clark stops silly windows.',
    A: {
      what: '<p><b>Flow control</b> protects the receiver: it advertises a receive window <b>rwnd</b> of free buffer space. <b>Congestion control</b> protects the network: the sender keeps a <b>congestion window cwnd</b> and sends at most min(rwnd, cwnd) unacknowledged bytes.</p><p><b>TCP Reno</b> (cwnd in MSS per RTT) has three regimes:</p><ul><li><b>Slow start:</b> cwnd starts at 1 and doubles each RTT (+1 per ACK) until it reaches <b>ssthresh</b>, the “linear threshold”.</li><li><b>Congestion avoidance:</b> above ssthresh, cwnd grows by 1 MSS per RTT (additive increase).</li><li><b>Loss signals:</b> a <b>timeout</b> means severe congestion, so ssthresh = cwnd/2 and cwnd = 1, back to slow start. <b>Three duplicate ACKs</b> mean one segment was lost but later ones arrived, so Reno does <b>fast retransmit</b> of the missing segment and <b>fast recovery</b>: ssthresh = cwnd/2, cwnd = ssthresh + 3 (the three segments known to have left), continuing linearly. The original Tahoe went back to 1 in both cases.</li></ul><p>With ssthresh 8, a 3-dupACK in round 9 and a timeout in round 13, cwnd runs 1, 2, 4, 8, 9, …, 13, then 9, 10, 11, 12, then 1, 2, 4. This is the <b>AIMD sawtooth</b>.</p><p><b>RTT estimation</b> (Jacobson/Karels) updates on each sample R:</p><ul><li>SRTT = (1 − α)SRTT + αR</li><li>RTTVAR = (1 − β)RTTVAR + β|SRTT − R|</li><li>RTO = SRTT + 4·RTTVAR, with α = 1/8 and β = 1/4.</li></ul><p>For samples 100, 120, 80 and 200 ms the RTO goes 300 → 272.5 → 249.7 → 325.0 ms, tracking variation. <b>Karn’s rule:</b> ignore RTT samples from retransmitted segments, since it is unclear which copy was ACKed, and double the RTO on each timeout (exponential back-off).</p><p><b>Small-packet problem</b> (tinygrams): an interactive user typing one byte at a time would send 41-byte packets for 1 byte of data. <b>Nagle’s algorithm</b> sends a small segment only when no data is unacknowledged; otherwise it buffers until the ACK arrives. Ten keystrokes 10 ms apart over a 30 ms RTT go out in 4 segments instead of 10.</p><p><b>Silly window syndrome:</b> a slow receiving application frees a few bytes at a time and advertises tiny windows, so the sender sends tiny segments. Two fixes:</p><ul><li><b>Clark’s solution</b> at the receiver: advertise zero until the free space is at least min(MSS, buffer/2).</li><li>The sender waits to fill a segment, which is Nagle again.</li></ul><p>Example: a server application reading 4 KB blocks from a TCP buffer should not reopen the window by tiny amounts.</p>',
      why: 'Congestion control keeps the Internet from collapsing, and the same mechanisms decide every download’s speed; exam answers ask for the sawtooth graph and the three classic fixes.',
      problem: 'Send as fast as the path allows without overwhelming the receiver or the network, and recover quickly from loss.',
      where: 'Every TCP connection: web, file transfer, streaming over TCP; newer variants (CUBIC, BBR) build on these ideas.',
      happens: 'Slow start → ssthresh → linear growth → loss (3 dup ACK: halve, fast recovery; timeout: back to 1) → repeat; RTO from SRTT/RTTVAR.',
      model: '<b>Merging into motorway traffic:</b> start slowly and speed up quickly while the road is clear (slow start), then ease up gently (congestion avoidance). A small brake-light flicker (duplicate ACKs) means slow to half speed; a full stop (timeout) means start again from walking pace.',
      outcomes: ['Distinguish flow and congestion control.', 'Trace cwnd through slow start and avoidance.', 'Apply Reno’s 3-dup-ACK and timeout rules.', 'Compute SRTT, RTTVAR and RTO.', 'Explain Nagle and Karn.', 'Explain silly window syndrome and Clark’s fix.']
    },
    B: {
      title: 'The sawtooth',
      story: 'An engineer plotted cwnd for a file transfer, with ssthresh starting at 8 segments. It went 1, 2, 4, 8, a quick exponential climb, then crept up linearly through 9, 10, 11, 12 and 13. Three duplicate ACKs arrived at 13. Reno retransmitted the missing segment at once, set ssthresh to 6 and cwnd to 9, and kept climbing linearly. Later a real timeout hit at cwnd 12. ssthresh became 6, cwnd fell to 1, and slow start began again. Meanwhile an SSH session on the same host felt laggy. Each keystroke had been a separate 41-byte packet until Nagle was confirmed on, which cut 10 keystroke packets to 4. A log server with a slow reader was advertising 100-byte windows. Clark’s rule made it wait until 2 KB was free, and the tiny segments vanished.',
      life: [['🚗', 'Merging traffic', 'cwnd.'], ['🚦', 'Brake flicker', '3 dup ACKs.'], ['🛑', 'Full stop', 'Timeout.'], ['🚌', 'Wait for a fuller bus', 'Nagle.'], ['🪣', 'Don’t announce one cup free', 'Clark.']],
      tech: [['Reno/NewReno', 'Classic AIMD', ''], ['CUBIC', 'Linux default', ''], ['BBR', 'Model-based', ''], ['TCP_NODELAY', 'Disables Nagle', '']],
      map: [['Speeding up', 'Slow start', ''], ['Cruising', 'Congestion avoidance', ''], ['Brake flicker', 'Fast recovery', ''], ['Stop', 'Timeout → 1', '']],
      reality: 'Linux uses CUBIC by default and many large services use BBR, but both keep slow start, fast retransmit and RTO estimation.'
    },
    C: {
      intro: 'Reno and RTO.',
      math: `<div class="formula">send ≤ min(rwnd, cwnd) · slow start: cwnd ×2 per RTT (cwnd &lt; ssthresh) · avoidance: +1 per RTT</div>
        <div class="formula">3 dup ACKs: ssthresh = cwnd/2, cwnd = ssthresh + 3 · timeout: ssthresh = cwnd/2, cwnd = 1</div>
        <div class="formula">SRTT ← ⅞SRTT + ⅛R · RTTVAR ← ¾RTTVAR + ¼|SRTT − R| · RTO = SRTT + 4·RTTVAR</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Reno state machine', desc: 'Three states and two loss signals.',
        nodes: [['ss', 20, 80, 220, 60, 'Slow start', 'cwnd ×2 / RTT', 'blue'], ['ca', 320, 80, 260, 60, 'Congestion avoidance', 'cwnd +1 / RTT', 'green'], ['fr', 660, 20, 240, 60, 'Fast recovery', 'ssthresh = cwnd/2, cwnd = ss+3', 'amber'], ['to', 660, 150, 240, 60, 'Timeout', 'ssthresh = cwnd/2, cwnd = 1', 'red']],
        edges: [['ss', 'ca', 'cwnd ≥ ssthresh'], ['ca', 'fr', '3 dup ACK'], ['fr', 'ca', 'new ACK'], ['ca', 'to', 'timer'], ['to', 'ss', '']]
      },
      legend: [['blue', 'Exponential'], ['green', 'Linear'], ['red', 'Severe loss']]
    },
    D: {
      intro: 'Plot cwnd round by round with sliders for the initial ssthresh and the rounds where a triple duplicate ACK and a timeout occur; then watch SRTT, RTTVAR and RTO track RTT samples, Nagle batch keystrokes, and Clark hold back a tiny window.',
      whatif: 'Move the triple duplicate ACK earlier, before cwnd reaches ssthresh: what does the graph do?',
      reality: 'ECN lets routers mark packets instead of dropping them, signalling congestion without loss.'
    },
    E: [
      ['Two windows', 'rwnd and cwnd.', 'Receiver vs network.', 'min(rwnd, cwnd)', 'Sender', 'Rate', 'Grow.'],
      ['Slow start & threshold', 'Exponential then linear.', 'Probe capacity.', '1 2 4 8 9 …', 'cwnd', 'Growth', 'Loss.'],
      ['Fast retransmit/recovery', '3 dup ACKs.', 'Mild loss.', 'cwnd = ss + 3', 'Dup ACKs', 'Halve', 'Timeout.'],
      ['Timeout', 'Back to 1.', 'Severe loss.', 'cwnd = 1', 'Timer', 'Restart', 'RTT.'],
      ['RTT estimation', 'SRTT, RTTVAR, RTO, Karn.', 'Good timers.', 'RTO 325 ms', 'Samples', 'RTO', 'Small packets.'],
      ['Nagle & silly window', 'Batch and wait.', 'Efficiency.', '10 → 4 segments', 'Tiny data', 'Full segments', 'Done.']
    ],
    F: [
      { term: 'Congestion window', alias: ['congestion window', 'cwnd', 'aimd'], def: 'Sender-side limit on unacknowledged data reflecting network capacity.', purpose: 'Avoid congestion.', how: 'Grow on ACKs, cut on loss.', example: 'Sawtooth.', related: 'Slow start', deep: '<p>Additive increase, multiplicative decrease is stable and fair.</p>' },
      { term: 'Receive window', alias: ['receive window', 'rwnd', 'advertised window', 'flow control'], def: 'Free receiver buffer space advertised in each ACK.', purpose: 'Protect the receiver.', how: 'Window field (scaled).', example: '0 = stop.', related: 'Silly window syndrome', deep: '<p>Window probes after a zero window.</p>' },
      { term: 'Slow start', alias: ['slow start', 'ssthresh', 'slow-start threshold', 'linear threshold'], def: 'cwnd doubles each RTT until ssthresh.', purpose: 'Probe quickly.', how: '+1 MSS per ACK.', example: '1, 2, 4, 8.', related: 'Congestion avoidance', deep: '<p>“Slow” compared with sending the whole window at once.</p>' },
      { term: 'Fast retransmit & recovery', alias: ['fast retransmit', 'fast recovery', 'duplicate ack', 'triple duplicate ack', 'reno'], def: 'Resend after 3 dup ACKs; ssthresh = cwnd/2, cwnd = ssthresh + 3.', purpose: 'Recover without timeout.', how: 'Count dup ACKs.', example: '13 → 9.', related: 'Congestion window', deep: '<p>NewReno handles multiple losses per window.</p>' },
      { term: 'RTO estimation', alias: ['rto', 'srtt', 'rttvar', 'jacobson', 'karn', 'retransmission timeout'], def: 'RTO = SRTT + 4·RTTVAR from smoothed samples; Karn ignores retransmitted samples.', purpose: 'Timers that track the path.', how: 'EWMA with α = 1/8, β = 1/4.', example: '300 → 325 ms.', related: 'Fast retransmit', deep: '<p>RTO doubles per timeout.</p>' },
      { term: 'Nagle’s algorithm', alias: ['nagle', 'nagle algorithm', 'small packet problem', 'tinygram'], def: 'Hold small segments while data is unacknowledged.', purpose: 'Avoid tinygrams.', how: 'Send if full MSS or nothing outstanding.', example: '10 → 4 segments.', related: 'Silly window syndrome', deep: '<p>Interacts badly with delayed ACKs; TCP_NODELAY disables it.</p>' },
      { term: 'Silly window syndrome', alias: ['silly window syndrome', 'clark', 'clark solution', 'sws'], def: 'Tiny window advertisements causing tiny segments.', purpose: 'Avoid inefficiency.', how: 'Clark: advertise only when ≥ min(MSS, buffer/2) free.', example: 'Slow reader.', related: 'Nagle’s algorithm', deep: '<p>Sender side: wait to fill segments.</p>' }
    ],
    G: function () {
      const N = VCS.net, R = N.reno(16, 8, { 9: '3dup', 13: 'timeout' }), T = N.rtt([100, 120, 80, 200]);
      return {
        intro: 'Reno with initial ssthresh 8, three duplicate ACKs in round 9, a timeout in round 13; then RTT samples 100, 120, 80, 200 ms.',
        steps: [
          ['cwnd by round', `<div class="calc">${R.map(o => o.cw).join(', ')}</div>`],
          ['Round 9 (3 dup ACKs)', `<div class="calc">cwnd ${R[8].cw} → ssthresh ${Math.floor(R[8].cw / 2)}, cwnd ${Math.floor(R[8].cw / 2) + 3}</div>`],
          ['Round 13 (timeout)', `<div class="calc">cwnd ${R[12].cw} → ssthresh ${Math.floor(R[12].cw / 2)}, cwnd 1</div>`],
          ['RTO', `<div class="calc">${T.map(o => `R ${o.R}: SRTT ${o.srtt.toFixed(1)}, RTTVAR ${o.rttvar.toFixed(1)}, RTO ${o.rto.toFixed(1)}`).join('<br>')}</div>`],
          ['Nagle', `<div class="calc">10 keystrokes, 10 ms apart, RTT 30 ms: ${N.nagle(10, 10, 30, true).length} segments with Nagle vs ${N.nagle(10, 10, 30, false).length} without</div>`],
          ['Clark', `<div class="calc">buffer 4096, MSS 1460: 100 B free → ${N.clark(100, 1460, 4096) ? 'advertise' : 'advertise 0'} · 2048 free → ${N.clark(2048, 1460, 4096) ? 'advertise' : 'wait'}</div>`]
        ],
        result: '<p>The sawtooth halves on a triple duplicate ACK and restarts from 1 on a timeout.</p>',
        interpret: 'Mild loss → halve; severe loss → restart.',
        tryit: ['RTO after the first sample of 100 ms?', '<div class="calc">100 + 4 × 50 = <span class="hl">300 ms</span></div>'],
        verify: { cw: R.map(o => o.cw), rto: T.map(o => +o.rto.toFixed(2)), nagle: [N.nagle(10, 10, 30, true).length, N.nagle(10, 10, 30, false).length], clark: [N.clark(100, 1460, 4096), N.clark(2048, 1460, 4096)] }
      };
    },
    H: {
      tables: [
        { title: 'Reno rules', head: ['Event', 'ssthresh', 'cwnd'], rows: [['ACK, cwnd < ssthresh', '—', '+1 per ACK (×2/RTT)'], ['ACK, cwnd ≥ ssthresh', '—', '+1 per RTT'], ['3 duplicate ACKs', 'cwnd/2', 'ssthresh + 3'], ['Timeout', 'cwnd/2', '1']] },
        { title: 'Three classic problems', head: ['Problem', 'Cause', 'Fix'], rows: [['Small packets', '1-byte sends', 'Nagle'], ['Silly window', 'Tiny window adverts', 'Clark (receiver) + Nagle (sender)'], ['RTT fluctuation', 'Variable delay', 'SRTT + RTTVAR, Karn, back-off']] },
        { title: 'RTT trace', head: ['Sample', 'SRTT', 'RTTVAR', 'RTO'], rows: [['100', '100.0', '50.0', '300.0'], ['120', '102.5', '42.5', '272.5'], ['80', '99.7', '37.5', '249.7'], ['200', '112.2', '53.2', '325.0']] }
      ],
      choose: { options: ['Slow start', 'Fast recovery', 'Back to cwnd = 1'], questions: [['New connection', [3, 0, 0], [1, 0, 0], 'Probe.'], ['Three duplicate ACKs', [0, 3, 0], [0, 1, 0], 'Mild loss.'], ['Retransmission timer expires', [0, 0, 3], [0, 0, 1], 'Severe.']] }
    },
    I: {
      adv: [['Stable Internet', 'AIMD.'], ['Fast probing', 'Slow start.'], ['Quick recovery', 'Fast retransmit.'], ['Adaptive timers', 'RTO.']],
      dis: [['Loss = congestion assumption', 'Wrong on wireless.'], ['Slow on long fat pipes', 'Linear growth.'], ['Nagle + delayed ACK', 'Latency.']],
      lim: [['Fairness by RTT', 'Short RTT wins.'], ['Bufferbloat', 'Delay before loss.'], ['Timeout cost', 'Restart.']],
      apps: [['Web', ''], ['File transfer', ''], ['SSH', ''], ['Streaming over TCP', '']]
    },
    J: {
      defs: [['cwnd', `${kw('Congestion window')} limits sending.`], ['Nagle', `Hold small data until ${kw('ACK')}.`], ['Clark', `Advertise when ≥ ${kw('min(MSS, buf/2)')} free.`]],
      two: [['Why is cwnd used in addition to rwnd?', '<p>Network vs receiver.</p>'], ['What happens on 3 dup ACKs in Reno?', '<p>Fast retransmit; ssthresh = cwnd/2; cwnd = ss + 3.</p>'], ['State Karn’s rule.', '<p>Ignore retransmitted samples; back off RTO.</p>']],
      five: [['Draw the TCP cwnd graph with slow start, threshold, 3 dup ACK and timeout.', '<p>Sawtooth.</p>'], ['Explain how TCP solves small packets, silly window and RTT fluctuation.', '<p>Nagle, Clark, SRTT/RTO.</p>']],
      ten: [['Illustrate TCP congestion control improvements with a labelled graph and explain the three classic TCP efficiency problems.', '<p>Full answer.</p>']],
      numerical: [['cwnd after 3 dup ACK at 13?', '<div class="calc"><span class="hl">9</span></div>'], ['RTO after first sample 100?', '<div class="calc"><span class="hl">300 ms</span></div>'], ['Segments with Nagle?', '<div class="calc"><span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>Graph: 6.</li><li>Three problems: 9.</li></ul>',
      keywords: ['cwnd', 'rwnd', 'slow start', 'ssthresh', 'congestion avoidance', 'AIMD', 'fast retransmit', 'fast recovery', 'timeout', 'SRTT', 'RTO', 'Karn', 'Nagle', 'silly window syndrome', 'Clark']
    },
    K: [
      { t: 'num', q: 'Reno: cwnd = 13 when three duplicate ACKs arrive. What is the new cwnd?', a: 9, tol: 0, why: 'ss = 6, +3.' },
      { t: 'num', q: 'First RTT sample 100 ms. What is the RTO (SRTT + 4·RTTVAR, RTTVAR = R/2)?', a: 300, tol: 0, why: '100 + 200.' },
      { t: 'mcq', q: 'In slow start, cwnd per RTT…', o: ['Doubles', 'Adds 1', 'Halves', 'Stays'], a: 0, why: '+1 per ACK.', no: [null, 'Avoidance.', 'Loss.', 'No.'] },
      { t: 'tf', q: 'True or false: after a timeout Reno sets cwnd to 1.', a: true, why: 'Severe loss.' },
      { t: 'tf', q: 'True or false: Karn’s rule uses RTT samples of retransmitted segments.', a: false, why: 'Ambiguous; ignored.' },
      { t: 'fill', q: 'Holding small segments while data is unacknowledged is ____’s algorithm.', a: ['nagle', 'nagle’s', "nagle's"], why: 'Nagle.' },
      { t: 'match', q: 'Match the problem to its fix.', o: [['Small-packet problem', 'Nagle'], ['Silly window (receiver)', 'Clark'], ['RTT fluctuation', 'SRTT + RTTVAR'], ['Ambiguous samples', 'Karn']], why: 'Fixes.' },
      { t: 'scn', q: 'An interactive game over TCP feels laggy because small moves are delayed. Option?', o: ['Disable Nagle (TCP_NODELAY)', 'Increase ssthresh', 'Shrink rwnd', 'Use a bigger MSS'], a: 0, why: 'Send immediately.', no: [null, 'Unrelated.', 'Worse.', 'Unrelated.'] },
      { t: 'mcq', q: 'Sending rate is limited by…', o: ['min(rwnd, cwnd)', 'max(rwnd, cwnd)', 'rwnd only', 'cwnd only'], a: 0, why: 'Both.', no: [null, 'No.', 'Ignores network.', 'Ignores receiver.'] },
      { t: 'order', q: 'Order a Reno connection’s phases (one triple-dup, then a timeout).', o: ['Slow start', 'Congestion avoidance', 'Fast recovery', 'Congestion avoidance again', 'Timeout → slow start'], why: 'Sawtooth.' }
    ],
    L: { scenario: 'Illustrate TCP congestion control and its classic fixes.', model: '<p>“The sender limits itself to min(<b>rwnd</b>, <b>cwnd</b>). cwnd starts at 1 and doubles per RTT in <b>slow start</b> up to the <b>threshold</b> (8), then grows linearly. On <b>three duplicate ACKs</b>, <b>fast retransmit</b> resends the missing segment and fast recovery sets ssthresh = cwnd/2 and cwnd = ssthresh + 3 (13 → 9). On a <b>timeout</b>, cwnd = 1. RTT fluctuation is handled with SRTT and RTTVAR (RTO = SRTT + 4·RTTVAR, Karn’s rule). The small-packet problem is handled by <b>Nagle</b>, and silly window syndrome by <b>Clark</b> (advertise only when ≥ min(MSS, buffer/2) is free).”</p>', checklist: ['Two windows', 'Slow start', 'Threshold', '3 dup ACK', 'Timeout', 'RTO', 'Nagle', 'Clark'] },
    M: {
      myths: [['Slow start is slow.', 'Exponential.', ''], ['Every loss resets to 1.', 'Only timeouts in Reno.', ''], ['rwnd handles congestion.', 'cwnd does.', ''], ['Nagle always helps.', 'Hurts interactivity.', ''], ['RTO is fixed.', 'Adaptive.', '']],
      sheet: { def: 'cwnd grows exponentially then linearly; cut on loss.', flow: 'slow start → avoidance → 3dup: halve → timeout: 1', points: ['send ≤ min(rwnd, cwnd).', '3 dup: ss = cw/2, cw = ss+3.', 'Timeout: cw = 1.', 'RTO = SRTT + 4·VAR.', 'Nagle batches.', 'Clark waits.'], keywords: ['cwnd', 'ssthresh', 'Nagle', 'RTO'], formula: 'RTO = SRTT + 4·RTTVAR' }
    }
  });
})();
