// What a feature of the map is in the game: a place, with its kind and name, or the biome of a point. The classes are data (CONFIG.MAP_CLASSES),
// the order in which they count is here.

/** "drinking_water" → "Drinking water" */
const nameOfValue = (value, { NAMES }) => NAMES[value] || value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');

/** Its own name, else what it is; a kind of NAMELESS always what it is. */
const placeName = (kind, name, whatItIs, { NAMELESS }) => (!NAMELESS.includes(kind) && name) || whatItIs;

/** @returns {{kind:string, name:string}|null} by the first line of TAGS that fits; null: not one of ours */
export function placeOfTags(tags, rules) {
  const line = rules.TAGS.find(([tag, values]) => values.includes(tags[tag]));
  if (!line) return null;
  const [tag, , kind] = line;
  const what = tag === 'attraction' && tags.animal ? `${nameOfValue(tags.animal, rules)} enclosure` : nameOfValue(tags[tag], rules);
  return { kind, name: placeName(kind, tags.name, what, rules) };
}

/** TAGS as filters of an Overpass query (Overpass QL). */
export const overpassFilters = ({ TAGS }) =>
  TAGS.map(([tag, values, , more = '']) => `nwr["${tag}"${values.length > 1 ? `~"^(${values.join('|')})$"` : `="${values[0]}"`}]${more}`);

/** An element of Overpass's answer, or null. shed: a farm building, which may belong to a known farm. */
export function placeOfElement({ type, id, tags, center, lat, lon }, rules) {
  const place = tags && placeOfTags(tags, rules);
  const at = center || { lat, lon };
  if (!place || !Number.isFinite(at.lat) || !Number.isFinite(at.lon)) return null;
  return { id: `osm:${type}/${id}`, lat: at.lat, lng: at.lon, ...place, shed: rules.SHEDS.includes(tags.building) };
}

/** A Wikipedia article, or null. Its title has to be the name of the place: "Telegraph Hill, San Francisco", not "Queen's Hotel, Primrose Hill". */
export function placeOfTitle(title, { TITLES }) {
  const name = title.split(/[,(]/)[0].trim();
  const kind = Object.keys(TITLES).find((k) => TITLES[k].some((word) => ` ${name.toLowerCase()}`.endsWith(` ${word}`)));
  return kind ? { kind, name } : null;
}

/** A feature of the tiles' `poi` layer, or null. It has the value (`subclass`), not its tag. */
export function placeOfTile({ subclass, class: group, name, 'name:latin': latin }, rules) {
  const value = subclass || group;
  if (!rules.TILE_VALUES.includes(value) || (rules.NEED_A_NAME.includes(value) && !name)) return null;
  const [, , kind] = rules.TAGS.find(([, values]) => values.includes(value));
  return { kind, name: placeName(kind, latin || name, nameOfValue(value, rules), rules) };
}

const OSM_TYPES = { 1: 'node', 2: 'way', 3: 'relation' };

/** "osm:way/123", or null. The id of a feature in these tiles is its OSM id × 10, + 1 for a node, 2 a way, 3 a relation (planetiler-openmaptiles). */
export function osmIdOf(featureId) {
  const type = OSM_TYPES[featureId % 10];
  return type && featureId > 10 ? `osm:${type}/${Math.floor(featureId / 10)}` : null;
}

/** Its OSM id, or else its kind and where it is (to about 1 m). */
export const tilePlaceId = (featureId, kind, lat, lng) => osmIdOf(featureId) || `tile:${kind}:${lat.toFixed(5)},${lng.toFixed(5)}`;

/**
 * The biome of a point on open land. null: no wildlife (a zoo, a building).
 * @param {{use?:string, cover?:string, grass?:string, building:boolean, reserve:boolean}} at
 *   its landuse class, landcover class and subclass; is it in a building, in a nature reserve?
 */
export function biomeOf({ use, cover, grass, building, reserve }, { COVER, PARK_GRASS, USE }) {
  if (building || USE[use] === null) return null;
  if (cover === 'grass' && PARK_GRASS.includes(grass)) return 'park';
  return COVER[cover] || USE[use] || (reserve ? 'meadow' : 'urban');
}
