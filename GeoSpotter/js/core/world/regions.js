// Which regions a place is in (data/world/regions.js), and how close to home a species is there. That's what makes the wildlife of Lapland
// different from Barcelona's, while both share Europe's. Pure; port 1:1.
//
// A place is in several regions at once, in rings around it: a landscape with its own climate (1), a country or a few (2), a
// continent (3), half the world and everywhere (4). A species counts for the nearest region it's at home in, and the nearer that
// is, the more often you meet it (core/wildlife/spawns.js, CONFIG.SPAWNS.RING_WEIGHT). So neighbours share a lot, and each has its own.
//
// A species says where it is with five lists of regions (data/wildlife/catalog.js):
//   lives    at home by itself, in its own `seasons` (local ones: spring is in September in Sydney)
//   winters  only there in the cold half of the northern year: a barnacle goose on the North Sea, a barn swallow in South Africa
//   brought  where people took it and it stayed: at home, but nothing special there, so always ring 4
//   away     where it isn't about in winter, though it lives there: gone to warmer places, asleep, or under the ice
//   visits   {regions, seasons}: where it turns up very rarely, on its way south, blown off course or looking for food

/** Wallace's regions, as a handful of straight borders: good enough to know which part of the world a city is in. */
export function realmAt(lat, lng) {
  // Greenland is North American, also where it reaches east of Iceland; Iceland is European.
  if (lat > 59 && lng > -75 && lng < (lat > 67.5 ? -10 : -25)) return 'nearctic';
  // The Aleutian Islands reach further west than Alaska does; north of them Siberia reaches further east than 180°.
  if (lat > 50 && lng < -169) return lat < 64 ? 'nearctic' : 'palearctic';
  // The Pacific islands, Australia and New Guinea: everything east of Wallace's line (Bali | Lombok, Borneo | Sulawesi).
  const wallace = lat > 0 ? 119.5 : lat > -7 ? 118 : lat > -11 ? 115.75 : 110;
  if ((lat < 30 && lng < -125) || (lat < 4.5 && lng >= wallace) || (lat < 22 && lng >= 130)) return 'australasian';
  // The Americas. The south begins in Mexico, but the Caribbean belongs to it as far north as Cuba and the Bahamas.
  if (lng < (lat > 30 ? -35 : -30)) return lat < (lng > -79.7 ? 27.5 : lng > -85 ? 24 : 22) ? 'neotropic' : 'nearctic';
  // Africa south of the Sahara, southern Arabia and the islands around them
  if (lat < 18 && lng < 66) return 'afrotropic';
  // South and Southeast Asia, as far north as the Himalaya (which slants) and the Yangtze
  const mountains = lng < 70 ? 28.5 : lng < 88 ? 33 - (lng - 72) * 0.31 : lng < 97 ? 28.3 : 30;
  if (lng >= 66 && lng < 150 && lat < mountains) return 'indomalayan';
  return 'palearctic';
}

/** Is a point inside an outline of [latitude, longitude] corners? Counts the sides that are to the east of it. */
export function inside(lat, lng, corners) {
  let is = false;
  let [bLat, bLng] = corners[corners.length - 1];
  for (const [aLat, aLng] of corners) {
    if (aLat > lat !== bLat > lat && lng < ((bLng - aLng) * (lat - aLat)) / (bLat - aLat) + aLng) is = !is;
    [bLat, bLng] = [aLat, aLng];
  }
  return is;
}

/** Every region around a place, the nearest ring first; its part of the world and '*' (everywhere) close the list. */
const around = (lat, lng, table) => [...Object.keys(table).filter((id) => table[id].shapes?.some((corners) => inside(lat, lng, corners))), realmAt(lat, lng), '*'];

/**
 * The regions that say what lives at a place, the nearest ring first. Of an island, or the polar ice (`apart`), the rings around it
 * don't count: Europe's frogs never reached Iceland. What lives everywhere does.
 * @param {object} table  data/world/regions.js REGIONS
 * @returns {{id:string, ring:number, south:boolean}[]}  south: of the equator, where the seasons are the other way round
 */
export function regionsAt(lat, lng, table) {
  const all = around(lat, lng, table);
  const furthest = Math.max(...all.map((id) => (table[id].apart ? table[id].ring : 0))) || Infinity;
  return all.filter((id) => table[id].ring <= furthest || id === '*').map((id) => ({ id, ring: table[id].ring, south: lat < 0 }));
}

const COLD_HALF = { north: ['autumn', 'winter'], south: ['spring', 'summer'] }; // of the northern year
const VISITOR = 5; // further than any ring

/** The seasons it's about, where its home is this far: not in winter when it's `away` there, or in a region that's closer still. */
const about = (entry, here, far) => (here.some(({ id, ring }) => ring <= far && entry.away?.includes(id)) ? entry.seasons.filter((s) => s !== 'winter') : entry.seasons);

/**
 * What a species is to someone in these regions: how it got there, the region it's at home in, how far that is, and when it's about.
 * @param {{id:string, ring:number, south:boolean}[]} here  regionsAt()
 * @returns {{how:'lives'|'winters'|'brought'|'visits', region:string, ring:number, seasons:string[]}|null}  null: you won't find it
 */
export function homeHere(entry, here) {
  for (const { id, ring, south } of here) {
    if (entry.lives.includes(id)) return { how: 'lives', region: id, ring, seasons: about(entry, here, ring) };
    if (entry.winters?.includes(id)) return { how: 'winters', region: id, ring, seasons: south ? COLD_HALF.south : COLD_HALF.north };
  }
  const brought = entry.brought && here.find(({ id }) => entry.brought.includes(id));
  if (brought) return { how: 'brought', region: brought.id, ring: 4, seasons: about(entry, here, 4) };
  const visits = entry.visits && here.find(({ id }) => entry.visits.regions.includes(id));
  return visits ? { how: 'visits', region: visits.id, ring: VISITOR, seasons: entry.visits.seasons } : null;
}

/** The seasons you can meet it in here; far from its home, those of the species. */
export const seasonsHere = (entry, here) => homeHere(entry, here)?.seasons ?? entry.seasons;

/** Is it at home here, whatever the season? A rare visitor isn't. */
export function livesHere(entry, here) {
  const home = homeHere(entry, here);
  return !!home && home.how !== 'visits';
}

/** The places you can look at from afar, by the continent they're on: [{id, places: ids of rings 1 and 2}], both as in the table. */
export function placesByContinent(table) {
  const places = Object.keys(table).filter((id) => table[id].ring <= 2);
  const on = new Map(places.map((id) => [id, around(...table[id].at, table).find((other) => table[other].ring > 2)]));
  return Object.keys(table).map((id) => ({ id, places: places.filter((p) => on.get(p) === id) })).filter((c) => c.places.length);
}

/**
 * Is it from this part of the world (a realm)? A region on a border counts for the part it names first, and for the other one only when
 * the species lives nowhere but on borders: the giant panda is from both sides, a mallard isn't from Southeast Asia because it also lives
 * in China. Where people brought it doesn't count.
 */
export function isFrom(entry, realm, table) {
  const homes = entry.lives.map((id) => table[id].parts ?? [id]);
  const onBorders = homes.every((parts) => parts.length > 1);
  return homes.some((parts) => parts[0] === realm || parts[0] === '*' || (onBorders && parts.includes(realm)));
}
