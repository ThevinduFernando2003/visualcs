/* VisualCS content — measuring stars: stellar parallax and the parsec, the magnitude scale (5 magnitudes = 100×, one = 2.512×), apparent vs absolute magnitude and the distance modulus, the inverse-square law, colour and Wien's law, spectral types OBAFGKM, the Stefan–Boltzmann radius L ∝ R²T⁴, and the Hertzsprung–Russell diagram (sections A–M). Simulation: js/viz/measuring-stars.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const A = VCS.astro, K = A.K;
  const T_SUN = 5800; // rounded solar surface temperature used throughout
  /* Sample stars [name, T (K), L (Lsun)]. */
  const STARS = [['Sun', 5800, 1], ['Sirius A', 9940, 25.4], ['Vega', 9600, 40], ['Proxima Centauri', 3042, 0.0017], ['Arcturus', 4290, 170], ['Aldebaran', 3900, 440], ['Rigel', 12100, 120000], ['Betelgeuse', 3500, 60000], ['Sirius B', 25000, 0.056]];
  const radius = (L, T) => A.radiusLT(L, T, T_SUN);
  /** Luminosity class from the H-R position (radius and luminosity). */
  function lumClass(L, T) { const R = radius(L, T); if (R < 0.05) return 'white dwarf'; if (L >= 1e4) return 'supergiant'; if (R > 8) return 'giant'; return 'main sequence'; }
  const classify = () => STARS.map(([n, T, L]) => ({ n, T, L, R: radius(L, T), sp: A.spectral(T), cls: lumClass(L, T), peak: A.wien(T) * 1e9 }));
  /** Parallax → distance in pc and ly. */
  const parallax = p => ({ pc: A.parallaxPc(p), ly: A.parallaxPc(p) * K.PC_LY });
  /** Magnitude ladder: brightness of magnitude m relative to magnitude 6. */
  const ladder = () => [1, 2, 3, 4, 5, 6].map(m => [m, A.fluxRatio(6 - m)]);
  const HR_REGIONS = [['Main sequence', 'diagonal band', '90% of stars, fusing hydrogen'], ['Giants', 'upper right', '100–1 000 L☉, 3 000–6 000 K, 10–100 R☉'], ['Supergiants', 'top', '10 000–100 000 L☉, up to ≈ 1 000 R☉'], ['White dwarfs', 'lower middle', '≈ 0.01 L☉, ≈ 10 000 K, ≈ 0.01 R☉']];
  const SPECTRAL_INFO = [['O', '> 30 000 K', 'blue', 'ionised helium'], ['B', '10 000–30 000 K', 'blue-white', 'neutral helium'], ['A', '7 500–10 000 K', 'white', 'strongest hydrogen (Balmer) lines'], ['F', '6 000–7 500 K', 'yellow-white', 'ionised metals'], ['G', '5 200–6 000 K', 'yellow', 'Sun (G2); ionised calcium'], ['K', '3 700–5 200 K', 'orange', 'neutral metals'], ['M', '2 400–3 700 K', 'red', 'titanium oxide molecules']];
  VCS.stars = { T_SUN, STARS, radius, lumClass, classify, parallax, ladder, HR_REGIONS, SPECTRAL_INFO };

  VCS.defineTopic('measuring-stars', {
    tagline: 'Parallax gives distance (<b>d = 1/p</b>), magnitudes give brightness (5 magnitudes = <b>100×</b>), colour gives temperature (<b>Wien</b>), and together they give size (<b>L ∝ R²T⁴</b>) — all organised on the <b>Hertzsprung–Russell diagram</b>.',
    A: {
      what: 'Everything we know about a star comes from its light and its position. Distance: as the Earth moves from one side of its orbit to the other, a nearby star appears to shift against the distant background — stellar parallax. The parallax angle p (half the total shift, in arcseconds) gives the distance d = 1/p in parsecs; 1 pc = 3.26 ly = 206 265 AU ≈ 3.09 × 10¹³ km. Every known star has p < 1″, so every star is more than 1 pc away; the nearest, Proxima Centauri, has p = 0.772″ → d = 1.30 pc = 4.2 ly. Ground-based parallax works only within a few hundred parsecs. Brightness: Hipparchus (about 200 BC) graded stars from first magnitude (brightest) to sixth (the faintest the naked eye sees). The modern scale makes a first-magnitude star exactly 100 times brighter than a sixth, so one magnitude is a factor of the fifth root of 100, 100^(1/5) = 2.512, and a difference Δm corresponds to a brightness ratio of 2.512^Δm = 10^(0.4Δm). Larger numbers are fainter; very bright objects are negative — the Sun is −26.7, the full Moon about −12.7, so the Sun is 10^(0.4 × 14) ≈ 400 000 times brighter than the full Moon. Apparent magnitude m is brightness as seen from Earth and depends on distance; absolute magnitude M is the apparent magnitude the star would have at exactly 10 pc, so it measures intrinsic luminosity. They are linked by the distance modulus m − M = 5 log₁₀(d / 10 pc): the Sun’s m = −26.7 becomes M = +4.8. Luminosity L (total power), apparent brightness b and distance d obey the inverse-square law b = L / 4πd²: measure b by photometry and d by parallax, and L follows; many visible stars turn out to be far more luminous than the Sun. Temperature: a star’s colour depends on its surface temperature. Wien’s law λmax = 2.9 × 10⁻³ m·K / T puts the Sun’s peak near 500 nm (green-yellow); cool stars peak in the red and look red, hot stars peak in the blue or ultraviolet. Photometry through standard U (ultraviolet), B (blue) and V (visual) filters gives colour ratios such as b_V/b_B that measure temperature cheaply. Composition and spectral type: absorption lines (for example the hydrogen Balmer lines, Hα at 656 nm for the 3→2 transition) depend mostly on temperature, giving the classic sequence O B A F G K M from hottest (O, blue, > 25 000 K) to coolest (M, red, ≈ 3 000 K), each with sub-classes 0–9; the Sun is G2 at about 5 800 K. Size: the Stefan–Boltzmann law says the flux from each square metre is σT⁴, so L = 4πR²σT⁴, or in solar units L/L☉ = (R/R☉)² (T/T☉)⁴. A star can be luminous because it is large or because it is hot; rearranged, R/R☉ = √(L/L☉) × (T☉/T)². Betelgeuse, 60 000 L☉ at 3 500 K, therefore has R = √60 000 × (5 800/3 500)² ≈ 245 × 2.75 ≈ 670 R☉ — larger than the orbit of Mars. The Hertzsprung–Russell (H-R) diagram plots luminosity (or absolute magnitude) upward against temperature (or spectral type) decreasing to the right. Stars fall into groups: the main sequence, a diagonal band from hot bright to cool faint holding about 90% of stars; giants at the upper right (100–1 000 L☉, 3 000–6 000 K, 10–100 R☉); supergiants at the very top (10 000–100 000 L☉, up to about 1 000 R☉); and white dwarfs at the lower middle (about 0.01 L☉, hot at about 10 000 K, tiny at about 0.01 R☉). Lines of constant radius run diagonally across the diagram. For stars too far for parallax, a spectrum gives the spectral type and luminosity class, the H-R diagram gives L, and the inverse-square law then gives the distance — spectroscopic parallax, the next rung of the distance ladder.',
      why: 'Distances, luminosities, temperatures and sizes of stars all come from these few relations, and exam questions ask for parallax, magnitude-ratio, Wien and Stefan–Boltzmann calculations and the H-R regions.',
      problem: 'Measure the distance, luminosity, temperature and size of points of light we can never visit.',
      where: 'Astronomy surveys (Hipparcos, Gaia), stellar classification, exoplanet host characterisation, the distance ladder.',
      happens: 'Parallax → distance → apparent brightness + distance → luminosity; colour/spectrum → temperature and type; luminosity + temperature → radius; plot on the H-R diagram.',
      model: '<b>A thumb at arm’s length:</b> close one eye then the other and your thumb jumps against the background — the closer the thumb, the bigger the jump. Parallax is the same trick with the Earth’s orbit as the two eyes.',
      outcomes: ['Compute distance from parallax.', 'Use the magnitude scale and distance modulus.', 'Relate luminosity, brightness and distance.', 'Apply Wien’s law and spectral types.', 'Compute radius from L and T; read the H-R diagram.']
    },
    B: {
      title: 'How big is Betelgeuse?',
      story: 'The red shoulder of Orion, Betelgeuse, is 60 000 times as luminous as the Sun, yet its surface is only 3 500 K — far cooler than the Sun’s 5 800 K. Each square metre of it emits (3 500/5 800)⁴ ≈ 0.13 times as much as the Sun’s surface, so to reach 60 000 L☉ it needs about 450 000 times the Sun’s surface area. The square root gives the radius: about 670 R☉. Placed where the Sun is, Betelgeuse would swallow Mercury, Venus, Earth and Mars. On the H-R diagram it sits at the top right among the supergiants, far above the main sequence where the Sun lives.',
      life: [['👍', 'Thumb jumping', 'Parallax.'], ['💡', 'Bulb dimmer with distance', 'Inverse square.'], ['🔥', 'Red-hot vs white-hot metal', 'Wien.'], ['⭐', 'Orion’s colours', 'Spectral types.'], ['📏', 'Gaia satellite', 'Parallax survey.']],
      tech: [['d = 1/p', 'Parallax', ''], ['2.512^Δm', 'Magnitudes', ''], ['m − M = 5 log(d/10)', 'Distance modulus', ''], ['λmax = b/T', 'Wien', ''], ['L = 4πR²σT⁴', 'Stefan–Boltzmann', '']],
      map: [['Thumb', 'Nearby star', ''], ['Background wall', 'Distant stars', ''], ['Your two eyes', 'Earth six months apart', ''], ['Jump angle', 'Parallax p', '']],
      reality: 'The Gaia mission has measured parallaxes of over a billion stars to micro-arcsecond precision, calibrating everything further up the ladder.'
    },
    C: {
      intro: 'From light to the four basic properties.',
      math: `<div class="formula">d = 1/p &nbsp;·&nbsp; b₁/b₂ = 10^{0.4(m₂ − m₁)} &nbsp;·&nbsp; m − M = 5 log₁₀(d/10)</div>
        <div class="formula">b = L / 4πd² &nbsp;·&nbsp; λmax = 2.9 × 10⁻³ / T &nbsp;·&nbsp; L/L☉ = (R/R☉)²(T/T☉)⁴</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From starlight to stellar properties', desc: 'Parallax gives distance; photometry gives brightness; together luminosity. Colour or spectrum gives temperature; luminosity and temperature give radius and an H-R position.',
        nodes: [['p', 10, 20, 170, 56, 'Parallax', 'd = 1/p', 'blue'], ['b', 10, 124, 170, 56, 'Photometry', 'apparent b or m', 'slate'], ['l', 250, 70, 170, 60, 'Luminosity', 'L = 4πd² b', 'amber'], ['c', 480, 124, 170, 56, 'Colour / spectrum', 'Wien, OBAFGKM', 'red'], ['r', 720, 20, 170, 56, 'Radius', 'L ∝ R²T⁴', 'purple'], ['h', 930, 70, 160, 60, 'H-R diagram', 'class of star', 'green']],
        edges: [['p', 'l', ''], ['b', 'l', ''], ['l', 'r', ''], ['c', 'r', ''], ['c', 'h', ''], ['r', 'h', '']]
      },
      legend: [['blue', 'Distance'], ['amber', 'Luminosity'], ['red', 'Temperature'], ['purple', 'Size'], ['green', 'Classification']]
    },
    D: {
      intro: 'Move the parallax angle, climb the magnitude ladder, watch blackbody peaks shift with temperature, place nine real stars on the H-R diagram and size up Betelgeuse.',
      whatif: 'Halve the parallax angle: how far is the star now?',
      reality: 'Temperatures and luminosities are rounded published values; radii use a rounded T☉ = 5 800 K.'
    },
    E: [
      ['Parallax', 'Shift as the Earth orbits.', 'Distance.', 'Parsec', 'Angle', 'd = 1/p', 'Magnitudes.'],
      ['Magnitudes', '5 mag = 100×.', 'Brightness scale.', '2.512', 'Δm', 'Ratio', 'Absolute.'],
      ['Absolute magnitude', 'Brightness at 10 pc.', 'Compare stars.', 'Distance modulus', 'm, d', 'M', 'Luminosity.'],
      ['Wien and colour', 'Peak λ ∝ 1/T.', 'Temperature.', 'UBV filters', 'Colour', 'T', 'Spectral type.'],
      ['Spectral types', 'OBAFGKM.', 'Classify.', 'Balmer lines', 'Spectrum', 'Type', 'Radius.'],
      ['Radius and H-R', 'L ∝ R²T⁴; groups.', 'Size and class.', 'Supergiant', 'L, T', 'R, class', 'Done.']
    ],
    F: [
      { term: 'Stellar parallax', alias: ['parallax', 'stellar parallax', 'parallax angle', 'd = 1/p'], def: 'Apparent shift of a nearby star as the Earth orbits; d (pc) = 1/p (″).', purpose: 'Measure distance directly.', how: 'Observe six months apart.', example: 'Proxima 0.772″ → 1.30 pc.', related: 'Parsec', deep: '<p>Works within a few hundred pc from the ground; Gaia goes much further.</p>' },
      { term: 'Apparent magnitude', alias: ['apparent magnitude', 'magnitude scale', 'magnitude', 'hipparchus', '2.512'], def: 'Brightness as seen from Earth on a reversed logarithmic scale.', purpose: 'Compare brightness.', how: 'Δm = 5 ↔ 100×; one magnitude = 2.512×.', example: 'Sun −26.7, full Moon −12.7.', related: 'Absolute magnitude', deep: '<p>Sixth magnitude is the naked-eye limit.</p>' },
      { term: 'Absolute magnitude', alias: ['absolute magnitude', 'distance modulus', 'm - m', 'm − m'], def: 'Apparent magnitude at 10 pc.', purpose: 'Compare intrinsic luminosity.', how: 'm − M = 5 log₁₀(d/10).', example: 'Sun M = +4.8.', related: 'Luminosity', deep: '<p>Fix M and measure m to get d.</p>' },
      { term: 'Luminosity and inverse-square law', alias: ['luminosity', 'inverse square law', 'inverse-square law', 'apparent brightness'], def: 'L is total power; b = L/4πd².', purpose: 'Get L from b and d.', how: 'Measure both.', example: 'Twice as far → ¼ as bright.', related: 'Photometry', deep: '<p>L☉ = 3.83 × 10²⁶ W.</p>' },
      { term: 'Wien’s law', alias: ['wien', 'wien’s law', 'wiens law', 'colour ratio', 'color ratio', 'ubv'], def: 'λmax = 2.9 × 10⁻³ m·K / T.', purpose: 'Temperature from colour.', how: 'Peak wavelength or UBV ratios.', example: 'Sun ≈ 500 nm.', related: 'Spectral type', deep: '<p>Red stars are cool; blue are hot.</p>' },
      { term: 'Spectral type', alias: ['spectral type', 'spectral class', 'obafgkm', 'balmer lines'], def: 'OBAFGKM classes from hottest to coolest, with sub-classes 0–9.', purpose: 'Classify by temperature.', how: 'Absorption lines.', example: 'Sun G2.', related: 'H-R diagram', deep: '<p>“Oh Be A Fine Girl/Guy, Kiss Me.”</p>' },
      { term: 'Hertzsprung–Russell diagram', alias: ['h-r diagram', 'hr diagram', 'hertzsprung-russell', 'main sequence', 'giant', 'supergiant', 'white dwarf', 'stefan-boltzmann'], def: 'Luminosity vs temperature (decreasing right).', purpose: 'Group stars.', how: 'Main sequence, giants, supergiants, white dwarfs; R from L ∝ R²T⁴.', example: 'Betelgeuse top right.', related: 'Stellar evolution', deep: '<p>Spectroscopic parallax reads L from the diagram.</p>' }
    ],
    G: function () {
      const S = VCS.stars, px = S.parallax(0.772), px2 = S.parallax(0.5), cl = S.classify(), b = cl.find(c => c.n === 'Betelgeuse');
      const moons = A.fluxRatio(-12.7 - -26.7), sunM = A.absMag(-26.74, 1 / K.PC_AU), d1000 = A.distFromModulus(10, 0);
      return {
        intro: 'Distances, magnitudes and radii.',
        steps: [
          ['Parallax', `<div class="calc">Proxima p = 0.772″ → d = 1/0.772 = ${px.pc.toFixed(2)} pc = ${px.ly.toFixed(2)} ly\np = 0.5″ → ${px2.pc.toFixed(0)} pc = ${px2.ly.toFixed(2)} ly</div>`],
          ['Magnitudes', `<div class="calc">one magnitude = 100^(1/5) = ${A.fluxRatio(1).toFixed(3)}\nSun (−26.7) vs full Moon (−12.7): 10^(0.4 × 14) = ${Math.round(moons).toLocaleString('en')}×</div>`],
          ['Distance modulus', `<div class="calc">Sun at 1 AU: M = −26.74 − 5 log₁₀(d/10) = ${sunM.toFixed(2)}\nm = 10, M = 0 → d = 10 × 10^(10/5) = ${d1000.toFixed(0)} pc</div>`],
          ['Betelgeuse', `<div class="calc">R = √60 000 × (5 800/3 500)² = ${Math.sqrt(60000).toFixed(1)} × ${((5800 / 3500) ** 2).toFixed(3)} = ${b.R.toFixed(0)} R☉ (${b.sp}-type ${b.cls})</div>`]
        ],
        result: `<p>Proxima is ${px.ly.toFixed(1)} ly away; Betelgeuse is about ${b.R.toFixed(0)} times the Sun’s radius.</p>`,
        interpret: 'Luminosity alone cannot tell size — temperature matters to the fourth power.',
        tryit: ['A star of 100 L☉ at 11 600 K: radius?', `<div class="calc">√100 × (5 800/11 600)² = 10 × 0.25 = <span class="hl">${S.radius(100, 11600).toFixed(1)} R☉</span></div>`],
        verify: { pc: px.pc, ly: px.ly, ly05: px2.ly, step: A.fluxRatio(1), moons, sunM, d1000, betel: b.R, classes: cl.map(c => c.cls), types: cl.map(c => c.sp) }
      };
    },
    H: {
      tables: [
        { title: 'Spectral types', head: ['Type', 'Temperature', 'Colour', 'Lines'], rows: VCS.stars.SPECTRAL_INFO },
        { title: 'H-R diagram regions', head: ['Group', 'Where', 'Properties'], rows: VCS.stars.HR_REGIONS }
      ],
      choose: { options: ['Parallax', 'Spectroscopic parallax', 'Stefan–Boltzmann'], questions: [['Distance to a star 50 pc away', [3, 1, 0], [1, 0, 0], 'Direct.'], ['Distance to a star 5 000 pc away', [0, 3, 0], [0, 1, 0], 'Too far for parallax.'], ['Radius of a star with known L and T', [0, 0, 3], [0, 0, 1], 'L ∝ R²T⁴.']] }
    },
    I: {
      adv: [['Direct geometry', 'Parallax needs no assumptions.'], ['Cheap temperature', 'Colour ratios.'], ['Unified picture', 'H-R diagram.'], ['Ladder base', 'Calibrates further methods.']],
      dis: [['Short range', 'A few hundred pc from the ground.'], ['Extinction', 'Dust dims and reddens.'], ['Reversed scale', 'Magnitudes confuse.']],
      lim: [['Blackbody approximation', 'Stars are not perfect.'], ['Variable stars', 'Changing L.'], ['Binary blending', 'Unresolved pairs.']],
      apps: [['Gaia', ''], ['Stellar evolution', ''], ['Exoplanet hosts', ''], ['Distance ladder', '']]
    },
    J: {
      defs: [['Parsec', `The distance at which a star has a ${kw('parallax of one arcsecond')}.`], ['Absolute magnitude', `The apparent magnitude a star would have at ${kw('10 parsecs')}.`], ['H-R diagram', `A plot of ${kw('luminosity against surface temperature')}.`]],
      two: [['One magnitude difference?', `<p>A factor of ${kw('2.512')}.</p>`], ['Hottest spectral type?', `<p>${kw('O')}.</p>`], ['Where are white dwarfs on the H-R diagram?', `<p>${kw('Lower middle')}: hot but dim.</p>`]],
      five: [['How do we measure the distance to a nearby star?', '<p>Parallax: observe six months apart, half the shift = p, d = 1/p pc.</p>'], ['Why can two stars of the same temperature differ in luminosity?', '<p>Different radii: L ∝ R²T⁴ — giants vs dwarfs.</p>']],
      ten: [['Describe the H-R diagram and how stellar properties are measured.', '<p>Parallax, magnitudes, inverse square, Wien/spectral types, Stefan–Boltzmann; main sequence, giants, supergiants, white dwarfs; spectroscopic parallax.</p>']],
      numerical: [['Proxima: p = 0.772″. Distance?', '<div class="calc">1/0.772 = <span class="hl">1.30 pc = 4.2 ly</span></div>'], ['Betelgeuse: 60 000 L☉, 3 500 K. Radius?', '<div class="calc">√60 000 × (5 800/3 500)² ≈ <span class="hl">673 R☉</span></div>']],
      marks: '<ul class="mb-0"><li>Formulas: 4.</li><li>Calculations: 3.</li><li>H-R diagram: 3.</li></ul>',
      keywords: ['parallax', 'parsec', 'apparent magnitude', 'absolute magnitude', '2.512', 'distance modulus', 'inverse-square', 'luminosity', 'Wien', 'OBAFGKM', 'Stefan–Boltzmann', 'H-R diagram', 'main sequence', 'supergiant', 'white dwarf']
    },
    K: [
      { t: 'num', q: 'A star has a parallax of 0.25″. Its distance in parsecs?', a: 4, tol: 0.01, why: '1/0.25.' },
      { t: 'mcq', q: 'How much brighter is a first-magnitude star than a sixth-magnitude star?', o: ['100×', '5×', '2.512×', '6×'], a: 0, why: 'Five magnitudes = 100×.', no: [null, 'Magnitudes are logarithmic.', 'That is one magnitude.', 'No.'] },
      { t: 'tf', q: 'True or false: a star with apparent magnitude −1 is brighter than one with +2.', a: true, why: 'Smaller is brighter.' },
      { t: 'mcq', q: 'Which spectral type is the coolest?', o: ['M', 'O', 'G', 'A'], a: 0, why: 'OBAFGKM, hottest to coolest.', no: [null, 'Hottest.', 'The Sun.', 'Hot.'] },
      { t: 'num', q: 'A star has the same temperature as the Sun and 100 L☉. Its radius in R☉?', a: 10, tol: 0.01, why: '√100.' },
      { t: 'fill', q: 'The apparent magnitude a star would have at 10 parsecs is its ____ magnitude.', a: ['absolute'], why: 'Definition.' },
      { t: 'order', q: 'Order these spectral types from hottest to coolest.', o: ['O', 'B', 'A', 'F', 'G', 'K', 'M'], why: 'OBAFGKM.' },
      { t: 'match', q: 'Match the H-R region.', o: [['White dwarfs', 'Hot and dim'], ['Supergiants', 'Very luminous, top'], ['Giants', 'Cool and luminous'], ['Main sequence', 'Diagonal band']], why: 'Regions.' },
      { t: 'mcq', q: 'If a star moves twice as far away, its apparent brightness becomes…', o: ['¼', '½', '2×', 'unchanged'], a: 0, why: 'Inverse square.', no: [null, 'Squared.', 'Dimmer, not brighter.', 'It changes.'] },
      { t: 'scn', q: 'Two red stars have the same temperature; one is 10 000 times more luminous. What can you conclude?', o: ['It is 100 times larger in radius', 'It is closer', 'It is hotter', 'It is a white dwarf'], a: 0, why: 'L ∝ R² at fixed T.', no: [null, 'Luminosity is intrinsic.', 'Same T.', 'White dwarfs are dim.'] }
    ],
    L: { scenario: 'Explain how astronomers measure the distance, luminosity, temperature and size of a star.', model: '<p>“For nearby stars, <b>parallax</b> — the shift as the Earth orbits — gives the distance d = 1/p parsecs. <b>Photometry</b> gives apparent brightness on the <b>magnitude</b> scale, where five magnitudes is 100×. With distance, the <b>inverse-square law</b> b = L/4πd² gives luminosity, or equivalently the <b>absolute magnitude</b> via m − M = 5 log(d/10). <b>Colour</b> and <b>Wien’s law</b> or the <b>spectral type</b> (OBAFGKM) give surface temperature. The <b>Stefan–Boltzmann law</b> L ∝ R²T⁴ then gives the radius — Betelgeuse is about 670 R☉. Plotting L against T on the <b>H-R diagram</b> sorts stars into the main sequence, giants, supergiants and white dwarfs, and lets us read L from a spectrum for stars too far for parallax.”</p>', checklist: ['Parallax', 'd = 1/p', 'Magnitudes', '2.512', 'Absolute magnitude', 'Inverse square', 'Wien', 'OBAFGKM', 'Stefan–Boltzmann', 'H-R diagram', 'Spectroscopic parallax'] },
    M: {
      myths: [['Bigger magnitude means brighter.', 'Smaller is brighter.', ''], ['The brightest stars are the most luminous.', 'They may just be close.', ''], ['Red stars are hot.', 'Red is cool.', ''], ['A parsec is about 1 light year.', '3.26 ly.', ''], ['All stars are the size of the Sun.', '0.01 to 1 000 R☉.', '']],
      sheet: { def: 'Distance, brightness, temperature and size from starlight.', flow: 'parallax → d · photometry → b · L = 4πd²b · colour → T · R from L, T · H-R diagram', points: ['d = 1/p.', '5 mag = 100×.', 'm − M = 5 log(d/10).', 'λmax = 2.9e-3/T.', 'L ∝ R²T⁴.'], keywords: ['parallax', 'magnitude', 'Wien', 'OBAFGKM', 'H-R'], formula: 'R/R☉ = √(L/L☉)(T☉/T)²' }
    }
  });
})();
