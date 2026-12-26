// Data credits and licences, on the intro screen (at start) and in the "where and when" popover: who made the map in plain sight,
// everybody else one tap further. The map has no (i) button: the OSM attribution guideline allows credits on a start screen plus
// licence links in an easy-to-find menu instead (https://osmfoundation.org/wiki/Licence/Attribution_Guidelines, "Interactive maps").
// The Unity app shows the same ones, for what it uses (Data/labels.json).

/** Per source: text, and links as [text, url]. */
export const CREDITS = {
  map: ['Map data ', ['© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright'], ' (ODbL)'],
  tiles: ['tiles ', ['OpenFreeMap', 'https://openfreemap.org'], ' · ', ['© OpenMapTiles', 'https://www.openmaptiles.org/']],
  terrain: ['terrain ', ['© Mapterhorn', 'https://mapterhorn.com/attribution']],
  places: ['places ', ['Wikipedia', 'https://www.wikipedia.org'], ' (CC BY-SA)'],
  weather: ['weather ', ['Open-Meteo', 'https://open-meteo.com'], ' (CC BY 4.0)'],
  farms: ['factory farms from the Animal Farming Atlas (verified sites only)'],
  status: ['conservation status after the ', ['IUCN Red List', 'https://www.iucnredlist.org']],
  icons: ['icons Lucide (ISC) and Tabler (MIT)'],
};

const html = (sources) =>
  sources.map((id) => CREDITS[id].map((p) => (Array.isArray(p) ? `<a href="${p[1]}" target="_blank" rel="noopener">${p[0]}</a>` : p)).join('')).join(' · ');
const IN_SIGHT = ['map', 'tiles'];

/** Who made the map: always in sight. And everybody else (HTML with links). */
export const MAP_CREDITS_HTML = html(IN_SIGHT);
export const MORE_CREDITS_HTML = html(Object.keys(CREDITS).filter((id) => !IN_SIGHT.includes(id)));
