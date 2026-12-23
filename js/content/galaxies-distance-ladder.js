/* VisualCS content — galaxies and the cosmic distance ladder: Hubble's proof that spiral nebulae are galaxies, the tuning-fork classification (E0–E7, S0, Sa–Sc, SBa–SBc, Irr), formation by collapse and mergers, standard candles (Cepheid period–luminosity, RR Lyrae, Type Ia supernovae), the ladder rungs, redshift and Hubble's law, the Hubble time, and groups, clusters and superclusters (sections A–M). Simulation: js/viz/galaxies-distance-ladder.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const A = VCS.astro, K = A.K;
  const H0 = 71; // km/s/Mpc
  const TYPES = [['Spiral (S)', 'Sa, Sb, Sc', 'Disk, bulge and arms; Sa broad arms and large bulge, Sc narrow arms and small bulge', '≈ 77% with barred'], ['Barred spiral (SB)', 'SBa, SBb, SBc', 'A bar through the nucleus; the Milky Way is one', 'included above'], ['Lenticular (S0)', 'S0', 'Disk and bulge but no arms; between E and S', '—'], ['Elliptical (E)', 'E0 … E7', 'No arms, little gas or dust, old stars; E0 round, E7 flattest', '≈ 20%'], ['Irregular (Irr)', 'Irr', 'No regular shape; rich in gas and dust; often disturbed', '≈ 3%']];
  /** Elliptical class from apparent axes: n = 10 (1 − b/a). */
  const eClass = (a, b) => 'E' + Math.min(7, Math.round(10 * (1 - b / a)));
  /** Cepheid period–luminosity relation (V band): M = −2.43 (log₁₀P − 1) − 4.05. */
  const cepheidM = P => -2.43 * (Math.log10(P) - 1) - 4.05;
  /** Distance (pc) of a standard candle of absolute magnitude M seen at apparent magnitude m. */
  const candle = (m, M) => A.distFromModulus(m, M);
  const SN1A_M = -19.3, CHANDRA = 1.44;
  /** Distance ratio for two identical candles whose brightness differs by a factor f. */
  const ratioFromBrightness = f => Math.sqrt(f);
  /* Ladder rungs [method, reach (pc), principle]. */
  const LADDER = [['Parallax', 500, 'Geometry: d = 1/p'], ['Spectroscopic parallax', 1e4, 'Spectrum → H-R luminosity → distance'], ['RR Lyrae variables', 1e5, 'All have about the same luminosity'], ['Cepheid variables', 3e7, 'Period → luminosity → distance'], ['Type Ia supernovae', 1e9, 'White dwarf at 1.44 M☉ → fixed peak luminosity'], ['Hubble’s law', 1e10, 'Redshift → velocity → d = v/H₀']];
  const methodsFor = dPc => LADDER.filter(r => r[1] >= dPc).map(r => r[0]);
  /** Hubble's law and redshift helpers. */
  const recession = (dMpc, h = H0) => h * dMpc;
  const zLinear = v => v / K.C;
  const fromZ = (z, h = H0) => { const v = A.vLinear(z); return { v, d: v / h, vRel: A.vRel(z), dRel: A.vRel(z) / h }; };
  const GROUPS = [['Local Group', 'Poor cluster of ≈ 40 galaxies, ≈ 1 Mpc across; Andromeda (M31) largest, Milky Way second, then Triangulum (M33)'], ['Rich cluster', 'Thousands of galaxies, e.g. Coma at ≈ 90 Mpc; ellipticals concentrated in the centre'], ['Supercluster', 'Clusters of clusters, e.g. the Local (Virgo) Supercluster; filaments and voids'], ['Colliding galaxies', 'Tidal tails, starbursts; mergers of spirals can build ellipticals']];
  VCS.galax = { H0, TYPES, eClass, cepheidM, candle, SN1A_M, CHANDRA, ratioFromBrightness, LADDER, methodsFor, recession, zLinear, fromZ, GROUPS };

  VCS.defineTopic('galaxies-distance-ladder', {
    tagline: 'Galaxies come as <b>spirals, ellipticals and irregulars</b> on Hubble’s tuning fork; their distances come from a <b>ladder</b> of standard candles — Cepheids, then Type Ia supernovae — and the farther a galaxy, the faster it recedes: <b>v = H₀ d</b>.',
    A: {
      what: 'In the 1920s the “spiral nebulae” were thought by many to lie inside the Milky Way. Edwin Hubble settled the question with Cepheid variables — pulsating yellow supergiants whose brightness varies with periods from about 1 to 100 days. Henrietta Leavitt had found that their period is tied to their luminosity: the longer the period, the more luminous the star. So a Cepheid’s period gives its absolute magnitude M, comparing with the apparent magnitude m gives the distance through m − M = 5 log₁₀(d/10 pc), and Hubble found Cepheids in Andromeda far beyond the Milky Way — the spiral nebulae are galaxies in their own right. Hubble classified galaxies by appearance on his tuning-fork diagram. Elliptical galaxies (E, about 20%) have no arms, little gas and dust and mostly old stars; they are graded E0 (round) to E7 (flattest) by n = 10(1 − b/a). Spiral galaxies (S) have a disk, bulge and spiral arms that are active star-forming regions; Sa have broad, smooth arms and a large bulge, Sc narrow, open arms and a small bulge. Barred spirals (SBa, SBb, SBc) have a bar running through the nucleus. Spirals and barred spirals make up about 77%. Lenticular galaxies (S0) sit at the fork’s junction: a disk and bulge but no arms. Irregular galaxies (Irr, about 3%) have no regular shape, are rich in gas and dust, and are often disturbed by neighbours, like the Magellanic Clouds. The sequence is not an evolutionary one. Galaxies probably formed from collapsing clouds and the merging of smaller protogalaxies; if star formation used up the gas quickly before a disk formed, an elliptical resulted, while slower star formation left gas to settle into a rotating disk and form a spiral. Collisions and mergers matter too: two spirals that merge, losing their gas, can become an elliptical, which is why giant ellipticals dominate the centres of rich clusters. Measuring distance requires a ladder, each rung calibrating the next. Parallax works to about 500 pc; spectroscopic parallax (spectral type → luminosity from the H-R diagram → distance) to about 10 kpc; RR Lyrae variables (all with about the same luminosity, period 0.3–1.2 days, amplitude 0.5–2 magnitudes) to about 100 kpc; Cepheids to about 30 Mpc; Type Ia supernovae — a white dwarf in a binary that accretes mass past the Chandrasekhar limit of 1.44 M☉ and explodes with nearly the same peak luminosity (M ≈ −19.3) — to about 1 000 Mpc. Standard candles all work the same way: known L (or M) plus measured brightness gives d by the inverse-square law; two identical candles differing in brightness by a factor 10⁴ differ in distance by a factor 100. Beyond that, Hubble’s law is used. Hubble (1929) found that galaxy spectra are redshifted: z = (λ − λ₀)/λ₀, and for small z the recession speed is v = cz (so z = 0.20 means v ≈ 0.20c ≈ 60 000 km/s; at larger z the relativistic formula gives somewhat less). The more distant the galaxy, the greater its speed: v = H₀ d, with v in km/s, d in Mpc and the Hubble constant H₀ ≈ 71 km/s/Mpc (modern measurements give 67–73, an unresolved tension). This is not motion through space but the expansion of the universe itself, and 1/H₀ ≈ 13.8 billion years estimates its age. Galaxies are not spread evenly: they gather into groups, clusters and superclusters. The Local Group is a poor cluster of about 40 galaxies about 1 Mpc across; the Andromeda galaxy M31 (about 0.78 Mpc away) is the largest, the Milky Way second, then Triangulum M33, each with small satellite galaxies. Rich clusters such as Coma (about 90 Mpc away) hold thousands; clusters gather into superclusters separated by huge voids. Rotation curves of other spirals are flat like ours, and cluster galaxies move too fast to be held by visible matter — and gravitational lensing confirms it — so dark matter dominates galaxies and clusters alike.',
      why: 'Galaxies are the building blocks of the universe, and the distance ladder and Hubble’s law are the basis of cosmology; exam questions ask for the classification, Cepheid and supernova distances, and redshift/Hubble-law calculations.',
      problem: 'Classify galaxies and measure their distances, when no single method works over all scales.',
      where: 'Extragalactic surveys, measuring H₀, dark-energy studies, galaxy-evolution research.',
      happens: 'Classify shape → parallax calibrates nearby stars → Cepheids calibrated → Type Ia calibrated on Cepheid galaxies → redshifts + distances → Hubble’s law → distances from redshift alone.',
      model: '<b>A ladder of street lights:</b> pace out the distance to a nearby lamp (parallax), use it to learn how bright that model of lamp really is, then judge far lamps of the same model by how dim they look — and switch to brighter floodlights (supernovae) when the lamps fade out.',
      outcomes: ['Explain how Hubble proved spiral nebulae are galaxies.', 'Classify galaxies on the tuning fork.', 'Use Cepheids and Type Ia supernovae as standard candles.', 'Describe the distance ladder.', 'Apply redshift and Hubble’s law; describe groups and clusters.']
    },
    B: {
      title: 'Reading a Cepheid in a distant galaxy',
      story: 'The Hubble Space Telescope finds a Cepheid in a galaxy that brightens and fades every 30 days. The period–luminosity relation gives its absolute magnitude: M = −2.43 (log 30 − 1) − 4.05 ≈ −5.2. Its average apparent magnitude is 25.0. The distance modulus is m − M = 30.2, so d = 10 × 10^(30.2/5) pc ≈ 11 Mpc. The galaxy’s spectrum shows hydrogen lines redshifted by 0.26%, a speed of about 780 km/s — matching v = 71 × 11. Now a Type Ia supernova explodes in the same galaxy: knowing the distance calibrates its peak brightness, and that calibration lets astronomers measure galaxies a hundred times farther.',
      life: [['🕯️', 'Candle brightness vs distance', 'Inverse square.'], ['🚑', 'Siren pitch dropping', 'Doppler shift.'], ['🍞', 'Raisin bread rising', 'Expanding universe.'], ['🌀', 'Andromeda in a dark sky', 'Nearest big galaxy.'], ['🔭', 'Hubble Space Telescope', 'Cepheids and H₀.']],
      tech: [['Tuning fork', 'Classification', ''], ['Cepheid P–L', '1–100 days', ''], ['Type Ia', '1.44 M☉', ''], ['z = Δλ/λ₀', 'Redshift', ''], ['v = H₀d', 'Hubble’s law', '']],
      map: [['Pacing a lamp', 'Parallax', ''], ['Known lamp model', 'Standard candle', ''], ['Floodlights', 'Supernovae', ''], ['Dimness', 'Apparent magnitude', '']],
      reality: 'The 2011 Nobel Prize went for using Type Ia supernovae to show the expansion is accelerating; Cepheid and supernova measurements of H₀ still disagree with the CMB value.'
    },
    C: {
      intro: 'Each rung calibrates the next.',
      math: `<div class="formula">m − M = 5 log₁₀(d / 10 pc) &nbsp;·&nbsp; M_Cepheid = −2.43(log₁₀P − 1) − 4.05 &nbsp;·&nbsp; M_Ia ≈ −19.3</div>
        <div class="formula">z = (λ − λ₀)/λ₀ &nbsp;·&nbsp; v ≈ cz &nbsp;·&nbsp; v = H₀ d &nbsp;·&nbsp; t_H = 1/H₀ ≈ 13.8 Gyr</div>`,
      diagram: {
        w: 1100, h: 180, title: 'The cosmic distance ladder', desc: 'Parallax to 500 pc, spectroscopic parallax to 10 kpc, RR Lyrae to 100 kpc, Cepheids to 30 Mpc, Type Ia supernovae to 1 000 Mpc, then Hubble’s law.',
        nodes: [['p', 10, 60, 160, 60, 'Parallax', '≤ 500 pc', 'blue'], ['s', 195, 60, 170, 60, 'Spectroscopic', '≤ 10 kpc', 'slate'], ['r', 390, 60, 160, 60, 'RR Lyrae', '≤ 100 kpc', 'amber'], ['c', 575, 60, 160, 60, 'Cepheids', '≤ 30 Mpc', 'red'], ['n', 760, 60, 160, 60, 'Type Ia SNe', '≤ 1 000 Mpc', 'purple'], ['h', 945, 60, 150, 60, 'Hubble’s law', 'd = v/H₀', 'green']],
        edges: [['p', 's', 'calibrates'], ['s', 'r', ''], ['r', 'c', ''], ['c', 'n', ''], ['n', 'h', '']]
      },
      legend: [['blue', 'Geometric'], ['amber', 'Variable stars'], ['purple', 'Supernovae'], ['green', 'Redshift']]
    },
    D: {
      intro: 'Walk the tuning fork, read a Cepheid’s period, climb the ladder, and drag a galaxy outward to see its recession speed, redshift and which methods still reach it.',
      whatif: 'Push a galaxy to 300 Mpc: which rungs still work, and what is its redshift?',
      reality: 'Ranges are round textbook figures; H₀ = 71 km/s/Mpc; the Cepheid relation is a published V-band fit.'
    },
    E: [
      ['Galaxies exist', 'Hubble’s Cepheids in Andromeda.', 'Universe of galaxies.', 'Leavitt', 'Cepheids', 'Distance', 'Types.'],
      ['Classification', 'E0–E7, S0, Sa–Sc, SBa–SBc, Irr.', 'Organise shapes.', 'Tuning fork', 'Images', 'Type', 'Formation.'],
      ['Formation', 'Collapse, mergers.', 'Why types differ.', 'Collisions', 'Gas', 'E or S', 'Candles.'],
      ['Standard candles', 'Cepheids, RR Lyrae, Type Ia.', 'Distances.', 'Chandrasekhar', 'm, M', 'd', 'Ladder.'],
      ['Hubble’s law', 'z, v = H₀d.', 'Expansion.', 'Hubble time', 'Spectrum', 'd', 'Structure.'],
      ['Groups and clusters', 'Local Group, Coma, superclusters.', 'Large-scale structure.', 'Dark matter', 'Positions', 'Web', 'Done.']
    ],
    F: [
      { term: 'Hubble classification', alias: ['hubble classification', 'tuning fork', 'tuning-fork diagram', 'spiral galaxy', 'elliptical galaxy', 'barred spiral', 'lenticular', 'irregular galaxy'], def: 'E0–E7, S0, Sa–Sc, SBa–SBc and Irr on a tuning-fork diagram.', purpose: 'Classify galaxies by shape.', how: 'Flatness for E; arms and bulge for S.', example: 'Milky Way SBbc.', related: 'Galaxy formation', deep: '<p>Not an evolutionary sequence.</p>' },
      { term: 'Cepheid variable', alias: ['cepheid', 'cepheids', 'cepheid variable', 'period-luminosity', 'period–luminosity', 'leavitt'], def: 'Pulsating supergiant whose period gives its luminosity.', purpose: 'Distances to 30 Mpc.', how: 'P → M → m − M → d.', example: 'Hubble in Andromeda.', related: 'Standard candle', deep: '<p>Periods 1–100 days.</p>' },
      { term: 'Standard candle', alias: ['standard candle', 'standard candles', 'rr lyrae', 'distance modulus'], def: 'An object of known luminosity.', purpose: 'Distance from brightness.', how: 'Inverse-square law.', example: '10⁴ times dimmer → 100× farther.', related: 'Distance ladder', deep: '<p>RR Lyrae: all ≈ same luminosity.</p>' },
      { term: 'Type Ia supernova', alias: ['type ia supernova', 'type 1a', 'type ia', 'chandrasekhar limit', 'supernova'], def: 'White dwarf exploding at 1.44 M☉ with a standard peak luminosity.', purpose: 'Distances to ≈ 1 000 Mpc.', how: 'M ≈ −19.3.', example: 'Accelerating expansion.', related: 'Dark energy', deep: '<p>Light-curve shape corrects small variations.</p>' },
      { term: 'Distance ladder', alias: ['distance ladder', 'cosmic distance ladder', 'spectroscopic parallax'], def: 'Overlapping methods, each calibrating the next.', purpose: 'Measure all scales.', how: 'Parallax → … → Hubble’s law.', example: '500 pc → 1 000 Mpc.', related: 'Parallax', deep: '<p>Errors accumulate up the ladder.</p>' },
      { term: 'Redshift and Hubble’s law', alias: ['redshift', 'hubble’s law', 'hubbles law', 'hubble law', 'hubble constant', 'h0', 'hubble time'], def: 'z = Δλ/λ₀; v = H₀d.', purpose: 'Distance from spectra; expansion.', how: 'v ≈ cz for small z.', example: 'z = 0.2 → 60 000 km/s.', related: 'Big Bang', deep: '<p>1/H₀ ≈ 13.8 Gyr.</p>' },
      { term: 'Local Group and clusters', alias: ['local group', 'galaxy cluster', 'supercluster', 'andromeda', 'm31', 'coma cluster'], def: 'Galaxies gather in groups, clusters and superclusters.', purpose: 'Describe large-scale structure.', how: 'Gravity binds them.', example: 'Local Group ≈ 40 galaxies, 1 Mpc.', related: 'Dark matter', deep: '<p>Cluster speeds imply dark matter.</p>' }
    ],
    G: function () {
      const G = VCS.galax, Mc = G.cepheidM(30), d = G.candle(25, Mc), z = G.fromZ(0.2), tH = A.hubbleTime(G.H0);
      const sn = G.candle(20.7, G.SN1A_M);
      return {
        intro: 'Cepheid, supernova and Hubble-law distances.',
        steps: [
          ['Cepheid', `<div class="calc">P = 30 d → M = −2.43(log 30 − 1) − 4.05 = ${Mc.toFixed(2)}\nm = 25.0 → d = 10 × 10^((25 − (${Mc.toFixed(2)}))/5) = ${(d / 1e6).toFixed(2)} Mpc</div>`],
          ['Hubble check', `<div class="calc">v = 71 × ${(d / 1e6).toFixed(2)} = ${G.recession(d / 1e6).toFixed(0)} km/s → z = ${G.zLinear(G.recession(d / 1e6)).toFixed(4)}</div>`],
          ['Brightness ratio', `<div class="calc">identical candles, one 10⁴ times dimmer → √10⁴ = ${G.ratioFromBrightness(1e4)} times farther</div>`],
          ['Redshift', `<div class="calc">z = 0.20 → v = cz = ${z.v.toFixed(0)} km/s (relativistic ${z.vRel.toFixed(0)}) → d = v/H₀ = ${z.d.toFixed(0)} Mpc</div>`],
          ['Hubble time', `<div class="calc">1/H₀ = 3.086 × 10¹⁹ km / 71 km/s = ${tH.toFixed(2)} billion years</div>`]
        ],
        result: `<p>The Cepheid galaxy is ${(d / 1e6).toFixed(1)} Mpc away; a z = 0.2 galaxy is about ${z.d.toFixed(0)} Mpc; the Hubble time is ${tH.toFixed(1)} Gyr.</p>`,
        interpret: 'Each rung extends the reach by a factor of ten to a hundred.',
        tryit: ['A Type Ia supernova (M = −19.3) peaks at m = 20.7. Distance?', `<div class="calc">d = 10 × 10^(40/5) = <span class="hl">${(G.candle(20.7, G.SN1A_M) / 1e6).toFixed(0)} Mpc</span></div>`],
        verify: { Mc, d, v: G.recession(d / 1e6), zv: z.v, zd: z.d, vRel: z.vRel, tH, sn, e: G.eClass(10, 4), m300: G.methodsFor(3e8) }
      };
    },
    H: {
      tables: [
        { title: 'Hubble types', head: ['Type', 'Sub-classes', 'Features', 'Share'], rows: VCS.galax.TYPES },
        { title: 'Distance ladder', head: ['Method', 'Reach', 'Principle'], rows: VCS.galax.LADDER.map(([n, r, p]) => [n, r >= 1e6 ? (r / 1e6).toLocaleString('en') + ' Mpc' : r >= 1e3 ? r / 1e3 + ' kpc' : r + ' pc', p]) }
      ],
      choose: { options: ['Cepheids', 'Type Ia supernovae', 'Hubble’s law'], questions: [['A galaxy at 10 Mpc', [3, 1, 1], [1, 0, 0], 'Within Cepheid reach.'], ['A galaxy at 500 Mpc', [0, 3, 2], [0, 1, 0], 'Beyond Cepheids.'], ['A quasar with z = 2', [0, 0, 3], [0, 0, 1], 'Only redshift.']] }
    },
    I: {
      adv: [['Cross-calibration', 'Overlapping rungs.'], ['Reaches billions of light years', 'Supernovae and redshift.'], ['Simple classification', 'Shapes visible.'], ['Expansion discovered', 'Hubble’s law.']],
      dis: [['Error propagation', 'Each rung inherits errors.'], ['H₀ tension', '67 vs 73.'], ['Dust and crowding', 'Bias brightness.']],
      lim: [['Peculiar velocities', 'Distort nearby v = H₀d.'], ['Shape ≠ history', 'Classification is visual.'], ['Relativistic z', 'v = cz only for small z.']],
      apps: [['Measuring H₀', ''], ['Dark energy', ''], ['Galaxy evolution', ''], ['Mapping the cosmic web', '']]
    },
    J: {
      defs: [['Standard candle', `An object of ${kw('known luminosity')} used to find distance.`], ['Hubble’s law', `Recession speed is ${kw('proportional to distance')}: v = H₀d.`], ['Redshift', `The fractional ${kw('increase in wavelength')}, z = (λ − λ₀)/λ₀.`]],
      two: [['Which galaxies are E7?', `<p>The ${kw('flattest ellipticals')}.</p>`], ['Chandrasekhar limit?', `<p>${kw('1.44 M☉')}.</p>`], ['Galaxy group containing the Milky Way?', `<p>The ${kw('Local Group')}.</p>`]],
      five: [['How did Hubble show spiral nebulae are galaxies?', '<p>Cepheids in Andromeda; P–L gives M; m − M gives a distance far beyond the Milky Way.</p>'], ['Describe the distance ladder.', '<p>Parallax 500 pc → spectroscopic 10 kpc → RR Lyrae 100 kpc → Cepheids 30 Mpc → Type Ia 1 000 Mpc → Hubble’s law.</p>']],
      ten: [['Explain galaxy classification and how distances to galaxies are measured.', '<p>Tuning fork, formation, standard candles, ladder, redshift, Hubble’s law, groups and clusters.</p>']],
      numerical: [['z = 0.20. Speed and distance (H₀ = 71)?', '<div class="calc">v = 0.2 × 299 792 = <span class="hl">60 000 km/s</span>; d = <span class="hl">845 Mpc</span></div>'], ['Hubble time for H₀ = 71?', '<div class="calc"><span class="hl">13.8 Gyr</span></div>']],
      marks: '<ul class="mb-0"><li>Classification: 3.</li><li>Candles and ladder: 4.</li><li>Hubble’s law: 3.</li></ul>',
      keywords: ['Cepheid', 'period–luminosity', 'tuning fork', 'elliptical', 'spiral', 'barred spiral', 'lenticular', 'irregular', 'standard candle', 'RR Lyrae', 'Type Ia', '1.44 M☉', 'distance ladder', 'redshift', 'Hubble’s law', 'H₀', 'Local Group']
    },
    K: [
      { t: 'mcq', q: 'What did Hubble use to show that the Andromeda nebula is a separate galaxy?', o: ['Cepheid variables', 'Type Ia supernovae', 'Parallax', '21-cm radio'], a: 0, why: 'Period–luminosity.', no: [null, 'Later.', 'Too far.', 'No.'] },
      { t: 'num', q: 'A galaxy has redshift z = 0.10. Its recession speed in km/s (v = cz, c = 3 × 10⁵ km/s)?', a: 30000, tol: 100, why: '0.1 × 300 000.' },
      { t: 'num', q: 'Using H₀ = 70 km/s/Mpc, the distance of a galaxy receding at 7 000 km/s in Mpc?', a: 100, tol: 0.5, why: '7 000 / 70.' },
      { t: 'tf', q: 'True or false: an E7 galaxy is rounder than an E0 galaxy.', a: false, why: 'E0 round, E7 flattest.' },
      { t: 'fill', q: 'A Type Ia supernova occurs when a white dwarf exceeds about ____ solar masses.', a: ['1.44', '1.4'], why: 'Chandrasekhar limit.' },
      { t: 'order', q: 'Order the distance methods from shortest to longest reach.', o: ['Parallax', 'Spectroscopic parallax', 'RR Lyrae', 'Cepheids', 'Type Ia supernovae'], why: 'The ladder.' },
      { t: 'mcq', q: 'Two identical Cepheids differ in apparent brightness by a factor of 10 000. Their distance ratio?', o: ['100', '10 000', '10', '1 000'], a: 0, why: '√10 000.', no: [null, 'Inverse square.', 'Too small.', 'No.'] },
      { t: 'match', q: 'Match.', o: [['Sa', 'Large bulge, broad arms'], ['Sc', 'Small bulge, open arms'], ['S0', 'Disk without arms'], ['Irr', 'No regular shape']], why: 'Hubble types.' },
      { t: 'mcq', q: 'Which is the largest galaxy in the Local Group?', o: ['Andromeda (M31)', 'Milky Way', 'Triangulum (M33)', 'Large Magellanic Cloud'], a: 0, why: 'M31.', no: [null, 'Second.', 'Third.', 'A satellite.'] },
      { t: 'scn', q: 'A galaxy is 500 Mpc away. Which method gives its distance best?', o: ['Type Ia supernovae', 'Cepheids', 'RR Lyrae', 'Parallax'], a: 0, why: 'Cepheids reach only ≈ 30 Mpc.', no: [null, 'Too faint.', 'Too faint.', 'Far too far.'] }
    ],
    L: { scenario: 'Explain how galaxies are classified and how their distances are measured.', model: '<p>“Hubble showed with <b>Cepheid variables</b> — whose <b>period gives their luminosity</b> — that spiral nebulae are galaxies. His <b>tuning fork</b> sorts them: <b>ellipticals</b> E0–E7 (≈ 20%), <b>spirals</b> Sa–Sc and <b>barred spirals</b> SBa–SBc (≈ 77%), <b>lenticulars</b> S0 and <b>irregulars</b> (≈ 3%); ellipticals form when gas is used up fast or by mergers. Distances use a <b>ladder</b>: <b>parallax</b> (500 pc), <b>spectroscopic parallax</b> (10 kpc), <b>RR Lyrae</b> (100 kpc), <b>Cepheids</b> (30 Mpc) and <b>Type Ia supernovae</b> — white dwarfs exploding at <b>1.44 M☉</b> (1 000 Mpc); each is a <b>standard candle</b> using m − M = 5 log(d/10). Beyond, <b>redshift</b> z gives v ≈ cz and <b>Hubble’s law</b> v = H₀d with H₀ ≈ 71 km/s/Mpc gives d; 1/H₀ ≈ 13.8 Gyr. Galaxies cluster: the <b>Local Group</b> (≈ 40 galaxies), rich clusters, superclusters.”</p>', checklist: ['Cepheids', 'Period–luminosity', 'Tuning fork', 'E/S/SB/S0/Irr', 'Formation', 'Standard candle', 'Ladder ranges', 'Type Ia 1.44', 'Redshift', 'Hubble’s law', 'Hubble time', 'Local Group'] },
    M: {
      myths: [['The tuning fork is an evolutionary sequence.', 'It is a classification.', ''], ['Galaxies fly apart through space.', 'Space itself expands.', ''], ['One method measures all distances.', 'A ladder of overlapping methods.', ''], ['z = 0.2 means 75 000 km/s.', '0.2c ≈ 60 000 km/s.', ''], ['All galaxies have spiral arms.', 'Ellipticals and irregulars do not.', '']],
      sheet: { def: 'Galaxy types and the ladder of distance methods.', flow: 'parallax → spectroscopic → RR Lyrae → Cepheids → Type Ia → Hubble’s law', points: ['E0–E7, Sa–Sc, SBa–SBc, S0, Irr.', 'Cepheid P → L.', 'Type Ia: 1.44 M☉.', 'v = H₀d, H₀ ≈ 71.', '1/H₀ ≈ 13.8 Gyr.'], keywords: ['Cepheid', 'tuning fork', 'standard candle', 'redshift', 'Hubble'], formula: 'v = H₀ d' }
    }
  });
})();
