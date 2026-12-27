// Credits and licences of the data. The map has no (i) button: the OSM attribution guideline allows credits on a start screen plus licence links in an
// easy-to-find menu instead (https://osmfoundation.org/wiki/Licence/Attribution_Guidelines, "Interactive maps"), so they have to stay in both places.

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

/** Who made the map: these have to be in sight when the game starts. */
export const CREDITS_IN_SIGHT = ['map', 'tiles'];
