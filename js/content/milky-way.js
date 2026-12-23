/* VisualCS content — the Milky Way: what the band is, Herschel's map and interstellar extinction, Shapley's globular clusters and the Sun's 8 kpc position, disk / bulge / halo and stellar populations, 21-cm mapping and spiral arms, density waves and the winding problem, the flat rotation curve and dark matter, and Sagittarius A* (sections A–M). Simulation: js/viz/milky-way.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const A = VCS.astro, K = A.K;
  const R_SUN = 8000, V_SUN = 220; // pc, km/s (round textbook values)
  const COMPONENTS = [['Disk', '≈ 50 kpc (160 000 ly) across, ≈ 600 pc thick', 'Metal-rich Population I stars, gas, dust, spiral arms, star formation'], ['Central bulge', '≈ 2 kpc (6 500 ly) across', 'Mix of Population I and II; bar or peanut shape'], ['Halo', 'Spherical, extends far beyond the disk', 'Old, metal-poor Population II stars, globular clusters, dark matter']];
  /** Orbit of the Sun: period (Myr) and number of orbits since the Sun formed. */
  function sunOrbit(r = R_SUN, v = V_SUN) { const P = A.orbitYears(r, v) / 1e6; return { P, orbits: 4600 / P }; }
  /** Mass enclosed within r (pc) for a circular speed v (km/s), in solar masses. */
  const enclosed = (rKpc, v = V_SUN) => A.enclosedMass(v, rKpc * 1000);
  /** Rotation curves (km/s): observed is flat at 220 beyond ~ 3 kpc; Keplerian if all mass lay inside 8 kpc. */
  const observed = rKpc => V_SUN * Math.min(1, rKpc / 3) ** 0.6;
  const keplerian = rKpc => (rKpc <= 8 ? observed(rKpc) : V_SUN * Math.sqrt(8 / rKpc));
  /** Dark fraction at radius r: 1 − (mass predicted from visible matter / mass from the observed curve). */
  const darkFraction = rKpc => 1 - enclosed(8) / enclosed(rKpc);
  /** Winding problem: extra turns made by gas at r1 compared with r2 after t Myr with a flat curve. */
  const winding = (tMyr, r1 = 4, r2 = 8) => tMyr * (1 / sunOrbit(r1 * 1000).P - 1 / sunOrbit(r2 * 1000).P);
  /** Sgr A*: mass from the star S2's orbit (a AU, P years) by Kepler's third law. */
  const sgrA = (a = 1000, P = 16) => A.keplerM(a, P);
  /** 21-cm line: rest wavelength and line-of-sight velocity from an observed wavelength (cm). */
  const L21 = 21.106;
  const v21 = lamCm => K.C * (lamCm - L21) / L21;
  VCS.mway = { R_SUN, V_SUN, COMPONENTS, sunOrbit, enclosed, observed, keplerian, darkFraction, winding, sgrA, L21, v21 };

  VCS.defineTopic('milky-way', {
    tagline: 'A barred spiral of about <b>200 billion stars</b>: a 50 kpc disk, a bulge and a halo. The Sun sits 8 kpc out, orbiting at <b>220 km/s every ≈ 220 million years</b>; <b>21-cm</b> radio maps reveal the arms, a <b>flat rotation curve</b> reveals dark matter, and star S2 reveals a <b>4-million-solar-mass black hole</b>.',
    A: {
      what: 'The Milky Way — the faint band of light across the night sky — is our own disk-shaped galaxy seen edge-on from inside: the combined glow of about 200 billion stars. Its dark streaks are clouds of interstellar dust, which cause interstellar extinction: distant objects are dimmed, reddened or hidden completely, so in visible light we see only nearby stars. That fooled William Herschel (1785), whose star counts put the Sun near the centre of a small flattened system. Harlow Shapley (1917) instead mapped globular clusters — tight spherical swarms of up to a million old stars, bright enough to see far away and mostly lying in the halo outside the obscuring disk. Their distances come from pulsating variable stars (Cepheids and RR Lyrae) with a known period–luminosity relation. The clusters form a huge spherical distribution centred not on the Earth but on a point in the direction of Sagittarius, so the Sun lies in the disk about 8 000 pc (26 000 ly) from the centre. Infrared light penetrates the dust: far-infrared (~ 50 μm) shows warm dust at about 50 K, near-infrared (~ 2 μm) shows cool stars including red giants, and both reveal three components. The disk is about 50 kpc (160 000 ly) across and about 600 pc (2 000 ly) thick, rich in gas and dust, with metal-rich Population I stars; the Sun, at 8 kpc, orbits the centre at about 220 km/s, taking about 220 million years per orbit (about 20 orbits since it formed). The central bulge is about 2 kpc across, mixes Population I and II stars, and has a bar or peanut shape — the Milky Way is a barred spiral. The halo surrounds the disk and holds old, metal-poor Population II stars, isolated or in globular clusters. The disk is not uniform: it has spiral arms, and the Sun lies just outside the Orion arm (Orion spur). Because dust hides the arms optically, they were mapped with the 21-cm radio line of neutral hydrogen: when the electron’s spin flips relative to the proton’s, the atom emits a tiny radio photon at 21 cm (1 420 MHz). Radio waves pass through dust, so the whole galaxy is visible; along one line of sight, gas at different distances moves at different speeds, so the Doppler shift of the 21-cm line gives velocity and hence distance, building a two-dimensional map of hydrogen concentrated in spiral arms. The arms contain young, hot, luminous O and B stars (blue), HII regions — emission nebulae glowing red around O and B stars — and neutral hydrogen that feeds star formation: arms are star-forming regions. They cannot be material arms carried round by rotation, because inner parts orbit faster in angle and the arms would wind up tightly and disappear within a few hundred million years (the winding problem). Instead they are density waves — slow-moving regions where stars, gas and dust are more densely packed, like a cosmic traffic jam. Gas orbiting rapidly overtakes the wave, slows and is compressed as it passes through, and the compression triggers star formation; the brightest stars die before they leave the arm, so arms are outlined by young blue stars. Orbital speeds also show that most of the galaxy’s mass is invisible. If the mass were concentrated where the light is, speeds beyond the Sun would fall off like Kepler’s law, v ∝ 1/√r; instead the rotation curve stays flat at about 220 km/s far out. Since M(r) = v²r/G, the enclosed mass keeps growing linearly with radius: about 9 × 10¹⁰ M☉ inside the Sun’s orbit but several times more out to 40 kpc. The difference is dark matter in an extended halo, making up most of the galaxy’s mass. The galactic nucleus lies 8 kpc away in Sagittarius, near the strong radio source Sagittarius A, flanked by lobes of hot X-ray gas. Infrared tracking of stars orbiting it shows that star S2 moves at up to about 5 000 km/s (2% of light speed) on a 16-year orbit; Kepler’s third law gives a central mass of about 4 million solar masses (older estimates gave 3.7 × 10⁶ M☉; about 4.3 × 10⁶ today) inside a region smaller than the solar system — a supermassive black hole, Sagittarius A*, imaged by the Event Horizon Telescope in 2022.',
      why: 'Knowing the structure of our galaxy — and that most of its mass is dark — underpins all of extragalactic astronomy and cosmology; exam questions ask about the Sun’s location, components, 21-cm mapping, density waves and the central black hole.',
      problem: 'Map a galaxy from inside it, through dust, and weigh it.',
      where: 'Radio astronomy, infrared surveys, Gaia mapping, dark-matter research, black-hole physics.',
      happens: 'Dust hides the disk → globular clusters locate the centre → infrared shows disk/bulge/halo → 21-cm maps the arms → density waves explain them → rotation curve reveals dark matter → S2 weighs the black hole.',
      model: '<b>A traffic jam on a ring road:</b> cars (gas and stars) drive at full speed but bunch up and slow where the jam is (the spiral arm). The jam moves slowly and keeps its shape even though different cars pass through it — a density wave.',
      outcomes: ['Explain how the Sun’s position in the galaxy was found.', 'Describe the disk, bulge and halo and stellar populations.', 'Explain 21-cm mapping and the density-wave theory.', 'Use the rotation curve to infer dark matter.', 'Weigh Sgr A* with Kepler’s third law.']
    },
    B: {
      title: 'Weighing the Galaxy with one star',
      story: 'The Sun moves at 220 km/s on a circle of radius 8 kpc. The circumference is 2π × 8 000 × 3.09 × 10¹³ km ≈ 1.55 × 10¹⁸ km; at 220 km/s that takes 7 × 10¹⁵ s, about 223 million years. Balancing gravity against the circular motion gives the mass inside the orbit: M = v²r/G ≈ 9 × 10¹⁰ suns. Go out to 40 kpc and the speed is still 220 km/s, so the mass inside is five times larger — yet there are few stars out there. Most of the Galaxy is dark. At the very centre, the star S2 completes an orbit about 1 000 AU across in 16 years; P² = a³/M gives M = 1 000³ / 16² ≈ 3.9 million suns, squeezed into a space smaller than our solar system.',
      life: [['🌌', 'The band in a dark sky', 'Edge-on disk.'], ['🌫️', 'Dark rift in Cygnus', 'Dust lanes.'], ['📻', 'Radio telescopes', '21-cm mapping.'], ['🚗', 'Traffic jams', 'Density waves.'], ['🕳️', 'Black-hole image 2022', 'Sgr A*.']],
      tech: [['Globular clusters', 'Locate the centre', ''], ['21-cm line', 'Map hydrogen', ''], ['Density waves', 'Spiral arms', ''], ['Rotation curve', 'Dark matter', ''], ['Kepler III', 'Black-hole mass', '']],
      map: [['Ring road', 'Galactic disk', ''], ['Cars', 'Gas and stars', ''], ['Jam', 'Spiral arm', ''], ['Jam’s slow drift', 'Pattern speed', '']],
      reality: 'Gaia has measured the motions of over a billion Milky Way stars; the 2020 Nobel Prize recognised the discovery of the black hole at its centre.'
    },
    C: {
      intro: 'Three components and four probes.',
      math: `<div class="formula">P = 2πr / v ≈ 223 Myr &nbsp;·&nbsp; M(r) = v² r / G &nbsp;·&nbsp; M = a³ / P² (M☉, AU, yr)</div>
        <div class="formula">v = c (λ − λ₀) / λ₀ &nbsp;&nbsp; λ₀ = 21.1 cm (1 420 MHz)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'How we map our galaxy', desc: 'Globular clusters locate the centre; infrared reveals disk, bulge and halo; 21-cm radio maps the spiral arms; rotation speeds reveal dark matter; stellar orbits weigh the black hole.',
        nodes: [['g', 10, 70, 170, 60, 'Globular clusters', 'centre in Sagittarius', 'amber'], ['i', 230, 10, 180, 56, 'Infrared', 'disk, bulge, halo', 'red'], ['r', 230, 134, 180, 56, '21-cm radio', 'spiral arms', 'blue'], ['d', 470, 134, 170, 56, 'Density waves', 'star formation', 'purple'], ['v', 700, 70, 180, 60, 'Rotation curve', 'flat → dark matter', 'slate'], ['s', 930, 70, 160, 60, 'S2 orbit', 'Sgr A* ≈ 4 × 10⁶ M☉', 'green']],
        edges: [['g', 'i', ''], ['g', 'r', ''], ['r', 'd', ''], ['i', 'v', ''], ['d', 'v', ''], ['v', 's', '']]
      },
      legend: [['amber', 'Location'], ['red', 'Structure'], ['blue', 'Arms'], ['slate', 'Mass'], ['green', 'Centre']]
    },
    D: {
      intro: 'Find the centre from globular clusters, view the disk, bulge and halo, watch material arms wind up, compare the flat and Keplerian rotation curves at any radius, and weigh Sgr A*.',
      whatif: 'Move out to 40 kpc: how much of the enclosed mass is dark?',
      reality: 'The observed curve is idealised as flat at 220 km/s; the Keplerian curve assumes all mass inside 8 kpc.'
    },
    E: [
      ['The band', '200 billion stars, dust lanes.', 'What we see.', 'Extinction', 'Sky', 'Disk view', 'Location.'],
      ['Our location', 'Globular clusters → 8 kpc.', 'Find the centre.', 'RR Lyrae', 'Clusters', 'Sun’s position', 'Shape.'],
      ['Components', 'Disk, bulge, halo; populations.', 'Structure.', 'Population I/II', 'IR maps', 'Anatomy', 'Arms.'],
      ['Spiral arms', '21 cm; O/B stars, HII regions.', 'Map the disk.', 'Doppler', 'Radio', 'Arms', 'Cause.'],
      ['Density waves', 'Traffic jam; winding problem.', 'Explain arms.', 'Star formation', 'Rotation', 'Persistent arms', 'Mass.'],
      ['Mass and centre', 'Flat curve; Sgr A*.', 'Dark matter, black hole.', 'Event Horizon Telescope', 'Speeds', 'Mass', 'Done.']
    ],
    F: [
      { term: 'Interstellar extinction', alias: ['interstellar extinction', 'extinction', 'interstellar dust', 'dust lanes'], def: 'Dimming and reddening of light by dust in the disk.', purpose: 'Why visible light shows only nearby stars.', how: 'Dust absorbs and scatters.', example: 'Herschel’s wrong map.', related: 'Infrared, 21 cm', deep: '<p>Infrared and radio pass through.</p>' },
      { term: 'Globular cluster', alias: ['globular cluster', 'globular clusters', 'shapley', 'rr lyrae'], def: 'Spherical swarm of up to a million old stars, mostly in the halo.', purpose: 'Locate the galactic centre.', how: 'Distances from RR Lyrae and Cepheids.', example: 'Centred on Sagittarius.', related: 'Halo', deep: '<p>Shapley, 1917.</p>' },
      { term: 'Disk, bulge and halo', alias: ['disk', 'galactic disk', 'bulge', 'central bulge', 'halo', 'galactic halo', 'population i', 'population ii'], def: 'The three components of the Galaxy.', purpose: 'Describe structure.', how: 'Disk Population I; halo Population II.', example: 'Disk 50 kpc × 600 pc.', related: 'Stellar populations', deep: '<p>Population I = young, metal-rich; II = old, metal-poor.</p>' },
      { term: '21-cm line', alias: ['21-cm', '21 cm', '21cm', 'neutral hydrogen', 'hi', 'spin flip'], def: 'Radio emission from a spin flip in neutral hydrogen.', purpose: 'Map gas through dust.', how: 'Doppler shift gives velocity and distance.', example: 'Spiral arms revealed.', related: 'Radio astronomy', deep: '<p>1 420 MHz.</p>' },
      { term: 'Density wave', alias: ['density wave', 'density waves', 'spiral arms', 'winding problem', 'spiral arm'], def: 'A slowly moving compression pattern that forms spiral arms.', purpose: 'Explain persistent arms.', how: 'Gas compressed in the wave forms stars.', example: 'Cosmic traffic jam.', related: 'Star formation', deep: '<p>Material arms would wind up in a few hundred million years.</p>' },
      { term: 'Rotation curve and dark matter', alias: ['rotation curve', 'flat rotation curve', 'dark matter', 'dark halo'], def: 'Orbital speed vs radius; flat curves imply unseen mass.', purpose: 'Weigh the galaxy.', how: 'M = v²r/G.', example: '220 km/s out to 40 kpc.', related: 'Cosmology', deep: '<p>Most of the Galaxy’s mass is dark.</p>' },
      { term: 'Sagittarius A*', alias: ['sagittarius a*', 'sgr a*', 'sagittarius a', 'supermassive black hole', 's2'], def: 'The supermassive black hole at the galactic centre.', purpose: 'Explain the nucleus.', how: 'S2’s orbit + Kepler.', example: '≈ 4 × 10⁶ M☉.', related: 'Black holes', deep: '<p>Imaged by the Event Horizon Telescope in 2022.</p>' }
    ],
    G: function () {
      const W = VCS.mway, o = W.sunOrbit(), m8 = W.enclosed(8), m40 = W.enclosed(40), bh = W.sgrA();
      return {
        intro: 'Orbit, mass and the central black hole.',
        steps: [
          ['Sun’s orbit', `<div class="calc">P = 2π × 8 000 pc / 220 km/s = ${o.P.toFixed(0)} million years\n4 600 / ${o.P.toFixed(0)} ≈ ${o.orbits.toFixed(1)} orbits since the Sun formed</div>`],
          ['Mass inside 8 kpc', `<div class="calc">M = v²r/G = ${m8.toExponential(2)} M☉</div>`],
          ['Mass inside 40 kpc', `<div class="calc">flat curve: M = ${m40.toExponential(2)} M☉ → dark fraction ${(W.darkFraction(40) * 100).toFixed(0)}%</div>`],
          ['Winding problem', `<div class="calc">after 500 Myr gas at 4 kpc has gone ${W.winding(500).toFixed(2)} more turns than gas at 8 kpc</div>`],
          ['Sgr A*', `<div class="calc">S2: a ≈ 1 000 AU, P ≈ 16 y → M = 1 000³ / 16² = ${bh.toExponential(2)} M☉</div>`]
        ],
        result: `<p>The Sun orbits every ${o.P.toFixed(0)} Myr; the central black hole is about ${(bh / 1e6).toFixed(1)} million solar masses.</p>`,
        interpret: 'Flat rotation means mass grows with radius even where light fades: dark matter.',
        tryit: ['21-cm line observed at 21.113 cm. Velocity?', `<div class="calc">c × 0.007/21.106 = <span class="hl">${W.v21(21.113).toFixed(0)} km/s (receding)</span></div>`],
        verify: { P: o.P, orbits: o.orbits, m8, m40, dark40: W.darkFraction(40), wind: W.winding(500), bh, v21: W.v21(21.113) }
      };
    },
    H: {
      tables: [
        { title: 'Components of the Milky Way', head: ['Component', 'Size', 'Contents'], rows: VCS.mway.COMPONENTS },
        { title: 'Ways of seeing the Galaxy', head: ['Probe', 'Reveals'], rows: [['Visible light', 'Nearby stars only (extinction)'], ['Globular clusters', 'Centre and Sun’s distance'], ['Far-infrared (≈ 50 μm)', 'Warm dust'], ['Near-infrared (≈ 2 μm)', 'Cool stars, bulge'], ['21-cm radio', 'Neutral hydrogen, spiral arms'], ['Stellar orbits', 'Central black hole']] }
      ],
      choose: { options: ['21-cm radio', 'Infrared', 'Globular clusters'], questions: [['Map the spiral arms through dust', [3, 1, 0], [1, 0, 0], 'Hydrogen gas.'], ['See the central bulge’s stars', [0, 3, 0], [0, 1, 0], 'Near-IR.'], ['Find where the centre is', [0, 1, 3], [0, 0, 1], 'Shapley.']] }
    },
    I: {
      adv: [['Multi-wavelength', 'Each band shows a different part.'], ['Doppler mapping', '2-D map from inside.'], ['Dynamical mass', 'Includes dark matter.'], ['Black-hole proof', 'Stellar orbits.']],
      dis: [['Inside view', 'Far side hard to map.'], ['Dust', 'Hides visible light.'], ['Distance errors', 'Arm positions uncertain.']],
      lim: [['Idealised rotation', 'Circular orbits assumed.'], ['Dark-matter nature unknown', ''], ['Arm count debated', 'Two or four major arms.']],
      apps: [['Galaxy evolution', ''], ['Dark-matter searches', ''], ['Black-hole physics', ''], ['Star-formation studies', '']]
    },
    J: {
      defs: [['Interstellar extinction', `The ${kw('dimming of starlight by dust')} in the galactic disk.`], ['Density wave', `A slowly moving ${kw('region of higher density')} that forms spiral arms.`], ['21-cm line', `Radio emission from ${kw('neutral hydrogen')} when the electron’s spin flips.`]],
      two: [['Distance of the Sun from the centre?', `<p>${kw('About 8 kpc (26 000 ly)')}.</p>`], ['What is the halo made of?', `<p>${kw('Old, metal-poor Population II stars')} and globular clusters.</p>`], ['What does a flat rotation curve imply?', `<p>${kw('Dark matter')}.</p>`]],
      five: [['How was the Sun’s position in the Galaxy found?', '<p>Shapley: globular-cluster distances (RR Lyrae, Cepheids) centred on Sagittarius, 8 kpc away.</p>'], ['Why are spiral arms not wound up?', '<p>Density waves, not material arms; gas compressed, stars form.</p>']],
      ten: [['Describe the structure of the Milky Way and how it was discovered.', '<p>Extinction, globular clusters, disk/bulge/halo, populations, 21 cm, arms, density waves, rotation curve, dark matter, Sgr A*.</p>']],
      numerical: [['Sun: r = 8 kpc, v = 220 km/s. Orbital period?', '<div class="calc"><span class="hl">≈ 223 million years</span></div>'], ['S2: a = 1 000 AU, P = 16 y. Central mass?', '<div class="calc">10⁹ / 256 = <span class="hl">3.9 × 10⁶ M☉</span></div>']],
      marks: '<ul class="mb-0"><li>Structure: 4.</li><li>Arms: 3.</li><li>Mass: 3.</li></ul>',
      keywords: ['extinction', 'globular cluster', 'Shapley', '8 kpc', 'disk', 'bulge', 'halo', 'Population I/II', '21-cm', 'density wave', 'HII region', 'rotation curve', 'dark matter', 'Sgr A*']
    },
    K: [
      { t: 'mcq', q: 'How did Shapley locate the galactic centre?', o: ['From the distribution of globular clusters', 'From star counts in visible light', 'From 21-cm radio', 'From the Sun’s motion'], a: 0, why: 'Centred on Sagittarius.', no: [null, 'Herschel — fooled by dust.', 'Later.', 'No.'] },
      { t: 'num', q: 'The Sun is about 8 kpc from the centre. How many light years is that, in thousands (1 pc = 3.26 ly)?', a: 26.1, tol: 0.3, why: '8 000 × 3.26.' },
      { t: 'tf', q: 'True or false: radio waves at 21 cm pass through interstellar dust.', a: true, why: 'Dust does not scatter them.' },
      { t: 'mcq', q: 'Which stars mainly populate the halo?', o: ['Old, metal-poor Population II stars', 'Young O and B stars', 'Metal-rich Population I stars', 'Only white dwarfs'], a: 0, why: 'Halo is old.', no: [null, 'Arms.', 'Disk.', 'No.'] },
      { t: 'fill', q: 'Spiral arms are explained as ____ waves, like a cosmic traffic jam.', a: ['density'], why: 'Density-wave theory.' },
      { t: 'num', q: 'Star S2 orbits Sgr A* with a = 1 000 AU and P = 16 years. Central mass in millions of solar masses (M = a³/P²)? One decimal.', a: 3.9, tol: 0.05, why: '1e9/256 = 3.9e6.' },
      { t: 'order', q: 'Order the components from smallest to largest extent.', o: ['Central bulge', 'Disk', 'Halo'], why: '2 kpc, 50 kpc, beyond.' },
      { t: 'match', q: 'Match.', o: [['21-cm', 'Neutral hydrogen'], ['HII region', 'Ionised gas around O/B stars'], ['Globular cluster', 'Old stars in the halo'], ['Flat rotation curve', 'Dark matter']], why: 'Concepts.' },
      { t: 'mcq', q: 'Why can spiral arms not be fixed bands of material rotating with the disk?', o: ['They would wind up and disappear within a few hundred million years', 'The disk does not rotate', 'Stars move outward', 'Dust destroys them'], a: 0, why: 'Winding problem.', no: [null, 'It does.', 'No.', 'No.'] },
      { t: 'scn', q: 'Speeds stay at 220 km/s out to 40 kpc although few stars are there. What follows?', o: ['Much of the mass is unseen dark matter', 'Kepler’s laws fail', 'The Galaxy is shrinking', 'Measurements are wrong'], a: 0, why: 'M = v²r/G keeps rising.', no: [null, 'Gravity still holds.', 'No.', 'Consistent across galaxies.'] }
    ],
    L: { scenario: 'Explain how astronomers mapped and weighed the Milky Way from inside it.', model: '<p>“The Milky Way band is our <b>disk</b> seen edge-on, about 200 billion stars, crossed by dust that causes <b>interstellar extinction</b>, which misled Herschel. <b>Shapley</b> used <b>globular clusters</b> — distances from RR Lyrae and Cepheids — to show they centre on Sagittarius, putting the Sun <b>8 kpc</b> out. Infrared reveals the <b>disk</b> (50 kpc × 600 pc, Population I), barred <b>bulge</b> and <b>halo</b> (Population II). The <b>21-cm</b> hydrogen line passes through dust and, with Doppler shifts, maps the <b>spiral arms</b>, full of O/B stars and HII regions. Arms are <b>density waves</b>, not material, avoiding the winding problem. The Sun orbits at 220 km/s every ≈ 220 Myr; the <b>flat rotation curve</b> shows mass growing with radius — <b>dark matter</b>. Star S2’s orbit weighs <b>Sgr A*</b> at about 4 million solar masses — a supermassive black hole.”</p>', checklist: ['Extinction', 'Herschel', 'Shapley', 'Globular clusters', '8 kpc', 'Disk/bulge/halo', 'Populations', '21-cm', 'Spiral arms', 'Density waves', 'Rotation curve', 'Dark matter', 'Sgr A*'] },
    M: {
      myths: [['The Sun is at the centre of the Galaxy.', '8 kpc out.', ''], ['Spiral arms are made of the same stars forever.', 'Stars pass through density waves.', ''], ['Most of the Galaxy’s mass is in stars.', 'Most is dark matter.', ''], ['The black hole drives the Galaxy’s rotation.', 'It is a tiny fraction of the mass.', ''], ['We see the whole Galaxy in visible light.', 'Dust hides most of it.', '']],
      sheet: { def: 'Barred spiral of ≈ 200 billion stars with a dark halo.', flow: 'dust → globular clusters → IR structure → 21 cm arms → density waves → rotation curve → dark matter → Sgr A*', points: ['Sun 8 kpc, 220 km/s.', 'Disk 50 kpc × 600 pc.', 'Orbit ≈ 223 Myr.', 'M = v²r/G.', 'Sgr A* ≈ 4 × 10⁶ M☉.'], keywords: ['extinction', 'globular cluster', '21 cm', 'density wave', 'dark matter'], formula: 'M = v² r / G' }
    }
  });
})();
