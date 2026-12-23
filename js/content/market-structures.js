/* VisualCS content — market structures: perfect competition (price taker, P = MC, shutdown and break-even prices, long-run zero profit), monopoly (MR = MC, markup, deadweight loss), monopolistic competition (short-run profit, long-run tangency and excess capacity), oligopoly (Cournot duopoly, collusion and the prisoner’s dilemma), and efficiency compared (sections A–M). Simulation: js/viz/market-structures.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* A competitive firm with TC = 200 + 20q − 2q² + 0.1q³. */
  const F = { TC: q => 200 + 20 * q - 2 * q * q + 0.1 * q ** 3, MC: q => 20 - 4 * q + 0.3 * q * q, AVC: q => 20 - 2 * q + 0.1 * q * q, ATC: q => 200 / q + 20 - 2 * q + 0.1 * q * q };
  const solve = (f, lo, hi) => { for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; } return (lo + hi) / 2; };
  /** Profit-maximising output of a price taker: P = MC on the rising part of MC, or 0 below the shutdown price. */
  function competitive(P) { const shut = 10; if (P < shut) return { q: 0, profit: -200, P, shut: true }; const q = solve(x => F.MC(x) - P, 6.67, 60); return { q, profit: P * q - F.TC(q), P, atc: F.ATC(q), shut: false }; }
  const shutdownPrice = () => { const q = solve(x => F.MC(x) - F.AVC(x), 6.7, 40); return { q, P: F.AVC(q) }; }, breakEvenPrice = () => { const q = solve(x => F.MC(x) - F.ATC(x), 6.7, 40); return { q, P: F.ATC(q) }; };
  /* Monopoly with demand P = 100 − Q and constant MC = 20. */
  const MON = { a: 100, b: 1, mc: 20 };
  function monopoly(m = MON) { const Qm = (m.a - m.mc) / (2 * m.b), Pm = m.a - m.b * Qm, Qc = (m.a - m.mc) / m.b, Pc = m.mc; return { Qm, Pm, profit: (Pm - m.mc) * Qm, Qc, Pc, CSm: 0.5 * (m.a - Pm) * Qm, CSc: 0.5 * (m.a - Pc) * Qc, DWL: 0.5 * (Qc - Qm) * (Pm - m.mc), lerner: (Pm - m.mc) / Pm, ped: -Pm / (m.b * Qm) }; }
  /* Monopolistic competition: firm demand P = A − 0.5q, ATC = 300/q + 10 + 0.25q. Entry lowers A until profit = 0 (tangency). */
  const MCATC = q => 300 / q + 10 + 0.25 * q, MCMC = q => 10 + 0.5 * q;
  function monoComp(A) { const q = (A - 10) / (2 * 0.5 + 0.5), P = A - 0.5 * q; return { A, q, P, atc: MCATC(q), profit: (P - MCATC(q)) * q }; }
  const longRunA = () => solve(A => monoComp(A).profit, 30, 80);
  /* Cournot duopoly: P = 100 − (q₁ + q₂), MC = 20 → best response qᵢ = (80 − qⱼ)/2. */
  const bestResponse = qj => Math.max(0, (80 - qj) / 2);
  function cournot(n = 30) { const path = [[0, 0]]; let q1 = 0, q2 = 0; for (let k = 0; k < n; k++) { q1 = bestResponse(q2); path.push([q1, q2]); q2 = bestResponse(q1); path.push([q1, q2]); } const Q = q1 + q2, P = 100 - Q; return { q1, q2, Q, P, profitEach: (P - 20) * q1, path }; }
  /* Collusion game: each firm produces 20 (half the monopoly output) or 26.67 (Cournot). */
  function dilemma() { const pay = (a, b) => (100 - a - b - 20) * a, L = 20, H = 80 / 3; return { L, H, LL: [pay(L, L), pay(L, L)], LH: [pay(L, H), pay(H, L)], HL: [pay(H, L), pay(L, H)], HH: [pay(H, H), pay(H, H)] }; }
  VCS.mstruct = { F, competitive, shutdownPrice, breakEvenPrice, MON, monopoly, MCATC, MCMC, monoComp, longRunA, bestResponse, cournot, dilemma };

  const f2 = v => (+v.toFixed(2)).toLocaleString('en');
  VCS.defineTopic('market-structures', {
    tagline: 'How many sellers there are — and how alike their products — decides how prices are set. A <b>perfectly competitive</b> firm takes the price and produces where <b>P = MC</b>; a <b>monopoly</b> restricts output where <b>MR = MC</b> and creates a <b>deadweight loss</b>; <b>monopolistic competition</b> ends with zero profit and excess capacity; <b>oligopolists</b> watch each other and are tempted to <b>collude</b>.',
    A: {
      what: 'Every profit-maximising firm produces where marginal revenue equals marginal cost (MR = MC, with MC rising through MR), and operates in the short run only if price covers average variable cost. Perfect competition: many firms, identical products, free entry and exit, perfect information. Each firm is a price taker facing a horizontal demand curve at the market price, so P = MR = AR and it produces where P = MC; its short-run supply curve is the MC curve above minimum AVC (the shutdown price), and it makes economic profit when P > ATC and losses when P < ATC (break-even at minimum ATC). In the long run entry and exit drive price to minimum ATC: zero economic profit, productive efficiency (lowest-cost production) and allocative efficiency (P = MC). Monopoly: a single seller of a product with no close substitutes and high barriers to entry (patents, control of resources, economies of scale — natural monopoly, legal barriers). The monopolist faces the downward-sloping market demand; for linear demand P = a − bQ, MR = a − 2bQ. It produces where MR = MC and charges the price on the demand curve, so Q_m < Q_c and P_m > MC: consumer surplus falls, producer surplus rises, and a deadweight loss appears. Market power is measured by the Lerner index (P − MC)/P = 1/|PED|; a monopolist always operates on the elastic part of demand. Price discrimination can capture more consumer surplus. Monopolistic competition: many firms selling differentiated products with free entry; each faces a downward-sloping demand and sets MR = MC, possibly earning short-run profit, but entry shifts each firm’s demand down until it is tangent to ATC: zero long-run profit, P > MC and output below minimum-ATC (excess capacity), with advertising and product differentiation. Oligopoly: a few interdependent firms, high barriers; outcomes depend on strategy. In the Cournot model each firm chooses output as a best response to rivals; the equilibrium lies between monopoly and competition. Collusion (cartels) raises joint profit but each firm has an incentive to cheat — a prisoner’s dilemma — so cartels are unstable and usually illegal; kinked demand, price leadership and game theory describe other behaviour.',
      why: 'Market structure determines prices, profits, innovation and consumer welfare. It underpins competition law, regulation of utilities, pricing strategy and the analysis of platforms, telecoms and energy markets.',
      problem: 'Predict price, output, profit and efficiency under different degrees of competition.',
      where: 'Agricultural and commodity markets (near-perfect competition), utilities and patented drugs (monopoly), restaurants and clothing (monopolistic competition), telecoms, airlines, cement and soft drinks (oligopoly), competition-authority decisions.',
      happens: 'Identify the structure (number of firms, product, barriers) → derive the firm’s demand and MR → set MR = MC → read price from demand → compare with ATC for profit → long run: entry/exit or barriers → compare efficiency (P vs MC, output vs minimum ATC, DWL).',
      model: '<b>Vegetable stalls, the only bridge, a street of cafés and three phone companies:</b> a vegetable seller charging a rupee above the market sells nothing (price taker). The owner of the only toll bridge picks the toll that maximises profit and fewer people cross than would at cost (monopoly). Each café is a little different and can charge a bit more, but new cafés keep opening until nobody earns more than normal profit. The three phone companies watch each other’s every move — and would all love to agree on high prices.',
      outcomes: ['Describe the characteristics of the four market structures.', 'Find a price taker’s output, profit, shutdown and break-even prices.', 'Find monopoly output and price with MR = MC and compute the deadweight loss.', 'Explain the long-run tangency in monopolistic competition.', 'Find a Cournot equilibrium and explain the collusion dilemma.', 'Compare productive and allocative efficiency across structures.']
    },
    B: {
      title: 'Four ways to sell',
      story: 'A small workshop sells in a competitive market. At a market price of 40 it produces where MC = 40, about 17 units, and earns an economic profit of about 227 because its average cost there is only 26.8. If the price fell below 25.81 (minimum ATC) it would make losses, and below 10 (minimum AVC) it would shut down. A monopolist facing P = 100 − Q with MC = 20 produces where MR = 100 − 2Q = 20: 40 units at a price of 60, a profit of 1 600. Competition would give 80 units at 20; the monopoly cuts consumer surplus from 3 200 to 800 and leaves a deadweight loss of 800. A café in a busy street first earns profit, but new cafés open until its demand just touches its average-cost curve: zero profit at a price above marginal cost and below-capacity output. Two phone companies facing P = 100 − (q₁ + q₂) settle at 26.7 units each and a price of 46.7 (Cournot); by colluding at 20 units each they would earn 800 each instead of 711 — but each would gain by secretly producing more, so the cartel falls apart.',
      life: [['🥬', 'Vegetable market', 'Price takers.'], ['🌉', 'Only toll bridge', 'Monopoly.'], ['☕', 'A street of cafés', 'Monopolistic competition.'], ['📱', 'Three mobile operators', 'Oligopoly.'], ['🤫', 'Secret price agreement', 'Cartel and cheating.']],
      tech: [['P = MC', 'Competitive output', ''], ['MR = MC', 'Profit maximisation', ''], ['MR = a − 2bQ', 'Linear demand', ''], ['(P − MC)/P', 'Lerner index', ''], ['qᵢ = (80 − qⱼ)/2', 'Cournot best response', '']],
      map: [['Market price', 'Horizontal demand for the firm', ''], ['Toll setting', 'MR = MC', ''], ['Cafés opening', 'Entry', ''], ['Watching rivals', 'Strategic interdependence', '']],
      reality: 'Competition authorities measure concentration with HHI, investigate cartels, and regulate natural monopolies (electricity grids, water) with price caps.'
    },
    C: {
      intro: 'One rule — MR = MC — applied to different demand curves.',
      math: `<div class="formula">competition: P = MR = MC; shutdown P &lt; min AVC; long run P = min ATC &nbsp;&nbsp; monopoly: MR = a − 2bQ = MC, P from demand</div>
        <div class="formula" style="font-size:1rem">DWL = ½(Q_c − Q_m)(P_m − MC) &nbsp;&nbsp; Lerner (P − MC)/P = 1/|PED| &nbsp;&nbsp; Cournot: qᵢ = (a − c − qⱼ)/2b</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The spectrum of market structures', desc: 'From many price-taking firms to a single seller: as market power grows, price rises above marginal cost and output falls below the efficient level. Monopolistic competition and oligopoly lie in between.',
        nodes: [['pc', 10, 70, 200, 60, 'Perfect competition', 'many · identical · price taker', 'green'], ['mc', 250, 70, 220, 60, 'Monopolistic competition', 'many · differentiated', 'blue'], ['ol', 510, 70, 200, 60, 'Oligopoly', 'few · interdependent', 'amber'], ['mo', 750, 70, 160, 60, 'Monopoly', 'one · barriers', 'red'], ['ef', 950, 70, 140, 60, 'Efficiency ↓', 'P − MC ↑, DWL ↑', 'slate']],
        edges: [['pc', 'mc', ''], ['mc', 'ol', ''], ['ol', 'mo', ''], ['mo', 'ef', '']]
      },
      legend: [['green', 'Competitive'], ['blue', 'Differentiated'], ['amber', 'Strategic'], ['red', 'Market power']]
    },
    D: {
      intro: 'Set the market price and watch a competitive firm choose output, profit or shut down; trace its supply curve; find the monopoly’s MR = MC with its deadweight loss; see a monopolistic competitor reach long-run tangency; iterate Cournot best responses; and compare structures.',
      whatif: 'Move the market-price slider: above 25.81 the firm profits, between 10 and 25.81 it loses money but keeps producing, below 10 it shuts down.',
      reality: 'Outputs solve P = MC and MR = MC exactly; Cournot iterations converge to the analytical equilibrium 80/3.'
    },
    E: [
      ['Perfect competition: the firm', 'Price taker: produce where P = MC.', 'Short-run profit or loss.', 'Horizontal demand', 'Market price, costs', 'q, profit', 'When to stop?'],
      ['Shutdown, supply and the long run', 'Shut below min AVC; entry drives P to min ATC.', 'Supply curve, zero long-run profit.', 'Free entry/exit', 'Cost curves', 'Supply curve', 'One seller.'],
      ['Monopoly', 'MR = MC, price from demand.', 'Market power and DWL.', 'MR below demand', 'Demand, MC', 'Q_m, P_m, DWL', 'Many differentiated sellers.'],
      ['Monopolistic competition', 'Short-run profit, long-run tangency.', 'Differentiation and excess capacity.', 'Entry shifts demand down', 'Firm demand, ATC', 'Zero profit, P > MC', 'Few sellers.'],
      ['Oligopoly', 'Cournot best responses; collusion.', 'Strategic interdependence.', 'Nash equilibrium, prisoner’s dilemma', 'Rivals’ outputs', 'Equilibrium, cartel incentives', 'Compare.'],
      ['Efficiency compared', 'P vs MC, output vs min ATC.', 'Welfare and policy.', 'Allocative and productive efficiency', 'All models', 'Ranking', 'Done.']
    ],
    F: [
      { term: 'Perfect competition', alias: ['perfect competition', 'perfectly competitive', 'price taker', 'competitive market'], def: 'Many sellers of identical products, free entry, perfect information; each firm takes the market price.', purpose: 'Benchmark of efficiency.', how: 'P = MR = MC.', example: 'At P = 40, q ≈ 17.2.', related: 'Long-run equilibrium', deep: '<p>Raising price even slightly above the market loses all sales.</p>' },
      { term: 'Shutdown and break-even prices', alias: ['shutdown point', 'shutdown price', 'break even price', 'short run supply curve'], def: 'Shutdown at P < min AVC; break-even at P = min ATC.', purpose: 'Short-run decisions.', how: 'MC cuts AVC and ATC at their minima.', example: 'Shutdown 10, break-even 25.81.', related: 'Supply curve', deep: '<p>Between the two the firm loses money but less than its fixed costs.</p>' },
      { term: 'Monopoly', alias: ['monopoly', 'monopolist', 'barriers to entry', 'natural monopoly', 'price maker'], def: 'Single seller, no close substitutes, high barriers.', purpose: 'Market power analysis.', how: 'MR = MC; P from demand; DWL.', example: 'Q = 40, P = 60, DWL = 800.', related: 'Lerner index', deep: '<p>Natural monopolies arise when economies of scale cover the whole market.</p>' },
      { term: 'Marginal revenue', alias: ['marginal revenue', 'mr', 'mr = mc', 'profit maximisation', 'profit maximization'], def: 'Extra revenue from one more unit; MR = a − 2bQ for P = a − bQ.', purpose: 'Profit-maximising output.', how: 'Set MR = MC.', example: '100 − 2Q = 20.', related: 'Elasticity', deep: '<p>MR = P(1 − 1/|PED|), so MR > 0 only where demand is elastic.</p>' },
      { term: 'Monopolistic competition', alias: ['monopolistic competition', 'product differentiation', 'excess capacity', 'tangency'], def: 'Many firms, differentiated products, free entry.', purpose: 'Most retail and service markets.', how: 'Long run: demand tangent to ATC, zero profit.', example: 'Cafés, salons, clothing brands.', related: 'Advertising', deep: '<p>Excess capacity: firms produce below minimum-ATC output.</p>' },
      { term: 'Oligopoly and Cournot equilibrium', alias: ['oligopoly', 'duopoly', 'cournot', 'nash equilibrium', 'best response', 'kinked demand'], def: 'Few interdependent firms; Cournot: each picks output as a best response to rivals.', purpose: 'Strategic markets.', how: 'Solve qᵢ = (a − c − qⱼ)/2b simultaneously.', example: 'qᵢ = 26.7, P = 46.7.', related: 'Game theory', deep: '<p>With n Cournot firms, total output approaches the competitive level as n grows.</p>' },
      { term: 'Collusion and the prisoner’s dilemma', alias: ['collusion', 'cartel', 'prisoners dilemma', "prisoner's dilemma", 'game theory'], def: 'Firms jointly restrict output; each has an incentive to cheat.', purpose: 'Why cartels are unstable.', how: 'Payoff matrix: cheating is a dominant strategy.', example: '800 each colluding vs 711 Cournot; cheater earns 889.', related: 'Competition law', deep: '<p>Repeated interaction and punishment strategies can sustain collusion.</p>' }
    ],
    G: function () {
      const S = VCS.mstruct, c = S.competitive(40), sd = S.shutdownPrice(), be = S.breakEvenPrice(), m = S.monopoly(), A = S.longRunA(), lr = S.monoComp(A), cn = S.cournot(), d = S.dilemma();
      return {
        intro: 'Competitive firm TC = 200 + 20q − 2q² + 0.1q³; monopoly demand P = 100 − Q, MC = 20; café demand P = A − 0.5q, ATC = 300/q + 10 + 0.25q; duopoly P = 100 − (q₁ + q₂), MC = 20.',
        steps: [
          ['Price taker at P = 40', `<div class="calc">MC = 20 − 4q + 0.3q² = 40 → q = ${f2(c.q)}\nATC(q) = ${f2(c.atc)} → profit = (40 − ${f2(c.atc)}) × ${f2(c.q)} = ${f2(c.profit)}\nshutdown price = min AVC = ${f2(sd.P)} (q = ${f2(sd.q)}); break-even price = min ATC = ${f2(be.P)} (q = ${f2(be.q)})</div>`],
          ['Monopoly', `<div class="calc">MR = 100 − 2Q = 20 → Q_m = ${f2(m.Qm)}, P_m = ${f2(m.Pm)}, profit ${f2(m.profit)}\ncompetitive: Q_c = ${f2(m.Qc)}, P_c = ${f2(m.Pc)}\nCS ${f2(m.CSc)} → ${f2(m.CSm)}, DWL = ½(80 − 40)(60 − 20) = ${f2(m.DWL)}\nLerner = (60 − 20)/60 = ${f2(m.lerner)} = 1/|PED| with PED = ${f2(m.ped)}</div>`],
          ['Monopolistic competition long run', `<div class="calc">entry lowers the demand intercept to A = ${f2(A)}\nMR = MC → q = ${f2(lr.q)}, P = ${f2(lr.P)} = ATC = ${f2(lr.atc)} (zero profit)\nMC at q = ${f2(S.MCMC(lr.q))} &lt; P; min ATC at q = 34.6 → excess capacity</div>`],
          ['Cournot duopoly', `<div class="calc">best response qᵢ = (80 − qⱼ)/2 → q₁ = q₂ = ${f2(cn.q1)}\nQ = ${f2(cn.Q)}, P = ${f2(cn.P)}, profit each ${f2(cn.profitEach)}</div>`],
          ['Collusion dilemma', `<div class="calc">both produce 20 (cartel): ${f2(d.LL[0])} each\none cheats with 26.67: cheater ${f2(d.HL[0])}, loyal ${f2(d.HL[1])}\nboth 26.67 (Cournot): ${f2(d.HH[0])} each → cheating is a dominant strategy</div>`]
        ],
        result: `<p>Output rises and price falls as competition increases: monopoly 40 at 60, duopoly 53.3 at 46.7, competition 80 at 20.</p>`,
        interpret: 'Monopoly and oligopoly set P > MC (allocative inefficiency); monopolistic competition also produces below minimum ATC (excess capacity); only perfect competition achieves both efficiencies in the long run.',
        tryit: ['Demand P = 120 − 2Q, MC = 40. Monopoly Q and P?', '<div class="calc">MR = 120 − 4Q = 40 → Q = <span class="hl">20</span>, P = <span class="hl">80</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Market structures compared', head: ['Feature', 'Perfect competition', 'Monopolistic competition', 'Oligopoly', 'Monopoly'], rows: [['Number of firms', 'Very many', 'Many', 'Few', 'One'], ['Product', 'Identical', 'Differentiated', 'Identical or differentiated', 'Unique'], ['Entry barriers', 'None', 'Low', 'High', 'Very high'], ['Price setting', 'Price taker', 'Some power', 'Interdependent', 'Price maker'], ['Long-run profit', 'Zero', 'Zero', 'Can be positive', 'Positive'], ['P vs MC', 'P = MC', 'P > MC', 'P > MC', 'P > MC']] },
        { title: 'Monopoly vs monopolistic competition', head: ['', 'Monopoly', 'Monopolistic competition'], rows: [['Similarities', 'Downward-sloping demand, MR = MC, P > MC', 'Downward-sloping demand, MR = MC, P > MC'], ['Entry', 'Blocked', 'Free'], ['Long-run profit', 'Positive', 'Zero (tangency)'], ['Substitutes', 'None close', 'Many close']] }
      ],
      choose: { options: ['Perfect competition', 'Monopoly', 'Oligopoly'], questions: [['National electricity grid', [0, 3, 1], [0, 1, 0], 'Natural monopoly.'], ['Wheat farmers', [3, 0, 0], [1, 0, 0], 'Identical product, many sellers.'], ['Three mobile network operators', [0, 1, 3], [0, 0, 1], 'Few interdependent firms.']] }
    },
    I: {
      adv: [['One unifying rule', 'MR = MC.'], ['Efficiency benchmarks', 'P = MC, min ATC.'], ['Guides regulation', 'DWL, Lerner index.'], ['Strategy insight', 'Game theory.']],
      dis: [['Idealised assumptions', 'Perfect information.'], ['Hard to measure costs', 'MC rarely observed.'], ['Oligopoly has many models', 'No single prediction.']],
      lim: [['Static', 'Ignores innovation.'], ['Monopoly can fund R&D', 'Dynamic efficiency.'], ['Real markets mix features', 'Platforms, networks.']],
      apps: [['Competition law', ''], ['Utility regulation', ''], ['Pricing strategy', ''], ['Industry analysis', '']]
    },
    J: {
      defs: [['Price taker', `A firm that ${kw('accepts the market price')} because its output is too small to affect it.`], ['Deadweight loss of monopoly', `Surplus lost because the monopolist ${kw('restricts output')} below the competitive level.`], ['Monopolistic competition', `Many firms selling ${kw('differentiated')} products with ${kw('free entry')}.`]],
      two: [['Why is a competitive firm’s demand horizontal?', `<p>It can sell any quantity at the ${kw('market price')} and nothing above it.</p>`], ['When should a firm shut down in the short run?', `<p>When price is below ${kw('minimum AVC')}.</p>`], ['Why are cartels unstable?', `<p>Each member gains by ${kw('cheating')} — a prisoner’s dilemma.</p>`]],
      five: [['Explain how monopoly affects economic efficiency, with a diagram.', '<p>MR = MC gives Q_m < Q_c, P_m > MC; CS falls, PS rises, deadweight loss triangle; allocative inefficiency; possibly productive inefficiency.</p>'], ['Compare monopoly and monopolistic competition.', '<p>Both face downward demand, set MR = MC with P > MC; monopoly has barriers and long-run profit; monopolistic competition has free entry, zero long-run profit and excess capacity.</p>']],
      ten: [['Compare the four market structures in terms of characteristics, price and output decisions, short- and long-run profits and efficiency, using diagrams and the numerical examples of a price taker, a monopolist and a Cournot duopoly.', '<p>Characteristics table; P = MC vs MR = MC; profits; DWL; Cournot between monopoly and competition; efficiency ranking.</p>']],
      numerical: [['P = 80 − Q, MC = 20. Monopoly profit (no fixed cost)?', '<div class="calc">Q = 30, P = 50 → (50 − 20) × 30 = <span class="hl">900</span></div>'], ['Lerner index when P = 50, MC = 30?', '<div class="calc"><span class="hl">0.4</span></div>']],
      marks: '<ul class="mb-0"><li>Characteristics: 3.</li><li>Diagrams and decisions: 4.</li><li>Efficiency discussion: 3.</li></ul>',
      keywords: ['price taker', 'MR = MC', 'shutdown', 'break-even', 'monopoly', 'deadweight loss', 'monopolistic competition', 'excess capacity', 'oligopoly', 'Cournot', 'collusion']
    },
    K: [
      { t: 'mcq', q: 'A perfectly competitive firm maximises profit where…', o: ['P = AVC', 'P = MC', 'MR = 0', 'P = ATC always'], a: 1, why: 'P = MR = MC.', no: ['Shutdown point.', null, 'Revenue maximisation.', 'Only in the long run.'] },
      { t: 'num', q: 'Monopoly: P = 100 − Q, MC = 20. Profit-maximising quantity?', a: 40, tol: 0, why: '100 − 2Q = 20.' },
      { t: 'tf', q: 'True or false: monopolistically competitive firms earn zero economic profit in the long run.', a: true, why: 'Entry until tangency.' },
      { t: 'fill', q: 'A firm should shut down in the short run if price is below minimum average ____ cost.', a: ['variable'], why: 'AVC.' },
      { t: 'num', q: 'Monopoly Q 40, P 60, competitive Q 80, MC 20. Deadweight loss?', a: 800, tol: 0, why: '½ × 40 × 40.' },
      { t: 'scn', q: 'Two firms agree to restrict output, but each can secretly produce more. What happens?', o: ['They stay at the agreement', 'Each has an incentive to cheat', 'Price rises further', 'They become perfectly competitive'], a: 1, why: 'Prisoner’s dilemma.', no: ['Unstable.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order the monopoly analysis.', o: ['Write demand P = a − bQ', 'Derive MR = a − 2bQ', 'Set MR = MC to find Q', 'Read P from the demand curve and compute profit'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Many firms, identical product', 'Perfect competition'], ['One firm, barriers', 'Monopoly'], ['Few interdependent firms', 'Oligopoly'], ['Many firms, differentiated', 'Monopolistic competition']], why: 'Structures.' },
      { t: 'num', q: 'Cournot duopoly, P = 100 − (q₁ + q₂), MC = 20. Output of each firm (2 d.p.)?', a: 26.67, tol: 0.01, why: '80/3.' },
      { t: 'tf', q: 'True or false: a monopolist sets price on the inelastic part of the demand curve.', a: false, why: 'MR > 0 requires elastic demand.' },
      { t: 'mcq', q: 'Which structure achieves both allocative and productive efficiency in the long run?', o: ['Monopoly', 'Oligopoly', 'Monopolistic competition', 'Perfect competition'], a: 3, why: 'P = MC = min ATC.', no: ['P > MC.', 'P > MC.', 'Excess capacity.', null] }
    ],
    L: { scenario: 'Explain how price and output are determined in perfect competition and monopoly, and why monopoly is inefficient.', model: '<p>“Every firm maximises profit where <b>MR = MC</b>. A perfectly competitive firm is a <b>price taker</b>: its demand is horizontal at the market price, so MR = P and it produces where <b>P = MC</b>; it shuts down if P is below <b>minimum AVC</b>, and in the long run <b>entry</b> drives price to <b>minimum ATC</b> with zero economic profit. A <b>monopolist</b> faces the downward-sloping market demand, so MR lies below demand; setting MR = MC gives a lower quantity and a price above MC. Consumer surplus falls, producer surplus rises and a <b>deadweight loss</b> appears — trades worth more than their cost no longer happen. Barriers to entry keep the monopoly’s profit in the long run.”</p>', checklist: ['MR = MC rule', 'Price taker', 'Shutdown', 'Long-run zero profit', 'Monopoly MR below demand', 'P > MC', 'Deadweight loss'] },
    M: {
      myths: [['Monopolists charge the highest possible price.', 'They choose the profit-maximising price where MR = MC.', ''], ['Competitive firms make big profits in the long run.', 'Entry drives economic profit to zero.', ''], ['A firm making a loss should shut immediately.', 'Only if price is below AVC.', ''], ['Oligopolies always collude.', 'Collusion is unstable and illegal.', ''], ['Monopolistic competition is the same as monopoly.', 'Free entry makes long-run profit zero.', '']],
      sheet: { def: 'Price and output under different competition.', flow: 'structure → firm demand & MR → MR = MC → price → profit → long run → efficiency', points: ['Competition: P = MC; shut if P < min AVC.', 'Long run competition: P = min ATC.', 'Monopoly: MR = a − 2bQ = MC; DWL.', 'Monopolistic competition: tangency, excess capacity.', 'Cournot: qᵢ = (a − c − qⱼ)/2b.'], keywords: ['price taker', 'MR = MC', 'DWL', 'tangency', 'Cournot'], formula: 'MR = MC' }
    }
  });
})();
