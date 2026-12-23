/* VisualCS content — the solar system: members and location in the galaxy, distance units (AU, light year, parsec), a one-billionth scale model, Kepler's third law, the nebular hypothesis (protoplanetary disc, frost line, rocky dwarfs vs gas giants, asteroid belt and resonances), exoplanets, tidal locking, and the Sun's fate as red giant and white dwarf (sections A–M). Simulation: js/viz/solar-system.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const A = VCS.astro, K = A.K;
  /* Planets [name, a (AU), diameter (km), type, moons]. */
  const PLANETS = [['Mercury', 0.387, 4879, 'rocky', 0], ['Venus', 0.723, 12104, 'rocky', 0], ['Earth', 1.0, 12742, 'rocky', 1], ['Mars', 1.524, 6779, 'rocky', 2], ['Jupiter', 5.203, 139820, 'gas giant', 95], ['Saturn', 9.537, 116460, 'gas giant', 146], ['Uranus', 19.19, 50724, 'ice giant', 28], ['Neptune', 30.07, 49244, 'ice giant', 16]];
  const SUN_D = 1.3927e6, MOON_D = 3474.8, MOON_KM = 384400, PROXIMA_LY = 4.2465;
  /** One-billionth scale model: sizes and distances divided by 10⁹ (km → metres ×1000). */
  const scale = km => km * 1000 / 1e9;
  function model() { return { sun: scale(SUN_D), earth: scale(12742), moonDist: scale(MOON_KM), earthDist: scale(K.AU), jupiter: scale(139820), jupiterDist: scale(5.203 * K.AU), neptuneDist: scale(30.07 * K.AU), proxima: scale(PROXIMA_LY * K.LY) }; }
  /** Kepler periods (years) and light-travel times (minutes). */
  const periods = () => PLANETS.map(p => [p[0], A.keplerP(p[1])]);
  const lightMinutes = aAU => aAU * K.AU / K.C / 60;
  const FROST_AU = 2.7;
  const typeOf = aAU => (aAU < FROST_AU ? 'rocky (inside the frost line)' : 'giant (beyond the frost line)');
  const FORMATION = [['Collapse', '4.6 billion years ago a fragment of a giant molecular cloud collapses under gravity'], ['Disc', 'Rotation flattens it into a spinning protoplanetary disc about 200 AU across; a hot protostar forms at the centre'], ['Ignition', 'Within about 50 million years hydrogen fusion starts; the Sun reaches hydrostatic equilibrium'], ['Planetesimals', 'Dust grains stick into 1–10 km clumps, which collide into larger bodies'], ['Inner planets', 'Near the Sun only metals and rocky silicates survive; 50–100 Moon-to-Mars-size bodies merge into four terrestrial planets within 100 million years'], ['Outer planets', 'Beyond the frost line ices condense; Jupiter (5 AU) grows huge and captures gas; Saturn forms later; Uranus and Neptune migrate outward'], ['Clearing', 'The T-Tauri solar wind sweeps leftover gas away; Jupiter’s resonances stop a planet forming in the asteroid belt (2–4 AU)']];
  const FATE = [['5.4 Gyr', 'Core hydrogen exhausted; shell burning begins'], ['7.5 Gyr', 'Red giant: radius ≈ 1.2 AU (≈ 250×), surface ≈ 2 600 K, up to 2 700 L☉; Mercury and Venus engulfed, probably Earth'], ['Helium flash', 'Core at ≈ 45% of the solar mass ignites helium → carbon; Sun shrinks to ≈ 11× its radius'], ['Second expansion', 'Helium exhausted; expands again to ≈ 2 100 L☉ for ≈ 30 Myr'], ['Planetary nebula', 'Outer layers ejected over ≈ 100 000 years'], ['White dwarf', 'Hot, Earth-sized carbon core that slowly cools']];
  VCS.solsys = { PLANETS, SUN_D, MOON_D, MOON_KM, PROXIMA_LY, scale, model, periods, lightMinutes, FROST_AU, typeOf, FORMATION, FATE };

  VCS.defineTopic('solar-system', {
    tagline: 'One star, eight planets and countless small bodies, formed 4.6 billion years ago from a collapsing cloud: rocky worlds inside the <b>frost line</b>, giants beyond it, all obeying <b>Kepler’s third law P² = a³</b> — and one day the Sun will swell into a red giant.',
    A: {
      what: 'The solar system consists of the Sun, eight planets, more than 290 natural satellites, a large number of small bodies (asteroids, comets, dwarf planets), the interplanetary medium, the Kuiper belt beyond Neptune and the distant Oort cloud of comets. It lies in the Milky Way, in the Orion spur of a spiral arm, about 26 000–30 000 light years from the galactic centre, orbiting at about 220 km/s — one revolution every 220–250 million years, at least 18 since it formed. Distances use three units: the astronomical unit (1 AU ≈ 1.496 × 10⁸ km, the mean Earth–Sun distance, varying 147–152 million km), the light year (1 ly ≈ 9.46 × 10¹² km) and the parsec (1 pc ≈ 3.26 ly ≈ 206 265 AU, the distance at which 1 AU subtends one arcsecond). The scales are hard to imagine: in a one-billionth model the Sun is a 1.4 m ball, the Earth a 1.3 cm grape 150 m away, the Moon 38 cm from it, Jupiter a 14 cm ball 780 m from the Sun, Neptune 4.5 km out — and the nearest star, Proxima Centauri, 40 000 km away. Planets obey Kepler’s laws: orbits are ellipses with the Sun at a focus; a planet sweeps equal areas in equal times; and the square of the period is proportional to the cube of the semi-major axis — P² = a³ with P in years and a in AU (P² = a³/M for a central mass M in solar masses). Jupiter at 5.2 AU therefore takes 11.9 years. The nebular hypothesis (Kant 1755, Laplace 1796; accepted in the 1980s when young stars were seen with dusty discs, strengthened by exoplanets in the 1990s) explains formation: 4.6 billion years ago a fragment of a giant molecular cloud collapsed; most mass gathered in the centre as the proto-Sun; conservation of angular momentum spun the rest into a flat protoplanetary disc about 200 AU across. Within about 50 million years the core became hot and dense enough for hydrogen fusion, and the Sun settled into hydrostatic equilibrium. Dust stuck together into 1–10 km planetesimals that collided into larger bodies. Near the Sun only high-melting-point metals and silicates (iron, nickel, aluminium) could survive — only about 0.6% of the nebula’s mass — so the inner planets (Mercury, Venus, Earth, Mars) are small rocky dwarfs: dense, slowly rotating, solid-surfaced, ringless, with few moons. Beyond the frost line (about 2.7 AU), ices condensed and gases (99% of the mass) could be captured, giving the gas giants (Jupiter, Saturn) and ice giants (Uranus, Neptune): low density, fast rotation, deep atmospheres, rings and many moons. Jupiter, just outside the frost line, grew huge — its diameter is about a tenth of the Sun’s and eleven times Earth’s, its centre of mass with the Sun lies outside the Sun, and it spins in under ten hours. Its gravity created orbital resonances that stopped planetesimals in the 2–4 AU asteroid belt from forming a planet, and threw some bodies inward, possibly bringing water to Earth. Jupiter and Saturn migrated into resonance, pushing Neptune outward. The T-Tauri wind of the young Sun swept away the remaining gas within about 100 million years. Exoplanets confirm the theory: the first around pulsar PSR B1257+12 in 1992, the first around a normal star (51 Pegasi) in 1995, and now thousands, many found by the Kepler telescope. Tides shape moons: the Moon rotates in the same 27.3 days as it orbits, so it is tidally locked and always shows one face; tidal friction slows Earth’s spin and pushes the Moon outward. A moon orbiting faster than its planet spins (Phobos, Triton) spirals inward towards the Roche limit and will break up, perhaps into a ring. Over billions of years planetary orbits are chaotic. The Sun brightens by about 10% every 1.1 billion years; in about 5.4 billion years its core hydrogen runs out, shell burning swells it into a red giant about 250 times its current radius (≈ 1.2 AU), up to 2 700 times as luminous but cooler (≈ 2 600 K), engulfing Mercury and Venus and probably Earth. A helium flash then ignites helium fusion; after a second expansion the outer layers drift away as a planetary nebula, leaving a white dwarf that slowly cools.',
      why: 'Understanding where we live — the scale, origin and future of our system — is the foundation of astronomy, and exam questions ask about units, the nebular hypothesis, the inner/outer division, tidal locking and the Sun’s fate.',
      problem: 'Explain why the planets are where they are, why they differ, and what will happen to them.',
      where: 'Spacecraft trajectory planning, exoplanet searches, asteroid-impact risk, planetary science, education.',
      happens: 'Cloud collapse → disc → Sun ignites → planetesimals → rocky planets inside the frost line, giants outside → resonances and migration → gas cleared → billions of years of stability → red giant → white dwarf.',
      model: '<b>A pizza-dough spin:</b> a lump of dough spun in the air flattens into a disc — just as a collapsing, rotating cloud flattens into a protoplanetary disc, with the heavy toppings (rock) staying near the hot centre and the light ones flung outward.',
      outcomes: ['List the members of the solar system and its place in the galaxy.', 'Convert between AU, light years and parsecs, and use a scale model.', 'Apply Kepler’s third law.', 'Explain the nebular hypothesis, the frost line and the inner/outer division.', 'Describe tidal locking and the Sun’s fate.']
    },
    B: {
      title: 'The solar system on a football field',
      story: 'Shrink everything by a factor of a billion. The Sun becomes a 1.4 m beach ball on the centre spot; the Earth a 1.3 cm grape 150 m away — beyond the stadium. The Moon is a 3.5 mm pea only 38 cm from the grape. Jupiter, a 14 cm grapefruit, sits 780 m out and takes 11.9 years to go round (P = √(5.2³)). Neptune is 4.5 km away and needs 165 years. The nearest star, Proxima Centauri, is another beach ball — 40 000 km away, the Earth’s circumference. Light from the Sun reaches the Earth in 8.3 minutes and Neptune in about 4.2 hours. Everything inside the frost line, about 400 m from the beach ball in this model, is small and rocky; everything beyond is a giant.',
      life: [['🌍', 'Seasons and years', 'Earth’s orbit.'], ['🌕', 'Same face of the Moon', 'Tidal locking.'], ['🌊', 'Tides', 'Moon’s pull.'], ['☄️', 'Comets', 'Oort cloud visitors.'], ['🛰️', 'Space missions', 'Kepler’s laws.']],
      tech: [['AU · ly · pc', 'Distance units', ''], ['Kepler III', 'P² = a³', ''], ['Nebular hypothesis', 'Disc formation', ''], ['Frost line', '≈ 2.7 AU', ''], ['Red giant', 'Sun’s fate', '']],
      map: [['Spinning dough', 'Protoplanetary disc', ''], ['Heavy toppings', 'Rock near the Sun', ''], ['Light toppings', 'Gas far out', ''], ['Dough bubble', 'Red-giant expansion', '']],
      reality: 'Thousands of confirmed exoplanet systems show discs, migrating giants and resonances — the nebular hypothesis is now observed, not just inferred.'
    },
    C: {
      intro: 'One cloud, two kinds of planets.',
      math: `<div class="formula">P² = a³ / M &nbsp;&nbsp; (P years, a AU, M solar masses)</div>
        <div class="formula" style="font-size:1rem">1 AU = 1.496 × 10⁸ km · 1 ly = 9.461 × 10¹² km · 1 pc = 3.26 ly = 206 265 AU</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Nebular hypothesis', desc: 'A collapsing cloud forms a disc and the Sun; rock condenses inside the frost line and gas giants form beyond it; the young Sun clears the gas.',
        nodes: [['c', 10, 70, 160, 60, 'Molecular cloud', 'collapses 4.6 Gyr ago', 'slate'], ['d', 220, 70, 170, 60, 'Disc + protostar', '≈ 200 AU disc', 'blue'], ['s', 440, 70, 150, 60, 'Sun ignites', 'fusion, equilibrium', 'amber'], ['r', 640, 10, 200, 56, 'Rocky planets', 'inside the frost line', 'red'], ['g', 640, 130, 200, 56, 'Giant planets', 'beyond the frost line', 'purple'], ['w', 890, 70, 200, 60, 'Gas cleared', 'T-Tauri wind', 'green']],
        edges: [['c', 'd', ''], ['d', 's', ''], ['s', 'r', ''], ['s', 'g', ''], ['r', 'w', ''], ['g', 'w', '']]
      },
      legend: [['blue', 'Disc'], ['amber', 'Sun'], ['red', 'Rocky'], ['purple', 'Giant'], ['green', 'Clearing']]
    },
    D: {
      intro: 'Shrink the solar system by a billion, check Kepler’s law for all eight planets, watch formation step by step, and follow the Sun to the end of its life.',
      whatif: 'Set a planet’s distance to 2 AU or 10 AU: how long is its year, and would it be rocky or a giant?',
      reality: 'Orbits and sizes are real values; the frost line at 2.7 AU is an approximate boundary.'
    },
    E: [
      ['Members and location', 'Sun, planets, moons, small bodies; Orion spur.', 'Know the system.', 'Oort cloud', 'Galaxy', 'Inventory', 'Units.'],
      ['Units and scale', 'AU, ly, pc; 1:10⁹ model.', 'Grasp distances.', 'Parsec', 'Distances', 'Model', 'Kepler.'],
      ['Kepler’s laws', 'Ellipses, areas, P² = a³.', 'Predict orbits.', 'Third law', 'a', 'Period', 'Formation.'],
      ['Nebular hypothesis', 'Collapse, disc, ignition.', 'Origin.', 'Planetesimals', 'Cloud', 'Planets', 'Frost line.'],
      ['Frost line', 'Rocky vs giant planets.', 'Two families.', 'Resonances', 'Disc temperature', 'Composition', 'Tides.'],
      ['Tides and fate', 'Tidal locking; red giant, white dwarf.', 'Future.', 'Roche limit', 'Sun ages', 'End states', 'Done.']
    ],
    F: [
      { term: 'Astronomical unit, light year, parsec', alias: ['astronomical unit', 'au', 'light year', 'parsec', 'pc', 'ly'], def: 'Earth–Sun distance; distance light travels in a year; distance where 1 AU subtends 1″.', purpose: 'Express huge distances.', how: '1 pc = 3.26 ly = 206 265 AU.', example: 'Proxima: 1.30 pc.', related: 'Parallax', deep: '<p>1 AU ranges 147–152 million km.</p>' },
      { term: 'Kepler’s third law', alias: ['kepler', 'kepler’s third law', 'keplers law', 'p2 = a3', 'orbital period'], def: 'P² = a³ for planets of the Sun (P years, a AU).', purpose: 'Predict periods.', how: 'Divide a³ by the central mass for other systems.', example: 'Jupiter: √(5.2³) = 11.9 years.', related: 'Galactic mass', deep: '<p>First law: ellipses; second: equal areas.</p>' },
      { term: 'Nebular hypothesis', alias: ['nebular hypothesis', 'nebulae hypothesis', 'protoplanetary disc', 'planetesimal', 'accretion'], def: 'Formation of the solar system from a collapsing, spinning cloud.', purpose: 'Explain the planets.', how: 'Collapse, disc, ignition, accretion.', example: 'Orion nebula discs.', related: 'Frost line', deep: '<p>Kant 1755, Laplace 1796.</p>' },
      { term: 'Frost line', alias: ['frost line', 'snow line', 'terrestrial planets', 'gas giants', 'jovian planets', 'rocky dwarfs'], def: 'The distance beyond which ices condense (≈ 2.7 AU).', purpose: 'Explain two planet families.', how: 'Rock inside; gas and ice giants outside.', example: 'Jupiter just outside it.', related: 'Asteroid belt', deep: '<p>Inner material was only 0.6% of the nebula’s mass.</p>' },
      { term: 'Orbital resonance', alias: ['orbital resonance', 'resonance', 'asteroid belt', 'migration'], def: 'Orbital periods in simple integer ratios that reinforce gravitational tugs.', purpose: 'Explain gaps and migration.', how: 'Repeated alignments.', example: 'Jupiter–Saturn 2:5; asteroid belt.', related: 'Formation', deep: '<p>The Galilean moons are in resonance.</p>' },
      { term: 'Tidal locking', alias: ['tidal locking', 'tidally locked', 'tides', 'roche limit'], def: 'Rotation period equals orbital period.', purpose: 'Why we see one face of the Moon.', how: 'Tidal friction transfers angular momentum.', example: 'Moon: 27.3 days for both.', related: 'Roche limit', deep: '<p>Fast moons spiral in (Phobos); slow ones recede (our Moon).</p>' },
      { term: 'Red giant and white dwarf', alias: ['red giant', 'white dwarf', 'planetary nebula', 'helium flash', 'fate of the sun'], def: 'The Sun’s late stages.', purpose: 'Predict the future.', how: 'Shell burning swells the star; layers ejected; core remains.', example: '≈ 250× radius in 7.5 Gyr.', related: 'The Sun', deep: '<p>The Sun is not massive enough to become a neutron star.</p>' }
    ],
    G: function () {
      const S = VCS.solsys, m = S.model(), P = S.periods();
      return {
        intro: 'Scale, periods and light times.',
        steps: [
          ['Scale model (÷ 10⁹)', `<div class="calc">Sun ${m.sun.toFixed(2)} m · Earth ${(m.earth * 100).toFixed(2)} cm at ${m.earthDist.toFixed(0)} m · Moon ${(m.moonDist * 100).toFixed(0)} cm away\nJupiter ${(m.jupiter * 100).toFixed(0)} cm at ${m.jupiterDist.toFixed(0)} m · Neptune ${(m.neptuneDist / 1000).toFixed(1)} km · Proxima ${(m.proxima / 1000).toFixed(0)} km</div>`],
          ['Kepler periods', `<div class="calc">${P.map(([n, p]) => `${n}: ${p.toFixed(2)} y`).join(' · ')}</div>`],
          ['Light travel', `<div class="calc">Earth ${S.lightMinutes(1).toFixed(1)} min · Neptune ${(S.lightMinutes(30.07) / 60).toFixed(1)} h</div>`],
          ['Frost line', `<div class="calc">${S.PLANETS.map(p => `${p[0]} ${p[1] < S.FROST_AU ? 'inside' : 'outside'}`).join(' · ')}</div>`]
        ],
        result: `<p>Jupiter’s year is ${P[4][1].toFixed(1)} Earth years; light takes ${S.lightMinutes(1).toFixed(1)} minutes to reach us from the Sun.</p>`,
        interpret: 'Kepler’s law fits every planet because they all orbit the same mass.',
        tryit: ['An asteroid at 2.8 AU: period?', `<div class="calc">√(2.8³) = <span class="hl">${A.keplerP(2.8).toFixed(2)} years</span></div>`],
        verify: { model: m, P: P.map(p => p[1]), lightEarth: S.lightMinutes(1), inside: S.PLANETS.filter(p => p[1] < S.FROST_AU).length }
      };
    },
    H: {
      tables: [
        { title: 'The planets', head: ['Planet', 'a (AU)', 'Diameter (km)', 'Type', 'Moons'], rows: VCS.solsys.PLANETS.map(p => [p[0], String(p[1]), p[2].toLocaleString('en'), p[3], String(p[4])]) },
        { title: 'Formation sequence', head: ['Stage', 'What happens'], rows: VCS.solsys.FORMATION }
      ],
      choose: { options: ['Rocky planet', 'Gas giant', 'Ice giant'], questions: [['Dense, slow rotation, solid surface', [3, 0, 0], [1, 0, 0], 'Inner planets.'], ['Mostly hydrogen and helium, deep atmosphere, fast spin', [0, 3, 1], [0, 1, 0], 'Jupiter, Saturn.'], ['Water, methane and ammonia ices; far out', [0, 1, 3], [0, 0, 1], 'Uranus, Neptune.']] }
    },
    I: {
      adv: [['Explains composition', 'Rocky vs giant.'], ['Predictive', 'Exoplanet systems.'], ['Quantitative', 'Kepler’s laws.'], ['Testable', 'Observed discs.']],
      dis: [['Migration puzzles', 'Uranus and Neptune.'], ['Water origin debated', 'Comets or asteroids.'], ['Chaos', 'Long-term orbits unpredictable.']],
      lim: [['Approximate frost line', 'Changed over time.'], ['Pluto', 'Dwarf planet.'], ['Model scale', 'Hard to picture.']],
      apps: [['Mission planning', ''], ['Exoplanets', ''], ['Impact risk', ''], ['Education', '']]
    },
    J: {
      defs: [['Parsec', `The distance at which ${kw('1 AU subtends one arcsecond')}: 3.26 ly.`], ['Frost line', `The distance from the Sun beyond which ${kw('ices can condense')}.`], ['Tidal locking', `When a body’s ${kw('rotation period equals its orbital period')}.`]],
      two: [['Kepler’s third law?', `<p>${kw('P² = a³')} (years, AU).</p>`], ['Inner vs outer planets?', `<p>${kw('Rocky dwarfs vs gas and ice giants')}.</p>`], ['The Sun’s final state?', `<p>${kw('White dwarf')}.</p>`]],
      five: [['Explain the nebular hypothesis.', '<p>Collapse, disc, ignition, planetesimals, frost line, clearing; evidence from discs and exoplanets.</p>'], ['Why does the Moon always show the same face?', '<p>Tidal locking: rotation = revolution, 27.3 days; tidal friction.</p>']],
      ten: [['Describe the formation and future of the solar system.', '<p>Nebular hypothesis, frost line, asteroid belt, migration; red giant, helium flash, planetary nebula, white dwarf.</p>']],
      numerical: [['Saturn at 9.54 AU: period?', '<div class="calc">√(9.54³) = <span class="hl">29.5 years</span></div>'], ['1 pc in light years?', '<div class="calc"><span class="hl">3.26</span></div>']],
      marks: '<ul class="mb-0"><li>Formation: 4.</li><li>Calculations: 3.</li><li>Fate: 3.</li></ul>',
      keywords: ['AU', 'light year', 'parsec', 'Kepler', 'nebular hypothesis', 'protoplanetary disc', 'planetesimal', 'frost line', 'asteroid belt', 'resonance', 'tidal locking', 'red giant', 'white dwarf']
    },
    K: [
      { t: 'mcq', q: 'Which planets are in the inner solar system?', o: ['Mercury, Venus, Earth, Mars', 'Mercury, Venus, Earth', 'Mercury to Jupiter', 'Earth and Mars only'], a: 0, why: 'The four rocky planets inside the asteroid belt.', no: [null, 'Mars too.', 'Jupiter is outer.', 'Too few.'] },
      { t: 'num', q: 'A planet orbits at 4 AU from the Sun. Its period in years (P² = a³)?', a: 8, tol: 0.01, why: '√64 = 8.' },
      { t: 'tf', q: 'True or false: the gas giants formed beyond the frost line where ices could condense.', a: true, why: 'More solid material and gas.' },
      { t: 'mcq', q: 'The Sun will end its life as a…', o: ['White dwarf', 'Neutron star', 'Black hole', 'Brown dwarf'], a: 0, why: 'Too light for a neutron star.', no: [null, 'Needs more mass.', 'Needs much more mass.', 'Failed star.'] },
      { t: 'fill', q: 'The Moon always shows the same face because it is tidally ____.', a: ['locked'], why: 'Rotation = revolution.' },
      { t: 'order', q: 'Order the steps of the nebular hypothesis.', o: ['Cloud collapses', 'Disc and protostar form', 'Sun ignites', 'Planetesimals collide into planets'], why: 'Collapse → disc → fusion → accretion.' },
      { t: 'mcq', q: 'Why is there no planet in the asteroid belt?', o: ['Jupiter’s gravitational resonances disrupted accretion', 'It was too hot', 'The Sun’s wind blew it away', 'It collided with Mars'], a: 0, why: 'Resonances.', no: [null, 'Not the reason.', 'Wind removed gas, not rock.', 'No.'] },
      { t: 'num', q: 'How many light years in 2 parsecs (1 pc = 3.26 ly)?', a: 6.52, tol: 0.01, why: '2 × 3.26.' },
      { t: 'match', q: 'Match.', o: [['Kuiper belt', 'Beyond Neptune'], ['Oort cloud', 'Distant comet reservoir'], ['Asteroid belt', 'Between Mars and Jupiter'], ['Frost line', '≈ 2.7 AU']], why: 'Regions.' },
      { t: 'scn', q: 'Which reason is NOT used to exclude Pluto from the planets?', o: ['It is not spherical', 'It is too small', 'Its orbit is highly inclined', 'Its orbit is highly eccentric'], a: 0, why: 'Pluto is round; it has not cleared its orbit.', no: [null, 'A factor.', 'A factor.', 'A factor.'] }
    ],
    L: { scenario: 'Explain how the solar system formed and how it will end.', model: '<p>“The solar system — the Sun, eight planets, moons, asteroids, comets, the Kuiper belt and Oort cloud — sits in the Orion spur of the Milky Way. Distances are measured in <b>AU</b>, <b>light years</b> and <b>parsecs</b>; planets obey <b>Kepler’s third law P² = a³</b>. By the <b>nebular hypothesis</b>, 4.6 billion years ago a cloud collapsed into a spinning <b>protoplanetary disc</b>; the Sun ignited; dust grew into <b>planetesimals</b>. Inside the <b>frost line</b> only rock and metal survived, giving rocky dwarfs; beyond it ices and gas formed the giants. Jupiter’s <b>resonances</b> left the asteroid belt; the young Sun’s wind cleared the gas. Tides <b>lock</b> the Moon’s rotation to its orbit. In about 5 billion years the Sun becomes a <b>red giant</b>, engulfing the inner planets, then sheds a <b>planetary nebula</b> and ends as a <b>white dwarf</b>.”</p>', checklist: ['Members', 'Units', 'Kepler III', 'Nebular hypothesis', 'Disc', 'Frost line', 'Rocky vs giant', 'Resonances', 'Tidal locking', 'Red giant', 'White dwarf'] },
    M: {
      myths: [['The Sun will explode as a supernova.', 'It becomes a white dwarf.', ''], ['The Moon does not rotate.', 'It rotates once per orbit.', ''], ['Space distances are like a map.', 'The scale is almost empty.', ''], ['All planets formed where they are.', 'Giants migrated.', ''], ['A parsec is a unit of time.', 'It is distance.', '']],
      sheet: { def: 'Sun, planets and small bodies from one cloud.', flow: 'collapse → disc → Sun → planetesimals → rocky / giant → clearing → red giant → white dwarf', points: ['1 pc = 3.26 ly.', 'P² = a³.', 'Frost line ≈ 2.7 AU.', 'Tidal locking 27.3 d.', 'Red giant ≈ 250 R☉.'], keywords: ['AU', 'Kepler', 'nebular', 'frost line', 'white dwarf'], formula: 'P² = a³' }
    }
  });
})();
