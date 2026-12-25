/* VisualCS content — big data analytics foundations: the five Vs, why scale is hard (storing, moving and scanning petabytes), scaling up vs scaling out, the stack of storage and processing technologies, the four kinds of analytics (descriptive, diagnostic, predictive, prescriptive), and cloud deployment models (sections A–M). Simulation: js/viz/big-data-analytics-foundations.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('big-data-analytics-foundations', {
    tagline: 'Data is “big” when one machine can no longer store, move or scan it in time. Copying a petabyte over a 10 Gb/s link takes over nine days even at full speed, so big data systems <b>scale out</b> and move the computation to the data. Analytics then climbs from <b>descriptive</b> (what happened) to <b>prescriptive</b> (what to do).',
    A: {
      what: '<p><b>Big data</b> describes data sets whose <b>volume</b> (size), <b>velocity</b> (speed of arrival), <b>variety</b> (structured tables, semi-structured JSON and logs, unstructured text, images and video), <b>veracity</b> (trustworthiness) and <b>value</b> outgrow traditional tools. The difficulty is physical. At 10 Gb/s, moving 1 TB takes 800 seconds at best and a petabyte more than nine days; scanning a billion 1 KB records at 1000 records per second takes eleven and a half CPU-days. Storing a petabyte with three replicas needs three thousand 1 TB disks. So instead of <b>scaling up</b> (a bigger single machine, which hits hard limits and costs grow faster than capacity), big data systems <b>scale out</b> over clusters of commodity machines, split the data, and send the computation to where the data lives.</p><p>A typical stack collects data from sensors, logs, clicks and transactions as <b>event streams</b> or files; <b>stores</b> it in distributed file systems (HDFS) for unstructured data, NoSQL stores (HBase, Cassandra) and columnar warehouses for structured data, graph databases for highly connected data and search indexes for text; <b>processes</b> it in batch (MapReduce, Spark) or as streams; and <b>analyses</b> it. Analytics grows in value and difficulty: <b>descriptive</b> analytics (reports, dashboards, OLAP) says what happened and gives hindsight; <b>diagnostic</b> analytics (drill-down, correlation) says why; <b>predictive</b> analytics (regression, machine learning) forecasts what will happen and gives foresight, much used in marketing; and <b>prescriptive</b> analytics (optimisation, simulation) recommends what to do and sits at the optimisation end of the scale. Clusters are often rented from a <b>cloud</b>: <b>public</b> (shared, run by a provider, such as Google Drive or S3), <b>private</b> (one organisation), <b>hybrid</b> (both) or <b>community</b> (several organisations with shared concerns).</p>',
      why: 'Every later topic, from columnar storage to distributed machine learning, exists because of the arithmetic in this one. Knowing which V is the problem tells you which technology to reach for.',
      problem: 'Store, move, process and learn from data too large, fast or messy for one machine, and turn it into decisions.',
      where: 'Click-stream analysis, fraud detection on card transactions, telecom churn prediction, sensor and IoT platforms, genomics, recommendation systems, scientific instruments.',
      happens: 'Collect (events, files) → store (HDFS, NoSQL, columnar, graph, search index) → process (batch or stream) → analyse (descriptive → prescriptive) → visualise and act.',
      model: '<b>A national census:</b> one clerk cannot count every form, so forms stay in district offices (data locality), each district counts its own (scale out), and only the totals travel to the capital. The first report says how many people live where (descriptive); later analysis explains migration (diagnostic), forecasts school demand (predictive) and recommends where to build schools (prescriptive).',
      outcomes: ['Explain the five Vs.', 'Compute transfer, scan and storage figures.', 'Contrast scaling up and scaling out.', 'Map storage technologies to data kinds.', 'Classify analytics as descriptive, diagnostic, predictive or prescriptive.', 'Distinguish cloud deployment models.']
    },
    B: {
      title: 'Why the team stopped copying the data',
      story: 'A telecom company wanted to predict which customers would leave. Its call-detail records were 1 PB, kept on a storage cluster. The first plan was to copy them to a powerful analytics server. At 10 Gb/s the copy alone would take 10¹⁵ × 8 / 10¹⁰ = 800 000 seconds, more than nine days, and the server could scan only about 1000 records a second. Instead the team ran Spark on the storage cluster itself, so each node processed its own blocks and only small aggregates crossed the network. Their first dashboard showed churn by region (descriptive). Drilling down showed that dropped calls explained most of it (diagnostic). A model trained on usage features then flagged customers likely to leave next month (predictive), and an optimiser chose which retention offers to send within a budget (prescriptive).',
      life: [['🗳️', 'Census counting', 'Scale out.'], ['🚚', 'Moving house', 'Transfer is slow.'], ['🏭', 'Bigger factory vs more factories', 'Up vs out.'], ['🔭', 'Rear-view mirror vs satnav', 'Descriptive vs prescriptive.'], ['☁️', 'Renting vs owning', 'Cloud models.']],
      tech: [['HDFS / S3', 'Distributed storage', ''], ['Spark / MapReduce', 'Batch processing', ''], ['Kafka / Flink', 'Streams', ''], ['Databricks, EMR', 'Managed clusters', '']],
      map: [['District office', 'Data node', ''], ['District count', 'Map task', ''], ['National total', 'Reduce / aggregate', ''], ['Census report', 'Descriptive analytics', ''], ['School plan', 'Prescriptive analytics', '']],
      reality: 'Real links rarely reach full speed: protocol overheads, disks and contention often cut effective throughput to a fraction, so actual copies take several times longer than the ideal figure.'
    },
    C: {
      intro: 'Back-of-envelope arithmetic decides the architecture.',
      math: `<div class="formula">transfer time = bytes × 8 / (link bits per second × efficiency)</div>
        <div class="formula">scan time = records / (records per second per machine × machines) &nbsp;·&nbsp; machines = ⌈bytes × replication / capacity⌉</div>
        <div class="formula">descriptive → diagnostic → predictive → prescriptive: rising value and difficulty</div>`,
      diagram: {
        w: 1100, h: 200, title: 'A big data stack', desc: 'From collection to decisions.',
        nodes: [['c', 10, 70, 180, 60, 'Collect', 'events, logs, files', 'blue'], ['s', 230, 70, 200, 60, 'Store', 'HDFS, NoSQL, columnar', 'purple'], ['p', 470, 70, 200, 60, 'Process', 'batch or stream', 'amber'], ['a', 710, 70, 180, 60, 'Analyse', 'describe → prescribe', 'green'], ['v', 930, 70, 160, 60, 'Act', 'dashboards, models', 'red']],
        edges: [['c', 's', ''], ['s', 'p', ''], ['p', 'a', ''], ['a', 'v', '']]
      },
      legend: [['purple', 'Storage layer'], ['amber', 'Processing'], ['green', 'Analytics']]
    },
    D: {
      intro: 'See the five Vs, compute how long it takes to move and scan data at different sizes, compare scaling up with scaling out, place analytics on the value–difficulty scale and match cloud models to examples. The sliders set the data size and the number of machines.',
      whatif: 'With 100 machines scanning in parallel, how long does the billion-record scan take?',
      reality: 'Shipping disks by courier is still used for multi-petabyte migrations because it beats the network.'
    },
    E: [
      ['Five Vs', 'Volume, velocity, variety, veracity, value.', 'What makes data big.', 'PB, events/s, JSON', 'Data', 'Challenge', 'Arithmetic.'],
      ['Why it is hard', 'Store, move, scan.', 'Physics of scale.', '1 PB at 10 Gb/s', 'Bytes, links', 'Days', 'Scale out.'],
      ['Scale up vs out', 'Bigger box vs more boxes.', 'Architecture.', 'Move compute to data', 'Machines', 'Speed-up', 'Stack.'],
      ['The stack', 'Collect, store, process, analyse.', 'Technologies.', 'HDFS, HBase, Spark', 'Data kinds', 'Tools', 'Analytics.'],
      ['Analytics types', 'Descriptive to prescriptive.', 'Value scale.', 'What happened → what to do', 'Questions', 'Type', 'Cloud.'],
      ['Cloud models', 'Public, private, hybrid, community.', 'Where clusters run.', 'Google Drive', 'Needs', 'Model', 'Done.']
    ],
    F: [
      { term: 'Big data', alias: ['big data', 'five vs', '5 vs', 'volume', 'velocity', 'variety', 'veracity', 'value'], def: 'Data whose volume, velocity, variety (and veracity, value) exceed what traditional single-machine tools can handle.', purpose: 'Name the challenge.', how: 'Identify which V dominates.', example: 'Billions of call records per month.', related: 'Scale out', deep: '<p>Some authors add variability, visualisation and validity to reach seven or eight Vs.</p>' },
      { term: 'Scaling up vs scaling out', alias: ['scale up', 'scale out', 'vertical scaling', 'horizontal scaling', 'commodity hardware'], def: 'Scaling up buys a bigger machine; scaling out adds more machines.', purpose: 'Choose an architecture.', how: 'Partition data and work across a cluster.', example: '100 commodity nodes instead of one large server.', related: 'Data locality', deep: '<p>Scaling up hits limits in memory, I/O and cost; scaling out needs fault tolerance because something is always failing.</p>' },
      { term: 'Data locality', alias: ['data locality', 'move computation to data', 'locality'], def: 'Running computation on the nodes that hold the data instead of moving the data.', purpose: 'Avoid network bottlenecks.', how: 'Schedulers place tasks near blocks.', example: 'Spark tasks run on HDFS block holders.', related: 'HDFS', deep: '<p>Code is kilobytes; data is terabytes.</p>' },
      { term: 'Descriptive and diagnostic analytics', alias: ['descriptive analytics', 'diagnostic analytics', 'business intelligence', 'olap', 'dashboard', 'hindsight', 'insight'], def: 'Descriptive: what happened (reports, dashboards). Diagnostic: why it happened (drill-down, correlation).', purpose: 'Understand the past.', how: 'Aggregates, visualisation, root-cause analysis.', example: 'Churn by region; dropped calls explain it.', related: 'Predictive analytics', deep: '<p>Descriptive analytics sits at the information end of the analytics scale.</p>' },
      { term: 'Predictive and prescriptive analytics', alias: ['predictive analytics', 'prescriptive analytics', 'foresight', 'optimisation', 'optimization', 'forecasting'], def: 'Predictive: what will happen (models). Prescriptive: what should we do (optimisation).', purpose: 'Act on the future.', how: 'Machine learning; optimisation and simulation.', example: 'Predict churners; choose retention offers within budget.', related: 'Descriptive analytics', deep: '<p>Prescriptive analytics sits at the optimisation end and is the hardest and most valuable.</p>' },
      { term: 'Cloud deployment models', alias: ['public cloud', 'private cloud', 'hybrid cloud', 'community cloud', 'cloud'], def: 'Public (shared provider), private (one organisation), hybrid (both), community (several organisations with common needs).', purpose: 'Decide where clusters run.', how: 'Trade cost, control and compliance.', example: 'Google Drive is a public cloud service.', related: 'Scale out', deep: '<p>Elastic clusters can grow for a job and shrink afterwards, so you pay only for use.</p>' },
      { term: 'Event stream', alias: ['event stream', 'events', 'stream', 'batch', 'batch processing', 'stream processing'], def: 'A continuous sequence of records (events) produced by sensors, apps and logs.', purpose: 'Handle velocity.', how: 'Ingest with a bus or queue; process in batches or continuously.', example: 'Card swipes at 400 000 events per second.', related: 'Kafka', deep: '<p>Batch trades latency for throughput; streaming answers within seconds.</p>' }
    ],
    G: function () {
      const B = VCS.bda, t1 = B.transfer(1e12, 10), tp = B.transfer(1e15, 10) / 86400, tpe = B.transfer(1e15, 10, 0.25) / 86400, s1 = B.scan(1e9, 1000) / 86400, s100 = B.scan(1e9, 1000, 100) / 3600, m = B.machines(1e15, 1e12, 3);
      return {
        intro: 'A 10 Gb/s link, machines that scan 1000 records per second, and 1 TB disks.',
        steps: [
          ['Move 1 TB', `<div class="calc">10¹² × 8 / 10¹⁰ = ${t1} s ≈ ${(t1 / 60).toFixed(1)} min</div>`],
          ['Move 1 PB', `<div class="calc">${tp.toFixed(2)} days at full speed; ${tpe.toFixed(1)} days at 25 % efficiency</div>`],
          ['Scan 10⁹ records on one machine', `<div class="calc">10⁹ / 1000 = 10⁶ s = ${s1.toFixed(2)} days</div>`],
          ['Scan on 100 machines', `<div class="calc">${s100.toFixed(2)} hours</div>`],
          ['Store 1 PB with 3 replicas', `<div class="calc">⌈3 × 10¹⁵ / 10¹²⌉ = ${m} disks</div>`]
        ],
        result: `<p>Copying a petabyte takes ${tp.toFixed(1)} days even at full speed; scanning in place on 100 machines takes ${s100.toFixed(1)} hours.</p>`,
        interpret: 'The cheapest byte to move is the one you do not move: process data where it is stored.',
        tryit: ['How long to scan 10⁹ records on 1000 machines?', '<div class="calc">10⁹ / 10⁶ = <span class="hl">1000 s</span></div>'],
        verify: { t1, tp: Math.round(tp * 100) / 100, tpe: Math.round(tpe * 10) / 10, s1: Math.round(s1 * 100) / 100, s100: Math.round(s100 * 100) / 100, m }
      };
    },
    H: {
      tables: [
        { title: 'The analytics scale', head: ['Type', 'Question', 'Tools', 'Gives'], rows: VCS.bda.ANALYTICS },
        { title: 'Cloud deployment models', head: ['Model', 'Who uses it', 'Example'], rows: VCS.bda.CLOUDS },
        { title: 'Where to store what', head: ['Data', 'Store'], rows: [['Unstructured files, logs', 'Distributed file system (HDFS, S3)'], ['Wide structured tables, analytics', 'Columnar store'], ['Key lookups at scale', 'Key-value / column-family (HBase, Cassandra)'], ['Highly connected data', 'Graph database'], ['Full-text search', 'Search index (Solr, Elasticsearch)']] }
      ],
      choose: { options: ['Descriptive', 'Predictive', 'Prescriptive'], questions: [['Monthly sales dashboard by region', [3, 0, 0], [1, 0, 0], 'What happened.'], ['Which customers will leave next month?', [0, 3, 1], [0, 1, 0], 'What will happen.'], ['Which offers to send, within a budget, to keep the most customers?', [0, 1, 3], [0, 0, 1], 'What to do: optimisation.']] }
    },
    I: {
      adv: [['Scales almost linearly', 'Add commodity nodes.'], ['Data locality', 'Little data movement.'], ['Elastic cloud capacity', 'Pay for use.'], ['Richer decisions', 'Up the analytics scale.']],
      dis: [['Operational complexity', 'Many moving parts.'], ['Failures are routine', 'Need fault tolerance.'], ['Data quality', 'Veracity problems grow with volume.']],
      lim: [['Network still limits', 'Shuffles are costly.'], ['Not every algorithm parallelises', 'Some are inherently serial.'], ['Privacy and governance', 'More data, more risk.']],
      apps: [['Churn prediction', ''], ['Fraud detection', ''], ['Recommendations', ''], ['Sensor analytics', '']]
    },
    J: {
      defs: [['Big data', `Data whose ${kw('volume, velocity or variety')} exceed single-machine tools.`], ['Scale out', `Add ${kw('more machines')} rather than a bigger one.`], ['Prescriptive analytics', `Recommends ${kw('what to do')}, usually by optimisation.`]],
      two: [['Name the five Vs.', '<p>Volume, velocity, variety, veracity, value.</p>'], ['Why move computation to data?', `<p>Moving ${kw('terabytes')} over the network is slow; code is small.</p>`], ['Give an example of a public cloud service.', '<p>Google Drive, Amazon S3.</p>']],
      five: [['Compute the time to copy 1 PB over 10 Gb/s and comment.', '<p>800 000 s ≈ 9.3 days at full speed: process in place instead.</p>'], ['Explain the four types of analytics with examples.', '<p>Descriptive, diagnostic, predictive, prescriptive.</p>']],
      ten: [['Explain why big data needs new architectures, using calculations, and how analytics progresses from descriptive to prescriptive.', '<p>Full answer.</p>']],
      numerical: [['1 TB over 10 Gb/s?', '<div class="calc"><span class="hl">800 s</span></div>'], ['10⁹ records at 1000/s on one machine?', '<div class="calc"><span class="hl">11.57 days</span></div>'], ['1 PB × 3 replicas on 1 TB disks?', '<div class="calc"><span class="hl">3000</span></div>']],
      marks: '<ul class="mb-0"><li>Vs and difficulty: 3.</li><li>Calculations: 3.</li><li>Analytics types and cloud: 4.</li></ul>',
      keywords: ['big data', 'volume', 'velocity', 'variety', 'veracity', 'value', 'scale up', 'scale out', 'commodity hardware', 'data locality', 'event stream', 'batch', 'HDFS', 'NoSQL', 'descriptive', 'diagnostic', 'predictive', 'prescriptive', 'public cloud', 'private cloud', 'hybrid cloud', 'community cloud']
    },
    K: [
      { t: 'num', q: 'Seconds to copy 1 TB (10¹² bytes) over a 10 Gb/s link at full speed?', a: 800, tol: 0, why: '8 × 10¹² / 10¹⁰.' },
      { t: 'num', q: 'Disks of 1 TB needed for 1 PB with 3 replicas?', a: 3000, tol: 0, why: '3 × 1000.' },
      { t: 'mcq', q: 'Analytics that answers “why did it happen?” is…', o: ['Diagnostic', 'Descriptive', 'Predictive', 'Prescriptive'], a: 0, why: 'Root cause.', no: [null, 'What happened.', 'What will happen.', 'What to do.'] },
      { t: 'tf', q: 'True or false: Google Drive is an example of a public cloud.', a: true, why: 'Shared, provider-run.' },
      { t: 'tf', q: 'True or false: prescriptive analytics lies at the information end of the analytics scale.', a: false, why: 'Optimisation end; descriptive is the information end.' },
      { t: 'fill', q: 'Adding more commodity machines rather than buying a bigger one is called scaling ____.', a: ['out', 'horizontally'], why: 'Horizontal scaling.' },
      { t: 'match', q: 'Match the V to the example.', o: [['Volume', 'Petabytes of call records'], ['Velocity', '400 000 card swipes per second'], ['Variety', 'Tables, JSON, images and text together'], ['Veracity', 'Noisy, duplicated sensor readings']], why: 'Five Vs.' },
      { t: 'scn', q: 'A 1 PB data set sits on a storage cluster. Best way to analyse it?', o: ['Run the processing on the storage cluster (data locality)', 'Copy it to one big server', 'Email it in parts', 'Sample one row'], a: 0, why: 'Move compute to data.', no: [null, 'Days of copying and too slow to scan.', 'No.', 'Loses information.'] },
      { t: 'order', q: 'Order the analytics scale from least to most value.', o: ['Descriptive', 'Diagnostic', 'Predictive', 'Prescriptive'], why: 'Hindsight → insight → foresight → optimisation.' },
      { t: 'mcq', q: 'Which analytics gives a business foresight and is widely used in marketing?', o: ['Predictive', 'Descriptive', 'Diagnostic', 'None'], a: 0, why: 'Forecasts trends.', no: [null, 'Hindsight.', 'Why.', 'No.'] }
    ],
    L: { scenario: 'Explain why big data needs scale-out architectures and what analytics can do with it.', model: '<p>“Big data is defined by <b>volume</b>, <b>velocity</b>, <b>variety</b>, <b>veracity</b> and <b>value</b>. The arithmetic forces new designs: copying 1 PB over 10 Gb/s takes 800 000 s, over nine days, and one machine scanning 1000 records a second needs 11.6 days for a billion records. So systems <b>scale out</b> over commodity clusters and use <b>data locality</b>, running computation where the data is stored; 100 machines scan the billion records in under three hours. Data is collected as streams or files, stored in HDFS, NoSQL, columnar or graph stores, and processed in batch or streaming. Analytics then climbs a scale of value: <b>descriptive</b> (what happened, dashboards), <b>diagnostic</b> (why), <b>predictive</b> (what will happen, ML) and <b>prescriptive</b> (what to do, optimisation). Clusters are often rented from public, private, hybrid or community clouds.”</p>', checklist: ['Five Vs', 'Transfer/scan numbers', 'Scale out', 'Data locality', 'Stack', 'Four analytics types', 'Cloud models'] },
    M: {
      myths: [['Big data just means a lot of rows.', 'Velocity, variety and veracity matter too.', ''], ['A bigger server solves it.', 'Scaling up hits limits.', ''], ['Network copies are fast enough.', 'A PB takes days.', ''], ['Predictive analytics tells you what to do.', 'That is prescriptive.', ''], ['Cloud means public cloud.', 'Private, hybrid and community too.', '']],
      sheet: { def: 'Data too big, fast or varied for one machine.', flow: 'Vs → arithmetic → scale out → stack → analytics → cloud', points: ['Five Vs.', 'Transfer = bytes × 8 / bps.', 'Scan = records / (rate × machines).', 'Move compute to data.', 'Descriptive → prescriptive.', 'Public, private, hybrid, community.'], keywords: ['Vs', 'scale out', 'locality', 'analytics'], formula: 't = 8·bytes / bps' }
    }
  });
})();
