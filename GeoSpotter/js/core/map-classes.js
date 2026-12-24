// What the features of the map mean in the game: which are places, of which kind and what they're called, and which biome a
// point of open land has. The classes are data (CONFIG.MAP_CLASSES), the order in which they count is here. Pure; port 1:1.
// The map's tiles are read by tile-biomes.js; OpenStreetMap itself and Wikipedia are asked by services/poi-sources.js.

/** What an unnamed feature is called: "drinking_water" → "Drinking water". */
const nameOfValue = (value, { NAMES }) => NAMES[value] || value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');

/** Its own name, else what it is. Where animals are used or killed always what it is, never a company's name (owner: no real businesses). */
const placeName = (kind, name, whatItIs) => (kind !== 'exploitation' && name) || whatItIs;

/** An OpenStreetMap feature as a place: {kind, name}, or null when it isn't one of ours (only nature and animals are). */
export function placeOfTags(tags, rules) {
  const line = rules.TAGS.find(([tag, values]) => values.includes(tags[tag]));
  if (!line) return null;
  const [tag, , kind] = line;
  const what = tag === 'attraction' && tags.animal ? `${nameOfValue(tags.animal, rules)} enclosure` : nameOfValue(tags[tag], rules);
  return { kind, name: placeName(kind, tags.name, what) };
}

/** What to ask OpenStreetMap for: every line of TAGS as a filter of its query language (Overpass QL). */
export const overpassFilters = ({ TAGS }) =>
  TAGS.map(([tag, values, , more = '']) => `nwr["${tag}"${values.length > 1 ? `~"^(${values.join('|')})$"` : `="${values[0]}"`}]${more}`);

/** An element of its answer as a place, or null. `shed`: a farm building that may belong to a known farm (places.js). */
export function placeOfElement({ type, id, tags, center, lat, lon }, rules) {
  const place = tags && placeOfTags(tags, rules);
  const at = center || { lat, lon };
  if (!place || !Number.isFinite(at.lat) || !Number.isFinite(at.lon)) return null;
  const shed = rules.TAGS.find(([tag]) => tag === 'building')[1].includes(tags.building);
  return { id: `osm:${type}/${id}`, lat: at.lat, lng: at.lon, ...place, shed };
}

/**
 * A Wikipedia article about something nearby as a place, or null. There's only its title to go by, so that has to be the name of
 * the place itself: "Regent's Park" and "Telegraph Hill, San Francisco", not "Regent's Park Barracks" or "Queen's Hotel,
 * Primrose Hill" (owner: no buildings, no businesses).
 */
export function placeOfTitle(title, { TITLES }) {
  const name = title.split(/[,(]/)[0].trim();
  const kind = Object.keys(TITLES).find((k) => TITLES[k].some((word) => ` ${name.toLowerCase()}`.endsWith(` ${word}`)));
  return kind ? { kind, name } : null;
}

/** The same for a feature of the tiles' `poi` layer, which has the value (`subclass`) but not its tag. */
export function placeOfTile({ subclass, class: group, name, 'name:latin': latin }, rules) {
  const value = subclass || group;
  if (!rules.TILE_VALUES.includes(value) || (rules.NEED_A_NAME.includes(value) && !name)) return null;
  const [, , kind] = rules.TAGS.find(([, values]) => values.includes(value));
  return { kind, name: placeName(kind, latin || name, nameOfValue(value, rules)) };
}

/**
 * The biome of a point on open land (open-land.js), or null: no wildlife lives there (in a zoo or a building).
 * @param {{use?:string, cover?:string, grass?:string, building:boolean, reserve:boolean}} at
 *   the landuse class, the landcover class and its subclass; is it in a building, in a nature reserve?
 */
export function biomeOf({ use, cover, grass, building, reserve }, { COVER, PARK_GRASS, USE }) {
  if (use === 'zoo' || building) return null;
  if (cover === 'grass' && PARK_GRASS.includes(grass)) return 'park';
  return COVER[cover] || USE[use] || (reserve ? 'meadow' : 'urban');
}
