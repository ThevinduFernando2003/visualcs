/* VisualCS content — cosmology and life in the universe: the Big Bang and its evidence (expansion, CMB, light elements), the cosmological principle, special and general relativity (time dilation, equivalence, curvature, gravitational waves), cosmic timeline and the origin of heavy elements, dark matter and dark energy, look-back time, life and the second law, DNA information, evolution phases, the anthropic principle, impacts and extinctions, and the Drake equation and SETI (sections A–M). Simulation: js/viz/cosmology-life.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const A = VCS.astro, K = A.K;
  const AGE = 13.8, T_CMB = 2.725, Z_CMB = 1100;
  /* Cosmic timeline [time after the Big Bang, event]. */
  const TIMELINE = [['10⁻³⁶ s', 'Inflation: rapid expansion smooths the universe'], ['1 s', 'Protons and neutrons; neutrinos decouple'], ['≈ 3 min', 'Nucleosynthesis at ≈ 10⁹ K: hydrogen, helium (≈ 25% by mass), traces of lithium'], ['380 000 yr', 'Atoms form at ≈ 3 000 K; light released → CMB'], ['≈ 200 Myr', 'First stars burn H and He into C, O, Fe'], ['≈ 2 Gyr', 'Denser regions collapse into galaxies'], ['9.2 Gyr', 'Sun and Earth form from recycled heavy elements'], ['13.8 Gyr', 'Today']];
  /** CMB: Wien peak today and the temperature at redshift z (T ∝ 1 + z). */
  const cmbPeak = (T = T_CMB) => A.wien(T);
  const tempAt = z => T_CMB * (1 + z);
  /** Special relativity: Lorentz factor, moving-clock time for a stay-at-home time t. */
  const dilation = (beta, t) => ({ gamma: A.gamma(beta), moving: t / A.gamma(beta) });
  /** Equivalence principle: an acceleration a in g units. */
  const gUnits = a => a / 9.81;
  /** Look-back time: light from d light years left d years ago. */
  const lookback = dLy => dLy;
  /** DNA information: bases → raw bits (2 per base), useful bits and percentage. */
  function dna(bases = 3e9, useful = 1e8) { return { raw: bases * 2, useful, pct: useful / bases * 100 }; }
  const EVOLUTION = [['Earth stable and cool', '4.0 Gyr ago'], ['First life (fossils)', '3.5 Gyr ago — only ≈ 500 Myr later'], ['Single cell → multicellular', '≈ 2.5 Gyr'], ['Fish → reptiles → mammals', '≈ 1 Gyr'], ['Early mammals → humans', '≈ 100 Myr'], ['External transmission (writing)', 'last ≈ 10 000 years; doubling every 10–20 years']];
  /** Drake equation presets. */
  const DRAKE = { optimistic: { R: 10, fp: 0.5, ne: 2, fl: 1, fi: 0.01, fc: 0.01, L: 10000 }, pessimistic: { R: 10, fp: 0.5, ne: 2, fl: 1, fi: 0.001, fc: 0.01, L: 500 } };
  const DRAKE_TERMS = [['R*', 'Star-formation rate in the Galaxy (stars per year)'], ['fp', 'Fraction of stars with planets'], ['ne', 'Habitable planets per planetary system'], ['fl', 'Fraction of those where life arises'], ['fi', 'Fraction of life that becomes intelligent'], ['fc', 'Fraction of intelligent life that communicates'], ['L', 'Lifetime of a communicating civilisation (years)']];
  const drake = p => A.drake(p);
  /** Mean separation (ly) between N civilisations spread through a disk of radius 50 000 ly and thickness 1 000 ly. */
  const separation = N => Math.cbrt(Math.PI * 50000 * 50000 * 1000 / Math.max(N, 1e-9));
  VCS.cosmo = { AGE, T_CMB, Z_CMB, TIMELINE, cmbPeak, tempAt, dilation, gUnits, lookback, dna, EVOLUTION, DRAKE, DRAKE_TERMS, drake, separation };

  VCS.defineTopic('cosmology-life', {
    tagline: 'The universe began <b>13.8 billion years ago</b> in a hot Big Bang — its afterglow is the <b>2.7 K microwave background</b> — stars forged the carbon we are made of, and the <b>Drake equation</b> asks how many other civilisations share the Galaxy.',
    A: {
      what: 'Cosmology studies the universe as a whole. The cosmological principle assumes it is homogeneous (no special place) and isotropic (no special direction) on large scales; the Earth is not central, extending Copernicus’ heliocentric view. Three pillars support the Big Bang: Hubble’s law shows the universe is expanding, so it was once denser and hotter; the cosmic microwave background (CMB), discovered by Penzias and Wilson in 1965, is near-perfect blackbody radiation at 2.725 K arriving equally from every direction, peaking at about 1.06 mm by Wien’s law — light released about 380 000 years after the Big Bang when the universe cooled to about 3 000 K and atoms formed, since stretched by a factor of about 1 100; and the observed abundance of light elements (about 75% hydrogen, 25% helium by mass) matches nucleosynthesis in the first few minutes, when the temperature was about 10⁹ K, a hundred times that of the Sun’s core. The universe is about 13.8 billion years old (1/H₀ gives a similar figure). Einstein’s relativity underlies it all. Special relativity makes the speed of light the absolute quantity, the same for all observers, so time and space are relative: a moving clock runs slow by the Lorentz factor γ = 1/√(1 − v²/c²) — at 0.8c, γ = 5/3, so 10 years at home are 6 years on the ship. General relativity replaced Newton’s “action at a distance” with gravity as the curvature of space-time by mass and energy. Its equivalence principle says gravity and acceleration are indistinguishable locally: accelerating at 10 m/s² in deep space feels exactly like standing on Earth. It predicts light bending, gravitational time dilation (corrected in GPS), black holes, and gravitational waves — ripples in space-time from accelerating masses such as merging black holes, first detected by LIGO in 2015. The expansion itself carries a cosmological constant: in 1998 Type Ia supernovae showed the expansion is accelerating, driven by dark energy (about 68% of the universe), while dark matter (about 27%) holds galaxies and clusters together and ordinary matter is only about 5%. Whether gravity will one day halt and reverse the expansion (a “big crunch”) depends on this balance; with dark energy, expansion is expected to continue forever. No carbon existed after the Big Bang — only hydrogen, helium and a little lithium. Slightly denser regions collapsed into stars and galaxies. The first stars fused hydrogen and helium into carbon, oxygen and iron; massive stars ended as supernovae, collapsing their cores into neutron stars (where protons and electrons combine into neutrons) or black holes and scattering heavy elements; elements beyond iron are made by rapid neutron capture in supernovae and neutron-star mergers. The Sun and Earth formed 4.6 billion years ago from this recycled material — we are made of star stuff. Because light takes time to travel, looking far is looking back: an alien 70 million light years away looking at Earth now would see it as it was 70 million years ago, with dinosaurs. Life must respect the second law of thermodynamics — total entropy always increases — but order can grow locally if disorder in the surroundings grows more. Life can be defined as an ordered system that sustains itself against disorder and reproduces, converting ordered energy (food, sunlight) into disordered heat. It needs genes (instructions) and metabolism (the mechanism); on Earth it is based on carbon chains, which have the richest chemistry. DNA (Watson and Crick, 1953, building on Rosalind Franklin’s X-ray work) is a double helix linking pairs of bases — adenine–thymine and guanine–cytosine — so each strand defines the other and can be copied. Human DNA has about 3 × 10⁹ bases, but only about 100 million bits (≈ 3%) of useful information. Life appeared on Earth at least 3.5 billion years ago, only ≈ 500 million years after it became habitable, suggesting it arises readily; panspermia (seeds from space) is unlikely to survive radiation and only moves the question, and an RNA world may have preceded DNA. Darwinian evolution was slow — 2.5 billion years from single cells to multicellular life, 1 billion through fish and reptiles to mammals, then about 100 million years from early mammals to us, changing only a few million bits (≈ 1 bit per year). With language and writing we entered the external transmission phase: knowledge in books and digital stores now doubles every 10–20 years while our brains still evolve on Darwinian timescales, and self-designed evolution (genetic engineering) may follow. The anthropic principle notes that constants are finely tuned for carbon to exist — and that we could only find ourselves in such a universe. Intelligence may be rare: it took a long collision-free period; an impact 65 million years ago ended the dinosaurs, and large impacts may come roughly every 20 million years (comet Shoemaker–Levy 9 hit Jupiter in 1994). Exoplanets are now common — first around a pulsar, then thousands around normal stars. The Drake equation N = R* · fp · ne · fl · fi · fc · L estimates communicating civilisations in the Galaxy: optimistic values give about 10, pessimistic ones far less than 1. SETI listens, especially in the quiet “water hole” between the hydrogen (1.42 GHz) and hydroxyl (1.66 GHz) lines; so far there is no sign of intelligent life elsewhere.',
      why: 'Cosmology tells us where everything — including the atoms in our bodies — came from, and the search for life asks whether we are alone; exam questions ask about Big Bang evidence, relativity, heavy-element origins, look-back time, DNA information and the Drake equation.',
      problem: 'Explain the origin and fate of the universe and estimate the chances of life elsewhere.',
      where: 'Cosmology missions (COBE, WMAP, Planck), gravitational-wave observatories, astrobiology, exoplanet and SETI searches.',
      happens: 'Big Bang → inflation → nucleosynthesis → CMB → first stars → heavy elements → galaxies → Sun and Earth → life → evolution → intelligence → search for others.',
      model: '<b>A rising loaf of raisin bread:</b> as the dough expands, every raisin moves away from every other, and the farther apart two raisins are, the faster they separate — no raisin is the centre.',
      outcomes: ['Give the evidence for the Big Bang.', 'Explain time dilation, the equivalence principle and gravitational waves.', 'Describe the origin of heavy elements and look-back time.', 'Relate life to the second law and DNA information.', 'Apply the Drake equation.']
    },
    B: {
      title: 'What would an alien see?',
      story: 'An alien astronomer in a galaxy 70 million light years away points a powerful telescope at Earth right now. The light reaching it left Earth 70 million years ago, so it sees dinosaurs, five million years before the asteroid that ended them. Look further and you look further back: the CMB shows the universe at 380 000 years old, glowing at 3 000 K, now cooled by expansion to 2.725 K and peaking at about 1 mm in microwaves. Every carbon atom in the alien — and in us — was forged in a star that died before the Sun was born. Whether that alien exists is the question of the Drake equation: with optimistic guesses there are about ten talking civilisations in the Galaxy; with pessimistic ones, probably just us.',
      life: [['🍞', 'Raisin bread rising', 'Expansion.'], ['📺', 'TV static', 'Partly the CMB.'], ['🛰️', 'GPS clocks', 'Relativity corrections.'], ['🦖', 'Dinosaur extinction', 'Impacts.'], ['🧬', 'DNA tests', 'Genetic information.']],
      tech: [['CMB 2.725 K', 'Afterglow', ''], ['γ = 1/√(1 − β²)', 'Time dilation', ''], ['LIGO', 'Gravitational waves', ''], ['Supernovae', 'Heavy elements', ''], ['Drake equation', 'N civilisations', '']],
      map: [['Dough', 'Space', ''], ['Raisins', 'Galaxies', ''], ['Rising', 'Expansion', ''], ['No centre raisin', 'Cosmological principle', '']],
      reality: 'The Planck satellite mapped the CMB to millionths of a kelvin; LIGO and Virgo now detect black-hole mergers routinely; JWST studies exoplanet atmospheres for biosignatures.'
    },
    C: {
      intro: 'From the Big Bang to biology.',
      math: `<div class="formula">λmax = 2.898 × 10⁻³ / 2.725 ≈ 1.06 mm &nbsp;·&nbsp; T(z) = 2.725 (1 + z) &nbsp;·&nbsp; γ = 1/√(1 − v²/c²)</div>
        <div class="formula">N = R* · f_p · n_e · f_l · f_i · f_c · L</div>`,
      diagram: {
        w: 1100, h: 180, title: 'From the Big Bang to us', desc: 'Big Bang and nucleosynthesis, CMB release, first stars forging heavy elements, supernovae seeding the Sun and Earth, life and evolution, and the search for other civilisations.',
        nodes: [['b', 10, 60, 160, 60, 'Big Bang', 'H, He in 3 minutes', 'red'], ['c', 195, 60, 160, 60, 'CMB', '380 000 yr, 3 000 K', 'amber'], ['s', 380, 60, 170, 60, 'First stars', 'C, O, Fe', 'purple'], ['n', 575, 60, 170, 60, 'Supernovae', 'scatter heavy elements', 'blue'], ['e', 770, 60, 150, 60, 'Earth and life', 'DNA, evolution', 'green'], ['d', 945, 60, 150, 60, 'Drake / SETI', 'others?', 'slate']],
        edges: [['b', 'c', ''], ['c', 's', ''], ['s', 'n', ''], ['n', 'e', ''], ['e', 'd', '']]
      },
      legend: [['red', 'Origin'], ['amber', 'Afterglow'], ['purple', 'Stars'], ['green', 'Life'], ['slate', 'Search']]
    },
    D: {
      intro: 'Scroll the cosmic timeline, read the CMB spectrum, slow a moving clock, look back in time, count DNA bits and evolution steps, and set the Drake equation’s civilisation lifetime.',
      whatif: 'Shorten the lifetime L of a civilisation to 500 years: how many remain, and how far apart are they?',
      reality: 'Drake factors are guesses; the separation assumes civilisations spread uniformly through the disk.'
    },
    E: [
      ['Cosmological principle', 'Homogeneous and isotropic.', 'No centre.', 'Copernicus', 'Observations', 'Uniform universe', 'Evidence.'],
      ['Big Bang evidence', 'Expansion, CMB, light elements.', 'Origin.', 'Inflation', 'Data', '13.8 Gyr', 'Relativity.'],
      ['Relativity', 'Time dilation, equivalence, waves.', 'Gravity and speed.', 'LIGO', 'Motion, mass', 'Space-time', 'Elements.'],
      ['Cosmic chemistry', 'Stars and supernovae forge elements.', 'Star stuff.', 'Neutron stars', 'H, He', 'C, O, Fe', 'Life.'],
      ['Life and DNA', 'Second law; 3 × 10⁹ bases.', 'What life is.', 'RNA world', 'Energy', 'Order', 'Evolution.'],
      ['Others?', 'Drake, SETI, extinctions.', 'Are we alone?', 'Anthropic principle', 'Factors', 'N', 'Done.']
    ],
    F: [
      { term: 'Cosmological principle', alias: ['cosmological principle', 'isotropic', 'homogeneous', 'isotropy', 'homogeneity'], def: 'On large scales the universe is homogeneous and isotropic.', purpose: 'Basis of cosmological models.', how: 'Galaxy surveys, CMB.', example: 'No special direction.', related: 'Big Bang', deep: '<p>Extends the Copernican principle.</p>' },
      { term: 'Big Bang and CMB', alias: ['big bang', 'cmb', 'cosmic microwave background', 'microwave background', 'nucleosynthesis'], def: 'Hot dense origin 13.8 Gyr ago; its afterglow is the 2.725 K CMB.', purpose: 'Explain origin and evidence.', how: 'Expansion, CMB, light elements.', example: 'Peak ≈ 1.06 mm.', related: 'Hubble’s law', deep: '<p>Released at 380 000 years, z ≈ 1 100.</p>' },
      { term: 'Time dilation', alias: ['time dilation', 'special relativity', 'lorentz factor', 'speed of light'], def: 'Moving clocks run slow by γ = 1/√(1 − v²/c²).', purpose: 'Consequence of constant c.', how: 'γ grows near c.', example: '0.8c → γ = 5/3.', related: 'GPS', deep: '<p>The speed of light is the absolute quantity.</p>' },
      { term: 'Equivalence principle and curvature', alias: ['equivalence principle', 'general relativity', 'curvature', 'action at a distance'], def: 'Gravity is indistinguishable from acceleration; mass curves space-time.', purpose: 'Replace action at a distance.', how: 'Einstein 1915.', example: '10 m/s² in space feels like Earth.', related: 'Black holes', deep: '<p>Predicts light bending and gravitational time dilation.</p>' },
      { term: 'Gravitational wave', alias: ['gravitational wave', 'gravitational waves', 'ligo'], def: 'A ripple in space-time from accelerating masses.', purpose: 'New way to observe.', how: 'Laser interferometers.', example: 'LIGO 2015 black-hole merger.', related: 'Neutron stars', deep: '<p>Neutron-star merger 2017 showed heavy-element formation.</p>' },
      { term: 'Second law and life', alias: ['second law', 'entropy', 'life', 'dna', 'genes', 'metabolism', 'external transmission'], def: 'Life builds local order by increasing entropy around it; DNA stores its instructions.', purpose: 'Define life physically.', how: 'Ordered energy in, heat out.', example: '3 × 10⁹ bases, ~10⁸ useful bits.', related: 'Evolution', deep: '<p>Evolution ≈ 1 bit/year; writing far faster.</p>' },
      { term: 'Drake equation', alias: ['drake equation', 'drake', 'seti', 'water hole', 'anthropic principle'], def: 'N = R* fp ne fl fi fc L.', purpose: 'Estimate communicating civilisations.', how: 'Multiply estimates.', example: 'Optimistic ≈ 10.', related: 'SETI', deep: '<p>Water hole 1.42–1.66 GHz.</p>' }
    ],
    G: function () {
      const Cc = VCS.cosmo, d8 = Cc.dilation(0.8, 10), d = Cc.dna(), op = Cc.drake(Cc.DRAKE.optimistic), pe = Cc.drake(Cc.DRAKE.pessimistic);
      return {
        intro: 'CMB, relativity, DNA and Drake.',
        steps: [
          ['CMB', `<div class="calc">λmax = 2.898 × 10⁻³ / 2.725 = ${(Cc.cmbPeak() * 1000).toFixed(3)} mm\nat release z = 1 100: T = 2.725 × 1 101 = ${Cc.tempAt(1100).toFixed(0)} K</div>`],
          ['Time dilation', `<div class="calc">v = 0.8c → γ = 1/√(1 − 0.64) = ${d8.gamma.toFixed(4)}\n10 years at home = ${d8.moving.toFixed(1)} years on the ship</div>`],
          ['DNA', `<div class="calc">3 × 10⁹ bases × 2 bits = ${d.raw.toExponential(1)} raw bits; useful ≈ 10⁸ = ${d.pct.toFixed(1)}% of the bases</div>`],
          ['Drake (optimistic)', `<div class="calc">10 × 0.5 × 2 × 1 × 0.01 × 0.01 × 10 000 = ${op}</div>`],
          ['Drake (pessimistic)', `<div class="calc">10 × 0.5 × 2 × 1 × 0.001 × 0.01 × 500 = ${pe}</div>`]
        ],
        result: `<p>The CMB peaks at ${(Cc.cmbPeak() * 1000).toFixed(2)} mm; the Drake equation gives ${op} (optimistic) or ${pe} (pessimistic) civilisations.</p>`,
        interpret: 'The result depends almost entirely on the unknown factors fi, fc and L.',
        tryit: ['Optimistic Drake but L = 1 000 years?', `<div class="calc">N = <span class="hl">${Cc.drake({ ...Cc.DRAKE.optimistic, L: 1000 })}</span></div>`],
        verify: { peak: Cc.cmbPeak(), T1100: Cc.tempAt(1100), gamma: d8.gamma, moving: d8.moving, raw: d.raw, pct: d.pct, op, pe, sep10: Cc.separation(10), g10: Cc.gUnits(10) }
      };
    },
    H: {
      tables: [
        { title: 'Cosmic timeline', head: ['Time', 'Event'], rows: VCS.cosmo.TIMELINE },
        { title: 'Drake equation terms', head: ['Term', 'Meaning'], rows: VCS.cosmo.DRAKE_TERMS }
      ],
      choose: { options: ['Special relativity', 'General relativity', 'Thermodynamics'], questions: [['Astronaut ages less on a fast trip', [3, 0, 0], [1, 0, 0], 'Time dilation.'], ['Gravity explained without action at a distance', [0, 3, 0], [0, 1, 0], 'Curvature.'], ['How life can create order', [0, 0, 3], [0, 0, 1], 'Second law.']] }
    },
    I: {
      adv: [['Consistent evidence', 'Three independent pillars.'], ['Predictive', 'CMB found as predicted.'], ['Unifies physics and life', 'Star stuff.'], ['Testable search', 'Exoplanets, SETI.']],
      dis: [['Dark sector unknown', '95% unexplained.'], ['Origin of life unknown', 'No lab synthesis.'], ['Drake guesses', 'Huge uncertainty.']],
      lim: [['Before Planck time', 'Physics unknown.'], ['One example of life', 'Earth only.'], ['Signal search limited', 'Frequencies and time.']],
      apps: [['GPS relativity', ''], ['Gravitational-wave astronomy', ''], ['Astrobiology', ''], ['SETI', '']]
    },
    J: {
      defs: [['Isotropic universe', `The universe has ${kw('no special direction')}.`], ['Equivalence principle', `${kw('Gravity and acceleration')} are locally indistinguishable.`], ['Drake equation', `An estimate of the ${kw('number of communicating civilisations')} in the Galaxy.`]],
      two: [['Temperature of the CMB?', `<p>${kw('2.725 K')}.</p>`], ['Where are heavy elements made?', `<p>In ${kw('stars, supernovae and neutron-star mergers')}.</p>`], ['What does time do on a fast-moving ship?', `<p>It ${kw('runs slower')}.</p>`]],
      five: [['Give three pieces of evidence for the Big Bang.', '<p>Hubble expansion, the CMB, light-element abundances.</p>'], ['How can life exist given the second law?', '<p>Local order increases while total entropy increases; ordered energy in, heat out.</p>']],
      ten: [['Discuss the origin of the elements and of life, and the chance of life elsewhere.', '<p>Big Bang H/He, stellar fusion, supernovae; Earth, DNA, evolution phases; anthropic principle; impacts; Drake equation; SETI.</p>']],
      numerical: [['CMB peak wavelength?', '<div class="calc">2.898e-3 / 2.725 = <span class="hl">1.06 mm</span></div>'], ['Drake: 10, 0.5, 2, 1, 0.01, 0.01, 10 000?', '<div class="calc"><span class="hl">N = 10</span></div>']],
      marks: '<ul class="mb-0"><li>Big Bang: 3.</li><li>Relativity: 3.</li><li>Life and Drake: 4.</li></ul>',
      keywords: ['cosmological principle', 'isotropic', 'Big Bang', 'CMB', '2.725 K', 'nucleosynthesis', 'time dilation', 'equivalence principle', 'gravitational waves', 'dark energy', 'supernova', 'neutron star', 'look-back time', 'second law', 'DNA', 'anthropic principle', 'Drake equation', 'SETI']
    },
    K: [
      { t: 'mcq', q: 'What does “the universe is isotropic” mean?', o: ['There is no special direction', 'There is no special place', 'There is a special direction', 'It is not expanding'], a: 0, why: 'Isotropy is about direction; homogeneity is about place.', no: [null, 'That is homogeneity.', 'Opposite.', 'Unrelated.'] },
      { t: 'mcq', q: 'In relativity, which quantity is absolute (the same for all observers)?', o: ['The speed of light', 'Time', 'Position in space', 'Length'], a: 0, why: 'c is invariant.', no: [null, 'Relative.', 'Relative.', 'Contracts.'] },
      { t: 'tf', q: 'True or false: a clock moving at high speed runs slower than one at rest.', a: true, why: 'Time dilation.' },
      { t: 'num', q: 'Lorentz factor γ at v = 0.6c?', a: 1.25, tol: 0.005, why: '1/√0.64 = 1.25.' },
      { t: 'mcq', q: 'Accelerating at 10 m/s² in outer space is equivalent to…', o: ['Standing on Earth’s surface', 'Floating freely', 'Falling into a black hole', 'Moving at light speed'], a: 0, why: 'Equivalence principle.', no: [null, 'That is zero acceleration.', 'No.', 'No.'] },
      { t: 'fill', q: 'Ripples in space-time from accelerating masses are gravitational ____.', a: ['waves', 'wave'], why: 'LIGO 2015.' },
      { t: 'scn', q: 'An alien 70 million light years away looks at Earth through a perfect telescope today. What does it see?', o: ['Dinosaurs', 'Humans', 'An empty orbit', 'The Big Bang'], a: 0, why: 'Light left 70 Myr ago.', no: [null, 'Too recent.', 'Earth existed.', 'No.'] },
      { t: 'num', q: 'Drake equation with R* = 10, fp = 0.5, ne = 2, fl = 1, fi = 0.01, fc = 0.01, L = 10 000. N?', a: 10, tol: 0.01, why: 'Product.' },
      { t: 'order', q: 'Order these events in cosmic history.', o: ['Helium nucleosynthesis', 'CMB released', 'First stars', 'Sun and Earth form', 'First life on Earth'], why: 'Timeline.' },
      { t: 'match', q: 'Match.', o: [['Heavy elements', 'Supernovae and mergers'], ['CMB', 'Afterglow at 2.725 K'], ['DNA', 'Genetic instructions'], ['SETI water hole', '1.42–1.66 GHz']], why: 'Concepts.' }
    ],
    L: { scenario: 'Explain how the universe began, where our atoms came from, and whether we are alone.', model: '<p>“The <b>cosmological principle</b> says the universe is homogeneous and <b>isotropic</b>. It began in a hot <b>Big Bang</b> 13.8 billion years ago: evidence is <b>Hubble expansion</b>, the 2.725 K <b>CMB</b> (peak ≈ 1 mm) and the hydrogen–helium abundances from <b>nucleosynthesis</b>. <b>Relativity</b> fixes c, so moving clocks <b>dilate</b> time; the <b>equivalence principle</b> and curved space-time replace action at a distance and predict <b>gravitational waves</b>. Expansion is accelerating under <b>dark energy</b>. <b>Stars and supernovae</b> forged carbon, oxygen and iron — we are star stuff — and looking far means looking back: from 70 million light years an alien sees dinosaurs. Life builds order while raising total <b>entropy</b>; <b>DNA</b> holds 3 × 10⁹ bases, about 10⁸ useful bits. The <b>Drake equation</b> gives ≈ 10 civilisations optimistically, far fewer pessimistically; <b>SETI</b> has found none yet.”</p>', checklist: ['Cosmological principle', 'Big Bang', 'Expansion', 'CMB', 'Nucleosynthesis', 'Time dilation', 'Equivalence principle', 'Gravitational waves', 'Dark energy', 'Heavy elements', 'Look-back time', 'Second law', 'DNA', 'Drake equation', 'SETI'] },
    M: {
      myths: [['The Big Bang was an explosion at a point in space.', 'Space itself expanded everywhere.', ''], ['The universe has a centre.', 'Cosmological principle.', ''], ['Life violates the second law.', 'Total entropy still rises.', ''], ['All elements came from the Big Bang.', 'Only H, He, Li.', ''], ['The Drake equation gives a definite answer.', 'Its factors are guesses.', '']],
      sheet: { def: 'Origin of the universe, elements and life.', flow: 'Big Bang → nucleosynthesis → CMB → stars → supernovae → Earth → DNA → evolution → Drake', points: ['Age 13.8 Gyr.', 'CMB 2.725 K, 1.06 mm.', 'γ = 1/√(1 − β²).', 'DNA 3 × 10⁹ bases.', 'N = R fp ne fl fi fc L.'], keywords: ['isotropic', 'CMB', 'equivalence', 'star stuff', 'Drake'], formula: 'N = R* fp ne fl fi fc L' }
    }
  });
})();
