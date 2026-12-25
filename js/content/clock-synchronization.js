/* VisualCS content — physical clock synchronisation: UTC, precision and accuracy, clock drift rate and the resynchronisation interval δ/(2ρ), Cristian's algorithm, NTP offset and delay from four timestamps with the minimum-delay filter, the Berkeley averaging algorithm with outlier cut-off, gradual adjustment instead of setting clocks back, and reference broadcast synchronisation (sections A–M). Simulation: js/viz/clock-synchronization.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('clock-synchronization', {
    tagline: 'Every computer’s clock <b>drifts</b>. To keep two clocks within δ of each other when each drifts by up to ρ, resynchronise every <b>δ / (2ρ)</b> seconds. <b>NTP</b> estimates the offset from four timestamps as θ = ((T₂ − T₁) + (T₃ − T₄)) / 2; <b>Berkeley</b> averages a group’s clocks when nobody has the true time.',
    A: {
      what: '<p>A computer clock counts oscillations of a quartz crystal, and no two crystals run at exactly the same rate. The <b>maximum drift rate</b> ρ bounds how fast a clock may run: 1 − ρ ≤ dC/dt ≤ 1 + ρ. Typical quartz has ρ ≈ 10⁻⁵ (about a second a day). <b>UTC</b> is the reference time, kept by averaging about 50 caesium clocks and adjusted with leap seconds; it is broadcast by radio and satellites. <b>External synchronisation</b> keeps each clock within α of UTC (<b>accuracy</b>); <b>internal synchronisation</b> keeps clocks within π of each other (<b>precision</b>). Two clocks drifting in opposite directions separate by 2ρ per second, so to stay within δ they must resynchronise at least every <b>δ/(2ρ)</b> seconds.</p><p><b>Cristian’s algorithm</b>: a client asks a time server, measures the round-trip time and sets its clock to T<sub>server</sub> + RTT/2, with error at most RTT/2. <b>NTP</b> uses four timestamps: client send T₁, server receive T₂, server send T₃, client receive T₄. The <b>offset</b> θ = ((T₂ − T₁) + (T₃ − T₄)) / 2 and the <b>delay</b> δ = ((T₄ − T₁) − (T₃ − T₂)) / 2. NTP collects eight (θ, δ) pairs and keeps the θ with the <b>smallest delay</b>, because short round trips are the least asymmetric. Servers form <b>strata</b>: stratum 1 servers have reference clocks. The <b>Berkeley algorithm</b> needs no UTC source: a time daemon polls every machine, averages the clocks (ignoring outliers far from its own), and tells each machine how much to adjust. Clocks must never be set <b>back</b>, because time-stamped files and logs would appear out of order; instead a fast clock is <b>slowed down</b> until the error is gone. <b>Reference broadcast synchronisation</b> (RBS), used in wireless sensor networks, has a sender broadcast a reference message and receivers compare the times they recorded, which removes the sender’s variable delay from the critical path.</p>',
      why: 'Log correlation, certificate expiry, distributed databases with timestamps, financial trading and caches with expiry all depend on clocks agreeing. An unsynchronised clock can make a file look older than its source, so a build tool skips recompiling it.',
      problem: 'Keep clocks on many machines close to each other or to real time, using messages whose delay is unknown.',
      where: 'NTP on every server and laptop, PTP in data centres and telecom, GPS time, Google Spanner’s TrueTime, sensor networks, stock exchanges.',
      happens: 'Client timestamps a request → server timestamps receive and send → client timestamps reply → offset and delay computed → best of eight kept → clock slewed gradually toward the right time.',
      model: '<b>Checking your watch by phone:</b> you ask a friend the time and they answer “3:00”. If the call took 4 seconds both ways, the answer is about 2 seconds old when you hear it, so set your watch to 3:00:02. If your watch is fast, you do not wind it back, you just let it run slow for a while.',
      outcomes: ['Distinguish accuracy and precision.', 'Compute the resynchronisation interval from ρ and δ.', 'Apply Cristian’s algorithm.', 'Compute NTP offset and delay and pick the best sample.', 'Run the Berkeley algorithm.', 'Explain why clocks are slewed, not set back.']
    },
    B: {
      title: 'The build that skipped a file',
      story: 'A team compiled code on a build server and edited it on a file server. The file server’s clock was 2 minutes behind, so a source file edited at 10:00 on the build server’s clock was stamped 09:58. The output file from the previous build was stamped 09:59, so make decided the output was newer and skipped recompiling. They installed NTP. In one exchange the client sent at T₁ = 1000 ms, the server received at T₂ = 1063 and replied at T₃ = 1064, and the client received at T₄ = 1031 by its own clock. The offset was ((1063 − 1000) + (1064 − 1031)) / 2 = 48 ms and the delay 15 ms. Another exchange gave offset 49 ms with delay only 6 ms, so NTP trusted that one. Rather than jumping the clock, NTP sped it up slightly until the 49 ms were made up. With crystals drifting by 10 ppm and a target of 1 ms, NTP needed to check at least every 1 / (2 × 10⁻⁵) = 50 seconds.',
      life: [['⌚', 'Wristwatch', 'Drifts.'], ['📞', 'Asking the time by phone', 'Cristian.'], ['🏫', 'Teacher averaging watches', 'Berkeley.'], ['📻', 'Radio time signal', 'UTC broadcast.'], ['🐢', 'Slowing down', 'Slewing.']],
      tech: [['ntpd / chrony', 'NTP clients', ''], ['PTP (IEEE 1588)', 'Sub-microsecond LANs', ''], ['GPS receivers', 'Stratum-0 source', ''], ['TrueTime', 'Bounded uncertainty', '']],
      map: [['Phone call', 'Request and reply', ''], ['Call duration', 'Round-trip time', ''], ['Friend’s watch', 'Time server', ''], ['Averaging watches', 'Berkeley', ''], ['Running slow', 'Slewing', '']],
      reality: 'Round trips are not always symmetric, so even NTP can be off by half the asymmetry; on the internet NTP keeps clocks within a few milliseconds, and PTP with hardware timestamps within microseconds on a LAN.'
    },
    C: {
      intro: 'Offset and delay from four timestamps.',
      math: `<div class="formula">θ = ((T₂ − T₁) + (T₃ − T₄)) / 2 &nbsp;·&nbsp; δ = ((T₄ − T₁) − (T₃ − T₂)) / 2</div>
        <div class="formula">Cristian: C ← T<sub>server</sub> + RTT/2, error ≤ RTT/2 &nbsp;·&nbsp; resynchronise every δ/(2ρ)</div>
        <div class="formula">Berkeley: avg = mean of clocks within the cut-off; adjustment<sub>i</sub> = avg − C<sub>i</sub></div>`,
      diagram: {
        w: 1100, h: 200, title: 'NTP exchange', desc: 'Four timestamps give offset and delay.',
        nodes: [['a', 20, 20, 200, 60, 'T₁ client sends', 'client clock', 'blue'], ['b', 320, 120, 200, 60, 'T₂ server receives', 'server clock', 'green'], ['c', 580, 120, 200, 60, 'T₃ server replies', 'server clock', 'green'], ['d', 880, 20, 200, 60, 'T₄ client receives', 'client clock', 'blue']],
        edges: [['a', 'b', 'request'], ['b', 'c', 'processing'], ['c', 'd', 'reply']]
      },
      legend: [['blue', 'Client timestamps'], ['green', 'Server timestamps']]
    },
    D: {
      intro: 'Watch clocks drift apart, set a clock with Cristian’s algorithm, compute NTP offsets and delays from eight samples, run the Berkeley algorithm with and without an outlier, and see why a clock is slewed instead of set back. The sliders set the drift rate and the target precision.',
      whatif: 'If ρ doubles, what happens to the resynchronisation interval?',
      reality: 'Data-centre clocks also jump during leap seconds; large providers smear the leap second over a day instead.'
    },
    E: [
      ['Drift', 'Clocks run fast or slow.', 'ρ bounds the rate.', '1 − ρ ≤ dC/dt ≤ 1 + ρ', 'ρ, δ', 'δ/(2ρ)', 'Cristian.'],
      ['Cristian', 'Ask a time server.', 'Half the RTT.', 'T + RTT/2', 'Request', 'Set clock', 'NTP.'],
      ['NTP', 'Four timestamps.', 'Offset and delay.', 'θ and δ', 'T₁…T₄', 'Best of 8', 'Berkeley.'],
      ['Berkeley', 'Average the group.', 'No UTC needed.', '3:00, 3:25, 2:50', 'Clocks', 'Adjustments', 'Outliers.'],
      ['Slewing', 'Never set back.', 'Monotonic time.', 'Run slow', 'Error', 'Gradual fix', 'RBS.'],
      ['RBS & strata', 'Receivers compare.', 'Wireless.', 'Stratum 1, 2, 3', 'Broadcast', 'Offsets', 'Done.']
    ],
    F: [
      { term: 'Clock drift', alias: ['clock drift', 'drift rate', 'maximum drift rate', 'clock skew', 'skew', 'rho'], def: 'The rate at which a clock gains or loses time relative to a perfect clock, bounded by ρ.', purpose: 'Determines how often to synchronise.', how: '1 − ρ ≤ dC/dt ≤ 1 + ρ.', example: 'ρ = 10⁻⁵ loses up to 0.86 s a day.', related: 'Resynchronisation', deep: '<p>Skew is the difference between two clocks at an instant; drift is how fast it grows.</p>' },
      { term: 'Accuracy and precision', alias: ['accuracy', 'precision', 'external synchronization', 'internal synchronization', 'external synchronisation', 'internal synchronisation'], def: 'Accuracy: within α of UTC (external). Precision: within π of each other (internal).', purpose: 'State the goal.', how: 'External uses a UTC source; internal averages.', example: 'Berkeley gives precision without accuracy.', related: 'UTC', deep: '<p>Externally synchronised clocks within α are internally synchronised within 2α.</p>' },
      { term: 'UTC', alias: ['utc', 'coordinated universal time', 'tai', 'leap second', 'caesium clock'], def: 'The world time standard, based on atomic clocks with leap seconds added.', purpose: 'Reference for external sync.', how: 'Broadcast by radio, GPS.', example: 'GPS gives UTC to well under a microsecond.', related: 'NTP', deep: '<p>Leap seconds keep UTC close to the Earth’s slowing rotation.</p>' },
      { term: 'Cristian’s algorithm', alias: ['cristian', 'cristians algorithm', 'cristian algorithm', 'time server'], def: 'Ask a time server and set the clock to its answer plus half the round trip.', purpose: 'Simple external sync.', how: 'C = T_server + RTT/2.', example: 'RTT 20 ms, server says 500 → 510.', related: 'NTP', deep: '<p>Error is at most RTT/2 minus the minimum one-way delay.</p>' },
      { term: 'Network Time Protocol', alias: ['ntp', 'network time protocol', 'offset', 'delay', 'stratum', 'strata', 'theta'], def: 'Internet protocol computing offset θ and delay δ from four timestamps, using a hierarchy of strata.', purpose: 'Accurate time over the internet.', how: 'θ = ((T₂ − T₁) + (T₃ − T₄))/2; keep the minimum-delay sample of eight.', example: 'Offset 49 ms at delay 6 ms.', related: 'Cristian', deep: '<p>Stratum 1 servers have a reference clock; each hop away adds one to the stratum.</p>' },
      { term: 'Berkeley algorithm', alias: ['berkeley', 'berkeley algorithm', 'time daemon', 'averaging'], def: 'A daemon polls all clocks, averages them and sends each machine its adjustment.', purpose: 'Internal sync without UTC.', how: 'Average (excluding outliers); send avg − C_i.', example: '3:00, 3:25, 2:50 → +5, −20, +15 minutes.', related: 'Precision', deep: '<p>The daemon compensates each reading for half its round trip before averaging.</p>' },
      { term: 'Slewing and RBS', alias: ['slew', 'slewing', 'monotonic', 'reference broadcast', 'rbs', 'reference broadcast synchronization'], def: 'Slewing adjusts a clock gradually; RBS lets receivers of one broadcast compare their receive times.', purpose: 'Keep time monotonic; sync sensor nodes.', how: 'Run slow/fast; exchange recorded receive times.', example: 'A clock 49 ms fast runs 0.05 % slow for 98 s.', related: 'NTP', deep: '<p>RBS removes the sender’s send time and access time from the critical path.</p>' }
    ],
    G: function () {
      const D = VCS.ds, one = D.ntp(1000, 1063, 1064, 1031), best = D.ntpBest(D.NTP_PAIRS), cr = D.cristian(0, 500, 20), b = D.berkeley(D.BERKELEY), bo = D.berkeley([180, 205, 170, 240], 30);
      return {
        intro: 'A client exchanges four NTP messages; a group of three machines runs Berkeley.',
        steps: [
          ['NTP sample 1', `<div class="calc">θ = ((1063 − 1000) + (1064 − 1031)) / 2 = ${one.theta} · δ = ((1031 − 1000) − (1064 − 1063)) / 2 = ${one.delta}</div>`],
          ['All four samples', `<div class="calc">${best.all.map((x, i) => `(${x.theta}, ${x.delta})`).join(' · ')}</div>`],
          ['Minimum delay wins', `<div class="calc">sample ${best.best + 1}: offset ${best.theta} ms</div>`],
          ['Cristian, RTT 20, server 500', `<div class="calc">500 + 20/2 = ${cr.set} (± ${cr.error})</div>`],
          ['Berkeley: 3:00 (daemon), 3:25, 2:50', `<div class="calc">avg ${b.avg} min = 3:05 → adjustments ${b.adj.join(', ')}</div>`],
          ['Berkeley with a 4:00 outlier, cut-off 30 min', `<div class="calc">uses ${bo.used} clocks, avg ${bo.avg} → ${bo.adj.join(', ')}</div>`],
          ['Resync interval, ρ = 10⁻⁵, δ = 1 ms', `<div class="calc">0.001 / (2 × 10⁻⁵) = ${D.resync(0.001, 1e-5)} s</div>`]
        ],
        result: `<p>The client is ${best.theta} ms behind the server; Berkeley moves the clocks by ${b.adj.join(', ')} minutes.</p>`,
        interpret: 'The minimum-delay sample has the least room for asymmetric delays, so its offset is most trustworthy.',
        tryit: ['T₁ = 0, T₂ = 30, T₃ = 32, T₄ = 22: offset?', '<div class="calc">((30) + (10)) / 2 = <span class="hl">20</span></div>'],
        verify: { one, best: best.theta, bi: best.best, cr: cr.set, b: b.adj, bo: bo.adj, rs: D.resync(0.001, 1e-5) }
      };
    },
    H: {
      tables: [
        { title: 'Synchronisation algorithms', head: ['Algorithm', 'Source', 'Idea', 'Goal'], rows: [['Cristian', 'UTC server', 'T + RTT/2', 'Accuracy'], ['NTP', 'Strata of servers', 'θ, δ from 4 stamps; min δ', 'Accuracy'], ['Berkeley', 'None', 'Daemon averages', 'Precision'], ['RBS', 'None', 'Receivers compare a broadcast', 'Precision']] },
        { title: 'Timestamps in NTP', head: ['Stamp', 'Who', 'When'], rows: [['T₁', 'Client', 'Sends request'], ['T₂', 'Server', 'Receives request'], ['T₃', 'Server', 'Sends reply'], ['T₄', 'Client', 'Receives reply']] },
        { title: 'Correcting a clock', head: ['Clock is', 'Wrong fix', 'Right fix'], rows: [['Slow', '—', 'Jump forward or run fast'], ['Fast', 'Set back (time goes backwards)', 'Run slow until corrected']] }
      ],
      choose: { options: ['NTP', 'Berkeley', 'RBS'], questions: [['Servers on the internet need UTC', [3, 0, 0], [1, 0, 0], 'External sync.'], ['An isolated lab with no UTC source', [0, 3, 1], [0, 1, 0], 'Average the group.'], ['Wireless sensors that hear the same broadcast', [0, 1, 3], [0, 0, 1], 'Receivers compare.']] }
    },
    I: {
      adv: [['Simple maths', 'Four timestamps.'], ['Scales by strata', 'Hierarchy of servers.'], ['Berkeley needs no UTC', 'Internal agreement.'], ['Slewing keeps time monotonic', 'No backward jumps.']],
      dis: [['Asymmetric delays', 'Offset error.'], ['Server trust', 'Bad source misleads.'], ['Drift continues', 'Must resync.']],
      lim: [['Never perfect', 'Bounded by delay variation.'], ['Ordering needs more', 'Logical clocks.'], ['Leap seconds', 'Jumps or smears.']],
      apps: [['Log correlation', ''], ['Distributed databases', ''], ['Trading timestamps', ''], ['Certificates and caches', '']]
    },
    J: {
      defs: [['Drift rate ρ', `Maximum ${kw('rate of deviation')} of a clock from real time.`], ['Precision', `Clocks within ${kw('π of each other')}.`], ['Offset θ', `Estimated ${kw('difference')} between client and server clocks.`]],
      two: [['Why not set a fast clock back?', `<p>Time would ${kw('go backwards')}, breaking timestamps; slow it instead.</p>`], ['Why does NTP keep the minimum-delay sample?', '<p>Least room for asymmetric delays.</p>'], ['Accuracy vs precision?', '<p>Close to UTC vs close to each other.</p>']],
      five: [['Compute NTP offset and delay for T₁ = 1000, T₂ = 1063, T₃ = 1064, T₄ = 1031.', '<p>θ = 48, δ = 15.</p>'], ['Run Berkeley on 3:00, 3:25, 2:50.', '<p>Average 3:05; adjust +5, −20, +15.</p>']],
      ten: [['Explain clock drift, Cristian’s algorithm, NTP and the Berkeley algorithm with calculations.', '<p>Full answer.</p>']],
      numerical: [['ρ = 10⁻⁵, δ = 1 ms: resync interval?', '<div class="calc"><span class="hl">50 s</span></div>'], ['Cristian: server 500, RTT 20?', '<div class="calc"><span class="hl">510</span></div>'], ['Berkeley: 3:00, 3:25, 2:50 average?', '<div class="calc"><span class="hl">3:05</span></div>']],
      marks: '<ul class="mb-0"><li>Drift and goals: 2.</li><li>NTP calculation: 4.</li><li>Berkeley and slewing: 4.</li></ul>',
      keywords: ['clock drift', 'drift rate ρ', 'skew', 'UTC', 'accuracy', 'precision', 'external synchronisation', 'internal synchronisation', 'resync interval δ/(2ρ)', 'Cristian', 'round-trip time', 'NTP', 'offset θ', 'delay δ', 'stratum', 'Berkeley algorithm', 'time daemon', 'slewing', 'monotonic', 'RBS']
    },
    K: [
      { t: 'num', q: 'NTP: T₁ = 1000, T₂ = 1063, T₃ = 1064, T₄ = 1031. Offset θ in ms?', a: 48, tol: 0, why: '(63 + 33)/2.' },
      { t: 'num', q: 'Same exchange: delay δ in ms?', a: 15, tol: 0, why: '(31 − 1)/2.' },
      { t: 'num', q: 'Drift rate ρ = 10⁻⁵, target δ = 1 ms. Maximum seconds between resyncs?', a: 50, tol: 0, why: 'δ/(2ρ).' },
      { t: 'mcq', q: 'NTP collects eight (θ, δ) pairs and uses the θ with…', o: ['The smallest δ', 'The largest δ', 'The average θ', 'The median θ'], a: 0, why: 'Least asymmetry.', no: [null, 'Worst sample.', 'Not the rule.', 'Not the rule.'] },
      { t: 'tf', q: 'True or false: the Berkeley algorithm needs a UTC receiver.', a: false, why: 'It averages the group.' },
      { t: 'tf', q: 'True or false: a fast clock should be slowed down rather than set back.', a: true, why: 'Keeps time monotonic.' },
      { t: 'fill', q: 'Keeping clocks close to each other, without reference to UTC, is called ____ synchronisation.', a: ['internal'], why: 'Precision.' },
      { t: 'match', q: 'Match the algorithm to its idea.', o: [['Cristian', 'Server time + RTT/2'], ['NTP', 'Offset from four timestamps'], ['Berkeley', 'Daemon averages all clocks'], ['RBS', 'Receivers compare a broadcast']], why: 'Algorithms.' },
      { t: 'scn', q: 'Berkeley daemon reads 3:00; others read 3:25 and 2:50. What does the 3:25 machine do?', o: ['Slow down to lose 20 minutes', 'Set its clock back 20 minutes', 'Advance 5 minutes', 'Nothing'], a: 0, why: 'Adjustment −20, applied by slewing.', no: [null, 'Never set back.', 'That is the daemon’s.', 'It is 20 fast.'] },
      { t: 'order', q: 'Order the NTP timestamps in time.', o: ['T₁ client sends', 'T₂ server receives', 'T₃ server sends', 'T₄ client receives'], why: 'One exchange.' }
    ],
    L: { scenario: 'Explain how NTP synchronises a client clock.', model: '<p>“Clocks <b>drift</b> at up to ρ, so two clocks separate by up to 2ρ per second and must resynchronise every <b>δ/(2ρ)</b> seconds to stay within δ: 50 s for ρ = 10⁻⁵ and δ = 1 ms. In <b>NTP</b> the client records T₁ when it sends, the server records T₂ and T₃, and the client records T₄. Assuming symmetric delays, the <b>offset</b> is θ = ((T₂ − T₁) + (T₃ − T₄))/2 and the <b>delay</b> δ = ((T₄ − T₁) − (T₃ − T₂))/2. For 1000, 1063, 1064, 1031 that is θ = 48 ms, δ = 15 ms. NTP repeats this eight times and keeps the offset from the <b>smallest delay</b>. The clock is then <b>slewed</b>, never set back. Without any UTC source, the <b>Berkeley</b> algorithm averages the group instead: 3:00, 3:25 and 2:50 average 3:05, so the adjustments are +5, −20 and +15 minutes.”</p>', checklist: ['Drift and interval', 'Four timestamps', 'θ and δ formulas', 'Worked numbers', 'Minimum delay', 'Slewing', 'Berkeley'] },
    M: {
      myths: [['Computer clocks are exact.', 'Quartz drifts about 1 s/day.', ''], ['Set a fast clock back.', 'Slew it.', ''], ['NTP averages all samples.', 'Keeps the minimum-delay one.', ''], ['Berkeley gives true time.', 'Only agreement.', ''], ['Synchronised clocks order all events.', 'Use logical clocks for causality.', '']],
      sheet: { def: 'Keeping physical clocks close to UTC or to each other.', flow: 'Drift → resync interval → Cristian / NTP / Berkeley → slew', points: ['1 − ρ ≤ dC/dt ≤ 1 + ρ.', 'Resync every δ/(2ρ).', 'Cristian: T + RTT/2.', 'θ = ((T₂ − T₁) + (T₃ − T₄))/2.', 'Keep min-delay sample.', 'Berkeley averages; never set back.'], keywords: ['drift', 'offset', 'NTP', 'Berkeley'], formula: 'θ = ((T₂ − T₁) + (T₃ − T₄)) / 2' }
    }
  });
})();
