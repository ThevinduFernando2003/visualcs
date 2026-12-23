/* VisualCS content — the Sun: basic facts, energy from the proton–proton chain and E = mc² (mass defect 0.7%, ≈ 600 million tonnes of hydrogen a second, neutrinos), internal structure (core, radiative and convective zones), atmosphere (photosphere, granulation, chromosphere, corona), sunspots and the 11/22-year cycles, the Zeeman effect, differential rotation and the dynamo, and space weather (sections A–M). Simulation: js/viz/the-sun.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const A = VCS.astro, K = A.K;
  const U = { H: 1.007825, HE: 4.002603, MEV: 931.494, EV: 1.602176634e-13 };
  /** Mass defect of 4 ¹H → ⁴He: Δm (u), fraction, energy (MeV). */
  function defect() { const m4 = 4 * U.H, dm = m4 - U.HE; return { m4, dm, frac: dm / m4, MeV: dm * U.MEV }; }
  /** Energy budget at luminosity L (W): mass to energy, hydrogen burned, reactions and neutrinos per second, neutrino flux at Earth. */
  function budget(L = K.LSUN) {
    const d = defect(), reac = L / (d.MeV * U.EV), nu = 2 * reac;
    return { massLoss: A.massLoss(L), hydrogen: A.massLoss(L) / d.frac, reac, nu, flux: nu / (4 * Math.PI * (K.AU * 1000) ** 2) / 1e4, life: A.lifetime(K.MSUN, L, 0.1, d.frac) };
  }
  /** Main-sequence lifetime scaling for a star of M solar masses: L ∝ M^3.5 so t ∝ M / L = M^-2.5 (10 Gyr for the Sun). */
  const msLife = M => 10 * Math.pow(M, -2.5);
  const msLum = M => Math.pow(M, 3.5);
  /* Layers [name, from (R☉ or km above surface), to, temperature, transport]. */
  const LAYERS = [['Core', '0', '0.25 R☉', '≈ 15 million K', 'Hydrogen fusion (p–p chain)'], ['Radiative zone', '0.25 R☉', '0.71 R☉', '7 → 2 million K', 'Photons random-walk outward (≈ 100 000 years)'], ['Convective zone', '0.71 R☉', 'surface', '2 million → 5 800 K', 'Hot gas rises, cool gas sinks'], ['Photosphere', 'surface', '400 km', '≈ 5 800 K', 'Visible surface; granulation'], ['Chromosphere', '400 km', '≈ 2 000 km', '4 000 → 25 000 K', 'Red H-α glow, spicules'], ['Corona', '2 000 km', 'millions of km', '1–2 million K', 'Magnetically heated; solar wind']];
  /** Differential rotation: period at latitude φ interpolating 25 d at the equator to 35 d at the poles (sin² law). */
  const rotPeriod = lat => 25 + 10 * Math.pow(Math.sin(lat * Math.PI / 180), 2);
  /** Degrees by which the equator gains on latitude φ after t days. */
  const lag = (lat, t) => 360 * t * (1 / 25 - 1 / rotPeriod(lat));
  const CYCLE = [['11-year sunspot cycle', 'Number of sunspots rises and falls; polarities of leading spots reverse each cycle'], ['22-year magnetic cycle', 'The same magnetic pattern returns after two sunspot cycles'], ['Butterfly diagram', 'Spots start near ±30° latitude and drift towards the equator through a cycle'], ['Dynamo', 'Differential rotation winds up the field lines until they erupt as spot pairs']];
  const WEATHER = [['Solar flare', 'Sudden release of magnetic energy; X-rays and UV reach Earth in 8 minutes'], ['Coronal mass ejection', 'Billions of tonnes of plasma and field; arrives in 1–3 days'], ['Geomagnetic storm', 'Aurorae, satellite drag, GPS errors, power-grid currents'], ['Solar wind', 'Continuous outflow of charged particles from the corona']];
  VCS.sun = { U, defect, budget, msLife, msLum, LAYERS, rotPeriod, lag, CYCLE, WEATHER };

  VCS.defineTopic('the-sun', {
    tagline: 'A G2 main-sequence star that turns <b>600 million tonnes of hydrogen into helium every second</b>, losing 0.7% of the mass as energy (<b>E = mc²</b>) — energy that crawls out through radiative and convective zones and drives a magnetic <b>11/22-year cycle</b>.',
    A: {
      what: 'The Sun is a typical G2 main-sequence star: radius 696 000 km (109 Earths), mass 2 × 10³⁰ kg (333 000 Earths, 99.8% of the solar system), surface temperature about 5 800 K, luminosity 3.8 × 10²⁶ W, age 4.6 billion years. Its energy comes from thermonuclear fusion in the core, where temperatures exceed 10⁷ K (about 15 million K) and densities are high enough for protons to overcome their electric repulsion. The proton–proton chain fuses four hydrogen nuclei into one helium-4 nucleus, releasing energy, positrons, gamma rays and two neutrinos: 4 ¹H → ⁴He + energy + 2ν. Four hydrogen atoms weigh 4 × 1.007825 = 4.0313 u but one helium atom only 4.0026 u, so 0.0287 u (0.71% of the mass) disappears and, by Einstein’s E = mc², appears as 26.7 MeV of energy per helium nucleus. To shine at 3.83 × 10²⁶ W the Sun converts L/c² ≈ 4.3 million tonnes of mass to energy each second, which means burning about 600 million tonnes of hydrogen per second. It has done so for 4.6 billion years and has enough core hydrogen for about 10 billion years in total. The 2 × 10³⁸ neutrinos produced per second escape at once; about 65 billion pass through each square centimetre of Earth every second, and detecting them confirmed the model (after the “solar neutrino problem” was solved by neutrino oscillation). The interior has three layers. The core, out to about 0.25 R☉, is where fusion happens. The radiative zone, out to about 0.71 R☉, carries energy by photons that are absorbed and re-emitted countless times, taking around 100 000 years to cross. The convective zone, from 0.71 R☉ to the surface, is opaque and relatively cool, so energy is carried by convection — hot gas rising, cooling and sinking. The atmosphere also has three layers. The photosphere (“sphere of light”) is the visible surface, only about 400 km thick, at about 5 800 K; photons from below it are absorbed, which is why the Sun has a sharp edge and shows limb darkening. Convection shows up as granulation — cells about 1 000 km across that form, fade and re-form within minutes; supergranules are larger. Above it the chromosphere (about 2 000 km thick) glows red in hydrogen-α light and is seen during eclipses, with spicules jutting upward. The corona extends millions of kilometres and is astonishingly hot — 1 to 2 million K — even though it lies further from the energy source; conduction cannot explain this, so it must be heated by the Sun’s ubiquitous magnetic field. The corona flows outward as the solar wind. Sunspots are cooler regions (about 4 000 K) of concentrated magnetic field that inhibit convection; they appear dark only by contrast, with a dark umbra and brighter penumbra. Magnetic fields are measured by the Zeeman effect: a magnetic field splits a spectral line into several components whose spacing gives the field strength. Tracking sunspots reveals differential rotation: about 25 days at the equator but about 35 days near the poles, since the Sun is not solid; helioseismology shows the rotation also varies with depth. The number of sunspots rises and falls in an 11-year sunspot cycle, and the leading-spot polarity in each hemisphere reverses from one cycle to the next, so the full magnetic pattern repeats every 22 years. The Babcock dynamo model explains this: differential rotation winds the magnetic field lines around the Sun, they become concentrated, buoyant loops break through the surface as spot pairs, and eventually the field reorganises with reversed polarity. The active Sun produces solar flares and coronal mass ejections (CMEs) — huge eruptions of coronal plasma and magnetic field — which drive space weather: aurorae, geomagnetic storms, satellite damage, radio blackouts and power-grid currents.',
      why: 'The Sun powers life on Earth, drives space weather that affects technology, and is the one star we can study in detail — exam questions ask about the p–p chain and mass–energy, the layers, sunspots, the cycles and differential rotation.',
      problem: 'Explain how the Sun produces energy, how that energy reaches the surface, and why the Sun’s activity varies.',
      where: 'Space-weather forecasting, satellite operations, power grids, solar energy, neutrino physics, stellar astrophysics.',
      happens: 'Core fusion 4H → He (0.7% mass → energy) → photons through the radiative zone → convection → photosphere → light; differential rotation winds magnetic fields → sunspots, flares, CMEs in 11/22-year cycles.',
      model: '<b>A pot of porridge on a stove:</b> the burner (core) heats the bottom; heat seeps up slowly through the thick lower layer (radiative zone), then the top bubbles and churns (convection) — and the bubbles on the surface are granules.',
      outcomes: ['State basic facts about the Sun.', 'Explain the p–p chain and compute the mass–energy budget.', 'Describe the internal and atmospheric layers.', 'Explain sunspots, the Zeeman effect and the solar cycles.', 'Describe differential rotation, the dynamo and space weather.']
    },
    B: {
      title: 'Six hundred million tonnes a second',
      story: 'Every second the Sun radiates 3.83 × 10²⁶ joules. Divide by c² = 9 × 10¹⁶ m²/s² and you get 4.3 billion kilograms — the mass that literally vanishes into light each second. Since only 0.7% of the hydrogen’s mass becomes energy, the Sun must fuse about 600 million tonnes of hydrogen per second, roughly the mass of a mountain. That sounds catastrophic, but the Sun holds 2 × 10³⁰ kg; burning the inner tenth of it at this rate lasts about 10 billion years. The energy then takes around 100 000 years to stagger through the radiative zone, is carried up by boiling convection, and finally leaves the 400 km-thick photosphere to reach us 8.3 minutes later.',
      life: [['☀️', 'Daylight and climate', 'Solar luminosity.'], ['🌌', 'Aurorae', 'CMEs and the solar wind.'], ['🛰️', 'Satellite outages', 'Space weather.'], ['⚡', 'Grid blackouts (Quebec 1989)', 'Geomagnetic storms.'], ['🔆', 'Solar panels', 'Sunlight.']],
      tech: [['E = mc²', '0.7% mass → energy', ''], ['p–p chain', '4H → He', ''], ['Zeeman effect', 'Magnetic fields', ''], ['Helioseismology', 'Interior rotation', ''], ['Neutrino detectors', 'Core confirmation', '']],
      map: [['Burner', 'Core', ''], ['Thick lower layer', 'Radiative zone', ''], ['Bubbling top', 'Convective zone', ''], ['Surface bubbles', 'Granules', '']],
      reality: 'Missions like SOHO, Solar Dynamics Observatory and Parker Solar Probe watch the Sun continuously; space-weather alerts protect astronauts, airlines and power grids.'
    },
    C: {
      intro: 'Energy flows outward through six layers.',
      math: `<div class="formula">4 ¹H → ⁴He + 2e⁺ + 2ν + γ &nbsp;&nbsp; Δm = 4(1.007825) − 4.002603 = 0.0287 u (0.71%)</div>
        <div class="formula">ṁ = L / c² = 3.83 × 10²⁶ / (3 × 10⁸)² ≈ 4.3 × 10⁹ kg/s &nbsp;→&nbsp; H burned ≈ ṁ / 0.0071 ≈ 6 × 10¹¹ kg/s</div>`,
      diagram: {
        w: 1100, h: 180, title: 'From core to corona', desc: 'Fusion in the core; radiation through the radiative zone; convection through the convective zone; light leaves the photosphere; above it the chromosphere and the million-degree corona.',
        nodes: [['c', 10, 60, 160, 60, 'Core', '0–0.25 R☉, fusion', 'red'], ['r', 195, 60, 170, 60, 'Radiative zone', 'to 0.71 R☉', 'amber'], ['v', 390, 60, 170, 60, 'Convective zone', 'to surface', 'purple'], ['p', 585, 60, 160, 60, 'Photosphere', '400 km, 5 800 K', 'blue'], ['h', 770, 60, 150, 60, 'Chromosphere', '2 000 km', 'slate'], ['o', 945, 60, 150, 60, 'Corona', '1–2 million K', 'green']],
        edges: [['c', 'r', 'photons'], ['r', 'v', 'convection'], ['v', 'p', ''], ['p', 'h', ''], ['h', 'o', '']]
      },
      legend: [['red', 'Fusion'], ['amber', 'Radiation'], ['purple', 'Convection'], ['blue', 'Visible surface'], ['green', 'Outer atmosphere']]
    },
    D: {
      intro: 'Balance the mass–energy budget, peel back the layers, watch differential rotation shear the surface, follow the sunspot cycle, and change a star’s mass to see its lifetime.',
      whatif: 'Make a star twice the Sun’s mass: how much brighter, and how much shorter-lived?',
      reality: 'Values are standard textbook figures; the rotation law is a smooth fit between 25 and 35 days.'
    },
    E: [
      ['Basic facts', 'G2, 5 800 K, 3.8 × 10²⁶ W.', 'Know the star.', 'Solar constant', '—', 'Profile', 'Energy.'],
      ['Fusion', 'p–p chain, E = mc².', 'Power source.', 'Mass defect', '4 H', 'He + energy', 'Transport.'],
      ['Interior', 'Core, radiative, convective.', 'Energy transport.', 'Helioseismology', 'Energy', 'Surface', 'Atmosphere.'],
      ['Atmosphere', 'Photosphere, chromosphere, corona.', 'What we see.', 'Granulation', 'Light', 'Solar wind', 'Magnetism.'],
      ['Sunspots and cycles', '11 and 22 years; Zeeman.', 'Activity.', 'Butterfly diagram', 'Field', 'Spots', 'Rotation.'],
      ['Rotation and weather', '25/35 d; dynamo; CMEs.', 'Space weather.', 'Flares', 'Shear', 'Storms', 'Done.']
    ],
    F: [
      { term: 'Proton–proton chain', alias: ['proton-proton chain', 'p-p chain', 'pp chain', 'hydrogen fusion', 'thermonuclear fusion'], def: 'Fusion of four hydrogen nuclei into one helium-4 nucleus.', purpose: 'Power the Sun.', how: 'Needs > 10⁷ K and high density.', example: '26.7 MeV per helium nucleus.', related: 'Mass defect', deep: '<p>Heavier stars use the CNO cycle.</p>' },
      { term: 'Mass defect and E = mc²', alias: ['mass defect', 'e = mc2', 'e=mc2', 'mass-energy', 'mass energy'], def: 'Mass of the products is 0.7% less; the difference becomes energy.', purpose: 'Quantify fusion energy.', how: 'Δm c².', example: '4.3 million tonnes/s converted.', related: 'Luminosity', deep: '<p>≈ 600 million tonnes of hydrogen burned per second.</p>' },
      { term: 'Radiative and convective zones', alias: ['radiative zone', 'convective zone', 'convection zone', 'core', 'internal structure'], def: 'Layers where energy moves by photons (to 0.71 R☉) and then by convection.', purpose: 'Explain energy transport.', how: 'Opacity decides.', example: '≈ 100 000 years through the radiative zone.', related: 'Granulation', deep: '<p>Helioseismology maps the boundary.</p>' },
      { term: 'Photosphere and granulation', alias: ['photosphere', 'granulation', 'granules', 'limb darkening'], def: 'The 400 km-thick visible surface, mottled by ≈ 1 000 km convection cells.', purpose: 'Where sunlight leaves.', how: 'Below it gas is opaque.', example: 'Granules last minutes.', related: 'Convection', deep: '<p>Granulation is direct evidence of convection.</p>' },
      { term: 'Chromosphere and corona', alias: ['chromosphere', 'corona', 'solar wind', 'coronal heating'], def: 'Outer atmosphere: thin red layer, then million-degree corona.', purpose: 'Source of the solar wind.', how: 'Heated magnetically.', example: 'Seen at eclipses.', related: 'Space weather', deep: '<p>The corona is hotter than the surface — the coronal-heating problem.</p>' },
      { term: 'Sunspot and solar cycle', alias: ['sunspot', 'sunspots', 'solar cycle', 'sunspot cycle', '11-year cycle', '22-year cycle', 'umbra', 'penumbra', 'zeeman effect', 'zeeman'], def: 'Cooler magnetic regions whose number varies over 11 years (22 for polarity).', purpose: 'Track activity.', how: 'Zeeman splitting measures the field.', example: 'Umbra and penumbra.', related: 'Dynamo', deep: '<p>Leading-spot polarity reverses each 11-year cycle.</p>' },
      { term: 'Differential rotation and dynamo', alias: ['differential rotation', 'dynamo', 'babcock', 'coronal mass ejection', 'cme', 'space weather', 'solar flare'], def: 'Faster rotation at the equator (25 d) than poles (35 d), winding up magnetic fields.', purpose: 'Explain the cycle and eruptions.', how: 'Field lines stretch, twist and erupt.', example: 'CMEs and flares.', related: 'Space weather', deep: '<p>Activity peaks near solar maximum.</p>' }
    ],
    G: function () {
      const S = VCS.sun, d = S.defect(), b = S.budget();
      return {
        intro: 'The Sun’s energy budget.',
        steps: [
          ['Mass defect', `<div class="calc">4 × 1.007825 = ${d.m4.toFixed(4)} u · ⁴He = 4.0026 u · Δm = ${d.dm.toFixed(4)} u = ${(d.frac * 100).toFixed(2)}%\nE = ${d.MeV.toFixed(1)} MeV per helium nucleus</div>`],
          ['Mass to energy', `<div class="calc">ṁ = L/c² = 3.828 × 10²⁶ / (2.998 × 10⁸)² = ${b.massLoss.toExponential(3)} kg/s</div>`],
          ['Hydrogen burned', `<div class="calc">${b.massLoss.toExponential(2)} / ${d.frac.toFixed(4)} = ${b.hydrogen.toExponential(3)} kg/s ≈ ${(b.hydrogen / 1e9).toFixed(0)} million tonnes/s</div>`],
          ['Neutrinos', `<div class="calc">reactions = L / 26.7 MeV = ${b.reac.toExponential(2)} /s · neutrinos ${b.nu.toExponential(2)} /s\nflux at Earth = ${b.flux.toExponential(2)} per cm² per s</div>`],
          ['Lifetime', `<div class="calc">10% of M☉ × 0.71% × c² / L = ${(b.life / 1e9).toFixed(1)} billion years</div>`]
        ],
        result: `<p>The Sun burns about ${(b.hydrogen / 1e9).toFixed(0)} million tonnes of hydrogen per second and lives about ${(b.life / 1e9).toFixed(0)} billion years.</p>`,
        interpret: 'The tiny 0.7% conversion and the huge mass together explain a 10-billion-year life.',
        tryit: ['A star of 2 M☉: lifetime (t ∝ M^-2.5)?', `<div class="calc">10 × 2^-2.5 = <span class="hl">${S.msLife(2).toFixed(2)} Gyr</span></div>`],
        verify: { frac: d.frac, MeV: d.MeV, massLoss: b.massLoss, hydrogen: b.hydrogen, flux: b.flux, life: b.life, rot60: S.rotPeriod(60), lag30: S.lag(90, 30) }
      };
    },
    H: {
      tables: [
        { title: 'The Sun’s layers', head: ['Layer', 'From', 'To', 'Temperature', 'Process'], rows: VCS.sun.LAYERS },
        { title: 'Space weather', head: ['Event', 'Effect'], rows: VCS.sun.WEATHER }
      ],
      choose: { options: ['Radiation', 'Convection', 'Magnetic heating'], questions: [['Energy transport from 0.25 to 0.71 R☉', [3, 0, 0], [1, 0, 0], 'Radiative zone.'], ['Energy transport just below the surface', [0, 3, 0], [0, 1, 0], 'Convective zone.'], ['Why the corona is 1–2 million K', [0, 0, 3], [0, 0, 1], 'Magnetic field.']] }
    },
    I: {
      adv: [['Nearby laboratory', 'Detail impossible for other stars.'], ['Neutrino confirmation', 'Core physics tested.'], ['Predictable cycle', 'Forecast activity.'], ['Clean energy', 'Solar power.']],
      dis: [['Space-weather hazards', 'Satellites, grids.'], ['Coronal heating unsolved', 'Details debated.'], ['Cycle amplitude', 'Hard to forecast.']],
      lim: [['Interior unseen', 'Inferred.'], ['Long timescales', '100 000-year diffusion.'], ['Simplified rotation law', 'Varies with depth.']],
      apps: [['Space weather', ''], ['Satellite design', ''], ['Solar energy', ''], ['Stellar models', '']]
    },
    J: {
      defs: [['Mass defect', `The ${kw('mass lost')} when four hydrogen nuclei fuse into helium, released as energy.`], ['Granulation', `${kw('Convection cells')} about 1 000 km across on the photosphere.`], ['Differential rotation', `Rotation that is ${kw('faster at the equator')} (25 d) than at the poles (35 d).`]],
      two: [['Fraction of mass converted in the p–p chain?', `<p>${kw('About 0.7%')}.</p>`], ['Length of the magnetic cycle?', `<p>${kw('22 years')}.</p>`], ['Why are sunspots dark?', `<p>They are ${kw('cooler')} than the surroundings.</p>`]],
      five: [['Explain how the Sun produces energy.', '<p>p–p chain 4H → He, mass defect 0.7%, E = mc², 600 Mt/s.</p>'], ['Describe the Sun’s internal structure.', '<p>Core to 0.25 R☉ (fusion), radiative to 0.71 R☉, convective to surface.</p>']],
      ten: [['Describe the Sun’s structure and activity.', '<p>Layers, atmosphere, sunspots, Zeeman, 11/22-year cycles, differential rotation, dynamo, CMEs and space weather.</p>']],
      numerical: [['L = 3.83 × 10²⁶ W. Mass converted per second?', '<div class="calc">L/c² = <span class="hl">4.26 × 10⁹ kg/s</span></div>'], ['How much hydrogen is that?', '<div class="calc">4.26 × 10⁹ / 0.0071 ≈ <span class="hl">6 × 10¹¹ kg/s</span></div>']],
      marks: '<ul class="mb-0"><li>Fusion: 3.</li><li>Layers: 3.</li><li>Activity: 4.</li></ul>',
      keywords: ['G2', 'p–p chain', 'mass defect', 'E = mc²', 'neutrino', 'core', 'radiative zone', 'convective zone', 'photosphere', 'granulation', 'chromosphere', 'corona', 'sunspot', 'Zeeman', '11-year', '22-year', 'differential rotation', 'dynamo', 'CME']
    },
    K: [
      { t: 'mcq', q: 'What fraction of the mass of four hydrogen nuclei is converted to energy in forming helium?', o: ['About 0.7%', 'About 7%', 'About 70%', 'About 0.07%'], a: 0, why: '0.0287 / 4.031.', no: [null, 'Ten times too big.', 'Far too big.', 'Ten times too small.'] },
      { t: 'num', q: 'Mass converted to energy per second, L/c², in units of 10⁹ kg/s (L = 3.83 × 10²⁶ W, c = 3 × 10⁸ m/s)? Round to one decimal.', a: 4.3, tol: 0.05, why: '3.83e26 / 9e16 = 4.26e9.' },
      { t: 'tf', q: 'True or false: the corona is hotter than the photosphere.', a: true, why: '1–2 million K vs 5 800 K.' },
      { t: 'order', q: 'Order the layers from the centre outward.', o: ['Core', 'Radiative zone', 'Convective zone', 'Photosphere', 'Chromosphere', 'Corona'], why: 'Inside out.' },
      { t: 'mcq', q: 'Why do sunspots look dark?', o: ['They are cooler than the surrounding photosphere', 'They are holes in the Sun', 'They are shadows of planets', 'They emit no light'], a: 0, why: '≈ 4 000 K vs 5 800 K.', no: [null, 'No.', 'No.', 'They glow, just less.'] },
      { t: 'fill', q: 'The splitting of a spectral line by a magnetic field is the ____ effect.', a: ['zeeman'], why: 'Measures fields.' },
      { t: 'num', q: 'Rotation period at the Sun’s equator, in days?', a: 25, tol: 0.5, why: '25 d vs 35 d at the poles.' },
      { t: 'match', q: 'Match.', o: [['Granulation', 'Evidence of convection'], ['11 years', 'Sunspot cycle'], ['22 years', 'Magnetic cycle'], ['CME', 'Eruption of coronal plasma']], why: 'Features.' },
      { t: 'mcq', q: 'How is energy transported through the zone from 0.25 to 0.71 R☉?', o: ['Radiation', 'Convection', 'Conduction', 'Neutrinos'], a: 0, why: 'Radiative zone.', no: [null, 'Outer zone.', 'Negligible.', 'They escape directly.'] },
      { t: 'scn', q: 'A strong CME is heading for Earth. Which is the most likely effect?', o: ['Aurorae and geomagnetic storms affecting satellites and grids', 'Earth’s orbit changes', 'Sunlight dims for a week', 'Ocean tides rise'], a: 0, why: 'Space weather.', no: [null, 'No.', 'No.', 'Tides are gravitational.'] }
    ],
    L: { scenario: 'Explain how the Sun generates energy and why its activity varies.', model: '<p>“The Sun is a G2 star powered by the <b>proton–proton chain</b> in its core above 10⁷ K: four hydrogen nuclei fuse into helium, and the <b>mass defect</b> of 0.7% becomes energy by <b>E = mc²</b> — 4.3 million tonnes of mass, about 600 million tonnes of hydrogen, every second, enough for 10 billion years. Energy crosses the <b>radiative zone</b> to 0.71 R☉ as photons, then the <b>convective zone</b>, emerging from the 400 km <b>photosphere</b>, where convection appears as <b>granulation</b>. Above lie the <b>chromosphere</b> and the magnetically heated million-degree <b>corona</b>. <b>Differential rotation</b> (25 days at the equator, 35 at the poles) winds the magnetic field, producing <b>sunspots</b> — measured by the <b>Zeeman effect</b> — in an <b>11-year</b> cycle with polarity reversing to give a <b>22-year</b> magnetic cycle, plus flares and <b>CMEs</b> that drive space weather.”</p>', checklist: ['G2', 'p–p chain', 'Mass defect', 'E = mc²', '600 Mt/s', 'Radiative zone', 'Convective zone', 'Photosphere', 'Granulation', 'Corona', 'Sunspots', 'Zeeman', '11/22 years', 'Differential rotation', 'CMEs'] },
    M: {
      myths: [['The Sun is burning like a fire.', 'Nuclear fusion, not combustion.', ''], ['Sunspots are cold.', '≈ 4 000 K, just cooler.', ''], ['The Sun rotates as a solid.', 'Differential rotation.', ''], ['Light leaves the core instantly.', '≈ 100 000 years to diffuse.', ''], ['The corona is cooler than the surface.', 'Millions of K.', '']],
      sheet: { def: 'A G2 star powered by hydrogen fusion.', flow: '4H → He → 0.7% → E = mc² → radiation → convection → photosphere → chromosphere → corona', points: ['600 Mt H per second.', 'Core 0.25, radiative 0.71 R☉.', 'Photosphere 400 km.', '25 d / 35 d.', '11 / 22 years.'], keywords: ['p–p chain', 'mass defect', 'granulation', 'Zeeman', 'dynamo'], formula: 'ṁ = L / c²' }
    }
  });
})();
