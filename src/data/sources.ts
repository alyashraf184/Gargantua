import type { Source } from './types';

/**
 * Where every real number and claim in the game comes from. Everything else
 * points to an entry here by its key.
 */

/** All of these were opened and checked in December 2026. */
export const SOURCES: Readonly<Record<string, Source>> = {
  // Research papers. The links go to the free copies on arxiv.org.
  agol2021: {
    name: 'Agol and others (2021), The Planetary Science Journal',
    url: 'https://arxiv.org/abs/2010.01074',
  },
  ducrot2020: {
    name: 'Ducrot and others (2020), Astronomy & Astrophysics',
    url: 'https://arxiv.org/abs/2006.13826',
  },
  gillon2017: {
    name: 'Gillon and others (2017), Nature',
    url: 'https://arxiv.org/abs/1703.01424',
  },
  luger2017: {
    name: 'Luger and others (2017), Nature Astronomy',
    url: 'https://arxiv.org/abs/1703.04166',
  },
  allen2026: {
    name: 'Allen and others (2026), The Astronomical Journal',
    url: 'https://arxiv.org/abs/2512.07695',
  },
  peacock2026: {
    name: 'Peacock and others (2026), The Astronomical Journal',
    url: 'https://arxiv.org/abs/2612.29605',
  },
  bourrier2018: {
    name: 'Bourrier and others (2018), Astronomy & Astrophysics',
    url: 'https://arxiv.org/abs/1807.04301',
  },
  hu2024: {
    name: 'Hu and others (2024), Nature',
    url: 'https://arxiv.org/abs/2405.04744',
  },
  patel2024: {
    name: 'Patel and others (2024), Astronomy & Astrophysics',
    url: 'https://arxiv.org/abs/2407.12898',
  },
  vida2017: {
    name: 'Vida and others (2017), The Astrophysical Journal',
    url: 'https://arxiv.org/abs/1703.10130',
  },
  davenport2014: {
    name: 'Davenport and others (2014), The Astrophysical Journal: the shape of flares',
    url: 'https://arxiv.org/abs/1411.3723',
  },
  sergeev2022: {
    name: 'Sergeev and others (2022), The Planetary Science Journal',
    url: 'https://arxiv.org/abs/2207.12342',
  },
  turbet2018: {
    name: 'Turbet and others (2018), Astronomy & Astrophysics',
    url: 'https://arxiv.org/abs/1707.06927',
  },
  fauchez2019: {
    name: 'Fauchez and others (2019), The Astrophysical Journal',
    url: 'https://arxiv.org/abs/1911.08596',
  },
  wakeford2019: {
    name: 'Wakeford and others (2019), The Astronomical Journal',
    url: 'https://arxiv.org/abs/1811.04877',
  },
  kleisioti2026: {
    name: 'Kleisioti and others (2026), Astronomy & Astrophysics',
    url: 'https://arxiv.org/abs/2605.26694',
  },
  lim2026: {
    name: 'Lim and others (2026), The Astronomical Journal',
    url: 'https://arxiv.org/abs/2608.17207',
  },
  gillon2026: {
    name: 'Gillon and others (2026), Nature Astronomy',
    url: 'https://arxiv.org/abs/2509.02128',
  },
  howard2023: {
    name: 'Howard and others (2023), The Astrophysical Journal',
    url: 'https://arxiv.org/abs/2310.03792',
  },
  marino2020: {
    name: 'Marino and others (2020), Monthly Notices of the Royal Astronomical Society',
    url: 'https://arxiv.org/abs/1909.09158',
  },
  cadieux2024: {
    name: 'Cadieux and others (2024), The Astrophysical Journal Letters: mass and size of LHS 1140 b',
    url: 'https://arxiv.org/abs/2310.15490',
  },
  cadieux2024webb: {
    name: 'Cadieux and others (2024), The Astrophysical Journal Letters: LHS 1140 b seen by Webb',
    url: 'https://arxiv.org/abs/2406.15136',
  },
  greklekMcKeon2025: {
    name: 'Greklek-McKeon and others (2025): mass and inner heat of LP 791-18 d',
    url: 'https://arxiv.org/abs/2501.18700',
  },
  damiano2024: {
    name: 'Damiano and others (2024), The Astrophysical Journal Letters',
    url: 'https://arxiv.org/abs/2403.13265',
  },

  // NASA's list of known planets.
  archiveTrappist1: {
    name: 'NASA Exoplanet Archive: TRAPPIST-1',
    url: 'https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1',
  },
  archive55Cancri: {
    name: 'NASA Exoplanet Archive: 55 Cancri',
    url: 'https://exoplanetarchive.ipac.caltech.edu/overview/55%20Cnc',
  },
  archiveLhs1140: {
    name: 'NASA Exoplanet Archive: LHS 1140',
    url: 'https://exoplanetarchive.ipac.caltech.edu/overview/LHS%201140',
  },
  lecavelier2012: {
    name: 'Lecavelier des Etangs and others (2012), Astronomy & Astrophysics',
    url: 'https://arxiv.org/abs/1206.6274',
  },
  evans2013: {
    name: 'Evans and others (2013), The Astrophysical Journal Letters',
    url: 'https://arxiv.org/abs/1307.3239',
  },
  louden2015: {
    name: 'Louden and Wheatley (2015), The Astrophysical Journal Letters',
    url: 'https://arxiv.org/abs/1511.03689',
  },
  fu2024: {
    name: 'Fu and others (2024), Nature',
    url: 'https://arxiv.org/abs/2407.06163',
  },
  inglis2024: {
    name: 'Inglis and others (2024), The Astrophysical Journal Letters',
    url: 'https://arxiv.org/abs/2409.11395',
  },
  archiveHd189733: {
    name: 'NASA Exoplanet Archive: HD 189733',
    url: 'https://exoplanetarchive.ipac.caltech.edu/overview/HD%20189733',
  },
  archiveLp79118: {
    name: 'NASA Exoplanet Archive: LP 791-18',
    url: 'https://exoplanetarchive.ipac.caltech.edu/overview/LP%20791-18',
  },

  // News from universities and space agencies.
  nasaLp79118: {
    name: 'NASA: Spitzer and TESS find a world that may be covered with volcanoes',
    url: 'https://www.jpl.nasa.gov/news/nasas-spitzer-tess-find-potentially-volcano-covered-earth-size-world/',
  },
  nasaTrueBlue: {
    name: 'NASA: Hubble finds a true blue planet',
    url: 'https://science.nasa.gov/resource/nasas-hubble-finds-a-true-blue-planet/',
  },
  nasaFastWinds: {
    name: 'NASA (2015): winds of 5,400 mph on a planet outside the solar system',
    url: 'https://science.nasa.gov/universe/exoplanets/5400mph-winds-discovered-hurtling-around-planet-outside-solar-system/',
  },
  nasaGlassRain: {
    name: 'NASA: Rains of terror on exoplanet HD 189733 b',
    url: 'https://www.nasa.gov/image-article/rains-of-terror-exoplanet-hd-189733b/',
  },
  umdRottenEggs: {
    name: 'University of Maryland (2024): a nearby exoplanet reeks of rotten eggs',
    url: 'https://www.astro.umd.edu/news-events/news/nearby-exoplanet-reeks-rotten-eggs-and-thats-good-thing',
  },
  udemLhs1140: {
    name: 'University of Montreal: A potentially habitable world, found with Webb',
    url: 'https://nouvelles.umontreal.ca/en/article/2024/07/08/found-with-webb-a-potentially-habitable-world',
  },

  // Pages about our own neighborhood, used for comparisons.
  nasaSun: {
    name: 'NASA Sun Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html',
  },
  nasaSunFacts: {
    name: 'NASA: Sun facts',
    url: 'https://science.nasa.gov/sun/facts/',
  },
  nasaMercury: {
    name: 'NASA Mercury Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html',
  },
  nasaMoon: {
    name: 'NASA Moon Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html',
  },
  nasaMoonFacts: {
    name: 'NASA: Moon facts',
    url: 'https://science.nasa.gov/moon/facts/',
  },
  nasaMoonWeather: {
    name: 'NASA: Weather on the Moon',
    url: 'https://science.nasa.gov/moon/weather-on-the-moon/',
  },
  nasaJupiter: {
    name: 'NASA Jupiter Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html',
  },
  nasaIo: {
    name: 'NASA: Io, a moon of Jupiter',
    url: 'https://science.nasa.gov/jupiter/jupiter-moons/io/facts/',
  },
  nasaTidalLocking: {
    name: 'NASA: Tidal locking',
    url: 'https://science.nasa.gov/moon/tidal-locking/',
  },
  nasaGreenhouse: {
    name: 'NASA: What is the greenhouse effect?',
    url: 'https://science.nasa.gov/climate-change/faq/what-is-the-greenhouse-effect/',
  },
  nasaComets: {
    name: 'NASA: Comet facts',
    url: 'https://science.nasa.gov/solar-system/comets/facts/',
  },
  nasaDawn: {
    name: 'NASA: Questions about the Dawn mission',
    url: 'https://science.nasa.gov/mission/dawn/faq/',
  },
  nasaEnceladus: {
    name: 'NASA: Enceladus',
    url: 'https://science.nasa.gov/saturn/moons/enceladus/',
  },
  nasaHaze: {
    name: 'NASA (2024): Webb hints at an atmosphere around a rocky exoplanet',
    url: 'https://science.nasa.gov/missions/webb/nasas-webb-hints-at-possible-atmosphere-surrounding-rocky-exoplanet/',
  },
  wmoRecords: {
    name: 'World Meteorological Organization: weather records',
    url: 'https://public.wmo.int/sites/default/files/2025-07/Table_Records_25Jul2025.pdf',
  },
  usgsAshClouds: {
    name: 'US Geological Survey: pyroclastic flows',
    url: 'https://www.usgs.gov/programs/VHP/pyroclastic-flows-move-fast-and-destroy-everything-their-path',
  },
  usgsBasalt: {
    name: "US Geological Survey (1989): teacher's guide to Hawaiian volcanoes",
    url: 'https://pubs.usgs.gov/of/1989/0685/report.pdf',
  },
  usgsObsidian: {
    name: 'US Geological Survey: obsidian',
    url: 'https://volcanoes.usgs.gov/vsc/glossary/obsidian.html',
  },
  usgsWater: {
    name: 'US Geological Survey: how much water is there on Earth?',
    url: 'https://www.usgs.gov/special-topics/water-science-school/science/how-much-water-there-earth',
  },
  noaaDepth: {
    name: 'NOAA: how deep is the ocean?',
    url: 'https://oceanservice.noaa.gov/facts/oceandepth.html',
  },
  kingArthurBread: {
    name: 'King Arthur Baking: the easiest loaf of bread',
    url: 'https://www.kingarthurbaking.com/recipes/the-easiest-loaf-of-bread-youll-ever-bake-recipe',
  },
  pizzaNapoletana: {
    name: 'Associazione Verace Pizza Napoletana: the official pizza recipe',
    url: 'https://www.pizzanapoletana.org/en/ricetta_pizza_napoletana',
  },
};
