/* VisualCS content — sustainable sport and event management: event carbon footprints (travel, energy, waste), scenario comparison, marginal abatement cost curves, carbon lock-in of infrastructure, the waste hierarchy and the triple bottom line (sections A–M). Simulation: js/viz/sustainable-events.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Illustrative emission factors (kg CO2e) — round numbers in the range of published national factors. */
  const EF = { car: 0.17, bus: 0.09, motorbike: 0.11, train: 0.04, active: 0, flight: 0.15, grid: 0.5, diesel: 2.7, landfill: 0.45, recycle: 0.02, compost: 0.05 };
  /* A three-day tournament. */
  const EVENT = { days: 3, fans: 20000, tripKm: 40, team: 240, flightKm: 3000, floodMWh: 54, dieselL: 4000, wasteKgPerFan: 0.5 };
  const SCEN = {
    baseline: { name: 'Business as usual', mode: { car: 0.55, bus: 0.25, motorbike: 0.10, train: 0.05, active: 0.05 }, gridShare: 1, dieselL: 4000, recycle: 0.2, compost: 0 },
    shuttle: { name: 'Park-and-ride shuttles', mode: { car: 0.30, bus: 0.50, motorbike: 0.10, train: 0.05, active: 0.05 }, gridShare: 1, dieselL: 4000, recycle: 0.2, compost: 0 },
    energy: { name: 'Renewable power + grid hook-up', mode: { car: 0.55, bus: 0.25, motorbike: 0.10, train: 0.05, active: 0.05 }, gridShare: 0.3, dieselL: 500, recycle: 0.2, compost: 0 },
    waste: { name: 'Zero-waste plan', mode: { car: 0.55, bus: 0.25, motorbike: 0.10, train: 0.05, active: 0.05 }, gridShare: 1, dieselL: 4000, recycle: 0.5, compost: 0.3 },
    all: { name: 'All measures', mode: { car: 0.30, bus: 0.50, motorbike: 0.10, train: 0.05, active: 0.05 }, gridShare: 0.3, dieselL: 500, recycle: 0.5, compost: 0.3 }
  };
  function footprint(S, E = EVENT) {
    const pkm = E.fans * E.days * E.tripKm, fan = Object.entries(S.mode).reduce((s, [m, sh]) => s + sh * pkm * EF[m], 0) / 1000;
    const team = E.team * 2 * E.flightKm * EF.flight / 1000, power = E.floodMWh * 1000 * S.gridShare * EF.grid / 1000, diesel = S.dieselL * EF.diesel / 1000;
    const wasteT = E.fans * E.days * E.wasteKgPerFan / 1000, landfill = 1 - S.recycle - S.compost;
    const waste = wasteT * 1000 * (landfill * EF.landfill + S.recycle * EF.recycle + S.compost * EF.compost) / 1000;
    const parts = { 'Fan travel': fan, 'Team flights': team, 'Grid power': power, 'Generators': diesel, 'Waste': waste }, total = Object.values(parts).reduce((a, b) => a + b, 0);
    return { parts, total, perFan: total * 1000 / (E.fans * E.days), byMode: Object.fromEntries(Object.entries(S.mode).map(([m, sh]) => [m, sh * pkm * EF[m] / 1000])) };
  }
  /* Abatement measures: tonnes CO2e saved per event and net cost (currency units; negative = saves money). */
  const MEASURES = [['LED floodlights', 9, -1800], ['Waste segregation + composting', 8, 600], ['Park-and-ride shuttles', 41, 5200], ['Solar PPA for the venue', 18, 3600], ['Grid hook-up instead of generators', 9, 900], ['Reusable cups', 1.5, 1200], ['Offset team flights', 108, 2700 * 4]];
  function macc(list = MEASURES) {
    const rows = list.map(([n, t, c]) => ({ n, t, c, cpt: c / t })).sort((a, b) => a.cpt - b.cpt); let cum = 0;
    rows.forEach(r => { r.x0 = cum; cum += r.t; r.x1 = cum; });
    return { rows, total: cum };
  }
  /* Carbon lock-in: two stadium designs over 40 years (t CO2e). */
  const DESIGNS = { conventional: { name: 'Conventional', embodied: 30000, perYear: 2000 }, efficient: { name: 'Low-carbon design', embodied: 34000, perYear: 800 } };
  function lockIn(years = 40) {
    const A = DESIGNS.conventional, B = DESIGNS.efficient, cum = d => Array.from({ length: years + 1 }, (_, y) => d.embodied + d.perYear * y);
    const cross = (B.embodied - A.embodied) / (A.perYear - B.perYear);
    return { years, a: cum(A), b: cum(B), cross, saved: A.embodied + A.perYear * years - (B.embodied + B.perYear * years) };
  }
  const HIERARCHY = [['Prevent', 'Do not create the waste (reusable cups, digital tickets)'], ['Reduce', 'Less packaging, right-sized catering'], ['Reuse', 'Reuse signage, furniture, kits'], ['Recycle', 'Segregated bins, recycling contracts'], ['Recover', 'Composting, energy recovery'], ['Dispose', 'Landfill — last resort']];
  VCS.sevent = { EF, EVENT, SCEN, footprint, MEASURES, macc, DESIGNS, lockIn, HIERARCHY };

  VCS.defineTopic('sustainable-events', {
    tagline: 'A big tournament is a temporary city: thousands of journeys, floodlights, generators and tonnes of waste. Measure its <b>carbon footprint</b>, compare <b>scenarios</b>, rank measures on a <b>marginal abatement cost curve</b>, see how infrastructure choices create <b>carbon lock-in</b>, and judge plans on the <b>triple bottom line</b>.',
    A: {
      what: 'Sustainable sport and event management aims to meet today’s needs for sport without compromising future generations, balancing environmental, social and economic outcomes (the triple bottom line: planet, people, profit). Moving from a linear “sport-for-sport” model to a systems view means accounting for an event’s whole footprint. Greenhouse-gas accounting uses activity data × emission factors, grouped into scopes: Scope 1 (direct fuel, e.g. generators), Scope 2 (purchased electricity) and Scope 3 (everything else — usually dominated by spectator and team travel, plus waste and supply chains). Scenario analysis compares interventions (shuttles, renewable power, zero-waste plans) on the same baseline. A marginal abatement cost curve (MACC) ranks measures by cost per tonne saved: measures with negative cost (they save money, like LED lighting) should be done first, then the cheapest per tonne. Carbon lock-in describes how long-lived infrastructure (a stadium, a road, a power plant) commits decades of future emissions: a design with higher embodied carbon but lower operating emissions can pay back within years. The waste hierarchy orders options: prevent, reduce, reuse, recycle, recover, dispose. Governance — clear responsibility, transparent reporting, stakeholder engagement and alignment with the UN Sustainable Development Goals (e.g. SDG 3 health, 5 gender equality, 11 sustainable cities, 12 responsible consumption, 13 climate action) — turns these analyses into decisions; sport can also serve non-sport objectives such as health, inclusion and community development.',
      why: 'Events and venues have large, visible footprints and long-lived infrastructure; sport also has the profile to change behaviour. Organisers increasingly need measured, reported reductions to win bids, sponsors and public support.',
      problem: 'Quantify an event’s environmental impact, choose the most effective and affordable reductions, and avoid locking in high emissions for decades.',
      where: 'Tournament and festival planning, venue design and refurbishment, club and federation sustainability strategies, sponsor and bid reporting, municipal sport policy.',
      happens: 'Set boundaries and scopes → collect activity data → apply emission factors → baseline footprint → scenarios → MACC to prioritise → infrastructure lifetime analysis → targets, governance and reporting.',
      model: '<b>A household budget for carbon:</b> list every “purchase” (trips, electricity, fuel, rubbish), multiply by its carbon “price” (emission factor), add up, and look for the biggest items. Some savings even save money (switching bulbs); others cost money per tonne; and a house built badly keeps costing for forty years.',
      outcomes: ['Explain the triple bottom line and the sport-for-sport vs systems view.', 'Compute an event footprint from activity data and emission factors.', 'Classify emissions by scope.', 'Compare scenarios and compute reductions.', 'Build and read a marginal abatement cost curve.', 'Explain carbon lock-in and compute a payback year.']
    },
    B: {
      title: 'Greening a three-day tournament',
      story: 'Twenty thousand fans attend each of three days, travelling about 40 km round trip; 240 players and officials fly about 3,000 km each way; floodlights draw 54 MWh and generators burn 4,000 litres of diesel; fans leave about half a kilogram of waste each per day. Multiplying by emission factors gives a footprint of a few hundred tonnes of CO₂e — and fan travel plus team flights dominate, while waste is surprisingly small. Park-and-ride shuttles cut fan travel by shifting car trips onto buses; renewable power and a grid hook-up remove most generator and grid emissions; a zero-waste plan matters for landfill but saves little carbon. A marginal abatement cost curve shows LED lighting saves both carbon and money, shuttles and solar cost a little per tonne, and flight offsets are cheap per tonne but do not reduce emissions at source. For the new stadium, a low-carbon design costs 4,000 tonnes more embodied carbon but saves 1,200 tonnes a year — paying back in just over three years and saving about 44,000 tonnes over forty.',
      life: [['🏠', 'A household carbon budget', 'Footprint.'], ['💡', 'Switching to LED bulbs', 'Negative-cost abatement.'], ['🚌', 'Taking the bus to the match', 'Modal shift.'], ['🏗️', 'Building a house to last', 'Carbon lock-in.'], ['♻️', 'Refuse, reduce, reuse, recycle', 'Waste hierarchy.']],
      tech: [['Emission factor', 'kg CO₂e per unit', ''], ['Scope 1/2/3', 'Direct / electricity / value chain', ''], ['MACC', 'Cost per tonne vs tonnes', ''], ['Embodied carbon', 'Construction emissions', ''], ['Triple bottom line', 'People, planet, profit', '']],
      map: [['Purchases', 'Activities', ''], ['Carbon price tag', 'Emission factor', ''], ['Biggest items', 'Hotspots', ''], ['Badly built house', 'Lock-in', '']],
      reality: 'Real footprints use national emission-factor databases and survey data on how fans travel; the numbers here use illustrative round factors so the method is clear. Offsets are increasingly treated as a last resort after reduction.'
    },
    C: {
      intro: 'Activity × factor, then prioritise.',
      math: `<div class="formula">emissions = Σ activity × emission factor &nbsp;&nbsp; travel = fans × days × km × Σ (mode share × factor)</div>
        <div class="formula" style="font-size:1rem">MACC: sort measures by cost ÷ tonnes saved &nbsp;&nbsp; lock-in payback year = Δ embodied ÷ Δ annual emissions &nbsp;&nbsp; reduction % = 1 − scenario ÷ baseline</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From footprint to decisions', desc: 'Activity data and emission factors give a baseline footprint by scope; scenarios test interventions; a MACC prioritises them by cost; infrastructure decisions consider lifetime emissions; governance sets targets and reports.',
        nodes: [['a', 10, 70, 160, 60, 'Activity data', 'trips, kWh, litres, kg', 'slate'], ['f', 210, 70, 170, 60, 'Emission factors', 'kg CO₂e per unit', 'blue'], ['b', 420, 70, 160, 60, 'Baseline', 'scopes 1, 2, 3', 'purple'], ['s', 620, 10, 180, 56, 'Scenarios', 'shuttles, solar, zero waste', 'amber'], ['m', 620, 130, 180, 56, 'MACC', 'cost per tonne', 'amber'], ['g', 850, 70, 230, 60, 'Governance', 'targets, SDGs, reporting', 'green']],
        edges: [['a', 'b', ''], ['f', 'b', ''], ['b', 's', ''], ['b', 'm', ''], ['s', 'g', ''], ['m', 'g', '']]
      },
      legend: [['blue', 'Inputs'], ['purple', 'Footprint'], ['amber', 'Options'], ['green', 'Decisions']]
    },
    D: {
      intro: 'Build the tournament’s footprint source by source, see which travel modes dominate, compare five scenarios, rank abatement measures on a marginal abatement cost curve, compare two stadium designs over forty years, and walk down the waste hierarchy.',
      whatif: 'Change the average trip distance: travel dominates even more for distant venues. Choose the “All measures” scenario: emissions fall by about 15% — fan travel is still the largest source, which is why shifting more fans to buses and trains matters most.',
      reality: 'Every total is activity data multiplied by the stated illustrative emission factors.'
    },
    E: [
      ['Baseline footprint', 'Activities × factors by source.', 'Know the hotspots.', 'GHG accounting', 'Activity data', 'Footprint', 'Travel.'],
      ['Travel by mode', 'Mode share drives fan emissions.', 'Biggest lever.', 'Modal shift', 'Mode split', 't CO₂e by mode', 'Scenarios.'],
      ['Scenarios', 'Same event, different choices.', 'Compare options.', 'Scenario analysis', 'Interventions', 'Reductions', 'Cost.'],
      ['MACC', 'Rank measures by cost per tonne.', 'Spend wisely.', 'Abatement cost', 'Measures', 'Priority list', 'Lock-in.'],
      ['Carbon lock-in', 'Embodied vs operating emissions.', 'Long-term choices.', 'Lifecycle', 'Designs', 'Payback year', 'Waste.'],
      ['Waste hierarchy and TBL', 'Prevent first; balance people, planet, profit.', 'Holistic decisions.', 'Triple bottom line', 'Plans', 'Strategy', 'Govern.']
    ],
    F: [
      { term: 'Triple bottom line', alias: ['triple bottom line', 'tbl', 'people planet profit', 'sustainability', 'sustainable development'], def: 'Judging outcomes on social, environmental and economic performance together.', purpose: 'Holistic decisions.', how: 'Indicators for each pillar.', example: 'Shuttles: lower emissions, better access, small cost.', related: 'SDGs', deep: '<p>Sustainability = meeting present needs without compromising future generations.</p>' },
      { term: 'Emission factor', alias: ['emission factor', 'co2e', 'carbon footprint', 'ghg accounting', 'greenhouse gas'], def: 'kg CO₂e emitted per unit of activity.', purpose: 'Convert activity to emissions.', how: 'Activity × factor, summed.', example: 'Car ≈ 0.17 kg per passenger-km.', related: 'Scopes', deep: '<p>CO₂e expresses all greenhouse gases as CO₂ equivalents.</p>' },
      { term: 'Scopes 1, 2 and 3', alias: ['scope 1', 'scope 2', 'scope 3', 'scopes', 'value chain emissions'], def: 'Direct emissions, purchased energy, and all other value-chain emissions.', purpose: 'Boundaries and responsibility.', how: 'Classify each source.', example: 'Generators = scope 1; fan travel = scope 3.', related: 'GHG Protocol', deep: '<p>For events scope 3 usually dominates.</p>' },
      { term: 'Marginal abatement cost curve', alias: ['macc', 'marginal abatement cost', 'abatement', 'cost per tonne'], def: 'Measures ordered by cost per tonne saved; bar width = tonnes, height = cost per tonne.', purpose: 'Prioritise reductions.', how: 'Sort by cost ÷ tonnes.', example: 'LED floodlights: negative cost.', related: 'Cost-benefit analysis', deep: '<p>Negative-cost measures pay for themselves.</p>' },
      { term: 'Carbon lock-in', alias: ['carbon lock-in', 'lock-in', 'embodied carbon', 'operational carbon', 'lifecycle emissions'], def: 'Long-lived infrastructure committing future emissions.', purpose: 'Avoid decades of high emissions.', how: 'Compare lifetime embodied + operating emissions.', example: 'Payback after about 3.3 years.', related: 'Life-cycle assessment', deep: '<p>Decisions at design time dominate a building’s footprint.</p>' },
      { term: 'Waste hierarchy', alias: ['waste hierarchy', 'circular economy', 'zero waste', 'reduce reuse recycle'], def: 'Prevent → reduce → reuse → recycle → recover → dispose.', purpose: 'Prioritise waste actions.', how: 'Move waste up the hierarchy.', example: 'Reusable cups before recycling bins.', related: 'Circular economy', deep: '<p>Circularity keeps materials in use.</p>' }
    ],
    G: function () {
      const S = VCS.sevent, base = S.footprint(S.SCEN.baseline), all = S.footprint(S.SCEN.all), M = S.macc(), L = S.lockIn(), f = x => x.toFixed(1);
      return {
        intro: '3 days × 20,000 fans, 40 km trips, 240 team members flying 3,000 km each way, 54 MWh floodlights, 4,000 L diesel, 0.5 kg waste per fan-day.',
        steps: [
          ['Fan travel', `<div class="calc">passenger-km = 20,000 × 3 × 40 = 2,400,000\n${Object.entries(S.SCEN.baseline.mode).map(([m, sh]) => `${m} ${Math.round(sh * 100)}% × ${S.EF[m]} = ${f(base.byMode[m])} t`).join('\n')}\ntotal ${f(base.parts['Fan travel'])} t</div>`],
          ['Other sources', `<div class="calc">team flights 240 × 2 × 3000 × 0.15 = ${f(base.parts['Team flights'])} t\ngrid 54,000 kWh × 0.5 = ${f(base.parts['Grid power'])} t\ngenerators 4,000 L × 2.7 = ${f(base.parts.Generators)} t\nwaste 30 t × (0.8 × 0.45 + 0.2 × 0.02) = ${f(base.parts.Waste)} t</div>`],
          ['Baseline', `<div class="calc">total ${f(base.total)} t CO₂e = ${f(base.perFan)} kg per fan-day</div>`],
          ['Scenarios', `<div class="calc">${Object.values(S.SCEN).map(sc => { const r = S.footprint(sc); return `${sc.name.padEnd(32)} ${f(r.total)} t (${Math.round((1 - r.total / base.total) * 100)}% less)`; }).join('\n')}</div>`],
          ['MACC order', `<div class="calc">${M.rows.map(r => `${r.n}: ${r.t} t at ${Math.round(r.cpt)} per t`).join('\n')}</div>`],
          ['Lock-in', `<div class="calc">payback = (34,000 − 30,000) ÷ (2,000 − 800) = ${L.cross.toFixed(2)} years\n40-year saving = ${L.saved.toLocaleString('en')} t</div>`]
        ],
        result: `<p>Baseline ≈ ${f(base.total)} t CO₂e, of which fan travel and team flights are ${Math.round((base.parts['Fan travel'] + base.parts['Team flights']) / base.total * 100)}%; all measures cut it to ${f(all.total)} t (${Math.round((1 - all.total / base.total) * 100)}% less). The low-carbon stadium pays back in ${L.cross.toFixed(1)} years.</p>`,
        interpret: 'Travel is the hotspot, so transport planning beats waste campaigns for carbon — though waste still matters for local pollution and public perception (triple bottom line).',
        tryit: ['10,000 fans × 50 km by car at 0.17 kg/pkm?', '<div class="calc">10,000 × 50 × 0.17 = 85,000 kg = <span class="hl">85 t</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Scopes for a sports event', head: ['Scope', 'Includes', 'Example sources'], rows: [['Scope 1', 'Direct emissions from owned/controlled sources', 'Generators, venue vehicles, gas cooking'], ['Scope 2', 'Purchased electricity, heat', 'Floodlights from the grid'], ['Scope 3', 'Everything else in the value chain', 'Fan and team travel, food, merchandise, waste, construction']] },
        { title: 'Waste hierarchy', head: ['Level', 'Action'], rows: VCS.sevent.HIERARCHY }
      ],
      choose: { options: ['Transport measures', 'Energy measures', 'Waste measures'], questions: [['Most fans arrive by car from far away', [3, 0, 0], [1, 0, 0], 'Biggest hotspot.'], ['Venue runs on diesel generators', [0, 3, 0], [0, 1, 0], 'Scope 1.'], ['Litter and landfill complaints from residents', [0, 0, 3], [0, 0, 1], 'Social and local impact.']] }
    },
    I: {
      adv: [['Finds hotspots', 'Effort where it counts.'], ['Comparable scenarios', 'Evidence for decisions.'], ['Cost-aware', 'MACC ordering.'], ['Long-term view', 'Avoid lock-in.']],
      dis: [['Data gaps', 'Fan travel surveys needed.'], ['Factor uncertainty', 'Varies by country.'], ['Scope 3 hard to control', 'Fans choose travel.']],
      lim: [['Carbon only', 'Other impacts too.'], ['Offsets', 'Quality varies.'], ['Rebound effects', 'Behaviour changes.']],
      apps: [['Tournament planning', ''], ['Venue design', ''], ['Sponsor reporting', ''], ['Sport policy', '']]
    },
    J: {
      defs: [['Carbon footprint', `Total ${kw('greenhouse-gas emissions')} caused by an activity, in CO₂e.`], ['Carbon lock-in', `Infrastructure choices that ${kw('commit future emissions')} for decades.`], ['MACC', `Measures ranked by ${kw('cost per tonne')} abated.`]],
      two: [['Which scope is fan travel?', `<p>${kw('Scope 3')}.</p>`], ['Why do negative-cost measures come first?', `<p>They ${kw('save money and carbon')}.</p>`], ['Top of the waste hierarchy?', `<p>${kw('Prevention')}.</p>`]],
      five: [['Estimate the travel footprint of a match given attendance, distance and mode split; propose two measures.', '<p>Activity × factor by mode; shuttles, rail ticket bundling.</p>'], ['Explain carbon lock-in with a numerical stadium example.', '<p>Embodied vs operating; payback year.</p>']],
      ten: [['Develop a sustainability plan for a major tournament: footprint, scopes, scenarios, prioritised measures, infrastructure choices, governance and SDG alignment.', '<p>Full plan with numbers.</p>']],
      numerical: [['Design B: +6,000 t embodied, −1,500 t/year operating. Payback?', '<div class="calc">6,000 ÷ 1,500 = <span class="hl">4 years</span></div>'], ['Measure saves 20 t at a cost of 1,000. Cost per tonne?', '<div class="calc"><span class="hl">50</span> per t</div>']],
      marks: '<ul class="mb-0"><li>Method: 3.</li><li>Calculation: 4.</li><li>Recommendations + governance: 3.</li></ul>',
      keywords: ['sustainability', 'triple bottom line', 'carbon footprint', 'emission factor', 'scope 3', 'MACC', 'carbon lock-in', 'embodied carbon', 'waste hierarchy', 'SDGs']
    },
    K: [
      { t: 'num', q: '5,000 fans travel 30 km each by car at 0.17 kg CO₂e/pkm. Tonnes CO₂e?', a: 25.5, tol: 0.01, why: '5,000 × 30 × 0.17 = 25,500 kg.' },
      { t: 'mcq', q: 'Diesel burnt in venue generators is…', o: ['Scope 1', 'Scope 2', 'Scope 3', 'Not counted'], a: 0, why: 'Direct combustion.', no: [null, 'Purchased electricity.', 'Value chain.', 'It is.'] },
      { t: 'tf', q: 'True or false: on a MACC, measures with negative cost should usually be implemented first.', a: true, why: 'They save money too.' },
      { t: 'num', q: 'Design A: 30,000 t embodied + 2,000 t/yr. Design B: 34,000 t + 800 t/yr. Payback year (2 dp)?', a: 3.33, tol: 0.01, why: '4,000 ÷ 1,200.' },
      { t: 'fill', q: 'People, planet and profit form the triple ____ line.', a: ['bottom'], why: 'TBL.' },
      { t: 'mcq', q: 'For most large events, the largest emission source is usually…', o: ['Waste', 'Spectator and team travel', 'Printed tickets', 'Water'], a: 1, why: 'Scope 3 travel.', no: ['Usually small.', null, 'Tiny.', 'Small.'] },
      { t: 'scn', q: 'A new stadium design has more embodied carbon but far lower running emissions. You should…', o: ['Always pick lowest embodied carbon', 'Compare lifetime emissions and payback', 'Ignore operations', 'Choose the cheapest'], a: 1, why: 'Avoid lock-in.', no: ['Short-sighted.', null, 'No.', 'Not alone.'] },
      { t: 'order', q: 'Order the waste hierarchy from best to worst.', o: ['Prevent', 'Reduce', 'Reuse', 'Recycle', 'Recover', 'Dispose'], why: 'Hierarchy.' },
      { t: 'match', q: 'Match.', o: [['Scope 2', 'Purchased electricity'], ['MACC', 'Cost per tonne ranking'], ['Lock-in', 'Long-lived infrastructure'], ['SDG 13', 'Climate action']], why: 'Concepts.' },
      { t: 'tf', q: 'True or false: offsetting is equivalent to reducing emissions at source.', a: false, why: 'Reduce first; offsets are a last resort.' },
      { t: 'num', q: 'Baseline 400 t, scenario 260 t. Percentage reduction?', a: 35, tol: 0.01, why: '140/400.' }
    ],
    L: { scenario: 'A federation asks how to make its flagship tournament more sustainable without blowing the budget.', model: '<p>“First measure: a <b>footprint</b> from activity data × <b>emission factors</b>, split by <b>scope</b>. For events, <b>scope 3 travel</b> usually dominates, so <b>park-and-ride shuttles</b> and rail bundles are the biggest lever. Then rank measures on a <b>marginal abatement cost curve</b> — LED lighting and grid hook-ups often save money — and avoid <b>carbon lock-in</b> in any new venue by comparing <b>lifetime</b> emissions. Apply the <b>waste hierarchy</b> (prevent before recycle), report transparently, and tie targets to the <b>SDGs</b> and the <b>triple bottom line</b> so social benefits count too.”</p>', checklist: ['Footprint', 'Scopes', 'Travel hotspot', 'MACC', 'Lock-in', 'Waste hierarchy', 'Governance/SDGs'] },
    M: {
      myths: [['Waste is the biggest event emission.', 'Travel usually is.', ''], ['Green measures always cost more.', 'Some save money (negative abatement cost).', ''], ['Offsets make an event carbon-neutral with no other action.', 'Reduce first; offsets vary in quality.', ''], ['Construction emissions don’t matter for decades.', 'Embodied carbon is emitted up front.', ''], ['Sustainability is only environmental.', 'Social and economic pillars too.', '']],
      sheet: { def: 'Measure, reduce and govern the impacts of sport and events.', flow: 'activity × factor → baseline → scenarios → MACC → lock-in → governance', points: ['Scope 1/2/3.', 'Travel is the hotspot.', 'MACC: cheapest per tonne first.', 'Payback = Δembodied ÷ Δannual.', 'Waste hierarchy: prevent first.'], keywords: ['footprint', 'scope', 'MACC', 'lock-in', 'TBL'], formula: 'emissions = Σ activity × factor' }
    }
  });
})();
