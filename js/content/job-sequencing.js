/* VisualCS content — Sequencing and scheduling: objectives (makespan, mean flow time, idle time, tardiness, number of tardy jobs, work-in-process), assumptions and notation; single-machine priority rules (FCFS, SPT, WSPT, EDD, slack) and what each optimises; the two-machine flow shop and Johnson's rule with Gantt charts and idle times; the three-machine extension and its validity condition; n jobs on m machines and the link to CPU scheduling (sections A–M). Simulation: js/viz/job-sequencing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('job-sequencing', {
    tagline: 'In which order should the jobs go through the machines? On one machine, <b>shortest processing time first</b> minimises the average time in the system, and <b>earliest due date first</b> minimises the worst lateness. On two machines in series, <b>Johnson’s rule</b> finds the order with the shortest total time: put short first-machine jobs early and short second-machine jobs late.',
    A: {
      what: '<p>A <b>sequencing problem</b> chooses the order in which n jobs are processed on one or more machines to optimise a measure. Common <b>objectives</b>:</p><ul><li><b>makespan</b>: total elapsed time to finish all jobs;</li><li><b>mean flow time</b>: average time a job spends in the system;</li><li><b>machine idle time</b>;</li><li><b>total tardiness</b> Σ max(0, C<sub>j</sub> − d<sub>j</sub>), <b>maximum lateness</b> and the <b>number of tardy jobs</b>;</li><li>average <b>work-in-process</b> (Σ C<sub>j</sub> / makespan).</li></ul><p>The usual <b>assumptions</b>: each machine does one job at a time, there is no pre-emption, processing times are known and independent of order, transfer times are negligible, all jobs are available at time 0, and machines do not break down.</p><p><b>Single machine</b>: the makespan is the same for every order (the sum of the times), but other measures depend on the order.</p><ul><li><b>SPT</b> (shortest processing time first) minimises the mean flow time, mean waiting time and average WIP.</li><li><b>WSPT</b> (smallest p/w first) minimises weighted flow time.</li><li><b>EDD</b> (earliest due date first) minimises the maximum lateness.</li><li><b>Slack</b> rules order by d − p (or remaining slack per operation).</li><li><b>FCFS</b> is fair but not optimal for any of these.</li></ul><p><b>Two machines in series</b> (every job goes M1 then M2): <b>Johnson’s rule</b> (1954) gives the minimum makespan. Repeatedly find the smallest remaining time. If it is on M1, place that job at the earliest free position. If it is on M2, place it at the latest free position. Remove the job and repeat. Short M1 jobs early let M2 start soon, and short M2 jobs late let it finish quickly.</p><p><b>Three machines</b>: if min A ≥ max B or min C ≥ max B (the middle machine is dominated), form fictitious machines G = A + B and H = B + C and apply Johnson’s rule. Otherwise the rule is only a heuristic. <b>n jobs on m machines</b> (flow and job shops) are NP-hard in general, so heuristics (CDS, NEH), branch and bound or metaheuristics are used. CPU scheduling (FCFS, SJF, priority, round robin) applies the same ideas to processes.</p>',
      why: 'Order matters. The same work done in a different sequence can finish hours earlier, keep customers waiting less, or meet more deadlines, without any extra machines or staff.',
      problem: 'Order jobs on one or more machines to minimise makespan, flow time, lateness or tardiness under standard assumptions.',
      where: 'Machine shops (lathe then grinder), print shops, chemical batch plants, repair workshops, hospital operating theatres, CPU and cloud job scheduling.',
      happens: 'Collect the processing times (and due dates and weights) → pick the objective → single machine: apply SPT / WSPT / EDD → two machines: Johnson’s rule → draw a Gantt chart → compute makespan, idle time and flow times.',
      model: '<b>Laundry with one washer and one dryer:</b> start with a load that washes quickly so the dryer gets busy early. Finish with a load that dries quickly so you are not waiting on a long last dry. That is Johnson’s rule.',
      outcomes: ['List sequencing objectives, assumptions and notation.', 'Apply SPT, WSPT, EDD and FCFS and know what each optimises.', 'Compute completion, flow time, lateness and tardiness.', 'Apply Johnson’s rule for two machines and draw the Gantt chart.', 'Extend Johnson’s rule to three machines when valid.', 'Recognise when heuristics are needed.']
    },
    B: {
      title: 'A workshop with a lathe and a grinder',
      story: 'A workshop must machine five components on a lathe and then grind them. Lathe times are 5, 1, 9, 3 and 10 hours, and grinding times 2, 6, 7, 8 and 4. In the order received, the grinder waits for long lathe jobs and the last component finishes late. Johnson’s rule picks the shortest time overall: J2 on the lathe (1 hour) goes first. Next, J1’s 2-hour grind goes last. Then J4 (lathe 3) goes second and J5 (grind 4) second-to-last, and J3 fills the middle. The order J2, J4, J3, J5, J1 finishes everything in 30 hours, the best of all 120 possible orders, while the worst takes 45. At the front desk, a repair shop with one technician uses SPT to cut the average customer wait, and EDD when promised dates matter most.',
      life: [['🧺', 'Washer and dryer', 'Johnson’s rule.'], ['🛒', 'Express checkout for few items', 'SPT.'], ['📅', 'Do the assignment due first', 'EDD.'], ['🏥', 'Operating theatre then recovery', 'Two-stage flow shop.'], ['💻', 'Shortest job first in a CPU', 'SJF scheduling.']],
      tech: [['Gantt charts (MS Project, Excel)', 'Visual schedules', ''], ['OR-Tools CP-SAT', 'Job-shop solvers', ''], ['ERP / MES scheduling modules', 'Shop-floor sequencing', ''], ['OS schedulers', 'CPU sequencing', '']],
      map: [['Loads', 'Jobs', ''], ['Washer, dryer', 'M1, M2', ''], ['Quick wash first', 'Small M1 time → early', ''], ['Quick dry last', 'Small M2 time → late', ''], ['All laundry done', 'Makespan', '']],
      reality: 'Real shops have set-up times that depend on the order, release dates, breakdowns and rush orders. Rules like Johnson’s are the starting point, and schedulers then adjust or use solvers.'
    },
    C: {
      intro: 'Measures and the Johnson procedure.',
      math: `<div class="formula">C<sub>j</sub> = completion · F<sub>j</sub> = C<sub>j</sub> − r<sub>j</sub> · L<sub>j</sub> = C<sub>j</sub> − d<sub>j</sub> · T<sub>j</sub> = max(0, L<sub>j</sub>) · mean flow = ΣC<sub>j</sub>/n · WIP = ΣC<sub>j</sub>/C<sub>max</sub></div>
        <div class="formula">SPT ⇒ min ΣC<sub>j</sub> &nbsp;·&nbsp; WSPT (p<sub>j</sub>/w<sub>j</sub> ↑) ⇒ min Σw<sub>j</sub>C<sub>j</sub> &nbsp;·&nbsp; EDD ⇒ min L<sub>max</sub></div>
        <div class="formula">Johnson: min{a<sub>i</sub>, b<sub>i</sub>} on M1 → front, on M2 → back &nbsp;·&nbsp; 3 machines: G = A + B, H = B + C if min A ≥ max B or min C ≥ max B</div>`,
      diagram: {
        w: 1100, h: 190, title: 'Johnson’s rule', desc: 'Fill the sequence from both ends.',
        nodes: [['t', 20, 70, 220, 60, 'Smallest remaining time', 'scan a_i and b_i', 'purple'], ['f', 320, 10, 240, 56, 'On M1 → place at front', 'move front pointer right', 'blue'], ['b', 320, 124, 240, 56, 'On M2 → place at back', 'move back pointer left', 'amber'], ['r', 640, 70, 200, 60, 'Remove the job', 'repeat until none', 'green'], ['g', 900, 70, 180, 60, 'Gantt chart', 'makespan, idle', 'red']],
        edges: [['t', 'f', ''], ['t', 'b', ''], ['f', 'r', ''], ['b', 'r', ''], ['r', 'g', 'done']]
      },
      legend: [['blue', 'Front of sequence'], ['amber', 'Back of sequence'], ['green', 'Loop'], ['red', 'Evaluate']]
    },
    D: {
      intro: 'Compare FCFS, SPT, WSPT and EDD on five single-machine jobs: watch the completion bars and the mean flow time, tardiness and tardy-job count change. Then build Johnson’s sequence pick by pick for five jobs on two machines and see the Gantt chart, idle time and makespan, against the best and worst of all 120 orders.',
      whatif: 'Which rule minimises the number of tardy jobs here? Can a different order beat EDD on that measure? (Moore’s algorithm does.)',
      reality: 'With three or more machines and no dominance condition, Johnson’s reduction is only a heuristic. Planners use NEH or constraint-programming solvers and check the gap to a lower bound.'
    },
    E: [
      ['Objectives & notation', 'C, F, L, T.', 'What to optimise.', 'makespan, mean flow', 'Jobs', 'Measures', 'Rules.'],
      ['Single machine: SPT', 'Shortest first.', 'Mean flow.', 'mean flow 13.0', 'p_j', 'Sequence', 'Weights.'],
      ['WSPT & EDD', 'p/w and due dates.', 'Weighted flow, lateness.', 'EDD tardiness 6', 'w_j, d_j', 'Sequences', 'Two machines.'],
      ['Johnson’s rule', 'Front / back placement.', '2-machine flow shop.', 'J2 J4 J3 J5 J1', 'a_i, b_i', 'Sequence', 'Gantt.'],
      ['Gantt chart & idle', 'Start = max(free, previous).', 'Makespan.', 'makespan 30 = best of 120', 'Sequence', 'Schedule', 'Extend.'],
      ['Three machines', 'G = A + B, H = B + C.', 'Reduction.', 'makespan 51', 'A, B, C', 'Sequence', 'Done.']
    ],
    F: [
      { term: 'Sequencing problem', alias: ['sequencing', 'scheduling', 'job sequencing', 'machine scheduling', 'flow shop', 'job shop'], def: 'Choosing the order of jobs on machines to optimise a performance measure.', purpose: 'Better use of fixed capacity.', how: 'Priority rules, Johnson’s rule, heuristics, solvers.', example: '5 jobs on a lathe then a grinder.', related: 'CPU scheduling', deep: '<p>Flow shop: all jobs follow the same machine order; job shop: each has its own route.</p>' },
      { term: 'Makespan', alias: ['makespan', 'total elapsed time', 'c_max', 'completion time', 'total completion time'], def: 'Time from the start of the first job to the end of the last.', purpose: 'Throughput objective.', how: 'Finish time of the last job on the last machine.', example: 'Johnson sequence: 30 hours.', related: 'Critical path', deep: '<p>On a single machine it is order-independent; on several machines it depends on idle time.</p>' },
      { term: 'Flow time, lateness, tardiness', alias: ['flow time', 'mean flow time', 'lateness', 'tardiness', 'tardy jobs', 'waiting time', 'work in process', 'wip'], def: 'Time in system; completion minus due date; positive lateness.', purpose: 'Customer-oriented measures.', how: 'F = C − r, L = C − d, T = max(0, L).', example: 'EDD: total tardiness 6, 2 tardy jobs.', related: 'Queueing', deep: '<p>Average WIP = ΣC_j / makespan (Little’s law).</p>' },
      { term: 'SPT rule', alias: ['spt', 'shortest processing time', 'sjf', 'shortest job first', 'wspt', 'weighted shortest processing time', 'smith rule'], def: 'Process the shortest jobs first (WSPT: smallest p/w first).', purpose: 'Minimise mean (weighted) flow time.', how: 'Sort by p (or p/w).', example: 'Mean flow 13.0 vs 15.4 for FCFS.', related: 'CPU scheduling', deep: '<p>Proof by adjacent interchange: swapping a longer job ahead of a shorter one never helps.</p>' },
      { term: 'EDD rule', alias: ['edd', 'earliest due date', 'due date', 'maximum lateness', 'slack', 'critical ratio rule', 'moore algorithm'], def: 'Process jobs in order of due date.', purpose: 'Minimise maximum lateness.', how: 'Sort by d.', example: 'Order B, A, D, C, E.', related: 'Real-time systems', deep: '<p>Moore–Hodgson minimises the number of tardy jobs by removing the longest job from the first late prefix.</p>' },
      { term: 'Johnson’s rule', alias: ['johnson', 'johnsons rule', 'johnson rule', 'johnson algorithm', 'two machine', 'n jobs 2 machines'], def: 'Optimal makespan sequence for n jobs on two machines in series.', purpose: 'Minimise makespan.', how: 'Smallest time: M1 → front, M2 → back; repeat.', example: 'J2, J4, J3, J5, J1 → 30.', related: 'Flow shop', deep: '<p>Johnson (1954); ties can be broken either way, so several optimal sequences may exist.</p>' },
      { term: 'Three-machine extension', alias: ['three machine', 'n jobs 3 machines', 'fictitious machines', 'dominance condition', 'cds heuristic', 'neh'], def: 'Reduce to two fictitious machines G = A + B, H = B + C.', purpose: 'Apply Johnson to 3 machines.', how: 'Valid when min A ≥ max B or min C ≥ max B.', example: 'min A = 6 ≥ max B = 6 → valid; makespan 51.', related: 'Heuristics', deep: '<p>Otherwise heuristics (CDS, NEH) or branch and bound are used.</p>' }
    ],
    G: function () {
      const A = VCS.aor, D = A.DATA, rules = ['FCFS', 'SPT', 'WSPT', 'EDD'].map(r => A.singleMachine(D.single, r)), j = D.johnson, jo = A.johnson(j.a, j.b), bf = A.bruteFlow([j.a, j.b]), j3 = A.johnson3(D.johnson3.A, D.johnson3.B, D.johnson3.C), bf3 = A.bruteFlow([D.johnson3.A, D.johnson3.B, D.johnson3.C]), nm = i => j.names[i];
      return {
        intro: 'Single machine jobs A–E (p = 6, 2, 8, 3, 9; due 8, 6, 18, 15, 23; weights 1, 2, 1, 3, 2). Two machines: J1–J5 with a = (5, 1, 9, 3, 10), b = (2, 6, 7, 8, 4).',
        steps: [
          ['Single-machine rules', `<div class="calc">${rules.map(r => `${r.rule}: ${r.seq.join('')} · mean flow ${r.meanFlow.toFixed(1)} · Σw·C ${r.weightedFlow} · tardiness ${r.totalTard} · L_max ${r.maxLate} · tardy ${r.tardy}`).join('<br>')}</div>`],
          ['Johnson picks', `<div class="calc">${jo.log.map(l => `min = ${l.v} (${nm(l.job)} on M${l.m}) → ${l.m === 1 ? 'front' : 'back'}: [${l.left.map(nm).join(' ')} … ${l.right.map(nm).join(' ')}]`).join('<br>')}</div>`],
          ['Sequence', `<div class="calc"><span class="hl">${jo.seq.map(nm).join(' → ')}</span></div>`],
          ['Gantt chart', `<div class="calc">M1: ${jo.sched[0].map(s => `${nm(s.j)} ${s.s}–${s.e}`).join(', ')}<br>M2: ${jo.sched[1].map(s => `${nm(s.j)} ${s.s}–${s.e}`).join(', ')}</div>`],
          ['Makespan and idle', `<div class="calc">makespan <span class="hl">${jo.makespan}</span> · idle M1 ${jo.idle[0]}, M2 ${jo.idle[1]} · all ${bf.cnt} orders: best ${bf.best}, worst ${bf.worst}</div>`],
          ['Three machines', `<div class="calc">min A = ${Math.min(...D.johnson3.A)} ≥ max B = ${Math.max(...D.johnson3.B)} → valid · G = A + B = (${j3.G.join(', ')}), H = B + C = (${j3.H.join(', ')})<br>sequence ${j3.seq.map(i => D.johnson3.names[i]).join(' → ')} · makespan <span class="hl">${j3.makespan}</span> (best of ${bf3.cnt}: ${bf3.best})</div>`]
        ],
        result: `<p>SPT gives the lowest mean flow time (${rules[1].meanFlow}), WSPT the lowest weighted flow (${rules[2].weightedFlow}), and EDD the lowest total tardiness (${rules[3].totalTard}) with only ${rules[3].tardy} tardy jobs. Johnson’s order finishes in ${jo.makespan} hours, equal to the best of all ${bf.cnt} orders. The three-machine reduction gives ${j3.makespan}, also optimal.</p>`,
        interpret: 'Each rule optimises its own measure, so choose the rule from the business goal. Johnson’s rule keeps the second machine busy: a short first job starts it early, and a short last job ends it quickly.',
        tryit: ['Two jobs: (a, b) = (4, 1) and (2, 5). Johnson order and makespan?', '<div class="calc">min 1 is J1 on M2 → last; order J2, J1: M1 0–2, 2–6; M2 2–7, 7–8 → <span class="hl">8</span></div>'],
        verify: { single: rules.map(r => [r.seq.join(''), r.meanFlow, r.totalTard, r.tardy]), johnson: [jo.seq.map(nm).join(''), jo.makespan, bf.best, bf.worst], j3: [j3.valid, j3.makespan, bf3.best] }
      };
    },
    H: {
      tables: [
        { title: 'Which rule for which goal?', head: ['Goal', 'Rule', 'Optimal for'], rows: [['Minimise average time in system', 'SPT', 'Single machine'], ['Weighted importance', 'WSPT (p/w)', 'Single machine'], ['Minimise worst lateness', 'EDD', 'Single machine'], ['Fewest late jobs', 'Moore–Hodgson', 'Single machine'], ['Fairness', 'FCFS', 'None (simple)'], ['Minimise makespan, 2 machines', 'Johnson', 'Two-machine flow shop'], ['3+ machines', 'Johnson reduction / NEH / solvers', 'Heuristic unless dominance holds']] },
        { title: 'Johnson’s rule assumptions', head: ['Assumption', 'Meaning'], rows: [['Same machine order', 'Every job M1 → M2 (→ M3)'], ['Independent jobs', 'No precedence'], ['Known times', 'Deterministic, order-independent'], ['No pre-emption', 'Jobs run to completion'], ['All available at 0', 'No release dates']] }
      ],
      choose: { options: ['SPT', 'EDD', 'Johnson’s rule'], questions: [['Minimise customers’ average wait at a single repair desk', [3, 0, 0], [1, 0, 0], 'Mean flow.'], ['Five orders with promised delivery dates; avoid very late ones', [0, 3, 0], [0, 1, 0], 'Lateness.'], ['Printing then binding, finish the whole batch soonest', [0, 0, 3], [0, 0, 1], 'Two machines.']] }
    },
    I: {
      adv: [['Simple, fast rules', 'Sort and go.'], ['Provably optimal cases', 'SPT, EDD, Johnson.'], ['Visual', 'Gantt charts.'], ['Large gains', 'Same resources, better order.']],
      dis: [['Strict assumptions', 'No set-ups, no breakdowns.'], ['Single objective', 'Trade-offs ignored.'], ['Static', 'New arrivals break the plan.']],
      lim: [['NP-hard in general', 'm machines, job shops.'], ['Sequence-dependent set-ups', 'Not covered.'], ['Uncertain times', 'Need robust scheduling.']],
      apps: [['Machine shops', ''], ['Batch chemical plants', ''], ['Hospitals', ''], ['Computing', '']]
    },
    J: {
      defs: [['Makespan', `Total ${kw('elapsed time')} to complete all jobs on all machines.`], ['SPT rule', `Sequence by ${kw('shortest processing time')} first to minimise ${kw('mean flow time')}.`], ['Johnson’s rule', `For two machines, place jobs with the ${kw('smallest M1 time first')} and ${kw('smallest M2 time last')} to minimise makespan.`]],
      two: [['Why is makespan order-independent on one machine?', '<p>The machine never idles; makespan = Σp_j.</p>'], ['When is the three-machine Johnson reduction valid?', '<p>If min A ≥ max B or min C ≥ max B.</p>'], ['What does EDD minimise?', '<p>The maximum lateness.</p>']],
      five: [['Apply Johnson’s rule to five jobs and draw the Gantt chart.', '<p>Picks, sequence J2 J4 J3 J5 J1, schedule, makespan 30, idle times.</p>'], ['Compare FCFS, SPT and EDD on five jobs.', '<p>Table of completion, flow, lateness, tardiness; SPT minimises mean flow, EDD lateness.</p>']],
      ten: [['Explain sequencing problems: objectives, assumptions, single-machine rules, Johnson’s rule for two and three machines, and limitations.', '<p>Full answer.</p>']],
      numerical: [['Jobs p = 6, 2, 8, 3, 9 by SPT. Mean flow time?', '<div class="calc">(2 + 5 + 11 + 19 + 28)/5 = <span class="hl">13</span></div>'], ['Two jobs (4, 1), (2, 5). Johnson makespan?', '<div class="calc"><span class="hl">8</span></div>'], ['Completion 19, due 18. Lateness and tardiness?', '<div class="calc">L = 1, T = <span class="hl">1</span></div>']],
      marks: '<ul class="mb-0"><li>Objective & assumptions: 2.</li><li>Rule application: 3.</li><li>Gantt chart: 3.</li><li>Measures: 2.</li></ul>',
      keywords: ['sequencing', 'scheduling', 'flow shop', 'job shop', 'makespan', 'completion time', 'flow time', 'lateness', 'tardiness', 'tardy jobs', 'idle time', 'WIP', 'FCFS', 'SPT', 'WSPT', 'EDD', 'slack', 'Johnson’s rule', 'Gantt chart', 'fictitious machines', 'dominance', 'NEH', 'NP-hard']
    },
    K: [
      { t: 'mcq', q: 'On a single machine, which rule minimises mean flow time?', o: ['SPT', 'EDD', 'FCFS', 'LPT'], a: 0, why: 'Shortest first.', no: [null, 'Lateness.', 'Not optimal.', 'Worst.'] },
      { t: 'mcq', q: 'In Johnson’s rule, if the smallest time is on machine 2, the job goes…', o: ['To the latest free position', 'To the earliest free position', 'In the middle', 'Is discarded'], a: 0, why: 'Back.', no: [null, 'That is M1.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: on a single machine the makespan depends on the job order.', a: false, why: 'Σp.' },
      { t: 'num', q: 'SPT with p = 2, 3, 6, 8, 9. Mean flow time?', a: 13, tol: 0, why: '(2 + 5 + 11 + 19 + 28)/5.' },
      { t: 'fill', q: 'The earliest-due-date rule minimises the maximum ____.', a: ['lateness'], why: 'L_max.' },
      { t: 'num', q: 'Jobs (a, b) = (4, 1) and (2, 5) on two machines. Optimal makespan?', a: 8, tol: 0, why: 'Order J2, J1.' },
      { t: 'mcq', q: 'The three-machine Johnson reduction is exact when…', o: ['min A ≥ max B or min C ≥ max B', 'All times are equal', 'There are fewer than 5 jobs', 'B is the slowest machine'], a: 0, why: 'Dominance.', no: [null, 'Trivial.', 'No.', 'Opposite.'] },
      { t: 'order', q: 'Order Johnson’s procedure.', o: ['List a_i and b_i', 'Find the smallest remaining time', 'Place the job at the front (M1) or back (M2)', 'Remove the job and repeat', 'Draw the Gantt chart and compute makespan'], why: 'Procedure.' },
      { t: 'match', q: 'Match rule to objective.', o: [['SPT', 'Mean flow time'], ['WSPT', 'Weighted flow time'], ['EDD', 'Maximum lateness'], ['Johnson', 'Two-machine makespan']], why: 'Rules.' },
      { t: 'scn', q: 'A print shop has one printer and wants to minimise customers’ average waiting. Jobs: 30, 5, 15 min. Order?', o: ['5, 15, 30', '30, 15, 5', '15, 5, 30', 'Any'], a: 0, why: 'SPT.', no: [null, 'LPT.', 'No.', 'Order matters.'] },
      { t: 'tf', q: 'True or false: general m-machine job-shop scheduling is NP-hard.', a: true, why: 'Heuristics needed.' }
    ],
    L: { scenario: 'Explain sequencing rules and apply Johnson’s rule.', model: '<p>“A sequencing problem orders jobs on machines to optimise <b>makespan</b>, <b>mean flow time</b>, <b>lateness</b> or <b>tardiness</b>, assuming one job per machine at a time, no pre-emption and known times. On one machine, makespan is fixed, <b>SPT</b> minimises mean flow time, <b>WSPT</b> weighted flow and <b>EDD</b> maximum lateness. For two machines in series, <b>Johnson’s rule</b> picks the smallest remaining time and puts the job first if it is on M1 or last if on M2. For J1–J5 it gives J2, J4, J3, J5, J1 with makespan 30, the best of 120 orders. For three machines, if B is dominated I form G = A + B and H = B + C. Otherwise I use heuristics, because the general problem is NP-hard.”</p>', checklist: ['Objectives', 'Assumptions', 'SPT/EDD', 'Johnson', 'Gantt', '3 machines'] },
    M: {
      myths: [['One rule is best for every goal.', 'Each optimises its own measure.', ''], ['Johnson’s rule works for any number of machines.', 'Exact for 2; 3 only with dominance.', ''], ['FCFS is optimal because it is fair.', 'Not for flow or lateness.', ''], ['Job order never matters on a single machine.', 'Makespan is fixed, but flow time and lateness change.', ''], ['EDD minimises the number of tardy jobs.', 'It minimises max lateness; Moore minimises the count.', '']],
      sheet: { def: 'Ordering jobs on machines to optimise time-based measures.', flow: 'objective → rule (SPT / WSPT / EDD / Johnson) → Gantt → measures', points: ['SPT → mean flow.', 'WSPT → weighted flow.', 'EDD → L_max.', 'Johnson: M1 min → front, M2 min → back.', '3 machines: G = A + B, H = B + C.', 'General case NP-hard.'], keywords: ['makespan', 'SPT', 'EDD', 'Johnson'], formula: 'Johnson: min(aᵢ, bᵢ) on M1 → first; on M2 → last' }
    }
  });
})();
