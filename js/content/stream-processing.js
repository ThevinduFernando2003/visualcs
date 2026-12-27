/* VisualCS content — stream processing: event time versus processing time, tumbling, sliding and session windows, watermarks and late data, window state, micro-batch triggers, checkpoints and exactly-once sinks (Kafka Streams, Flink, Spark Structured Streaming) (sections A–M). Simulation: js/viz/stream-processing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('stream-processing', {
    tagline: 'Count clicks per 10-second window as they arrive, even when they arrive <b>out of order</b>. Sixteen clicks fall 6 / 6 / 4 into three event-time windows, but grouping by arrival time gives 4 / 5 / 5 / 2. A <b>watermark</b> 5 s behind the newest event time keeps windows open long enough to catch most stragglers: it drops 2 very late clicks and emits each window about 7.5 s after it ends. With 0 s it drops 4 clicks; with 10 s it drops none but waits 13 s. After a crash, a replayed micro-batch writes <b>2 duplicate rows</b> to an append sink and none to an idempotent one.',
    A: {
      what: '<p><b>Stream processing</b> computes continuously over an unbounded sequence of events: clicks, payments, sensor readings. Results update as data arrives instead of after a nightly batch.</p><p>Each event has an <b>event time</b> (when it happened) and a <b>processing time</b> (when the engine sees it). Networks, phones going offline and retries make these differ, so events arrive <b>out of order</b>.</p><p>Aggregations use <b>windows</b>: <b>tumbling</b> (fixed, non-overlapping), <b>sliding</b> (fixed size, overlapping by a slide) and <b>session</b> (closed after a gap of inactivity).</p><p>A <b>watermark</b> is the engine’s estimate that “no more events older than t will arrive”, typically max event time seen minus an allowed delay. A window is <b>finalised and emitted</b> when the watermark passes its end; events that arrive for an already finalised window are <b>late</b> and dropped (or sent to a side output). Window contents live in fault-tolerant <b>state</b>.</p><p>For correctness after failures, engines <b>checkpoint</b> source offsets and state. Combined with a replayable source (Kafka) and an <b>idempotent or transactional sink</b>, this gives <b>exactly-once</b> results.</p>',
      why: 'Fraud checks, live dashboards, alerting and real-time features all need answers in seconds, and they must be right even though events arrive late and machines fail.',
      problem: 'Compute correct, timely aggregates over an endless, out-of-order event stream despite failures.',
      where: 'Kafka Streams and ksqlDB, Apache Flink, Spark Structured Streaming, cloud dataflow services, and streaming feature pipelines for machine learning.',
      happens: 'Read events from a log → assign each to windows by event time → update window state → advance the watermark → emit and drop finalised windows → checkpoint offsets and state → write to the sink idempotently.',
      model: '<b>Collecting exam papers by post:</b> you tally papers by the date they were written, not the day the post arrives. You wait a few extra days after each deadline (the watermark delay) before publishing a total. Waiting longer catches more late letters but publishes later; anything arriving after you publish is too late.',
      outcomes: ['Distinguish event time from processing time.', 'Assign events to tumbling, sliding and session windows.', 'Explain watermarks and how late events are handled.', 'Trade lateness tolerance against latency and state size.', 'Describe micro-batch versus continuous processing.', 'Explain how checkpoints and idempotent sinks give exactly-once results.']
    },
    B: {
      title: 'The dashboard that undercounted',
      story: 'A team’s live clicks dashboard counted events per minute by arrival time. Every time the mobile app reconnected after a tunnel, a burst of old clicks landed in the current minute and the chart showed spikes that never happened. Switching to event time fixed the spikes but windows never seemed to close. Adding a two-minute watermark gave stable numbers that appeared two minutes late. A week later a restart doubled one minute’s count: the sink was plain append, so a replayed batch was written twice. Writing with an upsert keyed by window removed the duplicates.',
      life: [['✉️', 'Post sorted by date written', 'Event time.'], ['⏳', 'Waiting a few days past the deadline', 'Watermark.'], ['🧾', 'Late form rejected', 'Late data dropped.'], ['🔖', 'Bookmark in a ledger', 'Checkpointed offset.'], ['✅', 'Ticking a box twice is harmless', 'Idempotent write.']],
      tech: [['Apache Flink', 'Event-time windows, watermarks, keyed state', ''], ['Spark Structured Streaming', 'Micro-batches, withWatermark, checkpoints', ''], ['Kafka Streams / ksqlDB', 'Windowed aggregations on topics', ''], ['Kafka transactions', 'Exactly-once read–process–write', '']],
      map: [['Date on the letter', 'Event time', ''], ['Day it arrives', 'Processing time', ''], ['Grace period', 'Watermark delay', ''], ['Ledger bookmark', 'Checkpoint', '']],
      reality: 'Exactly-once really means “effectively once” for the results: work may be repeated internally, but the output reflects each event once.'
    },
    C: {
      intro: 'From an unbounded log to correct windowed results.',
      math: `<div class="formula">tumbling(size): window start = ⌊t / size⌋ · size · sliding(size, slide): every start s with s ≤ t &lt; s + size, s a multiple of slide</div>
        <div class="formula">watermark W = max event time seen − delay · window [s, e) emitted when W ≥ e · event late if its window end ≤ W on arrival</div>
        <div class="formula">exactly-once = replayable source + checkpointed offsets & state + idempotent or transactional sink</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Streaming pipeline', desc: 'Events flow through windows, state and a sink, with checkpoints for recovery.',
        nodes: [['src', 10, 80, 170, 60, 'Source log', 'Kafka partitions', 'slate'], ['asg', 230, 80, 180, 60, 'Assign windows', 'by event time', 'blue'], ['st', 460, 10, 180, 60, 'Window state', 'counts per window', 'green'], ['wm', 460, 150, 180, 60, 'Watermark', 'max time − delay', 'amber'], ['emit', 690, 80, 170, 60, 'Emit / drop', 'finalised windows', 'blue'], ['sink', 910, 80, 180, 60, 'Sink', 'idempotent upsert', 'purple']],
        edges: [['src', 'asg', 'events'], ['asg', 'st', 'update'], ['asg', 'wm', 'advance'], ['st', 'emit', ''], ['wm', 'emit', 'W ≥ end'], ['emit', 'sink', 'results']]
      },
      legend: [['blue', 'Processing'], ['green', 'State'], ['amber', 'Time tracking'], ['purple', 'Output']]
    },
    D: {
      intro: 'Sixteen clicks arrive out of order. See them on an event-time vs arrival-time chart. Compare tumbling, sliding and session windows. Then replay arrivals one by one: the watermark line advances, windows close and emit, and late clicks are dropped. Sweep the watermark delay to trade dropped events against latency. Finally, run the stream as 5-second micro-batches, crash after batch 3 and compare an append sink with an idempotent one. The sliders set the window size and the watermark delay.',
      whatif: 'Set the delay to 0: which clicks are lost, and why does the first window close at 12 s? Now try 10 s.',
      reality: 'Production systems often route late events to a side output or a correction table rather than discarding them.'
    },
    E: [
      ['Event vs arrival', 'Two clocks per event.', 'Order of truth.', 'click 10: happened 6 s, arrived 21 s', 'Events', 'Timestamps', 'Windows.'],
      ['Windows', 'Tumbling, sliding, session.', 'Group events.', '6 / 6 / 4 by event time', 'Event times', 'Window ids', 'Watermark.'],
      ['Watermark', 'max time − delay.', 'Decide when to close.', 'delay 5: W = 8 at 15 s', 'Max time', 'W', 'Emit.'],
      ['Emit & drop', 'Close windows W passes.', 'Final results.', 'drop clicks 10 and 16', 'W, state', 'Rows', 'Tune.'],
      ['Trade-off', 'Delay vs loss vs latency.', 'Choose delay.', '0 s: 4 lost · 10 s: 0 lost, 13 s wait', 'Sweep', 'Delay', 'Batch.'],
      ['Exactly-once', 'Checkpoint + idempotent sink.', 'Survive crashes.', 'append 18 rows vs upsert 16', 'Offsets', 'Correct sink', 'Store.']
    ],
    F: [
      { term: 'Event time', alias: ['event time', 'processing time', 'ingestion time', 'out of order'], def: 'When the event happened (versus when it is processed).', purpose: 'Correct time-based results.', how: 'Timestamp in the event.', example: 'Click 10: 6 s vs 21 s.', related: 'Watermark', deep: '<p>Processing-time windows are simpler but change with network delays and replays.</p>' },
      { term: 'Tumbling window', alias: ['tumbling window', 'fixed window', 'sliding window', 'hopping window', 'session window'], def: 'Fixed, non-overlapping intervals; sliding windows overlap; session windows end after a gap.', purpose: 'Group events.', how: 'start = ⌊t/size⌋·size.', example: '[0, 10), [10, 20), [20, 30).', related: 'Window state', deep: '<p>Sliding windows put each event in size/slide windows.</p>' },
      { term: 'Watermark', alias: ['watermark', 'withwatermark', 'allowed lateness', 'late data'], def: 'A moving threshold: no events older than W are expected.', purpose: 'Close windows and bound state.', how: 'max event time − delay.', example: 'Delay 5 s.', related: 'Event time', deep: '<p>Flink generates watermarks per source partition and takes the minimum.</p>' },
      { term: 'Window state', alias: ['state', 'state store', 'keyed state', 'rocksdb'], def: 'Partial aggregates kept until windows close.', purpose: 'Incremental results.', how: 'Local store, checkpointed.', example: 'Two open windows.', related: 'Checkpoint', deep: '<p>Without a watermark, state grows forever.</p>' },
      { term: 'Micro-batch', alias: ['micro-batch', 'micro batch', 'trigger', 'continuous processing'], def: 'Process the stream as a series of small batches.', purpose: 'Reuse batch engine, simple recovery.', how: 'Trigger every T.', example: '7 batches of 5 s.', related: 'Checkpoint', deep: '<p>Flink processes record by record; Spark’s default is micro-batch.</p>' },
      { term: 'Checkpoint', alias: ['checkpoint', 'offset', 'commit log', 'write-ahead log'], def: 'Saved source offsets and state for recovery.', purpose: 'Resume after failure.', how: 'Write per batch / periodically.', example: 'Replay batch 3.', related: 'Exactly-once', deep: '<p>Flink uses distributed snapshots (barriers) to checkpoint consistently.</p>' },
      { term: 'Exactly-once', alias: ['exactly-once', 'exactly once', 'at-least-once', 'at-most-once', 'idempotent sink'], def: 'Each event affects the results once, even with failures.', purpose: 'Correct counts.', how: 'Replay + idempotent/transactional sink.', example: '16 not 18 rows.', related: 'Checkpoint', deep: '<p>At-least-once may duplicate; at-most-once may lose.</p>' }
    ],
    G: function () {
      const S = VCS.strm, r = S.watermark(S.EV, 10, 5), r0 = S.watermark(S.EV, 10, 0), r10 = S.watermark(S.EV, 10, 10), B = S.microBatches(S.EV, 5), ap = S.recovery(B, 3, 'append'), id = S.recovery(B, 3, 'idempotent');
      const truth = S.countBy(S.EV, 'et', 10), proc = S.countBy(S.EV, 'pt', 10), l7 = r.log.find(l => l.id === 7), l10 = r.log.find(l => l.id === 10);
      return {
        intro: '16 clicks with (event time, arrival time). Tumbling windows of 10 s, watermark delay 5 s.',
        steps: [
          ['Event time vs arrival time', `<div class="calc">event-time counts: ${truth.map(([s, n]) => `[${s}, ${s + 10}) ${n}`).join(' · ')}<br>arrival-time counts: ${proc.map(([s, n]) => `[${s}, ${s + 10}) ${n}`).join(' · ')}</div>`],
          ['Click 7 (happened 9 s, arrives 15 s)', `<div class="calc">W before = 13 − 5 = ${l7.wm}; window [0, 10) end 10 > 8 → <span class="hl">accepted</span></div>`],
          ['Click 10 (happened 6 s, arrives 21 s)', `<div class="calc">W = 18 − 5 = 13 ≥ 10 → window already closed → <span class="hl">dropped</span></div>`],
          ['Emitted windows', `<div class="calc">${r.W.map(w => w.done ? `[${w.s}, ${w.e}) = ${w.n} at ${w.at} s` : `[${w.s}, ${w.e}) = ${w.n} still open`).join(' · ')}; dropped clicks ${r.dropped.join(', ')}; mean latency ${r.avgLatency} s</div>`],
          ['Other delays', `<div class="calc">0 s: drop ${r0.dropped.length}, latency ${r0.avgLatency} s · 10 s: drop ${r10.dropped.length}, latency ${r10.avgLatency} s</div>`],
          ['Crash after batch 3', `<div class="calc">${B.length} micro-batches of 5 s; batch 3 replayed → append sink ${ap.total} rows (${ap.dup} duplicates), idempotent sink <span class="hl">${id.total}</span></div>`]
        ],
        result: `<p>A 5 s watermark keeps ${r.W.filter(w => w.done).map(w => w.n).join(' and ')} clicks in the closed windows (truth 6 and 6), drops 2 very late clicks and emits about ${r.avgLatency} s after each window ends.</p>`,
        interpret: 'The watermark delay is a business choice: how late may data be, and how stale may results be?',
        tryit: ['Max event time 40 s, delay 15 s. Is the window [20, 30) closed?', '<div class="calc">W = 25 &lt; 30 → <span class="hl">still open</span></div>'],
        verify: { truth: truth.map(x => x[1]), proc: proc.map(x => x[1]), w5: r.W.map(w => [w.n, w.at || 0]), drop5: r.dropped, drop0: r0.dropped.length, drop10: r10.dropped.length, lat: [r0.avgLatency, r.avgLatency, r10.avgLatency], batches: B.map(b => b.ids.length), ap: ap.total, id: id.total, wm7: l7.wm, wm10: l10.wm }
      };
    },
    H: {
      tables: [
        { title: 'Watermark delay trade-off (10 s windows)', head: ['Delay', 'Clicks dropped', 'Mean latency', 'Windows emitted'], rows: [['0 s', '4', '2.5 s', '2'], ['5 s', '2', '7.5 s', '2'], ['10 s', '0', '13 s', '1']] },
        { title: 'Window types', head: ['Type', 'Overlap', 'Example use'], rows: [['Tumbling', 'None', 'Clicks per minute'], ['Sliding', 'Yes (size/slide windows per event)', 'Moving 5-minute average every minute'], ['Session', 'Gap-based, variable length', 'User visit length']] },
        { title: 'Delivery guarantees', head: ['Guarantee', 'Failure effect', 'Needs'], rows: [['At-most-once', 'Lose events', 'Commit before processing'], ['At-least-once', 'Duplicates', 'Replay'], ['Exactly-once', 'Neither', 'Replay + idempotent/transactional sink']] }
      ],
      choose: { options: ['Tumbling window', 'Sliding window', 'Session window', 'No window (running total)'], questions: [['Clicks per minute dashboard', [3, 1, 0, 0], [1, 0, 0, 0], 'Fixed buckets.'], ['Alert if the last 5 minutes’ errors exceed a threshold, checked every 30 s', [1, 3, 0, 0], [0, 1, 0, 0], 'Overlapping.'], ['How long each visitor stays before going idle', [0, 0, 3, 0], [0, 0, 1, 0], 'Gap-based.'], ['Lifetime purchases per customer', [0, 0, 0, 3], [0, 0, 0, 1], 'No window.']] }
    },
    I: {
      adv: [['Low latency', 'Seconds, not hours.'], ['Event-time correctness', 'Order-independent results.'], ['Bounded state', 'Watermarks free memory.'], ['Fault tolerance', 'Checkpoints and replay.']],
      dis: [['Complexity', 'Time, state and failure semantics.'], ['Late data trade-off', 'Loss versus delay.'], ['Harder testing', 'Non-deterministic arrival.']],
      lim: [['Watermark is a heuristic', 'Very late data still lost.'], ['Exactly-once needs sink support', 'Not every system can upsert.'], ['State size', 'Long windows, many keys.']],
      apps: [['Fraud detection', ''], ['Live dashboards', ''], ['IoT monitoring', ''], ['Real-time ML features', '']]
    },
    J: {
      defs: [['Event time', `The time an event ${kw('happened')}, carried in the event.`], ['Watermark', `Threshold ${kw('max event time − delay')} after which windows are finalised.`], ['Exactly-once', `Each event affects results ${kw('once')} despite failures.`]],
      two: [['Why use event time rather than processing time?', '<p>Results do not depend on delays or replays.</p>'], ['What does a watermark control?', '<p>When windows close and state is freed; late data handling.</p>'], ['Why is an idempotent sink needed for exactly-once?', '<p>Replayed batches must not duplicate output.</p>']],
      five: [['Assign events to tumbling and sliding windows.', '<p>Formulas and example.</p>'], ['Explain watermark delay trade-offs.', '<p>Loss, latency, state.</p>']],
      ten: [['Explain windowed stream processing with event time, watermarks, late data, state and exactly-once delivery, with a worked example.', '<p>Full answer.</p>']],
      numerical: [['Tumbling size 10: window of an event at 27 s?', '<div class="calc"><span class="hl">[20, 30)</span></div>'], ['Sliding size 10 slide 5: windows containing 13 s?', '<div class="calc"><span class="hl">[5, 15) and [10, 20)</span></div>'], ['Max event time 18, delay 5: watermark?', '<div class="calc"><span class="hl">13</span></div>']],
      marks: '<ul class="mb-0"><li>Time and windows: 3.</li><li>Watermarks: 4.</li><li>Fault tolerance: 3.</li></ul>',
      keywords: ['event time', 'processing time', 'out of order', 'tumbling', 'sliding', 'session', 'watermark', 'late data', 'state', 'micro-batch', 'trigger', 'checkpoint', 'offset', 'exactly-once', 'idempotent sink']
    },
    K: [
      { t: 'mcq', q: 'Why do event-time windows give different counts from processing-time windows?', o: ['Events arrive late and out of order', 'Event time is less precise', 'Processing time is always earlier', 'Windows have different sizes'], a: 0, why: 'Delays move arrivals.', no: [null, 'No.', 'It is later.', 'Same size.'] },
      { t: 'num', q: 'Max event time seen is 29 s and the delay is 5 s. What is the watermark?', a: 24, tol: 0.001, why: '29 − 5.' },
      { t: 'tf', q: 'True or false: a larger watermark delay drops fewer late events but emits results later.', a: true, why: 'Trade-off.' },
      { t: 'tf', q: 'True or false: an append-only sink gives exactly-once results when a batch is replayed.', a: false, why: 'Duplicates.' },
      { t: 'fill', q: 'Windows that close after a gap of inactivity are ____ windows.', a: ['session'], why: 'Session windows.' },
      { t: 'num', q: 'With sliding windows of size 10 s and slide 2 s, how many windows contain each event?', a: 5, tol: 0.001, why: '10 / 2.' },
      { t: 'mcq', q: 'What does a checkpoint store?', o: ['Source offsets and operator state', 'Only the output rows', 'The schema', 'The cluster size'], a: 0, why: 'For recovery.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'match', q: 'Match the guarantee.', o: [['At-most-once', 'May lose events'], ['At-least-once', 'May duplicate'], ['Exactly-once', 'Neither'], ['Idempotent sink', 'Repeating a write is harmless']], why: 'Terms.' },
      { t: 'scn', q: 'Without a watermark, a streaming aggregation’s memory grows every day. Why?', o: ['Windows never finalise, so their state is never freed', 'Kafka retains too much', 'The sink is slow', 'Too many partitions'], a: 0, why: 'Bounded state needs W.', no: [null, 'Separate.', 'No.', 'No.'] },
      { t: 'order', q: 'Order event handling.', o: ['Read event from the source', 'Assign to windows by event time', 'Update window state', 'Advance the watermark', 'Emit windows the watermark has passed'], why: 'Pipeline.' }
    ],
    L: { scenario: 'Explain how a streaming engine counts events per window correctly.', model: '<p>“Each event has an event time and an arrival time; network delays reorder them, so grouping by arrival distorts counts — 16 clicks are 6 / 6 / 4 per 10-second window by event time but 4 / 5 / 5 / 2 by arrival. The engine assigns events to tumbling, sliding or session windows by event time and keeps partial counts in state. A watermark, max event time minus a delay, says when a window can be finalised: with 5 s, the first window closes at 17 s with 5 clicks and two very late clicks are dropped; 0 s loses four and 10 s loses none but waits 13 s. Checkpointed offsets let a failed batch be replayed, and an idempotent or transactional sink stops the replay duplicating rows, giving exactly-once results.”</p>', checklist: ['Event vs processing time', 'Window types', 'Watermark formula', 'Late data', 'Trade-off', 'Checkpoints and sinks'] },
    M: {
      myths: [['Arrival order is event order.', 'Delays reorder events.', ''], ['Watermarks guarantee no late data.', 'They are a heuristic.', ''], ['Exactly-once means each event is processed once internally.', 'It means results reflect each event once.', ''], ['Bigger delay is always safer.', 'More latency and state.', ''], ['Micro-batch cannot be exactly-once.', 'With replay and idempotent sinks it can.', '']],
      sheet: { def: 'Continuous computation over unbounded, out-of-order events.', flow: 'source → windows (event time) → state → watermark → emit → idempotent sink', points: ['Tumbling: ⌊t/size⌋·size.', 'Sliding: size/slide windows per event.', 'Session: gap-based.', 'W = max time − delay.', 'Late if window end ≤ W.', 'Exactly-once = replay + idempotent sink.'], keywords: ['event time', 'watermark', 'state', 'checkpoint', 'exactly-once'] }
    }
  });
})();
