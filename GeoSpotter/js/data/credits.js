// Data credits and licences, shown on the intro screen (at start), in the "where and when"
// menu and in the debug panel. The map has no (i) button: the OSM attribution guideline allows
// credits on a start screen plus licence links in an easy-to-find menu instead
// (https://osmfoundation.org/wiki/Licence/Attribution_Guidelines, "Interactive maps").

const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

/** One paragraph of credits with links (HTML). */
export const CREDITS_HTML = [
  `Map data ${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors')} (ODbL)`,
  `tiles ${link('https://openfreemap.org', 'OpenFreeMap')} · ${link('https://www.openmaptiles.org/', '© OpenMapTiles')}`,
  `terrain ${link('https://mapterhorn.com/attribution', '© Mapterhorn')}`,
  `places ${link('https://www.wikipedia.org', 'Wikipedia')} (CC BY-SA)`,
  `weather ${link('https://open-meteo.com', 'Open-Meteo')} (CC BY 4.0)`,
  `factory farms from the Animal Farming Atlas (verified sites only)`,
  `conservation status after the ${link('https://www.iucnredlist.org', 'IUCN Red List')}`,
  `icons Lucide (ISC) and Tabler (MIT)`,
].join(' · ');
