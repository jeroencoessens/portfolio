// Which regions a place is in (data/world/regions.js), and how far from home a species is there: the nearest region it's at home in counts.
// Its lists of regions (lives, winters, brought, away, visits) are explained in data/wildlife/catalog.js.

/** Wallace's regions, with straight borders: good enough for a city. The order counts: every line takes what the ones before it left. */
export function realmAt(lat, lng) {
  // Greenland, also where it reaches east of Iceland; Iceland is palearctic.
  if (lat > 59 && lng > -75 && lng < (lat > 67.5 ? -10 : -25)) return 'nearctic';
  // The Aleutian Islands, further west than Alaska; north of them Siberia, further east than 180°.
  if (lat > 50 && lng < -169) return lat < 64 ? 'nearctic' : 'palearctic';
  // Australia, New Guinea and the Pacific islands: east of Wallace's line (Bali | Lombok, Borneo | Sulawesi).
  const wallace = lat > 0 ? 119.5 : lat > -7 ? 118 : lat > -11 ? 115.75 : 110;
  if ((lat < 30 && lng < -125) || (lat < 4.5 && lng >= wallace) || (lat < 22 && lng >= 130)) return 'australasian';
  // The Americas: the south begins in Mexico, but has the Caribbean as far north as Cuba and the Bahamas.
  if (lng < (lat > 30 ? -35 : -30)) return lat < (lng > -79.7 ? 27.5 : lng > -85 ? 24 : 22) ? 'neotropic' : 'nearctic';
  // Africa south of the Sahara, southern Arabia and the islands around them.
  if (lat < 18 && lng < 66) return 'afrotropic';
  // South and Southeast Asia, as far north as the Himalaya (which slants) and the Yangtze.
  const mountains = lng < 70 ? 28.5 : lng < 88 ? 33 - (lng - 72) * 0.31 : lng < 97 ? 28.3 : 30;
  if (lng >= 66 && lng < 150 && lat < mountains) return 'indomalayan';
  return 'palearctic';
}

/** Is a point inside these [latitude, longitude] corners? Counts the sides to the east of it: odd = inside. */
export function inside(lat, lng, corners) {
  let is = false;
  let [bLat, bLng] = corners[corners.length - 1];
  for (const [aLat, aLng] of corners) {
    if (aLat > lat !== bLat > lat && lng < ((bLng - aLng) * (lat - aLat)) / (bLat - aLat) + aLng) is = !is;
    [bLat, bLng] = [aLat, aLng];
  }
  return is;
}

/** Every region a place is in, the nearest ring first (as in the table), then its part of the world and '*', everywhere. */
const around = (lat, lng, table) => [...Object.keys(table).filter((id) => table[id].shapes?.some((corners) => inside(lat, lng, corners))), realmAt(lat, lng), '*'];

/**
 * The regions that say what lives at a place, the nearest ring first. In an `apart` one the rings around it don't count; '*' does.
 * @param {object} table  REGIONS
 * @returns {{id:string, ring:number, south:boolean}[]}  south: of the equator
 */
export function regionsAt(lat, lng, table) {
  const all = around(lat, lng, table);
  const furthest = Math.max(...all.map((id) => (table[id].apart ? table[id].ring : 0))) || Infinity;
  return all.filter((id) => table[id].ring <= furthest || id === '*').map((id) => ({ id, ring: table[id].ring, south: lat < 0 }));
}

const COLD_HALF = { north: ['autumn', 'winter'], south: ['spring', 'summer'] }; // the northern autumn and winter, by their local names
const VISITOR = 5; // further than any ring

/** When it's about, at home this far: not in winter if it's `away` from there, or from a region that's nearer. */
const about = (entry, here, far) => (here.some(({ id, ring }) => ring <= far && entry.away?.includes(id)) ? entry.seasons.filter((s) => s !== 'winter') : entry.seasons);

/**
 * What a species is to someone in these regions. Brought by people is always ring 4: at home, but nothing special.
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

/** When you can meet it here; where you won't find it, its own seasons. */
export const seasonsHere = (entry, here) => homeHere(entry, here)?.seasons ?? entry.seasons;

/** At home here, whatever the season. A rare visitor isn't. */
export function livesHere(entry, here) {
  const home = homeHere(entry, here);
  return !!home && home.how !== 'visits';
}

/** @returns {{id:string, places:string[]}[]} for every continent the regions of rings 1 and 2 on it, both in the order of the table */
export function placesByContinent(table) {
  const places = Object.keys(table).filter((id) => table[id].ring <= 2);
  const on = new Map(places.map((id) => [id, around(...table[id].at, table).find((other) => table[other].ring > 2)]));
  return Object.keys(table).map((id) => ({ id, places: places.filter((p) => on.get(p) === id) })).filter((c) => c.places.length);
}

/**
 * Is it from this part of the world (realmAt)? A region on a border counts for the part it names first, and for the other one only when the species
 * lives nowhere but on borders.
 */
export function isFrom(entry, realm, table) {
  const homes = entry.lives.map((id) => table[id].parts ?? [id]);
  const onBorders = homes.every((parts) => parts.length > 1);
  return homes.some((parts) => parts[0] === realm || parts[0] === '*' || (onBorders && parts.includes(realm)));
}
