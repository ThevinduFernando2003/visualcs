/* VisualCS content — production and cost: total, marginal and average product and diminishing returns, short-run cost functions (TFC, TVC, ATC, AVC, MC) and their relationships, break-even analysis with linear cost and revenue, long-run average cost, economies of scale and scope, and the learning curve (sections A–M). Simulation: js/viz/production-costs.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Short-run production with labour L: Q = 6L² − 0.2L³. */
  const TP = L => 6 * L * L - 0.2 * L ** 3, MP = L => 12 * L - 0.6 * L * L, AP = L => (L ? 6 * L - 0.2 * L * L : 0);
  /* Short-run cost: TC = 200 + 20Q − 2Q² + 0.1Q³. */
  const COST = { F: 200, a: 20, b: -2, c: 0.1 };
  const TC = Q => COST.F + COST.a * Q + COST.b * Q * Q + COST.c * Q ** 3, TVC = Q => TC(Q) - COST.F, AVC = Q => COST.a + COST.b * Q + COST.c * Q * Q, AFC = Q => COST.F / Q, ATC = Q => TC(Q) / Q, MC = Q => COST.a + 2 * COST.b * Q + 3 * COST.c * Q * Q;
  /** Minimum of a 1-D function on [a, b] by golden-section search. */
  function argmin(f, a = 0.5, b = 40) { const g = (Math.sqrt(5) - 1) / 2; let x1 = b - g * (b - a), x2 = a + g * (b - a); for (let k = 0; k < 80; k++) { if (f(x1) < f(x2)) { b = x2; x2 = x1; x1 = b - g * (b - a); } else { a = x1; x1 = x2; x2 = a + g * (b - a); } } return (a + b) / 2; }
  const keyPoints = () => ({ minMC: argmin(MC), minAVC: argmin(AVC), minATC: argmin(ATC), maxAP: argmin(L => -AP(L), 0.5, 30), maxMP: argmin(L => -MP(L), 0.5, 30), maxTP: argmin(L => -TP(L), 0.5, 30) });
  /* Linear break-even case from a past paper: FC 68 500, VC 500/unit, price 1 750. */
  const BE = { F: 68500, v: 500, p: 1750 };
  const profit = (Q, s = BE) => (s.p - s.v) * Q - s.F, breakEven = (s = BE) => s.F / (s.p - s.v);
  /* Long run: short-run ATC curves for plant sizes k, and their envelope (LRAC). */
  const SRAC = (Q, k) => 40 / k + 2 + 0.6 * (Q - 10 * k) ** 2 / (10 * k) + 1.5 * (k - 3) ** 2;
  const LRAC = Q => { let m = Infinity; for (let k = 0.5; k <= 6; k += 0.01) m = Math.min(m, SRAC(Q, k)); return m; };
  /** Learning curve: time for unit n with learning rate r: T₁ · n^{log₂ r}. */
  const learning = (n, T1 = 100, r = 0.8) => T1 * Math.pow(n, Math.log2(r));
  VCS.costs = { TP, MP, AP, COST, TC, TVC, AVC, AFC, ATC, MC, argmin, keyPoints, BE, profit, breakEven, SRAC, LRAC, learning };

  const f2 = v => (+v.toFixed(2)).toLocaleString('en');
  VCS.defineTopic('production-costs', {
    tagline: 'Add workers to a fixed factory and output first speeds up, then slows — <b>diminishing returns</b>. That shape becomes the U of <b>average</b> and <b>marginal cost</b>. Set price against cost for <b>break-even</b>, let the factory itself grow for <b>economies of scale</b>, and watch costs fall with experience along the <b>learning curve</b>.',
    A: {
      what: 'In the short run at least one input (capital, plant) is fixed; in the long run all inputs can vary. The total product TP(L) of labour has marginal product MP = dTP/dL and average product AP = TP/L. The law of diminishing marginal returns: adding more of a variable input to a fixed input eventually makes MP fall; MP cuts AP at AP’s maximum; TP peaks where MP = 0 (stages of production). Short-run costs: total fixed cost TFC (independent of output: rent, depreciation, interest), total variable cost TVC (materials, direct labour), TC = TFC + TVC; averages AFC = TFC/Q (always falling), AVC = TVC/Q, ATC = TC/Q = AFC + AVC; marginal cost MC = dTC/dQ = dTVC/dQ. Because of diminishing returns, MC is U-shaped and cuts AVC and ATC at their minimum points; the minimum of AVC is the shutdown point and the minimum of ATC the break-even point of a price-taking firm. For a cubic TC = F + aQ + bQ² + cQ³: TFC = F, TVC = aQ + bQ² + cQ³, AVC = a + bQ + cQ², MC = a + 2bQ + 3cQ². With linear costs TC = F + vQ and revenue TR = pQ, profit π = (p − v)Q − F and the break-even quantity is F/(p − v) (the contribution margin p − v covers fixed costs). In the long run the firm chooses the plant size: the long-run average cost (LRAC) curve is the envelope of short-run ATC curves. Economies of scale (falling LRAC) come from specialisation, indivisible equipment, bulk buying, cheaper finance and technical factors (the two-thirds rule for containers); constant returns give a flat LRAC; diseconomies of scale (rising LRAC) come from coordination and management problems. The minimum efficient scale is the smallest output at which LRAC reaches its minimum. Economies of scope arise when producing several products together is cheaper than separately (shared facilities, brands, distribution). The learning (experience) curve: unit cost or time falls by a fixed percentage each time cumulative output doubles (an 80 % curve: T_n = T₁ n^{log₂ 0.8}), so along it costs fall — they do not rise.',
      why: 'Cost curves drive pricing, output, capacity and make-or-buy decisions; break-even analysis is the first check on any business plan; economies of scale and learning explain industry structure, mergers and why early units of aircraft or chips cost so much more than later ones.',
      problem: 'Understand how costs behave as output changes in the short and long run, and find break-even and efficient scales.',
      where: 'Manufacturing capacity planning, product pricing, start-up break-even, merger and scale decisions, aerospace and semiconductor cost forecasting, outsourcing.',
      happens: 'Production function → MP and AP (diminishing returns) → cost functions TFC, TVC, TC → averages and marginal cost → minimum points → break-even with revenue → long run: envelope LRAC, scale economies → learning effects over time.',
      model: '<b>A small kitchen at lunch time:</b> one cook is slow, two share tasks and speed up, but by the sixth cook they bump into each other — each extra cook adds less (diminishing returns), so each extra meal costs more. Building a bigger kitchen (long run) moves to a new, lower cost curve — until the restaurant gets so big that managing it becomes the problem.',
      outcomes: ['Compute and interpret TP, MP and AP and explain diminishing returns.', 'Derive TFC, TVC, AVC, AFC, ATC and MC from a cost function.', 'Explain why MC cuts AVC and ATC at their minima.', 'Compute profit functions and break-even quantities.', 'Explain the LRAC, economies and diseconomies of scale, and economies of scope.', 'Apply the learning curve.']
    },
    B: {
      title: 'A growing workshop',
      story: 'A workshop with one fixed set of machines hires workers. Output Q = 6L² − 0.2L³ rises faster and faster until the 10th worker (marginal product peaks), keeps rising more slowly, and peaks at 20 workers. Its costs follow TC = 200 + 20Q − 2Q² + 0.1Q³: the fixed 200 is spread ever thinner, average variable cost bottoms out at 10 per unit at Q = 10, and marginal cost — lowest at Q ≈ 6.7 — rises through both averages at their lowest points (average total cost is lowest at about Q = 15). Another firm sells a product at 1 750 with variable cost 500 and fixed costs 68 500: each unit contributes 1 250, so it breaks even after 54.8 units and earns 556 500 on 500 units. In the long run the workshop can pick a bigger plant; the lower envelope of the plants’ cost curves falls at first (economies of scale), flattens and finally rises. And with an 80 % learning curve, the 8th unit takes 51 hours instead of the 100 needed for the first.',
      life: [['👩‍🍳', 'Too many cooks', 'Diminishing returns.'], ['🏢', 'Rent you pay even with no sales', 'Fixed cost.'], ['🎯', 'The order that finally pays the rent', 'Break-even.'], ['🏭', 'Gigafactories', 'Economies of scale.'], ['✈️', 'The 100th aircraft is cheaper', 'Learning curve.']],
      tech: [['MP, AP', 'Marginal / average product', ''], ['TFC, TVC, TC', 'Cost totals', ''], ['AVC, ATC, MC', 'Per-unit costs', ''], ['Q_BE = F/(p − v)', 'Break-even', ''], ['LRAC', 'Envelope of SRAC', '']],
      map: [['Extra cook', 'Marginal product', ''], ['Bumping into each other', 'Diminishing returns', ''], ['Bigger kitchen', 'Long-run plant choice', ''], ['Getting faster with practice', 'Learning curve', '']],
      reality: 'Firms estimate cost curves from accounting data; semiconductor and solar-panel costs have followed learning curves with 20–30 % falls per doubling of cumulative output.'
    },
    C: {
      intro: 'Diminishing returns in production become rising marginal cost; scale and learning shift the curves.',
      math: `<div class="formula">MP = dTP/dL, AP = TP/L &nbsp;&nbsp; TC = TFC + TVC, ATC = AFC + AVC, MC = dTC/dQ &nbsp;&nbsp; MC = AVC and MC = ATC at their minima</div>
        <div class="formula" style="font-size:1rem">π = (p − v)Q − F, Q_BE = F/(p − v) &nbsp;&nbsp; LRAC = min over plant sizes of SRAC &nbsp;&nbsp; learning: Tₙ = T₁ n^{log₂ r}</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From production to costs and scale', desc: 'The production function with a fixed input shows diminishing marginal returns; inverted, it gives rising marginal cost and U-shaped average costs; adding revenue gives break-even; in the long run plant size varies and the envelope of short-run cost curves shows economies and diseconomies of scale.',
        nodes: [['p', 10, 70, 160, 60, 'Production', 'TP, MP, AP', 'blue'], ['d', 210, 70, 170, 60, 'Diminishing returns', 'MP falls', 'amber'], ['c', 420, 10, 170, 56, 'Short-run costs', 'TFC, TVC, MC', 'purple'], ['a', 420, 140, 170, 56, 'Averages', 'AVC, ATC (U)', 'purple'], ['b', 640, 70, 170, 60, 'Break-even', 'F/(p − v)', 'green'], ['l', 860, 70, 220, 60, 'Long run', 'LRAC, scale, learning', 'red']],
        edges: [['p', 'd', ''], ['d', 'c', ''], ['c', 'a', ''], ['a', 'b', '+ revenue'], ['a', 'l', 'vary plant']]
      },
      legend: [['blue', 'Production'], ['amber', 'Returns'], ['purple', 'Costs'], ['green', 'Profit'], ['red', 'Long run']]
    },
    D: {
      intro: 'See total, marginal and average product, the cost totals, the U-shaped averages with MC crossing their minima, a break-even chart, the LRAC envelope of several plant sizes, and a learning curve.',
      whatif: 'Move the output slider: the readouts show AFC falling, AVC and ATC reaching their minima, and MC passing through each minimum.',
      reality: 'Curves are computed from the stated production and cost functions; minima are found numerically; the break-even case is the past-paper example.'
    },
    E: [
      ['Production and diminishing returns', 'TP, MP, AP with a fixed input.', 'Why costs rise.', 'MP falls eventually', 'Labour', 'MP and AP curves', 'Turn into costs.'],
      ['Cost totals', 'TFC flat, TVC and TC rising.', 'Fixed vs variable costs.', 'TC = TFC + TVC', 'Cost function', 'Totals', 'Per unit.'],
      ['Average and marginal cost', 'AFC, AVC, ATC, MC.', 'Per-unit decisions.', 'MC through the minima', 'Cost function', 'U-shaped curves', 'Add revenue.'],
      ['Break-even', 'TR = TC; contribution margin.', 'When does a venture pay?', 'Q = F/(p − v)', 'Price, costs', 'Break-even Q, profit', 'Long run.'],
      ['Long-run costs and scale', 'Envelope of SRAC; scale and scope.', 'Plant-size choice.', 'Economies / diseconomies of scale', 'Plant sizes', 'LRAC', 'Over time.'],
      ['Learning curve', 'Cost per unit falls per doubling.', 'Forecast costs of later units.', 'Tₙ = T₁ n^{log₂ r}', 'Learning rate', 'Unit times', 'Done.']
    ],
    F: [
      { term: 'Marginal and average product', alias: ['marginal product', 'average product', 'total product', 'production function'], def: 'MP = ΔTP/ΔL; AP = TP/L.', purpose: 'Productivity of the variable input.', how: 'MP cuts AP at AP’s maximum.', example: 'MP peaks at L = 10, AP at L = 15.', related: 'Diminishing returns', deep: '<p>Stage II (AP falling, MP ≥ 0) is where a rational firm operates.</p>' },
      { term: 'Law of diminishing marginal returns', alias: ['diminishing returns', 'law of diminishing returns', 'diminishing marginal returns'], def: 'Adding a variable input to a fixed input eventually lowers its marginal product.', purpose: 'Explains rising short-run MC.', how: 'Short run only.', example: 'Too many cooks.', related: 'Returns to scale', deep: '<p>Not the same as diseconomies of scale, which is a long-run concept.</p>' },
      { term: 'Fixed and variable costs', alias: ['fixed cost', 'variable cost', 'tfc', 'tvc', 'total cost', 'afc'], def: 'TFC does not change with output; TVC does.', purpose: 'Short-run decisions.', how: 'TC = TFC + TVC; AFC = TFC/Q falls.', example: 'TFC = 200.', related: 'Contribution', deep: '<p>In the long run all costs are variable.</p>' },
      { term: 'Marginal cost and average cost', alias: ['marginal cost', 'mc', 'average cost', 'atc', 'avc', 'average total cost', 'average variable cost'], def: 'MC = dTC/dQ; ATC = TC/Q; AVC = TVC/Q.', purpose: 'Output and pricing decisions.', how: 'MC cuts AVC and ATC at their minima.', example: 'AVC min 10 at Q = 10.', related: 'Shutdown point', deep: '<p>If marginal is below average, the average falls; above it, the average rises.</p>' },
      { term: 'Break-even analysis', alias: ['break even', 'break-even', 'contribution margin', 'profit function'], def: 'Output where TR = TC: Q_BE = F/(p − v).', purpose: 'Minimum viable volume.', how: 'Contribution p − v covers fixed cost.', example: 'F 68 500, p − v 1 250 → 54.8 units.', related: 'CVP analysis', deep: '<p>Margin of safety = actual − break-even sales.</p>' },
      { term: 'Economies of scale and scope', alias: ['economies of scale', 'diseconomies of scale', 'economies of scope', 'lrac', 'long run average cost', 'minimum efficient scale', 'returns to scale'], def: 'Scale: LRAC falls as output grows; scope: joint production is cheaper.', purpose: 'Plant size, mergers, product lines.', how: 'LRAC = envelope of SRAC curves.', example: 'Bulk buying, specialisation; management problems later.', related: 'Market structure', deep: '<p>Increasing, constant and decreasing returns to scale correspond to falling, flat and rising LRAC.</p>' },
      { term: 'Learning curve', alias: ['learning curve', 'experience curve', 'learning rate'], def: 'Each doubling of cumulative output cuts unit time or cost by a fixed percentage.', purpose: 'Cost forecasting.', how: 'Tₙ = T₁ n^{log₂ r}.', example: '80 %: unit 8 takes 51.2 % of unit 1.', related: 'Economies of scale', deep: '<p>Along the learning curve unit costs fall — they do not rise with each step.</p>' }
    ],
    G: function () {
      const K = VCS.costs, kp = K.keyPoints();
      return {
        intro: 'Production Q = 6L² − 0.2L³; costs TC = 200 + 20Q − 2Q² + 0.1Q³; break-even case F = 68 500, v = 500, p = 1 750; learning rate 80 %.',
        steps: [
          ['Marginal and average product', `<div class="calc">MP = 12L − 0.6L² is largest at L = ${f2(kp.maxMP)}; AP = 6L − 0.2L² is largest at L = ${f2(kp.maxAP)} (MP = AP there)\nTP peaks where MP = 0: L = ${f2(kp.maxTP)}, TP = ${f2(K.TP(kp.maxTP))}</div>`],
          ['Cost functions', `<div class="calc">TFC = 200;  TVC = 20Q − 2Q² + 0.1Q³\nAVC = 20 − 2Q + 0.1Q²;  MC = 20 − 4Q + 0.3Q²\n(same method for TC = 1000 + 30Q − 15Q² + Q³: TFC = 1000, AVC = 30 − 15Q + Q², MC = 30 − 30Q + 3Q²)</div>`],
          ['Minima', `<div class="calc">MC min at Q = ${f2(kp.minMC)}; AVC min at Q = ${f2(kp.minAVC)} (AVC = MC = ${f2(K.AVC(kp.minAVC))}); ATC min at Q = ${f2(kp.minATC)} (ATC = MC = ${f2(K.ATC(kp.minATC))})</div>`],
          ['Break-even', `<div class="calc">TC = 68 500 + 500Q, TR = 1 750Q → π = 1 250Q − 68 500\nbreak-even Q = 68 500/1 250 = ${f2(K.breakEven())}; π(500) = ${f2(K.profit(500))}</div>`],
          ['Learning curve (80 %)', `<div class="calc">unit 1: 100 h, unit 2: ${f2(K.learning(2))}, unit 4: ${f2(K.learning(4))}, unit 8: ${f2(K.learning(8))}, unit 16: ${f2(K.learning(16))}</div>`]
        ],
        result: `<p>The workshop’s lowest average total cost is ${f2(K.ATC(kp.minATC))} at about ${f2(kp.minATC)} units; the second firm needs 55 units to cover its fixed costs.</p>`,
        interpret: 'MC rising through the averages means: producing one more unit above the average pulls the average up — the minimum is where they are equal.',
        tryit: ['TC = 50 + 4Q + Q². MC and AVC at Q = 5?', '<div class="calc">MC = 4 + 2Q = <span class="hl">14</span>; AVC = 4 + Q = <span class="hl">9</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Short-run cost measures', head: ['Measure', 'Formula', 'Shape'], rows: [['TFC', 'constant', 'Flat'], ['TVC', 'TC − TFC', 'Rising, S-shaped'], ['AFC', 'TFC/Q', 'Always falling'], ['AVC', 'TVC/Q', 'U'], ['ATC', 'TC/Q', 'U, min right of AVC min'], ['MC', 'dTC/dQ', 'U, cuts AVC and ATC at their minima']] },
        { title: 'Short run vs long run', head: ['', 'Short run', 'Long run'], rows: [['Fixed inputs', 'At least one', 'None'], ['Key law', 'Diminishing returns', 'Returns to scale'], ['Average cost curve', 'SRAC (one plant)', 'LRAC (envelope)'], ['Cost increase cause', 'Diminishing MP', 'Diseconomies of scale']] }
      ],
      choose: { options: ['Diminishing returns', 'Economies of scale', 'Learning curve'], questions: [['Adding a 12th worker to a small shop adds little output', [3, 0, 0], [1, 0, 0], 'Fixed capital.'], ['A larger plant has lower cost per unit', [0, 3, 0], [0, 1, 0], 'Long-run scale.'], ['The 500th unit takes half the time of the 50th', [0, 0, 3], [0, 0, 1], 'Cumulative experience.']] }
    },
    I: {
      adv: [['Explains cost behaviour', 'From production technology.'], ['Simple break-even test', 'Contribution margin.'], ['Guides plant size', 'LRAC.'], ['Forecasts', 'Learning curves.']],
      dis: [['Stylised functions', 'Real costs are lumpy.'], ['Hard to separate fixed/variable', 'Semi-variable costs.'], ['Linear break-even is approximate', 'Prices and costs change with volume.']],
      lim: [['Single product', 'Joint costs complicate.'], ['Static technology', 'Innovation shifts curves.'], ['Ignores demand', 'Needs market analysis.']],
      apps: [['Capacity planning', ''], ['Pricing', ''], ['Start-up planning', ''], ['Merger decisions', '']]
    },
    J: {
      defs: [['Marginal cost', `The ${kw('extra cost')} of producing one more unit: ${kw('dTC/dQ')}.`], ['Economies of scale', `${kw('Falling long-run average cost')} as the scale of production increases.`], ['Break-even point', `Output where ${kw('total revenue = total cost')}: F/(p − v).`]],
      two: [['Why does MC cut ATC at its minimum?', `<p>When MC < ATC the average falls; when MC > ATC it rises — so they meet at the ${kw('minimum')}.</p>`], ['“Along the learning curve every step increases cost.” True?', `<p>${kw('No')} — unit cost falls with cumulative output.</p>`], ['Give two sources of economies of scale.', `<p>${kw('Specialisation')}, ${kw('bulk buying')}, technical indivisibilities, cheaper finance.</p>`]],
      five: [['For TC = 1000 + 30Q − 15Q² + Q³, derive TFC, TVC, AVC and MC.', '<p>TFC = 1000; TVC = 30Q − 15Q² + Q³; AVC = 30 − 15Q + Q²; MC = 30 − 30Q + 3Q².</p>'], ['A firm has fixed costs 68 500, variable cost 500 per unit and price 1 750. Find TC, TR, the profit function and profit at 500 units.', '<p>TC = 68 500 + 500Q; TR = 1 750Q; π = 1 250Q − 68 500; π(500) = 556 500.</p>']],
      ten: [['Explain the short-run cost curves and their relationship to diminishing returns, then discuss the long-run average cost curve, economies and diseconomies of scale and scope, and the learning curve, with diagrams.', '<p>MP/AP → MC/AVC; MC through minima; AFC falling; LRAC envelope; IRS/CRS/DRS; MES; scope; learning curve falling.</p>']],
      numerical: [['TC = 100 + 10Q. ATC at Q = 20?', '<div class="calc">(100 + 200)/20 = <span class="hl">15</span></div>'], ['90 % learning curve, unit 1 = 50 h. Unit 4?', '<div class="calc">50 × 0.9² = <span class="hl">40.5 h</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions / derivations: 4.</li><li>Relationships and graphs: 4.</li><li>Application: 2.</li></ul>',
      keywords: ['marginal product', 'diminishing returns', 'fixed cost', 'variable cost', 'average cost', 'marginal cost', 'break-even', 'LRAC', 'economies of scale', 'learning curve']
    },
    K: [
      { t: 'mcq', q: 'For TC = 1000 + 30Q − 15Q² + Q³, the marginal cost function is…', o: ['30 − 15Q + Q²', '30 − 30Q + 3Q²', '1000/Q', '30Q − 15Q² + Q³'], a: 1, why: 'dTC/dQ.', no: ['That is AVC.', null, 'That is AFC.', 'That is TVC.'] },
      { t: 'num', q: 'F = 68 500, p = 1 750, v = 500. Profit at 500 units?', a: 556500, tol: 0, why: '1 250 × 500 − 68 500.' },
      { t: 'tf', q: 'True or false: AFC always falls as output rises.', a: true, why: 'Fixed cost spread over more units.' },
      { t: 'fill', q: 'MC cuts ATC at the ____ point of ATC.', a: ['minimum', 'lowest'], why: 'Marginal–average rule.' },
      { t: 'num', q: 'Break-even quantity: F = 10 000, p = 25, v = 15?', a: 1000, tol: 0, why: '10 000/10.' },
      { t: 'scn', q: 'A firm doubles all inputs and output more than doubles. This is…', o: ['Diminishing returns', 'Increasing returns to scale', 'Diseconomies of scale', 'Constant returns'], a: 1, why: 'Long-run economies of scale.', no: ['Short-run concept.', null, 'Opposite.', 'Would exactly double.'] },
      { t: 'order', q: 'Order the derivation from a cost function.', o: ['Identify TFC (constant term)', 'TVC = TC − TFC', 'AVC = TVC/Q and ATC = TC/Q', 'MC = dTC/dQ'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Rent of the factory', 'Fixed cost'], ['Raw materials', 'Variable cost'], ['Bulk-buying discounts', 'Economy of scale'], ['Shared distribution for two products', 'Economy of scope']], why: 'Classification.' },
      { t: 'num', q: '80 % learning curve, unit 1 takes 100 h. Hours for unit 4?', a: 64, tol: 0.01, why: '100 × 0.8².' },
      { t: 'tf', q: 'True or false: diminishing marginal returns is a long-run concept.', a: false, why: 'Short run, with a fixed input.' },
      { t: 'mcq', q: 'The LRAC curve is…', o: ['The sum of SRAC curves', 'The envelope (lower boundary) of SRAC curves', 'Always rising', 'The MC curve'], a: 1, why: 'Best plant for each output.', no: ['No.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain why short-run cost curves are U-shaped and how long-run costs differ.', model: '<p>“In the short run some inputs are fixed. As more labour is added, its <b>marginal product</b> first rises and then falls — the <b>law of diminishing returns</b> — so the extra cost of each unit, <b>marginal cost</b>, falls and then rises. <b>Average fixed cost</b> always falls, and <b>AVC</b> and <b>ATC</b> are U-shaped, with MC cutting them at their <b>minimum</b> points. With a price, profit is (p − v)Q − F and the <b>break-even</b> output is F/(p − v). In the long run the firm can choose its plant: the <b>LRAC</b> is the envelope of short-run curves, falling with <b>economies of scale</b>, flat at constant returns and rising with <b>diseconomies</b>; producing several products together can give <b>economies of scope</b>, and the <b>learning curve</b> lowers unit costs as experience accumulates.”</p>', checklist: ['Fixed input', 'Diminishing returns', 'MC shape', 'MC through minima', 'Break-even', 'LRAC envelope', 'Scale, scope, learning'] },
    M: {
      myths: [['Diminishing returns means output falls.', 'Output still rises, but by less each time.', ''], ['Fixed costs fall with output.', 'Total fixed cost is constant; only AFC falls.', ''], ['MC cuts AVC at its maximum.', 'At its minimum.', ''], ['Bigger is always cheaper.', 'Diseconomies of scale set in eventually.', ''], ['Learning increases cost per step.', 'Unit costs fall along the learning curve.', '']],
      sheet: { def: 'How costs change with output.', flow: 'TP, MP, AP → TFC, TVC, TC → AFC, AVC, ATC, MC → break-even → LRAC → learning', points: ['MP falls (diminishing returns) ⇒ MC rises.', 'MC = AVC, ATC at their minima.', 'Q_BE = F/(p − v).', 'LRAC = envelope of SRAC.', 'Tₙ = T₁ n^{log₂ r}.'], keywords: ['marginal cost', 'average cost', 'break-even', 'economies of scale', 'learning curve'], formula: 'MC = dTC/dQ' }
    }
  });
})();
